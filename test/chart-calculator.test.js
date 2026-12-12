import { it } from 'node:test';
import assert from 'node:assert/strict';
import { ChartCalculationError, calculateChart } from '../src/lib/calculation/astronomy/chart-calculator.js';
import { createEphemerisAdapter } from '../src/lib/adapters/ephemeris/swiss-browser.js';
import { PLANETS } from '../src/lib/calculation/domain/channels.js';

it('stops when Placidus house cusps are unavailable', async () => {
  const ephemeris = {
    async calculate() {
      return { positions: {}, cusps: null };
    },
  };

  await assert.rejects(
    () => calculateChart({ utc: new Date('1997-01-11T08:02:44Z'), latitude: 53.2167, longitude: 29.2 }, ephemeris),
    (error) => error instanceof ChartCalculationError && error.code === 'placidus-unavailable',
  );
});

it('preserves the cause of an engine failure during Placidus calculation', async () => {
  const cause = new Error('Native house calculation failed');
  const adapter = createEphemerisAdapter({
    julianDay: () => 1,
    houses: () => { throw cause; },
  }, {});

  await assert.rejects(
    () => calculateChart({ utc: new Date('1997-01-11T08:02:44Z'), latitude: 53.2167, longitude: 29.2 }, adapter),
    { code: 'ephemeris-calculation-failed', cause },
  );
});

it('assigns solar whole-sign houses and does not request Placidus houses', async () => {
  const values = Object.fromEntries(PLANETS.map((planet) => [planet, 130]));
  values.Moon = 150;
  values.Mars = 119.999;
  const houseCalls = [];
  const swe = {
    julianDay: () => 1,
    houses: (_day, _latitude, _longitude, system) => {
      houseCalls.push(system);
      assert.equal(system, 'A');
      return { ascendant: 155, descendant: 335, midheaven: 65, imumCoeli: 245 };
    },
    calc: (_day, body) => ({ longitude: values[body] }),
  };
  const adapter = createEphemerisAdapter(swe, Object.fromEntries(PLANETS.map((planet) => [planet, planet])));
  const chart = await calculateChart({ utc: new Date('1988-06-28T11:00:00Z'), latitude: 53.9, longitude: 27.56, houseSystem: 'whole-sign-sun' }, adapter);
  assert.deepEqual(houseCalls, ['A']);
  assert.deepEqual(chart.angles, { asc: 155, dsc: 335, mc: 65, ic: 245 });
  assert.deepEqual(chart.cusps, [120, 150, 180, 210, 240, 270, 300, 330, 0, 30, 60, 90]);
  assert.equal(chart.positions.Sun.house, 1);
  assert.equal(chart.positions.Moon.house, 2);
  assert.equal(chart.positions.Mars.house, 12);
  assert.equal(chart.houseSystem, 'whole-sign-sun');
});

it('handles the Pisces to Aries boundary and rejects missing solar positions', async () => {
  const positions = Object.fromEntries(PLANETS.map((planet) => [planet, { longitude: 359 }]));
  positions.Moon = { longitude: 0 };
  const input = { utc: new Date('2000-01-01T10:00:00Z'), chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' };
  const chart = await calculateChart(input, { calculate: async () => ({ positions, angles: null }) });
  assert.equal(chart.positions.Sun.house, 1);
  assert.equal(chart.positions.Moon.house, 2);
  delete positions.Sun;
  await assert.rejects(() => calculateChart(input, { calculate: async () => ({ positions, angles: null }) }),
    (error) => error.code === 'body-unavailable');
});

it('rejects a Porphyry substitution instead of presenting it as Placidus', async () => {
  const ephemeris = {
    async calculate() {
      return {
        substituted: true,
        cusps: Array.from({ length: 12 }, (_, index) => index * 30),
        positions: Object.fromEntries(PLANETS.map((planet) => [planet, { longitude: 10 }])),
      };
    },
  };

  await assert.rejects(
    () => calculateChart({ utc: new Date('1997-01-11T08:02:44Z'), latitude: 69.65, longitude: 18.96 }, ephemeris),
    (error) => error instanceof ChartCalculationError && error.code === 'placidus-unavailable',
  );
});

it('assigns each cusp and its neighboring longitudes to the correct houses', async () => {
  const cusps = Array.from({ length: 12 }, (_, index) => index * 30);
  cusps[1] = 3 + 4 / 60 + 11 / 3600;
  const input = { utc: new Date('1997-01-11T08:02:44Z'), latitude: 53.2, longitude: 29.2 };

  for (const [index, cusp] of cusps.entries()) {
    for (const [longitude, house] of [
      [cusp - 1 / 3600, index === 0 ? 12 : index],
      [cusp, index + 1],
      [cusp + 1 / 3600, index + 1],
      [cusp + 1e-10, index + 1],
    ]) {
      const ephemeris = {
        async calculate() {
          return {
            cusps,
            angles: { asc: 0, dsc: 180, mc: 270, ic: 90 },
            positions: Object.fromEntries(PLANETS.map((planet) => [planet, { longitude }])),
          };
        },
      };
      const chart = await calculateChart(input, ephemeris);
      assert.equal(chart.positions.Sun.house, house, `longitude ${longitude} near cusp ${index + 1}`);
    }
  }
});
