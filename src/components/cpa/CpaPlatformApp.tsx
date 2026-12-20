import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CheckSquare,
  Layers,
  Loader2,
  Shield,
  TrendingUp,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { CPA_CONFIG, formatInrFixed, isAdminEmail } from '../../config/cpaConfig';
import { auth } from '../../lib/firebase';
import {
  CpaTask,
  CpaWallet,
  CpaWithdrawal,
  OfferwallProvider,
  RevenueSettings,
  UserEarning,
  ensureCpaWallet,
  subscribeCpaTasks,
  subscribeCpaWallet,
  subscribeOfferwalls,
  subscribeRevenueSettings,
  subscribeUserEarnings,
  subscribeUserWithdrawalsCpa,
} from '../../services/cpaService';
import { CpaAuthScreen } from './CpaAuthScreen';
import { CpaOfferwallsTab } from './CpaOfferwallsTab';
import { CpaProfileTab } from './CpaProfileTab';
import { CpaTasksTab } from './CpaTasksTab';
import { CpaWalletTab } from './CpaWalletTab';

export type CpaTabId = 'tasks' | 'offerwalls' | 'wallet' | 'profile';

interface CpaPlatformAppProps {
  onOpenAdmin: () => void;
  onShowToast: (msg: string) => void;
}

export function CpaPlatformApp({ onOpenAdmin, onShowToast }: CpaPlatformAppProps) {
  const [activeTab, setActiveTab] = useState<CpaTabId>('tasks');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authRevision, setAuthRevision] = useState(0);

  const [settings, setSettings] = useState<RevenueSettings>({
    adminCommission: CPA_CONFIG.DEFAULT_ADMIN_COMMISSION,
    userShare: CPA_CONFIG.DEFAULT_USER_SHARE,
    minWithdrawalInr: CPA_CONFIG.MIN_WITHDRAWAL_INR,
    currencySymbol: '₹',
    updatedAt: null,
  });
  const [offerwalls, setOfferwalls] = useState<OfferwallProvider[]>([]);
  const [tasks, setTasks] = useState<CpaTask[]>([]);
  const [wallet, setWallet] = useState<CpaWallet | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [earnings, setEarnings] = useState<UserEarning[]>([]);
  const [withdrawals, setWithdrawals] = useState<CpaWithdrawal[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
      if (!u) {
        setWallet(null);
        setEarnings([]);
        setWithdrawals([]);
        setWalletError(null);
      }
    });
    return unsub;
  }, []);

  // Public catalog listeners (no PII)
  useEffect(() => {
    const u1 = subscribeRevenueSettings(setSettings);
    const u2 = subscribeOfferwalls(setOfferwalls);
    const u3 = subscribeCpaTasks(setTasks);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  // Auth-gated private wallet & history listeners
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;
    setWalletError(null);
    void ensureCpaWallet(authUser).catch((err) => {
      setWalletError(err instanceof Error ? err.message : 'Unable to initialize wallet.');
    });

    const u1 = subscribeCpaWallet(authUser.uid, setWallet, (err) => {
      setWalletError(err.message);
    });
    const u2 = subscribeUserEarnings(authUser.uid, setEarnings);
    const u3 = subscribeUserWithdrawalsCpa(authUser.uid, setWithdrawals);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [authReady, authUser, authRevision]);

  if (!authReady) {
    return (
      <div className="min-h-dvh bg-[#F4F7FB] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-[#0F2A56] animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Loading {CPA_CONFIG.APP_NAME}…</p>
      </div>
    );
  }

  if (!authUser) {
    return <CpaAuthScreen />;
  }

  if (!authUser.emailVerified) {
    return (
      <CpaAuthScreen
        unverifiedUser={authUser}
        onAuthSuccess={() => {
          setAuthUser(auth.currentUser);
          setAuthRevision((r) => r + 1);
        }}
      />
    );
  }

  if (!wallet) {
    return (
      <div className="min-h-dvh bg-[#F4F7FB] flex flex-col items-center justify-center p-6 text-center gap-3">
        {walletError ? (
          <div className="max-w-md rounded-2xl bg-white border border-rose-200 p-5 text-xs font-semibold text-rose-700 break-all">
            {walletError}
          </div>
        ) : (
          <>
            <Loader2 className="w-7 h-7 text-[#0F2A56] animate-spin" />
            <p className="text-xs font-semibold text-slate-500">Syncing your INR wallet…</p>
          </>
        )}
      </div>
    );
  }

  const isAdmin = Boolean(authUser.emailVerified && isAdminEmail(authUser.email));

  return (
    <div className="min-h-dvh bg-[#F4F7FB] text-slate-900 pb-[82px]">
      {/* Sticky Fintech Header */}
      <header
        className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200"
        style={{ paddingTop: 'max(0.55rem, env(safe-area-inset-top))' }}
      >
        <div className="max-w-4xl mx-auto px-4 pb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F2A56] to-[#059669] text-white flex items-center justify-center shadow-xs shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-black text-[#0F2A56] leading-none truncate">
                {CPA_CONFIG.APP_NAME}
              </h1>
              <p className="text-[10px] font-bold text-emerald-700 truncate mt-0.5">
                {activeTab === 'tasks'
                  ? 'Verified Micro-Tasks'
                  : activeTab === 'offerwalls'
                  ? 'Live CPA Offerwalls'
                  : activeTab === 'wallet'
                  ? 'INR Wallet & Payouts'
                  : 'Account & Tracking ID'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open Admin Control Panel"
                className="min-h-[36px] px-2.5 rounded-xl bg-[#0F2A56] hover:bg-[#1E3A8A] text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('wallet')}
              className="min-h-[36px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-mono font-black inline-flex items-center gap-1.5 cursor-pointer tabular-nums"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{formatInrFixed(wallet.balanceInr)}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-4">
        {activeTab === 'tasks' && (
          <CpaTasksTab
            uid={authUser.uid}
            tasks={tasks}
            onSwitchToOfferwalls={() => setActiveTab('offerwalls')}
            onShowToast={onShowToast}
          />
        )}

        {activeTab === 'offerwalls' && (
          <CpaOfferwallsTab
            uid={authUser.uid}
            offerwalls={offerwalls}
            onShowToast={onShowToast}
          />
        )}

        {activeTab === 'wallet' && (
          <CpaWalletTab
            user={authUser}
            wallet={wallet}
            settings={settings}
            earnings={earnings}
            withdrawals={withdrawals}
            onShowToast={onShowToast}
          />
        )}

        {activeTab === 'profile' && (
          <CpaProfileTab
            user={authUser}
            wallet={wallet}
            onOpenAdmin={onOpenAdmin}
            onShowToast={onShowToast}
          />
        )}
      </main>

      {/* Native-Style 4-Tab Bottom Navigation Bar (Tasks, Offerwalls, Wallet, Profile) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,42,86,0.06)]"
        style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-4xl mx-auto grid grid-cols-4 h-[64px]">
          {(
            [
              { id: 'tasks', label: 'Tasks', icon: CheckSquare },
              { id: 'offerwalls', label: 'Offerwalls', icon: Layers },
              { id: 'wallet', label: 'Wallet', icon: Wallet },
              { id: 'profile', label: 'Profile', icon: UserIcon },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors relative ${
                  active ? 'text-[#0F2A56]' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {active && (
                  <span
                    className="w-8 h-1 rounded-full bg-[#059669] absolute top-0"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`w-5 h-5 ${active ? 'text-[#059669]' : ''}`}
                  strokeWidth={active ? 2.4 : 2}
                />
                <span className={`text-[11px] ${active ? 'font-extrabold' : 'font-semibold'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
