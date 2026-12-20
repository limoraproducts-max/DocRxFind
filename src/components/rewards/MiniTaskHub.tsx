import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  Flame,
  Gift,
  Loader2,
  RotateCw,
  Sparkles,
  Ticket,
} from 'lucide-react';
import {
  ADSTERRA_CONFIG,
  HEALTH_READ_TASKS,
  REWARDS_CONFIG,
  SPIN_SEGMENTS,
  getTodayDateKey,
  triggerAdsterraDirectLink,
} from '../../config/rewardsConfig';
import type { RewardProfile, TaskKind } from '../../services/rewardsService';

interface MiniTaskHubProps {
  darkMode: boolean;
  profile: RewardProfile;
  cooldownLeft: number;
  submittingTask: TaskKind | null;
  onCompleteTask: (kind: TaskKind) => Promise<boolean>;
}

type ActiveMiniTab = 'checkin' | 'spin' | 'scratch' | 'read';

export function MiniTaskHub({
  darkMode,
  profile,
  cooldownLeft,
  submittingTask,
  onCompleteTask,
}: MiniTaskHubProps) {
  const [activeTab, setActiveTab] = useState<ActiveMiniTab>('checkin');
  const [spinAngle, setSpinAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinResultText, setSpinResultText] = useState<string | null>(null);

  // Scratch & Win state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [scratchProgress, setScratchProgress] = useState(0);
  const [scratchRevealed, setScratchRevealed] = useState(false);
  const [scratchClaimedThisRound, setScratchClaimedThisRound] = useState(false);

  // Read & Earn state
  const [activeReadId, setActiveReadId] = useState<string>(HEALTH_READ_TASKS[0].id);
  const [readTimer, setReadTimer] = useState<number>(0);
  const [readCompleted, setReadCompleted] = useState<boolean>(false);

  const [directLinkNotice, setDirectLinkNotice] = useState<string | null>(null);

  const checkedInToday = profile.dailyCheckInDate === getTodayDateKey();
  const isCoolingDown = cooldownLeft > 0;
  const busy = submittingTask !== null || spinning;

  const cardBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const innerBg = darkMode ? 'bg-slate-950 border-slate-800' : 'bg-[#F5F7F8] border-[#E2E8F0]';

  // Read & Earn countdown timer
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

  // Paint scratch-off overlay whenever scratch tab is selected or reset
  const paintScratchCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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

    // Subtle shimmer pattern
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
    if (activeTab === 'scratch') {
      const t = window.setTimeout(paintScratchCard, 60);
      return () => window.clearTimeout(t);
    }
  }, [activeTab]);

  const scratchAtPoint = (clientX: number, clientY: number) => {
    if (scratchRevealed) return;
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

    // Sample cleared alpha ratio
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

  const handleOpenSponsorLink = () => {
    const opened = triggerAdsterraDirectLink();
    if (!opened) {
      setDirectLinkNotice(
        'Sponsor Direct Link slot is ready. Paste your Adsterra Direct Link URL inside src/config/rewardsConfig.ts.'
      );
      window.setTimeout(() => setDirectLinkNotice(null), 5000);
    }
  };

  const handleRunSpin = async () => {
    if (isCoolingDown || busy) return;
    setSpinResultText(null);
    setSpinning(true);

    const extraRotations = 5 * 360 + Math.floor(Math.random() * 360);
    setSpinAngle((prev) => prev + extraRotations);

    window.setTimeout(async () => {
      const ok = await onCompleteTask('lucky_spin');
      setSpinning(false);
      if (ok) {
        setSpinResultText(`Awesome! +${REWARDS_CONFIG.COINS_PER_TASK} Coins (₹0.10) added to your wallet!`);
      }
    }, 2400);
  };

  const selectedArticle =
    HEALTH_READ_TASKS.find((t) => t.id === activeReadId) ?? HEALTH_READ_TASKS[0];

  const conicGradient = (() => {
    const step = 360 / SPIN_SEGMENTS.length;
    return `conic-gradient(${SPIN_SEGMENTS.map(
      (seg, i) => `${seg.color} ${i * step}deg ${(i + 1) * step}deg`
    ).join(', ')})`;
  })();

  return (
    <div className="space-y-4">
      {/* Cooldown Banner */}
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

      {/* Main Mini-Task Hub Card */}
      <section className={`rounded-3xl border shadow-sm p-4 space-y-4 ${cardBg}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold leading-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00897B]" />
              <span>Daily Loyalty &amp; Mini-Task Hub</span>
            </h3>
            <p className={`text-xs mt-0.5 ${subText}`}>
              প্রতিটি মিনি-টাস্ক সম্পন্ন করুন এবং +{REWARDS_CONFIG.COINS_PER_TASK} কয়েন (₹0.10) অর্জন করুন
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-extrabold whitespace-nowrap shrink-0">
            +{REWARDS_CONFIG.COINS_PER_TASK} Coins / Task
          </span>
        </div>

        {/* Task Switcher Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'checkin', label: 'Daily Check-In', bn: 'চেক-ইন', icon: CalendarCheck },
              { id: 'spin', label: 'Lucky Spin', bn: 'স্পিন হুইল', icon: RotateCw },
              { id: 'scratch', label: 'Scratch & Win', bn: 'স্ক্র্যাচ কার্ড', icon: Ticket },
              { id: 'read', label: 'Read & Earn', bn: 'পড়ে জিতুন', icon: BookOpen },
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

        {/* Task 1: Daily Check-In */}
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
                disabled={checkedInToday || isCoolingDown || busy}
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

        {/* Task 2: Lucky Spin */}
        {activeTab === 'spin' && (
          <div className={`rounded-2xl border p-5 flex flex-col items-center text-center space-y-4 ${innerBg}`}>
            <div className="relative flex flex-col items-center">
              {/* Top Pointer */}
              <div
                className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-amber-500 -mb-2 z-10 drop-shadow"
                aria-hidden="true"
              />
              {/* Wheel */}
              <div
                className="w-48 h-48 rounded-full border-4 border-white shadow-xl relative flex items-center justify-center overflow-hidden"
                style={{
                  background: conicGradient,
                  transform: `rotate(${spinAngle}deg)`,
                  transition: 'transform 2.4s cubic-bezier(0.17, 0.67, 0.24, 1)',
                }}
              >
                {SPIN_SEGMENTS.map((seg, idx) => {
                  const deg = idx * (360 / SPIN_SEGMENTS.length) + 30;
                  return (
                    <span
                      key={`${seg.label}-${idx}`}
                      className="absolute text-[10px] font-extrabold text-white drop-shadow"
                      style={{
                        transform: `rotate(${deg}deg) translateY(-60px)`,
                      }}
                    >
                      {seg.label}
                    </span>
                  );
                })}
                <div className="w-12 h-12 rounded-full bg-white text-[#00897B] font-extrabold text-[10px] flex items-center justify-center shadow-inner z-10 border-2 border-teal-100">
                  SPIN
                </div>
              </div>
            </div>

            {spinResultText && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-xs font-extrabold text-emerald-500">
                {spinResultText}
              </div>
            )}

            <button
              type="button"
              disabled={isCoolingDown || busy}
              onClick={() => void handleRunSpin()}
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
                  : isCoolingDown
                  ? `Cooldown: ${cooldownLeft}s`
                  : `Spin Loyalty Wheel (+${REWARDS_CONFIG.COINS_PER_TASK} Coins)`}
              </span>
            </button>
          </div>
        )}

        {/* Task 3: Scratch & Win */}
        {activeTab === 'scratch' && (
          <div className={`rounded-2xl border p-5 flex flex-col items-center text-center space-y-4 ${innerBg}`}>
            <div className="relative w-full max-w-xs h-36 rounded-2xl overflow-hidden shadow-md border-2 border-dashed border-teal-400 select-none touch-none">
              {/* Revealed Reward Underneath */}
              <div className="absolute inset-0 bg-gradient-to-br from-amber-100 to-teal-100 text-slate-900 flex flex-col items-center justify-center gap-1 p-4">
                <Coins className="w-8 h-8 text-amber-500" />
                <p className="text-xl font-black text-[#00695C]">
                  +{REWARDS_CONFIG.COINS_PER_TASK} Coins!
                </p>
                <p className="text-xs font-bold text-slate-700">
                  Loyalty Reward (₹0.10 INR)
                </p>
              </div>
              {/* Scratchable Canvas Layer */}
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
                  scratchRevealed ? 'pointer-events-none opacity-0 transition-opacity duration-300' : ''
                }`}
              />
            </div>

            <p className={`text-xs ${subText}`}>
              {scratchRevealed
                ? 'Card revealed! Tap below to credit coins to your wallet.'
                : `Scratch the card with your finger or mouse (${scratchProgress}% revealed).`}
            </p>

            <div className="flex items-center gap-2 w-full max-w-xs">
              <button
                type="button"
                disabled={!scratchRevealed || scratchClaimedThisRound || isCoolingDown || busy}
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
                onClick={paintScratchCard}
                className={`min-h-[46px] px-3.5 rounded-2xl border text-xs font-extrabold cursor-pointer ${
                  darkMode
                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-300 text-slate-700 hover:bg-white'
                }`}
              >
                New Card
              </button>
            </div>
          </div>
        )}

        {/* Task 4: Read & Earn (Bilingual Health Tips) */}
        {activeTab === 'read' && (
          <div className="space-y-3">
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
                    onClick={() => setReadTimer(REWARDS_CONFIG.TASK_COOLDOWN_SECONDS)}
                    className="w-full min-h-[44px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Start {REWARDS_CONFIG.TASK_COOLDOWN_SECONDS}s Reading Timer</span>
                  </button>
                )}

                {readTimer > 0 && (
                  <div className="w-full min-h-[44px] rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-500 text-xs font-extrabold flex items-center justify-center gap-2">
                    <Clock className="w-4 h-4 animate-pulse" />
                    <span>Keep reading... {readTimer}s left</span>
                  </div>
                )}

                {readCompleted && (
                  <button
                    type="button"
                    disabled={isCoolingDown || busy}
                    onClick={async () => {
                      const ok = await onCompleteTask('read_earn');
                      if (ok) {
                        setReadCompleted(false);
                        setReadTimer(0);
                      }
                    }}
                    className="w-full min-h-[44px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submittingTask === 'read_earn' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>
                      {isCoolingDown
                        ? `Wait ${cooldownLeft}s...`
                        : `Complete Read & Collect +${REWARDS_CONFIG.COINS_PER_TASK} Coins`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Policy-Safe Partner Highlight Button (Adsterra Direct Link Trigger) */}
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

      {/* ADSTERRA BANNER SLOT PLACEHOLDER */}
      {/* Paste your Adsterra Banner (320x50 or 300x250) <script> tag inside #adsterra-banner-slot */}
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

      {/* ADSTERRA SOCIAL BAR SLOT PLACEHOLDER */}
      {/* Paste your Adsterra Social Bar <script> tag inside #adsterra-social-bar (or keep in index.html) */}
      <div id={ADSTERRA_CONFIG.socialBarSlotId} aria-label="Sponsored widget slot" className="min-h-0" />
    </div>
  );
}
