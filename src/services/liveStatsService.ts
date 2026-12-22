import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import {
  getTodayDateKey,
  makeDoctorStatsDocId,
  slugifyLocationKey,
} from '../lib/liveDate';
import type { DoctorLiveQueueState } from '../hooks/useLiveQueueSync';

const LIVE_STATS_COLLECTION = 'doctor_live_stats';
const ADMIN_EMAIL = 'ankitamandal2225@gmail.com';

export function subscribeTodayDoctorLiveStats(
  dateKey: string,
  onData: (items: Record<string, DoctorLiveQueueState>) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, LIVE_STATS_COLLECTION),
    where('dateKey', '==', dateKey),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const next: Record<string, DoctorLiveQueueState> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (!d || d.dateKey !== dateKey || typeof d.doctorId !== 'string') return;
        const ts =
          d.updatedAt && typeof d.updatedAt.toDate === 'function'
            ? (d.updatedAt.toDate() as Date).toISOString()
            : new Date().toISOString();
        next[d.doctorId] = {
          dateKey: d.dateKey,
          doctorId: d.doctorId,
          departmentId: typeof d.departmentId === 'string' ? d.departmentId : 'general_physician',
          locationKey: typeof d.locationKey === 'string' ? d.locationKey : 'all-locations',
          locationLabel: typeof d.locationLabel === 'string' ? d.locationLabel : 'Local Area',
          bookedTodayCount:
            typeof d.bookedTodayCount === 'number' && Number.isFinite(d.bookedTodayCount)
              ? Math.max(0, Math.floor(d.bookedTodayCount))
              : 0,
          currentToken:
            typeof d.currentToken === 'number' && Number.isFinite(d.currentToken)
              ? Math.max(0, Math.floor(d.currentToken))
              : 0,
          delayMins:
            typeof d.delayMins === 'number' && Number.isFinite(d.delayMins)
              ? Math.max(0, Math.floor(d.delayMins))
              : 0,
          chamberClosed: Boolean(d.chamberClosed),
          statusMessageEn: typeof d.statusMessageEn === 'string' ? d.statusMessageEn : '',
          statusMessageBn: typeof d.statusMessageBn === 'string' ? d.statusMessageBn : '',
          updatedAt: ts,
        };
      });
      onData(next);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Atomically increments today's live patient booking count in Firestore when signed in with verified email.
 * Returns the authoritative new count, or null if user is not verified/signed in (caller falls back to server API).
 */
export async function recordLiveBookingInFirestore(params: {
  doctorId: string;
  departmentId: string;
  locationLabel: string;
  locationKey?: string;
}): Promise<number | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const dateKey = getTodayDateKey();
  const statId = makeDoctorStatsDocId(dateKey, params.doctorId);
  const ref = doc(db, LIVE_STATS_COLLECTION, statId);
  const safeLocationLabel = params.locationLabel.trim().slice(0, 120) || 'Local Area';
  const safeLocationKey = slugifyLocationKey(params.locationKey || safeLocationLabel);

  try {
    const updatedCount = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          dateKey,
          doctorId: params.doctorId,
          departmentId: params.departmentId,
          locationKey: safeLocationKey,
          locationLabel: safeLocationLabel,
          bookedTodayCount: 1,
          currentToken: 0,
          delayMins: 0,
          chamberClosed: false,
          statusMessageEn: '1 patient booked today',
          statusMessageBn: 'আজ মোট 1 জন রোগী নাম লিখিয়েছেন',
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const data = snap.data();
      const prevCount =
        typeof data.bookedTodayCount === 'number' ? Math.max(0, Math.floor(data.bookedTodayCount)) : 0;
      const nextCount = Math.min(100000, prevCount + 1);
      tx.update(ref, {
        bookedTodayCount: nextCount,
        locationKey: safeLocationKey,
        locationLabel: safeLocationLabel,
        updatedAt: serverTimestamp(),
      });
      return nextCount;
    });
    return updatedCount;
  } catch {
    return null;
  }
}

/**
 * Syncs admin-triggered Compounder queue/walk-in updates into Firestore so static/mobile clients update live too.
 */
export async function syncAdminQueueStateToFirestore(
  state: DoctorLiveQueueState
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.email !== ADMIN_EMAIL) {
    return false;
  }
  const statId = makeDoctorStatsDocId(state.dateKey, state.doctorId);
  const ref = doc(db, LIVE_STATS_COLLECTION, statId);

  try {
    await runTransaction(db, async (tx) => {
      await tx.get(ref);
      tx.set(ref, {
        dateKey: state.dateKey,
        doctorId: state.doctorId,
        departmentId: state.departmentId,
        locationKey: slugifyLocationKey(state.locationKey || state.locationLabel),
        locationLabel: state.locationLabel.trim().slice(0, 120) || 'Local Area',
        bookedTodayCount: Math.max(0, Math.min(100000, Math.floor(state.bookedTodayCount))),
        currentToken: Math.max(0, Math.min(100000, Math.floor(state.currentToken))),
        delayMins: Math.max(0, Math.min(600, Math.floor(state.delayMins))),
        chamberClosed: Boolean(state.chamberClosed),
        statusMessageEn: state.statusMessageEn.slice(0, 200),
        statusMessageBn: state.statusMessageBn.slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    });
    return true;
  } catch {
    return false;
  }
}
