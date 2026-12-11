'use server';

import { calculateVarshaphala } from '../../src/report/varshaphala';
import { interpretVarsha } from '../../src/report/varshaInterpretation';
import { evaluateVarshaYogas } from '../../src/report/varshaYogas';
import { varshaSahams } from '../../src/report/varshaSahams';
import { masaPravesha } from '../../src/report/masaPravesha';
import { utcOffsetMinutes } from '../../src/sources/places/timezone';
import type { BirthFormInput } from '../report/actions';
import type { NativePlace } from '../../src/ui/NativePlace';

/** `place`: the native's current location; the year's and the months' charts are cast there, the natal chart stays at the birth place. */
export async function computeVarshaphala(input: BirthFormInput, age: number, place: NativePlace | null = null) {
  const at = place && Number.isFinite(place.latitude) && Number.isFinite(place.longitude) && place.timeZone
    ? { ...place, offsetAt: (ms: number) => utcOffsetMinutes(place.timeZone, ms) }
    : null;
  const result = calculateVarshaphala(input, age, { place: at });
  return JSON.parse(JSON.stringify({ ...result, interpretation: interpretVarsha(result), yogas: evaluateVarshaYogas(result), bookSahams: varshaSahams(result), masa: masaPravesha(input, result, at) }));
}
