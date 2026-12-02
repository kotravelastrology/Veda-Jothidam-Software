/**
 * The Anka (number) of the first sound of a person's name (PL9 Edit menu "Anka value"), used by the sub-states of the Shayanadi avasthas.
 *
 * BPHS ch.45 v.30-37 (R. Santhanam's translation, "Page 366" of the retyped edition): the avastha number is squared, "the Anka value for the first
 * syllable of the native's personal name" is added, the sum is divided by 12; to the remainder the planet's additament is added (Sun 5, Moon 2,
 * Mars 2, Mercury 3, Jupiter 5, Venus 3, Saturn 3, Rahu and Ketu 4) and that is divided by 3: remainder 1 Drishti, 2 Cheshta, 0 Vicheshta.
 * The verses give no table of the numbers. Two books supply the same one, read on their page images:
 *   - Hora Ratnam (Balabhadra, R. Santhanam), ch.3, the translator's notes, printed p.498 ("The first syllable values are not given in the
 *     original verses. These are supplied below");
 *   - P.V.R. Narasimha Rao, Vedic Astrology: An Integrated Approach, Table 37 "Numbers of the Sounds", printed p.166, with a Roman column.
 * Santhanam's BPHS notes work an example with the syllable "Sa" = 4, which the table gives.
 *
 * A Tamil letter stands for several of these sounds (க is ka, kha, ga or gha), so the number cannot be read from a Tamil spelling: the
 * astrologer picks the sound. `ta` is the Tamil letter usually written for the sound, a hint only. Sounds the table does not list (the long
 * vowels, ai, au, ṅa, ña, ṇa, and Tamil's ழ ள ற) have no number in these books.
 */

const HORA_RATNAM = Object.freeze({
  title: 'Hora Ratnam',
  author: 'Balabhadra (R. Santhanam, translation)',
  file: 'Jyotish_Hora ratnam _Santhanam.pdf',
  pageLocus: 'Ch.3, translator\'s notes on the Sayanadi avasthas, printed p.498',
});
const PVR = Object.freeze({
  title: 'Vedic Astrology: An Integrated Approach',
  author: 'P.V.R. Narasimha Rao',
  file: 'vedic-astrology-integrated-approach-narasimha-rao/raw-scans/full-scan.pdf',
  pageLocus: 'Table 37 "Numbers of the Sounds", printed p.166',
});
const BPHS = Object.freeze({
  title: 'Brihat Parashara Hora Shastra (BPHS)',
  author: 'R. Santhanam (translation)',
  file: 'C23_BPHS_Santhanam.pdf',
  pageLocus: 'Ch.45 vv.30-37, the sub-states of the Sayanadi avasthas; notes, example with "Sa" = 4',
});

// [anka, devanagari, roman, tamil hint] in the books' order, row by row
const SOUNDS = [
  [1, 'अ', 'a', 'அ'], [1, 'क', 'ka', 'க'], [1, 'छ', 'chha', 'ச'], [1, 'ड', 'ḍa', 'ட'], [1, 'ध', 'dha', 'த'], [1, 'भ', 'bha', 'ப'], [1, 'व', 'va', 'வ'],
  [2, 'इ', 'i', 'இ'], [2, 'ख', 'kha', 'க'], [2, 'ज', 'ja', 'ஜ'], [2, 'ढ', 'ḍha', 'ட'], [2, 'न', 'na', 'ந'], [2, 'म', 'ma', 'ம'], [2, 'श', 'śa', 'ஶ'],
  [3, 'उ', 'u', 'உ'], [3, 'ग', 'ga', 'க'], [3, 'झ', 'jha', 'ஜ'], [3, 'त', 'ta', 'த'], [3, 'प', 'pa', 'ப'], [3, 'य', 'ya', 'ய'], [3, 'ष', 'ṣa', 'ஷ'],
  [4, 'ए', 'e', 'எ'], [4, 'घ', 'gha', 'க'], [4, 'ट', 'ṭa', 'ட'], [4, 'थ', 'tha', 'த'], [4, 'फ', 'pha', 'ப'], [4, 'र', 'ra', 'ர'], [4, 'स', 'sa', 'ஸ'],
  [5, 'ओ', 'o', 'ஒ'], [5, 'च', 'cha', 'ச'], [5, 'ठ', 'ṭha', 'ட'], [5, 'द', 'da', 'த'], [5, 'ब', 'ba', 'ப'], [5, 'ल', 'la', 'ல'], [5, 'ह', 'ha', 'ஹ'],
].map(([anka, deva, roman, ta]) => ({ key: roman, anka, deva, roman, ta }));

/** Sun..Ketu additaments of BPHS ch.45 vv.35-36. */
const ADDITAMENT = Object.freeze({ Sun: 5, Moon: 2, Mars: 2, Mercury: 3, Jupiter: 5, Venus: 3, Saturn: 3, Rahu: 4, Ketu: 4 });

const SUB_STATES = Object.freeze({
  1: { key: 'drishti', ta: 'திருஷ்டி', en: 'Drishti' },
  2: { key: 'cheshta', ta: 'சேஷ்டை', en: 'Cheshta' },
  0: { key: 'vicheshta', ta: 'விசேஷ்டை', en: 'Vicheshta' },
});

/** The number of a sound by its key (the roman spelling), or null for a sound the table does not list. */
function ankaOf(key) {
  const s = SOUNDS.find((x) => x.key === key);
  return s ? s.anka : null;
}

/**
 * The sub-state of a planet's Shayanadi avastha (BPHS ch.45 vv.34-37).
 * @param avasthaIndex  1-12 (Sayana 1 ... Nidra 12)
 * @param anka          1-5, the number of the first sound of the name
 */
function shayanadiSubState(avasthaIndex, anka, planet) {
  if (!(avasthaIndex >= 1 && avasthaIndex <= 12) || !(anka >= 1 && anka <= 5) || !(planet in ADDITAMENT)) return null;
  const r = (avasthaIndex * avasthaIndex + anka) % 12;
  return SUB_STATES[(r + ADDITAMENT[planet]) % 3];
}

module.exports = { SOUNDS, ADDITAMENT, SUB_STATES, ankaOf, shayanadiSubState, SOURCES: [HORA_RATNAM, PVR, BPHS] };
