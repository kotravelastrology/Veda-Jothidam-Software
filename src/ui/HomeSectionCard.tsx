'use client';

import Link from 'next/link';
import type { HOME_SECTIONS } from '@/src/navigation/homeSections';

type HomeSection = (typeof HOME_SECTIONS)[number];

export const TONE = {
  saffron: { chip: 'bg-saffron/15 text-saffron', bar: 'from-saffron/70', ring: 'hover:border-saffron/60' },
  indigo: { chip: 'bg-indigo/15 text-indigo', bar: 'from-indigo/70', ring: 'hover:border-indigo/60' },
  teal: { chip: 'bg-teal/15 text-teal', bar: 'from-teal/70', ring: 'hover:border-teal/60' },
  rose: { chip: 'bg-rose/15 text-rose', bar: 'from-rose/70', ring: 'hover:border-rose/60' },
} as const;

/** One section of the home page's map: its pages as a card (also the lists on an intent's page). */
export function HomeSectionCard({ section }: { section: HomeSection }) {
  const tone = TONE[section.tone];
  return (
    <div id={section.key} className="break-inside-avoid scroll-mt-28 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm" data-section={section.key}>
      <div className={`h-1 bg-gradient-to-r ${tone.bar} to-transparent`} />
      <div className="flex items-center gap-3 px-4 pb-2 pt-3">
        <span className={`icon-chip icon-chip-${section.tone} size-11 text-xl font-bold ${tone.chip.split(' ')[1]}`} aria-hidden><span>{section.icon}</span></span>
        <div>
          <h3 className="font-[family-name:var(--font-tamil-serif)] text-lg font-bold text-ink">{section.ta}</h3>
          <p className="text-[11px] text-ink-soft">{section.en} · {section.links.length}</p>
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-1 px-3 pb-3 sm:grid-cols-2">
        {section.links.map((l) => (
          <li key={l.route}>
            <Link href={l.route} className={`flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 transition hover:bg-bg ${tone.ring}`}>
              <span className={`icon-chip icon-chip-${section.tone} size-8 shrink-0 text-[15px]`} aria-hidden><span>{l.icon}</span></span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-ink">{l.ta}</span>
                <span className="block truncate text-[10px] text-ink-soft">{l.en}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
