import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { playIntroMelody, stopIntroMelody } from '../lib/introAudio';
import type { LanguageCode } from '../types/healthcare';
import { BrandLogo } from './BrandLogo';

interface IntroSplashScreenProps {
  lang: LanguageCode;
  onComplete: () => void;
}

const SPLASH_COPY: Record<
  LanguageCode,
  {
    taglineEn: string;
    taglineSub: string;
    tapForSound: string;
    soundOn: string;
    soundOff: string;
    skip: string;
  }
> = {
  en: {
    taglineEn: 'Find Doctors and Medicines Near You',
    taglineSub: 'আপনার কাছের ডাক্তার ও ওষুধ খুঁজুন · Live Queue & AI Care',
    tapForSound: 'Tap for Sound',
    soundOn: 'Health Audio',
    soundOff: 'Muted',
    skip: 'Skip',
  },
  bn: {
    taglineEn: 'Find Doctors and Medicines Near You',
    taglineSub: 'আপনার কাছের ডাক্তার ও ওষুধ খুঁজুন · লাইভ সিরিয়াল ও AI কেয়ার',
    tapForSound: 'সাউন্ড চালু করুন',
    soundOn: 'হেলথ সাউন্ড',
    soundOff: 'মিউট',
    skip: 'স্কিপ',
  },
  hi: {
    taglineEn: 'Find Doctors and Medicines Near You',
    taglineSub: 'अपने नज़दीकी डॉक्टर और दवाइयाँ खोजें',
    tapForSound: 'साउंड ऑन करें',
    soundOn: 'हेल्थ साउंड',
    soundOff: 'म्यूट',
    skip: 'स्किप',
  },
};

export function IntroSplashScreen({ lang, onComplete }: IntroSplashScreenProps) {
  const c = SPLASH_COPY[lang];
  const [exiting, setExiting] = useState(false);
  const [audioState, setAudioState] = useState<'idle' | 'playing' | 'blocked' | 'muted'>('idle');
  const onCompleteRef = useRef(onComplete);
  const finishTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const triggerExit = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExiting(true);
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    exitTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 280);
  }, []);

  const scheduleAutoFinish = useCallback(
    (delayMs: number) => {
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = window.setTimeout(() => {
        triggerExit();
      }, delayMs);
    },
    [triggerExit]
  );

  useEffect(() => {
    let active = true;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    scheduleAutoFinish(prefersReduced ? 1100 : 2500);

    playIntroMelody(false).then((status) => {
      if (!active) return;
      setAudioState(status);
    });

    return () => {
      active = false;
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      stopIntroMelody();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleSound = async () => {
    if (audioState === 'playing') {
      stopIntroMelody();
      setAudioState('muted');
      return;
    }
    const status = await playIntroMelody(true);
    setAudioState(status);
    if (status === 'playing' && !completedRef.current) {
      scheduleAutoFinish(2400);
    }
  };

  const handleSkip = () => {
    stopIntroMelody();
    triggerExit();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="DocRxFind — Find Doctors and Medicines Near You"
      onClick={() => {
        if (audioState === 'blocked') {
          void handleToggleSound();
        }
      }}
      className={`fixed inset-0 z-[100] flex items-stretch justify-center bg-[#00695C] transition-opacity duration-300 ease-out select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`relative w-full h-full flex flex-col items-center justify-between px-5 py-6 bg-gradient-to-br from-[#005B50] via-[#00796B] to-[#00897B] text-white overflow-hidden transition-transform duration-300 ease-out ${
          exiting ? 'scale-[1.02]' : 'scale-100'
        }`}
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Subtle ambient wellness glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-white/15 blur-3xl"
        />

        {/* Top Controls: Sound & Skip */}
        <div className="relative z-10 w-full max-w-md flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void handleToggleSound();
            }}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              audioState === 'blocked'
                ? 'bg-white text-[#00695C] border-white hover:bg-teal-50'
                : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
            }`}
          >
            {audioState === 'muted' ? (
              <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {audioState === 'blocked'
                ? c.tapForSound
                : audioState === 'muted'
                ? c.soundOff
                : c.soundOn}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSkip();
            }}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            {c.skip}
          </button>
        </div>

        {/* Center Official DocRxFind Logo + ECG Pulse + Wordmark + Tagline */}
        <div className="relative z-10 flex flex-col items-center text-center w-full my-auto px-3">
          <div className="dk-splash-emblem relative mb-5">
            <BrandLogo size="lg" className="ring-4 ring-white/40" />
          </div>

          {/* Smooth Healthcare ECG Heartbeat Line */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 34"
            className="w-44 h-8 mb-3 overflow-visible"
            fill="none"
          >
            <path
              d="M4 18 H48 L57 18 L63 8 L71 29 L79 4 L87 24 L93 18 H176"
              stroke="rgba(255, 255, 255, 0.25)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 18 H48 L57 18 L63 8 L71 29 L79 4 L87 24 L93 18 H176"
              stroke="#ffffff"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="dk-ecg-line"
            />
          </svg>

          <h1 className="dk-splash-title text-4xl font-extrabold tracking-tight leading-none">
            <span className="text-white">Doc</span>
            <span className="text-cyan-200">Rx</span>
            <span className="text-white">Find</span>
          </h1>

          <p className="dk-splash-sub mt-3 text-sm sm:text-base font-bold text-white tracking-wide">
            {c.taglineEn}
          </p>
          <p className="dk-splash-sub mt-1 text-xs font-medium text-teal-100/95">
            {c.taglineSub}
          </p>
        </div>

        {/* Minimal bottom progress accent bar */}
        <div className="relative z-10 w-40 h-1 rounded-full bg-white/20 overflow-hidden">
          <div className="dk-splash-bar h-full w-full rounded-full bg-gradient-to-r from-white to-cyan-200" />
        </div>
      </div>
    </div>
  );
}
