import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { compatibilityProfile, placementChart } from './fixtures/channel-profile.js';

const calculate = (positions) => scoreChannels(placementChart(positions), compatibilityProfile(null, null));

const fixtures = JSON.parse(
  await readFile(new URL('./fixtures/astro_channels_fixtures_v1.json', import.meta.url), 'utf8'),
);

describe('selected eight-step reference behavior', () => {
  for (const fixture of fixtures.cases) {
    it(`reproduces the ${fixture.id} reference matrix`, () => {
      const result = calculate(fixture.positions);

      assert.deepEqual(result.matrix.map((row) => row.map(({ total }) => total)), fixture.expected_matrix);
      assert.deepEqual(result.rowTotals.map(({ total }) => total), fixture.expected_row_totals);
      assert.ok(!('grandTotal' in result));
      assert.ok(result.ranking.globalLeaders.includes(fixture.expected_global_top));
      assert.ok(result.matrix.every((row, i) => row.every((cell, j) => cell.total === result.matrix[j][i].total)));

      for (let source = 0; source < result.matrix.length; source += 1) {
        for (let target = 0; target < result.matrix[source].length; target += 1) {
          const eventCount = result.events.filter(
            (event) => event.sourceIndex === source && event.targetIndex === target,
          ).length;
          assert.equal(eventCount, result.matrix[source][target].total);
        }
      }
    });
  }

  it('counts each co-sign event independently without matching a planet to itself', () => {
    const result = calculate({
      Sun: { sign: 'Aries', house: 1 },
      Moon: { sign: 'Aries', house: 2 },
      Mercury: { sign: 'Taurus', house: 3 },
      Proserpina: { sign: 'Gemini', house: 4 },
      Venus: { sign: 'Cancer', house: 5 },
      Chiron: { sign: 'Leo', house: 6 },
      Mars: { sign: 'Virgo', house: 7 },
      Pluto: { sign: 'Libra', house: 8 },
      Jupiter: { sign: 'Scorpio', house: 9 },
      Neptune: { sign: 'Sagittarius', house: 10 },
      Saturn: { sign: 'Capricorn', house: 11 },
      Uranus: { sign: 'Aquarius', house: 12 },
    });
    const luminariesEvents = result.events.filter((event) => event.sourceChannel === 'luminaries');

    assert.equal(
      luminariesEvents.filter((event) => event.step === 5 && event.facts.partner?.planetId === 'Moon').length,
      1,
    );
    assert.equal(
      luminariesEvents.filter((event) => event.step === 6 && event.facts.partner?.planetId === 'Sun').length,
      1,
    );
    assert.equal(luminariesEvents.filter((event) => event.sourcePlanet === event.facts.partner?.planetId).length, 0);
  });
});
