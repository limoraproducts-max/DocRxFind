import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getTodayDateKey,
  slugifyLocationKey,
} from '../lib/liveDate';
import {
  recordLiveBookingInFirestore,
  subscribeTodayDoctorLiveStats,
  syncAdminQueueStateToFirestore,
} from '../services/liveStatsService';

export interface DoctorLiveQueueState {
  dateKey: string;
  doctorId: string;
  departmentId: string;
  locationKey: string;
  locationLabel: string;
  bookedTodayCount: number;
  currentToken: number;
  delayMins: number;
  chamberClosed: boolean;
  statusMessageEn: string;
  statusMessageBn: string;
  updatedAt: string;
}

export type QueueActionType =
  | 'next'
  | 'prev'
  | 'delay30'
  | 'clear_delay'
  | 'toggle_closed'
  | 'add_walkin'
  | 'set_booked_count';

function mergeLiveRecord(
  existing: DoctorLiveQueueState | undefined,
  incoming: DoctorLiveQueueState,
  todayKey: string
): DoctorLiveQueueState | null {
  if (incoming.dateKey !== todayKey) return null;
  if (!existing || existing.dateKey !== todayKey) return incoming;

  const existingTs = Date.parse(existing.updatedAt || '') || 0;
  const incomingTs = Date.parse(incoming.updatedAt || '') || 0;
  const latest = incomingTs >= existingTs ? incoming : existing;

  return {
    ...latest,
    bookedTodayCount: Math.max(existing.bookedTodayCount, incoming.bookedTodayCount),
    currentToken:
      incomingTs >= existingTs ? incoming.currentToken : existing.currentToken,
  };
}

export function useLiveQueueSync() {
  const [dateKey, setDateKey] = useState<string>(() => getTodayDateKey());
  const [queueMap, setQueueMap] = useState<Record<string, DoctorLiveQueueState>>({});
  const [connected, setConnected] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() => new Date().toISOString());
  const dateKeyRef = useRef(dateKey);

  useEffect(() => {
    dateKeyRef.current = dateKey;
  }, [dateKey]);

  // Automatic midnight IST rollover so yesterday's counts NEVER stay visible
  useEffect(() => {
    const checkDateRollover = () => {
      const current = getTodayDateKey();
      if (current !== dateKeyRef.current) {
        dateKeyRef.current = current;
        setDateKey(current);
        setQueueMap({});
      }
    };
    const timer = window.setInterval(checkDateRollover, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const mergeBatch = useCallback((incomingMap: Record<string, DoctorLiveQueueState>) => {
    const today = dateKeyRef.current;
    setQueueMap((prev) => {
      const next: Record<string, DoctorLiveQueueState> = {};
      // Strictly keep only today's records
      for (const [k, v] of Object.entries(prev)) {
        if (v.dateKey === today) next[k] = v;
      }
      for (const [docId, raw] of Object.entries(incomingMap)) {
        const merged = mergeLiveRecord(next[docId], raw, today);
        if (merged) next[docId] = merged;
      }
      return next;
    });
    setLastSyncedAt(new Date().toISOString());
  }, []);

  // Source 1: Real-time Firebase Firestore onSnapshot (works globally, on mobile PWA & APK WebViews!)
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeTodayDoctorLiveStats(
        dateKey,
        (fsMap) => {
          mergeBatch(fsMap);
          setConnected(true);
        },
        () => {
          // Non-fatal: SSE server stream remains active as fallback
        }
      );
    } catch {
      // Firestore unavailable — rely on SSE
    }
    return () => {
      unsubscribe?.();
    };
  }, [dateKey, mergeBatch]);

  // Source 2: Express Server-Sent Events (SSE) + initial fetch (works for guest users without login!)
  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;

    const fetchInitial = async () => {
      try {
        const res = await fetch('/api/queue/state', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          dateKey?: string;
          queues?: Record<string, DoctorLiveQueueState>;
          serverTime?: string;
        };
        if (active && data.dateKey === dateKeyRef.current && data.queues) {
          mergeBatch(data.queues);
          setConnected(true);
        }
      } catch {
        // Static host or offline — Firestore onSnapshot covers live sync
      }
    };

    const connectSse = () => {
      if (!active) return;
      try {
        source = new EventSource('/api/queue/stream');

        source.addEventListener('queue:init', (evt) => {
          if (!active) return;
          try {
            const parsed = JSON.parse((evt as MessageEvent).data) as {
              dateKey?: string;
              queues?: Record<string, DoctorLiveQueueState>;
            };
            if (parsed.dateKey && parsed.dateKey !== dateKeyRef.current) {
              dateKeyRef.current = parsed.dateKey;
              setDateKey(parsed.dateKey);
              setQueueMap(parsed.queues ?? {});
              setLastSyncedAt(new Date().toISOString());
            } else if (parsed.queues) {
              mergeBatch(parsed.queues);
            }
            setConnected(true);
          } catch {
            // ignore malformed frame
          }
        });

        source.addEventListener('queue:update', (evt) => {
          if (!active) return;
          try {
            const parsed = JSON.parse((evt as MessageEvent).data) as {
              doctorId: string;
              state: DoctorLiveQueueState;
            };
            if (parsed.doctorId && parsed.state) {
              mergeBatch({ [parsed.doctorId]: parsed.state });
            }
          } catch {
            // ignore malformed frame
          }
        });

        source.onopen = () => {
          if (active) setConnected(true);
        };

        source.onerror = () => {
          if (!active) return;
          source?.close();
          source = null;
          if (reconnectTimer) window.clearTimeout(reconnectTimer);
          reconnectTimer = window.setTimeout(() => {
            void fetchInitial();
            connectSse();
          }, 5000);
        };
      } catch {
        // ignore if EventSource unavailable
      }
    };

    void fetchInitial();
    connectSse();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      source?.close();
    };
  }, [dateKey, mergeBatch]);

  const refreshQueueNow = useCallback(async () => {
    try {
      const res = await fetch('/api/queue/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        dateKey?: string;
        queues?: Record<string, DoctorLiveQueueState>;
      };
      if (data.dateKey === dateKeyRef.current && data.queues) {
        mergeBatch(data.queues);
        setConnected(true);
      }
    } catch {
      // ignore network error
    }
  }, [mergeBatch]);

  const bookLivePatient = useCallback(
    async (params: {
      doctorId: string;
      departmentId: string;
      locationLabel: string;
      locationKey?: string;
    }): Promise<{ assignedToken: number; bookedTodayCount: number; state?: DoctorLiveQueueState }> => {
      const safeLocKey = slugifyLocationKey(params.locationKey || params.locationLabel);
      const today = dateKeyRef.current;

      // Run server booking API (works for guests & broadcasts SSE to all devices)
      let serverCount = 0;
      let serverState: DoctorLiveQueueState | undefined;
      try {
        const res = await fetch('/api/queue/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doctorId: params.doctorId,
            departmentId: params.departmentId,
            locationKey: safeLocKey,
            locationLabel: params.locationLabel,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            assignedToken?: number;
            bookedTodayCount?: number;
            state?: DoctorLiveQueueState;
          };
          serverCount = data.bookedTodayCount ?? data.assignedToken ?? 0;
          serverState = data.state;
        }
      } catch {
        // Fallback below
      }

      // Also persist atomically in Firestore when signed in with verified email
      const fsCount = await recordLiveBookingInFirestore({
        doctorId: params.doctorId,
        departmentId: params.departmentId,
        locationLabel: params.locationLabel,
        locationKey: safeLocKey,
      });

      const prevCount =
        queueMap[params.doctorId]?.dateKey === today
          ? queueMap[params.doctorId].bookedTodayCount
          : 0;
      const finalCount = Math.max(prevCount + 1, serverCount, fsCount ?? 0);

      const mergedState: DoctorLiveQueueState = serverState
        ? { ...serverState, bookedTodayCount: Math.max(serverState.bookedTodayCount, finalCount) }
        : {
            dateKey: today,
            doctorId: params.doctorId,
            departmentId: params.departmentId,
            locationKey: safeLocKey,
            locationLabel: params.locationLabel,
            bookedTodayCount: finalCount,
            currentToken: queueMap[params.doctorId]?.currentToken ?? 0,
            delayMins: queueMap[params.doctorId]?.delayMins ?? 0,
            chamberClosed: false,
            statusMessageEn: `${finalCount} patient${finalCount === 1 ? '' : 's'} booked today`,
            statusMessageBn: `আজ মোট ${finalCount} জন রোগী নাম লিখিয়েছেন`,
            updatedAt: new Date().toISOString(),
          };

      mergeBatch({ [params.doctorId]: mergedState });
      return {
        assignedToken: finalCount,
        bookedTodayCount: finalCount,
        state: mergedState,
      };
    },
    [queueMap, mergeBatch]
  );

  const verifyCompounderPin = useCallback(async (pin: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/queue/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = (await res.json()) as { valid?: boolean; error?: string };
      if (!res.ok || !data.valid) {
        return { ok: false, error: data.error || 'Invalid PIN.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not reach clinic server.' };
    }
  }, []);

  const dispatchQueueAction = useCallback(
    async (
      pin: string,
      doctorId: string,
      action: QueueActionType,
      meta?: {
        departmentId?: string;
        locationKey?: string;
        locationLabel?: string;
        count?: number;
      }
    ): Promise<{ ok: boolean; state?: DoctorLiveQueueState; error?: string }> => {
      try {
        const res = await fetch('/api/queue/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pin,
            doctorId,
            action,
            departmentId: meta?.departmentId,
            locationKey: meta?.locationKey,
            locationLabel: meta?.locationLabel,
            count: meta?.count,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          state?: DoctorLiveQueueState;
          error?: string;
        };
        if (!res.ok || !data.state) {
          return { ok: false, error: data.error || 'Failed to update queue.' };
        }
        mergeBatch({ [doctorId]: data.state });
        // If logged in as Admin, mirror update to Firestore for static/mobile clients immediately
        void syncAdminQueueStateToFirestore(data.state);
        return { ok: true, state: data.state };
      } catch {
        return { ok: false, error: 'Network error while updating chamber queue.' };
      }
    },
    [mergeBatch]
  );

  // Aggregate live stats computed strictly for TODAY's IST date
  const liveTotals = useMemo(() => {
    let totalBookedToday = 0;
    let activeChambersToday = 0;
    const byDepartment: Record<string, number> = {};
    const byLocation: Record<string, { booked: number; chambers: number }> = {};

    for (const st of Object.values(queueMap)) {
      if (st.dateKey !== dateKey) continue;
      totalBookedToday += st.bookedTodayCount;
      if (!st.chamberClosed && (st.bookedTodayCount > 0 || st.currentToken > 0)) {
        activeChambersToday += 1;
      }
      byDepartment[st.departmentId] = (byDepartment[st.departmentId] ?? 0) + st.bookedTodayCount;
      const locBucket = byLocation[st.locationKey] ?? { booked: 0, chambers: 0 };
      locBucket.booked += st.bookedTodayCount;
      if (!st.chamberClosed && (st.bookedTodayCount > 0 || st.currentToken > 0)) {
        locBucket.chambers += 1;
      }
      byLocation[st.locationKey] = locBucket;
    }

    return { totalBookedToday, activeChambersToday, byDepartment, byLocation };
  }, [queueMap, dateKey]);

  return {
    dateKey,
    queueMap,
    connected,
    lastSyncedAt,
    liveTotals,
    refreshQueueNow,
    bookLivePatient,
    verifyCompounderPin,
    dispatchQueueAction,
  };
}
