// Spectertime V3 motion: the page content arriving over the scene.
// Text is never changed; words are only wrapped so they can rise one by one.

function splitWords(el) {
  if (!el || el.dataset.v3Split) return el ? [...el.querySelectorAll('.v3-wi')] : [];
  el.dataset.v3Split = '1';
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const node of texts) {
    if (!node.nodeValue.trim()) continue;
    const frag = document.createDocumentFragment();
    for (const part of node.nodeValue.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
      const outer = document.createElement('span'); outer.className = 'v3-w';
      const inner = document.createElement('span'); inner.className = 'v3-wi';
      inner.textContent = part; outer.appendChild(inner); frag.appendChild(outer);
    }
    node.parentNode.replaceChild(frag, node);
  }
  return [...el.querySelectorAll('.v3-wi')];
}

function navSpy() {
  const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const map = links.map((a) => [a, document.querySelector(a.getAttribute('href'))]).filter((p) => p[1]);
  if (!map.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      for (const [a, sec] of map) a.classList.toggle('active', sec === en.target);
    }
  }, { rootMargin: '-40% 0px -55% 0px' });
  map.forEach((p) => io.observe(p[1]));
  const hero = document.getElementById('hero');
  if (hero) new IntersectionObserver((es) => { if (es[0].isIntersecting) links.forEach((a) => a.classList.remove('active')); }, { rootMargin: '-40% 0px -55% 0px' }).observe(hero);
}

export function initMotion({ reduceMotion = false, scene = null } = {}) {
  const root = document.documentElement;
  const { gsap, ScrollTrigger } = window;
  const finish = () => { root.classList.remove('v3-anim'); root.classList.add('v3-ready'); window.__v3ready = true; };
  navSpy();
  if (!gsap || !ScrollTrigger || reduceMotion) { finish(); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const EASE = 'power3.out';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // ---- Hero: arrives once, then lets go as you scroll
  const heroWords = splitWords($('.hero-title'));
  gsap.set(heroWords, { yPercent: 115 });
  gsap.set(['.hero-avatar', '.hero-label', '.hero-sub', '.hero-actions'], { opacity: 0, y: 18 });
  gsap.timeline({ delay: 0.25, defaults: { ease: EASE } })
    .to(['.hero-avatar', '.hero-label'], { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 })
    .to(heroWords, { yPercent: 0, duration: 0.95, stagger: 0.055 }, 0.15)
    .to('.hero-sub', { opacity: 1, y: 0, duration: 0.7 }, 0.75)
    .to('.hero-actions', { opacity: 1, y: 0, duration: 0.7 }, 0.9)
    .set(heroWords, { clearProps: 'transform' });
  // On touch screens the page itself moves the hero; adding our own movement on top fights the
  // finger and stutters, so there it only fades.
  const touch = window.matchMedia('(hover: none), (max-width: 1000px)').matches;
  gsap.to('#hero .container', {
    ...(touch ? {} : { y: -70 }), opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 35%', scrub: true },
  });
  gsap.to('#hero .hero-mask', {
    opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 35%', scrub: true },
  });

  // ---- Chapter headings: the title rises word by word, then its lines follow
  for (const title of $$('.section-title, .contact-title, .about-title')) {
    const words = splitWords(title);
    gsap.set(words, { yPercent: 115 });
    gsap.to(words, {
      yPercent: 0, duration: 0.9, ease: EASE, stagger: 0.045,
      scrollTrigger: { trigger: title, start: 'top 86%', once: true },
    });
  }
  for (const el of $$('.section-eyebrow, .section-sub, .contact-sub')) {
    gsap.set(el, { opacity: 0, y: 16 });
    gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: EASE, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  }

  // ---- Panels rise into place as they enter
  const rise = (targets, opts = {}) => {
    gsap.set(targets, { opacity: 0, y: 44, scale: 0.975 });
    ScrollTrigger.batch(targets, {
      start: 'top 90%', once: true, interval: 0.08,
      onEnter: (batch) => gsap.to(batch, {
        opacity: 1, y: 0, scale: 1, duration: 0.95, ease: EASE, stagger: 0.09,
        clearProps: 'transform,opacity', ...opts,
      }),
    });
  };
  rise($$('.service-card'));
  rise($$('.consulting-banner, .about-img, .about-content, .contact-form-card'));
  rise($$('.portfolio-card'));

  // ---- The four possible answers appear one after another
  const csteps = $('.csteps');
  if (csteps) {
    const rows = $$('.cstep, .cstep-line', csteps);
    gsap.set(csteps, { opacity: 0, y: 44 });
    gsap.set(rows, { opacity: 0, x: -18 });
    gsap.timeline({ scrollTrigger: { trigger: csteps, start: 'top 84%', once: true }, defaults: { ease: EASE } })
      .to(csteps, { opacity: 1, y: 0, duration: 0.8, clearProps: 'transform,opacity' })
      .to(rows, { opacity: 1, x: 0, duration: 0.6, stagger: 0.13, clearProps: 'transform,opacity' }, 0.25);
  }

  // ---- How it works: each step arrives, then its line to the next one draws
  for (const step of $$('.step')) {
    gsap.set(step, { opacity: 0, y: 44, '--rail': 0 });
    gsap.timeline({ scrollTrigger: { trigger: step, start: 'top 86%', once: true }, defaults: { ease: EASE } })
      .to(step, { opacity: 1, y: 0, duration: 0.9, clearProps: 'transform,opacity' })
      .to(step, { '--rail': 1, duration: 0.9, ease: 'power2.inOut' }, 0.45);
  }

  // ---- Cards answer the pointer with a soft light
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const card of $$('.service-card')) {
      card.addEventListener('pointermove', (ev) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${ev.clientX - r.left}px`);
        card.style.setProperty('--my', `${ev.clientY - r.top}px`);
      });
    }
  }

  finish();
  const refresh = () => { ScrollTrigger.refresh(); if (scene) scene.measure(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
  ScrollTrigger.addEventListener('refresh', () => { if (scene) scene.measure(); });
}
