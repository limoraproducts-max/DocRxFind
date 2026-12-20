/**
 * Automated CPA Offerwall & Micro-Task Platform Configuration
 *
 * Strict Revenue Split Engine:
 *   - Admin Net Profit Margin: 60% (`adminCommission = 0.60`)
 *   - User Payout Share:       40% (`userShare = 0.40`)
 *   - Users ONLY see their exact INR reward (`grossPayout * 0.40`).
 *     Gross advertiser payouts and 60% admin profit are strictly isolated
 *     in admin-only Firestore collections (`admin_task_margins`, `cpa_conversions`).
 */

export const CPA_CONFIG = {
  APP_NAME: 'EarnFlow',
  APP_TAGLINE: 'Verified CPA Tasks & Instant Offerwalls',
  ADMIN_EMAIL: 'ankitamandal2225@gmail.com',

  // Default 60% Admin Profit / 40% User Payout (synced live from Firestore `settings/revenue`)
  DEFAULT_ADMIN_COMMISSION: 0.6,
  DEFAULT_USER_SHARE: 0.4,
  MIN_WITHDRAWAL_INR: 100,
  MAX_WITHDRAWAL_INR: 100000,
  CURRENCY_SYMBOL: '₹',

  // Query limits to protect Firestore free-tier quota
  TASKS_LIMIT: 100,
  OFFERWALLS_LIMIT: 20,
  USER_EARNINGS_LIMIT: 50,
  USER_WITHDRAWALS_LIMIT: 50,
  ADMIN_CONVERSIONS_LIMIT: 200,
  ADMIN_WITHDRAWALS_LIMIT: 100,
} as const;

export type TaskCategory = 'app_installs' | 'videos' | 'surveys' | 'signups';
export type TaskIconKey =
  | 'smartphone'
  | 'play'
  | 'clipboard'
  | 'userplus'
  | 'gift'
  | 'zap'
  | 'globe'
  | 'star';

export type PayoutMethod = 'upi' | 'paytm' | 'bank' | 'paypal';
export type PayoutStatus = 'pending' | 'paid' | 'rejected';

export const TASK_CATEGORIES: {
  id: 'all' | TaskCategory;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'all', label: 'All Tasks', shortLabel: 'All' },
  { id: 'app_installs', label: 'App Installs', shortLabel: 'Apps' },
  { id: 'videos', label: 'Watch & Earn Videos', shortLabel: 'Videos' },
  { id: 'surveys', label: 'Quick Surveys', shortLabel: 'Surveys' },
  { id: 'signups', label: 'Account Signups', shortLabel: 'Signups' },
];

export const PAYOUT_METHODS: {
  id: PayoutMethod;
  label: string;
  subLabel: string;
}[] = [
  { id: 'upi', label: 'UPI', subLabel: 'GPay / PhonePe / Paytm' },
  { id: 'paytm', label: 'Paytm Wallet', subLabel: 'Registered mobile number' },
  { id: 'bank', label: 'NetBanking', subLabel: 'IMPS / NEFT transfer' },
  { id: 'paypal', label: 'PayPal', subLabel: 'Global email payout' },
];

// Validation regexes synchronized verbatim with `firestore.rules`
export const CPA_PAYMENT_PATTERNS = {
  upiId: /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/,
  paytmMobile: /^[0-9+\-\s]{10,15}$/,
  accountNumber: /^[0-9]{8,24}$/,
  ifscCode: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  paypalEmail: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
} as const;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatInr(amount: number): string {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatInrFixed(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Automated Revenue Split Calculator
 * Ensures User Share + Admin Profit === Gross Advertiser Payout exactly.
 */
export function calculateRevenueSplit(
  grossPayoutInr: number,
  adminCommission: number = CPA_CONFIG.DEFAULT_ADMIN_COMMISSION,
  userShare: number = CPA_CONFIG.DEFAULT_USER_SHARE
): {
  grossPayoutInr: number;
  userEarnedInr: number;
  adminProfitInr: number;
} {
  const gross = Math.max(0, round2(Number(grossPayoutInr) || 0));
  const userEarnedInr = round2(gross * userShare);
  const adminProfitInr = round2(gross - userEarnedInr);
  void adminCommission;
  return { grossPayoutInr: gross, userEarnedInr, adminProfitInr };
}

/**
 * Injects the logged-in user's Firebase UID into any offerwall iframe or task tracking URL.
 * Supports `{uid}`, `{subid}`, `{user_id}`, and `{USER_ID}` placeholders.
 */
export function buildTrackingUrl(template: string, uid: string): string {
  const clean = (template || '').trim();
  if (!clean || !clean.startsWith('https://')) return '';
  const encodedUid = encodeURIComponent(uid);
  if (/\{(uid|subid|user_id)\}/i.test(clean)) {
    return clean.replace(/\{(uid|subid|user_id)\}/gi, encodedUid);
  }
  const sep = clean.includes('?') ? '&' : '?';
  return `${clean}${sep}subid=${encodedUid}`;
}

export function isAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === CPA_CONFIG.ADMIN_EMAIL.toLowerCase();
}

export const DEFAULT_OFFERWALL_TEMPLATES = [
  {
    id: 'cpalead',
    name: 'CPALead',
    tagline: 'High-converting mobile app installs & quick CPI offers',
    badge: 'Top Paying',
    avgRewardLabel: '₹12 – ₹160 / offer',
    iframeUrlTemplate: '',
    enabled: true,
    sortOrder: 1,
  },
  {
    id: 'timewall',
    name: 'TimeWall',
    tagline: 'Automated micro-tasks, clicks & short surveys',
    badge: 'Fast Credit',
    avgRewardLabel: '₹4 – ₹45 / task',
    iframeUrlTemplate: '',
    enabled: true,
    sortOrder: 2,
  },
  {
    id: 'adgate',
    name: 'AdGate Media',
    tagline: 'Verified brand apps, games & trial rewards',
    badge: 'High Approval',
    avgRewardLabel: '₹15 – ₹240 / offer',
    iframeUrlTemplate: '',
    enabled: true,
    sortOrder: 3,
  },
  {
    id: 'ayetstudios',
    name: 'AyetStudios',
    tagline: 'Play-to-earn Android apps & milestone campaigns',
    badge: 'Popular',
    avgRewardLabel: '₹20 – ₹320 / offer',
    iframeUrlTemplate: '',
    enabled: true,
    sortOrder: 4,
  },
] as const;

export const STARTER_TASK_TEMPLATES: {
  title: string;
  category: TaskCategory;
  iconKey: TaskIconKey;
  stepOne: string;
  stepTwo: string;
  network: string;
  estimatedTime: string;
  advertiserPayoutInr: number;
  featured: boolean;
}[] = [
  {
    title: 'Install & Try FinSaver Budget App',
    category: 'app_installs',
    iconKey: 'smartphone',
    stepOne: 'Install the official app from the Play Store link',
    stepTwo: 'Open & explore for at least 30 seconds to trigger auto-credit',
    network: 'CPALead',
    estimatedTime: '2 min',
    advertiserPayoutInr: 100, // Shows ₹40 to user (40%), ₹60 Admin Profit (60%)
    featured: true,
  },
  {
    title: 'Quick Consumer Tech Survey (5 Qs)',
    category: 'surveys',
    iconKey: 'clipboard',
    stepOne: 'Answer all 5 simple questions honestly',
    stepTwo: 'Submit the final screen to confirm automated callback',
    network: 'TimeWall',
    estimatedTime: '3 min',
    advertiserPayoutInr: 50, // Shows ₹20 to user
    featured: true,
  },
  {
    title: 'Watch Product Intro Video & Rate',
    category: 'videos',
    iconKey: 'play',
    stepOne: 'Watch the full 60-second sponsor introduction video',
    stepTwo: 'Tap confirm on the final frame for instant verification',
    network: 'AdGate Media',
    estimatedTime: '1 min',
    advertiserPayoutInr: 25, // Shows ₹10 to user
    featured: false,
  },
  {
    title: 'Create Free Rewards Account Signup',
    category: 'signups',
    iconKey: 'userplus',
    stepOne: 'Register using a valid email address on partner site',
    stepTwo: 'Verify your email confirmation link to unlock payout',
    network: 'AyetStudios',
    estimatedTime: '3 min',
    advertiserPayoutInr: 150, // Shows ₹60 to user
    featured: true,
  },
];
