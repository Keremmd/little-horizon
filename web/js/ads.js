/* Rewarded ads: "watch 3 ads, earn gold" in the shop.
 * The iOS shell loads and shows Google AdMob rewarded videos (RewardedAds in GameView.swift) and reports
 * LH.ads.onState('ready'|'fail') and LH.ads.onDone(earned). This side counts the ads that were watched to the
 * end (kept in the meta file, so the count survives restarts and city switches) and pays the gold shown on the
 * card into the open city after every third one. The reward grows with the city's stage.
 * Browser builds have no ads; `?iapdemo` fakes them for tests. */
(function () {
  const LH = window.LH, UI = LH.ui;
  const NEED = 3;
  const REWARD = [300, 600, 1000, 1800, 3000, 4500, 6500]; // by stage: Mezra … Ufuk Şehri
  const tr = () => LH.lang === 'tr';
  const demo = /[?&]iapdemo\b/.test(location.search);
  const bridge = () => { try { return (window.__LH_NATIVE__ && window.webkit.messageHandlers.lh) || null; } catch (e) { return null; } };
  const post = (m) => { const b = bridge(); if (!b) return false; try { b.postMessage(m); return true; } catch (e) { return false; } };

  const ads = { status: 'idle', need: NEED };
  const box = () => { const m = LH.game.meta(); m.ads = m.ads || { n: 0, total: 0, gold: 0 }; return m.ads; };
  const inCity = () => !!(LH.state && !LH.state.demo && !document.body.classList.contains('menu'));
  const changed = () => { if (UI.sheet === 'store' || UI.sheet === 'wheel') UI.rerender(); };

  ads.count = () => { try { return box().n || 0; } catch (e) { return 0; } };
  // in the title menu the open state is the demo town: use the stage of the city that opens on Continue
  const stage = () => { if (inCity()) return LH.state.stage || 0; try { const d = LH.game.peek(LH.game.meta().last || 'main'); return (d && d.stage) || 0; } catch (e) { return 0; } };
  ads.reward = () => REWARD[Math.max(0, Math.min(REWARD.length - 1, stage()))];

  // ask the shell for an ad (once it has one it keeps it until shown)
  ads.load = function (loud) {
    if (ads.status === 'ready' || ads.status === 'showing' || (ads.status === 'loading' && !loud)) return;
    if (demo) { ads.status = 'ready'; return; }
    if (!post({ type: 'ads.load' })) { ads.status = 'unavailable'; return; }
    ads.status = 'loading';
    clearTimeout(ads.timer);
    ads.timer = setTimeout(() => { if (ads.status === 'loading') { ads.status = 'unavailable'; changed(); } }, 15000);
  };
  ads.onState = function (s) {
    clearTimeout(ads.timer);
    if (ads.status === 'showing') return;
    ads.status = s === 'ready' ? 'ready' : 'unavailable';
    changed();
  };

  // purpose: 'gold' (the 3-ad card) or a function(earned) for one-off rewards (piggy bank, extra wheel spin)
  ads.show = function (purpose) {
    if (ads.status !== 'ready' || !inCity()) return false;
    ads.purpose = typeof purpose === 'function' ? purpose : null;
    ads.status = 'showing'; changed();
    try { LH.audio.suspend(); } catch (e) { /* no audio */ }
    if (demo) { setTimeout(() => ads.onDone(true), 600); return; }
    if (!post({ type: 'ads.show' })) ads.onDone(false);
    return true;
  };
  ads.ready = () => ads.status === 'ready' && inCity();

  // the ad was closed; `earned` only when it was watched to the end
  ads.onDone = function (earned) {
    try { LH.audio.resume(); } catch (e) { /* no audio */ }
    ads.status = demo ? 'ready' : 'loading';
    if (!demo) { clearTimeout(ads.timer); ads.timer = setTimeout(() => { if (ads.status === 'loading') { ads.status = 'unavailable'; changed(); } }, 15000); }
    const k = UI.kit, s = box();
    const fn = ads.purpose; ads.purpose = null;
    if (fn) { try { fn(!!earned); } catch (e) { console.error(e); } if (!earned) UI.toast(`${k.ic('info')} ${tr() ? 'Reklam yarıda kaldı, ödül verilmedi.' : 'The ad was not finished, so there is no reward.'}`, '', 2600); changed(); return; }
    if (!earned) { changed(); UI.toast(`${k.ic('info')} ${tr() ? 'Reklam yarıda kaldı, sayılmadı.' : 'The ad was not finished, so it did not count.'}`, '', 2600); return; }
    s.n = (s.n || 0) + 1; s.total = (s.total || 0) + 1;
    if (s.n >= NEED && inCity()) {
      const g = ads.reward();
      s.n = 0; s.gold = (s.gold || 0) + g;
      LH.state.gold += g;
      LH.game.save();
      k.sfx('coin'); k.haptic('heavy'); UI.refreshHUD();
      UI.toast(`${k.coin} ${tr() ? `+${LH.short(g)} altın kazandın!` : `You earned ${LH.short(g)} gold!`}`, 'good', 3200);
    } else {
      k.sfx('select'); k.haptic('light');
      const left = NEED - s.n;
      UI.toast(`${k.ic('check')} ${tr() ? `${s.n}/${NEED} tamam · ${left} reklam daha` : `${s.n}/${NEED} done · ${left} more to go`}`, 'good', 2400);
    }
    LH.game.saveMeta();
    changed();
  };

  // where the law asks for consent (EEA, UK), Settings offers the form again (GameView.swift, Google UMP)
  ads.onPrivacy = function (req) { ads.privacy = !!req; if (UI.sheet === 'settings') UI.rerender(); };
  const prevSettings = UI.RENDERERS && UI.RENDERERS.settings;
  if (prevSettings) UI.RENDERERS.settings = function (body) {
    prevSettings.apply(this, arguments);
    if (!ads.privacy) return;
    const hp = body.querySelector('[data-hap]'), line = hp && hp.closest('.line'); if (!line) return;
    line.insertAdjacentHTML('afterend', `<div class="line"><span class="k">${tr() ? 'Reklam gizlilik seçenekleri' : 'Ad privacy options'}</span><button class="btn sm" data-adpriv>${tr() ? 'Aç' : 'Open'}</button></div>`);
    body.querySelector('[data-adpriv]').onclick = () => post({ type: 'ads.privacy' });
  };
  LH.ads = ads;

  // ---- the shop card ----------------------------------------------------------------------------
  const R = UI.RENDERERS, prev = R.store;
  if (!prev) return;
  R.store = function (body, arg) {
    prev.call(this, body, arg);
    try { card(body); } catch (e) { console.error(e); }
    UI.kit.hydrateIcons(body);
  };
  function card(body) {
    const k = UI.kit, city = inCity();
    if (city) ads.load();
    const n = ads.count(), st = ads.status, g = ads.reward();
    const pips = Array.from({ length: NEED }, (_, i) => `<span class="ad-pip ${i < n ? 'on' : ''} ${i === n && st === 'showing' ? 'now' : ''}">${i < n ? k.ic('check') : i + 1}</span>`).join('<i class="ad-line"></i>');
    let btn, note = '';
    if (!city) { btn = `<button class="btn big" disabled>${k.ic('play')}${tr() ? 'Reklam izle' : 'Watch an ad'}</button>`; note = tr() ? 'Bir şehir açınca izleyebilirsin.' : 'Open a city to watch.'; }
    else if (st === 'ready') btn = `<button class="btn primary big" data-ad>${k.ic('play')}${tr() ? `Reklam izle · ${n + 1}/${NEED}` : `Watch ad · ${n + 1}/${NEED}`}</button>`;
    else if (st === 'showing' || st === 'loading' || st === 'idle') btn = `<button class="btn primary big" disabled><span class="spin"></span>${tr() ? 'Reklam hazırlanıyor' : 'Getting an ad ready'}</button>`;
    else { btn = `<button class="btn big" data-ad-retry>${tr() ? 'Tekrar dene' : 'Try again'}</button>`; note = navigator.onLine === false ? (tr() ? 'İnternet yok. Bağlanınca reklam izleyebilirsin.' : 'You are offline. Connect to watch an ad.') : (tr() ? 'Şu an gösterilecek reklam yok, biraz sonra tekrar dene.' : 'No ad to show right now. Try again in a little while.'); }
    const html = `<div class="adcard">
      <div class="ad-top"><span class="ad-ic">${k.ic('play')}</span>
        <div><small>${tr() ? 'Ücretsiz altın' : 'Free gold'}</small><h3>${tr() ? `${NEED} reklam izle` : `Watch ${NEED} ads`}</h3></div>
        <div class="ad-prize">${k.coin}<b>+${LH.short(g)}</b><small>${tr() ? 'altın' : 'gold'}</small></div></div>
      <div class="ad-pips">${pips}</div>
      ${btn}${note ? `<p class="ad-note">${note}</p>` : ''}
      <p class="ad-fine">${tr() ? `Her ${NEED} reklamda bir ödül. Ödül şehrin büyüdükçe artar.` : `One reward every ${NEED} ads. The reward grows with your city.`}</p>
    </div>`;
    const anchor = body.querySelector('.fpack');
    if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else body.querySelector('.sh-head').insertAdjacentHTML('afterend', html);
    const a = body.querySelector('[data-ad]');
    if (a) a.onclick = (e) => { e.stopPropagation(); k.sfx('select'); k.haptic('light'); ads.show('gold'); };
    const r = body.querySelector('[data-ad-retry]');
    if (r) r.onclick = (e) => { e.stopPropagation(); k.sfx('tap'); ads.load(true); changed(); };
  }
})();
