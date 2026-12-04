/* Little Horizon — v6 "life" content. Loaded after ui.js, before main.js.
 *  - two-way events: every choice has a price or a gamble
 *  - voyages: boats sail from a pier to three faraway islands in real time and bring back gold and souvenirs
 *  - building stories: a changing line about the people inside every home, shop and workplace
 *  - city badges: twelve titles for the town, flown as flags at the city hall
 *  - seasonal dressing: snowmen and lit firs in winter, window flowers in spring, parasols in summer, pumpkins in autumn
 *  - three new maps (Snowy Fjord, Archipelago, Desert Oasis) and a weekly challenge with a fixed seed and a day limit
 *  - the Coast and Winter Tale cosmetic packs and the Supporter pack (one-time purchases)
 * State lives in `st.x` (saved with the city) and in the meta file (weekly record, cups). */
(function () {
  const LH = window.LH;
  const G = LH.game, UI = LH.ui, R = LH.render;
  const N = (en, tr) => ({ en, tr });
  const t = (k, v) => LH.t(k, v), L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const { ic, coin, sfx, haptic, hydrateIcons } = UI.kit;
  const S = () => LH.state;
  const X = () => { const s = S(); if (!s.x) s.x = {}; return s.x; };
  const hash = (a, b) => LH.world.hash(a | 0, b | 0, 977);

  // ======================================================================================
  // buildings: souvenirs, the weekly cup, the cosmetic packs and the supporter flag
  // ======================================================================================
  const D = LH.DEF_LIST;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; o.unlockHidden = true; D.push(o); LH.DEFS[id] = o; return o; }
  const { box, cyl, rect, tree, P, C } = LH.ART_KIT;
  const A = LH.ART;

  // souvenirs from voyages (per city)
  B('shellfountain', 'decor', { souvenir: true, cost: 300, name: N('Seashell Fountain', 'Deniz Kabuğu Çeşmesi'), desc: N('Brought back from Coral Island. Water runs over a giant shell.', 'Mercan Adası\'ndan getirildi. Su dev bir kabuğun üstünden akar.'), lv: [{ hap: { r: 3, v: 6 } }] });
  B('anchor', 'decor', { souvenir: true, cost: 400, tab: 'water', name: N('Anchor Memorial', 'Çapa Anıtı'), desc: N('An old anchor from the Spice Isles, for every sailor who came home.', 'Baharat Adaları\'ndan eski bir çapa; eve dönen her denizciye.'), lv: [{ hap: { r: 3, v: 6 } }] });
  B('glasslamp', 'decor', { souvenir: true, cost: 450, name: N('Sea-Glass Lantern', 'Deniz Camı Feneri'), desc: N('Green glass from the Far Lighthouse. Glows softly at night.', 'Uzak Fener\'den yeşil cam. Geceleri usulca parlar.'), lv: [{ hap: { r: 4, v: 7 } }] });
  // weekly challenge cup (every city once won)
  B('weeklycup', 'decor', { metaUnlock: true, cost: 500, name: N('Challenge Cup', 'Meydan Okuma Kupası'), desc: N('For winning a weekly challenge. Shines in every city you build.', 'Haftalık meydan okumayı kazandığın için. Kurduğun her şehirde parlar.'), lv: [{ hap: { r: 4, v: 8 } }] });
  // Coast Pack
  const COAST = 'lh.pack.coast', WINTER = 'lh.pack.winter', SUPPORTER = 'lh.supporter';
  B('bluedome', 'decor', { iap: COAST, cost: 900, tour: 6, name: N('Blue-Dome Chapel', 'Mavi Kubbeli Şapel'), desc: N('Whitewashed walls under a sky-blue dome.', 'Gök mavisi kubbenin altında badanalı duvarlar.'), lv: [{ hap: { r: 4, v: 8 } }] });
  B('whitehouse', 'homes', { iap: COAST, cost: 160, name: N('Whitewashed House', 'Beyaz Kıyı Evi'), desc: N('Blue shutters, a roof terrace and bougainvillea.', 'Mavi panjurlar, çatı terası ve begonviller.'), lv: [{ pop: 7, pw: 1, wa: 1, hap: { r: 1, v: 2 } }, { pop: 12, pw: 1, wa: 1, up: 260, hap: { r: 1, v: 3 } }] });
  B('whitemill', 'decor', { iap: COAST, cost: 600, name: N('White Windmill', 'Beyaz Değirmen'), desc: N('A round island mill with a thatched cap.', 'Sazdan şapkalı yuvarlak bir ada değirmeni.'), lv: [{ hap: { r: 3, v: 6 } }] });
  B('olivegrove', 'nature', { iap: COAST, cost: 180, name: N('Olive Grove', 'Zeytinlik'), desc: N('Silver-green trees on dry stone terraces.', 'Kuru taş setlerde gümüş yeşili ağaçlar.'), lv: [{ hap: { r: 3, v: 4 } }] });
  // Winter Tale Pack
  B('xmasfir', 'nature', { iap: WINTER, cost: 400, name: N('Lit Fir', 'Işıklı Köknar'), desc: N('A tall fir with lights and a star. Glows all year.', 'Işıklar ve yıldızla süslü uzun bir köknar. Bütün yıl parlar.'), lv: [{ hap: { r: 4, v: 7 } }] });
  B('snowfamily', 'decor', { iap: WINTER, cost: 220, name: N('Snowman Family', 'Kardan Adam Ailesi'), desc: N('Three snowmen that never melt.', 'Hiç erimeyen üç kardan adam.'), lv: [{ hap: { r: 3, v: 5 } }] });
  B('sleigh', 'decor', { iap: WINTER, cost: 350, name: N('Sleigh Stop', 'Kızak Durağı'), desc: N('A red sleigh waiting for passengers.', 'Yolcu bekleyen kırmızı bir kızak.'), lv: [{ hap: { r: 3, v: 6 } }] });
  B('gingerhouse', 'homes', { iap: WINTER, cost: 180, name: N('Gingerbread House', 'Kurabiye Ev'), desc: N('Iced roof, candy windows, warm inside.', 'Şekerli çatı, şeker pencereler, içi sıcacık.'), lv: [{ pop: 7, pw: 1, wa: 1, hap: { r: 1, v: 2 } }, { pop: 12, pw: 1, wa: 1, up: 260, hap: { r: 1, v: 3 } }] });
  // Supporter
  B('supflag', 'decor', { iap: SUPPORTER, cost: 50, name: N('Supporter Flag', 'Destekçi Bayrağı'), desc: N('Thank you for supporting Little Horizon.', 'Little Horizon\'u desteklediğin için teşekkürler.'), lv: [{ hap: { r: 2, v: 4 } }] });

  A.shellfountain = () => [rect(.06, .06, .88, .88, '#eadfca'), cyl(.5, .5, .38, 4, '#e9d6c4', { topc: C.water }), cyl(.5, .52, .17, 9, '#f2c9bf', { z: 4, topc: '#f7ddd5' }),
    cyl(.5, .5, .06, 5, '#f6e4dc', { z: 13 }), P('jet', { u: .5, v: .5, z: 17 })];
  A.anchor = () => [rect(.14, .14, .72, .72, C.stone), box(.3, .3, .4, .4, 4, '#cfc8ba', { roof: { t: 'flat' } }), box(.47, .47, .06, .06, 24, '#55606b', { z: 4 }),
    box(.33, .47, .34, .06, 3, '#55606b', { z: 20 }), box(.36, .45, .28, .1, 3, '#55606b', { z: 5 }), cyl(.5, .5, .07, 2, '#55606b', { z: 28 })];
  A.glasslamp = () => [rect(.3, .3, .4, .4, C.stone), box(.47, .47, .06, .06, 16, '#4c5a55'), cyl(.5, .5, .1, 8, '#8fd1bd', { z: 16, top: 3, topc: '#4c5a55', glow: 1 })];
  A.weeklycup = () => [rect(.12, .12, .76, .76, '#e8e1d0'), box(.3, .3, .4, .4, 8, '#d8d0bf', { roof: { t: 'flat' } }), cyl(.5, .5, .08, 5, '#d7a93c', { z: 8 }),
    cyl(.5, .5, .17, 9, '#e8bf4f', { z: 13, topc: '#f3d77c' }), box(.29, .47, .04, .06, 6, '#d7a93c', { z: 15 }), box(.67, .47, .04, .06, 6, '#d7a93c', { z: 15 })];
  A.bluedome = () => [rect(.05, .05, .9, .9, '#ece6da'), box(.18, .2, .62, .6, 18, '#f6f4ef', { roof: { t: 'flat', c: '#ecebe6' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    cyl(.49, .5, .24, 5, '#3f78b8', { z: 18 }), cyl(.49, .5, .18, 4, '#4a86c6', { z: 23 }), cyl(.49, .5, .1, 3, '#5b95d0', { z: 27 }), box(.47, .48, .04, .04, 6, '#f6f4ef', { z: 30 }),
    box(.74, .66, .16, .16, 30, '#f6f4ef', { roof: { t: 'pyr', h: 7, c: '#4a86c6' } })];
  A.whitehouse = (lv) => [rect(.1, .72, .8, .24, '#e9dcc4'),
    box(.16, .18, .62, .54, lv ? 24 : 15, '#f7f5f0', { roof: { t: 'flat', c: '#eeece6' }, win: { r: lv ? 2 : 1, n: 2, m: 1 }, door: 1 }),
    box(.16, .66, .62, .03, 2, '#3f78b8', { z: 6 }),
    ...(lv ? [box(.5, .2, .26, .24, 7, '#f7f5f0', { z: 24, roof: { t: 'flat', c: '#3f78b8' } })] : []),
    P('blooms', { u0: .12, u1: .3, v0: .7, v1: .9 }), tree(.9, .86, .4)];
  A.whitemill = () => [rect(.15, .15, .7, .7, '#e7dcc6'), cyl(.5, .5, .2, 30, '#f7f5f0', { top: 9, topc: '#b8956a' }), box(.47, .67, .06, .04, 8, '#6d4d38'),
    P('blades', { u: .5, v: .7, z: 33, r: 22 })];
  A.olivegrove = () => [rect(.05, .05, .9, .9, '#d9cba5'), rect(.05, .48, .9, .04, '#bfb39a'), tree(.27, .27, .4, 'willow'), tree(.73, .27, .38, 'willow'), tree(.27, .73, .38, 'willow'), tree(.73, .73, .42, 'willow')];
  A.xmasfir = () => [rect(.25, .25, .5, .5, '#e9e3d6'), tree(.5, .5, 1.05, 'pine'), P('lights', { u0: .36, u1: .64, v: .58, z: 12 }), P('lights', { u0: .4, u1: .6, v: .56, z: 22 }),
    P('lights', { u0: .44, u1: .56, v: .54, z: 31 }), cyl(.5, .5, .04, 3, '#f2cf55', { z: 40, glow: 1 })];
  A.snowfamily = () => [rect(.1, .1, .8, .8, '#eef2f3'), ...snowman(.32, .36, 1), ...snowman(.66, .5, .85), ...snowman(.42, .72, .6)];
  A.sleigh = () => [rect(.08, .08, .84, .84, '#e8ece9'), box(.25, .42, .5, .22, 6, '#c9453b', { roof: { t: 'flat', c: '#a8392f' } }), box(.25, .42, .12, .22, 10, '#c9453b'),
    box(.22, .4, .58, .03, 1, '#d8b14a'), box(.22, .63, .58, .03, 1, '#d8b14a'), P('figure', { u: .8, v: .35, z: 0, c: '#8a5a3c' }), tree(.15, .85, .45, 'pine')];
  A.gingerhouse = (lv) => [rect(.42, .74, .14, .26, '#efe9dd'), box(.2, .22, .58, .52, lv ? 18 : 13, '#b9784a', { roof: { t: 'gable', h: 11, c: '#f6f1ea' }, win: { r: 1, n: lv ? 2 : 1, m: 1 }, door: 1 }),
    box(.2, .73, .58, .02, 2, '#e46b6b', { z: 2 }), box(.3, .3, .07, .07, lv ? 30 : 25, '#e46b6b'), tree(.88, .2, .45, 'pine')];
  A.supflag = () => [rect(.3, .3, .4, .4, C.stone), P('flag', { u: .5, v: .5, z: 2, h: 34, c: '#e46b7f' }), P('blooms', { u0: .32, u1: .68, v0: .32, v1: .68 })];
  function snowman(u, v, s) {
    return [cyl(u, v, .12 * s, 7 * s, '#f6f8f9', { topc: '#ffffff' }), cyl(u, v, .085 * s, 6 * s, '#f6f8f9', { z: 7 * s, topc: '#ffffff' }),
      cyl(u, v, .06 * s, 3 * s, '#3c3f44', { z: 13 * s }), box(u - .01, v + .05 * s, .02, .05, 1, '#e58a3a', { z: 10 * s })];
  }

  ['shellfountain', 'anchor', 'glasslamp'].forEach((id) => Object.assign(LH.DEFS[id], { lockLabel: N('Voyage souvenir', 'Sefer hediyeliği'), lockHint: N('Bring it back from a voyage: build a pier and tap it.', 'Bir seferden getirilir: suya iskele kur ve ona dokun.') }));
  Object.assign(LH.DEFS.weeklycup, { lockLabel: N('Weekly challenge', 'Haftalık meydan okuma'), lockHint: N('Win a weekly challenge (Scenarios) to unlock it in every city.', 'Senaryolar\'daki haftalık meydan okumayı kazan; her şehrinde açılır.') });
  ['bluedome', 'whitehouse', 'whitemill', 'olivegrove'].forEach((id) => (LH.DEFS[id].lockLabel = N('Coast Pack', 'Kıyı Paketi')));
  ['xmasfir', 'snowfamily', 'sleigh', 'gingerhouse'].forEach((id) => (LH.DEFS[id].lockLabel = N('Winter Tale', 'Kış Masalı')));
  LH.DEFS.supflag.lockLabel = N('Supporter', 'Destekçi');

  // ======================================================================================
  // sports grounds and four more landmarks (these count in the Guide like any building)
  // ======================================================================================
  function B2(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const LM = (o) => Object.assign(o, { tab: 'landmark', unique: true, size: 2 });
  B2('bball', 'services', { stage: 0, cost: 260, svc: 'sports', name: N('Basketball Court', 'Basketbol Sahası'), desc: N('Two hoops and a game every evening.', 'İki pota ve her akşam bir maç.'),
    lv: [{ jobs: 1, upk: 6, hap: { r: 4, v: 5 } }, { jobs: 1, upk: 8, up: 400, hap: { r: 5, v: 6 } }] });
  B2('pitch', 'services', { stage: 1, size: 2, cost: 950, svc: 'sports', name: N('Football Pitch', 'Futbol Sahası'), desc: N('Striped grass, two goals and a Sunday league.', 'Çizgili çim, iki kale ve pazar ligi.'),
    lv: [{ jobs: 2, upk: 14, hap: { r: 6, v: 7 } }, { jobs: 3, upk: 20, pw: 2, up: 1400, hap: { r: 7, v: 9 } }] });
  B2('citystadium', 'services', { stage: 3, size: 2, cost: 9000, svc: 'sports', tour: 12, name: N('City Stadium', 'Şehir Stadyumu'), desc: N('Stands on both sides and floodlights for night matches.', 'İki yanda tribünler, gece maçları için projektörler.'),
    lv: [{ jobs: 16, upk: 110, pw: 6, wa: 4, hap: { r: 9, v: 11 } }, { jobs: 22, upk: 140, pw: 8, wa: 5, up: 12000, hap: { r: 10, v: 13 } }] });
  if (LH.DEFS.stadium) { LH.DEFS.stadium.name = N('Olympic Stadium', 'Olimpiyat Stadyumu'); LH.DEFS.stadium.desc = N('A bowl for sixty thousand. Match days fill the whole city with noise.', 'Altmış bin kişilik bir kase. Maç günleri bütün şehri coşturur.'); }
  B2('aqueduct', 'decor', LM({ stage: 1, cost: 3500, btime: 70, tour: 18, perk: { farm: 1.15 }, name: N('Aqueduct', 'Su Kemeri'),
    desc: N('Stone arches carry water to the fields. Farms +15% income.', 'Taş kemerler suyu tarlalara taşır. Çiftlikler +%15 gelir.'), lv: [{ hap: { r: 6, v: 9 } }] }));
  B2('grandbazaar', 'decor', LM({ stage: 3, cost: 16000, btime: 120, tour: 45, perk: { shop: 1.12 }, name: N('Grand Bazaar', 'Büyük Çarşı'),
    desc: N('Domed halls full of lamps, spices and carpets. Shops +12%.', 'Lambalar, baharatlar ve halılarla dolu kubbeli salonlar. Dükkânlar +%12.'), lv: [{ hap: { r: 8, v: 11 } }] }));
  B2('cablecar', 'decor', LM({ stage: 4, cost: 26000, btime: 140, tour: 70, perk: { tour: 1.2, happy: 1 }, name: N('Cable Car', 'Teleferik'),
    desc: N('Cabins glide up to a lookout tower. Tourism +20%, +1 happiness.', 'Kabinler seyir kulesine süzülür. Turizm +%20, +1 mutluluk.'), lv: [{ hap: { r: 9, v: 12 } }] }));
  B2('spaceport', 'decor', LM({ stage: 6, cost: 150000, btime: 220, tour: 150, perk: { tour: 1.15, happy: 2 }, name: N('Space Port', 'Uzay Üssü'),
    desc: N('A white rocket on the pad, ready for the stars. Tourism +15%, +2 happiness.', 'Rampada yıldızlara hazır beyaz bir roket. Turizm +%15, +2 mutluluk.'), lv: [{ hap: { r: 11, v: 15 } }] }));

  A.bball = (lv) => [rect(.04, .04, .92, .92, lv ? '#4f7fae' : '#c9784f'), rect(.12, .12, .76, .76, lv ? '#5c8fbf' : '#d9895e'),
    P('lines', { u0: .12, u1: .88, v0: .12, v1: .88, n: 2, c: '#f3f1ea' }), rect(.12, .47, .76, .03, '#f3f1ea', { z: 0.35 }),
    box(.48, .1, .04, .04, 15, '#7b8085'), box(.4, .13, .2, .03, 6, '#f6f4ef', { z: 13 }), cyl(.5, .2, .05, 1, '#e0673c', { z: 12 }),
    box(.48, .86, .04, .04, 15, '#7b8085'), box(.4, .84, .2, .03, 6, '#f6f4ef', { z: 13 }), cyl(.5, .8, .05, 1, '#e0673c', { z: 12 }),
    ...(lv ? [P('lamp', { u: .06, v: .06, h: 22 }), P('lamp', { u: .94, v: .94, h: 22 })] : [])];
  const pitchBase = (u0, v0, u1, v1) => {
    const out = [], n = 6, w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) out.push(rect(u0 + i * w, v0, w, v1 - v0, i % 2 ? '#86b86a' : '#93c477'));
    const lc = '#f6f4ef', t = 0.025, z = { z: 0.4 };
    out.push(rect(u0, v0, u1 - u0, t, lc, z), rect(u0, v1 - t, u1 - u0, t, lc, z), rect(u0, v0, t, v1 - v0, lc, z), rect(u1 - t, v0, t, v1 - v0, lc, z),
      rect((u0 + u1) / 2 - t / 2, v0, t, v1 - v0, lc, z), P('disc', { u: (u0 + u1) / 2, v: (v0 + v1) / 2, r: .16, c: '#8cbd70' }));
    const vm = (v0 + v1) / 2;
    out.push(rect(u0, vm - 0.24, 0.16, 0.48, '#9ccb80', z), rect(u1 - 0.16, vm - 0.24, 0.16, 0.48, '#9ccb80', z));
    // goals: two posts and a crossbar at each end
    for (const gu of [u0 - 0.015, u1 - 0.015]) out.push(box(gu, vm - 0.13, 0.03, 0.03, 6, '#ffffff'), box(gu, vm + 0.1, 0.03, 0.03, 6, '#ffffff'), box(gu, vm - 0.13, 0.03, 0.26, 1.2, '#ffffff', { z: 6, roof: { t: 'flat', c: '#ffffff' } }));
    return out;
  };
  A.pitch = (lv) => [rect(.02, .02, 1.96, 1.96, '#a6cc86'), ...pitchBase(.18, .22, 1.82, 1.66),
    box(.3, 1.74, 1.4, .18, 4, '#d9d2c1', { roof: { t: 'flat', c: '#cfc6b4' } }), ...(lv ? [box(.3, 1.82, 1.4, .1, 8, '#7ea6c9', { roof: { t: 'flat', c: '#6f97ba' } }), P('lamp', { u: .08, v: .08, h: 30 }), P('lamp', { u: 1.92, v: .08, h: 30 })] : []),
];
  A.citystadium = (lv) => [rect(.02, .02, 1.96, 1.96, '#d6d0c4'), ...pitchBase(.34, .4, 1.66, 1.5),
    box(.1, .08, 1.8, .26, lv ? 20 : 15, '#ece6d8', { roof: { t: 'flat', c: lv ? '#7ea6c9' : '#e58f7a' } }), box(.1, .08, 1.8, .12, lv ? 26 : 20, '#e2dbcb', { roof: { t: 'flat', c: lv ? '#6f97ba' : '#d9705f' } }),
    box(.1, 1.6, 1.8, .3, lv ? 18 : 12, '#ece6d8', { roof: { t: 'flat', c: lv ? '#7ea6c9' : '#e58f7a' } }),
    box(.06, .06, .05, .05, 48, C.steel), box(1.89, .06, .05, .05, 48, C.steel), box(.06, 1.89, .05, .05, 48, C.steel), box(1.89, 1.89, .05, .05, 48, C.steel),
    cyl(.085, .085, .08, 3, '#fff2c4', { z: 48, glow: 1 }), cyl(1.915, .085, .08, 3, '#fff2c4', { z: 48, glow: 1 }), cyl(.085, 1.915, .08, 3, '#fff2c4', { z: 48, glow: 1 }), cyl(1.915, 1.915, .08, 3, '#fff2c4', { z: 48, glow: 1 }),
    P('flag', { u: 1, v: .1, z: lv ? 26 : 20, h: 14, c: '#e58f7a' })];
  A.aqueduct = () => {
    const out = [rect(.02, .02, 1.96, 1.96, C.lawn), P('path', { pts: [[.02, .9], [1.98, .9], [1.98, 1.1], [.02, 1.1]] }), tree(.3, .3, .55, 'oak'), tree(1.7, .35, .5, 'oak')];
    for (let i = 0; i < 6; i++) out.push(box(.1 + i * .33, .9, .1, .2, 26, '#d8c9a8', { roof: { t: 'flat', c: '#cbbb98' } }));
    out.push(box(.06, .88, 1.88, .24, 7, '#d8c9a8', { z: 26, roof: { t: 'flat', c: '#cbbb98' } }), rect(.08, .95, 1.84, .1, C.water, { z: 33.2 }),
      box(.06, .88, 1.88, .03, 2, '#c8b893', { z: 33 }), box(.06, 1.09, 1.88, .03, 2, '#c8b893', { z: 33 }),
      tree(.4, 1.6, .5, 'oak'), tree(1.6, 1.7, .55, 'cherry'), rect(.9, 1.3, .3, .5, '#c7b07a'));
    return out;
  };
  A.grandbazaar = () => {
    const out = [rect(.02, .02, 1.96, 1.96, '#e4d8c0'), box(.15, .2, 1.7, 1.3, 18, '#e9dcc0', { roof: { t: 'flat', c: '#ddcfb2' }, win: { r: 1, n: 6, m: 1 }, door: 1 })];
    for (const [u, v, r] of [[.5, .55, .22], [1, .55, .22], [1.5, .55, .22], [.5, 1.15, .22], [1, 1.15, .3], [1.5, 1.15, .22]]) out.push(cyl(u, v, r, 3, '#b9a37a', { z: 18 }), cyl(u, v, r * .8, 3, '#c8b38a', { z: 21 }), cyl(u, v, r * .5, 3, '#d4c09a', { z: 24 }), cyl(u, v, .03, 4, '#d8b14a', { z: 27 }));
    out.push(cyl(1.82, .3, .1, 46, '#efe5d0', { top: 8, topc: '#b9a37a' }), P('umb', { u: .4, v: 1.75, c: '#c96a5b' }), P('umb', { u: .9, v: 1.8, c: '#e8c873' }), P('umb', { u: 1.4, v: 1.75, c: '#7ea6c9' }),
      box(.3, 1.62, .2, .14, 4, '#b38b62'), box(1.25, 1.62, .2, .14, 4, '#b38b62'), P('lights', { u0: .2, u1: 1.8, v: 1.55, z: 16 }));
    return out;
  };
  A.cablecar = () => [rect(.02, .02, 1.96, 1.96, C.lawn), rect(1.3, .1, .6, .6, '#bfb6a5'),
    box(.15, 1.4, .45, .42, 14, '#e8e1d2', { roof: { t: 'gable', h: 8, c: '#c96a5b' }, win: { r: 1, n: 2, m: 1 }, door: 1 }),
    box(1.4, .2, .4, .4, 40, '#e8e1d2', { roof: { t: 'pyr', h: 10, c: '#c96a5b' }, win: { r: 3, n: 1, m: 2 } }), box(1.36, .16, .48, .48, 3, '#d9d2c1', { z: 40, roof: { t: 'flat' } }),
    box(.95, .95, .06, .06, 30, C.steel), P('gondola', { u0: .38, v0: 1.6, z0: 16, u1: 1.6, v1: .4, z1: 42 }), tree(.3, .3, .6, 'pine'), tree(.7, .2, .5, 'pine'), tree(1.7, 1.6, .55, 'pine'), tree(1.3, 1.8, .5, 'pine')];
  A.spaceport = () => [rect(.02, .02, 1.96, 1.96, '#cfd2d4'), P('disc', { u: 1, v: 1, r: .55, c: '#9aa0a5' }),
    box(.08, 1.45, .6, .45, 14, '#eef0f1', { roof: { t: 'flat', c: '#dfe3e6' }, win: { r: 1, n: 3, m: 1 }, door: 1 }), cyl(.4, .4, .22, 3, '#eef0f1', { z: 0 }), cyl(.4, .4, .2, 2, '#c9ced2', { z: 3, top: 4, topc: '#dfe3e6' }),
    box(1.32, .78, .12, .12, 92, '#d9584a'), box(1.2, .9, .14, .05, 3, '#d9584a', { z: 70 }), box(1.2, .9, .14, .05, 3, '#d9584a', { z: 45 }),
    cyl(1, 1, .16, 70, '#f4f5f6', { z: 6, bands: '#d9584a' }), cyl(1, 1, .16, 2, '#22252a', { z: 50 }), cyl(1, 1, .16, 1, '#f4f5f6', { z: 76, top: 20, topc: '#d9584a' }),
    cyl(.86, 1.12, .06, 14, '#f4f5f6', { z: 6, top: 5, topc: '#d9584a' }), cyl(1.14, .88, .06, 14, '#f4f5f6', { z: 6, top: 5, topc: '#d9584a' }), P('flag', { u: .2, v: 1.5, z: 14, h: 16, c: '#7ea6c9' })];

  {
    const MS = (stage, id, g, title, reward) => LH.MISSIONS.push(Object.assign({ stage, req: false, title }, g, { of: g.id, id, reward }));
    MS(0, 'l0a', { t: 'count', id: 'bball', n: 1 }, N('Build a basketball court', 'Bir basketbol sahası yap'), { gold: 200 });
    MS(1, 'l1a', { t: 'count', id: 'pitch', n: 1 }, N('Open a football pitch', 'Bir futbol sahası aç'), { gold: 600 });
    MS(1, 'l1b', { t: 'count', id: 'aqueduct', n: 1 }, N('Build the Aqueduct', 'Su Kemerini inşa et'), { gold: 1500 });
    MS(3, 'l3a', { t: 'count', id: 'citystadium', n: 1 }, N('Build the City Stadium', 'Şehir Stadyumunu inşa et'), { gold: 5000 });
    MS(3, 'l3b', { t: 'count', id: 'grandbazaar', n: 1 }, N('Build the Grand Bazaar', 'Büyük Çarşıyı inşa et'), { gold: 8000 });
    MS(4, 'l4a', { t: 'count', id: 'cablecar', n: 1 }, N('Build the Cable Car', 'Teleferiği inşa et'), { gold: 12000 });
    MS(6, 'l6a', { t: 'count', id: 'spaceport', n: 1 }, N('Build the Space Port', 'Uzay Üssünü inşa et'), { gold: 60000 });
    const AC = (id, icon, g, title, reward) => LH.ACHIEVEMENTS.push(Object.assign({ icon, title }, g, { of: g.id, id, reward }));
    AC('lm10', 'star', { t: 'tab', tab: 'landmark', n: 10 }, N('Every landmark: all ten', 'Bütün simge yapılar: onu da'), { gold: 150000 });
    AC('sports3', 'trophy', { t: 'count', id: 'pitch', n: 3 }, N('Football town: 3 pitches', 'Futbol kasabası: 3 saha'), { gold: 1500 });
  }

  // ======================================================================================
  // two-way events (every option is shown with its price)
  // ======================================================================================
  const onWater = (st) => st.blist.some((b) => LH.DEFS[b.id].onWater);
  LH.EVENTS.push(
    { id: 'tourbus', minPop: 60, title: N('A tour bus arrives', 'Bir tur otobüsü geldi'), text: N('Forty visitors would love a guide around town.', 'Kırk ziyaretçi şehri bir rehberle gezmek istiyor.'),
      opts: [{ label: N('Let them wander', 'Kendileri gezsin'), fx: { shop: 1.1 }, dur: 120 }, { label: N('Hire a guide', 'Rehber tut'), gold: -120, fx: { tour: 1.6, shop: 1.25 }, dur: 180, xp: 10, after: N('The tour is a hit. Shops are busy.', 'Tur çok beğenildi. Dükkânlar dolu.') }] },
    { id: 'fishers', minPop: 30, need: onWater, title: N('The fishing boats are back', 'Balıkçı tekneleri döndü'), text: N('Nets full of fish. What shall we do with the catch?', 'Ağlar balık dolu. Bu avı ne yapalım?'),
      opts: [{ label: N('Sell at the market', 'Pazarda sat'), gold: 160 }, { label: N('Throw a fish fest', 'Balık şenliği yap'), fx: { happy: 8 }, dur: 150, xp: 20, after: N('Grills on every corner. The town is happy.', 'Her köşede mangal. Kasaba mutlu.') }] },
    { id: 'painter', minPop: 40, title: N('A travelling painter', 'Gezgin bir ressam'), text: N('She offers to paint a big mural on the square.', 'Meydana büyük bir duvar resmi yapmayı teklif ediyor.'),
      opts: [{ label: N('Thank her', 'Teşekkür et') }, { label: N('Paint the mural', 'Resmi yaptır'), gold: -100, fx: { happy: 5, tour: 1.15 }, dur: 300, xp: 15, after: N('Everyone stops to look at the new mural.', 'Herkes yeni duvar resmine bakmak için duruyor.') }] },
    { id: 'stormwarn', minPop: 50, title: N('Storm warning', 'Fırtına uyarısı'), text: N('Strong winds tonight. Secure the power lines?', 'Bu gece kuvvetli rüzgâr var. Elektrik hatları sağlamlaştırılsın mı?'),
      opts: [{ label: N('Take the risk', 'Riske at'), risk: { p: 0.5, ev: 'outage' }, after: N('The storm passed us by. Lucky!', 'Fırtına teğet geçti. Şanslıyız!') }, { label: N('Secure the lines', 'Hatları sağlamlaştır'), gold: -80, after: N('Lines held. Not a single light went out.', 'Hatlar sağlam kaldı. Tek bir ışık bile sönmedi.') }] },
    { id: 'nbmarket', minPop: 80, title: N('Market day', 'Pazar günü'), text: N('Farmers from the next valley want to set up stalls.', 'Komşu vadinin çiftçileri tezgâh kurmak istiyor.'),
      opts: [{ label: N('Not this time', 'Bu sefer olmaz') }, { label: N('Open the square', 'Meydanı aç'), gold: -150, fx: { shop: 1.4, happy: 3 }, dur: 180, xp: 15, after: N('Stalls, smells and music. Shops +40%.', 'Tezgâhlar, kokular, müzik. Dükkânlar +%40.') }] },
    { id: 'concert', minPop: 150, title: N('A band on tour', 'Turnedeki bir grup'), text: N('They can play a free open-air show or a ticketed one.', 'Ücretsiz açık hava konseri ya da biletli bir konser verebilirler.'),
      opts: [{ label: N('Sell tickets', 'Bilet sat'), gold: 220, fx: { happy: 2 }, dur: 120 }, { label: N('Free concert', 'Ücretsiz konser'), gold: -200, fx: { happy: 10, tour: 1.2 }, dur: 150, xp: 25, after: N('The whole town sang along.', 'Bütün şehir hep bir ağızdan söyledi.') }] },
    { id: 'lostdog', minPop: 20, title: N('A lost dog', 'Kayıp köpek'), text: N('Little Mert\'s dog ran off this morning.', 'Küçük Mert\'in köpeği sabah kaçmış.'),
      opts: [{ label: N('Put up a poster', 'İlan as'), gold: -20, flat: true, fx: { happy: 1 }, dur: 60, after: N('Someone called. The dog is home!', 'Biri aradı. Köpek evde!') }, { label: N('Everyone searches', 'Herkes arasın'), fx: { happy: 5 }, dur: 120, xp: 15, after: N('Found in the bakery, covered in flour.', 'Fırında bulundu, una bulanmış halde.') }] },
    // seasonal festivals
    { id: 'snowfest', minPop: 40, need: (st) => st.season === 3, dur: 180, fx: { happy: 6, shop: 1.2 }, title: N('Winter fair', 'Kış şenliği'), text: N('Hot chestnuts and skating. +6 happiness, shops +20%.', 'Sıcak kestane ve paten. +6 mutluluk, dükkânlar +%20.') },
    { id: 'blossom', minPop: 40, need: (st) => st.season === 0, dur: 180, fx: { happy: 4, tour: 1.3 }, title: N('Blossom festival', 'Çiçek festivali'), text: N('Every tree is in bloom. Tourists +30%.', 'Bütün ağaçlar çiçekte. Turistler +%30.') },
  );
  G.on('event', (ev, info) => { if (info && info.opts) X().opts = (X().opts || 0) + 1; });

  // ======================================================================================
  // voyages
  // ======================================================================================
  const VOY = (LH.VOYAGES = [
    { id: 'coral', e: '🐚', min: 5, cost: 120, gold: 380, xp: 15, souv: 'shellfountain', p: 0.3, name: N('Coral Island', 'Mercan Adası'), desc: N('A short hop to the reef.', 'Resife kısa bir yolculuk.') },
    { id: 'spice', e: '🌶️', min: 20, cost: 350, gold: 1250, xp: 40, souv: 'anchor', p: 0.35, name: N('Spice Isles', 'Baharat Adaları'), desc: N('Markets that smell of cinnamon.', 'Tarçın kokulu pazarlar.') },
    { id: 'light', e: '🗼', min: 60, cost: 800, gold: 3400, xp: 90, souv: 'glasslamp', p: 0.45, name: N('Far Lighthouse', 'Uzak Fener'), desc: N('The last light before the horizon.', 'Ufuktan önceki son ışık.') },
  ]);
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const life = (LH.life = {});
  life.pier = () => S().blist.find((b) => b.id === 'pier' && !(b.bt > 0));
  life.fleet = () => 1 + (S().stage >= 3 ? 1 : 0) + (S().stage >= 5 ? 1 : 0);
  life.voyCost = (v) => Math.round((v.cost * G.evScale()) / 10) * 10;
  life.voyGold = (v) => Math.round((v.gold * G.evScale()) / 10) * 10;
  // the open-water direction from a pier (most water tiles within 10 tiles)
  function seaDir(b) {
    let best = 0, n0 = -1;
    DIRS.forEach(([dx, dy], i) => {
      let n = 0;
      for (let k = 1; k <= 10; k++) if (LH.world.isWater(LH.world.typeAt(b.x + dx * k, b.y + dy * k))) n++;
      if (n > n0) { n0 = n; best = i; }
    });
    return best;
  }
  life.send = function (id) {
    const st = S(), v = VOY.find((q) => q.id === id), pier = life.pier(), x = X();
    x.voy = x.voy || [];
    if (!v || !pier) return { ok: false };
    if (x.voy.length >= life.fleet()) return { ok: false, full: true };
    const cost = life.voyCost(v);
    if (st.gold < cost) return { ok: false, poor: true };
    st.gold -= cost;
    const now = Date.now();
    x.voy.push({ id, t0: now, t1: now + v.min * 60000, x: pier.x, y: pier.y, d: seaDir(pier), c: ['#e58f7a', '#7ea6c9', '#e8c873'][x.voy.length % 3] });
    G.save();
    return { ok: true };
  };
  function voyagesHome() {
    const st = S(), x = X();
    if (!x.voy || !x.voy.length || st.demo) return;
    const now = Date.now();
    for (const q of x.voy.slice()) {
      if (now < q.t1) continue;
      x.voy.splice(x.voy.indexOf(q), 1);
      const v = VOY.find((z) => z.id === q.id);
      if (!v) continue;
      const gold = Math.round((life.voyGold(v) * (0.85 + Math.random() * 0.3)) / 10) * 10;
      st.gold += gold; st.stats.earned += gold;
      G.addXP(v.xp);
      x.voyN = (x.voyN || 0) + 1;
      x.souv = x.souv || [];
      let souv = null;
      if (!x.souv.includes(v.souv) && (Math.random() < v.p || x.voyN % 4 === 0)) { x.souv.push(v.souv); souv = v.souv; }
      G.log('⛵', 'jVoyage');
      if (UI.toast) {
        UI.toast(`⛵ ${t('voyBack', { p: L(v.name) })} · ${coin}+${fmt(gold)}`, 'good', 3600);
        if (souv) setTimeout(() => { UI.toast(`🎁 ${t('voySouv', { b: L(LH.DEFS[souv].name) })}`, 'good', 4200); sfx('mission'); }, 1200);
        sfx('coin'); haptic('medium');
      }
      if (UI.sheet === 'voyages') UI.rerender();
    }
  }
  // boats on the water: leaving for 40 s, coming back in the last 40 s
  R.extraBoats = function () {
    const st = S(), x = st && st.x;
    if (!x || !x.voy || !x.voy.length) return [];
    const now = Date.now(), out = [], leg = 40000;
    for (const q of x.voy) {
      const e = now - q.t0, r = q.t1 - now;
      let f = null;
      if (e < leg) f = e / leg; else if (r < leg) f = Math.max(0, r / leg);
      if (f == null) continue;
      const [dx, dy] = DIRS[q.d || 0];
      if (q.len == null) { let n = 0; while (n < 12 && LH.world.isWater(LH.world.typeAt(q.x + dx * (n + 1), q.y + dy * (n + 1)))) n++; q.len = n; }
      if (q.len < 1) continue;
      const k = 0.7 + f * Math.max(0.3, q.len - 0.9); // stays on open water, out to the edge of the bay
      const u = q.x + 0.5 + dx * k, v = q.y + 0.5 + dy * k;
      out.push({ u, v, c: q.c || '#e58f7a' });
    }
    return out;
  };
  UI.RENDERERS.voyages = function (body) {
    const st = S(), x = X(), pier = life.pier(), now = Date.now();
    const busy = (x.voy || []).length, fleet = life.fleet();
    const left = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? `${Math.ceil(s / 60)} ${t('minShort')}` : `${s} sn`; };
    body.innerHTML = `<div class="sh-head"><h2>${t('voyages')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <p class="voy-intro">${t('voyIntro')}</p>
      ${!pier ? `<div class="status bad">${ic('info')}${t('voyNeedPier')}</div>` : ''}
      ${busy ? `<div class="group"><h3>${t('voyAtSea')} · ${busy}/${fleet}</h3>${x.voy.map((q) => { const v = VOY.find((z) => z.id === q.id); const p = Math.min(100, ((now - q.t0) / (q.t1 - q.t0)) * 100); return `<div class="voy-run"><span class="ve">${v.e}</span><div class="mid"><b>${L(v.name)}</b><span class="meter blue"><span style="width:${p}%"></span></span></div><span class="vt">${left(q.t1 - now)}</span></div>`; }).join('')}</div>` : ''}
      <div class="group"><h3>${t('voyPorts')}</h3>${VOY.map((v) => {
        const cost = life.voyCost(v), has = (x.souv || []).includes(v.souv);
        const dis = !pier || busy >= fleet || st.gold < cost;
        return `<div class="voy"><div class="voy-top"><span class="ve">${v.e}</span><div class="mid"><b>${L(v.name)}</b><small>${L(v.desc)} · ${v.min} ${t('minShort')}</small></div></div>
          <div class="voy-row"><span class="voy-gain">${coin}~${fmt(life.voyGold(v))}</span><span class="voy-souv ${has ? 'got' : ''}"><img alt="" src="${R.thumb(v.souv, 0)}">${has ? ic('check') : `%${Math.round(v.p * 100)}`}</span>
          <button class="btn primary" data-send="${v.id}" ${dis ? 'disabled' : ''}>${ic('boat')}${coin}${fmt(cost)}</button></div></div>`;
      }).join('')}</div>
      <p class="fine">${t('voyFine')}</p>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const b = e.target.closest('[data-send]');
      if (!b || b.disabled) return;
      const r = life.send(b.dataset.send);
      if (r.ok) { sfx('open'); haptic('medium'); UI.toast(`⛵ ${t('voySent')}`, 'good', 2200); UI.refreshHUD(); UI.rerender(); }
      else { sfx('error'); UI.toast(t(r.full ? 'voyFull' : 'tooPoor'), 'bad'); }
    };
    let n = 0;
    UI.sheetLive = () => { if (++n % 4 === 0 && (X().voy || []).length) { const y = document.querySelector('#sheetBody').scrollTop; UI.RENDERERS.voyages(body); hydrateIcons(body); document.querySelector('#sheetBody').scrollTop = y; } };
  };
  UI.infoHooks.push((b, def, building) => {
    if (b.id !== 'pier' || building) return '';
    const n = (X().voy || []).length;
    return `<div class="actions" style="margin-bottom:12px"><button class="btn dark" data-voy>${ic('boat')}${t('voyages')}${n ? ` · ${n}` : ''}</button></div>`;
  });
  UI.infoWire.push((body) => { const v = body.querySelector('[data-voy]'); if (v) v.onclick = () => { sfx('tap'); UI.openSheet('voyages'); }; });

  // ======================================================================================
  // building stories
  // ======================================================================================
  const NAMES = {
    tr: { fam: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Polat', 'Erdem', 'Koç', 'Kurt', 'Özdemir', 'Aksoy'],
      first: ['Ayşe', 'Mehmet', 'Elif', 'Mustafa', 'Zeynep', 'Emre', 'Defne', 'Can', 'Selin', 'Burak', 'Nesrin', 'Hasan', 'Ece', 'Oğuz', 'Leyla', 'Murat'] },
    en: { fam: ['Miller', 'Hart', 'Bloom', 'Reed', 'Carter', 'Lane', 'Fisher', 'Brooks', 'Moss', 'Avery', 'Hale', 'Quinn', 'Wren', 'Ellis', 'Shaw', 'Penn'],
      first: ['Anna', 'Leo', 'Maya', 'Sam', 'Iris', 'Noah', 'Ruth', 'Theo', 'Nora', 'Felix', 'Clara', 'Owen', 'June', 'Hugo', 'Ada', 'Ben'] },
  };
  const STORIES = {
    homes: N(['The {f} family lives here. They grow tomatoes on the balcony.', 'The {f} family lives here. The youngest runs to school every morning.', 'Piano music drifts from the {f} family\'s window in the evening.',
      'The {f}s\' cat, Cotton, knows every doorstep on the street.', 'Grandpa {f} reads the paper on the same bench every day.', 'The {f}s just moved in; the curtains are still in boxes.',
      'There is a small beehive in the {f} family\'s garden.', 'Every Sunday the {f} kitchen smells of fresh pastry.', '{n} {f} paints the shutters a new colour each spring.', 'The {f} twins are building a treehouse out back.'],
    ['Burada {f} ailesi yaşıyor. Balkonda domates yetiştiriyorlar.', 'Burada {f} ailesi yaşıyor. En küçükleri her sabah okula koşarak gidiyor.', 'Akşamları {f} ailesinin penceresinden piyano sesi gelir.',
      '{f} ailesinin kedisi Pamuk, sokaktaki bütün kapıları tanır.', '{f} dede her gün aynı bankta gazete okur.', '{f} ailesi yeni taşındı; perdeler hâlâ kutuda.',
      '{f} ailesinin bahçesinde küçük bir arı kovanı var.', 'Her pazar {f} ailesinin mutfağından börek kokusu yayılır.', '{n} {f} her bahar panjurları başka bir renge boyar.', '{f} ikizleri arka bahçede ağaç ev yapıyor.']),
    shops: N(['{n} {f} opens the shutters at seven sharp.', '{n} greets every regular by name.', 'There is a jar of sweets for children on {n}\'s counter.', 'The bell over the door is fifty years old.',
      '{n} {f} took over the shop from her grandmother.', 'On rainy days {n} lends umbrellas to customers.'],
    ['{n} {f} kepenkleri sabah tam yedide açar.', '{n} müdavimlerine isimleriyle seslenir.', '{n}\'in tezgâhındaki kavanozda çocuklara şeker var.', 'Kapının üstündeki zil yarım asırlık.',
      '{n} {f} dükkânı babaannesinden devraldı.', 'Yağmurlu günlerde {n} müşterilere şemsiye ödünç verir.']),
    services: N(['{n} {f} has worked here for {y} years.', '{n} knows half the town by first name.', 'The staff keep a plant on every desk; {n} waters them all.', 'On Fridays {n} brings simit for everyone.'],
      ['{n} {f} burada {y} yıldır çalışıyor.', '{n} kasabanın yarısını ismiyle tanır.', 'Çalışanların her masasında bir saksı var; hepsini {n} sular.', 'Cuma günleri {n} herkese simit getirir.']),
    industry: N(['{n} {f} runs the morning shift and never misses a whistle.', 'The workers eat lunch together under the old plane tree.', '{n} keeps the machines spotless.'],
      ['{n} {f} sabah vardiyasını yönetir, düdüğü hiç kaçırmaz.', 'İşçiler öğle yemeğini yaşlı çınarın altında birlikte yer.', '{n} makineleri pırıl pırıl tutar.']),
  };
  const MOOD = { low: N('They have been grumbling lately.', 'Son zamanlarda biraz şikâyetçiler.'), high: N('They love their neighbourhood.', 'Mahallelerinden çok memnunlar.') };
  life.story = function (b) {
    const def = LH.DEFS[b.id], cat = def.cat;
    const list = STORIES[cat === 'utilities' ? 'industry' : cat];
    if (!list) return '';
    const lang = LH.lang === 'tr' ? 'tr' : 'en', nm = NAMES[lang], arr = list[lang];
    const u = b.uid || 1, d = Math.floor((S().day || 1) / 3);
    let s = arr[Math.floor(hash(u, d) * arr.length)].replace(/\{f\}/g, nm.fam[Math.floor(hash(u, 1) * nm.fam.length)])
      .replace(/\{n\}/g, nm.first[Math.floor(hash(u, 2) * nm.first.length)]).replace('{y}', 3 + Math.floor(hash(u, 3) * 25));
    if (cat === 'homes' && b.happy != null) { if (b.happy < 45) s += ' ' + L(MOOD.low); else if (b.happy > 82) s += ' ' + L(MOOD.high); }
    return s;
  };
  UI.infoHooks.push((b, def, building) => {
    if (building || !['homes', 'shops', 'services', 'industry', 'utilities'].includes(def.cat)) return '';
    const s = life.story(b);
    return s ? `<p class="bstory">${UI.esc(s)}</p>` : '';
  });

  // ======================================================================================
  // city badges
  // ======================================================================================
  const cnt = (st, id) => st.counts[id] || 0;
  const BADGES = (LH.BADGES = [
    { id: 'bridge', e: '🌉', c: '#7ea6c9', test: (st) => cnt(st, 'bridge') >= 1, name: N('Bridge Builder', 'Köprü Kenti'), desc: N('Build a bridge.', 'Bir köprü kur.') },
    { id: 'night', e: '🏮', c: '#e8c873', test: (st) => cnt(st, 'lamp') >= 20, name: N('City of Lights', 'Işıklar Şehri'), desc: N('Light 20 street lamps.', '20 sokak lambası yak.') },
    { id: 'green', e: '🌳', c: '#86ad73', test: (st) => (st.catCounts.nature || 0) >= 60, name: N('Green City', 'Yeşil Şehir'), desc: N('Grow 60 trees, flowers and parks.', '60 ağaç, çiçek ve park yetiştir.') },
    { id: 'year', e: '🍂', c: '#d59a3a', test: (st) => st.stats.seasons.size >= 4, name: N('Four Seasons', 'Dört Mevsim'), desc: N('Live through a whole year.', 'Bütün bir yılı geçir.') },
    { id: 'harbor', e: '⚓', c: '#5fb3c4', test: (st) => st.blist.filter((b) => LH.DEFS[b.id].onWater).length >= 6, name: N('Harbour Town', 'Liman Kenti'), desc: N('Build 6 things on the water.', 'Suyun üstüne 6 yapı kur.') },
    { id: 'sailor', e: '⛵', c: '#e58f7a', test: (st) => (st.x.voyN || 0) >= 5, name: N('Seafarers', 'Denizciler'), desc: N('Bring 5 voyages home.', '5 seferi eve getir.') },
    { id: 'kind', e: '💌', c: '#e9b7c4', test: (st) => st.stats.requests >= 20, name: N('Good Neighbours', 'İyi Komşular'), desc: N('Fulfil 20 citizen requests.', '20 vatandaş isteğini karşıla.') },
    { id: 'happy', e: '😊', c: '#f2d06b', test: (st) => st.pop >= 300 && st.happy >= 85, name: N('Happiest Town', 'En Mutlu Kasaba'), desc: N('Reach 85% happiness with 300 residents.', '300 nüfusla %85 mutluluğa ulaş.') },
    { id: 'fest', e: '🎉', c: '#c27b9a', test: (st) => (st.stats.festivals || 0) >= 5, name: N('Festival Town', 'Şenlik Kenti'), desc: N('Hold 5 festivals.', '5 festival düzenle.') },
    { id: 'wide', e: '🗺️', c: '#a8a092', test: (st) => st.plots.size >= 9, name: N('Wide Horizons', 'Geniş Ufuklar'), desc: N('Own 9 plots of land.', '9 arazi parçasına sahip ol.') },
    { id: 'wise', e: '🤝', c: '#4a6f53', test: (st) => (st.x.opts || 0) >= 10, name: N('Wise Mayor', 'Akıllı Başkan'), desc: N('Decide 10 two-way events.', '10 seçimli olayda karar ver.') },
    { id: 'thousand', e: '👥', c: '#5d6f86', test: (st) => st.pop >= 1000, name: N('A Thousand Souls', 'Bin Can'), desc: N('Reach 1,000 residents.', '1.000 nüfusa ulaş.') },
  ]);
  function checkBadges() {
    const st = S(), x = X();
    if (st.demo) return;
    x.badges = x.badges || [];
    for (const bd of BADGES) {
      if (x.badges.includes(bd.id)) continue;
      let ok = false; try { ok = bd.test(st); } catch (e) { ok = false; }
      if (!ok) continue;
      x.badges.push(bd.id);
      G.addXP(30);
      G.log(bd.e, 'jBadge', bd.id);
      if (UI.toast) { UI.toast(`${ic('ribbon')} ${t('badgeNew')}: ${bd.e} ${L(bd.name)}`, 'good', 3600); sfx('mission'); haptic('medium'); }
      flagCache.clear();
    }
  }
  life.badgesTab = function () {
    const st = S(), got = (st.x && st.x.badges) || [];
    return `<p class="empty" style="padding:2px 0 12px">${t('badgesTip')}</p><div class="kpi"><div><small>${t('badges')}</small><b>${got.length}/${BADGES.length}</b><span class="meter"><span style="width:${(got.length / BADGES.length) * 100}%"></span></span></div></div>
      <div class="badges">${BADGES.map((bd) => `<div class="badge-c ${got.includes(bd.id) ? 'on' : ''}" style="--bc:${bd.c}"><span class="be">${bd.e}</span><b>${L(bd.name)}</b><small>${L(bd.desc)}</small></div>`).join('')}</div>`;
  };

  // flags at the city hall (one per badge, up to 8) + the supporter flag; seasonal dressing on other buildings
  const flagCache = new Map();
  const FRONT = [[.12, .92], [.3, .96], [.48, .97], [.66, .97], [.84, .96], [.96, .84], [.97, .66], [.97, .48]];
  function hallFlags(b) {
    const st = S(), got = (st.x && st.x.badges) || [];
    const sup = LH.iap && LH.iap.owns(SUPPORTER);
    const key = b.uid + ':' + got.length + ':' + (sup ? 1 : 0);
    let parts = flagCache.get(key);
    if (parts) return parts;
    const s = LH.DEFS[b.id].size;
    parts = got.slice(0, 8).map((id, i) => { const bd = BADGES.find((q) => q.id === id); const [u, v] = FRONT[i]; return P('flag', { u: u * s, v: v * s, z: 0, h: 26, c: bd ? bd.c : '#e8c873' }); });
    if (sup) parts.push(P('flag', { u: .04 * s, v: .7 * s, z: 0, h: 32, c: '#e46b7f' }));
    flagCache.set(key, parts);
    return parts;
  }
  const seasonCache = new Map();
  function seasonal(b, def, season) {
    const key = b.uid + ':' + b.id + ':' + season + ':' + (b.lv || 0);
    if (seasonCache.has(key)) return seasonCache.get(key);
    const r = hash(b.uid || 1, 40), s = def.size;
    let parts = null;
    const park = ['park', 'bigpark', 'plaza', 'cityhall', 'fountain'].includes(b.id);
    if (season === 3) {
      if (park) parts = [tree(.86 * s, .86 * s, .62, 'pine'), P('lights', { u0: .78 * s, u1: .94 * s, v: .9 * s, z: 8 }), P('lights', { u0: .81 * s, u1: .91 * s, v: .89 * s, z: 15 }), cyl(.86 * s, .86 * s, .03, 2, '#f2cf55', { z: 22, glow: 1 })];
      else if (def.cat === 'homes' && r < 0.34) parts = snowman(.86 * s, .9 * s, .7);
      else if (def.cat === 'shops' && r < 0.6) parts = [P('lights', { u0: .1 * s, u1: .9 * s, v: .97 * s, z: 11 })];
    } else if (season === 0) {
      if (def.cat === 'homes' && r < 0.45) parts = [P('blooms', { u0: .62 * s, u1: .92 * s, v0: .8 * s, v1: .96 * s })];
      else if (park) parts = [P('blooms', { u0: .06 * s, u1: .3 * s, v0: .78 * s, v1: .96 * s })];
    } else if (season === 1) {
      if (park) parts = [box(.78 * s, .84 * s, .12, .08, 5, '#f3d6e0', { roof: { t: 'flat', c: '#f6f2ea' } }), P('umb', { u: .84 * s, v: .88 * s, z: 5, c: '#e58f7a' })];
      else if (def.cat === 'homes' && r < 0.3) parts = [P('umb', { u: .86 * s, v: .9 * s, c: ['#e58f7a', '#7ea6c9', '#e8c873'][Math.floor(r * 9) % 3] })];
    } else if (season === 2) {
      if ((def.cat === 'homes' || b.id === 'farm') && r < 0.4) parts = [rect(.76 * s, .84 * s, .16, .1, '#c98a4a', { z: 0.3 }), cyl(.8 * s, .9 * s, .05, 3, '#e08a35', { topc: '#e9a04c' }), cyl(.9 * s, .92 * s, .04, 2.5, '#d97b2c', { topc: '#e9a04c' })];
    }
    seasonCache.set(key, parts);
    if (seasonCache.size > 4000) seasonCache.clear();
    return parts;
  }
  R.extraParts = function (b, def) {
    const st = S();
    if (!st) return null;
    const se = seasonal(b, def, st.season || 0);
    if (b.id !== 'cityhall') return se;
    const fl = hallFlags(b);
    return se ? fl.concat(se) : fl;
  };

  // ======================================================================================
  // new maps and the weekly challenge
  // ======================================================================================
  LH.SCENARIOS.push(
    { id: 'fjord', world: 'fjord', gold: 2200, rules: { season: 3 }, goal: { t: 'pop', n: 500 }, name: N('Snowy Fjord', 'Karlı Fiyort'),
      desc: N('Winter never ends here. Steep ridges and long sea arms. Reach 500 residents.', 'Burada kış hiç bitmez. Dik sırtlar, uzun deniz kolları. 500 nüfusa ulaş.'), color: '#7a9cb8' },
    { id: 'archi', world: 'archi', gold: 2400, goal: { t: 'count', id: 'bridge', n: 10 }, name: N('Archipelago', 'Takımada'),
      desc: N('Dozens of small islands across shallow straits. Tie them together with 10 bridges.', 'Sığ boğazlarla ayrılmış onlarca küçük ada. Onları 10 köprüyle birbirine bağla.'), color: '#4f9fb0' },
    { id: 'oasis', world: 'oasis', gold: 1800, rules: { water: 0.6 }, goal: { t: 'happy', n: 75, minPop: 250 }, name: N('Desert Oasis', 'Çöl Vahası'),
      desc: N('A palm-ringed pool in a sea of sand. Water is scarce. Reach 75% happiness with 250 residents.', 'Kum denizinde palmiyelerle çevrili bir gölet. Su kıt. 250 nüfusla %75 mutluluğa ulaş.'), color: '#d1a05a' },
  );

  // weeks since 1970, starting on Mondays
  const weekNo = () => Math.floor((Date.now() / 864e5 + 3) / 7);
  const weekEnds = () => (weekNo() + 1) * 7 * 864e5 - 3 * 864e5;
  const WEEKLY = [
    { world: 'normal', goal: { t: 'pop', n: 250 }, days: 14, rules: {}, twist: N('No twist: a clean race.', 'Kural yok: temiz bir yarış.') },
    { world: 'forest', goal: { t: 'happy', n: 80, minPop: 150 }, days: 16, rules: { banCats: ['industry'] }, twist: N('No industry.', 'Sanayi yasak.') },
    { world: 'dry', goal: { t: 'pop', n: 300 }, days: 16, rules: { water: 0.6 }, twist: N('Water sources give 60%.', 'Su kaynakları %60 verir.') },
    { world: 'island', goal: { t: 'pop', n: 220 }, days: 15, rules: { onlyBiomes: ['coast', 'ocean'] }, twist: N('Only sea and coast plots.', 'Sadece deniz ve kıyı arazisi.') },
    { world: 'fjord', goal: { t: 'pop', n: 200 }, days: 15, rules: { season: 3 }, twist: N('Endless winter.', 'Bitmeyen kış.') },
    { world: 'oasis', goal: { t: 'pop', n: 260 }, days: 16, rules: { water: 0.6 }, twist: N('Desert, little water.', 'Çöl, az su.') },
  ];
  const wOf = () => { const s = S(); return s && s.scenario === 'weekly' && s.x && s.x.w != null ? s.x.w : weekNo(); };
  const wDef = (w) => WEEKLY[((w == null ? weekNo() : w) % WEEKLY.length + WEEKLY.length) % WEEKLY.length];
  const goalText = (g) => g.t === 'pop' ? t('wGoalPop', { n: fmt(g.n) }) : g.t === 'happy' ? t('wGoalHappy', { n: g.n, m: fmt(g.minPop || 0) }) : t('wGoalOther', { n: fmt(g.n) });
  const weekly = {
    id: 'weekly', color: '#7a86c9', name: N('Weekly Challenge', 'Haftalık Meydan Okuma'),
    get world() { return wDef(weekNo()).world; },
    get seed() { return 900000 + weekNo() * 7919; },
    gold: 1500,
    get rules() { return wDef(wOf()).rules; },
    get goal() { return wDef(wOf()).goal; },
    get days() { return wDef(wOf()).days; },
    get desc() { const d = wDef(weekNo()); return N(`Same island for everyone this week. ${goalText(d.goal)} in ${d.days} days.`, `Bu hafta herkese aynı ada. ${d.days} gün içinde ${goalText(d.goal)}.`); },
  };
  weekly.card = function (pk) {
    const w = weekNo(), d = wDef(w), m = G.meta(), rec = m.weekly && m.weekly.w === w ? m.weekly : null;
    const cur = pk && pk.x && pk.x.w === w ? pk : null;
    const daysLeft = Math.max(1, Math.ceil((weekEnds() - Date.now()) / 864e5));
    let status = '';
    if (rec && rec.won) status = `<span class="won">${ic('trophy')}${t('wDone', { d: rec.day })}</span>`;
    else if (cur && cur.x.failed) status = `<span class="won lost">${t('wFailed')}</span>`;
    const body = cur && !cur.x.failed && !(rec && rec.won) ? `<div class="scen-save">${ic('person')}${fmt(Math.floor(cur.pop || 0))} · ${t('day')} ${cur.day || 1}/${d.days}</div>` : '';
    const acts = cur && !cur.x.failed && !(rec && rec.won)
      ? `<button class="btn primary" data-go="weekly">${t('cont')}</button><button class="btn" data-new="weekly">${t('wRestart')}</button>`
      : `<button class="btn primary" data-new="weekly" ${cur ? '' : 'data-fresh="1"'}>${ic('play')}${rec && rec.won ? t('wAgain') : t('play')}</button>`;
    return `<div class="scen weekly" style="--c:${weekly.color}"><div class="scen-h"><span class="scen-ic">📅</span><div class="scen-t"><b>${L(weekly.name)}</b>${status}</div></div>
      <p>${L(weekly.desc)}</p>
      <div class="wk-chips"><span>${ic('target')}${goalText(d.goal)}</span><span>${ic('moon')}${t('wDays', { n: d.days })}</span><span>${ic('info')}${L(d.twist)}</span></div>
      <p class="wk-next">${t('wNext', { n: daysLeft })}${(m.wcups || 0) ? ` · ${ic('trophy')}${t('wCups', { n: m.wcups })}` : ''}</p>
      ${body}<div class="actions">${acts}</div></div>`;
  };
  LH.SCENARIOS.splice(1, 0, weekly);
  G.hooks.load.push((st, isNew) => {
    if (!st.x) st.x = {};
    if (isNew && st.scenario === 'weekly') st.x.w = weekNo();
    // endless-winter maps start under snow
    if (isNew && G.scenario().rules && G.scenario().rules.season === 3) { st.snow = 0.85; st.weather = { k: 'snow', until: st.simT + 200 }; }
    flagCache.clear(); seasonCache.clear();
  });
  function weeklyCheck() {
    const st = S();
    if (st.scenario !== 'weekly' || st.won || st.x.failed || st.demo) return;
    if (st.day > weekly.days) {
      st.x.failed = true;
      G.save();
      if (UI.toast) { UI.toast(`📅 ${t('wTimeUp')}`, 'bad', 5200); sfx('error'); }
    }
  }
  G.on('scenarioWon', (sc) => {
    if (sc.id !== 'weekly') return;
    const st = S(), m = G.meta();
    delete m.won.weekly; // a new challenge every week
    const first = !(m.weekly && m.weekly.w === st.x.w && m.weekly.won);
    m.weekly = { w: st.x.w, won: true, day: st.day };
    if (first) m.wcups = (m.wcups || 0) + 1;
    m.unl = m.unl || []; if (!m.unl.includes('weeklycup')) m.unl.push('weeklycup');
    G.saveMeta();
    if (UI.toast) setTimeout(() => UI.toast(`🏆 ${t('wCupToast')}`, 'good', 4600), 2600);
  });

  // ======================================================================================
  // cosmetic packs and the supporter pack in the shop
  // ======================================================================================
  const PACKS = (life.packs = [
    { id: COAST, items: ['bluedome', 'whitehouse', 'whitemill', 'olivegrove'], name: N('Coast Pack', 'Kıyı Paketi'), desc: N('Whitewashed walls, blue domes and olive trees.', 'Badanalı duvarlar, mavi kubbeler ve zeytin ağaçları.') },
    { id: WINTER, items: ['xmasfir', 'snowfamily', 'sleigh', 'gingerhouse'], name: N('Winter Tale Pack', 'Kış Masalı Paketi'), desc: N('Lit firs, snowmen and a sleigh. Usable all year.', 'Işıklı köknarlar, kardan adamlar ve kızak. Bütün yıl kullanılabilir.') },
  ]);
  LH.iap.nonCons.push(COAST, WINTER, SUPPORTER);
  UI.storeExtra = function (price, dis) {
    const I = LH.iap;
    const card = (p) => { const own = I.owns(p.id); return `<div class="cpack ${own ? 'own' : ''}"><div class="cp-imgs">${p.items.map((id) => `<img alt="" src="${R.thumb(id, 0)}">`).join('')}</div>
      <div class="cp-t"><b>${L(p.name)}</b><small>${L(p.desc)}</small></div>
      ${own ? `<div class="fd-own">${ic('check')}${t('owned')}</div>` : `<button class="btn primary" data-buy="${p.id}" ${dis(p.id)}>${price(p.id)}</button>`}</div>`; };
    const sup = I.owns(SUPPORTER);
    return `<div class="group"><h3>${t('looks')}</h3>${PACKS.map(card).join('')}</div>
      <div class="group"><h3>${t('supTitle')}</h3><div class="cpack sup ${sup ? 'own' : ''}"><div class="cp-imgs one"><img alt="" src="${R.thumb('supflag', 0)}"></div>
        <div class="cp-t"><b>${t('supName')}</b><small>${t('supDesc')}</small></div>
        ${sup ? `<div class="fd-own">${ic('heart')}${t('supOwned')}</div>` : `<button class="btn primary" data-buy="${SUPPORTER}" ${dis(SUPPORTER)}>${price(SUPPORTER)}</button>`}</div></div>`;
  };
  life.onPurchase = function (id) {
    const p = PACKS.find((q) => q.id === id);
    if (p) setTimeout(() => UI.toast(`${ic('star')} ${t('packOwned', { p: L(p.name) })}`, 'good', 4200), 600);
    if (id === SUPPORTER) { flagCache.clear(); setTimeout(() => UI.toast(`${ic('heart')} ${t('supThanks')}`, 'good', 4600), 600); }
  };

  // ======================================================================================
  // ticking
  // ======================================================================================
  let n = 0;
  G.hooks.sec.push(() => {
    if (++n % 2 === 0) voyagesHome();
    if (n % 5 === 0) checkBadges();
    if (n % 3 === 0) weeklyCheck();
  });

  // ======================================================================================
  // strings
  // ======================================================================================
  LH.addStrings('en', {
    badges: 'Badges', badgeNew: 'New badge', badgesTip: 'Titles your town earns. Each one flies as a flag in front of the city hall.', jBadge: 'The town earned a new badge', jBadgeN: 'New badge: {b}',
    voyages: 'Voyages', voyIntro: 'Send a boat from your pier to faraway islands. It sails on even while the app is closed.', voyNeedPier: 'Build a pier on the water to send boats.',
    voyAtSea: 'At sea', voyPorts: 'Destinations', voyFine: 'Souvenirs are special decorations you can only bring back from these islands.', voySent: 'The boat set sail', voyFull: 'All your boats are at sea',
    voyBack: 'Back from {p}', voySouv: 'Souvenir: {b} (in the Build menu)', jVoyage: 'A boat came home from the far islands', minShort: 'min',
    wGoalPop: 'reach {n} residents', wGoalHappy: '{n}% happiness with {m} residents', wGoalOther: 'reach {n}', wDays: '{n} days', wNext: 'New challenge in {n} days', wCups: '{n} cups',
    wDone: 'Won on day {d}', wFailed: 'Time is up', wRestart: 'Restart', wAgain: 'Play again', wTimeUp: 'The weekly challenge is over: the days ran out. Try again from Scenarios.',
    wCupToast: 'You won this week\'s challenge! The Challenge Cup is now in the Build menu of every city.',
    looks: 'Looks', supTitle: 'Support', supName: 'Supporter', supDesc: 'Say thanks to the developer. A heart in About and a Supporter flag for your city.', supOwned: 'Thank you!',
    supThanks: 'Thank you for supporting Little Horizon!', packOwned: '{p} is yours. Find it in the Build menu.',
  });
  LH.addStrings('tr', {
    badges: 'Nişanlar', badgeNew: 'Yeni nişan', badgesTip: 'Kasabanın kazandığı unvanlar. Her biri belediye binasının önünde bayrak olarak dalgalanır.', jBadge: 'Kasaba yeni bir nişan kazandı', jBadgeN: 'Yeni nişan: {b}',
    voyages: 'Seferler', voyIntro: 'İskeleden uzak adalara tekne gönder. Uygulama kapalıyken bile yol almaya devam eder.', voyNeedPier: 'Tekne göndermek için suya bir iskele kur.',
    voyAtSea: 'Denizde', voyPorts: 'Rotalar', voyFine: 'Hediyelikler, sadece bu adalardan getirilebilen özel süslerdir.', voySent: 'Tekne yola çıktı', voyFull: 'Bütün teknelerin denizde',
    voyBack: '{p} seferinden dönüldü', voySouv: 'Hediyelik: {b} (İnşa menüsünde)', jVoyage: 'Bir tekne uzak adalardan döndü', minShort: 'dk',
    wGoalPop: '{n} nüfusa ulaş', wGoalHappy: '{m} nüfusla %{n} mutluluk', wGoalOther: '{n} hedefine ulaş', wDays: '{n} gün', wNext: 'Yeni meydan okuma {n} gün sonra', wCups: '{n} kupa',
    wDone: '{d}. günde kazanıldı', wFailed: 'Süre doldu', wRestart: 'Baştan', wAgain: 'Yeniden oyna', wTimeUp: 'Haftalık meydan okuma bitti: günler doldu. Senaryolar\'dan yeniden deneyebilirsin.',
    wCupToast: 'Bu haftanın meydan okumasını kazandın! Meydan Okuma Kupası artık her şehrinin İnşa menüsünde.',
    looks: 'Görünüm paketleri', supTitle: 'Destek', supName: 'Destekçi', supDesc: 'Geliştiriciye teşekkür et. Hakkında sayfasında bir kalp ve şehrin için Destekçi bayrağı.', supOwned: 'Teşekkürler!',
    supThanks: 'Little Horizon\'u desteklediğin için teşekkürler!', packOwned: '{p} artık senin. İnşa menüsünde bulabilirsin.',
  });
})();
