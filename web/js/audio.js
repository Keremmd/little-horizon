/* Little Horizon — fully synthesized, offline audio (music, ambience, effects) */
(function () {
  const LH = (window.LH = window.LH || {});
  let ac = null, master, musicG, sfxG, ambG, delay, noiseBuf;
  let musicVol = 0.55, sfxVol = 0.8;
  let nextBar = 0, bar = 0, schedTimer = null;
  let rainNode = null, night = false, rain = false;
  const A = (LH.audio = {});

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function init() {
    if (ac) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(master);
    musicG = ac.createGain(); musicG.gain.value = musicVol * 0.5;
    sfxG = ac.createGain(); sfxG.gain.value = sfxVol * 0.6; sfxG.connect(comp);
    ambG = ac.createGain(); ambG.gain.value = musicVol * 0.35; ambG.connect(comp);
    delay = ac.createDelay(1.5); delay.delayTime.value = 0.42;
    const fb = ac.createGain(); fb.gain.value = 0.32;
    const dl = ac.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 1800;
    delay.connect(dl); dl.connect(fb); fb.connect(delay);
    const wet = ac.createGain(); wet.gain.value = 0.35; dl.connect(wet); wet.connect(comp);
    musicG.connect(comp); musicG.connect(delay);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextBar = ac.currentTime + 0.3;
    schedTimer = setInterval(schedule, 200);
  }
  // iOS: play through the silent switch like the app does (Safari 16.4+ / WKWebView), and wake the
  // context inside a real gesture (touchend / click). After a call or the app going to the background
  // WebKit leaves the context 'interrupted', not 'suspended', so anything but 'running' is resumed.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
  let hidden = false;
  const wake = () => { if (ac && !hidden && ac.state !== 'running' && ac.state !== 'closed') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } };
  A.unlock = function () {
    const first = !ac;
    init();
    if (!ac) return;
    if (first) { // a silent one-sample buffer started inside the gesture unlocks output on older iOS
      try { const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0); } catch (e) { /* ignore */ }
    }
    wake();
  };
  A.suspend = function () { hidden = true; if (ac && ac.state === 'running') ac.suspend(); };
  A.resume = function () { hidden = false; wake(); };
  A.state = () => (ac ? ac.state : 'none');
  for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, () => A.unlock(), { capture: true, passive: true });
  A.setMusic = function (v) { musicVol = v; if (musicG) { musicG.gain.setTargetAtTime(v * 0.5, ac.currentTime, 0.2); ambG.gain.setTargetAtTime(v * 0.35, ac.currentTime, 0.2); } };
  A.setSfx = function (v) { sfxVol = v; if (sfxG) sfxG.gain.setTargetAtTime(v * 0.6, ac.currentTime, 0.05); };

  // ---- music ----------------------------------------------------------------
  const DAY = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]];
  const NIGHT = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]];
  const PENTA = [72, 74, 76, 79, 81, 84, 86];
  function pad(t, notes, dur) {
    notes.forEach((n, i) => {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'triangle'; o2.type = 'sine';
      o.frequency.value = mtof(n - 12); o2.frequency.value = mtof(n - 12) * 1.003;
      f.type = 'lowpass'; f.frequency.value = night ? 700 : 1100;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 1.4);
      g.gain.linearRampToValueAtTime(0.04, t + dur - 1);
      g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(musicG);
      o.start(t); o2.start(t); o.stop(t + dur + 0.8); o2.stop(t + dur + 0.8);
    });
  }
  function pluck(t, n, vol, dest) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o2.type = 'sine';
    o.frequency.value = mtof(n); o2.frequency.value = mtof(n) * 3.99;
    const g2 = ac.createGain(); g2.gain.value = 0.12;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.6);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest || musicG);
    o.start(t); o2.start(t); o.stop(t + 1.7); o2.stop(t + 1.7);
  }
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    while (nextBar < ac.currentTime + 1.0) {
      const prog = night ? NIGHT : DAY;
      const ch = prog[bar % 4];
      const len = 4.8;
      if (musicVol > 0) {
        pad(nextBar, ch, len);
        const steps = 8;
        for (let s = 0; s < steps; s++) {
          if (Math.random() < (night ? 0.22 : 0.36)) {
            const n = PENTA[Math.floor(Math.random() * PENTA.length)] - (night ? 12 : 0);
            pluck(nextBar + (s * len) / steps + Math.random() * 0.04, n, 0.05 + Math.random() * 0.03);
          }
        }
        if (bar % 2 === 0) pluck(nextBar, ch[0] - 24, 0.07);
      }
      // ambience
      if (!rain) {
        if (night) { for (let k = 0; k < 3; k++) cricket(nextBar + Math.random() * len); }
        else if (Math.random() < 0.6) bird(nextBar + Math.random() * len);
      }
      nextBar += len; bar++;
    }
  }
  function bird(t) {
    const n = 2 + Math.floor(Math.random() * 4), base = 2400 + Math.random() * 1600;
    for (let i = 0; i < n; i++) {
      const o = ac.createOscillator(), g = ac.createGain(), tt = t + i * 0.11;
      o.type = 'sine';
      o.frequency.setValueAtTime(base, tt); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.4), tt + 0.06);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.025, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.08);
      o.connect(g); g.connect(ambG); o.start(tt); o.stop(tt + 0.1);
    }
  }
  function cricket(t) {
    for (let i = 0; i < 4; i++) {
      const o = ac.createOscillator(), g = ac.createGain(), tt = t + i * 0.07;
      o.type = 'sine'; o.frequency.value = 4300 + Math.random() * 200;
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.012, tt + 0.01); g.gain.linearRampToValueAtTime(0, tt + 0.045);
      o.connect(g); g.connect(ambG); o.start(tt); o.stop(tt + 0.05);
    }
  }
  // distant thunder: low filtered noise that rolls in and fades
  A.thunder = function (delaySec) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime + (delaySec || 0);
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.5;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(70, t + 2.6);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.55, t + 0.08); g.gain.exponentialRampToValueAtTime(0.18, t + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + 3);
    src.connect(f); f.connect(g); g.connect(sfxG); src.start(t); src.stop(t + 3.1);
  };
  A.setEnv = function (isNight, isRain) {
    night = !!isNight;
    if (!ac) return;
    if (isRain && !rain) {
      rain = true;
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 0.4;
      const g = ac.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(0.18, ac.currentTime + 2);
      src.connect(f); f.connect(g); g.connect(ambG); src.start();
      rainNode = { src, g };
    } else if (!isRain && rain) {
      rain = false;
      if (rainNode) { const r = rainNode; r.g.gain.linearRampToValueAtTime(0, ac.currentTime + 2); setTimeout(() => r.src.stop(), 2200); rainNode = null; }
    }
  };

  // ---- effects -------------------------------------------------------------
  function tone(type, f0, f1, dur, vol, t0) {
    const t = ac.currentTime + (t0 || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, t0, q) {
    const t = ac.currentTime + (t0 || 0);
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = q || 0.8;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  A.sfx = function (name) {
    if (!ac || sfxVol <= 0 || ac.state !== 'running') return;
    switch (name) {
      case 'tap': tone('sine', 900, 700, 0.06, 0.12); break;
      case 'open': noise(0.18, 0.05, 1600, 0, 0.6); tone('sine', 520, 660, 0.12, 0.05); break;
      case 'close': noise(0.14, 0.04, 1100, 0, 0.6); break;
      case 'select': tone('triangle', 660, 0, 0.09, 0.1); tone('sine', 990, 0, 0.12, 0.06, 0.04); break;
      case 'build': tone('sine', 140, 60, 0.25, 0.35); noise(0.2, 0.18, 400); tone('sine', 1046, 0, 0.35, 0.08, 0.12); tone('sine', 1568, 0, 0.4, 0.06, 0.18); break;
      case 'road': tone('sine', 200, 120, 0.08, 0.15); noise(0.06, 0.06, 900); break;
      case 'plant': tone('sine', 520, 780, 0.12, 0.08); tone('sine', 1040, 0, 0.18, 0.04, 0.05); break;
      case 'coin': tone('sine', 1318, 0, 0.12, 0.1); tone('sine', 1760, 0, 0.25, 0.1, 0.07); break;
      case 'upgrade': [60, 64, 67, 72].forEach((n, i) => tone('triangle', mtof(n + 12), 0, 0.3, 0.09, i * 0.07)); break;
      case 'error': tone('triangle', 220, 180, 0.12, 0.12); tone('triangle', 196, 160, 0.14, 0.1, 0.1); break;
      case 'demolish': noise(0.35, 0.3, 300, 0, 0.5); tone('sine', 90, 40, 0.3, 0.3); break;
      case 'mission': [67, 71, 74, 79].forEach((n, i) => tone('sine', mtof(n + 12), 0, 0.5, 0.08, i * 0.09)); noise(0.6, 0.03, 6000, 0.3, 2); break;
      case 'stage': [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone('triangle', mtof(n), 0, 0.9, 0.08, i * 0.08)); break;
      case 'event': tone('sine', 784, 0, 0.3, 0.07); tone('sine', 1175, 0, 0.45, 0.06, 0.12); break;
      case 'land': [55, 62, 67, 71, 74].forEach((n, i) => tone('sine', mtof(n + 12), 0, 0.7, 0.07, i * 0.1)); break;
      case 'pop': noise(0.25, 0.06, 2500, 0, 0.7); break;
    }
  };
})();
