'use client';

import { useCallback, useEffect, useState } from 'react';
import { KEY, EVENT, readAudience } from './audience';

export type Audience = 'simple' | 'pro';

/** The view the visitor chose (see audience.js); 'pro' until the browser is read, so the page never flashes a smaller menu. */
export function useAudience() {
  const [audience, setAudience] = useState<Audience>('pro');
  useEffect(() => {
    const read = () => setAudience(readAudience(window.localStorage));
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener('storage', read);
    return () => { window.removeEventListener(EVENT, read); window.removeEventListener('storage', read); };
  }, []);
  const choose = useCallback((a: Audience) => {
    window.localStorage.setItem(KEY, a);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { audience, choose };
}
