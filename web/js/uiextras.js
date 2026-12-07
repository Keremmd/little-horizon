/* UI touches layered over the base renderers: line icons for weather, season and speed, a zoom readout,
   richer album / info / build / settings / districts / views sheets. Each hook runs after the sheet renders. */
(function () {
  const LH = window.LH, UI = LH.ui, ic = (n) => UI.kit.ic(n), tr = () => LH.lang === 'tr';
  const R = UI.RENDERERS;
  const after = (name, fn) => { const o = R[name]; if (!o) return; R[name] = function (body, arg) { o.call(this, body, arg); try { fn(body, arg); } catch (e) { console.error(e); } UI.kit.hydrateIcons(body); }; };
  // weather + season line icons
  const WXI = { clear: 'sun', cloudy: 'cloud', rain: 'rain', storm: 'storm', fog: 'fog', snow: 'snow', blizzard: 'snow' };
  // the clock's weather and season as small coloured pictures (their own colours, so the night HUD does not bleach them)
  const cl = (x = 0, y = 0, k = 1, f = '#ffffff', e = '#aeb9c4') => `<path transform="translate(${x} ${y}) scale(${k})" d="M9 25h14.5a5.5 5.5 0 0 0 .6-10.97A7.5 7.5 0 0 0 9.6 12.6 6.2 6.2 0 0 0 9 25z" fill="${f}" stroke="${e}" stroke-width="1.4" stroke-linejoin="round"/>`;
  const sun = (x, y, r, rays) => `<g transform="translate(${x} ${y})">${rays ? [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M0 ${-r - 2.2}v-3" transform="rotate(${a})" stroke="#e8a531" stroke-width="2.2" stroke-linecap="round"/>`).join('') : ''}<circle r="${r}" fill="#f4b93e"/><circle cx="${-r * 0.3}" cy="${-r * 0.3}" r="${r * 0.42}" fill="#fbd97f"/></g>`;
  const moon = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M13.5 3.5a9.5 9.5 0 1 0 9 12.6A8 8 0 0 1 13.5 3.5z" fill="#f1dc9a" stroke="#c9ae62" stroke-width="1.2" stroke-linejoin="round"/>`;
  const svg = (b) => `<svg viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
  const WXG = {
    sun: svg(sun(16, 16, 6.6, true)),
    moon: svg(moon(3, 2, 1.05) + '<path d="M24.5 6.5l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" fill="#f1dc9a"/>'),
    cloud: svg(sun(21, 11, 5.2, false) + cl(0, 2)),
    cloudN: svg(moon(10, 1, 0.78) + cl(0, 2)),
    rain: svg(cl(0, -2, 1, '#eef2f6', '#93a2b2') + [[11, 25], [16.5, 26], [22, 25]].map(([x, y]) => `<path d="M${x} ${y}l-1.6 3.6" stroke="#4f8fd0" stroke-width="2.4" stroke-linecap="round"/>`).join('')),
    storm: svg(cl(0, -2, 1, '#d9dfe6', '#7d8a98') + '<path d="M17 21l-3.6 5.6h3.4L15 31l6-7h-3.4l2-3z" fill="#f2c23c" stroke="#c99a1e" stroke-width=".8" stroke-linejoin="round"/>'),
    fog: svg(cl(0, -3) + '<g stroke="#9aa7b4" stroke-width="2.2" stroke-linecap="round"><path d="M6 25.5h15M10 29.5h16"/></g>'),
    snow: svg(cl(0, -2, 1, '#ffffff', '#9fb6cc') + [[11, 26.5], [16.5, 28.5], [22, 26.5]].map(([x, y]) => `<g stroke="#5f97c9" stroke-width="1.6" stroke-linecap="round" transform="translate(${x} ${y})"><path d="M0-2.4v4.8M-2.1-1.2l4.2 2.4M-2.1 1.2l4.2-2.4"/></g>`).join('')),
  };
  WXG.snowN = WXG.snow; WXG.rainN = WXG.rain; WXG.stormN = WXG.storm; WXG.fogN = WXG.fog;
  const s20 = (b) => `<svg viewBox="0 0 20 20" aria-hidden="true">${b}</svg>`;
  const SEG = [
    // spring: a five-petal blossom
    s20([0, 72, 144, 216, 288].map((a) => `<ellipse cx="10" cy="5.6" rx="3.1" ry="3.9" transform="rotate(${a} 10 10)" fill="#f29bb5"/>`).join('') + '<circle cx="10" cy="10" r="2.5" fill="#f7cf5a"/>'),
    // summer: a little sun
    s20([0, 60, 120, 180, 240, 300].map((a) => `<path d="M10 2.2v2.2" transform="rotate(${a} 10 10)" stroke="#e8a531" stroke-width="1.8" stroke-linecap="round"/>`).join('') + '<circle cx="10" cy="10" r="4.2" fill="#f4b93e"/>'),
    // autumn: a leaf with its stem
    s20('<path d="M10 2.5c4.6 2 6.4 5.8 5 9.6-1 2.6-3.2 3.8-5 4.4-1.8-.6-4-1.8-5-4.4-1.4-3.8.4-7.6 5-9.6z" fill="#e0823c"/><path d="M10 5.5v12.5M10 10l2.6-2M10 13l-2.6-2" stroke="#a9541f" stroke-width="1.2" stroke-linecap="round" fill="none"/>'),
    // winter: a snowflake
    s20('<g stroke="#5f97c9" stroke-width="1.8" stroke-linecap="round" fill="none">' + [0, 60, 120].map((a) => `<g transform="rotate(${a} 10 10)"><path d="M10 2.5v15M8 4.5l2 2 2-2M8 15.5l2-2 2 2"/></g>`).join('') + '</g>'),
  ];
  // speed arrows
  const spd = (s) => s.paused ? '<i class="pz"><b></b><b></b></i>' : '<i class="ar">' + '<b></b>'.repeat(Math.min(3, s.speed || 1)) + '</i>';
  UI.frameHooks.push((s) => {
    const k = (s.weather && s.weather.k) || 'clear', h = Math.floor(s.time / 60), night = (h >= 20 || h < 6) && k === 'clear';
    const want = (night ? 'moon' : WXI[k] || 'sun') + ((h >= 20 || h < 6) && k === 'cloudy' ? 'N' : '');
    document.querySelectorAll('[data-k="wxE"]').forEach((el) => { if (el.dataset.pi !== want || !el.querySelector('.wx11')) { el.dataset.pi = want; el.innerHTML = `<span class="wxi wx11">${WXG[want] || WXG.sun}</span>`; } });
    const se = s.season || 0;
    document.querySelectorAll('[data-k="season"]').forEach((el) => { if (el.dataset.pi !== String(se) || !el.querySelector('.sei')) { el.dataset.pi = se; el.title = LH.L(LH.SEASONS[se].name); el.innerHTML = `<span class="sei se11 s${se}">${SEG[se]}</span>`; } });
    document.querySelectorAll('[data-k="speed"]').forEach((el) => { const v = spd(s); if (el.dataset.pv !== v || !el.querySelector('i')) { el.dataset.pv = v; el.innerHTML = v; } });
    const z = document.getElementById('zLvl'); if (z) z.textContent = Math.round(LH.render.cam.z * 100) + '%';
  });
  // zoom level between the buttons
  const zo = document.querySelector('#zoom [data-z="out"]'); if (zo) zo.insertAdjacentHTML('beforebegin', '<span id="zLvl">100%</span>');
  // album: locked entries show a silhouette, a lock and where they unlock
  after('album', (body) => {
    body.querySelectorAll('[data-unk]').forEach((el) => {
      const d = LH.DEFS[el.dataset.unk]; if (!d) return;
      const st = LH.STAGES[d.stage || 0];
      el.insertAdjacentHTML('afterbegin', `<span class="ulk">${ic('lock')}</span>`);
      const sp = el.querySelector('span:last-child'); if (sp) sp.textContent = d.unlock ? (tr() ? 'Görev ödülü' : 'Mission reward') : (st ? LH.L(st.name) : '?');
    });
  });
  // upgrade preview, a fix button on warnings
  after('info', (body, b) => {
    const up = body.querySelector('.upcard [data-up]');
    if (up && b) { const t = body.querySelector('.upcard .t'); t.insertAdjacentHTML('beforebegin', `<div class="uprev"><img alt="" src="${LH.render.thumb(b.id, b.lv || 0)}"><span>${ic('chev')}</span><img alt="" src="${LH.render.thumb(b.id, (b.lv || 0) + 1)}"></div>`); body.querySelector('.upcard').classList.add('up2'); }
    if (b && b.warn) {
      const st = body.querySelector('.status.bad'); if (!st) return;
      const m = { power: ['utilities', tr() ? 'Santral kur' : 'Build power'], water: ['utilities', tr() ? 'Su kur' : 'Build water'], road: ['roads', tr() ? 'Yol yap' : 'Build road'] }[b.warn];
      if (m) { st.classList.add('fix'); st.insertAdjacentHTML('beforeend', `<button class="fixb" data-fix="${m[0]}">${ic('wrench')}${m[1]}</button>`); st.querySelector('[data-fix]').onclick = (e) => { e.stopPropagation(); UI.fix16 = { b, kind: b.warn, t: performance.now() }; UI.cat = m[0]; UI.openSheet('build'); }; }
    }
  });
  // build categories get icons
  const CI = { fav: 'star', homes: 'home', shops: 'shop', industry: 'factory', services: 'heart', utilities: 'bolt', nature: 'tree', decor: 'sparkle', water: 'boat', roads: 'road' };
  after('build', (body) => {
    body.querySelectorAll('.chips [data-cat]').forEach((b) => { const d = b.querySelector('.d'); if (d) { const col = d.style.background; d.outerHTML = `<span class="ci" style="--c:${col}">${ic(CI[b.dataset.cat] || 'cube')}</span>`; } });
  });
  // sound sliders with icons and a value
  after('settings', (body) => {
    body.querySelectorAll('input[type="range"][data-music], input[type="range"][data-sfx]').forEach((r) => {
      const w = document.createElement('div'); w.className = 'rng2'; r.parentNode.insertBefore(w, r);
      w.innerHTML = `<span class="a">${ic('vol0')}</span>`; w.appendChild(r); w.insertAdjacentHTML('beforeend', `<span class="a">${ic('vol2')}</span><b>${r.value}%</b>`);
      const paint = () => { w.querySelector('b').textContent = r.value + '%'; r.style.setProperty('--v', r.value + '%'); }; paint(); r.addEventListener('input', paint);
    });
  });
  // neighbourhoods empty state
  after('districts', (body) => {
    const e = body.querySelector('p.empty'); if (!e) return;
    const T2 = tr() ? ['Alt menüden <b>Arazi</b>\'yi aç', 'Kendi arazilerinden birine dokun', 'Ona bir ad ver, örneğin <b>Liman Mahallesi</b>'] : ['Open <b>Land</b> from the bar below', 'Tap one of your plots', 'Give it a name, like <b>Harbour Quarter</b>'];
    e.outerHTML = `<div class="dempty"><svg viewBox="0 0 160 84" aria-hidden="true"><g transform="translate(80 10)"><path d="M0 0 30 15 0 30 -30 15z" fill="#cfe0b4"/><path d="M30 15 60 30 30 45 0 30z" fill="#b8cd90"/><path d="M-30 15 0 30 -30 45 -60 30z" fill="#b8cd90"/><path d="M0 30 30 45 0 60 -30 45z" fill="#e8d9a6" stroke="#d6a447" stroke-width="1.6" stroke-dasharray="4 3"/><rect x="-14" y="38" width="28" height="12" rx="6" fill="#fffdf8"/><text x="0" y="47" font-size="7.5" font-weight="700" text-anchor="middle" fill="#4a6f53">${tr() ? 'Liman' : 'Harbour'}</text></g></svg>
      <h4>${tr() ? 'Henüz mahalle yok' : 'No neighbourhoods yet'}</h4><ol>${T2.map((x) => `<li><span>${x}</span></li>`).join('')}</ol></div>`;
  });
  // views: icon tiles with a one-line legend
  const VI = { none: ['map', '#4a6f53', ['Normal harita', 'The normal map']], happy: ['face', '#5aaa6e', ['Kırmızı mutsuz · yeşil mutlu', 'Red unhappy · green happy']], pollution: ['factory', '#965050', ['Koyu yerler daha kirli', 'Darker is dirtier']], services: ['heart', '#c27b9a', ['Okul, sağlık ve güvenlik', 'School, health and safety']], land: ['coin', '#d59a3a', ['Yeşil yerler daha değerli', 'Green land is worth more']], traffic: ['bus', '#cd5a50', ['Kırmızı yollar tıkalı', 'Red roads are jammed']] };
  after('views', (body) => {
    body.querySelectorAll('.vopts [data-v]').forEach((b) => {
      const v = VI[b.dataset.v]; if (!v) return;
      const sw = b.querySelector('.sw'); const g = sw.style.background;
      sw.outerHTML = `<span class="vi" style="--c:${v[1]}">${ic(v[0])}</span>`;
      const name = b.lastChild.textContent; b.lastChild.remove();
      b.insertAdjacentHTML('beforeend', `<span class="vt"><b>${name}</b><small>${v[2][tr() ? 0 : 1]}</small><i class="lg" style="background:${g}"></i></span>`);
    });
  });
})();
