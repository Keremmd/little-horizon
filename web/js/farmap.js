/* The far map. Below ~50% zoom the tile ground gives way to a painted map, like an old atlas:
 *   - round coasts with foam and shallows, water that deepens away from the shore, forests as clumps of canopy,
 *     shaded hills and rock (painted once per 12x12 plot into a small bitmap and cached)
 *   - region names, a dashed edge and a price tag on every plot you can buy, the town's name on a ribbon, a compass
 *   - a light cover of cloud far from your land: your plots, the ones for sale and one ring beyond stay clear, the next
 *     ring gets a thin veil, further out a few soft puffs. Names under the clouds stay hidden; price tags sit on top.
 * Hooks used in render.js: R.farAlpha, R.farPaint, R.farTop, R.farNoClouds. */
(function () {
  const LH = window.LH, R = LH.render, Wo = LH.world, TT = Wo.T, tr = () => LH.lang === 'tr';
  const HW = 32, HH = 16, PS = 12, PPT = 8, N = PS * PPT;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (x, y, s) => Wo.hash(x, y, s);
  function vn(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const K = {
    deep: hex('#5d97b2'), shallow: hex('#9fd2d9'), lakeD: hex('#78afc4'), lakeS: hex('#a8d6de'), rim: hex('#c9ece8'), foam: hex('#f4fbf8'),
    grassA: hex('#bcd291'), grassB: hex('#a7c282'), sand: hex('#ecdfb9'), beach: hex('#f1e5c2'), hill: hex('#c6c48f'), rock: hex('#b6b2a5'), snowcap: hex('#eef0ef'),
    forA: hex('#6f9a5c'), forB: hex('#55804a'), forHi: hex('#93b878'), autumn: hex('#d99a4e'), shadow: hex('#87a46b'),
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  R.farAlpha = (z) => (z >= 0.52 ? 0 : z <= 0.42 ? 1 : (0.52 - z) / 0.1);

  // ---- one plot painted into a small bitmap (8 px per tile), cached ----------------------------------------
  const cache = new Map();
  let ver = '';
  function version() { const st = LH.state; return st ? `${st.blist.length}|${st.cleared.size}|${st.plots.size}|${R.season ? R.season() : 0}|${R.snow ? R.snow() : 0}` : ''; }
  function paintPlot(px, py) {
    const st = LH.state, X0 = px * PS, Y0 = py * PS, M = PS + 4; // tile fields with a 2-tile margin
    const f = { w: new Float32Array(M * M), lake: new Float32Array(M * M), d: new Float32Array(M * M), fo: new Float32Array(M * M), sa: new Float32Array(M * M), hi: new Float32Array(M * M), ro: new Float32Array(M * M) };
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const x = X0 + i - 2, y = Y0 + j - 2, t = Wo.typeAt(x, y), k = j * M + i;
      const water = Wo.isWater(t);
      f.w[k] = water ? 1 : 0; f.lake[k] = t === TT.LAKE ? 1 : 0;
      if (water) { let dm = 5; for (let r = 1; r <= 4 && dm === 5; r++) for (let q = -r; q <= r && dm === 5; q++) for (const [a, b] of [[x + q, y - r], [x + q, y + r], [x - r, y + q], [x + r, y + q]]) if (!Wo.isWater(Wo.typeAt(a, b))) { dm = r; break; } f.d[k] = Math.min(1, (dm - 1) / 3.5); }
      const built = st && (st.cleared.has(x + ',' + y) || LH.game.at(x, y));
      f.fo[k] = t === TT.FOREST && !built ? 1 : 0;
      f.sa[k] = t === TT.SAND ? 1 : 0; f.hi[k] = t === TT.HILL ? 1 : 0; f.ro[k] = t === TT.ROCK ? 1 : 0;
    }
    const bil = (a, u, v) => { // u, v in tiles from the plot corner; samples at tile centres
      const su = u - 0.5 + 2, sv = v - 0.5 + 2, i = Math.floor(su), j = Math.floor(sv), fx = su - i, fy = sv - j, k = j * M + i;
      return a[k] * (1 - fx) * (1 - fy) + a[k + 1] * fx * (1 - fy) + a[k + M] * (1 - fx) * fy + a[k + M + 1] * fx * fy;
    };
    const S = N + 2, E = new Float32Array(S * S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = (i - 1 + 0.5) / PPT, v = (j - 1 + 0.5) / PPT; E[j * S + i] = bil(f.hi, u, v) + 2 * bil(f.ro, u, v); }
    const cv = document.createElement('canvas'); cv.width = N + 2; cv.height = N + 2;
    const g = cv.getContext('2d'), img = g.createImageData(N + 2, N + 2), out = img.data;
    const seas = R.season ? R.season() : 0, snow = R.snow ? R.snow() : 0;
    for (let j = 0; j <= N + 1; j++) for (let i = 0; i <= N + 1; i++) {
      const u = (i - 1 + 0.5) / PPT, v = (j - 1 + 0.5) / PPT, gx = X0 + u, gy = Y0 + v;
      const n1 = vn(gx * 0.9, gy * 0.9, 501), n2 = vn(gx / 6, gy / 6, 502), sp = hash(Math.floor(gx * 8), Math.floor(gy * 8), 503);
      const wv = bil(f.w, u, v) + (n1 - 0.5) * 0.32;
      let c;
      if (wv > 0.5) {
        const lk = bil(f.lake, u, v) > 0.5, D = bil(f.d, u, v), e = wv - 0.5;
        c = lk ? mix(K.lakeS, K.lakeD, D) : mix(K.shallow, K.deep, sm(0, 1, D));
        c = mix(c, K.rim, (1 - sm(0.02, 0.16, e)) * 0.6);
        if (e < 0.035) c = mix(c, K.foam, 0.8);
        // open water: a slow mottle and the odd bright ripple
        c = c.map((x) => x * (0.97 + n2 * 0.06));
      } else {
        const e = 0.5 - wv;
        c = mix(K.grassA, K.grassB, sm(0.3, 0.7, n2));
        c = mix(c, K.sand, sm(0.35, 0.65, bil(f.sa, u, v) + (n1 - 0.5) * 0.3));
        const hi = bil(f.hi, u, v), ro = bil(f.ro, u, v);
        c = mix(c, K.hill, sm(0.2, 0.6, hi)); c = mix(c, K.rock, sm(0.25, 0.6, ro));
        if (ro > 0.8) c = mix(c, K.snowcap, sm(0.8, 1, ro) * 0.5);
        if (e < 0.11) c = mix(c, K.beach, (1 - sm(0.06, 0.11, e)) * 0.85);
        // hill shading, light from the top of the screen
        const kk = Math.min(S - 2, Math.max(1, j)) * S + Math.min(S - 2, Math.max(1, i)), sh = (E[kk - S - 1] - E[kk + S + 1]) * 9;
        c = c.map((x) => x * (1 + Math.max(-0.22, Math.min(0.22, sh))));
        if (seas === 2) c = mix(c, hex('#d8bb7c'), 0.3); else if (seas === 1) c = mix(c, hex('#cdd08a'), 0.15);
        if (snow > 0) c = mix(c, hex('#f1f4f5'), 0.85 * snow);
        // forest canopy: blobs of trees, lit from the top-left, a soft shadow at the edge
        const F = bil(f.fo, u, v);
        if (F > 0.05) {
          const cn = vn(gx * 2.3, gy * 2.3, 504), c2 = vn(gx * 2.3 - 0.18, gy * 2.3 - 0.18, 504);
          const fv = F * 0.95 + (cn - 0.5) * 0.6;
          if (fv > 0.5) {
            let fc = mix(K.forA, K.forB, sm(0.3, 0.8, vn(gx * 0.7, gy * 0.7, 505)));
            fc = mix(fc, K.forHi, Math.max(0, (c2 - cn) * 3.2));
            fc = fc.map((x) => x * (0.86 + cn * 0.22));
            if (sp < 0.035 && seas !== 3) fc = mix(fc, K.autumn, 0.85);
            if (seas === 2) fc = mix(fc, K.autumn, 0.35 + 0.3 * vn(gx, gy, 506));
            if (snow > 0) fc = mix(fc, hex('#e4ebe6'), 0.55 * snow);
            c = fc;
          } else if (fv > 0.42) c = mix(c, K.shadow, 0.5);
        }
      }
      // a touch of paper grain
      const gr = (sp - 0.5) * 6;
      const o = (j * (N + 2) + i) * 4; out[o] = c[0] + gr; out[o + 1] = c[1] + gr; out[o + 2] = c[2] + gr; out[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  }

  R.farPaint = function (ctx, VR, FA, env) {
    const v = version(); if (v !== ver) { ver = v; for (const [k, c] of cache) if (c.own) cache.delete(k); }
    const x0 = Math.floor((VR.rmin + VR.cmin) / 2) - 2, x1 = Math.ceil((VR.rmax + VR.cmax) / 2) + 2, y0 = Math.floor((VR.rmin - VR.cmax) / 2) - 2, y1 = Math.ceil((VR.rmax - VR.cmin) / 2) + 2;
    const p0 = Math.floor(x0 / PS), p1 = Math.floor(x1 / PS), q0 = Math.floor(y0 / PS), q1 = Math.floor(y1 / PS);
    let budget = 10;
    ctx.save(); ctx.globalAlpha = FA; ctx.imageSmoothingEnabled = true;
    const base = ctx.getTransform();
    for (let py = q0; py <= q1; py++) for (let px = p0; px <= p1; px++) {
      // skip plots wholly outside the screen
      const cxs = ((px - py) * PS) * HW, cys = ((px + py) * PS + PS) * HH;
      if (cxs < VR.wl - PS * HW * 1.1 || cxs > VR.wr + PS * HW * 1.1 || cys < VR.wt - PS * HH * 1.5 || cys > VR.wb + PS * HH * 1.5) continue;
      const key = px + ',' + py;
      let c = cache.get(key);
      if (!c) { if (budget-- <= 0) continue; c = { cv: paintPlot(px, py), own: Wo.plotUnlocked(px, py) || Wo.plotBuyable(px, py) }; cache.set(key, c); if (cache.size > 500) cache.delete(cache.keys().next().value); }
      const X0 = px * PS, Y0 = py * PS;
      ctx.setTransform(base);
      ctx.transform(HW / PPT, HH / PPT, -HW / PPT, HH / PPT, (X0 - Y0) * HW, (X0 + Y0) * HH);
      ctx.drawImage(c.cv, -1, -1);
    }
    ctx.restore();
    if (env && env.night > 0.05) { ctx.save(); ctx.globalAlpha = FA; ctx.fillStyle = `rgba(22,32,66,${(env.night * 0.5).toFixed(3)})`; ctx.fillRect(VR.wl, VR.wt, VR.wr - VR.wl, VR.wb - VR.wt); ctx.restore(); }
  };

  // ---- atlas — region names, land for sale, the town's name, a compass -----------------------------------
  const NAMES = {
    forest: [['Kara Orman', 'Blackwood'], ['Çam Ormanı', 'Pine Forest'], ['Sisli Koru', 'Misty Grove'], ['Yaşlı Meşeler', 'The Old Oaks'], ['Baykuş Ormanı', 'Owl Wood']],
    lake: [['Ayna Göl', 'Mirror Lake'], ['Nilüfer Gölü', 'Lily Lake'], ['Kuğulu Göl', 'Swan Lake'], ['Sazlık', 'The Reeds'], ['Mavi Göl', 'Blue Lake']],
    hills: [['Rüzgârlı Tepeler', 'Windy Hills'], ['Kartal Sırtı', 'Eagle Ridge'], ['Taşlı Yamaç', 'Stony Slope'], ['Kayalık Tepe', 'Rock Hill']],
    ocean: [['Açık Deniz', 'Open Sea'], ['Gümüş Deniz', 'Silver Sea'], ['Fırtına Denizi', 'Stormy Sea']],
    coast: [['Altın Kumsal', 'Golden Sands'], ['Martı Koyu', 'Gull Bay'], ['İnci Sahili', 'Pearl Coast'], ['Fener Burnu', 'Lighthouse Point']],
    meadow: [['Çiçekli Ova', 'Flower Plain'], ['Yeşil Vadi', 'Green Valley'], ['Rüzgâr Ovası', 'Windy Plain']],
  };
  const STYLE = { forest: ['#3f6236', 'caps'], lake: ['#3f7792', 'italic'], ocean: ['#3d7190', 'italic'], coast: ['#8a6a3c', 'italic'], hills: ['#6e6040', 'caps'], meadow: ['#5b6e3e', 'caps'] };
  function regions(VR) {
    const x0 = Math.floor((VR.rmin + VR.cmin) / 2), x1 = Math.ceil((VR.rmax + VR.cmax) / 2), y0 = Math.floor((VR.rmin - VR.cmax) / 2), y1 = Math.ceil((VR.rmax - VR.cmin) / 2);
    const p0 = Math.floor(x0 / PS) - 2, p1 = Math.floor(x1 / PS) + 2, q0 = Math.floor(y0 / PS) - 2, q1 = Math.floor(y1 / PS) + 2;
    const seen = new Set(), out = [];
    for (let py = q0; py <= q1; py++) for (let px = p0; px <= p1; px++) {
      const k0 = px + ',' + py; if (seen.has(k0)) continue;
      const b = Wo.getPlot(px, py).biome; const comp = [[px, py]]; seen.add(k0);
      for (let i = 0; i < comp.length; i++) { const [a, c] = comp[i]; for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const na = a + da, nc = c + dc, kk = na + ',' + nc; if (na < p0 || na > p1 || nc < q0 || nc > q1 || seen.has(kk)) continue; if (Wo.getPlot(na, nc).biome !== b) continue; seen.add(kk); comp.push([na, nc]); } }
      const need = b === 'meadow' ? 4 : b === 'lake' ? 1 : 2;
      if (comp.length < need) continue;
      let sx = 0, sy = 0, mk = 1e9; for (const [a, c] of comp) { sx += a; sy += c; mk = Math.min(mk, a * 997 + c); }
      const list = NAMES[b] || NAMES.meadow, nm = list[Math.floor(hash(mk, 7, 811) * list.length)];
      out.push({ b, x: (sx / comp.length + 0.5) * PS, y: (sy / comp.length + 0.5) * PS, n: comp.length, name: tr() ? nm[0] : nm[1] });
    }
    return out;
  }
  let regCache = null, regKey = '';
  function label(ctx, x, y, text, col, style, size, a) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = style === 'italic' ? `italic 600 ${size}px Fraunces, Georgia, serif` : `700 ${size * 0.78}px Inter, system-ui, sans-serif`;
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = style === 'caps' ? `${(size * 0.18).toFixed(1)}px` : '0px';
    const t = style === 'caps' ? text.toLocaleUpperCase(tr() ? 'tr' : 'en') : text;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(250,246,236,0.85)'; ctx.lineWidth = size * 0.28; ctx.strokeText(t, x, y);
    ctx.fillStyle = col; ctx.fillText(t, x, y);
    ctx.restore();
  }
  function atlas(ctx, VR, FA) {
    const st = LH.state, z = R.cam.z, dpr = ctx.canvas.width / innerWidth;
    const key = `${Math.round(VR.wl / 300)},${Math.round(VR.wt / 300)},${LH.lang}`;
    if (key !== regKey) { regKey = key; regCache = regions(VR); }
    const own = (px, py) => Wo.plotUnlocked(px, py);
    // land for sale: dashed edge and a price tag
    const x0 = Math.floor((VR.rmin + VR.cmin) / 2), x1 = Math.ceil((VR.rmax + VR.cmax) / 2), y0 = Math.floor((VR.rmin - VR.cmax) / 2), y1 = Math.ceil((VR.rmax - VR.cmin) / 2);
    // tags stay inside the free part of the screen: under the HUD, above the bottom bar (near tags take over below FA 0.5)
    const hud = document.getElementById('row2'), T0 = (hud ? hud.getBoundingClientRect().bottom : 120) + 90, B0 = innerHeight - 250, rim = [], tagsOn = FA >= 0.5;
    for (let py = Math.floor(y0 / PS) - 1; py <= Math.floor(y1 / PS) + 1; py++) for (let px = Math.floor(x0 / PS) - 1; px <= Math.floor(x1 / PS) + 1; px++) {
      if (!Wo.plotBuyable(px, py)) continue;
      let [cx, cy] = R.P((px + 0.5) * PS, (py + 0.5) * PS, 0);
      const price = Wo.plotCost(px, py), b = Wo.getPlot(px, py).biome, bn = LH.BIOMES[b] ? LH.L(LH.BIOMES[b].name) : b;
      ctx.save(); ctx.globalAlpha = FA;
      ctx.setLineDash([10 / z, 8 / z]); ctx.lineWidth = 2.2 / z; ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b2]) => R.P((px + a) * PS, (py + b2) * PS, 0)); ctx.moveTo(c[0][0], c[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(c[i][0], c[i][1]); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      // the tag (constant size on screen)
      const s = 1 / z, w = 96 * s, h = 40 * s;
      if (!tagsOn) { ctx.restore(); continue; }
      { // a tag half off the screen slides fully in; land past the edge becomes a small price pill on the rim, its arrow pointing at the land
        const m = ctx.getTransform(), d = ctx.canvas.width / innerWidth, sx = (m.a * cx + m.c * cy + m.e) / d, sy = (m.b * cx + m.d * cy + m.f) / d, Wd = innerWidth;
        const toW = (X, Y) => { const iv = m.inverse(); return [iv.a * X * d + iv.c * Y * d + iv.e, iv.b * X * d + iv.d * Y * d + iv.f]; };
        if (sx > -10 && sx < Wd + 10 && sy > T0 - 30 && sy < B0 + 30) {
          const qx = Math.max(56, Math.min(Wd - 56, sx)), qy = Math.max(T0, Math.min(B0, sy)); [cx, cy] = toW(qx, qy);
        } else {
          const qx = Math.max(52, Math.min(Wd - 52, sx)), qy = Math.max(T0, Math.min(B0, sy));
          if (rim.some(([a, b2]) => Math.abs(a - qx) < 80 && Math.abs(b2 - qy) < 40)) { ctx.restore(); continue; }
          rim.push([qx, qy]);
          const an = Math.atan2(sy - qy, sx - qx), [wx, wy] = toW(qx, qy), pw = 64 * s, ph = 26 * s;
          ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.shadowColor = 'rgba(40,50,40,0.22)'; ctx.shadowBlur = 8 * s; ctx.shadowOffsetY = 2 * s;
          ctx.beginPath(); ctx.roundRect(wx - pw / 2, wy - ph / 2, pw, ph, 13 * s); ctx.fill(); ctx.shadowColor = 'transparent';
          ctx.fillStyle = '#e2b340'; ctx.beginPath(); ctx.arc(wx - pw / 2 + 12 * s, wy, 5 * s, 0, 7); ctx.fill();
          ctx.fillStyle = '#2f3a2c'; ctx.font = `800 ${11.5 * s}px Inter, system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(LH.short ? LH.short(price) : String(price), wx - pw / 2 + 21 * s, wy + 0.5 * s);
          const rr = Math.abs(Math.cos(an)) * pw / 2 + Math.abs(Math.sin(an)) * ph / 2;
          ctx.translate(wx, wy); ctx.rotate(an); ctx.fillStyle = '#4a6f53'; ctx.beginPath(); ctx.moveTo(rr + 9 * s, 0); ctx.lineTo(rr + 1 * s, -6 * s); ctx.lineTo(rr + 1 * s, 6 * s); ctx.closePath(); ctx.fill();
          ctx.restore(); continue;
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.shadowColor = 'rgba(40,50,40,0.25)'; ctx.shadowBlur = 10 * s; ctx.shadowOffsetY = 3 * s;
      ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 12 * s); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#e2b340'; ctx.beginPath(); ctx.arc(cx - w / 2 + 16 * s, cy - 5 * s, 6 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#2f3a2c'; ctx.font = `800 ${13 * s}px Inter, system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(LH.short ? LH.short(price) : String(price), cx - w / 2 + 27 * s, cy - 5 * s);
      ctx.fillStyle = '#6b7365'; ctx.font = `600 ${10 * s}px Inter, system-ui, sans-serif`; ctx.fillText(bn, cx - w / 2 + 11 * s, cy + 10 * s);
      ctx.restore();
    }
    // region names (constant size on screen, never over your own land)
    for (const r of regCache || []) {
      const [cx, cy] = R.P(r.x, r.y, 0);
      if (own(Math.floor(r.x / PS), Math.floor(r.y / PS))) continue;
      if (fog(Math.floor(r.x / PS), Math.floor(r.y / PS)) >= 1) continue;
      const [col, style] = STYLE[r.b] || STYLE.meadow;
      label(ctx, cx, cy, r.name, col, style, (r.b === 'ocean' ? 22 : 17) / z, FA * 0.92);
    }
    // the town's name on a ribbon over the middle of your land
    const bnd = Wo.bounds ? Wo.bounds() : null;
    if (bnd) {
      const [cx, cy] = R.P(((bnd.minx + bnd.maxx + 1) / 2) * PS, ((bnd.miny + bnd.maxy + 1) / 2) * PS, 0), s = 1 / z;
      const name = (LH.game.slotName && LH.game.slotName(LH.game.meta().last || 'main')) || (tr() ? 'Şehrin' : 'Your town');
      ctx.save(); ctx.globalAlpha = FA; ctx.font = `italic 700 ${20 * s}px Fraunces, Georgia, serif`;
      const w = ctx.measureText(name).width + 40 * s, y = cy - 120 * s;
      ctx.fillStyle = '#4a6f53'; ctx.beginPath(); ctx.moveTo(cx - w / 2 - 14 * s, y - 2 * s); ctx.lineTo(cx - w / 2, y - 17 * s); ctx.lineTo(cx + w / 2, y - 17 * s); ctx.lineTo(cx + w / 2 + 14 * s, y - 2 * s); ctx.lineTo(cx + w / 2, y + 13 * s); ctx.lineTo(cx - w / 2, y + 13 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fffaf0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, cx, y - 2 * s);
      ctx.strokeStyle = 'rgba(74,111,83,0.7)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(cx, y + 13 * s); ctx.lineTo(cx, cy - 30 * s); ctx.stroke();
      ctx.restore();
    }
    // screen space: a warm paper edge and a compass
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = FA;
    const W = innerWidth, H = innerHeight, gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.75);
    gr.addColorStop(0, 'rgba(236,224,196,0)'); gr.addColorStop(1, 'rgba(226,210,174,0.55)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const cx = 40, cy = (hud ? hud.getBoundingClientRect().bottom : 120) + 40, r = 22; // top left, just under the HUD
    ctx.fillStyle = 'rgba(255,252,244,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,80,60,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, 7); ctx.stroke();
    // north is up-left on this map (the world's -x, -y corner)
    ctx.translate(cx, cy);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i === 0 ? '#c0573f' : '#6b6450'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.rotate(Math.PI / 2); }
    ctx.restore();
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = FA; ctx.fillStyle = '#c0573f'; ctx.font = '800 11px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(tr() ? 'K' : 'N', cx, cy - r - 12); ctx.restore();
  }

  // ---- clouds over the land you have not reached ---------------------------------------------------
  let puff = null;
  function puffSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
    const gr = g.createRadialGradient(80, 70, 10, 80, 80, 78); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(250,252,255,0.96)'); gr.addColorStop(0.8, 'rgba(236,242,248,0.6)'); gr.addColorStop(1, 'rgba(230,238,246,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(80, 80, 80, 0, 7); g.fill();
    return c;
  }
  let shade = null;
  function shadeSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
    const gr = g.createRadialGradient(80, 80, 10, 80, 80, 80); gr.addColorStop(0, 'rgba(60,80,110,0.28)'); gr.addColorStop(1, 'rgba(60,80,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 160, 160); return c;
  }
  // how far a plot is from your land, in plots beyond the first ring of neighbours (0 = clear)
  let fogB = null, fogT = 0;
  function fog(px, py) {
    const now = performance.now(); if (!fogB || now - fogT > 1000) { fogB = Wo.bounds(); fogT = now; }
    if (Wo.plotUnlocked(px, py) || Wo.plotBuyable(px, py)) return 0;
    const d = Math.max(fogB.minx - px, px - fogB.maxx, fogB.miny - py, py - fogB.maxy, 0);
    return Math.max(0, d - 2);
  }
  // the cloud cover: a thin veil on the first fogged ring, a few soft puffs further out
  function cloudLight(ctx, VR, FA) {
    if (!puff) { puff = puffSprite(); shade = shadeSprite(); }
    const T = performance.now() / 1000;
    const x0 = Math.floor((VR.rmin + VR.cmin) / 2), x1 = Math.ceil((VR.rmax + VR.cmax) / 2), y0 = Math.floor((VR.rmin - VR.cmax) / 2), y1 = Math.ceil((VR.rmax - VR.cmin) / 2);
    const list = [];
    for (let py = Math.floor(y0 / PS) - 1; py <= Math.floor(y1 / PS) + 1; py++) for (let px = Math.floor(x0 / PS) - 1; px <= Math.floor(x1 / PS) + 1; px++) {
      const f = fog(px, py); if (!f) continue;
      const n = f === 1 ? 2 : 4, a = f === 1 ? 0.5 : 0.78;
      for (let i = 0; i < n; i++) {
        const u = (px + 0.12 + hash(px * 31 + i, py, 901) * 0.76) * PS, v = (py + 0.12 + hash(px, py * 17 + i, 902) * 0.76) * PS;
        const r = (0.36 + hash(px + i, py - i, 903) * 0.2) * PS * HW * (f === 1 ? 1.0 : 1.2);
        list.push([u, v, r, a]);
      }
    }
    list.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    ctx.save();
    for (const [u, v, r, a] of list) { const [x, y] = R.P(u, v, 0); const dx = Math.sin(T * 0.07 + u * 0.3) * 10; ctx.globalAlpha = FA * a * 0.7; ctx.drawImage(shade, x - r * 1.1 + dx + 30, y - r * 0.55 + 40, r * 2.2, r * 1.1); }
    for (const [u, v, r, a] of list) { const [x, y] = R.P(u, v, 0); const dx = Math.sin(T * 0.07 + u * 0.3) * 10, dy = Math.cos(T * 0.05 + v * 0.2) * 4; ctx.globalAlpha = FA * a; ctx.drawImage(puff, x - r + dx, y - r * 0.62 + dy - 24, r * 2, r * 1.24); }
    ctx.restore();
  }

  R.farNoClouds = true; // the bird's-eye clouds sat right over the town
  R.farTop = function (ctx, VR, FA, dt) {
    cloudLight(ctx, VR, FA);
    atlas(ctx, VR, FA);
  };
})();
