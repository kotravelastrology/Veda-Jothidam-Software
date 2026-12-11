'use client';

import { useEffect, useState } from 'react';
import { PlaceSearchInput } from '@/src/ui/PlaceSearchInput';

/**
 * The native's current location (PL9 Edit > Native's current location): where the person lives now, kept per person in this browser,
 * the way the Anka sound is. A localised Varshaphala or Tithi Pravesha is cast for it; the natal chart always stays at the birth place.
 */
export interface NativePlace { name: string; latitude: number; longitude: number; timeZone: string }

interface Keyed { year: number; month: number; day: number; hour: number; minute: number; latitude: number; longitude: number }

export const nativePlaceKey = (i: Keyed) =>
  `kotravel-native-place:${i.year}-${i.month}-${i.day}-${i.hour}-${i.minute}-${i.latitude}-${i.longitude}`;

function readPlace(key: string): NativePlace | null {
  try {
    const p = JSON.parse(localStorage.getItem(key) || 'null');
    return p && typeof p.name === 'string' && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && typeof p.timeZone === 'string' ? p : null;
  } catch {
    return null;
  }
}

/** The stored current place of the person whose birth input is given, and a setter (null forgets it). */
export function useNativePlace(input: Keyed | null): [NativePlace | null, (p: NativePlace | null) => void] {
  const key = input ? nativePlaceKey(input) : null;
  const [place, setPlace] = useState<NativePlace | null>(null);
  useEffect(() => { setPlace(key ? readPlace(key) : null); }, [key]);
  const save = (p: NativePlace | null) => {
    setPlace(p);
    if (!key) return;
    try {
      if (p) localStorage.setItem(key, JSON.stringify(p)); else localStorage.removeItem(key);
    } catch { /* storage unavailable: kept for this page only */ }
  };
  return [place, save];
}

/**
 * The box a page shows: the current place (search the atlas to set it), and a switch between the birth place and the current place.
 * `useCurrent` is the page's choice: the birth place unless the current place is chosen (picking a place chooses it).
 */
export function NativePlaceRow({ place, setPlace, useCurrent, setUseCurrent, birthPlaceName, note }: {
  place: NativePlace | null; setPlace: (p: NativePlace | null) => void;
  useCurrent: boolean; setUseCurrent: (v: boolean) => void; birthPlaceName?: string; note?: string;
}) {
  const [text, setText] = useState(place?.name ?? '');
  useEffect(() => setText(place?.name ?? ''), [place?.name]);
  return (
    <section id="native-place" className="bg-surface border border-line rounded-2xl p-4 mb-4 text-sm">
      <h2 className="font-semibold text-ink mb-1">ஜாதகரின் தற்போதைய ஊர்</h2>
      <p className="text-xs text-ink-soft mb-2">
        ஜாதகர் இப்போது வசிக்கும் ஊர். இந்தக் கணினியில் இந்த ஜாதகருக்கு மட்டும் சேமிக்கப்படும். ஜனன ஜாதகம் எப்போதும் பிறந்த ஊரிலேயே கணிக்கப்படும்.
      </p>
      {note && <p className="text-xs text-ink-soft mb-2">{note}</p>}
      <PlaceSearchInput
        value={text}
        onText={setText}
        onPick={(p) => { setPlace({ name: p.name, latitude: p.latitude, longitude: p.longitude, timeZone: p.timeZone }); setUseCurrent(true); }}
        placeholder="ஊரின் பெயர்"
        className="w-full px-3 py-1.5 text-sm bg-bg border border-line rounded-lg"
      />
      {place && (
        <>
          <p className="text-xs text-ink-soft tabular-nums mt-1">
            📍 {place.name} · {place.latitude.toFixed(4)}°, {place.longitude.toFixed(4)}° · {place.timeZone}
            <button type="button" onClick={() => { setPlace(null); setUseCurrent(false); }} className="ml-2 underline hover:text-rose">நீக்கு</button>
          </p>
          <div className="flex flex-wrap gap-4 mt-2" role="radiogroup" aria-label="கணிக்கும் ஊர்">
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={!useCurrent} onChange={() => setUseCurrent(false)} />
              பிறந்த ஊர்{birthPlaceName ? ` (${birthPlaceName})` : ''}
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={useCurrent} onChange={() => setUseCurrent(true)} />
              தற்போதைய ஊர் ({place.name})
            </label>
          </div>
        </>
      )}
    </section>
  );
}
