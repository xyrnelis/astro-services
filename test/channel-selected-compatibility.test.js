import { readFile } from 'node:fs/promises';
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { buildRankingSnapshot } from '../src/lib/calculation/domain/calculate-channels.js';
import { channelBySign } from '../src/lib/calculation/domain/channel-relations.js';
import { CHANNELS } from '../src/lib/calculation/domain/channels.js';
import { compatibilityProfile, chartFacts } from './fixtures/channel-profile.js';
import { legacyEvents, eventFact, eventMultiset } from './fixtures/channel-event-comparison.js';
import { readChannelBaselineVariant } from './fixtures/channel-migration-baseline.js';

const { cases } = JSON.parse(await readFile(new URL('./fixtures/channel-migration-baseline-v1.json', import.meta.url), 'utf8'));

function verifyLedgerReferences(result) {
  const indexes = result.events.map((_, index) => index);
  const membershipById = new Map(result.memberships.map((entry) => [entry.id, entry]));
  assert.equal(membershipById.size, result.memberships.length);
  const phases = ['natal', 'natal-boundary', 'reception', 'post-exchange-boundary'];
  let lastPhase = 0;
  for (const event of result.events) {
    assert.ok(phases.indexOf(event.phase) >= lastPhase);
    lastPhase = phases.indexOf(event.phase);
    for (const id of event.triggerIds) {
      assert.ok(membershipById.has(id));
      assert.equal(membershipById.get(id).receptionId, event.receptionId);
    }
  }
  CHANNELS.forEach((source, i) => {
    assert.deepEqual(result.detailIndex.bySource[i], indexes.filter((index) => result.events[index].sourceChannel === source.id));
    CHANNELS.forEach((target, j) => assert.deepEqual(result.detailIndex.byCell[i][j], indexes.filter((index) =>
      result.events[index].sourceChannel === source.id && result.events[index].targetChannel === target.id)));
  });
  for (const group of result.receptionGroups) {
    for (const [field, phase] of [['eventIndexes', 'reception'], ['boundaryEventIndexes', 'post-exchange-boundary']]) {
      assert.deepEqual(group[field], indexes.filter((index) => result.events[index].receptionId === group.id && result.events[index].phase === phase));
    }
    for (const id of group.qualifyingTriggerIds) {
      assert.ok(membershipById.has(id));
      assert.equal(membershipById.get(id).receptionId, undefined);
    }
    const sources = new Set([...group.eventIndexes, ...group.boundaryEventIndexes].map((index) => result.events[index].sourceChannel));
    assert.deepEqual(group.affectedSourceChannels, CHANNELS.filter(({ id }) => sources.has(id)).map(({ id }) => id));
  }
}

for (const fixture of cases) it(`compares every captured configuration for ${fixture.id}`, () => {
  const keys = Object.keys(fixture.snapshot.variants);
  const configurations = [[null, null], ...keys.map((key) => [key, null]), ...keys.map((key) => [null, key]),
    ...keys.flatMap((reception) => keys.map((boundary) => [reception, boundary]))];
  assert.equal(configurations.length, 169);
  const original = structuredClone(fixture.chart);
  let excludedInstances = 0;
  let gatedEvents = 0;
  for (const [reception, boundary] of configurations) {
    const profile = compatibilityProfile(reception, boundary);
    const result = scoreChannels(chartFacts(fixture.chart, fixture.id), profile);
    const variant = reception && boundary ? readChannelBaselineVariant(fixture.snapshot, 'combinedVariants', `${reception}:${boundary}`)
      : reception ? readChannelBaselineVariant(fixture.snapshot, 'variants', reception)
        : boundary ? readChannelBaselineVariant(fixture.snapshot, 'boundaryVariants', boundary) : null;
    const blocked = new Set(fixture.observations.boundaryReceptions.filter((pair) => !profile.boundaries.sameSignChannel
      && pair.signs.some((sign, index) => {
        const natal = fixture.chart.positions[pair.planets[index]].sign;
        return sign !== natal && channelBySign[sign] === channelBySign[natal];
      })).map(({ id }) => id));
    const expectedEvents = legacyEvents(fixture.snapshot, variant).filter((event) => {
      if (blocked.has(event.receptionId)) { excludedInstances += 1; return false; }
      if (event.phase === 'post-exchange-boundary'
        && (event.step === 7 && !profile.receptions.step7 || event.step === 8 && !profile.receptions.step8)) {
        gatedEvents += 1;
        return false;
      }
      return true;
    });
    const expected = expectedEvents.map((event) => eventFact(event));
    const actual = result.events.map((event) => eventFact(event, result.memberships));
    const label = `${fixture.id}/${reception}/${boundary}`;
    assert.deepEqual(eventMultiset(actual), eventMultiset(expected), label);
    // Every unchanged phase/instance retains its original relative reason order.
    const contexts = new Set(expected.map(({ phase, receptionId }) => JSON.stringify([phase, receptionId])));
    for (const context of contexts) {
      const inContext = ({ phase, receptionId }) => JSON.stringify([phase, receptionId]) === context;
      assert.deepEqual(actual.filter(inContext), expected.filter(inContext), `${label}/${context}`);
    }
    // Derive adjusted expectations solely from frozen events, never from selected scores.
    const matrix = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => ({ base: 0, boundary: 0, reception: 0, total: 0 })));
    for (const event of expectedEvents) {
      const field = event.phase === 'natal' ? 'base' : event.phase === 'reception' ? 'reception' : 'boundary';
      matrix[event.sourceIndex][event.targetIndex][field] += event.points;
      matrix[event.sourceIndex][event.targetIndex].total += event.points;
    }
    assert.deepEqual(result.matrix, matrix, label);
    const sum = (scores) => scores.reduce((total, score) => Object.fromEntries(
      Object.keys(total).map((field) => [field, total[field] + score[field]]),
    ), { base: 0, boundary: 0, reception: 0, total: 0 });
    const rows = matrix.map(sum);
    assert.deepEqual(result.rowTotals, rows, label);
    assert.deepEqual(result.overallScore, sum(rows), label);
    const ranking = buildRankingSnapshot(matrix.map((row) => row.map(({ total }) => total)), rows.map(({ total }) => total));
    assert.deepEqual(result.ranking, ranking, label);
    assert.deepEqual(result.globalTopByTotal, ranking.globalLeaders, label);
    assert.deepEqual(result.rowLeaders, ranking.rowHighlights.map(({ entries }) => entries.filter(({ level }) => level === 'highest').map(({ targetChannel }) => targetChannel)), label);
    assert.equal(result.isSymmetric, matrix.every((row, i) => row.every((cell, j) => cell.total === matrix[j][i].total)), label);
    if (reception === '1111' && boundary === '1111') verifyLedgerReferences(result);
    if (expectedEvents.length === legacyEvents(fixture.snapshot, variant).length) {
      assert.deepEqual(result.ranking, variant?.ranking ?? fixture.snapshot.base.ranking, label);
    }
  }
  assert.deepEqual(fixture.chart, original);
  // BR-24 removes the Sun/Saturn configuration and the narrow fixture's
  // Saturn/Uranus configuration when their same-owner memberships are filtered.
  assert.equal(excludedInstances, { 'sparse-solar': 0, 'dense-boundaries': 480, 'narrow-houses': 168 }[fixture.id]);
  if (fixture.id !== 'sparse-solar') assert.ok(gatedEvents > 0);
});
