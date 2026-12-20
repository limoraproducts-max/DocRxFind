import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CPA_CONFIG,
  CPA_PAYMENT_PATTERNS,
  DEFAULT_OFFERWALL_TEMPLATES,
  PayoutMethod,
  PayoutStatus,
  STARTER_TASK_TEMPLATES,
  TaskCategory,
  TaskIconKey,
  calculateRevenueSplit,
  isAdminEmail,
  round2,
} from '../config/cpaConfig';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';

export interface RevenueSettings {
  adminCommission: number;
  userShare: number;
  minWithdrawalInr: number;
  currencySymbol: string;
  updatedAt: Timestamp | null;
}

export interface OfferwallProvider {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  avgRewardLabel: string;
  iframeUrlTemplate: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CpaTask {
  id: string;
  title: string;
  category: TaskCategory;
  iconKey: TaskIconKey;
  stepOne: string;
  stepTwo: string;
  trackingUrlTemplate: string;
  network: string;
  estimatedTime: string;
  userRewardInr: number; // 40% share ONLY — gross payout isolated in admin_task_margins
  featured: boolean;
  active: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AdminTaskMargin {
  taskId: string;
  title: string;
  advertiserPayoutInr: number;
  adminCommission: number;
  adminProfitInr: number;
  userShare: number;
  userRewardInr: number;
  updatedAt: Timestamp | null;
}

export interface CpaWallet {
  uid: string;
  email: string;
  displayName: string;
  balanceInr: number;
  totalEarnedInr: number;
  totalWithdrawnInr: number;
  pendingWithdrawalInr: number;
  completedTasks: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserEarning {
  id: string;
  txId: string;
  uid: string;
  offerName: string;
  network: string;
  category: string;
  userEarnedInr: number;
  status: 'credited';
  createdAt: Timestamp | null;
}

export interface CpaConversion {
  id: string;
  txId: string;
  uid: string;
  offerName: string;
  network: string;
  category: string;
  grossPayoutInr: number;
  adminCommission: number;
  adminProfitInr: number;
  userShare: number;
  userEarnedInr: number;
  source: 'postback' | 'simulator' | 'manual';
  status: 'credited';
  createdAt: Timestamp | null;
}

export type CpaPaymentDetails =
  | { upiId: string }
  | { paytmMobile: string }
  | {
      accountHolderName: string;
      accountNumber: string;
      ifscCode: string;
      bankName: string;
    }
  | { paypalEmail: string };

export interface CpaWithdrawal {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  amountInr: number;
  method: PayoutMethod;
  paymentSummary: string;
  paymentDetails: CpaPaymentDetails;
  status: PayoutStatus;
  adminNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

function cleanDisplayName(raw?: string | null, email?: string | null): string {
  const s = (raw || '').trim();
  if (s.length >= 1) return s.slice(0, 100);
  return ((email || 'Member').split('@')[0].trim() || 'Member').slice(0, 100);
}

// ==========================================
// Revenue Settings (settings/revenue)
// ==========================================

export function subscribeRevenueSettings(
  onData: (settings: RevenueSettings) => void
): () => void {
  const ref = doc(db, 'settings', 'revenue');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({
          adminCommission: CPA_CONFIG.DEFAULT_ADMIN_COMMISSION,
          userShare: CPA_CONFIG.DEFAULT_USER_SHARE,
          minWithdrawalInr: CPA_CONFIG.MIN_WITHDRAWAL_INR,
          currencySymbol: CPA_CONFIG.CURRENCY_SYMBOL,
          updatedAt: null,
        });
        return;
      }
      onData(snap.data() as RevenueSettings);
    },
    () => {
      onData({
        adminCommission: CPA_CONFIG.DEFAULT_ADMIN_COMMISSION,
        userShare: CPA_CONFIG.DEFAULT_USER_SHARE,
        minWithdrawalInr: CPA_CONFIG.MIN_WITHDRAWAL_INR,
        currencySymbol: CPA_CONFIG.CURRENCY_SYMBOL,
        updatedAt: null,
      });
    }
  );
}

export async function adminSaveRevenueSettings(
  adminUser: User,
  adminCommission: number,
  minWithdrawalInr: number
): Promise<void> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }
  const safeAdmin = round2(Math.min(0.95, Math.max(0.05, adminCommission)));
  const safeUser = round2(1 - safeAdmin);
  const safeMin = Math.max(1, Math.min(10000, Math.round(minWithdrawalInr)));
  try {
    await setDoc(doc(db, 'settings', 'revenue'), {
      adminCommission: safeAdmin,
      userShare: safeUser,
      minWithdrawalInr: safeMin,
      currencySymbol: '₹',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/revenue');
  }
}

// ==========================================
// User Wallet (`cpa_wallets/{uid}`)
// ==========================================

export async function ensureCpaWallet(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const path = `cpa_wallets/${user.uid}`;
  const ref = doc(db, 'cpa_wallets', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: (user.email || '').trim().slice(0, 150),
        displayName: cleanDisplayName(user.displayName, user.email),
        balanceInr: 0,
        totalEarnedInr: 0,
        totalWithdrawnInr: 0,
        pendingWithdrawalInr: 0,
        completedTasks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeCpaWallet(
  uid: string,
  onData: (wallet: CpaWallet | null) => void,
  onError: (err: Error) => void
): () => void {
  const path = `cpa_wallets/${uid}`;
  return onSnapshot(
    doc(db, 'cpa_wallets', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as CpaWallet) : null);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAllWalletsAdmin(
  onData: (wallets: CpaWallet[]) => void
): () => void {
  const q = query(collection(db, 'cpa_wallets'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as CpaWallet));
    },
    () => {
      onData([]);
    }
  );
}

// ==========================================
// Offerwalls & Micro-Tasks Catalog
// ==========================================

export function subscribeOfferwalls(
  onData: (items: OfferwallProvider[]) => void
): () => void {
  const q = query(
    collection(db, 'offerwalls'),
    orderBy('sortOrder', 'asc'),
    limit(CPA_CONFIG.OFFERWALLS_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OfferwallProvider, 'id'>),
        }))
      );
    },
    () => onData([])
  );
}

export function subscribeCpaTasks(onData: (items: CpaTask[]) => void): () => void {
  const q = query(
    collection(db, 'cpa_tasks'),
    orderBy('createdAt', 'desc'),
    limit(CPA_CONFIG.TASKS_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CpaTask, 'id'>),
        }))
      );
    },
    () => onData([])
  );
}

export function subscribeAdminTaskMargins(
  onData: (map: Record<string, AdminTaskMargin>) => void
): () => void {
  const q = query(collection(db, 'admin_task_margins'), limit(CPA_CONFIG.TASKS_LIMIT));
  return onSnapshot(
    q,
    (snap) => {
      const next: Record<string, AdminTaskMargin> = {};
      for (const d of snap.docs) {
        next[d.id] = d.data() as AdminTaskMargin;
      }
      onData(next);
    },
    () => onData({})
  );
}

export async function adminSeedDefaultCatalog(
  adminUser: User,
  settings: RevenueSettings
): Promise<void> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }
  const batch = writeBatch(db);

  // Ensure settings/revenue exists
  batch.set(doc(db, 'settings', 'revenue'), {
    adminCommission: settings.adminCommission,
    userShare: settings.userShare,
    minWithdrawalInr: settings.minWithdrawalInr,
    currencySymbol: '₹',
    updatedAt: serverTimestamp(),
  });

  // Seed 4 standard CPA Offerwalls
  for (const wall of DEFAULT_OFFERWALL_TEMPLATES) {
    batch.set(doc(db, 'offerwalls', wall.id), {
      name: wall.name,
      tagline: wall.tagline,
      badge: wall.badge,
      avgRewardLabel: wall.avgRewardLabel,
      iframeUrlTemplate: wall.iframeUrlTemplate,
      enabled: wall.enabled,
      sortOrder: wall.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Seed 4 starter high-converting CPA tasks (splitting 60% admin / 40% user)
  for (const t of STARTER_TASK_TEMPLATES) {
    const taskRef = doc(collection(db, 'cpa_tasks'));
    const split = calculateRevenueSplit(
      t.advertiserPayoutInr,
      settings.adminCommission,
      settings.userShare
    );
    batch.set(taskRef, {
      title: t.title,
      category: t.category,
      iconKey: t.iconKey,
      stepOne: t.stepOne,
      stepTwo: t.stepTwo,
      trackingUrlTemplate: '',
      network: t.network,
      estimatedTime: t.estimatedTime,
      userRewardInr: split.userEarnedInr,
      featured: t.featured,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admin_task_margins', taskRef.id), {
      taskId: taskRef.id,
      title: t.title,
      advertiserPayoutInr: split.grossPayoutInr,
      adminCommission: settings.adminCommission,
      adminProfitInr: split.adminProfitInr,
      userShare: settings.userShare,
      userRewardInr: split.userEarnedInr,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'offerwalls/cpa_tasks');
  }
}

export async function adminUpsertOfferwall(
  adminUser: User,
  payload: {
    id: string;
    name: string;
    tagline: string;
    badge: string;
    avgRewardLabel: string;
    iframeUrlTemplate: string;
    enabled: boolean;
    sortOrder: number;
  }
): Promise<void> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }
  const cleanId = payload.id
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  const cleanUrl = payload.iframeUrlTemplate.trim();
  if (cleanUrl && !cleanUrl.startsWith('https://')) {
    throw new Error('Offerwall iframe URL must start with https://');
  }
  const ref = doc(db, 'offerwalls', cleanId);
  try {
    const existing = await getDoc(ref);
    await setDoc(ref, {
      name: payload.name.trim().slice(0, 60),
      tagline: payload.tagline.trim().slice(0, 140),
      badge: payload.badge.trim().slice(0, 40),
      avgRewardLabel: payload.avgRewardLabel.trim().slice(0, 60),
      iframeUrlTemplate: cleanUrl.slice(0, 500),
      enabled: payload.enabled,
      sortOrder: Math.max(0, Math.min(1000, Math.round(payload.sortOrder))),
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `offerwalls/${cleanId}`);
  }
}

export async function adminCreateTask(
  adminUser: User,
  input: {
    title: string;
    category: TaskCategory;
    iconKey: TaskIconKey;
    stepOne: string;
    stepTwo: string;
    trackingUrlTemplate: string;
    network: string;
    estimatedTime: string;
    advertiserPayoutInr: number;
    featured: boolean;
  },
  settings: RevenueSettings
): Promise<string> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }
  const url = input.trackingUrlTemplate.trim();
  if (url && !url.startsWith('https://')) {
    throw new Error('Affiliate / Tracking URL must start with https://');
  }
  const payout = round2(Number(input.advertiserPayoutInr));
  if (!Number.isFinite(payout) || payout <= 0) {
    throw new Error('Enter a valid Advertiser Payout amount (> ₹0).');
  }
  const split = calculateRevenueSplit(payout, settings.adminCommission, settings.userShare);
  const taskRef = doc(collection(db, 'cpa_tasks'));
  const batch = writeBatch(db);

  // Public task document (STRICTLY exposes 40% userRewardInr only!)
  batch.set(taskRef, {
    title: input.title.trim().slice(0, 120),
    category: input.category,
    iconKey: input.iconKey,
    stepOne: input.stepOne.trim().slice(0, 180),
    stepTwo: input.stepTwo.trim().slice(0, 180),
    trackingUrlTemplate: url.slice(0, 500),
    network: input.network.trim().slice(0, 60) || 'Direct CPA',
    estimatedTime: input.estimatedTime.trim().slice(0, 40) || '2 min',
    userRewardInr: split.userEarnedInr,
    featured: input.featured,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Admin-only margin record (gross payout + 60% admin profit)
  batch.set(doc(db, 'admin_task_margins', taskRef.id), {
    taskId: taskRef.id,
    title: input.title.trim().slice(0, 120),
    advertiserPayoutInr: split.grossPayoutInr,
    adminCommission: settings.adminCommission,
    adminProfitInr: split.adminProfitInr,
    userShare: settings.userShare,
    userRewardInr: split.userEarnedInr,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return taskRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cpa_tasks');
  }
}

export async function adminDeleteTask(adminUser: User, taskId: string): Promise<void> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }
  try {
    await deleteDoc(doc(db, 'cpa_tasks', taskId));
    await deleteDoc(doc(db, 'admin_task_margins', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cpa_tasks/${taskId}`);
  }
}

// ==========================================
// Automated Postback Conversion Commit (Atomic 60/40 Split)
// ==========================================

export async function adminCommitConversion(
  adminUser: User,
  payload: {
    txId: string;
    uid: string;
    offerName: string;
    network: string;
    category: string;
    grossPayoutInr: number;
    source: 'postback' | 'simulator' | 'manual';
  },
  settings: RevenueSettings
): Promise<{ userEarnedInr: number; adminProfitInr: number }> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }
  const cleanTxId = payload.txId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const split = calculateRevenueSplit(
    payload.grossPayoutInr,
    settings.adminCommission,
    settings.userShare
  );

  const convRef = doc(db, 'cpa_conversions', cleanTxId);
  const earningRef = doc(db, 'user_earnings', cleanTxId);
  const walletRef = doc(db, 'cpa_wallets', payload.uid.trim());

  try {
    await runTransaction(db, async (tx) => {
      const existingConv = await tx.get(convRef);
      if (existingConv.exists()) {
        throw new Error(`Transaction ${cleanTxId} was already credited (idempotent guard).`);
      }
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) {
        throw new Error(
          `Wallet not found for UID "${payload.uid}". Make sure the user has signed in at least once.`
        );
      }

      const wallet = walletSnap.data() as CpaWallet;
      const nextBalance = round2((wallet.balanceInr || 0) + split.userEarnedInr);
      const nextTotalEarned = round2((wallet.totalEarnedInr || 0) + split.userEarnedInr);
      const nextCompleted = (wallet.completedTasks || 0) + 1;

      tx.update(walletRef, {
        balanceInr: nextBalance,
        totalEarnedInr: nextTotalEarned,
        completedTasks: nextCompleted,
        updatedAt: serverTimestamp(),
      });

      // Admin-only full revenue split ledger
      tx.set(convRef, {
        txId: cleanTxId,
        uid: payload.uid.trim(),
        offerName: payload.offerName.trim().slice(0, 140),
        network: payload.network.trim().slice(0, 60),
        category: payload.category.trim().slice(0, 40) || 'offerwall',
        grossPayoutInr: split.grossPayoutInr,
        adminCommission: settings.adminCommission,
        adminProfitInr: split.adminProfitInr,
        userShare: settings.userShare,
        userEarnedInr: split.userEarnedInr,
        source: payload.source,
        status: 'credited',
        createdAt: serverTimestamp(),
      });

      // User-facing earning credit feed (ZERO admin margin leakage)
      tx.set(earningRef, {
        txId: cleanTxId,
        uid: payload.uid.trim(),
        offerName: payload.offerName.trim().slice(0, 140),
        network: payload.network.trim().slice(0, 60),
        category: payload.category.trim().slice(0, 40) || 'offerwall',
        userEarnedInr: split.userEarnedInr,
        status: 'credited',
        createdAt: serverTimestamp(),
      });
    });

    return {
      userEarnedInr: split.userEarnedInr,
      adminProfitInr: split.adminProfitInr,
    };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('already credited') || err.message.includes('Wallet not found'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `cpa_conversions/${cleanTxId}`);
  }
}

export function subscribeUserEarnings(
  uid: string,
  onData: (items: UserEarning[]) => void
): () => void {
  const q = query(
    collection(db, 'user_earnings'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(CPA_CONFIG.USER_EARNINGS_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UserEarning, 'id'>),
        }))
      );
    },
    () => onData([])
  );
}

export function subscribeAllConversionsAdmin(
  onData: (items: CpaConversion[]) => void
): () => void {
  const q = query(
    collection(db, 'cpa_conversions'),
    orderBy('createdAt', 'desc'),
    limit(CPA_CONFIG.ADMIN_CONVERSIONS_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CpaConversion, 'id'>),
        }))
      );
    },
    () => onData([])
  );
}

// ==========================================
// 100-Unit (₹100) Manual Withdrawal Queue
// ==========================================

export interface CpaWithdrawalInput {
  amountInr: number;
  method: PayoutMethod;
  upiId?: string;
  paytmMobile?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  paypalEmail?: string;
}

function buildPaymentDetails(input: CpaWithdrawalInput): {
  paymentDetails: CpaPaymentDetails;
  paymentSummary: string;
} {
  if (input.method === 'upi') {
    const upiId = (input.upiId || '').trim();
    if (!CPA_PAYMENT_PATTERNS.upiId.test(upiId)) {
      throw new Error('Enter a valid UPI ID (example: name@oksbi or 9876543210@ybl).');
    }
    return { paymentDetails: { upiId }, paymentSummary: `UPI: ${upiId}` };
  }
  if (input.method === 'paytm') {
    const paytmMobile = (input.paytmMobile || '').trim();
    if (!CPA_PAYMENT_PATTERNS.paytmMobile.test(paytmMobile)) {
      throw new Error('Enter a valid 10–15 digit Paytm mobile number.');
    }
    return { paymentDetails: { paytmMobile }, paymentSummary: `Paytm: ${paytmMobile}` };
  }
  if (input.method === 'bank') {
    const accountHolderName = (input.accountHolderName || '').trim();
    const accountNumber = (input.accountNumber || '').replace(/\s+/g, '');
    const ifscCode = (input.ifscCode || '').trim().toUpperCase();
    const bankName = (input.bankName || '').trim();
    if (accountHolderName.length < 2) throw new Error('Enter the full Account Holder Name.');
    if (!CPA_PAYMENT_PATTERNS.accountNumber.test(accountNumber)) {
      throw new Error('Account Number must be 8–24 digits.');
    }
    if (!CPA_PAYMENT_PATTERNS.ifscCode.test(ifscCode)) {
      throw new Error('IFSC Code must be 11 characters (example: SBIN0001234).');
    }
    if (bankName.length < 2) throw new Error('Enter your Bank Name.');
    return {
      paymentDetails: { accountHolderName, accountNumber, ifscCode, bankName },
      paymentSummary: `${bankName} • ****${accountNumber.slice(-4)} (${ifscCode})`,
    };
  }
  const paypalEmail = (input.paypalEmail || '').trim().toLowerCase();
  if (!CPA_PAYMENT_PATTERNS.paypalEmail.test(paypalEmail)) {
    throw new Error('Enter a valid PayPal email address.');
  }
  return { paymentDetails: { paypalEmail }, paymentSummary: `PayPal: ${paypalEmail}` };
}

export async function submitCpaWithdrawal(
  user: User,
  input: CpaWithdrawalInput,
  minWithdrawalInr: number = CPA_CONFIG.MIN_WITHDRAWAL_INR
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before withdrawing.');
  }
  const amountInr = round2(Number(input.amountInr));
  if (!Number.isFinite(amountInr) || amountInr < minWithdrawalInr) {
    throw new Error(`Minimum withdrawal is ₹${minWithdrawalInr}.`);
  }
  if (amountInr > CPA_CONFIG.MAX_WITHDRAWAL_INR) {
    throw new Error(`Maximum single withdrawal is ₹${CPA_CONFIG.MAX_WITHDRAWAL_INR}.`);
  }

  const { paymentDetails, paymentSummary } = buildPaymentDetails(input);
  const walletRef = doc(db, 'cpa_wallets', user.uid);
  const reqRef = doc(collection(db, 'cpa_withdrawals'));

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(walletRef);
      if (!snap.exists()) throw new Error('Wallet not found.');
      const wallet = snap.data() as CpaWallet;
      if (wallet.balanceInr < minWithdrawalInr) {
        throw new Error(`You need at least ₹${minWithdrawalInr} to unlock withdrawals.`);
      }
      if (wallet.balanceInr < amountInr) {
        throw new Error('Insufficient INR wallet balance.');
      }

      tx.update(walletRef, {
        balanceInr: round2(wallet.balanceInr - amountInr),
        pendingWithdrawalInr: round2((wallet.pendingWithdrawalInr || 0) + amountInr),
        updatedAt: serverTimestamp(),
      });

      tx.set(reqRef, {
        uid: user.uid,
        userEmail: (user.email || wallet.email).trim().slice(0, 150),
        userName: cleanDisplayName(wallet.displayName || user.displayName, user.email),
        amountInr,
        method: input.method,
        paymentSummary: paymentSummary.slice(0, 300),
        paymentDetails,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return reqRef.id;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('Minimum withdrawal') ||
        err.message.includes('Insufficient') ||
        err.message.includes('You need at least') ||
        err.message.includes('Wallet not found'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, 'cpa_withdrawals');
  }
}

export function subscribeUserWithdrawalsCpa(
  uid: string,
  onData: (items: CpaWithdrawal[]) => void
): () => void {
  const q = query(
    collection(db, 'cpa_withdrawals'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(CPA_CONFIG.USER_WITHDRAWALS_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CpaWithdrawal, 'id'>),
        }))
      );
    },
    () => onData([])
  );
}

export function subscribeAllWithdrawalsCpaAdmin(
  onData: (items: CpaWithdrawal[]) => void
): () => void {
  const q = query(
    collection(db, 'cpa_withdrawals'),
    orderBy('createdAt', 'desc'),
    limit(CPA_CONFIG.ADMIN_WITHDRAWALS_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CpaWithdrawal, 'id'>),
        }))
      );
    },
    () => onData([])
  );
}

export async function adminProcessCpaWithdrawal(
  adminUser: User,
  req: CpaWithdrawal,
  decision: 'paid' | 'rejected',
  adminNote: string
): Promise<void> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }

  const reqRef = doc(db, 'cpa_withdrawals', req.id);
  const walletRef = doc(db, 'cpa_wallets', req.uid);
  const note = adminNote.trim().slice(0, 300);

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) throw new Error('Withdrawal request not found.');
      const current = reqSnap.data() as Omit<CpaWithdrawal, 'id'>;
      if (current.status !== 'pending') {
        throw new Error(`Request is already marked as ${current.status}.`);
      }

      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) throw new Error('User wallet not found.');
      const wallet = walletSnap.data() as CpaWallet;
      const nextPending = Math.max(0, round2((wallet.pendingWithdrawalInr || 0) - current.amountInr));

      if (decision === 'paid') {
        tx.update(walletRef, {
          pendingWithdrawalInr: nextPending,
          totalWithdrawnInr: round2((wallet.totalWithdrawnInr || 0) + current.amountInr),
          updatedAt: serverTimestamp(),
        });
      } else {
        // Atomic refund back to user's available INR wallet
        tx.update(walletRef, {
          balanceInr: round2((wallet.balanceInr || 0) + current.amountInr),
          pendingWithdrawalInr: nextPending,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(reqRef, {
        status: decision,
        adminNote: note,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('already marked') || err.message.includes('not found'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `cpa_withdrawals/${req.id}`);
  }
}

export function formatCpaPaymentDetailsForCopy(req: CpaWithdrawal): string {
  const d = req.paymentDetails;
  const lines = [
    `Request: ${req.id}`,
    `User: ${req.userName} (${req.userEmail})`,
    `Amount: ₹${req.amountInr}`,
    `Method: ${req.method.toUpperCase()}`,
  ];
  if ('upiId' in d) lines.push(`UPI ID: ${d.upiId}`);
  else if ('paytmMobile' in d) lines.push(`Paytm Mobile: ${d.paytmMobile}`);
  else if ('accountNumber' in d) {
    lines.push(`Holder: ${d.accountHolderName}`);
    lines.push(`Account No: ${d.accountNumber}`);
    lines.push(`IFSC: ${d.ifscCode}`);
    lines.push(`Bank: ${d.bankName}`);
  } else if ('paypalEmail' in d) lines.push(`PayPal: ${d.paypalEmail}`);
  return lines.join('\n');
}
