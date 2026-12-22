import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Share2,
  UserPlus,
  Users,
} from 'lucide-react';
import { REWARDS_CONFIG, openExternalHttpsUrl } from '../../config/rewardsConfig';
import {
  RewardProfile,
  claimReferralAttribution,
} from '../../services/rewardsService';

interface ReferralCardProps {
  darkMode: boolean;
  user: User;
  profile: RewardProfile;
  hasClaimedReferral: boolean;
  onReferralClaimed: () => void;
  onShowToast: (msg: string) => void;
}

export function ReferralCard({
  darkMode,
  user,
  profile,
  hasClaimedReferral,
  onReferralClaimed,
  onShowToast,
}: ReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [applying, setApplying] = useState(false);

  const referralCount = profile.referralCount || 0;
  const required = REWARDS_CONFIG.MIN_REFERRALS_FOR_WITHDRAWAL;
  const alreadyUnlockedByWithdrawal = (profile.totalWithdrawnInr || 0) > 0;
  const unlocked = alreadyUnlockedByWithdrawal || referralCount >= required;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://docrxfind.app';
  const inviteLink = `${origin}/rewards?ref=${encodeURIComponent(user.uid)}`;

  const cardBg = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';
  const innerBg = darkMode ? 'bg-slate-950 border-slate-800' : 'bg-[#F5F7F8] border-[#E2E8F0]';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      onShowToast('Referral invite link copied!');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onShowToast('Could not copy automatically. Please copy the link manually.');
    }
  };

  const handleWhatsAppShare = () => {
    const text = `Join DocRxFind Rewards & Loyalty and earn coins daily! Sign up using my invite link: ${inviteLink}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    openExternalHttpsUrl(url);
  };

  const handleApplyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    setApplying(true);
    try {
      const res = await claimReferralAttribution(user, manualCode.trim());
      if (res === 'claimed') {
        onShowToast('Referral code applied! Thank you for joining via a friend.');
        setManualCode('');
        onReferralClaimed();
      } else if (res === 'already_claimed') {
        onShowToast('A referral code has already been applied to your account.');
        onReferralClaimed();
      } else {
        onShowToast('No account found for that referral code.');
      }
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not apply referral code.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <section className={`rounded-3xl border shadow-sm p-4 space-y-3.5 ${cardBg}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-[#00897B] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold leading-tight truncate">
              Refer &amp; Unlock Payouts / রেফার করুন
            </h3>
            <p className={`text-[11px] font-semibold ${subText}`}>
              শুধু ১ম বার টাকা তোলার জন্য ১ জনকে রেফার করতে হবে (তারপর স্থায়ীভাবে আনলকড)
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
            unlocked
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'bg-amber-500/15 text-amber-500'
          }`}
        >
          {unlocked && <CheckCircle2 className="w-3 h-3" />}
          <span>
            {alreadyUnlockedByWithdrawal
              ? 'Unlocked Forever'
              : `${referralCount} / ${required} (1st Only)`}
          </span>
        </span>
      </div>

      <div className={`rounded-2xl border p-3 space-y-2.5 ${innerBg}`}>
        <div className="space-y-1">
          <p className={`text-[10px] font-bold uppercase tracking-wide ${subText}`}>
            Your Invite Link (Share with friends)
          </p>
          <p className="text-[11px] font-mono break-all select-all">{inviteLink}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Invite Link'}</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share on WhatsApp</span>
          </button>
        </div>
      </div>

      {!hasClaimedReferral && (
        <form onSubmit={(e) => void handleApplyCode(e)} className="flex items-center gap-2">
          <div className="relative flex-1">
            <UserPlus className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${subText}`} />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Have a friend’s referral code? Paste here"
              className={`w-full min-h-[38px] pl-8 pr-3 rounded-xl border text-xs outline-none ${innerBg}`}
            />
          </div>
          <button
            type="submit"
            disabled={applying || !manualCode.trim()}
            className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Apply</span>
          </button>
        </form>
      )}
    </section>
  );
}
