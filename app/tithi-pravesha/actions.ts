'use server';

import type { BirthFormInput } from '../report/actions';
import type { NativePlace } from '@/src/ui/NativePlace';
import { utcOffsetMinutes } from '@/src/sources/places/timezone';
import { RASI_TA as SIGN_TA, PLANET_TA as PLANET_NAMES, WEEKDAY_TA } from '@/src/sources/tamilNames';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createChartContext } = require('../../src/contracts/chartContext');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { calculateParashariChart } = require('../../src/chart/parashariChart');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { tithiPravesha } = require('../../src/report/tithiPravesha');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { describeMatchParty } = require('../../src/report/matchParties');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { tithiTa } = require('../../src/sources/tamilNames');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { openLibrary } = require('../../src/library/chartRepository');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { resolveLibraryPath } = require('../../src/library/libraryPath');

const PLANET_TA: Record<string, string> = PLANET_NAMES;
const GRAHAS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const WEEKDAY_LORDS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

export interface TithiPravesaRequest {
  profile?: { profileId: string; revision?: number };
  form?: BirthFormInput;
  year: number;
  /** the native's current location: the hora (the year lord) is counted and the chart cast there; the paper does not say which place */
  place?: NativePlace | null;
}

/**
 * The year's Tithi Pravesha by both of P.V.R. Narasimha Rao's month definitions (src/report/tithiPravesha.js), each with its moment, the year
 * lord (the hora lord at that moment, counted at the birth place) and the chart of that moment cast at the birth place with the chart's own
 * settings. When a month repeats, both qualifying moments are returned and neither is chosen.
 */
export async function computeTithiPravesha(req: TithiPravesaRequest) {
  let input: BirthFormInput;
  let profile: any = null;
  if (req.profile) {
    const library = openLibrary(resolveLibraryPath());
    try {
      const p = library.getProfile(req.profile.profileId, req.profile.revision);
      if (!p) throw new Error(`சுயவிவரம் கிடைக்கவில்லை: ${req.profile.profileId}`);
      input = { ...p.input, ...p.settings };
      profile = p;
    } finally {
      library.close();
    }
  } else if (req.form) {
    input = req.form;
  } else {
    throw new Error('ஒரு சுயவிவரம் அல்லது பிறப்பு விவரம் தேவை.');
  }
  const year = Math.round(req.year);
  if (!(year >= input.year + 1 && year <= input.year + 120)) throw new Error('ஆண்டு பிறந்த ஆண்டுக்குப் பின் 1 முதல் 120 ஆண்டுகளுக்குள் இருக்க வேண்டும்.');
  const birth = { ...input, second: (input as any).second ?? 0 };
  const pl = req.place && Number.isFinite(req.place.latitude) && Number.isFinite(req.place.longitude) && req.place.timeZone ? req.place : null;
  // the zone's offset at each moment (summer time may change between the two definitions' moments)
  const at = pl
    ? { latitude: pl.latitude, longitude: pl.longitude, offsetAt: (ms: number) => utcOffsetMinutes(pl.timeZone, ms), ianaTimeZone: pl.timeZone }
    : null;
  const r = tithiPravesha(birth, year, at);
  const ctxNatal = createChartContext({ ...input, calendarMode: 'tirukanita' });
  const cast = (x: any) => {
    const l = x.local;
    const here = at ? { latitude: at.latitude, longitude: at.longitude, ianaTimeZone: at.ianaTimeZone, utcOffsetMinutes: x.utcOffsetMinutes } : {};
    const ctx = createChartContext({ ...input, ...here, year: l.year, month: l.month, day: l.day, hour: l.hour, minute: l.minute, second: l.second, calendarMode: 'tirukanita' });
    const chart = calculateParashariChart(ctx);
    return {
      local: l,
      weekdayTa: WEEKDAY_TA[WEEKDAY_LORDS.indexOf(x.day)],
      yearLord: x.hora,
      yearLordTa: PLANET_TA[x.hora],
      dayLordTa: PLANET_TA[x.day],
      monthSignTa: SIGN_TA[x.monthSign],
      lagnaTa: SIGN_TA[chart.lagna.rasiIndex],
      grahas: GRAHAS.map((g) => ({ planet: g, planetTa: PLANET_TA[g], signTa: SIGN_TA[chart.grahas[g].rasiIndex], degree: chart.grahas[g].longitude % 30 })),
    };
  };
  return JSON.parse(JSON.stringify({
    year,
    place: pl ? pl.name : null,
    source: r.source,
    angle: r.angle,
    tithiTa: (({ paksha, name }) => `${paksha} ${name}`)(tithiTa(r.tithiIndex)),
    natalMonth: { siderealTa: SIGN_TA[r.natalMonth.siderealSign], tropicalTa: SIGN_TA[r.natalMonth.tropicalSign] },
    tropical: r.definitions.tropical.map(cast),
    sidereal: r.definitions.sidereal.map(cast),
    native: describeMatchParty(input, ctxNatal, profile),
  }));
}
