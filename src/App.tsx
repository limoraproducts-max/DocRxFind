import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { CpaAdminDashboard } from './components/cpa/CpaAdminDashboard';
import { CpaPlatformApp } from './components/cpa/CpaPlatformApp';

type RouteScreen = 'app' | 'admin';

function readRouteFromUrl(): RouteScreen {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  return path === '/admin' ? 'admin' : 'app';
}

export function App() {
  const [route, setRoute] = useState<RouteScreen>(() => readRouteFromUrl());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => setRoute(readRouteFromUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const navigate = useCallback((next: RouteScreen) => {
    setRoute(next);
    const target = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== target) {
      try {
        window.history.pushState({}, '', target);
      } catch {
        // ignore sandbox history errors
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((msg: string) => setToastMessage(msg), []);

  return (
    <div className="min-h-dvh w-full bg-[#F4F7FB] text-slate-900">
      {route === 'admin' ? (
        <CpaAdminDashboard onBack={() => navigate('app')} onShowToast={showToast} />
      ) : (
        <CpaPlatformApp
          onOpenAdmin={() => navigate('admin')}
          onShowToast={showToast}
        />
      )}

      {/* Non-intrusive Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 bottom-[86px] z-50 flex justify-center pointer-events-none"
        >
          <div className="pointer-events-auto max-w-md w-full bg-[#0F2A56] text-white rounded-2xl shadow-xl px-4 py-3 flex items-center justify-between gap-2.5 border border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <p className="text-xs font-bold leading-snug">{toastMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss notification"
              className="text-blue-200 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
