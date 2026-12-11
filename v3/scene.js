// Spectertime V3 scene: one field of points behind the whole page.
// It takes five shapes as the story moves, and the camera travels with the scroll:
//   0 landscape  (hero)            "AI where it matters": one lit place in the terrain
//   1 plan       (consulting)      the business laid flat and read; the places worth changing light up
//   2 build      (implementation)  the points stand up into structures
//   3 flow       (how it works)    one line of work passing through three steps
//   4 horizon    (about → contact) the landscape again, calm
import * as THREE from 'three';

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x){ return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OCTAVES; i++) { s += a * snoise(p); p = p * 2.03 + vec2(11.3, 7.1); a *= 0.5; }
  return s;
}
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bell(float x){ return exp(-x * x); }
`;

const VERT = /* glsl */ `
uniform float uTime;
uniform float uStage;
uniform float uMerge;
uniform float uIntro;
uniform float uPx;
uniform float uSize;
uniform float uScale;
uniform float uDim;
uniform float uHalf;
uniform vec3 uPointer;
uniform vec3 uCap;
uniform float uGrid;
uniform vec4 uHot[4];
attribute vec2 aUv;
attribute vec4 aRnd;
varying float vAlpha;
varying float vLil;
${NOISE}

float gSz;   // how large this piece is drawn, compared with an ordinary dot

void form(int k, vec2 g, out vec3 p, out float lil, out float lum) {
  lil = 0.0; lum = 1.0; p = vec3(g.x, 0.0, g.y); gSz = 1.0;

  if (k == 0 || k == 4) {
    // Landscape: a soft terrain with one lit place
    float amp = (k == 0) ? 1.0 : 0.5;
    vec4 hot = (k == 0) ? uHot[0] : uHot[3];
    vec2 q = g + (aRnd.xy - 0.5) * 0.14;
    float n = fbm(q * 0.07 + vec2(uTime * 0.010, -uTime * 0.007));
    vec2 d = q - hot.xy;
    float dist = length(d);
    float hill = exp(-dist * dist / 46.0);
    float h = (n * 2.3 + hill * 3.8) * amp;
    p = vec3(q.x, h, q.y);
    float core = smoothstep(hot.z, hot.z * 0.3, dist);
    float ph = fract(uTime * 0.14);
    float ring = (1.0 - smoothstep(0.0, 0.45, abs(dist - ph * 8.0))) * (1.0 - ph);
    lil = clamp(core + ring * 0.85, 0.0, 1.0) * hot.w;
    lum = 0.42 + 0.58 * smoothstep(-1.0, 3.2, h / amp);

  } else if (k == 1) {
    // Plan: everything laid flat and read; the places worth changing light up
    float sweepX = (fract(uTime * 0.05) * 2.4 - 1.2) * uHalf;
    float sweep = 1.0 - smoothstep(0.0, 2.6, abs(g.x - sweepX));
    float l = 0.0;
    for (int i = 0; i < 3; i++) {
      vec4 hs = uHot[i];
      l = max(l, smoothstep(hs.z, hs.z * 0.5, length(g - hs.xy)) * hs.w);
    }
    lil = l;
    p.y = l * (0.35 + 0.25 * sin(uTime * 1.4 + g.x * 0.8 + g.y * 0.6));
    lum = 0.5 + 0.5 * sweep + l * 0.5;

  } else if (k == 2) {
    // Build: the points stand up into structures with floors
    float cell = 3.0;
    vec2 b = floor(g / cell);
    vec2 f = fract(g / cell);
    float hb = hash21(b);
    float built = step(0.52, hb);
    float centre = exp(-dot(b, b) / 26.0);
    float tall = built * (0.8 + (hb - 0.52) * 9.0) * (0.45 + centre * 1.1);
    vec2 e = 0.16 + f * 0.68;
    float r5 = fract(aRnd.x * 13.7 + aRnd.y * 5.3);
    float r6 = fract(aRnd.z * 9.1 + aRnd.w * 3.7);
    float wall = built * step(aRnd.z, 0.46);
    float y = tall;
    if (wall > 0.5) {
      if (r5 < 0.5) { e.x = (aRnd.x < 0.5) ? 0.16 : 0.84; } else { e.y = (aRnd.y < 0.5) ? 0.16 : 0.84; }
      y = tall * floor(r6 * 7.0 + 0.5) / 7.0;
    }
    p = vec3((b.x + e.x) * cell, y, (b.y + e.y) * cell);
    float ai = built * step(0.9, hash21(b + 31.7));
    lil = ai * (0.75 + 0.25 * sin(uTime * 1.2 + hb * 20.0));
    lum = (built > 0.5) ? ((wall > 0.5) ? 0.3 + 0.35 * r6 : 0.95) : 0.22;

  } else {
    // Gates: one straight line of work passing through three open rings, each a little larger
    float s = aUv.x;                 // -1..1 across the field
    float v = aUv.y * 0.5 + 0.5;     // 0..1 down the field
    float CY = 1.5;                  // height of the line
    float px = (fract(uTime * 0.07) * 2.6 - 1.3) * 13.0;   // where the light is along the line
    if (v < 0.42) {
      // the three rings
      float t3 = (s + 1.0) * 1.5;
      float ri = min(floor(t3), 2.0);
      float af = fract(t3) + fract(v / 0.42 * 3.0) * 3.0 / uGrid;   // 0..1 around the ring
      // Scrolling moves each ring onto the next: the first joins the second, then both join the third
      float mg = floor(uMerge) + smoothstep(0.0, 1.0, fract(uMerge));
      float eff = max(ri, min(mg, 2.0));            // where this ring is now, counted in ring places
      float moved = eff - ri;                       // how far it has travelled
      float xr = -3.4 + eff * 3.2;
      float lane = floor(v / 0.42 * 3.0);           // three rows of dots per ring
      // Each ring is drawn the way the rest of the page is: single clean dots, evenly spaced, never
      // piled on top of each other. Exactly one point is shown per place on the ring; the others in
      // this band stay invisible.
      float N = min(66.0 + ri * 10.0, floor((uGrid - 1.0) / 3.0));
      float cf = fract(t3) * N;
      float slot = floor(cf);
      float one = step(fract(cf), 3.0 * N / (uGrid - 1.0) - 0.0005)
                * step(fract(v / 0.42 * 3.0), 3.0 / (0.42 * (uGrid - 1.0)) - 0.0005)
                * step(t3, 2.9995);
      float ang = (slot + 0.5 * mod(lane + ri, 2.0)) / N * 6.2831853;
      // Size changes gently around the ring: stretches of larger, brighter dots and stretches of
      // smaller, quieter ones, the same pairing of size and brightness as the lit areas elsewhere.
      float K = 7.0 + ri * 2.0;
      float uu = (slot + 0.5) / N * K;
      float i0 = floor(uu);
      float ff = fract(uu); ff = ff * ff * (3.0 - 2.0 * ff);
      float nz = mix(hash21(vec2(mod(i0, K), ri * 7.0 + 1.3)), hash21(vec2(mod(i0 + 1.0, K), ri * 7.0 + 1.3)), ff);
      float tier = smoothstep(0.25, 0.75, nz);
      gSz = 0.97 + 0.6 * tier;
      float R = 1.1 + eff * 0.4 - lane * 0.085 - moved * 0.255;
      p = vec3(xr, CY + sin(ang) * R, cos(ang) * R);
      float near = exp(-(xr - px) * (xr - px) / 2.2);
      float travelling = step(0.001, moved) * sin(clamp(fract(uMerge), 0.0, 1.0) * 3.14159265) * step(uMerge, 1.999);
      lil = max(near * 0.95, travelling * 0.85);
      lum = (0.46 + 0.5 * tier + travelling * 0.15) * one;
      #if SMALL == 1
        lum *= 1.7;   // the phone dims this whole shape below; the rings keep most of their strength
      #endif
    } else if (v < 0.54) {
      // dust travelling along the line: small loose dots close around it, moving the way the work flows
      float u = fract(aRnd.x + uTime * 0.02 * (0.4 + aRnd.w));
      float x = mix(-14.0, 14.0, u);
      float rr = 0.05 + 0.5 * aRnd.y * aRnd.y;
      float a4 = aRnd.z * 6.2831853 + uTime * 0.08 * (aRnd.w - 0.5);
      p = vec3(x, CY + sin(a4) * rr, cos(a4) * rr);
      float near = exp(-(x - px) * (x - px) / 1.6);
      lil = near * 0.95;
      lum = (0.08 + 0.24 * aRnd.w) * (1.0 - 0.3 * near) * smoothstep(14.0, 10.5, abs(x));
    } else if (v < 0.62) {
      // the line itself: a few fine strands, with dashes that travel along it
      float x = floor(s * 14.0 / 0.17 + 0.5) * 0.17;   // a single row of dots
      p = vec3(x, CY, 0.0);
      float dash = smoothstep(0.35, 0.5, fract(x * 0.55 - uTime * 0.5));
      float near = exp(-(x - px) * (x - px) / 1.2);
      lil = near * 0.95;
      lum = (0.05 + 0.1 * dash) * smoothstep(14.0, 10.5, abs(x));
      #if SMALL == 0
        lum = mix(lum, 0.03, near);                           // same reason as the rings
      #endif
    } else if (v < 0.75) {
      // dust between the rings: loose dots filling the space from the first ring to the last,
      // so the three read as one thing. It drifts forward, and gathers as the rings join.
      float mg2 = floor(uMerge) + smoothstep(0.0, 1.0, fract(uMerge));
      float xa = -3.4 + min(mg2, 2.0) * 3.2;         // the trailing ring
      float xb = 3.0;                                 // the last ring
      float u = fract(aRnd.x + uTime * 0.012 * (0.4 + aRnd.w));
      float x = mix(xa, xb, u);
      float Renv = 1.1 + (x + 3.4) / 3.2 * 0.4;       // the rings' size at this point along the line
      float rr = Renv * sqrt(aRnd.y) * 1.04;
      float a3 = aRnd.z * 6.2831853 + uTime * 0.05 * (aRnd.w - 0.5);
      p = vec3(x, CY + sin(a3) * rr, cos(a3) * rr);
      float near = exp(-(x - px) * (x - px) / 2.0);
      lil = near * 0.9;
      lum = (0.1 + 0.22 * aRnd.w) * (1.0 - 0.3 * near) * smoothstep(0.0, 0.25, xb - xa);
    } else {
      // a quiet floor underneath, so the rings have something to stand over
      float z = ((v - 0.75) / 0.25 * 2.0 - 1.0) * 12.0;
      p = vec3(g.x, -1.2, z);
      lum = 0.13 * smoothstep(24.0, 6.0, length(vec2(g.x, z)));
    }
    #if SMALL == 1
      // On a phone this shape sits behind the heading text, so it stays quiet there
      lum *= 0.5;
    #endif
  }
}

void main() {
  vec2 g = aUv * uHalf;
  float st = clamp(uStage, 0.0, 3.9999);
  int k0 = int(floor(st));
  float fr = fract(st);

  vec3 p; float lil; float lum;
  form(k0, g, p, lil, lum);
  float sz = gSz;
  if (fr > 0.0005) {
    vec3 pB; float lB; float mB;
    form(k0 + 1, g, pB, lB, mB);
    float e = smoothstep(0.0, 1.0, clamp(fr * 1.5 - aRnd.w * 0.5, 0.0, 1.0));
    p = mix(p, pB, e); lil = mix(lil, lB, e); lum = mix(lum, mB, e); sz = mix(sz, gSz, e);
    float arc = sin(e * 3.14159265);
    p.y += arc * (aRnd.z - 0.35) * 2.6;
    p.xz += arc * (aRnd.xy - 0.5) * 1.6;
  }

  // Intro: the points fall into place
  float it = 1.0 - uIntro;
  p += (aRnd.xyz - vec3(0.5, 0.2, 0.5)) * vec3(34.0, 22.0, 34.0) * it * it;

  // The pointer lifts the field slightly where it passes
  float pd = length(p.xz - uPointer.xy);
  float pw = exp(-pd * pd / 4.5) * uPointer.z;
  p.y += pw * 0.7; lum += pw * 0.7;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.1);
  float size = uSize * sz * (1.0 + lil * 0.9) * uScale / dist;
  float fade = exp(-max(dist - 14.0, 0.0) * 0.055) * smoothstep(uCap.y, uCap.z, dist);
  float a = lum * fade * uDim * smoothstep(0.0, 0.5, uIntro);
  a *= clamp(size / 1.15, 0.25, 1.0);
  gl_PointSize = min(max(size, 1.15), uCap.x) * uPx;
  vAlpha = a;
  vLil = lil;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uLilac;
uniform float uOpacity;
varying float vAlpha;
varying float vLil;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.28, d);
  if (a < 0.01) discard;
  vec3 col = mix(uInk, uLilac, clamp(vLil, 0.0, 1.0));
  gl_FragColor = vec4(col, clamp(a * vAlpha * uOpacity * (1.0 + vLil * 0.9), 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

const LOOKS = {
  dark:  { bg: 0x060607, ink: 0xffffff, lilac: 0xb399ff, opacity: 0.8,  additive: true },
  light: { bg: 0xf5f5f7, ink: 0x1d1d1f, lilac: 0x7c55f1, opacity: 0.62, additive: false },
};

// Camera per shape: where it stands, what it looks at, and how far the picture is shifted
// sideways (so the subject sits beside the text, not under it).
const KEYS = [
  { pos: [1.5, 6.5, 17.0],   tgt: [6.5, 1.5, -2.0], shift: 0.20,  lift: 0.0 },
  { pos: [0.0, 17.0, 5.0],   tgt: [0.0, 0.0, 0.0],  shift: -0.22, lift: -0.14 },
  { pos: [-15.0, 10.0, 17.0], tgt: [0.0, 2.2, 0.0],  shift: -0.22, lift: -0.2 },
  { pos: [-11.0, 5.0, 14.0], tgt: [-0.5, 1.3, 0.0], shift: -0.24, lift: -0.25 },
  { pos: [0.0, 2.6, 16.0],   tgt: [0.0, 1.1, 0.0],  shift: -0.22, lift: -0.12 },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// still: for a page with one shape (Insights). { stage, rest } holds that shape and only lets the
// field step back to `rest` brightness once the reading starts. The home page does not pass it.
export function createScene({ reduceMotion = false, look = 'dark', still = null } = {}) {
  const canvas = document.createElement('canvas');
  canvas.id = 'v3-scene';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const G = small ? 180 : 300;
  const count = G * G;
  const aUv = new Float32Array(count * 2);
  const aRnd = new Float32Array(count * 4);
  for (let i = 0; i < G; i++) {
    for (let j = 0; j < G; j++) {
      const n = i * G + j;
      aUv[n * 2] = (j / (G - 1)) * 2 - 1;
      aUv[n * 2 + 1] = (i / (G - 1)) * 2 - 1;
      aRnd[n * 4] = Math.random(); aRnd[n * 4 + 1] = Math.random();
      aRnd[n * 4 + 2] = Math.random(); aRnd[n * 4 + 3] = Math.random();
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aUv', new THREE.BufferAttribute(aUv, 2));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 4));

  const uniforms = {
    uTime: { value: 0 }, uStage: { value: 0 }, uMerge: { value: 0 }, uIntro: { value: reduceMotion ? 1 : 0 },
    uPx: { value: 1 }, uSize: { value: small ? 0.046 : 0.036 }, uScale: { value: 1000 },
    uDim: { value: 1 }, uHalf: { value: 26 },
    uPointer: { value: new THREE.Vector3(0, 0, 0) },
    uGrid: { value: G },
    uCap: { value: small ? new THREE.Vector3(7.0, 3.0, 8.0) : new THREE.Vector3(64, 0.6, 3.0) },
    uHot: { value: [
      new THREE.Vector4(6.5, -2.0, 1.7, 1),   // hero: the place where AI matters
      new THREE.Vector4(-4.5, 3.5, 1.3, 1),   // plan: two more places worth changing
      new THREE.Vector4(1.0, -7.5, 1.1, 1),
      new THREE.Vector4(-3.0, -1.0, 1.4, 1),  // horizon: the invitation at the end
    ] },
    uInk: { value: new THREE.Color() }, uLilac: { value: new THREE.Color() }, uOpacity: { value: 0.8 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: { OCTAVES: small ? 3 : 4, SMALL: small ? 1 : 0 },
    transparent: true, depthTest: false, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  const st = {
    time: 0, stage: still ? still.stage : 0, stageTarget: still ? still.stage : 0, dim: 1, dimTarget: 1, merge: 0, mergeTarget: 0, intro: reduceMotion ? 1 : 0,
    px: 0, py: 0, tpx: 0, tpy: 0, pointerSeen: 0, look,
    w: 1, h: 1, aspect: 1,
  };
  let anchors = [0, 1e9, 2e9, 3e9, 4e9];
  let aboutTop = 1e9, contactTop = 2e9, howTop = 1e9;

  function setLook(name) {
    const L = LOOKS[name] || LOOKS.dark;
    st.look = name;
    renderer.setClearColor(L.bg, 1);
    uniforms.uInk.value.set(L.ink);
    uniforms.uLilac.value.set(L.lilac);
    uniforms.uOpacity.value = L.opacity;
    mat.blending = L.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    mat.needsUpdate = true;
  }

  function measure() {
    const top = (id) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + window.scrollY : 1e9;
    };
    const vh = window.innerHeight;
    howTop = top('how');
    // On a phone the cards cover the scene, so the rings have to be ready earlier: while the gap
    // above "How it works" is still coming into view.
    anchors = [0, top('consulting') - vh * 0.3, top('services') - vh * 0.3, howTop - vh * (small ? 0.8 : 0.3), top('about') - vh * 0.3];
    aboutTop = top('about');
    contactTop = top('contact');
  }

  // On phones the browser bar slides in and out while you scroll, which changes the window height
  // many times a second. The canvas is sized once to the tallest view and left alone.
  function tallHeight() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const h = probe.offsetHeight;
    probe.remove();
    // Some phones report the tall height wrongly, so leave room for a hidden browser bar as well
    return Math.max(h || 0, window.innerHeight, Math.min(window.screen.height || 0, window.innerHeight + 90));
  }
  let quality = 1, sized = false, measureTimer = 0;
  const stats = { resizes: 0, rebuilds: 0 };
  function resize() {
    stats.resizes++;
    if (small && sized && window.innerWidth === st.w) {
      // Browser bar moved: do nothing now, just re-read section positions once things settle
      clearTimeout(measureTimer);
      measureTimer = setTimeout(measure, 400);
      return;
    }
    sized = true; stats.rebuilds++;
    st.w = window.innerWidth; st.h = small ? tallHeight() : window.innerHeight; st.aspect = st.w / st.h;
    if (small) document.documentElement.style.setProperty('--v3-canvas-h', st.h + 'px');
    // Phones draw at the screen's full sharpness (up to 3x). If a device cannot keep up, the check
    // during the opening animation lowers it once.
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 3 : 2) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(st.w, st.h, false);
    camera.aspect = st.aspect;
    uniforms.uPx.value = dpr;
    uniforms.uScale.value = st.h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    measure();
  }

  function targetsFor(y) {
    const vh = window.innerHeight;
    if (still) {
      const out = smooth(clamp01((y - vh * 0.08) / (vh * 0.6)));
      return { stage: still.stage, dim: 1 - (1 - (still.rest == null ? 0.5 : still.rest)) * out, merge: 0 };
    }
    let s = 0;
    for (let k = 1; k < anchors.length; k++) {
      // The last change (steps into the closing landscape) is quicker, so the steps stay while you read them
      const len = Math.max(1, Math.min(vh * (k === anchors.length - 1 ? 0.45 : 0.9), anchors[k] - anchors[k - 1]));
      s += clamp01((y - (anchors[k] - len)) / len);
    }
    // About and the case studies are for reading: the field steps back, then returns for the ending
    const out = smooth(clamp01((y - (aboutTop - vh * 0.7)) / (vh * 0.5)));
    const back = smooth(clamp01((y - (contactTop - vh * 0.75)) / (vh * 0.5)));
    // Through "How it works" the three rings merge one into the next (0 = three rings, 2 = one)
    const n = anchors.length;
    const from = anchors[n - 2], to = anchors[n - 1] - vh * 0.45;
    const span = Math.max(1, to - from);
    // Desktop: the rings stay apart for the first half of the section, then join before the next one.
    // Phone: they join while the heading passes, which is the only stretch where they can be seen.
    const merge = small
      ? 2 * clamp01((y - (howTop - vh * 0.45)) / (vh * 0.55))
      : 2 * clamp01((y - from - span * 0.52) / (span * 0.46));
    return { stage: s, dim: 1 - 0.7 * out + 0.6 * back, merge };
  }

  const vPos = new THREE.Vector3(), vTgt = new THREE.Vector3(), vOff = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8), hit = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  function place() {
    const s = Math.min(st.stage, 3.9999);
    const k0 = Math.floor(s), e = smooth(s - k0);
    const A = KEYS[k0], B = KEYS[k0 + 1] || A;
    vPos.set(lerp(A.pos[0], B.pos[0], e), lerp(A.pos[1], B.pos[1], e), lerp(A.pos[2], B.pos[2], e));
    vTgt.set(lerp(A.tgt[0], B.tgt[0], e), lerp(A.tgt[1], B.tgt[1], e), lerp(A.tgt[2], B.tgt[2], e));
    const narrow = st.aspect < 0.8, mid = st.aspect < 1.25;
    vOff.copy(vPos).sub(vTgt).multiplyScalar(narrow ? 1.28 : mid ? 1.18 : 1);
    vOff.applyAxisAngle(Y, Math.sin(st.time * 0.05) * 0.07 + st.px * 0.06);
    vOff.y += st.py * 0.6;
    camera.position.copy(vTgt).add(vOff);
    camera.lookAt(vTgt);
    const shift = narrow ? 0 : lerp(A.shift, B.shift, e) * (mid ? 0.6 : 1);
    const lift = narrow ? 0.2 * (1 - clamp01(s)) : lerp(A.lift, B.lift, e);
    camera.setViewOffset(st.w, st.h, -shift * st.w, lift * st.h, st.w, st.h);
    camera.updateMatrixWorld();
  }

  function draw() {
    uniforms.uTime.value = st.time;
    uniforms.uStage.value = st.stage;
    uniforms.uDim.value = st.dim;
    uniforms.uMerge.value = st.merge || 0;
    uniforms.uIntro.value = 1 - Math.pow(1 - st.intro, 3);
    place();
    if (st.pointerSeen > 0.01) {
      ndc.set(st.tpx, -st.tpy);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) uniforms.uPointer.value.set(hit.x, hit.z, st.pointerSeen);
    } else {
      uniforms.uPointer.value.z = 0;
    }
    renderer.render(scene, camera);
  }

  let last = performance.now(), slowSum = 0, slowN = 0, warm = 0, tuned = false;
  function frame(now) {
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, raw);
    last = now;
    // If the device cannot keep up, draw fewer pixels. Decided once, during the opening
    // animation (where the switch cannot be seen), and never again while someone is scrolling.
    if (!tuned && raw < 0.12) {
      warm++;
      if (warm > 12) { slowSum += raw; slowN++; }
      if (slowN >= 36) {
        tuned = true;
        const avg = slowSum / slowN;
        if (avg > 0.024) { quality = avg > 0.04 ? 0.6 : 0.75; sized = false; resize(); }
      }
    }
    const t = targetsFor(window.scrollY);
    st.stageTarget = t.stage; st.dimTarget = t.dim; st.mergeTarget = t.merge;
    const k = 1 - Math.exp(-dt * 5.5);
    st.stage += (st.stageTarget - st.stage) * k;
    st.dim += (st.dimTarget - st.dim) * k;
    st.merge += (st.mergeTarget - st.merge) * k;
    st.px += (st.tpx - st.px) * (1 - Math.exp(-dt * 3));
    st.py += (st.tpy - st.py) * (1 - Math.exp(-dt * 3));
    st.pointerSeen *= Math.exp(-dt * 0.5);
    st.time += dt;
    if (st.intro < 1) st.intro = Math.min(1, st.intro + dt / 2.6);
    draw();
  }

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    window.addEventListener('pointermove', (ev) => {
      st.tpx = (ev.clientX / st.w) * 2 - 1;
      st.tpy = (ev.clientY / st.h) * 2 - 1;
      st.pointerSeen = 1;
    }, { passive: true });
  }
  window.addEventListener('resize', resize);
  window.addEventListener('load', measure);

  setLook(look);
  resize();

  if (reduceMotion) {
    // No travelling camera and no moving field: one still frame, redrawn only when needed
    st.dim = 0.6; st.time = 3;
    draw();
    window.addEventListener('resize', draw);
  } else {
    renderer.setAnimationLoop(frame);
  }

  let paused = false;
  return {
    state: st,
    stats,
    info: () => ({ quality, w: canvas.width, h: canvas.height, points: count }),
    // Test switch: turn the 3D scene off and on (used to find out what is slowing a device down)
    pause(off) {
      paused = !!off;
      canvas.style.visibility = paused ? 'hidden' : 'visible';
      if (!reduceMotion) renderer.setAnimationLoop(paused ? null : frame);
      last = performance.now();
    },
    get paused() { return paused; },
    // Stop redrawing for a moment but keep the last picture on screen (used while cards are swiped,
    // so the phone can give all its drawing power to the swipe).
    hold(on) {
      if (paused || reduceMotion) return;
      renderer.setAnimationLoop(on ? null : frame);
    },
    setLook(name) { setLook(name); if (reduceMotion) draw(); },
    measure,
    // Jump straight to where the scroll says the scene should be (used when checking the page)
    settle(extraTime = 0) {
      const t = targetsFor(window.scrollY);
      st.stage = t.stage; st.dim = reduceMotion ? 0.6 : t.dim; st.merge = t.merge; st.time += extraTime; st.intro = 1;
      draw();
    },
  };
}
