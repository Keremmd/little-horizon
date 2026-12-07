/* Little Horizon — extended content: landmarks, production chains, mountain & winter builds, terraforming,
   seasons, tourism, citizen requests, story, daily tasks, scenarios and research. Loaded after data.js. */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });
  const D = LH.DEF_LIST;
  function B(id, cat, o) { o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); LH.DEFS[id] = o; return o; }
  const def = (id) => LH.DEFS[id];

  // ---------- build tabs ----------
  const at = (id) => LH.CATS.findIndex((c) => c.id === id);
  LH.CATS.splice(at('water') + 1, 0, { id: 'landmark', dot: '#d4a24c', name: N('Landmarks', 'Simge Yapılar') });
  LH.CATS.push({ id: 'terrain', dot: '#b59b74', name: N('Terraform', 'Arazi Düzenle') });

  // ---------- landmarks (one of each, built over time) ----------
  const LM = (o) => Object.assign(o, { tab: 'landmark', unique: true, size: 2 });
  B('oldmill', 'decor', LM({ stage: 1, cost: 2500, btime: 60, tour: 15, perk: { farm: 1.2 }, name: N('Stone Windmill', 'Taş Değirmen'),
    desc: N('The village symbol. Farms +20% income.', 'Köyün simgesi. Çiftlikler +%20 gelir.'), lv: [{ hap: { r: 6, v: 8 } }] }));
  B('castle', 'decor', LM({ stage: 2, cost: 6000, btime: 90, tour: 30, perk: { happy: 3 }, name: N('Castle', 'Kale'),
    desc: N('Old walls, proud town. +3 happiness everywhere.', 'Eski surlar, gururlu kasaba. Her yerde +3 mutluluk.'), lv: [{ hap: { r: 7, v: 10 } }] }));
  B('opera', 'decor', LM({ stage: 3, cost: 14000, btime: 120, tour: 50, perk: { shop: 1.1 }, name: N('Opera House', 'Opera Binası'),
    desc: N('Culture at the heart of the city. Shops +10%.', 'Şehrin kalbinde kültür. Dükkanlar +%10.'), lv: [{ hap: { r: 8, v: 12 } }] }));
  B('skyneedle', 'decor', LM({ stage: 4, cost: 30000, btime: 150, tour: 90, perk: { tour: 1.25 }, name: N('Sky Needle', 'Gökyüzü Kulesi'),
    desc: N('The horizon itself. Tourism +25%.', 'Ufkun ta kendisi. Turizm +%25.'), lv: [{ hap: { r: 10, v: 14 } }] }));

  // ---------- production chains ----------
  // raw goods: g = { k, n } per minute at level 1 (+50% per level)
  def('farm').goods = { k: 'wheat', n: 4 };
  def('vineyard').goods = { k: 'grape', n: 4 };
  def('fishfarm').goods = { k: 'fish', n: 5 };
  def('sawmill').goods = { k: 'wood', n: 5 };
  LH.GOODS = {
    wheat: { name: N('Wheat', 'Buğday'), c: '#e3cf7f' }, flour: { name: N('Flour', 'Un'), c: '#efe7d6' },
    grape: { name: N('Grapes', 'Üzüm'), c: '#8d5a8a' }, wine: { name: N('Grape Juice', 'Üzüm Suyu'), c: '#7d2f45' },
    fish: { name: N('Fish', 'Balık'), c: '#7ea6c9' }, cans: { name: N('Canned fish', 'Konserve'), c: '#c9cfd2' },
    wood: { name: N('Timber', 'Kereste'), c: '#b38b62' }, furniture: { name: N('Furniture', 'Mobilya'), c: '#8a5a48' },
  };
  B('flourmill', 'industry', { stage: 1, cost: 700, proc: { in: 'wheat', out: 'flour', cap: 10, price: 10 }, name: N('Flour Mill', 'Un Fabrikası'),
    desc: N('Turns wheat from farms into flour.', 'Çiftliklerin buğdayını una çevirir.'), lv: [{ jobs: 5, pw: 2, pol: { r: 1, v: 1 } }, { jobs: 7, pw: 3, up: 900, cap: 16 }] });
  B('winery', 'industry', { stage: 2, cost: 1400, proc: { in: 'grape', out: 'wine', cap: 12, price: 16 }, name: N('Juice Press', 'Üzüm Suyu Fabrikası'),
    desc: N('Fresh grape juice from the local vines.', 'Yerel bağların taze üzüm suyu.'), lv: [{ jobs: 6, pw: 2, wa: 2 }, { jobs: 8, pw: 3, wa: 2, up: 1800, cap: 18 }] });
  B('cannery', 'industry', { stage: 2, cost: 1300, proc: { in: 'fish', out: 'cans', cap: 15, price: 12 }, name: N('Cannery', 'Konserve Fabrikası'),
    desc: N('Fresh fish, sealed and shipped.', 'Taze balık, kutulanıp gönderilir.'), lv: [{ jobs: 8, pw: 3, wa: 2, pol: { r: 2, v: 2 } }, { jobs: 10, pw: 4, wa: 2, up: 1700, cap: 22, pol: { r: 2, v: 2 } }] });
  B('furniture', 'industry', { stage: 2, cost: 1500, proc: { in: 'wood', out: 'furniture', cap: 15, price: 14 }, name: N('Furniture Workshop', 'Mobilya Atölyesi'),
    desc: N('Timber becomes tables and chairs.', 'Kereste masa ve sandalyeye dönüşür.'), lv: [{ jobs: 8, pw: 3, pol: { r: 2, v: 1 } }, { jobs: 10, pw: 4, up: 1900, cap: 22 }] });
  B('tradeport', 'industry', { tab: 'water', stage: 2, size: 2, cost: 3500, needWater: true, port: true, btime: 45, name: N('Trade Port', 'Ticaret Limanı'),
    desc: N('Exports processed goods at full price (otherwise 50%). Must touch water.', 'İşlenmiş malları tam fiyata ihraç eder (yoksa %50). Suya bitişik olmalı.'),
    lv: [{ jobs: 12, upk: 40, pw: 3 }] });

  // ---------- mountains & winter ----------
  B('chalet', 'homes', { stage: 1, cost: 420, onHill: true, noRoad: true, name: N('Mountain Chalet', 'Dağ Evi'),
    desc: N('Timber home with a view. Hills only, no road needed.', 'Manzaralı ahşap ev. Sadece tepelerde, yol gerekmez.'),
    lv: [{ pop: 8, pw: 1, wa: 1, hap: { r: 1, v: 2 } }, { pop: 12, pw: 1, wa: 1, up: 600, hap: { r: 1, v: 3 } }] });
  B('skilift', 'shops', { stage: 2, cost: 1600, onHill: true, noRoad: true, tour: 10, season: [0.5, 0.3, 0.7, 2.4], name: N('Ski Lift', 'Teleferik'),
    desc: N('Gondolas over the slopes. Busy in winter. Hills only.', 'Yamaçların üstünde kabinler. Kışın çok kazandırır. Sadece tepe.'),
    lv: [{ jobs: 5, inc: 130, pw: 3, hap: { r: 3, v: 3 } }, { jobs: 7, inc: 200, pw: 4, up: 2000, hap: { r: 3, v: 4 } }] });
  B('icerink', 'shops', { stage: 2, cost: 900, tour: 4, season: [0.6, 0.5, 0.8, 2.2], name: N('Ice Rink', 'Buz Pisti'),
    desc: N('Skating in winter, roller-disco the rest of the year.', 'Kışın paten, diğer mevsimler tekerlekli disko.'),
    lv: [{ jobs: 4, inc: 90, pw: 3, hap: { r: 3, v: 4 } }] });
  B('hotspring', 'shops', { stage: 3, cost: 2600, onHill: true, noRoad: true, tour: 15, season: [1, 0.8, 1.1, 1.6], name: N('Hot Spring Spa', 'Kaplıca'),
    desc: N('Steaming pools on the hillside.', 'Yamaçta buharı tüten havuzlar.'), lv: [{ jobs: 8, inc: 280, wa: 3, hap: { r: 4, v: 5 } }] });
  B('pension', 'shops', { stage: 1, cost: 500, beds: 12, name: N('Guesthouse', 'Pansiyon'),
    desc: N('Twelve cozy beds for visitors.', 'Ziyaretçiler için on iki sıcak yatak.'), lv: [{ jobs: 3, inc: 50, pw: 1, wa: 2 }, { jobs: 4, inc: 80, pw: 1, wa: 2, up: 700, beds: 20 }] });

  // ---------- terraforming tools (painted onto tiles) ----------
  const TF = (o) => Object.assign(o, { tab: 'terrain', cat: 'decor', quick: true, paint: true, lv: [{}] });
  B('tfill', 'decor', TF({ stage: 1, cost: 40, tool: 'fill', name: N('Landfill', 'Dolgu'), desc: N('Turns water into sand.', 'Suyu kuma çevirir.') }));
  B('tgrass', 'decor', TF({ cost: 15, tool: 'grass', name: N('Sow Grass', 'Çimlendir'), desc: N('Turns sand into a meadow.', 'Kumu çayıra çevirir.') }));
  B('tdig', 'decor', TF({ stage: 1, cost: 30, tool: 'dig', name: N('Dig Pond', 'Gölet Kaz'), desc: N('Digs out water. Joins the sea if next to it.', 'Su açar. Denize bitişikse denize katılır.') }));
  B('tflat', 'decor', TF({ stage: 1, cost: 50, tool: 'flat', name: N('Flatten', 'Düzle'), desc: N('Levels hills and rocks.', 'Tepeleri ve kayaları düzler.') }));
  B('thill', 'decor', TF({ stage: 1, cost: 40, tool: 'hill', name: N('Raise Hill', 'Tepe Yap'), desc: N('Raises a grassy hill.', 'Çimenli bir tepe yükseltir.') }));

  // ---------- tourism ----------
  const tours = { beach: 3, beachbar: 2, lifeguard: 1, volley: 2, waterpark: 25, pedalboat: 3, swimdeck: 2, bungalow: 4, floatrest: 6, marina: 15, ferry: 5, lighthouse: 6,
    museum: 12, cinema: 3, ferris: 10, bigpark: 4, fountain: 2, statue: 2, goldstatue: 6, cityhall: 3, sports: 8, lookout: 2, clocktower: 4, citygate: 3, gazebo: 1, pond: 1, hotel: 2, restaurant: 2 };
  for (const k in tours) if (def(k)) def(k).tour = tours[k];
  if (def('hotel')) def('hotel').beds = 40;
  if (def('bungalow')) def('bungalow').beds = 6;
  if (def('villa')) def('villa').beds = 4;
  // seasonal multipliers [spring, summer, autumn, winter]
  ['beach', 'beachbar', 'waterpark', 'floatrest', 'marina', 'pedalboat'].forEach((k) => def(k) && (def(k).season = [0.9, 1.5, 0.8, 0.35]));
  ['cinema', 'cafe', 'restaurant', 'bakery'].forEach((k) => def(k) && (def(k).season = [1, 0.9, 1.05, 1.25]));
  ['farm', 'vineyard', 'garden'].forEach((k) => def(k) && (def(k).season = [1.05, 1, 1.4, 0.6]));

  LH.SEASONS = [
    { id: 'spring', name: N('Spring', 'İlkbahar'), c: '#e7aebf', happy: 3, tour: 1, pwUse: 1 },
    { id: 'summer', name: N('Summer', 'Yaz'), c: '#e8c873', happy: 0, tour: 1.5, pwUse: 1 },
    { id: 'autumn', name: N('Autumn', 'Sonbahar'), c: '#d9a35c', happy: 0, tour: 0.9, pwUse: 1 },
    { id: 'winter', name: N('Winter', 'Kış'), c: '#a9c3d1', happy: -1, tour: 0.75, pwUse: 1.2 },
  ];
  LH.SEASON_DAYS = 3;

  // ---------- citizen requests ----------
  LH.REQUESTS = [
    { id: 'park', e: '🌳', stage: 0, r: 4, cats: ['nature'], text: N('A park nearby would be lovely…', 'Yakında bir park olsa ne güzel olurdu…'), icon: 'leaf' },
    { id: 'cafe', e: '☕', stage: 0, r: 6, ids: ['cafe', 'bakery', 'icecream', 'restaurant'], text: N('Where can we grab a coffee?', 'Bir kahve içecek yer yok mu?'), icon: 'coin' },
    { id: 'bench', e: '🪑', stage: 0, r: 4, ids: ['bench', 'picnic', 'gazebo', 'fountain', 'lookout'], text: N('Grandma needs somewhere to sit.', 'Babaanne oturacak bir yer arıyor.'), icon: 'smile' },
    { id: 'shop', e: '🛍️', stage: 1, r: 6, cats: ['shops'], text: N('The nearest shop is so far away!', 'En yakın dükkan çok uzak!'), icon: 'coin' },
    { id: 'school', e: '🎒', stage: 1, r: 7, svc: ['school'], text: N('Our kids need a school.', 'Çocuklarımızın okula ihtiyacı var.'), icon: 'star' },
    { id: 'safety', e: '🚓', stage: 1, r: 7, svc: ['police', 'fire'], text: N('We would sleep better with a police or fire station near.', 'Yakında karakol ya da itfaiye olsa daha rahat uyurduk.'), icon: 'info' },
    { id: 'health', e: '🩺', stage: 2, r: 8, svc: ['health'], text: N('A clinic close by, please!', 'Yakına bir sağlık ocağı lütfen!'), icon: 'plus' },
    { id: 'bus', e: '🚌', stage: 2, r: 6, ids: ['busstop'], text: N('A bus stop would save my knees.', 'Bir durak olsa dizlerim rahatlardı.'), icon: 'road' },
    { id: 'decor', e: '🌷', stage: 1, r: 4, cats: ['decor'], text: N('Our street looks a bit plain.', 'Sokağımız biraz sade kaldı.'), icon: 'star' },
    { id: 'beach', e: '🏖️', stage: 1, r: 10, tabs: ['water'], biome: ['coast', 'ocean'], text: N('We live by the sea but have no beach!', 'Denizin dibindeyiz ama plajımız yok!'), icon: 'drop' },
    { id: 'culture', e: '🎭', stage: 3, r: 9, ids: ['library', 'museum', 'cinema', 'opera'], text: N('Something cultural, maybe a cinema?', 'Biraz kültür; bir sinema olabilir mi?'), icon: 'star' },
  ];

  // ---------- story ----------
  LH.CHARS = {
    muhtar: { name: N('Headman Nuri', 'Muhtar Nuri'), skin: '#e7c3a0', hair: '#d9d4cb', hat: '#5d6f86', beard: '#d9d4cb', bg: '#dce8d2' },
    ayten: { name: N('Farmer Ayten', 'Çiftçi Ayten'), skin: '#e2b58f', hair: '#6b4a35', scarf: '#c96a5b', bg: '#f1e3c4' },
    defne: { name: N('Architect Defne', 'Mimar Defne'), skin: '#f0cfb0', hair: '#3e3029', glasses: 1, helmet: '#e8c873', bg: '#e9e1f0' },
    riza: { name: N('Captain Rıza', 'Kaptan Rıza'), skin: '#d9a982', hair: '#8b8b8b', captain: 1, beard: '#a7a39c', bg: '#d7e8ef' },
    can: { name: N('Professor Can', 'Profesör Can'), skin: '#ecc9a6', hair: '#2f2a26', glasses: 1, bow: '#4f6782', bg: '#ece6d6' },
  };
  LH.STORY = [
    { who: 'muhtar', stage: 0, text: N('Welcome! This land has waited a long time for someone like you. Let us start with a few homes.', 'Hoş geldin! Bu topraklar uzun zamandır senin gibi birini bekliyordu. İşe birkaç evle başlayalım.'), g: { t: 'count', id: 'house', n: 4 }, title: N('Build 4 houses', '4 ev yap'), reward: { gold: 200 } },
    { who: 'ayten', stage: 0, text: N('I am Ayten. Full bellies make happy neighbours — we need a farm!', 'Ben Ayten. Karnı tok komşu mutlu komşudur; bize bir çiftlik lazım!'), g: { t: 'count', id: 'farm', n: 1 }, title: N('Start a farm', 'Bir çiftlik kur'), reward: { gold: 200 } },
    { who: 'muhtar', stage: 0, text: N('The neighbours keep asking where to have tea. A café, perhaps?', 'Komşular çay içecek yer soruyor durmadan. Bir kafe mi açsak?'), g: { t: 'count', id: 'cafe', n: 1 }, title: N('Open a café', 'Bir kafe aç'), reward: { gold: 200 } },
    { who: 'muhtar', stage: 0, text: N('People talk to each other more since you came. Answer two of their wishes.', 'Sen geleli insanlar birbirleriyle daha çok konuşuyor. İsteklerinden ikisini yerine getir.'), g: { t: 'requests', n: 2 }, title: N('Fulfil 2 citizen requests', '2 vatandaş isteğini karşıla'), reward: { gold: 300 } },
    { who: 'defne', stage: 1, text: N('I am Defne, an architect. A village needs a symbol. Let us raise a stone windmill!', 'Ben Defne, mimarım. Her köyün bir simgesi olmalı. Hadi bir taş değirmen yükseltelim!'), g: { t: 'count', id: 'oldmill', n: 1 }, title: N('Build the Stone Windmill', 'Taş Değirmeni inşa et'), reward: { gold: 1500 } },
    { who: 'riza', stage: 1, text: N('Ahoy! Captain Rıza here. The fishermen want proper piers.', 'Selam! Ben Kaptan Rıza. Balıkçılar düzgün bir iskele istiyor.'), g: { t: 'count', id: 'pier', n: 3 }, title: N('Build 3 pier tiles', '3 kare iskele yap'), reward: { gold: 400 } },
    { who: 'ayten', stage: 1, text: N('Our wheat sells for pennies. A flour mill would change everything.', 'Buğdayımız yok pahasına gidiyor. Bir un fabrikası her şeyi değiştirir.'), g: { t: 'count', id: 'flourmill', n: 1 }, title: N('Build a flour mill', 'Un fabrikası kur'), reward: { gold: 600 } },
    { who: 'riza', stage: 2, text: N('With a trade port, our goods can sail far away — at full price!', 'Bir ticaret limanı olursa mallarımız uzaklara gider, hem de tam fiyata!'), g: { t: 'count', id: 'tradeport', n: 1 }, title: N('Build a trade port', 'Ticaret limanı kur'), reward: { gold: 2000 } },
    { who: 'ayten', stage: 2, text: N('The vines are heavy with grapes. Let us press some juice!', 'Asmalar üzümle dolu. Hadi üzüm suyu yapalım!'), g: { t: 'count', id: 'winery', n: 1 }, title: N('Build a juice press', 'Üzüm suyu fabrikası kur'), reward: { gold: 1200 } },
    { who: 'defne', stage: 2, text: N('A proud town deserves walls and towers. Build the castle!', 'Gururlu bir kasaba surları ve kuleleri hak eder. Kaleyi inşa et!'), g: { t: 'count', id: 'castle', n: 1 }, title: N('Build the Castle', 'Kaleyi inşa et'), reward: { gold: 3500 } },
    { who: 'can', stage: 2, text: N('Professor Can, at your service. Give me a library and I will give you the future.', 'Profesör Can, emrinizdeyim. Bana bir kütüphane verin, ben size geleceği vereyim.'), g: { t: 'count', id: 'library', n: 1 }, title: N('Build a library', 'Bir kütüphane kur'), reward: { gold: 900 } },
    { who: 'can', stage: 2, text: N('Now choose what to research. Every discovery helps the whole town.', 'Şimdi ne araştıracağını seç. Her buluş bütün kasabaya yarar.'), g: { t: 'research', n: 1 }, title: N('Finish a research', 'Bir araştırma tamamla'), reward: { gold: 1200 } },
    { who: 'muhtar', stage: 2, text: N('The elders are tired of walking. Draw a bus line between two stops.', 'Yaşlılar yürümekten yoruldu. İki durak arasına bir otobüs hattı çiz.'), g: { t: 'lines', n: 1 }, title: N('Create a bus line', 'Bir otobüs hattı kur'), reward: { gold: 1500 } },
    { who: 'riza', stage: 3, text: N('Tourists! Boats full of them. Let us reach 120 visitors.', 'Turistler! Tekneler dolusu. Hadi 120 ziyaretçiye ulaşalım.'), g: { t: 'tourists', n: 120 }, title: N('Reach 120 tourists', '120 turiste ulaş'), reward: { gold: 3000 } },
    { who: 'defne', stage: 3, text: N('Every great city has a stage. Build the Opera House.', 'Her büyük şehrin bir sahnesi vardır. Opera Binasını yap.'), g: { t: 'count', id: 'opera', n: 1 }, title: N('Build the Opera House', 'Opera Binasını inşa et'), reward: { gold: 8000 } },
    { who: 'can', stage: 4, text: N('Science never sleeps. Complete four discoveries in total.', 'Bilim hiç uyumaz. Toplam dört buluşa ulaş.'), g: { t: 'research', n: 4 }, title: N('Complete 4 researches', '4 araştırma tamamla'), reward: { gold: 6000 } },
    { who: 'defne', stage: 4, text: N('One last dream: a tower that touches the horizon.', 'Son bir hayal: ufka dokunan bir kule.'), g: { t: 'count', id: 'skyneedle', n: 1 }, title: N('Build the Sky Needle', 'Gökyüzü Kulesini inşa et'), reward: { gold: 20000 } },
    { who: 'muhtar', stage: 4, text: N('Look at what we built together… Five thousand souls call this home. Thank you.', 'Bak birlikte neler yaptık… Beş bin can burayı yuva biliyor. Teşekkür ederim.'), g: { t: 'pop', n: 5000 }, title: N('Reach 5,000 residents', '5.000 nüfusa ulaş'), reward: { gold: 15000 } },
  ];

  // ---------- daily & weekly tasks ----------
  LH.DAILY = [
    { t: 'built', n: (s) => 3 + s, title: N('Build {n} things', '{n} yapı inşa et') },
    { t: 'earned', n: (s) => Math.round(400 * Math.pow(s + 1, 1.7) / 50) * 50, title: N('Earn {n} gold', '{n} altın kazan') },
    { t: 'planted', n: () => 6, title: N('Plant {n} trees or flowers', '{n} ağaç ya da çiçek dik') },
    { t: 'upgrades', n: (s) => 1 + Math.min(3, s), title: N('Upgrade {n} buildings', '{n} binayı geliştir') },
    { t: 'requests', n: () => 2, title: N('Fulfil {n} citizen requests', '{n} vatandaş isteğini karşıla') },
    { t: 'roadsBuilt', n: () => 10, title: N('Lay {n} road tiles', '{n} kare yol döşe') },
    { t: 'claims', n: () => 2, title: N('Claim {n} mission rewards', '{n} görev ödülü topla') },
  ];

  // ---------- scenarios ----------
  LH.SCENARIOS = [
    { id: 'main', name: N('Free play', 'Serbest Oyun'), desc: N('Your own city, at your own pace.', 'Kendi şehrin, kendi hızında.'), color: '#4a6f53' },
    { id: 'island', world: 'island', gold: 2000, rules: { onlyBiomes: ['coast', 'ocean'] }, goal: { t: 'pop', n: 400 }, name: N('Island City', 'Ada Şehri'),
      desc: N('A small island in the open sea. Only sea and coast plots can be bought. Reach 400 residents.', 'Açık denizde küçük bir ada. Sadece deniz ve kıyı arazisi alınabilir. 400 nüfusa ulaş.'), color: '#5fb3c4' },
    { id: 'forest', world: 'forest', gold: 1600, rules: { noClear: true }, goal: { t: 'happy', n: 80, minPop: 200 }, name: N('Forest Village', 'Orman Köyü'),
      desc: N('Not a single tree may be cut. Reach 80% happiness with 200 residents.', 'Tek bir ağaç bile kesilemez. 200 nüfusla %80 mutluluğa ulaş.'), color: '#5f8b5b' },
    { id: 'drought', world: 'dry', gold: 1600, rules: { water: 0.5 }, goal: { t: 'pop', n: 600 }, name: N('Drought', 'Kuraklık'),
      desc: N('Water sources give half. Reach 600 residents.', 'Su kaynakları yarı verimle çalışır. 600 nüfusa ulaş.'), color: '#d59a3a' },
    { id: 'paradise', gold: 2600, rules: { banCats: ['industry'] }, goal: { t: 'tourists', n: 150 }, name: N('Tourist Paradise', 'Turizm Cenneti'),
      desc: N('No industry allowed. Welcome 150 tourists.', 'Sanayi yasak. 150 turisti ağırla.'), color: '#e58f7a' },
  ];

  // ---------- research ----------
  LH.TECH = [
    { id: 'solar', cost: 60, name: N('Better Solar Cells', 'Verimli Güneş Hücreleri'), desc: N('Solar farms +30% power.', 'Güneş tarlaları +%30 enerji.') },
    { id: 'fastbuild', cost: 80, name: N('Prefab Building', 'Prefabrik Yapı'), desc: N('Construction 40% faster.', 'İnşaatlar %40 daha hızlı.') },
    { id: 'greenroof', cost: 90, name: N('Green Roofs', 'Yeşil Çatılar'), desc: N('Homes +2 happiness.', 'Evler +2 mutluluk.') },
    { id: 'desal', cost: 100, name: N('Water Recycling', 'Su Geri Dönüşümü'), desc: N('Water supply +25%.', 'Su arzı +%25.') },
    { id: 'quiet', cost: 120, name: N('Clean Industry', 'Temiz Sanayi'), desc: N('Industry pollution −40%.', 'Sanayi kirliliği −%40.') },
    { id: 'logistics', cost: 140, name: N('Logistics', 'Lojistik'), desc: N('Processed goods sell for +20%.', 'İşlenmiş mallar +%20 fiyata satılır.') },
    { id: 'tourism', cost: 150, name: N('Tourism Marketing', 'Turizm Tanıtımı'), desc: N('Tourists +20%.', 'Turistler +%20.') },
    { id: 'grid', cost: 170, name: N('Smart Grid', 'Akıllı Şebeke'), desc: N('Power demand −15%.', 'Enerji talebi −%15.') },
    { id: 'tax', cost: 200, name: N('Fair Taxation', 'Adil Vergi'), desc: N('Tax income +10%.', 'Vergi geliri +%10.') },
    { id: 'transit', cost: 220, name: N('Express Buses', 'Ekspres Otobüs'), desc: N('Bus lines reach 2 tiles further.', 'Otobüs hatları 2 kare daha uzağa ulaşır.') },
  ];
  // research points per minute
  if (def('library')) def('library').rp = 3;
  if (def('university')) def('university').rp = 8;
  if (def('school')) def('school').rp = 0.5;
  if (def('museum')) def('museum').rp = 1;

  // ---------- missions & achievements for the new content ----------
  const MS = (stage, id, g, title, reward) => LH.MISSIONS.push(Object.assign({ stage, req: false, title }, g, { of: g.id, id, reward }));
  MS(0, 'x0a', { t: 'requests', n: 1 }, N('Fulfil a citizen request', 'Bir vatandaş isteğini karşıla'), { gold: 150 });
  MS(1, 'x1a', { t: 'count', id: 'oldmill', n: 1 }, N('Build the Stone Windmill', 'Taş Değirmeni inşa et'), { gold: 1200 });
  MS(1, 'x1b', { t: 'count', id: 'flourmill', n: 1 }, N('Mill your wheat into flour', 'Buğdayını una çevir'), { gold: 400 });
  MS(1, 'x1c', { t: 'terra', n: 10 }, N('Reshape 10 tiles of land', '10 kare araziyi düzenle'), { gold: 300 });
  MS(2, 'x2a', { t: 'count', id: 'castle', n: 1 }, N('Build the Castle', 'Kaleyi inşa et'), { gold: 2500 });
  MS(2, 'x2b', { t: 'exports', n: 20 }, N('Export 20 goods per minute', 'Dakikada 20 mal ihraç et'), { gold: 1500 });
  MS(2, 'x2c', { t: 'count', id: 'chalet', n: 3 }, N('Build 3 mountain chalets', '3 dağ evi yap'), { gold: 700 });
  MS(2, 'x2d', { t: 'lines', n: 1 }, N('Open a bus line', 'Bir otobüs hattı aç'), { gold: 1000 });
  MS(3, 'x3a', { t: 'count', id: 'opera', n: 1 }, N('Build the Opera House', 'Opera Binasını inşa et'), { gold: 6000 });
  MS(3, 'x3b', { t: 'tourists', n: 100 }, N('Welcome 100 tourists', '100 turisti ağırla'), { gold: 2500 });
  MS(3, 'x3c', { t: 'research', n: 3 }, N('Complete 3 researches', '3 araştırma tamamla'), { gold: 2000 });
  MS(4, 'x4a', { t: 'count', id: 'skyneedle', n: 1 }, N('Build the Sky Needle', 'Gökyüzü Kulesini inşa et'), { gold: 15000 });
  MS(4, 'x4b', { t: 'tourists', n: 300 }, N('Welcome 300 tourists', '300 turisti ağırla'), { gold: 8000 });
  MS(4, 'x4c', { t: 'exports', n: 60 }, N('Export 60 goods per minute', 'Dakikada 60 mal ihraç et'), { gold: 6000 });
  const AC = (id, icon, g, title, reward) => LH.ACHIEVEMENTS.push(Object.assign({ icon, title }, g, { of: g.id, id, reward }));
  [[5, 400], [25, 2000], [75, 6000]].forEach(([n, r]) => AC('req' + n, 'smile', { t: 'requests', n }, N(`Good neighbour: ${n} requests`, `İyi komşu: ${n} istek`), { gold: r }));
  [[4, 3000]].forEach(([n, r]) => AC('lm' + n, 'star', { t: 'tab', tab: 'landmark', n }, N('All four landmarks', 'Dört simge yapının hepsi'), { gold: r }));
  [[50, 1000], [250, 5000]].forEach(([n, r]) => AC('tour' + n, 'person', { t: 'tourists', n }, N(`Tour guide: ${n} tourists`, `Rehber: ${n} turist`), { gold: r }));
  [[5, 2000], [10, 8000]].forEach(([n, r]) => AC('tech' + n, 'key', { t: 'research', n }, N(`Scholar: ${n} researches`, `Bilgin: ${n} araştırma`), { gold: r }));
  [[50, 1500], [100, 5000]].forEach(([n, r]) => AC('album' + n, 'trophy', { t: 'album', n }, N(`Collector: ${n}% of the guide`, `Koleksiyoncu: rehberin %${n}'ı`), { gold: r }));
  [[7, 1500], [30, 8000]].forEach(([n, r]) => AC('streak' + n, 'flag', { t: 'streak', n }, N(`Loyal mayor: ${n}-day streak`, `Sadık başkan: ${n} gün seri`), { gold: r }));
  AC('seasons', 'leaf', { t: 'seasons', n: 4 }, N('A full year', 'Tam bir yıl'), { gold: 1500 });

  // ---------- events: calm nature ----------
  LH.EVENTS.push(
    { id: 'storm', dur: 90, minPop: 60, fx: { rain: 1, waterStop: 1, happy: -2 }, title: N('Sea storm', 'Deniz fırtınası'), text: N('Waves are high. Sea buildings pause for a while.', 'Dalgalar yüksek. Deniz yapıları bir süre duruyor.') },
    { id: 'harvest', dur: 150, minPop: 40, fx: { farm: 1.5 }, title: N('Harvest festival', 'Hasat şenliği'), text: N('Farms and vineyards +50%.', 'Çiftlikler ve bağlar +%50.') },
    { id: 'heatwave', dur: 120, minPop: 80, fx: { beach: 1.6, waterUse: 1.25 }, title: N('Heatwave', 'Sıcak hava dalgası'), text: N('Beaches are packed, water use +25%.', 'Plajlar dolup taşıyor, su kullanımı +%25.') },
  );

  // ---------- strings ----------
  LH.addStrings('en', {
    onlyHill: 'Must be placed on hills', noClear: 'Trees may not be cut here', banned: 'Not allowed in this scenario', unique: 'You can only build one',
    badTerrain: 'This tool does nothing here', building: 'Under construction', finishNow: 'Finish now', builtDone: '{b} is finished!',
    story: 'Story', daily: 'Daily', album: 'Guide', requests: 'Citizen requests', show: 'Show', streak: '{n}-day streak', dailyTasks: 'Today', weeklyTasks: 'This week', resetIn: 'new in {t}', resetNote: 'Tasks follow the real calendar: new daily tasks at midnight, new weekly tasks every Monday.', durDH: '{d} d {h} h', durHM: '{h} h {m} min', durM: '{m} min',
    loginReward: 'Daily reward', newDay: 'A new day in your city', albumProgress: '{n} of {m} discovered', production: 'Production', research: 'Research', overview: 'Overview',
    tourists: 'Tourists', beds: 'Beds', tourIncome: 'Tourism income', attraction: 'Attraction', chains: 'Production chains', raw: 'Raw', processed: 'Processed', exported: 'Exported',
    noPort: 'No trade port: goods sell locally at 50%.', withPort: 'Trade port: exports at full price.', rp: 'Research points', rpMin: 'RP/min', researching: 'Researching', pick: 'Pick',
    researchDone: 'Research complete: {r}', needLibrary: 'Build a library to start researching.', scenarios: 'Scenarios', play: 'Play', completed: 'Completed', goal: 'Goal',
    scenarioWon: 'Scenario complete!', season: 'Season', lines: 'Bus lines', newLine: 'New line', lineHint: 'Tap bus stops in order, then Done', lineStops: '{n} stops',
    noPath: 'No road between these stops', delLine: 'Delete line', fire: 'Wildfire!', fireOut: 'The fire brigade put out the fire', fireBurnt: 'The fire burnt out some trees',
    reqDone: 'Request fulfilled', from: 'from', storyNext: 'Continue', storyLater: 'Later', chapter: 'Chapter {n}', tutorialLine: 'Bus lines', storyEnd: 'The story is complete. Thank you, mayor!',
    exports: 'Exports', perMinS: '/min', helpChains: 'Raw goods → processing building → trade port', cityName: 'City name', speedUp: 'Speed up',
  });
  LH.addStrings('tr', {
    onlyHill: 'Tepeye yerleştirilmeli', noClear: 'Burada ağaç kesilemez', banned: 'Bu senaryoda yasak', unique: 'Bundan sadece bir tane yapılabilir',
    badTerrain: 'Bu araç burada işe yaramaz', building: 'İnşaat sürüyor', finishNow: 'Hemen bitir', builtDone: '{b} tamamlandı!',
    story: 'Hikaye', daily: 'Günlük', album: 'Rehber', requests: 'Vatandaş istekleri', show: 'Göster', streak: '{n} gün seri', dailyTasks: 'Bugün', weeklyTasks: 'Bu hafta', resetIn: '{t} sonra yenilenir', resetNote: 'Görevler gerçek takvime göre yenilenir: günlükler her gece 00:00’da, haftalıklar her pazartesi.', durDH: '{d} gün {h} sa', durHM: '{h} sa {m} dk', durM: '{m} dk',
    loginReward: 'Günlük ödül', newDay: 'Şehrinde yeni bir gün', albumProgress: '{m} yapıdan {n} tanesi keşfedildi', production: 'Üretim', research: 'Araştırma', overview: 'Genel',
    tourists: 'Turist', beds: 'Yatak', tourIncome: 'Turizm geliri', attraction: 'Çekicilik', chains: 'Üretim zincirleri', raw: 'Ham', processed: 'İşlenen', exported: 'İhracat',
    noPort: 'Ticaret limanı yok: mallar yerelde %50 fiyata satılıyor.', withPort: 'Ticaret limanı var: tam fiyata ihracat.', rp: 'Araştırma puanı', rpMin: 'AP/dk', researching: 'Araştırılıyor', pick: 'Seç',
    researchDone: 'Araştırma tamamlandı: {r}', needLibrary: 'Araştırmaya başlamak için bir kütüphane kur.', scenarios: 'Senaryolar', play: 'Oyna', completed: 'Tamamlandı', goal: 'Hedef',
    scenarioWon: 'Senaryo tamamlandı!', season: 'Mevsim', lines: 'Otobüs hatları', newLine: 'Yeni hat', lineHint: 'Durakları sırayla seç, sonra Tamam', lineStops: '{n} durak',
    noPath: 'Bu duraklar arasında yol yok', delLine: 'Hattı sil', fire: 'Orman yangını!', fireOut: 'İtfaiye yangını söndürdü', fireBurnt: 'Yangın birkaç ağacı yaktı',
    reqDone: 'İstek karşılandı', from: '', storyNext: 'Devam', storyLater: 'Sonra', chapter: 'Bölüm {n}', tutorialLine: 'Otobüs hatları', storyEnd: 'Hikaye tamamlandı. Teşekkürler başkan!',
    exports: 'İhracat', perMinS: '/dk', helpChains: 'Ham madde → işleme tesisi → ticaret limanı', cityName: 'Şehir adı', speedUp: 'Hızlandır',
  });
})();
