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
import { BirthTimeError } from '../src/lib/calculation/astronomy/time.js';
import { renderSelectedChannelBody, renderPersonalityCoreSummary } from '../src/lib/presentation/render.js';
import { CHANNELS, DISPLAY_PLANETS, PLANETS } from '../src/lib/calculation/domain/channels.js';
import { installEntryZodiacBrowser, zodiacSprite } from './fixtures/entry-zodiac-browser.js';

it('verifies the compiled Svelte screen, profile settings, themes and form lifecycle', async (t) => {
  const output = await mkdtemp(join(tmpdir(), 'astro-theme-'));
  let dom;
  const originalConsoleError = console.error;
  const diagnostics = [];
  try {
    const entry = join(output, 'entry.js');
    await writeFile(entry, `
      import Harness from ${JSON.stringify(resolve('test/fixtures/ThemeHarness.svelte'))};
      export { default as RadarHarness } from ${JSON.stringify(resolve('test/fixtures/RadarHarness.svelte'))};
      import { mount, hydrate, flushSync, unmount } from ${JSON.stringify(resolve('node_modules/svelte/src/index-client.js'))};
      export default Harness;
      export const mountHarness = (component, target, props = {}) => mount(component, { target, props });
      export const hydrateHarness = (component, target) => hydrate(component, { target, recover: false });
      export const settle = flushSync;
      export const destroyHarness = unmount;
      export { calculationCalls, calculationControl } from ${JSON.stringify(resolve('src/lib/application/calculation-client.ts'))};
      export { cityRequests } from ${JSON.stringify(resolve('src/lib/adapters/city/geo.js'))};
      export { ChartSession } from ${JSON.stringify(resolve('src/lib/application/chart-session.svelte.ts'))};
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
            export function searchCity(query, options = {}) {
              return new Promise((resolve, reject) => cityRequests.push({ query, resolve, reject, signal: options.signal }));
            }
          `;
          if (id !== resolve('src/lib/application/calculation-client.ts')) return;
          return `
            import { calculateNatal } from ${JSON.stringify(resolve('src/lib/calculation/use-cases/calculate-natal.js'))};
            import { PLANETS } from ${JSON.stringify(resolve('src/lib/calculation/domain/channels.js'))};
            import { solarChart } from ${JSON.stringify(resolve('test/fixtures/personality-core.js'))};
            export const calculationCalls = [];
            export const calculationControl = { fail: false, error: undefined, defer: false, pending: [], rawResult: undefined };
            export function calculateLocally(input, options = {}) {
              calculationCalls.push(input);
              if (calculationControl.defer) return new Promise((resolve, reject) => calculationControl.pending.push({ resolve, reject, signal: options.signal }));
              if (calculationControl.fail) return Promise.reject(calculationControl.error === undefined
                ? new Error('Synthetic calculation failure') : calculationControl.error);
              return calculateNatal(input, { calculate: async () => calculationControl.rawResult ?? ({ cusps: Array.from({length:12},(_,i)=>i*30), source: 'Synthetic',
                angles: input.chartMode === 'cosmogram' ? null : { asc: 0, dsc: 180, mc: 270, ic: 90 },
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
      export const renderHarness = (props = {}) => render(Harness, { props }).body;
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
    dom.window.matchMedia = (media) => Object.assign(new dom.window.EventTarget(), {
      media, matches: media === '(prefers-reduced-motion: reduce)', onchange: null,
    });
    const spriteRequests = [];
    dom.window.fetch = async (url) => {
      spriteRequests.push(url);
      assert.fail(`Unexpected decorative asset request: ${url}`);
    };
    const scrollCalls = [];
    dom.window.scrollTo = (options) => scrollCalls.push(options);
    console.error = (...args) => {
      if (args[0] === 'Natal calculation failed') diagnostics.push(args[1]);
      else originalConsoleError(...args);
    };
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
    const { default: Harness, RadarHarness, mountHarness, hydrateHarness, settle, destroyHarness, cityRequests, calculationCalls, calculationControl, ChartSession } = await import(pathToFileURL(join(output, 'theme.mjs')));
    const target = document.getElementById('target');
    const serverInput = target.querySelector('input');
    const serverBackdrop = target.querySelector('.site-starfield');
    const serverStars = [...serverBackdrop.children];
    assert.equal(serverStars.length, 190);
    assert.equal(serverBackdrop.getAttribute('aria-hidden'), 'true');
    assert.ok(serverBackdrop.hasAttribute('inert'));
    assert.equal(serverBackdrop.querySelector('svg, canvas'), null);
    assert.equal(window.getComputedStyle(serverBackdrop).position, 'fixed');
    assert.equal(window.getComputedStyle(serverBackdrop).pointerEvents, 'none');
    const app = hydrateHarness(Harness, target);
    settle();
    assert.equal(target.querySelector('input'), serverInput);
    assert.equal(target.querySelector('.site-starfield'), serverBackdrop);
    assert.deepEqual([...serverBackdrop.children], serverStars);
    assert.equal(app.snapshot().selected, 'dark');
    assert.equal(document.documentElement.dataset.theme, 'dark');
    const nodes = [...target.querySelectorAll('input, details, [role="tooltip"], [data-result], svg')];
    const input = target.querySelector('input[aria-label="Test input"]');
    const details = target.querySelector('details');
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
    const luminance = (hex) => {
      const channels = hex.slice(1).match(/.{2}/g).map((value) => parseInt(value, 16) / 255)
        .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const contrastRatio = (foreground, background) => {
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const darkColors = rootColors();
    assert.ok(darkColors['--panel-padding-inline']?.trim(), 'Shared card padding must be configured');
    assert.equal(darkColors['--information-font-size'], '16px');
    assert.equal(darkColors['--information-line-height'], '1.5');
    assert.equal(darkColors['--information-symbol-size'], '22px');
    assert.equal(darkColors['--background'].toUpperCase(), '#100C19');
    assert.equal(darkColors['--sky-background'].replace(/,\s*/g, ','), 'radial-gradient(ellipse at 68% 55%,var(--theme-wash) 0%,transparent 61%),var(--background)');
    assert.equal(darkColors['color-scheme'], 'dark');
    assert.ok(Object.keys(darkColors).length >= 25);
    for (const id of ['light', 'dark', 'light']) {
      app.setTheme(id);
      settle();
      assert.equal(app.snapshot().selected, id);
      assert.equal(document.documentElement.dataset.theme, id);
      const currentColors = rootColors();
      assert.equal(currentColors['--accent-primary'], `var(--accent-${id === 'light' ? 'reddi' : 'fiola'})`);
      for (const role of ['--sky-background', '--sky-star', '--sky-star-bright', '--sky-star-glow', '--text', '--text-muted', '--border', '--nav-track-surface', '--selection-glow', 'color-scheme']) {
        assert.equal(currentColors[role], darkColors[role], role);
      }
      const palette = id === 'light'
        ? ['#170C12', '#371625', '#23141C', '#2C1A24', '#FFB1C2', '#E65D5D', '#6247AA']
        : ['#100C19', '#241537', '#1B1525', '#241C31', '#DCB4FF', '#6247AA', '#E65D5D'];
      const roles = ['--background', '--theme-wash', '--surface', '--field', '--accent-secondary', '--nav-gradient-start', '--nav-gradient-end'];
      roles.forEach((role, index) => assert.equal(currentColors[role].toUpperCase(), palette[index], role));
      assert.equal(currentColors['--on-primary'], currentColors['--background']);
      const primary = currentColors[id === 'light' ? '--accent-reddi' : '--accent-fiola'];
      assert.ok(contrastRatio(currentColors['--on-primary'], primary) >= 4.5, `${id} primary contrast`);
      for (const text of ['--text-muted', '--text']) {
        assert.ok(contrastRatio(currentColors[text], currentColors['--theme-wash']) >= 4.5, `${id} primary button ${text} contrast`);
      }
      for (const surface of ['--background', '--surface', '--field']) {
        for (const text of ['--text', '--text-muted']) {
          assert.ok(contrastRatio(currentColors[text], currentColors[surface]) >= 4.5, `${id} ${text}/${surface} contrast`);
        }
      }
      assert.equal(target.querySelector('.site-starfield'), serverBackdrop);
      assert.deepEqual([...serverBackdrop.children], serverStars);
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
    assert.equal(window.getComputedStyle(document.documentElement).getPropertyValue('--field').toUpperCase(), '#241C31');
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

    await t.test('preserves radar values, tie semantics and response-scoped entrance lifecycle', async () => {
      const browser = installEntryZodiacBrowser(window, { reduced: false });
      const radar = mountHarness(RadarHarness, secondTarget);
      const readRadii = () => [...secondTarget.querySelectorAll('.node')].map(node =>
        Math.hypot(Number(node.getAttribute('cx')) - 240, Number(node.getAttribute('cy')) - 205));
      const assertRadii = expected => {
        const actual = readRadii();
        assert.equal(actual.length, expected.length);
        actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]) < 1e-8));
      };
      try {
        settle();
        radar.setValues([12, 6, 3, 0, 9, 12], true); settle();
        assert.equal(browser.frames.size, 0, 'hidden results do not start an entrance');
        radar.setVisible(true); settle();
        assert.equal(browser.frames.size, 1);
        browser.tick(0); browser.tick(400); settle();
        assert.equal(browser.frames.size, 1, 'entrance still running');
        radar.setVisible(false); settle();
        assert.equal(browser.frames.size, 0, 'leaving cancels entrance');
        radar.setVisible(true); settle();
        assert.equal(browser.frames.size, 0, 'returning does not replay');
        assertRadii([139, 69.5, 34.75, 0, 104.25, 139]);
        assert.equal(secondTarget.querySelector('.center-content .chart-value'), null);
        assert.equal(secondTarget.querySelector('.center-mark').getAttribute('aria-label'), 'Channel 0, Channel 5: 12');
        radar.setValues([12, 6, 3, 0, 9, 12], true); settle();
        assert.equal(browser.frames.size, 1, 'identical scores in a new response get an entrance');
        radar.setValues([20, 10, 0, 5, 15, 0]); settle();
        assert.equal(browser.frames.size, 0, 'settings interrupt entrance');
        assertRadii([139, 69.5, 0, 34.75, 104.25, 0]);
        assert.equal(secondTarget.querySelector('.center-content .chart-value').textContent, '20');
        radar.setValues([0, 0, 0, 0, 0, 0]); settle();
        assert.equal(secondTarget.querySelector('.profile'), null);
        assert.equal(secondTarget.querySelector('.node'), null);
        assert.equal(secondTarget.querySelector('.center-content .chart-value'), null);
        assert.equal(secondTarget.querySelectorAll('.marker-control').length, 6);
        assert.equal(secondTarget.querySelector('.center-mark').getAttribute('aria-label'), 'Channel 0, Channel 1, Channel 2, Channel 3, Channel 4, Channel 5: 0');
        radar.setValues([20, 10, 0, 5, 15, 0], true); settle();
        assert.equal(browser.frames.size, 1);
        browser.motion.setMatches(true); settle();
        assert.equal(browser.frames.size, 0);
        assertRadii([139, 69.5, 0, 34.75, 104.25, 0]);
        browser.motion.setMatches(false); settle();
        assert.equal(browser.frames.size, 0, 'disabling reduced motion does not replay');
        radar.setValues([20, 10, 0, 5, 15, 0], true); settle();
        assert.equal(browser.frames.size, 1);
      } finally {
        await destroyHarness(radar);
        assert.equal(browser.frames.size, 0, 'unmount cancels pending frames');
        assert.equal(browser.motion.listeners.size, 0);
        browser.restore();
      }
    });

    function selectTab(id) {
      target.querySelector(`#tab-${id}`).click();
      settle();
      assert.equal(target.querySelector(`#tab-${id}`).getAttribute('aria-selected'), 'true');
      assert.equal(target.querySelector(`#panel-${id}`).hidden, false);
      assert.equal(target.querySelector(`#panel-${id === 'natal' ? 'channels' : 'natal'}`).hidden, true);
    }
    function editBirth() {
      selectTab('natal');
      target.querySelector('.birth-summary-button')?.click();
      settle();
      assert.equal(target.querySelector('.entry-hero').hidden, false);
    }
    function openSettings() {
      selectTab('channels');
      const toggle = target.querySelector('.channels-settings-toggle');
      if (toggle.getAttribute('aria-expanded') === 'false') toggle.click();
      settle();
      assert.equal(target.querySelector('#result-settings').hidden, false);
    }
    const format = (value) => new Intl.NumberFormat('ru-RU').format(value);
    const points = (score) => typeof score === 'number' ? score : score.total;
    function assertChartValues(scores) {
      const totals = scores.rowTotals.map((score) => format(points(score)));
      assert.deepEqual([...target.querySelectorAll('.constellation .marker-control .chart-value')].map(node => node.textContent), totals);
      const rows = [...target.querySelectorAll('.stack .row')];
      assert.equal(rows.length, CHANNELS.length);
      rows.forEach((row, index) => {
        assert.equal(row.querySelector('.row-label .chart-value').textContent, totals[index]);
        const captions = scores.matrix[index].flatMap((score, column) => points(score) > 0
          ? [`${CHANNELS[index].label} → ${CHANNELS[column].label}: ${format(points(score))}`] : []);
        assert.deepEqual([...row.querySelectorAll('button.segment')].map(button => button.getAttribute('aria-label')), captions);
      });
    }
    function assertDetail(response, session, row, column = null) {
      const expected = document.createElement('template');
      expected.innerHTML = renderSelectedChannelBody(CHANNELS[row], session.selectedChannelResult, { targetIndex: column });
      const detail = target.querySelector('.channel-detail');
      assert.equal(detail.hidden, false);
      assert.equal(detail.querySelector('.chart-heading').textContent, column === null
        ? `${CHANNELS[row].label} · все начисления` : `${CHANNELS[row].label} → ${CHANNELS[column].label}`);
      assert.equal(detail.querySelector('.channel-body').innerHTML, expected.innerHTML);
    }

    const screen = mountHarness(Harness, target, { showApp: true });
    settle();
    await t.test('uses shared glow for primary focus and expanded compact controls', () => {
      const primary = target.querySelector('.primary-button');
      assert.equal(primary.hasAttribute('aria-pressed'), false);
      assert.equal(primary.hasAttribute('aria-selected'), false);
      assert.equal(window.getComputedStyle(primary).boxShadow, 'var(--control-shadow)');
      primary.focus();
      // JSDOM caches computed styles across focus changes until a DOM mutation.
      primary.dataset.styleProbe = 'focused';
      assert.equal(primary.matches(':focus-visible'), true);
      assert.equal(window.getComputedStyle(primary).boxShadow, 'var(--selection-shadow)');
      assert.equal(window.getComputedStyle(primary).outlineStyle, 'none');
      primary.blur();
      primary.disabled = true;
      assert.equal(window.getComputedStyle(primary).boxShadow, 'none');
      primary.disabled = false;
      const news = target.querySelector('.bp-nav-news-button');
      news.focus();
      news.dataset.styleProbe = 'focused';
      const focusedGlow = window.getComputedStyle(news).getPropertyValue('--control-state-glow');
      news.blur();
      const originalRect = news.getBoundingClientRect;
      const originalWidth = window.innerWidth;
      const left = originalWidth - 160;
      news.getBoundingClientRect = () => ({ left });
      news.click();
      settle();
      const newsPanel = target.querySelector('#header-news');
      assert.equal(newsPanel.parentElement, news.parentElement);
      assert.equal(newsPanel.style.maxWidth, '146px');
      window.innerWidth = originalWidth + 100;
      window.dispatchEvent(new Event('resize'));
      settle();
      assert.equal(newsPanel.style.maxWidth, '246px');
      window.innerWidth = originalWidth;
      news.getBoundingClientRect = originalRect;
      assert.equal(news.getAttribute('aria-expanded'), 'true');
      assert.equal(window.getComputedStyle(news).getPropertyValue('--control-state-glow'), focusedGlow);
      assert.equal(window.getComputedStyle(news).boxShadow, 'none', 'shaped chrome owns the glow');
      news.click();
      settle();
    });
    const screenBackdrop = target.querySelector('.site-starfield');
    const screenStars = [...screenBackdrop.children];
    const staticScene = screenBackdrop.outerHTML;
    function assertStaticBackground() {
      assert.equal(target.querySelectorAll('.site-starfield').length, 1);
      assert.equal(target.querySelector('.site-starfield'), screenBackdrop);
      assert.deepEqual([...screenBackdrop.children], screenStars);
      assert.equal(screenBackdrop.outerHTML, staticScene);
    }
    window.dispatchEvent(new window.MouseEvent('pointermove', { clientX: 100, clientY: 100 }));
    await new Promise(resolve => window.requestAnimationFrame(resolve));
    assertStaticBackground();
    assert.equal(target.querySelectorAll('[role="tab"]').length, 2);
    assert.equal(target.querySelector('#tab-channels').disabled, true);
    assert.equal(target.querySelector('#result-settings'), null);
    const response = await calculateNatal(
      { date: '1997-01-11', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' },
      { source: 'Synthetic', async calculate() { return { source: 'Synthetic', angles: null, positions: Object.fromEntries(PLANETS.map((planet, i) => [planet, { longitude: 5 + i * 30 }])) }; } },
    );
    const chartSession = screen.snapshot().session;
    await t.test('keeps calculation loading in the submit button and omits entry-only metadata', async () => {
      assert.doesNotMatch(target.querySelector('.birth-form-content').textContent, /Данные рождения/);
      assert.equal(target.querySelector('#location-output'), null);
      const settings = target.querySelector('.birth-settings-button');
      settings.click();
      await new Promise(setImmediate);
      settle();
      const heading = target.querySelector('#birth-data-title');
      assert.equal(heading.textContent, 'Настройки карты');
      assert.equal(document.activeElement, heading);
      target.querySelector('.settings-done').click();
      await new Promise(setImmediate);
      settle();
      assert.equal(target.querySelector('#birth-data-title'), null);
      assert.equal(document.activeElement, settings);
      const mode = target.querySelector('input[name="cosmogram"]');
      assert.equal(mode.closest('label').textContent.trim(), 'Космограмма');
      assert.equal(mode.closest('.time-input-field'), target.querySelector('.time-input-field'));
      assert.equal(mode.closest('.birth-city-section'), null);
      assert.equal(window.getComputedStyle(mode.closest('label')).position, 'absolute');
      assert.equal(target.querySelector('input[name="city"]').labels[0].textContent.trim(), 'Город');
      const mainPane = mode.closest('.birth-pane');
      assert.equal(mainPane.querySelector('.field-feedback'), null);
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.ok(target.querySelector('#date-feedback'));
      assert.ok(target.querySelector('#time-feedback'));
      const date = target.querySelector('input[name="date"]');
      date.value = '1997-01-11';
      date.dispatchEvent(new Event('input', { bubbles: true }));
      target.querySelector('input[name="cosmogram"]').click();
      settle();
      assert.equal(mainPane.querySelector('.field-feedback'), null);
      assert.equal(target.querySelector('#date-feedback'), null);
      assert.equal(target.querySelector('#time-feedback'), null);
      calculationControl.defer = true;
      try {
        const form = target.querySelector('#birth-form');
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        settle();
        const button = form.querySelector('button[type="submit"]');
        assert.equal(chartSession.loading, true);
        assert.equal(button.disabled, true);
        assert.equal(button.getAttribute('aria-busy'), 'true');
        assert.equal(button.textContent.trim(), 'Рассчитываем…');
        assert.ok(button.querySelector('.calculation-loader'));
        assert.equal(target.querySelector('#status').textContent.trim(), '');
        const calls = calculationCalls.length;
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        settle();
        assert.equal(calculationCalls.length, calls);
        calculationControl.pending.at(-1).resolve(response);
        await new Promise(setImmediate);
        settle();
        assert.equal(button.disabled, false);
        assert.equal(button.getAttribute('aria-busy'), 'false');
        assert.equal(button.querySelector('.calculation-loader'), null);
        assert.equal(button.textContent.trim(), 'Построить космограмму');
        assert.ok(target.querySelector('#positions'));
        const cuspCells = [...target.querySelectorAll('.cusp-column .degree-cell')];
        assert.equal(cuspCells.length, 12);
        assert.ok(cuspCells.every((cell) => /^\d{2}°\d{2}′\d{2}″$/.test(cell.textContent)));
        assert.equal(cuspCells[0].textContent, '00°00′00″');
      } finally {
        calculationControl.defer = false;
        target.querySelector('#clear-form').click();
        settle();
      }
    });
    await t.test('keeps canonical natal selection local to each session without changing calculation data', () => {
      const selectedSession = new ChartSession();
      const otherSession = new ChartSession();
      assert.equal(selectedSession.selectedObjectId, null);
      selectedSession.selectObject('Mars');
      assert.equal(selectedSession.selectedObjectId, null);
      selectedSession.complete(response);
      otherSession.complete(response);
      const snapshot = structuredClone(response);
      const options = [selectedSession.savedChannelProfile, selectedSession.coreKey];
      const calls = calculationCalls.length;
      for (const id of DISPLAY_PLANETS) {
        selectedSession.selectObject(id);
        assert.equal(selectedSession.selectedObjectId, id);
        selectedSession.selectObject(id);
        assert.equal(selectedSession.selectedObjectId, id);
      }
      selectedSession.selectObject('Unknown');
      assert.equal(selectedSession.selectedObjectId, DISPLAY_PLANETS.at(-1));
      assert.equal(otherSession.selectedObjectId, null);
      assert.equal(selectedSession.response, response);
      assert.deepEqual(response, snapshot);
      assert.deepEqual([selectedSession.savedChannelProfile, selectedSession.coreKey], options);
      assert.equal(calculationCalls.length, calls);
    });
    await t.test('clears natal selection synchronously on response replacement and removal', () => {
      for (const transition of [
        session => session.begin(),
        session => session.fail('Synthetic failure'),
        session => session.clear(),
        session => session.complete(structuredClone(response)),
        session => { session.response = structuredClone(response); },
        session => { session.response = null; },
      ]) {
        const selectedSession = new ChartSession();
        selectedSession.complete(response);
        selectedSession.selectObject('Mars');
        selectedSession.complete(response);
        assert.equal(selectedSession.selectedObjectId, 'Mars');
        transition(selectedSession);
        assert.equal(selectedSession.selectedObjectId, null);
        selectedSession.response = response;
        assert.equal(selectedSession.selectedObjectId, null);
      }
    });
    chartSession.complete(response);
    assert.equal(chartSession.selectedObjectId, null);
    chartSession.selectObject('Mars');
    settle();
    await t.test('binds selected scoring to Channels visibility and keeps profile saves separate from natal calculation', () => {
      const saved = structuredClone(chartSession.savedChannelProfile);
      const calls = calculationCalls.length;
      const url = window.location.href;
      assert.equal(chartSession.selectedChannelResult, null);
      selectTab('channels');
      const initial = chartSession.selectedChannelResult;
      assert.ok(initial);
      assert.equal(initial.chartRevision, chartSession.chartRevision);
      selectTab('natal');
      selectTab('channels');
      assert.strictEqual(chartSession.selectedChannelResult, initial);
      const changed = structuredClone(saved);
      changed.step9 = true;
      selectTab('natal');
      chartSession.saveChannelProfile(changed);
      settle();
      assert.equal(chartSession.selectedChannelResult, null);
      selectTab('channels');
      assert.equal(chartSession.selectedChannelResult.savedSettings.step9, true);
      assert.notStrictEqual(chartSession.selectedChannelResult, initial);
      const current = chartSession.selectedChannelResult;
      chartSession.saveChannelProfile(structuredClone(changed));
      settle();
      assert.strictEqual(chartSession.selectedChannelResult, current);
      assert.equal(calculationCalls.length, calls);
      assert.strictEqual(chartSession.response, response);
      assert.equal(window.location.href, url);
      selectTab('natal');
      chartSession.saveChannelProfile(saved);
      settle();
    });
    assert.equal(target.querySelector('#panel-natal > .heading-1').hidden, true);
    assert.equal(target.querySelector('.chart-placeholder').hidden, true);
    const visibleNatalColumns = [...target.querySelector('.natal-overview').children].filter((node) => !node.hidden);
    assert.equal(visibleNatalColumns.length, 2);
    assert.ok(visibleNatalColumns[0].matches('.position-column'));
    assert.ok(visibleNatalColumns[1].matches('.cusp-column'));
    await t.test('keeps chart cards together and stacks the complete row below its minimum width', async () => {
      selectTab('channels');
      const cards = target.querySelector('.channel-graphs');
      let width = 1100;
      Object.defineProperty(cards, 'clientWidth', { configurable: true, get: () => width });
      const resize = (next) => {
        width = next;
        window.dispatchEvent(new Event('resize'));
        settle();
      };
      try {
        resize(1100);
        assert.equal(cards.classList.contains('stacked'), false);
        assert.equal(window.getComputedStyle(cards).alignItems, 'start');
        selectTab('channels');
        cards.querySelector('.marker-control').click();
        await new Promise(setImmediate);
        settle();
        const detail = target.querySelector('.channel-detail');
        assert.equal(detail.parentElement, cards);
        const close = detail.querySelector('.detail-close-button');
        assert.equal(close.getAttribute('aria-label'), 'Закрыть');
        assert.equal(close.textContent.trim(), '');
        assert.ok(close.querySelector('svg'));
        assert.equal(close.closest('.detail-heading'), null);
        assert.equal(close.parentElement, detail);
        assert.equal(window.getComputedStyle(close).position, 'absolute');
        assert.equal(cards.classList.contains('has-detail'), true);
        assert.equal(cards.classList.contains('stacked'), false);
        const shown = [...cards.children].filter((card) => !card.hidden);
        assert.equal(shown.length, 3);
        assert.ok(shown[0].matches('.channel-radar'));
        assert.ok(shown[1].matches('.channel-composition'));
        assert.ok(shown[2].matches('.channel-detail'));
        resize(1023);
        assert.equal(cards.classList.contains('stacked'), true);
        resize(1024);
        assert.equal(cards.classList.contains('stacked'), false);
        detail.querySelector('.detail-close-button').click();
        settle();
        assert.equal(detail.hidden, true);
        assert.equal(cards.classList.contains('has-detail'), false);
        resize(651);
        assert.equal(cards.classList.contains('stacked'), true);
        resize(652);
        assert.equal(cards.classList.contains('stacked'), false);
      } finally {
        delete cards.clientWidth;
        window.dispatchEvent(new Event('resize'));
        selectTab('natal');
        settle();
      }
    });
    await t.test('shares checkbox defaults and preserves Personality Core bindings', () => {
      const checkboxes = [...target.querySelectorAll('input[type="checkbox"]')];
      assert.ok(checkboxes.length > 3);
      assert.ok(checkboxes.every((input) => input.classList.contains('small-checkbox')));
      const coreInputs = [...target.querySelectorAll('.core-settings input')];
      for (const [index, key] of ['dual', 'boundaries', 'receptions'].entries()) {
        const initial = chartSession.coreOptions[key];
        coreInputs[index].click();
        settle();
        assert.equal(chartSession.coreOptions[key], !initial);
        assert.equal(coreInputs[index].checked, !initial);
        const expected = document.createElement('div');
        expected.innerHTML = renderPersonalityCoreSummary(response.calculation.core.variants[chartSession.coreKey]);
        assert.equal(target.querySelector('[data-core-summary]').textContent, expected.textContent);
        coreInputs[index].click();
        settle();
        assert.equal(chartSession.coreOptions[key], initial);
      }
      openSettings();
      assert.equal(target.querySelectorAll('.small-help-button.option-group-help').length, 11);
      target.querySelector('.channels-settings-toggle').click(); settle();
      selectTab('natal');
    });
    assert.equal(target.querySelector('#tab-channels').disabled, false);
    assert.equal(target.querySelector('.entry-hero').hidden, true);
    assertStaticBackground();
    assert.equal(target.querySelector('.matrix'), null);
    assert.equal(target.querySelector('.channel-detail').hidden, true);
    assertChartValues(chartSession.selectedChannelResult);
    assert.ok(target.querySelector('.personality-core'));
    assert.match(target.querySelector('.approximation').textContent, /12:00 по времени Минска/);
    const toggle = target.querySelector('button[aria-label="Переключить на тему «Редди»"]');
    const purpleIcon = toggle.innerHTML;
    toggle.focus();
    toggle.click();
    settle();
    assert.equal(toggle.getAttribute('aria-label'), 'Переключить на тему «Фиола»');
    assert.notEqual(toggle.innerHTML, purpleIcon);
    assert.equal(document.documentElement.dataset.theme, 'light');
    assert.equal(document.activeElement, toggle);
    assertStaticBackground();
    assert.equal(chartSession.response, response);
    assert.equal(chartSession.selectedObjectId, 'Mars');
    toggle.click();
    settle();
    assert.equal(toggle.getAttribute('aria-label'), 'Переключить на тему «Редди»');
    selectTab('channels');
    assertStaticBackground();
    assert.equal(chartSession.selectedObjectId, 'Mars');
    window.dispatchEvent(new Event('resize'));
    settle();
    assert.equal(chartSession.selectedObjectId, 'Mars');
    assert.deepEqual(scrollCalls.at(-1), { top: 0, behavior: 'instant' });
    assert.equal(target.querySelector('#result-settings').hidden, true);
    openSettings();
    assertStaticBackground();
    const help = target.querySelector('button[aria-controls="reception-help-sameSignConjunctions"]');
    assert.equal(target.querySelector('#reception-sameSignConjunctions-toggle').disabled, true);
    help.click();
    settle();
    assert.ok(target.querySelector('[role="tooltip"].option-group-popover'));
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    settle();
    assert.equal(target.querySelector('.option-group-popover'), null);
    const marker = target.querySelector('.constellation .marker-control');
    marker.click();
    await new Promise(setImmediate);
    settle();
    assertDetail(response, chartSession, 0);
    assert.equal(window.getComputedStyle(marker).boxShadow, 'none', 'radar glow follows its SVG outline');
    assert.equal(window.getComputedStyle(marker).getPropertyValue('--control-state-glow'), 'var(--selection-glow-color)');
    assert.equal(marker.querySelector('.focus-outline'), null);
    const detail = target.querySelector('.channel-detail');
    let heading = detail.querySelector('.chart-heading');
    assert.equal(document.activeElement, heading);
    assert.equal(detail.querySelectorAll('.step:not(.reception-step)').length, 10);
    const maximumLabel = target.querySelector('.center-mark').getAttribute('aria-label');
    marker.click(); settle();
    assert.equal(detail.hidden, true);
    assert.equal(document.activeElement, marker);
    marker.click(); await new Promise(setImmediate); settle();
    assertDetail(response, chartSession, 0);
    heading = detail.querySelector('.chart-heading');
    assert.equal(target.querySelector('.center-mark').getAttribute('aria-label'), maximumLabel);
    const beforeDraft = chartSession.selectedChannelResult;
    target.querySelector('#reception-toggle').click(); settle();
    assert.strictEqual(chartSession.selectedChannelResult, beforeDraft);
    const saveProfile = () => { [...target.querySelectorAll('#result-settings button')].find((button) => button.textContent === 'Сохранить').click(); settle(); assert.equal(document.activeElement, target.querySelector('.channels-settings-toggle')); };
    saveProfile();
    assert.equal(target.querySelector('.channel-detail'), detail);
    assert.equal(detail.querySelectorAll('.reception-step').length, 0);
    assertDetail(response, chartSession, 0);
    assert.equal(chartSession.savedChannelProfile.receptions.enabled, false);
    const stack = target.querySelector('.stack');
    openSettings();
    target.querySelector('#reception-toggle').click(); settle();
    target.querySelector('#reception-step8-toggle').click(); settle();
    saveProfile();
    assert.equal(target.querySelector('.stack'), stack);
    assert.equal(chartSession.savedChannelProfile.receptions.enabled, true);
    const resultNode = target.querySelector('#results');
    screen.setTheme('light');
    settle();
    assert.equal(target.querySelector('#results'), resultNode);
    assert.equal(chartSession.response, response);
    assert.equal(chartSession.selectedObjectId, 'Mars');
    assert.equal(chartSession.savedChannelProfile.receptions.enabled, true);
    const cell = target.querySelector('.stack .row button.segment');
    const column = chartSession.selectedChannelResult.matrix[0].findIndex(score => points(score) > 0);
    cell.click();
    await new Promise(setImmediate);
    settle();
    assertDetail(response, chartSession, 0, column);
    assert.equal(marker.getAttribute('aria-pressed'), 'true');
    marker.click(); await new Promise(setImmediate); settle();
    assertDetail(response, chartSession, 0);
    cell.click(); await new Promise(setImmediate); settle();
    target.querySelector('.channel-detail .detail-close-button').click();
    settle();
    assert.equal(target.querySelector('.channel-detail').hidden, true);
    assert.equal(document.activeElement, cell);
    target.querySelector('.stack .row-label').click();
    await new Promise(setImmediate);
    settle();
    assertDetail(response, chartSession, 0);
    chartSession.complete(structuredClone(response));
    settle();
    assert.equal(target.querySelector('.channel-detail').hidden, true);
    editBirth();
    assertStaticBackground();
    target.querySelector('#clear-form').click();
    settle();
    assert.equal(target.querySelector('#results'), null);
    assert.equal(target.querySelector('#tab-channels').disabled, true);
    const dateInput = target.querySelector('input[name="date"]');
    dateInput.value = '2000-01-01';
    dateInput.dispatchEvent(new Event('input', { bubbles: true }));
    target.querySelector('input[name="cosmogram"]').click();
    settle();
    const replaceState = history.replaceState;
    const diagnosticsBeforeSharing = diagnostics.length;
    try {
      history.replaceState = () => { throw new Error('Synthetic history failure'); };
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.ok(chartSession.response, 'URL failure must preserve a valid calculation');
      assert.equal(chartSession.loading, false);
      assert.equal(chartSession.statusKind, 'error');
      assert.equal(chartSession.selectedChannelResult, null);
      selectTab('channels');
      assertChartValues(chartSession.selectedChannelResult);
      editBirth();
    } finally {
      history.replaceState = replaceState;
    }
    assert.equal(diagnostics.length, diagnosticsBeforeSharing);
    target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(setImmediate);
    settle();
    assert.ok(chartSession.response);
    assert.equal(chartSession.statusKind, '');
    assert.match(window.location.search, /d=2000-01-01/);
    editBirth();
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
    const editedSearch = searchCity('Edited test city');
    cityInput.value = 'Changed query';
    cityInput.dispatchEvent(new Event('input', { bubbles: true }));
    settle();
    assert.equal(editedSearch.signal.aborted, true);
    editedSearch.resolve([{ label: 'Obsolete result', latitude: 0, longitude: 0, timeZone: 'UTC' }]);
    await new Promise(setImmediate);
    settle();
    assert.equal(target.querySelector('#city-results').textContent.trim(), '');
    assert.doesNotMatch(target.querySelector('#city-feedback')?.textContent ?? '', /Ищем город/);
    const replacedSearch = searchCity('Repeated test city');
    target.querySelector('#city-search').click();
    settle();
    assert.equal(replacedSearch.signal.aborted, true);
    const repeatedSearch = cityRequests.at(-1);
    assert.equal(repeatedSearch.signal.aborted, false);
    replacedSearch.reject(new Error('Obsolete repeated query'));
    repeatedSearch.resolve([]);
    await new Promise(setImmediate);
    settle();
    const firstSearch = searchCity('First test city');
    assert.equal(chartSession.status, calculationStatus);
    chartSession.begin();
    const loadingStatus = chartSession.status;
    firstSearch.resolve([]);
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, loadingStatus);
    assert.equal(chartSession.loading, true);
    assert.match(target.querySelector('#city-feedback').textContent, /Города не найдены/);
    const failedSearch = searchCity('Failing test city');
    chartSession.fail('Synthetic calculation error');
    failedSearch.reject(new Error('Synthetic city error'));
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, 'Synthetic calculation error');
    assert.match(target.querySelector('#city-feedback').textContent, /Не удалось найти город/);
    assert.equal(cityInput.getAttribute('aria-invalid'), 'true');
    const supersededSearch = searchCity('Superseded test city');
    const successfulSearch = searchCity('Successful test city');
    assert.equal(supersededSearch.signal.aborted, true);
    successfulSearch.resolve([{ label: 'Selected test city', latitude: 0, longitude: 0, timeZone: 'UTC' }]);
    await new Promise(setImmediate);
    settle();
    target.querySelector('.city-option').click();
    supersededSearch.reject(new Error('Superseded city error'));
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, 'Synthetic calculation error');
    assert.equal(target.querySelector('#location-output'), null);
    assert.doesNotMatch(target.querySelector('.birth-form-content').textContent, /UTC · 0\.0000, 0\.0000/);
    assert.equal(target.querySelector('#city-results').textContent.trim(), '');
    assert.equal(cityInput.getAttribute('aria-invalid'), 'false');
    const staleSearch = searchCity('Stale test city');
    target.querySelector('#clear-form').click();
    settle();
    assert.equal(staleSearch.signal.aborted, true);
    staleSearch.reject(new Error('Obsolete city error'));
    await new Promise(setImmediate);
    settle();
    assert.equal(chartSession.status, '');
    assert.equal(target.querySelector('#city-results').textContent.trim(), '');
    const unmountedSearch = searchCity('Unmounted test city');
    await destroyHarness(screen);
    assert.equal(unmountedSearch.signal.aborted, true);
    unmountedSearch.reject(new Error('Obsolete city error after destruction'));
    await new Promise(setImmediate);
    settle();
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
      assert.equal(session.savedChannelProfile.receptions.enabled, true);
      assert.equal(session.savedChannelProfile.boundaries.houses, true);
      assert.equal(session.selectedChannelResult, null);
      selectTab('channels'); selectTab('natal');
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
      assert.equal(target.querySelector('#result-settings').hidden, true);
      openSettings();
      const save = () => { [...target.querySelectorAll('#result-settings button')].find((button) => button.textContent === 'Сохранить').click(); settle(); };
      for (const id of ['base-step9-toggle', 'base-step10-toggle', 'boundary-houses-toggle']) {
        openSettings();
        const previous = session.selectedChannelResult;
        target.querySelector(`#${id}`).click(); settle();
        assert.strictEqual(session.selectedChannelResult, previous);
        save();
        assert.notStrictEqual(session.selectedChannelResult, previous);
        assertChartValues(session.selectedChannelResult);
        assert.equal(target.querySelector('.personality-core').innerHTML, coreMarkup);
      }
      openSettings();
      const settings = target.querySelector('.channels-settings-toggle');
      settings.click();
      settle();
      assert.equal(target.querySelector('#result-settings').hidden, true);
      settings.click();
      settle();
      assertChartValues(session.selectedChannelResult);
      selectTab('natal');
      assert.equal(target.querySelector('.personality-core').innerHTML, coreMarkup);
      selectTab('channels');
      assertChartValues(session.selectedChannelResult);
      assert.equal(calculationCalls.length, callCount);
      assert.equal(session.response, prepared);
      assert.equal(window.location.href, sharedUrl);
      if (search.includes('t=11:00')) {
        editBirth();
        const time = target.querySelector('input[name="time"]');
        assert.equal(time.type, 'time');
        for (const expected of ['10:02', '11:00']) {
          editBirth();
          time.value = expected;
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
      editBirth();
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.equal(session.response, null);
      assert.equal(target.querySelector('.personality-core'), null);
      assert.equal(session.statusKind, 'error');
      calculationControl.fail = false;
      session.complete(prepared);
      settle();
      editBirth();
      target.querySelector('#clear-form').click();
      settle();
      assert.equal(target.querySelector('.personality-core'), null);
      assert.equal(window.location.search, '');
      assert.equal(target.querySelector('#house-system-note'), null);
      const cosmogram = target.querySelector('input[name="cosmogram"]');
      cosmogram.click();
      settle();
      assert.equal(target.querySelector('input[name="houseSystem"]').value, 'whole-sign-sun');
      assert.equal(target.querySelector('input[name="time"]').disabled, true);
      cosmogram.click();
      settle();
      assert.equal(target.querySelector('input[name="houseSystem"]').value, 'placidus');
      assert.equal(target.querySelector('#house-system-note'), null);
      session.complete(prepared);
      settle();
      editBirth();
      const beforeInvalid = calculationCalls.length;
      const beforeInvalidDiagnostics = diagnostics.length;
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.equal(session.response, prepared);
      assert.equal(calculationCalls.length, beforeInvalid);
      assert.equal(diagnostics.length, beforeInvalidDiagnostics);
      assert.equal(target.querySelector('input[name="date"]').getAttribute('aria-invalid'), 'true');
      assert.equal(document.activeElement, target.querySelector('input[name="date"]'));
      await destroyHarness(restored);
    }

    const sharedCosmogram = '/?d=2026-12-12&m=cosmogram&hs=whole-sign-sun';
    history.replaceState(null, '', sharedCosmogram);
    const failureScreen = mountHarness(Harness, target, { showApp: true });
    await new Promise(setImmediate);
    settle();
    const failureSession = failureScreen.snapshot().session;
    const genericFailure = 'Не удалось выполнить расчёт. Повторите попытку позже.';
    for (const error of [
      ...['ephemeris-load-failed', 'ephemeris-calculation-failed', 'placidus-unavailable', 'body-unavailable']
        .map(code => Object.assign(new Error('Provider internals', {
          cause: Object.assign(new Error('Native detail'), { fn: 'native-operation' }),
        }), { code })),
      new Error('Unexpected internals'), null,
    ]) {
      const previous = failureSession.response;
      assert.ok(previous);
      editBirth();
      calculationControl.fail = true;
      calculationControl.error = error;
      const before = diagnostics.length;
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.equal(failureSession.response, null);
      assert.equal(failureSession.loading, false);
      assert.equal(target.querySelectorAll('#status').length, 1);
      assert.equal(target.querySelector('#status').textContent.trim(), genericFailure);
      assert.equal(target.querySelector('#positions'), null);
      assert.equal(target.querySelector('#results'), null);
      assert.equal(target.querySelector('.personality-core'), null);
      assert.equal(target.querySelector('#tab-channels').disabled, true);
      assert.equal(target.querySelector('#tab-natal').getAttribute('aria-selected'), 'true');
      assert.equal(target.querySelector('.entry-hero').hidden, false);
      assert.equal(target.querySelector('input[name="date"]').value, '2026-12-12');
      assert.equal(target.querySelector('input[name="cosmogram"]').checked, true);
      assert.doesNotMatch(target.textContent, /Provider internals|Native detail|Unexpected internals|ephemeris-load-failed/);
      assert.equal(diagnostics.length, before + 1);
      assert.equal(diagnostics.at(-1).code, error?.code ?? null);
      if (error?.cause) assert.equal(diagnostics.at(-1).error.cause.fn, 'native-operation');
      calculationControl.fail = false;
      calculationControl.error = undefined;
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(setImmediate);
      settle();
      assert.ok(failureSession.response);
      assert.notEqual(failureSession.response, previous);
      assert.equal(failureSession.status, '');
      assert.equal(failureSession.statusKind, '');
      assert.equal(target.querySelector('.entry-hero').hidden, true);
      assert.equal(diagnostics.length, before + 1);
    }
    await destroyHarness(failureScreen);

    calculationControl.fail = true;
    calculationControl.error = Object.assign(new Error('Shared provider failure'), { code: 'ephemeris-load-failed' });
    history.replaceState(null, '', sharedCosmogram);
    const beforeSharedFailure = diagnostics.length;
    const sharedFailure = mountHarness(Harness, target, { showApp: true });
    await new Promise(setImmediate);
    settle();
    assert.equal(sharedFailure.snapshot().session.response, null);
    assert.equal(target.querySelector('#status').textContent.trim(), genericFailure);
    assert.equal(diagnostics.length, beforeSharedFailure + 1);
    await destroyHarness(sharedFailure);

    for (const [code, field] of [
      ['invalid-offset', 'utcOffset'], ['invalid-local-time', 'time'],
      ['ambiguous-local-time', 'time'], ['invalid-time-zone', 'city'], ['missing-time-zone', 'city'],
    ]) {
      calculationControl.error = new BirthTimeError(code, 'Internal input details');
      history.replaceState(null, '', '/?d=2000-01-01&t=11:00&c=Test&la=20&lo=30&z=UTC');
      const before = diagnostics.length;
      const invalid = mountHarness(Harness, target, { showApp: true });
      await new Promise(setImmediate);
      settle();
      const fieldInput = target.querySelector(`input[name="${field}"]`);
      assert.equal(document.activeElement, fieldInput, code);
      assert.equal(fieldInput.getAttribute('aria-invalid'), 'true', code);
      assert.equal(invalid.snapshot().session.loading, false);
      assert.equal(invalid.snapshot().session.status, '');
      assert.equal(target.querySelector('#status').textContent.trim(), '');
      assert.doesNotMatch(target.textContent, /Internal input details/);
      assert.equal(diagnostics.length, before);
      await destroyHarness(invalid);
    }
    calculationControl.fail = false;
    calculationControl.error = undefined;

    const validRaw = {
      positions: Object.fromEntries(PLANETS.map((planet, index) => [planet, { longitude: 5 + index * 30 }])),
      cusps: Array.from({ length: 12 }, (_, index) => index * 30),
      angles: { asc: 0, dsc: 180, mc: 270, ic: 90 },
    };
    for (const [invalidRaw, code] of [
      [{ ...validRaw, angles: undefined }, 'angles-unavailable'],
      [{ ...validRaw, angles: { ...validRaw.angles, dsc: 181 } }, 'angles-unavailable'],
      [{ ...validRaw, cusps: [0, 60, 30, ...validRaw.cusps.slice(3)] }, 'placidus-unavailable'],
      [{ ...validRaw, substituted: true }, 'placidus-unavailable'],
      [{ ...validRaw, positions: { ...validRaw.positions, Moon: { longitude: NaN } } }, 'body-unavailable'],
    ]) {
      calculationControl.rawResult = invalidRaw;
      history.replaceState(null, '', '/?d=2000-01-01&t=11:00&c=Test&la=20&lo=30&z=UTC');
      const before = diagnostics.length;
      const invalid = mountHarness(Harness, target, { showApp: true });
      await new Promise(setImmediate);
      settle();
      assert.equal(invalid.snapshot().session.response, null);
      assert.equal(invalid.snapshot().session.loading, false);
      assert.equal(target.querySelector('#status').textContent.trim(), genericFailure);
      assert.equal(target.querySelector('#results'), null);
      assert.equal(target.querySelector('#positions'), null);
      assert.equal(target.querySelector('#tab-channels').disabled, true);
      assert.equal(target.querySelector('.entry-hero').hidden, false);
      assert.equal(diagnostics.length, before + 1);
      assert.equal(diagnostics.at(-1).code, code);
      await destroyHarness(invalid);
    }
    calculationControl.rawResult = undefined;

    calculationControl.defer = true;
    history.replaceState(null, '', sharedCosmogram);
    const staleScreen = mountHarness(Harness, target, { showApp: true });
    await new Promise(setImmediate);
    settle();
    const staleSession = staleScreen.snapshot().session;
    const beforeStale = diagnostics.length;
    const resetRequest = calculationControl.pending.at(-1);
    target.querySelector('#clear-form').click();
    settle();
    assert.equal(resetRequest.signal.aborted, true);
    resetRequest.reject(new Error('Obsolete after reset'));
    await new Promise(setImmediate);
    settle();
    assert.equal(staleSession.response, null);
    assert.equal(staleSession.status, '');
    assert.equal(diagnostics.length, beforeStale);
    function submitCosmogram(date) {
      const dateInput = target.querySelector('input[name="date"]');
      dateInput.value = date;
      dateInput.dispatchEvent(new Event('input', { bubbles: true }));
      const mode = target.querySelector('input[name="cosmogram"]');
      if (!mode.checked) mode.click();
      settle();
      target.querySelector('#birth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      settle();
    }
    submitCosmogram('2000-01-01');
    const replacedRequest = calculationControl.pending.at(-1);
    target.querySelector('#clear-form').click();
    settle();
    assert.equal(replacedRequest.signal.aborted, true);
    calculationControl.defer = false;
    submitCosmogram('2026-12-12');
    await new Promise(setImmediate);
    settle();
    const replacement = staleSession.response;
    assert.ok(replacement);
    replacedRequest.reject(new Error('Obsolete after replacement'));
    await new Promise(setImmediate);
    settle();
    assert.equal(staleSession.response, replacement);
    assert.equal(staleSession.status, '');
    assert.equal(diagnostics.length, beforeStale);
    assert.ok(target.querySelector('#positions'));
    editBirth();
    calculationControl.defer = true;
    submitCosmogram('2000-01-01');
    const unmountedRequest = calculationControl.pending.at(-1);
    await destroyHarness(staleScreen);
    assert.equal(unmountedRequest.signal.aborted, true);
    unmountedRequest.reject(new Error('Obsolete after destruction'));
    await new Promise(setImmediate);
    settle();
    assert.equal(diagnostics.length, beforeStale);
    calculationControl.defer = false;

    await t.test('resets the saved channel profile during shared restoration and stops active scoring on unmount', async () => {
      const search = '?d=1988-06-28&t=11:00&c=Test&la=20&lo=30&z=UTC';
      history.replaceState(null, '', `/${search}`);
      const shell = mountHarness(Harness, target);
      settle();
      try {
        const session = shell.snapshot().session;
        const custom = structuredClone(session.savedChannelProfile);
        custom.step9 = true;
        session.saveChannelProfile(custom);
        const calls = calculationCalls.length;
        const url = window.location.href;
        shell.setShowApp(true);
        settle();
        await new Promise(setImmediate);
        settle();
        assert.strictEqual(shell.snapshot().session, session);
        assert.equal(calculationCalls.length, calls + 1);
        assert.ok(session.response);
        assert.equal(session.savedChannelProfile.step9, false);
        assert.equal(session.selectedChannelResult, null);
        assert.equal(window.location.href, url);
        selectTab('channels');
        assert.ok(session.selectedChannelResult);
        assert.equal(session.selectedChannelResult.savedSettings.step9, false);
        shell.setShowApp(false);
        settle();
        session.saveChannelProfile(custom);
        assert.equal(session.selectedChannelResult, null);
        assert.equal(calculationCalls.length, calls + 1);
      } finally {
        await destroyHarness(shell);
      }
    });

    assert.deepEqual(spriteRequests, []);
    await t.test('activates the reference renderer only for Entry and cleans up on transitions', async () => {
      history.replaceState(null, '', '/');
      const browser = installEntryZodiacBrowser(window, { reduced: true, fine: false });
      const lifecycle = mountHarness(Harness, target, { showApp: true });
      const drain = async () => { await new Promise(setImmediate); settle(); };
      try {
        settle();
        const backdrop = target.querySelector('.site-starfield');
        const stars = [...backdrop.children];
        const session = lifecycle.snapshot().session;
        assert.equal(target.querySelector('canvas'), null);
        browser.motion.setMatches(false); settle(); await drain();
        const canvas = target.querySelector('canvas');
        assert.ok(canvas);
        assert.equal(browser.frames.size, 1);
        assert.ok(backdrop.classList.contains('stars-hidden'));
        lifecycle.setTheme('light'); settle();
        assert.equal(target.querySelector('canvas'), canvas);
        session.begin(); settle();
        assert.equal(target.querySelector('canvas'), canvas);
        session.fail('Synthetic failure'); settle();
        assert.equal(target.querySelector('canvas'), canvas);
        const url = window.location.href;
        session.complete(response); settle();
        assert.equal(window.location.href, url);
        assert.equal(target.querySelector('canvas'), null);
        assert.equal(browser.frames.size, 0);
        selectTab('channels'); openSettings();
        assert.equal(target.querySelector('canvas'), null);
        editBirth(); await drain();
        assert.equal(browser.frames.size, 1);
        for (let i=0;i<3;i++) {
          browser.motion.setMatches(true); settle();
          assert.equal(target.querySelector('canvas'), null);
          assert.equal(browser.frames.size, 0);
          assert.equal(backdrop.classList.contains('stars-hidden'), false);
          browser.motion.setMatches(false); settle(); await drain();
          assert.equal(browser.frames.size, 1);
        }
        assert.equal(target.querySelector('.site-starfield'), backdrop);
        assert.deepEqual([...backdrop.children], stars);
        assert.equal(browser.requests.length, 0);
      } finally {
        await destroyHarness(lifecycle);
        assert.equal(browser.frames.size, 0);
        assert.equal(browser.motion.listeners.size, 0);
        assert.equal(browser.media.listeners.size, 0);
        assert.equal(browser.listeners.size, 0);
        assert.equal(browser.documentListeners.size, 0);
        browser.restore();
      }
    });
    assert.deepEqual(browserErrors, []);
  } finally {
    console.error = originalConsoleError;
    dom?.window.close();
    await rm(output, { recursive: true, force: true });
  }
});
