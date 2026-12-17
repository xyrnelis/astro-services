import { it } from 'node:test';
import assert from 'node:assert/strict';
import { CHANNELS, PLANETS } from '../src/lib/calculation/domain/channels.js';
import { SIGN_NAMES } from '../src/lib/calculation/domain/zodiac-signs.js';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { createSchoolChannelProfile, SCHOOL_CHANNEL_PROFILE, validateChannelProfile } from '../src/lib/calculation/domain/channel-profile.js';
import { findChannelMemberships } from '../src/lib/calculation/domain/channel-memberships.js';
import { channelConjunction } from '../src/lib/calculation/domain/channel-scoring-facts.js';
import { channelProfile, chartFacts, compatibilityProfile } from './fixtures/channel-profile.js';

// Sign/house-only cases isolate scoring; geometry cases provide explicit cusps/longitudes.
function chart(overrides = {}, cusps = Array.from({ length: 12 }, (_, i) => i * 30)) {
  const occupied = new Set(Object.values(overrides).map(({ sign, longitude }) => sign ?? SIGN_NAMES[Math.floor(longitude / 30)]));
  const spare = SIGN_NAMES.filter((sign) => !occupied.has(sign));
  const positions = Object.fromEntries(PLANETS.map((planet, index) => {
    const given = overrides[planet] ?? {};
    const sign = given.sign ?? (given.longitude === undefined ? spare[index % spare.length] : SIGN_NAMES[Math.floor(given.longitude / 30) % 12]);
    return [planet, { longitude: SIGN_NAMES.indexOf(sign) * 30 + 10, house: 3, ...given, sign }];
  }));
  return chartFacts({ positions, cusps, houseSystem: 'placidus' });
}
const natalOnly = () => channelProfile({ boundaries: { houses: false, signs: false }, receptions: { enabled: false } });
const subjectEvents = (result, planet, phase, steps) => result.events.filter((event) => event.sourcePlanet === planet
  && (!phase || event.phase === phase) && (!steps || steps.includes(event.step)));
const signature = ({ sourceChannel, targetChannel, step }) => `${sourceChannel}:${step}:${targetChannel}`;
const membershipValues = (facts, profile, planet, kind) => findChannelMemberships(facts.positions, facts.cusps, profile)
  .filter((entry) => entry.planetId === planet && entry.kind === kind).map((entry) => entry.addedSign ?? entry.addedHouse);

it('provides an independent school profile with all approved defaults and validates orb precision', () => {
  const profile = createSchoolChannelProfile();
  assert.deepEqual(profile, SCHOOL_CHANNEL_PROFILE);
  assert.equal(profile.crossSignConjunctions, true);
  assert.equal(profile.conjunctionOrb, 3);
  assert.equal(profile.step9 || profile.step10, false);
  assert.equal(profile.boundaries.step7 || profile.boundaries.step8 || profile.boundaries.sameHouseChannel || profile.boundaries.sameSignChannel, false);
  assert.equal(profile.boundaries.houseOrb, 3);
  assert.equal(profile.boundaries.signOrb, 1);
  assert.equal(profile.boundaries.signs, false);
  assert.equal(profile.receptions.houseAwards || profile.receptions.conjunctions || profile.receptions.step7, false);
  assert.equal(profile.receptions.signAwards && profile.receptions.step8 && profile.receptions.sameSignChannel, true);
  profile.boundaries.houseOrb = 7;
  assert.equal(createSchoolChannelProfile().boundaries.houseOrb, 3);
  for (const path of ['conjunctionOrb', 'houseOrb', 'signOrb']) {
    for (const value of [0, 0.1, 1.5, 15, -1, 15.1, NaN, Infinity, 1.55, 1.500000000001]) {
      const candidate = createSchoolChannelProfile();
      (path === 'conjunctionOrb' ? candidate : candidate.boundaries)[path] = value;
      if ([0, 0.1, 1.5, 15].includes(value)) assert.doesNotThrow(() => validateChannelProfile(candidate));
      else assert.throws(() => validateChannelProfile(candidate));
    }
  }
});

it('adds independent natal steps 9/10 with correct source/target and unchanged original rules', () => {
  const facts = chart({ Sun: { sign: 'Capricorn', house: 8 }, Mercury: { sign: 'Capricorn', house: 8 },
    Venus: { sign: 'Capricorn', house: 10 }, Mars: { sign: 'Pisces', house: 11 } });
  const profile = natalOnly();
  const result = scoreChannels(facts, profile);
  for (const planet of ['Sun', 'Mercury']) {
    assert.deepEqual(subjectEvents(result, planet, 'natal', [9]).map(signature), ['saturn:9:mars']);
  }
  assert.deepEqual(subjectEvents(result, 'Venus', 'natal', [7, 8, 9, 10]).map(signature),
    ['saturn:7:venus', 'saturn:8:venus', 'saturn:9:saturn', 'saturn:10:saturn']);
  assert.deepEqual(subjectEvents(result, 'Mars', 'natal', [10]).map(signature), ['saturn:10:jupiter']);
  profile.step9 = false;
  assert.deepEqual(scoreChannels(facts, profile).events, result.events.filter(({ step }) => step !== 9));
});

it('uses one conjunction predicate for full signs, adjacent signs, inclusive orbs and wraparound', () => {
  const profile = channelProfile({ conjunctionOrb: 5 });
  for (const [left, right, expected] of [[28, 32, true], [27, 32, true], [27, 33, false], [358, 2, true], [2, 28, true], [0, 60, false]]) {
    const position = (longitude) => ({ longitude, sign: SIGN_NAMES[Math.floor(longitude / 30)], house: 1 });
    assert.equal(channelConjunction(position(left), position(right), profile), expected, `${left}/${right}`);
  }
  const facts = chart({ Mars: { longitude: 29 }, Venus: { longitude: 31 } });
  const cross = scoreChannels(facts, natalOnly());
  assert.equal(cross.events.filter(({ facts }) => facts.partner
    && ['Mars', 'Venus'].includes(facts.partner.planetId) && facts.conjunctionKind === 'cross-sign').length, 2);
  assert.equal(subjectEvents(scoreChannels(facts, { ...natalOnly(), crossSignConjunctions: false }), 'Mars', 'natal', [5]).some(({ facts }) => facts.partner.planetId === 'Venus'), false);
});

it('includes decimal conjunction thresholds without rounding placements or admitting outside pairs', () => {
  const profile = channelProfile({ conjunctionOrb: 0.2 });
  const position = (longitude) => ({ longitude, sign: SIGN_NAMES[Math.floor(longitude / 30)], house: 1 });
  for (const [left, right] of [[29.9, 30.1], [329.9, 330.1], [359.9, 0.1]]) {
    assert.equal(channelConjunction(position(left), position(right), profile), true, `${left}/${right}`);
    assert.equal(channelConjunction(position(right), position(left), profile), true);
    const outside = left - 1e-10;
    assert.equal(channelConjunction(position(outside), position(right), profile), false);
  }
  profile.conjunctionOrb = 0;
  assert.equal(channelConjunction(position(30 - 1e-14), position(30), profile), false);
});

it('includes decimal sign and house thresholds while retaining exact evidence and excluding outside placements', () => {
  const profile = channelProfile({ boundaries: { signs: true, signOrb: 0.1, houseOrb: 0.1,
    sameSignChannel: true, sameHouseChannel: true } });
  for (const [longitude, addedSign, house, addedHouse, outsideDirection] of [
    [29.9, 'Taurus', 1, 2, -1], [30.1, 'Aries', 2, 1, 1], [329.9, 'Pisces', 11, 12, -1],
    [330.1, 'Aquarius', 12, 11, 1], [359.9, 'Aries', 12, 1, -1], [0.1, 'Pisces', 1, 12, 1],
  ]) {
    const facts = chart({ Mars: { longitude, house } });
    const memberships = findChannelMemberships(facts.positions, facts.cusps, profile).filter(({ planetId }) => planetId === 'Mars');
    assert.deepEqual(memberships.map(({ kind, addedSign, addedHouse }) => [kind, addedSign ?? addedHouse]),
      [['sign', addedSign], ['house', addedHouse]], String(longitude));
    assert.ok(memberships.every(({ before }) => before.longitude === longitude));
    const outside = longitude + outsideDirection * 1e-10;
    assert.deepEqual(findChannelMemberships(chart({ Mars: { longitude: outside, house } }).positions, facts.cusps, profile)
      .filter(({ planetId }) => planetId === 'Mars'), []);
    assert.equal(facts.positions.Mars.longitude, longitude);
  }
  profile.boundaries.signOrb = profile.boundaries.houseOrb = 0;
  const facts = chart({ Mars: { longitude: 30 - 1e-14, house: 1 } });
  assert.deepEqual(findChannelMemberships(facts.positions, facts.cusps, profile).filter(({ planetId }) => planetId === 'Mars'), []);
});

it('enumerates sign intervals at exact thresholds, 15-degree midpoints, zero orb and wrap', () => {
  const profile = channelProfile({ boundaries: { signs: true, houses: false, signOrb: 3, sameSignChannel: true } });
  for (const [longitude, expected] of [[3 + 1 / 3600, []], [3, ['Pisces']], [0, ['Pisces']], [27 - 1 / 3600, []], [27, ['Taurus']], [359.99, ['Aries']], [360, ['Pisces']]]) {
    assert.deepEqual(membershipValues(chart({ Mars: { longitude } }), profile, 'Mars', 'sign'), expected);
  }
  profile.boundaries.signOrb = 15;
  for (const [longitude, expected] of [[15, ['Taurus', 'Pisces']], [15 - 1 / 3600, ['Pisces']], [15 + 1 / 3600, ['Taurus']]]) {
    assert.deepEqual(membershipValues(chart({ Mars: { longitude } }), profile, 'Mars', 'sign'), expected);
  }
  profile.boundaries.signOrb = 0;
  assert.deepEqual(membershipValues(chart({ Mars: { longitude: 0 } }), profile, 'Mars', 'sign'), ['Pisces']);
});

it('includes every nearby house interval once, exact cusp neighbours and wrapped intervals', () => {
  const profile = channelProfile({ boundaries: { signs: false, houseOrb: 5 } });
  const cusps = [0, 30, 60, 96, 100, 102, 104, 110, 180, 240, 280, 320];
  const facts = chart({ Mars: { longitude: 101, house: 5 } }, cusps);
  assert.deepEqual(membershipValues(facts, profile, 'Mars', 'house').sort((a, b) => a - b), [3, 4, 6, 7]);
  const wrapped = chart({ Mars: { longitude: 359, house: 5 } }, cusps.map((cusp) => (cusp + 258) % 360));
  assert.deepEqual(membershipValues(wrapped, profile, 'Mars', 'house').sort((a, b) => a - b), [3, 4, 6, 7]);
  profile.boundaries.houseOrb = 0;
  assert.deepEqual(membershipValues(chart({ Mars: { longitude: 100, house: 5 } }, cusps), profile, 'Mars', 'house'), [4]);
  profile.boundaries.houseOrb = 1.5;
  for (const [longitude, house, expected] of [[98.5, 4, [5]], [98.5 - 1 / 3600, 4, []]]) {
    assert.deepEqual(membershipValues(chart({ Mars: { longitude, house } }, [0, 30, 60, 90, 100, 130, 160, 190, 220, 250, 280, 310]), profile, 'Mars', 'house'), expected);
  }
});

it('uses only added sign/house products for steps 9/10 and retains individual step 1–8 causes', () => {
  const facts = chart({ Mars: { longitude: 29, house: 7 }, Venus: { longitude: 35, house: 9 } }, [210, 240, 270, 300, 330, 350, 10, 30, 32, 90, 120, 180]);
  const profile = channelProfile({ boundaries: { signs: true, signOrb: 1 }, receptions: { enabled: false } });
  const result = scoreChannels(facts, profile);
  const additions = subjectEvents(result, 'Mars', 'natal-boundary', [9, 10]);
  assert.deepEqual(additions.map(signature), ['venus:9:mars', 'venus:9:jupiter', 'mars:10:venus', 'jupiter:10:venus']);
  assert.ok(additions.every(({ triggerIds, facts }) => triggerIds.length === 2 && facts.subject.sign === 'Taurus' && [8, 9].includes(facts.subject.house)));
  assert.equal(subjectEvents(result, 'Mars', 'natal-boundary', [1]).length, 1);
  assert.equal(subjectEvents(result, 'Mars', 'natal-boundary', [2]).length, 2);
  assert.equal(subjectEvents(result, 'Mars', 'natal-boundary', [5]).filter(({ facts }) => facts.partner.planetId === 'Venus').length, 1);
  profile.boundaries.signs = false;
  assert.ok(subjectEvents(scoreChannels(facts, profile), 'Mars', 'natal-boundary', [9, 10]).every(({ facts }) => facts.subject.sign === 'Aries'));
  profile.boundaries.signs = true;
  profile.boundaries.houses = false;
  assert.ok(subjectEvents(scoreChannels(facts, profile), 'Mars', 'natal-boundary', [9, 10]).every(({ facts }) => facts.subject.house === 7));
});

it('filters same-owner memberships before combining them, without suppressing the other dimension', () => {
  const facts = chart({ Venus: { longitude: 299, house: 10 } }, [20, 50, 80, 110, 140, 170, 200, 230, 260, 290, 300, 350]);
  const profile = channelProfile({ boundaries: { signs: true }, receptions: { enabled: false } });
  const extra = () => subjectEvents(scoreChannels(facts, profile), 'Venus', 'natal-boundary', [9, 10]);
  assert.equal(extra().length, 2);
  assert.ok(extra().every(({ facts, triggerIds }) => facts.subject.sign === 'Aquarius' && facts.subject.house === 11 && triggerIds.length === 2));
  profile.boundaries.sameSignChannel = false;
  assert.equal(extra().length, 2);
  assert.ok(extra().every(({ facts, triggerIds }) => facts.subject.sign === 'Capricorn' && facts.subject.house === 11 && triggerIds.length === 1));
  profile.boundaries.sameSignChannel = true;
  profile.boundaries.sameHouseChannel = false;
  assert.equal(extra().length, 2);
  assert.ok(extra().every(({ facts }) => facts.subject.sign === 'Aquarius' && facts.subject.house === 10));
  profile.boundaries.sameSignChannel = false;
  assert.deepEqual(extra(), []);
});

it('preserves independent directed boundary triggers and suppresses already qualifying conjunctions', () => {
  const facts = chart({ Mars: { longitude: 29 }, Venus: { longitude: 31 } });
  const profile = channelProfile({ boundaries: { signs: true, houses: false, signOrb: 1 }, receptions: { enabled: false } });
  const pairEvents = (result) => result.events.filter(({ phase, sourcePlanet, facts }) => phase === 'natal-boundary'
    && ['Mars', 'Venus'].includes(sourcePlanet) && ['Mars', 'Venus'].includes(facts.partner?.planetId));
  assert.deepEqual(pairEvents(scoreChannels(facts, profile)), []);
  profile.crossSignConjunctions = false;
  const events = pairEvents(scoreChannels(facts, profile));
  assert.equal(events.length, 4);
  assert.equal(new Set(events.map(({ triggerIds }) => triggerIds[0])).size, 2);
  assert.ok(events.every(({ facts }) => facts.conjunctionKind === 'full-sign' && facts.distanceDegrees === 2));
});

it('honours school reception gates and keeps steps 9/10 outside reception phases', () => {
  const facts = chart({ Mars: { sign: 'Aries', house: 7 }, Pluto: { sign: 'Scorpio', house: 7 } });
  const profile = channelProfile({ boundaries: { houses: false, signs: false } });
  const result = scoreChannels(facts, profile);
  const group = result.receptionGroups.find(({ id }) => id === 'Mars:Pluto');
  assert.deepEqual(group.eventIndexes.map((i) => signature(result.events[i])).sort(), ['mars:1:mars', 'mars:3:mars', 'mars:8:mars', 'mars:8:mars']);
  const all = scoreChannels(facts, compatibilityProfile('1111', '1111'));
  assert.ok(all.events.filter(({ phase }) => phase === 'reception' || phase === 'post-exchange-boundary').every(({ step }) => step <= 8));
  assert.ok(result.events.filter(({ phase }) => phase === 'reception').every(({ step }) => [1, 3, 8].includes(step)));
});

it('uses the same before/after conjunction test for received positions and keeps independent exchanges', () => {
  const facts = chart({ Venus: { longitude: 29 }, Mars: { longitude: 40 }, Jupiter: { longitude: 31 } });
  const profile = compatibilityProfile('1111', null);
  const conjunctions = (result) => result.events.filter(({ receptionId, sourcePlanet, facts }) => receptionId === 'Venus:Mars'
    && (facts.partner?.planetId === 'Jupiter' || facts.partner?.planetId === 'Venus' || facts.partner?.planetId === 'Mars')
    && ['Venus', 'Mars', 'Jupiter'].includes(sourcePlanet));
  profile.crossSignConjunctions = true;
  const on = conjunctions(scoreChannels(facts, profile));
  assert.equal(on.length, 0);
  profile.crossSignConjunctions = false;
  const off = conjunctions(scoreChannels(facts, profile));
  assert.equal(off.length, 2);
  assert.ok(off.every(({ sourcePlanet, facts }) => [sourcePlanet, facts.partner.planetId].includes('Venus')));
});

it('gates received house awards, stationary conjunctions and step 7 independently', () => {
  const facts = chart({ Mars: { sign: 'Libra', house: 6 }, Chiron: { sign: 'Scorpio', house: 7 },
    Jupiter: { sign: 'Scorpio', house: 7 }, Saturn: { sign: 'Libra', house: 7 } });
  const profile = channelProfile({ crossSignConjunctions: false, boundaries: { houses: false, signs: false } });
  const events = () => scoreChannels(facts, profile).events.filter(({ receptionId }) => receptionId === 'Mars:Chiron');
  assert.equal(events().length, 4);
  assert.ok(events().every(({ step }) => [1, 3, 8].includes(step)));
  profile.receptions.houseAwards = true;
  assert.equal(events().length, 6);
  profile.receptions.conjunctions = true;
  assert.equal(events().length, 10);
  assert.equal(events().filter(({ facts }) => facts.partner).length, 4);
  profile.receptions.step7 = true;
  assert.equal(events().length, 12);
  profile.receptions.houseAwards = false;
  assert.equal(events().filter(({ step }) => step === 7).length, 2);
  assert.equal(events().filter(({ step }) => step === 2 || step === 4).length, 0);
});

it('retains identical and different same-owner house repetitions under their own gates', () => {
  for (const [first, second, owner] of [[7, 7, 'venus'], [4, 5, 'luminaries']]) {
    const facts = chart({ Mars: { sign: 'Aries', house: first }, Pluto: { sign: 'Scorpio', house: second } });
    const profile = compatibilityProfile('1100', null);
    const houseEvents = () => scoreChannels(facts, profile).events.filter(({ receptionId, step }) => receptionId === 'Mars:Pluto' && [2, 4, 7].includes(step));
    assert.deepEqual(houseEvents().map(signature).sort(), [`mars:2:${owner}`, `mars:4:${owner}`, `${owner}:7:mars`, `${owner}:7:mars`].sort());
    profile.receptions.step7 = false;
    assert.equal(houseEvents().length, 2);
    profile.receptions.sameHouseChannel = false;
    assert.equal(houseEvents().length, 0);
  }
});

it('preserves ordinary awards when stationary boundary alternatives remove a conjunction', () => {
  const profile = compatibilityProfile('1111', '1111');
  profile.boundaries.houses = false;
  const facts = chart({ Mercury: { longitude: 35 }, Venus: { longitude: 65 }, Mars: { longitude: 59 } });
  const result = scoreChannels(facts, profile);
  const pairEvents = result.events.filter(({ receptionId, sourcePlanet, facts }) => receptionId === 'Mercury:Venus'
    && ['Venus', 'Mars'].includes(sourcePlanet) && ['Venus', 'Mars'].includes(facts.partner?.planetId));
  assert.equal(pairEvents.filter(({ phase }) => phase === 'reception').length, 2);
  assert.equal(pairEvents.filter(({ phase }) => phase === 'post-exchange-boundary').length, 0);
});

it('records received-context stationary triggers and requires both step-7/8 gates after exchange', () => {
  const profile = compatibilityProfile('1111', '1111');
  profile.boundaries.houses = false;
  const facts = chart({ Mercury: { longitude: 35 }, Venus: { longitude: 65 }, Mars: { longitude: 29 } });
  const result = scoreChannels(facts, profile);
  const pairEvents = result.events.filter(({ receptionId, phase, sourcePlanet, facts }) => receptionId === 'Mercury:Venus'
    && phase === 'post-exchange-boundary' && ['Venus', 'Mars'].includes(sourcePlanet)
    && ['Venus', 'Mars'].includes(facts.partner?.planetId));
  assert.equal(pairEvents.length, 2);
  for (const event of pairEvents) {
    assert.equal(event.triggerIds.length, 1);
    const membership = result.memberships.find(({ id }) => id === event.triggerIds[0]);
    assert.equal(membership.receptionId, 'Mercury:Venus');
    assert.equal(membership.planetId, 'Mars');
    assert.equal(membership.addedSign, 'Taurus');
    assert.equal(membership.before.longitude, 29);
  }
  assert.ok(result.memberships.some(({ id, receptionId, planetId }) => !receptionId && planetId === 'Mars' && id !== pairEvents[0].triggerIds[0]));
  for (const [crossSignConjunctions, expected] of [[true, 0], [false, 2]]) {
    profile.crossSignConjunctions = crossSignConjunctions;
    const threshold = chart({ Mercury: { longitude: 34 }, Venus: { longitude: 65 }, Mars: { longitude: 29 } });
    const events = scoreChannels(threshold, profile).events.filter(({ receptionId, phase, sourcePlanet, facts }) => receptionId === 'Mercury:Venus'
      && phase === 'post-exchange-boundary' && ['Venus', 'Mars'].includes(sourcePlanet) && ['Venus', 'Mars'].includes(facts.partner?.planetId));
    assert.equal(events.length, expected);
  }
  const received = chart({ Venus: { longitude: 29, house: 7 }, Mars: { longitude: 35, house: 7 } });
  for (const [boundary, reception, expected] of [[true, true, 1], [true, false, 0], [false, true, 0]]) {
    profile.boundaries.step8 = boundary;
    profile.receptions.step8 = reception;
    const events = scoreChannels(received, profile).events.filter(({ phase, receptionId, sourcePlanet, step }) => phase === 'post-exchange-boundary'
      && receptionId === 'Venus:Mars' && sourcePlanet === 'Mars' && step === 8);
    assert.equal(events.length, expected);
  }
  profile.receptions.postSignBoundaries = false;
  assert.equal(scoreChannels(received, profile).events.filter(({ phase }) => phase === 'post-exchange-boundary').length, 0);
  profile.boundaries.houses = true;
  profile.boundaries.signs = false;
  for (const [boundary, reception, expected] of [[true, true, 1], [true, false, 0], [false, true, 0]]) {
    profile.boundaries.step7 = boundary;
    profile.receptions.step7 = reception;
    const events = scoreChannels(chart({ Venus: { longitude: 29, house: 1 }, Mars: { longitude: 35, house: 2 } }), profile).events
      .filter(({ phase, receptionId, sourcePlanet, step }) => phase === 'post-exchange-boundary' && receptionId === 'Venus:Mars' && sourcePlanet === 'Mars' && step === 7);
    assert.equal(events.length, expected);
  }
});

it('keeps qualifying sign configurations separate from received positions and obeys boundary-pair gates', () => {
  const facts = chart({ Mercury: { longitude: 29 }, Venus: { longitude: 70 } });
  const profile = compatibilityProfile('1111', '1111');
  profile.boundaries.houses = false;
  const id = 'Mercury:Venus:Taurus:Gemini';
  const result = scoreChannels(facts, profile);
  const group = result.receptionGroups.find((group) => group.id === id);
  assert.deepEqual(group.qualifyingSigns, ['Taurus', 'Gemini']);
  assert.equal(group.receivedPositions.Mercury.sign, 'Gemini');
  assert.equal(group.receivedPositions.Venus.sign, 'Aries');
  assert.equal(group.qualifyingTriggerIds.length, 1);
  for (const [object, field] of [[profile.boundaries, 'signs'], [profile.receptions, 'boundaryPairs']]) {
    object[field] = false;
    assert.ok(!scoreChannels(facts, profile).receptionGroups.some((group) => group.id === id));
    object[field] = true;
  }
});

it('starts overlapping reception exchanges from the same natal chart with distinct trigger contexts', () => {
  const facts = chart({ Mercury: { longitude: 29, house: 2 }, Mars: { longitude: 70, house: 5 }, Pluto: { longitude: 160, house: 7 } });
  const profile = compatibilityProfile('1111', '1111');
  profile.boundaries.houses = false;
  const before = structuredClone(facts);
  const result = scoreChannels(facts, profile);
  for (const [id, planet, step, receivedLongitude] of [['Mercury:Mars', 'Mars', 1, 70], ['Mercury:Pluto', 'Pluto', 3, 160]]) {
    const group = result.receptionGroups.find((group) => group.id === id);
    assert.equal(group.receivedPositions.Mercury.longitude, receivedLongitude);
    assert.equal(group.receivedPositions[planet].longitude, 29);
    const awards = subjectEvents(result, planet, 'post-exchange-boundary', [step]).filter(({ receptionId }) => receptionId === id);
    assert.equal(awards.length, 1);
    assert.equal(awards[0].targetChannel, 'venus');
    assert.equal(result.memberships.find(({ id: trigger }) => trigger === awards[0].triggerIds[0]).receptionId, id);
  }
  assert.deepEqual(facts, before);
});

it('publishes one indexed ledger, preserves empty eligible groups and never mutates chart/profile inputs', () => {
  const facts = chart({ Mars: { sign: 'Aries', house: 7 }, Pluto: { sign: 'Scorpio', house: 7 } });
  const profile = compatibilityProfile('0000', null);
  profile.receptions.signAwards = false;
  profile.receptions.houseAwards = false;
  profile.receptions.conjunctions = false;
  const original = structuredClone({ facts, profile });
  const freeze = (value) => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
  freeze(facts); freeze(profile);
  const result = scoreChannels(facts, profile);
  const group = result.receptionGroups.find(({ id }) => id === 'Mars:Pluto');
  assert.deepEqual(group.eventIndexes, []);
  assert.deepEqual(group.boundaryEventIndexes, []);
  assert.deepEqual(group.affectedSourceChannels, []);
  assert.deepEqual({ facts, profile }, original);
  assert.notStrictEqual(result.savedSettings, profile);
  assert.notStrictEqual(result.savedSettings.boundaries, profile.boundaries);
  assert.notStrictEqual(result.savedSettings.receptions, profile.receptions);
  for (const [index, event] of result.events.entries()) {
    assert.equal(event.points, 1);
    assert.equal(event.sourceChannel, CHANNELS[event.sourceIndex].id);
    assert.equal(event.targetChannel, CHANNELS[event.targetIndex].id);
    assert.equal(result.detailIndex.bySource[event.sourceIndex].filter((i) => i === index).length, 1);
    assert.equal(result.detailIndex.byCell[event.sourceIndex][event.targetIndex].filter((i) => i === index).length, 1);
    assert.ok(!('reason' in event) && !('matchedSign' in event));
  }
  assert.deepEqual(scoreChannels(facts, profile), result);
});

it('rejects missing planets, unknown memberships, invalid longitude/cusps and unsupported profiles', () => {
  for (const mutation of [
    (facts) => delete facts.positions.Sun,
    (facts) => { facts.positions.Sun.sign = 'invalid'; },
    (facts) => { facts.positions.Sun.sign = 'constructor'; },
    (facts) => { facts.positions.Sun.house = 13; },
    (facts) => { facts.positions.Sun.longitude = NaN; },
    (facts) => { facts.cusps.pop(); },
    (facts) => { facts.cusps[0] = Infinity; },
    (facts) => { facts.cusps[0] = facts.cusps[1]; },
    (facts) => { [facts.cusps[1], facts.cusps[2]] = [facts.cusps[2], facts.cusps[1]]; },
  ]) {
    const facts = chart(); mutation(facts);
    assert.throws(() => scoreChannels(facts, createSchoolChannelProfile()));
  }
  assert.throws(() => scoreChannels(chart(), { ...createSchoolChannelProfile(), rulesVersion: 999 }));
});
