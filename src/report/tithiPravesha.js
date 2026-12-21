/**
 * Tithi Pravesha, the annual soli-lunar return chart (PL9 chart base "Tithi Pravesh"), from P.V.R. Narasimha Rao, "Re-defining Tithi Pravesha
 * Chart (Annual Soli-lunar Return Chart)", June 29, 2014, version 1 (38 pages, no printed page numbers; the scan's pages are cited).
 *
 * PDF p.3, the definition: the chart is cast every year at the instant the Moon is exactly at the same angle from the Sun as at birth, in the
 * same soli-lunar month as at birth. A soli-lunar month runs from one exact Sun-Moon conjunction to the next (PDF p.2) and is named by the sign
 * the Sun occupies at the conjunction that starts it. The paper sets two readings of that sign side by side and both are given here:
 *   - 'sidereal': the month by the sidereal sign, which the paper calls the old (traditional) definition;
 *   - 'tropical': the month by the tropical sign, the paper's new definition (PDF pp.2-3, Vishnu Purana's solar year).
 * PDF p.3, judgment: the lord of the hora at the moment of the chart is the lord of the year. The hora is counted as BPHS counts it for
 * Hora bala (24 equal horas from sunrise; src/chart/shadbala.js), at the place given (the birth place unless another is passed).
 *
 * When a month's sign repeats (two conjunctions in one sign; "twice every 5 years on average", PDF pp.2-3) two instants qualify. The paper does
 * not say which to take, so both are returned and neither is chosen. The worked example of PDF p.4 (born 1971-09-12 8:25 IST, Guntur) is in
 * test-tithi-pravesha.js: 1992-09-20 9:47:45 by the old definition and 1992-08-22 0:14:02 by the new.
 */
const { julianDay, getAyanamsa } = require('@swisseph/node');
const { calculateChart } = require('../ephemeris/swissEphemeris');
const { computeVarshaMasaDinaHoraLords } = require('../chart/shadbala');

const SOURCE = {
  title: 'Re-defining Tithi Pravesha Chart (Annual Soli-lunar Return Chart)',
  author: 'P.V.R. Narasimha Rao',
  file: 'Re-defining Tithi Pravesha Chart.pdf',
  pageLocus: 'Definition and judgment, PDF p.3; soli-lunar month PDF p.2; worked example PDF p.4',
};

const MS_DAY = 86400000;
const norm = (x) => ((x % 360) + 360) % 360;
const wrap = (x) => norm(x + 180) - 180;

function positionsAt(ms) {
  const d = new Date(ms);
  const c = calculateChart({
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds() + (ms % 1000) / 1000,
    latitude: 0, longitude: 0, utcOffsetMinutes: 0,
  });
  const sun = norm(c.positions.Sun.longitude);
  return { sun, moon: norm(c.positions.Moon.longitude), ayanamsa: getAyanamsa(c.julianDay) };
}

/** The angle from the Sun to the Moon, 0-360 (the same in either zodiac). */
const elongation = (ms) => { const p = positionsAt(ms); return norm(p.moon - p.sun); };

/** Every instant in [fromMs, toMs] at which the Sun-Moon angle is `target` (it grows about 12° a day, so once in ~29.5 days). */
function instantsAtAngle(target, fromMs, toMs) {
  const out = [];
  const f = (ms) => wrap(elongation(ms) - target);
  let a = fromMs;
  let fa = f(a);
  for (let b = fromMs + MS_DAY / 2; b <= toMs + MS_DAY / 2; b += MS_DAY / 2) {
    const fb = f(b);
    if (fa < 0 && fb >= 0 && fb - fa < 90) {
      let lo = a; let hi = b;
      for (let i = 0; i < 40; i += 1) { const mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid; }
      const t = (lo + hi) / 2;
      if (t >= fromMs && t <= toMs) out.push(t);
    }
    a = b; fa = fb;
  }
  return out;
}

/** The last exact Sun-Moon conjunction at or before `ms`. */
function conjunctionBefore(ms) {
  const found = instantsAtAngle(0, ms - 31 * MS_DAY, ms);
  return found[found.length - 1];
}

/** The month of an instant: the Sun's sign at the conjunction that began it, sidereal and tropical (0 = Aries). */
function monthOf(ms) {
  const c = conjunctionBefore(ms);
  const p = positionsAt(c);
  return { conjunctionMs: c, siderealSign: Math.floor(p.sun / 30), tropicalSign: Math.floor(norm(p.sun + p.ayanamsa) / 30) };
}

/** Local calendar date (y, m, d) of a UTC instant at a given offset. */
function localParts(ms, offsetMinutes) {
  const d = new Date(ms + offsetMinutes * 60000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds() };
}

/** The hora lord (and the day lord) at an instant and place, BPHS's count: 24 equal horas from sunrise. */
function horaAt(ms, place) {
  const l = localParts(ms, place.utcOffsetMinutes);
  const jdLocalMidnight = julianDay(l.year, l.month, l.day, -place.utcOffsetMinutes / 60);
  const jd = 2440587.5 + ms / MS_DAY;
  const lords = computeVarshaMasaDinaHoraLords(jd, place.latitude, place.longitude, jdLocalMidnight);
  return { hora: lords.hora, day: lords.dina };
}

/**
 * The Tithi Pravesha of one year.
 * @param birth  { year, month, day, hour, minute, second?, utcOffsetMinutes, latitude, longitude }
 * @param year   the calendar year whose return is wanted (the return falls near the birthday in that year)
 * @param {any} [place]  where the hora is counted; the birth place if not given ({ latitude, longitude, utcOffsetMinutes | offsetAt(ms) };
 *                offsetAt gives the zone's offset at each moment, so a summer-time change between the two moments is followed)
 */
function tithiPravesha(birth, year, place = null) {
  const at = place ?? { latitude: birth.latitude, longitude: birth.longitude, utcOffsetMinutes: birth.utcOffsetMinutes };
  const birthMs = Date.UTC(birth.year, birth.month - 1, birth.day, birth.hour, birth.minute, birth.second ?? 0) - birth.utcOffsetMinutes * 60000;
  const angle = elongation(birthMs);
  const natalMonth = monthOf(birthMs);
  const anniversary = Date.UTC(year, birth.month - 1, birth.day, birth.hour, birth.minute) - birth.utcOffsetMinutes * 60000;
  const instants = instantsAtAngle(angle, anniversary - 75 * MS_DAY, anniversary + 75 * MS_DAY)
    .map((ms) => ({ ms, month: monthOf(ms) }));
  const pick = (key) => instants
    .filter((x) => x.month[key] === natalMonth[key])
    .map((x) => {
      const here = { latitude: at.latitude, longitude: at.longitude, utcOffsetMinutes: at.offsetAt ? at.offsetAt(x.ms) : at.utcOffsetMinutes };
      return { utcMs: x.ms, utcOffsetMinutes: here.utcOffsetMinutes, local: localParts(x.ms, here.utcOffsetMinutes), monthSign: x.month[key], conjunctionMs: x.month.conjunctionMs, ...horaAt(x.ms, here) };
    });
  const definitions = {
    sidereal: pick('siderealSign'),
    tropical: pick('tropicalSign'),
  };
  return {
    source: SOURCE,
    angle,
    tithiIndex: Math.floor(angle / 12),
    natalMonth: { siderealSign: natalMonth.siderealSign, tropicalSign: natalMonth.tropicalSign, conjunctionMs: natalMonth.conjunctionMs },
    definitions,
    repeated: { sidereal: definitions.sidereal.length > 1, tropical: definitions.tropical.length > 1 },
  };
}

module.exports = { tithiPravesha, SOURCE, instantsAtAngle, monthOf, elongation };
