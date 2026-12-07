/* Motion trial, round 2 (animasyon denemesi 2). Same rules as zmotion.js:
   each movement says one thing, touch gets springs, the app's own moves get easing,
   exits are quicker than entrances, Reduce Motion keeps only short fades.
   A. coins fly from what you tapped to your gold, and the gold chip takes them in
   B. a "no" (not enough gold, locked) shakes the button you pressed
   C. tabs: the selected pill slides to the new tab (.seg), the content comes from that side (.seg, .gtabs)
   D. switches: the knob springs across, even when the sheet is drawn again
   E. a new level: the number rises into the ring, the ring glows once
   F. the goal badge pops in when a reward is waiting
   G. one sheet to another: the panel stays, its contents swap
   H. the info sheet grows to full height smoothly when pulled up
   I. a demolished building leaves a puff of dust
   J. while placing, the building glides after your finger (render.js drawGhost) */
(function () {
  'use strict';
  const UI = LH.ui, R = () => LH.render, S = () => LH.state;
  const $ = (s, r) => (r || document).querySelector(s);
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => mq.matches;
  const IN = 'cubic-bezier(.16, 1, .3, 1)';
  const SPRING = getComputedStyle(document.documentElement).getPropertyValue('--m-spring').trim() || 'cubic-bezier(.34, 1.4, .64, 1)';

  // the last touch: where, on what, and how much gold there was
  let last = { x: innerWidth / 2, y: innerHeight / 2, el: null, t: 0, gold: 0 };
  document.addEventListener('pointerdown', (e) => {
    last = { x: e.clientX, y: e.clientY, el: e.target.closest && e.target.closest('button, .card, .gd-card, [data-nav]'), t: performance.now(), gold: S() ? S().gold : 0 };
  }, true);

  // ---------- A + B: listen to the game's own sounds ------------------------------------------
  if (LH.audio && LH.audio.sfx) {
    const sfx0 = LH.audio.sfx;
    LH.audio.sfx = function (name) {
      const r = sfx0.apply(this, arguments);
      try {
        // only as the answer to a tap (a reward you claimed), once per tap; the game's own coin sounds stay still
        if ((name === 'coin' || name === 'mission') && !last.used && performance.now() - last.t < 1200) requestAnimationFrame(() => { if (!last.used && S() && S().gold > last.gold + 0.5) { last.used = true; coins(S().gold - last.gold); } });
        if (name === 'error') shake();
      } catch (e) { /* motion must never break the game */ }
      return r;
    };
  }
  function goldChip() {
    const el = $('#res .r.gold');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.width === 0 || getComputedStyle($('#hud')).opacity === '0') return null;
    return { el, r };
  }
  function coins(gain) {
    const to = goldChip();
    if (!to) return;
    const x0 = last.x, y0 = last.y;
    const x1 = to.r.left + 18, y1 = to.r.top + to.r.height / 2;
    const n = RM() ? 0 : Math.max(3, Math.min(7, Math.round(Math.log10(gain + 1) * 2)));
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'coin m-coin';
      document.body.appendChild(c);
      const jx = (Math.random() - 0.5) * 34, jy = (Math.random() - 0.5) * 20;
      const mx = (x0 + x1) / 2 + jx * 1.5, my = Math.min(y0, y1) - 40 - Math.random() * 30; // a little arc up, then into the chip
      c.animate([
        { transform: `translate(${x0 + jx}px, ${y0 + jy}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${x0 + jx}px, ${y0 + jy - 10}px) scale(1.15)`, opacity: 1, offset: 0.18 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px, ${y1}px) scale(.7)`, opacity: 0.9 }
      ], { duration: 620, delay: i * 45, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'both' }).onfinish = () => c.remove();
    }
    // the chip takes the coins in when the first one lands
    to.el.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }],
      { duration: 380, delay: RM() ? 0 : 560, easing: 'ease-out' });
  }
  function shake() {
    if (RM()) return;
    const el = last.el;
    if (!el || performance.now() - last.t > 900 || !el.isConnected) return;
    el.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '2px' }, { translate: '0' }],
      { duration: 320, easing: 'ease-out' });
  }

  // ---------- C + D + G: sheets drawn again ----------------------------------------------------
  const ROWS = '.seg, .gtabs';
  let pend = null, tg = null, kindNow = null;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#sheetBody .seg > button, #sheetBody .gtabs > button');
    if (b && !b.classList.contains('on') && !b.classList.contains('tool')) {
      const row = b.parentElement, on = row.querySelector(':scope > button.on');
      if (on) {
        const rr = row.getBoundingClientRect(), ro = on.getBoundingClientRect();
        const kids = [...row.children];
        pend = { cls: ROWS.split(', ').find((c) => row.matches(c)), idx: [...$('#sheetBody').querySelectorAll(row.className.split(' ').map((c) => '.' + c).join(''))].indexOf(row),
          from: { l: ro.left - rr.left + row.scrollLeft, w: ro.width }, dir: kids.indexOf(b) > kids.indexOf(on) ? 1 : -1, t: performance.now() };
      }
    }
    const t = e.target.closest && e.target.closest('#sheetBody .toggle');
    if (t) tg = { el: t, i: [...document.querySelectorAll('#sheetBody .toggle')].indexOf(t), was: t.classList.contains('on'), t: performance.now() };
  }, true);
  const afterDraw = () => {
    const body = $('#sheetBody');
    if (pend && performance.now() - pend.t < 800) {
      const p = pend; pend = null;
      const rows = body.querySelectorAll(p.cls);
      const row = rows[Math.max(0, p.idx)] || rows[0];
      const on = row && row.querySelector(':scope > button.on');
      if (on) slidePill(row, on, p);
    }
    if (tg && performance.now() - tg.t < 800) {
      const k = tg; tg = null;
      const el = document.querySelectorAll('#sheetBody .toggle')[k.i];
      if (el && el.classList.contains('on') !== k.was && !RM()) {
        el.classList.add(k.was ? 'm-from-on' : 'm-from-off'); void el.offsetWidth;
        el.classList.remove('m-from-on', 'm-from-off');
      }
    }
  };
  function slidePill(row, on, p) {
    const rr = row.getBoundingClientRect(), ro = on.getBoundingClientRect();
    const to = { l: ro.left - rr.left + row.scrollLeft, w: ro.width };
    if (!RM() && row.matches('.seg') && Math.abs(to.l - p.from.l) > 2) {
      const cs = getComputedStyle(on);
      const pill = document.createElement('i');
      pill.className = 'm-pill';
      pill.style.cssText = `top: ${ro.top - rr.top}px; height: ${ro.height}px; width: ${to.w}px; border-radius: ${cs.borderRadius}; background: ${cs.backgroundColor}; box-shadow: ${cs.boxShadow}`;
      row.classList.add('m-seg');
      row.insertBefore(pill, row.firstChild);
      pill.animate([{ transform: `translateX(${p.from.l}px)`, width: p.from.w + 'px' }, { transform: `translateX(${to.l}px)`, width: to.w + 'px' }],
        { duration: 340, easing: SPRING, fill: 'both' }).onfinish = () => { pill.remove(); row.classList.remove('m-seg'); };
    }
    // the content under the tabs comes in from the side of the new tab
    let el = row.nextElementSibling, n = 0;
    while (el && n < 5) {
      if (el.offsetHeight > 0) LH.motionIn(el, RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${p.dir * 18}px)` }, { opacity: 1, transform: 'none' }],
        { duration: RM() ? 140 : 240, delay: RM() ? 0 : n * 30, easing: IN, fill: 'backwards' });
      el = el.nextElementSibling; n++;
    }
  }
  UI.sheetHooks.push((kind, arg, first) => {
    const was = kindNow; kindNow = kind;
    // G: another sheet while one is open: the panel stays, only what is inside changes
    if (!first && was && was !== kind) {
      [...$('#sheetBody').children].filter((c) => c.offsetHeight > 0).slice(0, 6).forEach((el, i) => LH.motionIn(el,
        RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 200, delay: RM() ? 0 : i * 30, easing: IN, fill: 'backwards' }));
    }
    afterDraw();
  });
  UI.closeHooks.push(() => { kindNow = null; });
  // a switch toggled in place (not drawn again): its own CSS transition already moves the knob
  document.addEventListener('click', () => requestAnimationFrame(() => { if (tg && tg.el.isConnected) tg = null; }));

  // ---------- H: the half sheet grows to full height instead of jumping ---------------------------
  const sheet = $('#sheet');
  let halfH = 0;
  UI.sheetHooks.push(() => requestAnimationFrame(() => { if (document.body.classList.contains('half10')) halfH = sheet.offsetHeight; }));
  new MutationObserver(() => {
    const half = document.body.classList.contains('half10');
    if (half) { requestAnimationFrame(() => { halfH = sheet.offsetHeight; }); return; }
    if (halfH && UI.sheet) {
      const h0 = halfH; halfH = 0;
      const h1 = sheet.offsetHeight;
      // the sheet is already at full height; it starts drawn down by the difference and slides up.
      // A transform only (no height animation): animating max-height made every frame lay the page
      // out again and the sheet stuttered on the phone while its contents scrolled.
      if (h1 > h0 + 8) sheet.animate([{ transform: `translateY(${h1 - h0}px)` }, { transform: 'none' }], { duration: RM() ? 120 : 340, easing: IN });
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // ---------- E + F: level number and the reward badge -----------------------------------------
  const lvl = $('#goalCard [data-k="lvl"]'), ring = $('#goalCard .gring');
  if (lvl) {
    let lv = +lvl.textContent || 0;
    new MutationObserver(() => {
      const v = +lvl.textContent || 0;
      if (v > lv && lv > 0) {
        lvl.animate(RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(9px) scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: SPRING });
        if (ring && !RM()) ring.animate([{ boxShadow: '0 0 0 0 rgba(106,168,106,.6)', borderRadius: '50%' }, { boxShadow: '0 0 0 9px rgba(106,168,106,0)', borderRadius: '50%' }], { duration: 700, easing: 'ease-out' });
      }
      lv = v;
    }).observe(lvl, { childList: true, characterData: true, subtree: true });
  }
  const badge = $('#goalCard [data-k="badge"]');
  if (badge) {
    let shown = !badge.hidden, n = +badge.textContent || 0;
    new MutationObserver(() => {
      const vis = !badge.hidden, v = +badge.textContent || 0;
      if (vis && (!shown || v > n)) badge.animate(RM() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scale(.3)' }, { transform: 'scale(1.15)', offset: 0.6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      shown = vis; n = v;
    }).observe(badge, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
  }

  // ---------- I: a demolished building leaves dust ---------------------------------------------
  const G = LH.game;
  if (G && G.demolish) {
    const dem0 = G.demolish;
    G.demolish = function (b) {
      const d = b && LH.DEFS[b.id], x = b && b.x, y = b && b.y;
      const r = dem0.apply(this, arguments);
      try { if (d && !R().menuMode && !d.road && d.cat !== 'roads' && !RM()) R().puff(x, y, Math.min(2, d.size || 1)); } catch (e) { /* ignore */ }
      return r;
    };
  }
})();
