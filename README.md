# Little Horizon

Offline isometric city builder for iOS. The game is an HTML5 canvas engine (`web/`) bundled inside a native SwiftUI + WKWebView shell (`ios/`). No network is used at any point.

## Run
- **iOS:** open `ios/LittleHorizon.xcodeproj` in Xcode, pick a simulator or your iPhone (set your Team under Signing), press Run.
- **Browser (quick iteration):** open `web/index.html` directly. `?autostart` skips the menu, `?autostart&new` starts a fresh city.

## Structure
| File | Role |
|---|---|
| `web/js/data.js` | 60 buildings in 8 categories, 7 stages (population gates), 46 stage-filtered missions, 36 achievements, 8 events |
| `web/js/horizon.js` | v5 long game (loaded after art.js, draws with `LH.ART_KIT`): two stages after Metropolis (Megakent / Megacity, Ufuk Şehri / Horizon City), 14 buildings and 2 landmarks for them, research tiers 2–3 (15 techs gated by stage), tougher stage gates (each stage needs its landmark and some research), city-level goals, late achievements and story chapters |
| `web/js/extras.js` | v2 content (loaded after data.js): 4 landmarks, production chains + trade port, mountain/winter buildings, terraform tools, seasons, tourism, citizen requests, story (5 characters, 18 chapters), daily/weekly tasks, 5 scenarios, 10 researches, calm events |
| `web/js/about.js` | About page content and release links: developer, contact, GitHub/LinkedIn, privacy & support URLs, `appStoreId` (fill in after launch). The About sheet itself is `RENDERERS.about` in ui.js |
| `web/js/town.js` | v3 town life (loaded after extras.js): 9 neighbourhood sets (bonus when the right buildings stand close together), map surprises (shells, bottle letters, kittens, chests…), festivals, daily market demand, shooting-star wishes, the city's Memories journal, plus the missions and achievements for them. The logic is in game.js (`computeSets`, `startFestival`, `market`, `updateFinds`, `log`); the visuals are in render.js (finds, balloons, shooting star, winter chimney smoke, night water stars) |
| `web/js/weather.js` | Weather types (clear, cloudy, rain, thunderstorm, fog, snow, blizzard), their small effects and per-season odds. `updateWeather()` in game.js picks a new sky every few in-game hours and builds/melts the snow cover `st.snow` (0–1). render.js tints ground, roofs, roads and pines by that cover and draws rain with splashes, lightning (plus `LH.audio.thunder`), fog banks, drifting cloud shadows and snow or blizzard |
| `web/js/store.js` | In-app purchases (`LH.iap`): 4 gold packs `lh.gold.*` and the non-consumable `lh.founder`. Credits only shell-verified transactions, de-duplicates by transaction id in the meta file, keeps gold in `meta.iap.bank` until a city is open. `?iapdemo` fakes a store in the browser. The native side is `IAPStore` (StoreKit 2) in GameView.swift; `ios/LittleHorizon.storekit` is the local test config used by the shared scheme |
| `web/js/i18n.js` | Turkish / English strings (auto-detected, switchable in Settings and on the menu) |
| `web/js/world.js` | Endless procedural terrain: 12×12 territories; sea to the east, hills west, forest north, lakes south |
| `web/js/art.js` | Procedural building art per level (every upgrade changes the look) |
| `web/js/render.js` | Isometric renderer: day/night tint, lit windows, street lamps, cars, walkers, boats, birds, clouds, rain, fireworks, smoke; card thumbnails |
| `web/js/game.js` | Simulation: power/water, jobs, per-home happiness, taxes, events, missions, saving, offline earnings |
| `web/js/ui.js` | HUD, Build sheet, placement bar, info panel, missions/achievements, economy, land, views, settings |
| `web/js/audio.js` | Synthesized music, ambience (birds, crickets, rain) and effects via WebAudio |
| `ios/LittleHorizon/GameView.swift` | WKWebView host, one save file per scenario plus a meta file (Application Support), widget data via App Group, haptics bridge |
| `ios/LittleHorizonWidget/` | WidgetKit extension with 4 widgets: **Postcard** (small/medium/large, a real picture of the player's city), **My City** (small/medium stats + goal), **Today** (small/medium daily tasks, streak, market) and **Lock Screen** (circular streak ring, rectangular stage/goal, inline). `preview-*.jpg` are widget-gallery pictures of the title-screen demo city |
| `web/img/wordmark.png` | Menu logo (Gemini artwork with the cream background keyed out) |

## Pacing
- **Growing prices:** `G.costOf(def)` makes every copy after the third 6% dearer (decor and nature 2.5%). Small items, roads, landmarks and reward unlocks keep their price. The paid price is stored per building (`b.paid`) for refunds.
- **Income:** shops, industry and exports pay 60% of their listed `inc` (`ECO` in `step()`), so buildings pay back slower and the city grows steadily instead of exploding.
- **City level:** `G.addXP` (building, upgrades, goals, research, festivals, finds, requests, promotions). Each level pays gold; every 5 levels give +2% all income, every 10 levels +1 happiness (`G.levelPerks`). The level shows on the stage chip and at the top of the Missions sheet.
- **Measured pace** with a greedy headless bot that plays at 1× and acts every 3 s. Sim minutes before → after v5: Village 2→6, Town 11→25, City 24→79, Metropolis 35→147, Megacity –→173, Horizon City –→284, all research 95→453. A real player is several times slower. 100k residents and level 50+ stay as long-term goals.

## Saving
Autosaves every 15 s, on every claim/promotion and when the app goes to background. Each scenario is a slot: `main` → `Application Support/littlehorizon-save.json`, others → `littlehorizon-save-<slot>.json`; `littlehorizon-meta.json` keeps the last slot and finished scenarios. The shell injects `window.__LH_SAVES__`, `__LH_SAVE__` (main) and `__LH_META__` at launch; `localStorage` (`littlehorizon.save.v1[.<slot>]`) is the browser fallback. Every save carries a `widget` summary that the app writes to the App Group `group.com.littlehorizon.game` for the home-screen widget.

### Widgets
- The `widget` block of each save also carries the current goal, daily tasks, streak, market, festival and last memory (`LH.widgetExtra` in ui.js).
- When the app leaves the foreground, `flushSave()` also calls `LH.widgetSnap()`. That uses `LH.render.snapshot(w, h)` to render the built-up area offscreen, with no HUD, selection or tags, and posts two JPEGs (`{type:'snap'}`). The app writes them to the App Group as `postcard-wide.jpg` and `postcard-square.jpg`, then reloads the widgets.
- Widget taps open `littlehorizon://city|daily|goal|economy|memories` (URL scheme in the app's Info.plist). `GameBridge.open` retries until the page is ready, and `UI.deepLink` keeps the link in `window.__LH_LINK__` until a city is open.

## Tests
Headless playwright scripts live outside the repo (session scratchpad). In tests, stub `LH.ui.storyDialog = () => {}` before starting a game: the story dialog is modal and blocks taps.

## App Store release
- `appstore/APP_STORE_CONNECT.md`: the step-by-step release guide (Turkish). It covers every App Store Connect field, the age-rating and privacy answers, review notes and the TestFlight checklist.
- `appstore/metadata/<tr|en-US>/`: name, subtitle, keywords, description, promotional text, release notes and URLs (all checked against Apple's length limits).
- `appstore/screenshots/<tr|en-US>/`: nine 6.9" screenshots (1320×2868) taken from the real game. Regenerate them with `cd appstore/tools && npm i && npm run capture`, then `./make-widget-shots.sh` (renders the real widget views in a simulator), then `npm run compose`. Optional Gemini backgrounds go in `appstore/art/bg-NN.png`.
- `appstore/GEMINI_PROMPTS.md`: prompts for screenshot backgrounds, In-App Event cards and promo/social images.
- `docs/`: support and privacy pages for GitHub Pages (`/docs` folder).
- `ios/scripts/configure.sh <TEAM_ID> [bundle.id]` sets the signing team and, if given, a new bundle id, widget id and App Group everywhere. `ios/scripts/archive.sh [upload] [--bump]` archives and either exports or uploads the build.
- Release settings: iPhone only, `ITSAppUsesNonExemptEncryption = NO`, `PrivacyInfo.xcprivacy` in the app and the widget (UserDefaults reason `1C8F.1`, no tracking, no collected data), and the web inspector is on in Debug builds only.

