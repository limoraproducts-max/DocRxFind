import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Banknote,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Webhook,
  XCircle,
} from 'lucide-react';
import {
  CPA_CONFIG,
  DEFAULT_OFFERWALL_TEMPLATES,
  PayoutStatus,
  TASK_CATEGORIES,
  TaskCategory,
  TaskIconKey,
  calculateRevenueSplit,
  formatInr,
  formatInrFixed,
  isAdminEmail,
} from '../../config/cpaConfig';
import { auth } from '../../lib/firebase';
import {
  AdminTaskMargin,
  CpaConversion,
  CpaTask,
  CpaWallet,
  CpaWithdrawal,
  OfferwallProvider,
  RevenueSettings,
  adminCommitConversion,
  adminCreateTask,
  adminDeleteTask,
  adminProcessCpaWithdrawal,
  adminSaveRevenueSettings,
  adminSeedDefaultCatalog,
  adminUpsertOfferwall,
  formatCpaPaymentDetailsForCopy,
  subscribeAdminTaskMargins,
  subscribeAllConversionsAdmin,
  subscribeAllWalletsAdmin,
  subscribeAllWithdrawalsCpaAdmin,
  subscribeCpaTasks,
  subscribeOfferwalls,
  subscribeRevenueSettings,
} from '../../services/cpaService';
import { rewardsSignOut } from '../../services/rewardsService';
import { CpaAuthScreen } from './CpaAuthScreen';

interface CpaAdminDashboardProps {
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

type AdminTab = 'analytics' | 'catalog' | 'postback' | 'payouts';

interface ServerPostbackEvent {
  txId: string;
  uid: string;
  offerName: string;
  network: string;
  category: string;
  grossPayoutInr: number;
  adminProfitInr: number;
  userEarnedInr: number;
  source: 'postback' | 'simulator';
  synced: boolean;
  receivedAt: string;
}

export function CpaAdminDashboard({ onBack, onShowToast }: CpaAdminDashboardProps) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');

  const [settings, setSettings] = useState<RevenueSettings>({
    adminCommission: CPA_CONFIG.DEFAULT_ADMIN_COMMISSION,
    userShare: CPA_CONFIG.DEFAULT_USER_SHARE,
    minWithdrawalInr: CPA_CONFIG.MIN_WITHDRAWAL_INR,
    currencySymbol: '₹',
    updatedAt: null,
  });
  const [offerwalls, setOfferwalls] = useState<OfferwallProvider[]>([]);
  const [tasks, setTasks] = useState<CpaTask[]>([]);
  const [margins, setMargins] = useState<Record<string, AdminTaskMargin>>({});
  const [conversions, setConversions] = useState<CpaConversion[]>([]);
  const [withdrawals, setWithdrawals] = useState<CpaWithdrawal[]>([]);
  const [wallets, setWallets] = useState<CpaWallet[]>([]);

  // Settings editor
  const [adminPctInput, setAdminPctInput] = useState('60');
  const [minWInput, setMinWInput] = useState('100');
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Offerwall editor map
  const [wallUrls, setWallUrls] = useState<Record<string, string>>({});
  const [savingWallId, setSavingWallId] = useState<string | null>(null);

  // New Task form (Admin enters ONLY Actual Company Payout ₹)
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCat, setTaskCat] = useState<TaskCategory>('app_installs');
  const [taskIcon, setTaskIcon] = useState<TaskIconKey>('smartphone');
  const [taskStep1, setTaskStep1] = useState('');
  const [taskStep2, setTaskStep2] = useState('');
  const [taskNetwork, setTaskNetwork] = useState('Direct CPA');
  const [taskTime, setTaskTime] = useState('2 min');
  const [taskUrl, setTaskUrl] = useState('');
  const [taskPayout, setTaskPayout] = useState('100');
  const [creatingTask, setCreatingTask] = useState(false);

  // Postback Simulator & Queue
  const [simUid, setSimUid] = useState('');
  const [simOffer, setSimOffer] = useState('FinSaver App Install');
  const [simNetwork, setSimNetwork] = useState('CPALead');
  const [simPayout, setSimPayout] = useState('100');
  const [simRunning, setSimRunning] = useState(false);
  const [pendingEvents, setPendingEvents] = useState<ServerPostbackEvent[]>([]);
  const [syncingTxId, setSyncingTxId] = useState<string | null>(null);

  // Payout queue
  const [payoutFilter, setPayoutFilter] = useState<'all' | PayoutStatus>('pending');
  const [payoutNotes, setPayoutNotes] = useState<Record<string, string>>({});
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
      if (u && !simUid) setSimUid(u.uid);
    });
    return unsub;
  }, [simUid]);

  const isAuthorizedAdmin = Boolean(
    authUser?.emailVerified && isAdminEmail(authUser.email)
  );

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) return;
    const u1 = subscribeRevenueSettings((s) => {
      setSettings(s);
      setAdminPctInput(String(Math.round(s.adminCommission * 100)));
      setMinWInput(String(s.minWithdrawalInr));
    });
    const u2 = subscribeOfferwalls((list) => {
      setOfferwalls(list);
      const nextMap: Record<string, string> = {};
      for (const w of list) nextMap[w.id] = w.iframeUrlTemplate;
      setWallUrls((prev) => ({ ...nextMap, ...prev }));
    });
    const u3 = subscribeCpaTasks(setTasks);
    const u4 = subscribeAdminTaskMargins(setMargins);
    const u5 = subscribeAllConversionsAdmin(setConversions);
    const u6 = subscribeAllWithdrawalsCpaAdmin(setWithdrawals);
    const u7 = subscribeAllWalletsAdmin(setWallets);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
    };
  }, [authReady, isAuthorizedAdmin]);

  const fetchPendingPostbacks = async () => {
    try {
      const res = await fetch('/api/postback/events');
      const data = (await res.json()) as { ok: boolean; events?: ServerPostbackEvent[] };
      if (data.ok && data.events) {
        setPendingEvents(data.events);
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    if (isAuthorizedAdmin && activeTab === 'postback') {
      void fetchPendingPostbacks();
    }
  }, [isAuthorizedAdmin, activeTab]);

  // Live Profit Analytics Aggregation
  const analytics = useMemo(() => {
    let grossRevenue = 0;
    let adminProfit = 0;
    let userLiabilityEarned = 0;
    for (const c of conversions) {
      grossRevenue += c.grossPayoutInr || 0;
      adminProfit += c.adminProfitInr || 0;
      userLiabilityEarned += c.userEarnedInr || 0;
    }
    let totalPaidOut = 0;
    let pendingPayoutCount = 0;
    let pendingPayoutInr = 0;
    for (const w of withdrawals) {
      if (w.status === 'paid') totalPaidOut += w.amountInr || 0;
      if (w.status === 'pending') {
        pendingPayoutCount++;
        pendingPayoutInr += w.amountInr || 0;
      }
    }
    return {
      grossRevenue,
      adminProfit,
      userLiabilityEarned,
      totalPaidOut,
      pendingPayoutCount,
      pendingPayoutInr,
      totalUsers: wallets.length,
    };
  }, [conversions, withdrawals, wallets]);

  const taskPreviewSplit = useMemo(
    () =>
      calculateRevenueSplit(
        Number(taskPayout) || 0,
        settings.adminCommission,
        settings.userShare
      ),
    [taskPayout, settings.adminCommission, settings.userShare]
  );

  const simPreviewSplit = useMemo(
    () =>
      calculateRevenueSplit(
        Number(simPayout) || 0,
        settings.adminCommission,
        settings.userShare
      ),
    [simPayout, settings.adminCommission, settings.userShare]
  );

  const filteredWithdrawals = useMemo(() => {
    if (payoutFilter === 'all') return withdrawals;
    return withdrawals.filter((w) => w.status === payoutFilter);
  }, [withdrawals, payoutFilter]);

  const displayOfferwalls = useMemo(() => {
    if (offerwalls.length > 0) return offerwalls;
    return DEFAULT_OFFERWALL_TEMPLATES.map((t) => ({
      ...t,
      createdAt: null,
      updatedAt: null,
    })) as OfferwallProvider[];
  }, [offerwalls]);

  const postbackTemplateUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
    return `${origin}/api/postback?uid={subid}&payout={payout}&offer_name={offer_name}&tx_id={transaction_id}&network=CPALead&secret=YOUR_SECRET`;
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#F4F7FB] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-[#0F2A56] animate-spin" />
      </div>
    );
  }

  if (!authUser) return <CpaAuthScreen />;

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-dvh bg-[#F4F7FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-3 shadow-sm">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-lg font-extrabold text-[#0F2A56]">Admin Access Required</h2>
          <p className="text-xs text-slate-500">
            Signed in as <span className="font-mono">{authUser.email}</span>. Strictly restricted to the platform administrator.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-4 rounded-xl bg-[#0F2A56] text-white text-xs font-bold cursor-pointer"
            >
              Return to App
            </button>
            <button
              type="button"
              onClick={() => void rewardsSignOut()}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const pct = Number(adminPctInput) / 100;
      await adminSaveRevenueSettings(authUser, pct, Number(minWInput));
      onShowToast('Global revenue split settings updated!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await adminSeedDefaultCatalog(authUser, settings);
      onShowToast('Seeded 4 Offerwalls (CPALead, TimeWall, AdGate, AyetStudios) + 4 Starter Tasks!');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to seed catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveOfferwall = async (wall: OfferwallProvider) => {
    setSavingWallId(wall.id);
    try {
      await adminUpsertOfferwall(authUser, {
        ...wall,
        iframeUrlTemplate: wallUrls[wall.id] ?? wall.iframeUrlTemplate,
      });
      onShowToast(`${wall.name} offerwall URL saved!`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to save offerwall.');
    } finally {
      setSavingWallId(null);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingTask(true);
    try {
      await adminCreateTask(
        authUser,
        {
          title: taskTitle,
          category: taskCat,
          iconKey: taskIcon,
          stepOne: taskStep1,
          stepTwo: taskStep2,
          trackingUrlTemplate: taskUrl,
          network: taskNetwork,
          estimatedTime: taskTime,
          advertiserPayoutInr: Number(taskPayout),
          featured: true,
        },
        settings
      );
      setTaskTitle('');
      setTaskStep1('');
      setTaskStep2('');
      setTaskUrl('');
      setTaskPayout('100');
      onShowToast(
        `Task published! Users see ${formatInr(taskPreviewSplit.userEarnedInr)} (40%), you keep ${formatInr(taskPreviewSplit.adminProfitInr)} (60%).`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to create task.');
    } finally {
      setCreatingTask(false);
    }
  };

  const handleRunSimulator = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimRunning(true);
    try {
      // 1. Hit the real Express `/api/postback` webhook endpoint
      const res = await fetch('/api/postback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: simUid.trim(),
          payout: Number(simPayout),
          offer_name: simOffer.trim(),
          network: simNetwork.trim(),
          category: 'app_installs',
          source: 'simulator',
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        event?: ServerPostbackEvent;
      };
      if (!data.ok || !data.event) {
        throw new Error(data.error || 'Postback webhook rejected payload.');
      }

      // 2. Commit conversion atomically to Firestore (`cpa_wallets`, `cpa_conversions`, `user_earnings`)
      const result = await adminCommitConversion(authUser, data.event, settings);
      await fetch('/api/postback/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txId: data.event.txId }),
      });
      void fetchPendingPostbacks();
      onShowToast(
        `Postback credited! User +${formatInrFixed(result.userEarnedInr)} (40%) | Your Profit +${formatInrFixed(result.adminProfitInr)} (60%).`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setSimRunning(false);
    }
  };

  const handleSyncServerEvent = async (ev: ServerPostbackEvent) => {
    setSyncingTxId(ev.txId);
    try {
      await adminCommitConversion(authUser, ev, settings);
      await fetch('/api/postback/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txId: ev.txId }),
      });
      void fetchPendingPostbacks();
      onShowToast(`Synced ${ev.txId} to Firestore!`);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingTxId(null);
    }
  };

  const handleProcessPayout = async (req: CpaWithdrawal, decision: 'paid' | 'rejected') => {
    setProcessingReqId(req.id);
    try {
      await adminProcessCpaWithdrawal(authUser, req, decision, payoutNotes[req.id] || '');
      onShowToast(
        decision === 'paid'
          ? `Marked ₹${req.amountInr} as Paid!`
          : `Rejected & refunded ₹${req.amountInr} back to user wallet.`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to process payout.');
    } finally {
      setProcessingReqId(null);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F7FB] text-slate-900 pb-12">
      {/* Header */}
      <header
        className="sticky top-0 z-30 bg-[#0F2A56] text-white shadow-md"
        style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top))' }}
      >
        <div className="max-w-5xl mx-auto px-4 pb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Back to App"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-black flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Admin Control Panel</span>
              </h1>
              <p className="text-[11px] text-blue-200 truncate">
                60% Net Profit Engine • {analytics.totalUsers} Active Wallet(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedCatalog()}
            className="min-h-[36px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0F2A56] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Seed Defaults</span>
          </button>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="max-w-5xl mx-auto px-4 flex gap-1.5 overflow-x-auto pb-2.5">
          {(
            [
              { id: 'analytics', label: 'Profit Analytics', icon: BarChart3 },
              { id: 'catalog', label: 'Offerwalls & Tasks', icon: Layers },
              { id: 'postback', label: 'Postback / Webhook', icon: Webhook },
              {
                id: 'payouts',
                label: `Payouts (${analytics.pendingPayoutCount})`,
                icon: Banknote,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  active
                    ? 'bg-white text-[#0F2A56] shadow-xs'
                    : 'bg-white/10 text-blue-100 hover:bg-white/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {/* TAB 1: PROFIT ANALYTICS */}
        {activeTab === 'analytics' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
                <p className="text-[11px] font-bold uppercase text-slate-500">Gross Revenue</p>
                <p className="text-2xl font-black font-mono text-[#0F2A56] mt-1">
                  {formatInrFixed(analytics.grossRevenue)}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">100% Advertiser Payout</p>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-[#059669] to-emerald-700 text-white p-4 shadow-md">
                <p className="text-[11px] font-bold uppercase text-emerald-100">
                  Admin Net Profit ({Math.round(settings.adminCommission * 100)}%)
                </p>
                <p className="text-2xl font-black font-mono mt-1">
                  {formatInrFixed(analytics.adminProfit)}
                </p>
                <p className="text-[10px] text-emerald-100 mt-0.5">Retained strictly for you</p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
                <p className="text-[11px] font-bold uppercase text-slate-500">
                  User Liability ({Math.round(settings.userShare * 100)}%)
                </p>
                <p className="text-2xl font-black font-mono text-blue-800 mt-1">
                  {formatInrFixed(analytics.userLiabilityEarned)}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">Credited to user wallets</p>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
                <p className="text-[11px] font-bold uppercase text-slate-500">Total Paid Out</p>
                <p className="text-2xl font-black font-mono text-slate-900 mt-1">
                  {formatInrFixed(analytics.totalPaidOut)}
                </p>
                <p className="text-[10px] text-amber-600 font-bold mt-0.5">
                  Pending: {formatInr(analytics.pendingPayoutInr)}
                </p>
              </div>
            </div>

            {/* Global Revenue Settings (`settings/revenue`) */}
            <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F2A56]">
                  Global Revenue Split Engine (`settings/revenue`)
                </h2>
                <p className="text-xs text-slate-500">
                  Default is strict <strong>60% Admin Profit / 40% User Share</strong> with ₹100 minimum payout.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Admin Commission (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={95}
                    value={adminPctInput}
                    onChange={(e) => setAdminPctInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Min Withdrawal (₹)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    value={minWInput}
                    onChange={(e) => setMinWInput(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleSaveSettings()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0F2A56] hover:bg-[#1E3A8A] text-white text-xs font-extrabold cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Split (User gets {100 - (Number(adminPctInput) || 60)}%)</span>
                </button>
              </div>
            </section>

            {/* Recent Conversions Profit Ledger */}
            <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#0F2A56]">
                  Live Conversion Profit Ledger
                </h2>
                <span className="text-[11px] font-bold text-slate-400">
                  {conversions.length} conversion(s)
                </span>
              </div>
              {conversions.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  No conversions logged yet. Use <strong>Postback / Webhook → Test Postback</strong> to simulate a real automated split.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Offer</th>
                        <th className="px-4 py-2.5">Gross (100%)</th>
                        <th className="px-4 py-2.5">Admin Profit (60%)</th>
                        <th className="px-4 py-2.5">User (40%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {conversions.slice(0, 30).map((c) => (
                        <tr key={c.id}>
                          <td className="px-4 py-3 font-sans">
                            <p className="font-bold text-[#0F2A56]">{c.offerName}</p>
                            <p className="text-[10px] text-slate-400">
                              {c.network} • {c.uid.slice(0, 10)}…
                            </p>
                          </td>
                          <td className="px-4 py-3 font-bold">{formatInrFixed(c.grossPayoutInr)}</td>
                          <td className="px-4 py-3 font-black text-emerald-700">
                            +{formatInrFixed(c.adminProfitInr)}
                          </td>
                          <td className="px-4 py-3 text-blue-800">
                            {formatInrFixed(c.userEarnedInr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: OFFERWALLS & TASKS MANAGER */}
        {activeTab === 'catalog' && (
          <div className="space-y-5">
            {/* Offerwall Iframe URL Manager */}
            <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F2A56]">
                  Offerwall Iframe Manager (Zero Manual Work)
                </h2>
                <p className="text-xs text-slate-500">
                  Paste each network&apos;s iframe URL containing{' '}
                  <code className="px-1 rounded bg-slate-100 font-mono text-[11px]">{'{uid}'}</code> or{' '}
                  <code className="px-1 rounded bg-slate-100 font-mono text-[11px]">{'{subid}'}</code>.
                </p>
              </div>
              <div className="space-y-3">
                {displayOfferwalls.map((wall) => (
                  <div
                    key={wall.id}
                    className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0F2A56]">{wall.name}</p>
                        <p className="text-[11px] text-slate-500">{wall.tagline}</p>
                      </div>
                      <button
                        type="button"
                        disabled={savingWallId === wall.id}
                        onClick={() => void handleSaveOfferwall(wall)}
                        className="min-h-[34px] px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        {savingWallId === wall.id ? 'Saving…' : 'Save URL'}
                      </button>
                    </div>
                    <input
                      type="url"
                      value={wallUrls[wall.id] ?? wall.iframeUrlTemplate}
                      onChange={(e) =>
                        setWallUrls((prev) => ({ ...prev, [wall.id]: e.target.value }))
                      }
                      placeholder={`https://offers.example.com/${wall.id}?subid={uid}`}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-mono outline-none focus:border-[#059669]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Add New Micro-Task (Auto 60/40 Split) */}
            <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F2A56]">
                  Add New App Install / Video / Survey / Signup Task
                </h2>
                <p className="text-xs text-slate-500">
                  Enter the <strong>Actual Company Payout (₹)</strong> — users automatically see ONLY their 40% reward.
                </p>
              </div>

              <form onSubmit={(e) => void handleCreateTask(e)} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Task Title (e.g. Install FinSaver App)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  />
                  <select
                    value={taskCat}
                    onChange={(e) => setTaskCat(e.target.value as TaskCategory)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold"
                  >
                    {TASK_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={taskStep1}
                    onChange={(e) => setTaskStep1(e.target.value)}
                    placeholder="Step 1 (e.g. Install app from Play Store)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={taskStep2}
                    onChange={(e) => setTaskStep2(e.target.value)}
                    placeholder="Step 2 (e.g. Open & use for 30 seconds)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={taskNetwork}
                    onChange={(e) => setTaskNetwork(e.target.value)}
                    placeholder="Network (e.g. CPALead)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    value={taskTime}
                    onChange={(e) => setTaskTime(e.target.value)}
                    placeholder="Est. Time (e.g. 2 min)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                  <select
                    value={taskIcon}
                    onChange={(e) => setTaskIcon(e.target.value as TaskIconKey)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                  >
                    <option value="smartphone">Phone Icon</option>
                    <option value="play">Video Icon</option>
                    <option value="clipboard">Survey Icon</option>
                    <option value="userplus">Signup Icon</option>
                    <option value="zap">Instant Icon</option>
                    <option value="gift">Gift Icon</option>
                  </select>
                </div>

                <input
                  type="url"
                  value={taskUrl}
                  onChange={(e) => setTaskUrl(e.target.value)}
                  placeholder="Affiliate Tracking URL (https://...&subid={uid})"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
                />

                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold text-emerald-900 mb-1">
                      Actual Company Payout (INR ₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      required
                      value={taskPayout}
                      onChange={(e) => setTaskPayout(e.target.value)}
                      className="w-36 min-h-[42px] px-3 rounded-xl bg-white border border-emerald-300 font-mono font-black text-base text-[#0F2A56]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-right">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-emerald-700">
                        Your Net Profit (60%)
                      </p>
                      <p className="text-lg font-black font-mono text-emerald-800">
                        {formatInrFixed(taskPreviewSplit.adminProfitInr)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-blue-700">
                        User Sees (40%)
                      </p>
                      <p className="text-lg font-black font-mono text-[#0F2A56]">
                        {formatInrFixed(taskPreviewSplit.userEarnedInr)}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingTask}
                  className="w-full min-h-[46px] rounded-2xl bg-[#0F2A56] hover:bg-[#1E3A8A] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {creatingTask ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Publish Task (User sees Earn {formatInr(taskPreviewSplit.userEarnedInr)})</span>
                </button>
              </form>
            </section>

            {/* Published Tasks List with Margin Breakdown */}
            <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0F2A56]">
                  Published Tasks ({tasks.length})
                </h3>
              </div>
              <ul className="divide-y divide-slate-100">
                {tasks.map((t) => {
                  const m = margins[t.id];
                  return (
                    <li key={t.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#0F2A56] truncate">{t.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {t.network} • User:{' '}
                          <span className="font-mono font-bold text-blue-800">
                            {formatInr(t.userRewardInr)}
                          </span>
                          {m && (
                            <>
                              {' '}• Gross:{' '}
                              <span className="font-mono">{formatInr(m.advertiserPayoutInr)}</span>
                              {' '}• Your Profit:{' '}
                              <span className="font-mono font-bold text-emerald-700">
                                {formatInr(m.adminProfitInr)}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void adminDeleteTask(authUser, t.id)}
                        className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label={`Delete ${t.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}

        {/* TAB 3: POSTBACK / WEBHOOK HANDLER & SIMULATOR */}
        {activeTab === 'postback' && (
          <div className="space-y-5">
            <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-3 shadow-xs">
              <h2 className="text-sm font-extrabold text-[#0F2A56]">
                Your S2S Postback / Webhook URL
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Paste this URL into your CPALead, TimeWall, AdGate Media, or AyetStudios dashboard. Set{' '}
                <code className="px-1 rounded bg-slate-100 font-mono">POSTBACK_SECRET</code> in your server environment to protect against spoofed callbacks.
              </p>
              <div className="rounded-xl bg-slate-900 text-emerald-300 p-3.5 text-[11px] font-mono break-all">
                {postbackTemplateUrl}
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(postbackTemplateUrl);
                  onShowToast('Postback URL copied!');
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F2A56] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Postback URL
              </button>
            </section>

            {/* Test Postback Simulator */}
            <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F2A56]">
                  Test Postback Simulator (Live Split Engine)
                </h2>
                <p className="text-xs text-slate-500">
                  Sends a real request to <code className="font-mono">/api/postback</code>, splits 60/40 automatically, credits the user wallet in Firestore, and records your profit ledger.
                </p>
              </div>
              <form onSubmit={(e) => void handleRunSimulator(e)} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Target User Firebase UID
                    </label>
                    <input
                      type="text"
                      required
                      value={simUid}
                      onChange={(e) => setSimUid(e.target.value)}
                      placeholder="User UID"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Gross Advertiser Payout (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      required
                      value={simPayout}
                      onChange={(e) => setSimPayout(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={simOffer}
                    onChange={(e) => setSimOffer(e.target.value)}
                    placeholder="Offer Name"
                    className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={simNetwork}
                    onChange={(e) => setSimNetwork(e.target.value)}
                    placeholder="Network (e.g. CPALead)"
                    className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-700">
                    Admin Profit (60%): {formatInrFixed(simPreviewSplit.adminProfitInr)}
                  </span>
                  <span className="text-[#0F2A56]">
                    User Wallet (40%): {formatInrFixed(simPreviewSplit.userEarnedInr)}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={simRunning}
                  className="w-full min-h-[46px] rounded-2xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {simRunning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Webhook className="w-4 h-4" />
                  )}
                  <span>Fire Test Postback &amp; Credit Split</span>
                </button>
              </form>
            </section>

            {/* Incoming External S2S Queue */}
            <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0F2A56]">
                  External Postback Queue
                </h3>
                <button
                  type="button"
                  onClick={() => void fetchPendingPostbacks()}
                  className="text-xs font-bold text-[#0F2A56] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
              {pendingEvents.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  No external postback callbacks received yet in this server session.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {pendingEvents.map((ev) => (
                    <li
                      key={ev.txId}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#0F2A56] truncate">
                          {ev.offerName} ({ev.network})
                        </p>
                        <p className="text-[11px] font-mono text-slate-500 truncate">
                          Gross ₹{ev.grossPayoutInr} → Profit ₹{ev.adminProfitInr} | User ₹
                          {ev.userEarnedInr}
                        </p>
                      </div>
                      {ev.synced ? (
                        <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                          Synced ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={syncingTxId === ev.txId}
                          onClick={() => void handleSyncServerEvent(ev)}
                          className="min-h-[34px] px-3 rounded-lg bg-[#0F2A56] text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          {syncingTxId === ev.txId ? 'Syncing…' : 'Commit'}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: PAYOUT APPROVAL QUEUE */}
        {activeTab === 'payouts' && (
          <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto">
              {(['pending', 'paid', 'rejected', 'all'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setPayoutFilter(status)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold border uppercase cursor-pointer shrink-0 ${
                    payoutFilter === status
                      ? 'bg-[#0F2A56] border-[#0F2A56] text-white'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {filteredWithdrawals.length === 0 ? (
              <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center space-y-1.5">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="text-sm font-extrabold text-[#0F2A56]">
                  No {payoutFilter} payout requests
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredWithdrawals.map((req) => {
                  const busy = processingReqId === req.id;
                  const copied = copiedId === req.id;
                  return (
                    <article
                      key={req.id}
                      className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-lg font-black font-mono text-[#0F2A56]">
                            {formatInrFixed(req.amountInr)}
                            <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-[10px] font-sans font-extrabold uppercase text-slate-600">
                              {req.method}
                            </span>
                          </p>
                          <p className="text-xs font-bold text-slate-700">
                            {req.userName} • <span className="text-slate-500">{req.userEmail}</span>
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                            req.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : req.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-start justify-between gap-3">
                        <p className="text-xs font-mono text-[#0F2A56] break-all">
                          {req.paymentSummary}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(formatCpaPaymentDetailsForCopy(req));
                            setCopiedId(req.id);
                            onShowToast('Payment details copied!');
                            window.setTimeout(() => setCopiedId(null), 2000);
                          }}
                          className="min-h-[32px] px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      </div>

                      {req.status === 'pending' && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={payoutNotes[req.id] || ''}
                            onChange={(e) =>
                              setPayoutNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Optional UTR / Reference note"
                            className="w-full min-h-[38px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleProcessPayout(req, 'paid')}
                              className="flex-1 min-h-[42px] rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Mark as Paid
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleProcessPayout(req, 'rejected')}
                              className="min-h-[42px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" /> Reject (Refund)
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
