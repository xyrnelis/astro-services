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
import { PLANETS } from '../src/lib/calculation/domain/channels.js';

it('hydrates and switches themes through the real layout without replacing feature state or DOM', async () => {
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
    `);
    await build({
      configFile: false,
      logLevel: 'silent',
      plugins: [svelte()],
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
    const { default: Harness, mountHarness, hydrateHarness, settle, destroyHarness } = await import(pathToFileURL(join(output, 'theme.mjs')));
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
    const mainSwitch = target.querySelector('#reception-toggle');
    mainSwitch.click();
    settle();
    assert.equal(chartSession.receptionEnabled, true);
    assert.equal(target.querySelector('#reception-signs-toggle').disabled, false);
    target.querySelector('#reception-signs-toggle').click();
    settle();
    assert.equal(target.querySelector('#reception-conjunctions-toggle').disabled, true);
    const resultNode = target.querySelector('#results');
    screen.setTheme('light');
    settle();
    assert.equal(target.querySelector('#results'), resultNode);
    assert.equal(chartSession.response, response);
    assert.equal(chartSession.receptionEnabled, true);
    target.querySelector('#clear-form').click();
    settle();
    assert.equal(target.querySelector('#results'), null);
    assert.equal(target.querySelectorAll('nav a[aria-disabled="true"]').length, 4);
    await destroyHarness(screen);
    assert.deepEqual(browserErrors, []);
  } finally {
    dom?.window.close();
    await rm(output, { recursive: true, force: true });
  }
});
