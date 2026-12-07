/* Little Horizon — localisation (Turkish / English) */
(function () {
  const LH = (window.LH = window.LH || {});
  const S = {
    en: {
      build: 'Build', missions: 'Missions', economy: 'Economy', land: 'Land', views: 'Views', achievements: 'Achievements',
      settings: 'Settings', newGame: 'New game', cont: 'Continue', tagline: 'A small piece of land. A whole city ahead.',
      inRed: 'The treasury is in the red. Upkeep is more than income: open Economy, raise taxes a little or switch off a policy.',
      residents: 'residents', jobs: 'jobs', perMin: '/min', goldMin: 'gold/min', happiness: 'happiness', power: 'Power', water: 'Water',
      happy: 'Happiness', population: 'Population', gold: 'Gold', level: 'Level', upgrade: 'Upgrade', demolish: 'Demolish', move: 'Move',
      maxLevel: 'Max level', unlocksAt: 'Unlocks at {s}', reward: 'Reward', missionReward: 'Mission reward', claim: 'Claim', claimed: 'Claimed',
      income: 'Income', upkeep: 'Upkeep', supply: 'supply', use: 'use', capacity: 'Capacity', pollution: 'Pollution', radius: 'radius',
      noRoad: 'Needs a road next to it', noPower: 'Not enough power', noWater: 'Not enough water', ok: 'Running smoothly',
      occupied: 'Something is already here', noKerb: 'No pavement free on this junction', locked: 'This land is locked', notLand: "Can't build on water", needWater: 'Must touch water',
      onlyWater: 'Must be placed on water', onlySand: 'Must be placed on sand', tooPoor: 'Not enough gold', clearTrees: 'Clears trees (+{n})', valid: 'Good spot',
      tapToPlace: 'Tap the map to place', dragToPaint: 'Drag to draw · ✋ to move the map', panOn: 'Moving the map · ✋ to draw again', confirm: 'Build',
      bulldoze: 'Bulldoze', bulldozeHint: 'Tap or drag over things to remove them', refund: 'Refund',
      cancel: 'Cancel', close: 'Close', buyLand: 'Unlock land', buy: 'Unlock', perk: 'Perk', biome: 'Biome', size: 'Size',
      landHint: 'Tap a highlighted plot to unlock it', notAdjacent: 'Unlock neighbouring land first', openSea: 'Open sea — nothing to build here',
      netIncome: 'Net income', taxes: 'Resident taxes', commerce: 'Shops', industryInc: 'Industry', services: 'Services & upkeep',
      taxRate: 'Tax rate', taxLow: 'Low', taxHigh: 'High', workers: 'Workers', jobsOpen: 'Jobs', unemployment: 'Unemployment',
      balance: 'Balance', history: 'Last minutes', whatAffects: 'What shapes happiness', stageNext: 'Next: {s}',
      promote: 'Become a {s}!', keyMissions: 'Key missions', popNeeded: 'Population', newUnlocks: 'New buildings unlocked',
      youAreNow: 'You are now a', great: 'Wonderful', missionDone: 'Mission complete', achDone: 'Achievement unlocked', medal_gold: 'Gold', medal_silver: 'Silver', medal_bronze: 'Bronze',
      language: 'Language', music: 'Music', sfx: 'Sound effects', haptics: 'Haptics', mainMenu: 'Main menu', resetGame: 'Reset city', gameH: 'Game', newSure: 'Yes, restart', newHint: 'This city will be erased and a fresh one starts.', shop: 'Shop', buyGold: 'Get gold', goldPacks: 'Gold', goldWord: 'gold', popular: 'Popular', bestValue: 'Best value', oneTime: 'One-time · yours forever', founderPack: 'Founder Pack',
      founderFountain: 'Golden Fountain, for founders only', founderOffline: 'Offline earnings up to 8 h and +50%', founderBadge: 'A Founder badge on your city', owned: 'Yours · thank you!',
      restore: 'Restore purchases', restoring: 'Restoring…', restored: 'Purchases restored', restoredNone: 'No purchases to restore on this Apple ID', shopOff: 'The shop is not available right now. Check your connection and try again.',
      shopFine: 'Payment is charged to your Apple ID. Gold goes to the city you are playing.', iapThanks: '{n} gold added to your treasury', iapBanked: '{n} gold is waiting · it goes to the next city you open',
      iapFounder: 'Welcome, founder! The Golden Fountain is in Nature', iapPending: 'Waiting for approval · the gold arrives when it is approved', iapFail: 'The purchase did not go through', founderTag: 'Founder', founderShort: 'Founder only', retry: 'Try again', saves: 'Saves', slotEmpty: 'Empty slot', newCity: 'Start a new city', savesFull: 'All 3 save slots are in use. Pick the one the new city replaces; that save is erased.', replaceThis: 'Start here', replaceSure: 'Erase and start?',
      rename: 'Rename', delSure: 'Delete?', openNow: 'Playing now', saveName: 'City name', saveNow: 'Save', savedToast: 'Saved', cityFounded: '{n} is founded · {o} stays saved', cityFoundedNew: '{n} is founded', renameHint: 'Up to 24 letters',
      newHintFree: 'This city stays saved. The new city starts in an empty slot.', slotsN: '{n}/3 saves', agoNow: 'just now', agoM: '{n} min ago', agoH: '{n} h ago', agoD: '{n} d ago', people: 'people',
      resetConfirm: 'Erase this city and start over?', yes: 'Yes', no: 'No', welcomeBack: 'Welcome back', whileAway: 'While you were away your city earned',
      collect: 'Collect', paused: 'Paused', accept: 'Accept', decline: 'Decline', fixFor: 'Fix ({n})', viewNone: 'Normal', viewHappy: 'Happiness',
      viewPollution: 'Pollution', viewServices: 'Services', viewLand: 'Land value', allStages: 'Stages', current: 'Current', lockedStage: 'Locked',
      done: 'Done', inProgress: 'In progress', key: 'Key', tutorial1: 'Tap Build to place your first homes', tutorial2: 'Homes need a road next to them',
      noShops: 'No shops nearby', noSchool: 'No school nearby', noHealth: 'No clinic nearby', noSafety: 'No police / fire nearby',
      parks: 'Parks & nature', servicesH: 'Public services', shopsH: 'Shops nearby', pollutionH: 'Pollution', taxesH: 'Taxes', shortageH: 'Power / water shortage',
      unemploymentH: 'Unemployment', eventsH: 'Events', biomeH: 'Scenery', baseH: 'Base', cleared: 'Cleared', forestTile: 'Trees',
      clearFor: 'Clear for {n}', speed: 'Speed', builtOn: 'Built', newCity: 'Start a new city', credits: 'Made offline, for slow evenings.',
      day: 'Day', grid: 'Show grid', events: 'Events', stats: 'City stats', buildings: 'Buildings', territories: 'Territories', earned: 'Total earned',
      shortages: 'Shortages', none: 'none', residentsShort: 'pop', goal: 'Goal', allDone: 'All missions here are done!',
      needsStage: 'Reach {s} to unlock', reqsLeft: '{n} key missions left', ready: 'Ready to grow!',
    },
    tr: {
      build: 'İnşa', missions: 'Görevler', economy: 'Ekonomi', land: 'Arazi', views: 'Görünüm', achievements: 'Başarımlar',
      settings: 'Ayarlar', newGame: 'Yeni oyun', cont: 'Devam et', tagline: 'Küçük bir toprak parçası. Önünde koca bir şehir.',
      inRed: 'Kasa eksiye düştü. Bakım giderleri gelirden fazla: Ekonomi\'yi aç, vergiyi biraz artır ya da bir kararı kapat.',
      residents: 'sakin', jobs: 'iş', perMin: '/dk', goldMin: 'altın/dk', happiness: 'mutluluk', power: 'Enerji', water: 'Su',
      happy: 'Mutluluk', population: 'Nüfus', gold: 'Altın', level: 'Seviye', upgrade: 'Geliştir', demolish: 'Yık', move: 'Taşı',
      maxLevel: 'Son seviye', unlocksAt: '{s} olunca açılır', reward: 'Ödül', missionReward: 'Görev ödülü', claim: 'Al', claimed: 'Alındı',
      income: 'Gelir', upkeep: 'Bakım', supply: 'arz', use: 'tüketim', capacity: 'Kapasite', pollution: 'Kirlilik', radius: 'menzil',
      noRoad: 'Yanında yol olmalı', noPower: 'Enerji yetersiz', noWater: 'Su yetersiz', ok: 'Sorunsuz çalışıyor',
      occupied: 'Burada zaten bir şey var', noKerb: 'Bu kavşakta boş kaldırım yok', locked: 'Bu arazi kilitli', notLand: 'Suyun üstüne inşa edilemez', needWater: 'Suya bitişik olmalı',
      onlyWater: 'Suyun üstüne yerleştirilmeli', onlySand: 'Kuma yerleştirilmeli', tooPoor: 'Yeterli altın yok', clearTrees: 'Ağaçları temizler (+{n})', valid: 'Uygun yer',
      tapToPlace: 'Yerleştirmek için haritaya dokun', dragToPaint: 'Sürükle ve çiz · ✋ ile haritayı kaydır', panOn: 'Harita kayıyor · çizmek için ✋', confirm: 'İnşa et',
      bulldoze: 'Yık', bulldozeHint: 'Kaldırmak istediğin şeylere dokun veya sürükle', refund: 'İade',
      cancel: 'Vazgeç', close: 'Kapat', buyLand: 'Arazi aç', buy: 'Satın al', perk: 'Avantaj', biome: 'Biyom', size: 'Boyut',
      landHint: 'Açmak için vurgulanan araziye dokun', notAdjacent: 'Önce komşu araziyi aç', openSea: 'Açık deniz — burada inşa edilemez',
      netIncome: 'Net gelir', taxes: 'Sakin vergileri', commerce: 'Dükkanlar', industryInc: 'Sanayi', services: 'Hizmetler ve bakım',
      taxRate: 'Vergi oranı', taxLow: 'Düşük', taxHigh: 'Yüksek', workers: 'Çalışan', jobsOpen: 'İş', unemployment: 'İşsizlik',
      balance: 'Denge', history: 'Son dakikalar', whatAffects: 'Mutluluğu etkileyenler', stageNext: 'Sıradaki: {s}',
      promote: '{s} ol!', keyMissions: 'Ana görevler', popNeeded: 'Nüfus', newUnlocks: 'Yeni binalar açıldı',
      youAreNow: 'Artık bir', great: 'Harika', missionDone: 'Görev tamamlandı', achDone: 'Başarım açıldı', medal_gold: 'Altın', medal_silver: 'Gümüş', medal_bronze: 'Bronz',
      language: 'Dil', music: 'Müzik', sfx: 'Ses efektleri', haptics: 'Titreşim', mainMenu: 'Ana menü', resetGame: 'Şehri sıfırla', gameH: 'Oyun', newSure: 'Evet, sil', newHint: 'Bu şehir silinir ve yepyeni bir şehir başlar.', shop: 'Mağaza', buyGold: 'Altın al', goldPacks: 'Altın', goldWord: 'altın', popular: 'Popüler', bestValue: 'En avantajlı', oneTime: 'Tek seferlik · sonsuza kadar senin', founderPack: 'Kurucu Paketi',
      founderFountain: 'Sadece kuruculara özel Altın Çeşme', founderOffline: 'Çevrimdışı kazanç 8 saate kadar ve %50 fazla', founderBadge: 'Şehrinde Kurucu rozeti', owned: 'Senin · teşekkürler!',
      restore: 'Satın alımları geri yükle', restoring: 'Geri yükleniyor…', restored: 'Satın alımlar geri yüklendi', restoredNone: 'Bu Apple Kimliğinde geri yüklenecek satın alım yok', shopOff: 'Mağaza şu an açılamıyor. İnternet bağlantını kontrol edip tekrar dene.',
      shopFine: 'Ödeme Apple Kimliğinden alınır. Altın, oynadığın şehrin kasasına eklenir.', iapThanks: '{n} altın kasana eklendi', iapBanked: '{n} altın bekliyor · açacağın ilk şehre eklenecek',
      iapFounder: 'Hoş geldin kurucu! Altın Çeşme, Doğa sekmesinde', iapPending: 'Onay bekleniyor · onaylanınca altın gelir', iapFail: 'Satın alma tamamlanamadı', founderTag: 'Kurucu', founderShort: 'Kuruculara özel', retry: 'Tekrar dene', saves: 'Kayıtlar', slotEmpty: 'Boş yuva', newCity: 'Yeni şehir kur', savesFull: '3 kayıt yuvası da dolu. Yeni şehrin hangisinin yerine kurulacağını seç; o kayıt silinir.', replaceThis: 'Buraya kur', replaceSure: 'Silinip kurulsun mu?',
      rename: 'Adını değiştir', delSure: 'Silinsin mi?', openNow: 'Şu an açık', saveName: 'Şehrin adı', saveNow: 'Kaydet', savedToast: 'Kaydedildi', cityFounded: '{n} kuruldu · {o} kayıtlı duruyor', cityFoundedNew: '{n} kuruldu', renameHint: 'En fazla 24 harf',
      newHintFree: 'Bu şehir kayıtlı kalır. Yeni şehir boş bir yuvada başlar.', slotsN: '{n}/3 kayıt', agoNow: 'az önce', agoM: '{n} dk önce', agoH: '{n} sa önce', agoD: '{n} gün önce', people: 'kişi',
      resetConfirm: 'Bu şehir silinip baştan başlansın mı?', yes: 'Evet', no: 'Hayır', welcomeBack: 'Tekrar hoş geldin', whileAway: 'Sen yokken şehrin kazandı',
      collect: 'Topla', paused: 'Duraklatıldı', accept: 'Kabul et', decline: 'Reddet', fixFor: 'Onar ({n})', viewNone: 'Normal', viewHappy: 'Mutluluk',
      viewPollution: 'Kirlilik', viewServices: 'Hizmetler', viewLand: 'Arazi değeri', allStages: 'Aşamalar', current: 'Şu an', lockedStage: 'Kilitli',
      done: 'Tamam', inProgress: 'Sürüyor', key: 'Ana', tutorial1: 'İlk evlerini koymak için İnşa\'ya dokun', tutorial2: 'Evlerin yanında yol olmalı',
      noShops: 'Yakında dükkan yok', noSchool: 'Yakında okul yok', noHealth: 'Yakında sağlık ocağı yok', noSafety: 'Yakında karakol / itfaiye yok',
      parks: 'Parklar ve doğa', servicesH: 'Kamu hizmetleri', shopsH: 'Yakındaki dükkanlar', pollutionH: 'Kirlilik', taxesH: 'Vergiler', shortageH: 'Enerji / su eksikliği',
      unemploymentH: 'İşsizlik', eventsH: 'Olaylar', biomeH: 'Manzara', baseH: 'Temel', cleared: 'Temizlendi', forestTile: 'Ağaçlar',
      clearFor: '{n} altına temizle', speed: 'Hız', builtOn: 'Kuruldu', newCity: 'Yeni bir şehir kur', credits: 'Sakin akşamlar için, çevrimdışı yapıldı.',
      day: 'Gün', grid: 'Izgarayı göster', events: 'Olaylar', stats: 'Şehir istatistikleri', buildings: 'Binalar', territories: 'Araziler', earned: 'Toplam kazanç',
      shortages: 'Eksikler', none: 'yok', residentsShort: 'nüfus', goal: 'Hedef', allDone: 'Buradaki tüm görevler bitti!',
      needsStage: 'Açmak için {s} ol', reqsLeft: '{n} ana görev kaldı', ready: 'Büyümeye hazır!',
    },
  };

  LH.addStrings = function (lang, o) { Object.assign(S[lang], o); };
  LH.lang = 'tr';
  LH.setLang = function (l) { LH.lang = S[l] ? l : 'en'; document.documentElement.lang = LH.lang; };
  LH.t = function (key, vars) {
    let s = (S[LH.lang] && S[LH.lang][key]) || S.en[key] || key;
    if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  };
  LH.L = function (o) { return o ? (o[LH.lang] || o.en) : ''; };
  LH.fmt = function (n) { return Math.round(n).toLocaleString(LH.lang === 'tr' ? 'tr-TR' : 'en-US'); };
  LH.short = function (n) {
    const a = Math.abs(n);
    const loc = LH.lang === 'tr' ? 'tr-TR' : 'en-US';
    if (a >= 1e6) return (n / 1e6).toLocaleString(loc, { maximumFractionDigits: 1 }) + 'M';
    if (a >= 1e5) return Math.round(n / 1e3).toLocaleString(loc) + 'K';
    return Math.round(n).toLocaleString(loc);
  };
  // goals that lead somewhere, and the Build menu's search and favourites
  LH.addStrings('en', { goThere: 'Go', searchBuild: 'Search buildings', searchNone: 'Nothing matches that name.', favRecent: 'Favourites', favEmpty: 'Tap the star on a building to keep it here. The ones you place appear here too.', favAdd: 'Favourite', favAdded: '{b} added to favourites' });
  LH.addStrings('en', { capUse: 'in use', capSup: 'capacity', capSpare: '{n} spare', capMuch: '{n} spare · no new plant needed', capLow: 'Only {n} left · build one more', capFull: 'Full · build one more before the city grows', capShort: '{n} short · build one more',
    capHelp: 'First number: what the city uses. It grows on its own with homes and jobs. Second: the capacity your plants give. Build another only when the first comes close to the second; extra plants just cost upkeep.' });
  LH.addStrings('tr', { capUse: 'kullanılan', capSup: 'kapasite', capSpare: '{n} boşta', capMuch: '{n} boşta · yenisi gerekmez', capLow: 'Sadece {n} kaldı · bir tane daha kur', capFull: 'Doldu · şehir büyümeden bir tane daha kur', capShort: '{n} eksik · bir tane daha kur',
    capHelp: 'İlk sayı şehrin kullandığı miktar, evler ve iş yerleriyle kendiliğinden artar. İkinci sayı tesislerinin verdiği kapasite. Yenisi ancak ilk sayı ikinciye yaklaşınca gerekir; fazla tesis sadece bakım parası yer.' });
  LH.addStrings('en', { doneList: 'Completed', missSvc: 'Missing services', missWhy: 'Which services are missing?', mSch: 'School', mHea: 'Health', mSaf: 'Police or fire station', missPart: '{p}% of residents have none nearby', missAll: 'No home has one nearby', missNote: 'Build one close to the homes that lack it. A road must reach it.',
    fireBurning: 'Burning · about {s} s left', fireTruck: 'The fire brigade is on its way', fireHand: 'Volunteers are putting it out', fireSafe: 'A wildfire burns a few trees. It never spreads to buildings.', fireDouse: 'Put it out', fireTip: 'With a fire station nearby, fires go out on their own.' });
  LH.addStrings('tr', { doneList: 'Tamamlananlar', missSvc: 'Eksik hizmetler', missWhy: 'Hangi hizmetler eksik?', mSch: 'Okul', mHea: 'Sağlık', mSaf: 'Karakol ya da itfaiye', missPart: 'Halkın %{p} kadarının yakınında yok', missAll: 'Hiçbir evin yakınında yok', missNote: 'Eksik olan evlerin yakınına kur. Yola bağlı olmalı.',
    fireBurning: 'Yanıyor · yaklaşık {s} sn kaldı', fireTruck: 'İtfaiye yolda', fireHand: 'Gönüllüler söndürüyor', fireSafe: 'Orman yangını birkaç ağacı yakar. Binalara asla sıçramaz.', fireDouse: 'Söndür', fireTip: 'Yakında itfaiye olursa yangınlar kendiliğinden söner.' });
  LH.addStrings('tr', { goThere: 'Git', searchBuild: 'Yapı ara', searchNone: 'Bu adla bir yapı yok.', favRecent: 'Favoriler', favEmpty: 'Bir yapının yıldızına dokun, burada dursun. Son kurduğun yapılar da burada görünür.', favAdd: 'Favori', favAdded: '{b} favorilere eklendi' });
  // The phone's language: the iOS shell hands it over before the scripts run (it honours the
  // per-app language in iOS Settings); in a browser, navigator.language. Turkish → Turkish,
  // anything else → English. A language picked in the game's settings wins (main.js boot).
  const nav = String(window.__LH_DEVICE_LANG__ || navigator.language || 'en').toLowerCase();
  LH.deviceLang = nav.startsWith('tr') ? 'tr' : 'en';
  LH.setLang(LH.deviceLang);
})();
