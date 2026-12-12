import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { JSDOM } from 'jsdom';

it('updates dividers for wrapped rows and releases removed columns', async () => {
  const output = await mkdtemp(join(tmpdir(), 'astro-columns-'));
  const dom = new JSDOM('<div id="target"></div>', { pretendToBeVisual: true, url: 'https://example.test/' });
  const originals = new Map();
  let app;
  let destroy;
  let resize;
  const observed = new Set();
  const observerDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver');
  Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, value: class {
    constructor(callback) { resize = callback; }
    observe(element) { observed.add(element); }
    unobserve(element) { observed.delete(element); }
    disconnect() { observed.clear(); }
  } });
  try {
    const constructors = Object.getOwnPropertyNames(dom.window).filter(key => /^(HTML|SVG)/.test(key));
    for (const key of [...constructors, 'window', 'document', 'navigator', 'Node', 'Element', 'Text', 'Comment', 'Event', 'MutationObserver', 'customElements']) {
      originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    }
    const entry = join(output, 'entry.js');
    await writeFile(entry, `
      import Harness from ${JSON.stringify(resolve('test/fixtures/ContentColumnsHarness.svelte'))};
      import { mount, flushSync, unmount } from ${JSON.stringify(resolve('node_modules/svelte/src/index-client.js'))};
      export const start = target => mount(Harness, { target });
      export { flushSync as settle, unmount as destroy };
    `);
    await build({
      configFile: false, logLevel: 'silent', plugins: [svelte()],
      build: { outDir: output, emptyOutDir: false, lib: { entry, formats: ['es'], fileName: () => 'settings.mjs' } },
    });
    const harness = await import(pathToFileURL(join(output, 'settings.mjs')));
    destroy = harness.destroy;
    app = harness.start(document.getElementById('target'));
    harness.settle();
    const columns = () => [...document.querySelectorAll('.content-column')];
    assert.equal(columns().length, 3);
    // Synthetic offsets exercise divider logic without claiming browser layout coverage.
    const [first, second, third] = columns();
    Object.defineProperty(third, 'offsetTop', { configurable: true, value: 100 });
    resize();
    assert.equal(first.hasAttribute('data-row-start'), true);
    assert.equal(second.hasAttribute('data-row-start'), false);
    assert.equal(third.hasAttribute('data-row-start'), true);
    Object.defineProperty(third, 'offsetTop', { configurable: true, value: 0 });
    resize();
    assert.equal(third.hasAttribute('data-row-start'), false);
    app.setCount(1);
    harness.settle();
    await Promise.resolve();
    resize();
    assert.equal(columns().length, 1);
    assert.equal(observed.has(second), false);
    assert.equal(observed.has(third), false);
    app.setCount(5);
    harness.settle();
    await Promise.resolve();
    resize();
    assert.equal(columns().length, 5);
  } finally {
    if (app) await destroy(app);
    assert.equal(observed.size, 0);
    if (observerDescriptor) Object.defineProperty(globalThis, 'ResizeObserver', observerDescriptor);
    else delete globalThis.ResizeObserver;
    dom.window.close();
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    await rm(output, { recursive: true, force: true });
  }
});
