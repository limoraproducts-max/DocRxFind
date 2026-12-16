import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FlaskConical,
  Search,
  ShieldCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LAB_TEST_GUIDE, type LabTestGuideItem } from '../data/superAppData';
import { Medical3DIcon } from './Medical3DIcon';

interface LabTestGuideViewProps {
  initialQuery?: string;
  onBack: () => void;
  onOpenSwasthyaSathi: () => void;
}

export function LabTestGuideView({
  initialQuery = '',
  onBack,
  onOpenSwasthyaSathi,
}: LabTestGuideViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [cat, setCat] = useState<'all' | LabTestGuideItem['category']>('all');

  const tests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LAB_TEST_GUIDE.filter((t) => {
      if (cat !== 'all' && t.category !== cat) return false;
      if (!q) return true;
      return (
        t.nameEn.toLowerCase().includes(q) ||
        t.nameBn.includes(q) ||
        t.whyDoneEn.toLowerCase().includes(q) ||
        t.whyDoneBn.includes(q)
      );
    });
  }, [query, cat]);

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
                Lab Test &amp; Price Guide | রক্ত পরীক্ষা ও খরচ
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                Fasting Rules · Govt. Fair Price vs Private NABL Lab Cost
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search CBC, Thyroid, Lipid, HbA1c, USG, MRI, ECG..."
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="min-h-[34px] min-w-[34px] absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', label: 'All Tests (সব পরীক্ষা)' },
                { id: 'blood', label: 'Blood Tests (রক্ত পরীক্ষা)' },
                { id: 'imaging', label: 'USG / MRI (স্ক্যান)' },
                { id: 'heart', label: 'Heart ECG / Echo' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  cat === c.id
                    ? 'bg-white text-[#00695C] shadow-xs'
                    : 'bg-white/14 text-white hover:bg-white/22'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {/* Fair Price Govt Diagnostic Banner */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Medical3DIcon icon={FlaskConical} theme="violet" size="md" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Save 60–85% at West Bengal Govt. &amp; Fair Price Labs
              </h2>
              <p className="text-xs text-slate-600">
                SSKM, Medical College, NRS ও জেলা হাসপাতালে ফ্রি বা Fair Price রেটে পরীক্ষা করান।
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSwasthyaSathi}
            className="min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Govt. Hospitals</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {tests.map((test) => (
            <article
              key={test.id}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                      {test.nameEn}
                    </h3>
                    <p className="text-xs font-bold text-[#00897B]">{test.nameBn}</p>
                  </div>
                  <span
                    className={`text-[11px] font-extrabold shrink-0 ${
                      test.fastingRequired ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {test.fastingRequired ? 'Fasting Required' : 'No Fasting'}
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-slate-800">{test.whyDoneBn}</p>
                  <p className="text-slate-600">{test.whyDoneEn}</p>
                </div>

                <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 space-y-1 text-xs">
                  <p className="font-bold text-slate-800 flex items-start gap-1.5">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
                    <span>Preparation: {test.preparationEn}</span>
                  </p>
                  <p className="text-slate-600 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Typical Report Time: {test.reportTime}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                  <p className="text-[10px] font-bold text-emerald-800 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Govt. / Fair Price</span>
                  </p>
                  <p className="text-sm font-extrabold text-emerald-900 font-mono tabular-nums mt-0.5">
                    {test.govtPriceLabel}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[10px] font-bold text-slate-600">Private NABL Lab</p>
                  <p className="text-sm font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                    {test.privatePriceLabel}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
