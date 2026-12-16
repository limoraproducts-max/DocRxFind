import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import {
  SWASTHYA_SATHI_HOSPITALS,
  type DistrictOption,
  type SwasthyaSathiHospital,
} from '../data/doctorsKhojData';

type HospitalFilter = 'all' | 'govt_medical_college' | 'swasthya_sathi_private' | 'free_opd';

interface SwasthyaSathiViewProps {
  selectedDistrict: DistrictOption;
  onBack: () => void;
}

export function SwasthyaSathiView({ selectedDistrict, onBack }: SwasthyaSathiViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HospitalFilter>('all');

  const hospitals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SWASTHYA_SATHI_HOSPITALS.filter((h) => {
      if (filter === 'govt_medical_college' && h.type !== 'govt_medical_college') return false;
      if (filter === 'swasthya_sathi_private' && h.type !== 'swasthya_sathi_private') return false;
      if (filter === 'free_opd' && !h.freeOpd) return false;

      if (!q) return true;
      return (
        h.nameEn.toLowerCase().includes(q) ||
        h.nameBn.includes(q) ||
        h.district.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q) ||
        h.departmentsHighlight.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  const chips: Array<{ id: HospitalFilter; labelEn: string; labelBn: string }> = [
    { id: 'all', labelEn: 'All Hospitals', labelBn: 'সব হাসপাতাল' },
    { id: 'govt_medical_college', labelEn: 'Govt. Medical College', labelBn: 'সরকারি মেডিকেল' },
    { id: 'free_opd', labelEn: 'Free / ₹2 OPD', labelBn: 'বিনামূল্যে OPD' },
    { id: 'swasthya_sathi_private', labelEn: 'Swasthya Sathi Pvt', labelBn: 'স্বাস্থ্যসাথী প্রাইভেট' },
  ];

  const getTypeLabel = (type: SwasthyaSathiHospital['type']) => {
    if (type === 'govt_medical_college') return 'Govt. Medical College · সরকারি মেডিকেল কলেজ';
    if (type === 'govt_district') return 'Govt. District Hospital · জেলা হাসপাতাল';
    return 'Swasthya Sathi Empanelled · স্বাস্থ্যসাথী অনুমোদিত';
  };

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Top Bar */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 space-y-3">
          <div className="flex items-center gap-3">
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
                Swasthya Sathi &amp; Govt. Hospital
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                স্বাস্থ্যসাথী ও সরকারি হাসপাতাল · OPD সময়সূচী ({selectedDistrict.nameEn})
              </p>
            </div>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SSKM, NRS, Medical College, Howrah, Cancer..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar pb-0.5">
            {chips.map((c) => {
              const active = filter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilter(c.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#00695C] shadow-xs'
                      : 'bg-white/14 text-white hover:bg-white/22'
                  }`}
                >
                  {c.labelEn} ({c.labelBn})
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-4">
        {/* Swasthya Sathi Card Helpline Info Card */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-full bg-[#E0F2F1] text-[#00897B] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Swasthya Sathi 24×7 Toll-Free Helpline (স্বাস্থ্যসাথী হেল্পলাইন)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                ₹5 Lakh cashless family cover across West Bengal Govt. &amp; Empanelled Hospitals.
              </p>
            </div>
          </div>
          <a
            href="tel:18003455384"
            className="min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Call 1800-345-5384</span>
          </a>
        </section>

        {/* Hospital Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {hospitals.map((hospital) => {
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lng}`;
            return (
              <article
                key={hospital.id}
                className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="relative w-12 h-12 rounded-full bg-[#FFF3E0] text-[#E65100] flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6" aria-hidden="true" />
                      {hospital.emergency24x7 && (
                        <span
                          title="24/7 Emergency Open"
                          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-bold text-[#00897B]">
                        {getTypeLabel(hospital.type)}
                      </p>
                      <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                        {hospital.nameEn}
                      </h3>
                      <p className="text-xs font-bold text-slate-700">{hospital.nameBn}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <p className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
                      <span>{hospital.address}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#00897B] shrink-0" />
                      <span>
                        <strong className="text-slate-900">OPD:</strong> {hospital.opdSchedule}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Ticket className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{hospital.ticketCounter}</span>
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800 inline-flex items-center gap-1.5 tabular-nums">
                      <BedDouble className="w-4 h-4 text-[#00897B]" />
                      Est. Beds Open: {hospital.availableBeds}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#00695C]">
                      ID: {hospital.swasthyaSathiId}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-900">Key Departments:</strong>{' '}
                    {hospital.departmentsHighlight}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={`tel:${hospital.phone.replace(/\s+/g, '')}`}
                    className="min-h-[44px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Call Helpdesk (কল)</span>
                  </a>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Navigation className="w-4 h-4 text-[#00897B] shrink-0" aria-hidden="true" />
                    <span>Hospital Map (রাস্তা)</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
