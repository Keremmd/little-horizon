/* round-17 improvements, picked by the user from the design canvas (section 17: all ten). Hooks they use in
 * ui.js: UI.goMore (more "Go" targets for daily tasks), UI.barExtra (the placing bar's second line), and the
 * layer toast is gone (the bar here replaces it).
 *  1  Tapping happiness (or people, or power and water) opens Economy at that part; the row that pulls happiness
 *     down most is marked, and the minus rows get a button that fixes them.
 *  2  Research says how long each one takes at the current speed, and what speeds it up.
 *  3  "Upgrade all" for the same building at the same level.
 *  4  Economy warnings (no trade port, rubbish) get a button.
 *  5  "Fix" on the waiting-buildings bar offers the plant or pump that helps, with how many it reaches.
 *  6  A layer that is on shows its name, a colour scale and ✕ under the top bar.
 *  7  Every daily task has "Go" (surprises, rewards, upgrades, requests).
 *  8  Placing a service says how many homes it reaches and how many for the first time.
 *  9  Cards whose price went up say from what to what.
 * 10  Drawing roads (or anything you drag) shows how many tiles and how much gold so far. */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n);
  const T = (a, b) => (LH.lang === 'tr' ? b : a), coin = '<span class="coin"></span>', fmt = (n) => LH.fmt(Math.round(n));
  const D = LH.DEFS, W = LH.world, $ = (s) => document.querySelector(s), t = (k, v) => LH.t(k, v);
  const live = () => LH.state && !LH.state.demo && !R.menuMode && !document.body.classList.contains('menu');
  const dist = (a, sa, b, sb) => Math.hypot(a.x + sa / 2 - (b.x + sb / 2), a.y + sa / 2 - (b.y + sb / 2));
  // the open building that gives the most of key for its price
  const bestFor = (key, cat) => LH.DEF_LIST.filter((d) => (!cat || d.cat === cat) && !d.tool && d.lv && d.lv[0] && (key === 'rp' ? d.rp > 0 : d.lv[0][key] > 0) && G.unlocked(d))
    .sort((a, b) => (key === 'rp' ? b.rp : b.lv[0][key]) / Math.max(1, G.costOf(b)) - (key === 'rp' ? a.rp : a.lv[0][key]) / Math.max(1, G.costOf(a)))[0] || null;
  const fixBtn = (go, label, icon) => `<button type="button" class="fx17" data-go="${go}">${icon ? ic(icon) : ''}<span>${label}</span></button>`;

  // ---- 1 tap a number on top, land on its part of Economy --------------------------------------------------
  $('#res').addEventListener('click', (e) => {
    if (e.target.closest('.r.gold')) return;
    const r = e.target.closest('.r');
    UI.eJump17 = !r ? null : r.querySelector('[data-k="happy"]') ? 'happy' : r.classList.contains('util') ? 'cap' : r.querySelector('[data-k="pop"]') ? 'stats' : null;
    if (UI.eJump17) UI.eTab = 'overview';
  }, true);
  const prevEcon = UI.RENDERERS.economy;
  UI.RENDERERS.economy = function (body) {
    prevEcon.apply(this, arguments);
    try {
      if (!LH.state || LH.state.demo) return;
      if (UI.eTab === 'research') research17(body);
      else if (UI.eTab === 'prod') prod17(body);
      else overview17(body);
      K.hydrateIcons(body);
    } catch (err) { console.error(err); }
  };
  function overview17(body) {
    const st = LH.state, e = st.econ || {}, agg = e.agg || {};
    const hg = [...body.querySelectorAll('.group')].find((g) => { const h = g.querySelector('h3'); return h && h.textContent.startsWith(t('whatAffects')); });
    if (hg) {
      let worst = null;
      hg.querySelectorAll(':scope > .line').forEach((l) => {
        const k = l.querySelector('.k'), v = l.querySelector('.v.neg'); if (!k || !v) return;
        const n = -parseFloat(v.textContent.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
        if (!worst || n < worst.n) worst = { l, n, name: k.childNodes[0] ? k.childNodes[0].textContent.trim() : k.textContent.trim() };
        const key = k.textContent.trim();
        let b = '';
        if (key.startsWith(t('shortageH'))) {
          const pw = (e.pwU || 0) - (e.pwS || 0), wa = (e.waU || 0) - (e.waS || 0), p = pw >= wa ? bestFor('pwS', 'utilities') : bestFor('waS', 'utilities');
          if (p) b = fixBtn('def:' + p.id, pw >= wa ? T('Power plant', 'Santral kur') : T('Water pump', 'Su pompası kur'), pw >= wa ? 'bolt' : 'drop');
        } else if (key.startsWith(t('missSvc'))) {
          const s = [['mSch', 'school'], ['mHea', 'clinic'], ['mSaf', 'police']].sort((a, c) => (agg[c[0]] || 0) - (agg[a[0]] || 0))[0];
          if (s && D[s[1]]) b = fixBtn('def:' + s[1], T(`Build ${LH.L(D[s[1]].name)}`, `${LH.L(D[s[1]].name)} kur`));
        } else if (key.startsWith(t('pollutionH'))) b = fixBtn('def:tree', T('Plant trees', 'Ağaç dik'), 'tree');
        else if (key.startsWith(t('unemploymentH'))) b = fixBtn('cat:shops', T('Add jobs', 'İş yeri kur'), 'shop');
        else if (key.startsWith(t('taxesH'))) b = `<button type="button" class="fx17" data-tax17>${T('Lower tax', 'Vergiyi düşür')}</button>`;
        if (b) { l.classList.add('fx17row'); v.insertAdjacentHTML('afterend', b); }
      });
      if (worst && worst.n <= -3) {
        worst.l.classList.add('hl17');
        hg.querySelector('h3').insertAdjacentHTML('afterend', `<div class="tip17">${ic('info')}<span><b>${T(`Pulls it down most: ${worst.name} (−${Math.abs(worst.n)})`, `En çok düşüren: ${worst.name} (−${Math.abs(worst.n)})`)}</b>${T('The button next to it fixes it.', 'Yanındaki düğme çözer.')}</span></div>`);
      }
      const tx = hg.querySelector('[data-tax17]');
      if (tx) tx.onclick = (ev) => { ev.stopPropagation(); const r = body.querySelector('[data-tax]'); if (r) { scrollTo(r.closest('.group'), 10); r.closest('.group').classList.add('flash17'); } };
    }
    // rubbish: the landfill right there
    body.querySelectorAll('.inf7 .line').forEach((l) => {
      const b = l.querySelector('b.neg') || [...l.querySelectorAll('b')].find((x) => /çöplük kur|landfill within/i.test(x.textContent));
      if (b && /Çöp|Rubbish/.test(l.textContent) && D.landfill && !l.querySelector('.fx17')) b.insertAdjacentHTML('afterend', fixBtn('def:landfill', T('Landfill', 'Çöplük kur'), 'recycle'));
    });
    const j = UI.eJump17; UI.eJump17 = null;
    if (j) requestAnimationFrame(() => {
      const el = j === 'happy' ? hg : j === 'cap' ? body.querySelector('.kpi') : [...body.querySelectorAll('.group h3')].find((h) => h.textContent === t('stats'));
      if (el) scrollTo(el.closest('.group, .kpi') || el, 8);
    });
  }
  function scrollTo(el, off) { const b = $('#sheetBody'); if (!el || !b) return; b.scrollTop += el.getBoundingClientRect().top - b.getBoundingClientRect().top - (off || 10); }

  // ---- 2 how long a research takes -------------------------------------------------------------------------
  const dur = (min) => (min < 60 ? T(`≈ ${Math.max(1, Math.round(min))} min`, `≈ ${Math.max(1, Math.round(min))} dk`)
    : (() => { const h = min / 60, s = h < 10 ? (Math.round(h * 10) / 10).toString() : Math.round(h).toString(); return T(`≈ ${s} h`, `≈ ${s.replace('.', ',')} sa`); })());
  function research17(body) {
    const st = LH.state, r = st.research, rp = (st.econ && st.econ.rp) || 0;
    const rows = body.querySelectorAll('.group .mrow');
    LH.TECH.forEach((x, i) => {
      const row = rows[i]; if (!row || r.done.includes(x.id)) return;
      const rw = row.querySelector('.rw'); if (!rw || !rp) return;
      const left = x.cost - (r.cur === x.id ? r.pts : 0);
      rw.insertAdjacentHTML('afterend', `<span class="eta17">${dur(left / rp)}${T(' at this speed', ' · şu anki hızla')}</span>`);
    });
    const kpi = body.querySelector('.kpi'), b = bestFor('rp');
    if (kpi && b) {
      const sp = rp % 1 ? rp.toFixed(1) : String(rp);
      kpi.insertAdjacentHTML('afterend', `<div class="tip17">${ic('info')}<span><b>${T(`Speed: ${sp} RP/min`, `Hız: ${sp.replace('.', ',')} AP/dk`)}</b>${T(`${LH.L(b.name)} adds +${b.rp}; a school, library and park together (campus set) add more.`, `${LH.L(b.name)} +${b.rp} ekler; okul, kütüphane ve park bir arada (kampüs seti) daha da artırır.`)}</span>${fixBtn('def:' + b.id, T('Build', 'Kur'))}</div>`);
    }
  }
  UI.econClicks.push((e) => { const g = e.target.closest('[data-go]'); if (!g) return false; UI.goTo(g.dataset.go); return true; });

  // ---- 4 production warning: the port -----------------------------------------------------------------------
  function prod17(body) {
    const port = LH.DEF_LIST.find((d) => d.port && !d.tool);
    if (!port || LH.state.econ.port) return;
    const w = [...body.querySelectorAll('.status.warn')].find((x) => x.textContent.includes(t('noPort')));
    if (w && !w.querySelector('.fx17')) { w.classList.add('st17'); w.insertAdjacentHTML('beforeend', fixBtn('def:' + port.id, T('Build port', 'Liman kur'), 'boat')); }
  }

  // ---- 3 upgrade all of the same kind ------------------------------------------------------------------------
  const sameUp = (b) => LH.state.blist.filter((x) => x.id === b.id && (x.lv || 0) === (b.lv || 0) && G.upgradeCost(x) != null);
  const prevInfo = UI.RENDERERS.info;
  UI.RENDERERS.info = function (body, b) {
    prevInfo.apply(this, arguments);
    try {
      if (!b || !LH.state || LH.state.demo) return;
      const u = body.querySelector('.upcard'); if (!u || !u.querySelector('[data-up]')) return;
      const all = sameUp(b); if (all.length < 2) return;
      const c = G.upgradeCost(b), tot = all.reduce((s, x) => s + G.upgradeCost(x), 0), def = D[b.id], lv = (b.lv || 0) + 1;
      const nm = def.lvName ? LH.L(def.lvName[lv]) : `${t('level')} ${lv + 1}`;
      const can = Math.min(all.length, Math.floor(LH.state.gold / c));
      u.insertAdjacentHTML('afterend', `<div class="up17"><span class="tx"><b>${T(`Upgrade all ${all.length}`, `Hepsini yükselt · ${all.length} ${LH.L(def.name)}`)}</b><small>${T(`All to ${nm}`, `Hepsi ${nm}`)}${can < all.length ? T(` · gold is enough for ${can}`, ` · altın ${can} tanesine yeter`) : ''}</small></span><button type="button" class="btn primary" data-up17 ${can ? '' : 'disabled'}>${ic('up')}${coin}${LH.short(can < all.length ? can * c : tot)}</button></div>`);
      K.hydrateIcons(body);
      body.querySelector('[data-up17]').onclick = (e) => {
        e.stopPropagation();
        const list = sameUp(b).sort((x, y) => (x === b ? -1 : y === b ? 1 : dist(x, 1, b, 1) - dist(y, 1, b, 1)));
        let n = 0; for (const x of list) { if (!G.upgrade(x)) break; n++; }
        if (!n) { K.sfx('error'); UI.toast(t('tooPoor'), 'bad'); return; }
        K.sfx('upgrade'); K.haptic('medium');
        UI.toast(`${ic('up')} ${T(`${n} × ${LH.L(def.name)} → ${nm}`, `${n} ${LH.L(def.name)} → ${nm}`)}`, 'good', 2800, { noMerge: true });
        UI.refreshHUD(); UI.rerender();
      };
    } catch (err) { console.error(err); }
  };

  // ---- 5 "Fix" offers the fix --------------------------------------------------------------------------------
  const hashK = { power: [1, 2], water: [3, 4] };
  function helps(d, kind) {
    const st = LH.state, e = st.econ || {}, L0 = d.lv[0];
    const S = kind === 'power' ? e.pwS || 0 : e.waS || 0, U = kind === 'power' ? e.pwU || 0 : e.waU || 0, add = kind === 'power' ? L0.pwS : L0.waS;
    const r = U ? Math.min(1, (S + add) / U) : 1, [a, b] = hashK[kind];
    return st.blist.filter((x) => x.warn === kind && W.hash(x.uid, a, b) <= r).length;
  }
  function nearestWaiting(kind) {
    const [cx, cy] = R.screenToTileF(innerWidth / 2, innerHeight / 2); let best = null, bd = 1e9;
    for (const b of LH.state.blist) if (b.warn === kind) { const d = Math.hypot(b.x - cx, b.y - cy); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  const ch = document.createElement('div'); ch.id = 'ch17'; ch.className = 'ui'; ch.hidden = true; document.body.appendChild(ch);
  const pin = $('#chips10 .pin10');
  function openChooser() {
    const n = { power: 0, water: 0, road: 0 };
    for (const b of LH.state.blist) if (b.warn && n[b.warn] != null) n[b.warn]++;
    const tot = n.power + n.water + n.road; if (!tot) return;
    const items = [];
    for (const [k, key, icon] of [['power', 'pwS', 'bolt'], ['water', 'waS', 'drop']]) {
      if (!n[k]) continue;
      const d = bestFor(key, 'utilities'); if (!d) continue;
      const h = helps(d, k), w = k === 'power' ? T('power', 'enerji') : T('water', 'su');
      items.push(`<button type="button" class="it" data-k="${k}" data-d="${d.id}"><span class="k ${k}">${ic(icon)}</span><span class="tx"><b>${T(`${n[k]} need ${w}`, `${n[k]} yapı ${w} bekliyor`)}</b><small>${LH.L(d.name)} · ${h >= n[k] ? T('enough for all', 'hepsine yeter') : h ? T(`enough for ${h}`, `${h} tanesine yeter`) : T('helps a little', 'biraz yardım eder')}</small></span><span class="fx17 gr ${LH.state.gold < G.costOf(d) ? 'poor' : ''}">${coin}${LH.short(G.costOf(d))} · ${T('Build', 'Kur')}</span></button>`);
    }
    if (n.road) items.push(`<button type="button" class="it" data-k="road" data-d="road"><span class="k road">${ic('road')}</span><span class="tx"><b>${T(`${n.road} need a road`, `${n.road} yapı yol bekliyor`)}</b><small>${T('Starts next to the nearest one', 'En yakınının yanından başlar')}</small></span><span class="fx17 gr">${T('Draw', 'Çiz')}</span></button>`);
    items.push(`<button type="button" class="it" data-one><span class="k list">${ic('search')}</span><span class="tx"><b>${T('Show them one by one', 'Bekleyenleri tek tek göster')}</b><small>${T('The nearest first', 'Önce en yakını')}</small></span><span class="gt17">${ic('chev')}</span></button>`);
    ch.innerHTML = `<div class="hd">${T('What shall we fix?', 'Neyi çözelim?')}<small>${T(`${tot} waiting`, `${tot} yapı bekliyor`)}</small></div>${items.join('')}`;
    K.hydrateIcons(ch);
    const p = pin.getBoundingClientRect();
    ch.style.left = Math.max(10, p.left) + 'px'; ch.style.bottom = Math.round(innerHeight - p.top + 8) + 'px';
    ch.hidden = false; K.sfx('tap'); K.haptic('light');
  }
  const closeChooser = () => { ch.hidden = true; };
  pin.addEventListener('click', (e) => {
    e.stopImmediatePropagation();
    if (!ch.hidden) { closeChooser(); return; }
    openChooser();
  }, true);
  ch.addEventListener('click', (e) => {
    const it = e.target.closest('.it'); if (!it) return;
    closeChooser();
    if (it.hasAttribute('data-one')) {
      const n = { power: 0, water: 0, road: 0 };
      for (const b of LH.state.blist) if (b.warn && n[b.warn] != null) n[b.warn]++;
      const b = nearestWaiting(Object.keys(n).sort((a, c) => n[c] - n[a])[0]); if (!b) return;
      K.sfx('select'); UI.glideTo(b.x + 0.5, b.y + 2.5); R.selected = b; UI.openSheet('info', b); return;
    }
    const k = it.dataset.k, d = D[it.dataset.d], b = nearestWaiting(k); if (!d || !b) return;
    K.sfx('select'); K.haptic('light');
    UI.closeSheet(true);
    UI.fix16 = { b, kind: k, t: performance.now() };
    UI.startPlacing(d);
  });
  document.addEventListener('pointerdown', (e) => { if (!ch.hidden && !ch.contains(e.target) && !pin.contains(e.target)) closeChooser(); }, true);
  setInterval(() => { if (!ch.hidden && (pin.hidden || !live() || UI.mode !== 'idle')) closeChooser(); }, 400);

  // ---- 6 a layer that is on: name, scale and ✕ ---------------------------------------------------------------
  const LAY = {
    happy: ['face', 'linear-gradient(90deg,#cd5a50,#e9d782,#5aaa6e)', ['unhappy', 'mutsuz'], ['happy', 'mutlu']],
    pollution: ['factory', 'linear-gradient(90deg,#e6dcc0,#b98a62,#965050)', ['clean', 'temiz'], ['dirty', 'kirli']],
    services: ['heart', 'linear-gradient(90deg,#cd5a50,#e9d782,#5aaa6e)', ['missing', 'eksik'], ['all there', 'tam']],
    land: ['coin', 'linear-gradient(90deg,#e1a064,#e9d782,#5aaa6e)', ['worth less', 'değeri düşük'], ['worth more', 'değeri yüksek']],
    traffic: ['bus', 'linear-gradient(90deg,#5aaa6e,#e9d782,#cd5a50)', ['flowing', 'akıcı'], ['jammed', 'tıkalı']],
  };
  const NAMES = { happy: 'viewHappy', pollution: 'viewPollution', services: 'viewServices', land: 'viewLand', traffic: 'viewTraffic' };
  const lg = document.createElement('div'); lg.id = 'lg17'; lg.className = 'glass'; lg.hidden = true;
  const row2 = $('#row2'); row2.parentNode.insertBefore(lg, row2.nextSibling);
  let lgSig = '';
  function lgTick() {
    const v = R.view, on = live() && v && v !== 'none' && LAY[v];
    lg.hidden = !on; if (!on) { lgSig = ''; return; }
    const sig = v + LH.lang; if (sig === lgSig) return; lgSig = sig;
    const a = LAY[v], i = LH.lang === 'tr' ? 1 : 0;
    lg.innerHTML = `<span class="vi">${ic(a[0])}</span><span class="tx"><b>${t(NAMES[v])} ${T('layer', 'katmanı')}</b><i class="gr" style="background:${a[1]}"></i><span class="ends"><span>${a[2][i]}</span><span>${a[3][i]}</span></span></span><button type="button" class="x" aria-label="${T('Close layer', 'Katmanı kapat')}">${ic('close')}</button>`;
    K.hydrateIcons(lg);
    lg.querySelector('.x').onclick = () => { R.view = 'none'; K.sfx('tap'); lgTick(); };
  }
  setInterval(lgTick, 250);

  // ---- 7 more "Go" targets for daily tasks ------------------------------------------------------------------
  UI.goMore = function (k) {
    const st = LH.state;
    if (k === 'find') {
      const [cx, cy] = R.screenToTileF(innerWidth / 2, innerHeight / 2);
      const f = (st.finds || []).slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
      UI.closeSheet(true);
      if (f) UI.glideTo(f.x + 0.5, f.y + 0.5);
      else UI.toast(`${ic('search')} ${T('No surprise on the map right now: one turns up soon', 'Şu an haritada sürpriz yok: birazdan biri çıkar')}`, '', 3000);
      return true;
    }
    if (k === 'tab') { UI.mTab = 'missions'; UI.rerender(); const b = $('#sheetBody'); if (b) b.scrollTop = 0; return true; }
    if (k === 'up') {
      const b = st.blist.filter((x) => G.upgradeCost(x) != null && D[x.id].cat !== 'roads').sort((x, y) => G.upgradeCost(x) - G.upgradeCost(y))[0];
      UI.closeSheet(true);
      if (b) { UI.glideTo(b.x + 0.5, b.y + 2.5); R.selected = b; setTimeout(() => UI.openSheet('info', b), 350); }
      return true;
    }
    if (k === 'req') {
      const r = (st.requests || []).map((q) => st.byUid.get(q.uid)).filter(Boolean)[0];
      UI.closeSheet(true);
      if (r) { UI.glideTo(r.x + 0.5, r.y + 2.5); R.selected = r; setTimeout(() => UI.openSheet('info', r), 350); }
      else UI.toast(`${ic('person')} ${T('No requests right now: they come with time', 'Şu an istek yok: zamanla gelir')}`, '', 3000);
      return true;
    }
    return false;
  };

  // ---- 8 placing a service: homes reached / 10 drawing: the running total ----------------------------------
  const cov = document.createElement('div'); cov.id = 'cov17'; cov.className = 'glass'; cov.hidden = true; document.body.appendChild(cov);
  let covAt = null;
  function coverage(def, g) {
    const L0 = def.lv && def.lv[0]; if (!L0 || !L0.hap || !L0.hap.r || g.x == null) return null;
    const st = LH.state, r = L0.hap.r + def.size / 2, me = { x: g.x, y: g.y };
    const homes = st.blist.filter((h) => D[h.id].cat === 'homes' && dist(h, D[h.id].size, me, def.size) <= r);
    // already reached by one of the same kind (the same service, or the same building when it is not a service)
    const same = st.blist.filter((b) => b !== g.moving && (def.svc ? D[b.id].svc === def.svc : b.id === def.id) && D[b.id].lv[b.lv || 0].hap);
    const fresh = homes.filter((h) => !same.some((b) => { const BL = D[b.id].lv[b.lv || 0]; return dist(h, D[h.id].size, b, D[b.id].size) <= BL.hap.r + D[b.id].size / 2; })).length;
    return { n: homes.length, fresh, v: L0.hap.v };
  }
  let run = null; // { def, n, gold }
  UI.barExtra = function (def, g, sub) {
    if (def.quick) {
      if (run && run.def === def && run.n) {
        const poor = LH.state.gold < G.costOf(def);
        const unit = def.road || def.cat === 'roads' ? T('tiles', 'kare') : T('placed', 'adet');
        sub.innerHTML = `<b class="sum17 ${poor ? 'poor' : ''}">${fmt(run.n)} ${unit} · ${coin}${fmt(run.gold)}</b> · ${poor ? t('tooPoor') : T('Done finishes', 'Bitti ile biter')}`;
      }
      return;
    }
    const c = g && g.chk && g.chk.ok ? coverage(def, g) : null;
    covAt = c ? { def, g } : null;
    if (!c) { cov.hidden = true; return; }
    sub.innerHTML = T(`${c.n} homes · ${c.fresh} new`, `${c.n} ev · ${c.fresh} yeni`);
    sub.classList.add('good');
    cov.innerHTML = `${ic('heart')}<span><b>${T(`Reaches ${c.n} homes`, `${c.n} evi kapsar`)}</b><small>${def.svc ? T(`${c.fresh} for the first time`, `${c.fresh} tanesi ilk kez`) : T(`+${c.v} happiness`, `+${c.v} mutluluk`)}</small></span>`;
    K.hydrateIcons(cov); cov.hidden = false; covPos();
  };
  function covPos() {
    if (!covAt || UI.mode !== 'place' || R.ghost !== covAt.g) { cov.hidden = true; covAt = null; return; }
    const { def, g } = covAt, [sx, sy] = R.tileToScreen(g.x + def.size / 2, g.y + def.size / 2);
    cov.style.left = Math.round(Math.max(90, Math.min(innerWidth - 90, sx))) + 'px'; cov.style.top = Math.round(Math.max(120, sy - 120)) + 'px';
  }
  setInterval(covPos, 120);
  UI.modeHooks.push((m) => {
    if (m === 'place' && UI.def && UI.def.quick) { if (!run || run.def !== UI.def) run = { def: UI.def, n: 0, gold: 0 }; return; }
    if (run && run.n >= 3 && (run.def.road || run.def.cat === 'roads')) UI.toast(`${ic('road')} ${T(`${fmt(run.n)} road tiles · ${coin}${fmt(run.gold)}`, `${fmt(run.n)} kare yol · ${coin}${fmt(run.gold)}`)}`, '', 2400);
    run = null; covAt = null; cov.hidden = true;
  });
  G.on('built', (nb) => {
    if (!run || UI.mode !== 'place' || nb.id !== run.def.id) return;
    run.n++; run.gold += nb.paid != null ? nb.paid : G.costOf(run.def);
    UI.updateBar();
  });

  // ---- 9 the price rise, in numbers ------------------------------------------------------------------------
  const prevCards = UI.cardsHook;
  UI.cardsHook = function (wrap) {
    if (prevCards) prevCards.apply(this, arguments);
    wrap.querySelectorAll('.card[data-id]').forEach((c) => {
      const cs = c.querySelector('.cost'); if (!cs || !cs.querySelector('.infl') || c.querySelector('.pr17')) return;
      const d = D[c.dataset.id]; if (!d || !d.cost) return;
      const now = G.costOf(d), pct = Math.round((now / d.cost - 1) * 100); if (pct < 1) return;
      cs.insertAdjacentHTML('beforebegin', `<span class="pr17"><s>${fmt(d.cost)}</s> → ${fmt(now)} · +%${pct}</span>`);
    });
  };
})();
