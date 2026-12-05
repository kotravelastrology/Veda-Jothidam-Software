const assert = require('assert');
const { SOUNDS, ADDITAMENT, ankaOf, shayanadiSubState, SOURCES } = require('./src/chart/ankaTable');
const { resolveByTitle } = require('./src/sources/registry');
const { calculateAvasthas } = require('./src/report/avasthas');

for (const s of SOURCES) assert.ok(resolveByTitle(s.title), `${s.title} in the registry`);

// Hora Ratnam p.498 = PVR Table 37 p.166: five rows of seven sounds, a vowel first
assert.equal(SOUNDS.length, 35);
const row = (n) => SOUNDS.filter((s) => s.anka === n).map((s) => s.deva).join('');
assert.equal(row(1), 'अकछडधभव');
assert.equal(row(2), 'इखजढनमश');
assert.equal(row(3), 'उगझतपयष');
assert.equal(row(4), 'एघटथफरस');
assert.equal(row(5), 'ओचठदबलह');
assert.equal(new Set(SOUNDS.map((s) => s.key)).size, 35, 'each sound once');
assert.equal(ankaOf('sa'), 4);
assert.equal(ankaOf('ka'), 1);
assert.equal(ankaOf('gha'), 4);
assert.equal(ankaOf('ṇa'), null, 'not in the table');

// BPHS ch.45 vv.35-36 additaments
assert.deepEqual(ADDITAMENT, { Sun: 5, Moon: 2, Mars: 2, Mercury: 3, Jupiter: 5, Venus: 3, Saturn: 3, Rahu: 4, Ketu: 4 });

// Santhanam's worked example: the Sun in Netrapani (3), first syllable "Sa" (4): ((3x3)+4) mod 12 = 1; (1+5) mod 3 = 0, Vicheshta
assert.equal(shayanadiSubState(3, ankaOf('sa'), 'Sun').key, 'vicheshta');
// remainder 1 Drishti, 2 Cheshta: Moon in Sayana (1) with "a" (1): (1+1)%12 = 2; (2+2)%3 = 1
assert.equal(shayanadiSubState(1, 1, 'Moon').key, 'drishti');
// Mars in Sayana with "i" (2): (1+2) = 3; (3+2)%3 = 2
assert.equal(shayanadiSubState(1, 2, 'Mars').key, 'cheshta');
assert.equal(shayanadiSubState(13, 1, 'Sun'), null);
assert.equal(shayanadiSubState(3, null, 'Sun'), null);

// the avastha rows carry the Shayanadi index the sub-state needs
const lon = { Sun: 37.2, Moon: 40, Mars: 100, Mercury: 50, Jupiter: 200, Venus: 20, Saturn: 300, Rahu: 120, Ketu: 300 };
const a = calculateAvasthas(lon, { moonNakSerial: 4, ghatisSinceSunrise: 30.55, lagnaRasi0: 7 });
for (const r of a.rows) assert.ok(r.shayanadiIndex >= 1 && r.shayanadiIndex <= 12, r.planet);

console.log('test-anka ok');
