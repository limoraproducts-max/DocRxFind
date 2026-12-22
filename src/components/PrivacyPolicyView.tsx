import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Trash2,
  UserX,
  Wallet,
} from 'lucide-react';
import { REWARDS_CONFIG } from '../config/rewardsConfig';
import { BrandLogo } from './BrandLogo';

interface PrivacyPolicyViewProps {
  onBack: () => void;
  onShowToast?: (msg: string) => void;
}

export function PrivacyPolicyView({ onBack, onShowToast }: PrivacyPolicyViewProps) {
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);
  const [localCleared, setLocalCleared] = useState(false);

  const supportEmail = REWARDS_CONFIG.ADMIN_EMAIL;
  const effectiveDate = 'December 21, 2026';

  const handleClearLocalData = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (
          key &&
          (key.startsWith('dk_') ||
            key.startsWith('docrxfind_') ||
            key.includes('care_reminder'))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      setLocalCleared(true);
      setConfirmClearLocal(false);
      onShowToast?.('Local app data cleared from this device.');
    } catch {
      onShowToast?.('Could not clear local storage automatically.');
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7F8] text-slate-900 pb-12">
      <header
        className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]"
        style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F5F7F8] hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-extrabold leading-tight truncate flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#00897B] shrink-0" />
              <span>Privacy Policy &amp; Terms</span>
            </h1>
            <p className="text-[11px] font-semibold text-slate-500 truncate">
              গোপনীয়তা নীতি, ডেটা নিরাপত্তা ও অ্যাকাউন্ট ডিলিট
            </p>
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {/* Intro Card */}
        <section className="rounded-3xl bg-gradient-to-br from-[#00695C] to-[#00897B] text-white p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <h2 className="text-lg font-extrabold leading-tight">DocRxFind Privacy Center</h2>
              <p className="text-xs text-teal-100">Effective Date: {effectiveDate}</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-teal-50">
            Your privacy and health data safety are our top priority. This policy explains clearly what information DocRxFind collects, why it is used, how it is protected, and how you can request complete deletion of your account and data at any time.
          </p>
          <p className="text-[11px] leading-relaxed text-teal-100 border-t border-white/15 pt-2.5">
            আপনার ব্যক্তিগত ও স্বাস্থ্য সম্পর্কিত তথ্য সম্পূর্ণ সুরক্ষিত রাখা আমাদের অগ্রাধিকার। আমরা কোনো ব্যক্তিগত স্বাস্থ্য তথ্য বিক্রি করি না এবং আপনি যেকোনো সময় আপনার অ্যাকাউন্ট ও ডেটা মুছে ফেলার অনুরোধ করতে পারেন।
          </p>
        </section>

        {/* Medical Disclaimer */}
        <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
          <h3 className="text-sm font-extrabold text-amber-950 flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Medical &amp; Health Disclaimer (গুরুত্বপূর্ণ স্বাস্থ্য সতর্কতা)</span>
          </h3>
          <p className="text-xs text-amber-950/90 leading-relaxed">
            DocRxFind provides healthcare directory discovery, educational medicine information, reminder tools, and general guidance only. It does <strong>not</strong> provide professional medical diagnosis, treatment, or prescriptions, and does <strong>not</strong> replace consultation with a licensed physician. In a medical emergency, call <strong>108</strong> or visit the nearest hospital immediately.
          </p>
        </section>

        {/* Data We Collect (Google Play Data Safety Alignment) */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-3">
          <h3 className="text-sm font-extrabold flex items-center gap-2">
            <Database className="w-4 h-4 text-[#00897B] shrink-0" />
            <span>1. Information We Collect (আমরা কী তথ্য সংগ্রহ করি)</span>
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
            <li className="flex items-start gap-2">
              <Lock className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
              <span>
                <strong>Account Information:</strong> When you sign up for Rewards &amp; Loyalty via Google Sign-In or Email/Password, we store your name, verified email address, and unique authentication ID (UID) using Firebase Authentication.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
              <span>
                <strong>Location Data (Optional):</strong> Only when you tap GPS detection or manually enter a village, town, city, or PIN/ZIP code, we use those coordinates/query to show nearby doctors, clinics, hospitals, diagnostic centers, and pharmacies.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <FileText className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
              <span>
                <strong>Health Reminders &amp; Records:</strong> Medicine alarms, bookings, vitals logs, and prescription notes you save are kept locally on your device storage (or isolated strictly to your verified account when cloud features are used). We never sell health data.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Wallet className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
              <span>
                <strong>Payout Details (Voluntary):</strong> Only when you reach the withdrawal threshold and submit a payout request do we collect your chosen payment destination (UPI ID, Paytm mobile number, Bank account/IFSC, or PayPal email) strictly to process your manual payout.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Globe className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
              <span>
                <strong>Network &amp; Fraud-Prevention Signals:</strong> When using the Rewards &amp; Loyalty section, your IP address may be checked temporarily server-side to prevent VPN, proxy, or automated abuse. This check is used strictly for security and is not sold to third parties.
              </span>
            </li>
          </ul>
        </section>

        {/* How We Use Information */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold">2. How We Use Your Data</h3>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
            <li>To locate nearby doctors, hospitals, diagnostic labs, blood banks, and pharmacies.</li>
            <li>To deliver optional medicine alarms and health reminders you enable.</li>
            <li>To track loyalty coins, daily spins, referrals, offer submissions, and manual payout requests.</li>
            <li>To detect VPN/proxy misuse, duplicate accounts, and fraudulent reward activity.</li>
            <li>To respond to support or account deletion inquiries.</li>
          </ul>
        </section>

        {/* Third-Party Services & Ads */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold">3. Third-Party Services, Ads &amp; External Offers</h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            DocRxFind uses trusted third-party services to operate core features and keep healthcare discovery free:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
            <li>
              <strong>Firebase (Google LLC):</strong> Secure user authentication and cloud database storage with strict per-user access controls.
            </li>
            <li>
              <strong>Location Lookup Providers:</strong> Photon Komoot geocoding API and India Post PIN code lookup for hyper-local search.
            </li>
            <li>
              <strong>Advertising &amp; Sponsored Offer Partners:</strong> Third-party ad networks (such as Adsterra) and external offerwall/app-install advertisers may display sponsored ads or links. These partners may use cookies, device identifiers, or standard request metadata according to their own privacy policies.
            </li>
          </ul>
          <p className="text-xs text-slate-600 leading-relaxed">
            Always review the privacy policy of any external website or app you choose to install or visit through an offer link.
          </p>
        </section>

        {/* Rewards & Withdrawal Policy */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2">
          <h3 className="text-sm font-extrabold">4. Rewards, Referrals &amp; Withdrawal Terms</h3>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
            <li>Loyalty coin balance uses the rate <strong>100 Coins = ₹1.00 INR</strong>.</li>
            <li>Withdrawals require meeting all published criteria (minimum ₹100 / 10,000 Coins, at least 1 verified friend referral, and no active VPN/proxy).</li>
            <li>Payout requests are verified and processed manually within <strong>7–14 business days</strong>.</li>
            <li>Use of VPNs, proxies, emulators, bots, self-referrals, or fake accounts may result in reward forfeiture or account suspension.</li>
          </ul>
        </section>

        {/* Security & Retention */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2">
          <h3 className="text-sm font-extrabold">5. Data Security &amp; Retention</h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            All network communications use encrypted HTTPS/TLS connections. Cloud wallet records and payout requests are protected by Firebase Authentication and strict Firestore security rules so users can only access their own private records. Data is retained only while your account remains active or as required to process payouts and resolve disputes.
          </p>
        </section>

        {/* Children's Privacy */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2">
          <h3 className="text-sm font-extrabold">6. Children&apos;s Privacy</h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            DocRxFind is not directed to children under 13 years of age. We do not knowingly collect personal information from children under 13. Financial payout requests are limited to users aged 18+ (or with parent/guardian consent where permitted by law). If you believe a child has submitted personal data, contact us immediately for removal.
          </p>
        </section>

        {/* Account & Data Deletion (Mandatory for Google Play) */}
        <section
          id="account-deletion"
          className="rounded-2xl bg-white border-2 border-[#00897B]/35 p-4 space-y-3"
        >
          <h3 className="text-sm font-extrabold text-[#00695C] flex items-center gap-2">
            <UserX className="w-4 h-4 shrink-0" />
            <span>7. Account &amp; Data Deletion (অ্যাকাউন্ট ও ডেটা মুছে ফেলুন)</span>
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            You have the right to request permanent deletion of your DocRxFind account, email authentication record, wallet profile, referral records, and payout history. Requests are processed within <strong>7 business days</strong>.
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <a
              href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                'DocRxFind Account & Data Deletion Request'
              )}&body=${encodeURIComponent(
                'Hello DocRxFind Team,\n\nPlease permanently delete my DocRxFind account and associated data.\n\nRegistered Email: \nReason (optional): \n'
              )}`}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>Request Account Deletion via Email</span>
            </a>

            {!confirmClearLocal ? (
              <button
                type="button"
                onClick={() => setConfirmClearLocal(true)}
                className="min-h-[44px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Clear Local Device Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClearLocalData}
                  className="min-h-[44px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLocal(false)}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {localCleared && (
            <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Local health reminders, bookings, and cached preferences have been cleared.</span>
            </p>
          )}
        </section>

        {/* Contact & Policy Changes */}
        <section className="rounded-2xl bg-white border border-[#E2E8F0] p-4 space-y-2">
          <h3 className="text-sm font-extrabold">8. Policy Updates &amp; Contact Us</h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            We may update this Privacy Policy from time to time to reflect app features or Google Play / legal requirements. Continued use of the app after updates constitutes acceptance of the revised policy.
          </p>
          <p className="text-xs font-bold text-slate-800 pt-1">
            Developer / Privacy Contact:{' '}
            <a
              href={`mailto:${supportEmail}`}
              className="text-[#00897B] hover:underline font-mono"
            >
              {supportEmail}
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
