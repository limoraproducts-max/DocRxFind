import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Coins,
  Download,
  ExternalLink,
  Flame,
  Gift,
  Infinity as InfinityIcon,
  Loader2,
  Lock,
  Megaphone,
  RotateCw,
  ShieldAlert,
  Sparkles,
  Ticket,
} from 'lucide-react';
import {
  ADSTERRA_CONFIG,
  HEALTH_READ_TASKS,
  REWARDS_CONFIG,
  SPIN_SEGMENTS,
  getTodayDateKey,
  pickWeightedSpinIndex,
  triggerAdsterraDirectLink,
} from '../../config/rewardsConfig';
import {
  getSpinsUsedToday,
  type OfferSubmission,
  type OfferTask,
  type RewardProfile,
  type TaskKind,
} from '../../services/rewardsService';
import { AdGateModal, type AdGatePurpose } from './AdGateModal';
import { OffersTaskSection } from './OffersTaskSection';

interface MiniTaskHubProps {
  darkMode: boolean;
  user: User;
  profile: RewardProfile;
  offers: OfferTask[];
  submissions: OfferSubmission[];
  vpnBlocked: boolean;
  cooldownLeft: number;
  submittingTask: TaskKind | null;
  onCompleteTask: (kind: TaskKind, spinCoins?: number) => Promise<boolean>;
  onShowToast: (msg: string) => void;
}

type ActiveMiniTab = 'checkin' | 'spin' | 'scratch' | 'read' | 'install' | 'micro';

function getReadCooldownStorageKey(uid: string): string {
  return `docrxfind_read_last_at_${uid}`;
}

export function MiniTaskHub({
  darkMode,
  user,
  profile,
  offers,
  submissions,
  vpnBlocked,
  cooldownLeft,
  submittingTask,
  onCompleteTask,
  onShowToast,
}: MiniTaskHubProps) {
  const [activeTab, setActiveTab] = useState<ActiveMiniTab>('checkin');

  // Lucky Spin state (0, 50, 10, 30, 80 coins; 10 spins/day)
  const [spinAngle, setSpinAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinResultText, setSpinResultText] = useState<string | null>(null);
  const [spinResultCoins, setSpinResultCoins] = useState<number | null>(null);

  // Scratch & Win state (must watch ad before scratching each card)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [scratchAdUnlocked, setScratchAdUnlocked] = useState(false);
  const [scratchProgress, setScratchProgress] = useState(0);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [scratchClaimedThisRound, setScratchClaimedThisRound] = useState(false);

  // Read & Earn state (unlimited, 20s cooldown between reads, ad gate before crediting coins)
  const [activeReadId, setActiveReadId] = useState<string>(HEALTH_READ_TASKS[0].id);
  const [readTimer, setReadTimer] = useState<number>(0);
  const [readCompleted, setReadCompleted] = useState<boolean>(false);
  const [readCooldownLeft, setReadCooldownLeft] = useState<number>(0);

  // Ad Gate modal state
  const [adGateOpen, setAdGateOpen] = useState(false);
  const [adGatePurpose, setAdGatePurpose] = useState<AdGatePurpose | null>(null);

  const [directLinkNotice, setDirectLinkNotice] = useState<string | null>(null);

  const checkedInToday = profile.dailyCheckInDate === getTodayDateKey();
  const spinsUsedToday = getSpinsUsedToday(profile);
  const spinsLeftToday = Math.max(0, REWARDS_CONFIG.DAILY_SPIN_LIMIT - spinsUsedToday);
  const spinLimitReached = spinsLeftToday === 0;

  const isCoolingDown = cooldownLeft > 0;
  const busy = submittingTask !== null || spinning;

  const cardBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const innerBg = darkMode ? 'bg-slate-950 border-slate-800' : 'bg-[#F5F7F8] border-[#E2E8F0]';

  // Read & Earn 20s cooldown tracker (persisted in localStorage per user)
  useEffect(() => {
    const computeReadCooldown = () => {
      try {
        const raw = window.localStorage.getItem(getReadCooldownStorageKey(profile.uid));
        const lastMs = raw ? Number(raw) : 0;
        if (!lastMs || !Number.isFinite(lastMs)) {
          setReadCooldownLeft(0);
          return;
        }
        const elapsedSec = (Date.now() - lastMs) / 1000;
        setReadCooldownLeft(
          Math.max(0, Math.ceil(REWARDS_CONFIG.READ_COOLDOWN_SECONDS - elapsedSec))
        );
      } catch {
        setReadCooldownLeft(0);
      }
    };

    computeReadCooldown();
    const id = window.setInterval(computeReadCooldown, 500);
    return () => window.clearInterval(id);
  }, [profile.uid]);

  useEffect(() => {
    if (readTimer <= 0) return;
    const id = window.setInterval(() => {
      setReadTimer((prev) => {
        if (prev <= 1) {
          setReadCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [readTimer]);

  const paintScratchCard = (lockAgain = false) => {
    if (lockAgain) {
      setScratchAdUnlocked(false);
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      setScratchProgress(0);
      setScratchRevealed(false);
      setScratchClaimedThisRound(false);
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(0.5, '#14b8a6');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let x = -20; x < w + 20; x += 26) {
      ctx.fillRect(x, 0, 8, h);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch Here • এখানে ঘষুন', w / 2, h / 2 - 4);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Reveal +10 Loyalty Coins', w / 2, h / 2 + 18);

    setScratchProgress(0);
    setScratchRevealed(false);
    setScratchClaimedThisRound(false);
  };

  useEffect(() => {
    if (activeTab === 'scratch' && scratchAdUnlocked) {
      const t = window.setTimeout(() => paintScratchCard(false), 60);
      return () => window.clearTimeout(t);
    }
  }, [activeTab, scratchAdUnlocked]);

  const scratchAtPoint = (clientX: number, clientY: number) => {
    if (!scratchAdUnlocked || scratchRevealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16;
    let sampled = 0;
    for (let i = 3; i < img.length; i += 4 * step) {
      sampled++;
      if (img[i] < 128) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / Math.max(1, sampled)) * 100));
    setScratchProgress(pct);
    if (pct >= 42) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setScratchRevealed(true);
    }
  };

  const openAdGate = (purpose: AdGatePurpose) => {
    if (vpnBlocked) {
      onShowToast('Please turn off VPN / Proxy before completing earning tasks.');
      return;
    }
    // Also fire Adsterra Direct Link immediately when configured (inside user gesture)
    triggerAdsterraDirectLink();
    setAdGatePurpose(purpose);
    setAdGateOpen(true);
  };

  const handleAdGateComplete = async () => {
    if (adGatePurpose === 'scratch_unlock') {
      setAdGateOpen(false);
      setAdGatePurpose(null);
      setScratchAdUnlocked(true);
      setScratchRevealed(false);
      setScratchClaimedThisRound(false);
      setScratchProgress(0);
      return;
    }

    if (adGatePurpose === 'read_claim') {
      const ok = await onCompleteTask('read_earn');
      setAdGateOpen(false);
      setAdGatePurpose(null);
      if (ok) {
        try {
          window.localStorage.setItem(getReadCooldownStorageKey(profile.uid), String(Date.now()));
        } catch {
          // ignore
        }
        setReadCooldownLeft(REWARDS_CONFIG.READ_COOLDOWN_SECONDS);
        setReadCompleted(false);
        setReadTimer(0);
      }
    }
  };

  const handleOpenSponsorLink = () => {
    const opened = triggerAdsterraDirectLink();
    if (!opened) {
      setDirectLinkNotice(
        'Sponsor Direct Link slot is ready. Paste your Adsterra Direct Link URL inside src/config/rewardsConfig.ts.'
      );
      window.setTimeout(() => setDirectLinkNotice(null), 5000);
    }
  };

  const handleRunSpin = () => {
    if (vpnBlocked) {
      onShowToast('Please turn off VPN / Proxy before spinning.');
      return;
    }
    if (isCoolingDown || spinLimitReached || busy) return;
    setSpinResultText(null);
    setSpinResultCoins(null);
    setSpinning(true);

    const winIndex = pickWeightedSpinIndex();
    const wonSegment = SPIN_SEGMENTS[winIndex];
    const step = 360 / SPIN_SEGMENTS.length;
    const centerAngle = winIndex * step + step / 2;
    const targetMod = (360 - centerAngle) % 360;

    setSpinAngle((prev) => {
      const currentMod = ((prev % 360) + 360) % 360;
      const delta = (targetMod - currentMod + 360) % 360;
      return prev + 5 * 360 + delta;
    });

    window.setTimeout(async () => {
      const ok = await onCompleteTask('lucky_spin', wonSegment.coins);
      setSpinning(false);
      if (ok) {
        setSpinResultCoins(wonSegment.coins);
        if (wonSegment.coins === 0) {
          setSpinResultText('Oops! 0 Coins this time — better luck on your next spin! (০ কয়েন)');
        } else {
          setSpinResultText(
            `Congratulations! You won +${wonSegment.coins} Coins (₹${(
              wonSegment.coins / REWARDS_CONFIG.COINS_PER_INR
            ).toFixed(2)})!`
          );
        }
      }
    }, 2500);
  };

  const selectedArticle =
    HEALTH_READ_TASKS.find((t) => t.id === activeReadId) ?? HEALTH_READ_TASKS[0];

  const conicGradient = (() => {
    const step = 360 / SPIN_SEGMENTS.length;
    return `conic-gradient(${SPIN_SEGMENTS.map(
      (seg, i) => `${seg.color} ${i * step}deg ${(i + 1) * step}deg`
    ).join(', ')})`;
  })();

  const effectiveReadWait = Math.max(readCooldownLeft, cooldownLeft);

  return (
    <div className="space-y-4">
      {isCoolingDown && (
        <div
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${
            darkMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Clock className="w-4 h-4 shrink-0 animate-pulse" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold">
                Task Cooldown: {cooldownLeft}s remaining
              </p>
              <p className="text-[11px] opacity-85">
                Short pause keeps loyalty rewards fair &amp; verified (১৫ সেকেন্ড বিরতি)।
              </p>
            </div>
          </div>
          <span className="text-lg font-mono font-black tabular-nums shrink-0">
            {cooldownLeft}s
          </span>
        </div>
      )}

      <section className={`rounded-3xl border shadow-sm p-4 space-y-4 ${cardBg}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold leading-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00897B]" />
              <span>Daily Loyalty &amp; Mini-Task Hub</span>
            </h3>
            <p className={`text-xs mt-0.5 ${subText}`}>
              প্রতিদিন মিনি-টাস্ক সম্পন্ন করুন এবং কয়েন জিতে টাকা উইথড্র করুন
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-extrabold whitespace-nowrap shrink-0">
            Up to 80 Coins
          </span>
        </div>

        {vpnBlocked && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-center gap-2 text-xs font-bold text-rose-500">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>VPN / Proxy detected — earning actions are temporarily paused until turned off.</span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'checkin', label: 'Daily Check-In', bn: 'চেক-ইন', icon: CalendarCheck },
              {
                id: 'spin',
                label: 'Lucky Spin',
                bn: `${spinsLeftToday}/10 বাকি`,
                icon: RotateCw,
              },
              { id: 'scratch', label: 'Scratch & Win', bn: 'অ্যাড + স্ক্র্যাচ', icon: Ticket },
              { id: 'read', label: 'Read & Earn', bn: 'আনলিমিটেড', icon: BookOpen },
              { id: 'install', label: 'Install & Earn', bn: 'অ্যাপ ইনস্টল', icon: Download },
              { id: 'micro', label: 'Mini Tasks', bn: 'মাইক্রো টাস্ক', icon: ClipboardList },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  active
                    ? 'bg-[#00897B] border-[#00897B] text-white shadow-sm'
                    : darkMode
                    ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-teal-500/50'
                    : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700 hover:border-[#00897B]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold leading-tight truncate">{tab.label}</p>
                  <p className={`text-[10px] truncate ${active ? 'text-teal-100' : subText}`}>
                    {tab.bn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {activeTab === 'checkin' && (
          <div className={`rounded-2xl border p-5 text-center space-y-4 ${innerBg}`}>
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-teal-500/20">
              <Gift className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-extrabold">
                {checkedInToday
                  ? 'Today’s Check-In Claimed! / আজকের চেক-ইন সম্পন্ন'
                  : 'Claim Your Daily Loyalty Bonus'}
              </h4>
              <p className={`text-xs max-w-sm mx-auto ${subText}`}>
                Check in once every day to keep your DocRxFind streak growing and earn +{REWARDS_CONFIG.COINS_PER_TASK} Coins (₹0.10).
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-500/15 text-orange-500 text-xs font-extrabold">
              <Flame className="w-4 h-4" />
              <span>Current Streak: {profile.dailyCheckInStreak} Day(s)</span>
            </div>
            <div className="pt-1">
              <button
                type="button"
                disabled={checkedInToday || isCoolingDown || vpnBlocked || busy}
                onClick={() => void onCompleteTask('daily_checkin')}
                className="w-full max-w-xs mx-auto min-h-[48px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                {submittingTask === 'daily_checkin' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : checkedInToday ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Coins className="w-4 h-4 text-amber-300" />
                )}
                <span>
                  {checkedInToday
                    ? 'Claimed Today — Come Back Tomorrow'
                    : isCoolingDown
                    ? `Wait ${cooldownLeft}s...`
                    : `Check In Now (+${REWARDS_CONFIG.COINS_PER_TASK} Coins)`}
                </span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'spin' && (
          <div className={`rounded-2xl border p-5 flex flex-col items-center text-center space-y-4 ${innerBg}`}>
            <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              <span className="px-3 py-1 rounded-full bg-teal-500/15 text-[#00897B] inline-flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" />
                <span>
                  Spins Left Today: {spinsLeftToday} / {REWARDS_CONFIG.DAILY_SPIN_LIMIT}
                </span>
              </span>
              <span className={`text-[11px] font-bold ${subText}`}>
                Rewards: 0, 10, 30, 50, 80 Coins
              </span>
            </div>

            <div className="relative flex flex-col items-center pt-1">
              <div
                className="w-0 h-0 border-l-[11px] border-l-transparent border-r-[11px] border-r-transparent border-t-[18px] border-t-amber-500 -mb-2.5 z-10 drop-shadow"
                aria-hidden="true"
              />
              <div
                className="w-56 h-56 rounded-full border-4 border-white shadow-xl relative flex items-center justify-center overflow-hidden"
                style={{
                  background: conicGradient,
                  transform: `rotate(${spinAngle}deg)`,
                  transition: 'transform 2.5s cubic-bezier(0.17, 0.67, 0.24, 1)',
                }}
              >
                {SPIN_SEGMENTS.map((seg, idx) => {
                  const step = 360 / SPIN_SEGMENTS.length;
                  const deg = idx * step + step / 2;
                  return (
                    <div
                      key={`${seg.coins}-${idx}`}
                      className="absolute flex flex-col items-center justify-center text-center pointer-events-none"
                      style={{
                        transform: `rotate(${deg}deg) translateY(-68px)`,
                      }}
                    >
                      <span className="text-xs font-black text-white drop-shadow leading-none">
                        {seg.coins}
                      </span>
                      <span className="text-[9px] font-bold text-white/95 drop-shadow leading-tight">
                        Coins
                      </span>
                    </div>
                  );
                })}
                <div className="w-12 h-12 rounded-full bg-white text-[#00897B] font-extrabold text-[10px] flex items-center justify-center shadow-inner z-10 border-2 border-teal-100">
                  SPIN
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              {SPIN_SEGMENTS.map((seg) => (
                <span
                  key={seg.coins}
                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: seg.color }}
                >
                  {seg.coins} Coins
                </span>
              ))}
            </div>

            {spinResultText && (
              <div
                className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                  spinResultCoins === 0
                    ? 'bg-slate-500/15 border-slate-500/30 text-slate-500 dark:text-slate-300'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {spinResultText}
              </div>
            )}

            <button
              type="button"
              disabled={isCoolingDown || spinLimitReached || vpnBlocked || busy}
              onClick={handleRunSpin}
              className="w-full max-w-xs min-h-[48px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {spinning || submittingTask === 'lucky_spin' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCw className="w-4 h-4" />
              )}
              <span>
                {spinning
                  ? 'Spinning...'
                  : spinLimitReached
                  ? 'Daily Limit Reached (10/10)'
                  : isCoolingDown
                  ? `Cooldown: ${cooldownLeft}s`
                  : `Spin Now (${spinsLeftToday} left today)`}
              </span>
            </button>
            {spinLimitReached && (
              <p className={`text-[11px] font-semibold ${subText}`}>
                আজকের ১০টি স্পিন শেষ হয়েছে। আগামীকাল আবার নতুন ১০টি স্পিন পাবেন!
              </p>
            )}
          </div>
        )}

        {activeTab === 'scratch' && (
          <div className={`rounded-2xl border p-5 flex flex-col items-center text-center space-y-4 ${innerBg}`}>
            <div className="relative w-full max-w-xs h-36 rounded-2xl overflow-hidden shadow-md border-2 border-dashed border-teal-400 select-none touch-none">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-100 to-teal-100 text-slate-900 flex flex-col items-center justify-center gap-1 p-4">
                <Coins className="w-8 h-8 text-amber-500" />
                <p className="text-xl font-black text-[#00695C]">
                  +{REWARDS_CONFIG.COINS_PER_TASK} Coins!
                </p>
                <p className="text-xs font-bold text-slate-700">
                  Loyalty Reward (₹0.10 INR)
                </p>
              </div>

              {scratchAdUnlocked ? (
                <canvas
                  ref={canvasRef}
                  width={320}
                  height={144}
                  onPointerDown={(e) => {
                    isDrawingRef.current = true;
                    scratchAtPoint(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawingRef.current) return;
                    scratchAtPoint(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    isDrawingRef.current = false;
                  }}
                  onPointerLeave={() => {
                    isDrawingRef.current = false;
                  }}
                  className={`absolute inset-0 w-full h-full cursor-crosshair ${
                    scratchRevealed
                      ? 'pointer-events-none opacity-0 transition-opacity duration-300'
                      : ''
                  }`}
                />
              ) : (
                <div className="absolute inset-0 bg-slate-900/90 text-white flex flex-col items-center justify-center gap-2 p-4">
                  <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold">Watch Ad to Unlock Scratch</p>
                    <p className="text-[10px] text-slate-300">
                      স্ক্র্যাচ করতে আগে একটি ছোট অ্যাড দেখুন
                    </p>
                  </div>
                </div>
              )}
            </div>

            {!scratchAdUnlocked ? (
              <button
                type="button"
                disabled={isCoolingDown || vpnBlocked || busy}
                onClick={() => openAdGate('scratch_unlock')}
                className="w-full max-w-xs min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm"
              >
                <Megaphone className="w-4 h-4" />
                <span>
                  {isCoolingDown
                    ? `Wait ${cooldownLeft}s...`
                    : 'Watch Ad & Unlock Scratch Card'}
                </span>
              </button>
            ) : (
              <>
                <p className={`text-xs ${subText}`}>
                  {scratchRevealed
                    ? 'Card revealed! Tap below to credit coins to your wallet.'
                    : `Scratch the card with your finger or mouse (${scratchProgress}% revealed).`}
                </p>

                <div className="flex items-center gap-2 w-full max-w-xs">
                  <button
                    type="button"
                    disabled={!scratchRevealed || scratchClaimedThisRound || isCoolingDown || vpnBlocked || busy}
                    onClick={async () => {
                      const ok = await onCompleteTask('scratch_win');
                      if (ok) {
                        setScratchClaimedThisRound(true);
                      }
                    }}
                    className="flex-1 min-h-[46px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {submittingTask === 'scratch_win' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Coins className="w-4 h-4 text-amber-300" />
                    )}
                    <span>
                      {scratchClaimedThisRound
                        ? 'Claimed!'
                        : isCoolingDown
                        ? `Wait ${cooldownLeft}s`
                        : `Claim +${REWARDS_CONFIG.COINS_PER_TASK} Coins`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => paintScratchCard(true)}
                    className={`min-h-[46px] px-3.5 rounded-2xl border text-xs font-extrabold cursor-pointer ${
                      darkMode
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-700 hover:bg-white'
                    }`}
                  >
                    New Card
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'read' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <InfinityIcon className="w-3.5 h-3.5" />
                <span>Unlimited Read &amp; Earn</span>
              </span>
              <span className={`inline-flex items-center gap-1 ${subText}`}>
                <Clock className="w-3.5 h-3.5" />
                <span>{REWARDS_CONFIG.READ_COOLDOWN_SECONDS}s cooldown between reads</span>
              </span>
            </div>

            {readCooldownLeft > 0 && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                  darkMode
                    ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}
              >
                <span className="text-xs font-bold">
                  Next Read &amp; Earn unlocks in {readCooldownLeft}s (২০ সেকেন্ড বিরতি)।
                </span>
                <span className="text-sm font-mono font-black">{readCooldownLeft}s</span>
              </div>
            )}

            <div className="flex gap-1.5 overflow-x-auto dk-no-scrollbar pb-1">
              {HEALTH_READ_TASKS.map((art, i) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    setActiveReadId(art.id);
                    setReadTimer(0);
                    setReadCompleted(false);
                  }}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold border whitespace-nowrap cursor-pointer shrink-0 ${
                    art.id === activeReadId
                      ? 'bg-[#00897B] border-[#00897B] text-white'
                      : darkMode
                      ? 'bg-slate-950 border-slate-800 text-slate-300'
                      : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700'
                  }`}
                >
                  Tip #{i + 1} · {art.category}
                </button>
              ))}
            </div>

            <div className={`rounded-2xl border p-4 space-y-3 ${innerBg}`}>
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold text-[#00897B] uppercase tracking-wide">
                  {selectedArticle.category} • {selectedArticle.readTimeLabel}
                </p>
                <h4 className="text-sm font-extrabold">{selectedArticle.titleEn}</h4>
                <p className="text-xs font-bold text-[#00897B]">{selectedArticle.titleBn}</p>
              </div>
              <p className={`text-xs leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                {selectedArticle.summaryEn}
              </p>
              <p className={`text-xs leading-relaxed ${subText}`}>
                {selectedArticle.summaryBn}
              </p>

              <div className="pt-1 flex flex-col sm:flex-row gap-2">
                {!readCompleted && readTimer === 0 && (
                  <button
                    type="button"
                    disabled={effectiveReadWait > 0 || vpnBlocked || busy}
                    onClick={() => setReadTimer(REWARDS_CONFIG.READ_TIMER_SECONDS)}
                    className="w-full min-h-[46px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>
                      {effectiveReadWait > 0
                        ? `Wait ${effectiveReadWait}s for Next Read`
                        : `Start ${REWARDS_CONFIG.READ_TIMER_SECONDS}s Reading Timer`}
                    </span>
                  </button>
                )}

                {readTimer > 0 && (
                  <div className="w-full min-h-[46px] rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-500 text-xs font-extrabold flex items-center justify-center gap-2">
                    <Clock className="w-4 h-4 animate-pulse" />
                    <span>Keep reading... {readTimer}s left</span>
                  </div>
                )}

                {readCompleted && (
                  <button
                    type="button"
                    disabled={effectiveReadWait > 0 || vpnBlocked || busy}
                    onClick={() => openAdGate('read_claim')}
                    className="w-full min-h-[46px] rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    {submittingTask === 'read_earn' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Megaphone className="w-4 h-4" />
                    )}
                    <span>
                      {effectiveReadWait > 0
                        ? `Wait ${effectiveReadWait}s...`
                        : `Watch Ad & Claim +${REWARDS_CONFIG.COINS_PER_TASK} Coins`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'install' && (
          <OffersTaskSection
            darkMode={darkMode}
            category="install"
            user={user}
            profile={profile}
            offers={offers}
            submissions={submissions}
            vpnBlocked={vpnBlocked}
            onShowToast={onShowToast}
          />
        )}

        {activeTab === 'micro' && (
          <OffersTaskSection
            darkMode={darkMode}
            category="micro_task"
            user={user}
            profile={profile}
            offers={offers}
            submissions={submissions}
            vpnBlocked={vpnBlocked}
            onShowToast={onShowToast}
          />
        )}

        <div
          className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${innerBg}`}
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold">Explore Partner Health Offers</p>
            <p className={`text-[11px] ${subText}`}>
              Optional sponsor showcase — supports keeping DocRxFind free for patients.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenSponsorLink}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Open Offer</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {directLinkNotice && (
          <p className="text-[11px] font-semibold text-amber-500 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
            {directLinkNotice}
          </p>
        )}
      </section>

      <div
        id={ADSTERRA_CONFIG.bannerSlotId}
        className={`rounded-2xl border border-dashed p-3 text-center min-h-[70px] flex flex-col items-center justify-center ${
          darkMode
            ? 'border-slate-700 bg-slate-900/60 text-slate-500'
            : 'border-slate-300 bg-white/80 text-slate-400'
        }`}
      >
        <p className="text-[10px] font-bold uppercase tracking-wider">Advertisement Space</p>
        <p className="text-[10px] font-mono opacity-80">#{ADSTERRA_CONFIG.bannerSlotId}</p>
      </div>

      <div id={ADSTERRA_CONFIG.socialBarSlotId} aria-label="Sponsored widget slot" className="min-h-0" />

      <AdGateModal
        open={adGateOpen}
        darkMode={darkMode}
        purpose={adGatePurpose}
        onCancel={() => {
          setAdGateOpen(false);
          setAdGatePurpose(null);
        }}
        onComplete={handleAdGateComplete}
      />
    </div>
  );
}
