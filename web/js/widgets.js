/* Little Horizon — widgets.js. Loaded after radio.js, before guide.js.
 * A small "Widgets" button on the title menu (and a row in Settings) opens a sheet that shows the
 * home and lock screen widgets with little previews and how to add them. */
(function () {
  const LH = window.LH, UI = LH.ui, t = LH.t;
  const fmt = (n) => LH.fmt(n);
  const N = (en, tr) => ({ en, tr });

  LH.addStrings('en', {
    widgetsT: 'Widgets', widgetsSub: 'Your city on the Home and Lock Screen',
    wgIntro: 'Your city keeps you company on the Home Screen and the Lock Screen. A widget shows the city as you left it; tap it to jump back in.',
    wgPost: 'Postcard', wgPostD: 'A real picture of your city, with lights at night and snow in winter.',
    wgCity: 'My City', wgCityD: 'Population, gold, happiness and your next goal.',
    wgToday: 'Today', wgTodayD: 'Daily tasks, your streak and today\'s market.',
    wgLock: 'Lock Screen', wgLockD: 'Your streak, stage and goal next to the clock.',
    wgS: 'Small', wgM: 'Medium', wgL: 'Large',
    wgHow: 'How to add one', wgHome: 'Home Screen', wgLockS: 'Lock Screen',
    wgH1: 'Touch and hold an empty spot until the apps jiggle.', wgH2: 'Tap Edit at the top left (or +), then Add Widget.', wgH3: 'Find Little Horizon, pick a widget, swipe for a size and tap Add Widget.',
    wgL1: 'Touch and hold the Lock Screen, then tap Customize.', wgL2: 'Choose Lock Screen and tap the area under the clock.', wgL3: 'Pick Little Horizon from the list.',
    wgStreak: 'day streak', wgTasks: 'tasks',
  });
  LH.addStrings('tr', {
    widgetsT: 'Widget\'lar', widgetsSub: 'Şehrin ana ekranda ve kilit ekranında',
    wgIntro: 'Şehrin ana ekranda ve kilit ekranında da seninle. Widget şehri bıraktığın gibi gösterir; dokununca oyun açılır.',
    wgPost: 'Kartpostal', wgPostD: 'Şehrinin gerçek bir resmi; gece ışıklarıyla, kışın karıyla.',
    wgCity: 'Şehrim', wgCityD: 'Nüfus, altın, mutluluk ve sıradaki hedef.',
    wgToday: 'Bugün', wgTodayD: 'Günlük görevler, serin ve bugünün pazarı.',
    wgLock: 'Kilit Ekranı', wgLockD: 'Serin, aşaman ve hedefin saatin yanında.',
    wgS: 'Küçük', wgM: 'Orta', wgL: 'Büyük',
    wgHow: 'Nasıl eklenir', wgHome: 'Ana ekran', wgLockS: 'Kilit ekranı',
    wgH1: 'Boş bir yere simgeler sallanana kadar basılı tut.', wgH2: 'Sol üstteki Düzenle\'ye (ya da +) dokun, Widget Ekle\'yi seç.', wgH3: 'Little Horizon\'u bul, bir widget seç, boyut için kaydır ve Widget Ekle\'ye dokun.',
    wgL1: 'Kilit ekranına basılı tut, Özelleştir\'e dokun.', wgL2: 'Kilit Ekranı\'nı seç, saatin altındaki alana dokun.', wgL3: 'Listeden Little Horizon\'u seç.',
    wgStreak: 'gün seri', wgTasks: 'görev',
  });

  let shot = null, shotKey = '';
  UI.RENDERERS.widgets = function (body) {
    const s = LH.state, ic = (n) => `<i class="ic">${LH.ui.icon ? LH.ui.icon(n) : ''}</i>`;
    // the postcard preview is a real picture of the city behind the menu (or the one being played)
    const key = s ? s.blist.length + ':' + Math.round(s.time / 30) : '';
    if (s && key !== shotKey && LH.render.snapshot) { shot = LH.render.snapshot(300, 180, 1.5); shotKey = key; }
    const pop = s ? Math.floor(s.pop) : 1240, gold = s ? Math.floor(s.gold) : 8600, hap = s ? Math.round(s.happy) : 82;
    const streak = (s && s.daily && s.daily.streak) || 3;
    const stage = s ? LH.L(LH.STAGES[s.stage].name) : '';
    const sizes = (...k) => `<span class="wg-sz">${k.map((x) => t(x)).join(' · ')}</span>`;
    body.innerHTML = `<div class="sh-head"><h2>${t('widgetsT')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <p class="wg-intro">${t('wgIntro')}</p>
      <div class="wg-grid">
        <div class="wg-card"><div class="wg-prev wg-post">${shot ? `<img alt="" src="${shot}">` : ''}</div><b>${t('wgPost')}</b>${sizes('wgS', 'wgM', 'wgL')}<small>${t('wgPostD')}</small></div>
        <div class="wg-card"><div class="wg-prev wg-city"><span class="wg-k">👥 ${fmt(pop)}</span><span class="wg-k">🪙 ${fmt(gold)}</span><span class="wg-k">🙂 ${hap}%</span><span class="wg-bar"><i style="width:62%"></i></span></div><b>${t('wgCity')}</b>${sizes('wgS', 'wgM')}<small>${t('wgCityD')}</small></div>
        <div class="wg-card"><div class="wg-prev wg-today"><span class="wg-fire">🔥 ${streak}</span><span class="wg-t on">✓</span><span class="wg-t on">✓</span><span class="wg-t">·</span></div><b>${t('wgToday')}</b>${sizes('wgS', 'wgM')}<small>${t('wgTodayD')}</small></div>
        <div class="wg-card"><div class="wg-prev wg-lock"><span class="wg-ring">${streak}</span><span class="wg-rect"><b>${stage || 'Little Horizon'}</b><i></i></span></div><b>${t('wgLock')}</b><small>${t('wgLockD')}</small></div>
      </div>
      <div class="group wg-how"><h3>${t('wgHow')}</h3>
        <p class="wg-h">${t('wgHome')}</p><ol><li>${t('wgH1')}</li><li>${t('wgH2')}</li><li>${t('wgH3')}</li></ol>
        <p class="wg-h">${t('wgLockS')}</p><ol><li>${t('wgL1')}</li><li>${t('wgL2')}</li><li>${t('wgL3')}</li></ol>
      </div>`;
    body.querySelector('[data-x]').onclick = () => UI.closeSheet();
  };
  const btn = document.getElementById('mWidgets');
  if (btn) btn.onclick = () => { if (LH.audio) LH.audio.sfx('tap'); UI.openSheet('widgets'); };
})();
