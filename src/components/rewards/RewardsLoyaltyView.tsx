import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  Eye,
  Flame,
  History,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sun,
  Users,
  Wallet,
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
  OfferSubmission,
  OfferTask,
  RewardProfile,
  TaskKind,
  WithdrawalRequest,
  checkHasClaimedReferral,
  claimReferralAttribution,
  completeLoyaltyTask,
  ensureRewardProfile,
  getPendingReferralCode,
  rewardsSignOut,
  savePendingReferralCode,
  subscribeActiveOffers,
  subscribeRewardProfile,
  subscribeUserSubmissions,
  subscribeUserWithdrawals,
} from '../../services/rewardsService';
import { checkVpnStatus, type VpnCheckResult } from '../../services/vpnDetector';
import { MiniTaskHub } from './MiniTaskHub';
import { PaymentMethodLogo } from './PaymentMethodLogo';
import { ReferralCard } from './ReferralCard';
import { RewardsAuthCard } from './RewardsAuthCard';
import { WithdrawalModal } from './WithdrawalModal';
import { WithdrawalSection } from './WithdrawalSection';

interface RewardsLoyaltyViewProps {
  onBack: () => void;
  onOpenAdmin: () => void;
  onOpenPrivacy?: () => void;
  onShowToast: (msg: string) => void;
}

const THEME_STORAGE_KEY = 'docrxfind_rewards_dark_mode';

function StatusBadge({ status }: { status: WithdrawalStatus }) {
  if (status === 'Approved') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-500">
        <CheckCircle2 className="w-3 h-3" />
        Approved
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-500">
        <XCircle className="w-3 h-3" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-500">
      <Clock className="w-3 h-3" />
      Pending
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

export function RewardsLoyaltyView({
  onBack,
  onOpenAdmin,
  onOpenPrivacy,
  onShowToast,
}: RewardsLoyaltyViewProps) {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authRevision, setAuthRevision] = useState(0);
  const [profile, setProfile] = useState<RewardProfile | null>(null);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [offers, setOffers] = useState<OfferTask[]>([]);
  const [submissions, setSubmissions] = useState<OfferSubmission[]>([]);
  const [listenerError, setListenerError] = useState<string | null>(null);

  const [hasClaimedReferral, setHasClaimedReferral] = useState(true);
  const [vpnResult, setVpnResult] = useState<VpnCheckResult | null>(null);
  const [checkingVpn, setCheckingVpn] = useState(false);

  const [cooldownLeft, setCooldownLeft] = useState<number>(0);
  const [submittingTask, setSubmittingTask] = useState<TaskKind | null>(null);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Capture ?ref= invite code from URL on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refCode = params.get('ref');
      if (refCode) {
        savePendingReferralCode(refCode);
      }
    } catch {
      // ignore
    }
  }, []);

  const runVpnCheck = async (force = false) => {
    setCheckingVpn(true);
    try {
      const res = await checkVpnStatus(force);
      setVpnResult(res);
      if (force) {
        onShowToast(
          res.vpnDetected
            ? 'VPN / Proxy still detected. Please disable it to earn or withdraw.'
            : 'Connection verified! No VPN / Proxy detected.'
        );
      }
    } finally {
      setCheckingVpn(false);
    }
  };

  useEffect(() => {
    void runVpnCheck(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setWithdrawals([]);
        setOffers([]);
        setSubmissions([]);
        setListenerError(null);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;

    let active = true;
    setListenerError(null);

    void ensureRewardProfile(authUser)
      .then(async () => {
        if (!active) return;
        const alreadyClaimed = await checkHasClaimedReferral(authUser.uid);
        if (!active) return;
        setHasClaimedReferral(alreadyClaimed);

        if (!alreadyClaimed) {
          const pendingRef = getPendingReferralCode();
          if (pendingRef && pendingRef !== authUser.uid) {
            try {
              const claimRes = await claimReferralAttribution(authUser, pendingRef);
              if (active && claimRes === 'claimed') {
                setHasClaimedReferral(true);
                onShowToast('Referral invite applied automatically!');
              } else if (active && claimRes === 'already_claimed') {
                setHasClaimedReferral(true);
              }
            } catch {
              // ignore invalid pending ref automatically
            }
          }
        }
      })
      .catch((err) => {
        if (active) {
          setListenerError(err instanceof Error ? err.message : 'Could not initialize wallet.');
        }
      });

    const unsubProfile = subscribeRewardProfile(
      authUser.uid,
      (p) => {
        if (active) setProfile(p);
      },
      (err) => {
        if (active) setListenerError(err.message);
      }
    );

    const unsubWithdrawals = subscribeUserWithdrawals(
      authUser.uid,
      (list) => {
        if (active) setWithdrawals(list);
      },
      (err) => {
        if (active) setListenerError(err.message);
      }
    );

    const unsubOffers = subscribeActiveOffers(
      (list) => {
        if (active) setOffers(list);
      },
      () => {
        // Non-fatal if index is still building or empty
      }
    );

    const unsubSubs = subscribeUserSubmissions(
      authUser.uid,
      (list) => {
        if (active) setSubmissions(list);
      },
      () => {
        // Non-fatal
      }
    );

    return () => {
      active = false;
      unsubProfile();
      unsubWithdrawals();
      unsubOffers();
      unsubSubs();
    };
  }, [authReady, authUser, authRevision, onShowToast]);

  useEffect(() => {
    const computeRemaining = () => {
      if (!profile || profile.totalAdsViewed === 0 || !profile.lastTaskAt) {
        setCooldownLeft(0);
        return;
      }
      const elapsedSec = (Date.now() - profile.lastTaskAt.toMillis()) / 1000;
      const left = Math.max(0, Math.ceil(REWARDS_CONFIG.TASK_COOLDOWN_SECONDS - elapsedSec));
      setCooldownLeft(left);
    };

    computeRemaining();
    const timer = window.setInterval(computeRemaining, 500);
    return () => window.clearInterval(timer);
  }, [profile]);

  const vpnBlocked = Boolean(vpnResult?.vpnDetected);

  const handleCompleteTask = async (kind: TaskKind, spinCoins?: number): Promise<boolean> => {
    if (!authUser) return false;
    if (vpnBlocked) {
      onShowToast('VPN / Proxy detected! Please disable VPN to earn coins.');
      return false;
    }
    setSubmittingTask(kind);
    try {
      const res = await completeLoyaltyTask(authUser, kind, spinCoins);
      if (res.earnedCoins === 0) {
        onShowToast(
          `Better luck next time! 0 Coins won. Spins left today: ${
            REWARDS_CONFIG.DAILY_SPIN_LIMIT - res.spinsUsedToday
          }/${REWARDS_CONFIG.DAILY_SPIN_LIMIT}`
        );
      } else {
        onShowToast(
          `+${res.earnedCoins} Coins (₹${(
            res.earnedCoins / REWARDS_CONFIG.COINS_PER_INR
          ).toFixed(2)}) added! Total: ${res.newCoins.toLocaleString()} Coins`
        );
      }
      return true;
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not claim reward. Try again.');
      return false;
    } finally {
      setSubmittingTask(null);
    }
  };

  const referralCount = profile?.referralCount ?? 0;
  const isFirstWithdrawal = (profile?.totalWithdrawnInr ?? 0) <= 0;
  const hasMinBalance = (profile?.coins ?? 0) >= REWARDS_CONFIG.MIN_WITHDRAWAL_COINS;
  const hasMinReferral =
    !isFirstWithdrawal || referralCount >= REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL;
  const canWithdraw = hasMinBalance && hasMinReferral && !vpnBlocked;
  const progressPct = Math.min(
    100,
    Math.round(((profile?.coins ?? 0) / REWARDS_CONFIG.MIN_WITHDRAWAL_COINS) * 100)
  );
  const remainingCoins = Math.max(
    0,
    REWARDS_CONFIG.MIN_WITHDRAWAL_COINS - (profile?.coins ?? 0)
  );
  const showAdminShortcut = Boolean(authUser?.emailVerified && isAdminEmail(authUser.email));

  const pageBg = darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#F5F7F8] text-slate-900';
  const cardBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className={`min-h-dvh pb-10 transition-colors ${pageBg}`}>
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          darkMode
            ? 'bg-slate-950/90 border-slate-800 text-white'
            : 'bg-white/95 border-[#E2E8F0] text-slate-900'
        }`}
        style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back home"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                darkMode ? 'bg-slate-900 hover:bg-slate-800' : 'bg-[#F5F7F8] hover:bg-slate-200'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold leading-tight truncate">
                Rewards &amp; Loyalty
              </h1>
              <p className={`text-[11px] font-semibold truncate ${subText}`}>
                রিওয়ার্ডস ও লয়্যালটি ওয়ালেট
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {showAdminShortcut && (
              <button
                type="button"
                onClick={onOpenAdmin}
                title="Admin Payout Console"
                aria-label="Open Admin Payout Console"
                className="min-h-[38px] px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                darkMode
                  ? 'bg-slate-900 text-amber-300 hover:bg-slate-800'
                  : 'bg-[#F5F7F8] text-slate-700 hover:bg-slate-200'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {authUser && (
              <button
                type="button"
                onClick={() => void rewardsSignOut()}
                aria-label="Sign out"
                title="Sign out"
                className={`min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                  darkMode
                    ? 'bg-slate-900 text-rose-400 hover:bg-slate-800'
                    : 'bg-[#F5F7F8] text-rose-600 hover:bg-rose-50'
                }`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-5">
        {vpnBlocked && (
          <div className="rounded-3xl bg-rose-600 text-white p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold">
                  VPN / Proxy Detected — Earning Disabled
                </p>
                <p className="text-xs text-rose-100 leading-relaxed">
                  VPN বা Proxy ব্যবহার করে আয় করা নিষিদ্ধ। দয়া করে VPN বন্ধ করে “Re-check” বাটনে ক্লিক করুন।
                  {vpnResult?.isp ? ` (${vpnResult.isp})` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={checkingVpn}
              onClick={() => void runVpnCheck(true)}
              className="min-h-[40px] px-4 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingVpn ? 'animate-spin' : ''}`} />
              <span>{checkingVpn ? 'Checking...' : 'Re-check'}</span>
            </button>
          </div>
        )}

        {!authReady ? (
          <div className={`rounded-3xl border p-10 flex flex-col items-center gap-3 ${cardBg}`}>
            <Loader2 className="w-6 h-6 text-[#00897B] animate-spin" />
            <p className={`text-xs font-semibold ${subText}`}>Checking wallet session...</p>
          </div>
        ) : !authUser ? (
          <RewardsAuthCard darkMode={darkMode} />
        ) : !authUser.emailVerified ? (
          <RewardsAuthCard
            darkMode={darkMode}
            unverifiedUser={authUser}
            onAuthSuccess={() => {
              setAuthUser(auth.currentUser);
              setAuthRevision((r) => r + 1);
            }}
          />
        ) : !profile ? (
          <div className={`rounded-3xl border p-10 flex flex-col items-center gap-3 text-center ${cardBg}`}>
            {listenerError ? (
              <>
                <XCircle className="w-7 h-7 text-rose-500" />
                <p className="text-xs font-bold text-rose-500 break-all">{listenerError}</p>
              </>
            ) : (
              <>
                <Loader2 className="w-6 h-6 text-[#00897B] animate-spin" />
                <p className={`text-xs font-semibold ${subText}`}>Loading your live wallet balance...</p>
              </>
            )}
          </div>
        ) : (
          <>
            <section className="rounded-3xl bg-gradient-to-br from-[#00695C] via-[#00897B] to-emerald-700 text-white shadow-[0_14px_34px_rgba(0,137,123,0.28)] p-5 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-teal-100 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4" />
                    <span className="truncate">{profile.displayName}</span>
                  </p>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-black font-mono tabular-nums tracking-tight">
                      {profile.coins.toLocaleString()}
                    </span>
                    <span className="text-sm font-extrabold text-amber-300 inline-flex items-center gap-1">
                      <Coins className="w-4 h-4" /> Coins
                    </span>
                  </div>
                  <p className="text-sm font-bold text-teal-50">
                    Equivalent Balance:{' '}
                    <span className="font-mono font-black text-white">
                      {formatInr(profile.inrBalance)}
                    </span>{' '}
                    <span className="text-xs text-teal-100/90">(100 Coins = ₹1.00)</span>
                  </p>
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <div className="px-2.5 py-1 rounded-xl bg-white/15 text-[11px] font-extrabold inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{profile.totalAdsViewed}</span>
                  </div>
                  <p className="text-[10px] text-teal-100 font-semibold">Tasks Done</p>
                </div>
              </div>

              <div className="rounded-2xl bg-black/15 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span>Progress to ₹{REWARDS_CONFIG.MIN_WITHDRAWAL_INR} Minimum Payout</span>
                  <span className="font-mono font-black">{progressPct}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-teal-100 font-semibold">
                  {canWithdraw
                    ? '🎉 All withdrawal criteria met! Scroll below to request payout.'
                    : !hasMinReferral
                    ? '1st withdrawal only: refer 1 friend + reach ₹100 (10,000 Coins). Future withdrawals stay unlocked.'
                    : `${remainingCoins.toLocaleString()} more Coins (₹${(remainingCoins / 100).toFixed(2)}) needed to unlock withdrawal.`}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2.5 text-xs font-bold text-teal-100">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    {profile.dailyCheckInStreak}d streak
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-300" />
                    {!isFirstWithdrawal
                      ? 'Ref unlocked ✓'
                      : `${referralCount}/${REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL} ref (1st)`}
                  </span>
                  <span>•</span>
                  <span>Withdrawn: {formatInr(profile.totalWithdrawnInr)}</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('rewards-withdraw-section');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else if (canWithdraw) {
                      setWithdrawModalOpen(true);
                    }
                  }}
                  className={`min-h-[46px] px-5 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer ${
                    canWithdraw
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg active:scale-95'
                      : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>{canWithdraw ? 'Withdraw Funds' : 'Withdraw Criteria'}</span>
                </button>
              </div>
            </section>

            <MiniTaskHub
              darkMode={darkMode}
              user={authUser}
              profile={profile}
              offers={offers}
              submissions={submissions}
              vpnBlocked={vpnBlocked}
              cooldownLeft={cooldownLeft}
              submittingTask={submittingTask}
              onCompleteTask={handleCompleteTask}
              onShowToast={onShowToast}
            />

            <ReferralCard
              darkMode={darkMode}
              user={authUser}
              profile={profile}
              hasClaimedReferral={hasClaimedReferral}
              onReferralClaimed={() => setHasClaimedReferral(true)}
              onShowToast={onShowToast}
            />

            <WithdrawalSection
              darkMode={darkMode}
              user={authUser}
              profile={profile}
              vpnBlocked={vpnBlocked}
              onSuccess={(amt) => {
                onShowToast(
                  `Withdrawal request for ₹${amt} submitted! Manual payout takes 7–14 business days.`
                );
              }}
            />

            <section className={`rounded-3xl border shadow-sm overflow-hidden ${cardBg}`}>
              <div className="px-4 py-3.5 border-b border-slate-500/15 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#00897B]" />
                  <h3 className="text-sm font-extrabold">
                    Withdrawal History / উইথড্র ইতিহাস
                  </h3>
                </div>
                <span className={`text-[11px] font-bold ${subText}`}>
                  {withdrawals.length} record(s)
                </span>
              </div>

              {withdrawals.length === 0 ? (
                <div className="p-8 text-center space-y-1.5">
                  <Banknote className={`w-8 h-8 mx-auto ${subText}`} />
                  <p className="text-xs font-bold">No withdrawal requests yet</p>
                  <p className={`text-[11px] ${subText}`}>
                    Reach ₹100 (10,000 Coins) &amp; refer 1 friend (one-time for your 1st payout only).
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead
                      className={`text-[11px] uppercase tracking-wide ${
                        darkMode ? 'bg-slate-950 text-slate-400' : 'bg-[#F5F7F8] text-slate-500'
                      }`}
                    >
                      <tr>
                        <th className="px-4 py-2.5 font-bold">Date</th>
                        <th className="px-4 py-2.5 font-bold">Amount</th>
                        <th className="px-4 py-2.5 font-bold">Method</th>
                        <th className="px-4 py-2.5 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-500/10">
                      {withdrawals.map((req) => (
                        <tr key={req.id}>
                          <td className={`px-4 py-3 whitespace-nowrap ${subText}`}>
                            {formatDate(req.createdAt)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-mono font-extrabold">₹{req.amountInr}</p>
                            <p className={`text-[10px] font-mono ${subText}`}>
                              {req.coinsRequested.toLocaleString()} coins
                            </p>
                          </td>
                          <td className="px-4 py-3 min-w-[160px]">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <PaymentMethodLogo method={req.method} compact />
                            </div>
                            <p className={`text-[10px] truncate max-w-[180px] ${subText}`}>
                              {req.paymentSummary}
                            </p>
                            {req.adminNote && (
                              <p className="text-[10px] font-semibold text-[#00897B] mt-0.5">
                                Note: {req.adminNote}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={req.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <WithdrawalModal
              open={withdrawModalOpen}
              darkMode={darkMode}
              user={authUser}
              profile={profile}
              onClose={() => setWithdrawModalOpen(false)}
              onSuccess={(amt) => {
                onShowToast(
                  `Withdrawal request for ₹${amt} submitted! Manual payout takes 7–14 business days.`
                );
              }}
            />
          </>
        )}

        {onOpenPrivacy && (
          <div className="pt-2 pb-2 text-center">
            <button
              type="button"
              onClick={onOpenPrivacy}
              className={`text-xs font-bold hover:underline cursor-pointer ${subText}`}
            >
              Privacy Policy, Data Safety &amp; Account Deletion • গোপনীয়তা নীতি
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
