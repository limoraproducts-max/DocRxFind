import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Coins,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  formatAuthError,
  rewardsRefreshUser,
  rewardsResendVerification,
  rewardsSignInWithEmail,
  rewardsSignInWithGoogle,
  rewardsSignOut,
  rewardsSignUpWithEmail,
} from '../../services/rewardsService';

interface RewardsAuthCardProps {
  darkMode: boolean;
  /** When signed in with email/password but email is not yet verified */
  unverifiedUser?: User | null;
  onAuthSuccess?: () => void;
}

export function RewardsAuthCard({
  darkMode,
  unverifiedUser,
  onAuthSuccess,
}: RewardsAuthCardProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#E2E8F0] text-slate-900';

  const inputClass = darkMode
    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500 focus:border-teal-400'
    : 'bg-[#F5F7F8] border-[#E2E8F0] text-slate-900 placeholder:text-slate-400 focus:border-[#00897B]';

  const subTextClass = darkMode ? 'text-slate-400' : 'text-slate-500';

  if (unverifiedUser) {
    const handleCheckVerified = async () => {
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const verified = await rewardsRefreshUser(unverifiedUser);
        if (verified) {
          setNotice('Email verified! Opening your loyalty wallet...');
          onAuthSuccess?.();
        } else {
          setError('Email is not verified yet. Please click the link we sent to your inbox, then tap Refresh.');
        }
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    const handleResend = async () => {
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        await rewardsResendVerification(unverifiedUser);
        setNotice(`Verification link re-sent to ${unverifiedUser.email}. Check Spam/Junk if needed.`);
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    const handleGoogleUpgrade = async () => {
      setBusy(true);
      setError(null);
      try {
        await rewardsSignInWithGoogle();
        onAuthSuccess?.();
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className={`rounded-3xl border shadow-sm p-6 space-y-5 ${cardClass}`}>
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <MailCheck className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-extrabold">Verify Your Email / ইমেইল ভেরিফাই করুন</h2>
          <p className={`text-xs leading-relaxed max-w-sm ${subTextClass}`}>
            To protect your wallet and prevent fake accounts, please verify{' '}
            <span className="font-bold text-[#00897B]">{unverifiedUser.email}</span> using the link sent to your inbox.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-500 space-y-2">
            <p className="leading-relaxed">{error}</p>
            {error.includes('Domain not authorized') && typeof window !== 'undefined' && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(window.location.hostname);
                  setNotice(`Copied domain: ${window.location.hostname}`);
                }}
                className="min-h-[34px] px-3 rounded-lg bg-rose-500 text-white text-[11px] font-extrabold cursor-pointer"
              >
                Copy Domain ({window.location.hostname})
              </button>
            )}
          </div>
        )}
        {notice && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 text-xs font-semibold text-emerald-500 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCheckVerified()}
            className="w-full min-h-[46px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>I Verified — Refresh Wallet</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleResend()}
            className={`w-full min-h-[44px] rounded-2xl border text-xs font-extrabold cursor-pointer transition-colors ${
              darkMode
                ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                : 'border-[#E2E8F0] hover:bg-slate-50 text-slate-700'
            }`}
          >
            Resend Verification Email
          </button>

          <div className="relative py-1 flex items-center">
            <div className={`flex-1 border-t ${darkMode ? 'border-slate-800' : 'border-slate-200'}`} />
            <span className={`px-3 text-[11px] font-bold uppercase ${subTextClass}`}>or instant access</span>
            <div className={`flex-1 border-t ${darkMode ? 'border-slate-800' : 'border-slate-200'}`} />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleUpgrade()}
            className={`w-full min-h-[44px] rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              darkMode
                ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#00897B]" />
            <span>Continue with Verified Google Sign-In</span>
          </button>

          <button
            type="button"
            onClick={() => void rewardsSignOut()}
            className={`w-full py-2 text-xs font-bold cursor-pointer ${subTextClass} hover:underline`}
          >
            Sign Out / Use Different Email
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await rewardsSignInWithEmail(email, password);
        onAuthSuccess?.();
      } else {
        await rewardsSignUpWithEmail(fullName, email, password);
        setNotice('Account created! Please check your email inbox to verify your account.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await rewardsSignInWithGoogle();
      onAuthSuccess?.();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`rounded-3xl border shadow-sm overflow-hidden ${cardClass}`}>
      <div className="bg-gradient-to-br from-[#00796B] via-[#00897B] to-emerald-600 p-6 text-white space-y-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-extrabold">
          <Coins className="w-3.5 h-3.5 text-amber-300" />
          <span>DocRxFind Loyalty Club</span>
        </div>
        <h2 className="text-xl font-extrabold leading-tight">
          Daily Loyalty &amp; Mini-Task Hub
        </h2>
        <p className="text-xs text-teal-50/95 leading-relaxed">
          প্রতিদিন সহজ মিনি-টাস্ক সম্পন্ন করে কয়েন জমান (১০০ কয়েন = ₹১.০০)। ₹১০০ হলেই UPI, Paytm, ব্যাংক বা PayPal-এ উইথড্র করুন।
        </p>
      </div>

      <div className="p-5 space-y-4">
        <div
          className={`grid grid-cols-2 p-1 rounded-2xl ${
            darkMode ? 'bg-slate-950' : 'bg-[#F5F7F8]'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-[#00897B] text-white shadow-sm'
                : subTextClass
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login / লগইন</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`min-h-[40px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'signup'
                ? 'bg-[#00897B] text-white shadow-sm'
                : subTextClass
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Sign Up / সাইন আপ</span>
          </button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogle()}
          className={`w-full min-h-[46px] rounded-2xl border text-sm font-extrabold flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60 ${
            darkMode
              ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-white'
              : 'bg-white border-slate-300 hover:bg-slate-50 text-slate-800 shadow-xs'
          }`}
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>Continue with Google (Recommended)</span>
        </button>

        <div className="flex items-center gap-3">
          <div className={`flex-1 h-px ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
          <span className={`text-[11px] font-bold uppercase tracking-wide ${subTextClass}`}>
            or email
          </span>
          <div className={`flex-1 h-px ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${subTextClass}`}>
                Full Name / আপনার নাম
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Subrata Chatterjee"
                required
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
              />
            </div>
          )}

          <div>
            <label className={`block text-[11px] font-bold mb-1 ${subTextClass}`}>
              Email Address / ইমেইল
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-[11px] font-bold mb-1 ${subTextClass}`}>
              Password / পাসওয়ার্ড
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
                className={`w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border text-sm outline-none transition-colors ${inputClass}`}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-semibold text-rose-500 space-y-2">
              <p className="leading-relaxed">{error}</p>
              {error.includes('Domain not authorized') && typeof window !== 'undefined' && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(window.location.hostname);
                    setNotice(`Copied domain: ${window.location.hostname}`);
                  }}
                  className="min-h-[34px] px-3 rounded-lg bg-rose-500 text-white text-[11px] font-extrabold cursor-pointer"
                >
                  Copy Domain ({window.location.hostname})
                </button>
              )}
            </div>
          )}
          {notice && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 text-xs font-semibold text-emerald-500">
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-2xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'login' ? 'Sign In to Wallet' : 'Create Free Wallet Account'}</span>
          </button>
        </form>

        <div
          className={`rounded-xl px-3 py-2.5 flex items-center gap-2 text-[11px] font-semibold ${
            darkMode ? 'bg-slate-950 text-slate-400' : 'bg-[#E0F2F1]/60 text-[#00695C]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Free Firebase Security · Coins &amp; payouts sync safely across devices</span>
        </div>
      </div>
    </div>
  );
}
