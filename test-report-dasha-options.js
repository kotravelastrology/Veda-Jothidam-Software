// The report's Vimshottari section follows the settings' Dasha Year and Dasha Balance Method (buildReportData's second argument).
const assert = require('node:assert/strict');
const { buildReportData } = require('./src/report/reportData');

const birth = {
  name: 'Test Native', gender: 'female', year: 1990, month: 5, day: 15, hour: 7, minute: 30,
  ianaTimeZone: 'Asia/Kolkata', utcOffsetMinutes: 330, latitude: 11.34, longitude: 77.72, placeName: 'Erode',
};
const base = buildReportData(birth);
const same = buildReportData(birth, { yearDays: 365.25, balance: 'degree' });
assert.deepEqual(same.dasha.dashas.map((d) => d.endLocal), base.dasha.dashas.map((d) => d.endLocal), 'defaults change nothing');

const y360 = buildReportData(birth, { yearDays: 360, balance: 'degree' });
assert.equal(y360.dasha.startingLord, base.dasha.startingLord);
const last = (r) => r.dasha.dashas[r.dasha.dashas.length - 1].endJulianDay;
assert.ok(last(y360) < last(base), 'a 360-day year ends the cycle earlier');
const span = (r) => last(r) - r.chart.julianDay;
assert.ok(Math.abs(span(base) - span(y360) * 365.25 / 360) < 1, '360-day periods are the 365.25 ones scaled');

const byTime = buildReportData(birth, { yearDays: 365.25, balance: 'time' });
assert.equal(byTime.dasha.startingLord, base.dasha.startingLord);
assert.notEqual(byTime.dasha.dashas[0].endLocal, base.dasha.dashas[0].endLocal, 'balance by time gives another first period');
console.log('report dasha options: ok');

// The shared option builder, and the pages that use it.
const { vimshottariOptions } = require('./src/dasha/vimshottariOptions');
const { buildVimshottariDasha } = require('./src/dasha/vimshottariDasha');
assert.deepEqual(vimshottariOptions(3, null, 'Lahiri'), { depth: 3 }, 'no settings = the engine defaults');
const o = vimshottariOptions(2, { yearDays: 360, balance: 'time' }, 'Lahiri');
assert.equal(o.yearDays, 360);
assert.equal(typeof o.moonLongitudeAt, 'function');
const t = buildVimshottariDasha(base.chart.julianDay, base.chart.grahas.Moon.longitude, 330, vimshottariOptions(2, { yearDays: 360, balance: 'degree' }, 'Lahiri'));
assert.equal(t.dashas[t.dashas.length - 1].endJulianDay, y360.dasha.dashas[y360.dasha.dashas.length - 1].endJulianDay);
const fs = require('node:fs');
for (const f of ['kp-lucky-time', 'kp-transit', 'planet-house', 'saturn-transit']) {
  assert.match(fs.readFileSync(`app/${f}/actions.ts`, 'utf8'), /vimshottariOptions\(\d, (req\.)?dashaOptions/, `${f} action uses the settings`);
}
console.log('vimshottari option builder: ok');
