import { it } from 'node:test';
import assert from 'node:assert/strict';
import { calculatePersonalityCore } from '../src/lib/calculation/domain/calculate-personality-core.js';
import { findBoundaryMemberships } from '../src/lib/calculation/domain/find-boundary-memberships.js';
import { solarChart } from './fixtures/personality-core.js';

const noSupplements = { memberships: [], receptions: [], boundaryReceptions: [] };
const count = (summary, planet) => summary.find((entry) => entry.planetId === planet)?.count ?? 0;

it('TC-08: counts independent Sun/ruler reasons, dual rulers and exact original totals', () => {
  const chart = solarChart();
  const snapshot = structuredClone(chart);
  const { variants } = calculatePersonalityCore(chart, noSupplements);
  assert.equal(Object.keys(variants).length, 8);
  assert.deepEqual(variants['000'].summary, [{ planetId: 'Sun', count: 2 }, { planetId: 'Mercury', count: 2 }]);
  assert.deepEqual(variants['100'].summary, [...variants['000'].summary, { planetId: 'Moon', count: 1 }]);
  assert.equal(variants['000'].original.filter((event) => event.rule.startsWith('house-')).length, 0);
  assert.deepEqual(chart, snapshot);
});

it('uses the confirmed major rulers and excludes each conjunction anchor from itself', () => {
  for (const [longitude, ruler] of [[100, 'Moon'], [220, 'Pluto'], [310, 'Uranus'], [340, 'Neptune']]) {
    const variant = calculatePersonalityCore(solarChart({ Sun: longitude }), noSupplements).variants['000'];
    assert.deepEqual(variant.original.filter((event) => event.rule === 'sun-ruler').map((event) => event.planetId), [ruler]);
    assert.ok(variant.original.every((event) => !event.rule.endsWith('conjunction') || event.planetId !== event.anchor));
  }
});

it('uses full-sign conjunctions and retains independently overlapping ruler groups', () => {
  const fullSign = calculatePersonalityCore(solarChart({ Sun: 1, Mercury: 29, Venus: 30 }), noSupplements).variants['000'];
  assert.ok(fullSign.original.some((event) => event.rule === 'sun-conjunction' && event.planetId === 'Mercury'));
  assert.ok(!fullSign.original.some((event) => event.rule === 'sun-conjunction' && event.planetId === 'Venus'));
  const dual = calculatePersonalityCore(solarChart({ Moon: 135, Mercury: 140 }), noSupplements).variants['100'];
  assert.equal(count(dual.summary, 'Mercury'), 3);
});

it('TC-04/06: uses cusp-1 sign for Placidus and retains independently qualifying house occupants', () => {
  const chart = solarChart();
  chart.houseSystem = 'placidus';
  chart.cusps = Array.from({ length: 12 }, (_, index) => (30 + index * 30) % 360);
  chart.positions.Mercury.house = 1;
  const variant = calculatePersonalityCore(chart, noSupplements).variants['000'];
  assert.ok(variant.original.some((event) => event.rule === 'house-ruler' && event.planetId === 'Venus'));
  assert.equal(count(variant.summary, 'Mercury'), 3);
});

it('TC-09: Sun reception changes ruler anchors and adds only newly qualifying reasons', () => {
  const chart = solarChart({ Sun: 10, Mars: 130, Mercury: 135 });
  const pair = { id: 'Sun:Mars', planets: ['Sun', 'Mars'] };
  const { variants } = calculatePersonalityCore(chart, { ...noSupplements, receptions: [pair] });
  assert.deepEqual(variants['000'].summary, ['Sun', 'Mercury', 'Mars'].map((planetId) => ({ planetId, count: 1 })));
  assert.deepEqual(variants['001'].supplementalSummary, [{ planetId: 'Mercury', count: 2 }, { planetId: 'Sun', count: 1 }]);
  assert.deepEqual(variants['001'].summary, variants['000'].summary);
  assert.ok(variants['001'].supplemental.every((event) => event.receptionId === pair.id));
});

it('TC-11: a boundary Sun changes its ruler without moving the house frame', () => {
  const chart = solarChart({ Sun: 29, Mercury: 35 });
  const memberships = findBoundaryMemberships(chart.positions, chart.cusps);
  const variant = calculatePersonalityCore(chart, { ...noSupplements, memberships }).variants['010'];
  assert.ok(variant.supplemental.some((event) => event.rule === 'sun-ruler' && event.planetId === 'Venus'));
  assert.ok(variant.supplemental.some((event) => event.rule === 'sun-conjunction' && event.planetId === 'Mercury'));
  assert.ok(variant.supplemental.every((event) => !event.rule.startsWith('house-')));
  const duplicated = calculatePersonalityCore(chart, { ...noSupplements, memberships: [...memberships, ...memberships] }).variants['010'];
  assert.deepEqual(duplicated, variant);
});

it('counts a shared sign reason once across multiple additional houses', () => {
  const chart = solarChart({ Sun: 29, Mercury: 35 });
  chart.houseSystem = 'placidus';
  chart.cusps[1] = 28;
  chart.cusps[2] = 30;
  chart.positions.Sun.house = 2;
  const variant = calculatePersonalityCore(chart).variants['010'];
  assert.equal(variant.supplemental.filter((event) => event.rule === 'sun-ruler' && event.planetId === 'Venus').length, 1);
  assert.equal(variant.supplemental.filter((event) => event.rule === 'house-occupant' && event.planetId === 'Sun').length, 1);
});

it('counts stationary boundary effects after an exchange, without repeating unchanged natal boundary reasons', () => {
  const chart = solarChart({ Sun: 5, Mars: 29, Mercury: 35, Venus: 65 });
  const pair = { id: 'Mercury:Venus', planets: ['Mercury', 'Venus'] };
  const { variants } = calculatePersonalityCore(chart, { receptions: [pair], boundaryReceptions: [] });
  const events = variants['011'].supplemental.filter((event) => event.phase === 'combined');
  assert.ok(events.some((event) => event.planetId === 'Venus' && event.rule === 'ruler-conjunction' && event.anchor === 'Mars'));
  assert.ok(!events.some((event) => event.rule === 'sun'));
  assert.ok(variants['010'].supplemental.some((event) => event.planetId === 'Mercury'));
});

it('preserves independent reception identities and is invariant to order and repeated enumeration', () => {
  const chart = solarChart({ Sun: 10, Mars: 130, Pluto: 135, Mercury: 140 });
  const first = { id: 'Sun:Mars', planets: ['Sun', 'Mars'] };
  const second = { id: 'Sun:Pluto', planets: ['Sun', 'Pluto'] };
  const calculate = (receptions) => calculatePersonalityCore(chart, { ...noSupplements, receptions }).variants['001'];
  assert.deepEqual(calculate([first, second]), calculate([second, first, first]));
  assert.equal(new Set(calculate([first, second]).supplemental.map((event) => event.receptionId)).size, 2);
});

it('retains separately eligible boundary reception instances only when both settings are enabled', () => {
  const chart = solarChart({ Sun: 299, Saturn: 130, Mercury: 135 });
  const { variants } = calculatePersonalityCore(chart);
  const extraId = 'Sun:Saturn:Aquarius:Leo';
  assert.ok(!variants['001'].supplemental.some((event) => event.receptionId === extraId));
  assert.ok(variants['011'].supplemental.some((event) => event.receptionId === extraId));
});

it('rejects incomplete chart context instead of inventing a house system or positions', () => {
  assert.throws(() => calculatePersonalityCore({ ...solarChart(), houseSystem: undefined }));
  assert.throws(() => calculatePersonalityCore({ ...solarChart(), cusps: [0] }));
  const chart = solarChart();
  delete chart.positions.Moon;
  assert.throws(() => calculatePersonalityCore(chart));
});
