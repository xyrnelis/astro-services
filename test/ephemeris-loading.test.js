import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createAsyncOperations } from '../src/lib/adapters/async-operation.js';
import { createBrowserEphemerisLoader } from '../src/lib/adapters/ephemeris/swiss-browser.js';
import { asyncClock } from './fixtures/async-clock.js';
import { LocalCalculationGateway } from '../src/lib/adapters/calculation/local-calculation-gateway.js';
import { handleCalculationFailure } from '../src/lib/application/calculation-failure.js';

const response = status => new Response(status === 200 ? new Uint8Array([42]) : null, { status });
const moduleFixture = createSwissEph => ({ Body: {}, FictitiousOffset: 1000, createSwissEph });
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((success, failure) => { resolve = success; reject = failure; });
  return { promise, resolve, reject };
}

it('shares initialization, retries only a failed file, and caches the ready provider', async () => {
  const clock = asyncClock();
  const counts = { seas: 0, orbit: 0, imports: 0, engines: 0 };
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: async url => {
    if (url.endsWith('seas_18.se1')) return response(++counts.seas === 1 ? 503 : 200);
    counts.orbit += 1;
    return response(200);
  } });
  const load = createBrowserEphemerisLoader({ operations, loadModule: async () => {
    counts.imports += 1;
    return moduleFixture(async ({ files }) => {
      counts.engines += 1;
      assert.deepEqual(Object.keys(files).sort(), ['seas_18.se1', 'seorbel.txt']);
      assert.deepEqual([...files['seas_18.se1']], [42]);
      return {};
    });
  } });
  const first = load();
  const second = load();
  await clock.settle();
  assert.equal(counts.engines, 0);
  await clock.advance(500);
  const provider = await first;
  assert.equal(await second, provider);
  assert.equal(await load(), provider);
  assert.deepEqual(counts, { seas: 2, orbit: 1, imports: 1, engines: 1 });
  assert.equal(clock.pending(), 0);
});

it('releases sibling downloads on terminal failure and allows a later clean load', async () => {
  const clock = asyncClock();
  const requests = [];
  let failed = true;
  let engines = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: (url, { signal }) => {
    requests.push({ url, signal });
    if (failed) return url.endsWith('seas_18.se1') ? Promise.resolve(response(404)) : new Promise(() => {});
    return Promise.resolve(response(200));
  } });
  const load = createBrowserEphemerisLoader({ operations, loadModule: async () => moduleFixture(async () => { engines += 1; return {}; }) });
  await assert.rejects(load(), error => error.code === 'ephemeris-load-failed'
    && error.cause.status === 404 && error.cause.attemptCount === 1);
  await clock.settle();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].signal.aborted, true);
  assert.equal(engines, 0);
  assert.equal(clock.pending(), 0);
  failed = false;
  await load();
  assert.equal(requests.length, 4);
  assert.equal(engines, 1);
});

it('keeps shared downloads alive for a surviving subscriber', async () => {
  const clock = asyncClock();
  const requests = [];
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: (_url, { signal }) => {
    const gate = deferred();
    requests.push({ signal, ...gate });
    return gate.promise;
  } });
  let engines = 0;
  const load = createBrowserEphemerisLoader({ operations, loadModule: async () => moduleFixture(async () => { engines += 1; return {}; }) });
  const controller = new AbortController();
  const canceled = assert.rejects(load({ signal: controller.signal }), { name: 'AbortError' });
  const surviving = load();
  await clock.settle();
  controller.abort();
  await canceled;
  assert.equal(requests.length, 2);
  assert.ok(requests.every(request => !request.signal.aborted));
  requests.forEach(request => request.resolve(response(200)));
  await surviving;
  assert.equal(engines, 1);
});

it('cancels downloads when all bootstrap subscribers leave', async () => {
  const clock = asyncClock();
  const signals = [];
  let engines = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: (_url, { signal }) => {
    signals.push(signal); return new Promise(() => {});
  } });
  const load = createBrowserEphemerisLoader({ operations, loadModule: async () => moduleFixture(async () => { engines += 1; return {}; }) });
  const first = new AbortController();
  const second = new AbortController();
  const canceled = Promise.all([first, second].map(controller => assert.rejects(load({ signal: controller.signal }), { name: 'AbortError' })));
  await clock.settle();
  first.abort();
  assert.ok(signals.every(signal => !signal.aborted));
  second.abort();
  await canceled;
  await clock.settle();
  assert.equal(signals.length, 2);
  assert.ok(signals.every(signal => signal.aborted));
  assert.equal(engines, 0);
  assert.equal(clock.pending(), 0);
});

it('drains a canceled running factory and reuses its valid engine without a duplicate', async () => {
  const clock = asyncClock();
  const gate = deferred();
  let imports = 0;
  let engines = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => response(200) });
  const load = createBrowserEphemerisLoader({ operations, loadModule: async () => {
    imports += 1;
    return moduleFixture(async () => { engines += 1; return gate.promise; });
  } });
  const controller = new AbortController();
  const canceled = assert.rejects(load({ signal: controller.signal }), { name: 'AbortError' });
  await clock.settle();
  assert.equal(engines, 1);
  controller.abort();
  await canceled;
  const replacement = load();
  await clock.settle();
  assert.equal(imports, 1);
  assert.equal(engines, 1);
  gate.resolve({});
  const provider = await replacement;
  assert.equal(await load(), provider);
  assert.equal(imports, 1);
  assert.equal(engines, 1);
});

it('keeps attempts silent and reports exhausted downloads once through the application boundary', async () => {
  const clock = asyncClock();
  const operations = createAsyncOperations({ ...clock.dependencies,
    fetch: async url => response(url.endsWith('seas_18.se1') ? 503 : 200) });
  const load = createBrowserEphemerisLoader({ operations, loadModule: async () => moduleFixture(async () => {
    throw new Error('Must not initialize after an exhausted download');
  }) });
  const gateway = new LocalCalculationGateway(load);
  const failures = [];
  const records = [];
  const session = { loading: true, fail(message) { this.loading = false; failures.push(message); }, setStatus() {} };
  const pending = gateway.calculate({ date: '2000-01-01', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' })
    .catch(error => handleCalculationFailure(error, session, { recordFailure: record => records.push(record) }));
  await clock.settle();
  assert.equal(session.loading, true);
  assert.equal(failures.length, 0);
  assert.equal(records.length, 0);
  await clock.advance(500);
  await pending;
  assert.deepEqual(failures, ['Не удалось выполнить расчёт. Повторите попытку позже.']);
  assert.equal(records.length, 1);
  assert.equal(records[0].code, 'ephemeris-load-failed');
  assert.equal(records[0].error.cause.status, 503);
  assert.equal(records[0].error.cause.attemptCount, 2);
  assert.equal(records[0].error.cause.detail, 'Ephemeris file: seas_18.se1');
});

it('stops after canceled module loading and does not retry import or factory failures', async () => {
  for (const stage of ['import', 'factory']) {
    const clock = asyncClock();
    let imports = 0;
    let engines = 0;
    let failed = true;
    const cause = new TypeError(`Permanent ${stage} failure`);
    const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => response(200) });
    const load = createBrowserEphemerisLoader({ operations, loadModule: async () => {
      imports += 1;
      if (stage === 'import' && failed) throw cause;
      return moduleFixture(async () => { engines += 1; if (failed) throw cause; return {}; });
    } });
    await assert.rejects(load(), error => error.code === 'ephemeris-load-failed' && error.cause === cause);
    await clock.advance(100000);
    assert.equal(imports, 1);
    assert.equal(engines, stage === 'factory' ? 1 : 0);
    failed = false;
    await load();
    assert.equal(imports, 2);
  }
  const clock = asyncClock();
  const gate = deferred();
  let fetches = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => { fetches += 1; return response(200); } });
  const load = createBrowserEphemerisLoader({ operations, loadModule: () => gate.promise });
  const controller = new AbortController();
  const canceled = assert.rejects(load({ signal: controller.signal }), { name: 'AbortError' });
  await clock.settle();
  controller.abort();
  await canceled;
  gate.resolve(moduleFixture(async () => { throw new Error('Must not initialize'); }));
  await clock.settle();
  assert.equal(fetches, 0);
});
