'use client';

import { useEffect, useState } from 'react';
import { PartyChooser, type Party } from '@/src/ui/PartyChooser';
import { computePlanetHouse } from './actions';
import { citeTa } from '@/src/sources/citeTa';
import { DashaEffectCard } from '@/app/components/DashaEffectCard';
import { PageEyebrow } from '@/src/ui/PageEyebrow';
import { useSettings, toDashaOptions } from '@/src/ui/SettingsPanel';

/**
 * Each planet in its house from the lagna, as the classical books describe it. One block per book, never merged;
 * the page of the printed book is shown. Only the verse itself is summarised (not the translator's notes). The
 * statements are the books' — a reading of the whole chart weighs dignity, aspects and more; this does not.
 */

export default function PlanetHouseView() {
  const { settings } = useSettings();
  const [party, setParty] = useState<Party | null>(null);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!party) { setResult(null); return; }
    let cancelled = false;
    setLoading(true); setError(null);
    computePlanetHouse({ ...(party.kind === 'profile' ? { profile: { profileId: party.profileId, revision: party.revision } } : { form: party.input }), dashaOptions: toDashaOptions(settings) })
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((e) => { if (!cancelled) { setError(e instanceof Error ? e.message : String(e)); setResult(null); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [party, settings.dashaYearDays, settings.dashaBalance]);

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <header className="mb-5">
        <PageEyebrow fallback="Planets in houses" />
        <h1 className="font-[family-name:var(--font-tamil-serif)] text-3xl font-bold text-ink">லக்ன ராசி, சந்திர ராசி, பிறந்த நட்சத்திரம், கிரகம் பாவத்தில், தசாநாதன், பாவாதிபதி — நூல்கள் சொல்வது</h1>
        <p className="text-sm text-ink-soft mt-1 max-w-3xl">
          ஒவ்வொரு கிரகமும் லக்னத்திலிருந்து எந்த வீட்டில் உள்ளது, அதைப் பற்றி நூல் என்ன சொல்கிறது — நூல் வாரியாக, அச்சுப் பக்கத்துடன். நூலின் சொற்கள் சுருக்கப்பட்டுள்ளன (மேற்கோள் அல்ல).
          இது நூலின் கூற்று மட்டுமே; கிரகத்தின் பலம், பார்வை, சேர்க்கை ஆகியவற்றையும் சேர்த்துப் பார்த்தே பலன் சொல்ல வேண்டும்.
        </p>
      </header>

      <PartyChooser party={party} setParty={(x) => { setParty(x); if (!x) setResult(null); }} loading={loading} />
      {loading && <p role="status" className="text-sm text-ink-soft mb-4">கணக்கிடப்படுகிறது…</p>}
      {error && <p role="alert" className="text-rose text-sm mb-4 bg-rose-soft rounded-xl p-3">⚠️ {error}</p>}

      {result && (
        <>
          <section className="bg-surface border border-line rounded-2xl p-4 mb-4 text-sm">
            <h2 className="font-semibold text-ink">{result.native.name ?? '(பெயர் இல்லை)'} · {result.native.date} {result.native.time} · {result.native.placeName ?? '—'}</h2>
            <p className="text-xs text-ink-soft">{result.native.method.ayanamsha} அயனாம்சம் · லக்னம்: {result.lagnaTa}</p>
            <p className="text-[11px] text-ink-soft mt-1">{result.books.map((b: any) => `${citeTa(b.source)} — ${b.scope}`).join(' · ')}</p>
          </section>
          <h2 className="text-lg font-semibold text-ink mb-1">லக்ன ராசி — {result.lagnaTa}</h2>
          <p className="text-[11px] text-ink-soft mb-3">உடல் அமைப்பும் இயல்பும் வாழ்வும் — நூல்: உதய ராசி அல்லது லக்னாதிபதி வலிமையாக இருந்தால் இவை முழுமையாக நடக்கும். இந்த அத்தியாயம் தொலைந்த ஜாதகத்தைக் கண்டறியும் நோக்கில் எழுதப்பட்டது; தெரிந்த ஜாதகத்துக்கும் பொருந்தும் என்று நூலே சொல்கிறது.</p>
          {result.lagnaRasi.readings.map((x: any) => (
            <section key={x.bookId} className="bg-surface border border-line rounded-2xl p-4 mb-3 text-sm">
              <p className="text-ink">{x.ta}</p>
              <p className="text-[11px] text-ink-soft mt-0.5">{citeTa({ ...x.source, pageLocus: `printed p.${x.page}` })} · பாடல் {x.verses}</p>
            </section>
          ))}
          <h2 className="text-lg font-semibold text-ink mb-1">சந்திரன் இருக்கும் ராசி — {result.janmaRasi.signTa}</h2>
          {result.janmaRasi.joinedTa.length > 0 && <p className="text-[11px] text-rose mb-1">இந்த ராசியில் சந்திரனுடன் {result.janmaRasi.joinedTa.join(', ')} உள்ளது — ஹோரா சாரா: அப்போது அந்தக் கிரகத்தின் பலன்களும் வரும்.</p>}
          <p className="text-[11px] text-ink-soft mb-3">உடல் அமைப்பும் இயல்பும் — நூல் வாரியாக. ஹோரா சாரா: எந்தக் கிரகமும் சேராத/பார்க்காத போது இவை; பிருஹத் ஜாதகம்: ராசி, அதன் அதிபதி, சந்திரன் மூவரும் வலிமையாக இருந்தால் முழுப் பலன்.</p>
          {result.janmaRasi.readings.map((x: any) => (
            <section key={x.bookId} className="bg-surface border border-line rounded-2xl p-4 mb-3 text-sm">
              <p className="text-ink">{x.ta}</p>
              <p className="text-[11px] text-ink-soft mt-0.5">{citeTa({ ...x.source, pageLocus: x.source.pageLocus.includes('PDF pp.') ? `Chapter 29, PDF p.${x.page}` : `printed p.${x.page}` })}{x.stanza ? ` · பாடல் ${x.stanza}` : ''}</p>
            </section>
          ))}
          <h2 className="text-lg font-semibold text-ink mb-1">பிறந்த நட்சத்திரம் — {result.janma.starTa} (பாதம் {result.janma.pada})</h2>
          <p className="text-[11px] text-ink-soft mb-3">இரு நூல்களும் நட்சத்திரத்தை மட்டுமே சொல்கின்றன, பாதம் வாரியாக அல்ல. நூல்: சந்திரனின் பலத்துக்கு ஏற்ப இவை வெளிப்படும்.</p>
          {result.janma.readings.map((x: any) => (
            <section key={x.bookId} className="bg-surface border border-line rounded-2xl p-4 mb-3 text-sm">
              <p className="text-ink">{x.ta}</p>
              <p className="text-[11px] text-ink-soft mt-0.5">{citeTa({ ...x.source, pageLocus: x.source.pageLocus.includes('PDF pp.') ? `Chapter 28, PDF p.${x.page}` : `printed p.${x.page}` })}{x.stanza ? ` · பாடல் ${x.stanza}` : ''}</p>
            </section>
          ))}
          <h2 className="text-lg font-semibold text-ink mt-6 mb-1">கிரகம் பாவத்தில்</h2>
          {result.rows.map((r: any) => (
            <section key={r.planet} className="bg-surface border border-line rounded-2xl p-4 mb-3 text-sm">
              <h2 className="font-semibold text-ink">{r.planetTa} — {r.house}-ஆம் வீடு <span className="text-ink-soft font-normal">({r.signTa})</span></h2>
              {r.readings.length === 0 && <p className="text-xs text-ink-soft mt-1">இந்த நூல்களில் இந்தக் கிரகத்துக்கு வீட்டுப் பலன் தரப்படவில்லை.</p>}
              {r.readings.map((x: any) => (
                <div key={x.bookId} className="mt-2">
                  <p className="text-ink">{x.ta}</p>
                  {x.sameAs && <p className="text-[11px] text-ink-soft mt-0.5">நூல்: "மற்ற இடங்களில் {x.sameAs === 'Sun' ? 'சூரியனைப்' : x.sameAs === 'Jupiter' ? 'குருவைப்' : x.sameAs} போல" — அந்தக் கிரகத்தின் இதே வீட்டுப் பலன் இங்கே காட்டப்படுகிறது.</p>}
                  {x.caveat && <p className="text-[11px] text-rose mt-0.5">{x.caveat}</p>}
                  {x.misprint && <p className="text-[11px] text-rose mt-0.5">அச்சுப்பிழை: நூலின் இந்த இடம் தன் சொந்தத் தலைப்புடன் ஒத்துப்போகவில்லை.</p>}
                  {x.gloss && <p className="text-[11px] text-ink-soft mt-0.5">மொழிபெயர்ப்பில் உரையாசிரியர் விளக்கம் மூலத்துடன் கலந்துள்ளது.</p>}
                  <p className="text-[11px] text-ink-soft mt-0.5">{citeTa({ ...x.source, pageLocus: `printed p.${x.page}` })} · பாடல் {x.verse}</p>
                </div>
              ))}
            </section>
          ))}
          <h2 className="text-lg font-semibold text-ink mt-6 mb-1">தசாநாதன் பலன் — {result.dashaEffects.source.title}, அத்.47</h2>
          <p className="text-[11px] text-ink-soft mb-2">{citeTa(result.dashaEffects.source)} · {result.dashaEffects.scope}</p>
          <ul className="text-[11px] text-ink-soft mb-3 list-disc pl-5">
            {result.dashaEffects.general.map((g: any) => <li key={g.verses}>பாடல் {g.verses}: {g.ta}</li>)}
          </ul>
          <p className="text-[11px] text-ink-soft mb-2">அத்.48: {citeTa(result.dashaEffects.lordship.source)} · {result.dashaEffects.lordship.scope}</p>
          <ul className="text-[11px] text-ink-soft mb-3 list-disc pl-5">
            {result.dashaEffects.lordship.general.map((g: any) => <li key={g.verses}>பாடல் {g.verses}: {g.ta}</li>)}
            {result.dashaEffects.lordship.translatorNotes.map((g: any, i: number) => <li key={i}>{g.ta} (ப.{g.page})</li>)}
          </ul>
          {result.dashaEffects.planets.map((p: any) => (
            <DashaEffectCard
              key={p.planet}
              p={p}
              effects={result.dashaEffects}
              highlight={result.dashaEffects.currentDasha === p.planet}
              badge={result.dashaEffects.currentDasha === p.planet && <span className="text-rose font-normal"> ← நடப்பு மகா தசை</span>}
            />
          ))}
          <h2 className="text-lg font-semibold text-ink mt-6 mb-1">பாவாதிபதி பலன்கள்</h2>
          <p className="text-[11px] text-ink-soft mb-3">{result.bhaveshBooks.map((b: any) => `${citeTa(b.source)} — ${b.scope}`).join(' · ')}</p>
          {result.bhavesh.map((r: any) => (
            <section key={r.bhava} className="bg-surface border border-line rounded-2xl p-4 mb-3 text-sm">
              <h3 className="font-semibold text-ink">{r.bhava}-ஆம் வீடு ({r.signTa}) அதிபதி {r.lordTa} — {r.lordHouse}-ஆம் வீட்டில் ({r.lordSignTa})</h3>
              {r.readings.map((x: any) => (
                <div key={x.bookId} className="mt-2">
                  <p className="text-ink">{x.ta}</p>
                  <p className="text-[11px] text-ink-soft mt-0.5">{citeTa({ ...x.source, pageLocus: `printed p.${x.page}` })} · பாடல் {x.verse}</p>
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
