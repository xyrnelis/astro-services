import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createAsyncOperations } from '../src/lib/adapters/async-operation.js';
import { asyncClock } from './fixtures/async-clock.js';

const url = 'https://resource.test/data';
const response = (status = 200, headers = {}) => new Response(status === 200 ? new Uint8Array([42]) : null, { status, headers });

it('retries only eligible HTTP statuses once, silently, with the approved delay', async () => {
  for (const status of [408, 429, 500, 502, 503, 504]) {
    const clock = asyncClock();
    let calls = 0;
    const operations = createAsyncOperations({ ...clock.dependencies,
      fetch: async () => response(++calls === 1 ? status : 200) });
    const pending = operations.readBytes(url);
    await clock.settle();
    assert.equal(calls, 1);
    await clock.advance(499);
    assert.equal(calls, 1);
    await clock.advance(1);
    assert.deepEqual(new Uint8Array(await pending), new Uint8Array([42]));
    assert.equal(calls, 2);
    assert.equal(clock.pending(), 0);
  }
});

it('preserves terminal HTTP metadata after two attempts without retrying again', async () => {
  const clock = asyncClock();
  let calls = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => { calls += 1; return response(503); } });
  const pending = assert.rejects(operations.readBytes(url), error => error.status === 503
    && error.attemptCount === 2 && error.operation === 'ephemeris-data');
  await clock.settle();
  await clock.advance(500);
  await pending;
  await clock.advance(100000);
  assert.equal(calls, 2);
  assert.equal(clock.pending(), 0);
});

it('does not retry terminal HTTP, opaque fetch failures or body-read exceptions', async () => {
  for (const failure of [404, 401, 501, new TypeError('Opaque network failure'), new SyntaxError('Body failure'), null]) {
    const clock = asyncClock();
    let calls = 0;
    const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => {
      calls += 1;
      if (typeof failure === 'number') return response(failure);
      if (failure instanceof SyntaxError) return { ok: true, arrayBuffer: async () => { throw failure; } };
      throw failure;
    } });
    await assert.rejects(operations.readBytes(url), error => error.attemptCount === 1
      && (typeof failure === 'number' ? error.status === failure : error.cause === failure));
    assert.equal(calls, 1);
    assert.equal(clock.pending(), 0);
  }
});

it('honors seconds and date Retry-After headers, ignores invalid values, and applies jitter', async () => {
  for (const [header, delay, random] of [['3', 3000, 0], ['Sun, 13 Dec 2026 00:00:05 GMT', 5000, 0], ['invalid', 750, 0.999]]) {
    const clock = asyncClock();
    let calls = 0;
    const operations = createAsyncOperations({ ...clock.dependencies, random: () => random,
      fetch: async () => response(++calls === 1 ? 429 : 200, { 'Retry-After': header }) });
    const pending = operations.readBytes(url);
    await clock.settle();
    await clock.advance(delay - 1);
    assert.equal(calls, 1);
    await clock.advance(1);
    await pending;
    assert.equal(calls, 2);
    assert.equal(clock.pending(), 0);
  }
});

it('does not retry earlier than a server delay that exceeds the overall deadline', async () => {
  for (const delay of ['32', '3600', '9'.repeat(400)]) {
    const clock = asyncClock();
    let calls = 0;
    const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => {
      calls += 1; return response(503, { 'Retry-After': delay });
    } });
    await assert.rejects(operations.readBytes(url), error => error.status === 503 && error.attemptCount === 1);
    assert.equal(calls, 1);
    assert.equal(clock.pending(), 0);
  }
});

it('times out fetch and body reading, aborts the attempt, and permits one retry', async () => {
  for (const bodyStalls of [false, true]) {
    const clock = asyncClock();
    const signals = [];
    const operations = createAsyncOperations({ ...clock.dependencies, fetch: async (_url, { signal }) => {
      signals.push(signal);
      if (signals.length > 1) return response();
      return bodyStalls ? { ok: true, arrayBuffer: () => new Promise(() => {}) } : new Promise(() => {});
    } });
    const pending = operations.readBytes(url);
    await clock.settle();
    await clock.advance(15000);
    assert.equal(signals[0].aborted, true);
    await clock.advance(500);
    await pending;
    assert.equal(signals.length, 2);
    assert.equal(clock.pending(), 0);
  }
});

it('clamps a late second attempt to the remaining overall budget', async () => {
  const clock = asyncClock();
  let calls = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => {
    calls += 1;
    return calls === 1 ? response(503, { 'Retry-After': '31' }) : new Promise(() => {});
  } });
  const pending = assert.rejects(operations.readBytes(url), error => error.code === 'operation-timeout' && error.attemptCount === 2);
  await clock.settle();
  await clock.advance(31000);
  assert.equal(clock.delays.at(-1), 1000);
  await clock.advance(1000);
  await pending;
  assert.equal(calls, 2);
  assert.equal(clock.pending(), 0);
});

it('checks elapsed time after a throttled retry timer without starting an expired request', async () => {
  const clock = asyncClock();
  let calls = 0;
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: async () => { calls += 1; return response(503); } });
  const pending = assert.rejects(operations.readBytes(url), { status: 503, attemptCount: 1 });
  await clock.settle();
  clock.jump(33000);
  // Fire the waiting timer as a throttled browser would, at the advanced time.
  await clock.advance(0);
  await pending;
  assert.equal(calls, 1);
});

it('shares a GET while allowing one subscriber to cancel independently', async () => {
  const clock = asyncClock();
  const requests = [];
  const operations = createAsyncOperations({ ...clock.dependencies, fetch: (_url, { signal }) =>
    new Promise(resolve => requests.push({ signal, resolve })) });
  const controller = new AbortController();
  const canceled = assert.rejects(operations.readBytes(url, { signal: controller.signal }), { name: 'AbortError' });
  const surviving = operations.readBytes(url);
  await clock.settle();
  controller.abort();
  await canceled;
  assert.equal(requests.length, 1);
  assert.equal(requests[0].signal.aborted, false);
  requests[0].resolve(response());
  await surviving;
  assert.equal(clock.pending(), 0);
});

it('cancels the last subscriber during fetch or backoff without further requests', async () => {
  for (const backoff of [false, true]) {
    const clock = asyncClock();
    const signals = [];
    const operations = createAsyncOperations({ ...clock.dependencies, fetch: (_url, { signal }) => {
      signals.push(signal);
      return backoff ? Promise.resolve(response(503)) : new Promise(() => {});
    } });
    const controller = new AbortController();
    const pending = assert.rejects(operations.readBytes(url, { signal: controller.signal }), { name: 'AbortError' });
    await clock.settle();
    controller.abort();
    await pending;
    await clock.settle();
    assert.equal(signals[0].aborted, true);
    assert.equal(clock.pending(), 0);
    await clock.advance(50000);
    assert.equal(signals.length, 1);
  }
});

it('starts no work for an already canceled caller and preserves falsy rejections', async () => {
  let calls = 0;
  const operations = createAsyncOperations({ fetch: async () => { calls += 1; return response(); } });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(operations.readBytes(url, { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(calls, 0);
  for (const cause of [null, undefined, false, 0]) {
    await assert.rejects(operations.share(Symbol(), async () => { throw cause; }), error => error === cause);
  }
});
