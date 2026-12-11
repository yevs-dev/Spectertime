// Spectertime V3: the Insights page arriving, and the light / dark reading switch on articles.
// No text is changed; the heading's words are only wrapped so they can rise one by one.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.165, 0.84, 0.44, 1)';
  var KEY = 'st-reading';

  // ---------- Articles: light or dark, remembered for the next article
  var modes = document.querySelector('.read-mode');
  if (modes) {
    var buttons = [].slice.call(modes.querySelectorAll('button[data-mode]'));
    var timer = 0;
    var mark = function (look) {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === look)); });
    };
    var saved = function () {
      try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return root.dataset.look === 'light' ? 'light' : 'dark'; }
    };
    var apply = function (look, ease) {
      if (ease && !reduce) {
        root.classList.add('look-switching');
        clearTimeout(timer);
        timer = setTimeout(function () { root.classList.remove('look-switching'); }, 450);
      }
      root.dataset.look = look;
      mark(look);
    };
    mark(root.dataset.look === 'light' ? 'light' : 'dark');
    modes.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-mode]') : null;
      if (!b) return;
      var look = b.getAttribute('data-mode') === 'light' ? 'light' : 'dark';
      if (root.dataset.look === look) return;
      apply(look, true);
      try { localStorage.setItem(KEY, look); } catch (e) {}
    });
    // Coming back to an article with the browser's back button: show the mode chosen since
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) apply(saved(), false); });
  }

  // ---------- Insights: the heading rises word by word, then the articles rise into place
  var done = function () { root.classList.remove('v3i-anim'); window.__v3iReady = true; };
  var title = document.querySelector('.page-title');
  if (!title || reduce || !title.animate || !('IntersectionObserver' in window)) { done(); return; }

  // Nothing is shown until the typeface has arrived (so no line re-breaks in front of the reader)
  // and the field behind has drawn its first frames (so the two do not fight for the phone's attention).
  var wait = function (promise, ms) {
    return new Promise(function (res) { setTimeout(res, ms); promise.then(res, res); });
  };
  var type;
  try { type = Promise.all(['400', '500', '600'].map(function (w) { return document.fonts.load(w + ' 20px Inter'); })); } catch (e) { type = Promise.resolve(); }
  var field = new Promise(function (res) {
    if (window.__v3iScene) res(); else window.addEventListener('v3i-scene', res, { once: true });
  });
  Promise.all([wait(type, 2000), wait(field, 1600)]).then(function () {

  // The heading's lines are fixed before anything moves: they are measured once from the plain
  // text, then each line becomes its own block that cannot re-wrap while the words rise.
  // (On iPhone the browser re-broke the heading into four lines during the rise and snapped
  // back to two at the end.)
  var words = [];
  var plain = title.firstChild;
  var original = title.textContent;
  var locked = false;
  if (plain && plain.nodeType === 3 && title.childNodes.length === 1) {
    var lines = [], lastTop = null, pos = 0, range = document.createRange();
    plain.nodeValue.split(/(\s+)/).forEach(function (part) {
      var start = pos; pos += part.length;
      if (!part || /^\s+$/.test(part)) return;
      range.setStart(plain, start); range.setEnd(plain, pos);
      var r = range.getBoundingClientRect();
      if (lastTop === null || Math.abs(r.top - lastTop) > r.height * 0.5) { lines.push([]); lastTop = r.top; }
      lines[lines.length - 1].push(part);
    });
    title.textContent = '';
    lines.forEach(function (parts, n) {
      var line = document.createElement('span'); line.className = 'v3-line';
      parts.forEach(function (part, i) {
        if (i) line.appendChild(document.createTextNode(' '));
        var outer = document.createElement('span'); outer.className = 'v3-w';
        var inner = document.createElement('span'); inner.className = 'v3-wi';
        inner.textContent = part; outer.appendChild(inner); line.appendChild(outer);
        words.push(inner);
      });
      if (n) title.appendChild(document.createTextNode(' '));
      title.appendChild(line);
    });
    locked = true;
  }

  var fade = function (el, delay) {
    if (!el) return;
    el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
      { duration: 800, delay: delay, easing: EASE, fill: 'backwards' });
  };
  var last = null;
  words.forEach(function (w, i) {
    last = w.animate([{ transform: 'translateY(115%)' }, { transform: 'translateY(0)' }],
      { duration: 950, delay: 120 + i * 55, easing: EASE, fill: 'backwards' });
  });
  // When the last word has landed the heading goes back to plain text, so it can re-wrap
  // freely if the phone is rotated or the window resized.
  if (locked && last) {
    var restored = false;
    var restore = function () { if (restored) return; restored = true; title.textContent = original; window.__v3iTitleRestored = true; };
    last.onfinish = restore;
    setTimeout(restore, 120 + words.length * 55 + 950 + 400);
  }
  fade(document.querySelector('.page-eyebrow'), 40);
  fade(document.querySelector('.page-subtitle'), 600);

  var cards = [].slice.call(document.querySelectorAll('.insight-card'));
  var t0 = performance.now();
  var first = true;
  cards.forEach(function (c) { c.style.opacity = '0'; });
  var io = new IntersectionObserver(function (entries) {
    var batch = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
    if (!batch.length) return;
    // the ones already on screen wait for the heading; later ones rise as they are reached
    var base = first ? 480 : 0;
    first = false;
    batch.forEach(function (c, i) {
      io.unobserve(c);
      c.style.opacity = '';
      c.animate([{ opacity: 0, transform: 'translateY(44px) scale(0.975)' }, { opacity: 1, transform: 'none' }],
        { duration: 950, delay: base + i * 90, easing: EASE, fill: 'backwards' });
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  cards.forEach(function (c) { io.observe(c); });
  // Safety net: if the browser never reports a card as reached, show any card that is on screen anyway
  var sweep = function () {
    var left = cards.filter(function (c) { return c.style.opacity === '0'; });
    if (!left.length) { window.removeEventListener('scroll', sweep); return; }
    left.forEach(function (c) {
      if (c.getBoundingClientRect().top > window.innerHeight) return;
      io.unobserve(c);
      c.style.opacity = '';
      c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
    });
  };
  setTimeout(sweep, 2600);
  window.addEventListener('scroll', function () { if (performance.now() - t0 > 2600) sweep(); }, { passive: true });

  done();
  });
})();
