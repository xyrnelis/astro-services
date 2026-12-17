import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { LocalCalculationGateway } from '../src/lib/adapters/calculation/local-calculation-gateway.js';
import { PLANETS } from '../src/lib/calculation/domain/channels.js';
import { readSharedBirth, writeSharedBirth } from '../src/lib/presentation/share-url.js';

const raw = {
  positions: Object.fromEntries(PLANETS.map((planet, index) => [planet, { longitude: 5 + index * 30 }])),
  angles: null,
  source: 'Test ephemeris',
};
const provider = { source: 'Test ephemeris', async calculate() { return raw; } };
const input = { date: '1997-01-11', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' };

it('runs the entire calculation headlessly with an interchangeable normalized ephemeris provider', async () => {
  const output = await calculateNatal(input, provider);
  assert.equal(output.chart.source, 'Test ephemeris');
  assert.equal(output.chart.positions.Sun.source, 'Test ephemeris');
  assert.equal(output.birthDetails.utc, '1997-01-11T10:00:00.000Z');
  assert.deepEqual(Object.keys(output.calculation).sort(), [
    'positions', 'cusps', 'houseSystem', 'core', 'pairs', 'memberships', 'boundaryReceptions',
  ].sort());
  assert.strictEqual(output.calculation.positions, output.chart.positions);
  assert.strictEqual(output.calculation.cusps, output.chart.cusps);
  assert.ok(output.calculation.core.variants['000']);
  const serialized = JSON.stringify(output);
  assert.ok(serialized.length > 1000);
  assert.doesNotMatch(serialized, /<svg|<use|window\.|document\./);
});

it('uses the same cosmogram reference across birth inputs and a shared-link round trip', async () => {
  const calls = [];
  const dateSensitiveProvider = {
    async calculate(input) {
      calls.push(input.utc.toISOString());
      // Synthetic Moon crosses a sign boundary between midnight and Minsk noon.
      return {
        ...raw,
        positions: {
          ...raw.positions,
          Moon: { longitude: input.utc.getUTCHours() >= 9 ? 30.001 : 29.999 },
        },
      };
    },
  };
  const request = { ...input, date: '2000-01-01' };
  const baseline = await calculateNatal(request, dateSensitiveProvider);
  assert.equal(baseline.chart.positions.Moon.sign, 'Taurus');
  assert.equal(baseline.birthDetails.time, null);
  assert.equal(baseline.birthDetails.timeZone, 'Europe/Minsk');
  assert.equal(baseline.birthDetails.appliedOffset, '+02:00');
  assert.equal(baseline.birthDetails.cityLabel, undefined);
  for (const ignored of [
    { time: '23:59', utcOffset: '-11:00', city: { label: 'Supplied birthplace', latitude: -33.8688, longitude: 151.2093, timeZone: 'Australia/Sydney' } },
    { time: 'invalid', utcOffset: 'invalid', city: { label: 'Other birthplace', latitude: 0, longitude: 0, timeZone: 'UTC' } },
  ]) {
    const output = await calculateNatal({ ...request, ...ignored }, dateSensitiveProvider);
    assert.deepEqual(output.chart, baseline.chart);
    assert.deepEqual(output.calculation, baseline.calculation);
    assert.equal(output.birthDetails.time, null);
    assert.equal(output.birthDetails.cityLabel, ignored.city.label);
    assert.equal(output.birthDetails.timeZone, 'Europe/Minsk');
    assert.equal(output.birthDetails.appliedOffset, '+02:00');
  }
  const url = writeSharedBirth('https://example.test/', { ...request, time: '23:59', utcOffset: '-11:00' });
  const restored = readSharedBirth(url.search);
  assert.equal(restored.time, null);
  assert.equal(url.searchParams.has('t'), false);
  assert.equal(url.searchParams.has('o'), false);
  assert.equal(url.searchParams.has('c'), false);
  assert.equal(url.searchParams.has('z'), false);
  const replay = await calculateNatal(restored, dateSensitiveProvider);
  assert.deepEqual(replay, baseline);
  assert.deepEqual(calls, Array(4).fill('2000-01-01T10:00:00.000Z'));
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
    return { source: 'Provider fallback', async calculate() { calculations += 1; return { positions: raw.positions, angles: null }; } };
  });
  const output = await gateway.calculate(input);
  assert.equal(loads, 1);
  assert.equal(calculations, 1);
  assert.equal(Object.hasOwn(output.calculation, 'result'), false);
  assert.equal(Object.keys(output.calculation.core.variants).length, 8);
  assert.equal(output.chart.source, 'Provider fallback');
});

it('passes execution cancellation separately from input and stops before native computation', async () => {
  const controller = new AbortController();
  const original = structuredClone(input);
  let release;
  let loads = 0;
  let computations = 0;
  const gateway = new LocalCalculationGateway(async (options) => {
    loads += 1;
    assert.equal(options.signal, controller.signal);
    return new Promise(resolve => { release = resolve; });
  });
  const canceled = assert.rejects(gateway.calculate(input, { signal: controller.signal }), { name: 'AbortError' });
  await new Promise(setImmediate);
  controller.abort();
  release({ calculate: async () => { computations += 1; return raw; } });
  await canceled;
  assert.equal(loads, 1);
  assert.equal(computations, 0);
  assert.deepEqual(input, original);
  await assert.rejects(gateway.calculate(input, { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(loads, 1);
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
