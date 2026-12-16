import { useState } from 'react';
import {
  AlertCircle,
  Ambulance,
  Droplets,
  Navigation,
  Phone,
  ShieldAlert,
  Wind,
  X,
} from 'lucide-react';
import { SWASTHYA_SATHI_HOSPITALS, type DistrictOption } from '../data/doctorsKhojData';
import { OXYGEN_SUPPLIERS, WEST_BENGAL_BLOOD_BANKS } from '../data/superAppData';

type EmergencyTabId = 'all' | 'ambulance' | 'blood' | 'oxygen' | 'hospitals';

interface SosModalProps {
  open: boolean;
  selectedDistrict: DistrictOption;
  onClose: () => void;
}

const EMERGENCY_HELPLINES = [
  {
    number: '108',
    labelEn: 'Free Govt. Ambulance',
    labelBn: 'সরকারি অ্যাম্বুলেন্স (২৪×৭)',
    desc: 'West Bengal 24×7 Emergency Ambulance Dispatch',
  },
  {
    number: '102',
    labelEn: 'Maternity & Infant Ambulance',
    labelBn: 'প্রসূতি ও শিশু অ্যাম্বুলেন্স',
    desc: 'Free Nischay Yan Mother & Child Transport',
  },
  {
    number: '112',
    labelEn: 'National Emergency SOS',
    labelBn: 'জাতীয় জরুরি হেল্পলাইন',
    desc: 'Medical, Police & Fire Immediate Response',
  },
  {
    number: '+91 33 2212 3097',
    labelEn: 'Kolkata Private ICU Ambulance',
    labelBn: 'কলকাতা ICU ও ভেন্টিলেটর অ্যাম্বুলেন্স',
    desc: '24×7 Cardiac & Oxygen-Equipped Ambulance',
  },
];

export function SosModal({ open, selectedDistrict, onClose }: SosModalProps) {
  const [activeTab, setActiveTab] = useState<EmergencyTabId>('all');

  if (!open) return null;

  const emergencyHospitals = SWASTHYA_SATHI_HOSPITALS.filter((h) => h.emergency24x7).slice(0, 4);

  const tabs: Array<{ id: EmergencyTabId; labelEn: string; labelBn: string }> = [
    { id: 'all', labelEn: 'All', labelBn: 'সব' },
    { id: 'ambulance', labelEn: 'Ambulance', labelBn: 'অ্যাম্বুলেন্স' },
    { id: 'blood', labelEn: 'Blood Bank', labelBn: 'ব্লাড ব্যাংক' },
    { id: 'oxygen', labelEn: 'Oxygen', labelBn: 'অক্সিজেন' },
    { id: 'hospitals', labelEn: '24×7 ER', labelBn: 'হাসপাতাল' },
  ];

  const showAmbulance = activeTab === 'all' || activeTab === 'ambulance';
  const showBlood = activeTab === 'all' || activeTab === 'blood';
  const showOxygen = activeTab === 'all' || activeTab === 'oxygen';
  const showHospitals = activeTab === 'all' || activeTab === 'hospitals';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Emergency SOS Directory"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg bg-white rounded-3xl border border-red-200 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
        {/* Vibrant Red (#E53935) Strictly for Emergency SOS */}
        <div className="bg-[#E53935] text-white px-4 sm:px-5 pt-4 pb-3 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-full bg-white/18 flex items-center justify-center shrink-0">
                <AlertCircle className="w-6 h-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                  EMERGENCY DIRECTORY | জরুরি সেবা
                </h2>
                <p className="text-xs font-semibold text-red-100 truncate">
                  1-Tap Ambulance, Blood Bank &amp; Oxygen ({selectedDistrict.nameEn})
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Emergency Directory"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto dk-no-scrollbar pb-0.5">
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-white text-[#C62828] shadow-xs'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {tab.labelEn} ({tab.labelBn})
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {/* 1. Local & Govt Ambulance Helplines */}
          {showAmbulance && (
            <section className="space-y-2.5">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Ambulance className="w-4 h-4 text-[#E53935]" aria-hidden="true" />
                <span>Ambulance Helplines (অ্যাম্বুলেন্স — ১ ট্যাপে কল করুন)</span>
              </p>
              <div className="space-y-2">
                {EMERGENCY_HELPLINES.map((line) => (
                  <a
                    key={line.number}
                    href={`tel:${line.number.replace(/\s+/g, '')}`}
                    className="w-full min-h-[60px] p-3.5 rounded-2xl bg-red-50 hover:bg-red-100 border border-red-200 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900">
                        {line.labelEn} · {line.labelBn}
                      </p>
                      <p className="text-xs text-slate-600 truncate">{line.desc}</p>
                    </div>
                    <span className="min-h-[40px] px-3.5 rounded-xl bg-[#E53935] text-white text-xs sm:text-sm font-extrabold font-mono inline-flex items-center gap-1.5 shrink-0">
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      <span>Call Now</span>
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* 2. Local Blood Banks with 1-Tap Call Now */}
          {showBlood && (
            <section className="space-y-2.5">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#E53935]" aria-hidden="true" />
                <span>24×7 Blood Banks (ব্লাড ব্যাংক জরুরি যোগাযোগ)</span>
              </p>
              <div className="space-y-2">
                {WEST_BENGAL_BLOOD_BANKS.map((bank) => (
                  <div
                    key={bank.id}
                    className="rounded-2xl bg-red-50/55 border border-red-200/80 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900">{bank.nameEn}</p>
                      <p className="text-[11px] font-bold text-[#00897B]">{bank.nameBn}</p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {bank.area} · {bank.type}
                      </p>
                    </div>
                    <a
                      href={`tel:${bank.phone.replace(/\s+/g, '')}`}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Call Now</span>
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. 24×7 Oxygen Cylinder Suppliers */}
          {showOxygen && (
            <section className="space-y-2.5">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-[#00897B]" aria-hidden="true" />
                <span>24×7 Oxygen Cylinder &amp; Concentrators (অক্সিজেন সিলিন্ডার)</span>
              </p>
              <div className="space-y-2">
                {OXYGEN_SUPPLIERS.map((ox) => (
                  <div
                    key={ox.id}
                    className="rounded-2xl bg-[#E3F2FD]/65 border border-sky-200 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900">{ox.nameEn}</p>
                      <p className="text-[11px] font-bold text-[#00695C]">{ox.nameBn}</p>
                      <p className="text-[11px] text-slate-600">{ox.services}</p>
                      <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{ox.area}</p>
                    </div>
                    <a
                      href={`tel:${ox.phone.replace(/\s+/g, '')}`}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Call Now</span>
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 4. Nearest 24x7 Emergency Hospitals with Direct Navigation */}
          {showHospitals && (
            <section className="space-y-2.5">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#E53935]" aria-hidden="true" />
                <span>Nearest 24×7 Emergency Hospitals (জরুরি হাসপাতাল ও রাস্তা)</span>
              </p>
              <div className="space-y-2.5">
                {emergencyHospitals.map((hosp) => {
                  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${hosp.lat},${hosp.lng}`;
                  return (
                    <div
                      key={hosp.id}
                      className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-3.5 space-y-2.5"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{hosp.nameEn}</p>
                        <p className="text-xs font-bold text-[#00897B]">{hosp.nameBn}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{hosp.address}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`tel:${hosp.phone.replace(/\s+/g, '')}`}
                          className="min-h-[42px] px-3 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          <span>Call Now</span>
                        </a>
                        <a
                          href={navUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[42px] px-3 rounded-xl bg-white hover:bg-slate-100 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                          <span>Navigate Now</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
