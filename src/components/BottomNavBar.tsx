import {
  AlertCircle,
  Bot,
  FolderHeart,
  Home,
  Ticket,
} from 'lucide-react';

export type MainTabId = 'home' | 'ai_assistant' | 'my_bookings' | 'health_locker';

interface BottomNavBarProps {
  activeTab: MainTabId;
  activeBookingCount: number;
  onSelectTab: (tab: MainTabId) => void;
  onOpenEmergencySos: () => void;
}

export function BottomNavBar({
  activeTab,
  activeBookingCount,
  onSelectTab,
  onOpenEmergencySos,
}: BottomNavBarProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E2E8F0] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
    >
      <div className="dk-app-inner px-2 pt-1.5 grid grid-cols-5 items-end">
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'home'
              ? 'text-[#00897B] font-extrabold'
              : 'text-slate-500 hover:text-slate-800 font-semibold'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-tight">Home</span>
          <span className="text-[9px] leading-none opacity-80">হোম</span>
        </button>

        {/* 2. AI Assistant */}
        <button
          type="button"
          onClick={() => onSelectTab('ai_assistant')}
          className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'ai_assistant'
              ? 'text-[#00897B] font-extrabold'
              : 'text-slate-500 hover:text-slate-800 font-semibold'
          }`}
        >
          <Bot className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-tight">AI Doctor</span>
          <span className="text-[9px] leading-none opacity-80">AI ডাক্তার</span>
        </button>

        {/* 3. Center Red SOS / Emergency Button */}
        <div className="flex flex-col items-center justify-end -mt-5 pb-0.5">
          <button
            type="button"
            onClick={onOpenEmergencySos}
            aria-label="Emergency SOS Ambulance and Hospital Help"
            className="w-14 h-14 rounded-full bg-[#E53935] hover:bg-[#C62828] active:scale-95 text-white shadow-[0_6px_18px_rgba(229,57,53,0.45)] ring-4 ring-white flex flex-col items-center justify-center transition-all cursor-pointer"
          >
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-black tracking-wide leading-none mt-0.5">SOS</span>
          </button>
          <span className="text-[9px] font-extrabold text-[#E53935] mt-1 leading-none">
            Emergency
          </span>
        </div>

        {/* 4. My Bookings */}
        <button
          type="button"
          onClick={() => onSelectTab('my_bookings')}
          className={`relative min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'my_bookings'
              ? 'text-[#00897B] font-extrabold'
              : 'text-slate-500 hover:text-slate-800 font-semibold'
          }`}
        >
          <span className="relative">
            <Ticket className="w-5 h-5" aria-hidden="true" />
            {activeBookingCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#00897B] text-white text-[9px] font-extrabold font-mono flex items-center justify-center">
                {activeBookingCount}
              </span>
            )}
          </span>
          <span className="text-[10px] leading-tight">My Bookings</span>
          <span className="text-[9px] leading-none opacity-80">সিরিয়াল</span>
        </button>

        {/* 5. Health Locker */}
        <button
          type="button"
          onClick={() => onSelectTab('health_locker')}
          className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'health_locker'
              ? 'text-[#00897B] font-extrabold'
              : 'text-slate-500 hover:text-slate-800 font-semibold'
          }`}
        >
          <FolderHeart className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] leading-tight">Health Locker</span>
          <span className="text-[9px] leading-none opacity-80">লকার</span>
        </button>
      </div>
    </nav>
  );
}
