import { SIGN_NAMES } from '../../src/lib/calculation/domain/zodiac-signs.js';
import { createSchoolChannelProfile } from '../../src/lib/calculation/domain/channel-profile.js';

export function channelProfile({ boundaries, receptions, ...base } = {}) {
  const school = createSchoolChannelProfile();
  // Keep scoring fixtures independent of changes to the school preset.
  return { ...school, conjunctionOrb: 5, step9: true, step10: true, ...base,
    boundaries: { ...school.boundaries, houseOrb: 5, step7: true, step8: true, sameHouseChannel: true, sameSignChannel: true, ...boundaries },
    receptions: { ...school.receptions, ...receptions } };
}

// UC-06 comparison inputs only; this is not a selectable runtime preset.
export function compatibilityProfile(receptionKey, boundaryKey) {
  const options = (key) => ({
    enabled: key !== null, step7: key?.[0] === '1', step8: key?.[0] === '1',
    sameHouseChannel: key?.[1] === '1', sameSignChannel: key?.[2] === '1', sameSignConjunctions: key?.[3] === '1',
  });
  const boundaryOptions = options(boundaryKey);
  delete boundaryOptions.enabled;
  return channelProfile({
    crossSignConjunctions: false, step9: false, step10: false,
    boundaries: { ...boundaryOptions, signs: boundaryKey !== null, houses: boundaryKey !== null, signOrb: 3, houseOrb: 1.5 },
    receptions: { ...options(receptionKey), signAwards: true, houseAwards: true, conjunctions: true,
      boundaryPairs: true, postSignBoundaries: true, postHouseBoundaries: true },
  });
}

export function chartFacts(chart, chartRevision = 'fixture') {
  return { ...chart, chartRevision };
}

// Older reference fixtures define placements only. Synthetic sign centres isolate
// their eight scoring rules; these coordinates are not astronomy evidence.
export function placementChart(placements) {
  return chartFacts({
    houseSystem: 'placidus',
    cusps: Array.from({ length: 12 }, (_, index) => index * 30),
    positions: Object.fromEntries(Object.entries(placements).map(([planet, position]) => [planet, {
      ...position, longitude: SIGN_NAMES.indexOf(position.sign) * 30 + 15,
    }])),
  });
}
