import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Baby,
  Bone,
  Bookmark,
  Brain,
  Check,
  Clock,
  Copy,
  Ear,
  Eye,
  Flame,
  Globe2,
  HeartPulse,
  MapPin,
  MessageCircle,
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
import { pickText, type UIStrings } from '../i18n/translations';
import type {
  DepartmentId,
  HealthcareProvider,
  LanguageCode,
} from '../types/healthcare';

interface DoctorDepartmentFinderProps {
  doctors: HealthcareProvider[];
  lang: LanguageCode;
  t: UIStrings;
  savedProviderIds: string[];
  onToggleSave: (providerId: string) => void;
  onGetDirections: (provider: HealthcareProvider) => void;
  onOpenDetails: (provider: HealthcareProvider) => void;
  initialDepartment?: DepartmentId;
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

type ReachFilter = 'all' | 'nearby' | 'national_top';
type DoctorSort = 'near_to_far' | 'rating' | 'fee';

export function DoctorDepartmentFinder({
  doctors,
  lang,
  t,
  savedProviderIds,
  onToggleSave,
  onGetDirections,
  onOpenDetails,
  initialDepartment,
  onDepartmentChange,
}: DoctorDepartmentFinderProps) {
  const [selectedDept, setSelectedDept] = useState<DepartmentId>(initialDepartment || 'cardiology');
  const [deptQuery, setDeptQuery] = useState('');
  const [reachFilter, setReachFilter] = useState<ReachFilter>('all');
  const [sortBy, setSortBy] = useState<DoctorSort>('near_to_far');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialDepartment) {
      setSelectedDept(initialDepartment);
      setReachFilter('all');
    }
  }, [initialDepartment]);

  // Count how many doctors belong to each department
  const countsByDept = useMemo(() => {
    const map: Record<string, number> = {};
    for (const doc of doctors) {
      if (doc.departmentId) {
        map[doc.departmentId] = (map[doc.departmentId] || 0) + 1;
      }
    }
    return map;
  }, [doctors]);

  // Filter the 18 departments by disease/symptom/department name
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

  // Doctors for the chosen department, sorted strictly nearest km -> farthest km by default
  const departmentDoctors = useMemo(() => {
    const matches = doctors.filter((doc) => {
      if (doc.departmentId !== selectedDept) return false;
      if (reachFilter === 'nearby') {
        return (doc.distanceKm ?? 9999) <= 50;
      }
      if (reachFilter === 'national_top') {
        return (doc.distanceKm ?? 0) > 50 || doc.reachTier === 'national_top';
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'rating') {
        return b.rating - a.rating || (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      }
      if (sortBy === 'fee') {
        const feeA = a.feeMin > 0 ? a.feeMin : 999999;
        const feeB = b.feeMin > 0 ? b.feeMin : 999999;
        return feeA - feeB || (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      }
      return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
    });
  }, [doctors, selectedDept, reachFilter, sortBy]);

  const handleSelectDepartment = (deptId: DepartmentId) => {
    setSelectedDept(deptId);
    setReachFilter('all');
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
      {/* Step 1: 18 Medical Departments covering Dental to Cancer */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-col gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              {t.deptFinderTitle}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t.deptFinderSubtitle}
            </p>
          </div>

          {/* Quick Disease / Symptom Filter */}
          <div className="relative w-full">
            <Search
              className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={deptQuery}
              onChange={(e) => setDeptQuery(e.target.value)}
              placeholder={t.deptSearchPlaceholder}
              aria-label={t.deptSearchPlaceholder}
              className="w-full min-h-[46px] pl-10 pr-10 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-sm text-slate-900 placeholder:text-slate-500 bg-white"
            />
            {deptQuery && (
              <button
                type="button"
                onClick={() => setDeptQuery('')}
                aria-label="Clear department search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* High-Contrast 18-Department Interactive List */}
        <div
          role="radiogroup"
          aria-label={t.deptFinderTitle}
          className="grid grid-cols-1 gap-2.5"
        >
          {filteredDepartments.map((dept) => {
            const Icon = DEPARTMENT_ICONS[dept.id] || Stethoscope;
            const isSelected = dept.id === selectedDept;
            const docCount = countsByDept[dept.id] || 0;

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
                      {docCount} {t.deptCountLabel}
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

        {filteredDepartments.length === 0 && (
          <div className="p-6 text-center rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-base font-bold text-slate-900">{t.noResultsTitle}</p>
            <button
              type="button"
              onClick={() => setDeptQuery('')}
              className="min-h-[44px] px-5 rounded-xl bg-blue-800 text-white text-sm font-bold cursor-pointer"
            >
              {t.deptShowAllDepts}
            </button>
          </div>
        )}
      </section>

      {/* Step 2: Best of Best Doctors (Nearby -> National Top Specialists) */}
      <section ref={resultsRef} className="space-y-4 scroll-mt-20">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-3">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
              {pickText(activeDepartment.conditions, lang)}
            </p>
            <h3 className="text-lg font-extrabold text-slate-900">
              {pickText(activeDepartment.name, lang)}
            </h3>
            <p className="text-xs text-slate-600 tabular-nums">
              {departmentDoctors.length} {t.deptDoctorsFound}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter doctor reach"
              className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl gap-1"
            >
              {(
                [
                  { id: 'all', label: t.deptReachAll },
                  { id: 'nearby', label: t.deptReachNearby },
                  { id: 'national_top', label: t.deptReachNational },
                ] as Array<{ id: ReachFilter; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReachFilter(opt.id)}
                  className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    reachFilter === opt.id
                      ? 'bg-white text-blue-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Sort specialists"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as DoctorSort)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 cursor-pointer"
            >
              <option value="near_to_far">{t.deptReachAll}</option>
              <option value="rating">{t.sortRating}</option>
              <option value="fee">{t.sortFee}</option>
            </select>
          </div>
        </div>

        {/* Specialist Doctor Cards */}
        <div className="grid grid-cols-1 gap-3.5">
          {departmentDoctors.map((doctor) => {
            const name = pickText(doctor.name, lang);
            const specialty = pickText(doctor.specialty, lang);
            const facility = pickText(doctor.facilityName, lang);
            const address = pickText(doctor.address, lang);
            const city = pickText(doctor.cityLabel, lang);
            const primaryHours = doctor.visitingHours[0];
            const isSaved = savedProviderIds.includes(doctor.id);
            const dist = doctor.distanceKm ?? 9999;
            const isNational = dist > 150;
            const isRegional = dist > 25 && dist <= 150;
            const hasPhone = Boolean(doctor.phone && doctor.phone.trim().length >= 6);
            const cleanWa = (doctor.whatsapp || '').replace(/[^\d]/g, '');
            const waUrl = cleanWa
              ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(t.whatsappTemplate(name))}`
              : '';
            const reachText = isNational
              ? t.deptNationalBadge
              : isRegional
              ? t.deptRegionalBadge
              : t.deptLocalBadge;

            return (
              <article
                key={doctor.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 transition-colors p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xs"
              >
                <div className="space-y-4">
                  {/* Top Row: Photo/Avatar + Doctor Identity + Rating */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      {doctor.imageUrl ? (
                        <img
                          src={doctor.imageUrl}
                          alt={name}
                          className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 flex items-center justify-center shrink-0">
                          <Stethoscope className="w-7 h-7" aria-hidden="true" />
                        </div>
                      )}

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                          {isNational ? (
                            <Globe2 className="w-3.5 h-3.5 text-indigo-700 shrink-0" aria-hidden="true" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                          )}
                          <span className={isNational ? 'text-indigo-800' : 'text-blue-800'}>
                            {reachText}
                            {city ? ` · ${city}` : ''}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenDetails(doctor)}
                          className="text-left text-lg sm:text-xl font-extrabold text-slate-900 hover:text-blue-800 transition-colors cursor-pointer leading-snug"
                        >
                          {name}
                        </button>

                        <p className="text-sm font-semibold text-blue-900">{specialty}</p>

                        {doctor.qualifications && (
                          <p className="text-xs sm:text-sm text-slate-600">
                            {doctor.qualifications}
                            {doctor.experienceYears
                              ? ` · ${doctor.experienceYears} ${t.yearsExp}`
                              : ''}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div className="inline-flex items-center gap-1 text-slate-900 font-extrabold text-base tabular-nums">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                        <span>{doctor.rating.toFixed(1)}</span>
                      </div>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {doctor.reviewCount} {t.verifiedReviews}
                      </p>
                      {doctor.verified && (
                        <p className="inline-flex items-center justify-end gap-1 text-xs font-semibold text-emerald-800">
                          <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.verified}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Direct Contact Phone + Fee Strip (Always Visible for Elderly Users) */}
                  <div className="rounded-xl bg-blue-50/75 border border-blue-200 p-3.5 grid grid-cols-1 gap-2.5">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold uppercase tracking-wide text-blue-900">
                        {t.deptDirectPhoneLabel}
                      </p>
                      {hasPhone ? (
                        <div className="flex items-center gap-2 flex-wrap">
                          <a
                            href={`tel:${doctor.phone.replace(/[^\d+]/g, '')}`}
                            className="font-mono text-base sm:text-lg font-extrabold text-slate-900 hover:text-blue-900 underline decoration-blue-400 underline-offset-2"
                          >
                            {doctor.phone}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(doctor.id, doctor.phone)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-white border border-blue-300 text-xs font-bold text-blue-900 hover:bg-blue-100 inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === doctor.id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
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
                          href={
                            doctor.googleMapsUri ||
                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-bold text-blue-900 underline underline-offset-2"
                        >
                          Check phone on Google Maps →
                        </a>
                      )}
                    </div>

                    <div className="sm:text-right sm:border-l sm:border-blue-200 sm:pl-3 space-y-0.5">
                      <p className="text-xs font-semibold text-slate-600">
                        {pickText(doctor.feeLabel, lang)}
                      </p>
                      <p className="font-mono text-base sm:text-xl font-extrabold text-slate-900 tabular-nums">
                        {doctor.feeMin > 0
                          ? `₹${doctor.feeMin}${doctor.feeMax ? ` – ₹${doctor.feeMax}` : ''}`
                          : 'Call clinic'}
                      </p>
                    </div>
                  </div>

                  {/* Location, Distance & Visiting Hours */}
                  <div className="space-y-2 text-sm text-slate-700">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        {facility && <p className="font-bold text-slate-900">{facility}</p>}
                        <p className="text-slate-600 leading-snug">{address}</p>
                        {doctor.distanceKm !== undefined && (
                          <p className="text-xs font-bold text-blue-800 mt-0.5 tabular-nums">
                            {doctor.distanceKm >= 100
                              ? `${Math.round(doctor.distanceKm).toLocaleString()} ${t.kmAway}`
                              : `${doctor.distanceKm.toFixed(1)} ${t.kmAway}`}
                          </p>
                        )}
                      </div>
                    </div>

                    {primaryHours && (
                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {pickText(primaryHours.days, lang)}:
                          </span>{' '}
                          {primaryHours.hours}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 1-Tap Accessible Action Buttons (48px+ touch targets) */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    {hasPhone ? (
                      <a
                        href={`tel:${doctor.phone.replace(/[^\d+]/g, '')}`}
                        className="min-h-[48px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.callNow}</span>
                      </a>
                    ) : (
                      <a
                        href={
                          doctor.googleMapsUri ||
                          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[48px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Google Maps</span>
                      </a>
                    )}

                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.whatsappBook}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onGetDirections(doctor)}
                        className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.directions}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onGetDirections(doctor)}
                      className="min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Navigation className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.directions}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(doctor.id)}
                      aria-pressed={isSaved}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSaved
                          ? 'bg-amber-50 border-amber-400 text-amber-950'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-amber-500 text-amber-600' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? t.saved : t.save}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenDetails(doctor)}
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
      </section>
    </div>
  );
}
