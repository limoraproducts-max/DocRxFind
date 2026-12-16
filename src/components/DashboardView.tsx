import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Droplets,
  Edit3,
  HeartPulse,
  Hospital,
  MapPin,
  Phone,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { MOBILE_PATTERN, PROFILE_LIMITS } from '../lib/firebase';
import type { UIStrings } from '../i18n/translations';
import type { BloodGroup, UserProfile } from '../types/healthcare';

const BLOOD_GROUPS: BloodGroup[] = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

interface DashboardViewProps {
  profile: UserProfile;
  userEmail: string | null;
  totalDoctors: number;
  totalBloodBanks: number;
  onSavePersonalProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onOpenDoctors: () => void;
  onOpenBloodBanks: () => void;
  onOpenHospitals: () => void;
  onOpenMap: () => void;
  onOpenSaved: () => void;
  onOpenEmergency: () => void;
  t: UIStrings;
}

export function DashboardView({
  profile,
  userEmail,
  totalDoctors,
  totalBloodBanks,
  onSavePersonalProfile,
  onOpenDoctors,
  onOpenBloodBanks,
  onOpenHospitals,
  onOpenMap,
  onOpenSaved,
  onOpenEmergency,
  t,
}: DashboardViewProps) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [mobileNumber, setMobileNumber] = useState(profile.mobileNumber || '');
  const [address, setAddress] = useState(profile.address || '');
  const [hasHealthIssue, setHasHealthIssue] = useState(Boolean(profile.hasHealthIssue));
  const [healthIssueDetails, setHealthIssueDetails] = useState(profile.healthIssueDetails || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(profile.bloodGroup);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const handleStartEdit = () => {
    setFullName(profile.fullName);
    setAge(profile.age ? String(profile.age) : '');
    setMobileNumber(profile.mobileNumber || '');
    setAddress(profile.address || '');
    setHasHealthIssue(Boolean(profile.hasHealthIssue));
    setHealthIssueDetails(profile.healthIssueDetails || '');
    setBloodGroup(profile.bloodGroup);
    setError(null);
    setEditing(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = fullName.trim();
    const parsedAge = Number(age);
    const cleanMobile = mobileNumber.trim();
    const cleanAddress = address.trim();
    const cleanIssue = hasHealthIssue ? healthIssueDetails.trim() : '';

    if (cleanName.length < PROFILE_LIMITS.fullNameMin) {
      setError('Please enter your full name.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < PROFILE_LIMITS.ageMin || parsedAge > PROFILE_LIMITS.ageMax) {
      setError('Please enter a valid age between 1 and 120.');
      return;
    }
    if (!MOBILE_PATTERN.test(cleanMobile)) {
      setError('Please enter a valid mobile number.');
      return;
    }
    if (cleanAddress.length < PROFILE_LIMITS.addressMin) {
      setError('Please enter your full address.');
      return;
    }

    setSaving(true);
    try {
      await onSavePersonalProfile({
        fullName: cleanName.slice(0, PROFILE_LIMITS.fullNameMax),
        age: Math.round(parsedAge),
        mobileNumber: cleanMobile.slice(0, PROFILE_LIMITS.mobileMax),
        address: cleanAddress.slice(0, PROFILE_LIMITS.addressMax),
        hasHealthIssue,
        healthIssueDetails: cleanIssue.slice(0, PROFILE_LIMITS.healthIssueMax),
        bloodGroup,
      });
      setEditing(false);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } catch {
      setError('Could not save profile changes right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-3.5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
            {t.dashboardWelcome}
          </p>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
            {profile.fullName}
          </h1>
          <p className="text-sm text-slate-600">{t.dashboardSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenEmergency}
          className="w-full min-h-[48px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.emergencyButton}</span>
        </button>
      </section>

      {/* Registered Patient Profile Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <UserRound className="w-5 h-5 text-blue-800" aria-hidden="true" />
            <span>{t.dashboardPatientProfile}</span>
          </h2>

          {!editing && (
            <button
              type="button"
              onClick={handleStartEdit}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-slate-800 inline-flex items-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-4 h-4 text-blue-800" aria-hidden="true" />
              <span>{t.editProfile}</span>
            </button>
          )}
        </div>

        {savedToast && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.saveProfile}</span>
          </div>
        )}

        {editing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm font-semibold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-slate-800">{t.fieldFullName}</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-slate-800">{t.fieldAge}</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-slate-800">{t.fieldMobileNumber}</span>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base font-mono"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-slate-800">{t.yourBloodGroup}</span>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full min-h-[46px] px-3 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base font-mono font-bold text-red-700 bg-white"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-slate-800">{t.fieldAddress}</span>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full p-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base"
              />
            </label>

            <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-sm font-bold text-slate-900">{t.fieldHasHealthIssue}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setHasHealthIssue(false)}
                  className={`min-h-[44px] rounded-xl border text-sm font-bold cursor-pointer ${
                    !hasHealthIssue
                      ? 'bg-emerald-800 text-white border-emerald-900'
                      : 'bg-white text-slate-800 border-slate-300'
                  }`}
                >
                  {t.fieldNo}
                </button>
                <button
                  type="button"
                  onClick={() => setHasHealthIssue(true)}
                  className={`min-h-[44px] rounded-xl border text-sm font-bold cursor-pointer ${
                    hasHealthIssue
                      ? 'bg-blue-800 text-white border-blue-900'
                      : 'bg-white text-slate-800 border-slate-300'
                  }`}
                >
                  {t.fieldYes}
                </button>
              </div>
              {hasHealthIssue && (
                <textarea
                  rows={2}
                  required
                  value={healthIssueDetails}
                  onChange={(e) => setHealthIssueDetails(e.target.value)}
                  placeholder={t.fieldHealthIssuePlaceholder}
                  className="w-full p-3.5 rounded-xl border-2 border-blue-300 focus:border-blue-700 text-base bg-white"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[48px] px-6 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-base font-bold cursor-pointer"
              >
                {saving ? '...' : t.saveProfile}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[48px] px-5 rounded-xl border border-slate-300 bg-white text-slate-800 text-base font-semibold cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t.fieldFullName} &amp; {t.fieldAge}
                </span>
                <span className="font-mono font-extrabold text-sm text-red-700">
                  {t.yourBloodGroup}: {profile.bloodGroup}
                </span>
              </div>
              <p className="text-lg font-extrabold text-slate-900">
                {profile.fullName}
                {profile.age ? ` · ${profile.age} yrs` : ''}
              </p>
              <p className="text-sm text-slate-700 flex items-center gap-2">
                <Phone className="w-4 h-4 text-blue-800 shrink-0" aria-hidden="true" />
                <span className="font-mono font-semibold">{profile.mobileNumber || '—'}</span>
              </p>
              {userEmail && <p className="text-xs text-slate-500">{userEmail}</p>}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {t.fieldAddress}
              </p>
              <p className="text-sm sm:text-base font-medium text-slate-900 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-800 shrink-0 mt-1" aria-hidden="true" />
                <span>{profile.address || '—'}</span>
              </p>
              <div className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.dashboardHealthStatus}</span>
                </p>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {profile.hasHealthIssue && profile.healthIssueDetails
                    ? profile.healthIssueDetails
                    : t.dashboardNoHealthIssue}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Quick Healthcare Access Grid */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">
          {t.dashboardQuickActions}
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenDoctors}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-500 text-left space-y-1.5 transition-colors cursor-pointer"
          >
            <Stethoscope className="w-6 h-6 text-blue-800" aria-hidden="true" />
            <p className="text-sm font-extrabold text-slate-900 leading-snug">{t.dashboardFindDoctors}</p>
            <p className="text-xs text-slate-600 tabular-nums">
              {totalDoctors} specialists
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenBloodBanks}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-red-400 text-left space-y-1.5 transition-colors cursor-pointer"
          >
            <Droplets className="w-6 h-6 text-red-700" aria-hidden="true" />
            <p className="text-sm font-extrabold text-slate-900 leading-snug">{t.dashboardFindBlood}</p>
            <p className="text-xs text-slate-600 tabular-nums">
              {totalBloodBanks} 24/7 blood banks
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenHospitals}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-500 text-left space-y-1.5 transition-colors cursor-pointer"
          >
            <Hospital className="w-6 h-6 text-blue-800" aria-hidden="true" />
            <p className="text-sm font-extrabold text-slate-900 leading-snug">{t.dashboardFindHospitals}</p>
            <p className="text-xs text-slate-600">
              Govt &amp; Private beds
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenMap}
            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-500 text-left space-y-1.5 transition-colors cursor-pointer"
          >
            <MapPin className="w-6 h-6 text-blue-800" aria-hidden="true" />
            <p className="text-sm font-extrabold text-slate-900 leading-snug">{t.dashboardOpenMap}</p>
            <p className="text-xs text-slate-600">
              Live Maps routes
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="col-span-2 p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-400 text-left flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <Bookmark className="w-6 h-6 text-amber-600 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900">
                {t.navSaved} ({profile.savedProviderIds.length})
              </p>
              <p className="text-xs text-slate-600">{t.offlineReadyNote}</p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
