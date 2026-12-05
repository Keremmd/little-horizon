/* round-4 building art: city-centre landmarks, transport, attractions and utilities */
(function () {
  const LH = window.LH, A = LH.ART;
  const C = { stone: '#d6d0c4', steel: '#a8adb0', glass: '#a9c3d1', water: '#86c0cf', cream: '#efe5d3', white: '#f3f1ea', lawn: '#a6cc86', pave: '#d9d3c6' };
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const rect = (u, v, w, d, c, o) => flat([[u, v], [u + w, v], [u + w, v + d], [u, v + d]], c, o);
  const tree = (u, v, s, kind, o) => Object.assign({ k: 'tree', u, v, s, kind: kind || 'oak' }, o || {});
  const P = (k, o) => Object.assign({ k }, o);
  const swap = (n, id, fn) => { const old = A[id]; if (!old) return; A[id] = (lv) => fn(lv || 0, old); };

  // 1 luxury tower: stone podium, glass shaft between stone piers, stepped crown lit at night
  swap(1, 'tower', (lv) => {
    const h = [78, 92, 104][lv], z1 = 10 + h;
    const o = [rect(.06, .06, .88, .88, C.pave), box(.1, .1, .8, .8, 10, '#e9e1d0', { roof: { t: 'flat', c: '#d9d0bd' }, win: { r: 1, n: 3, m: 3 }, door: 1 }),
      box(.16, .16, .68, .68, h, '#9fbccc', { z: 10, roof: { t: 'flat', c: '#e5e0d3' }, win: { r: Math.round(h / 8), n: 3, m: 3, tight: 1 } }),
      P('xglass', { u0: .16, v0: .16, u1: .84, v1: .84, z0: 10, z1, n: 3 }),
      box(.14, .78, .07, .07, h, '#ece4d3', { z: 10, nocap: 1 }), box(.78, .78, .07, .07, h, '#ece4d3', { z: 10, nocap: 1 }), box(.78, .14, .07, .07, h, '#ece4d3', { z: 10, nocap: 1 }),
      box(.32, .86, .36, .1, 1.4, '#4f6782', { z: 7, roof: { t: 'flat', c: '#e8c873' } }),
      box(.24, .24, .52, .52, 16, '#aec7d4', { z: z1, roof: { t: 'flat', c: '#e5e0d3' }, win: { r: 2, n: 2, m: 2, tight: 1 } }), P('xglass', { u0: .24, v0: .24, u1: .76, v1: .76, z0: z1, z1: z1 + 16, n: 2 }),
      box(.22, .22, .56, .56, 2, '#ece4d3', { z: z1 + 16, roof: { t: 'flat', c: '#f3eee2' } })];
    if (lv >= 1) o.push(box(.32, .32, .36, .36, 10, '#ece4d3', { z: z1 + 18, roof: { t: 'flat', c: '#e8c873' }, stripe: '#e8c873' }), P('xcrownlight', { u: .5, v: .5, z: z1 + 20, r: 30 }));
    if (lv >= 2) o.push(box(.39, .39, .22, .22, 8, '#e8c873', { z: z1 + 28, roof: { t: 'pyr', h: 8, c: '#d4ad52' } }), P('spire', { u: .5, v: .5, z: z1 + 44, h: 18 }), P('xbeacon', { u: .5, v: .5, z: z1 + 62 }));
    else o.push(P('xbeacon', { u: .5, v: .5, z: z1 + (lv ? 29 : 19) }));
    return o;
  });

  // 2 office: dark glass lobby, a curtain wall with mullions and reflections, plant room and mast on the roof
  swap(2, 'office', (lv) => {
    const h = [64, 84, 104][lv];
    const o = [rect(.04, .04, .92, .92, C.pave), rect(.08, .84, .84, .12, '#c9c3b5'),
      box(.14, .14, .72, .72, 9, '#3f4b55', { roof: { t: 'flat', c: '#5c6670' } }), box(.12, .12, .76, .76, h - 9, '#7fa7bf', { z: 9, roof: { t: 'flat', c: '#d9dfe2' }, win: { r: Math.round(h / 9), n: 4, m: 4, tight: 1 }, band: 1 }),
      P('xglass', { u0: .12, v0: .12, u1: .88, v1: .88, z0: 9, z1: h, n: 5 }),
      box(.3, .86, .4, .08, 1.2, '#e8eef0', { z: 8, roof: { t: 'flat', c: '#f3f6f7' } }),
      box(.22, .24, .34, .3, 7, '#cfd6da', { z: h, roof: { t: 'flat', c: '#b9c1c6' }, rollers: 1 }), box(.62, .56, .16, .16, 4, '#aeb6bb', { z: h, roof: { t: 'flat', c: '#c2c9cd' } }),
      tree(.92, .3, .26), tree(.3, .94, .26)];
    if (lv >= 1) o.push(box(.6, .26, .2, .2, 3, '#e8c873', { z: h, roof: { t: 'flat', c: '#f2d685' } }));
    if (lv >= 2) o.push(P('spire', { u: .7, v: .66, z: h + 4, h: 26 }), P('xbeacon', { u: .7, v: .66, z: h + 30 }));
    return o;
  });

  // 3 shopping mall: glass atrium vault, a glazed entrance with a canopy, banners and a car park
  swap(3, 'mall', (lv) => {
    const H = [22, 28][lv];
    return [rect(.04, .04, 1.92, 1.92, '#cfcac0'), rect(.1, 1.62, 1.8, .32, '#8d9196'), P('lines', { u0: .16, u1: 1.84, v0: 1.64, v1: 1.92, n: 10 }),
      box(.1, .12, 1.8, 1.4, H, '#f1ece2', { roof: { t: 'flat', c: '#ddd6c8' }, stripe: '#c96a5b', win: { r: 1, n: 7, m: 5 } }),
      P('xvault', { u0: .3, u1: 1.7, vc: .82, r: .32, z: H, glass: 1 }),
      box(.7, 1.48, .6, .12, H - 4, '#a9c3d1', { roof: { t: 'flat', c: '#e8e3d8' }, win: { r: 2, n: 4, m: 1, tight: 1 } }), P('xglass', { u0: .7, v0: 1.48, u1: 1.3, v1: 1.6, z0: 0, z1: H - 4, n: 4 }),
      box(.64, 1.56, .72, .12, 1.6, '#c96a5b', { z: 9, roof: { t: 'flat', c: '#d97c6c' } }),
      P('flag', { u: .3, v: 1.56, z: 0, h: 22, c: '#e8c873' }), P('flag', { u: 1.7, v: 1.56, z: 0, h: 22, c: '#5f97c9' }),
      P('car', { u: .35, v: 1.78, c: '#7ea6c9', dir: 1 }), P('car', { u: .95, v: 1.78, c: '#e8c873', dir: 1 }), P('car', { u: 1.45, v: 1.78, c: '#d9705f', dir: 1 }),
      tree(.14, 1.56, .34), tree(1.86, 1.56, .34), ...(lv ? [box(1.5, .2, .3, .3, 6, '#cfd6da', { z: H, roof: { t: 'flat', c: '#b9c1c6' } })] : [])];
  });

  // 4 cinema: posters in frames, a bulb marquee, a vertical sign with chasing lights, a ticket booth
  swap(4, 'cinema', (lv) => {
    const h = [26, 32][lv];
    return [rect(.04, .72, .92, .26, C.stone), box(.1, .1, .8, .62, h, '#b5776a', { roof: { t: 'flat', c: '#d9c3b2' }, stripe: '#4b3f52' }),
      P('xposter', { u0: .14, u1: .86, v: .721, z: 2.5, h: 9, n: 3, cols: ['#4f6782', '#d9705f', '#e8c873'] }),
      box(.12, .72, .76, .12, 4, '#4b3f52', { z: 13, roof: { t: 'flat', c: '#f2d06b' } }), P('lights', { u0: .14, u1: .86, v: .845, z: 17 }), P('lights', { u0: .14, u1: .86, v: .845, z: 13.5 }),
      box(.42, .8, .16, .1, 7, '#e8c873', { roof: { t: 'flat', c: '#c96a5b' } }),
      P('xblade', { u: .9, v: .28, z: 10, h: h + (lv ? 10 : 4) - 10, c: '#4b3f52', letters: ['#e8c873', '#e8c873', '#e8c873', '#e8c873'] }),
      ...(lv ? [P('spire', { u: .5, v: .4, z: h, h: 14 })] : [])];
  });

  // 5 hospital: tower with a helipad, a low wing, an emergency canopy with ambulances
  swap(5, 'hospital', (lv) => {
    const H = [40, 52][lv];
    return [rect(.04, .04, 1.92, 1.92, '#d6d0c4'), rect(.2, 1.2, .9, .76, '#c9c3b5'),
      box(.15, .15, 1.05, .95, H, '#f6f6f2', { roof: { t: 'flat', c: '#e1ded6' }, win: { r: [5, 6][lv], n: 5, m: 4 }, stripe: '#5f97c9' }), P('heli', { u: .67, v: .62, z: H }),
      box(1.3, .2, .58, 1.0, 22, '#eef1f2', { roof: { t: 'flat', c: '#dfe4e6' }, win: { r: 2, n: 3, m: 4 } }), P('cross', { u: 1.6, v: 1.2, z: 22.4, s: .18 }),
      P('xamb', { u: .34, v: 1.5 }), ...(lv ? [P('xamb', { u: .78, v: 1.5 })] : []),
      box(.3, 1.4, .03, .03, 10, '#cfd6da'), box(1.0, 1.4, .03, .03, 10, '#cfd6da'),
      box(.24, 1.1, .82, .34, 1.4, '#5f97c9', { z: 10, roof: { t: 'flat', c: '#7ea6c9' } }), box(.36, 1.42, .58, .04, 3, '#d9584a', { z: 11.4 }),
      tree(1.5, 1.45, .45), tree(1.8, 1.7, .42), tree(1.35, 1.8, .38), P('benchp', { u: 1.62, v: 1.55 })];
  });

  // 6 hotel: balconies, a porte-cochere with flags, a vertical sign and a rooftop pool
  swap(6, 'hotel', (lv) => {
    const h = [58, 76][lv];
    return [rect(.04, .04, .92, .92, C.pave),
      box(.14, .12, .7, .64, h, '#efe2cc', { roof: { t: 'flat', c: '#ddd3c2' }, win: { r: Math.round(h / 8), n: 3, m: 3 }, balc: 1 }),
      flat([[.22, .18], [.6, .18], [.6, .46], [.22, .46]], '#6fb7cf', { z: h + 0.5 }), P('umb', { u: .7, v: .3, z: h, c: '#e58f7a' }), P('umb', { u: .7, v: .55, z: h, c: '#5f97c9' }),
      box(.12, .1, .74, .04, 3, '#d9cdb5', { z: h }), box(.82, .1, .04, .68, 3, '#d9cdb5', { z: h }),
      P('xblade', { u: .84, v: .3, z: 16, h: h - 26, c: '#4f6782', rgb: '255,210,140', letters: ['#e8c873', '#e8c873', '#e8c873', '#e8c873', '#e8c873'] }),
      box(.24, .8, .03, .03, 9, '#cfd6da'), box(.7, .8, .03, .03, 9, '#cfd6da'),
      box(.2, .76, .56, .16, 1.6, '#4f6782', { z: 9, roof: { t: 'flat', c: '#e8c873' } }),
      P('flag', { u: .08, v: .94, z: 0, h: 18, c: '#d9705f' }), P('flag', { u: .94, v: .94, z: 0, h: 18, c: '#5f97c9' })];
  });

  // 7 fuel station: canopy with lit underside, two pump islands, a price pylon and a shop
  swap(7, 'gasstation', () => [rect(.02, .02, .96, .96, '#bdbab2'), rect(.06, .36, .6, .58, '#a9a6a0'),
    box(.62, .08, .32, .32, 12, C.white, { roof: { t: 'flat', c: '#dedad0' }, stripe: '#5d7b5f', win: { r: 1, n: 1, m: 1 }, door: 1, awn: '#5d7b5f' }),
    box(.16, .44, .4, .07, 1, '#e2ded4', { roof: { t: 'flat', c: '#eeebe4' } }), box(.16, .74, .4, .07, 1, '#e2ded4', { roof: { t: 'flat', c: '#eeebe4' } }),
    box(.1, .38, .04, .04, 14, C.steel), box(.58, .38, .04, .04, 14, C.steel),
    P('xpump', { u: .2, v: .445 }), P('xpump', { u: .42, v: .445, c: '#e8c873' }),
    P('car', { u: .36, v: .62, c: '#7ea6c9', dir: 1 }),
    P('xpump', { u: .2, v: .745 }), P('xpump', { u: .42, v: .745, c: '#e8c873' }),
    box(.1, .86, .04, .04, 14, C.steel), box(.58, .86, .04, .04, 14, C.steel),
    box(.06, .34, .6, .58, 2.6, '#f6f6f2', { z: 14, roof: { t: 'flat', c: '#ffffff' }, stripe: '#5d7b5f' }), P('xcanopylight', { u: .36, v: .64 }),
    P('xpylonsign', { u: .86, v: .5, h: 22 })]);

  // 8 metro: a stair well going down under a glass canopy, a lit M cube, benches
  swap(8, 'metro', () => [rect(.04, .04, .92, .92, C.stone), P('lines', { u0: .06, u1: .94, v0: .06, v1: .1, n: 8, c: '#c9c3b5' }),
    P('xstairs', { u: .22, v: .3, w: .36, d: .46 }),
    box(.18, .26, .44, .04, 4, '#cfd2d4', { roof: { t: 'flat', c: '#e1e4e6' } }), box(.18, .3, .04, .46, 4, '#cfd2d4', { roof: { t: 'flat', c: '#e1e4e6' } }), box(.58, .3, .04, .46, 4, '#cfd2d4', { roof: { t: 'flat', c: '#e1e4e6' } }),
    box(.19, .27, .02, .02, 14, '#7e8c99'), box(.59, .27, .02, .02, 14, '#7e8c99'), box(.19, .5, .02, .02, 12, '#7e8c99'), box(.59, .5, .02, .02, 12, '#7e8c99'),
    box(.17, .25, .46, .28, 1, '#a9c3d1', { z: 13, roof: { t: 'flat', c: '#c4dbe5' } }),
    P('benchp', { u: .78, v: .32 }), tree(.86, .12, .26),
    box(.79, .8, .04, .04, 20, '#4f6782', { nocap: 1 }), box(.72, .73, .18, .18, 8, '#3f7fc4', { z: 20, roof: { t: 'flat', c: '#f3f1ea' } }), P('xm', { u: .72, v: .91, z: 21, w: .18, h: 6 })]);

  // 9 train station: an arched glass train shed over the platform, the clock tower kept
  swap(9, 'trainstation', () => [P('rails', { u0: 0, u1: 2, v: 1.72 }), rect(.05, 1.36, 1.9, .22, '#cfc9bc'),
    box(.3, .16, 1.3, .9, 22, '#e3c4a8', { roof: { t: 'gable', h: 12, c: '#6d7d6a' }, win: { r: 1, n: 4, m: 2 }, door: 1 }),
    box(.88, .36, .26, .26, 40, '#d9b597', { roof: { t: 'pyr', h: 10, c: '#5f6b5a' }, clock: 1 }),
    ...[.12, .7, 1.3, 1.86].map((u) => box(u, 1.3, .04, .04, 12, '#7e8c99')),
    P('train', { u: .4, v: 1.72 }),
    ...[.12, .7, 1.3, 1.86].map((u) => box(u, 1.94, .04, .04, 12, '#7e8c99')),
    P('xvault', { u0: .08, u1: 1.92, vc: 1.64, r: .34, z: 12, glass: 1, alpha: .62 })]);

  // 10 lighthouse: rocks, a keeper's cottage, a striped tower with a railed gallery and a glass lantern
  swap(10, 'lighthouse', () => [P('disc', { u: .5, v: .5, r: .46, c: '#b3ad9f' }), box(.62, .72, .2, .16, 3, '#a39d90', { roof: { t: 'flat', c: '#bdb7a9' } }), box(.12, .18, .18, .16, 2.5, '#a39d90', { roof: { t: 'flat', c: '#bdb7a9' } }),
    box(.12, .52, .34, .3, 10, C.white, { roof: { t: 'gable', h: 7, c: '#c96a5b' }, door: 1, win: { r: 1, n: 1, m: 1 } }),
    cyl(.58, .44, .19, 4, '#e6e1d6', { topc: '#d6d0c4' }), cyl(.58, .44, .15, 44, C.white, { z: 4, bands: '#c96a5b' }),
    P('xgallery', { u: .58, v: .44, z: 48, r: .19, part: 'floor', floor: '#9aa0a5' }),
    cyl(.58, .44, .12, 9, '#ffe9a8', { z: 48, glow: 1, top: 7, topc: '#c96a5b' }), P('xgallery', { u: .58, v: .44, z: 48, r: .19, part: 'rail' }),
    P('beam', { u: .58, v: .44, z: 52 })]);

  // 11 aqueduct: two tiers of real round arches carrying the water channel
  swap(11, 'aqueduct', () => [rect(.02, .02, 1.96, 1.96, C.lawn), P('path', { pts: [[.02, 1.3], [1.98, 1.3], [1.98, 1.46], [.02, 1.46]] }), tree(.3, .3, .55, 'oak'), tree(1.7, .35, .5, 'oak'), tree(.9, .4, .45, 'pine'),
    P('xarcade', { u0: .06, u1: 1.94, v0: .9, v1: 1.1, z: 0, h: 24, n: 5, c: '#d8c9a8' }),
    P('xarcade', { u0: .06, u1: 1.94, v0: .92, v1: 1.08, z: 24, h: 11, n: 10, c: '#d8c9a8', pier: .32, crown: 2 }),
    box(.06, .9, 1.88, .03, 2.5, '#c8b893', { z: 35 }), box(.06, 1.07, 1.88, .03, 2.5, '#c8b893', { z: 35 }), rect(.08, .93, 1.84, .14, C.water, { z: 36 }),
    tree(.4, 1.65, .5, 'oak'), tree(1.6, 1.72, .55, 'cherry'), P('blooms', { u0: .9, u1: 1.3, v0: 1.6, v1: 1.9 })]);

  // 12 Tree of Life: stone ring, roots, a twisted trunk, a full crown with blossom and lanterns
  swap(12, 'lifetree', () => [rect(.04, .04, 1.92, 1.92, C.lawn), P('disc', { u: 1, v: 1, r: .86, c: '#b8d79a' }), P('disc', { u: 1, v: 1, r: .58, c: '#d6d0c4' }), P('disc', { u: 1, v: 1, r: .5, c: '#9cc28a' }),
    P('path', { pts: [[.92, 1.5], [1.08, 1.5], [1.08, 1.98], [.92, 1.98]] }), P('path', { pts: [[1.5, .92], [1.98, .92], [1.98, 1.08], [1.5, 1.08]] }),
    P('blooms', { u0: .2, u1: .6, v0: .2, v1: .5 }), P('blooms', { u0: 1.4, u1: 1.8, v0: 1.45, v1: 1.8 }), P('benchp', { u: .45, v: 1.5 }), P('benchp', { u: 1.5, v: .45 }),
    P('xlife', { u: 1, v: 1, s: 1.1 })]);

  // 13 spaceport: a launch pad with a flame trench, a braced gantry with swing arms, a finned rocket, tanks and a radar dish
  swap(13, 'spaceport', () => [rect(.02, .02, 1.96, 1.96, '#cfd2d4'), P('disc', { u: 1.02, v: .98, r: .58, c: '#9aa0a5' }), rect(.86, 1.28, .32, .5, '#4a4f55'),
    box(.08, 1.4, .7, .5, 14, '#eef0f1', { roof: { t: 'flat', c: '#dfe3e6' }, win: { r: 1, n: 4, m: 1 }, door: 1, stripe: '#5f97c9' }), P('xdish', { u: .3, v: 1.6, z: 18, r: 7 }),
    P('xgantry', { u: 1.26, v: .6, w: .22, h: 86, arms: [34, 60, 76], reach: .08 }),
    P('xrocket', { u: 1.02, v: .98, z: 3, h: 66, r: .16 }),
    cyl(1.72, 1.55, .15, 16, '#f4f5f6', { top: 6, topc: '#dfe3e6' }), cyl(1.48, 1.76, .12, 12, '#f4f5f6', { top: 5, topc: '#dfe3e6' }),
    P('flag', { u: .2, v: 1.3, z: 0, h: 20, c: '#7ea6c9' })]);

  // 14 cable car: valley and summit stations, a lattice pylon, two ropes with cabins moving both ways
  swap(14, 'cablecar', () => [rect(.02, .02, 1.96, 1.96, C.lawn), rect(1.25, .08, .68, .68, '#bfb6a5'),
    box(1.36, .18, .44, .44, 40, '#e8e1d2', { roof: { t: 'pyr', h: 10, c: '#c96a5b' }, win: { r: 3, n: 1, m: 2 } }), box(1.32, .14, .52, .52, 3, '#d9d2c1', { z: 40, roof: { t: 'flat' } }),
    tree(.3, .3, .6, 'pine'), tree(.7, .2, .5, 'pine'), tree(1.1, .3, .5, 'pine'),
    P('xpylon', { u: .95, v: .95, h: 36 }),
    box(.12, 1.32, .5, .48, 14, '#e8e1d2', { roof: { t: 'gable', h: 8, c: '#c96a5b' }, win: { r: 1, n: 2, m: 1 }, door: 1 }), box(.5, 1.36, .14, .3, 10, '#cfc8b8', { roof: { t: 'flat', c: '#b9b2a2' } }),
    P('xcable', { a: [.56, 1.44, 16], b: [1.52, .44, 44], n: 3, cols: ['#d9584a', '#e8c873', '#5f97c9'] }),
    tree(1.7, 1.6, .55, 'pine'), tree(1.3, 1.8, .5, 'pine')]);

  // 15 aquarium: a barrel-vaulted hall, a tall glass tank with fish beside it, the dolphin pool and penguins
  swap(15, 'aquarium', () => [rect(.02, .02, 1.96, 1.96, '#dcd6c8'), P('disc', { u: 1.45, v: 1.42, r: .42, c: '#6fb1c7' }), P('dolphin', { u: 1.45, v: 1.42 }),
    box(.12, .12, 1.1, 1.0, 18, '#e8f1f4', { roof: { t: 'flat', c: '#d6e7ee' }, win: { r: 2, n: 4, m: 2 }, door: 1, stripe: '#5f97c9' }),
    P('xvault', { u0: .12, u1: 1.22, vc: .62, r: .5, z: 18, c: '#7fb7cf', rib: '#5f8fa6', ribs: 6 }),
    cyl(1.58, .5, .36, 3, '#cfd6da', { topc: '#dfe5e8' }), P('xtank', { u: 1.58, v: .5, z: 3, r: .31, h: 36 }),
    rect(.25, 1.35, .6, .45, '#e9eef0'), rect(.3, 1.62, .5, .14, '#9fcbd8'), P('animals', { u: .55, v: 1.5, ru: .18, rv: .08, kinds: ['penguin', 'penguin', 'penguin'] })]);

  // 16 water tower: braced legs, a railed walkway, a riveted tank with a cone roof and a ladder
  swap(16, 'watertower', (lv) => {
    const z = lv ? 40 : 34;
    return [rect(.1, .1, .8, .8, '#c9c3b5'), P('xgantry', { u: .3, v: .3, w: .36, h: z, c: '#8fa3b0' }),
      P('xgallery', { u: .5, v: .5, z: z + 3, r: .36, part: 'floor', floor: '#7f98a8' }),
      cyl(.5, .5, .29, lv ? 20 : 16, '#9fb9c8', { z: z + 3, top: 9, topc: '#7f98a8', bands: lv ? '#b7ccd8' : null }),
      P('xgallery', { u: .5, v: .5, z: z + 3, r: .36, part: 'rail' }), box(.72, .66, .02, .02, z + 3, '#6f8796', { nocap: 1 }), box(.74, .66, .02, .02, z + 3, '#6f8796', { nocap: 1 })];
  });
})();
