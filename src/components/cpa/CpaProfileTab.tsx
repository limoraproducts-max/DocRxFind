import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Copy,
  LogOut,
  Shield,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { isAdminEmail } from '../../config/cpaConfig';
import type { CpaWallet } from '../../services/cpaService';
import { rewardsSignOut } from '../../services/rewardsService';

interface CpaProfileTabProps {
  user: User;
  wallet: CpaWallet;
  onOpenAdmin: () => void;
  onShowToast: (msg: string) => void;
}

export function CpaProfileTab({
  user,
  wallet,
  onOpenAdmin,
  onShowToast,
}: CpaProfileTabProps) {
  const [copied, setCopied] = useState(false);
  const isAdmin = Boolean(user.emailVerified && isAdminEmail(user.email));

  const copyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopied(true);
      onShowToast('Tracking UID copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onShowToast('Unable to copy automatically.');
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#0F2A56] text-white flex items-center justify-center shrink-0">
            <UserIcon className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-[#0F2A56] truncate">
              {wallet.displayName || user.displayName || 'Member'}
            </h2>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <div className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified Account</span>
            </div>
          </div>
        </div>

        {/* Copyable Firebase Tracking UID */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
            Your Automated Tracking ID (UID)
          </p>
          <div className="flex items-center justify-between gap-2">
            <code className="text-xs font-mono font-bold text-[#0F2A56] truncate">
              {user.uid}
            </code>
            <button
              type="button"
              onClick={() => void copyUid()}
              className="min-h-[34px] px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-[#0F2A56] inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">
            Used automatically when you open offerwalls or tasks so payouts credit to your wallet.
          </p>
        </div>

        {/* Trust Notice */}
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <p className="text-xs font-semibold text-emerald-900 leading-relaxed">
            All conversion credits are verified via secure server postbacks. Withdrawals open automatically at ₹100 via UPI, Paytm, NetBanking, or PayPal.
          </p>
        </div>

        {/* Admin Shortcut (Strictly Visible to Verified Admin Email) */}
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full min-h-[46px] rounded-2xl bg-[#0F2A56] hover:bg-[#1E3A8A] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Shield className="w-4 h-4 text-emerald-300" />
            <span>Open Admin Control Panel (/admin)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void rewardsSignOut()}
          className="w-full min-h-[44px] rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </section>
    </div>
  );
}
