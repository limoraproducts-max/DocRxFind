import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HeartHandshake,
  Phone,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  FIRST_AID_PROTOCOLS,
  SAFE_HOME_REMEDIES,
} from '../data/superAppData';
import { Medical3DIcon } from './Medical3DIcon';

interface FirstAidHubViewProps {
  onBack: () => void;
  onOpenEmergencySos: () => void;
}

export function FirstAidHubView({ onBack, onOpenEmergencySos }: FirstAidHubViewProps) {
  const [tab, setTab] = useState<'first_aid' | 'home_care'>('first_aid');
  const [selectedProtocolId, setSelectedProtocolId] = useState(FIRST_AID_PROTOCOLS[0].id);

  const activeProtocol =
    FIRST_AID_PROTOCOLS.find((p) => p.id === selectedProtocolId) ?? FIRST_AID_PROTOCOLS[0];

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Header */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to Home"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                  24/7 First Aid &amp; Home Care
                </h1>
                <p className="text-xs font-semibold text-teal-100 truncate">
                  প্রাথমিক চিকিৎসা ও নিরাপদ ঘরোয়া উপায়
                </p>
              </div>
            </div>

            <a
              href="tel:108"
              className="min-h-[38px] px-3 rounded-full bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>108</span>
            </a>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setTab('first_aid')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                tab === 'first_aid'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold">Emergency First Aid</p>
              <p className="text-[10px] font-bold opacity-85">জরুরি প্রাথমিক চিকিৎসা</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('home_care')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                tab === 'home_care'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold">Safe Home Remedies</p>
              <p className="text-[10px] font-bold opacity-85">ঘরোয়া উপায় (ছোট সমস্যা)</p>
            </button>
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {tab === 'first_aid' ? (
          <>
            {/* Protocol Selector */}
            <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar pb-1">
              {FIRST_AID_PROTOCOLS.map((proto) => {
                const active = proto.id === selectedProtocolId;
                return (
                  <button
                    key={proto.id}
                    type="button"
                    onClick={() => setSelectedProtocolId(proto.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#E53935] border-[#E53935] text-white shadow-xs'
                        : 'bg-white border-[#E2E8F0] text-slate-900 hover:border-[#E53935]'
                    }`}
                  >
                    <p className="text-xs font-extrabold whitespace-nowrap">{proto.titleEn}</p>
                    <p
                      className={`text-[10px] font-bold whitespace-nowrap ${
                        active ? 'text-red-100' : 'text-[#00897B]'
                      }`}
                    >
                      {proto.titleBn}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Emergency Protocol Card */}
            <article className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Medical3DIcon icon={ShieldAlert} theme="coral" size="md" />
                  <div>
                    <p className="text-[11px] font-extrabold text-[#E53935]">
                      {activeProtocol.urgencyLabel}
                    </p>
                    <h2 className="text-base font-extrabold text-slate-900">
                      {activeProtocol.titleEn} | {activeProtocol.titleBn}
                    </h2>
                  </div>
                </div>
              </div>

              {/* WHAT TO DO (Green) */}
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>WHAT TO DO IMMEDIATELY (সাথে সাথে কী করবেন)</span>
                </p>
                <ol className="space-y-2.5">
                  {activeProtocol.doSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 font-mono">
                        {idx + 1}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-xs font-extrabold text-emerald-950 leading-relaxed">
                          {step.bn}
                        </p>
                        <p className="text-[11px] font-medium text-emerald-900 leading-relaxed">
                          {step.en}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* WHAT NOT TO DO (Red) */}
              <div className="rounded-2xl bg-red-50 border border-red-200 p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-[#E53935] flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>WHAT NOT TO DO (ভুলেও এই ভুলগুলো করবেন না)</span>
                </p>
                <ul className="space-y-2">
                  {activeProtocol.dontSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="text-xs font-extrabold text-red-950 leading-relaxed">
                          {step.bn}
                        </p>
                        <p className="text-[11px] font-medium text-red-900 leading-relaxed">
                          {step.en}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href="tel:108"
                  className="min-h-[46px] px-4 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call 108 Free Ambulance (অ্যাম্বুলেন্স)</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenEmergencySos}
                  className="min-h-[46px] px-4 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Nearest 24×7 Emergency Hospitals</span>
                </button>
              </div>
            </article>
          </>
        ) : (
          <div className="space-y-3.5">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-center gap-3">
              <Medical3DIcon icon={HeartHandshake} theme="emerald" size="md" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Doctor-Verified Safe Home Remedies
                </h2>
                <p className="text-xs font-bold text-[#00897B]">
                  ছোটখাটো সমস্যায় নিরাপদ ঘরোয়া পরিচর্যা ও কখন ডাক্তার দেখাবেন
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {SAFE_HOME_REMEDIES.map((rem) => (
                <article
                  key={rem.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                >
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">{rem.issueEn}</h3>
                    <p className="text-xs font-bold text-[#00897B]">{rem.issueBn}</p>
                  </div>
                  <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 space-y-1">
                    <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                      {rem.remedyBn}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{rem.remedyEn}</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-[11px] font-bold text-amber-950">{rem.seeDoctorWhenBn}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
