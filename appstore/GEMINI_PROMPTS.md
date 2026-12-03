# Gemini ile görsel üretimi — Little Horizon

Her prompt **tek seferde** kullanılmak için yazıldı. Stil, yerleşim ve yasaklar her promptun içinde var. Ayrıca bir şey eklemen gerekmiyor.
Promptlar İngilizce, çünkü görsel modeller İngilizce talimata daha sadık kalıyor.

## Nasıl kullanılır

1. Gemini'de **her görsel için yeni bir sohbet** aç. Eski sohbetteki görsel yeni görseli etkiliyor.
2. **Referans resmi ekle:** `ios/LittleHorizon/Assets.xcassets/AppIcon.appiconset/icon-1024.png` (uygulama simgesi). Tüm promptlarda aynı resim kullanılıyor, böylece görseller birbirine benziyor.
3. Aşağıdaki kod bloğunu olduğu gibi kopyalayıp yapıştır ve gönder.
4. Gemini'de oran seçeneği varsa promptta yazan oranı seç (9:16, 16:9, 1:1).
5. Görseli indir ve aşağıda yazan adla kaydet.

## Apple kuralı (kısaca)

App Store ekran görüntülerindeki **oyun alanı gerçek olmalı**. Onu `appstore/tools/screenshots.js` oyundan çekiyor.
Gemini yalnızca **arka planı** (telefonun arkası) ve tanıtım görsellerini yapıyor.

---

## 1. App Store ekran görüntüsü arka planları (9 adet)

**Kayıt:** `appstore/art/bg-01.png` … `bg-09.png`. Sonra `cd appstore/tools && npm run compose` çalıştır.

**Bant çizgisi kalırsa:** Gemini bazen sağ, sol ve orta bantların sınırını hafif bir dikey çizgi ya da ton farkı olarak çiziyor. `cd appstore/tools && node fix-seams.js ../art/bg-NN.png` bu çizgiyi siler; sonra compose'u yeniden çalıştır. Orijinallerin yedeği `appstore/art/original/` içinde.

**Neden kenarlarda:** Sayfada telefon ortayı kaplıyor. Arka plandan yalnızca şunlar görünüyor:

- **Üst %25:** başlığın arkası.
- **Sağ ve soldaki dar şeritler:** resmin dış %10–20'si.

Bu yüzden promptlar tüm detayı **sağ ve sol kenar bantlarına** koyuyor, ortayı sade bırakıyor.

> 01'i daha önce yaptın; adası telefonun arkasında kaldığı için istersen bu yeni promptla yeniden yap.

### 01 · Şehir → `bg-01.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a cozy little island world at late afternoon. A soft sky fades from pale blue at the top to warm cream lower down, with a few small fluffy clouds and calm pale-blue sea below.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: calm open sky with only one or two tiny clouds, light and low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain soft sky-to-sea gradient with nothing in it.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): this is where all the detail goes, stacked from top to bottom and slightly cut off by the outer edges. Left band: a striped terracotta-and-cream hot air balloon, then a small floating grassy island with three cottages with terracotta roofs and round trees, then a striped lighthouse on a rocky islet in calm water. Right band: two seagulls and a small cloud, then a small floating island with a café with a striped awning, a tiny park and trees, then a little white sailboat on calm water. Each object is medium-sized, roughly one fifth of the image width.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: warm cream paper, sage green, fresh meadow green, terracotta roof red, soft sky-and-water blue, warm sand. Soft diffuse light, gentle long shadows, subtle tilt-shift depth of field, clean rounded shapes, no outlines, calm and friendly, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 02 · İnşa → `bg-02.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a clean sheet of warm cream paper with a very faint isometric dotted grid, and small isometric city pieces floating above it like toys, each standing on its own little square grass tile and casting a soft shadow on the paper.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: plain cream paper with only the faint grid, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain cream paper, nothing in it.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the pieces go here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a cottage with a terracotta roof, a round green tree, a small clock tower, a park bench with a street lamp. Right band: a café with a striped awning, a three-storey apartment block, a white wind turbine, a flower bed with pink and yellow flowers. Each piece is medium-sized, roughly one fifth of the image width, tilted at the same isometric angle.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: warm cream paper, sage green, fresh meadow green, terracotta roof red, soft sky blue, warm sand. Soft diffuse light from the top left, gentle shadows, clean rounded shapes, no outlines, calm and friendly, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 03 · Gece → `bg-03.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a calm festival night over a tiny isometric town. Deep navy sky fading to soft indigo, tiny scattered stars, warm glowing windows.

Layout, very important, because this image goes behind a phone mockup and white text goes on top. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: dark, plain navy night sky with a few tiny stars only, no bright objects, so white headline text stays readable.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain dark indigo gradient, nothing in it.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the detail goes here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a soft pastel-gold firework burst, then a glowing hot air balloon, then small isometric houses with terracotta roofs and warm yellow windows with string lights between them. Right band: a soft pastel-pink firework burst, then a small crescent moon, then a little clock tower and café with glowing windows and paper lanterns. Each object is medium-sized, roughly one fifth of the image width.

Style: cozy isometric diorama like a soft low-poly city-builder game at night. Colours: deep navy, soft indigo, warm golden window light, pastel pink and gold sparks, muted terracotta roofs. Soft glow, gentle bloom, clean rounded shapes, no outlines, dreamy and calm, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no bright objects in the top quarter or the centre.
```

### 04 · Kış → `bg-04.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a quiet snowy winter day. Pale icy-blue sky, soft out-of-focus snowflakes falling gently, everything covered in clean white snow.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: plain pale icy-blue sky with a few soft snowflakes only, light and low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain soft white-blue gradient with only faint snowflakes.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the detail goes here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a cluster of snow-covered pine trees, then a small cottage with a snowy terracotta roof and a thin wisp of chimney smoke, then a snowman with a red scarf. Right band: a snowy hill with two pine trees, then a small chalet with warm windows and smoke from the chimney, then a frozen pond with a wooden bench. Each object is medium-sized, roughly one fifth of the image width.

Style: cozy isometric diorama like a soft low-poly city-builder game in winter. Colours: clean snow white, pale icy blue, sage-green pines, muted terracotta roofs, warm window light. Soft diffuse light, gentle shadows, clean rounded shapes, no outlines, bright, airy and calm, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 05 · Ekonomi → `bg-05.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a warm, sunny harvest day in a small farming town. A warm sand-to-cream gradient background.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: plain warm cream with a soft sunny glow, light and low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain warm cream, nothing in it.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the detail goes here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a square tile of golden wheat field with a small wooden windmill, then a little bakery with fresh bread loaves on a shelf outside, then a stack of flour sacks. Right band: a square tile of green vineyard rows with purple grapes, then wooden crates of grapes and two wine barrels, then a small market stall with a striped awning and baskets of fruit. Each object is medium-sized, roughly one fifth of the image width.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: warm sand, golden wheat, cream, sage green, fresh vineyard green, terracotta, soft purple grapes. Soft warm afternoon light, gentle shadows, clean rounded shapes, no outlines, calm and friendly, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks, labels or signatures. No user interface, buttons, icons, coins, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 06 · Kıyı → `bg-06.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a fresh seaside seen slightly from above. Soft turquoise sea with gentle isometric wave lines, clear summer light.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: calm open pale-turquoise water with only faint wave lines, light and low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): calm open turquoise water with faint wave lines, nothing else.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the detail goes here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a small sandy beach corner with colourful striped umbrellas and two sun loungers, then a red-and-white striped lighthouse on rocks, then a small sailboat. Right band: a tiny sandy island with a palm tree, then a wooden pier with two pedal boats, then a small harbour with a fishing boat and wooden crates. Each object is medium-sized, roughly one fifth of the image width.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: soft turquoise and sky-blue water, warm sand, cream, sage green, terracotta red, white. Soft diffuse light, gentle shadows, clean rounded shapes, no outlines, fresh and calm, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 07 · Sürprizler → `bg-07.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a soft, magical peach-and-cream background with small treasures floating in the air, each with a gentle glow and soft sparkles, with a little soft bokeh.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: plain soft peach-cream with a few tiny sparkles only, light and low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain soft peach-cream, nothing in it.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the objects go here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a shooting star with a soft golden trail, then a glass bottle with a rolled paper letter inside, then a pink seashell. Right band: a four-leaf clover, then a small wooden treasure chest slightly open with a warm glow, then a small gift box with a sage-green ribbon. Each object is medium-sized, roughly one fifth of the image width, gently tilted.

Style: soft low-poly 3D objects like collectibles in a cozy city-builder game. Colours: peach, cream, warm gold, soft pink, sage green, terracotta. Soft diffuse light, gentle glow, clean rounded shapes, no outlines, magical but calm, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures, and no writing on the letter. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 08 · Widget'lar → `bg-08.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a colour and mood reference, do not copy it.

Scene: a premium, calm abstract background like a modern phone wallpaper. Smooth flowing pastel gradient of soft lilac, sky blue and peach, with very gentle grain.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: plain smooth light lilac-to-sky-blue gradient, low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain smooth gradient, nothing in it.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): soft rounded translucent glass-like pebbles and blurred pastel blobs drifting down both sides, and on each side one small clear glass bubble holding a tiny isometric cottage with a terracotta roof and a round tree. Each object is medium-sized, roughly one fifth of the image width, slightly cut off by the outer edges.

Style: soft, clean and premium. Colours: lilac, sky blue, peach, cream, a touch of sage green and terracotta inside the bubbles. Soft diffuse light, gentle depth of field, no outlines.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, widgets, app icons, buttons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

### 09 · Çevrimdışı → `bg-09.png`
```
Create a tall vertical 9:16 portrait background illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a peaceful, quiet sky in soft sage green and cream with soft clouds, and tiny floating islands drifting in it. The feeling of being calm and unplugged.

Layout, very important, because this image goes behind a phone mockup. The bands below are invisible guides only: draw no lines, borders, seams or colour steps between them, the background must flow smoothly across the whole image.
- Top 25% of the image: plain soft cream sky with one or two faint clouds, light and low-contrast, because a large headline will be placed there.
- Middle column (the central 55% of the width, from 25% height down to the bottom): plain soft sage-to-cream gradient with faint clouds, nothing else.
- Left and right side bands (the outer 22% of the width on each side, from 25% height to the very bottom): all the detail goes here, stacked from top to bottom, slightly cut off by the outer edges. Left band: a tiny floating island with one cottage with a terracotta roof and one round tree, then soft clouds, then a smaller floating island with a little garden and a bench. Right band: a white paper plane gliding, then a tiny floating island with a small windmill and two trees, then soft clouds. Each object is medium-sized, roughly one fifth of the image width.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: soft sage green, cream, meadow green, terracotta, soft sky blue. Soft diffuse light, gentle shadows, clean rounded shapes, no outlines, peaceful and calm, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast, no clutter in the centre.
```

---

## 2. Tanıtım görselleri

### Ana tanıtım görseli (web sitesi, basın kiti) · 16:9 → `appstore/art/hero.png`
```
Create a wide 16:9 landscape illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a charming small isometric island city at golden hour floating on a calm pale-blue sea. Cottages with terracotta roofs, a café with a striped awning, a little park with round trees, a few pastel apartment towers, a clock tower, a striped lighthouse on the shore, a wooden pier with two sailboats, a white wind turbine and soft clouds.

Layout: the island sits in the left two thirds of the image. The right third is calm, empty soft sky and sea with nothing in it, because a logo will be placed there later.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: warm cream, sage green, meadow green, terracotta, soft sky-and-water blue, warm sand, golden evening light. Soft light, gentle long shadows, subtle tilt-shift depth of field, clean rounded shapes, no outlines, calm and friendly, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or close-up people. Not photorealistic, no neon colours, no harsh contrast.
```

### Instagram gönderisi (lansman) · 1:1 → `appstore/art/post.png`
```
Create a square 1:1 illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a before-and-after on a warm cream background. On the left, a single small square isometric grass tile with one tiny cottage and one tree. On the right, the same tile grown into a lively mini city with pastel towers, a café, a park, trees and a little lighthouse. A soft dotted path curves from the small tile to the big one.

Layout: both tiles sit in the middle band of the image. The top 20% is plain cream, because a short line of text will be added there later.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: warm cream, sage green, meadow green, terracotta, soft sky blue, warm sand. Soft diffuse light, gentle shadows, clean rounded shapes, no outlines, calm and friendly, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast.
```
Üst boşluğa metni kendin yaz: *"Küçük bir toprak parçası. Koca bir şehir. Şimdi App Store'da."*

### Instagram hikâyesi · 9:16

**01 Şehir** promptunu kullan. Ortaya oyunun gerçek ekran görüntüsünü yerleştir: `appstore/screenshots/raw/tr/01.png`.

### LinkedIn kapağı (1584×396) ve X kapağı (1500×500) → `appstore/art/banner.png`
```
Create an ultra-wide 21:9 panoramic illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: one long continuous row of tiny isometric neighbourhoods growing from left to right on a soft cream-and-sky background: a quiet hamlet with two cottages, then a village with a wooden windmill, then a seaside town with a striped lighthouse and a pier, then a small city of pastel towers at dusk with warm glowing windows.

Layout: everything sits in a thin horizontal strip across the middle 50% of the image height. The top and bottom quarters are plain soft sky and cream, because the image will be cropped to a very wide banner. The left fifth is very simple, with only the hamlet, because a profile photo will cover it.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: warm cream, sage green, meadow green, terracotta, soft sky blue, warm sand, golden window light. Soft diffuse light, gentle shadows, clean rounded shapes, no outlines, calm and friendly, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or people. Not photorealistic, no neon colours, no harsh contrast.
```
Görseli LinkedIn için 1584×396, X için 1500×500 olarak ortadan kırp.

---

## 3. App Store etkinlik kartları (ileride, isteğe bağlı)

Apple etkinlik adını kendisi yazar. Görselde yazı olmaz. İki boyut gerekir: kart **16:9 (1920×1080)**, detay sayfası **9:16 (1080×1920)**.

### Kış Festivali · 16:9 → `appstore/art/event-winter-wide.png`
```
Create a wide 16:9 landscape illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a tiny snowy isometric town square at blue-hour dusk during a cozy winter festival: string lights between cottages with snowy terracotta roofs, a small ice rink, a wooden chalet with warm windows, a decorated pine tree, pastel fireworks in the sky and gentle snowfall.

Layout: the main scene sits slightly left of centre. The bottom fifth is calm, simple snow with nothing in it, because the event title will be placed there.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: soft dusk blue, snow white, warm golden lights, muted terracotta, sage-green pines, pastel pink and gold fireworks. Soft glow, gentle shadows, clean rounded shapes, no outlines, calm and festive, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or close-up people. Not photorealistic, no neon colours, no harsh contrast.
```

### Kış Festivali · 9:16 → `appstore/art/event-winter-tall.png`
```
Create a tall vertical 9:16 portrait illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a tiny snowy isometric town square at blue-hour dusk during a cozy winter festival: string lights between cottages with snowy terracotta roofs, a small ice rink, a wooden chalet with warm windows, a decorated pine tree, pastel fireworks in the sky and gentle snowfall.

Layout: the main scene sits in the upper middle of the image. The bottom third is calm, simple snow and soft dusk sky with nothing in it, because the event title will be placed there.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: soft dusk blue, snow white, warm golden lights, muted terracotta, sage-green pines, pastel pink and gold fireworks. Soft glow, gentle shadows, clean rounded shapes, no outlines, calm and festive, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or close-up people. Not photorealistic, no neon colours, no harsh contrast.
```

### Yaz Sahili · 16:9 → `appstore/art/event-summer-wide.png`
```
Create a wide 16:9 landscape illustration. Use the attached image only as a style reference: match its soft low-poly isometric 3D look, matte pastel colours, rounded shapes and gentle lighting, but do not copy the attached image itself.

Scene: a sunny isometric beach town in summer: warm sand with colourful striped umbrellas and sun loungers, a small beach bar with a striped awning, a wooden pier with pedal boats, a red-and-white striped lighthouse, turquoise water with gentle wave lines, two seagulls and a sailboat.

Layout: the main scene sits slightly left of centre. The bottom fifth is calm, simple sand or water with nothing in it, because the event title will be placed there.

Style: cozy isometric diorama like a soft low-poly city-builder game. Colours: turquoise and sky blue, warm sand, cream, terracotta, sage green, white. Bright soft sunlight, gentle shadows, clean rounded shapes, no outlines, fresh and cheerful, high detail.

Strictly no text, letters, numbers, shop signs with words, logos, watermarks or signatures. No user interface, buttons, icons, phone or device frames, hands or close-up people. Not photorealistic, no neon colours, no harsh contrast.
```

---

## 4. Kontrol listesi (yüklemeden önce)

- [ ] Görselde yazı, harf, logo ya da filigran yok.
- [ ] Ekran görüntüsü arka planlarında detaylar sağ ve sol kenarlarda, orta ve üst kısım sade.
- [ ] Renkler oyunla uyumlu: krem, adaçayı yeşili, kiremit, açık mavi.
- [ ] Gerçek bir markanın, oyunun ya da kişinin görüntüsü yok.
- [ ] Dosyalar `appstore/art/` içinde ve `npm run compose` yeniden çalıştırıldı.
