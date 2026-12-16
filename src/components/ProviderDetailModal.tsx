import { useEffect, useState, type FormEvent } from 'react';
import {
  BedDouble,
  Bookmark,
  Building2,
  Clock,
  IndianRupee,
  Landmark,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { MEDICAL_DEPARTMENTS } from '../data/departments';
import {
  formatRupeeRange,
  getEstimatedCostForHospital,
  getHospitalOwnership,
} from '../data/hospitalCostGuide';
import { pickText, type UIStrings } from '../i18n/translations';
import type {
  DepartmentId,
  HealthcareProvider,
  LanguageCode,
  PatientReview,
} from '../types/healthcare';

interface ProviderDetailModalProps {
  provider: HealthcareProvider | null;
  lang: LanguageCode;
  t: UIStrings;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onGetDirections: (provider: HealthcareProvider) => void;
  onReviewAdded: (providerId: string, review: PatientReview, rating: number, reviewCount: number) => void;
}

export function ProviderDetailModal({
  provider,
  lang,
  t,
  isSaved,
  onClose,
  onToggleSave,
  onGetDirections,
  onReviewAdded,
}: ProviderDetailModalProps) {
  const [reviewerName, setReviewerName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [costDept, setCostDept] = useState<DepartmentId>('general_medicine');

  useEffect(() => {
    if (!provider) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [provider, onClose]);

  useEffect(() => {
    setSubmitError(null);
    setSubmitSuccess(false);
    if (provider?.supportedDepartments && provider.supportedDepartments.length > 0) {
      setCostDept(provider.supportedDepartments[0]);
    } else {
      setCostDept('general_medicine');
    }
  }, [provider?.id, provider?.supportedDepartments]);

  if (!provider) return null;

  const name = pickText(provider.name, lang);
  const specialty = pickText(provider.specialty, lang);
  const address = pickText(provider.address, lang);
  const landmark = pickText(provider.landmark, lang);
  const feeLabel = pickText(provider.feeLabel, lang);
  const dialNumber = (provider.emergencyPhone || provider.phone || '').trim();
  const hasPhone = dialNumber.length >= 6;
  const cleanWaPhone = (provider.whatsapp || '').replace(/[^0-9]/g, '');
  const whatsappUrl = cleanWaPhone
    ? `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent(t.whatsappTemplate(name))}`
    : '';
  const mapsPlaceUrl =
    provider.googleMapsUri ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`;

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/providers/${provider.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: reviewerName,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit review.');
      } else {
        onReviewAdded(provider.id, data.review, data.rating, data.reviewCount);
        setReviewerName('');
        setReviewComment('');
        setReviewRating(5);
        setSubmitSuccess(true);
      }
    } catch {
      setSubmitError('Network error while posting review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end justify-center p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provider-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dk-app-inner bg-white w-full max-h-[92dvh] rounded-t-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-4 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-white">
          <div className="space-y-1 min-w-0">
            <h2 id="provider-detail-title" className="text-lg font-bold text-slate-900 leading-tight">
              {name}
            </h2>
            <p className="text-sm font-medium text-blue-800">
              {specialty}
              {provider.experienceYears ? ` · ${provider.experienceYears} ${t.yearsExp}` : ''}
            </p>
            {provider.qualifications && (
              <p className="text-xs text-slate-600">
                {provider.qualifications}
                {provider.registrationNumber ? ` · Reg: ${provider.registrationNumber}` : ''}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Address & Contact Summary */}
          <div className="grid grid-cols-1 gap-4 pb-5 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-blue-700 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <p className="text-base font-semibold text-slate-900">{address}</p>
                  {landmark && <p className="text-sm text-slate-600 mt-0.5">{landmark}</p>}
                  {provider.distanceKm !== undefined && (
                    <p className="text-sm font-mono font-semibold text-blue-800 mt-1 tabular-nums">
                      {provider.distanceKm.toFixed(1)} {t.kmAway}
                      {provider.wheelchairAccessible ? ` · ${t.wheelchairFriendly}` : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 bg-slate-50 rounded-xl p-4 border border-slate-200">
              <p className="text-sm font-medium text-slate-600">{feeLabel}</p>
              <p className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
                {provider.feeMin > 0
                  ? `₹${provider.feeMin}${provider.feeMax ? ` – ₹${provider.feeMax}` : ''}`
                  : 'Call to confirm'}
              </p>
              <p className="text-sm text-slate-700">
                <span className="font-semibold">{t.languagesSpoken}: </span>
                {provider.languagesSpoken.join(' · ')}
              </p>
              {hasPhone ? (
                <p className="text-sm font-mono font-semibold text-blue-800 tabular-nums">
                  {dialNumber}
                </p>
              ) : (
                <a
                  href={mapsPlaceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-blue-800 underline underline-offset-2 inline-block"
                >
                  Open listing on Google Maps →
                </a>
              )}
            </div>
          </div>

          {/* Hospital Type, Bed Availability & Disease Cost Estimator (for Hospitals) */}
          {provider.category === 'hospital' && (() => {
            const ownership = getHospitalOwnership(provider);
            const isGovt = ownership === 'government';
            const beds = provider.bedAvailability;
            const hasBeds = beds && beds.status !== 'call_to_confirm' && beds.generalTotal > 0;
            const availableDepts =
              provider.supportedDepartments && provider.supportedDepartments.length > 0
                ? MEDICAL_DEPARTMENTS.filter((d) => provider.supportedDepartments!.includes(d.id))
                : MEDICAL_DEPARTMENTS;
            const est = getEstimatedCostForHospital(provider, costDept);
            const freeWord = lang === 'bn' ? 'বিনামূল্যে' : lang === 'hi' ? 'निशुल्क' : 'Free';

            return (
              <section className="space-y-4 pb-6 border-b border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                      isGovt ? 'text-emerald-800' : 'text-indigo-800'
                    }`}
                  >
                    {isGovt ? (
                      <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isGovt
                        ? lang === 'bn'
                          ? 'সরকারি হাসপাতাল (Sarkari)'
                          : lang === 'hi'
                          ? 'सरकारी अस्पताल (Sarkari)'
                          : 'Government Hospital (Sarkari)'
                        : lang === 'bn'
                        ? 'বেসরকারি হাসপাতাল (Besarkari)'
                        : lang === 'hi'
                        ? 'निजी अस्पताल (Besarkari)'
                        : 'Private Hospital (Besarkari)'}
                    </span>
                  </span>
                  {provider.govtSchemes && provider.govtSchemes.length > 0 && (
                    <span className="text-xs font-semibold text-emerald-800">
                      {provider.govtSchemes.join(' · ')}
                    </span>
                  )}
                </div>

                {/* Bed Availability */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <BedDouble className="w-4 h-4 text-blue-800" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'বেড খালি আছে কিনা'
                          : lang === 'hi'
                          ? 'बेड उपलब्धता'
                          : 'Bed Availability'}
                      </span>
                    </span>
                    {hasBeds && beds && (
                      <span className="text-xs font-semibold text-slate-500">
                        {t.lastUpdatedLabel}: {beds.lastUpdated}
                      </span>
                    )}
                  </div>

                  {hasBeds && beds ? (
                    <div className="grid grid-cols-3 divide-x divide-slate-200 pt-1">
                      <div className="pr-3">
                        <p className="text-xs text-slate-600">General Ward</p>
                        <p className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                          {beds.generalAvailable}/{beds.generalTotal}
                        </p>
                      </div>
                      <div className="px-3">
                        <p className="text-xs text-slate-600">ICU / CCU</p>
                        <p className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                          {beds.icuAvailable}/{beds.icuTotal}
                        </p>
                      </div>
                      <div className="pl-3">
                        <p className="text-xs text-slate-600">Emergency</p>
                        <p className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                          {beds.emergencyAvailable}/{beds.emergencyTotal}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">
                      {lang === 'bn'
                        ? 'লাইভ বেড খালি আছে কিনা জানতে সরাসরি হাসপাতালের অ্যাডমিশন ডেস্কে কল করুন।'
                        : lang === 'hi'
                        ? 'लाइव बेड की पुष्टि के लिए अस्पताल के एडमिशन डेस्क पर कॉल करें।'
                        : 'Call the hospital admission desk directly to confirm live ward & ICU bed availability.'}
                    </p>
                  )}
                </div>

                {/* Disease-Wise Cost Estimator */}
                <div className="rounded-xl bg-blue-50/60 border border-blue-200 p-4 space-y-3">
                  <div className="flex flex-col gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <IndianRupee className="w-4 h-4 text-blue-800" aria-hidden="true" />
                      <span>
                        {lang === 'bn'
                          ? 'রোগ অনুযায়ী আনুমানিক খরচ'
                          : lang === 'hi'
                          ? 'रोग के अनुसार अनुमानित खर्च'
                          : 'Approx. Treatment Cost by Disease'}
                      </span>
                    </span>
                    <select
                      aria-label="Select disease for cost estimate"
                      value={costDept}
                      onChange={(e) => setCostDept(e.target.value as DepartmentId)}
                      className="min-h-[40px] px-3 rounded-lg border border-blue-300 bg-white text-sm font-semibold text-slate-900 cursor-pointer"
                    >
                      {availableDepts.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {pickText(dept.name, lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <p className="text-xs text-slate-600">OPD / Ticket</p>
                      <p className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatRupeeRange(est.opdMin, est.opdMax, freeWord)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-600">Ward Bed / Day</p>
                      <p className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatRupeeRange(est.wardPerDayMin, est.wardPerDayMax, freeWord)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-600">Est. Treatment</p>
                      <p className="font-mono text-base font-extrabold text-blue-900 tabular-nums">
                        {formatRupeeRange(est.treatmentMin, est.treatmentMax, freeWord)}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700">{pickText(est.packageNote, lang)}</p>
                </div>
              </section>
            );
          })()}

          {/* Visiting Hours */}
          <section className="space-y-3">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-700" aria-hidden="true" />
              {t.visitingHoursLabel}
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {provider.visitingHours.map((slot, idx) => (
                <div key={idx} className="px-4 py-3 flex flex-col gap-0.5 bg-white">
                  <span className="font-semibold text-slate-900">{pickText(slot.days, lang)}</span>
                  <span className={`font-mono text-sm sm:text-base ${slot.is24x7 ? 'text-red-700 font-bold' : 'text-slate-700'}`}>
                    {slot.hours}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Blood Inventory if Blood Bank */}
          {provider.bloodInventory && provider.bloodInventory.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-bold text-slate-900">{t.yourBloodGroup}</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {provider.bloodInventory.map((item) => (
                  <div
                    key={item.group}
                    className={`rounded-xl p-3 border ${
                      item.unitsAvailable > 0
                        ? 'bg-white border-slate-200'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <p className="text-lg font-mono font-bold text-red-700">{item.group}</p>
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {item.unitsAvailable} {t.unitsAvailable}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Services Offered */}
          {provider.services.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-lg font-bold text-slate-900">{t.servicesOffered}</h3>
              <ul className="space-y-1.5 text-base text-slate-700 list-disc pl-5">
                {provider.services.map((srv, idx) => (
                  <li key={idx}>{pickText(srv, lang)}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Verified Patient Reviews */}
          <section className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900">{t.patientReviewsHeading}</h3>
              <div className="flex items-center gap-1.5 text-base font-semibold text-slate-900 tabular-nums">
                <Star className="w-5 h-5 fill-amber-500 text-amber-500" aria-hidden="true" />
                <span>{provider.rating.toFixed(1)}</span>
                <span className="text-slate-500 font-normal">
                  ({provider.reviewCount} {t.verifiedReviews})
                </span>
              </div>
            </div>

            {provider.reviews.length > 0 ? (
              <div className="space-y-3">
                {provider.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                        {rev.patientName}
                        {rev.verifiedVisit && (
                          <ShieldCheck className="w-4 h-4 text-blue-700" aria-label={t.verified} />
                        )}
                      </span>
                      <span className="text-slate-500 font-mono tabular-nums">
                        {rev.rating}.0 ★ · {rev.date}
                      </span>
                    </div>
                    <p className="text-base text-slate-700 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-base text-slate-600">Be the first patient to share a verified visit review.</p>
            )}

            {/* Add Review Form */}
            <form onSubmit={handleReviewSubmit} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              <h4 className="text-base font-bold text-slate-900">{t.writeReview}</h4>
              <div className="grid grid-cols-1 gap-3">
                <input
                  type="text"
                  required
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder={t.yourName}
                  className="min-h-[46px] px-4 rounded-xl border border-slate-300 text-base text-slate-900 bg-white"
                />
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewRating(starVal)}
                      aria-label={`${starVal} stars`}
                      className={`min-h-[44px] min-w-[44px] rounded-lg border flex items-center justify-center cursor-pointer ${
                        starVal <= reviewRating
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}
                    >
                      <Star className={`w-5 h-5 ${starVal <= reviewRating ? 'fill-amber-500' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                required
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={t.yourReview}
                className="w-full p-3.5 rounded-xl border border-slate-300 text-base text-slate-900 bg-white"
              />
              {submitError && <p className="text-sm font-medium text-red-700">{submitError}</p>}
              {submitSuccess && <p className="text-sm font-medium text-emerald-700">{t.reviewSubmitted}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-base font-semibold cursor-pointer"
              >
                {t.submitReview}
              </button>
            </form>
          </section>
        </div>

        {/* Pinned Bottom Direct Action Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 grid grid-cols-2 gap-2">
          {hasPhone ? (
            <a
              href={`tel:${dialNumber.replace(/\s+/g, '')}`}
              className="min-h-[48px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Phone className="w-5 h-5 shrink-0" />
              <span>{t.callNow}</span>
            </a>
          ) : (
            <a
              href={mapsPlaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MapPin className="w-5 h-5 shrink-0" />
              <span>Google Maps</span>
            </a>
          )}
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span>{t.whatsappBook}</span>
            </a>
          ) : (
            <a
              href={mapsPlaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MapPin className="w-5 h-5 shrink-0" />
              <span>Place Details</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onGetDirections(provider);
            }}
            className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Navigation className="w-5 h-5 shrink-0" />
            <span>{t.directions}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(provider.id)}
            className={`min-h-[48px] px-4 rounded-xl font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap ${
              isSaved
                ? 'bg-blue-50 border-blue-300 text-blue-900'
                : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Bookmark className={`w-5 h-5 shrink-0 ${isSaved ? 'fill-blue-700 text-blue-700' : ''}`} />
            <span>{isSaved ? t.saved : t.save}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
