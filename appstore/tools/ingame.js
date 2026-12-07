#!/usr/bin/env node
/* Little Horizon — full-bleed "in-game" App Store screenshots (no phone frame).
 *
 *   node ingame.js capture   -> appstore/screenshots/ingame/raw/<lang>/NN.png   (real game, 1320×2868)
 *   node ingame.js compose   -> appstore/screenshots/ingame/<tr|en-US>/NN-name.png (caption over the scene)
 *   node ingame.js           -> both
 *
 * The scene is the game itself, edge to edge; a soft gradient at the top carries the caption (Fraunces, the
 * game's title font). Feature scenes keep the real sheet (build, building info, economy) and hide only the top
 * HUD. The world is made from a fixed seed (SEED=… to try another), so every run frames the same town.
 * Widgets come from appstore/screenshots/raw/widgets-<lang>/ (tools/make-widget-shots.sh).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const S = require('./screenshots.js');

const OUT = process.env.OUTDIR || path.join(S.OUT, 'ingame');
const LANGS = process.env.LANG_ONLY ? S.LANGS.filter((l) => l.id === process.env.LANG_ONLY) : S.LANGS;
const FONT = path.join(S.ROOT, 'web', 'fonts', 'fraunces.woff2');
const SEED = +process.env.SEED || 2026;
const { W, H, DPR } = S;

// ui: 'none' hides every control; 'sheet' keeps the open sheet and hides the HUD
const SCENES = [
  { n: '01', name: 'city', ui: 'none', cap: {
    tr: ['Sakin bir şehir kurma oyunu', 'Küçük bir toprak parçası.\nKoca bir şehir.', 'Hesap yok · internetsiz de oynanır'],
    en: ['A cozy city builder', 'A small plot of land.\nA whole city ahead.', 'No account · plays offline'] } },
  { n: '02', name: 'build', ui: 'sheet', cap: {
    tr: ['200+ yapı', 'Evini, sokağını,\nşehrini sen kur', 'Evler, kafeler, kuleler, parklar ve daha fazlası'],
    en: ['200+ buildings', 'Build your homes,\nstreets and skyline', 'Homes, cafés, towers, parks and more'] } },
  { n: '03', name: 'mayor', ui: 'sheet', cap: {
    tr: ['Belediye başkanı', 'Şehrin seni\nseçsin', 'Seçimler, vaatler ve belediye kararları'],
    en: ['Be the mayor', 'Win your city’s\nvote', 'Elections, promises and city policies'] } },
  { n: '04', name: 'levels', ui: 'sheet', cap: {
    tr: ['Bina sistemi', 'Her bina seninle\nbüyür', 'Seviye atlat, rengini seç, hikâyesini keşfet'],
    en: ['Building system', 'Every building\ngrows with you', 'Level up, pick its colours, find its story'] } },
  { n: '05', name: 'night', ui: 'none', dark: true, cap: {
    tr: ['Gece ve gündüz', 'Şehrin geceleri\nde yaşıyor', 'Festivaller, havai fişekler, ışıl ışıl sokaklar'],
    en: ['Day & night', 'Your city lives\nafter dark too', 'Festivals, fireworks and glowing streets'] } },
  { n: '06', name: 'economy', ui: 'sheet', cap: {
    tr: ['Ekonomi', 'Üret, sat,\nşehrini büyüt', 'Üretim zincirleri, araştırma, banka ve borsa'],
    en: ['Economy', 'Produce, trade\nand grow', 'Production chains, research, a bank and a stock exchange'] } },
  { n: '07', name: 'goals', ui: 'sheet', cap: {
    tr: ['Görevler', 'Mezradan\nmetropole', 'Hikâye, günlük görevler, başarımlar ve şans çarkı'],
    en: ['Goals', 'From hamlet\nto metropolis', 'A story, daily tasks, achievements and a lucky wheel'] } },
  { n: '08', name: 'coast', ui: 'none', cap: {
    tr: ['Kıyılar ve adalar', 'Sahiller, limanlar,\ndeniz fenerleri', 'Kıyı yapıları, ada haritaları ve uzak adalara seferler'],
    en: ['Coasts & islands', 'Beaches, harbours\nand lighthouses', 'Waterfront builds, island maps and voyages to far isles'] } },
  { n: '09', name: 'winter', ui: 'none', cap: {
    tr: ['Dört mevsim', 'Kar yağar,\nbacalar tüter', 'Bahar çiçekleri, yaz güneşi, sonbahar yaprakları'],
    en: ['Four seasons', 'Snow falls,\nchimneys smoke', 'Spring blossom, summer sun, autumn leaves'] } },
  { n: '10', name: 'widgets', ui: 'none', widgets: true, cap: {
    tr: ['Widget’lar', 'Şehrin ana\nekranında', 'Kartpostal, Şehrim, Bugün ve kilit ekranı'],
    en: ['Widgets', 'Your town on your\nHome Screen', 'Postcard, My City, Today and Lock Screen'] } },
];

// ---------------------------------------------------------------- in-page helpers
// attractions, a rail line, the bank and the exchange, and a few buildings at their top level
function pageExtras() {
  const G = LH.game, s = LH.state;
  s.stage = Math.max(s.stage, 4); s.gold = 1e8;
  const near = (id, ax, ay, r) => {
    const out = [];
    for (let y = ay - r; y <= ay + r; y++) for (let x = ax - r; x <= ax + r; x++) if (G.canPlace(id, x, y).ok) out.push([x, y, Math.hypot(x - ax, y - ay)]);
    return out.sort((p, q) => p[2] - q[2]);
  };
  const put = (id, ax, ay, r) => { const d = LH.DEFS[id]; for (const [x, y] of near(id, ax, ay, r || 6).filter(([x, y]) => d.noRoad || G.hasRoadAt(x, y, d.size || 1)).slice(0, 30)) { const q = G.place(id, x, y); if (q.ok) { if (q.b.bt) G.finishNow(q.b); return q.b; } } return null; };
  const got = {};
  got.funpark = !!put('funpark', 18, 11);
  got.zoo = !!put('zoo', 18, 13, 5);
  got.bank = !!put('bank', 10, 7);
  got.stockex = !!put('stockex', 14, 10);
  const c = window.__coast;
  if (c) got.aquarium = !!put('aquarium', c[0], c[1], 8);
  // a short rail line north of the funfair: two stations beside the eastern avenue, track between them
  const a = put('trainstation', 16, 3, 3), b = a && put('trainstation', a.x, a.y - 8, 3);
  if (a && b) {
    const [y0, y1] = a.y < b.y ? [a.y + 2, b.y - 1] : [b.y + 2, a.y - 1];
    for (let y = y0; y <= y1; y++) { G.clearTree && G.clearTree(a.x, y); const id = G.hasRoadAt(a.x, y, 1) ? 'railcross' : 'rail'; G.place(id, a.x, y); }
  }
  got.rail = !!(a && b);
  // show the top level on a handful of buildings
  for (const bd of s.blist) { const d = LH.DEFS[bd.id]; if (d.lv && d.lv.length > 1 && ['apartment', 'tower', 'office', 'hotel', 'cafe', 'bakery', 'house'].includes(bd.id) && (bd.uid % 2 === 0)) bd.lv = d.lv.length - 1; }
  G.refresh();
  for (const m of LH.MISSIONS) if (s.missions[m.id] === 1) s.missions[m.id] = 2;
  for (const x of LH.ACHIEVEMENTS) if (s.ach[x.id] === 1) s.ach[x.id] = 2;
  s.gold = 48250;
  G.refresh();
  // the new attractions need more power and water: add plants on the far side of town until supply covers use
  const side = (id) => near(id, -6, 21, 14).filter(([x, y]) => G.hasRoadAt(x, y, LH.DEFS[id].size));
  for (let i = 0; i < 8; i++) { G.refresh(); if (s.econ.pwS >= s.econ.pwU * 1.15) break; const sp = side('solar')[0]; if (!sp) break; const q = G.place('solar', sp[0], sp[1]); if (q.b && q.b.bt) G.finishNow(q.b); }
  for (let i = 0; i < 4; i++) { G.refresh(); if (s.econ.waS >= s.econ.waU * 1.15) break; const sp = side('watertower')[0]; if (!sp) break; const q = G.place('watertower', sp[0], sp[1]); if (q.b && q.b.bt) G.finishNow(q.b); }
  G.refresh();
  got.warns = s.blist.filter((q) => q.warn).map((q) => q.id + ':' + q.warn);
  got.at = {}; for (const q of s.blist) if (['funpark', 'zoo', 'aquarium', 'trainstation', 'ferris', 'stockex', 'bank', 'tradeport', 'lighthouse'].includes(q.id)) (got.at[q.id] = got.at[q.id] || []).push([q.x, q.y]);
  return got;
}

// put tile (u, v) at height fy of the screen (0 top, 1 bottom) at zoom z
function frame(u, v, z, fy) { const R = LH.render; R.cam.z = z; R.centerOn(u, v); R.cam.y += (0.5 - fy) * innerHeight / z; }

const HIDE = {
  none: 'body > *:not(canvas#game){display:none !important}',
  sheet: '#hud,#side,#nav,#toasts,#coach,#pbar,#scrim,#menu,#chips10,#lg17,#inv10,#fix16,#ch17,#cov17{display:none !important}',
  short: '#hud,#side,#nav,#toasts,#coach,#pbar,#scrim,#menu,#chips10,#lg17,#inv10,#fix16,#ch17,#cov17{display:none !important} #sheet{max-height:62vh !important}',
  shorter: '#hud,#side,#nav,#toasts,#coach,#pbar,#scrim,#menu,#chips10,#lg17,#inv10,#fix16,#ch17,#cov17{display:none !important} #sheet{max-height:55vh !important}',
};

// ---------------------------------------------------------------- capture
async function capture(only) {
  const browser = await chromium.launch({ executablePath: S.chromePath(), headless: true });
  for (const lang of LANGS) {
    const dir = path.join(OUT, 'raw', lang.id);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: lang.id === 'tr' ? 'tr-TR' : 'en-US' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('page error:', e.message));
    await page.goto('file://' + S.GAME);
    await page.addStyleTag({ content: ':root{--st:59px !important;--sb:34px !important}' });
    await page.addScriptTag({ content: [S.pageReset, S.pageBuildCity, pageExtras, frame].map(String).join('\n') });
    await page.waitForTimeout(1200);
    await page.evaluate(([l, seed]) => {
      LH.ui.storyDialog = () => {}; LH.setLang(l); LH.ui.applyText();
      const ng = LH.game.newGame; LH.game.newGame = (sd, a, b) => ng(sd || seed, a, b); // same world every run
    }, [lang.id, SEED]);
    await page.click('#mNew');
    await page.waitForTimeout(900);
    const info = await page.evaluate(() => Object.assign(pageBuildCity(), pageExtras()));
    console.log(lang.id, 'city', JSON.stringify(info));
    const ui = async (mode) => page.evaluate((css) => {
      let el = document.getElementById('shotStyle');
      if (!el) { el = document.createElement('style'); el.id = 'shotStyle'; document.head.appendChild(el); }
      el.textContent = css;
    }, HIDE[mode]);
    const shot = async (sc, wait) => {
      await page.waitForTimeout(wait || 1500);
      await page.evaluate(() => document.querySelectorAll('#toasts > *').forEach((e) => e.remove()));
      await page.screenshot({ path: path.join(dir, sc.n + '.png') });
      console.log(' ', lang.id, sc.n, sc.name);
    };
    const set = (fn, arg) => page.evaluate(fn, arg);
    const sc = Object.fromEntries(SCENES.map((x) => [x.name, x]));
    const want = (name) => !only || only.includes(name) || only.includes(sc[name].n);

    if (want('city')) { // daytime hero: the town and its river
      await ui('none');
      await set(() => { pageReset(); const s = LH.state; s.time = 15.8 * 60; s.season = 1; s.weather = { k: 'clear', until: 1e9 }; LH.render.cam.z = 1.1; LH.render.centerOn(8.5, 9.5); });
      await shot(sc.city, 2500);
    }
    if (want('build')) { // build sheet on homes
      await ui('sheet');
      await set(() => { pageReset(); const s = LH.state; s.time = 11 * 60; LH.render.cam.z = 1.15; LH.render.centerOn(9, 9.5); LH.ui.cat = 'homes'; LH.ui.openSheet('build'); });
      await shot(sc.build, 1800);
    }
    if (want('levels')) { // building info: levels, paint, story; the building itself sits between caption and sheet
      await ui('shorter');
      await set(() => {
        pageReset(); const s = LH.state; s.time = 13 * 60;
        const b = s.blist.filter((q) => q.id === 'apartment').sort((p, q) => (q.lv || 0) - (p.lv || 0))[0] || s.blist.find((q) => q.id === 'house');
        if (b) { b.lv = Math.max(0, LH.DEFS[b.id].lv.length - 2); const sz = LH.DEFS[b.id].size || 1; frame(b.x + sz / 2, b.y + sz / 2, 1.5, 0.415); LH.ui.openSheet('info', b); }
      });
      await shot(sc.levels, 1800);
    }
    if (want('night')) { // night festival
      await ui('none');
      await set(() => { pageReset(); const s = LH.state; s.time = 21.7 * 60; s.season = 1; s.weather = { k: 'clear', until: 1e9 }; LH.render.cam.z = 1.2; LH.render.centerOn(8, 9); });
      await page.waitForTimeout(2500);
      await set(() => { LH.game.startFestival(); LH.state.festNext = 0; if (LH.render.fireworkVolley) LH.render.fireworkVolley(8); });
      await shot(sc.night, 1300);
    }
    if (want('economy')) { // economy sheet scrolled down to the production chains, the farms above it
      await ui('short');
      await set(() => { pageReset(); const s = LH.state; s.season = 2; s.time = 14 * 60; frame(-3, 6, 1.25, 0.33); LH.ui.eTab = 'production'; LH.ui.openSheet('economy'); });
      await page.waitForTimeout(700);
      await set(() => { const body = document.getElementById('sheetBody'); body.scrollTop = body.scrollHeight; }); // the chains sit at the end
      await shot(sc.economy, 1200);
    }
    if (want('mayor')) { // the election card over the town hall: third term, a promise half kept, the last vote won
      await ui('shorter');
      await set(() => {
        pageReset(); const s = LH.state; s.season = 0; s.time = 10.5 * 60; s.weather = { k: 'clear', until: 1e9 };
        const x = s.x || (s.x = {}), d = s.day;
        x.elec = { next: d + 4, trust: 72, term: 3, offers: null, lock: null, mandate: d + 6, wins: 2, losses: 0, rival: 'Nermin Hanım',
          prom: { id: 'parks', n: 3, base: 0, until: d + 3 }, res: { day: d - 6, term: 2, pct: 68, win: true, rival: 'Kadir Bey' } };
        const parks = new Set(['park', 'bigpark', 'garden', 'zengarden', 'botanic', 'playground', 'picnic', 'hedgemaze', 'pond', 'fountain', 'plaza', 'gazebo', 'flowers', 'tulips', 'sunflowers', 'lavender', 'skygarden']); // civic.js PARKS
        x.elec.prom.base = s.blist.filter((q) => parks.has(q.id)).length - 2; // two of the three opened
        const h = s.blist.find((q) => q.id === 'cityhall');
        if (h) { const sz = LH.DEFS.cityhall.size || 1; frame(h.x + sz / 2, h.y + sz / 2, 1.5, 0.37); }
        LH.ui.openSheet('election'); document.getElementById('sheetBody').scrollTop = 0; // the economy shot leaves the sheet scrolled
      });
      await shot(sc.mayor, 1800);
    }
    if (want('coast')) { // coast
      await ui('none');
      await set(() => { pageReset(); const s = LH.state; s.season = 1; s.time = 12.5 * 60; s.weather = { k: 'clear', until: 1e9 }; const c = window.__coast || [6, 6]; frame(c[0] - 1, c[1] + 1, 1.35, 0.56); });
      await shot(sc.coast, 2500);
    }
    if (want('winter')) { // winter
      await ui('none');
      await set(() => { pageReset(); const s = LH.state; s.time = 10.5 * 60; s.season = 3; s.snow = 1; s.weather = { k: 'snow', until: 1e9 }; LH.render.cam.z = 1.3; LH.render.centerOn(6, 7); });
      await shot(sc.winter, 4500);
    }
    if (want('widgets')) { // widgets float over a soft golden-hour town
      await ui('none');
      await set(() => { pageReset(); const s = LH.state; s.season = 1; s.time = 17.6 * 60; s.weather = { k: 'clear', until: 1e9 }; LH.render.cam.z = 0.9; LH.render.centerOn(9, 10); });
      await shot(sc.widgets, 2500);
    }
    if (want('goals')) { // the Goals sheet: stage card, rewards ready, the story; the town above it
      await ui('short');
      await set(() => { pageReset(); const s = LH.state; s.season = 0; s.time = 12 * 60; s.weather = { k: 'clear', until: 1e9 }; frame(9, 9, 1.2, 0.27); LH.ui.mTab = 'missions'; LH.ui.openSheet('missions'); document.getElementById('sheetBody').scrollTop = 0; });
      await shot(sc.goals, 1800);
    }
    await ctx.close();
  }
  await browser.close();
}

// ---------------------------------------------------------------- compose
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function widgets(lang) {
  const d = path.join(S.OUT, 'raw', `widgets-${lang}`);
  const img = (n, cls) => (fs.existsSync(path.join(d, n + '.png')) ? `<div class="w ${cls}"><img src="${S.dataUri(path.join(d, n + '.png'))}"></div>` : '');
  return `<div class="home">${img('postcard-large', 'w-l')}<div class="wrow">${img('today-small', 'w-s')}${img('postcard-small', 'w-s')}</div></div>`;
}

function page(sc, lang) {
  const [kick, title, sub] = sc.cap[lang.id];
  const raw = path.join(OUT, 'raw', lang.id, sc.n + '.png');
  const dark = !!sc.dark;
  const ink = dark ? '#fff' : '#212a23';
  const fade = dark
    ? 'linear-gradient(rgba(14,18,38,.9), rgba(14,18,38,.62) 55%, rgba(14,18,38,0))'
    : 'linear-gradient(rgba(249,245,236,.96), rgba(249,245,236,.78) 52%, rgba(249,245,236,0))';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: Fr; src: url('${S.dataUri(FONT).replace('image/png', 'font/woff2')}'); font-weight: 400 700; }
    * { box-sizing: border-box; margin: 0; }
    body { width: ${W}px; height: ${H}px; overflow: hidden; position: relative; font-family: system-ui, -apple-system, sans-serif; }
    .bg { position: absolute; inset: 0; background: url('${S.dataUri(raw)}') center / cover; ${sc.widgets ? 'filter: blur(3px) saturate(1.05); transform: scale(1.03);' : ''} }
    .fade { position: absolute; left: 0; right: 0; top: 0; height: ${sc.ui === 'sheet' ? 40 : 44}%; background: ${fade}; }
    .cap { position: absolute; left: 0; right: 0; top: 72px; text-align: center; color: ${ink}; padding: 0 22px; }
    .kick { display: inline-block; font-weight: 700; font-size: 14px; letter-spacing: .2px; padding: 6px 14px; border-radius: 99px;
      background: ${dark ? 'rgba(255,255,255,.14)' : 'rgba(74,111,83,.13)'}; color: ${dark ? '#f3e7c9' : '#3f6a4b'}; }
    h1 { font-family: Fr, Georgia, serif; font-weight: 560; font-size: 39px; line-height: 1.07; letter-spacing: -.6px; margin-top: 14px; white-space: pre-line; text-wrap: balance; }
    .sub { font-size: 15.5px; font-weight: 600; line-height: 1.35; margin: 12px auto 0; max-width: 360px; opacity: .74; text-wrap: balance; }
    .home { position: absolute; left: 38px; right: 38px; top: 300px; }
    .w { border-radius: 22px; overflow: hidden; box-shadow: 0 14px 34px rgba(30,36,50,.28), 0 0 0 1px rgba(255,255,255,.35); }
    .w img { display: block; width: 100%; height: 100%; }
    .w-l { width: 364px; height: 382px; }
    .wrow { display: flex; gap: 24px; margin: 24px 0; }
    .w-s { width: 170px; height: 170px; }
    .w-m { width: 364px; height: 170px; }
  </style></head><body><div class="bg"></div><div class="fade"></div>
    ${sc.widgets ? widgets(lang.id) : ''}
    <div class="cap"><span class="kick">${esc(kick)}</span><h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>
  </body></html>`;
}

async function compose(only) {
  const browser = await chromium.launch({ executablePath: S.chromePath(), headless: true });
  const pg = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR })).newPage();
  for (const lang of LANGS) {
    const dir = path.join(OUT, lang.dir);
    fs.mkdirSync(dir, { recursive: true });
    for (const sc of SCENES) {
      if (only && !only.includes(sc.n) && !only.includes(sc.name)) continue;
      if (!fs.existsSync(path.join(OUT, 'raw', lang.id, sc.n + '.png'))) { console.log('skip (no capture)', lang.id, sc.n); continue; }
      await pg.setContent(page(sc, lang));
      await pg.evaluate(() => document.fonts.ready);
      await pg.waitForTimeout(150);
      const file = path.join(dir, `${sc.n}-${sc.name}.png`);
      await pg.screenshot({ path: file });
      console.log('  wrote', path.relative(S.ROOT, file));
    }
  }
  await browser.close();
}

(async () => {
  const mode = process.argv[2] || 'all';
  const only = process.argv[3] ? process.argv[3].split(',') : null; // e.g. "01,04"
  if (mode === 'capture' || mode === 'all') await capture(only);
  if (mode === 'compose' || mode === 'all') await compose(only);
})().catch((e) => { console.error(e); process.exit(1); });
