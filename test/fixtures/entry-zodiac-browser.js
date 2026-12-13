import { readFile } from 'node:fs/promises';

export const zodiacSprite = await readFile(new URL('../../static/astro-icons/astro-icons.svg', import.meta.url), 'utf8');

/** Controlled browser boundaries shared by renderer and application tests. */
export function installEntryZodiacBrowser(view, { fine = true, reduced = false, autoImages = true, fetchSprite = async () => ({ ok: true, text: async () => zodiacSprite }) } = {}) {
  const restore = [];
  function replace(object, key, value) {
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    Object.defineProperty(object, key, { configurable: true, writable: true, value });
    restore.push(() => {
      if (descriptor) Object.defineProperty(object, key, descriptor);
      else delete object[key];
    });
  }
  function preference(query, matches) {
    const media = new view.EventTarget();
    Object.assign(media, { media: query, matches, onchange: null, listeners: new Set() });
    const add = media.addEventListener.bind(media), remove = media.removeEventListener.bind(media);
    media.addEventListener = (name, callback, options) => { if (name === 'change') media.listeners.add(callback); add(name, callback, options); };
    media.removeEventListener = (name, callback, options) => { media.listeners.delete(callback); remove(name, callback, options); };
    media.setMatches = value => { media.matches = value; media.dispatchEvent(new view.Event('change')); };
    return media;
  }
  const media = preference('(hover: hover) and (pointer: fine)', fine);
  const motion = preference('(prefers-reduced-motion: reduce)', reduced);
  replace(view, 'matchMedia', query => {
    if (query === motion.media) return motion;
    if (query === media.media) return media;
    throw new Error(`Unexpected media query: ${query}`);
  });
  const frames = new Map(), blobs = new Map(), calls = [], requests = [], images = [], listeners = new Set(), documentListeners = new Set();
  let frameId = 0, urlId = 0;
  replace(view, 'requestAnimationFrame', callback => { frames.set(++frameId, callback); return frameId; });
  replace(view, 'cancelAnimationFrame', id => frames.delete(id));
  replace(view, 'fetch', (url, options) => { requests.push({ url, options }); return fetchSprite(url, options); });
  replace(view, 'Path2D', class { constructor(path) { this.path = path; } });
  replace(view, 'Blob', Blob);
  replace(view.URL, 'createObjectURL', blob => { const url = `blob:glyph-${++urlId}`; blobs.set(url, blob); return url; });
  const revoked = [];
  replace(view.URL, 'revokeObjectURL', url => { revoked.push(url); });
  replace(view, 'Image', class {
    constructor() { images.push(this); }
    set src(value) { this.value = value; if (autoImages && value) queueMicrotask(() => this.onload?.()); }
    get src() { return this.value; }
  });
  for (const [target, tracked, names] of [[view, listeners, ['resize', 'pointermove', 'blur']], [view.document.documentElement, documentListeners, ['pointerleave']]]) {
    const add = target.addEventListener.bind(target), remove = target.removeEventListener.bind(target);
    replace(target, 'addEventListener', (name, callback, options) => { if (names.includes(name)) tracked.add(callback); add(name, callback, options); });
    replace(target, 'removeEventListener', (name, callback, options) => { tracked.delete(callback); remove(name, callback, options); });
  }
  replace(view.HTMLCanvasElement.prototype, 'getContext', function () {
    const canvas = this;
    return new Proxy({ globalAlpha: 1 }, {
      get(target, property) {
        if (property in target) return target[property];
        return (...args) => calls.push({ canvas, method: property, args, alpha: target.globalAlpha, color: target.fillStyle, stroke: target.strokeStyle });
      },
    });
  });
  return {
    media, motion, frames, calls, requests, blobs, revoked, images, listeners, documentListeners,
    tick(time) { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(time)); },
    pointer(x, y, type = 'mouse') {
      const event = new view.MouseEvent('pointermove', { clientX: x, clientY: y });
      Object.defineProperty(event, 'pointerType', { value: type });
      view.dispatchEvent(event);
    },
    setFetch(callback) { fetchSprite = callback; },
    setAutoImages(value) { autoImages = value; },
    restore() { restore.reverse().forEach(callback => callback()); },
  };
}
