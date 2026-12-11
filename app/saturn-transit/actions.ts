'use server';

import type { BirthFormInput } from '../report/actions';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createChartContext } = require('../../src/contracts/chartContext');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { calculateParashariChart } = require('../../src/chart/parashariChart');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { computeSaturnTransits, DEFAULT_KANTAKA, KANTAKA_CONVENTIONS } = require('../../src/report/saturnTransit');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { saturnVedhaWindows } = require('../../src/report/saturnVedha');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { saturnAshtakavarga } = require('../../src/report/saturnAshtakavarga');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { buildVimshottariDasha } = require('../../src/dasha/vimshottariDasha');
const { vimshottariOptions } = require('../../src/dasha/vimshottariOptions');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { describeMatchParty } = require('../../src/report/matchParties');

const YEAR_MS = 365.25 * 86400000;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { openLibrary } = require('../../src/library/chartRepository');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { resolveLibraryPath } = require('../../src/library/libraryPath');

export interface SaturnRequest {
  /** A saved profile, or details typed into the form. Exactly one. */
  profile?: { profileId: string; revision?: number };
  form?: BirthFormInput;
  kantakaConvention?: string;
  horizonYears?: number;
  /** the settings' Dasha Year and Dasha Balance Method; omitted = 365.25 days, by degree */
  dashaOptions?: { yearDays: number; balance: 'degree' | 'time' };
}

/** UTC milliseconds of the birth moment. */
function birthUtcMs(i: BirthFormInput) {
  return Date.UTC(i.year, i.month - 1, i.day, i.hour, i.minute ?? 0)
    - (i.utcOffsetMinutes ?? 0) * 60000;
}

function forNative(input: BirthFormInput, kantakaConvention: string | undefined, horizonYears: number | undefined,
  profile: any | null, dashaOptions?: { yearDays: number; balance: 'degree' | 'time' }) {
  const ctx = createChartContext({ ...input, calendarMode: 'tirukanita' });
  const chart = calculateParashariChart(ctx);
  const moonRasiIndex: number = chart.grahas.Moon.rasiIndex;
  // The birth star, for the Tamil text's Anga Sani, which counts in nakshatras.
  const moonNakshatraIndex = Math.floor(chart.grahas.Moon.longitude / (360 / 27)) % 27;

  // Saturn is counted from the Moon's sign, so the *Moon's* sign is the one
  // input that matters — and it depends on the ayanamsha the chart was cast
  // under. The transit is scanned under that same ayanamsha, never the page's.
  const result = computeSaturnTransits({
    moonRasiIndex,
    moonNakshatraIndex,
    birthMs: birthUtcMs(input),
    horizonYears: horizonYears ?? 100,
    ayanamsha: ctx.ayanamsha,
    kantakaConvention: kantakaConvention ?? DEFAULT_KANTAKA,
  });

  // Gochara and vipareetha vedha: the other planets' positions matter here, so
  // the window is the near future (two years back, thirty ahead), not a lifetime.
  const now = Date.now();
  const vedha = saturnVedhaWindows({
    moonRasiIndex, fromMs: now - 2 * YEAR_MS, toMs: now + 30 * YEAR_MS, atMs: now, ayanamsha: ctx.ayanamsha,
  });

  // Ashtakavarga and Kakshya: the bindus come from the birth chart (by sign,
  // and by Sripati bhava for Patel's method), the windows from the same
  // near-future span as the vedha. Rahu's mahadasha is needed for the
  // Chandra-navamsha reading Vinay Aditya cites.
  const planets = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const longitudes = Object.fromEntries(planets.map((p) => [p, chart.grahas[p].longitude]));
  const dasha = buildVimshottariDasha(chart.julianDay, chart.grahas.Moon.longitude, input.utcOffsetMinutes ?? 0, vimshottariOptions(1, dashaOptions, chart.ayanamsha));
  const jdToMs = (jd: number) => (jd - 2440587.5) * 86400000;
  const rahuDashas = dasha.dashas
    .filter((d: any) => d.lord === 'Rahu')
    .map((d: any) => ({ fromMs: jdToMs(d.startJulianDay), toMs: jdToMs(d.endJulianDay) }));
  const ashtakavarga = saturnAshtakavarga({
    natal: { lagnaLongitude: chart.lagna.longitude, mcLongitude: chart.mc, longitudes },
    moonRasiIndex,
    moonNakshatraIndex,
    moonLongitude: chart.grahas.Moon.longitude,
    rahuDashas,
    fromMs: now - 2 * YEAR_MS,
    toMs: now + 30 * YEAR_MS,
    atMs: now,
    ayanamsha: ctx.ayanamsha,
  });

  return JSON.parse(JSON.stringify({
    ...result,
    vedha,
    ashtakavarga,
    native: describeMatchParty(input, ctx, profile),
    moonLongitude: chart.grahas.Moon.longitude,
  }));
}

/**
 * Sade Sati, Ardhashtama, Ashtama and Kantaka Saturn for one person.
 *
 * A saved profile is read with its *stored* settings, not page defaults: the
 * Moon's sign — and so every house Saturn is counted from — moves with the
 * ayanamsha, and a result computed under a setting the profile was not saved
 * with belongs to nobody.
 */
export async function computeSaturn(req: SaturnRequest) {
  if (req.kantakaConvention && !KANTAKA_CONVENTIONS[req.kantakaConvention]) {
    throw new Error(`தெரியாத கண்டகச் சனி முறை: ${req.kantakaConvention}`);
  }
  if (req.profile) {
    const library = openLibrary(resolveLibraryPath());
    try {
      const p = library.getProfile(req.profile.profileId, req.profile.revision);
      if (!p) throw new Error(`சுயவிவரம் கிடைக்கவில்லை: ${req.profile.profileId}`);
      return forNative({ ...p.input, ...p.settings }, req.kantakaConvention, req.horizonYears, p, req.dashaOptions);
    } finally {
      library.close();
    }
  }
  if (req.form) return forNative(req.form, req.kantakaConvention, req.horizonYears, null, req.dashaOptions);
  throw new Error('ஒரு சுயவிவரம் அல்லது பிறப்பு விவரம் தேவை.');
}
