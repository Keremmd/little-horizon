/* UI touches layered over the base renderers: line icons for weather, season and speed, a zoom readout,
   richer album / info / build / settings / districts / views sheets. Each hook runs after the sheet renders. */
(function () {
  const LH = window.LH, UI = LH.ui, ic = (n) => UI.kit.ic(n), tr = () => LH.lang === 'tr';
  const R = UI.RENDERERS;
  const after = (name, fn) => { const o = R[name]; if (!o) return; R[name] = function (body, arg) { o.call(this, body, arg); try { fn(body, arg); } catch (e) { console.error(e); } UI.kit.hydrateIcons(body); }; };
  // weather + season line icons
  const WXI = { clear: 'sun', cloudy: 'cloud', rain: 'rain', storm: 'storm', fog: 'fog', snow: 'snow', blizzard: 'snow' };
  const SEI = ['blossom', 'sun', 'leaf', 'snow'], SEC = ['#d97a9a', '#d59a3a', '#c4783e', '#6d9bc0'];
  // speed arrows
  const spd = (s) => s.paused ? '<i class="pz"><b></b><b></b></i>' : '<i class="ar">' + '<b></b>'.repeat(Math.min(3, s.speed || 1)) + '</i>';
  UI.frameHooks.push((s) => {
    const k = (s.weather && s.weather.k) || 'clear', h = Math.floor(s.time / 60), night = (h >= 20 || h < 6) && k === 'clear';
    const want = night ? 'moon' : WXI[k] || 'sun';
    document.querySelectorAll('[data-k="wxE"]').forEach((el) => { if (el.dataset.pi !== want) { el.dataset.pi = want; el.innerHTML = `<span class="wxi w-${want}">${ic(want)}</span>`; } });
    const se = s.season || 0;
    document.querySelectorAll('[data-k="season"]').forEach((el) => { if (el.dataset.pi !== String(se) || !el.querySelector('.sei')) { el.dataset.pi = se; el.innerHTML = `<span class="sei" style="color:${SEC[se]}">${ic(SEI[se])}</span>`; } });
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
      if (m) { st.classList.add('fix'); st.insertAdjacentHTML('beforeend', `<button class="fixb" data-fix="${m[0]}">${ic('wrench')}${m[1]}</button>`); st.querySelector('[data-fix]').onclick = (e) => { e.stopPropagation(); UI.cat = m[0]; UI.openSheet('build'); }; }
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
