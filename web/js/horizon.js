/* Little Horizon — the long game (v5): two stages after Metropolis (Megacity, Horizon City) with their buildings
   and landmarks, a second and third research tier, tougher stage gates, the endless city level and its goals.
   Loaded after art.js (it draws with LH.ART_KIT). Pacing rules live in game.js: G.costOf, G.addXP, G.levelPerks. */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });
  const D = LH.DEF_LIST;
  function B(id, cat, o) { o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const LM = (o) => Object.assign(o, { tab: 'landmark', unique: true, size: 2 });
  const { box, cyl, rect, tree, P, C } = LH.ART_KIT;
  const A = LH.ART;

  // ---------- stage 5 · Megacity ----------
  B('ecotower', 'homes', { stage: 5, cost: 16000, name: N('Vertical Forest', 'Dikey Orman'), desc: N('A tower wrapped in gardens. Every balcony grows a tree.', 'Bahçelere sarılmış bir kule. Her balkonda bir ağaç büyür.'),
    lv: [{ pop: 320, pw: 12, wa: 10, hap: { r: 2, v: 3 } }, { pop: 440, pw: 14, wa: 12, up: 20000, hap: { r: 2, v: 4 } }, { pop: 580, pw: 16, wa: 14, up: 32000, hap: { r: 3, v: 4 } }] });
  B('reservoir', 'utilities', { stage: 5, size: 2, cost: 14000, name: N('Reservoir', 'Baraj Gölü'), desc: N('A calm basin of fresh water for a huge city.', 'Koca bir şehre yetecek sakin bir tatlı su havzası.'),
    lv: [{ waS: 600, upk: 120, hap: { r: 3, v: 2 } }] });
  B('tidal', 'utilities', { tab: 'water', stage: 5, cost: 9000, onWater: true, noRoad: true, name: N('Tidal Plant', 'Gelgit Santrali'), desc: N('Turbines under the waves, clean power day and night.', 'Dalgaların altında türbinler; gece gündüz temiz enerji.'),
    lv: [{ pwS: 220, upk: 70 }, { pwS: 320, upk: 85, up: 11000 }] });
  B('metro', 'services', { stage: 5, cost: 7000, svc: 'transit', name: N('Metro Station', 'Metro İstasyonu'), desc: N('Trains under the streets. Happier commutes.', 'Sokakların altında trenler. Daha keyifli yolculuklar.'),
    lv: [{ jobs: 12, upk: 60, pw: 6, hap: { r: 8, v: 8 } }] });
  B('observatory', 'services', { stage: 5, cost: 12000, svc: 'culture', rp: 12, name: N('Observatory', 'Gözlemevi'), desc: N('Stars, comets and +12 research points a minute.', 'Yıldızlar, kuyruklu yıldızlar ve dakikada +12 araştırma puanı.'),
    lv: [{ jobs: 8, upk: 90, pw: 4, hap: { r: 5, v: 6 } }] });
  B('stadium', 'services', { stage: 5, size: 2, cost: 22000, svc: 'sports', tour: 25, name: N('Stadium', 'Stadyum'), desc: N('Match days fill the whole city with noise.', 'Maç günleri bütün şehri coşturur.'),
    lv: [{ jobs: 30, upk: 220, pw: 12, wa: 8, hap: { r: 10, v: 12 } }] });
  B('airport', 'shops', { stage: 5, size: 2, cost: 30000, tour: 40, name: N('Airport', 'Havalimanı'), desc: N('Small runway, big world. Brings tourists.', 'Küçük pist, koca dünya. Turist getirir.'),
    lv: [{ jobs: 70, inc: 2000, pw: 16, wa: 6, pol: { r: 3, v: 4 } }, { jobs: 90, inc: 2800, pw: 20, wa: 8, up: 36000, pol: { r: 3, v: 4 } }] });
  B('crystaldome', 'decor', LM({ stage: 5, cost: 80000, btime: 180, tour: 120, perk: { happy: 2, tour: 1.1 }, name: N('Crystal Dome', 'Kristal Sera'),
    desc: N('A glass palace of palms. +2 happiness everywhere, tourism +10%.', 'Palmiyelerle dolu bir cam saray. Her yerde +2 mutluluk, turizm +%10.'), lv: [{ hap: { r: 9, v: 14 } }] }));

  // ---------- stage 6 · Horizon City ----------
  B('skygarden', 'homes', { stage: 6, size: 2, cost: 60000, name: N('Sky Garden Towers', 'Gökyüzü Bahçesi'), desc: N('Twin towers joined by a garden bridge in the clouds.', 'Bulutlardaki bir bahçe köprüsüyle bağlanan ikiz kuleler.'),
    lv: [{ pop: 1200, pw: 40, wa: 36, hap: { r: 3, v: 4 } }, { pop: 1650, pw: 50, wa: 44, up: 80000, hap: { r: 3, v: 5 } }] });
  B('convention', 'shops', { stage: 6, size: 2, cost: 48000, tour: 30, name: N('Convention Center', 'Kongre Merkezi'), desc: N('Fairs, concerts and conferences all year.', 'Yıl boyu fuarlar, konserler ve kongreler.'),
    lv: [{ jobs: 110, inc: 3400, pw: 20, wa: 8, hap: { r: 3, v: 3 } }, { jobs: 140, inc: 4600, pw: 24, wa: 10, up: 60000, hap: { r: 3, v: 4 } }] });
  B('balloonport', 'shops', { stage: 6, cost: 22000, tour: 45, name: N('Balloon Port', 'Balon Limanı'), desc: N('Hot-air balloons float over the rooftops.', 'Sıcak hava balonları çatıların üstünde süzülür.'),
    lv: [{ jobs: 10, inc: 1200, hap: { r: 4, v: 6 } }] });
  B('botanic', 'nature', { stage: 6, size: 2, cost: 30000, tour: 30, name: N('Botanical Garden', 'Botanik Bahçesi'), desc: N('A glasshouse and a thousand flowers.', 'Bir cam ev ve bin çeşit çiçek.'),
    lv: [{ upk: 80, hap: { r: 9, v: 14 } }] });
  B('fusion', 'utilities', { stage: 6, size: 2, cost: 55000, name: N('Fusion Plant', 'Füzyon Santrali'), desc: N('A small star in a ring. Power for everyone.', 'Bir halkanın içinde küçük bir yıldız. Herkese yetecek enerji.'),
    lv: [{ pwS: 1000, upk: 300 }] });
  B('horizonarch', 'decor', LM({ stage: 6, cost: 200000, btime: 240, tour: 160, perk: { shop: 1.15, happy: 3 }, name: N('Horizon Arch', 'Ufuk Kemeri'),
    desc: N('The gate to your horizon. Shops +15%, +3 happiness everywhere.', 'Ufkuna açılan kapı. Dükkanlar +%15, her yerde +3 mutluluk.'), lv: [{ hap: { r: 10, v: 16 } }] }));

  // ---------- art ----------
  A.ecotower = (lv) => {
    const h = [110, 135, 160][lv];
    const p = [box(.2, .2, .6, .6, h, '#e9e4d8', { roof: { t: 'flat', c: '#9cc28a' }, win: { r: [10, 12, 14][lv], n: 3, m: 3, tight: 1 }, door: 1 })];
    for (let z = 14, i = 0; z < h - 6; z += 18, i++) {
      p.push(box(.12, .3 + (i % 2) * .22, .1, .22, 4, '#7f9f6a', { z, roof: { t: 'flat', c: '#8fbf72' } }));
      p.push(box(.3 + ((i + 1) % 2) * .22, .82, .22, .1, 4, '#7f9f6a', { z, roof: { t: 'flat', c: '#8fbf72' } }));
    }
    p.push(tree(.5, .5, .42, 'oak', { z: h }));
    return p;
  };
  A.reservoir = () => [rect(.04, .04, 1.92, 1.92, '#cfc6b0'), P('disc', { u: 1, v: .95, r: .78, c: '#7fbccc' }),
    box(1.45, 1.5, .4, .35, 10, '#e9eef0', { roof: { t: 'flat', c: '#5f97c9' }, win: { r: 1, n: 1, m: 1 }, door: 1 }), tree(.25, 1.75, .55), tree(1.8, .25, .55), P('reeds', { u: .35, v: .4 })];
  A.tidal = (lv) => [P('ripple', { u: .5, v: .5, r: .45 }), box(.12, .35, .76, .3, 6, '#9aa6ae', { roof: { t: 'flat', c: '#cfd8dc' } }),
    box(.28, .38, .26, .24, 10, '#e9eef0', { z: 6, roof: { t: 'flat', c: '#5fb3c4' }, win: { r: 1, n: 1, m: 1 } }), P('blades', { u: .72, v: .55, z: 14, r: lv ? 16 : 12 }),
    ...(lv ? [P('blades', { u: .25, v: .7, z: 12, r: 10 })] : [])];
  A.metro = () => [rect(.05, .05, .9, .9, C.stone), box(.18, .25, .6, .45, 10, '#bcd2de', { roof: { t: 'gable', h: 6, c: '#5f97c9' }, door: 1, win: { r: 1, n: 2, m: 1 } }),
    box(.8, .78, .06, .06, 18, '#5f97c9'), box(.75, .73, .16, .16, 7, '#e2685a', { z: 18, roof: { t: 'flat', c: '#f3f1ea' } }), P('benchp', { u: .3, v: .85 })];
  A.observatory = () => [rect(.05, .05, .9, .9, '#d8d2c2'), box(.18, .18, .64, .64, 16, '#e7e2d6', { roof: { t: 'flat', c: '#d6d0c4' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    cyl(.5, .5, .27, 8, '#f3f1ea', { z: 16, top: 13, topc: '#e3e8ec' }), box(.47, .3, .06, .2, 2, '#4f6782', { z: 28 }), P('scope', { u: .85, v: .85 })];
  A.stadium = () => [rect(.04, .04, 1.92, 1.92, '#d6d0c4'), rect(.42, .45, 1.16, 1.1, '#8fbf72'), P('lines', { u0: .5, u1: 1.5, v0: .52, v1: 1.48, n: 2, c: '#f3f1ea' }),
    box(.1, .1, 1.8, .32, 22, '#efe9dc', { roof: { t: 'flat', c: '#e58f7a' }, stripe: '#e2685a' }),
    box(.1, .42, .3, 1.16, 16, '#e9e3d4', { roof: { t: 'flat', c: '#d9d2c1' } }), box(1.6, .42, .3, 1.16, 16, '#e9e3d4', { roof: { t: 'flat', c: '#d9d2c1' } }),
    box(.12, .12, .05, .05, 46, C.steel), box(1.83, .12, .05, .05, 46, C.steel),
    box(.1, 1.58, 1.8, .32, 10, '#efe9dc', { roof: { t: 'flat', c: '#d9d2c1' } }), P('flag', { u: 1, v: .12, z: 22, h: 14, c: '#5f97c9' })];
  A.airport = (lv) => [rect(.02, .02, 1.96, 1.96, '#bdbab2'), rect(.1, 1.25, 1.8, .45, '#8f9396'), P('lines', { u0: .2, u1: 1.8, v0: 1.44, v1: 1.5, n: 7, c: '#f3f1ea' }),
    box(.1, .15, 1.0, .6, 18, '#d4e2ea', { roof: { t: 'flat', c: '#e9eef0' }, win: { r: 1, n: 5, m: 2 }, door: 1, stripe: '#5f97c9' }),
    cyl(1.55, .4, .14, 34, '#e9eef0'), box(1.43, .28, .24, .24, 8, '#a9c3d1', { z: 34, roof: { t: 'flat', c: '#4f6782' } }),
    box(.55, 1.0, .6, .1, 4, C.white, { z: 1, roof: { t: 'flat', c: '#f3f1ea' } }), box(.78, .82, .14, .46, 1.5, '#e2685a', { z: 3, roof: { t: 'flat', c: '#e2685a' } }),
    ...(lv ? [box(1.25, .95, .5, .1, 4, C.white, { z: 1, roof: { t: 'flat', c: '#f3f1ea' } }), box(1.43, .78, .12, .42, 1.5, '#5f97c9', { z: 3, roof: { t: 'flat', c: '#5f97c9' } })] : [])];
  A.crystaldome = () => [rect(.05, .05, 1.9, 1.9, C.stone), P('path', { pts: [[.9, 1.4], [1.1, 1.4], [1.1, 1.95], [.9, 1.95]] }),
    cyl(1, .95, .78, 26, '#cfe8ef', { bands: '#bfe0ea', top: 34, topc: '#e3f3f7' }), tree(.7, .75, .45, 'palm', { z: 2 }), P('spire', { u: 1, v: .95, z: 60, h: 18 }),
    tree(.22, .22, .5), tree(1.8, .25, .5), tree(.22, 1.78, .5), tree(1.8, 1.78, .5), P('blooms', { u0: 1.3, u1: 1.9, v0: 1.5, v1: 1.9 }), P('lights', { u0: .2, u1: 1.8, v: 1.9, z: 10 })];
  A.skygarden = (lv) => {
    const a = lv ? 150 : 124, b = lv ? 170 : 142;
    return [rect(.05, .05, 1.9, 1.9, C.lawn), P('blooms', { u0: .2, u1: .8, v0: .2, v1: .8 }),
      box(.15, 1.1, .7, .7, a, '#e3e8e4', { roof: { t: 'flat', c: '#9cc28a' }, win: { r: 13, n: 3, m: 3, tight: 1 }, door: 1 }), tree(.5, 1.45, .5, 'oak', { z: a }),
      box(.7, .7, .55, .55, 8, '#bcd2de', { z: a - 34, roof: { t: 'flat', c: '#8fbf72' } }), tree(.97, .97, .38, 'oak', { z: a - 26 }),
      box(1.1, .15, .7, .7, b, '#dbe3e0', { roof: { t: 'flat', c: '#9cc28a' }, win: { r: 15, n: 3, m: 3, tight: 1 }, door: 1 }), tree(1.45, .5, .5, 'oak', { z: b }),
      ...(lv ? [P('spire', { u: 1.45, v: .5, z: b + 10, h: 22 })] : [])];
  };
  A.convention = (lv) => [rect(.05, 1.45, 1.9, .5, C.stone), box(.12, .15, 1.76, 1.25, lv ? 30 : 24, '#e9eef0', { roof: { t: 'flat', c: '#cfe0e6' }, win: { r: 2, n: 6, m: 4 }, door: 1, band: 1 }),
    cyl(1, .75, .45, 4, '#bcd2de', { z: lv ? 30 : 24, top: 16, topc: '#a9c3d1' }), P('flag', { u: .4, v: 1.75, h: 22, c: '#e2685a' }), P('flag', { u: 1, v: 1.8, h: 24, c: '#e8c873' }), P('flag', { u: 1.6, v: 1.75, h: 22, c: '#5f97c9' })];
  const balloon = (u, v, z, c) => [box(u - .05, v - .05, .1, .1, 3, '#a8865f', { z, roof: { t: 'flat', c: '#8a6a4c' } }), cyl(u, v, .17, 14, c, { z: z + 8, top: 9, topc: c, bands: '#f3f1ea' })];
  A.balloonport = () => [rect(.04, .04, .92, .92, C.lawn), box(.08, .08, .32, .26, 9, '#efe2cc', { roof: { t: 'gable', h: 5, c: '#c98a6a' }, door: 1 }),
    ...balloon(.7, .3, 30, '#e58f7a'), ...balloon(.3, .72, 46, '#e8c873'), ...balloon(.72, .75, 0, '#7ea6c9')];
  A.botanic = () => [rect(.04, .04, 1.92, 1.92, C.lawn), P('path', { pts: [[.9, 1.2], [1.1, 1.2], [1.1, 1.96], [.9, 1.96]] }),
    cyl(1, .8, .55, 18, '#d4ebe4', { bands: '#bfe0d6', top: 20, topc: '#e3f3ef' }), tree(.25, .25, .55, 'cherry'), tree(1.75, .3, .5),
    P('blooms', { u0: .15, u1: .8, v0: 1.3, v1: 1.85 }), P('blooms', { u0: 1.2, u1: 1.85, v0: 1.3, v1: 1.85 }), tree(1.8, 1.2, .45, 'willow'), P('disc', { u: .35, v: 1.0, r: .18, c: C.water })];
  A.fusion = () => [rect(.04, .04, 1.92, 1.92, '#cbc6ba'), box(.1, .1, .6, .45, 14, '#e9eef0', { roof: { t: 'flat', c: '#9fb6c4' }, win: { r: 1, n: 2, m: 2 }, door: 1 }),
    cyl(1.1, 1.05, .72, 16, '#dfe3e5', { bands: '#c9ced1' }), cyl(1.1, 1.05, .34, 6, '#bfe6f2', { z: 16, top: 4, topc: '#e8f7fb' }), box(1.65, .15, .2, .2, 30, '#d6d0c4', { roof: { t: 'flat' } })];
  A.horizonarch = () => [rect(.05, .05, 1.9, 1.9, C.stone), P('path', { pts: [[.75, .1], [1.25, .1], [1.25, 1.9], [.75, 1.9]] }),
    box(.25, .85, .32, .32, 92, '#f3efe4', { roof: { t: 'flat' } }), box(1.43, .85, .32, .32, 92, '#f3efe4', { roof: { t: 'flat' } }),
    box(.25, .85, 1.5, .32, 16, '#efe7d6', { z: 92, roof: { t: 'flat', c: '#e8c873' }, stripe: '#e8c873' }), cyl(1, 1.01, .14, 3, '#f2d06b', { z: 108, top: 6, topc: '#f6dc84' }),
    tree(.3, .3, .5), tree(1.7, .3, .5), tree(.3, 1.7, .5), tree(1.7, 1.7, .5), P('lights', { u0: .3, u1: 1.7, v: 1.5, z: 8 })];

  // ---------- research tiers 2 and 3 (wait for their stage) ----------
  const TT = (stage, id, cost, name, desc) => LH.TECH.push({ id, stage, cost, name, desc });
  TT(2, 'upkeep', 300, N('Lean Council', 'Verimli Belediye'), N('Building upkeep −15%.', 'Bina giderleri −%15.'));
  TT(2, 'growth', 350, N('Newcomer Welcome', 'Göç Teşviki'), N('The population grows 30% faster.', 'Nüfus %30 daha hızlı artar.'));
  TT(3, 'massprod', 600, N('Mass Production', 'Seri Üretim'), N('Each extra copy of a building gets dearer 40% more slowly.', 'Aynı binanın her yeni kopyası %40 daha yavaş pahalanır.'));
  TT(3, 'offline', 600, N('Night Shift', 'Gece Vardiyası'), N('Earnings while you are away 15% → 25%.', 'Sen yokken kazanç %15 → %25.'));
  TT(3, 'shops2', 700, N('Shopkeeper Loans', 'Esnaf Kredisi'), N('Shops +10% income.', 'Dükkanlar +%10 gelir.'));
  TT(3, 'industry2', 800, N('Automation', 'Otomasyon'), N('Industry +12% income.', 'Sanayi +%12 gelir.'));
  TT(3, 'land', 900, N('Land Registry', 'Tapu Reformu'), N('New territories cost 20% less.', 'Yeni araziler %20 daha ucuz.'));
  TT(4, 'research2', 1400, N('Science Fund', 'Bilim Fonu'), N('Research points +25%.', 'Araştırma puanı +%25.'));
  TT(4, 'tour2', 1500, N('Culture Routes', 'Kültür Rotaları'), N('Tourists +20%.', 'Turistler +%20.'));
  TT(4, 'power2', 1600, N('Superconductors', 'Süperiletken Hatlar'), N('Power supply +15%.', 'Enerji arzı +%15.'));
  TT(4, 'happy2', 2000, N('Happy Streets', 'Mutlu Sokaklar'), N('Homes +3 happiness.', 'Evler +3 mutluluk.'));
  TT(5, 'export2', 3000, N('Container Line', 'Konteyner Hattı'), N('Processed goods +15%.', 'İşlenmiş mallar +%15.'));
  TT(5, 'fastbuild2', 3200, N('Modular Building', 'Modüler İnşaat'), N('Construction another 30% faster.', 'İnşaatlar %30 daha hızlı.'));
  TT(5, 'tax2', 3500, N('Digital Tax Office', 'Dijital Vergi Dairesi'), N('Tax income +10%.', 'Vergi geliri +%10.'));
  TT(6, 'fame', 5000, N('City Brand', 'Şehir Markası'), N('City XP +20%.', 'Şehir puanı +%20.'));

  // ---------- tougher stage gates: each stage asks for its landmark and some science ----------
  const mis = (id) => LH.MISSIONS.find((m) => m.id === id);
  ['x1a', 'x2a', 'x3a', 'x3c', 'x4a', 'm4c'].forEach((id) => { const m = mis(id); if (m) m.req = true; });
  const MS = (stage, id, req, g, title, reward) => LH.MISSIONS.push(Object.assign({ stage, req, title }, g, { of: g.id, id, reward }));
  MS(2, 'h2a', true, { t: 'research', n: 1 }, N('Finish your first research', 'İlk araştırmanı bitir'), { gold: 1200 });
  MS(4, 'h4a', true, { t: 'research', n: 10 }, N('Complete 10 researches', '10 araştırma tamamla'), { gold: 10000 });
  MS(4, 'h4c', false, { t: 'lvl', n: 20 }, N('Reach city level 20', 'Şehir seviyesi 20 ol'), { gold: 8000 });
  MS(5, 'h5a', false, { t: 'pop', n: 30000 }, N('Reach a population of 30,000', '30.000 nüfusa ulaş'), { gold: 25000 });
  MS(5, 'h5b', true, { t: 'count', id: 'crystaldome', n: 1 }, N('Build the Crystal Dome', 'Kristal Serayı inşa et'), { gold: 40000 });
  MS(5, 'h5c', true, { t: 'research', n: 17 }, N('Complete 17 researches', '17 araştırma tamamla'), { gold: 25000 });
  MS(5, 'h5d', true, { t: 'count', id: 'stadium', n: 1 }, N('Build a stadium', 'Bir stadyum yap'), { gold: 12000 });
  MS(5, 'h5e', false, { t: 'count', id: 'airport', n: 1 }, N('Open an airport', 'Bir havalimanı aç'), { gold: 15000 });
  MS(5, 'h5f', false, { t: 'count', id: 'ecotower', n: 3 }, N('Grow 3 vertical forests', '3 dikey orman yükselt'), { gold: 15000 });
  MS(5, 'h5g', false, { t: 'count', id: 'observatory', n: 1 }, N('Open an observatory', 'Bir gözlemevi aç'), { gold: 8000 });
  MS(5, 'h5h', false, { t: 'income', n: 60000 }, N('Earn 60,000 gold per minute', 'Dakikada 60.000 altın kazan'), { gold: 30000 });
  MS(5, 'h5i', false, { t: 'tourists', n: 800 }, N('Welcome 800 tourists', '800 turisti ağırla'), { gold: 20000 });
  MS(5, 'h5j', false, { t: 'plots', n: 20 }, N('Own 20 territories', '20 araziye sahip ol'), { gold: 25000 });
  MS(5, 'h5k', false, { t: 'count', id: 'metro', n: 4 }, N('Open 4 metro stations', '4 metro istasyonu aç'), { gold: 12000 });
  MS(5, 'h5l', false, { t: 'lvl', n: 35 }, N('Reach city level 35', 'Şehir seviyesi 35 ol'), { gold: 20000 });
  MS(6, 'h6a', false, { t: 'pop', n: 75000 }, N('Reach a population of 75,000', '75.000 nüfusa ulaş'), { gold: 60000 });
  MS(6, 'h6b', false, { t: 'count', id: 'horizonarch', n: 1 }, N('Raise the Horizon Arch', 'Ufuk Kemerini yükselt'), { gold: 100000 });
  MS(6, 'h6c', false, { t: 'count', id: 'skygarden', n: 2 }, N('Build 2 Sky Garden Towers', '2 Gökyüzü Bahçesi yap'), { gold: 50000 });
  MS(6, 'h6d', false, { t: 'count', id: 'convention', n: 1 }, N('Open a convention center', 'Bir kongre merkezi aç'), { gold: 40000 });
  MS(6, 'h6e', false, { t: 'count', id: 'balloonport', n: 2 }, N('Fly balloons from 2 ports', '2 balon limanından balon uçur'), { gold: 30000 });
  MS(6, 'h6f', false, { t: 'count', id: 'botanic', n: 1 }, N('Plant a botanical garden', 'Bir botanik bahçesi kur'), { gold: 30000 });
  MS(6, 'h6g', false, { t: 'count', id: 'fusion', n: 1 }, N('Light up a fusion plant', 'Bir füzyon santrali çalıştır'), { gold: 40000 });
  MS(6, 'h6h', false, { t: 'research', n: 25 }, N('Discover everything: 25 researches', 'Her şeyi keşfet: 25 araştırma'), { gold: 80000 });
  MS(6, 'h6i', false, { t: 'lvl', n: 50 }, N('Reach city level 50', 'Şehir seviyesi 50 ol'), { gold: 80000 });
  MS(6, 'h6j', false, { t: 'pop', n: 100000 }, N('Reach a population of 100,000', '100.000 nüfusa ulaş'), { gold: 150000 });
  MS(6, 'h6k', false, { t: 'tourists', n: 2000 }, N('Welcome 2,000 tourists', '2.000 turisti ağırla'), { gold: 60000 });

  const AC = (id, icon, g, title, reward) => LH.ACHIEVEMENTS.push(Object.assign({ icon, title }, g, { of: g.id, id, reward }));
  [[25000, 40000], [50000, 80000], [100000, 200000]].forEach(([n, r]) => AC('pop' + n, 'person', { t: 'pop', n }, N(`Population ${n.toLocaleString('en-US')}`, `${n.toLocaleString('tr-TR')} nüfus`), { gold: r }));
  AC('mega', 'star', { t: 'stage', n: 5 }, N('Become a Megacity', 'Megakent ol'), { gold: 30000 });
  AC('horizon', 'trophy', { t: 'stage', n: 6 }, N('Become a Horizon City', 'Ufuk Şehri ol'), { gold: 100000 });
  [[10, 2000], [25, 10000], [50, 50000], [75, 120000], [100, 300000]].forEach(([n, r]) => AC('lvl' + n, 'up', { t: 'lvl', n }, N(`City level ${n}`, `Şehir seviyesi ${n}`), { gold: r }));
  AC('lm6', 'star', { t: 'tab', tab: 'landmark', n: 6 }, N('Every landmark: all six', 'Bütün simge yapılar: altısı da'), { gold: 100000 });
  [[18, 30000], [25, 80000]].forEach(([n, r]) => AC('tech' + n, 'key', { t: 'research', n }, N(`Scholar: ${n} researches`, `Bilgin: ${n} araştırma`), { gold: r }));
  [[60, 40000], [100, 150000]].forEach(([n, r]) => AC('land' + n, 'map', { t: 'plots', n }, N(`Explorer: ${n} territories`, `Kâşif: ${n} arazi`), { gold: r }));
  [[1000, 20000], [3000, 80000]].forEach(([n, r]) => AC('bld' + n, 'cube', { t: 'buildings', n }, N(`Master builder: ${n} buildings`, `Usta inşaatçı: ${n} bina`), { gold: r }));
  [[100000000, 200000]].forEach(([n, r]) => AC('rich' + n, 'coin', { t: 'earned', n }, N(`Tycoon: earn ${n.toLocaleString('en-US')}`, `Kodaman: ${n.toLocaleString('tr-TR')} kazan`), { gold: r }));
  [[100, 10000], [365, 50000]].forEach(([n, r]) => AC('days' + n, 'moon', { t: 'days', n }, N(`${n} days of history`, `${n} günlük tarih`), { gold: r }));

  // ---------- story: what comes after Metropolis ----------
  const ST = (who, stage, text, g, title, gold) => LH.STORY.push({ who, stage, text, g, title, reward: { gold } });
  ST('can', 5, N('The sky is full of questions. Give me an observatory and I will answer some of them.', 'Gökyüzü sorularla dolu. Bana bir gözlemevi verin, birkaçını cevaplayayım.'),
    { t: 'count', id: 'observatory', n: 1 }, N('Open an observatory', 'Bir gözlemevi aç'), 12000);
  ST('riza', 5, N('My grandson wants to be a pilot! A city like ours deserves an airport.', 'Torunum pilot olmak istiyor! Bizim gibi bir şehir bir havalimanını hak eder.'),
    { t: 'count', id: 'airport', n: 1 }, N('Open an airport', 'Bir havalimanı aç'), 20000);
  ST('defne', 5, N('Glass and light, palms in winter: let us build the Crystal Dome.', 'Cam ve ışık, kışın palmiyeler: hadi Kristal Serayı yapalım.'),
    { t: 'count', id: 'crystaldome', n: 1 }, N('Build the Crystal Dome', 'Kristal Serayı inşa et'), 25000);
  ST('ayten', 6, N('From one farm to a thousand flowers. A botanical garden would make me cry with joy.', 'Bir çiftlikten bin çeşit çiçeğe. Bir botanik bahçesi beni sevinçten ağlatır.'),
    { t: 'count', id: 'botanic', n: 1 }, N('Plant a botanical garden', 'Bir botanik bahçesi kur'), 30000);
  ST('muhtar', 6, N('There were two houses and a well here once. Let us raise an arch where the sun sets.', 'Bir zamanlar burada iki ev ve bir kuyu vardı. Güneşin battığı yere bir kemer dikelim.'),
    { t: 'count', id: 'horizonarch', n: 1 }, N('Raise the Horizon Arch', 'Ufuk Kemerini yükselt'), 60000);
  ST('muhtar', 6, N('A hundred thousand people. And still, every evening, the same horizon. Thank you, mayor.', 'Yüz bin insan. Ve hâlâ her akşam aynı ufuk. Teşekkürler, başkanım.'),
    { t: 'pop', n: 100000 }, N('Reach 100,000 residents', '100.000 nüfusa ulaş'), 100000);

  // ---------- strings ----------
  LH.addStrings('en', {
    cityLevel: 'City level', lvlShort: 'Lv', levelUp: 'City level {n}!', xpLeft: '{n} XP to the next level',
    lvlPerks: 'Level bonuses', perkInc: 'All income +{n}%', perkHap: 'Happiness +{n}', perkNext: 'Next bonus at level {n}',
    lvlHow: 'Everything you do earns city XP: building, upgrading, goals, festivals, requests and research. Every level pays gold; every 5 levels raise all income by 2%, every 10 levels add +1 happiness.',
    priceTip: 'Each new copy of the same building costs a little more. Mix it up, or upgrade what you have!', jLevel: 'The city reached level {n}',
  });
  LH.addStrings('tr', {
    cityLevel: 'Şehir seviyesi', lvlShort: 'Sv', levelUp: 'Şehir seviyesi {n}!', xpLeft: 'Sonraki seviyeye {n} puan',
    lvlPerks: 'Seviye bonusları', perkInc: 'Tüm gelir +%{n}', perkHap: 'Mutluluk +{n}', perkNext: 'Sonraki bonus {n}. seviyede',
    lvlHow: 'Yaptığın her şey şehir puanı kazandırır: inşa, geliştirme, görevler, festivaller, istekler ve araştırma. Her seviye altın verir; her 5 seviyede tüm gelir %2 artar, her 10 seviyede mutluluk +1 olur.',
    priceTip: 'Aynı binanın her yeni kopyası biraz daha pahalı. Farklı binalar dene ya da elindekileri geliştir!', jLevel: 'Şehir {n}. seviyeye ulaştı',
  });
})();
