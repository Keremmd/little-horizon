/* Sets, missions, achievements and citizen requests for the shops, industry and services added in the later rounds
 * (dairy, creamery, apiary, oil press, quarry, brickworks, glass and marble works, textile, shipyard, refinery, data
 * centre, robotics; barber, florist, bookshop, tea garden, simit, bank, stock exchange, bowling, open-air cinema,
 * zoo, aquarium, fun park, cruise port…). Loaded after every building file, so all ids exist.
 * New goal types: 'kinds' (how many different building types of a category the city has) and 'cat' (how many
 * buildings of a category). Nothing here gates a stage (req: false), so older saves are never held back. */
(function () {
  const LH = window.LH, G = LH.game;
  const N = (en, tr) => ({ en, tr });
  const has = (id) => !!LH.DEFS[id];

  // ---------- goal types ----------
  const prev = G.progress;
  G.progress = function (g) {
    const st = LH.state;
    if (g.t === 'kinds') return [LH.DEF_LIST.filter((d) => d.cat === g.cat && !d.tool && (st.counts[d.id] || 0) > 0).length, g.n];
    if (g.t === 'cat') return [st.catCounts[g.cat] || 0, g.n];
    return prev.call(this, g);
  };

  // ---------- neighbourhood sets ----------
  const SETS = [
    { id: 'esnaf', e: '💈', r: 5, g: [['barber'], ['florist', 'bookshop'], ['simit', 'teagarden', 'pharmacy']], bonus: { inc: 0.2, hap: 3 },
      name: N('Corner Shops', 'Mahalle Esnafı'), desc: N('Shops in the set +20%, homes nearby +3 happiness.', 'Setteki dükkanlar +%20, yakındaki evler +3 mutluluk.') },
    { id: 'dairyfarm', e: '🧀', r: 6, g: [['dairy'], ['creamery'], ['farm', 'chickens']], bonus: { inc: 0.25 },
      name: N('Dairy Farm', 'Süt Çiftliği'), desc: N('Dairy, creamery and farm +25%.', 'Mandıra, peynirhane ve çiftlik +%25.') },
    { id: 'olive', e: '🫒', r: 6, g: [['olivegrove'], ['oilpress'], ['bazaar', 'grocery', 'seacafe']], bonus: { inc: 0.2, tour: 4 },
      name: N('Olive Estate', 'Zeytin Bahçesi'), desc: N('Set income +20%, attraction +4.', 'Set geliri +%20, çekicilik +4.') },
    { id: 'honey', e: '🐝', r: 5, g: [['apiary'], ['lavender', 'sunflowers', 'tulips'], ['bazaar', 'grocery', 'bakery']], bonus: { inc: 0.25 },
      name: N('Honey and Flowers', 'Bal ve Çiçek'), desc: N('Apiary and shop +25%.', 'Arı çiftliği ve dükkan +%25.') },
    { id: 'craft', e: '🏺', r: 6, g: [['glassworks', 'marbleworks'], ['workshop', 'furniture'], ['bazaar', 'grandbazaar']], bonus: { inc: 0.2, tour: 6 },
      name: N('Craft Street', 'Zanaat Sokağı'), desc: N('Set income +20%, attraction +6.', 'Set geliri +%20, çekicilik +6.') },
    { id: 'materials', e: '🧱', r: 7, g: [['quarry', 'mine'], ['brickworks'], ['sawmill']], bonus: { inc: 0.2 },
      name: N('Builders\' Yard', 'Yapı Malzemecileri'), desc: N('Quarry, brickworks and sawmill +20%.', 'Taş ocağı, tuğla ve kereste +%20.') },
    { id: 'shipyard', e: '⛵', r: 7, g: [['shipyard'], ['fishhut', 'fishboat', 'fishfarm'], ['coastguard', 'lighthouse']], bonus: { inc: 0.2, tour: 5 },
      name: N('Shipyard Harbour', 'Tersane Limanı'), desc: N('Set income +20%, attraction +5.', 'Set geliri +%20, çekicilik +5.') },
    { id: 'fishbread', e: '🐟', r: 5, g: [['fishboat'], ['seacafe', 'teagarden', 'simit'], ['pier', 'ferry']], bonus: { inc: 0.25, tour: 8 },
      name: N('Fish & Bread Quay', 'Balık Ekmek İskelesi'), desc: N('Set income +25%, attraction +8.', 'Set geliri +%25, çekicilik +8.') },
    { id: 'textiles', e: '🧵', r: 7, g: [['textile'], ['mall', 'supermarket', 'bazaar'], ['warehouse']], bonus: { inc: 0.2 },
      name: N('Fashion Row', 'Moda Sokağı'), desc: N('Textile mill, store and warehouse +20%.', 'Tekstil, mağaza ve depo +%20.') },
    { id: 'fun', e: '🎳', r: 5, g: [['bowling'], ['openaircinema', 'cinema'], ['icecream', 'simit', 'cafe']], bonus: { inc: 0.2, hap: 4 },
      name: N('Night Out', 'Eğlence Sokağı'), desc: N('Set income +20%, homes nearby +4 happiness.', 'Set geliri +%20, yakındaki evler +4 mutluluk.') },
    { id: 'family', e: '🎠', r: 7, g: [['zoo', 'aquarium', 'funpark'], ['carousel', 'playground'], ['icecream', 'simit', 'restaurant']], bonus: { hap: 3, tour: 12 },
      name: N('Family Day Out', 'Aile Gezisi'), desc: N('Homes nearby +3 happiness, attraction +12.', 'Yakındaki evler +3 mutluluk, çekicilik +12.') },
    { id: 'finance', e: '🏦', r: 6, g: [['bank'], ['stockex'], ['office', 'convention']], bonus: { inc: 0.25 },
      name: N('Financial District', 'Finans Merkezi'), desc: N('Bank, exchange and office +25%.', 'Banka, borsa ve ofis +%25.') },
    { id: 'techvalley', e: '💾', r: 7, g: [['datacenter'], ['robotics', 'techpark'], ['university', 'sciencecenter']], bonus: { inc: 0.2, rp: 4 },
      name: N('Tech Valley', 'Teknoloji Vadisi'), desc: N('Set income +20%, +4 research points/min.', 'Set geliri +%20, +4 AP/dk.') },
  ].filter((s) => s.g.every((grp) => grp.some(has)));
  for (const s of SETS) { s.g = s.g.map((grp) => grp.filter(has)); if (!LH.SETS.some((x) => x.id === s.id)) LH.SETS.push(s); }
  // "every set" follows the longer list
  const all = LH.ACHIEVEMENTS.find((a) => a.id === 'setsAll'); if (all) { all.n = LH.SETS.length; all.reward = { gold: 25000 }; }

  // ---------- missions ----------
  const MS = (stage, id, g, title, reward) => { if ((g.id && !has(g.id)) || (g.ids && !g.ids.every(has))) return; LH.MISSIONS.push(Object.assign({ stage, req: false, title }, g, { of: g.id, id, reward })); };
  // Hamlet
  MS(0, 'n0a', { t: 'count', id: 'teagarden', n: 1 }, N('Open a tea garden', 'Bir çay bahçesi aç'), { gold: 150 });
  MS(0, 'n0b', { t: 'countAll', ids: ['barber', 'florist'] }, N('Bring a barber and a florist to town', 'Kasabaya berber ve çiçekçi getir'), { gold: 220 });
  MS(0, 'n0c', { t: 'count', id: 'chickens', n: 2 }, N('Build 2 chicken coops', '2 kümes kur'), { gold: 120 });
  // Village
  MS(1, 'n1a', { t: 'count', id: 'dairy', n: 1 }, N('Start a dairy', 'Bir mandıra kur'), { gold: 400 });
  MS(1, 'n1b', { t: 'count', id: 'oilpress', n: 1 }, N('Press your own olive oil', 'Kendi zeytinyağını sık'), { gold: 400 });
  MS(1, 'n1c', { t: 'count', id: 'apiary', n: 1 }, N('Keep bees', 'Arı çiftliği kur'), { gold: 300 });
  MS(1, 'n1d', { t: 'countAll', ids: ['quarry', 'brickworks', 'sawmill'] }, N('Make building materials: quarry, bricks, timber', 'Yapı malzemesi üret: taş ocağı, tuğla, kereste'), { gold: 800 });
  MS(1, 'n1e', { t: 'kinds', cat: 'shops', n: 8 }, N('Open 8 different kinds of shop', '8 farklı türde dükkan aç'), { gold: 600 });
  // Town
  MS(2, 'n2a', { t: 'count', id: 'creamery', n: 1 }, N('Turn milk into cheese', 'Sütü peynire çevir: peynirhane aç'), { gold: 900 });
  MS(2, 'n2b', { t: 'count', id: 'shipyard', n: 1 }, N('Build a small shipyard', 'Küçük bir tersane kur'), { gold: 1200 });
  MS(2, 'n2c', { t: 'countAll', ids: ['glassworks', 'marbleworks', 'textile'] }, N('Glass, marble and textiles: open all three', 'Cam, mermer ve tekstil: üçünü de aç'), { gold: 1600 });
  MS(2, 'n2d', { t: 'countAll', ids: ['bowling', 'openaircinema'] }, N('A night out: bowling and an open-air cinema', 'Eğlence gecesi: bowling ve açık hava sineması'), { gold: 1000 });
  MS(2, 'n2e', { t: 'count', id: 'bank', n: 1 }, N('Open the town bank', 'Kasabanın bankasını aç'), { gold: 2000 });
  MS(2, 'n2f', { t: 'kinds', cat: 'industry', n: 10 }, N('Run 10 different kinds of industry', '10 farklı sanayi tesisi işlet'), { gold: 1500 });
  // City
  MS(3, 'n3a', { t: 'count', id: 'refinery', n: 1 }, N('Build a refinery', 'Bir rafineri kur'), { gold: 2500 });
  MS(3, 'n3b', { t: 'countAny', ids: ['zoo', 'aquarium', 'funpark'], n: 2 }, N('Two family attractions: zoo, aquarium or fun park', 'İki aile eğlencesi: hayvanat bahçesi, akvaryum ya da lunapark'), { gold: 3000 });
  MS(3, 'n3c', { t: 'count', id: 'cruiseport', n: 1 }, N('Welcome cruise ships', 'Kruvaziyer limanı aç'), { gold: 3000 });
  MS(3, 'n3d', { t: 'kinds', cat: 'shops', n: 18 }, N('18 different kinds of shop', '18 farklı türde dükkan'), { gold: 3000 });
  MS(3, 'n3e', { t: 'cat', cat: 'industry', n: 25 }, N('25 industrial buildings', '25 sanayi binası'), { gold: 2500 });
  // Metropolis
  MS(4, 'n4a', { t: 'count', id: 'datacenter', n: 1 }, N('Switch on a data centre', 'Bir veri merkezi aç'), { gold: 6000 });
  MS(4, 'n4b', { t: 'count', id: 'stockex', n: 1 }, N('Ring the bell at the stock exchange', 'Borsayı aç'), { gold: 8000 });
  MS(4, 'n4c', { t: 'sets', n: 8 }, N('Complete 8 different sets', '8 farklı set tamamla'), { gold: 8000 });
  // Megacity, Horizon City
  MS(5, 'n5a', { t: 'count', id: 'robotics', n: 1 }, N('Build a robotics factory', 'Bir robot fabrikası kur'), { gold: 15000 });
  MS(5, 'n5b', { t: 'kinds', cat: 'industry', n: 25 }, N('25 different kinds of industry', '25 farklı sanayi tesisi'), { gold: 20000 });
  MS(6, 'n6a', { t: 'sets', n: 15 }, N('Complete 15 different sets', '15 farklı set tamamla'), { gold: 50000 });

  // ---------- achievements ----------
  const AC = (id, icon, g, title, reward) => { if ((g.id && !has(g.id)) || (g.ids && !g.ids.every(has))) return; LH.ACHIEVEMENTS.push(Object.assign({ icon, title }, g, { of: g.id, id, reward })); };
  [[10, 600], [20, 2500], [30, 8000]].forEach(([n, r]) => AC('kshop' + n, 'shop', { t: 'kinds', cat: 'shops', n }, N(`High street: ${n} kinds of shop`, `Çarşı: ${n} çeşit dükkan`), { gold: r }));
  [[8, 600], [16, 2500], [25, 8000]].forEach(([n, r]) => AC('kind' + n, 'factory', { t: 'kinds', cat: 'industry', n }, N(`Industrialist: ${n} kinds of industry`, `Sanayici: ${n} çeşit tesis`), { gold: r }));
  [[15, 3000], [28, 12000]].forEach(([n, r]) => AC('ksvc' + n, 'shield', { t: 'kinds', cat: 'services', n }, N(`Public servant: ${n} kinds of service`, `Kamu hizmeti: ${n} çeşit hizmet`), { gold: r }));
  [[8, 1500], [16, 6000]].forEach(([n, r]) => AC('khome' + n, 'home', { t: 'kinds', cat: 'homes', n }, N(`Mixed neighbourhood: ${n} kinds of home`, `Renkli mahalle: ${n} çeşit konut`), { gold: r }));
  AC('cshop60', 'shop', { t: 'cat', cat: 'shops', n: 60 }, N('Trade hub: 60 shops', 'Ticaret merkezi: 60 dükkan'), { gold: 5000 });
  AC('cind50', 'factory', { t: 'cat', cat: 'industry', n: 50 }, N('Factory town: 50 industrial buildings', 'Fabrikalar şehri: 50 sanayi binası'), { gold: 5000 });
  AC('cheese3', 'star', { t: 'count', id: 'creamery', n: 3 }, N('Cheese country: 3 creameries', 'Peynir diyarı: 3 peynirhane'), { gold: 2000 });
  AC('bees5', 'blossom', { t: 'count', id: 'apiary', n: 5 }, N('Honey town: 5 apiaries', 'Bal kasabası: 5 arı çiftliği'), { gold: 1500 });
  AC('olive10', 'leaf', { t: 'count', id: 'olivegrove', n: 10 }, N('Olive country: 10 groves', 'Zeytin diyarı: 10 zeytinlik'), { gold: 1500 });
  AC('tea5', 'smile', { t: 'count', id: 'teagarden', n: 5 }, N('Tea lover: 5 tea gardens', 'Çaycı: 5 çay bahçesi'), { gold: 800 });
  AC('builder3', 'cube', { t: 'countAll', ids: ['quarry', 'brickworks', 'sawmill', 'mine'] }, N('Builders\' merchant: quarry, bricks, timber, mine', 'Yapı ustası: taş ocağı, tuğla, kereste, maden'), { gold: 2500 });
  AC('finance', 'bank', { t: 'countAll', ids: ['bank', 'stockex'] }, N('Money talks: bank and stock exchange', 'Para piyasası: banka ve borsa'), { gold: 10000 });
  AC('family3', 'star', { t: 'countAll', ids: ['zoo', 'aquarium', 'funpark'] }, N('Family favourite: zoo, aquarium and fun park', 'Ailelerin gözdesi: hayvanat bahçesi, akvaryum, lunapark'), { gold: 8000 });
  AC('hightech', 'bolt', { t: 'countAll', ids: ['datacenter', 'robotics', 'techpark'] }, N('High tech: data centre, robots, campus', 'Yüksek teknoloji: veri merkezi, robot, kampüs'), { gold: 20000 });
  AC('sets10', 'trophy', { t: 'sets', n: 10 }, N('Neighbourhood master: 10 sets', 'Komşuluk ustası: 10 set'), { gold: 6000 });

  // ---------- citizen requests ----------
  const RQ = (r) => { if (r.ids.some(has) && !LH.REQUESTS.some((x) => x.id === r.id)) { r.ids = r.ids.filter(has); LH.REQUESTS.push(r); } };
  RQ({ id: 'barber', e: '💈', stage: 0, r: 6, ids: ['barber'], text: N('My hair is down to my shoulders. Is there no barber?', 'Saçım omzuma indi. Bir berber yok mu?'), icon: 'face' });
  RQ({ id: 'tea', e: '🫖', stage: 0, r: 6, ids: ['teagarden', 'seacafe', 'simit'], text: N('A tea garden for the evenings would be perfect.', 'Akşamları çay içecek bir bahçe olsa ne güzel olurdu.'), icon: 'smile' });
  RQ({ id: 'books', e: '📚', stage: 1, r: 7, ids: ['bookshop', 'library'], text: N('I have read every book in the house twice.', 'Evdeki bütün kitapları iki kez okudum.'), icon: 'book' });
  RQ({ id: 'nightout', e: '🎳', stage: 2, r: 8, ids: ['bowling', 'openaircinema', 'cinema', 'funpark'], text: N('There is nothing to do on Saturday night!', 'Cumartesi akşamı yapacak hiçbir şey yok!'), icon: 'star' });
})();
