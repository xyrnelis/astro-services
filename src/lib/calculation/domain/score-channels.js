import { CHANNELS, PLANETS } from './channels.js';
import { channelByHouse, channelByPlanet, channelBySign, channelIndexById } from './channel-relations.js';
import { buildRankingSnapshot, visitChannelAwards } from './calculate-channels.js';
import { findReceptionLists } from './find-receptions.js';
import { findChannelMemberships, channelDistance, normalizeChannelLongitude } from './channel-memberships.js';
import { validateChannelProfile } from './channel-profile.js';
import { channelConjunction, channelPlanetRole, positionFacts } from './channel-scoring-facts.js';
import { scoreChannelBoundaryAwards } from './score-channel-boundaries.js';

function chartInputs(chartFacts) {
  if (!['string', 'number'].includes(typeof chartFacts.chartRevision)
    || typeof chartFacts.chartRevision === 'number' && !Number.isFinite(chartFacts.chartRevision)
    || !['placidus', 'whole-sign-sun'].includes(chartFacts.houseSystem)) throw new Error('Invalid channel chart identity.');
  const positions = Object.fromEntries(PLANETS.map((planet) => {
    const position = chartFacts.positions?.[planet];
    if (!position || !Object.hasOwn(channelBySign, position.sign) || !Number.isInteger(position.house) || !Object.hasOwn(channelByHouse, position.house)
      || !Number.isFinite(position.longitude)) throw new Error(`Некорректное положение объекта: ${planet}`);
    return [planet, { longitude: normalizeChannelLongitude(position.longitude), sign: position.sign, house: position.house }];
  }));
  const cusps = chartFacts.cusps;
  if (!Array.isArray(cusps) || cusps.length !== 12 || Array.from(cusps).some((cusp) => !Number.isFinite(cusp))) {
    throw new Error('Некорректные куспиды домов.');
  }
  const normalized = cusps.map(normalizeChannelLongitude);
  let wraps = 0;
  normalized.forEach((value, index) => {
    const next = normalized[(index + 1) % 12];
    if (value === next) throw new Error('Куспиды должны быть различны.');
    if (next < value) wraps += 1;
  });
  if (wraps !== 1) throw new Error('Куспиды должны следовать зодиакальному порядку.');
  return { positions, cusps: normalized };
}

function receptionAwards(positions, virtual, pair, profile, award) {
  const r = profile.receptions;
  const moved = new Set(pair.planets);
  for (const planet of pair.planets) {
    const before = positions[planet];
    const after = virtual[planet];
    const role = channelPlanetRole(planet);
    const signChanged = before.sign !== after.sign
      && (channelBySign[before.sign] !== channelBySign[after.sign] || r.sameSignChannel);
    const houseChanged = channelByHouse[before.house] !== channelByHouse[after.house] || r.sameHouseChannel;
    if (signChanged && r.signAwards) award(virtual, role.channel, channelBySign[after.sign], role.sign, planet);
    if (houseChanged && r.houseAwards) award(virtual, role.channel, channelByHouse[after.house], role.house, planet);
    if (houseChanged && r.step7) award(virtual, channelByHouse[after.house], role.channel, 7, planet);
    if (signChanged && r.step8) award(virtual, channelBySign[after.sign], role.channel, 8, planet);
  }
  if (!r.conjunctions) return;
  for (let leftIndex = 0; leftIndex < PLANETS.length; leftIndex += 1) {
    for (const right of PLANETS.slice(leftIndex + 1)) {
      const left = PLANETS[leftIndex];
      const exchanged = [left, right].filter((planet) => moved.has(planet));
      if (!exchanged.length || channelConjunction(positions[left], positions[right], profile)
        || !channelConjunction(virtual[left], virtual[right], profile)) continue;
      const sameChannelExchange = exchanged.every((planet) => positions[planet].sign !== virtual[planet].sign
        && channelBySign[positions[planet].sign] === channelBySign[virtual[planet].sign]);
      if (sameChannelExchange && (!r.sameSignChannel || !r.sameSignConjunctions)) continue;
      for (const [subject, partner] of [[left, right], [right, left]]) {
        const role = channelPlanetRole(subject);
        award(virtual, role.channel, channelByPlanet[partner], role.conjunction, subject, { partner });
      }
    }
  }
}

const emptyScore = () => ({ base: 0, boundary: 0, reception: 0, total: 0 });

/**
 * One pure selected-profile calculation; does not invoke astronomy or fixed/Core detection.
 * @param {import('./channel-selected-result.js').ChartFacts} chartFacts
 * @param {import('./channel-profile.js').ChannelProfile} savedProfile
 * @returns {import('./channel-selected-result.js').SelectedChannelResult}
 */
export function scoreChannels(chartFacts, savedProfile) {
  validateChannelProfile(savedProfile);
  const { positions, cusps } = chartInputs(chartFacts);
  const profile = structuredClone(savedProfile);
  const events = [];
  const seen = new Set();
  const matrix = CHANNELS.map(() => CHANNELS.map(emptyScore));
  const rowTotals = CHANNELS.map(emptyScore);
  const overallScore = emptyScore();
  const detailIndex = { bySource: CHANNELS.map(() => []), byCell: CHANNELS.map(() => CHANNELS.map(() => [])) };
  const memberships = findChannelMemberships(positions, cusps, profile);
  const receptionGroups = [];
  const groupById = new Map();
  const emitter = (phase, receptionId) => (effective, sourceChannel, targetChannel, step, sourcePlanet, {
    partner, triggerIds = [],
  } = {}) => {
    const subject = positionFacts(effective[sourcePlanet]);
    const facts = { subject };
    if (partner) Object.assign(facts, {
      partner: { planetId: partner, ...positionFacts(effective[partner]) },
      conjunctionKind: subject.sign === effective[partner].sign ? 'full-sign' : 'cross-sign',
      distanceDegrees: channelDistance(subject.longitude, effective[partner].longitude),
    });
    const sourceIndex = channelIndexById[sourceChannel];
    const targetIndex = channelIndexById[targetChannel];
    // Omitted fields derive from these values; nested arrays keep identities unambiguous.
    const identity = JSON.stringify([
      sourceIndex, targetIndex, step, phase, sourcePlanet, receptionId ?? null,
      [subject.longitude, subject.sign, subject.house],
      partner ? [partner, facts.partner.longitude, facts.partner.sign, facts.partner.house] : null,
      triggerIds,
    ]);
    if (seen.has(identity)) return;
    seen.add(identity);
    const event = { sourceChannel, targetChannel, sourceIndex, targetIndex, step, points: 1,
      phase, sourcePlanet, facts, ...(receptionId ? { receptionId } : {}), triggerIds };
    const index = events.length;
    events.push(event);
    detailIndex.bySource[sourceIndex].push(index);
    detailIndex.byCell[sourceIndex][targetIndex].push(index);
    const bucket = phase === 'natal' ? 'base' : phase === 'reception' ? 'reception' : 'boundary';
    for (const score of [matrix[sourceIndex][targetIndex], rowTotals[sourceIndex], overallScore]) {
      score[bucket] += 1;
      score.total += 1;
    }
    if (receptionId) groupById.get(receptionId)[phase === 'reception' ? 'eventIndexes' : 'boundaryEventIndexes'].push(index);
  };

  const natalAward = emitter('natal');
  visitChannelAwards(positions, (source, target, step, fields) => natalAward(
    positions, source.id, target, step, fields.sourcePlanet, { partner: fields.matchedPlanet },
  ), { step9: profile.step9, step10: profile.step10, isConjunction: (left, right) => channelConjunction(left, right, profile) });
  scoreChannelBoundaryAwards({ positions, natalPositions: positions, memberships, profile,
    award: emitter('natal-boundary') });

  if (profile.receptions.enabled) {
    const lists = findReceptionLists(positions, profile.receptions.boundaryPairs ? memberships : []);
    const instances = [...lists.receptions, ...lists.boundaryReceptions];
    const exchanges = instances.map((pair) => {
      const [first, second] = pair.planets;
      const virtual = { ...positions, [first]: positions[second], [second]: positions[first] };
      const group = {
        id: pair.id, pairId: pair.pairId ?? pair.id, planets: [...pair.planets],
        qualifyingSigns: pair.signs ? [...pair.signs] : pair.planets.map((planet) => positions[planet].sign),
        qualifyingTriggerIds: (pair.triggerIds ?? []).map((id) => `natal/${id}`),
        receivedPositions: Object.fromEntries(pair.planets.map((planet) => [planet, positionFacts(virtual[planet])])),
        affectedSourceChannels: [], eventIndexes: [], boundaryEventIndexes: [],
      };
      receptionGroups.push(group);
      groupById.set(pair.id, group);
      return { pair, virtual };
    });
    for (const { pair, virtual } of exchanges) receptionAwards(positions, virtual, pair, profile, emitter('reception', pair.id));
    for (const { pair, virtual } of exchanges) {
      const receivedMemberships = findChannelMemberships(virtual, cusps, profile, pair.id);
      memberships.push(...receivedMemberships);
      scoreChannelBoundaryAwards({ positions: virtual, natalPositions: positions, memberships: receivedMemberships,
        profile, pair, award: emitter('post-exchange-boundary', pair.id) });
    }
    for (const group of receptionGroups) {
      const sources = new Set([...group.eventIndexes, ...group.boundaryEventIndexes].map((index) => events[index].sourceChannel));
      group.affectedSourceChannels = CHANNELS.filter(({ id }) => sources.has(id)).map(({ id }) => id);
    }
  }
  const totals = matrix.map((row) => row.map(({ total }) => total));
  const ranking = buildRankingSnapshot(totals, rowTotals.map(({ total }) => total));
  return {
    chartRevision: chartFacts.chartRevision, rulesVersion: profile.rulesVersion, savedSettings: profile,
    events, memberships, receptionGroups, matrix, rowTotals, overallScore,
    rowLeaders: ranking.rowHighlights.map(({ entries }) => entries.filter(({ level }) => level === 'highest').map(({ targetChannel }) => targetChannel)),
    globalTopByTotal: ranking.globalLeaders,
    isSymmetric: totals.every((row, i) => row.every((value, j) => value === totals[j][i])), ranking, detailIndex,
  };
}
