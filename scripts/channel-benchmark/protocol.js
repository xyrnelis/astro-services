import { createSchoolChannelProfile, validateChannelProfile } from '../../src/lib/calculation/domain/channel-profile.js';

export const BENCHMARK_PROTOCOL = Object.freeze({ version: 1, warmup: 10, samples: 100 });
export const TIMING_FIELDS = ['scoringMs', 'renderCommitMs', 'saveToVisibleMs'];

export function benchmarkProfiles() {
  const school = createSchoolChannelProfile();
  const maximum = createSchoolChannelProfile();
  for (const group of [maximum, maximum.boundaries, maximum.receptions]) {
    for (const [key, value] of Object.entries(group)) {
      if (typeof value === 'boolean') group[key] = true;
      else if (key.endsWith('Orb')) group[key] = 15;
    }
  }
  const disabled = createSchoolChannelProfile();
  disabled.boundaries.houses = false;
  disabled.boundaries.signs = false;
  disabled.receptions.enabled = false;
  return [{ id: 'school', profile: school }, { id: 'maximum', profile: maximum }, { id: 'supplements-off', profile: disabled }].map(({ id, profile }) => {
    validateChannelProfile(profile);
    return { id, profile };
  });
}

// Only synthetic chart/observation/Core inputs enter the browser bundle.
// Historical variant maps stay in the frozen test fixture.
export function benchmarkDataset(baseline) {
  return {
    version: baseline.version,
    sourceRevision: baseline.sourceRevision,
    cases: baseline.cases.map(({ id, chart, observations, core }) => ({ id, chart, observations, core })),
  };
}

/** @returns {import('../../src/lib/application/contracts.ts').CalculationResponse} */
export function benchmarkResponse(fixture) {
  const chart = {
    ...fixture.chart, source: 'Synthetic benchmark fixture', angles: null,
    positions: Object.fromEntries(Object.entries(fixture.chart.positions).map(([id, position]) => [id, {
      ...position, formattedLongitude: '', source: 'Synthetic benchmark fixture',
    }])),
  };
  return {
    chart,
    // Transport scaffolding only: these synthetic charts are not ephemeris references.
    birthDetails: {
      utc: '2000-01-01T12:00:00.000Z', appliedOffset: '+00:00', timeZone: 'UTC',
      chartMode: 'timed', houseSystem: chart.houseSystem, date: '2000-01-01', time: '12:00',
    },
    calculation: {
      positions: chart.positions, cusps: chart.cusps, houseSystem: chart.houseSystem,
      pairs: fixture.observations.receptions, memberships: fixture.observations.memberships,
      boundaryReceptions: fixture.observations.boundaryReceptions, core: fixture.core,
    },
  };
}

export function summarizeSamples(samples) {
  if (!samples.length) throw new Error('No benchmark samples.');
  return Object.fromEntries(TIMING_FIELDS.map((field) => {
    const values = samples.map((sample) => sample[field]).sort((a, b) => a - b);
    if (values.some((value) => !Number.isFinite(value) || value < 0)) throw new Error(`Invalid ${field} sample.`);
    const percentile = (fraction) => values[Math.ceil(values.length * fraction) - 1];
    return [field, { p50: percentile(0.5), p95: percentile(0.95), max: values.at(-1) }];
  }));
}

export async function collectSamples(run, { warmup, samples } = BENCHMARK_PROTOCOL) {
  if (!Number.isInteger(warmup) || warmup < 0 || !Number.isInteger(samples) || samples < 1) {
    throw new Error('Invalid benchmark sample counts.');
  }
  for (let index = 0; index < warmup; index += 1) await run();
  const measured = [];
  for (let index = 0; index < samples; index += 1) measured.push(await run());
  return { samples: measured, timings: summarizeSamples(measured) };
}

// Two animation frames allow a paint opportunity after Svelte commits. This is
// a browser scheduling estimate, not pixel or compositor instrumentation.
export function afterPaintOpportunity() {
  return new Promise((resolve, reject) => {
    let first;
    let second;
    const finish = (error) => {
      clearTimeout(timeout);
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      document.removeEventListener('visibilitychange', hidden);
      if (error) reject(error);
      else resolve();
    };
    const hidden = () => { if (document.visibilityState !== 'visible') finish(new Error('Keep the benchmark tab visible.')); };
    const timeout = setTimeout(() => finish(new Error('Animation frames stalled; discard this run.')), 5000);
    document.addEventListener('visibilitychange', hidden);
    if (document.visibilityState !== 'visible') { hidden(); return; }
    first = requestAnimationFrame(() => { second = requestAnimationFrame(() => finish()); });
  });
}
