export const CHANNEL_RULES_VERSION = 1;

/**
 * @typedef {object} ChannelProfile
 * @property {number} rulesVersion
 * @property {boolean} crossSignConjunctions
 * @property {number} conjunctionOrb
 * @property {boolean} step9
 * @property {boolean} step10
 * @property {{ houses: boolean, houseOrb: number, signs: boolean, signOrb: number, step7: boolean, step8: boolean, sameHouseChannel: boolean, sameSignChannel: boolean, sameSignConjunctions: boolean }} boundaries
 * @property {{ enabled: boolean, signAwards: boolean, houseAwards: boolean, conjunctions: boolean, step7: boolean, step8: boolean, sameHouseChannel: boolean, sameSignChannel: boolean, sameSignConjunctions: boolean, boundaryPairs: boolean, postSignBoundaries: boolean, postHouseBoundaries: boolean }} receptions
 */
export const SCHOOL_CHANNEL_PROFILE = Object.freeze({
  rulesVersion: CHANNEL_RULES_VERSION,
  crossSignConjunctions: true,
  conjunctionOrb: 3,
  step9: false,
  step10: false,
  boundaries: Object.freeze({
    houses: true, houseOrb: 3, signs: false, signOrb: 1,
    step7: false, step8: false, sameHouseChannel: false, sameSignChannel: false,
    sameSignConjunctions: false,
  }),
  receptions: Object.freeze({
    enabled: true, signAwards: true, houseAwards: false, conjunctions: false,
    step7: false, step8: true, sameHouseChannel: false, sameSignChannel: true,
    sameSignConjunctions: false, boundaryPairs: false,
    postSignBoundaries: false, postHouseBoundaries: false,
  }),
});

/** @returns {ChannelProfile} */
export function createSchoolChannelProfile() {
  return structuredClone(SCHOOL_CHANNEL_PROFILE);
}

export function validateChannelProfile(profile) {
  if (profile?.rulesVersion !== CHANNEL_RULES_VERSION) throw new Error('Unsupported channel rules version.');
  for (const [group, template] of [[profile, SCHOOL_CHANNEL_PROFILE],
    [profile.boundaries, SCHOOL_CHANNEL_PROFILE.boundaries], [profile.receptions, SCHOOL_CHANNEL_PROFILE.receptions]]) {
    for (const [key, value] of Object.entries(template)) {
      if (typeof value === 'boolean' && typeof group?.[key] !== 'boolean') {
        throw new Error(`Invalid channel option: ${key}`);
      }
    }
  }
  for (const orb of [profile.conjunctionOrb, profile.boundaries.houseOrb, profile.boundaries.signOrb]) {
    if (!isChannelOrb(orb)) {
      throw new Error('Channel orbs must be between 0 and 15 degrees with at most one decimal place.');
    }
  }
}

export function isChannelOrb(value) {
  return Number.isFinite(value) && value >= 0 && value <= 15 && value === Math.round(value * 10) / 10;
}
