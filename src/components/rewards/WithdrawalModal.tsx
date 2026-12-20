import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Banknote,
  Building2,
  Clock,
  Globe2,
  Loader2,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  REWARDS_CONFIG,
  WITHDRAWAL_METHODS,
  WithdrawalMethod,
  formatInr,
} from '../../config/rewardsConfig';
import { RewardProfile, submitWithdrawalRequest } from '../../services/rewardsService';

interface WithdrawalModalProps {
  open: boolean;
  darkMode: boolean;
  user: User;
  profile: RewardProfile;
  onClose: () => void;
  onSuccess: (amountInr: number) => void;
}

const METHOD_ICONS: Record<WithdrawalMethod, typeof Wallet> = {
  upi: Smartphone,
  paytm: Wallet,
  bank: Building2,
  paypal: Globe2,
};

export function WithdrawalModal({
  open,
  darkMode,
  user,
  profile,
  onClose,
  onSuccess,
}: WithdrawalModalProps) {
  const maxInr = Math.floor(profile.coins / REWARDS_CONFIG.COINS_PER_INR);
  const [method, setMethod] = useState<WithdrawalMethod>('upi');
  const [amountInr, setAmountInr] = useState<string>(
    String(Math.max(REWARDS_CONFIG.MIN_WITHDRAWAL_INR, Math.min(maxInr, 100)))
  );

  // Dynamic payment fields
  const [upiId, setUpiId] = useState('');
  const [paytmMobile, setPaytmMobile] = useState('');
  const [accountHolderName, setAccountHolderName] = useState(profile.displayName || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [paypalEmail, setPaypalEmail] = useState(user.email || '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const modalBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const inputBg = darkMode
    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500 focus:border-teal-400'
    : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-900 placeholder:text-slate-400 focus:border-[#00897B]';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';

  const parsedAmount = Math.floor(Number(amountInr) || 0);
  const coinsToDeduct = parsedAmount * REWARDS_CONFIG.COINS_PER_INR;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit withdrawal request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="withdraw-modal-title"
    >
      <div
        className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden ${modalBg}`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-500/15 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#00897B]/15 text-[#00897B] flex items-center justify-center">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <h2 id="withdraw-modal-title" className="text-base font-extrabold leading-tight">
                Request Payout / টাকা তুলুন
              </h2>
              <p className={`text-[11px] font-semibold ${subText}`}>
                Available: {profile.coins.toLocaleString()} Coins ({formatInr(profile.inrBalance)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close withdrawal form"
            className="w-9 h-9 rounded-xl hover:bg-slate-500/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 overflow-y-auto space-y-4">
          {/* Manual Payout Notice */}
          <div
            className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${
              darkMode
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <p className="text-xs font-semibold leading-relaxed">
              Payouts are processed manually within 7–14 business days after verification.
              <span className="block opacity-85 mt-0.5">
                যাচাইকরণের পর ৭–১৪ কার্যদিবসের মধ্যে ম্যানুয়ালি পেমেন্ট পাঠানো হবে।
              </span>
            </p>
          </div>

          {/* Amount Input */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`text-xs font-bold ${subText}`}>
                Withdrawal Amount (INR ₹)
              </label>
              <button
                type="button"
                onClick={() => setAmountInr(String(maxInr))}
                className="text-[11px] font-extrabold text-[#00897B] hover:underline cursor-pointer"
              >
                Use Max (₹{maxInr})
              </button>
            </div>
            <input
              type="number"
              min={REWARDS_CONFIG.MIN_WITHDRAWAL_INR}
              max={Math.max(REWARDS_CONFIG.MIN_WITHDRAWAL_INR, maxInr)}
              step={1}
              value={amountInr}
              onChange={(e) => setAmountInr(e.target.value)}
              required
              className={`w-full min-h-[46px] px-4 rounded-2xl border text-base font-mono font-extrabold outline-none ${inputBg}`}
            />
            <p className={`text-[11px] mt-1 font-semibold ${subText}`}>
              Coins to deduct immediately: <span className="font-mono">{coinsToDeduct.toLocaleString()} Coins</span> (Min ₹100 / 10,000 Coins)
            </p>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2">
            <label className={`block text-xs font-bold ${subText}`}>
              Select Payout Method / পেমেন্ট মাধ্যম
            </label>
            <div className="grid grid-cols-2 gap-2">
              {WITHDRAWAL_METHODS.map((m) => {
                const Icon = METHOD_ICONS[m.id];
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMethod(m.id);
                      setError(null);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#00897B] border-[#00897B] text-white shadow-sm'
                        : darkMode
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-teal-500/40'
                        : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-800 hover:border-[#00897B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    <p className="text-xs font-extrabold leading-tight">{m.label}</p>
                    <p className={`text-[10px] truncate mt-0.5 ${active ? 'text-teal-100' : subText}`}>
                      {m.labelBn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Payment Fields */}
          {method === 'upi' && (
            <div>
              <label className={`block text-xs font-bold mb-1 ${subText}`}>
                UPI ID (Google Pay / PhonePe / BHIM)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="example@okaxis or 9876543210@ybl"
                required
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
                required
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
            </div>
          )}

          {method === 'bank' && (
            <div className="space-y-3">
              <div>
                <label className={`block text-xs font-bold mb-1 ${subText}`}>
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="As printed on bank passbook"
                  required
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
                  required
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono outline-none ${inputBg}`}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${subText}`}>IFSC Code</label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="SBIN0001234"
                    maxLength={11}
                    required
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
                    required
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
                  />
                </div>
              </div>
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
                required
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${inputBg}`}
              />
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
            disabled={submitting}
            className="w-full min-h-[48px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              Submit Withdrawal Request (₹{parsedAmount >= 100 ? parsedAmount : 100})
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
