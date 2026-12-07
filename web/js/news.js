/* Little Horizon — news.js. Loaded after places.js, before trade.js and guide.js.
 *  - weather forecast: the chip next to the clock opens today, tomorrow and the day after (game.js keeps the weather queue)
 *  - Ufuk Gazetesi: every morning a small newspaper about yesterday, kept in an archive in the Guide
 *  - follow a citizen: tap a walker to ride along with them and see what they are up to
 *  - Guide extras: discovery milestones, a card for every building, the newspaper archive and city records
 * State lives in `st.x` (news, newsN, newsUnread, snap, rec, albMs). */
(function () {
  const LH = window.LH;
  const G = LH.game, UI = LH.ui, R = LH.render;
  const t = (k, v) => LH.t(k, v), L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const { ic, coin, sfx, haptic, hydrateIcons } = UI.kit;
  const esc = (x) => UI.esc(x);
  const jText = (j) => UI.kit.journalText(j);
  const S = () => LH.state;
  const X = () => { const s = S(); if (!s.x) s.x = {}; return s.x; };
  const hash = (a, b) => LH.world.hash(a | 0, b | 0, 977);
  const tr = () => LH.lang === 'tr';
  const pick = (arr, a, b) => arr[Math.floor(hash(a, b) * arr.length) % arr.length];
  const $ = (q) => document.querySelector(q);
  const news = (LH.news = {});

  // game minutes → "08:30"; sim seconds → "2 h 10 min"
  const clock = (m) => { m = ((Math.round(m / 10) * 10) % 1440 + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const dur = (simS) => { const m = Math.max(10, Math.round((simS * 2) / 10) * 10), h = Math.floor(m / 60), r = m % 60; if (h >= 24) return h % 24 ? t('durDH', { d: Math.floor(h / 24), h: h % 24 }) : t('durD', { d: h / 24 }); return h ? (r ? t('durHM', { h, m: r }) : t('durH', { h })) : t('durM', { m: r }); };
  const isNight = (min) => min >= 20 * 60 || min < 6 * 60;
  const wxE = (k, min) => { const w = LH.WEATHER[k] || LH.WEATHER.clear; return w.ne && isNight(min) ? w.ne : w.e; };

  // ======================================================================================
  // weather forecast
  // ======================================================================================
  function forecastDays() {
    const st = S(), f = G.forecast(), D = G.DAY_SIM;
    const t1 = (1440 - st.time) / 2; // sim seconds until midnight
    const spans = [[0, t1], [t1, t1 + D], [t1 + D, t1 + 2 * D]];
    return spans.map(([a, b], i) => {
      const seg = [];
      for (const q of f) {
        const s = Math.max(a, q.from), e = Math.min(b, q.to);
        if (e - s < 1) continue;
        const last = seg[seg.length - 1];
        if (last && last.k === q.k) last.to = e; else seg.push({ k: q.k, from: s, to: e });
      }
      const tot = {};
      for (const q of seg) tot[q.k] = (tot[q.k] || 0) + q.to - q.from;
      const main = Object.keys(tot).sort((p, q) => tot[q] - tot[p])[0] || st.weather.k;
      const day = st.day + i;
      return { i, day, seg, main, sea: G.seasonOf(day) };
    });
  }
  news.forecastDays = forecastDays;
  UI.RENDERERS.forecast = function (body) {
    const st = S(), w = G.weather(), f = G.forecast()[0], days = forecastDays();
    const head = [t('fcToday'), t('fcTomorrow'), t('fcAfter')];
    const at = (off) => st.time + off * 2;
    body.innerHTML = `<div class="sh-head"><h2>${t('fcTitle')}<small>${L(LH.SEASONS[st.season || 0].name)} · ${t('dayN', { n: st.day })}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="fc-now"><span class="fc-big">${wxE(st.weather.k, st.time)}</span><div><b>${L(w.name)}</b><small>${t('fcLeft', { d: dur(f.to) })}</small>${w.tip ? `<em>${L(w.tip)}</em>` : ''}</div></div>
      <div class="fc-days">${days.map((d) => `<div class="fc-day ${d.i ? '' : 'on'}"><small>${head[d.i]}</small><span class="fc-e">${(LH.WEATHER[d.main] || LH.WEATHER.clear).e}</span><b>${L((LH.WEATHER[d.main] || LH.WEATHER.clear).name)}</b>
        <ul>${d.seg.slice(0, 4).map((q) => `<li><span>${wxE(q.k, at(q.from) % 1440)}</span>${clock(at(q.from))}</li>`).join('')}</ul></div>`).join('')}</div>
      ${days.some((d) => d.sea !== days[0].sea) ? `<div class="status warn">${ic('info')}${t('fcSeason', { s: L(LH.SEASONS[days.find((d) => d.sea !== days[0].sea).sea].name) })}</div>` : ''}
      <p class="fine">${t('fcFine')}</p>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
  };

  // ======================================================================================
  // Ufuk Gazetesi
  // ======================================================================================
  const LEAD = ['jStage', 'jScenario', 'jLandmark', 'jPop', 'jSailed', 'jBadge', 'jSet', 'jResearch', 'jStreet', 'jOrder', 'jLevel', 'jFestival', 'jPort', 'jLine', 'jVoyage', 'jWinter', 'jBottle', 'jWish'];
  const KICK = { jStage: 'nkHist', jScenario: 'nkHist', jLandmark: 'nkOpen', jPop: 'nkPop', jSailed: 'nkHist', jBadge: 'nkTitle', jSet: 'nkCol', jResearch: 'nkSci', jStreet: 'nkCity', jOrder: 'nkTrade', jLevel: 'nkHall', jFestival: 'nkFest', jPort: 'nkTrade', jLine: 'nkCity', jVoyage: 'nkSea', jWinter: 'nkWx', jBottle: 'nkSea', jWish: 'nkSky' };
  const snapOf = (st) => ({ d: st.day, pop: Math.round(st.pop || 0), earned: Math.round(st.stats.earned || 0), built: st.stats.built || 0 });
  function buildIssue(st) {
    const x = st.x, s0 = x.snap;
    if (!s0 || s0.d !== st.day - 1) return null;
    const d = s0.d, now = snapOf(st);
    const js = (st.journal || []).filter((j) => j.d === d && j.k !== 'jFounded').map((j) => ({ e: j.e, k: j.k, p: j.p }));
    js.sort((a, b) => (LEAD.indexOf(a.k) + 99) % 99 - (LEAD.indexOf(b.k) + 99) % 99);
    // the weather today at noon and tomorrow at noon
    const f = G.forecast();
    const wAt = (off) => { const q = f.find((z) => off >= z.from && off < z.to); return q ? q.k : st.weather.k; };
    const noon = Math.max(0, (720 - st.time) / 2);
    const n = (x.newsN = (x.newsN || 0) + 1);
    return { n, d, sea: G.seasonOf(d), city: G.slotName(G.slot()), pop: now.pop, dpop: now.pop - s0.pop, earned: Math.max(0, now.earned - s0.earned), built: Math.max(0, now.built - s0.built),
      hap: Math.round(st.happy || 0), tour: Math.round((st.econ && st.econ.tourists) || 0), wx: wAt(noon), tw: wAt(noon + G.DAY_SIM), mk: G.market().good, j: js.slice(0, 5) };
  }
  G.hooks.day.push((st) => {
    if (st.demo) return;
    const x = st.x || (st.x = {});
    const iss = buildIssue(st);
    x.snap = snapOf(st);
    if (!iss) return;
    x.news = x.news || [];
    x.news.push(iss);
    if (x.news.length > 14) x.news.shift();
    x.newsUnread = true;
  });
  G.hooks.load.push((st) => { if (!st.x) st.x = {}; if (!st.x.snap) st.x.snap = snapOf(st); });

  function lead(iss) {
    if (iss.j.length) return { e: iss.j[0].e, kick: t(KICK[iss.j[0].k] || 'nkNews'), text: jText(iss.j[0]), rest: iss.j.slice(1) };
    const h = (k) => hash(iss.n, k);
    if (iss.dpop >= 20) return { e: '👨‍👩‍👧', kick: t('nkPop'), text: t('nlGrow', { n: fmt(iss.dpop) }), rest: [] };
    if (iss.hap >= 85) return { e: '🎈', kick: t('nkNews'), text: t('nlHappy', { h: iss.hap }), rest: [] };
    if (iss.hap && iss.hap < 45) return { e: '😟', kick: t('nkNews'), text: t('nlSad', { h: iss.hap }), rest: [] };
    if (iss.built >= 5) return { e: '🏗️', kick: t('nkCity'), text: t('nlBuilt', { n: iss.built }), rest: [] };
    return { e: '☕', kick: t('nkNews'), text: t(pick(['nlQuiet1', 'nlQuiet2', 'nlQuiet3'], h(1), 3), { c: esc(iss.city) }), rest: [] };
  }
  const ADS = {
    tr: ['Kayıp kedi: tekir, adı Pamuk. Görenler fırına haber versin.', 'Satılık bisiklet. Az kullanılmış, zili çalışıyor.', 'Aranıyor: sabahları erken kalkabilen fırın çırağı.', 'Kiralık sandal, saatlik. İskelede Hasan\'a sorun.',
      'Piyano dersi verilir. Komşular şimdiden özür diler.', 'Bulundu: parkta mavi bir şemsiye. Muhtarlıkta.', 'Satılık bal, kendi kovanımızdan. Kavanozu getirene indirim.', 'Örgü kursu salı akşamları. Yün bizden, çay sizden.',
      'Takas: iki kavanoz reçel karşılığında bir saksı sardunya.', 'Kayıp: kırmızı uçurtma. Son görüldüğünde kuzeye uçuyordu.'],
    en: ['Lost cat: tabby, answers to Cotton. Please tell the bakery.', 'Bicycle for sale. Barely used, the bell works.', 'Wanted: a bakery apprentice who loves early mornings.', 'Rowing boat for hire, by the hour. Ask Sam at the pier.',
      'Piano lessons given. The neighbours apologise in advance.', 'Found: a blue umbrella in the park. Ask at the town hall.', 'Honey for sale, from our own hives. Bring your jar for a discount.', 'Knitting club on Tuesday evenings. We bring the wool, you bring the tea.',
      'Swap: two jars of jam for one pot of geraniums.', 'Lost: a red kite. Last seen flying north.'],
  };
  const QUOTES = {
    tr: { hi: ['Böyle bir kasabada başkan olmak bir şeref.', 'Bugün herkes gülümsüyor, ben de dahil.', 'Komşuluk burada hâlâ yaşıyor.'], mid: ['Yapacak çok işimiz var ama doğru yoldayız.', 'Her gün biraz daha büyüyoruz.', 'Yağmur da geçer, güneş de doğar.'], lo: ['Şikâyetleri duyuyoruz, çözeceğiz.', 'Halk haklı; parklar ve okullar şart.', 'Zor günler, ama birlikte aşarız.'] },
    en: { hi: ['Being mayor of a town like this is an honour.', 'Everyone is smiling today, me included.', 'Neighbourliness is alive here.'], mid: ['There is plenty to do, but we are on the right road.', 'We grow a little every day.', 'Rain passes, the sun comes back.'], lo: ['We hear the complaints and we will fix them.', 'The people are right: we need parks and schools.', 'Hard days, but we will get through them together.'] },
  };
  function issueHtml(i) {
    const x = X(), list = x.news || [], iss = list[i];
    if (!iss) { // an empty first page that shows what is coming
      const st = LH.state, city = (st && st.name) || '';
      return `<article class="paper np-wait"><div class="np-top"><span>${t('npIssue', { n: 1 })}</span><span>${tr() ? 'Yakında' : 'Soon'}</span></div>
        <h1 class="np-mast">${t('npName')}</h1><div class="np-sub">${esc(city)} · ${t('npMotto')}</div>
        <div class="np-ghost"><i style="width:86%"></i><i style="width:64%"></i><div class="np-cols"><span><i></i><i></i><i style="width:70%"></i></span><span><i></i><i></i><i style="width:55%"></i></span></div></div>
        <div class="np-stamp">${tr() ? 'Matbaada' : 'At the press'}</div>
        <p class="np-wait-t">${t('newsNone')}</p></article>`;
    }
    const ld = lead(iss), lg = tr() ? 'tr' : 'en';
    const q = QUOTES[lg][iss.hap >= 75 ? 'hi' : iss.hap >= 50 ? 'mid' : 'lo'];
    const bites = ld.rest.map((j) => `<li><span>${j.e}</span>${jText(j)}</li>`);
    if (iss.tour > 0) bites.push(`<li><span>📸</span>${t('nbTour', { n: fmt(iss.tour) })}</li>`);
    if (iss.built > 0 && !/nlBuilt/.test(ld.text)) bites.push(`<li><span>🏗️</span>${t('nbBuilt', { n: iss.built })}</li>`);
    if (iss.dpop < 0) bites.push(`<li><span>🧳</span>${t('nbLeft', { n: fmt(-iss.dpop) })}</li>`);
    if (!bites.length) bites.push(`<li><span>🐦</span>${t('nbNone')}</li>`);
    const W = (k) => LH.WEATHER[k] || LH.WEATHER.clear, mk = LH.GOODS[iss.mk];
    const delta = (v) => (v > 0 ? `<em class="up">+${fmt(v)}</em>` : v < 0 ? `<em class="dn">${fmt(v)}</em>` : '');
    return `<article class="paper">
      <div class="np-top"><span>${t('npIssue', { n: iss.n })}</span><span>${t('dayN', { n: iss.d })} · ${L(LH.SEASONS[iss.sea].name)}</span></div>
      <h1 class="np-mast">${t('npName')}</h1>
      <div class="np-sub">${esc(iss.city)} · ${t('npMotto')}</div>
      <div class="np-kick">${ld.kick}</div>
      <h2 class="np-head">${ld.text}</h2>
      <p class="np-lede">${t(pick(['npLede1', 'npLede2', 'npLede3'], iss.n, 5), { c: esc(iss.city) })}</p>
      <div class="np-stats"><div><small>${t('npPop')}</small><b>${fmt(iss.pop)}</b>${delta(iss.dpop)}</div><div><small>${t('npEarned')}</small><b>${coin}${fmt(iss.earned)}</b></div>
        <div><small>${t('npHappy')}</small><b>${LH.lang === 'tr' ? `%${iss.hap}` : `${iss.hap}%`}</b></div><div><small>${t('npBuilt')}</small><b>${iss.built}</b></div></div>
      <div class="np-cols"><div class="np-col"><h4>${t('npBites')}</h4><ul>${bites.slice(0, 4).join('')}</ul></div>
        <div class="np-col side"><div class="np-box"><h4>${t('npWx')}</h4><p><span class="np-e">${W(iss.wx).e}</span>${L(W(iss.wx).name)}</p><small>${t('npTom', { w: `${W(iss.tw).e} ${L(W(iss.tw).name)}` })}</small></div>
          ${mk ? `<div class="np-box"><h4>${t('npMarket')}</h4><p><span class="np-sw" style="background:${mk.c}"></span>${L(mk.name)}</p><small>${t('npMk')}</small></div>` : ''}</div></div>
      <div class="np-ad"><b>${t('npAd')}</b>${pick(ADS[lg], iss.n, 7)}</div>
      <blockquote class="np-q">“${pick(q, iss.n, 11)}”<cite>— ${L(LH.CHARS.muhtar.name)}</cite></blockquote>
      <div class="np-nav"><button class="btn" data-np="${i - 1}" ${i > 0 ? '' : 'disabled'}>‹ ${t('npPrev')}</button><span>${i + 1}/${list.length}</span><button class="btn" data-np="${i + 1}" ${i < list.length - 1 ? '' : 'disabled'}>${t('npNext')} ›</button></div>
    </article>`;
  }
  UI.RENDERERS.news = function (body, arg) {
    const x = X(), list = x.news || [];
    let i = typeof arg === 'number' ? arg : list.length - 1;
    i = Math.max(0, Math.min(list.length - 1, i));
    x.newsUnread = false;
    body.innerHTML = `<div class="np-bar"><button class="btn ghost" data-arch>${ic('book')}${t('newsArchive')}</button><button class="xbtn" data-x>${ic('close')}</button></div>${issueHtml(i)}`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const b = e.target.closest('[data-np]');
      if (b && !b.disabled) { sfx('tap'); UI.openSheet('news', +b.dataset.np); return; }
      if (e.target.closest('[data-arch]')) { sfx('tap'); UI.gTab = 'news'; UI.openSheet('album'); }
    };
  };
  news.open = (i) => UI.openSheet('news', i);

  // ======================================================================================
  // follow a citizen
  // ======================================================================================
  const NM = {
    tr: { fam: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Polat', 'Erdem', 'Koç', 'Kurt', 'Özdemir', 'Aksoy'],
      first: ['Ayşe', 'Mehmet', 'Elif', 'Mustafa', 'Zeynep', 'Emre', 'Defne', 'Can', 'Selin', 'Burak', 'Nesrin', 'Hasan', 'Ece', 'Oğuz', 'Leyla', 'Murat', 'Deniz', 'Kerem', 'Ada', 'Yusuf'],
      jobs: ['Fırıncı', 'Öğretmen', 'Balıkçı', 'Hemşire', 'Marangoz', 'Postacı', 'Mimar', 'Aşçı', 'Bahçıvan', 'Kütüphaneci', 'Ressam', 'Terzi', 'Elektrikçi', 'Kasiyer', 'Çiftçi', 'Müzisyen'] },
    en: { fam: ['Miller', 'Hart', 'Bloom', 'Reed', 'Carter', 'Lane', 'Fisher', 'Brooks', 'Moss', 'Avery', 'Hale', 'Quinn', 'Wren', 'Ellis', 'Shaw', 'Penn'],
      first: ['Anna', 'Leo', 'Maya', 'Sam', 'Iris', 'Noah', 'Ruth', 'Theo', 'Nora', 'Felix', 'Clara', 'Owen', 'June', 'Hugo', 'Ada', 'Ben', 'Lily', 'Max', 'Rosa', 'Eli'],
      jobs: ['Baker', 'Teacher', 'Fisher', 'Nurse', 'Carpenter', 'Postman', 'Architect', 'Cook', 'Gardener', 'Librarian', 'Painter', 'Tailor', 'Electrician', 'Cashier', 'Farmer', 'Musician'] },
  };
  const people = new WeakMap();
  function persona(w) {
    let p = people.get(w);
    if (p) return p;
    const id = 1 + Math.floor(Math.random() * 1e6), h = (k) => hash(id, k), nm = NM[tr() ? 'tr' : 'en'];
    const r = h(3), age = r < 0.16 ? 7 + Math.floor(h(4) * 10) : r > 0.84 ? 66 + Math.floor(h(4) * 22) : 19 + Math.floor(h(4) * 44);
    const she = h(6) < 0.5;
    p = { id, age, she, first: nm.first[Math.floor(h(1) * nm.first.length)], fam: nm.fam[Math.floor(h(2) * nm.fam.length)],
      job: age < 18 ? t('pStudent') : age >= 66 ? t('pRetired') : w.bike ? t('pCourier') : nm.jobs[Math.floor(h(5) * nm.jobs.length)],
      face: age < 18 ? (she ? '👧' : '👦') : age >= 66 ? (she ? '👵' : '👴') : she ? '👩' : '👨', mood: Math.round(h(7) * 20 - 10), tl: [], cur: null };
    people.set(w, p);
    return p;
  }
  const ACT = {
    homes: [['👋', 'faHome1'], ['🗣️', 'faHome2'], ['🐈', 'faHome3']],
    shops: [['🛍️', 'faShop1'], ['🥐', 'faShop2'], ['👀', 'faShop3']],
    services: [['🙋', 'faServ1'], ['⏳', 'faServ2']],
    nature: [['🌳', 'faNat1'], ['🌼', 'faNat2'], ['🐦', 'faNat3']],
    decor: [['📸', 'faDec1'], ['✨', 'faDec2']],
    industry: [['🏭', 'faInd1'], ['🦺', 'faInd2']],
    utilities: [['⚡', 'faUtil']],
    roads: [['🚶', 'faWalk']],
  };
  function activity(w, p) {
    const st = S(), [u, v] = R.followTile(), x = Math.floor(u), y = Math.floor(v);
    let best = null, bp = 99;
    const PRI = { shops: 0, services: 1, decor: 2, nature: 3, homes: 4, industry: 5, utilities: 6 };
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const b = G.at(x + dx, y + dy);
      if (!b || b.bt > 0) continue;
      const def = LH.DEFS[b.id];
      if (!def || def.road || PRI[def.cat] == null) continue;
      if (PRI[def.cat] < bp) { bp = PRI[def.cat]; best = b; }
    }
    const rain = st.fx && st.fx.rain, min = st.time;
    if (best) {
      const def = LH.DEFS[best.id], cat = def.cat;
      const list = p.age < 18 && cat === 'industry' ? [['🎈', 'faKid']] : ACT[cat];
      const a = list[Math.floor(hash(p.id, best.uid) * list.length)];
      const fam = NM[tr() ? 'tr' : 'en'].fam[Math.floor(hash(best.uid, 1) * NM.en.fam.length)]; // the same family as in the building's story
      return { e: a[0], k: a[1], f: fam, place: cat === 'homes' ? t('faHouseOf', { f: fam }) : L(def.name), key: best.uid + a[1] };
    }
    let k, e;
    if (rain) { k = 'faRain'; e = '☔'; }
    else if (w.bike) { k = 'faBike'; e = '🚲'; }
    else if (isNight(min)) { k = 'faNight'; e = '🌙'; }
    else if (min < 10 * 60) { k = p.age < 18 ? 'faSchool' : p.age >= 66 ? 'faMorning' : 'faWork'; e = p.age < 18 ? '🎒' : '☀️'; }
    else if (min < 14 * 60) { k = 'faLunch'; e = '🥪'; }
    else if (min >= 17 * 60) { k = 'faHomeward'; e = '🏡'; }
    else { k = 'faStroll'; e = '🚶'; }
    return { e, k, place: '', key: k };
  }
  let card = null, actT = 0;
  function ensureCard() {
    if (card) return card;
    card = document.createElement('div');
    card.id = 'followCard'; card.className = 'ui glass'; card.hidden = true;
    document.body.appendChild(card);
    card.onclick = (e) => { if (e.target.closest('[data-unf]')) { sfx('tap'); haptic('light'); stopFollow(); } };
    return card;
  }
  function moodE(p) {
    const st = S(), v = (st.happy || 60) + p.mood;
    return v >= 80 ? '😄' : v >= 62 ? '🙂' : v >= 45 ? '😐' : '😕';
  }
  function drawCard() {
    const w = R.follow; if (!w) return;
    const p = persona(w), c = ensureCard(), a = p.cur;
    const line = (q) => t(q.k, { f: q.f || '' });
    c.innerHTML = `<div class="fc-top"><span class="fc-face">${p.face}</span><div class="fc-id"><b>${esc(p.first)} ${esc(p.fam)}</b><small>${t('pAge', { n: p.age })} · ${esc(p.job)} · ${moodE(p)}</small></div>
      <button class="btn ghost sm" data-unf>${t('unfollow')}</button></div>
      ${a ? `<div class="fc-now"><span class="fc-e">${a.e}</span><div><b>${line(a)}</b>${a.place ? `<small>📍 ${esc(a.place)}</small>` : ''}</div></div>` : ''}
      ${p.tl.length > 1 ? `<ol class="fc-tl">${p.tl.slice(0, -1).slice(-3).reverse().map((q) => `<li><time>${q.c}</time>${q.e} ${line(q)}</li>`).join('')}</ol>` : ''}`;
  }
  function tickFollow() {
    const w = R.follow, st = S();
    if (!w) return;
    if (!st || R.menuMode || st.demo) { stopFollow(true); return; }
    if (++actT % 10 !== 1) return; // every 2.5 s
    const p = persona(w), a = activity(w, p);
    if (!p.cur || p.cur.key !== a.key) { a.c = clock(st.time); p.cur = a; p.tl.push(a); if (p.tl.length > 6) p.tl.shift(); drawCard(); }
  }
  function startFollow(w) {
    R.follow = w;
    const p = persona(w);
    actT = 0;
    R.cam.z = Math.max(R.cam.z, 1.4);
    document.body.classList.add('following');
    ensureCard().hidden = false;
    tickFollow(); drawCard();
    sfx('select'); haptic('light');
    if (!X().followed) { X().followed = 1; G.addXP(5); }
    return p;
  }
  function stopFollow(silent) {
    R.follow = null;
    document.body.classList.remove('following');
    if (card) card.hidden = true;
  }
  R.stopFollow = () => stopFollow();
  R.onFollowLost = () => {
    const w = card && !card.hidden;
    stopFollow();
    if (w && UI.toast) UI.toast(`🏡 ${t('followHome')}`, '', 2200);
  };
  UI.tapHooks.push((sx, sy) => {
    const w = R.walkerAt && R.walkerAt(sx, sy);
    if (!w) return false;
    if (w === R.follow) return true;
    startFollow(w);
    if (!X().followTip) { X().followTip = 1; setTimeout(() => UI.toast(t('followTip'), '', 3200), 400); }
    return true;
  });
  news.follow = startFollow;
  news.persona = persona;

  // ======================================================================================
  // HUD: weather chip and the newspaper button
  // ======================================================================================
  let wxKey = '';
  UI.frameHooks.push((st) => {
    if (!st) return;
    const k = wxE(st.weather.k, st.time);
    if (k !== wxKey) { wxKey = k; document.querySelectorAll('[data-k="wxE"]').forEach((el) => { el.textContent = k; }); }
    const nb = $('#newsBtn'), want = !!(st.x && st.x.newsUnread && (st.x.news || []).length && !st.demo);
    if (nb && nb.hidden === want) { nb.hidden = !want; if (want) { nb.classList.remove('pop'); void nb.offsetWidth; nb.classList.add('pop'); } }
    tickFollow();
  });
  function wireHud() {
    const wx = $('#wxChip'), nb = $('#newsBtn');
    if (wx) wx.onclick = (e) => { e.stopPropagation(); sfx('open'); haptic('light'); UI.openSheet('forecast'); };
    if (nb) nb.onclick = (e) => { e.stopPropagation(); sfx('open'); haptic('light'); UI.openSheet('news'); };
  }
  wireHud();
  G.hooks.load.push(() => { stopFollow(true); wxKey = ''; });

  // ======================================================================================
  // Guide extras
  // ======================================================================================
  // discovery milestones on top of the collection
  const MS = [[10, 500], [25, 1500], [50, 4000], [100, 12000], [150, 30000]];
  UI.albumTop = function (have, total) {
    const got = X().albMs || [];
    const ms = MS.filter(([n]) => n <= total);
    return `<div class="alb-ms">${ms.map(([n, g]) => {
      const done = got.includes(n), ready = !done && have >= n;
      return `<button class="ams ${done ? 'done' : ready ? 'ready' : ''}" ${ready ? `data-albms="${n}"` : 'disabled'}><b>${done ? ic('check') : n}</b><small>${done ? t('claimed') : `${coin}${fmt(g)}`}</small></button>`;
    }).join('')}</div>`;
  };
  function claimMs(n) {
    const st = S(), x = X(), m = MS.find((q) => q[0] === n);
    if (!m || st.demo || (x.albMs || []).includes(n)) return 0;
    const have = LH.DEF_LIST.filter((d) => !d.tool && !d.unlockHidden && st.album.has(d.id)).length;
    if (have < n) return 0;
    (x.albMs = x.albMs || []).push(n);
    st.gold += m[1]; G.addXP(20 + n);
    G.save();
    return m[1];
  }
  news.claimMs = claimMs;

  // a card for every discovered building
  UI.albumCard = (id) => UI.openSheet('albcard', id);
  UI.RENDERERS.albcard = function (body, id) {
    const st = S(), d = LH.DEFS[id];
    if (!d) { UI.openSheet('album'); return; }
    const top = d.lv[d.lv.length - 1], first = d.lv[0], own = st.counts[id] || 0;
    const cat = LH.CATS.find((c) => c.id === (d.tab || d.cat)) || LH.CATS[0];
    const stat = (k, v) => (v ? `<div><small>${k}</small><b>${v}</b></div>` : '');
    const hapV = top.hap ? top.hap.v : 0;
    body.innerHTML = `<div class="sh-head"><button class="xbtn" data-back aria-label="${t('back')}">${ic('chev')}</button><h2>${L(d.name)}<small><span class="d" style="background:${cat.dot}"></span>${L(cat.name)} · ${L(LH.STAGES[Math.min(LH.STAGES.length - 1, d.stage || 0)].name)}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="ac-img"><img alt="" src="${R.thumb(id, d.lv.length - 1)}"></div>
      <p class="ac-desc">${L(d.desc)}</p>
      <div class="ac-stats">${stat(t('acCost'), `${coin}${fmt(d.cost || 0)}`)}${stat(t('acOwn'), own)}${stat(t('acPop'), top.pop ? fmt(top.pop) : 0)}${stat(t('acJobs'), top.jobs ? fmt(top.jobs) : 0)}
        ${stat(t('acInc'), top.inc ? `${coin}${fmt(top.inc)}` : 0)}${stat(t('acHap'), hapV ? `+${hapV}` : 0)}${stat(t('acPol'), top.pol ? `−${top.pol.v}` : 0)}${stat(t('acTour'), d.tour ? `+${d.tour}` : 0)}</div>
      ${d.lv.length > 1 ? `<div class="group"><h3>${t('acLevels')}</h3><div class="ac-lv">${d.lv.map((l, i) => `<div><img alt="" src="${R.thumb(id, i)}"><small>${t('acLv', { n: i + 1 })}${l.up ? ` · ${coin}${fmt(l.up)}` : ''}</small></div>`).join('')}</div></div>` : ''}
      <div class="actions">${own ? `<button class="btn primary" data-onmap>${ic('target')}${t('acShow')}</button>` : `<div class="status warn">${ic('info')}${t('acNone')}</div>`}</div>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.querySelector('[data-back]').onclick = () => { sfx('tap'); UI.openSheet('album'); };
    const m = body.querySelector('[data-onmap]');
    if (m) m.onclick = () => {
      const list = st.blist.filter((b) => b.id === id);
      if (!list.length) return;
      const k = (news.cardIdx = ((news.cardIdx || 0) + 1) % list.length), b = list[k];
      UI.closeSheet(true); R.selected = b; R.cam.z = Math.max(R.cam.z, 1); R.centerOn(b.x + (d.size || 1) / 2, b.y + (d.size || 1) / 2 + 2); sfx('select');
    };
    const bk = body.querySelector('[data-back] .ic'); if (bk) bk.style.transform = 'rotate(180deg)';
  };

  // the newspaper archive and city records as Guide tabs
  UI.albumTabs.push({ id: 'news', name: () => t('npShort'), html: () => {
    const list = (X().news || []).map((iss, i) => ({ iss, i })).reverse();
    if (!list.length) return `<p class="empty">${t('newsNone')}</p>`;
    return `<div class="np-list">${list.map(({ iss, i }) => { const ld = lead(iss); return `<button class="np-row" data-issue="${i}"><span class="np-e">${ld.e}</span><div><small>${t('npIssue', { n: iss.n })} · ${t('dayN', { n: iss.d })}</small><b>${ld.text}</b></div>${ic('chev')}</button>`; }).join('')}</div>`;
  } });
  UI.albumTabs.push({ id: 'rec', name: () => t('records'), html: () => {
    const st = S(), r = X().rec || {}, s = st.stats, o = X().ord || {};
    const k = (lab, v, d) => `<div><small>${lab}</small><b>${d ? v : '—'}</b>${d ? `<span class="rec-d">${t('dayN', { n: d })}</span>` : ''}</div>`;
    return `<p class="empty" style="padding:2px 0 12px">${t('recTip')}</p>
      <div class="kpi">${k(t('recPop'), fmt(r.pop || 0), r.popD)}${k(t('recGold'), `${coin}${fmt(r.gold || 0)}`, r.goldD)}${k(t('recNet'), `${coin}${fmt(r.net || 0)}`, r.netD)}${k(t('recHap'), `%${r.hap || 0}`, r.hapD)}</div>
      <div class="group"><h3>${t('recTotals')}</h3>
        ${[['📅', t('recDays'), st.day], ['💰', t('recEarned'), `${coin}${fmt(s.earned || 0)}`], ['🏗️', t('recBuilt'), fmt(s.built || 0)], ['⬆️', t('recUp'), fmt(s.upgrades || 0)], ['🛣️', t('recRoads'), fmt(s.roadsBuilt || 0)],
          ['🌳', t('recPlanted'), fmt(s.planted || 0)], ['💌', t('recReq'), fmt(s.requests || 0)], ['🎉', t('recFest'), fmt(s.festivals || 0)], ['⛵', t('recVoy'), fmt(X().voyN || 0)], ['📦', t('recOrd'), fmt(o.n || 0)],
          ['📰', t('recNews'), fmt(X().newsN || 0)]].map(([e, l, v]) => `<div class="rec-row"><span>${e}</span><b>${l}</b><em>${v}</em></div>`).join('')}</div>`;
  } });
  G.hooks.sec.push((st) => {
    if (st.demo || st.simT % 5) return;
    const r = (X().rec = X().rec || {});
    const up = (k, v) => { v = Math.round(v || 0); if (v > (r[k] || 0)) { r[k] = v; r[k + 'D'] = st.day; } };
    up('pop', st.pop); up('gold', st.gold); up('net', st.econ && st.econ.net); if (st.pop >= 20) up('hap', st.happy);
  });

  UI.goalClicks.push((e) => {
    const ms = e.target.closest('[data-albms]');
    if (ms) { const g = claimMs(+ms.dataset.albms); if (g) { sfx('coin'); haptic('medium'); UI.toast(`${ic('book')} ${t('albMsGot')} · ${coin}+${fmt(g)}`, 'good', 2200); UI.refreshHUD(); UI.rerender(); } return true; }
    const is = e.target.closest('[data-issue]');
    if (is) { sfx('tap'); UI.openSheet('news', +is.dataset.issue); return true; }
    const un = e.target.closest('[data-unk]');
    if (un) {
      const d = LH.DEFS[un.dataset.unk], st = S();
      sfx('tap');
      if ((d.stage || 0) <= st.stage) UI.toast(`${ic('cube')} ${t('albumBuild')}`, '', 2600);
      else UI.toast(`${ic('lock')} ${t('albumUnk', { s: L(LH.STAGES[Math.min(LH.STAGES.length - 1, d.stage || 0)].name) })}`, '', 2600);
      return true;
    }
    return false;
  });

  // ======================================================================================
  // strings
  // ======================================================================================
  LH.addStrings('en', {
    durD: '{d} d', durDH: '{d} d {h} h', durHM: '{h} h {m} min', durH: '{h} h', durM: '{m} min',
    fcTitle: 'Forecast', fcToday: 'Today', fcTomorrow: 'Tomorrow', fcAfter: 'Day after', fcLeft: 'For about {d} more', fcSeason: '{s} arrives during the forecast. The sky changes with it.',
    fcFine: 'The town\'s weather station is never wrong. Snowstorms keep tourists away.',
    npName: 'Horizon Gazette', npShort: 'Gazette', npMotto: 'Daily, independent, one penny', npIssue: 'No. {n}', npPop: 'Residents', npEarned: 'Earned', npHappy: 'Happiness', npBuilt: 'New buildings',
    npBites: 'In brief', npWx: 'Weather', npTom: 'Tomorrow: {w}', npMarket: 'Market', npMk: 'In demand today, ×1.6 price', npAd: 'Classifieds', npPrev: 'Older', npNext: 'Newer', newsArchive: 'Archive',
    newsNone: 'The first issue comes out tomorrow morning.', npLede1: 'It was all anyone in {c} talked about yesterday, at the bakery queue and on the pier.', npLede2: 'Our reporter spent the day on the streets of {c}. Here is what happened.',
    npLede3: 'Tea glasses clinked in every café of {c} as the news went round.',
    nkHist: 'A day for the history books', nkOpen: 'Grand opening', nkPop: 'Population', nkTitle: 'New title', nkCol: 'Collection', nkSci: 'Science', nkCity: 'Town life', nkTrade: 'Trade', nkHall: 'Town hall', nkFest: 'Festival', nkSea: 'From the sea', nkWx: 'Weather', nkSky: 'Night sky', nkNews: 'Agenda',
    nlGrow: '{n} new neighbours moved in', nlHappy: 'Holiday mood on the streets: happiness at {h}%', nlSad: 'Grumbling in town: happiness falls to {h}%', nlBuilt: 'Building season: {n} new buildings went up',
    nlQuiet1: 'A quiet day in {c}', nlQuiet2: 'Gulls, simit and sunshine: an ordinary day', nlQuiet3: 'Nothing to report, and that is good news',
    nbTour: '{n} tourists explored the town', nbBuilt: '{n} new buildings opened', nbLeft: '{n} residents packed their bags', nbNone: 'The pigeons in the square had a busy day.',
    pStudent: 'Student', pRetired: 'Retired', pCourier: 'Courier', pAge: '{n} yrs', unfollow: 'Let go', followHome: 'They went inside. See you!', followTip: 'Following a citizen. Drag the map to let them go.',
    faHouseOf: 'The {f} house', faHome1: 'Waves at the neighbours', faHome2: 'Chatting with a neighbour on the doorstep', faHome3: 'Stops to pet the family cat',
    faShop1: 'Window-shopping', faShop2: 'Buying something warm to eat', faShop3: 'Comparing prices, as always',
    faServ1: 'Says hello to the staff', faServ2: 'Waiting in line',
    faNat1: 'Walking in the shade of the trees', faNat2: 'Smelling the flowers', faNat3: 'Listening to the birds',
    faDec1: 'Taking a photo', faDec2: 'Stops to admire the view', faInd1: 'Hurrying to the morning shift', faInd2: 'Heading home after the shift', faUtil: 'Hears the hum of the machines', faKid: 'Watching the big machines with wide eyes', faWalk: 'Walking along',
    faRain: 'Walking under an umbrella', faBike: 'Pedalling through town', faNight: 'An evening walk under the lamps', faSchool: 'On the way to school', faMorning: 'A morning walk', faWork: 'On the way to work',
    faLunch: 'On lunch break', faHomeward: 'Heading home', faStroll: 'Strolling around town',
    claimed: 'Claimed', albMsGot: 'Discovery reward', albumBuild: 'Not built yet. You can build it from the Build menu.', albumUnk: 'Opens at {s}. It unlocks as your town grows.',
    acCost: 'Cost', acOwn: 'In your town', acPop: 'Residents', acJobs: 'Jobs', acInc: 'Income/min', acHap: 'Happiness', acPol: 'Pollution', acTour: 'Tourists', acLevels: 'Levels', acLv: 'Level {n}',
    acShow: 'Show on map', acNone: 'You have none of these right now.',
    records: 'Records', recTip: 'The best your town has done, and the day it did it.', recPop: 'Most residents', recGold: 'Most gold', recNet: 'Best income/min', recHap: 'Happiest', recTotals: 'All time',
    recDays: 'Days', recEarned: 'Gold earned', recBuilt: 'Buildings built', recUp: 'Upgrades', recRoads: 'Roads laid', recPlanted: 'Trees planted', recReq: 'Requests fulfilled', recFest: 'Festivals', recVoy: 'Voyages', recOrd: 'Orders delivered', recNews: 'Newspapers',
  });
  LH.addStrings('tr', {
    durD: '{d} gün', durDH: '{d} gün {h} sa', durHM: '{h} sa {m} dk', durH: '{h} sa', durM: '{m} dk',
    fcTitle: 'Hava Tahmini', fcToday: 'Bugün', fcTomorrow: 'Yarın', fcAfter: 'Öbür gün', fcLeft: 'Yaklaşık {d} daha sürecek', fcSeason: 'Tahmin süresinde {s} geliyor, gökyüzü de onunla değişecek.',
    fcFine: 'Kasabanın meteoroloji istasyonu hiç yanılmaz. Tipide turistler gelmez.',
    npName: 'Ufuk Gazetesi', npShort: 'Gazete', npMotto: 'Günlük, bağımsız, bir kuruş', npIssue: 'Sayı {n}', npPop: 'Nüfus', npEarned: 'Kazanç', npHappy: 'Mutluluk', npBuilt: 'Yeni yapı',
    npBites: 'Kısa kısa', npWx: 'Hava', npTom: 'Yarın: {w}', npMarket: 'Pazar', npMk: 'Bugün rağbette, ×1,6 fiyat', npAd: 'İlan', npPrev: 'Önceki', npNext: 'Sonraki', newsArchive: 'Arşiv',
    newsNone: 'İlk sayı yarın sabah çıkıyor.', npLede1: '{c} dün bütün gün bunu konuştu; fırın kuyruğunda da, iskelede de.', npLede2: 'Muhabirimiz günü {c} sokaklarında geçirdi. İşte olup bitenler.',
    npLede3: 'Haber yayıldıkça {c} kahvehanelerinde çay bardakları tokuştu.',
    nkHist: 'Tarihi gün', nkOpen: 'Açılış', nkPop: 'Nüfus', nkTitle: 'Yeni unvan', nkCol: 'Koleksiyon', nkSci: 'Bilim', nkCity: 'Kent yaşamı', nkTrade: 'Ticaret', nkHall: 'Belediye', nkFest: 'Şenlik', nkSea: 'Denizden', nkWx: 'Hava', nkSky: 'Gökyüzü', nkNews: 'Gündem',
    nlGrow: '{n} yeni komşu kasabaya taşındı', nlHappy: 'Sokaklarda bayram havası: mutluluk %{h}', nlSad: 'Kasabada homurtu var: mutluluk %{h} seviyesine düştü', nlBuilt: 'İnşaat sezonu: {n} yeni yapı yükseldi',
    nlQuiet1: '{c} için sakin bir gün', nlQuiet2: 'Martılar, simit ve güneş: olağan bir gün', nlQuiet3: 'Yazacak haber yok, bu da iyi haber',
    nbTour: '{n} turist kasabayı gezdi', nbBuilt: '{n} yeni yapı açıldı', nbLeft: '{n} kişi bavulunu toplayıp gitti', nbNone: 'Meydandaki güvercinler yoğun bir gün geçirdi.',
    pStudent: 'Öğrenci', pRetired: 'Emekli', pCourier: 'Kurye', pAge: '{n} yaş', unfollow: 'Bırak', followHome: 'İçeri girdi. Görüşürüz!', followTip: 'Bir vatandaşı takip ediyorsun. Haritayı kaydırınca bırakırsın.',
    faHouseOf: '{f} ailesinin evi', faHome1: 'Komşulara el sallıyor', faHome2: 'Kapı önünde komşuyla sohbet ediyor', faHome3: 'Durup evin kedisini seviyor',
    faShop1: 'Vitrinlere göz atıyor', faShop2: 'Sıcak bir şeyler alıyor', faShop3: 'Her zamanki gibi fiyat karşılaştırıyor',
    faServ1: 'Çalışanlara selam veriyor', faServ2: 'Sırada bekliyor',
    faNat1: 'Ağaçların gölgesinde yürüyor', faNat2: 'Çiçekleri kokluyor', faNat3: 'Kuşları dinliyor',
    faDec1: 'Fotoğraf çekiyor', faDec2: 'Durup manzarayı seyrediyor', faInd1: 'Sabah vardiyasına yetişmeye çalışıyor', faInd2: 'Vardiyadan eve dönüyor', faUtil: 'Makinelerin uğultusunu dinliyor', faKid: 'Kocaman makinelere hayranlıkla bakıyor', faWalk: 'Yürüyor',
    faRain: 'Şemsiyesiyle yürüyor', faBike: 'Kasabada pedal çeviriyor', faNight: 'Lambaların altında akşam yürüyüşünde', faSchool: 'Okula gidiyor', faMorning: 'Sabah yürüyüşünde', faWork: 'İşe gidiyor',
    faLunch: 'Öğle arasında', faHomeward: 'Eve dönüyor', faStroll: 'Kasabada dolaşıyor',
    claimed: 'Alındı', albMsGot: 'Keşif ödülü', albumBuild: 'Henüz kurmadın. İnşa menüsünden kurabilirsin.', albumUnk: '{s} aşamasında açılır. Şehrin büyüdükçe kilidi kalkar.',
    acCost: 'Fiyat', acOwn: 'Şehrinde', acPop: 'Nüfus', acJobs: 'İş', acInc: 'Gelir/dk', acHap: 'Mutluluk', acPol: 'Kirlilik', acTour: 'Turist', acLevels: 'Seviyeler', acLv: 'Seviye {n}',
    acShow: 'Haritada göster', acNone: 'Şu an şehrinde bundan yok.',
    records: 'Rekorlar', recTip: 'Şehrinin en iyi anları ve hangi gün yaşandıkları.', recPop: 'En kalabalık', recGold: 'En çok altın', recNet: 'En iyi gelir/dk', recHap: 'En mutlu', recTotals: 'Tüm zamanlar',
    recDays: 'Gün', recEarned: 'Kazanılan altın', recBuilt: 'Kurulan yapı', recUp: 'Yükseltme', recRoads: 'Döşenen yol', recPlanted: 'Dikilen ağaç', recReq: 'Karşılanan istek', recFest: 'Festival', recVoy: 'Sefer', recOrd: 'Teslim edilen sipariş', recNews: 'Gazete sayısı',
  });
})();
