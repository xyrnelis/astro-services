/** Local decorative effect. Returns complete listener/frame cleanup. */
export function initializeParallax(scene) {
  const view = scene.ownerDocument.defaultView;
  if (!view?.matchMedia || !view.requestAnimationFrame) return () => {};
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = view.matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let x = 0;
  let y = 0;
  const reset = () => {
    view.cancelAnimationFrame(frame);
    frame = 0;
    scene.style.setProperty('--pointer-x', '0px');
    scene.style.setProperty('--pointer-y', '0px');
  };
  const update = () => {
    frame = 0;
    scene.style.setProperty('--pointer-x', `${x}px`);
    scene.style.setProperty('--pointer-y', `${y}px`);
  };
  const move = (event) => {
    if (reduced.matches || !fine.matches) return;
    x = Math.max(-24, Math.min(24, (event.clientX / view.innerWidth - .5) * 48));
    y = Math.max(-24, Math.min(24, (event.clientY / view.innerHeight - .5) * 48));
    if (!frame) frame = view.requestAnimationFrame(update);
  };
  view.addEventListener('pointermove', move, { passive: true });
  view.addEventListener('blur', reset);
  reduced.addEventListener('change', reset);
  fine.addEventListener('change', reset);
  return () => {
    reset();
    view.removeEventListener('pointermove', move);
    view.removeEventListener('blur', reset);
    reduced.removeEventListener('change', reset);
    fine.removeEventListener('change', reset);
  };
}
