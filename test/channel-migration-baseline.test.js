import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { readChannelBaselineVariant } from './fixtures/channel-migration-baseline.js';
import { legacyEvents } from './fixtures/channel-event-comparison.js';

const fixtures = JSON.parse(await readFile(
  new URL('./fixtures/channel-migration-baseline-v1.json', import.meta.url), 'utf8',
));
// Intentionally frozen independently of the runtime option catalog.
const keys = ['0000', '1000', '0100', '1100', '0010', '1010', '0110', '1110', '0011', '1011', '0111', '1111'];

for (const fixture of fixtures.cases) describe(fixture.id, () => {
  const { chart, observations, snapshot } = fixture;
  it('preserves fixed observations and all eight Core options through natal orchestration without channel scores', async () => {
    let astronomyCalls = 0;
    const response = await calculateNatal({
      date: '2000-01-01', time: '12:00', chartMode: 'timed', houseSystem: chart.houseSystem,
      city: { label: 'Synthetic fixture', latitude: 0, longitude: 0, timeZone: 'UTC' },
    }, {
      async calculate() {
        astronomyCalls += 1;
        return { ...chart, source: 'Frozen synthetic chart', angles: {
          asc: chart.cusps[0], dsc: chart.cusps[6], mc: chart.cusps[9], ic: chart.cusps[3],
        } };
      },
    });
    assert.equal(astronomyCalls, 1);
    const { memberships, pairs: receptions, boundaryReceptions, core } = response.calculation;
    assert.deepEqual({ memberships, receptions, boundaryReceptions }, observations);
    assert.equal(Object.keys(core.variants).length, 8);
    assert.deepEqual(core, fixture.core);
    assert.equal(Object.hasOwn(response.calculation, 'result'), false);
  });

  for (const [kind, expectedKeys] of [
    ['variants', keys], ['boundaryVariants', keys],
    ['combinedVariants', keys.flatMap((reception) => keys.map((boundary) => `${reception}:${boundary}`))],
  ]) it(`retains complete frozen ${kind} evidence without a second calculator`, () => {
    assert.deepEqual(Object.keys(snapshot[kind]).sort(), [...expectedKeys].sort());
    for (const key of expectedKeys) {
      const variant = readChannelBaselineVariant(snapshot, kind, key);
      const events = legacyEvents(snapshot, variant);
      variant.matrix.forEach((row, i) => row.forEach((cell, j) => {
        assert.equal(cell.total, events.filter((event) => event.sourceIndex === i && event.targetIndex === j).length,
          `${fixture.id}/${kind}/${key}/${i}/${j}`);
      }));
      assert.equal(variant.overallScore.total, events.length);
    }
  });
});

it('retains the old M-01 instance and mixed post-exchange step gates for later comparison', () => {
  const { snapshot, observations } = fixtures.cases.find(({ id }) => id === 'dense-boundaries');
  const pairId = 'Sun:Saturn:Aquarius:Leo';
  assert.ok(observations.boundaryReceptions.some(({ id }) => id === pairId));
  const mixed = readChannelBaselineVariant(snapshot, 'combinedVariants', '0000:1000');
  const group = mixed.receptions.find((entry) => entry.pairId === pairId);
  assert.ok(group.events.length > 0);
  assert.ok(mixed.receptions.some(({ boundaryEvents }) => boundaryEvents.some(({ step }) => step === 7 || step === 8)));
});
