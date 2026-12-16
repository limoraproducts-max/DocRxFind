import {
  Bookmark,
  Info,
  LayoutDashboard,
  LogOut,
  MapPin,
  PhoneCall,
  Search,
  X,
} from 'lucide-react';
import type { UIStrings } from '../i18n/translations';
import type { UserProfile } from '../types/healthcare';
import type { ActiveTab } from './Header';

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  profile: UserProfile;
  userEmail: string | null;
  onSignOut: () => void;
  t: UIStrings;
}

export function SideDrawer({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  profile,
  userEmail,
  onSignOut,
  t,
}: SideDrawerProps) {
  if (!isOpen) return null;

  const primaryMenu: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'directory', label: t.navDirectory, icon: Search },
    { id: 'saved', label: t.navSaved, icon: Bookmark, badge: profile.savedProviderIds.length },
    { id: 'map', label: t.navMap, icon: MapPin },
    { id: 'contact', label: t.navContactUs, icon: PhoneCall },
    { id: 'about', label: t.navAbout, icon: Info },
  ];

  const handleNavigate = (tab: ActiveTab) => {
    onSelectTab(tab);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Side Menu"
      className="fixed inset-0 z-50 flex overflow-hidden"
    >
      {/* Backdrop inside Android app frame */}
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs cursor-pointer"
      />

      {/* Left Slide-Over Android Navigation Drawer */}
      <aside className="relative z-10 w-[82%] max-w-[320px] bg-white h-full shadow-2xl border-r border-slate-200 flex flex-col">
        {/* Brand & Close */}
        <div className="px-5 py-4 bg-blue-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl overflow-hidden bg-white shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/image_1f8429b1_6758b084.jpg"
                alt="Doctors Khoj"
                className="w-full h-full object-cover translate-y-[9%] scale-[2.15]"
              />
            </span>
            <div className="min-w-0">
              <p className="font-extrabold text-base leading-tight truncate">{t.brandName}</p>
              <p className="text-xs text-blue-100 truncate">
                {profile.fullName}
                {profile.age ? ` · ${profile.age} yrs` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Registered Patient Quick Info */}
        <div className="px-5 py-3.5 bg-blue-50/70 border-b border-blue-100 text-xs sm:text-sm space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900 truncate">
              {profile.mobileNumber || userEmail || profile.fullName}
            </span>
            <span className="font-mono font-extrabold text-red-700 shrink-0">
              {profile.bloodGroup}
            </span>
          </div>
          {profile.hasHealthIssue && profile.healthIssueDetails && (
            <p className="text-xs text-blue-900 line-clamp-1">
              {t.dashboardHealthStatus}: {profile.healthIssueDetails}
            </p>
          )}
        </div>

        {/* Navigation Links: Dashboard, Directory, Saved, Map, Contact Us, About */}
        <nav aria-label="Side Navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
          {primaryMenu.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full min-h-[48px] px-4 rounded-xl text-base font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-800 text-white shadow-xs'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-blue-800'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`font-mono text-xs font-extrabold tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-blue-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sign Out Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-800 text-slate-800 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.signOutLabel}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
