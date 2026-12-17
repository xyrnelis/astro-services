import { CHANNELS, PLANETS } from './channels.js';
import { channelByHouse, channelBySign } from './channel-relations.js';
import { channelConjunction, channelPlanetRole } from './channel-scoring-facts.js';
import { SIGN_NAMES } from './zodiac-signs.js';

/** Emit boundary causes independently; a full placement product is used only for steps 9/10. */
export function scoreChannelBoundaryAwards({ positions, natalPositions, memberships, profile, pair, award }) {
  const b = profile.boundaries;
  const r = profile.receptions;
  const moved = pair ? new Set(pair.planets) : null;
  for (const membership of memberships) {
    const { planetId, kind, id } = membership;
    const role = channelPlanetRole(planetId);
    const effective = { ...positions, [planetId]: {
      ...positions[planetId],
      ...(kind === 'sign' ? { sign: membership.addedSign } : { house: membership.addedHouse }),
    } };
    const emit = (source, target, step, subject, partner) => award(effective, source, target, step, subject, {
      partner, triggerIds: [id],
    });
    if (!moved || moved.has(planetId)) {
      if (kind === 'sign') {
        const target = channelBySign[membership.addedSign];
        if (!pair || r.signAwards) emit(role.channel, target, role.sign, planetId);
        if (b.step8 && (!pair || r.step8)) emit(target, role.channel, 8, planetId);
      } else {
        const target = channelByHouse[membership.addedHouse];
        if (!pair || r.houseAwards) emit(role.channel, target, role.house, planetId);
        if (b.step7 && (!pair || r.step7)) emit(target, role.channel, 7, planetId);
      }
    }
    if (kind !== 'sign' || pair && !r.conjunctions) continue;
    const sameChannel = channelBySign[membership.addedSign] === channelBySign[positions[planetId].sign];
    if (sameChannel && !b.sameSignConjunctions) continue;
    for (const partner of PLANETS) {
      if (partner === planetId || moved && !moved.has(planetId) && !moved.has(partner)
        || channelConjunction(positions[planetId], positions[partner], profile)
        || !channelConjunction(effective[planetId], effective[partner], profile)
        || pair && channelConjunction(natalPositions[planetId], natalPositions[partner], profile)) continue;
      const partnerRole = channelPlanetRole(partner);
      emit(role.channel, partnerRole.channel, role.conjunction, planetId, partner);
      emit(partnerRole.channel, role.channel, partnerRole.conjunction, partner, planetId);
    }
  }
  if (pair) return;

  for (const step of [9, 10]) {
    if (!(step === 9 ? profile.step9 : profile.step10)) continue;
    for (const source of CHANNELS) for (const planet of PLANETS) {
      const changes = memberships.filter(({ planetId }) => planetId === planet);
      if (!changes.length) continue;
      const signs = changes.filter(({ kind }) => kind === 'sign');
      const houses = changes.filter(({ kind }) => kind === 'house').sort((a, c) => a.addedHouse - c.addedHouse);
      signs.sort((a, c) => SIGN_NAMES.indexOf(a.addedSign) - SIGN_NAMES.indexOf(c.addedSign));
      for (const sign of signs.length ? signs : [null]) for (const house of houses.length ? houses : [null]) {
        const position = { ...positions[planet],
          sign: sign?.addedSign ?? positions[planet].sign, house: house?.addedHouse ?? positions[planet].house };
        if (!(step === 9 ? source.signs.includes(position.sign) : source.houses.includes(position.house))) continue;
        const triggerIds = changes.filter((change) => change === sign || change === house).map(({ id }) => id);
        award({ ...positions, [planet]: position }, source.id,
          step === 9 ? channelByHouse[position.house] : channelBySign[position.sign], step, planet, { triggerIds });
      }
    }
  }
}
