// PL9 Edit > Native's current location: the year's (Varshaphala, the months of Masa Pravesha) and the Tithi Pravesha charts can be cast
// where the person lives now. The moments do not move; the clock, the Ascendant and the houses do; the natal chart never moves.
const assert = require('assert');
const V = require('./src/report/varshaphala');
const M = require('./src/report/masaPravesha');
const { tithiPravesha } = require('./src/report/tithiPravesha');
const { ITEM_BY_KEY } = require('./src/navigation/pl9Menus');

const birth = { name: 'A', year: 1990, month: 10, day: 5, hour: 4, minute: 30, latitude: 13.0827, longitude: 80.2707, utcOffsetMinutes: 330, ianaTimeZone: 'Asia/Kolkata', placeName: 'Chennai', calendarMode: 'tirukanita' };
const london = { name: 'London', latitude: 51.5072, longitude: -0.1276, timeZone: 'Europe/London', offsetAt: () => 60 }; // BST in early October

const home = V.calculateVarshaphala(birth, 34);
const away = V.calculateVarshaphala(birth, 34, { place: london });

// the same instant, read on the other clock
assert.strictEqual(away.solarReturn.utcMs, home.solarReturn.utcMs);
assert.strictEqual(home.solarReturn.utcOffsetMinutes, 330);
assert.strictEqual(home.solarReturn.place, null);
assert.strictEqual(away.solarReturn.utcOffsetMinutes, 60);
assert.strictEqual(away.solarReturn.place.name, 'London');
const clock = (v) => Date.UTC(+v.solarReturn.date.slice(0, 4), +v.solarReturn.date.slice(5, 7) - 1, +v.solarReturn.date.slice(8, 10), +v.solarReturn.time.slice(0, 2), +v.solarReturn.time.slice(3, 5));
assert.strictEqual(clock(home) - clock(away), 270 * 60000, '4 h 30 min apart on the wall clock');
// the natal chart and the Muntha (natal Lagna + years) stay; the planets are the same, the Ascendant moves
assert.deepStrictEqual(away.natal, home.natal);
assert.strictEqual(away.muntha.rasiIndex, home.muntha.rasiIndex);
assert.ok(Math.abs(away.varshaChart.grahas.Sun.longitude - home.varshaChart.grahas.Sun.longitude) < 1e-6);
assert.notStrictEqual(Math.round(away.varshaChart.lagna.longitude), Math.round(home.varshaChart.lagna.longitude));
// a place given as a fixed offset works too, and the birth place given as a place is the same chart
const same = V.calculateVarshaphala(birth, 34, { place: { latitude: birth.latitude, longitude: birth.longitude, utcOffsetMinutes: 330 } });
assert.strictEqual(same.varshaChart.lagna.longitude, home.varshaChart.lagna.longitude);
assert.strictEqual(same.solarReturn.time, home.solarReturn.time);

// Masa Pravesha follows: the same twelve instants, the months' clocks at the place, the first month the year's entry
const mHome = M.masaPravesha(birth, home);
const mAway = M.masaPravesha(birth, away, london);
mAway.months.forEach((m, k) => assert.ok(Math.abs(m.utcMs - mHome.months[k].utcMs) < 1000, `month ${k}`));
assert.strictEqual(mAway.months[0].local, `${away.solarReturn.date} ${away.solarReturn.time}`);
assert.strictEqual(mHome.months[0].local, `${home.solarReturn.date} ${home.solarReturn.time}`);

// Tithi Pravesha: the same moments; the clock (and the hora counted there) is the place's
const tHome = tithiPravesha({ ...birth, second: 0 }, 2024);
const tAway = tithiPravesha({ ...birth, second: 0 }, 2024, { latitude: london.latitude, longitude: london.longitude, utcOffsetMinutes: 60 });
assert.strictEqual(tAway.definitions.tropical[0].utcMs, tHome.definitions.tropical[0].utcMs);
assert.notStrictEqual(tAway.definitions.tropical[0].local.hour, tHome.definitions.tropical[0].local.hour);
// a summer-time change between the moments is followed: London on 2026-09-27 is UTC+1, on 2026-10-26 (after 25 October) UTC+0
const bst = (ms) => (ms < Date.UTC(2026, 9, 25, 1) ? 60 : 0);
const t26 = tithiPravesha({ ...birth, second: 0 }, 2026, { latitude: london.latitude, longitude: london.longitude, offsetAt: bst });
assert.strictEqual(t26.definitions.tropical[0].utcOffsetMinutes, 60);
assert.strictEqual(t26.definitions.sidereal[0].utcOffsetMinutes, 0);
assert.strictEqual(t26.definitions.sidereal[0].local.hour, new Date(t26.definitions.sidereal[0].utcMs).getUTCHours());

// the menu entry is no longer pending
const item = ITEM_BY_KEY['edit-native-location'];
assert.strictEqual(item.status, 'partial');
assert.ok(item.target.route, 'opens a page');

console.log('test-native-place ok');
