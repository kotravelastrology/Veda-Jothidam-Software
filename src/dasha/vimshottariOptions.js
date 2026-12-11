const { planetLongitude } = require('../ephemeris/siderealPositions');

/**
 * The options buildVimshottariDasha takes for a given depth and the settings' Dasha Options ({ yearDays, balance }; none = the
 * engine's 365.25 days by degree). "By time" needs the Moon's longitude at any moment, so it is supplied here (synchronous, like
 * the chart calculation it follows).
 * @param {number} depth
 * @param {{ yearDays: number, balance: 'degree'|'time' } | null | undefined} dashaOptions
 * @param {string} ayanamsha
 */
function vimshottariOptions(depth, dashaOptions, ayanamsha) {
  if (!dashaOptions) return { depth };
  return {
    depth,
    yearDays: dashaOptions.yearDays,
    balance: dashaOptions.balance,
    moonLongitudeAt: (/** @type {number} */ jd) => planetLongitude(jd, 'Moon', ayanamsha),
  };
}

module.exports = { vimshottariOptions };
