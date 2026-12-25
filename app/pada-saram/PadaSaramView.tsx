'use client';

import { useState } from 'react';
import { computePadaSaram, type PadaSaramQuery } from './actions';
import { PageShell } from '@/src/ui/PageShell';
import { useHerePlace } from '@/src/ui/useHerePlace';

const two = (n: number) => String(n).padStart(2, '0');


export default function PadaSaramView() {
  const now = new Date();
  const [date, setDate] = useState(`${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`);
  const [place, setPlace] = useState('சென்னை');
  const [lat, setLat] = useState('13.0827');
  const [lng, setLng] = useState('80.2707');
  const [offset, setOffset] = useState('330');
  const [nodeType, setNodeType] = useState<'true' | 'mean'>('true');
  useHerePlace((h) => {
    if (lat !== '13.0827' || lng !== '80.2707') return;
    setPlace(h.name); setLat(String(h.latitude)); setLng(String(h.longitude)); setOffset(String(h.offset));
  });
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const [Y, M, D] = date.split('-').map(Number);
      const q: PadaSaramQuery = {
        year: Y, month: M, day: D,
        latitude: parseFloat(lat), longitude: parseFloat(lng), utcOffsetMinutes: parseInt(offset, 10), nodeType,
      };
      setResult(await computePadaSaram(q));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      width="narrow"
      eyebrowFallback="Pada saram"
      title={'கோள்களின் பாத சாரம்'}
      source="ஆதாரம்: ஜோதிடப் பாடநூல், பாடம் 8 பஞ்சாங்கம் (தலைப்புப் பக்கம் ஸ்கேனில் இல்லை) — 8-3 கோள்களின் பாத சாரம், ப.118-119."
      intro={<>
        ஒரு தமிழ் மாதத்தில் ஒவ்வொரு கிரகமும் ஒவ்வொரு நட்சத்திரப் பாதத்தில் நுழையும் நாளும் நேரமும், பஞ்சாங்கத்தில் உள்ளபடி: தேதி,
        உதயாதி நாழிகை, விநாடி, நட்சத்திரம், பாதம், ராசி, அம்சம் (ப.118-119).
      </>}
    >
      <div className="bg-surface border border-line rounded-2xl p-5 mb-6 grid sm:grid-cols-3 lg:grid-cols-4 gap-3 text-sm">
        <label><span className="block text-ink-soft mb-1">மாதத்தின் ஏதாவது ஒரு தேதி</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">இடம்</span>
          <input value={place} onChange={(e) => setPlace(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">அட்சரேகை</span>
          <input value={lat} onChange={(e) => setLat(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">தீர்க்கரேகை</span>
          <input value={lng} onChange={(e) => setLng(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">UTC (நிமிடம்)</span>
          <input value={offset} onChange={(e) => setOffset(e.target.value)} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded" /></label>
        <label><span className="block text-ink-soft mb-1">ராகு–கேது</span>
          <select value={nodeType} onChange={(e) => setNodeType(e.target.value as 'true' | 'mean')} className="w-full px-2 py-1 bg-ink-soft/10 border border-line rounded">
            <option value="true">உண்மை (true) — நூலின் ராகு–கேது வரியுடன் பொருந்துவது</option>
            <option value="mean">சராசரி (mean)</option>
          </select></label>
        <button onClick={run} disabled={loading} className="px-4 py-1.5 bg-saffron text-ink rounded font-medium disabled:opacity-50 self-end">
          {loading ? '…' : 'கணக்கிடு'}
        </button>
      </div>

      {error && <p role="alert" className="text-rose text-sm mb-4 bg-rose-soft rounded-xl p-3">⚠️ {error}</p>}

      {result?.available && (
        <div className="bg-surface border border-line rounded-2xl p-5">
          <p className="text-sm mb-1">
            <span className="font-semibold">{result.monthTa}</span>
            <span className="text-ink-soft"> · 1 = {result.days[0].civil} · {result.days.length} = {result.days[result.days.length - 1].civil} · {result.days.length} நாட்கள்</span>
          </p>
          <p className="text-[11px] text-ink-soft mb-4">
            {result.method.ayanamsha} அயனாம்சம் · நாழிகை அந்தந்த நாளின் சூரிய உதயத்திலிருந்து · ராகு–கேது {result.method.nodeType === 'true' ? 'உண்மை' : 'சராசரி'} ·
            தே = தேதி, நா = நாழிகை, வி = விநாடி, நக்ஷ = நட்சத்திரம், பா = பாதம், ரா = இராசி, அம் = அம்சம் (ப.118)
          </p>
          <div className="grid md:grid-cols-2 gap-5">
            {result.planets.map((p: any) => (
              <div key={p.key}>
                <p className="text-xs font-semibold text-center mb-1">{p.ta} சாரம்</p>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-line text-ink-soft">
                      <th className="py-0.5 text-right pr-1 font-normal">தே</th>
                      <th className="py-0.5 text-right pr-1 font-normal">நா</th>
                      <th className="py-0.5 text-right pr-2 font-normal">வி</th>
                      <th className="py-0.5 pr-1 text-left font-normal">நக்ஷ</th>
                      <th className="py-0.5 text-right pr-2 font-normal">பா</th>
                      <th className="py-0.5 pr-2 text-left font-normal">ரா</th>
                      <th className="py-0.5 text-left font-normal">அம்</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.rows.length === 0 ? (
                      <tr className="border-b border-line/40">
                        <td colSpan={3} className="py-0.5 text-ink-soft text-[11px]">மாதம் முழுவதும்</td>
                        <td className="py-0.5">{p.atStart.nakshatraTa}{p.atStart.retrograde && <span className="text-ink-soft"> (வக்ர கதியில்)</span>}</td>
                        <td className="py-0.5 text-right pr-2">{p.atStart.pada}</td>
                        <td className="py-0.5 pr-2">{p.atStart.rasiTa}</td>
                        <td className="py-0.5">{p.atStart.amsamTa}</td>
                      </tr>
                    ) : p.rows.map((r: any, i: number) => (
                      <tr key={i} className="border-b border-line/40">
                        <td className="py-0.5 text-right pr-1 tabular-nums">{r.tamilDay}</td>
                        <td className="py-0.5 text-right pr-1 tabular-nums">{two(r.nazhika)}</td>
                        <td className="py-0.5 text-right pr-2 tabular-nums">{two(r.vinadi)}</td>
                        <td className="py-0.5">{r.nakshatraTa}{r.retrograde && <span className="text-ink-soft"> (வக்ர கதியில்)</span>}</td>
                        <td className="py-0.5 text-right pr-2">{r.pada}</td>
                        {r.kind === 'pada' ? (
                          <>
                            <td className="py-0.5 pr-2">{r.rasiTa}</td>
                            <td className="py-0.5">{r.amsamTa}</td>
                          </>
                        ) : (
                          // as the book prints Saturn's row: the station in place of rasi and amsam (p.119)
                          <td colSpan={2} className={`py-0.5 ${r.kind === 'vakra' ? 'text-rose' : 'text-teal'}`}>{r.kind === 'vakra' ? 'வக்ரம்' : 'வக்ர நிவர்த்தி'}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-ink-soft mt-4">
            சந்திரன் வேகமாகச் செல்வதால் (ஒரு நாளில் ஒரு நட்சத்திரம்) பாத சாரத்தில் இல்லை (ப.119). நூலின் புதன் வரிசையில் உள்ள
            &quot;கிழக்கஸ்தம்&quot; (கிழக்கில் அஸ்தமனம்) இங்கு கணக்கிடப்படவில்லை. வக்ரம், வக்ர நிவர்த்தி நாழிகைகள் கிரகம் நிற்கும் கணத்தின் கணிப்பு. நூலின் வைகாசி 2010 அட்டவணையுடன் ஒப்பிட்டபோது (ப.118-119): சூரியன் நுழையும் நாட்களும் ராகு–கேதுவும் பொருந்துகின்றன; செவ்வாய், குரு, சுக்கிரன், சனி நூலில் 1 முதல் 3 நாள் பின்னால் வருகின்றன (சனியின் வக்ர நிவர்த்தி நூலில் உத்திரம் 2, இங்கு உத்திரம் 3); புதன் நூலில் 8 நாள் வரை முன்னால். நூலின் அட்டவணை வேறு கணிப்பு முறையில் அமைந்திருக்கலாம்.
          </p>
        </div>
      )}
    </PageShell>
  );
}
