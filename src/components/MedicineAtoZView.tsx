import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Download,
  Loader2,
  Mic,
  MicOff,
  Pill,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { getDepartmentById, type DepartmentSlug } from '../data/doctorsKhojData';
import {
  COMPREHENSIVE_MEDICINE_CATALOG,
  DISEASE_QUICK_FILTERS,
  searchMedicinesByDiseaseOrName,
  type DiseaseMedicineEntry,
} from '../data/medicineDiseaseCatalog';
import { useBengaliVoiceSearch } from '../hooks/useBengaliVoiceSearch';
import { Medical3DIcon } from './Medical3DIcon';
import { RewardedAdModal } from './RewardedAdModal';

interface AiMedicineSuggestionItem {
  genericComposition: string;
  indianBrands: string[];
  dosageForm: string;
  category: string;
  usageEn: string;
  usageBn: string;
  timingEn: string;
  timingBn: string;
  precautionBn: string;
  rxRequired: boolean;
}

interface AiMedicineGuideResponse {
  conditionTitleEn: string;
  conditionTitleBn: string;
  overviewEn: string;
  overviewBn: string;
  recommendedDepartmentId: DepartmentSlug;
  medicines: AiMedicineSuggestionItem[];
}

interface MedicineAtoZViewProps {
  initialQuery?: string;
  onTrackSearch?: (query: string) => void;
  onOpenDepartment?: (deptId: DepartmentSlug) => void;
  onBack: () => void;
}

export function MedicineAtoZView({
  initialQuery = '',
  onTrackSearch,
  onOpenDepartment,
  onBack,
}: MedicineAtoZViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [conditionGroup, setConditionGroup] = useState<'all' | 'minor' | 'chronic'>('all');
  const [exportAdOpen, setExportAdOpen] = useState(false);

  // Live DocRxFind AI medicine reference state (handles ANY disease or rare condition)
  const [aiGuide, setAiGuide] = useState<AiMedicineGuideResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const { isListening, toggleVoiceSearch } = useBengaliVoiceSearch((spoken) => {
    setQuery(spoken);
    setAiGuide(null);
    setAiError(null);
  });

  const filteredMedicines = useMemo(() => {
    const matches = searchMedicinesByDiseaseOrName(query);
    if (conditionGroup === 'all') return matches;
    return matches.filter((m) => m.diseaseGroup === conditionGroup);
  }, [query, conditionGroup]);

  // Group matched medicines cleanly by therapeutic category
  const groupedMedicines = useMemo(() => {
    const map = new Map<string, DiseaseMedicineEntry[]>();
    for (const med of filteredMedicines) {
      const existing = map.get(med.therapeuticCategory);
      if (existing) {
        existing.push(med);
      } else {
        map.set(med.therapeuticCategory, [med]);
      }
    }
    return Array.from(map.entries());
  }, [filteredMedicines]);

  const visibleQuickFilters = useMemo(() => {
    if (conditionGroup === 'all') return DISEASE_QUICK_FILTERS;
    return DISEASE_QUICK_FILTERS.filter((f) => f.group === conditionGroup);
  }, [conditionGroup]);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 3 || !onTrackSearch) return;
    const timer = window.setTimeout(() => {
      onTrackSearch(clean);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [query, onTrackSearch]);

  const handleFetchAiMedicineGuide = async (searchTerm?: string) => {
    const clean = (searchTerm ?? query).trim();
    if (clean.length < 2 || aiLoading) return;
    onTrackSearch?.(clean);
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/medicine-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean }),
      });
      const data = (await res.json()) as AiMedicineGuideResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load AI medicine guide right now.');
      }
      setAiGuide(data);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to reach DocRxFind AI right now.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const triggerDownloadGenericPriceList = () => {
    const rows = COMPREHENSIVE_MEDICINE_CATALOG.map((m) => {
      const savePct = Math.round(((m.brandPrice - m.genericPrice) / m.brandPrice) * 100);
      return `<tr>
        <td><strong>${m.indianBrands.join(', ')}</strong><br/><small>${m.genericComposition} (${m.dosageForm})</small></td>
        <td>${m.therapeuticCategory}</td>
        <td>${m.janAushadhiName} (${m.packSize})</td>
        <td>₹${m.brandPrice}</td>
        <td><strong>₹${m.genericPrice}</strong> (-${savePct}%)</td>
        <td>${m.dosageTimingBn}</td>
      </tr>`;
    }).join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Comprehensive Disease & Generic Medicine Guide - DocRxFind</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; max-width: 960px; margin: 24px auto; padding: 20px; }
    .hdr { background: #00897B; color: #fff; padding: 18px 22px; border-radius: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; }
    th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 13px; vertical-align: top; }
    th { background: #f5f7f8; color: #00695C; }
  </style>
</head>
<body>
  <div class="hdr">
    <h1 style="margin:0;font-size:20px;">DocRxFind — Disease-Based Medicine &amp; Jan Aushadhi Generic Guide</h1>
    <p style="margin:6px 0 0;font-size:13px;">Find Doctors and Medicines Near You · Compare Indian Brands &amp; Low-Cost Generics</p>
  </div>
  <table>
    <thead><tr><th>Indian Brands &amp; Generic Composition</th><th>Category</th><th>Jan Aushadhi Generic</th><th>Brand MRP</th><th>Generic Cost</th><th>Timing (নিয়ম)</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p style="margin-top:16px;font-size:12px;color:#b45309;"><strong>Medical Disclaimer:</strong> This list is for educational reference only. Always consult a qualified doctor before taking or changing any medicine.</p>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'DocRxFind-Comprehensive-Medicine-Guide.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div className="pb-6">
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
                DocRxFind Disease &amp; Medicine Guide
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                রোগ অনুযায়ী জেনেরিক ও জনপ্রিয় ইন্ডিয়ান ব্র্যান্ড ওষুধ ({COMPREHENSIVE_MEDICINE_CATALOG.length}+ curated + AI)
              </p>
            </div>
          </div>

          {/* Disease / Symptom / Medicine Search Bar + Voice */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAiGuide(null);
                  setAiError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim().length >= 2 && filteredMedicines.length === 0) {
                    void handleFetchAiMedicineGuide();
                  }
                }}
                placeholder="Search disease or medicine (Fever, Cold, Acidity, Diabetes, Pain, Fungal...)"
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setAiGuide(null);
                    setAiError(null);
                  }}
                  aria-label="Clear search"
                  className="min-h-[34px] min-w-[34px] absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleVoiceSearch}
              aria-label={isListening ? 'Stop voice search' : 'Search diseases by voice'}
              className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                isListening
                  ? 'bg-[#E53935] text-white animate-pulse'
                  : 'bg-white/18 hover:bg-white/28 text-white'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          {/* Minor vs Chronic Filter Switch */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'all', label: `All (${COMPREHENSIVE_MEDICINE_CATALOG.length})` },
                { id: 'minor', label: 'Minor Ailments' },
                { id: 'chronic', label: 'Chronic Care' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setConditionGroup(tab.id)}
                className={`min-h-[34px] px-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  conditionGroup === tab.id
                    ? 'bg-white text-[#00695C] shadow-xs'
                    : 'bg-white/14 text-white hover:bg-white/22'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {/* Mandatory Top Medical Safety Disclaimer */}
        <section className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5 text-xs">
            <p className="font-extrabold text-amber-950">
              Medical Disclaimer — Always Consult a Doctor Before Consumption
            </p>
            <p className="font-medium text-amber-900 leading-relaxed">
              Medicine details below (generic compositions, Indian brand names &amp; dosage forms)
              are for educational awareness only. Never self-medicate antibiotics, chronic drugs,
              or pediatric doses without a licensed physician&apos;s prescription (ডাক্তারের পরামর্শ
              ছাড়া কোনো ওষুধ খাবেন না)।
            </p>
          </div>
        </section>

        {/* Quick-Tap Disease & Condition Selector Chips */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-slate-700">
              Browse by Disease or Symptom (রোগ অনুযায়ী খুঁজুন):
            </p>
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setAiGuide(null);
                  setAiError(null);
                }}
                className="text-xs font-extrabold text-[#00897B] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto dk-no-scrollbar pb-1">
            {visibleQuickFilters.map((chip) => {
              const active = query.trim().toLowerCase() === chip.queryKeyword.toLowerCase();
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setQuery(chip.queryKeyword);
                    setAiGuide(null);
                    setAiError(null);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#00897B] border-[#00897B] text-white shadow-xs'
                      : 'bg-white border-[#E2E8F0] hover:border-[#00897B] text-slate-800'
                  }`}
                >
                  <p className="text-xs font-extrabold whitespace-nowrap">{chip.labelEn}</p>
                  <p
                    className={`text-[10px] font-bold whitespace-nowrap ${
                      active ? 'text-teal-100' : 'text-[#00897B]'
                    }`}
                  >
                    {chip.labelBn}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* AI Deep Disease-to-Medicine Expansion CTA whenever a user types a query */}
        {query.trim().length >= 2 && (
          <section className="bg-white rounded-2xl border border-[#80CBC4] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Medical3DIcon icon={Sparkles} theme="violet" size="xs" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">
                  Need more medicines for &ldquo;{query.trim()}&rdquo;?
                </p>
                <p className="text-[11px] font-medium text-slate-600">
                  Generate a complete categorized Indian generic + brand list with DocRxFind AI.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleFetchAiMedicineGuide()}
              className="min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading Guide...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Ask DocRxFind AI</span>
                </>
              )}
            </button>
          </section>
        )}

        {aiError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs font-bold text-red-900">
            <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
            <span>{aiError}</span>
          </div>
        )}

        {/* Dynamic DocRxFind AI Categorized Medicine Results */}
        {aiGuide && (
          <section className="bg-white rounded-2xl border-2 border-[#00897B]/40 shadow-[0_4px_16px_rgba(0,137,123,0.08)] p-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="space-y-0.5">
                <p className="text-[11px] font-extrabold text-[#00897B] inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>DocRxFind AI Clinical Reference</span>
                </p>
                <h2 className="text-base font-extrabold text-slate-900">
                  {aiGuide.conditionTitleEn} | {aiGuide.conditionTitleBn}
                </h2>
                <p className="text-xs text-slate-600">{aiGuide.overviewEn}</p>
                <p className="text-xs font-semibold text-[#00695C]">{aiGuide.overviewBn}</p>
              </div>

              {onOpenDepartment && (
                <button
                  type="button"
                  onClick={() => onOpenDepartment(aiGuide.recommendedDepartmentId)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <span>
                    Consult {getDepartmentById(aiGuide.recommendedDepartmentId).nameEn}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {aiGuide.medicines.map((item, idx) => (
                <article
                  key={`${item.genericComposition}-${idx}`}
                  className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-[#00897B]">
                        {item.category} · {item.rxRequired ? 'Rx Prescription' : 'Standard OTC'}
                      </p>
                      <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                        {item.genericComposition}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#E3F2FD] text-sky-900 text-[11px] font-extrabold shrink-0">
                      {item.dosageForm}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-800">
                    Popular Indian Brands:{' '}
                    <span className="text-[#00695C]">{item.indianBrands.join(', ')}</span>
                  </p>

                  <div className="text-xs space-y-0.5 text-slate-700">
                    <p>{item.usageEn}</p>
                    <p className="font-semibold text-slate-900">{item.usageBn}</p>
                  </div>

                  <p className="text-[11px] text-slate-600 flex items-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
                    <span>
                      {item.timingEn} ({item.timingBn})
                    </span>
                  </p>

                  <p className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                    সতর্কতা: {item.precautionBn}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Categorized Curated Medicine Listings */}
        {groupedMedicines.length > 0 ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-600">
                Showing {filteredMedicines.length} medicines across {groupedMedicines.length}{' '}
                therapeutic categories
              </p>
            </div>

            {groupedMedicines.map(([categoryName, meds]) => (
              <section key={categoryName} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <h2 className="text-sm font-extrabold text-[#00695C]">{categoryName}</h2>
                  <span className="text-[11px] font-bold text-slate-400 font-mono tabular-nums">
                    {meds.length} {meds.length === 1 ? 'option' : 'options'}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {meds.map((med) => {
                    const savingsPct = Math.round(
                      ((med.brandPrice - med.genericPrice) / med.brandPrice) * 100
                    );
                    return (
                      <article
                        key={med.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                      >
                        {/* Header: Generic Composition + Dosage Form + Generic Savings */}
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-[#E3F2FD] text-sky-900 text-[10px] font-extrabold">
                                {med.dosageForm}
                              </span>
                              <span
                                className={`text-[11px] font-extrabold ${
                                  med.rxRequired ? 'text-amber-700' : 'text-emerald-700'
                                }`}
                              >
                                {med.rxRequired ? 'Rx Prescription Only' : 'OTC / Standard'}
                              </span>
                            </div>
                            <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                              {med.genericComposition}
                            </h3>
                            <p className="text-xs font-bold text-[#00897B]">
                              Indian Brands: {med.indianBrands.join(' · ')}
                            </p>
                          </div>

                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <p className="text-xs text-slate-400 line-through">₹{med.brandPrice}</p>
                            <p className="text-lg font-extrabold text-emerald-700 leading-tight">
                              ₹{med.genericPrice}
                            </p>
                            <p className="text-[10px] font-bold text-emerald-700">
                              Save {savingsPct}%
                            </p>
                          </div>
                        </div>

                        {/* General Usage (EN + BN) */}
                        <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 space-y-1 text-xs">
                          <p className="font-bold text-slate-900">{med.usageBn}</p>
                          <p className="text-slate-600">{med.usageEn}</p>
                        </div>

                        {/* Dosage Timing, Side Effects & Jan Aushadhi */}
                        <div className="space-y-1.5 text-xs">
                          <p className="flex items-start gap-1.5 text-slate-800">
                            <Clock className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
                            <span>
                              <strong>Usage Timing:</strong> {med.dosageTimingBn} (
                              {med.dosageTimingEn})
                            </span>
                          </p>
                          <p className="text-slate-600">
                            <strong className="text-slate-900">Side Effects:</strong>{' '}
                            {med.sideEffectsEn}
                          </p>
                          <p className="text-emerald-800 font-bold">
                            Jan Aushadhi Generic: {med.janAushadhiName} ({med.packSize})
                          </p>
                        </div>

                        {/* Mandatory Doctor Alert on every medicine card */}
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          <p className="text-[11px] font-bold text-amber-950 leading-relaxed">
                            সতর্কতা: {med.warningBn} ডাক্তারের পরামর্শ ছাড়া কোনো ওষুধ খাবেন না।
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          !aiGuide && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-7 text-center space-y-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-slate-900">
                  No direct local entry for &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-slate-600">
                  Tap below to generate a comprehensive categorized Indian generic &amp; brand
                  medicine guide using DocRxFind AI.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleFetchAiMedicineGuide()}
                  className="min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Generate AI Medicine List for &ldquo;{query}&rdquo;</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setConditionGroup('all');
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] text-slate-800 text-xs font-extrabold cursor-pointer"
                >
                  Show All Medicines
                </button>
              </div>
            </div>
          )
        )}

        {/* Export Full Jan Aushadhi Generic Savings List */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Medical3DIcon icon={Pill} theme="amber" size="md" />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-slate-900">
                Download Full Generic Savings Price List (Jan Aushadhi)
              </h2>
              <p className="text-xs text-slate-600">
                ডাউনলোড করে মোবাইলে রাখুন এবং ফার্মেসিতে কম দামের জেনেরিক ওষুধ মিলিয়ে নিন।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExportAdOpen(true)}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Watch Short Ad to Download Full Price List (ফ্রি প্রাইস লিস্ট)</span>
          </button>
        </section>
      </div>

      <RewardedAdModal
        open={exportAdOpen}
        rewardTitleEn="Download DocRxFind Generic Price List"
        rewardTitleBn="৫ সেকেন্ডের বিজ্ঞাপন দেখে সম্পূর্ণ জেনেরিক প্রাইস লিস্ট ডাউনলোড করুন"
        onClose={() => setExportAdOpen(false)}
        onUnlockComplete={() => {
          setExportAdOpen(false);
          triggerDownloadGenericPriceList();
        }}
      />
    </div>
  );
}
