import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { currentPlace, searchPlaces, Place } from '@/lib/places';

interface Props {
  label: string;
  placeholder: string;
  value: Place | null;
  onChange: (p: Place | null) => void;
  allowCurrent?: boolean;
  near?: { lat: number; lng: number } | null;
  icon?: React.ReactNode;
}

/** Search box with suggestions (and optionally "use my location"). */
export default function PlaceInput({ label, placeholder, value, onChange, allowCurrent, near, icon }: Props) {
  const [text, setText] = useState(value?.address || '');
  const [results, setResults] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => {
    setText(value?.address || '');
  }, [value]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    ctrl.current?.abort();
  }, []);

  const onType = (v: string) => {
    setText(v);
    setError('');
    if (value) onChange(null); // typing again means the old pick no longer applies
    if (timer.current) clearTimeout(timer.current);
    ctrl.current?.abort();
    if (v.trim().length < 3) {
      setResults([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      const c = new AbortController();
      ctrl.current = c;
      setBusy(true);
      try {
        const r = await searchPlaces(v, near || undefined, c.signal);
        setResults(r);
        setOpen(true);
        if (!r.length) setError('No places found. Try a nearby landmark or estate name.');
      } catch (e: any) {
        if (e?.name !== 'AbortError') setError('Search is unavailable right now. Try again in a moment.');
      } finally {
        if (ctrl.current === c) setBusy(false);
      }
    }, 350);
  };

  const pick = (p: Place) => {
    onChange(p);
    setText(p.address);
    setOpen(false);
    setResults([]);
  };

  const locate = async () => {
    setBusy(true);
    setError('');
    try {
      pick(await currentPlace());
    } catch (e: any) {
      setError(e?.message || 'We could not get your location.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative">
      <label className="mb-1 block text-sm font-semibold text-gray-700">{label}</label>
      <div className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100">
        <span className="text-emerald-700">{icon || <Search size={18} />}</span>
        <input
          value={text}
          onChange={(e) => onType(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
          autoComplete="off"
        />
        {busy && <Loader2 size={16} className="animate-spin text-gray-400" />}
        {allowCurrent && (
          <button type="button" onClick={locate} title="Use my location" className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50">
            <Crosshair size={18} />
          </button>
        )}
      </div>
      {value && <p className="mt-1 text-xs text-emerald-700">Selected</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {open && results.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-gray-200 bg-white shadow-lg">
          {results.map((p, i) => (
            <li key={`${p.lat}-${p.lng}-${i}`}>
              <button type="button" onClick={() => pick(p)} className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-emerald-50">
                <MapPin size={16} className="mt-0.5 shrink-0 text-emerald-700" />
                <span>
                  <span className="block font-semibold text-gray-900">{p.name}</span>
                  <span className="block text-xs text-gray-500">{p.address}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
