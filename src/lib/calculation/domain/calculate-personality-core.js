import { DISPLAY_PLANETS } from './channels.js';
import { rulersBySign } from './channel-relations.js';
import { SIGN_NAMES } from './zodiac-signs.js';
import { findBoundaryMemberships } from './find-boundary-memberships.js';
import { findReceptionLists } from './find-receptions.js';

const MAJOR_RULER_BY_SIGN = {
  Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon',
  Leo: 'Sun', Virgo: 'Mercury', Libra: 'Venus', Scorpio: 'Pluto',
  Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Uranus', Pisces: 'Neptune',
};

function validateChart({ positions, cusps, houseSystem }) {
  if (!['placidus', 'whole-sign-sun'].includes(houseSystem)
    || !Array.isArray(cusps) || cusps.length !== 12 || cusps.some((cusp) => !Number.isFinite(cusp))) {
    throw new Error('Personality Core requires a supported house system and twelve finite cusps.');
  }
  for (const planet of DISPLAY_PLANETS) {
    const position = positions?.[planet];
    if (!position || !SIGN_NAMES.includes(position.sign) || !Number.isFinite(position.longitude)
      || !Number.isInteger(position.house) || position.house < 1 || position.house > 12) {
      throw new Error(`Invalid Personality Core position: ${planet}.`);
    }
  }
}

function occurrenceKey({ rule, planetId, anchor = '' }) {
  return `${rule}:${planetId}:${anchor}`;
}

function originalOccurrences(positions, chart, dual) {
  const occurrences = [];
  const add = (rule, planetId, anchor) => occurrences.push({ rule, planetId, ...(anchor ? { anchor } : {}) });
  const rulers = (sign) => dual ? rulersBySign[sign] : [MAJOR_RULER_BY_SIGN[sign]];
  const conjunctions = (rule, anchor) => {
    for (const planet of DISPLAY_PLANETS) {
      if (planet !== anchor && positions[planet].sign === positions[anchor].sign) add(rule, planet, anchor);
    }
  };
  add('sun', 'Sun');
  conjunctions('sun-conjunction', 'Sun');
  for (const ruler of rulers(positions.Sun.sign)) {
    add('sun-ruler', ruler);
    conjunctions('ruler-conjunction', ruler);
  }
  if (chart.houseSystem === 'placidus') {
    const longitude = ((chart.cusps[0] % 360) + 360) % 360;
    for (const ruler of rulers(SIGN_NAMES[Math.floor(longitude / 30)])) add('house-ruler', ruler);
    for (const planet of DISPLAY_PLANETS) {
      if (positions[planet].house === 1) add('house-occupant', planet);
    }
  }
  return occurrences;
}

function summarize(occurrences) {
  const counts = new Map();
  for (const { planetId } of occurrences) counts.set(planetId, (counts.get(planetId) ?? 0) + 1);
  return DISPLAY_PLANETS.filter((planet) => counts.has(planet))
    .map((planetId) => ({ planetId, count: counts.get(planetId) }))
    .sort((first, second) => second.count - first.count);
}

function receptionExplanation(chart, pair) {
  const signs = pair.signs ?? pair.planets.map((planet) => chart.positions[planet].sign);
  return {
    planets: [...pair.planets], signs: [...signs],
    boundaries: pair.planets.flatMap((planetId, index) => (
      chart.positions[planetId].sign !== signs[index]
        ? [{ planetId, kind: 'sign', from: chart.positions[planetId].sign, to: signs[index] }] : []
    )),
  };
}

function boundaryConfigurations(positions, memberships) {
  const groups = new Map();
  for (const membership of memberships) {
    const group = groups.get(membership.planetId) ?? { signs: new Set(), houses: new Set() };
    if (membership.kind === 'sign') group.signs.add(membership.addedSign);
    else if (membership.kind === 'house') group.houses.add(membership.addedHouse);
    groups.set(membership.planetId, group);
  }
  const configurations = [];
  for (const [planet, group] of groups) {
    const natal = positions[planet];
    for (const sign of group.signs.size ? group.signs : [natal.sign]) {
      for (const house of group.houses.size ? group.houses : [natal.house]) {
        const signTrigger = sign !== natal.sign ? `${planet}:sign:${sign}` : null;
        const houseTrigger = house !== natal.house ? `${planet}:house:${house}` : null;
        configurations.push({
          positions: { ...positions, [planet]: { ...natal, sign, house } },
          signTrigger, houseTrigger, id: [signTrigger, houseTrigger].filter(Boolean).join('|'),
          changes: [
            ...(signTrigger ? [{ planetId: planet, kind: 'sign', from: natal.sign, to: sign }] : []),
            ...(houseTrigger ? [{ planetId: planet, kind: 'house', from: natal.house, to: house }] : []),
          ],
        });
      }
    }
  }
  return configurations;
}

function supplementalOccurrences(chart, original, memberships, receptions, boundaryReceptions, dual, boundaries, reception) {
  const originalKeys = new Set(original.map(occurrenceKey));
  const natalPlacements = boundaries ? boundaryConfigurations(chart.positions, memberships) : [];
  const natalKeysByPlacement = new Map(natalPlacements.map((placement) => [
    placement.id, originalOccurrences(placement.positions, chart, dual).map(occurrenceKey),
  ]));
  const events = new Map();
  const addConfiguration = (positions, phase, configurationId, excluded, receptionId, placement, receptionContext) => {
    for (const reason of originalOccurrences(positions, chart, dual)) {
      const key = occurrenceKey(reason);
      if (originalKeys.has(key) || excluded?.has(key)) continue;
      // A sign fact shared by multiple nearby house cusps is counted only once.
      const triggerId = placement
        ? (reason.rule.startsWith('house-') ? placement.houseTrigger : placement.signTrigger) ?? placement.id
        : configurationId;
      const identity = `${phase}:${receptionId ?? ''}:${triggerId}:${key}`;
      if (!events.has(identity)) events.set(identity, {
        ...reason, phase, configurationId, triggerId, ...(receptionId ? { receptionId } : {}),
        explanation: {
          planetSign: positions[reason.planetId].sign,
          planetHouse: positions[reason.planetId].house,
          ...(reason.anchor ? { anchorSign: positions[reason.anchor].sign } : {}),
          sunSign: positions.Sun.sign,
          firstHouseSign: SIGN_NAMES[Math.floor((((chart.cusps[0] % 360) + 360) % 360) / 30)],
          boundaryChanges: (placement?.changes ?? []).filter((change) => (
            change.kind === (reason.rule.startsWith('house-') ? 'house' : 'sign')
          )),
          ...(receptionContext ? { reception: receptionContext } : {}),
        },
      });
    }
  };
  if (boundaries) {
    for (const placement of natalPlacements) {
      addConfiguration(placement.positions, 'boundary', placement.id, null, null, placement);
    }
  }
  if (reception) {
    for (const pair of boundaries ? [...receptions, ...boundaryReceptions] : receptions) {
      const [first, second] = pair.planets;
      const virtual = { ...chart.positions, [first]: chart.positions[second], [second]: chart.positions[first] };
      const receptionContext = receptionExplanation(chart, pair);
      addConfiguration(virtual, 'reception', pair.id, null, pair.id, null, receptionContext);
      if (boundaries) {
        const exchangedKeys = new Set(originalOccurrences(virtual, chart, dual).map(occurrenceKey));
        for (const placement of boundaryConfigurations(virtual, findBoundaryMemberships(virtual, chart.cusps))) {
          // Unchanged stationary boundary reasons are already represented in the natal phase.
          const excluded = new Set(exchangedKeys);
          for (const key of natalKeysByPlacement.get(placement.id) ?? []) excluded.add(key);
          addConfiguration(placement.positions, 'combined', placement.id, excluded, pair.id, placement, receptionContext);
        }
      }
    }
  }
  return [...events.values()].sort((first, second) => {
    const key = (event) => `${event.phase}:${event.receptionId ?? ''}:${event.triggerId}:${occurrenceKey(event)}`;
    return key(first).localeCompare(key(second));
  });
}

/**
 * Pure prepared core results. Variant keys are three bits: dual rulers, boundaries, receptions.
 * Each variant retains separate original/supplemental ledgers and sorted planet counts.
 */
export function calculatePersonalityCore(chart, inputs = {}) {
  validateChart(chart);
  const memberships = inputs.memberships ?? findBoundaryMemberships(chart.positions, chart.cusps);
  const detected = inputs.receptions && inputs.boundaryReceptions ? inputs : findReceptionLists(chart.positions, memberships);
  const receptions = inputs.receptions ?? detected.receptions;
  const boundaryReceptions = inputs.boundaryReceptions ?? detected.boundaryReceptions;
  /** @type {Record<string, {
   *   original: ReturnType<typeof originalOccurrences>,
   *   supplemental: ReturnType<typeof supplementalOccurrences>,
   *   summary: ReturnType<typeof summarize>,
   *   supplementalSummary: ReturnType<typeof summarize>
   * }>} */
  const variants = {};
  for (const dual of [false, true]) {
    const original = originalOccurrences(chart.positions, chart, dual);
    const summary = summarize(original);
    for (const boundaries of [false, true]) for (const reception of [false, true]) {
      const supplemental = supplementalOccurrences(chart, original, memberships, receptions, boundaryReceptions, dual, boundaries, reception);
      const key = [dual, boundaries, reception].map(Number).join('');
      variants[key] = { original, supplemental, summary, supplementalSummary: summarize(supplemental) };
    }
  }
  return { variants };
}
