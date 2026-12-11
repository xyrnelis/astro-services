import { it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveChartOptions } from '../src/lib/calculation/domain/chart-options.js';

it('validates modes and their supported house systems', () => {
  assert.deepEqual(resolveChartOptions(), { chartMode: 'timed', houseSystem: 'placidus' });
  assert.deepEqual(resolveChartOptions({ chartMode: 'cosmogram' }), { chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' });
  assert.equal(resolveChartOptions({ houseSystem: 'whole-sign-sun' }).houseSystem, 'whole-sign-sun');
  assert.throws(() => resolveChartOptions({ chartMode: 'cosmogram', houseSystem: 'placidus' }));
  assert.throws(() => resolveChartOptions({ chartMode: 'unknown' }));
  assert.throws(() => resolveChartOptions({ houseSystem: 'unknown' }));
});
