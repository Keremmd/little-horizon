/* round-16 fixes, picked by the user from the design canvas (section 16: all but 7). The ones that live in other
 * files: 1 launch cards in the notification line, 4 notifications on an open sheet's edge, 10 "Go" on notifications
 * and 9 the build tab scroll (ui.js), 2 the goal's name on two lines (style.css), 3 the short "N buildings waiting"
 * (zprop10.js), 6 the land dot (navmap.js draws it). Here:
 *  5  "Collect all" at the top of Goals when two or more rewards are ready.
 *  6  The land button lights a dot (no count) when a new plot has become affordable, with one notification.
 *  8  "Build power / water / road" from a building's warning: placing starts next to that building, a pill says
 *     how many waiting buildings it will help, the building's page comes back once it is built, and a
 *     notification says how many got it once it works.
 *  9  The build strip says where you are: "1–2 / 19 buildings · swipe →". */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n);
  const T = (a, b) => (LH.lang === 'tr' ? b : a), coin = '<span class="coin"></span>', fmt = (n) => LH.fmt(Math.round(n));
  const D = LH.DEFS, W = LH.world, $ = (s) => document.querySelector(s);
  const live = () => LH.state && !LH.state.demo && !R.menuMode && !document.body.classList.contains('menu');

  // ---- 5 collect all ------------------------------------------------------------------------------------
  function ready() {
    const st = LH.state, out = { m: [], a: [], story: null, tasks: [], login: 0, gold: 0 };
    for (const x of LH.MISSIONS) if (st.missions[x.id] === 1) { out.m.push(x); out.gold += x.reward.gold || 0; }
    for (const x of LH.ACHIEVEMENTS) if (st.ach[x.id] === 1) { out.a.push(x); out.gold += x.reward.gold || 0; }
    if (G.storyReady && G.storyReady()) { out.story = G.storyChapter(); out.gold += (out.story.reward && out.story.reward.gold) || 0; }
    const d = st.daily;
    if (d) {
      d.tasks.forEach((tk, i) => { if (!tk.done && G.taskProgress(tk)[0] >= tk.n) { out.tasks.push([0, i]); out.gold += tk.gold || 0; } });
      (d.wtasks || []).forEach((tk, i) => { if (!tk.done && G.taskProgress(tk)[0] >= tk.n) { out.tasks.push([1, i]); out.gold += tk.gold || 0; } });
      if (d.login) { out.login = d.login; out.gold += d.login; }
    }
    out.n = out.m.length + out.a.length + (out.story ? 1 : 0) + out.tasks.length + (out.login ? 1 : 0);
    return out;
  }
  const prevMissions = UI.RENDERERS.missions;
  UI.RENDERERS.missions = function (body) {
    prevMissions.apply(this, arguments);
    if (LH.state.demo) return;
    const r = ready(); if (r.n < 2) return;
    const seg = body.querySelector('.seg'); if (!seg) return;
    const parts = [];
    if (r.m.length) parts.push(T(`${r.m.length} missions`, `${r.m.length} görev`));
    if (r.a.length) parts.push(T(`${r.a.length} achievements`, `${r.a.length} başarım`));
    if (r.tasks.length + (r.login ? 1 : 0)) parts.push(T(`${r.tasks.length + (r.login ? 1 : 0)} daily`, `${r.tasks.length + (r.login ? 1 : 0)} günlük`));
    if (r.story) parts.push(T('story', 'hikâye'));
    seg.insertAdjacentHTML('beforebegin', `<div class="all16"><span class="gi">🎁</span><span class="tx"><b>${T(`${r.n} rewards ready`, `${r.n} ödül hazır`)}</b><small>${parts.join(' · ')}</small></span><button type="button" data-all16>${T('Collect all', 'Hepsini al')} · ${coin}${LH.short(r.gold)}</button></div>`);
  };
  UI.goalClicks.push((e) => {
    if (!e.target.closest('[data-all16]')) return false;
    const st = LH.state, g0 = st.gold, r = ready(), unl = [];
    for (const x of r.m) { const w = G.claim('m', x.id); if (w && w.unlock) unl.push(w.unlock); }
    for (const x of r.a) { const w = G.claim('ach', x.id); if (w && w.unlock) unl.push(w.unlock); }
    for (const [w, i] of r.tasks) G.claimTask(!!w, i);
    if (r.login) G.claimLogin();
    if (r.story) G.storyClaim();
    K.sfx('coin'); K.haptic('medium');
    UI.toast(`🎁 ${T(`${r.n} rewards`, `${r.n} ödül`)} · ${coin}+${fmt(st.gold - g0)}`, 'good', 2600, { noMerge: true });
    if (unl.length) UI.toast(`${ic('star')} ${unl.map((id) => LH.L(D[id].name)).join(', ')}`, 'good', 3200);
    UI.refreshHUD(); UI.rerender();
    return true;
  });

  // ---- 6 a new plot within reach -------------------------------------------------------------------------
  let landCity = null, landSeen = new Set(), landT = 0;
  UI.landNew16 = false;
  function affordable() {
    const st = LH.state, b = W.bounds(), out = [];
    for (let py = b.miny - 1; py <= b.maxy + 1; py++) for (let px = b.minx - 1; px <= b.maxx + 1; px++) {
      if (!W.plotBuyable(px, py) || (G.plotAllowed && !G.plotAllowed(px, py))) continue;
      const c = W.plotCost(px, py); if (c <= st.gold) out.push({ k: px + ',' + py, px, py, c });
    }
    return out;
  }
  function landTick() {
    if (!live()) return;
    if (UI.mode === 'land' || document.body.classList.contains('b9map')) UI.landNew16 = false;
    const now = performance.now(); if (now - landT < 1500) return; landT = now;
    const a = affordable();
    if (landCity !== LH.state) { landCity = LH.state; landSeen = new Set(a.map((p) => p.k)); UI.landNew16 = false; return; } // nothing to tell when a city opens
    const fresh = a.filter((p) => !landSeen.has(p.k));
    if (!fresh.length) return;
    fresh.forEach((p) => landSeen.add(p.k));
    if (UI.mode === 'land') return;
    UI.landNew16 = true;
    const p = fresh.sort((x, y) => x.c - y.c)[0], bm = LH.BIOMES[W.getPlot(p.px, p.py).biome];
    UI.toast(`🗺️ <span class="nqt"><span>${T('New land within reach', 'Yeni arsa alınabilir')}</span><small>${LH.L(bm.name)} · ${coin}${fmt(p.c)}</small></span>`, 'good', 4200, {
      goLabel: T('Look', 'Bak'),
      go: () => { UI.landNew16 = false; UI.glideTo(p.px * 12 + 6, p.py * 12 + 6); setTimeout(() => UI.openSheet('land', { px: p.px, py: p.py }), 500); },
    });
  }
  setInterval(landTick, 500);

  // ---- 8 fix a warning: place next to the building, then back to it --------------------------------------
  const supplies = (d, kind) => kind === 'power' ? (d.lv[0].pwS || 0) > 0 : kind === 'water' ? (d.lv[0].waS || 0) > 0 : kind === 'road' ? !!d.road : false;
  const hashK = { power: [1, 2], water: [3, 4] };
  // how many of the waiting ones this would reach: shortages are shared out across the city by a fixed draw
  function helps(d, kind) {
    const st = LH.state, e = st.econ || {}, L0 = d.lv[0];
    if (kind === 'road') return null;
    const S = kind === 'power' ? e.pwS || 0 : e.waS || 0, U = kind === 'power' ? e.pwU || 0 : e.waU || 0, add = kind === 'power' ? L0.pwS : L0.waS;
    const r = U ? Math.min(1, (S + add) / U) : 1, [a, b] = hashK[kind];
    return st.blist.filter((x) => x.warn === kind && W.hash(x.uid, a, b) <= r).length;
  }
  const pill = document.createElement('div'); pill.id = 'fix16'; pill.className = 'ui'; pill.hidden = true; document.body.appendChild(pill);
  let fixRun = null; // { b, kind, d, warned: Set(uid) }
  UI.modeHooks.push((m) => {
    const f = UI.fix16;
    if (m === 'place' && f && performance.now() - f.t < 120000 && UI.def && supplies(UI.def, f.kind) && LH.state.byUid.get(f.b.uid) === f.b) {
      const d = UI.def, b = f.b;
      fixRun = { b, kind: f.kind, d, warned: new Set(LH.state.blist.filter((x) => x.warn === f.kind).map((x) => x.uid)) };
      // after startPlacing has put the ghost in the middle: move it next to the building
      requestAnimationFrame(() => {
        if (UI.mode !== 'place' || UI.def !== d) return;
        R.centerOn(b.x + 0.5, b.y + 2.5);
        if (!d.quick) { const sp = G.findSpot(d.id, b.x + 1, b.y + 1); if (sp) UI.setGhost(sp[0], sp[1]); }
        const n = helps(d, f.kind), nm = LH.L(D[b.id].name);
        const what = f.kind === 'power' ? ic('bolt') : f.kind === 'water' ? ic('drop') : ic('road');
        const head = n == null ? T(`A road next to ${nm}`, `${nm} için yol`) : n ? T(`${n} waiting buildings will get ${f.kind}`, `${n} bekleyen yapı ${f.kind === 'power' ? 'enerji' : 'su'} alacak`) : T('Not enough for anyone yet: a bigger one helps', 'Henüz kimseye yetmez: daha büyüğü işe yarar');
        pill.innerHTML = `<span class="k ${f.kind}">${what}</span><span class="tx"><b>${head}</b><small>${T(`For ${nm} · you go back to it once it is built`, `${nm} için · kurunca ona dönersin`)}</small></span>`;
        K.hydrateIcons(pill); pill.hidden = false;
        const pb = document.getElementById('pbar'), top = pb && !pb.hidden ? pb.getBoundingClientRect().top : innerHeight - 120;
        pill.style.bottom = Math.round(innerHeight - top + 62) + 'px';
      });
      return;
    }
    if (m === 'place' && UI.def && fixRun && UI.def === fixRun.d) return;
    pill.hidden = true;
    if (m !== 'place' && fixRun && fixRun.built && !fixRun.back) goBack(fixRun); // roads: back once drawing is done
    if (m !== 'place' && fixRun && !fixRun.built) fixRun = null;
    if (m === 'place') { UI.fix16 = null; fixRun = null; }
  });
  // back to the building that asked for it
  function goBack(f) {
    if (f.back) return; f.back = true;
    const b = f.b;
    if (UI.mode === 'place') UI.setMode('idle');
    if (!LH.state || LH.state.byUid.get(b.uid) !== b) return;
    UI.glideTo(b.x + 0.5, b.y + 2.5); R.selected = b; UI.openSheet('info', b);
  }
  G.on('built', (nb) => {
    const f = fixRun; if (!f || nb.id !== f.d.id) return;
    if (f.built) return; // the next tiles of a road
    f.built = nb; UI.fix16 = null;
    const b = f.b;
    if (f.kind !== 'road') { pill.hidden = true; setTimeout(() => goBack(f), 250); }
    // once it works: how many of the waiting ones got it
    const t0 = performance.now(), kind = f.kind;
    // the city's supply is worked out again a moment after it is live: wait until some of the waiting ones have it
    // (or three minutes have passed), then one more beat so the count has settled
    const st0 = LH.state, end = () => { clearInterval(check); if (fixRun === f) fixRun = null; };
    let seen = -1;
    const check = setInterval(() => {
      if (LH.state !== st0 || st0.byUid.get(nb.uid) !== nb || performance.now() - t0 > 180000) { end(); return; }
      if (nb.bt > 0) return; // still being built
      const ok = st0.blist.filter((x) => f.warned.has(x.uid) && x.warn !== kind).length;
      if (!ok || ok !== seen) { seen = ok; return; }
      end();
      const w = kind === 'power' ? T('power', 'enerji') : kind === 'water' ? T('water', 'su') : T('a road', 'yol');
      UI.toast(`${ic('check')} ${T(`${ok} buildings now have ${w}`, `${ok} yapı artık ${w} alıyor`)}`, 'good', 3600, { at: [b.x + 0.5, b.y + 0.5] });
    }, 1000);
  });

  // ---- 9 where you are in the build strip -----------------------------------------------------------------
  const prevCards = UI.cardsHook;
  UI.cardsHook = function (wrap) {
    if (prevCards) prevCards.apply(this, arguments);
    const cards = wrap.querySelectorAll('.card[data-id]'); if (!cards.length) return;
    let c = wrap.previousElementSibling && wrap.previousElementSibling.classList.contains('cnt16') ? wrap.previousElementSibling : null;
    if (!c) { c = document.createElement('div'); c.className = 'cnt16'; wrap.parentNode.insertBefore(c, wrap); }
    wrap.classList.add('fade16');
    const upd = () => {
      const r = wrap.getBoundingClientRect(); let a = 0, b = 0;
      cards.forEach((x, i) => { const q = x.getBoundingClientRect(); if (q.right > r.left + 8 && q.left < r.right - 8 && q.width) { if (!a) a = i + 1; b = i + 1; } });
      const n = cards.length, end = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 4;
      c.innerHTML = `<span><b>${a && b && n > 1 ? (a === b ? a : `${a}–${b}`) : n}</b>${n > 1 ? ` / ${n}` : ''} ${T(n === 1 ? 'building' : 'buildings', 'yapı')}</span>${end ? '' : `<span>${T('swipe →', 'kaydır →')}</span>`}`;
      wrap.classList.toggle('end16', end);
    };
    requestAnimationFrame(upd);
    if (!wrap.dataset.c16) { wrap.dataset.c16 = 1; wrap.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); }
  };
})();
