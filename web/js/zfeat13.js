/* round-13 features, picked by the user from the design canvas (section 13, items 1–9):
 *  1 Swap: the info sheet's "Swap" puts another building of the same size on the same tiles. You pay the price
 *    of the new one less the refund of the old one; paint carries over.
 *  2 Fill a street: while placing a building, "Fill a street" and a drag along a road lines it with drafts on
 *    both sides (or the side the finger started on); "Build" puts them all down.
 *  3 Nature brush: the first card in Nature. Drag to plant trees, flowers and hedges in a small, middle or big
 *    circle, mixed or one kind.
 *  4 Lock: a lock in the info sheet. A locked building cannot be bulldozed or put away and area tools skip it;
 *    a padlock shows over it while bulldozing, editing or painting. Kept in state.x.lock (uids).
 *  5 Symmetry: while placing, the Symmetry chip mirrors the building across an axis set at the ghost
 *    (vertical, horizontal or four ways); confirming builds every copy.
 *  6 Quick ring: a long press on the map opens a ring of actions around the finger (land or building).
 *    Settings can turn it off (meta.ring13 === false).
 *  7 Area paint: "Paint an area" in a building's paint panel. Draw a rectangle, pick wall and roof, paint all.
 *  8 Neighbourhood colours: each named neighbourhood can have a wall and roof colour; new homes, shops and
 *    workplaces built there come painted (state.x.dpal[name] = { w, r, auto }).
 *  9 Compare: the compare button beside Plan in Build; pick two cards and see them side by side.
 * main.js opens the ring and remembers where a drag started; ui.js and render.js have small hooks. */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n), tr = () => LH.lang === 'tr';
  const T = (a, b) => (tr() ? b : a), fmt = (n) => LH.fmt(n), coin = '<span class="coin"></span>', D = LH.DEFS;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const S = () => LH.state;
  const X = () => { const st = LH.state; st.x = st.x || {}; return st.x; };
  const nm = (id) => esc(LH.L(D[id].name));
  const paintable = (d) => ['homes', 'shops', 'services', 'industry'].includes(d.cat) && d.tab !== 'landmark';
  const WALLS = () => (LH.life && LH.life.WALLS) || [], ROOFS = () => (LH.life && LH.life.ROOFS) || [];
  const isRoad = (b) => !!(b && (D[b.id].road || D[b.id].cat === 'roads'));
  R.overlayHooks = R.overlayHooks || [];
  const bar = () => document.getElementById('pbar');
  const tray = (id) => { const el = document.createElement('div'); el.id = id; el.className = 'ui glass tray13'; el.hidden = true; document.body.appendChild(el); return el; };
  const swl = (cols, on, key) => cols.map((c) => `<button type="button" class="sw ${c === on ? 'on' : ''}" data-${key}="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');

  // ===================================================================================================
  // 4 · Lock
  // ===================================================================================================
  const locks = () => { const x = X(); return (x.lock = x.lock || []); };
  const isLocked = (b) => !!(b && LH.state && LH.state.x && LH.state.x.lock && LH.state.x.lock.includes(b.uid));
  UI.isLocked = isLocked;
  const lockable = (d) => !d.road && d.cat !== 'roads' && !d.quick && !d.tool;
  function setLock(b, on) { const l = locks(), i = l.indexOf(b.uid); if (on && i < 0) l.push(b.uid); if (!on && i >= 0) l.splice(i, 1); G.save(); }
  let lockT = 0;
  function lockMsg() {
    if (performance.now() - lockT < 1400) return; lockT = performance.now();
    K.sfx('error'); K.haptic('light');
    UI.toast(`${ic('lock')} ${T('Locked — unlock it in its info first', 'Kilitli — önce bilgi sayfasından kilidi aç')}`, 'bad', 1900);
  }
  const _dem = G.demolish;
  G.demolish = function (b) { if (isLocked(b)) { lockMsg(); return 0; } return _dem.apply(this, arguments); };
  const _stash = G.stash;
  G.stash = function (b) { if (isLocked(b)) return { ok: false, reason: 'locked13' }; return _stash.apply(this, arguments); };
  const _editTap = UI.editTap;
  UI.editTap = function (x, y, sx, sy) { const b = G.at(x, y); if (b && isLocked(b)) { lockMsg(); return; } return _editTap.apply(this, arguments); };
  G.hooks.load.push(() => { const st = LH.state; if (st && st.x && st.x.lock) st.x.lock = st.x.lock.filter((u) => st.byUid.has(u)); });

  // the info sheet: Swap, and the lock
  const swappable = (b) => { const d = D[b.id]; return paintable(d) && !d.unique && !(b.bt > 0); };
  UI.infoHooks.push((b, def) => {
    if (!lockable(def)) return '';
    const on = isLocked(b), sw = swappable(b);
    return `<div class="ex13">${sw ? `<button class="btn" data-swap13>${ic('layers')}<span>${T('Swap', 'Değiştir')}</span></button>` : ''}
      <button class="btn lk ${on ? 'on' : ''}" data-lock13>${ic('lock')}<span>${on ? T('Locked', 'Kilitli') : T('Lock', 'Kilitle')}</span></button></div>
      ${on ? `<p class="lkn13">${T('It cannot be bulldozed or put away, and area tools skip it.', 'Yıkılamaz, envantere alınamaz, alan seçimlerinde atlanır.')}</p>` : ''}`;
  });
  UI.infoWire.push((body, b) => {
    const lk = body.querySelector('[data-lock13]');
    if (lk) lk.onclick = () => { const on = !isLocked(b); setLock(b, on); K.sfx('tap'); K.haptic('medium'); UI.toast(`${ic('lock')} ${on ? T('Locked', 'Kilitlendi') : T('Unlocked', 'Kilit açıldı')}`, on ? 'good' : '', 1400); UI.rerender(); };
    const sw = body.querySelector('[data-swap13]');
    if (sw) sw.onclick = () => { K.sfx('open'); UI.openSheet('swap13', b); };
    if (isLocked(b)) {
      // these run before ui.js sets its own handlers on the same buttons, so they win
      for (const sel of ['[data-del]', '[data-away]']) { const el = body.querySelector(sel); if (el) { el.classList.add('lk13'); el.addEventListener('click', (e) => { e.stopImmediatePropagation(); lockMsg(); }); } }
    }
  });

  // ===================================================================================================
  // 1 · Swap
  // ===================================================================================================
  const SWCATS = ['homes', 'shops', 'industry', 'services'];
  function swapOptions(b) {
    const def = D[b.id];
    return LH.DEF_LIST.filter((d) => d.id !== b.id && d.size === def.size && paintable(d) && !d.unique && !d.tool && G.unlocked(d) && !(G.banned && G.banned(d)))
      .filter((d) => G.canPlace(d.id, b.x, b.y, b).ok);
  }
  UI.RENDERERS.swap13 = function (body, b) {
    const st = S();
    if (!st.byUid.has(b.uid)) { UI.closeSheet(true); return; }
    const all = swapOptions(b), cats = SWCATS.filter((c) => all.some((d) => d.cat === c));
    if (!UI.swapCat || !cats.includes(UI.swapCat)) UI.swapCat = cats.includes(D[b.id].cat) ? D[b.id].cat : cats[0];
    const list = all.filter((d) => d.cat === UI.swapCat).sort((a, c) => a.stage - c.stage || a.cost - c.cost);
    if (!list.some((d) => d.id === UI.swapPick)) UI.swapPick = list[0] && list[0].id;
    const rf = G.refundOf(b), net = (d) => G.costOf(d) - rf;
    const money = (n) => (n >= 0 ? `${T('pay', 'fark')} ${coin}${fmt(n)}` : `${coin}+${fmt(-n)} ${T('back', 'geri')}`);
    const pk = UI.swapPick && D[UI.swapPick];
    body.innerHTML = `<div class="sh-head"><h2>${T('Swap for…', 'Yerine ne gelsin?')}<small>${nm(b.id)} · ${D[b.id].size}×${D[b.id].size} · ${T('same tiles', 'aynı kareye')}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      ${pk ? `<div class="ba13"><img alt="" src="${R.thumb(b.id, b.lv || 0, 0, b.paint)}">${ic('chev')}<img alt="" src="${R.thumb(pk.id, 0, 0, paintable(pk) ? b.paint : null)}"></div>` : ''}
      ${cats.length > 1 ? `<div class="seg13">${cats.map((c) => `<button data-sc="${c}" class="${c === UI.swapCat ? 'on' : ''}">${esc(LH.L(LH.CATS.find((x) => x.id === c).name))}</button>`).join('')}</div>` : ''}
      ${list.length ? `<div class="opt13">${list.map((d) => `<button data-sp="${d.id}" class="${d.id === UI.swapPick ? 'on' : ''} ${st.gold < net(d) ? 'poor' : ''}"><img alt="" src="${R.thumb(d.id, 0)}"><b>${nm(d.id)}</b><small>${money(net(d))}</small></button>`).join('')}</div>`
        : `<p class="note12">${T('Nothing of this size fits here yet.', 'Bu boyda buraya uyan başka bir yapı henüz yok.')}</p>`}
      <p class="note12">${T(`The old building's refund (${coin}${fmt(rf)}) is taken off the price. Roads stay, paint carries over; no need to bulldoze first.`, `Eski yapının iade parası (${coin}${fmt(rf)}) fiyattan düşülür. Yol yerinde kalır, boya taşınır; önce yıkmana gerek yok.`)}</p>
      ${pk ? `<button class="btn primary wide13" data-go13 ${st.gold < net(pk) ? 'disabled' : ''}>${ic('check')}${T('Swap', 'Değiştir')} · ${money(net(pk))}</button>` : ''}`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const c = e.target.closest('[data-sc]'); if (c) { UI.swapCat = c.dataset.sc; K.sfx('tap'); UI.rerender(); return; }
      const p = e.target.closest('[data-sp]'); if (p) { UI.swapPick = p.dataset.sp; K.sfx('tap'); K.haptic('selection'); UI.rerender(); return; }
      if (e.target.closest('[data-go13]')) doSwap(b, D[UI.swapPick]);
    };
  };
  function doSwap(b, d) {
    const st = S(), rf = G.refundOf(b);
    if (!st.byUid.has(b.uid) || !G.canPlace(d.id, b.x, b.y, b).ok) { K.sfx('error'); UI.toast(LH.t('occupied'), 'bad'); return; }
    if (st.gold + rf < G.costOf(d)) { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad'); return; }
    const x = b.x, y = b.y, pt = b.paint, was = b.id;
    _dem(b);
    const r = G.place(d.id, x, y);
    if (!r || !r.ok) { K.sfx('error'); UI.toast(LH.t((r && r.reason) || 'occupied'), 'bad'); UI.closeSheet(true); return; }
    if (pt && r.b) r.b.paint = Object.assign({}, pt);
    K.sfx('build'); K.haptic('medium');
    R.floater(x, y, '⇄', '#4a6f53');
    UI.toast(`${ic('layers')} ${nm(was)} → ${nm(d.id)}`, 'good', 2000);
    UI.refreshHUD(); R.selected = r.b || null; UI.closeSheet(true);
  }

  // ===================================================================================================
  // the chips above the bar while placing: Symmetry and Fill a street
  // ===================================================================================================
  const pt13 = document.createElement('div'); pt13.id = 'pt13'; pt13.hidden = true; document.body.appendChild(pt13);
  const symOK = () => UI.mode === 'place' && UI.def && !UI.def.quick && !UI.def.unique && !UI.def.road && !UI.fromInv && !UI.fromPlan;
  const rowOK = () => symOK() && UI.def.size <= 3 && ['homes', 'shops', 'industry', 'services'].includes(UI.def.cat);
  const SYMN = () => [T('Off', 'Kapalı'), T('Vertical', 'Dikey'), T('Horizontal', 'Yatay'), T('4 ways', '4 yön')];
  function drawChips() {
    const on = symOK();
    pt13.hidden = !on; if (!on) return;
    pt13.innerHTML = `<button class="${UI.sym13 ? 'on' : ''}" data-sym>${ic('layers')}<span>${T('Symmetry', 'Simetri')}: <b>${SYMN()[UI.sym13 || 0]}</b></span></button>
      ${rowOK() ? `<button data-row>${ic('road')}<span>${T('Fill a street', 'Sokak doldur')}</span></button>` : ''}`;
    K.hydrateIcons(pt13);
  }
  pt13.addEventListener('click', (e) => {
    if (e.target.closest('[data-sym]')) {
      const g = R.ghost;
      if (!UI.sym13 && g && g.x != null) UI.symAxis = [g.x + g.def.size / 2, g.y + g.def.size / 2];
      UI.sym13 = ((UI.sym13 || 0) + 1) % 4;
      K.sfx('tap'); K.haptic('selection');
      if (UI.sym13 === 1) UI.toast(`${ic('layers')} ${T('The axis is where the building stands now; turn it off and on to move it', 'Eksen yapının şu anki yerinde; taşımak için kapatıp yeniden aç')}`, '', 2600);
      symDrafts(); drawChips(); return;
    }
    if (e.target.closest('[data-row]')) { K.sfx('select'); K.haptic('light'); row.def = UI.def; UI.sym13 = 0; UI.setMode('row'); }
  });

  // ===================================================================================================
  // 5 · Symmetry
  // ===================================================================================================
  UI.sym13 = 0; UI.symAxis = null;
  function mirrors(def, x, y) {
    if (!UI.sym13 || !UI.symAxis) return [];
    const s = def.size, [au, av] = UI.symAxis, mx = Math.round(2 * au - x - s), my = Math.round(2 * av - y - s);
    const c = UI.sym13 === 1 ? [[mx, y]] : UI.sym13 === 2 ? [[x, my]] : [[mx, y], [x, my], [mx, my]];
    const out = [], seen = new Set([x + ',' + y]);
    const ov = (a, b) => a[0] < b[0] + s && b[0] < a[0] + s && a[1] < b[1] + s && b[1] < a[1] + s;
    for (const p of c) { const k = p.join(); if (seen.has(k) || ov(p, [x, y]) || out.some((q) => ov(p, q))) continue; seen.add(k); out.push(p); }
    return out;
  }
  function symDrafts() {
    const g = R.ghost;
    if (UI.mode !== 'place' || !UI.sym13 || !g || g.x == null || !symOK()) { if (UI.mode !== 'row') R.drafts13 = null; return; }
    R.drafts13 = mirrors(g.def, g.x, g.y).map(([x, y]) => { const c = G.canPlace(g.def.id, x, y); return { id: g.def.id, x, y, col: 'purple', bad: !c.ok && c.reason !== 'tooPoor' }; });
  }
  UI.afterPlace = function (def, x, y) {
    if (!UI.sym13 || !symOK()) return;
    let n = 0;
    for (const [mx, my] of mirrors(def, x, y)) { const r = G.place(def.id, mx, my); if (r && r.ok) { n++; R.floater(mx, my, '⇋', '#7b62b3'); } }
    if (n) UI.toast(`${ic('layers')} ${T(`+${n} mirrored`, `+${n} ayna kopya`)}`, 'good', 1400);
  };
  R.overlayHooks.push((ctx, O) => {
    if (UI.mode !== 'place' || !UI.sym13 || !UI.symAxis) return;
    const [au, av] = UI.symAxis, z = O.cam.z, L = 14;
    ctx.save(); ctx.setLineDash([10 / z, 7 / z]); ctx.strokeStyle = 'rgba(123,98,179,0.9)'; ctx.lineWidth = 2.4 / z; ctx.lineCap = 'round';
    const seg = (a, b) => { const p = O.P(a[0], a[1], 0), q = O.P(b[0], b[1], 0); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
    if (UI.sym13 === 1 || UI.sym13 === 3) seg([au, av - L], [au, av + L]);
    if (UI.sym13 === 2 || UI.sym13 === 3) seg([au - L, av], [au + L, av]);
    ctx.restore();
  });

  // ===================================================================================================
  // 2 · Fill a street
  // ===================================================================================================
  const row = { def: null, path: [], side: 1, both: true, drafts: [], cost: 0 };
  const roadAt = (x, y) => isRoad(G.at(x, y));
  // the price of the n-th next copy, as G.costOf would ask once the ones before it stand
  function costNext(def, k) {
    const g = G.costGrowth(def); if (!g) return def.cost;
    const n = (S().own[def.id] || 0) + G.invCount(def.id) + k;
    return n > 2 ? Math.round((def.cost * Math.pow(1 + g, n - 2)) / 5) * 5 : def.cost;
  }
  function rowPlan() {
    const def = row.def, s = def.size, P = row.path, out = [];
    const ov = (a, b) => a.x < b.x + s && b.x < a.x + s && a.y < b.y + s && b.y < a.y + s;
    let cost = 0;
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i], a = P[i - 1] || P[i], b = P[i + 1] || P[i];
      let horiz = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
      if (a === b) horiz = roadAt(x - 1, y) || roadAt(x + 1, y) || !(roadAt(x, y - 1) || roadAt(x, y + 1));
      const sides = row.both ? [1, -1] : [row.side];
      for (const sd of sides) {
        const c = horiz ? { x, y: sd > 0 ? y + 1 : y - s } : { x: sd > 0 ? x + 1 : x - s, y };
        if (out.some((o) => ov(o, c))) continue;
        const k = G.canPlace(def.id, c.x, c.y);
        if (!k.ok && k.reason !== 'tooPoor') continue;
        cost += costNext(def, out.length) + (k.clear || 0);
        out.push({ id: def.id, x: c.x, y: c.y, n: out.length + 1 });
      }
    }
    row.drafts = out; row.cost = cost; R.drafts13 = out.length ? out : null;
  }
  function rowPaint(x, y, first) {
    if (first) {
      row.path = [];
      const f = UI.paintStartF;
      if (f && roadAt(x, y)) { // the side of the road the finger started on
        const horiz = roadAt(x - 1, y) || roadAt(x + 1, y) || !(roadAt(x, y - 1) || roadAt(x, y + 1));
        const off = horiz ? f[1] - (y + 0.5) : f[0] - (x + 0.5);
        row.side = off < 0 ? -1 : 1;
      }
    }
    if (!roadAt(x, y)) return false;
    const last = row.path[row.path.length - 1];
    if (last && last[0] === x && last[1] === y) return false;
    if (row.path.some((p) => p[0] === x && p[1] === y)) return false;
    if (row.path.length >= 60) return false;
    row.path.push([x, y]); rowPlan(); UI.updateBar(); if (!first) K.haptic('selection');
    return false;
  }
  function rowBuild() {
    if (!row.drafts.length) { UI.setMode('idle'); return; }
    let n = 0, poor = false;
    for (const p of row.drafts) { const r = G.place(p.id, p.x, p.y); if (r && r.ok) n++; else if (r && r.reason === 'tooPoor') { poor = true; break; } }
    if (n) { K.sfx('build'); K.haptic('medium'); UI.toast(`${ic('home')} ${T(`${n} × ${LH.L(row.def.name)} built${poor ? ' · out of gold' : ''}`, `${n} ${LH.L(row.def.name).toLocaleLowerCase('tr-TR')} kuruldu${poor ? ' · altın bitti' : ''}`)}`, 'good', 2200); }
    else { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad'); }
    row.path = []; row.drafts = []; R.drafts13 = null; UI.refreshHUD(); UI.updateBar();
  }

  // ===================================================================================================
  // 3 · Nature brush
  // ===================================================================================================
  const brush = { size: 2, kind: 'mix', seen: null, n: 0, at: null, seed: 1, poor: false };
  const BRUSH_IDS = ['tree', 'pine', 'maple', 'cherry', 'willow', 'palm', 'bush', 'flowers'];
  const brushKinds = () => BRUSH_IDS.filter((id) => D[id] && G.unlocked(D[id]));
  const brushTray = tray('brush13');
  function drawBrushTray() {
    const on = UI.mode === 'brush'; brushTray.hidden = !on; if (!on) return;
    const ks = brushKinds();
    brushTray.innerHTML = `<div class="its">${[['mix', 'cherry'], ...ks.map((k) => [k, k])].map(([k, th]) => `<button type="button" data-bk="${k}" class="${brush.kind === k ? 'on' : ''}"><img alt="" src="${R.thumb(th, 0)}"><small>${k === 'mix' ? T('Mixed', 'Karışık') : nm(k)}</small></button>`).join('')}</div>`;
  }
  brushTray.addEventListener('click', (e) => { const b = e.target.closest('[data-bk]'); if (!b) return; brush.kind = b.dataset.bk; K.sfx('tap'); K.haptic('selection'); drawBrushTray(); });
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function brushPaint(x, y, first) {
    if (first) { brush.seen = new Set(); brush.seed = (Math.random() * 1e6) | 0; brush.poor = false; }
    brush.at = [x, y];
    const r = brush.size, st = S(), W = LH.world, ks = brushKinds(), mixList = ks.filter((k) => k !== 'palm' && k !== 'willow');
    let n = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r + r * 0.6) continue;
      const tx = x + i, ty = y + j, key = tx + ',' + ty;
      if (brush.seen.has(key)) continue; brush.seen.add(key);
      if (hash(tx, ty, brush.seed) > 0.42) continue;
      if (G.at(tx, ty)) continue;
      const tl = W.tile(tx, ty); if (tl.nat && !st.cleared.has(key)) continue; // a wild tree stands there already
      const pick = brush.kind === 'mix' ? (mixList.length ? mixList : ks)[Math.floor(hash(ty, tx, brush.seed + 7) * (mixList.length || ks.length))] : brush.kind;
      if (!pick) continue;
      const c = G.canPlace(pick, tx, ty);
      if (!c.ok) { if (c.reason === 'tooPoor') brush.poor = true; continue; }
      const res = G.place(pick, tx, ty); if (res && res.ok) n++;
    }
    if (n) { brush.n += n; K.sfx('plant'); K.haptic('light'); UI.refreshHUD(); UI.updateBar(); }
    else if (brush.poor && first) { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad', 1400); }
    return n > 0;
  }
  R.overlayHooks.push((ctx, O) => {
    if (UI.mode !== 'brush' || !brush.at) return;
    const [x, y] = brush.at, r = brush.size + 0.5, z = O.cam.z;
    ctx.save(); ctx.beginPath();
    for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2, p = O.P(x + 0.5 + Math.cos(a) * r, y + 0.5 + Math.sin(a) * r, 0); if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
    ctx.closePath(); ctx.fillStyle = 'rgba(74,140,90,0.10)'; ctx.fill(); ctx.setLineDash([8 / z, 5 / z]); ctx.strokeStyle = 'rgba(74,140,90,0.95)'; ctx.lineWidth = 2.2 / z; ctx.stroke(); ctx.restore();
  });
  const brushCard = () => `<button class="card brush13" data-brush13><div class="th"><img alt="" src="${R.thumb('pine', 0)}"><img alt="" src="${R.thumb('cherry', 0)}"><img alt="" src="${R.thumb('flowers', 0)}"></div>
    <div class="bd"><b>${T('Nature brush', 'Doğa fırçası')}</b><p>${T('Drag to plant trees, flowers and hedges in one go.', 'Sürükle: ağaç, çiçek ve çalı tek seferde dikilsin.')}</p><span class="stat c11"><span class="h">${ic('leaf')}${T('3 sizes', '3 boy')}</span></span><span class="cost tool13">${ic('leaf')}${T('Brush', 'Fırça')}</span></div></button>`;

  // ===================================================================================================
  // 7 · Area paint
  // ===================================================================================================
  const ap = { w: null, r: null, a0: null };
  const apTray = tray('ap13');
  function apInside() {
    const rc = R.apRect13; if (!rc) return [];
    const [x0, y0, x1, y1] = rc;
    return S().blist.filter((b) => { const d = D[b.id], s = d.size; return paintable(d) && b.x <= x1 && b.x + s - 1 >= x0 && b.y <= y1 && b.y + s - 1 >= y0; });
  }
  function drawApTray() {
    const on = UI.mode === 'apaint'; apTray.hidden = !on; if (!on) return;
    apTray.innerHTML = `<div class="rw"><small>${T('Walls', 'Duvar')}</small><div class="sws">${swl(WALLS(), ap.w, 'aw')}</div></div><div class="rw"><small>${T('Roofs', 'Çatı')}</small><div class="sws">${swl(ROOFS(), ap.r, 'ar')}</div></div>`;
  }
  apTray.addEventListener('click', (e) => {
    const w = e.target.closest('[data-aw]'), r = e.target.closest('[data-ar]');
    if (w) ap.w = ap.w === w.dataset.aw ? null : w.dataset.aw;
    else if (r) ap.r = ap.r === r.dataset.ar ? null : r.dataset.ar;
    else return;
    K.sfx('tap'); K.haptic('selection'); drawApTray(); UI.updateBar();
  });
  function apPaint(x, y, first) {
    if (first || !ap.a0) ap.a0 = [x, y];
    const r = [Math.min(ap.a0[0], x), Math.min(ap.a0[1], y), Math.max(ap.a0[0], x), Math.max(ap.a0[1], y)];
    if (r[2] - r[0] > 40 || r[3] - r[1] > 40) return false;
    const o = R.apRect13;
    if (!o || o.join() !== r.join()) { R.apRect13 = r; UI.updateBar(); if (!first) K.haptic('selection'); }
    return false;
  }
  function apApply() {
    const list = apInside();
    if (!R.apRect13) { UI.setMode('idle'); return; }
    if (!list.length || (!ap.w && !ap.r)) { K.sfx('error'); UI.toast(!list.length ? T('No buildings to paint in there', 'Orada boyanacak yapı yok') : T('Pick a colour first', 'Önce bir renk seç'), 'bad', 1500); return; }
    for (const b of list) { const p = Object.assign({}, b.paint || {}); if (ap.w) p.w = ap.w; if (ap.r) p.r = ap.r; b.paint = p; }
    G.save(); K.sfx('upgrade'); K.haptic('medium');
    UI.toast(`${ic('pen')} ${T(`${list.length} buildings painted`, `${list.length} yapı boyandı`)}`, 'good', 1800);
    R.apRect13 = null; UI.updateBar();
  }
  R.overlayHooks.push((ctx, O) => {
    if (UI.mode !== 'apaint' || !R.apRect13) return;
    const [x0, y0, x1, y1] = R.apRect13, z = O.cam.z, path = new Path2D();
    O.addQuad(path, [[x0, y0], [x1 + 1, y0], [x1 + 1, y1 + 1], [x0, y1 + 1]]);
    ctx.fillStyle = 'rgba(90,150,210,0.14)'; ctx.fill(path);
    ctx.setLineDash([8 / z, 6 / z]); ctx.strokeStyle = 'rgba(60,120,190,0.95)'; ctx.lineWidth = 2.2 / z; ctx.stroke(path); ctx.setLineDash([]);
    for (const b of apInside()) O.footprint(b.x, b.y, D[b.id].size, 'rgba(60,120,190,0.22)', 'rgba(60,120,190,0.8)');
  });
  // the paint panel of a building gets an "area" button
  UI.infoWire.push((body, b) => {
    const pd = body.querySelector('details.paint'); if (!pd || pd.querySelector('[data-ap13]')) return;
    pd.insertAdjacentHTML('beforeend', `<button class="btn ap13b" data-ap13>${ic('layers')}${T('Paint an area', 'Alanı boya')}</button>`); K.hydrateIcons(pd);
    pd.querySelector('[data-ap13]').onclick = () => { ap.w = (b.paint && b.paint.w) || WALLS()[4]; ap.r = (b.paint && b.paint.r) || ROOFS()[6]; K.sfx('select'); UI.closeSheet(true); R.selected = null; UI.setMode('apaint'); };
  });

  // ===================================================================================================
  // the bar, the hooks ui.js asks, and leaving the modes
  // ===================================================================================================
  const prevBar = UI.editBar;
  UI.editBar = function (b, sub, ok) {
    if (prevBar) prevBar(b, sub, ok);
    const m = UI.mode, th = b.querySelector('.pthumb'), title = b.querySelector('.ptitle');
    b.classList.toggle('m13', m === 'row' || m === 'brush' || m === 'apaint'); b.classList.toggle('br13', m === 'brush');
    if (m === 'bulldoze' && UI.bdTarget && isLocked(UI.bdTarget)) { sub.className = 'psub bad'; sub.innerHTML = `${ic('lock')} ${T('Locked — unlock it in its info', 'Kilitli — bilgi sayfasından kilidi aç')}`; ok.disabled = true; }
    if (m === 'row' && row.def) {
      th.style.backgroundImage = `url("${R.thumb(row.def.id, 0)}")`;
      title.innerHTML = row.drafts.length ? `${row.drafts.length} ${nm(row.def.id)} · ${coin}${fmt(row.cost)}` : T('Fill a street', 'Sokak doldur');
      sub.className = 'psub' + (row.cost > S().gold ? ' bad' : '');
      sub.innerHTML = `<span class="seg12"><button type="button" data-rs="2" class="${row.both ? 'on' : ''}">${T('Both sides', 'İki yan')}</button><button type="button" data-rs="1" class="${row.both ? '' : 'on'}">${T('One side', 'Tek yan')}</button></span>${row.drafts.length ? '' : T('Drag along a road', 'Yolun üstünde sürükle')}`;
      ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = row.drafts.length ? T('Build', 'Kur') : T('Done', 'Bitti');
    }
    if (m === 'brush') {
      th.style.backgroundImage = `url("${R.thumb('tree', 0)}")`;
      title.innerHTML = `${T('Nature brush', 'Doğa fırçası')}${brush.n ? ` · <span class="n13">${T(`${brush.n} planted`, `${brush.n} dikildi`)}</span>` : ''}`;
      sub.className = 'psub';
      sub.innerHTML = `<span class="seg12">${[[1, T('Small', 'Küçük')], [2, T('Medium', 'Orta')], [3, T('Big', 'Büyük')]].map(([k, l]) => `<button type="button" data-bs="${k}" class="${brush.size === k ? 'on' : ''}">${l}</button>`).join('')}</span>`;
      ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = T('Done', 'Bitti');
    }
    if (m === 'apaint') {
      const n = apInside().length;
      th.style.backgroundImage = `url("${R.thumb('house', 0, 0, { w: ap.w, r: ap.r })}")`;
      title.innerHTML = R.apRect13 ? `${T('Paint', 'Boya')} · ${T(`${n} buildings`, `${n} yapı`)}` : T('Paint an area', 'Alanı boya');
      sub.className = 'psub'; sub.textContent = R.apRect13 ? T('Pick the colours, then Paint', 'Renkleri seç, sonra Boya') : T('Drag over the map to draw an area', 'Haritada sürükleyerek alan çiz');
      ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = R.apRect13 ? T('Paint', 'Boya') : T('Done', 'Bitti');
    }
    symDrafts(); drawChips();
  };
  bar().addEventListener('click', (e) => {
    const rs = e.target.closest('[data-rs]'), bs = e.target.closest('[data-bs]');
    if (rs) { e.stopPropagation(); row.both = rs.dataset.rs === '2'; if (row.path.length) rowPlan(); K.sfx('tap'); K.haptic('selection'); UI.updateBar(); }
    if (bs) { e.stopPropagation(); brush.size = +bs.dataset.bs; K.sfx('tap'); K.haptic('selection'); UI.updateBar(); }
  });
  UI.paintHook = function (x, y, first) {
    if (UI.mode === 'row') return rowPaint(x, y, first);
    if (UI.mode === 'brush') return brushPaint(x, y, first);
    if (UI.mode === 'apaint') return apPaint(x, y, first);
    return undefined;
  };
  UI.modeTap = function (x, y) {
    if (UI.mode === 'brush') { brushPaint(x, y, true); brush.at = null; return true; }
    if (UI.mode === 'row') { UI.toast(T('Drag along a road', 'Yolun üstünde sürükle'), '', 1400); return true; }
    if (UI.mode === 'apaint') { UI.toast(T('Drag to draw an area', 'Alan çizmek için sürükle'), '', 1400); return true; }
    if (UI.mode === 'bulldoze') { const b = G.at(x, y); if (b && isLocked(b)) { UI.bdTarget = b; R.highlight = b; UI.updateBar(); lockMsg(); return true; } }
    return false;
  };
  UI.okHook = function () {
    if (UI.mode === 'row') { rowBuild(); return true; }
    if (UI.mode === 'brush') { UI.setMode('idle'); return true; }
    if (UI.mode === 'apaint') { apApply(); return true; }
    if (UI.mode === 'bulldoze' && UI.bdTarget && isLocked(UI.bdTarget)) { lockMsg(); return true; }
    return false;
  };
  const prevEnd = UI.paintEnd;
  UI.paintEnd = function () {
    if (UI.mode === 'brush') { brush.at = null; return; }
    if (UI.mode === 'apaint') { ap.a0 = null; return; }
    if (UI.mode === 'row') return;
    if (prevEnd) prevEnd();
  };
  UI.modeHooks.push((m) => {
    if (m !== 'row') { row.path = []; row.drafts = []; }
    if (m !== 'place' && m !== 'row') R.drafts13 = null;
    if (m === 'idle') UI.sym13 = 0;
    if (m !== 'brush') { brush.at = null; brush.n = 0; }
    if (m !== 'apaint') { R.apRect13 = null; ap.a0 = null; }
    drawBrushTray(); drawApTray(); drawChips();
  });
  G.hooks.load.push(() => { R.drafts13 = null; R.apRect13 = null; UI.sym13 = 0; });

  // the padlocks while bulldozing, editing or painting, and over the selected building
  R.overlayHooks.push((ctx, O) => {
    const st = S(); if (!st || !st.x || !st.x.lock || !st.x.lock.length || O.cam.z < 0.3) return;
    const all = UI.mode === 'bulldoze' || UI.mode === 'edit' || UI.mode === 'apaint';
    const z = O.cam.z, r = 10 / z;
    for (const u of st.x.lock) {
      const b = st.byUid.get(u); if (!b || (!all && R.selected !== b)) continue;
      const s = D[b.id].size, [cx, cy0] = O.P(b.x + s / 2, b.y + s / 2, 0), cy = cy0 - 10 - s * 14;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.arc(cx, cy + 1.5 / z, r + 0.6 / z, 0, 7); ctx.fill();
      ctx.fillStyle = '#2b2d2a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8 / z; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(cx - 4.2 / z, cy - 0.8 / z, 8.4 / z, 6.2 / z, 1.4 / z); ctx.fill();
      ctx.lineWidth = 1.7 / z; ctx.beginPath(); ctx.arc(cx, cy - 1.2 / z, 2.8 / z, Math.PI, 0); ctx.stroke();
    }
  });

  // ===================================================================================================
  // 6 · Quick ring
  // ===================================================================================================
  const ring = document.createElement('div'); ring.id = 'ring13'; ring.hidden = true; document.body.appendChild(ring);
  let RG = null; // { items: [{ el, run }], hover }
  const ringOn = () => G.meta().ring13 !== false;
  UI.ringOpen = function (sx, sy) {
    if (!ringOn() || UI.sheet || !LH.state || LH.state.demo || R.menuMode || document.body.classList.contains('menu')) return false;
    const [x, y] = R.screenToTile(sx, sy), st = S();
    let b = G.at(x, y); const pb = b && G.subAt && G.subAt(x, y); if (pb && R.pickPair) b = R.pickPair(b, pb, sx, sy);
    const items = [];
    const add = (label, inner, cls, run) => items.push({ label, inner, cls, run });
    let head;
    if (b) {
      const d = D[b.id], lk = isLocked(b), up = G.upgradeCost(b);
      head = `${nm(b.id)}${d.lv.length > 1 ? ` · ${T('level', 'seviye')} ${(b.lv || 0) + 1}` : ''}`;
      if (!isRoad(b) && !d.quick) {
        if (up != null) add(T('Upgrade', 'Geliştir'), ic('up'), 'green', () => { if (G.upgrade(b)) { K.sfx('upgrade'); K.haptic('medium'); UI.refreshHUD(); } else { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad'); } });
        if (paintable(d)) add(T('Paint', 'Boya'), ic('pen'), '', () => { UI.paintOpen = true; R.selected = b; UI.openSheet('info', b); });
      }
      add(T('Move', 'Taşı'), ic('move'), 'blue', () => { UI.moving = b; UI.setMode('move'); UI.setGhost(b.x, b.y); R.selected = null; });
      if (lockable(d)) add(lk ? T('Unlock', 'Kilidi aç') : T('Lock', 'Kilitle'), ic('lock'), lk ? 'dark' : '', () => { setLock(b, !lk); K.sfx('tap'); UI.toast(`${ic('lock')} ${!lk ? T('Locked', 'Kilitlendi') : T('Unlocked', 'Kilit açıldı')}`, !lk ? 'good' : '', 1300); });
      add(T('Info', 'Bilgi'), ic('info'), '', () => { R.selected = b; UI.openSheet('info', b); });
      add(T('Bulldoze', 'Yık'), ic('trash'), 'red', () => { if (lk) { lockMsg(); return; } UI.setMode('bulldoze'); UI.bdTarget = b; R.highlight = b; UI.updateBar(); });
    } else {
      if (!LH.world.unlockedAt(x, y)) return false;
      const rec = (G.meta().recent || []).map((i) => D[i]).find((d) => d && G.unlocked(d) && !(d.unique && st.blist.some((q) => q.id === d.id)));
      head = T('Empty land', 'Boş arazi');
      if (rec) add(`${T('Last', 'Son')}: ${nm(rec.id)}`, `<img alt="" src="${R.thumb(rec.id, 0)}">`, '', () => { UI.startPlacing(rec); if (!rec.quick) { const s = rec.size, sp = G.findSpot(rec.id, x - Math.floor(s / 2), y - Math.floor(s / 2)); if (sp) UI.setGhost(sp[0], sp[1]); } });
      add(T('Road', 'Yol çiz'), ic('road'), '', () => UI.startPlacing(D.road));
      add(T('Plant a tree', 'Ağaç dik'), ic('tree'), 'green', () => { const c = G.canPlace('tree', x, y); if (c.ok) { G.place('tree', x, y); K.sfx('plant'); K.haptic('light'); UI.refreshHUD(); } else { K.sfx('error'); UI.toast(LH.t(c.reason), 'bad', 1400); } });
      add(T('Brush', 'Fırça'), ic('leaf'), 'green', () => UI.setMode('brush'));
      add(T('Land', 'Arazi'), ic('map'), '', () => UI.setMode('land'));
      add(T('Build', 'İnşa'), ic('cube'), 'blue', () => UI.openSheet('build'));
    }
    const [W, H] = R.size(), cx = Math.max(96, Math.min(W - 96, sx)), cy = Math.max(170, Math.min(H - 160, sy)), rad = 90;
    ring.innerHTML = `<div class="dim"></div><div class="hd" style="left:${cx}px;top:${cy - rad - 62}px">${head}</div><span class="c" style="left:${sx}px;top:${sy}px"></span>` +
      items.map((it, i) => { const a = -Math.PI / 2 + (i / items.length) * Math.PI * 2; return `<button type="button" class="b ${it.cls}" data-i="${i}" style="left:${cx + Math.cos(a) * rad}px;top:${cy + Math.sin(a) * rad}px"><i>${it.inner}</i><em>${it.label}</em></button>`; }).join('');
    K.hydrateIcons(ring);
    RG = { items: items.map((it, i) => Object.assign(it, { el: ring.querySelector(`[data-i="${i}"]`) })), hover: null, moved: false, x0: sx, y0: sy };
    ring.hidden = false; requestAnimationFrame(() => ring.classList.add('on'));
    K.haptic('medium'); K.sfx('open');
    return true;
  };
  function ringClose() { ring.classList.remove('on'); ring.hidden = true; ring.innerHTML = ''; RG = null; }
  function ringRun(it) { ringClose(); K.sfx('select'); K.haptic('light'); try { it.run(); } catch (e) { console.error(e); } }
  UI.ringMove = function (x, y) {
    if (!RG) return;
    if (Math.hypot(x - RG.x0, y - RG.y0) > 18) RG.moved = true;
    let best = null, bd = 48;
    for (const it of RG.items) { const r = it.el.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + 26)); if (d < bd) { bd = d; best = it; } }
    if (best !== RG.hover) { RG.items.forEach((it) => it.el.classList.toggle('hv', it === best)); RG.hover = best; if (best) K.haptic('selection'); }
  };
  UI.ringEnd = function (x) {
    if (!RG) return;
    if (x != null && RG.hover) { ringRun(RG.hover); return; }
    if (x == null || RG.moved) { ringClose(); return; }
    // lifted without choosing: the ring stays open for a tap
  };
  ring.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b && RG) { ringRun(RG.items[+b.dataset.i]); return; }
    K.sfx('close'); ringClose();
  });
  UI.modeHooks.push(() => { if (RG) ringClose(); });
  // a switch in Settings
  const prevSettings = UI.RENDERERS.settings;
  UI.RENDERERS.settings = function (body) {
    prevSettings.apply(this, arguments);
    const hp = body.querySelector('[data-hap]'); if (!hp) return;
    const line = hp.closest('.line');
    line.insertAdjacentHTML('afterend', `<div class="line"><span class="k">${T('Long press opens the quick ring', 'Basılı tutunca hızlı çember')}</span><button class="toggle ${ringOn() ? 'on' : ''}" data-ring13></button></div>`);
    body.querySelector('[data-ring13]').onclick = (e) => { const m = G.meta(); m.ring13 = !ringOn() ? true : false; G.saveMeta(); e.currentTarget.classList.toggle('on', ringOn()); K.sfx('tap'); K.haptic('selection'); };
  };

  // ===================================================================================================
  // 8 · Neighbourhood colours
  // ===================================================================================================
  const dpal = () => { const x = X(); return (x.dpal = x.dpal || {}); };
  const distOf = (b) => { const st = S(), d = st.x && st.x.dist; return d ? d[Math.floor(b.x / 12) + ',' + Math.floor(b.y / 12)] || null : null; };
  const _place = G.place;
  G.place = function (id, x, y, opt) {
    const r = _place.apply(this, arguments);
    try {
      if (r && r.ok && r.b && !r.b.paint && paintable(D[id]) && !(opt && opt.quiet)) {
        const n = distOf(r.b), p = n && dpal()[n];
        if (p && p.auto !== false && (p.w || p.r)) { r.b.paint = {}; if (p.w) r.b.paint.w = p.w; if (p.r) r.b.paint.r = p.r; }
      }
    } catch (e) { console.error(e); }
    return r;
  };
  if (R.districtLabels) { const prevLab = R.districtLabels; R.districtLabels = function () { const l = prevLab.apply(this, arguments), p = (S() && S().x && S().x.dpal) || {}; return l.map((d) => Object.assign(d, { pal: p[d.name] || null })); }; }
  const inDist = (name) => S().blist.filter((b) => paintable(D[b.id]) && distOf(b) === name);
  if (UI.RENDERERS.districts) {
    const prevD = UI.RENDERERS.districts;
    UI.RENDERERS.districts = function (body) {
      prevD.apply(this, arguments);
      const list = LH.life.districts(), rows = body.querySelectorAll('.dist');
      rows.forEach((el, i) => {
        const d = list[i]; if (!d) return;
        const p = dpal()[d.name];
        el.insertAdjacentHTML('beforeend', `<button class="dpal13" data-dpal="${esc(d.name)}" aria-label="${T('Colours', 'Renkler')}">${p && (p.w || p.r) ? `<i style="background:${p.w || '#fff'}"></i><i style="background:${p.r || '#fff'}"></i>` : ic('pen')}</button>`);
      });
      K.hydrateIcons(body);
      body.querySelectorAll('[data-dpal]').forEach((el) => (el.onclick = () => { K.sfx('open'); UI.openSheet('hood13', el.dataset.dpal); }));
    };
  }
  UI.RENDERERS.hood13 = function (body, name) {
    const P = dpal()[name] || {}, n = inDist(name).length, pal = { w: P.w, r: P.r };
    const thumbs = ['house', 'apartment', 'cafe'].filter((id) => D[id]).map((id) => `<img alt="" src="${R.thumb(id, 0, 0, pal.w || pal.r ? pal : null)}">`).join('');
    body.innerHTML = `<div class="sh-head"><h2>${esc(name)}<small>${T(`${n} buildings to paint`, `${n} boyanabilir yapı`)}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="pv13">${thumbs}</div>
      <div class="group hd13"><small>${T('Neighbourhood walls', 'Mahalle duvarı')}</small><div class="sws">${swl(WALLS(), P.w, 'hw')}</div><small>${T('Neighbourhood roofs', 'Mahalle çatısı')}</small><div class="sws">${swl(ROOFS(), P.r, 'hr')}</div></div>
      <div class="group pl12"><div class="tg"><span><b>${T('New buildings come in these colours', 'Yeni yapılar bu renkle gelsin')}</b><small>${T('Every home, shop and workplace you build here is painted by itself', 'Buraya kurduğun her ev, dükkan ve işyeri kendiliğinden boyanır')}</small></span><button class="toggle ${P.auto === false ? '' : 'on'}" data-hauto></button></div></div>
      <button class="btn primary wide13" data-hall ${(P.w || P.r) && n ? '' : 'disabled'}>${ic('pen')}${T(`Paint the ${n} that stand now`, `Mevcut ${n} yapıyı da boya`)}</button>
      <div class="pl12b"><button class="btn" data-hback>${ic('map')}${T('Neighbourhoods', 'Mahalleler')}</button>${P.w || P.r ? `<button class="btn" data-hclr>${T('Remove colours', 'Rengi kaldır')}</button>` : ''}</div>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const q = (s) => e.target.closest(s), set = (k, v) => { const o = dpal()[name] = Object.assign({ auto: true }, dpal()[name] || {}); o[k] = o[k] === v ? null : v; G.save(); K.sfx('tap'); K.haptic('selection'); UI.rerender(); };
      const w = q('[data-hw]'), r = q('[data-hr]');
      if (w) return set('w', w.dataset.hw);
      if (r) return set('r', r.dataset.hr);
      if (q('[data-hauto]')) { const o = dpal()[name] = Object.assign({}, dpal()[name] || {}); o.auto = o.auto === false; G.save(); K.sfx('tap'); UI.rerender(); return; }
      if (q('[data-hall]')) { const o = dpal()[name] || {}; let k = 0; for (const b of inDist(name)) { const p = Object.assign({}, b.paint || {}); if (o.w) p.w = o.w; if (o.r) p.r = o.r; b.paint = p; k++; } G.save(); K.sfx('upgrade'); K.haptic('medium'); UI.toast(`${ic('pen')} ${T(`${k} buildings painted`, `${k} yapı boyandı`)}`, 'good', 1800); UI.rerender(); return; }
      if (q('[data-hclr]')) { delete dpal()[name]; G.save(); K.sfx('demolish'); UI.rerender(); return; }
      if (q('[data-hback]')) { K.sfx('tap'); UI.openSheet('districts'); }
    };
  };

  // ===================================================================================================
  // 9 · Compare, and the brush card in Nature
  // ===================================================================================================
  UI.cmpOn = false; UI.cmpSel = [];
  const prevBtn = UI.planBtn;
  UI.planBtn = () => (prevBtn ? prevBtn() : '') + `<button class="cmp13b ${UI.cmpOn ? 'on' : ''}" data-cmp13 aria-label="${T('Compare', 'Karşılaştır')}">${ic('layers')}</button>`;
  const prevBan = UI.planBanner;
  const cmpBanner = () => `<div class="cban13">${ic('layers')}<span><b>${T('Compare', 'Karşılaştır')}</b><small>${UI.cmpSel.length ? UI.cmpSel.map((i) => nm(i)).join(' · ') : T('Tap two cards', 'İki karta dokun')}</small></span><button data-cgo ${UI.cmpSel.length === 2 ? '' : 'disabled'}>${T('Compare', 'Karşılaştır')}${UI.cmpSel.length ? ` · ${UI.cmpSel.length}/2` : ''}</button></div>`;
  UI.planBanner = () => (prevBan ? prevBan() : '') + (UI.cmpOn ? cmpBanner() : '');
  const prevBuild = UI.RENDERERS.build;
  UI.RENDERERS.build = function (body) {
    prevBuild.apply(this, arguments);
    const cb = body.querySelector('[data-cmp13]');
    if (cb) cb.onclick = () => { UI.cmpOn = !UI.cmpOn; if (!UI.cmpOn) UI.cmpSel = []; K.sfx('tap'); K.haptic('selection'); UI.rerender(); };
    wireCban(body);
  };
  function wireCban(body) { const g = body.querySelector('[data-cgo]'); if (g) g.onclick = () => { if (UI.cmpSel.length === 2) { K.sfx('open'); UI.openSheet('cmp13'); } }; }
  const prevHook = UI.cardsHook;
  UI.cardsHook = function (wrap, body) {
    if (prevHook) prevHook(wrap, body);
    const searching = !!(UI.bq || '').trim();
    if (UI.cat === 'nature' && !searching && !UI.cmpOn) { wrap.insertAdjacentHTML('afterbegin', brushCard()); K.hydrateIcons(wrap.firstElementChild); }
    if (UI.cmpOn) wrap.querySelectorAll('.card[data-id]').forEach((c) => markCard(c, UI.cmpSel.includes(c.dataset.id)));
  };
  function markCard(c, on) {
    c.classList.toggle('c13', on);
    const old = c.querySelector('.ck13'); if (old) old.remove();
    if (on) { c.querySelector('.th').insertAdjacentHTML('beforeend', `<span class="ck13">${UI.cmpSel.indexOf(c.dataset.id) + 1}</span>`); }
  }
  const prevTap = UI.cardTap;
  UI.cardTap = function (e) {
    if (e.target.closest('[data-brush13]')) { K.sfx('select'); K.haptic('light'); UI.closeSheet(true); UI.setMode('brush'); return true; }
    if (UI.cmpOn && !e.target.closest('[data-fav]') && !e.target.closest('[data-find]')) {
      const c = e.target.closest('.card[data-id]'); if (!c) return false;
      const id = c.dataset.id, i = UI.cmpSel.indexOf(id);
      if (i >= 0) UI.cmpSel.splice(i, 1); else { UI.cmpSel.push(id); if (UI.cmpSel.length > 2) UI.cmpSel.shift(); }
      K.sfx('tap'); K.haptic('selection');
      const wrap = c.closest('.cards'); wrap.querySelectorAll('.card[data-id]').forEach((x) => markCard(x, UI.cmpSel.includes(x.dataset.id)));
      const body = c.closest('#sheetBody') || document.getElementById('sheetBody'), ban = body.querySelector('.cban13');
      if (ban) { ban.outerHTML = cmpBanner(); K.hydrateIcons(body.querySelector('.cban13')); wireCban(body); }
      if (UI.cmpSel.length === 2) { const g = body.querySelector('[data-cgo]'); if (g) g.classList.add('pulse13'); }
      return true;
    }
    return prevTap ? prevTap(e) : false;
  };
  UI.RENDERERS.cmp13 = function (body) {
    const [a, b] = UI.cmpSel.map((i) => D[i]);
    if (!a || !b) { UI.openSheet('build'); return; }
    const la = a.lv[0], lb = b.lv[0], ta = a.lv[a.lv.length - 1], tb = b.lv[b.lv.length - 1], ca = G.costOf(a), cb = G.costOf(b);
    const rows = [];
    const add = (k, va, vb, better, fa, fb) => { if (!va && !vb) return; const wa = better && va !== vb && (better === 'hi' ? va > vb : va < vb), wb = better && va !== vb && !wa; rows.push(`<span class="k">${k}</span><span class="v ${wa ? 'w' : ''}">${fa != null ? fa : va || '—'}</span><span class="v ${wb ? 'w' : ''}">${fb != null ? fb : vb || '—'}</span>`); };
    const per = tr() ? '/dk' : '/min', hv = (l) => (l.hap && l.hap.v) || 0, pv = (l) => (l.pol && l.pol.v) || 0;
    add(T('Price', 'Fiyat'), ca, cb, 'lo', `${coin}${fmt(ca)}`, `${coin}${fmt(cb)}`);
    add(T('Residents', 'Sakin'), la.pop || 0, lb.pop || 0, 'hi');
    add(T('Jobs', 'İş'), la.jobs || 0, lb.jobs || 0, 'hi');
    add(T('Income', 'Gelir'), la.inc || 0, lb.inc || 0, 'hi', la.inc ? `${coin}${fmt(la.inc)}${per}` : '—', lb.inc ? `${coin}${fmt(lb.inc)}${per}` : '—');
    add(T('Upkeep', 'Gider'), la.upk || 0, lb.upk || 0, 'lo', la.upk ? `${coin}${fmt(la.upk)}${per}` : '—', lb.upk ? `${coin}${fmt(lb.upk)}${per}` : '—');
    add(T('Happiness', 'Mutluluk'), hv(la), hv(lb), 'hi', hv(la) ? `+${hv(la)}` : '—', hv(lb) ? `+${hv(lb)}` : '—');
    add(T('Pollution', 'Kirlilik'), pv(la), pv(lb), 'lo');
    add(T('Power used', 'Enerji'), la.pw || 0, lb.pw || 0, 'lo');
    add(T('Water used', 'Su'), la.wa || 0, lb.wa || 0, 'lo');
    add(T('Power made', 'Enerji üretir'), la.pwS || 0, lb.pwS || 0, 'hi');
    add(T('Water made', 'Su üretir'), la.waS || 0, lb.waS || 0, 'hi');
    add(T('Size', 'Boyut'), a.size, b.size, 'lo', `${a.size}×${a.size}`, `${b.size}×${b.size}`);
    const bta = G.buildTime(a), btb = G.buildTime(b);
    add(T('Build time', 'Yapım'), bta, btb, 'lo', bta ? `${bta} sn` : T('instant', 'hemen'), btb ? `${btb} sn` : T('instant', 'hemen'));
    add(T('Levels', 'Seviye'), a.lv.length, b.lv.length, 'hi');
    if (la.pop || lb.pop) {
      add(T('At the top level', 'Son seviyede'), ta.pop || 0, tb.pop || 0, 'hi', `${ta.pop || 0} ${T('res.', 'sakin')}`, `${tb.pop || 0} ${T('res.', 'sakin')}`);
      const ea = la.pop ? Math.round((la.pop / ca) * 1000) / 10 : 0, eb = lb.pop ? Math.round((lb.pop / cb) * 1000) / 10 : 0;
      add(T('Residents per 100 gold', '100 altına sakin'), ea, eb, 'hi', ea ? String(ea).replace('.', tr() ? ',' : '.') : '—', eb ? String(eb).replace('.', tr() ? ',' : '.') : '—');
    } else if (la.inc || lb.inc) {
      add(T('At the top level', 'Son seviyede'), ta.inc || 0, tb.inc || 0, 'hi', `${coin}${fmt(ta.inc || 0)}${per}`, `${coin}${fmt(tb.inc || 0)}${per}`);
      const pa = la.inc ? Math.ceil(ca / la.inc) : 0, pb = lb.inc ? Math.ceil(cb / lb.inc) : 0;
      add(T('Pays for itself in', 'Kendini öder'), pa || 1e9, pb || 1e9, 'lo', pa ? `${pa} ${T('min', 'dk')}` : '—', pb ? `${pb} ${T('min', 'dk')}` : '—');
    }
    const ua = G.unlocked(a), ub = G.unlocked(b);
    body.innerHTML = `<div class="sh-head"><h2>${T('Compare', 'Karşılaştır')}<small>${T('Green is the better one in that row', 'Yeşil olan o satırda daha iyi')}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="cg13"><span class="h"></span><span class="h"><img alt="" src="${R.thumb(a.id, 0)}">${nm(a.id)}</span><span class="h"><img alt="" src="${R.thumb(b.id, 0)}">${nm(b.id)}</span>${rows.join('')}</div>
      <div class="pl12b"><button class="btn" data-cb="0" ${ua ? '' : 'disabled'}>${ic('cube')}${nm(a.id)}</button><button class="btn primary" data-cb="1" ${ub ? '' : 'disabled'}>${ic('cube')}${nm(b.id)}</button></div>
      <button class="clr12 back13" data-cback>${T('‹ Back to Build', '‹ İnşa’ya dön')}</button>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const c = e.target.closest('[data-cb]');
      if (c && !c.disabled) { const d = [a, b][+c.dataset.cb]; K.sfx('select'); UI.closeSheet(true); UI.startPlacing(d); return; }
      if (e.target.closest('[data-cback]')) { K.sfx('tap'); UI.openSheet('build'); }
    };
  };
})();
