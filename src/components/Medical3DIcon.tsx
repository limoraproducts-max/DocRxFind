import type { LucideIcon } from 'lucide-react';

export type Icon3DTheme =
  | 'teal'
  | 'coral'
  | 'sky'
  | 'violet'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'indigo'
  | 'cyan'
  | 'orange'
  | 'pink'
  | 'lime';

interface ThemePalette {
  gradient: string;
  iconColor: string;
  shadow: string;
  ring: string;
}

const THEME_PALETTES: Record<Icon3DTheme, ThemePalette> = {
  teal: {
    gradient: 'linear-gradient(145deg, #E0F7F4 0%, #B2DFDB 55%, #80CBC4 100%)',
    iconColor: '#00695C',
    shadow: '0 8px 18px -6px rgba(0, 137, 123, 0.34), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(0, 137, 123, 0.18)',
  },
  coral: {
    gradient: 'linear-gradient(145deg, #FFF0F1 0%, #FFCDD2 58%, #EF9A9A 100%)',
    iconColor: '#C62828',
    shadow: '0 8px 18px -6px rgba(229, 57, 53, 0.34), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(229, 57, 53, 0.18)',
  },
  sky: {
    gradient: 'linear-gradient(145deg, #EDF7FF 0%, #BBDEFB 55%, #90CAF9 100%)',
    iconColor: '#1565C0',
    shadow: '0 8px 18px -6px rgba(25, 118, 210, 0.32), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(25, 118, 210, 0.18)',
  },
  violet: {
    gradient: 'linear-gradient(145deg, #F5EEFF 0%, #E1BEE7 58%, #CE93D8 100%)',
    iconColor: '#6A1B9A',
    shadow: '0 8px 18px -6px rgba(123, 31, 162, 0.32), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(123, 31, 162, 0.18)',
  },
  amber: {
    gradient: 'linear-gradient(145deg, #FFFBEB 0%, #FFE082 58%, #FFD54F 100%)',
    iconColor: '#B45309',
    shadow: '0 8px 18px -6px rgba(217, 119, 6, 0.32), inset 0 1.5px 2px rgba(255, 255, 255, 0.94)',
    ring: 'rgba(217, 119, 6, 0.2)',
  },
  emerald: {
    gradient: 'linear-gradient(145deg, #ECFDF5 0%, #A7F3D0 55%, #6EE7B7 100%)',
    iconColor: '#047857',
    shadow: '0 8px 18px -6px rgba(5, 150, 105, 0.32), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(5, 150, 105, 0.18)',
  },
  rose: {
    gradient: 'linear-gradient(145deg, #FFF1F5 0%, #F8BBD0 58%, #F48FB1 100%)',
    iconColor: '#AD1457',
    shadow: '0 8px 18px -6px rgba(194, 24, 91, 0.3), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(194, 24, 91, 0.18)',
  },
  indigo: {
    gradient: 'linear-gradient(145deg, #EEF2FF 0%, #C5CAE9 58%, #9FA8DA 100%)',
    iconColor: '#283593',
    shadow: '0 8px 18px -6px rgba(57, 73, 171, 0.3), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(57, 73, 171, 0.18)',
  },
  cyan: {
    gradient: 'linear-gradient(145deg, #ECFEFF 0%, #B2EBF2 58%, #80DEEA 100%)',
    iconColor: '#00838F',
    shadow: '0 8px 18px -6px rgba(0, 131, 143, 0.3), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(0, 131, 143, 0.18)',
  },
  orange: {
    gradient: 'linear-gradient(145deg, #FFF7ED 0%, #FFCC80 58%, #FFB74D 100%)',
    iconColor: '#C2410C',
    shadow: '0 8px 18px -6px rgba(234, 88, 12, 0.3), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(234, 88, 12, 0.18)',
  },
  pink: {
    gradient: 'linear-gradient(145deg, #FDF2F8 0%, #FBCFE8 58%, #F9A8D4 100%)',
    iconColor: '#BE185D',
    shadow: '0 8px 18px -6px rgba(219, 39, 119, 0.28), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(219, 39, 119, 0.18)',
  },
  lime: {
    gradient: 'linear-gradient(145deg, #F7FEE7 0%, #D9F99D 58%, #BEF264 100%)',
    iconColor: '#3F6212',
    shadow: '0 8px 18px -6px rgba(101, 163, 13, 0.28), inset 0 1.5px 2px rgba(255, 255, 255, 0.92)',
    ring: 'rgba(101, 163, 13, 0.18)',
  },
};

interface Medical3DIconProps {
  icon: LucideIcon;
  theme: Icon3DTheme;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showOnlineDot?: boolean;
  className?: string;
}

export function Medical3DIcon({
  icon: Icon,
  theme,
  size = 'md',
  showOnlineDot = false,
  className = '',
}: Medical3DIconProps) {
  const palette = THEME_PALETTES[theme];

  const boxClass =
    size === 'lg'
      ? 'w-14 h-14 rounded-[18px]'
      : size === 'sm'
      ? 'w-11 h-11 rounded-[14px]'
      : size === 'xs'
      ? 'w-9 h-9 rounded-[12px]'
      : 'w-12 h-12 rounded-[16px]';

  const iconClass =
    size === 'lg'
      ? 'w-6 h-6'
      : size === 'sm'
      ? 'w-5 h-5'
      : size === 'xs'
      ? 'w-4 h-4'
      : 'w-5 h-5';

  return (
    <div
      className={`relative ${boxClass} flex items-center justify-center shrink-0 ${className}`}
      style={{
        background: palette.gradient,
        boxShadow: palette.shadow,
        border: `1px solid ${palette.ring}`,
      }}
    >
      {/* Glassmorphic top specular sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-0.5 h-[44%] rounded-t-[inherit]"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.04) 100%)',
        }}
      />

      <Icon
        className={`relative z-10 ${iconClass} drop-shadow-[0_1px_1px_rgba(255,255,255,0.75)]`}
        style={{ color: palette.iconColor }}
        strokeWidth={2.2}
        aria-hidden="true"
      />

      {showOnlineDot && (
        <span
          title="Live / Available"
          className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white shadow-xs"
        />
      )}
    </div>
  );
}
