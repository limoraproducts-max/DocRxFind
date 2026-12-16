import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  Droplets,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { pickText, type UIStrings } from '../i18n/translations';
import type { BloodGroup, HealthcareProvider, LanguageCode } from '../types/healthcare';

const ALL_BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

interface BloodBankFinderProps {
  bloodBanks: HealthcareProvider[];
  selectedGroup: BloodGroup;
  onSelectGroup: (group: BloodGroup) => void;
  lang: LanguageCode;
  t: UIStrings;
  savedProviderIds: string[];
  onToggleSave: (id: string) => void;
  onGetDirections: (provider: HealthcareProvider) => void;
  onOpenDetails: (provider: HealthcareProvider) => void;
}

export function BloodBankFinder({
  bloodBanks,
  selectedGroup,
  onSelectGroup,
  lang,
  t,
  savedProviderIds,
  onToggleSave,
  onGetDirections,
  onOpenDetails,
}: BloodBankFinderProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Compute live availability count for each of the 8 blood groups
  const groupStats = useMemo(() => {
    const stats: Record<BloodGroup, { banksCount: number; totalUnits: number }> = {
      'A+': { banksCount: 0, totalUnits: 0 },
      'A-': { banksCount: 0, totalUnits: 0 },
      'B+': { banksCount: 0, totalUnits: 0 },
      'B-': { banksCount: 0, totalUnits: 0 },
      'AB+': { banksCount: 0, totalUnits: 0 },
      'AB-': { banksCount: 0, totalUnits: 0 },
      'O+': { banksCount: 0, totalUnits: 0 },
      'O-': { banksCount: 0, totalUnits: 0 },
    };

    for (const bank of bloodBanks) {
      if (bank.bloodInventory && bank.bloodInventory.length > 0) {
        for (const item of bank.bloodInventory) {
          if (item.unitsAvailable > 0) {
            stats[item.group].banksCount += 1;
            stats[item.group].totalUnits += item.unitsAvailable;
          }
        }
      } else if (bank.isLiveResult) {
        for (const g of ALL_BLOOD_GROUPS) {
          stats[g].banksCount += 1;
        }
      }
    }
    return stats;
  }, [bloodBanks]);

  // Nearby blood banks sorted strictly nearest km -> farthest km
  const { availableBanks, unavailableBanks } = useMemo(() => {
    const withStock: Array<{
      bank: HealthcareProvider;
      units: number | null;
      lastUpdated: string;
    }> = [];
    const withoutStock: HealthcareProvider[] = [];

    for (const bank of bloodBanks) {
      if (bank.bloodInventory && bank.bloodInventory.length > 0) {
        const stockEntry = bank.bloodInventory.find((item) => item.group === selectedGroup);
        if (stockEntry && stockEntry.unitsAvailable > 0) {
          withStock.push({
            bank,
            units: stockEntry.unitsAvailable,
            lastUpdated: stockEntry.lastUpdated,
          });
        } else {
          withoutStock.push(bank);
        }
      } else {
        withStock.push({
          bank,
          units: null,
          lastUpdated: 'Call desk to confirm live stock',
        });
      }
    }

    withStock.sort((a, b) => (a.bank.distanceKm ?? 9999) - (b.bank.distanceKm ?? 9999));
    withoutStock.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    return { availableBanks: withStock, unavailableBanks: withoutStock };
  }, [bloodBanks, selectedGroup]);

  const handleCopy = (key: string, phoneNumber: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(phoneNumber);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  return (
    <section className="space-y-6">
      {/* Step 1: All 8 Blood Groups Selector Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <Droplets className="w-6 h-6 text-red-600 shrink-0" aria-hidden="true" />
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {t.bloodFinderTitle}
            </h2>
          </div>
          <p className="text-base text-slate-600 max-w-3xl">{t.bloodFinderSubtitle}</p>
        </div>

        <div
          role="radiogroup"
          aria-label={t.bloodFinderTitle}
          className="grid grid-cols-4 gap-2"
        >
          {ALL_BLOOD_GROUPS.map((group) => {
            const isSelected = group === selectedGroup;
            const info = groupStats[group];
            return (
              <button
                key={group}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectGroup(group)}
                className={`min-h-[78px] p-3 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? 'bg-red-600 border-red-700 text-white shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-red-400 hover:bg-red-50/40'
                }`}
              >
                <span className="text-2xl font-mono font-extrabold leading-none tabular-nums">
                  {group}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                    isSelected ? 'text-red-100' : 'text-slate-600'
                  }`}
                >
                  {info.banksCount} {t.banksHaveStock}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Nearby Blood Banks Matching the Tapped Blood Group */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
            {t.bloodBanksAvailableFor}{' '}
            <span className="font-mono text-red-700">{selectedGroup}</span>{' '}
            <span className="text-slate-500 font-semibold tabular-nums">
              ({availableBanks.length})
            </span>
          </h3>
        </div>

        {availableBanks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <p className="text-lg font-bold text-slate-900">
              No nearby blood banks currently show {selectedGroup} in stock.
            </p>
            <p className="text-base text-slate-600">
              Tap Emergency SOS to call 108 or check compatible blood groups directly with the blood desk.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {availableBanks.map(({ bank, units, lastUpdated }) => {
              const name = pickText(bank.name, lang);
              const address = pickText(bank.address, lang);
              const landmark = pickText(bank.landmark, lang);
              const isSaved = savedProviderIds.includes(bank.id);
              const primaryPhone = (bank.emergencyPhone || bank.phone || '').trim();
              const hasPhone = primaryPhone.length >= 6;
              const cleanWaPhone = (bank.whatsapp || '').replace(/[^0-9]/g, '');
              const waUrl = cleanWaPhone
                ? `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent(
                    t.whatsappBloodTemplate(name, selectedGroup)
                  )}`
                : '';

              return (
                <article
                  key={bank.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    {/* Header: Bank Name, Availability & Save */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => onOpenDetails(bank)}
                          className="text-left text-lg sm:text-xl font-bold text-slate-900 hover:text-blue-800 transition-colors leading-snug cursor-pointer"
                        >
                          {name}
                        </button>
                        <p className="text-sm text-slate-600">
                          {bank.qualifications}
                          {bank.verified ? ` · ${t.verified}` : ''}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleSave(bank.id)}
                        aria-label={isSaved ? t.saved : t.save}
                        aria-pressed={isSaved}
                        className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-blue-50 border-blue-200 text-blue-800'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-blue-700 text-blue-700' : ''}`} />
                      </button>
                    </div>

                    {/* Prominent Stock Confirmation Banner (clean surface contrast) */}
                    <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-mono font-extrabold text-red-700 tabular-nums">
                          {selectedGroup}
                        </span>
                        <span className="text-base sm:text-lg font-bold text-slate-900 tabular-nums">
                          {units !== null
                            ? `${units} ${t.unitsAvailable}`
                            : 'Call desk to confirm stock'}
                        </span>
                      </div>
                      <span className="text-xs sm:text-sm font-medium text-slate-700 inline-flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
                        {units !== null ? `${t.lastUpdatedLabel}: ${lastUpdated}` : lastUpdated}
                      </span>
                    </div>

                    {/* Address, Distance & 24/7 Timings */}
                    <div className="space-y-2 text-sm sm:text-base text-slate-700">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="text-slate-900 leading-snug">{address}</p>
                          {landmark && <p className="text-sm text-slate-600">{landmark}</p>}
                          {bank.distanceKm !== undefined && (
                            <p className="text-sm font-mono font-bold text-blue-800 mt-0.5 tabular-nums">
                              {bank.distanceKm.toFixed(1)} {t.kmAway}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <Clock className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />
                        <span className="font-semibold text-red-700">{t.open24x7}</span>
                        {bank.feeMin > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              ₹{bank.feeMin}
                              {bank.feeMax ? ` – ₹${bank.feeMax}` : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Direct Contact Details Block — Immediately Visible */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                      <p className="text-xs sm:text-sm font-bold text-slate-600">
                        {t.contactDetailsLabel}
                      </p>

                      {hasPhone ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs text-slate-500 block">{t.emergencyDeskPhone}</span>
                            <a
                              href={`tel:${primaryPhone.replace(/\s+/g, '')}`}
                              className="text-lg font-mono font-extrabold text-slate-900 hover:text-blue-800 underline underline-offset-4 tabular-nums"
                            >
                              {primaryPhone}
                            </a>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(`${bank.id}-er`, primaryPhone)}
                            className="min-h-[40px] px-3 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer"
                          >
                            {copiedKey === `${bank.id}-er` ? (
                              <Check className="w-4 h-4 text-blue-700" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                            <span>{copiedKey === `${bank.id}-er` ? t.copied : t.copyNumber}</span>
                          </button>
                        </div>
                      ) : (
                        <a
                          href={
                            bank.googleMapsUri ||
                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm sm:text-base font-bold text-blue-800 underline underline-offset-4 inline-block"
                        >
                          View blood bank contact on Google Maps →
                        </a>
                      )}

                      {hasPhone && bank.emergencyPhone && bank.phone && bank.phone !== bank.emergencyPhone && (
                        <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="text-slate-600">
                            {t.directDeskPhone}:{' '}
                            <a
                              href={`tel:${bank.phone.replace(/\s+/g, '')}`}
                              className="font-mono font-bold text-slate-900 hover:text-blue-800 tabular-nums"
                            >
                              {bank.phone}
                            </a>
                          </span>
                          {bank.whatsapp && (
                            <span className="text-slate-600 font-mono tabular-nums">
                              WhatsApp: {bank.whatsapp}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Oversized 1-Tap Action Buttons */}
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {hasPhone ? (
                      <a
                        href={`tel:${primaryPhone.replace(/\s+/g, '')}`}
                        className="min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.callNow}</span>
                      </a>
                    ) : (
                      <a
                        href={
                          bank.googleMapsUri ||
                          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <MapPin className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>Google Maps</span>
                      </a>
                    )}

                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.whatsappBook}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenDetails(bank)}
                        className="min-h-[48px] px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <span>{t.viewFullProfile.split('&')[0].trim()}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onGetDirections(bank)}
                      className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Navigation className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.directions}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Quiet note for banks temporarily out of stock for this blood group */}
        {unavailableBanks.length > 0 && (
          <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-sm text-slate-700">
            <span className="font-semibold">{t.outOfStockNearby} </span>
            {unavailableBanks
              .map((b) => `${pickText(b.name, lang)} (${b.distanceKm?.toFixed(1) ?? '–'} km)`)
              .join(' · ')}
          </div>
        )}
      </div>
    </section>
  );
}
