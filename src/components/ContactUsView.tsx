import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import {
  CONTACT_LIMITS,
  MOBILE_PATTERN,
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import type { UIStrings } from '../i18n/translations';
import type { ContactMessageRecord, UserProfile } from '../types/healthcare';

interface ContactUsViewProps {
  profile: UserProfile;
  authToken: string | null;
  t: UIStrings;
}

export function ContactUsView({ profile, authToken, t }: ContactUsViewProps) {
  const [senderName, setSenderName] = useState(profile.fullName);
  const [mobileNumber, setMobileNumber] = useState(profile.mobileNumber || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ContactMessageRecord[]>([]);

  useEffect(() => {
    let active = true;

    if (authToken) {
      fetch('/api/contact', {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => (res.ok ? res.json() : { messages: [] }))
        .then((data: { messages?: ContactMessageRecord[] }) => {
          if (active && Array.isArray(data.messages)) {
            setHistory(data.messages);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const loadMyMessages = async () => {
      try {
        const q = query(
          collection(db, 'contactMessages'),
          where('uid', '==', uid),
          limit(20)
        );
        const snap = await getDocs(q);
        if (!active) return;
        const rows: ContactMessageRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt as { toDate?: () => Date } | undefined;
          return {
            id: d.id,
            uid: String(data.uid || uid),
            senderName: String(data.senderName || ''),
            mobileNumber: String(data.mobileNumber || ''),
            subject: String(data.subject || ''),
            message: String(data.message || ''),
            status: 'submitted',
            createdAtText: ts?.toDate ? ts.toDate().toLocaleString() : 'Just now',
          };
        });
        setHistory(rows);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'contactMessages');
      }
    };

    void loadMyMessages();
    return () => {
      active = false;
    };
  }, [authToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitted(false);

    const cleanName = senderName.trim();
    const cleanMobile = mobileNumber.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < CONTACT_LIMITS.senderNameMin) {
      setError('Please enter your name.');
      return;
    }
    if (!MOBILE_PATTERN.test(cleanMobile)) {
      setError('Please enter a valid mobile number (7 to 20 digits).');
      return;
    }
    if (cleanSubject.length < CONTACT_LIMITS.subjectMin) {
      setError('Please enter a short subject.');
      return;
    }
    if (cleanMessage.length < CONTACT_LIMITS.messageMin) {
      setError('Please write at least 5 characters in your message.');
      return;
    }

    if (authToken) {
      setSubmitting(true);
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            senderName: cleanName.slice(0, CONTACT_LIMITS.senderNameMax),
            mobileNumber: cleanMobile.slice(0, CONTACT_LIMITS.mobileMax),
            subject: cleanSubject.slice(0, CONTACT_LIMITS.subjectMax),
            message: cleanMessage.slice(0, CONTACT_LIMITS.messageMax),
          }),
        });
        const data = (await res.json()) as { error?: string; message?: ContactMessageRecord };
        if (!res.ok || !data.message) {
          setError(data.error || 'Could not send message right now.');
          return;
        }
        setHistory((prev) => [data.message!, ...prev]);
        setSubject('');
        setMessage('');
        setSubmitted(true);
      } catch {
        setError('Network error while sending message.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const uid = auth.currentUser?.uid;
    if (!uid) {
      setError('Please sign in to send a message.');
      return;
    }

    setSubmitting(true);
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const path = `contactMessages/${messageId}`;

    try {
      await setDoc(doc(db, 'contactMessages', messageId), {
        uid,
        senderName: cleanName.slice(0, CONTACT_LIMITS.senderNameMax),
        mobileNumber: cleanMobile.slice(0, CONTACT_LIMITS.mobileMax),
        subject: cleanSubject.slice(0, CONTACT_LIMITS.subjectMax),
        message: cleanMessage.slice(0, CONTACT_LIMITS.messageMax),
        status: 'submitted',
        createdAt: serverTimestamp(),
      });

      setHistory((prev) => [
        {
          id: messageId,
          uid,
          senderName: cleanName,
          mobileNumber: cleanMobile,
          subject: cleanSubject,
          message: cleanMessage,
          status: 'submitted',
          createdAtText: 'Just now',
        },
        ...prev,
      ]);
      setSubject('');
      setMessage('');
      setSubmitted(true);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t.contactTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
          {t.contactSubtitle}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4">
        {/* Direct Helpline & Contact Details */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">{t.contactHelplineHeading}</h2>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-900">
                24/7 Patient Help Desk
              </p>
              <a
                href="tel:+913340001080"
                className="font-mono text-lg font-extrabold text-slate-900 hover:text-blue-900 flex items-center gap-2"
              >
                <Phone className="w-5 h-5 text-blue-800 shrink-0" aria-hidden="true" />
                <span>+91 33 4000 1080</span>
              </a>
            </div>

            <a
              href="https://wa.me/919830001080?text=Hello%20Doctors%20Khoj%20Support%2C%20I%20need%20help%20finding%20a%20doctor%20or%20blood%20bank."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>WhatsApp Care Desk</span>
            </a>

            <div className="space-y-3 text-sm text-slate-700 pt-2">
              <p className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
                <span>support@doctorskhoj.care</span>
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
                <span>42 Gariahat Road, Golpark, Kolkata 700019, West Bengal</span>
              </p>
              <p className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Support Desk: 24 Hours · 7 Days (Emergency Helplines: 108 / 102 / 112)</span>
              </p>
            </div>
          </div>
        </section>

        {/* Contact Message Form */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">{t.contactFormTitle}</h2>

          {submitted && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>{t.contactSentSuccess}</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-slate-800">{t.fieldFullName} *</span>
                <input
                  type="text"
                  required
                  minLength={CONTACT_LIMITS.senderNameMin}
                  maxLength={CONTACT_LIMITS.senderNameMax}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-bold text-slate-800">{t.fieldMobileNumber} *</span>
                <input
                  type="tel"
                  required
                  minLength={CONTACT_LIMITS.mobileMin}
                  maxLength={CONTACT_LIMITS.mobileMax}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="+91 98300 00000"
                  className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base font-mono"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-slate-800">{t.contactSubjectLabel} *</span>
              <input
                type="text"
                required
                minLength={CONTACT_LIMITS.subjectMin}
                maxLength={CONTACT_LIMITS.subjectMax}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t.contactSubjectPlaceholder}
                className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-slate-800">{t.contactMessageLabel} *</span>
              <textarea
                rows={4}
                required
                minLength={CONTACT_LIMITS.messageMin}
                maxLength={CONTACT_LIMITS.messageMax}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.contactMessagePlaceholder}
                className="w-full p-4 rounded-xl border-2 border-slate-300 focus:border-blue-700 text-base"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[50px] px-6 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submitting ? '...' : t.contactSendBtn}</span>
            </button>
          </form>
        </section>
      </div>

      {/* User's Submitted Inquiries */}
      {history.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">{t.contactRecentHeading}</h2>
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900 text-base">{item.subject}</p>
                  <span className="text-xs font-mono text-slate-500">{item.createdAtText}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{item.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
