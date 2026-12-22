import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Mic,
  MicOff,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  MEDICAL_DEPARTMENTS,
  SPECIALIST_DOCTORS,
  type DepartmentSlug,
} from '../data/doctorsKhojData';
import { useBengaliVoiceSearch } from '../hooks/useBengaliVoiceSearch';
import { matchDepartmentsByQuery } from '../lib/bengaliSearchMatcher';
import { DepartmentIcon } from './DepartmentIcon';

interface AllDepartmentsViewProps {
  liveByDepartment?: Record<string, number>;
  onBack: () => void;
  onSelectDepartment: (deptId: DepartmentSlug) => void;
  onOpenSwasthyaSathi: () => void;
}

export function AllDepartmentsView({
  liveByDepartment = {},
  onBack,
  onSelectDepartment,
  onOpenSwasthyaSathi,
}: AllDepartmentsViewProps) {
  const [query, setQuery] = useState('');

  const { isListening, voiceError, clearVoiceError, toggleVoiceSearch } =
    useBengaliVoiceSearch((spoken) => {
      setQuery(spoken);
    });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MEDICAL_DEPARTMENTS;
    const spokenDeptIds = matchDepartmentsByQuery(q);
    return MEDICAL_DEPARTMENTS.filter(
      (d) =>
        spokenDeptIds.includes(d.id) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.nameBn.includes(q) ||
        d.symptomsEn.toLowerCase().includes(q) ||
        d.symptomsBn.includes(q)
    );
  }, [query]);

  return (
    <div className="pb-6">
      {/* Teal Green Top Bar */}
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
                Live Doctor &amp; OPD Finder
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                ডাক্তার ও হাসপাতাল · 16 Specialties + Swasthya Sathi OPD
              </p>
            </div>
          </div>

          {/* Unified Mode Switcher: Private Chambers vs Govt. Hospital & Swasthya Sathi */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="min-h-[40px] px-3 rounded-xl bg-white text-[#00695C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs">
              <Stethoscope className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">16+ Specialties (চেম্বার)</span>
            </div>
            <button
              type="button"
              onClick={onOpenSwasthyaSathi}
              className="min-h-[40px] px-3 rounded-xl bg-white/14 hover:bg-white/22 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Govt. OPD &amp; Swasthya Sathi</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (voiceError) clearVoiceError();
                }}
                placeholder={
                  isListening
                    ? 'শুনছি... বলুন যেমন: "শিশু বিশেষজ্ঞ", "চোখের ডাক্তার"...'
                    : 'বলুন বা লিখুন: শিশু বিশেষজ্ঞ, চোখের ডাক্তার, Heart...'
                }
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear filter"
                  className="min-h-[34px] min-w-[34px] absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleVoiceSearch}
              aria-label="Bengali Voice Search"
              className={`min-h-[44px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-[#E53935] text-white animate-pulse'
                  : 'bg-[#E3F2FD] text-[#00695C] hover:bg-white'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{isListening ? 'শুনছি' : 'ভয়েস'}</span>
            </button>
          </div>

          {voiceError && (
            <p className="text-[11px] font-semibold bg-amber-50 text-amber-950 rounded-xl px-3 py-1.5">
              {voiceError}
            </p>
          )}
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4">
        <p className="text-xs font-bold text-slate-500 mb-3 tabular-nums">
          Showing {filtered.length} of 16 specialist departments (বিভাগ বাছাই করুন)
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((dept) => {
            const bookedToday = liveByDepartment[dept.id] ?? 0;
            const docCount = SPECIALIST_DOCTORS.filter((d) => d.departmentId === dept.id).length;
            return (
            <button
              key={dept.id}
              type="button"
              onClick={() => onSelectDepartment(dept.id)}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:border-[#00897B] p-4 text-left flex items-center gap-3.5 transition-all active:scale-[0.98] cursor-pointer"
            >
              <DepartmentIcon department={dept} size="md" />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-slate-900 truncate">
                    {dept.nameEn}
                  </h2>
                  <span className="text-[11px] font-bold text-emerald-700 font-mono tabular-nums shrink-0">
                    {bookedToday > 0 ? `${bookedToday} today` : `${docCount} drs`}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#00897B] truncate">{dept.nameBn}</p>
                <p className="text-xs text-slate-500 truncate">{dept.symptomsEn}</p>
                <p className="text-[11px] text-slate-400 truncate">{dept.symptomsBn}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
