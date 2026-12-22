import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { IntroSplashScreen } from './components/IntroSplashScreen';
import { HomeView } from './components/HomeView';
import { AllDepartmentsView } from './components/AllDepartmentsView';
import { DepartmentDetailView } from './components/DepartmentDetailView';
import { AiSymptomCheckerView } from './components/AiSymptomCheckerView';
import { SwasthyaSathiView } from './components/SwasthyaSathiView';
import { HealthLockerView } from './components/HealthLockerView';
import { MyBookingsView } from './components/MyBookingsView';
import { CompounderQueuePanelView } from './components/CompounderQueuePanelView';
import { MotherBabyHubView } from './components/MotherBabyHubView';
import { ChronicCareHubView } from './components/ChronicCareHubView';
import { FirstAidHubView } from './components/FirstAidHubView';
import { LabTestGuideView } from './components/LabTestGuideView';
import { MedicineAtoZView } from './components/MedicineAtoZView';
import { BloodOxygenHubView } from './components/BloodOxygenHubView';
import { RewardsLoyaltyView } from './components/rewards/RewardsLoyaltyView';
import { AdminPayoutView } from './components/rewards/AdminPayoutView';
import { PrivacyPolicyView } from './components/PrivacyPolicyView';
import { NotificationSettingsModal } from './components/NotificationSettingsModal';
import { SosModal } from './components/SosModal';
import { BottomNavBar, type MainTabId } from './components/BottomNavBar';
import {
  INITIAL_BOOKINGS,
  INITIAL_HEALTH_RECORDS,
  INITIAL_MEDICINE_REMINDERS,
  WEST_BENGAL_DISTRICTS,
  getDepartmentById,
  type DepartmentSlug,
  type DistrictOption,
  type MedicineReminderItem,
  type ScannedHealthRecord,
  type SpecialistDoctor,
  type TokenBooking,
} from './data/doctorsKhojData';
import {
  INITIAL_VITALS_LOG,
  type BloodGroup,
  type VitalsLogEntry,
} from './data/superAppData';
import { useLiveQueueSync } from './hooks/useLiveQueueSync';
import {
  getNotificationPermissionState,
  normalizeTo24HourHHMM,
  requestMedicineNotificationPermission,
  triggerMedicineBrowserNotification,
  type NotificationPermissionState,
} from './lib/medicineAlarm';
import {
  buildLocalCareReminderSlots,
  detectQueryLanguage,
  dispatchCareReminderNotification,
  fetchAiCareReminderSlots,
  loadCareReminderPlan,
  saveCareReminderPlan,
  type CareReminderSlot,
  type SearchCarePlan,
} from './lib/careReminders';
import { fetchApproxIpLocation, reverseGeocodeMultiSource } from './lib/locationSearch';
import { formatTimeIST, getTodayDateKey } from './lib/liveDate';

type ActiveScreen =
  | { type: 'home' }
  | { type: 'all_departments' }
  | {
      type: 'department';
      departmentId: DepartmentSlug;
      from:
        | 'home'
        | 'all_departments'
        | 'ai_assistant'
        | 'health_locker'
        | 'mother_baby'
        | 'chronic_care';
    }
  | { type: 'ai_assistant' }
  | { type: 'swasthya_sathi' }
  | { type: 'my_bookings' }
  | { type: 'compounder_panel' }
  | { type: 'health_locker' }
  | { type: 'mother_baby' }
  | { type: 'chronic_care' }
  | { type: 'first_aid' }
  | { type: 'lab_guide'; initialQuery?: string }
  | { type: 'medicine_az'; initialQuery?: string }
  | { type: 'blood_oxygen'; initialBloodGroup?: BloodGroup }
  | { type: 'rewards' }
  | { type: 'admin' }
  | { type: 'privacy' };

const STORAGE_KEYS = {
  district: 'dk_v2_district_id',
  reminders: 'dk_v2_reminders',
  bookings: 'dk_v2_bookings',
  records: 'dk_v2_health_records',
  babyDob: 'dk_v3_baby_dob',
  vaccines: 'dk_v3_completed_vaccines',
  vitals: 'dk_v3_vitals_log',
};

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function findClosestDistrict(lat: number, lng: number): DistrictOption {
  let closest = WEST_BENGAL_DISTRICTS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const dist of WEST_BENGAL_DISTRICTS) {
    const dLat = dist.lat - lat;
    const dLng = dist.lng - lng;
    const score = dLat * dLat + dLng * dLng;
    if (score < bestDist) {
      bestDist = score;
      closest = dist;
    }
  }
  return closest;
}

function getScreenFromPathname(): ActiveScreen {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/admin') return { type: 'admin' };
  if (path === '/rewards') return { type: 'rewards' };
  if (path === '/privacy' || path === '/privacy-policy') return { type: 'privacy' };
  return { type: 'home' };
}

export function App() {
  const [screen, setScreen] = useState<ActiveScreen>(() => getScreenFromPathname());
  const [showSplash, setShowSplash] = useState(() => {
    const initial = getScreenFromPathname();
    return initial.type === 'home';
  });
  const [sosOpen, setSosOpen] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [notifSettingsOpen, setNotifSettingsOpen] = useState(false);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getNotificationPermissionState());
  const [carePlan, setCarePlan] = useState<SearchCarePlan>(() => loadCareReminderPlan());

  const {
    dateKey,
    queueMap,
    lastSyncedAt,
    liveTotals,
    refreshQueueNow,
    bookLivePatient,
    verifyCompounderPin,
    dispatchQueueAction,
  } = useLiveQueueSync();

  const firedAlarmKeysRef = useRef<Set<string>>(new Set());
  const lastTrackedQueryRef = useRef<string>(carePlan.lastQuery.toLowerCase());

  const [selectedDistrict, setSelectedDistrict] = useState<DistrictOption>(() => {
    const savedCustom = readStoredJson<DistrictOption | null>('docrxfind_location_v1', null);
    if (savedCustom && typeof savedCustom.lat === 'number' && typeof savedCustom.lng === 'number') {
      return savedCustom;
    }
    const savedId = window.localStorage.getItem(STORAGE_KEYS.district);
    return (
      WEST_BENGAL_DISTRICTS.find((d) => d.id === savedId) ?? WEST_BENGAL_DISTRICTS[0]
    );
  });

  const [reminders, setReminders] = useState<MedicineReminderItem[]>(() =>
    readStoredJson(STORAGE_KEYS.reminders, INITIAL_MEDICINE_REMINDERS)
  );

  const [bookings, setBookings] = useState<TokenBooking[]>(() => {
    const today = getTodayDateKey();
    const stored = readStoredJson<TokenBooking[]>(STORAGE_KEYS.bookings, INITIAL_BOOKINGS);
    // Drop fake legacy demo booking and mark previous-day bookings completed so nothing stale shows as active
    return stored
      .filter((b) => b.id !== 'bk-live-1')
      .map((b) =>
        b.status === 'active' && b.dateKey !== today ? { ...b, status: 'completed' as const } : b
      );
  });

  const [healthRecords, setHealthRecords] = useState<ScannedHealthRecord[]>(() =>
    readStoredJson(STORAGE_KEYS.records, INITIAL_HEALTH_RECORDS)
  );

  const [babyDob, setBabyDob] = useState<string>(
    () => window.localStorage.getItem(STORAGE_KEYS.babyDob) || '2026-06-15'
  );

  const [completedVaccineIds, setCompletedVaccineIds] = useState<string[]>(() =>
    readStoredJson(STORAGE_KEYS.vaccines, ['vac-birth', 'vac-6w', 'vac-10w'])
  );

  const [vitalsLog, setVitalsLog] = useState<VitalsLogEntry[]>(() =>
    readStoredJson(STORAGE_KEYS.vitals, INITIAL_VITALS_LOG)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.district, selectedDistrict.id);
      window.localStorage.setItem('docrxfind_location_v1', JSON.stringify(selectedDistrict));
    } catch {
      // ignore storage quota errors
    }
  }, [selectedDistrict]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
    } catch {
      // ignore
    }
  }, [reminders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
    } catch {
      // ignore
    }
  }, [bookings]);

  // Archive any active booking automatically when date rolls over past midnight IST
  useEffect(() => {
    setBookings((prev) => {
      const hasStale = prev.some((b) => b.status === 'active' && b.dateKey !== dateKey);
      if (!hasStale) return prev;
      return prev.map((b) =>
        b.status === 'active' && b.dateKey !== dateKey ? { ...b, status: 'completed' } : b
      );
    });
  }, [dateKey]);

  useEffect(() => {
    try {
      const compactRecords = healthRecords.map((r) => ({
        ...r,
        imagePreviewUrl:
          r.imagePreviewUrl && r.imagePreviewUrl.length > 260000
            ? undefined
            : r.imagePreviewUrl,
      }));
      window.localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(compactRecords));
    } catch {
      // ignore
    }
  }, [healthRecords]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.babyDob, babyDob);
    } catch {
      // ignore
    }
  }, [babyDob]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.vaccines,
        JSON.stringify(completedVaccineIds)
      );
    } catch {
      // ignore
    }
  }, [completedVaccineIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.vitals, JSON.stringify(vitalsLog));
    } catch {
      // ignore
    }
  }, [vitalsLog]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    saveCareReminderPlan(carePlan);
  }, [carePlan]);

  useEffect(() => {
    const checkDueReminders = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const currentTotalMins = now.getHours() * 60 + now.getMinutes();
      const todayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

      for (const rem of reminders) {
        if (rem.taken) continue;
        const normalized = normalizeTo24HourHHMM(rem.timeLabel);
        if (!normalized || normalized !== currentHHMM) continue;
        const fireKey = `${todayKey}:${rem.id}:${currentHHMM}`;
        if (firedAlarmKeysRef.current.has(fireKey)) continue;

        firedAlarmKeysRef.current.add(fireKey);
        triggerMedicineBrowserNotification(rem.name, rem.timeSlotBn);
        setToastMessage(
          `Medicine Alarm: Time to take ${rem.name} (${rem.timeSlotBn})`
        );
      }

      if (carePlan.enabled && carePlan.slots.length > 0) {
        const dueSlotIds: string[] = [];
        for (const slot of carePlan.slots) {
          if (slot.sentDateKey === todayKey) continue;
          const [sH, sM] = slot.hhmm.split(':').map((n) => parseInt(n, 10));
          if (Number.isNaN(sH) || Number.isNaN(sM)) continue;
          const slotTotalMins = sH * 60 + sM;
          const diff = currentTotalMins - slotTotalMins;
          if (diff >= 0 && diff <= 20) {
            dueSlotIds.push(slot.id);
            void dispatchCareReminderNotification(slot);
            setToastMessage(`${slot.title}: ${slot.body}`);
          }
        }
        if (dueSlotIds.length > 0) {
          setCarePlan((prev) => ({
            ...prev,
            slots: prev.slots.map((s) =>
              dueSlotIds.includes(s.id) ? { ...s, sentDateKey: todayKey } : s
            ),
          }));
        }
      }
    };

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 20000);
    return () => window.clearInterval(timer);
  }, [reminders, carePlan]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [screen]);

  useEffect(() => {
    const onPopState = () => {
      setScreen(getScreenFromPathname());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateWithUrl = useCallback((next: ActiveScreen) => {
    setScreen(next);
    const desiredPath =
      next.type === 'admin'
        ? '/admin'
        : next.type === 'rewards'
        ? '/rewards'
        : next.type === 'privacy'
        ? '/privacy'
        : '/';
    if (window.location.pathname !== desiredPath) {
      try {
        window.history.pushState({}, '', desiredPath);
      } catch {
        // ignore history API errors in sandboxed iframes
      }
    }
  }, []);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleTrackSearchQuery = useCallback(async (rawQuery: string) => {
    const clean = rawQuery.trim();
    if (clean.length < 3) return;
    if (clean.toLowerCase() === lastTrackedQueryRef.current) return;
    lastTrackedQueryRef.current = clean.toLowerCase();

    const detected = detectQueryLanguage(clean);
    const planId = `care-${Date.now()}`;
    const instantSlots = buildLocalCareReminderSlots(clean, detected.code);

    setCarePlan((prev) => ({
      ...prev,
      id: planId,
      lastQuery: clean,
      detectedLanguage: detected.code,
      languageLabel: detected.label,
      updatedAt: Date.now(),
      slots: instantSlots,
    }));

    const aiResult = await fetchAiCareReminderSlots(clean, detected.code);
    if (aiResult) {
      setCarePlan((prev) => {
        if (prev.id !== planId) return prev;
        return {
          ...prev,
          detectedLanguage: aiResult.detectedLanguage,
          languageLabel: aiResult.languageLabel,
          slots: aiResult.slots,
        };
      });
    }
  }, []);

  const handleEnableNotifications = async () => {
    const result = await requestMedicineNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      setCarePlan((prev) => ({ ...prev, enabled: true, promptDismissed: true }));
      showToast('Health Care Reminders enabled ✓ (স্মার্ট রিমাইন্ডার চালু হয়েছে)');
    } else if (result === 'denied') {
      showToast('Browser notifications blocked. In-app caring check-ins will still appear.');
    } else {
      showToast('Using in-app sound & toast reminders.');
    }
  };

  const handleTestCareSlot = async (slot: CareReminderSlot) => {
    if (notificationPermission !== 'granted') {
      const result = await requestMedicineNotificationPermission();
      setNotificationPermission(result);
    }
    await dispatchCareReminderNotification(slot);
    showToast(`${slot.title}: ${slot.body}`);
  };

  const handleTestReminderAlarm = () => {
    const nextMed = reminders.find((r) => !r.taken) ?? reminders[0];
    const name = nextMed ? nextMed.name : 'Metformin 500mg';
    const slot = nextMed ? nextMed.timeSlotBn : 'সকাল 08:30 AM';
    triggerMedicineBrowserNotification(name, slot);
    showToast(`Alarm Active: Time for ${name} (${slot})`);
  };

  const handleDetectGps = () => {
    setLocatingGps(true);

    const applyCoordinates = async (
      latitude: number,
      longitude: number,
      source: 'gps' | 'ip',
      ipHint?: { shortLabel: string; label: string }
    ) => {
      const resolved = await reverseGeocodeMultiSource(latitude, longitude);
      if (resolved && (resolved.shortLabel || resolved.label)) {
        const shortLabel = resolved.shortLabel || resolved.label || ipHint?.shortLabel || 'My Current Location';
        const fullLabel = resolved.label || ipHint?.label || shortLabel;
        setSelectedDistrict({
          id: `${source}-${latitude.toFixed(4)}-${longitude.toFixed(4)}`,
          nameEn: shortLabel,
          nameBn: shortLabel,
          fullLabel,
          lat: latitude,
          lng: longitude,
          isCustom: true,
        });
        setLocatingGps(false);
        showToast(
          source === 'gps'
            ? `GPS location set: ${shortLabel}`
            : `Approx network location set: ${shortLabel} (Allow GPS for exact basti/para)`
        );
        return;
      }
      if (source === 'ip' && ipHint?.shortLabel) {
        setSelectedDistrict({
          id: `ip-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
          nameEn: ipHint.shortLabel,
          nameBn: ipHint.shortLabel,
          fullLabel: ipHint.label || ipHint.shortLabel,
          lat: latitude,
          lng: longitude,
          isCustom: true,
        });
        setLocatingGps(false);
        showToast(`Approx area set: ${ipHint.shortLabel} (সঠিক GPS এর জন্য Location চালু করুন)`);
        return;
      }
      const nearest = findClosestDistrict(latitude, longitude);
      setSelectedDistrict(nearest);
      setLocatingGps(false);
      showToast(`Location updated to ${nearest.nameEn}`);
    };

    const runIpFallback = async (reasonToast: string) => {
      const approx = await fetchApproxIpLocation();
      if (approx) {
        await applyCoordinates(approx.lat, approx.lng, 'ip', {
          shortLabel: approx.shortLabel,
          label: approx.label,
        });
        return;
      }
      setLocatingGps(false);
      showToast(reasonToast);
    };

    if (!navigator.geolocation) {
      void runIpFallback(
        'GPS supported নয়। Location চালু করুন অথবা যেকোনো বস্তি/পাড়া/গ্রাম/পিন লিখুন।'
      );
      return;
    }

    const handleGeoFailure = (err: GeolocationPositionError, didRetryLowAccuracy: boolean) => {
      // PERMISSION_DENIED (1): skip retry, try approximate IP location + guide user clearly
      if (err.code === 1) {
        void runIpFallback(
          'Location permission বন্ধ আছে। Browser Settings থেকে Allow করুন অথবা বস্তি/পাড়া/পিন লিখুন।'
        );
        return;
      }

      // POSITION_UNAVAILABLE (2) or TIMEOUT (3): retry once with low accuracy
      if (!didRetryLowAccuracy) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            void applyCoordinates(pos.coords.latitude, pos.coords.longitude, 'gps');
          },
          (retryErr) => {
            handleGeoFailure(retryErr, true);
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
        );
        return;
      }

      void runIpFallback(
        err.code === 3
          ? 'GPS signal timeout হয়েছে। খোলা জায়গায় গিয়ে আবার চেষ্টা করুন বা পাড়া/পিন লিখুন।'
          : 'GPS পড়া যায়নি। ফোন Location/GPS চালু করুন অথবা বস্তি/পাড়া/Google Maps লিঙ্ক দিন।'
      );
    };

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void applyCoordinates(pos.coords.latitude, pos.coords.longitude, 'gps');
      },
      (err) => {
        handleGeoFailure(err, false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextTaken = !item.taken;
        showToast(
          nextTaken
            ? `${item.name} marked as taken ✓ (খাওয়া হয়েছে)`
            : `${item.name} set back to pending`
        );
        return { ...item, taken: nextTaken };
      })
    );
  };

  const handleAddReminder = (
    name: string,
    dosage: string,
    timeLabel: string,
    slotLabelBn?: string
  ) => {
    const newItem: MedicineReminderItem = {
      id: `rem-${Date.now()}`,
      name,
      dosage,
      timeLabel,
      timeSlotBn: slotLabelBn || `${timeLabel} · নিয়মিত ওষুধ`,
      instructionBn: 'ডাক্তারের পরামর্শ অনুযায়ী খান',
      taken: false,
    };
    setReminders((prev) => [...prev, newItem]);
    showToast(`Medicine alarm set: ${name} at ${timeLabel}`);
  };

  const handleToggleVaccine = (vacId: string) => {
    setCompletedVaccineIds((prev) => {
      const exists = prev.includes(vacId);
      showToast(
        exists
          ? 'Vaccine marked pending (অপেক্ষমাণ)'
          : 'Vaccine marked completed ✓ (টিকা সম্পন্ন)'
      );
      return exists ? prev.filter((id) => id !== vacId) : [...prev, vacId];
    });
  };

  const handleAddVitalsEntry = (entry: Omit<VitalsLogEntry, 'id' | 'dateLabel'>) => {
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const newEntry: VitalsLogEntry = {
      id: `vit-${Date.now()}`,
      dateLabel: todayLabel,
      ...entry,
    };
    setVitalsLog((prev) => [...prev, newEntry]);
    showToast(
      `Vitals logged: Sugar ${entry.sugarFasting}/${entry.sugarPP}, BP ${entry.bpSys}/${entry.bpDia}`
    );
  };

  const handleBookToken = async (doctor: SpecialistDoctor) => {
    const rawLive = queueMap[doctor.id];
    const liveState = rawLive && rawLive.dateKey === dateKey ? rawLive : undefined;
    if (liveState?.chamberClosed) {
      showToast(`${doctor.name}'s chamber is closed today (আজ চেম্বার বন্ধ আছে)`);
      return;
    }

    const existing = bookings.find(
      (b) => b.doctorId === doctor.id && b.status === 'active' && b.dateKey === dateKey
    );
    if (existing) {
      setScreen({ type: 'my_bookings' });
      showToast(`Token #${existing.yourToken} already booked with ${doctor.name}`);
      return;
    }

    const dept = getDepartmentById(doctor.departmentId);
    const nowTime = formatTimeIST();
    const result = await bookLivePatient({
      doctorId: doctor.id,
      departmentId: doctor.departmentId,
      locationLabel: selectedDistrict.nameEn || doctor.area,
      locationKey: selectedDistrict.nameEn || selectedDistrict.id,
    });

    const newBooking: TokenBooking = {
      id: `bk-${Date.now()}`,
      doctorId: doctor.id,
      doctorName: doctor.name,
      doctorNameBn: doctor.nameBn,
      departmentId: doctor.departmentId,
      departmentEn: dept.nameEn,
      departmentBn: dept.nameBn,
      hospital: doctor.hospital,
      area: doctor.area,
      phone: doctor.phone,
      lat: doctor.lat,
      lng: doctor.lng,
      fee: doctor.fee,
      yourToken: result.assignedToken,
      currentToken: result.state?.currentToken ?? 0,
      avgMinsPerPatient: doctor.avgMinsPerPatient,
      patientName: 'Patient',
      bookedAt: `Today · ${nowTime}`,
      dateKey,
      status: 'active',
    };

    setBookings((prev) => [newBooking, ...prev]);
    showToast(
      `Live Token #${newBooking.yourToken} booked (${result.bookedTodayCount} total booked today)`
    );
  };

  const handleCancelBooking = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((bk) => (bk.id === bookingId ? { ...bk, status: 'cancelled' } : bk))
    );
    showToast('Token booking cancelled (সিরিয়াল বাতিল করা হয়েছে)');
  };

  const handleAddHealthRecord = (record: ScannedHealthRecord) => {
    setHealthRecords((prev) => [record, ...prev]);
    showToast(`Saved "${record.titleEn}" to Digital Prescription Vault`);
  };

  const handleDeleteHealthRecord = (recordId: string) => {
    setHealthRecords((prev) => prev.filter((r) => r.id !== recordId));
    showToast('Record removed from Prescription Vault');
  };

  const handleUnlockHealthRecord = (recordId: string) => {
    setHealthRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, unlockedFullBengali: true } : r))
    );
    showToast('Full Bengali Analysis unlocked! (সম্পূর্ণ বাংলা রিপোর্ট আনলক হয়েছে)');
  };

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status === 'active'),
    [bookings]
  );

  const bookedDoctorIds = useMemo(
    () => activeBookings.map((b) => b.doctorId),
    [activeBookings]
  );

  const activeBottomTab: MainTabId = useMemo(() => {
    if (screen.type === 'ai_assistant') return 'ai_assistant';
    if (screen.type === 'my_bookings' || screen.type === 'compounder_panel') {
      return 'my_bookings';
    }
    if (screen.type === 'health_locker') return 'health_locker';
    return 'home';
  }, [screen.type]);

  const handleSelectBottomTab = (tab: MainTabId) => {
    if (tab === 'home') navigateWithUrl({ type: 'home' });
    else if (tab === 'ai_assistant') navigateWithUrl({ type: 'ai_assistant' });
    else if (tab === 'my_bookings') navigateWithUrl({ type: 'my_bookings' });
    else if (tab === 'health_locker') navigateWithUrl({ type: 'health_locker' });
  };

  return (
    <div className="min-h-dvh w-full bg-[#F5F7F8] text-slate-900 pb-[86px]">
      {showSplash && (
        <IntroSplashScreen lang="en" onComplete={() => setShowSplash(false)} />
      )}

      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 text-amber-950 px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug">
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-extrabold text-amber-900 hover:text-amber-700"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGmpQuotaExceeded(false)}
            aria-label="Dismiss quota notice"
            className="min-h-[28px] min-w-[28px] rounded-lg hover:bg-amber-200/60 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="w-full">
        {screen.type === 'home' && (
          <HomeView
            selectedDistrict={selectedDistrict}
            onSelectDistrict={(d) => {
              setSelectedDistrict(d);
              showToast(`Location set to ${d.nameEn} (${d.nameBn})`);
            }}
            onDetectGps={handleDetectGps}
            locatingGps={locatingGps}
            reminders={reminders}
            notificationPermission={notificationPermission}
            carePlan={carePlan}
            onTrackSearch={(q) => {
              void handleTrackSearchQuery(q);
            }}
            onOpenNotificationSettings={() => setNotifSettingsOpen(true)}
            onDismissCarePrompt={() =>
              setCarePlan((prev) => ({ ...prev, promptDismissed: true }))
            }
            onEnableNotifications={() => {
              void handleEnableNotifications();
            }}
            onTestReminderAlarm={handleTestReminderAlarm}
            onToggleReminder={handleToggleReminder}
            onAddReminder={handleAddReminder}
            activeBookings={bookings}
            queueMap={queueMap}
            liveTotals={liveTotals}
            lastSyncedAt={lastSyncedAt}
            onRefreshQueue={() => {
              void refreshQueueNow();
            }}
            onOpenCompounderPanel={() => setScreen({ type: 'compounder_panel' })}
            onOpenEmergencySos={() => setSosOpen(true)}
            onOpenAiChecker={() => setScreen({ type: 'ai_assistant' })}
            onOpenAllDepartments={() => setScreen({ type: 'all_departments' })}
            onOpenDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'home' })
            }
            onOpenSwasthyaSathi={() => setScreen({ type: 'swasthya_sathi' })}
            onOpenHealthLocker={() => setScreen({ type: 'health_locker' })}
            onOpenMyBookings={() => setScreen({ type: 'my_bookings' })}
            onOpenMotherBaby={() => setScreen({ type: 'mother_baby' })}
            onOpenChronicCare={() => setScreen({ type: 'chronic_care' })}
            onOpenFirstAid={() => setScreen({ type: 'first_aid' })}
            onOpenLabGuide={(initialQuery) =>
              setScreen({ type: 'lab_guide', initialQuery })
            }
            onOpenMedicineAtoZ={(initialQuery) =>
              setScreen({ type: 'medicine_az', initialQuery })
            }
            onOpenBloodOxygenHub={(initialBloodGroup) =>
              setScreen({ type: 'blood_oxygen', initialBloodGroup })
            }
            onOpenRewards={() => navigateWithUrl({ type: 'rewards' })}
            onOpenPrivacy={() => navigateWithUrl({ type: 'privacy' })}
            onQuickBookDoctor={handleBookToken}
          />
        )}

        {screen.type === 'all_departments' && (
          <AllDepartmentsView
            liveByDepartment={liveTotals.byDepartment}
            onBack={() => setScreen({ type: 'home' })}
            onSelectDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'all_departments' })
            }
            onOpenSwasthyaSathi={() => setScreen({ type: 'swasthya_sathi' })}
          />
        )}

        {screen.type === 'department' && (
          <DepartmentDetailView
            departmentId={screen.departmentId}
            selectedDistrict={selectedDistrict}
            queueMap={queueMap}
            onBack={() => {
              if (screen.from === 'all_departments') setScreen({ type: 'all_departments' });
              else if (screen.from === 'ai_assistant') setScreen({ type: 'ai_assistant' });
              else if (screen.from === 'health_locker') setScreen({ type: 'health_locker' });
              else if (screen.from === 'mother_baby') setScreen({ type: 'mother_baby' });
              else if (screen.from === 'chronic_care') setScreen({ type: 'chronic_care' });
              else setScreen({ type: 'home' });
            }}
            onBookToken={handleBookToken}
            bookedDoctorIds={bookedDoctorIds}
          />
        )}

        {screen.type === 'ai_assistant' && (
          <AiSymptomCheckerView
            selectedDistrict={selectedDistrict}
            onTrackSearch={(q) => {
              void handleTrackSearchQuery(q);
            }}
            onBack={() => setScreen({ type: 'home' })}
            onOpenDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'ai_assistant' })
            }
            onOpenEmergencySos={() => setSosOpen(true)}
          />
        )}

        {screen.type === 'swasthya_sathi' && (
          <SwasthyaSathiView
            selectedDistrict={selectedDistrict}
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'my_bookings' && (
          <MyBookingsView
            bookings={bookings}
            queueMap={queueMap}
            onOpenCompounderPanel={() => setScreen({ type: 'compounder_panel' })}
            onCancelBooking={handleCancelBooking}
            onBrowseDepartments={() => setScreen({ type: 'all_departments' })}
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'compounder_panel' && (
          <CompounderQueuePanelView
            selectedDistrict={selectedDistrict}
            queueMap={queueMap}
            defaultDoctorId={activeBookings[0]?.doctorId}
            onVerifyPin={verifyCompounderPin}
            onDispatchAction={dispatchQueueAction}
            onOpenMyBookings={() => setScreen({ type: 'my_bookings' })}
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'health_locker' && (
          <HealthLockerView
            records={healthRecords}
            reminders={reminders}
            notificationPermission={notificationPermission}
            onEnableNotifications={() => {
              void handleEnableNotifications();
            }}
            onTestReminderAlarm={handleTestReminderAlarm}
            onToggleReminder={handleToggleReminder}
            onAddReminder={handleAddReminder}
            onAddRecord={handleAddHealthRecord}
            onDeleteRecord={handleDeleteHealthRecord}
            onUnlockRecord={handleUnlockHealthRecord}
            onOpenDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'health_locker' })
            }
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'mother_baby' && (
          <MotherBabyHubView
            babyDob={babyDob}
            onChangeBabyDob={setBabyDob}
            completedVaccineIds={completedVaccineIds}
            onToggleVaccine={handleToggleVaccine}
            onOpenDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'mother_baby' })
            }
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'chronic_care' && (
          <ChronicCareHubView
            vitalsLog={vitalsLog}
            onAddVitalsEntry={handleAddVitalsEntry}
            onOpenDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'chronic_care' })
            }
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'first_aid' && (
          <FirstAidHubView
            onBack={() => setScreen({ type: 'home' })}
            onOpenEmergencySos={() => setSosOpen(true)}
          />
        )}

        {screen.type === 'lab_guide' && (
          <LabTestGuideView
            initialQuery={screen.initialQuery}
            onBack={() => setScreen({ type: 'home' })}
            onOpenSwasthyaSathi={() => setScreen({ type: 'swasthya_sathi' })}
          />
        )}

        {screen.type === 'medicine_az' && (
          <MedicineAtoZView
            initialQuery={screen.initialQuery}
            onTrackSearch={(q) => {
              void handleTrackSearchQuery(q);
            }}
            onOpenDepartment={(departmentId) =>
              setScreen({ type: 'department', departmentId, from: 'home' })
            }
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'blood_oxygen' && (
          <BloodOxygenHubView
            selectedDistrict={selectedDistrict}
            initialBloodGroup={screen.initialBloodGroup}
            onBack={() => setScreen({ type: 'home' })}
          />
        )}

        {screen.type === 'rewards' && (
          <RewardsLoyaltyView
            onBack={() => navigateWithUrl({ type: 'home' })}
            onOpenAdmin={() => navigateWithUrl({ type: 'admin' })}
            onOpenPrivacy={() => navigateWithUrl({ type: 'privacy' })}
            onShowToast={showToast}
          />
        )}

        {screen.type === 'admin' && (
          <AdminPayoutView
            onBackToRewards={() => navigateWithUrl({ type: 'rewards' })}
            onShowToast={showToast}
          />
        )}

        {screen.type === 'privacy' && (
          <PrivacyPolicyView
            onBack={() => navigateWithUrl({ type: 'home' })}
            onShowToast={showToast}
          />
        )}
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 bottom-[96px] z-50 flex justify-center pointer-events-none"
        >
          <div className="pointer-events-auto max-w-md w-full bg-slate-900 text-white rounded-2xl shadow-xl px-4 py-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#4DB6AC] shrink-0" />
              <p className="text-xs font-bold leading-snug">{toastMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <NotificationSettingsModal
        open={notifSettingsOpen}
        onClose={() => setNotifSettingsOpen(false)}
        carePlan={carePlan}
        notificationPermission={notificationPermission}
        onEnablePermission={() => {
          void handleEnableNotifications();
        }}
        onToggleCareEnabled={() => {
          setCarePlan((prev) => {
            const nextEnabled = !prev.enabled;
            showToast(
              nextEnabled
                ? 'Search-Based Care Reminders turned ON'
                : 'Search-Based Care Reminders turned OFF'
            );
            return { ...prev, enabled: nextEnabled };
          });
        }}
        onTestCareSlot={(slot) => {
          void handleTestCareSlot(slot);
        }}
        onClearCareHistory={() => {
          lastTrackedQueryRef.current = '';
          setCarePlan((prev) => ({
            ...prev,
            lastQuery: '',
            slots: [],
            updatedAt: Date.now(),
          }));
          showToast('Cleared active search-based reminders.');
        }}
      />

      <SosModal
        open={sosOpen}
        selectedDistrict={selectedDistrict}
        onClose={() => setSosOpen(false)}
      />

      <BottomNavBar
        activeTab={activeBottomTab}
        activeBookingCount={activeBookings.length}
        onSelectTab={handleSelectBottomTab}
        onOpenEmergencySos={() => setSosOpen(true)}
      />
    </div>
  );
}

export default App;
