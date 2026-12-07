/* round-3 UI polish: research, badges, memories, sets, scenarios, land/tree cards, voyages, events, welcome, saves, new continent */
(function () {
  const LH = window.LH, UI = LH.ui, ic = (n) => UI.kit.ic(n), tr = () => LH.lang === 'tr';
  const R = UI.RENDERERS, Ln = (o) => (o ? o[LH.lang] || o.en : '');
  const after = (name, fn) => { const o = R[name]; if (!o) return; R[name] = function (body, arg) { o.call(this, body, arg); try { fn(body, arg); } catch (e) { console.error(e); } UI.kit.hydrateIcons(body); }; };
  const fmt = (n) => Math.round(n).toLocaleString(tr() ? 'tr-TR' : 'en-US');

  // 30 research: an icon per technology, grouped under the stage that opens it
  const TIC = { solar: ['sun', '#e0a43a'], fastbuild: ['wrench', '#7e8c99'], greenroof: ['leaf', '#6f9e5b'], desal: ['drop', '#4f94b8'], quiet: ['moon', '#7d79b8'], logistics: ['cube', '#b38a4a'],
    tourism: ['camera', '#d0786a'], grid: ['bolt', '#d9a32f'], tax: ['coin', '#c99a2e'], transit: ['bus', '#4f86b8'], upkeep: ['gear', '#7e8c99'], growth: ['chart', '#4f9a6a'], massprod: ['factory', '#8a7f74'],
    offline: ['moon', '#6d6aa8'], shops2: ['shop', '#d0786a'], industry2: ['factory', '#8a7f74'], land: ['map', '#6f9e5b'], research2: ['bulb', '#d9a32f'], tour2: ['camera', '#d0786a'], power2: ['bolt', '#d9a32f'],
    happy2: ['smile', '#e0a43a'], export2: ['boat', '#4f86b8'], fastbuild2: ['wrench', '#7e8c99'], tax2: ['bank', '#c99a2e'], fame: ['trophy', '#d9a32f'] };
  after('economy', (body) => {
    if (UI.eTab !== 'research') return;
    const rows = body.querySelectorAll('.group .mrow'), s = LH.state;
    let lastStage = -1;
    LH.TECH.forEach((x, i) => {
      const el = rows[i]; if (!el) return;
      const [n, c] = TIC[x.id] || ['key', '#b38a4a'], done = s.research.done.includes(x.id), on = s.research.cur === x.id;
      const st = el.querySelector('.st');
      st.className = 'st t3' + (done ? ' dn' : '') + (on ? ' on' : ''); st.style.setProperty('--tc', c);
      st.innerHTML = ic(n) + (done ? `<i class="ok">${ic('check')}</i>` : '');
      if (on) { const k = Math.min(1, s.research.pts / x.cost); st.insertAdjacentHTML('beforeend', `<svg class="rr" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="18" class="f" style="stroke-dasharray:${(k * 113).toFixed(1)} 113"/></svg>`); }
      const sg = x.stage || 0;
      if (sg !== lastStage) { lastStage = sg; el.insertAdjacentHTML('beforebegin', `<div class="t3h"><span>${Ln(LH.STAGES[sg].name)}</span><i></i></div>`); }
    });
  });

  // 31 badges: earned ones become medals with ribbons, the rest a quiet outline with a lock
  after('album', (body) => {
    if (UI.gTab !== 'badge') return;
    body.querySelectorAll('.badge-c').forEach((el) => {
      el.classList.add('m3');
      const be = el.querySelector('.be');
      if (el.classList.contains('on')) be.insertAdjacentHTML('beforebegin', '<span class="rib"><i></i><i></i></span>');
      else be.insertAdjacentHTML('beforeend', `<span class="lk">${ic('lock')}</span>`);
    });
  });

  // 32 memories: one heading per day instead of the same day line under every entry
  after('album', (body) => {
    if (UI.gTab !== 'mem') return;
    const j = body.querySelector('.journal'); if (!j) return;
    j.classList.add('j3');
    let last = null;
    j.querySelectorAll('.jr').forEach((row) => {
      const sm = row.querySelector('small'); if (!sm) return;
      const d = sm.textContent;
      if (d !== last) { last = d; row.insertAdjacentHTML('beforebegin', `<div class="jday"><span>${d}</span></div>`); }
      sm.remove();
    });
  });

  // 34 scenarios: a little picture of the map's signature building instead of an emoji
  const SCEN_B = { main: 'house', island: 'bungalow', forest: 'cottage', drought: 'well', paradise: 'beachbar', fjord: 'chalet', archi: 'marina', oasis: 'palm', weekly: 'weeklycup' };
  after('scenarios', (body) => {
    const cards = body.querySelectorAll('.scen');
    LH.SCENARIOS.forEach((sc, i) => {
      const el = cards[i]; if (!el) return;
      const icn = el.querySelector('.scen-ic'), id = SCEN_B[sc.id]; if (!icn || !id || !LH.DEFS[id]) return;
      icn.classList.add('s3'); icn.innerHTML = `<img alt="" src="${LH.render.thumb(id, 0)}">`;
    });
  });

  // 35 land: a mini map of the plot and a stacked bar of what it is made of
  const TCOL = { 0: '#b8cd90', 1: '#7fa462', 2: '#eadcb6', 3: '#a6cfd6', 4: '#7fb2c4', 5: '#c4c993', 6: '#b5b0a2', 7: '#9ecad4' };
  after('land', (body, a) => {
    if (!a) return;
    const Wo = LH.world, p = Wo.getPlot(a.px, a.py), T = Wo.T, n = {};
    for (let i = 0; i < 144; i++) n[p.type[i]] = (n[p.type[i]] || 0) + 1;
    const seg = [[[T.GRASS], tr() ? 'Çayır' : 'Meadow', TCOL[0]], [[T.FOREST], tr() ? 'Orman' : 'Forest', TCOL[1]], [[T.SAND], tr() ? 'Kum' : 'Sand', TCOL[2]], [[T.HILL, T.ROCK], tr() ? 'Tepe' : 'Hills', TCOL[5]], [[T.SEA, T.SHALLOW, T.LAKE], tr() ? 'Su' : 'Water', TCOL[4]]]
      .map(([ks, nm, c]) => [ks.reduce((s, k) => s + (n[k] || 0), 0) / 1.44, nm, c]).filter((x) => x[0] > 0);
    const c = document.createElement('canvas'); c.width = 12; c.height = 12; const g = c.getContext('2d');
    for (let i = 0; i < 144; i++) { g.fillStyle = TCOL[p.type[i]] || '#ccc'; g.fillRect(i % 12, Math.floor(i / 12), 1, 1); }
    const grp = body.querySelector('.group');
    grp.insertAdjacentHTML('beforebegin', `<div class="land3"><div class="lmap"><img alt="" src="${c.toDataURL()}"></div>
      <div class="lbar">${seg.map(([v, , cc]) => `<i style="flex:${v.toFixed(1)};background:${cc}"></i>`).join('')}</div>
      <div class="lkey">${seg.map(([v, nm, cc]) => `<span><i style="background:${cc}"></i>${nm} <b>${LH.lang === 'tr' ? `%${Math.round(v)}` : `${Math.round(v)}%`}</b></span>`).join('')}</div></div>`);
    grp.querySelectorAll('.line').forEach((ln, i) => { if (i > 0) ln.remove(); });
  });

  // 36 tree tile: show what grows there and what clearing it does
  after('tree', (body, a) => {
    if (!a) return;
    const Wo = LH.world, p = Wo.getPlot(Math.floor(a.x / 12), Math.floor(a.y / 12)), k = (a.y - p.py * 12) * 12 + (a.x - p.px * 12), nat = p.nat[k];
    const kind = nat === 2 ? 'pine' : nat === 3 ? 'cherry' : nat === 4 || nat === 5 ? 'bush' : p.type[k] === 1 ? 'pine' : 'tree';
    const act = body.querySelector('.actions');
    act.insertAdjacentHTML('beforebegin', `<div class="tree3"><img alt="" src="${LH.render.thumb(kind, 0)}"><div><b>${tr() ? 'Doğal ağaçlar' : 'Wild trees'}</b><p>${tr() ? 'Bu kare kendi kendine yeşermiş. Temizlersen yerine yol ya da bina yapabilirsin; ağaç geri gelmez.' : 'This tile grew wild on its own. Clear it to build a road or a building here; the trees will not come back.'}</p></div></div>`);
  });

  // 37 voyages: a route line from your pier to the island, and the souvenir chance says what it is
  after('voyages', (body) => {
    body.querySelectorAll('.voy').forEach((v) => {
      const sm = v.querySelector('.mid small'); if (!sm) return;
      const m = sm.textContent.match(/(\d+)\s*\S*$/), mins = m ? m[1] : '';
      v.querySelector('.voy-top').insertAdjacentHTML('afterend', `<div class="route3"><span class="pt">${ic('boat')}</span><i class="ln"><b style="animation-duration:${Math.max(3, Math.min(12, +mins / 6 || 4))}s"></b></i><span class="dur">${mins} ${tr() ? 'dk' : 'min'}</span><i class="ln"></i><span class="pt isl">${ic('flag')}</span></div>`);
      const sv = v.querySelector('.voy-souv'); if (sv && !sv.classList.contains('got')) sv.insertAdjacentHTML('beforeend', `<em>${tr() ? 'hediyelik' : 'souvenir'}</em>`);
    });
  });

  // 39 event cards: an icon for what happened and a coloured edge for good, bad or a choice
  const EIC = { tourist: 'camera', festival: 'sparkle', outage: 'bolt', rain: 'rain', boom: 'chart', company: 'factory', babyboom: 'baby', grant: 'bank', storm: 'storm', fire: 'flag' };
  LH.game.on('event', (ev, info) => {
    const box = document.getElementById('toasts'), el = box && [...box.querySelectorAll('.event:not(.login)')].pop(); if (!el || el.dataset.e3) return;
    el.dataset.e3 = 1;
    const fx = ev.fx || {}, bad = !!ev.fix || Object.values(fx).some((v) => typeof v === 'number' && v < 1 && v > 0) || (fx.happy || 0) < 0;
    const tone = info && (info.choice || info.opts) ? 'ask' : bad ? 'bad' : 'good';
    el.classList.add('e3', 'e3-' + tone);
    const h = el.querySelector('h4'); if (!h) return;
    const k = EIC[ev.id] || (/tour|bus/.test(ev.id) ? 'bus' : /fest|party/.test(ev.id) ? 'sparkle' : 'star');
    h.querySelector('.ic') && h.querySelector('.ic').remove();
    h.insertAdjacentHTML('afterbegin', `<span class="e3i">${ic(k)}</span>`);
    UI.kit.hydrateIcons(el);
  });

  // 40 welcome back: a postcard of the city and how long you were away on a clock dial
  after('welcome', (body, p) => {
    if (!p) return;
    const snap = LH.render.snapshot && LH.render.snapshot(360, 170, 2), cap = 8 * 3600, k = Math.min(1, p.away / cap);
    const h = body.querySelector('.sh-head');
    h.insertAdjacentHTML('afterend', `<div class="wb3">${snap ? `<img alt="" src="${snap}">` : ''}<span class="wbm">${ic('moon')}</span></div>
      <div class="wbbar"><span><i style="width:${(k * 100).toFixed(0)}%"></i></span><small>${tr() ? 'En fazla 8 saatlik kazanç birikir' : 'Up to 8 hours of earnings add up'}</small></div>`);
  });

  // 41 save cards: the stage ring and how close the city is to its next stage
  after('saves', (body) => {
    const list = LH.game.freeSaves(), cards = body.querySelectorAll('.save');
    list.forEach((x, i) => {
      const el = cards[i]; if (!el || (!x.save && !x.live)) return;
      const d = x.live ? LH.state : x.save, sg = d.stage || 0, nx = LH.STAGES[sg + 1], pop = Math.floor(d.pop || 0);
      const k = nx ? Math.min(1, pop / nx.pop) : 1;
      const no = el.querySelector('.save-no');
      if (no) no.outerHTML = `<span class="save-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" class="f" style="stroke-dasharray:${(k * 94.2).toFixed(1)} 94.2"/></svg><b>${sg + 1}</b></span>`;
      const sm = el.querySelector('.save-b small');
      if (sm && nx) sm.insertAdjacentHTML('afterend', `<span class="save-next"><span><i style="width:${(k * 100).toFixed(0)}%"></i></span>${fmt(pop)} / ${fmt(nx.pop)} · ${Ln(nx.name)}</span>`);
    });
  });

  // 42 new continent: a drawn horizon (sea, sun, a boat sailing for a far island) and line icons in the list
  after('sail', (body) => {
    const art = body.querySelector('.sail-art');
    if (art) art.outerHTML = `<div class="sail3"><svg viewBox="0 0 340 120" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="s3sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e3c6"/><stop offset="1" stop-color="#fbefdc"/></linearGradient><linearGradient id="s3sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc0cf"/><stop offset="1" stop-color="#5f97ad"/></linearGradient></defs>
      <rect width="340" height="120" fill="url(#s3sky)"/><circle cx="262" cy="70" r="24" fill="#f6cf6a"/><circle cx="262" cy="70" r="34" fill="#f6cf6a" opacity=".18"/>
      <path d="M0 76 H340 V120 H0Z" fill="url(#s3sea)"/>
      <path d="M232 77 q16 -14 34 -6 q12 -10 22 0 q6 -2 10 6Z" fill="#7a9a6a"/><path d="M252 70 l2 -12 l2 12" stroke="#6b5a48" stroke-width="1.4"/><path d="M254 58 q-7 0 -10 4 M254 58 q7 -1 10 3 M254 58 q-2 -6 -7 -7 M254 58 q3 -6 8 -6" stroke="#5f8a4f" stroke-width="2" fill="none" stroke-linecap="round"/>
      <g class="s3w" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" fill="none" stroke-linecap="round"><path d="M20 92 h18 M70 104 h24 M150 96 h14 M190 108 h22 M300 98 h16"/></g>
      <path d="M60 89 Q100 84 140 88" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 4" fill="none" opacity=".9"/>
      <g class="s3b"><path d="M140 88 h36 l-6 8 h-26z" fill="#b9775d"/><path d="M158 86 V48 L180 84z" fill="#f6f2ea"/><path d="M156 86 V54 L140 84z" fill="#e58f7a"/><path d="M158 48 l9 3 l-9 3z" fill="#4f6782"/></g>
      <path d="M90 30 q6 -5 12 0 q6 -5 12 0" stroke="#7d7f80" stroke-width="1.4" fill="none"/></svg></div>`;
    const icn = ['chart', 'coin', 'flag'];
    body.querySelectorAll('.rec-row > span:first-child').forEach((sp, i) => { sp.className = 'r3'; sp.innerHTML = ic(icn[i] || 'star'); });
    const go = body.querySelector('[data-go]'); if (go) go.innerHTML = `${ic('boat')}${go.textContent.replace('⛵', '').trim()}`;
  });
})();
