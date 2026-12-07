/* Little Horizon — v7 roads, rails and traffic. Loaded after city2.js, before main.js.
 *  - road types: tree-lined avenue, intercity road, roundabout, junction with traffic lights, tunnel through hills and rock
 *  - railway: rail tiles and level crossings; trains run between train stations joined by rail
 *  - watermill (the existing metro station now also takes cars off the roads)
 *  - traffic: busy towns with too few roads get jams; transit, roundabouts and lights ease them
 * Drawing lives in render.js (road tiles, trains, tunnel mounds); this file owns the defs and the numbers. */
(function () {
  const LH = window.LH;
  const G = LH.game, UI = LH.ui;
  const N = (en, tr) => ({ en, tr });
  const t = (k, v) => LH.t(k, v);
  const D = LH.DEF_LIST;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const { box, cyl, rect, tree, P } = LH.ART_KIT;
  const A = LH.ART;

  // ======================================================================================
  // defs
  // ======================================================================================
  B('avenue', 'roads', { stage: 2, cost: 45, quick: true, paint: true, road: true, name: N('Tree-lined Avenue', 'Ağaçlı Bulvar'), desc: N('A wide road with a green median and trees. Carries more traffic.', 'Ortası yeşil, kenarı ağaçlı geniş yol. Daha çok trafik taşır.'), lv: [{ hap: { r: 2, v: 2 } }] });
  // intercity road: four lanes and a barrier, faster cars, no pavement; homes beside it still count as on a road,
  // but its noise takes a little off their happiness (pol, like a workshop's noise)
  B('highway', 'roads', { stage: 2, cost: 30, quick: true, paint: true, road: true, name: N('Intercity Road', 'Şehirlerarası Yol'), desc: N('Four lanes with a barrier in the middle. Cars go faster and it carries a lot of traffic, but homes right beside it find it a little noisy. No pavement.', 'Ortası bariyerli dört şeritli yol. Arabalar daha hızlı gider, çok trafik taşır; ama hemen yanındaki evler gürültüden biraz rahatsız olur. Kaldırımı yoktur.'), lv: [{ pol: { r: 1, v: 1 } }] });
  B('roundabout', 'roads', { stage: 2, cost: 140, quick: true, paint: true, road: true, name: N('Roundabout', 'Göbekli Kavşak'), desc: N('Keeps a busy junction flowing. Best where three or four roads meet.', 'Yoğun bir kavşağı akıcı tutar. Üç ya da dört yolun buluştuğu yere koy.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('signal', 'roads', { stage: 2, cost: 110, quick: true, paint: true, road: true, name: N('Traffic Lights', 'Işıklı Kavşak'), desc: N('A junction with traffic lights. Cars wait their turn.', 'Trafik ışıklı kavşak. Arabalar sırasını bekler.'), lv: [{}] });
  B('tunnel', 'roads', { stage: 2, cost: 240, quick: true, paint: true, road: true, onRock: true, name: N('Tunnel', 'Tünel'), desc: N('Takes a road through hills and rock. Only on hills and rocky ground.', 'Yolu tepelerin ve kayalıkların içinden geçirir. Sadece tepe ve kayalık zemine.'), lv: [{}] });
  B('rail', 'roads', { stage: 3, cost: 40, quick: true, paint: true, rail: true, name: N('Railway', 'Demiryolu'), desc: N('Lay track from one train station to another and trains start running.', 'Bir tren istasyonundan ötekine ray döşe, trenler çalışmaya başlasın.'), lv: [{}] });
  B('railcross', 'roads', { stage: 3, cost: 90, quick: true, paint: true, road: true, rail: true, name: N('Level Crossing', 'Hemzemin Geçit'), desc: N('Where a railway crosses a road. Works as both.', 'Demiryolunun yolu kestiği yer. İkisi gibi de çalışır.'), lv: [{}] });
  B('watermill', 'utilities', { stage: 1, cost: 650, needWater: true, tour: 4, name: N('Watermill', 'Su Değirmeni'), desc: N('A wooden wheel turned by the river. A little power and a pretty view. Must touch water.', 'Nehrin çevirdiği tahta çark. Biraz enerji ve güzel bir manzara. Suya bitişik olmalı.'),
    lv: [{ pwS: 14, upk: 4, hap: { r: 3, v: 4 } }] });

  A.watermill = () => [rect(.04, .04, .92, .92, '#d4cdb8'), rect(.66, .1, .3, .8, '#86c0cf'),
    box(.1, .18, .52, .6, 15, '#d6d0c4', { roof: { t: 'gablev', h: 11, c: '#8a5a48' }, win: { r: 1, n: 1, m: 1 }, door: 1 }),
    box(.62, .44, .1, .1, 3, '#8a6a48', { z: 8 }), P('wwheel', { u: .76, v: .5, z: 9, r: .3 }), tree(.2, .88, .4)];

  // ======================================================================================
  // railway network: which stations are joined, and the track between them
  // ======================================================================================
  const railOf = (b) => !!b && !!LH.DEFS[b.id].rail;
  let net = { key: '', routes: [], linked: 0 };
  function network(st) {
    st = st || LH.state;
    if (!st) return net;
    let key = '';
    const stations = [];
    for (const b of st.blist) {
      if (b.id === 'trainstation' && !(b.bt > 0)) { stations.push(b); key += 's' + b.x + ',' + b.y; }
      else if (LH.DEFS[b.id].rail) key += 'r' + b.x + ',' + b.y;
    }
    if (key === net.key) return net;
    const routes = [], linked = new Set(), seen = new Set();
    const at = (x, y) => G.at(x, y);
    const access = (s) => {
      const out = [], n = LH.DEFS[s.id].size;
      for (let k = 0; k < n; k++) for (const [x, y] of [[s.x + k, s.y - 1], [s.x + k, s.y + n], [s.x - 1, s.y + k], [s.x + n, s.y + k]]) if (railOf(at(x, y))) out.push([x, y]);
      return out;
    };
    const touches = (x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = at(x + dx, y + dy); if (o && o.id === 'trainstation' && !(o.bt > 0)) return o; } return null; };
    for (const s of stations) {
      // breadth-first along the track to every other station; each station runs a train to its nearest neighbour
      const start = access(s);
      if (!start.length) continue;
      const prev = new Map(), q = [];
      for (const [x, y] of start) { prev.set(x + ',' + y, null); q.push([x, y]); }
      let found = null;
      while (q.length && !found) {
        const [x, y] = q.shift();
        const o = touches(x, y);
        if (o && o !== s) { found = [x, y, o]; break; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
          if (prev.has(k) || !railOf(at(nx, ny))) continue;
          prev.set(k, [x, y]); q.push([nx, ny]);
        }
      }
      if (!found) continue;
      const o = found[2];
      linked.add(s.uid); linked.add(o.uid);
      const pk = Math.min(s.uid, o.uid) + '-' + Math.max(s.uid, o.uid);
      if (seen.has(pk)) continue;
      seen.add(pk);
      const path = [];
      for (let c = [found[0], found[1]]; c; c = prev.get(c[0] + ',' + c[1])) path.push(c);
      path.reverse();
      if (path.length >= 2) routes.push({ a: s.uid, b: o.uid, path, id: pk });
    }
    net = { key, routes, linked: linked.size };
    return net;
  }
  LH.rail = { network, isRail: railOf };

  // ======================================================================================
  // traffic
  // ======================================================================================
  const CAP = { road: 30, avenue: 48, highway: 64, cobble: 16, bridge: 30, tunnel: 30, roundabout: 60, signal: 50, railcross: 22, parking: 12 };
  const tr = { level: 0, ratio: 0, transit: 0, jf: 1, load: new Map(), key: '' };
  function compute(st) {
    if (!st || st.demo) { tr.level = 0; return tr; }
    let cap = 0, homes = 0, buses = 0, junctions = 0, managed = 0;
    for (const b of st.roadList || []) {
      cap += CAP[b.id] != null ? CAP[b.id] : 30;
      let n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = G.at(b.x + dx, b.y + dy); if (o && LH.DEFS[o.id].road) n++; }
      if (n >= 3) { junctions++; if (b.id === 'roundabout' || b.id === 'signal') managed++; }
    }
    for (const b of st.blist) { const d = LH.DEFS[b.id]; if (d.cat === 'homes') homes++; else if (b.id === 'busstop' && !(b.bt > 0)) buses++; }
    const e = st.econ || {};
    const lineShare = homes ? Math.min(1, (e.lineHomes || 0) / homes) : 0;
    const metros = st.counts.metro || 0, rails = network(st).linked;
    const tramShare = homes ? Math.min(1, (e.tramHomes || 0) / homes) : 0;
    const transit = Math.min(0.65, lineShare * 0.35 + tramShare * 0.15 + Math.min(0.1, buses * 0.02) + Math.min(0.3, rails * 0.08) + Math.min(0.36, metros * 0.06));
    const pol = (LH.life && LH.life.policyFx && LH.life.policyFx().traffic) || 1;
    const demand = Math.max(0, st.pop - 400) * (1 - transit) * pol;
    // unmanaged junctions are where the queues start
    const jf = junctions ? 1 - 0.45 * (managed / junctions) : 1;
    const ratio = cap ? (demand / cap) * jf : 0;
    tr.level = Math.max(0, Math.min(1, (ratio - 0.7) / 0.9));
    tr.ratio = ratio; tr.transit = transit; tr.jf = jf; tr.cap = cap; tr.demand = demand; tr.junctions = junctions; tr.managed = managed;
    return tr;
  }
  // how busy each road tile is (0..1): the town-wide level, weighted by how much is built around the tile
  function computeLoad(st) {
    const w = new Map();
    for (const b of st.blist) {
      const d = LH.DEFS[b.id];
      if (d.cat === 'roads' || d.cat === 'nature' || d.cat === 'decor' || b.bt > 0) continue;
      const L = d.lv[b.lv || 0], v = (L.pop || 0) + (L.jobs || 0) * 0.7;
      if (!v) continue;
      const s = d.size, cx = b.x + s / 2, cy = b.y + s / 2;
      for (let y = Math.floor(cy - 4); y <= cy + 4; y++) for (let x = Math.floor(cx - 4); x <= cx + 4; x++) {
        const k = x + ',' + y;
        w.set(k, (w.get(k) || 0) + v / (1 + Math.abs(x + 0.5 - cx) + Math.abs(y + 0.5 - cy)));
      }
    }
    const roads = st.roadList || [];
    let sum = 0, n = 0;
    for (const r of roads) { const v = w.get(r.x + ',' + r.y) || 0; sum += v; n++; }
    const avg = n ? sum / n : 1;
    const easeAt = (x, y) => {
      let f = 1;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = G.at(x + i, y + j); if (o && (o.id === 'roundabout' || o.id === 'signal')) f = Math.min(f, i || j ? 0.65 : 0.5); }
      return f;
    };
    tr.load = new Map();
    for (const r of roads) {
      const rel = avg ? (w.get(r.x + ',' + r.y) || 0) / avg : 0;
      const kind = r.id === 'avenue' ? 0.7 : r.id === 'highway' ? 0.5 : r.id === 'parking' ? 0.3 : 1;
      tr.load.set(r.x + ',' + r.y, Math.max(0, Math.min(1, tr.level * 1.25 * Math.min(1.8, rel) * kind * easeAt(r.x, r.y))));
    }
  }
  LH.traffic = {
    get level() { return tr.level; },
    label: () => t(tr.level < 0.15 ? 'trafficLow' : tr.level < 0.55 ? 'trafficMid' : 'trafficHigh'),
    info: () => tr,
    loadAt: (x, y) => tr.load.get(x + ',' + y) || 0,
    compute,
  };
  let tick = 0;
  G.hooks.sec.push((st) => { compute(st); if (++tick % 4 === 0 || !tr.load.size) computeLoad(st); });
  G.hooks.load.push((st) => { net = { key: '', routes: [], linked: 0 }; tr.load = new Map(); compute(st); computeLoad(st); });
  G.hooks.hap.push(() => (tr.level > 0.02 ? { k: t('trafficH'), v: -Math.round(tr.level * 8) } : null));
  // linked train stations bring visitors
  G.hooks.fx.push((st) => { const n = network(st).linked; return n ? { tour: 1 + Math.min(0.24, n * 0.04) } : null; });

  // info: train stations say whether they are joined to the network, roads show how busy they are
  UI.infoHooks.push((b, def, building) => {
    if (building) return '';
    if (b.id === 'trainstation') {
      const n = network(), on = n.routes.some((r) => r.a === b.uid || r.b === b.uid);
      return `<div class="status ${on ? 'ok' : 'warn'}" style="margin-bottom:12px">${UI.kit.ic(on ? 'check' : 'info')}${t(on ? 'railOn' : 'railOff')}</div>`;
    }
    return '';
  });

  LH.addStrings('en', {
    trafficH: 'Traffic', viewTraffic: 'Traffic', onlyRock: 'Only on hills and rocky ground',
    railOn: 'Trains running to another station', railOff: 'Lay railway to another train station to start trains',
    trafficKpi: 'Traffic', trafficLow: 'Flowing', trafficMid: 'Busy', trafficHigh: 'Jammed',
  });
  LH.addStrings('tr', {
    trafficH: 'Trafik', viewTraffic: 'Trafik', onlyRock: 'Sadece tepe ve kayalık zemine',
    railOn: 'Başka bir istasyona tren işliyor', railOff: 'Trenlerin çalışması için başka bir tren istasyonuna ray döşe',
    trafficKpi: 'Trafik', trafficLow: 'Akıcı', trafficMid: 'Yoğun', trafficHigh: 'Sıkışık',
  });
})();
