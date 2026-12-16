import {
  Activity,
  Baby,
  Bone,
  Brain,
  Droplets,
  Ear,
  Eye,
  Heart,
  HeartPulse,
  Ribbon,
  Smile,
  Sparkles,
  Stethoscope,
  Syringe,
  UserRoundCheck,
  Wind,
} from 'lucide-react';
import type { DepartmentSlug, MedicalDepartment } from '../data/doctorsKhojData';
import { Medical3DIcon, type Icon3DTheme } from './Medical3DIcon';

const ICON_MAP: Record<DepartmentSlug, typeof Heart> = {
  cardiology: HeartPulse,
  pediatrics: Baby,
  gynecology: Heart,
  general_physician: Stethoscope,
  orthopedics: Bone,
  dermatology: Sparkles,
  ent: Ear,
  neurology: Brain,
  gastroenterology: Activity,
  ophthalmology: Eye,
  dental: Smile,
  psychiatry: UserRoundCheck,
  diabetology: Syringe,
  urology: Droplets,
  pulmonology: Wind,
  oncology: Ribbon,
};

const THEME_MAP: Record<DepartmentSlug, Icon3DTheme> = {
  cardiology: 'coral',
  pediatrics: 'sky',
  gynecology: 'rose',
  general_physician: 'teal',
  orthopedics: 'orange',
  dermatology: 'violet',
  ent: 'indigo',
  neurology: 'violet',
  gastroenterology: 'amber',
  ophthalmology: 'cyan',
  dental: 'cyan',
  psychiatry: 'emerald',
  diabetology: 'lime',
  urology: 'teal',
  pulmonology: 'sky',
  oncology: 'pink',
};

interface DepartmentIconProps {
  department: MedicalDepartment;
  size?: 'sm' | 'md' | 'lg';
  showOnlineDot?: boolean;
}

export function DepartmentIcon({
  department,
  size = 'md',
  showOnlineDot = true,
}: DepartmentIconProps) {
  const Icon = ICON_MAP[department.id] || Stethoscope;
  const theme = THEME_MAP[department.id] || 'teal';

  return (
    <Medical3DIcon
      icon={Icon}
      theme={theme}
      size={size}
      showOnlineDot={showOnlineDot}
    />
  );
}
