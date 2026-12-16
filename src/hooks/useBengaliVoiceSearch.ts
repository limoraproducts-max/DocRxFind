import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlt {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlt;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/**
 * Reusable Bengali Voice Search hook using the browser Web Speech API (`bn-BD` / `bn-IN`).
 * Allows patients to speak naturally in Bengali (e.g., "শিশু বিশেষজ্ঞ", "চোখের ডাক্তার").
 */
export function useBengaliVoiceSearch(onTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'bn-IN' | 'bn-BD'>('bn-IN');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
    };
  }, []);

  const toggleVoiceSearch = useCallback(() => {
    setVoiceError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(
        'আপনার ব্রাউজারে ভয়েস সার্চ সাপোর্ট নেই। অনুগ্রহ করে সার্চ বারে বাংলা বা ইংরেজিতে লিখুন।'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = voiceLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) {
          onTranscriptRef.current(spoken);
        }
      };

      rec.onerror = () => {
        setIsListening(false);
        setVoiceError(
          'মাইক্রোফোন শোনা যায়নি। ব্রাউজারে মাইক্রোফোন অনুমতি দিন অথবা সরাসরি টাইপ করুন।'
        );
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceError('ভয়েস সার্চ চালু করা যায়নি। অনুগ্রহ করে টাইপ করে খুঁজুন।');
    }
  }, [isListening, voiceLang]);

  const cycleVoiceDialect = useCallback(() => {
    setVoiceLang((prev) => (prev === 'bn-IN' ? 'bn-BD' : 'bn-IN'));
  }, []);

  return {
    isListening,
    voiceLang,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    toggleVoiceSearch,
    cycleVoiceDialect,
  };
}
