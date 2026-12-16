import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  FileText,
  FlaskConical,
  FolderArchive,
  Loader2,
  Lock,
  Pill,
  PlayCircle,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import {
  FAMILY_MEMBERS,
  getDepartmentById,
  type DepartmentSlug,
  type FamilyMemberId,
  type MedicineReminderItem,
  type ScannedHealthRecord,
} from '../data/doctorsKhojData';
import {
  format24HourTo12Hour,
  type NotificationPermissionState,
} from '../lib/medicineAlarm';
import { Medical3DIcon } from './Medical3DIcon';
import { RewardedAdModal } from './RewardedAdModal';

type LockerMode = 'vault' | 'ai_scanner' | 'reminders';
type ReminderSlotPreset = 'morning' | 'afternoon' | 'night';

const SLOT_PRESETS: Record<
  ReminderSlotPreset,
  { labelEn: string; labelBn: string; default24h: string; dosage: string }
> = {
  morning: {
    labelEn: 'Morning',
    labelBn: 'সকাল',
    default24h: '08:30',
    dosage: 'Morning · After Breakfast',
  },
  afternoon: {
    labelEn: 'Afternoon',
    labelBn: 'দুপুর',
    default24h: '14:00',
    dosage: 'Afternoon · After Lunch',
  },
  night: {
    labelEn: 'Night',
    labelBn: 'রাত',
    default24h: '21:30',
    dosage: 'Night · After Dinner',
  },
};

interface HealthLockerViewProps {
  records: ScannedHealthRecord[];
  reminders: MedicineReminderItem[];
  notificationPermission: NotificationPermissionState;
  onEnableNotifications: () => void;
  onTestReminderAlarm: () => void;
  onToggleReminder: (id: string) => void;
  onAddReminder: (
    name: string,
    dosage: string,
    timeLabel: string,
    slotLabelBn: string
  ) => void;
  onAddRecord: (record: ScannedHealthRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onUnlockRecord: (recordId: string) => void;
  onOpenDepartment: (deptId: DepartmentSlug) => void;
  onBack: () => void;
}

const SAMPLE_DOCUMENTS: Array<{
  id: string;
  labelEn: string;
  labelBn: string;
  reportType: 'prescription' | 'lab_report';
  doctorName: string;
  sampleText: string;
}> = [
  {
    id: 'sample-rx',
    labelEn: 'Sample Prescription Scan',
    labelBn: 'নমুনা প্রেসক্রিপশন স্ক্যান',
    reportType: 'prescription',
    doctorName: 'Dr. Tapas Kumar Das',
    sampleText:
      'Dr. Tapas Kumar Das (MD Medicine, Ballygunge Kolkata). Rx: 1) Tab Telma 40mg (Telmisartan) 1-0-0 after breakfast for 30 days. 2) Tab Pan-D (Pantoprazole 40 + Domperidone 30) 1-0-0 empty stomach 30 mins before breakfast for 15 days. 3) Tab Shelcal 500mg 0-1-0 after lunch. Advice: Low salt diet, check BP weekly, review after 1 month.',
  },
  {
    id: 'sample-lab',
    labelEn: 'Sample Blood & Thyroid Report',
    labelBn: 'নমুনা রক্ত ও থাইরয়েড রিপোর্ট',
    reportType: 'lab_report',
    doctorName: 'NABL Diagnostics Kolkata',
    sampleText:
      'NABL Diagnostics Kolkata. Tests: Fasting Blood Sugar: 146 mg/dL (Ref 70-100), Post Prandial Sugar: 214 mg/dL (Ref <140), HbA1c: 7.4% (Ref <6.5%), TSH (Thyroid): 6.8 uIU/mL (Ref 0.4-4.2), Hemoglobin: 12.6 g/dL (Normal), Serum Creatinine: 0.9 mg/dL (Normal).',
  },
];

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function compressImageDataUrl(dataUrl: string, maxWidth = 720, quality = 0.72): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function getTodayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function HealthLockerView({
  records,
  reminders,
  notificationPermission,
  onEnableNotifications,
  onTestReminderAlarm,
  onToggleReminder,
  onAddReminder,
  onAddRecord,
  onDeleteRecord,
  onUnlockRecord,
  onOpenDepartment,
  onBack,
}: HealthLockerViewProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<FamilyMemberId>('father');
  const [activeMode, setActiveMode] = useState<LockerMode>('vault');

  // Vault quick-upload form state (Categorized by Date & Doctor's Name)
  const [vaultDocType, setVaultDocType] = useState<'prescription' | 'lab_report'>('prescription');
  const [vaultDoctorName, setVaultDoctorName] = useState('');
  const [vaultVisitDate, setVaultVisitDate] = useState(getTodayIsoDate());
  const [vaultTitle, setVaultTitle] = useState('');
  const [vaultPreviewUrl, setVaultPreviewUrl] = useState<string | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultFilter, setVaultFilter] = useState('');

  // AI Scanner state
  const [scanType, setScanType] = useState<'prescription' | 'lab_report'>('prescription');
  const [scanDoctorName, setScanDoctorName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Medicine Reminder form state
  const [medName, setMedName] = useState('');
  const [medSlot, setMedSlot] = useState<ReminderSlotPreset>('morning');
  const [medTime24, setMedTime24] = useState('08:30');
  const [medDosage, setMedDosage] = useState('Morning · After Breakfast');

  const [rewardContext, setRewardContext] = useState<{
    recordId: string;
    mode: 'unlock_analysis' | 'export_pdf';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const vaultPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const activeMember =
    FAMILY_MEMBERS.find((m) => m.id === selectedMemberId) ?? FAMILY_MEMBERS[0];

  const memberRecords = useMemo(() => {
    const base = records.filter((r) => r.memberId === selectedMemberId);
    const q = vaultFilter.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.titleEn.toLowerCase().includes(q) ||
        r.titleBn.toLowerCase().includes(q) ||
        (r.doctorName || '').toLowerCase().includes(q) ||
        (r.visitDate || '').toLowerCase().includes(q) ||
        r.createdAt.toLowerCase().includes(q)
    );
  }, [records, selectedMemberId, vaultFilter]);

  const handleSelectVaultPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    setVaultError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setVaultError('Please select a photo (JPG, PNG, or WebP) of your prescription or lab report.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) return;
      const compressed = await compressImageDataUrl(rawUrl, 720, 0.72);
      setVaultPreviewUrl(compressed);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleSaveToVault = (e: React.FormEvent) => {
    e.preventDefault();
    setVaultError(null);

    const cleanDoctor = vaultDoctorName.trim();
    if (!cleanDoctor) {
      setVaultError('Please enter the Doctor or Clinic name (ডাক্তার বা ক্লিনিকের নাম লিখুন)।');
      return;
    }
    if (!vaultPreviewUrl) {
      setVaultError('Please attach a photo of your prescription or lab report (ছবি নির্বাচন করুন)।');
      return;
    }

    const dateFormatted = vaultVisitDate
      ? new Date(`${vaultVisitDate}T00:00:00`).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });

    const cleanTitle =
      vaultTitle.trim() ||
      (vaultDocType === 'prescription'
        ? `Prescription — ${cleanDoctor}`
        : `Lab Report — ${cleanDoctor}`);

    const newRecord: ScannedHealthRecord = {
      id: `vault-${Date.now()}`,
      memberId: selectedMemberId,
      reportType: vaultDocType,
      createdAt: dateFormatted,
      visitDate: vaultVisitDate,
      doctorName: cleanDoctor,
      titleEn: cleanTitle,
      titleBn:
        vaultDocType === 'prescription'
          ? `প্রেসক্রিপশন · ${cleanDoctor}`
          : `ল্যাব রিপোর্ট · ${cleanDoctor}`,
      previewEn: `Saved to ${activeMember.name}'s local Prescription Vault (${cleanDoctor} · ${dateFormatted}).`,
      fullSummaryBn: `${cleanDoctor}-এর ${dateFormatted} তারিখের ${
        vaultDocType === 'prescription' ? 'প্রেসক্রিপশন' : 'ল্যাব রিপোর্ট'
      } আপনার ডিজিটাল ভল্টে নিরাপদে সংরক্ষিত আছে।`,
      fullSummaryEn: `${
        vaultDocType === 'prescription' ? 'Prescription' : 'Lab Report'
      } from ${cleanDoctor} dated ${dateFormatted}, stored safely in your device vault.`,
      recommendedDepartmentId: 'general_physician',
      items: [],
      dietAndCareBn: [],
      unlockedFullBengali: true,
      imagePreviewUrl: vaultPreviewUrl,
    };

    onAddRecord(newRecord);
    setVaultDoctorName('');
    setVaultTitle('');
    setVaultPreviewUrl(null);
  };

  const triggerDownloadHealthReport = (record: ScannedHealthRecord) => {
    const member = FAMILY_MEMBERS.find((m) => m.id === record.memberId) ?? activeMember;
    const htmlContent = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(record.titleEn)} - DocRxFind</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; max-width: 760px; margin: 24px auto; padding: 24px; line-height: 1.6; }
    .header { background: #00897B; color: #ffffff; padding: 20px; border-radius: 16px; }
    .card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; margin-top: 16px; }
    .item { padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
    .item:last-child { border-bottom: 0; }
    .note { color: #00695C; font-weight: 600; }
    .disclaimer { background: #fffbeb; border: 1px solid #fde68a; padding: 12px; border-radius: 12px; margin-top: 20px; font-size: 13px; }
  </style>
</head>
<body>
  <div class="header">
    <h1 style="margin:0;font-size:20px;">DocRxFind — Health Locker Report</h1>
    <p style="margin:6px 0 0;font-size:13px;">Patient: ${escapeHtml(member.name)} (${member.age} yrs, Blood Group: ${escapeHtml(member.bloodGroup)}) · Date: ${escapeHtml(record.createdAt)}${record.doctorName ? ` · Doctor: ${escapeHtml(record.doctorName)}` : ''}</p>
  </div>
  <div class="card">
    <h2 style="margin:0 0 6px;font-size:18px;">${escapeHtml(record.titleEn)}</h2>
    <p class="note" style="margin:0 0 12px;">${escapeHtml(record.titleBn)}</p>
    <p><strong>বাংলা বিশ্লেষণ:</strong> ${escapeHtml(record.fullSummaryBn)}</p>
    <p><strong>English Summary:</strong> ${escapeHtml(record.fullSummaryEn)}</p>
  </div>
  ${
    record.items.length > 0
      ? `<div class="card">
    <h3 style="margin:0 0 8px;">Extracted Items / Medicines / Readings</h3>
    ${record.items
      .map(
        (it) => `<div class="item">
          <div><strong>${escapeHtml(it.label)}</strong> — ${escapeHtml(it.detail)}</div>
          <div class="note">${escapeHtml(it.noteBn)}</div>
        </div>`
      )
      .join('')}
  </div>`
      : ''
  }
  ${
    record.dietAndCareBn.length > 0
      ? `<div class="card"><h3 style="margin:0 0 8px;">Diet &amp; Care Advice (পথ্য ও যত্ন)</h3><ul>${record.dietAndCareBn
          .map((tip) => `<li>${escapeHtml(tip)}</li>`)
          .join('')}</ul></div>`
      : ''
  }
  <div class="disclaimer">
    <strong>Doctor Advisory (সতর্কতা):</strong> This summary is for easy patient understanding only. Always confirm every medicine dosage and report reading with your doctor before making any treatment changes.
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `DocRxFind-${member.labelEn}-${record.id}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const runAiScan = async (payload: {
    imageBase64?: string;
    mimeType?: string;
    sampleText?: string;
    reportType: 'prescription' | 'lab_report';
    doctorName?: string;
    previewUrl?: string;
  }) => {
    setScanning(true);
    setScanError(null);

    try {
      const res = await fetch('/api/ai/scan-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          sampleText: payload.sampleText,
          reportType: payload.reportType,
          memberName: `${activeMember.name} (${activeMember.labelEn})`,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        titleEn?: string;
        titleBn?: string;
        previewEn?: string;
        fullSummaryBn?: string;
        fullSummaryEn?: string;
        recommendedDepartmentId?: DepartmentSlug;
        items?: Array<{ label: string; detail: string; status: string; noteBn: string }>;
        dietAndCareBn?: string[];
      };

      if (!res.ok) {
        throw new Error(data.error || 'Could not scan document right now.');
      }

      const todayLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const newRecord: ScannedHealthRecord = {
        id: `rec-${Date.now()}`,
        memberId: selectedMemberId,
        reportType: payload.reportType,
        createdAt: todayLabel,
        visitDate: getTodayIsoDate(),
        doctorName: payload.doctorName?.trim() || scanDoctorName.trim() || undefined,
        titleEn: data.titleEn || 'Scanned Medical Document',
        titleBn: data.titleBn || 'স্ক্যান করা মেডিকেল রিপোর্ট',
        previewEn: data.previewEn || 'Document analyzed successfully.',
        fullSummaryBn: data.fullSummaryBn || '',
        fullSummaryEn: data.fullSummaryEn || '',
        recommendedDepartmentId: data.recommendedDepartmentId || 'general_physician',
        items: data.items || [],
        dietAndCareBn: data.dietAndCareBn || [],
        unlockedFullBengali: false,
        imagePreviewUrl: payload.previewUrl,
      };

      onAddRecord(newRecord);
      setScanDoctorName('');
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Unable to scan prescription or report right now.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleAiFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setScanError(
        'Please upload a clear photo (JPG, PNG, or WebP) of your prescription or lab report.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const compressedPreview = await compressImageDataUrl(dataUrl, 720, 0.72);
      void runAiScan({
        imageBase64: dataUrl,
        mimeType: file.type,
        reportType: scanType,
        previewUrl: compressedPreview,
      });
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleRewardUnlockComplete = () => {
    if (!rewardContext) return;
    const { recordId, mode } = rewardContext;
    onUnlockRecord(recordId);
    setRewardContext(null);

    if (mode === 'export_pdf') {
      const target = records.find((r) => r.id === recordId);
      if (target) {
        triggerDownloadHealthReport({ ...target, unlockedFullBengali: true });
      }
    }
  };

  const handlePickMedSlot = (slot: ReminderSlotPreset) => {
    setMedSlot(slot);
    setMedTime24(SLOT_PRESETS[slot].default24h);
    setMedDosage(SLOT_PRESETS[slot].dosage);
  };

  const handleSubmitReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = medName.trim();
    if (!clean) return;
    const displayTime = format24HourTo12Hour(medTime24);
    const slotBn = `${SLOT_PRESETS[medSlot].labelBn} ${displayTime}`;
    onAddReminder(clean, medDosage.trim() || SLOT_PRESETS[medSlot].dosage, displayTime, slotBn);
    setMedName('');
  };

  return (
    <div className="pb-6">
      {/* Teal Green (#00897B) Sticky Header */}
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
                Prescription Vault &amp; Reminders | হেলথ লকার
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                Prescription Vault · AI Scanner · Medicine Alarms
              </p>
            </div>
          </div>

          {/* 3-Tab Mode Switcher: Prescription Vault | AI Scanner | Medicine Alarms */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'vault', labelEn: 'Rx Vault', labelBn: 'প্রেসক্রিপশন ভল্ট' },
                { id: 'ai_scanner', labelEn: 'AI Reader', labelBn: 'AI স্ক্যানার' },
                { id: 'reminders', labelEn: 'Pill Alarm', labelBn: 'ওষুধ রিমাইন্ডার' },
              ] as Array<{ id: LockerMode; labelEn: string; labelBn: string }>
            ).map((tab) => {
              const active = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMode(tab.id)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-xl text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#00695C] shadow-xs'
                      : 'bg-white/14 text-white hover:bg-white/22'
                  }`}
                >
                  <p className="text-xs font-extrabold leading-tight truncate">{tab.labelEn}</p>
                  <p
                    className={`text-[10px] font-bold leading-tight truncate ${
                      active ? 'text-[#00897B]' : 'text-teal-100'
                    }`}
                  >
                    {tab.labelBn}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Family Member Tabs when viewing Vault or AI Scanner */}
          {activeMode !== 'reminders' && (
            <div className="flex sm:grid sm:grid-cols-5 gap-1.5 overflow-x-auto dk-no-scrollbar">
              {FAMILY_MEMBERS.map((member) => {
                const active = member.id === selectedMemberId;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMemberId(member.id)}
                    className={`min-h-[38px] min-w-[70px] sm:min-w-0 px-2 py-1 rounded-xl text-center transition-all cursor-pointer shrink-0 ${
                      active
                        ? 'bg-teal-900/50 text-white ring-1 ring-white/50'
                        : 'bg-white/10 text-teal-100 hover:bg-white/20'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold leading-tight truncate">
                      {member.labelEn}
                    </p>
                    <p className="text-[10px] font-bold leading-tight truncate">{member.labelBn}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      <div className="dk-app-inner px-4 pt-4 space-y-5">
        {/* ================================================================
            MODE 3: MEDICINE REMINDER ALARM MANAGER
           ================================================================ */}
        {activeMode === 'reminders' && (
          <div className="space-y-4">
            <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Medical3DIcon icon={BellRing} theme="amber" size="sm" />
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      Medicine Reminder Alarms
                    </h2>
                    <p className="text-xs font-bold text-[#00897B]">
                      সকাল · দুপুর · রাত ওষুধ খাওয়ার অ্যালার্ম
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onTestReminderAlarm}
                  className="min-h-[34px] px-3 rounded-xl bg-[#E3F2FD] hover:bg-sky-100 text-sky-900 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <BellRing className="w-3.5 h-3.5 text-sky-700" />
                  <span>Test Alarm</span>
                </button>
              </div>

              {notificationPermission !== 'granted' && (
                <div className="rounded-xl bg-[#E3F2FD]/70 border border-sky-200 p-3 flex items-center justify-between gap-2.5">
                  <p className="text-xs font-bold text-slate-800">
                    Enable browser alarm notifications so you never miss a dose (নোটিফিকেশন চালু
                    করুন)।
                  </p>
                  <button
                    type="button"
                    onClick={onEnableNotifications}
                    className="min-h-[36px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Enable</span>
                  </button>
                </div>
              )}

              {/* Add Reminder Form */}
              <form
                onSubmit={handleSubmitReminder}
                className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3.5 space-y-3"
              >
                <p className="text-xs font-extrabold text-slate-800">
                  Add Medicine Schedule (নতুন ওষুধের সময় সেট করুন)
                </p>

                <div className="grid grid-cols-3 gap-1.5">
                  {(['morning', 'afternoon', 'night'] as ReminderSlotPreset[]).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => handlePickMedSlot(slot)}
                      className={`min-h-[38px] px-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                        medSlot === slot
                          ? 'bg-[#00897B] border-[#00897B] text-white'
                          : 'bg-white border-[#E2E8F0] text-slate-700'
                      }`}
                    >
                      {SLOT_PRESETS[slot].labelEn} ({SLOT_PRESETS[slot].labelBn})
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="Medicine name (e.g. Metformin 500mg)"
                    required
                    className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-slate-900"
                  />
                  <input
                    type="time"
                    value={medTime24}
                    onChange={(e) => setMedTime24(e.target.value)}
                    aria-label="Alarm time"
                    className="min-h-[42px] px-3 rounded-xl bg-white border border-[#E2E8F0] text-xs font-bold text-slate-900 font-mono"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={medDosage}
                    onChange={(e) => setMedDosage(e.target.value)}
                    placeholder="Note (e.g. After Lunch / খাবারের পর)"
                    className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-[#E2E8F0] text-xs text-slate-900"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Alarm (অ্যালার্ম সেট করুন)</span>
                  </button>
                </div>
              </form>

              {/* Active Schedule List */}
              <div className="space-y-2">
                {reminders.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] text-[#00897B] flex items-center justify-center shrink-0">
                        <Pill className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] font-bold text-[#00897B]">
                          {item.timeLabel} · {item.timeSlotBn}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{item.dosage}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleReminder(item.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                        item.taken
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-[#00897B] text-[#00695C] hover:bg-[#E0F2F1]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{item.taken ? 'Taken ✓' : 'Mark Taken'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================
            MODES 1 & 2: PRESCRIPTION VAULT + AI SCANNER
           ================================================================ */}
        {activeMode !== 'reminders' && (
          <>
            {/* Selected Family Profile Summary Card */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-bold text-[#00897B]">
                  Active Profile ({activeMember.labelEn} · {activeMember.labelBn})
                </p>
                <h2 className="text-base font-extrabold text-slate-900 truncate">
                  {activeMember.name}
                </h2>
                <p className="text-xs text-slate-600">{activeMember.conditions}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-extrabold text-slate-900 font-mono tabular-nums">
                  {activeMember.age} yrs
                </p>
                <p className="text-xs font-extrabold text-[#E53935] font-mono">
                  Blood: {activeMember.bloodGroup}
                </p>
              </div>
            </section>

            {/* MODE 1: Categorized Digital Prescription Vault Uploader */}
            {activeMode === 'vault' && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
                <div className="flex items-center gap-3">
                  <Medical3DIcon icon={FolderArchive} theme="emerald" size="sm" />
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                      Save to Digital Prescription Vault
                    </h2>
                    <p className="text-xs font-bold text-[#00897B]">
                      তারিখ ও ডাক্তারের নাম অনুযায়ী প্রেসক্রিপশন / রিপোর্ট সেভ করুন
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveToVault} className="space-y-3">
                  {/* Doc Type Toggle */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVaultDocType('prescription')}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        vaultDocType === 'prescription'
                          ? 'bg-[#E0F2F1] border-[#00897B] text-[#00695C]'
                          : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700'
                      }`}
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>Prescription (প্রেসক্রিপশন)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVaultDocType('lab_report')}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        vaultDocType === 'lab_report'
                          ? 'bg-[#E0F2F1] border-[#00897B] text-[#00695C]'
                          : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700'
                      }`}
                    >
                      <FlaskConical className="w-4 h-4 shrink-0" />
                      <span>Lab Report (ল্যাব রিপোর্ট)</span>
                    </button>
                  </div>

                  {/* Doctor Name & Visit Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="text-[11px] font-extrabold text-slate-700 inline-flex items-center gap-1">
                        <UserRound className="w-3.5 h-3.5 text-[#00897B]" />
                        <span>Doctor / Clinic Name (ডাক্তারের নাম)</span>
                      </span>
                      <input
                        type="text"
                        value={vaultDoctorName}
                        onChange={(e) => setVaultDoctorName(e.target.value)}
                        placeholder="e.g. Dr. Subrata Sen (Cardiology)"
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-xs font-semibold text-slate-900"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-extrabold text-slate-700 inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#00897B]" />
                        <span>Visit / Report Date (তারিখ)</span>
                      </span>
                      <input
                        type="date"
                        value={vaultVisitDate}
                        onChange={(e) => setVaultVisitDate(e.target.value)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-xs font-bold text-slate-900 font-mono"
                      />
                    </label>
                  </div>

                  <input
                    type="text"
                    value={vaultTitle}
                    onChange={(e) => setVaultTitle(e.target.value)}
                    placeholder="Optional note / title (e.g. Monthly BP & Sugar Checkup)"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-xs text-slate-900"
                  />

                  <input
                    ref={vaultPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSelectVaultPhoto}
                    className="hidden"
                  />

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => vaultPhotoInputRef.current?.click()}
                      className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#E3F2FD] hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>
                        {vaultPreviewUrl
                          ? 'Change Photo (ছবি বদলান)'
                          : 'Attach Prescription Photo (ছবি তুলুন / আপলোড)'}
                      </span>
                    </button>

                    <button
                      type="submit"
                      className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <FolderArchive className="w-4 h-4 shrink-0" />
                      <span>Save to Vault (ভল্টে সেভ করুন)</span>
                    </button>
                  </div>

                  {vaultPreviewUrl && (
                    <div className="rounded-xl overflow-hidden border border-[#B2DFDB] bg-[#F5F7F8] p-2">
                      <img
                        src={vaultPreviewUrl}
                        alt="Selected prescription preview"
                        className="w-full max-h-40 object-contain rounded-lg"
                      />
                    </div>
                  )}

                  {vaultError && (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 flex items-center gap-2 text-xs font-bold text-[#E53935]">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{vaultError}</span>
                    </div>
                  )}
                </form>
              </section>
            )}

            {/* MODE 2: AI Prescription & Lab Report Scanner Card */}
            {activeMode === 'ai_scanner' && (
              <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
                <div className="flex items-center gap-3">
                  <Medical3DIcon icon={Sparkles} theme="violet" size="sm" />
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 leading-tight">
                      AI Prescription &amp; Report Reader
                    </h2>
                    <p className="text-xs font-bold text-[#00897B]">
                      প্রেসক্রিপশন ও ল্যাব রিপোর্ট স্ক্যানার (সহজ বাংলায় বুঝুন)
                    </p>
                  </div>
                </div>

                {/* Scan Type Switch */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScanType('prescription')}
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      scanType === 'prescription'
                        ? 'bg-[#E0F2F1] border-[#00897B] text-[#00695C]'
                        : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700'
                    }`}
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>Prescription (প্রেসক্রিপশন)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScanType('lab_report')}
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      scanType === 'lab_report'
                        ? 'bg-[#E0F2F1] border-[#00897B] text-[#00695C]'
                        : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-700'
                    }`}
                  >
                    <FlaskConical className="w-4 h-4 shrink-0" />
                    <span>Lab Report (ল্যাব রিপোর্ট)</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={scanDoctorName}
                  onChange={(e) => setScanDoctorName(e.target.value)}
                  placeholder="Optional: Doctor or Lab Name (ডাক্তার বা ল্যাবের নাম)"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] text-xs text-slate-900"
                />

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAiFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[54px] px-4 rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {scanning ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Scanning with AI... (স্ক্যান হচ্ছে...)</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5" aria-hidden="true" />
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>Upload / Scan Photo with AI (AI স্ক্যান করুন)</span>
                    </>
                  )}
                </button>

                {/* 1-Tap Instant AI Demo Samples */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-500">
                    Or test instant AI analysis with a realistic sample (নমুনা স্ক্যান করুন):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SAMPLE_DOCUMENTS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        disabled={scanning}
                        onClick={() =>
                          runAiScan({
                            sampleText: sample.sampleText,
                            reportType: sample.reportType,
                            doctorName: sample.doctorName,
                          })
                        }
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F7F8] hover:bg-[#E0F2F1]/70 border border-[#E2E8F0] text-left transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-extrabold text-slate-900">{sample.labelEn}</p>
                        <p className="text-[11px] font-bold text-[#00897B]">{sample.labelBn}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {scanError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
                    <p className="text-xs font-semibold text-red-900">{scanError}</p>
                  </div>
                )}
              </section>
            )}

            {/* Saved Records Vault (Filterable by Doctor Name or Date) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  Saved Vault ({activeMember.labelEn} · {activeMember.labelBn})
                </h2>
                <span className="text-xs font-bold text-slate-500 font-mono tabular-nums">
                  {memberRecords.length} files
                </span>
              </div>

              {/* Filter by Doctor Name or Date */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={vaultFilter}
                  onChange={(e) => setVaultFilter(e.target.value)}
                  placeholder="Filter by Doctor's name, date, or title (ডাক্তার বা তারিখ খুঁজুন)..."
                  className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white border border-[#E2E8F0] focus:border-[#00897B] text-xs text-slate-900"
                />
              </div>

              {memberRecords.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center space-y-1">
                  <p className="text-sm font-bold text-slate-900">
                    No saved documents found for {activeMember.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Save a prescription photo categorized by Doctor &amp; Date above, or scan a
                    sample report.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {memberRecords.map((rec) => {
                    const dept = getDepartmentById(rec.recommendedDepartmentId);
                    return (
                      <article
                        key={rec.id}
                        className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-[11px] font-bold text-[#00897B]">
                              {rec.reportType === 'lab_report'
                                ? 'Lab Report · ল্যাব রিপোর্ট'
                                : 'Prescription · প্রেসক্রিপশন'}{' '}
                              · {rec.createdAt}
                            </p>
                            <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                              {rec.titleEn}
                            </h3>
                            <p className="text-xs font-bold text-slate-700">{rec.titleBn}</p>
                            {rec.doctorName && (
                              <p className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1 pt-0.5">
                                <UserRound className="w-3.5 h-3.5 text-[#00897B]" />
                                <span>{rec.doctorName}</span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {rec.unlockedFullBengali ? (
                              <CheckCircle2
                                className="w-5 h-5 text-emerald-600"
                                aria-label="Unlocked"
                              />
                            ) : (
                              <Lock className="w-5 h-5 text-amber-600" aria-label="Locked" />
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteRecord(rec.id)}
                              aria-label="Delete saved record"
                              className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-red-50 text-slate-400 hover:text-[#E53935] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {rec.imagePreviewUrl && (
                          <img
                            src={rec.imagePreviewUrl}
                            alt={rec.titleEn}
                            className="w-full max-h-52 object-contain bg-[#F5F7F8] rounded-xl border border-[#E2E8F0]"
                          />
                        )}

                        <p className="text-xs font-medium text-slate-600 bg-[#F5F7F8] rounded-xl p-3 border border-[#E2E8F0]">
                          {rec.previewEn}
                        </p>

                        {/* Rewarded Ad Gate vs Unlocked Full Bengali Analysis */}
                        {rec.unlockedFullBengali ? (
                          <div className="space-y-3 pt-1">
                            <div className="rounded-xl bg-[#E0F2F1]/55 border border-[#B2DFDB] p-3.5 space-y-1.5">
                              <p className="text-xs font-extrabold text-[#00695C] inline-flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4" />
                                <span>Full Bengali Summary (সম্পূর্ণ বাংলা বিবরণ)</span>
                              </p>
                              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                                {rec.fullSummaryBn}
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed pt-1">
                                {rec.fullSummaryEn}
                              </p>
                            </div>

                            {rec.items.length > 0 && (
                              <div className="divide-y divide-slate-100 border border-[#E2E8F0] rounded-xl px-3">
                                {rec.items.map((item, idx) => (
                                  <div key={idx} className="py-2.5 space-y-0.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-xs font-extrabold text-slate-900">
                                        {item.label}
                                      </p>
                                      <span
                                        className={`text-[11px] font-bold ${
                                          item.status === 'attention'
                                            ? 'text-amber-700'
                                            : 'text-emerald-700'
                                        }`}
                                      >
                                        {item.detail}
                                      </span>
                                    </div>
                                    <p className="text-xs font-medium text-[#00695C]">
                                      {item.noteBn}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {rec.dietAndCareBn.length > 0 && (
                              <div className="rounded-xl bg-[#F5F7F8] p-3 space-y-1">
                                <p className="text-[11px] font-extrabold text-slate-800">
                                  Care &amp; Diet Guidance (পথ্য ও যত্ন):
                                </p>
                                <ul className="space-y-0.5">
                                  {rec.dietAndCareBn.map((tip, idx) => (
                                    <li key={idx} className="text-xs text-slate-700">
                                      • {tip}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => triggerDownloadHealthReport(rec)}
                                className="min-h-[44px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-4 h-4" />
                                <span>Export Health Report (রিপোর্ট ডাউনলোড)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenDepartment(dept.id)}
                                className="min-h-[44px] px-3 rounded-xl bg-[#F5F7F8] hover:bg-[#E0F2F1] border border-[#E2E8F0] text-slate-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <span className="truncate">Consult {dept.nameEn}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#00897B] shrink-0" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl bg-[#F5F7F8] border border-dashed border-[#00897B]/50 p-3.5 space-y-2.5">
                            <p className="text-xs font-bold text-slate-700 leading-relaxed">
                              Unlock line-by-line Bengali medicine timings, abnormal reading alerts,
                              diet advice &amp; printable PDF Health Report Export.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setRewardContext({
                                    recordId: rec.id,
                                    mode: 'unlock_analysis',
                                  })
                                }
                                className="min-h-[46px] px-3 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <PlayCircle className="w-4 h-4 shrink-0" />
                                <span>
                                  Watch Short Ad to Unlock Full Bengali Analysis (ফ্রি রিপোর্ট দেখুন)
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setRewardContext({
                                    recordId: rec.id,
                                    mode: 'export_pdf',
                                  })
                                }
                                className="min-h-[46px] px-3 rounded-xl bg-white hover:bg-[#E0F2F1]/60 border border-[#00897B] text-[#00695C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-4 h-4 shrink-0" />
                                <span>Watch Ad &amp; Export PDF Report</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Rewarded Ad Modal */}
      <RewardedAdModal
        open={Boolean(rewardContext)}
        rewardTitleEn={
          rewardContext?.mode === 'export_pdf'
            ? 'Unlock PDF Health Report Export'
            : 'Unlock Full Bengali Analysis'
        }
        rewardTitleBn="৫ সেকেন্ডের বিজ্ঞাপন দেখে ফ্রি বাংলা রিপোর্ট দেখুন"
        onClose={() => setRewardContext(null)}
        onUnlockComplete={handleRewardUnlockComplete}
      />
    </div>
  );
}
