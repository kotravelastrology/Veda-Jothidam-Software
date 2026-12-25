'use client';

import { useState } from 'react';
import { computeDailyMuhurta, type DayQuery } from './actions';
import { PageShell } from '@/src/ui/PageShell';
import { useHerePlace } from '@/src/ui/useHerePlace';

const POINT_TA: Record<string, string> = {
  Sun: 'சூரியன்', Moon: 'சந்திரன்', Mars: 'செவ்வாய்', Mercury: 'புதன்',
  Jupiter: 'குரு', Venus: 'சுக்கிரன்', Saturn: 'சனி',
};
const Q_CLASS: Record<string, string> = { good: 'text-teal', neutral: 'text-ink-soft', bad: 'text-rose' };

function SlotTable({ title, rows, render }: { title: string; rows: any[]; render: (r: any) => React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-ink-soft mb-1">{title}</p>
      <table className="w-full text-xs">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/40">
              <td className="py-1 pr-2 text-ink-soft whitespace-nowrap">{r.from}–{r.to}</td>
              <td className="py-1">{render(r)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function NallaNeramView() {
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const [date, setDate] = useState(`${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`);
  const [place, setPlace] = useState('சென்னை');
  const [lat, setLat] = useState('13.0827');
  const [lng, setLng] = useState('80.2707');
  // The offset used to be fixed at +05:30 while the coordinates were free, so
  // any place outside India produced a full day of wrong clock times with
  // nothing on screen saying so. It is an input now, and it is displayed.
  const [offset, setOffset] = useState('330');
  // the day's good times are first shown where the astrologer is (Edit > Astrologer's location)
  useHerePlace((h) => {
    if (lat !== '13.0827' || lng !== '80.2707') return;
    setPlace(h.name); setLat(String(h.latitude)); setLng(String(h.longitude)); setOffset(String(h.offset));
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'chog' | 'gowri' | 'hora' | 'kala' | 'guna'>('gowri');

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const [Y, M, D] = date.split('-').map(Number);
      const q: DayQuery = {
        year: Y, month: M, day: D,
        latitude: parseFloat(lat), longitude: parseFloat(lng),
        utcOffsetMinutes: parseInt(offset, 10), placeName: place.trim() || undefined,
      };
      setResult(await computeDailyMuhurta(q));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      width="narrow"
      eyebrowFallback="Nalla Neram"
      title={'நல்ல நேரம்'}
      source="ஆதாரம்: ஜோதிடப் பாடநூல், பாடம் 8 பஞ்சாங்கம் (தலைப்புப் பக்கம் ஸ்கேனில் இல்லை) — அவமாகம், திரிதின ஸ்பிரிக் ப.116, நேத்திரம்–ஜீவன், விவாகச் சக்கரம் ப.116-117, அகஸ் ப.117, வார சூலை, யோகினி ப.118 (யோகினியின் திசை: காலப்பிரகாசிகை முறை, வில்ஹெல்ம், கிளாசிக்கல் முகூர்த்தம் ப.318-319), கூடா நாள், குளிகன் உதயம் ப.124, ராகு காலம், எமகண்டம், அர்த்தப் பிரகரணன் ப.125, காலன், மிருத்யு ப.126-127, கௌரி பஞ்சாங்கம் ப.127-128, ஓரை ப.128-130, முக்குண வேளை ப.130. சோகதியாவுக்கு இதில் ஆதாரம் இல்லை."
      intro={<>
            கௌரி பஞ்சாங்கம் · ராகு காலம் முதலியன · சோகதியா · ஹோரை — சூரிய உதயம்/அஸ்தமனம் அடிப்படையில் 8+8 (ஹோரை 12+12) பகுதிகள்.
      </>}
    >

      <div className="bg-surface border border-line rounded-2xl p-5 mb-6 grid sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
        <label><span className="block text-ink-soft mb-1">தேதி</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">இடம்</span>
          <input value={place} onChange={(e) => setPlace(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">அட்சரேகை</span>
          <input value={lat} onChange={(e) => setLat(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">தீர்க்கரேகை</span>
          <input value={lng} onChange={(e) => setLng(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">UTC (நிமிடம்)</span>
          <input value={offset} onChange={(e) => setOffset(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <button onClick={run} disabled={loading} className="px-4 py-1.5 bg-saffron text-ink rounded font-medium disabled:opacity-50 self-end">
          {loading ? '…' : 'கணக்கிடு'}
        </button>
      </div>

      {error && <p role="alert" className="text-rose text-sm mb-4 bg-rose-soft rounded-xl p-3">⚠️ {error}</p>}

      {result?.available && (
        <div className="bg-surface border border-line rounded-2xl p-5">
          {/* Which day, where, under what — every row below is a clock time cut
              from sunrise at these coordinates, so the table is unreadable
              without them. */}
          {result.context && (
            <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs border-b border-line pb-3">
              <dt className="text-ink-soft">நாள்</dt>
              <dd className="text-ink">
                {result.context.date} · {result.context.weekdayTa}
                <span className="text-ink-soft"> (அதிபதி {POINT_TA[result.context.weekdayLord] ?? result.context.weekdayLord} — மூன்று சுழற்சியும் இதிலிருந்தே தொடங்குகின்றன)</span>
              </dd>
              <dt className="text-ink-soft">இடம்</dt>
              <dd className="text-ink">
                {result.context.placeName ?? '—'} · {result.context.latitude}, {result.context.longitude} · UTC{result.context.utcOffset}
              </dd>
              <dt className="text-ink-soft">முறை</dt>
              <dd className="text-ink">
                {result.context.method.ayanamsha} அயனாம்சம் · நாள் தொடக்கம் {result.context.method.dayBoundary === 'sunrise' ? 'சூரிய உதயம்' : result.context.method.dayBoundary}
                <span className="block text-ink-soft">{result.context.method.division}</span>
              </dd>
            </dl>
          )}
          <p className="text-sm text-ink-soft mb-3">சூரிய உதயம் {result.sunrise} · அஸ்தமனம் {result.sunset}</p>

          {result.panchakaRahitam && (
            <div className="mb-4 grid sm:grid-cols-3 gap-3 text-sm">
              <div className="border border-line rounded-lg p-3">
                <p className="text-xs text-ink-soft mb-1">பஞ்சகம் (சந்திரன்)</p>
                <p className={result.panchaka.active ? (result.panchaka.type?.severity === 'good' ? 'text-teal font-medium' : 'text-rose font-medium') : 'text-ink-soft'}>
                  {result.panchaka.active ? result.panchaka.type?.name : 'இல்லை'}
                </p>
                {result.panchaka.active && <p className="text-[11px] text-ink-soft mt-1">{result.panchaka.type?.note}</p>}
              </div>
              <div className="border border-line rounded-lg p-3">
                <p className="text-xs text-ink-soft mb-1">நக்ஷத்திர கர்மம்</p>
                <p className="font-medium">{result.nakshatraKarma.nameTa}</p>
                <p className="text-[11px] text-ink-soft mt-1">{result.nakshatraKarma.suitable}</p>
              </div>
              <div className="border border-line rounded-lg p-3">
                <p className="text-xs text-ink-soft mb-1">பஞ்சக ரஹிதம் (லக்ன சுத்தி) — மீதி {result.panchakaRahitam.remainder}</p>
                <p className={result.panchakaRahitam.ok ? 'text-teal font-medium' : 'text-rose font-medium'}>{result.panchakaRahitam.ta}</p>
                <p className="text-[11px] text-ink-soft mt-1">{result.panchakaRahitam.effect}</p>
              </div>
            </div>
          )}
          {result.textbookDay && (() => {
            const t = result.textbookDay;
            const half = (v: number) => (v === 0.5 ? '½' : String(v));
            return (
              <div className="mb-4 border border-line rounded-lg p-3 text-sm">
                <p className="text-xs font-semibold text-ink-soft mb-2">அன்றைய நாள் (பாடம் 8, ப.116-118, 124)</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                  <dt className="text-ink-soft">நேத்திரம் – ஜீவன்</dt>
                  <dd>
                    <span className="font-medium">{t.netram} – {half(t.jeevan)}</span>{t.grade && <> = {t.grade}</>}
                    <span className="text-ink-soft"> · சூரியன் {t.sunNakshatraTa} முதல் சந்திரன் {t.moonNakshatraTa} வரை {t.count}</span>
                  </dd>
                  <dt className="text-ink-soft">விவாகச் சக்கரம்</dt>
                  <dd className={t.vivahaAvoid ? 'text-rose' : ''}>
                    {t.vivahaDirection}{t.vivahaAvoid && <> — இந்த நாளில் திருமணம் நடைபெறுவது தவிர்க்கப்பட வேண்டும் (ப.117)</>}
                  </dd>
                  <dt className="text-ink-soft">வார சூலை</dt>
                  <dd>
                    {t.varaSoolai.direction}
                    <span className="text-ink-soft"> · தவிர்க்க முடியாமல் பயணம் செய்தால் பரிகாரம்: {t.varaSoolai.remedy} அருந்திவிட்டுச் செல்ல (ப.118)</span>
                  </dd>
                  <dt className="text-ink-soft">யோகினி</dt>
                  <dd>
                    {t.yogini.map((y: any) => (
                      <div key={y.tithi}>
                        {`${y.tithiTa}${y.endNazhika ? ` ${y.endNazhika} நாழிகை வரை` : ''}`}: <span className="font-medium">{y.placeTa}</span>
                        {y.textbookAvoid.length > 0 && (
                          <>
                            <span> · பயணம் தவிர்க்க: {y.textbookAvoid.join(', ')} (ப.118)</span>
                            <span className="text-ink-soft"> · வில்ஹெல்ம் படி: {y.wilhelmAvoid.join(', ')}</span>
                          </>
                        )}
                      </div>
                    ))}
                    <span className="text-[11px] text-ink-soft">
                      யோகினி நிற்கும் திசை: காலப்பிரகாசிகை முறை (வில்ஹெல்ம், கிளாசிக்கல் முகூர்த்தம் ப.318-319). தவிர்க்கும் திசை — இந்நூல்: எதிர்திசையும் வலது திசையும் (ப.118; வடக்குக்கு வலது மேற்கு); வில்ஹெல்ம்: யோகினி முன்னும் இடமும்.
                    </span>
                  </dd>
                  <dt className="text-ink-soft">கூடா நாள்</dt>
                  <dd className={t.koodaNaal.length ? 'text-rose' : ''}>
                    {t.koodaNaal.length
                      ? <>{t.koodaNaal.map((k: any) => `${k.nameTa}${k.startNazhika ? ` ${k.startNazhika} நாழிகை முதல்` : ''}${k.endNazhika ? ` ${k.endNazhika} நாழிகை வரை` : ''}`).join(' · ')} — இந்த நட்சத்திரங்கள் நடப்பில் இருக்கும் நாட்களில் கடன் வாங்கிக் கொண்டவர்கள் திருப்பித்தர மாட்டார்கள், பிரயாணம் செய்பவர்களுக்கு கஷ்டம் உண்டாகும், நோய் உண்டானால், குணமாக காலத்தாமதமாகும். பாம்பின் வாயில் அகப்பட்டத் தேரைப் போல் கஷ்டப்பட நேரிடும் (ப.124)</>
                      : <span className="text-ink-soft">இல்லை (ப.124-ன் 12 நட்சத்திரங்களில் எதுவும் இன்று நடப்பில் இல்லை)</span>}
                  </dd>
                  <dt className="text-ink-soft">அகஸ்</dt>
                  <dd>{t.ahas} நாழிகை <span className="text-ink-soft">(உதயம் முதல் அஸ்தமனம் வரை; ஒரு மணிக்கு 2½ நாழிகை, ப.117)</span></dd>
                  {t.limbs.map((l: any) => (
                    <div key={l.key} className="contents">
                      <dt className="text-ink-soft">{l.kindTa}</dt>
                      <dd className={l.avamagam || l.tiridina ? 'text-rose' : ''}>
                        {l.limbs.map((x: any) => `${x.nameTa}${x.endNazhika ? ` ${x.endNazhika} நாழிகை வரை` : ''}`).join(' · ')}
                        {l.avamagam && <> — அவமாகம்</>}
                        {l.tiridina && <> — {l.tiridina}: திரிதின ஸ்பிரிக்</>}
                      </dd>
                    </div>
                  ))}
                </dl>
                {t.avoidAuspicious && (
                  <p className="text-xs text-rose mt-2">அவமாகம் மற்றும் திரிதின ஸ்பிரிக் நாட்களில் சுபகாரியங்கள் தவிர்க்கப்பட வேண்டும் (ப.116).</p>
                )}
                <p className="text-[11px] text-ink-soft mt-2">
                  ஒரே நாளில் இரண்டுக்கு மேற்பட்ட திதி, நட்சத்திரம், யோகம் நடப்பில் இருப்பது அவமாகம்; ஒன்று மூன்று நாட்கள் தொடர்ந்து
                  நடப்பில் இருப்பது திரிதின ஸ்பிரிக் (ப.116). நாழிகை சூரிய உதயத்திலிருந்து (நாழிகை.விநாடி).
                </p>
              </div>
            );
          })()}
          <div className="flex gap-1 mb-3 text-xs">
            {([['gowri', 'கௌரி'], ['kala', 'ராகு காலம் முதலியன'], ['guna', 'முக்குண வேளை'], ['chog', 'சோகதியா'], ['hora', 'ஹோரை']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`px-2 py-1 rounded ${tab === k ? 'bg-saffron text-ink' : 'bg-surface border border-line text-ink-soft'}`}>{l}</button>
            ))}
          </div>
          {/* What the chosen table is, and how its sequence was fixed for this
              day — the same "why", not only "what", the porutham factors
              carry. */}
          <p className="text-xs text-ink-soft bg-ink-soft/5 rounded-lg p-3 mb-3 leading-relaxed">
            {tab === 'gowri' && (
              <>
                <strong className="text-ink">கௌரி பஞ்சாங்கம்</strong> — பகலையும் இரவையும் தலா 8 பகுதிகளாகப்
                பிரித்து, உத்தி · அமுதம் · ரோகம் · இலாபம் · தனம் · சுகம் · சோரம் · விஷம் ஆகிய எட்டில்
                ஒன்றைத் தருகிறது. இவற்றுள் உத்தி, அமுதம், இலாபம், தனம், சுகம் நல்லவை.
                {result.context && <> ஒவ்வொரு கிழமைக்கும் நூல் தனி வரிசையைத் தருகிறது; இந்த {result.context.weekdayTa} அன்றைய வரிசையே
                இங்குள்ளது — எனவே வேறு கிழமையில் இதே நேரம் வேறு பெயரைப் பெறும்.</>}
              </>
            )}
            {tab === 'kala' && (
              <>
                <strong className="text-ink">ராகு காலம் முதலியன</strong> — பகலை 8 சம பகுதிகளாகப் பிரித்து,
                கிழமைக்கு ஏற்ப ஒரு பகுதி ராகு காலம், எமகண்டம், அர்த்தப் பிரகரணன், காலன், மிருத்யு எனக் கொள்ளப்படுகிறது.
                நூலின் அட்டவணை உதயம் 6.00, பகல் 30 நாழிகை என்று கணக்கிட்டது; அன்றைய உண்மையான பகல் அளவால்
                மாற்றிக் கணக்கிட வேண்டும் என்று நூல் சொல்கிறது (ப.126). குளிகன் உதயம் ஒரு கணம் மட்டுமே (ப.124);
                நூலின் ப.127 எடுத்துக்காட்டு மட்டும் அதை இரண்டாம் பகுதியின் முடிவில் வைக்கிறது.
              </>
            )}
            {tab === 'guna' && (
              <>
                <strong className="text-ink">முக்குண வேளை</strong> — சூரிய உதயம் முதல் 3¾ நாழிகைக்கு ஒன்றாக
                தாமசம் · சாத்வீகம் · ராட்சசம் என்று சுழல்கிறது. திங்கள், வியாழன் சாத்வீகத்திலும், செவ்வாய், வெள்ளி
                ராட்சசத்திலும், ஞாயிறு, புதன், சனி தாமசத்திலும் தொடங்குகின்றன (ப.130). இங்கே பகலும் இரவும் தலா 8 பகுதிகள்.
              </>
            )}
            {tab === 'chog' && (
              <>
                <strong className="text-ink">சோகதியா</strong> — அதே 8+8 பிரிவு, ஆனால் ஒவ்வொரு
                பகுதியும் ஒரு கிரகத்திற்கு உரியது: அமிர்த · சுப · லாப நல்லவை, சல சமம்,
                உத்வேக · கால · ரோக தவிர்க்கத்தக்கவை.
                {result.context && <> தொடக்கப் புள்ளி {result.context.weekdayTa} கிழமையால் நிர்ணயிக்கப்படுகிறது.</>}
              </>
            )}
            {tab === 'hora' && (
              <>
                <strong className="text-ink">ஹோரை</strong> — பகலும் இரவும் தலா 12 பகுதிகள்.
                {result.context && <> {result.context.weekdayTa} கிழமையின் அதிபதி
                {' '}{POINT_TA[result.context.weekdayLord] ?? result.context.weekdayLord} முதல் ஹோரையை ஆள்கிறது;</>}
                {' '}அதிலிருந்து சூரியன் · சுக்கிரன் · புதன் · சந்திரன் · சனி · குரு · செவ்வாய் என்ற
                வரிசையில் தொடர்கிறது (ப.129). ஒவ்வொரு ஓரைக்கும் நூல் தரும் பயன்கள் அட்டவணைக்குக் கீழே உள்ளன (ப.130).
              </>
            )}
          </p>

          <div className="grid sm:grid-cols-2 gap-6">
            {tab === 'gowri' && <>
              <SlotTable title="பகல்" rows={result.gowri.day} render={(r) => (
                <span className={r.auspicious ? 'text-teal' : 'text-rose'}>{r.nameTa}</span>
              )} />
              <SlotTable title="இரவு" rows={result.gowri.night} render={(r) => (
                <span className={r.auspicious ? 'text-teal' : 'text-rose'}>{r.nameTa}</span>
              )} />
            </>}
            {tab === 'chog' && <>
              <SlotTable title="பகல்" rows={result.choghadiya.day} render={(r) => (
                <span className={Q_CLASS[r.quality]}>{r.nameTa} <span className="text-ink-soft">({POINT_TA[r.lord] ?? r.lord})</span></span>
              )} />
              <SlotTable title="இரவு" rows={result.choghadiya.night} render={(r) => (
                <span className={Q_CLASS[r.quality]}>{r.nameTa} <span className="text-ink-soft">({POINT_TA[r.lord] ?? r.lord})</span></span>
              )} />
            </>}
            {tab === 'kala' && result.kala && (
              <table className="w-full text-xs sm:col-span-2">
                <tbody>
                  {([
                    ['ராகு காலம்', result.kala.rahu],
                    ['எமகண்டம் (பகல்)', result.kala.yamagandam],
                    ['எமகண்டம் (இரவு)', result.kala.yamagandamNight],
                    ['அர்த்தப் பிரகரணன்', result.kala.ardhaPrakaranan],
                    ['காலன்', result.kala.kalan],
                    ['மிருத்யு', result.kala.mrityu],
                  ] as const).map(([label, w]) => (
                    <tr key={label} className="border-b border-line/40">
                      <td className="py-1 pr-2 text-rose">{label}</td>
                      <td className="py-1 pr-2 whitespace-nowrap">{w.from}–{w.to}</td>
                      <td className="py-1 text-ink-soft">{w.eighth}-ஆம் பகுதி</td>
                    </tr>
                  ))}
                  <tr className="border-b border-line/40">
                    <td className="py-1 pr-2 text-rose">குளிகன் உதயம்</td>
                    <td className="py-1 pr-2 whitespace-nowrap">{result.kala.gulikanUdayam.day.at} · {result.kala.gulikanUdayam.night.at}</td>
                    <td className="py-1 text-ink-soft">பகல் {result.kala.gulikanUdayam.day.nazhika} நாழிகை · இரவு {result.kala.gulikanUdayam.night.nazhika} நாழிகை</td>
                  </tr>
                </tbody>
              </table>
            )}
            {tab === 'guna' && result.guna && <>
              <SlotTable title="பகல்" rows={result.guna.day} render={(r) => <span>{r.nameTa}</span>} />
              <SlotTable title="இரவு" rows={result.guna.night} render={(r) => <span>{r.nameTa}</span>} />
            </>}
            {tab === 'hora' && <>
              <SlotTable title="பகல்" rows={result.hora.day} render={(r) => (
                <span className={Q_CLASS[r.quality]}>{POINT_TA[r.lord] ?? r.lord}</span>
              )} />
              <SlotTable title="இரவு" rows={result.hora.night} render={(r) => (
                <span className={Q_CLASS[r.quality]}>{POINT_TA[r.lord] ?? r.lord}</span>
              )} />
            </>}
          </div>
          {tab === 'hora' && (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs border-t border-line pt-3">
              {['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].map((lord) => {
                const h = result.hora.day.find((x: any) => x.lord === lord) ?? result.hora.night.find((x: any) => x.lord === lord);
                return h ? (
                  <div key={lord} className="contents">
                    <dt className={`font-medium ${Q_CLASS[h.quality]}`}>{POINT_TA[lord]} ஓரை</dt>
                    <dd className="text-ink-soft">{h.note}</dd>
                  </div>
                ) : null;
              })}
            </dl>
          )}
        </div>
      )}
    </PageShell>
  );
}
