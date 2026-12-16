import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Pill,
  Search,
  ShieldAlert,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import { MEDICAL_DEPARTMENTS } from '../data/departments';
import {
  AGE_GROUPS,
  MEDICINE_CONDITIONS,
  getAgeGroup,
  type AgeGroupId,
  type DiseaseMedicineEntry,
} from '../data/medicineGuide';
import { pickText } from '../i18n/translations';
import type { DepartmentId, LanguageCode } from '../types/healthcare';

interface MedicineFinderProps {
  defaultAge?: number;
  lang: LanguageCode;
  onConsultDoctor: (departmentId: DepartmentId) => void;
}

const COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    diseaseLabel: string;
    diseasePlaceholder: string;
    ageLabel: string;
    agePlaceholder: string;
    yearsSuffix: string;
    quickDiseasesLabel: string;
    showingFor: string;
    powerLabel: string;
    formulationLabel: string;
    commonNamesLabel: string;
    otcLabel: string;
    rxLabel: string;
    notRecommendedTag: string;
    mandatoryAlertTitle: string;
    mandatoryAlertBody: string;
    consultDoctorBtn: string;
    noDiseaseMatch: string;
    resetSearch: string;
    topDisclaimer: string;
  }
> = {
  en: {
    title: 'Disease & Age Power-Wise Medicine Guide',
    subtitle:
      'Enter the health problem and patient age to view age-appropriate medicine strengths (mg / ml). Always consult a qualified doctor before taking any medicine.',
    diseaseLabel: '1. Disease or Health Problem',
    diseasePlaceholder: 'Type disease (e.g., Fever, Cold, Gas, Toothache, Sugar, BP...)',
    ageLabel: '2. Patient Age (Years)',
    agePlaceholder: 'Age',
    yearsSuffix: 'yrs',
    quickDiseasesLabel: 'Tap a Disease / Condition',
    showingFor: 'Power-wise medicines for',
    powerLabel: 'Age-Matched Power / Strength',
    formulationLabel: 'Form',
    commonNamesLabel: 'Common Pharmacy Examples',
    otcLabel: 'General Reference',
    rxLabel: 'Rx · Prescription Only',
    notRecommendedTag: 'Doctor Supervision Required',
    mandatoryAlertTitle: 'Doctor Consultation Alert',
    mandatoryAlertBody:
      'Do NOT take this medicine on your own. Always consult a qualified doctor first to confirm the exact power, dose, and safety for your age and body.',
    consultDoctorBtn: 'Consult Doctor',
    noDiseaseMatch: 'No matching disease found. Try searching Fever, Cold, Acidity, Headache, Allergy, BP, or Sugar.',
    resetSearch: 'Show All Diseases',
    topDisclaimer:
      'Educational Reference Only: Medicines shown below are for awareness of age-based strengths. Never self-medicate without a registered doctor’s prescription.',
  },
  bn: {
    title: 'রোগ ও বয়স অনুযায়ী পাওয়ার-ভিত্তিক ওষুধের তালিকা',
    subtitle:
      'রোগের নাম এবং রোগীর বয়স লিখুন — বয়স অনুযায়ী ওষুধের পাওয়ার (mg / ml) দেখতে পাবেন। যেকোনো ওষুধ খাওয়ার আগে অবশ্যই ডাক্তারের পরামর্শ নিন।',
    diseaseLabel: '১. রোগ বা সমস্যার নাম লিখুন',
    diseasePlaceholder: 'রোগ লিখুন (যেমন: জ্বর, সর্দি, গ্যাস, দাঁত ব্যথা, সুগার, বিপি...)',
    ageLabel: '২. রোগীর বয়স (বছর)',
    agePlaceholder: 'বয়স',
    yearsSuffix: 'বছর',
    quickDiseasesLabel: 'যেকোনো একটি রোগ বেছে নিন',
    showingFor: 'বয়স অনুযায়ী ওষুধ দেখানো হচ্ছে:',
    powerLabel: 'বয়স অনুযায়ী পাওয়ার / স্ট্রেংথ',
    formulationLabel: 'ধরন',
    commonNamesLabel: 'পরিচিত ওষুধের নাম',
    otcLabel: 'সাধারণ রেফারেন্স',
    rxLabel: 'Rx · ডাক্তারের প্রেসক্রিপশন আবশ্যক',
    notRecommendedTag: 'ডাক্তারের পরামর্শ ছাড়া নয়',
    mandatoryAlertTitle: 'ডাক্তারের পরামর্শ জরুরি (সতর্কতা)',
    mandatoryAlertBody:
      'নিজে থেকে এই ওষুধ খাবেন না। আপনার বয়স ও শারীরিক অবস্থা অনুযায়ী সঠিক পাওয়ার এবং ডোজ জানতে অবশ্যই আগে একজন অভিজ্ঞ ডাক্তারের সাথে পরামর্শ করে তবেই খাবেন।',
    consultDoctorBtn: 'ডাক্তার দেখান',
    noDiseaseMatch: 'কোনো রোগ পাওয়া যায়নি। জ্বর, সর্দি, গ্যাস, মাথা ব্যথা, অ্যালার্জি, বিপি বা সুগার লিখে খুঁজুন।',
    resetSearch: 'সব রোগ দেখুন',
    topDisclaimer:
      'শুধুমাত্র সচেতনতার জন্য: নিচে বয়স অনুযায়ী ওষুধের পাওয়ারের প্রাথমিক ধারণা দেওয়া হয়েছে। ডাক্তারের প্রেসক্রিপশন ছাড়া কখনোই নিজে ওষুধ খাবেন না।',
  },
  hi: {
    title: 'रोग और उम्र के अनुसार पावर-वार दवा गाइड',
    subtitle:
      'रोग का नाम और मरीज की उम्र दर्ज करें — उम्र के अनुसार दवा की पावर (mg / ml) देखें। कोई भी दवा लेने से पहले हमेशा डॉक्टर की सलाह लें।',
    diseaseLabel: '1. रोग या स्वास्थ्य समस्या लिखें',
    diseasePlaceholder: 'रोग लिखें (जैसे: बुखार, सर्दी, गैस, दांत दर्द, शुगर, बीपी...)',
    ageLabel: '2. मरीज की उम्र (वर्ष)',
    agePlaceholder: 'उम्र',
    yearsSuffix: 'वर्ष',
    quickDiseasesLabel: 'कोई भी रोग चुनें',
    showingFor: 'उम्र के अनुसार दवाएं:',
    powerLabel: 'उम्र के अनुसार पावर / स्ट्रेंथ',
    formulationLabel: 'रूप',
    commonNamesLabel: 'प्रचलित दवा के नाम',
    otcLabel: 'सामान्य जानकारी',
    rxLabel: 'Rx · डॉक्टर की पर्ची अनिवार्य',
    notRecommendedTag: 'डॉक्टर की देखरेख आवश्यक',
    mandatoryAlertTitle: 'डॉक्टर की सलाह ज़रूरी (चेतावनी)',
    mandatoryAlertBody:
      'यह दवा अपने आप न लें। अपनी उम्र और सेहत के अनुसार सही पावर और डोज़ जानने के लिए हमेशा पहले योग्य डॉक्टर से सलाह लेकर ही दवा खाएं।',
    consultDoctorBtn: 'डॉक्टर से सलाह लें',
    noDiseaseMatch: 'कोई रोग नहीं मिला। बुखार, सर्दी, गैस, सिरदर्द, एलर्जी, बीपी या शुगर खोजें।',
    resetSearch: 'सभी रोग देखें',
    topDisclaimer:
      'केवल जानकारी के लिए: नीचे उम्र के अनुसार दवाओं की पावर की सामान्य जानकारी दी गई है। बिना योग्य डॉक्टर की पर्ची के स्वयं दवा न लें।',
  },
};

export function MedicineFinder({
  defaultAge,
  lang,
  onConsultDoctor,
}: MedicineFinderProps) {
  const c = COPY[lang];
  const initialAge =
    typeof defaultAge === 'number' && Number.isFinite(defaultAge) && defaultAge >= 0 && defaultAge <= 120
      ? Math.round(defaultAge)
      : 28;

  const [diseaseQuery, setDiseaseQuery] = useState('');
  const [selectedDiseaseId, setSelectedDiseaseId] = useState<string>(MEDICINE_CONDITIONS[0].id);
  const [ageInput, setAgeInput] = useState<string>(String(initialAge));

  const numericAge = useMemo(() => {
    const parsed = Number(ageInput);
    if (!Number.isFinite(parsed) || ageInput.trim() === '') return initialAge;
    return Math.min(120, Math.max(0, Math.round(parsed)));
  }, [ageInput, initialAge]);

  const activeAgeGroupId: AgeGroupId = getAgeGroup(numericAge);
  const activeAgeGroupMeta =
    AGE_GROUPS.find((g) => g.id === activeAgeGroupId) || AGE_GROUPS[2];

  const matchingDiseases = useMemo(() => {
    const q = diseaseQuery.trim().toLowerCase();
    if (!q) return MEDICINE_CONDITIONS;
    return MEDICINE_CONDITIONS.filter((entry) => {
      const text = [
        entry.name.en,
        entry.name.bn,
        entry.name.hi,
        entry.symptoms.en,
        entry.symptoms.bn,
        entry.symptoms.hi,
        ...entry.keywords,
        ...entry.medicines.map((m) => `${m.genericName} ${m.commonExamples}`),
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [diseaseQuery]);

  const activeDisease: DiseaseMedicineEntry | null = useMemo(() => {
    if (matchingDiseases.length === 0) return null;
    return (
      matchingDiseases.find((d) => d.id === selectedDiseaseId) || matchingDiseases[0]
    );
  }, [matchingDiseases, selectedDiseaseId]);

  const matchedDepartment = useMemo(() => {
    if (!activeDisease) return null;
    return MEDICAL_DEPARTMENTS.find((d) => d.id === activeDisease.departmentId) || null;
  }, [activeDisease]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Medical Safety Notice */}
      <div
        role="note"
        className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3.5 flex items-start gap-3 text-amber-950"
      >
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-sm font-semibold leading-relaxed">{c.topDisclaimer}</p>
      </div>

      {/* Step 1 & 2 Controls: Disease Name + Patient Age */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            <Pill className="w-6 h-6 text-blue-700 shrink-0" aria-hidden="true" />
            <span>{c.title}</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{c.subtitle}</p>
        </div>

        {/* Inputs Row: Disease Search + Numeric Age */}
        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="dk-disease-search"
              className="block text-xs font-bold text-slate-800"
            >
              {c.diseaseLabel}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="dk-disease-search"
                type="search"
                value={diseaseQuery}
                onChange={(e) => setDiseaseQuery(e.target.value)}
                placeholder={c.diseasePlaceholder}
                className="w-full min-h-[46px] pl-10 pr-10 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-sm text-slate-900 placeholder:text-slate-500 bg-white"
              />
              {diseaseQuery && (
                <button
                  type="button"
                  onClick={() => setDiseaseQuery('')}
                  aria-label="Clear disease search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="dk-patient-age"
              className="block text-xs font-bold text-slate-800"
            >
              {c.ageLabel}
            </label>
            <div className="relative flex items-center">
              <UserRound
                className="w-4 h-4 text-blue-700 absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="dk-patient-age"
                type="number"
                inputMode="numeric"
                min={0}
                max={120}
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                placeholder={c.agePlaceholder}
                className="w-full min-h-[46px] pl-10 pr-14 rounded-xl border-2 border-blue-600 focus:border-blue-800 text-base font-extrabold text-slate-900 bg-blue-50/40 tabular-nums"
              />
              <span className="absolute right-3.5 text-xs font-bold text-slate-600 pointer-events-none">
                {c.yearsSuffix}
              </span>
            </div>
          </div>
        </div>

        {/* 1-Tap Age Bracket Selector (2x2 Android Grid) */}
        <div className="grid grid-cols-2 gap-2">
          {AGE_GROUPS.map((group) => {
            const selected = group.id === activeAgeGroupId;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setAgeInput(String(group.sampleAge))}
                aria-pressed={selected}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-blue-800 text-white border-blue-900 shadow-xs'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <p className="text-xs sm:text-sm font-extrabold leading-tight truncate">
                  {pickText(group.label, lang)}
                </p>
                <p
                  className={`text-[11px] sm:text-xs font-mono mt-0.5 ${
                    selected ? 'text-blue-100' : 'text-slate-500'
                  }`}
                >
                  {pickText(group.rangeText, lang)}
                </p>
              </button>
            );
          })}
        </div>

        {/* 1-Tap Disease Selector Grid */}
        <div className="space-y-2 pt-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {c.quickDiseasesLabel} ({matchingDiseases.length})
          </p>
          {matchingDiseases.length === 0 ? (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700">{c.noDiseaseMatch}</p>
              <button
                type="button"
                onClick={() => setDiseaseQuery('')}
                className="min-h-[42px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-bold cursor-pointer"
              >
                {c.resetSearch}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {matchingDiseases.map((disease) => {
                const isSelected = activeDisease?.id === disease.id;
                return (
                  <button
                    key={disease.id}
                    type="button"
                    onClick={() => setSelectedDiseaseId(disease.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-blue-500 hover:bg-blue-50/40'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-bold leading-snug">
                      {pickText(disease.name, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Active Disease + Age Group Results */}
      {activeDisease && (
        <section className="space-y-4">
          {/* Active Summary Header */}
          <div className="bg-blue-950 text-white rounded-2xl p-4 space-y-3">
            <div className="flex flex-col gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
                  {c.showingFor} · {numericAge} {c.yearsSuffix} ({pickText(activeAgeGroupMeta.label, lang)})
                </p>
                <h3 className="text-lg font-extrabold tracking-tight text-white">
                  {pickText(activeDisease.name, lang)}
                </h3>
                <p className="text-xs text-blue-100 leading-relaxed">
                  {pickText(activeDisease.symptoms, lang)}
                </p>
              </div>

              {matchedDepartment && (
                <button
                  type="button"
                  onClick={() => onConsultDoctor(activeDisease.departmentId)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-blue-50 text-blue-950 text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Stethoscope className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {c.consultDoctorBtn}: {pickText(matchedDepartment.name, lang)}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>

            <p className="text-xs text-amber-200 bg-white/10 border border-white/15 rounded-xl px-3 py-2 leading-relaxed">
              {pickText(activeAgeGroupMeta.safetyBanner, lang)}
            </p>
          </div>

          {/* Power-Wise Medicine Cards — EVERY Medicine has a Mandatory Doctor Consultation Alert attached */}
          <div className="space-y-3.5">
            {activeDisease.medicines.map((med) => {
              const guidance = med.powerByAge[activeAgeGroupId];
              return (
                <article
                  key={med.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
                >
                  <div className="flex flex-col">
                    {/* Medicine Details & Age-Matched Power */}
                    <div className="p-4 space-y-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold">
                          <span
                            className={
                              med.rxOnly ? 'text-red-700' : 'text-blue-800'
                            }
                          >
                            {med.rxOnly ? c.rxLabel : c.otcLabel}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600 tabular-nums">
                            {numericAge} {c.yearsSuffix} ({pickText(activeAgeGroupMeta.rangeText, lang)})
                          </span>
                        </div>

                        <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                          {med.genericName}
                        </h4>

                        <p className="text-xs text-slate-600">
                          <span className="font-bold text-slate-800">{c.commonNamesLabel}:</span>{' '}
                          {med.commonExamples}
                        </p>

                        <p className="text-xs text-slate-700 leading-relaxed pt-0.5">
                          {pickText(med.purpose, lang)}
                        </p>
                      </div>

                      {/* Age-Specific Power Box */}
                      <div
                        className={`rounded-xl border p-3.5 space-y-1.5 ${
                          guidance.allowed
                            ? 'bg-blue-50/70 border-blue-200'
                            : 'bg-red-50 border-red-200'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold uppercase tracking-wider">
                          <span
                            className={
                              guidance.allowed ? 'text-blue-900' : 'text-red-800'
                            }
                          >
                            {guidance.allowed ? c.powerLabel : c.notRecommendedTag}
                          </span>
                          <span className="text-slate-600 normal-case font-semibold">
                            {c.formulationLabel}: {pickText(guidance.formulation, lang)}
                          </span>
                        </div>

                        <p
                          className={`text-sm font-extrabold leading-snug tabular-nums ${
                            guidance.allowed ? 'text-slate-900' : 'text-red-900'
                          }`}
                        >
                          {guidance.strengthLabel}
                        </p>

                        <p
                          className={`text-xs leading-relaxed ${
                            guidance.allowed ? 'text-slate-700' : 'text-red-900 font-medium'
                          }`}
                        >
                          {pickText(guidance.ageNote, lang)}
                        </p>
                      </div>
                    </div>

                    {/* MANDATORY DOCTOR CONSULTATION ALERT attached to EVERY medicine */}
                    <div
                      role="alert"
                      className="bg-amber-50/95 border-t border-amber-200 p-4 flex flex-col gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-red-700 font-extrabold text-sm">
                          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{c.mandatoryAlertTitle}</span>
                        </div>
                        <p className="text-xs font-semibold text-amber-950 leading-relaxed">
                          {c.mandatoryAlertBody}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onConsultDoctor(activeDisease.departmentId)}
                        className="w-full min-h-[44px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 active:scale-[0.99] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                      >
                        <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {c.consultDoctorBtn}
                          {matchedDepartment
                            ? ` (${pickText(matchedDepartment.name, lang)})`
                            : ''}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
