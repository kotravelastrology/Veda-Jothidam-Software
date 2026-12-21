'use client';

import type { ReactNode } from 'react';
import { PageEyebrow } from './PageEyebrow';

/**
 * The common frame of a page: the eyebrow (where the page sits in the program), the title, a short intro, then the page's own
 * content. The error and loading lines are announced to screen readers the same way on every page (role="alert" for an error,
 * role="status" for a loading line), and the source line sits at the foot. Nothing here calculates; a page passes what it has.
 */
export function PageShell({
  title,
  eyebrowFallback,
  intro,
  loading,
  loadingText = 'கணக்கிடப்படுகிறது…',
  error,
  source,
  width = 'wide',
  children,
}: {
  title: ReactNode;
  eyebrowFallback?: string;
  intro?: ReactNode;
  loading?: boolean;
  loadingText?: string;
  error?: string | null;
  source?: ReactNode;
  /** narrow = the calculation pages of one column (max-w-3xl); wide = the tables and the worksheet (max-w-5xl); full = the widest tables (max-w-6xl) */
  width?: 'narrow' | 'wide' | 'full' | 'xwide' | 'ultra';
  children?: ReactNode;
}) {
  return (
    <div className={`mx-auto min-h-screen px-4 py-6 ${width === 'narrow' ? 'max-w-3xl' : width === 'ultra' ? 'max-w-[88rem]' : width === 'xwide' ? 'max-w-7xl' : width === 'full' ? 'max-w-6xl' : 'max-w-5xl'}`}>
      <PageEyebrow fallback={eyebrowFallback} />
      <h1 className="font-[family-name:var(--font-tamil-serif)] text-3xl font-bold text-ink">{title}</h1>
      {intro && <p className="mt-1 max-w-2xl text-sm text-ink-soft">{intro}</p>}
      {loading && <p role="status" className="mt-4 text-sm text-ink-soft">{loadingText}</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-soft p-3 text-sm text-rose">⚠️ {error}</p>}
      <div className="mt-4">{children}</div>
      {source && <p className="mt-6 border-t border-line pt-3 text-xs text-ink-soft">{source}</p>}
    </div>
  );
}
