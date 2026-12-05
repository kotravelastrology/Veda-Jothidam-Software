/**
 * Varshaphala (வருஷபலன்) — Tajika annual / solar-return chart.
 *
 * Casts a full Parashari chart for the instant the transiting Sun returns to
 * its natal SIDEREAL longitude in a given year, at the birthplace. Adds:
 *   - Muntha (progressed Lagna: natal Lagna rasi + 1 rasi per elapsed year)
 *   - Muntha lord (rasi lord of the Muntha sign)
 *   - Varshesha / year lord — the 5 classical Panchadhikari candidates
 *     (BPHS / Tajaka Neelakanteeyam ch.4): (1) Varsha-Lagna lord,
 *     (2) natal Lagna lord, (3) Muntha lord, (4) day-birth → Sun's-varsha-
 *     rasi lord / night-birth → Moon's-varsha-rasi lord, (5) lord of the
 *     Varsha Moon's rasi — the candidate that fills the most roles wins,
 *     Varsha-Lagna lord breaking ties.  (Full Pancha-Vargeeya-Bala +
 *     Tajika-aspect selection is not implemented; this is the common
 *     "most-roles" simplification.)
 *   - Patyayini / Mudda dasha — the varsha chart's own annual dasha, from
 *     Tajaka Neelakanteeyam ch.5: 8 candidates (Varsha Lagna + Sun..Saturn),
 *     ordered by degree-within-own-rasi (Rekhamsam); Pathiyamsam = gap to
 *     the previous candidate's Rekhamsam; days = Pathiyamsam × 365.25 / Σ.
 *
 * Positions come from the same `@swisseph/node` pipeline as the natal chart.
 */
const { calculateChart } = require('../ephemeris/swissEphemeris');
const { calculateParashariChart, rasiFromLongitude } = require('../chart/parashariChart');
const { calculateSahams } = require('./sahams');
const { calculateTajikaYogas, calculateExtendedTajikaYogas } = require('./tajikaYogas');
const { panchaVargeeyaBala, tajikaAspectOnPoint } = require('./panchaVargeeyaBala');
const { panchaVargeeyaBook } = require('./panchaVargeeyaBook');
const { EXALTATION, MOOLATRIKONA, OWN_SIGNS } = require('../chart/shadbala');
const { calculateCharaDasha } = require('./jaimini');
const { selectVarsheshaBook } = require('./varsheshaBook');

// ── Tripataki Chakra (vijayalur.com "Tri Pataki Chakra") ──────────────────
// D = completed years + 1. Moon: D mod 9 (0→9) forward from natal Moon.
// Sun/Mercury/Jupiter/Venus/Saturn: D mod 4 (0→4) forward. Mars: D mod 6 (0→6)
// forward. Rahu: D mod 6 backward. Ketu: 7th from Tripataki-Rahu.
function calculateTripataki(natalRasi0, completedYears) {
  const d = completedYears + 1;
  const rem = (n) => { const r = d % n; return r === 0 ? n : r; };
  const fwd = (r0, k) => (r0 + (k - 1)) % 12;
  const bwd = (r0, k) => ((r0 - (k - 1)) % 12 + 12) % 12;
  const rem9 = rem(9); const rem4 = rem(4); const rem6 = rem(6);
  const out = [];
  const push = (p, t0) => out.push({ planet: p, natalRasiIndex: natalRasi0[p], tripatakiRasiIndex: t0, tripatakiRasi: RASI_NAMES[t0] });
  push('Moon', fwd(natalRasi0.Moon, rem9));
  for (const p of ['Sun', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) push(p, fwd(natalRasi0[p], rem4));
  push('Mars', fwd(natalRasi0.Mars, rem6));
  const tRahu = bwd(natalRasi0.Rahu, rem6);
  push('Rahu', tRahu);
  push('Ketu', (tRahu + 6) % 12);
  return out;
}

// ── Harsha Bala (jothishi.com "Harsha Bala") ──────────────────────────────
const HARSHA_STHANA_HOUSE = { Sun: 9, Moon: 3, Mars: 6, Mercury: 1, Jupiter: 11, Venus: 5, Saturn: 12 };
const HARSHA_MASCULINE = new Set(['Sun', 'Mars', 'Jupiter']);
const HARSHA_MASC_HOUSES = new Set([4, 5, 6, 10, 11, 12]);

function harshaBala(planet, longitude, houseFromVarshaLagna, isDayBirth) {
  const s = Math.floor(((longitude % 360) + 360) % 360 / 30);
  const sthana = HARSHA_STHANA_HOUSE[planet] === houseFromVarshaLagna ? 5 : 0;
  const dignified = s === EXALTATION[planet].sign || s === MOOLATRIKONA[planet].sign || (OWN_SIGNS[planet] || []).includes(s);
  const uchcha = dignified ? 5 : 0;
  const pMasc = HARSHA_MASCULINE.has(planet);
  const striPurusha = pMasc === HARSHA_MASC_HOUSES.has(houseFromVarshaLagna) ? 5 : 0;
  const dinaRatri = pMasc === !!isDayBirth ? 5 : 0;
  return { planet, sthana, uchcha, striPurusha, dinaRatri, total: sthana + uchcha + striPurusha + dinaRatri };
}

// Mesha..Meena rasi lords
const RASI_LORDS = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const RASI_NAMES = ['Mesha', 'Vrishabha', 'Mithuna', 'Karkataka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const PATYAYINI_CANDIDATES = ['Lagna', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

// Trirasi Chakra day/night lords per Varsha-Lagna rasi (Mesha..Meena) — Tajaka
// Neelakanteeyam திரராசிச் சக்கரம் p.56-57. Signs 9-12 (Dhanu..Meena) are
// day/night-invariant (Saturn, Mars, Jupiter, Moon). Cross-checked against
// "Integrated Approach" Table 73 (11/12 match; Karkataka day lord differs —
// kept as Moon per the Tamil source's running prose).
const TRIRASI_DAY_LORDS   = ['Sun', 'Venus', 'Saturn', 'Moon', 'Jupiter', 'Moon', 'Mercury', 'Mars', 'Saturn', 'Mars', 'Jupiter', 'Moon'];
const TRIRASI_NIGHT_LORDS = ['Jupiter', 'Moon', 'Mercury', 'Mars', 'Sun', 'Venus', 'Saturn', 'Venus', 'Saturn', 'Mars', 'Jupiter', 'Moon'];

function norm360(x) { return ((x % 360) + 360) % 360; }
function wrappedDiff(a, b) { return (((a - b + 180) % 360) + 360) % 360 - 180; }

/** Sun's sidereal longitude at a UTC instant (ms since epoch). Geocentric — place doesn't matter. */
function sunSiderealLon(utcMs) {
  const d = new Date(utcMs);
  const c = calculateChart({
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(),
    latitude: 0, longitude: 0, utcOffsetMinutes: 0,
  });
  return norm360(c.positions.Sun.longitude);
}

/** Bisection for the UTC ms when the Sun's sidereal longitude === natalSunLon, ~yearsElapsed sidereal years after birth. */
function findSolarReturnUtcMs(natalSunLon, birthUtcMs, yearsElapsed) {
  const guess = birthUtcMs + yearsElapsed * 365.25636 * 86400000; // sidereal year
  let lo = guess - 6 * 86400000;
  let hi = guess + 6 * 86400000;
  const f = (ms) => wrappedDiff(sunSiderealLon(ms), natalSunLon);
  if (f(lo) > 0) lo -= 12 * 86400000;
  if (f(hi) < 0) hi += 12 * 86400000;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

function fmtIst(ms, offsetMinutes = 330) {
  const d = new Date(ms + offsetMinutes * 60000);
  const p = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`,
    time: `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`,
    second: d.getUTCSeconds(),
  };
}

/**
 * Patyayini (Mudda) dasha for the varsha chart.
 * @param {{lagnaLon:number, planetLons:Record<string,number>}} v
 * @param {number} startMs solar-return instant
 */
function calculatePatyayiniDasha(v, startMs) {
  const rekha = (lon) => norm360(lon) % 30;
  const cands = [
    { lord: 'Lagna', rekhamsam: rekha(v.lagnaLon) },
    ...['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']
      .map((p) => ({ lord: p, rekhamsam: rekha(v.planetLons[p]) })),
  ].sort((a, b) => a.rekhamsam - b.rekhamsam);

  const pathiyamsam = cands.map((c, i) => (i === 0 ? c.rekhamsam : c.rekhamsam - cands[i - 1].rekhamsam));
  const total = pathiyamsam.reduce((s, x) => s + x, 0) || 1;
  const days = pathiyamsam.map((p) => (p * 365.25) / total);

  let cursor = startMs;
  return cands.map((c, i) => {
    const startMsX = cursor;
    const endMsX = startMsX + days[i] * 86400000;
    cursor = endMsX;
    return {
      lord: c.lord,
      days: Math.round(days[i] * 10) / 10,
      start: fmtIst(startMsX).date,
      end: fmtIst(endMsX).date,
    };
  });
}

// ── Varsha Vimsottari Dasa (Mudda Dasa of "Vedic Astrology: An Integrated
//    Approach" ch.30.4) — natal nakshatra Vimshottari compressed onto the
//    ~360 solar days of the year: dasa_days = dasa_years × 3 (Table 76).
//    Starting lord: number the 9 lords 1-9 cyclically FROM SUN, take the natal
//    Vimshottari starting lord's number, + completed years, mod 9 (0→9).
//    Balance: the natal Moon's own "fraction of birth-nakshatra yet to run"
//    applied to the starting planet's day count.
const VV_KETU_FIRST = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const VV_SUN_FIRST = ['Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury', 'Ketu', 'Venus'];
const VV_DAYS = { Sun: 18, Moon: 30, Mars: 21, Rahu: 54, Jupiter: 48, Saturn: 57, Mercury: 51, Ketu: 21, Venus: 60 };

function calculateVarshaVimsottariDasa(natalMoonLongitude, yearsElapsed, praveshMs) {
  const NAK = 360 / 27;
  const nakIndex = Math.floor(norm360(natalMoonLongitude) / NAK) % 27;
  const natalStartLord = VV_KETU_FIRST[nakIndex % 9];
  const remainingFraction = 1 - (norm360(natalMoonLongitude) % NAK) / NAK;

  const sum = (VV_SUN_FIRST.indexOf(natalStartLord) + 1) + Math.floor(yearsElapsed);
  const rem = sum % 9 === 0 ? 9 : sum % 9;
  const startPlanet = VV_SUN_FIRST[rem - 1];
  const startIdx = VV_KETU_FIRST.indexOf(startPlanet);

  const out = [];
  let cursor = praveshMs;
  const firstDays = remainingFraction * VV_DAYS[startPlanet];
  out.push({ lord: startPlanet, days: Math.round(firstDays * 10) / 10, start: fmtIst(cursor).date, end: fmtIst(cursor + firstDays * 86400000).date });
  cursor += firstDays * 86400000;

  const oneYearMs = 365.2425 * 86400000;
  for (let i = 1; cursor - praveshMs < oneYearMs && i < 20; i += 1) {
    const p = VV_KETU_FIRST[(startIdx + i) % 9];
    const days = VV_DAYS[p];
    out.push({ lord: p, days, start: fmtIst(cursor).date, end: fmtIst(cursor + days * 86400000).date });
    cursor += days * 86400000;
  }
  return { startLord: startPlanet, natalStartLord, periods: out };
}

// ── Varsha Narayana Dasa ("Vedic Astrology: An Integrated Approach" ch.30.5,
//    "the best dasa for Tajaka annual charts") — the natal Chara/Narayana
//    engine run on the VARSHA chart's own graha positions, but with Muntha
//    (progressed natal Lagna, +1 rasi/elapsed year) in place of the varsha
//    Lagna. Each rasi's length compresses years→days ×3, dated from Pravesha.
//    SCOPE: rasi-chart version only (the book also re-runs it on divisionals).
function calculateVarshaNarayanaDasa(natalLagnaRasi0, yearsElapsed, varshaChart, praveshMs) {
  const munthaRasi0 = (natalLagnaRasi0 + Math.floor(yearsElapsed)) % 12;
  const munthaLongitude = munthaRasi0 * 30 + 15;
  const planetLons = {};
  ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']
    .forEach((p) => { if (varshaChart.grahas[p]) planetLons[p] = varshaChart.grahas[p].longitude; });
  const { direction, periods } = calculateCharaDasha(munthaLongitude, planetLons, praveshMs);

  let cursor = praveshMs;
  const out = periods.map((p) => {
    const days = Math.round(p.years * 3 * 10) / 10;
    const row = { rasiIndex: p.rasiIndex, rasi: p.rasi, days, start: fmtIst(cursor).date, end: fmtIst(cursor + days * 86400000).date };
    cursor += days * 86400000;
    return row;
  });
  return { direction, munthaRasiIndex: munthaRasi0, munthaRasi: RASI_NAMES[munthaRasi0], periods: out };
}

/**
 * @param {object} birthInput BirthFormInput (year..minute, latitude, longitude, utcOffsetMinutes, ...)
 * @param {number} age completed years since birth (>=1)
 * @param {{ varsheshaMethod?: string, strengthMethod?: string, place?: any }} [options] place: the native's current location
 */
function calculateVarshaphala(birthInput, age, { varsheshaMethod = 'BOOK', strengthMethod = 'BOOK', place = null } = {}) {
  const yearsElapsed = Math.max(1, Math.floor(age));

  // Natal chart → natal Sun sidereal longitude + natal Lagna rasi
  const natalCtx = { input: birthInput, ayanamsha: 'Lahiri', houseSystem: 'Placidus' };
  const natal = calculateParashariChart(natalCtx);
  const natalSunLon = natal.grahas.Sun.longitude;
  const natalMoonRasi0 = natal.grahas.Moon.rasiIndex;
  const natalLagnaRasi0 = natal.lagna.rasiIndex;

  const birthUtcMs = Date.UTC(
    birthInput.year, birthInput.month - 1, birthInput.day,
    birthInput.hour, birthInput.minute || 0, birthInput.second || 0,
  ) - (birthInput.utcOffsetMinutes || 0) * 60000;

  const returnUtcMs = findSolarReturnUtcMs(natalSunLon, birthUtcMs, yearsElapsed);
  // the return's wall clock at the birth place (the time is shown to the minute, the chart is cast for the second: PL9's Ascendant, to the minute of arc, depends on it)
  // `place` (the native's current location: { name, latitude, longitude, utcOffsetMinutes | offsetAt(ms) }) casts the year's chart there;
  // the moment of the return is the same everywhere, only the clock, the Ascendant and the houses move
  const at = place
    ? { latitude: place.latitude, longitude: place.longitude, offset: place.offsetAt ? place.offsetAt(returnUtcMs) : place.utcOffsetMinutes }
    : { latitude: birthInput.latitude, longitude: birthInput.longitude, offset: birthInput.utcOffsetMinutes ?? 330 };
  const wallOffset = at.offset;
  const ist = fmtIst(returnUtcMs, wallOffset);

  // Varsha chart: the birth place (or the current place), the solar-return date/time (the wall clock there → converted back with its offset)
  const varshaInput = {
    ...birthInput,
    latitude: at.latitude,
    longitude: at.longitude,
    ...(place?.timeZone ? { ianaTimeZone: place.timeZone } : {}),
    year: Number(ist.date.slice(0, 4)),
    month: Number(ist.date.slice(5, 7)),
    day: Number(ist.date.slice(8, 10)),
    hour: Number(ist.time.slice(0, 2)),
    minute: Number(ist.time.slice(3, 5)),
    second: ist.second,
    utcOffsetMinutes: wallOffset, // fmtIst produced the birth zone's wall-clock time
  };
  const varsha = calculateParashariChart({ input: varshaInput, ayanamsha: 'Lahiri', houseSystem: 'Placidus' });

  const varshaLagnaRasi0 = varsha.lagna.rasiIndex;
  const varshaSunRasi0 = varsha.grahas.Sun.rasiIndex;
  const varshaMoonRasi0 = varsha.grahas.Moon.rasiIndex;

  // Muntha
  const munthaRasi0 = (natalLagnaRasi0 + yearsElapsed) % 12;
  const munthaLord = RASI_LORDS[munthaRasi0];

  // Day/night at the solar return (Sun above horizon ≈ 6:00–18:00 local as a cheap proxy)
  const localHour = Number(ist.time.slice(0, 2)) + Number(ist.time.slice(3, 5)) / 60
    + (at.longitude - (wallOffset / 60) * 15) / 15; // rough LMT correction from the zone's meridian
  const daytime = localHour >= 6 && localHour < 18;

  // ── Varshesha (year lord) — classical Panchadhikari + PVB selection ────────
  // 5 candidates per Tajaka Neelakanteeyam ch.4/10.
  const trirasiLord = (daytime ? TRIRASI_DAY_LORDS : TRIRASI_NIGHT_LORDS)[varshaLagnaRasi0];
  const roleLabels = ['varshaLagnaLord', 'natalLagnaLord', 'trirasiLord', 'munthaLord', 'luminaryRasiLord'];
  const roles = [
    RASI_LORDS[varshaLagnaRasi0],                            // 1 Varsha-Lagna lord
    RASI_LORDS[natalLagnaRasi0],                             // 2 natal Lagna lord
    trirasiLord,                                             // 3 Trirasi lord of the Varsha Lagna's rasi
    munthaLord,                                              // 4 Muntha-rasi lord
    RASI_LORDS[daytime ? varshaSunRasi0 : varshaMoonRasi0],  // 5 day→Sun's rasi lord / night→Moon's
  ];
  const roleCount = new Map();
  roles.forEach((r) => roleCount.set(r, (roleCount.get(r) || 0) + 1));
  const uniqueCandidates = [...new Set(roles)]; // candidates[0] === Varsha-Lagna lord (Set keeps first-seen order)

  const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const planetLons = Object.fromEntries(SEVEN.map((p) => [p, varsha.grahas[p].longitude]));

  // Selection per "Vedic Astrology: An Integrated Approach" ch.28.6 (p.336):
  // (1) short-list candidates with a BENEFIC Tajika aspect on the Varsha Lagna;
  // (2) among those, highest Pancha-Vargeeya-Bala; (3) tie → fills more of the
  // 5 roles; (4) fall back to malefic-aspect, then any-aspect, then all
  // candidates by PVB alone; (5) final tie → Varsha-Lagna lord (candidates[0]).
  const candLon = (p) => planetLons[p] ?? 0;
  const pickBest = (pool) => pool.reduce((best, p) => {
    const bp = panchaVargeeyaBala(p, candLon(p));
    const bb = panchaVargeeyaBala(best, candLon(best));
    if (bp !== bb) return bp > bb ? p : best;
    return (roleCount.get(p) || 0) > (roleCount.get(best) || 0) ? p : best;
  }, pool[0]);
  const aspectOf = (p) => tajikaAspectOnPoint(p, candLon(p), varsha.lagna.longitude);
  const withBenefic = uniqueCandidates.filter((p) => aspectOf(p) === 'benefic');
  const withMalefic = uniqueCandidates.filter((p) => aspectOf(p) === 'malefic');
  const withAny = uniqueCandidates.filter((p) => aspectOf(p) !== null);
  const varsheshaTier = withBenefic.length ? 'benefic aspect + highest PVB'
    : withMalefic.length ? 'malefic aspect + highest PVB (no benefic-aspect candidate)'
    : withAny.length ? 'any aspect + highest PVB (no benefic/malefic-aspect candidate)'
    : 'highest PVB alone (no candidate aspects the Varsha Lagna)';
  const legacyVarshesha = withBenefic.length ? pickBest(withBenefic)
    : withMalefic.length ? pickBest(withMalefic)
    : withAny.length ? pickBest(withAny)
    : pickBest(uniqueCandidates);

  // The Varshapati as Tajika Bhushana selects him (ch.1 v.34-37; src/report/varsheshaBook.js). The older "most roles" selection above is kept as
  // `varsheshaSelection.legacy` and can be chosen with { varsheshaMethod: 'ROLES' }.
  const bookSelection = selectVarsheshaBook({
    isDay: daytime, varshaLagnaSign: varshaLagnaRasi0, janmaLagnaSign: natalLagnaRasi0, munthaSign: munthaRasi0,
    varshaSigns: Object.fromEntries(SEVEN.map((p) => [p, varsha.grahas[p].rasiIndex])),
    varshaSunSign: varshaSunRasi0, varshaMoonSign: varshaMoonRasi0,
    birthSigns: Object.fromEntries(SEVEN.map((p) => [p, natal.grahas[p].rasiIndex])),
    lordOfSign: (sign) => RASI_LORDS[sign],
    strength: (p) => (strengthMethod === 'BOOK' ? panchaVargeeyaBook(p, candLon(p)).total : panchaVargeeyaBala(p, candLon(p))),
  });
  const varshesha = varsheshaMethod === 'ROLES' ? legacyVarshesha : bookSelection.planet;
  const patyayiniDasha = calculatePatyayiniDasha(
    { lagnaLon: varsha.lagna.longitude, planetLons },
    returnUtcMs,
  );

  // Retrograde flags at the Varsha Pravesha (needed for Ithāsāla direction)
  const varshaRaw = calculateChart({ ...varshaInput, ayanamsa: 'Lahiri', houseSystem: 'Placidus' });
  const retro = Object.fromEntries(SEVEN.map((p) => [p, (varshaRaw.positions[p]?.longitudeSpeed ?? 0) < 0]));

  const grahaRasi0 = Object.fromEntries(SEVEN.map((p) => [p, varsha.grahas[p].rasiIndex]));
  const sahams = calculateSahams({
    lagnaLon: varsha.lagna.longitude,
    lagnaRasi0: varshaLagnaRasi0,
    cusps: varsha.cusps,
    grahaLon: planetLons,
    grahaRasi0,
    isDayBirth: daytime,
  });
  const tajikaYogas = calculateTajikaYogas({ grahaLon: planetLons, retro });
  const extendedTajikaYogas = calculateExtendedTajikaYogas({
    grahaLon: planetLons, grahaRasi0, retro, lagnaRasi0: varshaLagnaRasi0,
  });

  return {
    yearsElapsed,
    solarReturn: {
      date: ist.date, time: ist.time, utcMs: returnUtcMs, utcOffsetMinutes: wallOffset,
      place: place ? { name: place.name ?? null, latitude: at.latitude, longitude: at.longitude } : null,
    },
    natal: {
      sunLongitude: Math.round(natalSunLon * 100) / 100,
      lagnaRasi: RASI_NAMES[natalLagnaRasi0],
      lagnaDegree: Math.round((natal.lagna.longitude % 30) * 1e6) / 1e6,
      moonRasi: RASI_NAMES[natalMoonRasi0],
    },
    varshaChart: varsha, // full Parashari chart — wrap as { chart: varshaChart } for RasiChartRenderer
    muntha: {
      rasiIndex: munthaRasi0,
      rasi: RASI_NAMES[munthaRasi0],
      lord: munthaLord,
      house: ((munthaRasi0 - varshaLagnaRasi0 + 12) % 12) + 1,
    },
    varshesha,
    varsheshaSelection: {
      method: varsheshaMethod,
      strengthMethod,
      book: bookSelection,
      legacy: { planet: legacyVarshesha, tier: varsheshaTier },
      tier: varsheshaMethod === 'ROLES' ? varsheshaTier : `நூல் முறை (தாஜிக பூஷணம் அத்.1 பா.34-37): ${bookSelection.rule}`,
      candidates: uniqueCandidates.map((p) => ({
        planet: p,
        roles: roleLabels.filter((_, i) => roles[i] === p),
        pvb: panchaVargeeyaBala(p, planetLons[p] ?? 0),
        pvbBook: panchaVargeeyaBook(p, planetLons[p] ?? 0),
        lagnaAspect: aspectOf(p),
      })),
    },
    varsheshaRoles: {
      varshaLagnaLord: roles[0],
      natalLagnaLord: roles[1],
      trirasiLord: roles[2],
      munthaLord: roles[3],
      luminaryRasiLord: roles[4],
    },
    patyayiniDasha,
    varshaVimsottariDasa: calculateVarshaVimsottariDasa(natal.grahas.Moon.longitude, yearsElapsed, returnUtcMs),
    varshaNarayanaDasa: calculateVarshaNarayanaDasa(natalLagnaRasi0, yearsElapsed, varsha, returnUtcMs),
    sahams,
    tajikaYogas,
    extendedTajikaYogas,
    tripataki: calculateTripataki(
      Object.fromEntries(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']
        .map((p) => [p, natal.grahas[p].rasiIndex])),
      yearsElapsed - 1,
    ),
    harshaBala: SEVEN.map((p) => harshaBala(
      p, varsha.grahas[p].longitude, varsha.grahas[p].house, daytime,
    )),
  };
}

module.exports = { findSolarReturnUtcMs, calculateVarshaphala, calculateVarshaVimsottariDasa, calculateVarshaNarayanaDasa };
