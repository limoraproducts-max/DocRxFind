import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Megaphone,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ADSTERRA_CONFIG,
  REWARDS_CONFIG,
  triggerAdsterraDirectLink,
} from '../../config/rewardsConfig';

export type AdGatePurpose = 'scratch_unlock' | 'read_claim';

interface AdGateModalProps {
  open: boolean;
  darkMode: boolean;
  purpose: AdGatePurpose | null;
  onCancel: () => void;
  onComplete: () => void | Promise<void>;
}

export function AdGateModal({
  open,
  darkMode,
  purpose,
  onCancel,
  onComplete,
}: AdGateModalProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(REWARDS_CONFIG.AD_GATE_SECONDS);
  const [adOpened, setAdOpened] = useState(false);
  const [completing, setCompleting] = useState(false);

  const hasDirectLink =
    ADSTERRA_CONFIG.directLinkUrl.trim().length > 0 &&
    ADSTERRA_CONFIG.directLinkUrl.trim().startsWith('https://');

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(REWARDS_CONFIG.AD_GATE_SECONDS);
    setAdOpened(false);
    setCompleting(false);

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [open, purpose]);

  if (!open || !purpose) return null;

  const isUnlocked = secondsLeft === 0;
  const elapsed = REWARDS_CONFIG.AD_GATE_SECONDS - secondsLeft;
  const progressPct = Math.min(
    100,
    Math.round((elapsed / REWARDS_CONFIG.AD_GATE_SECONDS) * 100)
  );

  const isScratch = purpose === 'scratch_unlock';
  const titleEn = isScratch
    ? 'Sponsored Break: Unlock Scratch Card'
    : 'Sponsored Break: Claim Read Reward';
  const titleBn = isScratch
    ? 'বিজ্ঞাপন দেখুন: স্ক্র্যাচ কার্ড আনলক করুন'
    : 'বিজ্ঞাপন দেখুন: রিড রিওয়ার্ড ক্লেইম করুন';
  const actionLabel = isScratch
    ? 'Unlock Scratch Card Now'
    : `Claim +${REWARDS_CONFIG.COINS_PER_TASK} Coins Now`;

  const modalBg = darkMode
    ? 'bg-slate-900 border-slate-700 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';

  const handleOpenSponsor = () => {
    const triggered = triggerAdsterraDirectLink();
    if (triggered) {
      setAdOpened(true);
    }
  };

  const handleContinue = async () => {
    if (!isUnlocked || completing) return;
    setCompleting(true);
    try {
      await onComplete();
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-gate-title"
    >
      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${modalBg}`}
      >
        <div className="px-5 py-4 border-b border-slate-500/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="ad-gate-title" className="text-sm font-extrabold leading-tight truncate">
                {titleEn}
              </h3>
              <p className={`text-[11px] font-semibold truncate ${subText}`}>{titleBn}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close ad screen"
            className="w-8 h-8 rounded-xl hover:bg-slate-500/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                {isUnlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Clock className="w-4 h-4 text-amber-500 animate-pulse" />
                )}
                <span>
                  {isUnlocked
                    ? 'Sponsored view completed!'
                    : `Viewing sponsored break (${secondsLeft}s left)...`}
                </span>
              </span>
              <span className="font-mono font-black">{progressPct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-500/20 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isUnlocked ? 'bg-emerald-500' : 'bg-gradient-to-r from-amber-400 to-[#00897B]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div
            id={ADSTERRA_CONFIG.interstitialSlotId}
            className={`rounded-2xl border-2 border-dashed min-h-[150px] p-4 flex flex-col items-center justify-center text-center gap-2.5 ${
              darkMode
                ? 'border-slate-700 bg-slate-950 text-slate-300'
                : 'border-slate-300 bg-[#F5F7F8] text-slate-700'
            }`}
          >
            <Sparkles className="w-6 h-6 text-[#00897B]" />
            <div className="space-y-0.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-500">
                Sponsored Partner Content
              </p>
              <p className="text-xs font-bold">
                Supports free DocRxFind doctor discovery &amp; loyalty rewards.
              </p>
              <p className={`text-[10px] ${subText}`}>
                বিজ্ঞাপনটি DocRxFind-কে সবার জন্য ফ্রি রাখতে সাহায্য করে।
              </p>
            </div>

            {hasDirectLink && (
              <button
                type="button"
                onClick={handleOpenSponsor}
                className="mt-1 min-h-[38px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{adOpened ? 'Sponsor Opened — View Again' : 'Open Sponsored Offer'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className={`flex items-center gap-2 text-[11px] font-semibold ${subText}`}>
            <ShieldCheck className="w-4 h-4 text-[#00897B] shrink-0" />
            <span>
              {isScratch
                ? 'Once the timer ends, your scratch card unlocks immediately.'
                : 'Once the timer ends, tap below to credit +10 Loyalty Coins to your wallet.'}
            </span>
          </div>

          <button
            type="button"
            disabled={!isUnlocked || completing}
            onClick={() => void handleContinue()}
            className="w-full min-h-[48px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            {isUnlocked ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Clock className="w-4 h-4" />
            )}
            <span>
              {completing
                ? 'Processing...'
                : isUnlocked
                ? actionLabel
                : `Please wait ${secondsLeft}s...`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
