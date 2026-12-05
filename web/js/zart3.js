/* round-3 building art: richer drawings for landmarks, stadiums, industry, transport and civic buildings */
(function () {
  const LH = window.LH, A = LH.ART;
  const C = { stone: '#d6d0c4', steel: '#a8adb0', glass: '#a9c3d1', water: '#86c0cf', cream: '#efe5d3', white: '#f3f1ea' };
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const rect = (u, v, w, d, c, o) => flat([[u, v], [u + w, v], [u + w, v + d], [u, v + d]], c, o);
  const tree = (u, v, s, kind, o) => Object.assign({ k: 'tree', u, v, s, kind: kind || 'oak' }, o || {});
  const P = (k, o) => Object.assign({ k }, o);
  const swap = (n, id, fn) => { const old = A[id]; if (!old) return; A[id] = (lv) => fn(lv || 0, old); };

  // 1 stock exchange: glass tower over a stone colonnade, the market ticker across the glass
  swap(1, 'stockex', () => [rect(.04, .04, 1.92, 1.92, '#e2dccd'),
    box(.22, .14, 1.5, 1.14, 48, '#9fbacb', { roof: { t: 'flat', c: '#e3e7e8' }, win: { r: 9, n: 6, m: 5, tight: 1 } }),
    box(.12, 1.28, 1.76, .5, 16, '#efe9dc', { roof: { t: 'flat', c: '#dcd4c3' }, door: 1 }),
    P('cols', { u0: .3, u1: 1.7, v: 1.84, h: 14, n: 7 }),
    P('ticker', { u0: .3, u1: 1.66, v: 1.285, z: 32 }),
    P('flag', { u: 1.9, v: 1.9, z: 0, h: 26, c: '#5fd08a' }), P('flag', { u: .1, v: 1.9, z: 0, h: 26, c: '#4f6782' }), tree(1.9, .2, .5), tree(.12, .2, .5)]);
  // 2 crystal dome: a real glass lattice dome with the palm house inside
  swap(2, 'crystaldome', () => [rect(.05, .05, 1.9, 1.9, C.stone), P('path', { pts: [[.9, 1.4], [1.1, 1.4], [1.1, 1.95], [.9, 1.95]] }),
    tree(.85, .8, .55, 'palm', { z: 1 }), tree(1.15, 1.05, .45, 'palm', { z: 1 }), tree(1.1, .7, .4),
    P('xdome', { u: 1, v: .95, r: .8, h: 58 }), P('spire', { u: 1, v: .95, z: 58, h: 14 }),
    tree(.22, .22, .5), tree(1.8, .25, .5), tree(.22, 1.78, .5), tree(1.8, 1.78, .5), P('blooms', { u0: 1.3, u1: 1.9, v0: 1.5, v1: 1.9 }), P('lights', { u0: .2, u1: 1.8, v: 1.9, z: 10 })]);
  // 4 + 5 stadiums: seat rows with a crowd, a roof over the main stand, real floodlight masts
  const arena = (o) => [rect(.02, .02, 1.96, 1.96, '#d6d0c4'), P('xpitch', { u0: .36, v0: .42, u1: 1.64, v1: 1.52 }),
    P('xstand', { side: 'n', u0: .1, u1: 1.9, v0: .06, v1: .4, h: o.hn, cols: o.cols, rows: 7 }),
    P('xstand', { side: 'w', u0: .06, u1: .34, v0: .4, v1: 1.56, h: o.hw, cols: o.cols, rows: 5 }),
    ...(o.roof ? [box(.18, .07, .03, .03, 10, C.steel, { z: o.hn }), box(1.0, .07, .03, .03, 10, C.steel, { z: o.hn }), box(1.8, .07, .03, .03, 10, C.steel, { z: o.hn }),
      box(.1, .02, 1.8, .24, 1.6, '#f3efe4', { z: o.hn + 10, roof: { t: 'flat', c: o.roof } })] : []),
    P('xstand', { side: 'e', u0: 1.66, u1: 1.94, v0: .4, v1: 1.56, h: 10, cols: o.cols }),
    P('xstand', { side: 's', u0: .1, u1: 1.9, v0: 1.54, v1: 1.92, h: 10, cols: o.cols }),
    P('xflood', { u: .05, v: .05, h: 56 }), P('xflood', { u: 1.95, v: .05, h: 56 }), P('xflood', { u: .05, v: 1.95, h: 56 }), P('xflood', { u: 1.95, v: 1.95, h: 56 }),
    P('flag', { u: 1, v: .06, z: o.hn + (o.roof ? 12 : 0), h: 14, c: o.flag })];
  swap(4, 'citystadium', (lv) => arena({ hn: lv ? 30 : 24, hw: 18, cols: lv ? ['#6f97ba', '#f3efe4'] : ['#d9705f', '#f3efe4'], roof: lv ? '#7ea6c9' : '#e58f7a', flag: '#e58f7a' }));
  swap(5, 'stadium', () => arena({ hn: 22, hw: 16, cols: ['#86ad73', '#e8c873'], roof: null, flag: '#5f97c9' }));
  // 6 fun park: the coaster gets lattice supports, a two-rail track and a train
  swap(6, 'funpark', (lv, old) => old(lv).map((p) => (p.k === 'coaster' ? Object.assign({}, p, { k: 'xcoaster' }) : p)));
  // 7 warehouse: ribbed walls, a loading dock with three roller doors, pallets and a forklift
  swap(7, 'warehouse', (lv) => { const h = [18, 22][lv]; return [rect(.04, .04, .92, .92, '#cfc9bc'),
    box(.08, .1, .84, .6, h, '#b9aea0', { roof: { t: 'gable', h: 7, c: '#8f9aa3' }, rollers: 3 }), P('xribs', { u0: .08, u1: .92, v0: .1, v1: .7, h, c: '#b9aea0' }),
    box(.08, .7, .84, .1, 3, '#a9a397', { roof: { t: 'flat', c: '#c2bcae' } }), box(.12, .7, .76, .1, .6, '#e8b93f', { z: 3, roof: { t: 'flat', c: '#e8b93f' } }),
    P('crate', { u: .86, v: .9, c: '#d8b26a' }), P('crate', { u: .86, v: .9, c: '#cfa75d', z: 5 }), P('xfork', { u: .4, v: .85 })]; });
  // 8 wind turbines: tapered towers, a nacelle and shaded blades with red tips
  swap(8, 'windmill', (lv) => [cyl(.5, .5, .14, 1.5, '#d9d4c8'), P('xturbine', { u: .5, v: .5, h: lv ? 72 : 60, r: lv ? 30 : 24 })]);
  swap(8, 'offshore', (lv) => [cyl(.5, .5, .2, 6, '#e8c873', { topc: '#cfc6b0' }), P('xturbine', { u: .5, v: .5, z0: 6, h: lv ? 78 : 66, r: lv ? 32 : 26 })]);
  // 9 quarry: cut faces with strata, gravel cones, cut blocks and a working excavator
  swap(9, 'quarry', (lv) => [rect(.04, .04, 1.92, 1.92, '#c9c3b5'),
    box(.08, .08, 1.84, .45, 18, '#a49d8f', { roof: { t: 'flat', c: '#bdb7a9' } }), P('xstrata', { u0: .08, u1: 1.92, v: .53, z1: 18 }),
    box(.08, .53, 1.2, .4, 11, '#ada698', { roof: { t: 'flat', c: '#c4beb0' } }), P('xstrata', { u0: .08, u1: 1.28, v: .93, z1: 11 }),
    box(.08, .93, .6, .38, 5, '#b6b0a2', { roof: { t: 'flat', c: '#cbc5b7' } }),
    cyl(1.6, .78, .2, 1, '#d8d2c4', { top: 12, topc: '#e0dbcf' }), cyl(1.35, .72, .14, 1, '#cfc8b8', { top: 8, topc: '#d8d2c4' }),
    box(1.32, 1.28, .22, .18, 5, '#f1ede5', { roof: { t: 'flat', c: '#faf8f3' } }), box(1.58, 1.26, .2, .18, 5, '#e6e1d6', { roof: { t: 'flat', c: '#f1ede5' } }), box(1.42, 1.3, .2, .16, 5, '#f6f3ec', { z: 5, roof: { t: 'flat', c: '#ffffff' } }),
    P('xdigger', { u: .95, v: 1.32 }),
    ...(lv ? [box(1.6, 1.6, .3, .26, 9, '#efe5d3', { roof: { t: 'flat', c: '#8a8f93' }, win: { r: 1, n: 1, m: 1 }, door: 1 })] : [])]);
  // 10 airport: marked runway with edge lights, glass terminal with a jet bridge, a real control tower and parked jets
  swap(10, 'airport', (lv) => [rect(.02, .02, 1.96, 1.96, '#c4c1b9'), rect(.08, 1.22, 1.84, .5, '#7f8386'), P('xrunway', { u0: .1, u1: 1.9, v0: 1.24, v1: 1.7 }),
    rect(.08, .74, 1.3, .44, '#b3b0a8'), P('lines', { u0: .2, u1: 1.3, v0: .78, v1: .8, n: 5, c: '#e8c873' }),
    box(.1, .12, 1.05, .55, 20, '#dfe9ee', { roof: { t: 'flat', c: '#eef2f3' }, win: { r: 1, n: 6, m: 2, tight: 1 }, door: 1, stripe: '#5f97c9' }),
    box(.5, .67, .1, .2, 2, '#cfd6da', { z: 6, roof: { t: 'flat', c: '#e3e7e8' } }),
    cyl(1.6, .42, .08, 40, '#eef0ef'), cyl(1.6, .42, .19, 9, '#8fb4c9', { z: 40, topc: '#4f6782' }), cyl(1.6, .42, .2, 1.6, '#e9eef0', { z: 49 }), P('spire', { u: 1.6, v: .42, z: 50.6, h: 12 }),
    P('xplane', { u: .4, v: .98, c: '#5f97c9' }), ...(lv ? [P('xplane', { u: .98, v: 1.0, c: '#e2685a' })] : [])]);
  // 11 castle: battlements on every wall, banners on the keep and a gate in the front wall
  swap(11, 'castle', () => { const wall = '#d2c4a8', roof = '#8a5a48', top = '#c2b495'; return [rect(.02, .02, 1.96, 1.96, '#c9bda3'),
    box(.12, .12, 1.76, .16, 16, wall, { roof: { t: 'flat', c: top } }), P('xcren', { u0: .12, v0: .12, u1: 1.88, v1: .28, z: 16 }),
    box(.12, .28, .16, 1.6, 16, wall, { roof: { t: 'flat', c: top } }), P('xcren', { u0: .12, v0: .28, u1: .28, v1: 1.88, z: 16 }),
    box(.55, .5, .9, .8, 30, '#ddd0b6', { roof: { t: 'flat', c: top }, win: { r: 2, n: 2, m: 2 } }), P('xcren', { u0: .55, v0: .5, u1: 1.45, v1: 1.3, z: 30, c: '#ddd0b6' }),
    P('xbanner', { u: .72, v: 1.3, z: 27, c: '#c96a5b' }), P('xbanner', { u: 1.18, v: 1.3, z: 27, c: '#4f6782' }),
    cyl(.2, .2, .2, 30, wall, { top: 16, topc: roof }), cyl(1.8, .2, .2, 30, wall, { top: 16, topc: roof }), cyl(.2, 1.8, .2, 30, wall, { top: 16, topc: roof }),
    box(1.72, .28, .16, 1.6, 16, wall, { roof: { t: 'flat', c: top } }), P('xcren', { u0: 1.72, v0: .28, u1: 1.88, v1: 1.72, z: 16 }),
    box(.28, 1.72, 1.44, .16, 16, wall, { roof: { t: 'flat', c: top } }), P('xcren', { u0: .28, v0: 1.72, u1: 1.72, v1: 1.88, z: 16 }),
    P('xarch', { u: 1, v: 1.88, w: .3, h: 12, bars: 1, glow: 1 }),
    cyl(1.8, 1.8, .2, 30, wall, { top: 16, topc: roof }), cyl(1, .9, .2, 52, '#e3d6bd', { top: 18, topc: roof }), P('flag', { u: 1, v: .9, z: 70, h: 18, c: '#c96a5b' })]; });
  // 12 city gate: a gatehouse wall with an arched passage and battlements between the towers
  swap(12, 'citygate', () => [rect(.3, .62, .4, .38, '#d9cfb8'),
    box(.05, .3, .25, .4, 30, '#d6c7ad', { roof: { t: 'pyr', h: 9, c: '#a7604b' }, win: { r: 1, n: 1, m: 0 } }),
    box(.3, .34, .4, .3, 22, '#ddd0b6', { roof: { t: 'flat', c: '#c9b99d' } }), P('xarch', { u: .5, v: .64, w: .2, h: 14, bars: 1, glow: 1 }), P('xcren', { u0: .3, v0: .34, u1: .7, v1: .64, z: 22, c: '#ddd0b6' }),
    box(.7, .3, .25, .4, 30, '#d6c7ad', { roof: { t: 'pyr', h: 9, c: '#a7604b' }, win: { r: 1, n: 1, m: 0 } }),
    P('xbanner', { u: .17, v: .7, z: 26, c: '#5d7b5f' }), P('xbanner', { u: .82, v: .7, z: 26, c: '#5d7b5f' }),
    P('flag', { u: .17, v: .5, z: 39, h: 12, c: '#5d7b5f' }), P('flag', { u: .82, v: .5, z: 39, h: 12, c: '#5d7b5f' })]);
  // 13 trade port: real ship-to-shore cranes with booms over the quay
  swap(13, 'tradeport', () => [rect(.02, .02, 1.96, 1.96, '#b9b4aa'), P('lines', { u0: .1, u1: 1.9, v0: 1.8, v1: 1.95, n: 9 }),
    box(.08, .1, .55, .5, 14, '#dfe3e5', { roof: { t: 'flat', c: '#c96a5b' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    P('containers', { u: .8, v: .2, rows: 3, cols: 4 }), P('containers', { u: .15, v: 1.0, rows: 3, cols: 3 }),
    P('xcrane', { u: 1.0, v: 1.0, h: 36 }), P('xcrane', { u: 1.5, v: 1.0, h: 36, c: '#e8b93f' }), P('flag', { u: .1, v: .1, z: 14, h: 18, c: '#4f6782' })]);
  // 14 shipyard: a real hull with bow, keel band, bridge and scaffolding in the dock
  swap(14, 'shipyard', () => [rect(.05, .05, 1.9, 1.9, '#cfc6b4'), rect(.5, .92, 1.42, .66, '#8fb7c4'),
    box(.08, .1, .7, .75, 20, '#c9cfd2', { roof: { t: 'saw', h: 6, n: 3, c: '#a7afb4' }, rollers: 2 }),
    P('xhull', { u0: .62, u1: 1.86, v0: 1.04, v1: 1.42, h: 10 }),
    box(1.7, .4, .07, .07, 46, '#e8c873'), box(.9, .4, .87, .06, 4, '#e8c873', { z: 46 }), box(.95, .42, .03, .03, 22, '#55606b', { z: 24 }),
    P('crate', { u: .4, v: 1.2, c: '#d8b26a' }), P('crate', { u: .4, v: 1.45, c: '#7ea6c9' })]);
  // 15 ferris wheel: drawn by the wheel part itself (double rim, A-frames, upright cabins)
  swap(15, 'ferris', () => [rect(.3, .3, 1.4, 1.4, C.stone), P('xwheel', { u: 1, v: 1, z: 46, r: 40 }),
    box(.72, 1.46, .56, .3, 9, '#f6f2ea', { roof: { t: 'flat', c: '#e58f7a' }, win: { r: 1, n: 2, m: 0 }, awn: '#e58f7a' }), P('lights', { u0: .35, u1: 1.65, v: 1.68, z: 8 })]);
  // 16 observatory: a dome with an open slit and the telescope peeking out
  swap(16, 'observatory', () => [rect(.05, .05, .9, .9, '#d8d2c2'), box(.18, .18, .64, .64, 16, '#e7e2d6', { roof: { t: 'flat', c: '#d6d0c4' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    P('xobs', { u: .5, v: .5, z: 16, r: .28, h: 6 }), P('scope', { u: .85, v: .85 })]);
  // 17 bus stop: a glass shelter with a roof, a bench and the round stop sign
  swap(17, 'busstop', () => [rect(.05, .62, .9, .3, '#9e9b94'), rect(.12, .2, .76, .42, '#d8d2c4'),
    box(.18, .24, .62, .03, 11, '#c5dde6', { roof: { t: 'flat', c: '#dfe9ee' } }), box(.18, .27, .03, .26, 11, '#c5dde6', { roof: { t: 'flat', c: '#dfe9ee' } }),
    box(.28, .32, .42, .08, 2.6, '#b38b62', { roof: { t: 'flat', c: '#c49c72' } }),
    box(.14, .2, .72, .38, 1.4, '#4f6782', { z: 11, roof: { t: 'flat', c: '#5f7a96' } }), P('xsign', { u: .86, v: .58, h: 16 }), P('bus', { u: .15, v: .72 })]);
  // 18 water treatment: clarifiers with water, turning bridges and pipes to the plant
  swap(18, 'treatment', (lv) => [rect(.04, .04, 1.92, 1.92, '#cfc9bc'),
    P('xclar', { u: .55, v: .55, r: .36, h: 8 }), P('xclar', { u: 1.42, v: .55, r: .36, h: 8 }), P('xclar', { u: .55, v: 1.42, r: .36, h: 8, c: '#8cc0b0' }),
    box(.9, .52, .3, .06, 2, '#9aa0a3', { z: 3 }), box(.52, .9, .06, .3, 2, '#9aa0a3', { z: 3 }),
    box(1.1, 1.1, .75, .75, lv ? 22 : 16, '#b8c6cc', { roof: { t: 'flat', c: '#d3dde1' }, win: { r: 1, n: 2, m: 2 }, door: 1, stripe: '#7fb4c4' })]);
  // 19 fire station: red doors with windows, a hose tower, siren and the engine on the apron
  swap(19, 'fire', (lv) => { const h = [20, 24][lv]; return [rect(.06, .74, .88, .24, '#cfc9bc'), P('lines', { u0: .2, u1: .8, v0: .76, v1: .96, n: 3, c: '#e8c873' }),
    box(.12, .22, .76, .52, h, '#c96a5b', { roof: { t: 'flat', c: '#ddb3a8' }, win: { r: 1, n: 0, m: 2 } }), P('xdoors', { u0: .3, u1: .86, v: .74, n: 2, h: 11 }),
    box(.12, .22, .2, .2, 40, '#b85c4f', { roof: { t: 'pyr', h: 8, c: '#8d4a3f' }, win: { r: 3, n: 1, m: 1 } }), P('siren', { u: .6, v: .5, z: h }),
    P('xtruck', { u: .5, v: .8 })]; });
  // 20 hydro: a dam holding back the reservoir with white water pouring down the spillway
  swap(20, 'hydro', (lv) => [box(.04, .04, .92, .38, 15, '#a9a397', { roof: { t: 'flat', c: '#7fb4c4' } }),
    box(.04, .42, .92, .14, 17, '#cbc6ba', { roof: { t: 'flat', c: '#dcd8ce' }, band: 1 }), rect(.4, .56, .2, .42, '#8ebccb'),
    P('xspill', { u0: .4, u1: .6, v0: .56, v1: .98, z0: 15 }),
    box(.06, .6, .3, .3, 10, '#b8c6cc', { roof: { t: 'flat', c: '#d3dde1' }, win: { r: 1, n: 1, m: 1 }, door: 1 }), box(.66, .6, .28, .3, 7, '#cbc6ba', { roof: { t: 'flat', c: '#d9d5cb' } }),
    ...(lv ? [box(.74, .66, .1, .1, 12, '#9fb6c6', { z: 7, roof: { t: 'flat' } })] : [])]);
  // 21 statue: stepped plinth with a bronze plaque; the figure gets a proper silhouette (render)
  swap(21, 'statue', () => [rect(.2, .2, .6, .6, C.stone), box(.28, .28, .44, .44, 3, '#c4bdaf', { roof: { t: 'flat', c: '#d6d0c4' } }),
    box(.35, .35, .3, .3, 9, '#cfc8ba', { z: 3, roof: { t: 'flat', c: '#ddd7cb' } }), box(.42, .652, .16, .01, 3, '#b49a5a', { z: 6, roof: { t: 'flat', c: '#c9ad6a' } }),
    P('figure', { u: .5, v: .5, z: 12, c: '#8b7355' })]);
  // 22 clock tower: plinth, clock dials on both faces, an open belfry with a bell and a finial
  swap(22, 'clocktower', () => [rect(.15, .15, .7, .7, C.stone), box(.28, .28, .44, .44, 6, '#cbb795', { roof: { t: 'flat', c: '#d6c4a4' } }),
    box(.32, .32, .36, .36, 46, '#d9c3a3', { z: 6, roof: { t: 'flat' }, win: { r: 2, n: 1, m: 1 } }),
    P('xclock', { u: .5, v: .68, z: 43, face: 'v', r: .15 }), P('xclock', { u: .68, v: .5, z: 43, face: 'u', r: .15 }),
    box(.3, .3, .4, .4, 2, '#e3d0b2', { z: 52, roof: { t: 'flat' } }),
    box(.32, .32, .36, .36, 11, '#d9c3a3', { z: 54, roof: { t: 'flat' } }),
    P('xarch', { u: .5, v: .68, w: .2, z: 55, h: 9 }), P('xarch', { u: .68, v: .5, w: .2, z: 55, h: 9, face: 'u' }), P('xbell', { u: .6, v: .6, z: 62 }),
    box(.28, .28, .44, .44, 2, '#cbb795', { z: 65, roof: { t: 'pyr', h: 18, c: '#6d7d6a' } }), P('spire', { u: .5, v: .5, z: 85, h: 8 })]);
})();
