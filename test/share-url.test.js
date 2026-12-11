import { it } from 'node:test';
import assert from 'node:assert/strict';
import { ShareUrlError, clearSharedBirth, readSharedBirth, writeSharedBirth } from '../src/lib/presentation/share-url.js';

it('serializes and reads only birth data needed for a shared calculation', () => {
  const url = writeSharedBirth('https://example.test/channels', {
    date: '1997-01-11',
    time: '10:02',
    city: { label: 'Минск, Беларусь', latitude: 53.9002, longitude: 27.5665, timeZone: 'Europe/Minsk' },
    utcOffset: '+02:00',
  });

  assert.deepEqual(readSharedBirth(url.search), {
    date: '1997-01-11',
    time: '10:02',
    city: { label: 'Минск, Беларусь', latitude: 53.9002, longitude: 27.5665, timeZone: 'Europe/Minsk' },
    utcOffset: '+02:00',
  });
});

it('rejects incomplete or invalid shared data', () => {
  assert.throws(() => readSharedBirth('?d=1997-01-11'), ShareUrlError);
  assert.throws(() => readSharedBirth('?d=1997-01-11&t=10:02&c=Минск&la=91&lo=27&z=Europe/Minsk'), ShareUrlError);
});

it('removes only calculation data from a shared URL', () => {
  const clearedUrl = clearSharedBirth('https://example.test/channels?d=1997-01-11&t=10:02&c=Минск&la=53.9&lo=27.5&z=Europe%2FMinsk&keep=yes');
  assert.equal(clearedUrl.search, '?keep=yes');
});

it('round-trips a cosmogram without time or birthplace and rejects incompatible systems', () => {
  const url = writeSharedBirth('https://example.test/?t=11%3A00&c=old&la=1&lo=2&z=UTC&keep=1', {
    date: '1988-06-28', time: null, city: null, chartMode: 'cosmogram', houseSystem: 'whole-sign-sun',
  });
  const restored = readSharedBirth(url.search);
  assert.equal(restored.time, null);
  assert.equal(restored.city, null);
  assert.equal(restored.chartMode, 'cosmogram');
  assert.equal(restored.houseSystem, 'whole-sign-sun');
  assert.equal(url.searchParams.has('t'), false);
  assert.equal(clearSharedBirth(url).search, '?keep=1');
  assert.throws(() => readSharedBirth('?d=1988-06-28&m=cosmogram&hs=placidus'), ShareUrlError);
});
