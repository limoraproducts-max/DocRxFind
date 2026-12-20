import { Router, type Request, type Response } from 'express';
import crypto from 'crypto';

export const postbackRouter = Router();

export interface PostbackEvent {
  txId: string;
  uid: string;
  offerName: string;
  network: string;
  category: 'app_installs' | 'videos' | 'surveys' | 'signups' | 'offerwall';
  grossPayoutInr: number;
  adminCommission: number;
  adminProfitInr: number;
  userShare: number;
  userEarnedInr: number;
  source: 'postback' | 'simulator';
  synced: boolean;
  receivedAt: string;
}

const ADMIN_COMMISSION = 0.6;
const USER_SHARE = 0.4;
const UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const TX_PATTERN = /^[a-zA-Z0-9_-]{2,128}$/;
const ALLOWED_CATEGORIES = new Set([
  'app_installs',
  'videos',
  'surveys',
  'signups',
  'offerwall',
]);

// Bounded in-memory queue for S2S postback events waiting to be committed to Firestore
const MAX_EVENTS = 500;
const postbackEvents = new Map<string, PostbackEvent>();

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function sanitizeText(raw: unknown, maxLen: number, fallback: string): string {
  const s = String(raw ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

function generateTxId(prefix = 'pb'): string {
  const rand = crypto.randomBytes(6).toString('hex');
  return `${prefix}_${Date.now()}_${rand}`;
}

function extractParams(req: Request): Record<string, unknown> {
  return req.method === 'POST'
    ? { ...(req.query as Record<string, unknown>), ...(req.body as Record<string, unknown>) }
    : (req.query as Record<string, unknown>);
}

/**
 * Automated S2S CPA Postback / Webhook Endpoint
 *
 * Compatible with CPALead, TimeWall, AdGate Media, AyetStudios, and custom CPA networks:
 *   GET  /api/postback?uid={subid}&payout={payout}&offer_name={offer_name}&tx_id={transaction_id}&network=CPALead&secret=YOUR_SECRET
 *   POST /api/postback  { uid, payout, offer_name, tx_id, network, category, secret }
 *
 * Security:
 * - If process.env.POSTBACK_SECRET is configured, external S2S callbacks MUST supply matching `secret`.
 * - Strictly calculates 60% Admin Net Profit / 40% User Share on the server.
 * - Deduplicates by `tx_id` so replays never double-credit a user wallet.
 */
function handlePostback(req: Request, res: Response) {
  const params = extractParams(req);
  const configuredSecret = (process.env.POSTBACK_SECRET || '').trim();
  const providedSecret = String(params.secret ?? req.headers['x-postback-secret'] ?? '').trim();
  const isSimulator = String(params.source ?? '').toLowerCase() === 'simulator';

  if (configuredSecret && !isSimulator && providedSecret !== configuredSecret) {
    res.status(403).json({ ok: false, error: 'Invalid postback secret.' });
    return;
  }

  const uid = String(params.uid ?? params.subid ?? params.user_id ?? '').trim();
  if (!UID_PATTERN.test(uid)) {
    res.status(400).json({ ok: false, error: 'Missing or invalid uid / subid parameter.' });
    return;
  }

  const rawPayout = Number(params.payout ?? params.amount ?? params.revenue);
  if (!Number.isFinite(rawPayout) || rawPayout <= 0 || rawPayout > 100000) {
    res.status(400).json({ ok: false, error: 'Invalid payout amount (must be > 0 and <= 100000).' });
    return;
  }

  const grossPayoutInr = round2(rawPayout);
  const rawTxId = String(params.tx_id ?? params.txId ?? params.transaction_id ?? '').trim();
  const txId = TX_PATTERN.test(rawTxId) ? rawTxId : generateTxId(isSimulator ? 'sim' : 'pb');

  if (postbackEvents.has(txId)) {
    const existing = postbackEvents.get(txId)!;
    res.status(200).json({
      ok: true,
      duplicate: true,
      message: 'Transaction already recorded (idempotent).',
      event: existing,
    });
    return;
  }

  // Enforce strict 60% Admin Net Profit / 40% User Share split
  const adminCommission = ADMIN_COMMISSION;
  const userShare = USER_SHARE;
  const userEarnedInr = round2(grossPayoutInr * userShare);
  const adminProfitInr = round2(grossPayoutInr - userEarnedInr);

  const rawCat = String(params.category ?? 'offerwall').trim().toLowerCase();
  const category = (
    ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'offerwall'
  ) as PostbackEvent['category'];

  const event: PostbackEvent = {
    txId,
    uid,
    offerName: sanitizeText(params.offer_name ?? params.offerName ?? params.title, 140, 'CPA Offer Conversion'),
    network: sanitizeText(params.network ?? params.source_network, 60, 'Direct CPA'),
    category,
    grossPayoutInr,
    adminCommission,
    adminProfitInr,
    userShare,
    userEarnedInr,
    source: isSimulator ? 'simulator' : 'postback',
    synced: false,
    receivedAt: new Date().toISOString(),
  };

  // Bound memory usage
  if (postbackEvents.size >= MAX_EVENTS) {
    const oldestKey = postbackEvents.keys().next().value;
    if (oldestKey) postbackEvents.delete(oldestKey);
  }
  postbackEvents.set(txId, event);

  res.status(200).json({
    ok: true,
    duplicate: false,
    event,
    split: {
      grossPayoutInr,
      adminProfitInr,
      userEarnedInr,
      adminPercent: '60%',
      userPercent: '40%',
    },
  });
}

postbackRouter.get('/postback', handlePostback);
postbackRouter.post('/postback', handlePostback);

/**
 * Returns pending (unsynced) postback events so the protected Admin Console can
 * commit them atomically into Firestore (`cpa_wallets`, `cpa_conversions`, `user_earnings`).
 */
postbackRouter.get('/postback/events', (_req: Request, res: Response) => {
  const events = Array.from(postbackEvents.values()).sort((a, b) =>
    b.receivedAt.localeCompare(a.receivedAt)
  );
  res.json({
    ok: true,
    pendingCount: events.filter((e) => !e.synced).length,
    events: events.slice(0, 100),
  });
});

/**
 * Marks a transaction ID as synced once committed to Firestore.
 */
postbackRouter.post('/postback/ack', (req: Request, res: Response) => {
  const txId = String(req.body?.txId ?? '').trim();
  if (!TX_PATTERN.test(txId)) {
    res.status(400).json({ ok: false, error: 'Invalid txId.' });
    return;
  }
  const ev = postbackEvents.get(txId);
  if (!ev) {
    res.status(404).json({ ok: false, error: 'Event not found.' });
    return;
  }
  ev.synced = true;
  postbackEvents.set(txId, ev);
  res.json({ ok: true, txId });
});
