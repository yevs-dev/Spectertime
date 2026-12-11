// Spectertime V3: the same field of points as the home page, held in one calm shape behind Insights.
import { createScene } from './scene.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = Number(new URLSearchParams(location.search).get('shape'));
let scene = null;
try {
  scene = createScene({ reduceMotion, look: 'dark', still: { stage: Number.isFinite(stage) && location.search.includes('shape') ? stage : 1, rest: 0.55 } });
} catch (err) {
  console.warn('3D scene unavailable, showing the page without it.', err);
}
window.__v3 = { scene };

// Tell the page the field is on screen (or will not be), so the heading can start
const ready = () => { window.__v3iScene = true; window.dispatchEvent(new Event('v3i-scene')); };
if (scene) requestAnimationFrame(() => requestAnimationFrame(ready)); else ready();
