import { ExternalLink, Play, ShieldCheck } from 'lucide-react';

const SMART_LIFE_YOUTUBE_URL =
  'https://youtube.com/@smartlifebanglaofficial?si=yJiz_bcFVOmV8yfz';

interface AdBannerSlotProps {
  /** AdSense / AdMob slot identifier for production monetization */
  slotId: string;
  variant?: 'youtube' | 'health_checkup';
  onSecondaryAction?: () => void;
}

/**
 * Clean, non-intrusive, policy-safe AdSense / AdMob-ready responsive banner slot.
 * Clearly marked as Sponsored / Advertisement and never positioned over navigation bars.
 */
export function AdBannerSlot({
  slotId,
  variant = 'youtube',
  onSecondaryAction,
}: AdBannerSlotProps) {
  const isYouTube = variant === 'youtube';

  return (
    <aside
      aria-label="Sponsored Advertisement"
      data-ad-slot={slotId}
      className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
        <span>
          Sponsored · Advertisement{' '}
          {isYouTube ? '· Smart Life Bangla Official' : '· NABL Diagnostic Partner'}
        </span>
        <span className="font-mono text-[10px] text-slate-400">AdSense / AdMob Ready</span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isYouTube ? 'bg-[#E53935] text-white' : 'bg-[#E3F2FD] text-blue-700'
            }`}
          >
            {isYouTube ? (
              <Play className="w-5 h-5 fill-white" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-extrabold text-slate-900 leading-snug">
              {isYouTube
                ? 'Smart Life Bangla Official — Daily Health Tips'
                : 'Home Blood Collection · Full Body Panel ₹699'}
            </p>
            <p className="text-xs font-bold text-[#00897B]">
              {isYouTube
                ? 'বাংলায় প্রতিদিনের স্বাস্থ্য ও স্মার্ট লাইফস্টাইল গাইড'
                : 'বাড়ি থেকে ফ্রি ব্লাড স্যাম্পল কালেকশন · NABL ল্যাব'}
            </p>
          </div>
        </div>

        {isYouTube ? (
          <a
            href={SMART_LIFE_YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
          >
            <span>Watch</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold cursor-pointer shrink-0 whitespace-nowrap transition-colors"
          >
            View Prices
          </button>
        )}
      </div>
    </aside>
  );
}
