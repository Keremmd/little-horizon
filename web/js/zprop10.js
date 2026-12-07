/* round-10 UI, picked by the user from the design canvas (section 10):
 *  1 a chip at the bottom left counts the buildings waiting for power, water or a road; "Fix" opens the worst one
 *    (render.js draws a quiet dot on the building instead of a tall pin)
 *  2 goals finished together arrive as one card (ui.js)
 *  3 the goal card's reward count sits on the level ring, so the mission title gets the width (CSS)
 *  4 far-map price tags stay on screen, land past the edge gets a small pill with an arrow (farmap.js)
 *  5 land mode: one card at the bottom with the cheapest plot of each landscape and what it is good for
 *  6 at night the HUD turns to dark glass
 *  7 the info sheet opens half way and the camera puts the building in the free part above it
 *  8 a small "Rainbow" chip when one appears: tap to look at it, +3 happiness for a while */
(function () {
  const LH = window.LH, UI = LH.ui, R = LH.render, G = LH.game, K = UI.kit, ic = (n) => K.ic(n), tr = () => LH.lang === 'tr';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const money = (v) => (LH.short ? LH.short(v) : String(v));
  const live = () => LH.state && !R.menuMode && !document.body.classList.contains('menu');

  // a smooth camera move (x, y in world pixels, z zoom)
  let camAnim = null;
  function camTo(x, y, z, ms) {
    const c = R.cam, a = { x: c.x, y: c.y, z: c.z }, t0 = performance.now(), d = ms || 380;
    if (camAnim) cancelAnimationFrame(camAnim);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / d), e = 1 - Math.pow(1 - k, 3);
      c.z = a.z + (z - a.z) * e; c.x = a.x + (x - a.x) * e; c.y = a.y + (y - a.y) * e;
      if (R.clamp) R.clamp();
      camAnim = k < 1 ? requestAnimationFrame(step) : null;
    };
    camAnim = requestAnimationFrame(step);
  }
  // the world point (wx, wy) shown at screen height sy, centred left to right
  const camFor = (wx, wy, sy, z) => [wx, wy - (sy - innerHeight / 2) / z];

  // ---------- chips: bottom left, above the bar ----------
  const box = document.createElement('div'); box.id = 'chips10'; box.className = 'ui';
  document.body.appendChild(box);

  // 1 — buildings waiting for power, water or a road
  const pin = document.createElement('div'); pin.className = 'c10 pin10 glass'; pin.hidden = true; box.appendChild(pin);
  let pinSig = '';
  function pinTick() {
    if (!live()) { pin.hidden = true; return; }
    const n = { power: 0, water: 0, road: 0 };
    for (const b of LH.state.blist) if (b.warn && n[b.warn] != null) n[b.warn]++;
    const tot = n.power + n.water + n.road;
    pin.hidden = !tot;
    if (!tot) return;
    const sig = `${n.power}|${n.water}|${n.road}|${LH.lang}`; if (sig === pinSig) return; pinSig = sig;
    const kinds = ['power', 'water', 'road'].filter((k) => n[k]);
    const icon = { power: 'bolt', water: 'drop', road: 'road' };
    const what = tr() ? { power: 'enerji', water: 'su', road: 'yol' } : { power: 'power', water: 'water', road: 'a road' };
    // short, so it is never cut: how many buildings wait (and for what, when it is only one thing)
    const one = kinds.length === 1 ? kinds[0] : null;
    const label = tr() ? `${tot} yapı ${one ? what[one] + ' ' : ''}bekliyor` : one ? `${tot} need ${what[one]}` : `${tot} waiting`;
    pin.innerHTML = `${kinds.map((k) => `<span class="k ${k}">${ic(icon[k])}<b>${n[k]}</b></span>`).join('')}<span class="lb">${label}</span><button type="button" class="fix">${tr() ? 'Çöz' : 'Fix'}${ic('chev')}</button>`;
    K.hydrateIcons(pin);
  }
  pin.addEventListener('click', () => {
    const n = { power: 0, water: 0, road: 0 };
    for (const b of LH.state.blist) if (b.warn && n[b.warn] != null) n[b.warn]++;
    const kind = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    const [cx, cy] = R.screenToTileF(innerWidth / 2, innerHeight / 2);
    let best = null, bd = 1e9;
    for (const b of LH.state.blist) if (b.warn === kind) { const d = Math.hypot(b.x - cx, b.y - cy); if (d < bd) { bd = d; best = b; } }
    if (!best) return;
    K.sfx('select'); K.haptic('light');
    R.selected = best; UI.openSheet('info', best);
  });

  // 8 — the rainbow
  const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'c10 rb10 glass'; rb.hidden = true; box.appendChild(rb);
  const arc = '<svg class="ar" viewBox="0 0 30 20" aria-hidden="true">' + ['#e8665e', '#f2a25a', '#f0d266', '#79c37b', '#5ea9dc', '#7d7ee0'].map((c, i) => `<path d="M${3 + i * 2} 18a${12 - i * 2} ${12 - i * 2} 0 0 1 ${24 - i * 4} 0" fill="none" stroke="${c}" stroke-width="1.9"/>`).join('') + '</svg>';
  let rbWas = 0, rbUsed = false;
  function rbTick() {
    const a = R.rbA || 0;
    if (a > 0 && rbWas <= 0) rbUsed = false; // a new rainbow
    rbWas = a;
    const show = live() && a > 0.25 && !rbUsed;
    if (show && rb.hidden) rb.innerHTML = `${arc}<span>${tr() ? 'Gökkuşağı çıktı' : 'A rainbow!'}<small>${tr() ? 'Dokun, göster · +3 mutluluk' : 'Tap to look · +3 happiness'}</small></span>`;
    rb.hidden = !show;
  }
  rb.addEventListener('click', () => {
    rbUsed = true; rb.hidden = true;
    const s = LH.state; s.x = s.x || {}; s.x.rb10 = (s.simT || 0) + 180; // three game minutes of +3 happiness
    if (R.rainbowSpot) { const [u, v] = R.rainbowSpot(), [x, y] = R.P(u, v, 0); camTo(x, y - 90, 0.75, 700); }
    K.sfx('mission'); K.haptic('light');
    UI.toast(`${arc}${tr() ? '+3 mutluluk · gökkuşağı' : '+3 happiness · rainbow'}`, 'good', 2400);
  });
  G.hooks.hap.push((st) => (st.x && st.x.rb10 && st.simT < st.x.rb10 ? { k: tr() ? 'Gökkuşağı' : 'Rainbow', v: 3 } : null));

  // 6 — night: dark glass HUD (with a little hysteresis so dusk does not flicker)
  let night = false;
  function nightTick() {
    const n = (R.env && R.env.night) || 0;
    const on = live() && (night ? n > 0.42 : n > 0.55);
    if (on !== night) { night = on; document.body.classList.toggle('night10', on); }
  }

  // 5 — land mode card
  const BIO = { meadow: ['#a9cf7a', '#86b85c'], forest: ['#6f9c64', '#4f7f4a'], hills: ['#c9b48a', '#a38f68'], lake: ['#8cc6dc', '#5fa8c4'], coast: ['#efd9a3', '#7cc0d6'], ocean: ['#7fb5d8', '#4d8fbd'], desert: ['#e9cf92', '#d0ab62'], snow: ['#e9f0f4', '#b8cad6'], mountain: ['#b7b2a5', '#8d8a80'] };
  const card = document.createElement('div'); card.className = 'land10 glass ui'; card.hidden = true; document.body.appendChild(card);
  let landSig = '';
  function landRows() {
    const Wo = LH.world, b = Wo.bounds(), best = {};
    let n = 0;
    for (let py = b.miny - 1; py <= b.maxy + 1; py++) for (let px = b.minx - 1; px <= b.maxx + 1; px++) {
      if (!Wo.plotBuyable(px, py)) continue; n++;
      const c = Wo.plotCost(px, py), bi = Wo.getPlot(px, py).biome;
      if (!best[bi] || c < best[bi].c) best[bi] = { c, px, py, bi };
    }
    return { n, rows: Object.values(best).sort((a, b2) => a.c - b2.c).slice(0, 3) };
  }
  function landDraw() {
    if (card.hidden) return;
    const { n, rows } = landRows(), gold = LH.state.gold;
    const sig = n + '|' + rows.map((r) => `${r.px},${r.py},${r.c},${gold >= r.c}`).join(';') + LH.lang; if (sig === landSig) return; landSig = sig;
    const B = LH.BIOMES;
    card.innerHTML = `<div class="hd"><b>${tr() ? 'Arazi aç' : 'Buy land'}</b><span>${n ? (tr() ? `${n} satılık · dokun, kamera gitsin` : `${n} for sale · tap to fly there`) : (tr() ? 'Şu an satılık arazi yok' : 'No land for sale right now')}</span><button type="button" class="x" aria-label="${tr() ? 'Kapat' : 'Close'}">${ic('close')}</button></div>
      <div class="rows">${rows.map((r, i) => { const g = BIO[r.bi] || BIO.meadow, bd = B[r.bi]; return `<button type="button" class="row ${i === 0 ? 'top' : ''}" data-p="${r.px},${r.py}"><i class="sw" style="background:linear-gradient(135deg,${g[0]},${g[1]})"></i><span class="tx"><b>${esc(bd ? LH.L(bd.name) : r.bi)}${i === 0 ? `<em>${tr() ? 'en ucuz' : 'cheapest'}</em>` : ''}</b><small>${esc(bd && bd.perk ? LH.L(bd.perk) : '')}</small></span><span class="pr ${gold >= r.c ? '' : 'no'}"><i class="coin"></i>${money(r.c)}</span></button>`; }).join('')}</div>`;
    K.hydrateIcons(card);
  }
  card.addEventListener('click', (e) => {
    if (e.target.closest('.x')) { K.sfx('close'); UI.setMode('idle'); return; }
    const r = e.target.closest('[data-p]'); if (!r) return;
    const [px, py] = r.dataset.p.split(',').map(Number), PS = 12;
    const [x, y] = R.P(px * PS + PS / 2, py * PS + PS / 2, 0), z = Math.max(0.45, Math.min(0.62, R.cam.z));
    K.sfx('select'); K.haptic('light');
    camTo(...camFor(x, y, innerHeight * 0.36, z), z, 520);
    setTimeout(() => { if (UI.mode === 'land') UI.openSheet('land', { px, py }); }, 540);
  });
  UI.modeHooks.push((m) => {
    const on = m === 'land';
    card.hidden = !on; document.body.classList.toggle('land10', on);
    if (on) { landSig = ''; landDraw(); }
  });

  // 7 — the info sheet opens half way; the camera brings the building into the free part above it
  const sheet = $('#sheet');
  const more = document.createElement('button'); more.type = 'button'; more.className = 'more10'; sheet.appendChild(more);
  let infoUid = null;
  // after the first pull-up the hint is not needed again (it sat on top of the building's text)
  const SEEN = 'lhMoreSeen';
  const expand = () => { if (!document.body.classList.contains('half10')) return; document.body.classList.remove('half10'); try { localStorage.setItem(SEEN, '1'); } catch (e) { /* ignore */ } more.classList.add('seen18'); requestAnimationFrame(() => { UI.sheetTall = !!UI.sheet && sheet.offsetHeight > innerHeight * 0.55; }); };
  more.addEventListener('click', () => { K.sfx('tap'); expand(); });
  $('#sheetBody').addEventListener('scroll', (e) => { if (e.target.scrollTop > 24) expand(); }, { passive: true });
  { // the grab handle: drag up to open fully
    const grab = sheet.querySelector('.grab');
    let y0 = null;
    if (grab) {
      grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; grab.setPointerCapture(e.pointerId); });
      grab.addEventListener('pointermove', (e) => { if (y0 != null && y0 - e.clientY > 24) { y0 = null; expand(); } });
      grab.addEventListener('pointerup', () => { y0 = null; });
    }
  }
  UI.sheetHooks.push((kind, arg) => {
    if (kind !== 'info') { document.body.classList.remove('half10'); infoUid = null; return; }
    if (!arg || arg.uid === infoUid) return; // a rerender of the same sheet keeps its height
    infoUid = arg.uid;
    more.innerHTML = `${ic('chev')}<span>${tr() ? 'Yukarı çek · tüm bilgiler' : 'Pull up · all details'}</span>`; K.hydrateIcons(more);
    let seen = false; try { seen = localStorage.getItem(SEEN) === '1'; } catch (e) { /* ignore */ } more.classList.toggle('seen18', seen);
    document.body.classList.add('half10');
    const d = LH.DEFS[arg.id]; if (!d) return;
    const hud = $('#row2'), top = (hud ? hud.getBoundingClientRect().bottom : 120) + 8, sheetTop = innerHeight * 0.5;
    const [x, y] = R.P(arg.x + d.size / 2, arg.y + d.size / 2, R.tileH ? R.tileH(arg.x, arg.y) : 0);
    const z = Math.max(R.cam.z, 0.95), sy = top + (sheetTop - top) * 0.72;
    const nowSy = (y - R.cam.y) * R.cam.z + innerHeight / 2, nowSx = (x - R.cam.x) * R.cam.z + innerWidth / 2;
    if (nowSy > top + 60 && nowSy < sheetTop - 24 && nowSx > 40 && nowSx < innerWidth - 40 && R.cam.z >= 0.95) return; // already in view
    camTo(...camFor(x, y, sy, z), z, 420);
  });
  UI.closeHooks.push(() => { document.body.classList.remove('half10'); infoUid = null; });

  // one heartbeat for the chips, the land card and the night glass
  let last = 0;
  (function beat(now) {
    requestAnimationFrame(beat);
    if (now - last < 700) return; last = now;
    try { pinTick(); rbTick(); nightTick(); landDraw(); } catch (e) { console.error(e); }
  })(0);
})();
