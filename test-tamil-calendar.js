const assert = require('node:assert/strict');
const {
  buildTamilCalendar, resolveAllFestivals, tamilDate, panchangaAtJd, FESTIVAL_RULES, SAMVATSARA,
} = require('./src/report/tamilCalendar');
const { julianDay } = require('@swisseph/node');

// Chennai
const LAT = 13.0827;
const LON = 80.2707;

// ── 60-year Samvatsara cycle ─────────────────────────────────────────
assert.equal(SAMVATSARA.length, 60);
assert.equal(SAMVATSARA[0], 'Prabhava');
assert.equal(SAMVATSARA[59], 'Akshaya');
// indexed from Prabhava = Tamil year beginning Chittirai 1987
assert.equal(SAMVATSARA[((2025 - 1987) % 60)], 'Vishvavasu');   // 2025-26 Tamil year
assert.equal(SAMVATSARA[((2026 - 1987) % 60)], 'Parabhava');    // 2026-27

// ── panchangaAtJd sanity: tithi 0-29, nakshatra 0-26, signs 0-11 ─────
const p = panchangaAtJd(julianDay(2026, 9, 10, 6), 'Lahiri');
assert.ok(p.tithiIndex >= 0 && p.tithiIndex < 30);
assert.ok(p.nakshatraIndex >= 0 && p.nakshatraIndex < 27);
assert.ok(p.sunSign >= 0 && p.sunSign < 12);

// ── today's Tamil date ──────────────────────────────────────────────
const td = tamilDate(Date.UTC(2026, 8, 10, 6, 0), LAT, LON, 'Lahiri');
assert.equal(td.gregorian, '2026-09-10');
assert.equal(td.month.en, 'Aavani');                 // Sun in Simha in mid-Sep
assert.equal(td.samvatsara.name, 'Parabhava');
assert.equal(td.ayana.en, 'Dakṣiṇāyana');            // Simha → southern course
assert.equal(td.vaara.name, 'வியாழன்');              // 2026-09-10 is a Thursday
assert.ok(td.tithi.name && td.nakshatra.name);

// ── festival resolution for 2026 (dṛk vs Drik Panchang) ─────────────
const fests = resolveAllFestivals(2026, LAT, LON, 'Lahiri');
const byKey = Object.fromEntries(fests.map((f) => [f.rule.key, f.dateStr]));
assert.equal(byKey['thai-pongal'], '2026-01-14');       // Makara sankrānti 2026
assert.equal(byKey['puthandu'], '2026-04-14');          // Meṣa sankrānti 2026
assert.equal(byKey['maha-shivaratri'], '2026-02-15');
assert.equal(byKey['deepavali'], '2026-11-08');
assert.equal(byKey['vinayagar-chaturthi'], '2026-09-14');
assert.equal(byKey['vijayadasami'], '2026-10-20');
assert.equal(byKey['vaikunta-ekadashi'], '2026-12-20');
assert.equal(byKey['aadi-pooram'], '2026-08-14');       // matches AstrologicLab's own note

// every resolved festival: a real ISO date in 2026, sorted, and rules carry a label
let prev = '';
for (const f of fests) {
  assert.match(f.dateStr, /^2026-\d{2}-\d{2}$/);
  assert.ok(f.dateStr >= prev, 'festivals sorted by date');
  prev = f.dateStr;
  assert.ok(f.rule.ta && f.rule.en && f.rule.note);
  // non-reference rules must cite a source
  if (!f.rule.reference) assert.ok(f.rule.source, `${f.rule.key} cites a source`);
}
assert.ok(fests.length >= 18, `resolved ${fests.length} festivals`);

// ── orchestrator ───────────────────────────────────────────────────
const cal = buildTamilCalendar({ year: 2026, latitude: LAT, longitude: LON, todayMs: Date.UTC(2026, 8, 10, 6, 0) });
assert.equal(cal.available, true);
assert.equal(cal.year, 2026);
assert.equal(cal.today.month.en, 'Aavani');
assert.equal(cal.festivals.length, fests.length);
assert.ok(cal.festivals[0].weekday && cal.festivals[0].date);
assert.ok(cal.festivals.some((f) => f.reference));       // aadi-pooram / sri-jayanti flagged

console.log(JSON.stringify({
  pass: true,
  samvatsara: cal.today.samvatsara.name,
  todayMonth: cal.today.month.en,
  todayTithi: cal.today.tithi.name,
  festivals: cal.festivals.length,
  pongal: byKey['thai-pongal'],
  deepavali: byKey['deepavali'],
}, null, 2));

// The sixty years' Tamil names (பஞ்சாங்கமும், வான சாஸ்திரமும், அனுபந்தம் 1, p.7): every year has one, in the order of SAMVATSARA
{
  const assert2 = require('node:assert/strict');
  const C = require('./src/report/tamilCalendar');
  assert2.equal(C.SAMVATSARA.length, 60);
  const ta = C.SAMVATSARA.map((n) => C.tamilDate(Date.UTC(1987 + C.SAMVATSARA.indexOf(n), 6, 1), 13.08, 80.28, 'Lahiri').samvatsara.ta);
  assert2.ok(ta.every((t) => /[஀-௿]/.test(t)), 'all sixty names are in Tamil');
  assert2.equal(new Set(ta).size, 60, 'sixty different names');
  assert2.equal(ta[0], 'பிரபவ');
  assert2.equal(ta[59], 'அக்ஷய');
  assert2.equal(C.tamilDate(Date.UTC(1990, 9, 5), 13.08, 80.28, 'Lahiri').samvatsara.ta, 'பிரமோதூத', '1990-91 is Pramoduta, as the PL9 sample prints it');
  assert2.equal(C.tamilDate(Date.UTC(2026, 10, 1), 13.08, 80.28, 'Lahiri').samvatsara.ta, 'பராபவ');
  console.log('test-tamil-calendar: sixty Tamil year names ok');
}

// The month turns by the Sun's sign at sunset (this file's rule): a sankranti before sunset starts the new month that day.
{
  const assert2 = require('node:assert/strict');
  const C = require('./src/report/tamilCalendar');
  const P = require('./src/panchangam/padaSaram');
  const at = (y, m, d) => { const t = C.tamilDate(Date.UTC(y, m - 1, d), 13.08, 80.28, 'Lahiri'); return `${t.month.ta} ${t.monthDay}`; };
  // Vrishabha sankranti 2024-05-14 17:53 IST, before Chennai's sunset: Vaikasi 1 that day (by the sunrise sign it was Chittirai)
  assert2.equal(at(2024, 5, 13), 'சித்திரை 30');
  assert2.equal(at(2024, 5, 14), 'வைகாசி 1');
  // Mithuna sankranti 2026-06-15 12:53 IST: Aani 1 that day
  assert2.equal(at(2026, 6, 14), 'வைகாசி 31');
  assert2.equal(at(2026, 6, 15), 'ஆனி 1');
  // the panchangam textbook, lesson 8, pp.116-117: Vaikasi 1 of Vikruti is 15-5-2010, Vaikasi 21 is 4-6-2010
  assert2.equal(at(2010, 5, 15), 'வைகாசி 1');
  assert2.equal(at(2010, 6, 4), 'வைகாசி 21');
  // the horoscope book's Tamil date counts the same way
  const page1 = require('./src/report/horoscopeBook/page1');
  assert2.equal(page1.tamilDayOfMonth([2024, 5, 14], 1, 13.08, 80.28, 'Lahiri'), 1);
  assert2.throws(() => page1.tamilDayOfMonth([2024, 5, 14], 0, 13.08, 80.28, 'Lahiri'));
  // and the pada saram page's month days agree with tamilDate across a year
  let n = 0;
  for (let m = 1; m <= 12; m += 1) {
    const r = P.calculatePadaSaram({ year: 2024, month: m, day: 15, latitude: 13.08, longitude: 80.28, utcOffsetMinutes: 330 });
    for (const d of r.days) {
      const [y, mm, dd] = d.civil.split('-').map(Number);
      const t = C.tamilDate(Date.UTC(y, mm - 1, dd), 13.08, 80.28, 'Lahiri');
      assert2.deepEqual([t.month.index, t.monthDay], [r.monthIndex, d.tamilDay], d.civil);
      n += 1;
    }
  }
  assert2.ok(n >= 360);
  // far east of India the local sunrise comes before 00:00 UT; the day's frame must still be the local day's. Sydney: Makara
  // sankranti 2024-01-14 ~21:12 UT is after that day's local sunset, so the 14th is still Margazhi and Thai 1 is the 15th
  const syd = (d) => { const t = C.tamilDate(Date.UTC(2024, 0, d), -33.87, 151.21, 'Lahiri'); return `${t.month.ta} ${t.monthDay}`; };
  assert2.equal(syd(14), 'மார்கழி 29');
  assert2.equal(syd(15), 'தை 1');
  for (const [la, lo, off] of [[1.35, 103.82, 480], [-33.87, 151.21, 600], [22.57, 88.36, 330]]) {
    for (const m of [1, 4, 5, 6]) {
      const r = P.calculatePadaSaram({ year: 2024, month: m, day: 15, latitude: la, longitude: lo, utcOffsetMinutes: off });
      for (const d of r.days) {
        const [y, mm, dd] = d.civil.split('-').map(Number);
        const t = C.tamilDate(Date.UTC(y, mm - 1, dd), la, lo, 'Lahiri');
        assert2.deepEqual([t.month.index, t.monthDay], [r.monthIndex, d.tamilDay], `${la},${lo} ${d.civil}`);
      }
    }
  }
  console.log('test-tamil-calendar: month turns at sunset ok');
}
