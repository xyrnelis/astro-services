import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { JSDOM } from 'jsdom';
import { benchmarkDataset, benchmarkProfiles, BENCHMARK_PROTOCOL, collectSamples, summarizeSamples } from '../scripts/channel-benchmark/protocol.js';
import { createSchoolChannelProfile, validateChannelProfile } from '../src/lib/calculation/domain/channel-profile.js';

const baseline = JSON.parse(await readFile(new URL('./fixtures/channel-migration-baseline-v1.json', import.meta.url), 'utf8'));

it('uses the frozen charts and exact accepted profile combinations without bundling legacy scores', () => {
  const dataset = benchmarkDataset(baseline);
  assert.equal(dataset.sourceRevision, baseline.sourceRevision);
  assert.equal(dataset.cases.length, 3);
  assert.doesNotMatch(JSON.stringify(dataset), /combinedVariants|boundaryVariants|"snapshot"/);
  const [school, maximum, disabled] = benchmarkProfiles();
  assert.deepEqual(school.profile, createSchoolChannelProfile());
  const expectedDisabled = createSchoolChannelProfile();
  expectedDisabled.boundaries.houses = false;
  expectedDisabled.boundaries.signs = false;
  expectedDisabled.receptions.enabled = false;
  assert.deepEqual(disabled.profile, expectedDisabled);
  for (const group of [maximum.profile, maximum.profile.boundaries, maximum.profile.receptions]) {
    for (const [key, value] of Object.entries(group)) {
      if (typeof value === 'boolean') assert.equal(value, true);
      if (key.endsWith('Orb')) assert.equal(value, 15);
    }
  }
  for (const { profile } of benchmarkProfiles()) validateChannelProfile(profile);
});

it('excludes warm-ups, keeps all 100 raw samples and computes nearest-rank p95', async () => {
  let calls = 0;
  const result = await collectSamples(async () => {
    calls += 1;
    return { scoringMs: calls, renderCommitMs: calls * 2, saveToVisibleMs: calls * 3 };
  });
  assert.equal(calls, BENCHMARK_PROTOCOL.warmup + BENCHMARK_PROTOCOL.samples);
  assert.equal(result.samples.length, 100);
  assert.equal(result.samples[0].scoringMs, 11);
  assert.equal(result.samples.at(-1).scoringMs, 110);
  assert.deepEqual(result.timings.scoringMs, { p50: 60, p95: 105, max: 110 });
  assert.equal(result.timings.saveToVisibleMs.p95, 315);
  assert.throws(() => summarizeSamples([]), /No benchmark samples/);
  assert.throws(() => summarizeSamples([{ scoringMs: NaN }]), /Invalid/);
  await assert.rejects(collectSamples(() => {}, { warmup: 1, samples: 0 }), /Invalid/);
});

it('bundles production panel, help-control and chart styles in the actual benchmark entry', async () => {
  const bundle = await build({
    configFile: false, logLevel: 'silent', root: resolve('scripts/channel-benchmark'), publicDir: false,
    plugins: [svelte()], resolve: { alias: { '#lib': resolve('src/lib') } },
    define: { 'import.meta.env.CHANNEL_BENCHMARK_DATASET': JSON.stringify(benchmarkDataset(baseline)) },
    build: { write: false },
  });
  const css = bundle.output.filter(({ type, fileName }) => type === 'asset' && fileName.endsWith('.css'))
    .map(({ source }) => source).join('\n');
  assert.match(css, /--panel-padding-inline:/);
  assert.match(css, /--small-help-size:/);
  assert.match(css, /\.channel-composition/);
});

it('runs real editor saves and both chart components, labels smoke results, and rejects interrupted batches', async () => {
  const output = await mkdtemp(join(tmpdir(), 'astro-benchmark-test-'));
  const dom = new JSDOM('<div id="target"></div>', { pretendToBeVisual: true, url: 'https://example.test/' });
  const originals = new Map();
  let app;
  let harness;
  const setGlobal = (key, value) => {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  };
  try {
    const constructors = Object.getOwnPropertyNames(dom.window).filter((key) => /^(HTML|SVG)/.test(key));
    for (const key of [...constructors, 'window', 'document', 'navigator', 'Node', 'Text', 'Element', 'Comment', 'Event', 'MouseEvent', 'Document', 'MutationObserver', 'customElements']) setGlobal(key, dom.window[key]);
    dom.window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    dom.window.scrollTo = () => {};
    setGlobal('matchMedia', dom.window.matchMedia);
    setGlobal('innerWidth', 1440); setGlobal('innerHeight', 900); setGlobal('devicePixelRatio', 1);
    setGlobal('requestAnimationFrame', (callback) => setImmediate(() => callback(performance.now())));
    setGlobal('cancelAnimationFrame', clearImmediate);
    Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
    const entry = join(output, 'entry.js');
    await writeFile(entry, `
      import Benchmark from ${JSON.stringify(resolve('scripts/channel-benchmark/Benchmark.svelte'))};
      import { mount, flushSync, unmount } from ${JSON.stringify(resolve('node_modules/svelte/src/index-client.js'))};
      export const start = (target, dataset) => mount(Benchmark, { target, props: { dataset } });
      export { flushSync as settle, unmount as destroy };
    `);
    await build({ configFile: false, logLevel: 'silent', plugins: [svelte()],
      resolve: { alias: { '#lib': resolve('src/lib') } },
      build: { outDir: output, emptyOutDir: false, lib: { entry, formats: ['es'], fileName: () => 'benchmark.mjs' } } });
    harness = await import(pathToFileURL(join(output, 'benchmark.mjs')));
    app = harness.start(document.getElementById('target'), benchmarkDataset(baseline));
    harness.settle();
    await assert.rejects(app.run({ warmup: 1, samples: 2 }), /hardware.*Chrome/);
    for (const [id, value] of [['benchmark-hardware', 'Synthetic smoke environment'], ['benchmark-browser', 'JSDOM — not browser acceptance']]) {
      const input = document.getElementById(id);
      input.value = value; input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    harness.settle();
    const environment = document.querySelector('select');
    environment.value = 'cpu-4x'; environment.dispatchEvent(new Event('change', { bubbles: true })); harness.settle();
    await assert.rejects(app.run({ warmup: 1, samples: 2 }), /Apply 4×/);
    environment.value = 'normal'; environment.dispatchEvent(new Event('change', { bubbles: true })); harness.settle();
    const report = await app.run({ warmup: 1, samples: 2 });
    assert.equal(report.status, 'unreviewed');
    assert.equal(report.acceptedSampleCounts, false);
    assert.equal(report.environment.throttlingVerified, false);
    assert.equal(report.results.length, 9);
    for (const result of report.results) {
      assert.equal(result.samples.length, 2);
      assert.ok(result.samples.every(({ scoringMs, renderCommitMs, saveToVisibleMs }) => scoringMs >= 0 && renderCommitMs >= 0 && saveToVisibleMs >= scoringMs));
    }
    assert.equal(document.querySelectorAll('.channel-composition .row-label').length, 6);
    assert.equal(document.querySelectorAll('.channel-radar').length, 1);
    assert.equal(document.querySelector('.channel-detail').hidden, true);
    assert.match(report.timingDefinitions.saveToVisibleMs, /estimate/);
    const interrupted = app.run({ warmup: 0, samples: 2 });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    await assert.rejects(interrupted, /hidden/);
    harness.settle();
    const download = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Download JSON');
    assert.equal(download.disabled, true);
  } finally {
    if (app) await harness.destroy(app);
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    dom.window.close();
    await rm(output, { recursive: true, force: true });
  }
});
