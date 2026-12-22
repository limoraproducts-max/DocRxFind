import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  LogOut,
  Power,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  SPECIALIST_DOCTORS,
  getDepartmentById,
  type DistrictOption,
} from '../data/doctorsKhojData';
import type {
  DoctorLiveQueueState,
  QueueActionType,
} from '../hooks/useLiveQueueSync';
import {
  formatRelativeTime,
  formatTodayDisplayDate,
  getTodayDateKey,
  slugifyLocationKey,
} from '../lib/liveDate';
import { Medical3DIcon } from './Medical3DIcon';

interface CompounderQueuePanelViewProps {
  selectedDistrict: DistrictOption;
  queueMap: Record<string, DoctorLiveQueueState>;
  defaultDoctorId?: string;
  onVerifyPin: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  onDispatchAction: (
    pin: string,
    doctorId: string,
    action: QueueActionType,
    meta?: {
      departmentId?: string;
      locationKey?: string;
      locationLabel?: string;
      count?: number;
    }
  ) => Promise<{ ok: boolean; state?: DoctorLiveQueueState; error?: string }>;
  onOpenMyBookings: () => void;
  onBack: () => void;
}

export function CompounderQueuePanelView({
  selectedDistrict,
  queueMap,
  defaultDoctorId,
  onVerifyPin,
  onDispatchAction,
  onOpenMyBookings,
  onBack,
}: CompounderQueuePanelViewProps) {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    defaultDoctorId || SPECIALIST_DOCTORS[0].id
  );
  const [exactCountInput, setExactCountInput] = useState('');
  const [busyAction, setBusyAction] = useState<QueueActionType | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const selectedDoctor =
    SPECIALIST_DOCTORS.find((d) => d.id === selectedDoctorId) ?? SPECIALIST_DOCTORS[0];
  const dept = getDepartmentById(selectedDoctor.departmentId);
  const todayKey = getTodayDateKey();
  const todayLabel = formatTodayDisplayDate();

  const rawLive = queueMap[selectedDoctor.id];
  const liveState: DoctorLiveQueueState =
    rawLive && rawLive.dateKey === todayKey
      ? rawLive
      : {
          dateKey: todayKey,
          doctorId: selectedDoctor.id,
          departmentId: selectedDoctor.departmentId,
          locationKey: slugifyLocationKey(selectedDistrict.nameEn || selectedDoctor.district),
          locationLabel: selectedDistrict.nameEn || selectedDoctor.area,
          bookedTodayCount: 0,
          currentToken: 0,
          delayMins: 0,
          chamberClosed: false,
          statusMessageEn: 'Ready for live bookings today',
          statusMessageBn: 'আজকের লাইভ সিরিয়াল বুকিং চালু আছে',
          updatedAt: '',
        };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const clean = pinInput.trim();
    if (!clean) {
      setPinError('Please enter your 4-digit Clinic PIN (৪ সংখ্যার পিন দিন)।');
      return;
    }
    setVerifying(true);
    const result = await onVerifyPin(clean);
    setVerifying(false);
    if (!result.ok) {
      setPinError(result.error || 'Invalid Clinic PIN.');
      return;
    }
    setVerifiedPin(clean);
    setPinInput('');
  };

  const handleAction = async (action: QueueActionType, count?: number) => {
    if (!verifiedPin || busyAction) return;
    setBusyAction(action);
    setActionFeedback(null);

    const res = await onDispatchAction(verifiedPin, selectedDoctor.id, action, {
      departmentId: selectedDoctor.departmentId,
      locationKey: slugifyLocationKey(selectedDistrict.nameEn || selectedDoctor.district),
      locationLabel: selectedDistrict.nameEn || selectedDoctor.area,
      count,
    });
    setBusyAction(null);

    if (!res.ok) {
      setActionFeedback(res.error || 'Could not update live queue.');
      return;
    }

    if (res.state) {
      setActionFeedback(
        `Synced live to all patients: ${res.state.statusMessageEn} (${res.state.statusMessageBn})`
      );
      if (action === 'set_booked_count') {
        setExactCountInput('');
      }
    }
  };

  const handleSetExactBooked = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(exactCountInput.trim(), 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100000) {
      setActionFeedback('Enter a valid patient count between 0 and 100000.');
      return;
    }
    void handleAction('set_booked_count', parsed);
  };

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Top Bar */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 flex items-center justify-between gap-2">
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
                Doctor &amp; Compounder Queue Panel
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                লাইভ রোগী ও সিরিয়াল কন্ট্রোল · {todayLabel}
              </p>
            </div>
          </div>

          {verifiedPin && (
            <button
              type="button"
              onClick={() => {
                setVerifiedPin(null);
                setActionFeedback(null);
              }}
              className="min-h-[36px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          )}
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-5 space-y-5">
        {!verifiedPin ? (
          <section className="max-w-md mx-auto bg-white rounded-3xl border border-[#E2E8F0] shadow-[0_4px_20px_rgba(15,23,42,0.06)] p-6 space-y-5">
            <div className="flex flex-col items-center text-center space-y-2">
              <Medical3DIcon icon={Lock} theme="teal" size="lg" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Clinic Assistant PIN Login
              </h2>
              <p className="text-xs font-semibold text-[#00897B]">
                কম্পাউন্ডার / রিসেপশন পিন দিয়ে লগইন করুন
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Update today&apos;s exact patient booking count (e.g. 500 walk-in/phone names) and
                live chamber token for every patient in real time.
              </p>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-700">
                  4-Digit Clinic PIN (ক্লিনিক পিন)
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter PIN (e.g. 1234)"
                  className="w-full min-h-[52px] px-4 rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] focus:bg-white text-center text-xl font-mono font-extrabold tracking-[0.35em] text-slate-900"
                />
              </label>

              {pinError && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
                  <p className="text-xs font-bold text-red-900">{pinError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-60 text-white text-sm font-extrabold transition-colors cursor-pointer"
              >
                {verifying ? 'Verifying PIN...' : 'Unlock Queue Controls (প্যানেল খুলুন)'}
              </button>
            </form>

            <div className="rounded-2xl bg-[#E3F2FD]/70 border border-blue-200 p-3.5 text-center space-y-1">
              <p className="text-xs font-extrabold text-blue-950">
                Demo Clinic PIN: <span className="font-mono text-sm">1234</span>
              </p>
              <p className="text-[11px] text-blue-900">
                Set custom PIN via <span className="font-mono">COMPOUNDER_PIN</span> environment
                variable in production.
              </p>
            </div>
          </section>
        ) : (
          <>
            {/* Select Chamber / Doctor */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Medical3DIcon icon={Stethoscope} theme="teal" size="sm" />
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      Select Active Chamber (ডাক্তার বাছুন)
                    </p>
                    <p className="text-[11px] font-semibold text-[#00897B]">
                      {dept.nameEn} · {selectedDoctor.hospital} · Location: {selectedDistrict.nameEn}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenMyBookings}
                  className="min-h-[36px] px-3 rounded-xl bg-[#E3F2FD] text-blue-900 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  Patient View →
                </button>
              </div>

              <select
                aria-label="Select Doctor Chamber"
                value={selectedDoctorId}
                onChange={(e) => {
                  setSelectedDoctorId(e.target.value);
                  setActionFeedback(null);
                }}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-sm font-bold text-slate-900"
              >
                {SPECIALIST_DOCTORS.map((doc) => {
                  const st = queueMap[doc.id];
                  const cnt = st && st.dateKey === todayKey ? st.bookedTodayCount : 0;
                  return (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({cnt} booked today) — {doc.hospital}
                    </option>
                  );
                })}
              </select>
            </section>

            {/* Current Live Token & Total Booked Today Display Board */}
            <section
              className={`rounded-3xl border p-5 space-y-3 shadow-[0_4px_18px_rgba(15,23,42,0.05)] ${
                liveState.chamberClosed
                  ? 'bg-red-50 border-red-200'
                  : liveState.delayMins > 0
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-white border-[#E2E8F0]'
              }`}
            >
              <div className="grid grid-cols-2 gap-3 text-center divide-x divide-slate-200">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-500">
                    Now Serving (চলমান)
                  </p>
                  <p
                    className={`text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight leading-none ${
                      liveState.chamberClosed ? 'text-[#E53935]' : 'text-[#00897B]'
                    }`}
                  >
                    {liveState.chamberClosed ? 'OFF' : `#${liveState.currentToken}`}
                  </p>
                </div>
                <div className="space-y-1 pl-3">
                  <p className="text-[11px] font-bold text-slate-500">
                    Booked Today (আজ মোট)
                  </p>
                  <p className="text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight leading-none text-slate-900">
                    {liveState.bookedTodayCount}
                  </p>
                </div>
              </div>

              <div className="text-center pt-1">
                <p className="text-sm font-extrabold text-slate-900">
                  {liveState.statusMessageBn}
                </p>
                <p className="text-xs font-semibold text-slate-600">
                  {liveState.statusMessageEn}
                  {liveState.updatedAt ? ` · Updated ${formatRelativeTime(liveState.updatedAt)}` : ''}
                </p>
              </div>
            </section>

            {/* TODAY'S LIVE PATIENT REGISTRATION COUNT (Walk-in / Phone Booking Sync) */}
            <section className="bg-white rounded-2xl border border-[#B2DFDB] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#00897B]" />
                <div>
                  <h2 className="text-xs font-extrabold text-slate-900">
                    Update Today&apos;s Total Patient Registrations (আজ মোট নাম লেখানো)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    If 500 patients registered offline/phone today, set 500 here so every user sees it live.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAction('add_walkin', 1)}
                  className="min-h-[42px] px-3 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  +1 Walk-in Patient
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleAction('add_walkin', 10)}
                  className="min-h-[42px] px-3 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  +10 Walk-in Patients
                </button>
              </div>

              <form onSubmit={handleSetExactBooked} className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={exactCountInput}
                  onChange={(e) => setExactCountInput(e.target.value)}
                  placeholder="Exact total today (e.g. 500)"
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-sm font-mono font-bold text-slate-900"
                />
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  Set Live Total
                </button>
              </form>
            </section>

            {actionFeedback && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <p className="text-xs font-extrabold text-emerald-950">{actionFeedback}</p>
              </div>
            )}

            {/* LARGE EASY-TO-TAP COMPOUNDER ACTION BUTTONS */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleAction('next')}
                className="min-h-[82px] px-5 py-4 rounded-2xl bg-[#00897B] hover:bg-[#00695C] active:scale-[0.98] disabled:opacity-60 text-white shadow-[0_6px_18px_rgba(0,137,123,0.3)] flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              >
                <div>
                  <p className="text-lg font-extrabold leading-tight">Next Patient (+1)</p>
                  <p className="text-xs font-bold text-teal-100 mt-0.5">
                    পরের রোগীকে ডাকুন (+১ সিরিয়াল)
                  </p>
                </div>
                <ChevronRight className="w-8 h-8 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={busyAction !== null || liveState.currentToken <= 0}
                onClick={() => handleAction('prev')}
                className="min-h-[82px] px-5 py-4 rounded-2xl bg-[#E3F2FD] hover:bg-blue-100 active:scale-[0.98] disabled:opacity-50 border border-blue-200 text-slate-900 flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              >
                <ChevronLeft className="w-8 h-8 text-blue-700 shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <p className="text-lg font-extrabold leading-tight">Previous (-1)</p>
                  <p className="text-xs font-bold text-blue-800 mt-0.5">
                    আগের সিরিয়ালে ফিরে যান (-১)
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleAction('delay30')}
                className="min-h-[82px] px-5 py-4 rounded-2xl bg-amber-50 hover:bg-amber-100 active:scale-[0.98] disabled:opacity-60 border border-amber-300 text-amber-950 flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              >
                <div>
                  <p className="text-base font-extrabold leading-tight">
                    Doctor Delayed by 30 Mins
                  </p>
                  <p className="text-xs font-bold text-amber-800 mt-0.5">
                    ডাক্তার ৩০ মিনিট দেরিতে আসছেন{' '}
                    {liveState.delayMins > 0 ? `(Total +${liveState.delayMins}m)` : ''}
                  </p>
                </div>
                <Clock className="w-7 h-7 text-amber-700 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleAction('toggle_closed')}
                className={`min-h-[82px] px-5 py-4 rounded-2xl active:scale-[0.98] disabled:opacity-60 flex items-center justify-between gap-3 transition-all cursor-pointer text-left ${
                  liveState.chamberClosed
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#E53935] hover:bg-[#C62828] text-white shadow-[0_6px_18px_rgba(229,57,53,0.3)]'
                }`}
              >
                <div>
                  <p className="text-base font-extrabold leading-tight">
                    {liveState.chamberClosed ? 'Reopen Chamber Now' : 'Chamber Closed Today'}
                  </p>
                  <p className="text-xs font-bold text-white/90 mt-0.5">
                    {liveState.chamberClosed
                      ? 'চেম্বার পুনরায় চালু করুন'
                      : 'আজ চেম্বার বন্ধ ঘোষণা করুন'}
                  </p>
                </div>
                <Power className="w-7 h-7 shrink-0" aria-hidden="true" />
              </button>
            </section>

            {liveState.delayMins > 0 && !liveState.chamberClosed && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleAction('clear_delay')}
                className="w-full min-h-[46px] px-4 rounded-xl bg-white hover:bg-[#E0F2F1] border border-[#00897B] text-[#00695C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reset Delay — Mark Running On Time (দেরি বাতিল করুন)</span>
              </button>
            )}

            <div className="rounded-2xl bg-white border border-[#E2E8F0] p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 leading-relaxed">
                Every update resets automatically each midnight (IST) and broadcasts live to all
                patients viewing <strong className="text-slate-900">{selectedDoctor.name}</strong>{' '}
                across Home, Department Listings, and My Bookings.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
