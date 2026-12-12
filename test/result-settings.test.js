import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { JSDOM } from 'jsdom';

it('preserves independent settings, dependent options and one-open help', async () => {
  const output = await mkdtemp(join(tmpdir(), 'astro-settings-'));
  const dom = new JSDOM('<div id="target"></div>', { pretendToBeVisual: true, url: 'https://example.test/' });
  const originals = new Map();
  let app;
  let destroy;
  try {
    const constructors = Object.getOwnPropertyNames(dom.window).filter(key => /^(HTML|SVG)/.test(key));
    for (const key of [...constructors, 'window', 'document', 'navigator', 'Node', 'Element', 'Text', 'Comment', 'Event', 'MutationObserver', 'customElements']) {
      originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
    }
    const entry = join(output, 'entry.js');
    await writeFile(entry, `
      import Harness from ${JSON.stringify(resolve('test/fixtures/ResultSettingsHarness.svelte'))};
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
    const field = id => document.getElementById(id);
    const click = element => { element.click(); harness.settle(); };
    assert.equal(document.querySelectorAll('fieldset').length, 2);
    assert.equal(field('reception-signs-toggle').disabled, true);
    click(field('reception-toggle'));
    assert.equal(field('reception-signs-toggle').disabled, false);
    assert.equal(field('boundary-signs-toggle').disabled, true);
    click(field('reception-signs-toggle'));
    assert.equal(field('reception-conjunctions-toggle').checked, false);
    assert.equal(field('reception-conjunctions-toggle').disabled, true);
    click(field('boundary-toggle'));
    assert.equal(field('boundary-conjunctions-toggle').checked, true);
    assert.equal(field('boundary-conjunctions-toggle').disabled, false);
    const help = document.querySelectorAll('.option-group-help');
    click(help[0]);
    assert.equal(document.querySelector('[role="tooltip"]').id, 'reception-help-steps');
    click(help[4]);
    assert.equal(document.querySelectorAll('[role="tooltip"]').length, 1);
    assert.equal(document.querySelector('[role="tooltip"]').id, 'boundary-help-steps');
    window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
    harness.settle();
    assert.equal(document.querySelector('[role="tooltip"]'), null);
  } finally {
    if (app) await destroy(app);
    dom.window.close();
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    await rm(output, { recursive: true, force: true });
  }
});
