/* Little Horizon — trade.js. Loaded after news.js, before guide.js.
 *  - orders from neighbour cities: deliver a batch of what your chains make before the deadline, for a bonus
 *  - beautiful streets: a straight road with lamps, a bench and green on its sides gets a name, happiness and tourists
 *  - a new continent: at the last stage the founder can sail on; every later city starts richer (meta.legacy)
 * State lives in `st.x` (ord, streetSeen, sailed) and in the meta file (legacy, pendName). */
(function () {
  const LH = window.LH;
  const G = LH.game, UI = LH.ui, R = LH.render;
  const N = (en, tr) => ({ en, tr });
  const t = (k, v) => LH.t(k, v), L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const { ic, coin, sfx, haptic } = UI.kit;
  const S = () => LH.state;
  const X = () => { const s = S(); if (!s.x) s.x = {}; return s.x; };
  const hash = (a, b) => LH.world.hash(a | 0, b | 0, 977);
  const lang = () => (LH.lang === 'tr' ? 'tr' : 'en');
  const dur = (simS) => { const m = Math.max(10, Math.round((simS * 2) / 10) * 10), h = Math.floor(m / 60), r = m % 60; if (h >= 24) return h % 24 ? t('durDH', { d: Math.floor(h / 24), h: h % 24 }) : t('durD', { d: h / 24 }); return h ? (r ? t('durHM', { h, m: r }) : t('durH', { h })) : t('durM', { m: r }); };
  const trade = (LH.trade = {});

  // ---------- two decorations ----------
  const D = LH.DEF_LIST;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; o.unlockHidden = true; D.push(o); LH.DEFS[id] = o; return o; }
  const { box, cyl, rect } = LH.ART_KIT;
  B('friendgate', 'decor', { souvenir: true, cost: 600, tour: 4, name: N('Friendship Gate', 'Dostluk Kapısı'), desc: N('A gift from the neighbour cities, for three orders delivered on time.', 'Komşu şehirlerin hediyesi; zamanında teslim edilen üç sipariş için.'), lv: [{ hap: { r: 3, v: 7 } }] });
  B('legacystone', 'decor', { metaUnlock: true, cost: 800, tour: 3, name: N('Founder\'s Monument', 'Kurucu Anıtı'), desc: N('For sailing to a new continent. It stands in every city you found.', 'Yeni kıtaya yelken açtığın için. Kurduğun her şehirde yükselir.'), lv: [{ hap: { r: 4, v: 8 } }] });
  LH.ART.friendgate = () => [rect(.06, .3, .88, .4, '#e6dccb'), box(.14, .38, .14, .24, 28, '#eadfcd', { roof: { t: 'flat', c: '#f2e9da' } }), box(.72, .38, .14, .24, 28, '#eadfcd', { roof: { t: 'flat', c: '#f2e9da' } }),
    box(.1, .36, .8, .28, 7, '#c9775a', { z: 28, roof: { t: 'flat', c: '#d98c6a' } }), cyl(.5, .5, .08, 3, '#e8bf4f', { z: 35, topc: '#f3d77c' }),
    box(.16, .4, .1, .2, 3, '#7ea6c9', { z: 20 }), box(.74, .4, .1, .2, 3, '#e58f7a', { z: 20 })];
  LH.ART.legacystone = () => [rect(.1, .1, .8, .8, '#e3dccd'), box(.26, .26, .48, .48, 4, '#cfc8ba', { roof: { t: 'flat' } }), box(.34, .34, .32, .32, 4, '#dcd5c6', { z: 4, roof: { t: 'flat' } }),
    box(.42, .42, .16, .16, 32, '#efe9dc', { z: 8, roof: { t: 'pyr', h: 9, c: '#e8bf4f' } }), box(.41, .58, .18, .02, 5, '#b98a2f', { z: 16 })];

  // ======================================================================================
  // orders from neighbour cities
  // ======================================================================================
  const CITIES = { tr: ['Kuzeykent', 'Güneyova', 'Mavikoy', 'Taşbayır', 'Narlıdere', 'Çamlıtepe', 'Tuzla', 'Yelkenköy'], en: ['Northbury', 'Southmead', 'Bluecove', 'Stonefell', 'Pomegrove', 'Pinehill', 'Saltmarsh', 'Sailhaven'] };
  const cityName = (i) => CITIES[lang()][i % 8];
  const goodName = (g) => (LH.GOODS[g] ? L(LH.GOODS[g].name) : g);
  const ord = () => { const x = X(); if (!x.ord) x.ord = { offers: [], active: [], n: 0, seq: 0 }; return x.ord; };
  const keyOf = (c) => c.out || c.in;
  function liveGoods(st) { return ((st.econ && st.econ.chains) || []).filter((c) => c.used > 0.3 && c.inc > 0); }
  function newOffer(st) {
    const o = ord(), list = liveGoods(st);
    if (!list.length || o.offers.length + o.active.length >= 3) return null;
    const c = list[Math.floor(Math.random() * list.length)], rate = c.inc / c.used;
    const amt = Math.max(10, Math.round((c.used * (10 + Math.random() * 8)) / 5) * 5);
    const off = { id: ++o.seq, c: Math.floor(Math.random() * 8), g: keyOf(c), amt, days: Math.random() < 0.5 ? 2 : 3, gold: Math.max(300, Math.round((amt * rate * 1.5) / 10) * 10), xp: 15 + Math.round(amt / 10), exp: st.day + 1 };
    o.offers.push(off);
    return off;
  }
  trade.newOffer = () => newOffer(S());
  G.hooks.day.push((st) => {
    if (st.demo) return;
    const o = ord();
    o.offers = o.offers.filter((q) => q.exp > st.day);
    if (Math.random() < 0.65) {
      const off = newOffer(st);
      if (off && UI.toast) setTimeout(() => UI.toast(`📦 ${t('ordNew', { c: cityName(off.c), g: goodName(off.g) })}`, 'good', 3600), 1800);
    }
  });
  trade.accept = function (id) {
    const st = S(), o = ord(), i = o.offers.findIndex((q) => q.id === id);
    if (i < 0 || o.active.length >= 2) return false;
    const q = o.offers.splice(i, 1)[0];
    q.prog = 0; q.until = st.simT + q.days * G.DAY_SIM;
    o.active.push(q);
    return true;
  };
  trade.decline = function (id) { const o = ord(); o.offers = o.offers.filter((q) => q.id !== id); };
  function tickOrders(st) {
    const o = ord();
    if (!o.active.length) return;
    const chains = (st.econ && st.econ.chains) || [];
    for (let i = o.active.length - 1; i >= 0; i--) {
      const q = o.active[i];
      const c = chains.find((z) => keyOf(z) === q.g);
      const share = o.active.filter((z) => z.g === q.g).length;
      q.prog += (c ? c.used : 0) / 60 / share;
      if (q.prog >= q.amt) {
        o.active.splice(i, 1);
        o.n = (o.n || 0) + 1;
        st.gold += q.gold; st.stats.earned = (st.stats.earned || 0) + q.gold;
        G.addXP(q.xp);
        G.log('📦', 'jOrder', { c: q.c, g: q.g });
        if (UI.toast) { UI.toast(`📦 ${t('ordDone', { c: cityName(q.c) })} · ${coin}+${fmt(q.gold)}`, 'good', 3600); sfx('coin'); haptic('medium'); }
        const x = X();
        if (o.n >= 3 && !(x.souv || []).includes('friendgate')) {
          (x.souv = x.souv || []).push('friendgate');
          if (UI.toast) setTimeout(() => { UI.toast(`🎁 ${t('voySouv', { b: L(LH.DEFS.friendgate.name) })}`, 'good', 4200); sfx('mission'); }, 1400);
        }
      } else if (st.simT > q.until) {
        o.active.splice(i, 1);
        if (UI.toast) { UI.toast(`📦 ${t('ordLate', { c: cityName(q.c) })}`, 'bad', 3200); sfx('error'); }
      }
    }
  }
  UI.prodExtra = function () {
    const st = S(), o = ord();
    const row = (q, live) => {
      const p = live ? Math.min(100, (q.prog / q.amt) * 100) : 0;
      return `<div class="ord"><div class="voy-top"><span class="ve">🏙️</span><div class="mid"><b>${cityName(q.c)}</b><small>${t('ordWant', { n: fmt(q.amt), g: goodName(q.g) })} · ${live ? t('ordLeft', { d: dur(q.until - st.simT) }) : t('ordDays', { n: q.days })}</small>
        ${live ? `<span class="meter"><span style="width:${p}%"></span></span>` : ''}</div><span class="og">${coin}${fmt(q.gold)}</span></div>
        ${live ? '' : `<div class="voy-row"><button class="btn ghost" data-odec="${q.id}">${t('ordNo')}</button><button class="btn primary" data-oacc="${q.id}" ${o.active.length >= 2 ? 'disabled' : ''}>${ic('check')}${t('ordYes')}</button></div>`}</div>`;
    };
    const has = liveGoods(st).length;
    return `<div class="group"><h3>${t('orders')}${o.n ? ` · ${t('ordCount', { n: o.n })}` : ''}</h3>
      ${o.active.map((q) => row(q, true)).join('')}${o.offers.map((q) => row(q, false)).join('')}
      ${!o.active.length && !o.offers.length ? `<p class="fine" style="margin:4px 0 2px">${t(has ? 'ordWait' : 'ordNone')}</p>` : ''}</div>`;
  };
  UI.econClicks.push((e) => {
    const a = e.target.closest('[data-oacc]'), d = e.target.closest('[data-odec]');
    if (a && !a.disabled) { if (trade.accept(+a.dataset.oacc)) { sfx('select'); haptic('light'); UI.toast(`📦 ${t('ordOk')}`, 'good', 2000); } UI.rerender(); return true; }
    if (d) { trade.decline(+d.dataset.odec); sfx('tap'); UI.rerender(); return true; }
    return false;
  });
  UI.journalFmt.jOrder = (p) => (p ? t('jOrderN', { c: cityName(p.c), g: goodName(p.g) }) : t('jOrder'));

  // ======================================================================================
  // beautiful streets
  // ======================================================================================
  const NAMES = {
    tr: ['Lale Sokağı', 'Çınar Caddesi', 'Akasya Sokağı', 'Ihlamur Caddesi', 'Menekşe Sokağı', 'Manolya Sokağı', 'Begonvil Sokağı', 'Erguvan Caddesi', 'Papatya Sokağı', 'Defne Sokağı', 'Zambak Sokağı', 'Kestane Caddesi', 'Söğüt Sokağı', 'Nergis Sokağı', 'Leylak Caddesi', 'Gül Sokağı'],
    en: ['Tulip Lane', 'Plane Tree Avenue', 'Acacia Street', 'Linden Avenue', 'Violet Lane', 'Magnolia Street', 'Bougainvillea Lane', 'Redbud Avenue', 'Daisy Lane', 'Laurel Street', 'Lily Lane', 'Chestnut Avenue', 'Willow Street', 'Daffodil Lane', 'Lilac Avenue', 'Rose Lane'],
  };
  const NO_STREET = new Set(['parking', 'bridge', 'tunnel', 'railcross', 'roundabout']);
  const LAMPS = new Set(['lamp', 'glasslamp']);
  const GREEN_NAT = new Set([1, 2, 3, 5, 6, 7]);
  const isStreet = (x, y) => { const b = G.at(x, y); return !!(b && LH.DEFS[b.id].road && !NO_STREET.has(b.id) && !(b.bt > 0)); };
  function evalRun(x, y, dx, dy, len) {
    const st = S(), seen = new Set();
    let lamps = 0, benches = 0, green = 0, bad = false;
    for (let i = 0; i < len; i++) {
      const rx = x + dx * i, ry = y + dy * i;
      const rb = G.at(rx, ry); if (rb && rb.id === 'avenue') green++;
      for (const kb of [G.subAt && G.subAt(rx, ry), G.sub2At && G.sub2At(rx, ry)]) // a lamp and a bench on the street's own pavement count too
        if (kb && !(kb.bt > 0)) { if (LAMPS.has(kb.id)) lamps++; else if (kb.id === 'bench') benches++; }
      for (const s of [-1, 1]) {
        const tx = rx + dy * s, ty = ry + dx * s, b = G.at(tx, ty);
        if (b) {
          const def = LH.DEFS[b.id];
          if (def.cat === 'nature') green++;
          if (seen.has(b.uid)) continue;
          seen.add(b.uid);
          if (b.bt > 0) continue;
          for (const q of [b, G.subAt && G.subAt(tx, ty)]) if (q && !(q.bt > 0)) { if (LAMPS.has(q.id)) lamps++; else if (q.id === 'bench') benches++; } // a lamp and a bench may share a tile
          const L0 = def.lv[b.lv || 0];
          if ((def.cat === 'industry' || def.cat === 'utilities') && L0 && L0.pol) bad = true;
        } else if (GREEN_NAT.has(LH.world.tile(tx, ty).nat) && !st.cleared.has(tx + ',' + ty)) green++;
      }
    }
    const needL = Math.max(1, Math.floor(len / 5)), needG = Math.ceil(len / 2.5);
    return { x, y, dx, dy, len, lamps, benches, green, needL, needG, bad, ok: len >= 5 && lamps >= needL && benches >= 1 && green >= needG && !bad, k: (dx ? 'h' : 'v') + x + ',' + y };
  }
  // the straight run through a tile, along one direction
  function runThrough(x, y, dx, dy) {
    let x0 = x, y0 = y;
    while (isStreet(x0 - dx, y0 - dy)) { x0 -= dx; y0 -= dy; }
    let len = 0;
    while (isStreet(x0 + dx * len, y0 + dy * len) && len < 60) len++;
    return { x0, y0, len };
  }
  let streets = [], streetT = 0;
  function nameFor(k, used) {
    const [a, b] = k.slice(1).split(',').map(Number);
    let i = Math.floor(hash(a * 31 + b, k[0] === 'h' ? 3 : 7) * 16) % 16, n = 0;
    while (used.has(i) && n++ < 16) i = (i + 1) % 16;
    used.add(i);
    return i;
  }
  function scanStreets() {
    const st = S();
    if (!st || st.demo) { streets = []; return; }
    const out = [], used = new Set();
    for (const b of st.roadList) {
      const x = b.x, y = b.y;
      if (!isStreet(x, y)) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (isStreet(x - dx, y - dy)) continue; // only from the start of a run
        let len = 0;
        while (isStreet(x + dx * len, y + dy * len) && len < 60) len++;
        if (len < 5) continue;
        const r = evalRun(x, y, dx, dy, len);
        if (r.ok) { r.i = nameFor(r.k, used); out.push(r); }
      }
    }
    streets = out;
    const x = X(); x.streetSeen = x.streetSeen || [];
    for (const r of out) {
      if (x.streetSeen.includes(r.k)) continue;
      x.streetSeen.push(r.k);
      G.addXP(40);
      G.log('🌷', 'jStreet', { i: r.i });
      if (UI.toast) { UI.toast(`🌷 ${t('stNew', { s: NAMES[lang()][r.i] })}`, 'good', 3800); sfx('mission'); haptic('medium'); }
    }
  }
  trade.streets = () => streets;
  trade.scanStreets = scanStreets;
  R.streetLabels = () => streets.map((r) => ({ u: r.x + (r.dx ? r.len / 2 : 0.5), v: r.y + (r.dy ? r.len / 2 : 0.5), name: NAMES[lang()][r.i] }));
  G.hooks.hap.push(() => (streets.length ? { k: t('streetsH'), v: Math.min(6, streets.length) } : null));
  G.hooks.fx.push(() => {
    const m = G.meta(), n = Math.min(5, m.legacy || 0), f = {};
    if (streets.length) f.tour = 1 + Math.min(0.1, 0.02 * streets.length);
    if (n) f.all = 1 + 0.05 * n;
    return f;
  });
  UI.journalFmt.jStreet = (p) => (p && p.i != null ? t('jStreetN', { s: NAMES[lang()][p.i] }) : t('jStreet'));
  UI.infoHooks.push((b, def, building) => {
    if (!def.road || building || NO_STREET.has(b.id)) return '';
    const h = runThrough(b.x, b.y, 1, 0), v = runThrough(b.x, b.y, 0, 1);
    const run = h.len >= v.len ? [h, 1, 0] : [v, 0, 1];
    const r = evalRun(run[0].x0, run[0].y0, run[1], run[2], run[0].len);
    const named = streets.find((z) => z.k === r.k);
    const chip = (e, a, n, lab) => `<span class="${a >= n ? 'ok' : ''}">${e} ${lab} ${Math.min(a, n)}/${n}</span>`;
    let body;
    if (named) body = `<b>✿ ${NAMES[lang()][named.i]}</b><small>${t('stOk')}</small>`;
    else if (r.len < 5) body = `<b>${t('stTitle')}</b><small>${t('stShort', { n: r.len })}</small>`;
    else body = `<b>${t('stTitle')}</b><small>${t('stNeed')}</small>`;
    return `<div class="street ${named ? 'ok' : ''}"><span class="st-i">🌷</span><div class="st-b">${body}
      ${!named && r.len >= 5 ? `<div class="st-chk">${chip('💡', r.lamps, r.needL, t('stLamps'))}${chip('🪑', r.benches, 1, t('stBench'))}${chip('🌳', r.green, r.needG, t('stGreen'))}${r.bad ? `<span class="bad">🏭 ${t('stDirty')}</span>` : ''}</div>` : ''}</div></div>`;
  });

  // ======================================================================================
  // a new continent
  // ======================================================================================
  const legacy = () => G.meta().legacy || 0;
  trade.legacy = legacy;
  UI.heroFinal = function () {
    const st = S();
    if (!st || st.demo || st.stage < LH.STAGES.length - 1) return '';
    if (st.x && st.x.sailed) return `<div class="hero-next sail"><p>⛵ ${t('sailDone')}</p></div>`;
    return `<div class="hero-next sail"><b>🌍 ${t('sailT')}</b><p>${t('sailP')}</p><button class="btn" data-sail>⛵ ${t('sailBtn')}</button></div>`;
  };
  UI.goalClicks.push((e) => {
    if (e.target.closest('[data-sail]')) { sfx('open'); UI.openSheet('sail'); return true; }
    return false;
  });
  UI.RENDERERS.sail = function (body) {
    const n = legacy(), a = Math.min(5, n), b = Math.min(5, n + 1), free = !!G.freeSlot();
    body.innerHTML = `<div class="sh-head"><h2>${t('sailT')}<small>${t('sailSub', { n: n + 1 })}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="sail-art">⛵<span>🌍</span></div>
      <p class="voy-intro">${t('sailIntro')}</p>
      <div class="group"><h3>${t('sailGet')}</h3>
        <div class="rec-row"><span>📈</span><b>${t('sailInc')}</b><em>+%${a * 5} → +%${b * 5}</em></div>
        <div class="rec-row"><span>💰</span><b>${t('sailGold')}</b><em>${coin}${fmt(a * 1000)} → ${coin}${fmt(b * 1000)}</em></div>
        <div class="rec-row"><span>🗿</span><b>${L(LH.DEFS.legacystone.name)}</b><em>${n ? t('owned') : t('sailNew')}</em></div></div>
      <p class="fine">${t('sailFine')}</p>
      ${free ? '' : `<div class="status bad">${ic('info')}${t('sailFull')}</div>`}
      <div class="actions"><button class="btn ghost" data-x2>${t('sailLater')}</button><button class="btn primary" data-go ${free ? '' : 'disabled'}>⛵ ${t('sailGo')}</button></div>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.querySelector('[data-x2]').onclick = () => { sfx('tap'); UI.openSheet('missions'); };
    body.querySelector('[data-go]').onclick = (e) => { if (!e.currentTarget.disabled) sail(); };
  };
  function sail() {
    const st = S();
    if (!st || st.demo || st.stage < LH.STAGES.length - 1 || (st.x && st.x.sailed) || !G.freeSlot()) return false;
    const m = G.meta();
    m.legacy = (m.legacy || 0) + 1;
    m.unl = m.unl || []; if (!m.unl.includes('legacystone')) m.unl.push('legacystone');
    m.pendName = t('sailName', { n: m.legacy });
    G.saveMeta();
    X().sailed = true;
    G.log('⛵', 'jSailed');
    G.save();
    sfx('mission'); haptic('medium');
    UI.newCity();
    return true;
  }
  trade.sail = sail;
  G.hooks.load.push((st, isNew) => {
    streets = []; streetT = 0;
    if (!isNew || st.demo) return;
    const m = G.meta();
    if (m.pendName) { st.name = m.pendName; delete m.pendName; G.saveMeta(); }
    const n = Math.min(5, m.legacy || 0);
    if (n && st.scenario !== 'weekly') {
      st.gold += 1000 * n;
      if (UI.toast) setTimeout(() => UI.toast(`🗿 ${t('legacyGift', { g: fmt(1000 * n), p: n * 5 })}`, 'good', 4200), 2400);
    }
  });

  // ---------- badges and ticking ----------
  if (LH.BADGES) {
    LH.BADGES.push({ id: 'trader', e: '📦', c: '#c9775a', test: (st) => ((st.x.ord && st.x.ord.n) || 0) >= 10, name: N('Trading Partner', 'Ticaret Ortağı'), desc: N('Deliver 10 orders to neighbour cities.', 'Komşu şehirlere 10 sipariş teslim et.') });
    LH.BADGES.push({ id: 'streets', e: '🌷', c: '#e9a3b8', test: (st) => (st.x.streetSeen || []).length >= 3, name: N('Garden Streets', 'Bahçe Sokakları'), desc: N('Make 3 beautiful streets.', '3 güzel sokak yap.') });
  }
  G.hooks.sec.push((st) => {
    if (st.demo) return;
    tickOrders(st);
    if (++streetT % 6 === 1) scanStreets();
  });

  LH.addStrings('en', {
    orders: 'Orders from neighbours', ordCount: '{n} delivered', ordWant: 'Wants {n} {g}', ordDays: '{n} days to deliver', ordLeft: '{d} left', ordYes: 'Accept', ordNo: 'Decline', ordOk: 'Order accepted. Your production fills it on its own.',
    ordNew: '{c} wants to buy {g}. See Economy › Production.', ordDone: 'Order delivered to {c}', ordLate: 'The order for {c} ran out of time', ordWait: 'Neighbour cities send orders in the morning. Keep your chains busy.',
    ordNone: 'Make goods (farms, mills, fishing…) and neighbour cities will send orders.', jOrder: 'An order went out to a neighbour city', jOrderN: '{g} delivered to {c}',
    streetsH: 'Beautiful streets', stTitle: 'Beautiful street', stOk: 'A beautiful street: more happiness and tourists.', stShort: 'Straight roads of 5 tiles or more can become beautiful streets (this one: {n}).',
    stNeed: 'Line it with lamps, a bench and greenery, away from smoky industry:', stLamps: 'lamps', stBench: 'bench', stGreen: 'green', stDirty: 'industry next to it',
    stNew: 'New beautiful street: {s}', jStreet: 'A beautiful street got its name', jStreetN: '{s} got its name',
    sailT: 'A new continent', sailSub: 'Founder voyage {n}', sailP: 'The town is complete. Sail on and found a new city, with a founder\'s bonus.', sailBtn: 'Prepare the voyage',
    sailDone: 'A ship left this city for a new continent. Its founder\'s bonus lives on.', sailIntro: 'This city stays in your saves, just as it is. You start a fresh city on a new map, and every city you found after this one starts stronger.',
    sailGet: 'Founder\'s bonus (up to 5 voyages)', sailInc: 'Income in every city', sailGold: 'Starting gold for new cities', sailNew: 'New', sailFine: 'Weekly challenges keep their usual rules.',
    sailFull: 'All save slots are full. Delete a city in Saves first.', sailLater: 'Not yet', sailGo: 'Set sail', sailName: 'New Continent {n}', jSailed: 'A ship sailed for a new continent',
    legacyGift: 'Founder\'s bonus: +{g} gold, +{p}% income',
  });
  LH.addStrings('tr', {
    orders: 'Komşu siparişleri', ordCount: '{n} teslim', ordWant: '{n} {g} istiyor', ordDays: 'Teslim için {n} gün', ordLeft: '{d} kaldı', ordYes: 'Kabul et', ordNo: 'Reddet', ordOk: 'Sipariş alındı. Üretimin onu kendiliğinden doldurur.',
    ordNew: '{c} senden {g} almak istiyor. Ekonomi › Üretim\'e bak.', ordDone: '{c} siparişi teslim edildi', ordLate: '{c} siparişinin süresi doldu', ordWait: 'Komşu şehirler siparişlerini sabah gönderir. Üretim zincirlerin çalışsın.',
    ordNone: 'Mal üret (çiftlik, değirmen, balıkçılık…) ve komşu şehirler sipariş göndersin.', jOrder: 'Komşu şehre bir sipariş gönderildi', jOrderN: '{c} şehrine {g} teslim edildi',
    streetsH: 'Güzel sokaklar', stTitle: 'Güzel sokak', stOk: 'Güzel bir sokak: daha çok mutluluk ve turist.', stShort: 'En az 5 karelik düz yollar güzel sokak olabilir (bu yol: {n}).',
    stNeed: 'Kenarına lamba, bank ve yeşillik koy, dumanlı sanayiden uzak tut:', stLamps: 'lamba', stBench: 'bank', stGreen: 'yeşil', stDirty: 'yanında sanayi var',
    stNew: 'Yeni güzel sokak: {s}', jStreet: 'Bir güzel sokak adını aldı', jStreetN: '{s} adını aldı',
    sailT: 'Yeni kıta', sailSub: 'Kurucu seferi {n}', sailP: 'Kasaba tamamlandı. Yelken aç ve kurucu bonusuyla yeni bir şehir kur.', sailBtn: 'Seferi hazırla',
    sailDone: 'Bu şehirden yeni kıtaya bir gemi yola çıktı. Kurucu bonusu yaşamaya devam ediyor.', sailIntro: 'Bu şehir kayıtlarında olduğu gibi kalır. Yeni bir haritada sıfırdan başlarsın ve bundan sonra kurduğun her şehir daha güçlü başlar.',
    sailGet: 'Kurucu bonusu (en fazla 5 sefer)', sailInc: 'Her şehirde gelir', sailGold: 'Yeni şehirlerde başlangıç altını', sailNew: 'Yeni', sailFine: 'Haftalık meydan okumalar kendi kurallarıyla oynanır.',
    sailFull: 'Bütün kayıt yerleri dolu. Önce Kayıtlar\'dan bir şehri sil.', sailLater: 'Şimdi değil', sailGo: 'Yelken aç', sailName: 'Yeni Kıta {n}', jSailed: 'Yeni kıtaya bir gemi yola çıktı',
    legacyGift: 'Kurucu bonusu: +{g} altın, +%{p} gelir',
  });
})();
