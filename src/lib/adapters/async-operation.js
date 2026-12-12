const resourceProfiles = {
  'ephemeris-data': { attempts: 2, attemptTimeoutMs: 15000, deadlineMs: 32000 },
  'city-search': { attempts: 2, attemptTimeoutMs: 5000, deadlineMs: 12000 },
};
const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);

export function throwIfAborted(signal) {
  if (signal?.aborted) throw new DOMException('Operation canceled.', 'AbortError');
}

class ResourceError extends Error {
  constructor(code, cause, fields = {}) {
    super('Resource operation failed.', cause === undefined ? undefined : { cause });
    this.name = 'ResourceError';
    this.code = code;
    Object.assign(this, fields);
  }
}

function retryAfterMs(value, wallNow) {
  if (!value?.trim()) return null;
  const text = value.trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const delay = Date.parse(text) - wallNow();
  return Number.isFinite(delay) ? Math.max(0, delay) : null;
}

/** Injectable timing and transport keep the operation layer independent of callers. */
export function createAsyncOperations({
  fetch: fetchResource = (url, options) => globalThis.fetch(url, options),
  now = () => performance.now(),
  wallNow = () => Date.now(),
  random = () => Math.random(),
  setTimer = (callback, delay) => setTimeout(callback, delay),
  clearTimer = (timer) => clearTimeout(timer),
} = {}) {
  const flights = new Map();

  function wait(promise, signal) {
    return new Promise((resolve, reject) => {
      const finish = (callback, value) => {
        signal?.removeEventListener('abort', abort);
        callback(value);
      };
      const abort = () => finish(reject, new DOMException('Operation canceled.', 'AbortError'));
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
      promise.then(value => finish(resolve, value), error => finish(reject, error));
    });
  }

  async function share(key, run, { signal } = {}) {
    throwIfAborted(signal);
    let flight = flights.get(key);
    while (flight?.controller.signal.aborted) {
      // An uninterruptible initializer must drain before its replacement starts.
      await wait(flight.done, signal);
      throwIfAborted(signal);
      flight = flights.get(key);
    }
    if (!flight) {
      flight = { controller: new AbortController(), subscribers: new Set(), settled: false };
      flights.set(key, flight);
      const active = flight;
      const settle = (success, value) => {
        active.settled = true;
        if (flights.get(key) === active) flights.delete(key);
        for (const subscriber of [...active.subscribers]) {
          if (success) subscriber.resolve(value);
          else subscriber.reject(value);
        }
      };
      active.done = Promise.resolve().then(() => {
        throwIfAborted(active.controller.signal);
        return run(active.controller.signal);
      }).then(value => settle(true, value), error => settle(false, error));
    }
    const active = flight;
    return new Promise((resolve, reject) => {
      const finish = (callback, value) => {
        if (!active.subscribers.delete(subscriber)) return;
        signal?.removeEventListener('abort', abort);
        callback(value);
      };
      const subscriber = {
        resolve: value => finish(resolve, value),
        reject: error => finish(reject, error),
      };
      const abort = () => {
        subscriber.reject(new DOMException('Operation canceled.', 'AbortError'));
        if (!active.settled && !active.subscribers.size) active.controller.abort();
      };
      active.subscribers.add(subscriber);
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
    });
  }

  function sleep(delay, signal) {
    return new Promise((resolve, reject) => {
      const finish = (callback, value) => {
        clearTimer(timer);
        signal.removeEventListener('abort', abort);
        callback(value);
      };
      const abort = () => finish(reject, new DOMException('Operation canceled.', 'AbortError'));
      const timer = setTimer(() => finish(resolve), delay);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
    });
  }

  function attempt(url, timeoutMs, signal, operation, headers, decode) {
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      const expires = now() + timeoutMs;
      let settled = false;
      const finish = (success, value) => {
        if (settled) return;
        settled = true;
        clearTimer(timer);
        signal.removeEventListener('abort', abort);
        if (!success) {
          controller.abort();
          reject(value);
        } else resolve(value);
      };
      const timeout = () => finish(false, new ResourceError('operation-timeout', undefined, { operation }));
      const abort = () => finish(false, new DOMException('Operation canceled.', 'AbortError'));
      const timer = setTimer(timeout, timeoutMs);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
      Promise.resolve().then(() => {
        throwIfAborted(controller.signal);
        return fetchResource(url, { signal: controller.signal, ...(headers ? { headers } : {}) });
      }).then(response => {
        throwIfAborted(controller.signal);
        if (!response.ok) {
          throw new ResourceError('http-response-failed', undefined, {
            operation, status: response.status,
            retryAfterMs: retryAfterMs(response.headers?.get('Retry-After'), wallNow),
          });
        }
        return decode(response);
      }).then(value => {
        if (now() >= expires) timeout();
        else finish(true, value);
      }, error => finish(false, error));
    });
  }

  async function read(url, signal, operation, headers, decode) {
    const profile = resourceProfiles[operation];
    const deadline = now() + profile.deadlineMs;
    let lastFailure;
    for (let count = 1; count <= profile.attempts; count += 1) {
      throwIfAborted(signal);
      const remaining = deadline - now();
      if (remaining <= 0) {
        throw lastFailure ?? new ResourceError('operation-timeout', undefined, { operation, attemptCount: count - 1 });
      }
      try {
        return await attempt(url, Math.min(profile.attemptTimeoutMs, remaining), signal, operation, headers, decode);
      } catch (cause) {
        throwIfAborted(signal);
        const error = cause instanceof ResourceError ? cause : new ResourceError('resource-read-failed', cause, { operation });
        error.attemptCount = count;
        lastFailure = error;
        const eligible = error.code === 'operation-timeout'
          || (error.code === 'http-response-failed' && retryableStatuses.has(error.status));
        if (!eligible || count === profile.attempts) throw error;
        const delay = Math.max(500 + Math.floor(random() * 251), error.retryAfterMs ?? 0);
        if (delay >= deadline - now()) throw error;
        await sleep(delay, signal);
      }
    }
  }

  function readBytes(url, { signal } = {}) {
    const operation = 'ephemeris-data';
    return share(`${operation}:${url}`, activeSignal => read(url, activeSignal, operation, undefined, response => response.arrayBuffer()), { signal });
  }

  function readCityJson(url, { signal } = {}) {
    const operation = 'city-search';
    return share(`${operation}:${url}`, activeSignal => read(url, activeSignal, operation,
      { Accept: 'application/json' }, response => response.json()), { signal });
  }

  return { share, readBytes, readCityJson };
}

export const asyncOperations = createAsyncOperations();
