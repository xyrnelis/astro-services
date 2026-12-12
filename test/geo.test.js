import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createCitySearch, normalizeCityMatches } from '../src/lib/adapters/city/geo.js';
import { createAsyncOperations } from '../src/lib/adapters/async-operation.js';
import { asyncClock } from './fixtures/async-clock.js';

it('keeps coordinates and IANA time zone from the geocoding response', () => {
  assert.deepEqual(normalizeCityMatches({ results: [{
    name: 'Минск', country: 'Беларусь', latitude: 53.90019, longitude: 27.56653, timezone: 'Europe/Minsk',
  }] }), [{
    label: 'Минск, Беларусь', latitude: 53.90019, longitude: 27.56653, timeZone: 'Europe/Minsk',
  }]);
});

const payload = { results: [{ name: 'Минск', country: 'Беларусь', latitude: 53.90019,
  longitude: 27.56653, timezone: 'Europe/Minsk' }] };
const jsonResponse = (value = payload) => new Response(JSON.stringify(value));

it('keeps short searches local and shares concurrent trimmed queries with the original request parameters', async () => {
  const clock = asyncClock();
  const requests = [];
  const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
    fetch: async (url, options) => { requests.push({ url, options }); return jsonResponse(); } }) });
  assert.deepEqual(await search(' a '), []);
  assert.equal(requests.length, 0);
  const results = await Promise.all([search(' Минск '), search('Минск')]);
  assert.deepEqual(results, [normalizeCityMatches(payload), normalizeCityMatches(payload)]);
  assert.equal(requests.length, 1);
  assert.deepEqual(Object.fromEntries(requests[0].url.searchParams), {
    name: 'Минск', count: '5', language: 'ru', format: 'json',
  });
  assert.equal(requests[0].options.headers.Accept, 'application/json');
  await search('Минск');
  assert.equal(requests.length, 2);
  assert.equal(clock.pending(), 0);
});

it('uses the shared HTTP retry and retains city exhaustion metadata without including the query', async () => {
  for (const exhausted of [false, true]) {
    const clock = asyncClock();
    let calls = 0;
    const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
      fetch: async () => ++calls === 1 || exhausted
        ? new Response(null, { status: 503, headers: { 'Retry-After': '1' } }) : jsonResponse() }) });
    const pending = search('Private city query');
    const result = exhausted ? assert.rejects(pending, error => {
      assert.equal(error.operation, 'city-search');
      assert.equal(error.status, 503);
      assert.equal(error.attemptCount, 2);
      assert.equal(error.retryAfterMs, 1000);
      assert.doesNotMatch(JSON.stringify(error), /Private city query|geocoding-api/);
      return true;
    }) : pending;
    await clock.settle();
    await clock.advance(999);
    assert.equal(calls, 1);
    await clock.advance(1);
    if (exhausted) await result;
    else assert.deepEqual(await result, normalizeCityMatches(payload));
    assert.equal(calls, 2);
    assert.equal(clock.pending(), 0);
  }
});

it('does not retry malformed JSON, malformed results, terminal HTTP or opaque failures', async () => {
  for (const failure of ['json', 'results', 'http', 'opaque']) {
    const clock = asyncClock();
    let calls = 0;
    const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
      fetch: async () => {
        calls += 1;
        if (failure === 'opaque') throw new TypeError('Opaque failure');
        if (failure === 'http') return new Response(null, { status: 400 });
        return failure === 'json' ? new Response('{') : jsonResponse({ results: {} });
      } }) });
    await assert.rejects(search('Минск'));
    assert.equal(calls, 1);
    assert.equal(clock.pending(), 0);
  }
  assert.deepEqual(normalizeCityMatches({}), []);
  assert.deepEqual(normalizeCityMatches({ results: [{ name: 'No timezone' }] }), []);
});

it('applies city timeouts through body decoding and respects the overall deadline', async () => {
  const clock = asyncClock();
  const signals = [];
  const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
    fetch: async (url, { signal }) => {
      signals.push(signal);
      return { ok: true, json: () => new Promise(() => {}) };
    } }) });
  const result = assert.rejects(search('Минск'), error => error.code === 'operation-timeout'
    && error.attemptCount === 2 && error.operation === 'city-search');
  await clock.settle();
  await clock.advance(4999);
  assert.equal(signals[0].aborted, false);
  await clock.advance(1);
  assert.equal(signals[0].aborted, true);
  await clock.advance(5500);
  await result;
  assert.equal(signals.length, 2);
  assert.equal(signals[1].aborted, true);
  assert.equal(clock.pending(), 0);

  const deadlineClock = asyncClock();
  let calls = 0;
  const deadlineSearch = createCitySearch({ operations: createAsyncOperations({ ...deadlineClock.dependencies,
    fetch: async () => {
      calls += 1;
      return new Response(null, { status: 429, headers: { 'Retry-After': '12' } });
    } }) });
  await assert.rejects(deadlineSearch('Минск'), error => error.status === 429 && error.attemptCount === 1);
  assert.equal(calls, 1);
  assert.equal(deadlineClock.pending(), 0);
});

it('clamps a delayed city retry to the remaining overall budget', async () => {
  const clock = asyncClock();
  let calls = 0;
  let retrySignal;
  const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
    fetch: async (url, { signal }) => {
      calls += 1;
      if (calls === 1) return new Response(null, { status: 429, headers: { 'Retry-After': '8' } });
      retrySignal = signal;
      return new Promise(() => {});
    } }) });
  const pending = assert.rejects(search('Минск'), error => error.code === 'operation-timeout' && error.attemptCount === 2);
  await clock.settle();
  await clock.advance(8000);
  assert.equal(calls, 2);
  await clock.advance(3999);
  assert.equal(retrySignal.aborted, false);
  await clock.advance(1);
  await pending;
  assert.equal(retrySignal.aborted, true);
  assert.equal(clock.pending(), 0);
});

it('isolates subscribers and cancels abandoned city fetches and retry waits', async () => {
  for (const retryWait of [false, true]) {
    const clock = asyncClock();
    const controllers = [new AbortController(), new AbortController()];
    let calls = 0;
    let signal;
    let resolveFetch;
    const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
      fetch: async (url, options) => {
        calls += 1;
        signal = options.signal;
        return retryWait ? new Response(null, { status: 503 }) : new Promise(resolve => { resolveFetch = resolve; });
      } }) });
    const first = assert.rejects(search('Минск', { signal: controllers[0].signal }), { name: 'AbortError' });
    const second = assert.rejects(search(' Минск ', { signal: controllers[1].signal }), { name: 'AbortError' });
    await clock.settle();
    controllers[0].abort();
    await first;
    if (!retryWait) assert.equal(signal.aborted, false);
    controllers[1].abort();
    await second;
    assert.equal(signal.aborted, true);
    resolveFetch?.(jsonResponse());
    await clock.advance(20000);
    assert.equal(calls, 1);
    assert.equal(clock.pending(), 0);
    await assert.rejects(search('Минск', { signal: controllers[0].signal }), { name: 'AbortError' });
    assert.equal(calls, 1);
  }
});

it('delivers shared city results to a surviving subscriber after another cancels', async () => {
  const clock = asyncClock();
  let resolveFetch;
  const search = createCitySearch({ operations: createAsyncOperations({ ...clock.dependencies,
    fetch: () => new Promise(resolve => { resolveFetch = resolve; }) }) });
  const controller = new AbortController();
  const first = assert.rejects(search('Минск', { signal: controller.signal }), { name: 'AbortError' });
  const second = search('Минск');
  await clock.settle();
  controller.abort();
  await first;
  resolveFetch(jsonResponse());
  assert.deepEqual(await second, normalizeCityMatches(payload));
  assert.equal(clock.pending(), 0);
});
