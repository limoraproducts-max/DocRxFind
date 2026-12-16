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
} from 'lucide-react';
import {
  SPECIALIST_DOCTORS,
  getDepartmentById,
} from '../data/doctorsKhojData';
import type {
  DoctorLiveQueueState,
  QueueActionType,
} from '../hooks/useLiveQueueSync';
import { Medical3DIcon } from './Medical3DIcon';

interface CompounderQueuePanelViewProps {
  queueMap: Record<string, DoctorLiveQueueState>;
  defaultDoctorId?: string;
  onVerifyPin: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  onDispatchAction: (
    pin: string,
    doctorId: string,
    action: QueueActionType,
    initialToken?: number
  ) => Promise<{ ok: boolean; state?: DoctorLiveQueueState; error?: string }>;
  onOpenMyBookings: () => void;
  onBack: () => void;
}

export function CompounderQueuePanelView({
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
  const [busyAction, setBusyAction] = useState<QueueActionType | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const selectedDoctor =
    SPECIALIST_DOCTORS.find((d) => d.id === selectedDoctorId) ?? SPECIALIST_DOCTORS[0];
  const dept = getDepartmentById(selectedDoctor.departmentId);

  const liveState: DoctorLiveQueueState = queueMap[selectedDoctor.id] ?? {
    doctorId: selectedDoctor.id,
    currentToken: selectedDoctor.currentToken,
    delayMins: 0,
    chamberClosed: false,
    statusMessageEn: 'Chamber running on time',
    statusMessageBn: 'চেম্বার সময়মতো চলছে',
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

  const handleAction = async (action: QueueActionType) => {
    if (!verifiedPin || busyAction) return;
    setBusyAction(action);
    setActionFeedback(null);

    const res = await onDispatchAction(
      verifiedPin,
      selectedDoctor.id,
      action,
      selectedDoctor.currentToken
    );
    setBusyAction(null);

    if (!res.ok) {
      setActionFeedback(res.error || 'Could not update live queue.');
      return;
    }

    if (res.state) {
      setActionFeedback(
        `Synced live to all patients: ${res.state.statusMessageEn} (${res.state.statusMessageBn})`
      );
    }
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
                ডাক্তার ও কম্পাউন্ডার সিরিয়াল কন্ট্রোল প্যানেল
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
          /* PIN-PROTECTED CLINIC ASSISTANT LOGIN */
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
                Updates made here sync in real time to every patient&apos;s Live Queue Tracker.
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
          /* LIVE COMPOUNDER CONTROL DASHBOARD */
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
                      {dept.nameEn} · {selectedDoctor.hospital}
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
                {SPECIALIST_DOCTORS.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.nameBn}) — {doc.hospital}
                  </option>
                ))}
              </select>
            </section>

            {/* Current Live Token Display Board */}
            <section
              className={`rounded-3xl border p-6 text-center space-y-2 shadow-[0_4px_18px_rgba(15,23,42,0.05)] ${
                liveState.chamberClosed
                  ? 'bg-red-50 border-red-200'
                  : liveState.delayMins > 0
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-white border-[#E2E8F0]'
              }`}
            >
              <p className="text-xs font-bold text-slate-500">
                Now Serving Live Token (বর্তমানে চলমান সিরিয়াল)
              </p>
              <p
                className={`text-6xl font-black font-mono tabular-nums tracking-tight leading-none ${
                  liveState.chamberClosed ? 'text-[#E53935]' : 'text-[#00897B]'
                }`}
              >
                {liveState.chamberClosed ? 'CLOSED' : `#${liveState.currentToken}`}
              </p>
              <p className="text-sm font-extrabold text-slate-900 pt-1">
                {liveState.statusMessageBn}
              </p>
              <p className="text-xs font-semibold text-slate-600">{liveState.statusMessageEn}</p>
            </section>

            {actionFeedback && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <p className="text-xs font-extrabold text-emerald-950">{actionFeedback}</p>
              </div>
            )}

            {/* LARGE EASY-TO-TAP COMPOUNDER ACTION BUTTONS */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* 1. Next Patient (+1) */}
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

              {/* 2. Previous (-1) */}
              <button
                type="button"
                disabled={busyAction !== null || liveState.currentToken <= 1}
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

              {/* 3. Doctor Delayed by 30 Mins */}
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

              {/* 4. Chamber Closed Today / Reopen */}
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

            {/* Clear Delay Quick Button when Delay > 0 */}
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
                Every tap broadcasts immediately via live server sync to all patients viewing{' '}
                <strong className="text-slate-900">{selectedDoctor.name}</strong> on Home,
                Department Listings, and My Bookings.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
