/* Little Horizon — town life: neighbourhood sets, map surprises, festivals, market demand, shooting stars
   and the city's memories. Loaded after extras.js. */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });

  // ---------- neighbourhood sets ----------
  // g: groups that must all be present within r tiles of the first building; any id in a group counts
  LH.SETS = [
    { id: 'market', e: '🛍️', r: 5, g: [['cafe', 'icecream'], ['bakery'], ['grocery', 'bazaar', 'supermarket']], bonus: { inc: 0.2 },
      name: N('Market Street', 'Çarşı'), desc: N('Shops in the set earn +20%.', 'Setteki dükkanlar +%20 kazanır.') },
    { id: 'garden', e: '🌳', r: 4, g: [['park', 'bigpark', 'garden'], ['playground'], ['bench', 'picnic', 'gazebo']], bonus: { hap: 4 },
      name: N('Neighbourhood Garden', 'Mahalle Bahçesi'), desc: N('Homes nearby +4 happiness.', 'Yakındaki evler +4 mutluluk.') },
    { id: 'safe', e: '🚒', r: 7, g: [['police'], ['fire'], ['clinic', 'hospital']], bonus: { hap: 4 },
      name: N('Safe Quarter', 'Güvenli Mahalle'), desc: N('Homes nearby +4 happiness.', 'Yakındaki evler +4 mutluluk.') },
    { id: 'beachlife', e: '🏖️', r: 5, g: [['beach'], ['beachbar', 'icecream'], ['lifeguard']], bonus: { inc: 0.25, tour: 10 },
      name: N('Beach Life', 'Sahil Keyfi'), desc: N('Set income +25%, attraction +10.', 'Set geliri +%25, çekicilik +10.') },
    { id: 'harbour', e: '⚓', r: 6, g: [['pier'], ['fishfarm', 'cannery'], ['lighthouse']], bonus: { inc: 0.25, tour: 6 },
      name: N('Fishing Harbour', 'Balıkçı Limanı'), desc: N('Set income +25%, attraction +6.', 'Set geliri +%25, çekicilik +6.') },
    { id: 'campus', e: '🎓', r: 6, g: [['school', 'kindergarten'], ['library'], ['park', 'bigpark', 'garden', 'fountain']], bonus: { rp: 2, hap: 2 },
      name: N('Campus', 'Kampüs'), desc: N('+2 research points/min, homes nearby +2 happiness.', '+2 AP/dk, yakındaki evler +2 mutluluk.') },
    { id: 'wine', e: '🍇', r: 6, g: [['vineyard'], ['winery'], ['cafe', 'restaurant']], bonus: { inc: 0.2, tour: 5 },
      name: N('Vineyard Estate', 'Bağ Evi'), desc: N('Vineyard, juice press and café +20%, attraction +5.', 'Bağ, üzüm suyu fabrikası ve kafe +%20, çekicilik +5.') },
    { id: 'culture', e: '🎭', r: 5, g: [['museum', 'cinema', 'opera'], ['fountain', 'statue', 'goldstatue', 'clocktower'], ['plaza']], bonus: { hap: 4, tour: 15 },
      name: N('Culture Square', 'Kültür Meydanı'), desc: N('Homes nearby +4 happiness, attraction +15.', 'Yakındaki evler +4 mutluluk, çekicilik +15.') },
    { id: 'winter', e: '❄️', r: 7, g: [['chalet'], ['skilift', 'icerink'], ['hotspring', 'pension']], bonus: { inc: 0.25, tour: 10 },
      name: N('Winter Village', 'Kış Köyü'), desc: N('Set income +25%, attraction +10.', 'Set geliri +%25, çekicilik +10.') },
  ];

  // ---------- surprises found on the map ----------
  LH.FINDS = {
    shell: { e: '🐚', gold: 30, name: N('A pretty shell', 'Güzel bir deniz kabuğu') },
    bottle: { e: '🍾', gold: 70, name: N('A message in a bottle', 'Şişede bir mektup') },
    mushroom: { e: '🍄', gold: 30, name: N('Wild mushrooms', 'Yabani mantarlar') },
    clover: { e: '🍀', gold: 40, name: N('A four-leaf clover!', 'Dört yapraklı yonca!') },
    kitten: { e: '🐱', gold: 50, name: N('A lost kitten went home', 'Kayıp kedi evine döndü') },
    chest: { e: '🎁', gold: 160, name: N('A forgotten treasure chest', 'Unutulmuş bir hazine sandığı') },
  };
  LH.LETTERS = [
    N('“Whoever finds this: the sunsets here are the best in the world.” — a traveller', '“Kim bulursa: Buranın gün batımı dünyanın en güzeli.” — Bir gezgin'),
    N('“Grandpa says this coast was empty once. Now look at it!”', '“Dedem bu kıyının bir zamanlar bomboş olduğunu söylerdi. Şimdi şuna bak!”'),
    N('“I left my heart in your little town. Keep it safe.”', '“Kalbimi sizin küçük kasabanızda bıraktım. İyi bakın ona.”'),
    N('“Dear mayor, please build more benches. Love, the seagulls.”', '“Sevgili başkan, lütfen daha çok bank yapın. Sevgiler, martılar.”'),
    N('“A recipe: one bakery, one café, a little sunshine. Mix well.”', '“Bir tarif: bir fırın, bir kafe, biraz güneş. İyice karıştırın.”'),
    N('“Coordinates lost. Treasure: the friends we made along the way.”', '“Koordinatlar kayıp. Hazine: yol boyunca edindiğimiz dostlar.”'),
    N('“If you are reading this, look up tonight. Make a wish.”', '“Bunu okuyorsan bu gece gökyüzüne bak. Bir dilek tut.”'),
  ];

  // ---------- goals for the new systems ----------
  const MS = (stage, id, g, title, reward) => LH.MISSIONS.push(Object.assign({ stage, req: false, title }, g, { of: g.id, id, reward }));
  MS(0, 'x0b', { t: 'finds', n: 1 }, N('Find a surprise on the map', 'Haritada bir sürpriz bul'), { gold: 120 });
  MS(1, 'x1d', { t: 'festivals', n: 1 }, N('Throw a festival', 'Bir festival düzenle'), { gold: 500 });
  MS(1, 'x1e', { t: 'sets', n: 1 }, N('Complete a neighbourhood set', 'Bir komşuluk seti tamamla'), { gold: 600 });
  MS(2, 'x2f', { t: 'sets', n: 3 }, N('Complete 3 different sets', '3 farklı set tamamla'), { gold: 1800 });
  MS(3, 'x3d', { t: 'sets', n: 5 }, N('Complete 5 different sets', '5 farklı set tamamla'), { gold: 4000 });
  const AC = (id, icon, g, title, reward) => LH.ACHIEVEMENTS.push(Object.assign({ icon, title }, g, { of: g.id, id, reward }));
  [[10, 600], [50, 3000]].forEach(([n, r]) => AC('find' + n, 'star', { t: 'finds', n }, N(`Treasure hunter: ${n} finds`, `Hazine avcısı: ${n} buluntu`), { gold: r }));
  [[5, 800], [25, 4000]].forEach(([n, r]) => AC('wish' + n, 'star', { t: 'wishes', n }, N(`Stargazer: ${n} wishes`, `Yıldız gözlemcisi: ${n} dilek`), { gold: r }));
  [[5, 1500]].forEach(([n, r]) => AC('fest' + n, 'smile', { t: 'festivals', n }, N(`Party town: ${n} festivals`, `Şenlik kasabası: ${n} festival`), { gold: r }));
  AC('setsAll', 'trophy', { t: 'sets', n: LH.SETS.length }, N('Town planner: every set', 'Şehir plancısı: bütün setler'), { gold: 10000 });
  LH.DAILY.push({ t: 'finds', n: () => 2, title: N('Find {n} surprises on the map', 'Haritada {n} sürpriz bul') });

  // ---------- strings ----------
  LH.addStrings('en', {
    festival: 'Festival', festivalDesc: '150 s of music and lights: +8 happiness, shops +20%, tourists +50%. Fireworks at night.',
    festivalGo: 'Throw a festival', festivalOn: 'Festival in full swing!', festivalWait: 'Next festival in {n}s', needPop: 'Needs at least 20 residents',
    market: 'Market today', marketDemand: '{g} in demand ×{m}', marketToast: 'Market: {g} sells ×{m} today',
    sets: 'Sets', setsH: 'Neighbourhood sets', setActive: '{s} set active', setHint: 'Set {s}: add {m} within {r} tiles', newSet: 'New set: {s}!',
    collection: 'Collection', memories: 'Memories', dayN: 'Day {n}', wish: 'You made a wish!', letter: 'Message in a bottle',
    jFounded: 'The town was founded. Welcome, mayor!', jStage: 'Now a {s}!', jLandmark: '{b} was completed', jResearch: 'Discovery: {r}',
    jLine: 'The first bus line opened', jPort: 'The trade port welcomed its first ship', jPop: '{n} people call this place home', jFestival: 'The first festival lit up the sky',
    jSet: 'The {s} set came together', jBottle: 'A message in a bottle washed ashore', jWinter: 'The first snow fell', jScenario: 'Scenario complete: {s}', jWish: 'A wish upon the first shooting star',
    setsTip: 'Build these close together for a bonus.',
    wToday: 'Today', wStreak: '{n}-day streak', wGoal: 'Goal', wPop: 'residents',
  });
  LH.addStrings('tr', {
    festival: 'Festival', festivalDesc: '150 sn müzik ve ışık: +8 mutluluk, dükkanlar +%20, turistler +%50. Gece havai fişek.',
    festivalGo: 'Festival düzenle', festivalOn: 'Festival tüm hızıyla sürüyor!', festivalWait: 'Sonraki festival {n} sn sonra', needPop: 'En az 20 nüfus gerekli',
    market: 'Bugün pazarda', marketDemand: '{g} talep görüyor ×{m}', marketToast: 'Pazar: bugün {g} ×{m} fiyatına satılıyor',
    sets: 'Setler', setsH: 'Komşuluk setleri', setActive: '{s} seti aktif', setHint: '{s} seti: {r} kare içine {m} ekle', newSet: 'Yeni set: {s}!',
    collection: 'Koleksiyon', memories: 'Anılar', dayN: '{n}. gün', wish: 'Bir dilek tuttun!', letter: 'Şişede bir mektup',
    jFounded: 'Kasaba kuruldu. Hoş geldin, başkan!', jStage: 'Artık bir {s}!', jLandmark: '{b} tamamlandı', jResearch: 'Buluş: {r}',
    jLine: 'İlk otobüs hattı açıldı', jPort: 'Ticaret limanı ilk gemisini ağırladı', jPop: '{n} kişi burayı yuva biliyor', jFestival: 'İlk festival gökyüzünü aydınlattı',
    jSet: '{s} seti tamamlandı', jBottle: 'Kıyıya şişede bir mektup vurdu', jWinter: 'İlk kar yağdı', jScenario: 'Senaryo tamamlandı: {s}', jWish: 'İlk kayan yıldıza dilek tutuldu',
    setsTip: 'Bunları birbirine yakın kurarsan bonus kazanırsın.',
    wToday: 'Bugün', wStreak: '{n} gün seri', wGoal: 'Hedef', wPop: 'nüfus',
  });
})();
