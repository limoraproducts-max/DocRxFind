import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import {
  getDepartmentById,
  type DepartmentSlug,
  type DistrictOption,
} from '../data/doctorsKhojData';
import { DepartmentIcon } from './DepartmentIcon';
import { Medical3DIcon } from './Medical3DIcon';

interface AiSymptomCheckerViewProps {
  selectedDistrict: DistrictOption;
  onTrackSearch?: (query: string) => void;
  onBack: () => void;
  onOpenDepartment: (deptId: DepartmentSlug) => void;
  onOpenEmergencySos: () => void;
}

interface SymptomMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  replyBn?: string;
  replyEn?: string;
  recommendedDepartmentId?: DepartmentSlug;
  urgency?: 'routine' | 'soon' | 'emergency';
  homeCareTipsBn?: string[];
  redFlagsBn?: string[];
  error?: string;
}

const QUICK_SYMPTOMS = [
  {
    labelEn: 'Fever & Body Ache (3 days)',
    labelBn: '৩ দিন ধরে জ্বর ও গা ব্যথা',
    prompt: 'গত ৩ দিন ধরে জ্বর (১০১°F), গা ব্যথা ও দুর্বলতা লাগছে। কোন বিভাগের ডাক্তার দেখাবো?',
  },
  {
    labelEn: 'Chest Tightness & High BP',
    labelBn: 'বুকে চাপ ও ব্লাড প্রেসার বেশি',
    prompt: 'হালকা বুকে চাপ অনুভব করছি আর ব্লাড প্রেসার ১৫০/৯৫ এসেছে। আমার কী করা উচিত?',
  },
  {
    labelEn: 'Child Cough & Cold',
    labelBn: 'বাচ্চার কাশি ও সর্দি',
    prompt: 'আমার ৫ বছরের বাচ্চার দুদিন ধরে সর্দি-কাশি ও হালকা জ্বর আছে।',
  },
  {
    labelEn: 'Acidity & Upper Stomach Pain',
    labelBn: 'গ্যাস, অম্বল ও পেটের উপরের দিকে ব্যথা',
    prompt: 'খাওয়ার পর খুব গ্যাস-অম্বল আর পেটের উপরের দিকে জ্বালা করছে।',
  },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

export function AiSymptomCheckerView({
  selectedDistrict,
  onTrackSearch,
  onBack,
  onOpenDepartment,
  onOpenEmergencySos,
}: AiSymptomCheckerViewProps) {
  const [messages, setMessages] = useState<SymptomMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      replyBn:
        'নমস্কার! আমি AI ডাক্তার বাবু। আপনার বা পরিবারের কারও শারীরিক লক্ষণ বাংলায় বা ইংরেজিতে লিখে বা মাইকে বলুন — আমি সঠিক চিকিৎসা বিভাগ ও প্রাথমিক করণীয় জানিয়ে দেব।',
      replyEn:
        'Hello! I am AI Doctor Babu. Type or speak your symptoms in Bengali or English, and I will guide you to the right specialist department and safe next steps.',
      recommendedDepartmentId: 'general_physician',
      urgency: 'routine',
      homeCareTipsBn: [
        'লক্ষণ কত দিন ধরে আছে ও বয়স জানালে আরও সঠিক পরামর্শ পাবেন।',
      ],
      redFlagsBn: [],
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'bn-IN' | 'en-IN'>('bn-IN');
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const endOfChatRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
    };
  }, []);

  const handleToggleVoice = () => {
    setVoiceNotice(null);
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
      setVoiceNotice(
        'Voice input is not supported in this browser. Please type your symptoms in Bengali or English.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = voiceLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNotice(
          'Could not capture microphone audio. Please allow microphone permission or type below.'
        );
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceNotice('Voice microphone could not start right now. Please type your symptoms.');
    }
  };

  const handleSend = async (overrideText?: string) => {
    const cleanText = (overrideText ?? inputText).trim();
    if (!cleanText || sending) return;
    onTrackSearch?.(cleanText);

    const userMsg: SymptomMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanText,
    };

    const historyPayload = messages
      .filter((m) => !m.error)
      .slice(-6)
      .map((m) => ({
        role: m.role,
        text: m.role === 'user' ? m.text || '' : `${m.replyEn || ''} ${m.replyBn || ''}`.trim(),
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInputText('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/symptom-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleanText,
          history: historyPayload,
          district: selectedDistrict.nameEn,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        replyBn?: string;
        replyEn?: string;
        recommendedDepartmentId?: DepartmentSlug;
        urgency?: 'routine' | 'soon' | 'emergency';
        homeCareTipsBn?: string[];
        redFlagsBn?: string[];
      };

      if (!res.ok) {
        throw new Error(data.error || 'Could not reach AI ডাক্তার বাবু right now.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          replyBn: data.replyBn,
          replyEn: data.replyEn,
          recommendedDepartmentId: data.recommendedDepartmentId || 'general_physician',
          urgency: data.urgency || 'routine',
          homeCareTipsBn: data.homeCareTipsBn || [],
          redFlagsBn: data.redFlagsBn || [],
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to connect to AI symptom checker.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          error: message,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-76px)] flex flex-col">
      {/* Teal Green (#00897B) Sticky Top Bar */}
      <header
        className="sticky top-0 z-30 bg-[#00897B] text-white shadow-sm"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner px-4 pb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                AI Symptom Checker | AI ডাক্তার বাবু
              </h1>
              <p className="text-xs font-semibold text-teal-100 truncate">
                Bengali &amp; English Triage · {selectedDistrict.nameEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVoiceLang((prev) => (prev === 'bn-IN' ? 'en-IN' : 'bn-IN'))}
            className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
          >
            Voice: {voiceLang === 'bn-IN' ? 'বাংলা' : 'EN'}
          </button>
        </div>
      </header>

      {/* Chat Stream */}
      <div className="flex-1 dk-app-inner px-4 pt-4 pb-4 space-y-4">
        {/* Quick Symptom Starters */}
        <section className="space-y-2">
          <p className="text-xs font-bold text-slate-500">
            Common Symptoms — Tap to Ask (সাধারণ লক্ষণ — ট্যাপ করুন):
          </p>
          <div className="flex items-center gap-2 overflow-x-auto dk-no-scrollbar pb-1">
            {QUICK_SYMPTOMS.map((item) => (
              <button
                key={item.labelEn}
                type="button"
                disabled={sending}
                onClick={() => handleSend(item.prompt)}
                className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#00897B] text-left shrink-0 transition-colors cursor-pointer"
              >
                <p className="text-xs font-extrabold text-slate-900 whitespace-nowrap">
                  {item.labelEn}
                </p>
                <p className="text-[11px] font-bold text-[#00897B] whitespace-nowrap">
                  {item.labelBn}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Messages */}
        <div className="space-y-3.5">
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-[#00897B] text-white px-4 py-3 shadow-xs">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-100 mb-1">
                      <User className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>You (আপনি)</span>
                    </div>
                    <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                  </div>
                </div>
              );
            }

            if (msg.error) {
              return (
                <div
                  key={msg.id}
                  className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-extrabold text-red-900">
                      AI Service Notice (সার্ভিস বার্তা)
                    </p>
                    <p className="text-xs font-medium text-red-800 leading-relaxed">{msg.error}</p>
                  </div>
                </div>
              );
            }

            const recDept = msg.recommendedDepartmentId
              ? getDepartmentById(msg.recommendedDepartmentId)
              : null;

            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div className="mt-0.5">
                  <Medical3DIcon icon={Bot} theme="violet" size="xs" showOnlineDot />
                </div>

                <div className="flex-1 min-w-0 bg-white rounded-2xl rounded-tl-md border border-[#E2E8F0] shadow-[0_2px_8px_rgba(15,23,42,0.04)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#00897B] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>AI ডাক্তার বাবু · Bilingual Triage</span>
                    </p>
                    <span
                      className={`text-[11px] font-extrabold ${
                        msg.urgency === 'emergency'
                          ? 'text-[#E53935]'
                          : msg.urgency === 'soon'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {msg.urgency === 'emergency'
                        ? 'Urgent / জরুরি'
                        : msg.urgency === 'soon'
                        ? 'Moderate / মাঝারি'
                        : 'Mild / হালকা'}
                    </span>
                  </div>

                  {/* Visual Severity Meter (Mild / Moderate / Urgent) */}
                  {msg.id !== 'welcome-msg' && (
                    <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-500">
                        <span>Severity Meter (তীব্রতা মাত্রা)</span>
                        <span
                          className={
                            msg.urgency === 'emergency'
                              ? 'text-[#E53935]'
                              : msg.urgency === 'soon'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }
                        >
                          {msg.urgency === 'emergency'
                            ? 'URGENT CARE'
                            : msg.urgency === 'soon'
                            ? 'MODERATE · CONSULT SOON'
                            : 'MILD · ROUTINE CARE'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <div
                          className={`h-2 rounded-full ${
                            msg.urgency === 'routine' ||
                            msg.urgency === 'soon' ||
                            msg.urgency === 'emergency'
                              ? 'bg-emerald-500'
                              : 'bg-slate-200'
                          }`}
                        />
                        <div
                          className={`h-2 rounded-full ${
                            msg.urgency === 'soon' || msg.urgency === 'emergency'
                              ? 'bg-amber-500'
                              : 'bg-slate-200'
                          }`}
                        />
                        <div
                          className={`h-2 rounded-full ${
                            msg.urgency === 'emergency' ? 'bg-[#E53935]' : 'bg-slate-200'
                          }`}
                        />
                      </div>
                      <div className="grid grid-cols-3 text-[10px] font-bold text-slate-500">
                        <span>Mild (হালকা)</span>
                        <span className="text-center">Moderate (মাঝারি)</span>
                        <span className="text-right">Urgent (জরুরি)</span>
                      </div>
                    </div>
                  )}

                  {/* Emergency Banner when high urgency detected */}
                  {msg.urgency === 'emergency' && (
                    <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
                        <p className="text-xs font-bold text-red-900">
                          Urgent symptoms detected — please seek immediate Emergency Care (জরুরি
                          বিভাগে যোগাযোগ করুন)।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenEmergencySos}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#E53935] hover:bg-[#C62828] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Open Emergency SOS
                      </button>
                    </div>
                  )}

                  {msg.replyBn && (
                    <p className="text-sm font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
                      {msg.replyBn}
                    </p>
                  )}

                  {msg.replyEn && (
                    <p className="text-xs font-medium text-slate-600 leading-relaxed pt-2 border-t border-slate-100 whitespace-pre-line">
                      {msg.replyEn}
                    </p>
                  )}

                  {msg.homeCareTipsBn && msg.homeCareTipsBn.length > 0 && (
                    <div className="rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] p-3 space-y-1.5">
                      <p className="text-[11px] font-extrabold text-[#00695C]">
                        Safe Care Tips (প্রাথমিক করণীয়):
                      </p>
                      <ul className="space-y-1">
                        {msg.homeCareTipsBn.map((tip, i) => (
                          <li
                            key={i}
                            className="text-xs font-medium text-slate-700 flex items-start gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#00897B] shrink-0 mt-0.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {msg.redFlagsBn && msg.redFlagsBn.length > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1">
                      <p className="text-[11px] font-extrabold text-amber-900 inline-flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Warning Signs (বিপদ সংকেত):</span>
                      </p>
                      <ul className="space-y-0.5">
                        {msg.redFlagsBn.map((flag, i) => (
                          <li key={i} className="text-xs font-semibold text-amber-950">
                            • {flag}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 1-Tap Recommended Specialist & Find Recommended Doctors Button */}
                  {recDept && msg.id !== 'welcome-msg' && (
                    <div className="pt-1 space-y-2">
                      <div className="rounded-xl bg-[#E0F2F1]/75 border border-[#80CBC4] p-3 space-y-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <DepartmentIcon department={recDept} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold text-[#00695C]">
                              Recommended Specialist (প্রস্তাবিত বিশেষজ্ঞ ডাক্তার)
                            </p>
                            <p className="text-sm font-extrabold text-slate-900 truncate">
                              {recDept.nameEn} | {recDept.nameBn}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenDepartment(recDept.id)}
                          className="w-full min-h-[46px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                        >
                          <span>
                            Find Recommended Doctors (প্রস্তাবিত ডাক্তার খুঁজুন)
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="text-[11px] font-medium text-slate-500 leading-snug">
                        Disclaimer: AI guidance is for preliminary awareness only and does not
                        replace a licensed doctor&apos;s diagnosis or prescription (এটি প্রাথমিক
                        তথ্যমাত্র — চূড়ান্ত চিকিৎসার জন্য ডাক্তারের পরামর্শ নিন)।
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#E0F2F1] text-[#00897B] flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-white rounded-2xl border border-[#E2E8F0] px-4 py-3 text-xs font-bold text-slate-600">
                AI ডাক্তার বাবু আপনার লক্ষণ বিশ্লেষণ করছেন... (Analyzing symptoms...)
              </div>
            </div>
          )}

          <div ref={endOfChatRef} />
        </div>

        {/* Medical Safety Disclaimer */}
        <p className="text-[11px] text-center font-medium text-slate-500 px-2">
          AI ডাক্তার বাবু প্রাথমিক নির্দেশনা দেয় — চূড়ান্ত রোগ নির্ণয় ও ওষুধের জন্য সর্বদা একজন
          যোগ্য চিকিৎসকের পরামর্শ নিন।
        </p>
      </div>

      {/* Composer Bar */}
      <div className="sticky bottom-[74px] z-20 bg-[#F5F7F8]/95 backdrop-blur-xs border-t border-[#E2E8F0] py-2.5">
        <div className="dk-app-inner px-4 space-y-1.5">
          {voiceNotice && (
            <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
              {voiceNotice}
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={isListening ? 'Stop voice input' : 'Start Bengali/English voice input'}
              className={`min-h-[46px] min-w-[46px] rounded-xl flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-[#E53935] border-[#E53935] text-white animate-pulse'
                  : 'bg-white border-[#E2E8F0] text-[#00897B] hover:border-[#00897B]'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isListening
                  ? `Listening (${voiceLang === 'bn-IN' ? 'বাংলা' : 'English'})...`
                  : 'আপনার লক্ষণ লিখুন (Type symptoms in Bengali or English)...'
              }
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-white border border-[#E2E8F0] focus:border-[#00897B] text-sm text-slate-900"
            />

            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              aria-label="Send symptoms"
              className="min-h-[46px] px-4 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
