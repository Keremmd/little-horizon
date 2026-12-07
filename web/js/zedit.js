/* Edit mode: rearrange the town. Build › Edit (the first chip) turns it on.
 *  - tap a building or a road, or drag a finger over them, to pick them up into the inventory (no refund, no loss)
 *  - "Area" draws a rectangle instead: everything inside goes into the inventory when the finger lifts
 *  - the strip above the bar lists what is in the inventory; tap one to put it down again (roads can be dragged)
 * Pieces keep their level and paint, and cost nothing to put down (only trees in the way, as always).
 * The inventory lives in the save (state.x.inv, game.js G.stash / G.unstash) and stays until it is used. */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n), tr = () => LH.lang === 'tr';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const T = (a, b) => (tr() ? b : a);

  const tray = document.createElement('div'); tray.id = 'inv10'; tray.className = 'ui glass'; tray.hidden = true;
  document.body.appendChild(tray);

  // what is under the finger: the top piece of a lamp-and-bench pair, a kerb stop, else the building
  function pick(x, y, sx, sy) {
    let b = G.at(x, y);
    const pb = G.subAt && G.subAt(x, y);
    if (pb && (!b || pb.id === 'busstop' || pb.id === 'tramstop')) b = pb;
    else if (pb && b && R.pickPair && sx != null) b = R.pickPair(b, pb, sx, sy);
    return b;
  }
  function take(b, quiet) {
    const r = G.stash(b);
    if (!r.ok) { if (!quiet && r.reason === 'stillBuilding') { K.sfx('error'); UI.toast(T('Still being built — wait until it is finished', 'Hâlâ yapılıyor — bitince toplayabilirsin'), 'bad', 1800); } return false; }
    if (!quiet) { K.sfx('demolish'); K.haptic('light'); }
    return true;
  }
  UI.editTap = function (x, y, sx, sy) {
    const b = pick(x, y, sx, sy);
    if (!b) { UI.toast(UI.editArea ? T('Drag to draw an area', 'Alan çizmek için sürükle') : T('Tap a building or a road to pick it up', 'Toplamak için bir yapıya ya da yola dokun'), '', 1500); return; }
    if (take(b)) { R.floater(b.x, b.y, '↓', '#3c78be'); changed(); }
  };
  let a0 = null;
  UI.editPaint = function (x, y, first) {
    if (UI.editArea) {
      if (first || !a0) a0 = [x, y];
      R.editRect = [Math.min(a0[0], x), Math.min(a0[1], y), Math.max(a0[0], x), Math.max(a0[1], y)];
      return true;
    }
    const b = pick(x, y);
    if (b && take(b, !first)) { R.floater(b.x, b.y, '↓', '#3c78be'); changed(); return true; }
    return false;
  };
  UI.paintEnd = function () {
    if (UI.mode !== 'edit' || !UI.editArea || !R.editRect) { a0 = null; return; }
    const [x0, y0, x1, y1] = R.editRect; R.editRect = null; a0 = null;
    const st = LH.state, inside = st.blist.filter((b) => { const s = LH.DEFS[b.id].size; return b.x <= x1 && b.x + s - 1 >= x0 && b.y <= y1 && b.y + s - 1 >= y0; });
    inside.sort((a, b) => (b.sub ? 1 : 0) - (a.sub ? 1 : 0)); // kerb pieces first, then what they stand on
    let n = 0, busy = 0;
    for (const b of inside) { if (!st.byUid.has(b.uid)) continue; if (b.bt > 0) { busy++; continue; } if (take(b, true)) n++; }
    if (n) { K.sfx('demolish'); K.haptic('medium'); UI.toast(`${ic('move')} ${tr() ? `${n} parça envantere alındı` : `${n} pieces put away`}${busy ? (tr() ? ` · ${busy} yapım hâlinde kaldı` : ` · ${busy} still being built`) : ''}`, 'good', 2000); changed(); }
    else UI.toast(T('Nothing to pick up there', 'Orada toplanacak bir şey yok'), '', 1400);
  };

  // putting a piece down from the inventory (ui.js calls this while placing with UI.fromInv)
  UI.invPlace = function (x, y, fromDrag) {
    const def = UI.def, r = G.unstash(def.id, x, y);
    if (!r.ok) { if (!fromDrag) { K.sfx('error'); UI.toast(r.reason === 'none' ? T('None left in the inventory', 'Envanterde kalmadı') : LH.t(r.reason), 'bad', 1500); } return false; }
    K.sfx(def.road || def.cat === 'roads' ? 'road' : 'build'); K.haptic('light');
    UI.refreshHUD();
    const left = G.invCount(def.id);
    changed();
    if (!left) { UI.setMode('edit'); return true; }
    if (!def.quick) { const sp = G.findSpot(def.id, x, y); if (sp) UI.setGhost(sp[0], sp[1]); else UI.setGhost(x, y); }
    return true;
  };

  // building the usual way takes the same pieces from the inventory first, for free; gold only once they run out.
  // canPlace then prices it as the inventory does (only trees in the way), and place puts the stored piece down.
  const invFirst = (id, ignore) => ignore == null && !!LH.state && G.invCount(id) > 0;
  const _canPlace = G.canPlace, _place = G.place;
  G.canPlace = function (id, x, y, ignore) { return invFirst(id, ignore) ? _canPlace.call(this, id, x, y, {}) : _canPlace.apply(this, arguments); };
  G.place = function (id, x, y, opt) {
    if (!invFirst(id) || (opt && opt.noInv)) return _place.apply(this, arguments);
    const r = G.unstash(id, x, y);
    if (r.ok) {
      changed();
      if (!G.invCount(id)) UI.toast(`${ic('move')} ${tr() ? `Envanterdeki ${LH.L(LH.DEFS[id].name).toLocaleLowerCase('tr')} bitti · sonrakiler altınla` : `No ${LH.L(LH.DEFS[id].name).toLowerCase()} left in the inventory · the next ones cost gold`}`, '', 2200);
    }
    return r;
  };

  // the bar: title and hint in edit mode, the count left while putting pieces down
  UI.editBar = function (bar, sub, ok) {
    if (UI.mode === 'edit') {
      bar.querySelector('.pthumb').style.backgroundImage = `url("${R.thumb('house', 0)}")`;
      bar.querySelector('.ptitle').innerHTML = `${ic('move')} ${T('Edit', 'Düzenle')}`;
      sub.className = 'psub';
      sub.textContent = UI.editArea ? T('Draw an area — everything in it is picked up', 'Alan çiz — içindeki her şey envantere') : T('Tap or drag over pieces to pick them up', 'Toplamak için dokun ya da üstünden sürükle');
      ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = T('Done', 'Bitti');
    } else if (UI.mode === 'place' && !UI.fromInv && !UI.fromPlan && UI.def && G.invCount(UI.def.id)) {
      // the usual build, but pieces are waiting in the inventory: those go first, for free
      const n = G.invCount(UI.def.id);
      bar.querySelector('.ptitle').innerHTML = `${esc(LH.L(UI.def.name))} <span class="inv10n">×${n}</span>`;
      if (!sub.classList.contains('bad')) { const was = UI.def.quick ? ' · ' + sub.textContent : ''; sub.className = 'psub good'; sub.textContent = T('From the inventory, free', 'Envanterden, ücretsiz') + was; }
    } else if (UI.mode === 'place' && UI.fromInv && UI.def) {
      const n = G.invCount(UI.def.id);
      bar.querySelector('.ptitle').innerHTML = `${esc(LH.L(UI.def.name))} <span class="inv10n">×${n}</span>`;
      ok.querySelector('span').textContent = T('Place', 'Yerleştir');
    }
  };

  // the inventory strip
  let sig = '', wasEdit = false;
  function drawTray(force) {
    const on = UI.mode === 'edit' || (UI.mode === 'place' && UI.fromInv);
    tray.hidden = !on; document.body.classList.toggle('edit10', on);
    if (!on) return;
    const inv = G.inv(), groups = new Map();
    for (const o of inv) groups.set(o.id, (groups.get(o.id) || 0) + 1);
    const cur = UI.mode === 'place' && UI.def ? UI.def.id : '';
    const s2 = [...groups].map(([k, v]) => k + v).join() + '|' + cur + '|' + !!UI.editArea + LH.lang;
    if (s2 === sig && !force) return; sig = s2;
    const items = [...groups].sort((a, b) => (LH.DEFS[b[0]].road ? 1 : 0) - (LH.DEFS[a[0]].road ? 1 : 0) || b[1] - a[1]);
    tray.innerHTML = `<div class="hd"><b>${T('Inventory', 'Envanter')}</b><span>${inv.length ? (tr() ? `${inv.length} parça · dokun, yerleştir` : `${inv.length} pieces · tap to place`) : T('empty', 'boş')}</span>
      <span class="seg10"><button type="button" data-a="0" class="${UI.editArea ? '' : 'on'}">${T('Single', 'Tek tek')}</button><button type="button" data-a="1" class="${UI.editArea ? 'on' : ''}">${T('Area', 'Alan')}</button></span></div>
      ${items.length ? `<div class="its">${items.map(([id, n]) => `<button type="button" class="it ${id === cur ? 'on' : ''}" data-id="${id}"><img alt="" src="${R.thumb(id, 0)}"><b>×${n}</b><small>${esc(LH.L(LH.DEFS[id].name))}</small></button>`).join('')}</div>`
        : `<p class="empty">${T('Tap a building or a road, or drag over a street, to pick it up. It waits here until you put it down again.', 'Bir yapıya ya da yola dokun, ya da bir caddenin üstünden sürükle: envantere gelir ve yeniden koyana kadar burada bekler.')}</p>`}`;
  }
  const changed = () => { drawTray(); UI.refreshHUD(); };
  tray.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]');
    if (a) { UI.editArea = a.dataset.a === '1'; K.sfx('tap'); K.haptic('selection'); UI.setMode('edit'); return; }
    const it = e.target.closest('[data-id]'); if (!it) return;
    const def = LH.DEFS[it.dataset.id];
    if (UI.mode === 'place' && UI.def === def) { UI.setMode('edit'); return; }
    K.sfx('select'); K.haptic('light');
    UI.fromInv = true; UI.startPlacing(def);
  });
  UI.modeHooks.push((m) => {
    if (m !== 'edit') { R.editRect = null; a0 = null; }
    if (m === 'idle' && G.inv && LH.state && !LH.state.demo && G.inv().length && wasEdit) UI.toast(`${ic('move')} ${tr() ? `Envanterde ${G.inv().length} parça bekliyor · İnşa › Düzenle` : `${G.inv().length} pieces wait in the inventory · Build › Edit`}`, '', 2600);
    wasEdit = m === 'edit' || (m === 'place' && UI.fromInv);
    drawTray(true);
  });
})();
