'use client';

import { useAudience, type Audience } from './useAudience';

const OPTIONS: { key: Audience; ta: string; hint: string }[] = [
  { key: 'simple', ta: 'எளிய பார்வை', hint: 'தேவையான பக்கங்கள் மட்டும்' },
  { key: 'pro', ta: 'ஜோதிடர் பார்வை', hint: 'எல்லாப் பக்கங்களும், நூல் ஆதாரங்களுடன்' },
];

/** The two views of the program, side by side: simple (the pages anyone needs) or the astrologer's (everything, with the books). */
export function AudienceSwitch({ className = '' }: { className?: string }) {
  const { audience, choose } = useAudience();
  return (
    <div role="radiogroup" aria-label="பார்வை" className={`inline-flex rounded-full border border-line bg-surface p-1 shadow-sm ${className}`} data-testid="audience-switch">
      {OPTIONS.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={audience === o.key}
          aria-label={o.ta}
          title={o.hint}
          onClick={() => choose(o.key)}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${audience === o.key ? 'bg-saffron text-white' : 'text-ink-soft hover:text-ink'}`}
        >
          {o.ta}
        </button>
      ))}
    </div>
  );
}
