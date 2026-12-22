import fs from 'fs';
import path from 'path';
import { Router, type Request, type Response } from 'express';
import {
  getTodayDateKey,
  slugifyLocationKey,
} from '../../src/lib/liveDate.ts';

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

interface PersistedQueueSnapshot {
  dateKey: string;
  queues: Record<string, DoctorLiveQueueState>;
}

const PERSIST_PATH = path.join('/tmp', 'docrxfind-live-queue.json');

// Active date bucket (always IST YYYY-MM-DD — zero stale yesterday data!)
let activeDateKey = getTodayDateKey();
const queueStateMap = new Map<string, DoctorLiveQueueState>();

// Active SSE listeners for real-time broadcast to all connected patient devices/tabs
const sseClients = new Set<Response>();

function getClinicPin(): string {
  return process.env.COMPOUNDER_PIN?.trim() || '1234';
}

function sanitizeId(raw: unknown, maxLen = 80): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, maxLen);
}

function sanitizeLabel(raw: unknown, maxLen = 120): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function persistSnapshot(): void {
  try {
    const payload: PersistedQueueSnapshot = {
      dateKey: activeDateKey,
      queues: serializeState(),
    };
    fs.writeFileSync(PERSIST_PATH, JSON.stringify(payload), 'utf8');
  } catch {
    // Non-fatal in read-only containers
  }
}

function loadSnapshotIfToday(): void {
  try {
    if (!fs.existsSync(PERSIST_PATH)) return;
    const raw = fs.readFileSync(PERSIST_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedQueueSnapshot>;
    const today = getTodayDateKey();
    if (parsed.dateKey !== today || !parsed.queues || typeof parsed.queues !== 'object') {
      // Old day data — discard strictly so stale numbers never show!
      activeDateKey = today;
      queueStateMap.clear();
      return;
    }
    activeDateKey = today;
    queueStateMap.clear();
    for (const [docId, st] of Object.entries(parsed.queues)) {
      if (st && st.dateKey === today && typeof st.bookedTodayCount === 'number') {
        queueStateMap.set(docId, st);
      }
    }
  } catch {
    // Start cleanly empty for today
  }
}

function serializeState(): Record<string, DoctorLiveQueueState> {
  const result: Record<string, DoctorLiveQueueState> = {};
  for (const [k, v] of queueStateMap.entries()) {
    if (v.dateKey === activeDateKey) {
      result[k] = v;
    }
  }
  return result;
}

function broadcastEvent(eventName: string, payload: unknown): void {
  const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(chunk);
    } catch {
      sseClients.delete(client);
    }
  }
}

function ensureTodayBucket(): string {
  const today = getTodayDateKey();
  if (today !== activeDateKey) {
    activeDateKey = today;
    queueStateMap.clear();
    persistSnapshot();
    broadcastEvent('queue:init', {
      dateKey: activeDateKey,
      serverTime: new Date().toISOString(),
      queues: {},
    });
  }
  return activeDateKey;
}

function createEmptyTodayState(
  doctorId: string,
  departmentId = 'general_physician',
  locationKey = 'all-locations',
  locationLabel = 'Local Area'
): DoctorLiveQueueState {
  return {
    dateKey: activeDateKey,
    doctorId,
    departmentId: departmentId || 'general_physician',
    locationKey: slugifyLocationKey(locationKey || locationLabel),
    locationLabel: locationLabel || 'Local Area',
    bookedTodayCount: 0,
    currentToken: 0,
    delayMins: 0,
    chamberClosed: false,
    statusMessageEn: 'Ready for live bookings today',
    statusMessageBn: 'আজকের লাইভ সিরিয়াল বুকিং চালু আছে',
    updatedAt: new Date().toISOString(),
  };
}

// Initialize strictly from today's snapshot (zero fake/hardcoded tokens)
loadSnapshotIfToday();

export const queueRouter = Router();

// GET /api/queue/state — Today's authoritative real-time snapshot
queueRouter.get('/queue/state', (_req: Request, res: Response) => {
  const dateKey = ensureTodayBucket();
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({
    dateKey,
    serverTime: new Date().toISOString(),
    queues: serializeState(),
  });
});

// GET /api/queue/stream — Real-time Server-Sent Events (SSE) push stream
queueRouter.get('/queue/stream', (req: Request, res: Response) => {
  const dateKey = ensureTodayBucket();
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(
    `event: queue:init\ndata: ${JSON.stringify({
      dateKey,
      serverTime: new Date().toISOString(),
      queues: serializeState(),
    })}\n\n`
  );
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      ensureTodayBucket();
      res.write(`: heartbeat ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// POST /api/queue/book — Register a live patient booking for today (returns exact live token #)
queueRouter.post('/queue/book', (req: Request, res: Response) => {
  ensureTodayBucket();
  const body = req.body as {
    doctorId?: string;
    departmentId?: string;
    locationKey?: string;
    locationLabel?: string;
  };

  const doctorId = sanitizeId(body.doctorId, 80);
  if (!doctorId) {
    res.status(400).json({ error: 'Missing valid doctorId.' });
    return;
  }

  const departmentId = sanitizeId(body.departmentId, 40) || 'general_physician';
  const locationLabel = sanitizeLabel(body.locationLabel, 120) || 'Local Area';
  const locationKey = slugifyLocationKey(
    typeof body.locationKey === 'string' && body.locationKey.trim()
      ? body.locationKey
      : locationLabel
  );

  const current =
    queueStateMap.get(doctorId) ??
    createEmptyTodayState(doctorId, departmentId, locationKey, locationLabel);

  if (current.chamberClosed) {
    res.status(409).json({
      error: 'Chamber is closed today.',
      state: current,
    });
    return;
  }

  const nextCount = Math.min(100000, current.bookedTodayCount + 1);
  const next: DoctorLiveQueueState = {
    ...current,
    dateKey: activeDateKey,
    departmentId: departmentId || current.departmentId,
    locationKey,
    locationLabel,
    bookedTodayCount: nextCount,
    statusMessageEn:
      current.currentToken > 0
        ? `Now serving #${current.currentToken} · ${nextCount} booked today`
        : `${nextCount} patient${nextCount === 1 ? '' : 's'} booked today`,
    statusMessageBn:
      current.currentToken > 0
        ? `চলছে #${current.currentToken} · আজ মোট ${nextCount} জন বুক করেছেন`
        : `আজ মোট ${nextCount} জন রোগী নাম লিখিয়েছেন`,
    updatedAt: new Date().toISOString(),
  };

  queueStateMap.set(doctorId, next);
  persistSnapshot();
  broadcastEvent('queue:update', { doctorId, state: next });

  res.json({
    ok: true,
    assignedToken: nextCount,
    bookedTodayCount: nextCount,
    state: next,
  });
});

// POST /api/queue/verify-pin — Verify Clinic Compounder PIN
queueRouter.post('/queue/verify-pin', (req: Request, res: Response) => {
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!pin || pin !== getClinicPin()) {
    res.status(401).json({
      valid: false,
      error: 'Invalid Clinic PIN. Please check the 4-digit compounder PIN and try again.',
    });
    return;
  }
  res.json({ valid: true });
});

// POST /api/queue/action — Server-authoritative Compounder queue & walk-in mutation + real-time broadcast
queueRouter.post('/queue/action', (req: Request, res: Response) => {
  ensureTodayBucket();
  const body = req.body as {
    pin?: string;
    doctorId?: string;
    departmentId?: string;
    locationKey?: string;
    locationLabel?: string;
    action?: QueueActionType;
    count?: number;
  };

  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  if (!pin || pin !== getClinicPin()) {
    res.status(401).json({ error: 'Unauthorized: Invalid Clinic PIN.' });
    return;
  }

  const doctorId = sanitizeId(body.doctorId, 80);
  if (!doctorId) {
    res.status(400).json({ error: 'Missing valid doctorId.' });
    return;
  }

  const validActions: QueueActionType[] = [
    'next',
    'prev',
    'delay30',
    'clear_delay',
    'toggle_closed',
    'add_walkin',
    'set_booked_count',
  ];
  if (!body.action || !validActions.includes(body.action)) {
    res.status(400).json({ error: 'Invalid queue action.' });
    return;
  }

  const departmentId = sanitizeId(body.departmentId, 40) || 'general_physician';
  const locationLabel = sanitizeLabel(body.locationLabel, 120) || 'Local Area';
  const locationKey = slugifyLocationKey(
    typeof body.locationKey === 'string' && body.locationKey.trim()
      ? body.locationKey
      : locationLabel
  );

  const current =
    queueStateMap.get(doctorId) ??
    createEmptyTodayState(doctorId, departmentId, locationKey, locationLabel);

  const next: DoctorLiveQueueState = {
    ...current,
    dateKey: activeDateKey,
    departmentId: body.departmentId ? departmentId : current.departmentId,
    locationKey: body.locationKey || body.locationLabel ? locationKey : current.locationKey,
    locationLabel: body.locationLabel ? locationLabel : current.locationLabel,
    updatedAt: new Date().toISOString(),
  };

  switch (body.action) {
    case 'next': {
      next.chamberClosed = false;
      next.currentToken = Math.min(100000, current.currentToken + 1);
      if (next.bookedTodayCount < next.currentToken) {
        next.bookedTodayCount = next.currentToken;
      }
      next.statusMessageEn = `Now serving Token #${next.currentToken} · ${next.bookedTodayCount} booked today`;
      next.statusMessageBn = `এখন সিরিয়াল #${next.currentToken} চলছে · আজ মোট ${next.bookedTodayCount} জন`;
      break;
    }

    case 'prev':
      next.currentToken = Math.max(0, current.currentToken - 1);
      next.statusMessageEn =
        next.currentToken > 0
          ? `Stepped back to Token #${next.currentToken}`
          : 'Waiting for first patient today';
      next.statusMessageBn =
        next.currentToken > 0
          ? `আগের সিরিয়াল #${next.currentToken}-এ ফিরে গেছে`
          : 'আজ প্রথম রোগীর অপেক্ষায়';
      break;

    case 'delay30':
      next.chamberClosed = false;
      next.delayMins = Math.min(600, current.delayMins + 30);
      next.statusMessageEn = `Doctor delayed by ${next.delayMins} mins`;
      next.statusMessageBn = `ডাক্তার ${next.delayMins} মিনিট দেরিতে আসছেন`;
      break;

    case 'clear_delay':
      next.delayMins = 0;
      next.chamberClosed = false;
      next.statusMessageEn =
        next.currentToken > 0
          ? `Chamber running on time · Token #${next.currentToken}`
          : 'Chamber running on time';
      next.statusMessageBn =
        next.currentToken > 0
          ? `চেম্বার সময়মতো চলছে · সিরিয়াল #${next.currentToken}`
          : 'চেম্বার সময়মতো চলছে';
      break;

    case 'toggle_closed':
      next.chamberClosed = !current.chamberClosed;
      if (next.chamberClosed) {
        next.statusMessageEn = 'Chamber Closed Today';
        next.statusMessageBn = 'আজ চেম্বার বন্ধ আছে';
      } else {
        next.delayMins = 0;
        next.statusMessageEn = 'Chamber Reopened — Running Live';
        next.statusMessageBn = 'চেম্বার পুনরায় চালু হয়েছে';
      }
      break;

    case 'add_walkin': {
      const addCount = Math.max(1, Math.min(500, Math.floor(Number(body.count) || 1)));
      next.bookedTodayCount = Math.min(100000, current.bookedTodayCount + addCount);
      next.statusMessageEn = `${next.bookedTodayCount} patients registered today`;
      next.statusMessageBn = `আজ মোট ${next.bookedTodayCount} জন রোগী নাম লিখিয়েছেন`;
      break;
    }

    case 'set_booked_count': {
      const exact = Math.max(0, Math.min(100000, Math.floor(Number(body.count) || 0)));
      next.bookedTodayCount = exact;
      if (next.currentToken > exact) {
        next.currentToken = exact;
      }
      next.statusMessageEn = `${exact} patients registered today`;
      next.statusMessageBn = `আজ মোট ${exact} জন রোগী নাম লিখিয়েছেন`;
      break;
    }
  }

  queueStateMap.set(doctorId, next);
  persistSnapshot();
  broadcastEvent('queue:update', { doctorId, state: next });

  res.json({ ok: true, state: next });
});
