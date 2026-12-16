import { useState, type FormEvent } from 'react';
import { Bookmark, HeartPulse, Phone, UserCheck } from 'lucide-react';
import type { UIStrings } from '../i18n/translations';
import type {
  BloodGroup,
  HealthcareProvider,
  LanguageCode,
  UserProfile,
} from '../types/healthcare';
import { ProviderCard } from './ProviderCard';

const BLOOD_GROUPS: BloodGroup[] = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

interface SavedContactsViewProps {
  profile: UserProfile;
  savedProviders: HealthcareProvider[];
  lang: LanguageCode;
  t: UIStrings;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onToggleSave: (id: string) => void;
  onGetDirections: (provider: HealthcareProvider) => void;
  onOpenDetails: (provider: HealthcareProvider) => void;
  onBrowseDirectory: () => void;
}

export function SavedContactsView({
  profile,
  savedProviders,
  lang,
  t,
  onUpdateProfile,
  onToggleSave,
  onGetDirections,
  onOpenDetails,
  onBrowseDirectory,
}: SavedContactsViewProps) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(profile.bloodGroup);
  const [iceName, setIceName] = useState(profile.emergencyContactName);
  const [icePhone, setIcePhone] = useState(profile.emergencyContactPhone);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName: fullName.trim() || profile.fullName,
      bloodGroup,
      emergencyContactName: iceName.trim(),
      emergencyContactPhone: icePhone.trim(),
    });
    setEditing(false);
  };

  return (
    <section className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{t.savedTitle}</h1>
        <p className="text-base text-slate-600">{t.savedSubtitle}</p>
      </div>

      {/* Personal Emergency & Blood Group Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HeartPulse className="w-6 h-6 text-red-600" aria-hidden="true" />
            <h2 className="text-xl font-bold text-slate-900">{t.personalEmergencyCard}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setFullName(profile.fullName);
              setBloodGroup(profile.bloodGroup);
              setIceName(profile.emergencyContactName);
              setIcePhone(profile.emergencyContactPhone);
              setEditing((prev) => !prev);
            }}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-slate-900 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
          >
            {editing ? t.close : t.editProfile}
          </button>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-3.5 pt-2">
            <label className="space-y-1.5 block">
              <span className="text-sm font-semibold text-slate-700">{t.yourName}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 text-base text-slate-900"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-sm font-semibold text-slate-700">{t.yourBloodGroup}</span>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 text-base font-mono font-bold text-red-700 bg-white"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-sm font-semibold text-slate-700">{t.familyIceContact}</span>
              <input
                type="text"
                value={iceName}
                onChange={(e) => setIceName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 text-base text-slate-900"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-sm font-semibold text-slate-700">ICE Phone Number</span>
              <input
                type="tel"
                value={icePhone}
                onChange={(e) => setIcePhone(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 text-base font-mono text-slate-900"
              />
            </label>

            <div>
              <button
                type="submit"
                className="w-full min-h-[48px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-base font-semibold cursor-pointer"
              >
                {t.saveProfile}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-4 pt-1">
            <div className="space-y-1">
              <p className="text-sm text-slate-500">{t.yourName}</p>
              <p className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-700" aria-hidden="true" />
                {profile.fullName}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-slate-500">{t.yourBloodGroup}</p>
              <p className="text-2xl font-mono font-extrabold text-red-700">{profile.bloodGroup}</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-slate-500">{t.familyIceContact}</p>
              <p className="text-base font-bold text-slate-900">{profile.emergencyContactName}</p>
              {profile.emergencyContactPhone && (
                <a
                  href={`tel:${profile.emergencyContactPhone.replace(/\s+/g, '')}`}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>{t.callIceContact}</span>
                  <span className="font-mono">{profile.emergencyContactPhone}</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Offline Saved Providers List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900">
            {t.navSaved} ({savedProviders.length})
          </h2>
          <p className="text-sm font-medium text-blue-800">{t.offlineReadyNote}</p>
        </div>

        {savedProviders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
            <Bookmark className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-900">{t.noSavedTitle}</h3>
              <p className="text-base text-slate-600 max-w-md mx-auto">{t.noSavedDesc}</p>
            </div>
            <button
              type="button"
              onClick={onBrowseDirectory}
              className="min-h-[48px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-base font-semibold cursor-pointer"
            >
              {t.browseDirectory}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {savedProviders.map((provider) => (
              <ProviderCard
                key={provider.id}
                provider={provider}
                lang={lang}
                t={t}
                userBloodGroup={profile.bloodGroup}
                isSaved={true}
                onToggleSave={onToggleSave}
                onGetDirections={onGetDirections}
                onOpenDetails={onOpenDetails}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
