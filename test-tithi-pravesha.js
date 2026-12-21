const assert = require('assert');
const { tithiPravesha, SOURCE } = require('./src/report/tithiPravesha');
const { resolveByTitle } = require('./src/sources/registry');

assert.ok(resolveByTitle(SOURCE.title), 'the paper is in the registry');

const pad = (n) => String(n).padStart(2, '0');
const hms = (l) => `${l.year}-${pad(l.month)}-${pad(l.day)} ${pad(l.hour)}:${pad(l.minute)}:${pad(l.second)}`;
// the paper prints whole seconds; our ephemeris may differ by a second or two
const near = (l, want, label) => {
  const got = Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute, l.second);
  const [d, t] = want.split(' ');
  const [y, mo, da] = d.split('-').map(Number);
  const [h, mi, s] = t.split(':').map(Number);
  assert.ok(Math.abs(got - Date.UTC(y, mo - 1, da, h, mi, s)) <= 3000, `${label}: ${hms(l)} vs the paper's ${want}`);
};

// Example 1, PDF p.4: born 1971-09-12 8:25 IST, Guntur; angle 274°26'; 1992's return by both definitions; the new one's year lord is Jupiter
const ex1 = tithiPravesha({ year: 1971, month: 9, day: 12, hour: 8, minute: 25, utcOffsetMinutes: 330, latitude: 16 + 18 / 60, longitude: 80 + 27 / 60 }, 1992);
assert.ok(Math.abs(ex1.angle - (274 + 26 / 60)) < 1 / 60, `angle ${ex1.angle}`);
assert.equal(ex1.tithiIndex, 22, 'Krishna Ashtami');
assert.equal(ex1.definitions.sidereal.length, 1);
assert.equal(ex1.definitions.tropical.length, 1);
near(ex1.definitions.sidereal[0].local, '1992-09-20 09:47:45', 'Ex.1 old (sidereal month)');
near(ex1.definitions.tropical[0].local, '1992-08-22 00:14:02', 'Ex.1 new (tropical month)');
assert.equal(ex1.definitions.tropical[0].hora, 'Jupiter', 'Ex.1: "the ruler of the year (hora lord)" is Jupiter');
// 0:14 is before sunrise, so the day is still Friday's
assert.equal(ex1.definitions.tropical[0].day, 'Venus');

// Examples 9, 14 and 15 (PDF pp.15, 20, 21): the TP moment printed in the chart (read on the page images) and the year lord the text names
const cases = [
  ['Ex.9', { year: 1970, month: 4, day: 4, hour: 17, minute: 50, second: 40, utcOffsetMinutes: 330, latitude: 16 + 10 / 60, longitude: 81 + 8 / 60 }, 1995, '1995-03-29 10:28:55', 'Mars'],
  ['Ex.14', { year: 1973, month: 7, day: 26, hour: 21, minute: 48, second: 10, utcOffsetMinutes: 330, latitude: 16 + 18 / 60, longitude: 80 + 27 / 60 }, 1998, '1998-07-20 09:35:46', 'Mars'],
  ['Ex.15', { year: 1961, month: 8, day: 4, hour: 19, minute: 24, second: 20, utcOffsetMinutes: -600, latitude: 21 + 18 / 60, longitude: -(157 + 52 / 60) }, 1992, '1992-07-24 05:49:59', 'Sun'],
];
for (const [label, birth, year, want, lord] of cases) {
  const r = tithiPravesha(birth, year);
  assert.equal(r.definitions.tropical.length, 1, label);
  near(r.definitions.tropical[0].local, want, label);
  assert.equal(r.definitions.tropical[0].hora, lord, `${label}: year lord`);
}

// a month that repeats gives two moments and neither is chosen; in any year each definition gives one or two
for (let y = 1972; y <= 1985; y += 1) {
  const r = tithiPravesha({ year: 1971, month: 9, day: 12, hour: 8, minute: 25, utcOffsetMinutes: 330, latitude: 16.3, longitude: 80.45 }, y);
  for (const k of ['sidereal', 'tropical']) {
    assert.ok(r.definitions[k].length >= 1 && r.definitions[k].length <= 2, `${y} ${k}: ${r.definitions[k].length}`);
    assert.equal(r.repeated[k], r.definitions[k].length > 1);
  }
}

console.log('test-tithi-pravesha ok');
