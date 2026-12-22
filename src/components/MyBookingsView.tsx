import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Navigation,
  Phone,
  Stethoscope,
  Ticket,
  Trash2,
} from 'lucide-react';
import type { TokenBooking } from '../data/doctorsKhojData';
import type { DoctorLiveQueueState } from '../hooks/useLiveQueueSync';

interface MyBookingsViewProps {
  bookings: TokenBooking[];
  queueMap: Record<string, DoctorLiveQueueState>;
  onOpenCompounderPanel: () => void;
  onCancelBooking: (bookingId: string) => void;
  onBrowseDepartments: () => void;
  onBack: () => void;
}

export function MyBookingsView({
  bookings,
  queueMap,
  onOpenCompounderPanel,
  onCancelBooking,
  onBrowseDepartments,
  onBack,
}: MyBookingsViewProps) {
  const activeBookings = bookings.filter((b) => b.status === 'active');
  const pastBookings = bookings.filter((b) => b.status !== 'active');

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Header */}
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
                My Bookings | আমার সিরিয়াল
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                Real-Time Clinic Queue Tracker · রিয়েল-টাইম কিউ স্ট্যাটাস
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCompounderPanel}
            className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Compounder Panel</span>
          </button>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-5">
        {activeBookings.length === 0 ? (
          <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#E0F2F1] text-[#00897B] flex items-center justify-center">
              <Ticket className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-slate-900">
                No Active Tokens Yet (কোনো অ্যাক্টিভ সিরিয়াল নেই)
              </h2>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Pick any of our 16 medical departments to book a live chamber token and track
                real-time updates from the clinic compounder.
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseDepartments}
              className="min-h-[46px] px-5 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Find a Doctor (ডাক্তার খুঁজুন)</span>
            </button>
          </section>
        ) : (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-500">
                Active Live Tokens ({activeBookings.length}) · চলমান সিরিয়াল
              </p>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#00695C]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Synced</span>
              </span>
            </div>

            {activeBookings.map((booking) => {
              const liveState = queueMap[booking.doctorId];
              const liveCurrentToken = liveState?.currentToken ?? 0;
              const liveBookedToday = liveState?.bookedTodayCount ?? 0;
              const delayMins = liveState?.delayMins ?? 0;
              const isClosed = liveState?.chamberClosed ?? false;
              const ahead = Math.max(0, booking.yourToken - liveCurrentToken);
              const estWaitMins = ahead * booking.avgMinsPerPatient + delayMins;
              const isYourTurn = !isClosed && liveCurrentToken > 0 && ahead === 0;
              const progressPct = Math.min(
                100,
                liveCurrentToken > 0
                  ? Math.round((liveCurrentToken / Math.max(1, booking.yourToken)) * 100)
                  : 0
              );
              const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${booking.lat},${booking.lng}`;

              return (
                <article
                  key={booking.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 space-y-4"
                >
                  {/* Doctor & Token Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-bold text-[#00897B]">
                        {booking.departmentEn} | {booking.departmentBn}
                      </p>
                      <h2 className="text-base font-extrabold text-slate-900 leading-snug">
                        {booking.doctorName}
                      </h2>
                      <p className="text-xs font-bold text-slate-700">{booking.doctorNameBn}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 pt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                        <span className="truncate">
                          {booking.hospital}, {booking.area}
                        </span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-bold text-slate-500">Your Token</p>
                      <p className="text-2xl font-extrabold text-[#00897B] font-mono tabular-nums leading-none">
                        #{booking.yourToken}
                      </p>
                      <p className="text-[11px] font-bold text-slate-600 font-mono tabular-nums mt-1">
                        Fee ₹{booking.fee}
                      </p>
                    </div>
                  </div>

                  {/* Live Queue Status Box (Synced from Compounder Panel) */}
                  <div className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-3.5 space-y-3">
                    {isClosed ? (
                      <div className="rounded-xl bg-[#E53935] text-white px-3.5 py-3 flex items-start gap-2.5">
                        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="text-xs font-extrabold">
                            Chamber Closed Today (আজ চেম্বার বন্ধ আছে)
                          </p>
                          <p className="text-[11px] text-red-100">
                            Updated live by clinic assistant. Please call the clinic to reschedule.
                          </p>
                        </div>
                      </div>
                    ) : isYourTurn ? (
                      <div className="rounded-xl bg-emerald-600 text-white px-3.5 py-2.5 flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <p className="text-xs font-extrabold">
                          It&apos;s Your Turn Now! Please proceed to the doctor&apos;s chamber
                          (এখন আপনার সিরিয়াল চলছে)।
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 text-center bg-white rounded-xl border border-[#E2E8F0] p-2.5">
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500">
                            Now Serving (চলছে)
                          </p>
                          <p className="text-xl font-extrabold text-[#00897B] font-mono tabular-nums">
                            #{liveCurrentToken}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500">
                            Patients Ahead
                          </p>
                          <p className="text-xl font-extrabold text-slate-900 font-mono tabular-nums">
                            {ahead}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500">Est. Wait</p>
                          <p className="text-xl font-extrabold text-amber-700 font-mono tabular-nums">
                            {estWaitMins}m
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Real-Time Delay Alert Banner */}
                    {!isClosed && delayMins > 0 && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2 text-xs font-bold text-amber-900">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          Doctor delayed by {delayMins} mins (ডাক্তার {delayMins} মিনিট দেরিতে
                          আসবেন)
                        </span>
                      </div>
                    )}

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5 text-[#00897B]" />
                          <span>
                            Patient: {booking.patientName} · {booking.bookedAt} ·{' '}
                            <strong className="text-[#00695C]">{liveBookedToday} booked today</strong>
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[#00695C]">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            isClosed ? 'bg-[#E53935]' : 'bg-[#00897B]'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onOpenCompounderPanel}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white hover:bg-[#E0F2F1] border border-[#80CBC4] text-[#00695C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Open Clinic Compounder Panel (কম্পাউন্ডার সিরিয়াল আপডেট)</span>
                    </button>
                  </div>

                  {/* Quick Actions: Clinic Map, Call Clinic, Cancel */}
                  <div className="grid grid-cols-3 gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] px-2 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                      <span>Clinic Map</span>
                    </a>
                    <a
                      href={`tel:${booking.phone.replace(/\s+/g, '')}`}
                      className="min-h-[42px] px-2 rounded-xl bg-[#F5F7F8] hover:bg-slate-200/70 border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                      <span>Call</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onCancelBooking(booking.id)}
                      className="min-h-[42px] px-2 rounded-xl bg-white hover:bg-red-50 border border-[#E2E8F0] hover:border-red-200 text-slate-600 hover:text-[#E53935] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Cancelled / Completed History */}
        {pastBookings.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-sm font-extrabold text-slate-700">
              Booking History (আগের বুকিং)
            </h2>
            <div className="space-y-2">
              {pastBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="bg-white rounded-xl border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-2 opacity-80"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {bk.doctorName} ({bk.departmentEn})
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {bk.hospital} · Token #{bk.yourToken}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    {bk.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
