import { it } from 'node:test';
import assert from 'node:assert/strict';
import { handleCalculationFailure } from '../src/lib/application/calculation-failure.js';
import { BirthTimeError } from '../src/lib/calculation/astronomy/time.js';
import { ChartCalculationError } from '../src/lib/calculation/astronomy/chart-calculator.js';

function harness() {
  const records = [];
  const failures = [];
  const session = {
    loading: true, response: { previous: true }, status: 'Loading', statusKind: '',
    fail(message) {
      failures.push(message);
      this.loading = false;
      this.response = null;
      this.status = message;
      this.statusKind = 'error';
    },
    setStatus(message) { this.status = message; },
  };
  return { session, records, failures, diagnostics: { recordFailure: record => records.push(record) } };
}

it('retains calculation-returned field feedback without terminal reporting', () => {
  for (const [code, field, message] of [
    ['invalid-offset', 'utcOffset', 'Укажите UTC-offset в формате +03:00.'],
    ['invalid-local-time', 'time', 'Это местное время не существует.'],
    ['ambiguous-local-time', 'time', 'Это местное время повторяется.'],
    ['invalid-time-zone', 'city', 'Выберите город с часовым поясом.'],
    ['missing-time-zone', 'city', 'Выберите город с часовым поясом.'],
  ]) {
    const { session, records, failures, diagnostics } = harness();
    const outcome = handleCalculationFailure(new BirthTimeError(code, 'internal'), session, diagnostics);
    assert.deepEqual(outcome, { kind: 'field', field, message });
    assert.equal(session.loading, false);
    assert.equal(session.status, '');
    assert.deepEqual(failures, []);
    assert.deepEqual(records, []);
  }
});

it('reports every terminal code and unexpected thrown value once with one generic status', () => {
  const message = 'Не удалось выполнить расчёт. Повторите попытку позже.';
  for (const error of [
    ...['ephemeris-load-failed', 'ephemeris-calculation-failed', 'placidus-unavailable', 'body-unavailable', 'angles-unavailable', 'invalid-location']
      .map(code => new ChartCalculationError(code, 'private technical detail')),
    new Error('unexpected exception'), null, undefined, 'unknown', 42, { code: 'toString' },
  ]) {
    const { session, records, failures, diagnostics } = harness();
    assert.deepEqual(handleCalculationFailure(error, session, diagnostics), { kind: 'terminal', message });
    assert.equal(session.response, null);
    assert.equal(session.loading, false);
    assert.equal(session.status, message);
    assert.equal(session.statusKind, 'error');
    assert.deepEqual(failures, [message]);
    assert.equal(records.length, 1);
    assert.equal(records[0].operation, 'calculate-natal');
  }
});

it('retains diagnostic codes, native operation and nested causes without request metadata', () => {
  const native = Object.assign(new Error('Native operation failed'), {
    fn: 'swe_calc_ut', detail: 'Missing resource', status: 503, attemptCount: 2, retryAfterMs: 1000,
  });
  const cause = new Error('Engine failed', { cause: native });
  const error = Object.assign(new Error('Provider failed', { cause }), {
    code: 'ephemeris-calculation-failed', operation: 'calculate',
    request: { date: 'private birth date' }, url: 'https://private.example/?birth=private',
  });
  const { session, records, diagnostics } = harness();
  handleCalculationFailure(error, session, diagnostics);
  assert.equal(records.length, 1);
  assert.equal(records[0].code, error.code);
  assert.equal(records[0].error.operation, 'calculate');
  assert.equal(records[0].error.cause.message, cause.message);
  assert.equal(records[0].error.cause.cause.fn, 'swe_calc_ut');
  assert.equal(records[0].error.cause.cause.detail, 'Missing resource');
  assert.equal(records[0].error.cause.cause.status, 503);
  assert.equal(records[0].error.cause.cause.attemptCount, 2);
  assert.equal(records[0].error.cause.cause.retryAfterMs, 1000);
  assert.doesNotMatch(JSON.stringify(records), /private birth date|private\.example/);
  assert.equal(Object.hasOwn(records[0].error, 'stack'), false);
});

it('handles circular diagnostic causes and logs repeated submissions independently', () => {
  const error = new Error('Cycle');
  error.cause = error;
  const { session, records, diagnostics } = harness();
  handleCalculationFailure(error, session, diagnostics);
  handleCalculationFailure(error, session, diagnostics);
  assert.equal(records.length, 2);
  assert.deepEqual(records[0].error.cause, { circular: true });
});
