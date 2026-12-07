/* Civic life (loaded after ads.js):
 *  - municipal elections every TERM game days from Köy on. Six days before, the mayor picks one of three campaign
 *    promises (a timed goal). The vote follows happiness and trust; keeping a promise raises trust, breaking it
 *    lowers it. A win pays a bonus and +5% income for a term; a loss locks two policies for a term.
 *  - piggy bank: a share of every minute's income drops into it; once full it is broken with one rewarded ad.
 *  - daily lucky wheel: one free spin a day, one more for an ad. Prizes: gold, research points or a decoration.
 * State: st.x.elec, st.x.piggy (per city), meta.wheel (per device, by local date). */
(function () {
  const LH = window.LH, G = LH.game, UI = LH.ui, R = LH.render, A = LH.ART;
  const N = (en, tr) => ({ en, tr });
  const tr = () => LH.lang === 'tr', L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const pc = (v) => (tr() ? `%${v}` : `${v}%`); // %55 in Turkish, 55% in English
  const K = () => UI.kit, ic = (n) => UI.kit.ic(n);
  const S = () => LH.state;
  const X = () => { const st = S(); st.x = st.x || {}; return st.x; };
  const live = () => { const st = S(); return !!(st && !st.demo && !document.body.classList.contains('menu')); };
  const short = (n) => (LH.short ? LH.short(n) : fmt(n));
  const scale = () => (G.evScale ? G.evScale() : 1);
  const r10 = (n) => Math.round(n / 10) * 10;

  // ======================================================================================
  // elections and promises
  // ======================================================================================
  const TERM = 10, CAMPAIGN = 6, PROMISE_DAYS = 5;
  const RIVALS = ['Şükrü Bey', 'Nermin Hanım', 'Kadir Bey', 'Selma Hanım', 'Tarık Bey', 'Filiz Hanım', 'Orhan Bey', 'Gülay Hanım'];
  const built = (st, test) => { let n = 0; for (const b of st.blist) if (!(b.bt > 0) && test(b, LH.DEFS[b.id])) n++; return n; };
  const PARKS = new Set(['park', 'bigpark', 'garden', 'zengarden', 'botanic', 'playground', 'picnic', 'hedgemaze', 'pond', 'fountain', 'plaza', 'gazebo', 'flowers', 'tulips', 'sunflowers', 'lavender', 'skygarden']);
  const svcIs = (...ids) => (b, d) => ids.includes(d.svc);
  // each promise: base(st) is a snapshot when it is chosen; need(st, base) the target; cur(st, base) the progress
  const PROMS = [
    { id: 'parks', stage: 1, icon: 'tree', text: N('Open {n} parks or gardens', '{n} park ya da bahçe aç'),
      base: (st) => built(st, (b) => PARKS.has(b.id)), need: (st) => (st.stage < 3 ? 2 : 3), cur: (st, p) => built(st, (b) => PARKS.has(b.id)) - p.base },
    { id: 'homes', stage: 1, icon: 'home', text: N('Build {n} new homes', '{n} yeni konut yap'),
      base: (st) => built(st, (b, d) => d.cat === 'homes'), need: (st) => 3 + st.stage * 2, cur: (st, p) => built(st, (b, d) => d.cat === 'homes') - p.base },
    { id: 'happy', stage: 1, icon: 'smile', text: N('Raise happiness to {n}%', 'Mutluluğu %{n} seviyesine çıkar'),
      base: () => 0, need: (st) => Math.min(88, Math.max(45, Math.round(st.happy) + 6)), cur: (st) => Math.floor(st.happy), abs: true },
    { id: 'pop', stage: 1, icon: 'person', text: N('Grow to {n} residents', 'Nüfusu {n} kişiye çıkar'),
      base: () => 0, need: (st) => Math.round((st.pop * 1.12 + 12) / 5) * 5, cur: (st) => Math.floor(st.pop), abs: true },
    { id: 'school', stage: 1, icon: 'book', text: N('Open a school or kindergarten', 'Bir okul ya da kreş aç'),
      base: (st) => built(st, svcIs('school', 'uni')), need: () => 1, cur: (st, p) => built(st, svcIs('school', 'uni')) - p.base },
    { id: 'safety', stage: 1, icon: 'shield', text: N('Open a police or fire station', 'Bir karakol ya da itfaiye aç'),
      base: (st) => built(st, svcIs('police', 'fire')), need: () => 1, cur: (st, p) => built(st, svcIs('police', 'fire')) - p.base },
    { id: 'health', stage: 2, icon: 'heart', text: N('Open a clinic, pharmacy or hospital', 'Bir sağlık ocağı, eczane ya da hastane aç'),
      base: (st) => built(st, svcIs('health')), need: () => 1, cur: (st, p) => built(st, svcIs('health')) - p.base },
    { id: 'income', stage: 2, icon: 'coin', text: N('Reach +{n} gold a minute', 'Net geliri dakikada +{n} altına çıkar'),
      base: () => 0, need: (st) => r10(Math.max(60, (st.econ.net || 0) * 1.15 + 40)), cur: (st) => Math.floor(st.econ.net || 0), abs: true, gold: true },
    { id: 'line', stage: 2, icon: 'bus', text: N('Open a new bus or tram line', 'Yeni bir otobüs ya da tramvay hattı aç'),
      base: (st) => st.lines.length, need: () => 1, cur: (st, p) => st.lines.length - p.base, ok: (st) => built(st, (b) => b.id === 'busstop' || b.id === 'tramstop') >= 1 },
    { id: 'trash', stage: 1, icon: 'recycle', text: N('Get all the rubbish collected', 'Şehirdeki bütün çöpü topla'),
      base: () => 0, need: () => 1, cur: () => (LH.infra && LH.infra.trash && LH.infra.trash().left <= 0.01 ? 1 : 0), ok: () => !!(LH.infra && LH.infra.trash && LH.infra.trash().left > 0.01) },
    { id: 'culture', stage: 2, icon: 'star', text: N('Open a museum, library or culture centre', 'Bir müze, kütüphane ya da kültür merkezi aç'),
      base: (st) => built(st, svcIs('culture', 'library')), need: () => 1, cur: (st, p) => built(st, svcIs('culture', 'library')) - p.base },
  ];
  const promDef = (id) => PROMS.find((p) => p.id === id);
  const promText = (p) => L(promDef(p.id).text).replace('{n}', promDef(p.id).gold ? fmt(p.n) : fmt(p.n));
  const promProg = (st, p) => { const d = promDef(p.id); const c = d.cur(st, p); return Math.max(0, Math.min(1, d.abs ? c / p.n : c / p.n)); };

  function E() {
    const st = S(), x = X();
    if (!x.elec) x.elec = { next: st.day + TERM, trust: 55, term: 1, prom: null, offers: null, res: null, lock: null, mandate: 0, wins: 0, losses: 0, rival: RIVALS[Math.floor(Math.random() * RIVALS.length)] };
    return x.elec;
  }
  const active = () => { const st = S(); return !!(st && !st.demo && st.stage >= 1 && st.pop >= 20); };
  const civic = (LH.civic = {});
  civic.TERM = TERM;
  civic.daysLeft = () => Math.max(0, E().next - S().day);
  // the poll: what the vote would be today (without the luck of the day)
  civic.poll = function () {
    const st = S(), e = E(), p = e.prom;
    const bonus = p ? (p.done ? 8 : p.failed ? -8 : 0) : -4;
    return Math.max(12, Math.min(92, Math.round(0.5 * st.happy + 0.5 * e.trust + bonus)));
  };
  function makeOffers() {
    const st = S();
    const pool = PROMS.filter((d) => d.stage <= st.stage && (!d.ok || d.ok(st)));
    const out = [];
    while (pool.length && out.length < 3) {
      const d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      const base = d.base(st), n = d.need(st, { base });
      const o = { id: d.id, base, n };
      if (d.cur(st, o) >= n) continue; // already true: no promise at all
      out.push(o);
    }
    return out;
  }
  civic.choose = function (i) {
    const st = S(), e = E(), o = e.offers && e.offers[i];
    if (!o) return false;
    e.prom = Object.assign({}, o, { from: st.day, until: st.day + PROMISE_DAYS, done: false, failed: false });
    e.offers = null;
    G.save();
    return true;
  };
  const promReward = () => r10(60 * scale());
  function checkPromise(st, e) {
    const p = e.prom;
    if (!p || p.done || p.failed) return;
    const d = promDef(p.id);
    if (!d) { e.prom = null; return; }
    if (d.cur(st, p) >= p.n) {
      p.done = true; e.trust = Math.min(100, e.trust + 15);
      const g = promReward(); st.gold += g;
      K().sfx('mission'); K().haptic('medium');
      UI.toast(`${ic('check')} ${tr() ? `Vaat tutuldu: ${promText(p)} · Güven +15 · +${short(g)} altın` : `Promise kept: ${promText(p)} · Trust +15 · +${short(g)} gold`}`, 'good', 4200);
      UI.refreshHUD();
    }
  }
  function lockPolicies(e) {
    const life = LH.life; if (!life || !LH.POLICIES) return [];
    const st = S(), on = life.policies().slice();
    const avail = LH.POLICIES.filter((p) => p.stage <= st.stage).map((p) => p.id);
    const pick = [];
    const from = on.length ? on : avail;
    while (pick.length < 2 && from.length) pick.push(from.splice(Math.floor(Math.random() * from.length), 1)[0]);
    while (pick.length < 2) { const left = avail.filter((id) => !pick.includes(id)); if (!left.length) break; pick.push(left[Math.floor(Math.random() * left.length)]); }
    if (st.x.pol) st.x.pol = st.x.pol.filter((id) => !pick.includes(id));
    e.lock = { until: st.day + TERM, ids: pick };
    return pick;
  }
  function holdElection(st, e) {
    const luck = Math.round((Math.random() * 2 - 1) * 3);
    const pct = Math.max(12, Math.min(94, civic.poll() + luck));
    const win = pct >= 50;
    const res = { day: st.day, term: e.term, pct, win, rival: e.rival, prom: e.prom ? { id: e.prom.id, n: e.prom.n, done: e.prom.done } : null };
    if (win) {
      res.gold = r10(300 * scale());
      st.gold += res.gold;
      e.mandate = st.day + TERM;
      e.trust = Math.min(100, e.trust + 5);
      e.wins = (e.wins || 0) + 1;
    } else {
      res.locked = lockPolicies(e);
      e.trust = Math.max(40, e.trust);
      e.losses = (e.losses || 0) + 1;
    }
    e.res = res; e.term++; e.next = st.day + TERM; e.prom = null; e.offers = null;
    e.rival = RIVALS[Math.floor(Math.random() * RIVALS.length)];
    G.refresh(); G.save();
    setTimeout(() => resultDialog(res), 700);
  }
  G.hooks.day.push((st) => {
    if (!active()) { if (st.x && st.x.elec && st.x.elec.next <= st.day) st.x.elec.next = st.day + 3; return; }
    const e = E();
    e.trust = Math.max(0, Math.min(100, e.trust + (st.happy - e.trust) * 0.12));
    if (e.lock && st.day >= e.lock.until) { e.lock = null; UI.toast(`${ic('flag')} ${tr() ? 'Politika kilidi kalktı.' : 'Policies are unlocked again.'}`, 'good', 3000); }
    const p = e.prom;
    if (p && !p.done && !p.failed && st.day > p.until) {
      p.failed = true; e.trust = Math.max(0, e.trust - 15);
      UI.toast(`${ic('info')} ${tr() ? `Vaat tutulmadı: ${promText(p)} · Güven −15` : `Promise broken: ${promText(p)} · Trust −15`}`, 'bad', 4200);
    }
    if (st.day >= e.next) { holdElection(st, e); return; }
    const left = e.next - st.day;
    if (left <= CAMPAIGN && !e.prom && !e.offers && e.campTerm !== e.term) {
      e.campTerm = e.term; e.offers = makeOffers();
      if (e.offers.length) setTimeout(() => campaignDialog(), 900); else e.offers = null;
    }
    if (left === 1) UI.toast(`${ic('flag')} ${tr() ? `Yarın seçim var! Anket: %${civic.poll()}` : `Election tomorrow! Poll: ${civic.poll()}%`}`, '', 3600);
  });
  G.hooks.sec.push((st) => { if (st.x && st.x.elec && active()) checkPromise(st, st.x.elec); });
  G.hooks.load.push((st) => { if (st.x && st.x.elec && st.x.elec.next < st.day) st.x.elec.next = st.day + 2; });
  // a winning mandate: +5% on all income for a term
  G.hooks.fx.push((st) => (st.x && st.x.elec && st.x.elec.mandate > st.day ? { all: 1.05 } : null));

  // locked policies cannot be switched on during the term after a lost election
  civic.locked = (id) => { const st = S(); const e = st && st.x && st.x.elec; return !!(e && e.lock && st.day < e.lock.until && e.lock.ids.includes(id)); };
  if (LH.life && LH.life.togglePolicy) {
    const tog = LH.life.togglePolicy;
    LH.life.togglePolicy = function (id) {
      if (civic.locked(id) && !LH.life.policies().includes(id)) { UI.toast(`${ic('lock')} ${tr() ? 'Seçim kaybı yüzünden bu dönem kilitli.' : 'Locked for this term after the lost election.'}`, 'bad', 2600); return false; }
      return tog.apply(this, arguments);
    };
  }

  // ---- dialogs ----
  function dlg(html) {
    let el = document.getElementById('storyDlg');
    if (!el) { el = document.createElement('div'); el.id = 'storyDlg'; el.className = 'ui'; document.body.appendChild(el); }
    el.innerHTML = html; K().hydrateIcons(el); el.hidden = false;
    el.onclick = (e) => { if (e.target === el) el.hidden = true; };
    return el;
  }
  function campaignDialog() {
    if (!live()) return;
    const e = E(); if (!e.offers || !e.offers.length) return;
    const el = dlg(`<div class="sd-card elx"><div class="sd-top" style="background:#dce8d2">${K().avatar('muhtar', 92)}</div>
      <p class="sd-kick">${tr() ? `Seçime ${civic.daysLeft()} gün · ${E().term}. dönem` : `${civic.daysLeft()} days to the election · term ${E().term}`}</p>
      <p class="sd-text">${tr() ? `“Başkanım, seçim yaklaşıyor. Rakibin ${e.rival}. Halka bir söz verelim; ${PROMISE_DAYS} günde tutarsak güven artar.”` : `“Mayor, the election is coming. Your rival is ${e.rival}. Let us make the town a promise; keep it within ${PROMISE_DAYS} days and trust goes up.”`}</p>
      <div class="elx-offers">${e.offers.map((o, i) => `<button class="elx-off" data-pick="${i}"><span class="eo-ic">${ic(promDef(o.id).icon)}</span><span><b>${promText(o)}</b><small>${tr() ? `${PROMISE_DAYS} gün · Güven +15 · +${short(promReward())} altın` : `${PROMISE_DAYS} days · Trust +15 · +${short(promReward())} gold`}</small></span></button>`).join('')}</div>
      <button class="linkbtn" data-later>${tr() ? 'Sonra seçerim' : 'Decide later'}</button></div>`);
    K().sfx('mission'); K().haptic('light');
    el.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => { civic.choose(+b.dataset.pick); el.hidden = true; K().sfx('select'); K().haptic('medium'); UI.toast(`${ic('flag')} ${tr() ? 'Söz verildi!' : 'Promise made!'} ${promText(E().prom)}`, 'good', 3000); if (UI.sheet === 'election') UI.rerender(); }));
    el.querySelector('[data-later]').onclick = () => { el.hidden = true; K().sfx('tap'); };
  }
  civic.campaignDialog = campaignDialog;
  function resultDialog(res) {
    if (!live()) return;
    const you = res.pct, them = 100 - res.pct;
    const lockNames = (res.locked || []).map((id) => { const p = LH.POLICIES.find((q) => q.id === id); return p ? L(p.name) : id; });
    const el = dlg(`<div class="sd-card elx"><p class="sd-kick">${tr() ? `${res.term}. dönem seçim sonucu` : `Election result · term ${res.term}`}</p>
      <h3 class="elx-h">${res.win ? (tr() ? 'Yeniden seçildin!' : 'You were re-elected!') : (tr() ? 'Seçimi kaybettin' : 'You lost the election')}</h3>
      <div class="elx-vote"><div class="ev-row"><span>${tr() ? 'Sen' : 'You'}</span><b>${pc(you)}</b></div><div class="ev-bar"><i class="me" style="--w:${you}%"></i><i class="them" style="--w:${them}%"></i></div><div class="ev-row"><span>${res.rival}</span><b>${pc(them)}</b></div></div>
      ${res.win ? `<ul class="elx-gain"><li>${K().coin}<span>+${short(res.gold)} ${tr() ? 'altın kutlama bütçesi' : 'gold for the celebration'}</span></li><li>${ic('up')}<span>${tr() ? `${TERM} gün boyunca tüm gelir +%5` : `All income +5% for ${TERM} days`}</span></li></ul>`
        : `<ul class="elx-gain bad"><li>${ic('lock')}<span>${tr() ? `${TERM} gün kilitli: ${lockNames.join(', ')}` : `Locked for ${TERM} days: ${lockNames.join(', ')}`}</span></li><li>${ic('info')}<span>${tr() ? 'Mutluluğu ve güveni artırırsan bir sonraki seçimi kazanabilirsin.' : 'Raise happiness and trust to win the next one.'}</span></li></ul>`}
      <button class="btn primary big" data-ok>${tr() ? 'Tamam' : 'OK'}</button></div>`);
    requestAnimationFrame(() => { const bar = el.querySelector('.ev-bar'); if (bar) bar.classList.add('go'); }); // another dialog may have taken its place this frame
    K().sfx(res.win ? 'stage' : 'error'); K().haptic(res.win ? 'heavy' : 'medium');
    el.querySelector('[data-ok]').onclick = () => { el.hidden = true; K().sfx('tap'); UI.refreshHUD(); };
  }

  // ---- the Election sheet ----
  UI.RENDERERS.election = function (body) {
    const st = S(), k = K();
    if (!active()) {
      body.innerHTML = `<div class="sh-head"><h2>${tr() ? 'Seçim' : 'Election'}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
        <p class="voy-intro">${tr() ? 'Seçimler, yerleşim Köy olunca ve 20 kişiyi geçince başlar. Her 10 günde bir halk oy verir.' : 'Elections start once the town is a Village with 20+ residents. The town votes every 10 days.'}</p>`;
      body.querySelector('[data-x]').onclick = () => UI.closeSheet();
      return;
    }
    const e = E(), poll = civic.poll(), left = civic.daysLeft(), p = e.prom;
    const meter = (v, cls) => `<span class="meter ${cls || ''}"><span style="width:${v}%"></span></span>`;
    body.innerHTML = `<div class="sh-head"><h2>${tr() ? 'Seçim' : 'Election'}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="elx-card"><div class="ec-top"><div><small>${tr() ? `${e.term}. dönem` : `Term ${e.term}`}</small><h3>${left ? (tr() ? `Seçime ${left} gün` : `${left} days to go`) : (tr() ? 'Seçim bugün' : 'Election today')}</h3></div>
        <div class="ec-poll ${poll >= 50 ? 'up' : 'down'}"><small>${tr() ? 'Anket' : 'Poll'}</small><b>${pc(poll)}</b></div></div>
        <div class="kpi"><div><small>${tr() ? 'Güven' : 'Trust'}</small><b>${pc(Math.round(e.trust))}</b>${meter(e.trust)}</div><div><small>${tr() ? 'Mutluluk' : 'Happiness'}</small><b>${pc(Math.round(st.happy))}</b>${meter(st.happy, 'amber')}</div></div>
        <p class="ec-rival">${ic('person')}${tr() ? `Rakip aday: <b>${e.rival}</b>` : `Rival: <b>${e.rival}</b>`}</p></div>
      ${p ? `<div class="group"><h3>${tr() ? 'Vaadin' : 'Your promise'}</h3><div class="elx-prom ${p.done ? 'ok' : p.failed ? 'bad' : ''}"><span class="eo-ic">${ic(p.done ? 'check' : promDef(p.id).icon)}</span><div><b>${promText(p)}</b>
          <small>${p.done ? (tr() ? 'Tutuldu · güven +15' : 'Kept · trust +15') : p.failed ? (tr() ? 'Tutulmadı · güven −15' : 'Broken · trust −15') : (tr() ? `${Math.max(0, p.until - st.day + 1)} gün kaldı` : `${Math.max(0, p.until - st.day + 1)} days left`)}</small>
          ${!p.done && !p.failed ? meter(promProg(st, p) * 100) : ''}</div></div></div>` : ''}
      ${e.offers && e.offers.length ? `<div class="group"><h3>${tr() ? 'Bir söz ver' : 'Make a promise'}</h3><div class="elx-offers">${e.offers.map((o, i) => `<button class="elx-off" data-pick="${i}"><span class="eo-ic">${ic(promDef(o.id).icon)}</span><span><b>${promText(o)}</b><small>${PROMISE_DAYS} ${tr() ? 'gün' : 'days'}</small></span></button>`).join('')}</div></div>`
        : !p ? `<p class="voy-intro">${tr() ? `Seçimden ${CAMPAIGN} gün önce kampanya başlar ve bir vaat seçersin.` : `The campaign starts ${CAMPAIGN} days before the vote; then you pick a promise.`}</p>` : ''}
      ${e.mandate > st.day ? `<div class="status ok">${ic('up')}${tr() ? `Güçlü yetki: tüm gelir +%5 (${e.mandate - st.day} gün)` : `Strong mandate: all income +5% (${e.mandate - st.day} days)`}</div>` : ''}
      ${e.lock && st.day < e.lock.until ? `<div class="status warn">${ic('lock')}${tr() ? `Kilitli politikalar (${e.lock.until - st.day} gün): ` : `Locked policies (${e.lock.until - st.day} days): `}${e.lock.ids.map((id) => L((LH.POLICIES.find((q) => q.id === id) || {}).name)).join(', ')}</div>` : ''}
      ${e.res ? `<div class="group"><h3>${tr() ? 'Son seçim' : 'Last election'}</h3><div class="line"><span class="k">${e.res.win ? (tr() ? 'Kazandın' : 'Won') : (tr() ? 'Kaybettin' : 'Lost')} · ${e.res.rival}</span><b>${pc(e.res.pct)}</b></div>
        <div class="line"><span class="k">${tr() ? 'Kazanılan / kaybedilen' : 'Won / lost'}</span><b>${e.wins || 0} / ${e.losses || 0}</b></div></div>` : ''}
      <p class="fine">${tr() ? 'Oy oranı mutluluğun ve güvenin ortalamasıdır; tutulan vaat oy kazandırır, tutulmayan kaybettirir. %50 ve üstü kazanır.' : 'The vote is the average of happiness and trust; a kept promise wins votes, a broken one loses them. 50% or more wins.'}</p>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => { civic.choose(+b.dataset.pick); k.sfx('select'); k.haptic('medium'); UI.rerender(); }));
  };
  // ways in: City Hall, the Policies sheet and the Economy sheet
  UI.infoHooks.push((b, def, building) => (b.id === 'cityhall' && !building ? `<div class="actions" style="margin-bottom:12px"><button class="btn dark" data-elopen>${ic('flag')}${tr() ? 'Seçim' : 'Election'}${active() ? ` · ${tr() ? `${civic.daysLeft()} gün` : `${civic.daysLeft()} d`}` : ''}</button></div>` : ''));
  UI.infoWire.push((body) => { const p = body.querySelector('[data-elopen]'); if (p) p.onclick = () => { K().sfx('tap'); UI.openSheet('election'); }; });
  const wrap = (name, fn) => { const o = UI.RENDERERS[name]; if (!o) return; UI.RENDERERS[name] = function (body, arg) { o.call(this, body, arg); try { fn(body, arg); } catch (e) { console.error(e); } K().hydrateIcons(body); }; };
  wrap('policies', (body) => {
    const st = S();
    if (active()) {
      const e = E();
      body.querySelector('.sh-head').insertAdjacentHTML('afterend', `<button class="elx-mini" data-elopen2>${ic('flag')}<span><b>${tr() ? `Seçime ${civic.daysLeft()} gün` : `${civic.daysLeft()} days to the election`}</b><small>${tr() ? `Anket %${civic.poll()} · Güven %${Math.round(e.trust)}` : `Poll ${civic.poll()}% · Trust ${Math.round(e.trust)}%`}</small></span>${ic('chev')}</button>`);
      body.querySelector('[data-elopen2]').onclick = (ev) => { ev.stopPropagation(); K().sfx('tap'); UI.openSheet('election'); };
    }
    const e = st.x && st.x.elec;
    if (e && e.lock && st.day < e.lock.until) body.querySelectorAll('[data-pol]').forEach((t) => {
      if (!e.lock.ids.includes(t.dataset.pol)) return;
      t.disabled = true; const row = t.closest('.pol'); row.classList.add('elx-locked');
      const pc = row.querySelector('.pc'); if (pc) pc.innerHTML = `${ic('lock')}${tr() ? `Seçim kaybı · ${e.lock.until - st.day} gün` : `Lost election · ${e.lock.until - st.day} d`}`;
    });
  });
  wrap('economy', (body) => {
    if (!active() || LH.ui.eTab && LH.ui.eTab !== 'overview') return;
    const acts = body.querySelector('[data-open="policies"]');
    const html = `<button class="elx-mini" data-elopen3>${ic('flag')}<span><b>${tr() ? `Seçim · ${civic.daysLeft()} gün` : `Election · ${civic.daysLeft()} days`}</b><small>${tr() ? `Anket %${civic.poll()}` : `Poll ${civic.poll()}%`}</small></span>${ic('chev')}</button>`;
    if (acts) acts.closest('.actions').insertAdjacentHTML('beforebegin', html); else return;
    body.querySelector('[data-elopen3]').onclick = (ev) => { ev.stopPropagation(); K().sfx('tap'); UI.openSheet('election'); };
  });

  // ======================================================================================
  // piggy bank
  // ======================================================================================
  const PIG_CAP = [150, 400, 900, 1600, 2800, 4500, 7000];
  const piggy = () => { const x = X(); x.piggy = x.piggy || { v: 0, told: false }; return x.piggy; };
  civic.pigCap = () => PIG_CAP[Math.min(PIG_CAP.length - 1, S().stage || 0)];
  civic.piggy = () => { const p = piggy(); return { v: Math.min(p.v, civic.pigCap()), cap: civic.pigCap(), full: p.v >= civic.pigCap() }; };
  G.hooks.sec.push((st) => {
    if (st.demo) return;
    const p = piggy(), cap = civic.pigCap();
    if (p.v >= cap) { p.v = cap; return; }
    const inc = Math.max(0, (st.econ && st.econ.net) || 0);
    p.v = Math.min(cap, p.v + (inc * 0.2) / 60);
    if (p.v >= cap && !p.told) { p.told = true; setTimeout(() => { UI.toast(`🐷 ${tr() ? `Kumbara doldu! ${short(cap)} altın seni bekliyor (Mağaza).` : `Piggy bank is full! ${short(cap)} gold is waiting (Shop).`}`, 'good', 4200); hudDot(); }, 200); }
  });
  civic.breakPiggy = function () {
    const p = piggy();
    if (p.v < civic.pigCap() || !LH.ads) return false;
    return LH.ads.show((ok) => {
      if (!ok) return;
      const st = S(), g = Math.round(Math.min(p.v, civic.pigCap()));
      st.gold += g; p.v = 0; p.told = false; G.save();
      K().sfx('coin'); K().haptic('heavy'); UI.refreshHUD(); hudDot();
      UI.toast(`🐷 ${tr() ? `Kumbara kırıldı: +${short(g)} altın!` : `Piggy bank broken: +${short(g)} gold!`}`, 'good', 3400);
    });
  };

  // ======================================================================================
  // lucky wheel
  // ======================================================================================
  // wheel decorations: souvenirs that only the wheel gives
  function B(id, o) { o.id = id; o.cat = 'decor'; o.size = 1; o.stage = 0; o.souvenir = true; o.lockLabel = N('Lucky wheel prize', 'Şans çarkı ödülü'); o.lockHint = N('Win it on the daily lucky wheel (Shop).', 'Günlük şans çarkından kazanılır (Mağaza).'); LH.DEF_LIST.push(o); LH.DEFS[id] = o; return o; }
  const box = (u, v, w, d, h, c, o) => Object.assign({ k: 'box', u, v, w, d, h, c }, o || {});
  const cyl = (u, v, r, h, c, o) => Object.assign({ k: 'cyl', u, v, r, h, c }, o || {});
  const flat = (pts, c, o) => Object.assign({ k: 'flat', pts, c }, o || {});
  const ell = (u, v, ru, rv, c) => flat(Array.from({ length: 16 }, (_, i) => [u + Math.cos((i / 16) * Math.PI * 2) * ru, v + Math.sin((i / 16) * Math.PI * 2) * rv]), c);
  const tree = (u, v, s, kind) => ({ k: 'tree', u, v, s, kind: kind || 'oak' });
  const P = (k, o) => Object.assign({ k }, o);
  B('nazartree', { cost: 250, name: N('Evil-Eye Tree', 'Nazar Ağacı'), desc: N('A little tree hung with blue evil-eye beads. Keeps bad luck away.', 'Mavi nazar boncuklarıyla süslü küçük ağaç. Kötü şansı uzak tutar.'), lv: [{ hap: { r: 3, v: 3 } }] });
  A.nazartree = () => [ell(.5, .55, .34, .3, '#b9d39a'), ell(.5, .55, .16, .14, '#a58a63'), tree(.5, .55, 1.05, 'oak'), P('xnazar', { u: .5, v: .55, z: 22, r: .2, n: 10 })];
  B('clover', { cost: 300, name: N('Four-Leaf Clover', 'Dört Yapraklı Yonca'), desc: N('A clipped hedge shaped like a lucky four-leaf clover.', 'Uğurlu dört yapraklı yonca biçiminde budanmış çit bitkisi.'), lv: [{ hap: { r: 3, v: 3 } }] });
  A.clover = () => [ell(.5, .5, .44, .4, '#c7dca8'), box(.48, .62, .04, .3, 2, '#5f8f4a', { roof: { t: 'flat', c: '#6f9f56' } }),
    cyl(.36, .42, .14, 5, '#4f9a4a', { topc: '#69b25f' }), cyl(.64, .42, .14, 5, '#4f9a4a', { topc: '#69b25f' }), cyl(.36, .64, .14, 5, '#4f9a4a', { topc: '#69b25f' }), cyl(.64, .64, .14, 5, '#4f9a4a', { topc: '#69b25f' }),
    cyl(.5, .53, .06, 6, '#5aa457', { topc: '#e8c873' })];
  B('pinwheels', { cost: 280, name: N('Pinwheel Garden', 'Rüzgâr Gülü Bahçesi'), desc: N('Coloured pinwheels spin over a flower bed.', 'Çiçek tarhının üstünde renkli rüzgâr gülleri döner.'), lv: [{ hap: { r: 3, v: 3 } }] });
  A.pinwheels = () => [ell(.5, .5, .42, .38, '#b9d39a'), P('blooms', { u0: .2, u1: .8, v0: .3, v1: .75 }),
    P('xpinwheel', { u: .3, v: .4, h: 16, sp: 2.2 }), P('xpinwheel', { u: .66, v: .36, h: 20, sp: -2.8, cols: ['#a283c9', '#e58fb0', '#e8b84a', '#5f97c9'] }), P('xpinwheel', { u: .5, v: .7, h: 13, sp: 3.1, cols: ['#7db37a', '#e2685a', '#f1efe6', '#e8b84a'] })];
  const DECOR = ['nazartree', 'clover', 'pinwheels'];
  // the golden wheel's one-in-a-hundred prize: a 2×2 monument with an upright wheel of fortune that turns
  const FW = B('fortunewheel', { cost: 500, unique: true, tour: 8, name: N('Fortune Wheel Monument', 'Talih Çarkı Anıtı'),
    desc: N('The rarest prize in the game: a gilded wheel of fortune that turns over a marble plaza and a ring of water. Its jewel bulbs chase round at night.', 'Oyundaki en nadir ödül: mermer meydanda, su halkasının ortasında dönen yaldızlı bir talih çarkı. Geceleri mücevher ampulleri sırayla yanar.'),
    lv: [{ hap: { r: 7, v: 12 } }] });
  Object.assign(FW, { size: 2, lockLabel: N('Golden wheel · 1% chance', 'Altın çark · %1 şans'), lockHint: N('Only from the golden wheel (ad spin), with a 1% chance.', 'Sadece reklamlı altın çarktan, %1 şansla çıkar.') });
  A.fortunewheel = () => [
    ell(1, 1, .96, .92, '#e9dfc8'), ell(1, 1, .88, .84, '#d6b766'), ell(1, 1, .84, .8, '#f3ecdc'),
    // mosaic ring of little gold and teal tiles
    ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return ell(1 + Math.cos(a) * .74, 1 + Math.sin(a) * .7, .045, .042, i % 2 ? '#3d8a8f' : '#e0b44a'); }),
    ell(1, 1, .62, .58, '#c9b58a'), ell(1, 1, .58, .54, '#7fc0d4'), ell(1, 1, .5, .47, '#9ed2e0'),
    ell(1, 1, .42, .39, '#efe6d2'),
    cyl(1, 1, .34, 3, '#e6dcc6', { topc: '#f4eee0' }), cyl(1, 1, .27, 3, '#d9b55a', { z: 3, topc: '#ecd388' }),
    P('lamp', { u: 1.82, v: .18, h: 22 }), P('lamp', { u: .18, v: 1.82, h: 22 }),
    P('xfortune', { u: 1, v: 1, z: 36, R: 27, sp: 0.35 }),
    tree(1.78, 1.78, .55, 'pine'), P('blooms', { u0: 1.45, u1: 1.85, v0: 1.6, v1: 1.9 }), P('blooms', { u0: 1.6, u1: 1.9, v0: 1.45, v1: 1.85 })];


  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const W = () => { const m = G.meta(); m.wheel = m.wheel || {}; if (m.wheel.date !== today()) { m.wheel = { date: today(), free: false, ad: false }; } return m.wheel; };
  civic.freeSpin = () => { try { return live() && !W().free; } catch (e) { return false; } };
  civic.adSpin = () => { try { return live() && !W().ad; } catch (e) { return false; } };
  const RP = [60, 100, 160, 250, 400, 600, 900];
  // 8 slices clockwise from the top; w: chance weight
  const SLICES = [
    { k: 'gold', m: 60, c: '#f3d27a', w: 22 },
    { k: 'rp', m: 1, c: '#a8c7e6', w: 16 },
    { k: 'gold', m: 150, c: '#e8b84a', w: 16 },
    { k: 'decor', c: '#bfe0b0', w: 8 },
    { k: 'gold', m: 90, c: '#f3d27a', w: 18 },
    { k: 'rp', m: 2, c: '#86b0de', w: 8 },
    { k: 'gold', m: 350, c: '#e8b84a', w: 9 },
    { k: 'gold', m: 800, c: '#e2685a', w: 3, jack: true },
  ];
  // the golden wheel (one spin a day for an ad): only gold, 2.5–3× the free wheel, and the monument at 1%
  const AD_SLICES = [
    { k: 'gold', m: 180, c: '#f6dc8f', w: 26 },
    { k: 'gold', m: 400, c: '#e8b84a', w: 17 },
    { k: 'gold', m: 250, c: '#f6dc8f', w: 22 },
    { k: 'mono', c: '#6d55a8', w: 1, rare: true },
    { k: 'gold', m: 300, c: '#f3d27a', w: 16 },
    { k: 'gold', m: 900, c: '#e0a93a', w: 8 },
    { k: 'gold', m: 600, c: '#f3d27a', w: 8 },
    { k: 'gold', m: 2000, c: '#e2685a', w: 2, jack: true },
  ];
  const slicesOf = (ad) => (ad ? AD_SLICES : SLICES);
  const chance = (list, s) => { const t = list.reduce((a, x) => a + x.w, 0); return (s.w / t) * 100; };
  const sliceVal = (s) => (s.k === 'gold' ? r10(s.m * scale()) : s.k === 'rp' ? RP[Math.min(6, S().stage || 0)] * s.m : 0);
  const sliceLabel = (s) => (s.k === 'gold' ? `${short(sliceVal(s))}` : s.k === 'rp' ? `${sliceVal(s)} AP` : (tr() ? 'Süs' : 'Decor'));
  function pickSlice(list) {
    let tot = 0; for (const s of list) tot += s.w;
    let r = Math.random() * tot;
    for (let i = 0; i < list.length; i++) { r -= list[i].w; if (r <= 0) return i; }
    return 0;
  }
  function grant(i, ad) {
    const st = S(), s = slicesOf(ad)[i], x = X();
    if (s.k === 'mono') {
      x.souv = x.souv || [];
      if (!x.souv.includes('fortunewheel')) { x.souv.push('fortunewheel'); return { decor: 'fortunewheel', mono: true }; }
      const g = r10(3000 * scale()); st.gold += g; return { gold: g, jack: true, had: true };
    }
    if (s.k === 'decor') {
      x.souv = x.souv || [];
      const left = DECOR.filter((id) => !x.souv.includes(id));
      if (left.length) { const id = left[Math.floor(Math.random() * left.length)]; x.souv.push(id); return { decor: id }; }
      const g = r10(250 * scale()); st.gold += g; return { gold: g };
    }
    if (s.k === 'rp') { const v = sliceVal(s); st.research.pts += v; return { rp: v }; }
    const g = sliceVal(s); st.gold += g; return { gold: g, jack: s.jack };
  }
  civic.spinning = false;
  civic.spin = function (useAd) {
    if (civic.spinning || !live()) return;
    const w = W();
    const go = () => {
      const i = pickSlice(slicesOf(useAd));
      civic.spinning = true;
      if (useAd) w.ad = true; else w.free = true;
      G.saveMeta();
      animateWheel(i, () => {
        civic.spinning = false;
        const disc = document.querySelector('.wh-disc'); if (disc) disc.innerHTML = wheelSvg(300, useAd);
        const r = grant(i, useAd); G.save();
        const k = K(); k.sfx(r.jack || r.mono ? 'stage' : 'coin'); k.haptic('heavy'); UI.refreshHUD(); hudDot();
        if (r.mono) setTimeout(() => { try { UI.celebrate(L(FW.name), [FW], tr() ? 'Efsanevi ödül · %1 şans' : 'Legendary prize · 1% chance'); } catch (e) { console.error(e); } }, 900);
        const txt = r.mono ? (tr() ? `İNANILMAZ! %1 şansla Talih Çarkı Anıtı kazandın! İnşa > Süsleme'de.` : `INCREDIBLE! You won the 1% Fortune Wheel Monument! In Build > Decor.`)
          : r.had ? (tr() ? `Talih Çarkı Anıtı zaten sende, yerine +${short(r.gold)} altın!` : `You already have the monument, so +${short(r.gold)} gold instead!`)
          : r.decor ? (tr() ? `Yeni süs: ${L(LH.DEFS[r.decor].name)}! İnşa > Süsleme'de.` : `New decoration: ${L(LH.DEFS[r.decor].name)}! In Build > Decor.`)
          : r.rp ? (tr() ? `+${r.rp} araştırma puanı!` : `+${r.rp} research points!`) : (r.jack ? (tr() ? `BÜYÜK İKRAMİYE! +${short(r.gold)} altın` : `JACKPOT! +${short(r.gold)} gold`) : (tr() ? `+${short(r.gold)} altın!` : `+${short(r.gold)} gold!`));
        UI.toast(`🎡 ${txt}`, 'good', 3800);
        const res = document.querySelector('.wh-result'); if (res) { res.textContent = txt; res.classList.add('on'); }
        setTimeout(() => { if (UI.sheet === 'wheel' || UI.sheet === 'store') UI.rerender(); }, 2200);
      });
    };
    if (useAd) { if (w.ad || !LH.ads || !LH.ads.ready()) return; LH.ads.show((ok) => { if (ok) setTimeout(go, 300); }); }
    else { if (w.free) return; go(); }
  };
  let angle = 0;
  function animateWheel(i, done) {
    const el = document.querySelector('.wh-disc');
    if (el) el.style.transition = 'none';
    const target = 360 - (i * 45 + 22.5); // slice i under the pointer at the top
    const turns = 5 * 360;
    angle = angle - (angle % 360) + turns + target + (Math.random() * 30 - 15);
    if (!el) { setTimeout(done, 50); return; }
    el.style.transition = 'transform 4.2s cubic-bezier(.12,.72,.08,1)';
    el.style.transform = `rotate(${angle}deg)`;
    // clicks while it turns, slowing down
    let t = 0, gap = 60;
    const tick = () => { if (t > 3900) return; K().sfx('tap'); gap *= 1.12; t += gap; setTimeout(tick, gap); };
    tick();
    setTimeout(done, 4300);
  }
  // little pictures for the slices: a coin, a flask, a gift box (drawn round 0,0, about 16px)
  const sliceIcon = (s) => s.k === 'mono'
    ? `<path d="M0 -10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" fill="#ffe27a" stroke="#fff6d0" stroke-width="1.3" stroke-linejoin="round"/>`
    : s.k === 'gold'
    ? `<circle r="8" fill="#f6cf55" stroke="#a8781f" stroke-width="1.6"/><circle r="4.6" fill="none" stroke="#c99a2e" stroke-width="1.2"/>`
    : s.k === 'rp'
      ? `<path d="M-3 -8h6M-2 -8v5l-5.5 9a1.6 1.6 0 0 0 1.4 2.4h12.2a1.6 1.6 0 0 0 1.4-2.4L2 -3v-5" fill="#fff" stroke="#2f5d8a" stroke-width="1.6" stroke-linejoin="round"/><path d="M-5 3h10l2.3 4H-7.3z" fill="#5f97c9"/>`
      : `<rect x="-8" y="-4" width="16" height="12" rx="2" fill="#e2685a" stroke="#9c3f33" stroke-width="1.4"/><rect x="-9" y="-8" width="18" height="5" rx="1.5" fill="#ef8a7c" stroke="#9c3f33" stroke-width="1.4"/><path d="M0 -8v16" stroke="#fff3c4" stroke-width="2.4"/><path d="M0 -8c-3-5-8-3-5 0M0 -8c3-5 8-3 5 0" fill="none" stroke="#9c3f33" stroke-width="1.4"/>`;
  const wheelSvg = (sz, ad) => {
    const r = sz / 2, cx = r, cy = r, list = slicesOf(ad);
    const seg = list.map((s, i) => {
      const a0 = ((i * 45 - 90) * Math.PI) / 180, a1 = (((i + 1) * 45 - 90) * Math.PI) / 180;
      const p0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
      const deg = i * 45 + 22.5, am = ((deg - 90) * Math.PI) / 180, tx = cx + Math.cos(am) * r * 0.62, ty = cy + Math.sin(am) * r * 0.62;
      // labels in the lower half (where the wheel now stands) are turned round so nothing reads upside down
      const at = (((deg + angle) % 360) + 360) % 360, rot = at > 90 && at < 270 ? deg + 180 : deg, flip = rot !== deg;
      const ico = sliceIcon(s), num = s.k === 'decor' ? '' : s.k === 'mono' ? '%' + fmt(Math.round(chance(list, s) * 10) / 10) : short(sliceVal(s));
      const unit = s.k === 'gold' ? (tr() ? 'altın' : 'gold') : s.k === 'rp' ? (tr() ? 'araştırma' : 'research') : s.k === 'mono' ? (tr() ? 'anıt' : 'monument') : (tr() ? 'süs' : 'decor');
      const y0 = flip ? 1 : -1; // icon on the rim side, unit on the hub side
      return `<path d="M${cx},${cy} L${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${r},${r} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)} Z" fill="${s.c}" stroke="#fff" stroke-width="2"/>
        <g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rot})" class="wh-l ${s.jack || s.rare ? 'jack' : ''}">
          <g transform="translate(0 ${num ? y0 * 22 : y0 * 9})">${ico}</g>
          ${num ? `<text y="${y0 * 2 + 1}" text-anchor="middle" dominant-baseline="middle" class="wh-t">${num}</text>` : ''}
          <text y="${num ? y0 * -15 : y0 * -11}" text-anchor="middle" dominant-baseline="middle" class="wh-u">${unit}</text></g>`;
    }).join('');
    const hub = ad ? `<circle cx="${cx}" cy="${cy}" r="${r * 0.16}" fill="#f6d77a" stroke="#b8862a" stroke-width="3"/><path transform="translate(${cx} ${cy}) scale(${(r * 0.011).toFixed(2)})" d="M0 -10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z" fill="#fff8e4"/>`
      : `<circle cx="${cx}" cy="${cy}" r="${r * 0.16}" fill="#fff8e4" stroke="#e0c27a" stroke-width="3"/>`;
    return `<svg viewBox="0 0 ${sz} ${sz}" width="100%" height="100%">${seg}${hub}</svg>`;
  };
  let mode = null; // which wheel the sheet shows: 'free' or 'ad'
  UI.RENDERERS.wheel = function (body) {
    const k = K(), w = W(), ad = LH.ads, city = live();
    if (!mode) mode = !w.free || w.ad ? 'free' : 'ad'; // opens on the wheel that still has a spin
    const isAd = mode === 'ad';
    if (ad && city && !w.ad) ad.load();
    let btn;
    if (!city) btn = `<button class="btn big" disabled>${tr() ? 'Bir şehir açınca çevirebilirsin' : 'Open a city to spin'}</button>`;
    else if (!isAd) btn = !w.free ? `<button class="btn primary big" data-spin>${tr() ? 'Çevir · bedava' : 'Spin · free'}</button>`
      : `<button class="btn big" disabled>${tr() ? 'Bedava çevirme yarın yenilenir' : 'The free spin comes back tomorrow'}</button>`;
    else if (!w.ad) btn = ad && ad.ready() ? `<button class="btn big gold" data-spinad>${ic('play')}${tr() ? 'Reklam izle, altın çarkı çevir' : 'Watch an ad, spin the golden wheel'}</button>`
      : `<button class="btn big gold" disabled><span class="spin"></span>${tr() ? 'Reklam hazırlanıyor' : 'Getting an ad ready'}</button>`;
    else btn = `<button class="btn big" disabled>${tr() ? 'Altın çark yarın yenilenir' : 'The golden wheel comes back tomorrow'}</button>`;
    const has = (id) => (X().souv || []).includes(id);
    const tab = (m, label, dot) => `<button data-mode="${m}" class="${mode === m ? 'on' : ''}">${label}${dot ? '<i class="cv-dot"></i>' : ''}</button>`;
    const intro = isAd
      ? (tr() ? 'Günde 1 kez, bir reklam izleyerek. Sadece altın çıkar ve bedava çarktan 2–3 kat fazladır. %1 şansla da sadece burada çıkan <b>Talih Çarkı Anıtı</b>.' : 'Once a day, for one ad. Gold only, 2–3× the free wheel, and a 1% chance of the <b>Fortune Wheel Monument</b> you can win nowhere else.')
      : (tr() ? 'Her gün 1 bedava çevirme. Altın, araştırma puanı ya da sadece çarktan çıkan süsler kazan.' : 'One free spin every day. Win gold, research points or decorations you can only get here.');
    const prize = isAd
      ? `<div class="wh-mono ${has('fortunewheel') ? 'got' : ''}"><img alt="" src="${R.thumb('fortunewheel', 0)}"><div><small>${tr() ? 'Efsanevi ödül · %1 şans' : 'Legendary prize · 1% chance'}</small><b>${L(FW.name)}</b><span>${has('fortunewheel') ? `${ic('check')} ${tr() ? 'Kazandın! İnşa > Süsleme' : 'Won! Build > Decor'}` : (tr() ? '2×2 anıt · +12 mutluluk · turist çeker' : '2×2 monument · +12 happiness · draws tourists')}</span></div></div>`
      : `<div class="wh-decor">${DECOR.map((id) => `<figure class="${has(id) ? 'got' : ''}"><img alt="" src="${R.thumb(id, 0)}"><figcaption>${has(id) ? ic('check') : ''}${L(LH.DEFS[id].name)}</figcaption></figure>`).join('')}</div>`;
    body.innerHTML = `<div class="sh-head"><h2>${tr() ? 'Şans çarkı' : 'Lucky wheel'}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="seg wh-tabs">${tab('free', tr() ? 'Bedava çark' : 'Free wheel', city && !w.free)}${tab('ad', `${ic('play')}${tr() ? 'Altın çark' : 'Golden wheel'}`, false)}</div>
      <p class="voy-intro">${intro}</p>
      <div class="wh-wrap ${isAd ? 'gold' : ''}"><div class="wh-ptr"></div><div class="wh-disc" style="transform:rotate(${angle}deg)">${wheelSvg(300, isAd)}</div></div>
      <p class="wh-result"></p>
      ${btn}
      ${prize}`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => { if (civic.spinning || mode === b.dataset.mode) return; mode = b.dataset.mode; angle = 0; k.sfx('tap'); k.haptic('light'); UI.rerender(); }; });
    const b1 = body.querySelector('[data-spin]'), b2 = body.querySelector('[data-spinad]');
    if (b1) b1.onclick = () => { b1.disabled = true; k.haptic('light'); civic.spin(false); };
    if (b2) b2.onclick = () => { b2.disabled = true; k.haptic('light'); civic.spin(true); };
    K().hydrateIcons(body);
  };

  // ---- shop cards: piggy bank and the wheel, under the ads card ----
  const pigSvg = (f) => `<svg viewBox="0 0 120 90" class="pig"><defs><clipPath id="pigc"><path d="M22 52c0-20 18-34 40-34s40 14 40 34-16 30-40 30-40-10-40-30z"/></clipPath></defs>
    <path d="M22 52c0-20 18-34 40-34s40 14 40 34-16 30-40 30-40-10-40-30z" fill="#f4b9c4"/>
    <rect x="0" y="${(82 - 62 * f).toFixed(1)}" width="120" height="90" fill="#e8b84a" opacity=".55" clip-path="url(#pigc)"/>
    <path d="M22 52c0-20 18-34 40-34s40 14 40 34-16 30-40 30-40-10-40-30z" fill="none" stroke="#d98a9a" stroke-width="3"/>
    <rect x="50" y="21" width="20" height="4" rx="2" fill="#a85a6a"/><circle cx="84" cy="44" r="3" fill="#5a3a40"/>
    <ellipse cx="101" cy="56" rx="9" ry="7" fill="#f09aab" stroke="#d98a9a" stroke-width="2.5"/><circle cx="99" cy="56" r="1.6" fill="#a85a6a"/><circle cx="104" cy="56" r="1.6" fill="#a85a6a"/>
    <path d="M76 22l6-10 4 13z" fill="#f09aab" stroke="#d98a9a" stroke-width="2"/><rect x="34" y="74" width="9" height="12" rx="3" fill="#f09aab"/><rect x="74" y="74" width="9" height="12" rx="3" fill="#f09aab"/>
    <path d="M22 50c-8-2-10 6-4 8" fill="none" stroke="#d98a9a" stroke-width="2.5" stroke-linecap="round"/></svg>`;
  const prevStore = UI.RENDERERS.store;
  UI.RENDERERS.store = function (body, arg) {
    prevStore.call(this, body, arg);
    try {
      const k = K(), inCity = live();
      const pg = inCity ? civic.piggy() : null, w = (() => { try { return W(); } catch (e) { return { free: true, ad: true }; } })();
      const adReady = LH.ads && LH.ads.ready();
      const pigBtn = !inCity ? `<button class="btn sm" disabled>${tr() ? 'Şehirde' : 'In a city'}</button>`
        : pg.full ? (adReady ? `<button class="btn sm primary" data-pig>${ic('play')}${tr() ? 'Kır' : 'Break'}</button>` : `<button class="btn sm" disabled><span class="spin"></span></button>`)
          : `<button class="btn sm" disabled>${pc(Math.floor((pg.v / pg.cap) * 100))}</button>`;
      const spins = !inCity ? 0 : (!w.free ? 1 : 0); // one spin a day, never more: the golden wheel is an ad bonus, not a spin of its own
      const html = `<div class="cv-row">
        <div class="cv-card pigc ${pg && pg.full ? 'full' : ''}">${pigSvg(pg ? pg.v / pg.cap : 0)}<div class="cv-t"><small>${tr() ? 'Kumbara' : 'Piggy bank'}</small><b>${pg ? `${short(pg.v)} / ${short(pg.cap)}` : '—'}</b>
          <span>${pg && pg.full ? (tr() ? 'Doldu! Bir reklamla kır.' : 'Full! Break it with an ad.') : (tr() ? 'Gelirinin bir kısmı buraya düşer.' : 'A share of your income drops in.')}</span></div>${pigBtn}</div>
        <button class="cv-card whc" data-wheel ${inCity ? '' : 'disabled'}><div class="whm">${wheelSvg(120)}</div><div class="cv-t"><small>${tr() ? 'Şans çarkı' : 'Lucky wheel'}</small><b>${spins ? (tr() ? 'Bugünkü hakkın hazır' : "Today's spin is ready") : (tr() ? 'Yarın yine' : 'Tomorrow')}</b><span>${tr() ? 'Altın, AP ya da süs' : 'Gold, RP or decor'}</span></div>${spins && !w.free ? '<i class="cv-dot"></i>' : ''}</button></div>`;
      const ad = body.querySelector('.adcard'), anchor = ad || body.querySelector('.fpack');
      if (anchor) anchor.insertAdjacentHTML(ad ? 'afterend' : 'beforebegin', html);
      const pb = body.querySelector('[data-pig]'); if (pb) pb.onclick = (e) => { e.stopPropagation(); k.sfx('select'); civic.breakPiggy(); };
      const wb = body.querySelector('[data-wheel]'); if (wb) wb.onclick = (e) => { e.stopPropagation(); k.sfx('tap'); mode = null; UI.openSheet('wheel'); };
    } catch (e) { console.error(e); }
    K().hydrateIcons(body);
  };

  // a dot on the gold pill when a free spin is waiting or the piggy bank is full
  function hudDot() {
    const g = document.querySelector('#res .r.gold'); if (!g) return;
    let d = g.querySelector('.hdot');
    const on = live() && (civic.freeSpin() || (S().x && S().x.piggy && civic.piggy().full));
    if (on && !d) { d = document.createElement('i'); d.className = 'hdot'; g.appendChild(d); }
    if (!on && d) d.remove();
    // sit on the coin's top right corner, clear of the number
    const c = g.querySelector('.coin');
    if (on && d && c) { d.style.left = c.offsetLeft + c.offsetWidth - 7 + 'px'; d.style.top = Math.max(0, c.offsetTop - 3) + 'px'; d.style.right = 'auto'; }
  }
  civic.hudDot = hudDot;
  setInterval(() => { try { hudDot(); } catch (e) { /* not ready */ } }, 3000);
})();
