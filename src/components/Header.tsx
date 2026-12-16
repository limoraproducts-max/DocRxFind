import { AlertCircle, Menu } from 'lucide-react';
import type { UIStrings } from '../i18n/translations';

export type ActiveTab =
  | 'directory'
  | 'dashboard'
  | 'saved'
  | 'map'
  | 'contact'
  | 'about';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenMenu: () => void;
  onOpenEmergency: () => void;
  savedCount: number;
  t: UIStrings;
}

export function Header({
  onSelectTab,
  onOpenMenu,
  onOpenEmergency,
  t,
}: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 w-full bg-blue-700 text-white border-b border-blue-800 shadow-xs"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="dk-app-inner px-3 h-14 flex items-center justify-between gap-2">
        {/* Android Navigation Drawer Button + App Emblem & Title */}
        <div className="inline-flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={t.menuLabel}
            className="min-h-[42px] min-w-[42px] rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('directory')}
            className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-white hover:text-blue-100 transition-colors min-w-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-xl overflow-hidden bg-white border border-white/80 shadow-xs shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/image_1f8429b1_6758b084.jpg"
                alt="Doctors Khoj Logo"
                className="w-full h-full object-cover translate-y-[9%] scale-[2.15]"
              />
            </span>
            <span className="truncate">
              {t.brandName === 'Doctors Khoj' ? (
                <>
                  <span className="text-white">Doctors </span>
                  <span className="text-blue-200">Khoj</span>
                </>
              ) : (
                t.brandName
              )}
            </span>
          </button>
        </div>

        {/* Sticky Android Top-Right Emergency SOS Action */}
        <button
          type="button"
          onClick={onOpenEmergency}
          aria-label={t.emergencyButton}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ring-1 ring-white/30 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>SOS</span>
        </button>
      </div>
    </header>
  );
}
