/* round-14 feature, picked by the user from the design canvas (section 14, item 7), as a small button:
 *  Shortcuts: a small star button in the bottom-left corner. Tapping it opens a strip of up to five buildings
 *  (the starred favourites first, then the ones built last). Tap one to start placing it, or drag it onto the
 *  map: the footprint follows the finger and the building goes down where it is let go. The strip closes again
 *  on its own. The "+" at the end opens Build on Favourites, where the star on a card adds it.
 *  Settings can hide the button (meta.qb14 === false). */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n);
  const T = (a, b) => (LH.lang === 'tr' ? b : a), D = LH.DEFS, fmt = (n) => LH.fmt(n), coin = '<span class="coin"></span>';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const on = () => G.meta().qb14 !== false;
  const MAX = 5;

  const box = document.createElement('div'); box.id = 'qb14'; box.className = 'ui';
  box.innerHTML = `<button type="button" class="qbtn glass" aria-label="${T('Shortcuts', 'Kısayollar')}" aria-expanded="false">${ic('star')}</button><div class="qtray glass" hidden></div>`;
  document.body.appendChild(box);
  K.hydrateIcons(box);
  const btn = box.querySelector('.qbtn'), trayEl = box.querySelector('.qtray');
  let open = false;

  // favourites first, then the last built; only ones that can be built now
  function list() {
    const m = G.meta(), st = LH.state, seen = new Set(), out = [];
    for (const id of (m.fav || []).concat(m.recent || [])) {
      if (seen.has(id)) continue; seen.add(id);
      const d = D[id];
      if (!d || !G.unlocked(d) || (d.unique && st.blist.some((b) => b.id === d.id))) continue;
      out.push(d); if (out.length >= MAX) break;
    }
    return out;
  }
  function render() {
    const L = list(), g = LH.state.gold, favs = G.meta().fav || [];
    trayEl.innerHTML = (L.length ? L.map((d, i) => `<button type="button" class="qs ${g < G.costOf(d) ? 'poor' : ''}" data-q="${d.id}" aria-label="${esc(LH.L(d.name))}"><img alt="" src="${R.thumb(d.id, 0)}" draggable="false">${favs.includes(d.id) ? `<i class="f">${ic('star')}</i>` : ''}<em>${coin}${fmt(G.costOf(d))}</em></button>`).join('')
      : `<p>${T('Star a building in Build to keep it here.', 'İnşa’da bir yapının yıldızına dokun, burada dursun.')}</p>`) +
      `<button type="button" class="qadd" data-qadd aria-label="${T('Add', 'Ekle')}">${ic('plus')}</button>`;
    K.hydrateIcons(trayEl);
  }
  function setOpen(v) {
    if (v === open) return;
    open = v;
    if (v) render();
    trayEl.hidden = !v; box.classList.toggle('open', v); document.body.classList.toggle('qb14open', v); btn.setAttribute('aria-expanded', String(v));
  }
  UI.qbClose = () => setOpen(false);
  function visible() {
    const b = document.body, st = LH.state, coach = document.getElementById('coach');
    return on() && st && !st.demo && UI.mode === 'idle' && !UI.sheet && !R.menuMode &&
      !['menu', 'placing', 'sheet-open', 'b9map', 'following', 'edit10', 'find12'].some((c) => b.classList.contains(c)) && !(coach && !coach.hidden);
  }
  function sync() { const v = visible(); if (box.hidden === v) box.hidden = !v; if (!v && open) setOpen(false); }
  UI.modeHooks.push(sync);
  setInterval(sync, 300); // the clock's frame hooks stop while the game is paused

  btn.addEventListener('click', () => { K.sfx(open ? 'close' : 'open'); K.haptic('light'); setOpen(!open); });
  // a tap anywhere else closes the strip
  document.addEventListener('pointerdown', (e) => { if (open && !box.contains(e.target)) setOpen(false); }, true);

  trayEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-qadd]')) {
      K.sfx('tap'); setOpen(false); UI.cat = 'fav'; UI.openSheet('build');
      UI.toast(`${ic('star')} ${T('The star on a card adds it to the shortcuts', 'Karttaki yıldız onu kısayollara ekler')}`, '', 2400);
    }
  });

  // ---- tap or drag a shortcut -----------------------------------------------------------------------
  let drag = null; // { d, x0, y0, live, fly }
  const remember = (id) => { const m = G.meta(); m.recent = [id].concat((m.recent || []).filter((x) => x !== id)).slice(0, 8); G.saveMeta(); };
  const overMap = (x, y) => { const el = document.elementFromPoint(x, y); return !!el && (el.id === 'game' || el.tagName === 'CANVAS'); };
  const tileAt = (d, x, y) => { const [u, v] = R.screenToTile(x, y - 34); return [Math.floor(u - (d.size - 1) / 2), Math.floor(v - (d.size - 1) / 2)]; };
  function start(d) {
    if (G.costOf(d) > LH.state.gold && !d.quick && !G.invCount(d.id)) { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad', 1500); return false; }
    UI.sym13 = 0; remember(d.id); UI.startPlacing(d); return true;
  }
  // the moves are followed on the window: the strip hides itself once placing starts
  trayEl.addEventListener('pointerdown', (e) => {
    const s = e.target.closest('[data-q]'); if (!s) return;
    e.preventDefault();
    drag = { d: D[s.dataset.q], x0: e.clientX, y0: e.clientY, live: false, fly: null, id: e.pointerId };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', end, true);
  });
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { d } = drag;
    if (!drag.live) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 12) return;
      drag.live = true; K.haptic('light');
      drag.fly = document.createElement('div'); drag.fly.id = 'qfly14';
      drag.fly.innerHTML = `<img alt="" src="${R.thumb(d.id, 0)}">`; document.body.appendChild(drag.fly);
    }
    e.stopPropagation();
    drag.fly.style.transform = `translate(${e.clientX - 28}px, ${e.clientY - 64}px)`;
    if (d.quick) return;
    const om = overMap(e.clientX, e.clientY);
    drag.fly.classList.toggle('dim', om && UI.mode === 'place');
    if (!om) return;
    if (UI.mode !== 'place') { setOpen(false); if (!start(d)) { end(); return; } }
    const [x, y] = tileAt(d, e.clientX, e.clientY);
    const g = R.ghost; if (!g || g.x !== x || g.y !== y) UI.setGhost(x, y);
  }
  function end() {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', end, true);
    if (drag && drag.fly) drag.fly.remove();
    drag = null;
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { d, live } = drag;
    end();
    if (!live) { K.sfx('select'); K.haptic('light'); setOpen(false); start(d); return; }
    e.stopPropagation();
    const om = overMap(e.clientX, e.clientY);
    if (!om) { if (UI.mode === 'place') UI.setMode('idle'); return; }
    const [x, y] = tileAt(d, e.clientX, e.clientY);
    setOpen(false);
    if (d.quick && !d.paint) {
      // trees, flowers and the like go straight down
      const c = G.canPlace(d.id, x, y);
      if (!c.ok) { K.sfx('error'); UI.toast(LH.t(c.reason), 'bad', 1500); return; }
      const r = G.place(d.id, x, y);
      if (r && r.ok) { remember(d.id); K.sfx(d.tool ? 'build' : 'plant'); K.haptic('light'); UI.refreshHUD(); }
      return;
    }
    if (d.quick) { start(d); return; } // roads and other painted pieces: keep drawing from here
    if (UI.mode !== 'place') { if (!start(d)) return; }
    UI.setGhost(x, y);
    const g = R.ghost;
    if (g && g.ok) {
      document.getElementById('pbOk').click();
      if (UI.mode === 'place') UI.setMode('idle');
    } else if (g && g.chk && g.chk.reason) {
      // it can't go there: placing stays open so the spot can be fixed
      K.sfx('error'); UI.toast(LH.t(g.chk.reason), 'bad', 1600);
    }
  }

  // ---- build cards: how many of it wait in the inventory (they are used first, for free) ------------------
  const prevCards = UI.cardsHook;
  UI.cardsHook = function (wrap) {
    if (prevCards) prevCards.apply(this, arguments);
    if (!G.invCount) return;
    wrap.querySelectorAll('.card[data-id]').forEach((c) => {
      const n = G.invCount(c.dataset.id), th = c.querySelector('.th');
      if (n && th && !th.querySelector('.inv14')) th.insertAdjacentHTML('beforeend', `<span class="inv14" title="${T('In the inventory', 'Envanterde')}">${ic('move')}×${n}</span>`);
    });
    K.hydrateIcons(wrap);
  };

  // ---- a switch in Settings -------------------------------------------------------------------------
  const prevSettings = UI.RENDERERS.settings;
  UI.RENDERERS.settings = function (body) {
    prevSettings.apply(this, arguments);
    const anchor = body.querySelector('[data-ring13]') || body.querySelector('[data-hap]'), line = anchor && anchor.closest('.line');
    if (!line) return;
    line.insertAdjacentHTML('afterend', `<div class="line"><span class="k">${T('Shortcut button', 'Kısayol düğmesi')}</span><button class="toggle ${on() ? 'on' : ''}" data-qb14></button></div>`);
    body.querySelector('[data-qb14]').onclick = (e) => { const m = G.meta(); m.qb14 = !on(); G.saveMeta(); e.currentTarget.classList.toggle('on', on()); K.sfx('tap'); K.haptic('selection'); };
  };
  sync();
})();
