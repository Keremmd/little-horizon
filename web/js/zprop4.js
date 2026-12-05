/* round-4 UI pass: repair button, stage-up card, album scene, forecast, production chains, records */
(function () {
  const LH = window.LH, UI = LH.ui, ic = (n) => UI.kit.ic(n), tr = () => LH.lang === 'tr';
  const R = UI.RENDERERS, Ln = (o) => (o ? o[LH.lang] || o.en : '');
  const after = (name, fn) => { const o = R[name]; if (!o) return; R[name] = function (body, arg) { o.call(this, body, arg); try { fn(body, arg); } catch (e) { console.error(e); } UI.kit.hydrateIcons(body); }; };
  const fmt = (n) => Math.round(n).toLocaleString(tr() ? 'tr-TR' : 'en-US');
  const coin = '<i class="coin"></i>';

  // 25 repair events: the repair button is the main green action and its price sits in a coin chip
  LH.game.on('event', (ev) => {
    if (!ev.fix) return;
    const box = document.getElementById('toasts'), el = box && [...box.querySelectorAll('.event:not(.login)')].pop(); if (!el) return;
    const b = el.querySelector('[data-a="fix"]'); if (!b || b.dataset.f4) return;
    b.dataset.f4 = 1; b.classList.remove('dark'); b.classList.add('primary', 'fix4');
    b.innerHTML = `${ic('wrench')}<span>${tr() ? 'Onar' : 'Repair'}</span><em>${coin}${fmt(ev.fix)}</em>`;
    UI.kit.hydrateIcons(b);
  });

  // 26 stage up: a medal with the stage number, the road travelled so far and the next goal
  const cel = UI.celebrate;
  UI.celebrate = function (name, unlocked, kicker) {
    cel(name, unlocked, kicker);
    const el = document.getElementById('celebrate'), card = el && el.querySelector('.cel-card');
    if (!card) return;
    card.querySelectorAll('.cel4').forEach((x) => x.remove());
    card.classList.add('c4');
    if (kicker) return;
    const S = LH.STAGES, i = Math.max(0, S.findIndex((s) => Ln(s.name) === name || s.name === name)), nx = S[i + 1];
    card.insertAdjacentHTML('afterbegin', `<div class="cel4 cel4-medal"><span class="rays"></span><span class="disc"><b>${i + 1}</b></span><span class="rib"><i></i><i></i></span></div>`);
    card.querySelector('.cel-sub').insertAdjacentHTML('beforebegin', `<div class="cel4 cel4-road">${S.map((s, k) => `<span class="${k < i ? 'done' : k === i ? 'now' : ''}" title="${Ln(s.name)}"></span>`).join('<i></i>')}</div>
      ${nx ? `<p class="cel4 cel4-next">${ic('flag')}${tr() ? `Sıradaki: <b>${Ln(nx.name)}</b> · ${fmt(nx.pop)} nüfus` : `Next: <b>${Ln(nx.name)}</b> · ${fmt(nx.pop)} people`}</p>` : ''}`);
    UI.kit.hydrateIcons(card);
  };

  // 27 album card: the building stands in a little scene with sky, clouds and its shadow
  after('albcard', (body, id) => {
    const im = body.querySelector('.ac-img'); if (!im) return;
    const d = LH.DEFS[id]; if (!d) return;
    im.classList.add('ac4');
    im.querySelector('img').src = LH.render.thumb(id, d.lv.length - 1, 2);
    im.insertAdjacentHTML('afterbegin', '<span class="cl a"></span><span class="cl b"></span><span class="sun"></span>');
    const own = (LH.state.counts || {})[id] || 0;
    im.insertAdjacentHTML('beforeend', `<span class="tag">${own ? ic('check') + (tr() ? `Şehrinde ${own}` : `${own} in town`) : ic('lock') + (tr() ? 'Henüz yok' : 'Not built yet')}</span>`);
  });

  // 28 forecast: drawn weather icons on a sky that matches the day, and a 48-hour strip
  const WX = { clear: ['sun', '#e0a43a', '#fff4d6', '#e3f0f6'], cloudy: ['cloud', '#7e8c99', '#eef1f3', '#dfe5e9'], rain: ['rain', '#4f86b8', '#e2ebf2', '#cfdce7'], storm: ['storm', '#5b5f8a', '#dcdfe8', '#c4c9d8'],
    fog: ['fog', '#8a939a', '#f0f1f1', '#e2e5e6'], snow: ['snow', '#6fa3c9', '#f2f7fb', '#e1edf5'], blizzard: ['snow', '#5b86a8', '#e8eff5', '#d3e0ea'] };
  const wx = (k) => WX[k] || WX.clear;
  after('forecast', (body) => {
    body.classList.add('fc4');
    const days = body.querySelectorAll('.fc-day'), G = LH.game, list = (G.forecastDays ? G.forecastDays() : null);
    const W = LH.WEATHER, keyOf = (name) => Object.keys(W).find((k) => Ln(W[k].name) === name) || 'clear';
    days.forEach((d) => {
      const k = keyOf(d.querySelector(':scope > b').textContent), [icn, col, a, b] = wx(k);
      d.style.setProperty('--sky1', a); d.style.setProperty('--sky2', b); d.style.setProperty('--wc', col);
      const e = d.querySelector('.fc-e'); e.innerHTML = ic(icn); e.classList.add('wi4');
      d.querySelectorAll('li > span').forEach((s) => { const name = s.textContent; const kk = Object.keys(W).find((x) => W[x].e === name || W[x].ne === name) || 'clear'; const night = Object.values(W).some((w) => w.ne === name); s.innerHTML = ic(night ? 'moon' : wx(kk)[0]); s.style.color = night ? '#6d6aa8' : wx(kk)[1]; });
    });
    const now = body.querySelector('.fc-now');
    if (now) {
      const k = LH.state.weather.k, [icn, col, a, b] = wx(k);
      now.style.setProperty('--sky1', a); now.style.setProperty('--sky2', b); now.style.setProperty('--wc', col);
      const big = now.querySelector('.fc-big'); big.innerHTML = ic(icn); big.classList.add('wi4');
    }
    // 48 hours: one coloured block per weather spell
    const fc = G.forecast ? G.forecast() : [], total = 2 * (G.DAY_SIM || 1440);
    let t0 = 0; const segs = [];
    for (const f of fc) { const from = Math.max(0, f.from || 0), to = Math.min(total, f.to || 0); if (to > from) segs.push([f.k, from, to]); t0 = to; if (t0 >= total) break; }
    if (segs.length) {
      const html = segs.map(([k, a, b]) => `<i style="flex:${b - a};background:${wx(k)[1]}"></i>`).join('');
      body.querySelector('.fc-days').insertAdjacentHTML('afterend', `<div class="fc48"><div class="bar">${html}</div><div class="ticks"><span>${tr() ? 'Şimdi' : 'Now'}</span><span>+12 ${tr() ? 'sa' : 'h'}</span><span>+24 ${tr() ? 'sa' : 'h'}</span><span>+36 ${tr() ? 'sa' : 'h'}</span><span>+48 ${tr() ? 'sa' : 'h'}</span></div></div>`);
    }
    void list;
  });

  // 29 production chains: producer and processor drawn on either side of a moving belt
  after('economy', (body) => {
    if (UI.eTab !== 'production') return;
    const st = LH.state, ch = (st.econ && st.econ.chains) || [];
    const prodOf = (k) => Object.keys(LH.DEFS).find((i) => LH.DEFS[i].goods && LH.DEFS[i].goods.k === k);
    const procOf = (k) => Object.keys(LH.DEFS).find((i) => LH.DEFS[i].proc && LH.DEFS[i].proc.in === k);
    body.querySelectorAll('.chain').forEach((el, n) => {
      const c = ch[n]; if (!c) return;
      const a = prodOf(c.in), b = c.out && c.out !== c.in ? procOf(c.in) : null, G = LH.GOODS, k = c.cap ? Math.min(1, c.used / c.cap) : 0;
      el.classList.add('ch4');
      el.querySelector('.ch-row').insertAdjacentHTML('beforebegin', `<div class="ch4-flow">
        <figure>${a ? `<img alt="" src="${LH.render.thumb(a, 0)}">` : ''}<figcaption><i style="background:${(G[c.in] || {}).c}"></i>${Ln((G[c.in] || {}).name)}</figcaption><small>${Math.round(c.raw)}</small></figure>
        <div class="belt ${k > 0 ? 'on' : ''}"><span style="--k:${k}"></span>${[0, 1, 2].map((q) => `<b style="background:${(G[c.in] || {}).c};animation-delay:${-q * 0.6}s"></b>`).join('')}</div>
        <figure class="${b ? '' : 'none'}">${b ? `<img alt="" src="${LH.render.thumb(b, 0)}">` : `<span class="q">${ic('plus')}</span>`}<figcaption>${b ? `<i style="background:${(G[c.out] || {}).c}"></i>${Ln((G[c.out] || {}).name)}` : tr() ? 'İşleyen tesis yok' : 'No processor'}</figcaption><small>${b ? `${Math.round(c.used)}/${Math.round(c.cap)}` : ''}</small></figure></div>`);
    });
    UI.kit.hydrateIcons(body);
  });

  // 30 records: icons for each record, a hint while a record is still empty, line icons for the totals
  const RIC = ['person', 'coin', 'chart', 'smile'], TIC = ['sun', 'coin', 'home', 'up', 'road', 'tree', 'mail', 'sparkle', 'boat', 'cube', 'book'];
  const RCOL = ['#4f86b8', '#c99a2e', '#4f9a6a', '#e0a43a'], TCOL = ['#e0a43a', '#c99a2e', '#8a7f74', '#4f9a6a', '#7e8c99', '#6f9e5b', '#d0786a', '#b07ac9', '#4f86b8', '#b38a4a', '#5d6b7a'];
  after('album', (body) => {
    if (UI.gTab !== 'rec') return;
    body.querySelectorAll('.kpi > div').forEach((d, i) => {
      d.classList.add('rk4'); d.style.setProperty('--rc', RCOL[i] || '#7e8c99');
      d.insertAdjacentHTML('afterbegin', `<span class="ri">${ic(RIC[i] || 'star')}</span>`);
      const b = d.querySelector('b'); if (b && b.textContent.trim() === '—') { b.classList.add('nil'); b.textContent = tr() ? 'Henüz yok' : 'None yet'; d.insertAdjacentHTML('beforeend', `<span class="rec-d">${tr() ? 'Bir gün oyna, burada belirir' : 'Play a day and it shows up'}</span>`); }
    });
    body.querySelectorAll('.rec-row').forEach((r, i) => { const s = r.querySelector('span'); if (!s) return; s.className = 'ti4'; s.style.setProperty('--tc', TCOL[i] || '#7e8c99'); s.innerHTML = ic(TIC[i] || 'star'); });
  });
})();
