import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  REWARDS_CONFIG,
  WithdrawalStatus,
  formatInr,
  isAdminEmail,
} from '../../config/rewardsConfig';
import { auth } from '../../lib/firebase';
import {
  WithdrawalRequest,
  adminProcessWithdrawal,
  formatPaymentDetailsForCopy,
  rewardsSignOut,
  subscribeAllWithdrawalsAdmin,
} from '../../services/rewardsService';
import { RewardsAuthCard } from './RewardsAuthCard';

interface AdminPayoutViewProps {
  onBackToRewards: () => void;
  onShowToast: (msg: string) => void;
}

type StatusFilter = 'All' | WithdrawalStatus;

function formatDateTime(ts: { toDate: () => Date } | null): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function AdminPayoutView({ onBackToRewards, onShowToast }: AdminPayoutViewProps) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('Pending');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setRequests([]);
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  const isAuthorizedAdmin = Boolean(
    authUser?.emailVerified && isAdminEmail(authUser.email)
  );

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) return;
    setLoading(true);
    setError(null);

    const unsub = subscribeAllWithdrawalsAdmin(
      (list) => {
        setRequests(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return unsub;
  }, [authReady, isAuthorizedAdmin]);

  const filteredRequests = useMemo(() => {
    if (filter === 'All') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const stats = useMemo(() => {
    let pendingCount = 0;
    let pendingInr = 0;
    let paidInr = 0;
    for (const r of requests) {
      if (r.status === 'Pending') {
        pendingCount++;
        pendingInr += r.amountInr;
      } else if (r.status === 'Approved') {
        paidInr += r.amountInr;
      }
    }
    return { pendingCount, pendingInr, paidInr };
  }, [requests]);

  const handleCopyDetails = async (req: WithdrawalRequest) => {
    const text = formatPaymentDetailsForCopy(req);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(req.id);
      onShowToast('Payment details copied to clipboard!');
      window.setTimeout(() => setCopiedId((prev) => (prev === req.id ? null : prev)), 2500);
    } catch {
      onShowToast('Could not copy automatically. Select and copy the payment details manually.');
    }
  };

  const handleProcess = async (req: WithdrawalRequest, status: 'Approved' | 'Rejected') => {
    if (!authUser) return;
    setProcessingId(req.id);
    try {
      const note = notesById[req.id] || '';
      await adminProcessWithdrawal(authUser, req, status, note);
      onShowToast(
        status === 'Approved'
          ? `Marked ₹${req.amountInr} request as Paid/Approved.`
          : `Rejected request & refunded ${req.coinsRequested.toLocaleString()} coins to user.`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to update payout status.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100 pb-12">
      <header
        className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800"
        style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToRewards}
              aria-label="Back to Rewards"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-900 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold leading-tight flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Admin Payout Console</span>
              </h1>
              <p className="text-[11px] font-semibold text-slate-400 truncate">
                Manual withdrawal verification &amp; approvals
              </p>
            </div>
          </div>

          {authUser && (
            <button
              type="button"
              onClick={() => void rewardsSignOut()}
              className="min-h-[38px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-400 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          )}
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-5 space-y-5">
        {!authReady ? (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-10 flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
            <p className="text-xs text-slate-400 font-semibold">Verifying admin session...</p>
          </div>
        ) : !authUser ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs font-semibold text-amber-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Sign in with the authorized admin account (
                <strong className="font-mono">{REWARDS_CONFIG.ADMIN_EMAIL}</strong>) to view manual payout requests.
              </span>
            </div>
            <RewardsAuthCard darkMode={true} />
          </div>
        ) : !isAuthorizedAdmin ? (
          <div className="rounded-3xl bg-slate-900 border border-rose-500/30 p-8 text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
            <h2 className="text-lg font-extrabold text-white">Access Restricted</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Signed in as <span className="text-white font-mono">{authUser.email}</span>. Only the verified administrator email can access payout approvals.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={onBackToRewards}
                className="min-h-[42px] px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Back to Wallet
              </button>
              <button
                type="button"
                onClick={() => void rewardsSignOut()}
                className="min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
                <p className="text-[10px] font-bold uppercase text-amber-400">Pending Queue</p>
                <p className="text-xl font-black font-mono mt-0.5">{stats.pendingCount}</p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
                <p className="text-[10px] font-bold uppercase text-amber-300">Pending ₹</p>
                <p className="text-lg font-black font-mono mt-0.5">{formatInr(stats.pendingInr)}</p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
                <p className="text-[10px] font-bold uppercase text-emerald-400">Total Paid</p>
                <p className="text-lg font-black font-mono mt-0.5">{formatInr(stats.paidInr)}</p>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto dk-no-scrollbar">
              {(['Pending', 'Approved', 'Rejected', 'All'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold border cursor-pointer shrink-0 transition-colors ${
                    filter === tab
                      ? 'bg-[#00897B] border-[#00897B] text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs font-semibold text-rose-400 break-all">
                {error}
              </div>
            )}

            {loading ? (
              <div className="rounded-3xl bg-slate-900 border border-slate-800 p-10 flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
                <p className="text-xs text-slate-400">Loading withdrawal queue...</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="rounded-3xl bg-slate-900 border border-slate-800 p-10 text-center space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-extrabold">No {filter.toLowerCase()} payout requests</p>
                <p className="text-xs text-slate-400">Everything in this queue is up to date.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => {
                  const busy = processingId === req.id;
                  const copied = copiedId === req.id;
                  const details = req.paymentDetails;

                  return (
                    <article
                      key={req.id}
                      className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-lg font-black font-mono text-white">
                              ₹{req.amountInr}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">
                              ({req.coinsRequested.toLocaleString()} coins)
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-extrabold uppercase text-teal-300">
                              {req.method}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-200 mt-0.5 truncate">
                            {req.userName} • <span className="text-slate-400 font-normal">{req.userEmail}</span>
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {formatDateTime(req.createdAt)} • ID: <span className="font-mono">{req.id}</span>
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                            req.status === 'Approved'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : req.status === 'Rejected'
                              ? 'bg-rose-500/15 text-rose-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {req.status === 'Approved' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : req.status === 'Rejected' ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {req.status}
                        </span>
                      </div>

                      {/* Exact Payment Details Box */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-start justify-between gap-3">
                        <div className="text-xs space-y-1 font-mono text-slate-200 min-w-0 break-all">
                          {'upiId' in details && <p>UPI ID: {details.upiId}</p>}
                          {'paytmMobile' in details && <p>Paytm: {details.paytmMobile}</p>}
                          {'accountNumber' in details && (
                            <>
                              <p>Holder: {details.accountHolderName}</p>
                              <p>A/C No: {details.accountNumber}</p>
                              <p>IFSC: {details.ifscCode}</p>
                              <p>Bank: {details.bankName}</p>
                            </>
                          )}
                          {'paypalEmail' in details && <p>PayPal: {details.paypalEmail}</p>}
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleCopyDetails(req)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Actions for Pending Requests */}
                      {req.status === 'Pending' ? (
                        <div className="space-y-2.5 pt-1">
                          <input
                            type="text"
                            value={notesById[req.id] || ''}
                            onChange={(e) =>
                              setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Optional admin note / UTR reference (e.g. Paid via GPay Ref #1234)"
                            maxLength={300}
                            className="w-full min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 outline-none focus:border-teal-500"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleProcess(req, 'Approved')}
                              className="flex-1 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                              <span>Mark Paid / Approved</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleProcess(req, 'Rejected')}
                              className="min-h-[42px] px-4 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 disabled:opacity-50 text-rose-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Reject &amp; Refund</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        req.adminNote && (
                          <p className="text-[11px] font-semibold text-teal-300 bg-teal-500/10 rounded-lg px-3 py-2">
                            Admin Note: {req.adminNote}
                          </p>
                        )
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
