import { AlertCircle, Bookmark, Home, MapPin, Pill } from 'lucide-react';
import type { UIStrings } from '../i18n/translations';
import type { LanguageCode } from '../types/healthcare';
import type { ActiveTab } from './Header';

interface AndroidBottomNavProps {
  activeTab: ActiveTab;
  isMedicineActive: boolean;
  onSelectHome: () => void;
  onSelectMedicines: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenEmergency: () => void;
  savedCount: number;
  lang: LanguageCode;
  t: UIStrings;
}

export function AndroidBottomNav({
  activeTab,
  isMedicineActive,
  onSelectHome,
  onSelectMedicines,
  onSelectTab,
  onOpenEmergency,
  savedCount,
  lang,
  t,
}: AndroidBottomNavProps) {
  const homeLabel = lang === 'bn' ? 'হোম' : lang === 'hi' ? 'होम' : 'Home';
  const medLabel = lang === 'bn' ? 'ওষুধ' : lang === 'hi' ? 'दवाइयाँ' : 'Medicines';
  const savedLabel = lang === 'bn' ? 'সেভড' : lang === 'hi' ? 'सेव्ड' : 'Saved';
  const mapLabel = lang === 'bn' ? 'ম্যাপ' : lang === 'hi' ? 'मैप' : 'Map';

  const isHomeActive = activeTab === 'directory' && !isMedicineActive;

  return (
    <nav
      aria-label="Android Bottom Navigation"
      className="fixed bottom-0 inset-x-0 w-full z-40 bg-white/98 backdrop-blur-md border-t border-blue-100 shadow-[0_-4px_18px_rgba(29,78,216,0.08)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="dk-app-inner grid grid-cols-5 h-16 px-1">
        <button
          type="button"
          onClick={onSelectHome}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
            isHomeActive ? 'text-blue-800' : 'text-slate-600'
          }`}
        >
          <span
            className={`px-3 py-1 rounded-2xl flex items-center justify-center transition-colors ${
              isHomeActive ? 'bg-blue-100 text-blue-900' : 'bg-transparent'
            }`}
          >
            <Home className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="truncate max-w-[68px]">{homeLabel}</span>
        </button>

        <button
          type="button"
          onClick={onSelectMedicines}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
            activeTab === 'directory' && isMedicineActive ? 'text-blue-800' : 'text-slate-600'
          }`}
        >
          <span
            className={`px-3 py-1 rounded-2xl flex items-center justify-center transition-colors ${
              activeTab === 'directory' && isMedicineActive
                ? 'bg-blue-100 text-blue-900'
                : 'bg-transparent'
            }`}
          >
            <Pill className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="truncate max-w-[68px]">{medLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('saved')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
            activeTab === 'saved' ? 'text-blue-800' : 'text-slate-600'
          }`}
        >
          <span
            className={`px-2.5 py-1 rounded-2xl flex items-center justify-center transition-colors ${
              activeTab === 'saved' ? 'bg-blue-100 text-blue-900' : 'bg-transparent'
            }`}
          >
            <Bookmark className="w-5 h-5" aria-hidden="true" />
            {savedCount > 0 && (
              <span className="ml-0.5 font-mono text-[10px] font-extrabold text-blue-900">
                {savedCount}
              </span>
            )}
          </span>
          <span className="truncate max-w-[68px]">{savedLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('map')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
            activeTab === 'map' ? 'text-blue-800' : 'text-slate-600'
          }`}
        >
          <span
            className={`px-3 py-1 rounded-2xl flex items-center justify-center transition-colors ${
              activeTab === 'map' ? 'bg-blue-100 text-blue-900' : 'bg-transparent'
            }`}
          >
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="truncate max-w-[68px]">{mapLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenEmergency}
          aria-label={t.emergencyButton}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-red-700 transition-transform active:scale-95 cursor-pointer"
        >
          <span className="px-3 py-1 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-xs">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="truncate max-w-[68px]">SOS</span>
        </button>
      </div>
    </nav>
  );
}
