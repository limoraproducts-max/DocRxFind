/**
 * DocRxFind — Rewards & Loyalty Configuration
 *
 * STEP-BY-STEP SETUP GUIDE:
 * 1. Firebase Config:
 *    Your Firebase keys are already loaded automatically from
 *    `/firebase-applet-config.json` in `/src/lib/firebase.ts`.
 *    To switch to your own Firebase project later, update that config file
 *    and enable Google + Email/Password Sign-In in Firebase Console -> Authentication.
 *
 * 2. Adsterra Ad Scripts (Policy-Safe Integration):
 *    - Banner Slot: Paste your Adsterra Banner (320x50 / 300x250) script inside
 *      the container with id="adsterra-banner-slot" (see `MiniTaskHub.tsx`).
 *    - Social Bar Slot: Paste your Adsterra Social Bar script inside
 *      the container with id="adsterra-social-bar" (or in `index.html`).
 *    - Direct Link: Paste your Adsterra Direct Link URL in
 *      `ADSTERRA_CONFIG.directLinkUrl` below.
 *    Note: Your existing Adsterra script in `index.html` before </body>
 *    remains untouched.
 */

export const REWARDS_CONFIG = {
  /**
   * 40%+ Admin Commission / Revenue Split Logic:
   * - Conversion Rate: 100 Coins = ₹1.00 INR
   * - User Reward per valid task / ad engagement: 10 Coins (₹0.10 INR)
   *
   * Why this protects a 40%+ profit margin:
   *   When an average valid engagement/impression generates ~₹0.17–₹0.25+ in
   *   Adsterra revenue for the admin account (or higher on tier-1/direct-link traffic),
   *   paying the user 10 Coins (₹0.10) distributes roughly <=60% of revenue back
   *   to the user while keeping 40%+ net margin in the admin's Adsterra account.
   *   You can adjust `COINS_PER_TASK` here AND in `firestore.rules` (line 361)
   *   whenever your effective CPM/eCPM changes.
   */
  COINS_PER_TASK: 10,
  COINS_PER_INR: 100,
  MIN_WITHDRAWAL_INR: 100,
  MIN_WITHDRAWAL_COINS: 10000,
  MAX_WITHDRAWAL_INR: 100000,
  TASK_COOLDOWN_SECONDS: 15,
  READ_COOLDOWN_SECONDS: 20,
  READ_TIMER_SECONDS: 15,
  AD_GATE_SECONDS: 5,
  DAILY_SPIN_LIMIT: 10,
  ALLOWED_SPIN_COINS: [0, 10, 30, 50, 80] as readonly number[],

  // Mandatory withdrawal criteria: at least 1 verified referral + ₹100 balance
  MIN_REFERRALS_FOR_WITHDRAWAL: 1,

  // Automated 60% Admin Profit / 40% User Payout split for Install & Earn + Mini Tasks
  ADMIN_SHARE_RATIO: 0.6,
  USER_SHARE_RATIO: 0.4,

  // Protected Admin Email (must match `isAdmin()` in `firestore.rules`)
  ADMIN_EMAIL: 'ankitamandal2225@gmail.com',

  // Maximum records per real-time listener query to protect free-tier quota
  HISTORY_QUERY_LIMIT: 50,
  ADMIN_QUERY_LIMIT: 100,
} as const;

export function calculateRevenueSplit(advertiserPayoutInr: number): {
  advertiserPayoutInr: number;
  userRewardInr: number;
  adminProfitInr: number;
  userRewardCoins: number;
} {
  const safe = Math.max(0, Number(advertiserPayoutInr) || 0);
  const userRewardInr = Number((safe * REWARDS_CONFIG.USER_SHARE_RATIO).toFixed(2));
  const adminProfitInr = Number((safe * REWARDS_CONFIG.ADMIN_SHARE_RATIO).toFixed(2));
  const userRewardCoins = Math.round(userRewardInr * REWARDS_CONFIG.COINS_PER_INR);
  return {
    advertiserPayoutInr: Number(safe.toFixed(2)),
    userRewardInr,
    adminProfitInr,
    userRewardCoins,
  };
}

export function isValidHttpsUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function buildOfferTrackingUrl(baseUrl: string, uid: string): string {
  const cleanBase = baseUrl.trim();
  if (!isValidHttpsUrl(cleanBase)) return '';
  if (cleanBase.includes('{uid}')) {
    return cleanBase.replaceAll('{uid}', encodeURIComponent(uid));
  }
  const sep = cleanBase.includes('?') ? '&' : '?';
  return `${cleanBase}${sep}subid=${encodeURIComponent(uid)}`;
}

export function openExternalHttpsUrl(url: string): boolean {
  if (!isValidHttpsUrl(url)) return false;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}

export const ADSTERRA_CONFIG = {
  bannerSlotId: 'adsterra-banner-slot',
  socialBarSlotId: 'adsterra-social-bar',
  interstitialSlotId: 'adsterra-interstitial-slot',
  /**
   * Paste your Adsterra Direct Link URL here (must start with https://).
   * Example: 'https://www.highperformanceformat.com/your-direct-link-key'
   */
  directLinkUrl: '',
} as const;

/**
 * Policy-safe helper to launch the configured Adsterra Direct Link in a new tab
 * via a real anchor click (avoids aggressive pop-up blocking and `window.open`).
 * Returns `true` if a valid URL was configured and triggered, `false` otherwise.
 */
export function triggerAdsterraDirectLink(): boolean {
  const url = ADSTERRA_CONFIG.directLinkUrl.trim();
  if (!url || !url.startsWith('https://')) {
    return false;
  }
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}

// Validation regexes synchronized verbatim with `firestore.rules`
export const PAYMENT_PATTERNS = {
  upiId: /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/,
  paytmMobile: /^[0-9+\-\s]{10,15}$/,
  accountNumber: /^[0-9]{8,24}$/,
  ifscCode: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  paypalEmail: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
} as const;

export type WithdrawalMethod = 'upi' | 'paytm' | 'bank' | 'paypal';
export type WithdrawalStatus = 'Pending' | 'Approved' | 'Rejected';

export const WITHDRAWAL_METHODS: {
  id: WithdrawalMethod;
  label: string;
  labelBn: string;
  description: string;
}[] = [
  {
    id: 'upi',
    label: 'UPI',
    labelBn: 'ইউপিআই (UPI)',
    description: 'Google Pay, PhonePe, BHIM or any UPI ID',
  },
  {
    id: 'paytm',
    label: 'Paytm Wallet',
    labelBn: 'পেটিএম ওয়ালেট',
    description: 'Registered 10-digit Paytm mobile number',
  },
  {
    id: 'bank',
    label: 'Bank Transfer / NetBanking',
    labelBn: 'ব্যাংক ট্রান্সফার / নেটব্যাংকিং',
    description: 'Direct NEFT/IMPS to your Indian bank account',
  },
  {
    id: 'paypal',
    label: 'PayPal',
    labelBn: 'পেপ্যাল (PayPal)',
    description: 'International payouts via PayPal email',
  },
];

export interface HealthReadTask {
  id: string;
  titleEn: string;
  titleBn: string;
  summaryEn: string;
  summaryBn: string;
  readTimeLabel: string;
  category: string;
}

/**
 * Bilingual mini-articles for the policy-safe "Read & Earn" loyalty task.
 */
export const HEALTH_READ_TASKS: HealthReadTask[] = [
  {
    id: 'hydration-fever',
    titleEn: 'Staying Hydrated During Fever',
    titleBn: 'জ্বরের সময় পর্যাপ্ত জল পান করার গুরুত্ব',
    summaryEn:
      'Oral rehydration salts (ORS), warm soups, and clean water help regulate body temperature and prevent weakness while recovering from viral fever.',
    summaryBn:
      'ভাইরাল জ্বরের সময় ওআরএস (ORS), হালকা স্যুপ ও বিশুদ্ধ জল শরীরের তাপমাত্রা নিয়ন্ত্রণে রাখে এবং দুর্বলতা কমায়।',
    readTimeLabel: '15 sec read',
    category: 'General Care',
  },
  {
    id: 'medicine-safety',
    titleEn: 'Never Skip Prescribed Antibiotic Courses',
    titleBn: 'অ্যান্টিবায়োটিক কোর্স মাঝপথে বন্ধ করবেন না',
    summaryEn:
      'Always finish the exact days prescribed by your doctor, even if symptoms improve early. Stopping early can cause bacteria to become resistant.',
    summaryBn:
      'লক্ষণ কমে গেলেও চিকিৎসকের পরামর্শ অনুযায়ী পুরো কোর্স শেষ করুন। মাঝপথে বন্ধ করলে জীবাণু প্রতিরোধী হয়ে উঠতে পারে।',
    readTimeLabel: '15 sec read',
    category: 'Prescription Tip',
  },
  {
    id: 'emergency-signs',
    titleEn: '3 Warning Signs That Need Urgent Care',
    titleBn: 'যে ৩টি লক্ষণ দেখলে দ্রুত হাসপাতালে যাবেন',
    summaryEn:
      'Persistent chest pain, sudden shortness of breath, or high fever lasting over 3 days should be evaluated immediately by a qualified doctor.',
    summaryBn:
      'বুকে তীব্র ব্যথা, হঠাৎ শ্বাসকষ্ট বা ৩ দিনের বেশি উচ্চ জ্বর থাকলে অবিলম্বে নিকটবর্তী চিকিৎসকের পরামর্শ নিন।',
    readTimeLabel: '15 sec read',
    category: 'Emergency Info',
  },
  {
    id: 'blood-pressure-check',
    titleEn: 'Simple Habits for Healthy Blood Pressure',
    titleBn: 'রক্তচাপ স্বাভাবিক রাখার সহজ অভ্যাস',
    summaryEn:
      'Reducing excess salt, walking 30 minutes daily, getting 7–8 hours of sleep, and checking BP regularly protect your heart long term.',
    summaryBn:
      'অতিরিক্ত লবণ কমানো, প্রতিদিন ৩০ মিনিট হাঁটা, ৭-৮ ঘণ্টা ঘুম এবং নিয়মিত রক্তচাপ পরীক্ষা হৃদযন্ত্রকে সুস্থ রাখে।',
    readTimeLabel: '15 sec read',
    category: 'Heart Wellness',
  },
];

export interface SpinSegment {
  coins: number;
  label: string;
  sub: string;
  color: string;
  weight: number;
}

export const SPIN_SEGMENTS: SpinSegment[] = [
  { coins: 0, label: '0 Coins', sub: 'Try Again', color: '#64748b', weight: 20 },
  { coins: 50, label: '50 Coins', sub: '₹0.50', color: '#d97706', weight: 15 },
  { coins: 10, label: '10 Coins', sub: '₹0.10', color: '#0d9488', weight: 30 },
  { coins: 30, label: '30 Coins', sub: '₹0.30', color: '#0284c7', weight: 25 },
  { coins: 80, label: '80 Coins', sub: '₹0.80', color: '#059669', weight: 10 },
];

export function pickWeightedSpinIndex(): number {
  const total = SPIN_SEGMENTS.reduce((sum, seg) => sum + seg.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SPIN_SEGMENTS.length; i++) {
    r -= SPIN_SEGMENTS[i].weight;
    if (r <= 0) return i;
  }
  return 2; // fallback 10 coins
}

export function formatInr(value: number): string {
  return `₹${Number(value || 0).toFixed(2)}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === REWARDS_CONFIG.ADMIN_EMAIL.toLowerCase();
}
