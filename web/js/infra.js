/* Infrastructure (loaded after civic.js):
 *  - rubbish: homes make waste once the town is a Village; landfills store it (and smell more as they fill),
 *    incinerators burn it for power, recycling centres take a share. Uncollected waste costs happiness and
 *    leaves bags by the homes. Garbage trucks ride the roads.
 *  - trams: tram stops make tram lines (the bus-line tool); rails are laid along the route, trams reach further
 *    than buses and count for more.
 *  - intercity bus terminal: tourists and faster growth.
 *  - cruise port: a big cruise ship moors every few days and brings a day of tourists.
 *  - education: schools, libraries and the university set an education level; high-tech workplaces need it.
 * State: st.x.trash, st.x.cruise, st.x.edu. */
(function () {
  const LH = window.LH, G = LH.game, UI = LH.ui, R = LH.render, A = LH.ART;
  const N = (en, tr) => ({ en, tr });
  const tr = () => LH.lang === 'tr', L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const K = () => UI.kit, ic = (n) => UI.kit.ic(n);
  const S = () => LH.state;
  const X = () => { const st = S(); st.x = st.x || {}; return st.x; };
  const short = (n) => (LH.short ? LH.short(n) : fmt(n));
  const infra = (LH.infra = {});
  function B(id, cat, o) { o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; LH.DEF_LIST.push(o); LH.DEFS[id] = o; return o; }
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const rect = (u, v, w, d, c, o) => flat([[u, v], [u + w, v], [u + w, v + d], [u, v + d]], c, o);
  const tree = (u, v, s, kind) => ({ k: 'tree', u, v, s, kind: kind || 'oak' });
  const P = (k, o) => Object.assign({ k }, o);
  const fr = (c) => ({ roof: { t: 'flat', c } });
  const lamp = (u, v) => P('lamp', { u, v, h: 22 });
  const live = (b) => !(b.bt > 0);

  // ======================================================================================
  // rubbish
  // ======================================================================================
  B('landfill', 'utilities', { stage: 1, size: 2, cost: 700, name: N('Landfill', 'Çöplük'),
    desc: N('Garbage trucks bring the town\'s rubbish here. It fills up, and the fuller it gets the more it smells. Empty it from its panel.', 'Çöp kamyonları şehrin çöpünü buraya getirir. Zamanla dolar; doldukça çevresine koku yayar. Panelinden boşaltabilirsin.'),
    trash: [30, 45], store: [400, 700], lv: [{ jobs: 3, upk: 8 }, { jobs: 4, upk: 12, up: 900 }] });
  B('incinerator', 'utilities', { stage: 3, size: 2, cost: 4200, name: N('Waste-to-Energy Plant', 'Çöp Yakma Tesisi'),
    desc: N('Burns a lot of rubbish and makes electricity from it. Pollutes the air nearby.', 'Çok miktarda çöpü yakar ve ondan elektrik üretir. Çevresinin havasını kirletir.'),
    trash: [150, 220], lv: [{ jobs: 10, upk: 45, pwS: 25, pol: { r: 5, v: 8 } }, { jobs: 12, upk: 55, pwS: 40, up: 4800, pol: { r: 5, v: 8 } }] });
  if (LH.DEFS.recycling) { LH.DEFS.recycling.trash = [40, 60]; LH.DEFS.recycling.desc = N('Turns waste into value: takes in some of the town\'s rubbish and cleans the air nearby.', 'Atığı değere çevirir: şehrin çöpünün bir kısmını alır ve çevresini temizler.'); }
  const TRASH_IDS = ['landfill', 'incinerator', 'recycling'];
  const capOf = (b) => { const d = LH.DEFS[b.id]; return d.trash ? d.trash[Math.min(d.trash.length - 1, b.lv || 0)] : 0; };
  const storeOf = (b) => { const d = LH.DEFS[b.id]; return d.store ? d.store[Math.min(d.store.length - 1, b.lv || 0)] : 0; };
  const T = () => { const x = X(); x.trash = x.trash || { f: {}, u: 0 }; return x.trash; };
  const on = (st) => !!(st && !st.demo && st.stage >= 1 && st.pop >= 80);
  const GRACE = 2; // days before uncollected rubbish starts to hurt
  infra.trashOn = () => on(S());
  // tons a day: what the town makes, what its sites can take, what is left lying around
  infra.trash = function () {
    const st = S(), t = T();
    if (!on(st)) return { make: 0, cap: 0, left: 0, u: 0 };
    let cap = 0;
    for (const b of st.blist) if (TRASH_IDS.includes(b.id) && live(b) && b.road !== false) { const f = t.f[b.uid] || 0; if (b.id !== 'landfill' || f < storeOf(b)) cap += capOf(b); }
    const make = st.pop / 60;
    return { make, cap, left: Math.max(0, make - cap), u: t.u, grace: t.since == null ? GRACE : Math.max(0, t.since + GRACE - st.day) };
  };
  G.hooks.sec.push((st) => {
    if (st.demo) return;
    const t = T();
    if (!on(st)) { t.u = 0; return; }
    const day = G.DAY_SIM || 720;
    let rest = st.pop / 60 / day; // tons this second
    const make = rest;
    // incinerators and recycling first (nothing to store), then landfills by their daily intake
    const sites = st.blist.filter((b) => TRASH_IDS.includes(b.id) && live(b) && b.road !== false);
    for (const b of sites) if (b.id !== 'landfill') { const take = Math.min(rest, capOf(b) / day); rest -= take; }
    const lfs = sites.filter((b) => b.id === 'landfill' && (t.f[b.uid] || 0) < storeOf(b));
    const lcap = lfs.reduce((a, b) => a + capOf(b) / day, 0);
    if (lcap > 0 && rest > 0) {
      const take = Math.min(rest, lcap);
      for (const b of lfs) { const sh = take * (capOf(b) / day) / lcap; t.f[b.uid] = Math.min(storeOf(b), (t.f[b.uid] || 0) + sh); }
      rest -= take;
    }
    const u = make > 0 ? rest / make : 0;
    // the first time rubbish starts (new towns and older saves alike) there are two days to set up collection
    if (t.since == null) {
      t.since = st.day;
      if (u > 0.01) setTimeout(() => { UI.toast(`${ic('recycle')} ${tr() ? 'Şehrin artık çöp üretiyor. 2 gün içinde bir çöplük kur, yoksa mutluluk düşer.' : 'Your town now makes rubbish. Build a landfill within 2 days or happiness will drop.'}`, '', 5200); }, 1200);
    }
    if (st.day < t.since + GRACE) { t.u = 0; t.pend = u; return; }
    t.pend = 0;
    t.u += (u - t.u) * 0.05;
    if (t.u < 0.002) t.u = 0;
    // forget landfills that are gone
    if (Math.random() < 0.01) for (const k in t.f) if (!st.byUid.get(+k) && !st.byUid.get(k)) delete t.f[k];
  });
  // landfills settle a little every day
  G.hooks.day.push((st) => { const t = T(); for (const k in t.f) t.f[k] = Math.max(0, t.f[k] - 4); });
  G.hooks.hap.push((st) => { const t = st.x && st.x.trash; if (!on(st) || !t || t.u < 0.02) return null; return { k: tr() ? 'Toplanmayan çöp' : 'Uncollected rubbish', v: -Math.round(14 * Math.min(1, t.u)) }; });
  // the smell grows with the fill
  LH.DEFS.landfill.polFn = (b) => { const f = Math.min(1, (T().f[b.uid] || 0) / Math.max(1, storeOf(b))); return { r: 3 + 3 * f, v: 2 + 11 * f }; };
  infra.fill = (b) => { const s = storeOf(b); return { t: T().f[b.uid] || 0, s, k: s ? Math.min(1, (T().f[b.uid] || 0) / s) : 0 }; };
  infra.emptyCost = (b) => Math.round(((T().f[b.uid] || 0) * 3) / 10) * 10;
  infra.empty = function (b) {
    const st = S(), c = infra.emptyCost(b);
    if (st.gold < c) return false;
    st.gold -= c; T().f[b.uid] = 0; G.refresh(); return true;
  };
  // garbage trucks: about one per waste site, up to five
  R.trashTrucks = function () {
    const st = S(); if (!on(st)) return 0;
    let n = 0; for (const b of st.blist) if (TRASH_IDS.includes(b.id) && live(b)) n++;
    return Math.min(5, n);
  };
  // bags by the homes when rubbish is left lying around; the mound on each landfill
  // The list from prevExtra can be a cached one (a home's seasonal dressing, life.js): it is never changed in place.
  // Adding the bags to it once per frame made it grow by two boxes every frame for as long as rubbish lay around,
  // and the game slowed down to a crawl after a few minutes. The bags and the list with the bags are cached instead.
  const prevExtra = R.extraParts;
  const bagsBy = new Map(), withBags = new WeakMap();
  R.extraParts = function (b, def) {
    const out = prevExtra ? prevExtra(b, def) : null;
    const st = S();
    if (b.id === 'landfill') {
      const f = infra.fill(b).k;
      return (out || []).concat([P('xheap', { u: 1.08, v: 1.12, r: 0.62, f })]);
    }
    if (def.cat === 'homes' && st && st.x && st.x.trash && st.x.trash.u > 0.05 && LH.world.hash(b.uid, 5, 9) < st.x.trash.u * 1.2) {
      const s = def.size;
      let bags = bagsBy.get(s);
      if (!bags) bagsBy.set(s, (bags = [box(s - 0.24, s - 0.2, 0.08, 0.07, 3, '#3a3f44', fr('#4a5056')), box(s - 0.14, s - 0.17, 0.07, 0.06, 2.6, '#454b50', fr('#555b60'))]));
      if (!out) return bags;
      let w = withBags.get(out);
      if (!w) withBags.set(out, (w = out.concat(bags)));
      return w;
    }
    return out;
  };
  A.landfill = (lv) => [rect(.04, .04, 1.92, 1.92, '#b9a888'), rect(.04, 1.6, 1.92, .36, '#a8b88a'),
    P('xfence', { u0: .06, v0: .06, u1: 1.94, v1: 1.94, part: 'back' }),
    box(.12, .12, .36, .3, 10, '#e2ddd0', { roof: { t: 'flat', c: '#c9c2b4' }, door: 1, win: { r: 1, n: 1, m: 1 } }),
    box(.12, .5, .36, .14, 1.2, '#8f9aa3', fr('#a3acaf')), // weighbridge
    P('xdigger', { u: 1.45, v: .3 }), ...(lv ? [P('xdigger', { u: .3, v: 1.3 })] : []),
    tree(1.82, 1.8, .5, 'pine'), tree(.18, 1.82, .44, 'pine')];
  A.incinerator = (lv) => [rect(.04, .04, 1.92, 1.92, '#d0ccc2'),
    box(.12, .12, 1.25, .95, 22, '#e4e0d6', { roof: { t: 'saw', h: 5, c: '#a8adb0', n: 3 }, stripe: '#5c8f62', win: { r: 1, n: 4, m: 2 }, door: 1 }),
    box(.12, 1.2, .95, .62, 9, '#c2bcae', { roof: { t: 'flat', c: '#aaa497' }, rollers: 1 }), // tipping hall
    cyl(1.62, .42, .15, lv ? 58 : 50, '#ecebe6', { bands: '#c9573f', smoke: 1, topc: '#7a7f84' }),
    box(1.38, .36, .26, .1, 3, '#8f9aa3', { z: 14 }),
    cyl(1.55, 1.3, .2, 14, '#8fa0a8', { topc: '#a7b6bd' }), cyl(1.55, 1.3, .03, 6, '#6b767c', { z: 14 }),
    P('xpylon', { u: 1.8, v: 1.75, h: 26 }), lamp(1.1, 1.85)];

  // ======================================================================================
  // trams
  // ======================================================================================
  B('tramstop', 'services', { stage: 3, cost: 900, svc: 'transit', name: N('Tram Stop', 'Tramvay Durağı'),
    desc: N('Put it beside a road, open it and tap "New line" to link tram stops. Rails are laid along the route; trams carry more than buses and reach further.', 'Yolun yanına kur, durağa dokunup "Yeni hat" ile tramvay duraklarını bağla. Güzergâha ray döşenir; tramvay otobüsten fazla yolcu taşır ve daha uzağa ulaşır.'),
    lv: [{ jobs: 3, upk: 22, pw: 2, hap: { r: 6, v: 5 } }] });
  A.tramstop = () => [rect(.06, .56, .88, .38, '#b9b5ad'), rect(.06, .56, .88, .04, '#e8c873'),
    rect(.1, .14, .8, .42, '#d8d2c4'),
    box(.2, .26, .56, .03, 12, '#c5dde6', fr('#dfe9ee')), box(.2, .29, .03, .22, 12, '#c5dde6', fr('#dfe9ee')), box(.73, .29, .03, .22, 12, '#c5dde6', fr('#dfe9ee')),
    box(.17, .23, .64, .3, 1.2, '#5c8f62', { z: 12, roof: { t: 'flat', c: '#6fa275' }, nocap: 1 }),
    box(.3, .34, .38, .08, 2.6, '#8a6038', fr('#9c7044')),
    box(.86, .5, .03, .03, 18, '#6c7177', fr('#6c7177')), box(.82, .48, .1, .02, 6, '#3f78c0', { z: 18, roof: { t: 'flat', c: '#4f8ad0' }, nocap: 1 }),
    P('queue', { u: .35, v: .7, du: .1, dv: 0, n: 2 })];

  // ======================================================================================
  // intercity bus terminal
  // ======================================================================================
  B('busterminal', 'services', { stage: 2, size: 2, cost: 2600, svc: 'transit', tour: 10, name: N('Bus Terminal', 'Otogar'),
    desc: N('Intercity coaches come and go all day. Brings tourists, and new residents settle 20% faster.', 'Şehirlerarası otobüsler gün boyu gelip gider. Turist getirir; yeni sakinler %20 daha hızlı yerleşir.'),
    lv: [{ jobs: 10, upk: 35, pw: 3, wa: 1, hap: { r: 5, v: 4 } }, { jobs: 14, upk: 45, pw: 4, wa: 2, up: 3200, hap: { r: 6, v: 5 } }] });
  A.busterminal = (lv) => {
    const p = [rect(.04, .04, 1.92, 1.92, '#c9c5bb'), rect(.1, 1.0, 1.8, .9, '#8f9296'),
      box(.1, .1, 1.8, .62, lv ? 20 : 15, '#efe5d3', { roof: { t: 'flat', c: '#d8cdb8' }, win: { r: lv ? 2 : 1, n: 6, m: 2 }, door: 1, stripe: '#c96a5b' }),
      P('xclock', { u: 1.0, v: .73, z: (lv ? 20 : 15) - 6, face: 'v', r: .1 })];
    for (const u of [.12, .66, 1.2]) p.push(P('bus', { u, v: 1.1, al: 1 }), P('bus', { u: u + .3, v: 1.18, al: 1 }));
    for (const u of [.1, .62, 1.14, 1.66]) p.push(box(u, .98, .03, .03, 13, '#a8adb0', fr('#a8adb0')));
    p.push(box(.08, .84, 1.84, .2, 1.4, '#d0d6d9', { z: 13, roof: { t: 'flat', c: '#e2e7ea' }, nocap: 1 }),
      P('xcanopylight', { u: 1, v: 1.2, r: 70 }), tree(1.86, 1.86, .4), lamp(.1, 1.9));
    return p;
  };
  G.hooks.fx.push((st) => (st.counts && st.counts.busterminal && st.blist.some((b) => b.id === 'busterminal' && live(b)) ? { growth: 1.2 } : null));

  // ======================================================================================
  // cruise port
  // ======================================================================================
  B('cruiseport', 'shops', { tab: 'water', stage: 3, size: 2, cost: 6500, needWater: true, tour: 8, name: N('Cruise Terminal', 'Kruvaziyer Limanı'),
    desc: N('Every few days a huge cruise ship moors here for a day: tourists ×1.8 and shops +15% that day. Must touch water.', 'Birkaç günde bir dev bir kruvaziyer gemisi bir günlüğüne yanaşır: o gün turist ×1,8, dükkânlar +%15. Suya bitişik olmalı.'),
    lv: [{ jobs: 12, inc: 180, pw: 3, wa: 2, hap: { r: 4, v: 3 } }, { jobs: 16, inc: 280, pw: 4, wa: 2, up: 7000, hap: { r: 5, v: 4 } }] });
  A.cruiseport = (lv) => [rect(.04, .04, 1.92, 1.92, '#d9d3c6'), rect(.04, 1.78, 1.92, .18, '#b9b2a2'),
    box(.14, .14, 1.2, .9, 13, '#f6f5f1', { roof: { t: 'gable', h: 7, c: '#5f97c9' }, win: { r: 1, n: 5, m: 2 }, door: 1, stripe: '#4f8fc0' }),
    box(1.4, .2, .45, .5, lv ? 22 : 16, '#e8eef0', { roof: { t: 'flat', c: '#cfd8dc' }, win: { r: lv ? 2 : 1, n: 2, m: 1 } }),
    box(.5, 1.1, .16, .7, 6, '#c0c6c9', { roof: { t: 'flat', c: '#d6dcde' } }), // gangway
    ...[.2, .7, 1.2, 1.7].map((u) => cyl(u, 1.86, .035, 3, '#3f4448', { topc: '#5a6066' })),
    P('xbanner', { u: 1.5, v: 1.05, z: 10, c: '#e2685a' }), P('xbanner', { u: 1.75, v: 1.1, z: 10, c: '#5f97c9' }),
    tree(1.1, 1.4, .46, 'palm'), lamp(1.86, 1.5)];
  const cruise = () => { const x = X(); x.cruise = x.cruise || { next: 0, until: 0 }; return x.cruise; };
  // the water beside the port, where the ship ties up (prefers open sea three tiles deep)
  function berth(b) {
    const W = LH.world, s = LH.DEFS[b.id].size, wet = (x, y) => { const t = W.typeAt(x, y); return t === W.T.SEA || t === W.T.SHALLOW; };
    const sides = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let best = null;
    for (const [dx, dy] of sides) {
      let n = 0;
      for (let k = 0; k < s; k++) {
        const x = dx > 0 ? b.x + s : dx < 0 ? b.x - 1 : b.x + k, y = dy > 0 ? b.y + s : dy < 0 ? b.y - 1 : b.y + k;
        if (wet(x, y) && wet(x + dx, y + dy) && wet(x + 2 * dx, y + 2 * dy)) n++;
      }
      if (n && (!best || n > best.n)) best = { n, dx, dy };
    }
    if (!best) return null;
    const { dx, dy } = best;
    return { u: b.x + s / 2 + dx * (s / 2 + 1.4), v: b.y + s / 2 + dy * (s / 2 + 1.4), d: dx !== 0 ? 1 : 0 };
  }
  infra.docked = () => { const st = S(), c = st && st.x && st.x.cruise; return !!(c && c.until > st.day && c.uid && st.byUid.get(c.uid)); };
  G.hooks.day.push((st) => {
    const ports = st.blist.filter((b) => b.id === 'cruiseport' && live(b));
    const c = cruise();
    if (!ports.length) { c.until = 0; return; }
    if (c.until > st.day) return;
    if (!c.next) c.next = st.day + 1;
    if (st.day < c.next) return;
    const b = ports[Math.floor(Math.random() * ports.length)], at = berth(b);
    if (!at) { c.next = st.day + 2; return; }
    Object.assign(c, { uid: b.uid, until: st.day + 1, next: st.day + 2 + Math.floor(Math.random() * 3) }, at);
    G.refresh();
    setTimeout(() => { UI.toast(`🛳️ ${tr() ? 'Kruvaziyer gemisi yanaştı! Bugün turist akını var (turist ×1,8).' : 'A cruise ship has moored! A day of tourists ahead (tourists ×1.8).'}`, 'good', 4200); K().sfx('event'); }, 600);
  });
  G.hooks.fx.push(() => (infra.docked() ? { tour: 1.8, shop: 1.15 } : null));
  const prevBoats = R.extraBoats;
  R.extraBoats = function () {
    const out = prevBoats ? prevBoats() : [];
    if (infra.docked()) { const c = S().x.cruise; out.push({ u: c.u, v: c.v, d: c.d, kind: 'cruise', sc: 1.7, still: 1 }); }
    return out;
  };

  // ======================================================================================
  // education
  // ======================================================================================
  const BASIC = { school: [60, 90], kindergarten: [30], library: [20, 30] };
  const HIGHER = { university: [150], library: [10, 12], sciencecenter: [40, 50], observatory: [15] };
  const TECH = new Set(['office', 'techpark', 'datacenter', 'robotics', 'stockex']);
  const seatOf = (map, b) => { const a = map[b.id]; return a ? a[Math.min(a.length - 1, b.lv || 0)] : 0; };
  infra.eduTarget = function () {
    const st = S();
    let bs = 0, hs = 0;
    for (const b of st.blist) if (live(b) && b.road !== false) { bs += seatOf(BASIC, b); hs += seatOf(HIGHER, b); }
    const pop = Math.max(1, st.pop);
    const basic = Math.min(1, bs / (pop * 0.18)), higher = Math.min(1, hs / (pop * 0.06));
    return { basic, higher, v: st.pop < 30 ? 0.65 : 0.65 * basic + 0.35 * higher, bs, hs };
  };
  infra.edu = () => { const x = X(); return x.edu == null ? infra.eduTarget().v : x.edu; };
  // full output from 70% education; half without any
  infra.eduMult = () => 0.5 + 0.5 * Math.min(1, infra.edu() / 0.7);
  G.hooks.sec.push((st) => { if (st.demo) return; const x = X(), tv = infra.eduTarget().v; x.edu = x.edu == null ? tv : x.edu + (tv - x.edu) * 0.006; });
  G.hooks.load.push((st) => { if (st.x && st.x.edu == null) st.x.edu = null; });
  G.hooks.earn.push((e) => (TECH.has(e.def.id) && !S().demo ? infra.eduMult() : 1));
  infra.TECH = TECH;

  // ---- info panels ----
  const meter = (v, cls) => `<span class="meter ${cls || ''}"><span style="width:${Math.round(v * 100)}%"></span></span>`;
  UI.infoHooks.push((b, def, building) => {
    if (building) return '';
    const st = S();
    if (b.id === 'landfill') {
      const f = infra.fill(b), c = infra.emptyCost(b);
      return `<div class="group"><h3>${tr() ? 'Doluluk' : 'Fill'}</h3><div class="line"><span class="k">${fmt(f.t)} / ${fmt(f.s)} t</span><b class="${f.k >= 1 ? 'neg' : ''}">%${Math.round(f.k * 100)}</b></div>${meter(f.k, f.k > 0.8 ? 'amber' : '')}
        <div class="line"><span class="k">${tr() ? 'Günlük kabul' : 'Takes in a day'}</span><b>${capOf(b)} t</b></div>
        ${f.k >= 1 ? `<div class="status warn">${ic('info')}${tr() ? 'Çöplük doldu: çöp kabul etmiyor ve çevresine koku yayıyor.' : 'Full: it takes no more rubbish and smells.'}</div>` : ''}
        ${f.t >= 10 ? `<div class="actions" style="margin:8px 0 12px"><button class="btn dark" data-empty ${st.gold < c ? 'disabled' : ''}>${ic('trash')}${tr() ? 'Boşalt' : 'Empty it'} · ${K().coin}${short(c)}</button></div>` : ''}</div>`;
    }
    if (b.id === 'incinerator' || b.id === 'recycling') return `<div class="line"><span class="k">${tr() ? 'Günde aldığı çöp' : 'Rubbish taken a day'}</span><b>${capOf(b)} t</b></div>`;
    if (TECH.has(b.id)) {
      const e = infra.edu(), m = infra.eduMult();
      return `<div class="status ${m >= 0.99 ? 'ok' : 'warn'}">${ic('book')}${tr() ? `Eğitim seviyesi %${Math.round(e * 100)} · gelir ×${m.toFixed(2).replace('.', ',')}` : `Education ${Math.round(e * 100)}% · income ×${m.toFixed(2)}`}${m < 0.99 ? (tr() ? ' (okul, kütüphane ve üniversite artırır)' : ' (schools, libraries and a university raise it)') : ''}</div>`;
    }
    if (BASIC[b.id] || HIGHER[b.id]) {
      const t = infra.eduTarget();
      return `<div class="line"><span class="k">${tr() ? 'Öğrenci yeri' : 'Student places'}</span><b>${seatOf(BASIC, b) + seatOf(HIGHER, b)}</b></div><div class="line"><span class="k">${tr() ? 'Şehrin eğitim seviyesi' : 'Town education'}</span><b>%${Math.round(infra.edu() * 100)}</b></div>`;
    }
    if (b.id === 'cruiseport') {
      const c = cruise(), d = infra.docked() && c.uid === b.uid;
      return `<div class="status ${d ? 'ok' : ''}">${ic('boat')}${d ? (tr() ? 'Gemi limanda: bugün turist akını!' : 'Ship in port: a day of tourists!') : (tr() ? `Sıradaki gemi: ${Math.max(1, (c.next || st.day + 1) - st.day)} gün içinde` : `Next ship in ${Math.max(1, (c.next || st.day + 1) - st.day)} days`)}</div>`;
    }
    return '';
  });
  UI.infoWire.push((body) => {
    const e = body.querySelector('[data-empty]');
    if (e) e.onclick = () => { const b = UI.sheetArg; if (b && infra.empty(b)) { K().sfx('demolish'); K().haptic('medium'); UI.refreshHUD(); UI.rerender(); } else K().sfx('error'); };
  });

  // ---- economy overview: rubbish and education ----
  const o = UI.RENDERERS.economy;
  UI.RENDERERS.economy = function (body, arg) {
    o.call(this, body, arg);
    try {
      if (UI.eTab && UI.eTab !== 'overview') return;
      const st = S(); if (!st || st.demo) return;
      const t = infra.trash(), ed = infra.edu(), m = infra.eduMult();
      const html = `<div class="group inf7"><h3>${tr() ? 'Altyapı' : 'Infrastructure'}</h3>
        ${on(st) ? `<div class="line tr18"><span class="k">${ic('recycle')}${tr() ? `Çöp · günde ${fmt(t.make)} t çıkıyor, ${fmt(t.cap)} t toplanıyor` : `Rubbish · ${fmt(t.make)} t a day, ${fmt(t.cap)} t collected`}</span><b class="${t.u > 0.02 ? 'neg' : 'pos'}">${t.u > 0.02 ? (tr() ? `%${Math.round(t.u * 100)} toplanmıyor` : `${Math.round(t.u * 100)}% left`) : t.grace > 0 && t.left > 0.01 ? (tr() ? `${t.grace} gün içinde çöplük kur` : `Build a landfill within ${t.grace} days`) : (tr() ? 'Toplanıyor' : 'Collected')}</b></div>${meter(t.make ? Math.min(1, t.cap / t.make) : 1, t.u > 0.02 ? 'amber' : '')}`
          : `<div class="line"><span class="k">${ic('recycle')}${tr() ? 'Çöp' : 'Rubbish'}</span><b>${st.stage >= 1 ? (tr() ? '80 kişide başlar' : 'Starts at 80 residents') : (tr() ? 'Köy olunca başlar' : 'From Village on')}</b></div>`}
        <div class="line"><span class="k">${ic('book')}${tr() ? 'Eğitim seviyesi' : 'Education'}</span><b>%${Math.round(ed * 100)}</b></div>${meter(ed)}
        <p class="fine" style="margin:6px 0 2px">${tr() ? `Yüksek teknoloji işyerleri (ofis, teknoloji kampüsü, veri merkezi, robot fabrikası, borsa) gelirinin ×${m.toFixed(2).replace('.', ',')} kadarını alıyor. %70 eğitimde tam çalışırlar; üniversite gerekir.` : `High-tech workplaces (offices, tech campus, data centre, robot factory, stock exchange) earn ×${m.toFixed(2)}. They run fully from 70% education; that needs a university.`}</p></div>`;
      const anchor = body.querySelector('.elx-mini') || body.querySelector('[data-open="policies"]');
      if (anchor) (anchor.closest('.actions') || anchor).insertAdjacentHTML('beforebegin', html);
      K().hydrateIcons(body);
    } catch (e) { console.error(e); }
  };
})();
