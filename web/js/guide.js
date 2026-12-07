/* Little Horizon — How to Play. Loaded after places.js, before main.js.
 * A sheet with chapters that explain the game. Lists that change as the game grows (stages, chains, sets,
 * land types, scenarios, policies) are built from the game's own data, so the guide stays true. */
(function () {
  const LH = window.LH;
  const UI = LH.ui;
  const N = (en, tr) => ({ en, tr });
  const t = (k, v) => LH.t(k, v), L = (o) => LH.L(o), fmt = (n) => LH.fmt(n);
  const { ic, sfx } = UI.kit;
  const esc = UI.esc || ((s) => String(s));

  const p = (o) => `<p class="gd-p">${L(o)}</p>`;
  const h = (o) => `<h3>${L(o)}</h3>`;
  const ul = (items) => `<ul class="gd-ul">${items.map((o) => `<li>${typeof o === 'string' ? o : L(o)}</li>`).join('')}</ul>`;
  const box = (inner) => `<div class="group gd-box">${inner}</div>`;
  const tip = (o) => `<div class="gd-tip">💡 ${L(o)}</div>`;
  const name = (id) => (LH.DEFS[id] ? L(LH.DEFS[id].name) : id);
  const good = (k) => (LH.GOODS && LH.GOODS[k] ? `<span class="gd-good"><i style="background:${LH.GOODS[k].c}"></i>${L(LH.GOODS[k].name)}</span>` : k);

  const CH = [
    {
      id: 'start', e: '🚀', title: N('First steps', 'İlk adımlar'), sub: N('Moving around, building, roads, power and water', 'Gezinmek, inşa etmek, yollar, enerji ve su'),
      body: () => box(h(N('Moving around', 'Haritada gezinmek')) + ul([
        N('Drag with one finger to move the map, pinch with two to zoom.', 'Haritayı tek parmakla sürükleyerek kaydır, iki parmakla yakınlaştır.'),
        N('Tap a building to open its panel: upgrade, move, demolish or paint it there.', 'Bir binaya dokununca paneli açılır: yükseltme, taşıma, yıkma ve boyama oradan yapılır.'),
        N('The clock at the bottom right sets the speed: tap for 1×, 2×, 3× and pause.', 'Sağ alttaki saat oyunun hızıdır: dokundukça 1×, 2×, 3× ve duraklat arasında geçer.'),
      ])) + box(h(N('Building', 'İnşa etmek')) + ul([
        N('Tap the big cube button at the bottom, pick a tab and a building, then tap the map where it should go and confirm.', 'Alttaki büyük küp düğmesine dokun, bir sekme ve yapı seç, haritada yerine dokunup onayla.'),
        N('Roads, paths, rails, bridges, terraform tools and the bulldozer work by dragging your finger. The ✋ button lets you move the map in between.', 'Yol, patika, ray, köprü, arazi araçları ve yıkım aracı parmağını sürükleyerek çizilir. Arada haritayı kaydırmak için ✋ düğmesine bas.'),
        N('Benches, street lamps and flagpoles stand on the kerb when you put them next to a road.', 'Bank, sokak lambası ve bayrak direği bir yolun yanına konunca kaldırıma yerleşir.'),
        N('A bench or a street lamp can also go right on a street: it stands on the pavement on the side you tap, and the tile beside the road stays free. A lamp and a bench can stand there side by side.', 'Bank ya da sokak lambasını doğrudan yolun üstüne de koyabilirsin: dokunduğun taraftaki kaldırıma yerleşir, yolun yanındaki kare boş kalır. Lamba ile bank orada yan yana da durabilir.'),
        N('Bigger buildings take a while to build. You can speed one up with gold from its panel.', 'Büyük yapılar bir süre inşa edilir. Panelinden altınla hızlandırabilirsin.'),
        N('To rearrange the town, open Build and tap Edit. Tap or drag over buildings and roads to put them in the inventory (with Area, draw a box and everything in it goes), then tap a piece in the strip to put it down again. It costs nothing and they keep their level.', 'Şehri yeniden düzenlemek için İnşa\'yı açıp Düzenle\'ye dokun. Yapılara ve yollara dokunarak ya da üstlerinden sürükleyerek envantere al (Alan seçiliyken bir kutu çiz, içindeki her şey gelir), sonra alttaki şeritten bir parçaya dokunup yeniden yerleştir. Ücretsizdir, yapılar seviyelerini korur.'),
        N('<b>Plan:</b> in Build, turn on Plan and pick a building: it goes down free as a blue see-through draft with a number. When the gold is there the next draft is built by itself. Tap a draft or the List button to reorder, remove or build them now.', '<b>Plan:</b> İnşa\'da Plan\'ı aç ve bir yapı seç: ücretsiz, mavi ve yarı saydam bir taslak olarak numarasıyla konur. Altın yetince sıradaki taslak kendiliğinden kurulur. Sırayı değiştirmek, kaldırmak ya da hemen kurmak için bir taslağa ya da Liste düğmesine dokun.'),
        N('<b>Road grid:</b> the first card in Roads. Drag over empty land to draw an area; roads go round it and through it every 2, 3 or 4 tiles, with the price on the bar.', '<b>Izgara:</b> Yollar sekmesindeki ilk kart. Boş arazide sürükleyerek bir alan çiz; etrafına ve içine 2, 3 ya da 4 karede bir yol döşenir, fiyatı alttaki çubukta yazar.'),
        N('<b>Find on the map:</b> a build card shows how many you own (“On the map 10”). Tap it to fly to them one by one; those with a problem come first.', '<b>Haritada bul:</b> İnşa kartlarında kaç tane yaptığın yazar (“Haritada 10”). Dokununca kamera onları tek tek gezer; sorunu olanlar önce gelir.'),
        N('<b>Swap and lock:</b> in a building’s info, Swap puts another of the same size on the same tiles (you pay the difference), and Lock keeps it from being bulldozed or put away.', '<b>Değiştir ve kilit:</b> Bir yapının bilgi sayfasında Değiştir, aynı kareye aynı boyda başka bir yapı koyar (yalnızca farkı ödersin); Kilitle ise yanlışlıkla yıkılmasını ve envantere alınmasını önler.'),
        N('<b>While placing:</b> the chips above the bar turn on Symmetry (vertical, horizontal or four ways) or Fill a street: drag along a road and both sides get the building.', '<b>Yerleştirirken:</b> Çubuğun üstündeki düğmeler Simetri’yi (dikey, yatay ya da 4 yön) ya da Sokak doldur’u açar: yolun üstünde sürükle, iki yanı o yapıyla dolsun.'),
        N('<b>Nature brush:</b> the first card in Nature. Drag to plant trees, flowers and hedges in a small, middle or big circle.', '<b>Doğa fırçası:</b> Doğa sekmesindeki ilk kart. Sürükleyince küçük, orta ya da büyük bir alana ağaç, çiçek ve çalı dikilir.'),
        N('<b>Quick ring:</b> press and hold the map: upgrade, paint, move, lock or bulldoze a building, or build on empty land. Settings can turn it off.', '<b>Hızlı çember:</b> Haritada basılı tut: yapıyı geliştir, boya, taşı, kilitle ya da yık; boş arazide hızlıca inşa et. Ayarlar’dan kapatılabilir.'),
        N('<b>Colours:</b> “Paint an area” in a paint panel colours every building in a rectangle; a neighbourhood can have its own colours that new buildings there get by themselves.', '<b>Renkler:</b> Boya panelindeki “Alanı boya” bir dikdörtgendeki tüm yapıları boyar; mahallelere de renk verebilirsin, oraya kurulan yeni yapılar o renkle gelir.'),
        N('<b>Compare:</b> the button beside Plan in Build: tap two cards and see them side by side.', '<b>Karşılaştır:</b> İnşa’da Plan’ın yanındaki düğme: iki karta dokun, yan yana gör.'),
        N('<b>Shortcuts:</b> the small star at the bottom left opens your favourites and last builds. Tap one to place it, or drag it onto the map and let go. The star on a build card adds it.', '<b>Kısayollar:</b> Sol alttaki küçük yıldız favorilerini ve son kurduklarını açar. Birine dokunup yerleştir ya da haritaya sürükleyip bırak. İnşa kartındaki yıldız bir yapıyı buraya ekler.'),
      ])) + box(h(N('The three basics', 'Üç temel ihtiyaç')) + ul([
        N('<b>Road:</b> homes, shops, industry and services must touch a road, or they do not work.', '<b>Yol:</b> ev, dükkân, sanayi ve hizmet binaları bir yola değmeli, yoksa çalışmaz.'),
        N('<b>Power:</b> wind turbines, solar panels and power plants. The yellow bar at the top shows use against supply.', '<b>Enerji:</b> rüzgar türbini, güneş paneli ve santraller. Üstteki sarı çubuk tüketimi ve üretimi gösterir.'),
        N('<b>Water:</b> wells, pumps and water towers. The blue bar at the top.', '<b>Su:</b> kuyu, pompa ve su kulesi. Üstteki mavi çubuk.'),
      ]) + tip(N('A red icon over a building tells you what it is missing: a road, power or water.', 'Binanın üstündeki kırmızı simge neyin eksik olduğunu söyler: yol, enerji ya da su.'))) +
        box(p(N('The game saves on its own. You can keep three free-play cities, plus one for each scenario.', 'Oyun kendiliğinden kaydeder. Üç serbest şehir ve her senaryo için ayrıca bir şehir tutabilirsin.'))),
    },
    {
      id: 'people', e: '👥', title: N('People and happiness', 'Nüfus ve mutluluk'), sub: N('What makes your residents happy', 'Sakinleri ne mutlu eder'),
      body: () => box(p(N('Homes bring residents. How fast they move in depends on happiness: a happy town grows fast, an unhappy one slowly. About half of the residents work, so the town also needs jobs.', 'Evler sakin getirir. Ne kadar hızlı taşındıkları mutluluğa bağlıdır: mutlu şehir hızlı, mutsuz şehir yavaş büyür. Sakinlerin yaklaşık yarısı çalışır, bu yüzden iş yeri de gerekir.'))) +
        box(h(N('Raises happiness', 'Mutluluğu artıranlar')) + ul([
          N('Parks, trees, gardens and decorations near homes', 'Evlerin yakınındaki park, ağaç, bahçe ve süsler'),
          N('Services in reach: school, health centre, police, fire station and more', 'Yakında hizmet: okul, sağlık ocağı, karakol, itfaiye ve diğerleri'),
          N('Shops close by, the land type, neighbourhood sets, landmarks and the season', 'Yakındaki dükkânlar, arazi türü, mahalle setleri, simge yapılar ve mevsim'),
        ]) + h(N('Lowers happiness', 'Mutluluğu düşürenler')) + ul([
          N('Pollution from industry, missing services and high taxes', 'Sanayi kirliliği, eksik hizmetler ve yüksek vergi'),
          N('Power or water shortage, unemployment and traffic jams', 'Enerji ya da su eksiği, işsizlik ve trafik sıkışıklığı'),
        ]) + tip(N('Economy → "What affects happiness" lists every plus and minus. The Views button colours the map by happiness, pollution, services and traffic.', 'Ekonomi → "Mutluluğu etkileyenler" bütün artı ve eksileri sıralar. Görünüm düğmesi haritayı mutluluk, kirlilik, hizmet ve trafiğe göre boyar.'))),
    },
    {
      id: 'money', e: '💰', title: N('Money', 'Para'), sub: N('Income, upkeep, taxes and prices', 'Gelir, bakım, vergi ve fiyatlar'),
      body: () => box(h(N('Income', 'Gelir')) + ul([
        N('Taxes from residents. Set the rate in Economy (6–14%): higher taxes, less happiness.', 'Sakinlerden vergi. Oranı Ekonomi\'den ayarla (%6–14): vergi arttıkça mutluluk düşer.'),
        N('Shops, industry and production chains, tourists', 'Dükkânlar, sanayi ve üretim zincirleri, turistler'),
        N(`${name('bank')} interest and the ${name('stockex')}, whose income changes every day`, `${name('bank')} faizi ve geliri her gün değişen ${name('stockex')}`),
      ]) + h(N('Costs', 'Giderler')) + ul([
        N('Upkeep of services and decorations, and the cost of municipal policies', 'Hizmet ve süslerin bakımı, belediye kararlarının maliyeti'),
        N('After the third copy, every new copy of a building costs 6% more (decor and nature 2.5%).', 'Bir yapının üçüncü kopyasından sonra her yenisi %6 daha pahalıdır (süs ve doğa %2,5).'),
        N('Demolishing gives back half of what you spent, or 90% while it is still being built.', 'Yıkınca harcadığının yarısı, inşaat sürerken yıkarsan %90\'ı geri gelir.'),
      ]) + h(N('Extra gold', 'Ek altın')) + ul([
        N('Rewards for missions, daily and weekly tasks and the daily login', 'Görev, günlük ve haftalık görev ödülleri ile günlük giriş ödülü'),
        N('Surprises on the map: shells, bottle letters, lost kittens and chests. Tap them.', 'Haritadaki sürprizler: deniz kabuğu, şişedeki mektup, kayıp kedi ve sandık. Üstlerine dokun.'),
        N('While the game is closed the town keeps earning part of its income for up to 3 hours.', 'Oyun kapalıyken şehir 3 saate kadar gelirinin bir kısmını kazanmaya devam eder.'),
      ])),
    },
    {
      id: 'grow', e: '🏙️', title: N('Stages, missions and research', 'Aşamalar, görevler ve araştırma'), sub: N('From hamlet to Horizon City', 'Mezradan Ufuk Şehri\'ne'),
      body: () => box(h(N('Stages', 'Aşamalar')) + `<div class="gd-stages">${LH.STAGES.map((s, i) => `<div><b>${i + 1}. ${L(s.name)}</b><small>${s.pop ? fmt(s.pop) + ' ' + t('residents') : L(N('start', 'başlangıç'))}</small></div>`).join('')}</div>` +
        p(N('To move up, reach the population and finish the required missions of your stage. The goal card at the top turns green: tap it. Each stage unlocks new buildings.', 'Bir üst aşamaya geçmek için nüfusa ulaş ve aşamanın zorunlu görevlerini bitir. Üstteki hedef kartı yeşile döner: ona dokun. Her aşama yeni yapıların kilidini açar.'))) +
        box(h(N('Missions and rewards', 'Görevler ve ödüller')) + ul([
          N('<b>Goals in one place:</b> the card at the top shows your city level, your stage and the current mission. Tap it for missions, daily tasks and achievements. Each gives gold.', '<b>Hedefler tek yerde:</b> üstteki kart şehir seviyeni, aşamanı ve sıradaki görevi gösterir. Dokununca görevler, günlük görevler ve başarımlar açılır. Her biri altın kazandırır.'),
          N('The <b>Guide</b> button at the bottom holds the album of every building you have built, neighbourhood sets, badges and memories.', 'Alttaki <b>Rehber</b> düğmesinde yaptığın her yapının albümü, komşuluk setleri, rozetler ve anılar durur.'),
          N('Your town also earns experience and climbs city levels, each with a small lasting bonus.', 'Şehrin deneyim de kazanır ve şehir seviyesi atlar; her seviye küçük ve kalıcı bir bonus verir.'),
        ])) + box(h(N('Research', 'Araştırma')) + p(N(`${name('school')}, ${name('library')}, ${name('university')}, ${name('museum')} and ${name('observatory')} make research points. In Economy → Research pick a project: cheaper upkeep, more power, better exports and much more.`, `${name('school')}, ${name('library')}, ${name('university')}, ${name('museum')} ve ${name('observatory')} araştırma puanı üretir. Ekonomi → Araştırma'dan bir proje seç: daha ucuz bakım, daha çok enerji, daha iyi ihracat ve çok daha fazlası.`))),
    },
    {
      id: 'chains', e: '🏭', title: N('Production chains', 'Üretim zincirleri'), sub: N('Raw goods, processing and export', 'Ham madde, işleme ve ihracat'),
      body: () => {
        const raw = LH.DEF_LIST.filter((d) => d.goods), proc = LH.DEF_LIST.filter((d) => d.proc);
        const rows = Object.keys(LH.GOODS).filter((k) => raw.some((d) => d.goods.k === k)).map((k) => {
          const from = raw.filter((d) => d.goods.k === k).map((d) => `<b>${L(d.name)}</b>`).join(', ');
          const to = proc.filter((d) => d.proc.in === k);
          const sell = LH.GOODS[k].sell;
          return `<div class="gd-chain"><span>${from}</span><i>→</i>${good(k)}${to.length ? `<i>→</i><span><b>${to.map((d) => L(d.name)).join(', ')}</b></span><i>→</i>${good(to[0].proc.out)}` : sell ? `<i>→</i><span>${L(N('sold as it is', 'doğrudan satılır'))}</span>` : ''}</div>`;
        }).join('');
        return box(p(N('Farms and workshops make raw goods. A processing building turns them into goods worth much more. Both need a road and workers.', 'Çiftlik ve atölyeler ham madde üretir. İşleme tesisi onları çok daha değerli mallara çevirir. İkisinin de yola ve çalışana ihtiyacı vardır.')) + rows) +
          box(ul([
            N(`Without a ${name('tradeport')} goods sell at half price. Build one next to water.`, `${name('tradeport')} olmadan mallar yarı fiyata satılır. Suyun yanına bir tane kur.`),
            N('Every day one good is in demand at the market and sells for more. Look at the market card in Economy.', 'Her gün pazarda bir mal aranır ve daha pahalı satılır. Ekonomi\'deki pazar kartına bak.'),
            N(`The ${name('quarry')} goes only on rocky ground. The ${name('apiary')} makes more honey with flowers and fields nearby.`, `${name('quarry')} sadece kayalık zemine kurulur. ${name('apiary')} yakınında çiçek ve tarla oldukça daha çok bal yapar.`),
          ]));
      },
    },
    {
      id: 'transport', e: '🚌', title: N('Transport and traffic', 'Ulaşım ve trafik'), sub: N('Roads, buses, trains and jams', 'Yollar, otobüs, tren ve sıkışıklık'),
      body: () => box(h(N('Road types', 'Yol çeşitleri')) + ul([
        N(`<b>${name('avenue')}</b> carries more traffic. <b>${name('roundabout')}</b> and <b>${name('signal')}</b> keep busy junctions flowing.`, `<b>${name('avenue')}</b> daha çok trafik taşır. <b>${name('roundabout')}</b> ve <b>${name('signal')}</b> yoğun kavşakları akıcı tutar.`),
        N(`<b>${name('highway')}</b> has four lanes and a barrier: cars go faster on it. It has no pavement, and homes right beside it find it a little noisy.`, `<b>${name('highway')}</b> dört şeritli ve ortası bariyerlidir; arabalar üstünde daha hızlı gider. Kaldırımı yoktur, hemen yanındaki evler gürültüden biraz rahatsız olur.`),
        N(`<b>${name('tunnel')}</b> takes a road through hills and rock, <b>${name('bridge')}</b> over water.`, `<b>${name('tunnel')}</b> yolu tepe ve kayalığın içinden, <b>${name('bridge')}</b> suyun üstünden geçirir.`),
      ])) + box(h(N('Public transport', 'Toplu taşıma')) + ul([
        N(`<b>Buses:</b> build a few ${name('busstop')}s (beside a road, or right on it for a kerbside stop), open one and tap "New line", then tap the stops in order. City buses also stop at every stop they pass.`, `<b>Otobüs:</b> birkaç ${name('busstop')} kur (yolun yanına ya da doğrudan yolun üstüne: kenarda durak olur), birine dokunup "Yeni hat"a bas, sonra durakları sırayla seç. Şehir otobüsleri geçtikleri her durakta durur.`),
        N(`<b>Trains:</b> lay ${name('rail')} from one ${name('trainstation')} to another. Where track meets a road, use a ${name('railcross')}.`, `<b>Tren:</b> bir ${name('trainstation')}ndan ötekine ${name('rail')} döşe. Rayın yolu kestiği yere ${name('railcross')} koy.`),
        N(`<b>${name('metro')}:</b> every station takes cars off the roads.`, `<b>${name('metro')}:</b> her istasyon yollardan araba eksiltir.`),
      ])) + box(h(N('Traffic', 'Trafik')) + p(N('In a big town with too few roads, cars queue and residents get unhappy. Buses, trains, the metro, roundabouts, traffic lights and avenues ease it. Views → Traffic colours every road from green to red.', 'Büyük ama az yollu bir şehirde arabalar kuyruk olur, sakinler mutsuzlaşır. Otobüs, tren, metro, göbekli ve ışıklı kavşaklar ile bulvarlar bunu çözer. Görünüm → Trafik her yolu yeşilden kırmızıya boyar.'))),
    },
    {
      id: 'tourism', e: '🧳', title: N('Tourism', 'Turizm'), sub: N('Attractions, beds and voyages', 'Cazibe, yatak ve seferler'),
      body: () => box(ul([
        N('Landmarks, parks, the zoo, the amusement park and many others draw tourists. The info panel shows how much each attracts.', 'Simge yapılar, parklar, hayvanat bahçesi, lunapark ve daha birçoğu turist çeker. Bilgi panelinde her birinin ne kadar çektiği yazar.'),
        N('Tourists who find a bed (hotel, guest house, campsite…) spend much more than day visitors.', 'Yatak bulan turistler (otel, pansiyon, kamp alanı…) günübirlikçilerden çok daha fazla harcar.'),
        N('Summer brings the most tourists, winter the fewest, except at winter attractions.', 'En çok turist yazın, en az kışın gelir; kış eğlenceleri hariç.'),
        N(`From a ${name('pier')} you can send boats on voyages to faraway islands. They come back later with gold and sometimes a souvenir.`, `Bir ${name('pier')}den uzak adalara sefer gönderebilirsin. Tekneler bir süre sonra altın ve bazen bir hatıra ile döner.`),
      ])),
    },
    {
      id: 'life', e: '🌦️', title: N('A living town', 'Yaşayan şehir'), sub: N('Seasons, weather, events and stories', 'Mevsimler, hava, olaylar ve hikâyeler'),
      body: () => box(ul([
        N('<b>Seasons</b> change every few days: snow in winter, blossom in spring, harvest in autumn. Fields and trees follow them.', '<b>Mevsimler</b> birkaç günde bir değişir: kışın kar, baharda çiçek, sonbaharda hasat. Tarlalar ve ağaçlar da onlara uyar.'),
        N('<b>Weather:</b> sun, clouds, fog, snow and snowstorms come and go and change the mood and some incomes.', '<b>Hava:</b> güneş, bulut, sis, kar ve tipi gelip gider; havayı ve bazı gelirleri değiştirir.'),
        N('<b>Events</b> sometimes ask you to choose. Every choice has a price or a gamble.', '<b>Olaylar</b> bazen bir seçim ister. Her seçeneğin bir bedeli ya da riski vardır.'),
        N('<b>Citizen requests</b>, <b>story chapters</b> with the town\'s characters, <b>festivals</b> and a short story for every building', '<b>Vatandaş istekleri</b>, kasabanın karakterleriyle <b>hikâye bölümleri</b>, <b>festivaller</b> ve her binanın kısa hikâyesi'),
        N('<b>City badges</b> fly as flags over the city hall. <b>Memories</b> keeps a diary of your town.', '<b>Şehir nişanları</b> belediyenin üstünde bayrak olarak dalgalanır. <b>Anılar</b> şehrinin günlüğünü tutar.'),
      ])),
    },
    {
      id: 'daily', e: '📰', title: N('News, streets and trade', 'Gazete, sokaklar ve ticaret'), sub: N('Forecast, newspaper, citizens, orders, beautiful streets, a new continent', 'Hava tahmini, gazete, vatandaşlar, siparişler, güzel sokaklar, yeni kıta'),
      body: () => box(h(N('Every day', 'Her gün')) + ul([
        N('<b>Forecast:</b> tap the weather icon next to the clock to see today, tomorrow and the day after. Plan around fog and snowstorms.', '<b>Hava tahmini:</b> saatin yanındaki hava simgesine dokun; bugün, yarın ve öbür günü gör. Sise ve tipiye göre plan yap.'),
        N('<b>Ufuk Gazette:</b> every morning a newspaper about yesterday comes out. A 📰 button appears when a new issue is waiting; older issues are in Guide → Gazette.', '<b>Ufuk Gazetesi:</b> her sabah dünü anlatan bir gazete çıkar. Yeni sayı gelince 📰 düğmesi belirir; eski sayılar Rehber → Gazete\'de durur.'),
        N('<b>Follow a citizen:</b> zoom in and tap someone walking. A card shows their name, job and what they are doing. Drag the map or tap Let go to stop.', '<b>Vatandaş takibi:</b> yakınlaş ve yürüyen birine dokun. Kartta adı, mesleği ve ne yaptığı görünür. Bırakmak için haritayı kaydır ya da Bırak\'a dokun.'),
      ])) + box(h(N('Beautiful streets', 'Güzel sokaklar')) + p(N('A straight road of 5 tiles or more becomes a named street when its sides have:', 'En az 5 karelik düz bir yol, kenarlarında şunlar olunca adı olan bir sokağa dönüşür:')) + ul([
        N('a street lamp for every 5 tiles and at least one bench,', 'her 5 kareye bir sokak lambası ve en az bir bank,'),
        N('greenery along it (trees, flowers, parks or an avenue),', 'boyunca yeşillik (ağaç, çiçek, park ya da ağaçlı bulvar),'),
        N('and no polluting industry next to it.', 've yanında kirleten sanayi olmaması.'),
      ]) + p(N('Each street adds happiness and tourists. Tap a road to see what it is missing.', 'Her sokak mutluluk ve turist getirir. Neyin eksik olduğunu görmek için yola dokun.'))) +
        box(h(N('Orders from neighbours', 'Komşu siparişleri')) + p(N('Once your chains make goods, neighbour cities send orders in the morning (Economy → Production). Accept up to two at a time; your production fills them on its own. Every order delivered pays a bonus, and the third one brings the Friendship Gate.', 'Zincirlerin mal üretince komşu şehirler sabahları sipariş gönderir (Ekonomi → Üretim). Aynı anda en fazla iki sipariş kabul edebilirsin; üretimin onları kendiliğinden doldurur. Her teslim bonus kazandırır, üçüncüsü Dostluk Kapısı\'nı getirir.'))) +
        box(h(N('A new continent', 'Yeni kıta')) + p(N('At the last stage the Goals card offers a voyage. Your city stays in your saves and you start a new one on a fresh map. Each voyage adds +5% income in every city and +1,000 starting gold (up to 5 voyages), and unlocks the Founder\'s Monument.', 'Son aşamada Görevler kartı bir sefer önerir. Şehrin kayıtlarda kalır, yeni bir haritada yeni bir şehir kurarsın. Her sefer bütün şehirlerde +%5 gelir ve +1.000 başlangıç altını ekler (en fazla 5 sefer) ve Kurucu Anıtı\'nı açar.'))) +
        box(h(N('Guide extras', 'Rehber ekleri')) + ul([
          N('Discovery rewards: gold at 10, 25, 50, 100 and 150 buildings discovered.', 'Keşif ödülleri: 10, 25, 50, 100 ve 150 yapı keşfedince altın.'),
          N('Tap a discovered building for its card, levels and a Show on map button.', 'Keşfettiğin bir yapıya dokun; kartını, seviyelerini ve Haritada göster düğmesini gör.'),
          N('Records keeps your best population, gold, income and happiness, and the day you reached them.', 'Rekorlar en yüksek nüfusu, altını, geliri ve mutluluğu, ulaştığın günle birlikte tutar.'),
        ])) +
        box(h(N('Faster building', 'Daha hızlı inşa')) + ul([
          N('<b>Go buttons:</b> tap Go next to a mission and the Build menu opens on the right building (a farm, a road, a windmill…).', '<b>Git düğmeleri:</b> bir görevin yanındaki Git\'e dokun; İnşa menüsü doğru yapıda açılır (çiftlik, yol, rüzgâr gülü…).'),
          N('<b>Search:</b> type a name at the top of the Build menu, in Turkish or English.', '<b>Arama:</b> İnşa menüsünün üstüne bir ad yaz, Türkçe ya da İngilizce.'),
          N('<b>Favourites:</b> tap the star on a card. The ★ tab keeps your favourites and the last 8 buildings you placed.', '<b>Favoriler:</b> bir karttaki yıldıza dokun. ★ sekmesi favorilerini ve son yerleştirdiğin 8 yapıyı tutar.'),
        ])) +
        box(h(N('A living street', 'Yaşayan sokak')) + ul([
          N('Doors and shop windows turn to face the nearest road.', 'Kapılar ve vitrinler en yakın yola döner.'),
          N('Townhouses and apartments side by side along a street join into one row; on a corner the ground floor becomes a corner shop.', 'Bir sokak boyunca yan yana sıra evler ve apartmanlar tek bir sıra olur; köşede zemin kat köşe dükkânına dönüşür.'),
          N('Every shop has its own awning colour; cinemas, restaurants and hotels light a neon strip at night. Café tables fill with people on fine days.', 'Her dükkânın kendi tente rengi var; sinema, restoran ve oteller gece neon ışık yakar. Güzel havada kafe masaları dolar.'),
          N('When a cloudy spell clears up a rainbow may show; in autumn leaves gather at the kerbs.', 'Bulutlu hava açılınca bazen gökkuşağı çıkar; sonbaharda yapraklar kaldırım kenarına toplanır.'),
          N('A bench and a street lamp can share one tile: place one on top of the other and they stand side by side.', 'Bir bank ve bir sokak lambası aynı kareyi paylaşabilir: birini ötekinin üstüne koy, yan yana dururlar.'),
          N('Tap a wildfire to put it out with volunteers for a little gold. A fire station nearby does it for free.', 'Orman yangınına dokun; biraz altınla gönüllüler söndürsün. Yakındaki bir itfaiye bunu bedavaya yapar.'),
          N('In Economy, tap the (!) next to Missing services to see which ones are missing and build them with Go.', 'Ekonomi\'de Eksik hizmetler\'in yanındaki (!) işaretine dokun; hangilerinin eksik olduğunu gör ve Git ile kur.'),
        ])) +
        box(h(N('Waterfront', 'Kıyı yapıları')) + p(N('In the Waterfront tab, built on land that touches water: the Yalı (homes), the Fisher\'s Hut (fish for the chains), the Seaside Café and the Small Shipyard (one more ship for voyages).', 'Kıyı & Deniz sekmesinde, suya bitişik karada kurulur: Yalı (konut), Balıkçı Barınağı (zincirler için balık), Sahil Kahvesi ve Küçük Tersane (seferlere bir gemi daha).'))),
    },
    {
      id: 'manage', e: '🏛️', title: N('Running the town', 'Şehri yönetmek'), sub: N('Land, sets, policies, neighbourhoods, paint', 'Arazi, setler, kararlar, mahalleler, boya'),
      body: () => {
        const sets = (LH.SETS || []).map((s) => `<li>${s.e} <b>${L(s.name)}</b>: ${s.g.map((g) => g.map(name).join(' / ')).join(' + ')} · <small>${L(s.desc)}</small></li>`).join('');
        const bio = Object.values(LH.BIOMES || {}).filter((b) => b.perk).map((b) => `<li><b>${L(b.name)}</b>: ${L(b.perk)}</li>`).join('');
        return box(h(N('Land', 'Arazi')) + p(N('Tap Land, then a highlighted plot next to yours to buy it. Every plot type has a perk:', 'Arazi\'ye dokun, sonra seninkinin yanındaki vurgulu bir parçayı satın al. Her arazi türünün bir avantajı var:')) + `<ul class="gd-ul">${bio}</ul>` +
          p(N('Terraform tools in the Build menu turn water into land, sand into meadow or dig ponds.', 'İnşa menüsündeki arazi araçları suyu karaya, kumu çayıra çevirir ya da gölet kazar.'))) +
          box(h(N('Neighbourhood sets', 'Mahalle setleri')) + p(N('Put the right buildings close together for a bonus:', 'Doğru yapıları birbirine yakın koyarsan bonus kazanırsın:')) + `<ul class="gd-ul">${sets}</ul>`) +
          box(h(N('Policies and neighbourhoods', 'Belediye kararları ve mahalleler')) + ul([
            N('Open the city hall or Economy → Policies to switch decisions on and off. Each has a cost per minute.', 'Belediye binasına dokun ya da Ekonomi → Belediye kararları\'nı aç ve kararları açıp kapat. Her birinin dakika başı maliyeti vardır.'),
            N('In Land mode, tap one of your own plots to give it a name. Plots with the same name form one neighbourhood with its own residents and happiness.', 'Arazi modunda kendi arazine dokunup ona ad ver. Aynı adı taşıyan araziler kendi nüfusu ve mutluluğu olan tek bir mahalle olur.'),
            N('Open a home, shop or workplace and use Paint to choose its wall and roof colours.', 'Bir ev, dükkân ya da iş yerine dokun, Boya ile duvar ve çatı rengini seç.'),
          ]));
      },
    },
    {
      id: 'modes', e: '🗺️', title: N('Scenarios and challenges', 'Senaryolar ve meydan okumalar'), sub: N('Other ways to play', 'Başka oyun biçimleri'),
      body: () => box(`<ul class="gd-ul">${(LH.SCENARIOS || []).map((s) => `<li><b>${L(s.name)}</b>: ${L(s.desc)}</li>`).join('')}</ul>`) +
        box(p(N('Scenarios have their own save and a goal. The weekly challenge uses the same map for everyone and has a day limit; win it for a cup that stands in all your cities.', 'Senaryoların kendi kaydı ve hedefi vardır. Haftalık meydan okumada herkes aynı haritada oynar ve gün sınırı vardır; kazanırsan bütün şehirlerinde duran bir kupa alırsın.'))),
    },
    {
      id: 'tips', e: '💡', title: N('Tips', 'İpuçları'), sub: N('Small things that help a lot', 'Çok işe yarayan küçük şeyler'),
      body: () => box(ul([
        N('Keep industry away from homes; its pollution lowers happiness around it.', 'Sanayiyi evlerden uzak tut; kirliliği etrafındaki mutluluğu düşürür.'),
        N('Watch the power and water bars before you build a lot of homes at once.', 'Bir anda çok ev yapmadan önce enerji ve su çubuklarına bak.'),
        N('Upgrading is often cheaper than building new: a bigger home on the same tile.', 'Yükseltmek çoğu zaman yeni yapmaktan ucuzdur: aynı yerde daha büyük bir ev.'),
        N('Unemployment hurts: add shops or industry when the town grows.', 'İşsizlik can yakar: şehir büyüdükçe dükkân ya da sanayi ekle.'),
        N('Leave space for bigger buildings near the centre.', 'Merkeze yakın büyük yapılar için yer bırak.'),
        N('Tap surprises on the map and finish the daily tasks for steady extra gold.', 'Haritadaki sürprizlere dokun ve günlük görevleri bitir; düzenli ek altın gelir.'),
        N('Stuck? The flag at the top always shows the next goal.', 'Takıldın mı? Üstteki bayrak her zaman sıradaki hedefi gösterir.'),
      ])),
    },
  ];
  LH.GUIDE = CH;

  // chapters as line icons in tinted squares, the number as a small corner tag
  const GIC = { start: 'flag', people: 'person', money: 'coin', grow: 'trophy', chains: 'cube', transport: 'bus', tourism: 'camera', life: 'sun', daily: 'mail', manage: 'bank', modes: 'map', tips: 'bulb' };
  const GCOL = ['#5f8b5b', '#c47a2c', '#b88a1e', '#5a7aa6', '#7b62b3', '#3d8a8f', '#b25d86'];
  UI.RENDERERS.guide = function (body, arg) {
    const ch = arg && arg.ch && CH.find((c) => c.id === arg.ch);
    if (!ch) {
      body.innerHTML = `<div class="sh-head"><h2>${t('howTo')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
        <p class="voy-intro">${t('howToIntro')}</p>
        <div class="gd-list">${CH.map((c, i) => `<button class="gd-card" data-ch="${c.id}"><span class="gd-e2" style="--c:${GCOL[i % GCOL.length]}"><em>${i + 1}</em>${LH.ui.icon(GIC[c.id] || 'book')}</span><span class="gd-t"><b>${L(c.title)}</b><small>${L(c.sub)}</small></span><i class="chev">›</i></button>`).join('')}</div>`;
    } else {
      const i = CH.indexOf(ch), next = CH[i + 1];
      body.innerHTML = `<div class="sh-head"><h2 class="gd-h"><button class="gd-back" data-back aria-label="${t('back')}">‹</button>${ch.e} ${L(ch.title)}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
        <div class="gd-body">${ch.body()}</div>
        ${next ? `<button class="gd-card gd-next" data-ch="${next.id}"><span class="gd-e">${next.e}</span><span class="gd-t"><small>${t('nextCh')}</small><b>${L(next.title)}</b></span><i class="chev">›</i></button>` : `<button class="btn dark big" style="width:100%" data-back>${t('allCh')}</button>`}`;
    }
    UI.kit.hydrateIcons(body);
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
    body.onclick = (e) => {
      const c = e.target.closest('[data-ch]');
      if (c) { sfx('tap'); UI.openSheet('guide', { ch: c.dataset.ch }); document.getElementById('sheetBody').scrollTop = 0; return; }
      if (e.target.closest('[data-back]')) { sfx('tap'); UI.openSheet('guide', {}); document.getElementById('sheetBody').scrollTop = 0; }
    };
  };

  LH.addStrings('en', { howTo: 'How to play', howToIntro: 'Everything about Little Horizon in short chapters. Read them in order or jump to the one you need.', nextCh: 'Next chapter', allCh: 'All chapters', back: 'Back', howToSub: 'Building, money, transport, tips' });
  LH.addStrings('tr', { howTo: 'Nasıl oynanır', howToIntro: 'Little Horizon\'un her şeyi kısa bölümler halinde. Sırayla oku ya da ihtiyacın olana atla.', nextCh: 'Sonraki bölüm', allCh: 'Bütün bölümler', back: 'Geri', howToSub: 'İnşa, para, ulaşım, ipuçları' });
})();
