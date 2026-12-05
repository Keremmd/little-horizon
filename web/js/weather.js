/* Little Horizon — weather: what the sky can do in each season and what it changes.
   The weather is picked in game.js (updateWeather, snow cover in st.snow) and drawn in render.js. */
(function () {
  const LH = window.LH;
  const N = (en, tr) => ({ en, tr });

  // grey: how overcast the light gets · rain/snow: precipitation strength · fx: same keys as events
  LH.WEATHER = {
    clear: { e: '☀️', ne: '🌙', name: N('Clear', 'Açık'), fx: {} },
    cloudy: { e: '☁️', grey: 0.5, clouds: 1, name: N('Cloudy', 'Bulutlu'), fx: {} },
    fog: { e: '🌫️', grey: 0.4, fog: 1, name: N('Fog', 'Sis'), fx: {} },
    snow: { e: '🌨️', grey: 0.4, snow: 1, name: N('Snow', 'Kar'), fx: { happy: 1 }, tip: N('Snow settles on the town · +1 happiness', 'Kar yerleri beyazlatıyor · +1 mutluluk') },
    blizzard: { e: '❄️', grey: 0.9, snow: 2.2, name: N('Blizzard', 'Tipi'), fx: { happy: -2, tour: 0.8 }, tip: N('−2 happiness, tourists −20%', '−2 mutluluk, turistler −%20') },
  };
  // chance of each weather per season: spring, summer, autumn, winter (no rain: it was taken out of the game)
  LH.WEATHER_ODDS = [
    { clear: 60, cloudy: 30, fog: 10 },
    { clear: 78, cloudy: 18, fog: 4 },
    { clear: 44, cloudy: 38, fog: 18 },
    { clear: 28, cloudy: 18, snow: 40, blizzard: 8, fog: 6 },
  ];

  LH.addStrings('en', { wxNow: 'Weather', wxStart: '{w} started' });
  LH.addStrings('tr', { wxNow: 'Hava', wxStart: '{w} başladı' });
})();
