// Spectertime V3 entry: starts the scene and the motion.
import { createScene } from './scene.js';
import { initMotion } from './motion.js';

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let look = root.dataset.look === 'light' ? 'light' : 'dark';

let scene = null;
try {
  scene = createScene({ reduceMotion, look });
} catch (err) {
  console.warn('3D scene unavailable, showing the page without it.', err);
}

// The light look can be opened with ?look=light in the address.

window.__v3 = { scene };

// Case study cards on phones and tablets: a swipe that follows the finger exactly, keeps its speed
// when you let go, and settles on the next card like something with weight.
const cardsSwipe = (() => {
  const row = document.querySelector('.portfolio-carousel');
  const track = document.getElementById('portfolio-track');
  const stat = { x: 0, max: 0, drags: 0, downs: 0 };
  if (!row || !track) return stat;
  const small = window.matchMedia('(max-width: 1000px)');
  let x = 0, v = 0, target = 0, raf = 0, last = 0;
  let id = null, lock = null, startX = 0, startY = 0, startOffset = 0, startIndex = 0, samples = [];

  const maxX = () => Math.max(0, track.offsetWidth - row.clientWidth);
  const stops = () => {
    const c = Array.from(track.children), m = maxX();
    return c.map((el) => Math.min(el.offsetLeft - c[0].offsetLeft, m));
  };
  const nearest = (pos, list) => list.reduce((best, s, i) => (Math.abs(s - pos) < Math.abs(list[best] - pos) ? i : best), 0);
  // past either end the row resists more and more instead of stopping dead
  const band = (over, size) => (over * size * 0.55) / (size + 0.55 * Math.abs(over));
  const shown = (pos) => {
    const m = maxX();
    if (pos < 0) return band(pos, row.clientWidth);
    if (pos > m) return m + band(pos - m, row.clientWidth);
    return pos;
  };
  const draw = () => { track.style.transform = 'translate3d(' + (-shown(x)).toFixed(2) + 'px,0,0)'; stat.x = Math.round(x); stat.max = maxX(); };

  const settle = (now) => {
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016); last = now;
    // a critically damped spring: quick, no wobble, and it starts from the speed of your finger
    const w = 15.5, steps = 2, h = dt / steps;
    for (let i = 0; i < steps; i++) { v += (-w * w * (x - target) - 2 * w * v) * h; x += v * h; }
    if (Math.abs(x - target) < 0.3 && Math.abs(v) < 6) { x = target; v = 0; raf = 0; draw(); if (scene && scene.hold) scene.hold(false); return; }
    draw();
    raf = requestAnimationFrame(settle);
  };
  const release = () => {
    const now = performance.now();
    const recent = samples.filter((s) => now - s.t < 110);
    v = recent.length > 1 ? ((recent[recent.length - 1].x - recent[0].x) / Math.max(1, recent[recent.length - 1].t - recent[0].t)) * 1000 : 0;
    const list = stops();
    // where the swipe would coast to on its own decides the card; one card per swipe at most
    const coast = shown(x) + v * 0.22;
    let idx = nearest(coast, list);
    idx = Math.max(startIndex - 1, Math.min(startIndex + 1, idx));
    target = list[Math.max(0, Math.min(list.length - 1, idx))];
    x = shown(x);
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(settle);
  };

  row.addEventListener('pointerdown', (e) => {
    if (!small.matches || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    stat.downs++;
    id = e.pointerId; lock = null; startX = e.clientX; startY = e.clientY;
    // catching the row while it is still moving picks it up exactly where it is
    cancelAnimationFrame(raf); raf = 0; v = 0;
    startOffset = x; startIndex = nearest(target, stops()); samples = [];
  });
  row.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (lock === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (lock === 'x') {
        stat.drags++;
        try { row.setPointerCapture(id); } catch (err) { /* older browsers */ }
        startX = e.clientX; row.classList.add('is-dragging');
        if (scene && scene.hold) scene.hold(true);
      }
    }
    if (lock !== 'x') return;
    x = startOffset - (e.clientX - startX);
    samples.push({ t: performance.now(), x }); if (samples.length > 12) samples.shift();
    draw();
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null; row.classList.remove('is-dragging');
    if (lock === 'x') release();
    else if (!raf && x !== target) { last = performance.now(); raf = requestAnimationFrame(settle); }
    lock = null;
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', end);
  // a sideways swipe must never start a text selection or drag a card out
  row.addEventListener('dragstart', (e) => e.preventDefault());

  const refit = () => {
    cancelAnimationFrame(raf); raf = 0; v = 0;
    if (!small.matches) { x = 0; target = 0; track.style.transform = ''; return; }
    const list = stops(); target = list[nearest(x, list)] || 0; x = target; draw();
  };
  window.addEventListener('resize', refit);
  refit();
  return stat;
})();

// Test panel (only with ?debug in the address): shows what the device is doing while you scroll.
if (new URLSearchParams(location.search).has('debug')) {
  const BUILD = 'build 11';
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;top:84px;z-index:95;padding:10px 12px;border-radius:12px;'
    + 'background:rgba(0,0,0,.86);color:#fff;font:12px/1.5 ui-monospace,Menlo,monospace;white-space:pre;'
    + 'border:1px solid rgba(255,255,255,.25);pointer-events:auto';
  const text = document.createElement('div');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.style.cssText = 'margin-top:8px;padding:8px 12px;border-radius:8px;border:1px solid #fff;background:#fff;color:#000;font:600 12px ui-monospace,Menlo,monospace';
  const label = () => { btn.textContent = scene && scene.paused ? '3D is OFF (tap to turn on)' : '3D is ON (tap to turn off)'; };
  btn.addEventListener('click', () => { if (scene) { scene.pause(!scene.paused); label(); } });
  label();
  box.append(text, btn);
  document.body.appendChild(box);

  let prev = performance.now(), frames = [], winResizes = 0, lastY = window.scrollY, scrolling = 0;
  const heroEl = document.getElementById('hero');
  let heroH = heroEl ? heroEl.offsetHeight : 0, heroChanges = 0, pageH = document.documentElement.scrollHeight, pageChanges = 0;
  const jank = { worst: 0, long: 0, n: 0 };
  window.addEventListener('resize', () => { winResizes++; });
  setInterval(() => {
    const h = heroEl ? heroEl.offsetHeight : 0, p = document.documentElement.scrollHeight;
    if (h !== heroH) { heroH = h; heroChanges++; }
    if (p !== pageH) { pageH = p; pageChanges++; }
  }, 100);
  const tick = (now) => {
    const dt = now - prev; prev = now;
    if (window.scrollY !== lastY) { lastY = window.scrollY; scrolling = now; }
    frames.push(dt); if (frames.length > 60) frames.shift();
    // Only frames while the page is moving count toward the scroll numbers
    if (now - scrolling < 150 && dt < 500) { jank.n++; if (dt > jank.worst) jank.worst = dt; if (dt > 34) jank.long++; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setInterval(() => {
    const avg = frames.reduce((a, b) => a + b, 0) / Math.max(1, frames.length);
    const i = scene ? scene.info() : null;
    text.textContent = BUILD + '\n'
      + 'speed now: ' + Math.round(1000 / avg) + ' fps\n'
      + 'while scrolling:\n'
      + '  frames: ' + jank.n + '\n'
      + '  slow frames: ' + jank.long + '\n'
      + '  worst: ' + Math.round(jank.worst) + ' ms\n'
      + 'bar moves: ' + winResizes + '\n'
      + 'first screen: ' + heroH + ' (changed ' + heroChanges + ')\n'
      + 'page: ' + pageH + ' (changed ' + pageChanges + ')\n'
      + (i ? 'canvas: ' + i.w + 'x' + i.h + ' q' + i.quality + '\n' : '')
      + 'screen: ' + window.innerWidth + 'x' + window.innerHeight + ' @' + (window.devicePixelRatio || 1)
      + '\ncards: at ' + cardsSwipe.x + ' of ' + cardsSwipe.max + '\n  touches ' + cardsSwipe.downs + ', swipes ' + cardsSwipe.drags;
  }, 500);
}
initMotion({ reduceMotion, scene });
