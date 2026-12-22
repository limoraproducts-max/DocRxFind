import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Ambulance,
  Baby,
  Bell,
  BellRing,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Droplets,
  FileScan,
  FlaskConical,
  Gift,
  HeartPulse,
  Loader2,
  Lock,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  Phone,
  Pill,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldPlus,
  Star,
  Stethoscope,
  Ticket,
  Users,
  Wind,
  X,
} from 'lucide-react';
import {
  MEDICAL_DEPARTMENTS,
  SPECIALIST_DOCTORS,
  type DepartmentSlug,
  type DistrictOption,
  type MedicineReminderItem,
  type SpecialistDoctor,
  type TokenBooking,
} from '../data/doctorsKhojData';
import {
  COMPREHENSIVE_MEDICINE_CATALOG,
  searchMedicinesByDiseaseOrName,
} from '../data/medicineDiseaseCatalog';
import {
  ALL_BLOOD_GROUPS,
  CHRONIC_DISEASE_MODULES,
  LAB_TEST_GUIDE,
  type BloodGroup,
} from '../data/superAppData';
import {
  calculateDistanceKm,
  useHyperLocalDoctors,
} from '../hooks/useHyperLocalDoctors';
import type { DoctorLiveQueueState } from '../hooks/useLiveQueueSync';
import { useBengaliVoiceSearch } from '../hooks/useBengaliVoiceSearch';
import { matchDepartmentsByQuery } from '../lib/bengaliSearchMatcher';
import {
  format24HourTo12Hour,
  type NotificationPermissionState,
} from '../lib/medicineAlarm';
import type { SearchCarePlan } from '../lib/careReminders';
import {
  formatRelativeTime,
  formatTodayDisplayDate,
  slugifyLocationKey,
} from '../lib/liveDate';
import type { ProviderCategory } from '../types/healthcare';
import { AdBannerSlot } from './AdBannerSlot';
import { BrandLogo } from './BrandLogo';
import { DepartmentIcon } from './DepartmentIcon';
import { HyperLocalLocationPicker } from './HyperLocalLocationPicker';
import { Medical3DIcon } from './Medical3DIcon';

type ReminderSlotPreset = 'morning' | 'afternoon' | 'night';

const SLOT_PRESETS: Record<
  ReminderSlotPreset,
  { labelEn: string; labelBn: string; default24h: string; dosage: string }
> = {
  morning: {
    labelEn: 'Morning',
    labelBn: 'সকাল',
    default24h: '08:30',
    dosage: 'Morning · After Breakfast',
  },
  afternoon: {
    labelEn: 'Afternoon',
    labelBn: 'দুপুর',
    default24h: '14:00',
    dosage: 'Afternoon · After Lunch',
  },
  night: {
    labelEn: 'Night',
    labelBn: 'রাত',
    default24h: '21:30',
    dosage: 'Night · After Dinner',
  },
};

interface HomeViewProps {
  selectedDistrict: DistrictOption;
  onSelectDistrict: (district: DistrictOption) => void;
  onDetectGps: () => void;
  locatingGps: boolean;
  reminders: MedicineReminderItem[];
  notificationPermission: NotificationPermissionState;
  carePlan: SearchCarePlan;
  onTrackSearch: (query: string) => void;
  onOpenNotificationSettings: () => void;
  onDismissCarePrompt: () => void;
  onEnableNotifications: () => void;
  onTestReminderAlarm: () => void;
  onToggleReminder: (id: string) => void;
  onAddReminder: (
    name: string,
    dosage: string,
    timeLabel: string,
    slotLabelBn: string
  ) => void;
  activeBookings: TokenBooking[];
  queueMap: Record<string, DoctorLiveQueueState>;
  liveTotals?: {
    totalBookedToday: number;
    activeChambersToday: number;
    byDepartment: Record<string, number>;
    byLocation: Record<string, { booked: number; chambers: number }>;
  };
  lastSyncedAt?: string;
  onRefreshQueue?: () => void;
  onOpenCompounderPanel: () => void;
  onOpenEmergencySos: () => void;
  onOpenAiChecker: () => void;
  onOpenAllDepartments: () => void;
  onOpenDepartment: (deptId: DepartmentSlug) => void;
  onOpenSwasthyaSathi: () => void;
  onOpenHealthLocker: () => void;
  onOpenMyBookings: () => void;
  onOpenMotherBaby: () => void;
  onOpenChronicCare: () => void;
  onOpenFirstAid: () => void;
  onOpenLabGuide: (initialQuery?: string) => void;
  onOpenMedicineAtoZ: (initialQuery?: string) => void;
  onOpenBloodOxygenHub: (bloodGroup?: BloodGroup) => void;
  onOpenRewards?: () => void;
  onOpenPrivacy?: () => void;
  onQuickBookDoctor: (doctor: SpecialistDoctor) => void;
}

export function HomeView({
  selectedDistrict,
  onSelectDistrict,
  onDetectGps,
  locatingGps,
  reminders,
  notificationPermission,
  carePlan,
  onTrackSearch,
  onOpenNotificationSettings,
  onDismissCarePrompt,
  onEnableNotifications,
  onTestReminderAlarm,
  onToggleReminder,
  onAddReminder,
  activeBookings,
  queueMap,
  liveTotals,
  lastSyncedAt,
  onRefreshQueue,
  onOpenCompounderPanel,
  onOpenEmergencySos,
  onOpenAiChecker,
  onOpenAllDepartments,
  onOpenDepartment,
  onOpenSwasthyaSathi,
  onOpenHealthLocker,
  onOpenMyBookings,
  onOpenMotherBaby,
  onOpenChronicCare,
  onOpenFirstAid,
  onOpenLabGuide,
  onOpenMedicineAtoZ,
  onOpenBloodOxygenHub,
  onOpenRewards,
  onOpenPrivacy,
  onQuickBookDoctor,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllReminders, setShowAllReminders] = useState(false);
  const [addingReminder, setAddingReminder] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [newMedSlot, setNewMedSlot] = useState<ReminderSlotPreset>('morning');
  const [newMedTime24, setNewMedTime24] = useState('08:30');
  const [genericQuery, setGenericQuery] = useState('');
  const [nearbyFilter, setNearbyFilter] = useState<'all' | ProviderCategory>('all');

  // Live hyper-local doctors, clinics, hospitals, labs & pharmacies for exact entered village/town/locality/PIN
  const {
    liveClinics,
    loading: loadingLiveClinics,
    lastUpdatedAt: clinicsUpdatedAt,
    refreshNow: refreshLocalClinics,
  } = useHyperLocalDoctors(selectedDistrict);
  const todayDisplay = formatTodayDisplayDate();
  const currentLocationKey = slugifyLocationKey(selectedDistrict.nameEn || selectedDistrict.id);
  const localPulse = liveTotals?.byLocation?.[currentLocationKey];
  const latestFreshIso = clinicsUpdatedAt || lastSyncedAt || '';

  // Track search queries (universal search & disease-medicine finder) for multilingual daily caring reminders
  useEffect(() => {
    const clean = searchQuery.trim();
    if (clean.length < 3) return;
    const timer = window.setTimeout(() => {
      onTrackSearch(clean);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [searchQuery, onTrackSearch]);

  useEffect(() => {
    const clean = genericQuery.trim();
    if (clean.length < 3) return;
    const timer = window.setTimeout(() => {
      onTrackSearch(clean);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [genericQuery, onTrackSearch]);

  const filteredLivePlaces = useMemo(() => {
    if (nearbyFilter === 'all') return liveClinics;
    return liveClinics.filter((p) => p.category === nearbyFilter);
  }, [liveClinics, nearbyFilter]);

  // Bengali Voice Search (bn-IN / bn-BD) in main search bar
  const {
    isListening,
    voiceLang,
    voiceError,
    clearVoiceError,
    toggleVoiceSearch,
    cycleVoiceDialect,
  } = useBengaliVoiceSearch((spokenText) => {
    setSearchQuery(spokenText);
  });

  const nextReminder = useMemo(
    () => reminders.find((r) => !r.taken) ?? reminders[0],
    [reminders]
  );
  const takenCount = useMemo(
    () => reminders.filter((r) => r.taken).length,
    [reminders]
  );

  // Universal Smart Search (Supports natural spoken Bengali + disease-to-medicine + hyper-local distances)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;

    const spokenDeptIds = matchDepartmentsByQuery(q);

    const matchedDepts = MEDICAL_DEPARTMENTS.filter(
      (d) =>
        spokenDeptIds.includes(d.id) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.nameBn.includes(q) ||
        d.symptomsEn.toLowerCase().includes(q) ||
        d.symptomsBn.includes(q)
    ).slice(0, 4);

    // Dynamically recalculate distance from selected hyper-local coordinates
    const matchedDocs = SPECIALIST_DOCTORS.filter(
      (doc) =>
        spokenDeptIds.includes(doc.departmentId) ||
        doc.name.toLowerCase().includes(q) ||
        doc.nameBn.includes(q) ||
        doc.hospital.toLowerCase().includes(q) ||
        doc.area.toLowerCase().includes(q)
    )
      .map((doc) => ({
        ...doc,
        distanceKm: calculateDistanceKm(
          selectedDistrict.lat,
          selectedDistrict.lng,
          doc.lat,
          doc.lng
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);

    const matchedLabs = LAB_TEST_GUIDE.filter(
      (t) =>
        t.nameEn.toLowerCase().includes(q) ||
        t.nameBn.includes(q) ||
        t.whyDoneEn.toLowerCase().includes(q)
    ).slice(0, 3);

    const matchedMeds = searchMedicinesByDiseaseOrName(q).slice(0, 4);

    const matchedChronic = CHRONIC_DISEASE_MODULES.filter(
      (c) => c.nameEn.toLowerCase().includes(q) || c.nameBn.includes(q)
    ).slice(0, 2);

    return { matchedDepts, matchedDocs, matchedLabs, matchedMeds, matchedChronic };
  }, [searchQuery, selectedDistrict.lat, selectedDistrict.lng]);

  const filteredGenerics = useMemo(() => {
    const q = genericQuery.trim();
    if (!q) return COMPREHENSIVE_MEDICINE_CATALOG.slice(0, 4);
    return searchMedicinesByDiseaseOrName(q).slice(0, 6);
  }, [genericQuery]);

  // Real-time synced primary active booking
  const primaryActiveBooking = activeBookings.find((b) => b.status === 'active') ?? null;
  const livePrimaryQueue = primaryActiveBooking
    ? queueMap[primaryActiveBooking.doctorId]
    : undefined;
  const primaryCurrentToken = livePrimaryQueue?.currentToken ?? 0;
  const primaryBookedToday = livePrimaryQueue?.bookedTodayCount ?? 0;
  const primaryDelayMins = livePrimaryQueue?.delayMins ?? 0;
  const primaryClosed = livePrimaryQueue?.chamberClosed ?? false;

  const handleSelectSlotPreset = (slot: ReminderSlotPreset) => {
    setNewMedSlot(slot);
    setNewMedTime24(SLOT_PRESETS[slot].default24h);
  };

  const handleSaveNewReminder = () => {
    const clean = newMedName.trim();
    if (!clean) return;
    const preset = SLOT_PRESETS[newMedSlot];
    const formatted12 = format24HourTo12Hour(newMedTime24);
    onAddReminder(
      clean,
      preset.dosage,
      formatted12,
      `${preset.labelBn} ${formatted12}`
    );
    setNewMedName('');
    setAddingReminder(false);
  };

  return (
    <div className="pb-6">
      {/* A. HERO TEAL HEADER (#00897B) WITH GLOSSY LOGO, EMERGENCY SOS & BENGALI VOICE SEARCH */}
      <header
        className="bg-gradient-to-br from-[#00796B] via-[#00897B] to-[#009688] text-white rounded-b-[28px] shadow-[0_8px_28px_rgba(0,137,123,0.24)] relative z-20"
        style={{ paddingTop: 'max(0.85rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-5 space-y-3.5">
          {/* Row 1: Official DocRxFind Logo + Brand Typography + Red EMERGENCY SOS */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo size="sm" />
              <div className="min-w-0">
                <h1 className="text-[19px] sm:text-xl font-extrabold tracking-tight leading-tight text-white truncate">
                  Doc<span className="text-cyan-200">Rx</span>Find
                </h1>
                <p className="text-[11px] font-bold text-teal-100 truncate">
                  Find Doctors and Medicines Near You
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenRewards && (
                <button
                  type="button"
                  onClick={onOpenRewards}
                  aria-label="Rewards and Loyalty Hub"
                  title="Rewards & Loyalty Hub (রিওয়ার্ডস ও কয়েন)"
                  className="relative min-h-[42px] min-w-[42px] rounded-full bg-amber-400/25 hover:bg-amber-400/35 text-amber-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 ring-1 ring-amber-300/40"
                >
                  <Gift className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onOpenNotificationSettings}
                aria-label="Notification Settings"
                title="Notification Settings (স্মার্ট রিমাইন্ডার)"
                className="relative min-h-[42px] min-w-[42px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {carePlan.enabled && carePlan.slots.length > 0 && (
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-emerald-300 ring-2 ring-[#00897B] absolute top-2 right-2"
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenEmergencySos}
                className="relative min-h-[42px] px-3.5 rounded-full bg-[#E53935] hover:bg-[#C62828] active:scale-95 text-white text-[11px] font-extrabold tracking-wide inline-flex items-center gap-1.5 shadow-[0_6px_16px_rgba(229,57,53,0.5)] ring-2 ring-white/30 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>EMERGENCY SOS</span>
              </button>
            </div>
          </div>

          {/* Row 2: Hyper-Local Location Search (Any Village, Town, Locality, Landmark or PIN Code) */}
          <HyperLocalLocationPicker
            selectedLocation={selectedDistrict}
            onSelectLocation={onSelectDistrict}
            onDetectGps={onDetectGps}
            locatingGps={locatingGps}
            onOpenCompounderPanel={onOpenCompounderPanel}
          />

          {/* Row 3: Universal Smart Search Bar + Prominent Bengali Voice Search (bn-IN / bn-BD) */}
          <div className="space-y-1.5">
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (voiceError) clearVoiceError();
                  }}
                  placeholder={
                    isListening
                      ? 'শুনছি... বলুন: "শিশু বিশেষজ্ঞ", "চোখের ডাক্তার"...'
                      : 'খুঁজুন বা বলুন: শিশু বিশেষজ্ঞ, চোখের ডাক্তার, ওষুধ...'
                  }
                  aria-label="Search doctors, symptoms, clinics, lab tests or medicines in Bengali or English"
                  className="w-full min-h-[48px] pl-10 pr-9 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium shadow-sm focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="min-h-[36px] min-w-[36px] absolute right-1 top-1/2 -translate-y-1/2 rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Prominent Bengali Voice Search Microphone Button */}
              <button
                type="button"
                onClick={toggleVoiceSearch}
                aria-label={
                  isListening
                    ? 'Stop Bengali voice search'
                    : 'Start Bengali voice search (বাংলা ভয়েস সার্চ)'
                }
                className={`min-h-[48px] px-3.5 rounded-2xl font-extrabold text-xs inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                  isListening
                    ? 'bg-[#E53935] text-white ring-2 ring-white animate-pulse'
                    : 'bg-[#E3F2FD] hover:bg-white text-[#00695C]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{isListening ? 'শুনছি...' : 'বাংলা বলুন'}</span>
              </button>
            </div>

            {/* Subtle Bengali Voice Dialect Toggle + Spoken Examples */}
            <div className="flex items-center justify-between gap-2 text-[11px] text-teal-100 px-1">
              <span className="truncate">
                ভয়েস সার্চ উদাহরণ: &ldquo;শিশু বিশেষজ্ঞ&rdquo;, &ldquo;চোখের ডাক্তার&rdquo;, &ldquo;হার্ট&rdquo;
              </span>
              <button
                type="button"
                onClick={cycleVoiceDialect}
                className="font-mono font-bold text-white/95 hover:underline cursor-pointer shrink-0"
              >
                {voiceLang}
              </button>
            </div>

            {voiceError && (
              <div className="rounded-xl bg-amber-50 text-amber-950 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2">
                <span>{voiceError}</span>
                <button
                  type="button"
                  onClick={clearVoiceError}
                  aria-label="Close voice notice"
                  className="text-amber-700 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Universal Live Results Dropdown */}
            {searchResults && (
              <div className="bg-white text-slate-900 rounded-2xl border border-[#E2E8F0] shadow-xl overflow-hidden z-40 max-h-80 overflow-y-auto divide-y divide-slate-100">
                {searchResults.matchedDepts.length === 0 &&
                searchResults.matchedDocs.length === 0 &&
                searchResults.matchedLabs.length === 0 &&
                searchResults.matchedMeds.length === 0 &&
                searchResults.matchedChronic.length === 0 ? (
                  <div className="p-4 text-center space-y-2">
                    <p className="text-xs font-semibold text-slate-600">
                      No direct match found for &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        onOpenAiChecker();
                      }}
                      className="min-h-[40px] px-4 rounded-xl bg-[#00897B] text-white text-xs font-bold cursor-pointer"
                    >
                      Ask AI ডাক্তার বাবু →
                    </button>
                  </div>
                ) : (
                  <>
                    {searchResults.matchedDepts.map((dept) => (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onOpenDepartment(dept.id);
                        }}
                        className="w-full px-4 py-3 hover:bg-[#F5F7F8] text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <DepartmentIcon department={dept} size="sm" showOnlineDot={false} />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {dept.nameEn} | {dept.nameBn}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{dept.symptomsBn}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}

                    {searchResults.matchedDocs.map((doc) => {
                      const isFeatured = doc.rating >= 4.9;
                      const bookedToday = queueMap[doc.id]?.bookedTodayCount ?? 0;
                      const liveToken = queueMap[doc.id]?.currentToken ?? 0;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            onOpenDepartment(doc.departmentId);
                          }}
                          className="w-full px-4 py-3 hover:bg-[#F5F7F8] text-left flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {doc.name} ({doc.nameBn})
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {isFeatured ? '★ Featured · ' : ''}
                              {doc.hospital} · ₹{doc.fee} · {bookedToday} booked today
                              {liveToken > 0 ? ` · #${liveToken}` : ''}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[#00897B] shrink-0 inline-flex items-center gap-1">
                            {isFeatured && <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />}
                            <span>View</span>
                          </span>
                        </button>
                      );
                    })}

                    {searchResults.matchedLabs.map((lab) => (
                      <button
                        key={lab.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onOpenLabGuide(lab.nameEn.split(' ')[0]);
                        }}
                        className="w-full px-4 py-3 hover:bg-[#F5F7F8] text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {lab.nameEn} ({lab.nameBn})
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            Govt: {lab.govtPriceLabel} · Pvt: {lab.privatePriceLabel}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-violet-700 shrink-0">Lab Test</span>
                      </button>
                    ))}

                    {searchResults.matchedMeds.map((med) => (
                      <button
                        key={med.id}
                        type="button"
                        onClick={() => {
                          const qVal = searchQuery.trim();
                          setSearchQuery('');
                          onOpenMedicineAtoZ(qVal || med.indianBrands[0]);
                        }}
                        className="w-full px-4 py-3 hover:bg-[#F5F7F8] text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {med.indianBrands[0]} ({med.dosageForm}) → Generic ₹{med.genericPrice}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {med.genericComposition} · {med.therapeuticCategory}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-emerald-700 shrink-0">Medicine</span>
                      </button>
                    ))}

                    {searchResults.matchedChronic.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          onOpenChronicCare();
                        }}
                        className="w-full px-4 py-3 hover:bg-[#F5F7F8] text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {ch.nameEn} | {ch.nameBn}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{ch.targetSummary}</p>
                        </div>
                        <span className="text-xs font-bold text-[#E53935] shrink-0">Care Hub</span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT BODY */}
      <div className="dk-app-inner px-4 pt-4 space-y-5">
        {/* SMART SEARCH-BASED CARE REMINDERS PERMISSION PROMPT */}
        {notificationPermission !== 'granted' && !carePlan.promptDismissed && (
          <section className="rounded-2xl bg-gradient-to-r from-[#E0F2F1] to-[#E3F2FD] border border-[#B2DFDB] p-3.5 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white text-[#00897B] flex items-center justify-center shadow-xs shrink-0">
                <BellRing className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 leading-snug">
                  Enable Health Care Reminders
                </p>
                <p className="text-[11px] text-slate-600 line-clamp-2">
                  Get friendly daily check-ins in your search language (Bengali, Banglish, Hindi or English).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onEnableNotifications}
                className="min-h-[36px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                Enable
              </button>
              <button
                type="button"
                onClick={onDismissCarePrompt}
                aria-label="Dismiss reminder prompt"
                className="min-h-[34px] min-w-[34px] rounded-xl text-slate-500 hover:bg-white/70 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* DAILY LOYALTY & REWARDS HUB ENTRY CARD */}
        {onOpenRewards && (
          <section className="rounded-2xl bg-gradient-to-r from-[#00695C] via-[#00897B] to-emerald-600 text-white p-4 shadow-[0_6px_20px_rgba(0,137,123,0.2)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-2xl bg-amber-400/20 ring-1 ring-amber-300/40 text-amber-300 flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-tight truncate">
                  Daily Loyalty &amp; Mini-Task Hub
                </p>
                <p className="text-[11px] font-semibold text-teal-100 truncate">
                  প্রতিদিন চেক-ইন, স্পিন ও স্ক্র্যাচ করে কয়েন জমান (₹১০০ মিনিমাম উইথড্র)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenRewards}
              className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-transform active:scale-95"
            >
              Open Wallet
            </button>
          </section>
        )}

        {/* LIVE HYPER-LOCAL DOCTORS, CLINICS, HOSPITALS, LABS & PHARMACIES NEAR EXACT LOCATION */}
        <section className="bg-white rounded-2xl border border-[#B2DFDB] shadow-[0_2px_10px_rgba(0,137,123,0.06)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#E0F2F1] text-[#00897B] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-900 leading-tight truncate">
                  Healthcare Near {selectedDistrict.nameEn}
                </h2>
                <p className="text-[11px] font-bold text-[#00897B] truncate">
                  {selectedDistrict.fullLabel || 'Live hyper-local doctors, hospitals, labs & pharmacies sorted by distance'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  refreshLocalClinics();
                  onRefreshQueue?.();
                }}
                disabled={loadingLiveClinics}
                aria-label="Refresh live local updates"
                className="min-h-[34px] px-2.5 rounded-xl bg-[#F5F7F8] hover:bg-[#E0F2F1] border border-[#E2E8F0] text-[#00695C] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {loadingLiveClinics ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Live</span>
              </button>
              <button
                type="button"
                onClick={onOpenAllDepartments}
                className="min-h-[34px] px-2.5 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
              >
                All Depts →
              </button>
            </div>
          </div>

          {/* Live Hyper-Local Status Strip (Always Today's IST Date — Never Stale) */}
          <div className="rounded-xl bg-[#E0F2F1]/55 border border-[#B2DFDB] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 font-extrabold text-[#00695C]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span>LIVE · {todayDisplay}</span>
              <span className="text-slate-400">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Users className="w-3.5 h-3.5" />
                {localPulse && localPulse.booked > 0
                  ? `${localPulse.booked} booked in ${selectedDistrict.nameEn}`
                  : `${liveTotals?.totalBookedToday ?? 0} booked today`}
              </span>
            </div>
            <span className="font-semibold text-slate-600 tabular-nums">
              {latestFreshIso ? `Updated ${formatRelativeTime(latestFreshIso)}` : 'Syncing live...'}
            </span>
          </div>

          {/* Nearby Healthcare Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto dk-no-scrollbar">
            {(
              [
                { id: 'all', label: 'All Nearby' },
                { id: 'doctor', label: 'Doctors & Clinics' },
                { id: 'hospital', label: 'Hospitals' },
                { id: 'blood_bank', label: 'Blood Banks' },
                { id: 'diagnostic', label: 'Diagnostic Labs' },
                { id: 'pharmacy', label: 'Pharmacies' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNearbyFilter(tab.id)}
                className={`min-h-[32px] px-2.5 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  nearbyFilter === tab.id
                    ? 'bg-[#00897B] border-[#00897B] text-white'
                    : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700 hover:border-[#00897B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!loadingLiveClinics && filteredLivePlaces.length === 0 ? (
            <p className="text-xs text-slate-500">
              {liveClinics.length > 0
                ? 'No matches in this filter around your selected locality. Try "All Nearby" or tap any department below.'
                : `Tap any department below or search another village, town, or PIN/ZIP code near ${selectedDistrict.nameEn}.`}
            </p>
          ) : (
            <div className="flex items-stretch gap-2.5 overflow-x-auto dk-no-scrollbar pb-1">
              {filteredLivePlaces.slice(0, 10).map((clinic) => {
                const catBadge =
                  clinic.category === 'pharmacy'
                    ? 'Pharmacy'
                    : clinic.category === 'hospital'
                    ? 'Hospital'
                    : clinic.category === 'diagnostic'
                    ? 'Diagnostic Lab'
                    : clinic.category === 'blood_bank'
                    ? 'Blood Bank'
                    : 'Doctor / Clinic';
                return (
                  <div
                    key={clinic.id}
                    className="min-w-[235px] max-w-[255px] rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 flex flex-col justify-between gap-2 shrink-0"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-[10px] font-extrabold text-[#00695C]">
                          {catBadge}
                        </span>
                        <span className="text-[11px] font-mono font-extrabold text-[#00897B] tabular-nums shrink-0">
                          {clinic.distanceKm.toFixed(1)} km
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-900 line-clamp-1">
                        {clinic.name}
                      </p>
                      <p className="text-[11px] font-bold text-[#00695C] truncate">
                        {clinic.specialtyEn}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{clinic.address}</p>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <a
                        href={clinic.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[34px] px-2 rounded-lg bg-[#00897B] hover:bg-[#00695C] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Map</span>
                      </a>
                      {clinic.phone && (
                        <a
                          href={`tel:${clinic.phone.replace(/\s+/g, '')}`}
                          className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#E2E8F0] text-slate-800 text-[11px] font-extrabold inline-flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-[#00897B]" />
                          <span>Call</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* COMPACT INTERACTIVE WIDGET: Today's Health & Pill Reminder with Morning/Afternoon/Night + Browser Alarms */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Medical3DIcon icon={Pill} theme="amber" size="sm" />
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-900 leading-tight truncate">
                  Today&apos;s Medicine Reminder &amp; Alarm
                </h2>
                <p className="text-xs font-bold text-[#00897B] truncate">
                  আজকের ওষুধের রিমাইন্ডার ·{' '}
                  <span className="font-mono tabular-nums">
                    {takenCount}/{reminders.length}
                  </span>{' '}
                  সম্পন্ন
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={
                  notificationPermission === 'granted'
                    ? onTestReminderAlarm
                    : onEnableNotifications
                }
                title="Enable or test browser medicine alarm notification"
                className={`min-h-[36px] px-2.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  notificationPermission === 'granted'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-[#E3F2FD] text-blue-900 border border-blue-200'
                }`}
              >
                {notificationPermission === 'granted' ? (
                  <>
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Test Alarm</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5" />
                    <span>Enable Alarm</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowAllReminders((prev) => !prev)}
                className="min-h-[36px] px-2.5 rounded-xl text-xs font-extrabold text-[#00897B] hover:bg-[#E0F2F1]/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                {showAllReminders ? 'Hide' : `All (${reminders.length})`}
              </button>
            </div>
          </div>

          {nextReminder && (
            <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-[#00897B] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{nextReminder.timeLabel}</span>
                  <span className="text-slate-500 font-medium truncate">
                    · {nextReminder.timeSlotBn}
                  </span>
                </p>
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {nextReminder.name}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {nextReminder.dosage} · {nextReminder.instructionBn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleReminder(nextReminder.id)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shrink-0 whitespace-nowrap ${
                  nextReminder.taken
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#00897B] hover:bg-[#00695C] text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{nextReminder.taken ? 'Taken ✓' : 'Mark Taken'}</span>
              </button>
            </div>
          )}

          {showAllReminders && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              {reminders.map((rem) => (
                <div key={rem.id} className="flex items-center justify-between gap-2 py-1">
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${
                        rem.taken ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {rem.name}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {rem.timeLabel} · {rem.dosage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleReminder(rem.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer shrink-0 ${
                      rem.taken
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-300 text-slate-700 hover:border-[#00897B]'
                    }`}
                  >
                    {rem.taken ? 'খাওয়া হয়েছে ✓' : 'Mark Taken'}
                  </button>
                </div>
              ))}

              {addingReminder ? (
                <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 space-y-2.5">
                  <p className="text-xs font-extrabold text-slate-900">
                    Set Medicine Reminder (ওষুধ ও সময় সেট করুন)
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['morning', 'afternoon', 'night'] as const).map((slot) => {
                      const info = SLOT_PRESETS[slot];
                      const active = newMedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => handleSelectSlotPreset(slot)}
                          className={`min-h-[38px] rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#00897B] border-[#00897B] text-white'
                              : 'bg-white border-[#E2E8F0] text-slate-700'
                          }`}
                        >
                          {info.labelEn} ({info.labelBn})
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newMedName}
                      onChange={(e) => setNewMedName(e.target.value)}
                      placeholder="Medicine name (e.g. Paracetamol 650)"
                      className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] text-xs bg-white"
                    />
                    <input
                      type="time"
                      value={newMedTime24}
                      onChange={(e) => setNewMedTime24(e.target.value)}
                      aria-label="Alarm time"
                      className="w-full sm:w-32 min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] text-xs font-mono font-bold bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleSaveNewReminder}
                      className="min-h-[42px] px-4 rounded-xl bg-[#00897B] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Save Alarm
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingReminder(true)}
                  className="w-full min-h-[40px] rounded-xl border border-dashed border-[#00897B]/50 text-[#00897B] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-[#E0F2F1]/40 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Medicine Alarm (সকাল / দুপুর / রাতের ওষুধ যোগ করুন)</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* B. CORE 6-CARD SUPER-GRID (2x3 Mobile / 3x2 Desktop) */}
        <section aria-label="Core Healthcare Hubs" className="space-y-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 leading-tight">
              Complete Healthcare Super-Hub
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              শিশু থেকে প্রবীণ — প্রতিটি স্বাস্থ্যসেবা এক অ্যাপে
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {/* 1. AI Symptom Checker */}
            <button
              type="button"
              onClick={onOpenAiChecker}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Medical3DIcon icon={Bot} theme="violet" size="md" showOnlineDot />
              <div className="space-y-0.5">
                <p className="text-[13px] font-extrabold text-slate-900 leading-snug">
                  AI Symptom Checker
                </p>
                <p className="text-xs font-bold text-[#00897B]">AI রোগ নির্ণয় সহায়ক</p>
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  Bengali voice &amp; specialist match
                </p>
              </div>
            </button>

            {/* 2. Live Doctor & OPD Finder */}
            <button
              type="button"
              onClick={onOpenAllDepartments}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Medical3DIcon icon={Stethoscope} theme="teal" size="md" showOnlineDot />
              <div className="space-y-0.5">
                <p className="text-[13px] font-extrabold text-slate-900 leading-snug">
                  Live Doctor &amp; OPD Finder
                </p>
                <p className="text-xs font-bold text-[#00897B]">ডাক্তার ও হাসপাতাল</p>
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  Live queue · Swasthya Sathi OPD
                </p>
              </div>
            </button>

            {/* 3. Digital Prescription Vault & AI Reader */}
            <button
              type="button"
              onClick={onOpenHealthLocker}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Medical3DIcon icon={FileScan} theme="indigo" size="md" showOnlineDot />
              <div className="space-y-0.5">
                <p className="text-[13px] font-extrabold text-slate-900 leading-snug">
                  Prescription Vault &amp; AI Reader
                </p>
                <p className="text-xs font-bold text-[#00897B]">প্রেসক্রিপশন ভল্ট ও স্ক্যানার</p>
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  Save by date/doctor + Bengali AI
                </p>
              </div>
            </button>

            {/* 4. Mother & Baby Care Hub */}
            <button
              type="button"
              onClick={onOpenMotherBaby}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Medical3DIcon icon={Baby} theme="sky" size="md" showOnlineDot />
              <div className="space-y-0.5">
                <p className="text-[13px] font-extrabold text-slate-900 leading-snug">
                  Mother &amp; Baby Care Hub
                </p>
                <p className="text-xs font-bold text-[#00897B]">মা ও শিশু যত্ন</p>
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  Vaccine calendar &amp; pregnancy
                </p>
              </div>
            </button>

            {/* 5. Major & Chronic Disease Care */}
            <button
              type="button"
              onClick={onOpenChronicCare}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Medical3DIcon icon={HeartPulse} theme="coral" size="md" showOnlineDot />
              <div className="space-y-0.5">
                <p className="text-[13px] font-extrabold text-slate-900 leading-snug">
                  Major &amp; Chronic Disease Care
                </p>
                <p className="text-xs font-bold text-[#00897B]">জটিল ও দীর্ঘমেয়াদী রোগ</p>
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  Sugar, BP, SpO2 log &amp; 7 guides
                </p>
              </div>
            </button>

            {/* 6. 24/7 First Aid & Home Care */}
            <button
              type="button"
              onClick={onOpenFirstAid}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex flex-col justify-between gap-3 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Medical3DIcon icon={ShieldPlus} theme="emerald" size="md" showOnlineDot />
              <div className="space-y-0.5">
                <p className="text-[13px] font-extrabold text-slate-900 leading-snug">
                  24/7 First Aid &amp; Home Care
                </p>
                <p className="text-xs font-bold text-[#00897B]">প্রাথমিক চিকিৎসা ও ঘরোয়া উপায়</p>
                <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
                  Snake bite, heart, burns &amp; ORS
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* C1. ALL 16+ MEDICAL SPECIALTIES */}
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                All 16+ Medical Specialties
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                বিভাগ অনুযায়ী ডাক্তার · ডানদিকে স্ক্রল করুন
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenAllDepartments}
              className="min-h-[38px] px-3 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-xs font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>See All (সব দেখুন)</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-stretch gap-2.5 overflow-x-auto dk-no-scrollbar pb-1.5 -mx-1 px-1">
            {MEDICAL_DEPARTMENTS.map((dept) => {
              const bookedToday = liveTotals?.byDepartment?.[dept.id] ?? 0;
              const docCount = SPECIALIST_DOCTORS.filter((d) => d.departmentId === dept.id).length;
              return (
              <button
                key={dept.id}
                type="button"
                onClick={() => onOpenDepartment(dept.id)}
                className="w-[138px] shrink-0 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#00897B] p-3 text-left flex flex-col items-start gap-2.5 transition-all active:scale-[0.98] cursor-pointer"
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <DepartmentIcon department={dept} size="sm" />
                  <span className="text-[10px] font-bold text-emerald-700 font-mono tabular-nums">
                    {bookedToday > 0 ? `${bookedToday} today` : `${docCount} drs`}
                  </span>
                </div>
                <div className="space-y-0.5 w-full">
                  <p className="text-xs font-extrabold text-slate-900 leading-tight truncate">
                    {dept.nameEn}
                  </p>
                  <p className="text-[11px] font-bold text-[#00897B] truncate">{dept.nameBn}</p>
                </div>
              </button>
              );
            })}
          </div>
        </section>

        {/* NON-INTRUSIVE ADSENSE / ADMOB BANNER SLOT #1 */}
        <AdBannerSlot slotId="dk-home-mid-youtube" variant="youtube" />

        {/* LIVE CHAMBER QUEUE TRACKER (Real-Time Synced with Compounder Queue Panel) */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Medical3DIcon icon={Activity} theme="teal" size="xs" />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900 leading-tight truncate">
                  Live Chamber Queue Tracker
                </h2>
                <p className="text-xs font-semibold text-slate-500 truncate">
                  রিয়েল-টাইম চেম্বার সিরিয়াল · Synced with Clinic
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCompounderPanel}
              className="min-h-[36px] px-3 rounded-xl bg-[#E3F2FD] hover:bg-blue-100 text-blue-900 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Compounder Panel</span>
            </button>
          </div>

          {primaryActiveBooking ? (
            <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3.5 space-y-3">
              {/* Real-Time Compounder Delay / Closed Alert */}
              {primaryClosed ? (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0" />
                  <p className="text-xs font-extrabold text-[#E53935]">
                    Chamber Closed Today (আজ চেম্বার বন্ধ আছে — ক্লিনিক থেকে আপডেট করা হয়েছে)
                  </p>
                </div>
              ) : primaryDelayMins > 0 ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                  <p className="text-xs font-extrabold text-amber-950">
                    Doctor Delayed by {primaryDelayMins} mins (ডাক্তার {primaryDelayMins} মিনিট
                    দেরিতে আসছেন)
                  </p>
                </div>
              ) : null}

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {primaryActiveBooking.doctorName}
                  </p>
                  <p className="text-xs font-bold text-[#00897B] truncate">
                    {primaryActiveBooking.doctorNameBn} · {primaryActiveBooking.departmentEn}
                  </p>
                  <p className="text-xs text-slate-600 truncate">
                    {primaryActiveBooking.hospital}, {primaryActiveBooking.area}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-xs font-extrabold text-[#00695C] font-mono tabular-nums whitespace-nowrap">
                    Your Token #{primaryActiveBooking.yourToken}
                  </span>
                  <span className="block text-[10px] font-bold text-slate-500 font-mono tabular-nums">
                    {primaryBookedToday} booked today
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-white rounded-xl border border-[#E2E8F0] p-2.5">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Current (চলছে)</p>
                  <p
                    className={`text-lg font-extrabold font-mono tabular-nums ${
                      primaryClosed ? 'text-[#E53935]' : 'text-[#00897B]'
                    }`}
                  >
                    {primaryClosed ? 'CLOSED' : `#${primaryCurrentToken}`}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Ahead (আগে)</p>
                  <p className="text-lg font-extrabold text-slate-900 font-mono tabular-nums">
                    {primaryClosed
                      ? '—'
                      : Math.max(0, primaryActiveBooking.yourToken - primaryCurrentToken)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Est. Wait</p>
                  <p className="text-lg font-extrabold text-amber-700 font-mono tabular-nums">
                    {primaryClosed
                      ? '—'
                      : `${
                          Math.max(0, primaryActiveBooking.yourToken - primaryCurrentToken) *
                            primaryActiveBooking.avgMinsPerPatient +
                          primaryDelayMins
                        }m`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenMyBookings}
                  className="min-h-[42px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Track Live (লাইভ দেখুন)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCompounderPanel}
                  className="min-h-[42px] px-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#00897B] text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Clinic Control (PIN)
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  No active chamber token yet (কোনো অ্যাক্টিভ সিরিয়াল নেই)
                </p>
                <p className="text-xs text-slate-600">
                  Book a live token to track real-time clinic updates from home.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onQuickBookDoctor(SPECIALIST_DOCTORS[0])}
                className="min-h-[42px] px-4 rounded-xl bg-[#00897B] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                Book Live Token
              </button>
            </div>
          )}
        </section>

        {/* C2. LAB TEST & PRICE GUIDE */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Medical3DIcon icon={FlaskConical} theme="violet" size="sm" />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900 leading-tight truncate">
                  Lab Test &amp; Price Guide
                </h2>
                <p className="text-xs font-bold text-[#00897B] truncate">
                  রক্ত পরীক্ষা ও খরচ · Govt. vs Private Lab Cost
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenLabGuide()}
              className="min-h-[36px] px-3 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              All Tests →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {LAB_TEST_GUIDE.slice(0, 4).map((test) => (
              <button
                key={test.id}
                type="button"
                onClick={() => onOpenLabGuide(test.nameEn.split(' ')[0])}
                className="rounded-xl bg-[#F5F7F8] hover:bg-[#E0F2F1]/50 border border-[#E2E8F0] p-3 text-left space-y-1 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-extrabold text-slate-900 leading-snug">
                    {test.nameEn}
                  </p>
                  <span className="text-[10px] font-bold text-emerald-700 font-mono whitespace-nowrap">
                    {test.govtPriceLabel}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-[#00897B] truncate">{test.nameBn}</p>
                <p className="text-[11px] text-slate-500">
                  {test.fastingRequired ? 'Fasting needed' : 'No fasting'} · Pvt:{' '}
                  <span className="font-mono">{test.privatePriceLabel}</span>
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* C3. MEDICINE A-TO-Z & GENERIC FINDER */}
        <section
          id="generic-medicine-finder"
          className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Medical3DIcon icon={Pill} theme="amber" size="sm" />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900 leading-tight truncate">
                  Disease-Based Medicine &amp; Generic Finder
                </h2>
                <p className="text-xs font-bold text-[#00897B] truncate">
                  রোগ অনুযায়ী জেনেরিক ও ইন্ডিয়ান ব্র্যান্ড ওষুধ ({COMPREHENSIVE_MEDICINE_CATALOG.length}+ curated + AI)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenMedicineAtoZ(genericQuery)}
              className="min-h-[36px] px-3 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              Full Guide →
            </button>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={genericQuery}
              onChange={(e) => setGenericQuery(e.target.value)}
              placeholder="Search disease or medicine (Fever, Cold, Acidity, Pain, Diabetes, Thyroid...)"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] focus:bg-white text-sm text-slate-900"
            />
          </div>

          <div className="divide-y divide-slate-100">
            {filteredGenerics.map((med) => {
              const savingsPct = Math.round(
                ((med.brandPrice - med.genericPrice) / med.brandPrice) * 100
              );
              return (
                <div key={med.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#E3F2FD] text-sky-900 text-[10px] font-extrabold">
                          {med.dosageForm}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {med.therapeuticCategory}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {med.genericComposition}
                      </p>
                      <p className="text-xs font-bold text-[#00897B]">
                        Brands: {med.indianBrands.slice(0, 3).join(' · ')}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{med.usageBn}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-400 line-through font-mono tabular-nums">
                        ₹{med.brandPrice}
                      </p>
                      <p className="text-base font-extrabold text-emerald-700 font-mono tabular-nums">
                        ₹{med.genericPrice}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-700 tabular-nums">
                        Save {savingsPct}%
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Usage: <strong className="text-slate-900">{med.dosageTimingBn}</strong>
                  </p>
                </div>
              );
            })}
          </div>

          {genericQuery.trim().length >= 2 && (
            <button
              type="button"
              onClick={() => onOpenMedicineAtoZ(genericQuery.trim())}
              className="w-full min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold cursor-pointer transition-colors"
            >
              View All Categorized Medicines for &ldquo;{genericQuery.trim()}&rdquo; →
            </button>
          )}

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[11px] font-semibold text-amber-950 leading-relaxed">
              Medical Disclaimer (সতর্কতা): প্রতিটি ওষুধ খাওয়ার বা জেনেরিক পরিবর্তনের আগে অবশ্যই
              ডাক্তারের পরামর্শ নিন।
            </p>
          </div>
        </section>

        {/* NON-INTRUSIVE ADSENSE / ADMOB BANNER SLOT #2 */}
        <AdBannerSlot
          slotId="dk-home-lower-diagnostics"
          variant="health_checkup"
          onSecondaryAction={() => onOpenLabGuide()}
        />

        {/* C4. EMERGENCY BLOOD, OXYGEN & AMBULANCE HUB */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Medical3DIcon icon={Droplets} theme="coral" size="sm" showOnlineDot />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900 leading-tight truncate">
                  Blood, Oxygen &amp; Ambulance Hub
                </h2>
                <p className="text-xs font-bold text-[#E53935] truncate">
                  রক্ত, অক্সিজেন সিলিন্ডার ও ২৪×৭ অ্যাম্বুলেন্স
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenBloodOxygenHub()}
              className="min-h-[36px] px-3 rounded-xl bg-red-50 hover:bg-red-100 text-[#E53935] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Hub →
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500">
              Tap Blood Group for Live WB Stock &amp; Donors (রক্তের গ্রুপ বাছুন):
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {ALL_BLOOD_GROUPS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => onOpenBloodOxygenHub(bg)}
                  className="min-h-[38px] rounded-xl bg-red-50/70 hover:bg-[#E53935] hover:text-white border border-red-200 text-[#C62828] font-mono text-xs font-extrabold transition-colors cursor-pointer"
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <a
              href="tel:108"
              className="min-h-[44px] px-3 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Ambulance className="w-4 h-4 shrink-0" />
              <span>Call 108 Ambulance</span>
            </a>
            <button
              type="button"
              onClick={() => onOpenBloodOxygenHub()}
              className="min-h-[44px] px-3 rounded-xl bg-[#F5F7F8] hover:bg-[#E0F2F1] border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Wind className="w-4 h-4 text-[#00897B] shrink-0" />
              <span>24×7 Oxygen Cylinder</span>
            </button>
            <button
              type="button"
              onClick={onOpenSwasthyaSathi}
              className="min-h-[44px] px-3 rounded-xl bg-[#F5F7F8] hover:bg-[#E0F2F1] border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Stethoscope className="w-4 h-4 text-[#00897B] shrink-0" />
              <span>Swasthya Sathi OPD</span>
            </button>
          </div>
        </section>

        {/* BRANDED FOOTER: DocRxFind */}
        <footer className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                Doc<span className="text-[#00897B]">Rx</span>Find
              </p>
              <p className="text-xs font-semibold text-[#00897B]">
                Find Doctors and Medicines Near You
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center sm:items-end gap-1.5">
            {onOpenPrivacy && (
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-xs font-extrabold text-[#00897B] hover:underline cursor-pointer"
              >
                Privacy Policy &amp; Terms • গোপনীয়তা নীতি
              </button>
            )}
            <p className="text-[11px] text-slate-500 max-w-xs">
              © {new Date().getFullYear()} DocRxFind. Healthcare information is for educational guidance only—always consult a qualified doctor.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
