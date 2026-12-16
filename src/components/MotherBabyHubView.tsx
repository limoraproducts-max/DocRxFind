import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Baby,
  Calendar,
  CheckCircle2,
  Heart,
  Phone,
  ShieldCheck,
  Syringe,
  Utensils,
} from 'lucide-react';
import {
  BABY_GROWTH_CHART,
  CHILD_VACCINATION_SCHEDULE,
  PREGNANCY_TRIMESTERS,
} from '../data/superAppData';
import type { DepartmentSlug } from '../data/doctorsKhojData';
import { Medical3DIcon } from './Medical3DIcon';

type MotherBabyTab = 'vaccines' | 'growth' | 'pregnancy';

interface MotherBabyHubViewProps {
  babyDob: string;
  onChangeBabyDob: (dob: string) => void;
  completedVaccineIds: string[];
  onToggleVaccine: (id: string) => void;
  onOpenDepartment: (deptId: DepartmentSlug) => void;
  onBack: () => void;
}

function addDaysFormatted(baseDateStr: string, offsetDays: number): string {
  const base = new Date(baseDateStr);
  if (Number.isNaN(base.getTime())) return 'Set Birth Date';
  const due = new Date(base.getTime() + offsetDays * 86400000);
  return due.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function MotherBabyHubView({
  babyDob,
  onChangeBabyDob,
  completedVaccineIds,
  onToggleVaccine,
  onOpenDepartment,
  onBack,
}: MotherBabyHubViewProps) {
  const [activeTab, setActiveTab] = useState<MotherBabyTab>('vaccines');
  const [vacFilter, setVacFilter] = useState<'all' | 'govt_free' | 'optional_private'>('all');
  const [trimesterId, setTrimesterId] = useState<'t1' | 't2' | 't3'>('t1');

  const filteredVaccines = useMemo(() => {
    if (vacFilter === 'all') return CHILD_VACCINATION_SCHEDULE;
    return CHILD_VACCINATION_SCHEDULE.filter((v) => v.category === vacFilter);
  }, [vacFilter]);

  const completedCount = completedVaccineIds.length;
  const totalCount = CHILD_VACCINATION_SCHEDULE.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  const selectedTrimester =
    PREGNANCY_TRIMESTERS.find((t) => t.id === trimesterId) ?? PREGNANCY_TRIMESTERS[0];

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Header */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 space-y-3">
          <div className="flex items-center gap-3">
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
                Mother &amp; Baby Care Hub | মা ও শিশু যত্ন
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                Vaccination Calendar · Growth &amp; Feeding · Pregnancy Guide
              </p>
            </div>
          </div>

          {/* 3-Tab Switcher */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('vaccines')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                activeTab === 'vaccines'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold leading-tight truncate">Vaccines</p>
              <p className="text-[10px] font-bold opacity-85 truncate">টিকা ক্যালেন্ডার</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('growth')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                activeTab === 'growth'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold leading-tight truncate">Baby Growth</p>
              <p className="text-[10px] font-bold opacity-85 truncate">বৃদ্ধি ও খাদ্য</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pregnancy')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                activeTab === 'pregnancy'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold leading-tight truncate">Pregnancy</p>
              <p className="text-[10px] font-bold opacity-85 truncate">গর্ভাবস্থা যত্ন</p>
            </button>
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {/* TAB 1: INTERACTIVE CHILD VACCINATION CALENDAR (Birth to 12 Years) */}
        {activeTab === 'vaccines' && (
          <>
            <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <Medical3DIcon icon={Syringe} theme="sky" size="md" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Child Vaccination Calculator (0–12 Years)
                  </h2>
                  <p className="text-xs font-bold text-[#00897B]">
                    শিশুর জন্ম তারিখ দিলে প্রতিটি টিকার সঠিক তারিখ দেখাবে
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#00897B]" />
                    <span>Baby&apos;s Date of Birth (শিশুর জন্ম তারিখ)</span>
                  </span>
                  <input
                    type="date"
                    value={babyDob}
                    onChange={(e) => onChangeBabyDob(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-sm font-bold text-slate-900 font-mono"
                  />
                </label>

                <div className="rounded-xl bg-[#E0F2F1]/65 border border-[#B2DFDB] p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#00695C]">
                    <span>Completed (সম্পন্ন টিকা)</span>
                    <span className="font-mono tabular-nums">
                      {completedCount}/{totalCount} ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white overflow-hidden">
                    <div
                      className="h-full bg-[#00897B] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Filter */}
              <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All Vaccines (সব টিকা)' },
                    { id: 'govt_free', label: 'Govt. Free (সরকারি ফ্রি)' },
                    { id: 'optional_private', label: 'Private Optional (অপশনাল)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVacFilter(item.id)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border cursor-pointer whitespace-nowrap transition-colors ${
                      vacFilter === item.id
                        ? 'bg-[#00897B] border-[#00897B] text-white'
                        : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700 hover:border-[#00897B]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Vaccination Timeline Cards */}
            <div className="space-y-3">
              {filteredVaccines.map((vac) => {
                const done = completedVaccineIds.includes(vac.id);
                const dueDate = addDaysFormatted(babyDob, vac.offsetDays);

                return (
                  <article
                    key={vac.id}
                    className={`bg-white rounded-2xl border p-4 space-y-2.5 transition-colors ${
                      done ? 'border-emerald-300 bg-emerald-50/25' : 'border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[11px] font-bold text-[#00897B]">
                          {vac.ageLabelEn} ({vac.ageLabelBn}) ·{' '}
                          {vac.category === 'govt_free'
                            ? 'Govt. Free (বিনামূল্যে)'
                            : 'Private Optional'}
                        </p>
                        <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                          {vac.vaccinesEn}
                        </h3>
                        <p className="text-xs font-bold text-slate-700">{vac.vaccinesBn}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-[10px] font-bold text-slate-500">Due Date</p>
                        <p className="text-xs font-extrabold text-slate-900 font-mono tabular-nums">
                          {dueDate}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-900">Protects against:</strong>{' '}
                      {vac.protectsAgainst}
                    </p>
                    <p className="text-xs font-medium text-[#00695C]">{vac.noteBn}</p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onToggleVaccine(vac.id)}
                        className={`min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{done ? 'Completed ✓ (সম্পন্ন)' : 'Mark Completed (হয়ে গেছে)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenDepartment('pediatrics')}
                        className="min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#00897B] hover:bg-[#F5F7F8] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Pediatrician</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* TAB 2: BABY GROWTH & FEEDING CHART */}
        {activeTab === 'growth' && (
          <div className="space-y-3.5">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-center gap-3">
              <Medical3DIcon icon={Baby} theme="sky" size="md" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  WHO Baby Growth &amp; Feeding Chart
                </h2>
                <p className="text-xs font-bold text-[#00897B]">
                  শিশুর ওজন, উচ্চতা ও বয়স অনুযায়ী সঠিক খাবার (০ মাস – ৩ বছর)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {BABY_GROWTH_CHART.map((stage) => (
                <article
                  key={stage.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {stage.ageRangeEn}
                      </h3>
                      <p className="text-xs font-bold text-[#00897B]">{stage.ageRangeBn}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-xs font-extrabold text-slate-900">Wt: {stage.weightRange}</p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        Ht: {stage.heightRange}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 space-y-1.5">
                    <p className="text-xs font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-[#00897B]" />
                      <span>Feeding Guide (খাবার নির্দেশিকা)</span>
                    </p>
                    <p className="text-xs font-semibold text-slate-800">{stage.feedingGuideBn}</p>
                    <p className="text-[11px] text-slate-600">{stage.feedingGuideEn}</p>
                  </div>

                  <p className="text-xs font-medium text-[#00695C]">
                    <strong className="text-slate-900">Milestones (বিকাশ):</strong>{' '}
                    {stage.milestoneBn}
                  </p>
                </article>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onOpenDepartment('pediatrics')}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Book a Pediatrician (শিশু বিশেষজ্ঞ দেখান)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 3: PREGNANCY WEEK-BY-WEEK CARE & WARNING SIGNS */}
        {activeTab === 'pregnancy' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Medical3DIcon icon={Heart} theme="rose" size="md" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Pregnancy Week-by-Week Care Guide
                  </h2>
                  <p className="text-xs font-bold text-[#00897B]">
                    গর্ভাবস্থার ৯ মাসের পরীক্ষা, পুষ্টি ও বিপদ সংকেত
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {PREGNANCY_TRIMESTERS.map((tri) => {
                  const active = tri.id === trimesterId;
                  return (
                    <button
                      key={tri.id}
                      type="button"
                      onClick={() => setTrimesterId(tri.id)}
                      className={`min-h-[46px] px-2 py-1.5 rounded-xl border text-center cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#00897B] border-[#00897B] text-white'
                          : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-800 hover:border-[#00897B]'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{tri.titleEn}</p>
                      <p className={`text-[10px] font-bold ${active ? 'text-teal-100' : 'text-[#00897B]'}`}>
                        {tri.titleBn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <article className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  {selectedTrimester.titleEn} · {selectedTrimester.titleBn}
                </h3>
                <span className="text-xs font-bold text-[#00897B] font-mono">
                  {selectedTrimester.weeks}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#00897B]" />
                  <span>Essential Scans &amp; Checkups (প্রয়োজনীয় পরীক্ষা)</span>
                </p>
                <ul className="space-y-1.5">
                  {selectedTrimester.keyCheckupsEn.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-xs font-medium text-slate-700 bg-[#F5F7F8] rounded-xl px-3 py-2 border border-[#E2E8F0]"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#00695C]">
                  Daily Diet &amp; Care (প্রতিদিনের যত্ন ও খাবার):
                </p>
                <ul className="space-y-1.5">
                  {selectedTrimester.careAndDietBn.map((tip, idx) => (
                    <li
                      key={idx}
                      className="text-xs font-semibold text-slate-800 flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-2">
                <p className="text-xs font-extrabold text-[#E53935] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Emergency Warning Signs (তাৎক্ষণিক বিপদ সংকেত)</span>
                </p>
                <ul className="space-y-1">
                  {selectedTrimester.warningSignsBn.map((warn, idx) => (
                    <li key={idx} className="text-xs font-bold text-red-950">
                      • {warn}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenDepartment('gynecology')}
                  className="min-h-[46px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Consult Gynecologist (স্ত্রীরোগ বিশেষজ্ঞ)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="tel:102"
                  className="min-h-[46px] px-4 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call 102 Free Maternity Ambulance</span>
                </a>
              </div>
            </article>
          </div>
        )}
      </div>
    </div>
  );
}
