import { it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateChart } from '../src/lib/calculation/astronomy/chart-calculator.js';
import { createEphemerisAdapter } from '../src/lib/adapters/ephemeris/swiss-browser.js';
import { PLANETS } from '../src/lib/calculation/domain/channels.js';

const timed = { utc: new Date('2000-01-01T10:00:00Z'), latitude: 53.9, longitude: 27.56, chartMode: 'timed' };
const cusps = [20, 45, 70, 80, 110, 150, 200, 225, 250, 260, 290, 330];
const angles = { asc: 20, dsc: 200, mc: 260, ic: 80 };
const positions = Object.fromEntries(PLANETS.map((planet, index) => [planet, { longitude: 5 + index * 30 }]));
const bodies = Object.fromEntries(PLANETS.map(planet => [planet, planet]));
const nativeAngles = { ascendant: 20, descendant: 200, midheaven: 260, imumCoeli: 80 };
const provider = (overrides = {}) => ({ calculate: async () => ({ positions, cusps, angles, ...overrides }) });

it('normalizes timed axes while preserving raw-longitude sign and cusp membership', async () => {
  const chart = await calculateChart(timed, provider({
    cusps: cusps.map(cusp => cusp + 360),
    angles: { asc: 380, dsc: -160, mc: 620, ic: 440 },
    positions: { ...positions, Sun: { longitude: 29.9999999999 }, Moon: { longitude: 45 } },
  }));
  assert.deepEqual(chart.angles, angles);
  assert.deepEqual(chart.cusps, cusps);
  assert.equal(chart.positions.Sun.sign, 'Aries');
  assert.equal(chart.positions.Sun.house, 1);
  assert.equal(chart.positions.Moon.house, 2);
});

it('reads matching actual angles for both timed systems and discards auxiliary Equal cusps', async () => {
  const calls = [];
  const adapter = createEphemerisAdapter({
    julianDay: () => 1,
    houses: (_day, latitude, longitude, system) => {
      calls.push({ latitude, longitude, system });
      return { ...nativeAngles, cusps: system === 'P' ? cusps : [NaN] };
    },
    calc: (_day, body) => positions[body],
  }, bodies);
  const placidus = await calculateChart({ ...timed, houseSystem: 'placidus' }, adapter);
  const solar = await calculateChart({ ...timed, houseSystem: 'whole-sign-sun' }, adapter);
  assert.deepEqual(placidus.angles, angles);
  assert.deepEqual(solar.angles, angles);
  assert.deepEqual(calls, ['P', 'A'].map(system => ({ latitude: 53.9, longitude: 27.56, system })));
  assert.deepEqual(solar.cusps, Array.from({ length: 12 }, (_, index) => index * 30));
  for (const planet of PLANETS) {
    assert.equal(solar.positions[planet].longitude, placidus.positions[planet].longitude);
    assert.equal(solar.positions[planet].sign, placidus.positions[planet].sign);
  }
});

it('keeps solar timed angles independent of a native Placidus failure', async () => {
  const cause = new Error('Placidus unavailable');
  const calls = [];
  const adapter = createEphemerisAdapter({
    julianDay: () => 1,
    houses: (_day, _latitude, _longitude, system) => {
      calls.push(system);
      if (system === 'P') throw cause;
      return nativeAngles;
    },
    calc: (_day, body) => positions[body],
  }, bodies);
  await assert.rejects(() => calculateChart(timed, adapter), { code: 'ephemeris-calculation-failed', cause });
  const chart = await calculateChart({ ...timed, houseSystem: 'whole-sign-sun' }, adapter);
  assert.deepEqual(chart.angles, angles);
  assert.deepEqual(calls, ['P', 'A']);
});

it('requires valid angles in both timed systems and makes no house call for a cosmogram', async () => {
  let houseCalls = 0;
  const cause = new Error('Angle operation failed');
  const adapter = createEphemerisAdapter({
    julianDay: () => 1,
    houses: () => { houseCalls += 1; throw cause; },
    calc: (_day, body) => positions[body],
  }, bodies);
  for (const houseSystem of ['placidus', 'whole-sign-sun']) {
    await assert.rejects(() => calculateChart({ ...timed, houseSystem }, adapter),
      { code: 'ephemeris-calculation-failed', cause });
  }
  const chart = await calculateChart({ utc: timed.utc, chartMode: 'cosmogram' }, adapter);
  assert.equal(houseCalls, 2);
  assert.equal(chart.angles, null);
  assert.equal(chart.cusps.length, 12);
  assert.equal(chart.positions.Sun.house, 1);
});

it('rejects missing, non-finite and inconsistent timed angles', async () => {
  const invalid = [undefined, null, {}, [], { ...angles, dsc: angles.dsc + 1 }, { ...angles, ic: angles.ic + 1 }];
  for (const key of ['asc', 'dsc', 'mc', 'ic']) {
    for (const value of [undefined, NaN, Infinity, '20']) invalid.push({ ...angles, [key]: value });
  }
  for (const houseSystem of ['placidus', 'whole-sign-sun']) {
    for (const invalidAngles of invalid) {
      await assert.rejects(() => calculateChart({ ...timed, houseSystem }, provider({ angles: invalidAngles })),
        { code: 'angles-unavailable' });
    }
  }
});

it('checks Placidus cusp/angle consistency without anchoring the solar frame to ASC', async () => {
  const independent = { asc: 155, dsc: 335, mc: 65, ic: 245 };
  await assert.rejects(() => calculateChart(timed, provider({ angles: independent })), { code: 'angles-unavailable' });
  const chart = await calculateChart({ ...timed, houseSystem: 'whole-sign-sun' }, provider({ angles: independent }));
  assert.deepEqual(chart.angles, independent);
  assert.equal(chart.cusps[0], 0);
  assert.equal(chart.positions.Sun.house, 1);
});

it('requires explicitly absent cosmogram angles from the provider', async () => {
  const input = { utc: timed.utc, chartMode: 'cosmogram' };
  for (const invalid of [undefined, angles]) {
    await assert.rejects(() => calculateChart(input, provider({ angles: invalid })), { code: 'angles-unavailable' });
  }
  assert.equal((await calculateChart(input, provider({ angles: null }))).angles, null);
});

it('rejects malformed, sparse, duplicated and incorrectly ordered Placidus cusps', async () => {
  const sparse = [...cusps];
  delete sparse[2];
  for (const invalid of [
    cusps.slice(1), [...cusps, 340, 350], sparse,
    cusps.map((cusp, index) => index === 2 ? NaN : cusp),
    cusps.map((cusp, index) => index === 2 ? Infinity : cusp),
    [20, 20, ...cusps.slice(2)], [20, 70, 45, ...cusps.slice(3)],
    [...cusps].reverse(), Array(12).fill(0),
  ]) {
    await assert.rejects(() => calculateChart(timed, provider({ cusps: invalid })), { code: 'placidus-unavailable' });
  }
  assert.deepEqual((await calculateChart(timed, provider({ cusps: [NaN, ...cusps] }))).cusps, cusps);
});

it('validates timed coordinates before invoking the provider and accepts zero coordinates', async () => {
  let calls = 0;
  const counted = { calculate: async () => { calls += 1; return { positions, cusps, angles }; } };
  for (const houseSystem of ['placidus', 'whole-sign-sun']) {
    for (const location of [
      { latitude: undefined }, { longitude: undefined }, { latitude: NaN },
      { longitude: Infinity }, { latitude: 91 }, { longitude: -181 },
    ]) {
      await assert.rejects(() => calculateChart({ ...timed, ...location, houseSystem }, counted), { code: 'invalid-location' });
      assert.equal(calls, 0);
    }
  }
  assert.ok(await calculateChart({ ...timed, latitude: 0, longitude: 0 }, counted));
  assert.equal(calls, 1);
});
