import { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  Droplets,
  FlaskConical,
  Hospital,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { getHospitalOwnership } from '../data/hospitalCostGuide';
import { pickText, type UIStrings } from '../i18n/translations';
import type { BloodGroup, HealthcareProvider, LanguageCode } from '../types/healthcare';

interface ProviderCardProps {
  provider: HealthcareProvider;
  lang: LanguageCode;
  t: UIStrings;
  userBloodGroup: BloodGroup;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onGetDirections: (provider: HealthcareProvider) => void;
  onOpenDetails: (provider: HealthcareProvider) => void;
}

export function ProviderCard({
  provider,
  lang,
  t,
  userBloodGroup,
  isSaved,
  onToggleSave,
  onGetDirections,
  onOpenDetails,
}: ProviderCardProps) {
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const name = pickText(provider.name, lang);
  const specialty = pickText(provider.specialty, lang);
  const address = pickText(provider.address, lang);
  const feeLabel = pickText(provider.feeLabel, lang);
  const primarySchedule = provider.visitingHours[0];
  const dialNumber = (provider.emergencyPhone || provider.phone || '').trim();
  const hasPhone = dialNumber.length >= 6;
  const cleanWaPhone = (provider.whatsapp || '').replace(/[^0-9]/g, '');
  const whatsappUrl = cleanWaPhone
    ? `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent(t.whatsappTemplate(name))}`
    : '';
  const mapsPlaceUrl =
    provider.googleMapsUri ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`;

  const matchingBloodStock = provider.bloodInventory?.find((b) => b.group === userBloodGroup);

  const handleCopy = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(dialNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const renderFallbackIcon = () => {
    if (provider.category === 'hospital') return <Hospital className="w-7 h-7 text-blue-800" />;
    if (provider.category === 'diagnostic') return <FlaskConical className="w-7 h-7 text-blue-800" />;
    if (provider.category === 'blood_bank') return <Droplets className="w-7 h-7 text-red-700" />;
    return <Stethoscope className="w-7 h-7 text-blue-800" />;
  };

  return (
    <article className="dk-card-perf bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors">
      <div className="space-y-4">
        {/* Top identity block — clean unboxed typography */}
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center border border-slate-200">
            {provider.imageUrl && !imgFailed ? (
              <img
                src={provider.imageUrl}
                alt={name}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              renderFallbackIcon()
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onOpenDetails(provider)}
                className="text-left text-lg sm:text-xl font-bold text-slate-900 hover:text-blue-800 transition-colors leading-snug cursor-pointer"
              >
                {name}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(provider.id)}
                aria-label={isSaved ? t.saved : t.save}
                aria-pressed={isSaved}
                className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-blue-700 text-blue-700' : ''}`} />
              </button>
            </div>

            {/* Clean unboxed metadata line with typographic dot separators */}
            <p className="text-sm sm:text-base font-medium text-blue-900 leading-snug">
              {specialty}
              {provider.experienceYears ? (
                <span className="text-slate-600 font-normal">
                  {' '}
                  · {provider.experienceYears} {t.yearsExp}
                </span>
              ) : null}
            </p>

            {provider.qualifications && (
              <p className="text-sm text-slate-600 leading-snug">{provider.qualifications}</p>
            )}

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-700 pt-0.5">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" aria-hidden="true" />
                {provider.rating.toFixed(1)}
              </span>
              <span className="text-slate-500 tabular-nums">
                ({provider.reviewCount} {t.verifiedReviews})
              </span>
              {provider.verified && (
                <>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-blue-800 font-medium">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    {t.verified}
                  </span>
                </>
              )}
            </div>
            {provider.category === 'hospital' && (() => {
              const isGovt = getHospitalOwnership(provider) === 'government';
              const beds = provider.bedAvailability;
              const hasConfirmedBeds =
                beds && beds.status !== 'call_to_confirm' && beds.generalTotal > 0;
              return (
                <p className="text-xs sm:text-sm font-semibold pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className={isGovt ? 'text-emerald-800' : 'text-indigo-800'}>
                    {isGovt
                      ? lang === 'bn'
                        ? 'সরকারি হাসপাতাল'
                        : lang === 'hi'
                        ? 'सरकारी अस्पताल'
                        : 'Government (Sarkari)'
                      : lang === 'bn'
                      ? 'বেসরকারি হাসপাতাল'
                      : lang === 'hi'
                      ? 'निजी अस्पताल'
                      : 'Private (Besarkari)'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  {hasConfirmedBeds && beds ? (
                    <span className="text-emerald-800 font-mono tabular-nums">
                      {lang === 'bn'
                        ? `বেড খালি: ${beds.generalAvailable} জেনারেল · ${beds.icuAvailable} আইসিইউ`
                        : lang === 'hi'
                        ? `खाली बेड: ${beds.generalAvailable} जनरल · ${beds.icuAvailable} आईसीयू`
                        : `Beds free: ${beds.generalAvailable} General · ${beds.icuAvailable} ICU`}
                    </span>
                  ) : (
                    <span className="text-slate-600">
                      {lang === 'bn'
                        ? 'বেড জানতে কল করুন'
                        : lang === 'hi'
                        ? 'बेड की पुष्टि हेतु कॉल करें'
                        : 'Call desk to confirm beds'}
                    </span>
                  )}
                </p>
              );
            })()}
          </div>
        </div>

        {/* Hairline separator + Scannable key facts */}
        <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm sm:text-base text-slate-700">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-slate-900 leading-snug">{address}</p>
              <p className="text-sm text-blue-800 font-semibold font-mono tabular-nums mt-0.5">
                {provider.distanceKm !== undefined ? `${provider.distanceKm.toFixed(1)} ${t.kmAway}` : ''}
                {provider.wheelchairAccessible ? ` · ${t.wheelchairFriendly}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <span className={`font-semibold ${provider.is24x7 ? 'text-red-700' : 'text-emerald-800'}`}>
                {provider.is24x7 ? t.open24x7 : t.openToday}
              </span>
              {primarySchedule && (
                <span className="text-slate-600">
                  {' '}
                  · {pickText(primarySchedule.days, lang)}: {primarySchedule.hours}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm sm:text-base">
            <div>
              <span className="text-slate-600">{feeLabel}: </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {provider.feeMin > 0
                  ? `₹${provider.feeMin}${provider.feeMax ? ` – ₹${provider.feeMax}` : ''}`
                  : 'Call to confirm'}
              </span>
            </div>

            {matchingBloodStock && (
              <div className="font-semibold text-red-700 font-mono tabular-nums">
                {userBloodGroup}: {matchingBloodStock.unitsAvailable} {t.unitsAvailable}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Direct Action Buttons — High Contrast, 48px+ Elderly-Friendly Hitboxes */}
      <div className="space-y-3 pt-1">
        {phoneRevealed && hasPhone && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-blue-800">{t.tapToDial}</p>
              <a
                href={`tel:${dialNumber.replace(/\s+/g, '')}`}
                className="text-lg font-mono font-bold text-slate-900 hover:text-blue-800 underline underline-offset-4 tabular-nums"
              >
                {dialNumber}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`tel:${dialNumber.replace(/\s+/g, '')}`}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                {t.callNow}
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-white border border-blue-200 text-blue-900 text-sm font-medium inline-flex items-center gap-1.5 hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? t.copied : t.copyNumber}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2">
          {hasPhone ? (
            <button
              type="button"
              onClick={() => setPhoneRevealed((prev) => !prev)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.callNow}</span>
            </button>
          ) : (
            <a
              href={mapsPlaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Google Maps</span>
            </a>
          )}

          <div className="grid grid-cols-2 gap-2">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.whatsappBook}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onOpenDetails(provider)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span className="truncate">{t.viewFullProfile.split('&')[0].trim()}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onGetDirections(provider)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.directions}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(provider)}
          className="w-full min-h-[44px] py-2 text-sm sm:text-base font-semibold text-blue-800 hover:text-blue-950 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
        >
          {t.viewFullProfile} →
        </button>
      </div>
    </article>
  );
}
