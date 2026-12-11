'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { HOME_SECTIONS, allHomeLinks } from '@/src/navigation/homeSections';
import { INTENTS } from '@/src/navigation/intents';
import { HomeSectionCard, TONE } from '@/src/ui/HomeSectionCard';

/**
 * One of the six intents (src/navigation/intents.js): its question, the pages to start with as large buttons, and then every page
 * that belongs under it, in the same section cards the home page uses. The phone's bottom bar and the menu drawer open this page.
 */
export default function IntentView({ intentKey }: { intentKey: string }) {
  const it = INTENTS.find((i) => i.key === intentKey);
  const byRoute = useMemo(() => new Map(allHomeLinks().map((l) => [l.route, l])), []);
  if (!it) return null;
  const tone = TONE[it.tone];
  const sections = HOME_SECTIONS.filter((s) => it.sections.includes(s.key));
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6" data-testid="intent-page" data-intent={it.key}>
      <nav className="mb-3 text-xs text-ink-soft" aria-label="வழி"><Link href="/" className="hover:underline">முகப்பு</Link> › {it.ta}</nav>
      <header className="mb-5 flex items-start gap-3">
        <span className={`icon-chip icon-chip-${it.tone} size-14 shrink-0 text-3xl`} aria-hidden><span>{it.icon}</span></span>
        <div>
          <h1 className="font-[family-name:var(--font-tamil-serif)] text-3xl font-bold text-ink">{it.ta} <span className="text-sm font-normal text-ink-soft">· {it.en}</span></h1>
          <p className="mt-1 text-ink-soft">{it.ask}</p>
        </div>
      </header>

      <ul className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="இங்கே தொடங்குங்கள்">
        {it.featured.map((r) => {
          const l = byRoute.get(r);
          return l ? (
            <li key={r}>
              <Link href={r} className={`flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm transition ${tone.ring}`}>
                <span className={`icon-chip icon-chip-${it.tone} size-11 shrink-0 text-xl`} aria-hidden><span>{l.icon}</span></span>
                <span className="min-w-0">
                  <span className="block text-base font-semibold text-ink">{l.ta}</span>
                  <span className="block text-xs text-ink-soft">{l.en}</span>
                </span>
              </Link>
            </li>
          ) : null;
        })}
      </ul>

      <h2 className="mb-3 font-[family-name:var(--font-tamil-serif)] text-xl font-bold text-ink">அனைத்துப் பக்கங்களும்</h2>
      <div className="columns-1 gap-4 lg:columns-2 [&>*]:mb-4">
        {sections.map((s) => <HomeSectionCard key={s.key} section={s} />)}
      </div>
    </div>
  );
}
