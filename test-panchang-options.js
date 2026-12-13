// PL9's Panchang Options on the printed panchang: columns, seconds, the Indian calendar column and the lagna rising table.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const P = require('./src/report/printSets');
const { siderealAscendant } = require('./src/ephemeris/swissEphemeris');
const { calculateTirukanitaPanchangam } = require('./src/panchangam/tirukanitaPanchangam');
const { createChartContext } = require('./src/contracts/chartContext');

const place = { latitude: 13.0827, longitude: 80.2707, utcOffsetMinutes: 330, placeName: 'Chennai', ianaTimeZone: 'Asia/Kolkata' };

// defaults: the print as it was (seven columns, times to the minute, one table)
const base = P.panchangDocument({ year: 2026, month: 12, place });
assert.equal(base.blocks.length, 1);
assert.equal(base.blocks[0].columns.length, 7);
assert.equal(base.blocks[0].rows.length, 31);
assert.match(base.blocks[0].rows[6][3], /^Chaturdashi \(→ 2026-12-08 04:13\)$/);
const allKeys = P.PANCHANG_COLUMNS.map((c) => c.key);
const same = P.panchangDocument({ year: 2026, month: 12, place, options: { columns: allKeys, seconds: false, indian: false, lagnaTable: false } });
assert.deepEqual(same.blocks[0].rows, base.blocks[0].rows, 'all columns, no extras = the default print');

// every option on
const d = P.panchangDocument({ year: 2026, month: 12, place, options: { columns: ['tithi', 'nakshatra'], seconds: true, indian: true, lagnaTable: true } });
assert.deepEqual(d.blocks[0].columns, ['தேதி', 'திதி (முடிவு)', 'நட்சத்திரம் (முடிவு)', 'இந்திய நாட்காட்டி (உதயத்தில்)']);
const row = d.blocks[0].rows[6];
assert.match(row[1], /^Chaturdashi \(→ 08-12 \d\d:\d\d:\d\d\)$/, 'a limb ending on another day shows its date; seconds on');
assert.match(row[2], /^Vishakha \(→ \d\d:\d\d:\d\d\)$/, 'a limb ending the same day shows the time only');
assert.match(row[3], /^2083 · .+ · (சுக்ல|கிருஷ்ண) \d+$/, 'Vikram Samvat, month, paksha and tithi number');
// the minute-form time and the seconds-form agree to the minute
assert.equal(row[2].match(/(\d\d:\d\d):/)[1], base.blocks[0].rows[6][4].match(/(\d\d:\d\d)\)/)[1], 'seconds form = the minute form');
assert.equal(d.blocks.length, 2);
assert.equal(d.blocks[1].rows.length, 31);

// the lagna rising table: sunrise to the next sunrise, consecutive signs, each change on a sign boundary
const at = (day) => calculateTirukanitaPanchangam(createChartContext({ year: 2026, month: 12, day, hour: 12, minute: 0, ianaTimeZone: 'Asia/Kolkata', utcOffsetMinutes: 330, latitude: place.latitude, longitude: place.longitude, placeName: 'Chennai', calendarMode: 'tirukanita' })).sunriseJulianDay;
const from = at(7); const to = at(8);
const t = P.lagnaRisingTable(from, to, place);
assert.ok(t.length >= 12 && t.length <= 14, `about twelve signs a day, got ${t.length}`);
assert.equal(t[0].fromJd, from);
assert.equal(t[t.length - 1].toJd, to);
for (let i = 1; i < t.length; i += 1) {
  assert.equal(t[i].sign, (t[i - 1].sign + 1) % 12, 'signs follow each other');
  assert.equal(t[i].fromJd, t[i - 1].toJd);
  const lon = siderealAscendant(t[i].fromJd, place.latitude, place.longitude);
  const off = Math.abs(((lon % 30) + 30) % 30);
  assert.ok(off < 0.002 || off > 29.998, `ingress ${i} sits on a sign boundary (${lon})`);
}
assert.equal(t[0].sign, Math.floor(siderealAscendant(from, place.latitude, place.longitude) / 30));
const hours = t.reduce((a, r) => a + (r.toJd - r.fromJd), 0) * 24;
assert.ok(Math.abs(hours - (to - from) * 24) < 1e-9 && hours > 23.9 && hours < 24.1, 'the rows fill one sunrise-to-sunrise day');

// the settings: stored options are cleaned, the panel has the group, the print passes them on
const panel = fs.readFileSync('src/ui/SettingsPanel.tsx', 'utf8');
assert.match(panel, /PanchangOptionsGroup/);
assert.match(panel, /cleanPanchang\(merged\.panchang\)/);
assert.match(fs.readFileSync('app/print/actions.ts', 'utf8'), /options: req\.panchangOptions/);
assert.match(fs.readFileSync('app/print/PrintView.tsx', 'utf8'), /panchangOptions: toPanchangOptions\(settings\)/);

// System Options, "ascendant at 9 or 12 o'clock": the transit wheel's lagna angle comes from the setting; the default is the old fixed angle
const wheel = fs.readFileSync('app/animated-transits/AnimatedTransitsView.tsx', 'utf8');
assert.match(wheel, /lagnaAt === '9' \? 180 : lagnaAt === '12' \? 90 : -35/);
assert.match(wheel, /lon - natal\.lagnaLongitude \+ lagnaAngle/);
assert.match(wheel, /lagnaAt=\{lagnaAt\}/);
assert.match(panel, /wheelAscendant: 'pl9'/);
assert.match(panel, /merged\.wheelAscendant !== '9' && merged\.wheelAscendant !== '12'/);
// Color Coding: the transit wheel and its table take the Colors dialog's planet colours (two-letter names), the old list only as the fallback
assert.match(wheel, /usePlanetColor/);
assert.match(wheel, /colorOf\(ABBR\[id\], `var\(--pl-\$\{ABBR\[id\]\}\)`\)/, 'the theme colour (--pl-*) is the default, so the dark theme gets its lighter one');
assert.doesNotMatch(wheel.slice(wheel.indexOf('function Wheel')), /[^.]P_COLOR\[/, 'no direct P_COLOR lookups left in the wheel or the panel');
console.log('panchang options: ok');
