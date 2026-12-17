import { DISPLAY_PLANETS } from './channels.js';
import { channelByHouse, channelBySign } from './channel-relations.js';
import { SIGN_NAMES } from './zodiac-signs.js';

export const normalizeChannelLongitude = (value) => {
  const reduced = value % 360;
  return reduced < 0 ? reduced + 360 : reduced;
};

export function channelDistance(first, second) {
  const distance = Math.abs(normalizeChannelLongitude(first) - normalizeChannelLongitude(second));
  return Math.min(distance, 360 - distance);
}

export function isWithinChannelOrb(distanceDegrees, orb) {
  // Bound subtraction/wrap roundoff at the 360-degree scale; zero orbs stay exact.
  return distanceDegrees <= orb || orb > 0 && distanceDegrees - orb <= 2 * Number.EPSILON * 360;
}

function intervalEvidence(longitude, start, end, orb, house) {
  const distances = [channelDistance(longitude, start), channelDistance(longitude, end)];
  const distanceDegrees = Math.min(...distances);
  if (!isWithinChannelOrb(distanceDegrees, orb)) return null;
  const edges = [start, end].flatMap((value, index) => distances[index] === distanceDegrees
    ? [house === undefined ? { longitude: value } : { longitude: value, cuspHouse: index ? house % 12 + 1 : house }] : []);
  edges.sort((a, b) => house === undefined ? a.longitude - b.longitude : a.cuspHouse - b.cuspHouse);
  return { distanceDegrees, edges };
}

/** Profile-only memberships; fixed natal/Core detection never calls this function. */
export function findChannelMemberships(positions, cusps, profile, receptionId) {
  const b = profile.boundaries;
  if (receptionId && !profile.receptions.enabled) return [];
  const memberships = [];
  for (const planetId of DISPLAY_PLANETS) {
    const { longitude, sign, house } = positions[planetId];
    const before = { longitude, sign, house };
    const add = (kind, added, evidence) => memberships.push({
      id: `${receptionId ?? 'natal'}/${planetId}:${kind}:${added}`,
      planetId, ...(receptionId ? { receptionId } : {}), before, kind,
      ...(kind === 'sign' ? { addedSign: added } : { addedHouse: added }), ...evidence,
    });
    if (b.signs && (!receptionId || profile.receptions.postSignBoundaries)) {
      SIGN_NAMES.forEach((added, index) => {
        if (added === sign || !b.sameSignChannel && channelBySign[added] === channelBySign[sign]) return;
        const evidence = intervalEvidence(longitude, index * 30, (index + 1) * 30 % 360, b.signOrb);
        if (evidence) add('sign', added, evidence);
      });
    }
    if (b.houses && (!receptionId || profile.receptions.postHouseBoundaries)) {
      const houses = [];
      cusps.forEach((start, index) => {
        const added = index + 1;
        if (added === house || !b.sameHouseChannel && channelByHouse[added] === channelByHouse[house]) return;
        const evidence = intervalEvidence(longitude, start, cusps[(index + 1) % 12], b.houseOrb, added);
        if (evidence) houses.push({ added, evidence });
      });
      houses.sort((a, c) => a.evidence.edges[0].cuspHouse - c.evidence.edges[0].cuspHouse || a.added - c.added);
      for (const { added, evidence } of houses) add('house', added, evidence);
    }
  }
  return memberships;
}
