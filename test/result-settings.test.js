import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { JSDOM } from 'jsdom';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { solarChart } from './fixtures/personality-core.js';

it('edits a validated profile draft with exact help, dependencies, copy and one calculation per changed save', async () => {
  const output = await mkdtemp(join(tmpdir(), 'astro-settings-'));
  const dom = new JSDOM('<div id="target"></div>', { pretendToBeVisual: true, url: 'https://example.test/' });
  const originals = new Map();
  let app;
  let destroy;
  let providerCalls = 0;
  const response = await calculateNatal({ date: '2000-01-01', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' }, {
    calculate: async () => { providerCalls += 1; return { positions: solarChart().positions, angles: null }; },
  });
  try {
    const constructors = Object.getOwnPropertyNames(dom.window).filter(key => /^(HTML|SVG)/.test(key));
    for (const key of [...constructors, 'window', 'document', 'navigator', 'Node', 'Element', 'Text', 'Comment', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'customElements']) {
      originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    }
    const entry = join(output, 'entry.js');
    await writeFile(entry, `
      import Harness from ${JSON.stringify(resolve('test/fixtures/ResultSettingsHarness.svelte'))};
      import { mount, flushSync, unmount } from ${JSON.stringify(resolve('node_modules/svelte/src/index-client.js'))};
      export const start = (target, response) => mount(Harness, { target, props: { response } });
      export { flushSync as settle, unmount as destroy };
    `);
    await build({ configFile: false, logLevel: 'silent', plugins: [svelte()],
      build: { outDir: output, emptyOutDir: false, lib: { entry, formats: ['es'], fileName: () => 'settings.mjs' } } });
    const harness = await import(pathToFileURL(join(output, 'settings.mjs')));
    destroy = harness.destroy;
    app = harness.start(document.getElementById('target'), response);
    harness.settle();
    const field = (id) => document.getElementById(id);
    const click = (node) => { node.click(); harness.settle(); };
    const button = (text) => [...document.querySelectorAll('button')].find((node) => node.textContent === text);
    const input = (node, text) => { node.value = text; node.dispatchEvent(new Event('input', { bubbles: true })); harness.settle(); };
    const reopen = () => { app.setOpen(true); harness.settle(); };
    const calls = () => app.snapshot().scoreCalls;
    const session = app.snapshot().session;
    const initial = session.selectedChannelResult;
    assert.equal(calls(), 1);
    assert.equal(document.querySelectorAll('fieldset').length, 3);
    assert.equal(document.querySelectorAll('input').length, 25);
    assert.equal(field('boundary-toggle'), null);
    const optionIds = (group) => [...document.querySelectorAll(`fieldset:nth-of-type(${group}) .option-group-row input`)].map((input) => input.id);
    assert.deepEqual(optionIds(2), ['boundary-houses-toggle', 'boundary-houseOrb-input', 'boundary-step7-toggle',
      'boundary-sameHouseChannel-toggle', 'boundary-signs-toggle', 'boundary-signOrb-input', 'boundary-step8-toggle',
      'boundary-sameSignChannel-toggle', 'boundary-sameSignConjunctions-toggle']);
    assert.deepEqual(optionIds(3), ['reception-signAwards-toggle', 'reception-step8-toggle', 'reception-sameSignChannel-toggle',
      'reception-houseAwards-toggle', 'reception-step7-toggle', 'reception-sameHouseChannel-toggle', 'reception-conjunctions-toggle',
      'reception-sameSignConjunctions-toggle', 'reception-boundaryPairs-toggle', 'reception-postSignBoundaries-toggle', 'reception-postHouseBoundaries-toggle']);
    assert.match(document.querySelector('.profile-warning').textContent, /Плацидуса.*равнодомной системе от Солнца/);
    const spec = await readFile(new URL('../docs/specs/09-channel-settings.md', import.meta.url), 'utf8');
    const help = [...spec.split('### Help content')[1].matchAll(/- `([^`]+)`: `([^`]+)`/g)];
    assert.equal(help.length, 11);
    for (const group of ['boundary', 'reception']) {
      for (const step of [7, 8]) assert.equal(document.querySelector(`[aria-controls="${group}-help-step${step}"]`), null);
    }
    const warning = spec.match(/upper settings area: `([^`]+)`/)[1];
    assert.equal(document.querySelector('.profile-warning').textContent, warning);
    const checks = [...document.querySelectorAll('[type="checkbox"]')].map((node) => node.checked);
    for (const [, path, text] of help) {
      const [first, second] = path.split('.');
      const group = second ? first === 'boundaries' ? 'boundary' : 'reception' : 'base';
      const id = `${group}-help-${second ?? first}`;
      const icon = document.querySelector(`[aria-controls="${id}"]`);
      assert.ok(icon && !icon.disabled);
      icon.dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType: 'mouse' })); harness.settle();
      assert.equal(field(id).textContent, text);
      icon.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); harness.settle();
      assert.equal(field(id), null);
      icon.focus(); harness.settle();
      assert.equal(field(id).textContent, text);
      for (const key of ['Enter', ' ']) {
        document.body.click(); harness.settle();
        icon.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); harness.settle();
        assert.equal(field(id).textContent, text);
      }
      document.body.click(); harness.settle();
      icon.dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType: 'touch' })); harness.settle();
      assert.equal(field(id), null);
      icon.blur();
      icon.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true }), { pointerType: 'touch' }));
      window.dispatchEvent(Object.assign(new Event('pointerup'), { pointerType: 'touch' }));
      icon.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      icon.focus(); harness.settle();
      assert.equal(Boolean(field(id)), false, 'Touch focus must wait for the following click');
      window.dispatchEvent(new MouseEvent('mouseup'));
      click(icon); assert.equal(field(id).textContent, text);
      icon.parentElement.dispatchEvent(Object.assign(new Event('pointerleave'), { pointerType: 'touch' })); harness.settle();
      assert.equal(field(id).textContent, text);
      click(icon); assert.equal(field(id), null);
      icon.blur();
      icon.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true }), { pointerType: 'touch' }));
      window.dispatchEvent(new Event('pointercancel'));
      icon.focus(); harness.settle();
      assert.equal(field(id).textContent, text, 'Canceled pointer input must not block later keyboard focus');
      document.body.click(); harness.settle();
      icon.blur();
      icon.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true }), { pointerType: 'mouse' }));
      window.dispatchEvent(new Event('pointerup'));
      window.dispatchEvent(new MouseEvent('mouseup'));
      icon.focus(); harness.settle();
      assert.equal(field(id).textContent, text, 'Mouse release outside the help control must clear the focus guard');
      document.body.click(); harness.settle();
    }
    assert.deepEqual([...document.querySelectorAll('[type="checkbox"]')].map((node) => node.checked), checks);
    assert.equal(calls(), 1);
    click(document.querySelector('[aria-controls="base-help-step9"]'));
    click(document.querySelector('[aria-controls="base-help-step10"]'));
    assert.equal(document.querySelectorAll('[role="tooltip"]').length, 1);
    click(field('boundary-signs-toggle'));
    click(field('boundary-sameSignChannel-toggle'));
    click(field('boundary-sameSignConjunctions-toggle'));
    assert.equal(field('boundary-sameSignConjunctions-toggle').checked, true);
    click(field('boundary-sameSignChannel-toggle'));
    assert.equal(field('boundary-sameSignConjunctions-toggle').disabled, true);
    assert.equal(field('boundary-sameSignConjunctions-toggle').checked, false);
    click(field('boundary-sameSignChannel-toggle'));
    assert.equal(field('boundary-sameSignConjunctions-toggle').checked, false);
    click(field('reception-conjunctions-toggle'));
    click(field('reception-sameSignConjunctions-toggle'));
    click(field('reception-sameSignChannel-toggle'));
    assert.equal(field('reception-sameSignConjunctions-toggle').checked, false);
    assert.equal(field('reception-sameSignConjunctions-toggle').disabled, true);
    assert.equal(field('boundary-step7-toggle').disabled, false);
    assert.equal(field('boundary-step7-toggle').checked, false);
    assert.equal(field('reception-step8-toggle').disabled, false);
    click(button('Восстановить школьные настройки'));
    assert.equal(field('boundary-signs-toggle').checked, false);
    assert.equal(calls(), 1);
    input(field('base-conjunctionOrb-input'), '1.5');
    click(document.querySelector('[aria-label="Увеличить: Орбис пограничных соединений"]'));
    assert.equal(field('base-conjunctionOrb-input').value, '2.5');
    const decrement = document.querySelector('[aria-label="Уменьшить: Орбис пограничных соединений"]');
    click(decrement); click(decrement);
    assert.equal(field('base-conjunctionOrb-input').value, '0.5');
    input(field('base-conjunctionOrb-input'), '1.1');
    click(decrement);
    assert.equal(field('base-conjunctionOrb-input').value, '0.1');
    assert.equal(field('base-conjunctionOrb-input').getAttribute('aria-invalid'), 'false');
    assert.equal(decrement.disabled, true);
    click(document.querySelector('[aria-label="Увеличить: Орбис пограничных соединений"]'));
    assert.equal(field('base-conjunctionOrb-input').value, '1.1');
    assert.equal(field('base-conjunctionOrb-input').getAttribute('aria-invalid'), 'false');
    input(field('base-conjunctionOrb-input'), '1.55');
    click(button('Сохранить'));
    assert.equal(app.snapshot().open, true);
    assert.equal(calls(), 1);
    assert.strictEqual(session.selectedChannelResult, initial);
    assert.match(document.querySelector('[role="status"]').textContent, /от 0 до 15/);
    click(document.querySelector('[aria-label="Закрыть настройки расчёта"]'));
    reopen();
    assert.equal(field('base-conjunctionOrb-input').value, '3');
    click(field('base-step9-toggle'));
    let copied;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { copied = text; } } });
    click(button('Скопировать настройки')); await new Promise(setImmediate); harness.settle();
    assert.match(copied, /Учитывать дома планет в знаках канала \(шаг 9\): Выключено/);
    assert.match(copied, /Орбис пограничности знаков: ±1°/);
    assert.match(copied, /Соединения в пределах одного знака учитываются всегда/);
    assert.match(copied, /Система домов: Равнодомная от Солнца/);
    assert.ok(copied.split('\n').length > 26);
    for (const [, label] of spec.matchAll(/- `[^`]+` \/ `([^`]+)`:/g)) assert.ok(copied.includes(`${label}:`));
    assert.ok(copied.includes(warning));
    assert.doesNotMatch(copied, /2000|балл|Sun|latitude/);
    assert.equal(calls(), 1);
    navigator.clipboard.writeText = async () => { throw new Error('Clipboard unavailable'); };
    click(button('Скопировать настройки')); await new Promise(setImmediate); harness.settle();
    assert.equal(document.querySelector('[role="status"]').textContent, 'Не удалось скопировать настройки.');
    input(field('base-conjunctionOrb-input'), '1.5');
    click(button('Сохранить'));
    assert.equal(app.snapshot().open, false);
    assert.equal(calls(), 2);
    assert.equal(session.savedChannelProfile.step9, true);
    assert.equal(session.savedChannelProfile.conjunctionOrb, 1.5);
    assert.strictEqual(session.response, response);
    assert.equal(providerCalls, 1);
    reopen(); click(button('Сохранить'));
    assert.equal(calls(), 2);
    reopen(); click(button('Восстановить школьные настройки'));
    assert.equal(calls(), 2);
    click(button('Сохранить'));
    assert.equal(calls(), 3);
    assert.equal(session.savedChannelProfile.step9, false);
  } finally {
    if (app) await destroy(app);
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
    dom.window.close();
    await rm(output, { recursive: true, force: true });
  }
});
