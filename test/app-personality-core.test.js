import { readFileSync } from 'node:fs';
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { initializeApp } from '../src/ui/app.js';
import { calculatePersonalityCore } from '../src/lib/calculation/domain/calculate-personality-core.js';
import { solarChart } from './fixtures/personality-core.js';

const html = readFileSync(new URL('./fixtures/legacy-index.html', import.meta.url), 'utf8');
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function harness(url = 'https://example.test/') {
  const dom = new JSDOM(html, { url });
  const calls = { astronomy: 0, core: 0 };
  let fail = false;
  initializeApp(dom.window.document, {
    searchCity: async () => [{ label: 'Test City', timeZone: 'UTC', latitude: 20, longitude: 30 }],
    getBrowserEphemeris: async () => ({}),
    calculateChart: async () => {
      calls.astronomy += 1;
      if (fail) throw new Error('Chart unavailable');
      return solarChart();
    },
    calculatePersonalityCore: (...args) => { calls.core += 1; return calculatePersonalityCore(...args); },
  });
  return { window: dom.window, document: dom.window.document, calls, fail: () => { fail = true; } };
}

async function submitCosmogram(app) {
  const form = app.document.querySelector('form');
  form.elements.date.value = '1988-06-28';
  if (!form.elements.cosmogram.checked) form.elements.cosmogram.click();
  form.dispatchEvent(new app.window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();
}

it('displays the default core for a no-city cosmogram and selects all eight variants without astronomy', async () => {
  const app = harness();
  await submitCosmogram(app);
  const panel = app.document.querySelector('.personality-core');
  assert.ok(panel);
  const controls = [...panel.querySelectorAll('input')];
  assert.equal(controls.length, 3);
  assert.ok(controls.every((input) => !input.checked));
  assert.match(panel.querySelector('[data-core-summary]').textContent, /\(x2\), .*\(x2\)/);
  const channelResults = app.document.querySelector('#results').innerHTML;
  const sharedUrl = app.window.location.href;
  for (let variant = 0; variant < 8; variant += 1) {
    for (let index = 0; index < 3; index += 1) {
      controls[index].checked = Boolean(variant & (4 >> index));
      controls[index].dispatchEvent(new app.window.Event('change', { bubbles: true }));
    }
    assert.equal(app.calls.astronomy, 1);
    assert.equal(app.calls.core, 1);
  }
  controls[0].focus();
  controls[0].click();
  assert.equal(app.document.activeElement, controls[0]);
  assert.equal(app.document.querySelector('#results').innerHTML, channelResults);
  assert.equal(app.window.location.href, sharedUrl);
  assert.equal(app.document.querySelector('#reception-toggle').checked, false);
  assert.equal(app.document.querySelector('#boundary-toggle').checked, false);
  const coreContent = panel.innerHTML;
  app.document.querySelector('#reception-toggle').click();
  app.document.querySelector('#boundary-toggle').click();
  assert.equal(panel.innerHTML, coreContent);
});

it('resets settings on a new chart and removes stale core on calculation failure and clear', async () => {
  const app = harness();
  await submitCosmogram(app);
  app.document.querySelector('[data-core-option="dual"]').click();
  await submitCosmogram(app);
  assert.ok([...app.document.querySelectorAll('[data-core-option]')].every((control) => !control.checked));
  app.fail();
  await submitCosmogram(app);
  assert.equal(app.document.querySelector('.personality-core'), null);
  assert.match(app.document.querySelector('#status').textContent, /Chart unavailable/);
  app.document.querySelector('#clear-form').click();
  assert.equal(app.document.querySelector('#positions-results').textContent, '');
});

it('removes the old core when timed input is submitted without a selected city', async () => {
  const app = harness();
  await submitCosmogram(app);
  const form = app.document.querySelector('form');
  form.elements.cosmogram.click();
  form.dispatchEvent(new app.window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();
  assert.equal(app.document.querySelector('.personality-core'), null);
  assert.equal(app.calls.astronomy, 1);
});

it('restores solar and legacy Placidus shared charts with independent default core settings', async () => {
  for (const search of [
    '?d=1988-06-28&m=cosmogram&hs=whole-sign-sun',
    '?d=1988-06-28&t=11:00&c=Test&la=20&lo=30&z=UTC',
    '?d=1988-06-28&t=11:00&c=Test&la=20&lo=30&z=UTC&m=timed&hs=whole-sign-sun',
  ]) {
    const app = harness(`https://example.test/${search}`);
    await tick();
    assert.equal(app.calls.core, 1);
    assert.ok(app.document.querySelector('.personality-core'));
    assert.ok([...app.document.querySelectorAll('[data-core-option]')].every((control) => !control.checked));
    app.document.querySelector('#clear-form').click();
    assert.equal(app.document.querySelector('.personality-core'), null);
    assert.equal(app.window.location.search, '');
  }
});

it('shows counted supplements in braces after the main list', async () => {
  const dom = new JSDOM(html, { url: 'https://example.test/?d=1988-06-28&m=cosmogram&hs=whole-sign-sun' });
  initializeApp(dom.window.document, {
    getBrowserEphemeris: async () => ({}),
    calculateChart: async () => solarChart({ Sun: 10, Mars: 130, Mercury: 135 }),
  });
  await tick();
  const root = dom.window.document;
  const summary = root.querySelector('[data-core-summary]');
  assert.ok(!summary.textContent.includes('{'));
  root.querySelector('[data-core-option="receptions"]').click();
  assert.match(summary.querySelector('.core-supplement').textContent, /\{.*\(x2\), .*\(x1\)\}/);
  assert.match(summary.querySelector('details').textContent, /Рецепция/);
  root.querySelector('[data-core-option="receptions"]').click();
  assert.equal(summary.querySelector('.core-supplement'), null);
});
