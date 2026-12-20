import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Layers,
  Link2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_OFFERWALL_TEMPLATES,
  buildTrackingUrl,
} from '../../config/cpaConfig';
import type { OfferwallProvider } from '../../services/cpaService';

interface CpaOfferwallsTabProps {
  uid: string;
  offerwalls: OfferwallProvider[];
  onShowToast: (msg: string) => void;
}

export function CpaOfferwallsTab({
  uid,
  offerwalls,
  onShowToast,
}: CpaOfferwallsTabProps) {
  const displayWalls = useMemo(() => {
    const enabled = offerwalls.filter((w) => w.enabled);
    if (enabled.length > 0) return enabled;
    return DEFAULT_OFFERWALL_TEMPLATES.map((t) => ({
      ...t,
      createdAt: null,
      updatedAt: null,
    })) as OfferwallProvider[];
  }, [offerwalls]);

  const [selectedId, setSelectedId] = useState<string>(displayWalls[0]?.id ?? 'cpalead');
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (!displayWalls.some((w) => w.id === selectedId) && displayWalls[0]) {
      setSelectedId(displayWalls[0].id);
    }
  }, [displayWalls, selectedId]);

  const activeWall =
    displayWalls.find((w) => w.id === selectedId) ?? displayWalls[0];

  const liveIframeUrl = activeWall
    ? buildTrackingUrl(activeWall.iframeUrlTemplate, uid)
    : '';

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(true);
      onShowToast('Your tracking UID has been copied.');
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      onShowToast('Copy failed. Select your UID manually.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Tracking ID Strip */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Auto-Tracking Enabled (Zero Manual Review)</span>
          </p>
          <p className="text-xs text-slate-600">
            Your unique Firebase UID is automatically passed as{' '}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-[#0F2A56] font-mono text-[11px]">
              ?subid={'{uid}'}
            </code>{' '}
            to credit completed offers directly to your wallet.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyUid()}
          className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F2A56] text-[11px] font-mono font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <span className="truncate max-w-[130px]">{uid}</span>
          {copiedUid ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          ) : (
            <Copy className="w-3.5 h-3.5 shrink-0" />
          )}
        </button>
      </div>

      {/* Offerwall Provider Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {displayWalls.map((wall) => {
          const active = wall.id === activeWall?.id;
          const isConfigured = wall.iframeUrlTemplate.trim().startsWith('https://');
          return (
            <button
              key={wall.id}
              type="button"
              onClick={() => setSelectedId(wall.id)}
              className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                active
                  ? 'bg-[#0F2A56] border-[#0F2A56] text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-[#0F2A56]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold truncate">{wall.name}</span>
                {isConfigured && (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      active ? 'bg-emerald-300' : 'bg-emerald-500'
                    }`}
                    title="Live"
                  />
                )}
              </div>
              <p
                className={`text-[10px] font-semibold mt-0.5 truncate ${
                  active ? 'text-blue-100' : 'text-emerald-700'
                }`}
              >
                {wall.avgRewardLabel}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Offerwall Iframe Container */}
      {activeWall && (
        <section className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0F2A56] flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#0F2A56] truncate">
                    {activeWall.name} Offerwall
                  </h3>
                  {activeWall.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold whitespace-nowrap">
                      {activeWall.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate">{activeWall.tagline}</p>
              </div>
            </div>

            {liveIframeUrl && (
              <a
                href={liveIframeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F2A56] text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
              >
                <span className="hidden sm:inline">Full Screen</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {liveIframeUrl ? (
            <div className="w-full bg-slate-50">
              <iframe
                key={liveIframeUrl}
                src={liveIframeUrl}
                title={`${activeWall.name} Live Offerwall`}
                className="w-full min-h-[620px] border-0"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                loading="lazy"
              />
            </div>
          ) : (
            <div className="p-8 sm:p-12 text-center space-y-3 bg-slate-50/70">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-white border border-slate-200 text-[#0F2A56] flex items-center justify-center shadow-xs">
                <Link2 className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h4 className="text-sm font-extrabold text-[#0F2A56]">
                  {activeWall.name} is ready to connect
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Paste your {activeWall.name} Offerwall iframe URL in{' '}
                  <strong className="text-[#0F2A56]">/admin → Offerwalls &amp; Tasks</strong>. We automatically inject{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px]">
                    ?subid={'{uid}'}
                  </code>{' '}
                  for every logged-in user.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                <Zap className="w-3.5 h-3.5" />
                <span>Automated S2S Postback URL ready in Admin Console</span>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
