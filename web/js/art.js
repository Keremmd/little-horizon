/* Little Horizon — procedural building art. Each entry returns a back-to-front list of parts for a level. */
(function () {
  const LH = (window.LH = window.LH || {});
  const C = {
    cream: '#efe5d3', white: '#f3f1ea', terra: '#c98a6a', slate: '#7e8c99', brick: '#c98d70', wood: '#b38b62', glass: '#a9c3d1',
    green: '#86ad73', dkgreen: '#5f8b5b', red: '#c96a5b', blue: '#7ea6c9', yellow: '#e8c873', concrete: '#cbc6ba', steel: '#a8adb0',
    mint: '#a9d2bd', pink: '#e9b7c4', navy: '#5d6f86', sand: '#e6d6ae', roofG: '#6d7d6a', stone: '#d6d0c4', water: '#86c0cf', lawn: '#a6cc86',
  };
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const rect = (u, v, w, d, c, o) => flat([[u, v], [u + w, v], [u + w, v + d], [u, v + d]], c, o);
  const tree = (u, v, s, kind, o) => Object.assign({ k: 'tree', u, v, s, kind: kind || 'oak' }, o || {});
  const P = (k, o) => Object.assign({ k }, o);
  const poly4 = (u0, v0, u1, v1) => flat([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], '#a8865f', { z: 1 });
  const pick = (arr, lv) => arr[Math.min(lv, arr.length - 1)];

  const A = {};
  A.house = (lv) => [
    [rect(.45, .74, .12, .26, '#d9cfb8'),
      box(.22, .24, .56, .5, 13, C.cream, { roof: { t: 'gable', h: 10, c: C.terra }, win: { r: 1, n: 1, m: 1 }, door: 1 }),
      box(.3, .32, .07, .07, 26, C.brick), tree(.86, .2, .55)],
    [rect(.38, .74, .12, .26, '#d9cfb8'), tree(.12, .14, .6),
      box(.14, .2, .6, .55, 15, '#f0e2cc', { roof: { t: 'gable', h: 11, c: '#b9775d' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
      box(.6, .5, .3, .4, 10, '#e6dccb', { roof: { t: 'flat', c: '#cfc6b6' }, garage: 1 })],
    [rect(.1, .7, .8, .3, '#b4d394'), box(.15, .15, .7, .6, 28, '#f4f2ec', { roof: { t: 'flat', c: '#dad6cd' }, win: { r: 2, n: 2, m: 2 }, door: 1 }),
      box(.55, .42, .32, .38, 14, C.wood, { roof: { t: 'flat', c: '#cfc6b6' }, win: { r: 1, n: 1, m: 1 } }), tree(.9, .9, .5)],
    [rect(.55, .6, .35, .3, C.water), box(.1, .1, .62, .7, 34, '#f2efe8', { roof: { t: 'flat', c: '#cfd6c8' }, win: { r: 3, n: 2, m: 3 }, door: 1 }),
      box(.15, .15, .3, .3, 9, C.glass, { z: 34, roof: { t: 'flat', c: '#e9eef0' } }), box(.4, .45, .25, .3, 5, C.green, { z: 34, roof: { t: 'flat', c: C.green } }),
      tree(.9, .25, .55)],
  ][lv];
  A.cottage = (lv) => [
    [box(.25, .28, .5, .45, 11, '#a87b55', { roof: { t: 'gablev', h: 11, c: '#6f6a5a' }, win: { r: 1, n: 1, m: 1 }, door: 1 }), box(.78, .5, .14, .3, 4, '#8c6a4c'), tree(.15, .85, .5, 'pine')],
    [box(.18, .22, .6, .52, 13, '#a87b55', { roof: { t: 'gablev', h: 13, c: '#5f6b5a' }, win: { r: 1, n: 2, m: 1 }, door: 1 }), box(.3, .3, .07, .07, 30, C.stone), box(.8, .5, .14, .32, 5, '#8c6a4c'), tree(.12, .88, .5, 'pine')],
  ][lv];
  A.villa = (lv) => [
    rect(.55, .55, .38, .38, C.water), box(.1, .1, .45, .8, 16, C.white, { roof: { t: 'flat', c: '#e3dfd5' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    box(.55, .1, .35, .4, 12, C.white, { roof: { t: 'flat', c: '#e3dfd5' }, win: { r: 1, n: 1, m: 1 } }),
    ...(lv > 0 ? [box(.1, .1, .4, .5, 12, '#e9e4d8', { z: 16, roof: { t: 'flat', c: '#d2cdc2' }, win: { r: 1, n: 1, m: 2 } })] : []),
    tree(.9, .9, .5, 'palm'),
  ];
  A.apartment = (lv) => {
    const h = [44, 58, 74][lv], c = ['#e7d3bd', '#e3c9b0', '#d9a88b'][lv];
    return [box(.12, .12, .76, .76, h, c, { roof: { t: 'flat', c: '#cbbfae' }, win: { r: [4, 5, 6][lv], n: 3, m: 3 }, door: 1, balc: lv > 0 }),
      box(.3, .3, .22, .22, 6, '#bdb3a5', { z: h, roof: { t: 'flat' } })];
  };
  A.tower = (lv) => {
    const p = [box(.12, .12, .76, .76, 100, '#a9c3d1', { roof: { t: 'flat', c: '#cfdbe2' }, win: { r: 11, n: 3, m: 3, tight: 1 }, door: 1 })];
    if (lv >= 1) p.push(box(.2, .2, .6, .6, 40, '#b7ced9', { z: 100, roof: { t: 'flat', c: '#dbe5ea' }, win: { r: 4, n: 3, m: 3, tight: 1 } }));
    if (lv >= 2) p.push(box(.3, .3, .4, .4, 22, '#c7d9e1', { z: 140, roof: { t: 'pyr', h: 14, c: '#8fa9b8' }, win: { r: 2, n: 2, m: 2, tight: 1 } }), P('spire', { u: .5, v: .5, z: 176, h: 26 }));
    return p;
  };
  A.complex = (lv) => {
    const a = lv ? 120 : 92, b = lv ? 140 : 112;
    return [box(.1, .1, 1.8, 1.8, 14, '#ddd6c8', { roof: { t: 'flat', c: '#9cc28a' }, win: { r: 1, n: 5, m: 5 } }),
      box(.25, .25, .6, .6, a, '#d4dde1', { z: 14, roof: { t: 'flat', c: '#e5ebee' }, win: { r: 10, n: 3, m: 3, tight: 1 } }),
      tree(1.4, .35, .6), tree(.35, 1.45, .6),
      box(1.1, 1.05, .65, .65, b, '#c9d6dc', { z: 14, roof: { t: 'flat', c: '#e5ebee' }, win: { r: 12, n: 3, m: 3, tight: 1 } })];
  };

  A.cafe = (lv) => {
    const h = [13, 14, 24][lv];
    return [box(.18, .18, .62, .52, h, C.mint, { roof: { t: 'flat', c: '#ebe6da' }, win: { r: lv > 1 ? 2 : 1, n: 2, m: 1 }, door: 1, awn: '#e58f7a' }),
      P('umb', { u: .35, v: .9, c: '#e58f7a' }), ...(lv > 0 ? [P('umb', { u: .75, v: .9, c: '#f1efe6' })] : []), ...(lv > 0 ? [tree(.9, .3, .45)] : [])];
  };
  A.bakery = (lv) => [box(.18, .2, .62, .55, [14, 16, 26][lv], '#f0d9a8', { roof: { t: 'gable', h: 9, c: '#b9775d' }, win: { r: lv > 1 ? 2 : 1, n: 2, m: 1 }, door: 1, awn: '#c98a6a' }),
    box(.62, .28, .08, .08, [26, 28, 38][lv], C.brick), P('crate', { u: .78, v: .82, c: '#d8b26a' })];
  A.grocery = (lv) => [box(.1, .16, .78, .6, [14, 16, 20][lv], '#f1efe8', { roof: { t: 'flat', c: '#dcd8ce' }, win: { r: 1, n: 3, m: 2 }, door: 1, awn: C.blue, sign: lv ? '#c96a5b' : null }),
    P('crate', { u: .25, v: .88, c: '#e2b85c' }), P('crate', { u: .38, v: .88, c: '#9dc274' }), ...(lv > 1 ? [P('crate', { u: .72, v: .88, c: '#e58f7a' })] : [])];
  A.restaurant = (lv) => [box(.14, .14, .72, .6, [16, 22][lv], '#d9a58a', { roof: { t: 'gable', h: 8, c: '#8a5a48' }, win: { r: 1, n: 2, m: 2 }, door: 1, awn: '#5d7b5f' }),
    P('lights', { u0: .1, u1: .95, v: .86, z: 14 }), P('umb', { u: .3, v: .9, c: '#f1efe6' }), P('umb', { u: .7, v: .9, c: '#f1efe6' })];
  A.supermarket = (lv) => [rect(.05, .72, .9, .26, '#bdbab2'), P('lines', { u0: .1, u1: .9, v0: .74, v1: .96, n: 5 }),
    box(.05, .08, .9, .6, [17, 20][lv], C.white, { roof: { t: 'flat', c: '#dedad0' }, stripe: '#c96a5b', win: { r: 1, n: 4, m: 2 }, door: 1 })];
  A.office = (lv) => {
    const h = [64, 84, 104][lv];
    const p = [box(.15, .15, .7, .7, h, '#bfd0da', { roof: { t: 'flat', c: '#dfe7eb' }, win: { r: [7, 9, 11][lv], n: 3, m: 3, tight: 1 }, door: 1, band: 1 })];
    if (lv >= 2) p.push(P('spire', { u: .5, v: .5, z: h, h: 22 }));
    return p;
  };
  A.hotel = (lv) => {
    const h = [58, 78][lv];
    return [box(.12, .15, .76, .7, h, '#efe2cc', { roof: { t: 'flat', c: '#ddd3c2' }, win: { r: [6, 8][lv], n: 3, m: 3 }, door: 1, balc: 1 }),
      flat([[.25, .3], [.55, .3], [.55, .55], [.25, .55]], C.water, { z: h + 0.5 }), P('umb', { u: .7, v: .45, c: '#e58f7a', z: h })];
  };
  A.mall = (lv) => [rect(.1, 1.7, 1.8, .28, '#bdbab2'), P('lines', { u0: .15, u1: 1.85, v0: 1.72, v1: 1.96, n: 9 }),
    box(.1, .15, 1.8, 1.5, [26, 34][lv], '#f1ece2', { roof: { t: 'flat', c: '#e0dbd0' }, stripe: C.blue, win: { r: 1, n: 6, m: 5 }, door: 1 }),
    box(.6, .55, .8, .7, 3, '#e0dbd0', { z: [26, 34][lv], roof: { t: 'pyr', h: 18, c: '#b7d0dc' } })];

  A.farm = (lv) => {
    const p = [P('field', { u0: .05, u1: .95, v0: .4, v1: .97, n: [5, 7, 9][lv] }),
      box(.07, .06, .4, .3, 12, '#c46a55', { roof: { t: 'gablev', h: 9, c: '#8d5b4d' }, door: 1 }),
      cyl(.62, .17, .1, 22, '#dcd7cb', { top: 7, topc: '#a8adb0' })];
    if (lv >= 2) p.push(cyl(.85, .2, .09, 18, '#dcd7cb', { top: 6, topc: '#a8adb0' }));
    if (lv >= 1) p.push(P('tractor', { u: .55, v: .62 }));
    p.push(P('cows', { u0: .05, u1: .5, v0: .4, v1: .95, n: 1 + lv }));
    return p;
  };
  A.workshop = (lv) => [box(.14, .2, .72, .58, [14, 16, 18][lv], '#c4b8a6', { roof: { t: 'saw', h: 6, c: '#8f9aa3', n: 3 }, door: 1, win: { r: 1, n: 2, m: 1 } }),
    P('crate', { u: .85, v: .85, c: C.wood }), ...(lv > 0 ? [cyl(.82, .25, .05, 30, C.brick, { smoke: 1 })] : [])];
  A.warehouse = (lv) => [box(.08, .15, .84, .7, [18, 22][lv], '#b9aea0', { roof: { t: 'gable', h: 7, c: '#8f9aa3' }, rollers: 2 }), P('crate', { u: .9, v: .9, c: '#d8b26a' })];
  A.factory = (lv) => [box(.1, .45, 1.25, 1.4, 24, '#c2b6a5', { roof: { t: 'saw', h: 8, c: '#8f9aa3', n: 4 }, rollers: 1, win: { r: 1, n: 0, m: 3 } }),
    cyl(.35, .22, .12, [52, 60, 66][lv], '#b1675a', { bands: '#f3f1ea', smoke: 1 }), cyl(.75, .2, .1, [42, 48, 54][lv], '#b1675a', { smoke: 1 }),
    box(1.35, .3, .55, .85, 32, '#a9a093', { roof: { t: 'flat', c: '#c2b9ab' }, win: { r: 2, n: 2, m: 3 } }),
    cyl(1.6, 1.55, .2, 18, '#c9cfd2', { top: 4, topc: '#b4babd' }), ...(lv > 1 ? [cyl(1.6, 1.15, .16, 16, '#c9cfd2', { top: 3, topc: '#b4babd' })] : [])];
  A.recycling = (lv) => [box(.1, .15, .6, .6, 16, '#8fb08a', { roof: { t: 'flat', c: '#b5cfae' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    cyl(.82, .35, .13, 16, '#7da1a8', { top: 3, topc: '#9cbcc2' }), cyl(.78, .78, .12, 12, '#d9c56f', { top: 3 }), ...(lv ? [P('crate', { u: .25, v: .9, c: '#7ea6c9' })] : [])];
  A.techpark = (lv) => [rect(.05, .05, 1.9, 1.9, C.lawn), P('path', { pts: [[.9, .05], [1.1, .05], [1.1, 1.95], [.9, 1.95]] }),
    box(.15, .15, .7, .65, [26, 34][lv], '#e9eef0', { roof: { t: 'flat', c: '#c7dcc0' }, win: { r: 3, n: 3, m: 3, tight: 1 } }),
    box(1.2, .2, .65, .8, [34, 46][lv], '#cfe0e6', { roof: { t: 'flat', c: '#e5ecef' }, win: { r: 4, n: 3, m: 3, tight: 1 } }),
    tree(.4, 1.3, .6), tree(.7, 1.6, .5), box(1.2, 1.15, .65, .65, 20, '#f2f1ea', { roof: { t: 'flat', c: '#c7dcc0' }, win: { r: 2, n: 3, m: 3 } })];

  A.school = (lv) => [rect(.5, .62, .45, .35, '#d7c7a3'), box(.1, .12, .8, .45, [18, 22][lv], '#e5b38f', { roof: { t: 'gable', h: 8, c: '#a7604b' }, win: { r: 1, n: 3, m: 2 }, door: 1 }),
    box(.1, .57, .32, .35, 14, '#e5b38f', { roof: { t: 'flat', c: '#cfa180' }, win: { r: 1, n: 1, m: 1 } }), P('flag', { u: .85, v: .9, h: 30, c: '#c96a5b' })];
  A.police = (lv) => [box(.15, .2, .7, .6, [18, 24][lv], '#a8bacb', { roof: { t: 'flat', c: '#d5dde4' }, stripe: '#4f6782', win: { r: 1, n: 2, m: 2 }, door: 1 }),
    P('siren', { u: .5, v: .5, z: [18, 24][lv] }), P('car', { u: .82, v: .88, c: '#f3f1ea', dir: 1 })];
  A.fire = (lv) => [box(.12, .22, .76, .58, [20, 24][lv], '#c96a5b', { roof: { t: 'flat', c: '#ddb3a8' }, rollers: 2, win: { r: 0, n: 0, m: 2 } }),
    box(.12, .22, .2, .2, 36, '#b85c4f', { roof: { t: 'pyr', h: 8, c: '#8d4a3f' } })];
  A.clinic = () => [box(.15, .2, .7, .6, 16, C.white, { roof: { t: 'flat', c: '#e1ded6' }, win: { r: 1, n: 2, m: 2 }, door: 1, stripe: '#86b07a' }), P('cross', { u: .5, v: .5, z: 16, s: .14 })];
  A.hospital = (lv) => [box(.15, .15, 1.7, 1.05, [40, 52][lv], C.white, { roof: { t: 'flat', c: '#e1ded6' }, win: { r: [4, 5][lv], n: 5, m: 3 }, stripe: C.blue }),
    P('heli', { u: .7, v: .65, z: [40, 52][lv] }),
    box(.15, 1.25, 1.1, .6, 22, '#eeece6', { roof: { t: 'flat', c: '#e1ded6' }, win: { r: 2, n: 4, m: 2 }, door: 1 }), P('cross', { u: 1.55, v: 1.55, z: 0.4, s: .2 })];
  A.cityhall = () => [rect(.2, 1.5, 1.6, .45, C.stone), box(.25, .3, 1.5, 1.15, 26, '#efe7d6', { roof: { t: 'flat', c: '#ddd3bf' }, win: { r: 2, n: 5, m: 4 } }),
    P('cols', { u0: .35, u1: 1.65, v: 1.47, h: 22, n: 6 }), cyl(1, .88, .34, 10, '#efe7d6', { z: 26, top: 18, topc: '#8fb0a5' }), P('flag', { u: 1, v: .88, z: 54, h: 18, c: C.blue })];
  A.library = (lv) => [box(.12, .18, .76, .58, [20, 24][lv], '#e5dccb', { roof: { t: 'gablev', h: 9, c: C.slate }, win: { r: 1, n: 2, m: 2 } }), P('cols', { u0: .2, u1: .8, v: .8, h: 18, n: 4 })];
  A.busstop = () => [rect(.05, .62, .9, .3, '#9e9b94'), box(.2, .25, .6, .2, 11, C.glass, { roof: { t: 'flat', c: '#e7e3da' } }), P('bus', { u: .15, v: .72 })];
  A.sports = () => [rect(.05, .05, 1.9, 1.9, '#9ec27f'), P('track', { u: 1, v: 1.15, r: .72 }), rect(.55, .85, .9, .6, '#8db86f'), P('lines', { u0: .6, u1: 1.4, v0: .88, v1: 1.42, n: 2, c: '#f3f1ea' }),
    box(.1, .1, 1.8, .28, 12, C.concrete, { roof: { t: 'gable', h: 6, c: '#c96a5b' } }), P('flood', { u: .1, v: 1.85, h: 44 }), P('flood', { u: 1.85, v: 1.85, h: 44 })];
  A.university = () => [rect(.1, .9, 1.1, 1, C.lawn), box(.2, .15, 1.2, .6, 30, '#d8b49a', { roof: { t: 'gable', h: 12, c: '#8a5a48' }, win: { r: 2, n: 5, m: 2 }, door: 1 }),
    box(1.45, .2, .32, .32, 62, '#d0a88d', { roof: { t: 'pyr', h: 16, c: '#7e8c99' }, clock: 1 }), tree(.4, 1.2, .6), tree(.8, 1.6, .55),
    box(1.25, 1, .6, .85, 24, '#dcbca3', { roof: { t: 'gablev', h: 10, c: '#8a5a48' }, win: { r: 2, n: 2, m: 3 } })];

  A.well = (lv) => [cyl(.5, .5, .2, 8, '#b8b2a5', { topc: C.water }), box(.32, .46, .04, .04, 18, C.wood), box(.66, .46, .04, .04, 18, C.wood),
    box(.28, .38, .44, .22, 1, C.wood, { z: 18, roof: { t: 'gable', h: 7, c: lv ? '#8d5b4d' : '#a98d6b' } })];
  A.windmill = (lv) => [box(.46, .46, .08, .08, lv ? 72 : 60, C.white), box(.42, .44, .16, .12, 6, '#e3e0d8', { z: lv ? 72 : 60 }), P('blades', { u: .5, v: .56, z: lv ? 75 : 63, r: lv ? 30 : 24 })];
  A.watertower = (lv) => [box(.3, .3, .04, .04, 26, C.steel), box(.66, .3, .04, .04, 26, C.steel), box(.3, .66, .04, .04, 26, C.steel), box(.66, .66, .04, .04, 26, C.steel),
    cyl(.5, .5, lv ? .32 : .27, lv ? 20 : 16, '#9fb6c6', { z: 26, top: 6, topc: '#7d93a3' })];
  A.solar = (lv) => (lv ? [.03, .27, .51, .75] : [.1, .4, .7]).map((v) => P('panel', { u0: lv ? .06 : .1, u1: lv ? .94 : .9, v }));
  A.pump = (lv) => [box(.25, .25, .5, .42, 12, '#a9b9c4', { roof: { t: 'flat', c: '#c8d3da' }, door: 1 }), cyl(.82, .5, .07, 10, C.steel, { top: 2 }), ...(lv ? [cyl(.15, .8, .08, 14, '#9fb6c6', { top: 3 })] : [])];
  A.powerplant = (lv) => [box(.1, .95, 1.05, .9, 26, '#b9b2a6', { roof: { t: 'flat', c: '#cfc8bb' }, win: { r: 1, n: 3, m: 2 }, rollers: 1 }),
    cyl(.55, .5, .36, 40, '#d9d4c8', { open: 1, steam: 1 }), cyl(1.4, .55, .36, 40, '#d9d4c8', { open: 1, steam: 1 }),
    cyl(1.6, 1.45, .08, lv ? 62 : 54, '#c96a5b', { bands: '#f3f1ea', smoke: 1 })];
  A.treatment = (lv) => [cyl(.55, .55, .36, 8, C.concrete, { topc: '#7fb4c4' }), cyl(1.42, .55, .36, 8, C.concrete, { topc: '#7fb4c4' }), cyl(.55, 1.42, .36, 8, C.concrete, { topc: '#8cc0b0' }),
    box(1.1, 1.1, .75, .75, lv ? 22 : 16, '#b8c6cc', { roof: { t: 'flat', c: '#d3dde1' }, win: { r: 1, n: 2, m: 2 }, door: 1 })];

  A.tree = () => [tree(.5, .5, 1, 'oak')];
  A.pine = () => [tree(.5, .5, 1, 'pine')];
  A.cherry = () => [tree(.5, .5, 1, 'cherry')];
  A.palm = () => [tree(.5, .5, 1, 'palm')];
  A.bush = () => [box(.15, .35, .7, .3, 7, '#6f9c62', { roof: { t: 'flat', c: '#82b072' } })];
  A.flowers = () => [rect(.15, .15, .7, .7, '#a8855f'), P('blooms', { u0: .18, u1: .82, v0: .18, v1: .82 })];
  A.park = () => [rect(0, 0, 1, 1, C.lawn), P('path', { pts: [[0, .42], [1, .42], [1, .58], [0, .58]] }), tree(.25, .2, .7), tree(.78, .78, .65, 'cherry'), P('benchp', { u: .45, v: .7 })];
  A.pond = () => [rect(0, 0, 1, 1, C.lawn), P('disc', { u: .5, v: .5, r: .36, c: C.water }), tree(.15, .15, .5, 'bush'), P('reeds', { u: .78, v: .3 })];
  A.bigpark = () => [rect(0, 0, 2, 2, C.lawn), P('path', { pts: [[0, .92], [2, .92], [2, 1.08], [0, 1.08]] }), P('path', { pts: [[.92, 0], [1.08, 0], [1.08, 2], [.92, 2]] }),
    P('disc', { u: 1.5, v: .5, r: .32, c: C.water }), tree(.3, .3, .8), tree(.65, .25, .65), tree(.3, .7, .6, 'pine'), tree(1.45, 1.4, .8, 'cherry'), tree(.4, 1.6, .7), tree(1.75, 1.75, .6), P('benchp', { u: .7, v: 1.25 })];
  A.fountain = () => [rect(0, 0, 1, 1, C.stone), cyl(.5, .5, .34, 4, '#cdc6b8', { topc: C.water }), cyl(.5, .5, .05, 10, '#cdc6b8'), P('jet', { u: .5, v: .5, z: 10 })];

  A.goldfountain = () => [rect(0, 0, 1, 1, '#e8dcc0'), rect(.08, .08, .84, .84, '#d9c79a'), cyl(.5, .5, .4, 4, '#e0b752', { topc: C.water }), cyl(.5, .5, .2, 9, '#e8c463', { topc: C.water, z: 4 }),
    cyl(.5, .5, .05, 16, '#f0cf72'), P('jet', { u: .5, v: .5, z: 16 })];
  A.bench = () => [P('benchp', { u: .5, v: .5 })];
  A.lamp = () => [P('lamp', { u: .5, v: .5, h: 22 })];
  A.gazebo = () => [rect(.18, .18, .64, .64, '#e6dccb'), box(.22, .22, .04, .04, 15, C.white), box(.74, .22, .04, .04, 15, C.white), box(.22, .74, .04, .04, 15, C.white), box(.74, .74, .04, .04, 15, C.white),
    box(.16, .16, .68, .68, 2, C.white, { z: 15, roof: { t: 'pyr', h: 11, c: '#8a6a55' } })];
  A.playground = () => [rect(.06, .06, .88, .88, '#ead9ad'), rect(.12, .62, .26, .26, '#f0e3bf'),
    P('swing', { u: .28, v: .3 }), box(.5, .3, .24, .24, 9, '#e8c873', { roof: { t: 'pyr', h: 7, c: '#e58f7a' } }), box(.5, .3, .03, .03, 9, '#7e8c99'), box(.71, .51, .03, .03, 9, '#7e8c99'),
    P('slide', { u: .58, v: .72 }), box(.2, .7, .1, .1, 2.5, '#7ea6c9', { roof: { t: 'flat', c: '#9cc0dc' } }), box(.76, .14, .14, .04, 3, '#86ad73', { roof: { t: 'flat', c: '#9cc28a' } }), tree(.9, .9, .45, 'bush')];
  A.statue = () => [rect(.2, .2, .6, .6, C.stone), box(.36, .36, .28, .28, 9, '#cfc8ba', { roof: { t: 'flat' } }), P('figure', { u: .5, v: .5, z: 9, c: '#8b7355' })];
  A.goldstatue = () => [rect(.1, .1, .8, .8, '#e8e1d0'), box(.32, .32, .36, .36, 12, '#d8d0bf', { roof: { t: 'flat' } }), P('figure', { u: .5, v: .5, z: 12, c: '#e0b34e', big: 1 })];
  A.lighthouse = () => [box(.25, .25, .5, .5, 6, C.stone, { roof: { t: 'flat' } }), cyl(.5, .5, .16, 48, C.white, { z: 6, bands: '#c96a5b' }),
    cyl(.5, .5, .12, 6, '#ffe9a8', { z: 54, top: 6, topc: '#c96a5b', glow: 1 }), P('beam', { u: .5, v: .5, z: 57 })];
  A.pier = () => [P('deck', {})];
  A.ferris = () => [rect(.3, .3, 1.4, 1.4, C.stone), P('wheel', { u: 1, v: 1, z: 44, r: 38 }), box(.75, 1.45, .5, .3, 8, '#e58f7a', { roof: { t: 'flat', c: '#e8c873' } })];

  // ---------- more on land ----------
  A.townhouse = (lv) => {
    const h = [18, 24][lv], cs = [['#e9c6a8', '#b9775d'], ['#cfe0e6', '#7e8c99'], ['#f0d9a8', '#a7604b']];
    return [rect(.06, .78, .88, .2, '#d9cfb8'), ...cs.map(([c, r], i) => box(.06 + i * .3, .26, .28, .5, h + (i === 1 ? 3 : 0), c, { roof: { t: 'gable', h: 8, c: r }, win: { r: lv ? 2 : 1, n: 1, m: 1 }, door: 1 })),
      ...(lv ? [box(.14, .32, .06, .06, h + 14, C.brick), box(.74, .32, .06, .06, h + 14, C.brick)] : [])];
  };
  A.konak = (lv) => [rect(.05, .72, .9, .26, C.lawn), box(.12, .14, .72, .58, 11, C.stone, { roof: { t: 'flat', c: '#cfc8ba' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    box(.08, .1, .8, .66, 15, '#f1e6d2', { z: 11, roof: { t: 'pyr', h: 13, c: '#a7604b' }, win: { r: 1, n: 3, m: 3 }, band: 1 }),
    box(.36, .72, .26, .08, 10, '#e7d9bf', { z: 13, roof: { t: 'flat', c: '#a7604b' }, win: { r: 1, n: 1, m: 0 } }),
    tree(.9, .9, .55, 'cherry'), ...(lv ? [tree(.1, .9, .5), P('benchp', { u: .5, v: .9 })] : [])];
  A.icecream = (lv) => [rect(.1, .1, .8, .8, '#efe3cf'), box(.28, .25, .44, .36, 11, '#f4c9d3', { roof: { t: 'flat', c: '#f6f2ea' }, win: { r: 1, n: 1, m: 1 }, awn: '#e58f9f' }),
    cyl(.5, .43, .05, 6, '#e8c873', { z: 11 }), cyl(.5, .43, .09, 4, '#f6f2ea', { z: 17, topc: '#f4c9d3' }),
    P('umb', { u: .25, v: .85, c: '#9ed2c6' }), ...(lv ? [P('umb', { u: .75, v: .85, c: '#f4c9d3' })] : [])];
  A.bazaar = (lv) => {
    const cols = ['#c96a5b', '#7ea6c9', '#e8c873', '#86b07a'];
    const p = [rect(.04, .04, .92, .92, C.stone)];
    [[.08, .1], [.55, .1], [.08, .55], [.55, .55]].forEach(([u, v], i) => {
      p.push(box(u, v, .36, .3, 7, '#d8c7a6', { roof: { t: 'gable', h: 5, c: cols[i] } }), P('crate', { u: u + .1, v: v + .38, c: ['#e2b85c', '#9dc274', '#e58f7a', '#b49ad0'][i] }));
    });
    if (lv) p.push(P('lights', { u0: .1, u1: .9, v: .5, z: 13 }));
    return p;
  };
  A.gasstation = () => [rect(.02, .02, .96, .96, '#bdbab2'), box(.6, .1, .32, .32, 12, C.white, { roof: { t: 'flat', c: '#dedad0' }, stripe: '#5d7b5f', win: { r: 1, n: 1, m: 1 }, door: 1 }),
    box(.15, .4, .05, .05, 14, C.steel), box(.5, .4, .05, .05, 14, C.steel), box(.15, .8, .05, .05, 14, C.steel), box(.5, .8, .05, .05, 14, C.steel),
    box(.3, .55, .08, .06, 6, '#c96a5b', { roof: { t: 'flat' } }), box(.3, .7, .08, .06, 6, '#c96a5b', { roof: { t: 'flat' } }), P('car', { u: .45, v: .62, c: '#7ea6c9', dir: 1 }),
    box(.1, .35, .5, .52, 2, C.white, { z: 14, roof: { t: 'flat', c: '#f3f1ea' }, stripe: '#5d7b5f' })];
  A.cinema = (lv) => {
    const h = [26, 32][lv];
    return [rect(.05, .78, .9, .2, C.stone), box(.1, .12, .8, .64, h, '#c98d70', { roof: { t: 'flat', c: '#d9c3b2' }, stripe: '#4b3f52', win: { r: 0, n: 0, m: 1 } }),
      box(.25, .76, .5, .06, 8, '#4b3f52', { z: h - 14, roof: { t: 'flat', c: '#f2d06b' } }), P('lights', { u0: .25, u1: .75, v: .83, z: h - 6 }), P('lights', { u0: .25, u1: .75, v: .83, z: h - 14 }),
      box(.4, .78, .2, .04, 9, '#7d4f5d', { roof: { t: 'flat' } }), ...(lv ? [P('spire', { u: .5, v: .4, z: h, h: 14 })] : [])];
  };
  A.vineyard = (lv) => [P('grapes', { u0: .08, u1: .92, v0: .1, v1: lv ? .95 : .8, n: lv ? 5 : 4 }), ...(lv ? [] : [box(.66, .8, .26, .16, 8, '#c9a77c', { roof: { t: 'gable', h: 5, c: '#8d5b4d' }, door: 1 })])];
  A.greenhouse = (lv) => [rect(.05, .05, .9, .9, '#cdbf9d'), box(.1, .12, .8, .34, 10, '#cfe2e6', { roof: { t: 'gable', h: 7, c: '#e5f0f2' }, win: { r: 1, n: 4, m: 1, tight: 1 } }),
    ...(lv ? [box(.1, .54, .8, .34, 10, '#cfe2e6', { roof: { t: 'gable', h: 7, c: '#e5f0f2' }, win: { r: 1, n: 4, m: 1, tight: 1 } })] : [P('field', { u0: .1, u1: .9, v0: .55, v1: .92, n: 5 })])];
  A.sawmill = (lv) => [rect(.05, .62, .9, .34, '#c9b48e'), box(.1, .12, .6, .48, 14, C.wood, { roof: { t: 'gable', h: 9, c: '#6d7d6a' }, rollers: 1 }),
    cyl(.82, .25, .05, 28, C.brick, { smoke: 1 }), box(.2, .72, .5, .1, 3, '#9b6f48', { roof: { t: 'flat', c: '#c9a77c' } }), box(.2, .84, .5, .1, 3, '#9b6f48', { roof: { t: 'flat', c: '#c9a77c' } }),
    box(.3, .78, .3, .1, 3, '#9b6f48', { z: 3, roof: { t: 'flat', c: '#c9a77c' } }), ...(lv ? [box(.74, .62, .18, .3, 8, '#b8b2a5', { roof: { t: 'flat' } })] : [tree(.85, .85, .5, 'pine')])];
  A.kindergarten = () => [rect(.08, .55, .84, .4, '#e8d7aa'), box(.1, .1, .62, .45, 13, '#f2d06b', { roof: { t: 'pyr', h: 9, c: '#e58f7a' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    P('swing', { u: .35, v: .8 }), P('slide', { u: .75, v: .7 }), tree(.88, .2, .5)];
  A.postoffice = () => [box(.15, .2, .7, .56, 15, '#f2d06b', { roof: { t: 'flat', c: '#e9dfc8' }, stripe: '#4f6782', win: { r: 1, n: 2, m: 2 }, door: 1 }),
    box(.82, .82, .08, .08, 6, '#c96a5b', { roof: { t: 'flat' } }), P('flag', { u: .2, v: .85, h: 26, c: '#4f6782' })];
  A.museum = (lv) => [rect(.05, .74, .9, .24, C.stone), box(.1, .14, .8, .58, [22, 26][lv], '#efe7d6', { roof: { t: 'gablev', h: 10, c: '#cfc6b2' }, win: { r: 1, n: 0, m: 3 } }),
    P('cols', { u0: .18, u1: .82, v: .76, h: [20, 24][lv], n: 5 }), ...(lv ? [P('figure', { u: .1, v: .9, z: 0, c: '#9aa0a3' }), P('figure', { u: .9, v: .9, z: 0, c: '#9aa0a3' })] : [])];
  A.trainstation = () => [P('rails', { u0: 0, u1: 2, v: 1.72 }), rect(.05, 1.38, 1.9, .2, C.stone),
    box(.3, .2, 1.3, .9, 22, '#e3c4a8', { roof: { t: 'gable', h: 12, c: '#6d7d6a' }, win: { r: 1, n: 4, m: 2 }, door: 1 }),
    box(.88, .4, .26, .26, 40, '#d9b597', { roof: { t: 'pyr', h: 10, c: '#5f6b5a' }, clock: 1 }),
    box(.2, 1.38, .05, .05, 12, C.steel), box(1.75, 1.38, .05, .05, 12, C.steel), box(.15, 1.3, 1.7, .3, 2, '#7e8c99', { z: 12, roof: { t: 'flat', c: '#9aa6ae' } }),
    P('train', { u: .4, v: 1.72 })];
  A.hydro = (lv) => [box(.1, .2, .8, .55, 18, C.concrete, { roof: { t: 'flat', c: '#d9d5cb' }, win: { r: 1, n: 3, m: 0 }, band: 1 }),
    box(.2, .75, .6, .15, 6, '#b8b2a5', { roof: { t: 'flat', c: '#a6cfd6' } }), rect(.28, .9, .44, .1, '#8ebccb'), P('lines', { u0: .3, u1: .7, v0: .91, v1: .99, n: 2, c: '#eef6f8' }),
    ...(lv ? [box(.7, .25, .14, .14, 10, '#9fb6c6', { z: 18, roof: { t: 'flat' } })] : [])];
  A.maple = () => [tree(.5, .5, 1, 'autumn')];
  A.willow = () => [tree(.5, .5, 1.05, 'willow')];
  A.garden = () => [rect(.08, .08, .84, .84, '#a8855f'), P('grapes', { u0: .14, u1: .86, v0: .14, v1: .7, n: 3, c: '#e2685a' }), box(.66, .72, .2, .16, 7, '#b38b62', { roof: { t: 'gable', h: 4, c: '#6d7d6a' } })];
  A.picnic = () => [rect(0, 0, 1, 1, C.lawn), P('towel', { u: .45, v: .6, c: '#e2685a' }), P('crate', { u: .62, v: .5, c: '#c9a77c' }), tree(.25, .25, .7)];
  A.flagpole = () => [rect(.3, .3, .4, .4, C.stone), P('flag', { u: .5, v: .5, h: 42, c: '#c96a5b' })];
  A.lookout = () => [rect(.1, .1, .8, .8, C.stone), box(.1, .1, .8, .05, 4, '#cfc8ba', { roof: { t: 'flat' } }), P('scope', { u: .55, v: .45 }), P('benchp', { u: .45, v: .8 })];
  A.citygate = () => [box(.05, .3, .25, .4, 26, '#d6c7ad', { roof: { t: 'pyr', h: 9, c: '#a7604b' } }), box(.7, .3, .25, .4, 26, '#d6c7ad', { roof: { t: 'pyr', h: 9, c: '#a7604b' } }),
    box(.3, .35, .4, .3, 7, '#d6c7ad', { z: 17, roof: { t: 'flat', c: '#c9b99d' } }), P('flag', { u: .17, v: .5, z: 35, h: 12, c: '#5d7b5f' }), P('flag', { u: .82, v: .5, z: 35, h: 12, c: '#5d7b5f' })];
  A.clocktower = () => [rect(.15, .15, .7, .7, C.stone), box(.32, .32, .36, .36, 60, '#d9c3a3', { roof: { t: 'pyr', h: 16, c: '#6d7d6a' }, clock: 1, win: { r: 2, n: 1, m: 1 } })];

  // ---------- waterfront ----------
  const posts = (u0, v0, u1, v1, h) => [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map(([u, v]) => box(u, v, .04, .04, h, '#8a6a4c'));
  A.beach = () => [P('towel', { u: .3, v: .35, c: '#7ea6c9' }), P('lounger', { u: .6, v: .3, c: '#f6f2ea' }), P('lounger', { u: .75, v: .62, c: '#e8c873' }),
    P('umb', { u: .52, v: .48, c: '#e58f7a' }), P('umb', { u: .3, v: .72, c: '#9ed2c6' }), P('towel', { u: .5, v: .82, c: '#f4c9d3' })];
  A.beachbar = (lv) => [box(.14, .14, .7, .06, 2, '#c4a27c', { roof: { t: 'flat' } }), ...posts(.16, .18, .74, .6, 12),
    box(.22, .24, .52, .14, 6, '#b38b62', { roof: { t: 'flat', c: '#d9bf7a' } }), box(.12, .14, .72, .56, 2, '#d9bf7a', { z: 12, roof: { t: 'pyr', h: 9, c: '#d9bf7a' } }),
    P('lights', { u0: .14, u1: .86, v: .72, z: 12 }), P('lounger', { u: .4, v: .86 }), ...(lv ? [P('umb', { u: .8, v: .85, c: '#e58f7a' }), tree(.9, .2, .6, 'palm')] : [])];
  A.lifeguard = () => [...posts(.32, .32, .62, .62, 14), box(.28, .28, .4, .4, 8, C.white, { z: 14, roof: { t: 'pyr', h: 7, c: '#c96a5b' }, stripe: '#c96a5b', win: { r: 1, n: 1, m: 1 } }),
    poly4(.4, .66, .6, .95), P('flag', { u: .68, v: .3, z: 22, h: 14, c: '#e2685a' }), P('towel', { u: .2, v: .8, c: '#e8c873' })];
  A.volley = () => [rect(.08, .08, .84, .84, '#efe2c0'), P('lines', { u0: .1, u1: .9, v0: .1, v1: .9, n: 1, c: '#f6f2ea' }), P('net', { u0: .1, u1: .9, v: .5 })];
  A.waterpark = () => [rect(.05, .05, 1.9, 1.9, '#d9e6e0'), rect(.15, .9, 1.1, .95, '#7fc6d6'), P('ripple', { u: .7, v: 1.4, r: .4 }),
    box(1.35, .2, .5, .5, 30, '#e8c873', { roof: { t: 'flat', c: '#e58f7a' } }), P('tube', { u: 1.3, v: .7, r: .35, h: 28, du: -.4, dv: .7, c: '#f6f2ea', c2: '#e58f7a' }),
    P('tube', { u: 1.1, v: .45, r: .3, h: 22, du: -.5, dv: .9, a: 2, c: '#f6f2ea', c2: '#7ea6c9' }),
    P('umb', { u: 1.6, v: 1.3, c: '#e58f7a' }), P('umb', { u: 1.7, v: 1.7, c: '#9ed2c6' }), P('lounger', { u: 1.45, v: 1.6 }), tree(.3, .3, .7, 'palm'), tree(.75, .25, .6, 'palm')];
  A.buoys = () => [P('rope', { pts: [[.1, .5], [.5, .3], [.9, .5]] }), P('buoy', { u: .1, v: .5 }), P('buoy', { u: .5, v: .3, c: '#f2d06b' }), P('buoy', { u: .9, v: .5 })];
  A.swimdeck = () => [P('ripple', { u: .5, v: .5, r: .45 }), ...posts(.18, .18, .78, .78, 2), box(.15, .15, .7, .7, 2, '#c4a27c', { z: 1, roof: { t: 'flat', c: '#cfae86' } }),
    box(.78, .45, .04, .14, 6, C.steel, { z: 1 }), P('lounger', { u: .35, v: .45, c: '#f6f2ea' }), P('umb', { u: .55, v: .3, c: '#e58f7a', z: 3 })];
  A.pedalboat = () => [box(.08, .2, .04, .04, 3, '#7a5d43'), box(.48, .2, .04, .04, 3, '#7a5d43'), box(.88, .2, .04, .04, 3, '#7a5d43'),
    box(.05, .05, .9, .18, 2, '#c4a27c', { z: 3, roof: { t: 'flat', c: '#cfae86' } }), P('swan', { u: .4, v: .55, r: .2 }), P('swan', { u: .65, v: .6, r: .16, ph: 2.5 })];
  A.fishfarm = (lv) => [box(.45, .05, .1, .9, 1.5, '#c4a27c', { z: .5, roof: { t: 'flat', c: '#cfae86' } }), P('pen', { u: .25, v: .3, r: .2 }), P('pen', { u: .75, v: .7, r: .2 }),
    ...(lv ? [P('pen', { u: .25, v: .75, r: .18 }), P('pen', { u: .75, v: .25, r: .18 })] : []), box(.4, .4, .2, .16, 6, C.white, { z: 2, roof: { t: 'gable', h: 4, c: '#7ea6c9' } })];
  A.bungalow = (lv) => [...(lv ? [P('ripple', { u: .5, v: .5, r: .45 })] : []), box(.42, .62, .16, .38, 1.5, '#c4a27c', { z: 4, roof: { t: 'flat', c: '#cfae86' } }), ...posts(.2, .2, .74, .62, 5),
    box(.16, .16, .66, .5, 2, '#c4a27c', { z: 4, roof: { t: 'flat', c: '#cfae86' } }), box(.22, .2, .54, .4, 10, '#efe2cc', { z: 6, roof: { t: 'pyr', h: 10, c: '#c9a868' }, win: { r: 1, n: 1, m: 1 }, door: 1 }),
    ...(lv ? [P('lounger', { u: .3, v: .58, c: '#e8c873' })] : [])];
  A.floatrest = (lv) => [box(.06, .06, .88, .88, 3, '#9aa6ae', { roof: { t: 'flat', c: '#c4a27c' } }), box(.15, .15, .55, .5, 13, '#f3f1ea', { z: 3, roof: { t: 'flat', c: '#e58f7a' }, win: { r: 1, n: 3, m: 2 }, door: 1, awn: '#5d7b5f' }),
    P('umb', { u: .3, v: .82, c: '#f1efe6', z: 3 }), P('umb', { u: .75, v: .8, c: '#e58f7a', z: 3 }), P('lights', { u0: .1, u1: .9, v: .9, z: 12 }), ...(lv ? [box(.15, .15, .3, .3, 7, '#dfe6ea', { z: 16, roof: { t: 'flat', c: '#c4a27c' }, win: { r: 1, n: 1, m: 1 } })] : [])];
  A.offshore = (lv) => [cyl(.5, .5, .2, 6, '#e8c873', { topc: '#cfc6b0' }), box(.47, .47, .06, .06, lv ? 78 : 66, '#f3f1ea', { z: 6 }), box(.43, .45, .14, .1, 5, '#e3e0d8', { z: lv ? 84 : 72 }),
    P('blades', { u: .5, v: .56, z: lv ? 87 : 75, r: lv ? 32 : 26 }), P('ripple', { u: .5, v: .5, r: .35 })];
  A.ferry = () => [P('ripple', { u: .5, v: .5, r: .42 }), ...posts(.07, .08, .9, .66, 4), box(.48, .66, .04, .04, 4, '#8a6a4c'), box(.07, .38, .04, .04, 4, '#8a6a4c'),
    box(.05, .05, .9, .65, 2, '#c4a27c', { z: 4, roof: { t: 'flat', c: '#cfae86' } }), box(.1, .08, .45, .3, 12, '#e9eef0', { z: 6, roof: { t: 'gable', h: 5, c: '#4f6782' }, win: { r: 1, n: 2, m: 1 } }),
    P('boat', { u: .2, v: .84, l: .7, c: '#f3f1ea' }), P('flag', { u: .9, v: .35, z: 6, h: 20, c: '#c96a5b' })];
  A.marina = (lv) => [box(.05, .05, .4, 1.9, 2, '#c4a27c', { z: 1, roof: { t: 'flat', c: '#cfae86' } }), box(.45, .4, 1.5, .1, 1.5, '#c4a27c', { z: 1, roof: { t: 'flat', c: '#cfae86' } }),
    box(.45, 1.2, 1.5, .1, 1.5, '#c4a27c', { z: 1, roof: { t: 'flat', c: '#cfae86' } }),
    P('boat', { u: .6, v: .2, l: .55, mast: 1 }), P('boat', { u: 1.25, v: .2, l: .6, c: '#cfe0e6', mast: 1 }), P('boat', { u: .6, v: .7, l: .6 }), P('boat', { u: 1.3, v: .7, l: .55, mast: 1, c: '#f4c9d3' }),
    P('boat', { u: .65, v: 1.0, l: .5, mast: 1 }), P('boat', { u: .6, v: 1.5, l: .7, c: '#f3f1ea' }), ...(lv ? [P('boat', { u: 1.35, v: 1.5, l: .55, mast: 1 }), P('boat', { u: 1.3, v: 1.0, l: .55, c: '#e8c873' })] : []),
    box(.08, .1, .34, .5, 14, C.white, { z: 3, roof: { t: 'flat', c: '#4f6782' }, win: { r: 1, n: 1, m: 2 }, door: 1 }), P('flag', { u: .3, v: 1.8, z: 3, h: 26, c: '#4f6782' })];

  // ---------- landmarks ----------
  A.oldmill = () => [rect(.05, .05, 1.9, 1.9, C.lawn), P('path', { pts: [[.9, 1.2], [1.1, 1.2], [1.1, 2], [.9, 2]] }),
    cyl(1, .9, .42, 30, '#d6c7ad', { bands: '#cfbf9f' }), cyl(1, .9, .36, 22, '#e3d6bd', { z: 30, top: 14, topc: '#8d5b4d' }),
    P('blades', { u: 1, v: 1.32, z: 46, r: 40 }), box(.2, 1.35, .45, .35, 10, '#c9a77c', { roof: { t: 'gable', h: 6, c: '#8d5b4d' }, door: 1 }),
    P('crate', { u: .78, v: 1.6, c: '#e3cf7f' }), P('crate', { u: .9, v: 1.72, c: '#e3cf7f' }), tree(1.65, .35, .7), tree(1.7, 1.6, .6), P('blooms', { u0: 1.4, u1: 1.9, v0: .9, v1: 1.3 })];
  A.castle = () => {
    const wall = '#d2c4a8', roof = '#8a5a48';
    return [rect(.02, .02, 1.96, 1.96, '#c9bda3'),
      box(.12, .12, 1.76, .16, 16, wall, { roof: { t: 'flat', c: '#c2b495' } }), box(.12, .28, .16, 1.6, 16, wall, { roof: { t: 'flat', c: '#c2b495' } }),
      box(.55, .5, .9, .8, 30, '#ddd0b6', { roof: { t: 'flat', c: '#c2b495' }, win: { r: 2, n: 2, m: 2 } }),
      cyl(.2, .2, .2, 30, wall, { top: 16, topc: roof }), cyl(1.8, .2, .2, 30, wall, { top: 16, topc: roof }), cyl(.2, 1.8, .2, 30, wall, { top: 16, topc: roof }),
      box(1.72, .28, .16, 1.6, 16, wall, { roof: { t: 'flat', c: '#c2b495' } }), box(.28, 1.72, 1.44, .16, 16, wall, { roof: { t: 'flat', c: '#c2b495' }, door: 1 }),
      cyl(1.8, 1.8, .2, 30, wall, { top: 16, topc: roof }), cyl(1, .9, .2, 52, '#e3d6bd', { top: 18, topc: roof }), P('flag', { u: 1, v: .9, z: 70, h: 18, c: '#c96a5b' })];
  };
  A.opera = () => [rect(.05, 1.45, 1.9, .5, C.stone), box(.15, .2, 1.7, 1.2, 26, '#efe7d6', { roof: { t: 'flat', c: '#ddd3bf' }, win: { r: 2, n: 5, m: 3 } }),
    P('cols', { u0: .3, u1: 1.7, v: 1.43, h: 24, n: 7 }), cyl(1, .8, .5, 14, '#efe7d6', { z: 26 }), cyl(1, .8, .5, 2, '#efe7d6', { z: 40, top: 26, topc: '#7fa597' }),
    P('figure', { u: 1, v: .8, z: 68, c: '#d8b44e' }), P('lights', { u0: .2, u1: 1.8, v: 1.6, z: 22 }), P('umb', { u: .3, v: 1.8, c: '#c96a5b' }), P('umb', { u: 1.7, v: 1.8, c: '#c96a5b' })];
  A.skyneedle = () => [rect(.1, .1, 1.8, 1.8, C.stone), P('disc', { u: 1, v: 1, r: .7, c: C.water }), box(.82, .82, .36, .36, 8, '#d9dde0', { roof: { t: 'flat' } }),
    cyl(1, 1, .1, 150, '#e8ecee', { z: 8, bands: '#d5dbe0' }), cyl(1, 1, .36, 10, '#bcd2de', { z: 120, topc: '#e5ecef' }), cyl(1, 1, .44, 4, '#f3f1ea', { z: 116 }),
    cyl(1, 1, .14, 8, '#bcd2de', { z: 132, top: 10, topc: '#9fb6c4' }), P('spire', { u: 1, v: 1, z: 150, h: 40 }), tree(.3, .3, .6), tree(1.7, .3, .6), tree(.3, 1.7, .6), tree(1.7, 1.7, .6)];
  // ---------- production chain ----------
  A.flourmill = (lv) => [box(.12, .2, .55, .55, [20, 24][lv], '#e8dcc4', { roof: { t: 'gable', h: 8, c: '#8d5b4d' }, win: { r: 2, n: 2, m: 1 }, door: 1 }),
    cyl(.8, .3, .11, 30, '#dcd7cb', { top: 8, topc: '#a8adb0' }), cyl(.8, .62, .1, 24, '#dcd7cb', { top: 7, topc: '#a8adb0' }), P('crate', { u: .3, v: .9, c: '#efe7d6' }), P('crate', { u: .45, v: .9, c: '#efe7d6' })];
  A.winery = (lv) => [rect(.05, .62, .9, .34, '#d9c9a8'), box(.1, .12, .66, .5, 16, '#e7d5b4', { roof: { t: 'gablev', h: 8, c: '#a7604b' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    cyl(.25, .8, .07, 6, '#8a5a48', { topc: '#7d4f3f' }), cyl(.42, .8, .07, 6, '#8a5a48', { topc: '#7d4f3f' }), cyl(.59, .8, .07, 6, '#8a5a48', { topc: '#7d4f3f' }),
    ...(lv ? [box(.74, .2, .2, .3, 10, '#d6c7ad', { roof: { t: 'pyr', h: 6, c: '#a7604b' } })] : [tree(.88, .25, .5, 'cherry')])];
  A.cannery = (lv) => [box(.1, .15, .8, .6, [16, 20][lv], '#cfd8dc', { roof: { t: 'saw', h: 6, c: '#8f9aa3', n: 3 }, rollers: 1, win: { r: 1, n: 0, m: 2 } }),
    cyl(.82, .2, .05, 30, '#7d93a3', { smoke: 1 }), P('crate', { u: .25, v: .88, c: '#c9cfd2' }), P('crate', { u: .4, v: .88, c: '#7ea6c9' }), P('crate', { u: .55, v: .88, c: '#c9cfd2' })];
  A.furniture = (lv) => [rect(.05, .65, .9, .3, '#c9b48e'), box(.12, .12, .7, .52, [15, 18][lv], '#c9a77c', { roof: { t: 'gable', h: 9, c: '#6d7d6a' }, win: { r: 1, n: 2, m: 1 }, rollers: 1 }),
    box(.25, .76, .14, .1, 4, '#8a5a48', { roof: { t: 'flat' } }), box(.5, .76, .1, .1, 6, '#8a5a48', { roof: { t: 'flat' } }), cyl(.85, .25, .05, 26, C.brick, { smoke: 1 })];
  A.tradeport = () => [rect(.02, .02, 1.96, 1.96, '#b9b4aa'), P('lines', { u0: .1, u1: 1.9, v0: 1.8, v1: 1.95, n: 9 }),
    box(.08, .1, .55, .5, 14, '#dfe3e5', { roof: { t: 'flat', c: '#c96a5b' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    P('containers', { u: .8, v: .2, rows: 3, cols: 4 }), P('containers', { u: .15, v: 1.0, rows: 3, cols: 3 }),
    P('gantry', { u: 1.3, v: 1.1, h: 34 }), P('gantry', { u: 1.3, v: 1.55, h: 34 }), P('flag', { u: .1, v: .1, z: 14, h: 18, c: '#4f6782' })];
  // ---------- mountains & winter ----------
  A.chalet = (lv) => [box(.18, .22, .62, .5, 8, '#9f7652', { roof: { t: 'flat' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    box(.14, .18, .7, .58, 8, '#b38b62', { z: 8, roof: { t: 'gablev', h: 14, c: '#6d7d6a' }, win: { r: 1, n: 1, m: 1 }, balc: 1 }),
    box(.62, .3, .07, .07, 26, C.stone), tree(.1, .85, .5, 'pine'), ...(lv ? [tree(.9, .9, .45, 'pine'), P('crate', { u: .85, v: .3, c: '#9b6f48' })] : [])];
  A.skilift = (lv) => [box(.1, .55, .4, .35, 10, '#c96a5b', { roof: { t: 'gable', h: 6, c: '#f3f1ea' }, win: { r: 1, n: 1, m: 1 }, door: 1 }),
    box(.8, .12, .06, .06, 40, C.steel), box(.25, .6, .06, .06, 16, C.steel), P('gondola', { u0: .28, v0: .62, z0: 16, u1: .83, v1: .15, z1: 40 }), tree(.8, .8, .5, 'pine'), tree(.15, .2, .45, 'pine'),
    // upgraded: a second line and a ski hut with a sun deck
    ...(lv ? [box(.62, .12, .06, .06, 34, C.steel), box(.5, .62, .06, .06, 14, C.steel), P('gondola', { u0: .53, v0: .64, z0: 14, u1: .65, v1: .15, z1: 34 }),
      box(.62, .72, .24, .2, 8, '#8a6a48', { roof: { t: 'gable', h: 6, c: '#f3f1ea' }, door: 1 })] : [])];
  A.icerink = () => [rect(.05, .05, .9, .9, '#d6d0c4'), P('disc', { u: .5, v: .5, r: .34, c: '#dcecf2' }), P('skaters', { u: .5, v: .5, r: .2 }),
    box(.06, .06, .3, .2, 8, '#7ea6c9', { roof: { t: 'flat', c: '#f3f1ea' } }), P('lights', { u0: .1, u1: .9, v: .92, z: 12 })];
  A.hotspring = () => [rect(.04, .04, .92, .92, '#cdbf9d'), P('steampool', { u: .35, v: .6, r: .25 }), P('steampool', { u: .7, v: .35, r: .18 }),
    box(.55, .62, .38, .3, 9, '#b38b62', { roof: { t: 'pyr', h: 8, c: '#6d7d6a' }, door: 1 }), tree(.15, .15, .5, 'pine')];
  A.pension = (lv) => [box(.15, .2, .66, .55, [16, 22][lv], '#f1e3c8', { roof: { t: 'gable', h: 9, c: '#5d7b5f' }, win: { r: lv ? 2 : 1, n: 2, m: 2 }, door: 1, balc: lv > 0 }),
    P('blooms', { u0: .1, u1: .5, v0: .8, v1: .95 }), P('benchp', { u: .62, v: .88 }), tree(.88, .25, .5)];
  // ---------- terraform tool icons ----------
  A.tfill = () => [rect(0, 0, 1, .5, C.water), rect(0, .5, 1, .5, C.sand)];
  A.tgrass = () => [rect(0, 0, 1, 1, C.sand), rect(.15, .15, .7, .7, C.lawn), P('blooms', { u0: .25, u1: .75, v0: .25, v1: .75 })];
  A.tdig = () => [P('disc', { u: .5, v: .5, r: .38, c: C.water }), P('reeds', { u: .8, v: .3 })];
  A.tflat = () => [rect(0, 0, 1, 1, '#c4c993'), box(.3, .3, .4, .4, 3, '#a29e92', { roof: { t: 'flat' } })];
  A.thill = () => [box(.1, .1, .8, .8, 10, '#bec48c', { roof: { t: 'pyr', h: 8, c: '#c9cd98' }, nosnow: 1 })];

  LH.ART = A;
  LH.ART_KIT = { box, cyl, flat, rect, tree, P, C };
  LH.ART_COLORS = C;
  LH.artFor = function (id, lv) {
    const f = A[id];
    if (!f) return [];
    const levels = LH.DEFS[id].lv.length;
    return f(Math.min(lv, levels - 1)) || f(0);
  };
})();
