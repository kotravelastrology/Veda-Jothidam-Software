'use client';

import { useEffect, useState } from 'react';
import { PartyChooser, type Party } from '@/src/ui/PartyChooser';
import { PageEyebrow } from '@/src/ui/PageEyebrow';
import { computeTithiPravesha } from './actions';
import { usePartyInput } from '@/src/ui/chartParty';
import { NativePlaceRow, useNativePlace } from '@/src/ui/NativePlace';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { citeTa } = require('@/src/sources/citeTa');

const pad = (n: number) => String(n).padStart(2, '0');
const when = (l: any) => `${l.year}-${pad(l.month)}-${pad(l.day)}, ${pad(l.hour)}:${pad(l.minute)}:${pad(l.second)}`;
const deg = (d: number) => `${Math.floor(d)}°${pad(Math.floor((d % 1) * 60))}′`;

function Moment({ m }: { m: any }) {
  return (
    <div className="border border-line rounded-xl p-3 mb-2">
      <p className="text-ink font-semibold tabular-nums">{when(m.local)} <span className="font-normal text-ink-soft">· {m.weekdayTa}</span></p>
      <p className="text-sm text-ink mt-1">ஆண்டு அதிபதி (ஹோரை அதிபதி): <b>{m.yearLordTa}</b> <span className="text-ink-soft">· நாள் அதிபதி {m.dayLordTa} · மாதம் {m.monthSignTa}</span></p>
      <p className="text-sm text-ink mt-1">லக்னம்: <b>{m.lagnaTa}</b></p>
      <div className="overflow-x-auto mt-1">
        <table className="text-xs border-collapse">
          <tbody>
            {m.grahas.map((g: any) => (
              <tr key={g.planet} className="border-t border-line/40">
                <td className="py-0.5 pr-3 text-ink">{g.planetTa}</td>
                <td className="py-0.5 pr-3 text-ink">{g.signTa}</td>
                <td className="py-0.5 pr-3 text-ink-soft tabular-nums">{deg(g.degree)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Definition({ title, note, moments }: { title: string; note: string; moments: any[] }) {
  return (
    <section className="bg-surface border border-line rounded-2xl p-4 mb-4">
      <h2 className="font-semibold text-ink">{title}</h2>
      <p className="text-xs text-ink-soft mb-2">{note}</p>
      {moments.length === 0 && <p className="text-sm text-ink-soft">இந்த ஆண்டுக்கு இந்த வரையறையில் நேரம் கிடைக்கவில்லை.</p>}
      {moments.length > 1 && <p className="text-sm text-rose mb-2">பிறந்த மாதம் இந்த ஆண்டில் இரு முறை வருகிறது (அதிக மாதம்); இரண்டு நேரங்களும் காட்டப்படுகின்றன. எதை எடுப்பது என்று நூல் சொல்லவில்லை.</p>}
      {moments.map((m, i) => <Moment key={i} m={m} />)}
    </section>
  );
}

/**
 * Tithi Pravesha (PL9 chart base "Tithi Pravesh"): the year's soli-lunar return by both month definitions of P.V.R. Narasimha Rao's paper,
 * the new (tropical) first as the paper's own, the old (sidereal) beside it. No year is called good or bad.
 */
export default function TithiPravesaView() {
  const [party, setParty] = useState<Party | null>(null);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // PL9 Edit > Native's current location (the paper does not say where; the birth place unless the current place is chosen)
  const { input } = usePartyInput(party);
  const [nativePlace, setNativePlace] = useNativePlace(input);
  const [useCurrent, setUseCurrent] = useState(false);
  const castAt = useCurrent ? nativePlace : null;

  useEffect(() => {
    const y = parseInt(year, 10);
    if (!party || !Number.isFinite(y)) { setResult(null); return; }
    let cancelled = false;
    setLoading(true); setError(null);
    const who = party.kind === 'profile' ? { profile: { profileId: party.profileId, revision: party.revision } } : { form: party.input };
    computeTithiPravesha({ ...who, year: y, place: castAt })
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((e) => { if (!cancelled) { setError(e instanceof Error ? e.message : String(e)); setResult(null); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [party, year, castAt]);

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <header className="mb-5">
        <PageEyebrow fallback="Tithi Pravesha" />
        <h1 className="font-[family-name:var(--font-tamil-serif)] text-3xl font-bold text-ink">திதி பிரவேசம்</h1>
        <p className="text-sm text-ink-soft mt-1 max-w-3xl">
          ஆண்டுதோறும், பிறந்த சாந்திரமான மாதத்திலேயே, சூரியனிலிருந்து சந்திரன் பிறந்த நேரத்தின் அதே கோணத்தில் மீண்டும் அமையும் நேரத்தின் ஜாதகம். அந்த நேரத்து ஹோரை அதிபதியே அந்த ஆண்டின் அதிபதி. ஜாதகம் பிறந்த ஊரில் கணிக்கப்படுகிறது (தற்போதைய ஊரைத் தேர்ந்தாலன்றி). இது பலன் தீர்ப்பு அல்ல.
        </p>
      </header>

      <PartyChooser party={party} setParty={setParty} loading={loading} />

      {input && (
        <NativePlaceRow place={nativePlace} setPlace={setNativePlace} useCurrent={useCurrent} setUseCurrent={setUseCurrent}
          birthPlaceName={(input as any).placeName || undefined}
          note="தற்போதைய ஊரைத் தேர்ந்தால் ஹோரை (ஆண்டு அதிபதி) அங்கே எண்ணப்படும், ஜாதகமும் அங்கே கணிக்கப்படும். எந்த ஊர் என்று கட்டுரை சொல்லவில்லை." />
      )}

      <section className="bg-surface border border-line rounded-2xl p-4 mb-4 text-sm">
        <label className="text-ink">ஆண்டு <input className="ml-2 w-24 px-2 py-1 border border-line rounded bg-bg tabular-nums" value={year} onChange={(e) => setYear(e.target.value)} /></label>
        {error && <p role="alert" className="text-rose mt-2">⚠️ {error}</p>}
      </section>

      {result && (
        <>
          {result.place && <p className="text-sm text-teal mb-2">📍 {result.place} — தற்போதைய ஊரில் கணிக்கப்பட்டது.</p>}
          <p className="text-sm text-ink mb-3">
            பிறப்பில் சூரியன்–சந்திரன் கோணம் <b className="tabular-nums">{deg(result.angle)}</b> ({result.tithiTa}); பிறந்த மாதம்: சாயன ராசிப்படி <b>{result.natalMonth.tropicalTa}</b>, நிராயன ராசிப்படி <b>{result.natalMonth.siderealTa}</b>.
          </p>
          <Definition title="புதிய வரையறை — மாதம் சாயன (tropical) ராசிப்படி" note="கட்டுரையாளரின் சொந்த வரையறை (விஷ்ணு புராணத்தின் சூரிய ஆண்டு)." moments={result.tropical} />
          <Definition title="பழைய வரையறை — மாதம் நிராயன (sidereal) ராசிப்படி" note="கட்டுரை குறிப்பிடும் மரபு வரையறை." moments={result.sidereal} />
          <p className="text-xs text-ink-soft">{citeTa(result.source)}</p>
        </>
      )}
    </div>
  );
}
