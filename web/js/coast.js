/* Little Horizon — coast.js. Loaded after trade.js, before guide.js.
 * Buildings for the shoreline: they stand on land and must touch water (needWater), in the Waterfront tab.
 *  - Yalı: a wooden waterside mansion (home)
 *  - Fisher's Hut: nets, crates and a small catch of fish for the chains
 *  - Small Shipyard: a hull on the slipway; one more ship for voyages
 *  - Seaside Café: tables under umbrellas by the water */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });
  const D = LH.DEF_LIST;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; o.tab = 'water'; o.needWater = true; D.push(o); LH.DEFS[id] = o; return o; }
  const { box, cyl, rect, tree, P } = LH.ART_KIT;
  const A = LH.ART;

  B('yali', 'homes', { stage: 2, cost: 950, tour: 3, name: N('Waterside Mansion', 'Yalı'), desc: N('A wooden mansion with its feet in the water. Must touch water.', 'Ayakları suda ahşap bir köşk. Suya bitişik olmalı.'),
    lv: [{ pop: 10, pw: 1, wa: 1, hap: { r: 2, v: 3 } }, { pop: 16, pw: 1, wa: 1, up: 1300, hap: { r: 2, v: 4 } }] });
  B('fishhut', 'industry', { stage: 1, cost: 320, name: N('Fisher\'s Hut', 'Balıkçı Barınağı'), desc: N('Nets drying in the sun and the morning catch. Brings fish. Must touch water.', 'Güneşte kuruyan ağlar ve sabah avı. Balık getirir. Suya bitişik olmalı.'),
    lv: [{ jobs: 3, inc: 30 }, { jobs: 4, inc: 50, up: 420 }] });
  LH.DEFS.fishhut.goods = { k: 'fish', n: 3 };
  B('shipyard', 'industry', { stage: 2, size: 2, cost: 2600, btime: 40, name: N('Small Shipyard', 'Küçük Tersane'), desc: N('A hull takes shape on the slipway. One more ship for voyages. Must touch water.', 'Kızakta bir tekne şekilleniyor. Seferler için bir gemi daha. Suya bitişik olmalı.'),
    lv: [{ jobs: 16, inc: 150, pw: 3, pol: { r: 2, v: 2 } }] });
  B('seacafe', 'shops', { stage: 1, cost: 480, tour: 5, name: N('Seaside Café', 'Sahil Kahvesi'), desc: N('Tea and the sound of the waves. Must touch water.', 'Çay ve dalga sesi. Suya bitişik olmalı.'),
    lv: [{ jobs: 3, inc: 60, pw: 1, wa: 1, hap: { r: 3, v: 3 } }, { jobs: 4, inc: 95, pw: 1, wa: 1, up: 600, hap: { r: 3, v: 4 } }] });

  A.yali = (lv) => [rect(.06, .72, .88, .26, '#d9cfb8'), box(.1, .12, .78, .6, 5, '#d6d0c4', { roof: { t: 'flat', c: '#cfc8ba' } }),
    box(.12, .14, .74, .56, lv ? 24 : 14, ['#f3e9d8', '#f1dcc7'][lv], { z: 5, roof: { t: 'pyr', h: 10, c: '#b9775d' }, win: { r: lv ? 2 : 1, n: 3, m: 2 }, door: 1, balc: !!lv, stripe: '#8a5a48' }),
    ...(lv ? [box(.64, .2, .07, .07, 44, '#c98d70')] : []), tree(.9, .2, .45, 'pine')];
  A.fishhut = (lv) => [rect(.08, .08, .84, .84, '#d9cfb8'), box(.16, .16, .5, .42, 10, '#9c7a5a', { roof: { t: 'gable', h: 6, c: '#6b5446' }, win: { r: 1, n: 1, m: 1 }, door: 1 }),
    box(.74, .2, .04, .04, 12, '#6b5446'), box(.74, .62, .04, .04, 12, '#6b5446'), box(.745, .22, .02, .42, 8, '#8fa7ad', { z: 3, roof: { t: 'flat', c: '#8fa7ad' } }),
    P('crate', { u: .3, v: .8, c: '#7ea6c9' }), P('crate', { u: .46, v: .82, c: '#d8b26a' }), ...(lv ? [P('crate', { u: .62, v: .82, c: '#7ea6c9' }), box(.2, .62, .12, .12, 3, '#3f78b8')] : [])];
  A.shipyard = () => [rect(.05, .05, 1.9, 1.9, '#cfc6b4'), rect(.55, .9, 1.35, .7, '#b7b0a2'),
    box(.08, .1, .7, .75, 20, '#c9cfd2', { roof: { t: 'saw', h: 6, n: 3, c: '#a7afb4' }, rollers: 2 }),
    box(.7, 1.05, 1.1, .38, 9, '#7a5b45', { roof: { t: 'flat', c: '#c4a27c' } }), box(1.05, 1.12, .35, .24, 7, '#f3f1ea', { z: 9, roof: { t: 'flat', c: '#c96a5b' }, win: { r: 1, n: 2, m: 1 } }),
    box(1.7, .4, .07, .07, 46, '#e8c873'), box(.9, .4, .87, .06, 4, '#e8c873', { z: 46 }), box(.95, .42, .03, .03, 22, '#55606b', { z: 24 }),
    P('crate', { u: .4, v: 1.2, c: '#d8b26a' }), P('crate', { u: .4, v: 1.45, c: '#7ea6c9' })];
  A.seacafe = (lv) => [rect(.06, .06, .88, .88, '#e6dccb'), box(.12, .14, .5, .42, 12, '#f6f4ee', { roof: { t: 'flat', c: '#3f78b8' }, win: { r: 1, n: 2, m: 1 }, door: 1, awn: '#3f78b8' }),
    ...(lv ? [box(.14, .16, .24, .22, 7, '#f6f4ee', { z: 12, roof: { t: 'flat', c: '#3f78b8' }, win: { r: 1, n: 1, m: 1 } })] : []),
    P('umb', { u: .8, v: .28, c: '#3f78b8' }), P('umb', { u: .8, v: .66, c: '#f1efe6' }), P('umb', { u: .38, v: .86, c: '#3f78b8' }), ...(lv ? [P('umb', { u: .72, v: .9, c: '#e58f7a' })] : [])];

  // the shipyard adds a ship to the voyage fleet
  if (LH.life && LH.life.fleet) {
    const f0 = LH.life.fleet;
    LH.life.fleet = () => f0() + (LH.state && LH.state.counts && LH.state.counts.shipyard ? 1 : 0);
  }
})();
