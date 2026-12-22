import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  Globe2,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getPartnerOffersByCategory } from '../../config/partnerOffersCatalog';
import {
  buildOfferTrackingUrl,
  formatInr,
  openExternalHttpsUrl,
} from '../../config/rewardsConfig';
import {
  OfferCategory,
  OfferSubmission,
  OfferTask,
  RewardProfile,
  submitOfferCompletion,
} from '../../services/rewardsService';

interface OffersTaskSectionProps {
  darkMode: boolean;
  category: OfferCategory;
  user: User;
  profile: RewardProfile;
  offers: OfferTask[];
  submissions: OfferSubmission[];
  vpnBlocked: boolean;
  onShowToast: (msg: string) => void;
}

export function OffersTaskSection({
  darkMode,
  category,
  user,
  profile,
  offers,
  submissions,
  vpnBlocked,
  onShowToast,
}: OffersTaskSectionProps) {
  const [proofByOffer, setProofByOffer] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [expandedClaimId, setExpandedClaimId] = useState<string | null>(null);

  const isInstall = category === 'install';
  const filteredOffers = offers.filter((o) => o.category === category);
  const filteredSubs = submissions.filter((s) => s.category === category);
  const partnerCatalog = getPartnerOffersByCategory(category);

  const innerBg = darkMode ? 'bg-slate-950 border-slate-800' : 'bg-[#F5F7F8] border-[#E2E8F0]';
  const subText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const inputBg = darkMode
    ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 focus:border-teal-400'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-[#00897B]';

  const handleStartOffer = (offer: OfferTask) => {
    if (vpnBlocked) {
      onShowToast('Please turn off VPN / Proxy before starting offers.');
      return;
    }
    const trackingUrl = buildOfferTrackingUrl(offer.trackingUrl, user.uid);
    if (!trackingUrl || !openExternalHttpsUrl(trackingUrl)) {
      onShowToast('Offer tracking link is invalid or unavailable right now.');
      return;
    }
    setExpandedClaimId(offer.id);
    onShowToast('Offer opened! Complete the steps, then submit your claim below.');
  };

  const handleSubmitClaim = async (offer: OfferTask) => {
    if (vpnBlocked) {
      onShowToast('Please turn off VPN / Proxy before claiming rewards.');
      return;
    }
    setSubmittingId(offer.id);
    try {
      await submitOfferCompletion(user, profile, offer, proofByOffer[offer.id] || '');
      setProofByOffer((prev) => ({ ...prev, [offer.id]: '' }));
      setExpandedClaimId(null);
      onShowToast(
        `Claim submitted for "${offer.title}"! Reward (${formatInr(
          offer.userRewardInr
        )}) will be credited after verification.`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Could not submit claim.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-3.5 flex items-start gap-2.5 ${innerBg}`}>
        <div className="w-9 h-9 rounded-xl bg-[#00897B]/15 text-[#00897B] flex items-center justify-center shrink-0">
          {isInstall ? <Download className="w-4 h-4" /> : <ClipboardList className="w-4 h-4" />}
        </div>
        <div className="min-w-0">
          <h4 className="text-xs font-extrabold">
            {isInstall
              ? 'Install & Earn Partner Apps / অ্যাপ ইনস্টল করে আয়'
              : 'Mini Tasks & Micro-Offers / মিনি টাস্ক'}
          </h4>
          <p className={`text-[11px] leading-relaxed mt-0.5 ${subText}`}>
            {isInstall
              ? 'Complete verified app installs and earn your exact INR reward directly in your wallet (40% share credited after advertiser verification).'
              : 'Complete quick partner tasks and earn verified INR rewards directly in your wallet (credited after verification).'}
          </p>
        </div>
      </div>

      {vpnBlocked && (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs font-bold text-rose-500 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Disable VPN / Proxy to start or claim offers.</span>
        </div>
      )}

      {filteredOffers.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className={`text-[11px] font-extrabold uppercase tracking-wide ${subText}`}>
              Active Tracked Campaigns ({filteredOffers.length})
            </p>
            <span className="text-[10px] font-bold text-emerald-500 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> In-Wallet Payout
            </span>
          </div>
          {filteredOffers.map((offer) => {
            const isExpanded = expandedClaimId === offer.id;
            const isBusy = submittingId === offer.id;
            return (
              <article
                key={offer.id}
                className={`rounded-2xl border p-4 space-y-3 ${innerBg}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h5 className="text-sm font-extrabold leading-tight">{offer.title}</h5>
                    <p className={`text-xs leading-relaxed ${subText}`}>{offer.description}</p>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-right shrink-0">
                    <p className="text-[10px] font-bold uppercase leading-none">Earn</p>
                    <p className="text-sm font-black font-mono leading-tight mt-0.5">
                      {formatInr(offer.userRewardInr)}
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2 text-[11px] font-semibold leading-relaxed ${
                    darkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="font-extrabold text-[#00897B] mr-1">Steps:</span>
                  {offer.steps}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={vpnBlocked}
                    onClick={() => handleStartOffer(offer)}
                    className="flex-1 min-w-[140px] min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{isInstall ? 'Install App' : 'Start Task'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={vpnBlocked}
                    onClick={() => setExpandedClaimId(isExpanded ? null : offer.id)}
                    className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-extrabold cursor-pointer disabled:opacity-50 ${
                      darkMode
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-700 hover:bg-white'
                    }`}
                  >
                    {isExpanded ? 'Hide Claim Form' : 'Submit Proof'}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-1 space-y-2">
                    <input
                      type="text"
                      value={proofByOffer[offer.id] || ''}
                      onChange={(e) =>
                        setProofByOffer((prev) => ({ ...prev, [offer.id]: e.target.value }))
                      }
                      maxLength={300}
                      placeholder="Optional proof: registered email, username, or completion note"
                      className={`w-full min-h-[40px] px-3 rounded-xl border text-xs outline-none ${inputBg}`}
                    />
                    <button
                      type="button"
                      disabled={isBusy || vpnBlocked}
                      onClick={() => void handleSubmitClaim(offer)}
                      className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>
                        Submit Claim for Verification ({formatInr(offer.userRewardInr)})
                      </span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Real India-Friendly Partner Networks Catalog (Always Available) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className={`text-[11px] font-extrabold uppercase tracking-wide flex items-center gap-1.5 ${subText}`}>
            <Globe2 className="w-3.5 h-3.5 text-[#00897B]" />
            <span>
              {isInstall
                ? `Verified App Install Networks (${partnerCatalog.length})`
                : `Verified Micro-Task & Survey Networks (${partnerCatalog.length})`}
            </span>
          </p>
          <span className="text-[10px] font-bold text-[#00897B]">
            Real Official Platforms
          </span>
        </div>

        <p className={`text-[11px] leading-relaxed ${subText}`}>
          {isInstall
            ? 'Explore real Indian & global CPI/CPA app install networks below. Disable VPN before installing any app so conversions track accurately.'
            : 'Explore real India-friendly micro-task & paid survey platforms below. Complete tasks cleanly without VPN for verified rewards.'}
        </p>

        <div className="space-y-2.5">
          {partnerCatalog.map((partner) => (
            <article
              key={partner.id}
              className={`rounded-2xl border p-4 space-y-2.5 transition-colors ${innerBg}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-[#00897B]/15 text-[#00897B] text-[10px] font-extrabold">
                      {partner.networkName}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        darkMode ? 'bg-slate-800 text-slate-300' : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {partner.payoutType}
                    </span>
                  </div>
                  <h5 className="text-sm font-extrabold leading-tight">{partner.title}</h5>
                  <p className={`text-[11px] leading-relaxed ${subText}`}>
                    {partner.description}
                  </p>
                  <p className={`text-[11px] leading-relaxed opacity-90 ${subText}`}>
                    {partner.descriptionBn}
                  </p>
                </div>

                <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300 text-right shrink-0">
                  <p className="text-[9px] font-bold uppercase leading-none">Est. 40% Share</p>
                  <p className="text-sm font-black font-mono leading-tight mt-0.5">
                    {formatInr(partner.split.userRewardInr)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {partner.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      darkMode ? 'bg-slate-900 text-slate-400 border border-slate-800' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <button
                type="button"
                disabled={vpnBlocked}
                onClick={() => {
                  if (vpnBlocked) {
                    onShowToast('Please turn off VPN / Proxy before opening partner platforms.');
                    return;
                  }
                  const ok = openExternalHttpsUrl(partner.officialUrl);
                  if (ok) {
                    onShowToast(`Opening ${partner.networkName} official site...`);
                  }
                }}
                className="w-full min-h-[40px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>
                  {isInstall ? `Open ${partner.networkName} Offers` : `Start on ${partner.networkName}`}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      </div>

      {filteredSubs.length > 0 && (
        <div className="space-y-2 pt-1">
          <p className={`text-[11px] font-extrabold uppercase tracking-wide ${subText}`}>
            Your Recent Claims ({filteredSubs.length})
          </p>
          <div className="space-y-1.5">
            {filteredSubs.slice(0, 8).map((sub) => (
              <div
                key={sub.id}
                className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${innerBg}`}
              >
                <div className="min-w-0">
                  <p className="font-bold truncate">{sub.offerTitle}</p>
                  <p className={`text-[10px] font-mono ${subText}`}>
                    Reward: {formatInr(sub.userRewardInr)}
                    {sub.adminNote ? ` · ${sub.adminNote}` : ''}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    sub.status === 'Approved'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : sub.status === 'Rejected'
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'bg-amber-500/15 text-amber-500'
                  }`}
                >
                  {sub.status === 'Approved' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : sub.status === 'Rejected' ? (
                    <XCircle className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {sub.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
