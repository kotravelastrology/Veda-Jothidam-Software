const assert = require('node:assert/strict');
const { calculateDailyMuhurta } = require('./src/report/dailyMuhurta');

// 2026-09-10 is a Thursday (weekday 4) at Chennai.
const r = calculateDailyMuhurta({ year: 2026, month: 9, day: 10, latitude: 13.0827, longitude: 80.2707, utcOffsetMinutes: 330 });
assert.equal(r.available, true);
assert.equal(r.weekday, 4);

// ── Choghadiya: 8 day + 8 night; Thursday day starts at Shubh ──────────
assert.equal(r.choghadiya.day.length, 8);
assert.equal(r.choghadiya.night.length, 8);
assert.equal(r.choghadiya.day[0].name, 'Shubh');       // CHOG_DAY_START[4] = 5 -> cycle[5]
assert.equal(r.choghadiya.day[0].quality, 'good');
assert.equal(r.choghadiya.day[1].name, 'Rog');         // next in cycle
// each slot's [from,to] are HH:MM strings and consecutive
for (const s of r.choghadiya.day) assert.ok(/^\d\d:\d\d$/.test(s.from) && /^\d\d:\d\d$/.test(s.to));

// ── Gowri: the book's own row for Thursday (panchangam chapter 8, p.128): தனம், சுகம், சோரம், உத்தி, அமுதம், விஷம், ரோகம், இலாபம் ──
assert.equal(r.gowri.day.length, 8);
assert.deepEqual(r.gowri.day.map((s) => s.gowri), ['dhanam', 'sugam', 'soram', 'uthi', 'amudham', 'visham', 'rogam', 'laabam']);
assert.equal(r.gowri.day[0].auspicious, true);
assert.equal(r.gowri.day[2].auspicious, false);
assert.deepEqual(r.gowri.night.map((s) => s.gowri), ['amudham', 'visham', 'rogam', 'laabam', 'dhanam', 'sugam', 'soram', 'uthi']);

// every weekday's day and night rows hold each of the eight names once (the book's table, p.128, has no repeats once Thursday's misprint is read as ரோகம்)
for (let day = 6; day <= 12; day += 1) {
  const w = calculateDailyMuhurta({ year: 2026, month: 9, day, latitude: 13.0827, longitude: 80.2707, utcOffsetMinutes: 330 });
  for (const part of ['day', 'night']) assert.equal(new Set(w.gowri[part].map((s) => s.gowri)).size, 8, `weekday ${w.weekday} ${part}`);
}
// Sunday (2026-09-06): the table's first Sunday row, உத்தி, அமுதம், ரோகம், இலாபம், தனம், சுகம், சோரம், விஷம்
assert.deepEqual(calculateDailyMuhurta({ year: 2026, month: 9, day: 6, latitude: 13.0827, longitude: 80.2707, utcOffsetMinutes: 330 }).gowri.day.map((s) => s.gowri),
  ['uthi', 'amudham', 'rogam', 'laabam', 'dhanam', 'sugam', 'soram', 'visham']);

// ── Hora: 12 day + 12 night; Thursday's first hora = Jupiter ─────────
assert.equal(r.hora.day.length, 12);
assert.equal(r.hora.night.length, 12);
assert.equal(r.hora.day[0].lord, 'Jupiter');           // weekday lord Thursday
assert.equal(r.hora.day[0].quality, 'good');
// successive horas follow the Chaldean order from Jupiter: Jup, Mars, Sun, Venus...
assert.equal(r.hora.day[1].lord, 'Mars');
assert.equal(r.hora.day[2].lord, 'Sun');
assert.equal(r.hora.day[3].lord, 'Venus');
// the 24 horas cycle the 7 lords; hora 8 (index 7) wraps back to Jupiter
assert.equal(r.hora.day[7].lord, 'Jupiter');

// Different weekday -> different start lord.
const sun = calculateDailyMuhurta({ year: 2026, month: 9, day: 13, latitude: 13.08, longitude: 80.27, utcOffsetMinutes: 330 });
assert.equal(sun.weekday, 0);
assert.equal(sun.hora.day[0].lord, 'Sun');
assert.equal(sun.choghadiya.day[0].name, 'Udveg');

console.log(JSON.stringify({
  pass: true, sunrise: r.sunrise, sunset: r.sunset,
  chogFirst: r.choghadiya.day[0].name, gowriFirst: r.gowri.day[0].gowri, horaFirst: r.hora.day[0].lord,
}, null, 2));

// ── Panchaka / Nakshatra Karma / Panchaka Rahitam ────────────────────
{
  const d = calculateDailyMuhurta({ year: 2026, month: 9, day: 13, latitude: 13.08, longitude: 80.27, utcOffsetMinutes: 330 });
  assert.ok(typeof d.panchaka.active === 'boolean');
  assert.ok(d.panchaka.moonNakshatraIndex >= 0 && d.panchaka.moonNakshatraIndex < 27);
  // Panchaka active iff Moon is in one of the last 5 nakshatras (22..26).
  assert.equal(d.panchaka.active, d.panchaka.moonNakshatraIndex >= 22);
  // Nakshatra Karma: one of the 7 classes, with suitable-activities text.
  assert.ok(['sthira', 'chara', 'ugra', 'mishra', 'kshipra', 'mridu', 'tikshna'].includes(d.nakshatraKarma.key));
  assert.ok(d.nakshatraKarma.suitable.length > 0);
  // Panchaka Rahitam: remainder 0-8, classified; 1/2/4/6/8 inauspicious, 0/3/5/7 auspicious.
  assert.ok(d.panchakaRahitam.remainder >= 0 && d.panchakaRahitam.remainder <= 8);
  assert.equal(d.panchakaRahitam.ok, [0, 3, 5, 7].includes(d.panchakaRahitam.remainder));
}
console.log(JSON.stringify({ panchakaExtrasPass: true }, null, 2));

// Rahu kalam etc. from the panchangam textbook pp.124-127
{
  const { kalaWindows, KALA_EIGHTHS, YAMAGANDAM_NIGHT_EIGHTHS } = require('./src/report/dailyMuhurta');
  const K = require('./src/panchangam/kalams');
  // Rahu kalam and day Yamagandam agree with the existing kalams.js tables (Karanam Ramakumar)
  assert.deepEqual(KALA_EIGHTHS.rahu.map((e) => e / 8), K.RAHU_KALAM_MULTIPLIERS);
  assert.deepEqual(KALA_EIGHTHS.yamagandam.map((e) => e / 8), K.YAMAGANDAM_MULTIPLIERS);
  // every row is a different eighth each weekday (the book's weekday orders, pp.125-126)
  for (const row of [...Object.values(KALA_EIGHTHS), YAMAGANDAM_NIGHT_EIGHTHS]) assert.equal(new Set(row).size, 7);
  // the book's nominal day (6:00 sunrise, 6:00 sunset): its clock-time columns
  const sun = kalaWindows(6, 18, 30, 0);
  assert.deepEqual([sun.rahu.from, sun.rahu.to], ['16:30', '18:00']);
  assert.deepEqual([sun.yamagandam.from, sun.yamagandam.to], ['12:00', '13:30']);
  assert.deepEqual([sun.ardhaPrakaranan.from, sun.kalan.from, sun.mrityu.from], ['10:30', '06:00', '09:00']);
  assert.equal(sun.gulikanUdayam.day.at, '16:24');   // 26 nazhika, p.124 "04-24 P.M."
  assert.equal(sun.gulikanUdayam.night.at, '22:00'); // 10 nazhika, "10-00 P.M."
  const mon = kalaWindows(6, 18, 30, 1);
  assert.deepEqual([mon.yamagandamNight.from, mon.yamagandamNight.to], ['03:00', '04:30']); // p.125
  // the worked example p.126-127: Friday 4.6.2010, sunrise 6.00, sunset 6.30 p.m. → eighth = 94 min (93¾)
  const fri = kalaWindows(6, 18.5, 30, 5);
  assert.deepEqual([fri.rahu.from, fri.rahu.to], ['10:41', '12:15']);   // book 10.42-12.16 (it rounds the eighth to 94 min)
  assert.deepEqual([fri.kalan.from, fri.kalan.to], ['09:08', '10:41']); // book 9.08-10.42
  assert.deepEqual([fri.ardhaPrakaranan.from, fri.ardhaPrakaranan.to], ['13:49', '15:23']); // book 1.50-3.24
  // a real day carries the block
  assert.ok(/^\d\d:\d\d$/.test(r.kala.rahu.from) && /^\d\d:\d\d$/.test(r.kala.gulikanUdayam.night.at));
}

// Mukkuna vela, p.130: the book's 16-row table, columns Sunday..Saturday (T தாமசம், S சாத்வீகம், R ராட்சசம்)
{
  const book = {
    0: 'TSRTSRTSRTSRTSRT', 1: 'SRTSRTSRTSRTSRTS', 2: 'RTSRTSRTSRTSRTSR', 3: 'TSRTSRTSRTSRTSRT',
    4: 'SRTSRTSRTSRTSRTS', 5: 'RTSRTSRTSRTSRTSR', 6: 'TSRTSRTSRTSRTSRT',
  };
  const code = { thamasam: 'T', sathvikam: 'S', rajasam: 'R' };
  for (let d = 6; d <= 12; d++) {
    const x = calculateDailyMuhurta({ year: 2026, month: 9, day: d, latitude: 13.0827, longitude: 80.2707, utcOffsetMinutes: 330 });
    const got = [...x.guna.day, ...x.guna.night].map((s) => code[s.guna]).join('');
    assert.equal(got, book[x.weekday], `guna weekday ${x.weekday}`);
  }
  assert.ok(r.hora.day.every((h) => typeof h.note === 'string' && h.note.length > 0));
}

// Lesson 8-2, pp.116-118: the book's own example days (its panchangam is for Salem; Vikruti year, 2010)
{
  const { NETRA_JEEVAN, VARA_SOOLAI } = require('./src/report/dailyMuhurta');
  const salem = (y, m, d) => calculateDailyMuhurta({ year: y, month: m, day: d, latitude: 11.65, longitude: 78.16, utcOffsetMinutes: 330 }).textbookDay;
  // the p.117 table: 27 rows, directions in threes from count 3, both ends நடு
  assert.equal(NETRA_JEEVAN.length, 27);
  // every row, as printed: netram and jeevan (H = ½), then the direction
  const P117 = '00நடு 00நடு 0Hகி 0Hகி 1Hகி 1Hதெகி 1Hதெகி 1Hதெகி 2Hதெ 20தெ 21தெ 21தெமே 21தெமே 21தெமே 21மே 21மே 21மே 21வமே 20வமே 2Hவமே 1Hவ 1Hவ 1Hவ 1Hவகி 0Hவகி 0Hவகி 00நடு'.split(' ');
  const ABBR = { நடு: 'நடு', கி: 'கிழக்கு', தெகி: 'தென்கிழக்கு', தெ: 'தெற்கு', தெமே: 'தென்மேற்கு', மே: 'மேற்கு', வமே: 'வடமேற்கு', வ: 'வடக்கு', வகி: 'வடகிழக்கு' };
  P117.forEach((c, i) => assert.deepEqual(NETRA_JEEVAN[i], [Number(c[0]), c[1] === 'H' ? 0.5 : Number(c[1]), ABBR[c.slice(2)]], `p.117 row ${i + 1}`));
  assert.deepEqual(NETRA_JEEVAN[9], [2, 0, 'தெற்கு']);
  assert.deepEqual(NETRA_JEEVAN[18], [2, 0, 'வடமேற்கு']);
  assert.deepEqual([NETRA_JEEVAN[0][2], NETRA_JEEVAN[1][2], NETRA_JEEVAN[26][2]], ['நடு', 'நடு', 'நடு']);
  // p.118 table: east Mon, Sat · west Sun, Fri · north Tue, Wed · south Thu
  assert.deepEqual(VARA_SOOLAI.map((v) => v.direction), ['மேற்கு', 'கிழக்கு', 'வடக்கு', 'வடக்கு', 'தெற்கு', 'மேற்கு', 'கிழக்கு']);
  // p.117 example, Vaikasi 1 (15-5-2010): Sun in Karthigai, Moon in Rohini = 2 -> netram 0, jeevan 0, நடு
  const v1 = salem(2010, 5, 15);
  assert.equal(v1.count, 2);
  assert.deepEqual([v1.netram, v1.jeevan, v1.vivahaDirection, v1.vivahaAvoid], [0, 0, 'நடு', true]);
  // p.116 avamagam: 14-6-2010 Thiruvathirai to 02.38, Punarpoosam to 58.03, then Poosam — three nakshatras in one day
  const av = salem(2010, 6, 14).limbs.find((l) => l.key === 'nakshatra');
  assert.equal(av.avamagam, true);
  assert.deepEqual(av.limbs.map((l) => l.nameTa), ['திருவாதிரை', 'புனர்பூசம்', 'பூசம்']);
  // p.116 tiridina spirik: Poorattathi from 54.03 on Vaikasi 21 (4-6-2010), all of the 22nd, to 00.45 on the 23rd
  for (const d of [4, 5, 6]) assert.equal(salem(2010, 6, d).limbs.find((l) => l.key === 'nakshatra').tiridina, 'பூரட்டாதி', `tiridina ${d}`);
  assert.equal(salem(2010, 6, 7).limbs.find((l) => l.key === 'nakshatra').tiridina, null);
  // p.118: Vaikasi 21 is a Friday, its soolai west
  assert.equal(salem(2010, 6, 4).varaSoolai.direction, 'மேற்கு');
  // p.118 yogini: Vaikasi 21, Krishna saptami -> north; avoid south (opposite) and west (north's right)
  const yg = salem(2010, 6, 4).yogini[0];
  assert.deepEqual([yg.tithiTa, yg.placeTa, yg.textbookAvoid], ['தேய்பிறை சப்தமி', 'வடக்கு', ['தெற்கு', 'மேற்கு']]);
  // Wilhelm pp.318-319, Kalaprakasika column, every row: place, then his unfavourable pair (the place and the next clockwise)
  const { yoginiOf } = require('./src/report/dailyMuhurta');
  const W = [[[1, 11, 21], 'E'], [[3, 13, 23], 'SE'], [[5, 15, 25], 'S'], [[4, 14, 24], 'SW'], [[6, 16, 26], 'W'], [[7, 17, 27], 'NW'], [[2, 12, 22], 'N'], [[8, 18, 28], 'NE']];
  const D8 = { E: 'கிழக்கு', SE: 'தென்கிழக்கு', S: 'தெற்கு', SW: 'தென்மேற்கு', W: 'மேற்கு', NW: 'வடமேற்கு', N: 'வடக்கு', NE: 'வடகிழக்கு' };
  const NEXT = { E: 'S', SE: 'SW', S: 'W', SW: 'NW', W: 'N', NW: 'NE', N: 'E', NE: 'SE' };
  for (const [tithis, k] of W) for (const t of tithis) {
    assert.equal(yoginiOf(t).placeTa, D8[k], `yogini ${t}`);
    assert.deepEqual(yoginiOf(t).wilhelmAvoid, [D8[k], D8[NEXT[k]]], `wilhelm avoid ${t}`);
  }
  for (const t of [9, 19, 29]) assert.equal(yoginiOf(t).placeTa, 'ஆகாயம்');
  for (const t of [10, 20, 30]) assert.equal(yoginiOf(t).placeTa, 'பூமி');
  // p.124 kooda naal: the twelve of the prose, by name
  const { KOODA_NAAL } = require('./src/report/dailyMuhurta');
  const { NAKSHATRA_TA } = require('./src/sources/tamilNames');
  assert.deepEqual([...KOODA_NAAL].sort((a, b) => a - b).map((i) => NAKSHATRA_TA[i]),
    ['பரணி', 'கார்த்திகை', 'திருவாதிரை', 'ஆயில்யம்', 'மகம்', 'பூரம்', 'சித்திரை', 'சுவாதி', 'விசாகம்', 'கேட்டை', 'பூராடம்', 'பூரட்டாதி']);
  assert.deepEqual(salem(2010, 6, 4).koodaNaal.map((k) => k.nameTa), ['பூரட்டாதி']); // Sathayam, then Poorattathi from 53.46
  assert.equal(salem(2010, 6, 4).koodaNaal[0].startNazhika, '53.46'); // the book prints 54.03: our times run ~17 vinadi early
  assert.deepEqual(salem(2010, 6, 14).koodaNaal.map((k) => k.nameTa), ['திருவாதிரை']);
  assert.deepEqual(salem(2010, 6, 7).koodaNaal, []); // Uthirattathi / Revathi
}
console.log('daily muhurta: textbook day notes ok');
