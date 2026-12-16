import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Play, Sparkles, X } from 'lucide-react';

const SMART_LIFE_YOUTUBE_URL =
  'https://youtube.com/@smartlifebanglaofficial?si=yJiz_bcFVOmV8yfz';

interface RewardedAdModalProps {
  open: boolean;
  rewardTitleEn: string;
  rewardTitleBn: string;
  onClose: () => void;
  onUnlockComplete: () => void;
}

export function RewardedAdModal({
  open,
  rewardTitleEn,
  rewardTitleBn,
  onClose,
  onUnlockComplete,
}: RewardedAdModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(5);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [open]);

  if (!open) return null;

  const progressPct = ((5 - secondsLeft) / 5) * 100;
  const readyToUnlock = secondsLeft === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored Health Ad Reward"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl overflow-hidden">
        {/* Teal Header */}
        <div className="bg-[#00897B] text-white px-5 py-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-teal-100">
              Sponsored Health Partner (Rewarded Ad)
            </p>
            <h2 className="text-base font-extrabold leading-tight truncate">{rewardTitleEn}</h2>
            <p className="text-xs font-semibold text-teal-50 truncate">{rewardTitleBn}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad modal"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sponsor Spotlight Body */}
        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E53935] text-white flex items-center justify-center shrink-0">
                <Play className="w-6 h-6 fill-white" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-bold text-slate-500">
                  Featured Bengali Wellness Channel · Ad
                </p>
                <p className="text-sm font-extrabold text-slate-900">
                  Smart Life Bangla Official (@smartlifebanglaofficial)
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  বাংলায় প্রতিদিনের স্বাস্থ্য টিপস, সঠিক খাদ্যাভ্যাস ও স্মার্ট লাইফস্টাইল গাইড
                  দেখুন একদম বিনামূল্যে।
                </p>
              </div>
            </div>

            <a
              href={SMART_LIFE_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#E53935] text-xs font-extrabold text-[#E53935] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Visit Smart Life Bangla on YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Countdown Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600">
                {readyToUnlock
                  ? 'Reward unlocked! (ফ্রি রিপোর্ট আনলক হয়েছে)'
                  : 'Unlocking free Bengali analysis...'}
              </span>
              <span className="font-mono tabular-nums text-[#00897B]">
                {readyToUnlock ? 'Ready ✓' : `${secondsLeft}s`}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-[#00897B] transition-all duration-700 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={!readyToUnlock}
            onClick={onUnlockComplete}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:bg-slate-300 disabled:text-slate-600 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {readyToUnlock ? (
              <>
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Unlock Full Bengali Analysis (ফ্রি রিপোর্ট দেখুন)</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Please wait {secondsLeft}s... (অপেক্ষা করুন)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
