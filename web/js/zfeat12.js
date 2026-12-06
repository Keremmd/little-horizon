/* round-12 features, picked by the user from the design canvas (section 12):
 *  1 Plan mode: Build › Plan turns it on. Buildings go down for free as blue see-through drafts with a number;
 *    when the gold is there the next one in the queue is built by itself (the Plan sheet can turn that off,
 *    reorder the queue, build everything now or clear it). Drafts live in the save (state.x.plan).
 *  3 Road grid: the first card of the Roads tab. Drag a rectangle; roads go round it and through it every
 *    2, 3 or 4 tiles, with the price on the bar. "Lay" puts them down as ordinary roads.
 *  5 Find on the map: a "On the map N" badge on every build card you own. It takes the camera to the first one
 *    (those with a warning first) and a pill under the HUD steps through the rest.
 * Drawing is in render.js (drawPlan, drawGridPlan, drawFindMarks); ui.js has the small hooks. */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n), tr = () => LH.lang === 'tr';
  const T = (a, b) => (tr() ? b : a), fmt = (n) => LH.fmt(n), coin = '<span class="coin"></span>', D = LH.DEFS;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const X = () => { const st = LH.state; st.x = st.x || {}; return st.x; };
  const plan = () => { const x = X(); return (x.plan = x.plan || []); };

  // a smooth camera move
  let camAnim = null;
  function camTo(x, y, z, ms) {
    const c = R.cam, a = { x: c.x, y: c.y, z: c.z }, t0 = performance.now(), d = ms || 420;
    if (camAnim) cancelAnimationFrame(camAnim);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / d), e = 1 - Math.pow(1 - k, 3);
      c.z = a.z + (z - a.z) * e; c.x = a.x + (x - a.x) * e; c.y = a.y + (y - a.y) * e;
      if (R.clamp) R.clamp();
      camAnim = k < 1 ? requestAnimationFrame(step) : null;
    };
    camAnim = requestAnimationFrame(step);
  }
  const lookAt = (x, y, s, z) => { const [wx, wy] = R.P(x + s / 2, y + s / 2, 0); camTo(wx, wy - 10, Math.max(R.cam.z, z || 1)); };

  // ===================================================================================================
  // 1 · Plan mode
  // ===================================================================================================
  UI.planOn = false;
  const overlap = (a, b) => { const sa = D[a.id].size, sb = D[b.id].size; return a.x < b.x + sb && b.x < a.x + sa && a.y < b.y + sb && b.y < a.y + sa; };
  // where a draft may go: free land as for a real building (gold does not matter) and not on another draft
  UI.planCheck = function (id, x, y) {
    const def = D[id], c = G.canPlace(id, x, y, {});
    if (!c.ok && c.reason !== 'tooPoor') return c;
    if (def.unique && (LH.state.blist.some((b) => b.id === id) || G.invCount(id) || plan().some((p) => p.id === id))) return { ok: false, reason: 'unique' };
    if (plan().some((p) => overlap({ id, x, y }, p))) return { ok: false, reason: 'occupied' };
    return { ok: true, cost: 0, clear: 0, plan: true };
  };
  function nearSpot(id, x, y) {
    for (let r = 1; r <= 7; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (UI.planCheck(id, x + dx, y + dy).ok) return [x + dx, y + dy];
    }
    return null;
  }
  UI.planPlace = function (x, y) {
    const def = UI.def, c = UI.planCheck(def.id, x, y);
    if (!c.ok) { K.sfx('error'); UI.toast(LH.t(c.reason), 'bad', 1500); return false; }
    plan().push({ id: def.id, x, y });
    K.sfx('tap'); K.haptic('light');
    R.floater(x, y, '#' + plan().length, '#3c78be');
    if (def.unique) { UI.setMode('idle'); return true; }
    const sp = nearSpot(def.id, x, y);
    UI.setGhost(...(sp || [x, y]));
    return true;
  };
  const total = () => plan().reduce((s, p) => s + G.costOf(D[p.id]), 0);
  // build one draft for real (normal price, normal building time)
  function buildDraft(p, quiet) {
    const r = G.place(p.id, p.x, p.y);
    if (!r || !r.ok) return r || { ok: false };
    const q = plan(), i = q.indexOf(p); if (i >= 0) q.splice(i, 1);
    if (!quiet) { K.sfx('build'); UI.toast(`${ic('pen')} ${T(`From the plan: ${LH.L(D[p.id].name)}`, `Plandan kuruluyor: ${LH.L(D[p.id].name)}`)}`, 'good', 2000); }
    UI.refreshHUD();
    return r;
  }
  // the queue goes in order; a draft whose place got taken is marked and skipped
  function planStep() {
    const st = LH.state; if (!st || !st.x || !st.x.plan || !st.x.plan.length || st.x.planAuto === false) return;
    if (UI.mode === 'place' && UI.fromPlan) return;
    for (const p of st.x.plan) {
      const c = G.canPlace(p.id, p.x, p.y);
      if (c.ok) { p.bad = null; buildDraft(p); return; }
      if (c.reason === 'tooPoor') { p.bad = null; return; }
      p.bad = c.reason;
    }
  }
  let secN = 0;
  G.hooks.sec.push(() => { if (++secN % 2 === 0) planStep(); });
  UI.frameHooks.push((st) => { R.plan = st.x && st.x.plan && st.x.plan.length ? st.x.plan : null; });

  // Build sheet: the Plan button beside Edit, and a banner while plan mode is on
  UI.planBtn = () => `<button class="plan12 ${UI.planOn ? 'on' : ''}" data-plan>${ic('pen')}<span>Plan</span>${LH.state && plan().length ? `<em>${plan().length}</em>` : ''}</button>`;
  UI.planBanner = () => (UI.planOn ? `<div class="pban12">${ic('pen')}<span><b>${T('Plan mode', 'Plan modu')}</b><small>${T('What you pick goes down as a free draft and is built when the gold is there', 'Seçtiğin yapı ücretsiz taslak olarak konur, altın gelince kurulur')}</small></span><button data-planlist>${T('List', 'Liste')}${plan().length ? ` · ${plan().length}` : ''}</button></div>` : '');
  function wireBuild(body) {
    const pb = body.querySelector('[data-plan]');
    if (pb) pb.onclick = () => { UI.planOn = !UI.planOn; K.sfx('tap'); K.haptic('selection'); UI.rerender(); };
    const pl = body.querySelector('[data-planlist]');
    if (pl) pl.onclick = () => { K.sfx('open'); UI.openSheet('plan'); };
  }
  const prevBuild = UI.RENDERERS.build;
  UI.RENDERERS.build = function (body, arg) { prevBuild.call(this, body, arg); try { wireBuild(body); } catch (e) { console.error(e); } };

  // cards: plan labels, the grid tool, "on the map" badges
  const gridCard = () => `<button class="card grid12" data-grid><div class="th"><svg viewBox="0 0 120 80" aria-hidden="true"><path d="M60 10 108 34 60 58 12 34z" fill="#bfd497"/><path d="M12 34v5l48 24 48-24v-5L60 58z" fill="#a5b97d"/>
    <g fill="#8a8f98"><path d="M60 10l4 2-48 24-4-2z"/><path d="M60 58l-4-2 48-24 4 2z"/><path d="M60 10l-4 2 48 24 4-2z"/><path d="M12 34l4 2 48 24-4-2z"/><path d="M38 21l4 2-48 24z" opacity="0"/><path d="M42 19l4 2 28 14-4 2z" opacity="0"/>
    <path d="M28 26l4-2 48 24-4 2z"/><path d="M76 18l4 2-48 24-4-2z"/></g></svg></div>
    <div class="bd"><b>${T('Road grid', 'Izgara')}</b><p>${T('Draw an area: roads go round it and through it, blocks ready to build on.', 'Bir alan çiz: etrafına ve içine yollar döşenir, arsalar hazır olur.')}</p><span class="stat c11"><span class="r">${ic('road')}2×2 · 3×3 · 4×4</span></span><span class="cost tool12">${ic('pen')}${T('Draw', 'Çiz')}</span></div></button>`;
  UI.cardsHook = function (wrap) {
    const searching = !!(UI.bq || '').trim();
    if (UI.cat === 'roads' && !searching) { wrap.insertAdjacentHTML('afterbegin', gridCard()); K.hydrateIcons(wrap.firstElementChild); }
    wrap.querySelectorAll('.card[data-id]').forEach((c) => {
      const d = D[c.dataset.id]; if (!d) return;
      const n = findable(d) ? LH.state.blist.filter((b) => b.id === d.id).length : 0;
      if (n) c.querySelector('.th').insertAdjacentHTML('beforeend', `<span class="own12" data-find="${d.id}" role="button">${ic('pin')}${T(`On the map ${n}`, `Haritada ${n}`)}</span>`);
      if (UI.planOn && G.unlocked(d) && !planless(d)) { const cost = c.querySelector('.cost'); if (cost) { cost.classList.add('plan'); cost.insertAdjacentHTML('afterbegin', `${ic('pen')}`); } }
    });
    K.hydrateIcons(wrap);
  };
  const planless = (d) => d.paint || d.tool || d.quick || d.cat === 'roads';
  UI.cardTap = function (e) {
    const fb = e.target.closest('[data-find]');
    if (fb) { e.stopPropagation(); startFind(fb.dataset.find); return true; }
    if (e.target.closest('[data-grid]')) { K.sfx('select'); K.haptic('light'); UI.closeSheet(true); gridSize = gridSize || 3; UI.setMode('grid'); return true; }
    if (!UI.planOn || e.target.closest('[data-fav]')) return false;
    const c = e.target.closest('.card[data-id]'); if (!c) return false;
    const d = D[c.dataset.id];
    if (!G.unlocked(d)) return false; // the usual message
    if (planless(d)) { K.sfx('error'); UI.toast(T('Roads and small things are not planned — try the road grid', 'Yollar ve küçük süsler plana eklenmez — Yollar › Izgara aracını dene'), '', 2400); return true; }
    K.sfx('select'); K.haptic('light'); UI.closeSheet(true);
    UI.startPlacing(d); UI.fromPlan = true;
    const [w, h] = R.size(), [u, v] = R.screenToTile(w / 2, h * 0.46), x0 = u - Math.floor(d.size / 2), y0 = v - Math.floor(d.size / 2);
    const sp = UI.planCheck(d.id, x0, y0).ok ? [x0, y0] : nearSpot(d.id, x0, y0);
    UI.setGhost(...(sp || [x0, y0]));
    return true;
  };

  // the Plan sheet
  UI.RENDERERS.plan = function (body, hi) {
    const st = LH.state, q = plan();
    let gold = st.gold, waiting = false;
    const rows = q.map((p, i) => {
      const d = D[p.id], c = G.canPlace(p.id, p.x, p.y, {}), cost = G.costOf(d) + ((c && c.clear) || 0);
      let stx;
      if (c && !c.ok && c.reason !== 'tooPoor') stx = `<small class="bad">${ic('info')}${T('Its place is taken — remove it', 'Yeri dolu — kaldırabilirsin')}</small>`;
      else if (!waiting && gold >= cost) { gold -= cost; stx = `<small class="ok">${ic('check')}${T('Ready', 'Hazır')} · ${coin}${fmt(cost)}</small>`; }
      else if (!waiting) { waiting = true; stx = `<small>${T('Next', 'Sırada')} · ${coin}${fmt(cost - gold)} ${T('to go', 'eksik')}</small><i class="mt"><em style="width:${Math.max(4, Math.min(100, (gold / cost) * 100)).toFixed(0)}%"></em></i>`; }
      else stx = `<small>${coin}${fmt(cost)}</small>`;
      return `<div class="rw ${hi === p ? 'hi' : ''}" data-i="${i}"><span class="n ${p.bad ? 'bad' : ''}">${i + 1}</span><img alt="" src="${R.thumb(p.id, 0)}"><span class="tx"><b>${esc(LH.L(d.name))}</b>${stx}</span>
        <span class="ord"><button data-up="${i}" ${i ? '' : 'disabled'} aria-label="${T('Earlier', 'Öne al')}">${ic('up')}</button><button data-dn="${i}" ${i < q.length - 1 ? '' : 'disabled'} aria-label="${T('Later', 'Sona al')}">${ic('up')}</button></span>
        <button class="del" data-del="${i}" aria-label="${T('Remove', 'Kaldır')}">${ic('close')}</button></div>`;
    }).join('');
    body.innerHTML = `<div class="sh-head"><h2>Plan<small>${q.length ? `${q.length} ${T(q.length > 1 ? 'drafts' : 'draft', 'taslak')} · ${coin}${fmt(total())}` : T('empty', 'boş')}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="group pl12"><div class="tg"><span><b>${T('Build by itself when the gold is there', 'Altın gelince otomatik kur')}</b><small>${T('The next draft starts as soon as you can pay for it', 'Sıradaki taslak parası yetince kendiliğinden başlar')}</small></span><button class="toggle ${X().planAuto === false ? '' : 'on'}" data-auto></button></div></div>
      ${q.length ? `<div class="group pl12">${rows}</div>` : `<p class="note12">${T('No drafts yet. Turn on Plan in Build, pick a building and tap the map: it goes down free and see-through.', 'Henüz taslak yok. İnşa’da Plan’ı aç, bir yapı seç ve haritaya dokun: ücretsiz ve yarı saydam olarak konur.')}</p>`}
      <div class="pl12b">
        <button class="btn" data-add>${ic('plus')}${T('Add to the plan', 'Plana ekle')}</button>
        ${q.length ? `<button class="btn primary" data-now>${ic('check')}${T('Build what I can afford', 'Yetenleri şimdi kur')}</button>` : ''}
      </div>
      ${q.length ? `<button class="clr12" data-clear>${T('Clear the plan', 'Planı temizle')}</button>` : ''}`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const b = (s) => e.target.closest(s);
      if (b('[data-auto]')) { X().planAuto = X().planAuto === false; K.sfx('tap'); K.haptic('selection'); UI.rerender(); return; }
      const up = b('[data-up]'), dn = b('[data-dn]'), dl = b('[data-del]');
      if (up || dn) { const i = +(up || dn).dataset[up ? 'up' : 'dn'], j = up ? i - 1 : i + 1; [q[i], q[j]] = [q[j], q[i]]; K.sfx('tap'); K.haptic('selection'); UI.rerender(); return; }
      if (dl) { q.splice(+dl.dataset.del, 1); K.sfx('demolish'); K.haptic('light'); UI.rerender(); return; }
      if (b('[data-add]')) { UI.planOn = true; K.sfx('select'); UI.openSheet('build'); return; }
      if (b('[data-now]')) {
        let n = 0;
        for (const p of q.slice()) { const c = G.canPlace(p.id, p.x, p.y); if (c.ok) { if (buildDraft(p, true).ok) n++; } else if (c.reason === 'tooPoor') break; else p.bad = c.reason; }
        if (n) { K.sfx('build'); K.haptic('medium'); UI.toast(`${ic('check')} ${T(`${n} built from the plan`, `Plandan ${n} yapı kuruluyor`)}`, 'good', 2000); } else { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad'); }
        UI.rerender(); return;
      }
      const cl = b('[data-clear]');
      if (cl) { if (!cl.dataset.sure) { cl.dataset.sure = 1; cl.textContent = T('Sure? Tap again', 'Emin misin? Tekrar dokun'); K.haptic('light'); return; } q.length = 0; K.sfx('demolish'); UI.rerender(); return; }
      const rw = b('.rw');
      if (rw && !b('button')) { const p = q[+rw.dataset.i]; UI.closeSheet(true); lookAt(p.x, p.y, D[p.id].size, 1.1); }
    };
  };
  // tapping a draft on the map opens the plan with it lit
  UI.tapHooks.push((sx, sy, x, y) => {
    if (UI.mode !== 'idle' || !LH.state.x || !LH.state.x.plan || G.at(x, y)) return false;
    const p = LH.state.x.plan.find((q) => overlap({ id: 'house', x, y }, q)); if (!p) return false;
    K.sfx('open'); K.haptic('light'); UI.openSheet('plan', p); return true;
  });

  // the bar while putting drafts down, and in grid mode
  const prevBar = UI.editBar;
  UI.editBar = function (bar, sub, ok) {
    if (prevBar) prevBar(bar, sub, ok);
    if (UI.mode === 'place' && UI.fromPlan && UI.def) {
      bar.querySelector('.ptitle').innerHTML = `<span class="plt12">${ic('pen')}Plan</span>${esc(LH.L(UI.def.name))}`;
      const g = R.ghost;
      if (g && g.chk && g.chk.ok) { sub.className = 'psub good'; sub.textContent = T(`Free draft #${plan().length + 1} · built when the gold is there`, `Ücretsiz taslak #${plan().length + 1} · altın gelince kurulur`); }
      ok.querySelector('span').textContent = T('Plan it', 'Planla');
      bar.classList.add('plan12b');
    } else bar.classList.remove('plan12b');
    bar.classList.toggle('grid12b', UI.mode === 'grid');
    if (UI.mode === 'grid') {
      bar.querySelector('.pthumb').style.backgroundImage = `url("${R.thumb('road', 0)}")`;
      const gp = R.gridPlan, n = gp ? gp.tiles.filter((t) => t[2]).length : 0;
      bar.querySelector('.ptitle').innerHTML = gp ? `${n} ${T('roads', 'yol')} · ${coin}${fmt(gp.cost)}` : T('Road grid', 'Izgara');
      sub.className = 'psub' + (gp && gp.cost > LH.state.gold ? ' bad' : '');
      sub.innerHTML = `<span class="seg12">${[2, 3, 4].map((k) => `<button type="button" data-gb="${k}" class="${gridSize === k ? 'on' : ''}">${k}×${k}</button>`).join('')}</span>${gp ? (gp.cost > LH.state.gold ? LH.t('tooPoor') : '') : T('Drag over the map to draw an area', 'Haritada sürükleyerek alan çiz')}`;
      ok.hidden = false; ok.disabled = !!gp && (!n || gp.cost > LH.state.gold);
      ok.querySelector('span').textContent = gp ? T('Lay', 'Döşe') : T('Done', 'Bitti');
    }
  };

  // ===================================================================================================
  // 3 · Road grid
  // ===================================================================================================
  let gridSize = 3, g0 = null;
  function gridOf(x0, y0, x1, y1) {
    const st = gridSize + 1, tiles = [];
    const line = (v, a0, a1) => v === a0 || v === a1 || ((v - a0) % st === 0 && a1 - v >= 2);
    let cost = 0;
    const rc = G.costOf(D.road);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!line(x, x0, x1) && !line(y, y0, y1)) continue;
      const o = G.at(x, y); if (o && D[o.id].road) continue;
      const c = G.canPlace('road', x, y, {}), ok = c.ok || c.reason === 'tooPoor';
      if (ok) cost += rc + (c.clear || 0);
      tiles.push([x, y, ok]);
    }
    return { x0, y0, x1, y1, tiles, cost };
  }
  function regrid() { const gp = R.gridPlan; if (gp) R.gridPlan = gridOf(gp.x0, gp.y0, gp.x1, gp.y1); UI.updateBar(); }
  UI.gridPaint = function (x, y, first) {
    if (first || !g0) g0 = [x, y];
    const x0 = Math.min(g0[0], x), y0 = Math.min(g0[1], y), x1 = Math.max(g0[0], x), y1 = Math.max(g0[1], y);
    if (x1 - x0 > 40 || y1 - y0 > 40) return false;
    const gp = R.gridPlan;
    if (!gp || gp.x0 !== x0 || gp.y0 !== y0 || gp.x1 !== x1 || gp.y1 !== y1) { R.gridPlan = gridOf(x0, y0, x1, y1); UI.updateBar(); if (!first) K.haptic('selection'); }
    return false;
  };
  UI.gridTap = function () { UI.toast(T('Drag to draw an area', 'Alan çizmek için sürükle'), '', 1500); };
  const prevEnd = UI.paintEnd;
  UI.paintEnd = function () {
    if (UI.mode === 'grid') { g0 = null; const gp = R.gridPlan; if (gp && (gp.x1 - gp.x0 < 2 || gp.y1 - gp.y0 < 2)) { R.gridPlan = null; UI.toast(T('Draw a bigger area (at least 3 × 3)', 'Daha büyük bir alan çiz (en az 3 × 3)'), '', 1600); } UI.updateBar(); return; }
    if (prevEnd) prevEnd();
  };
  UI.gridLay = function () {
    const gp = R.gridPlan;
    if (!gp) { UI.setMode('idle'); return; }
    let n = 0;
    for (const [x, y, ok] of gp.tiles) { if (!ok) continue; const r = G.place('road', x, y); if (r && r.ok) n++; else if (r && r.reason === 'tooPoor') break; }
    if (n) { K.sfx('road'); K.haptic('medium'); UI.toast(`${ic('road')} ${T(`${n} roads laid`, `${n} yol döşendi`)}`, 'good', 2000); } else { K.sfx('error'); UI.toast(LH.t('tooPoor'), 'bad'); }
    R.gridPlan = null; UI.refreshHUD(); UI.setMode('idle');
  };
  document.getElementById('pbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gb]'); if (!b) return;
    e.stopPropagation(); gridSize = +b.dataset.gb; K.sfx('tap'); K.haptic('selection'); regrid();
  });

  // ===================================================================================================
  // 5 · Find on the map
  // ===================================================================================================
  const findable = (d) => !d.road && d.cat !== 'roads' && !d.paint && !d.tool;
  const pill = document.createElement('div'); pill.id = 'find12'; pill.className = 'ui glass'; pill.hidden = true; document.body.appendChild(pill);
  let F = null; // { id, list, i }
  function startFind(id) {
    const st = LH.state, [cx, cy] = R.screenToTile(...R.size().map((v) => v / 2));
    const list = st.blist.filter((b) => b.id === id).sort((a, b) => (b.warn ? 1 : 0) - (a.warn ? 1 : 0) || Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    if (!list.length) return;
    K.sfx('select'); K.haptic('light');
    UI.closeSheet(true); if (UI.mode !== 'idle') UI.setMode('idle');
    F = { id, list, i: 0 }; show();
  }
  function show() {
    const b = F.list[F.i], d = D[b.id];
    R.selected = b; R.findList = F.list; R.findCur = b;
    lookAt(b.x, b.y, d.size, 1.05);
    const warn = b.warn ? `<i class="w">${ic(b.warn === 'road' ? 'road' : b.warn === 'power' ? 'bolt' : 'drop')}</i>` : '';
    pill.innerHTML = `<button class="nm" data-open><img alt="" src="${R.thumb(b.id, b.lv || 0)}"><span><b>${esc(LH.L(d.name))}</b><small>${F.i + 1} / ${F.list.length}${b.lv ? ` · ${T('level', 'seviye')} ${b.lv + 1}` : ''}</small></span>${warn}</button>
      <button class="ar" data-prev aria-label="${T('Previous', 'Önceki')}" ${F.list.length > 1 ? '' : 'disabled'}>${ic('chev')}</button><button class="ar nx" data-next aria-label="${T('Next', 'Sonraki')}" ${F.list.length > 1 ? '' : 'disabled'}>${ic('chev')}</button><button class="x" data-end aria-label="${T('Close', 'Kapat')}">${ic('close')}</button>`;
    K.hydrateIcons(pill);
    pill.hidden = false; document.body.classList.add('find12');
  }
  function endFind() { F = null; pill.hidden = true; R.findList = null; R.findCur = null; document.body.classList.remove('find12'); }
  pill.addEventListener('click', (e) => {
    if (!F) return;
    const b = (s) => e.target.closest(s);
    if (b('[data-end]')) { K.sfx('close'); R.selected = null; endFind(); return; }
    if (b('[data-prev]') || b('[data-next]')) { F.i = (F.i + (b('[data-next]') ? 1 : -1) + F.list.length) % F.list.length; K.sfx('tap'); K.haptic('selection'); show(); return; }
    if (b('[data-open]')) { const x = F.list[F.i]; K.sfx('open'); UI.openSheet('info', x); }
  });
  // the list follows the town: gone buildings drop out, leaving another mode ends it
  UI.frameHooks.push((st) => {
    if (!F) return;
    const live = F.list.filter((b) => st.byUid.has(b.uid));
    if (!live.length) { endFind(); return; }
    if (live.length !== F.list.length) { const cur = F.list[F.i]; F.list = live; F.i = Math.max(0, live.indexOf(cur)); if (F.i < 0) F.i = 0; show(); }
  });
  UI.modeHooks.push((m) => { if (m !== 'idle' && F) endFind(); if (m !== 'grid') { R.gridPlan = null; g0 = null; } });
  G.hooks.load.push(() => { endFind(); R.gridPlan = null; });
})();
