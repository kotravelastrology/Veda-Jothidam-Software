/**
 * கோள்களின் பாத சாரம் — the planets' nakshatra-pada ingresses for one Tamil solar month, laid out as a panchangam prints
 * them (the panchangam textbook, lesson 8-3, pp.118-119: தே, நா, வி, நக்ஷ, பா, ரா, அம்). Each row is the moment a planet
 * enters a pada: the Tamil date, the nazhika and vinadi from that day's sunrise, the nakshatra and pada, the rasi, and the
 * amsam (navamsa sign) of that pada. A planet that stands still or turns (Saturn's "வக்ர நிவர்த்தி" on Vaikasi 13, 2010 in
 * the book) gets a row at the station. A planet that enters no new pada in the month is listed with its pada and no date,
 * as the book lists Rahu and Ketu. The Moon is left out, as in the book (it moves a nakshatra a day; p.119).
 *
 * The Tamil month runs from the day whose sunset already has the Sun in the new sign (tamilCalendar.js's rule; its
 * tamilMonthDay() gives the same month and day, which test-tamil-calendar.js checks over a year at Chennai and on
 * ingress months at Singapore, Sydney and Kolkata);
 * a moment belongs to the Tamil day whose sunrise is the last one before it.
 *
 * Compared with the book's own table (Vaikasi 2010): the Sun's dates and the true node's Rahu-Ketu agree; Mars, Jupiter,
 * Venus and Saturn come 1-3 days later in the book (Saturn's station also a pada earlier, Uthiram 2 against our 3), and
 * its Mercury runs up to ~8 days ahead, faster than the planet can move just after its station, so the book's planets
 * other than the Sun were not computed as this ephemeris computes them. See test-pada-saram.js.
 *
 * Not computed: the book's Mercury row "21 16 00 கிழக்கஸ்தம்" (setting in the east); this module gives no astam.
 */
const { julianDay } = require('@swisseph/node');
const { planetLongitude, nodeLongitude, sunriseJulianDay, sunsetJulianDay } = require('../ephemeris/siderealPositions');
const { NAKSHATRA_TA, RASI_TA } = require('../sources/tamilNames');
const { TAMIL_MONTHS } = require('../report/tamilCalendar');

const PADA = 360 / 108;
const norm = (d) => ((d % 360) + 360) % 360;
const PLANETS = [
  { key: 'Sun', ta: 'சூரியன்' }, { key: 'Mars', ta: 'செவ்வாய்' }, { key: 'Mercury', ta: 'புதன்' }, { key: 'Jupiter', ta: 'குரு' },
  { key: 'Venus', ta: 'சுக்கிரன்' }, { key: 'Saturn', ta: 'சனி' }, { key: 'Rahu', ta: 'ராகு' }, { key: 'Ketu', ta: 'கேது' },
];

function longitudeOf(key, jd, ayanamsha, nodeType) {
  if (key === 'Rahu') return norm(nodeLongitude(jd, ayanamsha, nodeType));
  if (key === 'Ketu') return norm(nodeLongitude(jd, ayanamsha, nodeType) + 180);
  return norm(planetLongitude(jd, key, ayanamsha));
}
/** Signed motion over a short step, wrapped to (-180, 180]. */
const motion = (a, b) => { const d = norm(b - a); return d > 180 ? d - 360 : d; };

/** Where a longitude stands: nakshatra, pada (1-4), rasi and amsam, all in Tamil, plus the 0-107 pada index. */
function padaOf(lon) {
  const p = Math.floor(norm(lon) / PADA) % 108;
  return {
    padaIndex: p,
    nakshatraTa: NAKSHATRA_TA[Math.floor(p / 4)],
    pada: (p % 4) + 1,
    rasiTa: RASI_TA[Math.floor(norm(lon) / 30) % 12],
    amsamTa: RASI_TA[p % 12],
  };
}

const sunSignAt = (jd, ayanamsha) => Math.floor(norm(planetLongitude(jd, 'Sun', ayanamsha)) / 30) % 12;
const civilMidnightUt = (y, m, d, offMin) => julianDay(y, m, d, -offMin / 60);
function civilDate(jd, offMin) {
  const ms = (jd - 2440587.5) * 86400000 + offMin * 60000;
  const t = new Date(ms);
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

/**
 * The Tamil month that contains a civil date, as a list of days: each with its civil date and sunrise.
 * @param q { year, month, day, latitude, longitude, utcOffsetMinutes, ayanamsha? }
 */
function tamilMonthDays(q) {
  const off = q.utcOffsetMinutes || 0;
  const ayan = q.ayanamsha || 'Lahiri';
  const dayInfo = (jdMid) => {
    const sr = sunriseJulianDay(jdMid, q.latitude, q.longitude);
    const ss = sunsetJulianDay(sr, q.latitude, q.longitude);
    return { jdMid, sunrise: sr, sign: sunSignAt(ss, ayan) };
  };
  const mid0 = civilMidnightUt(q.year, q.month, q.day, off);
  const sign = dayInfo(mid0).sign;
  let first = mid0;
  while (dayInfo(first - 1).sign === sign) first -= 1;
  const days = [];
  for (let m = first; ; m += 1) {
    const d = dayInfo(m);
    if (d.sign !== sign) break;
    days.push({ tamilDay: days.length + 1, ...civilDate(m + 0.5, off), sunrise: d.sunrise });
  }
  const after = dayInfo(first + days.length);
  return { monthIndex: sign, monthTa: TAMIL_MONTHS[sign].ta, days, endSunrise: after.sunrise };
}

/** nāḻikai and vināḍi from a sunrise. */
function nazhikaVinadi(jd, sunrise) {
  const v = Math.round((jd - sunrise) * 3600);
  return { nazhika: Math.floor(v / 60), vinadi: v % 60 };
}

/** The Tamil day of a moment, and its nazhika from that day's sunrise. */
function stamp(jd, month) {
  let day = null;
  for (const d of month.days) if (d.sunrise <= jd) day = d;
  return { tamilDay: day.tamilDay, civil: `${day.year}-${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`, ...nazhikaVinadi(jd, day.sunrise) };
}

function bisect(f, lo, hi, iterations = 40) {
  const fLo = f(lo);
  for (let i = 0; i < iterations; i += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) === fLo) lo = mid; else hi = mid;
  }
  return hi;
}

/**
 * @param q { year, month, day, latitude, longitude, utcOffsetMinutes, ayanamsha?, nodeType? }
 *   (any civil date inside the wanted Tamil month)
 */
function calculatePadaSaram(q) {
  const ayan = q.ayanamsha || 'Lahiri';
  const nodeType = q.nodeType || 'true';
  const month = tamilMonthDays(q);
  const start = month.days[0].sunrise;
  const end = month.endSunrise;
  const STEP = 1 / 8; // three hours: no planet but the Moon crosses two padas in it
  const planets = PLANETS.map(({ key, ta }) => {
    const lon = (jd) => longitudeOf(key, jd, ayan, nodeType);
    const padaAt = (jd) => Math.floor(lon(jd) / PADA) % 108;
    const dirAt = (jd) => Math.sign(motion(lon(jd - 1 / 48), lon(jd + 1 / 48)));
    // the nodes run backwards nearly always; the true node's short direct wobbles are not marked or turned into stations
    const isNode = key === 'Rahu' || key === 'Ketu';
    const rows = [];
    for (let a = start; a < end; a += STEP) {
      const b = Math.min(a + STEP, end);
      if (padaAt(a) !== padaAt(b)) {
        const jd = bisect(padaAt, a, b);
        rows.push({ kind: 'pada', jd, ...stamp(jd, month), ...padaOf(lon(jd + 1e-7)), retrograde: !isNode && dirAt(jd) < 0 });
      }
      if (key !== 'Sun' && !isNode && dirAt(a) !== dirAt(b) && dirAt(b) !== 0) {
        const jd = bisect(dirAt, a, b);
        rows.push({ kind: dirAt(b) < 0 ? 'vakra' : 'vakraNivritti', jd, ...stamp(jd, month), ...padaOf(lon(jd)) });
      }
    }
    rows.sort((x, y) => x.jd - y.jd);
    return {
      key, ta,
      rows,
      atStart: { ...padaOf(lon(start)), retrograde: key !== 'Sun' && !isNode && dirAt(start) < 0 },
    };
  });
  return {
    available: true,
    monthTa: month.monthTa,
    monthIndex: month.monthIndex,
    days: month.days.map(({ tamilDay, year, month: m, day }) => ({ tamilDay, civil: `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}` })),
    method: { ayanamsha: ayan, nodeType, dayBoundary: 'sunrise' },
    planets,
  };
}

module.exports = { calculatePadaSaram, tamilMonthDays, padaOf, PLANETS };
