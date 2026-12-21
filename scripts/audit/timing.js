// How long the calculations behind the first screens take, on this machine, in Node (no network, no browser): the chart, the whole report
// and the panchang of a day. Cold = the first call (libraries and ephemeris files loading); warm = the median of the next five.
// node scripts/audit/timing.js
const { performance } = require('node:perf_hooks');
const { buildReportData } = require('../../src/report/reportData');
const { createChartContext } = require('../../src/contracts/chartContext');
const { calculateParashariChart } = require('../../src/chart/parashariChart');
const { calculateTirukanitaPanchangam } = require('../../src/panchangam/tirukanitaPanchangam');

const birth = { name: 'T', gender: 'female', year: 1990, month: 5, day: 15, hour: 7, minute: 30, ianaTimeZone: 'Asia/Kolkata', utcOffsetMinutes: 330, latitude: 11.34, longitude: 77.72, placeName: 'Erode' };
const time = (label, fn) => {
  const t0 = performance.now(); fn(); const cold = performance.now() - t0;
  const warm = [];
  for (let i = 0; i < 5; i += 1) { const a = performance.now(); fn(); warm.push(performance.now() - a); }
  warm.sort((x, y) => x - y);
  const row = { label, coldMs: Math.round(cold), warmMs: Math.round(warm[2]) };
  console.log(`${label.padEnd(34)} cold ${String(row.coldMs).padStart(5)} ms   warm ${String(row.warmMs).padStart(5)} ms`);
  return row;
};
const out = [];
out.push(time('chart (calculateParashariChart)', () => calculateParashariChart(createChartContext({ ...birth, calendarMode: 'tirukanita' }))));
out.push(time('panchang of a day', () => calculateTirukanitaPanchangam(createChartContext({ ...birth, hour: 12, minute: 0, calendarMode: 'tirukanita' }))));
out.push(time('whole report (buildReportData)', () => buildReportData(birth)));
module.exports = { out };
