import { it } from 'node:test';
import assert from 'node:assert/strict';
import { calculationErrorMessage } from '../src/lib/presentation/calculation-error.js';
import { BirthTimeError } from '../src/lib/calculation/astronomy/time.js';
import { ChartCalculationError } from '../src/lib/calculation/astronomy/chart-calculator.js';

it('gives actionable guidance for known calculation failures', () => {
  assert.match(calculationErrorMessage(new BirthTimeError('invalid-offset', 'internal')), /UTC-offset/);
  assert.match(calculationErrorMessage(new BirthTimeError('ambiguous-local-time', 'internal')), /повторяется/);
  assert.match(calculationErrorMessage(new ChartCalculationError('placidus-unavailable', 'internal')), /полнознаковую/);
  assert.match(calculationErrorMessage({ code: 'ephemeris-load-failed' }), /Повторите попытку/);
});

it('hides technical details for internal and unexpected failures', () => {
  const expected = 'Не удалось выполнить расчёт. Повторите попытку позже.';
  assert.equal(calculationErrorMessage(new ChartCalculationError('body-unavailable', 'Sun missing')), expected);
  assert.equal(calculationErrorMessage({ code: 'ephemeris-calculation-failed', message: 'engine stack' }), expected);
  assert.equal(calculationErrorMessage(new Error('private technical detail')), expected);
  assert.equal(calculationErrorMessage(null), expected);
  assert.equal(calculationErrorMessage({ code: 'toString' }), expected);
});
