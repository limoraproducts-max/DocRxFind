import {
  User,
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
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
} from 'firebase/firestore';
import {
  PAYMENT_PATTERNS,
  REWARDS_CONFIG,
  WithdrawalMethod,
  WithdrawalStatus,
  getTodayDateKey,
  getYesterdayDateKey,
  isAdminEmail,
} from '../config/rewardsConfig';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';

export interface RewardProfile {
  uid: string;
  email: string;
  displayName: string;
  coins: number;
  inrBalance: number;
  totalAdsViewed: number;
  totalWithdrawnInr: number;
  dailyCheckInDate: string;
  dailyCheckInStreak: number;
  lastTaskAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type PaymentDetails =
  | { upiId: string }
  | { paytmMobile: string }
  | {
      accountHolderName: string;
      accountNumber: string;
      ifscCode: string;
      bankName: string;
    }
  | { paypalEmail: string };

export interface WithdrawalRequest {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  coinsRequested: number;
  amountInr: number;
  method: WithdrawalMethod;
  paymentSummary: string;
  paymentDetails: PaymentDetails;
  status: WithdrawalStatus;
  adminNote: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type TaskKind = 'daily_checkin' | 'lucky_spin' | 'scratch_win' | 'read_earn';

function sanitizeDisplayName(raw?: string | null, email?: string | null): string {
  const trimmed = (raw || '').trim();
  if (trimmed.length >= 1) {
    return trimmed.slice(0, 100);
  }
  const emailPrefix = (email || 'Member').split('@')[0].trim();
  return (emailPrefix || 'Member').slice(0, 100);
}

// ==========================================
// Firebase Authentication Helpers
// ==========================================

export async function rewardsSignInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function rewardsSignInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function rewardsSignUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = sanitizeDisplayName(name, email);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  // Firestore security rules require `email_verified == true` for writes
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function rewardsResendVerification(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function rewardsRefreshUser(user: User): Promise<boolean> {
  await reload(user);
  // Refresh the ID token so Firestore Rules immediately see updated `email_verified`
  await user.getIdToken(true);
  return user.emailVerified;
}

export async function rewardsSignOut(): Promise<void> {
  await signOut(auth);
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Allow popups or use Email sign-in.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Domain not authorized in Firebase (${host}). Firebase Console → Authentication → Settings → Authorized domains-এ গিয়ে "${host}" যোগ করুন।`;
    }
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password Sign-In is not enabled yet in Firebase Console. Use Google Sign-In or enable Email/Password in Firebase Authentication.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few moments and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

// ==========================================
// Reward Profile Creation & Real-Time Listeners
// ==========================================

export async function ensureRewardProfile(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const path = `reward_profiles/${user.uid}`;
  const ref = doc(db, 'reward_profiles', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: (user.email || '').trim().slice(0, 150),
        displayName: sanitizeDisplayName(user.displayName, user.email),
        coins: 0,
        inrBalance: 0,
        totalAdsViewed: 0,
        totalWithdrawnInr: 0,
        dailyCheckInDate: '',
        dailyCheckInStreak: 0,
        lastTaskAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeRewardProfile(
  uid: string,
  onData: (profile: RewardProfile | null) => void,
  onError: (err: Error) => void
): () => void {
  const path = `reward_profiles/${uid}`;
  const ref = doc(db, 'reward_profiles', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as RewardProfile);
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

export function subscribeUserWithdrawals(
  uid: string,
  onData: (items: WithdrawalRequest[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'withdrawal_requests';
  const q = query(
    collection(db, path),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(REWARDS_CONFIG.HISTORY_QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: WithdrawalRequest[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<WithdrawalRequest, 'id'>),
      }));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAllWithdrawalsAdmin(
  onData: (items: WithdrawalRequest[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'withdrawal_requests';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(REWARDS_CONFIG.ADMIN_QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: WithdrawalRequest[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<WithdrawalRequest, 'id'>),
      }));
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

// ==========================================
// Task Completion (+10 Coins = ₹0.10, 15s Cooldown)
// ==========================================

export interface CompleteTaskResult {
  newCoins: number;
  newInrBalance: number;
  earnedCoins: number;
  streak: number;
}

export async function completeLoyaltyTask(
  user: User,
  taskKind: TaskKind
): Promise<CompleteTaskResult> {
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before claiming loyalty rewards.');
  }
  const path = `reward_profiles/${user.uid}`;
  const ref = doc(db, 'reward_profiles', user.uid);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('Wallet profile not found yet. Please wait a moment and try again.');
      }

      const data = snap.data() as RewardProfile;

      // Enforce 15-second cooldown client-side (also enforced server-side in firestore.rules)
      if (data.totalAdsViewed > 0 && data.lastTaskAt) {
        const lastMs = data.lastTaskAt.toMillis();
        const elapsedSec = (Date.now() - lastMs) / 1000;
        if (elapsedSec < REWARDS_CONFIG.TASK_COOLDOWN_SECONDS) {
          const remaining = Math.ceil(REWARDS_CONFIG.TASK_COOLDOWN_SECONDS - elapsedSec);
          throw new Error(`Please wait ${remaining}s before completing the next task.`);
        }
      }

      const today = getTodayDateKey();
      const yesterday = getYesterdayDateKey();
      let nextDate = data.dailyCheckInDate || '';
      let nextStreak = data.dailyCheckInStreak || 0;

      if (taskKind === 'daily_checkin') {
        if (nextDate === today) {
          throw new Error('You have already claimed today’s Daily Check-In. Come back tomorrow or try another mini-task!');
        }
        nextStreak = nextDate === yesterday ? nextStreak + 1 : nextStreak === 0 ? 1 : nextStreak + 1;
        nextDate = today;
      }

      // 10 Coins = ₹0.10 (60% user share, preserving 40%+ margin in admin Adsterra account)
      const nextCoins = (data.coins || 0) + REWARDS_CONFIG.COINS_PER_TASK;
      const nextInr = Number((nextCoins / REWARDS_CONFIG.COINS_PER_INR).toFixed(2));
      const nextViews = (data.totalAdsViewed || 0) + 1;

      tx.update(ref, {
        coins: nextCoins,
        inrBalance: nextInr,
        totalAdsViewed: nextViews,
        dailyCheckInDate: nextDate,
        dailyCheckInStreak: nextStreak,
        lastTaskAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        newCoins: nextCoins,
        newInrBalance: nextInr,
        earnedCoins: REWARDS_CONFIG.COINS_PER_TASK,
        streak: nextStreak,
      };
    });
  } catch (err) {
    // Re-throw friendly user-facing validation/cooldown errors without wrapping as Firestore permission errors
    if (
      err instanceof Error &&
      (err.message.includes('Please wait ') ||
        err.message.includes('already claimed') ||
        err.message.includes('Wallet profile not found'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ==========================================
// Atomic Withdrawal Request Submission
// ==========================================

export interface SubmitWithdrawalInput {
  amountInr: number;
  method: WithdrawalMethod;
  upiId?: string;
  paytmMobile?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  paypalEmail?: string;
}

export function buildAndValidatePaymentDetails(input: SubmitWithdrawalInput): {
  paymentDetails: PaymentDetails;
  paymentSummary: string;
} {
  if (input.method === 'upi') {
    const upiId = (input.upiId || '').trim();
    if (!PAYMENT_PATTERNS.upiId.test(upiId)) {
      throw new Error('Enter a valid UPI ID (example: name@oksbi or 9876543210@ybl).');
    }
    return {
      paymentDetails: { upiId },
      paymentSummary: `UPI: ${upiId}`,
    };
  }

  if (input.method === 'paytm') {
    const paytmMobile = (input.paytmMobile || '').trim();
    if (!PAYMENT_PATTERNS.paytmMobile.test(paytmMobile)) {
      throw new Error('Enter a valid 10–15 digit Paytm registered mobile number.');
    }
    return {
      paymentDetails: { paytmMobile },
      paymentSummary: `Paytm: ${paytmMobile}`,
    };
  }

  if (input.method === 'bank') {
    const accountHolderName = (input.accountHolderName || '').trim();
    const accountNumber = (input.accountNumber || '').replace(/\s+/g, '');
    const ifscCode = (input.ifscCode || '').trim().toUpperCase();
    const bankName = (input.bankName || '').trim();

    if (accountHolderName.length < 2 || accountHolderName.length > 100) {
      throw new Error('Enter the full Account Holder Name.');
    }
    if (!PAYMENT_PATTERNS.accountNumber.test(accountNumber)) {
      throw new Error('Account Number must be 8 to 24 digits only.');
    }
    if (!PAYMENT_PATTERNS.ifscCode.test(ifscCode)) {
      throw new Error('IFSC Code must be 11 characters (example: SBIN0001234).');
    }
    if (bankName.length < 2 || bankName.length > 100) {
      throw new Error('Enter your Bank Name.');
    }
    const last4 = accountNumber.slice(-4);
    return {
      paymentDetails: {
        accountHolderName,
        accountNumber,
        ifscCode,
        bankName,
      },
      paymentSummary: `${bankName} • A/C ****${last4} (${ifscCode})`,
    };
  }

  const paypalEmail = (input.paypalEmail || '').trim().toLowerCase();
  if (!PAYMENT_PATTERNS.paypalEmail.test(paypalEmail)) {
    throw new Error('Enter a valid PayPal email address.');
  }
  return {
    paymentDetails: { paypalEmail },
    paymentSummary: `PayPal: ${paypalEmail}`,
  };
}

export async function submitWithdrawalRequest(
  user: User,
  input: SubmitWithdrawalInput
): Promise<string> {
  if (!user.emailVerified) {
    throw new Error('Please verify your email address before requesting a withdrawal.');
  }

  const amountInr = Math.floor(Number(input.amountInr));
  if (!Number.isFinite(amountInr) || amountInr < REWARDS_CONFIG.MIN_WITHDRAWAL_INR) {
    throw new Error(`Minimum withdrawal amount is ₹${REWARDS_CONFIG.MIN_WITHDRAWAL_INR}.`);
  }
  if (amountInr > REWARDS_CONFIG.MAX_WITHDRAWAL_INR) {
    throw new Error(`Maximum single withdrawal is ₹${REWARDS_CONFIG.MAX_WITHDRAWAL_INR}.`);
  }

  const coinsRequested = amountInr * REWARDS_CONFIG.COINS_PER_INR;
  const { paymentDetails, paymentSummary } = buildAndValidatePaymentDetails(input);

  const profileRef = doc(db, 'reward_profiles', user.uid);
  const requestRef = doc(collection(db, 'withdrawal_requests'));

  try {
    await runTransaction(db, async (tx) => {
      const profileSnap = await tx.get(profileRef);
      if (!profileSnap.exists()) {
        throw new Error('Wallet profile not found.');
      }
      const profile = profileSnap.data() as RewardProfile;

      if (profile.coins < REWARDS_CONFIG.MIN_WITHDRAWAL_COINS) {
        throw new Error(
          `You need at least ${REWARDS_CONFIG.MIN_WITHDRAWAL_COINS.toLocaleString()} Coins (₹${REWARDS_CONFIG.MIN_WITHDRAWAL_INR}) to withdraw.`
        );
      }
      if (profile.coins < coinsRequested) {
        throw new Error('Insufficient wallet balance for this withdrawal amount.');
      }

      const nextCoins = profile.coins - coinsRequested;
      const nextInr = Number((nextCoins / REWARDS_CONFIG.COINS_PER_INR).toFixed(2));
      const nextTotalWithdrawn = Number(((profile.totalWithdrawnInr || 0) + amountInr).toFixed(2));

      tx.update(profileRef, {
        coins: nextCoins,
        inrBalance: nextInr,
        totalWithdrawnInr: nextTotalWithdrawn,
        updatedAt: serverTimestamp(),
      });

      tx.set(requestRef, {
        uid: user.uid,
        userEmail: (user.email || profile.email).trim().slice(0, 150),
        userName: sanitizeDisplayName(profile.displayName || user.displayName, user.email),
        coinsRequested,
        amountInr,
        method: input.method,
        paymentSummary: paymentSummary.slice(0, 300),
        paymentDetails,
        status: 'Pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return requestRef.id;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('Minimum withdrawal') ||
        err.message.includes('Insufficient wallet') ||
        err.message.includes('You need at least') ||
        err.message.includes('Wallet profile not found'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, 'withdrawal_requests');
  }
}

// ==========================================
// Admin Payout Processing (Atomic Refund on Reject)
// ==========================================

export async function adminProcessWithdrawal(
  adminUser: User,
  request: WithdrawalRequest,
  newStatus: 'Approved' | 'Rejected',
  adminNote: string
): Promise<void> {
  if (!adminUser.emailVerified || !isAdminEmail(adminUser.email)) {
    throw new Error('Admin privileges required.');
  }

  const reqRef = doc(db, 'withdrawal_requests', request.id);
  const profileRef = doc(db, 'reward_profiles', request.uid);
  const cleanNote = adminNote.trim().slice(0, 300);

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) {
        throw new Error('Withdrawal request no longer exists.');
      }
      const existingReq = reqSnap.data() as Omit<WithdrawalRequest, 'id'>;
      if (existingReq.status !== 'Pending') {
        throw new Error(`This request has already been marked as ${existingReq.status}.`);
      }

      if (newStatus === 'Rejected') {
        // Atomically refund deducted coins back to the user's wallet
        const profSnap = await tx.get(profileRef);
        if (!profSnap.exists()) {
          throw new Error('User wallet profile not found for refund.');
        }
        const prof = profSnap.data() as RewardProfile;
        const refundedCoins = (prof.coins || 0) + existingReq.coinsRequested;
        const refundedInr = Number((refundedCoins / REWARDS_CONFIG.COINS_PER_INR).toFixed(2));
        const adjustedWithdrawn = Math.max(
          0,
          Number(((prof.totalWithdrawnInr || 0) - existingReq.amountInr).toFixed(2))
        );

        tx.update(profileRef, {
          coins: refundedCoins,
          inrBalance: refundedInr,
          totalWithdrawnInr: adjustedWithdrawn,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(reqRef, {
        status: newStatus,
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('already been marked') ||
        err.message.includes('no longer exists') ||
        err.message.includes('Admin privileges'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `withdrawal_requests/${request.id}`);
  }
}

export function formatPaymentDetailsForCopy(req: WithdrawalRequest): string {
  const details = req.paymentDetails;
  const lines = [
    `Request ID: ${req.id}`,
    `User: ${req.userName} (${req.userEmail})`,
    `Amount: ₹${req.amountInr} (${req.coinsRequested.toLocaleString()} Coins)`,
    `Method: ${req.method.toUpperCase()}`,
  ];
  if ('upiId' in details) {
    lines.push(`UPI ID: ${details.upiId}`);
  } else if ('paytmMobile' in details) {
    lines.push(`Paytm Mobile: ${details.paytmMobile}`);
  } else if ('accountNumber' in details) {
    lines.push(`Account Holder: ${details.accountHolderName}`);
    lines.push(`Account Number: ${details.accountNumber}`);
    lines.push(`IFSC Code: ${details.ifscCode}`);
    lines.push(`Bank Name: ${details.bankName}`);
  } else if ('paypalEmail' in details) {
    lines.push(`PayPal Email: ${details.paypalEmail}`);
  }
  return lines.join('\n');
}
