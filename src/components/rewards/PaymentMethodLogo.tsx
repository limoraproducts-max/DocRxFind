import type { WithdrawalMethod } from '../../config/rewardsConfig';

interface PaymentMethodLogoProps {
  method: WithdrawalMethod;
  compact?: boolean;
}

/**
 * Clean, copyright-free custom inline vector badges styled with each
 * payment rail's recognizable color scheme for quick visual scanning.
 */
export function PaymentMethodLogo({ method, compact = false }: PaymentMethodLogoProps) {
  const heightClass = compact ? 'h-6' : 'h-7';

  if (method === 'upi') {
    return (
      <div
        className={`inline-flex items-center gap-1 px-2 rounded-lg bg-white border border-slate-200/90 shadow-xs shrink-0 ${heightClass}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} fill="none">
          <path d="M5 4.5L13 12L5 19.5L8.2 12L5 4.5Z" fill="#F57C00" />
          <path d="M11 4.5L19 12L11 19.5L14.2 12L11 4.5Z" fill="#2E7D32" />
        </svg>
        <span className="text-[11px] font-black tracking-tight text-slate-800 leading-none">
          UPI
        </span>
      </div>
    );
  }

  if (method === 'paytm') {
    return (
      <div
        className={`inline-flex items-center px-2 rounded-lg bg-white border border-slate-200/90 shadow-xs shrink-0 ${heightClass}`}
        aria-hidden="true"
      >
        <span className="text-[11px] font-black tracking-tight leading-none text-[#002970]">
          Pay
        </span>
        <span className="text-[11px] font-black tracking-tight leading-none text-[#00BAF2]">
          tm
        </span>
      </div>
    );
  }

  if (method === 'paypal') {
    return (
      <div
        className={`inline-flex items-center gap-1 px-2 rounded-lg bg-white border border-slate-200/90 shadow-xs shrink-0 ${heightClass}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} fill="none">
          <path
            d="M7.2 4.5H13.4C16.1 4.5 17.6 5.9 17.1 8.6C16.6 11.4 14.6 12.8 11.9 12.8H9.8L8.8 18.2H5.6L7.2 4.5Z"
            fill="#003087"
          />
          <path
            d="M10.1 7.6H15.3C17.6 7.6 18.9 8.8 18.5 11.2C18.1 13.7 16.3 15 13.9 15H12L11.2 19.6H8.4L10.1 7.6Z"
            fill="#009CDE"
            fillOpacity="0.92"
          />
        </svg>
        <span className="text-[11px] font-black tracking-tight leading-none">
          <span className="text-[#003087]">Pay</span>
          <span className="text-[#009CDE]">Pal</span>
        </span>
      </div>
    );
  }

  // bank / NetBanking
  return (
    <div
      className={`inline-flex items-center gap-1 px-2 rounded-lg bg-white border border-slate-200/90 shadow-xs shrink-0 ${heightClass}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} fill="none">
        <path d="M12 3.5L3.5 8V10H20.5V8L12 3.5Z" fill="#00695C" />
        <rect x="5.5" y="11" width="2.4" height="6.2" rx="0.5" fill="#00897B" />
        <rect x="10.8" y="11" width="2.4" height="6.2" rx="0.5" fill="#00897B" />
        <rect x="16.1" y="11" width="2.4" height="6.2" rx="0.5" fill="#00897B" />
        <rect x="3.5" y="18" width="17" height="2.4" rx="0.7" fill="#004D40" />
      </svg>
      <span className="text-[10px] font-black tracking-tight text-teal-900 leading-none">
        BANK
      </span>
    </div>
  );
}
