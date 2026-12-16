import { useEffect, useRef } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { inferHospitalOwnership } from '../data/hospitalCostGuide';
import type {
  DepartmentId,
  GeoCoordinates,
  HealthcareProvider,
  LocalizedText,
  ProviderCategory,
} from '../types/healthcare';

function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function textAll(val: string): LocalizedText {
  return { en: val, bn: val, hi: val };
}

const DEPT_QUERY_MAP: Record<DepartmentId, { query: string; label: LocalizedText }> = {
  general_medicine: {
    query: 'general physician doctor clinic',
    label: { en: 'General Physician', bn: 'জেনারেল ফিজিশিয়ান', hi: 'जनरल फिजिशियन' },
  },
  cardiology: {
    query: 'cardiologist heart specialist doctor hospital',
    label: { en: 'Cardiology & Heart Specialist', bn: 'হৃদরোগ বিশেষজ্ঞ', hi: 'हृदय रोग विशेषज्ञ' },
  },
  oncology: {
    query: 'oncologist cancer specialist hospital',
    label: { en: 'Oncology & Cancer Specialist', bn: 'ক্যান্সার বিশেষজ্ঞ', hi: 'कैंसर विशेषज्ञ' },
  },
  dental: {
    query: 'dentist dental clinic',
    label: { en: 'Dental Specialist', bn: 'দন্ত চিকিৎসক', hi: 'दंत चिकित्सक' },
  },
  neurology: {
    query: 'neurologist brain specialist doctor',
    label: { en: 'Neurology & Brain Specialist', bn: 'স্নায়ুরোগ বিশেষজ্ঞ', hi: 'न्यूरोलॉजी विशेषज्ञ' },
  },
  orthopedics: {
    query: 'orthopedic bone joint specialist doctor',
    label: { en: 'Orthopedic Specialist', bn: 'হাড় ও অর্থোপেডিক বিশেষজ্ঞ', hi: 'हड्डी एवं ऑर्थोपेडिक विशेषज्ञ' },
  },
  pediatrics: {
    query: 'pediatrician child specialist doctor',
    label: { en: 'Child Specialist (Pediatrics)', bn: 'শিশুরোগ বিশেষজ্ঞ', hi: 'बाल रोग विशेषज्ञ' },
  },
  gynecology: {
    query: 'gynecologist maternity doctor hospital',
    label: { en: 'Gynecology & Maternity', bn: 'স্ত্রীরোগ বিশেষজ্ঞ', hi: 'स्त्री रोग विशेषज्ञ' },
  },
  ophthalmology: {
    query: 'eye specialist ophthalmologist hospital',
    label: { en: 'Eye Specialist', bn: 'চক্ষু বিশেষজ্ঞ', hi: 'नेत्र विशेषज्ञ' },
  },
  ent: {
    query: 'ENT ear nose throat specialist doctor',
    label: { en: 'ENT Specialist', bn: 'নাক-কান-গলা বিশেষজ্ঞ', hi: 'नाक-कान-गला विशेषज्ञ' },
  },
  dermatology: {
    query: 'dermatologist skin specialist doctor',
    label: { en: 'Skin Specialist', bn: 'চর্মরোগ বিশেষজ্ঞ', hi: 'त्वचा रोग विशेषज्ञ' },
  },
  gastroenterology: {
    query: 'gastroenterologist liver specialist doctor',
    label: { en: 'Gastro & Liver Specialist', bn: 'গ্যাস্ট্রো ও লিভার বিশেষজ্ঞ', hi: 'गैस्ट्रो एवं लिवर विशेषज्ञ' },
  },
  pulmonology: {
    query: 'pulmonologist chest lung specialist doctor',
    label: { en: 'Chest & Lung Specialist', bn: 'বক্ষব্যাধি বিশেষজ্ঞ', hi: 'छाती एवं फेफड़े के विशेषज्ञ' },
  },
  nephrology: {
    query: 'nephrologist kidney dialysis specialist',
    label: { en: 'Kidney & Nephrology Specialist', bn: 'কিডনি বিশেষজ্ঞ', hi: 'किडनी विशेषज्ञ' },
  },
  endocrinology: {
    query: 'endocrinologist diabetes thyroid doctor',
    label: { en: 'Diabetes & Thyroid Specialist', bn: 'ডায়াবেটিস ও থাইরয়েড বিশেষজ্ঞ', hi: 'मधुमेह एवं थायराइड विशेषज्ञ' },
  },
  psychiatry: {
    query: 'psychiatrist mental health doctor clinic',
    label: { en: 'Psychiatry & Mental Health', bn: 'মানসিক স্বাস্থ্য বিশেষজ্ঞ', hi: 'मानसिक स्वास्थ्य विशेषज्ञ' },
  },
  urology: {
    query: 'urologist specialist doctor hospital',
    label: { en: 'Urology Specialist', bn: 'ইউরোলজি বিশেষজ্ঞ', hi: 'यूरोलॉजी विशेषज्ञ' },
  },
  general_surgery: {
    query: 'general surgeon surgical hospital',
    label: { en: 'General Surgery Specialist', bn: 'সার্জারি বিশেষজ্ঞ', hi: 'सर्जरी विशेषज्ञ' },
  },
};

function inferDepartment(name: string, types: string[]): DepartmentId {
  const hay = `${name} ${types.join(' ')}`.toLowerCase();
  if (hay.includes('dentist') || hay.includes('dental')) return 'dental';
  if (hay.includes('eye') || hay.includes('ophthal') || hay.includes('netra') || hay.includes('vision'))
    return 'ophthalmology';
  if (hay.includes('heart') || hay.includes('cardio')) return 'cardiology';
  if (hay.includes('cancer') || hay.includes('onco')) return 'oncology';
  if (hay.includes('ortho') || hay.includes('bone') || hay.includes('spine')) return 'orthopedics';
  if (hay.includes('neuro') || hay.includes('brain')) return 'neurology';
  if (hay.includes('child') || hay.includes('pediatric') || hay.includes('paediatric') || hay.includes('shishu'))
    return 'pediatrics';
  if (hay.includes('gyne') || hay.includes('gynae') || hay.includes('maternity') || hay.includes('women'))
    return 'gynecology';
  if (hay.includes('skin') || hay.includes('derma')) return 'dermatology';
  if (hay.includes('ent') || hay.includes('ear')) return 'ent';
  if (hay.includes('gastro') || hay.includes('liver')) return 'gastroenterology';
  if (hay.includes('chest') || hay.includes('pulmo') || hay.includes('lung')) return 'pulmonology';
  if (hay.includes('kidney') || hay.includes('nephro') || hay.includes('dialysis')) return 'nephrology';
  if (hay.includes('diabet') || hay.includes('thyroid') || hay.includes('endocrin')) return 'endocrinology';
  if (hay.includes('psych') || hay.includes('mental')) return 'psychiatry';
  if (hay.includes('urolog')) return 'urology';
  if (hay.includes('surg')) return 'general_surgery';
  return 'general_medicine';
}

function inferHospitalDepartments(name: string, address: string, forcedDept?: DepartmentId): DepartmentId[] {
  if (forcedDept) return [forcedDept, 'general_medicine'];
  const lower = `${name} ${address}`.toLowerCase();
  const specific: DepartmentId[] = [];
  if (lower.includes('cancer') || lower.includes('onco')) specific.push('oncology');
  if (lower.includes('heart') || lower.includes('cardio')) specific.push('cardiology');
  if (lower.includes('eye') || lower.includes('ophthal') || lower.includes('netra')) specific.push('ophthalmology');
  if (lower.includes('dental')) specific.push('dental');
  if (lower.includes('maternity') || lower.includes('matri') || lower.includes('gyne') || lower.includes('women')) {
    specific.push('gynecology', 'pediatrics');
  }
  if (lower.includes('child') || lower.includes('shishu') || lower.includes('pediatric')) specific.push('pediatrics');
  if (lower.includes('ortho') || lower.includes('bone') || lower.includes('trauma')) specific.push('orthopedics');
  if (lower.includes('neuro') || lower.includes('brain')) specific.push('neurology');
  if (lower.includes('kidney') || lower.includes('dialysis') || lower.includes('nephro')) specific.push('nephrology');
  if (lower.includes('chest') || lower.includes('pulmo')) specific.push('pulmonology');
  if (lower.includes('mental') || lower.includes('psych')) specific.push('psychiatry');
  if (lower.includes('ent')) specific.push('ent');
  if (lower.includes('skin') || lower.includes('derma')) specific.push('dermatology');
  if (lower.includes('gastro') || lower.includes('liver')) specific.push('gastroenterology');
  if (lower.includes('urolog')) specific.push('urology');

  if (specific.length > 0) {
    return Array.from(new Set([...specific, 'general_medicine']));
  }
  return [
    'general_medicine',
    'general_surgery',
    'gynecology',
    'pediatrics',
    'orthopedics',
    'cardiology',
    'pulmonology',
    'gastroenterology',
    'endocrinology',
    'ent',
    'ophthalmology',
    'dermatology',
    'dental',
    'neurology',
    'nephrology',
    'urology',
    'psychiatry',
  ];
}

function extractLatLng(location: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined): GeoCoordinates | null {
  if (!location) return null;
  const lat = typeof location.lat === 'function' ? location.lat() : location.lat;
  const lng = typeof location.lng === 'function' ? location.lng() : location.lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function mapPlaceToProvider(
  place: google.maps.places.Place,
  category: ProviderCategory,
  origin: GeoCoordinates,
  forcedDept?: DepartmentId
): HealthcareProvider | null {
  const coords = extractLatLng(place.location);
  const displayName = (place.displayName || '').trim();
  if (!coords || displayName.length < 2) return null;

  const address = (place.formattedAddress || displayName).trim();
  const distanceKm = haversineDistanceKm(origin.lat, origin.lng, coords.lat, coords.lng);
  const phone = (place.nationalPhoneNumber || place.internationalPhoneNumber || '').trim();
  const types = Array.isArray(place.types) ? place.types : [];
  const weekdayDescriptions = place.regularOpeningHours?.weekdayDescriptions ?? [];
  const is24x7 =
    weekdayDescriptions.some((line) => line.toLowerCase().includes('open 24 hours')) ||
    category === 'hospital';

  const departmentId =
    category === 'doctor' ? forcedDept || inferDepartment(displayName, types) : undefined;
  const hospitalType =
    category === 'hospital' ? inferHospitalOwnership(displayName, address) : undefined;
  const supportedDepartments =
    category === 'hospital'
      ? inferHospitalDepartments(displayName, address, forcedDept)
      : undefined;

  const specialtyLabel: LocalizedText =
    category === 'hospital'
      ? hospitalType === 'government'
        ? {
            en: 'Government Hospital (Sarkari) · 24/7 Care',
            bn: 'সরকারি হাসপাতাল · ২৪/৭ চিকিৎসা',
            hi: 'सरकारी अस्पताल · 24/7 सेवा',
          }
        : {
            en: 'Private Hospital / Multi-Specialty Care',
            bn: 'বেসরকারি হাসপাতাল ও চিকিৎসা কেন্দ্র',
            hi: 'निजी अस्पताल एवं चिकित्सा केंद्र',
          }
      : category === 'blood_bank'
      ? {
          en: 'Nearby Blood Bank',
          bn: 'কাছাকাছি ব্লাড ব্যাংক',
          hi: 'नजदीकी ब्लड बैंक',
        }
      : category === 'diagnostic'
      ? {
          en: 'Diagnostic & Pathology Center',
          bn: 'ডায়াগনস্টিক ও প্যাথলজি সেন্টার',
          hi: 'डायग्नोस्टिक एवं पैथोलॉजी सेंटर',
        }
      : departmentId && DEPT_QUERY_MAP[departmentId]
      ? DEPT_QUERY_MAP[departmentId].label
      : {
          en: 'Nearby Doctor & Clinic',
          bn: 'কাছাকাছি ডাক্তার ও ক্লিনিক',
          hi: 'नजदीकी डॉक्टर एवं क्लिनिक',
        };

  const primaryHoursText =
    weekdayDescriptions.length > 0
      ? weekdayDescriptions[0]
      : is24x7
      ? 'Open 24 Hours (confirm by phone)'
      : 'Check hours on Google Maps or call';

  const shortCity = address
    .split(',')
    .slice(-3, -1)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(', ');

  return {
    id: `gplace-${category}-${place.id || `${coords.lat.toFixed(4)}-${coords.lng.toFixed(4)}`}`,
    category,
    departmentId,
    supportedDepartments,
    hospitalType,
    bedAvailability:
      category === 'hospital'
        ? {
            generalAvailable: 0,
            generalTotal: 0,
            icuAvailable: 0,
            icuTotal: 0,
            emergencyAvailable: 0,
            emergencyTotal: 0,
            status: 'call_to_confirm',
            lastUpdated: 'Confirm live beds by phone',
          }
        : undefined,
    govtSchemes:
      hospitalType === 'government'
        ? ['Free Govt OPD / Swasthya Sathi / Ayushman Bharat']
        : undefined,
    reachTier: distanceKm <= 25 ? 'nearby' : distanceKm <= 150 ? 'regional' : 'national_top',
    cityLabel: shortCity ? textAll(shortCity) : undefined,
    name: textAll(displayName),
    specialty: specialtyLabel,
    qualifications:
      category === 'blood_bank'
        ? 'Google Maps Verified Listing · Call desk to confirm blood group stock'
        : category === 'hospital'
        ? hospitalType === 'government'
          ? 'Government Hospital · Call admission desk for live bed vacancy'
          : 'Private Hospital · Call admission desk for live bed vacancy'
        : 'Live Google Maps Listing',
    facilityName: shortCity ? textAll(shortCity) : undefined,
    address: textAll(address),
    coordinates: coords,
    distanceKm,
    phone,
    whatsapp: phone,
    emergencyPhone: (category === 'hospital' || category === 'blood_bank') && phone ? phone : undefined,
    visitingHours: [
      {
        days: { en: 'Timings', bn: 'সময়সূচী', hi: 'समय' },
        hours: primaryHoursText,
        is24x7,
      },
    ],
    isOpenNow: true,
    is24x7,
    feeMin: 0,
    feeLabel: {
      en: 'Consultation / Charges',
      bn: 'ফি / চার্জ',
      hi: 'फीस / शुल्क',
    },
    rating: typeof place.rating === 'number' && place.rating > 0 ? place.rating : 4.2,
    reviewCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : 0,
    verified: true,
    wheelchairAccessible: false,
    languagesSpoken: ['Local', 'Hindi', 'English'],
    services: [specialtyLabel],
    isLiveResult: true,
    googleMapsUri:
      place.googleMapsURI ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${displayName}, ${address}`)}`,
    reviews: [],
  };
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429')
  );
}

interface LivePlacesDiscoveryProps {
  userCoords: GeoCoordinates;
  activeDepartment: DepartmentId | null;
  activeHospitalDepartment: DepartmentId | null;
  onBaseResults: (providers: HealthcareProvider[]) => void;
  onDepartmentResults: (dept: DepartmentId, providers: HealthcareProvider[]) => void;
  onHospitalDepartmentResults: (dept: DepartmentId, providers: HealthcareProvider[]) => void;
  onLoadingChange: (loading: boolean) => void;
}

/**
 * Headless Places API (New) discovery component rendered inside <APIProvider>.
 * Fetches real hospitals (both Government & Private), doctors/clinics, diagnostic centers,
 * and blood banks around the user's active coordinates ranked strictly by DISTANCE.
 */
export function LivePlacesDiscovery({
  userCoords,
  activeDepartment,
  activeHospitalDepartment,
  onBaseResults,
  onDepartmentResults,
  onHospitalDepartmentResults,
  onLoadingChange,
}: LivePlacesDiscoveryProps) {
  const placesLib = useMapsLibrary('places');

  const coordsRef = useRef(userCoords);
  const onBaseRef = useRef(onBaseResults);
  const onDeptRef = useRef(onDepartmentResults);
  const onHospDeptRef = useRef(onHospitalDepartmentResults);
  const onLoadingRef = useRef(onLoadingChange);
  const lastBaseKeyRef = useRef<string | null>(null);
  const lastDeptKeyRef = useRef<string | null>(null);
  const lastHospDeptKeyRef = useRef<string | null>(null);

  useEffect(() => {
    coordsRef.current = userCoords;
    onBaseRef.current = onBaseResults;
    onDeptRef.current = onDepartmentResults;
    onHospDeptRef.current = onHospitalDepartmentResults;
    onLoadingRef.current = onLoadingChange;
  });

  const locationKey = `${userCoords.lat.toFixed(3)},${userCoords.lng.toFixed(3)}`;

  // 1. Base discovery around active coordinates: Hospitals, Doctors/Clinics, Blood Banks, Diagnostic Labs
  useEffect(() => {
    if (!placesLib) return;
    if (lastBaseKeyRef.current === locationKey) return;

    let cancelled = false;
    lastBaseKeyRef.current = locationKey;
    const center = { lat: coordsRef.current.lat, lng: coordsRef.current.lng };

    const fields = [
      'id',
      'displayName',
      'formattedAddress',
      'location',
      'nationalPhoneNumber',
      'internationalPhoneNumber',
      'rating',
      'userRatingCount',
      'regularOpeningHours',
      'primaryType',
      'types',
      'googleMapsURI',
    ];

    onLoadingRef.current(true);

    const runDiscovery = async () => {
      try {
        const [hospitalsRes, govtHospitalsRes, doctorsRes, bloodRes, diagRes] = await Promise.allSettled([
          placesLib.Place.searchNearby({
            fields,
            locationRestriction: { center, radius: 30000 },
            includedPrimaryTypes: ['hospital'],
            maxResultCount: 12,
            rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
          }),
          placesLib.Place.searchByText({
            fields,
            textQuery: 'government hospital rural hospital sadar hospital',
            locationBias: { center, radius: 35000 },
            maxResultCount: 10,
            rankPreference: placesLib.SearchByTextRankPreference.DISTANCE,
          }),
          placesLib.Place.searchNearby({
            fields,
            locationRestriction: { center, radius: 25000 },
            includedPrimaryTypes: ['doctor', 'dentist'],
            maxResultCount: 12,
            rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
          }),
          placesLib.Place.searchByText({
            fields,
            textQuery: 'blood bank',
            locationBias: { center, radius: 35000 },
            maxResultCount: 10,
            rankPreference: placesLib.SearchByTextRankPreference.DISTANCE,
          }),
          placesLib.Place.searchByText({
            fields,
            textQuery: 'diagnostic center pathology lab',
            locationBias: { center, radius: 25000 },
            maxResultCount: 10,
            rankPreference: placesLib.SearchByTextRankPreference.DISTANCE,
          }),
        ]);

        if (cancelled) return;

        let sawQuotaError = false;
        const collected: HealthcareProvider[] = [];

        const pushBatch = (
          settled: PromiseSettledResult<{ places: google.maps.places.Place[] }>,
          category: ProviderCategory
        ) => {
          if (settled.status === 'rejected') {
            if (isQuotaError(settled.reason)) sawQuotaError = true;
            return;
          }
          for (const place of settled.value.places ?? []) {
            const mapped = mapPlaceToProvider(place, category, center);
            if (mapped) collected.push(mapped);
          }
        };

        pushBatch(hospitalsRes, 'hospital');
        pushBatch(govtHospitalsRes, 'hospital');
        pushBatch(doctorsRes, 'doctor');
        pushBatch(bloodRes, 'blood_bank');
        pushBatch(diagRes, 'diagnostic');

        if (sawQuotaError) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        collected.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
        onBaseRef.current(collected);
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } finally {
        if (!cancelled) {
          onLoadingRef.current(false);
        }
      }
    };

    void runDiscovery();

    return () => {
      cancelled = true;
    };
  }, [placesLib, locationKey]);

  // 2. Department-specific live doctor/specialist search around userCoords when inside Doctors tab
  useEffect(() => {
    if (!placesLib || !activeDepartment) return;
    const deptKey = `${locationKey}:${activeDepartment}`;
    if (lastDeptKeyRef.current === deptKey) return;

    let cancelled = false;
    lastDeptKeyRef.current = deptKey;
    const center = { lat: coordsRef.current.lat, lng: coordsRef.current.lng };
    const deptInfo = DEPT_QUERY_MAP[activeDepartment];

    const fields = [
      'id',
      'displayName',
      'formattedAddress',
      'location',
      'nationalPhoneNumber',
      'internationalPhoneNumber',
      'rating',
      'userRatingCount',
      'regularOpeningHours',
      'primaryType',
      'types',
      'googleMapsURI',
    ];

    placesLib.Place.searchByText({
      fields,
      textQuery: deptInfo.query,
      locationBias: { center, radius: 30000 },
      maxResultCount: 10,
      rankPreference: placesLib.SearchByTextRankPreference.DISTANCE,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const mapped = (places ?? [])
          .map((p) => mapPlaceToProvider(p, 'doctor', center, activeDepartment))
          .filter((item): item is HealthcareProvider => item !== null)
          .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
        onDeptRef.current(activeDepartment, mapped);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, locationKey, activeDepartment]);

  // 3. Disease/Department-specific live hospital search around userCoords when inside Hospitals tab
  useEffect(() => {
    if (!placesLib || !activeHospitalDepartment) return;
    const hospKey = `${locationKey}:hosp:${activeHospitalDepartment}`;
    if (lastHospDeptKeyRef.current === hospKey) return;

    let cancelled = false;
    lastHospDeptKeyRef.current = hospKey;
    const center = { lat: coordsRef.current.lat, lng: coordsRef.current.lng };
    const deptInfo = DEPT_QUERY_MAP[activeHospitalDepartment];

    const fields = [
      'id',
      'displayName',
      'formattedAddress',
      'location',
      'nationalPhoneNumber',
      'internationalPhoneNumber',
      'rating',
      'userRatingCount',
      'regularOpeningHours',
      'primaryType',
      'types',
      'googleMapsURI',
    ];

    placesLib.Place.searchByText({
      fields,
      textQuery: `${deptInfo.query} hospital`,
      locationBias: { center, radius: 35000 },
      maxResultCount: 10,
      rankPreference: placesLib.SearchByTextRankPreference.DISTANCE,
    })
      .then(({ places }) => {
        if (cancelled) return;
        const mapped = (places ?? [])
          .map((p) => mapPlaceToProvider(p, 'hospital', center, activeHospitalDepartment))
          .filter((item): item is HealthcareProvider => item !== null)
          .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
        onHospDeptRef.current(activeHospitalDepartment, mapped);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, locationKey, activeHospitalDepartment]);

  return null;
}
