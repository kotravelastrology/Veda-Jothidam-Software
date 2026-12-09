'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useNavigation } from '@/src/navigation/navigationContext';
import { useWorkspace } from '@/src/workspace/workspaceContext';
import { HOME_SECTIONS, allHomeLinks } from '@/src/navigation/homeSections';
import { INTENTS } from '@/src/navigation/intents';
import { useOpenChart } from '@/src/ui/useScreenPrefs';
import { useRecentCharts, useRememberParty, inputFromSaved } from '@/src/ui/chartParty';
import { clearStash } from '@/src/ui/openChartStore';
import { computeToday } from './todayActions';
import { withLocalFallback, localToday } from '@/src/offline/localEngine';
import { DeviceChip } from '@/src/offline/DeviceChip';
import { useSettings } from '@/src/ui/SettingsPanel';
import { ShareButton } from '@/src/ui/ShareButton';
import { panchangamShareText } from '@/src/ui/panchangamShare';
import { InstallApp } from '@/src/pwa/InstallApp';
import { PersonalTodayCard } from '@/src/ui/PersonalTodayCard';

/**
 * The home page: the open chart (or the way to open one), today's panchangam, and every page of the program under the task it
 * serves (src/navigation/homeSections.js), with a search over all of them.
 */

type Today = Awaited<ReturnType<typeof computeToday>>;

const TONE = {
  saffron: { chip: 'bg-saffron/15 text-saffron', bar: 'from-saffron/70', ring: 'hover:border-saffron/60' },
  indigo: { chip: 'bg-indigo/15 text-indigo', bar: 'from-indigo/70', ring: 'hover:border-indigo/60' },
  teal: { chip: 'bg-teal/15 text-teal', bar: 'from-teal/70', ring: 'hover:border-teal/60' },
  rose: { chip: 'bg-rose/15 text-rose', bar: 'from-rose/70', ring: 'hover:border-rose/60' },
} as const;

const MONTHS_TA = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];

/** A faint kolam of dots and petals behind the greeting. */
function Kolam({ className = '' }: { className?: string }) {
  const dots = [];
  for (let r = 0; r < 7; r += 1) for (let c = 0; c < 7; c += 1) dots.push(<circle key={`${r}-${c}`} cx={20 + c * 40} cy={20 + r * 40} r={2.2} />);
  return (
    <svg viewBox="0 0 280 280" className={className} aria-hidden fill="currentColor">
      {dots}
      <g fill="none" stroke="currentColor" strokeWidth={1.4}>
        {[60, 100, 140].map((r) => <circle key={r} cx={140} cy={140} r={r} />)}
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx={140} cy={80} rx={18} ry={58} transform={`rotate(${i * 45} 140 140)`} />
        ))}
      </g>
    </svg>
  );
}

/** The last panchangam calculated (so that a phone with no connection still shows a day's panchangam, marked as saved). */
const LAST_TODAY_KEY = 'kotravel-last-today';
function readLastToday(): Today | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_TODAY_KEY) ?? 'null');
    return v && typeof v.date === 'string' && v.tithi && v.nakshatra ? (v as Today) : null;
  } catch { return null; }
}

function TodayCard() {
  const { uiActions } = useNavigation();
  const { settings, loaded } = useSettings();
  const place = settings.astrologerPlace;
  const [today, setToday] = useState<Today | null>(null);
  const [failed, setFailed] = useState(false);
  /** true when the card shows the last saved panchangam because the server could not be reached */
  const [saved, setSaved] = useState(false);
  /** true when the server could not be reached and the panchangam was calculated on this device (src/offline/localEngine.ts) */
  const [onDevice, setOnDevice] = useState(false);
  useEffect(() => {
    if (!loaded) return;
    setToday(null); setFailed(false); setSaved(false); setOnDevice(false);
    const at = { latitude: place.latitude, longitude: place.longitude, timeZone: place.timeZone, placeName: place.name };
    withLocalFallback(() => computeToday(at), () => localToday(at))
      .then(({ value: t, local }) => {
        setToday(t);
        setOnDevice(local);
        try { localStorage.setItem(LAST_TODAY_KEY, JSON.stringify(t)); } catch { /* storage full or unavailable */ }
      })
      .catch(() => {
        const last = readLastToday();
        if (last) { setToday(last); setSaved(true); } else setFailed(true);
      });
  }, [loaded, place.latitude, place.longitude, place.timeZone, place.name]);
  const row = (label: string, value: string, until?: string, tone = 'text-ink') => (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/60 py-1.5 last:border-0">
      <span className="text-xs text-ink-soft">{label}</span>
      <span className={`text-sm font-semibold ${tone} text-right`}>{value}{until && <span className="ml-1 text-[11px] font-normal text-ink-soft">({until} வரை)</span>}</span>
    </div>
  );
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-md" data-testid="today-card">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-[family-name:var(--font-tamil-serif)] text-lg font-bold text-ink">🗓️ இன்றைய பஞ்சாங்கம்</h2>
        <button type="button" onClick={() => uiActions.openSettings()} className="text-[11px] text-ink-soft hover:text-saffron" title="ஜோதிடர் இருப்பிடம் — அமைப்புகள்">📍 {place.name}</button>
      </div>
      {!today && !failed && (
        <div aria-busy="true" className="space-y-2 py-1" data-testid="today-skeleton">
          <span className="sr-only">கணக்கிடப்படுகிறது…</span>
          <div className="skeleton h-5 w-3/4" />
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-7 w-full" />)}
          <div className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-12" />)}</div>
        </div>
      )}
      {failed && <p className="py-6 text-center text-sm text-rose">இன்றைய பஞ்சாங்கத்தைக் கணக்கிட முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.</p>}
      {today && (
        <>
          {saved && (
            <p className="mb-2 rounded-lg bg-rose/10 px-2.5 py-1.5 text-[11px] text-rose" role="status" data-testid="today-saved">
              இணைப்பு இல்லை — கடைசியாகக் கணக்கிட்ட பஞ்சாங்கம் ({Number(today.date.slice(8, 10))} {MONTHS_TA[Number(today.date.slice(5, 7)) - 1]}) காட்டப்படுகிறது.
            </p>
          )}
          {onDevice && <DeviceChip className="mb-2" />}
          <p className="mb-2 text-sm text-ink">
            <strong data-i18n-ctx="weekday">{today.weekdayTa}</strong>{' · '}{Number(today.date.slice(8, 10))} {MONTHS_TA[Number(today.date.slice(5, 7)) - 1]} {today.date.slice(0, 4)}
            <span className="ml-2 text-xs text-ink-soft">உதயம் {today.sunrise}</span>
          </p>
          {row('திதி', `${today.tithi.paksha} ${today.tithi.name}`, today.tithi.until)}
          {row('நட்சத்திரம்', today.nakshatra.name, today.nakshatra.until)}
          {row('யோகம்', today.yoga.name, today.yoga.until)}
          {row('கரணம்', today.karana.name, today.karana.until)}
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            {([['ராகு காலம்', today.rahuKalam], ['எமகண்டம்', today.yamagandam], ['குளிகை', today.gulikaKalam]] as const).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-rose/10 px-1 py-1.5">
                <p className="text-[10px] text-ink-soft">{k}</p>
                <p className="text-xs font-semibold tabular-nums text-ink">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <Link href="/nallaneram" className="rounded-full border border-line px-2.5 py-1 hover:border-saffron">🕰️ நல்ல நேரம்</Link>
            <Link href="/tamil-calendar" className="rounded-full border border-line px-2.5 py-1 hover:border-saffron">📆 நாட்காட்டி</Link>
            <Link href="/muhurta" className="rounded-full border border-line px-2.5 py-1 hover:border-saffron">🔎 முகூர்த்தம்</Link>
            <ShareButton input={panchangamShareText({ ...today, placeName: today.placeName ?? place.name })} />
          </div>
          <p className="mt-2 text-[10px] text-ink-soft">திருக்கணிதம் · Karanam Ramakumar, Panchangam Calculations</p>
        </>
      )}
    </div>
  );
}

function ChartCard() {
  const router = useRouter();
  const chart = useOpenChart();
  const { uiActions } = useNavigation();
  const { setActiveProfile } = useWorkspace();
  const recent = useRecentCharts(6);
  const remember = useRememberParty();

  if (chart) {
    return (
      <div className="rounded-2xl border border-saffron/40 bg-surface p-4 shadow-md" data-testid="open-chart-card">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-saffron">திறந்துள்ள ஜாதகம்</p>
        <div className="mt-1 flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-saffron/25 font-[family-name:var(--font-tamil-serif)] text-xl font-bold text-ink">
            {chart.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-[family-name:var(--font-tamil-serif)] text-xl font-bold text-ink">{chart.name}</p>
            <p className="text-xs text-ink-soft">{chart.line}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/worksheet" className="rounded-xl bg-saffron px-4 py-2 text-sm font-semibold text-ink shadow-sm hover:brightness-105">🪔 ஜாதக மேசை</Link>
          <Link href="/report" className="rounded-xl border border-line bg-surface px-3 py-2 text-sm hover:border-saffron">📖 முழு அறிக்கை</Link>
          <Link href="/dasha-timeline" className="rounded-xl border border-line bg-surface px-3 py-2 text-sm hover:border-saffron">⏳ தசை</Link>
          <Link href="/animated-transits" className="rounded-xl border border-line bg-surface px-3 py-2 text-sm hover:border-saffron">🪐 கோசாரம்</Link>
          <button
            type="button"
            onClick={() => { clearStash(); setActiveProfile(null); }}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink-soft hover:border-rose hover:text-rose"
          >✕ மூடு</button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-md" data-testid="start-card">
      <p className="text-sm text-ink">ஒரு ஜாதகத்தைத் திறந்தால் பிறப்புக் கட்டம், பலங்கள், தசை, நவாம்சம் அனைத்தும் ஒரே திரையில்.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/worksheet?new=1" className="rounded-xl bg-saffron px-4 py-2 text-sm font-semibold text-ink shadow-sm hover:brightness-105">➕ புதிய ஜாதகம்</Link>
        <button type="button" onClick={() => uiActions.openChartDialog('all')} className="rounded-xl border border-line bg-surface px-4 py-2 text-sm hover:border-saffron">📂 சேமித்த ஜாதகங்கள்</button>
      </div>
      {recent.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">சமீபத்தியவை</p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {recent.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { remember({ kind: 'form', input: inputFromSaved(c.birthData), label: c.name }); router.push('/worksheet'); }}
                className="rounded-xl border border-line bg-bg px-3 py-2 text-left hover:border-saffron"
              >
                <span className="block truncate text-sm font-semibold text-ink">{c.name}</span>
                <span className="block truncate text-[11px] text-ink-soft">{c.birthData.dateOfBirth} · {c.birthData.timeOfBirth} · {c.birthData.place}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** "Today for you" under the open chart's card, when a chart is open. */
function PersonalToday() {
  const chart = useOpenChart();
  return chart ? <PersonalTodayCard name={chart.name} /> : null;
}

/** "What do you want to do?": the six intents, each with its question and the pages to start with; the full lists are below. */
function IntentCards() {
  const byRoute = useMemo(() => new Map(allHomeLinks().map((l) => [l.route, l])), []);
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6" aria-labelledby="intent-heading" data-testid="intent-cards">
      <h2 id="intent-heading" className="font-[family-name:var(--font-tamil-serif)] text-2xl font-bold text-ink">என்ன செய்ய வேண்டும்?</h2>
      <p className="mb-4 text-xs text-ink-soft">What do you want to do? · ஒன்றைத் தொடுங்கள்</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {INTENTS.map((it) => {
          const tone = TONE[it.tone];
          const first = HOME_SECTIONS.find((s) => it.sections.includes(s.key));
          return (
            <div key={it.key} className={`flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm ${tone.ring}`} data-intent={it.key}>
              <div className="flex items-start gap-3">
                <span className={`icon-chip icon-chip-${it.tone} size-12 shrink-0 text-2xl`} aria-hidden><span>{it.icon}</span></span>
                <div className="min-w-0">
                  <h3 className="font-[family-name:var(--font-tamil-serif)] text-xl font-bold text-ink">{it.ta} <span className="text-xs font-normal text-ink-soft">· {it.en}</span></h3>
                  <p className="text-sm text-ink-soft">{it.ask}</p>
                </div>
              </div>
              <ul className="flex flex-wrap gap-2">
                {it.featured.map((r) => {
                  const l = byRoute.get(r);
                  return l ? (
                    <li key={r}>
                      <Link href={r} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-3 py-1.5 text-sm text-ink hover:border-saffron">
                        <span aria-hidden>{l.icon}</span>{l.ta}
                      </Link>
                    </li>
                  ) : null;
                })}
              </ul>
              {first && (
                <a href={`#${first.key}`} className="mt-auto text-xs text-saffron hover:underline">
                  {`இதன் அனைத்துப் பக்கங்களும் (${it.sections.reduce((n, k) => n + (HOME_SECTIONS.find((s) => s.key === k)?.links.length ?? 0), 0)}) ↓`}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function HomeView() {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const hits = useMemo(
    () => (needle ? allHomeLinks().filter((l) => l.ta.toLowerCase().includes(needle) || l.en.toLowerCase().includes(needle)) : []),
    [needle],
  );

  return (
    <div className="pb-10">
      {/* Greeting, the open chart, today */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-br from-saffron/20 via-bg to-indigo/10">
        <Kolam className="pointer-events-none absolute -right-16 -top-16 size-[26rem] text-saffron/15" />
        <Kolam className="pointer-events-none absolute -bottom-24 -left-24 hidden size-80 text-indigo/10 md:block" />
        <div className="relative mx-auto grid max-w-7xl gap-5 px-4 py-7 sm:px-6 lg:grid-cols-[1.35fr_1fr]">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm text-ink-soft">🕉️ வணக்கம்</p>
              <h1 className="font-[family-name:var(--font-tamil-serif)] text-4xl font-bold leading-tight text-ink sm:text-5xl">வேத ஜோதிடம்</h1>
              <p className="mt-1 text-sm text-ink-soft">ஒவ்வொரு கணக்கும் நூல் ஆதாரத்துடன் · Kotravel Vedic Astrology</p>
              <InstallApp className="mt-3" />
            </div>
            <ChartCard />
            <PersonalToday />
          </div>
          <TodayCard />
        </div>
      </section>

      <IntentCards />

      {/* Every page, by the task it serves */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-tamil-serif)] text-2xl font-bold text-ink">அனைத்துப் பக்கங்களும்</h2>
            <p className="text-xs text-ink-soft">வேலையின் வரிசைப்படி · {allHomeLinks().length} பக்கங்கள்</p>
          </div>
          <label className="flex w-full items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 shadow-sm sm:w-80">
            <span aria-hidden>🔎</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="பக்கத்தைத் தேடு… (தசை, Saturn, KP)"
              className="w-full bg-transparent text-sm focus:outline-none"
              aria-label="பக்கத்தைத் தேடு"
            />
          </label>
        </div>

        {needle ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="home-search-results">
            {hits.length === 0 && <p className="text-sm text-ink-soft">“{query}” — பக்கம் இல்லை.</p>}
            {hits.map((l) => (
              <Link key={l.route} href={l.route} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 hover:border-saffron">
                <span className="icon-chip size-9 text-lg" aria-hidden><span>{l.icon}</span></span>
                <span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink">{l.ta}</span><span className="block truncate text-[11px] text-ink-soft">{l.en}</span></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="columns-1 gap-4 lg:columns-2 [&>*]:mb-4">
            {HOME_SECTIONS.map((s) => {
              const tone = TONE[s.tone];
              return (
                <div key={s.key} id={s.key} className="break-inside-avoid scroll-mt-28 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm" data-section={s.key}>
                  <div className={`h-1 bg-gradient-to-r ${tone.bar} to-transparent`} />
                  <div className="flex items-center gap-3 px-4 pb-2 pt-3">
                    <span className={`icon-chip icon-chip-${s.tone} size-11 text-xl font-bold ${tone.chip.split(' ')[1]}`} aria-hidden><span>{s.icon}</span></span>
                    <div>
                      <h3 className="font-[family-name:var(--font-tamil-serif)] text-lg font-bold text-ink">{s.ta}</h3>
                      <p className="text-[11px] text-ink-soft">{s.en} · {s.links.length}</p>
                    </div>
                  </div>
                  <ul className="grid grid-cols-1 gap-1 px-3 pb-3 sm:grid-cols-2">
                    {s.links.map((l) => (
                      <li key={l.route}>
                        <Link href={l.route} className={`flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 transition hover:bg-bg ${tone.ring}`}>
                          <span className={`icon-chip icon-chip-${s.tone} size-8 shrink-0 text-[15px]`} aria-hidden><span>{l.icon}</span></span>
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
            })}
          </div>
        )}
      </section>
    </div>
  );
}
