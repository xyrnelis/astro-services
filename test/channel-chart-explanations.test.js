import test from 'node:test';
import assert from 'node:assert/strict';
import { CHANNELS } from '../src/lib/calculation/domain/channels.js';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { renderSelectedChannelBody } from '../src/lib/presentation/render.js';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { compatibilityProfile, chartFacts } from './fixtures/channel-profile.js';

const longitudes = { Sun: 52.3, Moon: 119.83, Mercury: 34.54, Venus: 15.02, Mars: 182.58,
  Jupiter: 101.15, Saturn: 296.91, Uranus: 294.18, Neptune: 289.38, Pluto: 213.07,
  Chiron: 109.76, Proserpina: 231.33 };
const ephemeris = {
  source: 'test fixture',
  async calculate() {
    return { positions: Object.fromEntries(Object.entries(longitudes).map(([id, longitude]) => [id, { longitude }])),
      cusps: [146, 171, 198, 229, 266, 299, 326, 351, 18, 49, 86, 119],
      angles: { asc: 146, dsc: 326, mc: 49, ic: 229 } };
  },
};

test('charted values and rendered explanations agree for every source and target', async () => {
  const { chart } = await calculateNatal({
    date: '1990-05-12', time: '14:30', chartMode: 'timed', houseSystem: 'placidus',
    city: { label: 'Test city', latitude: 53.9, longitude: 27.56, timeZone: 'Europe/Minsk' },
  }, ephemeris);
  for (const includeReceptions of [false, true]) {
    for (const includeBoundaries of [false, true]) {
      const selected = scoreChannels(chartFacts(chart), compatibilityProfile(
        includeReceptions ? '0111' : null, includeBoundaries ? '0111' : null,
      ));
      for (const [sourceIndex, source] of CHANNELS.entries()) {
        const render = (targetIndex) => renderSelectedChannelBody(source, selected, { targetIndex });
        const score = selected.rowTotals[sourceIndex].total;
        assert.equal((render(null).match(/<li data-award-index=/g) ?? []).length, score);
        assert.match(render(null), /Шаг 10:/);
        for (const [targetIndex, target] of CHANNELS.entries()) {
          const content = render(targetIndex);
          const expected = selected.matrix[sourceIndex][targetIndex].total;
          assert.equal((content.match(/<li data-award-index=/g) ?? []).length, expected);
          assert.equal((content.match(new RegExp(`<strong>${target.label} \\+1</strong>`, 'g')) ?? []).length, expected);
          if (!expected) assert.match(content, /0 значений/);
        }
      }
    }
  }
});
