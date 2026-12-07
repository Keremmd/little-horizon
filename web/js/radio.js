/* Little Horizon — radio.js. Loaded after coast.js, before guide.js.
 *  - Radio Station (services): music, news and the weather on every home's radio; homes ask for one
 *    ("We can't watch TV at home…") as a citizen request
 *  - A lamp and a bench on one tile: the info panel offers the other one with a single tap */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });
  const UI = LH.ui, G = LH.game, L = LH.L, t = LH.t;
  function B(id, cat, o) { if (LH.DEFS[id]) throw new Error('duplicate building id ' + id); o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; LH.DEF_LIST.push(o); LH.DEFS[id] = o; return o; }
  const { box, rect, P } = LH.ART_KIT;

  B('radiostation', 'services', { stage: 1, cost: 650, svc: 'radio', name: N('Radio Station', 'Radyo Evi'),
    desc: N('Music, news and the weather on every radio in the neighbourhood.', 'Müzik, haberler ve hava durumu mahalledeki her radyoda.'),
    lv: [{ jobs: 4, upk: 16, pw: 2, hap: { r: 9, v: 4 } }, { jobs: 6, upk: 22, pw: 3, up: 900, hap: { r: 11, v: 5 } }] });

  // a studio with an "on air" sign and a red and white mast with a blinking light; level 2 adds a TV section and a taller mast
  LH.ART.radiostation = (lv) => [rect(.06, .06, .88, .88, '#ddd6c6'),
    box(.1, .4, .52, .48, 12, '#eef0ec', { roof: { t: 'flat', c: '#c96a5b' }, win: { r: 1, n: 2, m: 1 }, door: 1, sign: '#c96a5b' }),
    ...(lv ? [box(.14, .44, .26, .26, 7, '#eef0ec', { z: 12, roof: { t: 'flat', c: '#5a6f86' }, win: { r: 1, n: 1, m: 1 } })] : []),
    box(.68, .18, .14, .14, 3, '#b8b1a2', { roof: { t: 'flat', c: '#c9c2b0' } }),
    box(.705, .205, .09, .09, 13, '#e25b4f', { z: 3 }), box(.715, .215, .07, .07, 12, '#f4f1ea', { z: 16 }), box(.725, .225, .05, .05, 11, '#e25b4f', { z: 28 }),
    ...(lv ? [box(.73, .23, .04, .04, 10, '#f4f1ea', { z: 39 })] : []),
    P('spire', { u: .75, v: .25, z: lv ? 49 : 39, h: 8 })];

  // homes ask for it
  LH.REQUESTS.push({ id: 'radio', e: '📻', stage: 1, r: 9, ids: ['radiostation'], text: N('We can\'t watch TV at home. Could we get a radio station?', 'Evde televizyon izleyemiyoruz. Bir radyo evi kurulsa!'), icon: 'info' });

  LH.addStrings('en', { pairOther: 'On the same tile', pairOpen: 'Open' });
  LH.addStrings('tr', { pairOther: 'Aynı karede', pairOpen: 'Aç' });

  // a lamp and a bench sharing a tile: a row that opens the other one
  if (UI.infoHooks) {
    UI.infoHooks.push((b) => {
      const st = LH.state; if (!st || !G.subAt) return '';
      const host = G.at(b.x, b.y), sub = G.subAt(b.x, b.y);
      const sub2 = G.sub2At ? G.sub2At(b.x, b.y) : null;
      let other = b === host ? sub : b === sub ? host : null;
      if (sub2 && (b === sub || b === sub2)) other = b === sub ? sub2 : sub; // a lamp and a bench on a street's pavement
      if (!other) return '';
      return `<button class="about-row pair-row" data-pair="${other.uid}"><img alt="" src="${LH.render.thumb(other.id, other.lv || 0)}"><span><small>${t('pairOther')}</small><b>${L(LH.DEFS[other.id].name)}</b></span><i class="chev">›</i></button>`;
    });
    UI.infoWire.push((body) => {
      const el = body.querySelector('[data-pair]');
      if (el) el.onclick = () => { const o = LH.state.byUid.get(+el.dataset.pair); if (o) { LH.render.selected = o; UI.openSheet('info', o); } };
    });
  }
})();
