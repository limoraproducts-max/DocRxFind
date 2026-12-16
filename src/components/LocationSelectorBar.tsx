import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  Home,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { UIStrings } from '../i18n/translations';
import type { GeoCoordinates, LanguageCode } from '../types/healthcare';

export interface LocationSelection {
  coordinates: GeoCoordinates;
  label: string;
  source: 'gps' | 'search' | 'profile' | 'default';
}

interface LocationOption {
  id: string;
  label: string;
  shortLabel: string;
  coordinates?: GeoCoordinates;
  googlePrediction?: google.maps.places.PlacePrediction;
}

interface GooglePlacesSuggestBridgeProps {
  query: string;
  onSuggestions: (items: LocationOption[]) => void;
  sessionResetCounter: number;
}

/**
 * Mounted ONLY when <APIProvider> is active (hasMapsApiKey === true).
 * Uses modern Places API (New) AutocompleteSuggestion + AutocompleteSessionToken
 * with debounce, deduplication, and zero auto-retries on error.
 */
function GooglePlacesSuggestBridge({
  query,
  onSuggestions,
  sessionResetCounter,
}: GooglePlacesSuggestBridgeProps) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const onSuggestionsRef = useRef(onSuggestions);

  useEffect(() => {
    onSuggestionsRef.current = onSuggestions;
  });

  useEffect(() => {
    sessionTokenRef.current = null;
    lastKeyRef.current = null;
  }, [sessionResetCounter]);

  const trimmed = query.trim();

  useEffect(() => {
    if (!placesLib) return;
    if (trimmed.length < 2) {
      lastKeyRef.current = null;
      onSuggestionsRef.current([]);
      return;
    }

    const requestKey = `${trimmed.toLowerCase()}::${sessionResetCounter}`;
    if (lastKeyRef.current === requestKey) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['in'],
      })
        .then((res) => {
          if (cancelled) return;
          const mapped: LocationOption[] = [];
          for (const item of res.suggestions ?? []) {
            const pred = item.placePrediction;
            if (!pred) continue;
            const fullText = pred.text?.text || '';
            if (!fullText) continue;
            mapped.push({
              id: pred.placeId || fullText,
              label: fullText,
              shortLabel: pred.mainText?.text
                ? pred.secondaryText?.text
                  ? `${pred.mainText.text}, ${pred.secondaryText.text}`
                  : pred.mainText.text
                : fullText,
              googlePrediction: pred,
            });
          }
          onSuggestionsRef.current(mapped);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('429')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          onSuggestionsRef.current([]);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, trimmed, sessionResetCounter]);

  return null;
}

interface LocationSelectorBarProps {
  activeLabel: string;
  locationSource: 'gps' | 'search' | 'profile' | 'default';
  locating: boolean;
  liveSearching: boolean;
  locationError: string | null;
  profileAddress?: string;
  hasMapsApiKey: boolean;
  lang: LanguageCode;
  t: UIStrings;
  onUseGps: () => void;
  onSelectLocation: (selection: LocationSelection) => void;
  onUseProfileAddress: () => void;
  onClearError: () => void;
}

const LOCALIZED_COPY: Record<
  LanguageCode,
  {
    currentArea: string;
    sortedBadge: string;
    inputPlaceholder: string;
    setBtn: string;
    useHomeAddr: string;
    searchingArea: string;
    gpsTag: string;
    selectedTag: string;
    noLocationFound: string;
  }
> = {
  en: {
    currentArea: 'Showing care near',
    sortedBadge: 'Nearest to Farthest (km)',
    inputPlaceholder: 'Enter area, village, city, or PIN code (e.g. Shyampur, Howrah, 711314)...',
    setBtn: 'Set Location',
    useHomeAddr: 'Use My Profile Address',
    searchingArea: 'Finding nearby hospitals, doctors & blood banks...',
    gpsTag: 'Live GPS',
    selectedTag: 'Selected Area',
    noLocationFound: 'Location not found. Try adding your district, city, or 6-digit PIN code.',
  },
  bn: {
    currentArea: 'কাছাকাছি পরিষেবা দেখাচ্ছে',
    sortedBadge: 'কম কিমি থেকে বেশি কিমি',
    inputPlaceholder: 'এলাকা, গ্রাম, শহর বা পিন কোড লিখুন (যেমন: Shyampur, Howrah, 711314)...',
    setBtn: 'লোকেশন সেট করুন',
    useHomeAddr: 'আমার প্রোফাইল ঠিকানা ব্যবহার করুন',
    searchingArea: 'এই এলাকার কাছাকাছি হাসপাতাল, ডাক্তার ও ব্লাড ব্যাংক খোঁজা হচ্ছে...',
    gpsTag: 'লাইভ GPS',
    selectedTag: 'নির্বাচিত এলাকা',
    noLocationFound: 'লোকেশন খুঁজে পাওয়া যায়নি। জেলা, শহর বা পিন কোড দিয়ে আবার চেষ্টা করুন।',
  },
  hi: {
    currentArea: 'इसके पास सेवाएं दिख रही हैं',
    sortedBadge: 'कम किमी से ज्यादा किमी',
    inputPlaceholder: 'इलाका, गांव, शहर या पिन कोड लिखें (जैसे: Howrah, Patna, 711314)...',
    setBtn: 'लोकेशन सेट करें',
    useHomeAddr: 'मेरा प्रोफाइल पता चुनें',
    searchingArea: 'आस-पास के अस्पताल, डॉक्टर और ब्लड बैंक खोजे जा रहे हैं...',
    gpsTag: 'लाइव GPS',
    selectedTag: 'चुना गया इलाका',
    noLocationFound: 'लोकेशन नहीं मिला। कृपया जिला, शहर या 6 अंकों का पिन कोड लिखें।',
  },
};

export function LocationSelectorBar({
  activeLabel,
  locationSource,
  locating,
  liveSearching,
  locationError,
  profileAddress,
  hasMapsApiKey,
  lang,
  t,
  onUseGps,
  onSelectLocation,
  onUseProfileAddress,
  onClearError,
}: LocationSelectorBarProps) {
  const copy = LOCALIZED_COPY[lang];
  const [query, setQuery] = useState('');
  const [googleSuggestions, setGoogleSuggestions] = useState<LocationOption[]>([]);
  const [serverSuggestions, setServerSuggestions] = useState<LocationOption[]>([]);
  const [searchingInput, setSearchingInput] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [sessionResetCounter, setSessionResetCounter] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Debounced server fallback suggestions (runs when Google suggestions are unavailable or empty)
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setServerSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetch(`/api/location/search?q=${encodeURIComponent(trimmed)}`)
        .then((res) => (res.ok ? res.json() : { results: [] }))
        .then((data: { results?: LocationOption[] }) => {
          if (!cancelled && Array.isArray(data.results)) {
            setServerSuggestions(data.results);
          }
        })
        .catch(() => {
          if (!cancelled) setServerSuggestions([]);
        });
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const combinedSuggestions =
    googleSuggestions.length > 0 ? googleSuggestions : serverSuggestions;

  const handlePickOption = useCallback(
    async (opt: LocationOption) => {
      setInlineError(null);
      onClearError();
      setDropdownOpen(false);

      if (opt.googlePrediction) {
        setSearchingInput(true);
        try {
          const place = opt.googlePrediction.toPlace();
          await place.fetchFields({
            fields: ['location', 'displayName', 'formattedAddress'],
          });
          setSessionResetCounter((c) => c + 1);
          const loc = place.location;
          if (loc) {
            const lat = typeof loc.lat === 'function' ? (loc.lat as () => number)() : Number(loc.lat);
            const lng = typeof loc.lng === 'function' ? (loc.lng as () => number)() : Number(loc.lng);
            const resolvedLabel = place.formattedAddress || place.displayName || opt.shortLabel;
            setQuery('');
            onSelectLocation({
              coordinates: { lat, lng },
              label: resolvedLabel.split(',').slice(0, 3).join(',').trim() || resolvedLabel,
              source: 'search',
            });
            return;
          }
        } catch {
          // Fall back to server geocode for the chosen text
        } finally {
          setSearchingInput(false);
        }
      }

      if (opt.coordinates) {
        setQuery('');
        onSelectLocation({
          coordinates: opt.coordinates,
          label: opt.shortLabel || opt.label,
          source: 'search',
        });
        return;
      }

      // Geocode by text label via server proxy
      setSearchingInput(true);
      try {
        const res = await fetch(`/api/location/search?q=${encodeURIComponent(opt.label)}`);
        const data = (await res.json()) as { results?: LocationOption[] };
        const first = data.results?.[0];
        if (first?.coordinates) {
          setQuery('');
          onSelectLocation({
            coordinates: first.coordinates,
            label: first.shortLabel || first.label,
            source: 'search',
          });
        } else {
          setInlineError(copy.noLocationFound);
        }
      } catch {
        setInlineError(copy.noLocationFound);
      } finally {
        setSearchingInput(false);
      }
    },
    [copy.noLocationFound, onClearError, onSelectLocation]
  );

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setInlineError(null);
    onClearError();
    setDropdownOpen(false);

    if (combinedSuggestions.length > 0) {
      await handlePickOption(combinedSuggestions[0]);
      return;
    }

    setSearchingInput(true);
    try {
      const res = await fetch(`/api/location/search?q=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as { results?: LocationOption[] };
      const first = data.results?.[0];
      if (first?.coordinates) {
        setQuery('');
        onSelectLocation({
          coordinates: first.coordinates,
          label: first.shortLabel || first.label,
          source: 'search',
        });
      } else {
        setInlineError(copy.noLocationFound);
      }
    } catch {
      setInlineError(copy.noLocationFound);
    } finally {
      setSearchingInput(false);
    }
  };

  const displayError = inlineError || locationError;

  return (
    <div
      ref={containerRef}
      className="bg-blue-950 text-white rounded-2xl p-3.5 sm:p-5 space-y-3 sm:space-y-3.5 shadow-sm"
    >
      {hasMapsApiKey && (
        <GooglePlacesSuggestBridge
          query={query}
          onSuggestions={setGoogleSuggestions}
          sessionResetCounter={sessionResetCounter}
        />
      )}

      {/* Top Status Strip: Current Active Area + Nearest-to-Farthest Confirmation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-800 border border-blue-700 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-blue-200" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-blue-200">
              <span>{copy.currentArea}</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {locationSource === 'gps' ? copy.gpsTag : copy.selectedTag}
              </span>
            </div>
            <p className="text-sm sm:text-lg font-extrabold text-white leading-snug truncate">
              {activeLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-blue-100 bg-blue-900/90 border border-blue-800 px-2.5 py-1.5 rounded-xl max-w-full">
          {liveSearching ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-300 shrink-0" aria-hidden="true" />
              <span className="truncate">{copy.searchingArea}</span>
            </>
          ) : (
            <span className="leading-snug">{copy.sortedBadge}</span>
          )}
        </div>
      </div>

      {/* Location Input (Any Area/Village/PIN/City) + Live GPS Button */}
      <form onSubmit={handleManualSubmit} className="flex flex-col gap-2">
        <div className="relative w-full">
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
              setInlineError(null);
            }}
            placeholder={copy.inputPlaceholder}
            aria-label={copy.inputPlaceholder}
            className="w-full min-h-[46px] pl-10 pr-10 rounded-xl border border-blue-700 focus:border-white bg-white text-slate-900 placeholder:text-slate-500 text-sm font-medium"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setGoogleSuggestions([]);
                setServerSuggestions([]);
              }}
              aria-label="Clear location input"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Autocomplete Predictions Dropdown */}
          {dropdownOpen && combinedSuggestions.length > 0 && (
            <ul
              role="listbox"
              aria-label="Location suggestions"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-white text-slate-900 rounded-xl border-2 border-slate-200 shadow-xl divide-y divide-slate-100 max-h-64 overflow-y-auto"
            >
              {combinedSuggestions.map((opt) => (
                <li key={opt.id}>
                  <button
                    type="button"
                    onClick={() => void handlePickOption(opt)}
                    className="w-full text-left px-3.5 py-3 hover:bg-blue-50 flex items-start gap-2 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm font-semibold text-slate-900 leading-snug">
                      {opt.shortLabel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="submit"
            disabled={searchingInput || query.trim().length < 2}
            className="min-h-[44px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {searchingInput ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{copy.setBtn}</span>
          </button>

          <button
            type="button"
            onClick={onUseGps}
            disabled={locating}
            className="min-h-[44px] px-3 rounded-xl bg-white hover:bg-blue-50 disabled:opacity-70 text-blue-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-700 shrink-0" aria-hidden="true" />
            ) : (
              <Crosshair className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{locating ? t.locating : t.useMyLocation}</span>
          </button>
        </div>
      </form>

      {/* Quick 1-Tap Profile Address Shortcut + Clear GPS/Location Error Feedback */}
      {(profileAddress && profileAddress.trim().length >= 3) || displayError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {profileAddress && profileAddress.trim().length >= 3 ? (
            <button
              type="button"
              onClick={onUseProfileAddress}
              className="text-xs sm:text-sm font-bold text-blue-200 hover:text-white inline-flex items-center gap-1.5 underline underline-offset-4 cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {copy.useHomeAddr}: {profileAddress.slice(0, 48)}
                {profileAddress.length > 48 ? '...' : ''}
              </span>
            </button>
          ) : (
            <span />
          )}

          {displayError && (
            <p
              role="alert"
              className="text-xs sm:text-sm font-semibold text-amber-200 inline-flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{displayError}</span>
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
