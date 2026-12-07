/* The title screen: the town is born at dawn, close up like a model village, then the camera tours its landmarks.
 * First launch: a short story told in four lines while the roads draw themselves and the buildings drop in as the sun
 * comes up (about 8 s). Every later launch plays a 2-second version. A tap skips straight to the end.
 * After the title arrives the camera glides between the town's best-known buildings, with the name of each under it.
 * The look: tilt-shift blur at the top and bottom, a soft vignette, one big call to action and a row of glass tiles.
 * Test switches: ?introfull / ?introshort. Hooks used in render.js: R.menuCam, R.menuHour, R.reveal, R.P. */
(function () {
  const LH = window.LH, R = LH.render, UI = LH.ui, K = UI.kit, tr = () => LH.lang === 'tr';
  const body = document.body, q = location.search;
  const KEY = 'lhIntroSeen';
  body.classList.add('ttl');

  // ---- layout: icon buttons on top, chips under the title, the big call to action --------------------
  const menu = document.getElementById('menu'), row = menu.querySelector('.menu-row');
  const scen = document.getElementById('mScen'); if (scen && row) { row.insertBefore(scen, row.firstChild); scen.classList.remove('big'); }
  const title = menu.querySelector('.menu-title');
  const n = LH.DEF_LIST.filter((d) => !d.tool && !d.road && d.cat !== 'roads').length;
  // three postage stamps under the title: a number and what it counts
  const nScen = () => (LH.SCENARIOS || []).filter((x) => x.id !== 'main').length;
  const stamp = (big, small) => `<span class="st"><b>${big}</b><small>${small}</small></span>`;
  const chips = () => stamp(`${n}+`, tr() ? 'yapı' : 'buildings') + stamp('4', tr() ? 'mevsim' : 'seasons') + stamp(nScen(), tr() ? 'senaryo' : 'scenarios');
  title.insertAdjacentHTML('beforeend', `<div class="ttl-chips">${chips()}</div>`);
  const nb = document.getElementById('mNew');
  // with no city yet New game is the call to action; with a save Continue leads and New game keeps its plain label
  const relabel = () => {
    const ch = title.querySelector('.ttl-chips'); if (ch) ch.innerHTML = chips();
    if (!LH.game.hasSave()) { nb.innerHTML = `<span class="ttl-cta">${K.ic('play')}${tr() ? 'Şehrini kurmaya başla' : 'Start your town'}</span><span class="ttl-shine"></span>`; nb.classList.add('primary'); }
    K.hydrateIcons(menu);
  };
  const prevApply = UI.applyText;
  UI.applyText = function () { prevApply.apply(this, arguments); try { relabel(); } catch (e) { console.error(e); } };
  // the language switch calls the menu's own applyText directly, so follow the page language instead
  // (the observer runs after the switch has finished, once New game already has its plain label back)
  new MutationObserver(() => { try { relabel(); } catch (e) { console.error(e); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  relabel();

  // ---- the intro ---------------------------------------------------------------------------------------
  let short = /[?&]introshort\b/.test(q);
  try { if (!/[?&]introfull\b/.test(q) && localStorage.getItem(KEY)) short = true; } catch (e) { /* private mode */ }
  body.classList.add(short ? 'ttl-short' : 'ttl-full');
  const TL = short ? { road: [0.1, 0.5], bld: [0.5, 1.3], h0: 6.6, hT: 1.8, title: 1.9 } : { road: [1.7, 1.7], bld: [3.5, 3.6], h0: 5.25, hT: 7.6, title: 7.9 };
  document.documentElement.style.setProperty('--ttlt', TL.title + 's');
  menu.insertAdjacentHTML('beforebegin', `<div class="ttl-layer ttl-dawn"></div>
    <div class="ttl-layer ttl-tilt top"></div><div class="ttl-layer ttl-tilt bot"></div><div class="ttl-layer ttl-vig"></div>
    <div class="ttl-layer ttl-place"><i>${K.ic('pin')}</i><b></b></div>
    ${short ? '' : `<div class="ttl-layer ttl-story">
      <span style="--d:.25s">${tr() ? 'Küçük bir toprak parçası.' : 'A little patch of land.'}</span>
      <span style="--d:1.85s">${tr() ? 'Önce bir yol…' : 'First, a road…'}</span>
      <span style="--d:3.6s">${tr() ? 'sonra evler, dükkânlar, parklar…' : 'then homes, shops and parks…'}</span>
      <span style="--d:5.65s" class="last">${tr() ? 've koca bir şehir.' : 'and a whole town.'}</span></div>
    <div class="ttl-layer ttl-skiphint">${K.ic('hand')}${tr() ? 'Geçmek için dokun' : 'Tap to skip'}</div>`}`);
  K.hydrateIcons(document.body);

  let done = false, skipped = false;
  const finish = () => { if (done) return; done = true; R.reveal = null; body.classList.add('ttl-done'); try { localStorage.setItem(KEY, '1'); } catch (e) { /* none */ } };
  // a tap during the intro skips it and is not passed on to the buttons underneath. Only the click of that same
  // tap is swallowed: a tap that never turns into a click (iOS often drops it) must not eat the next real one.
  let eatUntil = 0;
  window.addEventListener('pointerdown', (e) => { if (done || !body.classList.contains('menu')) return; e.stopPropagation(); e.preventDefault(); skipped = true; eatUntil = performance.now() + 450; body.classList.add('ttl-skip'); finish(); }, true);
  window.addEventListener('click', (e) => { if (performance.now() > eatUntil) return; eatUntil = 0; e.stopPropagation(); e.preventDefault(); }, true);
  // leaving the menu (Continue, autostart…) ends the intro; coming back later shows the menu at once
  // (only touch the class list when something changes: re-adding a class would wake this observer again, forever)
  new MutationObserver(() => { if (!body.classList.contains('menu') && !body.classList.contains('ttl-again')) { finish(); body.classList.add('ttl-again'); } }).observe(body, { attributes: true, attributeFilter: ['class'] });

  // ---- the town ------------------------------------------------------------------------------------------
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3));
  let town = null, townOf = null;
  function measure() {
    const st = LH.state; let su = 0, sv = 0, k = 0;
    for (const b of st.blist) { const s = LH.DEFS[b.id].size; su += b.x + s / 2; sv += b.y + s / 2; k++; }
    const c = k ? { cu: su / k, cv: sv / k } : { cu: 8, cv: 10 };
    // landmarks in the busy middle of town: well-known buildings with neighbours around them
    const dens = (b) => st.blist.filter((o) => !LH.DEFS[o.id].road && Math.abs(o.x - b.x) <= 3 && Math.abs(o.y - b.y) <= 3).length;
    const seen = new Set();
    c.stops = st.blist.filter((b) => { const d = LH.DEFS[b.id]; return !d.road && (d.cost || 0) >= 800 && Math.hypot(b.x - c.cu, b.y - c.cv) < 8.5 && dens(b) >= 3; })
      .sort((x, y) => (LH.DEFS[y.id].cost || 0) - (LH.DEFS[x.id].cost || 0))
      .filter((b) => (seen.has(b.id) ? false : seen.add(b.id))).slice(0, 5)
      .sort((x, y) => Math.atan2(x.y - c.cv, x.x - c.cu) - Math.atan2(y.y - c.cv, y.x - c.cu))
      .map((b) => ({ x: b.x, y: b.y, id: b.id }));
    if (!c.stops.length) c.stops = [{ x: c.cu, y: c.cv, id: null }];
    return c;
  }

  // glide between the landmarks with a short hold on each and its name underneath
  const tourS = { t0: null, from: null };
  function tour(cam, T) {
    const S = town.stops, seg = 5.6, mv = 2.2, t = Math.max(0, T - tourS.t0), i = Math.floor(t / seg) % S.length, f = t % seg;
    const at = (b) => { const s = b.id ? LH.DEFS[b.id].size : 0; return R.P(b.x + s / 2, b.y + s / 2, 0); };
    const first = t < seg, A = first ? tourS.from || at(S[i]) : at(S[(i + S.length - 1) % S.length]), B = at(S[i]);
    const k = f < mv ? (1 - Math.cos((Math.PI * f) / mv)) / 2 : 1;
    // a slow sway that never restarts: it carries on across stops (and with a single stop it is all there is),
    // so the camera never jumps back. It is 0 at the start of the tour, where it takes over from the intro.
    const sx = Math.sin(t * 0.11) * 26, sy = Math.sin(t * 0.083) * 10;
    cam.x = A[0] + (B[0] - A[0]) * k + sx; cam.y = A[1] + (B[1] - A[1]) * k + 12 + sy;
    cam.z = 1.1 + Math.sin(t * 0.35) * 0.03;
    const lab = document.querySelector('.ttl-place'), b = S[i], on = !!b.id && f > mv + 0.2 && f < seg - 0.5;
    if (on && lab.dataset.k !== i + b.id) { lab.dataset.k = i + b.id; lab.querySelector('b').textContent = LH.L(LH.DEFS[b.id].name); }
    lab.classList.toggle('on', on);
  }

  let t0 = null;
  R.menuCam = (cam, dt, T) => {
    const st = LH.state;
    if (townOf !== st) { townOf = st; town = measure(); }
    if (t0 == null) {
      t0 = T;
      // reveal order: roads from the middle outwards, then everything else
      const d = (b) => Math.hypot(b.x - town.cu, b.y - town.cv);
      const roads = st.blist.filter((b) => LH.DEFS[b.id].road).sort((a, b) => d(a) - d(b));
      const rest = st.blist.filter((b) => !LH.DEFS[b.id].road).sort((a, b) => d(a) - d(b));
      const at = new Map();
      roads.forEach((b, i) => at.set(b.uid, TL.road[0] + (i / roads.length) * TL.road[1]));
      rest.forEach((b, i) => at.set(b.uid, TL.bld[0] + Math.pow(i / rest.length, 0.8) * TL.bld[1] + Math.random() * 0.12));
      if (!done) R.reveal = { t0, at };
    }
    const t = T - t0;
    if (!done && t > TL.title) finish();
    R.menuHour = skipped ? 8.7 : TL.h0 + (8.7 - TL.h0) * ease(t / TL.hT);
    if (done && (skipped || t > TL.title + 0.6)) {
      if (tourS.t0 == null) { tourS.t0 = T; tourS.from = [cam.x, cam.y - 12]; }
      return tour(cam, T);
    }
    // close up the whole time, drifting a little while the town grows
    const k = ease((t - 0.3) / (TL.title - 0.3)), [x, y] = R.P(town.cu, town.cv, 0);
    cam.z = 1.45 - 0.35 * k; cam.x = x + 30 * k; cam.y = y + 34;
  };
})();
