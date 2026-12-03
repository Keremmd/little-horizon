/* Little Horizon — "About" page content and store links.
   Everything a release needs to change lives here: developer, contact, links and the App Store id. */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });

  LH.ABOUT = {
    dev: 'Kerem Durmuş',
    initials: 'KD',
    email: 'kerem2804.kd@gmail.com',
    links: [],
    // hosted from /docs (GitHub Pages); see appstore/APP_STORE_CONNECT.md
    privacyUrl: 'https://keremmd.github.io/little-horizon/privacy.html',
    supportUrl: 'https://keremmd.github.io/little-horizon/',
    // fill in after the app is created in App Store Connect (the number in apps.apple.com/app/id…)
    appStoreId: '',
    year: 2026,
    game: N(
      'Little Horizon is a cozy isometric city builder. Lay roads, raise homes and shops, grow from a hamlet into a metropolis and watch your town live through four seasons, day and night. No timers to chase, no ads, no account — just your own little horizon, even offline.',
      'Little Horizon, sıcacık bir izometrik şehir kurma oyunu. Yolları çiz, evleri ve dükkanları yükselt, küçük bir mezradan metropole büyü; şehrinin dört mevsimi, gecesi ve gündüzüyle yaşamasını izle. Kovalanacak sayaçlar yok, reklam yok, hesap yok — sadece senin küçük ufkun, internetsiz bile.'
    ),
  };

  LH.addStrings('en', {
    about: 'About', aboutGame: 'The game', aboutDev: 'The developer', version: 'Version {v}',
    pNoAds: 'No ads', pNoData: 'No data collected', pOffline: 'Works offline', pMusic: 'Own music',
    rateGame: 'Rate Little Horizon', writeMe: 'Write to me', privacyPolicy: 'Privacy policy', support: 'Support',
    privacyNote: 'Little Horizon collects no personal data. Your city is saved only on this device.',
    madeWith: 'All music and sounds are generated inside the game.', thanks: 'Thank you for playing ♥',
  });
  LH.addStrings('tr', {
    about: 'Hakkında', aboutGame: 'Oyun', aboutDev: 'Geliştirici', version: 'Sürüm {v}',
    pNoAds: 'Reklam yok', pNoData: 'Veri toplanmaz', pOffline: 'İnternetsiz çalışır', pMusic: 'Kendi müziği',
    rateGame: 'Little Horizon’u değerlendir', writeMe: 'Bana yaz', privacyPolicy: 'Gizlilik politikası', support: 'Destek',
    privacyNote: 'Little Horizon hiçbir kişisel veri toplamaz. Şehrin yalnızca bu cihazda saklanır.',
    madeWith: 'Tüm müzik ve sesler oyunun içinde üretilir.', thanks: 'Oynadığın için teşekkürler ♥',
  });
})();
