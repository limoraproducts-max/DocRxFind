import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Gift,
  Globe,
  Layers,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserPlus,
  Zap,
} from 'lucide-react';
import {
  TASK_CATEGORIES,
  TaskCategory,
  TaskIconKey,
  buildTrackingUrl,
  formatInr,
} from '../../config/cpaConfig';
import type { CpaTask } from '../../services/cpaService';

interface CpaTasksTabProps {
  uid: string;
  tasks: CpaTask[];
  onSwitchToOfferwalls: () => void;
  onShowToast: (msg: string) => void;
}

const ICON_MAP: Record<TaskIconKey, { icon: typeof Smartphone; bg: string; fg: string }> = {
  smartphone: { icon: Smartphone, bg: 'bg-blue-50', fg: 'text-blue-700' },
  play: { icon: Play, bg: 'bg-rose-50', fg: 'text-rose-600' },
  clipboard: { icon: ClipboardList, bg: 'bg-indigo-50', fg: 'text-indigo-700' },
  userplus: { icon: UserPlus, bg: 'bg-emerald-50', fg: 'text-emerald-700' },
  gift: { icon: Gift, bg: 'bg-amber-50', fg: 'text-amber-600' },
  zap: { icon: Zap, bg: 'bg-cyan-50', fg: 'text-cyan-700' },
  globe: { icon: Globe, bg: 'bg-slate-100', fg: 'text-slate-700' },
  star: { icon: Star, bg: 'bg-yellow-50', fg: 'text-yellow-600' },
};

const CATEGORY_LABELS: Record<TaskCategory, string> = {
  app_installs: 'App Install',
  videos: 'Video Task',
  surveys: 'Survey',
  signups: 'Signup',
};

export function CpaTasksTab({
  uid,
  tasks,
  onSwitchToOfferwalls,
  onShowToast,
}: CpaTasksTabProps) {
  const [selectedCat, setSelectedCat] = useState<'all' | TaskCategory>('all');
  const [startedIds, setStartedIds] = useState<string[]>([]);

  const activeTasks = useMemo(() => tasks.filter((t) => t.active), [tasks]);

  const filteredTasks = useMemo(() => {
    if (selectedCat === 'all') return activeTasks;
    return activeTasks.filter((t) => t.category === selectedCat);
  }, [activeTasks, selectedCat]);

  const highestReward = useMemo(() => {
    if (activeTasks.length === 0) return 0;
    return Math.max(...activeTasks.map((t) => t.userRewardInr));
  }, [activeTasks]);

  const handleStartTask = (task: CpaTask) => {
    const trackingUrl = buildTrackingUrl(task.trackingUrlTemplate, uid);
    setStartedIds((prev) => (prev.includes(task.id) ? prev : [...prev, task.id]));

    if (!trackingUrl) {
      onShowToast(
        `Tracking link not attached yet for "${task.title}". Admin can add it in /admin → Offerwalls & Tasks.`
      );
      return;
    }

    // Open tracking link with user's unique UID via safe anchor click
    const a = document.createElement('a');
    a.href = trackingUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    onShowToast(
      `Task opened with your tracking ID. ${formatInr(task.userRewardInr)} credits automatically after verification.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact High-Converting Offerwall CTA Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0F2A56] via-[#16386F] to-[#059669] text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-300 uppercase tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Automated Postback Verification</span>
          </div>
          <h2 className="text-lg font-black leading-tight">
            {highestReward > 0
              ? `Earn up to ${formatInr(highestReward)} per verified task`
              : 'Verified CPA Tasks & Instant Offers'}
          </h2>
          <p className="text-xs text-blue-100/95 max-w-md leading-relaxed">
            Every task tracks automatically via your account ID. Exact INR rewards credit directly to your wallet—no coins, no spin games, no guesswork.
          </p>
        </div>

        <button
          type="button"
          onClick={onSwitchToOfferwalls}
          className="min-h-[44px] px-4 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-[#0F2A56] text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-transform active:scale-95"
        >
          <Layers className="w-4 h-4" />
          <span>Open Live Offerwalls</span>
        </button>
      </section>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TASK_CATEGORIES.map((cat) => {
          const active = selectedCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold border whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                active
                  ? 'bg-[#0F2A56] border-[#0F2A56] text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-[#0F2A56]/40'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Task Cards Grid */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-2.5">
          <Sparkles className="w-8 h-8 text-emerald-600 mx-auto" />
          <h3 className="text-sm font-extrabold text-[#0F2A56]">
            No active tasks in this category yet
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Try switching to another category or open the Live Offerwalls tab for automated offers from CPALead, TimeWall, AdGate Media, and AyetStudios.
          </p>
          <button
            type="button"
            onClick={onSwitchToOfferwalls}
            className="min-h-[40px] px-4 rounded-xl bg-[#0F2A56] text-white text-xs font-bold cursor-pointer"
          >
            Browse Offerwalls
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredTasks.map((task) => {
            const meta = ICON_MAP[task.iconKey] ?? ICON_MAP.smartphone;
            const Icon = meta.icon;
            const started = startedIds.includes(task.id);

            return (
              <article
                key={task.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 shadow-xs p-4 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="space-y-3">
                  {/* Top Row: Icon + Title + Exact User Reward (40% share ONLY) */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl ${meta.bg} ${meta.fg} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">
                            {CATEGORY_LABELS[task.category]}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[10px] font-bold text-[#0F2A56]">
                            {task.network}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#0F2A56] leading-snug mt-0.5">
                          {task.title}
                        </h3>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono font-black text-sm tabular-nums whitespace-nowrap">
                        Earn {formatInr(task.userRewardInr)}
                      </div>
                    </div>
                  </div>

                  {/* Clear 2-Step Instructions */}
                  <ol className="space-y-1.5 rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <li className="flex items-start gap-2 text-xs text-slate-700">
                      <span className="w-4 h-4 rounded-full bg-[#0F2A56] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span className="leading-snug">{task.stepOne}</span>
                    </li>
                    <li className="flex items-start gap-2 text-xs text-slate-700">
                      <span className="w-4 h-4 rounded-full bg-[#059669] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span className="leading-snug">{task.stepTwo}</span>
                    </li>
                  </ol>
                </div>

                {/* Footer Row */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{task.estimatedTime}</span>
                    {started && (
                      <span className="ml-2 inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Started
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartTask(task)}
                    className="min-h-[40px] px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                  >
                    <span>{started ? 'Open Again' : 'Start Task'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
