import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { LocalCalculationGateway } from '../src/lib/adapters/calculation/local-calculation-gateway.js';
import { PLANETS } from '../src/lib/calculation/domain/channels.js';

const raw = {
  positions: Object.fromEntries(PLANETS.map((planet, index) => [planet, { longitude: 5 + index * 30 }])),
  source: 'Test ephemeris',
};
const provider = { source: 'Test ephemeris', async calculate() { return raw; } };
const input = { date: '1997-01-11', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' };

it('runs the entire calculation headlessly with an interchangeable normalized ephemeris provider', async () => {
  const output = await calculateNatal(input, provider);
  assert.equal(output.chart.source, 'Test ephemeris');
  assert.equal(output.chart.positions.Sun.source, 'Test ephemeris');
  assert.equal(output.birthDetails.utc, '1997-01-11T00:00:00.000Z');
  assert.equal(output.calculation.result.base.calculation.matrix.length, 6);
  assert.ok(output.calculation.result.combinedVariants['0111:0111']);
  assert.ok(output.calculation.core.variants['000']);
  const serialized = JSON.stringify(output);
  assert.ok(serialized.length > 1000);
  assert.doesNotMatch(serialized, /<svg|<use|window\.|document\./);
});

it('executes via the local gateway without importing a Swiss engine', async () => {
  const gateway = new LocalCalculationGateway(async () => provider);
  const output = await gateway.calculate(input);
  assert.equal(output.chart.source, 'Test ephemeris');
});

it('validates birth input before loading the ephemeris provider', async () => {
  let loads = 0;
  const gateway = new LocalCalculationGateway(async () => { loads += 1; return provider; });
  for (const request of [
    { ...input, date: 'invalid' },
    { ...input, chartMode: 'timed', houseSystem: 'placidus', time: '12:00' },
    { ...input, houseSystem: 'placidus' },
    { ...input, chartMode: 'timed', houseSystem: 'placidus', city: { label: 'Test', latitude: 0, longitude: 0, timeZone: 'UTC' }, time: '25:00' },
  ]) {
    await assert.rejects(() => gateway.calculate(request));
    assert.equal(loads, 0);
  }
});

it('keeps the loaded provider source when its result omits source metadata', async () => {
  let loads = 0;
  let calculations = 0;
  const gateway = new LocalCalculationGateway(async () => {
    loads += 1;
    return { source: 'Provider fallback', async calculate() { calculations += 1; return { positions: raw.positions }; } };
  });
  const output = await gateway.calculate(input);
  assert.equal(loads, 1);
  assert.equal(calculations, 1);
  assert.equal(output.chart.source, 'Provider fallback');
});

it('keeps UI, CDN and runtime imports outside the calculation source tree', async () => {
  const base = new URL('../src/lib/calculation/', import.meta.url);
  async function check(url) {
    for (const entry of await readdir(url, { withFileTypes: true })) {
      const target = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, url);
      if (entry.isDirectory()) await check(target);
      else if (entry.name.endsWith('.js')) {
        const source = await readFile(target, 'utf8');
        assert.doesNotMatch(source, /(?:\bwindow\b|\bdocument\b|https:\/\/esm\.sh|astro-icons\/)/, entry.name);
        assert.doesNotMatch(source, /(?:\bfetch\(|\bSvelte\b|from\s+['"]\$lib)/, entry.name);
      }
    }
  }
  await check(base);
});
