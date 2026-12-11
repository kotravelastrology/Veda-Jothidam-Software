'use client';

import { useEffect, useRef } from 'react';
import { useSettings } from './SettingsPanel';
import { utcOffsetMinutes } from '@/src/sources/places/timezone';

/** The astrologer's place (Edit > Astrologer's location) with its UTC offset now. */
export interface HerePlace { name: string; latitude: number; longitude: number; timeZone: string; offset: number }

/**
 * For pages about "here and now" (Prashna, horary, KP ruling planets, today's good times...): once the settings are read, `apply` is
 * called one time with the astrologer's place, so the page starts there instead of at a fixed city. A page applies it only to fields
 * the person has not changed yet.
 */
export function useHerePlace(apply: (p: HerePlace) => void) {
  const { settings, loaded } = useSettings();
  const done = useRef(false);
  const fn = useRef(apply);
  fn.current = apply;
  useEffect(() => {
    if (!loaded || done.current) return;
    done.current = true;
    const h = settings.astrologerPlace;
    let offset = 330;
    try { offset = utcOffsetMinutes(h.timeZone, Date.now()); } catch { /* unknown zone: India's offset */ }
    fn.current({ name: h.name, latitude: h.latitude, longitude: h.longitude, timeZone: h.timeZone, offset });
  }, [loaded, settings.astrologerPlace]);
}
