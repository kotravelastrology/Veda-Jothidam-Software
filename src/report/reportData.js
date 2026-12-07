const { calculateChart } = require('../ephemeris/swissEphemeris');
const { createBirthProfile } = require('../contracts/birthProfile');
const { calculateParashariChart, rasiFromLongitude } = require('../chart/parashariChart');
const { sunriseJulianDay, sunMoonLongitudes, planetLongitude } = require('../ephemeris/siderealPositions');
const { julianDay: sweJulianDay } = require('@swisseph/node');
const { buildVimshottariDasha } = require('../dasha/vimshottariDasha');
const { calculateVargas } = require('../chart/vargaChart');
const { calculateAshtakavarga } = require('../chart/ashtakavarga');
const { calculateTransitContext } = require('../chart/ashtakavargaTransit');
const { calculateShadbala } = require('../chart/shadbala');
const { calculateNabhasaYogas } = require('../chart/nabhasaYoga');
const { calculateKarakas } = require('../chart/karaka');
const { calculateBhavaBala } = require('../chart/bhavaBala');
const { calculateRajaYogas } = require('../chart/rajaYogas');
const { calculateDoshas } = require('../chart/doshas');
const { calculateSarvatobhadraChakra } = require('../chart/sarvatobhadraChakra');
const { calculateNadiChakra } = require('../chart/nadiChakra');
const { calculateDashaChakra } = require('../chart/dashaChakra');
const { calculateRashiChakra } = require('../chart/rashiChakra');
const { calculateYantraChakra } = require('../chart/yantras');
const { calculateAllDCharts } = require('../chart/divisionalCharts');
const { calculateBhavaChakra } = require('../chart/bhavaChakra');
const { calculateElementalChakra } = require('../chart/elementalChakra');
const { calculateTransitChakra } = require('../chart/transitChakra');
const { calculateMuhurtaEnhancements } = require('../chart/muhurtaEnhancements');
const { sourceRequired } = require('../contracts/chartContext');
const { generateReportSummary } = require('./reportRefinements');
const { calculateLunarSolarYogas } = require('../chart/lunarSolarYogas');
const { calculateWealthYogas } = require('../chart/wealthYogas');
const { calculateEdgeCaseYogas } = require('../chart/edgeCaseYogas');
const { calculateUpagrahas } = require('./upagraha');
const { calculateNumerology } = require('./numerology');
const { calculateNadiCombinations } = require('./nadiCombinations');
const { calculateBhriguProgressions } = require('./bhriguProgressions');
const { calculateKpSystem } = require('./kpSystem');
const { buildYoginiDasha, buildAshtottariDasha } = require('../dasha/altDashas');
const { calculateKpEvents } = require('./kpEvents');
const { evaluateKpMarriage } = require('./kpMarriage');
const { buildReaderIIReport } = require('./readerIIReport');
const { calculateJaimini } = require('./jaimini');
const { calculateAvasthas } = require('./avasthas');
const { calculateNakshatraExtras } = require('./nakshatraExtras');
const { calculateAshtakavargaShodhana } = require('./ashtakavargaShodhana');
const { computeGocharaPhala } = require('./gocharaPhala');
const { DEFAULT_VEDHA_METHOD } = require('./gocharaVedhaTables');
const { phaladeepikaReportBlock } = require('./phaladeepikaGochara');
const { calculateAyurdaya } = require('./ayurdaya');
const { computeTransitPositions } = require('./transitPositions');
const { calculateBnnLiterature, fromReportData: fromBnnReportData } = require('./bnnLiterature');
const { calculateKalachakraDasha } = require('./kalachakraDasha');

const ALL_GRAHAS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

const CLASSICAL_GRAHAS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

function normalizeDegrees(deg) {
  return ((deg % 360) + 360) % 360;
}

// Helper: Convert Parashari chart format to yogas/doshas calculator format
function buildYogasDoshasChart(chart, rasiPositions) {
  const houses = {};
  for (let h = 1; h <= 12; h++) {
    houses[h] = [];
  }

  // Assign each planet to its house
  for (const planet of CLASSICAL_GRAHAS) {
    if (chart.grahas[planet]) {
      const house = chart.grahas[planet].house;
      if (house >= 1 && house <= 12) {
        houses[house].push(planet);
      }
    }
  }

  // Build planetPositions (0-360 degrees). Rahu/Ketu longitudes are included
  // here (but not in `houses`, which only the classical 7 populate) solely so
  // Kala Sarpa Dosha's axis check has real node positions to read.
  const planetPositions = Object.fromEntries(
    CLASSICAL_GRAHAS.map(planet => [planet, chart.grahas[planet].longitude % 360])
  );
  if (chart.grahas.Rahu) planetPositions.Rahu = chart.grahas.Rahu.longitude % 360;
  if (chart.grahas.Ketu) planetPositions.Ketu = chart.grahas.Ketu.longitude % 360;

  // Build planets object for edge-case and specialized yogas
  const planets = Object.fromEntries(
    CLASSICAL_GRAHAS.map(planet => [planet, { longitude: chart.grahas[planet].longitude % 360 }])
  );

  return { houses, planetPositions, lagna: chart.lagna, planets };
}

/** Current (transit-moment) rasi for each classical graha — location only
 * matters here in that different observers see negligibly different
 * geocentric longitudes, so the birth place is reused rather than adding a
 * separate "current location" input. */
function currentTransitRasiPositions(latitude, longitude, ayanamsha = 'Lahiri') {
  const now = new Date();
  const chart = calculateChart({
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
    day: now.getUTCDate(),
    hour: now.getUTCHours(),
    minute: now.getUTCMinutes(),
    second: now.getUTCSeconds(),
    latitude,
    longitude,
    utcOffsetMinutes: 0,
    ayanamsa: ayanamsha,
  });
  return Object.fromEntries(
    Object.entries(chart.positions).map(([planet, position]) => [
      planet, rasiFromLongitude(position.longitude).rasiIndex,
    ]),
  );
}

/**
 * S12 — Report builder data (WORKFLOW-REGISTER-001 S12; PLAN-001 item 13).
 * Orchestrates the calculators already built in S6-S11 into one call per
 * birth profile, producing the section-by-section data a report UI selects
 * from. This module adds no new astrological rule of its own — every value
 * here, including every `SOURCE_REQUIRED` refusal, comes straight from the
 * calculator that already owns it; a report can only show what those
 * calculators are honestly able to compute.
 */
/**
 * @param {object} birthInput
 * @param {{ yearDays: number, balance: 'degree'|'time' } | null} [dashaOptions] the settings' Dasha Year and Balance Method
 */
function buildReportData(birthInput, dashaOptions = null) {
  const profile = createBirthProfile(birthInput);
  const chart = calculateParashariChart(profile.chartContext);

  const longitudes = Object.fromEntries(
    CLASSICAL_GRAHAS.map((planet) => [planet, chart.grahas[planet].longitude]),
  );
  const rasiPositions = {
    ...Object.fromEntries(CLASSICAL_GRAHAS.map((planet) => [planet, chart.grahas[planet].rasiIndex])),
    Lagna: chart.lagna.rasiIndex,
  };
  const isWaxingMoon = normalizeDegrees(longitudes.Moon - longitudes.Sun) <= 180;

  const dasha = buildVimshottariDasha(
    chart.julianDay,
    longitudes.Moon,
    profile.chartContext.input.utcOffsetMinutes,
    dashaOptions
      ? {
        depth: 2,
        yearDays: dashaOptions.yearDays,
        balance: dashaOptions.balance,
        moonLongitudeAt: (jd) => planetLongitude(jd, 'Moon', profile.chartContext.ayanamsha),
      }
      : { depth: 2 },
  );

  const vargas = {
    Lagna: calculateVargas(chart.lagna.rasiIndex, chart.lagna.degreeInSign),
    ...Object.fromEntries(CLASSICAL_GRAHAS.map((planet) => [
      planet,
      calculateVargas(chart.grahas[planet].rasiIndex, chart.grahas[planet].degreeInSign),
    ])),
  };

  const ashtakavarga = calculateAshtakavarga(rasiPositions);
  const ashtakavargaShodhana = calculateAshtakavargaShodhana(ashtakavarga.bhinna, rasiPositions);

  const shadbala = calculateShadbala({
    longitudes,
    lagnaRasiIndex: chart.lagna.rasiIndex,
    ascendant: chart.lagna.longitude,
    mc: chart.mc,
    birthJd: chart.julianDay,
    latitude: profile.chartContext.input.latitude,
    longitude: profile.chartContext.input.longitude,
    year: profile.chartContext.input.year,
    month: profile.chartContext.input.month,
    day: profile.chartContext.input.day,
    utcOffsetMinutes: profile.chartContext.input.utcOffsetMinutes,
  });

  const nabhasaYoga = calculateNabhasaYogas(rasiPositions, { isWaxingMoon });
  const karaka = calculateKarakas(chart.lagna.rasiIndex);

  const upagraha = calculateUpagrahas({
    sunLongitude: chart.grahas.Sun.longitude,
    birthJd: chart.julianDay,
    year: profile.chartContext.input.year,
    month: profile.chartContext.input.month,
    day: profile.chartContext.input.day,
    utcOffsetMinutes: profile.chartContext.input.utcOffsetMinutes,
    latitude: profile.chartContext.input.latitude,
    longitude: profile.chartContext.input.longitude,
    ayanamsha: profile.chartContext.ayanamsha,
    sunrise: profile.chartContext.sunrise,
  });

  const numerology = calculateNumerology({
    name: profile.name,
    year: profile.chartContext.input.year,
    month: profile.chartContext.input.month,
    day: profile.chartContext.input.day,
  });

  const nadi = calculateNadiCombinations(profile.chartContext.input, {
    ayanamsha: profile.chartContext.ayanamsha,
    nodeType: profile.chartContext.nodeType,
  });

  const nowJd = Date.now() / 86400000 + 2440587.5;
  const runningMaha = dasha.dashas.find((d) => nowJd >= d.startJulianDay && nowJd < d.endJulianDay);
  const bhriguProgressions = calculateBhriguProgressions({
    grahas: ALL_GRAHAS.map((id) => ({
      id, sign: chart.grahas[id].rasiIndex, longitude: chart.grahas[id].longitude,
    })),
    birthISO: `${profile.chartContext.input.year}-${String(profile.chartContext.input.month).padStart(2, '0')}-${String(profile.chartContext.input.day).padStart(2, '0')}`,
    mahadashaLord: runningMaha ? runningMaha.lord : null,
  });

  const bi = profile.chartContext.input;
  const birthMs = Date.UTC(bi.year, bi.month - 1, bi.day, bi.hour, bi.minute || 0, bi.second || 0) - (bi.utcOffsetMinutes || 0) * 60000;

  const kp = calculateKpSystem(profile.chartContext.input, { nodeType: profile.chartContext.nodeType });
  const kpEvents = calculateKpEvents(kp);
  const kpMarriage = evaluateKpMarriage(kp);
  const readerII = buildReaderIIReport(chart);

  const _jdMidnightUt = sweJulianDay(bi.year, bi.month, bi.day, -(bi.utcOffsetMinutes || 0) / 60);
  const _sunriseJd = sunriseJulianDay(_jdMidnightUt, bi.latitude, bi.longitude);
  const _ghatisSinceSunrise = ((chart.julianDay - _sunriseJd) * 24 * 60) / 24; // ghatis (1 = 24 min); may be negative for pre-sunrise births
  const avasthas = calculateAvasthas(
    Object.fromEntries(CLASSICAL_GRAHAS.map((id) => [id, chart.grahas[id].longitude])),
    {
      moonNakSerial: Math.floor(((chart.grahas.Moon.longitude % 360) + 360) % 360 / (360 / 27)) + 1,
      ghatisSinceSunrise: ((_ghatisSinceSunrise % 60) + 60) % 60,
      lagnaRasi0: chart.lagna.rasiIndex,
    },
  );

  const _nowT = new Date();
  const _transitChart = calculateChart({
    year: _nowT.getUTCFullYear(), month: _nowT.getUTCMonth() + 1, day: _nowT.getUTCDate(),
    hour: _nowT.getUTCHours(), minute: _nowT.getUTCMinutes(), second: _nowT.getUTCSeconds(),
    latitude: profile.chartContext.input.latitude, longitude: profile.chartContext.input.longitude,
    utcOffsetMinutes: 0, ayanamsa: profile.chartContext.ayanamsha,
  });
  const nakshatraExtras = calculateNakshatraExtras(
    chart.grahas.Moon.longitude,
    _transitChart.positions.Moon.longitude,
    Object.fromEntries(ALL_GRAHAS.map((id) => [id, chart.grahas[id].longitude])),
  );

  const _tp = computeTransitPositions(new Date(), {
    latitude: profile.chartContext.input.latitude,
    longitude: profile.chartContext.input.longitude,
    ayanamsha: profile.chartContext.ayanamsha,
    nodeType: profile.chartContext.nodeType,
  });
  const _transitRasiByGraha = Object.fromEntries(
    _tp.planets.map((p) => [p.planet, Math.floor(((p.longitude % 360) + 360) % 360 / 30)]),
  );
  const gocharaPhala = {
    available: true,
    moonRasi: chart.grahas.Moon.rasi,
    rows: computeGocharaPhala(chart.grahas.Moon.rasiIndex, _transitRasiByGraha),
    methodId: DEFAULT_VEDHA_METHOD,
    // Phaladeepika XXVI.9-34 for the same moment — the block /gochara-vedha shows.
    phaladeepika: phaladeepikaReportBlock({
      moonRasiIndex: chart.grahas.Moon.rasiIndex,
      natalRasi: rasiPositions,
      lon: Object.fromEntries(_tp.planets.map((p) => [p.planet, p.longitude])),
      retrograde: Object.fromEntries(_tp.planets.map((p) => [p.planet, p.isRetrograde])),
    }),
  };

  const bnnLiterature = calculateBnnLiterature(fromBnnReportData(
    { chart, dasha },
    _tp,
  ));

  const _natalSpeed = calculateChart({ ...profile.chartContext.input, ayanamsa: profile.chartContext.ayanamsha, houseSystem: 'WholeSign' });
  const ayurdaya = calculateAyurdaya({
    grahas: CLASSICAL_GRAHAS.map((id) => ({
      planet: id,
      longitude: chart.grahas[id].longitude,
      retrograde: (_natalSpeed.positions[id]?.longitudeSpeed ?? 0) < 0,
      houseFromLagna: ((chart.grahas[id].rasiIndex - chart.lagna.rasiIndex + 12) % 12) + 1,
    })),
    sunLongitude: chart.grahas.Sun.longitude,
    ascendantLongitude: chart.lagna.longitude,
    lagnaRasi0: chart.lagna.rasiIndex,
    ascBeneficAspect: false,
  });

  const _sunLonAtSunrise = sunMoonLongitudes(_sunriseJd, profile.chartContext.ayanamsha).sunLongitude;
  const _hoursSinceSunrise = (chart.julianDay - _sunriseJd) * 24;
  const jaimini = calculateJaimini({
    lagnaLongitude: chart.lagna.longitude,
    grahaLongitudes: Object.fromEntries(
      ALL_GRAHAS.map((id) => [id, chart.grahas[id].longitude]),
    ),
    birthMs,
    sunLongitudeAtSunrise: _sunLonAtSunrise,
    hoursSinceSunrise: _hoursSinceSunrise,
  });

  const altDashas = {
    yogini: buildYoginiDasha(longitudes.Moon, birthMs),
    ashtottari: buildAshtottariDasha(longitudes.Moon, birthMs),
  };

  const kalachakraDasha = calculateKalachakraDasha({ moonLongitude: longitudes.Moon, birthMs });

  const transitRasiPositions = currentTransitRasiPositions(
    profile.chartContext.input.latitude,
    profile.chartContext.input.longitude,
    profile.chartContext.ayanamsha,
  );
  const transit = calculateTransitContext(transitRasiPositions, ashtakavarga);
  const bhavaBala = calculateBhavaBala(chart.lagna.rasiIndex, rasiPositions, ashtakavarga);

  // S11-A: Raja Yogas (22 formations)
  const yogaChartContext = buildYogasDoshasChart(chart, rasiPositions);
  const rajaYogas = calculateRajaYogas(yogaChartContext);

  // S11-B: Doshas/Curses (8 formations)
  const doshas = calculateDoshas(yogaChartContext);

  // S11-B-SBC: Sarvatobhadra Chakra (classical muhurta grid)
  const sarvatobhadraChakra = calculateSarvatobhadraChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, chart.grahas[planet].longitude])
    ),
    chart.lagna.longitude
  );

  // S11-B-NC: Nadi Chakra (Nadi-classified muhurta grid)
  const nadiChakra = calculateNadiChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, chart.grahas[planet].longitude])
    ),
    chart.lagna.longitude
  );

  // S11-B-DC: Dasha Chakra (time-based muhurta grid with current Mahadasha lord at center)
  const currentMahadashaLord = dasha.dashas.length > 0 ? dasha.dashas[0].lord : 'Sun';
  const dashaChakra = calculateDashaChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, chart.grahas[planet].longitude])
    ),
    chart.lagna.longitude,
    currentMahadashaLord
  );

  // S11-B-RC: Rashi Chakra (12-sign house grid with lagna at top)
  const rashiChakra = calculateRashiChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, chart.grahas[planet].longitude])
    ),
    chart.lagna.longitude
  );

  // S11-B-YC: Yantra Chakra (9-zone sacred geometric grid with planetary placements)
  const yantraChakra = calculateYantraChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, chart.grahas[planet].longitude])
    ),
    chart.lagna.longitude
  );

  // S11-B-DC: Divisional Charts (D1-D60 planetary placements across 13 main divisions)
  const divisionalCharts = Object.fromEntries(
    ALL_GRAHAS.map((planet) => [planet, calculateAllDCharts(chart.grahas[planet].longitude)])
  );

  // Phase 8: Bhava Chakra (12 houses with strength analysis)
  const bhavaChakra = calculateBhavaChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, { name: planet, longitude: chart.grahas[planet].longitude, house: chart.grahas[planet].house }])
    )
  );

  // Phase 9: Elemental Chakra (element compatibility analysis)
  const elementalChakra = calculateElementalChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, { longitude: chart.grahas[planet].longitude }])
    )
  );

  // Phase 10: Transit Chakra (real-time planetary movements)
  const transitChakra = calculateTransitChakra(
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, { longitude: chart.grahas[planet].longitude, house: chart.grahas[planet].house }])
    ),
    Object.fromEntries(
      ALL_GRAHAS.map((planet) => [planet, { longitude: _transitChart.positions[planet]?.longitude || chart.grahas[planet].longitude }])
    )
  );

  // Phase 11: Muhurta Enhancements (auspicious timing & remedies)
  const muhurtaEnhancements = calculateMuhurtaEnhancements({
    aspects: transitChakra.aspects,
    bhuktis: transitChakra.bhuktis
  });

  // Life-event predictions are withheld: the former predictionEngine picked
  // which events to forecast with Math.random() and invented "accuracy"
  // percentages, so its output was neither reproducible nor sourced.
  const predictions = sourceRequired(
    'Life-event forecasting has no verified classical source yet; the previous '
    + 'implementation selected events and confidence scores at random',
  );

  // Phase 13: Report Refinements (export & formatting)
  // Build complete report data object for summary
  const completeReportData = {
    profile,
    chart,
    dasha,
    sarvatobhadraChakra,
    nadiChakra,
    dashaChakra,
    rashiChakra,
    yantraChakra,
    divisionalCharts,
    bhavaChakra,
    elementalChakra,
    transitChakra,
    muhurtaEnhancements,
    predictions,
    rajaYogas,
    doshas,
    karaka
  };

  const reportRefinements = generateReportSummary(completeReportData);

  // S11-C: Lunar/Solar/Pancha Maha Purusha (14 formations)
  const lunarSolarYogas = calculateLunarSolarYogas(yogaChartContext);

  // S11-C Phase 3.2A: Wealth Yogas (15 formations)
  const wealthYogas = calculateWealthYogas(yogaChartContext);

  // S11-C Phase 3.2C: Edge-Case Yogas (8 formations)
  const edgeCaseYogas = calculateEdgeCaseYogas(yogaChartContext);

  return {
    profile: { name: profile.name, gender: profile.gender, chartId: profile.chartId },
    input: profile.chartContext.input,
    chart,
    dasha,
    vargas,
    ashtakavarga,
    ashtakavargaShodhana,
    gocharaPhala,
    ayurdaya,
    transit,
    transitRasiPositions,
    shadbala,
    bhavaBala,
    nabhasaYoga,
    karaka,
    upagraha,
    numerology,
    nadi,
    bnnLiterature,
    bhriguProgressions,
    kp,
    kpEvents,
    kpMarriage,
    readerII,
    jaimini,
    avasthas,
    nakshatraExtras,
    altDashas,
    kalachakraDasha,
    rajaYogas,
    doshas,
    sarvatobhadraChakra,
    nadiChakra,
    dashaChakra,
    rashiChakra,
    yantraChakra,
    divisionalCharts,
    bhavaChakra,
    elementalChakra,
    transitChakra,
    muhurtaEnhancements,
    predictions,
    reportRefinements,
    lunarSolarYogas,
    wealthYogas,
    edgeCaseYogas,
  };
}

module.exports = { buildReportData, buildYogasDoshasChart, CLASSICAL_GRAHAS };
