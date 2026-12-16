import { useState, type FormEvent } from 'react';
import {
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  MOBILE_PATTERN,
  OperationType,
  PROFILE_LIMITS,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import type { UIStrings } from '../i18n/translations';
import type { BloodGroup, LanguageCode, UserProfile } from '../types/healthcare';

const BLOOD_GROUPS: BloodGroup[] = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

const QUICK_CONDITIONS: Record<LanguageCode, string[]> = {
  en: ['Diabetes', 'High BP', 'Heart Care', 'Asthma', 'Thyroid', 'Joint Pain', 'Dental', 'Eye Care'],
  bn: ['ডায়াবেটিস', 'উচ্চ রক্তচাপ', 'হৃদরোগ', 'হাঁপানি', 'থাইরয়েড', 'হাঁটু ব্যথা', 'দাঁতের সমস্যা', 'চোখের সমস্যা'],
  hi: ['मधुमेह', 'हाई बीपी', 'हृदय रोग', 'दमा', 'थायराइड', 'जोड़ों का दर्द', 'दंत समस्या', 'आंखों की समस्या'],
};

interface ProfileDraft {
  fullName: string;
  age: number;
  mobileNumber: string;
  address: string;
  hasHealthIssue: boolean;
  healthIssueDetails: string;
  bloodGroup: BloodGroup;
}

export interface EmailAuthSession {
  token: string;
  email: string;
}

interface AuthGateProps {
  firebaseUser: FirebaseUser | null;
  needsProfileCompletion: boolean;
  lang: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onProfileReady: (profile: UserProfile, emailSession?: EmailAuthSession) => void;
  onOpenEmergency: () => void;
  t: UIStrings;
}

function formatGoogleAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed. Please try again.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Could not complete Google sign-in right now. Please try Email & Password above or try again.';
}

export function AuthGate({
  firebaseUser,
  needsProfileCompletion,
  lang,
  onChangeLanguage,
  onProfileReady,
  onOpenEmergency,
  t,
}: AuthGateProps) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState(firebaseUser?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState(firebaseUser?.displayName || '');
  const [age, setAge] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [address, setAddress] = useState('');
  const [hasHealthIssue, setHasHealthIssue] = useState<boolean>(false);
  const [healthIssueDetails, setHealthIssueDetails] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveMode = needsProfileCompletion ? 'signup' : mode;

  const toggleQuickCondition = (condition: string) => {
    setHasHealthIssue(true);
    setHealthIssueDetails((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return condition;
      if (trimmed.toLowerCase().includes(condition.toLowerCase())) return trimmed;
      return `${trimmed}, ${condition}`.slice(0, PROFILE_LIMITS.healthIssueMax);
    });
  };

  const validateProfileFields = (): string | null => {
    const cleanName = fullName.trim();
    const parsedAge = Number(age);
    const cleanMobile = mobileNumber.trim();
    const cleanAddress = address.trim();
    const cleanIssue = healthIssueDetails.trim();

    if (cleanName.length < PROFILE_LIMITS.fullNameMin || cleanName.length > PROFILE_LIMITS.fullNameMax) {
      return 'Please enter your full name (at least 2 characters).';
    }
    if (!Number.isFinite(parsedAge) || parsedAge < PROFILE_LIMITS.ageMin || parsedAge > PROFILE_LIMITS.ageMax) {
      return 'Please enter a valid age between 1 and 120.';
    }
    if (!MOBILE_PATTERN.test(cleanMobile)) {
      return 'Please enter a valid mobile number (7 to 20 digits).';
    }
    if (cleanAddress.length < PROFILE_LIMITS.addressMin || cleanAddress.length > PROFILE_LIMITS.addressMax) {
      return 'Please enter your home address.';
    }
    if (hasHealthIssue && cleanIssue.length < 2) {
      return 'Please briefly describe your health problem or select "No".';
    }
    return null;
  };

  const buildProfileDraft = (): ProfileDraft => ({
    fullName: fullName.trim().slice(0, PROFILE_LIMITS.fullNameMax),
    age: Math.min(PROFILE_LIMITS.ageMax, Math.max(PROFILE_LIMITS.ageMin, Math.round(Number(age)))),
    mobileNumber: mobileNumber.trim().slice(0, PROFILE_LIMITS.mobileMax),
    address: address.trim().slice(0, PROFILE_LIMITS.addressMax),
    hasHealthIssue,
    healthIssueDetails: hasHealthIssue
      ? healthIssueDetails.trim().slice(0, PROFILE_LIMITS.healthIssueMax)
      : '',
    bloodGroup,
  });

  const saveGoogleProfileToFirestore = async (user: FirebaseUser, draft: ProfileDraft) => {
    const docPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    const payload = {
      uid: user.uid,
      fullName: draft.fullName,
      age: draft.age,
      mobileNumber: draft.mobileNumber,
      address: draft.address,
      hasHealthIssue: draft.hasHealthIssue,
      healthIssueDetails: draft.healthIssueDetails,
      bloodGroup: draft.bloodGroup,
      preferredLanguage: lang,
      largeTextMode: false,
      savedProviderIds: ['doc-1', 'hosp-1', 'bb-1'],
      emergencyContactName: '',
      emergencyContactPhone: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }

    onProfileReady({
      id: user.uid,
      fullName: draft.fullName,
      age: draft.age,
      mobileNumber: draft.mobileNumber,
      address: draft.address,
      hasHealthIssue: draft.hasHealthIssue,
      healthIssueDetails: draft.healthIssueDetails,
      bloodGroup: draft.bloodGroup,
      preferredLanguage: lang,
      largeTextMode: false,
      savedProviderIds: ['doc-1', 'hosp-1', 'bb-1'],
      emergencyContactName: '',
      emergencyContactPhone: '',
    });
  };

  const loadExistingFirestoreProfile = async (user: FirebaseUser): Promise<boolean> => {
    const userRef = doc(db, 'users', user.uid);
    let snap = null;
    try {
      snap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }

    if (snap && snap.exists()) {
      const data = snap.data();
      onProfileReady({
        id: user.uid,
        fullName: String(data.fullName || user.displayName || 'Patient'),
        age: typeof data.age === 'number' ? data.age : undefined,
        mobileNumber: String(data.mobileNumber || ''),
        address: String(data.address || ''),
        hasHealthIssue: Boolean(data.hasHealthIssue),
        healthIssueDetails: String(data.healthIssueDetails || ''),
        bloodGroup: (data.bloodGroup as BloodGroup) || 'O+',
        preferredLanguage: (data.preferredLanguage as LanguageCode) || lang,
        largeTextMode: Boolean(data.largeTextMode),
        savedProviderIds: Array.isArray(data.savedProviderIds)
          ? (data.savedProviderIds as string[])
          : ['doc-1', 'hosp-1', 'bb-1'],
        emergencyContactName: String(data.emergencyContactName || ''),
        emergencyContactPhone: String(data.emergencyContactPhone || ''),
      });
      return true;
    }
    return false;
  };

  // Sign Up with Email & Password (server-side scrypt auth) OR finish Google profile completion
  const handleSignUpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const profileError = validateProfileFields();
    if (profileError) {
      setErrorMessage(profileError);
      return;
    }

    const draft = buildProfileDraft();

    // If user signed in via Google first and is completing their patient profile
    if (needsProfileCompletion && firebaseUser) {
      setSubmitting(true);
      try {
        await saveGoogleProfileToFirestore(firebaseUser, draft);
      } catch {
        setErrorMessage('Could not save your profile right now. Please try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          email: cleanEmail,
          password,
          preferredLanguage: lang,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
        email?: string;
        profile?: UserProfile;
      };

      if (!res.ok || !data.token || !data.profile) {
        setErrorMessage(data.error || 'Could not create your account. Please try again.');
        return;
      }

      onProfileReady(data.profile, {
        token: data.token,
        email: data.email || cleanEmail,
      });
    } catch {
      setErrorMessage('Network error while creating account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Sign Up with Google (instant verified Google account + Firestore)
  const handleSignUpWithGoogle = async () => {
    setErrorMessage(null);

    const profileError = validateProfileFields();
    if (profileError) {
      setErrorMessage(profileError);
      return;
    }

    const draft = buildProfileDraft();
    setSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const loaded = await loadExistingFirestoreProfile(user);
      if (!loaded) {
        await saveGoogleProfileToFirestore(user, draft);
      }
    } catch (err) {
      setErrorMessage(formatGoogleAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Login with Email & Password (server-side scrypt verification)
  const handleLoginWithEmail = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 1) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
        email?: string;
        profile?: UserProfile;
      };

      if (!res.ok || !data.token || !data.profile) {
        setErrorMessage(data.error || 'Incorrect email or password.');
        return;
      }

      onProfileReady(data.profile, {
        token: data.token,
        email: data.email || cleanEmail,
      });
    } catch {
      setErrorMessage('Network error while logging in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Login with Google
  const handleLoginWithGoogle = async () => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const loaded = await loadExistingFirestoreProfile(user);
      if (!loaded) {
        setFullName(user.displayName || '');
        setMode('signup');
      }
    } catch (err) {
      setErrorMessage(formatGoogleAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-[100dvh] overflow-x-clip bg-[#f4f8ff] flex flex-col">
      {/* Native Android Top App Bar with Language Switcher & Emergency SOS */}
      <header
        className="sticky top-0 z-20 bg-blue-700 text-white border-b border-blue-800 px-3 py-2.5"
        style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
      >
        <div className="dk-app-inner flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl overflow-hidden bg-white border border-white/80 shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/image_1f8429b1_6758b084.jpg"
                alt="Doctors Khoj"
                className="w-full h-full object-cover translate-y-[9%] scale-[2.15]"
              />
            </span>
            <span className="text-base font-extrabold tracking-tight truncate">
              {t.brandName === 'Doctors Khoj' ? (
                <>
                  <span className="text-white">Doctors </span>
                  <span className="text-blue-200">Khoj</span>
                </>
              ) : (
                <span className="text-white">{t.brandName}</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center p-0.5 bg-white/15 rounded-xl border border-white/20">
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'bn', label: 'বাংলা' },
                  { code: 'hi', label: 'हिन्दी' },
                ] as Array<{ code: LanguageCode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLanguage(opt.code)}
                  className={`min-h-[32px] px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    lang === opt.code
                      ? 'bg-white text-blue-800 shadow-xs'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenEmergency}
              aria-label={t.emergencyButton}
              className="min-h-[34px] px-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold inline-flex items-center gap-1 ring-1 ring-white/30 cursor-pointer whitespace-nowrap"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>SOS</span>
            </button>
          </div>
        </div>
      </header>

      {/* Native Android Full-Width Auth Screen */}
      <main className="dk-app-inner flex-1 flex flex-col p-3 pb-8">
        <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-blue-900 text-white p-5 space-y-1.5">
            <h1 className="text-xl font-extrabold tracking-tight">
              {needsProfileCompletion ? t.authCompleteProfileTitle : t.authWelcomeTitle}
            </h1>
            <p className="text-xs text-blue-100 leading-relaxed">
              {needsProfileCompletion ? t.authCompleteProfileSubtitle : t.authWelcomeSubtitle}
            </p>
          </div>

          <div className="p-4 space-y-5">
            {/* Sign Up vs Login Tabs (hidden if already signed in and finishing profile) */}
            {!needsProfileCompletion ? (
              <div
                role="tablist"
                aria-label="Account Mode"
                className="grid grid-cols-2 p-1.5 bg-slate-100 rounded-2xl gap-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveMode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[48px] rounded-xl text-base font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    effectiveMode === 'signup'
                      ? 'bg-white text-blue-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-5 h-5" aria-hidden="true" />
                  <span>{t.authSignUpTab}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveMode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[48px] rounded-xl text-base font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    effectiveMode === 'login'
                      ? 'bg-white text-blue-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-5 h-5" aria-hidden="true" />
                  <span>{t.authLoginTab}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-sm">
                <span className="font-semibold text-blue-950 truncate">
                  {firebaseUser?.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut(auth)}
                  className="text-xs font-bold text-slate-700 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.signOutLabel}</span>
                </button>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm font-semibold leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            {effectiveMode === 'signup' ? (
              <form onSubmit={handleSignUpSubmit} className="space-y-5">
                {/* 1. Full Name & 2. Age */}
                <div className="grid grid-cols-1 gap-3.5">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-bold text-slate-800">{t.fieldFullName} *</span>
                    <input
                      type="text"
                      required
                      minLength={PROFILE_LIMITS.fullNameMin}
                      maxLength={PROFILE_LIMITS.fullNameMax}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Subrata Chatterjee"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-sm text-slate-900 bg-white"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-bold text-slate-800">{t.fieldAge} *</span>
                    <input
                      type="number"
                      required
                      min={PROFILE_LIMITS.ageMin}
                      max={PROFILE_LIMITS.ageMax}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g., 42"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-sm text-slate-900 bg-white tabular-nums"
                    />
                  </label>
                </div>

                {/* 3. Mobile Number */}
                <label className="block space-y-1.5">
                  <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <Phone className="w-4 h-4 text-blue-700" aria-hidden="true" />
                    <span>{t.fieldMobileNumber} *</span>
                  </span>
                  <input
                    type="tel"
                    required
                    minLength={PROFILE_LIMITS.mobileMin}
                    maxLength={PROFILE_LIMITS.mobileMax}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98300 00000"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-sm font-mono text-slate-900 bg-white"
                  />
                </label>

                {/* 4. Email & 5. Password (for new Sign Up) */}
                {!needsProfileCompletion && (
                  <div className="grid grid-cols-1 gap-3.5">
                    <label className="block space-y-1.5">
                      <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <Mail className="w-4 h-4 text-blue-700" aria-hidden="true" />
                        <span>{t.fieldEmail} *</span>
                      </span>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base text-slate-900 bg-white"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <Lock className="w-4 h-4 text-blue-700" aria-hidden="true" />
                        <span>{t.fieldPassword} *</span>
                      </span>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={t.fieldPasswordHint}
                          className="w-full min-h-[48px] pl-4 pr-12 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base text-slate-900 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </label>
                  </div>
                )}

                {/* 6. Full Address */}
                <label className="block space-y-1.5">
                  <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-blue-700" aria-hidden="true" />
                    <span>{t.fieldAddress} *</span>
                  </span>
                  <textarea
                    required
                    rows={2}
                    minLength={PROFILE_LIMITS.addressMin}
                    maxLength={PROFILE_LIMITS.addressMax}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Street, Area, City, PIN Code"
                    className="w-full p-3.5 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base text-slate-900 bg-white"
                  />
                </label>

                {/* 7. Blood Group */}
                <label className="block space-y-1.5">
                  <span className="text-sm font-bold text-slate-800">{t.yourBloodGroup}</span>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                    className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base font-mono font-bold text-red-700 bg-white cursor-pointer"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Any Health Problem? */}
                <div className="rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
                  <p className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <HeartPulse className="w-5 h-5 text-blue-800 shrink-0" aria-hidden="true" />
                    <span>{t.fieldHasHealthIssue}</span>
                  </p>

                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setHasHealthIssue(false)}
                      aria-pressed={!hasHealthIssue}
                      className={`min-h-[48px] px-4 rounded-xl border-2 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        !hasHealthIssue
                          ? 'bg-emerald-800 text-white border-emerald-900'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.fieldNo}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHasHealthIssue(true)}
                      aria-pressed={hasHealthIssue}
                      className={`min-h-[48px] px-4 rounded-xl border-2 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        hasHealthIssue
                          ? 'bg-blue-800 text-white border-blue-900'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <HeartPulse className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.fieldYes}</span>
                    </button>
                  </div>

                  {hasHealthIssue && (
                    <div className="space-y-3 pt-1">
                      <label className="block space-y-1.5">
                        <span className="text-sm font-bold text-slate-800">
                          {t.fieldHealthIssueDetails} *
                        </span>
                        <textarea
                          rows={2}
                          required={hasHealthIssue}
                          maxLength={PROFILE_LIMITS.healthIssueMax}
                          value={healthIssueDetails}
                          onChange={(e) => setHealthIssueDetails(e.target.value)}
                          placeholder={t.fieldHealthIssuePlaceholder}
                          className="w-full p-3.5 rounded-xl border-2 border-blue-300 focus:border-blue-700 text-base text-slate-900 bg-white"
                        />
                      </label>

                      <div className="flex flex-wrap gap-2">
                        {QUICK_CONDITIONS[lang].map((cond) => (
                          <button
                            key={cond}
                            type="button"
                            onClick={() => toggleQuickCondition(cond)}
                            className="min-h-[36px] px-3 rounded-lg bg-white border border-slate-300 hover:border-blue-600 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer"
                          >
                            + {cond}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[54px] px-6 rounded-2xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-base sm:text-lg font-extrabold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>
                      {submitting
                        ? '...'
                        : needsProfileCompletion
                        ? t.authSaveProfileBtn
                        : t.authCreateAccountBtn}
                    </span>
                  </button>

                  {!needsProfileCompletion && (
                    <>
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-400">
                        <span className="h-px bg-slate-200 flex-1" />
                        <span>{t.authOrDivider}</span>
                        <span className="h-px bg-slate-200 flex-1" />
                      </div>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleSignUpWithGoogle}
                        className="w-full min-h-[50px] px-6 rounded-2xl border-2 border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-900 text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>{t.authSignUpGoogleBtn}</span>
                      </button>
                    </>
                  )}
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {t.authLoginHint}
                </p>

                <form onSubmit={handleLoginWithEmail} className="space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-blue-700" aria-hidden="true" />
                      <span>{t.fieldEmail} *</span>
                    </span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base text-slate-900 bg-white"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-blue-700" aria-hidden="true" />
                      <span>{t.fieldPassword} *</span>
                    </span>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.fieldPasswordHint}
                        className="w-full min-h-[48px] pl-4 pr-12 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base text-slate-900 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[54px] px-6 rounded-2xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-base sm:text-lg font-extrabold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <LogIn className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{submitting ? '...' : t.authLoginEmailBtn}</span>
                  </button>
                </form>

                <div className="flex items-center gap-3 text-xs font-bold text-slate-400">
                  <span className="h-px bg-slate-200 flex-1" />
                  <span>{t.authOrDivider}</span>
                  <span className="h-px bg-slate-200 flex-1" />
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleLoginWithGoogle}
                  className="w-full min-h-[52px] px-6 rounded-2xl border-2 border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-900 text-base font-bold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <span>{submitting ? '...' : t.authLoginGoogleBtn}</span>
                </button>

                <p className="text-xs sm:text-sm text-slate-600 flex items-center justify-center gap-1.5 pt-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>{t.authExistingAccountHint}</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
