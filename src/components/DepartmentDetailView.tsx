import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import {
  SPECIALIST_DOCTORS,
  getDepartmentById,
  type DepartmentSlug,
  type DistrictOption,
  type SpecialistDoctor,
} from '../data/doctorsKhojData';
import {
  calculateDistanceKm,
  useHyperLocalDoctors,
} from '../hooks/useHyperLocalDoctors';
import type { DoctorLiveQueueState } from '../hooks/useLiveQueueSync';
import { formatRelativeTime, formatTodayDisplayDate, getTodayDateKey } from '../lib/liveDate';
import { AdBannerSlot } from './AdBannerSlot';
import { DepartmentIcon } from './DepartmentIcon';

type FilterChip = 'available' | 'lowest_fee' | 'nearest' | 'swasthya_sathi';

interface DepartmentDetailViewProps {
  departmentId: DepartmentSlug;
  selectedDistrict: DistrictOption;
  queueMap: Record<string, DoctorLiveQueueState>;
  onBack: () => void;
  onBookToken: (doctor: SpecialistDoctor) => void;
  bookedDoctorIds: string[];
}

export function DepartmentDetailView({
  departmentId,
  selectedDistrict,
  queueMap,
  onBack,
  onBookToken,
  bookedDoctorIds,
}: DepartmentDetailViewProps) {
  const department = getDepartmentById(departmentId);
  const [activeFilter, setActiveFilter] = useState<FilterChip>('nearest');

  // Dynamically fetch live clinics & doctors around the EXACT entered village/town/locality/PIN
  const {
    liveClinics,
    loading: loadingLiveClinics,
    lastUpdatedAt,
    refreshNow,
  } = useHyperLocalDoctors(selectedDistrict, departmentId);
  const todayKey = getTodayDateKey();
  const todayDisplay = formatTodayDisplayDate();

  const doctors = useMemo(() => {
    const deptDoctors = SPECIALIST_DOCTORS.filter((d) => d.departmentId === departmentId).map(
      (doc) => ({
        ...doc,
        distanceKm: calculateDistanceKm(
          selectedDistrict.lat,
          selectedDistrict.lng,
          doc.lat,
          doc.lng
        ),
      })
    );

    let list = [...deptDoctors];
    if (activeFilter === 'available') {
      list = list.filter((d) => {
        const live = queueMap[d.id];
        return d.availableNow && !live?.chamberClosed;
      });
    } else if (activeFilter === 'swasthya_sathi') {
      list = list.filter((d) => d.swasthyaSathi);
    }

    list.sort((a, b) => {
      if (activeFilter === 'nearest') {
        return a.distanceKm - b.distanceKm;
      }
      const aFeatured = a.rating >= 4.9 ? 1 : 0;
      const bFeatured = b.rating >= 4.9 ? 1 : 0;
      if (aFeatured !== bFeatured) return bFeatured - aFeatured;

      if (activeFilter === 'lowest_fee') {
        return a.fee - b.fee;
      }
      return a.distanceKm - b.distanceKm;
    });

    return list;
  }, [departmentId, activeFilter, queueMap, selectedDistrict.lat, selectedDistrict.lng]);

  const filterChips: Array<{ id: FilterChip; labelEn: string; labelBn: string }> = [
    { id: 'nearest', labelEn: 'Nearest', labelBn: 'সবচেয়ে কাছে' },
    { id: 'available', labelEn: 'Available Now', labelBn: 'এখন উপলব্ধ' },
    { id: 'lowest_fee', labelEn: 'Lowest Fee', labelBn: 'কম ফি' },
    { id: 'swasthya_sathi', labelEn: 'Swasthya Sathi', labelBn: 'স্বাস্থ্যসাথী' },
  ];

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Department Top Bar */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go Back"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                {department.nameEn} | {department.nameBn}
              </h1>
              <p className="text-xs font-medium text-teal-100 truncate">
                Near {selectedDistrict.nameEn} · {department.symptomsEn}
              </p>
            </div>
          </div>

          {/* Interactive Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar pb-0.5">
            {filterChips.map((chip) => {
              const selected = activeFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActiveFilter(chip.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-white text-[#00695C] shadow-xs'
                      : 'bg-white/14 text-white hover:bg-white/22'
                  }`}
                >
                  {chip.labelEn} ({chip.labelBn})
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Department Summary Strip + Live Hyper-Local Clinics + Verified Specialist Cards */}
      <div className="dk-app-inner px-4 pt-4 space-y-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 flex items-center gap-3">
          <DepartmentIcon department={department} size="md" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">
              Symptoms Treated (চিকিৎসা করা হয়): {department.symptomsEn}
            </p>
            <p className="text-xs font-semibold text-[#00897B] mt-0.5">
              {department.symptomsBn} · Showing distances from {selectedDistrict.nameEn}
            </p>
          </div>
        </div>

        {/* Dynamic Hyper-Local Doctors & Clinics near exact entered village/town/locality/PIN */}
        <section className="bg-white rounded-2xl border border-[#B2DFDB] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#00695C] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Live Clinics Near {selectedDistrict.nameEn}
                </span>
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Live for {todayDisplay}
                {lastUpdatedAt ? ` · Updated ${formatRelativeTime(lastUpdatedAt)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={refreshNow}
              disabled={loadingLiveClinics}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-60"
            >
              {loadingLiveClinics ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Refresh</span>
            </button>
          </div>

          {!loadingLiveClinics && liveClinics.length === 0 ? (
            <p className="text-xs text-slate-500">
              Showing verified {department.nameEn} specialists below sorted by exact distance from{' '}
              <strong>{selectedDistrict.nameEn}</strong>.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {liveClinics.slice(0, 4).map((clinic) => (
                <div
                  key={clinic.id}
                  className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-slate-900 leading-snug">
                        {clinic.name}
                      </p>
                      <span className="text-[11px] font-mono font-extrabold text-[#00897B] tabular-nums shrink-0">
                        {clinic.distanceKm.toFixed(1)} km
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#00695C]">
                      {clinic.specialtyEn}
                    </p>
                    <p className="text-[11px] text-slate-600 line-clamp-2">{clinic.address}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={clinic.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-[#00897B] hover:bg-[#00695C] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Directions</span>
                    </a>
                    {clinic.phone && (
                      <a
                        href={`tel:${clinic.phone.replace(/\s+/g, '')}`}
                        className="min-h-[36px] px-3 rounded-lg bg-white border border-[#E2E8F0] text-slate-800 text-[11px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#00897B]" />
                        <span>Call</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {doctors.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">
              No doctors match this filter right now (এই ফিল্টারে কোনো ডাক্তার পাওয়া যায়নি)
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter('nearest')}
              className="min-h-[42px] px-4 rounded-xl bg-[#00897B] text-white text-xs font-extrabold cursor-pointer"
            >
              Show All Doctors (সব ডাক্তার দেখুন)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {doctors.map((doctor) => {
              const rawLive = queueMap[doctor.id];
              const liveState = rawLive && rawLive.dateKey === todayKey ? rawLive : undefined;
              const liveBookedToday = liveState?.bookedTodayCount ?? 0;
              const liveCurrentToken = liveState?.currentToken ?? 0;
              const liveNextToken = liveBookedToday + 1;
              const delayMins = liveState?.delayMins ?? 0;
              const isClosed = liveState?.chamberClosed ?? false;
              const aheadForNew = Math.max(0, liveNextToken - liveCurrentToken);
              const estWaitMins =
                (liveBookedToday === 0 && liveCurrentToken === 0
                  ? 0
                  : aheadForNew * doctor.avgMinsPerPatient) + delayMins;
              const isFeatured = doctor.rating >= 4.9;
              const alreadyBooked = bookedDoctorIds.includes(doctor.id);
              const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${doctor.lat},${doctor.lng}`;

              return (
                <article
                  key={doctor.id}
                  className={`bg-white rounded-2xl border shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between gap-3.5 ${
                    isFeatured ? 'border-[#00897B]/45 ring-1 ring-[#00897B]/15' : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="space-y-3">
                    {isFeatured && (
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E0F2F1]">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#00695C]">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          <span>Featured · Top Rated Doctor (সেরা ও বাছাইকৃত)</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Verified
                        </span>
                      </div>
                    )}

                    {/* Top Row: Avatar + Name + Fee */}
                    <div className="flex items-start gap-3">
                      <div
                        className="relative w-14 h-14 rounded-full flex items-center justify-center font-extrabold text-base shrink-0"
                        style={{
                          backgroundColor: doctor.avatarBg,
                          color: doctor.avatarText,
                        }}
                      >
                        {doctor.initials}
                        {doctor.availableNow && !isClosed && (
                          <span
                            title="Available Now"
                            className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                              {doctor.name}
                            </h2>
                            <p className="text-xs font-bold text-[#00897B]">{doctor.nameBn}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-base font-extrabold text-slate-900 font-mono tabular-nums">
                              ₹{doctor.fee}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500">Fee (ফি)</p>
                          </div>
                        </div>

                        <p className="text-xs font-medium text-slate-600">
                          {doctor.qualification}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 pt-0.5">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-800 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {doctor.rating.toFixed(1)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{doctor.experienceYears} yrs exp</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-bold text-[#00897B] tabular-nums">
                            {doctor.distanceKm.toFixed(1)} km away
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hospital / Chamber + Timings + Swasthya Sathi */}
                    <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong className="text-slate-900">{doctor.hospital}</strong> ·{' '}
                          {doctor.area}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>{doctor.timings}</span>
                      </p>
                      {doctor.swasthyaSathi && (
                        <p className="flex items-center gap-1.5 text-emerald-700 font-bold">
                          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Swasthya Sathi Accepted (স্বাস্থ্যসাথী কার্ড গ্রহণযোগ্য)</span>
                        </p>
                      )}
                    </div>

                    {/* Real-Time Synced Live Queue Readout */}
                    {isClosed ? (
                      <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-extrabold text-[#E53935]">
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Chamber Closed Today (আজ চেম্বার বন্ধ আছে)</span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="rounded-xl bg-[#E0F2F1]/60 border border-[#B2DFDB] px-3.5 py-2.5 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#00695C] inline-flex items-center gap-1.5 tabular-nums">
                              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                              {liveBookedToday} {liveBookedToday === 1 ? 'patient' : 'patients'} booked today
                            </span>
                            <span className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>{liveState?.updatedAt ? formatRelativeTime(liveState.updatedAt) : 'Live today'}</span>
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-700 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Ticket className="w-3.5 h-3.5 text-[#00897B]" aria-hidden="true" />
                              {liveCurrentToken > 0 ? `Now Serving: #${liveCurrentToken}` : 'Queue opens shortly'}
                            </span>
                            <span>
                              Next: #{liveNextToken}
                              {estWaitMins > 0 ? ` · ~${estWaitMins}m wait` : ''}
                            </span>
                          </div>
                        </div>
                        {delayMins > 0 && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                            <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            <span>
                              Doctor delayed by {delayMins} mins (ডাক্তার {delayMins} মিনিট দেরিতে
                              আসবেন)
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Two Primary Buttons: Book Token & Clinic Map/Call */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={isClosed && !alreadyBooked}
                      onClick={() => onBookToken(doctor)}
                      className={`min-h-[46px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                        alreadyBooked
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : isClosed
                          ? 'bg-slate-300 text-slate-700'
                          : 'bg-[#00897B] hover:bg-[#00695C] text-white'
                      }`}
                    >
                      {alreadyBooked ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Booked ✓ (বুক হয়েছে)</span>
                        </>
                      ) : isClosed ? (
                        <span>Closed Today (বন্ধ)</span>
                      ) : (
                        <>
                          <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Book Token (সিরিয়াল নিন)</span>
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[46px] px-2 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5 text-[#00897B] shrink-0" aria-hidden="true" />
                        <span>Clinic Map</span>
                      </a>
                      <a
                        href={`tel:${doctor.phone.replace(/\s+/g, '')}`}
                        aria-label={`Call ${doctor.name}`}
                        className="min-h-[46px] px-2 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#00897B] shrink-0" aria-hidden="true" />
                        <span>Call</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Clean Non-Intrusive Banner Ad Slot */}
        <AdBannerSlot slotId="dk-dept-directory-banner-01" variant="health_checkup" />
      </div>
    </div>
  );
}
