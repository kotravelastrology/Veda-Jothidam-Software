/**
 * Who is looking: 'simple' (anyone, in plain words and the few pages they need) or 'pro' (the astrologer: every page, every book).
 * Kept apart from the settings form (a handful of values, read on the home page and in the menu) in its own localStorage key.
 * A visitor with no choice yet gets 'pro' if the browser already holds saved settings (an existing user is not changed under their
 * hands), else 'simple' (a first visit).
 */
const KEY = 'kotravel-audience';
const EVENT = 'kotravel:audience-changed';

/** @param {{ getItem(k: string): string | null } | null | undefined} storage */
function readAudience(storage) {
  try {
    const v = storage && storage.getItem(KEY);
    if (v === 'simple' || v === 'pro') return v;
    return storage && storage.getItem('kotravel-settings') ? 'pro' : 'simple';
  } catch {
    return 'pro';
  }
}

module.exports = { KEY, EVENT, readAudience };
