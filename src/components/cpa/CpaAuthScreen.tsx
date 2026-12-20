import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Zap,
} from 'lucide-react';
import { CPA_CONFIG } from '../../config/cpaConfig';
import {
  formatAuthError,
  rewardsRefreshUser,
  rewardsResendVerification,
  rewardsSignInWithEmail,
  rewardsSignInWithGoogle,
  rewardsSignOut,
  rewardsSignUpWithEmail,
} from '../../services/rewardsService';

interface CpaAuthScreenProps {
  unverifiedUser?: User | null;
  onAuthSuccess?: () => void;
}

export function CpaAuthScreen({ unverifiedUser, onAuthSuccess }: CpaAuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (unverifiedUser) {
    const handleRefresh = async () => {
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const verified = await rewardsRefreshUser(unverifiedUser);
        if (verified) {
          onAuthSuccess?.();
        } else {
          setError('Email not verified yet. Open the link in your inbox, then tap Refresh.');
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
        setNotice(`Verification link sent to ${unverifiedUser.email}. Check Spam if needed.`);
      } catch (err) {
        setError(formatAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="min-h-dvh bg-[#F4F7FB] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-lg p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MailCheck className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F2A56]">Verify Your Email</h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              Please click the verification link sent to{' '}
              <span className="font-bold text-[#0F2A56]">{unverifiedUser.email}</span> to activate your automated INR wallet.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 space-y-2">
              <p>{error}</p>
              {error.includes('Domain not authorized') && typeof window !== 'undefined' && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(window.location.hostname);
                    setNotice(`Copied domain: ${window.location.hostname}`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  Copy Domain ({window.location.hostname})
                </button>
              )}
            </div>
          )}
          {notice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRefresh()}
              className="w-full min-h-[46px] rounded-2xl bg-[#0F2A56] hover:bg-[#1E3A8A] disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span>I Verified — Open Dashboard</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleResend()}
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void rewardsSignOut()}
              className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Sign Out / Change Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === 'signup' && fullName.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await rewardsSignInWithEmail(email, password);
        onAuthSuccess?.();
      } else {
        await rewardsSignUpWithEmail(fullName, email, password);
        setNotice('Account created! Please verify your email inbox to unlock your wallet.');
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
    <div className="min-h-dvh bg-[#F4F7FB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        {/* Fintech Hero Brand Block */}
        <div className="rounded-3xl bg-gradient-to-br from-[#0F2A56] via-[#173A73] to-[#059669] text-white p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight leading-none">
                  {CPA_CONFIG.APP_NAME}
                </h1>
                <p className="text-[11px] font-semibold text-blue-100 mt-0.5">
                  {CPA_CONFIG.APP_TAGLINE}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px] font-extrabold uppercase tracking-wide inline-flex items-center gap-1">
              <Zap className="w-3 h-3" /> Auto-Track
            </span>
          </div>

          <p className="text-xs text-blue-100/95 leading-relaxed">
            Complete verified app installs, surveys &amp; partner offers. Rewards credit automatically in real INR (₹) via S2S tracking — withdraw anytime from ₹100.
          </p>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="rounded-xl bg-white/10 py-2 px-1">
              <p className="text-xs font-black text-emerald-300">₹100</p>
              <p className="text-[10px] text-blue-100">Min Payout</p>
            </div>
            <div className="rounded-xl bg-white/10 py-2 px-1">
              <p className="text-xs font-black text-white">4+ Walls</p>
              <p className="text-[10px] text-blue-100">Live Offers</p>
            </div>
            <div className="rounded-xl bg-white/10 py-2 px-1">
              <p className="text-xs font-black text-white">UPI / Bank</p>
              <p className="text-[10px] text-blue-100">PayPal &amp; Paytm</p>
            </div>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[40px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'login'
                  ? 'bg-[#0F2A56] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[40px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mode === 'signup'
                  ? 'bg-[#0F2A56] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
            className="w-full min-h-[46px] rounded-2xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-extrabold flex items-center justify-center gap-2.5 shadow-xs cursor-pointer disabled:opacity-60"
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
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              or with email
            </span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            {mode === 'signup' && (
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#059669]"
              />
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#059669]"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                minLength={6}
                required
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#059669]"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 space-y-2">
                <p className="leading-relaxed">{error}</p>
                {error.includes('Domain not authorized') && typeof window !== 'undefined' && (
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(window.location.hostname);
                      setNotice(`Copied domain: ${window.location.hostname}`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Copy Domain ({window.location.hostname})
                  </button>
                )}
              </div>
            )}
            {notice && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[46px] rounded-2xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'login' ? 'Sign In' : 'Create Free Account'}</span>
            </button>
          </form>

          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 font-semibold pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Protected by Firebase Authentication</span>
          </p>
        </div>
      </div>
    </div>
  );
}
