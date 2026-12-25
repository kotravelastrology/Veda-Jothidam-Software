/**
 * தினசரி முகூர்த்தம் — Choghaḍiyā, Gowri Panchāngam (Nalla Neram) and Hōrai
 * for a date + place. Pure over sunrise/sunset (from Kotravel's own Swiss
 * Ephemeris rise/set); no astronomy fork.
 *
 * Ported from the prior AstrologicLab `src/timing/{choghadiya,gowriPanchangam,
 * hora}.ts` (its GOV-REG-V11 F03 + Jātaka Alaṅkāram / Agathiyar Gowri +
 * classical Chaldean-hōra doctrine). Day = sunrise→sunset ÷ 8 (÷ 12 for hōra);
 * night = sunset→next sunrise ÷ 8 (÷ 12).
 */
const { julianDay } = require('@swisseph/node');
const { sunriseJulianDay, sunsetJulianDay, sunMoonLongitudes } = require('../ephemeris/siderealPositions');
const { siderealAscendant } = require('../ephemeris/swissEphemeris');
const { formatOffset, formatLatitude, formatLongitude } = require('./matchParties');
const { WEEKDAY_TA, NAKSHATRA_TA, YOGA_TA, tithiTa } = require('../sources/tamilNames');
const TP = require('../panchangam/tirukanitaPanchangam');
const { YOGINI_KP } = require('./eventMuhurtaTables');

// ── Choghaḍiyā ──────────────────────────────────────────────────────────
const CHOGHADIYA_CYCLE = ['Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
const CHOGHADIYA_TA = { Udveg: 'உத்வேக', Chal: 'சல', Labh: 'லாப', Amrit: 'அமிர்த', Kaal: 'கால', Shubh: 'சுப', Rog: 'ரோக' };
const CHOGHADIYA_LORD = { Udveg: 'Sun', Chal: 'Venus', Labh: 'Mercury', Amrit: 'Moon', Kaal: 'Saturn', Shubh: 'Jupiter', Rog: 'Mars' };
const CHOGHADIYA_QUALITY = { Amrit: 'good', Shubh: 'good', Labh: 'good', Chal: 'neutral', Udveg: 'bad', Kaal: 'bad', Rog: 'bad' };
const CHOG_DAY_START = [0, 3, 6, 2, 5, 1, 4];
const CHOG_NIGHT_START = [5, 1, 4, 0, 3, 6, 2];

// ── Gowri ───────────────────────────────────────────────────────────────
const GOWRI_TA = { uthi: 'உத்தி', amudham: 'அமுதம்', rogam: 'ரோகம்', soram: 'சோரம்', laabam: 'இலாபம்', dhanam: 'தனம்', visham: 'விஷம்', sugam: 'சுகம்' };
const GOWRI_AUSPICIOUS = { uthi: true, amudham: true, laabam: true, dhanam: true, sugam: true, rogam: false, soram: false, visham: false };
/**
 * Each weekday has its own order of the eight (it is not one cycle entered at a different point): the table
 * "கௌரி பஞ்சாங்கம்", printed p.128 of the panchangam chapter 8 (read from the scan, 2026-12-23; the chapter's printed pages
 * run 113-130 and its title page is not in the scan). Index 0 = Sunday; day = sunrise to sunset in eight parts, night = sunset to
 * next sunrise in eight. The book prints Thursday's seventh day slot as சோர (a second one); every other row holds all
 * eight names once, so it is ரோகம், and is entered so.
 */
const U = 'uthi', A = 'amudham', R = 'rogam', S = 'soram', L = 'laabam', D = 'dhanam', V = 'visham', G = 'sugam';
const GOWRI_TABLE = [
  { day: [U, A, R, L, D, G, S, V], night: [D, G, S, V, U, A, R, L] }, // ஞாயிறு
  { day: [A, V, R, L, D, G, S, U], night: [G, S, U, A, V, R, L, D] }, // திங்கள்
  { day: [R, L, D, G, S, U, V, A], night: [S, U, V, A, R, L, D, G] }, // செவ்வாய்
  { day: [L, D, G, S, V, U, A, R], night: [U, A, R, L, D, G, S, V] }, // புதன்
  { day: [D, G, S, U, A, V, R, L], night: [A, V, R, L, D, G, S, U] }, // வியாழன்
  { day: [G, S, U, V, A, R, L, D], night: [R, L, D, G, S, U, V, A] }, // வெள்ளி
  { day: [S, U, V, A, R, L, D, G], night: [L, D, G, S, U, V, A, R] }, // சனி
];

// ── Hōrai ───────────────────────────────────────────────────────────────
const CHALDEAN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];
const WEEKDAY_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

/**
 * The ayanamsha this day-level reckoning uses for the Moon, the tithi and the
 * sunrise lagna. Named rather than written inline at each call site so the
 * value reported in `context.method` cannot drift from the value actually
 * used — VJ-018 asks for the method to be visible, which is worth something
 * only if what is shown is what ran.
 */
const PANCHANGAM_AYANAMSHA = 'Lahiri';
// Hora uses, panchangam textbook p.130 (8-4-11), in the book's words. Mars and Saturn horas carry
// "சுபம் நீக்கவும்" / "சுப காரியங்களை நீக்கவும்" → 'bad'; the other five list only uses (with a few
// "ஆகாது" for Moon and Mercury) → 'good'.
const HORA_QUALITY = { Jupiter: 'good', Venus: 'good', Mercury: 'good', Moon: 'good', Sun: 'good', Saturn: 'bad', Mars: 'bad' };
const HORA_NOTE = {
  Sun: 'வேலைக்கு முயற்சி செய்ய, வேலையைப் பற்றிக் கவனிக்க, அதிகாரிகளைச் சந்திக்க, பெரியோர்கள் ஆதரவு பெற, மருந்துண்ண, சொத்து எழுதி வைக்க, அரசு உதவி பெற, பதவி ஏற்க உகந்தது.',
  Moon: 'பிரயாணம் செய்ய, பாஸ்போர்ட் வாங்க, பெண் பார்க்க, வெள்ளி, முத்து ஆபரணங்கள் அணிய, பசு, கன்று வாங்க, வியாபாரம் செய்ய, சங்கீதம் போன்ற கலைகள் பயில உகந்தது. கல்வி புகட்ட நலம். புது வீடு கட்டலாகாது.',
  Mars: 'மருந்துண்ண, அடுப்புகட்ட, பயன்படுத்த, அணைகட்ட, போர்க்கருவிகள், கூரிய ஆயுதங்கள் தயாரிக்க, போர் தொடங்க, கருத்தை மாற்றிப் பேச, பூமி சம்பந்தமான விவகாரங்களைப் பேச நலம். சூளைக்கு தீ மூட்ட நெருப்பு வேலை. இன்னும் மற்ற அழிவு வேலைகளுக்கு உகந்தது. கடன் தீர்க்க உகந்தது. மௌனம் நல்லது. சுபம் நீக்கவும்.',
  Mercury: 'கடித வேலை செய்ய, தந்தி அனுப்ப, விலை பேச, மனுப்போட, புதிய கணக்கு ஆரம்பிக்க. சோதிடம், விஞ்ஞானம் ஆராய்ச்சியில் ஈடுபட, பரீட்சை எழுத, போட்டிப் பந்தயங்களில் பங்கு கொள்ள உகந்தது. தரகு வேலைக்குச் சிறந்தது, பெண் பார்க்க, பேச ஆகாது, நிலம் வாங்கலாகாது.',
  Jupiter: 'பெரிய மனிதர்களைச் சந்திக்க, பொருளுதவி பெற, முதலீடு வைக்க, சேமிப்பு நிதியில் பணம் வைக்க, புத்தாடை உடுத்த, விதை விதைக்க, நாற்றுநட, எல்லா சுபகாரியங்களும் துவக்க உகந்தது. குரு உபதேசம் பெறச் சிறந்தது.',
  Venus: 'பெண்களை நேசிக்க, சந்திக்க, ஆபரணம் அணிய, வாகனம், பசு, கன்று வாங்க, கலை பயில, விருந்துண்ண, விவாகம் பேச, வீரிய விருத்திக்கு மருந்துண்ண, பொருள் சேர்க்க, கடன் வசூல் செய்ய, சுப காரியங்களில் ஈடுபட, அரங்கேற்றத்திற்கும் உகந்தவை.',
  Saturn: 'நிலம் உழ, எருப்போட, இரும்பு சாமான்கள் வாங்க, மின்சாரத்தில் இயங்கும் இயந்திரத் தொழில் ஆரம்பிக்க, காடு குத்தகை எடுக்க உகந்தது. சுப காரியங்களை நீக்கவும், பிரயாணம் ஆகாது.',
};

// Mukkuna vela, p.130 (8-4-12): sixteen 3¾-nāḻikai parts from sunrise, cycling தாமசம் → சாத்வீகம்
// → ராட்சசம். Monday and Thursday begin with சாத்வீகம், Tuesday and Friday with ராட்சசம், Sunday,
// Wednesday and Saturday with தாமசம் (the book's text and every column of its table). The table
// runs 0-60 nāḻikai, 8 parts by day and 8 by night for a 6.00 sunrise and sunset; here the day
// and the night are each cut in eight by their real lengths, as for the other tables (p.126).
const GUNA_CYCLE = ['thamasam', 'sathvikam', 'rajasam'];
const GUNA_TA = { thamasam: 'தாமசம்', sathvikam: 'சாத்வீகம்', rajasam: 'ராட்சசம்' };
const GUNA_DAY_START = [0, 1, 2, 0, 1, 2, 0];

// ── Panchaka (Moon in the last 5 nakshatras) ───────────────────────────
const PANCHAK_NAKS = new Set([22, 23, 24, 25, 26]); // Dhanishtha..Revati
const PANCHAK_BY_WEEKDAY = [
  { name: 'ரோக பஞ்சகம்', severity: 'bad', note: 'ஞாயிறு — நோய்/உடல்நலம்' },
  { name: 'ராஜ பஞ்சகம்', severity: 'good', note: 'திங்கள் — சொத்து/பதவி லாபம்' },
  { name: 'அக்னி பஞ்சகம்', severity: 'bad', note: 'செவ்வாய் — தீ ஆபத்து; கட்டிடம்/நெருப்பு வேலை தவிர்' },
  null, null, // Wed/Thu — general
  { name: 'சோர பஞ்சகம்', severity: 'bad', note: 'வெள்ளி — களவு/நிதி இழப்பு' },
  { name: 'மிருத்யு பஞ்சகம்', severity: 'bad', note: 'சனி — உயிராபத்து; மிகுந்த கவனம்' },
];

// ── Nakshatra Karma (7-fold, Brihat Samhita ch.98) ─────────────────────
const NAK_KARMA = [
  { key: 'sthira', ta: 'ஸ்திரம் (த்ருவம்)', naks: [3, 11, 20, 25], suit: 'நிலையான காரியங்கள் — கிரகப்பிரவேசம், கட்டிடம், மரம் நடுதல், விதைப்பு, சாந்தி' },
  { key: 'chara', ta: 'சரம் (சலம்)', naks: [6, 14, 21, 22, 23], suit: 'நகரும் காரியங்கள் — பயணம், வாகனம், இயந்திரம், இடமாறுதல்' },
  { key: 'ugra', ta: 'உக்ரம் (குரூரம்)', naks: [1, 9, 10, 19, 24], suit: 'கடும் காரியங்கள் — ஆயுதம், தண்டனை; சுப காரியம் தவிர்' },
  { key: 'mishra', ta: 'மிஸ்ரம் (சாதாரணம்)', naks: [2, 15], suit: 'கலப்பு — அக்னி காரியம், ஹோமம், சாதாரண வேலைகள்' },
  { key: 'kshipra', ta: 'க்ஷிப்ரம் (லகு)', naks: [0, 7, 12], suit: 'விரைவு காரியங்கள் — வியாபாரம், மருத்துவம், கலை, ஆபரணம், பயணம்' },
  { key: 'mridu', ta: 'மிருது (மைத்ரம்)', naks: [4, 13, 16, 26], suit: 'மென்மையான காரியங்கள் — கல்வி, இசை/கலை, ஆடை, நட்பு, திருமணம்' },
  { key: 'tikshna', ta: 'தீக்ஷ்ணம் (தாருணம்)', naks: [5, 8, 17, 18], suit: 'கூர்மையான காரியங்கள் — மந்திரம், பிரிவு, அடக்குதல்; சுப காரியம் தவிர்' },
];
const NAK_KARMA_BY_INDEX = (() => { const a = new Array(27); for (const c of NAK_KARMA) for (const n of c.naks) a[n] = c; return a; })();

// ── Rahu kalam and the other day-eighths (panchangam textbook, pāṭam 8, pp.124-127) ──
// The book tabulates each as a start in nāḻikai for a 6:00 sunrise and a 30-nāḻikai day,
// each 3¾ nāḻikai (one eighth) long, and says on p.126 to rescale by the day's real length
// (its worked example, Friday 4.6.2010, divides the day by 8). Index = eighth of the day
// (0-7) at which the window starts; Sunday first.
//   Rahu kalam p.125: 26¼ 3¾ 22½ 15 18¾ 11¼ 7½      (same as src/panchangam/kalams.js)
//   Yamagandam p.125, day: 15 11¼ 7½ 3¾ 0 22½ 18¾  (same as kalams.js); night from 6 p.m.
//   Ardha-prakaranan p.125: 11¼ 7½ 3¾ 0 22½ 18¾ 15
//   Kalan p.126: 0 22½ 18¾ 15 11¼ 7½ 3¾
//   Mrityu p.126: 7½ 3¾ 0 22½ 18¾ 15 11¼  (Sunday is printed 07¼; its clock time 9.00 a.m. and
//     its end 11¼ give 7½)
const KALA_EIGHTHS = {
  rahu: [7, 1, 6, 4, 5, 3, 2],
  yamagandam: [4, 3, 2, 1, 0, 6, 5],
  ardhaPrakaranan: [3, 2, 1, 0, 6, 5, 4],
  kalan: [0, 6, 5, 4, 3, 2, 1],
  mrityu: [2, 1, 0, 6, 5, 4, 3],
};
// Yamagandam at night, p.125 (clock times from a 6 p.m. sunset): 6.00 p.m., 3.00 a.m., 1.30, 12.00,
// 10.30 p.m., 9.00, 7.30 → eighths of the night.
const YAMAGANDAM_NIGHT_EIGHTHS = [0, 6, 5, 4, 3, 2, 1];
// Gulikan udayam, p.124: a moment, not a window, in nāḻikai from sunrise (day) and sunset (night).
// Printed clock misprints there (Wednesday day "11-36 P.M.", Saturday night "01-36 P.M.") do not
// change the nāḻikai. The book's own worked example on p.127 (Friday) puts the udayam at the end
// of the second eighth instead (9.08 for a 94-minute eighth), not at 6 nāḻikai.
const GULIKAN_UDAYAM_NAZHIKA = { day: [26, 22, 18, 14, 10, 6, 2], night: [10, 6, 2, 26, 22, 18, 14] };

/** The windows and the Gulikan moment for one weekday, from local sunrise/sunset/next-sunrise hours. */
function kalaWindows(srHr, ssHr, nsrHr, wd) {
  const day = (ssHr - srHr) / 8;
  const night = (nsrHr - ssHr) / 8;
  const win = (from, eighth, span) => ({ eighth: eighth + 1, from: fmtHr(from + eighth * span), to: fmtHr(from + (eighth + 1) * span) });
  const out = {};
  for (const [k, row] of Object.entries(KALA_EIGHTHS)) out[k] = win(srHr, row[wd], day);
  out.yamagandamNight = win(ssHr, YAMAGANDAM_NIGHT_EIGHTHS[wd], night);
  const gd = GULIKAN_UDAYAM_NAZHIKA.day[wd];
  const gn = GULIKAN_UDAYAM_NAZHIKA.night[wd];
  out.gulikanUdayam = {
    day: { nazhika: gd, at: fmtHr(srHr + (gd / 30) * (ssHr - srHr)) },
    night: { nazhika: gn, at: fmtHr(ssHr + (gn / 30) * (nsrHr - ssHr)) },
  };
  return out;
}

// ── Panchaka Rahitam (Muhurta Chintamani lagna-shuddhi remainder) ──────
const PANCHAKA_RAHITAM = {
  1: { ta: 'மிருத்யு பஞ்சகம்', ok: false, effect: 'மரண பயம், பெரும் ஆபத்து' },
  2: { ta: 'அக்னி பஞ்சகம்', ok: false, effect: 'தீ விபத்து, சேதம்' },
  4: { ta: 'ராஜ பஞ்சகம்', ok: false, effect: 'அரசு தடை, தண்டனை, நஷ்டம்' },
  6: { ta: 'சோர பஞ்சகம்', ok: false, effect: 'களவு பயம், நிதி இழப்பு' },
  8: { ta: 'ரோக பஞ்சகம்', ok: false, effect: 'நீண்டகால நோய்' },
  3: { ta: 'சுப பஞ்சகம்', ok: true, effect: 'நன்மையும் சுப பலனும்' },
  5: { ta: 'வம்சவிருத்தி பஞ்சகம்', ok: true, effect: 'குடும்ப வளர்ச்சி (திருமணத்திற்கு உத்தமம்)' },
  7: { ta: 'தேவதா பஞ்சகம்', ok: true, effect: 'தெய்வ அனுகிரகம், காரிய வெற்றி' },
  0: { ta: 'நிஷ்பஞ்சகம் (அமிர்த)', ok: true, effect: 'தோஷமற்ற மிகத் தூய்மையான முகூர்த்தம்' },
};

// ── The panchangam textbook, lesson 8, pp.116-118 (its title page is not in the scan) ──
/**
 * Netram, Jeevan and the Vivaha chakra (8-2-2, 8-2-3, pp.116-117): count the nakshatras from the Sun's to the Moon's at
 * sunrise (the Sun's own counts as 1; the book's example: Sun in Karthigai, Moon in Rohini = 2). Index = count - 1:
 * [netram, jeevan, direction], copied cell by cell from the p.117 table (counts 10 and 19 have jeevan 0 as printed).
 */
const NETRA_JEEVAN = [
  [0, 0, 'நடு'], [0, 0, 'நடு'], [0, 0.5, 'கிழக்கு'], [0, 0.5, 'கிழக்கு'], [1, 0.5, 'கிழக்கு'],
  [1, 0.5, 'தென்கிழக்கு'], [1, 0.5, 'தென்கிழக்கு'], [1, 0.5, 'தென்கிழக்கு'], [2, 0.5, 'தெற்கு'], [2, 0, 'தெற்கு'],
  [2, 1, 'தெற்கு'], [2, 1, 'தென்மேற்கு'], [2, 1, 'தென்மேற்கு'], [2, 1, 'தென்மேற்கு'], [2, 1, 'மேற்கு'],
  [2, 1, 'மேற்கு'], [2, 1, 'மேற்கு'], [2, 1, 'வடமேற்கு'], [2, 0, 'வடமேற்கு'], [2, 0.5, 'வடமேற்கு'],
  [1, 0.5, 'வடக்கு'], [1, 0.5, 'வடக்கு'], [1, 0.5, 'வடக்கு'], [1, 0.5, 'வடகிழக்கு'], [0, 0.5, 'வடகிழக்கு'],
  [0, 0.5, 'வடகிழக்கு'], [0, 0, 'நடு'],
];
/** The book names only these three pairs (p.116); any other pair is shown without a grade. */
const NETRA_JEEVAN_GRADE = { '2-1': 'உத்தமம்', '1-0.5': 'மத்திமம்', '0-0': 'அதமம்' };
/** p.117: "நடு, மேற்கு, தெற்கு, தென்கிழக்கு, வடமேற்கு என்று குறிப்பிடப்பட்டிருக்கும் நாட்களில் திருமணம் நடைபெறுவது தவிர்க்கப்பட வேண்டும்." */
const VIVAHA_AVOID = new Set(['நடு', 'மேற்கு', 'தெற்கு', 'தென்கிழக்கு', 'வடமேற்கு']);
/** Vara soolai (8-2-6, p.118), by weekday (0 = Sunday): the direction not to travel in, and the book's remedy to take before going. */
const VARA_SOOLAI = [
  { direction: 'மேற்கு', remedy: 'வெல்லம்' }, { direction: 'கிழக்கு', remedy: 'தயிர்' }, { direction: 'வடக்கு', remedy: 'பால்' },
  { direction: 'வடக்கு', remedy: 'பால்' }, { direction: 'தெற்கு', remedy: 'எண்ணெய்' }, { direction: 'மேற்கு', remedy: 'வெல்லம்' },
  { direction: 'கிழக்கு', remedy: 'தயிர்' },
];
/**
 * Yogini (8-2-7, p.118). The book gives the rule but not the table: "யோகினி நிற்கும் திசைக்கு எதிர்திசையும், வலது திசையும்
 * பிரயாணத்திற்கு தவிர்க்க வேண்டும்", with one example: Vaikasi 21, Krishna saptami, yogini north; north's opposite is south and
 * "வடக்கிற்கு வலதுதிசை மேற்கு", so south and west are avoided. Its north → west fixes which side is "right": the yogini faces
 * the centre, so her right is 90° anticlockwise (two steps back in E, SE, S ... NE). The place for each tithi is
 * Kalaprakasika's, as Wilhelm tabulates it (Classical Muhurta pp.318-319), which agrees with the book's example
 * (YOGINI_KP: tithi 22 → N). Wilhelm's own rule there is the reverse side: unfavourable in front or on the left.
 */
const DIR8_TA = ['கிழக்கு', 'தென்கிழக்கு', 'தெற்கு', 'தென்மேற்கு', 'மேற்கு', 'வடமேற்கு', 'வடக்கு', 'வடகிழக்கு'];
const YOGINI_PLACE = (() => {
  const keys = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const out = {};
  keys.forEach((k, i) => YOGINI_KP[k].forEach((t) => { out[t] = i; }));
  [9, 19, 29].forEach((t) => { out[t] = 'sky'; });
  [10, 20, 30].forEach((t) => { out[t] = 'earth'; });
  return out;
})();
/** @param tithi 1-30 */
function yoginiOf(tithi) {
  const at = YOGINI_PLACE[tithi];
  if (typeof at !== 'number') return { tithi, placeTa: at === 'sky' ? 'ஆகாயம்' : 'பூமி', textbookAvoid: [], wilhelmAvoid: [] };
  return {
    tithi,
    placeTa: DIR8_TA[at],
    textbookAvoid: [DIR8_TA[(at + 4) % 8], DIR8_TA[(at + 6) % 8]],
    wilhelmAvoid: [DIR8_TA[at], DIR8_TA[(at + 2) % 8]],
  };
}

/**
 * Kooda naal, the unfit nakshatras (8-4-3, p.124): the twelve named in the prose under the verse ("ஆதிரை பரணி
 * கார்த்திகை ..."), as 0-based nakshatra indices: Bharani, Krittika, Thiruvathirai, Ayilyam, Magam, Pooram, Chithirai,
 * Swathi, Visakam, Kettai, Pooradam, Poorattathi.
 */
const KOODA_NAAL = new Set([1, 2, 5, 8, 9, 10, 13, 14, 15, 17, 19, 24]);

/** nāḻikai.vināḍi after `fromJd` ("02 நா 38 வி" in the book). */
const nazhikaOf = (jd, fromJd) => {
  const v = Math.round((jd - fromJd) * 60 * 60);
  const n = Math.floor(Math.abs(v) / 60);
  return `${v < 0 ? '-' : ''}${String(n).padStart(2, '0')}.${String(Math.abs(v) % 60).padStart(2, '0')}`;
};
/** Every limb of one kind that runs at some time between two sunrises. */
function limbsBetween(fn, fromJd, toJd) {
  const out = [];
  let w = TP.findLimbWindow(fn, fromJd, PANCHANGAM_AYANAMSHA);
  out.push(w);
  while (w.endJulianDay < toJd) {
    w = TP.findLimbWindow(fn, w.endJulianDay + 1e-6, PANCHANGAM_AYANAMSHA);
    out.push(w);
  }
  return out;
}
/**
 * Avamagam and Tiridina spirik (p.116): more than two of a tithi, nakshatra or yoga in one day (sunrise to sunrise) is
 * avamagam; one of them running on three days together is tiridina spirik, that is, it holds across two sunrises
 * (the book's Poorattathi: from 54.03 on Vaikasi 21, all of the 22nd, to 00.45 on the 23rd). Auspicious acts are avoided
 * on both (p.116).
 */
function limbAnomalies(sunrises, off) {
  const [srPrev, sr, srNext, srNext2] = sunrises;
  const KINDS = [
    ['tithi', 'திதி', TP.tithiIndexAt, (i) => { const t = tithiTa(i); return `${t.paksha} ${t.name}`; }],
    ['nakshatra', 'நட்சத்திரம்', TP.nakshatraIndexAt, (i) => NAKSHATRA_TA[i]],
    ['yoga', 'யோகம்', TP.yogaIndexAt, (i) => YOGA_TA[i]],
  ];
  return KINDS.map(([key, kindTa, fn, nameOf]) => {
    const limbs = limbsBetween(fn, sr, srNext).map((w) => ({
      index: w.index,
      nameTa: nameOf(w.index),
      startLocal: TP.formatLocalDateTime(w.startJulianDay, off),
      endLocal: TP.formatLocalDateTime(w.endJulianDay, off),
      startNazhika: w.startJulianDay > sr ? nazhikaOf(w.startJulianDay, sr) : null,
      endNazhika: w.endJulianDay < srNext ? nazhikaOf(w.endJulianDay, sr) : null,
      sunrisesCrossed: [srPrev, sr, srNext, srNext2].filter((s) => w.startJulianDay < s && s < w.endJulianDay).length,
    }));
    const tiridina = limbs.find((l) => l.sunrisesCrossed >= 2) || null;
    return { key, kindTa, limbs, avamagam: limbs.length > 2, tiridina: tiridina && tiridina.nameTa };
  });
}

const toLocalHr = (jd, offMin) => ((((jd - 2440587.5) * 86400000 + offMin * 60000) % 86400000) + 86400000) % 86400000 / 3600000;
/**
 * Rounds to whole minutes *first*, then splits into hours and minutes.
 *
 * Taking the hour and the minute separately loses an hour at every boundary
 * that rounds up: 11.9999 floors to hour 11 while its minute rounds to 60 and
 * then wraps to 0, printing "11:00" for what is really 12:00. On this screen
 * that showed as a 31-minute Gowri slot followed by a 150-minute one, in a
 * table whose whole point is that the eight slots are equal.
 */
const fmtHr = (h) => {
  const minutes = Math.round((((h % 24) + 24) % 24) * 60);
  const H = Math.floor(minutes / 60) % 24;
  const M = minutes % 60;
  return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`;
};

/** @param q { year, month, day, latitude, longitude, utcOffsetMinutes } */
function calculateDailyMuhurta(q) {
  const off = q.utcOffsetMinutes || 0;
  const jdMid = julianDay(q.year, q.month, q.day, -off / 60);
  const sunrise = sunriseJulianDay(jdMid, q.latitude, q.longitude);
  const sunset = sunsetJulianDay(sunrise, q.latitude, q.longitude);
  const nextSunrise = sunriseJulianDay(sunset, q.latitude, q.longitude);

  const srHr = toLocalHr(sunrise, off);
  let ssHr = toLocalHr(sunset, off);
  if (ssHr <= srHr) ssHr += 24;
  let nsrHr = toLocalHr(nextSunrise, off);
  if (nsrHr <= ssHr) nsrHr += 24;

  const wd = new Date(Date.UTC(q.year, q.month - 1, q.day)).getUTCDay(); // 0 = Sun

  // ── Moon-nakshatra / tithi / lagna at sunrise (day-level convention) ──
  const { sunLongitude, moonLongitude } = sunMoonLongitudes(sunrise, PANCHANGAM_AYANAMSHA);
  const norm = (d) => ((d % 360) + 360) % 360;
  const moonNak = Math.floor(norm(moonLongitude) / (360 / 27)) % 27;
  const elong = norm(moonLongitude - sunLongitude);
  const tithiNum = Math.floor(elong / 12) + 1; // 1-30
  const lagnaSunrise = siderealAscendant(sunrise, q.latitude, q.longitude, PANCHANGAM_AYANAMSHA);
  const lagnaNum = Math.floor(norm(lagnaSunrise) / 30) + 1; // 1-12
  const vaaraNum = wd + 1; // 1 = Sun

  const inPanchak = PANCHAK_NAKS.has(moonNak);
  const panchaka = {
    active: inPanchak,
    moonNakshatraIndex: moonNak,
    type: inPanchak ? (PANCHAK_BY_WEEKDAY[wd] || { name: 'பொது பஞ்சகம்', severity: 'neutral', note: 'புதன்/வியாழன் — பெயரிடப்பட்ட தோஷம் இல்லை' }) : null,
  };
  const nk = NAK_KARMA_BY_INDEX[moonNak];
  const nakshatraKarma = { key: nk.key, nameTa: nk.ta, suitable: nk.suit, moonNakshatraIndex: moonNak };
  const prRem = (tithiNum + vaaraNum + moonNak + 1 + lagnaNum) % 9;
  const panchakaRahitam = { remainder: prRem, ...PANCHAKA_RAHITAM[prRem] };

  const buildEqual = (fromHr, toHr, n, startIdx, cycle, mapper, period) => {
    const span = (toHr - fromHr) / n;
    return Array.from({ length: n }, (_, i) => {
      const key = cycle[(startIdx + i) % cycle.length];
      return { index: i + 1, period, from: fmtHr(fromHr + i * span), to: fmtHr(fromHr + (i + 1) * span), ...mapper(key) };
    });
  };

  const chogMap = (name) => ({ name, nameTa: CHOGHADIYA_TA[name], lord: CHOGHADIYA_LORD[name], quality: CHOGHADIYA_QUALITY[name] });
  const gowriMap = (g) => ({ gowri: g, nameTa: GOWRI_TA[g], auspicious: GOWRI_AUSPICIOUS[g] });
  const gunaMap = (g) => ({ guna: g, nameTa: GUNA_TA[g] });
  const horaMap = (lord) => ({ lord, quality: HORA_QUALITY[lord], note: HORA_NOTE[lord] });

  // Hōra starts at the weekday lord, then successive hōras in Chaldean order.
  const horaStartIdx = CHALDEAN.indexOf(WEEKDAY_LORD[wd]);

  return {
    available: true,
    sunrise: fmtHr(srHr),
    sunset: fmtHr(ssHr % 24),
    weekday: wd,
    /**
     * Which day, at which place, under which method (VJ-018).
     *
     * The offset matters more here than on a birth chart: every slot below is
     * a *clock time*, cut from sunrise and sunset at these coordinates. Read
     * the same table with the wrong offset and every row is wrong by that
     * amount while still looking entirely reasonable.
     *
     * The weekday is part of the method, not decoration — all three cycles
     * start from the weekday's lord, so a date off by one shifts the whole
     * day's sequence.
     */
    context: {
      date: `${q.year}-${String(q.month).padStart(2, '0')}-${String(q.day).padStart(2, '0')}`,
      weekdayTa: WEEKDAY_TA[wd],
      weekdayLord: WEEKDAY_LORD[wd],
      placeName: q.placeName ?? null,
      latitude: formatLatitude(q.latitude),
      longitude: formatLongitude(q.longitude),
      utcOffset: formatOffset(off),
      method: {
        ayanamsha: PANCHANGAM_AYANAMSHA,
        dayBoundary: 'sunrise',
        division: 'பகல் = உதயம்→அஸ்தமனம் ÷ 8 (ஹோரை ÷ 12); இரவு = அஸ்தமனம்→மறுநாள் உதயம் ÷ 8 (÷ 12)',
      },
    },
    panchaka,
    nakshatraKarma,
    panchakaRahitam,
    choghadiya: {
      day: buildEqual(srHr, ssHr, 8, CHOG_DAY_START[wd], CHOGHADIYA_CYCLE, chogMap, 'day'),
      night: buildEqual(ssHr, nsrHr, 8, CHOG_NIGHT_START[wd], CHOGHADIYA_CYCLE, chogMap, 'night'),
    },
    gowri: {
      day: buildEqual(srHr, ssHr, 8, 0, GOWRI_TABLE[wd].day, gowriMap, 'day'),
      night: buildEqual(ssHr, nsrHr, 8, 0, GOWRI_TABLE[wd].night, gowriMap, 'night'),
    },
    kala: kalaWindows(srHr, ssHr, nsrHr, wd),
    guna: {
      day: buildEqual(srHr, ssHr, 8, GUNA_DAY_START[wd], GUNA_CYCLE, gunaMap, 'day'),
      night: buildEqual(ssHr, nsrHr, 8, (GUNA_DAY_START[wd] + 8) % 3, GUNA_CYCLE, gunaMap, 'night'),
    },
    textbookDay: (() => {
      const sunNak = Math.floor(norm(sunLongitude) / (360 / 27)) % 27;
      const count = ((moonNak - sunNak + 27) % 27) + 1;
      const [netram, jeevan, vivahaDirection] = NETRA_JEEVAN[count - 1];
      const ahasNazhika = (ssHr - srHr) * 2.5;
      const srPrev = sunriseJulianDay(jdMid - 1, q.latitude, q.longitude);
      const srNext2 = sunriseJulianDay(nextSunrise + 0.5, q.latitude, q.longitude);
      const limbs = limbAnomalies([srPrev, sunrise, nextSunrise, srNext2], off);
      return {
        sunNakshatraTa: NAKSHATRA_TA[sunNak],
        moonNakshatraTa: NAKSHATRA_TA[moonNak],
        count, netram, jeevan,
        grade: NETRA_JEEVAN_GRADE[`${netram}-${jeevan}`] || null,
        vivahaDirection,
        vivahaAvoid: VIVAHA_AVOID.has(vivahaDirection),
        varaSoolai: VARA_SOOLAI[wd],
        ahas: (() => { const v = Math.round(ahasNazhika * 60); return `${Math.floor(v / 60)}.${String(v % 60).padStart(2, '0')}`; })(),
        limbs,
        avoidAuspicious: limbs.some((l) => l.avamagam || l.tiridina),
        koodaNaal: limbs.find((l) => l.key === 'nakshatra').limbs.filter((l) => KOODA_NAAL.has(l.index)).map((l) => ({ nameTa: l.nameTa, startNazhika: l.startNazhika, endNazhika: l.endNazhika })),
        yogini: limbs.find((l) => l.key === 'tithi').limbs.map((l) => ({ ...yoginiOf(l.index + 1), tithiTa: l.nameTa, endNazhika: l.endNazhika })),
      };
    })(),
    hora: {
      day: buildEqual(srHr, ssHr, 12, horaStartIdx, CHALDEAN, horaMap, 'day'),
      night: buildEqual(ssHr, nsrHr, 12, (horaStartIdx + 12) % 7, CHALDEAN, horaMap, 'night'),
    },
  };
}

module.exports = { calculateDailyMuhurta, NETRA_JEEVAN, VARA_SOOLAI, KOODA_NAAL, yoginiOf, kalaWindows, GUNA_DAY_START, GUNA_CYCLE, KALA_EIGHTHS, YAMAGANDAM_NIGHT_EIGHTHS, GULIKAN_UDAYAM_NAZHIKA };
