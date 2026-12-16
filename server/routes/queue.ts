import { Router, type Request, type Response } from 'express';

export interface DoctorLiveQueueState {
  doctorId: string;
  currentToken: number;
  delayMins: number;
  chamberClosed: boolean;
  statusMessageEn: string;
  statusMessageBn: string;
  updatedAt: string;
}

type QueueActionType = 'next' | 'prev' | 'delay30' | 'clear_delay' | 'toggle_closed';

// Server-authoritative live queue state per doctor ID
const queueStateMap = new Map<string, DoctorLiveQueueState>();

// Active SSE listeners for real-time broadcast to all connected patient devices/tabs
const sseClients = new Set<Response>();

// Clinic Compounder PIN (configurable via COMPOUNDER_PIN env var; defaults to '1234' for easy demo)
function getClinicPin(): string {
  return process.env.COMPOUNDER_PIN?.trim() || '1234';
}

function defaultState(doctorId: string, initialToken = 10): DoctorLiveQueueState {
  return {
    doctorId,
    currentToken: initialToken,
    delayMins: 0,
    chamberClosed: false,
    statusMessageEn: 'Chamber running on time',
    statusMessageBn: 'চেম্বার সময়মতো চলছে',
    updatedAt: new Date().toISOString(),
  };
}

// Seed initial live tokens matching featured Kolkata/WB doctors so patients see immediate live data
const INITIAL_TOKENS: Record<string, number> = {
  'doc-card-1': 14,
  'doc-card-2': 9,
  'doc-card-3': 6,
  'doc-ped-1': 11,
  'doc-ped-2': 7,
  'doc-gyn-1': 13,
  'doc-gyn-2': 8,
  'doc-gp-1': 16,
  'doc-gp-2': 10,
  'doc-orth-1': 12,
  'doc-orth-2': 5,
  'doc-derm-1': 9,
  'doc-derm-2': 6,
  'doc-ent-1': 10,
  'doc-ent-2': 7,
  'doc-neuro-1': 15,
  'doc-neuro-2': 8,
  'doc-gastro-1': 14,
  'doc-gastro-2': 9,
  'doc-eye-1': 18,
  'doc-eye-2': 11,
  'doc-dent-1': 6,
  'doc-dent-2': 4,
  'doc-psy-1': 5,
  'doc-psy-2': 4,
  'doc-diab-1': 17,
  'doc-diab-2': 9,
  'doc-uro-1': 11,
  'doc-uro-2': 8,
  'doc-pulm-1': 12,
  'doc-pulm-2': 6,
  'doc-onc-1': 9,
  'doc-onc-2': 11,
};

for (const [docId, token] of Object.entries(INITIAL_TOKENS)) {
  queueStateMap.set(docId, defaultState(docId, token));
}

function serializeState(): Record<string, DoctorLiveQueueState> {
  const result: Record<string, DoctorLiveQueueState> = {};
  for (const [k, v] of queueStateMap.entries()) {
    result[k] = v;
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

export const queueRouter = Router();

// GET /api/queue/state — Initial authoritative snapshot of all chambers
queueRouter.get('/queue/state', (_req: Request, res: Response) => {
  res.json({ queues: serializeState() });
});

// GET /api/queue/stream — Real-time Server-Sent Events (SSE) push stream
queueRouter.get('/queue/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  // Send immediate authoritative snapshot upon connection
  res.write(`event: queue:init\ndata: ${JSON.stringify({ queues: serializeState() })}\n\n`);
  sseClients.add(res);

  // Keep-alive heartbeat every 25s
  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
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

// POST /api/queue/action — Server-authoritative Compounder queue mutation + real-time broadcast
queueRouter.post('/queue/action', (req: Request, res: Response) => {
  const body = req.body as {
    pin?: string;
    doctorId?: string;
    action?: QueueActionType;
    initialToken?: number;
  };

  const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
  if (!pin || pin !== getClinicPin()) {
    res.status(401).json({ error: 'Unauthorized: Invalid Clinic PIN.' });
    return;
  }

  const doctorId = typeof body.doctorId === 'string' ? body.doctorId.trim() : '';
  if (!doctorId) {
    res.status(400).json({ error: 'Missing doctorId.' });
    return;
  }

  const validActions: QueueActionType[] = [
    'next',
    'prev',
    'delay30',
    'clear_delay',
    'toggle_closed',
  ];
  if (!body.action || !validActions.includes(body.action)) {
    res.status(400).json({ error: 'Invalid queue action.' });
    return;
  }

  const current =
    queueStateMap.get(doctorId) ??
    defaultState(doctorId, typeof body.initialToken === 'number' ? body.initialToken : 1);

  const next: DoctorLiveQueueState = {
    ...current,
    updatedAt: new Date().toISOString(),
  };

  switch (body.action) {
    case 'next':
      next.chamberClosed = false;
      next.currentToken = current.currentToken + 1;
      next.statusMessageEn = `Now serving Token #${next.currentToken}`;
      next.statusMessageBn = `এখন সিরিয়াল #${next.currentToken} চলছে`;
      break;

    case 'prev':
      next.currentToken = Math.max(1, current.currentToken - 1);
      next.statusMessageEn = `Stepped back to Token #${next.currentToken}`;
      next.statusMessageBn = `আগের সিরিয়াল #${next.currentToken}-এ ফিরে গেছে`;
      break;

    case 'delay30':
      next.chamberClosed = false;
      next.delayMins = current.delayMins + 30;
      next.statusMessageEn = `Doctor delayed by ${next.delayMins} mins`;
      next.statusMessageBn = `ডাক্তার ${next.delayMins} মিনিট দেরিতে আসছেন`;
      break;

    case 'clear_delay':
      next.delayMins = 0;
      next.chamberClosed = false;
      next.statusMessageEn = 'Chamber running on time';
      next.statusMessageBn = 'চেম্বার সময়মতো চলছে';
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
  }

  queueStateMap.set(doctorId, next);

  // Real-time push to all connected patients & compounders
  broadcastEvent('queue:update', { doctorId, state: next });

  res.json({ ok: true, state: next });
});
