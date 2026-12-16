import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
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
  coordinates: { lat: number; lng: number };
}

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

  // Debounced live hyper-local search (villages, towns, localities, landmarks, 6-digit PIN codes)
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
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const handleApplySuggestion = (item: LocationSuggestion) => {
    onSelectLocation({
      id: `loc-${item.id}`,
      nameEn: item.shortLabel || item.label.split(',')[0].trim(),
      nameBn: item.shortLabel || item.label.split(',')[0].trim(),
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
          `No exact map match for "${trimmed}". Try adding district/city or 6-digit PIN code.`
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
          className="min-h-[40px] px-2.5 rounded-xl bg-white/15 hover:bg-white/22 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <LocateFixed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{locatingGps ? 'GPS...' : 'GPS'}</span>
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
        <div className="absolute left-0 right-0 mt-2 bg-white text-slate-900 rounded-2xl border border-[#E2E8F0] shadow-2xl p-3 z-40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Enter Any Village, Town, Locality, Landmark or PIN Code
              </p>
              <p className="text-[11px] font-semibold text-[#00897B]">
                যেকোনো গ্রাম, শহর, পাড়া, ল্যান্ডমার্ক বা ৬ সংখ্যার পিন কোড লিখুন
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

          <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Shyampur, Ballygunge, 700019, 711314, Sector V..."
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

          {/* Live Hyper-Local Suggestions */}
          {suggestions.length > 0 && (
            <div className="space-y-1 max-h-52 overflow-y-auto">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                Matching Localities &amp; PIN Codes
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

          {/* Quick Popular Areas & Towns (Optional shortcuts — not a restriction) */}
          <div className="space-y-1.5 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Quick Shortcuts (দ্রুত বাছাই)
              </p>
              <button
                type="button"
                onClick={() => {
                  onDetectGps();
                  setOpen(false);
                }}
                className="text-[11px] font-extrabold text-[#00897B] hover:text-[#00695C] inline-flex items-center gap-1 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>Use Exact GPS</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto">
              {WEST_BENGAL_DISTRICTS.map((dist) => {
                const active = !selectedLocation.isCustom && dist.id === selectedLocation.id;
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
                    <span className="truncate">
                      {dist.nameEn}
                    </span>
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
