import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowDownLeft,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  Globe2,
  Loader2,
  Smartphone,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  PAYOUT_METHODS,
  PayoutMethod,
  PayoutStatus,
  formatInr,
  formatInrFixed,
} from '../../config/cpaConfig';
import {
  CpaWallet,
  CpaWithdrawal,
  RevenueSettings,
  UserEarning,
  submitCpaWithdrawal,
} from '../../services/cpaService';

interface CpaWalletTabProps {
  user: User;
  wallet: CpaWallet;
  settings: RevenueSettings;
  earnings: UserEarning[];
  withdrawals: CpaWithdrawal[];
  onShowToast: (msg: string) => void;
}

const METHOD_ICONS: Record<PayoutMethod, typeof Wallet> = {
  upi: Smartphone,
  paytm: Wallet,
  bank: Building2,
  paypal: Globe2,
};

function StatusChip({ status }: { status: PayoutStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" /> Paid
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
        <XCircle className="w-3 h-3" /> Refunded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
      <Clock className="w-3 h-3" /> Pending
    </span>
  );
}

function formatDate(ts: { toDate: () => Date } | null): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function CpaWalletTab({
  user,
  wallet,
  settings,
  earnings,
  withdrawals,
  onShowToast,
}: CpaWalletTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [subTab, setSubTab] = useState<'earnings' | 'withdrawals'>('earnings');

  // Withdrawal Form State
  const minInr = settings.minWithdrawalInr || 100;
  const canWithdraw = wallet.balanceInr >= minInr;
  const progressPct = Math.min(100, Math.round((wallet.balanceInr / minInr) * 100));
  const remainingInr = Math.max(0, minInr - wallet.balanceInr);

  const [method, setMethod] = useState<PayoutMethod>('upi');
  const [amount, setAmount] = useState<string>(String(minInr));
  const [upiId, setUpiId] = useState('');
  const [paytmMobile, setPaytmMobile] = useState('');
  const [accountHolderName, setAccountHolderName] = useState(wallet.displayName || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [paypalEmail, setPaypalEmail] = useState(user.email || '');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleOpenModal = () => {
    if (!canWithdraw) return;
    setAmount(String(Math.floor(wallet.balanceInr)));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmitWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      const parsed = Number(amount);
      await submitCpaWithdrawal(
        user,
        {
          amountInr: parsed,
          method,
          upiId,
          paytmMobile,
          accountHolderName,
          accountNumber,
          ifscCode,
          bankName,
          paypalEmail,
        },
        minInr
      );
      setModalOpen(false);
      setSubTab('withdrawals');
      onShowToast(
        `Withdrawal of ${formatInr(parsed)} submitted! Amount deducted and queued for payout.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Withdrawal failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Fintech Wallet Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0F2A56] via-[#173A73] to-[#059669] text-white p-5 shadow-lg space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Available Balance (INR)
            </p>
            <p className="text-4xl font-black font-mono tabular-nums tracking-tight mt-1">
              {formatInrFixed(wallet.balanceInr)}
            </p>
            <p className="text-xs text-blue-100/90 mt-1">
              Lifetime Earned: <span className="font-mono font-bold text-white">{formatInrFixed(wallet.totalEarnedInr)}</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6 text-emerald-300" />
          </div>
        </div>

        {/* 3 Key Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold text-blue-200 uppercase">Completed</p>
            <p className="text-base font-black font-mono tabular-nums mt-0.5">
              {wallet.completedTasks}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold text-blue-200 uppercase">Pending</p>
            <p className="text-base font-black font-mono tabular-nums mt-0.5">
              {formatInr(wallet.pendingWithdrawalInr)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold text-blue-200 uppercase">Paid Out</p>
            <p className="text-base font-black font-mono tabular-nums mt-0.5">
              {formatInr(wallet.totalWithdrawnInr)}
            </p>
          </div>
        </div>

        {/* ₹100 Threshold Progress */}
        <div className="rounded-2xl bg-black/20 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Withdrawal Threshold (₹{minInr})</span>
            <span className="font-mono font-black">{progressPct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-[11px] text-blue-100 font-semibold">
            {canWithdraw
              ? 'Threshold reached! Withdraw anytime via UPI, Paytm, NetBanking or PayPal.'
              : `${formatInrFixed(remainingInr)} more needed to unlock instant withdrawal.`}
          </p>
        </div>

        <button
          type="button"
          disabled={!canWithdraw}
          onClick={handleOpenModal}
          className={`w-full min-h-[48px] rounded-2xl text-sm font-black inline-flex items-center justify-center gap-2 transition-all ${
            canWithdraw
              ? 'bg-emerald-400 hover:bg-emerald-300 text-[#0F2A56] shadow-md cursor-pointer active:scale-[0.98]'
              : 'bg-white/20 text-white/65 cursor-not-allowed'
          }`}
        >
          <Banknote className="w-4 h-4" />
          <span>{canWithdraw ? 'Withdraw Funds' : `Withdraw Locked (Min ₹${minInr})`}</span>
        </button>
      </section>

      {/* Sub-Tabs: Earnings vs Withdrawals */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-200/70">
        <button
          type="button"
          onClick={() => setSubTab('earnings')}
          className={`min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
            subTab === 'earnings' ? 'bg-white text-[#0F2A56] shadow-xs' : 'text-slate-600'
          }`}
        >
          Earning Credits ({earnings.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('withdrawals')}
          className={`min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
            subTab === 'withdrawals' ? 'bg-white text-[#0F2A56] shadow-xs' : 'text-slate-600'
          }`}
        >
          Withdrawals ({withdrawals.length})
        </button>
      </div>

      {/* Feed Content */}
      {subTab === 'earnings' ? (
        <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
          {earnings.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <ArrowDownLeft className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-[#0F2A56]">No completed conversions yet</p>
              <p className="text-[11px] text-slate-500">
                Complete tasks or offerwall offers—credits appear here automatically.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {earnings.map((item) => (
                <li
                  key={item.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <ArrowDownLeft className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0F2A56] truncate">
                        {item.offerName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.network} • {formatDate(item.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-black text-sm text-emerald-700 whitespace-nowrap shrink-0">
                    +{formatInrFixed(item.userEarnedInr)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
          {withdrawals.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <Banknote className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-[#0F2A56]">No payout requests yet</p>
              <p className="text-[11px] text-slate-500">
                Once your balance reaches ₹{minInr}, submit a payout request above.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {withdrawals.map((req) => (
                <li key={req.id} className="px-4 py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black font-mono text-[#0F2A56]">
                        {formatInrFixed(req.amountInr)}
                        <span className="ml-2 text-[10px] font-sans font-extrabold uppercase text-slate-500">
                          {req.method}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {req.paymentSummary} • {formatDate(req.createdAt)}
                      </p>
                    </div>
                    <StatusChip status={req.status} />
                  </div>
                  {req.adminNote && (
                    <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 rounded-lg px-2.5 py-1.5">
                      Admin Note: {req.adminNote}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* 100-Unit Withdrawal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#0F2A56]">Withdraw Funds</h3>
                <p className="text-[11px] font-semibold text-slate-500">
                  Available: {formatInrFixed(wallet.balanceInr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitWithdrawal(e)}
              className="p-5 overflow-y-auto space-y-4"
            >
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-900">
                Requested amount is deducted immediately and queued for verification. Payouts are processed manually within 7–14 business days.
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-600">Amount (INR ₹)</label>
                  <button
                    type="button"
                    onClick={() => setAmount(String(Math.floor(wallet.balanceInr)))}
                    className="text-[11px] font-extrabold text-[#059669] hover:underline cursor-pointer"
                  >
                    Max ({formatInr(Math.floor(wallet.balanceInr))})
                  </button>
                </div>
                <input
                  type="number"
                  min={minInr}
                  max={Math.max(minInr, Math.floor(wallet.balanceInr))}
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-50 border border-slate-200 text-lg font-mono font-black text-[#0F2A56] outline-none focus:border-[#059669]"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-600">Payout Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYOUT_METHODS.map((m) => {
                    const Icon = METHOD_ICONS[m.id];
                    const active = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMethod(m.id);
                          setFormError(null);
                        }}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                          active
                            ? 'bg-[#0F2A56] border-[#0F2A56] text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#0F2A56]/40'
                        }`}
                      >
                        <Icon className="w-4 h-4 mb-1" />
                        <p className="text-xs font-extrabold">{m.label}</p>
                        <p
                          className={`text-[10px] truncate ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {m.subLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {method === 'upi' && (
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="UPI ID (e.g. name@okaxis or 9876543210@ybl)"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#059669]"
                />
              )}

              {method === 'paytm' && (
                <input
                  type="tel"
                  value={paytmMobile}
                  onChange={(e) => setPaytmMobile(e.target.value)}
                  placeholder="Paytm registered mobile number"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#059669]"
                />
              )}

              {method === 'bank' && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    placeholder="Account Holder Name"
                    required
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#059669]"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Bank Account Number (digits only)"
                    required
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono outline-none focus:border-[#059669]"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      placeholder="IFSC Code"
                      maxLength={11}
                      required
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono uppercase outline-none focus:border-[#059669]"
                    />
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="Bank Name"
                      required
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#059669]"
                    />
                  </div>
                </div>
              )}

              {method === 'paypal' && (
                <input
                  type="email"
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                  placeholder="PayPal email address"
                  required
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-[#059669]"
                />
              )}

              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-2xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm Payout Request ({formatInr(Number(amount) || minInr)})</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
