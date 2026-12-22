import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  XCircle,
} from 'lucide-react';
import {
  REWARDS_CONFIG,
  WITHDRAWAL_METHODS,
  WithdrawalMethod,
  formatInr,
} from '../../config/rewardsConfig';
import { RewardProfile, submitWithdrawalRequest } from '../../services/rewardsService';
import { PaymentMethodLogo } from './PaymentMethodLogo';

interface WithdrawalSectionProps {
  sectionId?: string;
  darkMode: boolean;
  user: User;
  profile: RewardProfile;
  vpnBlocked: boolean;
  onSuccess: (amountInr: number) => void;
}

export function WithdrawalSection({
  sectionId = 'rewards-withdraw-section',
  darkMode,
  user,
  profile,
  vpnBlocked,
  onSuccess,
}: WithdrawalSectionProps) {
  const maxInr = Math.floor(profile.coins / REWARDS_CONFIG.COINS_PER_INR);
  const referralCount = profile.referralCount || 0;
  const isFirstWithdrawal = (profile.totalWithdrawnInr || 0) <= 0;
  const hasMinBalance = profile.coins >= REWARDS_CONFIG.MIN_WITHDRAWAL_COINS;
  const hasMinReferral =
    !isFirstWithdrawal || referralCount >= REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL;
  const canWithdraw = hasMinBalance && hasMinReferral && !vpnBlocked;

  const [method, setMethod] = useState<WithdrawalMethod>('upi');
  const [amountInr, setAmountInr] = useState<string>(
    String(Math.max(REWARDS_CONFIG.MIN_WITHDRAWAL_INR, Math.min(maxInr || 100, 100)))
  );

  const [upiId, setUpiId] = useState('');
  const [paytmMobile, setPaytmMobile] = useState('');
  const [accountHolderName, setAccountHolderName] = useState(profile.displayName || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [paypalEmail, setPaypalEmail] = useState(user.email || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cardBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const inputBg = darkMode
    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500 focus:border-teal-400'
    : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-900 placeholder:text-slate-400 focus:border-[#00897B]';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';

  const parsedAmount = Math.floor(Number(amountInr) || 0);
  const coinsToDeduct = parsedAmount * REWARDS_CONFIG.COINS_PER_INR;
  const remainingCoins = Math.max(0, REWARDS_CONFIG.MIN_WITHDRAWAL_COINS - profile.coins);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (vpnBlocked) {
      setError('Please turn off VPN / Proxy before requesting a withdrawal.');
      return;
    }
    if (!hasMinReferral) {
      setError(
        `Your 1st withdrawal requires at least ${REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL} verified referral. Future withdrawals stay unlocked permanently.`
      );
      return;
    }
    if (!hasMinBalance) {
      setError(
        `You need at least ${REWARDS_CONFIG.MIN_WITHDRAWAL_COINS.toLocaleString()} Coins (₹${REWARDS_CONFIG.MIN_WITHDRAWAL_INR}) to withdraw.`
      );
      return;
    }
    if (parsedAmount < REWARDS_CONFIG.MIN_WITHDRAWAL_INR) {
      setError(`Minimum withdrawal is ₹${REWARDS_CONFIG.MIN_WITHDRAWAL_INR} (10,000 Coins).`);
      return;
    }
    if (parsedAmount > maxInr) {
      setError(`Insufficient balance. You can withdraw up to ₹${maxInr}.`);
      return;
    }

    setSubmitting(true);
    try {
      await submitWithdrawalRequest(user, {
        amountInr: parsedAmount,
        method,
        upiId,
        paytmMobile,
        accountHolderName,
        accountNumber,
        ifscCode,
        bankName,
        paypalEmail,
      });
      onSuccess(parsedAmount);
      setUpiId('');
      setPaytmMobile('');
      setAccountNumber('');
      setIfscCode('');
      setBankName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit withdrawal request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id={sectionId} className={`rounded-3xl border shadow-sm overflow-hidden ${cardBg}`}>
      <div className="px-4 py-3.5 border-b border-slate-500/15 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#00897B]/15 text-[#00897B] flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold leading-tight truncate">
              Withdraw Earnings / টাকা উত্তোলন
            </h3>
            <p className={`text-[11px] font-semibold truncate ${subText}`}>
              UPI • Paytm Wallet • NetBanking • PayPal
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold whitespace-nowrap shrink-0 ${
            canWithdraw
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'bg-amber-500/15 text-amber-500'
          }`}
        >
          {canWithdraw ? 'Unlocked' : 'Min ₹100'}
        </span>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="p-4 space-y-4">
        <div
          className={`rounded-2xl border p-3.5 space-y-2 ${
            darkMode ? 'bg-slate-950 border-slate-800' : 'bg-[#F5F7F8] border-[#E2E8F0]'
          }`}
        >
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#00897B]">
            Withdrawal Criteria / টাকা তোলার শর্তাবলী
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bold">
            <div
              className={`rounded-xl px-2.5 py-2 flex items-center gap-1.5 border ${
                hasMinBalance
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
              }`}
            >
              {hasMinBalance ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Min ₹100 ({formatInr(profile.inrBalance)})</span>
            </div>
            <div
              className={`rounded-xl px-2.5 py-2 flex items-center gap-1.5 border ${
                hasMinReferral
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
              }`}
            >
              {hasMinReferral ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {!isFirstWithdrawal
                  ? 'Referral: Unlocked Forever ✓'
                  : `1st Withdrawal: ${REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL} Ref (${referralCount}/${REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL})`}
              </span>
            </div>
            <div
              className={`rounded-xl px-2.5 py-2 flex items-center gap-1.5 border ${
                !vpnBlocked
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
              }`}
            >
              {!vpnBlocked ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{vpnBlocked ? 'VPN Detected' : 'No VPN / Clean IP'}</span>
            </div>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-3 flex items-start gap-2.5 ${
            darkMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <p className="text-[11px] font-semibold leading-relaxed">
            Payouts are processed manually within 7–14 business days after verification.
            <span className="block opacity-85">
              যাচাইকরণের পর ৭–১৪ কার্যদিবসের মধ্যে ম্যানুয়ালি পেমেন্ট পাঠানো হবে।
            </span>
          </p>
        </div>

        <div className="space-y-2">
          <label className={`block text-xs font-bold ${subText}`}>
            Choose Withdrawal Method / পেমেন্ট মাধ্যম নির্বাচন করুন
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {WITHDRAWAL_METHODS.map((m) => {
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMethod(m.id);
                    setError(null);
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col items-start gap-1.5 ${
                    active
                      ? 'bg-[#00897B] border-[#00897B] text-white shadow-sm'
                      : darkMode
                      ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-teal-500/40'
                      : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-800 hover:border-[#00897B]'
                  }`}
                >
                  <PaymentMethodLogo method={m.id} />
                  <div className="min-w-0 w-full">
                    <p className="text-[11px] font-extrabold leading-tight truncate">{m.label}</p>
                    <p className={`text-[10px] truncate mt-0.5 ${active ? 'text-teal-100' : subText}`}>
                      {m.labelBn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-xs font-bold ${subText}`}>Amount (INR ₹)</label>
              {canWithdraw && (
                <button
                  type="button"
                  onClick={() => setAmountInr(String(maxInr))}
                  className="text-[11px] font-extrabold text-[#00897B] hover:underline cursor-pointer"
                >
                  Use Max (₹{maxInr})
                </button>
              )}
            </div>
            <input
              type="number"
              min={REWARDS_CONFIG.MIN_WITHDRAWAL_INR}
              max={Math.max(REWARDS_CONFIG.MIN_WITHDRAWAL_INR, maxInr)}
              step={1}
              value={amountInr}
              onChange={(e) => setAmountInr(e.target.value)}
              required
              className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono font-extrabold outline-none ${inputBg}`}
            />
            <p className={`text-[10px] mt-1 font-semibold ${subText}`}>
              Available: {formatInr(profile.inrBalance)} ({profile.coins.toLocaleString()} Coins) · Deducts{' '}
              {Math.max(0, coinsToDeduct).toLocaleString()} Coins
            </p>
          </div>

          {method === 'upi' && (
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>
                UPI ID (GPay / PhonePe / Paytm UPI)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="example@okaxis or 9876543210@ybl"
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
            </div>
          )}

          {method === 'paytm' && (
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>
                Paytm Registered Mobile Number
              </label>
              <input
                type="tel"
                value={paytmMobile}
                onChange={(e) => setPaytmMobile(e.target.value)}
                placeholder="+91 9876543210"
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
            </div>
          )}

          {method === 'paypal' && (
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>
                PayPal Email Address
              </label>
              <input
                type="email"
                value={paypalEmail}
                onChange={(e) => setPaypalEmail(e.target.value)}
                placeholder="your-paypal@email.com"
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
            </div>
          )}
        </div>

        {method === 'bank' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>
                Account Holder Name
              </label>
              <input
                type="text"
                value={accountHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="As printed on bank passbook"
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>
                Account Number
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Digits only (8–24 digits)"
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>IFSC Code</label>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="SBIN0001234"
                maxLength={11}
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono uppercase outline-none ${inputBg}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. State Bank of India"
                required={canWithdraw}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-500 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!canWithdraw || submitting}
          className="w-full min-h-[48px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-55 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : !canWithdraw ? (
            <Lock className="w-4 h-4" />
          ) : (
            <Banknote className="w-4 h-4" />
          )}
          <span>
            {vpnBlocked
              ? 'Turn Off VPN to Withdraw'
              : !hasMinReferral
              ? 'Refer 1 Friend to Unlock 1st Withdrawal'
              : !hasMinBalance
              ? `Earn ${remainingCoins.toLocaleString()} More Coins (₹${(
                  remainingCoins / REWARDS_CONFIG.COINS_PER_INR
                ).toFixed(2)}) to Withdraw`
              : `Request Payout (₹${parsedAmount >= 100 ? parsedAmount : 100})`}
          </span>
        </button>
      </form>
    </section>
  );
}
