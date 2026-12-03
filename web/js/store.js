/* In-app purchases: four gold packs and the one-time Founder Pack.
 * Payment runs through StoreKit in the iOS shell. The page shows only the prices StoreKit returns and credits a
 * purchase only when the shell reports a verified transaction. Every transaction id is remembered in the meta
 * file, so a purchase that is reported twice (app killed before finish, restore, Ask to Buy) is credited once.
 * Purchased gold waits in `meta.iap.bank` until a city is open, then goes into that city's treasury.
 * Browser builds have no store; `?iapdemo` fakes one for tests. */
(function () {
  const LH = window.LH;
  const FOUNDER = 'lh.founder';
  const PRODUCTS = [
    { id: 'lh.gold.1500', gold: 1500, coins: 1 },
    { id: 'lh.gold.5000', gold: 5000, coins: 2, tag: 'popular' },
    { id: 'lh.gold.12000', gold: 12000, coins: 3 },
    { id: 'lh.gold.30000', gold: 30000, coins: 4, tag: 'best' },
  ];
  const FOUNDER_GOLD = 5000;
  const DEMO_PRICES = { 'lh.gold.1500': '₺39,99', 'lh.gold.5000': '₺99,99', 'lh.gold.12000': '₺199,99', 'lh.gold.30000': '₺399,99', [FOUNDER]: '₺149,99', 'lh.pack.coast': '₺119,99', 'lh.pack.winter': '₺119,99', 'lh.supporter': '₺39,99' };
  // one-time products (owned for good, restorable); life.js adds the cosmetic packs and the supporter pack
  const NONCONS = [FOUNDER];

  const iap = { products: PRODUCTS, nonCons: NONCONS, founder: FOUNDER, founderGold: FOUNDER_GOLD, prices: {}, status: 'idle', busy: null, restoring: false };
  const demo = /[?&]iapdemo\b/.test(location.search);
  const bridge = () => { try { return (window.__LH_NATIVE__ && window.webkit.messageHandlers.lh) || null; } catch (e) { return null; } };
  const post = (m) => { const b = bridge(); if (!b) return false; try { b.postMessage(m); return true; } catch (e) { return false; } };
  const changed = () => { if (LH.ui && LH.ui.iapChanged) LH.ui.iapChanged(); };
  function box() {
    const m = LH.game.meta();
    m.iap = m.iap || {};
    m.iap.owned = m.iap.owned || []; m.iap.tx = m.iap.tx || []; m.iap.bank = m.iap.bank || 0;
    return m.iap;
  }

  iap.ids = () => PRODUCTS.map((p) => p.id).concat(NONCONS);
  iap.owns = (id) => { try { return box().owned.includes(id); } catch (e) { return false; } };
  iap.isFounder = () => iap.owns(FOUNDER);
  iap.demo = demo;

  // ask the shell for localized prices (once; again after a failure)
  // Once the store has been found offline, the shop shows that at once and asks again quietly in the
  // background (or with spinners when the player taps "Try again").
  iap.load = function (loud) {
    if (iap.status === 'ready' || iap.asking) return;
    if (demo) { Object.assign(iap.prices, DEMO_PRICES); iap.status = 'ready'; return; }
    if (!post({ type: 'iap.products', ids: iap.ids() })) { iap.status = 'unavailable'; return; }
    iap.asking = true;
    if (iap.status !== 'unavailable' || loud) iap.status = 'loading';
    clearTimeout(iap.timer);
    iap.timer = setTimeout(() => { iap.asking = false; if (iap.status !== 'ready') { iap.status = 'unavailable'; changed(); } }, 8000);
  };
  iap.onProducts = function (list) {
    clearTimeout(iap.timer);
    iap.asking = false;
    (list || []).forEach((p) => { iap.prices[p.id] = p.price; });
    const was = iap.status;
    iap.status = list && list.length ? 'ready' : 'unavailable';
    if (iap.status !== was) changed();
  };

  iap.buy = function (id) {
    if (iap.busy || iap.status !== 'ready') return;
    if (NONCONS.includes(id) && iap.owns(id)) return;
    iap.busy = id; changed();
    if (demo) { setTimeout(() => { iap.deliver(id, 'demo-' + Date.now()); iap.onResult(id, 'ok'); }, 500); return; }
    if (!post({ type: 'iap.buy', id })) { iap.busy = null; changed(); }
  };
  // ok | cancel | pending (Ask to Buy, bank check) | fail
  iap.onResult = function (id, status) {
    iap.busy = null;
    changed();
    if (LH.ui && LH.ui.onPurchaseResult) LH.ui.onPurchaseResult(id, status);
  };

  // a verified transaction from the shell; `restored` marks one that was already paid for on another install
  iap.deliver = function (id, tx, restored) {
    const s = box();
    tx = String(tx);
    if (s.tx.includes(tx)) { post({ type: 'iap.finish', tx }); return; }
    const p = PRODUCTS.find((x) => x.id === id);
    let gold = 0;
    if (p) gold = p.gold;
    else if (NONCONS.includes(id)) { if (!s.owned.includes(id)) s.owned.push(id); if (id === FOUNDER && !restored) gold = FOUNDER_GOLD; }
    else return; // unknown product: leave it unfinished so a later version can credit it
    s.bank += gold;
    s.tx.push(tx); if (s.tx.length > 400) s.tx.splice(0, s.tx.length - 400);
    LH.game.saveMeta();
    post({ type: 'iap.finish', tx });
    const credited = iap.flush();
    if (LH.ui && LH.ui.onPurchase) LH.ui.onPurchase(id, gold, credited);
    changed();
  };

  // purchased gold goes into the open city (never the title-screen demo city)
  iap.flush = function () {
    const s = box(), st = LH.state;
    if (!s.bank || !st || st.demo || document.body.classList.contains('menu')) return 0;
    const g = s.bank;
    st.gold += g;
    LH.game.save();
    s.bank = 0;
    LH.game.saveMeta();
    return g;
  };
  iap.banked = () => { try { return box().bank; } catch (e) { return 0; } };

  // product ids the App Store says this Apple ID owns (non-consumables); sent at launch and after a restore
  iap.entitled = function (ids, restoring) {
    const s = box();
    let added = 0;
    for (const id of ids || []) if (NONCONS.includes(id) && !s.owned.includes(id)) { s.owned.push(id); added++; }
    if (added) LH.game.saveMeta();
    if (restoring) { iap.restoring = false; if (LH.ui && LH.ui.onRestored) LH.ui.onRestored((ids || []).length, added); }
    changed();
  };
  iap.restore = function () {
    if (iap.restoring) return;
    if (demo) { iap.restoring = true; changed(); setTimeout(() => iap.entitled([], true), 400); return; }
    if (post({ type: 'iap.restore' })) { iap.restoring = true; changed(); } else if (LH.ui && LH.ui.onRestored) LH.ui.onRestored(-1, 0);
  };

  LH.iap = iap;
  // tell the shell the page can take transactions now (it then reports unfinished ones and entitlements)
  window.addEventListener('load', () => post({ type: 'iap.ready' }));
})();
