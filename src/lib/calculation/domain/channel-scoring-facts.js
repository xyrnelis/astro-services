import { CHANNELS } from './channels.js';
import { channelByPlanet, channelIndexById } from './channel-relations.js';
import { channelDistance, isWithinChannelOrb } from './channel-memberships.js';
import { SIGN_NAMES } from './zodiac-signs.js';

/** @param {import('./channel-selected-result.js').PositionFacts} position */
export function positionFacts({ longitude, sign, house }) {
  return { longitude, sign, house };
}

export function channelPlanetRole(planet) {
  const channel = channelByPlanet[planet];
  const primary = CHANNELS[channelIndexById[channel]].planets[0] === planet;
  return { channel, sign: primary ? 1 : 3, house: primary ? 2 : 4, conjunction: primary ? 5 : 6 };
}

export function channelConjunction(left, right, profile) {
  if (left.sign === right.sign) return true;
  const signsApart = Math.abs(SIGN_NAMES.indexOf(left.sign) - SIGN_NAMES.indexOf(right.sign));
  return profile.crossSignConjunctions && (signsApart === 1 || signsApart === 11)
    && isWithinChannelOrb(channelDistance(left.longitude, right.longitude), profile.conjunctionOrb);
}
