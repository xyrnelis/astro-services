import { createEntryZodiacReference } from './entry-zodiac-reference.js';

export type EntryZodiacPalette = { glyph: string; link: string; star: string; brightStar: string };
export type EntryZodiacCounts = { glyphs: number; stars: number };
export type EntryZodiacController = {
  ready: Promise<boolean>; readonly counts: EntryZodiacCounts;
  setPalette(palette: EntryZodiacPalette): void; dispose(): void;
};

export function readEntryZodiacPalette(element: Element): EntryZodiacPalette {
  const colors = element.ownerDocument.defaultView!.getComputedStyle(element);
  return {
    glyph: colors.getPropertyValue('--accent-primary').trim(),
    link: colors.getPropertyValue('--accent-secondary').trim(),
    star: colors.getPropertyValue('--sky-star').trim(),
    brightStar: colors.getPropertyValue('--sky-star-bright').trim(),
  };
}

/** Lifecycle adapter around the supplied v7 particles renderer. */
export function mountEntryZodiacCanvas(canvas: HTMLCanvasElement, _options: { palette?: EntryZodiacPalette } = {}): EntryZodiacController {
  const view = canvas.ownerDocument.defaultView!;
  let engine: ReturnType<typeof createEntryZodiacReference> | undefined;
  let disposed = false, frame = 0, last = 0;
  const cleanup: Array<() => void> = [];
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    cleanup.splice(0).forEach(remove => remove());
    engine?.dispose();
  }
  function step(now: number) {
    frame = 0;
    if (disposed || canvas.ownerDocument.hidden) return;
    const dt = last ? Math.min((now - last) / 16.667, 2) : 0;
    if (!last || now - last >= 12) { engine!.draw(dt); last = now; }
    frame = view.requestAnimationFrame(step);
  }
  const ready = (async () => {
    await Promise.resolve();
    if (disposed) return false;
    try {
      engine = createEntryZodiacReference(canvas);
      const pointer = view.matchMedia('(hover: hover) and (pointer: fine)');
      const leave = () => engine!.leave();
      const move = (event: PointerEvent) => {
        if (pointer.matches && event.pointerType !== 'touch') engine!.pointer(event.clientX, event.clientY);
        else leave();
      };
      const resize = () => engine!.resize();
      const visibility = () => {
        if (frame) view.cancelAnimationFrame(frame);
        frame = 0; last = 0;
        if (!canvas.ownerDocument.hidden) frame = view.requestAnimationFrame(step);
      };
      view.addEventListener('resize', resize);
      view.addEventListener('pointermove', move, { passive: true });
      view.addEventListener('blur', leave);
      canvas.ownerDocument.documentElement.addEventListener('pointerleave', leave);
      canvas.ownerDocument.addEventListener('visibilitychange', visibility);
      pointer.addEventListener('change', leave);
      cleanup.push(() => {
        view.removeEventListener('resize', resize);
        view.removeEventListener('pointermove', move);
        view.removeEventListener('blur', leave);
        canvas.ownerDocument.documentElement.removeEventListener('pointerleave', leave);
        canvas.ownerDocument.removeEventListener('visibilitychange', visibility);
        pointer.removeEventListener('change', leave);
      });
      if (!canvas.ownerDocument.hidden) frame = view.requestAnimationFrame(step);
      return true;
    } catch { dispose(); return false; }
  })();
  return {ready, get counts() {return engine?.counts ?? {glyphs:0,stars:0};},
    // Reference colors are intrinsic to the supplied visual, across app themes.
    setPalette(_palette) {}, dispose};
}
