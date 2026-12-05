/* round-5 building art: new looks for 22 buildings, each wrapping the old art function */
(function () {
  const LH = window.LH, A = LH.ART;
  const C = { stone: '#d6d0c4', steel: '#a8adb0', glass: '#a9c3d1', water: '#86c0cf', cream: '#efe5d3', white: '#f3f1ea', lawn: '#a6cc86', pave: '#d9d3c6', wood: '#8a6038' };
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const rect = (u, v, w, d, c, o) => flat([[u, v], [u + w, v], [u + w, v + d], [u, v + d]], c, o);
  const ell = (u, v, ru, rv, c, o) => flat(Array.from({ length: 14 }, (_, i) => [u + Math.cos((i / 14) * Math.PI * 2) * ru, v + Math.sin((i / 14) * Math.PI * 2) * rv]), c, o);
  const tree = (u, v, s, kind, o) => Object.assign({ k: 'tree', u, v, s, kind: kind || 'oak' }, o || {});
  const P = (k, o) => Object.assign({ k }, o);
  const flatRoof = (c) => ({ roof: { t: 'flat', c } });
  const swap = (id, fn) => { const old = A[id]; if (!old) return; A[id] = (lv) => fn(lv || 0, old); };
  // low fence along an edge: thin boxes, back edges first
  const fence = (u0, v0, u1, v1, c) => [box(u0, v0, u1 - u0, 0.02, 2.4, c, flatRoof(c)), box(u0, v0, 0.02, v1 - v0, 2.4, c, flatRoof(c)), box(u1 - 0.02, v0, 0.02, v1 - v0, 2.4, c, flatRoof(c)), box(u0, v1 - 0.02, u1 - u0, 0.02, 2.4, c, flatRoof(c))];

  // high-rise estate: a retail podium, two towers joined by a glass sky bridge, roof gardens
  swap('complex', (lv) => {
    const H = lv ? 96 : 74, H2 = Math.round(H * 0.84), fl = Math.round(H / 7), zb = 9 + Math.round(H * 0.6);
    return [rect(.02, .02, 1.96, 1.96, C.pave), rect(.06, 1.46, 1.88, .48, C.lawn),
      box(.1, .26, 1.8, 1.1, 9, '#d6cfc2', Object.assign(flatRoof('#c9c2b4'), { win: { r: 1, n: 7, m: 4 }, door: 1, awn: '#5d7b5f' })),
      box(.22, .34, .56, .56, H, '#efe9df', Object.assign(flatRoof('#dcd5c8'), { z: 9, win: { r: fl, n: 4, m: 4 } })),
      box(.36, .44, .2, .2, 4, '#c9c2b4', Object.assign(flatRoof('#bdb6a8'), { z: 9 + H })), tree(.62, .76, .18, 'oak', { z: 9 + H }),
      box(.78, .48, .44, .28, 7, '#a9c3d1', Object.assign(flatRoof('#c4dbe5'), { z: zb })), P('xglass', { u0: .78, v0: .48, u1: 1.22, v1: .76, z0: zb, z1: zb + 7, n: 4 }),
      box(1.22, .34, .56, .56, H2, '#e7e1d6', Object.assign(flatRoof('#d6cfc2'), { z: 9, win: { r: Math.round(H2 / 7), n: 4, m: 4 } })),
      tree(1.5, .62, .2, 'oak', { z: 9 + H2 }), tree(1.66, .78, .16, 'pine', { z: 9 + H2 }),
      tree(.3, 1.72, .3), P('benchp', { u: .7, v: 1.66 }), tree(1.05, 1.76, .26), P('lamp', { u: 1.36, v: 1.62, h: 22 }), tree(1.72, 1.72, .3)];
  });

  // vertical forest: a wider tower with planted balconies every other floor and trees on the roof
  swap('ecotower', (lv) => {
    const H = [44, 60, 78][lv] || 78, fl = Math.round(H / 7), out = [rect(.04, .04, .92, .92, C.pave), rect(.06, .7, .88, .24, C.lawn),
      box(.24, .22, .5, .5, H, '#ebe6dc', Object.assign(flatRoof('#d8d2c6'), { win: { r: fl, n: 3, m: 3 }, door: 1 }))];
    for (let k = 1; k * 14 < H - 4; k++) {
      const z = k * 14 - 3, sh = k % 2;
      out.push(box(.2, .7, .56, .07, 2.4, '#8c7a62', Object.assign(flatRoof('#6fa457'), { z })), box(.72, .18, .07, .56, 2.4, '#8c7a62', Object.assign(flatRoof('#6fa457'), { z })));
      out.push(tree(sh ? .3 : .6, .75, .1, 'oak', { z: z + 2 }), tree(.77, sh ? .62 : .32, .1, sh ? 'pine' : 'oak', { z: z + 2 }));
    }
    out.push(tree(.38, .38, .2, 'oak', { z: H }), tree(.6, .56, .16, 'pine', { z: H }), tree(.2, .86, .22), P('benchp', { u: .62, v: .86 }));
    return out;
  });

  // sky needle: a slim shaft rising from a pond plaza to a glass observation pod and an antenna
  swap('skyneedle', () => [rect(.04, .04, 1.92, 1.92, C.pave), P('disc', { u: 1, v: 1, r: .62, c: '#86c0cf' }),
    tree(.22, .22, .3), tree(1.78, .22, .3), tree(.22, 1.78, .3), P('benchp', { u: 1.5, v: 1.7 }), P('lamp', { u: .5, v: 1.6, h: 22 }),
    cyl(1, 1, .2, 6, '#d6d0c4'), cyl(1, 1, .075, 82, '#eceae4', { z: 6 }),
    cyl(1, 1, .26, 4, '#cfd6db', { z: 84 }), cyl(1, 1, .34, 7, '#9fc1d1', { z: 88, glow: 1 }), cyl(1, 1, .3, 3, '#e9e6df', { z: 95 }),
    cyl(1, 1, .14, 4, '#dedad3', { z: 98 }), cyl(1, 1, .02, 24, '#c9c5bc', { z: 102 }), P('xbeacon', { u: 1, v: 1, z: 127 }), tree(1.78, 1.78, .3)]);

  // balloon port: a ticket hut, one balloon tethered on the field and two already up
  swap('balloonport', () => [rect(.04, .04, .92, .92, C.lawn), ell(.58, .58, .3, .3, '#d9cdb3'),
    box(.08, .1, .26, .2, 10, '#f1e6d2', { roof: { t: 'gable', h: 5, c: '#d9584a' }, door: 1, win: { r: 1, n: 1, m: 1 } }),
    P('flag', { u: .38, v: .12, h: 20, c: '#e0a43a' }), tree(.12, .82, .22),
    P('xballoon', { u: .85, v: .28, z: 34, r: 12, c: '#7db37a', c2: '#f3d27a', ph: 4 }),
    P('xballoon', { u: .6, v: .62, z: 12, r: 14, c: '#e0a43a', c2: '#d9584a', ph: 0 }),
    P('xballoon', { u: .28, v: .62, z: 46, r: 15, c: '#5f97c9', c2: '#f6efe0', ph: 2 })]);

  // carousel: striped canopy, horses going round on golden poles, lights at night
  swap('carousel', () => [rect(.04, .04, .92, .92, C.pave), ell(.5, .5, .44, .44, '#e6dccb'),
    P('lamp', { u: .1, v: .12, h: 22 }), P('xcarousel', { u: .5, v: .5, r: .36, h: 16, cols: ['#d9584a', '#f6efe0'] }), P('benchp', { u: .86, v: .2 }), tree(.12, .88, .2)]);

  // gazebo: an eight-post pavilion on a round platform with a green cone roof and a lantern
  swap('gazebo', () => {
    const out = [rect(.04, .04, .92, .92, C.lawn), P('blooms', { u0: .06, u1: .3, v0: .7, v1: .94 }), P('blooms', { u0: .7, u1: .94, v0: .06, v1: .3 }), cyl(.5, .5, .4, 2, '#e7dfd0')];
    const posts = Array.from({ length: 8 }, (_, k) => [.5 + Math.cos((k / 8) * Math.PI * 2 + .39) * .32, .5 + Math.sin((k / 8) * Math.PI * 2 + .39) * .32]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    posts.forEach(([u, v], i) => { if (i === 4) out.push(P('figure', { u: .48, v: .52, z: 2, c: '#5f97c9' }), P('figure', { u: .56, v: .46, z: 2, c: '#d9584a' })); out.push(box(u - .02, v - .02, .04, .04, 13, '#f6f4ee', { z: 2, nocap: 1 })); });
    out.push(box(.14, .14, .72, .72, 1.6, '#f6f4ee', { z: 15, roof: { t: 'pyr', h: 12, c: '#5d8a64' } }), box(.48, .48, .04, .04, 4, '#e0a43a', { z: 28.5, nocap: 1 }), tree(.86, .86, .22));
    return out;
  });

  // pier: the old deck with lamps, a bench, people fishing and a rowing boat tied up
  swap('pier', (lv, old) => [...old(lv), P('lamp', { u: .2, v: .18, h: 22 }), P('lamp', { u: .82, v: .78, h: 22 }),
    P('benchp', { u: .5, v: .5 }), P('crate', { u: .74, v: .26, z: 6, c: '#b8735a' }), P('crate', { u: .84, v: .3, z: 6, c: '#d9a35c' }),
    cyl(.9, .5, .06, 1, '#d9584a', { z: 6, bands: '#f3f1ea' }), P('flag', { u: .12, v: .88, h: 16, c: '#4f86b8' })]);

  // water pump: a brick pump house, a tank, blue pipes along the front and a valve wheel
  swap('pump', (lv) => [rect(.04, .04, .92, .92, C.pave),
    cyl(.26, .3, .17, lv ? 22 : 16, '#b7c4cc', { top: 3, topc: '#9aa8b0' }),
    box(.42, .38, .46, .4, 12, '#b8735a', { roof: { t: 'gable', h: 6, c: '#6e7a84' }, door: 1, win: { r: 1, n: 2, m: 1 } }),
    box(.1, .84, .8, .05, 2.2, '#4f86b8', flatRoof('#6a9cc9')), box(.84, .3, .05, .58, 2.2, '#4f86b8', flatRoof('#6a9cc9')),
    box(.22, .46, .05, .05, 8, '#4f86b8', Object.assign(flatRoof('#6a9cc9'), { nocap: 1 })), box(.22, .46, .2, .05, 2, '#4f86b8', Object.assign(flatRoof('#6a9cc9'), { z: 6 })),
    cyl(.3, .86, .06, 1.2, '#d9584a', { z: 2.2 }), lv ? cyl(.14, .64, .1, 10, '#b7c4cc', { top: 2, topc: '#9aa8b0' }) : tree(.14, .66, .2)]);

  // radio house: studio with an on-air board, a red and white lattice mast and dishes
  swap('radiostation', (lv) => [rect(.04, .04, .92, .92, C.pave), P('xmast', { u: .26, v: .26, h: lv ? 44 : 36 }),
    box(.36, .38, .56, .52, 16, '#efe9df', Object.assign(flatRoof('#dcd5c8'), { win: { r: 2, n: 3, m: 2 }, door: 1, stripe: '#d9584a' })),
    P('xboard', { u0: .46, u1: .84, v: .9, z: 12, h: 2.6, c: '#d9584a' }), P('xdish', { u: .74, v: .6, z: 16, r: .12 }), tree(.14, .84, .2)]);

  // recycling centre: a saw-roof hall, four coloured bins, bales and a sign
  swap('recycling', (lv) => [rect(.04, .04, .92, .92, '#c9c4b8'),
    box(.08, .08, .58, .5, lv ? 16 : 13, '#7fa07a', { roof: { t: 'saw', c: '#e1e4e6' }, door: 1, win: { r: 1, n: 2, m: 2 } }),
    P('xboard', { fu: 1, u: .66, v0: .14, v1: .5, z: 8, h: 3, c: '#3f7d55' }),
    box(.1, .7, .13, .13, 6, '#4f86b8', flatRoof('#6a9cc9')), box(.27, .7, .13, .13, 6, '#e8b84a', flatRoof('#f0cc72')), box(.44, .7, .13, .13, 6, '#5d9a62', flatRoof('#77b07b')), box(.61, .7, .13, .13, 6, '#9aa0a5', flatRoof('#b0b5ba')),
    box(.76, .18, .16, .16, 5, '#b9a27a', flatRoof('#cbb68e')), box(.76, .38, .16, .16, 5, '#7e9bb3', flatRoof('#94aec2')), box(.76, .18, .16, .16, 4, '#c9b8d6', Object.assign(flatRoof('#d8c9e2'), { z: 5 }))]);

  // sawmill: an open timber shed, a chimney, log piles with cut ends, a plank stack and pines
  swap('sawmill', (lv) => [rect(.04, .04, .92, .92, '#cbb99a'), tree(.84, .12, .26, 'pine'), tree(.92, .3, .2, 'pine'),
    box(.08, .08, .52, .44, 13, '#a8744a', { roof: { t: 'gable', h: 7, c: '#5d6b5a' }, door: 1, win: { r: 1, n: 2, m: 1 } }),
    box(.5, .12, .06, .06, 24, '#8a5a3a'), P('xlogs', { u: .08, v: .62, len: .44, rows: lv ? [4, 3] : [3, 2] }),
    box(.64, .58, .28, .16, 3, '#e0c08a', flatRoof('#ead2a4')), box(.66, .6, .24, .12, 2, '#d8b67c', Object.assign(flatRoof('#e6cd9c'), { z: 3 })), tree(.86, .88, .2, 'pine')]);

  // sports centre: the track, a covered stand with fans, goals, floodlights and runners
  swap('sports', (lv, old) => {
    const o = old(lv).filter((p) => !(p.k === 'box' && p.v === 0.1));
    return [...o.slice(0, 4), box(.12, .1, 1.76, .3, 4, '#cfcac0', flatRoof('#bdb8ac')), ...Array.from({ length: 8 }, (_, i) => P('figure', { u: .3 + i * .2, v: .26, z: 4, c: ['#5f97c9', '#e8b84a', '#d9584a', '#3f6d93'][i % 4] })),
      box(.12, .1, 1.76, .06, 2, '#a8adb0', Object.assign(flatRoof('#c9ced2'), { z: 14 })), box(.12, .1, .04, .3, 14, '#a8adb0'), box(1.84, .1, .04, .3, 14, '#a8adb0'),
      box(.6, 1.12, .03, .1, 4, '#f3f1ea', { nocap: 1 }), box(1.37, 1.12, .03, .1, 4, '#f3f1ea', { nocap: 1 }),
      P('figure', { u: .5, v: 1.7, z: 0, c: '#d9584a' }), P('figure', { u: 1.6, v: .62, z: 0, c: '#3f6d93' }), ...o.slice(4).filter((p) => p.k === 'flood')];
  });

  // supermarket: a glass shop front, a red sign band, a car park with cars and trolleys
  swap('supermarket', (lv) => [rect(.02, .02, .96, .96, '#bdbab2'), P('lines', { u0: .06, u1: .94, v0: .72, v1: .76, n: 6, c: '#efece4' }),
    box(.08, .08, .84, .56, 8, '#9fc1d1', flatRoof('#dedad0')), P('xglass', { u0: .08, v0: .08, u1: .92, v1: .64, z0: 0, z1: 8, n: 7 }),
    box(.08, .08, .84, .56, lv ? 8 : 5, '#f1ede4', Object.assign(flatRoof('#dedad0'), { z: 8, stripe: '#d9584a' })),
    P('xboard', { u0: .24, u1: .76, v: .64, z: 9, h: 2.6, c: '#d9584a' }), box(.8, .2, .1, .1, 3, '#c9ced2', Object.assign(flatRoof('#b0b5ba'), { z: lv ? 16 : 13 })),
    P('car', { u: .26, v: .86, c: '#d9584a', dir: 1 }), P('car', { u: .66, v: .86, c: '#7ea6c9', dir: 1 }),
    box(.46, .8, .08, .05, 2, '#9aa0a5', flatRoof('#c9ced2')), box(.46, .86, .08, .05, 2, '#9aa0a5', flatRoof('#c9ced2'))]);

  // corner grocer: a striped awning, crates of fruit outside, a sign, a flat above as it grows
  swap('grocery', (lv) => {
    const H = 11 + lv * 8;
    return [rect(.04, .04, .92, .92, C.pave),
      box(.16, .14, .66, .56, H, '#e9dcc6', { roof: lv ? { t: 'flat', c: '#d6c9b1' } : { t: 'gable', h: 6, c: '#b8604e' }, win: { r: 1 + lv, n: 2, m: 2 }, door: 1, awn: '#5d9a62' }),
      P('xboard', { u0: .26, u1: .72, v: .7, z: H - 2.6, h: 2.2, c: '#5d9a62' }),
      P('crate', { u: .24, v: .8, c: '#e0a43a' }), P('crate', { u: .36, v: .8, c: '#d9584a' }), P('crate', { u: .62, v: .8, c: '#7db37a' }), P('crate', { u: .74, v: .8, c: '#e8b84a' }),
      tree(.88, .2, .18), P('benchp', { u: .88, v: .62 })];
  });

  // police station: blue band, a sign, a light bar on the roof, a patrol car and a flag
  swap('police', (lv) => {
    const H = 15 + lv * 7;
    return [rect(.04, .04, .92, .92, C.pave), P('flag', { u: .86, v: .16, h: 24, c: '#2f5d8a' }),
      box(.12, .12, .62, .56, H, '#eef0f2', Object.assign(flatRoof('#d5dbe0'), { stripe: '#2f5d8a', win: { r: 2 + lv, n: 3, m: 2 }, door: 1 })),
      P('xboard', { u0: .28, u1: .58, v: .68, z: 10.5, h: 2.4, c: '#2f5d8a' }), P('xbars', { u: .44, v: .4, z: H + .5 }),
      P('car', { u: .78, v: .84, c: '#f3f1ea', dir: 0 }), P('xbars', { u: .78, v: .84, z: 5.4 })];
  });

  // health clinic: a bright entrance canopy, a glowing green cross, a bench and a tree
  swap('clinic', () => [rect(.04, .04, .92, .92, C.pave), tree(.86, .14, .22),
    box(.12, .12, .66, .52, 13, '#f6f4ee', Object.assign(flatRoof('#e2ded4'), { stripe: '#4f9a6a', win: { r: 1, n: 3, m: 2 }, door: 1 })),
    box(.36, .64, .02, .02, 8, '#a8adb0', { nocap: 1 }), box(.6, .64, .02, .02, 8, '#a8adb0', { nocap: 1 }), box(.34, .76, .02, .02, 8, '#a8adb0', { nocap: 1 }), box(.62, .76, .02, .02, 8, '#a8adb0', { nocap: 1 }),
    box(.32, .6, .32, .2, 1.4, '#4f9a6a', Object.assign(flatRoof('#5fae6a'), { z: 8 })),
    P('xplus', { u: .7, v: .66, z: 10, s: 2.4 }), P('benchp', { u: .82, v: .82 }), P('blooms', { u0: .08, u1: .28, v0: .72, v1: .92 })]);

  // village well: stone ring with water, a little roof on two posts, a hanging bucket and a trough
  swap('well', (lv) => [rect(.04, .04, .92, .92, C.lawn), P('path', { pts: [[.44, .62], [.56, .62], [.56, .98], [.44, .98]] }),
    tree(.18, .18, .34), P('blooms', { u0: .7, u1: .94, v0: .06, v1: .3 }),
    box(.3, .46, .04, .04, 17, C.wood, { nocap: 1 }), cyl(.5, .5, .19, 7, '#b9b2a4', { topc: '#4f86b8' }),
    box(.5, .495, .008, .008, 6, '#d9c9a0', { z: 10, nocap: 1 }), cyl(.505, .5, .045, 2.4, '#7a5232', { z: 8 }),
    box(.66, .46, .04, .04, 17, C.wood, { nocap: 1 }), box(.3, .46, .4, .04, 1.4, '#7a5232', { z: 16 }),
    box(.26, .36, .48, .24, .6, C.wood, { z: 17, roof: { t: 'gable', h: 6, c: '#9a6a42' } }),
    lv ? box(.68, .74, .24, .1, 2.6, '#a39d90', flatRoof('#86c0cf')) : tree(.8, .8, .2)]);

  // bank: steps, a column portico with a pediment, a gold sign and an ATM
  swap('bank', (lv) => {
    const H = 16 + lv * 6;
    return [rect(.04, .04, .92, .92, C.pave),
      box(.12, .1, .7, .5, H, '#e8e2d6', Object.assign(flatRoof('#d8d1c3'), { win: { r: 1 + lv, n: 3, m: 2 } })),
      box(.1, .62, .76, .1, 1.4, '#d6d0c4', flatRoof('#e2ddd2')), P('cols', { u0: .16, u1: .8, v: .66, n: 5, h: 12 }),
      box(.12, .6, .72, .1, 2.6, '#efe9df', { z: 12, roof: { t: 'gable', h: 5, c: '#e6dfd1' } }),
      P('xboard', { u0: .28, u1: .66, v: .7, z: 12.4, h: 1.8, c: '#c99a2e', tc: '#fff6d8' }),
      box(.86, .3, .06, .14, 7, '#5d6b7a', flatRoof('#4a5563')), tree(.9, .86, .18)];
  });

  // cannery: a saw-roof hall, two giant striped cans, a chimney, crates and a lorry
  swap('cannery', (lv) => [rect(.04, .04, .92, .92, '#c9c4b8'),
    box(.1, .08, .5, .5, 14, '#c7ccd1', { roof: { t: 'saw', c: '#e1e4e6' }, win: { r: 1, n: 3, m: 2 }, door: 1 }), box(.14, .12, .06, .06, 26, '#a8adb0'),
    cyl(.76, .24, .14, lv ? 22 : 18, '#d9584a', { bands: '#f3f1ea', topc: '#c9ced2' }), cyl(.78, .54, .12, 14, '#5f97c9', { bands: '#f3f1ea', topc: '#c9ced2' }),
    P('crate', { u: .2, v: .78, c: '#d9584a' }), P('crate', { u: .32, v: .78, c: '#5f97c9' }), P('car', { u: .62, v: .84, c: '#e8b84a', dir: 1 })]);

  // ferry quay: the deck and hut, plus a real little ferry moored alongside
  swap('ferry', (lv, old) => [...old(lv).filter((p) => p.k !== 'boat'), P('xferry', { u: .14, v: .7 }), P('lamp', { u: .9, v: .1, h: 22 })]);

  // ice rink: boards round the ice, skaters gliding, a string of lights and a rental hut
  swap('icerink', () => [rect(.04, .04, .92, .92, C.pave),
    box(.78, .06, .18, .22, 9, '#b8735a', { roof: { t: 'gable', h: 5, c: '#f3f1ea' }, door: 1 }),
    box(.08, .3, .84, .62, 1.6, '#3f6d93', flatRoof('#f3f1ea')), rect(.11, .33, .78, .56, '#cfe6f2', { z: 1.7 }), ell(.5, .61, .14, .1, '#e3f1f8', { z: 1.8 }),
    P('xskaters', { u: .5, v: .61, r: .3, n: 4, z: 1.7 }), P('lights', { u0: .1, u1: .9, v: .3, z: 9 }),
    tree(.12, .12, .24, 'pine')]);

  // golf course: fairway, two greens with flags, bunkers, a pond, a clubhouse and a cart
  swap('golf', () => [rect(.04, .04, 2.92, 2.92, '#94c172'),
    flat([[.4, 2.6], [.9, 1.6], [1.6, 1.0], [2.5, .4], [2.75, .7], [1.9, 1.3], [1.2, 1.9], [.75, 2.75]], '#aed58a'),
    ell(2.55, .7, .2, .12, '#e6d6a8'), ell(1.1, 2.4, .16, .1, '#e6d6a8'), ell(1.95, 2.0, .42, .3, '#86c0cf'),
    P('xgreen', { u: 2.35, v: .55, r: .32 }), P('xgreen', { u: .75, v: 2.3, r: .28, c: '#e8b84a' }),
    box(.18, .18, .7, .46, 12, '#f1e6d2', { roof: { t: 'gable', h: 7, c: '#5d7b5f' }, win: { r: 1, n: 3, m: 2 }, door: 1 }),
    tree(1.2, .25, .34), tree(1.5, .3, .3, 'pine'), tree(2.7, 1.6, .34), tree(2.5, 2.6, .36), tree(.3, 1.3, .32, 'pine'), tree(1.45, 2.75, .3),
    P('car', { u: 1.0, v: .82, c: '#f3f1ea', dir: 0 }), P('figure', { u: 2.1, v: .75, c: '#d9584a' }), P('figure', { u: .95, v: 2.1, c: '#3f6d93' })]);

})();
