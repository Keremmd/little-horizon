/* Little Horizon — endless procedural terrain, biomes and territory plots */
(function () {
  const LH = (window.LH = window.LH || {});
  const P = 12; // plot size in tiles
  const T = { GRASS: 0, FOREST: 1, SAND: 2, SHALLOW: 3, SEA: 4, HILL: 5, ROCK: 6, LAKE: 7 };
  // natural objects: 0 none, 1 oak, 2 pine, 3 bush, 4 rock, 5 flowers, 6 oak cluster, 7 palm, 8 reeds
  const cache = new Map();
  let seed = 1337;
  let mode = 'normal'; // normal | island | forest | dry | fjord | archi | oasis (scenario worlds)
  let rivers = false; // winding rivers (cities started from v7 on; older saves keep their map)

  function h2(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vn(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s, o) {
    let f = 0, amp = 0.5, fr = 1, n = 0;
    for (let i = 0; i < o; i++) { f += amp * vn(x * fr, y * fr, s + i * 17); n += amp; amp *= 0.5; fr *= 2; }
    return f / n;
  }
  function sstep(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function genTile(x, y) {
    let e = fbm(x / 46, y / 46, seed, 4);
    let m = fbm(x / 26 + 50, y / 26 - 30, seed + 101, 3);
    let l = fbm(x / 12 - 20, y / 12 + 40, seed + 202, 3);
    // Directional character so every way you expand feels different:
    e -= Math.max(0, x - 22) * 0.0048; // the sea lies east
    e += Math.max(0, -x - 10) * 0.0036; // hills rise to the west
    m += Math.max(0, -y - 8) * 0.0065; // forests to the north
    l += Math.max(0, y - 18) * 0.0042; // lake district to the south
    const d = Math.hypot(x - 6, y - 6);
    if (mode === 'island') {
      // one round island around the start, a scatter of islets, sea everywhere else
      e = 0.6 - sstep(4, 14, d) * 0.34 + (e - 0.5) * 0.22;
      const isl = vn(x / 7, y / 7, seed + 55);
      if (isl > 0.78 && d > 16) e += (isl - 0.78) * 2.6;
      l = 0.4;
    } else if (mode === 'forest') {
      m += 0.22;
    } else if (mode === 'dry') {
      l -= 0.3; e += 0.06; m -= 0.08;
    } else if (mode === 'fjord') {
      // steep snowy ridges cut by long, narrow sea arms; pine forests on the slopes
      e += 0.07 + Math.max(0, d - 10) * 0.004;
      const arm = Math.abs(vn(x / 8 + 3, y / 22 - 5, seed + 77) - 0.5);
      if (d > 9 && arm < 0.07) e -= (0.07 - arm) * 6;
      m += 0.12; l -= 0.2;
    } else if (mode === 'archi') {
      // a home island and dozens of others across shallow straits
      const isl = fbm(x / 9 + 11, y / 9 - 7, seed + 91, 3);
      e = Math.max(0.62 - sstep(4.5, 8.5, d) * 0.34, 0.02 + isl * 0.7) + (e - 0.5) * 0.08;
      l = 0.4; m -= 0.06;
    } else if (mode === 'oasis') {
      // sand sea; a palm-ringed pool next to the starting hamlet, rare rocky outcrops
      const dl = Math.hypot(x - 12.5, y - 12.5);
      l = dl < 2.3 ? 0.7 : 0.3; m = dl < 5 ? 0.42 : 0.2;
      e = 0.5 + (e - 0.5) * 0.5;
    }
    const k = mode === 'island' || mode === 'archi' ? 1 : mode === 'oasis' ? 1 : sstep(7, 15, d);
    e = 0.52 + (e - 0.52) * k; m = 0.42 + (m - 0.42) * k; l = 0.4 + (l - 0.4) * k;
    let type;
    if (e < 0.35) type = T.SEA;
    else if (e < 0.385) type = T.SHALLOW;
    else if (e < 0.415) type = T.SAND;
    else if (e > 0.71) type = T.ROCK;
    else if (e > 0.635) type = T.HILL;
    else if (l > 0.655) type = T.LAKE;
    else if (l > 0.635) type = T.SAND;
    else if (m > 0.555) type = T.FOREST;
    else type = T.GRASS;
    if (mode === 'oasis' && type === T.GRASS && Math.hypot(x - 12.5, y - 12.5) > 4.6 && d > 5.5) type = T.SAND;
    // rivers: the zero line of a warped noise field, kept away from the starting hamlet; sandy banks where they meet hills
    if (rivers && d > 10 && type !== T.SEA && type !== T.SHALLOW && type !== T.LAKE) {
      const wx = x + (vn(x / 15, y / 15, seed + 311) - 0.5) * 18, wy = y + (vn(x / 15 + 9, y / 15 - 4, seed + 313) - 0.5) * 18;
      const rv = Math.abs(fbm(wx / 38, wy / 38, seed + 307, 2) - 0.5);
      const w = 0.014 * Math.min(1, (d - 10) / 6);
      if (rv < w) type = T.LAKE;
      else if (rv < w + 0.006 && type === T.ROCK) type = T.HILL;
    }
    const r = h2(x, y, seed + 7);
    let nat = 0;
    if (type === T.FOREST) nat = r < 0.45 ? 2 : r < 0.82 ? 6 : r < 0.93 ? 1 : 3;
    else if (type === T.GRASS) nat = r < 0.045 ? 1 : r < 0.065 ? 3 : r < 0.08 ? 5 : r < 0.09 ? 2 : 0;
    else if (type === T.HILL) nat = r < 0.12 ? 2 : r < 0.22 ? 4 : r < 0.27 ? 3 : 0;
    else if (type === T.ROCK) nat = r < 0.55 ? 4 : 0;
    else if (type === T.SAND) nat = mode === 'fjord' ? (r < 0.04 ? 4 : 0) : mode === 'oasis' ? (r < 0.012 ? 7 : r < 0.03 ? 4 : r < 0.036 ? 3 : 0) : r < 0.05 ? 7 : 0;
    if (mode === 'oasis' && type === T.GRASS && r < 0.16) nat = 7;
    else if (type === T.LAKE || type === T.SHALLOW) nat = r < 0.04 ? 8 : 0;
    if (d < 4.5) nat = 0;
    return { type, nat, v: (h2(x, y, seed + 3) * 255) | 0 };
  }

  function getPlot(px, py) {
    const key = px + ',' + py;
    let p = cache.get(key);
    if (p) return p;
    const type = new Uint8Array(P * P), nat = new Uint8Array(P * P), vr = new Uint8Array(P * P);
    const counts = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
      const g = genTile(px * P + i, py * P + j), k = j * P + i;
      type[k] = g.type; nat[k] = g.nat; vr[k] = g.v; counts[g.type]++;
    }
    const ov = LH.state && LH.state.terra;
    if (ov && ov.size) {
      for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) {
        const t = ov.get(px * P + i + ',' + (py * P + j));
        if (t != null) { const k = j * P + i; counts[type[k]]--; type[k] = t; nat[k] = 0; counts[t]++; }
      }
    }
    const tot = P * P;
    const sea = (counts[T.SEA] + counts[T.SHALLOW] + counts[T.SAND]) / tot;
    const land = (counts[T.GRASS] + counts[T.FOREST] + counts[T.SAND] + counts[T.HILL]) / tot;
    let biome = 'meadow';
    if (land < 0.15) biome = 'ocean';
    else if (sea >= 0.22) biome = 'coast';
    else if (counts[T.LAKE] / tot >= 0.1) biome = 'lake';
    else if (counts[T.FOREST] / tot >= 0.3) biome = 'forest';
    else if ((counts[T.HILL] + counts[T.ROCK]) / tot >= 0.28) biome = 'hills';
    p = { px, py, type, nat, v: vr, biome, land };
    cache.set(key, p);
    if (cache.size > 900) cache.delete(cache.keys().next().value);
    return p;
  }

  const W = (LH.world = {
    P, T,
    setSeed(s) { seed = s | 0; cache.clear(); },
    setMode(m) { mode = m || 'normal'; cache.clear(); },
    setRivers(on) { rivers = !!on; cache.clear(); },
    hasRivers() { return rivers; },
    getMode() { return mode; },
    // terraforming: permanent per-tile override stored in the save
    setType(x, y, t) {
      const st = LH.state; if (!st) return;
      if (!st.terra) st.terra = new Map();
      st.terra.set(x + ',' + y, t);
      const px = Math.floor(x / P), py = Math.floor(y / P);
      const p = cache.get(px + ',' + py);
      if (p) { const k = (y - py * P) * P + (x - px * P); p.type[k] = t; p.nat[k] = 0; }
    },
    getSeed() { return seed; },
    hash: h2,
    plotOf(x, y) { return [Math.floor(x / P), Math.floor(y / P)]; },
    getPlot,
    tile(x, y) {
      const px = Math.floor(x / P), py = Math.floor(y / P);
      const p = getPlot(px, py);
      const k = (y - py * P) * P + (x - px * P);
      return { type: p.type[k], nat: p.nat[k], v: p.v[k], biome: p.biome };
    },
    typeAt(x, y) {
      const px = Math.floor(x / P), py = Math.floor(y / P);
      const p = getPlot(px, py);
      return p.type[(y - py * P) * P + (x - px * P)];
    },
    isWater(t) { return t === T.SEA || t === T.SHALLOW || t === T.LAKE; },
    isBuildLand(t) { return t === T.GRASS || t === T.FOREST || t === T.SAND || t === T.HILL; },
    bridgeable(t) { return t === T.SHALLOW || t === T.LAKE || t === T.SEA; },
  });

  // ---- territory -----------------------------------------------------------
  W.plotUnlocked = function (px, py) { return LH.state && LH.state.plots.has(px + ',' + py); };
  W.unlockedAt = function (x, y) { return W.plotUnlocked(Math.floor(x / P), Math.floor(y / P)); };
  W.plotBuyable = function (px, py) {
    if (W.plotUnlocked(px, py)) return false;
    const adj = W.plotUnlocked(px + 1, py) || W.plotUnlocked(px - 1, py) || W.plotUnlocked(px, py + 1) || W.plotUnlocked(px, py - 1);
    return adj;
  };
  W.plotCost = function (px, py) {
    const n = LH.state ? LH.state.plots.size : 1;
    const b = LH.BIOMES[getPlot(px, py).biome];
    const tech = LH.game && LH.game.hasTech && LH.game.hasTech('land') ? 0.8 : 1;
    return Math.round((450 * Math.pow(1.28, n - 1) * b.mult * tech) / 50) * 50;
  };
  W.bounds = function () {
    let minx = 0, maxx = 0, miny = 0, maxy = 0, first = true;
    LH.state.plots.forEach((k) => {
      const [px, py] = k.split(',').map(Number);
      if (first) { minx = maxx = px; miny = maxy = py; first = false; }
      minx = Math.min(minx, px); maxx = Math.max(maxx, px); miny = Math.min(miny, py); maxy = Math.max(maxy, py);
    });
    return { minx, maxx, miny, maxy };
  };
})();
