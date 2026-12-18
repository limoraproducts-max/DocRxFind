import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Globe,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CareReminderSlot, SearchCarePlan } from '../lib/careReminders';
import type { NotificationPermissionState } from '../lib/medicineAlarm';

interface NotificationSettingsModalProps {
  open: boolean;
  onClose: () => void;
  carePlan: SearchCarePlan;
  notificationPermission: NotificationPermissionState;
  onEnablePermission: () => void;
  onToggleCareEnabled: () => void;
  onTestCareSlot: (slot: CareReminderSlot) => void;
  onClearCareHistory: () => void;
}

export function NotificationSettingsModal({
  open,
  onClose,
  carePlan,
  notificationPermission,
  onEnablePermission,
  onToggleCareEnabled,
  onTestCareSlot,
  onClearCareHistory,
}: NotificationSettingsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="care-notif-settings-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-[#E2E8F0] shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#00897B] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5 text-white" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="care-notif-settings-title"
                className="text-base font-extrabold leading-tight truncate"
              >
                Notification Settings
              </h2>
              <p className="text-xs text-teal-100 truncate">
                স্মার্ট খোঁজ-ভিত্তিক যত্ন ও রিমাইন্ডার সেটিংস
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Notification Settings"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Master ON/OFF Toggle Card */}
          <div className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900">
                Smart Health Care Reminders
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Send 5–6 friendly daily check-ins tailored to your recent health search in your local language.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={carePlan.enabled}
              onClick={onToggleCareEnabled}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                carePlan.enabled
                  ? 'bg-[#00897B] text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {carePlan.enabled ? (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  <span>ON</span>
                </>
              ) : (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  <span>OFF</span>
                </>
              )}
            </button>
          </div>

          {/* Browser / PWA Push Permission Status */}
          <div
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              notificationPermission === 'granted'
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-[#E3F2FD] border-blue-200'
            }`}
          >
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    notificationPermission === 'granted' ? 'text-emerald-700' : 'text-blue-700'
                  }`}
                />
                <span>
                  {notificationPermission === 'granted'
                    ? 'Device & PWA Notifications Active'
                    : notificationPermission === 'denied'
                    ? 'Browser Notifications Blocked in Settings'
                    : 'Enable Health Care Reminders'}
                </span>
              </p>
              <p className="text-[11px] text-slate-600">
                {notificationPermission === 'granted'
                  ? 'Works seamlessly in mobile browsers and installed PWA.'
                  : notificationPermission === 'denied'
                  ? 'Enable notifications in your browser site settings to receive push check-ins.'
                  : 'Allow gentle Bengali, Banglish, Hindi, or English check-ins tailored to your search.'}
              </p>
            </div>
            {notificationPermission !== 'granted' && (
              <button
                type="button"
                onClick={onEnablePermission}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold cursor-pointer shrink-0 whitespace-nowrap"
              >
                Enable Reminders
              </button>
            )}
          </div>

          {/* Last Search Context + Detected Language */}
          {carePlan.lastQuery ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#B2DFDB] bg-[#E0F2F1]/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#00695C]">
                    Last Tracked Search
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    &ldquo;{carePlan.lastQuery}&rdquo;
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#B2DFDB] text-[11px] font-extrabold text-[#00695C]">
                  <Globe className="w-3.5 h-3.5" />
                  <span>{carePlan.languageLabel}</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#00897B]" />
                  <span>Scheduled Daily Follow-Ups ({carePlan.slots.length})</span>
                </p>
                <button
                  type="button"
                  onClick={onClearCareHistory}
                  className="text-[11px] font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="space-y-2">
                {carePlan.slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-mono font-extrabold text-[#00897B] flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{slot.timeLabel}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-sans text-slate-700 truncate">{slot.title}</span>
                      </p>
                      <p className="text-xs font-medium text-slate-800 leading-relaxed">
                        {slot.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTestCareSlot(slot)}
                      title="Preview notification now"
                      className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#E2E8F0] hover:border-[#00897B] text-[#00695C] text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Test</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-5 text-center space-y-1.5">
              <p className="text-sm font-extrabold text-slate-800">
                No Active Search-Based Reminders Yet
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Search for any medicine, symptom, or doctor (e.g. &ldquo;jorer osudh&rdquo;, &ldquo;fever medicine&rdquo;, &ldquo;stomach pain&rdquo;, or &ldquo;cardiologist&rdquo;) — DocRxFind will automatically schedule 6 caring daily check-ins in your exact language.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
