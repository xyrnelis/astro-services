import { it } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountEntryZodiacCanvas } from '../src/lib/components/entry-zodiac-canvas.ts';
import { installEntryZodiacBrowser } from './fixtures/entry-zodiac-browser.js';

it('uses reference counts and releases its loop and listeners', async () => {
 const dom=new JSDOM('<canvas></canvas>',{pretendToBeVisual:true});
 const view=dom.window;view.innerWidth=1440;view.innerHeight=900;
 const browser=installEntryZodiacBrowser(view);
 const renderer=mountEntryZodiacCanvas(view.document.querySelector('canvas'));
 assert.equal(await renderer.ready,true);
 assert.deepEqual(renderer.counts,{glyphs:56,stars:188});
 assert.equal(browser.frames.size,1);
 assert.equal(browser.requests.length,0);
 renderer.dispose();renderer.dispose();
 assert.equal(browser.frames.size,0);
 assert.equal(browser.listeners.size,0);
 assert.equal(browser.documentListeners.size,0);
 assert.equal(browser.media.listeners.size,0);
 dom.window.close();
});
it('ignores initialization after disposal and falls back when Canvas is unavailable', async () => {
 const dom=new JSDOM('<canvas></canvas>',{pretendToBeVisual:true});
 const browser=installEntryZodiacBrowser(dom.window);
 const canvas=dom.window.document.querySelector('canvas');
 const late=mountEntryZodiacCanvas(canvas);late.dispose();
 assert.equal(await late.ready,false);
 canvas.getContext=()=>null;
 assert.equal(await mountEntryZodiacCanvas(canvas).ready,false);
 assert.equal(browser.frames.size,0);
 dom.window.close();
});
