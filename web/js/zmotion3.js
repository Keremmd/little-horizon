/* Motion pass 3 (canvas section 19, picked from the trial). Same rules as zmotion.js / zmotion2.js.
   K. the camera glides to what you asked to see ("Git", a news story, a plot, recenter) instead
      of jumping; a touch on the map stops it where it is
   L. the zoom buttons zoom smoothly
   N. a building marked for the bulldozer trembles until you confirm (render.js)
   O. a favourite star pops when you save a building, shrinks back when you remove it
   Q. the day number rises when a new day starts
   R. the speed arrows nudge forward when you speed up
   S. the gear turns a little as settings open */
(function () {
  'use strict';
  const UI = LH.ui, R = () => LH.render, S = () => LH.state;
  const $ = (s, r) => (r || document).querySelector(s);
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => mq.matches;
  const IN = 'cubic-bezier(.16, 1, .3, 1)';
  const SPRING = getComputedStyle(document.documentElement).getPropertyValue('--m-spring').trim() || 'cubic-bezier(.34, 1.4, .64, 1)';
  const inGame = () => !document.body.classList.contains('menu') && !R().menuMode;

  // the player's last touch anywhere, and on the map itself
  let touchT = -1e9;
  document.addEventListener('pointerdown', (e) => { touchT = performance.now(); if (e.target.id === 'game') stopFly(); }, true);
  const asked = () => performance.now() - touchT < 2000; // a camera move the player asked for just now

  // ---------- K: camera glide ---------------------------------------------------------------------
  let fly = null, zLast = null;
  const cam = () => R().cam;
  (function watchZ() { if (!fly && R() && R().cam) zLast = R().cam.z; requestAnimationFrame(watchZ); })();
  function stopFly() { fly = null; }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function step() {
    if (!fly) return;
    const c = cam(), t = Math.min(1, (performance.now() - fly.t0) / fly.ms), k = ease(t);
    c.x = fly.x0 + (fly.x1 - fly.x0) * k; c.y = fly.y0 + (fly.y1 - fly.y0) * k;
    c.z = fly.z0 + (fly.z1 - fly.z0) * k;
    if (fly.dip) c.z *= 1 - fly.dip * Math.sin(Math.PI * k); // a long trip rises a little in the middle, to show the way
    R().clamp();
    if (t < 1) requestAnimationFrame(step); else fly = null;
  }
  function glide(x1, y1, z1, ms) {
    const c = cam();
    const z0 = zLast != null ? zLast : c.z;
    const dist = Math.hypot(x1 - c.x, y1 - c.y) * c.z; // in screen px
    if (dist < 4 && Math.abs(z1 - z0) < 0.01) return false;
    fly = { x0: c.x, y0: c.y, z0, x1, y1, z1, t0: performance.now(), ms: ms || Math.min(900, 380 + dist * 0.35), dip: dist > innerWidth * 1.5 ? 0.18 : 0 };
    c.z = z0;
    requestAnimationFrame(step);
    return true;
  }
  const center0 = R().centerOn;
  R().centerOn = function (u, v) {
    if (RM() || !inGame() || !asked()) { fly = null; return center0.apply(this, arguments); }
    const c = cam(), zx = c.z, x0 = c.x, y0 = c.y;
    center0.apply(this, arguments); // where it would land (clamped), then go back and glide there
    const x1 = c.x, y1 = c.y; c.x = x0; c.y = y0;
    if (!glide(x1, y1, zx)) { c.x = x1; c.y = y1; }
  };

  // ---------- L: zoom buttons --------------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-z="in"], [data-z="out"]');
    if (!b || RM()) return;
    e.stopPropagation(); // the button's own handler would jump; this glides
    LH.audio && LH.audio.sfx && LH.audio.sfx('tap');
    const c = cam(), f = b.dataset.z === 'in' ? 1.3 : 1 / 1.3;
    const z1 = Math.max(0.28, Math.min(2.4, (fly ? fly.z1 : c.z) * f));
    glide(fly ? fly.x1 : c.x, fly ? fly.y1 : c.y, z1, 240);
  }, true);

  // ---------- O: favourite star --------------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const st = e.target.closest && e.target.closest('[data-fav]');
    if (!st) return;
    const id = st.dataset.fav, was = st.classList.contains('on');
    requestAnimationFrame(() => {
      const now = document.querySelector(`[data-fav="${id}"]`);
      if (!now || now.classList.contains('on') === was || RM()) return;
      if (!was) {
        now.animate([{ transform: 'scale(.5) rotate(-30deg)' }, { transform: 'scale(1.25) rotate(8deg)', offset: 0.6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        const r = now.getBoundingClientRect();
        for (let i = 0; i < 6; i++) { // a few sparks fly off the star
          const s = document.createElement('i'); s.className = 'm-spark'; document.body.appendChild(s);
          const a = (i / 6) * Math.PI * 2, d = 18 + Math.random() * 6;
          s.animate([{ transform: `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) scale(1)`, opacity: 1 },
            { transform: `translate(${r.left + r.width / 2 + Math.cos(a) * d}px, ${r.top + r.height / 2 + Math.sin(a) * d}px) scale(.3)`, opacity: 0 }],
          { duration: 420, easing: 'cubic-bezier(.2, .7, .3, 1)' }).onfinish = () => s.remove();
        }
      } else now.animate([{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    });
  }, true);

  // ---------- Q + R: day number and speed arrows ---------------------------------------------------
  const watchText = (getEl, fn, read) => {
    const rd = read || ((e) => e.textContent);
    let el = null, last = null;
    setInterval(() => {
      const e = getEl();
      if (e !== el) { el = e; last = e ? rd(e) : null; return; }
      if (e && rd(e) !== last) { const old = last; last = rd(e); fn(e, old, last); }
    }, 120);
  };
  watchText(() => $('#clockChip .day5'), (el) => {
    el.style.display = 'inline-block';
    el.animate(RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(7px)', filter: 'blur(2px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 320, easing: IN });
  });
  // the speed shows as 1–3 arrows (uiextras.js), paused as two bars: read it as a number, 0 = paused
  watchText(() => $('#clockChip [data-k="speed"]'), (el, a, b) => {
    if (RM()) return;
    const n = (x) => +x;
    if (n(b) > n(a)) el.animate([{ translate: '0' }, { translate: '4px' }, { translate: '0' }], { duration: 300, easing: SPRING });
    else el.animate([{ transform: 'scale(.85)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  }, (e) => String(e.querySelector('.pz') ? 0 : e.querySelectorAll('.ar b').length || parseInt(e.textContent, 10) || 1));

  // ---------- S: gear turns ------------------------------------------------------------------------
  UI.sheetHooks.push((kind, arg, first) => {
    if (kind !== 'settings' || !first || RM()) return;
    const g = $('#gearBtn .ic');
    if (g) g.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(90deg)' }], { duration: 420, easing: IN });
  });

})();
