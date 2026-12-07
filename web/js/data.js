/* Little Horizon — game data: categories, buildings, stages, missions, achievements, events */
(function () {
  const LH = (window.LH = window.LH || {});

  LH.CATS = [
    { id: 'roads', dot: '#9a9a9a', name: { en: 'Roads', tr: 'Yollar' } }, // first: the most used tab
    { id: 'homes', dot: '#e0a27c', name: { en: 'Homes', tr: 'Konut' } },
    { id: 'shops', dot: '#7ea6c9', name: { en: 'Shops', tr: 'Ticaret' } },
    { id: 'industry', dot: '#a8a092', name: { en: 'Industry', tr: 'Sanayi' } },
    { id: 'services', dot: '#c27b9a', name: { en: 'Services', tr: 'Hizmet' } },
    { id: 'utilities', dot: '#e2b85c', name: { en: 'Utilities', tr: 'Altyapı' } },
    { id: 'nature', dot: '#86b07a', name: { en: 'Nature', tr: 'Doğa' } },
    { id: 'decor', dot: '#b49ad0', name: { en: 'Decor', tr: 'Süsleme' } },
    { id: 'water', dot: '#5fb3c4', name: { en: 'Waterfront', tr: 'Kıyı & Deniz' } },
  ];

  LH.STAGES = [
    { name: { en: 'Hamlet', tr: 'Mezra' }, pop: 0 },
    { name: { en: 'Village', tr: 'Köy' }, pop: 100 },
    { name: { en: 'Town', tr: 'Kasaba' }, pop: 400 },
    { name: { en: 'City', tr: 'Şehir' }, pop: 2000 },
    { name: { en: 'Metropolis', tr: 'Metropol' }, pop: 7000 },
    { name: { en: 'Megacity', tr: 'Megakent' }, pop: 22000 },
    { name: { en: 'Horizon City', tr: 'Ufuk Şehri' }, pop: 60000 },
  ];

  LH.BIOMES = {
    meadow: { name: { en: 'Meadow', tr: 'Çayır' }, mult: 1, perk: { en: 'Farms +25% income', tr: 'Çiftlikler +%25 gelir' } },
    forest: { name: { en: 'Forest', tr: 'Orman' }, mult: 0.9, perk: { en: 'Homes +5 happiness', tr: 'Evler +5 mutluluk' } },
    hills: { name: { en: 'Hills', tr: 'Tepeler' }, mult: 0.9, perk: { en: 'Wind turbines +50% power', tr: 'Rüzgar türbinleri +%50 enerji' } },
    lake: { name: { en: 'Lakeside', tr: 'Göl Kıyısı' }, mult: 1.15, perk: { en: 'Homes +4 happiness, pumps +50%', tr: 'Evler +4 mutluluk, pompalar +%50' } },
    coast: { name: { en: 'Coast', tr: 'Sahil' }, mult: 1.3, perk: { en: 'Hotels & cafés +40% income', tr: 'Otel ve kafeler +%40 gelir' } },
    ocean: { name: { en: 'Open Sea', tr: 'Açık Deniz' }, mult: 0.55, perk: { en: 'Water structures +25% income', tr: 'Deniz yapıları +%25 gelir' } },
  };

  // ---- Buildings -------------------------------------------------------
  // level fields: pop, jobs, inc (gold/min), upk (upkeep/min), pw/wa (use), pwS/waS (supply),
  // hap {r,v}, pol {r,v}, up (cost to reach this level)
  const D = [];
  function B(id, cat, o) { o.id = id; o.cat = cat; o.size = o.size || 1; o.stage = o.stage || 0; D.push(o); return o; }
  const N = (en, tr) => ({ en, tr });

  // HOMES
  B('house', 'homes', { cost: 120, name: N('House', 'Ev'), desc: N('A cozy starter home. Upgrades all the way to a premium residence.', 'Sıcak bir başlangıç evi. Lüks bir konuta kadar gelişir.'),
    lvName: [N('Countryside house', 'Kır evi'), N('Family house', 'Aile evi'), N('Modern residence', 'Modern konut'), N('Premium residence', 'Lüks konut')],
    lv: [{ pop: 6, pw: 1, wa: 1 }, { pop: 10, pw: 1, wa: 1, up: 220 }, { pop: 16, pw: 2, wa: 2, up: 520 }, { pop: 24, pw: 2, wa: 2, up: 1100 }] });
  B('cottage', 'homes', { cost: 90, name: N('Log Cabin', 'Kütük Kulübe'), desc: N('Rustic cabin that loves the woods.', 'Ormanı seven rustik bir kulübe.'),
    lv: [{ pop: 4, pw: 0, wa: 1, hap: { r: 1, v: 1 } }, { pop: 7, pw: 1, wa: 1, up: 180, hap: { r: 1, v: 2 } }] });
  B('villa', 'homes', { stage: 2, cost: 700, name: N('Villa', 'Villa'), desc: N('Spacious home with a pool. Shines on the coast.', 'Havuzlu ferah ev. Sahilde parlar.'),
    lv: [{ pop: 12, pw: 2, wa: 3, hap: { r: 2, v: 2 } }, { pop: 18, pw: 3, wa: 3, up: 1200, hap: { r: 2, v: 3 } }] });
  B('apartment', 'homes', { stage: 2, cost: 900, name: N('Apartments', 'Apartman'), desc: N('Mid-rise homes for a growing town.', 'Büyüyen kasaba için orta katlı konutlar.'),
    lv: [{ pop: 40, pw: 3, wa: 3 }, { pop: 60, pw: 4, wa: 4, up: 1500 }, { pop: 85, pw: 5, wa: 5, up: 2800 }] });
  B('tower', 'homes', { stage: 4, cost: 4200, name: N('Luxury Tower', 'Lüks Kule'), desc: N('A skyscraper for metropolitan living.', 'Metropol yaşamı için bir gökdelen.'),
    lv: [{ pop: 160, pw: 8, wa: 8 }, { pop: 220, pw: 10, wa: 10, up: 5000 }, { pop: 300, pw: 12, wa: 12, up: 8000 }] });
  B('complex', 'homes', { stage: 4, size: 2, cost: 9500, name: N('High-rise Complex', 'Yüksek Site'), desc: N('Twin towers on a garden podium.', 'Bahçeli podyum üzerinde ikiz kuleler.'),
    lv: [{ pop: 420, pw: 18, wa: 18, hap: { r: 2, v: 2 } }, { pop: 580, pw: 24, wa: 24, up: 12000, hap: { r: 2, v: 3 } }] });

  // SHOPS
  B('cafe', 'shops', { cost: 180, name: N('Café', 'Kafe'), desc: N('Coffee, pastries and a reason to stroll.', 'Kahve, poğaça ve yürüyüşe bir bahane.'),
    lv: [{ jobs: 3, inc: 40, pw: 1, wa: 1, hap: { r: 3, v: 2 } }, { jobs: 4, inc: 65, pw: 1, wa: 1, up: 300, hap: { r: 3, v: 3 } }, { jobs: 5, inc: 100, pw: 2, wa: 1, up: 650, hap: { r: 3, v: 4 } }] });
  B('bakery', 'shops', { cost: 220, name: N('Bakery', 'Fırın'), desc: N('Warm bread every morning.', 'Her sabah sıcacık ekmek.'),
    lv: [{ jobs: 3, inc: 45, pw: 1, wa: 1, hap: { r: 3, v: 2 } }, { jobs: 4, inc: 75, pw: 2, wa: 1, up: 360 }, { jobs: 6, inc: 115, pw: 2, wa: 2, up: 760 }] });
  B('grocery', 'shops', { stage: 1, cost: 400, name: N('Grocery Store', 'Bakkal'), desc: N('Everyday essentials. Upgrades into a market.', 'Günlük ihtiyaçlar. Markete dönüşür.'),
    lv: [{ jobs: 6, inc: 80, pw: 2, wa: 1 }, { jobs: 8, inc: 130, pw: 2, wa: 1, up: 650 }, { jobs: 10, inc: 200, pw: 3, wa: 2, up: 1300 }] });
  B('restaurant', 'shops', { stage: 2, cost: 800, name: N('Restaurant', 'Restoran'), desc: N('Evening tables under warm string lights.', 'Sıcak ışıklar altında akşam yemekleri.'),
    lv: [{ jobs: 8, inc: 150, pw: 2, wa: 2, hap: { r: 3, v: 3 } }, { jobs: 10, inc: 240, pw: 3, wa: 3, up: 1300, hap: { r: 3, v: 4 } }] });
  B('supermarket', 'shops', { stage: 2, cost: 1500, name: N('Supermarket', 'Süpermarket'), desc: N('Big aisles, big baskets.', 'Geniş reyonlar, dolu sepetler.'),
    lv: [{ jobs: 14, inc: 260, pw: 4, wa: 2 }, { jobs: 18, inc: 400, pw: 5, wa: 2, up: 2400 }] });
  B('office', 'shops', { stage: 3, cost: 2600, name: N('Office Tower', 'Ofis Binası'), desc: N('Glass, coffee and quarterly reports.', 'Cam cephe, kahve ve çeyrek raporları.'),
    lv: [{ jobs: 40, inc: 500, pw: 6, wa: 3 }, { jobs: 55, inc: 800, pw: 8, wa: 4, up: 3800 }, { jobs: 70, inc: 1200, pw: 10, wa: 5, up: 6000 }] });
  B('hotel', 'shops', { stage: 3, cost: 3200, name: N('Hotel', 'Otel'), desc: N('Sea views sell rooms. +40% on the coast.', 'Deniz manzarası oda satar. Sahilde +%40.'),
    lv: [{ jobs: 20, inc: 520, pw: 6, wa: 6, hap: { r: 2, v: 2 } }, { jobs: 28, inc: 820, pw: 8, wa: 8, up: 4500, hap: { r: 2, v: 3 } }] });
  B('mall', 'shops', { stage: 3, size: 2, cost: 6000, name: N('Shopping Center', 'Alışveriş Merkezi'), desc: N('Everything under one glass roof.', 'Her şey tek bir cam çatı altında.'),
    lv: [{ jobs: 60, inc: 1200, pw: 12, wa: 6, hap: { r: 5, v: 4 } }, { jobs: 80, inc: 1800, pw: 15, wa: 8, up: 8000, hap: { r: 5, v: 5 } }] });

  // INDUSTRY
  B('farm', 'industry', { cost: 150, name: N('Farm', 'Çiftlik'), desc: N('Golden fields and a red barn. +25% on meadows.', 'Altın tarlalar ve kırmızı ambar. Çayırda +%25.'),
    lv: [{ jobs: 4, inc: 30, wa: 1 }, { jobs: 5, inc: 50, wa: 1, up: 260 }, { jobs: 6, inc: 75, wa: 2, up: 520 }] });
  B('workshop', 'industry', { stage: 1, cost: 350, name: N('Workshop', 'Atölye'), desc: N('Carpenters and tinkerers. A little noisy.', 'Marangozlar ve ustalar. Biraz gürültülü.'),
    lv: [{ jobs: 6, inc: 70, pw: 2, pol: { r: 2, v: 3 } }, { jobs: 8, inc: 110, pw: 3, up: 600, pol: { r: 2, v: 3 } }, { jobs: 10, inc: 170, pw: 3, up: 1100, pol: { r: 2, v: 4 } }] });
  B('warehouse', 'industry', { stage: 1, cost: 600, name: N('Warehouse', 'Depo'), desc: N('Storage that keeps trade moving.', 'Ticareti döndüren depolama.'),
    lv: [{ jobs: 8, inc: 110, pw: 2, pol: { r: 2, v: 2 } }, { jobs: 10, inc: 170, pw: 3, up: 1000, pol: { r: 2, v: 2 } }] });
  B('factory', 'industry', { stage: 2, size: 2, cost: 1800, name: N('Factory', 'Fabrika'), desc: N('Big output, big smoke. Keep homes away.', 'Yüksek üretim, bol duman. Evlerden uzak tut.'),
    lv: [{ jobs: 30, inc: 380, pw: 8, wa: 3, pol: { r: 4, v: 10 } }, { jobs: 38, inc: 600, pw: 10, wa: 4, up: 2800, pol: { r: 4, v: 10 } }, { jobs: 46, inc: 900, pw: 12, wa: 5, up: 4600, pol: { r: 5, v: 11 } }] });
  B('recycling', 'industry', { stage: 3, cost: 2500, name: N('Recycling Center', 'Geri Dönüşüm'), desc: N('Turns waste into value. Cleans the air nearby.', 'Atığı değere çevirir. Çevresini temizler.'),
    lv: [{ jobs: 15, inc: 250, pw: 5, wa: 2, pol: { r: 4, v: -8 } }, { jobs: 20, inc: 380, pw: 6, wa: 2, up: 3200, pol: { r: 5, v: -10 } }] });
  B('techpark', 'industry', { stage: 4, size: 2, cost: 8000, name: N('Tech Campus', 'Teknoloji Kampüsü'), desc: N('Clean high-tech jobs on a green campus.', 'Yeşil kampüste temiz yüksek teknoloji işleri.'),
    lv: [{ jobs: 80, inc: 1600, pw: 14, wa: 6, hap: { r: 3, v: 2 } }, { jobs: 100, inc: 2400, pw: 18, wa: 8, up: 10000, hap: { r: 3, v: 3 } }] });

  // SERVICES
  B('school', 'services', { stage: 1, cost: 800, svc: 'school', name: N('School', 'Okul'), desc: N('Families want classrooms nearby.', 'Aileler yakında okul ister.'),
    lv: [{ jobs: 6, upk: 30, pw: 2, wa: 2, hap: { r: 6, v: 8 } }, { jobs: 9, upk: 40, pw: 3, wa: 2, up: 1300, hap: { r: 7, v: 10 } }] });
  B('police', 'services', { stage: 1, cost: 600, svc: 'police', name: N('Police Station', 'Karakol'), desc: N('Safer streets nearby.', 'Daha güvenli sokaklar.'),
    lv: [{ jobs: 5, upk: 25, pw: 2, wa: 1, hap: { r: 6, v: 5 } }, { jobs: 8, upk: 35, pw: 3, wa: 1, up: 1000, hap: { r: 7, v: 6 } }] });
  B('fire', 'services', { stage: 1, cost: 600, svc: 'fire', name: N('Fire Station', 'İtfaiye'), desc: N('Peace of mind for the neighborhood.', 'Mahalleye iç huzuru.'),
    lv: [{ jobs: 5, upk: 25, pw: 2, wa: 2, hap: { r: 6, v: 5 } }, { jobs: 8, upk: 35, pw: 3, wa: 3, up: 1000, hap: { r: 7, v: 6 } }] });
  B('clinic', 'services', { stage: 1, cost: 700, svc: 'health', name: N('Clinic', 'Sağlık Ocağı'), desc: N('A doctor around the corner.', 'Köşe başında bir doktor.'),
    lv: [{ jobs: 5, upk: 25, pw: 2, wa: 2, hap: { r: 5, v: 6 } }] });
  B('hospital', 'services', { stage: 2, size: 2, cost: 2400, svc: 'health', name: N('Hospital', 'Hastane'), desc: N('Care for the whole town.', 'Tüm kasabaya sağlık hizmeti.'),
    lv: [{ jobs: 20, upk: 80, pw: 6, wa: 5, hap: { r: 9, v: 10 } }, { jobs: 28, upk: 100, pw: 8, wa: 6, up: 3500, hap: { r: 11, v: 12 } }] });
  B('cityhall', 'services', { stage: 2, size: 2, cost: 3000, svc: 'hall', name: N('City Hall', 'Belediye'), desc: N('Lifts happiness citywide. +10% taxes.', 'Tüm şehirde mutluluk. Vergiler +%10.'),
    lv: [{ jobs: 12, upk: 50, pw: 4, wa: 2 }] });
  B('library', 'services', { stage: 2, cost: 1100, svc: 'library', name: N('Library', 'Kütüphane'), desc: N('Quiet halls full of stories.', 'Hikâyelerle dolu sessiz salonlar.'),
    lv: [{ jobs: 4, upk: 30, pw: 2, wa: 1, hap: { r: 6, v: 6 } }, { jobs: 6, upk: 40, pw: 3, wa: 1, up: 1500, hap: { r: 7, v: 7 } }] });
  B('busstop', 'services', { stage: 2, cost: 500, svc: 'transit', name: N('Bus Station', 'Otobüs Durağı'), desc: N('Public transport. Put it beside a road, or right on a road for a small kerbside stop that buses pull in at.', 'Toplu taşıma. Yolun yanına koy ya da doğrudan yolun üstüne bırak: kenarda küçük bir durak olur, otobüsler orada durur.'),
    lv: [{ jobs: 3, upk: 15, pw: 1, hap: { r: 5, v: 4 } }] });
  B('sports', 'services', { stage: 3, size: 2, cost: 3500, svc: 'sports', name: N('Sports Center', 'Spor Merkezi'), desc: N('A pitch, a track and loud weekends.', 'Saha, pist ve hareketli hafta sonları.'),
    lv: [{ jobs: 10, upk: 70, pw: 5, wa: 4, hap: { r: 7, v: 9 } }] });
  B('university', 'services', { stage: 4, size: 2, cost: 7000, svc: 'uni', name: N('University', 'Üniversite'), desc: N('Bright minds. Offices earn +15%.', 'Parlak zihinler. Ofisler +%15 kazanır.'),
    lv: [{ jobs: 40, upk: 150, pw: 10, wa: 6, hap: { r: 9, v: 10 } }] });

  // UTILITIES
  B('well', 'utilities', { cost: 100, name: N('Water Well', 'Su Kuyusu'), desc: N('Fresh water for a handful of homes.', 'Birkaç ev için temiz su.'),
    lv: [{ waS: 8, upk: 2 }, { waS: 14, upk: 3, up: 200 }] });
  B('windmill', 'utilities', { cost: 200, name: N('Wind Turbine', 'Rüzgar Türbini'), desc: N('Clean power. +50% on hills.', 'Temiz enerji. Tepelerde +%50.'),
    lv: [{ pwS: 10, upk: 5 }, { pwS: 16, upk: 6, up: 380 }] });
  B('watertower', 'utilities', { stage: 1, cost: 500, name: N('Water Tower', 'Su Kulesi'), desc: N('Keeps the taps running.', 'Musluklar akmaya devam eder.'),
    lv: [{ waS: 28, upk: 10 }, { waS: 40, upk: 12, up: 800 }] });
  B('solar', 'utilities', { stage: 2, cost: 1200, name: N('Solar Field', 'Güneş Paneli'), desc: N('Quiet panels soaking up the sun.', 'Güneşi emen sessiz paneller.'),
    lv: [{ pwS: 28, upk: 15 }, { pwS: 40, upk: 18, up: 1600 }] });
  B('pump', 'utilities', { stage: 2, cost: 900, needWater: true, name: N('Water Pump', 'Su Pompası'), desc: N('Must touch a lake or the sea.', 'Göle veya denize bitişik olmalı.'),
    lv: [{ waS: 60, upk: 20 }, { waS: 90, upk: 25, up: 1400 }] });
  B('powerplant', 'utilities', { stage: 2, size: 2, cost: 2500, name: N('Power Plant', 'Enerji Santrali'), desc: N('Lots of power. Lots of smoke.', 'Bol enerji. Bol duman.'),
    lv: [{ pwS: 90, upk: 60, pol: { r: 5, v: 12 } }, { pwS: 140, upk: 80, up: 3500, pol: { r: 5, v: 12 } }] });
  B('treatment', 'utilities', { stage: 3, size: 2, cost: 4000, name: N('Water Treatment', 'Arıtma Tesisi'), desc: N('Water for a whole city.', 'Koca bir şehre yetecek su.'),
    lv: [{ waS: 180, upk: 80 }, { waS: 260, upk: 100, up: 5000 }] });

  // NATURE
  B('tree', 'nature', { cost: 15, quick: true, name: N('Oak Tree', 'Meşe Ağacı'), desc: N('Shade, birds and a calmer street.', 'Gölge, kuşlar ve sakin bir sokak.'), lv: [{ hap: { r: 2, v: 1 } }] });
  B('pine', 'nature', { cost: 15, quick: true, name: N('Pine Tree', 'Çam Ağacı'), desc: N('Evergreen and tall.', 'Her daim yeşil ve uzun.'), lv: [{ hap: { r: 2, v: 1 } }] });
  B('cherry', 'nature', { cost: 45, quick: true, unlock: 'cherry', name: N('Cherry Blossom', 'Kiraz Çiçeği'), desc: N('Pink petals all year round. Mission reward.', 'Yıl boyu pembe yapraklar. Görev ödülü.'), lv: [{ hap: { r: 2, v: 3 } }] });
  B('palm', 'nature', { stage: 1, cost: 40, quick: true, name: N('Palm Tree', 'Palmiye'), desc: N('Beach vibes anywhere.', 'Her yerde sahil havası.'), lv: [{ hap: { r: 2, v: 2 } }] });
  B('bush', 'nature', { cost: 10, quick: true, name: N('Hedge', 'Çit Bitkisi'), desc: N('Neat green hedge.', 'Düzgün yeşil çit.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('flowers', 'nature', { cost: 40, quick: true, name: N('Flower Garden', 'Çiçek Bahçesi'), desc: N('Tulips, lavender and bees.', 'Laleler, lavanta ve arılar.'), lv: [{ hap: { r: 2, v: 2 } }] });
  B('park', 'nature', { cost: 120, name: N('Small Park', 'Küçük Park'), desc: N('Lawn, trees and a bench.', 'Çimen, ağaçlar ve bir bank.'), lv: [{ upk: 2, hap: { r: 3, v: 5 } }] });
  B('pond', 'nature', { cost: 200, name: N('Pond', 'Gölet'), desc: N('Ducks not included. Probably.', 'Ördekler dahil değil. Muhtemelen.'), lv: [{ upk: 2, hap: { r: 3, v: 4 } }] });
  B('bigpark', 'nature', { stage: 1, size: 2, cost: 500, name: N('Central Park', 'Merkez Park'), desc: N('Paths, a pond and big old trees.', 'Yollar, gölet ve koca ağaçlar.'), lv: [{ upk: 8, hap: { r: 5, v: 8 } }] });
  B('goldfountain', 'nature', { stage: 0, cost: 250, iap: 'lh.founder', unlockHidden: true, name: N('Golden Fountain', 'Altın Çeşme'), desc: N('Founders only. Gilded basins and a bright jet.', 'Sadece kuruculara. Yaldızlı havuzlar, ışıl ışıl su.'), lv: [{ upk: 0, hap: { r: 4, v: 9 } }] });
  B('fountain', 'nature', { stage: 1, cost: 350, name: N('Fountain', 'Çeşme'), desc: N('Sparkling water in the square.', 'Meydanda ışıldayan su.'), lv: [{ upk: 4, hap: { r: 3, v: 5 } }] });

  // DECOR
  B('bench', 'decor', { cost: 20, quick: true, name: N('Bench', 'Bank'), desc: N('A spot to sit and watch.', 'Oturup izlemek için bir köşe.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('lamp', 'decor', { cost: 30, quick: true, name: N('Street Lamp', 'Sokak Lambası'), desc: N('Warm light after sunset.', 'Gün batımından sonra sıcak ışık.'), lv: [{ pw: 0, hap: { r: 1, v: 1 } }] });
  B('gazebo', 'decor', { stage: 1, cost: 250, name: N('Gazebo', 'Çardak'), desc: N('Tea under a little roof.', 'Küçük bir çatı altında çay.'), lv: [{ hap: { r: 2, v: 3 } }] });
  B('playground', 'decor', { stage: 1, cost: 300, name: N('Playground', 'Oyun Parkı'), desc: N('Swings, a slide and laughter.', 'Salıncak, kaydırak ve kahkahalar.'), lv: [{ upk: 2, hap: { r: 3, v: 5 } }] });
  B('statue', 'decor', { stage: 2, cost: 600, name: N('Statue', 'Heykel'), desc: N('A founder, cast in bronze.', 'Bronzdan bir kurucu.'), lv: [{ hap: { r: 3, v: 5 } }] });
  B('lighthouse', 'decor', { tab: 'water', stage: 2, cost: 1500, needWater: true, name: N('Lighthouse', 'Deniz Feneri'), desc: N('Guides boats home. Must touch water.', 'Tekneleri eve döndürür. Suya bitişik olmalı.'), lv: [{ upk: 4, hap: { r: 4, v: 5 } }] });
  B('pier', 'decor', { tab: 'water', cost: 120, onWater: true, quick: true, paint: true, name: N('Pier', 'İskele'), desc: N('Wooden deck over the water.', 'Su üstünde ahşap iskele.'), lv: [{ hap: { r: 2, v: 2 } }] });
  B('ferris', 'decor', { stage: 3, size: 2, cost: 5000, name: N('Ferris Wheel', 'Dönme Dolap'), desc: N('Slow turns, big views.', 'Yavaş turlar, geniş manzaralar.'), lv: [{ upk: 30, pw: 4, hap: { r: 6, v: 10 } }] });
  B('goldstatue', 'decor', { cost: 1000, unlock: 'goldstatue', name: N('Golden Monument', 'Altın Anıt'), desc: N('Achievement reward. Pure bragging rights.', 'Başarım ödülü. Tamamen gösteriş.'), lv: [{ hap: { r: 5, v: 8 } }] });

  // MORE ON LAND
  B('townhouse', 'homes', { stage: 1, cost: 450, name: N('Townhouses', 'Sıra Evler'), desc: N('Three cheerful facades sharing walls.', 'Duvarlarını paylaşan üç neşeli cephe.'),
    lv: [{ pop: 18, pw: 2, wa: 2 }, { pop: 26, pw: 3, wa: 3, up: 800 }] });
  B('konak', 'homes', { stage: 3, cost: 2200, name: N('Mansion', 'Konak'), desc: N('Stone below, timber above, bay windows everywhere.', 'Altı taş, üstü ahşap, cumbalı bir konak.'),
    lv: [{ pop: 30, pw: 3, wa: 3, hap: { r: 2, v: 3 } }, { pop: 40, pw: 4, wa: 4, up: 3000, hap: { r: 2, v: 4 } }] });
  B('icecream', 'shops', { cost: 150, name: N('Ice Cream Kiosk', 'Dondurmacı'), desc: N('Three scoops, extra smiles.', 'Üç top, bol gülümseme.'),
    lv: [{ jobs: 2, inc: 35, pw: 1, hap: { r: 2, v: 2 } }, { jobs: 3, inc: 60, pw: 1, up: 260, hap: { r: 2, v: 3 } }] });
  B('bazaar', 'shops', { stage: 1, cost: 500, name: N('Bazaar', 'Pazar Yeri'), desc: N('Striped stalls, fresh fruit, loud bargains.', 'Çizgili tezgahlar, taze meyve, pazarlık sesleri.'),
    lv: [{ jobs: 8, inc: 110, wa: 1, hap: { r: 3, v: 3 } }, { jobs: 10, inc: 170, wa: 1, up: 800, hap: { r: 3, v: 4 } }] });
  B('gasstation', 'shops', { stage: 2, cost: 900, name: N('Gas Station', 'Benzinlik'), desc: N('Fuel, snacks and a squeaky door.', 'Yakıt, atıştırmalık ve gıcırdayan kapı.'),
    lv: [{ jobs: 4, inc: 170, pw: 2, pol: { r: 1, v: 2 } }] });
  B('cinema', 'shops', { stage: 3, cost: 2800, name: N('Cinema', 'Sinema'), desc: N('Popcorn and a glowing marquee.', 'Patlamış mısır ve parıldayan tabela.'),
    lv: [{ jobs: 12, inc: 450, pw: 5, wa: 2, hap: { r: 4, v: 4 } }, { jobs: 16, inc: 680, pw: 6, wa: 2, up: 3800, hap: { r: 4, v: 5 } }] });
  B('vineyard', 'industry', { cost: 200, name: N('Vineyard', 'Bağ'), desc: N('Neat vine rows. +30% on hills.', 'Düzenli asma sıraları. Tepelerde +%30.'),
    lv: [{ jobs: 3, inc: 40, wa: 1 }, { jobs: 4, inc: 65, wa: 1, up: 360 }] });
  B('greenhouse', 'industry', { stage: 1, cost: 450, name: N('Greenhouse', 'Sera'), desc: N('Tomatoes in December.', 'Aralıkta domates.'),
    lv: [{ jobs: 5, inc: 85, pw: 1, wa: 2 }, { jobs: 6, inc: 135, pw: 2, wa: 2, up: 700 }] });
  B('sawmill', 'industry', { stage: 1, cost: 550, name: N('Sawmill', 'Kereste Atölyesi'), desc: N('Turns logs into planks. +30% in forests.', 'Kütükleri tahtaya çevirir. Ormanda +%30.'),
    lv: [{ jobs: 7, inc: 120, pw: 2, pol: { r: 2, v: 3 } }, { jobs: 9, inc: 180, pw: 3, up: 900, pol: { r: 2, v: 3 } }] });
  B('kindergarten', 'services', { stage: 1, cost: 600, svc: 'school', name: N('Kindergarten', 'Kreş'), desc: N('Tiny chairs, big imaginations.', 'Küçük sandalyeler, kocaman hayaller.'),
    lv: [{ jobs: 4, upk: 20, pw: 1, wa: 1, hap: { r: 5, v: 6 } }] });
  B('postoffice', 'services', { stage: 1, cost: 500, svc: 'post', name: N('Post Office', 'Postane'), desc: N('Letters, parcels and local gossip.', 'Mektuplar, kargolar ve mahalle haberleri.'),
    lv: [{ jobs: 4, upk: 15, pw: 1, hap: { r: 5, v: 4 } }] });
  B('museum', 'services', { stage: 3, cost: 3000, svc: 'culture', name: N('Museum', 'Müze'), desc: N('History under a stone pediment.', 'Taş alınlık altında tarih.'),
    lv: [{ jobs: 8, upk: 60, pw: 3, wa: 1, hap: { r: 7, v: 8 } }, { jobs: 10, upk: 70, pw: 4, wa: 1, up: 3500, hap: { r: 8, v: 9 } }] });
  B('trainstation', 'services', { stage: 3, size: 2, cost: 4500, svc: 'transit', name: N('Train Station', 'Tren İstasyonu'), desc: N('Rails to the rest of the world.', 'Dünyanın geri kalanına raylar.'),
    lv: [{ jobs: 14, upk: 70, pw: 6, wa: 2, hap: { r: 8, v: 8 } }] });
  B('hydro', 'utilities', { stage: 2, cost: 2200, needWater: true, name: N('Hydro Plant', 'Hidroelektrik'), desc: N('Clean power from moving water. Must touch water.', 'Akan sudan temiz enerji. Suya bitişik olmalı.'),
    lv: [{ pwS: 70, upk: 30 }, { pwS: 100, upk: 35, up: 2800 }] });
  B('maple', 'nature', { cost: 20, quick: true, name: N('Maple Tree', 'Akçaağaç'), desc: N('Forever in autumn colours.', 'Hep sonbahar renklerinde.'), lv: [{ hap: { r: 2, v: 1 } }] });
  B('willow', 'nature', { cost: 25, quick: true, name: N('Willow', 'Söğüt'), desc: N('Lovely by a pond or a canal.', 'Gölet ya da kanal kenarına çok yakışır.'), lv: [{ hap: { r: 2, v: 2 } }] });
  B('garden', 'nature', { cost: 60, quick: true, name: N('Allotment', 'Hobi Bahçesi'), desc: N('Neighbours growing peppers together.', 'Komşular birlikte biber yetiştirir.'), lv: [{ hap: { r: 2, v: 3 } }] });
  B('picnic', 'decor', { cost: 60, quick: true, name: N('Picnic Spot', 'Piknik Alanı'), desc: N('A blanket, a basket, a lazy afternoon.', 'Bir örtü, bir sepet, tembel bir öğleden sonra.'), lv: [{ hap: { r: 2, v: 2 } }] });
  B('flagpole', 'decor', { cost: 40, quick: true, name: N('Flagpole', 'Bayrak Direği'), desc: N('Flutters proudly over the square.', 'Meydanda gururla dalgalanır.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('lookout', 'decor', { stage: 1, cost: 150, name: N('Lookout Point', 'Seyir Terası'), desc: N('A coin-operated telescope with a view.', 'Manzaralı, jetonlu bir dürbün.'), lv: [{ hap: { r: 2, v: 3 } }] });
  B('citygate', 'decor', { stage: 1, cost: 400, name: N('City Gate', 'Şehir Kapısı'), desc: N('Welcome to town. Please drive slowly.', 'Kasabaya hoş geldiniz. Lütfen yavaş sürün.'), lv: [{ hap: { r: 3, v: 4 } }] });
  B('clocktower', 'decor', { stage: 2, cost: 900, name: N('Clock Tower', 'Saat Kulesi'), desc: N('Everyone agrees what time it is.', 'Herkes saatte hemfikir.'), lv: [{ hap: { r: 4, v: 6 } }] });

  // WATERFRONT (beach and sea)
  const WF = (o) => Object.assign(o, { tab: 'water' });
  B('beach', 'decor', WF({ cost: 80, quick: true, onSand: true, name: N('Beach', 'Plaj'), desc: N('Umbrellas and loungers. Sand only.', 'Şemsiyeler ve şezlonglar. Sadece kumda.'), lv: [{ hap: { r: 3, v: 4 } }] }));
  B('beachbar', 'shops', WF({ stage: 1, cost: 350, onSand: true, noRoad: true, name: N('Beach Kiosk', 'Plaj Büfesi'), desc: N('Ice-cold lemonade with sand between your toes.', 'Ayak parmaklarında kum, elde buz gibi limonata.'),
    lv: [{ jobs: 3, inc: 70, wa: 1, hap: { r: 3, v: 3 } }, { jobs: 4, inc: 110, wa: 1, up: 550, hap: { r: 3, v: 4 } }] }));
  B('lifeguard', 'decor', WF({ stage: 1, cost: 220, onSand: true, name: N('Lifeguard Tower', 'Cankurtaran Kulesi'), desc: N('Safe swimming for everyone.', 'Herkes için güvenli yüzme.'), lv: [{ hap: { r: 4, v: 4 } }] }));
  B('volley', 'decor', WF({ stage: 1, cost: 260, onSand: true, name: N('Beach Volleyball', 'Plaj Voleybolu'), desc: N('Sunset matches on the sand.', 'Gün batımında kumda maçlar.'), lv: [{ hap: { r: 3, v: 5 } }] }));
  B('waterpark', 'shops', WF({ stage: 3, size: 2, cost: 5200, name: N('Water Park', 'Su Parkı'), desc: N('Slides, splashes and screaming kids.', 'Kaydıraklar, sıçrayan sular ve çığlıklar.'),
    lv: [{ jobs: 14, inc: 520, pw: 4, wa: 8, hap: { r: 6, v: 7 } }] }));
  B('buoys', 'decor', WF({ cost: 20, quick: true, paint: true, onWater: true, name: N('Buoys', 'Şamandıralar'), desc: N('Marks the swimming area.', 'Yüzme alanını belirler.'), lv: [{ hap: { r: 1, v: 1 } }] }));
  B('swimdeck', 'decor', WF({ cost: 150, onWater: true, name: N('Swim Platform', 'Yüzme Platformu'), desc: N('A floating deck with a ladder.', 'Merdivenli yüzen bir platform.'), lv: [{ hap: { r: 2, v: 3 } }] }));
  B('pedalboat', 'decor', WF({ stage: 1, cost: 300, onWater: true, name: N('Swan Pedal Boats', 'Kuğu Pedallı Tekne'), desc: N('Slow loops around the dock.', 'İskele çevresinde yavaş turlar.'), lv: [{ hap: { r: 3, v: 4 } }] }));
  B('fishfarm', 'industry', WF({ stage: 1, cost: 400, onWater: true, noRoad: true, name: N('Fish Farm', 'Balık Çiftliği'), desc: N('Round net pens bobbing on the water.', 'Suda sallanan yuvarlak ağ kafesler.'),
    lv: [{ jobs: 6, inc: 90 }, { jobs: 8, inc: 150, up: 650 }] }));
  B('bungalow', 'homes', WF({ stage: 2, cost: 650, onWater: true, noRoad: true, name: N('Water Bungalow', 'Su Üstü Bungalov'), desc: N('Wake up above the waves. Served by boat.', 'Dalgaların üstünde uyan. Tekneyle ulaşım.'),
    lv: [{ pop: 8, pw: 1, wa: 1, hap: { r: 2, v: 2 } }, { pop: 12, pw: 2, wa: 1, up: 1000, hap: { r: 2, v: 3 } }] }));
  B('floatrest', 'shops', WF({ stage: 2, cost: 1400, onWater: true, noRoad: true, name: N('Floating Restaurant', 'Yüzen Restoran'), desc: N('Dinner with the sea all around.', 'Dört yanı deniz bir akşam yemeği.'),
    lv: [{ jobs: 8, inc: 200, pw: 2, wa: 2, hap: { r: 3, v: 4 } }, { jobs: 10, inc: 320, pw: 3, wa: 2, up: 2000, hap: { r: 3, v: 5 } }] }));
  B('offshore', 'utilities', WF({ stage: 2, cost: 1500, onWater: true, name: N('Offshore Turbine', 'Deniz Rüzgar Türbini'), desc: N('Strong sea winds, clean power.', 'Güçlü deniz rüzgarı, temiz enerji.'),
    lv: [{ pwS: 30, upk: 10 }, { pwS: 45, upk: 12, up: 1800 }] }));
  B('ferry', 'services', WF({ stage: 3, cost: 1200, onWater: true, noRoad: true, svc: 'transit', name: N('Ferry Terminal', 'Vapur İskelesi'), desc: N('Commutes with seagulls.', 'Martılarla işe gidiş.'),
    lv: [{ jobs: 6, upk: 30, pw: 1, hap: { r: 6, v: 5 } }] }));
  B('marina', 'shops', WF({ stage: 3, size: 2, cost: 3800, onWater: true, noRoad: true, name: N('Marina', 'Marina'), desc: N('Yachts, masts and clinking ropes.', 'Yatlar, direkler ve şıngırdayan halatlar.'),
    lv: [{ jobs: 16, inc: 420, pw: 3, wa: 2, hap: { r: 4, v: 4 } }, { jobs: 20, inc: 650, pw: 4, wa: 3, up: 5000, hap: { r: 4, v: 5 } }] }));

  // ROADS
  B('cobble', 'roads', { cost: 18, quick: true, paint: true, road: true, name: N('Cobblestone', 'Arnavut Kaldırımı'), desc: N('A charming old-town street.', 'Eski kasaba havasında bir sokak.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('parking', 'roads', { stage: 1, cost: 30, quick: true, paint: true, road: true, name: N('Parking Lot', 'Otopark'), desc: N('Somewhere to leave the car.', 'Arabayı bırakacak bir yer.'), lv: [{}] });
  B('road', 'roads', { cost: 10, quick: true, paint: true, road: true, name: N('Road', 'Yol'), desc: N('Buildings need a road next to them.', 'Binaların yanında yol olmalı.'), lv: [{}] });
  B('path', 'roads', { cost: 5, quick: true, paint: true, name: N('Footpath', 'Patika'), desc: N('Gravel path for walkers.', 'Yayalar için çakıl yol.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('plaza', 'roads', { stage: 1, cost: 25, quick: true, paint: true, name: N('Plaza', 'Meydan'), desc: N('Stone square for people.', 'İnsanlar için taş meydan.'), lv: [{ hap: { r: 1, v: 1 } }] });
  B('bridge', 'roads', { cost: 60, quick: true, paint: true, road: true, onWater: true, name: N('Bridge', 'Köprü'), desc: N('Carries a road over water.', 'Yolu suyun üstünden geçirir.'), lv: [{}] });

  LH.DEF_LIST = D;
  LH.DEFS = {};
  D.forEach((d) => (LH.DEFS[d.id] = d));
  LH.NEEDS_ROAD = { homes: 1, shops: 1, industry: 1, services: 1 };
  LH.needsRoad = (d) => !!LH.NEEDS_ROAD[d.cat] && !d.noRoad;

  // ---- Missions ---------------------------------------------------------
  // types: count(id,n) cat(cat,n) pop happy(n, minPop) income earned plots upgrades level(id,n) roads nature gold biome(b) power water events
  const M = [];
  function MS(stage, id, req, g, title, reward) { M.push(Object.assign({ stage, req: !!req, title }, g, { of: g.id, id, reward })); }
  // Stage 0 — Hamlet
  // homes first: the story card and the Build hint ask for houses in the first minute, so the goal card does too
  MS(0, 'm0b', 1, { t: 'count', id: 'house', n: 5 }, N('Build your first five houses', 'İlk beş evini inşa et'), { gold: 250 });
  MS(0, 'm0a', 1, { t: 'roads', n: 24 }, N('Grow the road network to 24 tiles', 'Yol ağını 24 kareye çıkar'), { gold: 120 });
  MS(0, 'm0c', 1, { t: 'count', id: 'cafe', n: 1 }, N('Open a café', 'Bir kafe aç'), { gold: 150 });
  MS(0, 'm0d', 0, { t: 'nature', n: 5 }, N('Plant 5 trees or gardens', '5 ağaç veya bahçe dik'), { gold: 100, unlock: 'cherry' });
  MS(0, 'm0e', 0, { t: 'count', id: 'farm', n: 1 }, N('Start a farm', 'Bir çiftlik kur'), { gold: 120 });
  MS(0, 'm0f', 0, { t: 'power', n: 20 }, N('Produce 20 power', '20 enerji üret'), { gold: 150 });
  MS(0, 'm0g', 0, { t: 'upgrades', n: 1 }, N('Upgrade a building', 'Bir binayı geliştir'), { gold: 200 });
  MS(0, 'm0h', 1, { t: 'pop', n: 50 }, N('Reach 50 residents', '50 nüfusa ulaş'), { gold: 300 });
  // Stage 1 — Village
  MS(1, 'm1a', 1, { t: 'pop', n: 100 }, N('Reach a population of 100', '100 nüfusa ulaş'), { gold: 400 });
  MS(1, 'm1b', 1, { t: 'count', id: 'school', n: 1 }, N('Build a school', 'Bir okul yap'), { gold: 400 });
  MS(1, 'm1c', 1, { t: 'countAny', ids: ['park', 'bigpark'], n: 1 }, N('Build a public park', 'Bir park yap'), { gold: 200 });
  MS(1, 'm1d', 1, { t: 'plots', n: 2 }, N('Unlock a new territory', 'Yeni bir arazi aç'), { gold: 300 });
  MS(1, 'm1e', 0, { t: 'count', id: 'grocery', n: 1 }, N('Open a grocery store', 'Bir bakkal aç'), { gold: 250 });
  MS(1, 'm1f', 0, { t: 'countAll', ids: ['police', 'fire'] }, N('Build police & fire stations', 'Karakol ve itfaiye kur'), { gold: 400 });
  MS(1, 'm1g', 0, { t: 'upgrades', n: 5 }, N('Upgrade 5 buildings', '5 binayı geliştir'), { gold: 350 });
  MS(1, 'm1h', 0, { t: 'earned', n: 5000 }, N('Earn 5,000 gold in revenue', '5.000 altın gelir elde et'), { gold: 500 });
  MS(1, 'm1i', 0, { t: 'level', id: 'house', n: 3 }, N('Grow a house to level 3', 'Bir evi 3. seviyeye çıkar'), { gold: 300 });
  MS(1, 'm1j', 0, { t: 'count', id: 'beach', n: 1 }, N('Open a beach', 'Bir plaj aç'), { gold: 250 });
  MS(1, 'm1k', 0, { t: 'count', id: 'bazaar', n: 1 }, N('Set up a bazaar', 'Bir pazar yeri kur'), { gold: 300 });
  // Stage 2 — Town
  MS(2, 'm2a', 1, { t: 'pop', n: 500 }, N('Reach a population of 500', '500 nüfusa ulaş'), { gold: 800 });
  MS(2, 'm2b', 1, { t: 'count', id: 'supermarket', n: 1 }, N('Construct your first supermarket', 'İlk süpermarketini kur'), { gold: 600 });
  MS(2, 'm2c', 1, { t: 'count', id: 'hospital', n: 1 }, N('Build your first hospital', 'İlk hastaneni yap'), { gold: 800 });
  MS(2, 'm2d', 1, { t: 'happy', n: 70, minPop: 200 }, N('Reach 70% happiness', '%70 mutluluğa ulaş'), { gold: 600 });
  MS(2, 'm2e', 0, { t: 'count', id: 'apartment', n: 3 }, N('Build 3 apartment blocks', '3 apartman yap'), { gold: 500 });
  MS(2, 'm2f', 0, { t: 'count', id: 'cityhall', n: 1 }, N('Open a city hall', 'Belediye binası aç'), { gold: 700 });
  MS(2, 'm2g', 0, { t: 'biome', b: 'coast' }, N('Reach the coast', 'Sahile ulaş'), { gold: 800 });
  MS(2, 'm2h', 0, { t: 'income', n: 1000 }, N('Earn 1,000 gold per minute', 'Dakikada 1.000 altın kazan'), { gold: 1000 });
  MS(2, 'm2i', 0, { t: 'count', id: 'bridge', n: 3 }, N('Build 3 bridge tiles', '3 kare köprü yap'), { gold: 400 });
  MS(2, 'm2j', 0, { t: 'plots', n: 4 }, N('Own 4 territories', '4 araziye sahip ol'), { gold: 700 });
  MS(2, 'm2k', 0, { t: 'biome', b: 'ocean' }, N('Claim a patch of open sea', 'Açık denizden bir parça al'), { gold: 600 });
  MS(2, 'm2l', 0, { t: 'count', id: 'fishfarm', n: 2 }, N('Run 2 fish farms', '2 balık çiftliği işlet'), { gold: 500 });
  // Stage 3 — City
  MS(3, 'm3a', 1, { t: 'pop', n: 1000 }, N('Reach a population of 1,000', '1.000 nüfusa ulaş'), { gold: 1500 });
  MS(3, 'm3b', 1, { t: 'happy', n: 80, minPop: 600 }, N('Reach 80% happiness', '%80 mutluluğa ulaş'), { gold: 1500 });
  MS(3, 'm3c', 1, { t: 'plots', n: 6 }, N('Own 6 territories', '6 araziye sahip ol'), { gold: 1200 });
  MS(3, 'm3d', 0, { t: 'count', id: 'office', n: 3 }, N('Build 3 office towers', '3 ofis binası yap'), { gold: 1200 });
  MS(3, 'm3e', 0, { t: 'count', id: 'hotel', n: 1 }, N('Open a hotel', 'Bir otel aç'), { gold: 1000 });
  MS(3, 'm3f', 0, { t: 'count', id: 'mall', n: 1 }, N('Open a shopping center', 'Bir AVM aç'), { gold: 1500 });
  MS(3, 'm3g', 0, { t: 'count', id: 'busstop', n: 4 }, N('Build 4 bus stations', '4 otobüs durağı yap'), { gold: 800 });
  MS(3, 'm3h', 0, { t: 'power', n: 200 }, N('Produce 200 power', '200 enerji üret'), { gold: 1000 });
  MS(3, 'm3i', 0, { t: 'income', n: 3000 }, N('Earn 3,000 gold per minute', 'Dakikada 3.000 altın kazan'), { gold: 2500 });
  MS(3, 'm3j', 0, { t: 'count', id: 'marina', n: 1 }, N('Open a marina', 'Bir marina aç'), { gold: 2000 });
  MS(3, 'm3k', 0, { t: 'count', id: 'museum', n: 1 }, N('Open a museum', 'Bir müze aç'), { gold: 1500 });
  // Stage 4 — Metropolis
  MS(4, 'm4a', 0, { t: 'count', id: 'tower', n: 1 }, N('Construct your first skyscraper', 'İlk gökdelenini yap'), { gold: 3000 });
  MS(4, 'm4b', 0, { t: 'pop', n: 5000 }, N('Reach a population of 5,000', '5.000 nüfusa ulaş'), { gold: 5000 });
  MS(4, 'm4c', 0, { t: 'count', id: 'university', n: 1 }, N('Found a university', 'Bir üniversite kur'), { gold: 4000 });
  MS(4, 'm4d', 0, { t: 'count', id: 'techpark', n: 1 }, N('Open a tech campus', 'Teknoloji kampüsü aç'), { gold: 4000 });
  MS(4, 'm4e', 0, { t: 'count', id: 'ferris', n: 1 }, N('Build a ferris wheel', 'Dönme dolap yap'), { gold: 3000 });
  MS(4, 'm4f', 0, { t: 'biomesAll' }, N('Own land in all 6 biomes', '6 biyomun hepsinde arazi edin'), { gold: 6000 });
  MS(4, 'm4j', 0, { t: 'count', id: 'offshore', n: 3 }, N('Build 3 offshore turbines', '3 deniz rüzgar türbini kur'), { gold: 4000 });
  MS(4, 'm4g', 0, { t: 'plots', n: 12 }, N('Own 12 territories', '12 araziye sahip ol'), { gold: 6000 });
  MS(4, 'm4h', 0, { t: 'income', n: 10000 }, N('Earn 10,000 gold per minute', 'Dakikada 10.000 altın kazan'), { gold: 10000 });
  MS(4, 'm4i', 0, { t: 'pop', n: 10000 }, N('Reach a population of 10,000', '10.000 nüfusa ulaş'), { gold: 15000 });
  LH.MISSIONS = M;

  // ---- Achievements -----------------------------------------------------
  const A = [];
  function AC(id, icon, g, title, reward) { A.push(Object.assign({ icon, title }, g, { of: g.id, id, reward })); }
  [[100, 300], [500, 1000], [1000, 2500], [5000, 8000], [10000, 20000]].forEach(([n, r], i) =>
    AC('pop' + n, 'person', { t: 'pop', n }, N(`Population ${n.toLocaleString('en-US')}`, `${n.toLocaleString('tr-TR')} nüfus`), { gold: r }));
  [[10, 200], [50, 800], [150, 2500], [300, 6000]].forEach(([n, r]) =>
    AC('bld' + n, 'cube', { t: 'buildings', n }, N(`Master builder: ${n} buildings`, `Usta inşaatçı: ${n} bina`), { gold: r }));
  [[25, 300, 'cherry'], [100, 1200], [250, 3000]].forEach(([n, r, u]) =>
    AC('green' + n, 'leaf', { t: 'nature', n }, N(`Green thumb: ${n} plants`, `Yeşil parmak: ${n} bitki`), { gold: r, unlock: u }));
  [[10000, 500], [100000, 3000, 'goldstatue'], [1000000, 15000], [10000000, 50000]].forEach(([n, r, u]) =>
    AC('rich' + n, 'coin', { t: 'earned', n }, N(`Tycoon: earn ${n.toLocaleString('en-US')}`, `Kodaman: ${n.toLocaleString('tr-TR')} kazan`), { gold: r, unlock: u }));
  [[3, 500], [8, 2000], [16, 6000], [30, 15000]].forEach(([n, r]) =>
    AC('land' + n, 'map', { t: 'plots', n }, N(`Explorer: ${n} territories`, `Kâşif: ${n} arazi`), { gold: r }));
  AC('biomes', 'map', { t: 'biomesAll' }, N('World traveller: all biomes', 'Dünya gezgini: tüm biyomlar'), { gold: 5000 });
  [[10, 1500], [30, 5000]].forEach(([n, r]) =>
    AC('sea' + n, 'drop', { t: 'tab', tab: 'water', n }, N(`Seafarer: ${n} waterfront builds`, `Denizci: ${n} kıyı yapısı`), { gold: r }));
  AC('roads100', 'road', { t: 'roads', n: 100 }, N('Road network: 100 tiles', 'Yol ağı: 100 kare'), { gold: 800 });
  AC('bridges5', 'road', { t: 'count', id: 'bridge', n: 5 }, N('Bridge builder', 'Köprü ustası'), { gold: 600 });
  [[10, 600], [50, 3000]].forEach(([n, r]) =>
    AC('upg' + n, 'up', { t: 'upgrades', n }, N(`Renovator: ${n} upgrades`, `Yenilikçi: ${n} geliştirme`), { gold: r }));
  AC('maxhouse', 'up', { t: 'level', id: 'house', n: 4 }, N('Dream home: a level 4 house', 'Hayal evi: 4. seviye ev'), { gold: 1000 });
  AC('happy90', 'smile', { t: 'happy', n: 90, minPop: 200 }, N('Utopia: 90% happiness', 'Ütopya: %90 mutluluk'), { gold: 3000 });
  [[3, 300], [10, 1500], [30, 5000]].forEach(([n, r]) =>
    AC('days' + n, 'moon', { t: 'days', n }, N(`${n} days of history`, `${n} günlük tarih`), { gold: r }));
  [[5, 500], [20, 2500]].forEach(([n, r]) =>
    AC('events' + n, 'star', { t: 'events', n }, N(`Eventful: ${n} city events`, `Hareketli: ${n} şehir olayı`), { gold: r }));
  AC('power500', 'bolt', { t: 'power', n: 500 }, N('Power grid: 500 supply', 'Enerji ağı: 500 arz'), { gold: 4000 });
  AC('towers5', 'cube', { t: 'count', id: 'tower', n: 5 }, N('Skyline: 5 skyscrapers', 'Silüet: 5 gökdelen'), { gold: 8000 });
  AC('metro', 'star', { t: 'stage', n: 4 }, N('Become a Metropolis', 'Metropol ol'), { gold: 10000 });
  LH.ACHIEVEMENTS = A;

  // ---- Events -------------------------------------------------------------
  LH.EVENTS = [
    { id: 'tourist', dur: 180, minPop: 30, fx: { shop: 1.3 }, title: N('Tourist season', 'Turizm sezonu'), text: N('Visitors flood in. Shops earn +30%.', 'Ziyaretçiler akın ediyor. Dükkanlar +%30.') },
    { id: 'festival', dur: 150, minPop: 40, fx: { happy: 10 }, title: N('City festival', 'Şehir festivali'), text: N('Music in the streets! +10 happiness.', 'Sokaklarda müzik! +10 mutluluk.') },
    { id: 'outage', dur: 60, minPop: 40, fx: { power: 0.6 }, fix: 300, title: N('Power outage', 'Elektrik kesintisi'), text: N('A storm hit the lines. Power −40%.', 'Fırtına hatları vurdu. Enerji −%40.') },
    { id: 'rain', dur: 120, minPop: 20, fx: { happy: -4, rain: 1 }, fix: 200, title: N('Heavy rain', 'Şiddetli yağmur'), text: N('Flooded streets. −4 happiness.', 'Su basan sokaklar. −4 mutluluk.') },
    { id: 'boom', dur: 180, minPop: 120, fx: { all: 1.25 }, title: N('Economic boom', 'Ekonomik patlama'), text: N('Business is booming. All income +25%.', 'İşler patlamada. Tüm gelir +%25.') },
    { id: 'company', dur: 0, minPop: 150, choice: { gold: 1500, fx: { happy: -6 }, dur: 240 }, title: N('A company knocks', 'Bir şirket kapıda'), text: N('A firm offers 1,500 gold to open a plant. Residents may grumble.', 'Bir firma tesis için 1.500 altın teklif ediyor. Halk söylenebilir.') },
    { id: 'babyboom', dur: 180, minPop: 60, fx: { growth: 2 }, title: N('Population boom', 'Nüfus patlaması'), text: N('Newcomers arrive. Homes fill twice as fast.', 'Yeni gelenler var. Evler iki kat hızlı doluyor.') },
    { id: 'grant', dur: 0, minPop: 80, gift: 600, title: N('State grant', 'Devlet hibesi'), text: N('The region sends 600 gold for your progress.', 'Bölge, gelişimin için 600 altın gönderdi.') },
  ];
})();
