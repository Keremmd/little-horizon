<p align="center">
  <img src=".github/media/icon.png" width="112" alt="Little Horizon app icon">
</p>

<h1 align="center">Little Horizon</h1>

<p align="center">
  <b>A small plot of land. A whole city ahead.</b><br>
  A calm, offline isometric city builder for iPhone.
</p>

<p align="center">
  iOS 16+ · iPhone · Türkçe / English (follows the phone's language) · Works offline · No account · Optional rewarded ads
</p>

<p align="center">
  <img src=".github/media/showcase.jpg" alt="Five App Store screenshots: coast, festival night, the city, winter and hidden treasures">
</p>

## About

Little Horizon starts with a crossroad, two cottages and a well. You lay roads, raise homes, open shops and grow that hamlet into a skyline. The city then lives on its own:
- cars find their lanes;
- lamps switch on one by one at dusk;
- snow settles on the roofs in winter;
- a shooting star might grant a wish.

There are no timers to chase, and the game never needs the internet. Ads appear only when the player asks for one (a short video for gold).

> **Türkçe:** Little Horizon, iPhone için sakin ve çevrimdışı bir izometrik şehir kurma oyunu. Bir kavşak, iki ev ve bir kuyuyla başlarsın. Yolları çizip evleri yükseltirsin, mezranı yedi aşamada bir Ufuk Şehri'ne büyütürsün. Kovalanacak sayaç yok, internet bile gerekmez; reklam yalnızca oyuncu isterse (altın için kısa video).

## Features

**How to play**
- An in-game guide with 11 short chapters: first steps, people and happiness, money, stages and research, production chains, transport and traffic, tourism, town life, running the town, scenarios and tips. Open it from the main menu or from Settings. Stage, chain, set, land and scenario lists are built from the game data, so they stay up to date.

**Build**
- 163 buildings in 11 tabs: homes, shops, industry, services, nature, decor, 10 landmarks, sports grounds (basketball court, football pitch, two stadiums), a zoo, an aquarium and an amusement park with animated animals and rides, a waterfront with 18 builds, mountain lodges and more, plus 13 souvenir, cup and pack pieces.
- Paint any home, shop, service or workplace: 10 wall colours and 10 roof colours.
- Benches, street lamps and flagpoles stand on the kerb of the road next to them and turn to face it (`R.KERB` in render.js); away from roads they stay in the middle of their tile.
- Gardens and fields that follow the seasons: a Japanese garden with koi, tulip and sunflower fields, a hedge maze, a tree house, a campsite with a fire at night, a snow fort that stands only in winter, a simit cart that grows into a food truck, a golf course, an animal shelter for the kittens you find, and the Tree of Life landmark.
- Every upgrade changes how a building looks.
- Drag to draw roads and paths. Bridges stand on real piers and rise over the water.
- Road types: tree-lined avenues, roundabouts, junctions with working traffic lights and tunnels through hills and rock.
- Intercity road (`highway`): four lanes split by a concrete barrier, guardrails, a grass shoulder and no pavement. Bends and junctions are one open square; two side by side stay two roads. Cars keep a lane on it (`c.hl`: 0.3 slow, 0.12 fast, sliding to the town lane 0.16 where it meets another road) and go 1.45x / 1.9x faster. Nobody walks on it. It carries more traffic (capacity 64) and homes beside it count as on a road, but its noise (`pol` r 1, v 1) takes a little off their happiness.
- Railway: lay track between two train stations and trains run back and forth. Level crossings let rail and road meet.
- New maps have winding rivers to bridge, with watermills on their banks.
- Reshape the land with terraform tools and buy new territories as the map expands into sea, forest, lakes and hills.

**A city that lives**
- Day and night, with lit windows and warm street lamps.
- Four seasons. Snow builds up and melts, and spring brings blossom.
- A weather cycle: rain, storms with lightning, fog and blizzards. A rainbow appears after the rain.
- Cars, buses on your own lines, walkers, cyclists, boats, birds and fireworks on festival nights.
- Raised ground: hill tiles stand 10 px up and rock 17 px, as terraces with earth walls on the camera-facing sides (`drawRaised` in render.js). Buildings, trees and fires on them are lifted too (a building stands as high as the lowest tile under it); roads, paths and rails cut through at ground level. Tapping picks the front-most raised top under the finger.
- Bus stops go beside a road or right on a road tile (a small kerbside shelter, `G.roadStop`, stored as the tile's sub). Line buses and yellow city buses pull in at every stop they pass.
- Seasonal dressing: snowmen and lit firs in winter, window flowers and drifting petals in spring, parasols in summer, pumpkins and falling leaves in autumn.
- Every home, shop and workplace has a short, changing story about the people inside.

**Grow**
- 7 stages, from Hamlet to Horizon City.
- 104 missions, 78 achievements, 25 research projects and an endless city level.
- Production chains (wheat → flour, grapes → grape juice, fish → cans, wood → furniture, stone from a quarry on rock → marble, milk → cheese, and honey that sells as it comes), a daily market and a trade port.
- A bank that pays interest on the treasury and a stock exchange whose income rises and falls each day.
- Tourism, citizen requests and calm events such as a lost cat or a small fire.
- Traffic: in a big town with too few roads, cars queue and people get unhappy. Bus lines, the metro, linked train stations, roundabouts and traffic lights ease it. A Traffic view colours every road by how busy it is.
- Municipal policies you can switch on and off, each with a cost per minute (Car-free Sundays, Night Market, Zero Waste, Free Buses and more).
- Neighbourhoods: give your territories names; each neighbourhood shows its residents, happiness and jobs, and its name floats over the map.
- Two-way events where every choice has a price: hire a guide, risk the storm, sell the catch or throw a fish fest.
- Voyages: boats sail from your pier to three faraway islands in real time and bring back gold and souvenir decorations.
- 14 city badges, flown as flags in front of the city hall.
- A 3-day weather forecast next to the clock.
- Ufuk Gazetesi (Horizon Gazette): every morning a small newspaper about yesterday, with an archive in the Guide.
- Follow a citizen: tap someone walking to see their name, job and what they are doing.
- Orders from neighbour cities: accept a batch of goods, let your chains fill it before the deadline and earn a bonus (the third one brings the Friendship Gate).
- Beautiful streets: a straight road with lamps, a bench and greenery on its sides gets a name, more happiness and tourists.
- A new continent: at the last stage, sail on and found a new city. Every voyage adds +5% income in every city and +1,000 starting gold (up to 5), and unlocks the Founder's Monument.
- Guide extras: discovery rewards, a card for every building, and city records.
- Mission Go buttons: tap Go next to a mission and the Build menu opens on the right building.
- Build menu search (Turkish or English names), favourites with a star, and the last 8 buildings you placed.
- Buildings that face the street: doors turn to the nearest road, side-by-side townhouses and apartments join into rows, and a row on a corner gets a corner shop.
- Shops with their own awning colours, neon strips at night, and café tables with people on fine days.
- Wet asphalt and puddles after rain, autumn leaves at the kerb.
- Waterfront buildings: the Yalı, Fisher's Hut, Seaside Café and Small Shipyard (one more ship for voyages).
- A bench and a street lamp can share one tile and stand side by side (`G.pairable`, `st.subAt` in game.js).
- A bench or a street lamp can also stand on a street's pavement (road, avenue, cobble, traffic lights): it is the road tile's sub, on the kerb nearest to the tap (`G.kerbPick`, saved as `b.ks`), drawn by `roadKerb` in render.js. One per street tile, or a lamp and a bench side by side on the same kerb (the second is sub 2, `st.sub2At` / `G.sub2At`); none on a junction with no free kerb; the bulldozer takes it before the street, and removing the street takes it too. It counts for beautiful streets.
- Bridges are painted in a straight line (the drag keeps the first axis, `paintTo` in main.js); bends and junctions on a bridge join their neighbours with sloped arms.
- Parking lots next to each other join into one lot with a low fence on the outer sides; sides that touch a road stay open as the way in.
- Radio Station (Services): music and news for the homes around it; homes ask for one ("We can't watch TV at home…").
- On a tile with a lamp and a bench, a tap opens the one under the finger, and the info panel has a row to open the other.
- Fire trucks drive from their station straight to a wildfire (no road needed) and spray it from close by; car headlights stay with cars on bridges.
- Traffic that queues instead of overlapping: each car looks along its real heading and stops behind whatever is in its path; the middle of a junction is used by one flow at a time; new cars start out of sight (or fade in), extra or gridlocked ones leave out of sight (or fade out).
- A Widgets button on the title menu (and in Settings) shows the four widgets with previews and how to add them.
- Wildfires can be put out by tapping them (volunteers for a little gold); a fire station nearby still does it for free.
- Economy shows which services are missing behind a (!), with Go buttons. Finished missions and achievements fold into a Completed list.
- Earnings while away: 15% of income (25% with Night Shift), slowing down after the first hour; up to 3 h (Founder Pack: 8 h, +50%).

**Stories and surprises**
- 5 characters with a story in 18 chapters.
- Daily and weekly tasks on the real calendar (new daily tasks at local midnight, weekly on Monday, with a countdown). Yesterday's task kinds are skipped when there are others to pick from.
- 9 neighbourhood sets that pay off when the right buildings stand together.
- Bottle letters, treasure chests and shooting-star wishes.
- A Memories journal that records your city's life.

**Play your way**
- Free play plus 7 scenarios: Island City, Forest Village, Drought, Tourist Paradise, Snowy Fjord, Archipelago and Desert Oasis.
- A weekly challenge: the same island for everyone, a goal and a day limit; winning adds a cup to every city.
- Home and Lock Screen widgets:
  - **Postcard**: a real picture of your city.
  - **My City**: stats and your current goal.
  - **Today**: daily tasks and your streak.
  - **Lock Screen**: your streak and stage at a glance.
- Optional in-app purchases: gold packs and a one-time Founder Pack. Payment runs through StoreKit.

## Screenshots

| | | |
|:-:|:-:|:-:|
| <img src=".github/media/01-city.jpg" width="260" alt="The city"> | <img src=".github/media/02-build.jpg" width="260" alt="Build sheet"> | <img src=".github/media/03-night.jpg" width="260" alt="Night and festival"> |
| <img src=".github/media/04-winter.jpg" width="260" alt="Winter"> | <img src=".github/media/05-economy.jpg" width="260" alt="Economy"> | <img src=".github/media/06-coast.jpg" width="260" alt="Coast"> |
| <img src=".github/media/07-surprises.jpg" width="260" alt="Surprises"> | <img src=".github/media/08-widgets.jpg" width="260" alt="Widgets"> | <img src=".github/media/09-offline.jpg" width="260" alt="Offline"> |

The full-size App Store sets are in [`appstore/screenshots/en-US`](appstore/screenshots/en-US) and [`appstore/screenshots/tr`](appstore/screenshots/tr). The set to upload is the full-bleed "in-game" one (no phone frame, ten scenes) in [`appstore/screenshots/ingame`](appstore/screenshots/ingame); the framed sets are older and still say "no ads".

## How it is built

```
┌───────────────────────────── iOS app (SwiftUI) ─────────────────────────────┐
│  WKWebView ──loads──▶ web/  (HTML5 canvas engine, plain JS, global LH)       │
│      ▲  │                                                                    │
│      │  └─ postMessage: save · meta · haptic · snap · iap.*                  │
│      └──── injected saves, deep links, StoreKit results                      │
│  GameBridge  ─ save files per scenario (Application Support)                 │
│              ─ App Group ──▶ WidgetKit extension (4 widgets)                 │
│  IAPStore    ─ StoreKit 2: gold packs + Founder Pack                         │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Engine:** a hand-written isometric renderer on Canvas 2D. It sorts everything by depth, draws all art procedurally with no sprite sheets, generates terrain endlessly and simulates traffic on lane curves.
- **No dependencies:** no frameworks, no build step and no network calls in the game itself.
- **Audio:** music, ambience and sound effects are synthesized live with WebAudio.
- **Privacy:** saves stay on the device and nothing is collected. See the [privacy policy](docs/privacy.html).

## Project layout

| Folder | What is inside |
|---|---|
| [`web/`](web) | The game: engine, simulation, UI, art, audio, Turkish and English text |
| [`ios/`](ios) | Xcode project: the SwiftUI shell, the widget extension, privacy manifests and the StoreKit test config |
| [`appstore/`](appstore) | Release guide, metadata, screenshots, artwork and the tools that build the screenshots |
| [`docs/`](docs) | Support and privacy pages, ready for GitHub Pages |

## Getting started

- **Browser:** open `web/index.html`.
  - `?autostart&new` starts a fresh city right away.
  - `?iapdemo` fakes the shop for testing.
- **iPhone:** open `ios/LittleHorizon.xcodeproj` in Xcode, set your Team under *Signing & Capabilities* and press **Run**. The shared scheme uses `ios/LittleHorizon.storekit`, so purchases can be tested without real payment.

## Developer notes

### Run
- **iOS:** open `ios/LittleHorizon.xcodeproj` in Xcode, pick a simulator or your iPhone (set your Team under Signing), press Run.
- **Browser (quick iteration):** open `web/index.html` directly. `?autostart` skips the menu, `?autostart&new` starts a fresh city.

### Structure
| File | Role |
|---|---|
| `web/js/data.js` | 60 buildings in 8 categories, 7 stages (population gates), 46 stage-filtered missions, 36 achievements, 8 events |
| `web/js/horizon.js` | v5 long game (loaded after art.js, draws with `LH.ART_KIT`): two stages after Metropolis (Megakent / Megacity, Ufuk Şehri / Horizon City), 14 buildings and 2 landmarks for them, research tiers 2–3 (15 techs gated by stage), tougher stage gates (each stage needs its landmark and some research), city-level goals, late achievements and story chapters |
| `web/js/extras.js` | v2 content (loaded after data.js): 4 landmarks, production chains + trade port, mountain/winter buildings, terraform tools, seasons, tourism, citizen requests, story (5 characters, 18 chapters), daily/weekly tasks, 5 scenarios, 10 researches, calm events |
| `web/js/about.js` | About page content and release links: developer, contact, GitHub/LinkedIn, privacy & support URLs, `appStoreId` (fill in after launch). The About sheet itself is `RENDERERS.about` in ui.js |
| `web/js/town.js` | v3 town life (loaded after extras.js): 9 neighbourhood sets (bonus when the right buildings stand close together), map surprises (shells, bottle letters, kittens, chests…), festivals, daily market demand, shooting-star wishes, the city's Memories journal, plus the missions and achievements for them. The logic is in game.js (`computeSets`, `startFestival`, `market`, `updateFinds`, `log`); the visuals are in render.js (finds, balloons, shooting star, winter chimney smoke, night water stars) |
| `web/js/weather.js` | Weather types (clear, cloudy, rain, thunderstorm, fog, snow, blizzard), their small effects and per-season odds. `updateWeather()` in game.js picks a new sky every few in-game hours and builds/melts the snow cover `st.snow` (0–1). render.js tints ground, roofs, roads and pines by that cover and draws rain with splashes, lightning (plus `LH.audio.thunder`), fog banks, drifting cloud shadows and snow or blizzard |
| `web/js/city2.js` | v7 city (loaded after life.js): zoo, aquarium and amusement park, building paint (`b.paint`, saved as the 9th field of each building), municipal policies (`st.x.pol`, effects through `G.hooks.fx` / `hap`, cost through `G.hooks.upk`), neighbourhoods (`st.x.dist`, named 12×12 territories) |
| `web/js/roads.js` | v7 roads (loaded after city2.js): avenue, intercity road, roundabout, traffic lights, tunnel (`onRock`), railway and level crossing (`rail` flag), watermill; the rail network (`LH.rail.network`) and the traffic model (`LH.traffic`). Drawing is in render.js. Rivers are in world.js and only on cities started from v7 (`st.rivers`) |
| `web/js/guide.js` | "How to play" sheet (`RENDERERS.guide`, chapters in `LH.GUIDE`; opened from `#mGuide` on the menu and the Settings row). Lists come from `LH.STAGES`, `LH.GOODS` + `goods`/`proc` defs, `LH.SETS`, `LH.BIOMES` and `LH.SCENARIOS` |
| `web/js/places.js` | v8 places (loaded after roads.js): gardens, fields and small decor, quarry (`onStone`), marble works, dairy, creamery, apiary (`goods.fn`, honey `sell`), bank and stock exchange (income through `G.hooks.inc`), golf course (Golf Club set), animal shelter (`st.x.cats`), Tree of Life landmark |
| `web/js/news.js` | Loaded after places.js: the weather forecast sheet (`G.forecast()`, weather queue `st.wq` in game.js), Ufuk Gazetesi (`st.x.news`, built in the day hook from the journal and stat deltas in `st.x.snap`), following a citizen (`R.follow`, `R.walkerAt`, `#followCard`), and Guide extras (discovery milestones `st.x.albMs`, building cards, newspaper archive and records `st.x.rec` as `UI.albumTabs`) |
| `web/js/trade.js` | Loaded after news.js: orders from neighbour cities (`st.x.ord`, shown through `UI.prodExtra` in Economy → Production), beautiful streets (straight road runs of 5+ tiles with lamps, a bench and greenery; `R.streetLabels`, `G.hooks.hap` / `fx`), and the new continent (`meta.legacy`, `meta.pendName`, `UI.heroFinal`), plus the Friendship Gate and Founder's Monument decorations |
| `web/js/coast.js` | Loaded after trade.js: waterfront buildings in the Waterfront tab (`needWater`): Yalı, Fisher's Hut (fish), Small Shipyard (wraps `LH.life.fleet` for one more ship) and Seaside Café |
| `web/js/radio.js` | Loaded after coast.js: the Radio Station (services, `svc: 'radio'`) with its citizen request, and the info-panel row that opens the other item on a shared lamp/bench tile |
| `web/js/widgets.js` | Loaded after radio.js: the Widgets sheet (title menu button `#mWidgets` and a Settings row) with previews of Postcard, My City, Today and the Lock Screen widget, and how to add them |
| `web/js/life.js` | v6 town life (loaded after ui.js): two-way events with a price on every choice, voyages from a pier to three islands (real time, souvenir decorations), a changing story line in the info panel of homes and workplaces, 12 city badges flown as flags at the city hall, seasonal dressing (snowmen and lit firs, window flowers, parasols, pumpkins, drifting petals and leaves), three maps (Snowy Fjord, Archipelago, Desert Oasis), the weekly challenge (same seed for everyone, a day limit, a cup decoration for all cities) and the Coast / Winter Tale / Supporter one-time purchases. State is `st.x` in the save; extension points are `G.hooks`, `UI.infoHooks`, `UI.storeExtra`, `R.extraParts`, `R.extraBoats` |
| `web/js/store.js` | In-app purchases (`LH.iap`): 4 gold packs `lh.gold.*` and the non-consumable `lh.founder`. Credits only shell-verified transactions, de-duplicates by transaction id in the meta file, keeps gold in `meta.iap.bank` until a city is open. `?iapdemo` fakes a store in the browser. The native side is `IAPStore` (StoreKit 2) in GameView.swift; `ios/LittleHorizon.storekit` is the local test config used by the shared scheme |
| `web/js/zart3.js` | Loaded after coast.js: richer art for 21 buildings (stock exchange, crystal dome, stadiums, funpark coaster, warehouse, turbines, quarry, airport, castle, city gate, trade port cranes, shipyard, ferris wheel, observatory, bus stop, treatment plant, fire station, dam, statue, clock tower). Each `swap(n, id, fn)` replaces `LH.ART[id]`; the extra part kinds (`xdome`, `xstand`, `xclock` …) are in render.js. |
| `web/js/zprop3.js` | Loaded last: UI polish wrapped around existing sheets: research icons and progress rings, badge medals, memories by day, two-line set names, drawn scenario covers, land and tree cards, voyage routes, event-type cards, welcome-back card, save-slot stage rings, the new-continent drawing. |
| `web/js/zart4.js` | Loaded after zart3.js: richer art for 16 more buildings (luxury tower, office, mall, cinema, hospital, hotel, fuel station, metro, train station, lighthouse, aqueduct, Tree of Life, spaceport, cable car, aquarium, water tower), same `swap(n, id, fn)` pattern; part kinds `xvault`, `xlife`, `xgantry`, `xcable` … are in render.js. Thin tall boxes that are not chimneys carry `nocap: 1`. |
| `web/js/zart5.js` | Loaded after radio.js (it wraps radio.js's radio station art): richer art for 22 more buildings (high-rise estate, vertical forest, sky needle, balloon port, carousel, gazebo, pier, water pump, radio house, recycling, sawmill, sports centre, supermarket, corner grocer, police, clinic, well, bank, cannery, ferry quay, ice rink, golf). `swap(id, fn)` hands each new art function the old one; part kinds `xcarousel`, `xballoon`, `xmast`, `xferry`, `xskaters` … are in render.js. |
| `web/js/zprop4.js` | Loaded after zprop3.js: repair button with a coin chip on fixable events, stage-up medal and stage road, album card scene, drawn forecast with a 48-hour strip, production chain belts, record icons. The first-steps hint bubble is CSS only. |
| `web/js/zprop5.js` | Loaded last: short big numbers (B/Mn/Mr/Tn, K/M/B/T), the menu continue card with a picture of the town, menu tile subtitles, net income pill, clock dial with the day, sheet title icons, settings city card and action tiles, store offline note and what each pack buys, build card shortfall and sizes, chip counts, save pictures, level steps on the info card, collect-all rewards, guide progress (chapters opened are kept in `state.x.gseen`), policy seats and the locked list. Styles are the round-5 block at the end of style.css. |
| `web/js/i18n.js` | Turkish / English strings (auto-detected, switchable in Settings and on the menu) |
| `web/js/world.js` | Endless procedural terrain: 12×12 territories; sea to the east, hills west, forest north, lakes south |
| `web/js/art.js` | Procedural building art per level (every upgrade changes the look) |
| `web/js/render.js` | Isometric renderer: day/night tint, lit windows, street lamps, cars, walkers, boats, birds, clouds, rain, fireworks, smoke; card thumbnails. Street facing: `faceInfo` finds the road side of a home or shop and `xformParts` mirrors simple art so the door faces it, joins townhouse/apartment rows and adds corner shops; also shop awning colours and neon (`AWN`, `NEON`), café sitters (`cafeLife`), and wet roads, puddles and autumn leaves (`WET`) |
| `web/js/game.js` | Simulation: power/water, jobs, per-home happiness, taxes, events, missions, saving, offline earnings |
| `web/js/ui.js` | HUD, Build sheet, placement bar, info panel, missions/achievements, economy, land, views, settings |
| `web/js/audio.js` | Synthesized music, ambience (birds, crickets, rain) and effects via WebAudio |
| `ios/LittleHorizon/GameView.swift` | WKWebView host, one save file per scenario plus a meta file (Application Support), widget data via App Group, haptics bridge |
| `ios/LittleHorizonWidget/` | WidgetKit extension with 4 widgets: **Postcard** (small/medium/large, a real picture of the player's city), **My City** (small/medium stats + goal), **Today** (small/medium daily tasks, streak, market) and **Lock Screen** (circular streak ring, rectangular stage/goal, inline). `preview-*.jpg` are widget-gallery pictures of the title-screen demo city |
| `web/img/wordmark.png` | Menu logo (Gemini artwork with the cream background keyed out) |

### Pacing
- **Growing prices:** `G.costOf(def)` makes every copy after the third 6% dearer (decor and nature 2.5%). Small items, roads, landmarks and reward unlocks keep their price. The paid price is stored per building (`b.paid`) for refunds.
- **Income:** shops, industry and exports pay 60% of their listed `inc` (`ECO` in `step()`), so buildings pay back slower and the city grows steadily instead of exploding. On top of that `INC_K` (0.65) scales every income stream (taxes, shops, industry, exports, tourism) but not upkeep; with it the bot reaches Village at minute 11 instead of 7 and earns about half as much per minute at minute 40.
- **City level:** `G.addXP` (building, upgrades, goals, research, festivals, finds, requests, promotions). Each level pays gold; every 5 levels give +2% all income, every 10 levels +1 happiness (`G.levelPerks`). The level shows in the ring of the goal card and in the hero card of the Missions sheet.
- **Fonts:** SF Pro Rounded (system) for the interface, Fraunces for titles and story text. Fraunces is bundled as `web/fonts/fraunces.woff2` (63 KB: Latin and Turkish, weights 400–700, soft style baked in) under the SIL Open Font License (`web/fonts/OFL.txt`).
- **Happiness lookup:** `step()` buckets happiness, pollution and shop sources into 8×8 cells (`sourceGrid`), so each home only checks the sources that can reach it. Same result as the full scan, about 6× faster in an 8,000-building city.
- **Thumbnails** (`R.thumb`) redraw smaller if tall art reaches the top edge, so no build card is cut off.
- **Measured pace** with a greedy headless bot that plays at 1× and acts every 3 s. Sim minutes before → after v5: Village 2→6, Town 11→25, City 24→79, Metropolis 35→147, Megacity –→173, Horizon City –→284, all research 95→453. A real player is several times slower. 100k residents and level 50+ stay as long-term goals.

### Goals UI
- One **goal card** at the top (`#goalCard`) replaces the old stage and mission chips. It shows the city level in an XP ring, the stage, the current mission with its bar and the unclaimed count. When the next stage is ready it turns green and promotes on tap; otherwise it opens the Missions sheet.
- The Missions sheet opens with a **hero card** (level, stage, what the next stage needs, the promote button; compact on the Daily and Achievements tabs), then three tabs: Missions, Daily, Achievements.
- The **Guide album** (collection, sets, badges, memories) is its own sheet (`RENDERERS.album`) behind the Guide button in the bottom bar.

### Saving
Autosaves every 15 s, on every claim/promotion and when the app goes to background. Each scenario is a slot: `main` → `Application Support/littlehorizon-save.json`, others → `littlehorizon-save-<slot>.json`; `littlehorizon-meta.json` keeps the last slot and finished scenarios. The shell injects `window.__LH_SAVES__`, `__LH_SAVE__` (main) and `__LH_META__` at launch; `localStorage` (`littlehorizon.save.v1[.<slot>]`) is the browser fallback. Every save carries a `widget` summary that the app writes to the App Group `group.com.littlehorizon.game` for the home-screen widget.

#### Widgets
- The `widget` block of each save also carries the current goal, daily tasks, streak, market, festival and last memory (`LH.widgetExtra` in ui.js).
- When the app leaves the foreground, `flushSave()` also calls `LH.widgetSnap()`. That uses `LH.render.snapshot(w, h)` to render the built-up area offscreen, with no HUD, selection or tags, and posts two JPEGs (`{type:'snap'}`). The app writes them to the App Group as `postcard-wide.jpg` and `postcard-square.jpg`, then reloads the widgets.
- Widget taps open `littlehorizon://city|daily|goal|economy|memories` (URL scheme in the app's Info.plist). `GameBridge.open` retries until the page is ready, and `UI.deepLink` keeps the link in `window.__LH_LINK__` until a city is open.

### Tests
Headless playwright scripts live outside the repo (session scratchpad). In tests, stub `LH.ui.storyDialog = () => {}` before starting a game: the story dialog is modal and blocks taps.

### App Store release
- `appstore/APP_STORE_CONNECT.md`: the step-by-step release guide (Turkish). It covers every App Store Connect field, the age-rating and privacy answers, review notes and the TestFlight checklist.
- `appstore/metadata/<tr|en-US>/`: name, subtitle, keywords, description, promotional text, release notes and URLs (all checked against Apple's length limits).
- `appstore/screenshots/<tr|en-US>/`: nine 6.9" screenshots (1320×2868) taken from the real game. Regenerate them with `cd appstore/tools && npm i && npm run capture`, then `./make-widget-shots.sh` (renders the real widget views in a simulator), then `npm run compose`. Optional Gemini backgrounds go in `appstore/art/bg-NN.png`.
- `appstore/screenshots/ingame/<tr|en-US>/`: ten full-bleed 1320×2868 screenshots, the game edge to edge with a Fraunces caption on top (city, build, mayor/election, building levels, night, economy, goals, coast, winter, widgets). Regenerate with `node appstore/tools/ingame.js` (`capture` or `compose` alone, an optional scene list like `03,05` or `mayor,goals`). The world comes from a fixed seed (`SEED`, default 2026) so the framing stays the same; widgets come from the `make-widget-shots.sh` renders. The raw captures (`ingame/raw/`) are not committed.
- `appstore/GEMINI_PROMPTS.md`: prompts for screenshot backgrounds, In-App Event cards and promo/social images.
- `docs/`: support and privacy pages for GitHub Pages (`/docs` folder).
- `ios/scripts/configure.sh <TEAM_ID> [bundle.id]` sets the signing team and, if given, a new bundle id, widget id and App Group everywhere. `ios/scripts/archive.sh [upload] [--bump]` archives and either exports or uploads the build.
- Release settings: iPhone only, `ITSAppUsesNonExemptEncryption = NO`, `PrivacyInfo.xcprivacy` in the app and the widget (UserDefaults reason `1C8F.1`, no tracking, no collected data), and the web inspector is on in Debug builds only.

## License

© 2026 Kerem Durmuş. All rights reserved. This repository is private and the code is not licensed for reuse.
