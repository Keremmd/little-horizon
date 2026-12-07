/* round-5 UI: short big numbers, menu continue card, HUD pills, sheet icons, settings cards, store, build, saves, info, achievements, guide, policies */
(function () {
  const LH = window.LH, UI = LH.ui, ic = (n) => UI.kit.ic(n), tr = () => LH.lang === 'tr';
  const R = UI.RENDERERS, Ln = (o) => (o ? (typeof o === 'string' ? o : o[LH.lang] || o.en) : '');
  const after = (name, fn) => { const o = R[name]; if (!o) return; R[name] = function (body, arg) { o.call(this, body, arg); try { fn(body, arg); } catch (e) { console.error(e); } UI.kit.hydrateIcons(body); }; };
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // big numbers: thousand, million, billion and trillion get their own short word instead of an endless "M"
  LH.short = function (n) {
    // [shown from, divide by, word]: thousands only kick in at 100 000 so 12 345 stays exact
    const a = Math.abs(n), loc = tr() ? 'tr-TR' : 'en-US', S = tr() ? [[1e12, 1e12, ' Tn'], [1e9, 1e9, ' Mr'], [1e6, 1e6, ' Mn'], [1e5, 1e3, ' B']] : [[1e12, 1e12, 'T'], [1e9, 1e9, 'B'], [1e6, 1e6, 'M'], [1e5, 1e3, 'K']];
    const out = (v, suf) => (n / v).toLocaleString(loc, { maximumFractionDigits: a / v >= 100 ? 0 : 1 }) + suf;
    // 999 940 910 would round to "1.000 Mn": it is "1 Mr" then
    for (let i = 0; i < S.length; i++) { const [from, v, suf] = S[i]; if (a >= from) return a / v >= 999.5 && i ? out(S[i - 1][1], S[i - 1][2]) : out(v, suf); }
    return Math.round(n).toLocaleString(loc);
  };

  // main menu: continue card with a picture of the city, tiles with a line each
  let shot0 = null; // the city picture, kept so a language switch shows the same one
  const decorateMenu = () => {
    try {
      const m = document.getElementById('menu'), G = LH.game;
      const c = $('#mContinue');
      if (c && !c.hidden && !c.querySelector('.mc5') && G.hasSave()) {
        const last = G.meta().last || 'main', s = G.peek(last) || {}, shot = (shot0 && shot0.k === last && shot0.src) || (LH.render.snapshot ? LH.render.snapshot(160, 160, 1.2) : null);
        if (shot) shot0 = { k: last, src: shot };
        c.classList.add('mc5w');
        const cal = '<i class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M9 3.5v4M15 3.5v4"/></svg></i>';
        const go = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'; // an arrow: symmetric, so it sits dead centre
        c.innerHTML = `<span class="mc5">${shot ? `<img alt="" src="${shot}">` : ''}</span><span class="mc5-t"><small>${tr() ? 'Kaldığın yerden devam et' : 'Pick up where you left off'}</small><b>${esc(G.slotName(last))}</b>
          <span class="mc5-k"><span>${ic('person')}${LH.short(Math.floor(s.pop || 0))}</span><span><i class="coin"></i>${LH.short(s.gold || 0)}</span><span>${cal}${tr() ? 'Gün' : 'Day'} ${s.day || 1}</span></span></span><span class="mc5-go" aria-hidden="true">${go}</span>`;
      }
      const sub = { mSaves: tr() ? 'Şehirlerin' : 'Your towns', mAch: tr() ? 'Madalyaların' : 'Your medals', mSet: tr() ? 'Ses ve dil' : 'Sound, language' };
      for (const id in sub) { const b = document.getElementById(id); if (b && !b.querySelector('.t5')) b.insertAdjacentHTML('beforeend', `<small class="t5">${sub[id]}</small>`); }
      UI.kit.hydrateIcons(m);
    } catch (e) { console.error(e); }
  };
  const menu0 = UI.showMenu;
  UI.showMenu = function () { shot0 = null; menu0.apply(this, arguments); decorateMenu(); };
  UI.afterText = () => { if (document.body.classList.contains('menu')) decorateMenu(); };
  // main.js shows the first menu before this file loads
  if (document.body.classList.contains('menu')) decorateMenu();

  // net income: a small green pill with an arrow and "/min" so it reads as a rate, not a second balance
  // clock: the day number next to the season, the speed control moved out to its own button
  // goal card: a softer card with a progress edge
  const tick = () => {
    const s = LH.state; if (!s) return;
    const net = document.querySelector('#res [data-k="net"]');
    if (net && !net.classList.contains('n34')) { net.classList.add('n34'); net.parentElement.classList.add('g34'); }
    const ck = $('#clockChip');
    if (ck && ck.querySelector('small')) {
      const sp = ck.querySelector('small .spd'); if (sp) { ck.appendChild(sp); ck.classList.add('ck5'); }
      let dl = ck.querySelector('.day5'); if (!dl) { ck.querySelector('small').insertAdjacentHTML('afterbegin', '<span class="day5"></span>'); dl = ck.querySelector('.day5'); }
      const dt = (tr() ? 'Gün ' : 'Day ') + (s.day || 1); if (dl.textContent !== dt) dl.textContent = dt;
    }
    const gc = $('#goalCard'); if (gc) gc.classList.add('g35');
  };
  setInterval(tick, 400);

  // every sheet title gets a small tinted icon of what it is
  const SHI = { settings: ['gear', '#6f7a72'], store: ['coin', '#c99a2e'], views: ['layers', '#5a7aa6'], build: ['cube', '#4a6f53'], saves: ['book', '#7b62b3'], missions: ['flag', '#c47a2c'], guide: ['help', '#3d8a8f'], policies: ['bank', '#8a6a3a'], widgets: ['widgets', '#5f97c9'], economy: ['chart', '#4f9a6a'] };
  Object.keys(SHI).forEach((k) => after(k, (body) => {
    const h = body.querySelector('.sh-head h2'); if (!h || h.querySelector('.shi5')) return;
    // a subtitle (e.g. "1/3 saves") goes under the title, beside the icon, not on top of it
    const sm = h.querySelector(':scope > small');
    if (sm) { const w = document.createElement('span'); w.className = 'sh5t'; while (h.firstChild) w.appendChild(h.firstChild); h.appendChild(w); }
    h.insertAdjacentHTML('afterbegin', `<span class="shi5" style="--c:${SHI[k][1]}">${ic(SHI[k][0])}</span>`);
    body.querySelector('.sh-head').classList.add('sh5');
  }));

  // settings: section titles with icons, sliders fill up to the knob
  // settings: the city's name on a card with its picture; game actions as four tiles
  after('settings', (body) => {
    {
      body.classList.add('s40');
      const icn = ['globe', 'vol2', 'vol2', 'cube'], H = body.querySelectorAll('.group h3');
      const map = { 0: 'link', 1: 'vol2', 2: 'sparkle', 3: 'play' };
      H.forEach((h, i) => { if (!h.querySelector('.ic5')) h.insertAdjacentHTML('afterbegin', `<span class="ic5">${ic(map[i] || icn[i] || 'star')}</span>`); });
      body.querySelectorAll('.rng2 input').forEach((inp) => { const up = () => inp.style.setProperty('--v', inp.value + '%'); inp.addEventListener('input', up); up(); });
    }
    {
      const ln = body.querySelector('[data-rn="main"]'), line = ln && ln.closest('.line');
      if (line) {
        const shot = LH.render.snapshot ? LH.render.snapshot(150, 110, 1.2) : null, s = LH.state;
        line.classList.add('city5');
        line.insertAdjacentHTML('afterbegin', `<span class="c5i">${shot ? `<img alt="" src="${shot}">` : ''}</span>`);
        line.querySelector('.k').innerHTML = `<small>${tr() ? 'Şehrin' : 'Your town'}</small>`;
        line.querySelector('.k').insertAdjacentElement('beforeend', ln);
        line.insertAdjacentHTML('beforeend', `<span class="c5s">${Ln(LH.STAGES[s.stage || 0].name)} · ${LH.short(Math.floor(s.pop || 0))} ${tr() ? 'kişi' : 'people'}</span>`);
        line.querySelector('.k').appendChild(line.querySelector('.c5s'));
      }
      const acts = body.querySelectorAll('.group .actions');
      if (acts.length >= 2) {
        const g = document.createElement('div'); g.className = 'tiles5';
        const sub = { 'data-menu': tr() ? 'Şehir kayıtlı kalır' : 'Your town stays saved', 'data-new': tr() ? 'Boş bir yuvada' : 'In an empty slot', 'data-saves': tr() ? 'Yuvalar arası geç' : 'Switch towns', 'data-savenow': tr() ? 'Otomatik kayıt açık' : 'Autosave is on' };
        acts.forEach((a) => a.querySelectorAll('.btn').forEach((b) => { const k = Object.keys(sub).find((x) => b.hasAttribute(x)); if (k) b.insertAdjacentHTML('beforeend', `<small>${sub[k]}</small>`); g.appendChild(b); }));
        acts[0].replaceWith(g); acts[1].remove();
      }
    }
  });

  // store: a calm offline note and shimmering price placeholders instead of "price pending" on every button
  // store: each gold pack says what it would build in your town
  after('store', (body) => {
    {
      body.classList.add('st42');
      const off = body.querySelector('.shop-off2');
      if (off) { off.querySelector('p').innerHTML = `<b>${tr() ? 'Mağaza çevrimdışı' : 'Store is offline'}</b><small>${tr() ? 'Fiyatlar bağlanınca görünür.' : 'Prices appear once you are online.'}</small>`; off.querySelector('.so-ic').innerHTML = ic('link'); }
      // still loading: a shimmer; offline: say plainly when the price will show (an empty shimmering button looked broken)
      body.querySelectorAll('.poff').forEach((p) => { p.innerHTML = off ? `<span class="poff5">${tr() ? 'Bağlanınca' : 'When online'}</span>` : '<span class="shim5"></span>'; });
    }
    {
      const house = (LH.DEFS.house && LH.DEFS.house.cost) || 120, school = (LH.DEFS.school && LH.DEFS.school.cost) || 800;
      body.querySelectorAll('.pack').forEach((p) => {
        const g = +String(p.dataset.buy || '').split('.').pop(); if (!g) return;
        p.classList.add('pk43');
        const big = g >= 10000, n = Math.floor(g / (big ? school : house));
        p.querySelector('small').insertAdjacentHTML('afterend', `<span class="buys5">${ic(big ? 'book' : 'home')}≈ ${n} ${big ? (tr() ? 'okul' : 'schools') : (tr() ? 'ev' : 'houses')}</span>`);
      });
    }
  });

  // build: when a building costs more than you have, the card says how much is missing
  // build: category chips show how many buildings they hold, the row fades out at its edge
  after('build', (body) => {
    {
      const g = LH.state.gold || 0;
      body.querySelectorAll('.card[data-id]:not(.locked)').forEach((c) => {
        const d = LH.DEFS[c.dataset.id], ce = c.querySelector('.cost'), cost = ce ? +(ce.textContent.replace(/\D/g, '') || 0) : 0; if (!d || !cost) return;
        const sz = d.size || 1; c.querySelector('.th').insertAdjacentHTML('beforeend', `<span class="sz5">${sz}×${sz}</span>`);
        if (cost > g) { c.classList.add('poor5'); const ct = c.querySelector('.cost'); if (ct) ct.insertAdjacentHTML('afterend', `<span class="miss5">${LH.short(cost - g)} ${tr() ? 'eksik' : 'short'}</span>`); }
      });
    }
    {
      const chips = body.querySelector('.chips'); if (!chips) return;
      chips.parentElement.classList.add('ch46');
      const all = Object.keys(LH.DEFS).map((k) => LH.DEFS[k]);
      chips.querySelectorAll('button[data-cat]').forEach((b) => {
        const cat = b.dataset.cat; if (cat === 'fav') return;
        const n = all.filter((d) => d.cat === cat && !d.hidden).length; if (n) b.insertAdjacentHTML('beforeend', `<em class="n5">${n}</em>`);
      });
    }
  });

  // saves: each town shows its own picture and stage; empty slots look like an open plot
  after('saves', (body) => {
    body.classList.add('sv47');
    const live = body.querySelector('.save.live .save-ring');
    if (live && LH.render.snapshot) { const shot = LH.render.snapshot(150, 150, 1.2); if (shot) live.outerHTML = `<span class="sv5"><img alt="" src="${shot}"><b>${live.querySelector('b') ? live.querySelector('b').textContent : ''}</b></span>`; }
    body.querySelectorAll('.save.empty .save-no').forEach((n) => { n.outerHTML = `<span class="sv5 e"><i></i>${ic('plus')}</span>`; });
  });

  // building card header: the level as numbered steps with "level 1 of 3" and the category as a chip
  after('info', (body, b) => {
    if (!b) return;
    const d = LH.DEFS[b.id], hero = body.querySelector('.info-hero'); if (!d || !hero) return;
    hero.classList.add('ih48');
    const n = d.lv.length, lv = (b.lv || 0) + 1, dots = hero.querySelector('.lvdots');
    const CAT = { homes: ['home', '#e0a27c'], shops: ['shop', '#7ea6c9'], industry: ['factory', '#a8a092'], services: ['heart', '#c27b9a'], utilities: ['bolt', '#e2b85c'], nature: ['leaf', '#86b07a'], decor: ['sparkle', '#b49ad0'], water: ['boat', '#5fb3c4'], landmark: ['star', '#d4a24c'], roads: ['road', '#9a9a9a'] };
    const [ci, cc] = CAT[d.cat] || ['cube', '#8b8a82'];
    if (dots) dots.outerHTML = `<div class="lv48">${n > 1 ? `<span class="steps">${Array.from({ length: n }, (_, i) => `<i class="${i < lv ? 'on' : ''}">${i + 1}</i>`).join('')}</span><small>${tr() ? `Seviye ${lv}/${n}` : `Level ${lv} of ${n}`}</small>` : ''}<span class="cat5" style="--c:${cc}">${ic(ci)}${catName(d.cat)}</span></div>`;
  });
  const catName = (c) => ({ homes: ['Konut', 'Homes'], shops: ['Ticaret', 'Shops'], industry: ['Sanayi', 'Industry'], services: ['Hizmet', 'Services'], utilities: ['Altyapı', 'Utilities'], nature: ['Doğa', 'Nature'], decor: ['Süsleme', 'Decor'], water: ['Kıyı', 'Coast'], landmark: ['Simge', 'Landmark'], roads: ['Yollar', 'Roads'] }[c] || [c, c])[tr() ? 0 : 1];

  // achievements: rewards waiting to be collected glow, and one button collects them all
  after('missions', (body) => {
    if (UI.mTab === 'ach') {
      const cl = body.querySelectorAll('.mrow .claim');
      cl.forEach((c) => c.closest('.mrow').classList.add('rdy5'));
      if (cl.length > 1 && !body.querySelector('.all5')) {
        const kpi = body.querySelector('.kpi');
        let sum = 0; cl.forEach((c) => { const r = c.closest('.mrow').querySelector('.rw'); if (r) sum += +(r.textContent.replace(/\D/g, '') || 0); });
        kpi.insertAdjacentHTML('afterend', `<button class="all5">${ic('trophy')}<span><b>${tr() ? `${cl.length} ödül hazır` : `${cl.length} rewards ready`}</b><small>${tr() ? 'Hepsini tek dokunuşla al' : 'Collect them all at once'}</small></span><em><i class="coin"></i>${LH.short(sum)}</em></button>`);
        body.querySelector('.all5').onclick = () => { body.querySelectorAll('.mrow .claim').forEach((c) => c.click()); };
      }
    }
  });

  // guide: how many chapters you have opened, a bar, and a reading time on each chapter
  after('guide', (body, arg) => {
    const s = LH.state; if (!s) return;
    s.x = s.x || {}; const seen = (s.x.gseen = s.x.gseen || []);
    if (arg && arg.ch) { if (!seen.includes(arg.ch)) seen.push(arg.ch); return; }
    const list = body.querySelector('.gd-list'); if (!list) return;
    const cards = list.querySelectorAll('.gd-card');
    cards.forEach((c) => {
      if (seen.includes(c.dataset.ch)) { c.classList.add('seen5'); c.querySelector('.chev').outerHTML = `<span class="ok5">${ic('check')}</span>`; }
    });
    const n = [...cards].filter((c) => c.classList.contains('seen5')).length;
    list.insertAdjacentHTML('beforebegin', `<div class="gp5"><b>${n}/${cards.length}</b><span>${tr() ? 'bölüm okundu' : 'chapters read'}</span><span class="bar"><i style="width:${(n / cards.length) * 100}%"></i></span></div>`);
  });

  // policies: open slots as round seats, decisions you can't take yet folded into a quiet list below
  after('policies', (body) => {
    body.classList.add('po52');
    const st = LH.state, on = LH.life.policies(), slots = LH.life.polSlots(), kpi = body.querySelector('.kpi > div');
    if (kpi) { const m = kpi.querySelector('.meter'); if (m) m.outerHTML = `<span class="seats5">${Array.from({ length: slots }, (_, i) => `<i class="${i < on.length ? 'on' : ''}"></i>`).join('')}</span>`; }
    const g = body.querySelector('.group'); if (!g) return;
    const locked = [...g.querySelectorAll('.pol')].filter((p) => { const tg = p.querySelector('[data-pol]'), d = tg && (LH.POLICIES || []).find((q) => q.id === tg.dataset.pol); return d && !p.classList.contains('on') && (st.stage || 0) < d.stage; });
    if (locked.length) {
      const box = document.createElement('div'); box.className = 'group lk5';
      box.innerHTML = `<h3>${ic('lock')}${tr() ? 'Şehir büyüyünce açılacak' : 'Opens as the town grows'}</h3>`;
      locked.forEach((p) => box.appendChild(p));
      g.insertAdjacentElement('afterend', box);
    }
  });

  // toggles in lists show a tiny tick or cross inside the knob (pure CSS, see style.css)
})();
