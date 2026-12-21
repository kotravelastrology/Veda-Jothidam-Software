'use server';

import type { BirthFormInput } from '../report/actions';
import { utcOffsetMinutes } from '../../src/sources/places/timezone';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createChartContext } = require('../../src/contracts/chartContext');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { calculateParashariChart } = require('../../src/chart/parashariChart');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { eventChart } = require('../../src/report/eventChart');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { civilFromIndian } = require('../../src/panchangam/indianCalendar');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { describeMatchParty } = require('../../src/report/matchParties');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { openLibrary } = require('../../src/library/chartRepository');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { resolveLibraryPath } = require('../../src/library/libraryPath');

export interface EventInput {
  name: string;
  year: number; month: number; day: number; hour: number; minute: number; second?: number;
  latitude: number; longitude: number; utcOffsetMinutes: number; placeName?: string;
}
export interface EventsRequest {
  profile?: { profileId: string; revision?: number };
  form?: BirthFormInput;
  events: EventInput[];
  /** PL9's first row "Today": the present moment at this place (the astrologer's), outside the twenty events and never saved. */
  today?: { name: string; latitude: number; longitude: number; timeZone: string } | null;
  /** the settings' Dasha Year and Dasha Balance Method; omitted = 365.25 days, by degree */
  dashaOptions?: { yearDays: number; balance: 'degree' | 'time' };
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { todayEventAt } = require('../../src/report/eventList');

/** Each event set against the birth chart (PL9 worksheets 116-123). At most twenty events. */
export async function computeEvents(req: EventsRequest) {
  let input: BirthFormInput;
  let profile: any = null;
  if (req.profile) {
    const library = openLibrary(resolveLibraryPath());
    try {
      const p = library.getProfile(req.profile.profileId, req.profile.revision);
      if (!p) throw new Error(`சுயவிவரம் கிடைக்கவில்லை: ${req.profile.profileId}`);
      input = { ...p.input, ...p.settings };
      profile = p;
    } finally { library.close(); }
  } else if (req.form) {
    input = req.form;
  } else {
    throw new Error('ஒரு சுயவிவரம் அல்லது பிறப்பு விவரம் தேவை.');
  }
  const ctx = createChartContext({ ...input, calendarMode: 'tirukanita' });
  const chart = calculateParashariChart(ctx);
  const one = (e: EventInput) => {
    const bad = [e.year, e.month, e.day, e.hour, e.minute, e.latitude, e.longitude, e.utcOffsetMinutes].some((x) => !Number.isFinite(x));
    if (bad) throw new Error(`நிகழ்வு "${e.name}": தேதி, நேரம், இடம் முழுமையாக இல்லை.`);
    const r = eventChart({ natal: { ctx, chart }, event: e, dashaOptions: req.dashaOptions ?? null });
    const { eventCtx, eventChart: ec, ...out } = r;
    return { ...out, name: e.name, placeName: e.placeName ?? '', raw: { chart: { lagna: { rasiIndex: ec.lagna.rasiIndex }, grahas: Object.fromEntries(Object.entries(ec.grahas).map(([k, g]: [string, any]) => [k, { rasiIndex: g.rasiIndex, degreeInSign: g.degreeInSign, house: g.house }])) } } };
  };
  const events = req.events.slice(0, 20).map(one);
  const now = Date.now();
  const today = req.today ? one(todayEventAt(req.today, now, utcOffsetMinutes(req.today.timeZone, now))) : null;
  return JSON.parse(JSON.stringify({ events, today, native: describeMatchParty(input, ctx, profile), natalLagnaSign: chart.lagna.rasiIndex, natalMoonSign: chart.grahas.Moon.rasiIndex }));
}

export interface IndianDateRequest {
  vikramSamvat: number; month: number; tithi: number; method: 'AMANTA' | 'PURNIMANTA'; adhika?: boolean; vriddhi?: boolean;
  ghati?: number; pala?: number; vipala?: number;
  latitude: number; longitude: number; utcOffsetMinutes: number;
}

/** PL9's "Indian Calendar" box: a Vikram Samvat date at a place as a civil date and time (src/panchangam/indianCalendar.js). */
export async function indianToCivil(req: IndianDateRequest) {
  const bad = [req.vikramSamvat, req.month, req.tithi, req.latitude, req.longitude, req.utcOffsetMinutes].some((x) => !Number.isFinite(x));
  if (bad || req.vikramSamvat < 1900 || req.vikramSamvat > 2200 || req.month < 0 || req.month > 11 || req.tithi < 1 || req.tithi > 30) {
    return { ok: false, reasonTa: 'ஆண்டு (1900-2200), மாதம், திதி, இடம் சரியாக இல்லை.' };
  }
  const r = civilFromIndian({
    vikramSamvat: req.vikramSamvat, month: req.month, tithi: req.tithi, method: req.method, adhika: req.adhika, vriddhi: req.vriddhi,
    ghatis: { ghati: req.ghati ?? 0, pala: req.pala ?? 0, vipala: req.vipala ?? 0 },
    place: { latitude: req.latitude, longitude: req.longitude, utcOffsetMinutes: req.utcOffsetMinutes },
  });
  return JSON.parse(JSON.stringify(r));
}
