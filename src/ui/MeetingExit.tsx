'use client';

import { useEffect } from 'react';
import { useMeetingMode } from './useMeetingMode';

/** In meeting mode, the one thing left besides the page: a button (and Esc) to end it. */
export function MeetingExit() {
  const { on, end } = useMeetingMode();
  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [on, end]);
  if (!on) return null;
  return (
    <button
      type="button"
      onClick={end}
      className="fixed bottom-4 right-4 z-[90] rounded-full bg-ink/85 px-4 py-2 text-sm font-semibold text-surface shadow-lg backdrop-blur hover:bg-ink max-md:bottom-4"
      data-testid="meeting-exit"
    >
      ✕ சந்திப்பு முறையை முடி
    </button>
  );
}
