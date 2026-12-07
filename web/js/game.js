/* Little Horizon — simulation, economy, progression and saving */
(function () {
  const LH = (window.LH = window.LH || {});
  const BASE_KEY = 'littlehorizon.save.v1';
  const META_KEY = 'littlehorizon.meta.v1';
  const G = (LH.game = {});
  let st = null;
  let acc = 0;
  let dirty = true;
  let slot = 'main';
  const fieldCache = new Map();
  const listeners = {};
  G.on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  // extension points for later content files (life.js): sec = every sim second, day = new day, load = after new/load
  const hooks = (G.hooks = { sec: [], day: [], load: [], fx: [], upk: [], hap: [], inc: [], earn: [] }); // earn: (earner) => income multiplier
  G.emit = (ev, a, b) => emit(ev, a, b);
  function emit(ev, a, b) { (listeners[ev] || []).forEach((f) => f(a, b)); }
  const keyOf = (s) => (s === 'main' ? BASE_KEY : BASE_KEY + '.' + s);
  const scen = () => LH.SCENARIOS.find((x) => x.id === (st && st.scenario)) || LH.SCENARIOS[0];
  const rules = () => scen().rules || {};
  G.scenario = scen;
  G.slot = () => slot;

  // ---------- state ----------------------------------------------------------
  function fresh(seed) {
    return {
      v: 2, seed: seed || ((Math.random() * 1e9) | 0), gold: 800, pop: 0, happy: 60, time: 8 * 60, day: 1, speed: 1, paused: false,
      stage: 0, plots: new Set(['0,0']), cleared: new Set(), blist: [], byUid: new Map(), grid: new Map(), nextUid: 1,
      missions: {}, ach: {}, unlocks: new Set(), counts: {}, catCounts: {},
      stats: { earned: 0, upgrades: 0, built: 0, events: 0, biomes: new Set(['meadow']), requests: 0, planted: 0, roadsBuilt: 0, claims: 0, terra: 0, seasons: new Set(['spring']), finds: 0, festivals: 0, wishes: 0, bottles: 0 },
      tax: 1, simT: 0, nextEvent: 160, events: [], fx: {}, pending: null,
      hist: { gold: [], pop: [], net: [] }, econ: {}, roadList: [], walkList: [], lastSave: Date.now(), tutorial: 0,
      settings: { music: 0.55, sfx: 0.8, haptics: true, lang: LH.lang, grid: false },
      scenario: 'main', world: 'normal', terra: new Map(), season: 0,
      requests: [], reqNext: 50, story: { i: 0, shown: false }, daily: null,
      research: { done: [], cur: null, pts: 0 }, lines: [], nextLine: 1, album: new Set(), fires: [], fireNext: 420, won: false,
      finds: [], findNext: 70, festNext: 0, journal: [], popMs: 0, setSeen: [],
      own: {}, xp: 0, lvl: 1, weather: { k: 'clear', until: 150 }, snow: 0,
      x: {}, // v6 life content (voyages, badges, challenge…) keeps its state here
    };
  }
  G.state = () => st;
  G.at = (x, y) => st && st.grid.get(x + ',' + y);
  const live = (b) => !(b.bt > 0); // finished (not under construction)

  function countAdd(b, sgn) {
    const d = LH.DEFS[b.id];
    st.counts[b.id] = (st.counts[b.id] || 0) + sgn;
    st.catCounts[d.cat] = (st.catCounts[d.cat] || 0) + sgn;
    if (sgn > 0 && !d.tool) st.album.add(b.id);
  }
  // a bench and a street lamp may share one tile: the second one is a "sub" (st.subAt), the tile grid keeps the first
  const PAIR = new Set(['bench', 'lamp', 'glasslamp']);
  // a: what is on the tile, b: what joins it. A bus stop can also stand on the kerb of a road tile.
  // A lamp or a bench can also stand on the pavement of a street (b.ks: which kerb), so it takes no tile of its own
  const KERB_HOST = new Set(['road', 'avenue', 'cobble', 'signal']);
  G.kerbItem = (id) => PAIR.has(id);
  G.kerbHost = (id) => KERB_HOST.has(id);
  G.pairable = (a, b) => (PAIR.has(a) && PAIR.has(b) && (a === 'bench') !== (b === 'bench')) || (a === 'road' && b === 'busstop') || (KERB_HOST.has(a) && PAIR.has(b));
  // the kerbs of a street tile: the sides with no road next to them ('u+' is the +x edge, 'v+' the +y edge)
  const KSIDE = [['v+', 0, 1], ['u+', 1, 0], ['v-', 0, -1], ['u-', -1, 0]]; // the two that face the camera first
  G.kerbSides = (x, y) => KSIDE.filter(([, dx, dy]) => { const o = G.at(x + dx, y + dy); return !(o && LH.DEFS[o.id].road); }).map((k) => k[0]);
  // hint: where the finger is inside the tile (0–1 each way); the kerb nearest to it wins
  G.kerbHint = null;
  G.kerbPick = function (x, y, hint) {
    const fs = G.kerbSides(x, y);
    if (!fs.length) return null;
    if (!hint) return fs[0];
    const dist = { 'u+': 1 - hint[0], 'u-': hint[0], 'v+': 1 - hint[1], 'v-': hint[1] };
    return fs.slice().sort((a, b) => dist[a] - dist[b])[0];
  };
  G.roadStop = (b) => !!(b && b.id === 'busstop' && b.sub && G.at(b.x, b.y) && LH.DEFS[G.at(b.x, b.y).id].road);
  G.subAt = (x, y) => (st && st.subAt ? st.subAt.get(x + ',' + y) : null) || null;
  // on a street's pavement a lamp and a bench can stand side by side: the second one is sub 2 (st.sub2At)
  G.sub2At = (x, y) => (st && st.sub2At ? st.sub2At.get(x + ',' + y) : null) || null;
  function register(b) {
    const s = LH.DEFS[b.id].size;
    if (b.sub === 2) (st.sub2At || (st.sub2At = new Map())).set(b.x + ',' + b.y, b);
    else if (b.sub) (st.subAt || (st.subAt = new Map())).set(b.x + ',' + b.y, b);
    else for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) st.grid.set(b.x + i + ',' + (b.y + j), b);
    st.blist.push(b); st.byUid.set(b.uid, b);
    st.own[b.id] = (st.own[b.id] || 0) + 1;
    if (live(b)) countAdd(b, 1);
  }
  function unregister(b) {
    const s = LH.DEFS[b.id].size;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k = b.x + i + ',' + (b.y + j); if (st.grid.get(k) === b) st.grid.delete(k); }
    const sk = b.x + ',' + b.y, sb = st.subAt && st.subAt.get(sk), sb2 = st.sub2At && st.sub2At.get(sk);
    if (b.sub === 2) { if (sb2 === b) st.sub2At.delete(sk); delete b.sub; }
    else if (b.sub) { if (sb === b) st.subAt.delete(sk); delete b.sub; if (sb2) { st.sub2At.delete(sk); sb2.sub = 1; st.subAt.set(sk, sb2); } } // the second one moves up
    else if (sb && sb !== b) { st.subAt.delete(sk); delete sb.sub; st.grid.set(sk, sb); } // the partner takes the tile
    const i = st.blist.indexOf(b); if (i >= 0) st.blist.splice(i, 1);
    st.byUid.delete(b.uid);
    st.own[b.id] = Math.max(0, (st.own[b.id] || 0) - 1);
    if (live(b)) countAdd(b, -1);
  }
  function markDirty() {
    dirty = true; fieldCache.clear();
    st.roadList = st.blist.filter((b) => LH.DEFS[b.id].road);
    st.walkList = st.blist.filter((b) => (LH.DEFS[b.id].road && b.id !== 'highway') || b.id === 'path' || b.id === 'plaza'); // nobody walks on an intercity road
    st.lines.forEach((l) => (l._path = null));
  }
  G.markDirty = () => markDirty();

  // ---------- meta (shared across save slots) ------------------------------------
  function readJSON(key, nat) {
    let raw = null;
    try { raw = localStorage.getItem(key); } catch (e) { raw = null; }
    let a = null, b = null;
    try { if (nat) a = JSON.parse(nat); } catch (e) { a = null; }
    try { if (raw) b = JSON.parse(raw); } catch (e) { b = null; }
    if (a && b) return (a.lastSave || 0) >= (b.lastSave || 0) ? a : b;
    return a || b;
  }
  function post(msg) { try { window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.lh && window.webkit.messageHandlers.lh.postMessage(msg); } catch (e) { /* not in app */ } }
  let meta = null;
  G.meta = function () {
    if (!meta) meta = readJSON(META_KEY, window.__LH_META__) || { last: 'main', won: {} };
    meta.won = meta.won || {};
    return meta;
  };
  G.saveMeta = function () {
    const m = G.meta(); m.lastSave = Date.now();
    const data = JSON.stringify(m);
    try { localStorage.setItem(META_KEY, data); } catch (e) { /* ignore */ }
    post({ type: 'meta', data });
  };

  // ---------- new / load / save ------------------------------------------------
  // slotId: free play can live in any of the FREE slots; scenarios always use their own id
  G.newGame = function (seed, scenarioId, slotId) {
    scenarioId = scenarioId || 'main';
    const sc = LH.SCENARIOS.find((x) => x.id === scenarioId) || LH.SCENARIOS[0];
    slot = slotId || sc.id;
    st = LH.state = fresh(seed || sc.seed);
    st.scenario = sc.id; st.world = sc.world || 'normal';
    st.rivers = !['island', 'archi', 'oasis'].includes(st.world);
    if (sc.gold) st.gold = sc.gold;
    LH.world.setMode(st.world);
    LH.world.setRivers(st.rivers);
    LH.world.setSeed(st.seed);
    // starter hamlet: a crossroad, two homes, a well and a turbine
    for (let i = 2; i <= 9; i++) place('road', i, 6, { free: 1, quiet: 1 });
    for (let j = 3; j <= 9; j++) if (j !== 6) place('road', 6, j, { free: 1, quiet: 1 });
    place('house', 5, 5, { free: 1, quiet: 1 });
    place('house', 7, 7, { free: 1, quiet: 1 });
    place('well', 4, 7, { free: 1, quiet: 1 });
    place('windmill', 8, 4, { free: 1, quiet: 1 });
    place('tree', 3, 4, { free: 1, quiet: 1 });
    place('tree', 9, 8, { free: 1, quiet: 1 });
    st.stats.built = 0; st.stats.roadsBuilt = 0; st.stats.planted = 0;
    st.pop = 6;
    st.blist.forEach((b) => (b.born = 0));
    st.popMs = 0;
    G.log('🏡', 'jFounded', sc.id);
    if (sc.rules && sc.rules.season != null) st.season = sc.rules.season;
    hooks.load.forEach((f) => f(st, true));
    markDirty();
    step(true);
    G.meta().last = slot; G.saveMeta();
    G.save();
    return st;
  };
  // A lived-in town for the title screen (never saved)
  G.demo = function () {
    st.gold = 1e9; st.stage = 4; st.demo = true;
    ['1,0', '0,1', '1,1', '-1,0', '0,-1', '-1,1', '1,-1', '-1,-1'].forEach((k) => st.plots.add(k));
    for (let x = -8; x <= 20; x++) { place('road', x, 6, { quiet: 1 }); place('road', x, 15, { quiet: 1 }); }
    for (let y = -6; y <= 22; y++) { if (y !== 6 && y !== 15) { place('road', 6, y, { quiet: 1 }); place('road', 15, y, { quiet: 1 }); place('road', -3, y, { quiet: 1 }); } }
    const want = [['house', 3, 4], ['house', 1, 7], ['house', 3, 8], ['house', 8, 8], ['house', 10, 4], ['house', 4, 3], ['cafe', 7, 4], ['bakery', 8, 5], ['apartment', 12, 7],
      ['apartment', 13, 4], ['grocery', 9, 7], ['park', 4, 7], ['school', 16, 4], ['tower', 13, 13], ['office', 16, 13], ['office', 12, 16], ['hotel', 17, 16], ['mall', 7, 12],
      ['bigpark', 9, 16], ['fountain', 5, 14], ['hospital', 1, 12], ['cityhall', 7, 16], ['apartment', 2, 16], ['house', -1, 4], ['house', -1, 8], ['windmill', -6, 2], ['windmill', -6, 9],
      ['farm', -5, 4], ['farm', -5, 7], ['ferris', 17, 8], ['villa', 0, 16], ['tree', 11, 10], ['cherry', 10, 11], ['tree', 4, 10], ['flowers', 5, 10], ['restaurant', 16, 7], ['lamp', 7, 7], ['bench', 5, 7],
      ['castle', 9, 0], ['opera', 10, 12]];
    for (const [id, x, y] of want) { const sp = G.findSpot(id, x, y); if (sp) { const r = place(id, sp[0], sp[1], { quiet: 1 }); if (r.b && LH.DEFS[id].lv.length > 1) r.b.lv = Math.min(LH.DEFS[id].lv.length - 1, (((x + y) % 3) + 3) % 3); } }
    st.pop = 900; st.time = 17.4 * 60; st.day = 4;
    markDirty(); step(true);
  };
  function serialize() {
    return JSON.stringify({
      v: 2, seed: st.seed, gold: st.gold, pop: st.pop, happy: st.happy, time: st.time, day: st.day, speed: st.speed, stage: st.stage,
      plots: [...st.plots], cleared: [...st.cleared], sub: st.blist.filter((b) => b.sub).map((b) => b.uid), sub2: st.blist.filter((b) => b.sub === 2).map((b) => b.uid), ks: Object.fromEntries(st.blist.filter((b) => b.ks).map((b) => [b.uid, b.ks])), b: st.blist.map((b) => (b.paint ? [b.id, b.x, b.y, b.lv || 0, b.uid, Math.ceil(b.bt || 0), b.btT || 0, b.paid || 0, b.paint] : [b.id, b.x, b.y, b.lv || 0, b.uid, Math.ceil(b.bt || 0), b.btT || 0, b.paid || 0])), nextUid: st.nextUid,
      missions: st.missions, ach: st.ach, unlocks: [...st.unlocks], stats: Object.assign({}, st.stats, { biomes: [...st.stats.biomes], seasons: [...st.stats.seasons] }),
      tax: st.tax, simT: st.simT, nextEvent: st.nextEvent, events: st.events, hist: st.hist, net: st.econ.net || 0, lastSave: Date.now(),
      tutorial: st.tutorial, settings: st.settings, scenario: st.scenario, world: st.world, rivers: st.rivers || undefined, terra: [...st.terra], requests: st.requests, reqNext: st.reqNext,
      story: st.story, daily: st.daily, research: st.research, lines: st.lines.map((l) => ({ id: l.id, c: l.c, stops: l.stops, kind: l.kind || 'bus' })), nextLine: st.nextLine,
      album: [...st.album], won: st.won, name: st.name || '',
      finds: st.finds, findNext: st.findNext, festNext: st.festNext, journal: st.journal, popMs: st.popMs, setSeen: st.setSeen, xp: st.xp, lvl: st.lvl, weather: st.weather, wq: st.wq, snow: st.snow, x: st.x,
      widget: { pop: Math.floor(st.pop), gold: Math.floor(st.gold), happy: Math.round(st.happy), stage: st.stage, net: Math.round(st.econ.net || 0), season: st.season,
        stageName: LH.L(LH.STAGES[st.stage].name), seasonName: LH.L(LH.SEASONS[st.season || 0].name), city: G.slotName(slot, st), day: st.day, tourists: Math.round(st.econ.tourists || 0), lang: LH.lang, t: Date.now(), ...widgetExtra() },
    });
  }
  function widgetExtra() { try { return LH.widgetExtra ? LH.widgetExtra(st) : {}; } catch (e) { return {}; } }
  G.save = function () {
    if (!st || st.demo || !slot) return; // no slot: this city's save was just deleted from the menu
    st.lastSave = Date.now();
    writeRaw(slot, serialize());
  };
  function writeRaw(s, data) {
    try { localStorage.setItem(keyOf(s), data); } catch (e) { /* storage full or disabled */ }
    post({ type: 'save', slot: s, data });
    if (window.__LH_SAVES__) window.__LH_SAVES__[s] = data;
    if (s === 'main') window.__LH_SAVE__ = data;
  }
  const natSave = (s) => (window.__LH_SAVES__ && window.__LH_SAVES__[s]) || (s === 'main' ? window.__LH_SAVE__ : null);
  // older builds could persist the title-screen demo city — never offer it as a real save
  const isDemoSave = (d) => !d || d.demo || (d.seed === 20260 && d.gold > 5e8);
  function readSave(s) { const d = readJSON(keyOf(s), natSave(s)); return isDemoSave(d) ? null : d; }
  G.hasSave = function (s) { return !!readSave(s || G.meta().last || 'main'); };
  G.peekSettings = function () { const d = readSave(G.meta().last || 'main') || readSave('main'); return d && d.settings; };
  G.peek = (s) => readSave(s);
  const num = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? v : def); // a damaged save never puts NaN into the sim
  G.load = function (s) {
    s = s || G.meta().last || 'main';
    const d = readSave(s);
    if (!d) return null;
    slot = s;
    st = LH.state = fresh(d.seed);
    st.terra = new Map(d.terra || []);
    st.scenario = d.scenario || s; st.world = d.world || 'normal'; st.rivers = !!d.rivers;
    LH.world.setMode(st.world);
    LH.world.setRivers(st.rivers);
    LH.world.setSeed(d.seed);
    Object.assign(st, {
      gold: num(d.gold, 0), pop: num(d.pop, 0), happy: num(d.happy, 50), time: num(d.time, 8 * 60) % 1440, day: Math.max(1, num(d.day, 1) | 0), speed: d.speed || 1, stage: d.stage || 0,
      nextUid: d.nextUid || 1, missions: d.missions || {}, ach: d.ach || {}, tax: d.tax || 1, simT: d.simT || 0, nextEvent: d.nextEvent || 160,
      events: (d.events || []).filter((e) => e.until > (d.simT || 0)), hist: d.hist || st.hist, tutorial: d.tutorial || 0,
      requests: d.requests || [], reqNext: d.reqNext || 60, story: d.story || st.story, daily: d.daily || null,
      research: Object.assign(st.research, d.research || {}), lines: d.lines || [], nextLine: d.nextLine || 1, won: !!d.won, name: d.name || '',
      finds: d.finds || [], findNext: d.findNext || (d.simT || 0) + 60, festNext: d.festNext || 0, journal: d.journal || [], setSeen: d.setSeen || [],
      xp: d.xp || 0, lvl: d.lvl || 1, weather: d.weather && LH.WEATHER[d.weather.k] ? d.weather : { k: 'clear', until: (d.simT || 0) + 60 }, wq: Array.isArray(d.wq) ? d.wq.filter((q) => q && LH.WEATHER[q.k] && q.d > 0) : [], snow: d.snow || 0,
      x: d.x || {},
    });
    // older saves: count milestones already passed without filling the journal with them
    st.popMs = d.popMs != null ? d.popMs : POP_MS.filter((n) => (d.pop || 0) >= n).length;
    if (!st.journal.length) st.journal.push({ d: 1, e: '🏡', k: 'jFounded', p: st.scenario });
    st.settings = Object.assign(st.settings, d.settings || {});
    st.plots = new Set(d.plots || ['0,0']);
    st.cleared = new Set(d.cleared || []);
    st.unlocks = new Set(d.unlocks || []);
    const ss = d.stats || {};
    st.stats = Object.assign(st.stats, ss);
    st.stats.biomes = new Set(ss.biomes || ['meadow']);
    st.stats.seasons = new Set(ss.seasons || ['spring']);
    st.album = new Set(d.album || []);
    const subs = new Set(d.sub || []), subs2 = new Set(d.sub2 || []), kss = d.ks || {};
    for (const [id, x, y, lv0, uid, bt, btT, paid, paint] of d.b || []) { if (!LH.DEFS[id] || !Number.isFinite(x) || !Number.isFinite(y)) continue; const lv = Math.max(0, Math.min(LH.DEFS[id].lv.length - 1, lv0 | 0)); const nb = { id, x, y, lv, uid: uid || st.nextUid++, bt: bt || 0, btT: btT || 0, paid: paid || 0 }; if (paint && typeof paint === 'object') nb.paint = { w: paint.w, r: paint.r }; if (uid && subs.has(uid)) nb.sub = subs2.has(uid) ? 2 : 1; if (uid && nb.sub && typeof kss[uid] === 'string') nb.ks = kss[uid]; register(nb); }
    st.season = seasonOf(st.day);
    markDirty();
    step(true);
    // offline earnings
    const founder = !!(LH.iap && LH.iap.isFounder()); // Founder Pack: 8 h window, +50%
    const away = Math.min((founder ? 8 : 3) * 3600, Math.max(0, (Date.now() - (d.lastSave || Date.now())) / 1000));
    if (away > 90 && d.net > 0) {
      const eff = Math.min(away, 3600) + Math.max(0, away - 3600) * 0.3; // after the first hour the town earns slower
      const gain = Math.round((d.net * eff) / 60 * (G.hasTech('offline') ? 0.25 : 0.15) * (founder ? 1.5 : 1));
      if (gain > 0) st.pending = { away, gain };
    }
    hooks.load.forEach((f) => f(st, false));
    G.meta().last = slot; G.saveMeta();
    return st;
  };
  // ---------- free play: up to 3 named cities -------------------------------------------
  // 'main' keeps the original file, so a city from an older version is simply the first save.
  const FREE = ['main', 'free2', 'free3'];
  G.FREE_SLOTS = FREE;
  G.isFree = (s) => FREE.includes(s === undefined ? slot : s);
  const defaultName = (s) => `${LH.lang === 'tr' ? 'Şehir' : 'City'} ${FREE.indexOf(s) + 1}`;
  // name to show for a slot; `d` is its save data or the live state
  G.slotName = function (s, d) {
    if (d === undefined) d = st && !st.demo && slot === s ? st : readSave(s);
    if (d && d.name) return d.name;
    if (FREE.includes(s)) return defaultName(s);
    const sc = LH.SCENARIOS.find((x) => x.id === ((d && d.scenario) || s)) || LH.SCENARIOS[0];
    return LH.L(sc.name);
  };
  G.freeSaves = () => FREE.map((s) => {
    const live = !!st && !st.demo && slot === s && !LH.render.menuMode; // the city behind the menu is not "open"
    const d = readSave(s);
    return { slot: s, save: d, name: d ? G.slotName(s, live ? st : d) : '', live };
  });
  G.freeSlot = () => FREE.find((s) => !readSave(s) && !(st && !st.demo && slot === s)) || null;
  G.renameSlot = function (s, name) {
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    if (st && !st.demo && slot === s) { st.name = name; G.save(); return name; }
    const d = readSave(s);
    if (!d) return null;
    d.name = name; // lastSave stays: offline earnings still count from the real last session
    writeRaw(s, JSON.stringify(d));
    return name;
  };
  G.deleteSlot = function (s) {
    const wasOpen = slot === s && st && !st.demo;
    G.reset(s);
    if (slot === s) slot = null;
    const m = G.meta();
    if (m.last === s) m.last = FREE.find((x) => readSave(x)) || 'main';
    G.saveMeta();
    // the deleted city must not live on in memory behind the menu (its goals could still be claimed)
    if (wasOpen) G.menuCity();
  };
  // the city shown behind the title menu: the last save, any free-play save, or a throwaway demo town
  G.menuCity = function () {
    if (G.load() || FREE.some((x) => G.load(x))) return true;
    G.newGame(20260, 'main', 'demo');
    G.reset('demo');
    G.demo();
    G.meta().last = 'main';
    return false;
  };

  G.reset = function (s) {
    s = s || slot;
    try { localStorage.removeItem(keyOf(s)); } catch (e) { /* ignore */ }
    post({ type: 'save', slot: s, data: '' });
    if (window.__LH_SAVES__) window.__LH_SAVES__[s] = null;
    if (s === 'main') window.__LH_SAVE__ = null;
  };

  // ---------- placement ------------------------------------------------------------
  G.unlocked = function (def) {
    if (def.iap) return !!(LH.iap && LH.iap.owns(def.iap));
    if (def.metaUnlock) return (G.meta().unl || []).includes(def.id);
    if (def.souvenir) return !!(st.x && st.x.souv && st.x.souv.includes(def.id));
    if (def.unlock) return st.unlocks.has(def.unlock);
    if (def.cat && (rules().banCats || []).includes(def.cat) && !def.tool) return false;
    return def.stage <= st.stage;
  };
  G.banned = (def) => (rules().banCats || []).includes(def.cat) && !def.tool;
  function natCount(x, y, s) {
    let n = 0;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const t = LH.world.tile(x + i, y + j);
      if (t.nat && !st.cleared.has(x + i + ',' + (y + j))) n++;
    }
    return n;
  }
  // terraform: what a tool turns a tile into (null = nothing to do)
  function toolResult(tool, x, y) {
    const W = LH.world, T = W.T, t = W.typeAt(x, y);
    if (tool === 'fill') return t === T.SHALLOW || t === T.LAKE || t === T.SEA ? T.SAND : null;
    if (tool === 'grass') return t === T.SAND ? T.GRASS : null;
    if (tool === 'flat') return t === T.HILL || t === T.ROCK ? T.GRASS : null;
    if (tool === 'hill') return t === T.GRASS || t === T.FOREST ? T.HILL : null;
    if (tool === 'dig') {
      if (!(t === T.GRASS || t === T.SAND || t === T.FOREST)) return null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = W.typeAt(x + dx, y + dy); if (n === T.SEA || n === T.SHALLOW) return T.SHALLOW; }
      return T.LAKE;
    }
    return null;
  }
  G.canPlace = function (id, x, y, ignore) {
    const def = LH.DEFS[id], s = def.size, W = LH.world;
    if (G.banned(def)) return { ok: false, reason: 'banned' };
    if (def.tool) {
      if (!W.unlockedAt(x, y)) return { ok: false, reason: 'locked' };
      if (G.at(x, y)) return { ok: false, reason: 'occupied' };
      const to = toolResult(def.tool, x, y);
      if (to == null) return { ok: false, reason: 'badTerrain' };
      const cost = def.cost * (W.typeAt(x, y) === W.T.SEA ? 2 : 1);
      if (st.gold < cost) return { ok: false, reason: 'tooPoor', cost };
      return { ok: true, cost, clear: 0, to };
    }
    if (def.unique && !ignore && (st.blist.some((b) => b.id === id) || G.invCount(id))) return { ok: false, reason: 'unique' };
    let clear = 0, pair = null, pair2 = false, ks = null;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const tx = x + i, ty = y + j;
      if (!W.unlockedAt(tx, ty)) return { ok: false, reason: 'locked' };
      const o = G.at(tx, ty);
      if (o && o !== ignore) {
        const k1 = s === 1 && KERB_HOST.has(o.id) && G.subAt(tx, ty);
        if (k1 && k1 !== ignore && PAIR.has(k1.id) && G.pairable(k1.id, id) && !(k1.bt > 0) && !(o.bt > 0) && !G.sub2At(tx, ty)) { pair = o; pair2 = true; ks = k1.ks || G.kerbPick(tx, ty, null); } // a bench beside the lamp on the pavement
        else if (s === 1 && G.pairable(o.id, id) && !(o.bt > 0) && !G.subAt(tx, ty)) {
          pair = o; // a bench next to a lamp on the same tile, or a lamp on the pavement of a street
          if (KERB_HOST.has(o.id) && PAIR.has(id) && !(ks = G.kerbPick(tx, ty, G.kerbHint))) return { ok: false, reason: 'noKerb' }; // a junction has no pavement left
        }
        else return { ok: false, reason: 'occupied' };
      }
      const t = W.typeAt(tx, ty);
      if (def.onWater) { if (!W.bridgeable(t)) return { ok: false, reason: 'onlyWater' }; }
      else if (def.onSand) { if (t !== W.T.SAND) return { ok: false, reason: 'onlySand' }; }
      else if (def.onHill) { if (t !== W.T.HILL) return { ok: false, reason: 'onlyHill' }; }
      else if (def.onRock) { if (t !== W.T.HILL && t !== W.T.ROCK) return { ok: false, reason: 'onlyRock' }; }
      else if (def.onStone) { if (t !== W.T.ROCK) return { ok: false, reason: 'onlyStone' }; }
      else if (!W.isBuildLand(t)) return { ok: false, reason: 'notLand' };
    }
    if (def.needWater) {
      let touch = false;
      for (let k = -1; k <= s && !touch; k++) {
        for (const [tx, ty] of [[x + k, y - 1], [x + k, y + s], [x - 1, y + k], [x + s, y + k]]) if (W.isWater(W.typeAt(tx, ty))) { touch = true; break; }
      }
      if (!touch) return { ok: false, reason: 'needWater' };
    }
    if (!def.onWater) {
      const n = natCount(x, y, s);
      if (n && rules().noClear) return { ok: false, reason: 'noClear' };
      clear = n * 10;
    }
    const cost = ignore ? clear : G.costOf(def) + clear;
    if (st.gold < cost) return { ok: false, reason: 'tooPoor', cost, clear };
    return pair ? { ok: true, cost, clear, pair, pair2, ks } : { ok: true, cost, clear };
  };
  // every copy of the same building makes the next one a little dearer (small things and landmarks excepted)
  G.costGrowth = function (def) {
    if (def.quick || def.road || def.tool || def.unique || def.unlock) return 0;
    const g = def.cat === 'decor' || def.cat === 'nature' ? 0.025 : 0.06;
    return g * (G.hasTech('massprod') ? 0.6 : 1);
  };
  G.costOf = function (def) {
    const g = st ? G.costGrowth(def) : 0;
    if (!g) return def.cost;
    const n = (st.own[def.id] || 0) + G.invCount(def.id); // pieces put away in edit mode still count
    return n > 2 ? Math.round((def.cost * Math.pow(1 + g, n - 2)) / 5) * 5 : def.cost; // the first three at list price
  };
  G.buildTime = function (def) {
    let t = def.btime || ((def.cost >= 1500 || def.size > 1) && !def.road && !def.tool && !def.quick ? Math.round(Math.min(75, Math.max(15, def.cost / 120))) : 0);
    if (t && G.hasTech('fastbuild')) t = Math.round(t * 0.6);
    if (t && G.hasTech('fastbuild2')) t = Math.round(t * 0.7);
    return t;
  };
  function place(id, x, y, opt) {
    opt = opt || {};
    const def = LH.DEFS[id];
    const chk = G.canPlace(id, x, y);
    if (!chk.ok && !opt.free) return chk;
    if (def.tool) {
      if (!chk.ok) return chk;
      st.gold -= chk.cost;
      LH.world.setType(x, y, chk.to);
      st.cleared.delete(x + ',' + y);
      st.stats.terra++;
      markDirty();
      if (!opt.quiet) { LH.render.puff(x, y, 1); LH.render.terraChanged && LH.render.terraChanged(); emit('terra', x, y); }
      return { ok: true };
    }
    if (!opt.free) st.gold -= chk.cost;
    const s = def.size;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (LH.world.tile(x + i, y + j).nat) st.cleared.add(x + i + ',' + (y + j));
    const b = { id, x, y, lv: 0, uid: st.nextUid++, born: opt.quiet ? 0 : performance.now() };
    if (chk.pair) b.sub = chk.pair2 ? 2 : 1;
    if (chk.ks) b.ks = chk.ks; else delete b.ks;
    if (!opt.free) { b.paid = chk.cost - (chk.clear || 0); G.addXP(def.road ? 0 : def.quick ? 1 : Math.round(3 + def.cost / 50)); }
    const bt = opt.quiet ? 0 : G.buildTime(def);
    if (bt) { b.bt = bt; b.btT = bt; }
    register(b);
    st.stats.built++;
    if (def.cat === 'nature') st.stats.planted++;
    if (def.road) st.stats.roadsBuilt++;
    markDirty();
    if (!opt.quiet) {
      LH.render.puff(x, y, s);
      emit('built', b);
      if (st.tutorial === 0 && id === 'house') st.tutorial = 1;
    }
    return { ok: true, b };
  }
  G.place = place;
  // a building earns more with certain neighbours close by: def.near = [{ ids, r, m }]
  G.nearMult = function (b, def) {
    let m = 1;
    for (const r of def.near || []) {
      const hit = st.blist.some((o) => o !== b && r.ids.includes(o.id) && !(o.bt > 0) && o.x + (LH.DEFS[o.id].size || 1) - 1 >= b.x - r.r && o.x <= b.x + (def.size || 1) - 1 + r.r && o.y + (LH.DEFS[o.id].size || 1) - 1 >= b.y - r.r && o.y <= b.y + (def.size || 1) - 1 + r.r);
      if (hit) m *= r.m;
    }
    return m;
  };
  function finish(b) {
    if (live(b)) return;
    b.bt = 0; b.born = performance.now();
    countAdd(b, 1);
    markDirty();
    const fd = LH.DEFS[b.id];
    if (fd.tab === 'landmark') G.log('🏛️', 'jLandmark', b.id);
    if (fd.port && st.counts[b.id] === 1) G.log('⚓', 'jPort');
    LH.render.sparkle(b.x, b.y, LH.DEFS[b.id].size);
    emit('finished', b);
  }
  G.finishCost = (b) => (b.bt > 0 ? Math.max(20, Math.round(((b.paid || LH.DEFS[b.id].cost) * 0.35 * b.bt) / (b.btT || b.bt) / 10) * 10) : 0);
  G.finishNow = function (b) {
    const c = G.finishCost(b);
    if (!c || st.gold < c) return false;
    st.gold -= c; finish(b);
    return true;
  };
  G.demolish = function (b) {
    const def = LH.DEFS[b.id];
    if (def.road) { const s2 = G.sub2At(b.x, b.y); if (s2) G.demolish(s2); const sb = G.subAt(b.x, b.y); if (sb && (sb.id === 'busstop' || PAIR.has(sb.id))) G.demolish(sb); } // no stop (or kerb lamp, bench) without its road
    let spent = b.paid || def.cost;
    for (let l = 1; l <= (b.lv || 0); l++) spent += def.lv[l].up || 0;
    const refund = Math.floor(spent * (b.bt > 0 ? 0.9 : 0.5));
    unregister(b);
    st.gold += refund;
    if (b.id === 'busstop' || b.id === 'tramstop') { st.lines.forEach((l) => (l.stops = l.stops.filter((u) => u !== b.uid))); st.lines = st.lines.filter((l) => l.stops.length >= 2); }
    st.requests = st.requests.filter((r) => r.uid !== b.uid);
    markDirty();
    LH.render.puff(b.x, b.y, def.size);
    emit('demolished', b, refund);
    return refund;
  };
  G.hasRoadAt = function (x, y, s) {
    if (s === 1 && G.at(x, y) && LH.DEFS[G.at(x, y).id].road) return true; // a kerb stop on the road itself
    for (let k = 0; k < s; k++) {
      for (const [tx, ty] of [[x + k, y - 1], [x + k, y + s], [x - 1, y + k], [x + s, y + k]]) { const o = G.at(tx, ty); if (o && LH.DEFS[o.id].road) return true; }
    }
    return false;
  };
  // nearest free spot (prefers road frontage) around x,y
  G.findSpot = function (id, x, y) {
    const def = LH.DEFS[id];
    let best = null, bd = 1e9;
    for (let r = 0; r <= 6; r++) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const c = G.canPlace(id, x + i, y + j);
        if (!c.ok && c.reason !== 'tooPoor') continue;
        const road = !LH.needsRoad(def) || G.hasRoadAt(x + i, y + j, def.size);
        const d = Math.hypot(i, j) + (road ? 0 : 4) + (c.clear ? 1.5 : 0);
        if (d < bd) { bd = d; best = [x + i, y + j]; }
      }
      if (best && bd <= r + 0.5) break;
    }
    return best;
  };
  G.refundOf = function (b) { const def = LH.DEFS[b.id]; let s = b.paid || def.cost; for (let l = 1; l <= (b.lv || 0); l++) s += def.lv[l].up || 0; return Math.floor(s * (b.bt > 0 ? 0.9 : 0.5)); };
  G.clearTree = function (x, y) {
    const t = LH.world.tile(x, y);
    if (!t.nat || st.cleared.has(x + ',' + y) || !LH.world.unlockedAt(x, y)) return false;
    if (rules().noClear) return false;
    if (st.gold < 10) return false;
    st.gold -= 10; st.cleared.add(x + ',' + y);
    LH.render.puff(x, y, 1);
    return true;
  };
  G.upgradeCost = function (b) { if (b.bt > 0) return null; const def = LH.DEFS[b.id]; const n = def.lv[(b.lv || 0) + 1]; return n ? n.up : null; };
  G.upgrade = function (b) {
    const c = G.upgradeCost(b);
    if (c == null || st.gold < c) return false;
    st.gold -= c; b.lv = (b.lv || 0) + 1; b.born = performance.now();
    st.stats.upgrades++;
    G.addXP(Math.round(2 + Math.min(c, 40000) / 60));
    LH.render.clearCaches();
    LH.render.sparkle(b.x, b.y, LH.DEFS[b.id].size);
    markDirty();
    emit('upgraded', b);
    return true;
  };
  G.move = function (b, x, y) {
    const chk = G.canPlace(b.id, x, y, b);
    if (!chk.ok) return chk;
    st.gold -= chk.cost;
    unregister(b);
    const s = LH.DEFS[b.id].size;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (LH.world.tile(x + i, y + j).nat) st.cleared.add(x + i + ',' + (y + j));
    b.x = x; b.y = y; b.born = performance.now();
    if (chk.pair) b.sub = chk.pair2 ? 2 : 1;
    if (chk.ks) b.ks = chk.ks; else delete b.ks;
    register(b);
    markDirty();
    LH.render.puff(x, y, s);
    emit('moved', b);
    return { ok: true };
  };
  // edit mode (zedit.js): pick buildings and roads up into an inventory and put them down again, for free (only trees
  // in the way cost the usual 10). They keep their level, paint and id. Nothing in the inventory earns or costs anything.
  G.inv = () => { st.x = st.x || {}; return (st.x.inv = st.x.inv || []); };
  G.invCount = (id) => (st && st.x && st.x.inv ? st.x.inv.reduce((n, o) => n + (o.id === id ? 1 : 0), 0) : 0);
  G.stash = function (b) {
    if (!b || !st.byUid.has(b.uid)) return { ok: false };
    if (b.bt > 0) return { ok: false, reason: 'stillBuilding' };
    const def = LH.DEFS[b.id];
    if (def.road) { const s2 = G.sub2At(b.x, b.y); if (s2) G.stash(s2); const sb = G.subAt(b.x, b.y); if (sb && (sb.id === 'busstop' || sb.id === 'tramstop' || PAIR.has(sb.id))) G.stash(sb); } // the kerb stop, lamp or bench goes with its road
    unregister(b);
    if (b.id === 'busstop' || b.id === 'tramstop') { st.lines.forEach((l) => (l.stops = l.stops.filter((u) => u !== b.uid))); st.lines = st.lines.filter((l) => l.stops.length >= 2); }
    st.requests = st.requests.filter((r) => r.uid !== b.uid);
    const o = { id: b.id, lv: b.lv || 0, uid: b.uid, paid: b.paid || 0 };
    if (b.paint) o.paint = b.paint;
    G.inv().push(o);
    markDirty();
    LH.render.puff(b.x, b.y, def.size);
    emit('stashed', b);
    return { ok: true };
  };
  G.unstash = function (id, x, y) {
    const inv = G.inv(), i = inv.findIndex((o) => o.id === id);
    if (i < 0) return { ok: false, reason: 'none' };
    const chk = G.canPlace(id, x, y, {}); // {}: no occupant is ignored, no price but the trees
    if (!chk.ok) return chk;
    const o = inv.splice(i, 1)[0], def = LH.DEFS[id], s = def.size;
    st.gold -= chk.cost || 0;
    for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) if (LH.world.tile(x + k, y + j).nat) st.cleared.add(x + k + ',' + (y + j));
    const b = { id, x, y, lv: o.lv || 0, uid: st.byUid.has(o.uid) ? st.nextUid++ : o.uid, born: performance.now() };
    if (o.paid) b.paid = o.paid;
    if (o.paint) b.paint = o.paint;
    if (chk.pair) b.sub = chk.pair2 ? 2 : 1;
    if (chk.ks) b.ks = chk.ks; else delete b.ks;
    register(b);
    markDirty();
    LH.render.puff(x, y, s);
    emit('unstashed', b);
    return { ok: true, b };
  };
  G.plotAllowed = function (px, py) {
    const only = rules().onlyBiomes;
    return !only || only.includes(LH.world.getPlot(px, py).biome);
  };
  G.buyPlot = function (px, py) {
    if (!LH.world.plotBuyable(px, py)) return { ok: false, reason: 'notAdjacent' };
    if (!G.plotAllowed(px, py)) return { ok: false, reason: 'banned' };
    const cost = LH.world.plotCost(px, py);
    if (st.gold < cost) return { ok: false, reason: 'tooPoor' };
    st.gold -= cost;
    st.plots.add(px + ',' + py);
    st.stats.biomes.add(LH.world.getPlot(px, py).biome);
    markDirty();
    emit('plot', px, py);
    return { ok: true };
  };

  // ---------- research ----------------------------------------------------------------
  G.hasTech = (id) => !!(st && st.research.done.includes(id));
  G.startResearch = function (id) {
    const tx = LH.TECH.find((x) => x.id === id);
    if (G.hasTech(id) || !tx || (tx.stage || 0) > st.stage) return false;
    st.research.cur = id;
    return true;
  };

  // ---------- bus lines -------------------------------------------------------------------
  function roadNeighbours(b) {
    if (G.roadStop(b)) return [[b.x, b.y]]; // a kerb stop: the bus comes to its own tile
    const s = LH.DEFS[b.id].size, out = [];
    for (let k = 0; k < s; k++) for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + s], [b.x - 1, b.y + k], [b.x + s, b.y + k]]) { const o = G.at(x, y); if (o && LH.DEFS[o.id].road) out.push([x, y]); }
    return out;
  }
  function roadPath(a, b) {
    const starts = roadNeighbours(a), goals = new Set(roadNeighbours(b).map(([x, y]) => x + ',' + y));
    if (!starts.length || !goals.size) return null;
    const prev = new Map(), q = [];
    for (const [x, y] of starts) { prev.set(x + ',' + y, null); q.push([x, y]); }
    let n = 0;
    while (q.length && n++ < 6000) {
      const [x, y] = q.shift(), k = x + ',' + y;
      if (goals.has(k)) { const path = []; let c = k; while (c) { const [px, py] = c.split(',').map(Number); path.push([px, py]); c = prev.get(c); } return path.reverse(); }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, nk = nx + ',' + ny;
        if (prev.has(nk)) continue;
        const o = G.at(nx, ny);
        if (!o || !LH.DEFS[o.id].road) continue;
        prev.set(nk, k); q.push([nx, ny]);
      }
    }
    return null;
  }
  G.linePath = function (l) {
    if (l._path !== undefined && l._path !== null) return l._path;
    const stops = l.stops.map((u) => st.byUid.get(u)).filter(Boolean);
    let path = [];
    for (let i = 0; i < stops.length; i++) {
      const seg = roadPath(stops[i], stops[(i + 1) % stops.length]);
      if (!seg) { l._path = false; return false; }
      path = path.concat(seg);
    }
    l._path = path.length ? path : false;
    return l._path;
  };
  G.checkLine = function (uids) {
    for (let i = 0; i + 1 < uids.length; i++) if (!roadPath(st.byUid.get(uids[i]), st.byUid.get(uids[i + 1]))) return false;
    return true;
  };
  const LINE_COLS = ['#e2685a', '#5f97c9', '#e8b84a', '#7db37a', '#a283c9', '#e58fb0'];
  G.addLine = function (uids) {
    if (uids.length < 2 || !G.checkLine(uids)) return null;
    const first = st.byUid.get(uids[0]), kind = first && first.id === 'tramstop' ? 'tram' : 'bus';
    const l = { id: st.nextLine++, c: LINE_COLS[(st.nextLine - 2) % LINE_COLS.length], stops: uids.slice(), kind };
    st.lines.push(l);
    if (st.lines.length === 1) G.log('🚌', 'jLine');
    markDirty();
    emit('line', l);
    return l;
  };
  G.delLine = function (id) { st.lines = st.lines.filter((l) => l.id !== id); markDirty(); };
  G.validLines = () => st.lines.filter((l) => G.linePath(l));

  // ---------- simulation ---------------------------------------------------------
  function hasRoad(b) {
    if (G.roadStop(b)) return true;
    const s = LH.DEFS[b.id].size;
    for (let k = 0; k < s; k++) {
      for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + s], [b.x - 1, b.y + k], [b.x + s, b.y + k]]) {
        const o = G.at(x, y);
        if (o && LH.DEFS[o.id].road) return true;
      }
    }
    return false;
  }
  function activeFx() {
    const f = { shop: 1, all: 1, happy: 0, power: 1, growth: 1, rain: 0, farm: 1, beach: 1, waterUse: 1, waterStop: 0, tour: 1 };
    for (const e of st.events) {
      if (e.until <= st.simT) continue;
      const x = e.fx || {};
      if (x.shop) f.shop *= x.shop; if (x.all) f.all *= x.all; if (x.happy) f.happy += x.happy;
      if (x.power) f.power *= x.power; if (x.growth) f.growth *= x.growth; // x.rain ignored: there is no rain in the game
      if (x.farm) f.farm *= x.farm; if (x.beach) f.beach *= x.beach; if (x.waterUse) f.waterUse *= x.waterUse; if (x.waterStop) f.waterStop = 1; if (x.tour) f.tour *= x.tour;
    }
    const w = !st.demo && LH.WEATHER[st.weather.k];
    if (w) {
      const x = w.fx;
      if (x.happy) f.happy += x.happy; if (x.farm) f.farm *= x.farm; if (x.beach) f.beach *= x.beach; if (x.tour) f.tour *= x.tour;
    }
    // policies, traffic (city2.js / roads.js): { key: multiplier } and happy as a sum
    for (const fn of G.hooks.fx) { const x = fn(st); if (!x) continue; for (const k in x) { if (k === 'happy') f.happy += x[k]; else if (k in f && k !== 'rain' && k !== 'waterStop') f[k] *= x[k]; } }
    return f;
  }
  // ---------- weather: a new sky every few hours, picked by season; snow settles and melts ----------
  function updateWeather() {
    if (st.demo) return;
    const w = LH.WEATHER[st.weather.k] || {};
    if (w.snow) st.snow = Math.min(1, st.snow + (w.snow > 1 ? 1 / 45 : 1 / 110));
    else if (st.snow > 0) st.snow = Math.max(0, st.snow - (w.rain ? 1 / 60 : st.season === 3 ? 1 / 1500 : 1 / 150));
    if (st.simT < st.weather.until) return;
    // the sky comes from a queue made in advance, so the forecast is what really happens
    fillWeather();
    const q = st.wq.shift() || pickWeather(st.season || 0);
    const prev = st.weather.k;
    st.weather = { k: q.k, until: st.simT + q.d };
    fillWeather();
    if (q.k !== prev) { markDirty(); emit('weather', q.k, prev); }
  }
  function pickWeather(season) {
    const odds = LH.WEATHER_ODDS[season];
    let tot = 0; for (const k in odds) tot += odds[k];
    let r = Math.random() * tot, k = 'clear';
    for (const q in odds) { r -= odds[q]; if (r <= 0) { k = q; break; } }
    const wet = k !== 'clear' && k !== 'cloudy';
    return { k, d: Math.round(wet ? 110 + Math.random() * 170 : 160 + Math.random() * 260) };
  }
  // keep about three days of weather queued; each entry is picked with the season of the day it starts on
  const DAY_SIM = 720; // one game day in sim seconds (2 game minutes per second)
  function fillWeather() {
    if (!Array.isArray(st.wq)) st.wq = [];
    let at = Math.max(st.simT, st.weather.until);
    for (const q of st.wq) at += q.d;
    let n = 0;
    while (at - st.simT < DAY_SIM * 3.3 && n++ < 40) {
      const day = st.day + Math.floor((st.time / 2 + (at - st.simT)) / DAY_SIM);
      const q = pickWeather(seasonOf(day));
      st.wq.push(q); at += q.d;
    }
  }
  // [{ k, from, to }] in sim seconds from now, current weather first
  G.forecast = function () {
    if (!st) return [];
    fillWeather();
    const out = [{ k: st.weather.k, from: 0, to: Math.max(0, st.weather.until - st.simT) }];
    let at = out[0].to;
    for (const q of st.wq) { out.push({ k: q.k, from: at, to: at + q.d }); at += q.d; }
    return out;
  };
  G.DAY_SIM = DAY_SIM;
  G.weather = () => (st && LH.WEATHER[st.weather.k]) || LH.WEATHER.clear;
  function biomeAt(b) { return LH.world.getPlot(Math.floor(b.x / 12), Math.floor(b.y / 12)).biome; }
  function dist(a, sa, b, sb) { return Math.hypot(a.x + sa / 2 - (b.x + sb / 2), a.y + sa / 2 - (b.y + sb / 2)); }
  function seasonOf(day) { const fx = st && rules().season; if (fx != null) return fx; return Math.floor((Math.max(1, day) - 1) / LH.SEASON_DAYS) % 4; }
  G.seasonOf = seasonOf;

  const HOME_NEEDS = (stage) => ({ school: stage >= 1, health: stage >= 2, safety: stage >= 1, shops: stage >= 1 });
  function homeHappiness(h, hs, ctx) {
    // returns [value, parts]
    let nat = 0, svcMax = {}, pol = 0, shop = false;
    // with a source grid only the sources that can reach this home's centre are checked (same result, far fewer distance tests)
    const cand = ctx.grid ? ctx.grid.get(Math.floor((h.x + hs / 2) / SRC_CELL) + ',' + Math.floor((h.y + hs / 2) / SRC_CELL)) || NONE : ctx.sources;
    for (const s of cand) {
      if (s.b === h) continue;
      const d = dist(h, hs, s.b, s.size);
      if (s.hap && d <= s.hap.r + s.size / 2) {
        if (s.svc) svcMax[s.svc] = Math.max(svcMax[s.svc] || 0, s.hap.v);
        else nat += s.hap.v;
      }
      if (s.pol && d <= s.pol.r + s.size / 2) pol += s.pol.v;
      if (s.shop && d <= 6) shop = true;
    }
    for (const s of ctx.svcOnly) {
      if (s.svc && !svcMax[s.svc] && dist(h, hs, s.b, s.size) <= 6) svcMax[s.svc] = 3;
    }
    nat = Math.min(18, nat);
    pol = Math.max(-10, Math.min(35, pol));
    let svc = 0; for (const k in svcMax) svc += svcMax[k];
    if (ctx.lineHomes && ctx.lineHomes.has(h.uid)) svc += ctx.tramHomes && ctx.tramHomes.has(h.uid) ? 8 : 5;
    svc = Math.min(32, svc);
    const need = HOME_NEEDS(st.stage);
    let miss = 0;
    const mSch = need.school && !svcMax.school ? 4 : 0, mHea = need.health && !svcMax.health ? 5 : 0, mSaf = need.safety && !svcMax.police && !svcMax.fire ? 3 : 0;
    miss = mSch + mHea + mSaf;
    const shopV = shop ? 5 : need.shops ? -3 : 0;
    let bio = { forest: 5, lake: 4, coast: 3, ocean: 4, hills: 1, meadow: 0 }[biomeAt(h)] || 0;
    if (h.reqUntil && h.reqUntil > st.simT) bio += 6;
    let set = 0;
    if (ctx.setHap) for (const z of ctx.setHap) if (Math.hypot(h.x + hs / 2 - z.x, h.y + hs / 2 - z.y) <= z.r) set += z.v;
    set = Math.min(8, set);
    const v = 48 + nat + svc - pol + shopV - miss + bio + set + ctx.globalAdj;
    return [Math.max(0, Math.min(100, v)), { nat, svc, pol, shopV, miss, bio, set, mSch, mHea, mSaf, noShop: !shop && need.shops ? 1 : 0 }];
  }
  // spatial buckets for happiness sources: each source is listed in every cell its reach (hap, pollution or shop radius) can touch
  const SRC_CELL = 8, NONE = [];
  function sourceGrid(sources) {
    const grid = new Map();
    for (const s of sources) {
      const reach = Math.max(s.hap ? s.hap.r : 0, s.pol ? s.pol.r : 0, s.shop ? 6 - s.size / 2 : 0) + s.size / 2;
      const cx = s.b.x + s.size / 2, cy = s.b.y + s.size / 2;
      const x0 = Math.floor((cx - reach) / SRC_CELL), x1 = Math.floor((cx + reach) / SRC_CELL), y0 = Math.floor((cy - reach) / SRC_CELL), y1 = Math.floor((cy + reach) / SRC_CELL);
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const k = gx + ',' + gy; const l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]); }
    }
    return grid;
  }
  function sourceOf(b, def, L) {
    let pol = L.pol;
    if (def.polFn) pol = def.polFn(b, pol); // e.g. a landfill smells more as it fills
    if (pol && def.cat === 'industry' && G.hasTech('quiet')) pol = { r: pol.r, v: pol.v * 0.6 };
    return { b, size: def.size, hap: L.hap, pol, svc: def.svc, shop: def.cat === 'shops' };
  }

  const ECO = 0.6;
  const INC_K = 0.65; // v8: money came too easily (about 10,000 gold in the first 10 minutes)
  function step(silent) {
    const fx = (st.fx = activeFx());
    const sea = LH.SEASONS[st.season];
    const sIdx = st.season;
    let pwS = 0, waS = 0, pwU = 0, waU = 0, rp = 0;
    const homes = [], sources = [], svcOnly = [], earners = [], procs = [], stops = [];
    const raw = {}, perk = { farm: 1, happy: 0, shop: 1, tour: 1 };
    let hall = false, uni = false, port = false, upk = 0, attraction = 0, beds = 0;
    for (const b of st.blist) {
      const def = LH.DEFS[b.id], L = def.lv[b.lv || 0];
      if (!live(b)) { b.warn = null; continue; }
      if (dirty) b.road = LH.needsRoad(def) ? hasRoad(b) : true;
      if (def.tab === 'landmark' && def.perk) { const p = def.perk; if (p.farm) perk.farm *= p.farm; if (p.happy) perk.happy += p.happy; if (p.shop) perk.shop *= p.shop; if (p.tour) perk.tour *= p.tour; }
      const bio = (def.id === 'windmill' || def.id === 'pump' || def.id === 'hotel' || def.id === 'cafe' || def.id === 'farm' || def.id === 'vineyard' || def.id === 'sawmill' || def.onWater || def.cat === 'homes') ? biomeAt(b) : null;
      if (L.pwS) pwS += L.pwS * (def.id === 'windmill' && bio === 'hills' ? 1.5 : 1) * (def.id === 'solar' && G.hasTech('solar') ? 1.3 : 1);
      if (L.waS) waS += L.waS * (def.id === 'pump' && bio === 'lake' ? 1.5 : 1);
      upk += L.upk || 0;
      if (b.road) { pwU += L.pw || 0; waU += L.wa || 0; }
      if (def.cat === 'homes') homes.push(b);
      if (b.road || !LH.needsRoad(def)) {
        if (L.hap || L.pol || def.polFn || def.cat === 'shops') sources.push(sourceOf(b, def, L));
        if (def.svc && !L.hap) svcOnly.push({ b, size: def.size, svc: def.svc });
        if (def.svc === 'hall') hall = true;
        if (def.svc === 'uni') uni = true;
        if (def.port) port = true;
        if (L.inc) earners.push({ b, def, L, bio });
        if (def.proc) procs.push({ b, def, L });
        if (def.goods) raw[def.goods.k] = (raw[def.goods.k] || 0) + def.goods.n * (def.goods.fn ? def.goods.fn(b) : 1) * (1 + 0.5 * (b.lv || 0)) * (def.season ? def.season[sIdx] : 1) * fx.farm;
        if (def.rp) rp += def.rp;
        if (def.tour) attraction += def.tour * (1 + 0.3 * (b.lv || 0));
        const bd = L.beds || def.beds; if (bd) beds += bd;
        if (def.id === 'busstop') stops.push(b);
      }
    }
    // neighbourhood sets
    if (dirty || !st._sets) st._sets = computeSets();
    const setInc = new Map(), setHap = [];
    for (const si of st._sets) {
      const sd = LH.SETS.find((x) => x.id === si.id), bn = sd.bonus;
      if (bn.inc) for (const u of si.uids) setInc.set(u, (setInc.get(u) || 1) * (1 + bn.inc));
      if (bn.hap) setHap.push({ x: si.x, y: si.y, r: sd.r + 1, v: bn.hap });
      if (bn.tour) attraction += bn.tour;
      if (bn.rp) rp += bn.rp;
    }
    pwS *= fx.power * (G.hasTech('power2') ? 1.15 : 1);
    upk *= G.hasTech('upkeep') ? 0.85 : 1;
    rp *= G.hasTech('research2') ? 1.25 : 1;
    if (G.hasTech('desal')) waS *= 1.25;
    if (rules().water) waS *= rules().water;
    pwU *= (sea.pwUse || 1) * (G.hasTech('grid') ? 0.85 : 1);
    waU *= fx.waterUse;
    const pr = pwU ? Math.min(1, pwS / pwU) : 1, wr = waU ? Math.min(1, waS / waU) : 1;
    const res = Math.min(pr, wr);
    // bus line coverage
    // trams (tram stops) reach further and count for more than buses
    const lineHomes = new Set(), tramHomes = new Set();
    const valid = st.lines.filter((l) => G.linePath(l));
    if (valid.length) {
      const rr = 4 + (G.hasTech('transit') ? 2 : 0);
      const lineStops = new Set(), tramStops = new Set(); valid.forEach((l) => l.stops.forEach((u) => (l.kind === 'tram' ? tramStops : lineStops).add(u)));
      for (const h of homes) {
        for (const u of tramStops) { const sb = st.byUid.get(u); if (sb && dist(h, 1, sb, 1) <= rr + 2) { tramHomes.add(h.uid); lineHomes.add(h.uid); break; } }
        if (lineHomes.has(h.uid)) continue;
        for (const u of lineStops) { const sb = st.byUid.get(u); if (sb && dist(h, 1, sb, 1) <= rr) { lineHomes.add(h.uid); break; } }
      }
    }
    // employment from last tick
    let jobs = 0;
    for (const e of earners) jobs += e.L.jobs || 0;
    for (const p of procs) jobs += p.L.jobs || 0;
    for (const b of st.blist) { const def = LH.DEFS[b.id], L = def.lv[b.lv || 0]; if (live(b) && b.road && def.svc && L.jobs) jobs += L.jobs; }
    const workers = st.pop * 0.5;
    const staffing = jobs ? Math.min(1, workers / jobs) : 1;
    const unemp = workers > jobs && st.pop > 40 ? (workers - jobs) / workers : 0;
    const taxAdj = (1 - st.tax) * 25;
    const shortAdj = -((1 - pr) * 22 + (1 - wr) * 22);
    const seasonAdj = sea.happy + perk.happy + (G.hasTech('greenroof') ? 2 : 0) + (G.hasTech('happy2') ? 3 : 0) + G.levelPerks().happy;
    // policies, traffic (city2.js / roads.js): [{ k: label, v: points }]
    const xHap = []; for (const fn of hooks.hap) { const r = fn(st); if (r && r.v) xHap.push(r); }
    const globalAdj = taxAdj + shortAdj - unemp * 16 + fx.happy + (hall ? 5 : 0) + seasonAdj + xHap.reduce((a, r) => a + r.v, 0);
    const ctx = { sources, svcOnly, globalAdj, lineHomes, tramHomes, setHap, grid: sourceGrid(sources) };
    let cap = 0, hsum = 0, wsum = 0;
    const agg = { nat: 0, svc: 0, pol: 0, shopV: 0, miss: 0, bio: 0, set: 0, mSch: 0, mHea: 0, mSaf: 0, noShop: 0 };
    for (const h of homes) {
      const def = LH.DEFS[h.id], L = def.lv[h.lv || 0];
      if (!h.road) { h.warn = 'road'; h.happy = 0; continue; }
      h.warn = pr < 1 && LH.world.hash(h.uid, 1, 2) > pr ? 'power' : wr < 1 && LH.world.hash(h.uid, 3, 4) > wr ? 'water' : null;
      const [hv, parts] = homeHappiness(h, def.size, ctx);
      h.happy = hv;
      const c = L.pop * (0.5 + 0.5 * res) * (def.id === 'villa' && biomeAt(h) === 'coast' ? 1.3 : 1) * (def.id === 'chalet' && biomeAt(h) === 'hills' ? 1.2 : 1);
      cap += c; hsum += hv * c; wsum += c;
      for (const k in agg) agg[k] += parts[k] * c;
    }
    for (const b of st.blist) {
      const def = LH.DEFS[b.id];
      if (def.cat === 'homes' || !live(b)) continue;
      if (!LH.needsRoad(def)) { b.warn = null; continue; }
      b.warn = !b.road ? 'road' : pr < 1 && LH.world.hash(b.uid, 1, 2) > pr && def.lv[b.lv || 0].pw ? 'power' : wr < 1 && LH.world.hash(b.uid, 3, 4) > wr && def.lv[b.lv || 0].wa ? 'water' : null;
    }
    const happy = wsum ? hsum / wsum : Math.max(0, Math.min(100, 60 + globalAdj));
    if (wsum) for (const k in agg) agg[k] /= wsum;
    st.happy = happy;
    const target = cap * (0.45 + 0.55 * (happy / 100));
    const diff = target - st.pop;
    if (!silent) st.pop += diff > 0 ? Math.max(0.25, diff * 0.03 * fx.growth * (G.hasTech('growth') ? 1.3 : 1)) : diff * 0.08;
    st.pop = Math.max(0, st.pop);
    // economy (per minute)
    // INC_K scales every income stream (taxes, shops, industry, exports, tourism) the same way; upkeep stays
    const lvInc = G.levelPerks().inc * INC_K;
    const taxInc = st.pop * 1.6 * st.tax * (hall ? 1.1 : 1) * fx.all * (G.hasTech('tax') ? 1.1 : 1) * (G.hasTech('tax2') ? 1.1 : 1) * lvInc;
    let shopInc = 0, indInc = 0;
    const hm = 0.6 + 0.6 * (happy / 100);
    for (const e of earners) {
      let v = e.L.inc * staffing * (setInc.get(e.b.uid) || 1);
      if (e.def.near) v *= G.nearMult(e.b, e.def);
      for (const f of hooks.earn) v *= f(e) || 1;
      const sm = e.def.season ? e.def.season[sIdx] : 1;
      if (e.def.onWater && fx.waterStop) { e.b.inc = 0; continue; }
      if (e.def.cat === 'shops') {
        v *= ECO * (0.4 + 0.6 * pr) * hm * fx.shop * fx.all * sm * perk.shop * lvInc * (G.hasTech('shops2') ? 1.1 : 1);
        if ((e.def.id === 'hotel' || e.def.id === 'cafe') && e.bio === 'coast') v *= 1.4;
        if (e.def.id === 'office' && uni) v *= 1.15;
        if (e.def.onWater && (e.bio === 'ocean' || e.bio === 'coast')) v *= 1.25;
        if (e.def.tab === 'water' || e.def.onSand) v *= fx.beach;
        shopInc += v; e.b.inc = v;
      } else {
        v *= ECO * (e.L.pw ? 0.3 + 0.7 * pr : 1) * fx.all * sm * lvInc * (G.hasTech('industry2') ? 1.12 : 1);
        if (e.def.id === 'farm' && e.bio === 'meadow') v *= 1.25;
        if (e.def.id === 'farm' || e.def.id === 'vineyard') v *= perk.farm * fx.farm;
        if (e.def.id === 'vineyard' && e.bio === 'hills') v *= 1.3;
        if (e.def.id === 'sawmill' && e.bio === 'forest') v *= 1.3;
        if (e.def.onWater && (e.bio === 'ocean' || e.bio === 'coast')) v *= 1.25;
        indInc += v; e.b.inc = v;
      }
    }
    // production chains: raw goods are processed up to capacity, then exported
    const chains = [];
    const exportMult = ECO * (port ? 1 : 0.5) * (G.hasTech('logistics') ? 1.2 : 1) * (G.hasTech('export2') ? 1.15 : 1) * lvInc;
    const mk = G.market();
    let exported = 0;
    const byIn = {};
    for (const p of procs) { (byIn[p.def.proc.in] = byIn[p.def.proc.in] || []).push(p); }
    for (const k in byIn) {
      const list = byIn[k];
      const capTot = list.reduce((s, p) => s + (p.L.cap || p.def.proc.cap) * staffing * (p.L.pw ? 0.3 + 0.7 * pr : 1), 0);
      const have = raw[k] || 0, used = Math.min(have, capTot);
      const pdef = list[0].def.proc;
      let inc = 0;
      for (const p of list) {
        const c = (p.L.cap || pdef.cap) * staffing * (p.L.pw ? 0.3 + 0.7 * pr : 1);
        const share = capTot ? (used * c) / capTot : 0;
        const v = share * pdef.price * exportMult * fx.all * (setInc.get(p.b.uid) || 1) * (pdef.out === mk.good ? mk.mult : 1);
        p.b.inc = v; inc += v;
      }
      indInc += inc; exported += used;
      chains.push({ in: k, out: pdef.out, raw: have, cap: capTot, used, inc });
    }
    for (const k in raw) {
      if (byIn[k]) continue;
      // goods sold as they come (honey): no processing building needed
      const sell = LH.GOODS[k] && LH.GOODS[k].sell;
      const inc = sell ? raw[k] * sell * exportMult * fx.all * (k === mk.good ? mk.mult : 1) : 0;
      if (sell) { indInc += inc; exported += raw[k]; }
      chains.push({ in: k, out: sell ? k : null, raw: raw[k], cap: sell ? raw[k] : 0, used: sell ? raw[k] : 0, inc });
    }
    // tourism
    const tourMult = sea.tour * perk.tour * (G.hasTech('tourism') ? 1.2 : 1) * (G.hasTech('tour2') ? 1.2 : 1) * (0.5 + happy / 200) * fx.tour;
    const tourists = Math.round(attraction * 1.6 * tourMult);
    const stay = Math.min(tourists, beds);
    const tourInc = (stay * 2.2 + (tourists - stay) * 0.7) * fx.all * lvInc;
    // policies (city2.js) and other running costs per minute
    let xUpk = 0; for (const fn of hooks.upk) xUpk += fn(st) || 0;
    upk += xUpk;
    // bank interest, stock exchange (places.js): [{ k: label, v: gold per minute }]
    const xInc = []; for (const fn of hooks.inc) { const r = fn(st); if (r && r.v) xInc.push(r); }
    const xIncSum = xInc.reduce((a, r) => a + r.v, 0);
    const net = taxInc + shopInc + indInc + tourInc + xIncSum - upk;
    st.econ = { taxInc, shopInc, indInc, tourInc, upk, net, pwS, pwU, waS, waU, pr, wr, jobs, workers, unemp, cap, staffing, agg, taxAdj, shortAdj, unempAdj: -unemp * 16, evAdj: fx.happy, hall, xUpk, xHap, xInc,
      seasonAdj, chains, port, exported, exportMult, tourists, beds, attraction, rp, lines: valid.length, lineHomes: lineHomes.size, tramHomes: tramHomes.size };
    if (!silent) {
      st.gold += net / 60;
      st.stats.earned += Math.max(0, taxInc + shopInc + indInc + tourInc + Math.max(0, xIncSum)) / 60;
      // research points
      st.research.pts += rp / 60;
      const cur = st.research.cur && LH.TECH.find((x) => x.id === st.research.cur);
      if (cur && st.research.pts >= cur.cost) {
        st.research.pts -= cur.cost; st.research.done.push(cur.id); st.research.cur = null; G.log('🔬', 'jResearch', cur.id); G.addXP(40 + cur.cost / 20);
        dirty = true; emit('research', cur);
      }
    }
    dirty = false;
  }

  // ---------- events -------------------------------------------------------------
  function maybeEvent() {
    if (st.simT < st.nextEvent || st.pending) return;
    st.nextEvent = st.simT + 170 + Math.random() * 200;
    const active = new Set(st.events.filter((e) => e.until > st.simT).map((e) => e.id));
    const pool = LH.EVENTS.filter((e) => e.id !== 'rain' && st.pop >= e.minPop && !active.has(e.id) && (e.id !== 'storm' || st.blist.some((b) => LH.DEFS[b.id].onWater)) && (e.id !== 'heatwave' || st.season === 1) && (!e.need || e.need(st)));
    if (!pool.length) return;
    const ev = pool[Math.floor(Math.random() * pool.length)];
    st.stats.events++;
    if (ev.gift) { st.gold += ev.gift; emit('event', ev, { gift: ev.gift }); return; }
    if (ev.choice) { emit('event', ev, { choice: true }); return; }
    if (ev.opts) { emit('event', ev, { opts: true }); return; }
    st.events.push({ id: ev.id, until: st.simT + ev.dur, fx: ev.fx });
    emit('event', ev, {});
  }
  // gold amounts in two-way events grow with the city
  G.evScale = () => [1, 1.6, 2.6, 4, 6, 9, 13, 18][Math.min(7, st.stage || 0)];
  G.optGold = (o) => Math.round(((o.gold || 0) * (o.flat ? 1 : G.evScale())) / 10) * 10;
  // answer a two-way event (`opts`): returns { ok, gold, risk } (risk: the event that struck after a gamble)
  G.answerOpt = function (id, i) {
    const ev = LH.EVENTS.find((e) => e.id === id);
    const o = ev && ev.opts && ev.opts[i];
    if (!o) return { ok: false };
    const g = G.optGold(o);
    if (g < 0 && st.gold < -g) return { ok: false, poor: true };
    st.gold += g;
    if (g > 0) st.stats.earned += g;
    if (o.fx) st.events.push({ id: ev.id, until: st.simT + (o.dur || 120), fx: o.fx });
    if (o.xp) G.addXP(o.xp);
    let risk = null;
    if (o.risk && Math.random() < o.risk.p) {
      const r = LH.EVENTS.find((e) => e.id === o.risk.ev);
      if (r) { st.events = st.events.filter((e) => e.id !== r.id || e.until <= st.simT); st.events.push({ id: r.id, until: st.simT + r.dur, fx: r.fx }); risk = r; }
    }
    markDirty();
    return { ok: true, gold: g, risk };
  };
  G.answerEvent = function (id, yes) {
    const ev = LH.EVENTS.find((e) => e.id === id);
    if (!ev || !ev.choice || !yes) return;
    st.gold += ev.choice.gold;
    st.events.push({ id: ev.id, until: st.simT + ev.choice.dur, fx: ev.choice.fx });
  };
  G.fixEvent = function (id) {
    const ev = LH.EVENTS.find((e) => e.id === id);
    const e = st.events.find((x) => x.id === id && x.until > st.simT);
    if (!ev || !e || st.gold < ev.fix) return false;
    st.gold -= ev.fix; e.until = st.simT;
    return true;
  };
  G.activeEvents = () => st.events.filter((e) => e.until > st.simT).map((e) => ({ e, ev: LH.EVENTS.find((x) => x.id === e.id), left: e.until - st.simT }));

  // wildfire: a tree catches fire; a fire station nearby puts it out, otherwise a few trees burn (never buildings)
  function maybeFire() {
    if (st.pop < 60 || st.simT < st.fireNext || st.fires.length || (st.fx && st.fx.rain) || st.season === 3) return;
    st.fireNext = st.simT + 500 + Math.random() * 500;
    const homes = st.blist.filter((b) => live(b) && LH.DEFS[b.id].cat === 'homes');
    if (!homes.length) return;
    for (let tries = 0; tries < 40; tries++) {
      const h = homes[Math.floor(Math.random() * homes.length)];
      const x = h.x + Math.floor(Math.random() * 13) - 6, y = h.y + Math.floor(Math.random() * 13) - 6;
      const t = LH.world.tile(x, y);
      if (!t.nat || t.nat === 4 || st.cleared.has(x + ',' + y) || !LH.world.unlockedAt(x, y) || G.at(x, y)) continue;
      const station = st.blist.find((b) => b.id === 'fire' && live(b) && b.road && Math.hypot(b.x - x, b.y - y) <= 11);
      st.fires.push({ x, y, t0: st.simT, until: st.simT + (station ? 14 + Math.hypot(station.x - x, station.y - y) * 0.9 : 26), saved: !!station, sx: station ? station.x : null, sy: station ? station.y : null });
      emit('fire', st.fires[st.fires.length - 1]);
      return;
    }
  }
  // volunteers put a fire out by hand (when no fire station is in reach)
  G.douseCost = () => 40 + 20 * st.stage;
  G.douseFire = function (f) {
    if (!f || f.saved || st.fires.indexOf(f) < 0) return { ok: false };
    const c = G.douseCost();
    if (st.gold < c) return { ok: false, reason: 'tooPoor' };
    st.gold -= c; f.saved = true; f.byHand = true; f.until = Math.min(f.until, st.simT + 5);
    G.addXP(4);
    return { ok: true, cost: c };
  };
  G.fireStationNear = (x, y) => st.blist.find((b) => b.id === 'fire' && live(b) && b.road && Math.hypot(b.x - x, b.y - y) <= 11) || null;
  function updateFires() {
    for (let i = st.fires.length - 1; i >= 0; i--) {
      const f = st.fires[i];
      if (st.simT < f.until) continue;
      st.fires.splice(i, 1);
      if (!f.saved) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = f.x + dx, y = f.y + dy, t = LH.world.tile(x, y);
          if (t.nat && t.nat !== 4 && !G.at(x, y) && (Math.abs(dx) + Math.abs(dy) < 2 || Math.random() < 0.5)) st.cleared.add(x + ',' + y);
        }
      }
      emit('fireEnd', f);
    }
  }

  // ---------- citizen requests ----------------------------------------------------------
  function reqSatisfied(h, tpl) {
    const hs = LH.DEFS[h.id].size;
    for (const b of st.blist) {
      if (b === h || !live(b)) continue;
      const d = LH.DEFS[b.id];
      const hit = (tpl.ids && tpl.ids.includes(b.id)) || (tpl.cats && tpl.cats.includes(d.cat)) || (tpl.svc && d.svc && tpl.svc.includes(d.svc)) || (tpl.tabs && tpl.tabs.includes(d.tab));
      if (hit && dist(h, hs, b, d.size) <= tpl.r + d.size / 2) return true;
    }
    return false;
  }
  function updateRequests() {
    // fulfil / expire
    for (let i = st.requests.length - 1; i >= 0; i--) {
      const r = st.requests[i], h = st.byUid.get(r.uid), tpl = LH.REQUESTS.find((x) => x.id === r.id);
      if (!h || !tpl || r.until < st.simT) { st.requests.splice(i, 1); continue; }
      if (reqSatisfied(h, tpl)) {
        st.requests.splice(i, 1);
        const gold = 60 + 70 * st.stage;
        st.gold += gold; st.stats.requests++;
        G.addXP(8);
        h.reqUntil = st.simT + 300;
        markDirty();
        emit('request', { r, tpl, h, gold });
      }
    }
    if (st.simT < st.reqNext) return;
    st.reqNext = st.simT + 70 + Math.random() * 80;
    if (st.requests.length >= Math.min(3, 1 + st.stage)) return;
    const homes = st.blist.filter((b) => live(b) && LH.DEFS[b.id].cat === 'homes' && b.road !== false && !st.requests.some((r) => r.uid === b.uid));
    if (!homes.length) return;
    for (let tries = 0; tries < 6; tries++) {
      const h = homes[Math.floor(Math.random() * homes.length)];
      const bio = biomeAt(h);
      const opts = LH.REQUESTS.filter((tp) => tp.stage <= st.stage && (!tp.biome || tp.biome.includes(bio)) && !reqSatisfied(h, tp));
      if (!opts.length) continue;
      const tpl = opts[Math.floor(Math.random() * opts.length)];
      const r = { uid: h.uid, id: tpl.id, t0: st.simT, until: st.simT + 600 };
      st.requests.push(r);
      emit('newRequest', r);
      return;
    }
  }

  // ---------- story ---------------------------------------------------------------------
  G.storyChapter = function () {
    const ch = LH.STORY[st.story.i];
    if (!ch || ch.stage > st.stage) return null;
    return ch;
  };
  G.storyReady = function () { const ch = G.storyChapter(); if (!ch) return false; const [a, b] = G.progress(ch.g); return a >= b; };
  G.storyClaim = function () {
    if (!G.storyReady()) return null;
    const ch = G.storyChapter();
    st.gold += ch.reward.gold || 0;
    st.story.i++; st.story.shown = false;
    G.addXP(40 + 20 * (ch.stage || 0));
    G.save();
    return ch.reward;
  };
  function updateStory() {
    const ch = G.storyChapter();
    if (ch && !st.story.shown && !st.demo) { st.story.shown = true; emit('story', ch); }
  }

  // ---------- daily & weekly tasks -------------------------------------------------------
  const dkey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const weekKey = (d) => 'W' + Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7);
  function counter(t) {
    const s = st.stats;
    return { built: s.built, earned: s.earned, planted: s.planted, upgrades: s.upgrades, requests: s.requests, roadsBuilt: s.roadsBuilt, claims: s.claims, finds: s.finds || 0, wishes: s.wishes || 0 }[t] || 0;
  }
  // tasks for a day (or week): a proper 32-bit hash per pick (a plain LCG in doubles lost its low bits and gave
  // nearly the same list every day), and yesterday's kinds are skipped while there are others to pick from
  function makeTasks(seedStr, n, mult, avoid) {
    let h = 2166136261;
    for (const c of seedStr) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const rnd = () => { h = (h + 0x6d2b79f5) >>> 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const all = LH.DAILY.slice(), fresh = all.filter((tp) => !(avoid || []).includes(tp.t));
    const pool = fresh.length >= n ? fresh : all, out = [];
    while (out.length < n && pool.length) {
      const tp = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      const goal = Math.max(1, Math.round(tp.n(st.stage) * mult));
      out.push({ t: tp.t, n: goal, base: counter(tp.t), done: false, gold: Math.round((80 + 60 * st.stage) * mult * (tp.t === 'earned' ? 1.2 : 1) / 10) * 10 });
    }
    return out;
  }
  function updateDaily() {
    if (st.demo) return;
    const now = new Date(), today = dkey(now), wk = weekKey(now);
    if (!st.daily) st.daily = { date: null, week: null, tasks: [], wtasks: [], streak: 0, last: null };
    const d = st.daily;
    if (d.date !== today) {
      const y = new Date(now.getTime() - 864e5);
      d.streak = d.last === dkey(y) ? d.streak + 1 : 1;
      d.last = today; d.date = today;
      d.tasks = makeTasks(today, 3, 1, (d.tasks || []).map((x) => x.t));
      d.login = Math.round(100 * Math.min(7, d.streak) * (1 + st.stage * 0.6) / 10) * 10;
      emit('newDay', d);
    }
    if (d.week !== wk) { d.week = wk; d.wtasks = makeTasks(wk + 'w', 2, 5, (d.wtasks || []).map((x) => x.t)); }
  }
  // when the next day and the next week begin (real calendar, local midnight; weeks start on Monday)
  G.dailyReset = function () {
    const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const wd = (now.getDay() + 6) % 7, wkEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7 - wd);
    return { day: mid - now, week: wkEnd - now };
  };
  G.taskProgress = (task) => [Math.max(0, Math.floor(counter(task.t) - task.base)), task.n];
  G.claimTask = function (weekly, i) {
    const d = st.daily; if (!d) return 0;
    const task = (weekly ? d.wtasks : d.tasks)[i];
    if (!task || task.done) return 0;
    const [a, b] = G.taskProgress(task);
    if (a < b) return 0;
    task.done = true; st.gold += task.gold;
    G.addXP(weekly ? 60 : 15);
    return task.gold;
  };
  G.claimLogin = function () { const d = st.daily; if (!d || !d.login) return 0; const g = d.login; d.login = 0; st.gold += g; return g; };

  // ---------- missions & achievements ------------------------------------------------
  function maxLevel(id) { let m = 0; for (const b of st.blist) if (b.id === id && live(b)) m = Math.max(m, (b.lv || 0) + 1); return m; }
  G.albumTotal = () => LH.DEF_LIST.filter((d) => !d.tool && !d.unlockHidden).length;
  G.progress = function (g) {
    const c = st.counts;
    switch (g.t) {
      case 'count': return [c[g.of || g.id] || 0, g.n];
      case 'countAny': return [g.ids.reduce((s, i) => s + (c[i] || 0), 0), g.n];
      case 'countAll': return [g.ids.filter((i) => c[i] > 0).length, g.ids.length];
      case 'pop': return [Math.floor(st.pop), g.n];
      case 'happy': return [st.pop >= (g.minPop || 0) ? Math.round(st.happy) : 0, g.n];
      case 'income': return [Math.max(0, Math.round(st.econ.net || 0)), g.n];
      case 'earned': return [Math.floor(st.stats.earned), g.n];
      case 'plots': return [st.plots.size, g.n];
      case 'upgrades': return [st.stats.upgrades, g.n];
      case 'level': return [maxLevel(g.of || g.id), g.n];
      case 'roads': return [LH.DEF_LIST.reduce((a, d) => a + (d.road && d.id !== 'parking' ? c[d.id] || 0 : 0), 0), g.n]; // every kind of road tile: avenues, junctions, tunnels too
      case 'nature': return [st.catCounts.nature || 0, g.n];
      case 'gold': return [Math.floor(st.gold), g.n];
      case 'biome': return [st.stats.biomes.has(g.b) ? 1 : 0, 1];
      case 'biomesAll': return [st.stats.biomes.size, 6];
      case 'tab': return [st.blist.filter((b) => live(b) && LH.DEFS[b.id].tab === g.tab).length, g.n];
      case 'power': return [Math.round(st.econ.pwS || 0), g.n];
      case 'events': return [st.stats.events, g.n];
      case 'days': return [st.day, g.n];
      case 'stage': return [st.stage, g.n];
      case 'buildings': return [st.blist.filter((b) => LH.DEFS[b.id].cat !== 'roads').length, g.n];
      case 'requests': return [st.stats.requests, g.n];
      case 'research': return [st.research.done.length, g.n];
      case 'lines': return [st.econ.lines || 0, g.n];
      case 'tourists': return [st.econ.tourists || 0, g.n];
      case 'exports': return [Math.floor(st.econ.exported || 0), g.n];
      case 'terra': return [st.stats.terra, g.n];
      case 'album': return [Math.floor((st.album.size / G.albumTotal()) * 100), g.n];
      case 'streak': return [st.daily ? st.daily.streak : 0, g.n];
      case 'seasons': return [st.stats.seasons.size, g.n];
      case 'finds': return [st.stats.finds || 0, g.n];
      case 'festivals': return [st.stats.festivals || 0, g.n];
      case 'wishes': return [st.stats.wishes || 0, g.n];
      case 'sets': return [st.setSeen.length, g.n];
      case 'lvl': return [st.lvl || 1, g.n];
    }
    return [0, 1];
  };
  function checkGoals() {
    for (const m of LH.MISSIONS) {
      if (m.stage > st.stage || st.missions[m.id]) continue;
      const [a, b] = G.progress(m);
      if (a >= b) { st.missions[m.id] = 1; emit('mission', m); }
    }
    for (const a of LH.ACHIEVEMENTS) {
      if (st.ach[a.id]) continue;
      const [x, y] = G.progress(a);
      if (x >= y) { st.ach[a.id] = 1; emit('achievement', a); }
    }
    const sc = scen();
    if (sc.goal && !st.won && !st.demo && !(st.x && st.x.failed)) {
      const [a, b] = G.progress(sc.goal);
      if (a >= b) { st.won = true; const m = G.meta(); m.won[sc.id] = true; G.saveMeta(); G.log('🏆', 'jScenario', sc.id); emit('scenarioWon', sc); }
    }
  }
  G.claim = function (kind, id) {
    const list = kind === 'ach' ? LH.ACHIEVEMENTS : LH.MISSIONS;
    const store = kind === 'ach' ? st.ach : st.missions;
    const g = list.find((x) => x.id === id);
    if (!g || store[id] !== 1 || st.demo || !slot) return null; // nothing to claim into without a live save
    store[id] = 2;
    st.stats.claims++;
    G.addXP(kind === 'ach' ? 40 : 20 + 15 * (g.stage || 0));
    if (g.reward.gold) st.gold += g.reward.gold;
    if (g.reward.unlock) st.unlocks.add(g.reward.unlock);
    G.save();
    return g.reward;
  };
  G.unclaimed = function () {
    let n = 0;
    for (const k in st.missions) if (st.missions[k] === 1) n++;
    for (const k in st.ach) if (st.ach[k] === 1) n++;
    if (G.storyReady()) n++;
    if (st.daily) { for (const tk of st.daily.tasks.concat(st.daily.wtasks)) if (!tk.done && G.taskProgress(tk)[0] >= tk.n) n++; if (st.daily.login) n++; }
    return n;
  };
  G.stageReq = function () {
    if (st.stage >= LH.STAGES.length - 1) return null;
    const next = LH.STAGES[st.stage + 1];
    const req = LH.MISSIONS.filter((m) => m.stage === st.stage && m.req);
    const left = req.filter((m) => !st.missions[m.id]).length;
    return { next, popOk: st.pop >= next.pop, pop: Math.floor(st.pop), need: next.pop, left, total: req.length, ready: st.pop >= next.pop && left === 0 };
  };
  G.promote = function () {
    const r = G.stageReq();
    if (!r || !r.ready) return null;
    st.stage++;
    G.log('⭐', 'jStage', st.stage);
    G.addXP(100 * st.stage);
    G.save();
    return LH.DEF_LIST.filter((d) => d.stage === st.stage && !d.unlock && !d.iap && !G.banned(d));
  };
  G.currentMission = function () {
    // first unfinished key mission, else any unfinished
    const mine = LH.MISSIONS.filter((m) => m.stage === st.stage);
    return mine.find((m) => m.req && !st.missions[m.id]) || mine.find((m) => !st.missions[m.id]) || null;
  };

  // ---------- overlay fields --------------------------------------------------------
  G.fieldAt = function (kind, x, y) {
    const key = kind + x + ',' + y;
    if (fieldCache.has(key)) return fieldCache.get(key);
    let v = 0;
    const probe = { x, y, uid: -1 };
    if (kind === 'happy') {
      const ctx = { sources: st._sources || [], svcOnly: [], globalAdj: 0 };
      v = homeHappiness(probe, 1, ctx)[0] / 100;
    } else {
      let pol = 0, svc = new Set(), nat = 0;
      for (const s of st._sources || []) {
        const d = dist(probe, 1, s.b, s.size);
        if (s.pol && d <= s.pol.r + s.size / 2) pol += s.pol.v;
        if (s.hap && d <= s.hap.r + s.size / 2) { if (s.svc) svc.add(s.svc); else nat += s.hap.v; }
      }
      if (kind === 'pollution') v = pol <= 0 ? null : Math.min(1, pol / 25);
      else if (kind === 'services') v = Math.min(1, svc.size / 5);
      else v = Math.max(0, Math.min(1, 0.35 + nat / 30 + svc.size / 10 - pol / 30));
    }
    fieldCache.set(key, v);
    return v;
  };

  // ---------- city memories (journal) ---------------------------------------------------
  G.log = function (e, k, p) {
    if (!st || st.demo) return;
    st.journal.push({ d: st.day, e, k, p: p == null ? null : p });
    if (st.journal.length > 120) st.journal.splice(1, 1); // keep the founding entry
  };
  const POP_MS = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  function popMilestones() {
    while (st.popMs < POP_MS.length && st.pop >= POP_MS[st.popMs]) { G.log('👥', 'jPop', POP_MS[st.popMs]); st.popMs++; }
  }

  // ---------- neighbourhood sets: a few buildings close together give a shared bonus ------
  function computeSets() {
    const byId = new Map();
    for (const b of st.blist) {
      if (!live(b)) continue;
      const d = LH.DEFS[b.id];
      if (LH.needsRoad(d) && b.road === false) continue;
      if (!byId.has(b.id)) byId.set(b.id, []);
      byId.get(b.id).push(b);
    }
    const out = [];
    for (const sd of LH.SETS || []) {
      const used = new Set();
      const anchors = [].concat(...sd.g[0].map((id) => byId.get(id) || []));
      for (const a of anchors) {
        if (used.has(a.uid)) continue;
        const sa = LH.DEFS[a.id].size, members = [a];
        let ok = true;
        for (let k = 1; k < sd.g.length && ok; k++) {
          let best = null, bd = 1e9;
          for (const id of sd.g[k]) for (const b of byId.get(id) || []) {
            if (used.has(b.uid) || members.includes(b)) continue;
            const dd = dist(a, sa, b, LH.DEFS[b.id].size);
            if (dd <= sd.r && dd < bd) { bd = dd; best = b; }
          }
          if (best) members.push(best); else ok = false;
        }
        if (!ok) continue;
        members.forEach((m) => used.add(m.uid));
        let x = 0, y = 0;
        members.forEach((m) => { const sz = LH.DEFS[m.id].size; x += m.x + sz / 2; y += m.y + sz / 2; });
        out.push({ id: sd.id, uids: members.map((m) => m.uid), x: x / members.length, y: y / members.length });
      }
    }
    if (!st.demo) for (const si of out) {
      if (st.setSeen.includes(si.id)) continue;
      st.setSeen.push(si.id);
      const sd = LH.SETS.find((x) => x.id === si.id);
      G.log(sd.e, 'jSet', si.id);
      emit('set', sd, si);
    }
    return out;
  }
  G.sets = () => (st && st._sets) || [];
  G.setsOf = (uid) => G.sets().filter((si) => si.uids.includes(uid));

  // ---------- festival: a celebration the player throws --------------------------------
  G.festivalCost = () => Math.round((300 + 450 * st.stage) / 50) * 50;
  G.festivalActive = () => st.events.some((e) => e.id === 'festival' && e.until > st.simT);
  G.festivalWait = () => Math.max(0, Math.ceil(st.festNext - st.simT));
  G.startFestival = function () {
    if (G.festivalActive() || st.simT < st.festNext) return 'wait';
    if (st.pop < 20) return 'needPop';
    const c = G.festivalCost();
    if (st.gold < c) return 'tooPoor';
    st.gold -= c;
    st.events.push({ id: 'festival', until: st.simT + 150, fx: { happy: 8, shop: 1.2, tour: 1.5 } });
    st.festNext = st.simT + 600;
    st.stats.festivals = (st.stats.festivals || 0) + 1;
    G.addXP(25);
    if (st.stats.festivals === 1) G.log('🎉', 'jFestival');
    markDirty();
    emit('festival');
    return 'ok';
  };

  // ---------- market: one processed good is in demand each game day --------------------
  const MARKET = ['flour', 'wine', 'cans', 'furniture'];
  G.MARKET = MARKET; // places.js adds marble, cheese and honey
  G.market = function () {
    const i = Math.floor(LH.world.hash(st.day, 7, (st.seed % 997) + 3) * MARKET.length) % MARKET.length;
    return { good: MARKET[i], mult: 1.6 };
  };

  // ---------- little surprises on the map -----------------------------------------------
  function updateFinds() {
    if (st.demo) return;
    for (let i = st.finds.length - 1; i >= 0; i--) if (st.finds[i].until < st.simT) st.finds.splice(i, 1);
    if (st.simT < st.findNext) return;
    st.findNext = st.simT + 80 + Math.random() * 90;
    if (st.finds.length >= 2) return;
    const plots = [...st.plots], T = LH.world.T;
    for (let tries = 0; tries < 30; tries++) {
      const [px, py] = plots[Math.floor(Math.random() * plots.length)].split(',').map(Number);
      const x = px * 12 + Math.floor(Math.random() * 12), y = py * 12 + Math.floor(Math.random() * 12);
      if (G.at(x, y) || st.finds.some((f) => f.x === x && f.y === y)) continue;
      const tl = LH.world.tile(x, y), r = Math.random();
      let k = null;
      if (tl.type === T.SAND) k = r < 0.35 ? 'bottle' : 'shell';
      else if (tl.nat && tl.nat !== 4 && !st.cleared.has(x + ',' + y)) k = 'mushroom';
      else if (tl.type === T.GRASS || tl.type === T.HILL) k = r < 0.12 ? 'chest' : r < 0.45 ? 'kitten' : 'clover';
      if (!k) continue;
      st.finds.push({ x, y, k, until: st.simT + 260 });
      return;
    }
  }
  G.findAtTile = (x, y) => st.finds.find((f) => f.x === x && f.y === y);
  G.collectFind = function (f) {
    const i = st.finds.indexOf(f);
    if (i < 0) return null;
    st.finds.splice(i, 1);
    const kd = LH.FINDS[f.k];
    const gold = Math.round((kd.gold * (1 + st.stage * 0.8)) / 5) * 5;
    st.gold += gold;
    st.stats.finds = (st.stats.finds || 0) + 1;
    G.addXP(4);
    let letter = null;
    if (f.k === 'bottle') {
      letter = LH.LETTERS[Math.floor(Math.random() * LH.LETTERS.length)];
      if (!st.stats.bottles) G.log('🍾', 'jBottle');
      st.stats.bottles = (st.stats.bottles || 0) + 1;
    }
    return { gold, letter, kd };
  };

  // ---------- shooting stars: the renderer spots them, a tap makes a wish ------------------
  G.wish = function () {
    const g = Math.round((40 + 60 * st.stage) / 5) * 5;
    st.gold += g;
    st.stats.wishes = (st.stats.wishes || 0) + 1;
    if (st.stats.wishes === 1) G.log('🌠', 'jWish');
    return g;
  };

  // ---------- city level: endless XP from everything the player does ---------------------
  G.levelNeed = (l) => Math.round((50 * Math.pow(l, 1.5) + 50) / 10) * 10;
  G.levelPerks = function (l) {
    l = l || (st ? st.lvl || 1 : 1);
    return { inc: 1 + 0.02 * Math.floor(l / 5), happy: Math.floor(l / 10) };
  };
  G.levelReward = (l) => Math.round((120 * l * (1 + 0.5 * (st ? st.stage : 0))) / 10) * 10;
  G.addXP = function (n) {
    if (!st || st.demo || !(n > 0)) return;
    st.xp = (st.xp || 0) + n * (G.hasTech('fame') ? 1.2 : 1);
    while (st.xp >= G.levelNeed(st.lvl)) {
      st.xp -= G.levelNeed(st.lvl);
      st.lvl++;
      const gold = G.levelReward(st.lvl);
      st.gold += gold;
      if (st.lvl % 5 === 0) { G.log('🏅', 'jLevel', st.lvl); markDirty(); }
      emit('level', st.lvl, gold);
    }
  };

  // ---------- main update --------------------------------------------------------------
  let saveTimer = 0, histTimer = 0, slowTimer = 0;
  G.update = function (dt) {
    if (!st || st.paused || LH.render.menuMode) return;
    const sp = st.speed || 1;
    st.time += dt * sp * 2;
    if (st.time >= 1440) {
      st.time -= 1440; st.day++; emit('day', st.day, G.market());
      const ns = seasonOf(st.day);
      if (ns !== st.season) { st.season = ns; /* queued weather already follows the new season */ if (ns === 3 && !st.stats.seasons.has('winter')) G.log('❄️', 'jWinter'); st.stats.seasons.add(LH.SEASONS[ns].id); markDirty(); emit('season', LH.SEASONS[ns]); }
      hooks.day.forEach((f) => f(st));
    }
    acc += dt * sp;
    let n = 0;
    while (acc >= 1 && n < 4) {
      acc -= 1; n++;
      st.simT += 1;
      st._sources = null;
      // construction
      for (const b of st.blist) if (b.bt > 0) { if (b.bt <= 1) finish(b); else b.bt -= 1; }
      updateWeather();
      step();
      maybeEvent();
      if (++slowTimer % 2 === 0) { updateRequests(); updateStory(); updateDaily(); updateFinds(); popMilestones(); }
      maybeFire(); updateFires();
      checkGoals();
      for (const f of hooks.sec) f(st);
      histTimer++;
      if (histTimer >= 5) {
        histTimer = 0;
        const h = st.hist;
        h.gold.push(Math.round(st.gold)); h.pop.push(Math.round(st.pop)); h.net.push(Math.round(st.econ.net || 0));
        for (const k in h) if (h[k].length > 60) h[k].shift();
      }
      emit('tick');
    }
    if (acc > 4) acc = 0;
    saveTimer += dt;
    if (saveTimer > 15) { saveTimer = 0; G.save(); }
  };
  G.pump = function () { updateDaily(); updateStory(); };
  // expose sources for overlays (rebuilt lazily)
  Object.defineProperty(G, 'sources', { get() { return st._sources; } });
  const _step = step;
  step = function (silent) {
    _step(silent);
    const src = [];
    for (const b of st.blist) {
      if (!live(b)) continue;
      const def = LH.DEFS[b.id], L = def.lv[b.lv || 0];
      if ((b.road || !LH.needsRoad(def)) && (L.hap || L.pol || def.polFn || def.cat === 'shops')) src.push(sourceOf(b, def, L));
    }
    st._sources = src;
  };
  G.refresh = function () { dirty = true; step(true); };
})();
