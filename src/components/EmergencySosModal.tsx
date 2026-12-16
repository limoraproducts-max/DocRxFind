import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  Droplets,
  Hospital,
  Navigation,
  Phone,
  X,
} from 'lucide-react';
import { pickText, type UIStrings } from '../i18n/translations';
import type {
  BloodGroup,
  EmergencyResponsePayload,
  GeoCoordinates,
  HealthcareProvider,
  LanguageCode,
} from '../types/healthcare';

const BLOOD_GROUPS: BloodGroup[] = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

interface EmergencySosModalProps {
  isOpen: boolean;
  onClose: () => void;
  userBloodGroup: BloodGroup;
  onChangeBloodGroup: (group: BloodGroup) => void;
  userCoords: GeoCoordinates;
  locationLabel?: string;
  liveHospitals?: HealthcareProvider[];
  liveBloodBanks?: HealthcareProvider[];
  lang: LanguageCode;
  t: UIStrings;
  onGetDirections: (provider: HealthcareProvider) => void;
}

export function EmergencySosModal({
  isOpen,
  onClose,
  userBloodGroup,
  onChangeBloodGroup,
  userCoords,
  locationLabel,
  liveHospitals = [],
  liveBloodBanks = [],
  lang,
  t,
  onGetDirections,
}: EmergencySosModalProps) {
  const [data, setData] = useState<EmergencyResponsePayload | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      bloodGroup: userBloodGroup,
      lat: String(userCoords.lat),
      lng: String(userCoords.lng),
    });
    fetch(`/api/emergency?${params.toString()}`)
      .then((res) => res.json())
      .then((payload: EmergencyResponsePayload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        console.error('Failed to load emergency directory:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, userBloodGroup, userCoords.lat, userCoords.lng]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end justify-center p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-sos-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dk-app-inner bg-white w-full max-h-[92dvh] rounded-t-3xl shadow-2xl flex flex-col overflow-hidden border-t-4 border-red-600">
        {/* High-Contrast Emergency Header */}
        <div className="bg-red-600 text-white px-6 py-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-7 h-7 shrink-0" aria-hidden="true" />
              <h2 id="emergency-sos-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t.emergencyTitle}
              </h2>
            </div>
            <p className="text-sm sm:text-base text-red-50 max-w-2xl">
              {locationLabel ? `${locationLabel} · ` : ''}
              {t.emergencySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[48px] min-w-[48px] rounded-xl bg-red-700 hover:bg-red-800 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-8 bg-slate-50">
          {/* Medical Safety Notice */}
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm sm:text-base text-red-950 font-medium">
            {t.emergencyDisclaimer}
          </div>

          {/* 1. One-Tap Ambulance Helplines */}
          <section className="space-y-3">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Ambulance className="w-6 h-6 text-red-600" aria-hidden="true" />
              {t.ambulanceHeading}
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {(data?.ambulances ?? []).map((amb) => (
                <a
                  key={amb.id}
                  href={`tel:${amb.phone.replace(/\s+/g, '')}`}
                  className="bg-white rounded-xl border border-slate-200 hover:border-red-400 p-4 flex flex-col justify-between gap-3 transition-colors group"
                >
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900 leading-snug">
                      {pickText(amb.name, lang)}
                    </p>
                    <p className="text-sm text-slate-600 leading-snug">
                      {pickText(amb.coverageArea, lang)}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="font-mono text-lg font-extrabold text-red-700 tabular-nums">
                      {amb.phone}
                    </span>
                    <span className="min-h-[40px] px-3 py-1.5 rounded-lg bg-red-600 group-hover:bg-red-700 text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Phone className="w-4 h-4" />
                      {t.callNow}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* 2. Interactive Blood Group Selector */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Droplets className="w-5 h-5 text-red-600" aria-hidden="true" />
                {t.yourBloodGroup}:{' '}
                <span className="font-mono text-red-700">{userBloodGroup}</span>
              </h3>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUPS.map((group) => {
                const active = group === userBloodGroup;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => onChangeBloodGroup(group)}
                    className={`min-h-[48px] rounded-xl font-mono text-base font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Nearest 24/7 Emergency Hospitals + Matching Blood Banks */}
          {loading ? (
            <div className="py-10 text-center text-base font-medium text-slate-600">
              Loading nearest 24/7 emergency units...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {/* 24/7 Hospitals */}
              <section className="space-y-3">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Hospital className="w-6 h-6 text-red-600" aria-hidden="true" />
                  {t.hospitals24x7Heading}
                </h3>
                <div className="space-y-3">
                  {[...liveHospitals, ...(data?.emergencyHospitals ?? [])]
                    .filter((item, idx, arr) => {
                      const norm = item.name.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
                      return arr.findIndex((x) => x.name.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) === norm) === idx;
                    })
                    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
                    .slice(0, 10)
                    .map((hosp) => {
                    const erPhone = (hosp.emergencyPhone || hosp.phone || '').trim();
                    const hasPhone = erPhone.length >= 6;
                    return (
                      <div
                        key={hosp.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-lg font-bold text-slate-900 leading-snug">
                              {pickText(hosp.name, lang)}
                            </h4>
                            <span className="font-mono text-sm font-bold text-blue-800 whitespace-nowrap tabular-nums">
                              {hosp.distanceKm?.toFixed(1)} {t.kmAway}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{pickText(hosp.address, lang)}</p>
                          <p className="text-sm font-mono font-bold text-red-700 tabular-nums">
                            {hasPhone ? `${erPhone} · ` : ''}
                            {t.open24x7}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {hasPhone ? (
                            <a
                              href={`tel:${erPhone.replace(/\s+/g, '')}`}
                              className="min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                            >
                              <Phone className="w-5 h-5 shrink-0" />
                              <span>{t.callEmergencyDesk}</span>
                            </a>
                          ) : (
                            <a
                              href={
                                hosp.googleMapsUri ||
                                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickText(hosp.name, lang))}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                            >
                              <span>Google Maps</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onGetDirections(hosp);
                            }}
                            className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Navigation className="w-5 h-5 shrink-0" />
                            <span>{t.directions}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Matching Blood Banks */}
              <section className="space-y-3">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Droplets className="w-6 h-6 text-red-600" aria-hidden="true" />
                  {t.bloodBanksHeading} <span className="font-mono text-red-700">{userBloodGroup}</span>
                </h3>
                <div className="space-y-3">
                  {[
                    ...liveBloodBanks.map((b) => ({
                      ...b,
                      matchingUnits: -1,
                      compatibleGroups: [userBloodGroup] as BloodGroup[],
                    })),
                    ...(data?.matchingBloodBanks ?? []),
                  ]
                    .filter((item, idx, arr) => {
                      const norm = item.name.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
                      return arr.findIndex((x) => x.name.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) === norm) === idx;
                    })
                    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
                    .slice(0, 10)
                    .map((bank) => {
                    const deskPhone = (bank.emergencyPhone || bank.phone || '').trim();
                    const hasPhone = deskPhone.length >= 6;
                    return (
                      <div
                        key={bank.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-lg font-bold text-slate-900 leading-snug">
                              {pickText(bank.name, lang)}
                            </h4>
                            <span className="font-mono text-sm font-bold text-blue-800 whitespace-nowrap tabular-nums">
                              {bank.distanceKm?.toFixed(1)} {t.kmAway}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{pickText(bank.address, lang)}</p>
                          <p className="text-base font-bold text-red-700 font-mono tabular-nums">
                            {bank.matchingUnits >= 0
                              ? `${userBloodGroup}: ${bank.matchingUnits} ${t.unitsAvailable}`
                              : `${userBloodGroup}: Call desk to confirm stock`}
                          </p>
                          {bank.matchingUnits >= 0 && (
                            <p className="text-xs sm:text-sm text-slate-600">
                              {t.compatibleWith}: {bank.compatibleGroups.join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {hasPhone ? (
                            <a
                              href={`tel:${deskPhone.replace(/\s+/g, '')}`}
                              className="min-h-[48px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                            >
                              <Phone className="w-5 h-5 shrink-0" />
                              <span>{t.callNow}</span>
                            </a>
                          ) : (
                            <a
                              href={
                                bank.googleMapsUri ||
                                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickText(bank.name, lang))}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[48px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                            >
                              <span>Google Maps</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onGetDirections(bank);
                            }}
                            className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Navigation className="w-5 h-5 shrink-0" />
                            <span>{t.directions}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
