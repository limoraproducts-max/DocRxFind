import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { UIStrings } from '../i18n/translations';

interface PWAInstallButtonProps {
  t: UIStrings;
}

export function PWAInstallButton({ t }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  // Automatically hide once running inside the installed Android/iOS standalone app
  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
      >
        <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
        <span>{t.installAndroidApp}</span>
      </button>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end justify-center p-0"
        >
          <div className="dk-app-inner bg-white w-full rounded-t-3xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-blue-900 text-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl overflow-hidden bg-white shrink-0 flex items-center justify-center">
                  <img
                    src="/pwa-192x192.png"
                    alt="Doctors Khoj Android App Icon"
                    className="w-full h-full object-cover"
                  />
                </span>
                <div>
                  <h2 id="pwa-install-title" className="text-lg font-extrabold leading-tight">
                    {t.installModalTitle}
                  </h2>
                  <p className="text-xs text-blue-100 mt-0.5">Android PWA · Standalone App</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label={t.close}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {t.installModalSubtitle}
              </p>

              {/* Android Chrome / Edge Steps */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
                <p className="text-sm font-extrabold text-blue-950 flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
                  <span>{t.installAndroidStepsTitle}</span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-800 leading-relaxed">
                  <li>{t.installAndroidStep1}</li>
                  <li>{t.installAndroidStep2}</li>
                  <li>{t.installAndroidStep3}</li>
                </ol>
              </div>

              {/* PC / Laptop (Windows & Mac Chrome / Edge) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <p className="text-sm font-bold text-slate-900">
                  PC / Laptop (Chrome &amp; Edge)
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Click the install icon in the browser address bar (top-right) to use Doctors Khoj
                  as a fast standalone desktop app on Windows or Mac.
                </p>
              </div>

              {/* iOS Safari Steps */}
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  isIOS
                    ? 'border-blue-300 bg-blue-50/50'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <p className="text-sm font-bold text-slate-900">{t.installIosStepsTitle}</p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-slate-700 leading-relaxed">
                  <li>{t.installIosStep1}</li>
                  <li>{t.installIosStep2}</li>
                </ol>
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="w-full min-h-[48px] rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-base font-bold cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
