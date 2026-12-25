'use server';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { calculatePadaSaram } = require('../../src/panchangam/padaSaram');

export interface PadaSaramQuery {
  year: number; month: number; day: number;
  latitude: number; longitude: number; utcOffsetMinutes: number;
  nodeType: 'true' | 'mean';
}

export async function computePadaSaram(q: PadaSaramQuery) {
  // every row is a nazhika count from local sunrise, so the offset is required, not guessed
  if (!Number.isFinite(q.utcOffsetMinutes)) throw new Error('நேர மண்டல வித்தியாசம் (UTC offset) தேவை.');
  if (!Number.isFinite(q.latitude) || !Number.isFinite(q.longitude)) throw new Error('அட்சரேகை, தீர்க்கரேகை தேவை.');
  return JSON.parse(JSON.stringify(calculatePadaSaram(q)));
}
