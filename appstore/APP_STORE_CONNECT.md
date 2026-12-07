# Little Horizon — App Store yayın rehberi

Bu rehber oyunu App Store'a çıkarmak için gereken her adımı sırasıyla anlatıyor. Teknik ayarların hepsi projede hazır.
Senin yapman gerekenler yalnızca hesap ve karar gerektiren adımlar; onları **[SEN]** diye işaretledim.

## Projede hazır olanlar

| Ne | Nerede |
|---|---|
| Yalnızca iPhone, dikey ekran, iOS 16+ | Xcode projesi |
| Sürüm 1.0, yapı numarası 1 (widget ile aynı) | `MARKETING_VERSION`, `CURRENT_PROJECT_VERSION` |
| Şifreleme beyanı (`ITSAppUsesNonExemptEncryption = NO`) | `ios/LittleHorizon/Info.plist` |
| Gizlilik bildirimi (Privacy Manifest): oyunun kendisi veri toplamaz; Google reklam kiti kendi bildirimini getirir | `PrivacyInfo.xcprivacy` (uygulama + widget) |
| Ödüllü reklam (Google AdMob) ve Avrupa için izin formu (Google UMP) | `GameView.swift` (`RewardedAds`), `web/js/ads.js` |
| Kategori: Simülasyon oyunu; telif satırı | Info.plist ayarları |
| 1024 px uygulama simgesi (alfa kanalı yok) | `Assets.xcassets/AppIcon` |
| Web denetçisi yalnızca Debug derlemesinde açık | `GameView.swift` |
| Oyun içinde Hakkında ekranı, değerlendirme isteği, destek ve gizlilik bağlantıları | `web/js/about.js` |
| App Store metinleri (TR + EN) | `appstore/metadata/` |
| 6.9" ekran görüntüleri (1320×2868), 10'ar adet (TR + EN): **yüklenecek set**, tam ekran oyun içi görüntüler | `appstore/screenshots/ingame/tr`, `appstore/screenshots/ingame/en-US` |
| Eski çerçeveli set, 9'ar adet: GÜNCEL DEĞİL ("Reklam yok" yazıyor, yeni özellikler yok); yükleme | `appstore/screenshots/tr`, `appstore/screenshots/en-US` |
| Gizlilik ve destek sayfaları | `docs/` (GitHub Pages) |
| Ekip/paket kimliği ayarlama ve arşivleme betikleri | `ios/scripts/` |

---

## 1. Apple Developer hesabı [SEN]

1. https://developer.apple.com/programs/ adresinden **Apple Developer Program**'a katıl (yıllık 99 USD). Bireysel hesapta mağazada satıcı adı olarak **Kerem Durmuş** görünür.
2. Hesabın onaylanınca **Membership** sayfasından 10 karakterlik **Team ID**'ni not al.
3. Xcode → Settings → Accounts → Apple ID'nle giriş yap.

## 2. Ekip ve paket kimliği

```bash
cd ios
./scripts/configure.sh <TEAM_ID>
```

Paket kimliği (bundle id) `com.littlehorizon.game`. Xcode **"bundle identifier is not available"** derse kimlik başkasına ait demektir; kendine özel bir kimlik ver:

```bash
./scripts/configure.sh <TEAM_ID> com.keremdurmus.littlehorizon
```

Betik bu kimliği uygulamaya, widget'a (`….widget`), App Group'a (`group.…`) ve koddaki her yere birlikte uygular.
Otomatik imzalama açık olduğu için Xcode, uygulama kimliklerini (App ID) ve App Group'u ilk derlemede kendisi oluşturur.

## 3. Gizlilik ve destek sayfasını yayına al [SEN]

App Store hem **Gizlilik Politikası URL'si** hem de **Destek URL'si** ister. Sayfalar `docs/` klasöründe hazır.

1. GitHub'da `little-horizon` adında bir depo aç ve projeyi yükle (ya da yalnızca `docs/` klasörünü).
2. Depoda Settings → Pages → *Deploy from a branch* → `main` / `/docs`.
3. Birkaç dakika sonra sayfalar şu adreslerde açılır:
   - Destek: `https://keremmd.github.io/little-horizon/`
   - Gizlilik: `https://keremmd.github.io/little-horizon/privacy.html`

Farklı bir adres kullanırsan iki yeri güncelle: `web/js/about.js` (`privacyUrl`, `supportUrl`) ve `appstore/metadata/*/…_url.txt`.

## 4. App Store Connect'te uygulamayı oluştur [SEN]

https://appstoreconnect.apple.com → **Uygulamalar** → **+** → **Yeni Uygulama**

| Alan | Değer |
|---|---|
| Platform | iOS |
| Ad | `Little Horizon: City Builder` (TR yerelleştirmede `Little Horizon: Şehir Kur`) |
| Birincil dil | English (U.S.). Türkçe'yi ayrı yerelleştirme olarak ekle; böylece iki dilde de doğru metin görünür. |
| Paket Kimliği | 2. adımdaki kimlik |
| SKU | `littlehorizon-001` |
| Kullanıcı erişimi | Tam erişim |

## 5. Uygulama Bilgileri

| Alan | Değer |
|---|---|
| Alt başlık | `metadata/<dil>/subtitle.txt` |
| Kategori | Birincil: **Oyunlar → Simülasyon**, ikincil: **Oyunlar → Gündelik (Casual)** |
| İçerik hakları | "Üçüncü taraf içerik içermiyor". Tüm grafikler, müzik ve sesler oyunun kendisi. |
| Yaş derecelendirmesi | Aşağıdaki tablo |

### Yaş derecelendirmesi anketi

| Soru | Cevap |
|---|---|
| Şiddet (çizgi film/fantastik/gerçekçi) | Yok |
| Cinsellik, çıplaklık | Yok |
| Küfür, kaba mizah | Yok |
| Korku | Yok |
| Tıbbi bilgi | Yok (hastane yalnızca bir bina) |
| **Alkol, tütün, uyuşturucu atıfları** | **Seyrek/Hafif.** Oyunda bağ, şaraphane, "Şarap" malı ve sahil barı var. Dürüst cevap budur. |
| Kumar, simüle kumar, ganimet kutusu | Yok. Sürpriz hediyeler para ile alınmaz. Günlük şans çarkı var, ama günde bir ücretsiz çevrilir (bir kez daha reklamla), gerçek parayla çevrilmez ve ödülleri yalnızca oyun içi. Daha temkinli olmak istersen "Seyrek/Hafif" seç. |
| Sınırsız web erişimi | Hayır. Hakkında ekranındaki bağlantılar Safari'de açılır. |
| Kullanıcı içeriği, sohbet | Yok |
| Reklam | Var: Mağaza'da isteğe bağlı ödüllü video (Google AdMob) |

> **Karar senin:** Alkol atfı yüzünden yaş sınırı 4+'tan yukarı çıkabilir. 4+ istersen şarabı "üzüm suyu", şaraphaneyi "meyve suyu atölyesi", sahil barını "sahil büfesi" yapabilirim. Söylemen yeterli.

## 6. Fiyat ve Bulunabilirlik

- Fiyat: **Ücretsiz** (uygulama içi satın almalarla).
- Bulunabilirlik: Tüm ülkeler.

## 6b. Uygulama İçi Satın Almalar [SEN]

Kod hazır (`web/js/store.js` + `ios/LittleHorizon/GameView.swift` içindeki `IAPStore`, StoreKit 2). Para gelmesi için:

1. **Ücretli Uygulamalar Sözleşmesi:** App Store Connect → *İş* (Business) → "Paid Apps" sözleşmesini kabul et, **banka hesabı** ve **vergi formlarını** doldur. Bu bitmeden satın almalar çalışmaz.
2. **Ürünleri oluştur:** Uygulaman → *Monetization* → *In-App Purchases* → **+**. Ürün kimlikleri (Product ID) **birebir** şunlar olmalı:

| Product ID | Tür | Ad (TR / EN) | Önerilen fiyat |
|---|---|---|---|
| `lh.gold.1500` | Consumable (Tüketilebilir) | 1.500 Altın / 1,500 Gold | en düşük basamak (~0,99 $) |
| `lh.gold.5000` | Consumable | 5.000 Altın / 5,000 Gold | ~2,99 $ |
| `lh.gold.12000` | Consumable | 12.000 Altın / 12,000 Gold | ~5,99 $ |
| `lh.gold.30000` | Consumable | 30.000 Altın / 30,000 Gold | ~12,99 $ |
| `lh.founder` | Non-Consumable (Tüketilemez) | Kurucu Paketi / Founder Pack | ~3,99 $ |
| `lh.pack.coast` | Non-Consumable | Kıyı Paketi / Coast Pack | ~2,99 $ |
| `lh.pack.winter` | Non-Consumable | Kış Masalı Paketi / Winter Tale Pack | ~2,99 $ |
| `lh.supporter` | Non-Consumable | Destekçi / Supporter | en düşük basamak (~0,99 $) |

   - Fiyatı ABD doları basamağı olarak seç; Apple Türkiye fiyatını (₺) kendisi hesaplar. Oyun fiyatı App Store'dan okuyup gösterir, koda fiyat yazılı değil.
   - Her ürüne TR ve EN **görünen ad + açıklama** gir (metinler `ios/LittleHorizon.storekit` dosyasında hazır).
   - Her ürüne bir **inceleme ekran görüntüsü** ekle: oyunda altına dokunup açılan *Mağaza* ekranı yeterli.
3. **İlk sürümle birlikte gönder:** Sürüm sayfasında *In-App Purchases and Subscriptions* bölümünde 8 ürünü seç. Apple ilk satın alımları uygulamayla beraber inceler.
4. **Gizlilik:** Ödemeyi Apple işliyor ve bize hiçbir veri gelmiyor. Reklamlar yüzünden gizlilik etiketi artık "Veri Toplanmaz" değil, 7. adıma bak.
5. **Deneme:**
   - Xcode'da *Run* ile çalıştır. Paylaşılan şema `ios/LittleHorizon.storekit` dosyasını kullanır, gerçek para çekilmez.
   - TestFlight'ta Sandbox hesabıyla dene: App Store Connect → Users and Access → Sandbox.

Oyundaki karşılıkları:
- **Altın:** Altın, açık olan şehrin kasasına girer. O sırada menüdeysen açılan ilk şehre eklenir.
- **Kurucu Paketi:** 5.000 altın, sadece kuruculara özel *Altın Çeşme* (Doğa sekmesi), çevrimdışı kazanç 3 yerine 8 saat ve %50 fazla, aşama çipinde ★ rozet.
- **Kıyı Paketi:** Mavi Kubbeli Şapel, Beyaz Kıyı Evi, Beyaz Değirmen, Zeytinlik (sadece görünüm; oyun gücü vermez).
- **Kış Masalı Paketi:** Işıklı Köknar, Kardan Adam Ailesi, Kızak Durağı, Kurabiye Ev (bütün yıl kullanılabilir).
- **Destekçi:** Hakkında sayfasında teşekkür satırı, belediye binasında pembe Destekçi bayrağı ve yerleştirilebilir Destekçi Bayrağı.
- **Geri yükleme:** Ayarlar'daki "Satın alımları geri yükle" (Apple bunu zorunlu tutuyor) Kurucu Paketi'ni, görünüm paketlerini ve Destekçi'yi geri getirir. Altınlar tüketilebilir olduğu için geri gelmez.
- **Aynı satın alımın iki kez sayılması:** Her işlem numarası saklanıyor, aynı satın alım iki kez sayılmaz. İşlem, oyun kaydedildikten sonra kapatılır.

## 6c. Reklamlar (Google AdMob) [SEN]

Mağaza'da "3 reklam izle, altın kazan" kartı var. Kod hazır; yayından önce şunlar gerekli:

1. https://admob.google.com adresinde hesap aç, iOS uygulamasını ekle ve bir **Ödüllü (Rewarded)** reklam birimi oluştur.
2. `ios/LittleHorizon/Info.plist` içinde iki satırı kendi kimliklerinle değiştir. Şu an Google'ın **test** kimlikleri duruyor; bunlarla yayınlarsan reklamlar "Test Ad" olarak görünür ve para kazanmazsın.
   - `GADApplicationIdentifier` → `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`
   - `LHRewardedAdUnitID` → `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`
3. AdMob → **Gizlilik ve mesajlar** → **GDPR** mesajı oluştur ve yayınla. Oyun bu formu Avrupa'daki oyunculara ilk reklamdan önce kendisi gösterir. Gerekli olan ülkelerde Ayarlar'da "Reklam gizlilik seçenekleri" satırı çıkar.
4. AdMob, geliştirici sitende `app-ads.txt` dosyası ister. App Store'daki "Pazarlama URL'si" alanına yazdığın alan adının köküne koy.
5. İsteğe bağlı: Google'ın güncel SKAdNetwork listesini `Info.plist` → `SKAdNetworkItems` altına ekle. Şu an yalnızca Google'ın kendi kimliği var; liste uzarsa reklam geliri artar.

Oyun takip izni (ATT) istemez; reklamlar IDFA olmadan gösterilir.

## 7. Uygulama Gizliliği

- Gizlilik politikası URL'si: 3. adımdaki adres. `docs/privacy.html` reklamları anlatacak şekilde güncellendi.
- **Veri toplama:** Oyunun kendisi veri toplamaz, ama Google reklam kiti toplar. Bu yüzden "Evet, veri topluyoruz" seç. Google'ın "Prepare for Apple's App Store data disclosure requirements" sayfasındaki tabloyu esas al; kabaca şunlar işaretlenir:
  - **Konum → Yaklaşık konum** (IP'den): Üçüncü taraf reklamcılık, analiz
  - **Tanımlayıcılar → Cihaz kimliği**: Üçüncü taraf reklamcılık, analiz
  - **Kullanım verileri → Ürün etkileşimi, Reklam verileri**: Üçüncü taraf reklamcılık, analiz
  - **Tanılama → Çökme verileri, Performans verileri, Diğer tanılama verileri**: Analiz
  - Hiçbiri kimliğine bağlı değil. ATT istemediğimiz için "takip için kullanılır" işaretlenmez.
- Yaş derecelendirmesi anketinde reklam sorusuna **Evet** de.

## 8. Sürüm sayfası (1.0)

| Alan | Kaynak |
|---|---|
| Ekran görüntüleri, **6.9" iPhone** | `appstore/screenshots/ingame/en-US/*.png` ve TR yerelleştirmesinde `appstore/screenshots/ingame/tr/*.png`. 01→10 sırasıyla sürükle. Apple küçük iPhone boyutlarını bunlardan otomatik üretir. |
| Tanıtım metni | `promotional_text.txt` |
| Açıklama | `description.txt` |
| Anahtar kelimeler | `keywords.txt` |
| Destek URL'si / Pazarlama URL'si | `support_url.txt` / `marketing_url.txt` |
| Telif hakkı | `2026 Kerem Durmuş` |
| Bu sürümdeki yenilikler | `release_notes.txt` (ilk sürümde istenmeyebilir) |
| Derleme (Build) | 9. adımdan sonra seçilir |
| İnceleme iletişim bilgileri | **[SEN]** Ad, telefon, e-posta |
| Oturum açma gerekli mi | Hayır |
| Sürüm yayınlama | "Onaydan sonra manuel yayınla" önerim; tarihi sen seçersin. |

**İnceleme notu (App Review'a), kopyala:**

```
Little Horizon is an offline, single-player city builder. No account or login is required. The only
network use is in the Shop: In-App Purchase prices from the App Store and optional rewarded video ads
(Google AdMob) for the "watch 3 ads, earn gold" card. The game does not request App Tracking
Transparency permission. Links on the About screen (support, privacy policy) open in Safari.

Widgets: Postcard, My City, Today and Lock Screen widgets read data the game shares through an App Group
on the device. The Postcard picture is updated when the app moves to the background. Tapping a widget
opens the matching screen through the littlehorizon:// URL scheme.
```

## 9. Derleme ve yükleme

```bash
cd ios
./scripts/archive.sh upload --bump     # arşivler, yapı numarasını artırır, App Store Connect'e yükler
```

Alternatif: Xcode → Product → Archive → Organizer → **Distribute App** → App Store Connect.

Yüklenen derleme 5-30 dakika içinde **TestFlight** sekmesinde görünür.

## 10. TestFlight'ta gerçek cihazda dene [SEN]

- [ ] Yeni oyun, kaydetme, uygulamayı kapatıp açınca devam etme
- [ ] Ana ekrana dört widget'ı da ekle. Oyundan çık; kartpostalda şehrin görünmeli.
- [ ] Widget'a dokun: Bugün widget'ı günlük görevleri, kilit ekranı dikdörtgeni hedefleri açmalı.
- [ ] Hakkında: e-posta, GitHub, LinkedIn, gizlilik ve destek bağlantıları
- [ ] Ses, titreşim, TR/EN dil değişimi
- [ ] Not: Değerlendirme penceresi TestFlight'ta görünmez; bu normal.

## 11. İncelemeye gönder

Sürüm sayfasında **İncelemeye Ekle** → **Gönder**. İnceleme genelde 24-48 saat sürer.

## 12. Yayından sonra

1. App Store bağlantısındaki numarayı (`apps.apple.com/app/id1234567890`) `web/js/about.js` içindeki `appStoreId` alanına yaz.
   Böylece "Değerlendir" düğmesi doğrudan yorum yazma sayfasını açar.
2. Sürüm numarasını yükselt (`MARKETING_VERSION` → 1.0.1) ve `./scripts/archive.sh upload --bump` ile yeni sürümü yükle.
3. Yeni ekran görüntüsü gerekirse: `cd appstore/tools && npm i && npm run shots`, ardından widget görselleri için `./make-widget-shots.sh` ve `npm run compose`.

---

### Sık reddedilme sebepleri ve durumumuz

| Kural | Durum |
|---|---|
| 2.1 Uygulama eksiksiz olmalı, çökmemeli | Tüm akışlar test edildi; TestFlight'ta bir tur daha dene. |
| 2.3.3 Ekran görüntüleri gerçek uygulamayı göstermeli | Görüntüler oyundan çekildi; çerçeve ve başlık ekli. |
| 4.2 Minimum işlevsellik (web sarmalayıcı uyarısı) | Oyun tamamen yerel ve çevrimdışı; widget'lar, dokunsal geri bildirim ve App Group gibi yerel özellikler var. Web sitesi göstermiyor. |
| 5.1.1 Gizlilik politikası | `docs/privacy.html` |
| 5.1.2 Veri kullanımı | Oyun veri toplamaz; reklam kitinin topladıkları gizlilik etiketinde ve politikada yazıyor. |
| 3.1.1 Uygulama içi satın alma | Dijital ürünler yalnızca StoreKit ile satılıyor; dış ödeme bağlantısı yok; "Satın alımları geri yükle" düğmesi Ayarlar ve Mağaza'da var. |
| 1.5 Geliştirici iletişim bilgisi | Destek sayfası ve Hakkında ekranında e-posta var. |
