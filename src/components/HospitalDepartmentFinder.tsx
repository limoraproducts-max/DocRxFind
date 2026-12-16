import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Baby,
  BedDouble,
  Bone,
  Bookmark,
  Brain,
  Building2,
  Check,
  Clock,
  Copy,
  Ear,
  Eye,
  Flame,
  HeartPulse,
  IndianRupee,
  Landmark,
  MapPin,
  Navigation,
  Phone,
  Ribbon,
  Scissors,
  Search,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Thermometer,
  UserRound,
  Wind,
  X,
} from 'lucide-react';
import { MEDICAL_DEPARTMENTS, type MedicalDepartmentMeta } from '../data/departments';
import {
  formatRupeeRange,
  getEstimatedCostForHospital,
  getHospitalOwnership,
} from '../data/hospitalCostGuide';
import { pickText, type UIStrings } from '../i18n/translations';
import type {
  DepartmentId,
  HealthcareProvider,
  HospitalOwnership,
  LanguageCode,
} from '../types/healthcare';

interface HospitalDepartmentFinderProps {
  hospitals: HealthcareProvider[];
  locationLabel: string;
  lang: LanguageCode;
  t: UIStrings;
  savedProviderIds: string[];
  onToggleSave: (providerId: string) => void;
  onGetDirections: (provider: HealthcareProvider) => void;
  onOpenDetails: (provider: HealthcareProvider) => void;
  onDepartmentChange?: (dept: DepartmentId) => void;
}

const DEPARTMENT_ICONS: Record<DepartmentId, typeof Stethoscope> = {
  general_medicine: Thermometer,
  cardiology: HeartPulse,
  oncology: Ribbon,
  dental: Smile,
  neurology: Brain,
  orthopedics: Bone,
  pediatrics: Baby,
  gynecology: UserRound,
  ophthalmology: Eye,
  ent: Ear,
  dermatology: Sparkles,
  gastroenterology: Flame,
  pulmonology: Wind,
  nephrology: Activity,
  endocrinology: Activity,
  psychiatry: Brain,
  urology: ShieldCheck,
  general_surgery: Scissors,
};

type OwnershipFilter = 'all' | HospitalOwnership;
type HospitalSort = 'nearest' | 'cost' | 'rating';

const COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    hospCountSuffix: string;
    hospitalsNearLabel: string;
    filterAll: string;
    filterGovt: string;
    filterPrivate: string;
    bedsOnlyLabel: string;
    sortNearest: string;
    sortCost: string;
    sortRating: string;
    govtTag: string;
    privateTag: string;
    bedsHeading: string;
    bedsAvailable: string;
    bedsLimited: string;
    bedsFull: string;
    bedsCallConfirm: string;
    bedsCallNote: string;
    generalWard: string;
    icuWard: string;
    emergencyWard: string;
    freeBedsSuffix: string;
    costHeadingPrefix: string;
    opdLabel: string;
    bedPerDayLabel: string;
    estTreatmentLabel: string;
    freeWord: string;
    perDay: string;
    costDisclaimer: string;
    schemesLabel: string;
    phoneHeading: string;
    emergencyDeskLabel: string;
    checkOnMaps: string;
    showAllHospitalsBtn: string;
    noMatchTitle: string;
    noMatchDesc: string;
  }
> = {
  en: {
    title: 'Find Nearest Government & Private Hospitals by Disease',
    subtitle:
      'Tap a disease or department below to see the closest Sarkari (Government) and Besarkari (Private) hospitals near your location, live bed availability, and approximate treatment cost.',
    searchPlaceholder: 'Search disease: Heart, Cancer, Delivery, Fever, Kidney...',
    hospCountSuffix: 'hospitals',
    hospitalsNearLabel: 'hospitals sorted nearest to farthest near',
    filterAll: 'All Hospitals',
    filterGovt: 'Government (Sarkari)',
    filterPrivate: 'Private (Besarkari)',
    bedsOnlyLabel: 'Confirmed Free Beds',
    sortNearest: 'Nearest First (km)',
    sortCost: 'Lowest Est. Cost',
    sortRating: 'Top Rated',
    govtTag: 'Government (Sarkari)',
    privateTag: 'Private (Besarkari)',
    bedsHeading: 'Bed Availability',
    bedsAvailable: 'Beds Available',
    bedsLimited: 'Limited Beds Left',
    bedsFull: 'Beds Full — Call Emergency',
    bedsCallConfirm: 'Call Admission Desk to Confirm Live Beds',
    bedsCallNote:
      'Real-time ward & ICU vacancy changes frequently at local hospitals. Call the desk before moving the patient.',
    generalWard: 'General Ward',
    icuWard: 'ICU / CCU',
    emergencyWard: 'Emergency',
    freeBedsSuffix: 'free',
    costHeadingPrefix: 'Approx. Cost for',
    opdLabel: 'OPD / Ticket',
    bedPerDayLabel: 'Ward Bed / Day',
    estTreatmentLabel: 'Est. Treatment',
    freeWord: 'Free',
    perDay: '/day',
    costDisclaimer:
      'Indicative range only — confirm exact package & Swasthya Sathi / Ayushman Bharat eligibility at the billing desk.',
    schemesLabel: 'Schemes',
    phoneHeading: 'Hospital Desk / Admission Phone',
    emergencyDeskLabel: '24/7 ER',
    checkOnMaps: 'Check phone & details on Google Maps',
    showAllHospitalsBtn: 'Reset Hospital Filters',
    noMatchTitle: 'No hospitals match these filters',
    noMatchDesc:
      'Switch to All Hospitals or turn off Confirmed Free Beds to see all nearby Government and Private hospitals.',
  },
  bn: {
    title: 'রোগ বা বিভাগ অনুযায়ী কাছের সরকারি ও বেসরকারি হাসপাতাল',
    subtitle:
      'নিচে যেকোনো রোগ বা বিভাগে ট্যাপ করুন — আপনার লোকেশনের সবচেয়ে কাছের সরকারি ও বেসরকারি হাসপাতাল, বেড খালি আছে কিনা এবং ওই রোগের আনুমানিক খরচ একসাথে দেখুন।',
    searchPlaceholder: 'রোগ খুঁজুন: হার্ট, ক্যান্সার, প্রসূতি, জ্বর, কিডনি, হাড়...',
    hospCountSuffix: 'হাসপাতাল',
    hospitalsNearLabel: 'টি হাসপাতাল কাছ থেকে দূরে সাজানো · লোকেশন:',
    filterAll: 'সব হাসপাতাল',
    filterGovt: 'সরকারি (Sarkari)',
    filterPrivate: 'বেসরকারি (Besarkari)',
    bedsOnlyLabel: 'শুধু বেড খালি আছে',
    sortNearest: 'সবচেয়ে কাছে (কিমি)',
    sortCost: 'সবচেয়ে কম খরচ',
    sortRating: 'সর্বোচ্চ রেটিং',
    govtTag: 'সরকারি হাসপাতাল',
    privateTag: 'বেসরকারি হাসপাতাল',
    bedsHeading: 'বেড খালি আছে কিনা',
    bedsAvailable: 'বেড খালি আছে',
    bedsLimited: 'সীমিত বেড বাকি',
    bedsFull: 'বেড পূর্ণ — ইমার্জেন্সিতে কল করুন',
    bedsCallConfirm: 'বেড খালি আছে কিনা জানতে অ্যাডমিশন ডেস্কে কল করুন',
    bedsCallNote:
      'স্থানীয় হাসপাতালে ওয়ার্ড ও আইসিইউ বেড প্রতি মুহূর্তে পরিবর্তিত হয়। রোগী নেওয়ার আগে ফোনে নিশ্চিত করুন।',
    generalWard: 'জেনারেল বেড',
    icuWard: 'আইসিইউ / সিসিইউ',
    emergencyWard: 'ইমার্জেন্সি',
    freeBedsSuffix: 'খালি',
    costHeadingPrefix: 'আনুমানিক চিকিৎসা খরচ ·',
    opdLabel: 'ওপিডি / টিকিট',
    bedPerDayLabel: 'বেড ভাড়া / দিন',
    estTreatmentLabel: 'আনুমানিক মোট খরচ',
    freeWord: 'বিনামূল্যে',
    perDay: '/দিন',
    costDisclaimer:
      'এটি আনুমানিক খরচের ধারণা — সঠিক বিল ও স্বাস্থ্যসাথী / আয়ুষ্মান ভারত সুবিধা জানতে হাসপাতালের ডেস্কে যোগাযোগ করুন।',
    schemesLabel: 'সরকারি সুবিধা',
    phoneHeading: 'হাসপাতাল ও অ্যাডমিশন নম্বর',
    emergencyDeskLabel: '২৪/৭ ইমার্জেন্সি',
    checkOnMaps: 'গুগল ম্যাপে ফোন নম্বর ও তথ্য দেখুন',
    showAllHospitalsBtn: 'সব হাসপাতাল দেখুন',
    noMatchTitle: 'এই ফিল্টারে কোনো হাসপাতাল পাওয়া যায়নি',
    noMatchDesc:
      'কাছাকাছি সব সরকারি ও বেসরকারি হাসপাতাল দেখতে ফিল্টার রিসেট করুন বা "শুধু বেড খালি আছে" বন্ধ করুন।',
  },
  hi: {
    title: 'रोग या विभाग के अनुसार नजदीकी सरकारी और निजी अस्पताल',
    subtitle:
      'नीचे कोई भी रोग या विभाग चुनें — अपनी लोकेशन के सबसे नजदीकी सरकारी व निजी अस्पताल, बेड खाली हैं या नहीं और उस रोग का अनुमानित खर्च एक साथ देखें।',
    searchPlaceholder: 'रोग खोजें: हृदय, कैंसर, प्रसूति, बुखार, किडनी, हड्डी...',
    hospCountSuffix: 'अस्पताल',
    hospitalsNearLabel: 'अस्पताल सबसे नजदीक से दूर के क्रम में · लोकेशन:',
    filterAll: 'सभी अस्पताल',
    filterGovt: 'सरकारी अस्पताल',
    filterPrivate: 'निजी अस्पताल',
    bedsOnlyLabel: 'खाली बेड उपलब्ध',
    sortNearest: 'सबसे नजदीक (किमी)',
    sortCost: 'सबसे कम खर्च',
    sortRating: 'शीर्ष रेटेड',
    govtTag: 'सरकारी अस्पताल',
    privateTag: 'निजी अस्पताल',
    bedsHeading: 'बेड की उपलब्धता',
    bedsAvailable: 'बेड खाली हैं',
    bedsLimited: 'सीमित बेड बचे हैं',
    bedsFull: 'बेड भरे हैं — इमरजेंसी कॉल करें',
    bedsCallConfirm: 'लाइव बेड की जानकारी के लिए एडमिशन डेस्क पर कॉल करें',
    bedsCallNote:
      'स्थानीय अस्पतालों में वार्ड और आईसीयू बेड की स्थिति लगातार बदलती रहती है। मरीज ले जाने से पहले फोन पर पुष्टि करें।',
    generalWard: 'जनरल वार्ड',
    icuWard: 'आईसीयू / सीसीयू',
    emergencyWard: 'इमरजेंसी',
    freeBedsSuffix: 'खाली',
    costHeadingPrefix: 'अनुमानित उपचार खर्च ·',
    opdLabel: 'ओपीडी / टिकट',
    bedPerDayLabel: 'वार्ड बेड / दिन',
    estTreatmentLabel: 'अनुमानित उपचार',
    freeWord: 'निशुल्क',
    perDay: '/दिन',
    costDisclaimer:
      'यह केवल अनुमानित खर्च है — सटीक पैकेज व आयुष्मान भारत / सरकारी योजना की पुष्टि अस्पताल बिलिंग डेस्क पर करें।',
    schemesLabel: 'योजनाएं',
    phoneHeading: 'अस्पताल एवं एडमिशन फोन',
    emergencyDeskLabel: '24/7 इमरजेंसी',
    checkOnMaps: 'Google Maps पर फोन नंबर व विवरण देखें',
    showAllHospitalsBtn: 'सभी अस्पताल दिखाएं',
    noMatchTitle: 'इस फिल्टर में कोई अस्पताल नहीं मिला',
    noMatchDesc:
      'अपने आसपास के सभी सरकारी व निजी अस्पताल देखने के लिए फिल्टर रीसेट करें।',
  },
};

function hospitalSupportsDepartment(hospital: HealthcareProvider, deptId: DepartmentId): boolean {
  if (hospital.supportedDepartments && hospital.supportedDepartments.length > 0) {
    return hospital.supportedDepartments.includes(deptId);
  }
  return true;
}

export function HospitalDepartmentFinder({
  hospitals,
  locationLabel,
  lang,
  t,
  savedProviderIds,
  onToggleSave,
  onGetDirections,
  onOpenDetails,
  onDepartmentChange,
}: HospitalDepartmentFinderProps) {
  const c = COPY[lang];
  const [selectedDept, setSelectedDept] = useState<DepartmentId>('general_medicine');
  const [deptQuery, setDeptQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [confirmedBedsOnly, setConfirmedBedsOnly] = useState(false);
  const [sortBy, setSortBy] = useState<HospitalSort>('nearest');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const countsByDept = useMemo(() => {
    const map: Record<string, number> = {};
    for (const dept of MEDICAL_DEPARTMENTS) {
      map[dept.id] = hospitals.filter((h) => hospitalSupportsDepartment(h, dept.id)).length;
    }
    return map;
  }, [hospitals]);

  const filteredDepartments = useMemo(() => {
    const q = deptQuery.trim().toLowerCase();
    if (!q) return MEDICAL_DEPARTMENTS;
    return MEDICAL_DEPARTMENTS.filter((dept) => {
      const text = [
        dept.name.en,
        dept.name.bn,
        dept.name.hi,
        dept.conditions.en,
        dept.conditions.bn,
        dept.conditions.hi,
        ...dept.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [deptQuery]);

  const activeDepartment: MedicalDepartmentMeta =
    MEDICAL_DEPARTMENTS.find((d) => d.id === selectedDept) || MEDICAL_DEPARTMENTS[0];

  const deptBaseHospitals = useMemo(
    () => hospitals.filter((h) => hospitalSupportsDepartment(h, selectedDept)),
    [hospitals, selectedDept]
  );

  const govtCount = useMemo(
    () => deptBaseHospitals.filter((h) => getHospitalOwnership(h) === 'government').length,
    [deptBaseHospitals]
  );

  const privateCount = useMemo(
    () => deptBaseHospitals.filter((h) => getHospitalOwnership(h) === 'private').length,
    [deptBaseHospitals]
  );

  const visibleHospitals = useMemo(() => {
    const filtered = deptBaseHospitals.filter((h) => {
      const ownership = getHospitalOwnership(h);
      if (ownershipFilter !== 'all' && ownership !== ownershipFilter) return false;
      if (confirmedBedsOnly) {
        const status = h.bedAvailability?.status;
        if (status !== 'available' && status !== 'limited') return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'cost') {
        const costA = getEstimatedCostForHospital(a, selectedDept).treatmentMin;
        const costB = getEstimatedCostForHospital(b, selectedDept).treatmentMin;
        return costA - costB || (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      }
      if (sortBy === 'rating') {
        return b.rating - a.rating || (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      }
      return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
    });
  }, [deptBaseHospitals, ownershipFilter, confirmedBedsOnly, sortBy, selectedDept]);

  const handleSelectDepartment = (deptId: DepartmentId) => {
    setSelectedDept(deptId);
    onDepartmentChange?.(deptId);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleCopyPhone = (id: string, phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  return (
    <div className="space-y-4">
      {/* Step 1: Disease / Department Picker */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              {c.title}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">{c.subtitle}</p>
          </div>

          <div className="relative w-full">
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={deptQuery}
              onChange={(e) => setDeptQuery(e.target.value)}
              placeholder={c.searchPlaceholder}
              aria-label={c.searchPlaceholder}
              className="w-full min-h-[46px] pl-10 pr-10 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-sm text-slate-900 placeholder:text-slate-500 bg-white"
            />
            {deptQuery && (
              <button
                type="button"
                onClick={() => setDeptQuery('')}
                aria-label="Clear disease search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label={c.title}
          className="grid grid-cols-1 gap-2.5"
        >
          {filteredDepartments.map((dept) => {
            const Icon = DEPARTMENT_ICONS[dept.id] || Stethoscope;
            const isSelected = dept.id === selectedDept;
            const count = countsByDept[dept.id] || 0;

            return (
              <button
                key={dept.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectDepartment(dept.id)}
                className={`min-h-[78px] p-4 rounded-2xl border-2 text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-800 text-white border-blue-900 shadow-sm'
                    : 'bg-slate-50/70 text-slate-900 border-slate-200 hover:border-blue-600 hover:bg-blue-50/40'
                }`}
              >
                <span
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-white/15 text-white'
                      : 'bg-white border border-slate-200 text-blue-800'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-extrabold text-base leading-snug">
                      {pickText(dept.name, lang)}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold shrink-0 tabular-nums ${
                        isSelected ? 'text-blue-100' : 'text-blue-800'
                      }`}
                    >
                      {count} {c.hospCountSuffix}
                    </span>
                  </div>
                  <p
                    className={`text-xs sm:text-sm leading-snug ${
                      isSelected ? 'text-blue-100' : 'text-slate-600'
                    }`}
                  >
                    {pickText(dept.conditions, lang)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Nearest Govt & Private Hospitals with Bed Vacancy & Approx Disease Cost */}
      <section ref={resultsRef} className="space-y-4 scroll-mt-20">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5">
          <div className="flex flex-col gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-blue-800">
                {pickText(activeDepartment.conditions, lang)}
              </p>
              <h3 className="text-lg font-extrabold text-slate-900">
                {pickText(activeDepartment.name, lang)}
              </h3>
              <p className="text-xs text-slate-600 tabular-nums">
                <span className="font-bold text-slate-900">{visibleHospitals.length}</span>{' '}
                {c.hospitalsNearLabel}{' '}
                <span className="font-semibold text-slate-800">{locationLabel}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmedBedsOnly((prev) => !prev)}
                aria-pressed={confirmedBedsOnly}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  confirmedBedsOnly
                    ? 'bg-emerald-800 text-white border-emerald-800'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <BedDouble className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{c.bedsOnlyLabel}</span>
              </button>

              <select
                aria-label="Sort hospitals"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as HospitalSort)}
                className="min-h-[38px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 cursor-pointer"
              >
                <option value="nearest">{c.sortNearest}</option>
                <option value="cost">{c.sortCost}</option>
                <option value="rating">{c.sortRating}</option>
              </select>
            </div>
          </div>

          {/* 1-Tap Government (Sarkari) vs Private (Besarkari) Segmented Control */}
          <div
            role="group"
            aria-label="Filter Government or Private hospitals"
            className="grid grid-cols-1 gap-1.5 p-1 bg-slate-100 rounded-xl"
          >
            {(
              [
                { id: 'all', label: c.filterAll, count: deptBaseHospitals.length },
                { id: 'government', label: c.filterGovt, count: govtCount },
                { id: 'private', label: c.filterPrivate, count: privateCount },
              ] as Array<{ id: OwnershipFilter; label: string; count: number }>
            ).map((opt) => {
              const active = ownershipFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOwnershipFilter(opt.id)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-blue-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    ({opt.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hospital Results Grid */}
        {visibleHospitals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
            <h4 className="text-lg font-bold text-slate-900">{c.noMatchTitle}</h4>
            <p className="text-xs text-slate-600">{c.noMatchDesc}</p>
            <button
              type="button"
              onClick={() => {
                setOwnershipFilter('all');
                setConfirmedBedsOnly(false);
              }}
              className="min-h-[44px] px-5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-bold cursor-pointer"
            >
              {c.showAllHospitalsBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {visibleHospitals.map((hospital) => {
              const name = pickText(hospital.name, lang);
              const specialty = pickText(hospital.specialty, lang);
              const address = pickText(hospital.address, lang);
              const landmark = pickText(hospital.landmark, lang);
              const ownership = getHospitalOwnership(hospital);
              const isGovt = ownership === 'government';
              const isSaved = savedProviderIds.includes(hospital.id);
              const beds = hospital.bedAvailability;
              const hasConfirmedBeds =
                beds && beds.status !== 'call_to_confirm' && beds.generalTotal > 0;
              const cost = getEstimatedCostForHospital(hospital, selectedDept);
              const primaryPhone = hospital.emergencyPhone || hospital.phone;
              const hasPhone = Boolean(primaryPhone && primaryPhone.trim().length >= 6);
              const mapsFallbackUrl =
                hospital.googleMapsUri ||
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`;

              const bedStatusText =
                beds?.status === 'available'
                  ? c.bedsAvailable
                  : beds?.status === 'limited'
                  ? c.bedsLimited
                  : beds?.status === 'full'
                  ? c.bedsFull
                  : c.bedsCallConfirm;

              const bedStatusColor =
                beds?.status === 'available'
                  ? 'text-emerald-800'
                  : beds?.status === 'limited'
                  ? 'text-amber-800'
                  : beds?.status === 'full'
                  ? 'text-red-700'
                  : 'text-slate-800';

              return (
                <article
                  key={hospital.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 transition-colors p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xs"
                >
                  <div className="space-y-4">
                    {/* Header: Clean Unboxed Ownership Kicker + Distance + Rating */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-bold">
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              isGovt ? 'text-emerald-800' : 'text-indigo-800'
                            }`}
                          >
                            {isGovt ? (
                              <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                            ) : (
                              <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            )}
                            <span>{isGovt ? c.govtTag : c.privateTag}</span>
                          </span>
                          {hospital.distanceKm !== undefined && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-blue-800 font-mono tabular-nums">
                                {hospital.distanceKm >= 100
                                  ? `${Math.round(hospital.distanceKm).toLocaleString()} ${t.kmAway}`
                                  : `${hospital.distanceKm.toFixed(1)} ${t.kmAway}`}
                              </span>
                            </>
                          )}
                          {hospital.is24x7 && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-slate-600 font-semibold">{t.open24x7}</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenDetails(hospital)}
                          className="text-left text-lg sm:text-xl font-extrabold text-slate-900 hover:text-blue-800 transition-colors cursor-pointer leading-snug"
                        >
                          {name}
                        </button>

                        <p className="text-sm font-medium text-slate-700">{specialty}</p>
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <div className="inline-flex items-center gap-1 text-slate-900 font-extrabold text-base tabular-nums">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                          <span>{hospital.rating.toFixed(1)}</span>
                        </div>
                        {hospital.reviewCount > 0 && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            {hospital.reviewCount} {t.verifiedReviews}
                          </p>
                        )}
                        {hospital.verified && (
                          <p className="inline-flex items-center justify-end gap-1 text-xs font-semibold text-emerald-800">
                            <Award className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.verified}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Section A: Bed Availability (Bed Khali Ache Kina) */}
                    <div className="rounded-xl bg-slate-50 p-4 space-y-3 border border-slate-200/80">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                          <BedDouble className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
                          <span>{c.bedsHeading}</span>
                        </span>
                        <span className={`text-xs sm:text-sm font-extrabold ${bedStatusColor}`}>
                          {bedStatusText}
                        </span>
                      </div>

                      {hasConfirmedBeds && beds ? (
                        <>
                          <div className="grid grid-cols-3 divide-x divide-slate-200 pt-1">
                            <div className="pr-2.5 space-y-0.5">
                              <p className="text-xs text-slate-600">{c.generalWard}</p>
                              <p className="font-mono text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                                {beds.generalAvailable}
                                <span className="text-xs font-medium text-slate-500">
                                  /{beds.generalTotal}
                                </span>
                              </p>
                              <p className="text-xs font-semibold text-emerald-800">
                                {c.freeBedsSuffix}
                              </p>
                            </div>
                            <div className="px-2.5 space-y-0.5">
                              <p className="text-xs text-slate-600">{c.icuWard}</p>
                              <p className="font-mono text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                                {beds.icuAvailable}
                                <span className="text-xs font-medium text-slate-500">
                                  /{beds.icuTotal}
                                </span>
                              </p>
                              <p
                                className={`text-xs font-semibold ${
                                  beds.icuAvailable > 0 ? 'text-emerald-800' : 'text-red-700'
                                }`}
                              >
                                {c.freeBedsSuffix}
                              </p>
                            </div>
                            <div className="pl-2.5 space-y-0.5">
                              <p className="text-xs text-slate-600">{c.emergencyWard}</p>
                              <p className="font-mono text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                                {beds.emergencyAvailable}
                                <span className="text-xs font-medium text-slate-500">
                                  /{beds.emergencyTotal}
                                </span>
                              </p>
                              <p className="text-xs font-semibold text-emerald-800">
                                {c.freeBedsSuffix}
                              </p>
                            </div>
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1 border-t border-slate-200/70">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {t.lastUpdatedLabel}: {beds.lastUpdated}
                            </span>
                          </p>
                        </>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {c.bedsCallNote}
                        </p>
                      )}
                    </div>

                    {/* Section B: Disease-Wise Approximate Cost Breakdown */}
                    <div
                      className={`rounded-xl p-4 space-y-2.5 border ${
                        isGovt
                          ? 'bg-emerald-50/55 border-emerald-200/80'
                          : 'bg-blue-50/55 border-blue-200/80'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <IndianRupee
                          className={`w-4 h-4 shrink-0 ${
                            isGovt ? 'text-emerald-800' : 'text-blue-800'
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          {c.costHeadingPrefix} {pickText(activeDepartment.name, lang)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 pt-0.5">
                        <div>
                          <p className="text-xs text-slate-600">{c.opdLabel}</p>
                          <p className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatRupeeRange(cost.opdMin, cost.opdMax, c.freeWord)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600">{c.bedPerDayLabel}</p>
                          <p className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatRupeeRange(cost.wardPerDayMin, cost.wardPerDayMax, c.freeWord)}
                            {cost.wardPerDayMax > 0 ? c.perDay : ''}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-600">{c.estTreatmentLabel}</p>
                          <p
                            className={`font-mono text-sm sm:text-base font-extrabold tabular-nums ${
                              isGovt ? 'text-emerald-900' : 'text-blue-900'
                            }`}
                          >
                            {formatRupeeRange(cost.treatmentMin, cost.treatmentMax, c.freeWord)}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-200/70">
                        {pickText(cost.packageNote, lang)}
                      </p>

                      {hospital.govtSchemes && hospital.govtSchemes.length > 0 && (
                        <p className="text-xs font-semibold text-emerald-900">
                          {c.schemesLabel}: {hospital.govtSchemes.join(' · ')}
                        </p>
                      )}

                      <p className="text-[11px] text-slate-500 leading-snug">{c.costDisclaimer}</p>
                    </div>

                    {/* Section C: Contact Phone + Location */}
                    <div className="space-y-2.5 text-sm text-slate-700">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-500">{c.phoneHeading}</p>
                          {hasPhone ? (
                            <div className="flex items-center gap-2 flex-wrap">
                              <a
                                href={`tel:${primaryPhone.replace(/[^\d+]/g, '')}`}
                                className="font-mono text-base font-extrabold text-slate-900 hover:text-blue-800 underline decoration-blue-400 underline-offset-2"
                              >
                                {primaryPhone}
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyPhone(hospital.id, primaryPhone)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                              >
                                {copiedId === hospital.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                                    <span>{t.copied}</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>{t.copyNumber}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          ) : (
                            <a
                              href={mapsFallbackUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-bold text-blue-800 underline underline-offset-2"
                            >
                              {c.checkOnMaps} →
                            </a>
                          )}
                        </div>

                        {hospital.emergencyPhone &&
                          hospital.phone &&
                          hospital.emergencyPhone !== hospital.phone && (
                            <div className="text-xs text-slate-600">
                              <span className="font-bold text-red-700">
                                {c.emergencyDeskLabel}:
                              </span>{' '}
                              <span className="font-mono font-semibold text-slate-800">
                                {hospital.emergencyPhone}
                              </span>
                            </div>
                          )}
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin
                          className="w-4 h-4 text-blue-800 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-slate-700 leading-snug">{address}</p>
                          {landmark && <p className="text-xs text-slate-500 mt-0.5">{landmark}</p>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 1-Tap Accessible Actions (48px+ touch targets) */}
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      {hasPhone ? (
                        <a
                          href={`tel:${primaryPhone.replace(/[^\d+]/g, '')}`}
                          className="min-h-[48px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.callNow}</span>
                        </a>
                      ) : (
                        <a
                          href={mapsFallbackUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[48px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Google Maps</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => onGetDirections(hospital)}
                        className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.directions}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleSave(hospital.id)}
                        aria-pressed={isSaved}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          isSaved
                            ? 'bg-amber-50 border-amber-400 text-amber-950'
                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 shrink-0 ${
                            isSaved ? 'fill-amber-500 text-amber-600' : ''
                          }`}
                          aria-hidden="true"
                        />
                        <span>{isSaved ? t.saved : t.save}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenDetails(hospital)}
                        className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs sm:text-sm font-bold cursor-pointer truncate"
                      >
                        {t.viewFullProfile.split('&')[0].trim()}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
