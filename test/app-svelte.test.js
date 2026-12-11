import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { JSDOM, VirtualConsole } from 'jsdom';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { OPTION_KEYS } from '../src/lib/calculation/domain/score-options.js';
import { renderResults, renderPersonalityCoreSummary } from '../src/lib/presentation/render.js';
import { PLANETS } from '../src/lib/calculation/domain/channels.js';

it('verifies the compiled Svelte screen, cached settings, themes and form lifecycle', async () => {
  const output = await mkdtemp(join(tmpdir(), 'astro-theme-'));
  let dom;
  try {
    const entry = join(output, 'entry.js');
    await writeFile(entry, `
      import Harness from ${JSON.stringify(resolve('test/fixtures/ThemeHarness.svelte'))};
      import { mount, hydrate, flushSync, unmount } from ${JSON.stringify(resolve('node_modules/svelte/src/index-client.js'))};
      export default Harness;
      export const mountHarness = (component, target, props = {}) => mount(component, { target, props });
      export const hydrateHarness = (component, target) => hydrate(component, { target, recover: false });
      export const settle = flushSync;
      export const destroyHarness = unmount;
      export { calculationCalls, calculationControl } from ${JSON.stringify(resolve('src/lib/application/calculation-client.ts'))};
      export { cityRequests } from ${JSON.stringify(resolve('src/lib/adapters/city/geo.js'))};
    `);
    await build({
      configFile: false,
      logLevel: 'silent',
      plugins: [{
        name: 'synthetic-calculation-provider',
        enforce: 'pre',
        load(id) {
          if (id === resolve('src/lib/adapters/city/geo.js')) return `
            export const cityRequests = [];
            export function searchCity(query) {
              return new Promise((resolve, reject) => cityRequests.push({ query, resolve, reject }));
            }
          `;
          if (id !== resolve('src/lib/application/calculation-client.ts')) return;
          return `
            import { calculateNatal } from ${JSON.stringify(resolve('src/lib/calculation/use-cases/calculate-natal.js'))};
            import { PLANETS } from ${JSON.stringify(resolve('src/lib/calculation/domain/channels.js'))};
            import { solarChart } from ${JSON.stringify(resolve('test/fixtures/personality-core.js'))};
            export const calculationCalls = [];
            export const calculationControl = { fail: false };
            export function calculateLocally(input) {
              calculationCalls.push(input);
              if (calculationControl.fail) return Promise.reject(new Error('Synthetic calculation failure'));
              return calculateNatal(input, { calculate: async () => ({ cusps: Array.from({length:12},(_,i)=>i*30), source: 'Synthetic',
                positions: solarChart({ Sun: 10, Mars: 130, Mercury: 135 }).positions
              }) });
            }
          `;
        },
      }, svelte()],
      build: {
        outDir: output,
        lib: {
          entry,
          formats: ['es'],
          fileName: () => 'theme.mjs',
        },
        rollupOptions: { output: { exports: 'named' } },
      },
    });
    const serverEntry = join(output, 'server-entry.js');
    const serverOutput = join(output, 'server');
    await writeFile(serverEntry, `
      import Harness from ${JSON.stringify(resolve('test/fixtures/ThemeHarness.svelte'))};
      import { render } from ${JSON.stringify(resolve('node_modules/svelte/src/server/index.js'))};
      export const renderHarness = () => render(Harness).body;
    `);
    await build({
      configFile: false,
      logLevel: 'silent',
      plugins: [svelte()],
      ssr: { noExternal: true },
      build: {
        ssr: serverEntry,
        outDir: serverOutput,
        rollupOptions: { output: { entryFileNames: 'server.mjs' } },
      },
    });
    const { renderHarness } = await import(pathToFileURL(join(serverOutput, 'server.mjs')));
    const serverHtml = renderHarness();
    assert.equal(renderHarness(), serverHtml);
    const template = await readFile('src/app.html', 'utf8');
    const html = template.replace('%sveltekit.head%', '').replace('%sveltekit.body%', `<main id="target">${serverHtml}</main>`);
    const browserErrors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', (error) => browserErrors.push(error));
    dom = new JSDOM(html, { pretendToBeVisual: true, url: 'https://example.test/', virtualConsole });
    assert.equal(dom.window.document.documentElement.dataset.theme, 'dark');
    const constructors = Object.getOwnPropertyNames(dom.window).filter((key) => /^(HTML|SVG)/.test(key));
    for (const key of [...constructors, 'window', 'history', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'Text', 'Comment', 'Event', 'MutationObserver', 'customElements', 'HTMLInputElement', 'HTMLSelectElement', 'SVGElement']) {
      Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    }
    const cssFile = (await readdir(output)).find((name) => name.endsWith('.css'));
    const css = await readFile(join(output, cssFile), 'utf8');
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    // Use the same bundled Svelte runtime as the compiled layout.
    const { default: Harness, mountHarness, hydrateHarness, settle, destroyHarness, cityRequests, calculationCalls, calculationControl } = await import(pathToFileURL(join(output, 'theme.mjs')));
    const target = document.getElementById('target');
    const serverInput = target.querySelector('input');
    const app = hydrateHarness(Harness, target);
    settle();
    assert.equal(target.querySelector('input'), serverInput);
    assert.equal(app.snapshot().selected, 'dark');
    assert.equal(document.documentElement.dataset.theme, 'dark');
    const nodes = [...target.querySelectorAll('input, details, [role="tooltip"], [data-result], svg')];
    const [input, details] = nodes;
    input.value = 'Edited input';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    details.open = true;
    input.focus();
    const session = app.snapshot().session;
    session.setStatus('Synthetic existing result', 'success');
    const rootColors = () => {
      const styles = window.getComputedStyle(document.documentElement);
      const roles = Array.from(styles).filter((role) => role.startsWith('--'));
      return Object.fromEntries([...roles, 'color-scheme'].map((role) => [role, styles.getPropertyValue(role)]));
    };
    const darkColors = rootColors();
    assert.equal(darkColors['--background'].toUpperCase(), '#10101A');
    assert.equal(darkColors['color-scheme'], 'dark');
    assert.ok(Object.keys(darkColors).length >= 25);
    for (const id of ['light', 'dark', 'light']) {
      app.setTheme(id);
      settle();
      assert.equal(app.snapshot().selected, id);
      assert.equal(document.documentElement.dataset.theme, id);
      const currentColors = rootColors();
      assert.equal(currentColors['--accent-primary'].toUpperCase(), id === 'light' ? '#FF7185' : '#A06CD5');
      for (const [role, value] of Object.entries(darkColors)) {
        if (role !== '--accent-primary') assert.equal(currentColors[role], value, role);
      }
      const currentNodes = [...target.querySelectorAll('input, details, [role="tooltip"], [data-result], svg')];
      currentNodes.forEach((node, index) => assert.equal(node, nodes[index]));
      assert.equal(input.value, 'Edited input');
      assert.equal(details.open, true);
      assert.equal(document.activeElement, input);
      assert.equal(app.snapshot().session, session);
      assert.equal(session.status, 'Synthetic existing result');
    }
    // A contrasting test-only token proves selection changes the CSS scope.
    const contrast = document.createElement('style');
    contrast.textContent = ':root[data-theme="light"] { --field: #010203; }';
    document.head.append(contrast);
    assert.equal(window.getComputedStyle(document.documentElement).getPropertyValue('--field'), '#010203');
    app.setTheme('dark');
    settle();
    assert.equal(window.getComputedStyle(document.documentElement).getPropertyValue('--field').toUpperCase(), '#242134');
    app.setTheme('light');
    settle();
    contrast.remove();
    const secondTarget = document.createElement('main');
    document.body.append(secondTarget);
    const second = mountHarness(Harness, secondTarget);
    settle();
    assert.equal(second.snapshot().selected, 'dark');
    assert.notEqual(second.snapshot().session, session);
    assert.equal(app.snapshot().selected, 'light');
    await destroyHarness(second);
    await destroyHarness(app);

    const screen = mountHarness(Harness, target, { showApp: true });
    settle();
    assert.equal(target.querySelectorAll('nav a[aria-disabled="true"]').length, 4);
    assert.equal(target.querySelector('#result-settings'), null);
    const response = await calculateNatal(
      { date: '1997-01-11', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' },
      { source: 'Synthetic', async calculate() { return { source: 'Synthetic', positions: Object.fromEntries(PLANETS.map((planet, i) => [planet, { longitude: 5 + i * 30 }])) }; } },
    );
    const chartSession = screen.snapshot().session;
    chartSession.complete(response);
    settle();
    assert.equal(target.querySelectorAll('nav a[aria-disabled="true"]').length, 0);
    assert.equal(target.querySelectorAll('.matrix tbody tr').length, 6);
    assert.ok([...target.querySelectorAll('.channel-body')].every((body) => body.children.length === 0));
    assert.ok(target.querySelector('.personality-core'));
    const toggle = target.querySelector('.theme-switch');
    assert.equal(toggle.getAttribute('aria-checked'), 'false');
    assert.match(toggle.textContent, /Фиола/);
    const purpleIcon = toggle.querySelector('svg').innerHTML;
    toggle.focus();
    toggle.click();
    settle();
    assert.equal(toggle.getAttribute('aria-checked'), 'true');
    assert.match(toggle.textContent, /Редди/);
    assert.notEqual(toggle.querySelector('svg').innerHTML, purpleIcon);
    assert.equal(document.documentElement.dataset.theme, 'light');
    assert.equal(document.activeElement, toggle);
    assert.equal(chartSession.response, response);
    toggle.click();
    settle();
    assert.equal(toggle.getAttribute('aria-checked'), 'false');
    assert.match(toggle.textContent, /Фиола/);
    const nav = target.querySelector('nav a[href="#matrix"]');
    nav.click();
    settle();
    assert.equal(nav.getAttribute('aria-current'), 'location');
    const help = target.querySelector('.reception-help');
    assert.equal(target.querySelector('#reception-steps-toggle').disabled, true);
    help.click();
    settle();
    assert.ok(target.querySelector('[role="tooltip"].reception-popover'));
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    settle();
    assert.equal(target.querySelector('.reception-popover'), null);
    const channel = target.querySelector('details.channel-row');
    const summary = channel.querySelector('summary');
    channel.open = true;
    channel.dispatchEvent(new Event('toggle'));
    settle();
    assert.equal(channel.querySelectorAll('.step').length, 8);
    summary.focus();
    const mainSwitch = target.querySelector('#reception-toggle');
    mainSwitch.click();
    settle();
    assert.equal(target.querySelector('details.channel-row'), channel);
    assert.equal(channel.open, true);
    assert.equal(document.activeElement, summary);
    assert.equal(channel.querySelectorAll('.reception-step').length, 1);
    assert.ok([...target.querySelectorAll('details.channel-row:not([open]) .channel-body')].every((body) => body.children.length === 0));
    assert.equal(chartSession.receptionEnabled, true);
    assert.equal(target.querySelector('#reception-signs-toggle').disabled, false);
    const matrixScroll = target.querySelector('#matrix .table-scroll');
    matrixScroll.scrollLeft = 87;
    matrixScroll.focus();
    target.querySelector('#reception-signs-toggle').click();
    settle();
    assert.equal(target.querySelector('#matrix .table-scroll'), matrixScroll);
    assert.equal(matrixScroll.scrollLeft, 87);
    assert.equal(document.activeElement, matrixScroll);
    assert.equal(target.querySelector('#reception-conjunctions-toggle').disabled, true);
    const resultNode = target.querySelector('#results');
    screen.setTheme('light');
    settle();
    assert.equal(target.querySelector('#results'), resultNode);
    assert.equal(chartSession.response, response);
    assert.equal(chartSession.receptionEnabled, true);
    chartSession.complete(structuredClone(response));
    settle();
    assert.notEqual(target.querySelector('details.channel-row'), channel);
    assert.equal(target.querySelector('details.channel-row').open, false);
    target.querySelector('#clear-form').click();
    settle();
    assert.equal(target.querySelector('#results'), null);
    assert.equal(target.querySelectorAll('nav a[aria-disabled="true"]').length, 4);
    const dateInput = target.querySelector('input[name="date"]');
    // Let earlier hash-navigation tasks finish before changing the query URL.
    await new Promise((resolve) => setTimeout(resolve, 0));
    dateInput.value = '2000-01-01';
    dateInput.dispatchEvent(new Event('input', { bubbles: true }));
    target.querySelector('input[name="cosmogram"]').click();
    settle();
    const replaceState = history.replaceState;
    try {
      history.replaceState = () => { throw new Error('Synthetic history failure'); };
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.ok(chartSession.response, 'URL failure must preserve a valid calculation');
      assert.equal(chartSession.loading, false);
      assert.equal(chartSession.statusKind, 'error');
      assert.equal(target.querySelectorAll('.matrix tbody tr').length, 6);
    } finally {
      history.replaceState = replaceState;
    }
    target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(setImmediate);
    settle();
    assert.ok(chartSession.response);
    assert.equal(chartSession.statusKind, 'success');
    assert.match(window.location.search, /d=2000-01-01/);
    const cityInput = target.querySelector('input[name="city"]');
    function searchCity(query) {
      cityInput.value = query;
      cityInput.dispatchEvent(new Event('input', { bubbles: true }));
      target.querySelector('#city-search').click();
      settle();
      const request = cityRequests.at(-1);
      assert.equal(request.query, query);
      return request;
    }
    const calculationStatus = chartSession.status;
    const firstSearch = searchCity('First test city');
    assert.equal(chartSession.status, calculationStatus);
    chartSession.begin();
    const loadingStatus = chartSession.status;
    firstSearch.resolve([]);
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, loadingStatus);
    assert.equal(chartSession.loading, true);
    const failedSearch = searchCity('Failing test city');
    chartSession.fail('Synthetic calculation error');
    failedSearch.reject(new Error('Synthetic city error'));
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, 'Synthetic calculation error');
    assert.match(target.querySelector('#city-results').textContent, /Synthetic city error/);
    const successfulSearch = searchCity('Successful test city');
    successfulSearch.resolve([{ label: 'Selected test city', latitude: 0, longitude: 0, timeZone: 'UTC' }]);
    await new Promise(setImmediate);
    settle();
    target.querySelector('#city-search').click();
    settle();
    const supersededSearch = cityRequests.at(-1);
    target.querySelector('.city-option').click();
    supersededSearch.reject(new Error('Superseded city error'));
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, 'Synthetic calculation error');
    assert.match(target.querySelector('#location-output').textContent, /UTC/);
    assert.equal(target.querySelector('#city-results').textContent.trim(), '');
    const staleSearch = searchCity('Stale test city');
    target.querySelector('#clear-form').click();
    settle();
    staleSearch.reject(new Error('Obsolete city error'));
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, '');
    assert.equal(target.querySelector('#city-results').textContent.trim(), '');
    await destroyHarness(screen);
    for (const search of [
      '?d=1988-06-28&m=cosmogram&hs=whole-sign-sun',
      '?d=1988-06-28&t=11:00&c=Test&la=20&lo=30&z=UTC',
      '?d=1988-06-28&t=11:00&c=Test&la=20&lo=30&z=UTC&m=timed&hs=whole-sign-sun',
    ]) {
      history.replaceState(null, '', `/${search}`);
      const restored = mountHarness(Harness, target, { showApp: true });
      await new Promise(setImmediate);
      settle();
      const session = restored.snapshot().session;
      assert.ok(session.response, search);
      assert.equal(session.coreKey, '000');
      assert.equal(session.receptionKey, '0111');
      assert.equal(session.boundaryKey, '0111');
      assert.equal(target.querySelector('#reception-toggle').checked, false);
      assert.equal(target.querySelector('#boundary-toggle').checked, false);
      assert.equal(target.querySelector('#house-system-note') !== null, search.includes('whole-sign-sun'));
      const prepared = session.response;
      const callCount = calculationCalls.length;
      const sharedUrl = window.location.href;
      const coreControls = [...target.querySelectorAll('.core-settings input')];
      const channelMarkup = target.querySelector('#results').innerHTML;
      for (let variant = 0; variant < 8; variant += 1) {
        coreControls.forEach((control, index) => {
          control.checked = Boolean(variant & (4 >> index));
          control.dispatchEvent(new Event('change', { bubbles: true }));
        });
        settle();
        const key = variant.toString(2).padStart(3, '0');
        const expected = document.createElement('template');
        expected.innerHTML = renderPersonalityCoreSummary(prepared.calculation.core.variants[key]);
        assert.equal(target.querySelector('[data-core-summary]').innerHTML, expected.innerHTML);
        assert.equal(target.querySelector('#results').innerHTML, channelMarkup);
      }
      coreControls[0].focus();
      coreControls[0].click();
      settle();
      assert.equal(document.activeElement, coreControls[0]);
      const coreMarkup = target.querySelector('.personality-core').innerHTML;
      for (const mode of ['reception', 'boundary']) {
        target.querySelector(`#${mode}-toggle`).click();
        settle();
        for (const button of target.querySelectorAll(`button[aria-controls^="${mode}-help-"]`)) {
          button.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
          settle();
          assert.ok(target.querySelector(`#${button.getAttribute('aria-controls')}`).textContent.length > 10);
          window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
          settle();
          assert.equal(button.getAttribute('aria-expanded'), 'false');
        }
        const button = target.querySelector(`button[aria-controls^="${mode}-help-"]`);
        button.dispatchEvent(new Event('mouseenter'));
        settle();
        assert.equal(button.getAttribute('aria-expanded'), 'true');
        document.body.click();
        settle();
        assert.equal(button.getAttribute('aria-expanded'), 'false');
      }
      const fields = ['steps', 'houses', 'signs', 'conjunctions'];
      for (const mode of ['reception', 'boundary']) {
        target.querySelector(`#${mode}-signs-toggle`).click();
        settle();
        const conjunctions = target.querySelector(`#${mode}-conjunctions-toggle`);
        assert.equal(conjunctions.checked, false);
        assert.equal(conjunctions.disabled, true);
        target.querySelector(`#${mode}-signs-toggle`).click();
        settle();
        assert.equal(conjunctions.checked, false);
        assert.equal(conjunctions.disabled, false);
      }
      for (const receptionKey of OPTION_KEYS) for (const boundaryKey of OPTION_KEYS) {
        for (const [mode, key] of [['reception', receptionKey], ['boundary', boundaryKey]]) {
          fields.forEach((field, index) => {
            const control = target.querySelector(`#${mode}-${field}-toggle`);
            control.checked = key[index] === '1';
            control.dispatchEvent(new Event('change', { bubbles: true }));
          });
        }
        settle();
        const expected = document.createElement('template');
        expected.innerHTML = renderResults(prepared.calculation, true, receptionKey, { includeBoundaries: true, boundaryOptionKey: boundaryKey });
        assert.equal(target.querySelector('.matrix').outerHTML, expected.content.querySelector('.matrix').outerHTML);
      }
      assert.equal(target.querySelector('.personality-core').innerHTML, coreMarkup);
      for (const mode of ['boundary', 'reception', 'boundary', 'reception']) {
        target.querySelector(`#${mode}-toggle`).click();
        settle();
        const expected = document.createElement('template');
        expected.innerHTML = renderResults(prepared.calculation, session.receptionEnabled, session.receptionKey,
          { includeBoundaries: session.boundaryEnabled, boundaryOptionKey: session.boundaryKey });
        assert.equal(target.querySelector('.matrix').outerHTML, expected.content.querySelector('.matrix').outerHTML);
      }
      assert.equal(calculationCalls.length, callCount);
      assert.equal(session.response, prepared);
      assert.equal(window.location.href, sharedUrl);
      if (search.includes('t=11:00')) {
        const time = target.querySelector('input[name="time"]');
        assert.equal(time.pattern, '(?:[01][0-9]|2[0-3]):[0-5][0-9]');
        for (const [rawTime, expected] of [['1002', '10:02'], ['11:00', '11:00']]) {
          time.value = rawTime;
          time.dispatchEvent(new Event('input', { bubbles: true }));
          settle();
          assert.equal(time.value, expected);
          target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          await new Promise(setImmediate);
          settle();
          assert.equal(calculationCalls.at(-1).time, expected);
          assert.equal(session.coreKey, '000');
          assert.notEqual(session.response, prepared);
        }
      }
      calculationControl.fail = true;
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.equal(session.response, null);
      assert.equal(target.querySelector('.personality-core'), null);
      assert.equal(session.statusKind, 'error');
      calculationControl.fail = false;
      session.complete(prepared);
      target.querySelector('#clear-form').click();
      settle();
      assert.equal(target.querySelector('.personality-core'), null);
      assert.equal(window.location.search, '');
      assert.equal(session.receptionKey, '0111');
      assert.equal(session.boundaryKey, '0111');
      assert.equal(target.querySelector('#house-system-note'), null);
      const cosmogram = target.querySelector('input[name="cosmogram"]');
      cosmogram.click();
      settle();
      assert.equal(target.querySelector('select[name="houseSystem"]').value, 'whole-sign-sun');
      assert.equal(target.querySelector('input[name="time"]').disabled, true);
      cosmogram.click();
      settle();
      assert.equal(target.querySelector('select[name="houseSystem"]').value, 'placidus');
      assert.equal(target.querySelector('#house-system-note'), null);
      session.complete(prepared);
      const beforeInvalid = calculationCalls.length;
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.equal(session.response, null);
      assert.equal(calculationCalls.length, beforeInvalid);
      await destroyHarness(restored);
    }
    assert.deepEqual(browserErrors, []);
  } finally {
    dom?.window.close();
    await rm(output, { recursive: true, force: true });
  }
});
