'use client';

import { useCallback, useEffect, useState } from 'react';

const EVENT = 'kotravel:meeting-changed';

const isOn = () => typeof document !== 'undefined' && document.documentElement.dataset.meeting === '1';

/**
 * Meeting mode: the astrologer shows the chart to the client on a phone, tablet or projector. The menus, toolbar and bars go away
 * and the text grows (globals.css, data-meeting), so the client sees the chart and nothing else. It lasts until it is ended (the ✕
 * button or Esc) or the tab is closed; it is never saved, so the program never starts in it.
 */
export function useMeetingMode() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => setOn(isOn());
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const set = useCallback((next: boolean) => {
    if (next) document.documentElement.dataset.meeting = '1';
    else delete document.documentElement.dataset.meeting;
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { on, start: () => set(true), end: () => set(false) };
}
