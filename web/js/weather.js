/* Little Horizon — weather: what the sky can do in each season and what it changes.
   The weather is picked in game.js (updateWeather, snow cover in st.snow) and drawn in render.js. */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });

  // grey: how overcast the light gets · rain/snow: precipitation strength · fx: same keys as events
  LH.WEATHER = {
    clear: { e: '☀️', ne: '🌙', name: N('Clear', 'Açık'), fx: {} },
    cloudy: { e: '☁️', grey: 0.5, clouds: 1, name: N('Cloudy', 'Bulutlu'), fx: {} },
    rain: { e: '🌧️', grey: 1.2, rain: 1, clouds: 1, name: N('Rain', 'Yağmur'), fx: { rain: 1, farm: 1.1, happy: -1, beach: 0.8 },
      tip: N('Farms +10%, beaches −20%', 'Çiftlikler +%10, plajlar −%20') },
    storm: { e: '⛈️', grey: 1.7, rain: 1.7, storm: 1, clouds: 1, name: N('Thunderstorm', 'Gök gürültülü fırtına'), fx: { rain: 1, happy: -2, beach: 0.6, tour: 0.9 },
      tip: N('−2 happiness, beaches −40%', '−2 mutluluk, plajlar −%40') },
    fog: { e: '🌫️', grey: 0.4, fog: 1, name: N('Fog', 'Sis'), fx: {} },
    snow: { e: '🌨️', grey: 0.4, snow: 1, name: N('Snow', 'Kar'), fx: { happy: 1 }, tip: N('Snow settles on the town · +1 happiness', 'Kar yerleri beyazlatıyor · +1 mutluluk') },
    blizzard: { e: '❄️', grey: 0.9, snow: 2.2, name: N('Blizzard', 'Tipi'), fx: { happy: -2, tour: 0.8 }, tip: N('−2 happiness, tourists −20%', '−2 mutluluk, turistler −%20') },
  };
  // chance of each weather per season: spring, summer, autumn, winter
  LH.WEATHER_ODDS = [
    { clear: 45, cloudy: 20, rain: 25, storm: 4, fog: 6 },
    { clear: 62, cloudy: 12, rain: 10, storm: 13, fog: 3 },
    { clear: 30, cloudy: 24, rain: 28, storm: 6, fog: 12 },
    { clear: 28, cloudy: 18, snow: 40, blizzard: 8, fog: 6 },
  ];

  LH.addStrings('en', { wxNow: 'Weather', wxStart: '{w} started' });
  LH.addStrings('tr', { wxNow: 'Hava', wxStart: '{w} başladı' });
})();
