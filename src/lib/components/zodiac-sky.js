const svgNS = 'http://www.w3.org/2000/svg';

const signIds = [
  'aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces',
].map(name => 'sign-' + name);

/** Render zodiac symbols from the supplied SVG sprite. */
export function mountZodiacSky(host, spriteUrl = '') {
  const view = host.ownerDocument.defaultView;
  if (!view) return () => {};
  const doc = host.ownerDocument;
  const preference = view.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const sky = doc.createElement('div');
  sky.className = 'zodiac-sky';
  sky.setAttribute('aria-hidden', 'true');
  sky.dataset.motion = String(preference.matches && !doc.hidden);
  host.append(sky);
  let seed = 39149, frame = 0, lastTime = 0;
  let x = 0, y = 0, vx = 0, vy = 0, targetX = 0, targetY = 0;
  const planes = [];
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let disposed = false;
  const spriteSlots = [];
  const glowIndexes = [new Set([2, 14, 28, 41]), new Set([4, 17, 26]), new Set([1, 6]), new Set()];
  const levels = [
    { depth: .19, dots: 120, signs: 8, size: [7, 9], scale: 1.008 },
    { depth: .37, dots: 56, signs: 8, size: [9, 12], scale: 1.013 },
    { depth: .62, dots: 14, signs: 12, size: [13, 17], scale: 1.018 },
    { depth: .87, dots: 0, signs: 12, size: [18, 24], scale: 1.025 },
  ];
  for (const [layer, level] of levels.entries()) {
    const plane = doc.createElement('div');
    plane.className = 'zodiac-sky__plane';
    const drift = doc.createElement('div');
    drift.className = 'zodiac-sky__drift';
    plane.append(drift);
    planes.push({ element: plane, depth: level.depth });
    plane.style.setProperty('--z-scale', level.scale);
    plane.style.setProperty('--z-duration', [42, 37, 31, 26][layer] + 's');
    plane.style.setProperty('--z-phase', [-15, -3, -11, -7][layer] + 's');
    for (let n = 0; n < level.dots; n++) {
      const star = doc.createElement('i');
      star.className = 'zodiac-sky__star';
      const glow = glowIndexes[layer].has(n);
      const size = .75 + layer * .42 + rnd() * (layer === 0 ? 1 : 1.4);
      if (glow) star.classList.add('zodiac-sky__star--glow');
      star.style.left = (rnd() * 100) + '%';
      star.style.top = (rnd() * 100) + '%';
      star.style.width = (glow ? Math.max(size, 1.8) : size).toFixed(1) + 'px';
      const brightness = rnd();
      star.style.setProperty('--z-brightness', (glow ? .60 + brightness * .25 : .21 + brightness * .49).toFixed(2));
      if (glow || (layer < 2 && n % 12 === 0)) {
        star.classList.add('zodiac-sky__star--twinkle');
        star.style.setProperty('--z-twinkle-time', (4.8 + (n * 17 + layer * 31) % 40 / 10) + 's');
        star.style.setProperty('--z-twinkle-delay', -((n * 13 + layer * 19) % 52 / 10) + 's');
        star.style.setProperty('--z-twinkle-scale', glow ? '1.46' : '1.34');
      }
      drift.append(star);
    }
    for (let n = 0; n < level.signs; n++) {
      const icon = doc.createElementNS(svgNS, 'svg');
      const glyph = (n + layer * 5) % signIds.length;
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('focusable', 'false');
      icon.setAttribute('class', 'zodiac-sky__glyph');
      const size = level.size[0] + rnd() * (level.size[1] - level.size[0]);
      const col = n % 4, row = Math.floor(n / 4);
      const px = (col + .14 + rnd() * .72) * 25;
      const py = (row + .16 + rnd() * .68) * (100 / Math.ceil(level.signs / 4));
      const shade = Math.round([165, 181, 202, 220][layer] + rnd() * 35);
      icon.style.left = px + '%';
      icon.style.top = py + '%';
      icon.style.width = Math.round(size) + 'px';
      icon.style.color = 'rgb(' + shade + ' ' + shade + ' ' + shade + ')';
      icon.style.opacity = ([.40, .46, .52, .60][layer] + rnd() * .18).toFixed(2);
      icon.style.setProperty('--z-tilt', (rnd() * 22 - 11).toFixed(1) + 'deg');
      spriteSlots.push({ icon, glyph });
      drift.append(icon);
    }
    sky.append(plane);
  }
  if (spriteUrl) {
    // The app already owns this SVG. Never ship a second copy in the component.
    view.fetch(spriteUrl).then(response => response.ok ? response.text() : null).then(source => {
      if (!source || disposed) return;
      const sprite = new view.DOMParser().parseFromString(source, 'image/svg+xml');
      for (const { icon, glyph } of spriteSlots) {
        const id = signIds[glyph], symbol = sprite.getElementById(id);
        if (!symbol) continue;
        const use = doc.createElementNS(svgNS, 'use');
        use.setAttribute('href', spriteUrl + '#' + id);
        icon.setAttribute('viewBox', symbol.getAttribute('viewBox') || '0 0 24 24');
        icon.classList.add('zodiac-sky__glyph--sprite');
        icon.replaceChildren(use);
      }
    }).catch(() => {});
  }
  function paint() {
    for (const { element, depth } of planes) {
      element.style.transform = 'translate3d(' + (x * depth).toFixed(2) + 'px,' + (y * depth).toFixed(2) + 'px,0)';
    }
  }
  // Critically damped following: smooth acceleration, no overshoot, no idle JS loop.
  function step(now) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 1 / 60;
    lastTime = now;
    const k = 8.5, decay = Math.exp(-k * dt);
    const ex = x - targetX, ey = y - targetY;
    const ax = vx + k * ex, ay = vy + k * ey;
    x = targetX + (ex + ax * dt) * decay;
    y = targetY + (ey + ay * dt) * decay;
    vx = (vx - k * ax * dt) * decay;
    vy = (vy - k * ay * dt) * decay;
    if (Math.hypot(x - targetX, y - targetY) < .07 && Math.hypot(vx, vy) < .45) {
      x = targetX; y = targetY; vx = vy = lastTime = frame = 0;
      paint();
    } else {
      paint();
      frame = view.requestAnimationFrame(step);
    }
  }
  function follow(nextX, nextY) {
    if (targetX === nextX && targetY === nextY) return;
    targetX = nextX; targetY = nextY;
    if (!frame) frame = view.requestAnimationFrame(step);
  }
  function reset() {
    if (frame) view.cancelAnimationFrame(frame);
    x = y = vx = vy = targetX = targetY = lastTime = frame = 0;
    for (const { element } of planes) element.style.removeProperty('transform');
  }
  function move(ev) {
    if (doc.hidden || !preference.matches || ev.pointerType === 'touch') return;
    follow(
      (Math.min(1, Math.max(0, ev.clientX / view.innerWidth)) - .5) * 70,
      (Math.min(1, Math.max(0, ev.clientY / view.innerHeight)) - .5) * 56
    );
  }
  function recenter() {
    if (preference.matches && !doc.hidden) follow(0, 0);
    else reset();
  }
  function sync() {
    sky.dataset.motion = String(preference.matches && !doc.hidden);
    if (!preference.matches || doc.hidden) reset();
  }
  view.addEventListener('pointermove', move, { passive: true });
  doc.documentElement.addEventListener('pointerleave', recenter);
  view.addEventListener('blur', recenter);
  preference.addEventListener('change', sync);
  doc.addEventListener('visibilitychange', sync);
  return () => {
    disposed = true;
    reset();
    view.removeEventListener('pointermove', move);
    doc.documentElement.removeEventListener('pointerleave', recenter);
    view.removeEventListener('blur', recenter);
    preference.removeEventListener('change', sync);
    doc.removeEventListener('visibilitychange', sync);
    sky.remove();
  };
}
