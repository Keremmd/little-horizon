#!/usr/bin/env node
/* Little Horizon — App Store screenshots from the real game.
 *
 *   node screenshots.js capture   -> appstore/screenshots/raw/<lang>/NN.png  (1320×2868, iPhone 6.9")
 *   node screenshots.js compose   -> appstore/screenshots/<tr|en-US>/NN-name.png  (captions + phone frame)
 *   node screenshots.js           -> both
 *
 * Needs playwright-core (npm i in this folder) and a Chromium: set CHROME=/path/to/chrome, or it uses
 * the Playwright cache. Optional Gemini backgrounds: appstore/art/bg-NN.png (see GEMINI_PROMPTS.md).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const GAME = path.join(ROOT, 'web', 'index.html');
const OUT = path.join(ROOT, 'appstore', 'screenshots');
const ART = path.join(ROOT, 'appstore', 'art');
const W = 440, H = 956, DPR = 3; // 1320×2868
const LANGS = [{ id: 'tr', dir: 'tr' }, { id: 'en', dir: 'en-US' }];

function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = path.join(process.env.HOME, 'Library/Caches/ms-playwright');
  const dirs = fs.existsSync(cache) ? fs.readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().reverse() : [];
  for (const d of dirs) {
    const p = path.join(cache, d, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
    if (fs.existsSync(p)) return p;
  }
  return undefined; // let playwright try its default
}

// ---------------------------------------------------------------- scenes & captions
const SCENES = [
  { n: '01', name: 'city', bg: ['#cfe6ef', '#f6f1e6'], cap: {
    tr: ['Sakin bir şehir kurma oyunu', 'Küçük bir toprak parçası.\nKoca bir şehir.', ''],
    en: ['A cozy city builder', 'A small plot of land.\nA whole city ahead.', ''] } },
  { n: '02', name: 'build', bg: ['#f4ead7', '#dfe9d6'], cap: {
    tr: ['112 yapı', 'Evini, sokağını,\nşehrini sen tasarla', 'Evler, kafeler, kuleler, parklar ve daha fazlası'],
    en: ['112 buildings', 'Design your homes,\nstreets and skyline', 'Homes, cafés, towers, parks and more'] } },
  { n: '03', name: 'night', dark: true, bg: ['#1d2742', '#3d3b63'], cap: {
    tr: ['Gece & gündüz', 'Gece ışıkları,\nfestival akşamları', 'Havai fişekler, balonlar ve müzik'],
    en: ['Day & night', 'City lights and\nfestival nights', 'Fireworks, balloons and music'] } },
  { n: '04', name: 'winter', bg: ['#dbe8f3', '#f4f7fa'], cap: {
    tr: ['Dört mevsim', 'Kar yağar,\nbacalar tüter', 'İlkbahar çiçekleri, yaz sahilleri, sonbahar yaprakları'],
    en: ['Four seasons', 'Snow falls,\nchimneys smoke', 'Spring blossoms, summer beaches, autumn leaves'] } },
  { n: '05', name: 'economy', bg: ['#f6e6c9', '#f3efe6'], cap: {
    tr: ['Üret ve ticaret yap', 'Buğdaydan una,\nüzümden şaraba', '4 üretim zinciri, günlük pazar ve ticaret limanı'],
    en: ['Produce & trade', 'Wheat to flour,\ngrapes to wine', '4 production chains, a daily market and a trade port'] } },
  { n: '06', name: 'coast', bg: ['#c6e3ea', '#eef5f1'], cap: {
    tr: ['Kıyılar & adalar', 'Sahiller, limanlar,\ndeniz fenerleri', '17 kıyı yapısı ve 5 farklı senaryo'],
    en: ['Coasts & islands', 'Beaches, harbours\nand lighthouses', '17 waterfront builds and 5 scenarios'] } },
  { n: '07', name: 'surprises', bg: ['#f8e1d4', '#f6f1e6'], cap: {
    tr: ['Küçük sürprizler', 'Haritada hazineler,\nşişede mektuplar', 'Kayan yıldıza dilek tut, komşuluk setlerini tamamla'],
    en: ['Little surprises', 'Hidden treasures,\nmessages in bottles', 'Wish on shooting stars, complete neighbourhood sets'] } },
  { n: '08', name: 'widgets', bg: ['#dcd6f0', '#f3eef8'], cap: {
    tr: ['Widget’lar', 'Şehrin ana\nekranında', 'Kartpostal, Bugün ve kilit ekranı widget’ları'],
    en: ['Widgets', 'Your town on your\nHome Screen', 'Postcard, Today and Lock Screen widgets'] } },
  { n: '09', name: 'offline', bg: ['#dfe9d6', '#f6f1e6'], cap: {
    tr: ['Sadece oyun', 'Reklam yok. Hesap yok.\nİnternet bile gerekmez.', 'Şehrin yalnızca senin cihazında yaşar'],
    en: ['Just the game', 'No ads. No account.\nNo internet needed.', 'Your city lives only on your device'] } },
];

// ---------------------------------------------------------------- in-page helpers (run inside the game)
function pageBuildCity() {
  const G = LH.game, s = LH.state;
  G.demo(); s.demo = false;
  s.stage = 3; s.tutorial = 9; s.gold = 1e7;
  const put = (id, x, y) => { const sp = G.findSpot(id, x, y); if (!sp) return null; const r = G.place(id, sp[0], sp[1]); if (r.b && r.b.bt) G.finishNow(r.b); return r.ok ? r.b : null; };
  const putAt = (id, cands) => { for (const [x, y] of cands) { const r = G.place(id, x, y); if (r.ok) { if (r.b.bt) G.finishNow(r.b); return r.b; } } return null; };
  // power & water along the western avenue (x = -3) so nothing shows a warning
  // every road-side spot, nearest to the south-west outskirts first
  const roadSide = (id) => {
    const sz = LH.DEFS[id].size, out = [];
    for (let y = -12; y <= 26; y++) for (let x = -12; x <= 26; x++) {
      if (!G.canPlace(id, x, y).ok || !G.hasRoadAt(x, y, sz)) continue;
      out.push([x, y, Math.hypot(x + 6, y - 21)]);
    }
    return out.sort((p, q) => p[2] - q[2]);
  };
  putAt('treatment', roadSide('treatment'));
  for (let i = 0; i < 6; i++) { G.refresh(); if (s.econ.pwS >= s.econ.pwU * 1.15) break; putAt('solar', roadSide('solar')); }
  G.refresh(); if (s.econ.waS < s.econ.waU * 1.15) putAt('watertower', roadSide('watertower'));
  // waterfront: the sea moves with every new world, so find the coast nearest to town and build around it
  const spots = (id, ax, ay) => {
    const out = [];
    for (let y = -12; y <= 23; y++) for (let x = -12; x <= 23; x++) if (G.canPlace(id, x, y).ok) out.push([x, y, Math.hypot(x - ax, y - ay)]);
    return out.sort((p, q) => p[2] - q[2]);
  };
  const anchor = spots('pier', 6, 8)[0];
  let coast = null;
  if (anchor) {
    const [ax, ay] = anchor;
    for (const id of ['tradeport', 'pier', 'marina', 'beach', 'beachbar', 'lifeguard', 'lighthouse', 'fishfarm', 'pedalboat', 'bungalow', 'volley', 'buoys']) {
      const c = spots(id, ax, ay).slice(0, 40);
      const b = c.length ? G.place(id, c[0][0], c[0][1]) : null;
      if (b && b.b && b.b.bt) G.finishNow(b.b);
    }
    // a road from the coast to the avenue, so harbour buildings are connected
    coast = [ax, ay];
  }
  // production chains near the farms
  [['cannery', 0, 0], ['flourmill', -4, 1], ['vineyard', -4, 12], ['winery', -4, 13], ['library', 12, 9], ['playground', 4, 9], ['bench', 5, 9]]
    .forEach(([id, x, y]) => put(id, x, y));
  G.refresh();
  // tidy: everything claimed, no daily card, a believable purse
  for (const m of LH.MISSIONS) if (s.missions[m.id] === 1) s.missions[m.id] = 2;
  for (const a of LH.ACHIEVEMENTS) if (s.ach[a.id] === 1) s.ach[a.id] = 2;
  if (s.daily) s.daily.login = 0;
  s.gold = 48250; s.day = 23; s.season = 1; s.requests = (s.requests || []).slice(0, 2);
  G.refresh();
  window.__coast = coast;
  const e = s.econ;
  return { coast, port: s.blist.some((b) => b.id === 'tradeport'), pop: Math.round(s.pop), pw: [Math.round(e.pwS), Math.round(e.pwU)], wa: [Math.round(e.waS), Math.round(e.waU)], warns: s.blist.filter((b) => b.warn).length };
}

function pageReset() {
  const UI = LH.ui;
  if (UI.sheet) UI.closeSheet(true);
  if (UI.mode !== 'idle') UI.setMode('idle');
  LH.render.selected = null;
  const s = LH.state;
  s.finds = []; s.findNext = 1e9;
  s.events = (s.events || []).filter((e) => e.id !== 'festival');
  s.paused = false;
  document.querySelectorAll('#toasts > *').forEach((e) => e.remove());
  document.getElementById('coach').hidden = true;
  for (const m of LH.MISSIONS) if (s.missions[m.id] === 1) s.missions[m.id] = 2;
  for (const a of LH.ACHIEVEMENTS) if (s.ach[a.id] === 1) s.ach[a.id] = 2;
  LH.game.unclaimed = () => 2; // a calm, believable badge
  LH.ui.refreshHUD();
}

// ---------------------------------------------------------------- capture
async function capture() {
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
  for (const lang of LANGS) {
    const dir = path.join(OUT, 'raw', lang.id);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: lang.id === 'tr' ? 'tr-TR' : 'en-US' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('page error:', e.message));
    await page.goto('file://' + GAME);
    // iPhone safe areas (Dynamic Island + home indicator)
    await page.addStyleTag({ content: ':root{--st:59px !important;--sb:34px !important}' });
    await page.addScriptTag({ content: pageReset.toString() });
    await page.waitForTimeout(1200);
    await page.evaluate((l) => { LH.ui.storyDialog = () => {}; LH.setLang(l); LH.ui.applyText(); }, lang.id);

    // 09 (about page) is taken from the title screen before a city exists
    await page.evaluate(() => LH.ui.openSheet('about'));
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(dir, '09.png') });
    await page.evaluate(() => LH.ui.closeSheet(true));

    await page.click('#mNew');
    await page.waitForTimeout(900);
    const info = await page.evaluate(pageBuildCity);
    console.log(lang.id, 'city', JSON.stringify(info));
    await page.waitForTimeout(2500);
    const shot = async (n, wait) => { await page.waitForTimeout(wait || 1500); await page.evaluate(() => document.querySelectorAll('#toasts > .toast').forEach((e) => e.remove())); await page.screenshot({ path: path.join(dir, n + '.png') }); console.log(' ', lang.id, n); };

    // 01 city, golden afternoon
    await page.evaluate(() => { pageReset(); const s = LH.state; s.time = 16.3 * 60; s.season = 1; LH.render.cam.z = 0.82; LH.render.centerOn(8, 8); });
    await shot('01', 2500);
    // postcard pictures of this city for the widget screenshot
    if (lang.id === 'tr') {
      const snaps = await page.evaluate(() => ({ w: LH.render.snapshot(360, 170, 3), q: LH.render.snapshot(340, 340, 3) }));
      fs.writeFileSync(path.join(OUT, 'raw', 'postcard-wide.jpg'), Buffer.from(snaps.w.split(',')[1], 'base64'));
      fs.writeFileSync(path.join(OUT, 'raw', 'postcard-square.jpg'), Buffer.from(snaps.q.split(',')[1], 'base64'));
    }
    // widget data in this language (for the Swift widget renderer)
    const wj = await page.evaluate(() => { LH.game.save(); const k = Object.keys(localStorage).find((x) => x === 'littlehorizon.save.v1'); return JSON.parse(localStorage.getItem(k)).widget; });
    wj.fest = false; wj.hour = 16; wj.streak = 6;
    (wj.tasks || []).forEach((tk, i) => { if (i === 0) { tk.a = tk.b; tk.done = true; } else if (i === 1) tk.a = Math.ceil(tk.b * 0.6); else tk.a = Math.ceil(tk.b * 0.25); });
    fs.writeFileSync(path.join(OUT, 'raw', `widget-${lang.id}.json`), JSON.stringify(wj));

    // 02 build sheet on homes
    await page.evaluate(() => { pageReset(); const s = LH.state; s.time = 11 * 60; LH.render.cam.z = 1.0; LH.render.centerOn(11, 12); LH.ui.cat = 'homes'; LH.ui.openSheet('build'); });
    await shot('02', 1500);
    // 03 night festival
    await page.evaluate(() => { pageReset(); const s = LH.state; s.time = 21.6 * 60; s.gold += 5000; LH.render.cam.z = 0.95; LH.render.centerOn(9, 10); });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { LH.game.startFestival(); LH.state.festNext = 0; });
    await shot('03', 1100);
    // 04 winter
    await page.evaluate(() => { pageReset(); const s = LH.state; s.time = 10.5 * 60; s.season = 3; LH.render.cam.z = 1.3; LH.render.centerOn(3, 6); });
    await shot('04', 4500);
    // 05 economy: production + market
    await page.evaluate(() => { pageReset(); const s = LH.state; s.season = 2; s.time = 14 * 60; LH.render.cam.z = 0.9; LH.render.centerOn(9, 14); LH.ui.eTab = 'production'; LH.ui.openSheet('economy'); });
    await shot('05', 1800);
    // 06 coast
    await page.evaluate(() => { pageReset(); const s = LH.state; s.season = 1; s.time = 12.5 * 60; LH.render.cam.z = 1.1; const c = window.__coast || [6, 6]; LH.render.centerOn(c[0] + 1, c[1] + 2); });
    await shot('06', 2500);
    // 07 surprises: finds on the map, a bottle letter and a set highlight
    await page.evaluate(() => {
      pageReset(); const s = LH.state; s.season = 1; s.time = 17.2 * 60; LH.render.cam.z = 1.25; LH.render.centerOn(7, 6);
      s.finds = [{ x: 4, y: 5, k: 'bottle', until: s.simT + 400 }, { x: 10, y: 9, k: 'chest', until: s.simT + 400 }, { x: 5, y: 10, k: 'kitten', until: s.simT + 400 }];
    });
    await page.waitForTimeout(1200);
    const hit = await page.evaluate(() => { const h = LH.render.findHits.find((q) => q.f.k === 'bottle'); return h ? [h.x, h.y] : null; });
    if (hit) await page.mouse.click(hit[0], hit[1]);
    await page.evaluate(() => { document.querySelectorAll('#toasts > .toast').forEach((e) => e.remove()); const b = LH.state.blist.find((q) => q.id === 'cafe'); if (b) LH.render.selected = b; });
    await page.waitForTimeout(700);
    await page.evaluate(() => document.querySelectorAll('#toasts > .toast').forEach((e) => e.remove()));
    await page.screenshot({ path: path.join(dir, '07.png') });
    console.log(' ', lang.id, '07');
    await ctx.close();
  }
  await browser.close();
}

// ---------------------------------------------------------------- compose
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const dataUri = (file) => `data:image/${file.endsWith('.jpg') ? 'jpeg' : 'png'};base64,` + fs.readFileSync(file).toString('base64');

function statusBar(dark) {
  const c = dark ? '#fff' : '#1d1f1c';
  return `<div class="sb" style="color:${c}"><span>9:41</span><span class="sbi">
    <svg width="19" height="12" viewBox="0 0 19 12"><g fill="${c}"><rect x="0" y="8" width="3.2" height="4" rx="1"/><rect x="5" y="5.5" width="3.2" height="6.5" rx="1"/><rect x="10" y="3" width="3.2" height="9" rx="1"/><rect x="15" y="0" width="3.2" height="12" rx="1"/></g></svg>
    <svg width="17" height="12" viewBox="0 0 17 12"><path fill="${c}" d="M8.5 2.4c2.4 0 4.6.9 6.3 2.5l1.2-1.2C14 1.7 11.4.6 8.5.6S3 1.7 1 3.7l1.2 1.2c1.7-1.6 3.9-2.5 6.3-2.5zm0 3.6c1.4 0 2.7.5 3.7 1.4l1.2-1.2C12.1 4.9 10.4 4.2 8.5 4.2S4.9 4.9 3.6 6.2l1.2 1.2C5.8 6.5 7.1 6 8.5 6zm0 3.5L10.4 7.6a2.7 2.7 0 0 0-3.8 0z"/></svg>
    <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="${c}" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.2" fill="${c}"/><rect x="24.5" y="4.5" width="1.6" height="4" rx=".8" fill="${c}" opacity=".45"/></svg></span></div>`;
}

function widgetScreen(lang) {
  const d = path.join(OUT, 'raw', `widgets-${lang}`);
  const img = (n) => (fs.existsSync(path.join(d, n + '.png')) ? `<img src="${dataUri(path.join(d, n + '.png'))}">` : `<div class="wph"></div>`);
  return `<div class="home">
    <div class="w w-l">${img('postcard-large')}</div>
    <div class="wrow"><div class="w w-s">${img('today-small')}</div><div class="w w-s">${img('postcard-small')}</div></div>
    <div class="w w-m">${img('today-medium')}</div>
    <div class="dots"><i class="on"></i><i></i><i></i></div></div>`;
}

function page(scene, lang) {
  const [kicker, title, sub] = scene.cap[lang.id];
  const bgFile = path.join(ART, `bg-${scene.n}.png`);
  const bg = fs.existsSync(bgFile) ? `url(${dataUri(bgFile)}) center/cover` : `linear-gradient(170deg, ${scene.bg[0]}, ${scene.bg[1]})`;
  const raw = path.join(OUT, 'raw', lang.id, scene.n + '.png');
  const screen = scene.name === 'widgets' ? widgetScreen(lang.id) : `<img class="shot" src="${dataUri(raw)}">`;
  const dark = !!scene.dark;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { width: 1320px; height: 2868px; overflow: hidden; background: ${bg}; font-family: ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif; position: relative; }
    .veil { position: absolute; inset: 0 0 auto 0; height: 760px; background: ${dark ? 'linear-gradient(rgba(20,24,40,.55), rgba(20,24,40,0))' : 'linear-gradient(rgba(255,253,248,.62), rgba(255,253,248,0))'}; }
    .cap { position: absolute; top: 150px; left: 90px; right: 90px; text-align: center; color: ${dark ? '#fff' : '#22261f'}; }
    .kick { display: inline-block; font-size: 38px; font-weight: 800; letter-spacing: .5px; padding: 12px 28px; border-radius: 99px; background: ${dark ? 'rgba(255,255,255,.16)' : 'rgba(74,111,83,.12)'}; color: ${dark ? '#f3e7c4' : '#4a6f53'}; }
    h1 { font-family: ui-serif, "New York", "Iowan Old Style", Georgia, serif; font-weight: 400; font-size: 104px; line-height: 1.04; letter-spacing: -2px; margin-top: 30px; white-space: pre-line; }
    .sub { font-size: 40px; font-weight: 600; margin-top: 26px; opacity: .72; }
    .phone { position: absolute; left: 160px; top: 760px; width: 1000px; height: 2172px; border-radius: 150px; background: #1d1f1c; padding: 24px; box-shadow: 0 60px 120px rgba(30,40,40,.28), 0 0 0 4px rgba(255,255,255,.35) inset; }
    .screen { width: 440px; height: 956px; transform-origin: 0 0; transform: scale(${(1000 - 48) / 440}); position: relative; overflow: hidden; border-radius: 58px; background: #8ebccb; }
    .shot { width: 440px; height: 956px; display: block; }
    .island { position: absolute; top: 11px; left: 50%; width: 126px; height: 37px; margin-left: -63px; border-radius: 20px; background: #000; }
    .sb { position: absolute; top: 0; left: 0; right: 0; height: 54px; display: flex; align-items: center; justify-content: space-between; padding: 6px 34px 0 52px; font: 600 17px -apple-system, system-ui, sans-serif; }
    .sbi { display: flex; gap: 6px; align-items: center; }
    .home { position: absolute; inset: 0; background: linear-gradient(165deg, #9fc3d9 0%, #c9b8e3 55%, #f1d4c7 100%); padding: 72px 38px 0; }
    .w { border-radius: 22px; overflow: hidden; box-shadow: 0 10px 24px rgba(40,40,70,.18); }
    .w img { display: block; width: 100%; height: 100%; }
    .w-l { width: 364px; height: 382px; }
    .wrow { display: flex; gap: 24px; margin: 24px 0; }
    .w-s { width: 170px; height: 170px; }
    .w-m { width: 364px; height: 170px; }
    .wph { width: 100%; height: 100%; background: rgba(255,255,255,.6); }
    .dots { display: flex; gap: 8px; justify-content: center; margin-top: 40px; }
    .dots i { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.5); }
    .dots i.on { background: #fff; }
  </style></head><body><div class="veil"></div>
    <div class="cap"><span class="kick">${esc(kicker)}</span><h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>
    <div class="phone"><div class="screen">${screen}${statusBar(dark || scene.name === 'widgets')}<div class="island"></div></div></div>
  </body></html>`;
}

async function compose() {
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1320, height: 2868 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  for (const lang of LANGS) {
    const dir = path.join(OUT, lang.dir);
    fs.mkdirSync(dir, { recursive: true });
    for (const sc of SCENES) {
      const raw = path.join(OUT, 'raw', lang.id, sc.n + '.png');
      if (sc.name !== 'widgets' && !fs.existsSync(raw)) { console.log('skip (no capture)', lang.id, sc.n); continue; }
      await pg.setContent(page(sc, lang));
      await pg.waitForTimeout(150);
      const file = path.join(dir, `${sc.n}-${sc.name}.png`);
      await pg.screenshot({ path: file });
      console.log('  wrote', path.relative(ROOT, file));
    }
  }
  await browser.close();
}

module.exports = { pageBuildCity, pageReset, chromePath, dataUri, ROOT, GAME, OUT, W, H, DPR, LANGS };

if (require.main === module) {
  (async () => {
    const mode = process.argv[2] || 'all';
    if (mode === 'capture' || mode === 'all') await capture();
    if (mode === 'compose' || mode === 'all') await compose();
  })().catch((e) => { console.error(e); process.exit(1); });
}
