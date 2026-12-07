/* The bottom bar, aware of the far map.
 *   in town  — the open tab sits on a soft pill and Land carries a gold count of plots for sale
 *   on the map (far zoom, the painted atlas of farmap.js) — the bar turns to paper like the map, the build button turns
 *              gold and becomes "Buy land", and a strip above it tells how many plots are for sale and the cheapest,
 *              with a "Back to town" button */
(function () {
  const LH = window.LH, R = LH.render, Wo = LH.world, UI = LH.ui, K = UI.kit, tr = () => LH.lang === 'tr';
  const body = document.body; body.classList.add('b9');

  const css = `
  body.b9 #nav .bar > button::before { content: ""; position: absolute; top: 9px; left: 50%; width: 50px; height: 30px; margin-left: -25px; border-radius: 15px; background: rgba(74,111,83,.13); transform: scale(.6); opacity: 0; transition: transform .25s var(--ease), opacity .2s; }
  body.b9 #nav .bar > button.on::before { transform: scale(1); opacity: 1; }
  body.b9 #nav .bar > button .ic, body.b9 #nav .bar > button span { position: relative; }
  body.b9 #nav .bar > button span { font-size: 11px; }
  .b9n { position: absolute; top: 5px; left: calc(50% + 5px); min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 9px; background: var(--gold); color: #3b2f12; font: 800 10.5px/18px Inter, system-ui, sans-serif; text-align: center; box-shadow: 0 0 0 2px var(--paper); z-index: 1; }
  .b9n[hidden] { display: none; }
  .b9n:empty { min-width: 10px; width: 10px; height: 10px; padding: 0; top: 7px; left: calc(50% + 8px); }
  body.b9 #fab { box-shadow: 0 0 0 4px var(--paper), 0 0 0 5px rgba(74,111,83,.18), 0 10px 22px rgba(52,80,60,.36); background: radial-gradient(circle at 35% 30%, #6a9274, var(--green) 62%); transition: transform .2s var(--ease), background .35s, box-shadow .35s; }
  #fab .b9alt { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .25s; }
  #fab > .ic:first-child { transition: opacity .25s; }
  body.b9 #nav .bar { transition: background .35s, box-shadow .35s; }
  body.b9 #nav .fablabel { transition: color .3s; }
  .b9strip { position: absolute; left: 0; bottom: calc(100% + 40px); transform: translateY(10px); opacity: 0; pointer-events: none; display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 12px; border-radius: 18px; background: rgba(251,246,233,.96); border: 1px solid rgba(138,106,60,.22); box-shadow: 0 6px 18px rgba(60,50,30,.16); white-space: nowrap; transition: transform .3s var(--ease), opacity .25s; }
  .b9strip .ic { width: 15px; height: 15px; color: #b5892c; }
  .b9strip p { margin: 0; display: flex; flex-direction: column; gap: 3px; }
  .b9strip b { font: 800 12.5px/1 Inter, system-ui, sans-serif; color: #3b3424; }
  .b9strip small { font: 600 11.5px/1 Inter, system-ui, sans-serif; color: #7a6c4e; }
  .b9strip button { display: flex; align-items: center; gap: 5px; height: 32px; padding: 0 11px; border-radius: 13px; background: #4a6f53; color: #fff; font: 700 12px/1 Inter, system-ui, sans-serif; }
  .b9strip button .ic { color: #fff; width: 14px; height: 14px; }
  body.b9map .b9strip { transform: translateY(0); opacity: 1; pointer-events: auto; }
  body.b9map #nav .bar { background: rgba(250,244,228,.96); box-shadow: 0 0 0 1px rgba(138,106,60,.25), 0 8px 24px rgba(60,50,30,.18); }
  body.b9map #fab { background: radial-gradient(circle at 35% 30%, #ecc874, #c99a3c 62%); box-shadow: 0 0 0 4px #faf4e4, 0 0 0 5px rgba(138,106,60,.25), 0 10px 22px rgba(120,90,30,.35); }
  body.b9map #fab > .ic:first-child { opacity: 0; }
  body.b9map #fab .b9alt { opacity: 1; }
  body.b9map #nav .fablabel { color: #9a7425; }
  body.b9map #nav [data-nav="land"] { color: #9a7425; }
  body.b9map #nav [data-nav="land"] .ic { color: #9a7425; }
  body.b9map #nav [data-nav="land"]::before { transform: scale(1); opacity: 1; background: rgba(216,172,82,.2); }
  body.b9map #side { opacity: .85; }
  @media (prefers-reduced-motion: reduce) { .b9strip, body.b9 #fab, body.b9 #nav .bar > button::before { transition: none; } }`;
  document.head.insertAdjacentHTML('beforeend', `<style id="b9css">${css}</style>`);

  const nav = document.getElementById('nav'), fab = document.getElementById('fab'), label = nav.querySelector('.fablabel');
  const landBtn = nav.querySelector('[data-nav="land"]');
  landBtn.insertAdjacentHTML('beforeend', '<em class="b9n" hidden></em>');
  fab.insertAdjacentHTML('beforeend', `<span class="b9alt">${K.ic('map')}</span>`);
  nav.insertAdjacentHTML('afterbegin', `<div class="b9strip"><i>${K.ic('coin')}</i><p><b></b><small></small></p><button type="button" class="b9home">${K.ic('target')}<span></span></button></div>`);
  K.hydrateIcons(nav);
  const strip = nav.querySelector('.b9strip');

  // plots for sale around your land, and the cheapest of them
  let sale = { n: 0, min: 0 }, saleT = 0;
  function forSale() {
    const now = performance.now(); if (now - saleT < 1500) return sale; saleT = now;
    const b = Wo.bounds(); let n = 0, min = Infinity;
    for (let py = b.miny - 1; py <= b.maxy + 1; py++) for (let px = b.minx - 1; px <= b.maxx + 1; px++) if (Wo.plotBuyable(px, py)) { n++; min = Math.min(min, Wo.plotCost(px, py)); }
    sale = { n, min: n ? min : 0 }; return sale;
  }
  const money = (v) => (LH.short ? LH.short(v) : String(v));

  let mapOn = null, lastTxt = '';
  function tick() {
    requestAnimationFrame(tick);
    if (!LH.state || body.classList.contains('menu')) return;
    const s = forSale(), z = R.cam.z, m = z < 0.47;
    const badge = landBtn.querySelector('.b9n'), dot = !!LH.ui.landNew16; if (badge.hidden === dot) badge.hidden = !dot; if (badge.textContent) badge.textContent = '';
    if (m !== mapOn) { mapOn = m; body.classList.toggle('b9map', m); }
    const lab = m ? (tr() ? 'Arazi al' : 'Buy land') : (tr() ? 'İnşa' : 'Build');
    if (label.textContent !== lab) label.textContent = lab;
    const txt = `${LH.lang}|${s.n}|${s.min}|${m}`;
    if (txt !== lastTxt) {
      lastTxt = txt;
      strip.querySelector('b').textContent = s.n ? (tr() ? `${s.n} arazi satılık` : `${s.n} plots for sale`) : (tr() ? 'Satılık arazi yok' : 'No land for sale');
      strip.querySelector('small').textContent = s.n ? (tr() ? `en ucuzu ${money(s.min)}` : `from ${money(s.min)}`) : '';
      strip.querySelector('.b9home span').textContent = tr() ? 'Şehre dön' : 'Back to town';
    }
  }
  requestAnimationFrame(tick);

  // on the map the build button buys land; Back to town zooms home
  window.addEventListener('click', (e) => {
    if (!body.classList.contains('b9map')) return;
    if (e.target.closest('#fab')) { e.stopPropagation(); e.preventDefault(); landBtn.click(); }
  }, true);
  strip.querySelector('.b9home').addEventListener('click', () => { R.cam.z = 0.9; R.centerOn(6, 7); });
})();
