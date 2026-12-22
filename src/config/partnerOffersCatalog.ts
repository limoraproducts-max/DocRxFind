import { calculateRevenueSplit } from './rewardsConfig';

export type PartnerCategory = 'install' | 'micro_task';

export interface PartnerOfferEntry {
  id: string;
  title: string;
  networkName: string;
  category: PartnerCategory;
  description: string;
  descriptionBn: string;
  steps: string;
  /** Real official HTTPS site for the verified CPA / micro-task network. */
  officialUrl: string;
  /** Typical Indian campaign advertiser payout estimate (INR) used for 60/40 split preview. */
  estimatedAdvertiserPayoutInr: number;
  tags: string[];
  payoutType: string;
}

/**
 * Curated directory of real, India-friendly App Install (CPI/CPA) and Micro-Task
 * offerwall networks researched for publishers targeting Indian Android & web users.
 *
 * Revenue Split Model:
 * - Admin (you) keeps 60% of each advertiser payout inside your publisher account.
 * - Users see and earn 40% of each payout in INR inside DocRxFind.
 *
 * Note: To credit completed conversions automatically to your own 60% balance,
 * sign up as a publisher on each network and replace the default HTTPS link with
 * your personal tracking link (supporting `{uid}`) in Admin Console -> Offers (60/40).
 */
export const PARTNER_OFFERS_CATALOG: PartnerOfferEntry[] = [
  // ---- Install & Earn (App Install / CPI / CPA Networks) ----
  {
    id: 'cuelinks-cpi',
    title: 'Cuelinks India App & Fintech Offers',
    networkName: 'Cuelinks',
    category: 'install',
    description:
      'Top Indian shopping, food delivery, quick-commerce & fintech apps (Swiggy, Zomato, Blinkit, Zepto, Upstox, BookMyShow).',
    descriptionBn:
      'ভারতের জনপ্রিয় অ্যাপ ইনস্টল ও সাইন-আপ অফার (ব্যাংক ও ওয়ালেট পেআউট সাপোর্ট)।',
    steps: 'Open Cuelinks, pick an active Indian app install campaign, complete install & first open.',
    officialUrl: 'https://www.cuelinks.com',
    estimatedAdvertiserPayoutInr: 100,
    tags: ['India CPI', 'Fintech', 'Shopping'],
    payoutType: 'Bank / UPI',
  },
  {
    id: 'vcommission-cpi',
    title: 'vCommission Mobile App Install Campaigns',
    networkName: 'vCommission',
    category: 'install',
    description:
      'Leading Indian CPA/CPI network with verified campaigns across gaming, banking, e-commerce, and quick commerce apps.',
    descriptionBn:
      'ভারতের বড় CPA/CPI নেটওয়ার্ক — গেমিং, ই-কমার্স ও ফিনটেক অ্যাপ ইনস্টল অফার।',
    steps: 'Visit vCommission campaigns, install the promoted Android app & complete required onboarding.',
    officialUrl: 'https://www.vcommission.com',
    estimatedAdvertiserPayoutInr: 120,
    tags: ['India Top', 'Gaming', 'CPA/CPI'],
    payoutType: 'Bank / PayPal',
  },
  {
    id: 'adsplay-cpi',
    title: 'Adsplay Android & iOS App Installs',
    networkName: 'Adsplay International',
    category: 'install',
    description:
      'Dedicated Indian mobile user-acquisition network connecting verified Android & iOS app installs with real advertiser payouts.',
    descriptionBn:
      'Android ও iOS অ্যাপ ইনস্টলের জন্য ভারতীয় পারফরম্যান্স নেটওয়ার্ক।',
    steps: 'Select an available app install offer, download from Play Store, open & keep active as instructed.',
    officialUrl: 'https://www.adsplay.in',
    estimatedAdvertiserPayoutInr: 80,
    tags: ['Android/iOS', 'CPI', 'India'],
    payoutType: 'Bank Transfer',
  },
  {
    id: 'ayetstudios-cpi',
    title: 'ayeT-Studios Game & App Milestones',
    networkName: 'ayeT-Studios',
    category: 'install',
    description:
      'Global mobile app install and gaming milestone offerwall with high-paying multi-level app rewards and fraud protection.',
    descriptionBn:
      'মোবাইল গেম মাইলস্টোন ও অ্যাপ ডাউনলোড অফারওয়াল — প্রতি ধাপে বেশি আয়।',
    steps: 'Install a partner mobile game or app and reach the listed level or registration milestone.',
    officialUrl: 'https://www.ayetstudios.com',
    estimatedAdvertiserPayoutInr: 150,
    tags: ['Global', 'Game Rewards', 'Offerwall'],
    payoutType: 'PayPal / Crypto',
  },
  {
    id: 'torox-cpi',
    title: 'Torox App Downloads & Quizzes',
    networkName: 'Torox',
    category: 'install',
    description:
      'High-volume offerwall (formerly OfferToro) featuring Android app downloads, video ads, free trials, and milestone quests.',
    descriptionBn:
      'অ্যাপ ডাউনলোড, গেম লেভেল কমপ্লিশন ও ভিডিও কুইজ অফারওয়াল।',
    steps: 'Choose an app download offer, install cleanly without VPN, and complete the listed step.',
    officialUrl: 'https://torox.io',
    estimatedAdvertiserPayoutInr: 100,
    tags: ['High Volume', 'Apps', 'Quests'],
    payoutType: 'PayPal / Wire',
  },

  // ---- Mini Tasks & Micro-Offers ----
  {
    id: 'timewall-micro',
    title: 'TimeWall Daily Micro-Tasks & Clicks',
    networkName: 'TimeWall',
    category: 'micro_task',
    description:
      'Very India-friendly micro-task platform offering website visits, short videos, simple social tasks, and survey routers.',
    descriptionBn:
      'ভারতের জন্য সবচেয়ে সহজ মাইক্রো-টাস্ক — ওয়েবসাইট ভিজিট, ভিডিও দেখা ও ছোট সোশ্যাল টাস্ক।',
    steps: 'Sign in on TimeWall, open Clicks or Tasks tab, follow each task timer & submit completion.',
    officialUrl: 'https://timewall.io',
    estimatedAdvertiserPayoutInr: 50,
    tags: ['India Friendly', 'Clicks', 'Videos'],
    payoutType: 'Offerwall API',
  },
  {
    id: 'bitlabs-micro',
    title: 'BitLabs Paid Surveys & Micro-Offers',
    networkName: 'BitLabs',
    category: 'micro_task',
    description:
      'Blended offerwall combining quick paid surveys, short app actions, and micro-tasks with strong South Asia fill rates.',
    descriptionBn:
      'সহজ সার্ভে ও ছোট মোবাইল টাস্ক — দক্ষিণ এশিয়ায় ভালো অফার পাওয়া যায়।',
    steps: 'Complete your basic profile, pick a short survey or micro-offer, and finish honestly without VPN.',
    officialUrl: 'https://www.bitlabs.ai',
    estimatedAdvertiserPayoutInr: 60,
    tags: ['Surveys', 'Micro-Offers', 'South Asia'],
    payoutType: 'Offerwall API',
  },
  {
    id: 'cpx-research-micro',
    title: 'CPX Research Quick Opinion Surveys',
    networkName: 'CPX Research',
    category: 'micro_task',
    description:
      'Dedicated global paid survey platform paying for short everyday consumer opinion polls with transparent completion rates.',
    descriptionBn:
      'ছোট মতামত সার্ভে পূরণ করে নিয়মিত আয় — গ্লোবাল সার্ভে নেটওয়ার্ক।',
    steps: 'Answer screening questions accurately, complete the assigned poll, and wait for credit confirmation.',
    officialUrl: 'https://www.cpx-research.com',
    estimatedAdvertiserPayoutInr: 50,
    tags: ['Paid Surveys', 'Global', 'Daily'],
    payoutType: 'Offerwall API',
  },
];

export function getPartnerOffersByCategory(category: PartnerCategory) {
  return PARTNER_OFFERS_CATALOG.filter((item) => item.category === category).map((item) => ({
    ...item,
    split: calculateRevenueSplit(item.estimatedAdvertiserPayoutInr),
  }));
}
