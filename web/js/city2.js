/* Little Horizon — v7 "city" content. Loaded after life.js, before main.js.
 *  - attractions: zoo, aquarium and an amusement park (roller coaster, carousel, bumper cars)
 *  - building paint: pick wall and roof colours for homes, shops and services
 *  - municipal policies: switchable decisions with a cost per minute
 *  - neighbourhoods: name your territories; each named area shows its residents and happiness
 * (road types, traffic, rivers and the railway live in roads.js) */
(function () {
  const LH = window.LH;
  const G = LH.game, UI = LH.ui, R = LH.render;
  const N = (en, tr) => ({ en, tr });
  const t = (k, v) => LH.t(k, v), L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const { ic, coin, sfx, haptic, hydrateIcons } = UI.kit;
  const S = () => LH.state;
  const X = () => { const s = S(); if (!s.x) s.x = {}; return s.x; };
  const D = LH.DEF_LIST;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const { box, cyl, rect, tree, P, C } = LH.ART_KIT;
  const A = LH.ART;
  const life = LH.life;

  // ======================================================================================
  // attractions
  // ======================================================================================
  B('zoo', 'shops', { stage: 2, size: 2, cost: 4200, tour: 28, name: N('Zoo', 'Hayvanat Bahçesi'), desc: N('Giraffes, elephants and zebras under the trees.', 'Ağaçların altında zürafalar, filler ve zebralar.'),
    lv: [{ jobs: 10, inc: 260, wa: 4, hap: { r: 6, v: 8 } }, { jobs: 14, inc: 380, wa: 6, up: 5200, hap: { r: 7, v: 10 } }] });
  B('aquarium', 'shops', { stage: 3, size: 2, cost: 7800, tour: 36, tab: 'water', needWater: true, name: N('Aquarium', 'Akvaryum'), desc: N('A glass hall of fish, penguins and a dolphin pool. Build next to water.', 'Balıklar, penguenler ve yunus havuzuyla cam bir salon. Suyun yanına kurulur.'),
    lv: [{ jobs: 16, inc: 460, pw: 6, wa: 8, hap: { r: 6, v: 9 } }] });
  B('funpark', 'shops', { stage: 3, size: 2, cost: 9500, tour: 40, name: N('Amusement Park', 'Lunapark'), desc: N('A roller coaster, a carousel and bumper cars. Loud and bright at night.', 'Hız treni, atlıkarınca ve çarpışan arabalar. Geceleri ışıl ışıl.'),
    lv: [{ jobs: 18, inc: 520, pw: 8, hap: { r: 7, v: 10 } }, { jobs: 24, inc: 720, pw: 10, up: 11000, hap: { r: 8, v: 12 } }] });
  B('carousel', 'decor', { stage: 1, cost: 700, name: N('Carousel', 'Atlıkarınca'), desc: N('Painted horses going round and round.', 'Dönüp duran boyalı atlar.'), lv: [{ upk: 8, pw: 1, hap: { r: 4, v: 6 } }] });

  const fence = (u0, v0, u1, v1, c) => [box(u0, v0, u1 - u0, .03, 3, c), box(u0, v1 - .03, u1 - u0, .03, 3, c), box(u0, v0, .03, v1 - v0, 3, c), box(u1 - .03, v0, .03, v1 - v0, 3, c)];
  A.zoo = (lv) => [rect(.02, .02, 1.96, 1.96, '#a6cc86'), P('path', { pts: [[.9, 1.2], [1.1, 1.2], [1.1, 1.98], [.9, 1.98]] }),
    rect(.12, .12, .95, .95, '#c9d79a'), rect(1.12, .12, .76, .95, '#d9c79a'), P('disc', { u: 1.5, v: .45, r: .16, c: '#86c0cf' }),
    tree(.25, .25, .6, 'palm'), tree(.9, .3, .55, 'oak'), tree(1.75, .25, .45, 'palm'),
    P('animals', { u: .6, v: .62, ru: .24, rv: .22, kinds: ['giraffe', 'zebra', 'giraffe'] }), P('animals', { u: 1.5, v: .7, ru: .2, rv: .18, kinds: lv ? ['elephant', 'lion'] : ['elephant'] }),
    ...fence(.1, .1, 1.08, 1.08, '#9b7a55'), ...fence(1.1, .1, 1.9, 1.08, '#9b7a55'),
    box(.15, 1.3, .6, .5, 12, '#d8b98a', { roof: { t: 'gable', h: 8, c: '#7f9b5b' }, door: 1, win: { r: 1, n: 2, m: 1 } }),
    ...(lv ? [rect(1.25, 1.25, .6, .55, '#86c0cf'), P('animals', { u: 1.55, v: 1.52, ru: .15, rv: .1, kinds: ['flamingo', 'flamingo', 'flamingo'] })] : [tree(1.5, 1.5, .55, 'oak')]),
    P('flag', { u: .9, v: 1.95, z: 0, h: 18, c: '#86b07a' }), P('flag', { u: 1.1, v: 1.95, z: 0, h: 18, c: '#e8c873' })];
  A.aquarium = () => [rect(.02, .02, 1.96, 1.96, '#dcd6c8'), P('disc', { u: 1.45, v: 1.4, r: .42, c: '#6fb1c7' }), P('dolphin', { u: 1.45, v: 1.4 }),
    box(.12, .12, 1.1, 1.0, 22, '#cfe4ec', { roof: { t: 'flat', c: '#e6f1f5' }, win: { r: 2, n: 4, m: 2 }, door: 1 }),
    cyl(.67, .62, .4, 4, '#bcd9e4', { z: 22, topc: '#d9edf3' }), cyl(.67, .62, .28, 4, '#a9cfde', { z: 26, topc: '#cde6ee' }), cyl(.67, .62, .14, 3, '#96c4d6', { z: 30, topc: '#bfe0ea' }),
    box(1.3, .2, .55, .5, 10, '#f3f1ea', { roof: { t: 'flat', c: '#7ea6c9' } }), rect(.25, 1.35, .6, .45, '#e9eef0'), rect(.3, 1.62, .5, .14, '#9fcbd8'),
    P('animals', { u: .55, v: 1.5, ru: .18, rv: .08, kinds: ['penguin', 'penguin', 'penguin'] })];
  A.funpark = (lv) => [rect(.02, .02, 1.96, 1.96, '#e2d8c4'), rect(1.1, 1.1, .8, .8, '#cfc6b4'),
    P('coaster', { u: .62, v: .62, ru: .5, rv: .48, z0: 4, h: lv ? 34 : 26, c: '#d9584a' }),
    P('bumper', { u0: 1.15, v0: 1.15, u1: 1.85, v1: 1.85 }), box(1.1, 1.1, .8, .03, 4, '#e8c873'), box(1.1, 1.87, .8, .03, 4, '#e8c873'),
    cyl(1.5, .5, .32, 3, '#e9e2d2'), P('carousel', { u: 1.5, v: .5, r: .28, z: 3 }), cyl(1.5, .5, .34, 2, '#e58f7a', { z: 20, topc: '#f6f2ea', bands: '#f6f2ea' }),
    box(.2, 1.45, .45, .4, 9, '#f6f2ea', { roof: { t: 'flat', c: '#e58f7a' } }), P('umb', { u: .85, v: 1.75, c: '#7ea6c9' }), P('lights', { u0: .1, u1: 1.0, v: 1.95, z: 12 }),
    ...(lv ? [P('wheel', { u: .45, v: 1.55, z: 34, r: 28 })] : [])];
  A.carousel = () => [rect(.08, .08, .84, .84, '#e8e1d2'), cyl(.5, .5, .4, 3, '#e9e2d2'), P('carousel', { u: .5, v: .5, r: .34, z: 3 }), cyl(.5, .5, .42, 2, '#e58f7a', { z: 20, topc: '#f6f2ea', bands: '#f6f2ea' })];

  // ======================================================================================
  // building paint (homes, shops, services, decor; not landmarks, roads or nature)
  // ======================================================================================
  const WALLS = ['#f3f1ea', '#efe1c6', '#f2d4c4', '#e9b7c4', '#cfe0ea', '#d4e3c6', '#e8c873', '#c98d70', '#9fb3c8', '#b8b2a7'];
  const ROOFS = ['#c98a6a', '#b9775d', '#7e8c99', '#5d6f86', '#6d7d6a', '#5f8b5b', '#3f78b8', '#8a5a48', '#3c3f44', '#e8c873'];
  life.WALLS = WALLS; life.ROOFS = ROOFS;
  const paintable = (def) => ['homes', 'shops', 'services', 'industry'].includes(def.cat) && def.tab !== 'landmark';
  // swap the colours of the big walls and the roofs of a building's art (cached per building, level and paint)
  const paintCache = new Map();
  R.paintParts = function (b, parts) {
    const pt = b.paint;
    if (!pt || (!pt.w && !pt.r)) return parts;
    const key = b.id + ':' + (b.lv || 0) + ':' + (pt.w || '') + ':' + (pt.r || '') + ':' + (parts.__k || ''); // __k: turned to face the road (render.js)
    let out = paintCache.get(key);
    if (out) return out;
    out = parts.map((q) => {
      if (q.k !== 'box' || !(q.h >= 8) || q.w < 0.2 || q.d < 0.2) return q;
      const n = Object.assign({}, q);
      if (pt.w && !/^#(a9c3d1|bcd2de|cfe4ec|c7d9e1)$/i.test(q.c)) n.c = pt.w; // keep glass as glass
      if (pt.r && q.roof && q.roof.t !== 'flat') n.roof = Object.assign({}, q.roof, { c: pt.r });
      else if (pt.r && q.roof && q.roof.t === 'flat' && q.roof.c) n.roof = Object.assign({}, q.roof, { c: pt.r });
      return n;
    });
    paintCache.set(key, out);
    if (paintCache.size > 3000) paintCache.clear();
    return out;
  };
  UI.infoHooks.push((b, def, building) => {
    if (building || !paintable(def)) return '';
    const pt = b.paint || {};
    const sw = (list, k) => list.map((c) => `<button class="swatch ${pt[k] === c ? 'on' : ''}" style="--sw:${c}" data-paint="${k}:${c}" aria-label="${c}"></button>`).join('');
    return `<details class="paint" ${UI.paintOpen ? 'open' : ''}><summary>${ic('pen')}${t('paint')}${pt.w || pt.r ? `<span class="pdots"><i style="background:${pt.w || 'transparent'}"></i><i style="background:${pt.r || 'transparent'}"></i></span>` : ''}</summary>
      <div class="pprev"><img alt="" src="${R.thumb(b.id, b.lv || 0, 0, b.paint)}"></div>
      <div class="prow"><small>${t('paintWall')}</small><div class="swatches">${sw(WALLS, 'w')}</div></div>
      <div class="prow"><small>${t('paintRoof')}</small><div class="swatches">${sw(ROOFS, 'r')}</div></div>
      ${pt.w || pt.r ? `<button class="linkbtn" data-paint="reset">${t('paintReset')}</button>` : ''}</details>`;
  });
  UI.infoWire.push((body, b) => {
    const d = body.querySelector('details.paint');
    // opening the panel brings the preview and the colours into view together
    if (d) d.addEventListener('toggle', () => { UI.paintOpen = d.open; if (d.open) requestAnimationFrame(() => d.scrollIntoView({ block: 'end', behavior: 'smooth' })); });
    body.querySelectorAll('[data-paint]').forEach((el) => (el.onclick = () => {
      const v = el.dataset.paint;
      if (v === 'reset') delete b.paint;
      else { const [k, c] = v.split(':'); b.paint = Object.assign({}, b.paint || {}, { [k]: c }); }
      sfx('tap'); haptic('light'); G.save();
      if (v === 'reset') { UI.rerender(); return; }
      // update in place: the preview next to the colours, the picture at the top and the chosen swatch
      const src = R.thumb(b.id, b.lv || 0, 0, b.paint);
      body.querySelectorAll('.pprev img, .info-hero img').forEach((im) => (im.src = src));
      const [k] = v.split(':');
      body.querySelectorAll(`[data-paint^="${k}:"]`).forEach((x) => x.classList.toggle('on', x === el));
      const dots = body.querySelectorAll('.pdots i'); if (dots.length === 2) { dots[0].style.background = b.paint.w || 'transparent'; dots[1].style.background = b.paint.r || 'transparent'; }
      const pv = body.querySelector('.pprev'); if (pv) { pv.classList.remove('pop'); void pv.offsetWidth; pv.classList.add('pop'); }
      if (!body.querySelector('[data-paint="reset"]')) UI.rerender(); // first colour: show the reset link and the dots
    }));
  });

  // ======================================================================================
  // municipal policies
  // ======================================================================================
  const POL = (LH.POLICIES = [
    { id: 'carfree', e: '🚲', stage: 1, cost: 20, fx: { happy: 4, shop: 0.92, traffic: 0.6 }, name: N('Car-free Sundays', 'Arabasız Pazar'), desc: N('+4 happiness, less traffic, shops −8%.', '+4 mutluluk, daha az trafik, dükkânlar −%8.') },
    { id: 'nightmarket', e: '🏮', stage: 2, cost: 45, fx: { shop: 1.12, happy: 2 }, name: N('Night Market', 'Gece Pazarı'), desc: N('Shops +12%, +2 happiness.', 'Dükkânlar +%12, +2 mutluluk.') },
    { id: 'zerowaste', e: '♻️', stage: 2, cost: 50, fx: { happy: 3, waterUse: 0.9 }, name: N('Zero Waste', 'Sıfır Atık'), desc: N('+3 happiness, water use −10%.', '+3 mutluluk, su kullanımı −%10.') },
    { id: 'freebus', e: '🚌', stage: 2, cost: 60, need: 'busstop', fx: { happy: 3, traffic: 0.7 }, name: N('Free Buses', 'Ücretsiz Otobüs'), desc: N('+3 happiness, traffic −30%. Needs a bus station.', '+3 mutluluk, trafik −%30. Otobüs durağı gerekir.') },
    { id: 'tourism', e: '📸', stage: 2, cost: 80, fx: { tour: 1.25 }, name: N('Visit Campaign', 'Tanıtım Kampanyası'), desc: N('Tourists +25%.', 'Turistler +%25.') },
    { id: 'family', e: '👶', stage: 1, cost: 40, fx: { growth: 1.3, happy: 1 }, name: N('Family Support', 'Aile Desteği'), desc: N('Homes fill 30% faster, +1 happiness.', 'Evler %30 daha hızlı dolar, +1 mutluluk.') },
    { id: 'lights', e: '💡', stage: 3, cost: 70, fx: { happy: 2, tour: 1.1 }, name: N('Festive Lights', 'Şehir Işıklandırması'), desc: N('+2 happiness, tourists +10%.', '+2 mutluluk, turistler +%10.') },
    { id: 'tax', e: '🏦', stage: 3, cost: 0, fx: { all: 1.08, happy: -4 }, name: N('Business Tax', 'İşletme Vergisi'), desc: N('All income +8%, −4 happiness. Free.', 'Tüm gelir +%8, −4 mutluluk. Ücretsiz.') },
  ]);
  const polCost = (p) => Math.round((p.cost * G.evScale()) / 5) * 5;
  life.polCost = polCost;
  life.policies = () => (S() && S().x && S().x.pol) || [];
  life.policyFx = function () {
    const st = S(), f = {};
    if (!st || st.demo || !st.x || !st.x.pol) return f;
    for (const id of st.x.pol) {
      const p = POL.find((q) => q.id === id);
      if (!p) continue;
      for (const k in p.fx) f[k] = k === 'happy' ? (f[k] || 0) + p.fx[k] : (f[k] || 1) * p.fx[k];
    }
    return f;
  };
  life.policyUpkeep = () => life.policies().reduce((a, id) => { const p = POL.find((q) => q.id === id); return a + (p ? polCost(p) : 0); }, 0);
  life.togglePolicy = function (id) {
    const x = X(), p = POL.find((q) => q.id === id);
    x.pol = x.pol || [];
    if (x.pol.includes(id)) { x.pol = x.pol.filter((q) => q !== id); G.refresh(); return true; }
    if (!p || S().stage < p.stage || (p.need && !S().counts[p.need])) return false;
    if (x.pol.length >= life.polSlots()) return false;
    x.pol.push(id); G.refresh();
    return true;
  };
  life.polSlots = () => 2 + Math.floor((S().stage || 0) / 2);
  UI.RENDERERS.policies = function (body) {
    const st = S(), on = life.policies(), slots = life.polSlots(), up = life.policyUpkeep();
    body.innerHTML = `<div class="sh-head"><h2>${t('policies')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <p class="voy-intro">${t('polIntro', { n: slots })}</p>
      <div class="kpi"><div><small>${t('polActive')}</small><b>${on.length}/${slots}</b><span class="meter"><span style="width:${(on.length / slots) * 100}%"></span></span></div>
        <div><small>${t('polUpkeep')}</small><b>−${fmt(up)}${t('perMinS')}</b><span class="meter amber"><span style="width:${Math.min(100, up / 4)}%"></span></span></div></div>
      <div class="group">${POL.map((p) => {
        const act = on.includes(p.id), lock = st.stage < p.stage, need = p.need && !st.counts[p.need];
        const dis = !act && (lock || need || on.length >= slots);
        return `<div class="pol ${act ? 'on' : ''}"><span class="pe2 ${act ? 'on' : ''}">${UI.icon(({ carfree: 'bike', nightmarket: 'lantern', zerowaste: 'recycle', freebus: 'bus', tourism: 'camera', family: 'baby', lights: 'bulb', tax: 'bank' })[p.id] || 'flag')}</span><div class="mid"><b>${L(p.name)}</b><small>${L(p.desc)}</small>
          <small class="pc">${lock ? `${ic('lock')}${t('needsStage', { s: L(LH.STAGES[p.stage].name) })}` : p.cost ? `${coin}${fmt(polCost(p))}${t('perMinS')}` : t('free')}</small></div>
          <button class="toggle ${act ? 'on' : ''}" data-pol="${p.id}" ${dis ? 'disabled' : ''} role="switch" aria-checked="${act}" aria-label="${L(p.name)}"></button></div>`;
      }).join('')}</div>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const b = e.target.closest('[data-pol]');
      if (!b || b.disabled) return;
      if (life.togglePolicy(b.dataset.pol)) { sfx('tap'); haptic('medium'); UI.refreshHUD(); UI.rerender(); } else { sfx('error'); }
    };
  };
  UI.infoHooks.push((b, def, building) => (b.id === 'cityhall' && !building ? `<div class="actions" style="margin-bottom:12px"><button class="btn dark" data-polopen>${ic('flag')}${t('policies')}${life.policies().length ? ` · ${life.policies().length}` : ''}</button></div>` : ''));
  UI.infoWire.push((body) => { const p = body.querySelector('[data-polopen]'); if (p) p.onclick = () => { sfx('tap'); UI.openSheet('policies'); }; });

  // ======================================================================================
  // neighbourhoods: named territories
  // ======================================================================================
  life.districts = function () {
    const st = S(), names = (st.x && st.x.dist) || {}, by = {};
    const fill = st.econ && st.econ.cap ? Math.min(1, st.pop / st.econ.cap) : 0;
    for (const k in names) { const n = names[k]; if (!n) continue; (by[n] = by[n] || { name: n, plots: [], pop: 0, homes: 0, hap: 0, jobs: 0 }).plots.push(k); }
    for (const b of st.blist) {
      if (b.bt > 0) continue;
      const k = Math.floor(b.x / 12) + ',' + Math.floor(b.y / 12), n = names[k];
      if (!n) continue;
      const def = LH.DEFS[b.id], Lv = def.lv[b.lv || 0], d = by[n];
      if (def.cat === 'homes') { d.homes++; d.pop += (Lv.pop || 0) * fill; d.hap += b.happy || 0; }
      if (Lv.jobs) d.jobs += Lv.jobs;
    }
    return Object.values(by).map((d) => Object.assign(d, { hap: d.homes ? Math.round(d.hap / d.homes) : 0 }));
  };
  life.nameDistrict = function (px, py, name) {
    const x = X(); x.dist = x.dist || {};
    name = String(name || '').trim().slice(0, 22);
    if (name) x.dist[px + ',' + py] = name; else delete x.dist[px + ',' + py];
    G.save();
  };
  // name labels at the middle of each named area, drawn by the renderer when zoomed out a little
  R.districtLabels = function () {
    const st = S();
    if (!st || !st.x || !st.x.dist || R.menuMode) return [];
    const groups = {};
    for (const k in st.x.dist) { const n = st.x.dist[k]; const [px, py] = k.split(',').map(Number); (groups[n] = groups[n] || []).push([px, py]); }
    return Object.entries(groups).map(([n, ps]) => { let u = 0, v = 0; for (const [px, py] of ps) { u += px * 12 + 6; v += py * 12 + 6; } return { name: n, u: u / ps.length, v: v / ps.length }; });
  };
  UI.RENDERERS.districts = function (body, arg) {
    const list = life.districts();
    const cur = arg && arg.px != null ? (X().dist || {})[arg.px + ',' + arg.py] || '' : null;
    body.innerHTML = `<div class="sh-head"><h2>${t('districts')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      ${cur != null ? `<div class="group"><h3>${t('distThis')}</h3><div class="dist-edit"><input class="rn-in" maxlength="22" value="${UI.esc(cur)}" placeholder="${t('distPh')}" list="distNames">
        <datalist id="distNames">${list.map((d) => `<option value="${UI.esc(d.name)}">`).join('')}</datalist><button class="btn primary" data-dsave>${t('save')}</button></div>
        <p class="fine" style="text-align:left;margin:6px 0 12px">${t('distHint')}</p></div>` : ''}
      ${list.length ? `<div class="group"><h3>${t('districts')}</h3>${list.map((d) => `<div class="dist"><div class="mid"><b>${UI.esc(d.name)}</b><small>${t('distPlots', { n: d.plots.length })}</small></div>
        <span class="dv">${ic('person')}${fmt(Math.round(d.pop))}</span><span class="dv ${d.hap < 45 ? 'neg' : ''}">${ic('smile')}${d.homes ? d.hap + '%' : '—'}</span><span class="dv">${ic('cube')}${fmt(d.jobs)}</span></div>`).join('')}</div>`
        : `<p class="empty">${t('distEmpty')}</p>`}`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    const sv = body.querySelector('[data-dsave]');
    if (sv) {
      const inp = body.querySelector('.rn-in');
      const go = () => { life.nameDistrict(arg.px, arg.py, inp.value); sfx('tap'); haptic('light'); UI.toast(inp.value.trim() ? `${ic('map')} ${UI.esc(inp.value.trim())}` : t('distCleared'), 'good', 1800); UI.rerender(); };
      sv.onclick = go;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    }
  };

  // ======================================================================================
  // policies feed the economy: effects through activeFx, cost through upkeep (per minute)
  // ======================================================================================
  G.hooks.fx.push(() => { const f = Object.assign({}, life.policyFx()); delete f.happy; return f; });
  G.hooks.hap.push(() => { const v = life.policyFx().happy || 0; return v ? { k: t('policies'), v } : null; });
  G.hooks.upk.push((st) => (st.demo ? 0 : life.policyUpkeep()));

  // ======================================================================================
  // strings
  // ======================================================================================
  LH.addStrings('en', {
    paint: 'Paint', paintWall: 'Walls', paintRoof: 'Roof', paintReset: 'Original colours',
    policies: 'Policies', polIntro: 'Decisions you can switch on and off at any time. You can run {n} at once; more slots open as the town grows.', polActive: 'Active', polUpkeep: 'Cost', free: 'Free',
    districts: 'Neighbourhoods', distThis: 'Name this area', distPh: 'e.g. Harbour Quarter', distHint: 'Give the same name to neighbouring plots to join them into one neighbourhood. Leave empty to remove.',
    distPlots: '{n} plots', distEmpty: 'No neighbourhoods yet. Open Land, tap one of your plots and give it a name.', distCleared: 'Name removed', save: 'Save', nameArea: 'Name the area',
    landHint: 'Tap a highlighted plot to unlock it, or one of yours to name it',
  });
  LH.addStrings('tr', {
    paint: 'Boya', paintWall: 'Duvar', paintRoof: 'Çatı', paintReset: 'Orijinal renkler',
    policies: 'Belediye kararları', polIntro: 'İstediğin zaman açıp kapatabileceğin kararlar. Aynı anda {n} tanesi yürürlükte olabilir; şehir büyüdükçe yer açılır.', polActive: 'Yürürlükte', polUpkeep: 'Maliyet', free: 'Ücretsiz',
    districts: 'Mahalleler', distThis: 'Bu bölgeye ad ver', distPh: 'ör. Liman Mahallesi', distHint: 'Komşu arazilere aynı adı verirsen tek bir mahalle olurlar. Silmek için boş bırak.',
    distPlots: '{n} arazi', distEmpty: 'Henüz mahalle yok. Arazi\'yi aç, arazilerinden birine dokun ve ona bir ad ver.', distCleared: 'Ad kaldırıldı', save: 'Kaydet', nameArea: 'Bölgeye ad ver',
    landHint: 'Açmak için vurgulanan araziye, ad vermek için kendi arazine dokun',
  });
})();
