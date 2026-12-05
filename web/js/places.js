/* Little Horizon — v8 "places". Loaded after roads.js, before main.js.
 *  - gardens and fields: Japanese garden, tulip and sunflower fields (they follow the seasons), hedge maze, tree house, campsite
 *  - small things: simit cart (grows into a food truck), a snow fort that stands only in winter
 *  - three new chains: quarry (on rock) → marble works, dairy → creamery, and an apiary whose honey sells as it comes
 *  - money: a bank that pays interest on the treasury and a stock exchange whose income rises and falls day by day
 *  - golf course (with villas and mansions nearby it forms the Golf Club set), animal shelter for found kittens
 *  - the Tree of Life landmark */
(function () {
  const LH = window.LH;
  const G = LH.game, UI = LH.ui;
  const N = (en, tr) => ({ en, tr });
  const t = (k, v) => LH.t(k, v), fmt = (n) => LH.fmt(n);
  const S = () => LH.state;
  const X = () => { const s = S(); if (!s.x) s.x = {}; return s.x; };
  const D = LH.DEF_LIST;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const { box, cyl, rect, tree, P } = LH.ART_KIT;
  const A = LH.ART;
  const near = (a, as, b, bs) => Math.max(0, Math.abs(a.x + as / 2 - (b.x + bs / 2)) - (as + bs) / 2, Math.abs(a.y + as / 2 - (b.y + bs / 2)) - (as + bs) / 2);

  // ======================================================================================
  // gardens, fields and small things
  // ======================================================================================
  B('zengarden', 'nature', { stage: 1, size: 2, cost: 900, tour: 6, name: N('Japanese Garden', 'Japon Bahçesi'), desc: N('Koi in a still pond, stone lanterns, a red maple and a little arched bridge.', 'Durgun gölette koi balıkları, taş fenerler, kırmızı akçaağaç ve küçük kemerli köprü.'),
    lv: [{ upk: 6, hap: { r: 5, v: 8 } }] });
  B('tulips', 'nature', { stage: 0, size: 2, cost: 240, tour: 3, name: N('Tulip Field', 'Lale Tarlası'), desc: N('Rows of colour in spring, green in summer, bare earth in winter.', 'Baharda renk renk sıralar, yazın yeşil, kışın çıplak toprak.'),
    lv: [{ hap: { r: 4, v: 5 } }] });
  B('sunflowers', 'nature', { stage: 1, size: 2, cost: 300, name: N('Sunflower Field', 'Ayçiçeği Tarlası'), desc: N('Golden in summer. The heads follow the sun from morning to evening.', 'Yazın altın sarısı. Başlar sabahtan akşama güneşi takip eder.'),
    lv: [{ hap: { r: 4, v: 5 } }] });
  B('hedgemaze', 'nature', { stage: 2, size: 2, cost: 1400, tour: 8, name: N('Hedge Maze', 'Çit Labirenti'), desc: N('Clipped hedges and a few visitors who cannot find the way out.', 'Budanmış çitler ve çıkışı bulamayan birkaç ziyaretçi.'),
    lv: [{ upk: 10, hap: { r: 6, v: 8 } }] });
  B('treehouse', 'decor', { stage: 1, cost: 420, name: N('Tree House', 'Ağaç Ev'), desc: N('A hut in the branches of a big oak, with a rope ladder.', 'Koca bir meşenin dallarında, ip merdivenli küçük bir kulübe.'),
    lv: [{ hap: { r: 3, v: 5 } }] });
  B('campsite', 'nature', { stage: 1, size: 2, cost: 600, tour: 6, name: N('Campsite', 'Kamp Alanı'), desc: N('Colourful tents and a campfire after dark. Gives tourists somewhere to sleep.', 'Renkli çadırlar, karanlık çökünce kamp ateşi. Turistlere kalacak yer olur.'),
    lv: [{ beds: 8, hap: { r: 4, v: 5 } }] });
  B('simit', 'shops', { stage: 0, cost: 160, name: N('Simit Cart', 'Simit Arabası'), lvName: [N('Simit Cart', 'Simit Arabası'), N('Food Truck', 'Yemek Kamyoneti')],
    desc: N('A cart of sesame rings by the road, always with a little queue.', 'Yol kenarında susamlı simitler, önünde hep küçük bir sıra.'),
    lv: [{ jobs: 1, inc: 14, hap: { r: 2, v: 2 } }, { jobs: 2, inc: 32, up: 450, hap: { r: 2, v: 3 } }] });
  B('snowfort', 'decor', { stage: 0, cost: 220, name: N('Snow Fort', 'Kardan Kale'), desc: N('Towers and an igloo, built every winter. The rest of the year a sign waits for snow.', 'Her kış yeniden yapılan kuleler ve iglo. Yılın geri kalanında bir tabela karı bekler.'),
    lv: [{ hap: { r: 3, v: 5 } }] });

  A.zengarden = () => [rect(.04, .04, 1.92, 1.92, '#a9c98a'), rect(.12, .12, .9, .9, '#e6dfcc'), P('lines', { u0: .14, v0: .14, u1: 1, v1: 1, n: 6, c: '#d6cdb6' }),
    cyl(.5, .45, .14, 3, '#9b9488', { topc: '#b8b2a7' }), cyl(.75, .7, .09, 2, '#9b9488', { topc: '#b8b2a7' }),
    P('disc', { u: 1.35, v: 1.15, r: .5, c: '#7fb8c8' }), P('koi', { u: 1.35, v: 1.15, r: .38 }), P('archbridge', { u0: .9, u1: 1.8, v: 1.15 }),
    tree(1.55, .35, .62, 'maple'), tree(.35, 1.55, .5, 'pine'), tree(1.7, 1.75, .45, 'maple'),
    box(.95, .2, .1, .1, 7, '#b8b2a7'), box(.92, .17, .16, .16, 2, '#8f8a80', { z: 7, roof: { t: 'flat', c: '#9b9488' } }),
    box(.2, 1.1, .1, .1, 7, '#b8b2a7'), box(.17, 1.07, .16, .16, 2, '#8f8a80', { z: 7, roof: { t: 'flat', c: '#9b9488' } }),
    box(.55, 1.45, .5, .4, 10, '#efe5d3', { roof: { t: 'gable', h: 8, c: '#5d6f86' }, door: 1 })];
  A.tulips = () => [rect(.04, .04, 1.92, 1.92, '#a88b68'), P('tulips', { k: 'tulips', u0: .1, v0: .1, u1: 1.9, v1: 1.9 }), box(1.75, .1, .08, .08, 10, '#8a6a48'), P('flag', { u: 1.79, v: .14, z: 6, h: 4, c: '#e5484d' })];
  A.sunflowers = () => [rect(.04, .04, 1.92, 1.92, '#9c8460'), P('sunflowers', { k: 'sunflowers', u0: .1, v0: .1, u1: 1.9, v1: 1.9 })];
  const MZ = 0.3, mz = (c) => 0.1 + c * MZ;
  const MAZE_H = [[1, 0, 2], [1, 3, 5], [2, 1, 4], [3, 0, 1], [3, 2, 3], [3, 4, 6], [4, 1, 3], [4, 5, 6], [5, 0, 2], [5, 3, 5]];
  const MAZE_V = [[2, 2, 3], [4, 3, 5], [3, 0, 1], [5, 1, 3]];
  const MAZE_PATH = [[2.5, 6.3], [2.5, 5.5], [2.5, 4.5], [3.5, 4.5], [3.5, 3.5], [3.5, 2.5], [4.5, 2.5], [4.5, 1.5], [3.5, 1.5], [2.5, 1.5], [2.5, 0.5]].map(([a, b]) => [mz(a), mz(b)]);
  A.hedgemaze = () => {
    const hc = '#5f8b5b', rc = { t: 'flat', c: '#73a165' }, th = 0.07, h = 5, out = [rect(.04, .04, 1.92, 1.92, '#d9cfb3')];
    const wall = (u0, v0, u1, v1) => out.push(box(Math.min(u0, u1) - th / 2, Math.min(v0, v1) - th / 2, Math.abs(u1 - u0) + th, Math.abs(v1 - v0) + th, h, hc, { roof: rc }));
    wall(mz(0), mz(0), mz(6), mz(0)); wall(mz(0), mz(0), mz(0), mz(6)); wall(mz(6), mz(0), mz(6), mz(6));
    for (const [y, a, b] of MAZE_H) wall(mz(a), mz(y), mz(b), mz(y));
    for (const [x, a, b] of MAZE_V) wall(mz(x), mz(a), mz(x), mz(b));
    out.push(P('mazewalkers', { pts: MAZE_PATH, n: 3 }));
    wall(mz(0), mz(6), mz(2), mz(6)); wall(mz(3), mz(6), mz(6), mz(6));
    out.push(cyl(mz(2.5), mz(0.5), .06, 9, '#e9e4d8', { topc: '#f3f1ea' }));
    return out;
  };
  A.treehouse = () => [rect(.08, .08, .84, .84, '#a6cc86'), tree(.3, .3, 1.25, 'oak', { z: 10 }), box(.42, .42, .16, .16, 22, '#7a5a3e'),
    box(.3, .34, .52, .48, 1.2, '#8a6a48', { z: 21 }), box(.36, .4, .4, .36, 9, '#b38b62', { z: 22, roof: { t: 'gable', h: 7, c: '#8a5a48' }, win: { r: 1, n: 1, m: 1 } }),
    P('ladder', { u: .78, v: .8, z: 21 }), tree(.82, .45, .55, 'oak', { z: 16 })];
  A.campsite = () => [rect(.04, .04, 1.92, 1.92, '#b9cf92'), rect(.7, .7, .6, .6, '#cbbf9f'),
    tree(.2, .2, .55, 'pine'), tree(1.75, .25, .6, 'pine'), tree(.2, 1.7, .5, 'pine'),
    box(.25, .55, .42, .34, 1, '#e58f7a', { roof: { t: 'gable', h: 10, c: '#e58f7a' } }), box(1.25, .35, .42, .34, 1, '#7ea6c9', { roof: { t: 'gable', h: 10, c: '#7ea6c9' } }),
    box(1.3, 1.3, .42, .34, 1, '#e8c873', { roof: { t: 'gable', h: 10, c: '#e8c873' } }), box(.45, 1.3, .42, .34, 1, '#86b07a', { roof: { t: 'gable', h: 10, c: '#86b07a' } }),
    box(.78, .78, .3, .06, 2, '#8a6a48'), box(.78, 1.16, .3, .06, 2, '#8a6a48'), P('campfire', { u: .98, v: 1 })];
  A.simit = (lv) => lv ? [rect(.06, .06, .88, .88, '#ddd6c6'), box(.2, .3, .6, .32, 9, '#e8c873', { roof: { t: 'flat', c: '#f3f1ea' }, win: { r: 1, n: 1, m: 1 } }),
    box(.15, .62, .7, .04, 1, '#c96a5b', { z: 8 }), box(.22, .25, .14, .3, 4, '#55606b', { z: 0 }), P('queue', { u: .3, v: .82, du: .15, n: 4 }), P('umb', { u: .85, v: .2, c: '#c96a5b' })]
    : [rect(.06, .06, .88, .88, '#ddd6c6'), box(.34, .32, .34, .22, 6, '#c96a5b', { roof: { t: 'flat', c: '#e9e4d8' } }), box(.36, .34, .3, .18, 3, '#cfe4ec', { z: 6, roof: { t: 'flat', c: '#c96a5b' } }),
      P('simits', { u: .42, v: .4, z: 7.5 }), P('umb', { u: .7, v: .3, z: 4, c: '#e5484d' }), P('queue', { u: .35, v: .75, du: .15, n: 3 })];
  A.snowfort = () => [rect(.06, .06, .88, .88, '#e3ddd0'), P('snowcastle', { u: .5, v: .45 })];

  // ======================================================================================
  // chains: stone → marble, milk → cheese, honey (sold as it comes)
  // ======================================================================================
  Object.assign(LH.GOODS, {
    stone: { name: N('Stone', 'Taş'), c: '#b8b2a7' }, marble: { name: N('Carved marble', 'Mermer işi'), c: '#f1efe8' },
    milk: { name: N('Milk', 'Süt'), c: '#f6f4ee' }, cheese: { name: N('Cheese', 'Peynir'), c: '#efcf6a' },
    honey: { name: N('Honey', 'Bal'), c: '#e0a23a', sell: 11 },
  });
  if (G.MARKET) G.MARKET.push('marble', 'cheese', 'honey');
  const FLOWERY = new Set(['flowers', 'garden', 'cherry', 'tulips', 'sunflowers', 'botanic', 'zengarden', 'park', 'bigpark', 'hobby', 'lavender', 'tulipmonument', 'florist']);
  // bees make more honey with flowers close by (up to +280%)
  function flowersNear(b) {
    const st = S(); let n = 0;
    for (const o of st.blist) if (FLOWERY.has(o.id) && !(o.bt > 0) && near(b, 1, o, LH.DEFS[o.id].size) <= 4) n += LH.DEFS[o.id].size;
    return 1 + 0.35 * Math.min(8, n);
  }
  B('quarry', 'industry', { stage: 1, size: 2, cost: 900, onStone: true, goods: { k: 'stone', n: 6 }, name: N('Stone Quarry', 'Taş Ocağı'),
    desc: N('Cuts blocks out of rocky ground, where nothing else can be built. Only on rock.', 'Başka hiçbir şeyin yapılamadığı kayalık zeminden blok keser. Sadece kayalığa kurulur.'),
    lv: [{ jobs: 6, inc: 90, pw: 1, pol: { r: 3, v: 2 } }, { jobs: 8, inc: 140, pw: 2, up: 1200, pol: { r: 3, v: 3 } }] });
  B('marbleworks', 'industry', { stage: 2, cost: 1500, proc: { in: 'stone', out: 'marble', cap: 14, price: 15 }, name: N('Marble Works', 'Mermer Atölyesi'),
    desc: N('Turns quarry stone into statues and carved stone.', 'Taş ocağının taşını heykele ve oyma taşa çevirir.'), lv: [{ jobs: 7, pw: 3, pol: { r: 2, v: 1 } }, { jobs: 9, pw: 4, up: 1900, cap: 20, pol: { r: 2, v: 1 } }] });
  B('dairy', 'industry', { stage: 1, size: 2, cost: 700, goods: { k: 'milk', n: 5 }, name: N('Dairy Farm', 'Mandıra'),
    desc: N('A red barn, a silo and cows in the meadow.', 'Kırmızı bir ahır, bir silo ve çayırda inekler.'), lv: [{ jobs: 4, inc: 60, wa: 2 }, { jobs: 5, inc: 100, wa: 3, up: 900 }] });
  B('creamery', 'industry', { stage: 2, cost: 1300, proc: { in: 'milk', out: 'cheese', cap: 12, price: 14 }, name: N('Creamery', 'Peynirhane'),
    desc: N('Milk from the dairy becomes wheels of cheese.', 'Mandıranın sütü teker teker peynire dönüşür.'), lv: [{ jobs: 6, pw: 2, wa: 2 }, { jobs: 8, pw: 3, wa: 2, up: 1700, cap: 18 }] });
  B('apiary', 'industry', { stage: 1, cost: 450, goods: { k: 'honey', n: 2, fn: flowersNear }, name: N('Apiary', 'Arı Çiftliği'),
    desc: N('Hives that make more honey the more flowers, fields and gardens grow nearby. Honey sells as it is.', 'Yakınında ne kadar çiçek, tarla ve bahçe varsa o kadar bal yapan kovanlar. Bal işlenmeden satılır.'),
    lv: [{ jobs: 2, inc: 12 }, { jobs: 3, inc: 22, up: 600 }] });

  A.quarry = (lv) => [rect(.04, .04, 1.92, 1.92, '#c9c3b5'), box(.08, .08, 1.84, .45, 16, '#aaa497', { roof: { t: 'flat', c: '#bdb7a9' } }),
    box(.08, .53, 1.1, .4, 9, '#b3ad9f', { roof: { t: 'flat', c: '#c4beb0' } }), box(.08, .93, .5, .4, 4, '#bdb7a9', { roof: { t: 'flat', c: '#cbc5b7' } }),
    box(1.3, 1.3, .22, .18, 4, '#e9e4d8'), box(1.55, 1.25, .22, .18, 4, '#e2dccf'), box(1.42, 1.5, .22, .18, 4, '#ece7dc'), box(1.42, 1.3, .2, .16, 4, '#e9e4d8', { z: 4 }),
    box(.8, 1.35, .32, .22, 5, '#e8b93f', { roof: { t: 'flat', c: '#e8b93f' } }), box(.86, 1.38, .14, .14, 4, '#cfe4ec', { z: 5 }), box(.62, 1.12, .32, .06, 2, '#d9a92f', { z: 8 }), box(.6, 1.1, .1, .1, 4, '#7d7f80', { z: 3 }),
    ...(lv ? [box(1.6, .7, .3, .3, 9, '#efe5d3', { roof: { t: 'flat', c: '#8a8f93' } })] : [])];
  A.marbleworks = (lv) => [rect(.06, .06, .88, .88, '#ddd6c6'), box(.1, .12, .58, .55, 15, '#e9e4d8', { roof: { t: 'gable', h: 8, c: '#8a8f93' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    box(.72, .15, .18, .14, 4, '#f6f4ee'), box(.72, .35, .18, .14, 3, '#f1efe8'), cyl(.8, .75, .08, 3, '#f1efe8'), P('figure', { u: .8, v: .75, z: 3, c: '#f6f4ee' }), cyl(.25, .82, .07, 2, '#f1efe8'), P('figure', { u: .25, v: .82, z: 2, c: '#f6f4ee' }),
    // upgraded: a column and a third statue in the yard
    ...(lv ? [cyl(.52, .84, .06, 14, '#f6f4ee', { topc: '#e9e4d8' }), box(.47, .79, .1, .1, 2, '#e9e4d8', { z: 14 }), cyl(.82, .52, .07, 2, '#f1efe8'), P('figure', { u: .82, v: .52, z: 2, c: '#f6f4ee' })] : [])];
  A.dairy = (lv) => [rect(.04, .04, 1.92, 1.92, '#b4d394'), P('cows', { u0: .9, v0: .9, u1: 1.85, v1: 1.85, n: lv ? 5 : 3 }),
    box(.12, .15, .7, .6, 16, '#c96a5b', { roof: { t: 'gable', h: 10, c: '#7e6a5a' }, door: 1 }), cyl(1.1, .35, .2, 26, '#d6d0c4', { topc: '#a8adb0', bands: '#c9c3b5' }),
    box(.86, .86, 1.04, .03, 3, '#f3f1ea'), box(.86, .86, .03, 1.04, 3, '#f3f1ea'), box(.86, 1.88, 1.04, .03, 3, '#f3f1ea'), box(1.88, .86, .03, 1.04, 3, '#f3f1ea'),
    box(.2, 1.2, .3, .15, 3, '#86c0cf'), ...(lv ? [cyl(1.5, .35, .17, 22, '#d6d0c4', { topc: '#a8adb0' })] : [])];
  A.creamery = (lv) => [rect(.06, .06, .88, .88, '#ddd6c6'), box(.12, .12, .55, .6, 14, '#efe5d3', { roof: { t: 'gable', h: 9, c: '#b9775d' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    cyl(.8, .3, .1, 3, '#efcf6a', { topc: '#f4dc8a' }), cyl(.8, .3, .09, 3, '#e9c55a', { z: 3, topc: '#f4dc8a' }), cyl(.78, .55, .1, 3, '#efcf6a', { topc: '#f4dc8a' }), cyl(.55, .85, .1, 3, '#efcf6a', { topc: '#f4dc8a' }),
    // upgraded: a milk tank and a taller stack of wheels
    ...(lv ? [cyl(.25, .84, .1, 16, '#d6d0c4', { topc: '#a8adb0', bands: '#c9c3b5' }), cyl(.55, .85, .09, 3, '#e9c55a', { z: 3, topc: '#f4dc8a' }), cyl(.78, .55, .09, 3, '#e9c55a', { z: 3, topc: '#f4dc8a' })] : [])];
  A.apiary = (lv) => [rect(.06, .06, .88, .88, '#b9d39a'), rect(.1, .6, .8, .3, '#e9b7c4'),
    ...[[.15, .15], [.45, .15], [.15, .4], ...(lv ? [[.45, .4], [.72, .15]] : [])].flatMap(([u, v]) => [box(u, v, .18, .16, 4, '#f3e6c4'), box(u, v, .18, .16, 3, '#e8c873', { z: 4, roof: { t: 'flat', c: '#f3f1ea' } })]),
    P('blooms', { u0: .1, v0: .6, u1: .9, v1: .9 }), P('bees', { u: .45, v: .45, r: .45 })];

  // ======================================================================================
  // money: bank interest and the stock exchange
  // ======================================================================================
  B('bank', 'shops', { stage: 2, cost: 6000, unique: true, name: N('Bank', 'Banka'), desc: N('Pays interest every minute on the gold in your treasury, up to a limit that grows with the town.', 'Kasandaki altına her dakika faiz öder; faizin işlediği tavan şehir büyüdükçe artar.'),
    lv: [{ jobs: 8, inc: 20, pw: 2 }, { jobs: 10, inc: 30, pw: 3, up: 9000 }] });
  B('stockex', 'shops', { stage: 4, size: 2, cost: 15000, unique: true, name: N('Stock Exchange', 'Borsa'), desc: N('Earns a lot on good days and loses on bad ones. The screen on the front shows how the day is going.', 'İyi günlerde çok kazandırır, kötü günlerde kaybettirir. Cephedeki ekran günün nasıl gittiğini gösterir.'),
    lv: [{ jobs: 16, inc: 40, pw: 5 }] });
  A.bank = (lv) => [rect(.06, .06, .88, .88, '#e3ddd0'), box(.14, .14, .72, .62, lv ? 26 : 20, '#efe9dc', { roof: { t: 'flat', c: '#cfc8ba' }, win: { r: lv ? 3 : 2, n: 2, m: 2 } }),
    P('cols', { u0: .18, u1: .82, v: .8, h: 14, n: 4 }), box(.14, .76, .72, .08, 2, '#d6d0c4', { z: 14, roof: { t: 'gable', h: 5, c: '#d6d0c4' } }), box(.4, .84, .2, .1, 1, '#cfc8ba')];
  A.stockex = () => [rect(.04, .04, 1.92, 1.92, '#ddd6c6'), box(.15, .15, 1.6, 1.3, 34, '#3f4a57', { roof: { t: 'flat', c: '#2f3842' }, win: { r: 6, n: 5, m: 4 } }),
    box(.15, 1.45, 1.6, .3, 10, '#e9e4d8', { roof: { t: 'flat', c: '#cfc8ba' }, door: 1 }), P('ticker', { u0: .2, u1: 1.7, v: 1.46, z: 24 }), P('flag', { u: 1.85, v: 1.85, z: 0, h: 22, c: '#5fd08a' })];

  const scale = () => (G.evScale ? G.evScale() : 1);
  function bankOf(st) { const b = st.blist.find((q) => q.id === 'bank'); return b && !(b.bt > 0) && b.road ? b : null; }
  const bankCap = (st, b) => Math.round(20000 * scale() * (b && b.lv ? 2 : 1));
  const BANK_RATE = 0.004; // per minute
  function bankInterest(st) { const b = bankOf(st); return b ? Math.max(0, Math.min(st.gold, bankCap(st, b))) * BANK_RATE : 0; }
  // the market moves once a day: a seeded number between −0.5 and +2.3 times the base
  function stockMult(day) { const st = S(); return -0.5 + 2.8 * LH.world.hash(day | 0, 13, ((st && st.seed) % 9973) + 5); }
  function stockOf(st) { const b = st.blist.find((q) => q.id === 'stockex'); return b && !(b.bt > 0) && b.road ? b : null; }
  const stockBase = () => 180 * scale();
  G.hooks.inc.push((st) => (st.demo ? null : { k: t('bankInc'), v: bankInterest(st) }));
  G.hooks.inc.push((st) => (st.demo || !stockOf(st) ? null : { k: t('stockInc'), v: stockBase() * stockMult(st.day) }));

  // ======================================================================================
  // golf course and the Golf Club set, animal shelter, Tree of Life
  // ======================================================================================
  B('golf', 'decor', { stage: 3, size: 3, cost: 7500, tour: 14, name: N('Golf Course', 'Golf Sahası'), desc: N('Fairways, a green with a flag and a clubhouse. Villas and mansions close by form the Golf Club set.', 'Çim yollar, bayraklı bir yeşil ve kulüp binası. Yakınındaki villa ve konaklarla Golf Kulübü setini oluşturur.'),
    lv: [{ upk: 40, wa: 4, hap: { r: 7, v: 9 } }] });
  B('shelter', 'services', { stage: 1, cost: 700, name: N('Animal Shelter', 'Hayvan Barınağı'), desc: N('Lost kittens you find on the map come to live here. The more cats, the happier the town.', 'Haritada bulduğun kayıp kediler burada yaşar. Kedi sayısı arttıkça şehir mutlulaşır.'),
    lv: [{ jobs: 3, upk: 10, hap: { r: 4, v: 5 } }] });
  B('lifetree', 'decor', { stage: 4, size: 2, cost: 30000, btime: 120, tour: 40, tab: 'landmark', unique: true, perk: { happy: 3 }, name: N('Tree of Life', 'Hayat Ağacı'),
    desc: N('A giant tree whose crown follows the seasons, hung with lanterns that glow at night. The whole city +3 happiness.', 'Tacı mevsimlerle renk değiştiren, geceleri fenerleri parlayan dev bir ağaç. Bütün şehre +3 mutluluk.'),
    lv: [{ hap: { r: 10, v: 12 } }] });
  A.golf = () => [rect(.04, .04, 2.92, 2.92, '#9fca7a'), flatPoly([[.3, 2.5], [.7, 2.7], [2.6, .7], [2.3, .35]], '#b6dc8f'),
    P('disc', { u: 2.25, v: .75, r: .32, c: '#c4e6a0' }), P('flag', { u: 2.28, v: .72, z: 0, h: 12, c: '#e5484d' }), rect(1.3, 1.6, .45, .3, '#ecdcae'), rect(1.9, 1.15, .3, .25, '#ecdcae'),
    P('disc', { u: .7, v: 1.1, r: .35, c: '#7fb8c8' }), tree(.25, .3, .6), tree(.6, .25, .55, 'pine'), tree(2.7, 2.6, .6), tree(1.5, 2.75, .5), tree(2.75, 1.7, .55, 'pine'),
    box(.2, 2.25, .7, .55, 12, '#efe5d3', { roof: { t: 'gable', h: 8, c: '#5f8b5b' }, win: { r: 1, n: 2, m: 1 }, door: 1 }), box(1.05, 2.4, .22, .14, 4, '#f3f1ea', { roof: { t: 'flat', c: '#86b07a' } }),
    P('figure', { u: 1.6, v: 1.25, z: 0, c: '#7ea6c9' }), P('figure', { u: 2.0, v: .95, z: 0, c: '#e58f7a' })];
  function flatPoly(pts, c) { return { k: 'flat', pts, c }; }
  A.shelter = () => [rect(.06, .06, .88, .88, '#c9dca8'), box(.1, .12, .5, .45, 11, '#efe1c6', { roof: { t: 'gable', h: 8, c: '#c98a6a' }, win: { r: 1, n: 1, m: 1 }, door: 1 }),
    box(.7, .15, .2, .18, 5, '#b38b62', { roof: { t: 'gable', h: 4, c: '#8a5a48' } }), box(.08, .62, .84, .03, 3, '#f3f1ea'), box(.08, .9, .84, .03, 3, '#f3f1ea'),
    P('cats', { u0: .12, v0: .66, u1: .9, v1: .88 }), cyl(.82, .5, .05, 1, '#7ea6c9', { topc: '#86c0cf' })];
  A.lifetree = () => [rect(.04, .04, 1.92, 1.92, '#a6cc86'), P('disc', { u: 1, v: 1, r: .8, c: '#b8d79a' }), P('path', { pts: [[.9, 1.6], [1.1, 1.6], [1.1, 1.98], [.9, 1.98]] }),
    P('benchp', { u: .4, v: 1.5 }), P('benchp', { u: 1.5, v: .4 }), P('lifetree', { u: 1, v: 1 })];

  if (LH.SETS && !LH.SETS.some((s) => s.id === 'golfclub')) LH.SETS.push({ id: 'golfclub', e: '⛳', r: 6, g: [['golf'], ['villa', 'konak']], bonus: { hap: 6, tour: 10 },
    name: N('Golf Club', 'Golf Kulübü'), desc: N('Villas and mansions near the golf course: +6 happiness, more tourists.', 'Golf sahasının yanındaki villa ve konaklar: +6 mutluluk, daha çok turist.') });

  // kittens found on the map move into the shelter
  const collect = G.collectFind;
  G.collectFind = function (f) {
    const r = collect.apply(this, arguments);
    const st = S();
    if (r && f.k === 'kitten' && st.blist.some((b) => b.id === 'shelter' && !(b.bt > 0))) {
      const x = X(); x.cats = Math.min(40, (x.cats || 0) + 1);
      st.gold += 20; r.gold += 20;
      if (UI.toast) setTimeout(() => UI.toast(`🐱 ${t('catHome', { n: x.cats })}`, 'good', 2600), 900);
    }
    return r;
  };
  G.hooks.hap.push((st) => { const n = (st.x && st.x.cats) || 0; return n && st.blist.some((b) => b.id === 'shelter' && !(b.bt > 0)) ? { k: t('catsH'), v: Math.min(5, Math.floor(n / 3) + 1) } : null; });

  // ======================================================================================
  // info panel lines
  // ======================================================================================
  UI.infoHooks.push((b, def, building) => {
    if (building) return '';
    const st = S(), sign = (v) => (v >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(v)));
    if (b.id === 'bank') {
      return `<div class="status ok" style="margin-bottom:12px">🏦 ${t('bankLine', { v: fmt(Math.round(bankInterest(st))), cap: fmt(bankCap(st, b)) })}</div>`;
    }
    if (b.id === 'stockex') {
      const days = []; for (let d = st.day - 6; d <= st.day; d++) days.push(d >= 1 ? stockMult(d) : null);
      const m = stockMult(st.day), v = stockBase() * m;
      return `<div class="status ${m >= 1 ? 'ok' : m >= 0 ? 'warn' : 'bad'}" style="margin-bottom:8px">${m >= 1 ? '📈' : '📉'} ${t('stockLine', { v: sign(v) })}</div>
        <div class="stock-days">${days.map((q) => (q == null ? '<span class="none"></span>' : `<span class="${q >= 1 ? 'up' : q >= 0 ? 'flat' : 'down'}" style="height:${Math.round(6 + Math.max(0, q + 0.5) * 12)}px"></span>`)).join('')}</div>`;
    }
    if (b.id === 'apiary') return `<div class="status ok" style="margin-bottom:12px">🐝 ${t('beeLine', { p: Math.round((flowersNear(b) - 1) * 100) })}</div>`;
    if (b.id === 'shelter') return `<div class="status ok" style="margin-bottom:12px">🐱 ${t('shelterLine', { n: (st.x && st.x.cats) || 0 })}</div>`;
    return '';
  });
  LH.places = { stockToday: () => (S() ? stockMult(S().day) : 1), bankInterest: () => (S() ? bankInterest(S()) : 0) };

  LH.addStrings('en', {
    onlyStone: 'Only on rocky ground', bankInc: 'Bank interest', stockInc: 'Stock exchange', catsH: 'Shelter cats',
    catHome: 'The kitten moved into the shelter · {n} cats', bankLine: 'Interest +{v}/min · on up to {cap} gold',
    stockLine: 'Today {v}/min', beeLine: 'Flowers nearby: honey +{p}%', shelterLine: '{n} cats live here. Find lost kittens on the map to bring more.',
  });
  LH.addStrings('tr', {
    onlyStone: 'Sadece kayalık zemine', bankInc: 'Banka faizi', stockInc: 'Borsa', catsH: 'Barınak kedileri',
    catHome: 'Yavru kedi barınağa yerleşti · {n} kedi', bankLine: 'Faiz +{v}/dk · en çok {cap} altın üzerinden',
    stockLine: 'Bugün {v}/dk', beeLine: 'Yakındaki çiçekler: bal +%{p}', shelterLine: 'Burada {n} kedi yaşıyor. Haritada kayıp yavru kedi buldukça çoğalırlar.',
  });
})();
