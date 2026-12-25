// Pada saram (the panchangam textbook, lesson 8-3, pp.118-119): the book's own table is Vaikasi of Vikruti (15-5-2010 to
// 14-6-2010). Our ephemeris agrees with its Sun dates (7 of 8; its last, 29, reads as a misprint for 28 by its own
// spacing; times drift up to 4-21 nazhika) and with its Rahu-Ketu on the true node. Mars, Jupiter, Venus and Saturn come
// 1-3 days later in the book, Mercury up to ~8 days earlier, so for those only the order of padas is checked, as far as
// both run (the book's last four Mercury rows fall in our next month).
const assert = require('node:assert/strict');
const { calculatePadaSaram, padaOf } = require('./src/panchangam/padaSaram');

const r = calculatePadaSaram({ year: 2010, month: 6, day: 4, latitude: 11.65, longitude: 78.16, utcOffsetMinutes: 330, nodeType: 'true' });
assert.equal(r.monthTa, 'வைகாசி');
assert.equal(r.days[0].civil, '2010-05-15'); // p.117: Vaikasi 1 is 15-5-2010
assert.equal(r.days[20].civil, '2010-06-04'); // p.116: Vaikasi 21
assert.equal(r.days.length, 31); // the book's Mercury row 31

const P = Object.fromEntries(r.planets.map((p) => [p.key, p]));
const seq = (rows) => rows.filter((x) => x.kind === 'pada').map((x) => `${x.nakshatraTa} ${x.pada} ${x.rasiTa} ${x.amsamTa}`);
const book = (s) => s.split(' / ');

// சூரிய சாரம் (p.118): dates 4, 7, 11, 14, 18, 21, 25 as printed (the book's last row, 29, is ours 28)
assert.deepEqual(P.Sun.rows.map((x) => x.tamilDay).slice(0, 7), [4, 7, 11, 14, 18, 21, 25]);
assert.deepEqual(seq(P.Sun.rows), book('கார்த்திகை 3 ரிஷபம் கும்பம் / கார்த்திகை 4 ரிஷபம் மீனம் / ரோகிணி 1 ரிஷபம் மேஷம் / ரோகிணி 2 ரிஷபம் ரிஷபம் / ரோகிணி 3 ரிஷபம் மிதுனம் / ரோகிணி 4 ரிஷபம் கடகம் / மிருகசீரிடம் 1 ரிஷபம் சிம்மம் / மிருகசீரிடம் 2 ரிஷபம் கன்னி'));
// p.119 worked example: at 10 nazhika on the 21st the Sun is in Rohini 3 (it enters Rohini 4 at 48-16 that day)
const sun21 = P.Sun.rows.find((x) => x.tamilDay === 21);
assert.equal(`${sun21.nakshatraTa} ${sun21.pada}`, 'ரோகிணி 4');
assert.ok(sun21.nazhika > 10);

// ராகு-கேது சாரம் (p.119): no date; the whole month in Pooradam 2 / Thiruvathirai 4 (true node)
assert.equal(P.Rahu.rows.length, 0);
assert.equal(P.Ketu.rows.length, 0);
assert.deepEqual([P.Rahu.atStart.nakshatraTa, P.Rahu.atStart.pada, P.Rahu.atStart.rasiTa, P.Rahu.atStart.amsamTa], ['பூராடம்', 2, 'தனுசு', 'கன்னி']);
assert.deepEqual([P.Ketu.atStart.nakshatraTa, P.Ketu.atStart.pada, P.Ketu.atStart.rasiTa, P.Ketu.atStart.amsamTa], ['திருவாதிரை', 4, 'மிதுனம்', 'மீனம்']);

// the other tables: the book's rows come in the same order as ours, as far as both lists run
const prefix = (ours, theirs) => { const n = Math.min(ours.length, theirs.length); assert.deepEqual(ours.slice(0, n), theirs.slice(0, n)); assert.ok(n >= 2); };
prefix(seq(P.Mars.rows), book('ஆயில்யம் 4 கடகம் மீனம் / மகம் 1 சிம்மம் மேஷம் / மகம் 2 சிம்மம் ரிஷபம் / மகம் 3 சிம்மம் மிதுனம்'));
prefix(seq(P.Mercury.rows), book('அசுவினி 4 மேஷம் கடகம் / பரணி 1 மேஷம் சிம்மம் / பரணி 2 மேஷம் கன்னி / பரணி 3 மேஷம் துலாம் / பரணி 4 மேஷம் விருச்சிகம் / கார்த்திகை 1 மேஷம் தனுசு / கார்த்திகை 2 ரிஷபம் மகரம் / கார்த்திகை 3 ரிஷபம் கும்பம் / கார்த்திகை 4 ரிஷபம் மீனம் / ரோகிணி 1 ரிஷபம் மேஷம் / ரோகிணி 2 ரிஷபம் ரிஷபம் / ரோகிணி 3 ரிஷபம் மிதுனம் / ரோகிணி 4 ரிஷபம் கடகம் / மிருகசீரிடம் 1 ரிஷபம் சிம்மம் / மிருகசீரிடம் 2 ரிஷபம் கன்னி'));
prefix(seq(P.Jupiter.rows), book('உத்திரட்டாதி 1 மீனம் சிம்மம் / உத்திரட்டாதி 2 மீனம் கன்னி'));
prefix(seq(P.Venus.rows), book('மிருகசீரிடம் 3 மிதுனம் துலாம் / மிருகசீரிடம் 4 மிதுனம் விருச்சிகம் / திருவாதிரை 1 மிதுனம் தனுசு / திருவாதிரை 2 மிதுனம் மகரம் / திருவாதிரை 3 மிதுனம் கும்பம் / திருவாதிரை 4 மிதுனம் மீனம் / புனர்பூசம் 1 மிதுனம் மேஷம் / புனர்பூசம் 2 மிதுனம் ரிஷபம் / புனர்பூசம் 3 மிதுனம் மிதுனம் / புனர்பூசம் 4 கடகம் கடகம் / பூசம் 1 கடகம் சிம்மம்'));
// சனி சாரம்: one row, Saturn turning direct (வக்ர நிவர்த்தி) in Uthiram during Vaikasi. The book: the 13th at 51-00,
// Uthiram 2; ours: the 16th (2010-05-30), Uthiram 3 — a different date and pada, kept visible here
assert.deepEqual(P.Saturn.rows.map((x) => [x.kind, x.tamilDay, x.nakshatraTa, x.pada]), [['vakraNivritti', 16, 'உத்திரம்', 3]]);

// amsam: the navamsa sign of the pada (Karthigai 3 -> Kumbam, p.118)
assert.equal(padaOf(35).amsamTa, 'கும்பம்');
assert.equal(padaOf(0).amsamTa, 'மேஷம்');
assert.equal(padaOf(359.9).amsamTa, 'மீனம்');
// mean node differs: it moves Rahu into Pooradam 2 inside the month
const mean = calculatePadaSaram({ year: 2010, month: 6, day: 4, latitude: 11.65, longitude: 78.16, utcOffsetMinutes: 330, nodeType: 'mean' });
assert.equal(mean.planets.find((p) => p.key === 'Rahu').rows.length, 1);
console.log('pada saram: ok');
