import { useEffect, useMemo, useState } from 'react';
import {
  Ambulance,
  ArrowLeft,
  Droplets,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  UserCheck,
  Wind,
} from 'lucide-react';
import {
  ALL_BLOOD_GROUPS,
  OXYGEN_SUPPLIERS,
  VERIFIED_BLOOD_DONORS,
  WEST_BENGAL_BLOOD_BANKS,
  type BloodGroup,
} from '../data/superAppData';
import type { DistrictOption } from '../data/doctorsKhojData';
import { dispatchGmpQuotaExceeded } from '../lib/locationSearch';
import type { HealthcareProvider } from '../types/healthcare';
import { Medical3DIcon } from './Medical3DIcon';

type LifeSavingTab = 'blood_banks' | 'donors' | 'oxygen_ambulance';

interface BloodOxygenHubViewProps {
  selectedDistrict: DistrictOption;
  initialBloodGroup?: BloodGroup;
  onBack: () => void;
}

export function BloodOxygenHubView({
  selectedDistrict,
  initialBloodGroup = 'O+',
  onBack,
}: BloodOxygenHubViewProps) {
  const [tab, setTab] = useState<LifeSavingTab>('blood_banks');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(initialBloodGroup);
  const [liveBloodBanks, setLiveBloodBanks] = useState<HealthcareProvider[]>([]);
  const [loadingBloodBanks, setLoadingBloodBanks] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const fetchBanks = async () => {
      setLoadingBloodBanks(true);
      try {
        const params = new URLSearchParams({
          lat: String(selectedDistrict.lat),
          lng: String(selectedDistrict.lng),
          location: selectedDistrict.fullLabel || selectedDistrict.nameEn,
          category: 'blood_bank',
        });
        if (refreshTick > 0) params.set('nocache', '1');
        const res = await fetch(`/api/location/nearby-healthcare?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = (await res.json()) as {
            providers?: HealthcareProvider[];
            quotaExceeded?: boolean;
          };
          if (data.quotaExceeded) {
            dispatchGmpQuotaExceeded();
          }
          if (active && res.ok && Array.isArray(data.providers)) {
            setLiveBloodBanks(
              data.providers
                .filter((p) => p.category === 'blood_bank')
                .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
            );
          }
        }
      } catch {
        // Keep regional backup list cleanly
      } finally {
        if (active) setLoadingBloodBanks(false);
      }
    };
    void fetchBanks();
    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedDistrict.lat, selectedDistrict.lng, selectedDistrict.nameEn, selectedDistrict.fullLabel, refreshTick]);

  const matchingDonors = useMemo(
    () => VERIFIED_BLOOD_DONORS.filter((d) => d.bloodGroup === bloodGroup),
    [bloodGroup]
  );

  return (
    <div className="pb-6">
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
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
                  Blood, Oxygen &amp; Ambulance Hub
                </h1>
                <p className="text-xs font-semibold text-teal-100 truncate">
                  রক্ত, অক্সিজেন ও ২৪×৭ অ্যাম্বুলেন্স · {selectedDistrict.nameEn}
                </p>
              </div>
            </div>

            <a
              href="tel:108"
              className="min-h-[38px] px-3 rounded-full bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0"
            >
              <Ambulance className="w-3.5 h-3.5" />
              <span>108</span>
            </a>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setTab('blood_banks')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                tab === 'blood_banks'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold truncate">Blood Banks</p>
              <p className="text-[10px] font-bold opacity-85 truncate">ব্লাড স্টক</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('donors')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                tab === 'donors'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold truncate">Donors</p>
              <p className="text-[10px] font-bold opacity-85 truncate">রক্তদাতা</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('oxygen_ambulance')}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                tab === 'oxygen_ambulance'
                  ? 'bg-white text-[#00695C] shadow-xs'
                  : 'bg-white/14 text-white hover:bg-white/22'
              }`}
            >
              <p className="text-xs font-extrabold truncate">Oxygen &amp; 108</p>
              <p className="text-[10px] font-bold opacity-85 truncate">অক্সিজেন</p>
            </button>
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {/* Blood Group Filter Strip for Blood Banks & Donors */}
        {tab !== 'oxygen_ambulance' && (
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-2.5">
            <p className="text-xs font-extrabold text-slate-900">
              Select Blood Group (রক্তের গ্রুপ বাছুন):
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {ALL_BLOOD_GROUPS.map((bg) => {
                const active = bg === bloodGroup;
                return (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBloodGroup(bg)}
                    className={`min-h-[40px] rounded-xl font-mono text-sm font-extrabold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#E53935] border-[#E53935] text-white shadow-xs'
                        : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-900 hover:border-[#E53935]'
                    }`}
                  >
                    {bg}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 1: BLOOD BANKS LIVE NEARBY + REGIONAL LIST */}
        {tab === 'blood_banks' && (
          <div className="space-y-4">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Nearest Blood Banks near {selectedDistrict.nameEn}
                  </h2>
                  <p className="text-[11px] font-semibold text-[#00897B]">
                    কাছাকাছি ব্লাড ব্যাংক · দূরত্ব অনুযায়ী সাজানো
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRefreshTick((t) => t + 1)}
                  disabled={loadingBloodBanks}
                  className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#00897B] text-[#00695C] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {loadingBloodBanks ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>Refresh</span>
                </button>
              </div>

              {loadingBloodBanks && liveBloodBanks.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <Loader2 className="w-4 h-4 text-[#00897B] animate-spin shrink-0" />
                  <span>Finding nearest blood banks near {selectedDistrict.nameEn}...</span>
                </div>
              ) : liveBloodBanks.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {liveBloodBanks.map((bank) => {
                    const mapsUrl =
                      bank.googleMapsUri ||
                      `https://www.google.com/maps/dir/?api=1&destination=${bank.coordinates.lat},${bank.coordinates.lng}`;
                    return (
                      <article
                        key={bank.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <Medical3DIcon icon={Droplets} theme="coral" size="sm" showOnlineDot />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#00897B]">
                                Live Nearby Blood Bank
                              </p>
                              <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                                {bank.name.en}
                              </h3>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                                <span className="line-clamp-2">{bank.address.en}</span>
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            {typeof bank.distanceKm === 'number' && (
                              <p className="text-xs font-mono font-extrabold text-[#00897B]">
                                {bank.distanceKm.toFixed(1)} km
                              </p>
                            )}
                            <p className="text-[10px] font-bold text-[#E53935] mt-0.5">
                              Call {bloodGroup} stock
                            </p>
                          </div>
                        </div>

                        <div className={bank.phone ? 'grid grid-cols-2 gap-2' : ''}>
                          {bank.phone && (
                            <a
                              href={`tel:${bank.phone.replace(/\s+/g, '')}`}
                              className="min-h-[42px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Call Blood Bank</span>
                            </a>
                          )}
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Navigation className="w-3.5 h-3.5 text-[#00897B]" />
                            <span>Directions</span>
                          </a>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No direct blood bank pin matched right around {selectedDistrict.nameEn}. See regional 24×7 blood banks below or call 108.
                </p>
              )}
            </section>

            <section className="space-y-2.5 pt-2 border-t border-slate-200/70">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Major Regional 24×7 Blood Banks (West Bengal)
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {WEST_BENGAL_BLOOD_BANKS.map((bank) => {
                  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${bank.lat},${bank.lng}`;
                  return (
                    <article
                      key={bank.id}
                      className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <Medical3DIcon icon={Droplets} theme="coral" size="sm" showOnlineDot />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#00897B]">
                              {bank.type} · 24×7 Open
                            </p>
                            <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                              {bank.nameEn}
                            </h3>
                            <p className="text-xs font-bold text-slate-700">{bank.nameBn}</p>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                              <span className="truncate">{bank.area}</span>
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-[10px] font-bold text-slate-500">{bloodGroup} Live Stock</p>
                          <p className="text-xs font-extrabold text-[#E53935] mt-0.5">
                            Call to confirm
                          </p>
                          <p className="text-[10px] font-bold text-emerald-700">কল করে জানুন</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`tel:${bank.phone.replace(/\s+/g, '')}`}
                          className="min-h-[42px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Blood Bank</span>
                        </a>
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-3 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#00897B]" />
                          <span>Directions</span>
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: VERIFIED VOLUNTEER DONORS */}
        {tab === 'donors' && (
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-500">
              Verified {bloodGroup} Volunteer Donors in West Bengal ({matchingDonors.length} available)
            </p>
            {matchingDonors.map((donor) => (
              <article
                key={donor.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Medical3DIcon icon={UserCheck} theme="rose" size="sm" showOnlineDot />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 truncate">
                      {donor.name}{' '}
                      <span className="font-mono text-[#E53935]">({donor.bloodGroup})</span>
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {donor.area} · Last donated {donor.lastDonated}
                    </p>
                  </div>
                </div>
                <a
                  href={`tel:${donor.phone.replace(/\s+/g, '')}`}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
              </article>
            ))}
          </div>
        )}

        {/* TAB 3: 24/7 OXYGEN CYLINDERS & 1-TAP AMBULANCE DISPATCH */}
        {tab === 'oxygen_ambulance' && (
          <div className="space-y-4">
            <section className="bg-white rounded-2xl border border-red-200 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Medical3DIcon icon={Ambulance} theme="coral" size="md" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    1-Tap Ambulance Dispatch (জরুরি অ্যাম্বুলেন্স)
                  </h2>
                  <p className="text-xs font-bold text-[#E53935]">
                    24×7 Free Govt. &amp; ICU Cardiac Ambulance Helplines
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { num: '108', label: 'Govt. Emergency Ambulance (সরকারি)' },
                  { num: '102', label: 'Mother & Baby Nischay Yan (প্রসূতি)' },
                  { num: '112', label: 'National Emergency SOS (জাতীয়)' },
                ].map((amb) => (
                  <a
                    key={amb.num}
                    href={`tel:${amb.num}`}
                    className="min-h-[54px] p-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="text-xs font-bold text-slate-900">{amb.label}</span>
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#E53935] text-white font-mono text-sm font-extrabold shrink-0">
                      {amb.num}
                    </span>
                  </a>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                24×7 Medical Oxygen Cylinder &amp; Concentrator Contacts
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {OXYGEN_SUPPLIERS.map((sup) => (
                  <article
                    key={sup.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <Medical3DIcon icon={Wind} theme="sky" size="sm" showOnlineDot />
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900">{sup.nameEn}</h3>
                        <p className="text-xs font-bold text-[#00897B]">{sup.nameBn}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{sup.area}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 bg-[#F5F7F8] rounded-xl p-2.5 border border-[#E2E8F0]">
                      {sup.services}
                    </p>
                    <a
                      href={`tel:${sup.phone.replace(/\s+/g, '')}`}
                      className="w-full min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call 24×7 Oxygen Support ({sup.phone})</span>
                    </a>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
