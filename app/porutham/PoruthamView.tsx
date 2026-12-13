'use client';

import { useEffect, useState } from 'react';
import { BirthDataForm, type BirthData } from '@/src/ui/BirthDataForm';
import { OpenChartChip } from '@/src/ui/OpenChartChip';
import { VedicChartBox } from '@/src/charts/kattam/VedicChartBox';
import { fromParashariChart } from '@/src/charts/kattam/rasiNames';
import { useWorkspace } from '@/src/workspace/workspaceContext';
import { listCharts, searchCharts, openChart } from '../library/actions';
import { computePorutham, computePoruthamForProfiles } from './actions';
import type { BirthFormInput } from '../report/actions';
import { citeTa } from '@/src/sources/citeTa';
import { PageEyebrow } from '@/src/ui/PageEyebrow';

const SIGN_TA = ['மேஷ', 'ரிஷப', 'மிது', 'கடக', 'சிம்', 'கன்னி', 'துலா', 'விரு', 'தனு', 'மகர', 'கும்ப', 'மீன'];

interface LibraryRow {
  profileId: string;
  revision: number;
  name: string;
  birthDate: string;
  placeName: string | null;
}

/** A side of the match: either a saved profile or details typed into the form. */
type Party =
  | { kind: 'profile'; profileId: string; revision: number; label: string }
  | { kind: 'form'; input: BirthFormInput; label: string };

function toInput(bd: BirthData): BirthFormInput {
  return {
    name: bd.name, gender: bd.gender,
    year: parseInt(bd.dateOfBirth.split('-')[0]),
    month: parseInt(bd.dateOfBirth.split('-')[1]),
    day: parseInt(bd.dateOfBirth.split('-')[2]),
    hour: parseInt(bd.timeOfBirth.split(':')[0]),
    minute: parseInt(bd.timeOfBirth.split(':')[1]),
    placeName: bd.place, latitude: bd.latitude, longitude: bd.longitude,
    utcOffsetMinutes: bd.utcOffset, ianaTimeZone: bd.timeZone ?? 'Asia/Kolkata',
  };
}

/**
 * Picks one side of the match from the VJ-011 library, or falls back to typing
 * the birth details. The two sides are chosen independently so a match is
 * always between two named people rather than two anonymous forms.
 */
function PartyPicker({
  title, party, rows, disabledProfileId, onPick, onClear, loading,
}: {
  title: string;
  party: Party | null;
  rows: LibraryRow[];
  disabledProfileId: string | null;
  onPick: (p: Party) => void;
  onClear: () => void;
  loading: boolean;
}) {
  const [manual, setManual] = useState(false);

  return (
    <div className="bg-surface border border-line rounded-2xl p-4">
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {party && (
          <button type="button" onClick={onClear} className="text-xs text-ink-soft hover:text-rose">
            மாற்று
          </button>
        )}
      </div>

      {party ? (
        <p className="text-sm text-teal">✓ {party.label}</p>
      ) : manual ? (
        <>
          <BirthDataForm
            isLoading={loading}
            onSubmit={(bd) => onPick({ kind: 'form', input: toInput(bd), label: bd.name || 'படிவ விவரம்' })}
          />
          <button type="button" onClick={() => setManual(false)} className="text-xs text-ink-soft mt-2 underline">
            சேமித்த சுயவிவரங்களிலிருந்து தேர்ந்தெடு
          </button>
        </>
      ) : (
        <>
          <OpenChartChip onPick={onPick} />
          <ul className="max-h-56 overflow-y-auto divide-y divide-line/40 mb-2">
            {rows.length === 0 && <li className="text-xs text-ink-soft py-2">சேமித்த சுயவிவரம் இல்லை.</li>}
            {rows.map((r) => {
              const taken = r.profileId === disabledProfileId;
              return (
                <li key={r.profileId}>
                  <button
                    type="button"
                    disabled={taken}
                    title={taken ? 'இந்தச் சுயவிவரம் மறுபக்கத்தில் தேர்ந்தெடுக்கப்பட்டுள்ளது' : undefined}
                    onClick={() => onPick({
                      kind: 'profile', profileId: r.profileId, revision: r.revision,
                      label: `${r.name} · ${r.birthDate}${r.placeName ? ` · ${r.placeName}` : ''}`,
                    })}
                    className={`w-full text-left py-1.5 text-sm ${
                      taken ? 'text-ink-soft/40 cursor-not-allowed' : 'text-ink hover:text-saffron'}`}
                  >
                    {r.name}
                    <span className="text-xs text-ink-soft block">
                      {r.birthDate}{r.placeName ? ` · ${r.placeName}` : ''}
                      {taken ? ' · மறுபக்கத்தில் உள்ளது' : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setManual(true)} className="text-xs text-ink-soft underline">
            அல்லது பிறப்பு விவரத்தை நேரடியாக உள்ளிடு
          </button>
        </>
      )}
    </div>
  );
}

/**
 * Location, date and method for one side. A match read a week later has to say
 * whose it is and what it was computed under — two charts saved under
 * different ayanamshas can land on different Moon nakshatras.
 */
function PartyCard({ title, meta }: { title: string; meta: any }) {
  if (!meta) return null;
  return (
    <div className="bg-surface border border-line rounded-2xl p-4 text-sm">
      <p className="text-xs uppercase tracking-wide text-ink-soft mb-1">{title}</p>
      <p className="text-ink font-medium">
        {meta.name ?? '(பெயர் இல்லை)'}
        {meta.source === 'library' && meta.revision != null && (
          <span className="text-xs text-ink-soft font-normal"> · திருத்தம் v{meta.revision}</span>
        )}
      </p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        <dt className="text-ink-soft">நாள் / நேரம்</dt>
        <dd className="text-ink">{meta.date} · {meta.time} (UTC{meta.utcOffset})</dd>
        <dt className="text-ink-soft">இடம்</dt>
        <dd className="text-ink">
          {meta.placeName ?? '—'} · {meta.latitude}, {meta.longitude}
        </dd>
        <dt className="text-ink-soft">முறை</dt>
        <dd className="text-ink">
          {meta.method.ayanamsha} அயனாம்சம் · {meta.method.houseSystem} · {meta.method.nodeType} node
        </dd>
        <dt className="text-ink-soft">மூலம்</dt>
        <dd className="text-ink">{meta.source === 'library' ? 'சேமித்த சுயவிவரம்' : 'நேரடிப் படிவம்'}</dd>
      </dl>
    </div>
  );
}

/**
 * How a factor stands against the two primary texts held for it. Shown on the
 * row itself, not only when opened: a client looking at a ✓ should not need to
 * click to learn whether the classical texts agree.
 *
 * The calculation follows Kalaprakasika; Sudamani Ullamudaiyan is the
 * cross-check. "Follows Kalaprakasika" therefore means the second text differs —
 * a difference of tradition to be chosen between, not a defect.
 */
const SOURCE_CHIP: Record<string, { label: string; cls: string }> = {
  AGREED_BY_BOTH: { label: 'இரு நூல்களும் ஒத்தன', cls: 'bg-teal-soft text-teal' },
  FOLLOWS_KALAPRAKASIKA: { label: 'கலாப்பிரகாசிகை · சூடாமணி வேறு', cls: 'bg-amber-100 text-amber-800' },
  NOT_SOURCED: { label: 'ஆதாரம் இல்லை', cls: 'bg-rose-soft text-rose' },
};

/** How the cross-check text stands, in the words the expanded row uses. */
const CROSS_CHECK_LEAD: Record<string, string> = {
  MATCHES: 'ஒத்தது',
  DIVERGES: 'வேறுபடுகிறது',
  DIFFERENT_MODEL: 'வேறு அமைப்பு',
};

/** One porutham with its reasoning opened out. */
function FactorRow({ r }: { r: any }) {
  const [open, setOpen] = useState(false);
  const chip = SOURCE_CHIP[r.sourceStatus];
  return (
    <>
      <tr className="border-b border-line/40">
        <td className="py-1.5">
          <button type="button" onClick={() => setOpen((v) => !v)} className="text-left hover:text-saffron">
            <span className="text-ink-soft mr-1">{open ? '▾' : '▸'}</span>{r.name}
          </button>
          {chip && (
            <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${chip.cls}`}>
              {chip.label}
            </span>
          )}
        </td>
        <td className="py-1.5 text-center">
          {r.withheld ? (
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-line/20 text-ink-soft">தகவல் மட்டும்</span>
          ) : (
            <span className={`text-xs font-bold px-2 py-0.5 rounded ${r.result ? 'bg-teal-soft text-teal' : 'bg-rose-soft text-rose'}`}>
              {r.result ? '✓ பொருந்தும்' : '✗ இல்லை'}
            </span>
          )}
        </td>
        <td className="py-1.5 pl-4 text-ink-soft">{r.note}</td>
      </tr>
      {open && (
        <tr className="border-b border-line/40 bg-surface-2/40">
          <td colSpan={3} className="py-2 px-3 text-xs leading-relaxed">
            <p className="text-ink-soft"><span className="font-semibold text-ink">எதைக் குறிக்கிறது:</span> {r.governs}</p>
            <p className="text-ink-soft mt-1"><span className="font-semibold text-ink">விதி:</span> {r.rule}</p>
            <p className="text-ink mt-1"><span className="font-semibold">இந்த ஜோடிக்கு:</span> {r.why}</p>
            {r.sourceComparison && (
              <>
                <p className={`mt-1 ${r.sourceStatus === 'NOT_SOURCED' ? 'text-rose' : 'text-ink-soft'}`}>
                  <span className="font-semibold text-ink">
                    கலாப்பிரகாசிகை (அச்சுப் பக்கம் {r.sourceComparison.kalaprakasika.printedPages}):
                  </span>{' '}
                  {r.sourceComparison.kalaprakasika.status === 'MATCHES'
                    ? 'இந்த விதி நூலின் அச்சிட்ட பக்கத்திலிருந்து படித்துச் சரிபார்க்கப்பட்டது; இங்கு செயல்படுத்தப்பட்ட பகுதி அதனுடன் ஒத்துப்போகிறது (செயல்படுத்தப்படாத விதிவிலக்குகள் கீழே "இந்தக் கணிப்பின் வேறுபாடு" என்பதில்).'
                    : 'இந்த நூல் இந்தக் காரணிக்கான விதியைக் கூறவில்லை.'}
                </p>
                <p className={`mt-1 ${r.sourceComparison.sudamani.status === 'MATCHES' ? 'text-teal' : 'text-amber-700'}`}>
                  <span className="font-semibold">
                    சூடாமணி உள்ளமுடையான் — {CROSS_CHECK_LEAD[r.sourceComparison.sudamani.status] ?? ''}
                    {' '}(செய்யுள் {r.sourceComparison.sudamani.verses}, அச்சுப் பக்கம் {r.sourceComparison.sudamani.printedPage}):
                  </span>{' '}
                  {r.sourceComparison.sudamani.summary}
                </p>
                {r.sourceComparison.fixed && (
                  <p className="mt-1 text-ink-soft">
                    <span className="font-semibold text-ink">திருத்தப்பட்டது:</span> {r.sourceComparison.fixed}
                  </p>
                )}
              </>
            )}
            {r.divergence && (
              <p className="mt-1 text-amber-700">
                <span className="font-semibold">இந்தக் கணிப்பின் வேறுபாடு:</span> {r.divergence}
              </p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

export default function PoruthamView() {
  const { activeProfile } = useWorkspace();
  const [rowsLib, setRowsLib] = useState<LibraryRow[]>([]);
  const [girl, setGirl] = useState<Party | null>(null);
  const [boy, setBoy] = useState<Party | null>(null);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (query.trim() ? searchCharts(query.trim(), 25) : listCharts(50))
      .then((r: any) => setRowsLib(r))
      .catch(() => setRowsLib([]));
  }, [query]);

  // The workspace's active profile seeds the bride side, so arriving from
  // another page does not mean picking the same person again.
  //
  // The seed is confirmed against the library first. The active profile is
  // remembered in browser storage and can outlive the record it names — a
  // deleted or restored-over profile would otherwise show a green tick here
  // and fail only when the match was run.
  useEffect(() => {
    if (!activeProfile || girl) return;
    let cancelled = false;
    openChart(activeProfile.profileId, activeProfile.revision)
      .then((p: any) => {
        if (cancelled || !p) return;
        setGirl({
          kind: 'profile', profileId: p.profileId, revision: p.revision,
          label: `${p.name} · ${p.birthDate}${p.placeName ? ` · ${p.placeName}` : ''}`,
        });
      })
      .catch(() => { /* the picker below still works */ });
    return () => { cancelled = true; };
  }, [activeProfile, girl]);

  const run = async () => {
    if (!girl || !boy) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      if (girl.kind === 'profile' && boy.kind === 'profile') {
        setResult(await computePoruthamForProfiles(
          { profileId: girl.profileId, revision: girl.revision },
          { profileId: boy.profileId, revision: boy.revision },
        ));
      } else if (girl.kind === 'form' && boy.kind === 'form') {
        setResult(await computePorutham(girl.input, boy.input));
      } else {
        setError('இரு பக்கமும் ஒரே வகையில் இருக்க வேண்டும் — இரண்டும் சேமித்த '
          + 'சுயவிவரங்கள், அல்லது இரண்டும் நேரடிப் படிவங்கள்.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const girlProfileId = girl?.kind === 'profile' ? girl.profileId : null;
  const boyProfileId = boy?.kind === 'profile' ? boy.profileId : null;

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <header className="mb-6">
        <PageEyebrow fallback="Marriage Matching" />
        <h1 className="font-[family-name:var(--font-tamil-serif)] text-3xl font-bold text-ink">திருமணப் பொருத்தம்</h1>
        <p className="text-sm text-ink-soft mt-1">
          10 தச கூட பொருத்தங்கள் — சந்திர நட்சத்திரம் / ராசி அடிப்படையில். இடதுபுறம் மணமகள், வலதுபுறம் மணமகன்.
        </p>
      </header>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="சேமித்த சுயவிவரங்களில் தேடு (பெயர் / இடம்)"
        className="w-full mb-3 px-3 py-2 text-sm bg-surface border border-line rounded-xl text-ink"
      />

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <PartyPicker
          title="மணமகள் (Bride)" party={girl} rows={rowsLib} loading={loading}
          disabledProfileId={boyProfileId}
          onPick={(p) => { setGirl(p); setResult(null); setError(null); }}
          onClear={() => { setGirl(null); setResult(null); }}
        />
        <PartyPicker
          title="மணமகன் (Groom)" party={boy} rows={rowsLib} loading={loading}
          disabledProfileId={girlProfileId}
          onPick={(p) => { setBoy(p); setResult(null); setError(null); }}
          onClear={() => { setBoy(null); setResult(null); }}
        />
      </div>

      <button
        type="button" onClick={run} disabled={!girl || !boy || loading}
        className="mb-4 px-4 py-2 rounded-xl bg-saffron text-white text-sm font-semibold disabled:opacity-40"
      >
        {loading ? 'கணக்கிடப்படுகிறது…' : 'பொருத்தம் பார்'}
      </button>

      {!girl || !boy ? (
        <p className="text-sm text-ink-soft mb-4">இரு நபர்களையும் தேர்ந்தெடுக்கவும்.</p>
      ) : null}
      {error && <p role="alert" className="text-rose text-sm mb-4 bg-rose-soft rounded-xl p-3">⚠️ {error}</p>}

      {result?.parties && (
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <PartyCard title="மணமகள்" meta={result.parties.girl} />
          <PartyCard title="மணமகன்" meta={result.parties.boy} />
        </div>
      )}

      {result?.girlChart && result?.boyChart && (
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="bg-surface border border-line rounded-2xl p-4 flex flex-col items-center">
            <VedicChartBox {...fromParashariChart(result.girlChart)} title="மணமகள் ராசி கட்டம் (D1)" size={340} />
          </div>
          <div className="bg-surface border border-line rounded-2xl p-4 flex flex-col items-center">
            <VedicChartBox {...fromParashariChart(result.boyChart)} title="மணமகன் ராசி கட்டம் (D1)" size={340} />
          </div>
        </div>
      )}

      {result && (
        <div className="bg-surface border border-line rounded-2xl p-5">
          <div className="flex items-baseline justify-between mb-4">
            <div className="text-sm text-ink-soft">
              மணமகள்: <span className="text-ink font-medium">{result.girl.nakshatra}</span> / {SIGN_TA[result.girl.rasiIndex]}
              {' · '}மணமகன்: <span className="text-ink font-medium">{result.boy.nakshatra}</span> / {SIGN_TA[result.boy.rasiIndex]}
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-saffron">{result.passed}/{result.total}</div>
              <div className="text-xs text-ink-soft">{result.level}</div>
            </div>
          </div>

          {/* Where the rules behind this score stand against the two primary
              texts held for them. The score is only as good as its rules, so
              the count sits beside it rather than in a footnote. The figures
              come from the result, never from this file, so they cannot go
              stale. */}
          {result.sourceSummary && (
            <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 mb-4 space-y-1.5">
              <p>
                <strong>
                  {result.sourceSummary.notSourced === 0
                    ? 'பத்து பொருத்தங்களும் நூலில் இருந்து பெறப்பட்டவை.'
                    : `${result.total - result.sourceSummary.notSourced} பொருத்தங்கள் நூலில் இருந்து பெறப்பட்டவை; ${result.sourceSummary.notSourced} இல்லை.`}
                </strong>{' '}
                கணிப்பு கலாப்பிரகாசிகையின் (என்.பி. சுப்பிரமணிய ஐயர் மொழிபெயர்ப்பு) அச்சிட்ட
                பக்கங்களைப் பின்பற்றுகிறது; சூடாமணி உள்ளமுடையான் (தஞ்சாவூர் சரசுவதி மகால் பதிப்பு)
                இரண்டாவது நூலாக ஒப்பிடப்பட்டுள்ளது:
              </p>
              <p className="font-medium">
                {result.sourceSummary.agreedByBoth} இரு நூல்களும் ஒத்தவை ·{' '}
                {result.sourceSummary.followsKalaprakasika} கலாப்பிரகாசிகையைப் பின்பற்றுகிறது (சூடாமணி வேறு) ·{' '}
                {result.sourceSummary.notSourced} ஆதாரம் இல்லை
              </p>
              <p>
                இரு நூல்களும் வேறுபடும் இடத்தில் இரண்டும் மரபுகள்தான்; எதைப் பின்பற்றுவது என்பது
                நீங்கள் பின்பற்றும் மரபைப் பொறுத்தது. ஒவ்வொரு பொருத்தத்தையும் திறந்தால் இரு
                நூல்களும் என்ன சொல்கின்றன, எந்தப் பக்கத்தில் என்பது தெரியும். முந்தைய பதிப்பில்
                இருந்த விதித் தவறுகள் திருத்தப்பட்டுள்ளன — அவை அந்தந்த வரிசையில்
                &ldquo;திருத்தப்பட்டது&rdquo; என்று குறிக்கப்பட்டுள்ளன.
              </p>
            </div>
          )}

          <table className="w-full text-sm">
            <thead><tr className="text-ink-soft border-b border-line">
              <th className="text-left py-1">பொருத்தம்</th><th className="text-center py-1">முடிவு</th><th className="text-left py-1 pl-4">விவரம்</th>
            </tr></thead>
            <tbody>
              {result.rows.map((r: any) => <FactorRow key={r.id ?? r.name} r={r} />)}
            </tbody>
          </table>
        </div>
      )}

      {result?.c32 && <C32Section c={result.c32} />}

      {result?.extended && (
        <div className="bg-surface border border-line rounded-2xl p-5 mt-4">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink">விரிவான நட்சத்திரப் பொருத்தம் (15)</h2>
            <div className="text-right">
              <div className="text-2xl font-bold text-saffron">{result.extended.passed}/{result.extended.total}</div>
              <div className="text-xs text-ink-soft">{result.extended.level}{result.extended.partial ? ` (+${result.extended.partial} மத்திமம்)` : ''}</div>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="text-ink-soft border-b border-line">
              <th className="text-left py-1">பொருத்தம்</th><th className="text-center py-1">முடிவு</th><th className="text-left py-1 pl-4">விவரம்</th>
            </tr></thead>
            <tbody>
              {result.extended.rows.map((r: any) => (
                <tr key={r.name} className="border-b border-line/40">
                  <td className="py-1.5">{r.name}</td>
                  <td className="py-1.5 text-center">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                      r.verdict === 'உத்தமம்' ? 'bg-teal-soft text-teal' : r.verdict === 'மத்திமம்' ? 'bg-amber-100 text-amber-700' : 'bg-rose-soft text-rose'
                    }`}>
                      {r.verdict}
                    </span>
                  </td>
                  <td className="py-1.5 pl-4 text-ink-soft">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-ink-soft mt-3">
            10 தச கூடத்திலிருந்து தனியான, இரண்டாவது 15-உறுப்பு பொருத்த முறை (ஏக தினம் · ராசி வர்ணம் · நட்சத்திர ஜாதி/கோத்திரம் ·
            சந்திரயோக வர்க்கம் · யோகினி · ஆய · விருட்சம் · பஞ்சபட்சி · லிங்கம் · விருத்தி · ஆயுள் · தசா சந்தி · நாடி · பஞ்சபூதம்).
            &ldquo;ஏக தினம்&rdquo; ஒரு எளிமைப்படுத்தப்பட்ட பட்டியல் (மூல நூலின் தசை/நிலை விதிவிலக்குகள் முழுமையாகக் கண்டறியப்படவில்லை).
            இதற்கும் செம்மையான ஆதாரம் நிலுவையில் உள்ளது.
          </p>
        </div>
      )}

      {result?.ashtakoota && <AshtakootaSection a={result.ashtakoota} />}
    </div>
  );
}

/**
 * K.S. Krishnamurti's Reader IV as an optional second source: where it stands against each factor, the exceptions it gives that
 * apply to this pair, and three factors Kalaprakasika's pages do not give. It is shown folded and never changes the ten verdicts
 * or the count above; where it disagrees, both are traditions and the choice is the practitioner's.
 */
const C32_NOTE_CLS: Record<string, string> = {
  WAIVER: 'bg-teal-soft text-teal', CAUTION: 'bg-amber-100 text-amber-800', NOTE: 'bg-surface-2 text-ink-soft',
};
const C32_NOTE_LABEL: Record<string, string> = { WAIVER: 'தளர்வு', CAUTION: 'எச்சரிக்கை', NOTE: 'குறிப்பு' };
const C32_STATUS_TA: Record<string, string> = { MATCHES: 'ஒத்தது', DIVERGES: 'வேறுபடுகிறது', DIFFERENT_MODEL: 'வேறு அமைப்பு' };
const C32_NAMES: Record<string, string> = {
  DINA: 'தினம்', GANA: 'கணம்', MAHENDRA: 'மகேந்திரம்', STREE_DEERGHA: 'ஸ்திரீ தீர்க்கம்', YONI: 'யோனி', RASI: 'ராசி',
  RASI_ADHIPATHI: 'ராசி அதிபதி', VASYA: 'வசியம்', RAJJU: 'ரஜ்ஜு', VEDHA: 'வேதை',
};

function C32Section({ c }: { c: any }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-surface border border-line rounded-2xl p-5 mt-4">
      <button type="button" onClick={() => setOpen((v) => !v)} className="text-left w-full">
        <span className="text-ink-soft mr-1">{open ? '▾' : '▸'}</span>
        <span className="text-sm font-semibold text-ink">இரண்டாம் துணை நூல்: கிருஷ்ணமூர்த்தி பத்ததி தொகுதி 4 (கே.எஸ். கிருஷ்ணமூர்த்தி)</span>
        <span className="ml-2 text-xs text-ink-soft">{c.notes.length} குறிப்புகள் · 3 கூடுதல் பொருத்தங்கள்</span>
      </button>
      {open && (
        <div className="mt-3 text-xs space-y-4">
          <p className="text-ink-soft">
            மேலுள்ள பத்து முடிவுகளும் எண்ணிக்கையும் கலாப்பிரகாசிகையைப் பின்பற்றுகின்றன; இந்தப் பகுதி அவற்றை மாற்றாது.
            இந்நூல் தசப்பொருத்தத்தைப் பெரிதாகக் கொள்வதில்லை — தனிப்பட்ட ஜாதகங்களை முதலில் ஆராயச் சொல்கிறது (ப.15-17, 41).
            {' '}{citeTa(c.source)}
          </p>

          <div>
            <p className="font-semibold text-ink mb-1">இந்த ஜோடிக்குப் பொருந்தும் விதிவிலக்குகளும் குறிப்புகளும்</p>
            {c.notes.length === 0 ? (
              <p className="text-ink-soft">இந்த ஜோடிக்கு இந்நூலின் விதிவிலக்கு எதுவும் பொருந்தவில்லை (எல்லாப் பொருத்தங்களும் ஏற்கெனவே பொருந்துகின்றன).</p>
            ) : (
              <ul className="space-y-1.5">
                {c.notes.map((n: any, i: number) => (
                  <li key={i} className="flex gap-2">
                    <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded h-fit ${C32_NOTE_CLS[n.kind]}`}>{C32_NOTE_LABEL[n.kind]}</span>
                    <span className="text-ink">{C32_NAMES[n.id]}: {n.text} <span className="text-ink-soft">(ப.{n.printedPage})</span></span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="font-semibold text-ink mb-1">கூடுதல் பொருத்தங்கள் (எண்ணிக்கையில் சேர்க்கப்படவில்லை)</p>
            <table className="w-full">
              <tbody>
                {c.extraFactors.map((f: any) => (
                  <tr key={f.id} className="border-b border-line/40 align-top">
                    <td className="py-1 pr-2 whitespace-nowrap">{f.name} <span className="text-ink-soft">(ப.{f.printedPage})</span></td>
                    <td className="py-1 pr-2 whitespace-nowrap">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${f.result ? 'bg-teal-soft text-teal' : 'bg-rose-soft text-rose'}`}>{f.result ? '✓' : '✗'}</span>
                    </td>
                    <td className="py-1 text-ink-soft">{f.note} — {f.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <p className="font-semibold text-ink mb-1">ஒவ்வொரு பொருத்தத்துடனும் இந்நூல் எப்படி ஒப்பிடுகிறது</p>
            <ul className="space-y-1">
              {Object.entries(c.comparison).map(([id, v]: [string, any]) => (
                <li key={id} className={v.status === 'MATCHES' ? 'text-teal' : 'text-amber-700'}>
                  <span className="font-semibold">{C32_NAMES[id]} — {C32_STATUS_TA[v.status]} (ப.{v.printedPages}):</span>{' '}
                  <span className="text-ink-soft">{v.summary}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/** Ashtakoota (the eight kootas, 36 gunas) — Shridhar §18.7, the bride in the rows and the bridegroom in the columns. */
function AshtakootaSection({ a }: { a: any }) {
  return (
    <div className="bg-surface border border-line rounded-2xl p-5 mt-4">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">அஷ்டகூடம் (36 குணம்)</h2>
          <p className="text-[11px] text-ink-soft">வட இந்திய முறை — ஷ்ரீதர் (Hindu Electional Astrology §18.7). மணமகள்: {a.bride.starTa} {a.bride.pada}-ஆம் பாதம் / {a.bride.rashiTa} · மணமகன்: {a.groom.starTa} {a.groom.pada}-ஆம் பாதம் / {a.groom.rashiTa}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-saffron">{a.total}/{a.maximum}</div>
          <div className="text-xs text-ink-soft">{a.band.textTa}</div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs" style={{ minWidth: 620 }}>
          <thead><tr className="text-ink-soft border-b border-line text-left">
            <th className="py-1 pr-2">கூடம்</th><th className="py-1 pr-2">மணமகள்</th><th className="py-1 pr-2">மணமகன்</th><th className="py-1 pr-2 text-right">அதிகபட்சம்</th><th className="py-1 pr-2 text-right">பெற்றது</th><th className="py-1 pr-2">தோஷம்</th><th className="py-1">வாழ்க்கைப் பகுதி</th>
          </tr></thead>
          <tbody className="align-top">
            {a.rows.map((r: any) => (
              <tr key={r.id} className="border-b border-line/40">
                <td className="py-1.5 pr-2 font-semibold text-ink">{r.nameTa}</td>
                <td className="py-1.5 pr-2 text-ink">{r.bride}</td>
                <td className="py-1.5 pr-2 text-ink">{r.groom}</td>
                <td className="py-1.5 pr-2 text-right text-ink-soft" style={{ fontVariantNumeric: 'tabular-nums' }}>{r.max}</td>
                <td className={`py-1.5 pr-2 text-right font-semibold ${r.dosha ? 'text-rose' : 'text-ink'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>{r.points}</td>
                <td className="py-1.5 pr-2">{r.major ? <span className="text-rose font-semibold">முக்கிய தோஷம்</span> : r.dosha ? <span className="text-rose">குறைவு</span> : <span className="text-ink-soft">—</span>}</td>
                <td className="py-1.5 text-ink-soft">{r.areaTa}</td>
              </tr>
            ))}
            <tr>
              <td className="py-1.5 pr-2 font-semibold text-ink" colSpan={3}>மொத்தம்</td>
              <td className="py-1.5 pr-2 text-right text-ink-soft">{a.maximum}</td>
              <td className="py-1.5 pr-2 text-right font-bold text-saffron" style={{ fontVariantNumeric: 'tabular-nums' }}>{a.total}</td>
              <td colSpan={2} />
            </tr>
          </tbody>
        </table>
      </div>
      <ul className="text-[11px] text-ink-soft mt-3 space-y-1">
        {a.bhakutaDosha && <li className="text-rose">பகூட தோஷம் உள்ளது (மணமகன் ராசி மணமகளின் ராசியிலிருந்து {a.bhakuta.distance}-ஆவது). அப்போது நூலின் வகுப்பு: 20 வரை நிராகரி; 21-25 நடுத்தரம்; 26-30 மிக நல்லது; 30-க்கு மேல் மிகச் சிறந்தது.</li>}
        {a.nadiRejectTa && <li className="text-rose">{a.nadiRejectTa}</li>}
        {(a.tara.deathToBride || a.tara.deathToGroom) && <li>தாரை: {a.tara.deathToBride ? 'மணமகளின் நட்சத்திரம் மணமகனிலிருந்து 3, 5 அல்லது 7-ஆவது (-G)' : ''}{a.tara.deathToBride && a.tara.deathToGroom ? '; ' : ''}{a.tara.deathToGroom ? 'மணமகனின் நட்சத்திரம் மணமகளிலிருந்து 3, 5 அல்லது 7-ஆவது (-B)' : ''}.</li>}
        {a.ourReadingsTa.map((t: string, i: number) => <li key={i}>{t}</li>)}
      </ul>
      <p className="text-[11px] text-ink-soft mt-2">{citeTa(a.sources.overview)}</p>
      <p className="text-[11px] text-ink-soft">{a.rows.map((r: any) => citeTa(r.sources)).filter((x: string, i: number, arr: string[]) => arr.indexOf(x) === i).join(' · ')}</p>
    </div>
  );
}
