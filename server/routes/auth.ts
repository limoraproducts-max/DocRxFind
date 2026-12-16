import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type {
  BloodGroup,
  ContactMessageRecord,
  LanguageCode,
  UserProfile,
} from '../../src/types/healthcare.ts';

const VALID_BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const VALID_LANGUAGES: LanguageCode[] = ['en', 'bn', 'hi'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[0-9+\-\s()]{7,20}$/;

// Ephemeral in-memory fallback signing key if SESSION_SECRET is unset (never hardcoded)
const SIGNING_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex'));

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'doctors-khoj-auth.json');

interface StoredAccount {
  id: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  profile: UserProfile;
  createdAt: string;
  updatedAt: string;
}

interface PersistedStore {
  accounts: StoredAccount[];
  contactMessages: ContactMessageRecord[];
}

interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    email: string;
    token: string;
  };
}

const revokedTokens = new Set<string>();

function loadStore(): PersistedStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { accounts: [], contactMessages: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
    };
  } catch {
    return { accounts: [], contactMessages: [] };
  }
}

function persistStore(store: PersistedStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), { mode: 0o600 });
  } catch (err) {
    console.error('Failed to persist Doctors Khoj auth store:', err);
  }
}

const store: PersistedStore = loadStore();

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function signSessionToken(userId: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      email,
      jti: crypto.randomBytes(12).toString('hex'),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { sub: string; email: string } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(payloadB64)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }

  if (providedSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: unknown;
      email?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return { sub: parsed.sub, email: parsed.email };
  } catch {
    return null;
  }
}

function requireBearerAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifySessionToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  const exists = store.accounts.some((acc) => acc.id === decoded.sub);
  if (!exists) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.authUser = { id: decoded.sub, email: decoded.email, token };
  next();
}

export const authRouter = Router();

// Sign Up with Email, Password & Complete Patient Profile
authRouter.post('/auth/signup', (req, res) => {
  const body = req.body ?? {};
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const age = Number(body.age);
  const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const bloodGroup: BloodGroup = VALID_BLOOD_GROUPS.includes(body.bloodGroup)
    ? body.bloodGroup
    : 'O+';
  const hasHealthIssue = Boolean(body.hasHealthIssue);
  const healthIssueDetails =
    hasHealthIssue && typeof body.healthIssueDetails === 'string'
      ? body.healthIssueDetails.trim().slice(0, 500)
      : '';
  const preferredLanguage: LanguageCode = VALID_LANGUAGES.includes(body.preferredLanguage)
    ? body.preferredLanguage
    : 'en';

  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({ error: 'Please enter your full name (2 to 100 characters).' });
    return;
  }
  if (!Number.isFinite(age) || age < 1 || age > 120) {
    res.status(400).json({ error: 'Please enter a valid age between 1 and 120.' });
    return;
  }
  if (!MOBILE_REGEX.test(mobileNumber)) {
    res.status(400).json({ error: 'Please enter a valid mobile number (7 to 20 digits).' });
    return;
  }
  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }
  if (address.length < 3 || address.length > 300) {
    res.status(400).json({ error: 'Please enter your full home address.' });
    return;
  }
  if (hasHealthIssue && healthIssueDetails.length < 2) {
    res.status(400).json({ error: 'Please briefly describe your health problem or select "No".' });
    return;
  }

  const duplicate = store.accounts.find((acc) => acc.email === email);
  if (duplicate) {
    res.status(409).json({
      error: 'An account with this email already exists. Please switch to the Login tab.',
    });
    return;
  }

  const userId = `usr_${crypto.randomBytes(10).toString('hex')}`;
  const { salt, hash } = hashPassword(password);
  const now = new Date().toISOString();

  const profile: UserProfile = {
    id: userId,
    fullName,
    age: Math.round(age),
    mobileNumber,
    address,
    hasHealthIssue,
    healthIssueDetails,
    bloodGroup,
    preferredLanguage,
    largeTextMode: false,
    savedProviderIds: ['doc-1', 'hosp-1', 'bb-1'],
    emergencyContactName: '',
    emergencyContactPhone: '',
  };

  store.accounts.push({
    id: userId,
    email,
    passwordSalt: salt,
    passwordHash: hash,
    profile,
    createdAt: now,
    updatedAt: now,
  });
  persistStore(store);

  const token = signSessionToken(userId, email);
  res.status(201).json({
    token,
    email,
    profile,
  });
});

// Login with Email & Password
authRouter.post('/auth/login', (req, res) => {
  const body = req.body ?? {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email) || password.length < 1 || password.length > 128) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }

  const account = store.accounts.find((acc) => acc.email === email);
  if (!account || !verifyPassword(password, account.passwordSalt, account.passwordHash)) {
    res.status(401).json({ error: 'Incorrect email or password. Please check and try again.' });
    return;
  }

  const token = signSessionToken(account.id, account.email);
  res.json({
    token,
    email: account.email,
    profile: account.profile,
  });
});

// Logout (revoke Bearer session token)
authRouter.post('/auth/logout', requireBearerAuth, (req: AuthenticatedRequest, res) => {
  if (req.authUser?.token) {
    revokedTokens.add(req.authUser.token);
  }
  res.json({ ok: true });
});

// Get current authenticated patient profile
authRouter.get('/auth/me', requireBearerAuth, (req: AuthenticatedRequest, res) => {
  const account = store.accounts.find((acc) => acc.id === req.authUser?.id);
  if (!account) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({
    email: account.email,
    profile: account.profile,
  });
});

// Update current authenticated patient profile
authRouter.put('/auth/profile', requireBearerAuth, (req: AuthenticatedRequest, res) => {
  const account = store.accounts.find((acc) => acc.id === req.authUser?.id);
  if (!account) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const body = req.body ?? {};
  const next: UserProfile = { ...account.profile };

  if (typeof body.fullName === 'string') {
    const trimmed = body.fullName.trim();
    if (trimmed.length >= 2 && trimmed.length <= 100) next.fullName = trimmed;
  }
  if (body.age !== undefined) {
    const parsedAge = Number(body.age);
    if (Number.isFinite(parsedAge) && parsedAge >= 1 && parsedAge <= 120) {
      next.age = Math.round(parsedAge);
    }
  }
  if (typeof body.mobileNumber === 'string') {
    const trimmed = body.mobileNumber.trim();
    if (MOBILE_REGEX.test(trimmed)) next.mobileNumber = trimmed;
  }
  if (typeof body.address === 'string') {
    const trimmed = body.address.trim();
    if (trimmed.length >= 3 && trimmed.length <= 300) next.address = trimmed;
  }
  if (typeof body.hasHealthIssue === 'boolean') {
    next.hasHealthIssue = body.hasHealthIssue;
  }
  if (typeof body.healthIssueDetails === 'string') {
    next.healthIssueDetails = body.healthIssueDetails.trim().slice(0, 500);
  }
  if (typeof body.bloodGroup === 'string' && VALID_BLOOD_GROUPS.includes(body.bloodGroup as BloodGroup)) {
    next.bloodGroup = body.bloodGroup as BloodGroup;
  }
  if (typeof body.preferredLanguage === 'string' && VALID_LANGUAGES.includes(body.preferredLanguage as LanguageCode)) {
    next.preferredLanguage = body.preferredLanguage as LanguageCode;
  }
  if (typeof body.largeTextMode === 'boolean') {
    next.largeTextMode = body.largeTextMode;
  }
  if (Array.isArray(body.savedProviderIds)) {
    next.savedProviderIds = body.savedProviderIds
      .filter((id: unknown): id is string => typeof id === 'string' && id.length <= 64)
      .slice(0, 50);
  }
  if (typeof body.emergencyContactName === 'string') {
    next.emergencyContactName = body.emergencyContactName.trim().slice(0, 100);
  }
  if (typeof body.emergencyContactPhone === 'string') {
    next.emergencyContactPhone = body.emergencyContactPhone.trim().slice(0, 20);
  }

  account.profile = next;
  account.updatedAt = new Date().toISOString();
  persistStore(store);

  res.json({ profile: account.profile });
});

// Get authenticated user's own Contact Us messages
authRouter.get('/contact', requireBearerAuth, (req: AuthenticatedRequest, res) => {
  const uid = req.authUser?.id;
  const mine = store.contactMessages
    .filter((msg) => msg.uid === uid)
    .slice(0, 20);
  res.json({ messages: mine });
});

// Submit a Contact Us message for the authenticated user
authRouter.post('/contact', requireBearerAuth, (req: AuthenticatedRequest, res) => {
  const uid = req.authUser?.id;
  if (!uid) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const body = req.body ?? {};
  const senderName = typeof body.senderName === 'string' ? body.senderName.trim() : '';
  const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (senderName.length < 2 || senderName.length > 100) {
    res.status(400).json({ error: 'Please enter your name.' });
    return;
  }
  if (!MOBILE_REGEX.test(mobileNumber)) {
    res.status(400).json({ error: 'Please enter a valid mobile number.' });
    return;
  }
  if (subject.length < 2 || subject.length > 120) {
    res.status(400).json({ error: 'Please enter a short subject.' });
    return;
  }
  if (message.length < 5 || message.length > 1500) {
    res.status(400).json({ error: 'Please enter a message (5 to 1500 characters).' });
    return;
  }

  const record: ContactMessageRecord = {
    id: `msg_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    uid,
    senderName,
    mobileNumber,
    subject,
    message,
    status: 'submitted',
    createdAtText: new Date().toLocaleString(),
  };

  store.contactMessages.unshift(record);
  persistStore(store);

  res.status(201).json({ message: record });
});
