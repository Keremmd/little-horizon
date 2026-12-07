/* Little Horizon — input, main loop and boot */
(function () {
  const LH = window.LH;
  const R = LH.render, UI = LH.ui, G = LH.game;
  const cv = document.getElementById('game');

  // ---------- touch / mouse ----------------------------------------------------
  const ptrs = new Map();
  let gesture = null; // {kind:'pan'|'paint'|'ghost'|'pinch', ...}
  let edge = null; // finger position while painting or dragging a ghost, for edge scrolling
  let vel = { x: 0, y: 0 }, lastMove = 0;
  let lastPaint = null;

  function paintLine(a, b) {
    // walk tile by tile from a to b (4-connected) so fast drags leave no gaps
    let [x, y] = a;
    const [tx, ty] = b;
    let guard = 0;
    while ((x !== tx || y !== ty) && guard++ < 60) {
      if (Math.abs(tx - x) >= Math.abs(ty - y)) x += Math.sign(tx - x); else y += Math.sign(ty - y);
      UI.paint(x, y, false);
    }
  }

  // bridges are painted in a straight line: once the drag picks an axis (u or v) the line stays on it,
  // so a sideways swipe across the screen does not leave a zigzag of separate pieces
  function paintTo(tile) {
    const s0 = gesture.s0;
    if (s0 && UI.def && UI.def.id === 'bridge' && UI.mode === 'place') {
      if (!gesture.axis && (tile[0] !== s0[0] || tile[1] !== s0[1])) gesture.axis = Math.abs(tile[0] - s0[0]) >= Math.abs(tile[1] - s0[1]) ? 'u' : 'v';
      if (gesture.axis) tile = gesture.axis === 'u' ? [tile[0], s0[1]] : [s0[0], tile[1]];
    }
    if (!lastPaint || tile[0] !== lastPaint[0] || tile[1] !== lastPaint[1]) { paintLine(lastPaint || tile, tile); lastPaint = tile; }
  }
  cv.addEventListener('pointerdown', (e) => {
    if (document.body.classList.contains('menu')) return;
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
    vel.x = vel.y = 0;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      gesture = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    if (ptrs.size === 1) {
      if (UI.ghostHit(e.clientX, e.clientY)) gesture = { kind: 'ghost', moved: false };
      else if (UI.isPaintMode()) gesture = { kind: 'paint', moved: false, started: false };
      else gesture = { kind: 'pan', moved: false };
      // a long press on the map opens the quick ring (zfeat13.js)
      if (gesture.kind === 'pan' && UI.mode === 'idle' && UI.ringOpen) {
        const g = gesture, x0 = e.clientX, y0 = e.clientY;
        setTimeout(() => { if (gesture === g && !g.moved && ptrs.size === 1 && UI.mode === 'idle' && UI.ringOpen(x0, y0)) gesture = { kind: 'ring', moved: true }; }, 430);
      }
    }
  });
  cv.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p || !gesture) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (gesture.kind === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (gesture.d > 0) R.zoomAt(d / gesture.d, mx, my);
      R.pan(mx - gesture.mx, my - gesture.my);
      gesture.d = d; gesture.mx = mx; gesture.my = my;
      return;
    }
    if (gesture.kind === 'ring') { UI.ringMove(e.clientX, e.clientY); return; }
    const far = Math.hypot(p.x - p.sx, p.y - p.sy) > 7;
    if (!gesture.moved && !far) return;
    gesture.moved = true;
    if (gesture.kind === 'pan') {
      if (R.follow && R.stopFollow) R.stopFollow(); // dragging the map lets the followed citizen go
      R.pan(dx, dy);
      const now = performance.now(), dt = Math.max(1, now - lastMove);
      vel.x = vel.x * 0.5 + (dx / dt) * 16 * 0.5; vel.y = vel.y * 0.5 + (dy / dt) * 16 * 0.5;
      lastMove = now;
    } else if (gesture.kind === 'ghost') {
      UI.dragGhost(e.clientX, e.clientY);
      edge = { x: e.clientX, y: e.clientY };
    } else if (gesture.kind === 'paint') {
      const tile = R.screenToTile(e.clientX, e.clientY);
      if (!gesture.started) {
        gesture.started = true;
        const st = R.screenToTile(p.sx, p.sy);
        UI.paintStartF = R.screenToTileF(p.sx, p.sy); // which side of a road the finger started on (zfeat13.js)
        UI.paintF = UI.paintStartF; // and which kerb of a street a lamp or a bench goes on (ui.js tryQuick)
        UI.paint(st[0], st[1], true);
        lastPaint = st; gesture.s0 = st;
      }
      UI.paintF = R.screenToTileF(e.clientX, e.clientY);
      paintTo(tile);
      edge = { x: e.clientX, y: e.clientY };
    }
  });
  // while a finger rests near a screen edge the map keeps sliding, faster the closer it gets
  function edgeScroll(dt) {
    if (!edge || !gesture || (gesture.kind !== 'paint' && gesture.kind !== 'ghost')) return;
    const [w, h] = R.size(), m = Math.min(90, w * 0.2), top = 120, bot = 130, max = 11 * dt * 60;
    const ramp = (d) => Math.min(1, Math.max(0, d / m)) ** 1.4 * max;
    let dx = 0, dy = 0;
    if (edge.x < m) dx = ramp(m - edge.x); else if (edge.x > w - m) dx = -ramp(edge.x - (w - m));
    if (edge.y < top) dy = ramp((top - edge.y) * m / top); else if (edge.y > h - bot) dy = -ramp((edge.y - (h - bot)) * m / bot);
    if (!dx && !dy) return;
    R.pan(dx, dy);
    if (gesture.kind === 'ghost') UI.dragGhost(edge.x, edge.y);
    else if (gesture.started) {
      paintTo(R.screenToTile(edge.x, edge.y));
    }
  }
  function end(e) {
    const p = ptrs.get(e.pointerId);
    ptrs.delete(e.pointerId);
    if (!gesture) return;
    if (gesture.kind === 'pinch') { if (ptrs.size === 0) gesture = null; else gesture = { kind: 'pan', moved: true }; return; }
    if (gesture.kind === 'ring') { UI.ringEnd(e.type === 'pointerup' ? e.clientX : null, e.clientY); gesture = null; return; }
    // a tap while the hand button is on should not drop a road tile
    if (p && !gesture.moved && e.type === 'pointerup' && !(gesture.kind === 'pan' && UI.panLock)) UI.tap(e.clientX, e.clientY);
    if (gesture.kind !== 'pan' || performance.now() - lastMove > 80) vel.x = vel.y = 0;
    if (gesture.kind === 'paint' && gesture.started && UI.paintEnd) UI.paintEnd(); // edit mode: an area drag picks everything up on release
    gesture = null; lastPaint = null; edge = null;
  }
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); R.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    // typing in a search box or a name field is not a shortcut
    const tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable);
    if (typing) { if (e.key === 'Escape') tg.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { if (UI.sheet) UI.closeSheet(); else UI.setMode('idle'); }
    if (e.key === 'b') document.getElementById('fab').click();
  });

  // ---------- lifecycle -----------------------------------------------------------
  window.addEventListener('resize', () => R.resize());
  window.addEventListener('pageshow', () => R.resize());
  // A fresh canvas a moment after start too, as on the way back from the background below: on a cold start iOS
  // can set the canvas up before the web view knows the screen's sharpness, and the map stayed soft until the
  // app was sent to the background and brought back.
  // R.refresh: done at the start of the next frame, right before it is drawn, so there is no blank frame.
  [700, 2000, 5000].forEach((ms) => setTimeout(() => R.refresh(), ms));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { G.save(); LH.audio.suspend(); }
    else { LH.audio.resume(); R.resize(); } // a fresh canvas on the way back: iOS may have dropped or shrunk the old one
  });
  window.addEventListener('pagehide', () => G.save());
  window.LH_onNativeBackground = () => G.save();

  // ---------- loop ------------------------------------------------------------------
  let last = performance.now(), frameN = 0;
  function loop(now) {
    // asked for first, so an error anywhere below can never stop the map: it is logged and the next frame runs
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!gesture && (Math.abs(vel.x) > 0.05 || Math.abs(vel.y) > 0.05)) { R.pan(vel.x, vel.y); vel.x *= 0.92; vel.y *= 0.92; }
    edgeScroll(dt);
    try { G.update(dt); } catch (e) { console.error(e); }
    // a sheet over the map: draw the map less often so the sheet scrolls smoothly
    // (every 4th frame while the sheet is being scrolled, every 2nd while a tall sheet is open)
    const skip = !UI.sheet ? 1 : now - (UI.sheetScrollT || 0) < 300 ? 4 : UI.sheetTall ? 2 : 1;
    if (++frameN % skip === 0) { try { R.frame(now); } catch (e) { if (!loop.err || now - loop.err > 5000) { loop.err = now; console.error(e); } } }
    try { UI.frame(dt); } catch (e) { console.error(e); }
  }

  // ---------- boot -------------------------------------------------------------------
  function boot() {
    // the game opens in the phone's language unless the player picked one in the game
    // (meta.lang is written only by the language buttons)
    const picked = G.meta().lang;
    LH.setLang(picked || LH.deviceLang || 'en');
    R.init(cv);
    UI.init();
    // A living city behind the menu: the saved one if present, otherwise a fresh demo seed
    // (no city yet: a demo town in a throwaway slot, so no real save is ever touched)
    G.menuCity();
    R.cam.z = 0.62;
    R.centerOn(8, 10);
    UI.showMenu();
    requestAnimationFrame(loop);
    if (/[?&]autostart/.test(location.search)) UI.startGame(/[?&]new/.test(location.search));
  }
  boot();
})();
