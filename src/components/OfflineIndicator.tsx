import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { UIStrings } from '../i18n/translations';

interface OfflineIndicatorProps {
  t: UIStrings;
}

export function OfflineIndicator({ t }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2.5"
    >
      <div className="w-full flex items-center justify-center gap-2 text-xs font-medium">
        <WifiOff className="w-4 h-4 text-amber-900 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-bold">{t.offlineBannerTitle}:</strong> {t.offlineBannerSubtitle}
        </span>
      </div>
    </div>
  );
}
