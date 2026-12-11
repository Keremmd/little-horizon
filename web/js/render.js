/* Little Horizon — isometric canvas renderer */
(function () {
  const LH = (window.LH = window.LH || {});
  // a negative radius throws and stops the rest of the frame; clamp it so one odd shape can never blank the map
  (function () {
    const C = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (!C || C.__lhSafe) return; C.__lhSafe = true;
    const ell = C.ellipse, arc = C.arc;
    C.ellipse = function (x, y, rx, ry, r, a0, a1, ccw) { return ell.call(this, x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, r, a0, a1, ccw); };
    C.arc = function (x, y, rad, a0, a1, ccw) { return arc.call(this, x, y, rad > 0 ? rad : 0, a0, a1, ccw); };
  })();
  const HW = 32, HH = 16, RX = 45.25, RY = 22.63;
  const Wd = () => LH.world;
  let cv, ctx, W = 0, H = 0, dpr = 1;
  const cam = { x: 6 * 0, y: 12 * HH, z: 0.85 };
  let T = 0; // seconds
  let env = { night: 0, dusk: 0, key: 'd', rain: 0, grey: 0 };
  const R = (LH.render = { cam, ghost: null, highlight: null, selected: null, landMode: false, view: 'none', gridOn: false, menuMode: false });

  // ---------- colour --------------------------------------------------------
  const rgbCache = new Map();
  function rgb(hex) {
    let r = rgbCache.get(hex);
    if (r) return r;
    const h = hex.replace('#', '');
    r = [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    rgbCache.set(hex, r);
    return r;
  }
  const colCache = new Map();
  function C(hex, sh) {
    sh = sh || 0;
    const key = hex + sh + env.key;
    let s = colCache.get(key);
    if (s) return s;
    let [r, g, b] = rgb(hex);
    if (sh > 0) { r += (255 - r) * sh; g += (255 - g) * sh; b += (255 - b) * sh; }
    else if (sh < 0) { r *= 1 + sh; g *= 1 + sh; b *= 1 + sh; }
    const n = env.night, d = env.dusk;
    if (d > 0) { const m = env.morn; r += (255 - r) * (m ? 0.16 : 0.2) * d; g += ((m ? 182 : 168) - g) * 0.16 * d; b += ((m ? 172 : 98) - b) * (m ? 0.16 : 0.24) * d; }
    if (n > 0) { const k = 0.5 * n; r = r * (1 - k) + 40 * k; g = g * (1 - k) + 56 * k; b = b * (1 - k) + 122 * k; } // moonlit, still readable
    if (env.grey) { const k = 0.1 * env.grey; r = r * (1 - k) + 112 * k; g = g * (1 - k) + 122 * k; b = b * (1 - k) + 134 * k; }
    s = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
    if (colCache.size > 6000) colCache.clear();
    colCache.set(key, s);
    return s;
  }
  R.C = C;
  // ---- seasons: 0 spring, 1 summer, 2 autumn, 3 winter
  let SEAS = 0;
  const mixCache = new Map();
  function mixHex(a, b, t) {
    const key = a + b + t;
    let r = mixCache.get(key);
    if (r) return r;
    const x = rgb(a), y = rgb(b);
    const h = (n) => Math.round(n).toString(16).padStart(2, '0');
    r = '#' + h(x[0] + (y[0] - x[0]) * t) + h(x[1] + (y[1] - x[1]) * t) + h(x[2] + (y[2] - x[2]) * t);
    if (mixCache.size > 3000) mixCache.clear();
    mixCache.set(key, r);
    return r;
  }
  let SNOW = 0, WX = null, greyS = 0, WET = 0; // WET: roads still wet after rain (0..1)
  // FAR: the camera is zoomed out, so details under a pixel or two (window frames, sills, roof courses, railings,
  // hubcaps) are skipped. A big town drew thousands of them a frame for nothing you could see.
  let FAR = false;
  R.setWet = (v) => { WET = v; };
  const SEASON_GROUND = [null, ['#cdd08a', 0.28], ['#d6b878', 0.38], ['#cfd5c6', 0.5]];
  function groundCol(t, col) {
    const land = t === 0 || t === 1 || t === 5;
    if (SEAS && land) { const g = SEASON_GROUND[SEAS]; col = mixHex(col, g[0], g[1]); }
    if (SNOW > 0) {
      if (land) col = mixHex(col, '#f3f6f7', 0.92 * SNOW);
      else if (t === 2 || t === 6) col = mixHex(col, '#f1f3f4', (t === 6 ? 0.8 : 0.55) * SNOW);
      else if (t === 7 && SEAS === 3) col = mixHex(col, '#e1edf1', 0.75 * SNOW);
    }
    return col;
  }
  R.snow = () => SNOW;
  function seasonKind(kind) {
    if (SEAS === 2 && (kind === 'oak' || kind === 'cherry' || kind === 'willow')) return 'autumn';
    if (SEAS === 3 && (kind === 'oak' || kind === 'cherry' || kind === 'autumn' || kind === 'willow' || kind === 'maple')) return 'bare';
    if (SEAS === 1 && kind === 'cherry') return 'oak';
    return kind;
  }
  R.season = () => SEAS;
  function setEnv(hour, rain) {
    let night = 0, dusk = 0;
    if (hour < 5) night = 1;
    else if (hour < 7) night = 1 - (hour - 5) / 2;
    else if (hour < 18) night = 0;
    else if (hour < 20.5) night = (hour - 18) / 2.5;
    else night = 1;
    if (hour >= 16.5 && hour < 20.5) dusk = 1 - Math.abs(hour - 18.6) / 2.1;
    else if (hour >= 5.5 && hour < 8) dusk = 0.6 - Math.abs(hour - 6.6) / 2.4;
    dusk = Math.max(0, dusk);
    night = Math.max(0, Math.min(1, night));
    env.night = night; env.dusk = dusk * (1 - Math.min(1, greyS * 0.6)); env.rain = rain ? 1 : 0; env.grey = Math.round(greyS * 10) / 10;
    env.morn = hour < 12;
    env.key = '|' + Math.round(night * 24) + '|' + Math.round(env.dusk * 8) + '|' + env.grey + (env.morn ? 'm' : 'e');
  }
  R.isNight = () => env.night > 0.5;
  R.env = env;

  // ---------- geometry ------------------------------------------------------
  function P(u, v, z) { return [(u - v) * HW, (u + v) * HH - (z || 0)]; }
  function poly(pts, fill) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const x = OX + (p[0] - p[1]) * HW, y = OY + (p[0] + p[1]) * HH - (p[2] || 0);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  let OX = 0, OY = 0, ZS = 1, BID = 0; // current part origin, z scale, building id (for window hash)
  const lights = []; // glow sources this frame [x,y,radius,color,alpha]

  // ---------- parts ---------------------------------------------------------
  function hash(a, b) { return Wd().hash(a, b, 99); }
  function litFrac() {
    const h = LH.state ? (LH.state.time / 60) % 24 : 12;
    if (h >= 23 || h < 5) return 0.25;
    if (h >= 20) return 0.75;
    return 0.6;
  }

  function drawBox(p) {
    const u0 = p.u, v0 = p.v, u1 = p.u + p.w, v1 = p.v + p.d, z0 = (p.z || 0) * ZS, z1 = z0 + p.h * ZS;
    const c = p.c;
    if (p.h > 0) {
      poly([[u0, v1, z0], [u1, v1, z0], [u1, v1, z1], [u0, v1, z1]], C(c, -0.03));
      poly([[u1, v0, z0], [u1, v1, z0], [u1, v1, z1], [u1, v0, z1]], C(c, -0.17));
    }
    if (p.h >= 8 && (p.win || p.door) && ZS > 0.75) { const zp = z0 + 1.7 * ZS; poly([[u0, v1 + 0.003, z0], [u1, v1 + 0.003, z0], [u1, v1 + 0.003, zp], [u0, v1 + 0.003, zp]], C(c, -0.2)); poly([[u1 + 0.003, v0, z0], [u1 + 0.003, v1, z0], [u1 + 0.003, v1, zp], [u1 + 0.003, v0, zp]], C(c, -0.32)); }
    if (ZS > 0.75 && p.h > 0) decorateBox(p, u0, v0, u1, v1, z0, z1);
    const chim = !p.nocap && p.w <= 0.1 && p.d <= 0.1 && p.h >= 18 && (!p.roof || p.roof.t === 'flat');
    if (!p.nocap && p.w <= 0.08 && p.d <= 0.08 && p.h >= 20 && ZS >= 1 && !R.menuMode && (SEAS === 3 || (SEAS === 2 && env.night > 0.4))) {
      const uc = u0 + p.w / 2, vc = v0 + p.d / 2;
      emit(OX + (uc - vc) * HW, OY + (uc + vc) * HH - z1, 'smoke', 0.3);
    }
    const rf = p.roof || { t: 'flat' };
    const rc = SNOW > 0 && !p.nosnow ? mixHex(rf.c || c, '#f3f5f6', 0.78 * SNOW) : rf.c || c;
    const rh = (rf.h || 0) * ZS;
    if (rf.t === 'flat') {
      poly([[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]], C(rc, 0.16));
      if (p.w > 0.3 && p.d > 0.3 && p.h > 8) {
        const i = 0.035;
        poly([[u0 + i, v0 + i, z1], [u1 - i, v0 + i, z1], [u1 - i, v1 - i, z1], [u0 + i, v1 - i, z1]], C(rc, -0.03));
        const t = 0.03;
        poly([[u0 + i, v0 + i, z1], [u1 - i, v0 + i, z1], [u1 - i, v0 + i + t, z1], [u0 + i + t, v0 + i + t, z1], [u0 + i + t, v1 - i, z1], [u0 + i, v1 - i, z1]], C(rc, -0.14));
        if ((p.win || p.door) && p.h >= 24 && p.w > 0.4 && p.d > 0.4 && ZS === 1 && !p.nounits) {
          const zz = (p.z || 0) + p.h, k = hash(BID * 3 + Math.round(p.h), 5);
          drawBox({ u: u1 - 0.24, v: v0 + 0.1, w: 0.13, d: 0.1, h: 3.2, z: zz, c: '#c9ccc8', nounits: 1, roof: { t: 'flat', c: '#dfe1de' } });
          if (k > 0.35) drawBox({ u: u0 + 0.1, v: v1 - 0.2, w: 0.09, d: 0.09, h: 2.4, z: zz, c: '#b9bcb8', nounits: 1, roof: { t: 'flat', c: '#8f9497' } });
          if (k > 0.6) drawBox({ u: u0 + 0.12, v: v0 + 0.1, w: 0.05, d: 0.05, h: 4.5, z: zz, c: '#a8adb0', nounits: 1, nocap: 1, roof: { t: 'flat', c: '#8f9497' } });
        }
      }
    } else if (rf.t === 'gable') {
      const vm = (v0 + v1) / 2, o = 0.05;
      poly([[u0, v0 - o, z1], [u1, v0 - o, z1], [u1, vm, z1 + rh], [u0, vm, z1 + rh]], C(rc, 0.12));
      poly([[u1, v0, z1], [u1, v1, z1], [u1, vm, z1 + rh]], C(c, -0.12));
      poly([[u0, v1 + o, z1], [u1, v1 + o, z1], [u1, vm, z1 + rh], [u0, vm, z1 + rh]], C(rc, -0.02));
      if (ZS > 0.75 && !FAR) for (let k = 1; k < 4; k++) { const t = k / 4, vv = v1 + o + (vm - v1 - o) * t, zz = z1 + rh * t; poly([[u0, vv, zz], [u1, vv, zz], [u1, vv - 0.012, zz + 0.7], [u0, vv - 0.012, zz + 0.7]], C(rc, -0.12)); }
    } else if (rf.t === 'gablev') {
      const um = (u0 + u1) / 2, o = 0.05;
      poly([[u0 - o, v0, z1], [u0 - o, v1, z1], [um, v1, z1 + rh], [um, v0, z1 + rh]], C(rc, 0.12));
      poly([[u0, v1, z1], [u1, v1, z1], [um, v1, z1 + rh]], C(c, 0.02));
      poly([[u1 + o, v0, z1], [u1 + o, v1, z1], [um, v1, z1 + rh], [um, v0, z1 + rh]], C(rc, -0.12));
      if (ZS > 0.75 && !FAR) for (let k = 1; k < 4; k++) { const t = k / 4, uu = u1 + o + (um - u1 - o) * t, zz = z1 + rh * t; poly([[uu, v0, zz], [uu, v1, zz], [uu - 0.012, v1, zz + 0.7], [uu - 0.012, v0, zz + 0.7]], C(rc, -0.24)); }
    } else if (rf.t === 'pyr') {
      const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, ap = [um, vm, z1 + rh];
      poly([[u0, v0, z1], [u0, v1, z1], ap], C(rc, 0.14));
      poly([[u0, v0, z1], [u1, v0, z1], ap], C(rc, 0.1));
      poly([[u0, v1, z1], [u1, v1, z1], ap], C(rc, 0));
      poly([[u1, v0, z1], [u1, v1, z1], ap], C(rc, -0.14));
    } else if (rf.t === 'saw') {
      const n = rf.n || 3, step = (u1 - u0) / n;
      for (let i = 0; i < n; i++) {
        const a = u0 + i * step, b = a + step;
        poly([[a, v0, z1], [a, v1, z1], [b, v1, z1 + rh], [b, v0, z1 + rh]], C(rc, 0.08));
        poly([[b, v0, z1], [b, v1, z1], [b, v1, z1 + rh], [b, v0, z1 + rh]], C('#a9c3d1', -0.1));
        poly([[a, v1, z1], [b, v1, z1], [b, v1, z1 + rh]], C(c, -0.05));
      }
    }
    if (chim) chimneyTop(p, u0, v0, u1, v1, c);
  }
  // brick chimney crown: mortar courses, a corbelled band, a stone cap slab, a dark flue and a clay pot
  function chimneyTop(p, u0, v0, u1, v1, c) {
    const zb = p.z || 0, top = zb + p.h, m = 0.0015;
    if (ZS > 0.75 && !FAR) for (let z = top - 4; z > zb + 3; z -= 2.7) {
      const a = z * ZS, b = (z + 0.32) * ZS;
      poly([[u0, v1 + m, a], [u1, v1 + m, a], [u1, v1 + m, b], [u0, v1 + m, b]], C(c, -0.13));
      poly([[u1 + m, v0, a], [u1 + m, v1, a], [u1 + m, v1, b], [u1 + m, v0, b]], C(c, -0.27));
    }
    const e = 0.011, band = mixHex(c, '#f3e6d6', 0.22);
    drawBox({ u: u0 - e, v: v0 - e, w: p.w + 2 * e, d: p.d + 2 * e, h: 1.6, z: top - 1.6, c: band, nocap: 1, roof: { t: 'flat', c: band } });
    const e2 = 0.018;
    drawBox({ u: u0 - e2, v: v0 - e2, w: p.w + 2 * e2, d: p.d + 2 * e2, h: 0.8, z: top, c: '#cfc8b8', nocap: 1, roof: { t: 'flat', c: '#e4ded1' } });
    const zf = (top + 0.8) * ZS, k = 0.004;
    poly([[u0 + k, v0 + k, zf], [u1 - k, v0 + k, zf], [u1 - k, v1 - k, zf], [u0 + k, v1 - k, zf]], '#3b3632');
    const pw = Math.min(0.03, p.w * 0.42);
    if (!FAR) drawBox({ u: u0 + p.w * 0.18, v: v0 + p.d * 0.18, w: pw, d: pw, h: 2.2, z: top + 0.8, c: '#b8694f', nocap: 1, nosnow: 1, roof: { t: 'flat', c: '#4a3a33' } });
  }

  // Windows were four fills each (frame, sill, glass, glint), thousands a frame in a big town. They are gathered per
  // box into one path per layer and colour and filled at the end, layer by layer: frames, sills, glass, mullions,
  // shades, glints. Windows never overlap one another, so it looks the same.
  const WB = [new Map(), new Map(), new Map(), new Map(), new Map(), new Map()];
  function wbAdd(layer, col, pts) {
    const L = WB[layer];
    let pa = L.get(col);
    if (!pa) L.set(col, (pa = new Path2D()));
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], x = OX + (p[0] - p[1]) * HW, y = OY + (p[0] + p[1]) * HH - (p[2] || 0);
      if (i) pa.lineTo(x, y); else pa.moveTo(x, y);
    }
    pa.closePath();
  }
  function wbFlush() {
    for (const L of WB) { for (const [col, pa] of L) { ctx.fillStyle = col; ctx.fill(pa); } L.clear(); }
  }
  function winColor(lit) { return lit && env.night > 0.25 ? (env.night > 0.6 ? '#ffd98a' : '#f6d79a') : C('#9fb6c4', -0.05); }
  // Decorations sit on the front face that looks down +v (the v1 face) unless the part has fu: then they go on
  // the u1 face, so a door, awning or sign can face the road. a = position along the face, o = outward offset.
  function decorateBox(p, u0, v0, u1, v1, z0, z1) {
    const hgt = z1 - z0, FU = !!p.fu;
    const fp = FU ? (a, o, z) => [u1 + o, a, z] : (a, o, z) => [a, v1 + o, z];
    const op = FU ? (a, o, z) => [a, v1 + o, z] : (a, o, z) => [u1 + o, a, z];
    const A0 = FU ? v0 : u0, A1 = FU ? v1 : u1, B0 = FU ? u0 : v0, B1 = FU ? u1 : v1;
    const quad = (f, a, b, za, zb, o, col) => poly([f(a, o, za), f(b, o, za), f(b, o, zb), f(a, o, zb)], col);
    const dimV = (lit) => (lit && env.night > 0.25 ? '#f2c978' : C('#8ea6b5', -0.08)); // windows on the shaded u1 face
    const winMain = FU ? dimV : winColor, winOther = FU ? winColor : dimV;
    if (p.stripe) {
      const a = z1 - Math.min(5, hgt * 0.25) * 1;
      poly([[u0, v1, a], [u1, v1, a], [u1, v1, z1], [u0, v1, z1]], C(p.stripe));
      poly([[u1, v0, a], [u1, v1, a], [u1, v1, z1], [u1, v0, z1]], C(p.stripe, -0.15));
    }
    const w = p.win;
    const door = p.door && !p.nodoor;
    const wq = (L, f, a, b, za, zb, o, col) => wbAdd(L, col, [f(a, o, za), f(b, o, za), f(b, o, zb), f(a, o, zb)]);
    const win1 = (f, aa, ww, zb, wh, lit, colF, r, i, rows) => {
      const tight = w.tight, night = lit && env.night > 0.25;
      if (!tight && ZS > 0.75 && !FAR) { wq(0, f, aa - 0.012, aa + ww + 0.012, zb - 0.7, zb + wh + 0.7, 0.0015, C('#f4f0e6', f === fp ? -0.02 : -0.16)); wq(1, f, aa - 0.02, aa + ww + 0.02, zb - 1.5, zb - 0.6, 0.004, C('#efe9dc', f === fp ? 0 : -0.14)); }
      let col = colF(lit);
      if (tight && !night) { const band = ((i * 2 + r) % 9 === 4 || (i * 2 + r) % 9 === 5) ? 0.28 : 0; col = C(mixHex('#93adbd', '#e9f2f5', Math.min(0.85, 0.12 + 0.45 * (r / Math.max(1, rows)) + band)), f === fp ? 0 : -0.12); }
      if (night) { const k = hash(BID * 11 + i * 5 + r, 31); col = k < 0.45 ? '#ffd98a' : k < 0.75 ? '#ffe9b8' : k < 0.93 ? '#f4bd73' : '#bcd3f2'; }
      wq(2, f, aa, aa + ww, zb, zb + wh, 0.002, col);
      if (tight && ZS > 0.75 && !FAR) wq(3, f, aa + ww * 0.48, aa + ww * 0.52, zb, zb + wh, 0.0025, night ? 'rgba(80,60,40,0.25)' : C('#dfe8ec', f === fp ? 0 : -0.12));
      if (night && hash(BID * 13 + i + r * 3, 37) > 0.55) wq(4, f, aa, aa + ww * 0.34, zb, zb + wh, 0.0025, 'rgba(214,140,80,0.55)');
      if (!night && !tight && ZS > 0.75 && !FAR) wbAdd(5, 'rgba(255,255,255,0.32)', [f(aa + ww * 0.08, 0.0025, zb + wh * 0.92), f(aa + ww * 0.55, 0.0025, zb + wh * 0.92), f(aa + ww * 0.08, 0.0025, zb + wh * 0.3)]);
    };
    if (w) {
      const lf = litFrac();
      const rows = w.r || 0;
      const tight = w.tight;
      const fh = hgt / Math.max(1, rows);
      const wh = tight ? fh * 0.55 : Math.min(7, fh * 0.45);
      // the face with the door gets n windows, the other front face m
      const n = FU ? (w.m == null ? w.n || 0 : w.m) : w.n || 0, m = FU ? w.n || 0 : w.m == null ? n : w.m;
      for (let r = 0; r < rows; r++) {
        const zb = z0 + fh * r + (fh - wh) * (r === 0 && door && !tight ? 0.65 : 0.5);
        for (let i = 0; i < n; i++) {
          const cw = (A1 - A0) / n, ww = cw * (tight ? 0.7 : 0.42);
          const aa = A0 + cw * i + (cw - ww) / 2;
          if (door && r === 0 && n % 2 === 1 && i === (n - 1) / 2) continue;
          const lit = hash(BID * 7 + r * 13 + i, 1 + r) < lf;
          win1(fp, aa, ww, zb, wh, lit, winMain, r, i, rows);
        }
        for (let i = 0; i < m; i++) {
          const cw = (B1 - B0) / m, ww = cw * (tight ? 0.7 : 0.42);
          const aa = B0 + cw * i + (cw - ww) / 2;
          const lit = hash(BID * 7 + r * 17 + i + 50, 3 + r) < lf;
          win1(op, aa, ww, zb, wh, lit, winOther, r, i + 50, rows);
        }
      }
      wbFlush();
    }
    if (p.band) {
      const rows = (p.win && p.win.r) || 4;
      for (let r = 1; r < rows; r++) { const z = z0 + (hgt / rows) * r - 0.8; quad(fp, A0, A1, z, z + 1.4, 0.003, C('#e6eef1')); }
    }
    if (p.balc) {
      const rows = (p.win && p.win.r) || 3;
      for (let r = 1; r < rows; r++) {
        const z = z0 + (hgt / rows) * r;
        poly([fp(A0 + 0.05, 0, z), fp(A1 - 0.05, 0, z), fp(A1 - 0.05, 0.07, z), fp(A0 + 0.05, 0.07, z)], C('#f3f1ea', 0.1));
        quad(fp, A0 + 0.05, A1 - 0.05, z, z + 2.2, 0.07, 'rgba(233,228,216,0.35)');
        if (ZS > 0.75 && !FAR) {
          quad(fp, A0 + 0.05, A1 - 0.05, z + 2.6, z + 3.1, 0.07, C('#5d646b'));
          for (let k = 0; k <= 8; k++) { const a = A0 + 0.05 + ((A1 - A0 - 0.1) * k) / 8; quad(fp, a, a + 0.006, z, z + 2.8, 0.07, C('#5d646b')); }
          if (hash(BID * 5 + r, 21) > 0.4) { const a = A0 + 0.1 + hash(BID + r, 22) * (A1 - A0 - 0.3); quad(fp, a, a + 0.05, z, z + 1.6, 0.06, C('#b9775d')); poly([fp(a - 0.01, 0.06, z + 1.6), fp(a + 0.06, 0.06, z + 1.6), fp(a + 0.04, 0.06, z + 4), fp(a + 0.01, 0.06, z + 4.2)], C('#7fa86c')); }
        }
      }
    }
    if (door) {
      const am = (A0 + A1) / 2, dw = Math.min(0.09, (A1 - A0) * 0.15), dh = Math.min(8, hgt * 0.62);
      if (ZS > 0.75 && !FAR) { quad(fp, am - dw - 0.016, am + dw + 0.016, z0, z0 + dh + 1.1, 0.0025, C('#f1ece1', FU ? -0.14 : 0)); poly([fp(am - dw - 0.03, 0, z0 + 0.9), fp(am + dw + 0.03, 0, z0 + 0.9), fp(am + dw + 0.03, 0.05, z0 + 0.9), fp(am - dw - 0.03, 0.05, z0 + 0.9)], C('#d8d2c5')); quad(fp, am - dw - 0.03, am + dw + 0.03, z0, z0 + 0.9, 0.05, C('#c4bdae')); }
      quad(fp, am - dw, am + dw, z0, z0 + dh, 0.003, C(FU ? '#6a4f3c' : '#7a5b45'));
      if (ZS > 0.75 && !FAR) { quad(fp, am - dw * 0.7, am + dw * 0.7, z0 + dh * 0.62, z0 + dh * 0.88, 0.004, C('#a9bccb', -0.05)); quad(fp, am + dw + 0.03, am + dw + 0.045, z0 + dh - 1, z0 + dh + 1, 0.006, env.night > 0.3 ? '#ffe1a0' : C('#3f454c')); }
      if (env.night > 0.4) { const q = fp(am, 0, z0 + dh * 0.6); lights.push([...P(q[0] + OXu(), q[1] + OYv(), q[2]), 7, '255,214,140', 0.25 * env.night]); }
    }
    if (p.garage && !p.nodoor) quad(fp, A0 + 0.05, A1 - 0.05, z0, z0 + hgt * 0.7, 0.003, C('#cfc6b6', -0.1));
    if (p.rollers && !p.nodoor) {
      const n = p.rollers, cw = (A1 - A0) / (n + 1);
      for (let i = 0; i < n; i++) { const a = A0 + cw * (i + 0.5) + cw * 0.2; quad(fp, a, a + cw * 0.8, z0, z0 + Math.min(12, hgt * 0.6), 0.003, C('#d9d4c8', -0.08)); }
    }
    const awning = (f, a0, a1, col) => {
      const za = z0 + Math.min(10, hgt * 0.72), aa = a0 + 0.04, ab = a1 - 0.04, out = 0.13, n = 6, st = (ab - aa) / n;
      for (let i = 0; i < n; i++) poly([f(aa + st * i, 0, za), f(aa + st * (i + 1), 0, za), f(aa + st * (i + 1), out, za - 3.5), f(aa + st * i, out, za - 3.5)], i % 2 ? C('#f6f2ea') : C(col));
      if (ZS > 0.75 && !FAR) for (let i = 0; i < n; i++) { const cl = i % 2 ? C('#f6f2ea', -0.06) : C(col, -0.08); poly([f(aa + st * i, out, za - 3.5), f(aa + st * (i + 1), out, za - 3.5), f(aa + st * (i + 1), out, za - 4.6), f(aa + st * (i + 0.5), out, za - 5.6), f(aa + st * i, out, za - 4.6)], cl); }
    };
    if (p.awn) awning(fp, A0, A1, AWN || p.awn);
    if (p.corner) { awning(fp, A0, A1, p.corner); awning(op, B0, B1, p.corner); } // a corner shop on the ground floor
    if (p.sign) quad(fp, A0 + 0.2, A1 - 0.2, z1, z1 + 5, 0, C(p.sign));
    if (NEON && (p.sign || p.awn || door) && hgt > 9) {
      // a neon strip under the roof line: dull by day, glowing at night
      const za = z1 - 4.2, on = env.night > 0.3;
      quad(fp, A0 + 0.18, A1 - 0.18, za, za + 2.2, 0.004, on ? NEON : C(NEON, -0.25));
      if (on) { const q = fp((A0 + A1) / 2, 0.05, za); lights.push([...P(q[0] + OXu(), q[1] + OYv(), q[2]), 16, NEON_RGB, 0.32 * env.night]); }
    }
    if (p.clock) {
      const q = fp(A0 + (A1 - A0) / 2, 0, z1 - 12), [x, y] = P(q[0], q[1], q[2]);
      ctx.beginPath(); ctx.ellipse(OX + x, OY + y, 4.5, 5, 0, 0, Math.PI * 2); ctx.fillStyle = C('#f6f2e8'); ctx.fill();
      ctx.strokeStyle = C('#4b4b46'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y - 3.5); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x + 2.5, OY + y); ctx.stroke();
    }
  }
  let AWN = null, NEON = null, NEON_RGB = ''; // per-building awning colour and neon strip (drawBuilding)
  // world offset helpers so lights can be stored in world coords
  let CUR_U = 0, CUR_V = 0;
  function OXu() { return CUR_U; }
  function OYv() { return CUR_V; }

  function cylBody(cx, yb, yt, rx, ry, c, sh) {
    const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    g.addColorStop(0, C(c, 0.08 + (sh || 0)));
    g.addColorStop(0.45, C(c, -0.02 + (sh || 0)));
    g.addColorStop(1, C(c, -0.22 + (sh || 0)));
    ctx.beginPath();
    ctx.moveTo(cx - rx, yt);
    ctx.lineTo(cx - rx, yb);
    ctx.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rx, yt);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
  }
  function drawCyl(p) {
    const [x, y] = P(p.u, p.v, (p.z || 0) * ZS);
    const cx = OX + x, yb = OY + y, h = p.h * ZS, yt = yb - h;
    const rx = p.r * RX, ry = p.r * RY;
    if (p.open) {
      // hyperbolic cooling tower
      const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      g.addColorStop(0, C(p.c, 0.08)); g.addColorStop(0.5, C(p.c, -0.02)); g.addColorStop(1, C(p.c, -0.22));
      ctx.beginPath();
      ctx.moveTo(cx - rx, yb);
      ctx.quadraticCurveTo(cx - rx * 0.55, yb - h * 0.6, cx - rx * 0.72, yt);
      ctx.lineTo(cx + rx * 0.72, yt);
      ctx.quadraticCurveTo(cx + rx * 0.55, yb - h * 0.6, cx + rx, yb);
      ctx.ellipse(cx, yb, rx, ry, 0, 0, Math.PI, false);
      ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, yt, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2); ctx.fillStyle = C(p.c, -0.35); ctx.fill();
      if (p.steam && ZS >= 1) emit(cx, yt, 'steam', 0.9);
      return;
    }
    if (p.bands) {
      const n = 5, seg = h / n;
      for (let i = 0; i < n; i++) cylBody(cx, yb - seg * i, yb - seg * (i + 1), rx, ry, i % 2 ? p.bands : p.c);
    } else cylBody(cx, yb, yt, rx, ry, p.c);
    ctx.beginPath(); ctx.ellipse(cx, yt, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.glow && env.night > 0.3 ? '#ffe6a0' : C(p.topc || p.c, p.topc ? 0 : 0.12);
    ctx.fill();
    if (p.glow && env.night > 0.3) lights.push([x + CUR_UVx(), y + CUR_UVy() - h / 2, 30, '255,226,150', 0.5 * env.night]);
    if (p.top) {
      ctx.beginPath(); ctx.moveTo(cx - rx, yt); ctx.lineTo(cx, yt - p.top * ZS); ctx.lineTo(cx + rx, yt);
      ctx.ellipse(cx, yt, rx, ry, 0, 0, Math.PI, false); ctx.closePath();
      ctx.fillStyle = C(p.topc || '#a8adb0', -0.05); ctx.fill();
    }
    if (p.smoke && ZS >= 1) emit(cx, yt - (p.top || 0), 'smoke', 0.6);
  }
  function CUR_UVx() { return (CUR_U - CUR_V) * HW; }
  function CUR_UVy() { return (CUR_U + CUR_V) * HH; }

  // a round crown: six puffs up close, the three that shape it when zoomed out
  const CROWN = [[0, 1.5, 8.6, -0.16], [4.2, 1.8, 5.4, -0.2], [-4.6, 0.6, 5.6, -0.08], [-1.5, -3, 6.6, 0], [2.6, -4.2, 5, 0.05], [-3.4, -4.6, 3.6, 0.12]];
  const CROWN_FAR = [[0, 1.5, 8.6, -0.16], [-1.5, -3, 6.6, 0], [-3.4, -4.6, 3.6, 0.12]];
  function drawTreeAt(x, y, s, kind, sway, lod) {
    // x,y absolute world px at ground
    s *= ZS > 0 ? Math.min(1, ZS + 0.2) : 1;
    kind = seasonKind(kind);
    if (kind === 'bare') {
      ctx.beginPath(); ctx.ellipse(x + 7 * s, y + 1, 8 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(70,80,90,0.12)'; ctx.fill();
      ctx.strokeStyle = C('#7a5b45'); ctx.lineCap = 'round';
      const br = (bx, by, a, len, w, d) => { const ex = bx + Math.cos(a) * len + (d === 0 ? sw0(sway) : 0), ey = by + Math.sin(a) * len; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); if (d < 3) { br(ex, ey, a - 0.45, len * 0.68, w * 0.62, d + 1); br(ex, ey, a + 0.4, len * 0.62, w * 0.62, d + 1); } else if (!lod && SNOW > 0.2) { ctx.fillStyle = C('#f6f8f9'); ctx.beginPath(); ctx.ellipse(ex, ey, 1.4 * s, 0.6 * s, 0, 0, 7); ctx.fill(); } };
      br(x, y, -Math.PI / 2, 9 * s, 2.6 * s, 0);
      return;
    }
    ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 0.5, 12 * s, 4 * s, -0.12, 0, Math.PI * 2); ctx.fillStyle = 'rgba(50,70,40,0.17)'; ctx.fill();
    const sw = sway || 0;
    if (kind === 'pine' && !lod) {
      ctx.fillStyle = C('#6e5240'); ctx.beginPath(); ctx.moveTo(x - 1.6 * s, y); ctx.lineTo(x - 1 * s, y - 7 * s); ctx.lineTo(x + 1 * s, y - 7 * s); ctx.lineTo(x + 1.6 * s, y); ctx.closePath(); ctx.fill();
      const tiers = 4;
      for (let i = 0; i < tiers; i++) {
        const by = y - (4.5 + i * 5.6) * s, w = (10.5 - i * 2.2) * s, ht = 11 * s, tx = x + sw * (i + 1) * 0.35, ty = by - ht;
        const L = C(i % 2 ? '#6a9466' : '#5f8b5c'), D = C('#4c7552'), H = C('#86b27a');
        ctx.beginPath(); ctx.moveTo(tx, ty);
        ctx.lineTo(x + w, by); ctx.lineTo(x + w * 0.6, by - 1.4 * s); ctx.lineTo(x + w * 0.3, by + 0.6 * s); ctx.lineTo(x, by - 1.2 * s); ctx.lineTo(x - w * 0.3, by + 0.6 * s); ctx.lineTo(x - w * 0.6, by - 1.4 * s); ctx.lineTo(x - w, by); ctx.closePath(); ctx.fillStyle = L; ctx.fill();
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x + w, by); ctx.lineTo(x + w * 0.6, by - 1.4 * s); ctx.lineTo(x + w * 0.3, by + 0.6 * s); ctx.lineTo(x + w * 0.12, by - 0.5 * s); ctx.closePath(); ctx.fillStyle = D; ctx.fill();
        if (!FAR) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x - w * 0.55, by - 1.6 * s); ctx.lineTo(x - w * 0.25, by - 2.4 * s); ctx.closePath(); ctx.fillStyle = H; ctx.fill(); }
        if (SNOW > 0.25) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + w * 0.42, ty + ht * 0.42); ctx.lineTo(tx, ty + ht * 0.32); ctx.lineTo(tx - w * 0.42, ty + ht * 0.42); ctx.closePath(); ctx.fillStyle = C('#f4f6f7'); ctx.fill(); }
      }
      return;
    }
    if (kind === 'pine') {
      if (!lod) { ctx.fillStyle = C('#7a5b45'); ctx.fillRect(x - 1.2 * s, y - 6 * s, 2.4 * s, 6 * s); }
      const g1 = C('#5f8b62'), g2 = C('#6e9a6b', 0), g3 = C('#7da874');
      const tiers = lod ? 1 : 3;
      for (let i = 0; i < tiers; i++) {
        const by = y - (5 + i * 7) * s, w = (10 - i * 2.4) * s, ht = (lod ? 26 : 13) * s;
        ctx.beginPath(); ctx.moveTo(x - w, by); ctx.lineTo(x + sw * (i + 1) * 0.4, by - ht); ctx.lineTo(x + w, by); ctx.closePath();
        ctx.fillStyle = i === 0 ? g1 : i === 1 ? g2 : g3; ctx.fill();
        if (!lod) { ctx.beginPath(); ctx.moveTo(x + sw * (i + 1) * 0.4, by - ht); ctx.lineTo(x + w, by); ctx.lineTo(x + w * 0.2, by); ctx.closePath(); ctx.fillStyle = C('#4f7a55', -0.05); ctx.fill(); }
        if (SNOW > 0.25) { const tx = x + sw * (i + 1) * 0.4, ty = by - ht; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + w * 0.42, ty + ht * 0.42); ctx.lineTo(tx, ty + ht * 0.32); ctx.lineTo(tx - w * 0.42, ty + ht * 0.42); ctx.closePath(); ctx.fillStyle = C('#f4f6f7'); ctx.fill(); }
      }
      return;
    }
    if (kind === 'palm' && !lod) {
      const tx = x + 3 * s + sw, ty = y - 25 * s;
      for (let i = 0; i < 7; i++) { const t0 = i / 7, t1 = (i + 1) / 7; const ax = x + (tx - x) * t0 + Math.sin(t0 * 2.4) * 2 * s, ay = y + (ty - y) * t0, bx2 = x + (tx - x) * t1 + Math.sin(t1 * 2.4) * 2 * s, by2 = y + (ty - y) * t1; ctx.strokeStyle = C(i % 2 ? '#a6845d' : '#93734f'); ctx.lineWidth = (2.6 - t0 * 0.9) * s; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx2, by2); ctx.stroke(); }
      const fr = [[-1, 0.15], [-0.55, -0.55], [0.1, -0.9], [0.7, -0.5], [1, 0.2], [0.35, 0.55], [-0.4, 0.6]];
      fr.forEach(([dx, dy], i) => {
        const ex = tx + dx * 13 * s, ey = ty + dy * 5 * s + 3.5 * s, mx = tx + dx * 7 * s, my = ty + dy * 4 * s - 3 * s;
        ctx.fillStyle = C(i % 2 ? '#6f9d5d' : '#5f8d52');
        ctx.beginPath(); ctx.moveTo(tx, ty - 1 * s); ctx.quadraticCurveTo(mx, my - 4 * s, ex, ey); ctx.quadraticCurveTo(mx, my + 2.5 * s, tx, ty + 1.5 * s); ctx.fill();
        ctx.strokeStyle = C('#4e7a45'); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my - 0.6 * s, ex, ey); ctx.stroke();
      });
      ctx.fillStyle = C('#7a5b3e'); for (const [dx, dy] of [[-1.3, 1.6], [1.2, 1.8], [0, 2.4]]) { ctx.beginPath(); ctx.arc(tx + dx * s, ty + dy * s, 1.3 * s, 0, 7); ctx.fill(); }
      return;
    }
    if (kind === 'palm') {
      ctx.strokeStyle = C('#9b7a55'); ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 12 * s, x + 2 * s + sw, y - 24 * s); ctx.stroke();
      const tx = x + 2 * s + sw, ty = y - 24 * s;
      ctx.fillStyle = C('#6f9d5d');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath(); ctx.ellipse(tx + Math.cos(a) * 6 * s, ty + Math.sin(a) * 3 * s + 1, 7 * s, 2.2 * s, a, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    if (kind === 'willow' && !lod) {
      ctx.fillStyle = C('#7a5b45'); ctx.beginPath(); ctx.moveTo(x - 2 * s, y); ctx.lineTo(x - 1.2 * s, y - 13 * s); ctx.lineTo(x + 1.2 * s, y - 13 * s); ctx.lineTo(x + 2 * s, y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + sw * 0.4, y - 19 * s, 11 * s, 7.5 * s, 0, 0, Math.PI * 2); ctx.fillStyle = C('#7fa462'); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 2.5 * s + sw * 0.4, y - 21.5 * s, 6.5 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fillStyle = C('#9cc27c'); ctx.fill();
      ctx.lineCap = 'round';
      for (let layer = 0; layer < 2; layer++) {
        ctx.strokeStyle = C(layer ? '#a9cb86' : '#759d5c'); ctx.lineWidth = (layer ? 1.4 : 1.9) * s; ctx.beginPath();
        for (let i = 0; i < 11; i++) { const dx = (i - 5) * 2 * s + (layer ? 1 * s : 0), len = (8 + ((i * 7 + layer * 3) % 5)) * s; ctx.moveTo(x + dx + sw * 0.4, y - 17 * s - Math.abs(i - 5) * 0.4 * s); ctx.quadraticCurveTo(x + dx * 1.2 + sw, y - 17 * s + len * 0.5, x + dx * 1.22 + sw * 1.2, y - 17 * s + len); }
        ctx.stroke();
      }
      return;
    }
    if (kind === 'willow') {
      if (!lod) { ctx.fillStyle = C('#7a5b45'); ctx.fillRect(x - 1.4 * s, y - 12 * s, 2.8 * s, 12 * s); }
      ctx.beginPath(); ctx.ellipse(x + sw * 0.4, y - 18 * s, 10 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fillStyle = C('#8fb36f'); ctx.fill();
      if (!lod) {
        ctx.strokeStyle = C('#9cbf78'); ctx.lineWidth = 1.6 * s; ctx.lineCap = 'round'; ctx.beginPath();
        for (let i = 0; i < 9; i++) { const dx = (i - 4) * 2.3 * s; ctx.moveTo(x + dx + sw * 0.4, y - 18 * s); ctx.quadraticCurveTo(x + dx * 1.25 + sw, y - 10 * s, x + dx * 1.2 + sw * 1.2, y - (3 + (i % 3)) * s); }
        ctx.stroke();
      }
      return;
    }
    if (kind === 'bush' && !lod) {
      for (const [dx, dy, r, c] of [[3.5, -3.5, 5.5, '#5f8b57'], [-3.5, -3.5, 5.5, '#6a9760'], [0, -6, 6.5, '#74a468'], [-1.5, -8, 4, '#8bb878']]) { ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.8 * s, 0, 0, 7); ctx.fillStyle = C(c); ctx.fill(); }
      const fl = ['#f3f1ea', '#e9b7c4', '#f2d06b'][Math.floor(Math.abs(x * 7 + y * 3)) % 3];
      ctx.fillStyle = C(fl); for (const [dx, dy] of [[-4, -5], [2, -8.5], [4.5, -4], [-1, -3], [0.5, -6.2]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 0.9 * s, 0, 7); ctx.fill(); }
      return;
    }
    if (kind === 'bush') {
      ctx.beginPath(); ctx.ellipse(x, y - 4 * s, 9 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fillStyle = C('#6f9c62'); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - 2 * s, y - 6 * s, 5 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.fillStyle = C('#82b072'); ctx.fill();
      return;
    }
    const base = kind === 'cherry' ? '#e7aebf' : kind === 'autumn' ? '#d9a35c' : kind === 'maple' ? '#c95a45' : '#7fa86c';
    const hi = kind === 'cherry' ? '#f4cbd6' : kind === 'autumn' ? '#e9bd78' : kind === 'maple' ? '#e07b5f' : '#95bb7c';
    if (!lod) {
      ctx.fillStyle = C('#7a5b45'); ctx.beginPath(); ctx.moveTo(x - 2 * s, y); ctx.lineTo(x - 1.1 * s, y - 10 * s); ctx.lineTo(x + 1.1 * s, y - 10 * s); ctx.lineTo(x + 2 * s, y); ctx.closePath(); ctx.fill();
      if (!FAR) { ctx.strokeStyle = C('#7a5b45'); ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.moveTo(x, y - 8 * s); ctx.lineTo(x + 3 * s, y - 12 * s); ctx.stroke(); }
      const cx0 = x + sw * 0.5, cy0 = y - 16.5 * s;
      for (const [dx, dy, r, sh] of FAR ? CROWN_FAR : CROWN) { ctx.beginPath(); ctx.arc(cx0 + dx * s, cy0 + dy * s, r * s, 0, Math.PI * 2); ctx.fillStyle = sh > 0.1 ? C(hi) : C(base, sh); ctx.fill(); }
      if (kind === 'cherry' && !FAR) { ctx.fillStyle = C('#fbe6ec'); for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = (2 + (i % 4) * 1.6) * s; ctx.beginPath(); ctx.arc(cx0 + Math.cos(a) * rr, cy0 - 1.5 * s + Math.sin(a) * rr * 0.8, 0.9 * s, 0, 7); ctx.fill(); } }
      return;
    }
    if (!lod) { ctx.fillStyle = C('#7a5b45'); ctx.fillRect(x - 1.3 * s, y - 9 * s, 2.6 * s, 9 * s); }
    ctx.beginPath(); ctx.arc(x + sw * 0.5, y - 16 * s, 8.5 * s, 0, Math.PI * 2); ctx.fillStyle = C(base); ctx.fill();
    if (!lod) {
      ctx.beginPath(); ctx.arc(x + 3.5 * s + sw * 0.5, y - 13.5 * s, 5.5 * s, 0, Math.PI * 2); ctx.fillStyle = C(base, -0.1); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 2.8 * s + sw * 0.6, y - 19 * s, 4.5 * s, 0, Math.PI * 2); ctx.fillStyle = C(hi); ctx.fill();
    }
  }

  function sw0(v) { return (v || 0) * 0.3; }
  // ---- extra parts used by the round-3 building art (zart3.js) ----
  const XP = {
    // faceted glass dome: a lattice of meridians and rings over a pale glass shell
    xdome(p) {
      const [x, y] = P(p.u, p.v, (p.z || 0) * ZS), cx = OX + x, cy = OY + y, rx = p.r * RX, ry = p.r * RY, h = p.h * ZS;
      ctx.fillStyle = C('#d3dcdc'); ctx.beginPath(); ctx.ellipse(cx, cy + 1, rx + 3, ry + 1.6, 0, 0, 7); ctx.fill();
      const shell = () => { ctx.beginPath(); ctx.moveTo(cx - rx, cy); ctx.bezierCurveTo(cx - rx, cy - h * 0.56, cx - rx * 0.56, cy - h, cx, cy - h); ctx.bezierCurveTo(cx + rx * 0.56, cy - h, cx + rx, cy - h * 0.56, cx + rx, cy); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false); ctx.closePath(); };
      const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      g.addColorStop(0, C('#e6f4f8')); g.addColorStop(0.45, C('#c6e3ec')); g.addColorStop(1, C('#94bccb'));
      shell(); ctx.globalAlpha = 0.9; ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
      ctx.save(); shell(); ctx.clip();
      ctx.strokeStyle = env.night > 0.4 ? 'rgba(255,236,180,0.55)' : 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.7; ctx.beginPath();
      for (let i = -4; i <= 4; i++) { const t = i / 5, bx = cx + rx * t, by = cy + ry * Math.sqrt(1 - t * t); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx + rx * t * 1.05, cy - h * 0.82, cx, cy - h); }
      for (let k = 1; k <= 4; k++) { const f = k / 5, w = rx * Math.sqrt(1 - f * f * 0.92), yy = cy - h * (1 - Math.pow(1 - f, 1.6)); ctx.moveTo(cx + w, yy); ctx.ellipse(cx, yy, w, (ry * w) / rx, 0, 0, Math.PI, false); }
      ctx.stroke();
      const hl = ctx.createRadialGradient(cx - rx * 0.4, cy - h * 0.62, 1, cx - rx * 0.4, cy - h * 0.62, rx * 0.7);
      hl.addColorStop(0, 'rgba(255,255,255,0.75)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hl; ctx.fillRect(cx - rx, cy - h, rx * 2, h + ry);
      ctx.restore();
      ctx.strokeStyle = C('#9fb3ba'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false); ctx.stroke();
      if (env.night > 0.3) lights.push([x + CUR_UVx(), y + CUR_UVy() - h * 0.45, rx * 1.4, '255,232,170', 0.4 * env.night]);
    },
    xpitch(p) {
      const { u0, v0, u1, v1 } = p, n = 8;
      for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b2 = u0 + ((u1 - u0) * (i + 1)) / n; poly([[a, v0, 0.3], [b2, v0, 0.3], [b2, v1, 0.3], [a, v1, 0.3]], C(i % 2 ? '#86b96a' : '#93c477')); }
      const m = 0.06, A = u0 + m, B = u1 - m, Cv = v0 + m, D = v1 - m, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
      const L = (pts) => { ctx.moveTo(OX + P(pts[0][0], pts[0][1], 0.4)[0], OY + P(pts[0][0], pts[0][1], 0.4)[1]); for (let i = 1; i < pts.length; i++) { const q = P(pts[i][0], pts[i][1], 0.4); ctx.lineTo(OX + q[0], OY + q[1]); } };
      ctx.strokeStyle = C('#f4f2ea'); ctx.lineWidth = 0.9; ctx.beginPath();
      L([[A, Cv], [B, Cv], [B, D], [A, D], [A, Cv]]); L([[um, Cv], [um, D]]);
      const bw = (D - Cv) * 0.25; L([[A, vm - bw], [A + 0.16, vm - bw], [A + 0.16, vm + bw], [A, vm + bw]]); L([[B, vm - bw], [B - 0.16, vm - bw], [B - 0.16, vm + bw], [B, vm + bw]]);
      ctx.stroke();
      const [cx, cy] = P(um, vm, 0.4); ctx.beginPath(); ctx.ellipse(OX + cx, OY + cy, 0.13 * RX, 0.13 * RY, 0, 0, 7); ctx.stroke();
      for (const uu of [A, B]) { const a = P(uu, vm - bw * 0.45, 0), b2 = P(uu, vm + bw * 0.45, 0); ctx.beginPath(); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + a[0], OY + a[1] - 4); ctx.lineTo(OX + b2[0], OY + b2[1] - 4); ctx.lineTo(OX + b2[0], OY + b2[1]); ctx.strokeStyle = C('#ffffff'); ctx.lineWidth = 1; ctx.stroke(); }
    },
    // stand of seats rising toward one edge ('n' -v, 'w' -u, 's' +v, 'e' +u) with coloured rows and a crowd
    xstand(p) {
      const { u0, v0, u1, v1, side } = p, zl = 2 * ZS, zh = p.h * ZS, rows = p.rows || 6, cols = p.cols || ['#e58f7a', '#f3efe4'];
      const wall = C(p.wall || '#e7e1d3', -0.12), wall2 = C(p.wall || '#e7e1d3', -0.02);
      if (side === 'n' || side === 'w') {
        // seating faces the viewer
        if (side === 'n') { poly([[u0, v1, 0], [u1, v1, 0], [u1, v1, zl], [u0, v1, zl]], wall2); poly([[u1, v0, 0], [u1, v1, 0], [u1, v1, zl], [u1, v0, zh]], wall); }
        else { poly([[u1, v0, 0], [u1, v1, 0], [u1, v1, zl], [u1, v0, zl]], wall); poly([[u0, v1, 0], [u1, v1, 0], [u1, v1, zl], [u0, v1, zh]], wall2); }
        for (let i = 0; i < rows; i++) {
          const f0 = i / rows, f1 = (i + 1) / rows, za = zl + (zh - zl) * f0, zb = zl + (zh - zl) * f1;
          const q = side === 'n' ? [[u0, v1 - (v1 - v0) * f0, za], [u1, v1 - (v1 - v0) * f0, za], [u1, v1 - (v1 - v0) * f1, zb], [u0, v1 - (v1 - v0) * f1, zb]]
            : [[u1 - (u1 - u0) * f0, v0, za], [u1 - (u1 - u0) * f0, v1, za], [u1 - (u1 - u0) * f1, v1, zb], [u1 - (u1 - u0) * f1, v0, zb]];
          poly(q, C(cols[i % cols.length], i % 2 ? 0.04 : -0.04));
          if (ZS > 0.75 && !p.empty) {
            const N = 14;
            for (let k = 0; k < N; k++) {
              const hk = hash(BID * 7 + i * 31 + k, 3); if (hk < 0.35) continue;
              const t = (k + 0.5) / N, f = (f0 + f1) / 2, z = (za + zb) / 2 + 1.2;
              const [sx, sy] = side === 'n' ? P(u0 + (u1 - u0) * t, v1 - (v1 - v0) * f, z) : P(u1 - (u1 - u0) * f, v0 + (v1 - v0) * t, z);
              ctx.fillStyle = C(['#5d6f86', '#c96a5b', '#e8c873', '#86ad73', '#f3f1ea', '#7ea6c9'][Math.floor(hk * 60) % 6]);
              ctx.fillRect(OX + sx - 0.8, OY + sy - 1.6 + Math.sin(T * 3 + k + i) * (LH.state && LH.state.fx && LH.state.fx.happy > 0 ? 0.6 : 0.15), 1.6, 1.8);
            }
          }
        }
      } else {
        // seen from behind: the back wall, a rim and the top rows peeking over it
        if (side === 's') { poly([[u0, v1, 0], [u1, v1, 0], [u1, v1, zh], [u0, v1, zh]], wall2); poly([[u1, v0, 0], [u1, v1, 0], [u1, v1, zh], [u1, v0, zl]], wall); poly([[u0, v1 - 0.03, zh], [u1, v1 - 0.03, zh], [u1, v1, zh], [u0, v1, zh]], C(cols[0])); }
        else { poly([[u1, v0, 0], [u1, v1, 0], [u1, v1, zh], [u1, v0, zh]], wall); poly([[u0, v1, 0], [u1, v1, 0], [u1, v1, zh], [u0, v1, zl]], wall2); poly([[u1 - 0.03, v0, zh], [u1, v0, zh], [u1, v1, zh], [u1 - 0.03, v1, zh]], C(cols[0])); }
        ctx.strokeStyle = C(p.wall || '#e7e1d3', -0.2); ctx.lineWidth = 0.6; ctx.beginPath();
        for (let k = 1; k < 3; k++) { const z = (zh * k) / 3; const a = side === 's' ? P(u0, v1, z) : P(u1, v0, z), b2 = P(u1, v1, z); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
        ctx.stroke();
      }
    },
    // stadium floodlight: lattice mast and a bank of lamps
    xflood(p) {
      const [x, y] = P(p.u, p.v, 0), h = p.h * ZS, X = OX + x, Y = OY + y;
      ctx.strokeStyle = C('#9aa0a3'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(X - 1.2, Y); ctx.lineTo(X - 0.4, Y - h); ctx.moveTo(X + 1.2, Y); ctx.lineTo(X + 0.4, Y - h); ctx.stroke();
      ctx.lineWidth = 0.5; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Y - (h * i) / 6, b2 = Y - (h * (i + 1)) / 6; ctx.moveTo(X - 1.1, a); ctx.lineTo(X + 1.1, b2); } ctx.stroke();
      const on = env.night > 0.3;
      ctx.fillStyle = C('#5b6166'); ctx.fillRect(X - 6, Y - h - 6, 12, 7);
      ctx.fillStyle = on ? '#fff8dc' : C('#e6e3d8');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(X - 5 + i * 3.6, Y - h - 5 + j * 3, 2.6, 2.2);
      if (on) lights.push([x + CUR_UVx(), y + CUR_UVy() - h, 46, '255,250,222', 0.42 * env.night]);
    },
    // roller coaster: lattice supports, a two-rail track with ties and a train of cars
    xcoaster(p) {
      const N = 56, pts = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const z = (p.z0 + Math.max(0, Math.sin(a)) * p.h + Math.max(0, Math.sin(a * 2 + 1)) * p.h * 0.3) * ZS;
        const u = p.u + Math.cos(a) * p.ru, v = p.v + Math.sin(a) * p.rv;
        pts.push({ u, v, z, a });
      }
      // supports (behind first: larger u+v later)
      for (let i = 0; i < N; i += 2) {
        const q = pts[i], [x0, y0] = P(q.u, q.v, 0), [x1, y1] = P(q.u, q.v, q.z);
        ctx.strokeStyle = C('#bdb5a6'); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(OX + x0 - 1, OY + y0); ctx.lineTo(OX + x1 - 0.6, OY + y1); ctx.moveTo(OX + x0 + 1, OY + y0); ctx.lineTo(OX + x1 + 0.6, OY + y1); ctx.stroke();
        if (q.z > 10) { ctx.lineWidth = 0.5; ctx.beginPath(); for (let k = 0; k < q.z / 6; k++) { ctx.moveTo(OX + x0 - 1, OY + y0 - k * 6); ctx.lineTo(OX + x0 + 1, OY + y0 - k * 6 - 6); } ctx.stroke(); }
      }
      const side = (q, s) => { const nx = Math.cos(q.a) * 0.045 * s, ny = Math.sin(q.a) * 0.045 * s; return P(q.u + nx, q.v + ny, q.z); };
      ctx.strokeStyle = C('#9a8f80'); ctx.lineWidth = 0.7; ctx.beginPath();
      for (let i = 0; i < N; i++) { const a = side(pts[i], -1), b2 = side(pts[i], 1); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
      ctx.stroke();
      for (const s of [-1, 1]) { ctx.strokeStyle = C(p.c || '#d9584a', s > 0 ? -0.1 : 0.05); ctx.lineWidth = 1.5; ctx.beginPath(); pts.forEach((q, i) => { const r = side(q, s); if (i) ctx.lineTo(OX + r[0], OY + r[1]); else ctx.moveTo(OX + r[0], OY + r[1]); }); ctx.stroke(); }
      const pos = (T * 0.09 + BID * 0.13) % 1, cc = ['#e8c873', '#7ea6c9', '#86ad73', '#e58f7a'];
      for (let k = 0; k < 4; k++) {
        const f = (pos - k * 0.022 + 1) % 1, i = Math.floor(f * N), q = pts[i], q2 = pts[i + 1], t = f * N - i;
        const [x, y] = P(q.u + (q2.u - q.u) * t, q.v + (q2.v - q.v) * t, q.z + (q2.z - q.z) * t + 1.5);
        ctx.fillStyle = C(cc[k]); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 1.2, 3.2, 2.2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C('#f3d6c2'); ctx.beginPath(); ctx.arc(OX + x, OY + y - 3.6, 1, 0, 7); ctx.fill();
      }
    },
    // corrugated wall ribs on the two visible faces of a shed
    xribs(p) {
      const z = p.h * ZS; ctx.lineWidth = 0.6;
      ctx.strokeStyle = C(p.c, -0.12); ctx.beginPath();
      for (let i = 1; i < 14; i++) { const u = p.u0 + ((p.u1 - p.u0) * i) / 14, a = P(u, p.v1 + 0.002, 0), b2 = P(u, p.v1 + 0.002, z); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
      ctx.stroke(); ctx.strokeStyle = C(p.c, -0.27); ctx.beginPath();
      for (let i = 1; i < 10; i++) { const v = p.v0 + ((p.v1 - p.v0) * i) / 10, a = P(p.u1 + 0.002, v, 0), b2 = P(p.u1 + 0.002, v, z); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
      ctx.stroke();
    },
    // forklift with mast and a pallet
    xfork(p) {
      drawBox({ u: p.u, v: p.v, w: 0.12, d: 0.08, h: 3.2, c: '#e8b93f', roof: { t: 'flat', c: '#d9a92f' } });
      drawBox({ u: p.u + 0.03, v: p.v + 0.01, w: 0.05, d: 0.06, h: 2.6, z: 3.2, c: '#cfe4ec', roof: { t: 'flat', c: '#3c3f44' } });
      drawBox({ u: p.u + 0.12, v: p.v, w: 0.015, d: 0.08, h: 8, c: '#55606b' });
      drawBox({ u: p.u + 0.14, v: p.v - 0.01, w: 0.1, d: 0.1, h: 3, z: 1.2, c: '#d8b26a', roof: { t: 'flat', c: '#e4c58a' } });
    },
    // wind turbine: tapered tower, nacelle, three shaded blades with red tips
    xturbine(p) {
      const [x, y] = P(p.u, p.v, (p.z0 || 0) * ZS), X = OX + x, Y = OY + y, h = p.h * ZS, r = p.r * ZS;
      const g = ctx.createLinearGradient(X - 3, 0, X + 3, 0); g.addColorStop(0, C('#ffffff')); g.addColorStop(1, C('#c9ccc8'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X - 2.6, Y); ctx.lineTo(X - 1.2, Y - h); ctx.lineTo(X + 1.2, Y - h); ctx.lineTo(X + 2.6, Y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#e8e6df'); ctx.beginPath(); ctx.ellipse(X, Y, 3.4, 1.6, 0, 0, 7); ctx.fill();
      const hy = Y - h - 1.5;
      ctx.fillStyle = C('#e9e7e0'); ctx.beginPath(); ctx.moveTo(X - 2.6, hy - 2.4); ctx.lineTo(X + 6, hy - 1.2); ctx.lineTo(X + 6, hy + 2); ctx.lineTo(X - 2.6, hy + 2.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#c9c7c0'); ctx.fillRect(X - 2.6, hy + 0.6, 8.6, 1.8);
      const a0 = T * 2.2 + BID;
      for (let i = 0; i < 3; i++) {
        const a = a0 + (i * Math.PI * 2) / 3, ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
        const tx = X - 3 + ca * r * 0.75, ty = hy + sa * r;
        ctx.fillStyle = C(i === 0 ? '#fbfaf6' : '#f1efe8', -0.02 * i);
        ctx.beginPath(); ctx.moveTo(X - 3 + nx * 1.6, hy + ny * 1.6); ctx.lineTo(X - 3 + ca * r * 0.25 + nx * 2.2, hy + sa * r * 0.33 + ny * 2.2); ctx.lineTo(tx + nx * 0.5, ty + ny * 0.5); ctx.lineTo(tx - nx * 0.4, ty - ny * 0.4); ctx.lineTo(X - 3 - nx * 1.2, hy - ny * 1.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C('#aeb3b6'); ctx.lineWidth = 0.5; ctx.stroke();
        ctx.strokeStyle = '#d9584a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X - 3 + ca * r * 0.66, hy + sa * r * 0.88); ctx.lineTo(tx, ty); ctx.stroke();
      }
      ctx.fillStyle = C('#dcd8d0'); ctx.beginPath(); ctx.arc(X - 3, hy, 2.2, 0, 7); ctx.fill();
      if (env.night > 0.4 && Math.sin(T * 2.5 + BID) > 0) { ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(X + 2, hy - 2.6, 1.2, 0, 7); ctx.fill(); lights.push([x + CUR_UVx() + 2, y + CUR_UVy() - h - 4, 8, '255,90,80', 0.6]); }
    },
    // horizontal rock strata on a cut face
    xstrata(p) {
      const z1 = p.z1 * ZS; ctx.strokeStyle = C(p.c || '#8f897c'); ctx.lineWidth = 0.7; ctx.beginPath();
      for (let k = 1; k < 4; k++) { const z = (z1 * k) / 4 + Math.sin(k * 3) * 0.8; const a = P(p.u0, p.v + 0.003, z), b2 = P(p.u1, p.v + 0.003, z + Math.sin(k) * 1.2); ctx.moveTo(OX + a[0], OY + a[1]); ctx.quadraticCurveTo(OX + (a[0] + b2[0]) / 2, OY + (a[1] + b2[1]) / 2 + 1.2, OX + b2[0], OY + b2[1]); }
      ctx.stroke();
      ctx.fillStyle = C(p.c || '#8f897c', 0.25);
      for (let k = 0; k < 7; k++) { const t = hash(BID + k, 17), [sx, sy] = P(p.u0 + (p.u1 - p.u0) * t, p.v + 0.003, z1 * hash(BID + k, 19)); ctx.fillRect(OX + sx - 1, OY + sy - 0.6, 2, 1.2); }
    },
    // excavator: tracks, cab and a jointed arm with a bucket
    xdigger(p) {
      drawBox({ u: p.u, v: p.v, w: 0.3, d: 0.18, h: 2.4, c: '#4b4f55', roof: { t: 'flat', c: '#5b6066' } });
      drawBox({ u: p.u + 0.04, v: p.v + 0.02, w: 0.2, d: 0.14, h: 5, z: 2.4, c: '#e8b93f', roof: { t: 'flat', c: '#f0c64e' } });
      drawBox({ u: p.u + 0.14, v: p.v + 0.03, w: 0.09, d: 0.11, h: 4, z: 7.4, c: '#cfe4ec', roof: { t: 'flat', c: '#e8b93f' } });
      const sw = Math.sin(T * 0.8 + BID) * 0.5;
      const [ax, ay] = P(p.u + 0.04, p.v + 0.09, 8), [bx, by] = P(p.u - 0.22, p.v + 0.09, 18 + sw * 4), [kx, ky] = P(p.u - 0.4, p.v + 0.09, 6 + sw * 6);
      ctx.strokeStyle = C('#d9a92f'); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(OX + ax, OY + ay); ctx.lineTo(OX + bx, OY + by); ctx.lineTo(OX + kx, OY + ky); ctx.stroke();
      ctx.fillStyle = C('#5b6066'); ctx.beginPath(); ctx.moveTo(OX + kx - 3, OY + ky - 1); ctx.lineTo(OX + kx + 2, OY + ky - 2); ctx.lineTo(OX + kx + 1, OY + ky + 3); ctx.lineTo(OX + kx - 3, OY + ky + 2); ctx.closePath(); ctx.fill();
    },
    // runway: threshold bars, numbers band, centre dashes and edge lights
    xrunway(p) {
      const { u0, u1, v0, v1 } = p, vm = (v0 + v1) / 2, Q = (a, b2, c, d) => poly([[a, c, 0.4], [b2, c, 0.4], [b2, d, 0.4], [a, d, 0.4]], C('#f3f1ea'));
      for (const e of [u0 + 0.04, u1 - 0.2]) for (let i = 0; i < 6; i++) { const vv = v0 + 0.05 + i * ((v1 - v0 - 0.1) / 6); Q(e, e + 0.16, vv, vv + 0.035); }
      for (let u = u0 + 0.32; u < u1 - 0.36; u += 0.18) Q(u, u + 0.09, vm - 0.012, vm + 0.012);
      for (let u = u0; u <= u1 + 0.001; u += (u1 - u0) / 10) for (const vv of [v0 + 0.01, v1 - 0.01]) {
        const [x, y] = P(u, vv, 0.6), on = env.night > 0.3;
        ctx.fillStyle = on ? (vv < vm ? '#ffe7a8' : '#ffe7a8') : C('#f0e2b6'); ctx.fillRect(OX + x - 0.9, OY + y - 0.9, 1.8, 1.8);
        if (on) lights.push([x + CUR_UVx(), y + CUR_UVy(), 6, '255,226,160', 0.5 * env.night]);
      }
    },
    // parked airliner (fuselage, wings, tail)
    xplane(p) {
      const s = p.s || 1, u = p.u, v = p.v;
      drawBox({ u: u + 0.18 * s, v: v - 0.5 * s, w: 0.08 * s, d: 0.95 * s, h: 0.8, z: 3, c: '#dfe4e7', roof: { t: 'flat', c: '#e9eef0' } });
      drawBox({ u, v: v - 0.04 * s, w: 0.45 * s, d: 0.14 * s, h: 5, z: 1.5, c: '#f6f6f2', roof: { t: 'flat', c: '#ffffff' }, stripe: p.c || '#5f97c9' });
      drawBox({ u: u + 0.02, v: v - 0.04 * s, w: 0.06 * s, d: 0.02, h: 7, z: 6.5, c: p.c || '#5f97c9', roof: { t: 'flat', c: p.c || '#5f97c9' } });
      drawBox({ u: u + 0.03, v: v - 0.18 * s, w: 0.05 * s, d: 0.42 * s, h: 0.6, z: 6, c: '#dfe4e7', roof: { t: 'flat', c: '#e9eef0' } });
    },
    // battlements: merlons along the top of a wall (or around a round tower)
    xcren(p) {
      const z = p.z, c = p.c || '#d2c4a8', s = 0.055;
      if (p.r) {
        const items = [];
        for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; items.push([p.u + Math.cos(a) * (p.r - s / 2), p.v + Math.sin(a) * (p.r - s / 2)]); }
        items.sort((a, b2) => a[0] + a[1] - b2[0] - b2[1]);
        for (const [u, v] of items) drawBox({ u: u - s / 2, v: v - s / 2, w: s, d: s, h: 3.2, z, c, nosnow: 1, roof: { t: 'flat', c } });
        return;
      }
      const alongU = p.u1 - p.u0 >= p.v1 - p.v0, L = alongU ? p.u1 - p.u0 : p.v1 - p.v0, n = Math.max(2, Math.round(L / 0.13));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        for (const edge of [0, 1]) {
          const u = alongU ? p.u0 + L * t - s / 2 : (edge ? p.u1 - s : p.u0), v = alongU ? (edge ? p.v1 - s : p.v0) : p.v0 + L * t - s / 2;
          drawBox({ u, v, w: s, d: s, h: 3.2, z, c, nosnow: 1, roof: { t: 'flat', c } });
        }
      }
    },
    // a dark arched opening on the +v face (doors, gates, belfries); face 'u' puts it on the +u face
    xarch(p) {
      const w = p.w, z0 = (p.z || 0) * ZS, h = p.h * ZS, face = p.face || 'v', N = 10, pts = [];
      const at = (t, z) => (face === 'v' ? [p.u - w / 2 + w * t, p.v + 0.003, z] : [p.u + 0.003, p.v - w / 2 + w * t, z]);
      pts.push(at(0, z0));
      const spring = z0 + h * 0.62;
      pts.push(at(0, spring));
      for (let i = 1; i < N; i++) { const a = Math.PI - (i / N) * Math.PI; pts.push(at(0.5 + Math.cos(a) * 0.5, spring + Math.sin(a) * (h - (spring - z0)))); }
      pts.push(at(1, spring)); pts.push(at(1, z0));
      poly(pts.map((q) => [q[0], q[1], q[2]]), p.c || '#3b3632');
      if (p.bars) { ctx.strokeStyle = C('#6d6458'); ctx.lineWidth = 0.7; ctx.beginPath(); for (let k = 1; k < 5; k++) { const a = P(...at(k / 5, z0)), b2 = P(...at(k / 5, spring + (h - spring + z0) * Math.sin((k / 5) * Math.PI))); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); } ctx.stroke(); }
      if (p.glow && env.night > 0.3) { const [x, y] = P(...at(0.5, z0 + h * 0.4)); lights.push([x + CUR_UVx(), y + CUR_UVy(), 14, '255,200,120', 0.45 * env.night]); }
    },
    // a hanging banner on the +v face
    xbanner(p) {
      const [x, y] = P(p.u, p.v + 0.004, p.z * ZS), X = OX + x, Y = OY + y, w = 3.2, h = 9 * ZS, sw = Math.sin(T * 2 + BID) * 0.6;
      ctx.fillStyle = C(p.c); ctx.beginPath(); ctx.moveTo(X - w, Y + w * 0.5); ctx.lineTo(X + w, Y - w * 0.5 + 1); ctx.lineTo(X + w + sw, Y + h - w * 0.5 + 1); ctx.lineTo(X + sw * 0.5, Y + h - 2); ctx.lineTo(X - w + sw, Y + h + w * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#e8c873'); ctx.beginPath(); ctx.arc(X + sw * 0.4, Y + h * 0.42, 1.3, 0, 7); ctx.fill();
    },
    // ship-to-shore crane: A-frame legs, a long boom over the quay, a trolley and spreader moving along it
    xcrane(p) {
      const h = p.h, c = p.c || '#d9584a';
      for (const [du, dv] of [[0, 0], [0.3, 0], [0, 0.24], [0.3, 0.24]]) drawBox({ u: p.u + du, v: p.v + dv, w: 0.035, d: 0.035, h, c, nosnow: 1, nocap: 1 });
      drawBox({ u: p.u - 0.01, v: p.v - 0.01, w: 0.34, d: 0.05, h: 2, z: h * 0.45, c, nosnow: 1 });
      drawBox({ u: p.u - 0.01, v: p.v + 0.23, w: 0.34, d: 0.05, h: 2, z: h * 0.45, c, nosnow: 1 });
      drawBox({ u: p.u + 0.1, v: p.v - 0.35, w: 0.12, d: 1.15, h: 2.6, z: h, c, nosnow: 1, roof: { t: 'flat', c } });
      drawBox({ u: p.u + 0.06, v: p.v + 0.02, w: 0.2, d: 0.2, h: 5, z: h + 2.6, c: '#f3f1ea', nosnow: 1, roof: { t: 'flat', c: '#dcd8d0' }, win: { r: 1, n: 1, m: 1 } });
      const k = (Math.sin(T * 0.35 + BID) + 1) / 2, vt = p.v - 0.3 + k * 0.95;
      drawBox({ u: p.u + 0.09, v: vt, w: 0.14, d: 0.1, h: 2, z: h - 2, c: '#55606b', nosnow: 1, roof: { t: 'flat', c: '#5b6066' } });
      const drop = 10 + Math.abs(Math.sin(T * 0.7 + BID)) * 10, [x, y] = P(p.u + 0.16, vt + 0.05, (h - 2) * ZS);
      ctx.strokeStyle = C('#4b4f55'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(OX + x - 1.5, OY + y); ctx.lineTo(OX + x - 1.5, OY + y + drop); ctx.moveTo(OX + x + 1.5, OY + y); ctx.lineTo(OX + x + 1.5, OY + y + drop); ctx.stroke();
      ctx.fillStyle = C('#e8c873'); ctx.fillRect(OX + x - 4, OY + y + drop, 8, 2);
    },
    // ship hull in a dry dock: pointed bow, red keel band, deck and a small bridge
    xhull(p) {
      const { u0, u1, v0, v1 } = p, vm = (v0 + v1) / 2, ub = u1 - (v1 - v0) * 0.9, z = p.h * ZS, zr = z * 0.38;
      poly([[u0, v1, 0], [ub, v1, 0], [ub, v1, z], [u0, v1, z]], C('#3f5a78'));
      poly([[ub, v1, 0], [u1, vm, 0], [u1, vm, z], [ub, v1, z]], C('#3f5a78', -0.16));
      poly([[u0, v1, 0], [ub, v1, 0], [ub, v1, zr], [u0, v1, zr]], C('#c0533f'));
      poly([[ub, v1, 0], [u1, vm, 0], [u1, vm, zr], [ub, v1, zr]], C('#c0533f', -0.16));
      poly([[u0, v0, z], [ub, v0, z], [u1, vm, z], [ub, v1, z], [u0, v1, z]], C('#d8d0bf'));
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.6; ctx.beginPath(); const a = P(u0, v1, zr + 1.2), b2 = P(ub, v1, zr + 1.2), c2 = P(u1, vm, zr + 1.2); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); ctx.lineTo(OX + c2[0], OY + c2[1]); ctx.stroke();
      drawBox({ u: u0 + 0.06, v: v0 + 0.06, w: 0.26, d: v1 - v0 - 0.12, h: 7, z: p.h, c: '#f3f1ea', roof: { t: 'flat', c: '#c96a5b' }, win: { r: 1, n: 2, m: 1 } });
      drawBox({ u: u0 + 0.12, v: vm - 0.03, w: 0.06, d: 0.06, h: 6, z: p.h + 7, c: '#c96a5b', nocap: 1, roof: { t: 'flat', c: '#3b3632' } });
      // scaffold poles along the visible side
      ctx.strokeStyle = C('#c9a467'); ctx.lineWidth = 0.7; ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const u = u0 + ((ub - u0) * i) / 6, q0 = P(u, v1 + 0.08, 0), q1 = P(u, v1 + 0.08, z + 4); ctx.moveTo(OX + q0[0], OY + q0[1]); ctx.lineTo(OX + q1[0], OY + q1[1]); }
      for (const zz of [z * 0.5, z + 2]) { const q0 = P(u0, v1 + 0.08, zz), q1 = P(ub, v1 + 0.08, zz); ctx.moveTo(OX + q0[0], OY + q0[1]); ctx.lineTo(OX + q1[0], OY + q1[1]); }
      ctx.stroke();
    },
    // observatory drum and dome with an open slit and a telescope peeking out
    xobs(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), cx = OX + x, cy = OY + y, rx = p.r * RX, ry = p.r * RY, h = p.h * ZS, dh = rx * 0.95;
      ctx.fillStyle = C('#e9e6dd', -0.06); ctx.beginPath(); ctx.moveTo(cx - rx, cy); ctx.lineTo(cx - rx, cy - h); ctx.ellipse(cx, cy - h, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + rx, cy); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false); ctx.closePath(); ctx.fill();
      const top = cy - h, g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, C('#f6f6f2')); g.addColorStop(0.55, C('#e3e7ea')); g.addColorStop(1, C('#b9c1c7'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - rx, top); ctx.bezierCurveTo(cx - rx, top - dh * 0.6, cx - rx * 0.55, top - dh, cx, top - dh); ctx.bezierCurveTo(cx + rx * 0.55, top - dh, cx + rx, top - dh * 0.6, cx + rx, top); ctx.ellipse(cx, top, rx, ry, 0, 0, Math.PI, false); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = C('#aab3b9'); ctx.lineWidth = 0.6; ctx.beginPath(); for (const t of [-0.5, 0.5]) { ctx.moveTo(cx + rx * t, top + ry * Math.sqrt(1 - t * t)); ctx.quadraticCurveTo(cx + rx * t, top - dh * 0.8, cx, top - dh); } ctx.stroke();
      const sl = 0.16;
      ctx.fillStyle = '#2d3238'; ctx.beginPath(); ctx.moveTo(cx - rx * sl, top + ry * 0.98); ctx.quadraticCurveTo(cx - rx * sl * 1.1, top - dh * 0.7, cx - rx * 0.05, top - dh); ctx.lineTo(cx + rx * 0.05, top - dh); ctx.quadraticCurveTo(cx + rx * sl * 1.1, top - dh * 0.7, cx + rx * sl, top + ry * 0.98); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = C('#4f6782'); ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, top - dh * 0.35); ctx.lineTo(cx + 3, top - dh - 4); ctx.stroke();
      ctx.strokeStyle = C('#a9c3d1'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx + 2.6, top - dh - 3); ctx.lineTo(cx + 3.4, top - dh - 5); ctx.stroke();
      if (env.night > 0.4) lights.push([x + CUR_UVx(), y + CUR_UVy() - h - dh * 0.5, 12, '180,200,255', 0.3 * env.night]);
    },
    // bus stop sign: pole, round sign with a bus pictogram and a timetable box
    xsign(p) {
      const [x, y] = P(p.u, p.v, 0), X = OX + x, Y = OY + y, h = p.h * ZS;
      ctx.strokeStyle = C('#6c7177'); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y - h); ctx.stroke();
      ctx.fillStyle = C(p.c || '#e8b84a'); ctx.beginPath(); ctx.arc(X, Y - h - 3.2, 3.6, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#ffffff'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(X, Y - h - 3.2, 3.6, 0, 7); ctx.stroke();
      ctx.fillStyle = C('#3c4a5c'); ctx.fillRect(X - 2, Y - h - 4.8, 4, 2.6); ctx.fillStyle = C('#cfe4ec'); ctx.fillRect(X - 1.6, Y - h - 4.5, 3.2, 1);
      ctx.fillStyle = C('#f3f1ea'); ctx.fillRect(X - 1.6, Y - h * 0.55, 3.2, 4.2); ctx.fillStyle = C('#9aa0a3'); for (let i = 0; i < 3; i++) ctx.fillRect(X - 1.1, Y - h * 0.55 + 1 + i * 1.1, 2.2, 0.5);
    },
    // clarifier tank: concrete ring, water, a slowly turning bridge and ripples
    xclar(p) {
      drawCyl({ u: p.u, v: p.v, r: p.r, h: p.h, c: '#cbc6ba', topc: p.c || '#7fb4c4' });
      const [x, y] = P(p.u, p.v, p.h * ZS), cx = OX + x, cy = OY + y, rx = p.r * RX * 0.93, ry = p.r * RY * 0.93;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.6; ctx.beginPath(); for (const k of [0.4, 0.7]) ctx.ellipse(cx, cy, rx * k, ry * k, 0, 0, 7); ctx.stroke();
      const a = T * 0.3 + BID, ex = cx + Math.cos(a) * rx, ey = cy + Math.sin(a) * ry;
      ctx.strokeStyle = C('#8f969b'); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(cx, cy - 1); ctx.lineTo(ex, ey - 1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.98, ry * 0.98, 0, a - 0.9, a - 0.05); ctx.stroke();
      ctx.fillStyle = C('#dcd8d0'); ctx.beginPath(); ctx.ellipse(cx, cy - 1, 3, 1.8, 0, 0, 7); ctx.fill();
    },
    // fire station doors with window panes on the +v face
    xdoors(p) {
      const n = p.n, w = (p.u1 - p.u0) / n, h = p.h * ZS;
      for (let i = 0; i < n; i++) {
        const a = p.u0 + w * i + w * 0.1, b2 = p.u0 + w * (i + 1) - w * 0.1, v = p.v + 0.003;
        poly([[a - 0.015, v, 0], [b2 + 0.015, v, 0], [b2 + 0.015, v, h + 1.2], [a - 0.015, v, h + 1.2]], C('#f3efe4'));
        poly([[a, v, 0], [b2, v, 0], [b2, v, h], [a, v, h]], C(p.c || '#b8473b'));
        ctx.strokeStyle = C(p.c || '#b8473b', -0.2); ctx.lineWidth = 0.5; ctx.beginPath(); for (let k = 1; k < 5; k++) { const q0 = P(a, v, (h * k) / 5), q1 = P(b2, v, (h * k) / 5); ctx.moveTo(OX + q0[0], OY + q0[1]); ctx.lineTo(OX + q1[0], OY + q1[1]); } ctx.stroke();
        poly([[a + 0.02, v, h * 0.62], [b2 - 0.02, v, h * 0.62], [b2 - 0.02, v, h * 0.82], [a + 0.02, v, h * 0.82]], C('#cfe4ec'));
      }
    },
    // red fire engine with a ladder and blue lights
    xtruck(p) {
      drawBox({ u: p.u, v: p.v, w: 0.34, d: 0.13, h: 4.6, z: 0.8, c: '#d9483b', roof: { t: 'flat', c: '#e05a4c' }, stripe: '#f3f1ea' });
      drawBox({ u: p.u + 0.26, v: p.v + 0.005, w: 0.08, d: 0.12, h: 2.4, z: 5.4, c: '#cfe4ec', roof: { t: 'flat', c: '#d9483b' } });
      drawBox({ u: p.u + 0.03, v: p.v + 0.04, w: 0.22, d: 0.05, h: 0.8, z: 5.4, c: '#c9ccc8', roof: { t: 'flat', c: '#dfe1de' } });
      const [x, y] = P(p.u + 0.3, p.v + 0.06, 8.2 * ZS), ph = Math.floor(T * 4) % 2;
      ctx.fillStyle = ph ? '#5a8de6' : C('#3f5f9a'); ctx.fillRect(OX + x - 1.5, OY + y - 1.2, 3, 1.4);
      for (const [du, dv] of [[0.06, 0.13], [0.27, 0.13]]) { const [wx, wy] = P(p.u + du, p.v + dv, 1); ctx.fillStyle = '#2f3336'; ctx.beginPath(); ctx.ellipse(OX + wx, OY + wy, 1.8, 1.8, 0, 0, 7); ctx.fill(); }
    },
    // spillway: white water falling from the dam crest into the channel
    xspill(p) {
      const { u0, u1, v0, v1 } = p, z0 = p.z0 * ZS;
      poly([[u0, v0, z0], [u1, v0, z0], [u1, v0 + (v1 - v0) * 0.35, 0.5], [u0, v0 + (v1 - v0) * 0.35, 0.5]], C('#d7eef3'));
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.8; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / 6, k = (T * 1.4 + i * 0.37) % 1, a = P(u, v0 + (v1 - v0) * 0.35 * k, z0 * (1 - k) + 0.5 * k), b2 = P(u, v0 + (v1 - v0) * 0.35 * Math.min(1, k + 0.25), z0 * (1 - Math.min(1, k + 0.25)) + 0.5); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
      ctx.stroke();
      const [fx, fy] = P((u0 + u1) / 2, v0 + (v1 - v0) * 0.4, 0.6);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 6; i++) { const a = T * 2 + i; ctx.beginPath(); ctx.arc(OX + fx + Math.cos(a * 1.7) * 5, OY + fy + Math.sin(a) * 1.5, 1.4 + (i % 2), 0, 7); ctx.fill(); }
    },
    // a clock dial drawn flat on a wall: face 'v' (+v) or 'u' (+u)
    xclock(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), X = OX + x, Y = OY + y, r = p.r || 0.11;
      const ax = p.face === 'u' ? [-HW * r, HH * r] : [HW * r, HH * r], ay = [0, -r * 36];
      const at = (cx, cy) => [X + ax[0] * cx + ay[0] * cy, Y + ax[1] * cx + ay[1] * cy];
      ctx.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, [px, py] = at(Math.cos(a), Math.sin(a)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath();
      ctx.fillStyle = env.night > 0.4 ? '#fff4d6' : C('#f6f2ea'); ctx.fill(); ctx.strokeStyle = C('#b58a3c'); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = C('#5b4a36'); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, [tx, ty] = at(Math.cos(a) * 0.78, Math.sin(a) * 0.78); ctx.fillRect(tx - (i % 3 ? 0.3 : 0.55), ty - (i % 3 ? 0.3 : 0.55), i % 3 ? 0.6 : 1.1, i % 3 ? 0.6 : 1.1); }
      const hr = LH.state ? (LH.state.time / 60) % 12 : 3, mn = LH.state ? LH.state.time % 60 : 10, ah = (hr / 12) * Math.PI * 2, am = (mn / 60) * Math.PI * 2;
      ctx.strokeStyle = C('#3c3f44'); ctx.lineWidth = 0.9; ctx.beginPath();
      const c0 = at(0, 0), h1 = at(Math.sin(ah) * 0.5, Math.cos(ah) * 0.5), m1 = at(Math.sin(am) * 0.8, Math.cos(am) * 0.8);
      ctx.moveTo(c0[0], c0[1]); ctx.lineTo(h1[0], h1[1]); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();
      if (env.night > 0.4) lights.push([x + CUR_UVx(), y + CUR_UVy(), 10, '255,240,200', 0.35]);
    },
    // a bell hanging in the belfry
    xbell(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), X = OX + x, Y = OY + y, sw = Math.sin(T * 1.5) * 0.8;
      ctx.fillStyle = C('#d9a94a'); ctx.beginPath(); ctx.moveTo(X - 1.6 + sw, Y - 4); ctx.quadraticCurveTo(X + sw, Y - 6.5, X + 1.6 + sw, Y - 4); ctx.lineTo(X + 3 + sw, Y); ctx.lineTo(X - 3 + sw, Y); ctx.closePath(); ctx.fill();
    },
    // ferris wheel: two rims, A-frame legs on both sides, spokes and cabins that hang upright
    xwheel(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), cx = OX + x, cy = OY + y, r = p.r * ZS, ox = -3.2, oy = 1.6, a0 = T * 0.22 + BID;
      const [gx, gy] = P(p.u - 0.42, p.v + 0.42, 0), [hx, hy] = P(p.u + 0.42, p.v - 0.42, 0);
      const legs = (dx, dy, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(OX + gx + dx, OY + gy + dy); ctx.lineTo(cx + dx, cy + dy); ctx.lineTo(OX + hx + dx, OY + hy + dy); ctx.stroke(); };
      const rim = (dx, dy, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 0.8, r, 0, 0, 7); ctx.stroke(); };
      legs(-ox, -oy, C('#aaa59b'), 2.6); rim(-ox, -oy, C('#d9d3c6'), 1.4);
      ctx.strokeStyle = C('#e3ddd0'); ctx.lineWidth = 0.6; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const a = a0 + (i / 16) * Math.PI * 2, ex = Math.cos(a) * r * 0.8, ey = Math.sin(a) * r; ctx.moveTo(cx, cy); ctx.lineTo(cx + ex, cy + ey); ctx.moveTo(cx - ox, cy - oy); ctx.lineTo(cx - ox + ex, cy - oy + ey); }
      ctx.stroke();
      const cc = ['#e58f7a', '#7ea6c9', '#e8c873', '#86b07a', '#b49ad0', '#e9b7c4'];
      for (let i = 0; i < 12; i++) {
        const a = a0 + (i / 12) * Math.PI * 2, px2 = cx - ox / 2 + Math.cos(a) * r * 0.8, py2 = cy - oy / 2 + Math.sin(a) * r;
        ctx.strokeStyle = C('#8f8a80'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(px2, py2); ctx.lineTo(px2, py2 + 1.6); ctx.stroke();
        ctx.fillStyle = C(cc[i % 6]); ctx.beginPath(); ctx.moveTo(px2 - 2.8, py2 + 2.6); ctx.lineTo(px2 + 2.8, py2 + 2.6); ctx.lineTo(px2 + 2.4, py2 + 6.6); ctx.lineTo(px2 - 2.4, py2 + 6.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C(cc[i % 6], -0.25); ctx.fillRect(px2 - 3, py2 + 1.6, 6, 1.2);
        ctx.fillStyle = env.night > 0.4 ? '#fff0b8' : C('#e6f1f5'); ctx.fillRect(px2 - 1.8, py2 + 3.4, 3.6, 1.6);
      }
      rim(0, 0, C('#f1ece2'), 1.8);
      if (env.night > 0.4) { ctx.fillStyle = '#fff0b8'; for (let i = 0; i < 24; i++) { const a = a0 + (i / 24) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r, 0.9, 0, 7); ctx.fill(); } lights.push([x + CUR_UVx(), y + CUR_UVy(), r * 1.5, '255,200,150', 0.35 * env.night]); }
      legs(0, 0, C('#c4beb2'), 2.6);
      ctx.fillStyle = C('#9aa0a3'); ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, 7); ctx.fill();
    },
  };
  // ---- extra parts used by the round-4 building art (zart4.js) ----
  const ZV = 30; // px of height per tile of arc radius (keeps round shapes round in the iso view)
  const sp = (u, v, z) => { const [x, y] = P(u, v, z); return [OX + x, OY + y]; };
  Object.assign(XP, {
    // ---- round-7: wheel prizes and waste sites (civic.js, infra.js) ----
    // blue evil-eye beads hanging on short strings around a point
    xnazar(p) {
      const n = p.n || 6, r = (p.r || 0.18), s = ZS;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.4, sway = Math.sin(T * 1.6 + i + BID) * 0.8 * s;
        const [X, Y] = sp(p.u + Math.cos(a) * r * (i % 2 ? 0.6 : 1), p.v + Math.sin(a) * r * (i % 2 ? 0.6 : 1), ((p.z || 18) - (i % 3) * 4) * ZS);
        ctx.strokeStyle = 'rgba(80,60,40,0.5)'; ctx.lineWidth = 0.4 * s; ctx.beginPath(); ctx.moveTo(X, Y - 2.5 * s); ctx.lineTo(X + sway, Y); ctx.stroke();
        const bx = X + sway, by = Y + 1.1 * s;
        ctx.fillStyle = C('#1f5aa8'); ctx.beginPath(); ctx.arc(bx, by, 1.35 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 0.9 * s, 0, 7); ctx.fill();
        ctx.fillStyle = C('#5fa6e0'); ctx.beginPath(); ctx.arc(bx, by, 0.55 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#1b1e22'; ctx.beginPath(); ctx.arc(bx, by, 0.26 * s, 0, 7); ctx.fill();
      }
    },
    // a garden pinwheel on a pole: four coloured blades turning in the wind
    xpinwheel(p) {
      const h = (p.h || 18) * ZS, [X, Y] = sp(p.u, p.v, 0), s = (p.s || 1) * ZS;
      ctx.strokeStyle = C('#8a6a4c'); ctx.lineWidth = 1.2 * s; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y - h); ctx.stroke();
      const cols = p.cols || ['#e2685a', '#e8b84a', '#5f97c9', '#7db37a'], R0 = 6.5 * s, a0 = T * (p.sp || 2.4) + BID;
      for (let i = 0; i < 4; i++) {
        const a = a0 + (i * Math.PI) / 2;
        ctx.fillStyle = C(cols[i % cols.length]); ctx.beginPath(); ctx.moveTo(X, Y - h);
        ctx.lineTo(X + Math.cos(a) * R0, Y - h + Math.sin(a) * R0);
        ctx.lineTo(X + Math.cos(a + 0.9) * R0 * 0.55, Y - h + Math.sin(a + 0.9) * R0 * 0.55); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = C('#f3f1ea'); ctx.beginPath(); ctx.arc(X, Y - h, 1.2 * s, 0, 7); ctx.fill();
    },
    // the Fortune Wheel Monument (civic.js, golden-wheel jackpot): an upright gilded wheel of fortune on two
    // A-frames, turning slowly, jewel bulbs round the rim that chase at night, a pointer on top and a few sparkles
    xfortune(p) {
      const s = ZS, R0 = (p.R || 24) * s, z = (p.z || 34) * s, [hx, hy] = sp(p.u, p.v, z);
      const legs = (dd) => {
        const L = sp(p.u - 0.34 + dd, p.v + 0.34 + dd, 0), Rr = sp(p.u + 0.34 + dd, p.v - 0.34 + dd, 0), H = sp(p.u + dd, p.v + dd, z);
        for (const F of [L, Rr]) {
          const g = ctx.createLinearGradient(F[0] - 2, 0, F[0] + 2, 0); g.addColorStop(0, C('#f3d77e')); g.addColorStop(1, C('#a8781f'));
          ctx.strokeStyle = g; ctx.lineWidth = 2.6 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(F[0], F[1]); ctx.lineTo(H[0], H[1]); ctx.stroke();
          ctx.fillStyle = C('#8a6420'); ctx.beginPath(); ctx.ellipse(F[0], F[1], 3 * s, 1.5 * s, 0, 0, 7); ctx.fill();
        }
        // a cross brace half way up
        const m1 = [(L[0] + H[0]) / 2, (L[1] + H[1]) / 2], m2 = [(Rr[0] + H[0]) / 2, (Rr[1] + H[1]) / 2];
        ctx.strokeStyle = C('#c99a2e'); ctx.lineWidth = 1.3 * s; ctx.beginPath(); ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]); ctx.stroke();
      };
      legs(-0.1); // back frame
      const a0 = T * (p.sp || 0.35) + BID, n = 8, cols = ['#f3d27a', '#86b0de', '#e8b84a', '#7b62b3', '#f3d27a', '#7db37a', '#e8b84a', '#e2685a'];
      const night = env.night > 0.3;
      // soft halo behind the wheel at night
      if (night) { const gl = ctx.createRadialGradient(hx, hy, R0 * 0.3, hx, hy, R0 * 1.7); gl.addColorStop(0, 'rgba(255,214,120,0.35)'); gl.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(hx, hy, R0 * 1.7, 0, 7); ctx.fill(); }
      // rim: thick gilded ring
      const rg = ctx.createLinearGradient(hx - R0, hy - R0, hx + R0, hy + R0); rg.addColorStop(0, C('#fbe7a2')); rg.addColorStop(0.5, C('#e0b44a')); rg.addColorStop(1, C('#9c6e1c'));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(hx, hy, R0, 0, 7); ctx.fill();
      // the coloured slices
      const ri = R0 * 0.84;
      for (let i = 0; i < n; i++) {
        const b0 = a0 + (i / n) * Math.PI * 2, b1 = a0 + ((i + 1) / n) * Math.PI * 2;
        ctx.fillStyle = C(cols[i]); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.arc(hx, hy, ri, b0, b1); ctx.closePath(); ctx.fill();
      }
      // gold spokes between the slices
      ctx.strokeStyle = C('#f6e2a0'); ctx.lineWidth = 1.2 * s;
      for (let i = 0; i < n; i++) { const b = a0 + (i / n) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(b) * ri, hy + Math.sin(b) * ri); ctx.stroke(); }
      // little stars on the purple slice and coins on the gold ones
      for (let i = 0; i < n; i++) {
        const b = a0 + ((i + 0.5) / n) * Math.PI * 2, x = hx + Math.cos(b) * ri * 0.62, y = hy + Math.sin(b) * ri * 0.62;
        if (i === 3) { ctx.fillStyle = '#fff4c4'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 1.1 * s : 2.6 * s, aa = -Math.PI / 2 + (k * Math.PI) / 5; ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); }
        else if (i % 2 === 0) { ctx.fillStyle = C('#c99a2e'); ctx.beginPath(); ctx.arc(x, y, 1.6 * s, 0, 7); ctx.fill(); }
      }
      // jewel bulbs round the rim: they chase round at night
      const nb = 16;
      for (let i = 0; i < nb; i++) {
        const b = a0 + (i / nb) * Math.PI * 2, x = hx + Math.cos(b) * R0 * 0.92, y = hy + Math.sin(b) * R0 * 0.92;
        const lit = night ? ((i + Math.floor(T * 6)) % 4 === 0 ? 1 : 0.45) : 0;
        if (lit) { ctx.shadowColor = 'rgba(255,220,130,0.95)'; ctx.shadowBlur = 6 * s * lit; }
        ctx.fillStyle = lit ? `rgba(255,${Math.round(225 + 30 * lit)},${Math.round(150 + 80 * lit)},1)` : (i % 2 ? '#fff6dc' : '#e2685a');
        ctx.beginPath(); ctx.arc(x, y, (i % 2 ? 1.1 : 1.4) * s, 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
      }
      // the hub: gold boss with a ruby
      const hg = ctx.createRadialGradient(hx - 1.5 * s, hy - 1.5 * s, 0.5, hx, hy, R0 * 0.2); hg.addColorStop(0, '#fff4c8'); hg.addColorStop(1, C('#b8862a'));
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, R0 * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = C('#c0392b'); ctx.beginPath(); ctx.arc(hx, hy, R0 * 0.08, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(hx - R0 * 0.03, hy - R0 * 0.03, R0 * 0.03, 0, 7); ctx.fill();
      // the pointer on top: a red flag-tip on a gold bracket
      const ty = hy - R0 - 1 * s;
      ctx.fillStyle = C('#c99a2e'); ctx.fillRect(hx - 1 * s, ty - 7 * s, 2 * s, 5 * s);
      ctx.fillStyle = C('#d24b3c'); ctx.beginPath(); ctx.moveTo(hx - 4 * s, ty - 7 * s); ctx.lineTo(hx + 4 * s, ty - 7 * s); ctx.lineTo(hx, ty + 2 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#f3d27a'); ctx.beginPath(); ctx.arc(hx, ty - 8 * s, 1.6 * s, 0, 7); ctx.fill();
      legs(0.1); // front frame over the wheel's lower half
      // four-point glints that blink round the rim
      for (let i = 0; i < 4; i++) {
        const ph = (T * 0.7 + i * 0.37 + BID * 0.13) % 1, lvl = Math.sin(ph * Math.PI), seed = Math.floor(T * 0.7 + i * 0.37 + BID * 0.13) * 7 + i;
        if (lvl < 0.05) continue;
        const b = (Math.sin(seed * 12.9898) * 43758.5453 % 1) * Math.PI * 2, d = R0 * (1.02 + 0.12 * ((seed * 0.618) % 1));
        const gx = hx + Math.cos(b) * d, gy = hy + Math.sin(b) * d, gr = (2.2 + 1.6 * lvl) * s;
        ctx.fillStyle = `rgba(255,248,214,${(0.9 * lvl).toFixed(2)})`; ctx.beginPath();
        ctx.moveTo(gx, gy - gr); ctx.quadraticCurveTo(gx, gy, gx + gr, gy); ctx.quadraticCurveTo(gx, gy, gx, gy + gr); ctx.quadraticCurveTo(gx, gy, gx - gr, gy); ctx.quadraticCurveTo(gx, gy, gx, gy - gr); ctx.fill();
      }
    },
    // a landfill mound that grows with p.f (0..1): earth with bags and scraps on it, gulls when it is full
    xheap(p) {
      const f = Math.max(0.05, Math.min(1, p.f || 0)), [X, Y] = sp(p.u, p.v, 0), rx = (p.r || 0.6) * RX, ry = (p.r || 0.6) * RY, h = (4 + 18 * f) * ZS;
      ctx.fillStyle = C('#8c7a5e'); ctx.beginPath(); ctx.ellipse(X, Y, rx * (0.55 + 0.45 * f), ry * (0.55 + 0.45 * f), 0, 0, 7); ctx.fill();
      const g = ctx.createLinearGradient(X - rx, Y - h, X + rx, Y);
      g.addColorStop(0, C('#a08c6a')); g.addColorStop(1, C('#7a6a50'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X - rx * (0.5 + 0.45 * f), Y);
      ctx.quadraticCurveTo(X - rx * 0.4, Y - h * 1.1, X, Y - h); ctx.quadraticCurveTo(X + rx * 0.45, Y - h * 0.95, X + rx * (0.5 + 0.45 * f), Y); ctx.closePath(); ctx.fill();
      const cols = ['#3f4448', '#4f9a6a', '#5f97c9', '#e8b84a', '#c96a5b', '#f1efe6', '#3f4448'];
      const n = Math.round(10 + 26 * f);
      for (let i = 0; i < n; i++) {
        const hx = Wd().hash(i, BID, 7), hy = Wd().hash(BID, i, 9), t = hx * 2 - 1, top = 1 - Math.abs(t);
        const x = X + t * rx * (0.42 + 0.4 * f), y = Y - top * h * (0.2 + 0.75 * hy) - 1;
        ctx.fillStyle = C(cols[i % cols.length]); ctx.beginPath(); ctx.ellipse(x, y, 1.6 * ZS, 1.1 * ZS, 0, 0, 7); ctx.fill();
      }
      if (f > 0.85) for (let i = 0; i < 3; i++) { const a = T * 1.3 + i * 2.1, gx = X + Math.cos(a) * rx * 0.6, gy = Y - h - 10 * ZS + Math.sin(a * 1.7) * 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx - 3, gy); ctx.quadraticCurveTo(gx - 1.5, gy - 2, gx, gy); ctx.quadraticCurveTo(gx + 1.5, gy - 2, gx + 3, gy); ctx.stroke(); }
    },
    // ---- round-6 new buildings ----
    // solid dome (hamam, biogas): shaded half-shell on its base ring; holes: little glass lights in rows
    xhemi(p) {
      const [x, y] = P(p.u, p.v, (p.z || 0) * ZS), cx = OX + x, cy = OY + y, rx = p.r * RX, ry = p.r * RY, h = (p.h || p.r * 30) * ZS;
      const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      g.addColorStop(0, C(p.c, 0.1)); g.addColorStop(0.5, C(p.c, -0.02)); g.addColorStop(1, C(p.c, -0.2));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - rx, cy);
      ctx.bezierCurveTo(cx - rx, cy - h * 0.75, cx - rx * 0.55, cy - h, cx, cy - h);
      ctx.bezierCurveTo(cx + rx * 0.55, cy - h, cx + rx, cy - h * 0.75, cx + rx, cy);
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
      if (p.holes) {
        const lit = env.night > 0.3;
        ctx.fillStyle = lit ? 'rgba(255,226,150,0.95)' : 'rgba(255,255,255,0.75)';
        for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
          const a = -0.85 + i * 0.42, k = r ? 0.42 : 0.72;
          ctx.beginPath(); ctx.arc(cx + Math.sin(a) * rx * k, cy - h * (r ? 0.72 : 0.42) + Math.abs(a) * 1.5, 0.9 * ZS, 0, 7); ctx.fill();
        }
        if (lit) lights.push([x + CUR_UVx(), y + CUR_UVy() - h * 0.6, rx * 1.6, '255,214,150', 0.35 * env.night]);
      }
      if (p.knob) { ctx.fillStyle = C(p.knobc || '#c9a24a'); ctx.beginPath(); ctx.arc(cx, cy - h - 1.4 * ZS, 1.5 * ZS, 0, 7); ctx.fill(); }
    },
    // flare stack flame: flickers, lights up the night
    xflare(p) {
      const [x, y] = P(p.u, p.v, (p.z || 0) * ZS), X = OX + x, Y = OY + y, f = 1 + Math.sin(T * 13 + BID) * 0.15 + Math.sin(T * 7.3) * 0.1, s = p.s || 1;
      ctx.fillStyle = 'rgba(255,150,50,0.9)'; ctx.beginPath(); ctx.moveTo(X - 2.4 * s, Y); ctx.quadraticCurveTo(X - 3 * s, Y - 7 * f * s, X + Math.sin(T * 5) * 1.4, Y - 13 * f * s); ctx.quadraticCurveTo(X + 3 * s, Y - 7 * f * s, X + 2.4 * s, Y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,236,150,0.95)'; ctx.beginPath(); ctx.moveTo(X - 1.2 * s, Y); ctx.quadraticCurveTo(X - 1.4 * s, Y - 4 * f * s, X, Y - 7 * f * s); ctx.quadraticCurveTo(X + 1.4 * s, Y - 4 * f * s, X + 1.2 * s, Y); ctx.closePath(); ctx.fill();
      lights.push([x + CUR_UVx(), y + CUR_UVy() - 6, 30, '255,160,70', 0.55]);
    },
    // a roof cooling fan: housing ring and turning blades
    xfan(p) {
      const [x, y] = P(p.u, p.v, (p.z || 0) * ZS), X = OX + x, Y = OY + y, rx = p.r * RX, ry = p.r * RY;
      ctx.fillStyle = C('#5b636c'); ctx.beginPath(); ctx.ellipse(X, Y - 1.5 * ZS, rx, ry, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#2f353b'); ctx.beginPath(); ctx.ellipse(X, Y - 1.5 * ZS, rx * 0.82, ry * 0.82, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#9aa3a8'); ctx.lineWidth = 1.1 * ZS; ctx.beginPath();
      for (let i = 0; i < 3; i++) { const a = T * 6 + BID + (i * Math.PI * 2) / 3; ctx.moveTo(X, Y - 1.5 * ZS); ctx.lineTo(X + Math.cos(a) * rx * 0.78, Y - 1.5 * ZS + Math.sin(a) * ry * 0.78); }
      ctx.stroke();
    },
    // open-air cinema screen facing +v on two legs; the film glows at night
    xscreen(p) {
      const z0 = (p.z || 0) * ZS, z1 = z0 + p.h * ZS, u0 = p.u, u1 = p.u + p.w, v = p.v;
      poly([[u0 - 0.04, v, z0], [u1 + 0.04, v, z0], [u1 + 0.04, v, z1 + 1.5], [u0 - 0.04, v, z1 + 1.5]], C('#2f3436'));
      const nt = env.night > 0.3, L = (a, b, z) => [u0 + (u1 - u0) * a, v, z0 + (z1 - z0) * z];
      poly([L(0.03, 0, 0.08), L(0.97, 0, 0.08), L(0.97, 0, 0.95), L(0.03, 0, 0.95)], nt ? '#cfe6f2' : C('#e9eef0'));
      if (nt) {
        poly([L(0.03, 0, 0.08), L(0.97, 0, 0.08), L(0.97, 0, 0.45), L(0.03, 0, 0.45)], '#7fb36a');
        poly([L(0.2, 0, 0.45), L(0.45, 0, 0.82), L(0.7, 0, 0.45)], '#8a9bb0');
        ctx.fillStyle = '#f6d27a'; const [sx, sy] = sp(u0 + (u1 - u0) * 0.78, v, z0 + (z1 - z0) * 0.75); ctx.beginPath(); ctx.arc(sx, sy, 3 * ZS, 0, 7); ctx.fill();
        const [mx, my] = P((u0 + u1) / 2, v + 0.2, z0 + (z1 - z0) * 0.4); lights.push([mx + CUR_UVx(), my + CUR_UVy(), 60, '200,225,255', 0.45 * env.night]);
      }
    },
    // mine headframe: two lattice legs, a sheave wheel turning on top, the cable going down
    xheadframe(p) {
      const h = p.h * ZS, a = sp(p.u - 0.16, p.v + 0.12, 0), b = sp(p.u + 0.16, p.v - 0.12, 0), c = sp(p.u - 0.16, p.v - 0.12, 0), d = sp(p.u + 0.16, p.v + 0.12, 0), t = sp(p.u, p.v, h);
      ctx.strokeStyle = C('#8a4b3a'); ctx.lineWidth = 1.6 * ZS; ctx.beginPath();
      for (const q of [a, b, c, d]) { ctx.moveTo(q[0], q[1]); ctx.lineTo(t[0], t[1] + 3 * ZS); }
      ctx.stroke(); ctx.lineWidth = 0.8 * ZS; ctx.beginPath();
      for (let i = 1; i < 5; i++) { const k = i / 5; const l = [a, d].map((q) => [q[0] + (t[0] - q[0]) * k, q[1] + (t[1] + 3 * ZS - q[1]) * k]); ctx.moveTo(l[0][0], l[0][1]); ctx.lineTo(l[1][0], l[1][1]); }
      ctx.stroke();
      const R0 = 5.5 * ZS, an = T * 1.6 + BID;
      ctx.strokeStyle = C('#3a3d36'); ctx.lineWidth = 1.2 * ZS; ctx.beginPath(); ctx.arc(t[0], t[1], R0, 0, 7); ctx.stroke();
      ctx.lineWidth = 0.7 * ZS; ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = an + (i * Math.PI) / 4; ctx.moveTo(t[0] - Math.cos(q) * R0, t[1] - Math.sin(q) * R0); ctx.lineTo(t[0] + Math.cos(q) * R0, t[1] + Math.sin(q) * R0); } ctx.stroke();
      const g = sp(p.u + 0.1, p.v + 0.1, 0); ctx.strokeStyle = C('#4a4f52'); ctx.lineWidth = 0.6 * ZS; ctx.beginPath(); ctx.moveTo(t[0] + R0, t[1]); ctx.lineTo(g[0] + 6 * ZS, g[1] - 4 * ZS); ctx.stroke();
    },
    // giant tulip sculpture
    xtulip(p) {
      const s = (p.s || 1) * ZS, [X, Y] = sp(p.u, p.v, (p.z || 0) * ZS), sw = Math.sin(T * 0.8 + BID) * 0.6 * s;
      ctx.strokeStyle = C('#4f8a46'); ctx.lineWidth = 2.2 * s; ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + 1 * s, Y - 14 * s, X + sw, Y - 26 * s); ctx.stroke();
      ctx.fillStyle = C('#5f9a4f'); ctx.beginPath(); ctx.moveTo(X, Y - 2 * s); ctx.quadraticCurveTo(X - 10 * s, Y - 8 * s, X - 7 * s, Y - 18 * s); ctx.quadraticCurveTo(X - 3 * s, Y - 9 * s, X, Y - 4 * s); ctx.fill();
      ctx.beginPath(); ctx.moveTo(X + 0.5 * s, Y - 4 * s); ctx.quadraticCurveTo(X + 9 * s, Y - 9 * s, X + 6 * s, Y - 16 * s); ctx.quadraticCurveTo(X + 3 * s, Y - 9 * s, X + 0.5 * s, Y - 6 * s); ctx.fill();
      const cx = X + sw, cy = Y - 26 * s;
      ctx.fillStyle = C(p.c || '#d9364a', -0.12); ctx.beginPath(); ctx.moveTo(cx - 7 * s, cy - 6 * s); ctx.quadraticCurveTo(cx - 8 * s, cy + 4 * s, cx, cy + 4 * s); ctx.quadraticCurveTo(cx + 8 * s, cy + 4 * s, cx + 7 * s, cy - 6 * s); ctx.lineTo(cx + 3.5 * s, cy - 2 * s); ctx.lineTo(cx, cy - 9 * s); ctx.lineTo(cx - 3.5 * s, cy - 2 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C(p.c || '#d9364a', 0.06); ctx.beginPath(); ctx.moveTo(cx - 4 * s, cy - 3 * s); ctx.quadraticCurveTo(cx - 4.5 * s, cy + 3.5 * s, cx, cy + 4 * s); ctx.quadraticCurveTo(cx + 4.5 * s, cy + 3.5 * s, cx + 4 * s, cy - 3 * s); ctx.lineTo(cx, cy - 10 * s); ctx.closePath(); ctx.fill();
    },
    // ancient theatre: half-ring stone steps rising away from the stage
    xamphi(p) {
      const n = p.n || 6;
      for (let i = n - 1; i >= 0; i--) {
        const r = p.r0 + ((p.r1 - p.r0) * (i + 1)) / n, z = (i + 1) * 3.2 * ZS, [x, y] = sp(p.u, p.v, z), rx = r * RX, ry = r * RY;
        ctx.fillStyle = C('#b3a283'); ctx.beginPath(); ctx.ellipse(x, y + 3.2 * ZS, rx, ry, 0, Math.PI, Math.PI * 2); ctx.lineTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI, true); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C(i % 2 ? '#ece2cb' : '#dccfb2'); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
      }
      const [x, y] = sp(p.u, p.v, 0); ctx.fillStyle = C('#efe6d2'); ctx.beginPath(); ctx.ellipse(x, y, p.r0 * RX, p.r0 * RY, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
    },
    // washing line along u with clothes swaying
    xlaundry(p) {
      const z = p.z * ZS, a = sp(p.u0, p.v, z), b = sp(p.u1, p.v, z), n = p.n || 6, cols = ['#e9b7c4', '#5f97c9', '#f3f1ea', '#e8c873', '#d9584a', '#a9d2bd'], big = p.big ? 2 : 1;
      ctx.strokeStyle = 'rgba(80,80,80,0.6)'; ctx.lineWidth = 0.4 * ZS; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, sw = Math.sin(T * 2 + i + BID) * 0.6 * ZS;
        ctx.fillStyle = C(cols[(i + (p.seed || 0)) % cols.length]); ctx.beginPath(); ctx.moveTo(x - 1.6 * ZS * big, y); ctx.lineTo(x + 1.6 * ZS * big, y + 0.8 * ZS * big); ctx.lineTo(x + 1.6 * ZS * big + sw, y + (3.4 + big) * ZS * big); ctx.lineTo(x - 1.6 * ZS * big + sw, y + (2.6 + big) * ZS * big); ctx.closePath(); ctx.fill();
      }
    },
    // industrial robot arm: base, two arms moving, an orange finish
    xarm(p) {
      const [x, y] = sp(p.u, p.v, (p.z || 0) * ZS), s = ZS * (p.s || 1), a1 = -1.1 + Math.sin(T * 0.9 + BID) * 0.4, a2 = 0.9 + Math.sin(T * 1.3 + BID) * 0.5;
      ctx.fillStyle = C('#4a4f52'); ctx.beginPath(); ctx.ellipse(x, y, 4 * s, 2 * s, 0, 0, 7); ctx.fill();
      const j1 = [x + Math.cos(a1) * 9 * s, y - 3 * s + Math.sin(a1) * 9 * s], j2 = [j1[0] + Math.cos(a1 + a2) * 8 * s, j1[1] + Math.sin(a1 + a2) * 8 * s];
      ctx.strokeStyle = C('#e8902a'); ctx.lineCap = 'round'; ctx.lineWidth = 2.6 * s; ctx.beginPath(); ctx.moveTo(x, y - 2 * s); ctx.lineTo(j1[0], j1[1]); ctx.lineTo(j2[0], j2[1]); ctx.stroke();
      ctx.fillStyle = C('#3a3d36'); ctx.beginPath(); ctx.arc(j1[0], j1[1], 1.4 * s, 0, 7); ctx.fill(); ctx.fillRect(j2[0] - 1.4 * s, j2[1] - 0.6 * s, 2.8 * s, 2.4 * s);
    },
    // pharmacy sign: a red square with a white E on a post, glowing at night
    xesign(p) {
      const [x, y] = sp(p.u, p.v, 0), h = (p.h || 12) * ZS, s = ZS;
      ctx.strokeStyle = C('#4a4f52'); ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
      const lit = env.night > 0.3;
      ctx.fillStyle = lit ? '#ff4a4a' : C('#d63a3a'); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 4.5 * s, y - h - 9 * s, 9 * s, 9 * s, 1.6 * s) : ctx.rect(x - 4.5 * s, y - h - 9 * s, 9 * s, 9 * s); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = `bold ${7 * s}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('E', x, y - h - 2.2 * s);
      if (lit) lights.push([x - OX + CUR_UVx(), y - OY + CUR_UVy() - h - 4, 18, '255,80,80', 0.5 * env.night]);
    },
    // a giant bowling pin on the roof
    xpin(p) {
      const s = (p.s || 1) * ZS, [X, Y] = sp(p.u, p.v, (p.z || 0) * ZS);
      const shape = () => { ctx.beginPath(); ctx.moveTo(X - 3 * s, Y); ctx.bezierCurveTo(X - 6.5 * s, Y - 6 * s, X - 4.5 * s, Y - 10 * s, X - 2 * s, Y - 14 * s); ctx.bezierCurveTo(X - 1.2 * s, Y - 16 * s, X - 3.4 * s, Y - 20 * s, X, Y - 21 * s); ctx.bezierCurveTo(X + 3.4 * s, Y - 20 * s, X + 1.2 * s, Y - 16 * s, X + 2 * s, Y - 14 * s); ctx.bezierCurveTo(X + 4.5 * s, Y - 10 * s, X + 6.5 * s, Y - 6 * s, X + 3 * s, Y); ctx.closePath(); };
      const g = ctx.createLinearGradient(X - 6 * s, 0, X + 6 * s, 0); g.addColorStop(0, C('#ffffff')); g.addColorStop(1, C('#d6d6d0'));
      ctx.fillStyle = g; shape(); ctx.fill();
      ctx.save(); shape(); ctx.clip(); ctx.fillStyle = C('#d9364a'); ctx.fillRect(X - 7 * s, Y - 15.2 * s, 14 * s, 1.2 * s); ctx.fillRect(X - 7 * s, Y - 13.2 * s, 14 * s, 1.2 * s); ctx.restore();
      if (env.night > 0.3) lights.push([X - OX + CUR_UVx(), Y - OY + CUR_UVy() - 10 * s, 22 * s, '255,140,200', 0.4 * env.night]);
    },
    // hens pecking around a yard
    xhens(p) {
      const n = p.n || 5;
      for (let i = 0; i < n; i++) {
        const a = T * 0.25 + i * 1.7 + BID, u = p.u + Math.cos(a) * p.r * (0.5 + (i % 3) * 0.25), v = p.v + Math.sin(a * 1.3) * p.r * 0.7, [x, y] = sp(u, v, 0), peck = Math.max(0, Math.sin(T * 5 + i * 2)) * 1.2 * ZS, dir = Math.cos(a) > 0 ? 1 : -1, s = ZS;
        ctx.fillStyle = 'rgba(40,50,35,0.18)'; ctx.beginPath(); ctx.ellipse(x, y, 2.2 * s, 0.8 * s, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C(i % 4 === 3 ? '#b8744a' : '#f6f3ea'); ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 2.2 * s, 1.6 * s, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(x + dir * 1.8 * s, y - 3.4 * s + peck, 1.1 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#d9364a'; ctx.fillRect(x + dir * 1.6 * s - 0.4 * s, y - 4.8 * s + peck, 0.9 * s, 0.8 * s);
        ctx.fillStyle = '#e8a23a'; ctx.fillRect(x + dir * 2.8 * s - (dir < 0 ? 0.8 * s : 0), y - 3.6 * s + peck, 0.8 * s, 0.5 * s);
      }
    },
    // a fence along the edges of a yard: 'back' draws the two far edges, 'front' the two near ones, so it sorts with what stands inside
    // chain-link (grey mesh, steel posts) or wood: white pickets on two rails
    xfence(p) {
      const z = (p.h || 7) * ZS, wood = !!p.wood, step = p.step || 0.16;
      const E = p.part === 'front' ? [[[p.u0, p.v1], [p.u1, p.v1]], [[p.u1, p.v0], [p.u1, p.v1]]] : [[[p.u0, p.v0], [p.u1, p.v0]], [[p.u0, p.v0], [p.u0, p.v1]]];
      for (const [a, b] of E) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / step));
        const at = (t, zz) => sp(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, zz);
        const A0 = at(0, 0), B0 = at(1, 0), A1 = at(0, z), B1 = at(1, z);
        if (!wood) {
          ctx.fillStyle = 'rgba(150,160,168,0.22)'; ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.lineTo(B0[0], B0[1]); ctx.lineTo(B1[0], B1[1]); ctx.lineTo(A1[0], A1[1]); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(120,130,138,0.35)'; ctx.lineWidth = 0.4; ctx.beginPath();
          for (let i = 0; i < n * 3; i++) { const t0 = i / (n * 3), t1 = Math.min(1, (i + 1.5) / (n * 3)); const p0 = at(t0, 0), p1 = at(t1, z), q0 = at(t1, 0), q1 = at(t0, z); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); }
          ctx.stroke();
          ctx.strokeStyle = C(p.c || '#8d969c'); ctx.lineWidth = 1.1 * ZS; ctx.beginPath(); ctx.moveTo(A1[0], A1[1]); ctx.lineTo(B1[0], B1[1]);
          for (let i = 0; i <= n; i++) { const q0 = at(i / n, 0), q1 = at(i / n, z + 0.8 * ZS); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); }
          ctx.stroke();
        } else {
          const c = C(p.c || '#f1ece2'), cs = C(p.c || '#f1ece2', -0.18);
          ctx.strokeStyle = cs; ctx.lineWidth = 0.8 * ZS; ctx.beginPath();
          for (const f of [0.35, 0.75]) { const q0 = at(0, z * f), q1 = at(1, z * f); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); }
          ctx.stroke();
          ctx.strokeStyle = c; ctx.lineWidth = 1.3 * ZS; ctx.beginPath();
          const m = n * 2; for (let i = 0; i <= m; i++) { const q0 = at(i / m, 0), q1 = at(i / m, z); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); }
          ctx.stroke();
        }
      }
    },
    // glass pyramid on a square base: two lit faces with a diamond lattice; warm inside at night
    xpyramid(p) {
      const { u, v, w } = p, z0 = (p.z || 0) * ZS, h = p.h * ZS, nt = env.night > 0.3;
      const ap = [u + w / 2, v + w / 2, z0 + h];
      const faces = [[[u, v + w], [u + w, v + w], 0.08], [[u + w, v + w], [u + w, v], -0.1]];
      for (const [a, b, sh] of faces) {
        const A = sp(a[0], a[1], z0), B = sp(b[0], b[1], z0), T0 = sp(ap[0], ap[1], ap[2]);
        const g = ctx.createLinearGradient(T0[0], T0[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        if (nt) { g.addColorStop(0, 'rgba(255,214,140,0.95)'); g.addColorStop(1, 'rgba(255,186,110,0.95)'); }
        else { g.addColorStop(0, C('#e6f1f6', sh)); g.addColorStop(0.55, C('#a9cbdc', sh)); g.addColorStop(1, C('#7fa9c1', sh)); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(T0[0], T0[1]); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.clip();
        ctx.strokeStyle = nt ? 'rgba(150,100,50,0.45)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.5; ctx.beginPath();
        const N = p.n || 7;
        for (let i = 1; i < N; i++) { const t = i / N; const L = [A[0] + (T0[0] - A[0]) * t, A[1] + (T0[1] - A[1]) * t], R = [B[0] + (T0[0] - B[0]) * t, B[1] + (T0[1] - B[1]) * t]; ctx.moveTo(L[0], L[1]); ctx.lineTo(R[0], R[1]); }
        for (let i = 0; i <= N * 2; i++) { const t = i / (N * 2), q = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; ctx.moveTo(q[0], q[1]); ctx.lineTo(T0[0], T0[1]); }
        ctx.stroke(); ctx.restore();
        ctx.strokeStyle = nt ? 'rgba(120,80,40,0.7)' : C('#5f7f92'); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(T0[0], T0[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      }
      if (nt) { const [x, y] = P(u + w / 2, v + w / 2, z0 + h * 0.35); lights.push([x + CUR_UVx(), y + CUR_UVy(), w * 60, '255,200,130', 0.55 * env.night]); }
    },
  });
  Object.assign(XP, {
    // glass curtain wall: sky reflection bands and slim mullions over the two faces we see
    xglass(p) {
      const { u0, v0, u1, v1 } = p, z0 = (p.z0 || 0) * ZS, z1 = p.z1 * ZS, n = p.n || 4, nt = env.night > 0.45;
      const faces = [[[u0, v1], [u1, v1]], [[u1, v1], [u1, v0]]];
      faces.forEach(([a, b], fi) => {
        const A0 = sp(a[0], a[1], z0), B0 = sp(b[0], b[1], z0), B1 = sp(b[0], b[1], z1), A1 = sp(a[0], a[1], z1);
        ctx.save(); ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.lineTo(B0[0], B0[1]); ctx.lineTo(B1[0], B1[1]); ctx.lineTo(A1[0], A1[1]); ctx.closePath(); ctx.clip();
        if (!nt) {
          const g = ctx.createLinearGradient(A1[0], A1[1], B0[0], B0[1]);
          g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.34, fi ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.22)'); g.addColorStop(0.42, 'rgba(255,255,255,0.0)');
          g.addColorStop(0.6, 'rgba(255,255,255,0.0)'); g.addColorStop(0.66, fi ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.14)'); g.addColorStop(0.72, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(Math.min(A0[0], B0[0], A1[0]) - 2, Math.min(A1[1], B1[1]) - 2, Math.abs(B0[0] - A0[0]) + 4, Math.max(A0[1], B0[1]) - Math.min(A1[1], B1[1]) + 4);
        }
        ctx.strokeStyle = nt ? 'rgba(30,40,60,0.35)' : fi ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.7; ctx.beginPath();
        for (let i = 1; i < n; i++) { const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, q0 = sp(u, v, z0), q1 = sp(u, v, z1); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); }
        ctx.stroke(); ctx.restore();
      });
    },
    // a red aircraft-warning light that blinks on the very top
    xbeacon(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), on = Math.sin(T * 3 + BID) > 0.2;
      ctx.fillStyle = on ? '#ff5a4a' : '#9a4038'; ctx.beginPath(); ctx.arc(OX + x, OY + y, 1.4, 0, 7); ctx.fill();
      if (on && env.night > 0.2) lights.push([x + CUR_UVx(), y + CUR_UVy(), 9, '255,90,74', 0.7]);
    },
    // light washing up a tower crown at night
    xcrownlight(p) {
      if (env.night < 0.3) return;
      const [x, y] = P(p.u, p.v, p.z * ZS);
      lights.push([x + CUR_UVx(), y + CUR_UVy(), p.r || 26, p.rgb || '255,226,160', 0.55 * env.night]);
    },
    // barrel vault along u (glass train shed, mall atrium)
    xvault(p) {
      const { u0, u1, vc, r } = p, z = (p.z || 0) * ZS, N = 10, glass = !!p.glass, c = p.c || '#bfd8e2';
      const pt = (a) => [vc - r * Math.cos(a), z + r * Math.sin(a) * ZV * ZS];
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI, a1 = ((i + 1) / N) * Math.PI, [va, za] = pt(a0), [vb, zb] = pt(a1);
        const sh = 0.12 - (i / N) * 0.3;
        if (glass) ctx.globalAlpha = p.alpha || 0.88;
        poly([[u0, va, za], [u1, va, za], [u1, vb, zb], [u0, vb, zb]], C(c, sh));
        ctx.globalAlpha = 1;
      }
      // ribs across the vault and the end arch
      ctx.strokeStyle = C(p.rib || '#7e8c99'); ctx.lineWidth = 0.8; ctx.beginPath();
      const nr = p.ribs || Math.max(3, Math.round((u1 - u0) * 6));
      for (let k = 0; k <= nr; k++) { const u = u0 + ((u1 - u0) * k) / nr; for (let i = 0; i <= N; i++) { const [v, zz] = pt((i / N) * Math.PI), q = sp(u, v, zz); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } }
      for (let i = 2; i < N; i += 2) { const [v, zz] = pt((i / N) * Math.PI), a = sp(u0, v, zz), b = sp(u1, v, zz); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.stroke();
      // end face (u1): glazed half-disc with radial mullions
      ctx.beginPath(); for (let i = 0; i <= N; i++) { const [v, zz] = pt((i / N) * Math.PI), q = sp(u1, v, zz); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.closePath();
      ctx.fillStyle = glass ? (env.night > 0.4 ? 'rgba(255,214,140,0.75)' : C(c, -0.12)) : C(c, -0.17); ctx.fill();
      const cen = sp(u1, vc, z); ctx.strokeStyle = C(p.rib || '#7e8c99'); ctx.beginPath();
      for (let i = 1; i < 6; i++) { const [v, zz] = pt((i / 6) * Math.PI), q = sp(u1, v, zz); ctx.moveTo(cen[0], cen[1]); ctx.lineTo(q[0], q[1]); } ctx.stroke();
      if (glass && env.night > 0.4) { const [x, y] = P((u0 + u1) / 2, vc, z + r * ZV * ZS * 0.6); lights.push([x + CUR_UVx(), y + CUR_UVy(), 40 * (u1 - u0), '255,214,150', 0.45 * env.night]); }
    },
    // stair well going down (metro): dark opening with steps catching the light
    xstairs(p) {
      const { u, v, w, d } = p, n = 6;
      poly([[u, v, 0.3], [u + w, v, 0.3], [u + w, v + d, 0.3], [u, v + d, 0.3]], C('#3e4349'));
      for (let i = 0; i < n; i++) { const a = v + (d * i) / n, b = a + d / n * 0.45; poly([[u + 0.02, a, 0.4], [u + w - 0.02, a, 0.4], [u + w - 0.02, b, 0.4], [u + 0.02, b, 0.4]], C('#8a9097', -i * 0.07)); }
      if (env.night > 0.3) { const [x, y] = P(u + w / 2, v + d * 0.3, 2); lights.push([x + CUR_UVx(), y + CUR_UVy(), 18, '255,236,190', 0.5 * env.night]); }
    },
    // arcade wall along u with round arches (aqueduct tiers)
    xarcade(p) {
      const { u0, u1, v0, v1, n } = p, z = (p.z || 0) * ZS, h = p.h * ZS, c = p.c, bay = (u1 - u0) / n, pw = bay * (p.pier || 0.28), rr = (bay - pw) / 2, K = 35.8 * 0.9 * ZS;
      const spring = z + h - rr * K - (p.crown || 3) * ZS;
      // inner faces seen through each opening (the +u face of the left pier and the soffit)
      for (let i = 0; i < n; i++) {
        const ua = u0 + i * bay + pw / 2 + (i === 0 ? pw / 2 : 0) * 0, ub = ua + rr * 2;
        const ia = u0 + i * bay + pw / 2;
        poly([[ia, v0, z], [ia, v1, z], [ia, v1, spring], [ia, v0, spring]], C(c, -0.28));
        void ub;
      }
      // front face with arch holes (even-odd)
      ctx.beginPath();
      const f = (u, zz) => sp(u, v1, zz);
      let q = f(u0, z); ctx.moveTo(q[0], q[1]); q = f(u1, z); ctx.lineTo(q[0], q[1]); q = f(u1, z + h); ctx.lineTo(q[0], q[1]); q = f(u0, z + h); ctx.lineTo(q[0], q[1]); ctx.closePath();
      for (let i = 0; i < n; i++) {
        const ua = u0 + i * bay + pw / 2, um = ua + rr;
        q = f(ua, z); ctx.moveTo(q[0], q[1]);
        q = f(ua, spring); ctx.lineTo(q[0], q[1]);
        for (let k = 1; k <= 10; k++) { const t = Math.PI - (k / 10) * Math.PI; q = f(um + rr * Math.cos(t), spring + Math.sin(t) * rr * K); ctx.lineTo(q[0], q[1]); }
        q = f(ua + rr * 2, z); ctx.lineTo(q[0], q[1]); ctx.closePath();
      }
      ctx.fillStyle = C(c, -0.03); ctx.fill('evenodd');
      // voussoir ring and cornice line
      ctx.strokeStyle = C(c, -0.16); ctx.lineWidth = 0.8; ctx.beginPath();
      for (let i = 0; i < n; i++) { const ua = u0 + i * bay + pw / 2, um = ua + rr; for (let k = 0; k <= 10; k++) { const t = Math.PI - (k / 10) * Math.PI; q = f(um + (rr + 0.03) * Math.cos(t), spring + Math.sin(t) * (rr + 0.03) * K); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } }
      q = f(u0, z + h - 1.5 * ZS); ctx.moveTo(q[0], q[1]); q = f(u1, z + h - 1.5 * ZS); ctx.lineTo(q[0], q[1]);
      ctx.stroke();
      // end face and top
      poly([[u1, v0, z], [u1, v1, z], [u1, v1, z + h], [u1, v0, z + h]], C(c, -0.17));
      poly([[u0, v0, z + h], [u1, v0, z + h], [u1, v1, z + h], [u0, v1, z + h]], C(c, 0.08));
    },
    // the Tree of Life: spreading roots, a twisted trunk, a layered crown with blossom and lanterns
    xlife(p) {
      const [bx, by] = sp(p.u, p.v, 0), s = (p.s || 1) * ZS, sw = Math.sin(T * 0.8 + BID) * 0.8;
      // roots
      ctx.strokeStyle = C('#7a5a40'); ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3, L = (0.42 + ((i * 37) % 10) / 40), e = sp(p.u + Math.cos(a) * L, p.v + Math.sin(a) * L, 0);
        ctx.lineWidth = (3.2 - i % 3) * s; ctx.beginPath(); ctx.moveTo(bx, by - 2 * s); ctx.quadraticCurveTo((bx + e[0]) / 2, (by + e[1]) / 2 - 4 * s, e[0], e[1]); ctx.stroke(); }
      // trunk: three twisted strands
      const top = by - 46 * s;
      const strand = (dx, c, wd) => { ctx.fillStyle = C(c); ctx.beginPath(); ctx.moveTo(bx - wd * s + dx * s, by); ctx.bezierCurveTo(bx - (wd + 4) * s + dx * s, by - 18 * s, bx + (4 + dx) * s, by - 30 * s, bx + (dx * 0.4 - 3) * s, top); ctx.lineTo(bx + (dx * 0.4 + 3) * s, top); ctx.bezierCurveTo(bx + (8 + dx) * s, by - 30 * s, bx + (wd - 4) * s + dx * s, by - 18 * s, bx + wd * s + dx * s, by); ctx.closePath(); ctx.fill(); };
      strand(-3, '#80603f', 7); strand(4, '#6e5036', 6); strand(0, '#8d6b48', 4.5);
      // limbs
      ctx.strokeStyle = C('#74553a');
      [[-26, -60, 4], [24, -62, 4], [-8, -72, 3.2], [12, -70, 3], [-34, -50, 2.6], [32, -52, 2.6]].forEach(([dx, dy, w]) => { ctx.lineWidth = w * s; ctx.beginPath(); ctx.moveTo(bx, top + 4 * s); ctx.quadraticCurveTo(bx + dx * 0.4 * s, top - 6 * s, bx + (dx + sw) * s, by + dy * s); ctx.stroke(); });
      // crown: back clusters darker, front ones lighter, each lit from the upper left; it follows the seasons
      const blobs = [[-30, -74, 18, -0.2], [28, -76, 18, -0.2], [0, -90, 20, -0.12], [-44, -60, 14, -0.1], [44, -62, 14, -0.12], [-18, -66, 18, 0], [18, -66, 18, 0], [0, -74, 17, 0.06], [-34, -86, 13, -0.04], [34, -88, 13, -0.06], [0, -104, 13, 0.02], [-6, -58, 13, 0.1], [22, -56, 11, 0.12], [-26, -52, 11, 0.1]];
      // [light, mid, dark, highlight, specks]
      const pal = SEAS === 0 ? ['#f6cdd9', '#eaa9bf', '#d98aa6', '#fbe2ea', ['#ffffff', '#fff3f6']]
        : SEAS === 2 ? ['#f0c272', '#e0a04a', '#c9733a', '#f7d48e', ['#c9662f', '#a65b2e']]
        : ['#86bf6a', '#68a356', '#558f49', '#9ccf7c', ['#f6c3d4', '#fff3f6']];
      if (SEAS === 3) {
        // winter: bare twigs on the limbs, the lanterns stay
        ctx.strokeStyle = C('#74553a'); ctx.lineWidth = 1.2 * s;
        for (const [dx, dy] of blobs) { const x = bx + (dx + sw) * s, y = by + dy * s; ctx.beginPath(); ctx.moveTo(bx + dx * 0.45 * s, by + (dy + 16) * s); ctx.lineTo(x, y); ctx.lineTo(x + 5 * s, y - 4 * s); ctx.moveTo(x, y); ctx.lineTo(x - 4 * s, y - 5 * s); ctx.stroke(); }
      } else {
        for (const [dx, dy, r, sh] of blobs) {
          const x = bx + (dx + sw * (1 + dy / -100)) * s, y = by + dy * s, rr = r * s;
          const g = ctx.createRadialGradient(x - rr * 0.4, y - rr * 0.45, rr * 0.1, x, y, rr);
          g.addColorStop(0, C(pal[0], sh + 0.03)); g.addColorStop(0.55, C(pal[1], sh)); g.addColorStop(1, C(pal[2], sh - 0.04));
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.82, 0, 0, 7); ctx.fill();
          ctx.fillStyle = C(pal[3], sh); for (let k = 0; k < 4; k++) { const a = k * 1.7 + dx; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr * 0.45, y - rr * 0.3 + Math.sin(a) * rr * 0.2, rr * 0.22, 0, 7); ctx.fill(); }
        }
        // blossom (or in autumn darker leaf) specks
        for (let i = 0; i < 34; i++) { const a = i * 2.39996, r = Math.sqrt(i / 34) * 46, x = bx + (Math.cos(a) * r + sw) * s, y = by + (-76 + Math.sin(a) * r * 0.62) * s; ctx.fillStyle = C(pal[4][i % 3 ? 0 : 1]); ctx.beginPath(); ctx.arc(x, y, 1.5 * s, 0, 7); ctx.fill(); }
      }
      // lanterns on threads
      [[-32, -56], [-12, -50], [10, -48], [30, -54], [-40, -66], [40, -68], [0, -58]].forEach(([dx, dy], i) => {
        const x = bx + (dx + sw) * s, y = by + dy * s + Math.sin(T * 1.6 + i) * 0.6, L = (8 + (i % 3) * 3) * s;
        ctx.strokeStyle = 'rgba(90,70,50,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + L); ctx.stroke();
        ctx.fillStyle = env.night > 0.3 ? '#ffd98a' : C('#f0b85a'); ctx.beginPath(); ctx.ellipse(x, y + L + 1.6 * s, 1.6 * s, 2.2 * s, 0, 0, 7); ctx.fill();
        if (env.night > 0.3) lights.push([x - OX + CUR_UVx(), y + L - OY + CUR_UVy(), 12, '255,210,130', 0.7 * env.night]);
      });
      // a few petals (leaves in autumn) drifting down; none in winter
      if (SEAS !== 3) for (let i = 0; i < 6; i++) { const k = ((T * 0.12 + i / 6) % 1), x = bx + (Math.sin(i * 7 + T * 0.6) * 30 + (i - 3) * 9) * s, y = by + (-60 + k * 64) * s; ctx.fillStyle = (SEAS === 2 ? 'rgba(214,128,58,' : 'rgba(246,190,210,') + (1 - k) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 1.4, 0.8, k * 6, 0, 7); ctx.fill(); }
    },
    // launch gantry: four legs with cross bracing, swing arms towards the rocket
    xgantry(p) {
      const { u, v, w, h } = p, c = p.c || '#d9584a';
      for (const [du, dv] of [[0, 0], [w, 0], [0, w], [w, w]]) drawBox({ u: u + du, v: v + dv, w: 0.035, d: 0.035, h, c, nosnow: 1, nocap: 1 });
      ctx.strokeStyle = C(c, -0.1); ctx.lineWidth = 0.7; ctx.beginPath();
      const seg = 10;
      for (let z = 0; z < h; z += seg) {
        const z0 = z * ZS, z1 = Math.min(h, z + seg) * ZS;
        for (const [a, b] of [[[u, v + w], [u + w, v + w]], [[u + w, v + w], [u + w, v]]]) {
          let q = sp(a[0], a[1], z0); ctx.moveTo(q[0], q[1]); q = sp(b[0], b[1], z1); ctx.lineTo(q[0], q[1]);
          q = sp(b[0], b[1], z0); ctx.moveTo(q[0], q[1]); q = sp(a[0], a[1], z1); ctx.lineTo(q[0], q[1]);
          q = sp(a[0], a[1], z1); ctx.moveTo(q[0], q[1]); q = sp(b[0], b[1], z1); ctx.lineTo(q[0], q[1]);
        }
      }
      ctx.stroke();
      drawBox({ u: u - 0.02, v: v - 0.02, w: w + 0.075, d: w + 0.075, h: 3, z: h, c, roof: { t: 'flat', c: C(c, 0.1) }, nosnow: 1 });
      (p.arms || []).forEach((z) => drawBox({ u: u - (p.reach || 0.2), v: v + w * 0.4, w: p.reach || 0.2, d: 0.06, h: 2, z, c: '#c9ced2', roof: { t: 'flat', c: '#dfe3e6' }, nosnow: 1 }));
    },
    // rocket: body with a roll pattern, nose cone, fins and vapour at the pad
    xrocket(p) {
      const [x, y] = P(p.u, p.v, (p.z || 0) * ZS), cx = OX + x, yb = OY + y, h = p.h * ZS, r = p.r * RX, ry = p.r * RY;
      const fin = (dir, sh) => { ctx.fillStyle = C('#d9584a', sh); ctx.beginPath(); ctx.moveTo(cx + dir * r * 0.6, yb - h * 0.22); ctx.lineTo(cx + dir * r * 1.9, yb + ry * 0.2); ctx.lineTo(cx + dir * r * 0.9, yb + ry * 0.4); ctx.closePath(); ctx.fill(); };
      fin(-1, 0.02);
      cylBody(cx, yb, yb - h, r, ry, '#f4f5f6');
      for (const [a, b, c] of [[0.0, 0.08, '#2c3036'], [0.46, 0.5, '#2c3036'], [0.62, 0.7, '#d9584a']]) cylBody(cx, yb - h * a, yb - h * b, r, ry, c);
      ctx.fillStyle = C('#2c3036'); ctx.beginPath(); ctx.ellipse(cx + r * 0.25, yb - h * 0.8, r * 0.22, r * 0.28, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#9fd3ea'; ctx.beginPath(); ctx.ellipse(cx + r * 0.25, yb - h * 0.8, r * 0.14, r * 0.18, 0, 0, 7); ctx.fill();
      // nose
      const g = ctx.createLinearGradient(cx - r, 0, cx + r, 0); g.addColorStop(0, C('#ffffff')); g.addColorStop(1, C('#c9ced2'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - r, yb - h); ctx.quadraticCurveTo(cx - r, yb - h - r * 2.6, cx, yb - h - r * 3.4); ctx.quadraticCurveTo(cx + r, yb - h - r * 2.6, cx + r, yb - h); ctx.ellipse(cx, yb - h, r, ry, 0, 0, Math.PI, false); ctx.fill();
      fin(1, -0.18); ctx.fillStyle = C('#b8473b'); ctx.beginPath(); ctx.moveTo(cx - r * 0.12, yb - h * 0.2); ctx.lineTo(cx, yb + ry * 1.2); ctx.lineTo(cx + r * 0.12, yb - h * 0.2); ctx.fill();
      if (ZS >= 1 && Math.random() < 0.5) emit(cx + (Math.random() - 0.5) * r * 3, yb + 2, 'steam', 0.25);
    },
    // radar dish turning slowly on a post
    xdish(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), cx = OX + x, cy = OY + y, r = (p.r || 7) * ZS, a = Math.sin(T * 0.3 + BID) * 0.6;
      ctx.strokeStyle = C('#9aa3aa'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 6 * ZS); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy - r * 0.2); ctx.rotate(-0.5 + a * 0.3);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.2, 1, 0, 0, r); g.addColorStop(0, C('#ffffff')); g.addColorStop(1, C('#c3cacf'));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.45 + Math.abs(a) * 0.3), 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#8a939a'); ctx.lineWidth = 0.6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.2, -r * 0.9); ctx.stroke(); ctx.fillStyle = C('#d9584a'); ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.9, 1, 0, 7); ctx.fill();
      ctx.restore();
    },
    // cable car: two hauling ropes with cabins going up on one and down on the other
    xcable(p) {
      const [ua, va, za] = p.a, [ub, vb, zb] = p.b, n = p.n || 3, off = 0.09;
      const ropes = [[0, 1], [off, -1]];
      for (const [o, dir] of ropes) {
        const A = sp(ua + o, va + o, za * ZS), B = sp(ub + o, vb + o, zb * ZS), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + 9 * ZS];
        ctx.strokeStyle = C('#4b4f55'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(M[0], M[1], B[0], B[1]); ctx.stroke();
        for (let i = 0; i < n; i++) {
          let t = (T * 0.035 * dir + i / n + (o ? 0.5 / n : 0)) % 1; if (t < 0) t += 1;
          const x = (1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * M[0] + t * t * B[0], y = (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * M[1] + t * t * B[1];
          const cw = 6 * ZS, ch = 6.5 * ZS, col = p.cols ? p.cols[i % p.cols.length] : '#d9584a';
          ctx.strokeStyle = C('#4b4f55'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 3 * ZS); ctx.stroke();
          ctx.fillStyle = C(col); roundRect(x - cw / 2, y + 3 * ZS, cw, ch, 1.6 * ZS); ctx.fill();
          ctx.fillStyle = C(col, -0.18); ctx.fillRect(x + cw * 0.15, y + 3 * ZS + 0.6, cw * 0.35, ch - 1.2);
          ctx.fillStyle = env.night > 0.35 ? '#ffe2a0' : C('#cfe3ec'); ctx.fillRect(x - cw / 2 + 0.8, y + 4.2 * ZS, cw - 1.6, ch * 0.35);
          if (env.night > 0.35) lights.push([x - OX + CUR_UVx(), y + 6 * ZS - OY + CUR_UVy(), 9, '255,226,160', 0.5 * env.night]);
        }
      }
    },
    // tapered lattice pylon for the ropes
    xpylon(p) {
      const { u, v, h } = p, b = 0.09, z = h * ZS;
      const L = [sp(u - b, v + b, 0), sp(u + b, v + b, 0), sp(u + b, v - b, 0)], tp = sp(u, v, z), arm = [sp(u - 0.12, v - 0.06, z), sp(u + 0.16, v + 0.16, z)];
      ctx.strokeStyle = C('#8a939a'); ctx.lineWidth = 1; ctx.beginPath();
      for (const q of L) { ctx.moveTo(q[0], q[1]); ctx.lineTo(tp[0], tp[1]); }
      for (let k = 1; k < 5; k++) { const f = k / 5, a = [L[0][0] + (tp[0] - L[0][0]) * f, L[0][1] + (tp[1] - L[0][1]) * f], c = [L[2][0] + (tp[0] - L[2][0]) * f, L[2][1] + (tp[1] - L[2][1]) * f], m = [L[1][0] + (tp[0] - L[1][0]) * f, L[1][1] + (tp[1] - L[1][1]) * f]; ctx.moveTo(a[0], a[1]); ctx.lineTo(m[0], m[1]); ctx.lineTo(c[0], c[1]); }
      ctx.stroke(); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(arm[0][0], arm[0][1]); ctx.lineTo(arm[1][0], arm[1][1]); ctx.stroke();
    },
    // glass aquarium tank: water, fish circling, bubbles, a bright rim
    xtank(p) {
      const [x, y] = P(p.u, p.v, (p.z || 0) * ZS), cx = OX + x, yb = OY + y, h = p.h * ZS, rx = p.r * RX, ry = p.r * RY, yt = yb - h;
      const g = ctx.createLinearGradient(0, yt, 0, yb); g.addColorStop(0, C('#7fc4dc')); g.addColorStop(1, C('#2f7f9e'));
      ctx.beginPath(); ctx.moveTo(cx - rx, yt + 3); ctx.lineTo(cx - rx, yb); ctx.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + rx, yt + 3); ctx.ellipse(cx, yt + 3, rx, ry, 0, 0, Math.PI, true); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      for (let i = 0; i < 7; i++) { const a = T * (0.5 + (i % 3) * 0.15) * (i % 2 ? 1 : -1) + i * 1.9, fx = cx + Math.cos(a) * rx * 0.75, fy = yt + h * (0.25 + (i % 4) * 0.17) + Math.sin(a) * ry * 0.5, d = Math.sin(a) > 0 ? 1 : -1, sz = (2 + (i % 3)) * ZS;
        ctx.fillStyle = ['#f2a65a', '#f6d36b', '#e86f5c', '#9fe0f0'][i % 4]; ctx.beginPath(); ctx.ellipse(fx, fy, sz, sz * 0.55, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(fx - d * sz * 0.8, fy); ctx.lineTo(fx - d * sz * 1.7, fy - sz * 0.6); ctx.lineTo(fx - d * sz * 1.7, fy + sz * 0.6); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 6; i++) { const k = (T * 0.25 + i / 6) % 1; ctx.beginPath(); ctx.arc(cx + (i - 2.5) * rx * 0.25, yb - k * h, 0.9, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(80,140,90,0.85)'; for (let i = 0; i < 4; i++) { const bx = cx - rx * 0.6 + i * rx * 0.4; ctx.beginPath(); ctx.moveTo(bx - 2, yb + ry * 0.3); ctx.quadraticCurveTo(bx + Math.sin(T + i) * 3, yb - h * 0.3, bx + 1, yb - h * 0.45); ctx.lineTo(bx + 2, yb + ry * 0.3); ctx.fill(); }
      const hl = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(0.18, 'rgba(255,255,255,0.05)'); hl.addColorStop(0.75, 'rgba(255,255,255,0)'); hl.addColorStop(0.9, 'rgba(255,255,255,0.22)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hl; ctx.fillRect(cx - rx, yt, rx * 2, h + ry);
      ctx.restore();
      ctx.strokeStyle = C('#c9d4d9'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, yt + 3, rx, ry, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, yb, rx, ry, 0, 0, Math.PI); ctx.stroke();
      if (env.night > 0.3) lights.push([x + CUR_UVx(), y + CUR_UVy() - h / 2, rx * 1.6, '120,200,230', 0.5 * env.night]);
    },
    // round gallery with a railing (lighthouse, water tower)
    xgallery(p) {
      const [x, y] = P(p.u, p.v, p.z * ZS), cx = OX + x, cy = OY + y, rx = p.r * RX, ry = p.r * RY, rh = 3 * ZS, c = p.c || '#4b4f55';
      if (p.part !== 'rail') {
        ctx.fillStyle = C(p.floor || '#cfd2d4', -0.1); ctx.beginPath(); ctx.ellipse(cx, cy + 1, rx, ry, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C(p.floor || '#cfd2d4'); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
        if (p.part === 'floor') return;
      }
      ctx.strokeStyle = C(c); ctx.lineWidth = 0.7; ctx.beginPath();
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI; const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry; ctx.moveTo(px, py); ctx.lineTo(px, py - rh); }
      ctx.stroke(); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(cx, cy - rh, rx, ry, 0, 0, Math.PI); ctx.stroke();
    },
    // ambulance with a blinking blue light
    xamb(p) {
      const ax = p.ax || 0, L = 0.42, Wd2 = 0.2, w = ax ? Wd2 : L, d = ax ? L : Wd2;
      drawBox({ u: p.u, v: p.v, w, d, h: 6, c: '#f6f6f2', roof: { t: 'flat', c: '#ffffff' }, nosnow: 1 });
      const z0 = 2.4 * ZS, z1 = 3.8 * ZS, u1 = p.u + w, v1 = p.v + d;
      poly([[p.u, v1, z0], [u1, v1, z0], [u1, v1, z1], [p.u, v1, z1]], C('#d9584a'));
      poly([[u1, v1, z0], [u1, p.v, z0], [u1, p.v, z1], [u1, v1, z1]], C('#d9584a', -0.17));
      const [x, y] = P(p.u + w / 2, p.v + d / 2, 6.6 * ZS), on = Math.sin(T * 9) > 0;
      ctx.fillStyle = on ? '#3d8bff' : '#d9584a'; ctx.fillRect(OX + x - 1.6, OY + y - 1, 3.2, 1.6);
      if (on) lights.push([x + CUR_UVx(), y + CUR_UVy(), 10, '80,150,255', 0.6]);
    },
    // vertical sign blade with chasing bulbs (cinema, hotel)
    xblade(p) {
      const { u, v, h } = p, z = p.z || 0, c = p.c || '#4b3f52';
      drawBox({ u, v, w: 0.05, d: 0.16, h, z, c, roof: { t: 'flat', c: C(c, 0.1) }, nosnow: 1 });
      const n = Math.round(h / 3), on = Math.floor(T * 6);
      for (let i = 0; i < n; i++) {
        const lit = (i + on) % 3 !== 0, [x, y] = P(u + 0.055, v + 0.03, (z + 1.5 + i * 3) * ZS), [x2, y2] = P(u + 0.055, v + 0.13, (z + 1.5 + i * 3) * ZS);
        ctx.fillStyle = lit ? '#ffe6a0' : C('#b8955a'); ctx.fillRect(OX + x - 0.6, OY + y - 0.6, 1.3, 1.3); ctx.fillRect(OX + x2 - 0.6, OY + y2 - 0.6, 1.3, 1.3);
      }
      (p.letters || []).forEach((col, i) => { const [x, y] = P(u + 0.056, v + 0.08, (z + h - 4 - i * (h - 6) / Math.max(1, p.letters.length)) * ZS); ctx.fillStyle = env.night > 0.3 ? '#fff4d0' : C(col); ctx.fillRect(OX + x - 1.2, OY + y - 2, 2.4, 3); });
      if (env.night > 0.3) { const [x, y] = P(u, v + 0.08, (z + h / 2) * ZS); lights.push([x + CUR_UVx(), y + CUR_UVy(), h * 0.9, p.rgb || '255,200,120', 0.55 * env.night]); }
    },
    // framed posters on the v-facing front
    xposter(p) {
      const { u0, u1, v } = p, z = p.z * ZS, h = p.h * ZS, n = p.n || 2, cols = p.cols || ['#5f97c9', '#e8c873', '#d9705f'], gap = (u1 - u0) / n;
      for (let i = 0; i < n; i++) {
        const a = u0 + i * gap + gap * 0.12, b = a + gap * 0.76;
        poly([[a, v, z], [b, v, z], [b, v, z + h], [a, v, z + h]], C('#f3efe4'));
        poly([[a + 0.02, v, z + 1], [b - 0.02, v, z + 1], [b - 0.02, v, z + h - 1], [a + 0.02, v, z + h - 1]], C(cols[i % cols.length]));
        poly([[a + 0.04, v, z + h * 0.55], [b - 0.04, v, z + h * 0.55], [b - 0.04, v, z + h * 0.7], [a + 0.04, v, z + h * 0.7]], 'rgba(255,255,255,0.55)');
      }
    },
    // fuel pump with a hose and a lit display
    xpump(p) {
      drawBox({ u: p.u, v: p.v, w: 0.08, d: 0.06, h: 7, c: p.c || '#d9584a', roof: { t: 'flat', c: '#f3f1ea' }, nosnow: 1 });
      const [x, y] = P(p.u + 0.04, p.v + 0.06, 5 * ZS); ctx.fillStyle = env.night > 0.3 ? '#bff0c8' : '#e9f2ea'; ctx.fillRect(OX + x - 1.4, OY + y - 0.8, 2.8, 1.6);
      const [hx, hy] = P(p.u + 0.08, p.v + 0.03, 4 * ZS); ctx.strokeStyle = C('#2c3036'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(OX + hx, OY + hy); ctx.quadraticCurveTo(OX + hx + 3, OY + hy + 6, OX + hx + 1, OY + hy + 8); ctx.stroke();
    },
    // tall price pylon by the road
    xpylonsign(p) {
      drawBox({ u: p.u, v: p.v, w: 0.06, d: 0.2, h: p.h, c: '#f3f1ea', roof: { t: 'flat', c: '#5d7b5f' }, nosnow: 1 });
      drawBox({ u: p.u + 0.005, v: p.v + 0.01, w: 0.06, d: 0.18, h: 5, z: p.h - 6, c: '#5d7b5f', nosnow: 1 });
      for (let i = 0; i < 3; i++) { const [x, y] = P(p.u + 0.065, p.v + 0.1, (p.h - 10 - i * 4) * ZS); ctx.fillStyle = env.night > 0.3 ? '#ffd27a' : '#2c3036'; ctx.fillRect(OX + x - 1.8, OY + y - 1, 3.6, 2); }
      if (env.night > 0.3) { const [x, y] = P(p.u, p.v + 0.1, (p.h - 6) * ZS); lights.push([x + CUR_UVx(), y + CUR_UVy(), 14, '255,220,150', 0.5 * env.night]); }
    },
    // underside glow of a fuel-station canopy at night
    xcanopylight(p) {
      if (env.night < 0.3) return;
      const [x, y] = P(p.u, p.v, 0);
      lights.push([x + CUR_UVx(), y + CUR_UVy(), p.r || 40, '255,246,220', 0.55 * env.night]);
    },
      // a big "M" on the metro sign cube (drawn on its v-facing side)
    xm(p) {
      const { u, v, w } = p, z = p.z * ZS, h = p.h * ZS, nt = env.night > 0.3;
      const q = (fu, fz) => sp(u + w * fu, v, z + h * fz);
      ctx.strokeStyle = nt ? '#fff4d0' : C('#ffffff'); ctx.lineWidth = 1.3 * ZS; ctx.lineJoin = 'round'; ctx.beginPath();
      [[0.2, 0.15], [0.2, 0.85], [0.5, 0.4], [0.8, 0.85], [0.8, 0.15]].forEach(([a, b], i) => { const r = q(a, b); if (i) ctx.lineTo(r[0], r[1]); else ctx.moveTo(r[0], r[1]); }); ctx.stroke();
      if (nt) { const [x, y] = P(u + w / 2, v, z + h / 2); lights.push([x + CUR_UVx(), y + CUR_UVy(), 20, '120,170,255', 0.6 * env.night]); }
    },
  });
  // ---- extra parts used by the round-5 building art (zart5.js) ----
  Object.assign(XP, {
    // carousel: a striped cone canopy with a scalloped rim, a centre column and horses going round on poles
    xcarousel(p) {
      const [x, y] = sp(p.u, p.v, (p.z || 0) * ZS), rx = p.r * RX, ry = p.r * RY, h = p.h * ZS, top = h + 7 * ZS, rot = T * 0.5, plat = 2 * ZS;
      const cols = p.cols || ['#d9584a', '#f6efe0'];
      ctx.fillStyle = C('#c9b48f'); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI); ctx.lineTo(x - rx, y - plat); ctx.ellipse(x, y - plat, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#efe3c8'); ctx.beginPath(); ctx.ellipse(x, y - plat, rx, ry, 0, 0, 7); ctx.fill();
      const horses = [];
      for (let k = 0; k < 6; k++) { const a = rot + (k / 6) * Math.PI * 2; horses.push([a, Math.sin(a), k]); }
      const horse = ([a, , k]) => {
        const hx = x + Math.cos(a) * rx * 0.68, hy = y - plat + Math.sin(a) * ry * 0.68, bob = Math.sin(T * 2.2 + k * 1.3) * 1.6 * ZS, hz = 7 * ZS + bob;
        ctx.strokeStyle = C('#d8b45a'); ctx.lineWidth = 0.9 * ZS; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, y - h); ctx.stroke();
        const dir = Math.cos(a + Math.PI / 2) > 0 ? 1 : -1, col = ['#f6f2ea', '#c98a5a', '#9aa6b2'][k % 3];
        ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(hx, hy - hz, 3.2 * ZS, 1.6 * ZS, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx + dir * 2.4 * ZS, hy - hz - 0.6 * ZS); ctx.lineTo(hx + dir * 3.8 * ZS, hy - hz - 3.4 * ZS); ctx.lineTo(hx + dir * 4.9 * ZS, hy - hz - 2.8 * ZS); ctx.lineTo(hx + dir * 3 * ZS, hy - hz + 0.4 * ZS); ctx.fill();
        ctx.strokeStyle = C(col, -0.25); ctx.lineWidth = 0.8 * ZS; ctx.beginPath(); ctx.moveTo(hx - 2 * ZS, hy - hz + 1 * ZS); ctx.lineTo(hx - 2.4 * ZS, hy - hz + 3.4 * ZS); ctx.moveTo(hx + 2 * ZS, hy - hz + 1 * ZS); ctx.lineTo(hx + 2.4 * ZS, hy - hz + 3.4 * ZS); ctx.stroke();
      };
      horses.filter((q) => q[1] < 0).forEach(horse);
      ctx.fillStyle = C('#e9dcc0'); ctx.fillRect(x - 3 * ZS, y - h, 6 * ZS, h - plat);
      ctx.fillStyle = C('#d8b45a'); ctx.fillRect(x - 3 * ZS, y - h, 6 * ZS, 1.4 * ZS);
      horses.filter((q) => q[1] >= 0).forEach(horse);
      // canopy: a fan of stripes from the tip to the rim, back ones first
      const R2 = 1.12, n = 16, segs = [];
      for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2 + rot * 0.0, a1 = ((i + 1) / n) * Math.PI * 2; segs.push([a0, a1, i, Math.sin((a0 + a1) / 2)]); }
      segs.sort((a, b) => a[3] - b[3]);
      for (const [a0, a1, i] of segs) {
        ctx.fillStyle = C(cols[i % 2], Math.cos((a0 + a1) / 2) > 0 ? -0.08 : 0.03);
        ctx.beginPath(); ctx.moveTo(x, y - top); ctx.lineTo(x + Math.cos(a0) * rx * R2, y - h + Math.sin(a0) * ry * R2); ctx.lineTo(x + Math.cos(a1) * rx * R2, y - h + Math.sin(a1) * ry * R2); ctx.closePath(); ctx.fill();
      }
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; if (Math.sin(a) < -0.1) continue; ctx.fillStyle = C(cols[i % 2], -0.05); ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx * R2, y - h + Math.sin(a) * ry * R2 + 0.6 * ZS, 2.2 * ZS, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = C('#d8b45a'); ctx.beginPath(); ctx.arc(x, y - top - 1.2 * ZS, 1.6 * ZS, 0, 7); ctx.fill();
      if (env.night > 0.3) { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI; ctx.fillStyle = '#ffe6a0'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx * R2, y - h + Math.sin(a) * ry * R2 + 1.6 * ZS, 0.9, 0, 7); ctx.fill(); } lights.push([x - OX + CUR_UVx(), y - OY + CUR_UVy() - h, 34, '255,220,150', 0.5 * env.night]); }
    },
    // hot-air balloon: a gored envelope with stripes, ropes and a wicker basket, bobbing gently
    xballoon(p) {
      const bob = Math.sin(T * 0.9 + (p.ph || 0)) * 2.2 * ZS;
      const [x, y0] = sp(p.u, p.v, (p.z || 0) * ZS), y = y0 - bob, r = (p.r || 9) * ZS, c = p.c, c2 = p.c2 || '#f6efe0';
      const shape = () => { ctx.beginPath(); ctx.moveTo(x - r * 0.42, y + r * 0.95); ctx.bezierCurveTo(x - r * 1.25, y + r * 0.2, x - r * 1.05, y - r * 1.05, x, y - r * 1.05); ctx.bezierCurveTo(x + r * 1.05, y - r * 1.05, x + r * 1.25, y + r * 0.2, x + r * 0.42, y + r * 0.95); ctx.closePath(); };
      ctx.save(); shape(); ctx.fillStyle = C(c); ctx.fill(); ctx.clip();
      ctx.fillStyle = C(c2); for (const k of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.ellipse(x + k * r, y, r * 0.17 * (1 - Math.abs(k) * 0.4), r * 1.2, 0, 0, 7); ctx.fill(); }
      const g = ctx.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); ctx.fillStyle = g; ctx.fillRect(x - r * 1.3, y - r * 1.2, r * 2.6, r * 2.4);
      ctx.restore();
      ctx.strokeStyle = 'rgba(90,70,50,0.7)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x - r * 0.42, y + r * 0.95); ctx.lineTo(x - r * 0.22, y + r * 1.45); ctx.moveTo(x + r * 0.42, y + r * 0.95); ctx.lineTo(x + r * 0.22, y + r * 1.45); ctx.stroke();
      ctx.fillStyle = C('#a87a4a'); ctx.fillRect(x - r * 0.24, y + r * 1.45, r * 0.48, r * 0.34); ctx.fillStyle = C('#8a6038'); ctx.fillRect(x - r * 0.24, y + r * 1.45, r * 0.48, r * 0.08);
      if (env.night > 0.3 && Math.sin(T * 1.7 + (p.ph || 0)) > 0.6) lights.push([x - OX + CUR_UVx(), y - OY + CUR_UVy() + r * 0.9, 18, '255,170,80', 0.6]);
    },
    // lattice radio mast in red and white bands with a blinking light on top
    xmast(p) {
      const [x, yb] = sp(p.u, p.v, 0), h = p.h * ZS, w0 = 4.2 * ZS, n = 6;
      ctx.lineWidth = 0.9 * ZS;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, ya = yb - h * t0, yc = yb - h * t1, wa = w0 * (1 - t0 * 0.85), wc = w0 * (1 - t1 * 0.85);
        ctx.strokeStyle = C(i % 2 ? '#f3f1ea' : '#d9584a');
        ctx.beginPath(); ctx.moveTo(x - wa, ya); ctx.lineTo(x - wc, yc); ctx.moveTo(x + wa, ya); ctx.lineTo(x + wc, yc); ctx.moveTo(x - wa, ya); ctx.lineTo(x + wc, yc); ctx.moveTo(x + wa, ya); ctx.lineTo(x - wc, yc); ctx.moveTo(x - wc, yc); ctx.lineTo(x + wc, yc); ctx.stroke();
      }
      ctx.strokeStyle = C('#8a9099'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x, yb - h); ctx.lineTo(x, yb - h - 6 * ZS); ctx.stroke();
      const on = Math.sin(T * 3 + BID) > 0.1; ctx.fillStyle = on ? '#ff5a4a' : '#9a4038'; ctx.beginPath(); ctx.arc(x, yb - h - 6 * ZS, 1.3, 0, 7); ctx.fill();
      if (on && env.night > 0.2) lights.push([x - OX + CUR_UVx(), yb - OY + CUR_UVy() - h - 6 * ZS, 10, '255,90,74', 0.75]);
      // two dish antennas half way up
      for (const [dx, dy, s] of [[-1, 0.55, 1], [1, 0.4, 0.8]]) { const ax = x + dx * w0 * 0.5, ay = yb - h * dy; ctx.fillStyle = C('#e9e6df'); ctx.beginPath(); ctx.ellipse(ax + dx * 2.2 * ZS * s, ay, 1.6 * ZS * s, 2.6 * ZS * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = C('#c9c5bc'); ctx.beginPath(); ctx.ellipse(ax + dx * 2.6 * ZS * s, ay, 0.9 * ZS * s, 1.8 * ZS * s, 0, 0, 7); ctx.fill(); }
    },
    // a stack of logs lying along u, cut ends facing us
    xlogs(p) {
      const { u, v } = p, len = p.len || 0.4, rows = p.rows || [3, 2], col = p.c || '#9a6a42';
      rows.forEach((cnt, r) => {
        for (let j = 0; j < cnt; j++) {
          const vv = v + j * 0.075 + r * 0.037, z = r * 2.4;
          drawBox({ u, v: vv, w: len, d: 0.07, h: 2.6, z, c: col, roof: { t: 'flat', c: C(col, 0.06) }, nosnow: 1 });
          const [ex, ey] = sp(u + len, vv + 0.035, (z + 1.3) * ZS);
          ctx.fillStyle = C('#dcb889'); ctx.beginPath(); ctx.ellipse(ex, ey, 1.25 * ZS, 1.45 * ZS, 0.5, 0, 7); ctx.fill();
          ctx.strokeStyle = C('#b88a5a'); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(ex, ey, 0.6 * ZS, 0.7 * ZS, 0.5, 0, 7); ctx.stroke();
        }
      });
    },
    // a small passenger ferry moored along u: blue hull, two white decks, a red funnel
    xferry(p) {
      const { u, v } = p, bob = Math.sin(T * 1.1 + BID) * 0.5;
      drawBox({ u, v, w: 0.74, d: 0.28, h: 3.2, z: bob, c: '#3f6d93', roof: { t: 'flat', c: '#d8d2c4' }, nosnow: 1 });
      drawBox({ u: u + 0.06, v: v + 0.03, w: 0.58, d: 0.22, h: 3.4, z: 3.2 + bob, c: '#f6f4ee', roof: { t: 'flat', c: '#e7e3da' }, win: { r: 1, n: 6, m: 2 }, nosnow: 1 });
      drawBox({ u: u + 0.16, v: v + 0.06, w: 0.36, d: 0.16, h: 2.8, z: 6.6 + bob, c: '#f6f4ee', roof: { t: 'flat', c: '#dcd7cc' }, win: { r: 1, n: 4, m: 1 }, nosnow: 1 });
      drawCyl({ u: u + 0.3, v: v + 0.14, r: 0.04, h: 3.6, z: 9.4 + bob, c: '#d9584a', topc: '#2f3338' });
      const [fx, fy] = sp(u + 0.3, v + 0.14, (13 + bob) * ZS); if (ZS >= 1 && Math.random() < 0.04) emit(fx, fy, 'smoke', 0.4);
      const [wx, wy] = sp(u + 0.74, v + 0.14, 0); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(wx, wy, 6 * ZS, 2 * ZS, 0, 0, Math.PI); ctx.stroke();
    },
    // zoo animals: a giraffe and an elephant that move a little
    xgiraffe(p) {
      const [x, y] = sp(p.u, p.v, 0), s = (p.s || 1) * ZS, sw = Math.sin(T * 0.8 + BID) * 1.2 * s, f = p.f || 1;
      ctx.strokeStyle = C('#b98a3e'); ctx.lineWidth = 1.1 * s; ctx.beginPath(); for (const dx of [-2.6, -1.4, 1.4, 2.6]) { ctx.moveTo(x + dx * s, y); ctx.lineTo(x + dx * s * 0.9, y - 6 * s); } ctx.stroke();
      ctx.fillStyle = C('#e8b84a'); ctx.beginPath(); ctx.ellipse(x, y - 7 * s, 3.8 * s, 2.2 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#e8b84a'); ctx.lineWidth = 1.8 * s; ctx.beginPath(); ctx.moveTo(x + f * 2.6 * s, y - 8 * s); ctx.lineTo(x + f * 4.2 * s + sw, y - 17 * s); ctx.stroke();
      ctx.fillStyle = C('#e8b84a'); ctx.beginPath(); ctx.ellipse(x + f * 5 * s + sw, y - 17.6 * s, 2 * s, 1.1 * s, f * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = C('#9a6a32'); for (const [dx, dy] of [[-1.6, -7.4], [0.8, -6.6], [2, -8], [-0.4, -8.2]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 0.6 * s, 0, 7); ctx.fill(); }
    },
    xelephant(p) {
      const [x, y] = sp(p.u, p.v, 0), s = (p.s || 1) * ZS, f = p.f || 1, tr = Math.sin(T * 1.1 + BID) * 0.8 * s;
      ctx.fillStyle = C('#9ea3a8'); for (const dx of [-2.6, -0.9, 0.9, 2.6]) ctx.fillRect(x + dx * s - 0.8 * s, y - 3.4 * s, 1.6 * s, 3.4 * s);
      ctx.beginPath(); ctx.ellipse(x, y - 5.6 * s, 4.4 * s, 3 * s, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + f * 4.2 * s, y - 6.4 * s, 2.2 * s, 2 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#b2b6ba'); ctx.beginPath(); ctx.ellipse(x + f * 3.4 * s, y - 6.6 * s, 1.4 * s, 2 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#9ea3a8'); ctx.lineWidth = 1.2 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + f * 6 * s, y - 6 * s); ctx.quadraticCurveTo(x + f * 7 * s, y - 3 * s + tr, x + f * 6.2 * s + tr, y - 1.6 * s); ctx.stroke(); ctx.lineCap = 'butt';
    },
    // golf green: a lighter oval, the hole and a fluttering flag
    xgreen(p) {
      const [x, y] = sp(p.u, p.v, 0.3), rx = (p.r || 0.3) * RX, ry = (p.r || 0.3) * RY;
      ctx.fillStyle = C('#9fd07a'); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.7, ry * 0.7, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#3a3d36'; ctx.beginPath(); ctx.ellipse(x, y, 1.4 * ZS, 0.7 * ZS, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#f3f1ea'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 14 * ZS); ctx.stroke();
      const fl = Math.sin(T * 4 + BID) * 1; ctx.fillStyle = C(p.c || '#d9584a'); ctx.beginPath(); ctx.moveTo(x, y - 14 * ZS); ctx.lineTo(x + 6 * ZS, y - 12.4 * ZS + fl); ctx.lineTo(x, y - 10.6 * ZS); ctx.closePath(); ctx.fill();
    },
    // a police light bar on a roof: red and blue taking turns
    xbars(p) {
      const [x, y] = sp(p.u, p.v, p.z * ZS), on = Math.sin(T * 6) > 0;
      ctx.fillStyle = on ? '#ff5a4a' : '#8a3a34'; ctx.fillRect(x - 4 * ZS, y - 2 * ZS, 3.6 * ZS, 2 * ZS);
      ctx.fillStyle = on ? '#3a5f9a' : '#5fa0ff'; ctx.fillRect(x + 0.4 * ZS, y - 2 * ZS, 3.6 * ZS, 2 * ZS);
      if (env.night > 0.2) lights.push([x - OX + CUR_UVx() + (on ? -2 : 2), y - OY + CUR_UVy(), 14, on ? '255,90,74' : '95,160,255', 0.6]);
    },
    // a flat sign board on a front face with a dashed line of "letters"; fu: on the right face (u = p.u, from v0 to v1)
    xboard(p) {
      const z0 = p.z * ZS, z1 = (p.z + (p.h || 3)) * ZS, c = p.c || '#4f6782';
      const pt = p.fu ? (t, z) => [p.u + 0.004, p.v0 + (p.v1 - p.v0) * t, z] : (t, z) => [p.u0 + (p.u1 - p.u0) * t, p.v + 0.004, z];
      poly([pt(0, z0), pt(1, z0), pt(1, z1), pt(0, z1)], C(c, p.fu ? -0.12 : 0));
      const a = sp(...pt(0.16, (z0 + z1) / 2).slice(0, 2), (z0 + z1) / 2), b = sp(...pt(0.84, (z0 + z1) / 2).slice(0, 2), (z0 + z1) / 2);
      ctx.strokeStyle = p.tc || 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(0.8, (z1 - z0) * 0.32); ctx.setLineDash([2, 1.2]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
    },
    // a green plus sign facing us, glowing at night (clinic)
    xplus(p) {
      const [x, y] = sp(p.u, p.v, p.z * ZS), s = (p.s || 3) * ZS, nt = env.night > 0.3;
      ctx.fillStyle = C('#f6f4ee'); ctx.fillRect(x - s * 1.35, y - s * 1.35, s * 2.7, s * 2.7);
      ctx.fillStyle = nt ? '#7ee08a' : C(p.c || '#3f9a5a'); ctx.fillRect(x - s * 0.35, y - s, s * 0.7, s * 2); ctx.fillRect(x - s, y - s * 0.35, s * 2, s * 0.7);
      if (nt) lights.push([x - OX + CUR_UVx(), y - OY + CUR_UVy(), 14, '120,220,140', 0.7 * env.night]);
    },
    // skaters gliding round an oval on the ice
    xskaters(p) {
      const [cx, cy] = sp(p.u, p.v, (p.z || 0) * ZS), rx = p.r * RX, ry = p.r * RY, n = p.n || 4, cols = ['#d9584a', '#3f6d93', '#e8b84a', '#5d9a62', '#b07ac9'];
      const list = [];
      for (let i = 0; i < n; i++) { const a = T * (0.35 + (i % 2) * 0.12) + (i / n) * Math.PI * 2, k = 0.55 + (i % 3) * 0.18; list.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, i]); }
      list.sort((a, b) => a[1] - b[1]);
      for (const [x, y, i] of list) {
        const s = ZS;
        ctx.fillStyle = 'rgba(60,80,100,0.18)'; ctx.beginPath(); ctx.ellipse(x, y, 2 * s, 0.8 * s, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = C('#3a3d36'); ctx.lineWidth = 0.9 * s; ctx.beginPath(); ctx.moveTo(x - 0.8 * s, y); ctx.lineTo(x - 0.4 * s, y - 3 * s); ctx.moveTo(x + 0.8 * s, y); ctx.lineTo(x + 0.4 * s, y - 3 * s); ctx.stroke();
        ctx.fillStyle = C(cols[i % cols.length]); ctx.fillRect(x - 1.3 * s, y - 6.6 * s, 2.6 * s, 3.8 * s);
        ctx.fillStyle = C('#f0d2b4'); ctx.beginPath(); ctx.arc(x, y - 7.8 * s, 1.2 * s, 0, 7); ctx.fill();
        ctx.fillStyle = C(cols[(i + 2) % cols.length]); ctx.fillRect(x - 1.3 * s, y - 9.2 * s, 2.6 * s, 1 * s);
      }
    },
  });
  function drawPart(p, b) {
    if (XP[p.k]) return XP[p.k](p, b);
    switch (p.k) {
      case 'box': return drawBox(p);
      case 'cyl': return drawCyl(p);
      case 'flat': {
        const z = (p.z || 0) * ZS;
        return poly(p.pts.map((q) => [q[0], q[1], z]), C(p.c));
      }
      case 'tree': {
        const [x, y] = P(p.u, p.v, (p.z || 0) * ZS);
        return drawTreeAt(OX + x, OY + y, p.s * 0.9, p.kind, Math.sin(T * 1.3 + p.u * 5 + BID) * 0.8, R.cam.z < 0.42);
      }
      case 'path': return poly(p.pts.map((q) => [q[0], q[1], 0.2]), C('#e3d6b8'));
      case 'disc': {
        const [x, y] = P(p.u, p.v, 0.3);
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX + 2, p.r * RY + 1, 0, 0, Math.PI * 2); ctx.fillStyle = C('#cfc6b0'); ctx.fill();
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX, p.r * RY, 0, 0, Math.PI * 2); ctx.fillStyle = C(p.c); ctx.fill();
        if (p.r >= 0.25) {
          ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 1, p.r * RX * 0.92, p.r * RY * 0.8, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = C(p.c, -0.12); ctx.lineWidth = 2; ctx.stroke();
          for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; ctx.fillStyle = C(i % 3 ? '#bdb6a6' : '#a9a294'); ctx.beginPath(); ctx.ellipse(OX + x + Math.cos(a) * (p.r * RX + 1.5), OY + y + Math.sin(a) * (p.r * RY + 0.8), 2.4, 1.4, 0, 0, 7); ctx.fill(); }
          for (const [dx, dy, r] of [[-0.45, 0.2, 3.2], [0.3, -0.25, 2.6], [0.1, 0.4, 2.2], [-0.15, -0.35, 2]]) { const lx = OX + x + dx * p.r * RX, ly = OY + y + dy * p.r * RY; ctx.fillStyle = C('#7fae67'); ctx.beginPath(); ctx.ellipse(lx, ly, r, r * 0.5, 0, 0.4, Math.PI * 2); ctx.lineTo(lx, ly); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = C('#f2b8c8'); ctx.beginPath(); ctx.arc(OX + x - 0.45 * p.r * RX + 0.8, OY + y + 0.2 * p.r * RY - 0.8, 1.2, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
        const k = (T * 0.6 + BID) % 1;
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX * k, p.r * RY * k, 0, 0, Math.PI * 2); ctx.globalAlpha = 1 - k; ctx.stroke(); ctx.globalAlpha = 1;
        return;
      }
      case 'umb': {
        const [x, y] = P(p.u, p.v, (p.z || 0) * ZS);
        const X = OX + x, Y = OY + y, h = 10 * ZS;
        ctx.fillStyle = C('#8d8072'); for (const dx of [-4.5, 4.5]) { ctx.fillRect(X + dx - 0.9, Y - 3.2 + Math.abs(dx) * 0.1, 1.8, 3.2); ctx.fillRect(X + dx - (dx < 0 ? 0.9 : -0.3), Y - 5.6, 0.6, 2.6); }
        ctx.fillStyle = C('#f1ece2'); ctx.beginPath(); ctx.ellipse(X, Y - 3.6, 3.4, 1.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = C('#8d8072'); ctx.fillRect(X - 0.4, Y - 3.6, 0.8, 3.6);
        ctx.strokeStyle = C('#8a7a68'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(X, Y - 3.6); ctx.lineTo(X, Y - h - 4); ctx.stroke();
        const n = FAR ? 6 : 10, rx = 8, ry = 3.6, top = Y - h - 4.5, rim = Y - h;
        const seg = [];
        for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; seg.push([a0, a1, Math.sin((a0 + a1) / 2), i]); }
        seg.sort((A2, B2) => A2[2] - B2[2]);
        for (const [a0, a1, sn, i] of seg) { const am = (a0 + a1) / 2; ctx.fillStyle = C(i % 2 ? '#f6f2ea' : p.c, sn > 0 ? -0.02 : 0.06); ctx.beginPath(); ctx.moveTo(X, top); ctx.lineTo(X + Math.cos(a0) * rx, rim + Math.sin(a0) * ry); ctx.quadraticCurveTo(X + Math.cos(am) * rx * 0.9, rim + Math.sin(am) * ry * 0.9 + 1.4, X + Math.cos(a1) * rx, rim + Math.sin(a1) * ry); ctx.closePath(); ctx.fill(); }
        return;
      }
      case 'crate': {
        const s = 0.09;
        return drawBox({ u: p.u - s, v: p.v - s, w: s * 2, d: s * 2, h: 5, c: p.c, roof: { t: 'flat' } });
      }
      case 'lights': {
        for (let i = 0; i <= 8; i++) {
          const u = p.u0 + ((p.u1 - p.u0) * i) / 8;
          const [x, y] = P(u, p.v, p.z * ZS - Math.sin((i / 8) * Math.PI) * 2.5);
          ctx.fillStyle = env.night > 0.3 ? '#ffe2a0' : C('#d9c9a8');
          ctx.beginPath(); ctx.arc(OX + x, OY + y, 1.1, 0, 7); ctx.fill();
          if (env.night > 0.3 && i % 2 === 0) lights.push([x + CUR_UVx(), y + CUR_UVy(), 9, '255,220,150', 0.35 * env.night]);
        }
        return;
      }
      case 'lines': {
        ctx.strokeStyle = C(p.c || '#efece4'); ctx.lineWidth = 0.8; ctx.beginPath();
        for (let i = 0; i <= p.n; i++) {
          const u = p.u0 + ((p.u1 - p.u0) * i) / p.n;
          const a = P(u, p.v0, 0.3), b2 = P(u, p.v1, 0.3);
          ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]);
        }
        ctx.stroke();
        return;
      }
      case 'field': {
        const n = p.n, st = (p.u1 - p.u0) / n;
        const ripe = ['#b5cf7a', '#e3cf7f', '#d9b25e', '#eef1f2'][SEAS];
        for (let i = 0; i < n; i++) {
          const a = p.u0 + st * i;
          poly([[a, p.v0, 0.3], [a + st, p.v0, 0.3], [a + st, p.v1, 0.3], [a, p.v1, 0.3]], C(i % 2 ? ripe : SEAS === 3 ? '#dfe4e2' : SEAS === 2 ? '#c4a76a' : '#a7c26d'));
        }
        return;
      }
      case 'tractor': {
        const t = (T * 0.08 + BID * 0.3) % 2, uu = p.u - 0.3 + (t > 1 ? 2 - t : t) * 0.4;
        drawBox({ u: uu, v: p.v, w: 0.16, d: 0.1, h: 4, c: '#c96a5b', roof: { t: 'flat' } });
        drawBox({ u: uu + 0.02, v: p.v + 0.01, w: 0.07, d: 0.08, h: 4, z: 4, c: '#e9e4d8', roof: { t: 'flat' } });
        return;
      }
      case 'spire': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        ctx.strokeStyle = C('#8c969c'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y - p.h * ZS); ctx.stroke();
        const blink = Math.sin(T * 3) > 0;
        if (blink) { ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(OX + x, OY + y - p.h * ZS, 1.5, 0, 7); ctx.fill(); if (env.night > 0.3) lights.push([x + CUR_UVx(), y + CUR_UVy() - p.h, 8, '255,90,80', 0.6]); }
        return;
      }
      case 'siren': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        const ph = Math.floor(T * 3) % 2;
        ctx.fillStyle = ph ? '#e25b4f' : C('#c95b50'); ctx.fillRect(OX + x - 4, OY + y - 3, 3, 3);
        ctx.fillStyle = ph ? C('#5c7fbd') : '#5a8de6'; ctx.fillRect(OX + x + 1, OY + y - 3, 3, 3);
        if (env.night > 0.4) lights.push([x + CUR_UVx() + (ph ? -2 : 2), y + CUR_UVy() - 2, 12, ph ? '255,80,70' : '80,130,255', 0.4]);
        return;
      }
      case 'car': return drawCar(p.u + 0, p.v + 0, p.dir || 0, p.c, true);
      case 'bus': { // al: parked along v instead of along u
        if (p.al) {
          drawBox({ u: p.u, v: p.v, w: 0.16, d: 0.62, h: 7, c: '#e8c35c', roof: { t: 'flat', c: '#f1efe6' } });
          const [x, y] = P(p.u + 0.16, p.v + 0.31, 4);
          ctx.fillStyle = C('#5c6b78'); ctx.save(); ctx.translate(OX + x, OY + y); ctx.transform(1, -0.5, 0, 1, 0, 0); ctx.fillRect(-8, -1, 16, 2); ctx.restore();
          return;
        }
        drawBox({ u: p.u, v: p.v, w: 0.62, d: 0.16, h: 7, c: '#e8c35c', roof: { t: 'flat', c: '#f1efe6' } });
        const [x, y] = P(p.u + 0.31, p.v + 0.16, 4);
        ctx.fillStyle = C('#5c6b78'); ctx.fillRect(OX + x - 8, OY + y - 1, 16, 2);
        return;
      }
      case 'cross': {
        const s = p.s, z = p.z * ZS + 0.3;
        poly([[p.u - s, p.v - s / 3, z], [p.u + s, p.v - s / 3, z], [p.u + s, p.v + s / 3, z], [p.u - s, p.v + s / 3, z]], C('#d9594c'));
        poly([[p.u - s / 3, p.v - s, z], [p.u + s / 3, p.v - s, z], [p.u + s / 3, p.v + s, z], [p.u - s / 3, p.v + s, z]], C('#d9594c'));
        return;
      }
      case 'heli': {
        const [x, y] = P(p.u, p.v, p.z * ZS + 0.4);
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, 14, 7, 0, 0, 7); ctx.fillStyle = C('#9aa3a8'); ctx.fill();
        ctx.fillStyle = C('#f3f1ea'); ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('H', OX + x, OY + y + 2.5);
        return;
      }
      case 'cols': {
        for (let i = 0; i < p.n; i++) {
          const u = p.u0 + ((p.u1 - p.u0) * i) / (p.n - 1);
          drawBox({ u: u - 0.03, v: p.v - 0.03, w: 0.06, d: 0.06, h: p.h, c: '#f3efe4' });
        }
        poly([[p.u0 - 0.06, p.v - 0.08, p.h * ZS], [p.u1 + 0.06, p.v - 0.08, p.h * ZS], [p.u1 + 0.06, p.v + 0.06, p.h * ZS], [p.u0 - 0.06, p.v + 0.06, p.h * ZS]], C('#f6f2e8', 0.05));
        poly([[p.u0 - 0.06, p.v + 0.06, p.h * ZS - 3], [p.u1 + 0.06, p.v + 0.06, p.h * ZS - 3], [p.u1 + 0.06, p.v + 0.06, p.h * ZS], [p.u0 - 0.06, p.v + 0.06, p.h * ZS]], C('#e7e0d0'));
        return;
      }
      case 'flag': {
        const [x, y] = P(p.u, p.v, (p.z || 0) * ZS);
        const top = OY + y - p.h * ZS;
        ctx.strokeStyle = C('#8c8f8f'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, top); ctx.stroke();
        const wv = Math.sin(T * 4 + BID) * 1.5;
        ctx.beginPath(); ctx.moveTo(OX + x, top); ctx.quadraticCurveTo(OX + x + 5, top + wv, OX + x + 10, top + 1 + wv * 0.5); ctx.lineTo(OX + x + 10, top + 6 + wv * 0.5); ctx.quadraticCurveTo(OX + x + 5, top + 5 + wv, OX + x, top + 6); ctx.closePath();
        ctx.fillStyle = C(p.c); ctx.fill();
        return;
      }
      case 'track': {
        const [x, y] = P(p.u, p.v, 0.3);
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX * 1.15, p.r * RY * 1.15, 0, 0, 7); ctx.fillStyle = C('#c9876c'); ctx.fill();
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX * 0.92, p.r * RY * 0.92, 0, 0, 7); ctx.fillStyle = C('#9ec27f'); ctx.fill();
        return;
      }
      case 'flood': {
        const [x, y] = P(p.u, p.v, 0);
        ctx.strokeStyle = C('#9aa0a3'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y - p.h * ZS); ctx.stroke();
        ctx.fillStyle = env.night > 0.3 ? '#fff6d8' : C('#e9e6dc'); ctx.fillRect(OX + x - 4, OY + y - p.h * ZS - 3, 8, 4);
        if (env.night > 0.3) lights.push([x + CUR_UVx(), y + CUR_UVy() - p.h, 40, '255,250,220', 0.35 * env.night]);
        return;
      }
      case 'panel': {
        const v = p.v, d = p.half ? 0 : 0.18;
        if (p.half) return;
        poly([[p.u0, v + d, 1], [p.u1, v + d, 1], [p.u1, v + d, 3], [p.u0, v + d, 3]], C('#8a9097'));
        poly([[p.u0, v, 7 * ZS], [p.u1, v, 7 * ZS], [p.u1, v + d, 3], [p.u0, v + d, 3]], C('#46607c'));
        const at = (t, s2) => [p.u0 + (p.u1 - p.u0) * t, v + d * s2, 7 * ZS + (3 - 7 * ZS) * s2];
        const g = ctx.createLinearGradient(OX + P(p.u0, v, 7)[0], 0, OX + P(p.u1, v, 7)[0], 0); g.addColorStop(0, C('#3f5a78')); g.addColorStop(0.55, C('#5b7fa3')); g.addColorStop(0.62, C('#7ea0c2')); g.addColorStop(1, C('#3b5470'));
        poly([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], g);
        ctx.strokeStyle = C('#8fa9c2'); ctx.lineWidth = 0.45; ctx.beginPath();
        for (let i = 1; i < 8; i++) { const a = P(...at(i / 8, 0)), b2 = P(...at(i / 8, 1)); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
        { const a = P(...at(0, 0.5)), b2 = P(...at(1, 0.5)); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
        ctx.stroke();
        ctx.strokeStyle = C('#d5dbe0'); ctx.lineWidth = 0.9; ctx.beginPath(); const c0 = P(...at(0, 0)), c1 = P(...at(1, 0)), c2 = P(...at(1, 1)), c3 = P(...at(0, 1)); ctx.moveTo(OX + c0[0], OY + c0[1]); ctx.lineTo(OX + c1[0], OY + c1[1]); ctx.lineTo(OX + c2[0], OY + c2[1]); ctx.lineTo(OX + c3[0], OY + c3[1]); ctx.closePath(); ctx.stroke();
        return;
      }
      case 'blades': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        const a0 = T * 2.2 + BID;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 3; i++) { const a = a0 + (i * Math.PI * 2) / 3; ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x + Math.cos(a) * p.r * ZS * 0.75, OY + y + Math.sin(a) * p.r * ZS); }
        // a soft grey edge keeps the white blades readable on pale ground, sky and card backgrounds
        ctx.strokeStyle = C('#a9aeb2'); ctx.lineWidth = 3.2; ctx.stroke();
        ctx.strokeStyle = C('#f6f4ee'); ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = C('#dcd8d0'); ctx.beginPath(); ctx.arc(OX + x, OY + y, 2.2, 0, 7); ctx.fill();
        if (env.night > 0.4) { ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(OX + x, OY + y - 3, 1.2, 0, 7); ctx.fill(); }
        return;
      }
      case 'reeds': {
        const [x, y] = P(p.u, p.v, 0);
        ctx.strokeStyle = C('#6f8f55'); ctx.lineWidth = 1; ctx.beginPath();
        for (let i = 0; i < 5; i++) { ctx.moveTo(OX + x + i * 2 - 4, OY + y); ctx.lineTo(OX + x + i * 2 - 4 + Math.sin(T + i) * 1, OY + y - 6 - (i % 2) * 3); }
        ctx.stroke();
        return;
      }
      case 'blooms': {
        const cols = ['#e58f9f', '#f2d06b', '#b79ad8', '#f6f2ea', '#e77d6a'];
        // one path for the stems and one per colour for the heads: 6 fills a bed instead of 52
        const stems = new Path2D(), heads = cols.map(() => new Path2D());
        for (let i = 0; i < 26; i++) {
          const u = p.u0 + hash(BID + i, 5) * (p.u1 - p.u0), v = p.v0 + hash(BID + i, 6) * (p.v1 - p.v0);
          const [x, y] = P(u, v, 2 + (p.z || 0) * ZS);
          stems.rect(OX + x - 0.5, OY + y, 1, 2);
          const h = heads[i % cols.length]; h.moveTo(OX + x + 1.6, OY + y); h.arc(OX + x, OY + y, 1.6, 0, 7);
        }
        ctx.fillStyle = C('#6f9c62'); ctx.fill(stems);
        for (let k = 0; k < cols.length; k++) { ctx.fillStyle = C(cols[k]); ctx.fill(heads[k]); }
        return;
      }
      case 'benchp': { // faces +v unless a kerb side (p.dir) turns it toward the road
        const seat = '#b08a64', back = '#9d7a57', d = p.dir;
        const alongV = d === 'u+' || d === 'u-', bk = d === 'u+' ? -1 : d === 'u-' ? 1 : d === 'v-' ? 1 : -1;
        const B = (a, o, la, lo, h, c, z) => drawBox(alongV ? { u: p.u + o, v: p.v + a, w: lo, d: la, h, c, z, roof: { t: 'flat' }, nounits: 1 } : { u: p.u + a, v: p.v + o, w: la, d: lo, h, c, z, roof: { t: 'flat' }, nounits: 1 });
        const iron = '#4a514f', ob = bk < 0 ? -0.07 : 0.045;
        const backF = () => { for (const z of [3.6, 5.2]) B(-0.15, ob, 0.3, 0.025, 1, back, z); B(-0.15, ob, 0.02, 0.025, 6.4, iron, 0); B(0.13, ob, 0.02, 0.025, 6.4, iron, 0); };
        if (bk < 0) backF();
        for (const a of [-0.15, 0.13]) B(a, -0.045, 0.02, 0.09, 2.4, iron, 0);
        for (let i = 0; i < 3; i++) B(-0.15, -0.045 + i * 0.032, 0.3, 0.024, 0.7, i % 2 ? seat : '#bb946c', 2.4);
        for (const a of [-0.155, 0.135]) B(a, -0.05, 0.025, 0.1, 0.6, iron, 3.8);
        if (bk > 0) backF();
        return;
      }
      case 'jet': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        const X = OX + x, Y = OY + y;
        const g = ctx.createLinearGradient(0, Y - 16, 0, Y); g.addColorStop(0, 'rgba(240,250,255,0.95)'); g.addColorStop(1, 'rgba(200,230,245,0.5)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X - 1.4, Y); ctx.quadraticCurveTo(X - 1, Y - 10, X, Y - 15 - Math.sin(T * 7) * 0.8); ctx.quadraticCurveTo(X + 1, Y - 10, X + 1.4, Y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(225,243,252,0.85)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; ctx.beginPath(); ctx.moveTo(X, Y - 14); ctx.quadraticCurveTo(X + Math.cos(a) * 6, Y - 18, X + Math.cos(a) * 11, Y + Math.sin(a) * 4.6 + 4); ctx.stroke(); }
        for (let i = 0; i < 14; i++) { const k = (T * 0.9 + i / 14) % 1, a = i * 2.39; ctx.fillStyle = `rgba(235,248,255,${(1 - k) * 0.9})`; ctx.beginPath(); ctx.arc(X + Math.cos(a) * 11 * k, Y - 14 + 18 * k * k + Math.sin(a) * 4 * k, 0.8, 0, 7); ctx.fill(); }
        for (let i = 0; i < 2; i++) { const k = (T * 0.5 + i * 0.5) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(X, Y + 5, 4 + k * 11, (4 + k * 11) * 0.45, 0, 0, 7); ctx.stroke(); }
        return;
      }
      case 'lamp': {
        const [x, y] = P(p.u, p.v, 0);
        drawLampAt(OX + x, OY + y, (p.h || 22) * ZS, x + CUR_UVx(), y + CUR_UVy(), undefined, true);
        return;
      }
      case 'swing': {
        const [a] = [P(p.u, p.v, 0)];
        ctx.strokeStyle = C('#7e8c99'); ctx.lineWidth = 1.3; ctx.beginPath();
        ctx.moveTo(OX + a[0] - 8, OY + a[1]); ctx.lineTo(OX + a[0] - 6, OY + a[1] - 14); ctx.lineTo(OX + a[0] + 8, OY + a[1] - 14); ctx.lineTo(OX + a[0] + 10, OY + a[1]); ctx.stroke();
        const sw = Math.sin(T * 2.5 + BID) * 3;
        ctx.strokeStyle = C('#6b6b66'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(OX + a[0], OY + a[1] - 14); ctx.lineTo(OX + a[0] + sw, OY + a[1] - 4); ctx.stroke();
        ctx.fillStyle = C('#e58f7a'); ctx.fillRect(OX + a[0] + sw - 2, OY + a[1] - 4, 4, 1.5);
        return;
      }
      case 'slide': {
        poly([[p.u, p.v - 0.15, 12 * ZS], [p.u + 0.08, p.v - 0.15, 12 * ZS], [p.u + 0.08, p.v + 0.2, 0], [p.u, p.v + 0.2, 0]], C('#7ea6c9'));
        return;
      }
      case 'figure': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        const s = p.big ? 1.3 : 1;
        const X = OX + x, Y = OY + y;
        ctx.fillStyle = C(p.c, -0.18); ctx.fillRect(X - 2 * s, Y - 5 * s, 1.6 * s, 5 * s); ctx.fillRect(X + 0.5 * s, Y - 5 * s, 1.6 * s, 5 * s);
        ctx.fillStyle = C(p.c, -0.28); ctx.beginPath(); ctx.moveTo(X - 2.2 * s, Y - 12.4 * s); ctx.quadraticCurveTo(X - 5.4 * s, Y - 6 * s, X - 4.4 * s, Y - 1.2 * s); ctx.lineTo(X - 2.6 * s, Y - 3 * s); ctx.closePath(); ctx.fill();
        const g = ctx.createLinearGradient(X - 3 * s, 0, X + 3 * s, 0); g.addColorStop(0, C(p.c, 0.16)); g.addColorStop(0.55, C(p.c, 0)); g.addColorStop(1, C(p.c, -0.2));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X - 3.2 * s, Y - 3.4 * s); ctx.lineTo(X - 2.4 * s, Y - 12.6 * s); ctx.quadraticCurveTo(X, Y - 13.6 * s, X + 2.4 * s, Y - 12.6 * s); ctx.lineTo(X + 3.2 * s, Y - 3.4 * s); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C(p.c, -0.25); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(X - 0.4 * s, Y - 12 * s); ctx.lineTo(X - 0.8 * s, Y - 3.6 * s); ctx.moveTo(X + 1.2 * s, Y - 11 * s); ctx.lineTo(X + 1.6 * s, Y - 3.6 * s); ctx.stroke();
        ctx.fillStyle = C(p.c, 0.08); ctx.beginPath(); ctx.arc(X, Y - 15 * s, 2.4 * s, 0, 7); ctx.fill();
        ctx.fillStyle = C(p.c, -0.15); ctx.beginPath(); ctx.arc(X + 0.8 * s, Y - 14.6 * s, 1.6 * s, -0.6, 1.6); ctx.fill();
        ctx.strokeStyle = C(p.c, 0.04); ctx.lineCap = 'round'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(X + 2 * s, Y - 11.6 * s); ctx.lineTo(X + 4 * s, Y - 15 * s); ctx.lineTo(X + 5 * s, Y - 19 * s); ctx.moveTo(X - 2 * s, Y - 11.4 * s); ctx.lineTo(X - 3 * s, Y - 7 * s); ctx.stroke();
        ctx.fillStyle = C(p.c, -0.1); ctx.fillRect(X + 4.3 * s, Y - 21 * s, 1.4 * s, 2.4 * s);
        ctx.fillStyle = '#f6c95a'; ctx.beginPath(); ctx.ellipse(X + 5 * s, Y - 22.4 * s + Math.sin(T * 8 + BID) * 0.3, 1.3 * s, 2 * s, 0, 0, 7); ctx.fill();
        if (env.night > 0.3) lights.push([x + CUR_UVx() + 5 * s, y + CUR_UVy() - 22 * s, 12, '255,200,110', 0.55 * env.night]);
        return;
      }
      case 'beam': {
        if (env.night < 0.3) return;
        const [x, y] = P(p.u, p.v, p.z * ZS);
        const a = T * 0.9;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const len = 160, sp = 0.16;
        const g = ctx.createRadialGradient(OX + x, OY + y, 2, OX + x, OY + y, len);
        g.addColorStop(0, `rgba(255,236,170,${0.45 * env.night})`); g.addColorStop(1, 'rgba(255,236,170,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(OX + x, OY + y);
        ctx.lineTo(OX + x + Math.cos(a - sp) * len, OY + y + Math.sin(a - sp) * len * 0.5);
        ctx.lineTo(OX + x + Math.cos(a + sp) * len, OY + y + Math.sin(a + sp) * len * 0.5);
        ctx.closePath(); ctx.fill(); ctx.restore();
        return;
      }
      case 'deck': {
        // planks on a frame, standing on wooden piles in the water
        const dz = 6, db = 4;
        for (const [pu, pv] of [[0.86, 0.13], [0.86, 0.5], [0.86, 0.86], [0.5, 0.86], [0.13, 0.86]]) {
          const q = P(pu + 0.02, pv + 0.02, 0);
          ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(OX + q[0], OY + q[1], 3.2, 1.6, 0, 0, 7); ctx.stroke();
          drawBox({ u: pu, v: pv, w: 0.05, d: 0.05, h: db, c: '#7a5d43' });
        }
        poly([[0.1, 0.1, dz], [0.9, 0.1, dz], [0.9, 0.9, dz], [0.1, 0.9, dz]], C('#c4a27c'));
        poly([[0.1, 0.9, db], [0.9, 0.9, db], [0.9, 0.9, dz], [0.1, 0.9, dz]], C('#9d7a57'));
        poly([[0.9, 0.1, db], [0.9, 0.9, db], [0.9, 0.9, dz], [0.9, 0.1, dz]], C('#8a6a4c'));
        ctx.strokeStyle = C('#a8865f'); ctx.lineWidth = 0.6; ctx.beginPath();
        for (let i = 1; i < 6; i++) { const u = 0.1 + i * 0.8 / 6; const a = P(u, 0.1, dz), c2 = P(u, 0.9, dz); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + c2[0], OY + c2[1]); }
        ctx.stroke();
        drawBox({ u: 0.82, v: 0.82, w: 0.06, d: 0.06, h: 4, z: dz, c: '#8a6a4c' });
        return;
      }
      case 'buoy': {
        const bob = Math.sin(T * 2.2 + (p.u + p.v) * 6 + BID) * 1.1;
        const [x, y] = P(p.u, p.v, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(OX + x, OY + y + 1, 5, 2.2, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = C(p.c || '#e2685a'); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 2.5 + bob, 3.2, 3.6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C('#f6f2ea'); ctx.fillRect(OX + x - 3.2, OY + y - 3 + bob, 6.4, 1.4);
        return;
      }
      case 'rope': {
        ctx.strokeStyle = C('#f2efe6'); ctx.lineWidth = 0.7; ctx.setLineDash([1.5, 1.5]); ctx.beginPath();
        p.pts.forEach((q, i) => { const [x, y] = P(q[0], q[1], 1.5); if (i) ctx.lineTo(OX + x, OY + y); else ctx.moveTo(OX + x, OY + y); });
        ctx.stroke(); ctx.setLineDash([]);
        return;
      }
      case 'ripple': {
        const [x, y] = P(p.u, p.v, 0);
        const k = (((T * 0.5 + BID * 0.37 + p.u) % 1) + 1) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, (p.r || 0.3) * RX * (0.5 + k), (p.r || 0.3) * RY * (0.5 + k), 0, 0, 7); ctx.stroke();
        return;
      }
      case 'pen': {
        const [x, y] = P(p.u, p.v, 0);
        const bob = Math.sin(T * 1.6 + p.u * 4 + BID) * 0.6, rx = p.r * RX, ry = p.r * RY;
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y + bob, rx, ry, 0, 0, 7); ctx.fillStyle = C('#5f97a6'); ctx.fill();
        ctx.strokeStyle = C('#3f6c78'); ctx.lineWidth = 0.6; ctx.beginPath();
        for (let i = -2; i <= 2; i++) { ctx.moveTo(OX + x + (i * rx) / 3, OY + y - ry * 0.9 + bob); ctx.lineTo(OX + x + (i * rx) / 3, OY + y + ry * 0.9 + bob); }
        ctx.stroke();
        ctx.strokeStyle = C('#e8c873'); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 1 + bob, rx, ry, 0, 0, 7); ctx.stroke();
        if (Math.sin(T * 3 + BID + p.v * 9) > 0.93) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(OX + x + rx * 0.3, OY + y - 2, 1.4, 0, 7); ctx.fill(); }
        return;
      }
      case 'boat': {
        // moored yacht along +u
        const bob = Math.sin(T * 1.8 + p.u * 3 + p.v * 5 + BID) * 0.7;
        const L = p.l || 0.5, Wb = 0.16;
        const a = P(p.u, p.v - Wb / 2, 2 + bob), b2 = P(p.u + L * 0.82, p.v - Wb / 2, 2 + bob), tip = P(p.u + L, p.v, 2 + bob), c2 = P(p.u + L * 0.82, p.v + Wb / 2, 2 + bob), d = P(p.u, p.v + Wb / 2, 2 + bob);
        const lo = (q) => [q[0], q[1] + 3];
        const pts = [a, b2, tip, c2, d];
        ctx.beginPath(); [d, c2, tip].concat([lo(tip), lo(c2), lo(d)]).forEach((q, i) => (i ? ctx.lineTo(OX + q[0], OY + q[1]) : ctx.moveTo(OX + q[0], OY + q[1]))); ctx.closePath();
        ctx.fillStyle = C(p.c || '#f3f1ea', -0.12); ctx.fill();
        ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(OX + q[0], OY + q[1]) : ctx.moveTo(OX + q[0], OY + q[1]))); ctx.closePath();
        ctx.fillStyle = C('#e9dcc4'); ctx.fill();
        const so = OY; OY += -bob;
        drawBox({ u: p.u + L * 0.15, v: p.v - Wb * 0.3, w: L * 0.4, d: Wb * 0.6, h: 4, z: 2, c: p.c || '#f3f1ea', roof: { t: 'flat', c: '#dfe6ea' } });
        OY = so;
        if (p.mast) {
          const [mx, my] = P(p.u + L * 0.45, p.v, 2 + bob);
          ctx.strokeStyle = C('#8c8f8f'); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(OX + mx, OY + my); ctx.lineTo(OX + mx, OY + my - 26 * ZS); ctx.stroke();
          if (env.night > 0.4) lights.push([mx + CUR_UVx(), my + CUR_UVy() - 26, 6, '255,230,170', 0.6]);
        }
        return;
      }
      case 'swan': {
        const a = T * 0.35 + BID + (p.ph || 0);
        const u = p.u + Math.cos(a) * (p.r || 0.18), v = p.v + Math.sin(a) * (p.r || 0.18) * 0.8;
        const [x, y] = P(u, v, 0);
        const bob = Math.sin(T * 2 + a) * 0.6, X = OX + x, Y = OY + y + bob;
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(X, Y + 1.5, 8, 3, 0, 0, 7); ctx.stroke();
        ctx.fillStyle = C('#f6f3ec'); ctx.beginPath(); ctx.ellipse(X, Y - 2, 6.5, 3.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C('#e6e1d6'); ctx.beginPath(); ctx.ellipse(X - 1, Y - 3.5, 4, 2, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = C('#f6f3ec'); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X + 4, Y - 3); ctx.quadraticCurveTo(X + 7, Y - 6, X + 5, Y - 10); ctx.stroke();
        ctx.fillStyle = C('#e58f5a'); ctx.beginPath(); ctx.moveTo(X + 5, Y - 10.5); ctx.lineTo(X + 8, Y - 9.5); ctx.lineTo(X + 5, Y - 9); ctx.fill();
        return;
      }
      case 'lounger': {
        drawBox({ u: p.u - 0.06, v: p.v - 0.12, w: 0.12, d: 0.24, h: 1.6, c: p.c || '#f3f1ea', roof: { t: 'flat' } });
        poly([[p.u - 0.06, p.v - 0.12, 1.6 * ZS], [p.u + 0.06, p.v - 0.12, 1.6 * ZS], [p.u + 0.06, p.v - 0.04, 5 * ZS], [p.u - 0.06, p.v - 0.04, 5 * ZS]], C(p.c || '#f3f1ea', -0.06));
        return;
      }
      case 'towel': {
        const z = 0.4;
        poly([[p.u - 0.07, p.v - 0.13, z], [p.u + 0.07, p.v - 0.13, z], [p.u + 0.07, p.v + 0.13, z], [p.u - 0.07, p.v + 0.13, z]], C(p.c));
        poly([[p.u - 0.07, p.v - 0.04, z + 0.1], [p.u + 0.07, p.v - 0.04, z + 0.1], [p.u + 0.07, p.v + 0.02, z + 0.1], [p.u - 0.07, p.v + 0.02, z + 0.1]], C('#f6f2ea'));
        return;
      }
      case 'net': {
        const a = P(p.u0, p.v, 0), b2 = P(p.u1, p.v, 0), h = 11 * ZS;
        ctx.strokeStyle = C('#7e8c99'); ctx.lineWidth = 1; ctx.beginPath();
        ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + a[0], OY + a[1] - h); ctx.moveTo(OX + b2[0], OY + b2[1]); ctx.lineTo(OX + b2[0], OY + b2[1] - h); ctx.stroke();
        ctx.fillStyle = 'rgba(245,242,234,0.75)'; ctx.beginPath(); ctx.moveTo(OX + a[0], OY + a[1] - h); ctx.lineTo(OX + b2[0], OY + b2[1] - h); ctx.lineTo(OX + b2[0], OY + b2[1] - h + 4); ctx.lineTo(OX + a[0], OY + a[1] - h + 4); ctx.closePath(); ctx.fill();
        const k = (T * 0.4 + BID) % 2, t = k > 1 ? 2 - k : k;
        const bu = p.u0 + (p.u1 - p.u0) * 0.5, bv = p.v - 0.3 + t * 0.6;
        const [bx, by] = P(bu, bv, 0);
        ctx.fillStyle = C('#f2d06b'); ctx.beginPath(); ctx.arc(OX + bx, OY + by - 8 - Math.sin(t * Math.PI) * 10, 1.6, 0, 7); ctx.fill();
        return;
      }
      case 'grapes': {
        for (let r = 0; r < p.n; r++) {
          const v = p.v0 + ((p.v1 - p.v0) * (r + 0.5)) / p.n;
          poly([[p.u0, v - 0.035, 0.3], [p.u1, v - 0.035, 0.3], [p.u1, v + 0.035, 0.3], [p.u0, v + 0.035, 0.3]], C('#a5855c'));
          for (let i = 0; i < 7; i++) {
            const u = p.u0 + ((p.u1 - p.u0) * (i + 0.5)) / 7;
            const [x, y] = P(u, v, 0);
            ctx.fillStyle = C(i % 2 ? '#6f9c5a' : '#7faa64'); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 4 * ZS, 4, 3.6 * ZS + 0.4, 0, 0, 7); ctx.fill();
            if ((i + r) % 3 === 0) { ctx.fillStyle = C(p.c || '#8d5a8a'); ctx.beginPath(); ctx.arc(OX + x + 1.5, OY + y - 2.5 * ZS, 1.3, 0, 7); ctx.fill(); }
          }
        }
        return;
      }
      case 'rails': {
        poly([[p.u0, p.v - 0.14, 0.3], [p.u1, p.v - 0.14, 0.3], [p.u1, p.v + 0.14, 0.3], [p.u0, p.v + 0.14, 0.3]], C('#b5aa98'));
        ctx.strokeStyle = C('#8a6a4c'); ctx.lineWidth = 1.2; ctx.beginPath();
        for (let i = 0; i <= 14; i++) { const u = p.u0 + ((p.u1 - p.u0) * i) / 14; const a = P(u, p.v - 0.11, 0.4), b2 = P(u, p.v + 0.11, 0.4); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
        ctx.stroke();
        ctx.strokeStyle = C('#7c8186'); ctx.lineWidth = 0.9; ctx.beginPath();
        for (const dv of [-0.06, 0.06]) { const a = P(p.u0, p.v + dv, 0.8), b2 = P(p.u1, p.v + dv, 0.8); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b2[0], OY + b2[1]); }
        ctx.stroke();
        return;
      }
      case 'train': {
        const cols = ['#c96a5b', '#e9e4d8', '#e9e4d8'];
        for (let i = 0; i < 3; i++) drawBox({ u: p.u + i * 0.42, v: p.v - 0.09, w: 0.38, d: 0.18, h: 7, z: 0.8, c: cols[i], roof: { t: 'flat', c: '#8f9aa3' }, stripe: '#5d7b5f' });
        return;
      }
      case 'tube': {
        // water slide: a colourful ribbon spiralling down from a tower
        const n = 18;
        ctx.lineCap = 'round';
        for (const [w, col] of [[5, p.c2 || '#e58f7a'], [2.4, p.c || '#f2d06b']]) {
          ctx.strokeStyle = C(col); ctx.lineWidth = w * Math.max(0.5, ZS); ctx.beginPath();
          for (let i = 0; i <= n; i++) {
            const t = i / n, a = t * Math.PI * 2.4 + (p.a || 0);
            const u = p.u + Math.cos(a) * p.r * (1 - t * 0.2) + t * (p.du || 0), v = p.v + Math.sin(a) * p.r * (1 - t * 0.2) + t * (p.dv || 0);
            const [x, y] = P(u, v, p.h * (1 - t) * ZS + 1);
            if (i) ctx.lineTo(OX + x, OY + y); else ctx.moveTo(OX + x, OY + y);
          }
          ctx.stroke();
        }
        return;
      }
      case 'scope': {
        const [x, y] = P(p.u, p.v, 0);
        ctx.strokeStyle = C('#6c7177'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y - 9 * ZS); ctx.stroke();
        ctx.strokeStyle = C('#4f6782'); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(OX + x - 3, OY + y - 9 * ZS + 1.5); ctx.lineTo(OX + x + 5, OY + y - 9 * ZS - 2.5); ctx.stroke();
        return;
      }
      case 'clockface': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        ctx.fillStyle = C('#f6f2ea'); ctx.beginPath(); ctx.ellipse(OX + x, OY + y, 4.2, 4.6, 0, 0, 7); ctx.fill();
        const hr = LH.state ? (LH.state.time / 60) % 12 : 3, mn = LH.state ? LH.state.time % 60 : 0;
        ctx.strokeStyle = C('#4b4f55'); ctx.lineWidth = 0.8; ctx.beginPath();
        const ah = (hr / 12) * Math.PI * 2 - Math.PI / 2, am = (mn / 60) * Math.PI * 2 - Math.PI / 2;
        ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x + Math.cos(ah) * 2.2, OY + y + Math.sin(ah) * 2.4);
        ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x + Math.cos(am) * 3.4, OY + y + Math.sin(am) * 3.6); ctx.stroke();
        if (env.night > 0.4) lights.push([x + CUR_UVx(), y + CUR_UVy(), 10, '255,240,200', 0.35]);
        return;
      }
      case 'cows': {
        const n = p.n || 3;
        for (let i = 0; i < n; i++) {
          const k = (T * 0.04 + i * 0.37 + BID * 0.11) % 2, t = k > 1 ? 2 - k : k;
          const u = p.u0 + (p.u1 - p.u0) * (0.15 + 0.7 * ((t + i * 0.3) % 1)), v = p.v0 + (p.v1 - p.v0) * (0.2 + 0.6 * hash(BID + i, 21));
          const [x, y] = P(u, v, 0);
          ctx.fillStyle = C('#f4f1ea'); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 3, 3.6, 2.2, 0, 0, 7); ctx.fill();
          ctx.fillStyle = C('#4b4a48'); ctx.beginPath(); ctx.ellipse(OX + x - 1, OY + y - 3.4, 1.3, 1, 0, 0, 7); ctx.fill();
          ctx.fillStyle = C('#f4f1ea'); ctx.beginPath(); ctx.arc(OX + x + 3.6, OY + y - 4, 1.4, 0, 7); ctx.fill();
          ctx.fillStyle = C('#6b6660'); ctx.fillRect(OX + x - 2.5, OY + y - 1.4, 0.8, 1.6); ctx.fillRect(OX + x + 1.6, OY + y - 1.4, 0.8, 1.6);
        }
        return;
      }
      case 'gondola': {
        // cable from the base station up the slope with cabins gliding along
        const a = P(p.u0, p.v0, p.z0 * ZS), c = P(p.u1, p.v1, p.z1 * ZS);
        ctx.strokeStyle = C('#5c6166'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + c[0], OY + c[1]); ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const t = (T * 0.06 + i / 3 + BID * 0.1) % 1;
          const x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t;
          ctx.strokeStyle = C('#5c6166'); ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y + 3); ctx.stroke();
          ctx.fillStyle = C(['#c96a5b', '#e8c873', '#7ea6c9'][i]); roundRect(OX + x - 3, OY + y + 3, 6, 5, 1.5); ctx.fill();
          ctx.fillStyle = C('#dfe6ea'); ctx.fillRect(OX + x - 2, OY + y + 4, 4, 1.6);
        }
        return;
      }
      case 'skaters': {
        for (let i = 0; i < 4; i++) {
          const a = T * (0.5 + i * 0.07) + i * 1.6 + BID;
          const [x, y] = P(p.u + Math.cos(a) * p.r, p.v + Math.sin(a) * p.r * 0.8, 0.5);
          ctx.fillStyle = C(['#c96a5b', '#5f97c9', '#e8b84a', '#7db37a'][i]); ctx.fillRect(OX + x - 1, OY + y - 5, 2, 4);
          ctx.fillStyle = C('#e9c9a8'); ctx.beginPath(); ctx.arc(OX + x, OY + y - 6.3, 1.2, 0, 7); ctx.fill();
        }
        return;
      }
      case 'steampool': {
        const [x, y] = P(p.u, p.v, 0.4);
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX + 2, p.r * RY + 1, 0, 0, 7); ctx.fillStyle = C('#cfc6b0'); ctx.fill();
        ctx.beginPath(); ctx.ellipse(OX + x, OY + y, p.r * RX, p.r * RY, 0, 0, 7); ctx.fillStyle = C('#9fd3d6'); ctx.fill();
        if (ZS >= 1 && Math.random() < 0.5) emit(OX + x + (Math.random() - 0.5) * p.r * RX, OY + y, 'steam', 0.5);
        return;
      }
      case 'containers': {
        const cols = ['#c96a5b', '#5f97c9', '#e8b84a', '#7db37a', '#8a6a9c'];
        let i = 0;
        for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
          const stack = 1 + ((r * 3 + c + BID) % 2);
          for (let k = 0; k < stack; k++) drawBox({ u: p.u + c * 0.2, v: p.v + r * 0.12, w: 0.18, d: 0.1, h: 4, z: k * 4, c: cols[(i + k) % cols.length], roof: { t: 'flat' }, nosnow: 1 });
          i++;
        }
        return;
      }
      case 'gantry': {
        const h = p.h * ZS;
        for (const [du, dv] of [[0, 0], [0.3, 0], [0, 0.2], [0.3, 0.2]]) drawBox({ u: p.u + du, v: p.v + dv, w: 0.04, d: 0.04, h: p.h, c: '#d9584a' });
        drawBox({ u: p.u - 0.05, v: p.v - 0.05, w: 0.44, d: 0.32, h: 3, z: p.h, c: '#d9584a', roof: { t: 'flat', c: '#c94f42' }, nosnow: 1 });
        const sw2 = Math.sin(T * 0.5 + BID) * 0.15;
        const [x, y] = P(p.u + 0.17 + sw2, p.v + 0.1, h);
        ctx.strokeStyle = C('#5c6166'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y + 10); ctx.stroke();
        return;
      }
      case 'animals': {
        // a few animals strolling slowly around their enclosure
        const kinds = p.kinds || ['giraffe', 'elephant', 'zebra'];
        for (let i = 0; i < kinds.length; i++) {
          const ph = T * (0.08 + i * 0.013) + i * 2.1 + BID;
          const u = p.u + Math.cos(ph) * p.ru, v = p.v + Math.sin(ph) * p.rv;
          const [x, y] = P(u, v, 0.5);
          const dir = Math.sin(ph) * p.ru - Math.cos(ph) * p.rv > 0 ? 1 : -1;
          drawAnimal(kinds[i], OX + x, OY + y, dir, T + i);
        }
        return;
      }
      case 'dolphin': {
        // jumps out of the pool every few seconds
        const k = ((T * 0.35 + BID * 0.3) % 1);
        if (k > 0.45) return;
        const f = k / 0.45, a = P(p.u - 0.22, p.v, 0), b2 = P(p.u + 0.22, p.v, 0);
        const x = OX + a[0] + (b2[0] - a[0]) * f, y = OY + a[1] + (b2[1] - a[1]) * f - Math.sin(f * Math.PI) * 14 * ZS;
        ctx.save(); ctx.translate(x, y); ctx.rotate((f - 0.5) * 1.6);
        ctx.fillStyle = C('#7f9bb0'); ctx.beginPath(); ctx.ellipse(0, 0, 5, 1.8, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(-7, -2); ctx.lineTo(-7, 2); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -1.5); ctx.lineTo(1.5, -3.5); ctx.lineTo(2, -1.2); ctx.closePath(); ctx.fill();
        ctx.restore();
        if (f > 0.9 || f < 0.1) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y + 2, 4, 1.5, 0, 0, 7); ctx.stroke(); }
        return;
      }
      case 'carousel': {
        const [x, y] = P(p.u, p.v, (p.z || 0) * ZS);
        const cx = OX + x, cy = OY + y, r = p.r * RX, ry = p.r * RY;
        ctx.fillStyle = C('#e9e2d2'); ctx.beginPath(); ctx.ellipse(cx, cy, r + 2, ry + 1, 0, 0, 7); ctx.fill();
        const cols = ['#e58f7a', '#f6f2ea', '#7ea6c9', '#e8c873', '#b49ad0', '#86b07a'];
        const items = [];
        for (let i = 0; i < 8; i++) {
          const a = T * 0.9 + (i / 8) * Math.PI * 2;
          items.push({ a, x: cx + Math.cos(a) * r * 0.78, y: cy + Math.sin(a) * ry * 0.78, c: cols[i % 6], bob: Math.sin(T * 3 + i) * 1.5 });
        }
        items.sort((q, w) => q.y - w.y);
        for (const it of items) {
          ctx.strokeStyle = C('#d8b14a'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(it.x, it.y - 16 * ZS); ctx.stroke();
          ctx.fillStyle = C(it.c); ctx.beginPath(); ctx.ellipse(it.x, it.y - 6 + it.bob, 3, 1.6, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(it.x + (Math.sin(it.a) > 0 ? -2.6 : 2.6), it.y - 8 + it.bob, 1.2, 0, 7); ctx.fill();
        }
        ctx.fillStyle = C('#f6f2ea'); ctx.fillRect(cx - 1.5, cy - 17 * ZS, 3, 17 * ZS);
        if (env.night > 0.4) lights.push([x + CUR_UVx(), y + CUR_UVy() - 10, 26, '255,210,150', 0.35 * env.night]);
        return;
      }
      case 'coaster': {
        // a closed track: an ellipse with one big hill; a 4-car train runs around it
        const N = 40, pts = [];
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * Math.PI * 2;
          const z = (p.z0 + Math.max(0, Math.sin(a)) * p.h + Math.max(0, Math.sin(a * 2 + 1)) * p.h * 0.3) * ZS;
          const [x, y] = P(p.u + Math.cos(a) * p.ru, p.v + Math.sin(a) * p.rv, z);
          const [gx, gy] = P(p.u + Math.cos(a) * p.ru, p.v + Math.sin(a) * p.rv, 0);
          pts.push([OX + x, OY + y, OX + gx, OY + gy]);
        }
        ctx.strokeStyle = C('#c9c3b6'); ctx.lineWidth = 0.8; ctx.beginPath();
        for (let i = 0; i < N; i += 3) { ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i][2], pts[i][3]); }
        ctx.stroke();
        ctx.strokeStyle = C(p.c || '#d9584a'); ctx.lineWidth = 1.8; ctx.beginPath();
        pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
        const head = (T * 0.12 + BID * 0.1) % 1;
        for (let k = 0; k < 4; k++) {
          const f = (head - k * 0.018 + 1) % 1, i = Math.floor(f * N), q = pts[i];
          ctx.fillStyle = C(['#e8c873', '#7ea6c9', '#e8c873', '#7ea6c9'][k]); roundRect(q[0] - 2.5, q[1] - 3.5, 5, 3.5, 1); ctx.fill();
        }
        return;
      }
      case 'bumper': {
        const [x0, y0] = P(p.u0, p.v0, 0.5);
        const cols = ['#e58f7a', '#7ea6c9', '#e8c873', '#86b07a', '#b49ad0'];
        for (let i = 0; i < 5; i++) {
          const fu = 0.5 + 0.42 * Math.sin(T * (0.5 + i * 0.13) + i * 1.7), fv = 0.5 + 0.42 * Math.cos(T * (0.37 + i * 0.11) + i);
          const [x, y] = P(p.u0 + fu * (p.u1 - p.u0), p.v0 + fv * (p.v1 - p.v0), 0.5);
          ctx.fillStyle = C(cols[i]); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 1.5, 3, 1.8, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = C('#5c6166'); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(OX + x, OY + y - 2); ctx.lineTo(OX + x, OY + y - 9); ctx.stroke();
        }
        void x0; void y0;
        return;
      }
      case 'koi': {
        // koi circling in a pond
        for (let i = 0; i < 4; i++) {
          const a = T * (0.35 + i * 0.07) * (i % 2 ? -1 : 1) + i * 1.7, rr = p.r * (0.45 + 0.4 * hash(BID + i, 3));
          const [x, y] = P(p.u + Math.cos(a) * rr, p.v + Math.sin(a) * rr, 0.4), [x2, y2] = P(p.u + Math.cos(a - 0.25 * (i % 2 ? -1 : 1)) * rr, p.v + Math.sin(a - 0.25 * (i % 2 ? -1 : 1)) * rr, 0.4);
          ctx.strokeStyle = ['#f08a3c', '#f4f1ea', '#e9583f', '#f2b04a'][i]; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(OX + x2, OY + y2); ctx.lineTo(OX + x, OY + y); ctx.stroke(); ctx.lineCap = 'butt';
        }
        return;
      }
      case 'archbridge': {
        // a small red arched footbridge along u
        const pt = (t, dz) => { const [x, y] = P(p.u0 + (p.u1 - p.u0) * t, p.v, (Math.sin(t * Math.PI) * 7 + 1 + dz) * ZS); return [OX + x, OY + y]; };
        for (const [dv, w, c] of [[0, 4.2, C(p.c || '#c4473a', -0.15)], [0, 3, C(p.c || '#c4473a')]]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
          for (let i = 0; i <= 12; i++) { const [x, y] = pt(i / 12, dv); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
        }
        ctx.strokeStyle = C(p.c || '#c4473a', 0.05); ctx.lineWidth = 0.9; ctx.beginPath();
        for (let i = 0; i <= 12; i++) { const [x, y] = pt(i / 12, 4); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        for (let i = 0; i <= 6; i++) { const [x, y] = pt(i / 6, 0), [x2, y2] = pt(i / 6, 4); ctx.moveTo(x, y); ctx.lineTo(x2, y2); }
        ctx.stroke();
        return;
      }
      case 'tulips': case 'sunflowers': {
        // a field in rows; it changes with the seasons
        const sun = p.k === 'sunflowers', rows = 7, cols = 11;
        const col = sun ? null : ['#e5484d', '#f2c14b', '#e98ab0', '#9b6fd0', '#f4f1ea', '#f08a3c', '#e5484d'];
        const bare = SEAS === 3 || (SEAS === 2 && !sun);
        for (let i = 0; i < rows; i++) {
          const v = p.v0 + ((i + 0.5) / rows) * (p.v1 - p.v0);
          const a = P(p.u0, v, 0.3), b = P(p.u1, v, 0.3);
          ctx.strokeStyle = bare ? C('#8f7458') : SEAS === 0 && !sun ? C(col[i]) : C(sun && SEAS === 2 ? '#9a8a52' : '#6f9a55');
          ctx.lineWidth = bare ? 1.2 : 3; ctx.beginPath(); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b[0], OY + b[1]); ctx.stroke();
        }
        if (bare || cam.z < 0.6) return;
        // sunflower heads turn with the sun (east in the morning, west at dusk)
        const hour = LH.state ? (LH.state.time / 60) % 24 : 12, look = Math.max(-1, Math.min(1, (hour - 13) / 6));
        for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
          const u = p.u0 + ((j + 0.5 + (i % 2) * 0.4) / (cols + 0.4)) * (p.u1 - p.u0), v = p.v0 + ((i + 0.5) / rows) * (p.v1 - p.v0);
          const [x, y] = P(u, v, 0), sw = Math.sin(T * 1.6 + i + j * 0.7) * 0.5;
          if (sun) {
            const h = SEAS === 0 ? 4 : 9;
            ctx.strokeStyle = C('#5f8b4a'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x + sw, OY + y - h); ctx.stroke();
            if (SEAS === 0) continue;
            const hx = OX + x + sw + look * 1.2, hy = OY + y - h + (SEAS === 2 ? 1.5 : 0);
            ctx.fillStyle = C(SEAS === 2 ? '#8a6a3a' : '#f2c230'); ctx.beginPath(); ctx.ellipse(hx, hy, 2.1, 1.7, 0, 0, 7); ctx.fill();
            ctx.fillStyle = C('#6b4a2a'); ctx.beginPath(); ctx.arc(hx + look * 0.4, hy, 0.8, 0, 7); ctx.fill();
          } else {
            ctx.strokeStyle = C('#5f8b4a'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x + sw * 0.5, OY + y - 3.5); ctx.stroke();
            if (SEAS !== 0) continue;
            ctx.fillStyle = C(col[i]); ctx.beginPath(); ctx.ellipse(OX + x + sw * 0.5, OY + y - 4.3, 1.1, 1.4, 0, 0, 7); ctx.fill();
          }
        }
        return;
      }
      case 'mazewalkers': {
        // little people wandering the hedge maze along its paths, back and forth
        const pts = p.pts, n = pts.length - 1;
        for (let i = 0; i < (p.n || 3); i++) {
          const k = (T * 0.09 + i * 0.37 + hash(BID, i) * 0.5) % 2, t = (k > 1 ? 2 - k : k) * n, j = Math.min(n - 1, Math.floor(t)), f = t - j;
          const u = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, v = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f;
          const [x, y] = P(u, v, 0);
          ctx.fillStyle = C(['#e58f7a', '#7ea6c9', '#e8c873', '#86b07a'][i % 4], -0.1); ctx.fillRect(OX + x - 1, OY + y - 5, 2, 4.5);
          ctx.fillStyle = C('#e9c9a8'); ctx.beginPath(); ctx.arc(OX + x, OY + y - 6.3, 1.3, 0, 7); ctx.fill();
        }
        return;
      }
      case 'ladder': {
        const a = P(p.u, p.v, 0), b = P(p.u, p.v, p.z * ZS);
        ctx.strokeStyle = C('#8a6a48'); ctx.lineWidth = 0.8; ctx.beginPath();
        ctx.moveTo(OX + a[0] - 1.6, OY + a[1]); ctx.lineTo(OX + b[0] - 1.6, OY + b[1]); ctx.moveTo(OX + a[0] + 1.6, OY + a[1]); ctx.lineTo(OX + b[0] + 1.6, OY + b[1]);
        for (let z = 3; z < p.z; z += 3) { const [x, y] = P(p.u, p.v, z * ZS); ctx.moveTo(OX + x - 1.6, OY + y); ctx.lineTo(OX + x + 1.6, OY + y); }
        ctx.stroke();
        return;
      }
      case 'campfire': {
        const [x, y] = P(p.u, p.v, 0), cx = OX + x, cy = OY + y;
        ctx.fillStyle = C('#9b9488'); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 2.3, 1.1, 0, 7); ctx.fill(); }
        ctx.strokeStyle = C('#6f5a43'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx - 3, cy + 0.6); ctx.lineTo(cx + 3, cy - 0.8); ctx.moveTo(cx - 3, cy - 0.8); ctx.lineTo(cx + 3, cy + 0.6); ctx.stroke();
        const lit = env.night > 0.2 || (LH.state && LH.state.time > 17 * 60);
        if (!lit || env.rain) return;
        for (let i = 0; i < 3; i++) {
          const h = 5 + Math.sin(T * 9 + i * 2) * 1.5 + i, w = 2.2 - i * 0.5;
          ctx.fillStyle = ['#f08a3c', '#f2c14b', '#fff0b8'][i];
          ctx.beginPath(); ctx.moveTo(cx - w, cy - 0.5); ctx.quadraticCurveTo(cx - w * 0.6, cy - h * 0.6, cx + Math.sin(T * 7 + i) * 0.6, cy - h); ctx.quadraticCurveTo(cx + w * 0.6, cy - h * 0.6, cx + w, cy - 0.5); ctx.closePath(); ctx.fill();
        }
        lights.push([x + CUR_UVx(), y - 3 + CUR_UVy(), 34, '255,170,90', 0.6 * Math.max(0.35, env.night)]);
        if (Math.random() < 0.08 && ZS >= 1) emit(cx, cy - 6, 'spark', 0.6);
        return;
      }
      case 'snowcastle': {
        // stands only in winter; the rest of the year a little sign waits for snow
        const winter = SEAS === 3 || SNOW > 0.35 || env.key === 'thumb'; // the build card shows the fort itself
        if (!winter) {
          const [x, y] = P(p.u, p.v, 0);
          ctx.strokeStyle = C('#8a6a48'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y - 9); ctx.stroke();
          ctx.fillStyle = C('#efe5d3'); ctx.fillRect(OX + x - 5, OY + y - 14, 10, 6);
          ctx.fillStyle = C('#7ea6c9'); ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❄', OX + x, OY + y - 9.5);
          return;
        }
        const sn = '#f2f5f6';
        drawBox({ u: p.u - 0.28, v: p.v - 0.28, w: 0.56, d: 0.4, h: 7, c: sn, roof: { t: 'flat', c: '#ffffff' }, nosnow: 1 });
        for (const [du, dv] of [[-0.3, -0.3], [0.26, -0.3], [-0.3, 0.12], [0.26, 0.12]]) drawCyl({ u: p.u + du + 0.02, v: p.v + dv + 0.02, r: 0.08, h: 11, c: sn, topc: '#ffffff' });
        const [fx, fy] = P(p.u + 0.28, p.v - 0.28, 14);
        ctx.strokeStyle = C('#8a6a48'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(OX + fx, OY + fy + 3); ctx.lineTo(OX + fx, OY + fy - 4); ctx.stroke();
        ctx.fillStyle = '#e5484d'; ctx.fillRect(OX + fx, OY + fy - 4, 4, 2.4);
        // an igloo in front
        const [ix, iy] = P(p.u + 0.05, p.v + 0.32, 0);
        ctx.fillStyle = C('#e9eef0'); ctx.beginPath(); ctx.ellipse(OX + ix, OY + iy, 7, 6, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(160,180,190,0.5)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(OX + ix - 6.5, OY + iy - 2.5); ctx.lineTo(OX + ix + 6.5, OY + iy - 2.5); ctx.moveTo(OX + ix - 4.5, OY + iy - 4.6); ctx.lineTo(OX + ix + 4.5, OY + iy - 4.6); ctx.stroke();
        ctx.fillStyle = C('#5d6f86'); ctx.beginPath(); ctx.ellipse(OX + ix + 2, OY + iy, 2, 2.8, 0, Math.PI, 0); ctx.fill();
        return;
      }
      case 'queue': {
        // a short line of customers, shuffling forward now and then
        for (let i = 0; i < (p.n || 3); i++) {
          const [x, y] = P(p.u + (p.du || 0.14) * i, p.v + (p.dv || 0) * i, 0), b = Math.abs(Math.sin(T * 2 + i * 1.3)) * 0.6;
          ctx.fillStyle = C(['#7ea6c9', '#e58f7a', '#86b07a', '#b49ad0'][i % 4], -0.1); ctx.fillRect(OX + x - 1, OY + y - 5 - b, 2, 4.5);
          ctx.fillStyle = C('#e9c9a8'); ctx.beginPath(); ctx.arc(OX + x, OY + y - 6.3 - b, 1.3, 0, 7); ctx.fill();
        }
        return;
      }
      case 'simits': {
        for (let i = 0; i < 5; i++) {
          const [x, y] = P(p.u + (i % 3) * 0.07, p.v + Math.floor(i / 3) * 0.08, p.z * ZS);
          ctx.strokeStyle = C('#b9773f'); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(OX + x, OY + y, 1.9, 1.1, 0, 0, 7); ctx.stroke();
        }
        return;
      }
      case 'bees': {
        if (SEAS === 3 || env.night > 0.4 || env.rain || cam.z < 0.7) return;
        ctx.fillStyle = '#3a3530';
        for (let i = 0; i < 9; i++) {
          const a = T * (1.2 + hash(BID + i, 8)) + i * 2.1, r = p.r * (0.4 + 0.6 * hash(BID + i, 9));
          const [x, y] = P(p.u + Math.cos(a) * r, p.v + Math.sin(a * 1.3) * r, 6 + Math.sin(a * 3) * 3);
          ctx.fillStyle = i % 2 ? '#f2c230' : '#3a3530'; ctx.fillRect(OX + x, OY + y, 1.2, 1.2);
        }
        return;
      }
      case 'cats': {
        // cats from the map's lost-kitten finds, living at the shelter (places.js)
        const n = Math.min(6, (LH.state && LH.state.x && LH.state.x.cats) || 0);
        for (let i = 0; i < n; i++) {
          const k = (T * 0.05 + i * 0.31) % 2, t = k > 1 ? 2 - k : k;
          const u = p.u0 + (p.u1 - p.u0) * (0.1 + 0.8 * ((t + i * 0.27) % 1)), v = p.v0 + (p.v1 - p.v0) * (0.15 + 0.7 * hash(BID + i, 4));
          const [x, y] = P(u, v, 0), c = ['#e0a35c', '#6b6660', '#f1efe6', '#3c3f44', '#c98d70', '#e0a35c'][i];
          ctx.fillStyle = C(c); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 1.6, 2.4, 1.3, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(OX + x + 2.2, OY + y - 2.6, 1.1, 0, 7); ctx.fill();
          ctx.strokeStyle = C(c); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(OX + x - 2.2, OY + y - 1.8); ctx.quadraticCurveTo(OX + x - 4, OY + y - 4 + Math.sin(T * 4 + i) * 0.8, OX + x - 3, OY + y - 5); ctx.stroke();
        }
        return;
      }
      case 'lifetree': {
        // the Tree of Life: roots, a broad trunk and a crown that follows the seasons; lanterns glow at night
        const [x, y] = P(p.u, p.v, 0), cx = OX + x, cy = OY + y, s = ZS;
        ctx.strokeStyle = C('#7a5a3e'); ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(cx, cy - 2 * s); ctx.quadraticCurveTo(cx + Math.cos(a) * 14 * s, cy + Math.sin(a) * 4 * s - 2 * s, cx + Math.cos(a) * 26 * s, cy + Math.sin(a) * 11 * s); ctx.stroke(); }
        ctx.fillStyle = C('#7a5a3e'); ctx.beginPath(); ctx.moveTo(cx - 9 * s, cy); ctx.quadraticCurveTo(cx - 5 * s, cy - 30 * s, cx - 6 * s, cy - 52 * s); ctx.lineTo(cx + 6 * s, cy - 52 * s); ctx.quadraticCurveTo(cx + 5 * s, cy - 30 * s, cx + 9 * s, cy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C('#5f4530'); ctx.fillRect(cx + 1 * s, cy - 50 * s, 4 * s, 48 * s);
        ctx.lineWidth = 3.4 * s; ctx.strokeStyle = C('#7a5a3e');
        const br = [[-1, -48, -30, -66], [1, -48, 30, -64], [0, -50, -8, -82], [0, -50, 12, -80]];
        for (const [x0, y0, x1, y1] of br) { ctx.beginPath(); ctx.moveTo(cx + x0 * s, cy + y0 * s); ctx.quadraticCurveTo(cx + x1 * 0.4 * s, cy + (y0 + y1) * 0.55 * s, cx + x1 * s, cy + y1 * s); ctx.stroke(); }
        ctx.lineCap = 'butt';
        const bare = SEAS === 3;
        const pal = SEAS === 0 ? ['#e9a9bf', '#f4cbd6', '#d98aa6'] : SEAS === 2 ? ['#e0a04a', '#eec070', '#c9733a'] : ['#6f9e5c', '#8dbb72', '#5a8a4c'];
        const blobs = [[-30, -70, 20], [30, -68, 20], [-10, -86, 22], [14, -88, 22], [0, -72, 24], [-38, -60, 13], [40, -58, 13], [2, -102, 15]];
        if (!bare) for (let k = 0; k < 3; k++) for (const [bx, by, r] of blobs) {
          const sway = Math.sin(T * 0.8 + bx * 0.05) * 1.2;
          ctx.fillStyle = C(pal[k]); ctx.beginPath(); ctx.arc(cx + (bx + sway + (k - 1) * 3) * s, cy + (by - k * 3) * s, r * (1 - k * 0.25) * s, 0, 7); ctx.fill();
        }
        else { ctx.strokeStyle = C('#7a5a3e'); ctx.lineWidth = 1.2 * s; for (const [bx, by] of blobs) { ctx.beginPath(); ctx.moveTo(cx + bx * 0.5 * s, cy + (by + 14) * s); ctx.lineTo(cx + bx * s, cy + by * s); ctx.stroke(); } }
        // lanterns in the crown; in winter strings of lights on the bare branches
        const glow = env.night > 0.25;
        for (let i = 0; i < 14; i++) {
          const [bx, by] = blobs[i % blobs.length], lx = cx + (bx + (hash(i, 31) - 0.5) * 26) * s, ly = cy + (by + (hash(i, 32) - 0.3) * 16) * s;
          ctx.fillStyle = glow ? (i % 3 ? '#ffe6a0' : '#fff6d8') : C('#f3e2b0'); ctx.beginPath(); ctx.arc(lx, ly, (glow ? 1.6 : 1.1) * s, 0, 7); ctx.fill();
          if (glow && i % 2 === 0) lights.push([lx - OX + CUR_UVx(), ly - OY + CUR_UVy(), 26, '255,220,150', 0.4 * env.night]);
        }
        // a swing on the low branch
        const [sx, sy] = [cx - 28 * s, cy - 63 * s], sw = Math.sin(T * 1.4) * 3 * s;
        ctx.strokeStyle = C('#d9cfb8'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + sw - 2 * s, sy + 34 * s); ctx.moveTo(sx + 4 * s, sy); ctx.lineTo(sx + sw + 2 * s, sy + 34 * s); ctx.stroke();
        ctx.fillStyle = C('#8a6a48'); ctx.fillRect(sx + sw - 3 * s, sy + 34 * s, 6 * s, 1.6 * s);
        return;
      }
      case 'ticker': {
        // stock exchange screen: green when the market is up today, red when it is down (places.js)
        const up = LH.places ? LH.places.stockToday() >= 1 : true;
        const a = P(p.u0, p.v, p.z * ZS), b = P(p.u1, p.v, p.z * ZS);
        ctx.fillStyle = '#1f2326'; ctx.beginPath(); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b[0], OY + b[1]); ctx.lineTo(OX + b[0], OY + b[1] - 5); ctx.lineTo(OX + a[0], OY + a[1] - 5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = up ? '#5fd08a' : '#e5604f'; ctx.lineWidth = 0.9; ctx.beginPath();
        for (let i = 0; i <= 10; i++) { const t = i / 10, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - 2.5 + Math.sin(i * 1.7 + T * 2) * 1.4 + (up ? -t : t) * 1.2; if (i) ctx.lineTo(OX + x, OY + y); else ctx.moveTo(OX + x, OY + y); }
        ctx.stroke();
        if (env.night > 0.3) lights.push([(a[0] + b[0]) / 2 + CUR_UVx(), (a[1] + b[1]) / 2 - 3 + CUR_UVy(), 14, up ? '95,208,138' : '229,96,79', 0.35 * env.night]);
        return;
      }
      case 'wwheel': {
        // a water wheel in the plane facing +u: paddles turn with the stream
        const c0 = P(p.u, p.v, p.z * ZS), R0 = p.r, rz = p.r * 36 * ZS, a0 = -T * 0.9;
        const pt = (a, k) => { const q = P(p.u, p.v + Math.cos(a) * R0 * k, (p.z * ZS) + Math.sin(a) * rz * k); return [OX + q[0], OY + q[1]]; };
        ctx.strokeStyle = C('#6f5a43'); ctx.lineWidth = 1.6 * ZS;
        ctx.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = pt((i / 24) * Math.PI * 2, 1); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        ctx.lineWidth = 0.9 * ZS; ctx.beginPath();
        for (let i = 0; i < 8; i++) { const a = a0 + (i / 8) * Math.PI * 2, [x, y] = pt(a, 1); ctx.moveTo(OX + c0[0], OY + c0[1]); ctx.lineTo(x, y); }
        ctx.stroke();
        ctx.fillStyle = C('#8a6a48');
        for (let i = 0; i < 8; i++) { const a = a0 + (i / 8) * Math.PI * 2, [x, y] = pt(a, 1.08); ctx.fillRect(x - 1.6 * ZS, y - 1.2 * ZS, 3.2 * ZS, 2.4 * ZS); }
        if (SNOW < 0.5) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; const [x, y] = pt(-Math.PI * 0.5, 1); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + Math.sin(T * 6 + i * 2) * 3, y + 1 + i * 0.8, 0.9, 0, 7); ctx.fill(); } }
        return;
      }
      case 'wheel': {
        const [x, y] = P(p.u, p.v, p.z * ZS);
        const cx = OX + x, cy = OY + y, r = p.r * ZS;
        ctx.strokeStyle = C('#b9b4ab'); ctx.lineWidth = 2; ctx.beginPath();
        const [gx, gy] = P(p.u - 0.4, p.v + 0.4, 0), [hx, hy] = P(p.u + 0.4, p.v - 0.4, 0);
        ctx.moveTo(OX + gx, OY + gy); ctx.lineTo(cx, cy); ctx.lineTo(OX + hx, OY + hy); ctx.stroke();
        ctx.strokeStyle = C('#e9e4d8'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.8, r, 0, 0, 7); ctx.stroke();
        const a0 = T * 0.25;
        ctx.lineWidth = 0.7; ctx.beginPath();
        for (let i = 0; i < 12; i++) { const a = a0 + (i / 12) * Math.PI * 2; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r); }
        ctx.stroke();
        const cc = ['#e58f7a', '#7ea6c9', '#e8c873', '#86b07a', '#b49ad0', '#e9b7c4'];
        for (let i = 0; i < 12; i++) {
          const a = a0 + (i / 12) * Math.PI * 2, px = cx + Math.cos(a) * r * 0.8, py = cy + Math.sin(a) * r;
          ctx.fillStyle = C(cc[i % 6]); ctx.fillRect(px - 2.5, py, 5, 4);
          if (env.night > 0.4) { ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.arc(px, py, 1, 0, 7); ctx.fill(); }
        }
        if (env.night > 0.4) lights.push([x + CUR_UVx(), y + CUR_UVy(), r * 1.4, '255,200,150', 0.3 * env.night]);
        return;
      }
    }
  }

  // small zoo animals seen from the side, facing `dir` (1 right, -1 left)
  function drawAnimal(kind, x, y, dir, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    const step = Math.sin(t * 4) * 0.6;
    const leg = (c, xs, h) => { ctx.strokeStyle = C(c); ctx.lineWidth = 0.9; ctx.beginPath(); for (const lx of xs) { ctx.moveTo(lx, -h); ctx.lineTo(lx + step * (lx > 0 ? 1 : -1), 0); } ctx.stroke(); };
    if (kind === 'giraffe') {
      leg('#c99a4a', [-2, 2], 6);
      ctx.fillStyle = C('#e2b55c'); ctx.beginPath(); ctx.ellipse(0, -7, 3.6, 2, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#e2b55c'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(2.5, -8); ctx.lineTo(4.5, -16); ctx.stroke();
      ctx.fillStyle = C('#e2b55c'); ctx.beginPath(); ctx.ellipse(5.3, -16.4, 1.6, 0.9, 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = C('#a8743a'); for (const [sx, sy] of [[-1.5, -7.5], [1, -6.5], [-0.2, -8.3]]) { ctx.beginPath(); ctx.arc(sx, sy, 0.6, 0, 7); ctx.fill(); }
    } else if (kind === 'elephant') {
      leg('#8f9498', [-2.5, -0.8, 1.5, 3], 4);
      ctx.fillStyle = C('#a3a8ac'); ctx.beginPath(); ctx.ellipse(0, -6, 5, 3.2, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4.8, -7, 2.2, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#a3a8ac'); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(6.5, -6.5); ctx.quadraticCurveTo(7.5, -3, 6.8, -1.5); ctx.stroke();
      ctx.fillStyle = C('#959a9e'); ctx.beginPath(); ctx.ellipse(3.6, -7, 1.3, 1.8, 0, 0, 7); ctx.fill();
    } else if (kind === 'zebra') {
      leg('#3b3d40', [-2, 2], 4);
      ctx.fillStyle = C('#f2f0ea'); ctx.beginPath(); ctx.ellipse(0, -5.5, 3.6, 1.9, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4, -7.3, 1.4, 1, -0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#3b3d40'); ctx.lineWidth = 0.6; ctx.beginPath(); for (const sx of [-2, -0.6, 0.8, 2.2]) { ctx.moveTo(sx, -7.2); ctx.lineTo(sx + 0.4, -4); } ctx.stroke();
    } else if (kind === 'lion') {
      leg('#c58b46', [-2, 2], 3);
      ctx.fillStyle = C('#d9a55b'); ctx.beginPath(); ctx.ellipse(0, -4.5, 3.6, 1.8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#a8672f'); ctx.beginPath(); ctx.arc(3.6, -5.8, 2.2, 0, 7); ctx.fill();
      ctx.fillStyle = C('#d9a55b'); ctx.beginPath(); ctx.arc(4, -5.8, 1.2, 0, 7); ctx.fill();
    } else if (kind === 'penguin') {
      ctx.fillStyle = C('#2f3236'); ctx.beginPath(); ctx.ellipse(0, -3.2, 1.6, 2.8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#f6f4ef'); ctx.beginPath(); ctx.ellipse(0.6, -2.8, 0.9, 2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#e8a23a'); ctx.fillRect(1.2, -5.2, 1.2, 0.6);
    } else if (kind === 'flamingo') {
      ctx.strokeStyle = C('#e48aa0'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = C('#ef9db0'); ctx.beginPath(); ctx.ellipse(0, -5, 2.2, 1.3, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C('#ef9db0'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(1.5, -5.5); ctx.quadraticCurveTo(3, -9, 2.2, -9.5); ctx.stroke();
    }
    ctx.restore();
  }
  // street lamp: pole, curved arm, hood and a warm bulb. `on` 0..1 (lamps switch on one by one at dusk).
  // `pool` asks for a ground light pool in the glow pass (road lamps draw theirs on the ground layer instead).
  function lampOn(seed) { return Math.max(0, Math.min(1, (env.night - 0.28 - seed * 0.22) / 0.08)); }
  function drawLampAt(x, y, h, wx, wy, on, pool) {
    if (on === undefined) on = lampOn(0.5);
    const pole = C('#3f4a45'), dk = C('#2f3833');
    ctx.fillStyle = 'rgba(40,50,35,0.18)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 0.3, 2.6, 1.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = dk; ctx.beginPath(); ctx.moveTo(x - 1.8, y); ctx.lineTo(x - 1.2, y - 3.2); ctx.lineTo(x + 1.2, y - 3.2); ctx.lineTo(x + 1.8, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pole; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y - 3); ctx.lineTo(x, y - h + 3.4); ctx.stroke();
    ctx.fillStyle = dk; ctx.fillRect(x - 1.1, y - h * 0.55, 2.2, 0.9);
    const ly = y - h + 1.2;
    ctx.fillStyle = dk; ctx.fillRect(x - 1.6, ly + 1.8, 3.2, 0.9);
    ctx.fillStyle = on > 0 ? `rgba(255,232,170,${0.55 + 0.45 * on})` : C('#e7e0cc'); ctx.beginPath(); ctx.moveTo(x - 1.7, ly + 1.8); ctx.lineTo(x - 2.2, ly - 2.4); ctx.lineTo(x + 2.2, ly - 2.4); ctx.lineTo(x + 1.7, ly + 1.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = dk; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x, ly + 1.8); ctx.lineTo(x, ly - 2.4); ctx.stroke();
    ctx.fillStyle = dk; ctx.beginPath(); ctx.moveTo(x - 2.9, ly - 2.3); ctx.lineTo(x, ly - 4.6); ctx.lineTo(x + 2.9, ly - 2.3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, ly - 5.1, 0.7, 0, 7); ctx.fill();
    if (on > 0) {
      lights.push([wx, wy - h + 1, 0, '255,205,130', 0.15 * on, 2, h]);
      lights.push([wx, wy - h + 1, 7, '255,236,190', 0.8 * on]);
      lights.push([wx, wy - h + 1, 24, '255,196,120', 0.17 * on]);
      if (pool) lights.push([wx, wy + 3, 30, '255,190,110', 0.3 * on, 1]);
    }
  }
  // warm light pools on the ground under road lamps, drawn before buildings and cars so they sit underneath
  function drawLampPools(lamps) {
    if (env.night < 0.25 || !lamps.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of lamps) {
      const on = lampOn(Wd().hash(l.x, l.y, 11)); if (!on) continue;
      const [x, y] = P(l.x + 0.12, l.y + 0.12, 0);
      poolAt(x + 4, y + 5, 46, '255,180,95', 0.52 * on);
    }
    ctx.restore();
  }
  // A glow is a soft round gradient. Making a new gradient for each light every frame was the slow part of the night
  // (several hundred lights with the cars' headlamps): each colour's glow is drawn once into a small picture and
  // stamped with drawImage, its strength set by globalAlpha. The stops are the same, scaled by the light's alpha.
  const glowPics = new Map();
  function glowPic(c, pool) {
    const k = (pool ? 'p' : 'g') + c;
    let cv = glowPics.get(k);
    if (cv) return cv;
    const S = 128, h = S / 2;
    cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g2 = cv.getContext('2d'), g = g2.createRadialGradient(h, h, 0, h, h, h);
    if (pool) { g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(0.35, `rgba(${c},0.62)`); g.addColorStop(0.7, `rgba(${c},0.18)`); g.addColorStop(1, `rgba(${c},0)`); }
    else { g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(0.3, `rgba(${c},0.45)`); g.addColorStop(1, `rgba(${c},0)`); }
    g2.fillStyle = g; g2.fillRect(0, 0, S, S);
    if (glowPics.size > 200) glowPics.clear();
    glowPics.set(k, cv);
    return cv;
  }
  // inside a save()/restore() with 'lighter' (the callers): leaves globalAlpha as it found it
  function poolAt(x, y, r, c, a) {
    const ga = ctx.globalAlpha;
    ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowPic(c, 1), x - r, y - r * 0.5, r * 2, r);
    ctx.globalAlpha = ga;
  }

  let LIFT = 0;
  // dir: 0 along +u, 1 along +v, 2 along -u, 3 along -v. A low body, a glass cabin and wheels; vans and taxis mixed in
  function drawCar(u, v, dir, color, parked) {
    const along = dir % 2 === 0, hsh = [...String(color)].reduce((a, ch) => a + ch.charCodeAt(0), 0), kind = /e8b84a|f0c24a|e5b53a/i.test(color) ? 'taxi' : hsh % 5 === 0 ? 'van' : 'car';
    const L = kind === 'van' ? 0.3 : 0.27, Wc = 0.135, w = along ? L : Wc, d = along ? Wc : L;
    ctx.fillStyle = 'rgba(30,40,30,0.16)'; { const [sx, sy] = P(u, v, 0); ctx.beginPath(); ctx.ellipse(OX + sx + 1, OY + sy + 0.6, along ? 8 : 6, 3.4, 0, 0, 7); ctx.fill(); }
    if (kind === 'van') {
      drawBox({ u: u - w / 2, v: v - d / 2, w, d, h: 6.4, z: 0.8, c: color, roof: { t: 'flat', c: color }, nosnow: 1 });
      const fx = [1, 0, -1, 0][dir], fy = [0, 1, 0, -1][dir], gw = along ? 0.02 : Wc * 0.8, gd = along ? Wc * 0.8 : 0.02;
      if (dir < 2) drawBox({ u: u + fx * (L / 2 - 0.01) - gw / 2, v: v + fy * (L / 2 - 0.01) - gd / 2, w: gw, d: gd, h: 2.2, z: 4, c: '#9fbccc', roof: { t: 'flat', c: '#9fbccc' }, nosnow: 1 });
    } else {
      drawBox({ u: u - w / 2, v: v - d / 2, w, d, h: 2.8, z: 0.8, c: color, roof: { t: 'flat', c: color }, nosnow: 1 });
      const w2 = along ? L * 0.52 : Wc * 0.82, d2 = along ? Wc * 0.82 : L * 0.52, sh = 0.02 * ([-1, -1, 1, 1][dir]);
      drawBox({ u: u - w2 / 2 + (along ? sh : 0), v: v - d2 / 2 + (along ? 0 : sh), w: w2, d: d2, h: 2.3, z: 3.6, c: '#9fbccc', roof: { t: 'flat', c: color }, nosnow: 1 });
      if (kind === 'taxi') drawBox({ u: u - 0.03, v: v - 0.02, w: 0.06, d: 0.04, h: 1.2, z: 5.9, c: '#2f3a44', roof: { t: 'flat', c: '#fff4c4' }, nosnow: 1 });
    }
    const s2 = along ? [[-L * 0.3, Wc / 2], [L * 0.3, Wc / 2]] : [[Wc / 2, -L * 0.3], [Wc / 2, L * 0.3]];
    for (const [du, dv] of s2) { const [wx, wy] = P(u + du, v + dv, 1); ctx.fillStyle = '#26292b'; ctx.beginPath(); ctx.ellipse(OX + wx, OY + wy, 1.7, 1.5, 0, 0, 7); ctx.fill(); if (FAR) continue; ctx.fillStyle = '#b8bcbf'; ctx.beginPath(); ctx.ellipse(OX + wx, OY + wy, 0.7, 0.6, 0, 0, 7); ctx.fill(); }
    const fx = [L / 2, 0, -L / 2, 0][dir], fy = [0, L / 2, 0, -L / 2][dir];
    if (dir === 0 || dir === 1) { const [hx, hy] = P(u + fx + (along ? 0.004 : Wc * 0.3), v + fy + (along ? Wc * 0.3 : 0.004), 2.2); ctx.fillStyle = env.night > 0.3 ? '#fff2c4' : '#f8f4e6'; ctx.fillRect(OX + hx - 1, OY + hy - 0.6, 2, 1.1); }
    else { const [hx, hy] = P(u - fx + (along ? 0.004 : Wc * 0.3), v - fy + (along ? Wc * 0.3 : 0.004), 2.2); ctx.fillStyle = '#e0503f'; ctx.fillRect(OX + hx - 1, OY + hy - 0.6, 2, 1.1); }
    if (!parked && env.night > 0.35) { const [x, y] = P(u + fx, v + fy, 2 + LIFT); lights.push([x, y, 14, '255,240,200', 0.45 * env.night]); }
  }

  // ---------- buildings ------------------------------------------------------
  const artCache = new Map();
  function artOf(id, lv) {
    const k = id + lv;
    let a = artCache.get(k);
    if (!a) { a = LH.artFor(id, lv); artCache.set(k, a); }
    return a;
  }
  // small street furniture stands on the kerb of a neighbouring road, not in the middle of its tile
  const KERB = new Set(['bench', 'lamp', 'glasslamp', 'flagpole', 'supflag']);
  const KERB_D = 0.34, kerbCache = new Map();
  R.KERB = KERB;
  function kerbSide(x, y) { // the two sides that face the camera first
    if (roadAt(x, y + 1)) return 'v+'; if (roadAt(x + 1, y)) return 'u+'; if (roadAt(x, y - 1)) return 'v-'; if (roadAt(x - 1, y)) return 'u-'; return null;
  }
  // sh: a shift along the kerb, so a lamp and a bench on the same tile stand side by side
  function kerbOff(side, sh) {
    let du = side === 'u+' ? KERB_D : side === 'u-' ? -KERB_D : 0, dv = side === 'v+' ? KERB_D : side === 'v-' ? -KERB_D : 0;
    if (sh) { if (side === 'u+' || side === 'u-') dv += sh; else du += sh; }
    return [du, dv];
  }
  function pairShift(b) {
    const st = LH.state, G = LH.game;
    if (!st || !G || !G.subAt || !KERB.has(b.id)) return 0;
    if (R.ghost && b.uid === 7) { const o = G.at(b.x, b.y); return o && !LH.DEFS[o.id].road && G.pairable(o.id, b.id) ? 0.2 : 0; } // the ghost of the second item
    if (st.byUid.get(b.uid) !== b) return 0;
    if (b.sub) return roadAt(b.x, b.y) ? 0 : 0.2; // on a street's pavement it stands alone
    return G.subAt(b.x, b.y) ? -0.2 : 0;
  }
  // a lamp or a bench standing on the pavement of a street tile (game.js: b.sub on a road, b.ks the kerb it chose).
  // It sits in the pavement band, 0.11 in from the tile edge, and faces the road like one beside it does.
  const KERB_RD = 0.41, OPP = { 'u+': 'u-', 'u-': 'u+', 'v+': 'v-', 'v-': 'v+' };
  function roadKerb(b) {
    const G = LH.game;
    if (!G || !G.kerbItem || !G.kerbItem(b.id)) return null;
    const host = roadAt(b.x, b.y);
    if (!host || host === b || !G.kerbHost(host.id)) return null;
    const ghost = R.ghost && b.uid === 7;
    if (!ghost && !b.sub) return null;
    // a lamp and a bench side by side: the second one (sub 2, or a ghost joining one) stands on the first one's kerb
    const s1 = G.subAt(b.x, b.y), s2 = G.sub2At && G.sub2At(b.x, b.y);
    const second = ghost ? !!(s1 && G.kerbItem(s1.id)) : b.sub === 2;
    const first = s1 && s1 !== b && second ? roadKerb(s1) : null;
    const fs = G.kerbSides(b.x, b.y);
    // a road built next to it later can take its kerb: then it moves to a kerb that is still free
    const side = first ? first.side : (b.ks && fs.includes(b.ks) ? b.ks : ghost ? G.kerbPick(b.x, b.y, null) : fs[0] || b.ks) || 'v+';
    let du = side === 'u+' ? KERB_RD : side === 'u-' ? -KERB_RD : 0, dv = side === 'v+' ? KERB_RD : side === 'v-' ? -KERB_RD : 0;
    // along the kerb: alone in the middle, a pair 0.2 apart each way; on an avenue clear of its mid-kerb tree
    const pairOf = second ? 2 : !ghost && s2 ? 1 : 0;
    const al = host.id === 'avenue' ? (pairOf === 1 ? -0.26 : 0.26) : pairOf === 1 ? -0.2 : pairOf === 2 ? 0.2 : 0;
    if (side[0] === 'u') dv += al; else du += al;
    return { side, du, dv, dir: OPP[side] };
  }
  R.roadKerb = roadKerb;
  // a bus stop on a road tile: a small shelter on the kerb that faces away from the road, the back edges first
  function stopSide(x, y) {
    for (const [sd, dx, dy] of [['v-', 0, -1], ['u-', -1, 0], ['v+', 0, 1], ['u+', 1, 0]]) if (!roadAt(x + dx, y + dy)) return sd;
    return 'v-';
  }
  const stopCache = new Map();
  function roadStopParts(side) {
    let out = stopCache.get(side);
    if (out) return out;
    const K = LH.ART_KIT, alongU = side[0] === 'v', far = side[1] === '+';
    // a: along the kerb, o: in from the tile edge; L along, D deep
    const bx = (a, o, L, D, h, c, opt) => {
      const oo = far ? 1 - o - D : o;
      return alongU ? K.box(a, oo, L, D, h, c, opt) : K.box(oo, a, D, L, h, c, opt);
    };
    const panel = bx(0.24, 0.03, 0.46, 0.03, 10, '#b9d3df');
    const seat = bx(0.3, 0.07, 0.32, 0.06, 2.4, '#b38b62', { roof: { t: 'flat', c: '#c49a6c' } });
    const posts = [bx(0.24, 0.15, 0.03, 0.03, 10, '#4f6178'), bx(0.67, 0.15, 0.03, 0.03, 10, '#4f6178')];
    const roof = bx(0.2, 0.01, 0.54, 0.2, 1.6, '#2f6fae', { z: 10, roof: { t: 'flat', c: '#3d82c4' } });
    const pole = bx(0.8, 0.14, 0.025, 0.025, 17, '#4f6178');
    const sign = bx(0.77, 0.13, 0.08, 0.045, 5, '#e8b84a', { z: 13, roof: { t: 'flat', c: '#f0cc6a' } });
    const pad = alongU ? K.rect(0.18, far ? 0.76 : 0, 0.7, 0.24, '#cfc8ba') : K.rect(far ? 0.76 : 0, 0.18, 0.24, 0.7, '#cfc8ba');
    out = far ? [pad, ...posts, seat, panel, roof, pole, sign] : [pad, panel, seat, ...posts, roof, pole, sign];
    stopCache.set(side, out);
    return out;
  }
  R.roadStopSide = stopSide;
  R.pickPair = function (a, c, sx, sy) {
    if (LH.DEFS[a.id].road) { // a lamp or a bench on a street: the street has nothing to show; of two, the nearer
      const c2 = LH.game.sub2At && LH.game.sub2At(a.x, a.y);
      if (!c2) return c;
      const dk = (b) => { const k = roadKerb(b); if (!k) return 1e9; const [x, y] = R.tileToScreen(a.x + 0.5 + k.du, a.y + 0.5 + k.dv, 6); return Math.hypot(x - sx, y - sy); };
      return dk(c2) < dk(c) ? c2 : c;
    }
    const side = kerbSide(a.x, a.y), d = (b) => { const [du, dv] = kerbOff(side, pairShift(b)); const [x, y] = R.tileToScreen(a.x + 0.5 + du, a.y + 0.5 + dv, 6); return Math.hypot(x - sx, y - sy); };
    return d(c) < d(a) ? c : a;
  };
  function kerbParts(key, parts, side, sh) {
    const [du, dv] = kerbOff(side, sh);
    return shiftParts(key + side + (sh || ''), parts, side, du, dv);
  }
  function shiftParts(k, parts, side, du, dv) {
    let out = kerbCache.get(k);
    if (out) return out;
    out = parts.map((p) => {
      const q = Object.assign({}, p, side ? { dir: side } : {});
      if (q.u != null) q.u += du; if (q.v != null) q.v += dv;
      if (q.pts) q.pts = q.pts.map((pt) => [pt[0] + du, pt[1] + dv]);
      if (q.u0 != null) { q.u0 += du; q.u1 += du; q.v0 += dv; q.v1 += dv; }
      return q;
    });
    kerbCache.set(k, out);
    return out;
  }
  // ---------- buildings that face their road, rows of houses that join up, corner shops ----------
  const FACED = new Set(['homes', 'shops', 'services']);
  const ROWS = new Set(['townhouse', 'apartment']);
  const SIMPLE = new Set(['box', 'flat', 'tree', 'cyl', 'umb', 'crate', 'figure', 'disc', 'path']);
  const CORNER_C = ['#c96a5b', '#5d7b5f', '#3f78b8', '#d59a3a', '#8a5a48'];
  const AWN_C = ['#e58f7a', '#5d7b5f', '#3f78b8', '#d59a3a', '#c96a5b', '#7e6aa8', '#2f8f83'];
  const NEON_IDS = new Set(['cinema', 'restaurant', 'mall', 'hotel', 'icecream', 'beachbar']);
  const NEON_C = [['#ff6fa8', '255,111,168'], ['#5fe1e8', '95,225,232'], ['#c6f36a', '198,243,106'], ['#ffc85f', '255,200,95']];
  const SKIN = ['#f0cfb0', '#e2b58f', '#c99a74', '#8d5f45'];
  let FRN = 0;
  function edgeRoad(x0, y0, dx, dy, n) { for (let i = 0; i < n; i++) if (roadAt(x0 + dx * i, y0 + dy * i)) return true; return false; }
  // a bus stop turns its pavement, shelter and sign to whichever side the road is on: +v (as drawn), +u, -v or -u
  const facingCache = new Map();
  function stopFacing(b, parts) {
    const x = b.x, y = b.y;
    const side = roadAt(x, y + 1) ? 'v' : roadAt(x + 1, y) ? 'u' : roadAt(x, y - 1) ? 'mv' : roadAt(x - 1, y) ? 'mu' : 'v';
    if (side === 'v') return parts;
    const key = side + ':' + (b.lv || 0);
    let out = facingCache.get(key); if (out && out.src === parts) return out.parts;
    const sw = side === 'u' || side === 'mu';
    // a point (u, v) and a box (u, v, w, d) in the unit plot, moved to the new side
    const pt = (u, v) => side === 'u' ? [v, u] : side === 'mv' ? [u, 1 - v] : [1 - v, u];
    const bx = (q) => { const [u0, v0] = pt(q.u, q.v), [u1, v1] = pt(q.u + q.w, q.v + q.d); return { u: Math.min(u0, u1), v: Math.min(v0, v1), w: Math.abs(u1 - u0), d: Math.abs(v1 - v0) }; };
    const res = parts.map((q) => {
      const n = Object.assign({}, q);
      if (q.k === 'box') { Object.assign(n, bx(q)); if (sw) n.fu = 1; }
      else if (q.k === 'bus') { const L = q.al ? [0.16, 0.62] : [0.62, 0.16]; Object.assign(n, bx({ u: q.u, v: q.v, w: L[0], d: L[1] })); n.al = sw ? !q.al : q.al; delete n.w; delete n.d; }
      else if (q.pts) n.pts = q.pts.map((p) => pt(p[0], p[1]));
      else if (q.u != null && q.v != null) [n.u, n.v] = pt(q.u, q.v);
      return n;
    });
    let fin = res;
    if (side === 'mv' || side === 'mu') { // the road is behind: draw far things first (ground, then by depth), raised roofs last
      const cen = (q) => (q.u || 0) + (q.v || 0) + (q.w || (q.k === 'bus' ? (q.al ? 0.16 : 0.62) : 0)) / 2 + (q.d || (q.k === 'bus' ? (q.al ? 0.62 : 0.16) : 0)) / 2;
      const flat = res.filter((q) => q.pts), up = res.filter((q) => !q.pts);
      fin = [...flat, ...up.filter((q) => !q.z).sort((a, b) => cen(a) - cen(b)), ...up.filter((q) => q.z).sort((a, b) => cen(a) - cen(b))];
    }
    facingCache.set(key, { src: parts, parts: fin });
    return fin;
  }
  // which front face looks at a road: 'v' (+v, the default), 'u' (+u) or 'n' (the road is behind)
  function faceOnly(b, s) {
    const x = b.x, y = b.y;
    const vp = edgeRoad(x, y + s, 1, 0, s), up = edgeRoad(x + s, y, 0, 1, s);
    return { vp, up, face: vp ? 'v' : up ? 'u' : edgeRoad(x, y - 1, 1, 0, s) || edgeRoad(x - 1, y, 0, 1, s) ? 'n' : 'v' };
  }
  function faceInfo(b, def) {
    if (b._fi && FRN - b._fiT < 45) return b._fi;
    const s = def.size || 1, f = faceOnly(b, s);
    let row = 0;
    if (ROWS.has(b.id) && f.face !== 'n') {
      // join walls with a row neighbour that faces the same way, along the street
      const same = (xx, yy) => { const o = LH.game.at(xx, yy); return !!(o && o !== b && ROWS.has(o.id) && o.x === xx && o.y === yy && !(o.bt > 0) && faceOnly(o, 1).face === f.face); };
      if (f.face === 'v') { if (same(b.x + 1, b.y)) row |= 1; if (same(b.x - 1, b.y)) row |= 2; }
      else { if (same(b.x, b.y + 1)) row |= 4; if (same(b.x, b.y - 1)) row |= 8; }
    }
    b._fi = { face: f.face, row, corner: ROWS.has(b.id) && f.vp && f.up ? 1 + Math.floor(hash(b.x * 7 + b.y, 31) * CORNER_C.length) : 0 };
    b._fiT = FRN;
    return b._fi;
  }
  const xfCache = new Map();
  function xformParts(id, lv, parts, fi, s) {
    const key = id + ':' + lv + ':' + fi.face + fi.row + ':' + fi.corner;
    let out = xfCache.get(key);
    if (out) return out;
    out = parts;
    if (fi.face === 'u') {
      const simple = parts.every((q) => SIMPLE.has(q.k));
      out = out.map((q) => {
        if (!simple) return q.k === 'box' ? Object.assign({}, q, { fu: 1 }) : q;
        const n = Object.assign({}, q);
        if (q.k === 'box') {
          n.u = q.v; n.v = q.u; n.w = q.d; n.d = q.w; n.fu = 1;
          if (q.roof && (q.roof.t === 'gable' || q.roof.t === 'gablev')) n.roof = Object.assign({}, q.roof, { t: q.roof.t === 'gable' ? 'gablev' : 'gable' });
        } else if (q.pts) n.pts = q.pts.map((pt) => [pt[1], pt[0]]);
        else if (q.u != null) { n.u = q.v; n.v = q.u; }
        return n;
      });
    } else if (fi.face === 'n') out = out.map((q) => (q.k === 'box' && (q.door || q.garage || q.rollers) ? Object.assign({}, q, { nodoor: 1 }) : q));
    if (fi.row || fi.corner) {
      const base = out.filter((q) => q.k === 'box' && !q.z && q.h > 8);
      const minU = Math.min(...base.map((q) => q.u)), maxU = Math.max(...base.map((q) => q.u + q.w));
      const minV = Math.min(...base.map((q) => q.v)), maxV = Math.max(...base.map((q) => q.v + q.d));
      let big = null;
      for (const q of base) if (!big || q.u + q.w + q.v + q.d > big.u + big.w + big.v + big.d + 0.01) big = q; // the one at the street corner
      out = out.map((q) => {
        if (!base.includes(q)) return q;
        const n = Object.assign({}, q);
        if (fi.row & 1 && q.u + q.w >= maxU - 0.01) n.w = s - q.u;
        if (fi.row & 2 && q.u <= minU + 0.01) { n.w += n.u; n.u = 0; }
        if (fi.row & 4 && q.v + q.d >= maxV - 0.01) n.d = s - q.v;
        if (fi.row & 8 && q.v <= minV + 0.01) { n.d += n.v; n.v = 0; }
        if (fi.corner && q === big) n.corner = CORNER_C[fi.corner - 1];
        return n;
      });
    }
    out.__k = key;
    xfCache.set(key, out);
    return out;
  }
  R.faceInfo = (b) => faceInfo(b, LH.DEFS[b.id]);
  // people at the café tables in the day; shop crates are taken in at night
  function sitter(u, v, c, sk) {
    const [x, y] = P(u, v, 0);
    ctx.fillStyle = C(c); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 3.4, 1.9, 2.9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = C(sk); ctx.beginPath(); ctx.arc(OX + x, OY + y - 7.3, 1.7, 0, 7); ctx.fill();
  }
  function cafeLife(parts, def) {
    const st = LH.state, hr = st ? (st.time / 60) % 24 : 12;
    if (env.night > 0.55 || (st && st.fx && st.fx.rain) || hr < 7.5 || R.cam.z < 0.6) return;
    const busy = (hr >= 12 && hr < 14.5) || (hr >= 18 && hr < 21.5);
    let i = 0;
    for (const q of parts) {
      if (q.k !== 'umb' || q.z) continue;
      i++;
      const [x, y] = P(q.u, q.v, 0);
      ctx.strokeStyle = C('#8a7a68'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(OX + x, OY + y); ctx.lineTo(OX + x, OY + y - 3.6); ctx.stroke();
      ctx.fillStyle = C('#f6f2ea'); ctx.beginPath(); ctx.ellipse(OX + x, OY + y - 3.8, 3.4, 1.7, 0, 0, 7); ctx.fill();
      const h = hash(BID * 3 + i, 17), n = busy ? (h < 0.3 ? 1 : 2) : h < 0.45 ? 0 : 1;
      const cols = ['#c96a5b', '#3f78b8', '#e8c873', '#5d7b5f', '#7e6aa8', '#f3f1ea'];
      if (n >= 1) sitter(q.u + 0.11, q.v - 0.02, cols[Math.floor(h * 6) % 6], SKIN[Math.floor(h * 13) % 4]);
      if (n >= 2) sitter(q.u - 0.1, q.v + 0.03, cols[Math.floor(h * 17) % 6], SKIN[Math.floor(h * 29) % 4]);
    }
  }
  let GHOSTING = false;
  function drawBuilding(b, alpha) {
    const def = LH.DEFS[b.id];
    const live = LH.state && (LH.state.byUid.get(b.uid) === b || (GHOSTING && b.uid === 7));
    const [ox, oy] = P(b.x, b.y, live && LH.game ? bLift(b) : 0);
    OX = ox; OY = oy; CUR_U = b.x; CUR_V = b.y;
    BID = b.uid || 1;
    let zs = 1;
    if (b.born) {
      const age = (performance.now() - b.born) / 650;
      if (age < 1 && LH.motion2 && !R.menuMode) {
        // motion trial: a short drop (130ms), then it squashes and settles on a spring, dust where it lands
        const t = age, d0 = 0.2;
        if (LH.reduceMotion && LH.reduceMotion()) zs = 1;
        else if (t < d0) { const k = t / d0; OY -= (1 - k * k) * 14; zs = 1.04; }
        else {
          const u = (t - d0) / (1 - d0); zs = 1 - 0.1 * Math.exp(-5 * u) * Math.cos(u * 11);
          if (!b._pf) { b._pf = 1; const d = LH.DEFS[b.id]; if (d && !d.road && d.cat !== 'roads' && d.cat !== 'nature' && d.cat !== 'decor') R.puff(b.x, b.y, Math.min(2, d.size || 1)); }
        }
      }
      else if (age < 1) {
        const t = age; zs = Math.max(0.02, 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2));
        // title-screen reveal (title.js): buildings drop in from the sky and kick up dust when they land
        if (R.menuMode && R.reveal) { OY -= Math.pow(Math.max(0, 1 - t * 1.7), 2) * 110; if (t > 0.55 && !b._pf) { b._pf = 1; const d = LH.DEFS[b.id]; if (d.size > 1 || d.cat !== 'decor') R.puff(b.x, b.y, d.size); } }
      }
      else { b.born = 0; b._pf = 0; }
    }
    // a building marked for the bulldozer trembles: it is about to go (zmotion3.js, N)
    if (LH.motion2 && R.highlight === b && LH.ui && LH.ui.mode === 'bulldoze' && !(LH.reduceMotion && LH.reduceMotion())) OX += Math.sin(T * 38) * 0.9;
    const building = b.bt > 0;
    if (building) zs = Math.max(0.07, 1 - b.bt / (b.btT || b.bt));
    ZS = zs;
    if (alpha != null) ctx.globalAlpha = alpha;
    // soft contact shadow
    const s = def.size;
    const rstop = b.id === 'busstop' && roadAt(b.x, b.y) && roadAt(b.x, b.y) !== b;
    const rk = roadKerb(b);
    const kerb = rk ? rk.dir : KERB.has(b.id) ? kerbSide(b.x, b.y) : null, psh = rk ? 0 : pairShift(b);
    if (rstop) { /* stands on the pavement of the road, no plot shadow */ }
    else if (KERB.has(b.id)) { // a small shadow under the item itself, not a whole plot
      const [du, dv] = rk ? [rk.du, rk.dv] : kerbOff(kerb, psh);
      const [sx, sy] = P(0.5 + du, 0.5 + dv);
      ctx.fillStyle = 'rgba(40,50,35,0.14)';
      ctx.beginPath(); ctx.ellipse(OX + sx, OY + sy, 6, 3, 0, 0, 7); ctx.fill();
    } else if (def.cat !== 'nature' && def.cat !== 'roads') {
      ctx.fillStyle = 'rgba(40,50,35,0.13)';
      ctx.beginPath();
      const a = P(0.06, 0.06), bb = P(s + 0.2, 0.0), c2 = P(s + 0.16, s + 0.02), d = P(0.06, s);
      ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + bb[0], OY + bb[1]); ctx.lineTo(OX + c2[0], OY + c2[1]); ctx.lineTo(OX + d[0], OY + d[1]); ctx.closePath(); ctx.fill();
    }
    let parts = rstop ? roadStopParts(stopSide(b.x, b.y)) : artOf(b.id, b.lv || 0);
    if (rk) parts = shiftParts(b.id + (b.lv || 0) + 'rk' + rk.side + rk.du + rk.dv, parts, rk.dir, rk.du, rk.dv);
    else if (!rstop && (kerb || psh)) parts = kerbParts(b.id + (b.lv || 0), parts, kerb, psh);
    if (!rstop && b.id === 'busstop' && LH.game && LH.game.at) parts = stopFacing(b, parts);
    const fi = !kerb && !rstop && b.id !== 'busstop' && FACED.has(def.cat) && LH.game && LH.game.at ? faceInfo(b, def) : null;
    if (fi && (fi.face !== 'v' || fi.row || fi.corner)) parts = xformParts(b.id, b.lv || 0, parts, fi, s);
    if (b.paint && R.paintParts) parts = R.paintParts(b, parts);
    if (building) {
      const s2 = def.size;
      poly([[0.04, 0.04, 0.3], [s2 - 0.04, 0.04, 0.3], [s2 - 0.04, s2 - 0.04, 0.3], [0.04, s2 - 0.04, 0.3]], C('#cfc6b4'));
    }
    if (!rstop && def.cat !== 'roads' && !def.onWater && ZS > 0.3) castShadow(parts);
    if (!building && def.cat === 'homes' && ZS > 0.9) {
      for (const pp of [{ u: 0.03, v: 0.03, w: s - 0.06, d: 0.06 }, { u: 0.03, v: 0.09, w: 0.06, d: s - 0.12 }]) drawBox(Object.assign(pp, { h: 3, c: '#78a262', roof: { t: 'flat', c: '#8cb872' }, nounits: 1 }));
      // the picket fence: pickets, then rails, each colour as one path (layers 0-3 of the window batch)
      const fe = s - 0.025, n = Math.round(s * 12), fc = '#f4f1e8', cv = C(fc, -0.02), cu = C(fc, -0.16);
      for (let i = 0; i <= n; i++) { const a = 0.03 + ((s - 0.06) * i) / n; if (a > s * 0.38 && a < s * 0.62) continue; wbAdd(0, cv, [[a, fe, 0], [a + 0.018, fe, 0], [a + 0.018, fe, 3.6], [a + 0.009, fe, 4.3], [a, fe, 3.6]]); wbAdd(1, cu, [[fe, a, 0], [fe, a + 0.018, 0], [fe, a + 0.018, 3.6], [fe, a + 0.009, 4.3], [fe, a, 3.6]]); }
      for (const z of [1.2, 2.7]) for (const [a0, a1] of [[0.03, s * 0.38], [s * 0.62, s - 0.03]]) { wbAdd(2, C(fc, -0.05), [[a0, fe + 0.002, z], [a1, fe + 0.002, z], [a1, fe + 0.002, z + 0.5], [a0, fe + 0.002, z + 0.5]]); wbAdd(3, C(fc, -0.2), [[fe + 0.002, a0, z], [fe + 0.002, a1, z], [fe + 0.002, a1, z + 0.5], [fe + 0.002, a0, z + 0.5]]); }
      wbFlush();
    }
    const shop = def.cat === 'shops';
    AWN = shop && hash(BID, 7) > 0.35 ? AWN_C[Math.floor(hash(BID, 8) * AWN_C.length)] : null;
    if (NEON_IDS.has(b.id)) { const nc = NEON_C[Math.floor(hash(BID, 9) * NEON_C.length)]; NEON = nc[0]; NEON_RGB = nc[1]; } else NEON = null;
    const closed = shop && env.night > 0.65;
    for (let i = 0; i < parts.length; i++) { if (closed && parts[i].k === 'crate') continue; drawPart(parts[i], b); }
    AWN = null; NEON = null;
    if (shop && !building && ZS > 0.9) cafeLife(parts, def);
    // badge flags, seasonal dressing (life.js)
    if (!building && R.extraParts && ZS > 0.7 && LH.state && LH.state.byUid.get(b.uid) === b) { const ex = R.extraParts(b, def); if (ex) for (let i = 0; i < ex.length; i++) drawPart(ex[i], b); }
    if (building) drawScaffold(b, def.size, zs);
    ctx.globalAlpha = 1;
    ZS = 1;
  }
  // a shadow cast towards +u/-v (to the right on screen), one union for the whole building
  function castShadow(parts) {
    const pts = [], path = new Path2D(), K = 0.0062 * ZS;
    const hull = (a) => { a.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]); const lo = [], up = []; for (const p of a) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = a.length - 1; i >= 0; i--) { const p = a[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); };
    for (const p of parts) {
      let u0, v0, u1, v1, top;
      if (p.k === 'box' && p.h > 0) { u0 = p.u; v0 = p.v; u1 = p.u + p.w; v1 = p.v + p.d; top = (p.z || 0) + p.h + ((p.roof && p.roof.h) || 0) * 0.6; }
      else if (p.k === 'cyl') { u0 = p.u - p.r * 0.7; v0 = p.v - p.r * 0.7; u1 = p.u + p.r * 0.7; v1 = p.v + p.r * 0.7; top = (p.z || 0) + p.h; }
      else continue;
      if (top < 2) continue;
      const a = top * K, du = a, dv = -a * 0.45, q = [];
      for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { q.push(P(u, v, 0)); q.push(P(u + du, v + dv, 0)); }
      const h = hull(q); h.forEach((pt, i) => (i ? path.lineTo(OX + pt[0], OY + pt[1]) : path.moveTo(OX + pt[0], OY + pt[1]))); path.closePath();
    }
    ctx.fillStyle = `rgba(48,58,44,${(0.17 * (1 - env.night * 0.6)).toFixed(3)})`; ctx.fill(path, 'nonzero');
  }
  function artHeight(id, lv) {
    let m = 14;
    for (const p of artOf(id, lv)) m = Math.max(m, (p.z || 0) + (p.h || 0));
    return Math.min(m, 160);
  }
  function drawScaffold(b, s, prog) {
    const h = artHeight(b.id, b.lv || 0) * prog + 6;
    const e = 0.06, net = 'rgba(96,150,110,0.32)';
    poly([[e, s - e, 0], [s - e, s - e, 0], [s - e, s - e, h], [e, s - e, h]], net);
    poly([[s - e, e, 0], [s - e, s - e, 0], [s - e, s - e, h], [s - e, e, h]], 'rgba(80,130,95,0.36)');
    for (let i = 0; i < 9; i++) { const a = 0.02 + (i * (s - 0.04)) / 9, w2 = (s - 0.04) / 18; poly([[a, s + 0.01, 0], [a + w2, s + 0.01, 0], [a + w2, s + 0.01, 3.2], [a, s + 0.01, 3.2]], i % 2 ? '#f6f2ea' : '#e08a4e'); poly([[s + 0.01, a, 0], [s + 0.01, a + w2, 0], [s + 0.01, a + w2, 3.2], [s + 0.01, a, 3.2]], i % 2 ? C('#f6f2ea', -0.15) : C('#e08a4e', -0.15)); }
    drawBox({ u: s * 0.62, v: s * 0.68, w: 0.16, d: 0.12, h: 2.5, c: '#b38b62', nounits: 1, roof: { t: 'flat', c: '#c49a6c' } });
    drawBox({ u: s * 0.66, v: s * 0.7, w: 0.1, d: 0.08, h: 2.2, z: 2.5, c: '#d8cbb0', nounits: 1, roof: { t: 'flat', c: '#e6dcc4' } });
    ctx.strokeStyle = C('#c9a15c'); ctx.lineWidth = 1;
    ctx.beginPath();
    const corners = [[0.08, s - 0.08], [s - 0.08, s - 0.08], [s - 0.08, 0.08]];
    for (const [u, v] of corners) { const a = P(u, v, 0), c = P(u, v, h); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + c[0], OY + c[1]); }
    for (let z = 8; z < h; z += 9) {
      const a = P(0.08, s - 0.08, z), m = P(s - 0.08, s - 0.08, z), c = P(s - 0.08, 0.08, z);
      ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + m[0], OY + m[1]); ctx.lineTo(OX + c[0], OY + c[1]);
    }
    ctx.stroke();
    // tower crane at the back corner
    const mastH = Math.max(46, artHeight(b.id, b.lv || 0) + 24) * (s > 1 ? 1.05 : 0.9);
    const [mx, my] = P(0.12, 0.12, 0);
    const X = OX + mx, Y = OY + my;
    ctx.strokeStyle = C('#e2b33f'); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y - mastH); ctx.stroke();
    ctx.lineWidth = 0.7; ctx.beginPath();
    for (let z = 0; z < mastH - 4; z += 6) { ctx.moveTo(X - 1.6, Y - z); ctx.lineTo(X + 1.6, Y - z - 6); }
    ctx.stroke();
    const a = Math.sin(T * 0.35 + BID) * 0.9, L = 34 * (s > 1 ? 1.3 : 1);
    const jx = Math.cos(a) * L, jy = Math.sin(a) * L * 0.5;
    ctx.strokeStyle = C('#e2b33f'); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X - jx * 0.3, Y - mastH - jy * 0.3); ctx.lineTo(X + jx, Y - mastH + jy); ctx.stroke();
    ctx.fillStyle = C('#8f9aa3'); ctx.fillRect(X - jx * 0.3 - 3, Y - mastH - jy * 0.3 - 2, 6, 4);
    const hx = X + jx * 0.75, hy = Y - mastH + jy * 0.75, drop = 14 + Math.sin(T * 0.8 + BID) * 6;
    ctx.strokeStyle = C('#5c6166'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy + drop); ctx.stroke();
    ctx.fillStyle = C('#b38b62'); ctx.fillRect(hx - 3, hy + drop, 6, 3);
    if (env.night > 0.4) lights.push([X + jx + CUR_UVx(), Y - mastH + jy + CUR_UVy(), 7, '255,90,80', 0.6]);
    // progress pill
    if (!R.menuMode && ZS !== 0) {
      const [px, py] = P(s / 2, s / 2, 0);
      const sc = 1 / Math.max(0.75, cam.z);
      ctx.save(); ctx.translate(OX + px, OY + py - mastH - 14); ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(255,253,248,0.95)'; roundRect(-20, -6, 40, 12, 6); ctx.fill();
      ctx.fillStyle = 'rgba(43,45,42,0.12)'; roundRect(-16, -2, 32, 4, 2); ctx.fill();
      ctx.fillStyle = '#d59a3a'; roundRect(-16, -2, Math.max(4, 32 * prog), 4, 2); ctx.fill();
      ctx.restore();
    }
  }

  // ---------- particles & agents ----------------------------------------------
  const parts = [];
  function emit(sx, sy, kind, rate) {
    if (Math.random() > rate * 0.12 * (LH.state ? LH.state.speed || 1 : 1)) return;
    if (parts.length > 400) return;
    // convert to world (remove OX/OY offset already applied) — sx,sy are world px
    parts.push({ x: sx, y: sy, vx: 3 + Math.random() * 3, vy: -8 - Math.random() * 5, life: 0, max: kind === 'steam' ? 4 : 3.2, r: kind === 'steam' ? 6 : 3.5, kind });
  }
  R.puff = function (tx, ty, size) {
    const s = size || 1;
    for (let i = 0; i < 14 * s; i++) {
      const [x, y] = P(tx + Math.random() * s, ty + Math.random() * s, 0);
      parts.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: -Math.random() * 14, life: 0, max: 0.9 + Math.random() * 0.5, r: 3 + Math.random() * 3, kind: 'dust' });
    }
  };
  R.sparkle = function (tx, ty, size) {
    const s = size || 1;
    for (let i = 0; i < 16; i++) {
      const [x, y] = P(tx + 0.5 * s, ty + 0.5 * s, 10 + Math.random() * 30);
      parts.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 30, life: 0, max: 1.1, r: 1.6, kind: 'spark' });
    }
  };
  const floaters = [];
  R.floater = function (tx, ty, text, color) {
    if (floaters.length > 30) return;
    const [x, y] = P(tx + 0.5, ty + 0.5, 30);
    floaters.push({ x, y, text, color: color || '#4a6f53', life: 0 });
  };
  const fireworks = [];
  // opening volley when a festival starts after dark
  R.fireworkVolley = function (n) {
    if (env.night < 0.5) return;
    for (let i = 0; i < n; i++) setTimeout(() => spawnFirework(VR.wl, VR.wt, VR.wr - VR.wl, VR.wb - VR.wt), i * 180);
  };
  const rockets = [], flashes = [];
  function spawnFirework(vx0, vy0, vw, vh) {
    const x = vx0 + vw * (0.12 + Math.random() * 0.76), ty = vy0 + vh * (0.12 + Math.random() * 0.3);
    const pal = ['255,190,120', '255,120,160', '140,200,255', '190,255,160', '255,236,140', '210,160,255'];
    const i = Math.floor(Math.random() * pal.length);
    rockets.push({ x, y: ty + vh * 0.45, ty, c: pal[i], c2: pal[(i + 2 + Math.floor(Math.random() * 3)) % pal.length], w: (Math.random() - 0.5) * 20 });
  }

  const cars = [], walkers = [], boats = [], birds = [];
  R.birds = birds; // for tests
  let carSeq = 0;
  // is a tile point inside the last drawn view (with a margin)?
  function onScreen(u, v) { const x = (u - v) * HW, y = (u + v) * HH; return x > VR.wl - 60 && x < VR.wr + 60 && y > VR.wt - 60 && y < VR.wb + 60; }
  const CAR_COLS = ['#e58f7a', '#7ea6c9', '#f1efe6', '#e8c873', '#86b07a', '#5d6f86', '#c96a5b', '#b49ad0'];
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  // a bus stops on a road tile that has a kerb stop, or beside a bus station (not in the middle of a junction)
  function stopOnRoad(x, y) {
    const G = LH.game, sb = G.subAt && G.subAt(x, y);
    if (sb && sb.id === 'busstop' && !(sb.bt > 0)) return true;
    let n = 0, st = false;
    for (const [dx, dy] of DIRS) { const o = G.at(x + dx, y + dy); if (!o) continue; if (LH.DEFS[o.id].road) n++; else if (o.id === 'busstop' && !(o.bt > 0)) st = true; }
    return st && n <= 2;
  }
  let busN = 0, busT = -1;
  function busStops() {
    if (T - busT > 2 || busT < 0) { busT = T; busN = 0; for (const b of LH.state.blist) if (b.id === 'busstop' && !(b.bt > 0)) busN++; }
    return busN;
  }
  function roadAt(x, y) { const b = LH.game && LH.game.at(x, y); return b && LH.DEFS[b.id].road ? b : null; }
  function walkAt(x, y) { const b = LH.game && LH.game.at(x, y); if (!b) return false; const d = LH.DEFS[b.id]; return (d.road && b.id !== 'highway') || b.id === 'path' || b.id === 'plaza'; } // no pavement on an intercity road
  function updateAgents(dt) {
    const st = LH.state;
    if (!st) return;
    const roads = st.roadList || [];
    const jam = (LH.traffic && !st.demo && LH.traffic.level) || 0;
    const targetCars = Math.min(96, Math.floor((roads.length * 0.25 + st.pop / 30) * (1 + 0.8 * jam)));
    if (cars.length < targetCars && roads.length && Math.random() < 0.3) {
      // a new car starts out of sight when it can; otherwise it fades in where its lane is free
      let r = null, seen = true;
      for (let k = 0; k < 8; k++) { const q = roads[Math.floor(Math.random() * roads.length)]; if (q.id === 'roundabout') continue;
        let deg = 0; for (const [dx, dy] of DIRS) if (roadAt(q.x + dx, q.y + dy)) deg++;
        if (deg >= 3) continue; // never pop up inside a junction, where another car may be crossing
        r = q; seen = onScreen(q.x + 0.5, q.y + 0.5); if (!seen) break; }
      const opts = r ? DIRS.map((d, i) => i).filter((i) => roadAt(r.x + DIRS[i][0], r.y + DIRS[i][1])) : [];
      const tourWant = Math.min(4, Math.floor(((st.econ && st.econ.tourists) || 0) / 40));
      const tour = cars.filter((c) => c.tour).length < tourWant && Math.random() < 0.5;
      // city buses: a few ride around once there are bus stops, and stop at each one they pass
      const busWant = tour ? 0 : Math.min(4, Math.ceil(busStops() / 2));
      const bus = !tour && cars.filter((c) => c.bus).length < busWant && Math.random() < 0.5;
      // garbage trucks (infra.js): as many as the town's waste sites can run
      const trashWant = !tour && !bus && R.trashTrucks ? R.trashTrucks() : 0;
      const trash = trashWant > 0 && cars.filter((c) => c.trash).length < trashWant && Math.random() < 0.5;
      if (opts.length) {
        const d = opts[Math.floor(Math.random() * opts.length)];
        // it came in from a side that has a road (straight on when it can), never through a kerb
        const ins = [0, 1, 2, 3].filter((k) => k !== (d + 2) % 4 && roadAt(r.x - DIRS[k][0], r.y - DIRS[k][1]));
        const din = ins.includes(d) ? d : ins.length ? ins[0] : d;
        const c = { x: r.x, y: r.y, d, din, p: seen ? 0.1 : Math.random(), sp: tour || bus ? 0.4 : 0.55 + Math.random() * 0.4, c: tour ? '#8fc3d8' : bus ? '#e8b84a' : trash ? '#5c8f62' : CAR_COLS[Math.floor(Math.random() * CAR_COLS.length)], tour, bus, trash, a: seen ? 0 : 1, id: ++carSeq, hl: tour || bus || trash || Math.random() < 0.55 ? 0.3 : 0.12 };
        const [u, v] = carPos(c);
        if (!cars.some((o) => { const [ou, ov] = carPos(o); return Math.hypot(ou - u, ov - v) < 0.42; })) cars.push(c);
      }
    }
    if (cars.length > targetCars + 4) { // leave quietly: one out of sight, or fade one out
      const j = cars.findIndex((c) => !c.out && !onScreen(...carPos(c)));
      if (j >= 0) cars.splice(j, 1); else { const c = cars.find((x) => !x.out); if (c) c.out = true; }
    }
    const sp = dt * (st.speed || 1) * (st.paused ? 0 : 1);
    // queues: a car keeps its distance to the one in front in the same lane, waits at red lights,
    // and crawls on busy roads (traffic from roads.js)
    // Following uses where cars really are: a car looks along its own heading and stops behind anything in its path
    // (a car ahead in its lane, or one crossing a junction in front of it). When two cars block each other the older one
    // goes first. A car stuck for long (a gridlock) leaves: out of sight at once, in sight by fading out. No car ever
    // drives through another one.
    const grid = new Map(), info = new Map();
    for (const c of cars) {
      const [u, v] = carPos(c), q = Math.min(1, Math.max(0, c.p)), [u2, v2] = laneAt(c.x, c.y, c.din != null ? c.din : c.d, c.d, Math.min(1, q + 0.04), c.hl), [u0, v0] = q >= 0.96 ? laneAt(c.x, c.y, c.din != null ? c.din : c.d, c.d, q - 0.04, c.hl) : [u, v];
      let hx = q >= 0.96 ? u - u0 : u2 - u, hy = q >= 0.96 ? v - v0 : v2 - v; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
      info.set(c, { u, v, hx, hy });
      const k = Math.floor(u) + ',' + Math.floor(v); (grid.get(k) || grid.set(k, []).get(k)).push(c);
    }
    const GAP = 0.36, LAT = 0.13;
    // the middle of a junction is taken by one flow at a time: cars from the same side, or straight across from
    // both sides; a car whose path would cross waits at the edge until it is clear
    const core = new Map(), CORE0 = 0.1, CORE1 = 0.86; // a waiting car stops clear of the crossing lane
    const isJ = (x, y) => { let n = 0; for (const [dx, dy] of DIRS) if (roadAt(x + dx, y + dy)) n++; return n >= 3; };
    for (const c of cars) if (c.p >= CORE0 && c.p < CORE1) { const k = c.x + ',' + c.y; (core.get(k) || core.set(k, []).get(k)).push(c); }
    const dinOf = (c) => (c.din != null ? c.din : c.d);
    const coreFree = (c) => {
      for (const o of core.get(c.x + ',' + c.y) || []) {
        if (o === c) continue;
        const a = dinOf(c), b = dinOf(o);
        if (a === b) continue; // same side: the ray keeps the distance
        if ((a + 2) % 4 === b && c.d === a && o.d === b) continue; // straight past each other
        return false;
      }
      return true;
    };
    // distance to the nearest thing in c's path (Infinity if clear)
    const ahead = (c) => {
      const a = info.get(c); let best = Infinity;
      for (let gx = Math.floor(a.u) - 1; gx <= Math.floor(a.u) + 1; gx++) for (let gy = Math.floor(a.v) - 1; gy <= Math.floor(a.v) + 1; gy++) {
        for (const o of grid.get(gx + ',' + gy) || []) {
          if (o === c) continue; // a car fading out still takes up room until it is gone
          const b = info.get(o), dx = b.u - a.u, dy = b.v - a.v, along = dx * a.hx + dy * a.hy, lat = Math.abs(-dx * a.hy + dy * a.hx);
          if (along <= 0.02 || along > 0.7 || lat > LAT) continue;
          // both in each other's way (two cars meeting at a junction): the older car goes first
          const bl = -(dx * b.hx + dy * b.hy), blat = Math.abs(dx * b.hy - dy * b.hx);
          if (bl > 0.02 && bl < 0.7 && blat <= LAT && (c.id || 0) < (o.id || 0)) continue;
          const room = along - (o.tour || o.bus ? 0.1 : 0) - (c.tour || c.bus ? 0.1 : 0); // a bus is longer than a car
          if (room < best) best = room;
        }
      }
      return best;
    };
    const green = Math.floor(T / 5) % 2;
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i];
      if (c.a != null && c.a < 1 && !c.out) c.a = Math.min(1, c.a + dt * 1.6);
      if (c.out) { c.a = (c.a == null ? 1 : c.a) - dt * 1.6; if (c.a <= 0) { cars.splice(i, 1); continue; } }
      const load = LH.traffic && !st.demo ? LH.traffic.loadAt(c.x, c.y) : 0;
      let np = c.p + c.sp * sp * (1 - 0.6 * load) * (hwT(c.x, c.y) ? (c.hl < 0.2 ? 1.9 : 1.45) : 1); // faster on an intercity road, fastest in its fast lane
      if (c.hold > 0) { c.hold -= sp; np = c.p; if (c.hold <= 0) c.hold = 0; } // a bus letting people on
      else if (c.bus && sp > 0 && c.p < 0.5 && np >= 0.5 && c.stopK !== c.x + ',' + c.y && stopOnRoad(c.x, c.y)) {
        np = 0.5; c.hold = 1.8; c.stopK = c.x + ',' + c.y; c.boarded = (c.boarded || 0) + 1;
      }
      if (sp > 0 && !(c.hold > 0)) {
        const gap = ahead(c);
        if (gap < GAP) np = c.p; // stopped behind someone
        else if (gap < GAP + 0.18) np = c.p + (np - c.p) * ((gap - GAP) / 0.18); // easing in behind them
        if (c.p < CORE0 && np >= CORE0 && isJ(c.x, c.y)) {
          if (!coreFree(c)) np = Math.max(c.p, CORE0 - 0.005);
          else { const k = c.x + ',' + c.y; (core.get(k) || core.set(k, []).get(k)).push(c); } // now it holds the middle
        }
        if (np >= 1) {
          const nb = LH.game.at(c.x + DIRS[c.d][0], c.y + DIRS[c.d][1]);
          if (nb && nb.id === 'signal' && c.d % 2 !== green) np = Math.max(c.p, 0.995); // red light
        }
        c.wait = np - c.p < 0.0005 ? (c.wait || 0) + sp : 0;
        if (c.wait > 9 && !c.out) { if (!onScreen(info.get(c).u, info.get(c).v)) { cars.splice(i, 1); continue; } c.out = true; }
      }
      c.p = np;
      if (!roadAt(c.x, c.y)) { cars.splice(i, 1); continue; }
      if (c.p >= 1) {
        c.x += DIRS[c.d][0]; c.y += DIRS[c.d][1]; c.p -= 1;
        if (!roadAt(c.x, c.y)) { cars.splice(i, 1); continue; }
        c.din = c.d;
        const back = (c.d + 2) % 4;
        let opts = [0, 1, 2, 3].filter((k) => k !== back && roadAt(c.x + DIRS[k][0], c.y + DIRS[k][1]));
        if (!opts.length) opts = [back];
        c.d = opts.includes(c.d) && Math.random() < 0.6 ? c.d : opts[Math.floor(Math.random() * opts.length)];
      }
    }
    const walkable = st.walkList || [];
    const targetW = Math.min(60, Math.floor(st.pop / 12) + (walkable.length ? 2 : 0));
    if (walkers.length < targetW && walkable.length && Math.random() < 0.3) {
      const r = walkable[Math.floor(Math.random() * walkable.length)];
      const cat = Math.random() < 0.12;
      // about one in five people rides a bike (not in snow or rain); bikes are faster and keep to the kerb
      const bike = !cat && st.pop > 20 && !env.rain && SNOW < 0.3 && Math.random() < 0.22;
      walkers.push({ x: r.x, y: r.y, d: Math.floor(Math.random() * 4), p: Math.random(), sp: cat ? 0.1 : bike ? 0.4 + Math.random() * 0.15 : 0.16 + Math.random() * 0.12, side: bike ? (Math.random() < 0.5 ? 0.3 : -0.3) : Math.random() < 0.5 ? 0.36 : -0.36, c: cat ? ['#e0a35c', '#6b6660', '#f1efe6'][Math.floor(Math.random() * 3)] : CAR_COLS[Math.floor(Math.random() * CAR_COLS.length)], cat, bike });
    }
    if (walkers.length > targetW + 3) { const j = walkers[walkers.length - 1] === R.follow ? walkers.length - 2 : walkers.length - 1; if (j >= 0) walkers.splice(j, 1); }
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      w.p += w.sp * sp;
      if (w.p >= 1) {
        const nx = w.x + DIRS[w.d][0], ny = w.y + DIRS[w.d][1];
        if (walkAt(nx, ny)) { w.x = nx; w.y = ny; w.p -= 1; }
        else w.p = 0;
        const opts = [0, 1, 2, 3].filter((k) => walkAt(w.x + DIRS[k][0], w.y + DIRS[k][1]));
        if (!opts.length) { walkers.splice(i, 1); if (w === R.follow) lostFollow(); continue; }
        if (!opts.includes(w.d) || Math.random() < 0.3) w.d = opts[Math.floor(Math.random() * opts.length)];
      }
      if (!walkAt(w.x, w.y)) { walkers.splice(i, 1); if (w === R.follow) lostFollow(); }
    }
    // the camera glides after a followed citizen
    if (R.follow) { const [u, v] = walkerPos(R.follow); const [x, y] = P(u, v, 0); const k = Math.min(1, dt * 4); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; }
  }
  // following one citizen (news.js): pick the person nearest a tap, track them, tell the UI when they are gone
  R.follow = null;
  function lostFollow() { R.follow = null; if (R.onFollowLost) R.onFollowLost(); }
  R.walkerAt = function (sx, sy) {
    if (cam.z < 0.7) return null;
    let best = null, bd = 22;
    for (const w of walkers) { if (w.cat) continue; const [u, v] = walkerPos(w); const [x, y] = R.tileToScreen(u, v, 4); const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = w; } }
    return best;
  };
  R.followTile = () => (R.follow ? walkerPos(R.follow) : null);
  // ---------- trains: back and forth between two stations joined by rail ----------
  const trains = new Map();
  let railNet = null, railTick = 0;
  function updateTrains(dt) {
    const st = LH.state;
    if (!st || !LH.rail || R.menuMode) { trains.clear(); return; }
    if (!railNet || ++railTick % 30 === 0) railNet = LH.rail.network(st);
    const sp = dt * (st.speed || 1) * (st.paused ? 0 : 1), live = new Set();
    for (const r of railNet.routes) {
      live.add(r.id);
      let tr = trains.get(r.id);
      if (!tr || tr.path !== r.path) { tr = { path: r.path, s: 0, dir: 1, wait: 1 + Math.random() * 2 }; trains.set(r.id, tr); }
      const n = r.path.length - 1;
      if (tr.wait > 0) { tr.wait -= sp; continue; }
      // ease in and out of the stations
      const edge = tr.dir > 0 ? n - tr.s : tr.s;
      tr.s += tr.dir * sp * Math.max(0.35, Math.min(1.7, 0.35 + edge * 0.7, 0.35 + (tr.dir > 0 ? tr.s : n - tr.s) * 0.7));
      if (tr.s >= n) { tr.s = n; tr.dir = -1; tr.wait = 3; } else if (tr.s <= 0) { tr.s = 0; tr.dir = 1; tr.wait = 3; }
    }
    for (const k of [...trains.keys()]) if (!live.has(k)) trains.delete(k);
  }
  function trainPos(path, s) {
    const n = path.length - 1;
    s = Math.max(0, Math.min(n, s));
    const i = Math.min(n - 1, Math.floor(s)), f = s - i, a = path[i], b = path[i + 1];
    return [a[0] + 0.5 + (b[0] - a[0]) * f, a[1] + 0.5 + (b[1] - a[1]) * f, b[0] !== a[0] ? 0 : 1];
  }
  function trainObjs(objs) {
    for (const tr of trains.values()) {
      const n = tr.path.length - 1, cars = Math.max(1, Math.min(3, Math.floor(n / 0.8) + 1));
      for (let i = 0; i < cars; i++) {
        const [u, v, ax] = trainPos(tr.path, tr.s - tr.dir * i * 0.78);
        if (isTunnelT(Math.floor(u), Math.floor(v))) continue;
        objs.push({ d: u + v + 0.05, k: 15, u, v, ax, loco: i === 0, dir: tr.dir });
      }
    }
  }
  function drawTrainCar(o) {
    OX = 0; OY = 0; ZS = 1;
    trainCar4(o);
  }
  function trainCar4(o) {
    const along = o.ax === 0, L = 0.72, Wd2 = 0.26, w = along ? L : Wd2, d = along ? Wd2 : L, u = o.u - w / 2, v = o.v - d / 2, f = o.dir > 0 ? 1 : -1, nt = env.night > 0.35;
    const body = o.loco ? '#d9584a' : '#f1ece2', glass = nt ? '#ffe2a0' : '#9fc1d1';
    drawBox({ u: u + (along ? 0.05 : 0.03), v: v + (along ? 0.03 : 0.05), w: w - (along ? 0.1 : 0.06), d: d - (along ? 0.06 : 0.1), h: 1.3, c: '#3b3f45', nosnow: 1 });
    drawBox({ u, v, w, d, h: 3.2, z: 1.3, c: body, nosnow: 1 });
    drawBox({ u, v, w, d, h: 2.1, z: 4.5, c: glass, nosnow: 1 });
    drawBox({ u, v, w, d, h: 1.3, z: 6.6, c: body, roof: { t: 'flat', c: o.loco ? '#b8473b' : '#c9ced2' }, nosnow: 1 });
    // a band along the body and the window pillars on the side we see
    const side = along ? (t, z) => [u + w * t, v + d, z] : (t, z) => [u + w, v + d * t, z];
    poly([side(0, 3.0), side(1, 3.0), side(1, 3.7), side(0, 3.7)], C(o.loco ? '#f3efe4' : '#4f6782', along ? -0.03 : -0.17));
    ctx.strokeStyle = C(body, along ? -0.06 : -0.2); ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 1; i < 6; i++) { const a = P(...side(i / 6, 4.5).slice(0, 2), 4.5), b = P(...side(i / 6, 6.6).slice(0, 2), 6.6); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    // wheels
    ctx.fillStyle = C('#2c3036');
    for (const t of [0.14, 0.3, 0.7, 0.86]) { const [x, y] = P(...side(t, 0).slice(0, 2), 1); ctx.beginPath(); ctx.ellipse(x, y, 1.3, 1, 0, 0, 7); ctx.fill(); }
    // gangway between coaches
    if (!o.loco) { const e = along ? [u + w, v + d * 0.3] : [u + w * 0.3, v + d]; drawBox({ u: along ? e[0] : e[0], v: along ? e[1] : e[1], w: along ? 0.04 : 0.4 * w, d: along ? 0.4 * d : 0.04, h: 5, z: 1.5, c: '#3b3f45', nosnow: 1 }); }
    if (o.loco) {
      // the cab end facing the way it runs: a dark windscreen, a yellow nose panel and headlights
      const endU = f > 0, front = along ? (endU ? (t, z) => [u + w, v + d * t, z] : null) : (endU ? (t, z) => [u + w * t, v + d, z] : null);
      if (front) {
        poly([front(0.08, 4.6), front(0.92, 4.6), front(0.92, 6.4), front(0.08, 6.4)], C('#2c3036'));
        poly([front(0.04, 1.4), front(0.96, 1.4), front(0.96, 3.0), front(0.04, 3.0)], C('#e8c873'));
        ctx.fillStyle = nt ? '#fff6d8' : C('#f3f1ea'); for (const t of [0.2, 0.8]) { const [x, y] = P(...front(t, 2.2).slice(0, 2), 2.2); ctx.beginPath(); ctx.arc(x, y, 0.9, 0, 7); ctx.fill(); }
      }
      // pantograph
      const [px0, py0] = P(o.u, o.v, 7.9); ctx.strokeStyle = C('#4b4f55'); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(px0 - 3, py0); ctx.lineTo(px0, py0 - 5); ctx.lineTo(px0 + 3, py0); ctx.moveTo(px0 - 3, py0 - 5); ctx.lineTo(px0 + 3, py0 - 5); ctx.stroke();
      if (nt) { const fx = along ? o.u + f * L / 2 : o.u, fy = along ? o.v : o.v + f * L / 2, [x, y] = P(fx, fy, 3); lights.push([x, y, 22, '255,240,200', 0.6 * env.night]); }
    } else if (nt) { const [x, y] = P(o.u, o.v, 5); lights.push([x, y, 14, '255,225,160', 0.35 * env.night]); }
  }
  // tunnel: a mound of rock (or grassy hill) over the road, joined with tunnel tiles next to it; portals where a road goes in
  function drawTunnel(b, solo) {
    const x = b.x, y = b.y, Wo = Wd();
    const rock = solo || Wo.typeAt(x, y) === Wo.T.ROCK;
    const nb = solo ? [0, 0, 0, 0] : conn(x, y, isTunnelT), rd = solo ? [1, 0, 1, 0] : conn(x, y, isRoadT);
    const H = rock ? 15 : 11, ins = nb.map((q) => (q ? 0 : 0.2));
    const u0 = ins[2], u1 = 1 - ins[0], v0 = ins[3], v1 = 1 - ins[1];
    if (!solo) { const o = P(x, y, 0); OX = o[0]; OY = o[1]; }
    ZS = 1;
    const side = rock ? '#b3ad9f' : '#9fb07f', top = rock ? '#c9c3b5' : '#b3c78c';
    const snowTop = (hex) => C(SNOW > 0 ? mixHex(hex, '#eef2f3', 0.75 * SNOW) : hex);
    if (!nb[2]) poly([[0, 0, 0], [0, 1, 0], [u0, v1, H], [u0, v0, H]], C(side, 0.06));
    if (!nb[3]) poly([[0, 0, 0], [1, 0, 0], [u1, v0, H], [u0, v0, H]], C(side, 0.09));
    if (!nb[0]) poly([[1, 0, 0], [1, 1, 0], [u1, v1, H], [u1, v0, H]], C(side, -0.14));
    if (!nb[1]) poly([[0, 1, 0], [1, 1, 0], [u1, v1, H], [u0, v1, H]], C(side, -0.03));
    poly([[u0, v0, H], [u1, v0, H], [u1, v1, H], [u0, v1, H]], snowTop(top));
    const hp = 7.5;
    if (rd[0] && !nb[0]) {
      const ua = 1 - (1 - u1) * (hp / H), ub = 1 - (1 - u1) * ((hp + 3) / H);
      poly([[1, 0.27, 0], [1, 0.73, 0], [ua, 0.73, hp], [ub, 0.5, hp + 3], [ua, 0.27, hp]], C('#d9d3c6', -0.1));
      poly([[1, 0.32, 0], [1, 0.68, 0], [ua + 0.01, 0.68, hp - 1], [ub + 0.01, 0.5, hp + 1.6], [ua + 0.01, 0.32, hp - 1]], '#34332f');
    }
    if (rd[1] && !nb[1]) {
      const va = 1 - (1 - v1) * (hp / H), vb = 1 - (1 - v1) * ((hp + 3) / H);
      poly([[0.27, 1, 0], [0.73, 1, 0], [0.73, va, hp], [0.5, vb, hp + 3], [0.27, va, hp]], C('#d9d3c6', -0.02));
      poly([[0.32, 1, 0], [0.68, 1, 0], [0.68, va + 0.01, hp - 1], [0.5, vb + 0.01, hp + 1.6], [0.32, va + 0.01, hp - 1]], '#34332f');
    }
    if (!rock && Wo.hash(x, y, 61) < 0.45 && cam.z > 0.4) { const [tx, ty] = P(0.5, 0.5, H); drawTreeAt(OX + tx, OY + ty, 0.36, Wo.hash(x, y, 62) < 0.5 ? 'pine' : 'oak', Math.sin(T * 1.3 + x) * 0.6, cam.z < 0.42); }
    if (!solo) { OX = 0; OY = 0; }
  }
  // traffic lights on the four corners of a junction; the u-road and the v-road take turns
  function drawSignal(b) {
    const green = Math.floor(T / 5) % 2, amber = T % 5 > 4.3;
    for (const [u, v, ax] of [[0.1, 0.1, 0], [0.9, 0.1, 1], [0.1, 0.9, 1], [0.9, 0.9, 0]]) {
      const [x0, y0] = P(b.x + u, b.y + v, 0), [x1, y1] = P(b.x + u, b.y + v, 15);
      ctx.strokeStyle = C('#55606b'); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.fillStyle = C('#3c3f44'); ctx.fillRect(x1 - 1.6, y1 - 6, 3.2, 6.5);
      const go = ax === green, col = go ? (amber ? '#f0c24a' : '#5fd08a') : '#e5604f';
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x1, go ? y1 - 1.2 : y1 - 4.4, 1.1, 0, 7); ctx.fill();
      if (env.night > 0.3) lights.push([x1, y1 - 3, 7, go ? (amber ? '240,194,74' : '95,208,138') : '229,96,79', 0.5 * env.night]);
    }
  }
  const xingArm = new Map();
  function drawCrossing(b) {
    const r = conn(b.x, b.y, isRailT), alongU = r[0] || r[2] || !(r[1] || r[3]);
    let near = false;
    for (const tr of trains.values()) { const [u, v] = trainPos(tr.path, tr.s); if (Math.hypot(u - b.x - 0.5, v - b.y - 0.5) < 2.2) { near = true; break; } }
    const key = b.x + ',' + b.y; let k = xingArm.get(key); if (k == null) k = near ? 1 : 0;
    k += ((near ? 1 : 0) - k) * 0.08; xingArm.set(key, k);
    const blink = near && Math.floor(T * 3) % 2;
    // posts sit on the kerb before the track on both approaches; the arm reaches across the near half of the road
    const posts = alongU ? [[0.14, 0.2, 0.62, 0.2], [0.86, 0.8, 0.38, 0.8]] : [[0.2, 0.86, 0.2, 0.38], [0.8, 0.14, 0.8, 0.62]];
    for (const [pu, pv, tu, tv] of posts) {
      const [x0, y0] = P(b.x + pu, b.y + pv, 0), [x1, y1] = P(b.x + pu, b.y + pv, 11);
      ctx.strokeStyle = C('#55606b'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.fillStyle = C('#f3f1ea'); ctx.beginPath(); ctx.moveTo(x1 - 3.2, y1 - 3.2); ctx.lineTo(x1 + 3.2, y1 + 0.8); ctx.lineTo(x1 + 3.2, y1 - 0.8); ctx.lineTo(x1 - 3.2, y1 + 3.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#3c3f44'); ctx.fillRect(x1 - 2.8, y1 + 2.6, 5.6, 2.2);
      for (const [dx, on] of [[-1.5, blink], [1.5, near && !blink]]) { ctx.fillStyle = on ? '#ff5a4a' : C('#8a3b34'); ctx.beginPath(); ctx.arc(x1 + dx, y1 + 3.7, 0.9, 0, 7); ctx.fill(); if (on) lights.push([x1 + dx, y1 + 3.7, 10, '255,90,74', 0.6]); }
      const [px2, py2] = P(b.x + pu, b.y + pv, 6.5), [lx, ly] = P(b.x + tu, b.y + tv, 6.5), len = Math.hypot(lx - px2, ly - py2);
      const ex = px2 + (lx - px2) * k, ey = py2 + (ly - py2) * k - len * (1 - k);
      ctx.lineCap = 'butt'; ctx.lineWidth = 1.6;
      ctx.strokeStyle = C('#f3f1ea'); ctx.beginPath(); ctx.moveTo(px2, py2); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = C('#d9483b'); ctx.setLineDash([2.4, 2.4]); ctx.beginPath(); ctx.moveTo(px2, py2); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C('#3c3f44'); ctx.beginPath(); ctx.arc(px2, py2, 1.2, 0, 7); ctx.fill();
    }
  }
  // avenue trees: two per tile on opposite corners
  function drawAvenueTree(o) {
    const [x, y] = P(o.u, o.v, 0);
    drawTreeAt(x, y, 0.4, o.kind, Math.sin(T * 1.3 + o.u * 3) * 0.6, cam.z < 0.42);
  }

  // position on tile (x,y) for a vehicle that came in heading din and leaves heading dout, p 0..1 from edge to edge.
  // Turns follow a curve that stays in the vehicle's own lane instead of jumping to the other edge of the tile.
  function laneAt(x, y, din, dout, p, hl) {
    const r = laneAt0(x, y, din, dout, p, hl);
    if (!roundT(x, y)) return r;
    // on a roundabout, swing out around the island
    const cx = x + 0.5, cy = y + 0.5, dx = r[0] - cx, dy = r[1] - cy, d = Math.hypot(dx, dy) || 0.001, want = 0.16 + 0.17 * Math.sin(Math.PI * p);
    return d >= want ? r : [cx + (dx / d) * want, cy + (dy / d) * want];
  }
  // an intercity road has two lanes each way: a car on it keeps to its own (hl: 0.3 the slow lane, 0.12 the fast one)
  // between two intercity tiles, and slides to the town lane (0.16) across a tile where it joins another road
  const hwT = (x, y) => { const b = LH.game && LH.game.at(x, y); return !!b && b.id === 'highway'; };
  function laneAt0(x, y, din, dout, p, hl) {
    const lane = 0.16, cx = x + 0.5, cy = y + 0.5;
    const [ax, ay] = DIRS[din], [bx, by] = DIRS[dout];
    const hw = hl && hwT(x, y), le = hw && hwT(x - ax, y - ay) ? hl : lane, lx = hw && hwT(x + bx, y + by) ? hl : lane;
    const E = [cx - ax * 0.5 - ay * le, cy - ay * 0.5 + ax * le];
    const X = [cx + bx * 0.5 - by * lx, cy + by * 0.5 + bx * lx];
    if (din === dout) return [E[0] + (X[0] - E[0]) * p, E[1] + (X[1] - E[1]) * p];
    const Q = (din + 2) % 4 === dout ? [cx + ax * 0.22, cy + ay * 0.22] : ax !== 0 ? [X[0], E[1]] : [E[0], X[1]];
    const a = (1 - p) * (1 - p), b = 2 * (1 - p) * p, c = p * p;
    return [a * E[0] + b * Q[0] + c * X[0], a * E[1] + b * Q[1] + c * X[1]];
  }
  function roundT(x, y) { const b = LH.game && LH.game.at(x, y); return !!(b && b.id === 'roundabout'); }
  R.busSnapshot = () => cars.filter((c) => c.bus).map((c) => ({ x: c.x, y: c.y, hold: +(c.hold || 0).toFixed(2), boarded: c.boarded || 0 })); // used by tests
  R.carSnapshot = (full) => cars.map((c) => (full ? [c.x, c.y, ...carPos(c), c.din, c.d, +c.p.toFixed(2), c.id, c.out ? 1 : 0, c.a == null ? 1 : +c.a.toFixed(2)] : [c.x, c.y, ...carPos(c)])); // used by tests
  const carDir = (c) => (c.p < 0.5 && c.din != null ? c.din : c.d);
  function carPos(c) { return laneAt(c.x, c.y, c.din != null ? c.din : c.d, c.d, Math.min(1, Math.max(0, c.p)), c.hl); }
  function walkerPos(w) {
    const dx = DIRS[w.d][0], dy = DIRS[w.d][1];
    return [w.x + 0.5 + dx * (w.p - 0.5) - dy * w.side, w.y + 0.5 + dy * (w.p - 0.5) + dx * w.side];
  }

  // ---------- raised ground: hills and rock stand up as terraces ----------
  // A hill tile is lifted HILL_Z, rock ROCK_Z, with earth walls on the sides that face the camera. Roads, paths and
  // rails cut through at ground level; a building stands as high as the lowest tile under it.
  const HILL_Z = 10, ROCK_Z = 17;
  function typeH(x, y) { const t = Wd().typeAt(x, y); return t === 5 ? HILL_Z : t === 6 ? ROCK_Z : 0; }
  function tileH(x, y) {
    const h = typeH(x, y);
    if (!h) return 0;
    const b = LH.game && LH.game.at(x, y);
    if (!b) return h;
    if (LH.DEFS[b.id].cat === 'roads') return 0;
    return bLift(b);
  }
  function bLift(b) {
    const s = LH.DEFS[b.id].size;
    let m = 1e9;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const g = LH.game.at(b.x + i, b.y + j); m = Math.min(m, g && g !== b && LH.DEFS[g.id].cat === 'roads' ? 0 : typeH(b.x + i, b.y + j)); }
    return m === 1e9 ? 0 : m;
  }
  R.tileH = tileH;
  const WALL = { 5: ['#a2966a', '#b8aa7a'], 6: ['#99948a', '#ada89d'] };
  function drawRaised(list) {
    list.sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2]);
    const e = 0.6 / cam.z;
    for (const [x, y, L, col, t] of list) {
      const tx = (x - y) * HW, ty = (x + y) * HH - L;
      const wc = WALL[t] || WALL[5];
      const lu = tileH(x + 1, y), lv = tileH(x, y + 1);
      if (lu < L) { // the wall facing +u (right)
        ctx.fillStyle = C(wc[0]);
        ctx.beginPath(); ctx.moveTo(tx + HW, ty + HH); ctx.lineTo(tx, ty + 2 * HH); ctx.lineTo(tx, ty + 2 * HH + L - lu); ctx.lineTo(tx + HW, ty + HH + L - lu); ctx.closePath(); ctx.fill();
      }
      if (lv < L) { // the wall facing +v (left)
        ctx.fillStyle = C(wc[1]);
        ctx.beginPath(); ctx.moveTo(tx - HW, ty + HH); ctx.lineTo(tx, ty + 2 * HH); ctx.lineTo(tx, ty + 2 * HH + L - lv); ctx.lineTo(tx - HW, ty + HH + L - lv); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = C(wc[0], -0.1); ctx.lineWidth = 0.7; ctx.beginPath();
      for (const f of [0.45, 0.75]) { if (lu < L) { const d = (L - lu) * f; ctx.moveTo(tx + HW, ty + HH + d); ctx.lineTo(tx, ty + 2 * HH + d); } if (lv < L) { const d = (L - lv) * f; ctx.moveTo(tx, ty + 2 * HH + d); ctx.lineTo(tx - HW, ty + HH + d); } }
      ctx.stroke();
      ctx.fillStyle = C(col, -0.08);
      if (lu < L) { ctx.beginPath(); ctx.moveTo(tx + HW, ty + HH); ctx.lineTo(tx, ty + 2 * HH); for (let i = 0; i <= 6; i++) { const t2 = 1 - i / 6; ctx.lineTo(tx + HW * t2, ty + HH + HH * (1 - t2) + (i % 2 ? 2.6 : 1.4)); } ctx.closePath(); ctx.fill(); }
      if (lv < L) { ctx.beginPath(); ctx.moveTo(tx - HW, ty + HH); ctx.lineTo(tx, ty + 2 * HH); for (let i = 0; i <= 6; i++) { const t2 = 1 - i / 6; ctx.lineTo(tx - HW * t2, ty + HH + HH * (1 - t2) + (i % 2 ? 2.6 : 1.4)); } ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = C(col);
      ctx.beginPath(); ctx.moveTo(tx, ty - e); ctx.lineTo(tx + HW + e, ty + HH); ctx.lineTo(tx, ty + 2 * HH + e); ctx.lineTo(tx - HW - e, ty + HH); ctx.closePath(); ctx.fill();
      if (cam.z > 0.7) rockDetail(x, y, tx, ty, t, col, lu < L ? L - lu : 0, lv < L ? L - lv : 0);
      // a soft grassy lip along the open edges
      if (lu < L || lv < L) {
        ctx.strokeStyle = C(col, -0.12); ctx.lineWidth = 0.8; ctx.beginPath();
        if (lu < L) { ctx.moveTo(tx + HW, ty + HH); ctx.lineTo(tx, ty + 2 * HH); }
        if (lv < L) { ctx.moveTo(tx, ty + 2 * HH); ctx.lineTo(tx - HW, ty + HH); }
        ctx.stroke();
      }
    }
  }

  function rockDetail(x, y, tx, ty, t, col, du, dv) {
    const h = (k) => Wd().hash(x, y, 70 + k);
    if (t === 6) {
      for (const [d, sx, a, b2] of [[du, 1, HW, -HH], [dv, -1, -HW, -HH]]) {
        if (!d) continue;
        ctx.strokeStyle = C('#99948a', -0.14); ctx.lineWidth = 0.6; ctx.beginPath();
        for (let k = 0; k < 4; k++) { const f = 0.15 + h(20 + k + sx) * 0.7, z = d * (k % 2 ? 0.2 + h(30 + k) * 0.2 : 0.55 + h(40 + k) * 0.25); ctx.moveTo(tx + a * f, ty + 2 * HH + b2 * f + z); ctx.lineTo(tx + a * f, ty + 2 * HH + b2 * f + z + d * 0.22); }
        ctx.stroke();
      }
      ctx.strokeStyle = C(col, -0.2); ctx.lineWidth = 0.6; ctx.beginPath();
      let cx = tx + (h(9) - 0.5) * HW * 0.9, cy = ty + HH * (0.55 + h(8) * 0.4); ctx.moveTo(cx, cy);
      for (let k = 0; k < 3; k++) { cx += 3 + h(10 + k) * 5; cy += (h(13 + k) - 0.5) * 5; ctx.lineTo(cx, cy); }
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const px2 = tx + (h(k) - 0.5) * HW * 1.1, py2 = ty + HH + (h(k + 5) - 0.5) * HH * 0.9, r = 1.8 + h(k + 2) * 2;
        ctx.fillStyle = C(col, -0.14); ctx.beginPath(); ctx.ellipse(px2, py2 + 0.6, r, r * 0.6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = C(col, 0.12); ctx.beginPath(); ctx.ellipse(px2 - 0.4, py2 - 0.2, r * 0.7, r * 0.42, 0, 0, 7); ctx.fill();
      }
    } else if (t === 5 && h(3) < 0.4) {
      const px2 = tx + (h(4) - 0.5) * HW * 0.8, py2 = ty + HH + (h(6) - 0.5) * HH * 0.7, r = 3 + h(7) * 2.4;
      ctx.fillStyle = 'rgba(60,70,40,0.18)'; ctx.beginPath(); ctx.ellipse(px2 + 1.5, py2 + 1.4, r * 1.1, r * 0.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#aaa597'); ctx.beginPath(); ctx.ellipse(px2, py2, r, r * 0.62, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C('#c4bfb2'); ctx.beginPath(); ctx.ellipse(px2 - r * 0.25, py2 - r * 0.2, r * 0.6, r * 0.34, 0, 0, 7); ctx.fill();
    }
  }
  // ---------- ground ----------------------------------------------------------
  const GROUND = {
    0: ['#b8cd90', '#b2c98a', '#bed294'],
    1: ['#9fbb7c', '#99b677', '#a4bf80'],
    2: ['#eadcb6', '#e5d6ad', '#ede0bc'],
    3: ['#a6cfd6', '#a1ccd3', '#a9d2d8'],
    4: ['#8ebccb', '#8ab8c8', '#93c0ce'],
    5: ['#c4c993', '#bec48c', '#c9cd98'],
    6: ['#bab6a8', '#b3af9f', '#c0bcae'],
    7: ['#9ecad4', '#9ac6d0', '#a3ced7'],
  };
  const buckets = new Map();
  function bucket(col) { let p = buckets.get(col); if (!p) { p = new Path2D(); buckets.set(col, p); } return p; }
  function addDiamond(path, x, y, e) {
    const tx = (x - y) * HW, ty = (x + y) * HH;
    path.moveTo(tx, ty - e); path.lineTo(tx + HW + e, ty + HH); path.lineTo(tx, ty + 2 * HH + e); path.lineTo(tx - HW - e, ty + HH); path.closePath();
  }
  function addQuad(path, pts) {
    for (let i = 0; i < 4; i++) { const [u, v] = pts[i]; const x = (u - v) * HW, y = (u + v) * HH; if (i) path.lineTo(x, y); else path.moveTo(x, y); }
    path.closePath();
  }

  // view range
  let VR = { x0: 0, y0: 0, x1: 0, y1: 0, rmin: 0, rmax: 0, cmin: 0, cmax: 0 };
  function computeView() {
    const z = cam.z;
    const wl = cam.x - W / 2 / z, wr = cam.x + W / 2 / z, wt = cam.y - H / 2 / z, wb = cam.y + H / 2 / z;
    VR = { wl, wr, wt, wb, rmin: Math.floor(wt / HH) - 3, rmax: Math.ceil(wb / HH) + 14, cmin: Math.floor(wl / HW) - 2, cmax: Math.ceil(wr / HW) + 2 };
  }
  function forVisibleTiles(fn) {
    for (let r = VR.rmin; r <= VR.rmax; r++) {
      for (let c = VR.cmin; c <= VR.cmax; c++) {
        if ((r + c) & 1) continue;
        fn((r + c) / 2, (r - c) / 2);
      }
    }
  }

  const depthCache = new Map();
  function seaDepth(x, y) {
    const k = x + ',' + y; let d = depthCache.get(k);
    if (d != null) return d;
    const Wo = Wd(); let m = 6;
    for (let r = 1; r <= 5 && m === 6; r++) for (let i = -r; i <= r && m === 6; i++) for (const [a, b2] of [[x + i, y - r], [x + i, y + r], [x - r, y + i], [x + r, y + i]]) if (!Wo.isWater(Wo.typeAt(a, b2))) { m = r; break; }
    d = Math.round(Math.max(0, Math.min(1, (m - 1.5) / 4)) * 4) / 4 * 0.55;
    if (depthCache.size > 60000) depthCache.clear();
    depthCache.set(k, d);
    return d;
  }
  function drawGround() {
    buckets.clear();
    const Wo = Wd(), st = LH.state;
    const e = 0.6 / cam.z;
    const cliffs = [], shimmer = [], raised = [], tufts = [];
    forVisibleTiles((x, y) => {
      const p = Wo.getPlot(Math.floor(x / 12), Math.floor(y / 12));
      const k = (y - p.py * 12) * 12 + (x - p.px * 12);
      const t = p.type[k], v = p.v[k];
      let col = GROUND[t][v % 3];
      if (t === 0 || t === 1 || t === 5) { if (((x + y) & 1) === 0) col = GROUND[t][(v + 1) % 3]; }
      col = groundCol(t, col);
      if (t === 4) { const dk = seaDepth(x, y); if (dk) col = mixHex(col, env.night > 0.5 ? '#4f7f96' : '#5d93ab', dk); }
      const L = (t === 5 || t === 6) ? tileH(x, y) : 0;
      if (L) raised.push([x, y, L, col, t]); else addDiamond(bucket(col), x, y, e);
      if (cam.z > 0.8 && (t === 0 || t === 1) && v % 5 < 2) tufts.push([x, y, v, col]);
      if (!Wo.isWater(t)) {
        const tr = Wo.typeAt(x + 1, y), tb = Wo.typeAt(x, y + 1);
        if (Wo.isWater(tr)) cliffs.push([x, y, 0]);
        if (Wo.isWater(tb)) cliffs.push([x, y, 1]);
      } else if (cam.z > 0.45 && v < 40) shimmer.push([x, y, v]);
    });
    ctx.save();
    buckets.forEach((path, col) => { ctx.fillStyle = C(col); ctx.fill(path); });
    // coast cliffs / banks
    const cl = new Path2D(), cr = new Path2D();
    for (const [x, y, side] of cliffs) {
      const tx = (x - y) * HW, ty = (x + y) * HH;
      if (side === 0) { cr.moveTo(tx + HW, ty + HH); cr.lineTo(tx, ty + 2 * HH); cr.lineTo(tx, ty + 2 * HH + 5); cr.lineTo(tx + HW, ty + HH + 5); cr.closePath(); }
      else { cl.moveTo(tx - HW, ty + HH); cl.lineTo(tx, ty + 2 * HH); cl.lineTo(tx, ty + 2 * HH + 5); cl.lineTo(tx - HW, ty + HH + 5); cl.closePath(); }
    }
    if (tufts.length) {
      ctx.lineWidth = 0.8; ctx.lineCap = 'round';
      for (const [x, y, v, col] of tufts) {
        ctx.strokeStyle = C(col, -0.16); ctx.beginPath();
        for (let j = 0; j < 2; j++) { const [cx, cy] = P(x + 0.2 + ((v * 7 + j * 31) % 60) / 100, y + 0.2 + ((v * 13 + j * 17) % 60) / 100); ctx.moveTo(cx - 1.6, cy); ctx.lineTo(cx - 2.2, cy - 2.6); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 3.4); ctx.moveTo(cx + 1.6, cy); ctx.lineTo(cx + 2.4, cy - 2.4); }
        ctx.stroke();
      }
    }
    ctx.fillStyle = C('#b9a27d'); ctx.fill(cl);
    ctx.fillStyle = C('#a38d6a'); ctx.fill(cr);
    if (cliffs.length) {
      const fm = new Path2D(), f2 = new Path2D();
      for (const [x, y, side] of cliffs) {
        const tx = (x - y) * HW, ty = (x + y) * HH, w = Math.sin(T * 1.6 + x * 0.7 + y * 0.4) * 1.2;
        if (side === 0) { fm.moveTo(tx + HW, ty + HH + 5.5); fm.lineTo(tx, ty + 2 * HH + 5.5); f2.moveTo(tx + HW + 1.5, ty + HH + 8.5 + w); f2.lineTo(tx + 1.5, ty + 2 * HH + 8.5 + w); }
        else { fm.moveTo(tx - HW, ty + HH + 5.5); fm.lineTo(tx, ty + 2 * HH + 5.5); f2.moveTo(tx - HW - 1.5, ty + HH + 8.5 + w); f2.lineTo(tx - 1.5, ty + 2 * HH + 8.5 + w); }
      }
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.stroke(fm);
      ctx.strokeStyle = `rgba(255,255,255,${(0.3 + 0.2 * Math.sin(T * 1.6)).toFixed(2)})`; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]); ctx.stroke(f2); ctx.setLineDash([]);
    }
    drawRaised(raised);
    // water shimmer
    if (env.night <= 0.5) {
      for (const [x, y, v] of shimmer) {
        const a = 0.5 + 0.5 * Math.sin(T * (1.1 + (v % 5) * 0.3) + v * 1.7);
        const [cx, cy] = P(x + 0.2 + (v % 7) * 0.09, y + 0.25 + (v % 4) * 0.15);
        ctx.fillStyle = `rgba(255,255,255,${(0.25 + 0.55 * a).toFixed(2)})`;
        ctx.beginPath(); ctx.moveTo(cx - 4 - a * 2, cy); ctx.lineTo(cx, cy - 0.9); ctx.lineTo(cx + 4 + a * 2, cy); ctx.lineTo(cx, cy + 0.9); ctx.closePath(); ctx.fill();
        if (v % 3 === 0) { const [dx, dy] = P(x + 0.65, y + 0.7); ctx.fillStyle = `rgba(255,255,255,${(0.2 + 0.4 * (1 - a)).toFixed(2)})`; ctx.fillRect(dx - 2.5, dy - 0.4, 5, 0.8); }
      }
      shimmer.length = 0;
    }
    ctx.strokeStyle = env.night > 0.5 ? 'rgba(200,220,255,0.25)' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const [x, y, v] of shimmer) {
      const ph = (T * 0.4 + v * 0.07) % 1;
      const [cx, cy] = P(x + 0.3 + ph * 0.4, y + 0.5);
      ctx.moveTo(cx - 5, cy); ctx.lineTo(cx + 5, cy);
    }
    ctx.stroke();
    if (env.night > 0.5 && !env.rain) {
      for (const [x, y, v] of shimmer) {
        if (v % 4) continue;
        const a = (0.5 + 0.5 * Math.sin(T * (1.3 + (v % 7) * 0.25) + v)) * env.night * 0.85;
        if (a < 0.15) continue;
        const [cx, cy] = P(x + 0.25 + (v % 5) * 0.12, y + 0.2 + (v % 3) * 0.25);
        ctx.fillStyle = `rgba(235,242,255,${a})`;
        ctx.fillRect(cx - 0.9, cy - 0.9, 1.8, 1.8);
        if (a > 0.7) { ctx.fillRect(cx - 3, cy - 0.3, 6, 0.6); ctx.fillRect(cx - 0.3, cy - 2, 0.6, 4); }
      }
    }
    ctx.restore();
  }

  function conn(x, y, test) { return [test(x + 1, y), test(x, y + 1), test(x - 1, y), test(x, y - 1)]; }
  function isRoadT(x, y) { const b = LH.game.at(x, y); return !!(b && LH.DEFS[b.id].road); }
  function isWalkT(x, y) { const b = LH.game.at(x, y); return !!(b && (LH.DEFS[b.id].road || b.id === 'path' || b.id === 'plaza')); }
  function isRailT(x, y) { const b = LH.game.at(x, y); return !!(b && (LH.DEFS[b.id].rail || b.id === 'trainstation')); }
  function isParkT(x, y) { const b = LH.game.at(x, y); return !!(b && b.id === 'parking'); }
  function isTunnelT(x, y) { const b = LH.game.at(x, y); return !!(b && b.id === 'tunnel'); }
  // two steel rails on sleepers along each connected arm (m: [+u, +v, -u, -v]); a lone piece runs along u
  function railArms(x, y, m, paths, ballast) {
    const arms = m[0] || m[1] || m[2] || m[3] ? m : [1, 0, 1, 0];
    const q = (u0, v0, u1, v1) => [[x + u0, y + v0], [x + u1, y + v0], [x + u1, y + v1], [x + u0, y + v1]];
    if (ballast) addQuad(paths.ballast, q(0.27, 0.27, 0.73, 0.73));
    for (let k = 0; k < 4; k++) {
      if (!arms[k]) continue;
      const along = k % 2 === 0, lo = k === 0 || k === 1 ? 0.5 : 0, hi = k === 0 || k === 1 ? 1 : 0.5;
      if (ballast) addQuad(paths.ballast, along ? q(lo, 0.27, hi, 0.73) : q(0.27, lo, 0.73, hi));
      for (let i = 0; i < 3; i++) { const c = lo + 0.08 + i * 0.16; addQuad(paths.sleeper, along ? q(c, 0.3, c + 0.06, 0.7) : q(0.3, c, 0.7, c + 0.06)); }
      const a = k === 0 || k === 1 ? 0.38 : 0, b = k === 0 || k === 1 ? 1 : 0.62;
      for (const r of [0.38, 0.6]) addQuad(paths.steel, along ? q(a, r, b, r + 0.025) : q(r, a, r + 0.025, b));
    }
  }
  function roadPieces(kind, x, y, m, out) {
    // m: [+u, +v, -u, -v]
    const a = kind === 'path' ? 0.36 : 0.2, b = 1 - a;
    const q = (u0, v0, u1, v1) => [[x + u0, y + v0], [x + u1, y + v0], [x + u1, y + v1], [x + u0, y + v1]];
    out.push(q(a, a, b, b));
    if (m[0]) out.push(q(0.5, a, 1, b));
    if (m[2]) out.push(q(0, a, 0.5, b));
    if (m[1]) out.push(q(a, 0.5, b, 1));
    if (m[3]) out.push(q(a, 0, b, 0.5));
  }
  function drawRoadTile(kind, x, y, m, paths, rm) {
    const pieces = [];
    if (kind === 'road' || kind === 'bridge' || kind === 'avenue' || kind === 'signal' || kind === 'tunnel' || kind === 'railcross') {
      if (kind !== 'bridge') addDiamond(paths.side, x, y, 0.4 / cam.z);
      else { addQuad(paths.deckSide, [[x + 0.08, y + 0.08], [x + 0.92, y + 0.08], [x + 0.92, y + 0.92], [x + 0.08, y + 0.92]]); }
      roadPieces('road', x, y, m, pieces);
      pieces.forEach((q) => addQuad(kind === 'bridge' ? paths.deck : paths.asphalt, q));
      if (cam.z > 0.55 && kind !== 'bridge') roadDetail(kind, x, y, m, paths);
      if (cam.z > 0.55) {
        const straightU = m[0] && m[2] && !m[1] && !m[3], straightV = m[1] && m[3] && !m[0] && !m[2];
        if (kind === 'avenue') {
          // a planted median instead of the centre line
          if (straightU) addQuad(paths.median, [[x, y + 0.45], [x + 1, y + 0.45], [x + 1, y + 0.55], [x, y + 0.55]]);
          if (straightV) addQuad(paths.median, [[x + 0.45, y], [x + 0.55, y], [x + 0.55, y + 1], [x + 0.45, y + 1]]);
        } else if (kind === 'railcross') {
          // no centre line over the track
        } else if (straightU) { addQuad(paths.dash, [[x + 0.15, y + 0.48], [x + 0.4, y + 0.48], [x + 0.4, y + 0.52], [x + 0.15, y + 0.52]]); addQuad(paths.dash, [[x + 0.65, y + 0.48], [x + 0.9, y + 0.48], [x + 0.9, y + 0.52], [x + 0.65, y + 0.52]]); }
        if (straightV && kind !== 'avenue' && kind !== 'railcross') { addQuad(paths.dash, [[x + 0.48, y + 0.15], [x + 0.52, y + 0.15], [x + 0.52, y + 0.4], [x + 0.48, y + 0.4]]); addQuad(paths.dash, [[x + 0.48, y + 0.65], [x + 0.52, y + 0.65], [x + 0.52, y + 0.9], [x + 0.48, y + 0.9]]); }
        const n = m[0] + m[1] + m[2] + m[3];
        if (n >= 3) {
          for (let k = 0; k < 4; k++) {
            if (!m[k]) continue;
            for (let s = 0; s < 6; s++) {
              const o0 = 0.245 + s * 0.088, o1 = o0 + 0.045;
              if (k === 0) addQuad(paths.dash, [[x + 0.85, y + o0], [x + 0.96, y + o0], [x + 0.96, y + o1], [x + 0.85, y + o1]]);
              if (k === 2) addQuad(paths.dash, [[x + 0.04, y + o0], [x + 0.15, y + o0], [x + 0.15, y + o1], [x + 0.04, y + o1]]);
              if (k === 1) addQuad(paths.dash, [[x + o0, y + 0.85], [x + o1, y + 0.85], [x + o1, y + 0.96], [x + o0, y + 0.96]]);
              if (k === 3) addQuad(paths.dash, [[x + o0, y + 0.04], [x + o1, y + 0.04], [x + o1, y + 0.15], [x + o0, y + 0.15]]);
            }
            if (k === 0) addQuad(paths.dash, [[x + 0.815, y + 0.52], [x + 0.83, y + 0.52], [x + 0.83, y + 0.78], [x + 0.815, y + 0.78]]);
            if (k === 2) addQuad(paths.dash, [[x + 0.17, y + 0.22], [x + 0.185, y + 0.22], [x + 0.185, y + 0.48], [x + 0.17, y + 0.48]]);
            if (k === 1) addQuad(paths.dash, [[x + 0.22, y + 0.815], [x + 0.48, y + 0.815], [x + 0.48, y + 0.83], [x + 0.22, y + 0.83]]);
            if (k === 3) addQuad(paths.dash, [[x + 0.52, y + 0.17], [x + 0.78, y + 0.17], [x + 0.78, y + 0.185], [x + 0.52, y + 0.185]]);
          }
        }
      }
      if (kind === 'railcross') { const r = rm || conn(x, y, isRailT); railArms(x, y, r[0] || r[1] || r[2] || r[3] ? r : m[0] || m[2] ? [0, 1, 0, 1] : [1, 0, 1, 0], paths, false); }
    } else if (kind === 'highway') {
      // intercity road: four lanes split by a low concrete barrier, guardrails on both edges, no pavement.
      // A bend or a junction is one open square of asphalt. Two highways side by side are two roads, not a junction
      // (only on the map: a build card passes rm and is drawn alone).
      const live = rm === undefined;
      const hwAt = (xx, yy) => { if (!live) return false; const o = LH.game.at(xx, yy); return !!o && o.id === 'highway'; };
      const runU = (xx, yy) => hwAt(xx - 1, yy) || hwAt(xx + 1, yy), runV = (xx, yy) => hwAt(xx, yy - 1) || hwAt(xx, yy + 1);
      const acrossU = live ? [[x, y - 1], [x, y + 1]].filter(([a, b]) => roadAt(a, b)) : [], acrossV = live ? [[x - 1, y], [x + 1, y]].filter(([a, b]) => roadAt(a, b)) : [];
      const twinU = (m[0] || m[2]) && acrossU.length && acrossU.every(([a, b]) => hwAt(a, b) && runU(a, b));
      const twinV = (m[1] || m[3]) && acrossV.length && acrossV.every(([a, b]) => hwAt(a, b) && runV(a, b));
      const J = !twinU && !twinV && (m[0] || m[2]) && (m[1] || m[3]);
      const aU = twinU || (!twinV && !J && (m[0] || m[2] || !(m[1] || m[3])));
      const Q = (a0, a1, b0, b1) => (aU ? [[x + a0, y + b0], [x + a1, y + b0], [x + a1, y + b1], [x + a0, y + b1]] : [[x + b0, y + a0], [x + b1, y + a0], [x + b1, y + a1], [x + b0, y + a1]]);
      addDiamond(paths.hwVerge, x, y, 0.4 / cam.z);
      if (J) {
        addQuad(paths.asphalt, [[x + 0.06, y + 0.06], [x + 0.94, y + 0.06], [x + 0.94, y + 0.94], [x + 0.06, y + 0.94]]);
        for (let k = 0; k < 4; k++) if (m[k]) addQuad(paths.asphalt, k === 0 ? [[x + 0.9, y + 0.06], [x + 1, y + 0.06], [x + 1, y + 0.94], [x + 0.9, y + 0.94]] : k === 2 ? [[x, y + 0.06], [x + 0.1, y + 0.06], [x + 0.1, y + 0.94], [x, y + 0.94]] : k === 1 ? [[x + 0.06, y + 0.9], [x + 0.94, y + 0.9], [x + 0.94, y + 1], [x + 0.06, y + 1]] : [[x + 0.06, y], [x + 0.94, y], [x + 0.94, y + 0.1], [x + 0.06, y + 0.1]]);
      } else {
        addQuad(paths.asphalt, Q(0, 1, 0.06, 0.94));
        if (cam.z > 0.4) {
          const rail = (b) => { addQuad(paths.hwRail, Q(0, 1, b, b + 0.018)); for (let i = 0; i < 4; i++) addQuad(paths.hwPost, Q(0.1 + i * 0.25, 0.13 + i * 0.25, b + 0.004, b + 0.03)); };
          const edge = (b) => addQuad(paths.hwLine, Q(0, 1, b, b + 0.016));
          const dashes = (b) => { for (const [a0, a1] of [[0.08, 0.38], [0.58, 0.88]]) addQuad(paths.hwLine, Q(a0, a1, b, b + 0.016)); };
          rail(0.03); rail(0.952); edge(0.1); edge(0.884); dashes(0.29); dashes(0.695);
          addQuad(paths.hwYel, Q(0, 1, 0.43, 0.444)); addQuad(paths.hwYel, Q(0, 1, 0.556, 0.57));
        }
        addQuad(paths.hwBarS, Q(0, 1, 0.47, 0.53)); addQuad(paths.hwBarT, Q(0, 1, 0.44, 0.485)); // the barrier: its side, and its top lifted a little
      }
    } else if (kind === 'roundabout') {
      addDiamond(paths.side, x, y, 0.4 / cam.z);
      addQuad(paths.asphalt, [[x + 0.04, y + 0.04], [x + 0.96, y + 0.04], [x + 0.96, y + 0.96], [x + 0.04, y + 0.96]]);
      paths.islands.push([x + 0.5, y + 0.5]);
    } else if (kind === 'rail') {
      railArms(x, y, m, paths, true);
    } else if (kind === 'path') {
      roadPieces('path', x, y, m, pieces);
      pieces.forEach((q) => addQuad(paths.gravel, q));
    } else if (kind === 'cobble') {
      addDiamond(paths.side, x, y, 0.4 / cam.z);
      roadPieces('road', x, y, m, pieces);
      pieces.forEach((q) => addQuad(paths.cobble, q));
      if (cam.z > 0.5) {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
          if ((i + j) % 2) continue;
          const u = x + 0.22 + i * 0.15, v = y + 0.22 + j * 0.15;
          addQuad(paths.cobbleDot, [[u, v], [u + 0.09, v], [u + 0.09, v + 0.09], [u, v + 0.09]]);
        }
      }
    } else if (kind === 'parking') {
      // pk: which neighbours are parking too (only known on the map, not in thumbnails); the lot joins up with them
      const pk = rm || [0, 0, 0, 0];
      addDiamond(paths.parkSide, x, y, 0.4 / cam.z);
      addQuad(paths.asphalt, [[x + (pk[2] ? 0 : 0.05), y + (pk[3] ? 0 : 0.05)], [x + (pk[0] ? 1 : 0.95), y + (pk[3] ? 0 : 0.05)], [x + (pk[0] ? 1 : 0.95), y + (pk[1] ? 1 : 0.95)], [x + (pk[2] ? 0 : 0.05), y + (pk[1] ? 1 : 0.95)]]);
      for (let k = 0; k < 4; k++) if (!m[k]) paths.fence.push([x, y, k]); // no road and no lot on that side
      for (let i = 0; i < 5; i++) {
        const u = x + 0.08 + i * 0.205;
        addQuad(paths.dash, [[u, y + 0.07], [u + 0.025, y + 0.07], [u + 0.025, y + 0.34], [u, y + 0.34]]);
        addQuad(paths.dash, [[u, y + 0.66], [u + 0.025, y + 0.66], [u + 0.025, y + 0.93], [u, y + 0.93]]);
      }
      for (let i = 0; i < 4; i++) for (const v of [0.21, 0.79]) {
        const h = Wd().hash(x * 7 + i, y * 3 + (v > 0.5 ? 1 : 0), 41);
        if (h < 0.55) paths.parked.push([x, y, 0.195 + i * 0.205, v, CAR_COLS[Math.floor(h * 97) % CAR_COLS.length]]);
      }
    } else if (kind === 'plaza') {
      addDiamond(paths.plaza, x, y, 0.4 / cam.z);
      addQuad(paths.plazaIn, [[x + 0.15, y + 0.15], [x + 0.85, y + 0.15], [x + 0.85, y + 0.85], [x + 0.15, y + 0.85]]);
    }
  }
  // road surface detail: tyre wear and patches, kerbs, paving joints, edge lines
  function roadDetail(kind, x, y, m, paths) {
    const a = 0.2, b = 0.8, q = (u0, v0, u1, v1, p) => addQuad(p, [[x + u0, y + v0], [x + u1, y + v0], [x + u1, y + v1], [x + u0, y + v1]]);
    const su = m[0] && m[2] && !m[1] && !m[3], sv = m[1] && m[3] && !m[0] && !m[2];
    const J = 0.012;
    if (su || sv) for (let t = 0.1; t < 1; t += 0.2) { if (su) { q(t, 0, t + J, a, paths.joint); q(t, b, t + J, 1, paths.joint); } else { q(0, t, a, t + J, paths.joint); q(b, t, 1, t + J, paths.joint); } }
    else { for (const t of [0.1, 0.9]) { q(t, 0, t + J, a, paths.joint); q(t, b, t + J, 1, paths.joint); q(0, t, a, t + J, paths.joint); q(b, t, 1, t + J, paths.joint); } }
    if (su) { q(0, 0.1, 1, 0.1 + J, paths.joint); q(0, 0.9, 1, 0.9 + J, paths.joint); } else if (sv) { q(0.1, 0, 0.1 + J, 1, paths.joint); q(0.9, 0, 0.9 + J, 1, paths.joint); }
    if (kind !== 'avenue') {
      const h = Wd().hash(x, y, 57);
      if (su) for (const v of [a + 0.08, a + 0.2, b - 0.2, b - 0.08]) q(0, v, 1, v + 0.035, paths.wear);
      if (sv) for (const u of [a + 0.08, a + 0.2, b - 0.2, b - 0.08]) q(u, 0, u + 0.035, 1, paths.wear);
      if (h < 0.3) { const u0 = 0.3 + h * 0.8, v0 = 0.25 + Wd().hash(y, x, 58) * 0.35; q(u0, v0, u0 + 0.16, v0 + 0.12, paths.patch); }
    }
    const K = 0.026, L = 0.009, cb = (u0, v0, u1, v1, fu0, fv0, fu1, fv1) => { q(u0, v0, u1, v1, paths.curb); q(fu0, fv0, fu1, fv1, paths.curbFace); };
    // sides of the centre square with no arm
    if (!m[0]) cb(b, a - K, b + K, b + K, b, a, b + L, b);
    if (!m[2]) cb(a - K, a - K, a, b + K, a - L, a, a, b);
    if (!m[1]) cb(a - K, b, b + K, b + K, a, b, b, b + L);
    if (!m[3]) cb(a - K, a - K, b + K, a, a, a - L, b, a);
    // both sides of each arm, from the square to the tile edge
    if (m[0]) { cb(b, a - K, 1, a, b, a - L, 1, a); cb(b, b, 1, b + K, b, b, 1, b + L); }
    if (m[2]) { cb(0, a - K, a, a, 0, a - L, a, a); cb(0, b, a, b + K, 0, b, a, b + L); }
    if (m[1]) { cb(a - K, b, a, 1, a - L, b, a, 1); cb(b, b, b + K, 1, b, b, b + L, 1); }
    if (m[3]) { cb(a - K, 0, a, a, a - L, 0, a, a); cb(b, 0, b + K, a, b, 0, b + L, a); }
    if (kind !== 'avenue') {
      const E = 0.012, o = 0.04;
      if (su) { q(0, a + o, 1, a + o + E, paths.edge); q(0, b - o - E, 1, b - o, paths.edge); }
      if (sv) { q(a + o, 0, a + o + E, 1, paths.edge); q(b - o - E, 0, b - o, 1, paths.edge); }
    }
  }
  function newRoadPaths() {
    const o = {};
    ['wear', 'patch', 'curb', 'curbFace', 'joint', 'edge', 'side', 'asphalt', 'dash', 'gravel', 'plaza', 'plazaIn', 'deck', 'deckSide', 'cobble', 'cobbleDot', 'parkSide', 'median', 'ballast', 'sleeper', 'steel', 'hwVerge', 'hwLine', 'hwYel', 'hwBarS', 'hwBarT', 'hwRail', 'hwPost'].forEach((k) => (o[k] = new Path2D()));
    o.parked = []; o.islands = []; o.puddles = []; o.leaves = []; o.fence = [];
    return o;
  }
  function fillRoadPaths(paths, raw) {
    const f = (hex, sh) => (raw ? hex : C(SNOW > 0 ? mixHex(hex, '#eef2f3', 0.42 * SNOW) : hex, sh));
    ctx.fillStyle = f('#d8d3c6'); ctx.fill(paths.side);
    ctx.fillStyle = f('#b9c79a'); ctx.fill(paths.hwVerge); // the grass shoulder of an intercity road
    ctx.fillStyle = f('#c8c1b1'); ctx.fill(paths.joint);
    ctx.fillStyle = f('#c9c2b0', -0.05); ctx.fill(paths.parkSide);
    ctx.fillStyle = raw ? '#b4936c' : C('#cbbf9f', -0.25); ctx.fill(paths.deckSide);
    ctx.fillStyle = f('#7d7f80'); ctx.fill(paths.asphalt);
    ctx.fillStyle = f('#838586'); ctx.fill(paths.wear); ctx.fillStyle = f('#737576'); ctx.fill(paths.patch);
    ctx.fillStyle = f('#efebe2'); ctx.fill(paths.curb); ctx.fillStyle = f('#a7a194'); ctx.fill(paths.curbFace);
    ctx.fillStyle = f('#e9e6dc'); ctx.fill(paths.edge);
    if (!raw && WET > 0.02) { ctx.fillStyle = `rgba(36,50,64,${(0.22 * WET).toFixed(3)})`; ctx.fill(paths.asphalt); ctx.fill(paths.cobble); } // wet after rain
    if (!raw && WET > 0.05 && cam.z > 0.45) { // puddles on the asphalt: one path for the water, one for the glints
      const x0 = Math.floor((VR.wl / HW + VR.wt / HH) / 2) - 2, y0 = Math.floor((VR.wt / HH - VR.wr / HW) / 2) - 2, x1 = Math.ceil((VR.wr / HW + VR.wb / HH) / 2) + 2, y1 = Math.ceil((VR.wb / HH - VR.wl / HW) / 2) + 2;
      const water = new Path2D(), glint = new Path2D();
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const h = Wd().hash(x, y, 77); if (h > 0.4 || !roadAt(x, y)) continue;
        const [px, py] = P(x + 0.25 + h, y + 0.35 + h * 0.6, 0), rx = (8 + h * 18), ry = rx * 0.45;
        water.moveTo(px + rx, py); water.ellipse(px, py, rx, ry, 0, 0, 7);
        const gx = px - rx * 0.2, gy = py - ry * 0.25; glint.moveTo(gx + Math.cos(Math.PI * 1.1) * rx * 0.5, gy + Math.sin(Math.PI * 1.1) * ry * 0.35); glint.ellipse(gx, gy, rx * 0.5, ry * 0.35, 0, Math.PI * 1.1, Math.PI * 1.7);
      }
      ctx.fillStyle = `rgba(160,188,208,${(0.5 * WET).toFixed(2)})`; ctx.fill(water);
      ctx.strokeStyle = `rgba(255,255,255,${(0.35 * WET).toFixed(2)})`; ctx.lineWidth = 0.8; ctx.stroke(glint);
    }
    ctx.fillStyle = f('#b79b74'); ctx.fill(paths.deck);
    ctx.fillStyle = f('#e2d4b2'); ctx.fill(paths.gravel);
    ctx.fillStyle = f('#ddd6c6'); ctx.fill(paths.plaza);
    ctx.fillStyle = f('#e8e2d4'); ctx.fill(paths.plazaIn);
    ctx.fillStyle = f('#b9ab93'); ctx.fill(paths.cobble);
    ctx.fillStyle = f('#cfc3ad'); ctx.fill(paths.cobbleDot);
    ctx.fillStyle = f('#f4f1e6'); ctx.fill(paths.dash);
    ctx.fillStyle = f('#f7f5ee'); ctx.fill(paths.hwLine); ctx.fillStyle = f('#e8c35a'); ctx.fill(paths.hwYel);
    ctx.fillStyle = f('#9c988d'); ctx.fill(paths.hwBarS); ctx.fillStyle = f('#e6e2d8'); ctx.fill(paths.hwBarT);
    ctx.fillStyle = f('#5e6a72'); ctx.fill(paths.hwPost); ctx.fillStyle = f('#c3c9cf'); ctx.fill(paths.hwRail);
    ctx.fillStyle = f('#8fb36f'); ctx.fill(paths.median);
    ctx.fillStyle = f('#c9bea6'); ctx.fill(paths.ballast);
    ctx.fillStyle = raw ? '#8a6a4c' : C('#8a6a4c'); ctx.fill(paths.sleeper);
    ctx.fillStyle = raw ? '#8d9196' : C('#9aa0a6'); ctx.fill(paths.steel);
    // roundabout islands: a kerb ring, grass and a few flowers
    for (const [u, v] of paths.islands) {
      const [cx, cy] = P(u, v, 0);
      ctx.beginPath(); ctx.ellipse(cx, cy, 0.21 * RX, 0.21 * RY, 0, 0, 7); ctx.fillStyle = f('#ebe6da'); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy, 0.17 * RX, 0.17 * RY, 0, 0, 7); ctx.fillStyle = raw ? '#9cc27c' : C(SNOW > 0 ? mixHex('#9cc27c', '#eef2f3', 0.6 * SNOW) : '#9cc27c'); ctx.fill();
      if (cam.z > 0.5 && SNOW < 0.4) for (let i = 0; i < 6; i++) { const a = i * 1.05; ctx.fillStyle = ['#e9b7c4', '#f3f1ea', '#e8c873'][i % 3]; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 2.2, 0.9, 0, 7); ctx.fill(); }
    }
    if (!raw && WET > 0.05 && SNOW < 0.3 && paths.puddles.length) { // puddles that mirror the sky, or the lamps at night
      const nt = env.night > 0.45, pool = new Path2D(), shine = new Path2D();
      for (const [x, y, a, c2] of paths.puddles) {
        const [cx, cy] = P(x + 0.28 + a * 0.44, y + 0.28 + c2 * 0.44, 0);
        const r = 0.1 + a * 0.07, sx = cx - r * RX * 0.25, sy = cy - r * RY * 0.2;
        pool.moveTo(cx + r * RX, cy); pool.ellipse(cx, cy, r * RX, r * RY, 0, 0, 7);
        shine.moveTo(sx + r * RX * 0.35, sy); shine.ellipse(sx, sy, r * RX * 0.35, r * RY * 0.22, 0, 0, 7);
      }
      ctx.fillStyle = nt ? `rgba(60,74,100,${(0.75 * WET).toFixed(2)})` : `rgba(178,204,222,${(0.7 * WET).toFixed(2)})`; ctx.fill(pool);
      ctx.fillStyle = nt ? `rgba(255,214,150,${(0.35 * WET).toFixed(2)})` : `rgba(255,255,255,${(0.45 * WET).toFixed(2)})`; ctx.fill(shine);
    }
    if (!raw && paths.leaves.length) { // autumn leaves blown against the kerb
      const LC = ['#d9893d', '#c9622f', '#e2b04a', '#a8572e'];
      for (const [x, y, side, h] of paths.leaves) {
        for (let i = 0; i < 5; i++) {
          const k = Wd().hash(x * 5 + i, y, 17), t2 = 0.15 + k * 0.7, e = 0.07 + Wd().hash(x, y * 3 + i, 19) * 0.06;
          const u = side === 'u' ? x + t2 : side === 'v' ? x + e : x + 0.1 + e, v = side === 'u' ? y + e : side === 'v' ? y + t2 : y + 0.1 + e;
          const [lx, ly] = P(u, v, 0.3);
          ctx.fillStyle = LC[(i + Math.floor(h * 8)) % 4]; ctx.beginPath(); ctx.ellipse(lx, ly, 1.6, 0.9, k * 3, 0, 7); ctx.fill();
        }
      }
    }
    const so = OX, sy = OY, sz = ZS;
    // parking fences: the back sides (-u, -v) before the parked cars, the front sides after them
    const fence = (x, y, k) => {
      const E = 0.035, pt = (t, z) => (k === 0 ? P(x + 1 - E, y + t, z) : k === 2 ? P(x + E, y + t, z) : k === 1 ? P(x + t, y + 1 - E, z) : P(x + t, y + E, z));
      ctx.strokeStyle = raw ? '#8d7258' : C('#8d7258'); ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i <= 5; i++) { const a = pt(i / 5, 0), b = pt(i / 5, 4.4); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.stroke();
      ctx.strokeStyle = raw ? '#b39778' : C(k === 0 || k === 2 ? '#a5896b' : '#b39778'); ctx.lineWidth = 1.2; ctx.beginPath();
      for (const z of [2, 4]) { const a = pt(0, z), b = pt(1, z); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
      ctx.stroke();
    };
    if (cam.z > 0.4 || raw) for (const [x, y, k] of paths.fence) if (k >= 2) fence(x, y, k);
    for (const [x, y, u, v, c] of paths.parked) { const o = P(x, y, 0); OX = o[0]; OY = o[1]; ZS = 1; drawCar(u, v, 1, c, true); }
    OX = so; OY = sy; ZS = sz;
    if (cam.z > 0.4 || raw) for (const [x, y, k] of paths.fence) if (k < 2) fence(x, y, k);
  }

  // ---------- bridges: a raised deck on piers, ramping down where it meets land ----------
  const BRIDGE_H = 18, BRIDGE_LOW = 0.6, BRIDGE_STEP = 6, DECK_T = 3.4;
  function isBridgeT(x, y) { const b = LH.game.at(x, y); return !!(b && b.id === 'bridge'); }
  function isWaterT(x, y) { const W = Wd(); return W.bridgeable(W.typeAt(x, y)); }
  // every bridge tile knows how many tiles it is from the shore, so short crossings stay low and gentle
  // and long ones climb a step per tile up to full height
  let bridgeD = new Map(), bridgeKey = '';
  function bridgeLevel(k) { return Math.min(BRIDGE_H, BRIDGE_LOW + k * BRIDGE_STEP); }
  function updateBridges(list) {
    const tiles = list.filter((b) => b.id === 'bridge');
    const key = tiles.map((b) => b.x + ',' + b.y).join(';');
    if (key === bridgeKey) return;
    bridgeKey = key; bridgeD = new Map();
    const q = [];
    for (const b of tiles) {
      const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const n = LH.game.at(b.x + dx, b.y + dy); return (n && n.id !== 'bridge' && LH.DEFS[n.id].road) || (!n && !isWaterT(b.x + dx, b.y + dy) && isRoadT(b.x - dx, b.y - dy)); });
      if (shore) { bridgeD.set(b.x + ',' + b.y, 0); q.push(b); }
    }
    while (q.length) {
      const b = q.shift(), d = bridgeD.get(b.x + ',' + b.y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = (b.x + dx) + ',' + (b.y + dy);
        if (bridgeD.has(k) || !isBridgeT(b.x + dx, b.y + dy)) continue;
        bridgeD.set(k, d + 1); q.push({ x: b.x + dx, y: b.y + dy });
      }
    }
  }
  const distOf = (x, y) => { const d = bridgeD.get(x + ',' + y); return d == null ? 99 : d; };
  function isTurnT(x, y) { const m = conn(x, y, isRoadT); return (m[0] || m[2]) && (m[1] || m[3]); }
  // axis 0 runs along u, 1 along v, -1 is a turn or junction (drawn flat); e0/e1 are the deck heights at the two ends, c at the middle
  function bridgeShape(x, y) {
    const d = distOf(x, y), mid = bridgeLevel(d + 0.5);
    if (isTurnT(x, y)) return { axis: -1, e0: mid, e1: mid, c: mid };
    const m = conn(x, y, isRoadT), axis = (m[1] || m[3]) && !(m[0] || m[2]) ? 1 : 0;
    const edge = (nx, ny) => {
      if (isBridgeT(nx, ny)) return isTurnT(nx, ny) ? bridgeLevel(distOf(nx, ny) + 0.5) : bridgeLevel(Math.min(d, distOf(nx, ny)) + 1);
      if (isWaterT(nx, ny) && !LH.game.at(nx, ny)) return mid; // a bridge ending in open water
      return BRIDGE_LOW;
    };
    const e0 = axis ? edge(x, y - 1) : edge(x - 1, y), e1 = axis ? edge(x, y + 1) : edge(x + 1, y);
    return { axis, e0, e1, c: e0 === BRIDGE_LOW && e1 === BRIDGE_LOW ? mid : Math.max(mid, (e0 + e1) / 2) };
  }
  function deckZ(sh, t) { return t < 0.5 ? sh.e0 + (sh.c - sh.e0) * t * 2 : sh.c + (sh.e1 - sh.c) * (t - 0.5) * 2; }
  // height of the road surface under a car or walker (0 off bridges)
  function bridgeLift(u, v) {
    const x = Math.floor(u), y = Math.floor(v);
    if (!isBridgeT(x, y)) return 0;
    const sh = bridgeShape(x, y);
    return sh.axis === -1 ? sh.c : deckZ(sh, sh.axis ? v - y : u - x);
  }
  function snowy(hex) { return C(SNOW > 0 ? mixHex(hex, '#eef2f3', 0.5 * SNOW) : hex); }
  function railing(sh, s, back) {
    // s: the cross position of the rail; posts every quarter tile and a top rail following the slope
    const pt = (t, z) => { const [u, v] = sh.axis ? [s, t] : [t, s]; return P(u, v, z); };
    ctx.strokeStyle = C(back ? '#d6d1c5' : '#ebe7dd'); ctx.lineWidth = 0.9; ctx.beginPath();
    for (let i = 0; i <= 4; i++) { const t = i / 4, z = deckZ(sh, t), a = pt(t, z), b = pt(t, z + 3.6); ctx.moveTo(OX + a[0], OY + a[1]); ctx.lineTo(OX + b[0], OY + b[1]); }
    ctx.stroke();
    ctx.lineWidth = 1.3; ctx.beginPath();
    for (let i = 0; i <= 8; i++) { const t = i / 8, a = pt(t, deckZ(sh, t) + 3.6); if (i) ctx.lineTo(OX + a[0], OY + a[1]); else ctx.moveTo(OX + a[0], OY + a[1]); }
    ctx.stroke();
  }
  function drawBridge(b, part, shape) {
    const x = b.x, y = b.y, sh = shape || bridgeShape(x, y);
    const o = P(x, y, 0); OX = o[0]; OY = o[1]; ZS = 1;
    const c0 = 0.12, c1 = 0.88;
    if (sh.axis === -1) {
      const H = sh.c, m = shape ? [1, 0, 1, 0] : conn(x, y, isRoadT);
      // height where an arm meets its neighbour: halfway to another turn, the neighbour's own level on a straight span,
      // low on land, and level when it ends over open water
      const edgeH = (nx, ny) => {
        if (shape) return H;
        if (isBridgeT(nx, ny)) return isTurnT(nx, ny) ? (H + bridgeLevel(distOf(nx, ny) + 0.5)) / 2 : H;
        return isWaterT(nx, ny) && !LH.game.at(nx, ny) ? H : BRIDGE_LOW;
      };
      const p0 = 0.22, p1 = 0.78; // the pad; arms run from its sides out to the tile edge
      // deck height along each axis: flat on the pad, sloping out along an arm
      const E = [m[0] ? edgeH(x + 1, y) : H, m[1] ? edgeH(x, y + 1) : H, m[2] ? edgeH(x - 1, y) : H, m[3] ? edgeH(x, y - 1) : H];
      const zU = (u) => (u < p0 ? E[2] + (H - E[2]) * (u / p0) : u > p1 ? H + (E[0] - H) * ((u - p1) / (1 - p1)) : H);
      const zV = (v) => (v < p0 ? E[3] + (H - E[3]) * (v / p0) : v > p1 ? H + (E[1] - H) * ((v - p1) / (1 - p1)) : H);
      // a railing along one side of the deck: posts and a top rail, cut where an arm opens on that side
      const rails = (fixed, alongV, lo, mid, hi, back) => {
        const seg = [[0, c0, lo], [c0, c1, mid], [c1, 1, hi]], ranges = [];
        for (const [a, b, on] of seg) if (on) { const l = ranges[ranges.length - 1]; if (l && l[1] === a) l[1] = b; else ranges.push([a, b]); }
        const zf = alongV ? zV : zU, pt = (t, z) => (alongV ? P(fixed, t, z) : P(t, fixed, z));
        for (const [a, b] of ranges) {
          const n = Math.max(1, Math.round((b - a) / 0.22));
          ctx.strokeStyle = C(back ? '#d6d1c5' : '#ebe7dd'); ctx.lineWidth = 0.9; ctx.beginPath();
          for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n, q0 = pt(t, zf(t)), q1 = pt(t, zf(t) + 3.6); ctx.moveTo(OX + q0[0], OY + q0[1]); ctx.lineTo(OX + q1[0], OY + q1[1]); }
          ctx.stroke(); ctx.lineWidth = 1.3; ctx.beginPath();
          for (let i = 0; i <= 8; i++) { const t = a + ((b - a) * i) / 8, q = pt(t, zf(t) + 3.6); if (i) ctx.lineTo(OX + q[0], OY + q[1]); else ctx.moveTo(OX + q[0], OY + q[1]); }
          ctx.stroke();
        }
      };
      if (part === 'front') { // the near sides (+v, +u), drawn over cars on the deck
        rails(c1 - 0.03, false, m[2], !m[1], m[0], false);
        rails(c1 - 0.03, true, m[3], !m[0], m[1], false);
        return;
      }
      poly([[c0 + 0.2, c0 + 0.2, 0], [c1 + 0.2, c0 + 0.2, 0], [c1 + 0.2, c1 + 0.2, 0], [c0 + 0.2, c1 + 0.2, 0]], 'rgba(30,55,70,0.16)');
      if (H - DECK_T > 3) drawBox({ u: 0.42, v: 0.42, w: 0.16, d: 0.16, h: H - DECK_T, c: '#c4bdae', nosnow: 1 });
      // one arm: along u (k 0/2) or v (k 1/3), from t0 to t1 with deck heights z0 → z1, as wide as the straight deck
      const arm = (along, t0, t1, z0, z1) => {
        const mp = (t, s2, z) => (along === 1 ? [s2, t, z] : [t, s2, z]);
        poly([mp(t0, c1, z0 - DECK_T), mp(t1, c1, z1 - DECK_T), mp(t1, c1, z1), mp(t0, c1, z0)], C(along ? '#a8a194' : '#bdb6a7'));
        poly([mp(t0, c0, z0), mp(t1, c0, z1), mp(t1, c1, z1), mp(t0, c1, z0)], snowy('#dcd6c9'));
        poly([mp(t0, 0.22, z0 + 0.05), mp(t1, 0.22, z1 + 0.05), mp(t1, 0.78, z1 + 0.05), mp(t0, 0.78, z0 + 0.05)], snowy('#7d7f80'));
      };
      // back arms (-u, -v) first, then the pad, then the front arms (+u, +v)
      if (m[2]) arm(0, 0, p0, edgeH(x - 1, y), H);
      if (m[3]) arm(1, 0, p0, edgeH(x, y - 1), H);
      poly([[p0, c1, H - DECK_T], [p1, c1, H - DECK_T], [p1, c1, H], [p0, c1, H]], C('#bdb6a7'));
      poly([[c1, p0, H - DECK_T], [c1, p1, H - DECK_T], [c1, p1, H], [c1, p0, H]], C('#a8a194'));
      poly([[c0, c0, H], [c1, c0, H], [c1, c1, H], [c0, c1, H]], snowy('#dcd6c9'));
      poly([[0.22, 0.22, H + 0.05], [0.78, 0.22, H + 0.05], [0.78, 0.78, H + 0.05], [0.22, 0.78, H + 0.05]], snowy('#7d7f80'));
      if (m[0]) arm(0, p1, 1, H, edgeH(x + 1, y));
      if (m[1]) arm(1, p1, 1, H, edgeH(x, y + 1));
      // centre line on a bend (two arms at a right angle); junctions stay plain like on land
      if (cam.z > 0.55 && m[0] + m[1] + m[2] + m[3] === 2) {
        const dash = (alongV, t0, t1) => { const zf = alongV ? zV : zU, q = (t, s2, z) => (alongV ? [s2, t, z] : [t, s2, z]); poly([q(t0, 0.485, zf(t0) + 0.1), q(t1, 0.485, zf(t1) + 0.1), q(t1, 0.515, zf(t1) + 0.1), q(t0, 0.515, zf(t0) + 0.1)], snowy('#f4f1e6')); };
        if (m[0]) dash(false, 0.62, 0.88); if (m[2]) dash(false, 0.12, 0.38);
        if (m[1]) dash(true, 0.62, 0.88); if (m[3]) dash(true, 0.12, 0.38);
      }
      // the far sides (-v, -u)
      rails(c0 + 0.03, false, m[2], !m[3], m[0], true);
      rails(c0 + 0.03, true, m[3], !m[2], m[1], true);
      return;
    }
    const map = (t, s2, z) => (sh.axis ? [s2, t, z] : [t, s2, z]);
    if (part === 'front') { railing(sh, c1 - 0.03, false); return; }
    // shadow of the deck on the water, cast a little towards +u
    const sd = 0.22;
    poly([map(0, c0, 0), map(1, c0, 0), map(1, c1, 0), map(0, c1, 0)].map(([u, v]) => [u + sd, v + sd * 0.4, 0]), 'rgba(30,55,70,0.15)');
    // piers: two columns and a cap beam, on alternate tiles of the span
    const along = sh.axis ? y : x;
    if (sh.c >= 7 && (along % 2 === 0 || sh.e0 !== sh.e1)) {
      const top = deckZ(sh, 0.5) - DECK_T;
      for (const s2 of [0.2, 0.7]) { const [u, v] = map(0.45, s2, 0); drawBox({ u, v, w: 0.12, d: 0.12, h: top - 2, c: "#c4bdae", nosnow: 1 }); }
      const [u, v] = map(0.43, 0.16, 0), [u2, v2] = map(0.57, 0.84, 0);
      drawBox({ u: Math.min(u, u2), v: Math.min(v, v2), w: Math.abs(u2 - u), d: Math.abs(v2 - v), z: top - 2.2, h: 2.2, c: '#b8b1a2', nosnow: 1 });
      // a ripple ring where the piers meet the water
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.7;
      for (const s2 of [0.25, 0.75]) { const [pu, pv] = map(0.5, s2, 0), q = P(pu, pv, 0); ctx.beginPath(); ctx.ellipse(OX + q[0], OY + q[1], 4 + Math.sin(T * 2 + x + y) * 0.6, 2, 0, 0, 7); ctx.stroke(); }
    }
    // the slab: visible long side, then the top, in two straight halves
    for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) {
      const z0 = deckZ(sh, t0), z1 = deckZ(sh, t1);
      poly([map(t0, c1, z0 - DECK_T), map(t1, c1, z1 - DECK_T), map(t1, c1, z1), map(t0, c1, z0)], C(sh.axis ? '#a8a194' : '#bdb6a7'));
      poly([map(t0, c0, z0), map(t1, c0, z1), map(t1, c1, z1), map(t0, c1, z0)], snowy('#dcd6c9'));
      poly([map(t0, 0.22, z0 + 0.05), map(t1, 0.22, z1 + 0.05), map(t1, 0.78, z1 + 0.05), map(t0, 0.78, z0 + 0.05)], snowy('#7d7f80'));
    }
    railing(sh, c0 + 0.03, true);
    // open end of the deck when the next tile is not a bridge
    if (sh.e1 > BRIDGE_LOW + 1 && !isBridgeT(sh.axis ? x : x + 1, sh.axis ? y + 1 : y) && !shape) {
      const z = sh.e1;
      poly([map(1, c0, z - DECK_T), map(1, c1, z - DECK_T), map(1, c1, z), map(1, c0, z)], C(sh.axis ? '#bdb6a7' : '#a8a194'));
    }
    if (cam.z > 0.55) for (const [t0, t1] of [[0.12, 0.38], [0.62, 0.88]]) {
      poly([map(t0, 0.485, deckZ(sh, t0) + 0.1), map(t1, 0.485, deckZ(sh, t1) + 0.1), map(t1, 0.515, deckZ(sh, t1) + 0.1), map(t0, 0.515, deckZ(sh, t0) + 0.1)], snowy('#f4f1e6'));
    }
  }
  function drawRoads(list) {
    const paths = newRoadPaths();
    const lamps = [];
    for (const b of list) {
      const kind = b.id;
      const m = kind === 'path' || kind === 'plaza' ? conn(b.x, b.y, isWalkT) : kind === 'rail' ? conn(b.x, b.y, isRailT) : conn(b.x, b.y, isRoadT);
      drawRoadTile(kind, b.x, b.y, m, paths, kind === 'parking' ? conn(b.x, b.y, isParkT) : undefined);
      if ((kind === 'road' || kind === 'cobble') && LH.state.stage >= 1 && Wd().hash(b.x, b.y, 5) < 0.2) lamps.push(b);
      if (kind === 'road' || kind === 'cobble' || kind === 'avenue') {
        const h = Wd().hash(b.x, b.y, 11);
        if (WET > 0.05 && h < 0.3) paths.puddles.push([b.x, b.y, Wd().hash(b.x, b.y, 12), Wd().hash(b.x, b.y, 14)]);
        if (SEAS === 2 && SNOW < 0.2 && cam.z > 0.5 && h > 0.55) paths.leaves.push([b.x, b.y, m[0] && m[2] ? 'u' : m[1] && m[3] ? 'v' : 'c', h]);
      }
    }
    fillRoadPaths(paths);
    return lamps;
  }

  // ---------- overlays ----------------------------------------------------------
  function drawTerritory() {
    const st = LH.state, Wo = Wd();
    const px0 = Math.floor(Math.min(...[[VR.wl, VR.wt], [VR.wr, VR.wt], [VR.wl, VR.wb], [VR.wr, VR.wb]].map(([a, b]) => (a / HW + b / HH) / 2)) / 12) - 1;
    const px1 = Math.ceil(Math.max(...[[VR.wl, VR.wt], [VR.wr, VR.wt], [VR.wl, VR.wb], [VR.wr, VR.wb]].map(([a, b]) => (a / HW + b / HH) / 2)) / 12) + 1;
    const py0 = Math.floor(Math.min(...[[VR.wl, VR.wt], [VR.wr, VR.wt], [VR.wl, VR.wb], [VR.wr, VR.wb]].map(([a, b]) => (b / HH - a / HW) / 2)) / 12) - 1;
    const py1 = Math.ceil(Math.max(...[[VR.wl, VR.wt], [VR.wr, VR.wt], [VR.wl, VR.wb], [VR.wr, VR.wb]].map(([a, b]) => (b / HH - a / HW) / 2)) / 12) + 1;
    const fog = new Path2D(), edge = new Path2D(), buyable = new Path2D();
    const tags = [];
    for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
      const un = Wo.plotUnlocked(px, py);
      const q = [[px * 12, py * 12], [px * 12 + 12, py * 12], [px * 12 + 12, py * 12 + 12], [px * 12, py * 12 + 12]];
      if (!un) {
        addQuad(fog, q);
        if (Wo.plotBuyable(px, py)) { if (R.landMode) addQuad(buyable, q); tags.push([px, py]); }
      } else {
        if (!Wo.plotUnlocked(px + 1, py)) { const a = P(px * 12 + 12, py * 12), b = P(px * 12 + 12, py * 12 + 12); edge.moveTo(a[0], a[1]); edge.lineTo(b[0], b[1]); }
        if (!Wo.plotUnlocked(px - 1, py)) { const a = P(px * 12, py * 12), b = P(px * 12, py * 12 + 12); edge.moveTo(a[0], a[1]); edge.lineTo(b[0], b[1]); }
        if (!Wo.plotUnlocked(px, py + 1)) { const a = P(px * 12, py * 12 + 12), b = P(px * 12 + 12, py * 12 + 12); edge.moveTo(a[0], a[1]); edge.lineTo(b[0], b[1]); }
        if (!Wo.plotUnlocked(px, py - 1)) { const a = P(px * 12, py * 12), b = P(px * 12 + 12, py * 12); edge.moveTo(a[0], a[1]); edge.lineTo(b[0], b[1]); }
      }
    }
    ctx.fillStyle = env.night > 0.5 ? 'rgba(30,40,70,0.35)' : 'rgba(246,244,236,0.42)';
    ctx.fill(fog);
    if (R.landMode) {
      ctx.fillStyle = `rgba(255,236,170,${0.22 + Math.sin(T * 3) * 0.08})`; ctx.fill(buyable);
      ctx.strokeStyle = 'rgba(216,172,82,0.9)'; ctx.lineWidth = 2 / cam.z; ctx.stroke(buyable);
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = env.night > 0.5 ? 'rgba(255,240,200,0.12)' : 'rgba(255,255,255,0.32)'; ctx.lineWidth = 9 / cam.z; ctx.stroke(edge);
    ctx.strokeStyle = env.night > 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.4 / cam.z; ctx.stroke(edge);
    ctx.setLineDash([0.01, 22 / cam.z]); ctx.strokeStyle = env.night > 0.5 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4.5 / cam.z; ctx.stroke(edge);
    ctx.restore();
    return tags;
  }
  function drawTags(tags) {
    if (cam.z < 0.3 && !R.landMode) return;
    if (R.farAlpha && R.farAlpha(cam.z) >= 0.5) return; // the painted far map draws its own tags: never both at once
    for (const [px, py] of tags) {
      const [x, y] = P(px * 12 + 6, py * 12 + 6, 0);
      const s = 1 / cam.z * (R.landMode ? 1.05 : 0.9);
      const cost = Wd().plotCost(px, py);
      const plot = Wd().getPlot(px, py);
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s); ctx.textBaseline = 'alphabetic'; // other drawing earlier in the frame may leave it on 'middle'
      ctx.font = '600 12px ui-rounded, -apple-system, system-ui, sans-serif';
      const name = LH.L(LH.BIOMES[plot.biome].name);
      const txt = LH.fmt(cost);
      const BC = { forest: '#5f8b5c', meadow: '#9cbf6e', lake: '#5fa8c4', coast: '#5fa8c4', hills: '#a59372', desert: '#d9b26a', snow: '#9fb8c9', mountain: '#8d8a80' };
      const bc = BC[plot.biome] || '#86ad73', affordable = LH.state.gold >= cost;
      ctx.font = '700 10px ui-rounded, -apple-system, system-ui, sans-serif'; const nw = ctx.measureText(name.toUpperCase()).width;
      ctx.font = '800 14px ui-rounded, -apple-system, system-ui, sans-serif'; const pw = ctx.measureText(txt).width;
      const w = Math.max(nw + 26, pw + 34) + 14, h = 44;
      ctx.fillStyle = 'rgba(40,45,40,0.16)'; roundRect(-w / 2, -17, w, h, 14); ctx.fill();
      ctx.fillStyle = 'rgba(255,253,248,0.98)'; roundRect(-w / 2, -20, w, h, 14); ctx.fill();
      ctx.fillStyle = bc; ctx.beginPath(); ctx.arc(-w / 2 + 14, -6.5, 4, 0, 7); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = '#7a786f'; ctx.font = '700 10px ui-rounded, -apple-system, system-ui, sans-serif'; ctx.fillText(name.toUpperCase(), -w / 2 + 23, -3);
      ctx.fillStyle = affordable ? '#e8f0df' : '#f6e4de'; roundRect(-w / 2 + 6, 3, w - 12, 18, 9); ctx.fill();
      ctx.fillStyle = '#d8ac52'; ctx.beginPath(); ctx.arc(-pw / 2 - 5, 12, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#f3d27a'; ctx.beginPath(); ctx.arc(-pw / 2 - 5.8, 11.2, 2.6, 0, 7); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = affordable ? '#3f6b48' : '#b5634f'; ctx.font = '800 14px ui-rounded, -apple-system, system-ui, sans-serif'; ctx.fillText(txt, 5, 17);
      ctx.restore();
    }
  }
  // neighbourhood names (city2.js), in Land mode and when zoomed out
  function drawDistricts() {
    if (!R.districtLabels || R.menuMode || (!R.landMode && cam.z > 0.5)) return;
    const list = R.districtLabels();
    if (!list.length) return;
    ctx.save();
    for (const d of list) {
      const [x, y] = P(d.u, d.v, 0);
      if (x < VR.wl - 200 || x > VR.wr + 200 || y < VR.wt - 100 || y > VR.wb + 100) continue;
      const s = (1 / cam.z) * 0.95;
      ctx.save(); ctx.translate(x, y - 30 / cam.z); ctx.scale(s, s); ctx.textBaseline = 'alphabetic';
      ctx.font = '700 13px ui-rounded, -apple-system, system-ui, sans-serif';
      const pal = d.pal && (d.pal.w || d.pal.r), dw = pal ? 24 : 0, w = ctx.measureText(d.name).width + 26 + dw;
      ctx.fillStyle = 'rgba(40,45,40,0.14)'; roundRect(-w / 2, -12, w, 26, 13); ctx.fill();
      ctx.fillStyle = env.night > 0.5 ? 'rgba(48,56,78,0.92)' : 'rgba(43,45,42,0.86)'; roundRect(-w / 2, -15, w, 26, 13); ctx.fill();
      if (pal) { [d.pal.w, d.pal.r].forEach((c, k) => { if (!c) return; ctx.fillStyle = c; roundRect(-w / 2 + 10 + k * 10, -7, 9, 9, 2.5); ctx.fill(); }); } // the neighbourhood's colours (zfeat13.js)
      ctx.textAlign = 'center'; ctx.fillStyle = '#fbf8ef'; ctx.fillText(d.name, dw / 2, 3);
      ctx.restore();
    }
    ctx.restore();
  }
  // beautiful street names, along the street when zoomed in
  function drawStreetLabels() {
    if (!R.streetLabels || R.menuMode || cam.z < 0.8) return;
    const list = R.streetLabels();
    if (!list.length) return;
    ctx.save();
    for (const d of list) {
      const [x, y] = P(d.u, d.v, 0);
      if (x < VR.wl - 160 || x > VR.wr + 160 || y < VR.wt - 80 || y > VR.wb + 80) continue;
      const s = (1 / cam.z) * 0.9;
      ctx.save(); ctx.translate(x, y - 6 / cam.z); ctx.scale(s, s); ctx.textBaseline = 'alphabetic';
      ctx.font = '700 11.5px ui-rounded, -apple-system, system-ui, sans-serif';
      const w = ctx.measureText(d.name).width + 22;
      ctx.fillStyle = env.night > 0.5 ? 'rgba(52,66,58,0.9)' : 'rgba(250,247,238,0.94)'; roundRect(-w / 2, -11, w, 21, 10.5); ctx.fill();
      ctx.strokeStyle = 'rgba(74,111,83,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = env.night > 0.5 ? '#f3e7c9' : '#3f6a4b'; ctx.fillText('✿ ' + d.name, 0, 3.5);
      ctx.restore();
    }
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawHeat() {
    if (R.view === 'none') return;
    if (R.view === 'traffic') {
      const tp = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      const tc = ['rgba(90,170,110,0.55)', 'rgba(150,200,120,0.5)', 'rgba(235,215,130,0.55)', 'rgba(225,160,100,0.6)', 'rgba(205,90,80,0.65)'];
      for (const r of LH.state.roadList || []) {
        const v = LH.traffic ? LH.traffic.loadAt(r.x, r.y) : 0;
        addDiamond(tp[Math.max(0, Math.min(4, Math.floor(v * 5)))], r.x, r.y, 0.2);
      }
      tp.forEach((p, i) => { ctx.fillStyle = tc[i]; ctx.fill(p); });
      return;
    }
    const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const cols = R.view === 'pollution' ? ['rgba(0,0,0,0)', 'rgba(190,160,110,0.28)', 'rgba(180,120,80,0.38)', 'rgba(170,90,70,0.48)', 'rgba(150,60,60,0.58)']
      : ['rgba(205,90,80,0.42)', 'rgba(225,160,100,0.36)', 'rgba(235,215,130,0.3)', 'rgba(150,200,120,0.34)', 'rgba(90,170,110,0.45)'];
    forVisibleTiles((x, y) => {
      if (!Wd().unlockedAt(x, y)) return;
      const v = LH.game.fieldAt(R.view, x, y);
      if (v == null) return;
      const k = Math.max(0, Math.min(4, Math.floor(v * 5)));
      addDiamond(paths[k], x, y, 0.3);
    });
    paths.forEach((p, i) => { ctx.fillStyle = cols[i]; ctx.fill(p); });
  }

  function drawGrid() {
    if (!(R.gridOn || R.ghost) || cam.z < 0.35) return;
    ctx.strokeStyle = env.night > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.33)';
    ctx.lineWidth = 1 / cam.z;
    const path = new Path2D();
    forVisibleTiles((x, y) => { if (Wd().unlockedAt(x, y)) addDiamond(path, x, y, 0); });
    ctx.stroke(path);
  }

  function footprint(x, y, s, fill, stroke) {
    const path = new Path2D();
    addQuad(path, [[x, y], [x + s, y], [x + s, y + s], [x, y + s]]);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2 / cam.z; ctx.stroke(path); }
  }
  function rangeRing(x, y, s, r, col) {
    const [cx, cy] = P(x + s / 2, y + s / 2, 0);
    ctx.beginPath(); ctx.ellipse(cx, cy, (r + s / 2) * RX, (r + s / 2) * RY, 0, 0, 7);
    ctx.fillStyle = col.replace('A', '0.08'); ctx.fill();
    ctx.setLineDash([6 / cam.z, 5 / cam.z]); ctx.strokeStyle = col.replace('A', '0.6'); ctx.lineWidth = 1.5 / cam.z; ctx.stroke(); ctx.setLineDash([]);
  }

  // ---------- natural objects ----------------------------------------------------
  function natObjects(out) {
    const st = LH.state, Wo = Wd();
    const lod = cam.z < 0.42;
    forVisibleTiles((x, y) => {
      const p = Wo.getPlot(Math.floor(x / 12), Math.floor(y / 12));
      const k = (y - p.py * 12) * 12 + (x - p.px * 12);
      const n = p.nat[k];
      if (!n) return;
      if (st.cleared.has(x + ',' + y) || LH.game.at(x, y)) return;
      const v = p.v[k];
      const h = (i) => Wo.hash(x * 3 + i, y * 5 - i, 11);
      if (n === 6) {
        const cnt = lod ? 1 : 2 + (v % 2);
        for (let i = 0; i < cnt; i++) { const u = 0.2 + h(i) * 0.6, vv = 0.2 + h(i + 9) * 0.6; out.push({ d: x + y + u + vv, k: 1, x: x + u, y: y + vv, kind: v % 5 === 0 ? 'autumn' : 'oak', s: 0.7 + h(i + 3) * 0.35 }); }
      } else if (n === 2) {
        const cnt = lod ? 1 : 1 + (v % 2);
        for (let i = 0; i < cnt; i++) { const u = 0.25 + h(i) * 0.5, vv = 0.25 + h(i + 9) * 0.5; out.push({ d: x + y + u + vv, k: 1, x: x + u, y: y + vv, kind: 'pine', s: 0.8 + h(i + 3) * 0.4 }); }
      } else if (n === 1) out.push({ d: x + y + 1, k: 1, x: x + 0.5, y: y + 0.5, kind: 'oak', s: 0.85 + (v % 10) / 30 });
      else if (n === 3) out.push({ d: x + y + 1, k: 1, x: x + 0.5, y: y + 0.5, kind: 'bush', s: 0.8 });
      else if (n === 7) out.push({ d: x + y + 1, k: 1, x: x + 0.5, y: y + 0.5, kind: 'palm', s: 0.9 });
      else if (n === 4) out.push({ d: x + y + 1, k: 2, x: x + 0.5, y: y + 0.5, v });
      else if (n === 5 && !lod) out.push({ d: x + y + 0.5, k: 3, x, y, v });
      else if (n === 8 && !lod) out.push({ d: x + y + 0.5, k: 4, x: x + 0.5, y: y + 0.5 });
    });
  }
  function drawNat(o) {
    const NL = tileH(Math.floor(o.x), Math.floor(o.y));
    if (o.k === 1) {
      const [x, y] = P(o.x, o.y, NL);
      ZS = 1;
      drawTreeAt(x, y, o.s, o.kind, Math.sin(T * 1.2 + o.x * 3) * 0.7, cam.z < 0.42);
    } else if (o.k === 2) {
      const [x, y] = P(o.x, o.y, NL), s = 0.8 + (o.v % 7) / 10;
      ctx.fillStyle = 'rgba(50,60,45,0.16)'; ctx.beginPath(); ctx.ellipse(x + 4 * s, y + 1, 12 * s, 3.6 * s, 0, 0, 7); ctx.fill();
      const rock = (dx, dy, r, h) => {
        ctx.fillStyle = C('#9d998d'); ctx.beginPath(); ctx.moveTo(x + dx - r, y + dy); ctx.quadraticCurveTo(x + dx - r, y + dy - h, x + dx - r * 0.2, y + dy - h); ctx.quadraticCurveTo(x + dx + r, y + dy - h * 0.9, x + dx + r, y + dy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C('#b9b5a9'); ctx.beginPath(); ctx.moveTo(x + dx - r * 0.85, y + dy - h * 0.3); ctx.quadraticCurveTo(x + dx - r * 0.8, y + dy - h, x + dx - r * 0.2, y + dy - h); ctx.quadraticCurveTo(x + dx + r * 0.2, y + dy - h * 0.95, x + dx, y + dy - h * 0.55); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C('#8fae6c'); ctx.beginPath(); ctx.ellipse(x + dx - r * 0.25, y + dy - h * 0.92, r * 0.45, h * 0.14, -0.1, 0, 7); ctx.fill();
      };
      rock(-3 * s, 1, 7.5 * s, 10 * s); rock(5 * s, 2, 4.8 * s, 6 * s);
    } else if (o.k === 3) {
      const cols = ['#e9b7c4', '#f2d06b', '#f6f2ea', '#b79ad8'];
      for (let i = 0; i < 6; i++) {
        const [x, y] = P(o.x + 0.2 + Wd().hash(o.x, i, 3) * 0.6, o.y + 0.2 + Wd().hash(o.y, i, 4) * 0.6, NL);
        ctx.fillStyle = C('#7ea566'); ctx.beginPath(); ctx.ellipse(x - 1.3, y - 0.6, 1.6, 0.7, -0.5, 0, 7); ctx.ellipse(x + 1.3, y - 0.6, 1.6, 0.7, 0.5, 0, 7); ctx.fill();
        ctx.strokeStyle = C('#6f9a5c'); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 2.6); ctx.stroke();
        const c = C(cols[(o.v + i) % 4]); ctx.fillStyle = c;
        for (let k = 0; k < 5; k++) { const a = k * 1.256; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 1.1, y - 3.2 + Math.sin(a) * 0.7, 0.75, 0, 7); ctx.fill(); }
        ctx.fillStyle = C('#e8b84a'); ctx.beginPath(); ctx.arc(x, y - 3.2, 0.5, 0, 7); ctx.fill();
      }
    } else if (o.k === 4) {
      const [x, y] = P(o.x, o.y, NL);
      ctx.strokeStyle = C('#7c9a5c'); ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < 5; i++) { ctx.moveTo(x + i * 2.5 - 5, y); ctx.lineTo(x + i * 2.5 - 5 + Math.sin(T + i) * 1.2, y - 6 - (i % 2) * 3); }
      ctx.stroke();
    }
  }

  // ---------- frame ------------------------------------------------------------
  let lastT = performance.now();
  let fwTimer = 0, birdTimer = 3;
  const clouds = [];
  // ---------- title-screen camera ------------------------------------------------------------
  // Behind the menu the camera circles slowly around the middle of the town (an isometric ellipse,
  // about 80 s a lap) instead of drifting off the map. It eases in from wherever it was.
  let menuC = null, menuA = 0;
  function menuOrbit(st, dt) {
    if (!menuC) {
      let su = 0, sv = 0, n = 0;
      for (const b of st.blist) { const s = LH.DEFS[b.id].size; su += b.x + s / 2; sv += b.y + s / 2; n++; }
      if (!n) { const bd = LH.world.bounds(); su = (bd.minx + bd.maxx + 1) * 6; sv = (bd.miny + bd.maxy + 1) * 6; n = 1; }
      const [x, y] = P(su / n, sv / n, 0);
      menuC = { x, y, k: 0 };
      menuA = Math.atan2((cam.y - y) / 48, (cam.x - x) / 96) || 0;
    }
    menuA += dt * 0.08;
    menuC.k = Math.min(1, menuC.k + dt * 0.35);
    const tx = menuC.x + Math.cos(menuA) * 96, ty = menuC.y + Math.sin(menuA) * 48;
    const e = Math.min(1, dt * (0.6 + menuC.k * 3));
    cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e;
  }

  R.P = P;
  R.frame = function (now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    T += dt;
    const st = LH.state;
    if (!st || !ctx) return;
    if (cv === mainCv && (R._fresh || !W || !cv.width || cv.width !== Math.round(W * dpr) || W !== window.innerWidth || H !== window.innerHeight || dpr !== wantDpr())) R.resize(); // also heals a canvas left at 0×0 or at the wrong sharpness
    // the title screen may drive the camera and the hour itself (title.js)
    if (R.menuMode) { if (R.menuCam) R.menuCam(cam, dt, T); else menuOrbit(st, dt); } else menuC = null;
    const hour = R.menuMode && R.menuHour != null ? R.menuHour : (st.time / 60) % 24;
    if ((st.season || 0) !== SEAS) { SEAS = st.season || 0; colCache.clear(); }
    SNOW = Math.round((st.snow || 0) * 10) / 10;
    FAR = cam.z < 0.72;
    FRN++;
    { const rain = !R.menuMode && st.fx && st.fx.rain; WET = Math.max(0, Math.min(1, WET + (rain ? dt * 0.35 : -dt * 0.02 * (st.paused ? 0 : st.speed || 1)))); }
    WX = R.menuMode || !LH.WEATHER ? null : LH.WEATHER[(st.weather || {}).k];
    greyS += (((WX && WX.grey) || (st.fx && st.fx.rain ? 1 : 0)) - greyS) * Math.min(1, dt * 0.4);
    setEnv(hour, !R.menuMode && st.fx && st.fx.rain);
    updateAgents(dt);
    computeView();
    lights.length = 0;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C('#8ebccb');
    ctx.fillRect(0, 0, cv.width, cv.height);
    const z = cam.z * dpr;
    ctx.setTransform(z, 0, 0, z, dpr * (W / 2 - cam.x * cam.z), dpr * (H / 2 - cam.y * cam.z));
    OX = 0; OY = 0;

    // far zoom: a painted map may replace the tile ground (farmap.js)
    const FA = R.farAlpha && !R.menuMode ? R.farAlpha(cam.z) : 0;
    if (FA < 1) drawGround();
    if (FA > 0) R.farPaint(ctx, VR, FA, env);
    // the rainbow stands far behind the town, under the roads, trees and buildings (rainbow.js)
    if (R.rainbowDraw && R.rbA > 0 && !R.menuMode) R.rainbowDraw(ctx, FA);
    // flat things: roads
    const roadList = [], objs = [];
    const lst = st.blist;
    for (let i = 0; i < lst.length; i++) {
      const b = lst[i];
      const def = LH.DEFS[b.id];
      const s = def.size;
      const cx = (b.x - b.y) * HW, cy = (b.x + b.y + s) * HH;
      if (cx < VR.wl - 80 * s || cx > VR.wr + 80 * s || cy < VR.wt - 40 || cy > VR.wb + 220) continue;
      if (R.reveal && R.menuMode) { const dl = R.reveal.at.get(b.uid); if (dl != null) { if (T < R.reveal.t0 + dl) continue; if (!b._rv) { b._rv = 1; if (!def.road) b.born = performance.now(); } } }
      if (b.id === 'bridge') { objs.push({ d: b.x + b.y + 0.99, k: 12, b, part: 'base' }); objs.push({ d: b.x + b.y + 2.75, k: 12, b, part: 'front' }); }
      else if (def.cat === 'roads') {
        roadList.push(b);
        if (b.id === 'tunnel') objs.push({ d: b.x + b.y + 1, k: 14, b });
        else if (b.id === 'signal' && cam.z > 0.4) objs.push({ d: b.x + b.y + 1.02, k: 16, b });
        else if (b.id === 'railcross' && cam.z > 0.4) objs.push({ d: b.x + b.y + 1.02, k: 18, b });
        else if (b.id === 'avenue' && cam.z > 0.3) {
          // a row of trees on both kerbs of straight stretches; junctions and bends stay open
          const m = conn(b.x, b.y, isRoadT), su = m[0] && m[2] && !m[1] && !m[3], sv = m[1] && m[3] && !m[0] && !m[2], lone = !(m[0] || m[1] || m[2] || m[3]);
          const spots = su || lone ? [[0.5, 0.07], [0.5, 0.93]] : sv ? [[0.07, 0.5], [0.93, 0.5]] : [];
          for (const [u, v] of spots) objs.push({ d: b.x + b.y + u + v, k: 13, u: b.x + u, v: b.y + v, kind: 'oak' });
        }
      }
      else { const rk = b.sub ? roadKerb(b) : null; objs.push({ d: b.x + b.y + 2 * s - 1 - 0.01 * s * s + (b.sub ? 0.002 : 0) + (rk ? rk.du + rk.dv : 0), k: 0, b }); } // on a street's back kerb it stands behind the traffic
    }
    updateBridges(lst);
    const lamps = drawRoads(roadList);
    drawTramRails();
    drawLampPools(lamps);
    if (!R.menuMode || true) drawSeaLife(dt);
    if (R.showLines) drawLineOverlay();
    drawHeat();
    drawGrid();
    const tags = drawTerritory();
    // shadows of clouds
    updateClouds(dt);
    if (!R.menuMode) for (const c of clouds) {
      const g = ctx.createRadialGradient(c.x + 40, c.y + 60, 0, c.x + 40, c.y + 60, c.r * 1.2);
      g.addColorStop(0, `rgba(40,60,70,${0.07 * (1 - env.night)})`); g.addColorStop(1, 'rgba(40,60,70,0)');
      ctx.fillStyle = g; ctx.save(); ctx.translate(c.x + 40, c.y + 60); ctx.scale(1, 0.46); ctx.translate(-(c.x + 40), -(c.y + 60));
      ctx.beginPath(); ctx.arc(c.x + 40, c.y + 60, c.r * 1.2, 0, 7); ctx.fill(); ctx.restore();
    }

    if (FA < 1) natObjects(objs);
    for (const l of lamps) objs.push({ d: l.x + l.y + 0.95, k: 5, b: l });
    // agents on or next to a bridge are drawn after the deck tiles around them (but before the front railing)
    const nearBridge = (u, v) => { const x = Math.floor(u), y = Math.floor(v); return isBridgeT(x, y) || isBridgeT(x + 1, y) || isBridgeT(x - 1, y) || isBridgeT(x, y + 1) || isBridgeT(x, y - 1); };
    const onDeck = (u, v, d) => (bridgeKey && nearBridge(u, v) ? [u + v + 1, bridgeLift(u, v)] : [d, 0]);
    for (const c of cars) { const [u, v] = carPos(c); if (onScreen(u, v) && !isTunnelT(Math.floor(u), Math.floor(v))) { /* only cars in view: it was checked side to side only */ const [d, lift] = onDeck(u, v, u + v + 0.02); objs.push({ d, k: 6, c, u, v, lift }); } }
    if (cam.z > 0.5) for (const w of walkers) { const [u, v] = walkerPos(w); if (!onScreen(u, v) || isTunnelT(Math.floor(u), Math.floor(v))) continue; const [d, lift] = onDeck(u, v, u + v); objs.push({ d, k: 7, w, u, v, lift }); }
    updateTrains(dt); trainObjs(objs);
    updateBoats(dt);
    for (const bt of boats) objs.push({ d: bt.u + bt.v, k: 8, bt });
    if (R.extraBoats && !R.menuMode) for (const bt of R.extraBoats()) objs.push({ d: bt.u + bt.v, k: 8, bt });
    for (const f of st.fires || []) { objs.push({ d: f.x + f.y + 1.2, k: 10, f }); const tk = truckPos(f); if (tk) objs.push({ d: tk.u + tk.v + 0.1, k: 17, f }); }
    updateLineBuses(dt);
    for (const lb of lineBuses) if (lb.u != null) { const [d, lift] = onDeck(lb.u, lb.v, lb.u + lb.v + 0.02); objs.push({ d, k: 11, u: lb.u, v: lb.v, c: lb.c, bd: lb.dir, lift, tram: lb.tram }); }
    const G = R.ghost;
    if (G && G.def && G.x != null) objs.push({ d: G.x + G.y + 2 * G.def.size - 0.9, k: 9 });
    // planned buildings (zfeat12.js): see-through, sorted in with the town
    if (R.plan && !R.menuMode && cam.z > 0.38) R.plan.forEach((p, i) => { const pd = LH.DEFS[p.id]; if (pd) objs.push({ d: p.x + p.y + 2 * pd.size - 0.95, k: 31, p, i }); });
    // a street to fill and mirrored copies (zfeat13.js): drafts of their own colour, no number unless given
    if (R.drafts13 && !R.menuMode && cam.z > 0.3) R.drafts13.forEach((p) => { const pd = LH.DEFS[p.id]; if (pd) objs.push({ d: p.x + p.y + 2 * pd.size - 0.95, k: 31, p, i: p.n == null ? -1 : p.n - 1 }); });
    objs.sort((a, b) => a.d - b.d);
    for (const o of objs) {
      if (o.k === 0) {
        const b = o.b;
        if (R.ghost && R.ghost.moving === b) continue;
        drawBuilding(b);
        if (b.warn && !R.menuMode && cam.z > 0.4) drawWarn(b);
      } else if (o.k === 5) {
        const b = o.b;
        const [x, y] = P(b.x + 0.12, b.y + 0.12, 0);
        drawLampAt(x, y, 18, x, y, lampOn(Wd().hash(b.x, b.y, 11)));
      } else if (o.k === 12) {
        drawBridge(o.b, o.part); OX = 0; OY = 0;
      } else if (o.k === 13) {
        drawAvenueTree(o);
      } else if (o.k === 14) {
        drawTunnel(o.b);
      } else if (o.k === 15) {
        drawTrainCar(o); OX = 0; OY = 0;
      } else if (o.k === 16) {
        drawSignal(o.b);
      } else if (o.k === 18) {
        drawCrossing(o.b);
      } else if (o.k === 6) {
        OX = 0; OY = 0; ZS = 1;
        if (o.lift) { ctx.save(); ctx.translate(0, -o.lift); }
        LIFT = o.lift || 0;
        const fa = o.c.a != null && o.c.a < 1 ? Math.max(0, o.c.a) : 1; if (fa < 1) ctx.globalAlpha = fa;
        if (o.c.trash) drawTrashTruck(o.u, o.v, carDir(o.c));
        else if (o.c.tour || o.c.bus) drawBusAt(o.u, o.v, carDir(o.c), o.c.c, o.c.bus ? '#f3f1ea' : '#f6f2ea'); else drawCar(o.u, o.v, carDir(o.c), o.c.c);
        if (fa < 1) ctx.globalAlpha = 1;
        LIFT = 0;
        if (o.lift) ctx.restore();
      } else if (o.k === 11) {
        OX = 0; OY = 0; ZS = 1;
        if (o.lift) { ctx.save(); ctx.translate(0, -o.lift); }
        if (o.tram) drawTramAt(o.u, o.v, o.bd, o.c); else drawBusAt(o.u, o.v, o.bd, o.c, '#f6f2ea');
        if (o.lift) ctx.restore();
      } else if (o.k === 10) {
        drawFire(o.f);
      } else if (o.k === 17) {
        drawTruck(o.f);
      } else if (o.k === 7) {
        const [x, y] = P(o.u, o.v, o.lift || 0);
        if (o.w === R.follow) {
          const pu = 1 + Math.sin(T * 5) * 0.12;
          ctx.fillStyle = 'rgba(243,213,138,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, 6 * pu, 3 * pu, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(214,164,71,0.95)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(x, y, 6 * pu, 3 * pu, 0, 0, 7); ctx.stroke();
          ctx.fillStyle = '#d6a447'; ctx.beginPath(); ctx.moveTo(x, y - 9.5); ctx.lineTo(x - 2.2, y - 13); ctx.lineTo(x + 2.2, y - 13); ctx.closePath(); ctx.fill();
        }
        if (o.w.cat) {
          ctx.fillStyle = C(o.w.c); ctx.beginPath(); ctx.ellipse(x, y - 1.6, 2.4, 1.3, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(x + 2.2, y - 2.6, 1.1, 0, 7); ctx.fill();
          ctx.strokeStyle = C(o.w.c); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - 2.2, y - 1.8); ctx.quadraticCurveTo(x - 4, y - 4 + Math.sin(T * 4) * 0.8, x - 3, y - 5); ctx.stroke();
        } else if (o.w.bike) {
          // a bike seen at an angle: two wheels along the direction of travel, frame, rider
          const dx = DIRS[o.w.d][0], dy = DIRS[o.w.d][1];
          const ax = (dx - dy) * 2.6, ay = (dx + dy) * 1.3;
          ctx.strokeStyle = C('#4a4f52'); ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.ellipse(x - ax, y - 1.3 - ay, 1.3, 1.3, 0, 0, 7); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x + ax, y - 1.3 + ay, 1.3, 1.3, 0, 0, 7); ctx.stroke();
          ctx.strokeStyle = C(o.w.c, -0.15); ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(x - ax, y - 1.3 - ay); ctx.lineTo(x, y - 2.6); ctx.lineTo(x + ax, y - 1.3 + ay); ctx.stroke();
          ctx.fillStyle = C(o.w.c, -0.1); ctx.fillRect(x - 0.9, y - 6.2, 1.8, 3.8);
          ctx.fillStyle = C('#e9c9a8'); ctx.beginPath(); ctx.arc(x + ax * 0.15, y - 7.3, 1.2, 0, 7); ctx.fill();
        } else {
          const ph = Math.sin(T * 9 + o.w.p * 20) * 0.9, hk = o.w.hk != null ? o.w.hk : (o.w.hk = Math.random()); // hk: picked once, so hair, umbrella and dog stay the same while they walk
          ctx.fillStyle = 'rgba(40,50,35,0.18)'; ctx.beginPath(); ctx.ellipse(x + 0.6, y, 1.8, 0.7, 0, 0, 7); ctx.fill();
          ctx.strokeStyle = C(hk < 0.5 ? '#4b5563' : '#6b5a48'); ctx.lineWidth = 0.8; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x - 0.45, y - 2.4); ctx.lineTo(x - 0.45 + ph, y); ctx.moveTo(x + 0.45, y - 2.4); ctx.lineTo(x + 0.45 - ph, y); ctx.stroke();
          ctx.fillStyle = C(o.w.c, -0.05); ctx.beginPath(); ctx.moveTo(x - 1.2, y - 2.3); ctx.lineTo(x - 1, y - 5.4); ctx.quadraticCurveTo(x, y - 6, x + 1, y - 5.4); ctx.lineTo(x + 1.2, y - 2.3); ctx.closePath(); ctx.fill();
          ctx.fillStyle = C('#e9c9a8'); ctx.beginPath(); ctx.arc(x, y - 6.7, 1.15, 0, 7); ctx.fill();
          ctx.fillStyle = C(['#3b3028', '#6b4a2e', '#c9a26a', '#2b2b2b'][Math.floor(hk * 4)]); ctx.beginPath(); ctx.arc(x, y - 7.05, 1.2, Math.PI, 0); ctx.fill();
          // arms swing; umbrellas in the rain, now and then a dog on a lead
          ctx.strokeStyle = C(o.w.c, -0.2); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - 1.1, y - 5); ctx.lineTo(x - 1.3 - ph * 0.6, y - 2.9); ctx.moveTo(x + 1.1, y - 5); ctx.lineTo(x + 1.3 + ph * 0.6, y - 2.9); ctx.stroke();
          if ((env.rain || WET > 0.3) && hk > 0.15) {
            const uc = ['#d9584a', '#4f86b8', '#e8b84a', '#5d9a62', '#2f3a44', '#c27ab8'][Math.floor(hk * 60) % 6];
            ctx.strokeStyle = '#4a4f52'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x + 0.9, y - 4.6); ctx.lineTo(x + 0.5, y - 10); ctx.stroke();
            ctx.fillStyle = C(uc); ctx.beginPath(); ctx.moveTo(x - 4.2, y - 9.2); ctx.quadraticCurveTo(x + 0.5, y - 14.5, x + 5.2, y - 9.2); ctx.closePath(); ctx.fill();
            ctx.fillStyle = C(uc, -0.18); ctx.beginPath(); for (let k = 0; k < 4; k++) { const a0 = x - 4.2 + k * 2.35; ctx.moveTo(a0, y - 9.2); ctx.quadraticCurveTo(a0 + 1.17, y - 10.2, a0 + 2.35, y - 9.2); ctx.closePath(); } ctx.fill();
          } else if (hk > 0.82) {
            const dd = DIRS[o.w.d || 0] || [1, 0], bx = x - (dd[0] - dd[1]) * 4.5, by = y - (dd[0] + dd[1]) * 2.2 + 0.4, hop = Math.abs(Math.sin(T * 12 + o.w.p * 9)) * 0.6;
            ctx.strokeStyle = 'rgba(70,60,50,0.6)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x + 1.2, y - 3); ctx.quadraticCurveTo((x + bx) / 2, y - 1, bx, by - 2.2); ctx.stroke();
            ctx.fillStyle = C(hk > 0.9 ? '#c9a26a' : '#3b3028'); ctx.beginPath(); ctx.ellipse(bx, by - 1.4 - hop, 1.8, 1, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(bx + (dd[0] - dd[1]) * 1.6, by - 2.4 - hop, 0.9, 0, 7); ctx.fill();
            ctx.fillRect(bx - 1.2, by - 1, 0.5, 1); ctx.fillRect(bx + 0.8, by - 1, 0.5, 1);
          }
        }
      } else if (o.k === 8) drawBoat(o.bt);
      else if (o.k === 9) drawGhost();
      else if (o.k === 31) drawPlan(o.p, o.i);
      else drawNat(o);
    }
    OX = 0; OY = 0;
    // selection outline
    if (R.selected && st.byUid.has(R.selected.uid)) {
      const b = R.selected, s = LH.DEFS[b.id].size;
      const lift = bLift(b), pu = 0.5 + Math.sin(T * 4) * 0.5, path = new Path2D(), e = 0.06;
      const q = [[b.x - e, b.y - e], [b.x + s + e, b.y - e], [b.x + s + e, b.y + s + e], [b.x - e, b.y + s + e]].map(([u, v]) => { const r = P(u, v, lift); return r; });
      path.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) path.lineTo(q[i][0], q[i][1]); path.closePath();
      ctx.fillStyle = `rgba(255,236,170,${0.16 + pu * 0.1})`; ctx.fill(path);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5 / cam.z; ctx.stroke(path);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4 / cam.z; ctx.lineCap = 'round'; ctx.beginPath();
      const L2 = Math.min(0.3, s * 0.28) + pu * 0.04;
      for (let i = 0; i < 4; i++) { const c = q[i], n2 = q[(i + 1) % 4], pv = q[(i + 3) % 4]; const d1 = [n2[0] - c[0], n2[1] - c[1]], d2 = [pv[0] - c[0], pv[1] - c[1]], l1 = Math.hypot(...d1) / (s + 2 * e), l2 = Math.hypot(...d2) / (s + 2 * e); ctx.moveTo(c[0] + (d1[0] / Math.hypot(...d1)) * L2 * l1, c[1] + (d1[1] / Math.hypot(...d1)) * L2 * l1); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0] + (d2[0] / Math.hypot(...d2)) * L2 * l2, c[1] + (d2[1] / Math.hypot(...d2)) * L2 * l2); }
      ctx.stroke();
      const def = LH.DEFS[b.id], L = def.lv[b.lv || 0];
      if (L.hap) rangeRing(b.x, b.y, s, L.hap.r, 'rgba(110,170,100,A)');
      if (L.pol && L.pol.v > 0) rangeRing(b.x, b.y, s, L.pol.r, 'rgba(190,110,80,A)');
      if (LH.game.setsOf) for (const si of LH.game.setsOf(b.uid)) for (const u of si.uids) {
        const m = st.byUid.get(u); if (!m || m === b) continue;
        footprint(m.x, m.y, LH.DEFS[m.id].size, 'rgba(232,200,115,0.28)', `rgba(214,170,60,${0.7 + Math.sin(T * 5) * 0.25})`);
      }
    }
    if (R.selected && st.byUid.has(R.selected.uid)) { // name tag with the level in front of the selected building
      const b = R.selected, d = LH.DEFS[b.id], s = d.size, nm = typeof d.name === 'string' ? d.name : d.name[LH.lang] || d.name.en, lvN = d.lv.length, lv = (b.lv || 0) + 1;
      const [x, y] = P(b.x + s + 0.15, b.y + s + 0.15, 0), k = 1 / cam.z, bob = Math.sin(T * 2.4) * 1.2 * k;
      ctx.save(); ctx.font = `650 ${14 * k}px -apple-system, system-ui, sans-serif`;
      const tw = ctx.measureText(nm).width, dots = lvN > 1 ? lvN * 7 * k + 6 * k : 0, pw = tw + 22 * k + dots, phh = 26 * k, px0 = x - pw / 2, py0 = y + 8 * k + bob;
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.roundRect(px0, py0 + 2 * k, pw, phh, phh / 2); ctx.fill();
      ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.roundRect(px0, py0, pw, phh, phh / 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 5 * k, py0 + 0.5 * k); ctx.lineTo(x, py0 - 5 * k); ctx.lineTo(x + 5 * k, py0 + 0.5 * k); ctx.fill();
      ctx.fillStyle = '#2f3a33'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(nm, px0 + 11 * k, py0 + phh / 2 + 0.5 * k);
      for (let i = 0; i < lvN && lvN > 1; i++) { ctx.fillStyle = i < lv ? '#e0a43a' : '#e4ddcc'; ctx.beginPath(); ctx.arc(px0 + 11 * k + tw + 8 * k + i * 7 * k, py0 + phh / 2, 2.4 * k, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    if (R.highlight) { const b = R.highlight; footprint(b.x, b.y, LH.DEFS[b.id].size, 'rgba(210,90,80,0.35)', 'rgba(210,90,80,0.9)'); }
    if (R.editRect) { // edit mode (zedit.js): the area that will be picked up
      const [x0, y0, x1, y1] = R.editRect, path = new Path2D();
      addQuad(path, [[x0, y0], [x1 + 1, y0], [x1 + 1, y1 + 1], [x0, y1 + 1]]);
      ctx.fillStyle = 'rgba(90,150,210,0.22)'; ctx.fill(path);
      ctx.setLineDash([8 / cam.z, 6 / cam.z]); ctx.strokeStyle = 'rgba(60,120,190,0.95)'; ctx.lineWidth = 2.2 / cam.z; ctx.stroke(path); ctx.setLineDash([]);
    }
    if (R.gridPlan && !R.menuMode) drawGridPlan(R.gridPlan);
    if (R.findList && !R.menuMode && cam.z > 0.38) drawFindMarks(R.findList, R.findCur);
    if (R.overlayHooks && R.overlayHooks.length && !R.menuMode) { const OV = { P, footprint, addQuad, worldBadge, cam, T }; for (const f of R.overlayHooks) try { f(ctx, OV); } catch (e) { console.error(e); } }
    if (R.lineDraft) for (const u of R.lineDraft) { const b = st.byUid.get(u); if (b) footprint(b.x, b.y, 1, 'rgba(95,151,201,0.35)', 'rgba(95,151,201,0.95)'); }
    drawGulls(dt);
    drawFireflies(dt);
    R.bubbles = [];
    if (!R.menuMode && cam.z > 0.38) for (const rq of st.requests || []) drawBubble(rq);
    R.findHits = [];
    if (!R.menuMode && cam.z > 0.3) for (const f of st.finds || []) drawFind(f);
    drawBalloons(dt, st);

    // particles
    const spd = st.paused ? 0.3 : 1;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt * spd;
      if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt * spd; p.y += p.vy * dt * spd;
      const k = p.life / p.max;
      if (p.kind === 'spark') {
        p.vy += 60 * dt;
        ctx.fillStyle = `rgba(255,226,140,${1 - k})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      } else {
        const r = p.r * (1 + k * (p.kind === 'dust' ? 1.2 : 2.4));
        const base = p.kind === 'smoke' ? (env.night > 0.5 ? '120,125,140' : '190,188,182') : p.kind === 'steam' ? '245,245,242' : '226,214,188';
        if (p.kind !== 'dust') {
          const fade = Math.min(1, k * 6) * (1 - k), al = fade * (p.kind === 'steam' ? 0.75 : 0.6);
          const lite = p.kind === 'smoke' ? (env.night > 0.5 ? '150,155,170' : '226,224,218') : '255,255,255';
          ctx.fillStyle = `rgba(${base},${al.toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.arc(p.x + r * 0.7, p.y + r * 0.15, r * 0.7, 0, 7); ctx.arc(p.x - r * 0.6, p.y + r * 0.25, r * 0.6, 0, 7); ctx.fill();
          ctx.fillStyle = `rgba(${lite},${(al * 0.8).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x - r * 0.2, p.y - r * 0.3, r * 0.55, 0, 7); ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${base},${(1 - k) * 0.7})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
        }
      }
    }
    // glows
    if (env.night > 0.05 && lights.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, r, c, a, type, h] of lights) {
        if (!Number.isFinite(x + y + r + a + (h || 0))) continue; // a bad light must never stop the whole frame
        if (type === 1) { poolAt(x, y, r, c, a); continue; }
        if (type === 2) { // soft cone of light from the bulb down to the ground
          const g = ctx.createLinearGradient(x, y, x, y + h);
          g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y); ctx.lineTo(x + 11, y + h + 2); ctx.lineTo(x - 11, y + h + 2); ctx.closePath(); ctx.fill();
          continue;
        }
        if (!(r > 0) || !(a > 0)) continue;
        ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowPic(c, 0), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    // fireworks (festival nights)
    if (st.fx && st.fx.happy > 0 && env.night > 0.5) { fwTimer -= dt; if (fwTimer < 0) { fwTimer = 0.5 + Math.random(); spawnFirework(VR.wl, VR.wt, VR.wr - VR.wl, VR.wb - VR.wt); if (LH.audio) LH.audio.sfx('pop'); } }
    if (rockets.length || flashes.length || fireworks.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]; r.y -= 300 * dt; r.x += r.w * dt;
        ctx.strokeStyle = `rgba(255,220,170,0.8)`; ctx.lineWidth = 1.4 / cam.z; ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.w * 0.06, r.y + 16); ctx.stroke();
        ctx.fillStyle = 'rgba(255,240,210,0.95)'; ctx.beginPath(); ctx.arc(r.x, r.y, 1.4 / cam.z, 0, 7); ctx.fill();
        if (r.y <= r.ty) {
          rockets.splice(i, 1); flashes.push({ x: r.x, y: r.y, t: 0, c: r.c });
          const n = 36;
          for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + Math.random() * 0.1, sp = 46 + Math.random() * 10; fireworks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, c: r.c, s: 1 }); }
          for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, sp = 22; fireworks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, c: r.c2, s: 1 }); }
          if (LH.audio && !R.menuMode) LH.audio.sfx('pop');
        }
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i]; f.t += dt; if (f.t > 0.35) { flashes.splice(i, 1); continue; }
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 46); g.addColorStop(0, `rgba(255,250,235,${0.7 * (1 - f.t / 0.35)})`); g.addColorStop(0.4, `rgba(${f.c},${0.25 * (1 - f.t / 0.35)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(f.x - 46, f.y - 46, 92, 92);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const f = fireworks[i]; f.life += dt; if (f.life > 1.8) { fireworks.splice(i, 1); continue; }
        const px0 = f.x, py0 = f.y;
        f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 16 * dt; f.vx *= 0.975; f.vy *= 0.985;
        const a = Math.max(0, 1 - f.life / 1.8), tw = f.life > 1.0 ? (Math.sin(T * 40 + i) > 0 ? 1 : 0.25) : 1;
        ctx.strokeStyle = `rgba(${f.c},${a * tw})`; ctx.lineWidth = 2.2 / cam.z; ctx.beginPath(); ctx.moveTo(px0 - f.vx * 0.05, py0 - f.vy * 0.05); ctx.lineTo(f.x, f.y); ctx.stroke();
        if (f.life < 0.2) { ctx.fillStyle = `rgba(255,255,240,${a})`; ctx.beginPath(); ctx.arc(f.x, f.y, 1.1 / cam.z, 0, 7); ctx.fill(); }
      }
      ctx.restore();
    }
    // clouds (bird's-eye)
    if (cam.z < 0.62 && !R.farNoClouds) {
      const a = (0.62 - cam.z) * 1.1;
      clouds.forEach((c, i) => cloud4(c, i, a));
    }
    if (FA > 0 && R.farTop) R.farTop(ctx, VR, FA, dt, env);
    if (!R.menuMode) drawTags(tags);
    drawStreetLabels();
    drawDistricts();
    // floaters
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i]; f.life += dt;
      if (f.life > 1.4) { floaters.splice(i, 1); continue; }
      const s = 1 / Math.max(0.6, cam.z);
      ctx.save(); ctx.translate(f.x, f.y - f.life * 18); ctx.scale(s, s);
      ctx.globalAlpha = Math.min(1, (1.4 - f.life) * 2);
      ctx.font = '700 11px ui-rounded, -apple-system, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const pop = f.life < 0.18 ? 0.7 + (f.life / 0.18) * 0.38 : f.life < 0.3 ? 1.08 - ((f.life - 0.18) / 0.12) * 0.08 : 1; ctx.scale(pop, pop);
      const coin = /^[+−-]?\d/.test(f.text) && f.color !== '#c0584a', tw = ctx.measureText(f.text).width, w = tw + (coin ? 22 : 14);
      ctx.fillStyle = 'rgba(40,45,40,0.16)'; roundRect(-w / 2, -11, w, 17, 8.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,253,248,0.97)'; roundRect(-w / 2, -12.5, w, 17, 8.5); ctx.fill();
      const tx = coin ? 5 : 0;
      if (coin) { ctx.fillStyle = '#e2b14a'; ctx.beginPath(); ctx.arc(-w / 2 + 9, -4, 4.6, 0, 7); ctx.fill(); ctx.fillStyle = '#f3d27a'; ctx.beginPath(); ctx.arc(-w / 2 + 8.2, -4.8, 2.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = f.color; ctx.fillText(f.text, tx, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // screen-space effects
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sky();
    drawCloudShadows(dt);
    if (env.rain) drawRain(dt, (WX && WX.rain) || 1);
    else if (WX && WX.snow) drawSnow(dt, WX.snow);
    else if ((SEAS === 0 || SEAS === 2) && cam.z > 0.35 && env.night < 0.6) drawDrift(dt, SEAS);
    if (WX && WX.storm) drawLightning(dt);
    if (WX && WX.fog) drawFog(dt);
    drawWeather(dt, hour);
    drawShootingStar(dt);
    if (env.night < 0.5) drawBirds(dt);
    if (env.dusk > 0) {
      const d = env.dusk, m = env.morn, g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, m ? `rgba(255,168,186,${0.26 * d})` : `rgba(255,132,92,${0.3 * d})`); g.addColorStop(0.42, m ? `rgba(255,214,170,${0.1 * d})` : `rgba(255,190,128,${0.12 * d})`); g.addColorStop(1, `rgba(${m ? '150,120,190' : '120,70,140'},${0.1 * d})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const sx = m ? W * 0.12 : W * 0.88, rg = ctx.createRadialGradient(sx, H * 0.06, 0, sx, H * 0.06, W * 0.9);
      rg.addColorStop(0, `rgba(255,226,170,${0.34 * d})`); rg.addColorStop(1, 'rgba(255,226,170,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    } else if (env.dusk > 0) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(255,170,120,${0.12 * env.dusk})`); g.addColorStop(1, 'rgba(255,170,120,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  };

  // a quiet dot that breathes on the building per problem kind (power amber, water blue, road grey); the count and the
  // fix live in one chip at the bottom left (zprop10.js), so a large town is not covered in pins
  function drawWarn(b) {
    const s = LH.DEFS[b.id].size;
    const [x, y] = P(b.x + s / 2, b.y + s / 2, R.tileH ? R.tileH(b.x, b.y) : 0);
    const col = b.warn === 'power' ? '#e0a03a' : b.warn === 'road' ? '#8b8f95' : '#4f8fc9', sc = 0.82 / Math.max(0.7, cam.z), pulse = 0.5 + 0.5 * Math.sin(T * 2.4 + b.uid);
    ctx.save(); ctx.translate(x, y - 24 - s * 4); ctx.scale(sc, sc);
    ctx.fillStyle = col; ctx.globalAlpha = 0.22 * pulse; ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }

  // a numbered round badge in world units that stays the same size on screen
  function worldBadge(x, y, txt, bg) {
    const r = 9 / cam.z;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(x, y + 1.4 / cam.z, r + 0.5 / cam.z, 0, 7); ctx.fill();
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8 / cam.z; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `800 ${10.5 / cam.z}px Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5 / cam.z);
  }
  // plan mode (zfeat12.js): a blue footprint, the building half see-through, its place in the queue on top
  function drawPlan(p, i) {
    const def = LH.DEFS[p.id], s = def.size, bad = !!p.bad, pur = p.col === 'purple';
    footprint(p.x, p.y, s, bad ? 'rgba(215,95,85,0.22)' : pur ? 'rgba(123,98,179,0.24)' : 'rgba(70,130,210,0.22)', null);
    const q = [[p.x, p.y], [p.x + s, p.y], [p.x + s, p.y + s], [p.x, p.y + s]].map(([u, v]) => P(u, v, 0));
    ctx.save(); ctx.setLineDash([6 / cam.z, 4 / cam.z]); ctx.strokeStyle = bad ? 'rgba(205,80,70,0.95)' : pur ? 'rgba(123,98,179,0.95)' : 'rgba(60,120,190,0.95)'; ctx.lineWidth = 1.8 / cam.z;
    ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let k = 1; k < 4; k++) ctx.lineTo(q[k][0], q[k][1]); ctx.closePath(); ctx.stroke(); ctx.restore();
    GHOSTING = true;
    drawBuilding({ id: p.id, x: p.x, y: p.y, lv: 0, uid: 7 }, 0.48);
    GHOSTING = false; OX = 0; OY = 0;
    const [cx, cy] = P(p.x + s / 2, p.y + s / 2, 0);
    if (i >= 0) worldBadge(cx, cy - 16 - s * 10, String(i + 1), bad ? '#c0634f' : '#3c78be');
  }
  // the road grid tool (zfeat12.js): the area and the roads it will lay
  function drawGridPlan(gp) {
    const path = new Path2D();
    addQuad(path, [[gp.x0, gp.y0], [gp.x1 + 1, gp.y0], [gp.x1 + 1, gp.y1 + 1], [gp.x0, gp.y1 + 1]]);
    ctx.fillStyle = 'rgba(90,150,210,0.10)'; ctx.fill(path);
    const road = new Path2D(), bad = new Path2D();
    for (const [x, y, ok] of gp.tiles) addQuad(ok ? road : bad, [[x + 0.04, y + 0.04], [x + 0.96, y + 0.04], [x + 0.96, y + 0.96], [x + 0.04, y + 0.96]]);
    ctx.fillStyle = 'rgba(88,94,104,0.62)'; ctx.fill(road); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2 / cam.z; ctx.stroke(road);
    ctx.fillStyle = 'rgba(205,80,70,0.35)'; ctx.fill(bad);
    ctx.setLineDash([8 / cam.z, 6 / cam.z]); ctx.strokeStyle = 'rgba(60,120,190,0.95)'; ctx.lineWidth = 2.2 / cam.z; ctx.stroke(path); ctx.setLineDash([]);
    const [lx, ly] = P(gp.x1 + 1, gp.y0, 0), w = gp.x1 - gp.x0 + 1, h = gp.y1 - gp.y0 + 1, txt = `${w} × ${h}`;
    ctx.font = `800 ${12 / cam.z}px Inter, system-ui, sans-serif`; const tw = ctx.measureText(txt).width + 16 / cam.z, th = 22 / cam.z;
    ctx.fillStyle = '#3c78be'; ctx.beginPath(); ctx.roundRect(lx + 6 / cam.z, ly - th - 4 / cam.z, tw, th, th / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, lx + 14 / cam.z, ly - th / 2 - 4 / cam.z);
  }
  // "find on the map" (zfeat12.js): the others of the same kind carry their number
  function drawFindMarks(list, cur) {
    list.forEach((b, i) => {
      if (b === cur || !LH.state.byUid.has(b.uid)) return;
      const s = LH.DEFS[b.id].size, [cx, cy] = P(b.x + s / 2, b.y + s / 2, 0);
      worldBadge(cx, cy - 14 - s * 10, String(i + 1), b.warn ? '#c0634f' : 'rgba(60,120,190,0.92)');
    });
  }
  function drawGhost() {
    const G = R.ghost;
    if (!G || !G.def || G.x == null) return;
    const s = G.def.size;
    const ok = G.ok;
    const pad = 1, path = new Path2D();
    for (let i = -pad; i < s + pad; i++) for (let j = -pad; j < s + pad; j++) { if (i >= 0 && j >= 0 && i < s && j < s) continue; const [cx, cy] = P(G.x + i + 0.5, G.y + j + 0.5, 0); path.moveTo(cx + 2.2, cy); path.arc(cx, cy, 2.2 / cam.z + 0.8, 0, 7); }
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill(path);
    footprint(G.x, G.y, s, ok ? 'rgba(130,200,130,0.28)' : 'rgba(215,95,85,0.3)', null);
    const q = [[G.x, G.y], [G.x + s, G.y], [G.x + s, G.y + s], [G.x, G.y + s]].map(([u, v]) => P(u, v, 0));
    ctx.save(); ctx.setLineDash([7 / cam.z, 5 / cam.z]); ctx.lineDashOffset = -T * 20 / cam.z; ctx.strokeStyle = ok ? 'rgba(70,150,80,0.95)' : 'rgba(205,80,70,0.95)'; ctx.lineWidth = 2.2 / cam.z;
    ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.stroke(); ctx.restore();
    if (!ok) { const [cx, cy] = P(G.x + s / 2, G.y + s / 2, 0); const r = 6 / Math.max(0.8, cam.z); ctx.fillStyle = 'rgba(205,80,70,0.95)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 / Math.max(0.8, cam.z); ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy - r * 0.4); ctx.lineTo(cx + r * 0.4, cy + r * 0.4); ctx.moveTo(cx + r * 0.4, cy - r * 0.4); ctx.lineTo(cx - r * 0.4, cy + r * 0.4); ctx.stroke(); }
    const L = G.def.lv[G.lv || 0];
    if (L.hap) rangeRing(G.x, G.y, s, L.hap.r, 'rgba(110,170,100,A)');
    if (L.pol && L.pol.v > 0) rangeRing(G.x, G.y, s, L.pol.r, 'rgba(190,110,80,A)');
    if (G.def.cat === 'roads') {
      const paths = newRoadPaths();
      ctx.globalAlpha = 0.7;
      drawRoadTile(G.def.id, G.x, G.y, [0, 0, 0, 0], paths);
      fillRoadPaths(paths, true);
      ctx.globalAlpha = 1;
      return;
    }
    GHOSTING = true;
    // the building floats above its spot and bobs, its shadow where it will land
    const hv = 12 + Math.sin(T * 3) * 3, [cx, cy] = P(G.x + s / 2, G.y + s / 2, 0);
    // motion trial 2: the dashed spot snaps to the tile, the floating building glides after it
    let gdx = 0, gdy = 0;
    if (LH.motion2 && !(LH.reduceMotion && LH.reduceMotion())) {
      const now = performance.now(), g = R._glide || (R._glide = { u: G.x, v: G.y, t: now, def: null });
      if (g.def !== G.def || Math.abs(g.u - G.x) + Math.abs(g.v - G.y) > 6) { g.u = G.x; g.v = G.y; g.def = G.def; }
      const k = 1 - Math.exp(-Math.min(0.1, (now - g.t) / 1000) * 20); g.t = now;
      g.u += (G.x - g.u) * k; g.v += (G.y - g.v) * k;
      const [ax, ay] = P(g.u, g.v, 0), [bx, by] = P(G.x, G.y, 0); gdx = ax - bx; gdy = ay - by;
    }
    ctx.fillStyle = `rgba(30,50,30,${(0.22 - hv * 0.008).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(cx + gdx, cy + gdy, s * RX * 0.62, s * RY * 0.62, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(gdx, gdy - hv); drawBuilding({ id: G.def.id, x: G.x, y: G.y, lv: G.lv || 0, uid: 7 }, 0.86); ctx.restore();
    ctx.strokeStyle = ok ? 'rgba(255,255,255,0.8)' : 'rgba(255,220,215,0.8)'; ctx.lineWidth = 1.4 / cam.z;
    for (const [a, b] of [[0, 0], [s, 0], [0, s], [s, s]]) { const [x1, y1] = P(G.x + a, G.y + b, 0); ctx.beginPath(); ctx.moveTo(x1 + gdx, y1 + gdy); ctx.lineTo(x1 + gdx, y1 + gdy - hv); ctx.stroke(); }
    GHOSTING = false;
  }

  // open water a boat may sail through: sea with nothing built on it, or under a bridge high enough for a mast
  function seaFree(x, y) {
    if (Wd().typeAt(x, y) !== Wd().T.SEA) return false;
    const b = LH.game.at(x, y);
    return !b || (b.id === 'bridge' && bridgeLift(x + 0.5, y + 0.5) >= 12);
  }
  function updateBoats(dt) {
    const st = LH.state;
    if (boats.length < ((st.counts && st.counts.marina) ? 10 : 5) && Math.random() < 0.02) {
      const u = Math.floor((VR.wl / HW + VR.wt / HH) / 2 + Math.random() * 40), v = Math.floor((VR.wt / HH - VR.wl / HW) / 2 + Math.random() * 40 - 10);
      let kind = null;
      if (st.econ && st.econ.port && !boats.some((b) => b.kind === 'cargo')) kind = 'cargo';
      else if (st.econ && st.econ.tourists >= 40 && !boats.some((b) => b.kind === 'cruise')) kind = 'cruise';
      if (seaFree(u, v)) boats.push({ u: u + 0.5, v: v + 0.5, d: Math.floor(Math.random() * 4), t: 0, c: Math.random() < 0.5 ? '#f3f1ea' : '#e58f7a', kind });
    }
    const sp0 = (st.paused ? 0 : 1) * dt * 0.25;
    for (let i = boats.length - 1; i >= 0; i--) {
      const b = boats[i];
      const [dx, dy] = DIRS[b.d];
      const sp = b.kind ? sp0 * 0.6 : sp0, look = b.kind ? 1.6 : 0.6;
      const nu = b.u + dx * sp, nv = b.v + dy * sp;
      if (seaFree(Math.floor(nu + dx * look), Math.floor(nv + dy * look))) { b.u = nu; b.v = nv; }
      else b.d = (b.d + (Math.random() < 0.5 ? 1 : 3)) % 4;
      const [x, y] = P(b.u, b.v);
      if (x < VR.wl - 600 || x > VR.wr + 600 || y < VR.wt - 600 || y > VR.wb + 600) boats.splice(i, 1);
    }
  }
  function drawBoat(b) {
    if (b.kind) return drawShip(b);
    const [x, y] = P(b.u, b.v, 0);
    const bob = Math.sin(T * 2 + b.u) * 0.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 10, y + 3); ctx.lineTo(x + 10, y + 3); ctx.stroke();
    ctx.fillStyle = C('#8a6a4c'); ctx.beginPath(); ctx.moveTo(x - 9, y - 1 + bob); ctx.lineTo(x + 9, y - 1 + bob); ctx.lineTo(x + 6, y + 3 + bob); ctx.lineTo(x - 6, y + 3 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C(b.c); ctx.beginPath(); ctx.moveTo(x, y - 18 + bob); ctx.lineTo(x + 7, y - 2 + bob); ctx.lineTo(x, y - 2 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C('#f6f2ea', -0.08); ctx.beginPath(); ctx.moveTo(x - 1, y - 15 + bob); ctx.lineTo(x - 6, y - 2 + bob); ctx.lineTo(x - 1, y - 2 + bob); ctx.closePath(); ctx.fill();
    if (env.night > 0.5) lights.push([x, y - 4, 8, '255,220,150', 0.5]);
  }
  function updateClouds(dt) {
    if (clouds.length < 7) clouds.push({ x: VR.wl - 300 + Math.random() * (VR.wr - VR.wl + 600), y: VR.wt + Math.random() * (VR.wb - VR.wt), r: 90 + Math.random() * 120, v: 6 + Math.random() * 6 });
    for (let i = clouds.length - 1; i >= 0; i--) {
      const c = clouds[i]; c.x += c.v * dt;
      if (c.x > VR.wr + 700 || c.x < VR.wl - 1400 || c.y < VR.wt - 900 || c.y > VR.wb + 900) { clouds.splice(i, 1); }
    }
  }
  const drops = [];
  const splashes = [];
  function drawRain(dt, k) {
    rain4(dt, k);
  }
  function rain4(dt, k) {
    const n = Math.round(200 * k), wind = 0.18 + 0.12 * (k - 1), nt = env.night > 0.5;
    while (drops.length < n) { const z = Math.random(); drops.push({ x: Math.random() * W * 1.2, y: Math.random() * H, z, s: 360 + z * 420, l: 7 + z * 16 }); }
    if (drops.length > n) drops.length = n;
    for (let layer = 0; layer < 3; layer++) {
      const lo = layer / 3, hi = (layer + 1) / 3;
      ctx.strokeStyle = nt ? `rgba(190,205,225,${0.22 + layer * 0.16})` : `rgba(232,240,246,${0.3 + layer * 0.22})`; ctx.lineWidth = 0.7 + layer * 0.55; ctx.lineCap = 'round'; ctx.beginPath();
      for (const d of drops) {
        if (d.z == null) d.z = Math.random();
        if (d.z < lo || d.z >= hi) continue;
        d.y += (d.s || 500) * dt; d.x -= (d.s || 500) * wind * dt;
        if (d.y > H) { if (splashes.length < 40 && Math.random() < 0.5) splashes.push({ x: d.x, y: H * (0.2 + Math.random() * 0.8), t: 0, z: d.z }); d.y = -20; d.x = Math.random() * W * 1.2; }
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - (d.l || 12) * wind, d.y + (d.l || 12));
      }
      ctx.stroke();
    }
    // splashes: rings in three fading steps, each step one path (a few draw calls instead of hundreds)
    const ring = [new Path2D(), new Path2D(), new Path2D()], hop = new Path2D();
    for (let i = splashes.length - 1; i >= 0; i--) {
      const p = splashes[i]; p.t += dt * 2.6;
      if (p.t >= 1) { splashes.splice(i, 1); continue; }
      const s = 0.7 + (p.z || 0.5) * 0.8, rx = (1.5 + p.t * 6) * s, ry = (0.6 + p.t * 2.4) * s;
      const rp = ring[Math.min(2, Math.floor(p.t * 3))]; rp.moveTo(p.x + rx, p.y); rp.ellipse(p.x, p.y, rx, ry, 0, 0, 7);
      if (p.t < 0.3) { const hy = p.y - (1 + p.t * 10 - p.t * p.t * 18) * s; hop.rect(p.x - 2.2 * s - 0.6, hy - 0.6, 1.2, 1.2); hop.rect(p.x - 0.6, hy - 1.6, 1.2, 1.2); hop.rect(p.x + 2.2 * s - 0.6, hy - 0.6, 1.2, 1.2); }
    }
    ctx.lineWidth = 0.8;
    for (let r = 0; r < 3; r++) { ctx.strokeStyle = `rgba(240,246,250,${(0.55 - r * 0.17).toFixed(2)})`; ctx.stroke(ring[r]); }
    ctx.fillStyle = 'rgba(245,250,252,0.7)'; ctx.fill(hop);
    // haze at the bottom and a grey tint: one gradient, made again only when the screen, the night or the strength changes
    const gk = H + '|' + nt + '|' + k;
    if (rainG.k !== gk) { const g = ctx.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(200,212,222,0)'); g.addColorStop(1, nt ? `rgba(120,135,155,${0.16 * k})` : `rgba(214,224,232,${0.22 * k})`); rainG.k = gk; rainG.g = g; }
    ctx.fillStyle = `rgba(70,85,100,${0.06 * k})`; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = rainG.g; ctx.fillRect(0, H * 0.55, W, H * 0.45);
  }
  const rainG = { k: '', g: null };
  // soft cloud shadows drifting over the map on grey days
  const shadows = [];
  function drawCloudShadows(dt) {
    const on = WX && WX.clouds;
    if (!on && !shadows.length) return;
    while (on && shadows.length < 5) shadows.push({ x: Math.random() * W * 1.6 - W * 0.3, y: Math.random() * H, r: 90 + Math.random() * 120, a: 0 });
    for (let i = shadows.length - 1; i >= 0; i--) {
      const c = shadows[i];
      c.a += (on ? 1 : -1) * dt * 0.25; c.a = Math.min(1, c.a);
      c.x += 14 * dt; c.y -= 4 * dt;
      if (SKY) { // shadows lie on the ground: they move with the map too
        c.x += (SKY.a - 1) * (c.x - W / 2) + SKY.dx; c.y += (SKY.a - 1) * (c.y - H / 2) + SKY.dy;
        if (c.x + c.r < 0) c.x += W + 2 * c.r;
        if (c.y + c.r < 0) c.y += H + 2 * c.r; else if (c.y - c.r > H) c.y -= H + 2 * c.r;
      }
      if (c.a <= 0 || c.x - c.r > W) { shadows.splice(i, 1); continue; }
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
      g.addColorStop(0, `rgba(40,55,70,${0.13 * c.a})`); g.addColorStop(1, 'rgba(40,55,70,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  // thunderstorm: a bolt, a flash, a rumble a moment later
  let boltT = 3, flash = 0, bolt = null;
  function drawLightning(dt) {
    boltT -= dt;
    if (boltT < 0 && !R.menuMode) {
      boltT = 4 + Math.random() * 8; flash = 1;
      const pts = []; let x = W * (0.15 + Math.random() * 0.7), y = -10;
      const end = H * (0.3 + Math.random() * 0.35);
      while (y < end) { pts.push([x, y]); x += (Math.random() - 0.5) * 34; y += 14 + Math.random() * 22; }
      bolt = { pts };
      bolt.life = bolt.max = 0.42; bolt.br = []; for (let i = 2; i < pts.length - 1; i += 2) { if (Math.random() < 0.6) { const b = [pts[i]]; let bx = pts[i][0], by = pts[i][1]; const dir = Math.random() < 0.5 ? -1 : 1; for (let j = 0; j < 3; j++) { bx += dir * (8 + Math.random() * 16); by += 10 + Math.random() * 14; b.push([bx, by]); } bolt.br.push(b); } }
      if (LH.audio && LH.audio.thunder) LH.audio.thunder(0.4 + Math.random() * 1.2);
    }
    if (bolt) {
      bolt.life -= dt;
      const k = Math.max(0, bolt.life / bolt.max), flick = k > 0.5 || Math.sin(T * 60) > 0 ? 1 : 0.5, end = bolt.pts[bolt.pts.length - 1];
      const sky = ctx.createRadialGradient(end[0], end[1] * 0.4, 0, end[0], end[1] * 0.4, H * 0.7); sky.addColorStop(0, `rgba(225,232,255,${0.32 * k})`); sky.addColorStop(1, 'rgba(225,232,255,0)');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const path = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const [wd, col] of [[10, `rgba(160,180,255,${0.18 * k * flick})`], [4.5, `rgba(200,215,255,${0.45 * k * flick})`], [1.8, `rgba(255,255,250,${k * flick})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = wd; path(bolt.pts); ctx.lineWidth = wd * 0.55; bolt.br.forEach(path);
      }
      const g = ctx.createRadialGradient(end[0], end[1], 0, end[0], end[1], 40); g.addColorStop(0, `rgba(255,250,230,${0.5 * k})`); g.addColorStop(1, 'rgba(255,250,230,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(end[0], end[1], 40, 18, 0, 0, 7); ctx.fill();
      if (bolt.life <= 0) bolt = null;
    }
    if (flash > 0) { ctx.fillStyle = `rgba(235,240,255,${flash * 0.18})`; ctx.fillRect(0, 0, W, H); flash -= dt * 4; }
  }
  // fog: a pale veil with slow drifting banks
  const banks = [];
  function drawFog(dt) {
    const nt = env.night > 0.5;
    while (banks.length < 11) banks.push({ x: Math.random() * W * 1.4 - W * 0.2, y: Math.random() * H, w: 160 + Math.random() * 260, s: 5 + Math.random() * 9, a: 0.35 + Math.random() * 0.4 });
    ctx.fillStyle = nt ? 'rgba(150,160,175,0.22)' : 'rgba(238,241,243,0.34)'; ctx.fillRect(0, 0, W, H);
    const lg = ctx.createLinearGradient(0, H * 0.45, 0, H); lg.addColorStop(0, 'rgba(244,246,247,0)'); lg.addColorStop(1, nt ? 'rgba(170,180,195,0.3)' : 'rgba(244,246,247,0.38)'); ctx.fillStyle = lg; ctx.fillRect(0, H * 0.45, W, H * 0.55);
    for (const b of banks) {
      b.x += b.s * dt; if (b.x - b.w > W) { b.x = -b.w; b.y = Math.random() * H; }
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1, 0.34);
      const ba = b.a || 0.55, g = ctx.createRadialGradient(0, 0, 0, 0, 0, b.w), c = nt ? '172,182,197' : '247,249,250';
      g.addColorStop(0, `rgba(${c},${0.5 * ba})`); g.addColorStop(0.55, `rgba(${c},${0.26 * ba})`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, b.w, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  function drawBirds(dt) {
    birdTimer -= dt;
    if (birdTimer < 0 && birds.length < 1) { // world position (wx, wy), so the flock stays put on the map while it is dragged
      birdTimer = 18 + Math.random() * 25;
      birds.push({ wx: cam.x + (-W / 2 - 40) / cam.z, wy: cam.y + (120 + Math.random() * H * 0.4 - H / 2) / cam.z, n: 3 + Math.floor(Math.random() * 4) });
    }
    for (let i = birds.length - 1; i >= 0; i--) {
      const f = birds[i]; f.wx += 42 * dt; f.wy -= 4.5 * dt;
      f.x = (f.wx - cam.x) * cam.z + W / 2; f.y = (f.wy - cam.y) * cam.z + H / 2;
      if (f.x > W + 140 || f.x < -W || f.y < -H * 0.6 || f.y > H * 1.6) { birds.splice(i, 1); continue; }
      // gulls: flap and glide in turns, their shadows slide over the town
      for (let k = 0; k < f.n; k++) {
        const bx = f.x - k * 16, by = f.y + Math.abs(k - (f.n - 1) / 2) * 9 + (k % 2) * 4, glide = Math.sin(T * 0.7 + k) > 0.3, fl = glide ? 0.4 : Math.sin(T * 8 + k * 1.3), s = 1.6;
        ctx.fillStyle = 'rgba(40,50,40,0.13)'; ctx.beginPath(); ctx.ellipse(bx + 40, by + 120, 7 * s, 1.8 * s, 0, 0, 7); ctx.fill();
        const wy = -fl * 4.5 * s;
        ctx.fillStyle = '#f4f2ec'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - 4 * s, by - 2 * s + wy * 0.5, bx - 9 * s, by + wy); ctx.quadraticCurveTo(bx - 4 * s, by + 0.6 * s, bx, by + 1.4 * s); ctx.quadraticCurveTo(bx + 4 * s, by + 0.6 * s, bx + 9 * s, by + wy); ctx.quadraticCurveTo(bx + 4 * s, by - 2 * s + wy * 0.5, bx, by); ctx.fill();
        ctx.fillStyle = '#5b6168'; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx + sg * 9 * s, by + wy); ctx.lineTo(bx + sg * 6.4 * s, by + wy * 0.75 - 0.4); ctx.lineTo(bx + sg * 7 * s, by + wy * 0.8 + 1); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(bx + 0.6, by + 0.4, 2.6 * s, 1.1 * s, -0.15, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8a23a'; ctx.fillRect(bx + 3.2 * s, by - 0.1, 1.4, 0.7);
      }
    }
  }

  // ---------- buses, ships, sea life, fires, bubbles, weather -------------------------
  function drawBusAt(u, v, dir, color, roof) {
    const along = dir % 2 === 0, L = 0.46, Wb = 0.15;
    const w = along ? L : Wb, d = along ? Wb : L;
    drawBox({ u: u - w / 2, v: v - d / 2, w, d, h: 6, c: color, roof: { t: 'flat', c: roof }, nosnow: 1 });
    const glass = env.night > 0.4 ? '#ffe2a0' : C('#4f6474'), n = 5;
    for (let i = 0; i < n; i++) {
      const t0 = -L / 2 + 0.035 + (i * (L - 0.07)) / n, t1 = t0 + (L - 0.07) / n - 0.012;
      if (along) poly([[u + t0, v + Wb / 2 + 0.001, 3.3], [u + t1, v + Wb / 2 + 0.001, 3.3], [u + t1, v + Wb / 2 + 0.001, 5.4], [u + t0, v + Wb / 2 + 0.001, 5.4]], i === 0 && env.night <= 0.4 ? C('#3c4e5c') : glass);
      else poly([[u + Wb / 2 + 0.001, v + t0, 3.3], [u + Wb / 2 + 0.001, v + t1, 3.3], [u + Wb / 2 + 0.001, v + t1, 5.4], [u + Wb / 2 + 0.001, v + t0, 5.4]], C(glass, -0.1));
    }
    const fr = along ? [u + L / 2 + 0.001, v] : [u, v + L / 2 + 0.001];
    if (along) poly([[fr[0], v - Wb / 2 + 0.02, 3.3], [fr[0], v + Wb / 2 - 0.02, 3.3], [fr[0], v + Wb / 2 - 0.02, 5.5], [fr[0], v - Wb / 2 + 0.02, 5.5]], C('#4f6474', -0.15));
    else poly([[u - Wb / 2 + 0.02, fr[1], 3.3], [u + Wb / 2 - 0.02, fr[1], 3.3], [u + Wb / 2 - 0.02, fr[1], 5.5], [u - Wb / 2 + 0.02, fr[1], 5.5]], C('#4f6474'));
    ctx.fillStyle = '#2d3235';
    for (const t of [-L * 0.32, L * 0.3]) { const [wx, wy] = along ? P(u + t, v + Wb / 2, 1) : P(u + Wb / 2, v + t, 1); ctx.beginPath(); ctx.ellipse(OX + wx, OY + wy, 1.7, 1.5, 0, 0, 7); ctx.fill(); }
  }
  // a tram: two cream cars in the line's colour with a pantograph; rails are laid along every tram line
  function drawTramAt(u, v, dir, color) {
    const along = dir % 2 === 0, L = 0.74, Wb = 0.16, gap = 0.03, half = (L - gap) / 2;
    const glass = env.night > 0.4 ? '#ffe2a0' : C('#4f6474');
    for (const k of [-1, 1]) {
      const cu = along ? u + k * (half + gap) / 2 : u, cv = along ? v : v + k * (half + gap) / 2;
      const w = along ? half : Wb, d = along ? Wb : half;
      drawBox({ u: cu - w / 2, v: cv - d / 2, w, d, h: 6.4, c: '#f3efe4', roof: { t: 'flat', c: '#dcd7ca' }, nosnow: 1 });
      const n = 3;
      for (let i = 0; i < n; i++) {
        const t0 = -half / 2 + 0.03 + (i * (half - 0.06)) / n, t1 = t0 + (half - 0.06) / n - 0.014;
        if (along) poly([[cu + t0, cv + Wb / 2 + 0.001, 3.2], [cu + t1, cv + Wb / 2 + 0.001, 3.2], [cu + t1, cv + Wb / 2 + 0.001, 5.4], [cu + t0, cv + Wb / 2 + 0.001, 5.4]], glass);
        else poly([[cu + Wb / 2 + 0.001, cv + t0, 3.2], [cu + Wb / 2 + 0.001, cv + t1, 3.2], [cu + Wb / 2 + 0.001, cv + t1, 5.4], [cu + Wb / 2 + 0.001, cv + t0, 5.4]], C(glass, -0.1));
      }
      if (along) poly([[cu - half / 2, cv + Wb / 2 + 0.002, 1.2], [cu + half / 2, cv + Wb / 2 + 0.002, 1.2], [cu + half / 2, cv + Wb / 2 + 0.002, 2.6], [cu - half / 2, cv + Wb / 2 + 0.002, 2.6]], C(color));
      else poly([[cu + Wb / 2 + 0.002, cv - half / 2, 1.2], [cu + Wb / 2 + 0.002, cv + half / 2, 1.2], [cu + Wb / 2 + 0.002, cv + half / 2, 2.6], [cu + Wb / 2 + 0.002, cv - half / 2, 2.6]], C(color, -0.1));
    }
    // pantograph on the front car
    const [px, py] = P(u, v, 6.4), [qx, qy] = P(u, v, 10.5);
    ctx.strokeStyle = '#3b4046'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(px - 2, py); ctx.lineTo(qx, qy); ctx.lineTo(px + 2, py); ctx.moveTo(qx - 3, qy); ctx.lineTo(qx + 3, qy); ctx.stroke();
    if (env.night > 0.4) { const [lx, ly] = P(u, v, 4); lights.push([lx, ly, 16, '255,225,160', 0.4]); }
  }
  function drawTramRails() {
    const st = LH.state, G = LH.game;
    if (!st || !st.lines || cam.z < 0.35) return;
    ctx.lineCap = 'round';
    for (const l of st.lines) {
      if (l.kind !== 'tram') continue;
      const path = G.linePath(l);
      if (!path) continue;
      for (const off of [-0.075, 0.075]) {
        for (const [col, w, dz] of [['rgba(70,74,78,0.75)', 1.3, 0], ['rgba(225,228,230,0.7)', 0.5, 0.25]]) {
          ctx.strokeStyle = col; ctx.lineWidth = w * Math.max(0.6, cam.z > 1 ? 1 : cam.z); ctx.beginPath();
          for (let i = 0; i < path.length; i++) {
            const a = path[i], n = path[(i + 1) % path.length];
            if (Math.abs(n[0] - a[0]) + Math.abs(n[1] - a[1]) !== 1) continue;
            const ou = n[1] !== a[1] ? off : 0, ov = n[0] !== a[0] ? off : 0;
            const [x0, y0] = P(a[0] + 0.5 + ou, a[1] + 0.5 + ov, 0.2 + dz), [x1, y1] = P(n[0] + 0.5 + ou, n[1] + 0.5 + ov, 0.2 + dz);
            ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
          }
          ctx.stroke();
        }
      }
    }
    ctx.lineCap = 'butt';
  }
  // garbage truck: green cab, a ribbed grey body and an amber light
  function drawTrashTruck(u, v, dir) {
    const along = dir % 2 === 0, L = 0.46, Wt = 0.17, w = along ? L : Wt, d = along ? Wt : L;
    const fwd = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir] || [1, 0];
    const cabL = 0.13, bodyL = L - cabL - 0.02;
    const cu = u + fwd[0] * (L / 2 - cabL / 2), cv = v + fwd[1] * (L / 2 - cabL / 2);
    const bu = u - fwd[0] * (L / 2 - bodyL / 2), bv = v - fwd[1] * (L / 2 - bodyL / 2);
    const cw = along ? cabL : Wt, cd = along ? Wt : cabL, bw = along ? bodyL : Wt, bd = along ? Wt : bodyL;
    drawBox({ u: bu - bw / 2, v: bv - bd / 2, w: bw, d: bd, h: 7, c: '#8c969a', roof: { t: 'flat', c: '#a3acaf' }, nosnow: 1 });
    drawBox({ u: cu - cw / 2, v: cv - cd / 2, w: cw, d: cd, h: 5.5, c: '#5c8f62', roof: { t: 'flat', c: '#6fa275' }, nosnow: 1 });
    const [x, y] = P(cu, cv, 6.6);
    ctx.fillStyle = Math.floor(T * 3) % 2 ? '#f0a030' : '#c98020'; ctx.beginPath(); ctx.arc(x, y, 1.1, 0, 7); ctx.fill();
  }
  const lineBuses = [];
  function updateLineBuses(dt) {
    const st = LH.state, G = LH.game;
    if (!st || !st.lines) { lineBuses.length = 0; return; }
    const valid = st.lines.filter((l) => G.linePath(l));
    for (let i = lineBuses.length - 1; i >= 0; i--) if (!valid.find((l) => l.id === lineBuses[i].lid)) lineBuses.splice(i, 1);
    for (const l of valid) {
      const path = G.linePath(l);
      const want = path.length > 24 ? 2 : 1;
      const mine = lineBuses.filter((b) => b.lid === l.id);
      for (let k = mine.length; k < want; k++) lineBuses.push({ lid: l.id, i: Math.floor((k / want) * path.length), p: 0, wait: 0, c: l.c, tram: l.kind === 'tram' });
    }
    const sp = (st.paused ? 0 : 1) * dt * (st.speed || 1) * 0.7;
    for (const b of lineBuses) {
      const l = valid.find((x) => x.id === b.lid), path = G.linePath(l);
      b.c = l.c; b.tram = l.kind === 'tram';
      if (b.wait > 0) b.wait -= dt;
      else {
        b.p += sp;
        while (b.p >= 1) {
          b.p -= 1; b.i = (b.i + 1) % path.length;
          const [tx, ty] = path[b.i];
          for (const u of l.stops) { const sb = st.byUid.get(u); if (sb && Math.abs(sb.x - tx) + Math.abs(sb.y - ty) === (G.roadStop(sb) ? 0 : 1)) { b.wait = 1.4; b.p = 0; break; } }
        }
      }
      const L = path.length, at = (k) => path[((k % L) + L) % L];
      const dirOf = (k) => { const a = at(k), n = at(k + 1), dx = n[0] - a[0], dy = n[1] - a[1]; return Math.abs(dx) + Math.abs(dy) !== 1 ? -1 : dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3; };
      const d0 = dirOf(b.i - 1), d1 = dirOf(b.i), d2 = dirOf(b.i + 1);
      if (d1 < 0) { const a = at(b.i); b.p = 0; b.u = a[0] + 0.5; b.v = a[1] + 0.5; continue; }
      // from the centre of one tile to the centre of the next: second half of this tile, then first half of the next
      if (b.p < 0.5) { const a = at(b.i); [b.u, b.v] = laneAt(a[0], a[1], d0 < 0 ? d1 : d0, d1, 0.5 + b.p); b.dir = b.p < 0 ? d0 : d1; }
      else { const n = at(b.i + 1); const out = d2 < 0 ? d1 : d2; [b.u, b.v] = laneAt(n[0], n[1], d1, out, b.p - 0.5); b.dir = b.p < 1 ? (b.p - 0.5 < 0.5 ? d1 : out) : d1; }
    }
  }
  function drawLineOverlay() {
    const st = LH.state, G = LH.game;
    for (const l of st.lines || []) {
      const path = G.linePath(l);
      if (!path) continue;
      ctx.strokeStyle = l.c; ctx.globalAlpha = 0.85; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.setLineDash([7, 5]);
      ctx.beginPath();
      path.forEach(([x, y], i) => { const [px, py] = P(x + 0.5, y + 0.5, 0.5); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      ctx.closePath(); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      l.stops.forEach((u, i) => {
        const b = st.byUid.get(u); if (!b) return;
        const [x, y] = P(b.x + 0.5, b.y + 0.5, 0);
        ctx.fillStyle = l.c; ctx.beginPath(); ctx.arc(x, y - 30, 7, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 9px ui-rounded, -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), x, y - 27);
      });
    }
  }
  function cloud4(c, i, a) {
    const al = Math.min(0.55, a * 1.4) * (1 - env.night * 0.55), r = c.r, seed = (i * 7919) % 97;
    const puffs = [];
    for (let k = 0; k < 7; k++) { const t = (k / 6) * 2 - 1, h = Math.cos(t * 1.4); puffs.push([c.x + t * r * 0.95, c.y - h * r * 0.22 - ((seed + k * 13) % 7) * r * 0.012, r * (0.3 + h * 0.18 + ((seed + k * 5) % 5) * 0.02)]); }
    ctx.fillStyle = `rgba(40,60,80,${al * 0.28})`; ctx.beginPath(); ctx.ellipse(c.x + r * 0.7, c.y + r * 0.9, r * 1.15, r * 0.36, 0, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(214,224,234,${al})`; ctx.beginPath(); for (const [x, y, rr] of puffs) { ctx.moveTo(x + rr, y + rr * 0.15); ctx.arc(x, y + rr * 0.15, rr, 0, 7); } ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${al})`; ctx.beginPath(); for (const [x, y, rr] of puffs) { ctx.moveTo(x + rr * 0.9, y - rr * 0.05); ctx.arc(x - rr * 0.05, y - rr * 0.05, rr * 0.9, 0, 7); } ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${al * 0.6})`; ctx.beginPath(); for (const [x, y, rr] of puffs) { ctx.moveTo(x - rr * 0.2 + rr * 0.45, y - rr * 0.35); ctx.arc(x - rr * 0.2, y - rr * 0.35, rr * 0.45, 0, 7); } ctx.fill();
  }
  function drawShip(b) {
    ship4(b);
  }
  function ship4(b) {
    const [x, y] = P(b.u, b.v, 0), nt = env.night > 0.4;
    const bob = Math.sin(T * 1.2 + b.u) * 0.6;
    const flip = b.d === 1 || b.d === 2 ? -1 : 1;
    const sc = b.sc || 1;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(flip * sc, sc);
    if (b.still) { // moored: rings of ripples along the hull instead of a wake
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1 / sc;
      for (let i = 0; i < 2; i++) { const o = ((T * 4 + i * 4) % 8); ctx.beginPath(); ctx.ellipse(0, 5, 36 + o, 3 + o * 0.35, 0, 0, 7); ctx.stroke(); }
    } else {
    // wake: a foam V spreading behind the stern and a bow wave
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.moveTo(-28, 4); ctx.lineTo(-70, 0); ctx.lineTo(-70, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const o = ((T * 18 + i * 12) % 48); ctx.moveTo(-30 - o, 4 - o * 0.08); ctx.lineTo(-34 - o, 3 - o * 0.1); ctx.moveTo(-30 - o, 6 + o * 0.12); ctx.lineTo(-34 - o, 7 + o * 0.14); }
    ctx.stroke(); ctx.beginPath(); ctx.ellipse(31, 5, 4, 1.6, 0, 0, 7); ctx.stroke();
    }
    const hull = (top, bot, len, col, keel) => {
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.moveTo(-len, top); ctx.lineTo(len - 4, top); ctx.quadraticCurveTo(len + 4, top, len + 2, top + 2); ctx.lineTo(len - 6, bot); ctx.lineTo(-len + 3, bot); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C(keel); ctx.beginPath(); ctx.moveTo(-len + 1.5, bot - 2); ctx.lineTo(len - 4.6, bot - 2); ctx.lineTo(len - 6, bot); ctx.lineTo(-len + 3, bot); ctx.closePath(); ctx.fill();
    };
    if (b.kind === 'cruise') {
      hull(-4, 6, 32, '#f6f4ee', '#c0533f');
      ctx.fillStyle = C('#4f6782'); ctx.fillRect(-30, 0, 58, 1.6);
      const deck = (y0, x0, x1, hgt) => { ctx.fillStyle = C('#ffffff'); ctx.fillRect(x0, y0 - hgt, x1 - x0, hgt); ctx.fillStyle = C('#dcd8cf'); ctx.fillRect(x0, y0 - 1, x1 - x0, 1); ctx.fillStyle = nt ? '#ffe2a0' : C('#8fb0c4'); for (let xx = x0 + 2; xx < x1 - 2; xx += 3.2) ctx.fillRect(xx, y0 - hgt + 1.4, 2, 1.8); };
      deck(-4, -26, 24, 5); deck(-9, -22, 20, 5); deck(-14, -16, 14, 5);
      ctx.fillStyle = C('#e8eef0'); ctx.fillRect(10, -20, 8, 6); ctx.fillStyle = C('#2c3036'); ctx.fillRect(11, -19, 6, 1.6);
      ctx.fillStyle = C('#e58f45'); for (let xx = -20; xx < 14; xx += 8) { ctx.beginPath(); ctx.ellipse(xx + 3, -9.6, 2.6, 1.1, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = C('#f3f1ea'); ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(4, -14); ctx.lineTo(3, -24); ctx.lineTo(-2, -24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C('#c96a5b'); ctx.fillRect(-2.6, -23, 6, 3); ctx.fillStyle = C('#2c3036'); ctx.fillRect(-2.2, -25, 5.2, 1.4);
      if (Math.random() < 0.3) emit(x + flip * 0.5, y + bob - 26, 'steam', 0.2);
      if (nt) { lights.push([x, y - 8, 36, '255,220,150', 0.45]); }
    } else {
      hull(-3, 5, 32, '#3f5a78', '#c0533f');
      const cols = ['#c96a5b', '#5f97c9', '#e8b84a', '#7db37a', '#e8b84a', '#c96a5b', '#5f97c9', '#7db37a'];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const cx = -26 + i * 7.6, h = 4, yy = -3 - (r + 1) * h; if (r && (i + Math.floor(b.u)) % 3 === 0) continue; ctx.fillStyle = C(cols[(i + r * 3) % cols.length]); ctx.fillRect(cx, yy, 7, h - 0.4); ctx.fillStyle = C(cols[(i + r * 3) % cols.length], -0.2); ctx.fillRect(cx, yy + h - 1.2, 7, 0.8); ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (let k = 1; k < 4; k++) ctx.fillRect(cx + k * 1.75, yy, 0.4, h - 0.4); }
      ctx.fillStyle = C('#f3f1ea'); ctx.fillRect(20, -16, 9, 13); ctx.fillRect(18.5, -16, 12, 2);
      ctx.fillStyle = nt ? '#ffe2a0' : C('#2c3036'); ctx.fillRect(21, -13.5, 7, 1.6); ctx.fillStyle = C('#9fb6c4'); ctx.fillRect(21, -10, 7, 1.2);
      ctx.fillStyle = C('#c96a5b'); ctx.fillRect(25.5, -21, 3, 5);
      if (nt) lights.push([x + flip * 24, y - 12, 16, '255,220,150', 0.4]);
    }
    ctx.restore();
  }
  // sea life: dolphins and the occasional whale
  const seaLife = [];
  let seaTimer = 4;
  function openSea(u, v) { const W = Wd(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (W.typeAt(u + dx, v + dy) !== W.T.SEA) return false; return true; }
  function drawSeaLife(dt) {
    seaTimer -= dt;
    if (seaTimer < 0) {
      seaTimer = 4 + Math.random() * 7;
      for (let tries = 0; tries < 10; tries++) {
        const sx = Math.random() * W, sy = Math.random() * H;
        const [u, v] = R.screenToTile(sx, sy);
        if (!openSea(u, v)) continue;
        const whale = Math.random() < 0.14;
        seaLife.push({ u: u + 0.5, v: v + 0.5, t: 0, dur: whale ? 6 : 1.5, whale, dir: Math.random() < 0.5 ? 1 : -1, n: whale ? 1 : 1 + Math.floor(Math.random() * 3) });
        break;
      }
    }
    for (let i = seaLife.length - 1; i >= 0; i--) {
      const f = seaLife[i]; f.t += dt;
      if (f.t > f.dur) { seaLife.splice(i, 1); continue; }
      const [x, y] = P(f.u, f.v, 0);
      if (f.whale) {
        const k = f.t / f.dur, rise = Math.sin(k * Math.PI);
        ctx.fillStyle = C('#4d6470'); ctx.beginPath(); ctx.ellipse(x, y, 16 * rise + 2, 4 * rise + 1, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + 1, 20, 5, 0, 0, 7); ctx.stroke();
        if (k > 0.25 && k < 0.6) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * 0.22, r = 8 + ((f.t * 30 + j * 5) % 12); ctx.beginPath(); ctx.arc(x - 6 + Math.cos(a) * r * 0.6, y - 6 + Math.sin(a) * r, 1.3, 0, 7); ctx.fill(); } }
      } else {
        for (let j = 0; j < f.n; j++) {
          const t = Math.max(0, Math.min(1, (f.t - j * 0.18) / 1.1));
          if (t <= 0 || t >= 1) continue;
          const ox = (t - 0.5) * 28 * f.dir + j * 6, oy = -Math.sin(t * Math.PI) * 14 + j * 3;
          const ang = Math.atan2(-Math.cos(t * Math.PI) * 14 * Math.PI, 28 * f.dir);
          ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(ang);
          ctx.fillStyle = C('#7f97a6'); ctx.beginPath(); ctx.ellipse(0, 0, 6, 2, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-1, -1.6); ctx.lineTo(1.5, -4); ctx.lineTo(2.5, -1.2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-9, -2.5); ctx.lineTo(-9, 2.5); ctx.fill();
          ctx.restore();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
        const k = f.t / f.dur;
        ctx.beginPath(); ctx.ellipse(x - 14 * f.dir, y, 4 + k * 6, 1.5 + k * 2, 0, 0, 7); ctx.stroke();
        if (k > 0.6) { ctx.beginPath(); ctx.ellipse(x + 14 * f.dir, y, 2 + (k - 0.6) * 18, 1 + (k - 0.6) * 6, 0, 0, 7); ctx.stroke(); }
      }
    }
  }
  // gulls circling over the coast
  const gulls = [];
  function drawGulls(dt) {
    if (R.menuMode && gulls.length > 2) return;
    if (gulls.length < 4 && Math.random() < 0.02 && env.night < 0.6) {
      const sx = Math.random() * W, sy = Math.random() * H;
      const [u, v] = R.screenToTile(sx, sy), t = Wd().typeAt(u, v);
      if (t === Wd().T.SAND || t === Wd().T.SHALLOW || t === Wd().T.SEA) { const [x, y] = P(u, v, 0); gulls.push({ cx: x, cy: y - 40, r: 30 + Math.random() * 40, a: Math.random() * 6, sp: 0.4 + Math.random() * 0.4, life: 30 + Math.random() * 30 }); }
    }
    ctx.strokeStyle = 'rgba(250,250,248,0.95)'; ctx.lineWidth = 1.4;
    for (let i = gulls.length - 1; i >= 0; i--) {
      const g = gulls[i]; g.life -= dt; g.a += g.sp * dt;
      if (g.life < 0) { gulls.splice(i, 1); continue; }
      const x = g.cx + Math.cos(g.a) * g.r, y = g.cy + Math.sin(g.a) * g.r * 0.5, fl = Math.sin(T * 7 + i) * 2;
      ctx.beginPath(); ctx.moveTo(x - 5, y - fl); ctx.quadraticCurveTo(x - 2, y - 3, x, y); ctx.quadraticCurveTo(x + 2, y - 3, x + 5, y - fl); ctx.stroke();
    }
  }
  // fireflies on summer nights
  const flies = [];
  function drawFireflies(dt) {
    if (SEAS !== 1 || env.night < 0.5) { flies.length = 0; return; }
    while (flies.length < 26) {
      const [u, v] = R.screenToTileF(Math.random() * W, Math.random() * H);
      const t = Wd().typeAt(Math.floor(u), Math.floor(v));
      if (t === 0 || t === 1) flies.push({ u, v, ph: Math.random() * 6, a: Math.random() * 6 }); else if (Math.random() < 0.2) break;
    }
    for (const f of flies) {
      f.a += dt * 0.6; f.u += Math.cos(f.a) * dt * 0.15; f.v += Math.sin(f.a * 1.3) * dt * 0.15;
      const [x, y] = P(f.u, f.v, 8 + Math.sin(T + f.ph) * 3);
      const on = Math.max(0, Math.sin(T * 2 + f.ph));
      if (on > 0.1) { ctx.fillStyle = `rgba(250,240,150,${on})`; ctx.beginPath(); ctx.arc(x, y, 1.2, 0, 7); ctx.fill(); lights.push([x, y, 8, '240,240,140', 0.5 * on]); }
    }
  }
  // wildfire
  // the fire truck: leaves its station, follows the roads to the road tile nearest the fire and parks there;
  // the hose reaches the flames from the kerb. With no road route it falls back to driving straight there.
  const truckRoutes = new WeakMap();
  function truckRoute(f) {
    let r = truckRoutes.get(f); if (r) return r;
    const st = LH.state, stn = st.blist.find((b) => b.id === 'fire' && b.x === f.sx && b.y === f.sy), S = stn ? LH.DEFS[stn.id].size || 1 : 1;
    const key = (x, y) => x + ',' + y, starts = [];
    for (let i = -1; i <= S; i++) for (const [x, y] of [[f.sx + i, f.sy - 1], [f.sx + i, f.sy + S], [f.sx - 1, f.sy + i], [f.sx + S, f.sy + i]]) if (roadAt(x, y)) starts.push([x, y]);
    // the road tile closest to the fire, a few tiles at most
    let goal = null, gd = 1e9;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = f.x + dx, y = f.y + dy, dd = Math.hypot(dx, dy); if (dd < gd && roadAt(x, y)) { gd = dd; goal = [x, y]; } }
    let path = null;
    if (starts.length && goal) { // breadth-first over road tiles
      const prev = new Map(), q = []; for (const s0 of starts) { prev.set(key(s0[0], s0[1]), null); q.push(s0); }
      for (let qi = 0; qi < q.length && qi < 6000; qi++) {
        const [x, y] = q[qi];
        if (x === goal[0] && y === goal[1]) { path = []; for (let p = [x, y]; p; p = prev.get(key(p[0], p[1]))) path.unshift(p); break; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (!prev.has(k) && roadAt(nx, ny)) { prev.set(k, [x, y]); q.push([nx, ny]); } }
      }
    }
    if (path) r = { pts: path.map(([x, y]) => [x + 0.5, y + 0.5]) };
    else { // straight, stopping a tile short of the fire
      const su = f.sx + 0.5, sv = f.sy + 0.5, fu = f.x + 0.5, fv = f.y + 0.5, dist = Math.hypot(fu - su, fv - sv), stop = Math.max(0, dist - 0.95);
      r = { pts: [[su, sv], [su + (fu - su) / (dist || 1) * stop, sv + (fv - sv) / (dist || 1) * stop]] };
    }
    let len = 0; r.seg = [0]; for (let i = 1; i < r.pts.length; i++) { len += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); r.seg.push(len); }
    r.len = len;
    truckRoutes.set(f, r);
    return r;
  }
  function truckPos(f) {
    if (!f.saved || f.sx == null || f.byHand) return null;
    const st = LH.state, r = truckRoute(f);
    // arrive with a few seconds left to spray, whatever the distance
    const tt = Math.max(1.5, Math.min(r.len / 1.8, (f.until - f.t0) - 4));
    const k = Math.min(1, Math.max(0, (st.simT - f.t0) / tt)), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, at = e * r.len;
    let i = 1; while (i < r.pts.length - 1 && r.seg[i] < at) i++;
    const a = r.pts[i - 1] || r.pts[0], b = r.pts[i] || a, sl = (r.seg[i] - r.seg[i - 1]) || 1, t = Math.min(1, Math.max(0, (at - r.seg[i - 1]) / sl));
    const ux = b[0] - a[0], vx = b[1] - a[1];
    return { u: a[0] + ux * t, v: a[1] + vx * t, dir: Math.abs(ux) >= Math.abs(vx) ? (ux >= 0 ? 0 : 2) : vx >= 0 ? 1 : 3, here: k >= 1 };
  }
  function drawTruck(f) {
    const tk = truckPos(f); if (!tk) return;
    OX = 0; OY = 0; ZS = 1;
    const along = tk.dir % 2 === 0, L = 0.42, Wt = 0.17, w = along ? L : Wt, d = along ? Wt : L;
    drawBox({ u: tk.u - w / 2, v: tk.v - d / 2, w, d, h: 6, c: '#d9473b', roof: { t: 'flat', c: '#c63d33' }, nosnow: 1 });
    const lw = along ? L * 0.7 : 0.05, ld = along ? 0.05 : L * 0.7; // the ladder on the roof
    drawBox({ u: tk.u - lw / 2, v: tk.v - ld / 2, w: lw, d: ld, h: 1, z: 6, c: '#e9e4d8', roof: { t: 'flat', c: '#e9e4d8' }, nosnow: 1 });
    const [x, y] = P(tk.u, tk.v, 8), on = Math.floor(T * 6) % 2;
    ctx.fillStyle = on ? '#5aa0ff' : '#ff5a4f'; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 7); ctx.fill();
    if (env.night > 0.3) lights.push([x, y, 12, on ? '90,160,255' : '255,90,80', 0.5]);
  }
  function drawFire(f) {
    const [x, y] = P(f.x + 0.5, f.y + 0.5, tileH(f.x, f.y));
    const st = LH.state, k = Math.max(0, Math.min(1, (f.until - st.simT) / 8));
    const s = f.saved ? 0.5 + 0.5 * k : 1;
    fire3(f, x, y, s);
    if (f.byHand) { // volunteers with buckets: water arcs onto the flames
      ctx.fillStyle = 'rgba(150,205,240,0.9)';
      for (let i = 0; i < 7; i++) { const ph = (T * 1.6 + i / 7) % 1, a = -1 + (i % 2) * 2; ctx.beginPath(); ctx.arc(x + a * (16 - ph * 14), y - 10 - Math.sin(ph * Math.PI) * 14, 1.4, 0, 7); ctx.fill(); }
    }
    const tk = truckPos(f);
    if (tk && tk.here) { // a short hose from the parked truck
      const [sx, sy] = P(tk.u, tk.v, 7);
      ctx.strokeStyle = 'rgba(140,200,240,0.9)'; ctx.lineWidth = 1.6; ctx.setLineDash([2, 3]); ctx.lineDashOffset = -T * 30;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + x) / 2, Math.min(sy, y) - 16, x, y - 6); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  const topCache = new Map();
  function bTop(b) {
    if (!b) return 6;
    const k = b.id + ':' + (b.lv || 0);
    let h = topCache.get(k);
    if (h == null) { h = 0; for (const q of LH.artFor(b.id, b.lv || 0)) if (q.k === 'box' || q.k === 'cyl') h = Math.max(h, (q.z || 0) + q.h + ((q.roof && q.roof.h) || 0) * 0.5); topCache.set(k, h = h || 8); }
    return h;
  }
  function fire3(f, x, y, s) {
    const b = LH.game && LH.game.at(f.x, f.y), top = Math.min(60, bTop(b)), by = y - top * 0.9;
    const gl = ctx.createRadialGradient(x, y, 0, x, y, 34); gl.addColorStop(0, `rgba(255,150,70,${0.35 * s})`); gl.addColorStop(1, 'rgba(255,150,70,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 34, y - 34, 68, 68);
    const layer = (n, w, hh, col, sp) => {
      ctx.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const ox = (i - (n - 1) / 2) * w * 0.9, fl = Math.sin(T * sp + i * 2.3) * 0.25 + Math.sin(T * sp * 1.7 + i) * 0.15, h = hh * (0.8 + fl) * s * (1 - Math.abs(i - (n - 1) / 2) / n * 0.6);
        ctx.beginPath(); ctx.moveTo(x + ox - w * 0.75, by); ctx.quadraticCurveTo(x + ox - w * 0.6, by - h * 0.55, x + ox + Math.sin(T * 7 + i) * w * 0.4, by - h); ctx.quadraticCurveTo(x + ox + w * 0.6, by - h * 0.55, x + ox + w * 0.75, by); ctx.closePath(); ctx.fill();
      }
    };
    layer(6, 4.6, 22, 'rgba(214,70,48,0.92)', 8);
    layer(5, 3.8, 16, 'rgba(244,140,52,0.95)', 10);
    layer(4, 2.8, 10, 'rgba(255,214,110,0.95)', 12);
    for (let i = 0; i < 12; i++) { const ph = (T * 0.7 + i * 0.137) % 1, ex = x + Math.sin(i * 7.1 + T * 1.3) * (6 + ph * 14), ey = by - 8 - ph * 40; ctx.fillStyle = `rgba(255,${170 + (i % 3) * 30},90,${(1 - ph) * s})`; ctx.fillRect(ex - 0.7, ey - 0.7, 1.4, 1.4); }
    if (Math.random() < 0.7) parts.push({ x: x + (Math.random() - 0.5) * 12, y: by - 18, vx: 4 + Math.random() * 5, vy: -16 - Math.random() * 8, life: 0, max: 3.2, r: 5.5, kind: 'smoke' });
    lights.push([x, by - 8, 64, '255,140,60', 0.65 * s]);
  }
  // citizen request bubbles
  function drawBubble(rq) {
    const st = LH.state, b = st.byUid.get(rq.uid);
    if (!b) return;
    const tpl = LH.REQUESTS.find((x) => x.id === rq.id);
    const s = LH.DEFS[b.id].size;
    const [x, y] = P(b.x + s / 2, b.y + s / 2, 0);
    const bob = Math.sin(T * 2.4 + b.uid) * 2.5;
    const sc = 1 / Math.max(0.72, cam.z);
    const yy = y - 54 * Math.min(1.2, s) - bob;
    ctx.save(); ctx.translate(x, yy); ctx.scale(sc, sc);
    const pu = (Math.sin(T * 3 + b.uid) + 1) / 2;
    ctx.fillStyle = `rgba(232,184,74,${0.18 + pu * 0.18})`; ctx.beginPath(); ctx.arc(0, -1, 17 + pu * 2, 0, 7); ctx.fill();
    ctx.shadowColor = 'rgba(40,45,40,0.22)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = 'rgba(255,253,248,0.99)'; ctx.beginPath(); ctx.arc(0, -1, 13.5, 0, 7); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(0, 17); ctx.lineTo(5, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8b84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -1, 13.5, 0, 7); ctx.stroke();
    ctx.font = '14px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((tpl && tpl.e) || '💬', 0, -0.5);
    ctx.fillStyle = '#d6603f'; ctx.beginPath(); ctx.arc(10, -11, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 8px ui-rounded, -apple-system, system-ui, sans-serif'; ctx.fillText('!', 10, -10.6);
    ctx.restore();
    const [scx, scy] = R.tileToScreen(b.x + s / 2, b.y + s / 2, 54 * Math.min(1.2, s) + bob);
    R.bubbles.push({ x: scx, y: scy, uid: rq.uid });
  }
  // ---------- surprises on the map ----------
  function drawFind(f) {
    const kd = LH.FINDS && LH.FINDS[f.k];
    if (!kd) return;
    const [x, y] = P(f.x + 0.5, f.y + 0.5, 0);
    const bob = Math.sin(T * 2.2 + f.x * 1.3 + f.y) * 2;
    const sc = 1 / Math.max(0.75, cam.z);
    const left = f.until - LH.state.simT;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    if (left < 20) ctx.globalAlpha = Math.max(0.2, left / 20);
    // glow ring on the ground
    const pulse = (((T * 0.8 + f.x * 0.1) % 1) + 1) % 1; // f.x can be negative: keep it in 0..1
    ctx.strokeStyle = `rgba(255,236,170,${0.8 * (1 - pulse)})`; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, 0, 6 + pulse * 10, (6 + pulse * 10) * 0.5, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(40,45,40,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.2, 0, 0, 7); ctx.fill();
    ctx.translate(0, -15 - bob);
    ctx.shadowColor = 'rgba(255,220,130,0.9)'; ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(255,252,240,0.96)'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.font = '12px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(kd.e, 0, 0.5);
    // tiny twinkles
    const tw = Math.sin(T * 4 + f.y) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(255,226,140,${tw})`; ctx.fillRect(9, -10, 2, 2); ctx.fillRect(-11, 4, 1.6, 1.6);
    ctx.restore();
    const [sx, sy] = R.tileToScreen(f.x + 0.5, f.y + 0.5, (15 + bob));
    R.findHits.push({ x: sx, y: sy, f });
  }
  R.findHits = [];
  R.findAt = function (sx, sy) { for (const h of R.findHits) if (Math.hypot(h.x - sx, h.y - sy) < 24) return h.f; return null; };

  // ---------- festival balloons ----------
  const balloons = [];
  let balloonT = 0;
  function drawBalloons(dt, st) {
    const on = (st.events || []).some((e) => e.id === 'festival' && e.until > st.simT);
    if (on && !R.menuMode && env.night < 0.7) {
      balloonT -= dt;
      if (balloonT < 0 && balloons.length < 40 && st.blist.length) {
        balloonT = 0.25 + Math.random() * 0.4;
        for (let tries = 0; tries < 6; tries++) {
          const b = st.blist[Math.floor(Math.random() * st.blist.length)];
          const d = LH.DEFS[b.id];
          if (d.cat === 'roads' && b.id !== 'plaza') continue;
          const [x, y] = P(b.x + Math.random() * d.size, b.y + Math.random() * d.size, 10);
          if (x < VR.wl || x > VR.wr || y < VR.wt || y > VR.wb) continue;
          balloons.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -14 - Math.random() * 10, life: 0, max: 7 + Math.random() * 3, c: ['#e2685a', '#f0c24f', '#5f97c9', '#7db37a', '#e58fb0', '#a283c9'][Math.floor(Math.random() * 6)], ph: Math.random() * 6 });
          break;
        }
      }
    }
    for (let i = balloons.length - 1; i >= 0; i--) {
      const bl = balloons[i];
      bl.life += dt;
      if (bl.life > bl.max) { balloons.splice(i, 1); continue; }
      bl.x += (bl.vx + Math.sin(T * 1.4 + bl.ph) * 4) * dt; bl.y += bl.vy * dt;
      const a = Math.min(1, bl.life * 2, (bl.max - bl.life) / 1.5);
      ctx.globalAlpha = a;
      ctx.strokeStyle = 'rgba(80,80,80,0.5)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(bl.x, bl.y + 5); ctx.quadraticCurveTo(bl.x + 2, bl.y + 9, bl.x, bl.y + 13); ctx.stroke();
      ctx.fillStyle = bl.c; ctx.beginPath(); ctx.ellipse(bl.x, bl.y, 3.6, 4.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(bl.x - 1.2, bl.y - 1.6, 0.9, 1.4, -0.4, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- shooting stars (tap one to make a wish) ----------
  let star = null, starTimer = 14;
  function drawShootingStar(dt) {
    const st = LH.state;
    if (R.menuMode || !st || env.rain || env.night < 0.85 || st.paused) { if (!star) return; }
    else if (!star) {
      starTimer -= dt * (st.speed || 1);
      if (starTimer < 0) {
        starTimer = 22 + Math.random() * 30;
        const fromLeft = Math.random() < 0.5;
        star = { x: fromLeft ? W * (0.05 + Math.random() * 0.4) : W * (0.55 + Math.random() * 0.4), y: H * (0.34 + Math.random() * 0.16), vx: (fromLeft ? 1 : -1) * (230 + Math.random() * 100), vy: 70 + Math.random() * 50, life: 0, max: 1.15, glow: 1.6 };
      }
    }
    if (!star) return;
    star.life += dt;
    if (star.life > star.max + star.glow) { star = null; return; }
    const t = Math.min(star.life, star.max);
    const hx = star.x + star.vx * t, hy = star.y + star.vy * t;
    star.hx = hx; star.hy = hy;
    const fade = star.life > star.max ? 1 - (star.life - star.max) / star.glow : 1;
    const len = 0.28;
    const g = ctx.createLinearGradient(hx, hy, hx - star.vx * len, hy - star.vy * len);
    g.addColorStop(0, `rgba(255,250,230,${0.95 * fade})`); g.addColorStop(1, 'rgba(255,250,230,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - star.vx * len, hy - star.vy * len); ctx.stroke();
    const rg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 9);
    rg.addColorStop(0, `rgba(255,248,220,${fade})`); rg.addColorStop(1, 'rgba(255,248,220,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(hx, hy, 9, 0, 7); ctx.fill();
  }
  // a generous hit area along the streak; returns true once per star
  R.starAt = function (sx, sy) {
    if (!star || star.used) return false;
    const t = Math.min(star.life, star.max);
    for (let k = 0; k <= 6; k++) {
      const tt = Math.max(0, t - k * 0.06);
      if (Math.hypot(star.x + star.vx * tt - sx, star.y + star.vy * tt - sy) < 46) { star.used = true; star.glow = Math.min(star.glow, star.life - star.max + 0.4); return true; }
    }
    return false;
  };
  R.forceStar = function () { starTimer = 0; };
  R.starHead = function () { return star && !star.used ? [star.hx, star.hy] : null; };

  R.bubbles = [];
  R.bubbleAt = function (sx, sy) { for (const b of R.bubbles) if (Math.hypot(b.x - sx, b.y - sy) < 22) return b.uid; return null; };
  // screen-space weather
  const flakes = [];
  // Petals, leaves and snow hang in the air over the town: when the camera pans or zooms they
  // move with the map (as anything in the world does) instead of staying glued to the glass and
  // seeming to follow the player. sky() turns the camera change since the last frame into a
  // screen move: p' = a * (p - centre) + centre + d. Off one edge, a flake comes in at the other.
  const skyCam = { x: null, y: 0, z: 1 };
  let SKY = null;
  function sky() {
    SKY = null;
    if (skyCam.x != null && (skyCam.x !== cam.x || skyCam.y !== cam.y || skyCam.z !== cam.z)) {
      const a = cam.z / skyCam.z, dx = (skyCam.x - cam.x) * cam.z, dy = (skyCam.y - cam.y) * cam.z;
      if (Math.abs(dx) < W * 2 && Math.abs(dy) < H * 2 && a > 0.5 && a < 2) SKY = { a, dx, dy }; // a jump across the map: leave them be
    }
    skyCam.x = cam.x; skyCam.y = cam.y; skyCam.z = cam.z;
  }
  function skyMove(f, par) {
    if (!SKY) return;
    const k = par == null ? 1 : par;
    f.x += ((SKY.a - 1) * (f.x - W / 2) + SKY.dx) * k; f.y += ((SKY.a - 1) * (f.y - H / 2) + SKY.dy) * k;
    if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
    if (f.y < -10) f.y += H + 20; else if (f.y > H + 10) f.y -= H + 20;
  }
  // spring petals and autumn leaves drifting across the screen on calm days
  const drift = [];
  function drawDrift(dt, season) {
    const n = 40;
    while (drift.length < n) drift.push({ x: Math.random() * W, y: Math.random() * H, s: 14 + Math.random() * 16, r: 1.6 + Math.random() * 1.6, ph: Math.random() * 6, c: Math.random() });
    const cols = season === 0 ? ['#f6c9d4', '#fbe3e8', '#f2b4c4'] : ['#d98a3a', '#c9662f', '#e0ac4a', '#a65b2e'];
    for (const f of drift) {
      skyMove(f);
      f.y += f.s * dt; f.x += (Math.sin(T * 0.9 + f.ph) * 14 + 8) * dt;
      if (f.y > H + 6 || f.x > W + 6) { f.y = -6; f.x = Math.random() * W - 20; }
      leaf4(f, season, cols[Math.floor(f.c * cols.length)]);
    }
    ctx.globalAlpha = 1;
  }
  function leaf4(f, season, col) {
    const flipX = Math.cos(T * (1.4 + f.c) + f.ph), rot = T * (0.8 + f.c * 0.8) + f.ph, s = f.r * (season === 0 ? 1.8 : 2.4);
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(rot); ctx.scale(Math.max(0.15, Math.abs(flipX)), 1); ctx.globalAlpha = 0.92;
    ctx.fillStyle = flipX > 0 ? col : mixHex(col, '#5a3a20', 0.18);
    if (season === 0) { // petal with a notch at the tip
      ctx.beginPath(); ctx.moveTo(0, s); ctx.bezierCurveTo(-s * 1.1, s * 0.2, -s * 0.8, -s, -s * 0.15, -s * 0.9); ctx.lineTo(0, -s * 0.6); ctx.lineTo(s * 0.15, -s * 0.9); ctx.bezierCurveTo(s * 0.8, -s, s * 1.1, s * 0.2, 0, s); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.2, s * 0.25, s * 0.45, 0.3, 0, 7); ctx.fill();
    } else { // pointed leaf with a stem and a midrib
      ctx.beginPath(); ctx.moveTo(0, -s * 1.3); ctx.quadraticCurveTo(s * 0.95, -s * 0.2, 0, s * 1.0); ctx.quadraticCurveTo(-s * 0.95, -s * 0.2, 0, -s * 1.3); ctx.fill();
      ctx.strokeStyle = 'rgba(90,50,20,0.55)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -s * 1.1); ctx.lineTo(0, s * 1.5); ctx.moveTo(0, -s * 0.2); ctx.lineTo(s * 0.45, -s * 0.6); ctx.moveTo(0, -s * 0.2); ctx.lineTo(-s * 0.45, -s * 0.6); ctx.moveTo(0, s * 0.35); ctx.lineTo(s * 0.4, 0); ctx.moveTo(0, s * 0.35); ctx.lineTo(-s * 0.4, 0); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawSnow(dt, k) {
    snow4(dt, k);
  }
  function snow4(dt, k) {
    const n = Math.round(130 * k), wind = k > 1.5 ? 90 : 0;
    while (flakes.length < n) { const z = Math.random(); flakes.push({ x: Math.random() * W, y: Math.random() * H, z, s: 12 + z * 34, r: 0.6 + z * 2.4, ph: Math.random() * 6 }); }
    if (flakes.length > n) flakes.length = n;
    for (const f of flakes) {
      if (f.z == null) f.z = Math.random();
      skyMove(f, 0.55 + f.z * 0.45); // far flakes move a little less: depth
      f.y += f.s * dt * (wind ? 2 : 1); f.x += (Math.sin(T * (0.6 + f.z) + f.ph) * (6 + f.z * 12) + wind * (0.6 + f.z * 0.6)) * dt;
      if (f.y > H || f.x > W + 6) { f.y = wind ? Math.random() * H : -6; f.x = wind ? -6 : Math.random() * W; }
      const a = 0.45 + f.z * 0.5;
      if (f.z > 0.82) {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.6); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 1.6, 0, 7); ctx.fill();
        if (f.z > 0.93) { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 0.6; ctx.beginPath(); for (let i = 0; i < 3; i++) { const an = i * Math.PI / 3 + T * 0.5 + f.ph; ctx.moveTo(f.x - Math.cos(an) * f.r * 1.5, f.y - Math.sin(an) * f.r * 1.5); ctx.lineTo(f.x + Math.cos(an) * f.r * 1.5, f.y + Math.sin(an) * f.r * 1.5); } ctx.stroke(); }
      } else { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
    }
    if (wind) { ctx.fillStyle = 'rgba(235,242,248,0.16)'; ctx.fillRect(0, 0, W, H); }
  }
  let wasCloud = false, rainbowT = 0;
  R.rainbow = (t) => { rainbowT = t || 22; }; // used by tests and screenshots

  function drawWeather(dt, hour) {
    const calm = !WX || (!WX.snow && !WX.fog && !WX.rain);
    const cloudy = !!(WX && WX.clouds); // a cloudy spell clearing up in daylight brings a rainbow half the time
    if (wasCloud && !cloudy && env.night < 0.4 && calm && Math.random() < 0.5) rainbowT = 26;
    wasCloud = cloudy;
    if (!calm || env.night > 0.4) rainbowT = Math.min(rainbowT, 0);
    R.rbA = 0;
    if (rainbowT > 0) {
      rainbowT -= dt;
      const a = Math.min(1, rainbowT / 6, (26 - rainbowT) / 4);
      R.rbA = a; R.rbAge = 26 - rainbowT; // drawn in the world on the next frame (rainbow.js)
    }
    // morning mist
    if (hour > 5 && hour < 8.6 && !R.menuMode) {
      const m = Math.sin(((hour - 5) / 3.6) * Math.PI) * 0.2;
      const g = ctx.createLinearGradient(0, H * 0.2, 0, H);
      g.addColorStop(0, `rgba(240,244,246,0)`); g.addColorStop(0.6, `rgba(240,244,246,${m})`); g.addColorStop(1, `rgba(240,244,246,${m * 0.6})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (SEAS === 3) { ctx.fillStyle = 'rgba(225,235,245,0.06)'; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- camera & coords ---------------------------------------------------
  let mainCv = null; // the on-screen canvas (snapshots draw into their own for a moment)
  // the screen's pixel density. iOS can report 1 for a moment while the app goes to or comes back from the background
  // (the app switcher resizes the page then): a canvas sized at that moment stayed at 1× and the whole map looked
  // blurred until the menu. A phone's screen never gets coarser, so the finest density seen is kept.
  let dprSeen = 1;
  const wantDpr = () => { dprSeen = Math.max(dprSeen, window.devicePixelRatio || 1); return Math.min(dprSeen, 2.5); };
  R.init = function (canvas) { cv = mainCv = canvas; ctx = cv.getContext('2d', { alpha: false }); R.resize(); };
  R.resize = function () {
    if (cv !== mainCv) return;
    // iOS can report a 0×0 window for a moment (coming back from the background): keep the last good size then
    const iw = window.innerWidth, ih = window.innerHeight;
    if (!(iw > 0 && ih > 0)) return;
    dpr = wantDpr(); R._fresh = false;
    W = iw; H = ih;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  };
  R.refresh = () => { R._fresh = true; }; // a fresh canvas at the start of the next frame (main.js)
  R.size = () => [W, H];
  R.screenToWorld = (sx, sy) => [cam.x + (sx - W / 2) / cam.z, cam.y + (sy - H / 2) / cam.z];
  R.screenToTileF = function (sx, sy) {
    const [wx, wy] = R.screenToWorld(sx, sy);
    return [(wx / HW + wy / HH) / 2, (wy / HH - wx / HW) / 2];
  };
  // raised ground (hills, rock): the finger is on the lifted top of a tile further forward, so the front-most
  // raised tile whose top is under the point wins; otherwise the flat tile
  R.screenToTile = function (sx, sy) {
    const [wx, wy] = R.screenToWorld(sx, sy);
    const fu = (wx / HW + wy / HH) / 2, fv = (wy / HH - wx / HW) / 2, x = Math.floor(fu), y = Math.floor(fv);
    if (LH.state && LH.game) {
      for (let k = 2; k >= 0; k--) for (let dx = 0; dx <= k; dx++) {
        const cx = x + dx, cy = y + k - dx, L = tileH(cx, cy);
        if (!L) continue;
        const u = (wx / HW + (wy + L) / HH) / 2, v = ((wy + L) / HH - wx / HW) / 2;
        if (Math.floor(u) === cx && Math.floor(v) === cy) return [cx, cy];
      }
    }
    return [x, y];
  };
  R.tileToScreen = function (u, v, z) { const [x, y] = P(u, v, z || 0); return [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2]; };
  R.centerOn = function (u, v) { const [x, y] = P(u, v, 0); cam.x = x; cam.y = y; R.clamp(); };
  R.zoomAt = function (f, sx, sy) {
    const before = R.screenToWorld(sx, sy);
    cam.z = Math.max(0.28, Math.min(2.4, cam.z * f));
    const after = R.screenToWorld(sx, sy);
    cam.x += before[0] - after[0]; cam.y += before[1] - after[1];
    R.clamp();
  };
  R.pan = function (dx, dy) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; R.clamp(); };
  R.clamp = function () {
    if (!LH.state || R.menuMode) return;
    const b = LH.world.bounds(), m = 2;
    const x0 = (b.minx - m) * 12, x1 = (b.maxx + 1 + m) * 12, y0 = (b.miny - m) * 12, y1 = (b.maxy + 1 + m) * 12;
    const wxMin = (x0 - y1) * HW, wxMax = (x1 - y0) * HW, wyMin = (x0 + y0) * HH, wyMax = (x1 + y1) * HH;
    cam.x = Math.max(wxMin, Math.min(wxMax, cam.x));
    cam.y = Math.max(wyMin, Math.min(wyMax, cam.y));
  };

  // ---------- postcard for the home-screen widgets ------------------------------------
  // Renders the built-up part of the city into an offscreen canvas, framed to fit w×h,
  // without selection, overlays, bubbles or tags. Returns a JPEG data URL (or null).
  R.snapshot = function (w, h, scale) {
    const st = LH.state;
    if (!st || !ctx || !st.blist.length) return null;
    scale = scale || 2;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const b of st.blist) {
      const s = LH.DEFS[b.id].size;
      for (const [u, v] of [[b.x, b.y], [b.x + s, b.y], [b.x, b.y + s], [b.x + s, b.y + s]]) {
        const [px, py] = P(u, v, 0);
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      }
    }
    y0 -= 46; // room for roofs and towers
    const bw = Math.max(200, x1 - x0) * 1.1, bh = Math.max(120, y1 - y0) * 1.12;
    const z = Math.max(0.4, Math.min(1.5, Math.min(w / bw, h / bh)));
    const keep = { cv, ctx, W, H, dpr, x: cam.x, y: cam.y, z: cam.z, menu: R.menuMode, sel: R.selected, ghost: R.ghost, hl: R.highlight,
      view: R.view, grid: R.gridOn, land: R.landMode, lines: R.showLines, draft: R.lineDraft };
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    try {
      cv = c; ctx = c.getContext('2d', { alpha: false }); W = w; H = h; dpr = scale;
      cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2 + 6; cam.z = z;
      R.menuMode = true; R.selected = null; R.ghost = null; R.highlight = null; R.view = 'none';
      R.gridOn = false; R.landMode = false; R.showLines = false; R.lineDraft = null;
      R.frame(lastT);
      return c.toDataURL('image/jpeg', 0.86);
    } catch (e) {
      return null;
    } finally {
      cv = keep.cv; ctx = keep.ctx; W = keep.W; H = keep.H; dpr = keep.dpr;
      cam.x = keep.x; cam.y = keep.y; cam.z = keep.z;
      R.menuMode = keep.menu; R.selected = keep.sel; R.ghost = keep.ghost; R.highlight = keep.hl; R.view = keep.view;
      R.gridOn = keep.grid; R.landMode = keep.land; R.showLines = keep.lines; R.lineDraft = keep.draft;
    }
  };

  // ---------- thumbnails ----------------------------------------------------------
  const thumbCache = new Map();
  R.thumb = function (id, lv, k, paint) {
    k = k || 1;
    // painted buildings (city2.js) get their own picture in the info panel
    if (paint && !paint.w && !paint.r) paint = null;
    const key = id + ':' + (lv || 0) + ':' + k + (paint ? ':' + (paint.w || '') + ':' + (paint.r || '') : '');
    if (thumbCache.has(key)) return thumbCache.get(key);
    const def = LH.DEFS[id];
    const c = document.createElement('canvas');
    const TWp = 300, THp = 200;
    c.width = TWp * k; c.height = THp * k;
    const saveCtx = ctx, saveEnv = Object.assign({}, env), saveT = T;
    ctx = c.getContext('2d', { willReadFrequently: true }); // read back once to check the art fits
    env.night = 0; env.dusk = 0; env.rain = 0; env.grey = 0; env.key = 'thumb';
    const saveSeas = SEAS, saveSnow = SNOW, saveFar = FAR; SEAS = 0; SNOW = 0; FAR = false;
    T = 1.3;
    const s = def.size;
    const parts = artOf(id, lv || 0);
    let maxZ = 14;
    parts.forEach((p) => { const z = (p.z || 0) + (p.h || 0) + ((p.roof && p.roof.h) || 0) + (p.k === 'tree' ? 26 : 0) + (p.k === 'blades' ? 30 : 0) + (p.k === 'wheel' ? p.r : 0) + (p.k === 'spire' ? p.h : 0) + (p.k === 'boat' ? 30 : 0) + (p.k === 'tube' ? p.h : 0); maxZ = Math.max(maxZ, z); });
    const small = s === 1 && maxZ < 40 && (def.cat === 'nature' || def.cat === 'decor' || def.cat === 'roads');
    // tall art can poke out of the top: if the top rows got paint, shrink and draw again
    for (let tries = 0; tries < 7; tries++) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); T = 1.3;
      const e = small ? 0.12 : 0.3;
      const top = 16 * s - maxZ - 4, bottom = 32 * s + 2 * e * 16 + 7;
      const sc = Math.min((TWp * 0.86) / (64 * s + 2 * e * 64), (THp * 0.9) / (bottom - top), small ? 3.4 : 2.4);
      const ox = TWp / 2, oy = THp / 2 + 4 - ((top + bottom) / 2) * sc;
      ctx.setTransform(sc * k, 0, 0, sc * k, ox * k, oy * k);
      // base plate
      const water = def.onWater;
      const base = new Path2D();
      addQuad(base, [[-e, -e], [s + e, -e], [s + e, s + e], [-e, s + e]]);
      const sandy = def.onSand;
      ctx.fillStyle = water ? '#a6cfd6' : sandy ? '#eadcb6' : '#bfd497'; ctx.fill(base);
      const side = new Path2D();
      const a = P(s + e, -e), b = P(s + e, s + e), d = P(-e, s + e);
      side.moveTo(a[0], a[1]); side.lineTo(b[0], b[1]); side.lineTo(d[0], d[1]); side.lineTo(d[0], d[1] + 6); side.lineTo(b[0], b[1] + 6); side.lineTo(a[0], a[1] + 6); side.closePath();
      ctx.fillStyle = water ? '#8ab8c8' : sandy ? '#d5c49a' : '#a5b97d'; ctx.fill(side);
      lights.length = 0;
      if (def.cat === 'roads') {
        const paths = newRoadPaths();
        const zsave = cam.z; cam.z = 1;
        if (id === 'bridge') drawBridge({ x: 0, y: 0 }, 'base', { axis: 0, e0: 13, e1: 13, c: 13 });
        else drawRoadTile(id, 0, 0, id === 'signal' || id === 'roundabout' ? [1, 1, 1, 1] : [1, 0, 1, 0], paths, [0, 1, 0, 1]);
        cam.z = zsave;
        fillRoadPaths(paths, true);
        if (id === 'bridge') { drawBridge({ x: 0, y: 0 }, 'front', { axis: 0, e0: 13, e1: 13, c: 13 }); OX = 0; OY = 0; }
        if (id === 'road') { OX = 0; OY = 0; ZS = 1; drawCar(0.5, 0.66, 0, '#e58f7a', true); }
        if (id === 'highway') { OX = 0; OY = 0; ZS = 1; drawCar(0.5, 0.9, 0, '#7ea6c9', true); }
        if (id === 'tunnel') { OX = 0; OY = 0; drawTunnel({ x: 0, y: 0 }, true); }
        if (id === 'signal') { OX = 0; OY = 0; T = 2; drawSignal({ x: 0, y: 0 }); }
        if (id === 'avenue') { OX = 0; OY = 0; for (const [u, v] of [[0.5, 0.07], [0.5, 0.93]]) drawAvenueTree({ u, v, kind: 'oak' }); }
      } else {
        drawBuilding(paint ? { id, x: 0, y: 0, lv: lv || 0, uid: 3, paint } : { id, x: 0, y: 0, lv: lv || 0, uid: 3 });
      }
      lights.length = 0;
      const row = ctx.getImageData(0, 0, c.width, Math.max(2, Math.round(3 * k))).data;
      let hit = false;
      for (let i = 3; i < row.length; i += 4) if (row[i] > 40) { hit = true; break; }
      if (!hit) break;
      maxZ = maxZ * 1.35 + 14;
    }
    lights.length = 0;
    const url = c.toDataURL('image/png');
    ctx = saveCtx; Object.assign(env, saveEnv); T = saveT; SEAS = saveSeas; SNOW = saveSnow; FAR = saveFar;
    colCache.clear();
    thumbCache.set(key, url);
    return url;
  };
  R.clearCaches = function () { artCache.clear(); };
})();
