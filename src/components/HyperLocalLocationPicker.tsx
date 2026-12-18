import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Globe,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  WEST_BENGAL_DISTRICTS,
  type DistrictOption,
} from '../data/doctorsKhojData';

interface LocationSuggestion {
  id: string;
  label: string;
  shortLabel: string;
  area?: string;
  town?: string;
  state?: string;
  country?: string;
  coordinates: { lat: number; lng: number };
}

const GLOBAL_POPULAR_LOCALITIES: DistrictOption[] = [
  { id: 'gl-islampur', nameEn: 'Islampur, Uttar Dinajpur', nameBn: 'ইসলামপুর', fullLabel: 'Islampur, Uttar Dinajpur, West Bengal, India', lat: 26.2651, lng: 88.1897, isCustom: true },
  { id: 'gl-delhi', nameEn: 'Connaught Place, New Delhi', nameBn: 'নয়াদিল্লি', fullLabel: 'Connaught Place, New Delhi, India', lat: 28.6315, lng: 77.2167, isCustom: true },
  { id: 'gl-mumbai', nameEn: 'Andheri West, Mumbai', nameBn: 'মুম্বাই', fullLabel: 'Andheri West, Mumbai, Maharashtra, India', lat: 19.1197, lng: 72.8464, isCustom: true },
  { id: 'gl-dhaka', nameEn: 'Dhanmondi, Dhaka', nameBn: 'ধানমন্ডি, ঢাকা', fullLabel: 'Dhanmondi, Dhaka, Bangladesh', lat: 23.7461, lng: 90.3742, isCustom: true },
  { id: 'gl-london', nameEn: 'Westminster, London', nameBn: 'লন্ডন, UK', fullLabel: 'Westminster, London, United Kingdom', lat: 51.4975, lng: -0.1357, isCustom: true },
  { id: 'gl-nyc', nameEn: 'Manhattan, New York', nameBn: 'নিউ ইয়র্ক, USA', fullLabel: 'Manhattan, New York, NY, USA', lat: 40.7831, lng: -73.9712, isCustom: true },
];

interface HyperLocalLocationPickerProps {
  selectedLocation: DistrictOption;
  onSelectLocation: (loc: DistrictOption) => void;
  onDetectGps: () => void;
  locatingGps: boolean;
  onOpenCompounderPanel: () => void;
}

export function HyperLocalLocationPicker({
  selectedLocation,
  onSelectLocation,
  onDetectGps,
  locatingGps,
  onOpenCompounderPanel,
}: HyperLocalLocationPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  // Debounced live hyper-local & worldwide autocomplete (villages, towns, streets, PIN/ZIP codes, global cities)
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setSuggestions([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(
          `/api/location/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          results?: LocationSuggestion[];
          error?: string;
        };
        if (!res.ok) {
          setSearchError(data.error || 'Could not search location right now.');
          setSuggestions([]);
        } else {
          setSuggestions(Array.isArray(data.results) ? data.results : []);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('Could not reach location search. Try again or pick below.');
        }
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const handleApplySuggestion = (item: LocationSuggestion) => {
    const primaryName = item.shortLabel || item.label.split(',')[0].trim();
    onSelectLocation({
      id: `loc-${item.id}`,
      nameEn: primaryName,
      nameBn: primaryName,
      fullLabel: item.label,
      lat: item.coordinates.lat,
      lng: item.coordinates.lng,
      isCustom: true,
    });
    setQuery('');
    setSuggestions([]);
    setOpen(false);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    if (suggestions.length > 0) {
      handleApplySuggestion(suggestions[0]);
      return;
    }

    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/location/search?q=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as { results?: LocationSuggestion[]; error?: string };
      if (res.ok && data.results && data.results.length > 0) {
        handleApplySuggestion(data.results[0]);
      } else {
        setSearchError(
          `No exact map match for "${trimmed}". Try adding district, state, country, or PIN/ZIP code.`
        );
      }
    } catch {
      setSearchError('Unable to look up location right now. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const displayTitle = selectedLocation.isCustom
    ? selectedLocation.nameEn
    : `${selectedLocation.nameEn} (${selectedLocation.nameBn})`;

  return (
    <div className="relative">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/22 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer min-w-0 flex-1 text-left"
        >
          <MapPin className="w-3.5 h-3.5 text-cyan-200 shrink-0" aria-hidden="true" />
          <span className="truncate">{displayTitle}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 ml-auto transition-transform ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={onDetectGps}
          disabled={locatingGps}
          title="Use My Current Location (GPS)"
          className="min-h-[40px] px-2.5 rounded-xl bg-white/15 hover:bg-white/22 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {locatingGps ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <LocateFixed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{locatingGps ? 'Detecting...' : 'Use GPS'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCompounderPanel}
          title="Doctor & Compounder Live Queue Control Panel"
          className="min-h-[40px] px-2.5 rounded-xl bg-white/15 hover:bg-white/22 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Clinic PIN</span>
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-2 bg-white text-slate-900 rounded-2xl border border-[#E2E8F0] shadow-2xl p-3.5 z-40 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#00897B]" aria-hidden="true" />
                <span>Search Any Village, Town, Locality, Street or PIN/ZIP Worldwide</span>
              </p>
              <p className="text-[11px] font-semibold text-[#00897B]">
                যেকোনো গ্রাম, শহর, পাড়া, রাস্তা বা পিন/জিপ কোড লিখুন (যেমন: Islampur, 711314, London)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close location picker"
              className="min-h-[34px] min-w-[34px] rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Prominent Use My Current Location (GPS) Action */}
          <button
            type="button"
            onClick={() => {
              onDetectGps();
              setOpen(false);
            }}
            disabled={locatingGps}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#E0F2F1] hover:bg-[#B2DFDB] text-[#00695C] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LocateFixed className="w-4 h-4 shrink-0" />
            <span>
              {locatingGps
                ? 'Detecting exact area via GPS...'
                : 'Use My Current Location (GPS) · বর্তমান লোকেশন'}
            </span>
          </button>

          <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type village, town, street, PIN/ZIP or city (e.g. Islampur, Dhaka, 10001)..."
                className="w-full min-h-[42px] pl-9 pr-8 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] focus:border-[#00897B] text-xs font-semibold text-slate-900 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSuggestions([]);
                    setSearchError(null);
                  }}
                  aria-label="Clear location query"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={searching || query.trim().length < 2}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#00897B] hover:bg-[#00695C] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer shrink-0"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Set'}
            </button>
          </form>

          {searchError && (
            <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {searchError}
            </p>
          )}

          {/* Live Hyper-Local & Global Autocomplete Suggestions */}
          {suggestions.length > 0 && (
            <div className="space-y-1 max-h-56 overflow-y-auto">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                Matching Areas, Towns, PIN/ZIP &amp; Global Places
              </p>
              {suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleApplySuggestion(item)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl hover:bg-[#E0F2F1] text-left flex items-start gap-2 transition-colors cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {item.shortLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{item.label}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Popular Local & Global Shortcuts (Optional convenience, no restriction) */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Popular Localities &amp; Global Cities (অন্য যেকোনো জায়গা উপরে লিখুন)
            </p>
            <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto">
              {[...GLOBAL_POPULAR_LOCALITIES, ...WEST_BENGAL_DISTRICTS].map((dist) => {
                const active = dist.id === selectedLocation.id;
                return (
                  <button
                    key={dist.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation(dist);
                      setOpen(false);
                    }}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E0F2F1] text-[#00695C]'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="truncate">{dist.nameEn}</span>
                    {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#00897B] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
