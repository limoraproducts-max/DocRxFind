import {
  AlertCircle,
  Droplets,
  Globe,
  ShieldCheck,
  Smartphone,
  Stethoscope,
} from 'lucide-react';
import type { UIStrings } from '../i18n/translations';

interface AboutViewProps {
  t: UIStrings;
  onOpenDirectory: () => void;
  onOpenContact: () => void;
}

export function AboutView({ t, onOpenDirectory, onOpenContact }: AboutViewProps) {
  const highlights = [
    {
      icon: Stethoscope,
      title: '18 Medical Departments (Dental to Cancer)',
      desc: 'Browse every major specialty — from Dental, Eye, ENT, and General Medicine to Cardiology, Neurology, and Oncology — covering nearby chambers and top national referral hospitals.',
    },
    {
      icon: Droplets,
      title: 'Instant Blood Group Availability',
      desc: 'Tap any of the 8 blood groups (A+, A-, B+, B-, AB+, AB-, O+, O-) to immediately see nearby 24/7 licensed blood banks with stock counts and direct helpline numbers.',
    },
    {
      icon: AlertCircle,
      title: '24/7 Emergency SOS',
      desc: 'One-tap access to 108/102/112 ambulance dispatch, nearest 24/7 emergency trauma hospitals, and compatible blood banks matched to your registered blood group.',
    },
    {
      icon: Globe,
      title: 'Elderly-First Multilingual Design',
      desc: 'Built in English, Bengali (বাংলা), and Hindi (हिन्दी) with Large Text mode, high-contrast buttons, and direct chamber numbers reachable in 3 clicks.',
    },
    {
      icon: Smartphone,
      title: 'Installable Android App & Offline Ready',
      desc: 'Install Doctors Khoj directly onto your Android home screen with offline access to saved doctors, emergency contacts, and patient profile details.',
    },
    {
      icon: ShieldCheck,
      title: 'Private Patient Profiles',
      desc: 'Your registered name, age, mobile number, address, and health details are securely isolated to your own verified account.',
    },
  ];

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col items-start gap-4">
        <span className="w-16 h-16 rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xs shrink-0 flex items-center justify-center">
          <img
            src="/assets/aistudio/image_1f8429b1_6758b084.jpg"
            alt="Doctors Khoj Logo"
            className="w-full h-full object-cover translate-y-[9%] scale-[2.15]"
          />
        </span>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
            {t.aboutTitle}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{t.aboutSubtitle}</p>
        </div>
      </section>

      <section className="bg-blue-900 text-white rounded-2xl p-5 space-y-2.5">
        <h2 className="text-lg font-extrabold">{t.aboutMissionTitle}</h2>
        <p className="text-sm text-blue-50 leading-relaxed">
          {t.aboutMissionBody}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-3.5">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
            >
              <Icon className="w-6 h-6 text-blue-800" aria-hidden="true" />
              <h3 className="text-base font-extrabold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="font-extrabold text-slate-900">{t.brandName}</p>
          <p className="text-sm text-slate-600">
            Emergency Helplines: 108 · 102 · 112 · Care Desk: +91 33 4000 1080
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenDirectory}
            className="min-h-[46px] px-5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm sm:text-base font-bold cursor-pointer"
          >
            {t.browseDirectory}
          </button>
          <button
            type="button"
            onClick={onOpenContact}
            className="min-h-[46px] px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm sm:text-base font-bold cursor-pointer"
          >
            {t.navContactUs}
          </button>
        </div>
      </section>
    </div>
  );
}
