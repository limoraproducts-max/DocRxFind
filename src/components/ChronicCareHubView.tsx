import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  HeartPulse,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  CHRONIC_DISEASE_MODULES,
  type VitalsLogEntry,
} from '../data/superAppData';
import type { DepartmentSlug } from '../data/doctorsKhojData';
import { Medical3DIcon } from './Medical3DIcon';
import { RewardedAdModal } from './RewardedAdModal';

type VitalsMetricTab = 'sugar' | 'bp' | 'spo2';

interface ChronicCareHubViewProps {
  vitalsLog: VitalsLogEntry[];
  onAddVitalsEntry: (entry: Omit<VitalsLogEntry, 'id' | 'dateLabel'>) => void;
  onOpenDepartment: (deptId: DepartmentSlug) => void;
  onBack: () => void;
}

export function ChronicCareHubView({
  vitalsLog,
  onAddVitalsEntry,
  onOpenDepartment,
  onBack,
}: ChronicCareHubViewProps) {
  const [selectedDiseaseId, setSelectedDiseaseId] = useState(CHRONIC_DISEASE_MODULES[0].id);
  const [metricTab, setMetricTab] = useState<VitalsMetricTab>('sugar');
  const [showAddForm, setShowAddForm] = useState(false);

  const [sugarFasting, setSugarFasting] = useState('120');
  const [sugarPP, setSugarPP] = useState('164');
  const [bpSys, setBpSys] = useState('126');
  const [bpDia, setBpDia] = useState('80');
  const [spo2, setSpo2] = useState('98');

  const [exportAdOpen, setExportAdOpen] = useState(false);

  const activeDisease =
    CHRONIC_DISEASE_MODULES.find((d) => d.id === selectedDiseaseId) ??
    CHRONIC_DISEASE_MODULES[0];

  const latest = vitalsLog[vitalsLog.length - 1];
  const recentPoints = vitalsLog.slice(-7);

  const handleSaveVitals = (e: React.FormEvent) => {
    e.preventDefault();
    const f = Number(sugarFasting) || 110;
    const p = Number(sugarPP) || 150;
    const s = Number(bpSys) || 124;
    const d = Number(bpDia) || 80;
    const o = Math.min(100, Math.max(70, Number(spo2) || 98));
    onAddVitalsEntry({
      sugarFasting: f,
      sugarPP: p,
      bpSys: s,
      bpDia: d,
      spo2: o,
    });
    setShowAddForm(false);
  };

  const triggerDownloadVitalsReport = () => {
    const rowsHtml = vitalsLog
      .map(
        (v) =>
          `<tr><td>${v.dateLabel}</td><td>${v.sugarFasting} / ${v.sugarPP} mg/dL</td><td>${v.bpSys}/${v.bpDia} mmHg</td><td>${v.spo2}%</td></tr>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Daily Vitals Log - DocRxFind</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; max-width: 760px; margin: 24px auto; padding: 20px; }
    .hdr { background: #00897B; color: #fff; padding: 18px 22px; border-radius: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; }
    th, td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; font-size: 14px; }
    th { background: #f5f7f8; color: #00695C; }
  </style>
</head>
<body>
  <div class="hdr">
    <h1 style="margin:0;font-size:20px;">DocRxFind — Doctor-Ready Vitals Report</h1>
    <p style="margin:6px 0 0;font-size:13px;">Daily Blood Sugar, Blood Pressure &amp; SpO2 Oxygen Log</p>
  </div>
  <table>
    <thead>
      <tr><th>Date</th><th>Sugar (Fasting / PP)</th><th>Blood Pressure (BP)</th><th>SpO2 Oxygen</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <p style="margin-top:18px;font-size:12px;color:#475569;">Please share this log with your consulting physician during your chamber visit.</p>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'DocRxFind-Vitals-Report.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  // Compute SVG polyline coordinates for selected metric
  const chartWidth = 320;
  const chartHeight = 128;
  const padX = 24;
  const padY = 18;

  const getChartData = () => {
    if (metricTab === 'sugar') {
      return {
        label: 'Fasting Blood Sugar (mg/dL) · Target 80–130',
        min: 70,
        max: 210,
        color: '#00897B',
        values: recentPoints.map((p) => p.sugarFasting),
      };
    }
    if (metricTab === 'bp') {
      return {
        label: 'Systolic Blood Pressure (mmHg) · Target <130',
        min: 95,
        max: 175,
        color: '#E53935',
        values: recentPoints.map((p) => p.bpSys),
      };
    }
    return {
      label: 'Blood Oxygen SpO2 (%) · Target 95–100%',
      min: 88,
      max: 100,
      color: '#1565C0',
      values: recentPoints.map((p) => p.spo2),
    };
  };

  const chart = getChartData();
  const points = chart.values.map((val, idx) => {
    const x =
      recentPoints.length <= 1
        ? chartWidth / 2
        : padX + (idx / (recentPoints.length - 1)) * (chartWidth - padX * 2);
    const clamped = Math.min(chart.max, Math.max(chart.min, val));
    const ratio = (clamped - chart.min) / Math.max(1, chart.max - chart.min);
    const y = chartHeight - padY - ratio * (chartHeight - padY * 2);
    return { x, y, val, dateLabel: recentPoints[idx].dateLabel };
  });

  const polylineStr = points.map((pt) => `${pt.x},${pt.y}`).join(' ');

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Header */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 flex items-center gap-3">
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
              Major &amp; Chronic Disease Care
            </h1>
            <p className="text-xs font-semibold text-teal-100 truncate">
              জটিল ও দীর্ঘমেয়াদী রোগ · Daily Sugar, BP &amp; SpO2 Vitals Tracker
            </p>
          </div>
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-5">
        {/* 1. DAILY SUGAR, BP & SpO2 VITALS LOG + VISUAL TREND CHART */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <Medical3DIcon icon={Activity} theme="coral" size="md" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                  Daily Sugar, BP &amp; SpO2 Vitals Log
                </h2>
                <p className="text-xs font-bold text-[#00897B]">
                  রোজকার সুগার, ব্লাড প্রেসার ও অক্সিজেন ট্রেন্ড চার্ট
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[38px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Log Vitals</span>
            </button>
          </div>

          {/* Latest KPI Summary */}
          {latest && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-2.5">
                <p className="text-[11px] font-bold text-slate-500">Sugar (F/PP)</p>
                <p className="text-sm sm:text-base font-extrabold text-[#00897B] font-mono tabular-nums">
                  {latest.sugarFasting}/{latest.sugarPP}
                </p>
                <p className="text-[10px] text-slate-500">mg/dL</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-2.5">
                <p className="text-[11px] font-bold text-slate-500">Blood Pressure</p>
                <p className="text-sm sm:text-base font-extrabold text-[#E53935] font-mono tabular-nums">
                  {latest.bpSys}/{latest.bpDia}
                </p>
                <p className="text-[10px] text-slate-500">mmHg</p>
              </div>
              <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-2.5">
                <p className="text-[11px] font-bold text-slate-500">Oxygen SpO2</p>
                <p className="text-sm sm:text-base font-extrabold text-blue-700 font-mono tabular-nums">
                  {latest.spo2}%
                </p>
                <p className="text-[10px] text-slate-500">Normal ≥95%</p>
              </div>
            </div>
          )}

          {/* Add Vitals Form */}
          {showAddForm && (
            <form
              onSubmit={handleSaveVitals}
              className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-3.5 space-y-3"
            >
              <p className="text-xs font-extrabold text-slate-900">
                Add Today&apos;s Reading (আজকের রিডিং যোগ করুন)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600">Fasting Sugar</span>
                  <input
                    type="number"
                    value={sugarFasting}
                    onChange={(e) => setSugarFasting(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono font-bold"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600">PP Sugar</span>
                  <input
                    type="number"
                    value={sugarPP}
                    onChange={(e) => setSugarPP(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono font-bold"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600">BP Top (Sys)</span>
                  <input
                    type="number"
                    value={bpSys}
                    onChange={(e) => setBpSys(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono font-bold"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600">BP Bottom</span>
                  <input
                    type="number"
                    value={bpDia}
                    onChange={(e) => setBpDia(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono font-bold"
                  />
                </label>
                <label className="space-y-1 col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-bold text-slate-600">SpO2 (%)</span>
                  <input
                    type="number"
                    value={spo2}
                    onChange={(e) => setSpo2(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-mono font-bold"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[38px] px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl bg-[#00897B] text-white text-xs font-extrabold cursor-pointer"
                >
                  Save Reading (সেভ করুন)
                </button>
              </div>
            </form>
          )}

          {/* Metric Selector + Crisp SVG Trend Chart */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5 bg-[#F5F7F8] p-1 rounded-xl border border-[#E2E8F0]">
              {(
                [
                  { id: 'sugar', label: 'Sugar (সুগার)' },
                  { id: 'bp', label: 'BP (প্রেসার)' },
                  { id: 'spo2', label: 'SpO2 (অক্সিজেন)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMetricTab(tab.id)}
                  className={`min-h-[36px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                    metricTab === tab.id
                      ? 'bg-white text-[#00695C] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl bg-[#F5F7F8] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5 mb-2">
                <TrendingUp className="w-3.5 h-3.5 text-[#00897B]" />
                <span>{chart.label}</span>
              </p>

              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight + 18}`}
                className="w-full h-36 overflow-visible"
                role="img"
                aria-label={chart.label}
              >
                {/* Horizontal guide lines */}
                {[0.25, 0.5, 0.75].map((ratio) => {
                  const y = padY + ratio * (chartHeight - padY * 2);
                  return (
                    <line
                      key={ratio}
                      x1={padX}
                      y1={y}
                      x2={chartWidth - padX}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {/* Trend line */}
                {points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={chart.color}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylineStr}
                  />
                )}

                {/* Plotted points + labels */}
                {points.map((pt, i) => (
                  <g key={i}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      fill="#FFFFFF"
                      stroke={chart.color}
                      strokeWidth="2.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 9}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      {pt.val}
                    </text>
                    <text
                      x={pt.x}
                      y={chartHeight + 12}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill="#64748B"
                    >
                      {pt.dateLabel}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <button
              type="button"
              onClick={() => setExportAdOpen(true)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Watch Short Ad to Export Doctor-Ready Vitals Report (রিপোর্ট ডাউনলোড)</span>
            </button>
          </div>
        </section>

        {/* 2. DEDICATED CARE MODULES FOR 7 MAJOR & CHRONIC DISEASES */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              7 Dedicated Chronic Care Modules
            </h2>
            <p className="text-xs font-bold text-[#00897B]">
              ডায়াবেটিস, প্রেসার, হার্ট, কিডনি, ক্যান্সার, স্ট্রোক ও হাঁপানি গাইড
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar pb-1">
            {CHRONIC_DISEASE_MODULES.map((mod) => {
              const active = mod.id === selectedDiseaseId;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedDiseaseId(mod.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#00897B] border-[#00897B] text-white shadow-xs'
                      : 'bg-white border-[#E2E8F0] text-slate-800 hover:border-[#00897B]'
                  }`}
                >
                  <p className="text-xs font-extrabold whitespace-nowrap">{mod.nameEn}</p>
                  <p
                    className={`text-[10px] font-bold whitespace-nowrap ${
                      active ? 'text-teal-100' : 'text-[#00897B]'
                    }`}
                  >
                    {mod.nameBn}
                  </p>
                </button>
              );
            })}
          </div>

          <article className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Medical3DIcon icon={HeartPulse} theme="teal" size="md" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {activeDisease.nameEn} | {activeDisease.nameBn}
                  </h3>
                  <p className="text-xs font-bold text-[#00897B] font-mono">
                    {activeDisease.targetSummary}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-slate-900">
                Daily Care Checklist (প্রতিদিনের করণীয়):
              </p>
              <ul className="space-y-1.5">
                {activeDisease.dailyChecklistBn.map((item, i) => (
                  <li
                    key={i}
                    className="text-xs font-semibold text-slate-800 flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1">
                <p className="text-[11px] font-extrabold text-emerald-800">
                  Recommended Diet (কী খাবেন)
                </p>
                <p className="text-xs font-medium text-emerald-950">{activeDisease.dietDoBn}</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1">
                <p className="text-[11px] font-extrabold text-amber-900">
                  Foods to Avoid (কী এড়িয়ে চলবেন)
                </p>
                <p className="text-xs font-medium text-amber-950">{activeDisease.dietAvoidBn}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              <strong className="text-slate-900">Routine Lab Tests:</strong>{' '}
              {activeDisease.routineTests}
            </p>

            <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
              <p className="text-xs font-bold text-red-950">{activeDisease.redFlagsBn}</p>
            </div>

            <button
              type="button"
              onClick={() => onOpenDepartment(activeDisease.departmentId)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Consult Specialist Doctor Now (বিশেষজ্ঞ ডাক্তার দেখুন)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        </section>
      </div>

      <RewardedAdModal
        open={exportAdOpen}
        rewardTitleEn="Export Doctor-Ready Vitals Report"
        rewardTitleBn="৫ সেকেন্ডের বিজ্ঞাপন দেখে ফ্রি ভাইটালস রিপোর্ট ডাউনলোড করুন"
        onClose={() => setExportAdOpen(false)}
        onUnlockComplete={() => {
          setExportAdOpen(false);
          triggerDownloadVitalsReport();
        }}
      />
    </div>
  );
}
