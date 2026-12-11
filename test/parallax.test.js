import { it } from 'node:test';
import assert from 'node:assert/strict';
import { initializeParallax } from '../src/lib/presentation/parallax.js';

it('bounds pointer movement, responds to preferences and removes pending work on disposal', () => {
  const reduced = Object.assign(new EventTarget(), { matches: false });
  const fine = Object.assign(new EventTarget(), { matches: true });
  const view = Object.assign(new EventTarget(), { innerWidth: 1000, innerHeight: 800 });
  const frames = new Map();
  let nextFrame = 0;
  view.matchMedia = (query) => query.includes('reduced') ? reduced : fine;
  view.requestAnimationFrame = (callback) => { frames.set(++nextFrame, callback); return nextFrame; };
  view.cancelAnimationFrame = (id) => frames.delete(id);
  const values = new Map();
  const scene = { ownerDocument: { defaultView: view }, style: { setProperty: (key, value) => values.set(key, value) } };
  const move = (x, y) => view.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: x, clientY: y }));
  const flush = () => { const pending = [...frames.values()]; frames.clear(); pending.forEach((callback) => callback()); };
  const dispose = initializeParallax(scene);
  move(2000, -100);
  move(1500, -300);
  assert.equal(frames.size, 1);
  flush();
  assert.equal(values.get('--pointer-x'), '24px');
  assert.equal(values.get('--pointer-y'), '-24px');
  reduced.matches = true;
  reduced.dispatchEvent(new Event('change'));
  move(1000, 800);
  flush();
  assert.equal(values.get('--pointer-x'), '0px');
  reduced.matches = false;
  fine.matches = false;
  fine.dispatchEvent(new Event('change'));
  move(1000, 800);
  assert.equal(frames.size, 0);
  fine.matches = true;
  fine.dispatchEvent(new Event('change'));
  move(0, 0);
  assert.equal(frames.size, 1);
  dispose();
  assert.equal(frames.size, 0);
  move(1000, 800);
  flush();
  assert.equal(values.get('--pointer-y'), '0px');
});

it('keeps graphics static when optional browser motion APIs are unavailable', () => {
  assert.doesNotThrow(() => initializeParallax({ ownerDocument: { defaultView: {} } })());
});
