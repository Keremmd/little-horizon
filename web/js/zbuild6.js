/* round-6 new buildings: 37 picks from the "Yeni yapılar" canvas (definitions, effects and art) */
(function () {
  const LH = window.LH, A = LH.ART, D = LH.DEF_LIST;
  const N = (en, tr) => ({ en, tr });
  function B(id, cat, o) { o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const C = { stone: '#d6d0c4', steel: '#a8adb0', glass: '#a9c3d1', water: '#86c0cf', cream: '#efe5d3', white: '#f3f1ea', lawn: '#a6cc86', pave: '#d9d3c6', wood: '#8a6038', gravel: '#cfc8b8' };
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const rect = (u, v, w, d, c, o) => flat([[u, v], [u + w, v], [u + w, v + d], [u, v + d]], c, o);
  const ell = (u, v, ru, rv, c, o) => flat(Array.from({ length: 16 }, (_, i) => [u + Math.cos((i / 16) * Math.PI * 2) * ru, v + Math.sin((i / 16) * Math.PI * 2) * rv]), c, o);
  const tree = (u, v, s, kind, o) => Object.assign({ k: 'tree', u, v, s, kind: kind || 'oak' }, o || {});
  const P = (k, o) => Object.assign({ k }, o);
  const fr = (c) => ({ roof: { t: 'flat', c } });
  const person = (u, v) => P('queue', { u, v, du: 0, dv: 0, n: 1 });
  const lamp = (u, v) => P('lamp', { u, v, h: 22 });
  const fenceB = (u0, v0, u1, v1, o) => P('xfence', Object.assign({ u0, v0, u1, v1, part: 'back' }, o || {}));
  const fenceF = (u0, v0, u1, v1, o) => P('xfence', Object.assign({ u0, v0, u1, v1, part: 'front' }, o || {}));
  const WATER = { tab: 'water' };

  // ---------- goods: eggs from the hen house are sold as they come ----------
  if (LH.GOODS) LH.GOODS.egg = { name: N('Eggs', 'Yumurta'), c: '#f3e6c8', sell: 7 };
  // neighbours that help: a building earns more with these close by (game.js nearMult)
  const near = (id, rule) => { const d = LH.DEFS[id]; if (d) (d.near = d.near || []).push(rule); };
  near('farm', { ids: ['farmhouse'], r: 3, m: 1.1 });
  near('bakery', { ids: ['chickens'], r: 4, m: 1.1 });
  near('cafe', { ids: ['chickens'], r: 4, m: 1.1 });

  // ================= HOMES =================
  B('stonehouse', 'homes', { cost: 110, name: N('Stone Cottage', 'Taş Köy Evi'),
    desc: N('Thick stone walls and a tiled roof. Neighbours like it.', 'Kalın taş duvarlı, kiremit çatılı köy evi. Komşularını da mutlu eder.'),
    lv: [{ pop: 5, pw: 1, wa: 1, hap: { r: 1, v: 2 } }, { pop: 9, pw: 1, wa: 1, up: 200, hap: { r: 1, v: 2 } }] });
  A.stonehouse = (lv) => [rect(.08, .66, .84, .3, '#b9d39a'), P('path', { pts: [[.42, .62], [.54, .62], [.54, .96], [.42, .96]], c: '#d9cdb2' }),
    box(.12, .18, .5, .44, 12, '#cfc2aa', { roof: { t: 'gable', h: 10, c: '#a7604b' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    box(.18, .25, .08, .08, 27, '#a99c86', fr('#8f8472')),
    ...(lv ? [box(.64, .24, .24, .34, 9, '#c7b99e', { roof: { t: 'gablev', h: 6, c: '#a7604b' }, win: { r: 1, n: 1, m: 1 } })] : []),
    box(.08, .94, .84, .04, 3, '#b8ad98', fr('#c9bea8')), box(.88, .66, .04, .3, 3, '#b8ad98', fr('#c9bea8')),
    tree(.14, .78, .38, 'bush'), P('blooms', { u0: .58, u1: .86, v0: .7, v1: .9 }), tree(.86, .12, .44)];
  B('farmhouse', 'homes', { cost: 130, name: N('Farmhouse', 'Çiftlik Evi'),
    desc: N('A timber home with a red barn and hens. Farms close by earn +10%.', 'Kırmızı ambarlı, tavuklu ahşap ev. Yakındaki çiftlikler +%10 kazanır.'),
    lv: [{ pop: 6, pw: 1, wa: 1 }, { pop: 10, pw: 1, wa: 1, up: 240 }] });
  A.farmhouse = (lv) => [rect(.05, .55, .9, .42, '#c9d79a'), fenceB(.05, .55, .95, .97, { wood: 1, h: 5 }),
    box(.12, .1, .45, .38, 13, '#e8dcc2', { roof: { t: 'gablev', h: 10, c: '#7d6b58' }, win: { r: 1, n: 1, m: 2 }, door: 1 }),
    ...(lv ? [box(.12, .1, .2, .38, 8, '#e8dcc2', { z: 13, roof: { t: 'gablev', h: 6, c: '#7d6b58' }, win: { r: 1, n: 1, m: 1 } })] : []),
    box(.62, .12, .3, .3, 11, '#b95a48', { roof: { t: 'gable', h: 7, c: '#6f6a5a' }, rollers: 1 }),
    ...(lv ? [cyl(.85, .62, .09, 22, '#dcd7cb', { top: 6, topc: '#a8adb0' })] : [cyl(.82, .7, .08, 5, '#e3c46a', { top: 2, topc: '#d9b85a' })]),
    P('xhens', { u: .42, v: .76, r: .22, n: 4 + lv }), fenceF(.05, .55, .95, .97, { wood: 1, h: 5 })];
  B('balconyblock', 'homes', { stage: 2, cost: 850, name: N('Balcony Flats', 'Balkonlu Apartman'),
    desc: N('Laundry on every balcony and a corner shop downstairs.', 'Her balkonda çamaşır, altında köşe bakkalı. Tam mahalle apartmanı.'),
    lv: [{ pop: 38, pw: 3, wa: 3 }, { pop: 56, pw: 4, wa: 4, up: 1400 }] });
  A.balconyblock = (lv) => { const h = lv ? 58 : 46; return [box(.14, .14, .72, .72, h, '#ead1b2', { roof: { t: 'flat', c: '#cbbfae' }, win: { r: lv ? 5 : 4, n: 3, m: 3 }, door: 1, balc: 1, awn: '#5f97c9' }),
    P('xlaundry', { u0: .22, u1: .78, v: .9, z: h * 0.5, n: 5 }), ...(lv ? [P('xlaundry', { u0: .22, u1: .78, v: .9, z: h * 0.78, n: 4, seed: 2 })] : []),
    cyl(.32, .3, .08, 8, '#d9d3c6', { z: h, top: 2 }), P('xdish', { u: .7, v: .65, z: h + 2, r: 4 }), P('crate', { u: .28, v: .94, c: '#e2b85c' }), P('crate', { u: .4, v: .94, c: '#9dc274' })]; };
  B('poolcourt', 'homes', { stage: 3, size: 2, cost: 3200, name: N('Pool Residence', 'Havuzlu Site'),
    desc: N('Two blocks around a blue pool. +4 happiness around it.', 'Mavi bir havuzun çevresinde iki blok. Çevresine +4 mutluluk.'),
    lv: [{ pop: 120, pw: 7, wa: 9, hap: { r: 2, v: 4 } }, { pop: 170, pw: 9, wa: 11, up: 3600, hap: { r: 2, v: 5 } }] });
  A.poolcourt = (lv) => { const h = lv ? 52 : 40; return [rect(.05, .05, 1.9, 1.9, C.pave), rect(.85, .85, 1.05, 1.05, '#d8ead0'),
    box(.1, .1, 1.8, .6, h, '#f1ece2', { roof: { t: 'flat', c: '#9cc28a' }, win: { r: lv ? 5 : 4, n: 6, m: 2 }, balc: 1, door: 1 }),
    box(.1, .7, .6, 1.2, h - 8, '#e9e2d4', { roof: { t: 'flat', c: '#9cc28a' }, win: { r: lv ? 4 : 3, n: 2, m: 4 }, balc: 1 }),
    rect(1.0, 1.0, .75, .55, '#6fc3d9', { z: .5 }), tree(1.88, .85, .55, 'palm'), P('lounger', { u: 1.1, v: 1.75, c: '#f3f1ea' }), P('lounger', { u: 1.35, v: 1.75, c: '#f3f1ea' }),
    P('umb', { u: 1.62, v: 1.8, c: '#e58f7a' }), tree(.85, 1.88, .55, 'palm'), tree(1.88, 1.88, .5, 'palm'), lamp(.8, 1.0)]; };
  B('lofts', 'homes', { stage: 3, cost: 2100, name: N('Factory Lofts', 'Fabrika Loftları'),
    desc: N('An old brick factory turned into lofts. Industry nearby does not bother it.', 'Eski tuğla fabrikadan dönüştürülmüş loftlar. Yakındaki sanayiden rahatsız olmaz.'),
    lv: [{ pop: 44, pw: 3, wa: 3 }, { pop: 64, pw: 4, wa: 4, up: 2600 }] });
  A.lofts = (lv) => [box(.1, .15, .78, .7, 32, '#b56b55', { roof: { t: 'saw', h: 6, c: '#6d7d6a', n: 3 }, win: { r: 3, n: 3, m: 3 }, door: 1, awn: '#3f4a44' }),
    ...(lv ? [box(.18, .22, .4, .4, 12, C.glass, { z: 32, roof: { t: 'flat', c: '#dbe5ea' }, win: { r: 1, n: 2, m: 2, tight: 1 } }), tree(.7, .7, .3, 'bush', { z: 32 })] : []),
    cyl(.8, .25, .07, 64, '#a85a48', { bands: '#efe5d3' }), tree(.92, .9, .4, 'bush'), lamp(.06, .95)];
  B('houseboat', 'homes', Object.assign({ stage: 1, cost: 420, onWater: true, noRoad: true, name: N('Houseboat', 'Yüzen Ev'),
    desc: N('A painted cabin on a wooden hull. Must be on water, no road needed.', 'Ahşap gövde üstünde renkli bir kabin. Suya kurulur, yol gerekmez.'),
    lv: [{ pop: 6, pw: 1, hap: { r: 2, v: 3 } }, { pop: 9, pw: 1, up: 500, hap: { r: 2, v: 3 } }] }, WATER));
  A.houseboat = (lv) => [P('ripple', { u: .5, v: .9 }), box(.1, .22, .8, .56, 4, '#7a5a3e', { roof: { t: 'flat', c: '#b08a62' } }),
    box(.2, .3, .5, .4, 10, lv ? '#6fa8c9' : '#e58f7a', { z: 4, roof: { t: 'flat', c: '#f3f1ea' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    ...(lv ? [rect(.25, .35, .4, .3, '#8fc070', { z: 14.5 }), tree(.35, .45, .3, 'bush', { z: 14 })] : []),
    tree(.78, .7, .22, 'bush', { z: 4 }), lamp(.82, .3)];
  B('terraces', 'homes', { stage: 3, size: 2, cost: 2600, name: N('Hillside Terraces', 'Yamaç Teras Evleri'),
    desc: N('White houses stepping up, each roof the next one\'s terrace. +3 happiness.', 'Basamak basamak beyaz evler; her çatı üsttekinin terası. +3 mutluluk.'),
    lv: [{ pop: 70, pw: 5, wa: 5, hap: { r: 2, v: 3 } }, { pop: 100, pw: 6, wa: 6, up: 3000, hap: { r: 2, v: 3 } }] });
  A.terraces = (lv) => { const p = [rect(.05, .05, 1.9, 1.9, '#e6dfcf')], rows = lv ? 4 : 3, dv = 1.8 / rows, awn = ['#5f97c9', '#c96a5b', '#6fae8a'];
    for (let r = 0; r < rows; r++) { const v0 = .1 + r * dv, z = (rows - 1 - r) * 12;
      p.push(box(.1, v0, 1.8, dv - .02, 12 + z, '#ddd3c0', fr('#e6dccb')));
      for (let i = 0; i < 3; i++) p.push(box(.15 + i * .6, v0, .5, dv * .55, 11, '#f7f4ee', { z: 12 + z, roof: { t: 'flat', c: '#efe9dc' }, win: { r: 1, n: 1, m: 1 }, door: 1, awn: awn[(i + r) % 3] }));
      p.push(P('blooms', { u0: .2, u1: .6, v0: v0 + dv * .62, v1: v0 + dv * .92, z: 12 + z }), tree(1.0, v0 + dv * .8, .22, 'cherry', { z: 12 + z }), tree(1.6, v0 + dv * .8, .22, 'bush', { z: 12 + z })); }
    return p; };

  // ================= SHOPS =================
  B('teagarden', 'shops', { cost: 160, name: N('Tea Garden', 'Çay Bahçesi'),
    desc: N('Tables under the trees and a steaming samovar.', 'Ağaç altında masalar, tüten koca semaver. Mahallenin buluşma yeri.'),
    lv: [{ jobs: 2, inc: 35, pw: 1, wa: 1, hap: { r: 3, v: 4 } }, { jobs: 3, inc: 60, pw: 1, wa: 1, up: 280, hap: { r: 3, v: 5 } }] });
  A.teagarden = (lv) => [rect(.04, .04, .92, .92, '#d9cdb2'), box(.08, .1, .38, .3, 11, '#e8dcc2', { roof: { t: 'gable', h: 6, c: '#b9775d' }, door: 1, awn: '#5d7b5f' }),
    cyl(.6, .2, .06, 9, '#c9a24a', { top: 3, topc: '#9c7a30', steam: 1 }), tree(.82, .3, .62), ...(lv ? [tree(.2, .82, .55)] : []),
    P('lights', { u0: .1, u1: .95, v: .58, z: 16 }), P('umb', { u: .42, v: .72, c: '#d9584a' }), P('umb', { u: .76, v: .82, c: '#f1efe6' }), person(.3, .78), person(.6, .66)];
  B('florist', 'shops', { cost: 150, name: N('Florist', 'Çiçekçi'),
    desc: N('Buckets of flowers by the door. Earns double in spring; bees love it.', 'Kapı önünde kova kova çiçek. Baharda iki kat kazanır, arılar da sever.'),
    season: [2, 1, 0.9, 0.6], lv: [{ jobs: 2, inc: 30, pw: 1, wa: 1, hap: { r: 2, v: 3 } }, { jobs: 3, inc: 50, pw: 1, wa: 1, up: 260, hap: { r: 2, v: 4 } }] });
  A.florist = (lv) => [box(.2, .18, .6, .5, lv ? 22 : 13, '#f4efe6', { roof: { t: 'gable', h: 7, c: '#8fae7a' }, win: { r: lv ? 2 : 1, n: 2, m: 1 }, door: 1, awn: '#e58fa8' }),
    P('blooms', { u0: .2, u1: .85, v0: .74, v1: .96 }), tree(.1, .3, .3, 'bush'), tree(.9, .3, .32, 'cherry')];
  B('barber', 'shops', { cost: 140, name: N('Barber', 'Berber'),
    desc: N('A spinning striped pole and the street\'s best gossip.', 'Dönen çizgili direk ve sokağın en taze sohbeti.'),
    lv: [{ jobs: 2, inc: 28, pw: 1, wa: 1, hap: { r: 2, v: 2 } }, { jobs: 3, inc: 46, pw: 1, wa: 1, up: 240, hap: { r: 2, v: 3 } }] });
  A.barber = (lv) => [box(.25, .2, .5, .5, lv ? 24 : 15, '#e7d6c0', { roof: { t: 'flat', c: '#cbbfae' }, win: { r: lv ? 2 : 1, n: 1, m: 1 }, door: 1, awn: '#5f97c9', sign: '#2f4a6a' }),
    cyl(.8, .82, .035, 12, '#f3f1ea', { bands: '#d9364a', top: 2, topc: '#5f97c9' }), person(.55, .9), P('benchp', { u: .2, v: .88 })];
  B('bookshop', 'shops', { stage: 1, cost: 380, near: [{ ids: ['school', 'library', 'university', 'kindergarten'], r: 4, m: 1.3 }], name: N('Bookshop', 'Kitapçı'),
    desc: N('A green corner shop with tables of books. +30% near a school or library.', 'Önünde kitap tezgâhları olan yeşil köşe dükkânı. Okul veya kütüphane yakınında +%30.'),
    lv: [{ jobs: 3, inc: 45, pw: 1, wa: 1, hap: { r: 2, v: 3 } }, { jobs: 4, inc: 75, pw: 2, wa: 1, up: 420, hap: { r: 2, v: 4 } }] });
  A.bookshop = (lv) => [box(.18, .16, .64, .56, lv ? 30 : 22, '#3f6b55', { roof: { t: 'gable', h: 8, c: '#6f4e3a' }, win: { r: 2, n: 2, m: 2 }, door: 1, awn: '#e8c873', sign: '#e8c873' }),
    box(.25, .8, .22, .1, 4, C.wood, fr('#d9584a')), box(.55, .8, .22, .1, 4, C.wood, fr('#5f97c9')), person(.85, .88)];
  B('fishboat', 'shops', Object.assign({ stage: 1, cost: 520, onWater: true, noRoad: true, tour: 3, name: N('Fish Sandwich Boat', 'Balık Ekmek Teknesi'),
    desc: N('A moored boat grilling fish. Must be on water.', 'Kıyıya bağlı, mangalı tüten tekne. Suya kurulur, turist çeker.'),
    lv: [{ jobs: 3, inc: 70, pw: 1, wa: 1, hap: { r: 2, v: 3 } }, { jobs: 4, inc: 110, pw: 1, wa: 1, up: 600, hap: { r: 2, v: 4 } }] }, WATER));
  A.fishboat = (lv) => [P('ripple', { u: .5, v: .9 }), box(.12, .25, .76, .5, 5, '#2f6fa0', { roof: { t: 'flat', c: '#c9a87a' }, stripe: '#f3f1ea' }),
    box(.2, .3, .35, .35, 9, '#f3f1ea', { z: 5, roof: { t: 'flat', c: '#d9584a' }, awn: '#d9584a' }), cyl(.65, .38, .03, 10, '#4a4f52', { z: 5, smoke: 1 }),
    P('lights', { u0: .15, u1: .85, v: .7, z: 18 }), ...(lv ? [P('umb', { u: .78, v: .6, z: 5, c: '#f3f1ea' })] : [])];
  B('bowling', 'shops', { stage: 2, cost: 1100, name: N('Bowling Alley', 'Bowling Salonu'),
    desc: N('Neon stripes and a giant pin on the roof.', 'Neon şeritler ve çatıda dev bir labut. Gençlerin gözdesi.'),
    lv: [{ jobs: 6, inc: 130, pw: 3, wa: 1, hap: { r: 3, v: 4 } }, { jobs: 8, inc: 200, pw: 4, wa: 1, up: 1500, hap: { r: 3, v: 5 } }] });
  A.bowling = (lv) => [rect(.05, .72, .9, .26, '#bdbab2'), box(.08, .1, .84, .6, 18, '#5d4a7a', { roof: { t: 'flat', c: '#8a7aa6' }, stripe: '#e58fa8', door: 1, sign: '#e8c873' }),
    P('xpin', { u: .45, v: .4, z: 18, s: lv ? 1.5 : 1.2 }), P('car', { u: .3, v: .88, dir: 0, c: '#5f97c9' })];
  B('openaircinema', 'shops', { stage: 2, size: 2, cost: 1600, tour: 6, season: [0.8, 1.6, 0.9, 0.3], name: N('Open-Air Cinema', 'Açık Hava Sineması'),
    desc: N('A big screen on the lawn; films play at night. Busiest in summer.', 'Çimende kocaman perde, gece film oynar. En çok yazın kazanır.'),
    lv: [{ jobs: 6, inc: 170, pw: 3, wa: 1, hap: { r: 3, v: 5 } }, { jobs: 8, inc: 260, pw: 4, wa: 1, up: 2000, hap: { r: 3, v: 6 } }] });
  A.openaircinema = (lv) => [rect(.05, .05, 1.9, 1.9, '#9cc27e'), P('xscreen', { u: .3, v: .25, w: 1.4, h: 34, z: 4 }), box(.35, .18, .05, .05, 4, '#4a4f52'), box(1.6, .18, .05, .05, 4, '#4a4f52'),
    ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((i) => P('lounger', { u: .45 + i * .32, v: .75 + r * .3, c: ['#d9584a', '#e8c873', '#5f97c9', '#f3f1ea'][(i + r) % 4] }))),
    ...(lv ? [P('car', { u: 1.75, v: 1.0, dir: 1, c: '#e8c873' }), P('car', { u: 1.75, v: 1.35, dir: 1, c: '#d9584a' })] : []),
    box(.1, 1.6, .35, .3, 9, '#d9584a', { roof: { t: 'flat', c: '#f3f1ea' }, awn: '#f3f1ea' }), P('lights', { u0: .1, u1: 1.9, v: 1.92, z: 16 }), tree(1.88, .2, .6, 'pine'), tree(.12, .2, .6, 'pine')];

  // ================= INDUSTRY =================
  B('brickworks', 'industry', { stage: 1, cost: 520, name: N('Brickworks', 'Tuğla Fabrikası'),
    desc: N('A round kiln, a tall chimney and stacks of brick. A little smoky.', 'Yuvarlak fırın, uzun baca, kat kat tuğla. Biraz duman çıkarır.'),
    lv: [{ jobs: 6, inc: 70, pw: 2, wa: 1, pol: { r: 2, v: 4 } }, { jobs: 8, inc: 110, pw: 2, wa: 1, up: 700, pol: { r: 2, v: 4 } }] });
  A.brickworks = (lv) => [rect(.04, .04, .92, .92, '#cdbfa6'), cyl(.35, .35, .24, 14, '#b56b55', { top: 6, topc: '#8a4b3a', glow: 1 }), cyl(.72, .2, .06, lv ? 58 : 46, '#a85a48', { smoke: 1, bands: '#efe5d3' }),
    box(.55, .55, .38, .3, 9, '#9a8a72', { roof: { t: 'gable', h: 5, c: '#6f6a5a' } }), ...[0, 1, 2].map((i) => box(.12 + i * .14, .75, .1, .15, 4 + (i % 2) * 2, '#c0644c', fr('#cf7258')))];
  B('oilpress', 'industry', { stage: 1, cost: 480, near: [{ ids: ['olivegrove'], r: 3, m: 1.4 }], name: N('Olive Oil Mill', 'Zeytinyağı Değirmeni'),
    desc: N('A stone mill with clay jars. +40% next to an olive grove.', 'Taş çarklı değirmen ve toprak küpler. Zeytinlik yanında +%40 kazanır.'),
    lv: [{ jobs: 4, inc: 65, pw: 1, wa: 1 }, { jobs: 5, inc: 100, pw: 1, wa: 1, up: 600 }] });
  A.oilpress = (lv) => [rect(.04, .55, .92, .41, '#d9cdb2'), box(.15, .12, .55, .42, 14, '#d8ccb4', { roof: { t: 'gable', h: 8, c: '#a7604b' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    cyl(.55, .75, .16, 4, '#bcb3a2', { top: 1, topc: '#a79e8e' }), box(.52, .72, .06, .06, 8, C.wood, { z: 4 }), cyl(.2, .78, .06, 7, '#c27b55', { top: 1 }), cyl(.3, .86, .06, 7, '#c27b55', { top: 1 }),
    tree(.85, .2, .4, 'willow'), tree(.88, .5, .36, 'willow'), ...(lv ? [cyl(.82, .82, .1, 12, '#c9cfd2', { top: 3, topc: '#b4babd' })] : [])];
  B('glassworks', 'industry', { stage: 2, cost: 1300, tour: 4, name: N('Glassworks', 'Cam Atölyesi'),
    desc: N('A glowing furnace and coloured bottles. Visitors come to watch.', 'Turuncu parlayan fırın, renkli şişeler. Ustaları izlemeye turist gelir.'),
    lv: [{ jobs: 8, inc: 150, pw: 4, wa: 2, hap: { r: 2, v: 2 } }, { jobs: 10, inc: 230, pw: 5, wa: 2, up: 1700, hap: { r: 2, v: 3 } }] });
  A.glassworks = (lv) => [box(.12, .14, .62, .55, 16, '#b8765f', { roof: { t: 'gable', h: 7, c: '#6f6a5a' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    cyl(.85, .3, .05, lv ? 50 : 40, '#8a4b3a', { smoke: 1 }), cyl(.82, .72, .12, 10, '#d9a06a', { top: 4, topc: '#b56b55', glow: 1 }),
    ...['#5fb3c9', '#7dc27a', '#e8c873', '#d9584a', '#9b7fc9'].map((c, i) => cyl(.22 + i * .1, .82, .03, 5 + (i % 2) * 2, c, { top: 1 }))];
  B('textile', 'industry', { stage: 2, size: 2, cost: 1900, name: N('Textile Mill', 'Tekstil Fabrikası'),
    desc: N('A long saw-roofed mill, bright cloth drying in the yard. Lots of jobs.', 'Uzun testere çatılı fabrika, avluda kuruyan rengârenk kumaşlar. Çok iş sağlar.'),
    lv: [{ jobs: 28, inc: 260, pw: 7, wa: 4, pol: { r: 3, v: 5 } }, { jobs: 36, inc: 400, pw: 9, wa: 5, up: 2600, pol: { r: 3, v: 5 } }] });
  A.textile = (lv) => [rect(.04, .04, 1.92, 1.92, '#cfc8b8'), box(.1, .1, 1.8, .85, 22, '#d9cbb5', { roof: { t: 'saw', h: 7, c: '#8f9aa3', n: 5 }, win: { r: 1, n: 6, m: 2 }, rollers: 1 }),
    cyl(1.75, 1.0, .08, lv ? 56 : 46, '#a85a48', { smoke: 1 }),
    box(.25, 1.2, .03, .03, 11, '#6c7177'), box(1.38, 1.2, .03, .03, 11, '#6c7177'), P('xlaundry', { u0: .25, u1: 1.4, v: 1.21, z: 11, n: 7, big: 1 }),
    box(.25, 1.55, .03, .03, 11, '#6c7177'), box(1.38, 1.55, .03, .03, 11, '#6c7177'), P('xlaundry', { u0: .25, u1: 1.4, v: 1.56, z: 11, n: 7, big: 1, seed: 3 }),
    ...['#d9584a', '#5f97c9', '#e8c873'].map((c, i) => cyl(1.6, 1.4 + i * .17, .07, 6, c, { top: 1 })), P('xtruck', { u: 1.6, v: 1.85 })];
  B('refinery', 'industry', { stage: 3, size: 2, cost: 4200, name: N('Refinery', 'Rafineri'),
    desc: N('Tanks, towers and a flame that never goes out. Big money, big pollution.', 'Tanklar, kuleler ve hiç sönmeyen alev. Bol para, bol kirlilik: evlerden uzak tut.'),
    lv: [{ jobs: 24, inc: 650, pw: 10, wa: 6, pol: { r: 5, v: 14 } }, { jobs: 30, inc: 950, pw: 12, wa: 7, up: 5200, pol: { r: 5, v: 14 } }] });
  A.refinery = (lv) => [rect(.04, .04, 1.92, 1.92, '#c8c3b6'),
    cyl(.42, .42, .3, 20, '#eef0ee', { top: 3, topc: '#d9dcdc', bands: '#d9584a' }), cyl(1.08, .36, .26, 18, '#eef0ee', { top: 3, topc: '#d9dcdc' }),
    cyl(1.66, .3, .06, lv ? 96 : 80, '#a8adb0', { top: 0 }), P('xflare', { u: 1.66, v: .3, z: lv ? 96 : 80, s: 1.3 }),
    box(.15, .95, 1.5, .08, 3, '#8f9aa3', { z: 8, nocap: 1 }), box(.15, .99, 1.5, .03, 2, '#c96a5b', { z: 13, nocap: 1 }),
    cyl(.95, 1.15, .14, 72, '#d9dcdc', { bands: '#8f9aa3', top: 5, topc: '#a8adb0' }), cyl(1.32, 1.08, .11, 58, '#d9dcdc', { bands: '#8f9aa3', top: 4, topc: '#a8adb0' }),
    ...(lv ? [cyl(.42, 1.5, .27, 16, '#eef0ee', { top: 3, topc: '#d9dcdc', bands: '#5f97c9' })] : [box(.2, 1.4, .45, .3, 8, '#b7bcbf', fr('#a8adb0'))]),
    box(1.5, 1.5, .4, .38, 14, '#e2ddd0', { roof: { t: 'flat', c: '#bdb6a8' }, win: { r: 1, n: 2, m: 2 }, door: 1, stripe: '#d9584a' })];
  B('datacenter', 'industry', { stage: 4, size: 2, cost: 7800, name: N('Data Center', 'Veri Merkezi'),
    desc: N('Windowless halls and humming fans. Clean, rich and power-hungry.', 'Penceresiz salonlar, uğuldayan fanlar. Temiz ve kârlı ama çok elektrik ister.'),
    lv: [{ jobs: 12, inc: 900, pw: 30, wa: 6 }, { jobs: 16, inc: 1300, pw: 40, wa: 8, up: 9000 }] });
  A.datacenter = (lv) => { const p = [rect(.04, .04, 1.92, 1.92, '#c8c8c2'), box(.1, .1, 1.8, .8, 24, '#4c535b', { roof: { t: 'flat', c: '#6a737c' }, stripe: '#4fb4e8', door: 1 })];
    for (let i = 0; i < 4; i++) p.push(P('xfan', { u: .35 + i * .42, v: .5, z: 24, r: .14 }));
    p.push(fenceB(.06, 1.0, 1.94, 1.94), box(.12, 1.05, lv ? 1.2 : .8, .6, 18, '#5a626b', { roof: { t: 'flat', c: '#6a737c' }, stripe: '#4fb4e8' }), P('xfan', { u: .35, v: 1.35, z: 18, r: .12 }), P('xfan', { u: .7, v: 1.35, z: 18, r: .12 }),
      P('xpylon', { u: 1.75, v: 1.3, h: 46 }), fenceF(.06, 1.0, 1.94, 1.94)); return p; };
  B('robotics', 'industry', { stage: 5, size: 2, cost: 12000, rp: 3, name: N('Robot Factory', 'Robot Fabrikası'),
    desc: N('Robot arms at work in a gleaming plant. Clean output plus research points.', 'Parlak fabrikada çalışan robot kollar. Temiz üretim, üstüne araştırma puanı.'),
    lv: [{ jobs: 30, inc: 1500, pw: 22, wa: 6 }, { jobs: 40, inc: 2200, pw: 28, wa: 7, up: 14000 }] });
  A.robotics = (lv) => [rect(.04, .04, 1.92, 1.92, '#d6d6d0'), box(.1, .1, 1.8, .75, 30, '#f4f5f3', { roof: { t: 'flat', c: '#dfe3e3' }, stripe: '#e8902a', door: 1 }),
    P('xglass', { u0: .3, v0: .1, u1: 1.3, v1: .85, z0: 4, z1: 26, n: 6 }), P('panel', { u0: .3, u1: 1.7, v: .3 }),
    rect(.2, 1.0, 1.0, .85, '#bdbdb6'), P('lines', { u0: .2, u1: 1.2, v0: 1.0, v1: 1.85, n: 4, c: '#e8c873' }), P('xarm', { u: .45, v: 1.3 }), P('xarm', { u: .9, v: 1.55, s: 1.1 }), ...(lv ? [P('xarm', { u: .45, v: 1.75, s: .9 })] : []),
    P('containers', { u: 1.3, v: 1.05, rows: 3, cols: 3 })];
  B('mine', 'industry', { stage: 2, size: 2, cost: 1700, onRock: true, noRoad: true, name: N('Mine', 'Maden Ocağı'),
    desc: N('A headframe over the shaft and ore carts on rails. Hills or rock only.', 'Kuyunun üstünde kafes kule, raylarda maden arabaları. Sadece tepe veya kayalıkta.'),
    lv: [{ jobs: 20, inc: 240, pw: 5, wa: 2, pol: { r: 3, v: 6 } }, { jobs: 26, inc: 360, pw: 6, wa: 2, up: 2400, pol: { r: 3, v: 6 } }] });
  A.mine = (lv) => [rect(.04, .04, 1.92, 1.92, '#b9ae98'),
    box(.08, .08, .72, .55, 22, '#8b8377', { roof: { t: 'pyr', h: 14, c: '#9a917f' } }), box(.62, .1, .45, .42, 16, '#978e80', { roof: { t: 'pyr', h: 12, c: '#a49b88' } }),
    tree(.2, .14, .3, 'pine', { z: 22 }), box(.1, .55, .6, .3, 12, '#9b927f', { roof: { t: 'pyr', h: 8, c: '#a99f8b' } }),
    P('xstrata', { u0: .1, u1: .7, v: .85, z1: 12, c: '#6f685c' }),
    box(.3, .85, .32, .03, 13, '#2e2a26', fr('#2e2a26')), box(.27, .84, .04, .06, 15, '#7a5236'), box(.61, .84, .04, .06, 15, '#7a5236'), box(.27, .84, .38, .06, 3, '#7a5236', { z: 13 }),
    P('xheadframe', { u: 1.5, v: .55, h: lv ? 64 : 52 }), box(1.22, .78, .5, .36, 12, '#8a6a4c', { roof: { t: 'gable', h: 6, c: '#6f6a5a' }, win: { r: 1, n: 1, m: 1 } }),
    P('rails', { u0: .2, u1: 1.85, v: 1.3 }), box(.7, 1.22, .2, .14, 5, '#5b636c', fr('#4a4f52')), box(1.0, 1.22, .2, .14, 5, '#5b636c', fr('#3a3530')),
    box(.15, 1.55, .3, .3, 2, '#4a443c', { roof: { t: 'pyr', h: 9, c: '#3e3a34' } }), P('xdigger', { u: 1.4, v: 1.55 })];
  B('chickens', 'industry', { cost: 90, goods: { k: 'egg', n: 3 }, name: N('Hen House', 'Kümes'),
    desc: N('Hens in a little run. Eggs are sold, and bakeries and cafés nearby earn +10%.', 'Telli bahçede tavuklar. Yumurtası satılır; yakındaki fırın ve kafeler +%10 kazanır.'),
    lv: [{ inc: 14, jobs: 1, wa: 1 }, { inc: 24, jobs: 2, wa: 1, up: 160 }] });
  A.chickens = (lv) => [rect(.06, .06, .88, .88, '#c7c08a'), fenceB(.06, .5, .94, .94, { wood: 1, h: 5 }),
    box(.12, .12, .4, .32, 9, '#b95a48', { roof: { t: 'gablev', h: 6, c: '#7d6b58' }, door: 1 }),
    ...(lv ? [box(.58, .12, .3, .28, 8, '#e8dcc2', { roof: { t: 'gablev', h: 5, c: '#7d6b58' } })] : [P('crate', { u: .78, v: .3, c: '#e8dcc2' })]),
    P('xhens', { u: .5, v: .72, r: .26, n: 5 + lv * 2 }), fenceF(.06, .5, .94, .94, { wood: 1, h: 5 })];

  // ================= UTILITIES =================
  B('substation', 'utilities', { stage: 1, cost: 600, name: N('Substation', 'Trafo Merkezi'),
    desc: N('Transformers behind a wire fence. A small boost to the power grid.', 'Tel örgü arkasında trafolar. Elektrik şebekesine küçük bir destek.'),
    lv: [{ pwS: 15, upk: 10 }, { pwS: 25, upk: 14, up: 800 }] });
  const transformer = (u, v) => [box(u, v, .22, .18, 9, '#8f9aa3', fr('#a8adb0')), ...[0, 1, 2].map((i) => box(u + .03 + i * .07, v + .18, .03, .025, 7, '#7d868d', fr('#8f9aa3'))),
    ...[0, 1, 2].map((i) => cyl(u + .05 + i * .065, v + .07, .018, 7, '#c96a5b', { z: 9, top: 0, bands: '#e9e6df' }))];
  A.substation = (lv) => [rect(.06, .06, .88, .88, C.gravel), fenceB(.06, .06, .94, .94),
    box(.12, .12, .26, .22, 11, '#e2ddd0', { roof: { t: 'flat', c: '#bdb6a8' }, door: 1, win: { r: 1, n: 0, m: 1 } }),
    ...transformer(.48, .16), ...(lv ? transformer(.48, .5) : []),
    box(.2, .55, .03, .03, 22, '#a8adb0'), box(.4, .55, .03, .03, 22, '#a8adb0'), box(.2, .55, .23, .03, 2, '#a8adb0', { z: 22 }),
    P('xpylon', { u: .3, v: .78, h: 32 }), fenceF(.06, .06, .94, .94), box(.46, .935, .1, .01, 4, '#e8c873', { z: 2, nocap: 1 })];
  B('desal', 'utilities', { stage: 3, size: 2, cost: 4500, needWater: true, name: N('Desalination Plant', 'Deniz Suyu Arıtma'),
    desc: N('Turns sea water into drinking water. Must touch water.', 'Deniz suyunu içme suyuna çevirir. Suya bitişik olmalı.'),
    lv: [{ waS: 150, upk: 55 }, { waS: 220, upk: 70, up: 5000 }] });
  A.desal = (lv) => [rect(.04, .04, 1.92, 1.92, '#d9d6cc'), box(.1, .1, 1.2, .55, 20, '#f2f3f0', { roof: { t: 'flat', c: '#dfe3e3' }, stripe: '#4f8fc0', win: { r: 1, n: 5, m: 2 }, door: 1 }),
    cyl(1.6, .4, .26, 22, '#5f97c9', { top: 3, topc: '#7eb0d8' }), ...(lv ? [cyl(1.6, 1.0, .24, 20, '#5f97c9', { top: 3, topc: '#7eb0d8' })] : []),
    box(.1, .85, 1.1, .5, 14, '#e6e8e4', { roof: { t: 'saw', h: 4, c: '#a8adb0', n: 4 }, rollers: 1 }), box(.6, 1.35, .06, .62, 4, '#8f9aa3', { z: 2, nocap: 1 })];

  // ================= SERVICES =================
  B('pharmacy', 'services', { stage: 1, cost: 450, svc: 'health', name: N('Pharmacy', 'Eczane'),
    desc: N('A red "E" sign that glows at night. Helps health care nearby.', 'Gece parlayan kırmızı "E" levhası. Çevresinde sağlık ihtiyacını karşılar.'),
    lv: [{ jobs: 2, upk: 10, pw: 1, wa: 1, hap: { r: 4, v: 3 } }, { jobs: 3, upk: 14, pw: 1, wa: 1, up: 600, hap: { r: 4, v: 4 } }] });
  A.pharmacy = (lv) => [box(.18, .18, .62, .52, lv ? 24 : 14, '#f6f5f1', { roof: { t: 'flat', c: '#e1ded6' }, win: { r: lv ? 2 : 1, n: 2, m: 1 }, door: 1, stripe: '#4f9a6a' }), P('xesign', { u: .85, v: .82, h: 12 }), lamp(.12, .9)];
  B('hamam', 'services', { stage: 2, cost: 1400, tour: 8, name: N('Turkish Bath', 'Hamam'),
    desc: N('Stone walls under lead domes; light spills through the glass bubbles at night.', 'Taş gövde, kurşun kubbeler; gece kubbedeki fanuslardan ışık sızar. Turist çeker.'),
    lv: [{ jobs: 4, upk: 20, pw: 2, wa: 4, inc: 60, hap: { r: 5, v: 6 } }, { jobs: 6, upk: 26, pw: 2, wa: 5, inc: 90, up: 1800, hap: { r: 6, v: 7 } }] });
  A.hamam = (lv) => [rect(.06, .66, .88, .3, '#e2d8c4'), box(.14, .14, .72, .52, 14, '#e6dccb', { roof: { t: 'flat', c: '#cfc6b6' }, door: 1, win: { r: 1, n: 2, m: 1 } }),
    cyl(.22, .22, .035, 20, '#d6ccb8', { steam: 1 }),
    P('xhemi', { u: .45, v: .4, z: 14, r: .24, h: 16, c: '#a9b2b8', holes: 1, knob: 1 }), P('xhemi', { u: .74, v: .28, z: 14, r: .1, h: 7, c: '#a9b2b8', knob: 1 }),
    ...(lv ? [P('xhemi', { u: .74, v: .55, z: 14, r: .1, h: 7, c: '#a9b2b8', knob: 1 })] : []), tree(.88, .85, .4, 'cherry')];
  B('courthouse', 'services', { stage: 3, size: 2, cost: 3800, svc: 'police', name: N('Courthouse', 'Adliye'),
    desc: N('Marble steps, columns and a clock. Keeps a wide area safe.', 'Mermer basamaklar, sütunlar ve saat. Geniş bir alanı güvende tutar.'),
    lv: [{ jobs: 14, upk: 50, pw: 4, wa: 3, hap: { r: 6, v: 4 } }, { jobs: 18, upk: 64, pw: 5, wa: 4, up: 4600, hap: { r: 7, v: 5 } }] });
  A.courthouse = (lv) => [rect(.05, .05, 1.9, 1.9, '#e6e1d6'), box(.15, .15, 1.7, 1.15, lv ? 36 : 30, '#efe9dc', { roof: { t: 'gable', h: 14, c: '#c9c0ae' }, win: { r: 2, n: 5, m: 4 } }),
    box(.3, 1.3, 1.4, .3, 3, '#e2dccd', fr('#e9e4d8')), box(.35, 1.3, 1.3, .2, 6, '#e2dccd', fr('#e9e4d8')), P('cols', { u0: .4, u1: 1.6, v: 1.33, n: 6, h: lv ? 36 : 30 }),
    P('xclock', { u: 1.0, v: 1.32, z: lv ? 40 : 34 }), P('flag', { u: 1.85, v: 1.85, z: 0, h: 40, c: '#d9364a' }), tree(.15, 1.8, .45, 'bush'), tree(1.6, 1.85, .45, 'bush')];
  B('swimpool', 'services', { stage: 3, size: 2, cost: 2800, svc: 'sports', name: N('Swimming Pool', 'Yüzme Havuzu'),
    desc: N('Lanes, a diving board and sun loungers. Sports for the neighbourhood.', 'Kulvarlar, atlama tahtası ve şezlonglar. Mahalleye spor ve serinlik.'),
    lv: [{ jobs: 6, upk: 30, pw: 3, wa: 6, hap: { r: 5, v: 6 } }, { jobs: 8, upk: 38, pw: 4, wa: 7, up: 3400, hap: { r: 6, v: 7 } }] });
  A.swimpool = (lv) => [rect(.04, .04, 1.92, 1.92, '#ebe5d6'), box(.1, .1, 1.8, .45, 14, '#f6f5f1', { roof: { t: 'flat', c: '#5f97c9' }, win: { r: 1, n: 6, m: 1 }, door: 1 }),
    rect(.25, .7, 1.5, .8, '#4fb4d9', { z: .4 }), P('lines', { u0: .25, u1: 1.75, v0: .7, v1: 1.5, n: 5, c: '#f3f1ea' }),
    box(1.6, .62, .06, .06, 16, '#a8adb0'), box(1.52, .62, .2, .06, 2, '#f3f1ea', { z: 16 }), ...[0, 1, 2, 3].map((i) => P('lounger', { u: .35 + i * .35, v: 1.72, c: '#f3f1ea' })),
    P('umb', { u: 1.75, v: 1.8, c: '#e58f7a' }), ...(lv ? [P('umb', { u: .2, v: 1.8, c: '#5f97c9' })] : [])];
  B('coastguard', 'services', Object.assign({ stage: 2, cost: 1500, needWater: true, name: N('Coast Guard', 'Sahil Güvenlik'),
    desc: N('A lookout tower and a rescue boat. Keeps the shore safe. Must touch water.', 'Gözetleme kulesi ve kurtarma botu. Kıyıyı güvende tutar. Suya bitişik olmalı.'),
    lv: [{ jobs: 6, upk: 26, pw: 2, wa: 1, hap: { r: 5, v: 4 } }, { jobs: 8, upk: 32, pw: 2, wa: 1, up: 1900, hap: { r: 6, v: 5 } }] }, WATER));
  A.coastguard = (lv) => [rect(.05, .05, .9, .9, '#ddd6c6'), box(.1, .12, .52, .48, 16, '#f6f5f1', { roof: { t: 'flat', c: '#e1ded6' }, stripe: '#d9364a', win: { r: 1, n: 2, m: 2 }, door: 1 }),
    box(.7, .15, .18, .18, lv ? 34 : 28, '#f6f5f1', { roof: { t: 'pyr', h: 6, c: '#d9364a' }, win: { r: 2, n: 1, m: 1 } }), P('xbeacon', { u: .79, v: .24, z: lv ? 41 : 35 }),
    P('boat', { u: .55, v: .85, l: .3 }), P('flag', { u: .15, v: .85, z: 0, h: 22, c: '#d9364a' })];
  B('culture', 'services', { stage: 2, size: 2, cost: 2200, svc: 'culture', name: N('Culture Center', 'Kültür Merkezi'),
    desc: N('Concerts and shows under a curved roof. +6 happiness over a wide area.', 'Kıvrık çatı altında konser ve sergiler. Geniş alana +6 mutluluk.'),
    lv: [{ jobs: 10, upk: 40, pw: 4, wa: 2, hap: { r: 6, v: 6 } }, { jobs: 14, upk: 50, pw: 5, wa: 3, up: 3000, hap: { r: 7, v: 7 } }] });
  A.culture = (lv) => [rect(.05, .05, 1.9, 1.9, '#e7e2d6'), box(.15, .15, 1.7, .9, lv ? 26 : 22, '#f1ece2', { roof: { t: 'flat', c: '#d2cdc2' }, door: 1 }),
    P('xvault', { u0: .15, u1: 1.85, vc: .6, r: .45, z: lv ? 26 : 22, c: '#d98a5a' }), P('xglass', { u0: .6, v0: .15, u1: 1.4, v1: 1.05, z0: 1, z1: 14, n: 4 }),
    P('xposter', { u0: .2, u1: .55, v: 1.055, z: 4, h: 12, n: 2 }), P('xposter', { u0: 1.45, u1: 1.8, v: 1.055, z: 4, h: 12, n: 2, cols: ['#9b7fc9', '#e8c873'] }),
    tree(.3, 1.6, .5), tree(1.7, 1.6, .5), person(.9, 1.4), person(1.1, 1.5), lamp(.6, 1.8), lamp(1.4, 1.8)];
  B('sciencecenter', 'services', { stage: 4, size: 2, cost: 6500, rp: 4, name: N('Science Center', 'Bilim Merkezi'),
    desc: N('A planetarium dome and a big dish. Speeds up research.', 'Planetaryum kubbesi ve dev çanak anten. Araştırmayı hızlandırır.'),
    lv: [{ jobs: 16, upk: 60, pw: 8, wa: 3, hap: { r: 5, v: 5 } }, { jobs: 22, upk: 74, pw: 10, wa: 4, up: 7600, hap: { r: 6, v: 6 } }] });
  A.sciencecenter = (lv) => [rect(.05, .05, 1.9, 1.9, '#e5e3dd'), box(.15, .15, 1.0, 1.0, 12, '#f4f5f3', { roof: { t: 'flat', c: '#dfe3e3' } }), P('xhemi', { u: .65, v: .65, z: 12, r: .48, h: 30, c: '#c9d1d6' }),
    box(1.15, .3, .7, .7, 22, '#a9c3d1', { roof: { t: 'flat', c: '#dbe5ea' }, win: { r: 3, n: 3, m: 3, tight: 1 }, door: 1 }), P('xdish', { u: 1.55, v: 1.5, z: 0, r: lv ? 12 : 9 }),
    rect(.2, 1.3, 1.0, .5, C.lawn), tree(.4, 1.6, .45), person(.8, 1.5)];

  // ================= LANDMARKS / DECOR =================
  B('amphitheatre', 'decor', { tab: 'landmark', unique: true, stage: 3, size: 2, cost: 3800, btime: 90, tour: 25, perk: { tour: 1.1 }, name: N('Ancient Theatre', 'Antik Tiyatro'),
    desc: N('Stone tiers in a half circle. Concerts in summer; tourism +10%.', 'Yarım daire taş basamaklar. Yazın konserler; turizm +%10.'),
    lv: [{ upk: 10, hap: { r: 6, v: 8 } }] });
  A.amphitheatre = () => [rect(.04, .04, 1.92, 1.92, '#d9ceb6'), P('xamphi', { u: 1.0, v: 1.22, r0: .32, r1: .95, n: 7 }),
    box(.55, 1.42, .9, .22, 4, '#e2d6bc', fr('#efe6d2')), P('cols', { u0: .62, u1: 1.38, v: 1.78, n: 4, h: 14 }), box(1.48, 1.7, .08, .08, 8, '#e6dccb', fr('#efe6d2')),
    tree(.14, 1.84, .4, 'willow'), tree(1.86, 1.8, .42, 'willow')];
  B('glasspyramid', 'decor', { stage: 5, cost: 9000, tour: 15, name: N('Glass Pyramid', 'Cam Piramit'),
    desc: N('A shining glass pyramid in a reflecting pool. Glows gold at night.', 'Sığ havuzun ortasında pırıl pırıl cam piramit. Gece altın gibi parlar.'),
    lv: [{ upk: 12, hap: { r: 5, v: 7 } }] });
  A.glasspyramid = () => [rect(.04, .04, .92, .92, '#e6e1d6'), rect(.08, .08, .84, .84, '#86c0cf', { z: .5 }), box(.15, .15, .7, .7, 2, '#d9dfe3', fr('#d9dfe3')),
    P('xpyramid', { u: .17, v: .17, w: .66, h: 34, z: 2, n: 6 }), lamp(.08, .92), lamp(.92, .08)];
  B('tulipmonument', 'decor', { stage: 2, cost: 900, name: N('Tulip Monument', 'Lale Anıtı'),
    desc: N('A giant red tulip in a bed of real ones. Bees like it too.', 'Rengârenk lale tarhının ortasında dev kırmızı lale. Arılar da sever.'),
    lv: [{ upk: 5, hap: { r: 4, v: 5 } }] });
  A.tulipmonument = () => [P('tulips', { k: 'tulips', u0: .06, u1: .94, v0: .06, v1: .94 }), P('disc', { u: .5, v: .5, r: .2, c: '#e2d8c4' }), P('xtulip', { u: .5, v: .5, s: 1.4 })];

  // ================= NATURE =================
  B('lavender', 'nature', { stage: 1, size: 2, cost: 600, tour: 3, name: N('Lavender Field', 'Lavanta Tarlası'),
    desc: N('Rows of purple and a stone cottage. Bees nearby make more honey.', 'Sıra sıra mor lavanta ve taş bir ev. Yakındaki arılar daha çok bal yapar.'),
    lv: [{ upk: 4, hap: { r: 4, v: 4 } }] });
  A.lavender = () => { const p = [rect(.04, .04, 1.92, 1.92, '#9a8a6a')]; for (let i = 0; i < 9; i++) { const v = .12 + i * .2; p.push(rect(.08, v, 1.84, .12, '#7d9a5a'), rect(.1, v + .01, 1.8, .09, i % 2 ? '#9b7fc9' : '#a58ad2', { z: 2.5 })); }
    p.push(box(1.5, .08, .4, .3, 11, '#d8ccb4', { roof: { t: 'gable', h: 6, c: '#a7604b' }, door: 1 }), P('bees', { u: .7, v: .9, r: .4 }), P('bees', { u: 1.3, v: 1.4, r: .4 }), tree(.15, 1.85, .45)); return p; };
  B('birdtower', 'nature', { stage: 1, cost: 300, tour: 2, name: N('Bird Watching Tower', 'Kuş Gözlem Kulesi'),
    desc: N('A wooden lookout over a reedy pond with swans.', 'Kuğulu, sazlıklı küçük gölün başında ahşap gözlem kulesi.'),
    lv: [{ upk: 2, hap: { r: 3, v: 3 } }] });
  A.birdtower = () => [rect(.04, .04, .92, .92, '#a6c486'), ell(.55, .62, .36, .28, '#7fbfd6', { z: .4 }), P('swan', { u: .5, v: .6, r: .15, ph: 0 }), P('reeds', { u: .25, v: .8 }), P('reeds', { u: .85, v: .55 }),
    ...[[.12, .12], [.36, .12], [.12, .32], [.36, .32]].map(([u, v]) => box(u, v, .03, .03, 22, C.wood)), box(.1, .1, .3, .25, 2, '#a0784e', { z: 22, roof: { t: 'flat', c: '#b08a62' } }),
    ...[[.11, .11], [.37, .11], [.11, .32], [.37, .32]].map(([u, v]) => box(u, v, .02, .02, 8, C.wood, { z: 24 })), box(.1, .1, .3, .25, 1, '#7d6b58', { z: 32, roof: { t: 'pyr', h: 8, c: '#7d6b58' } }),
    tree(.85, .15, .45, 'willow')];
})();
