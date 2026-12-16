import { useCallback, useEffect, useState } from 'react';

export interface DoctorLiveQueueState {
  doctorId: string;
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
  | 'toggle_closed';

export function useLiveQueueSync() {
  const [queueMap, setQueueMap] = useState<Record<string, DoctorLiveQueueState>>({});
  const [connected, setConnected] = useState(false);

  // Initial authoritative fetch + real-time Server-Sent Events (SSE) subscription
  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    let reconnectTimer: number | null = null;

    const fetchInitial = async () => {
      try {
        const res = await fetch('/api/queue/state');
        if (!res.ok) return;
        const data = (await res.json()) as {
          queues?: Record<string, DoctorLiveQueueState>;
        };
        if (active && data.queues) {
          setQueueMap(data.queues);
        }
      } catch {
        // retry on SSE reconnect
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
              queues?: Record<string, DoctorLiveQueueState>;
            };
            if (parsed.queues) {
              setQueueMap(parsed.queues);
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
              setQueueMap((prev) => ({
                ...prev,
                [parsed.doctorId]: parsed.state,
              }));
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
          setConnected(false);
          source?.close();
          source = null;
          if (reconnectTimer) window.clearTimeout(reconnectTimer);
          reconnectTimer = window.setTimeout(() => {
            void fetchInitial();
            connectSse();
          }, 3000);
        };
      } catch {
        setConnected(false);
      }
    };

    void fetchInitial();
    connectSse();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      source?.close();
    };
  }, []);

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
      initialToken?: number
    ): Promise<{ ok: boolean; state?: DoctorLiveQueueState; error?: string }> => {
      try {
        const res = await fetch('/api/queue/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin, doctorId, action, initialToken }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          state?: DoctorLiveQueueState;
          error?: string;
        };
        if (!res.ok || !data.state) {
          return { ok: false, error: data.error || 'Failed to update queue.' };
        }
        // Immediately reconcile local state alongside SSE broadcast
        setQueueMap((prev) => ({
          ...prev,
          [doctorId]: data.state!,
        }));
        return { ok: true, state: data.state };
      } catch {
        return { ok: false, error: 'Network error while updating chamber queue.' };
      }
    },
    []
  );

  return {
    queueMap,
    connected,
    verifyCompounderPin,
    dispatchQueueAction,
  };
}
