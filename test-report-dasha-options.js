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
