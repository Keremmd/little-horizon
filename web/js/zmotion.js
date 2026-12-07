/* Motion trial (animasyon denemesi): each movement has one job.
   - a tap answers at once, scaling from the finger
   - a sheet arrives as one panel, then its contents follow in reading order
   - a sheet can be pulled down with the finger, and a flick keeps its speed
   - a new goal rises into the goal card; a finished one gives the card a small hop
   - a placed building drops, squashes and settles (render.js, LH.motion2)
   Reduce Motion: no travel, no scale, only short fades. */
(function () {
  'use strict';
  const UI = LH.ui;
  const $ = (s, r) => (r || document).querySelector(s);
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => mq.matches;
  LH.motion2 = true;
  LH.reduceMotion = RM;

  const IN = 'cubic-bezier(.16, 1, .3, 1)';
  // a real spring (damping .62) as a linear() curve, where the engine knows linear()
  let SPRING = 'cubic-bezier(.34, 1.4, .64, 1)';
  try {
    if (CSS.supports('transition-timing-function', 'linear(0, 1)')) {
      const z = 0.62, w = 19, wd = w * Math.sqrt(1 - z * z), pts = [];
      for (let i = 0; i <= 28; i++) {
        const t = (i / 28) * 0.42;
        pts.push((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))).toFixed(3));
      }
      pts[pts.length - 1] = '1';
      SPRING = `linear(${pts.join(', ')})`;
      document.documentElement.style.setProperty('--m-spring', SPRING);
    }
  } catch (e) { /* keep the cubic stand-in */ }

  // ---------- tap: scale from the finger, less for big things ----------------------------
  const PRESS = 'button, .card, .gd-card, [data-nav], #goalCard, .elx-off';
  let pressed = null, downAt = 0;
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest(PRESS);
    if (!el || el.disabled || el.closest('#cv, canvas')) return;
    const r = el.getBoundingClientRect();
    const w = Math.max(r.width, r.height);
    el.style.setProperty('--m-s', w <= 64 ? '.92' : w >= 260 ? '.985' : '.96');
    el.style.transformOrigin = `${Math.round(e.clientX - r.left)}px ${Math.round(e.clientY - r.top)}px`;
    el.classList.add('m-pr', 'm-down');
    pressed = el; downAt = performance.now();
  }, true);
  const release = () => {
    if (!pressed) return;
    const el = pressed; pressed = null;
    // a very quick tap still shows its press for one beat (70ms), then springs back
    const wait = Math.max(0, 70 - (performance.now() - downAt));
    setTimeout(() => el.classList.remove('m-down'), wait);
  };
  ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, release, true));

  // Safari does not always repaint an element with a mask-image (the faded right edge of the
  // category chips) after its opacity animates, and leaves it half see-through. Such a row is
  // not faded itself: its children come in instead, with the same timing.
  const masked = (el) => { const cs = getComputedStyle(el); const m = cs.maskImage || cs.webkitMaskImage; return !!m && m !== 'none'; };
  LH.motionIn = (el, frames, opt) => (masked(el) ? [...el.children] : [el]).forEach((t) => t.animate(frames, opt));

  // ---------- sheet contents: the panel leads, the contents follow ---------------------------
  let lastSig = '';
  UI.sheetHooks.push((kind, arg, first) => {
    const body = $('#sheetBody');
    if (first) {
      const kids = [...body.children].filter((c) => c.offsetHeight > 0).slice(0, 7);
      kids.forEach((el, i) => LH.motionIn(el,
        RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: RM() ? 160 : 260, delay: RM() ? 0 : 60 + i * 45, easing: IN, fill: 'backwards' }));
    }
    // the build cards: a new set comes in one by one (first open or a new category), a rerender stays still
    if (kind === 'build') {
      const cards = [...body.querySelectorAll('.cards .card')];
      const sig = cards.slice(0, 4).map((c) => c.dataset.id || c.textContent.slice(0, 12)).join('|');
      if (sig !== lastSig) {
        lastSig = sig;
        cards.slice(0, 6).forEach((c, i) => c.animate(
          RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
          { duration: RM() ? 140 : 240, delay: RM() ? 0 : (first ? 140 : 0) + i * 35, easing: IN, fill: 'backwards' }));
      }
    } else lastSig = '';
  });
  UI.closeHooks.push(() => { lastSig = ''; });

  // ---------- sheet: pull it down with the finger -------------------------------------------
  const sheet = $('#sheet'), scrim = $('#scrim');
  let drag = null;
  const css = document.createElement('style');
  css.textContent = '#sheet .grab, #sheet .sh-head { touch-action: none; }';
  document.head.appendChild(css);
  sheet.addEventListener('pointerdown', (e) => {
    if (!UI.sheet) return;
    const h = e.target.closest('.grab, .sh-head');
    if (!h || e.target.closest('button, input, select, a, .chips')) return;
    drag = { id: e.pointerId, y0: e.clientY, on: false, pts: [[performance.now(), e.clientY]], src: h };
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.on) {
      if (dy < 6) return; // upward is the half sheet's pull-up (zprop10.js)
      drag.on = true;
      try { drag.src.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      sheet.classList.add('m-drag');
      drag.h = sheet.offsetHeight;
    }
    const y = dy > 0 ? dy : dy * 0.18; // pulled past the top it gives a little, like a rubber band
    sheet.style.transform = `translateY(${y}px)`;
    scrim.style.opacity = String(Math.max(0, 1 - y / drag.h));
    drag.pts.push([performance.now(), e.clientY]);
    if (drag.pts.length > 6) drag.pts.shift();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    const dy = Math.max(0, e.clientY - d.y0);
    // speed over the last ~80ms of the gesture, in px per ms
    const now = performance.now();
    const old = d.pts.find((p) => now - p[0] < 90) || d.pts[0];
    const v = (e.clientY - old[1]) / Math.max(16, now - old[0]);
    sheet.classList.remove('m-drag');
    scrim.style.opacity = '';
    if (dy > d.h * 0.28 || v > 0.55) {
      // close, carrying the flick: the curve starts as fast as the finger left
      const left = d.h - dy + 20;
      const vv = Math.max(v, 0.9);
      const dur = RM() ? 160 : Math.round(Math.min(280, Math.max(140, (left / vv) * 1.6)));
      const slope = (vv * dur) / left; // starting slope of the curve, in its own units
      const x1 = 0.2, y1 = Math.min(1, x1 * slope);
      sheet.style.transition = `transform ${dur}ms cubic-bezier(${x1}, ${y1.toFixed(2)}, .5, 1)`;
      sheet.style.transform = '';
      UI.closeSheet();
      setTimeout(() => (sheet.style.transition = ''), dur + 30);
    } else {
      // not far enough: back up on a spring
      sheet.style.transition = `transform 420ms ${SPRING}`;
      sheet.style.transform = '';
      setTimeout(() => (sheet.style.transition = ''), 450);
    }
  };
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);

  // ---------- goal card: the next goal rises in, a finished one hops ------------------------
  const card = $('#goalCard');
  const line = card && card.querySelector('[data-k="mtitle"]');
  if (card && line) {
    let lastText = line.textContent, wasDone = card.classList.contains('done');
    new MutationObserver(() => {
      const tx = line.textContent;
      if (tx === lastText) return;
      const had = lastText && lastText !== '…';
      lastText = tx;
      if (!had) return;
      line.animate(
        RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(8px)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 260, easing: IN });
    }).observe(line, { childList: true, characterData: true, subtree: true });
    new MutationObserver(() => {
      const done = card.classList.contains('done');
      if (done && !wasDone) {
        card.classList.remove('m-win'); void card.offsetWidth; card.classList.add('m-win');
        setTimeout(() => card.classList.remove('m-win'), 600);
      }
      wasDone = done;
    }).observe(card, { attributes: true, attributeFilter: ['class'] });
  }
})();
