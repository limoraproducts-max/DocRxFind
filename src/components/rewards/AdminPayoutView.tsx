import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Edit3,
  Loader2,
  LogOut,
  Plus,
  Power,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  PARTNER_OFFERS_CATALOG,
  type PartnerOfferEntry,
} from '../../config/partnerOffersCatalog';
import {
  REWARDS_CONFIG,
  WithdrawalStatus,
  calculateRevenueSplit,
  formatInr,
  isAdminEmail,
} from '../../config/rewardsConfig';
import { auth } from '../../lib/firebase';
import {
  OfferCategory,
  OfferSubmission,
  OfferTask,
  WithdrawalRequest,
  adminCreateOffer,
  adminDeleteOffer,
  adminProcessOfferSubmission,
  adminProcessWithdrawal,
  adminSeedStarterOffers,
  adminToggleOfferActive,
  adminUpdateOfferTrackingUrl,
  formatPaymentDetailsForCopy,
  rewardsSignOut,
  subscribeAllOffersAdmin,
  subscribeAllSubmissionsAdmin,
  subscribeAllWithdrawalsAdmin,
} from '../../services/rewardsService';
import { RewardsAuthCard } from './RewardsAuthCard';

interface AdminPayoutViewProps {
  onBackToRewards: () => void;
  onShowToast: (msg: string) => void;
}

type AdminMainTab = 'payouts' | 'offers' | 'submissions';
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
  const [mainTab, setMainTab] = useState<AdminMainTab>('payouts');

  const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
  const [offers, setOffers] = useState<OfferTask[]>([]);
  const [submissions, setSubmissions] = useState<OfferSubmission[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('Pending');
  const [subFilter, setSubFilter] = useState<StatusFilter>('Pending');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create offer form state (60% admin profit / 40% user payout)
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerSteps, setOfferSteps] = useState('Install the app & open for 30 seconds');
  const [offerCategory, setOfferCategory] = useState<OfferCategory>('install');
  const [offerPayoutInr, setOfferPayoutInr] = useState('100');
  const [offerUrl, setOfferUrl] = useState('');
  const [creatingOffer, setCreatingOffer] = useState(false);
  const [seedingOffers, setSeedingOffers] = useState(false);
  const [editingUrlOfferId, setEditingUrlOfferId] = useState<string | null>(null);
  const [editingUrlValue, setEditingUrlValue] = useState('');
  const [savingUrl, setSavingUrl] = useState(false);

  const previewSplit = calculateRevenueSplit(Number(offerPayoutInr) || 0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setRequests([]);
        setOffers([]);
        setSubmissions([]);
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

    const unsubWithdrawals = subscribeAllWithdrawalsAdmin(
      (list) => {
        setRequests(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubOffers = subscribeAllOffersAdmin(
      (list) => setOffers(list),
      () => {
        // non-fatal
      }
    );

    const unsubSubs = subscribeAllSubmissionsAdmin(
      (list) => setSubmissions(list),
      () => {
        // non-fatal
      }
    );

    return () => {
      unsubWithdrawals();
      unsubOffers();
      unsubSubs();
    };
  }, [authReady, isAuthorizedAdmin]);

  const filteredRequests = useMemo(() => {
    if (filter === 'All') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const filteredSubs = useMemo(() => {
    if (subFilter === 'All') return submissions;
    return submissions.filter((s) => s.status === subFilter);
  }, [submissions, subFilter]);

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
    let pendingSubs = 0;
    let approvedAdminProfit = 0;
    for (const s of submissions) {
      if (s.status === 'Pending') pendingSubs++;
      if (s.status === 'Approved') approvedAdminProfit += s.adminProfitInr;
    }
    return { pendingCount, pendingInr, paidInr, pendingSubs, approvedAdminProfit };
  }, [requests, submissions]);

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

  const handleProcessWithdrawal = async (
    req: WithdrawalRequest,
    status: 'Approved' | 'Rejected'
  ) => {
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

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    setCreatingOffer(true);
    try {
      await adminCreateOffer(authUser, {
        title: offerTitle,
        description: offerDesc,
        steps: offerSteps,
        category: offerCategory,
        advertiserPayoutInr: Number(offerPayoutInr),
        trackingUrl: offerUrl,
      });
      setOfferTitle('');
      setOfferDesc('');
      setOfferUrl('');
      setOfferPayoutInr('100');
      onShowToast(
        `Offer created! User earns ${formatInr(previewSplit.userRewardInr)} (40%), Admin keeps ${formatInr(previewSplit.adminProfitInr)} (60%).`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to create offer.');
    } finally {
      setCreatingOffer(false);
    }
  };

  const handlePrefillTemplate = (entry: PartnerOfferEntry) => {
    setOfferTitle(entry.title);
    setOfferDesc(entry.description);
    setOfferSteps(entry.steps);
    setOfferCategory(entry.category);
    setOfferPayoutInr(String(entry.estimatedAdvertiserPayoutInr));
    setOfferUrl(entry.officialUrl);
    onShowToast(`Loaded ${entry.networkName} template! Replace Tracking URL with your personal affiliate link.`);
  };

  const handleSeedStarterOffers = async () => {
    if (!authUser) return;
    setSeedingOffers(true);
    try {
      const added = await adminSeedStarterOffers(
        authUser,
        PARTNER_OFFERS_CATALOG,
        offers.map((o) => o.title)
      );
      if (added === 0) {
        onShowToast('All starter partner offers are already published.');
      } else {
        onShowToast(
          `Added ${added} real starter offers (60/40 split)! Edit each Tracking URL with your publisher link to receive 60% payouts.`
        );
      }
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not load starter offers.');
    } finally {
      setSeedingOffers(false);
    }
  };

  const handleSaveOfferUrl = async (offerId: string) => {
    if (!authUser) return;
    setSavingUrl(true);
    try {
      await adminUpdateOfferTrackingUrl(authUser, offerId, editingUrlValue);
      setEditingUrlOfferId(null);
      setEditingUrlValue('');
      onShowToast('Tracking URL updated!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not update URL.');
    } finally {
      setSavingUrl(false);
    }
  };

  const handleProcessSubmission = async (
    sub: OfferSubmission,
    status: 'Approved' | 'Rejected'
  ) => {
    if (!authUser) return;
    setProcessingId(sub.id);
    try {
      await adminProcessOfferSubmission(authUser, sub, status, notesById[sub.id] || '');
      onShowToast(
        status === 'Approved'
          ? `Approved! Credited ${formatInr(sub.userRewardInr)} (40%) to user; logged ${formatInr(sub.adminProfitInr)} (60%) admin profit.`
          : 'Submission rejected.'
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to process submission.');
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
                <span>Admin Console</span>
              </h1>
              <p className="text-[11px] font-semibold text-slate-400 truncate">
                Payouts, 60/40 Offers &amp; Claim Verification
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
                <strong className="font-mono">{REWARDS_CONFIG.ADMIN_EMAIL}</strong>) to manage payouts and 60/40 offers.
              </span>
            </div>
            <RewardsAuthCard darkMode={true} />
          </div>
        ) : !isAuthorizedAdmin ? (
          <div className="rounded-3xl bg-slate-900 border border-rose-500/30 p-8 text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
            <h2 className="text-lg font-extrabold text-white">Access Restricted</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Signed in as <span className="text-white font-mono">{authUser.email}</span>. Only the verified administrator email can access this console.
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
                <p className="text-[10px] font-bold uppercase text-amber-400">Pending Payouts</p>
                <p className="text-lg font-black font-mono mt-0.5">
                  {stats.pendingCount} ({formatInr(stats.pendingInr)})
                </p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
                <p className="text-[10px] font-bold uppercase text-emerald-400">Total Paid Out</p>
                <p className="text-lg font-black font-mono mt-0.5">{formatInr(stats.paidInr)}</p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5">
                <p className="text-[10px] font-bold uppercase text-sky-400">Pending Claims</p>
                <p className="text-lg font-black font-mono mt-0.5">{stats.pendingSubs}</p>
              </div>
              <div className="rounded-2xl bg-slate-900 border border-teal-500/30 p-3.5">
                <p className="text-[10px] font-bold uppercase text-teal-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> 60% Admin Profit
                </p>
                <p className="text-lg font-black font-mono text-teal-300 mt-0.5">
                  {formatInr(stats.approvedAdminProfit)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'payouts', label: 'Payouts', badge: stats.pendingCount, icon: Banknote },
                  { id: 'offers', label: 'Offers (60/40)', badge: offers.length, icon: Download },
                  {
                    id: 'submissions',
                    label: 'Claims',
                    badge: stats.pendingSubs,
                    icon: ClipboardList,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = mainTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMainTab(tab.id)}
                    className={`min-h-[44px] px-3 rounded-2xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-[#00897B] border-[#00897B] text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                    {tab.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-black/25 text-[10px] font-mono">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs font-semibold text-rose-400 break-all">
                {error}
              </div>
            )}

            {mainTab === 'payouts' && (
              <>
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

                {loading ? (
                  <div className="rounded-3xl bg-slate-900 border border-slate-800 p-10 flex flex-col items-center gap-2">
                    <Loader2 className="w-6 h-6 text-teal-400 animate-spin" />
                    <p className="text-xs text-slate-400">Loading withdrawal queue...</p>
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="rounded-3xl bg-slate-900 border border-slate-800 p-10 text-center space-y-1">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                    <p className="text-sm font-extrabold">
                      No {filter.toLowerCase()} payout requests
                    </p>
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
                                {req.userName} •{' '}
                                <span className="text-slate-400 font-normal">{req.userEmail}</span>
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                {formatDateTime(req.createdAt)} • ID:{' '}
                                <span className="font-mono">{req.id}</span>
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

                          {req.status === 'Pending' ? (
                            <div className="space-y-2.5 pt-1">
                              <input
                                type="text"
                                value={notesById[req.id] || ''}
                                onChange={(e) =>
                                  setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                                }
                                placeholder="Optional admin note / UTR reference"
                                maxLength={300}
                                className="w-full min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 outline-none focus:border-teal-500"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleProcessWithdrawal(req, 'Approved')}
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
                                  onClick={() => void handleProcessWithdrawal(req, 'Rejected')}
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

            {mainTab === 'offers' && (
              <div className="space-y-4">
                <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-teal-950 border border-teal-500/30 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h2 className="text-sm font-extrabold flex items-center gap-1.5 text-teal-200">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span>1-Click Real Partner Starter Catalog (60% Admin / 40% User)</span>
                      </h2>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Loads {PARTNER_OFFERS_CATALOG.length} verified India-friendly networks (Cuelinks, vCommission, Adsplay, ayeT-Studios, Torox, TimeWall, BitLabs, CPX Research). Replace each link with your own <code className="text-teal-300">subid={'{uid}'}</code> tracking URL to collect 60% commissions.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={seedingOffers}
                      onClick={() => void handleSeedStarterOffers()}
                      className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {seedingOffers ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>Load Starter Offers</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {PARTNER_OFFERS_CATALOG.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handlePrefillTemplate(entry)}
                        className="px-2.5 py-1 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                      >
                        + {entry.networkName}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => void handleCreateOffer(e)}
                  className="rounded-3xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                >
                  <h2 className="text-sm font-extrabold flex items-center gap-2">
                    <Plus className="w-4 h-4 text-teal-400" />
                    <span>Add Install &amp; Earn App / Mini Task (60% Admin / 40% User)</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Enter your real advertiser/CPA campaign link (supports <code className="text-teal-300">{'{uid}'}</code>). The 60% share stays in your advertiser/Adsterra account, and users only see their exact 40% reward.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={offerTitle}
                      onChange={(e) => setOfferTitle(e.target.value)}
                      required
                      maxLength={120}
                      placeholder="Offer / App Title (e.g. Partner App Install)"
                      className="min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:border-teal-500"
                    />
                    <select
                      value={offerCategory}
                      onChange={(e) => setOfferCategory(e.target.value as OfferCategory)}
                      className="min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:border-teal-500"
                    >
                      <option value="install">Install &amp; Earn (App Install)</option>
                      <option value="micro_task">Mini Task (Micro-Task)</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    value={offerDesc}
                    onChange={(e) => setOfferDesc(e.target.value)}
                    required
                    maxLength={500}
                    placeholder="Short description shown to users"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:border-teal-500"
                  />

                  <input
                    type="text"
                    value={offerSteps}
                    onChange={(e) => setOfferSteps(e.target.value)}
                    required
                    maxLength={500}
                    placeholder="Steps (e.g. 1. Install app 2. Open & register)"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:border-teal-500"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      value={offerUrl}
                      onChange={(e) => setOfferUrl(e.target.value)}
                      required
                      maxLength={500}
                      placeholder="Tracking URL (https://.../?subid={uid})"
                      className="min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:border-teal-500"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      step="1"
                      value={offerPayoutInr}
                      onChange={(e) => setOfferPayoutInr(e.target.value)}
                      required
                      placeholder="Company Payout (INR ₹)"
                      className="min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-white outline-none focus:border-teal-500"
                    />
                  </div>

                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Company Pays</p>
                      <p className="text-sm font-black font-mono text-white">
                        {formatInr(previewSplit.advertiserPayoutInr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-teal-400 font-bold uppercase">Admin (60%)</p>
                      <p className="text-sm font-black font-mono text-teal-300">
                        {formatInr(previewSplit.adminProfitInr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-amber-400 font-bold uppercase">User Gets (40%)</p>
                      <p className="text-sm font-black font-mono text-amber-300">
                        {formatInr(previewSplit.userRewardInr)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingOffer}
                    className="w-full min-h-[44px] rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {creatingOffer ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>Publish Live Offer</span>
                  </button>
                </form>

                <div className="space-y-2.5">
                  {offers.length === 0 ? (
                    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 text-center text-xs text-slate-400">
                      No offers published yet. Add your first real Install &amp; Earn or Mini Task campaign above.
                    </div>
                  ) : (
                    offers.map((o) => {
                      const isEditingUrl = editingUrlOfferId === o.id;
                      return (
                        <div
                          key={o.id}
                          className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2.5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-extrabold">{o.title}</span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-bold uppercase text-teal-300">
                                  {o.category === 'install' ? 'Install App' : 'Mini Task'}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    o.active
                                      ? 'bg-emerald-500/15 text-emerald-400'
                                      : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {o.active ? 'Active' : 'Paused'}
                                </span>
                              </div>
                              <p className="text-[11px] font-mono text-slate-300">
                                Payout {formatInr(o.advertiserPayoutInr)} → Admin 60%:{' '}
                                <span className="text-teal-300">{formatInr(o.adminProfitInr)}</span> · User 40%:{' '}
                                <span className="text-amber-300">{formatInr(o.userRewardInr)}</span>
                              </p>
                              <p className="text-[10px] font-mono text-slate-500 truncate max-w-md">
                                Link: {o.trackingUrl}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingUrl) {
                                    setEditingUrlOfferId(null);
                                  } else {
                                    setEditingUrlOfferId(o.id);
                                    setEditingUrlValue(o.trackingUrl);
                                  }
                                }}
                                className="min-h-[36px] px-3 rounded-xl bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/30 text-teal-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{isEditingUrl ? 'Cancel' : 'Edit Link'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void adminToggleOfferActive(authUser, o.id, !o.active)
                                }
                                className="min-h-[36px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>{o.active ? 'Pause' : 'Activate'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void adminDeleteOffer(authUser, o.id)}
                                aria-label="Delete offer"
                                className="min-h-[36px] px-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isEditingUrl && (
                            <div className="flex items-center gap-2 pt-1">
                              <input
                                type="url"
                                value={editingUrlValue}
                                onChange={(e) => setEditingUrlValue(e.target.value)}
                                placeholder="https://your-affiliate-link.com/?subid={uid}"
                                className="flex-1 min-h-[38px] px-3 rounded-xl bg-slate-950 border border-teal-500/40 text-xs text-white font-mono outline-none"
                              />
                              <button
                                type="button"
                                disabled={savingUrl}
                                onClick={() => void handleSaveOfferUrl(o.id)}
                                className="min-h-[38px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer shrink-0"
                              >
                                {savingUrl ? 'Saving...' : 'Save URL'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {mainTab === 'submissions' && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 overflow-x-auto dk-no-scrollbar">
                  {(['Pending', 'Approved', 'Rejected', 'All'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setSubFilter(tab)}
                      className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold border cursor-pointer shrink-0 ${
                        subFilter === tab
                          ? 'bg-[#00897B] border-[#00897B] text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {filteredSubs.length === 0 ? (
                  <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                    No {subFilter.toLowerCase()} offer claims.
                  </div>
                ) : (
                  filteredSubs.map((sub) => {
                    const busy = processingId === sub.id;
                    return (
                      <article
                        key={sub.id}
                        className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold">{sub.offerTitle}</p>
                            <p className="text-[11px] text-slate-300">
                              {sub.userName} • <span className="text-slate-400">{sub.userEmail}</span>
                            </p>
                            <p className="text-[11px] font-mono text-slate-300 mt-1">
                              Company {formatInr(sub.advertiserPayoutInr)} → User 40%:{' '}
                              <span className="text-amber-300">{formatInr(sub.userRewardInr)}</span> · Admin 60%:{' '}
                              <span className="text-teal-300">{formatInr(sub.adminProfitInr)}</span>
                            </p>
                            {sub.proofNote && (
                              <p className="text-[11px] text-sky-300 mt-1">Proof: {sub.proofNote}</p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                              sub.status === 'Approved'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : sub.status === 'Rejected'
                                ? 'bg-rose-500/15 text-rose-400'
                                : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>

                        {sub.status === 'Pending' && (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={notesById[sub.id] || ''}
                              onChange={(e) =>
                                setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                              }
                              placeholder="Optional note (e.g. Verified in CPA dashboard)"
                              maxLength={300}
                              className="w-full min-h-[38px] px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none focus:border-teal-500"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleProcessSubmission(sub, 'Approved')}
                                className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                              >
                                Approve &amp; Credit {formatInr(sub.userRewardInr)}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleProcessSubmission(sub, 'Rejected')}
                                className="min-h-[40px] px-4 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-extrabold cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
