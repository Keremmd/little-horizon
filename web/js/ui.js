/* Little Horizon — interface layer */
(function () {
  const LH = (window.LH = window.LH || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const t = (k, v) => LH.t(k, v);
  const L = (o) => LH.L(o);
  const fmt = (n) => LH.fmt(n);
  const R = () => LH.render;
  const G = () => LH.game;
  const S = () => LH.state;

  const ICONS = {
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5 4.25 4.25 0 0 0 7 18z"/>',
    rain: '<path d="M7 15h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 6.5 4.25 4.25 0 0 0 7 15zM9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
    storm: '<path d="M7 14h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 5.5 4.25 4.25 0 0 0 7 14zM12.5 14l-2 4h3l-2 4"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M10 4.5l2 1.5 2-1.5M10 19.5l2-1.5 2 1.5"/>',
    fog: '<path d="M4 9h16M6 13h12M4 17h16"/>',
    blossom: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c-1.6-2.6-1.2-5 0-6 1.2 1 1.6 3.4 0 6zM14.1 11.3c2.4-1.9 4.8-1.8 5.8-.6-1.1 1.2-3.4 1.9-5.8.6zM13.4 14.1c1.1 2.8.3 5-1.1 5.6-.8-1.4-.5-3.8 1.1-5.6zM10.6 14.1c-1.6 1.8-1.9 4.2-1.1 5.6 1.4-.6 2.2-2.8 1.1-5.6zM9.9 11.3c-2.4 1.3-4.7.6-5.8-.6 1-1.2 3.4-1.3 5.8.6z"/>',
    shop: '<path d="M4 9.5 5.5 4.5h13L20 9.5M4 9.5h16M4 9.5c0 1.5 1.2 2.5 2.7 2.5S9.3 11 9.3 9.5c0 1.5 1.2 2.5 2.7 2.5s2.7-1 2.7-2.5c0 1.5 1.2 2.5 2.6 2.5S20 11 20 9.5M5.5 12v7.5h13V12M10 19.5v-4.5h4v4.5"/>',
    factory: '<path d="M3.5 20V10l5 3V10l5 3V5h4v15zM3.5 20h17M7 16.5h2M12 16.5h2"/>',
    tree: '<path d="M12 21v-5M12 3c-3.6 0-6 2.7-6 6 0 3.6 2.9 6.5 6 6.5s6-2.9 6-6.5c0-3.3-2.4-6-6-6zM12 13.5l-2.5-2.5M12 11.5l2.5-2"/>',
    sparkle: '<path d="M12 3.5 13.8 10.2 20.5 12l-6.7 1.8L12 20.5l-1.8-6.7L3.5 12l6.7-1.8z"/>',
    vol0: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>',
    vol2: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    pin: '<path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.3"/>',
    wrench: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    face: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M8.8 14c1.8 2 4.6 2 6.4 0"/>',
    // icons for the council decisions
    bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7M14 6h3"/>',
    lantern: '<path d="M12 3v2M8 7h8l-1 11H9z"/><path d="M9.5 18v2.5h5V18M8 11h8"/>',
    recycle: '<path d="M7 19H4.5l3.5-6M17 19h2.5L16 13M12 4l-2.5 4.5M12 4l2.5 4.5M7.5 13l-2-3.5M16.5 13l2-3.5"/><path d="M9.5 19h5"/>',
    bus: '<rect x="5" y="4" width="14" height="13" rx="2.5"/><path d="M5 11h14M8 17v2.5M16 17v2.5"/><circle cx="8.5" cy="14" r=".6"/><circle cx="15.5" cy="14" r=".6"/>',
    camera: '<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><circle cx="12" cy="13" r="3.2"/><path d="M9 7l1.5-2.5h3L15 7"/>',
    baby: '<circle cx="12" cy="9" r="5"/><path d="M10 9h.01M14 9h.01M10.5 11.2c.8.6 2.2.6 3 0M7 20c.8-3 2.6-4.5 5-4.5s4.2 1.5 5 4.5"/>',
    bulb: '<path d="M9 17h6M10 20h4M12 3a6 6 0 0 0-3.5 10.9c.4.3.5.8.5 1.3V17h6v-1.8c0-.5.2-1 .5-1.3A6 6 0 0 0 12 3z"/>',
    bank: '<path d="M3.5 9.5L12 4l8.5 5.5M5 20h14M6.5 10.5v7M10 10.5v7M14 10.5v7M17.5 10.5v7"/>',
    boat: '<path d="M12 3v12" stroke-width="2"/><path d="M12 4l6.5 10H12z" fill="currentColor" stroke-width="1.4"/><path d="M11 6.5L6 14h5z" fill="currentColor" opacity=".6" stroke-width="1.2"/><path d="M3.5 17h17l-2.6 3.4H6.1z" fill="currentColor" stroke-width="1.4"/>',
    ribbon: '<circle cx="12" cy="9" r="5.6" fill="currentColor" stroke-width="1.6"/><path d="M8.6 13.4L7 21l5-2.6 5 2.6-1.6-7.6" stroke-width="1.8"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    flag: '<path d="M6.5 21V4" stroke-width="2.3"/><path d="M6.5 4.5h11l-2.5 4 2.5 4h-11z" fill="currentColor" stroke-width="1.6"/>',
    cube: '<path d="M12 2.8l8.2 4.6v9.2L12 21.2l-8.2-4.6V7.4z" fill="currentColor" opacity=".55" stroke="none"/><path d="M12 2.8l8.2 4.6L12 12 3.8 7.4z" fill="currentColor" stroke="none"/><path d="M12 12v9.2l8.2-4.6V7.4z" fill="currentColor" opacity=".8" stroke="none"/>',
    chart: '<rect x="4" y="13" width="3.8" height="7.5" rx="1.7" fill="currentColor" stroke="none"/><rect x="10.1" y="8.5" width="3.8" height="12" rx="1.7" fill="currentColor" stroke="none"/><rect x="16.2" y="4" width="3.8" height="16.5" rx="1.7" fill="currentColor" stroke="none"/>',
    map: '<path d="M9 4.5L3.5 6.8v13l5.5-2.3 6 2.5 5.5-2.3v-13L15 7z"/><path d="M9 4.5v13M15 7v13"/>',
    layers: '<path d="M12 3.5l9 4.8-9 4.8-9-4.8z" fill="currentColor" opacity=".25"/><path d="M12 3.5l9 4.8-9 4.8-9-4.8z"/><path d="M3 12.8l9 4.8 9-4.8"/>',
    gear: '<path fill-rule="evenodd" d="M19.38 10.19 L22.05 10.27 L22.05 13.73 L19.38 13.81 L18.50 15.94 L20.33 17.89 L17.89 20.33 L15.94 18.50 L13.81 19.38 L13.73 22.05 L10.27 22.05 L10.19 19.38 L8.06 18.50 L6.11 20.33 L3.67 17.89 L5.50 15.94 L4.62 13.81 L1.95 13.73 L1.95 10.27 L4.62 10.19 L5.50 8.06 L3.67 6.11 L6.11 3.67 L8.06 5.50 L10.19 4.62 L10.27 1.95 L13.73 1.95 L13.81 4.62 L15.94 5.50 L17.89 3.67 L20.33 6.11 L18.50 8.06Z M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8z" fill="currentColor" stroke="none"/>',
    person: '<circle cx="12" cy="7.5" r="3.8" fill="currentColor" stroke="none"/><path d="M4.5 20.5c.6-4.6 3.6-7 7.5-7s6.9 2.4 7.5 7z" fill="currentColor" stroke="none"/>',
    smile: '<circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none"/><circle cx="9" cy="10" r="1.3" fill="#fff" stroke="none"/><circle cx="15" cy="10" r="1.3" fill="#fff" stroke="none"/><path d="M8.3 14.2c2 2.3 5.4 2.3 7.4 0" stroke="#fff" stroke-width="1.8"/>',
    meh: '<circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none"/><circle cx="9" cy="10" r="1.3" fill="#fff" stroke="none"/><circle cx="15" cy="10" r="1.3" fill="#fff" stroke="none"/><path d="M8.5 15h7" stroke="#fff" stroke-width="1.8"/>',
    sad: '<circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none"/><circle cx="9" cy="10" r="1.3" fill="#fff" stroke="none"/><circle cx="15" cy="10" r="1.3" fill="#fff" stroke="none"/><path d="M8.3 16.2c2-2.2 5.4-2.2 7.4 0" stroke="#fff" stroke-width="1.8"/>',
    bolt: '<path d="M13.5 2L5 13.5h6.2L10 22l9-12.5h-6.3z" fill="currentColor" stroke="none"/>',
    drop: '<path d="M12 2.8c3.7 4.6 6.3 8.2 6.3 11.4a6.3 6.3 0 0 1-12.6 0c0-3.2 2.6-6.8 6.3-11.4z" fill="currentColor" stroke="none"/>',
    sun: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/>',
    moon: '<path d="M20 14.8A8.3 8.3 0 1 1 9.2 4a6.6 6.6 0 0 0 10.8 10.8z" fill="currentColor" stroke="none"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    home: '<path d="M4 11l8-6.5 8 6.5M6.5 9.5V20h11V9.5"/><path d="M10 20v-5h4v5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    up: '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
    chev: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    widgets: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="3.5" y="13" width="17" height="7.5" rx="2.2"/>',
    book: '<path d="M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2z"/><path d="M5 20a2 2 0 0 0 2 2h12v-4"/><path d="M9 7.5h6"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10.5" rx="2.6" fill="currentColor" stroke="none"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11M12 14v4M8 21h8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor" stroke="none"/>',
    leaf: '<path d="M5 19C5 10 10 5 20 5c0 10-5 15-14 15" fill="currentColor" stroke="none"/><path d="M5.5 18.5l8-8" stroke="#fff"/>',
    road: '<path d="M8 3L5 21M16 3l3 18M12 4v3M12 10.5v3M12 17v3"/>',
    coin: '<circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="5" stroke="#fff" stroke-width="1.6" opacity=".6"/>',
    key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.7M12 17v.4"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7.5l7.5 5.5 7.5-5.5"/>',
    link: '<path d="M14 5h5v5M19 5l-8 8M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V8.5A1.5 1.5 0 0 1 6.5 7H10"/>',
    heart: '<path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>',
    shield: '<path d="M12 3.5l7 2.8v5.4c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.3z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
    pen: '<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13 7l4 4"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
  };
  function icon(n) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`; }
  function ic(n, cls) { return `<i class="ic ${cls || ''}">${icon(n)}</i>`; }
  function hydrateIcons(root) { $$('[data-icon]', root).forEach((el) => { el.innerHTML = icon(el.dataset.icon); }); }
  const coin = '<span class="coin"></span>';

  function haptic(style) {
    const s = S();
    if (s && s.settings && !s.settings.haptics) return;
    try {
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.lh) window.webkit.messageHandlers.lh.postMessage({ type: 'haptic', style: style || 'light' });
      else if (navigator.vibrate) navigator.vibrate(style === 'heavy' ? 18 : 8);
    } catch (e) { /* ignore */ }
  }
  const sfx = (n) => LH.audio && LH.audio.sfx(n);

  // ---------- character avatars (flat SVG portraits) -------------------------------
  let avN = 0;
  function avatar(who, sz) {
    const c = LH.CHARS[who] || LH.CHARS.muhtar;
    const id = 'avc' + (++avN);
    const shirt = c.captain ? '#2f4466' : c.scarf ? '#8aa36f' : c.bow ? '#f3f1ea' : c.helmet ? '#e58f4a' : '#7a8f6a';
    let s = `<svg class="ava" viewBox="0 0 64 64" width="${sz || 56}" height="${sz || 56}" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="32" cy="32" r="32"/></clipPath></defs><g clip-path="url(#${id})">`;
    s += `<rect width="64" height="64" fill="${c.bg}"/>`;
    if (c.scarf) s += `<path d="M16 30c0 13 4 20 16 20s16-7 16-20z" fill="${c.hair}"/>`;
    s += `<path d="M9 66c2-14 11-20 23-20s21 6 23 20z" fill="${shirt}"/>`;
    if (c.captain) s += `<path d="M26 46l6 7 6-7" fill="#f3f1ea"/><circle cx="32" cy="57" r="1.3" fill="#e8c873"/><circle cx="32" cy="62" r="1.3" fill="#e8c873"/>`;
    if (c.helmet) s += `<path d="M22 47l4 17M42 47l-4 17" stroke="#e8e26a" stroke-width="3"/>`;
    s += `<rect x="27" y="38" width="10" height="10" rx="4" fill="${c.skin}"/>`;
    if (c.bow) s += `<path d="M26.5 47.5l5.5 3 5.5-3v6l-5.5-3-5.5 3z" fill="${c.bow}"/>`;
    if (c.scarf) s += `<path d="M21 46c6 4 16 4 22 0l-1 6c-6 3-14 3-20 0z" fill="${c.scarf}"/>`;
    s += `<ellipse cx="32" cy="26" rx="14.5" ry="15" fill="${c.hair}"/>`;
    s += `<ellipse cx="19.5" cy="29" rx="2.4" ry="3.2" fill="${c.skin}"/><ellipse cx="44.5" cy="29" rx="2.4" ry="3.2" fill="${c.skin}"/>`;
    s += `<ellipse cx="32" cy="28.5" rx="12.5" ry="13.5" fill="${c.skin}"/>`;
    s += `<path d="M19.5 25.5c1-9 7-13.5 12.5-13.5s11.5 4.5 12.5 13.5c-4-5-8.5-6.5-12.5-6.5s-8.5 1.5-12.5 6.5z" fill="${c.hair}"/>`;
    if (c.beard) s += `<path d="M19.8 29c0 10.5 5 15.5 12.2 15.5S44.2 39.5 44.2 29c-2 5.5-5.5 7.5-12.2 7.5S21.8 34.5 19.8 29z" fill="${c.beard}"/><path d="M26.5 34.2c2.5-1.6 8.5-1.6 11 0-2 1.4-9 1.4-11 0z" fill="${c.beard}"/>`;
    s += `<circle cx="27" cy="29" r="1.7" fill="#3a3230"/><circle cx="37" cy="29" r="1.7" fill="#3a3230"/>`;
    s += `<path d="M24.6 25.2l4-.8M39.4 25.2l-4-.8" stroke="${c.hair === '#d9d4cb' ? '#a9a49b' : c.hair}" stroke-width="1.5" stroke-linecap="round"/>`;
    s += `<circle cx="24" cy="33.4" r="2.3" fill="#e8907a" opacity=".35"/><circle cx="40" cy="33.4" r="2.3" fill="#e8907a" opacity=".35"/>`;
    s += `<path d="M28.6 35.6c2 2 4.8 2 6.8 0" stroke="#7a4a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    if (c.glasses) s += `<g fill="rgba(255,255,255,.18)" stroke="#3a3230" stroke-width="1.4"><circle cx="27" cy="29" r="3.8"/><circle cx="37" cy="29" r="3.8"/></g><path d="M30.8 29h2.4" stroke="#3a3230" stroke-width="1.4"/>`;
    if (c.hat) s += `<path d="M17.5 22.5c1.5-8.5 7.5-12 14.5-12s13 3.5 14.5 12z" fill="${c.hat}"/><path d="M30 21h19c0 2.2-2 3.4-4.5 3.4H30z" fill="${c.hat}"/><path d="M18 21.5h28" stroke="rgba(0,0,0,.15)" stroke-width="1.4"/>`;
    if (c.helmet) s += `<path d="M17.5 23.5c0-9 6.5-14.5 14.5-14.5s14.5 5.5 14.5 14.5z" fill="${c.helmet}"/><rect x="15.5" y="21.5" width="33" height="3.8" rx="1.9" fill="${c.helmet}"/><path d="M32 9.5v13" stroke="rgba(0,0,0,.12)" stroke-width="3"/>`;
    if (c.captain) s += `<path d="M17 21.5c0-6.5 7-10.5 15-10.5s15 4 15 10.5z" fill="#f3f1ea"/><rect x="16.5" y="19.5" width="31" height="5.5" rx="2.2" fill="#2f4466"/><circle cx="32" cy="16" r="2.3" fill="#e8c873"/>`;
    return s + '</g></svg>';
  }
  const SEASON_E = ['🌸', '☀️', '🍂', '❄️'];
  const goodName = (k) => (LH.GOODS && LH.GOODS[k] ? L(LH.GOODS[k].name) : k);
  const goodDot = (k) => `<span class="gd" style="background:${((LH.GOODS || {})[k] || {}).c || '#ccc'}"></span>`;

  // ---------- town life helpers ------------------------------------------------------
  function festCard() {
    const s = S();
    if (!s || !G().festivalCost) return '';
    const on = G().festivalActive(), wait = G().festivalWait(), cost = G().festivalCost();
    const sub = on ? t('festivalOn') : wait ? t('festivalWait', { n: wait }) : s.pop < 20 ? t('needPop') : t('festivalDesc');
    return `<div class="fest-card ${on ? 'on' : ''}"><div class="fe">🎉</div><div class="mid"><b>${t('festival')}</b><small>${sub}</small></div>
      ${!on && !wait && s.pop >= 20 ? `<button class="btn primary sm" data-fest ${s.gold < cost ? 'disabled' : ''}>${coin}${fmt(cost)}</button>` : ''}</div>`;
  }
  function wireFest(body) {
    const fb = body.querySelector('[data-fest]');
    if (!fb) return;
    fb.onclick = (e) => {
      e.stopPropagation();
      const r = G().startFestival();
      if (r !== 'ok') { sfx('error'); toast(t(r === 'needPop' ? 'needPop' : r === 'tooPoor' ? 'tooPoor' : 'festivalOn'), 'bad'); return; }
      closeSheet(true);
    };
  }
  function marketBoard() {
    if (!G().market) return '';
    const mk = G().market();
    return `<div class="market"><small>${t('market')}</small><div class="mk-row">${['flour', 'wine', 'cans', 'furniture'].map((g) => `<span class="mk ${g === mk.good ? 'hot' : ''}">${goodDot(g)}${goodName(g)}${g === mk.good ? ` <b>×${mk.mult}</b>` : ''}</span>`).join('')}</div></div>`;
  }
  const setName = (ids) => ids.slice(0, 2).map((id) => (LH.DEFS[id] ? L(LH.DEFS[id].name) : id)).join(' / ');
  function setInfo(b) {
    if (!LH.SETS) return '';
    const s = S(), out = [];
    const mine = G().setsOf(b.uid);
    for (const si of mine) { const sd = LH.SETS.find((x) => x.id === si.id); out.push(`<div class="set-card on"><span class="se">${sd.e}</span><div><b>${t('setActive', { s: L(sd.name) })}</b><small>${L(sd.desc)}</small></div></div>`); }
    // hint for sets this building could join
    for (const sd of LH.SETS) {
      if (out.length >= 2) break;
      if (!sd.g.some((grp) => grp.includes(b.id)) || mine.some((si) => si.id === sd.id)) continue;
      const sz = LH.DEFS[b.id].size;
      const missing = sd.g.filter((grp) => !grp.includes(b.id) && !s.blist.some((o) => o !== b && grp.includes(o.id) && !(o.bt > 0) && Math.hypot(o.x + LH.DEFS[o.id].size / 2 - b.x - sz / 2, o.y + LH.DEFS[o.id].size / 2 - b.y - sz / 2) <= sd.r));
      if (!missing.length) continue;
      out.push(`<div class="set-card"><span class="se">${sd.e}</span><div><b>${t('setHint', { s: L(sd.name), m: missing.map(setName).join(' + '), r: sd.r })}</b><small>${L(sd.desc)}</small></div></div>`);
    }
    return out.join('');
  }
  function setsTab() {
    const s = S();
    const act = {};
    for (const si of G().sets()) act[si.id] = (act[si.id] || 0) + 1;
    return `<p class="empty" style="padding:2px 0 12px">${t('setsTip')}</p>` + LH.SETS.map((sd) => `<div class="set-row ${act[sd.id] ? 'on' : ''}">
      <div class="set-top"><span class="se">${sd.e}</span><div class="mid"><b>${L(sd.name)}</b><small>${L(sd.desc)} · ${t('radius')} ${sd.r}</small></div>${act[sd.id] ? `<span class="pill">×${act[sd.id]}</span>` : s.setSeen.includes(sd.id) ? `<span class="pill dim">${ic('check')}</span>` : ''}</div>
      <div class="set-parts">${sd.g.map((grp) => `<div class="sp"><img alt="" src="${R().thumb(grp[0], 0)}"><span>${setName(grp)}</span></div>`).join('<i>+</i>')}</div></div>`).join('');
  }
  function journalText(j) {
    const p = j.p;
    const name = (list, id) => { const x = list.find((q) => q.id === id); return x ? L(x.name) : String(id); };
    switch (j.k) {
      case 'jStage': return t('jStage', { s: L(LH.STAGES[p] ? LH.STAGES[p].name : LH.STAGES[0].name) });
      case 'jLandmark': return t('jLandmark', { b: LH.DEFS[p] ? L(LH.DEFS[p].name) : p });
      case 'jResearch': return t('jResearch', { r: name(LH.TECH, p) });
      case 'jPop': return t('jPop', { n: fmt(p) });
      case 'jLevel': return t('jLevel', { n: p });
      case 'jSet': return t('jSet', { s: name(LH.SETS, p) });
      case 'jScenario': return t('jScenario', { s: name(LH.SCENARIOS, p) });
      case 'jBadge': return p && LH.BADGES && LH.BADGES.some((q) => q.id === p) ? t('jBadgeN', { b: name(LH.BADGES, p) }) : t('jBadge');
      default: return UI.journalFmt[j.k] ? UI.journalFmt[j.k](p) : t(j.k);
    }
  }
  function memoriesTab() {
    const js = (S().journal || []).slice().reverse();
    if (!js.length) return `<p class="empty">…</p>`;
    return `<div class="journal">${js.map((j) => `<div class="jr"><span class="je">${j.e}</span><div><b>${journalText(j)}</b><small>${t('dayN', { n: j.d })}</small></div></div>`).join('')}</div>`;
  }
  function makeWish(sx, sy) {
    const g = G().wish();
    sfx('mission'); haptic('medium');
    const [u, v] = R().screenToTile(sx, sy + 120);
    R().sparkle(u, v, 2);
    toast(`🌠 ${t('wish')} ${coin}+${fmt(g)}`, 'good', 2800);
    refreshHUD();
  }
  function collectFind(f) {
    const r = G().collectFind(f);
    if (!r) return;
    sfx('coin'); haptic('light');
    R().sparkle(f.x, f.y, 1);
    R().floater(f.x, f.y, '+' + fmt(r.gold), '#4a6f53');
    if (r.letter) letterCard(r.letter, r.gold);
    else toast(`${r.kd.e} ${L(r.kd.name)} · ${coin}+${fmt(r.gold)}`, 'good', 2600, { group: 'find', gold: r.gold, name: L(r.kd.name), e: r.kd.e });
    refreshHUD();
  }
  function letterCard(letter, gold) {
    const el = document.createElement('div');
    el.className = 'event letter';
    el.innerHTML = `<h4>🍾 ${t('letter')}</h4><p>${L(letter)}</p><div class="row"><span class="lg">${coin}+${fmt(gold)}</span><button class="btn" data-a="ok">${t('close')}</button></div>`;
    notify(el, { ms: 9000, pri: 1 });
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 320); };
    el.addEventListener('click', kill);
  }

  const UI = (LH.ui = { mode: 'idle', def: null, cat: 'homes', sheet: null, moving: null });
  UI.kit = { ic, coin, sfx, haptic, hydrateIcons, avatar: (w, z) => avatar(w, z), journalText: (j) => journalText(j), esc: (x) => esc(x) };

  // ---------- static text --------------------------------------------------------
  function applyText() {
    $$('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    $$('.langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === LH.lang));
    $('#mContinue').hidden = !G().hasSave();
    $('#mAch').hidden = !G().hasSave(); // achievements belong to a city: none saved, nothing to show
    const last = G().meta().last || 'main';
    // continue shows the city it opens; with no city yet, New game is the main button
    if (G().hasSave()) {
      const d = G().peek(last) || {};
      const info = [L(LH.STAGES[d.stage || 0].name), d.pop != null ? `${fmt(Math.floor(d.pop))} ${t('residents')}` : ''].filter(Boolean).join(' · ');
      $('#mContinue').innerHTML = `<span class="mc-play">${icon('play')}</span><span class="mc-t"><b>${t('cont')}</b><small>${esc(G().slotName(last))}${info ? ' · ' + info : ''}</small></span>`;
      $('#mContinue').classList.add('mc2');
    }
    $('#mNew').classList.toggle('primary', !G().hasSave());
    if (UI.afterText) UI.afterText(); // zprop5.js: the continue card with the city picture is drawn again after a language switch
  }
  UI.applyText = applyText;

  // ---------- toasts ---------------------------------------------------------------
  // One notification at a time (design canvas section 15, item 2). Toasts and the event, letter and streak cards
  // wait in one line under the clock. Dots under the one on screen show how many wait, and a thin bar shows how
  // long it stays. Alike ones are merged into one ("Finds · +120 ×3"). Urgent ones (red: a fire, the treasury in
  // the red) and the answer to a tap jump the line; the one they push aside comes back after them.
  const NQ = { items: [], cur: null, seq: 0, tap: 0 };
  ['pointerup', 'keydown'].forEach((ev) => document.addEventListener(ev, () => (NQ.tap = performance.now()), true));
  const nqSheet = () => document.body.classList.contains('sheet-open');
  const nqCard = (it) => !it.el.classList.contains('toast');
  const nqPick = () => { const sh = nqSheet(); return NQ.items.reduce((b, it) => (sh && nqCard(it) ? b : !b || it.pri > b.pri || (it.pri === b.pri && it.seq < b.seq) ? it : b), null); };
  function nqDots() {
    const box = $('#toasts'); let d = $('#nqDots');
    if (!d) { d = document.createElement('div'); d.id = 'nqDots'; d.setAttribute('aria-hidden', 'true'); }
    if (d.parentNode !== box) box.appendChild(d);
    const n = NQ.cur ? NQ.items.length : 0;
    d.hidden = !n;
    if (n) d.innerHTML = '<i class="on"></i>' + '<i></i>'.repeat(Math.min(n, 4)) + (n > 4 ? `<b>+${n - 4}</b>` : '');
  }
  function nqBar(it, ms) {
    let b = it.el.querySelector(':scope > .nqbar'); if (b) b.remove();
    if (!ms) return;
    it.el.insertAdjacentHTML('beforeend', `<i class="nqbar"><b style="animation-duration:${ms}ms"></b></i>`);
  }
  // fresh: it has just come up (or grown); otherwise only shorten it when others are waiting
  function nqTime(it, fresh) {
    if (NQ.cur !== it) return;
    const wait = NQ.items.length;
    if (!fresh) {
      if (it.sticky) { if (wait && !it.timer && !it.keep) it.timer = setTimeout(() => { if (NQ.cur === it && NQ.items.length) nqPark(it, true); }, 10000); return; }
      if (!wait || it.end - performance.now() <= 2400) return;
      it.ms = 2400; fresh = true;
    }
    clearTimeout(it.timer); it.timer = 0;
    if (it.sticky) {
      // a card that waits for an answer steps aside after a while when others wait, and comes back after them
      nqBar(it, 0);
      if (it.keep) return;
      if (wait) it.timer = setTimeout(() => { if (NQ.cur === it && NQ.items.length) nqPark(it, true); }, 10000);
      return;
    }
    const ms = wait ? Math.max(1500, Math.min(it.ms, 2400)) : it.ms;
    it.end = performance.now() + ms;
    nqBar(it, ms);
    it.timer = setTimeout(() => nqKill(it), ms);
  }
  function nqKill(it) {
    clearTimeout(it.timer);
    if (it.out) return; it.out = true;
    it.el.classList.add('out');
    setTimeout(() => it.el.remove(), 320);
  }
  // pushed aside by an urgent one it comes back first; stepping aside for the others (back) it goes to the end
  function nqPark(it, back) {
    clearTimeout(it.timer); it.timer = 0; nqBar(it, 0);
    // an offer nobody answered: it steps aside once and is let go the second time (ignoring it is a "no")
    if (back && it.parked) { nqKill(it); return; }
    if (back) { it.pri = 0; it.seq = ++NQ.seq; it.parked = 1; }
    it.el.classList.add('nqwait'); it.el.classList.remove('nqin');
    NQ.cur = null; NQ.items.push(it); nqPump();
  }
  function nqPump() {
    const box = $('#toasts');
    if (NQ.cur && !box.contains(NQ.cur.el)) NQ.cur = null;
    if (NQ.cur && !NQ.cur.out) {
      const top = nqPick();
      if (top && top.pri >= 2 && top.pri > NQ.cur.pri && !NQ.cur.keep) nqPark(NQ.cur);
    }
    if (!NQ.cur || NQ.cur.out) {
      if (!NQ.cur) {
        const it = nqPick();
        if (it) {
          NQ.items.splice(NQ.items.indexOf(it), 1); NQ.cur = it;
          it.el.classList.remove('nqwait'); void it.el.offsetWidth; it.el.classList.add('nqin');
          if (it.onShow) { const f = it.onShow; it.onShow = null; f(); }
          nqTime(it, true);
        }
      }
    } else nqTime(NQ.cur);
    nqDots();
  }
  // removed by anyone (a tap, its own close button, a timer): the next one comes up
  let nqObs = null;
  function nqWatch() {
    if (nqObs) return; const box = $('#toasts'); if (!box) return;
    nqObs = new MutationObserver(() => {
      NQ.items = NQ.items.filter((it) => box.contains(it.el));
      if (NQ.cur && !box.contains(NQ.cur.el)) { clearTimeout(NQ.cur.timer); NQ.cur = null; nqPump(); } else nqDots();
    });
    nqObs.observe(box, { childList: true });
    const hud = box.parentNode;
    let was = false, tm = 0;
    // just above the sheet; when a tall sheet leaves no room there (the toast would cover the goal card and the clock),
    // at the bottom of the screen instead, over the end of the sheet and clear of its title and close button
    const place = () => {
      const sh = $('#sheet'); if (!sh) return;
      let top = sh.getBoundingClientRect().top;
      const r2 = $('#row2'), rb = r2 && r2.getBoundingClientRect();
      if (rb && rb.height && rb.bottom > 0 && top - box.offsetHeight - 8 < rb.bottom + 4) {
        const sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sb')) || 0;
        top = innerHeight - sb - 6;
      }
      box.style.setProperty('--nqTop', Math.round(top) + 'px');
    };
    const sync = () => {
      const on = nqSheet(); if (on === was) return; was = on;
      if (on) {
        document.body.appendChild(box); box.classList.add('onsheet'); place(); tm = setInterval(place, 200);
        if (NQ.cur && nqCard(NQ.cur) && !NQ.cur.out) nqPark(NQ.cur); // a card comes back once the sheet is closed
      } else { clearInterval(tm); box.classList.remove('onsheet'); hud.appendChild(box); }
      nqPump();
    };
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    sync();
  }
  // put an element in the line: { ms, pri, sticky, onShow }
  function notify(el, o) {
    o = o || {}; nqWatch();
    const it = { el, ms: o.ms || 2400, pri: o.pri || 0, sticky: !!o.sticky || !!o.keep, keep: !!o.keep, onShow: o.onShow, seq: ++NQ.seq, n: 1 };
    el.classList.add('nqwait');
    el._nq = it;
    // a new offer replaces older ones still waiting in the line
    if (it.sticky) NQ.items.filter((x) => x.sticky).forEach((x) => x.el.remove());
    $('#toasts').appendChild(el);
    NQ.items.push(it); nqPump();
    return el;
  }
  UI.notify = notify;
  setTimeout(nqWatch, 0);
  // the "+N" gold of a toast, when it has exactly one
  const plusRe = /\+\s*(\d[\d.,]*)/g;
  const plusOf = (html) => { const m = html.replace(/<[^>]*>/g, ' ').match(plusRe); return m && m.length === 1 ? +m[0].replace(/[^\d]/g, '') : null; };
  const nqNames = (g) => { const u = [...new Set(g.names.filter(Boolean))]; return esc(u.slice(0, 3).join(', ')) + (u.length > 3 ? '…' : ''); };
  const MERGE = {
    find: (g) => `${g.e} <span class="nqt"><span>${LH.lang === 'tr' ? 'Buluntular' : 'Finds'} · ${coin}+${fmt(g.gold)}</span><small>${nqNames(g)}</small></span>`,
    built: (g) => `${ic('check')} <span class="nqt"><span>${LH.lang === 'tr' ? `${g.n} yapı tamamlandı` : `${g.n} buildings finished`}</span><small>${nqNames(g)}</small></span>`,
  };
  let glideA = 0;
  function glideTo(u, v) {
    const c = R().cam, [x, y] = R().P(u, v, 0), a = { x: c.x, y: c.y, z: c.z }, z = Math.max(c.z, 1), t0 = performance.now();
    cancelAnimationFrame(glideA);
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 480), e = 1 - Math.pow(1 - k, 3);
      c.x = a.x + (x - a.x) * e; c.y = a.y + (y - a.y) * e; c.z = a.z + (z - a.z) * e; R().clamp();
      if (k < 1) glideA = requestAnimationFrame(step); else if (R().sparkle) R().sparkle(Math.floor(u), Math.floor(v), 1);
    };
    glideA = requestAnimationFrame(step);
  }
  UI.glideTo = glideTo;
  // a notification with a place (at: [u, v]) or an action (go: fn) gets a small "Go" button; a tap anywhere on it does it
  function nqGo(el, at, fn, label) {
    el._at = at; el._fn = fn;
    if (!el.classList.contains('tap16')) {
      el.classList.add('tap16');
      el.addEventListener('click', () => {
        sfx('tap'); haptic('light');
        if (UI.sheet) closeSheet(true);
        if (UI.mode !== 'idle') setMode('idle');
        if (el._fn) el._fn(); else if (el._at) glideTo(el._at[0], el._at[1]);
        if (el._nq) nqKill(el._nq); else el.remove();
      });
    }
    const g = el.querySelector(':scope > .go16'); if (g) g.remove();
    el.insertAdjacentHTML('beforeend', `<span class="go16">${label || (LH.lang === 'tr' ? 'Git' : 'Go')}${ic('chev')}</span>`);
    hydrateIcons(el);
  }
  function toast(html, kind, ms, o) {
    o = o || {};
    const box = $('#toasts'); nqWatch();
    const fb = performance.now() - NQ.tap < 700; // the answer to a tap shows at once
    const key = o.group ? 'g:' + o.group : (kind || '') + '|' + html.replace(/\d[\d.,]*/g, '#');
    // alike to one on screen or in the line: merge into it
    const same = [NQ.cur, ...NQ.items].find((it) => it && !it.out && it.key === key && it.el.classList.contains('toast'));
    if (same && !o.noMerge) {
      same.n++;
      const g = same.g;
      if (o.group && MERGE[o.group]) { g.gold += o.gold || 0; g.names.push(o.name || ''); g.n = same.n; same.el.innerHTML = MERGE[o.group](g); }
      else {
        // the newest text (a level-up says the latest level), with the gold of all of them added up
        const add = plusOf(html); same.html = html;
        if (add != null && same.sum != null) { same.sum += add; let last = null; html.replace(plusRe, (m) => (last = m)); same.el.innerHTML = last ? html.split(last).join('+' + fmt(same.sum)) : html; }
        else same.el.innerHTML = html;
      }
      same.el.insertAdjacentHTML('beforeend', `<em class="nqx">×${same.n}</em>`);
      if (o.at || o.go) nqGo(same.el, o.at, o.go, o.goLabel); else if (same.el._at || same.el._fn) nqGo(same.el, same.el._at, same.el._fn);
      hydrateIcons(same.el);
      same.ms = Math.max(same.ms, ms || 2400);
      if (NQ.cur === same) nqTime(same, true); else nqDots();
      return same.el;
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = html;
    const pri = fb ? 3 : /\bbad\b/.test(kind || '') ? 2 : 0;
    notify(el, { ms: ms || 2400, pri });
    const it = el._nq; it.key = key; it.html = html; it.sum = plusOf(html);
    if (o.at || o.go) nqGo(el, o.at, o.go, o.goLabel);
    if (o.group && MERGE[o.group]) it.g = { gold: o.gold || 0, names: [o.name || ''], e: o.e || '', n: 1 };
    // a long line (the game left running): the oldest plain ones are dropped
    const plain = NQ.items.filter((x) => !x.sticky && x.pri < 2);
    if (plain.length > 12) plain.sort((a, b) => a.seq - b.seq).slice(0, plain.length - 12).forEach((x) => x.el.remove());
    return el;
  }
  UI.toast = toast;

  // ---------- home & lock screen widgets ------------------------------------------------
  // extra fields merged into the save's `widget` block (read by the iOS widget extension)
  LH.widgetExtra = function (s) {
    const out = { hour: Math.floor((s.time / 60) % 24), fest: G().festivalActive ? !!G().festivalActive() : false };
    const req = G().stageReq();
    const m = G().currentMission();
    if (req && req.ready) out.goal = { title: t('promote', { s: L(req.next.name) }), a: 1, b: 1 };
    else if (m) { const [a, b] = G().progress(m); out.goal = { title: L(m.title), a: Math.min(a, b), b }; }
    const d = s.daily;
    if (d) {
      out.streak = d.streak || 0;
      out.tasks = (d.tasks || []).map((tk) => {
        const [a, b] = G().taskProgress(tk);
        const tp = LH.DAILY.find((x) => x.t === tk.t);
        return { title: tp ? L(tp.title).replace('{n}', fmt(tk.n)) : tk.t, a: Math.min(a, b), b, done: !!tk.done };
      });
    }
    if (G().market) { const mk = G().market(); out.market = goodName(mk.good); out.marketMult = mk.mult; }
    const j = (s.journal || [])[(s.journal || []).length - 1];
    if (j) { out.memE = j.e; out.memText = journalText(j); out.memDay = j.d; }
    out.strings = { today: t('wToday'), streak: t('wStreak'), market: t('market'), goal: t('wGoal'), memory: t('memories'), dayN: t('dayN', { n: s.day }), pop: t('wPop') };
    return out;
  };
  // a clean picture of the city for the postcard widgets; the app calls this when it goes to the background
  LH.widgetSnap = function () {
    const s = S();
    if (!s || s.demo || document.body.classList.contains('menu') || !R().snapshot) return false;
    const wide = R().snapshot(360, 170, 2), square = R().snapshot(340, 340, 2);
    if (!wide || !square) return false;
    try { window.webkit.messageHandlers.lh.postMessage({ type: 'snap', wide, square }); } catch (e) { return false; }
    return true;
  };
  // taps on a widget open littlehorizon://<where>
  UI.deepLink = function (where) {
    if (!S() || document.body.classList.contains('menu')) return; // kept in __LH_LINK__ until the game opens
    window.__LH_LINK__ = null;
    if (UI.mode !== 'idle') setMode('idle');
    if (where === 'daily') { UI.mTab = 'daily'; openSheet('missions'); }
    else if (where === 'goal') { UI.mTab = 'missions'; openSheet('missions'); }
    else if (where === 'economy') { UI.eTab = 'overview'; openSheet('economy'); }
    else if (where === 'memories') { UI.gTab = 'mem'; openSheet('album'); }
    else if (UI.sheet) closeSheet(true);
  };
  function eventCard(ev, info) {
    const el = document.createElement('div');
    el.className = 'event';
    let btns = '';
    if (info.choice) btns = `<div class="row"><button class="btn" data-a="no">${t('decline')}</button><button class="btn primary" data-a="yes">${t('accept')}</button></div>`;
    else if (info.opts) btns = `<div class="row opts">${ev.opts.map((o, i) => { const g = G().optGold(o); return `<button class="btn ${i ? 'primary' : ''}" data-o="${i}"><span>${L(o.label)}</span>${g ? `<small>${g > 0 ? '+' : '−'}${coin}${fmt(Math.abs(g))}</small>` : ''}</button>`; }).join('')}</div>`;
    else if (ev.fix) btns = `<div class="row"><button class="btn" data-a="ok">${t('close')}</button><button class="btn dark" data-a="fix">${t('fixFor', { n: fmt(ev.fix) })}</button></div>`;
    el.innerHTML = `<h4>${ic('star')} ${L(ev.title)}</h4><p>${L(ev.text)}</p>${btns}`;
    const ask = !!(info.choice || info.opts);
    notify(el, { ms: ev.fix ? 9000 : 5500, pri: 1, sticky: ask });
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 320); };
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]');
      const o = e.target.closest('[data-o]');
      if (o) {
        const r = G().answerOpt(ev.id, +o.dataset.o);
        if (!r.ok) { sfx('error'); haptic('light'); toast(t('tooPoor'), 'bad'); return; }
        const op = ev.opts[+o.dataset.o];
        sfx(r.gold > 0 ? 'coin' : 'tap'); haptic('medium');
        if (r.risk) setTimeout(() => toast(`${ic('star')} ${L(r.risk.title)} · ${L(r.risk.text)}`, 'bad', 4200), 400);
        else if (op.after) setTimeout(() => toast(L(op.after), 'good', 3200), 300);
        kill(); refreshHUD(); return;
      }
      if (!a) { if (!info.choice && !info.opts) kill(); return; }
      if (a.dataset.a === 'yes') { G().answerEvent(ev.id, true); sfx('coin'); haptic('medium'); }
      if (a.dataset.a === 'fix') { if (G().fixEvent(ev.id)) { sfx('coin'); toast(t('done'), 'good'); } else { sfx('error'); toast(t('tooPoor'), 'bad'); } }
      kill(); refreshHUD();
    });
  }

  // ---------- HUD -------------------------------------------------------------------
  const bind = {};
  function k(name) { return bind[name] || (bind[name] = $$(`[data-k="${name}"]`)); }
  function set(name, v) { k(name).forEach((el) => { if (el.textContent !== v) el.textContent = v; }); }
  function refreshHUD() {
    const s = S();
    if (!s) return;
    const e = s.econ;
    set('gold', LH.short(s.gold));
    k('gold').forEach((el) => el.classList.toggle('neg', s.gold < 0));
    // the treasury went into the red: say so once, with what to do about it
    if (s.gold < 0 && !UI._broke && !s.demo) { UI._broke = true; toast(`⚠️ ${t('inRed')}`, 'bad', 5200); }
    else if (s.gold > 50) UI._broke = false;
    const net = Math.round(e.net || 0);
    set('net', (net >= 0 ? '+' : '−') + LH.short(Math.abs(net)));
    k('net').forEach((el) => el.classList.toggle('neg', net < 0));
    set('pop', LH.short(Math.floor(s.pop)));
    set('happy', Math.round(s.happy) + '%');
    const hIc = s.happy >= 65 ? 'smile' : s.happy >= 40 ? 'meh' : 'sad';
    k('happyIc').forEach((el) => { if (el.dataset.cur !== hIc) { el.dataset.cur = hIc; el.innerHTML = icon(hIc); } el.style.color = s.happy >= 65 ? '#6aa86a' : s.happy >= 40 ? '#d5a23a' : '#c0634f'; });
    // utilities as load bars: how much of the supply is in use (red = shortage)
    const bar = (name, use, sup) => k(name).forEach((el) => { el.style.width = Math.min(100, sup ? (use / sup) * 100 : use ? 100 : 0) + '%'; el.classList.toggle('over', use > sup); });
    bar('pwBar', e.pwU || 0, e.pwS || 0);
    bar('waBar', e.waU || 0, e.waS || 0);
    // goal card: city level (number in an XP ring), stage, current goal
    let stageTxt = L(LH.STAGES[s.stage].name);
    set('lvl', String(s.lvl || 1));
    const req = G().stageReq();
    const xpFrac = Math.min(1, (s.xp || 0) / Math.max(1, G().levelNeed(s.lvl || 1)));
    k('ring').forEach((el) => el.style.strokeDashoffset = String(94.2 * (1 - xpFrac)));
    $('#goalCard').classList.toggle('ready', !!(req && req.ready));
    const m = G().currentMission();
    const un = G().unclaimed();
    if (req && req.ready) { set('mtitle', t('promote', { s: L(req.next.name) })); k('mbar').forEach((el) => (el.style.width = '100%')); }
    else if (m) {
      const [a, b] = G().progress(m);
      set('mtitle', L(m.title)); // the count sits on the stage line so the title has room
      stageTxt += ` · ${LH.short(Math.min(a, b))}/${LH.short(b)}`;
      k('mbar').forEach((el) => (el.style.width = Math.min(100, (a / b) * 100) + '%'));
    } else { set('mtitle', t('allDone')); k('mbar').forEach((el) => (el.style.width = '100%')); }
    set('stage', stageTxt);
    set('badge', String(un));
    k('badge').forEach((el) => (el.hidden = !un));
    $('#goalCard').classList.toggle('done', un > 0);
    if (UI.sheet && UI.sheetLive) UI.sheetLive();
    if (UI.mode === 'place' || UI.mode === 'move') {
      const g = R().ghost; // check again: gold may have come in since the ghost was set
      if (g && g.def && g.x != null && (UI.mode === 'place' ? UI.def : UI.moving)) setGhost(g.x, g.y); else updateBar();
    }
  }
  UI.refreshHUD = refreshHUD;
  let clockT = 0;
  UI.frame = function (dt) {
    clockT += dt;
    if (clockT < 0.25) return;
    clockT = 0;
    const s = S(); if (!s) return;
    const h = Math.floor(s.time / 60), m = Math.floor(s.time % 60);
    set('clock', String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'));
    const nightNow = h >= 20 || h < 6;
    k('sunIc').forEach((el) => { const want = nightNow ? 'moon' : 'sun'; if (el.dataset.cur !== want) { el.dataset.cur = want; el.innerHTML = icon(want); el.classList.toggle('moon', nightNow); } });
    set('speed', s.paused ? '❚❚' : s.speed + '×');
    set('season', SEASON_E[s.season || 0]);
    k('speed').forEach((el) => el.classList.toggle('paused', !!s.paused));
    if (LH.audio) LH.audio.setEnv(nightNow, s.fx && s.fx.rain);
    $('#coach').hidden = !(s.tutorial === 0 && UI.mode === 'idle' && !UI.sheet && !document.body.classList.contains('menu'));
    for (const f of UI.frameHooks) f(s);
  };
  UI.frameHooks = []; // run four times a second with the clock (news.js: weather chip, newspaper button)
  UI.tapHooks = []; // (sx, sy, tx, ty) => true when a map tap was handled (news.js: follow a citizen)
  UI.goalClicks = []; // (e) => true when a click in the goals or Guide sheets was handled
  UI.albumTabs = []; // extra Guide tabs: { id, name, html() }
  UI.journalFmt = {}; // journal key => (p) => text, for entries with parameters (trade.js: orders, streets)
  UI.econClicks = []; // (e) => true when a click in the Production tab was handled (trade.js: orders)

  // ---------- sheet system ------------------------------------------------------------
  function openSheet(kind, arg) {
    const first = !UI.sheet;
    UI.sheet = kind; UI.sheetArg = arg; UI.sheetLive = null;
    document.body.classList.add('sheet-open');
    const body = $('#sheetBody');
    body.innerHTML = '';
    const r = RENDERERS[kind];
    if (r) r(body, arg);
    hydrateIcons(body);
    requestAnimationFrame(() => { UI.sheetTall = !!UI.sheet && $('#sheet').offsetHeight > innerHeight * 0.55; });
    if (first) sfx('open');
    $$('#nav [data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === kind));
    for (const f of UI.sheetHooks) try { f(kind, arg, first); } catch (e) { console.error(e); }
  }
  UI.sheetHooks = []; UI.closeHooks = []; // zprop10.js: the half-height info sheet and its camera
  function closeSheet(silent) {
    if (!UI.sheet) return;
    UI.sheet = null; UI.sheetLive = null;
    document.body.classList.remove('sheet-open');
    if (!silent) sfx('close');
    $$('#nav [data-nav]').forEach((b) => b.classList.remove('on'));
    if (UI.mode === 'idle') R().selected = null;
    if (UI.mode !== 'line') R().showLines = false;
    if (UI.mode === 'land' && !silent) setMode('idle');
    for (const f of UI.closeHooks) try { f(); } catch (e) { console.error(e); }
  }
  UI.openSheet = openSheet; UI.closeSheet = closeSheet;
  function rerender() { if (UI.sheet) { const y = $('#sheetBody').scrollTop; openSheet(UI.sheet, UI.sheetArg); $('#sheetBody').scrollTop = y; } }
  UI.rerender = rerender;

  const RENDERERS = {};
  UI.RENDERERS = RENDERERS; UI.icon = icon;
  UI.infoHooks = []; UI.infoWire = [];

  // ---------- build sheet ------------------------------------------------------------------
  function statLine(def, lv) {
    const Lv = def.lv[lv || 0];
    if (def.tool) return `${coin}${def.cost} / ${LH.lang === 'tr' ? 'kare' : 'tile'}`;
    if (def.proc) return `${goodName(def.proc.in)} → ${goodName(def.proc.out)}`;
    if (def.port) return t('withPort').split(':')[0];
    if (def.perk) return `★ ${t('attraction')} +${def.tour}`;
    if (def.beds && !Lv.pop) return `${Lv.beds || def.beds} ${t('beds').toLowerCase()} · +${Lv.inc} ${t('goldMin')}`;
    if (def.cat === 'homes') return `+${Lv.pop} ${t('residents')}`;
    if (def.cat === 'shops' || def.cat === 'industry') return `+${Lv.inc} ${t('goldMin')} · ${Lv.jobs} ${t('jobs')}`;
    if (def.trash && def.cat === 'utilities') { const tn = def.trash[Math.min(def.trash.length - 1, lv || 0)]; return `${Lv.pwS ? `+${Lv.pwS} ${t('power').toLowerCase()} · ` : ''}${tn} ${LH.lang === 'tr' ? 't çöp/gün' : 't rubbish/day'}`; }
    if (def.cat === 'utilities') return Lv.pwS ? `+${Lv.pwS} ${t('power').toLowerCase()}` : `+${Lv.waS} ${t('water').toLowerCase()}`;
    if (def.cat === 'services') return `+${(Lv.hap && Lv.hap.v) || 5} ${t('happiness')} · ${t('radius')} ${(Lv.hap && Lv.hap.r) || '∞'}`;
    if (def.cat === 'roads') return def.road ? (LH.lang === 'tr' ? 'Binaları bağlar' : 'Connects buildings') : `+${(Lv.hap && Lv.hap.v) || 1} ${t('happiness')}`;
    return `+${(Lv.hap && Lv.hap.v) || 1} ${t('happiness')}`;
  }
  UI.statLine = statLine;
  // the build cards show the same facts as small icon chips that never break onto a second line
  function statChips(def, lv) {
    const Lv = def.lv[lv || 0], tr = LH.lang === 'tr', c = [];
    const chip = (k, icon, txt) => c.push(`<span class="${k}">${icon ? ic(icon) : ''}${txt}</span>`);
    const per = tr ? '/dk' : '/min';
    const hap = () => chip('h', 'face', `+${(Lv.hap && Lv.hap.v) || 1}`);
    if (def.tool) chip('w', '', `${coin}${def.cost} / ${tr ? 'kare' : 'tile'}`);
    else if (def.proc) chip('r', '', `${goodName(def.proc.in)} → ${goodName(def.proc.out)}`);
    else if (def.port) chip('r', 'boat', t('withPort').split(':')[0]);
    else if (def.perk) chip('w', 'star', `+${def.tour} ${t('attraction').toLowerCase()}`);
    else if (def.beds && !Lv.pop) { chip('r', 'home', `${Lv.beds || def.beds}`); chip('w', '', `${coin}+${Lv.inc}${per}`); }
    else if (def.cat === 'homes') chip('h', 'person', `+${Lv.pop}`);
    else if (def.cat === 'shops' || def.cat === 'industry') { chip('w', '', `${coin}+${Lv.inc}${per}`); chip('r', 'person', `${Lv.jobs} ${tr ? 'iş' : 'jobs'}`); }
    else if (def.trash && def.cat === 'utilities') { if (Lv.pwS) chip('p', 'bolt', `+${Lv.pwS}`); chip('r', 'trash', `${def.trash[Math.min(def.trash.length - 1, lv || 0)]} ${tr ? 't/gün' : 't/day'}`); }
    else if (def.cat === 'utilities') { if (Lv.pwS) chip('p', 'bolt', `+${Lv.pwS}`); else chip('a', 'drop', `+${Lv.waS}`); }
    else if (def.cat === 'services') { chip('h', 'face', `+${(Lv.hap && Lv.hap.v) || 5}`); chip('r', 'target', (Lv.hap && Lv.hap.r) ? `${Lv.hap.r} ${tr ? 'kare' : 'tiles'}` : (tr ? 'tüm şehir' : 'whole town')); }
    else if (def.cat === 'roads' && def.road) chip('r', 'road', tr ? 'Binaları bağlar' : 'Connects buildings');
    else hap();
    return c.join('');
  }
  UI.statChips = statChips;
  RENDERERS.build = function (body) {
    const s = S();
    UI.bq = '';
    body.innerHTML = `
      <div class="sh-head"><h2>${t('build')}</h2><span class="money">${coin}<span data-live="gold">${fmt(s.gold)}</span></span><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="brow12"><label class="bsearch">${ic('search')}<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${innerWidth < 381 ? (LH.lang === 'tr' ? 'Ara' : 'Search') : t('searchBuild')}" aria-label="${t('searchBuild')}"><button class="bclear" data-clear hidden aria-label="${t('close')}">${ic('close')}</button></label>
      <button class="edit10" data-edit>${ic('move')}<span>${LH.lang === 'tr' ? 'Düzenle' : 'Edit'}</span>${G().inv().length ? `<em>${G().inv().length}</em>` : ''}</button>${UI.planBtn ? UI.planBtn() : ''}</div>
      ${UI.planBanner ? UI.planBanner() : ''}
      <div class="chips"><button data-cat="fav" class="fav ${UI.cat === 'fav' ? 'on' : ''}">${ic('star')}${t('favRecent')}</button>${LH.CATS.map((c) => `<button data-cat="${c.id}" class="${UI.cat === c.id ? 'on' : ''}"><span class="d" style="background:${c.dot}"></span>${L(c.name)}</button>`).join('')}
        <button class="tool" data-tool="bulldoze">${ic('trash')}${t('bulldoze')}</button></div>
      <div class="cards"></div>`;
    renderCards(body);
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.querySelector('[data-edit]').onclick = () => { closeSheet(true); sfx('select'); setMode('edit'); }; // zedit.js
    const inp = body.querySelector('.bsearch input'), clr = body.querySelector('[data-clear]');
    inp.oninput = () => { UI.bq = inp.value; clr.hidden = !inp.value; body.classList.toggle('searching', !!inp.value.trim()); renderCards(body); };
    inp.onkeydown = (e) => { if (e.key === 'Enter') inp.blur(); };
    clr.onclick = (e) => { e.preventDefault(); inp.value = ''; inp.oninput(); };
    body.querySelector('.chips').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tool) { closeSheet(true); setMode(b.dataset.tool); return; }
      UI.cat = b.dataset.cat; sfx('tap');
      if (inp.value) { inp.value = ''; UI.bq = ''; clr.hidden = true; body.classList.remove('searching'); }
      $$('.chips button', body).forEach((x) => x.classList.toggle('on', x === b));
      renderCards(body);
    });
    const on = body.querySelector('.chips .on'), cw = on && on.parentNode;
    if (on && cw) { const r = on.offsetLeft + on.offsetWidth + 44; cw.scrollLeft = r <= cw.clientWidth ? 0 : Math.max(0, r - cw.clientWidth); }
    UI.sheetLive = () => {
      const el = body.querySelector('[data-live="gold"]'); if (el) el.textContent = fmt(S().gold);
      $$('.card[data-id]', body).forEach((c) => { const d = LH.DEFS[c.dataset.id]; const cs = c.querySelector('.cost'); if (cs) cs.classList.toggle('poor', S().gold < G().costOf(d)); });
    };
  };
  // search, favourites (meta.fav, every city) and recently placed (meta.recent)
  const norm = (x) => String(x).toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const favs = () => G().meta().fav || [];
  function noteRecent(id) { const m = G().meta(); m.recent = [id].concat((m.recent || []).filter((x) => x !== id)).slice(0, 8); G().saveMeta(); }
  function cardList() {
    const q = norm((UI.bq || '').trim());
    if (q) {
      const hit = LH.DEF_LIST.filter((d) => !(d.unlockHidden && !G().unlocked(d)) && norm(`${d.name.tr} ${d.name.en}`).includes(q));
      return hit.sort((a, b) => (G().unlocked(b) - G().unlocked(a)) || (norm(L(a.name)).indexOf(q) - norm(L(b.name)).indexOf(q)) || (a.cost - b.cost));
    }
    if (UI.cat === 'fav') {
      const f = favs(), r = (G().meta().recent || []).filter((i) => !f.includes(i));
      return f.concat(r).map((i) => LH.DEFS[i]).filter(Boolean);
    }
    const defs = LH.DEF_LIST.filter((d) => (d.tab || d.cat) === UI.cat);
    return defs.sort((a, b) => (G().unlocked(b) - G().unlocked(a)) || (a.stage - b.stage) || (a.cost - b.cost));
  }
  function renderCards(body) {
    const s = S();
    const wrap = body.querySelector('.cards');
    const defs = cardList(), fv = favs();
    if (!defs.length) { wrap.innerHTML = `<p class="cards-empty">${UI.bq && UI.bq.trim() ? t('searchNone') : t('favEmpty')}</p>`; wrap.onclick = null; return; }
    wrap.innerHTML = defs.map((d) => {
      const un = G().unlocked(d);
      const lockTxt = d.lockLabel ? `${ic(d.iap ? 'star' : 'lock')} ${L(d.lockLabel)}` : d.iap ? `${ic('star')} ${t('founderShort')}` : G().banned(d) ? t('banned') : d.unlock ? t('missionReward') : t('unlocksAt', { s: L(LH.STAGES[d.stage].name) });
      const isNew = un && d.stage === s.stage && s.stage > 0 && !d.unlock;
      return `<button class="card ${un ? '' : 'locked'}" data-id="${d.id}">
        <div class="th"><img alt="" src="${R().thumb(d.id, 0)}"></div><span class="fstar ${fv.includes(d.id) ? 'on' : ''}" data-fav="${d.id}" role="button" aria-label="${t('favAdd')}">${ic('star')}</span>
        ${d.size > 1 ? `<span class="sz">${d.size}×${d.size}</span>` : ''}${isNew ? `<span class="new">${LH.lang === 'tr' ? 'YENİ' : 'NEW'}</span>` : ''}
        <div class="bd"><b>${L(d.name)}</b><p>${L(d.desc)}</p><span class="stat c11" title="${statLine(d, 0).replace(/<[^>]+>/g, '').replace(/"/g, '')}">${statChips(d, 0)}</span>
        ${un ? (d.unique && s.blist.some((b) => b.id === d.id) ? `<span class="lock built">${ic('check')} ${t('completed')}</span>` : `<span class="cost ${s.gold < G().costOf(d) ? 'poor' : ''}">${coin}${fmt(G().costOf(d))}${G().costOf(d) > d.cost ? '<i class="infl">↑</i>' : ''}</span>`) : `<span class="lock">${lockTxt}</span>`}</div></button>`;
    }).join('');
    if (UI.cardsHook) try { UI.cardsHook(wrap, body); } catch (e) { console.error(e); }
    wrap.scrollLeft = 0; // after the hook: a card added in front would otherwise keep the strip scrolled
    if (UI.flashId) {
      const c = wrap.querySelector(`[data-id="${UI.flashId}"]`);
      UI.flashId = null;
      if (c) requestAnimationFrame(() => { wrap.scrollLeft = Math.max(0, c.offsetLeft - 20); c.classList.add('flash'); });
    }
    wrap.onclick = (e) => {
      if (UI.cardTap && UI.cardTap(e)) return; // zfeat12.js: plan mode, "on the map"
      const fs = e.target.closest('[data-fav]');
      if (fs) {
        const m = G().meta(), id = fs.dataset.fav, f = m.fav || [];
        m.fav = f.includes(id) ? f.filter((x) => x !== id) : [id].concat(f);
        G().saveMeta(); sfx('tap'); haptic('selection');
        fs.classList.toggle('on', m.fav.includes(id));
        if (m.fav.includes(id)) toast(`${ic('star')} ${t('favAdded', { b: L(LH.DEFS[id].name) })}`, 'good', 1500);
        if (UI.cat === 'fav' && !(UI.bq || '').trim()) renderCards(body);
        return;
      }
      const c = e.target.closest('.card'); if (!c) return;
      const d = LH.DEFS[c.dataset.id];
      if (d.iap && !G().unlocked(d)) { sfx('tap'); openSheet('store'); return; }
      if (!G().unlocked(d) && d.lockHint) { sfx('tap'); haptic('light'); toast(L(d.lockHint), '', 3200); return; }
      if (!G().unlocked(d)) { sfx('error'); haptic('light'); toast(G().banned(d) ? t('banned') : d.unlock ? t('missionReward') : t('needsStage', { s: L(LH.STAGES[d.stage].name) })); return; }
      sfx('select'); haptic('light');
      closeSheet(true);
      noteRecent(d.id);
      startPlacing(d);
    };
  }

  // ---------- placing --------------------------------------------------------------------
  function setMode(m) {
    if (m === 'idle' && UI.fromInv) m = 'edit'; // leaving a piece from the inventory goes back to edit mode (zedit.js)
    if (m !== 'place') { UI.fromInv = false; UI.fromPlan = false; }
    UI.mode = m;
    UI.panLock = false;
    document.body.classList.toggle('placing', m === 'place' || m === 'bulldoze' || m === 'move' || m === 'land' || m === 'line' || m === 'edit' || m === 'grid' || m === 'row' || m === 'brush' || m === 'apaint');
    R().landMode = m === 'land';
    if (m === 'line') { UI.lineDraft = UI.lineDraft || []; R().lineDraft = UI.lineDraft; R().showLines = true; }
    else { UI.lineDraft = null; R().lineDraft = null; R().showLines = false; }
    if (m !== 'place' && m !== 'move') R().ghost = null;
    if (m !== 'bulldoze') R().highlight = null;
    if (m === 'idle') { UI.def = null; UI.moving = null; $('#pbar').hidden = true; }
    else { $('#pbar').hidden = false; updateBar(); }
    if (m === 'bulldoze') { UI.bdTarget = null; }
    for (const f of UI.modeHooks) try { f(m); } catch (e) { console.error(e); }
  }
  UI.modeHooks = []; // zprop10.js (land card), zedit.js (edit mode)
  UI.setMode = setMode;
  function startPlacing(def) {
    UI.def = def;
    setMode('place');
    // drop ghost near the centre of the screen
    const [w, h] = R().size();
    const [u, v] = R().screenToTile(w / 2, h * 0.46);
    if (!def.quick) { const sp = G().findSpot(def.id, u - Math.floor(def.size / 2), v - Math.floor(def.size / 2)); setGhost(...(sp || [u, v])); }
    else R().ghost = { def, x: null, y: null, ok: true };
    updateBar();
  }
  function setGhost(x, y) {
    const def = UI.mode === 'move' ? LH.DEFS[UI.moving.id] : UI.def;
    const chk = UI.fromPlan && UI.mode === 'place' ? UI.planCheck(def.id, x, y) : G().canPlace(def.id, x, y, UI.mode === 'move' ? UI.moving : UI.fromInv ? {} : null);
    R().ghost = { def, x, y, ok: chk.ok, chk, lv: UI.mode === 'move' ? UI.moving.lv : 0, moving: UI.mode === 'move' ? UI.moving : null };
    updateBar();
  }
  UI.setGhost = setGhost;
  UI.updateBar = () => updateBar();
  UI.startPlacing = startPlacing;
  function updateBar() {
    const bar = $('#pbar');
    const ok = $('#pbOk');
    const sub = bar.querySelector('.psub');
    sub.className = 'psub';
    // bulldozing gets a red bar of its own, so it never looks like building
    const dz = UI.mode === 'bulldoze', th = bar.querySelector('.pthumb');
    if (bar.classList.contains('dz11') !== dz) { bar.classList.toggle('dz11', dz); th.innerHTML = dz ? ic('trash') : ''; if (dz) th.style.backgroundImage = 'none'; }
    if (UI.mode === 'place' || UI.mode === 'move') {
      const def = UI.mode === 'move' ? LH.DEFS[UI.moving.id] : UI.def;
      bar.querySelector('.pthumb').style.backgroundImage = `url("${R().thumb(def.id, UI.mode === 'move' ? UI.moving.lv : 0)}")`;
      bar.querySelector('.ptitle').innerHTML = `${L(def.name)} ${UI.mode === 'move' ? '' : `${coin}${fmt(G().costOf(def))}`}`;
      const g = R().ghost;
      if (def.quick && UI.mode === 'place') {
        sub.textContent = def.paint ? t('dragToPaint') : t('tapToPlace');
        ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = t('done');
      } else {
        ok.hidden = false;
        ok.querySelector('span').textContent = UI.mode === 'move' ? t('move') : t('confirm');
        if (g && g.chk) {
          const c = g.chk;
          if (c.ok) { sub.textContent = c.clear ? t('clearTrees', { n: c.clear }) : t('valid'); sub.classList.add('good'); }
          else { sub.textContent = t(c.reason); sub.classList.add('bad'); }
          ok.disabled = !c.ok;
        } else { sub.textContent = t('tapToPlace'); ok.disabled = true; }
      }
      if (UI.mode === 'place' && UI.barExtra) UI.barExtra(def, g, sub);
    } else if (UI.mode === 'bulldoze') {
      const b = UI.bdTarget, tr = LH.lang === 'tr';
      bar.querySelector('.ptitle').innerHTML = `${t('bulldoze')}<span class="rf">${b && b.bt > 0 ? (tr ? '%90 geri gelir' : '90% comes back') : (tr ? 'yarısı geri gelir' : 'half comes back')}</span>`;
      if (b) {
        sub.innerHTML = `${L(LH.DEFS[b.id].name)} · ${t('refund')} ${coin}+${fmt(G().refundOf(b))}`;
        ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = t('demolish');
      } else { sub.textContent = tr ? 'Yapıya dokun ve onayla · yolları sürükle' : 'Tap a building and confirm · drag over roads'; ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = t('done'); }
    } else if (UI.mode === 'line') {
      const d = UI.lineDraft || [];
      bar.querySelector('.pthumb').style.backgroundImage = `url("${R().thumb('busstop', 0)}")`;
      bar.querySelector('.ptitle').innerHTML = `${ic('road')} ${t('newLine')}`;
      sub.textContent = d.length ? `${t('lineStops', { n: d.length })} · ${t('lineHint')}` : t('lineHint');
      if (d.length >= 2) sub.classList.add('good');
      ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = t('done');
    } else if (UI.mode === 'land') {
      bar.querySelector('.pthumb').style.backgroundImage = `url("${R().thumb('tree', 0)}")`;
      bar.querySelector('.ptitle').innerHTML = `${ic('map')} ${t('buyLand')}`;
      sub.textContent = t('landHint');
      ok.hidden = false; ok.disabled = false; ok.querySelector('span').textContent = t('done');
    }
    if (UI.editBar) UI.editBar(bar, sub, ok); // zedit.js: the edit bar, and the inventory count while placing from it
    const pan = $('#pbPan');
    pan.hidden = !UI.canPaint();
    bar.classList.toggle('compact', UI.canPaint() && !['grid', 'row', 'brush', 'apaint'].includes(UI.mode)); // the grid bar keeps the word on its button
    pan.classList.toggle('on', !!UI.panLock);
    if (UI.panLock && UI.canPaint()) { sub.className = 'psub good'; sub.textContent = t('panOn'); }
    hydrateIcons(bar);
  }
  function confirmPlace() {
    const g = R().ghost;
    if (UI.mode === 'move') {
      if (!g || !g.ok) return;
      const r = G().move(UI.moving, g.x, g.y);
      if (r.ok) { sfx('build'); haptic('medium'); setMode('idle'); refreshHUD(); }
      return;
    }
    if (!g || !g.ok || !UI.def) return;
    if (UI.fromInv) { UI.invPlace(g.x, g.y); return; }
    if (UI.fromPlan) { UI.planPlace(g.x, g.y); return; }
    const r = G().place(UI.def.id, g.x, g.y);
    if (r.ok) {
      sfx('build'); haptic('medium');
      if (r.b && r.b.bt > 0) toast(`${ic('cube')} ${t('building')} · ${Math.ceil(r.b.bt)}s`, '', 1800);
      if (UI.def.unique) { setMode('idle'); refreshHUD(); return; }
      if (UI.afterPlace) UI.afterPlace(UI.def, g.x, g.y); // zfeat13.js: the mirrored copies
      refreshHUD();
      // keep the tool active for quick repeats; hop the ghost to the nearest free lot
      const spot = G().findSpot(UI.def.id, g.x, g.y);
      if (spot) setGhost(spot[0], spot[1]); else setGhost(g.x, g.y);
    } else { sfx('error'); toast(t(r.reason), 'bad'); }
  }
  // a lamp or a bench on a street goes on the kerb nearest to the finger (game.js kerbPick)
  function tryQuick(x, y, fromDrag) {
    const f = [UI.paintF, UI.tapF].find((q) => q && Math.floor(q[0]) === x && Math.floor(q[1]) === y);
    G().kerbHint = f ? [f[0] - x, f[1] - y] : null;
    try { return tryQuick0(x, y, fromDrag); } finally { G().kerbHint = null; }
  }
  function tryQuick0(x, y, fromDrag) {
    const def = UI.def;
    if (UI.fromInv) return UI.invPlace(x, y, fromDrag);
    const r = G().canPlace(def.id, x, y);
    if (!r.ok) {
      if (!fromDrag || r.reason === 'tooPoor') { if (!fromDrag) { sfx('error'); toast(t(r.reason), 'bad', 1500); } }
      return false;
    }
    G().place(def.id, x, y);
    sfx(def.tool ? 'build' : def.cat === 'roads' ? 'road' : 'plant');
    haptic('light');
    refreshHUD();
    return true;
  }

  // ---------- map input hooks ------------------------------------------------------------
  UI.canPaint = function () { return (UI.mode === 'place' && UI.def && UI.def.paint) || UI.mode === 'bulldoze' || UI.mode === 'edit' || UI.mode === 'grid' || UI.mode === 'row' || UI.mode === 'brush' || UI.mode === 'apaint'; };
  // one-finger drag paints unless the hand button switched it to panning the map
  UI.isPaintMode = function () { return UI.canPaint() && !UI.panLock; };
  UI.ghostHit = function (sx, sy) {
    const g = R().ghost;
    if (!g || g.x == null || (UI.mode !== 'place' && UI.mode !== 'move') || (UI.def && UI.def.quick)) return false;
    const [u, v] = R().screenToTileF(sx, sy);
    const s = g.def.size;
    return u >= g.x - 0.6 && u <= g.x + s + 0.6 && v >= g.y - 0.6 && v <= g.y + s + 0.6;
  };
  UI.dragGhost = function (sx, sy) {
    const g = R().ghost; if (!g) return;
    const [u, v] = R().screenToTileF(sx, sy);
    const x = Math.round(u - g.def.size / 2), y = Math.round(v - g.def.size / 2);
    if (x !== g.x || y !== g.y) { setGhost(x, y); haptic('selection'); }
  };
  UI.paint = function (x, y, first) {
    if (UI.paintHook) { const r = UI.paintHook(x, y, first); if (r !== undefined) return r; } // zfeat13.js: street, brush, area paint
    if (UI.mode === 'place') return tryQuick(x, y, !first);
    if (UI.mode === 'edit') return UI.editPaint(x, y, first);
    if (UI.mode === 'grid') return UI.gridPaint(x, y, first);
    if (UI.mode === 'bulldoze') {
      let b = G().at(x, y);
      const kb = b && LH.DEFS[b.id].road && (G().sub2At(x, y) || G().subAt(x, y));
      if (kb && G().kerbItem(kb.id)) b = kb; // a lamp or a bench on the pavement goes first, the street stays
      if (b) {
        const d = LH.DEFS[b.id];
        if (d.quick || d.cat === 'roads') { const rf = G().demolish(b); sfx('demolish'); haptic('light'); R().floater(x, y, '+' + rf, '#4a6f53'); refreshHUD(); return true; }
        if (first) { UI.bdTarget = b; R().highlight = b; updateBar(); haptic('light'); }
        return false;
      }
      if (G().clearTree(x, y)) { sfx('demolish'); refreshHUD(); return true; }
      if (first) { UI.bdTarget = null; R().highlight = null; updateBar(); }
    }
    return false;
  };
  UI.tap = function (sx, sy) {
    if (LH.audio) LH.audio.unlock();
    UI.tapF = R().screenToTileF(sx, sy); UI.paintF = null;
    const [x, y] = R().screenToTile(sx, sy);
    const s = S();
    if (UI.modeTap && UI.modeTap(x, y, sx, sy)) return; // zfeat13.js
    if (UI.mode === 'place') {
      if (UI.def.quick) { UI.paint(x, y, true); return; }
      const g = R().ghost;
      if (g && g.x != null && UI.ghostHit(sx, sy) && g.ok) { confirmPlace(); return; }
      const [u, v] = R().screenToTileF(sx, sy);
      setGhost(Math.round(u - UI.def.size / 2), Math.round(v - UI.def.size / 2));
      sfx('tap');
      return;
    }
    if (UI.mode === 'move') {
      const g = R().ghost;
      if (g && UI.ghostHit(sx, sy) && g.ok) { confirmPlace(); return; }
      const [u, v] = R().screenToTileF(sx, sy);
      const sz = LH.DEFS[UI.moving.id].size;
      setGhost(Math.round(u - sz / 2), Math.round(v - sz / 2));
      return;
    }
    if (UI.mode === 'bulldoze') { UI.paint(x, y, true); return; }
    if (UI.mode === 'edit') { UI.editTap(x, y, sx, sy); return; }
    if (UI.mode === 'grid') { UI.gridTap(x, y); return; }
    if (UI.mode === 'line') {
      let b = G().at(x, y);
      if (!(b && (b.id === 'busstop' || b.id === 'tramstop'))) b = G().subAt && G().subAt(x, y); // a stop on the kerb of a road
      if (b && (b.id === 'busstop' || b.id === 'tramstop')) {
        // a line is all bus stops or all tram stops
        const f = UI.lineDraft.length && s.byUid.get(UI.lineDraft[0]);
        if (f && f.id !== b.id) { sfx('error'); toast(LH.lang === 'tr' ? 'Bir hat ya otobüs ya da tramvay duraklarından oluşur.' : 'A line uses only bus stops or only tram stops.', '', 2000); return; }
        const i = UI.lineDraft.indexOf(b.uid);
        if (i >= 0) UI.lineDraft.splice(i, 1); else UI.lineDraft.push(b.uid);
        sfx('tap'); haptic('selection'); updateBar();
      } else toast(t('lineHint'), '', 1500);
      return;
    }
    if (UI.mode === 'idle') {
      for (const f of UI.tapHooks) if (f(sx, sy, x, y)) return;
      if (R().starAt && R().starAt(sx, sy)) { makeWish(sx, sy); return; }
      const fd = (R().findAt && R().findAt(sx, sy)) || (G().findAtTile && G().findAtTile(x, y));
      if (fd) { collectFind(fd); return; }
      const bu = R().bubbleAt && R().bubbleAt(sx, sy);
      const hb = bu && s.byUid.get(bu);
      if (hb) { sfx('select'); haptic('light'); R().selected = hb; openSheet('info', hb); return; }
    }
    const [px, py] = LH.world.plotOf(x, y);
    if (UI.mode === 'land') {
      if (!LH.world.plotUnlocked(px, py)) openLand(px, py);
      else if (RENDERERS.districts) { sfx('select'); openSheet('districts', { px, py }); }
      return;
    }
    // idle
    let b = G().at(x, y);
    const pb = b && G().subAt && G().subAt(x, y); // a lamp and a bench on one tile: take the one under the finger
    if (pb && pb.id === 'busstop') b = pb; // a kerb stop on a road: the road itself has nothing to show
    else if (pb && R().pickPair) b = R().pickPair(b, pb, sx, sy);
    if (b) { sfx('select'); haptic('light'); R().selected = b; openSheet('info', b); return; }
    if (!LH.world.plotUnlocked(px, py)) {
      if (LH.world.plotBuyable(px, py)) openLand(px, py);
      else toast(t('notAdjacent'));
      return;
    }
    const fire = (s.fires || []).find((f) => Math.abs(f.x - x) <= 1 && Math.abs(f.y - y) <= 1);
    if (fire) { sfx('select'); haptic('light'); openSheet('fire', fire); return; }
    const tl = LH.world.tile(x, y);
    if (tl.nat && !s.cleared.has(x + ',' + y)) { openSheet('tree', { x, y }); return; }
    if (UI.sheet) closeSheet();
  };
  function openLand(px, py) { sfx('select'); openSheet('land', { px, py }); }

  // ---------- info sheet -------------------------------------------------------------------
  RENDERERS.info = function (body, b) {
    const s = S();
    if (!s.byUid.has(b.uid)) { closeSheet(true); return; }
    const def = LH.DEFS[b.id], lv = b.lv || 0, Lv = def.lv[lv];
    const max = def.lv.length;
    const lvName = def.lvName ? L(def.lvName[lv]) : L(def.name);
    let status = `<div class="status ok">${ic('check')}${t('ok')}</div>`;
    if (b.warn === 'road') status = `<div class="status bad">${ic('road')}${t('noRoad')}</div>`;
    else if (b.warn === 'power') status = `<div class="status bad">${ic('bolt')}${t('noPower')}</div>`;
    else if (b.warn === 'water') status = `<div class="status bad">${ic('drop')}${t('noWater')}</div>`;
    if (def.cat === 'roads' || def.cat === 'nature' || def.cat === 'decor') status = '';
    const building = b.bt > 0;
    const prog = building ? Math.round((1 - b.bt / (b.btT || b.bt)) * 100) : 100;
    if (building) status = `<div class="status build">${ic('cube')}${t('building')} · ${prog}%<span style="margin-left:auto">${Math.ceil(b.bt)}s</span></div>`;
    const rq = s.requests.find((r) => r.uid === b.uid);
    const rtp = rq && LH.REQUESTS.find((x) => x.id === rq.id);
    if (rtp) status += `<div class="req-card"><span class="emo">${rtp.e}</span><div><b>${L(rtp.text)}</b><small>${LH.lang === 'tr' ? 'Ödül' : 'Reward'}: ${coin}+${fmt(60 + 70 * s.stage)}</small></div></div>`;
    const cells = [];
    if (Lv.pop) cells.push([t('capacity'), `${Lv.pop} ${t('residents')}`]);
    if (def.cat === 'homes') cells.push([t('happy'), `${Math.round(b.happy || 0)}%`]);
    if (Lv.jobs) cells.push([t('jobs'), Lv.jobs]);
    if (Lv.inc) cells.push([t('income'), `+${fmt(b.inc != null ? b.inc : Lv.inc)} ${t('perMin')}`]);
    if (Lv.upk) cells.push([t('upkeep'), `−${fmt(Lv.upk)} ${t('perMin')}`]);
    if (Lv.pwS) cells.push([t('power'), `+${Lv.pwS} ${t('supply')}`]);
    if (Lv.waS) cells.push([t('water'), `+${Lv.waS} ${t('supply')}`]);
    if (Lv.pw) cells.push([t('power'), `${Lv.pw} ${t('use')}`]);
    if (Lv.wa) cells.push([t('water'), `${Lv.wa} ${t('use')}`]);
    if (Lv.hap) cells.push([t('happy'), `+${Lv.hap.v} · ${t('radius')} ${Lv.hap.r}`]);
    if (Lv.pol) cells.push([t('pollution'), `${Lv.pol.v > 0 ? '+' : ''}${Lv.pol.v} · ${t('radius')} ${Lv.pol.r}`]);
    if (def.goods) cells.push([t('production'), `${goodDot(def.goods.k)}${Math.round(def.goods.n * (1 + 0.5 * lv))} ${goodName(def.goods.k)}${t('perMinS')}`]);
    if (def.proc) {
      const ch = (s.econ.chains || []).find((c) => c.in === def.proc.in);
      cells.push([t('chains'), `${goodName(def.proc.in)} → ${goodName(def.proc.out)}`]);
      cells.push([t('processed'), `${Math.round(ch ? ch.used : 0)} / ${Math.round(ch ? ch.cap : (Lv.cap || def.proc.cap))}${t('perMinS')}`]);
    }
    if (def.beds || Lv.beds) cells.push([t('beds'), Lv.beds || def.beds]);
    if (def.tour) cells.push([t('attraction'), '+' + def.tour]);
    if (def.rp) cells.push([t('rpMin'), '+' + def.rp]);
    const up = G().upgradeCost(b);
    let upHtml = '';
    if (up != null) {
      const N = def.lv[lv + 1];
      const gain = [];
      if (N.pop) gain.push(`+${N.pop - (Lv.pop || 0)} ${t('residents')}`);
      if (N.inc) gain.push(`+${N.inc - (Lv.inc || 0)} ${t('goldMin')}`);
      if (N.pwS) gain.push(`+${N.pwS - (Lv.pwS || 0)} ${t('power').toLowerCase()}`);
      if (N.waS) gain.push(`+${N.waS - (Lv.waS || 0)} ${t('water').toLowerCase()}`);
      if (N.hap && !N.pop && !N.inc) gain.push(`+${N.hap.v} ${t('happiness')}`);
      const nm = def.lvName ? L(def.lvName[lv + 1]) : `${t('level')} ${lv + 2}`;
      upHtml = `<div class="upcard"><div class="t"><b>${nm}</b>${gain.join(' · ')}</div><button class="btn primary" data-up ${s.gold < up ? 'disabled' : ''}>${ic('up')}${coin}${fmt(up)}</button></div>`;
    } else if (max > 1) upHtml = `<div class="upcard"><div class="t"><b>${t('maxLevel')}</b>${lvName}</div>${ic('star')}</div>`;
    if (building) {
      const fc = G().finishCost(b);
      upHtml = `<div class="upcard"><div class="t"><b>${t('finishNow')}</b><span class="meter amber"><span style="width:${prog}%"></span></span></div><button class="btn primary" data-finish ${s.gold < fc ? 'disabled' : ''}>${coin}${fmt(fc)}</button></div>`;
    }
    let extra = '';
    if (def.port) extra += `<div class="status ok">${ic('check')}${t('withPort')}</div>`;
    if (def.proc && !s.econ.port) extra += `<div class="status warn">${ic('info')}${t('noPort')}</div>`;
    if (def.perk) extra += `<div class="status ok">${ic('star')}${L(def.desc)}</div>`;
    if (def.rp) extra += `<div class="actions" style="margin-bottom:12px"><button class="btn" data-research>${ic('key')}${t('research')}</button></div>`;
    if (!building) extra += setInfo(b);
    for (const f of UI.infoHooks) extra += f(b, def, building) || '';
    if (!building && ['cityhall', 'plaza', 'park', 'bigpark'].includes(b.id)) extra += festCard();
    if ((b.id === 'busstop' || b.id === 'tramstop') && !building) {
      const mine = s.lines.filter((l) => l.stops.includes(b.uid));
      extra += `<div class="group"><h3>${t('lines')}</h3>${mine.map((l) => `<div class="line"><span class="ldot" style="background:${l.c}"></span><span class="k">${t('lineStops', { n: l.stops.length })}${G().linePath(l) ? '' : ` · <em class="neg">${t('noPath')}</em>`}</span><button class="btn sm danger" data-delline="${l.id}" aria-label="${t('delLine')}">${ic('trash')}</button></div>`).join('') || `<div class="line"><span class="k">${t('lineHint')}</span></div>`}
        <div style="padding:6px 0 12px"><button class="btn dark" style="width:100%" data-newline>${ic('plus')}${t('newLine')}</button></div></div>`;
      R().showLines = true;
    }
    body.innerHTML = `
      <div class="info-hero"><img src="${R().thumb(b.id, lv, 0, b.paint)}" alt=""><div style="flex:1"><h2>${L(def.name)}</h2>
        <div class="lvdots">${max > 1 ? def.lv.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('') + `<span>${t('level')} ${lv + 1}</span>` : `<span>${L((LH.CATS.find((c) => c.id === (def.tab || def.cat)) || LH.CATS.find((c) => c.id === def.cat)).name)}</span>`}</div>
        ${def.lvName ? `<div class="lvdots"><span>${lvName}</span></div>` : ''}</div><button class="xbtn" data-x>${ic('close')}</button></div>
      ${status}
      ${cells.length ? `<div class="grid2">${cells.map(([a, v]) => `<div><small>${a}</small><b>${v}</b></div>`).join('')}</div>` : ''}
      ${upHtml}${extra}
      <div class="actions act11"><button class="btn" data-move>${ic('move')}${t('move')}</button><button class="btn aw11" data-away>${ic('cube')}<span>${LH.lang === 'tr' ? 'Envantere al' : 'Put away'}</span></button><button class="btn danger" data-del>${ic('trash')}${t('demolish')} <small>+${fmt(G().refundOf(b))}</small></button></div>`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    const ub = body.querySelector('[data-up]');
    if (ub) ub.onclick = () => {
      if (G().upgrade(b)) { sfx('upgrade'); haptic('medium'); refreshHUD(); rerender(); }
      else { sfx('error'); toast(t('tooPoor'), 'bad'); }
    };
    const fb = body.querySelector('[data-finish]');
    if (fb) fb.onclick = () => { if (G().finishNow(b)) { sfx('upgrade'); haptic('medium'); refreshHUD(); rerender(); } else { sfx('error'); toast(t('tooPoor'), 'bad'); } };
    wireFest(body);
    for (const f of UI.infoWire) f(body, b);
    const rb = body.querySelector('[data-research]');
    if (rb) rb.onclick = () => { UI.eTab = 'research'; openSheet('economy'); };
    const nl = body.querySelector('[data-newline]');
    if (nl) nl.onclick = () => { closeSheet(true); R().selected = null; UI.lineDraft = [b.uid]; setMode('line'); };
    $$('[data-delline]', body).forEach((x) => (x.onclick = () => { G().delLine(+x.dataset.delline); sfx('demolish'); haptic('light'); rerender(); }));
    body.querySelector('[data-move]').onclick = () => {
      closeSheet(true); UI.moving = b; setMode('move'); setGhost(b.x, b.y); R().selected = null;
    };
    // put it in the inventory (zedit.js): nothing is lost, it can go down again anywhere from Build › Edit
    body.querySelector('[data-away]').onclick = () => {
      const r = G().stash(b);
      if (!r.ok) { if (!r.reason) return; sfx('error'); toast(r.reason === 'stillBuilding' ? (LH.lang === 'tr' ? 'Hâlâ yapılıyor — bitince envantere alabilirsin' : 'Still being built — put it away when it is finished') : t(r.reason), 'bad', 1800); return; }
      sfx('demolish'); haptic('medium'); R().floater(b.x, b.y, '↓', '#3c78be'); R().selected = null; closeSheet(true); refreshHUD();
      const n = G().inv().length;
      toast(`${ic('cube')} ${LH.lang === 'tr' ? `Envantere alındı${n > 1 ? ` (${n} parça)` : ''} · İnşa › Düzenle'den geri koy` : `Put away${n > 1 ? ` (${n} pieces)` : ''} · put it back from Build › Edit`}`, 'good', 2400);
    };
    const del = body.querySelector('[data-del]');
    del.onclick = () => {
      if (!del.dataset.sure) { del.dataset.sure = 1; del.innerHTML = `${ic('trash')}${t('yes')}?`; haptic('light'); return; }
      const rf = G().demolish(b); sfx('demolish'); haptic('heavy'); R().floater(b.x, b.y, '+' + fmt(rf)); R().selected = null; closeSheet(true); refreshHUD();
    };
    let last = 0;
    UI.sheetLive = () => { if (++last % 3 === 0 && !body.querySelector('[data-del][data-sure]')) { const y = $('#sheetBody').scrollTop; RENDERERS.info(body, b); hydrateIcons(body); $('#sheetBody').scrollTop = y; } };
  };
  RENDERERS.fire = function (body, f) {
    const s = S();
    if (!(s.fires || []).includes(f)) { closeSheet(true); return; }
    const near = G().fireStationNear(f.x, f.y), left = Math.max(0, Math.ceil(f.until - s.simT)), c = G().douseCost();
    const state = f.byHand ? t('fireHand') : f.saved ? t('fireTruck') : t('fireBurning', { s: left });
    body.innerHTML = `<div class="sh-head"><h2>🔥 ${t('fire')}<small>${L(LH.BIOMES[LH.world.tile(f.x, f.y).biome].name)}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="fire-card ${f.saved ? 'safe' : ''}"><span class="fe">${f.byHand ? '💧' : f.saved ? '🚒' : '🔥'}</span><div><b>${state}</b><small>${t('fireSafe')}</small></div></div>
      ${f.saved ? '' : `<div class="actions"><button class="btn primary big" data-douse>💧 ${t('fireDouse')} · ${coin}${fmt(c)}</button></div>`}
      ${near ? '' : `<div class="fire-tip"><span>${t('fireTip')}</span>${goBtn('def:fire')}</div>`}`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    const d = body.querySelector('[data-douse]');
    if (d) d.onclick = () => { const r = G().douseFire(f); if (r.ok) { sfx('coin'); haptic('medium'); refreshHUD(); rerender(); } else { sfx('error'); toast(t('tooPoor'), 'bad'); } };
    const g = body.querySelector('[data-go]'); if (g) g.onclick = () => goTo(g.dataset.go);
    let n = 0;
    UI.sheetLive = () => { if (++n % 3 === 0) rerender(); };
  };
  RENDERERS.tree = function (body, { x, y }) {
    body.innerHTML = `<div class="sh-head"><h2>${t('forestTile')}<small>${L(LH.BIOMES[LH.world.tile(x, y).biome].name)}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="actions"><button class="btn dark" data-clear>${ic('trash')}${t('clearFor', { n: 10 })}</button></div>`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.querySelector('[data-clear]').onclick = () => { if (G().clearTree(x, y)) { sfx('demolish'); closeSheet(true); refreshHUD(); } else { sfx('error'); toast(t('tooPoor'), 'bad'); } };
  };

  // ---------- land -----------------------------------------------------------------------------
  RENDERERS.land = function (body, { px, py }) {
    const s = S(), Wo = LH.world;
    const p = Wo.getPlot(px, py);
    const bm = LH.BIOMES[p.biome];
    const cost = Wo.plotCost(px, py);
    const buyable = Wo.plotBuyable(px, py);
    const counts = {};
    for (let i = 0; i < 144; i++) counts[p.type[i]] = (counts[p.type[i]] || 0) + 1;
    const pct = (a) => Math.round(((a.reduce((x, k) => x + (counts[k] || 0), 0)) / 144) * 100);
    const T = Wo.T;
    body.innerHTML = `
      <div class="sh-head"><h2>${L(bm.name)}<small>${t('buyLand')} · 12×12</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="group">
        <div class="line"><span class="k">${t('perk')}</span><span class="v">${L(bm.perk)}</span></div>
        <div class="line"><span class="k">${LH.lang === 'tr' ? 'Yapılabilir alan' : 'Buildable land'}</span><span class="v">${pct([T.GRASS, T.FOREST, T.SAND, T.HILL])}%</span></div>
        <div class="line"><span class="k">${LH.lang === 'tr' ? 'Su' : 'Water'}</span><span class="v">${pct([T.SEA, T.SHALLOW, T.LAKE])}%</span></div>
        <div class="line"><span class="k">${LH.lang === 'tr' ? 'Orman' : 'Forest'}</span><span class="v">${pct([T.FOREST])}%</span></div>
      </div>
      ${buyable ? `<button class="btn primary big" data-buy ${s.gold < cost ? 'disabled' : ''}>${t('buy')} · ${coin}${fmt(cost)}</button>` : `<div class="status bad">${t('notAdjacent')}</div>`}`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    const bb = body.querySelector('[data-buy]');
    if (bb) bb.onclick = () => {
      const r = G().buyPlot(px, py);
      if (r.ok) {
        sfx('land'); haptic('heavy'); closeSheet(true);
        toast(`${ic('map')} ${L(bm.name)} — ${t('done')}!`, 'good');
        R().centerOn(px * 12 + 6, py * 12 + 6);
        refreshHUD();
        if (UI.mode === 'land') updateBar();
      } else { sfx('error'); toast(t(r.reason), 'bad'); }
    };
    R().centerOn(px * 12 + 6, py * 12 + 6 + 3);
  };

  // ---------- missions & achievements ---------------------------------------------------------
  UI.mTab = 'missions'; UI.mStage = null; UI.gTab = 'col';
  // where a goal can be worked on: a building in the Build menu, a Build tab, Land mode or an Economy tab
  function goalTarget(g) {
    if (!g) return null;
    const first = (ids) => ids.find((i) => LH.DEFS[i] && G().unlocked(LH.DEFS[i])) || ids.find((i) => LH.DEFS[i]);
    switch (g.t) {
      case 'count': case 'level': { const id = g.of || g.id; return LH.DEFS[id] ? 'def:' + id : null; }
      case 'countAny': { const id = first(g.ids); return id ? 'def:' + id : null; }
      case 'countAll': { const c = S().counts; const id = first(g.ids.filter((i) => !(c[i] > 0))); return id ? 'def:' + id : null; }
      case 'roads': case 'roadsBuilt': return 'def:road';
      case 'nature': case 'planted': return 'def:tree';
      case 'tab': return g.tab === 'landmark' ? 'cat:decor' : 'cat:' + g.tab;
      case 'power': return 'def:' + first(['solar', 'windmill']);
      case 'pop': case 'built': return 'def:' + first(['apartment', 'townhouse', 'house']);
      case 'lines': return 'def:busstop';
      case 'tourists': return 'def:' + first(['hotel', 'pension']);
      case 'happy': return 'def:' + first(['bigpark', 'park', 'flowers']);
      case 'plots': case 'biome': case 'biomesAll': return 'land';
      case 'research': return 'econ:research';
      case 'income': case 'earned': case 'exports': return 'econ:overview';
      case 'finds': return 'find';
      case 'claims': return 'tab:missions';
      case 'upgrades': return 'up';
      case 'requests': return 'req';
      default: return null;
    }
  }
  UI.goalTarget = goalTarget;
  const goBtn = (tg) => (tg ? `<button class="go" data-go="${tg}" aria-label="${t('goThere')}">${t('goThere')}${ic('chev')}</button>` : '');
  function goTo(tg) {
    const [k, v] = tg.split(':');
    sfx('select'); haptic('light');
    if (k === 'def' || k === 'cat') {
      const d = k === 'def' ? LH.DEFS[v] : null;
      UI.cat = d ? d.tab || d.cat : v;
      if (!LH.CATS.some((c) => c.id === UI.cat)) UI.cat = 'homes';
      UI.flashId = d ? d.id : null;
      closeSheet(true); openSheet('build');
      if (d && !G().unlocked(d)) toast(G().banned(d) ? t('banned') : d.unlock ? t('missionReward') : t('needsStage', { s: L(LH.STAGES[d.stage].name) }), '', 2600);
    } else if (k === 'land') { closeSheet(true); $('#nav [data-nav="land"]').click(); }
    else if (k === 'econ') { closeSheet(true); UI.eTab = v; openSheet('economy'); }
    else if (UI.goMore && UI.goMore(k, v)) return;
  }
  UI.goTo = goTo;
  // a small medal: ribbon, rim and a star, in gold, silver or bronze
  function medalSvg(k) {
    const c = { gold: ['#f6dc8a', '#d9a93c', '#a7761f'], silver: ['#eef1f4', '#b3bcc4', '#7f8992'], bronze: ['#f2c9a0', '#c58a57', '#8e5b33'] }[k];
    return `<svg class="msvg" viewBox="0 0 28 34" aria-hidden="true"><path d="M8 1h5l3 11h-5z" fill="#c9574a"/><path d="M15 1h5l-3 11h-5z" fill="#4f7fb0"/><circle cx="14" cy="22" r="10.5" fill="${c[2]}"/><circle cx="14" cy="21.4" r="10" fill="${c[1]}"/><circle cx="14" cy="21.4" r="7.4" fill="${c[0]}"/><path d="M14 16.6l1.5 3.1 3.4.4-2.5 2.3.7 3.4-3.1-1.7-3.1 1.7.7-3.4-2.5-2.3 3.4-.4z" fill="${c[1]}"/></svg>`;
  }
  function mrow(g, kind, locked) {
    const s = S();
    const store = kind === 'ach' ? s.ach : s.missions;
    const state = store[g.id] || 0;
    const [a, b] = G().progress(g);
    const pc = Math.min(100, (a / b) * 100);
    const rw = `${g.reward.gold ? `<span class="rw">${coin}${LH.short(g.reward.gold)}</span>` : ''}${g.reward.unlock ? `<span class="rw">${ic('star')}${L(LH.DEFS[g.reward.unlock].name)}</span>` : ''}`;
    const icn = kind === 'ach' ? g.icon : state ? 'check' : g.req ? 'key' : 'flag';
    // achievements as medals: bronze, silver or gold by the reward, a ring that fills with progress
    const tier = (g.reward.gold || 0) >= 2000 ? 'gold' : (g.reward.gold || 0) >= 500 ? 'silver' : 'bronze';
    const stEl = kind === 'ach' ? `<div class="st medal ${tier} ${state ? 'got' : ''}" style="--p:${state ? 100 : pc}%"><span>${ic(g.icon)}</span></div>` : `<div class="st">${ic(icn)}</div>`;
    return `<div class="mrow ${state ? 'done' : ''} ${locked ? 'locked' : ''}">${stEl}
      <div class="mid"><b>${L(g.title)}${g.req ? `<span class="keyb">${t('key')}</span>` : ''}</b>
      ${state ? `<div class="prog">${rw}</div>` : `<div class="prog"><span class="meter amber"><span style="width:${locked ? 0 : pc}%"></span></span><span>${locked ? '—' : `${LH.short(Math.min(a, b))}/${LH.short(b)}`}</span></div><div class="prog">${rw}</div>`}</div>
      ${state === 1 ? `<button class="claim" data-claim="${kind}:${g.id}">${t('claim')}</button>` : !state && !locked && a < b ? goBtn(goalTarget(g)) : ''}</div>`;
  }
  function storyCard() {
    const s = S(), ch = G().storyChapter();
    if (!ch) {
      if (s.story.i >= LH.STORY.length) return `<div class="story-card">${avatar('muhtar', 52)}<div class="sc-mid"><small>${t('story')}</small><p>${t('storyEnd')}</p></div></div>`;
      return '';
    }
    const c = LH.CHARS[ch.who];
    const [a, b] = G().progress(ch.g);
    const ready = a >= b;
    return `<div class="story-card ${ready ? 'ready' : ''}" style="--sbg:${c.bg}">${avatar(ch.who, 52)}<div class="sc-mid"><small>${t('story')} · ${t('chapter', { n: s.story.i + 1 })} · ${L(c.name)}</small>
      <p>“${L(ch.text)}”</p><b>${L(ch.title)}</b>
      <div class="prog"><span class="meter"><span style="width:${Math.min(100, (a / b) * 100)}%"></span></span><span>${LH.short(Math.min(a, b))}/${LH.short(b)}</span><span class="rw">${coin}${LH.short(ch.reward.gold || 0)}</span></div>
      ${ready ? `<button class="claim" data-story>${t('claim')}</button>` : goBtn(goalTarget(ch.g)).replace('class="go"', 'class="go wide"')}</div></div>`;
  }
  function requestsBlock() {
    const s = S();
    const rows = s.requests.map((r) => {
      const tp = LH.REQUESTS.find((x) => x.id === r.id), h = s.byUid.get(r.uid);
      if (!tp || !h) return '';
      return `<div class="mrow"><div class="st emo">${tp.e}</div><div class="mid"><b>${L(tp.text)}</b><div class="prog">${L(LH.DEFS[h.id].name)} · <span class="rw">${coin}${fmt(60 + 70 * s.stage)}</span></div></div><button class="btn sm" data-show="${r.uid}">${t('show')}</button></div>`;
    }).join('');
    return rows ? `<div class="group"><h3>${t('requests')}</h3>${rows}</div>` : '';
  }
  // real time left until tasks refresh: "2 days 5 h", "5 h 12 min", "12 min"
  function dur(ms) {
    const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    return d ? t('durDH', { d, h }) : h ? t('durHM', { h, m: mm }) : t('durM', { m: mm });
  }
  UI.tickReset = function () { // keep the countdown honest while the tab stays open
    const el = document.querySelector('#sheetBody [data-rst]');
    if (!el || !G().dailyReset) return;
    const rs = G().dailyReset();
    document.querySelectorAll('#sheetBody [data-rst]').forEach((e) => (e.textContent = t('resetIn', { t: dur(rs[e.dataset.rst]) })));
  };
  // each kind of task has its own picture and tint
  const TASK_IC = { built: 'cube', earned: 'coin', planted: 'leaf', upgrades: 'up', requests: 'mail', roadsBuilt: 'road', claims: 'trophy', finds: 'search', wishes: 'star' };
  function dailyTab() {
    const s = S(), d = s.daily;
    if (!d) return `<div class="empty">…</div>`;
    const row = (tk, i, w) => {
      const [a, b] = G().taskProgress(tk);
      const tp = LH.DAILY.find((x) => x.t === tk.t);
      const ttl = tp ? L(tp.title).replace('{n}', fmt(tk.n)) : tk.t;
      return `<div class="mrow ${tk.done ? 'done' : ''}"><div class="st tk ${tk.done ? 'ok' : ''}" data-t="${tk.t}">${ic(tk.done ? 'check' : TASK_IC[tk.t] || 'target')}</div><div class="mid"><b>${ttl}</b>
        ${tk.done ? '' : `<div class="prog"><span class="meter amber"><span style="width:${Math.min(100, (a / b) * 100)}%"></span></span><span>${LH.short(Math.min(a, b))}/${LH.short(b)}</span></div>`}
        <div class="prog"><span class="rw">${coin}${fmt(tk.gold)}</span></div></div>
        ${!tk.done && a >= b ? `<button class="claim" data-task="${w ? 1 : 0}:${i}">${t('claim')}</button>` : !tk.done ? goBtn(goalTarget(tk)) : ''}</div>`;
    };
    const rs = G().dailyReset ? G().dailyReset() : { day: 0, week: 0 };
    const days = Array.from({ length: 7 }, (_, i) => `<i class="${i < Math.min(7, d.streak) ? 'on' : ''}">${i + 1}</i>`).join('');
    return `<div class="streak-card"><div class="fl">🔥</div><div class="mid"><b>${t('streak', { n: d.streak })}</b><div class="days">${days}</div></div>
        ${d.login ? `<button class="claim" data-login>${coin}+${fmt(d.login)}</button>` : `<span class="okc">${ic('check')}</span>`}</div>
      <div class="group"><h3 class="rst-h">${t('dailyTasks')}<small class="rst" data-rst="day">${t('resetIn', { t: dur(rs.day) })}</small></h3>${d.tasks.map((x, i) => row(x, i, 0)).join('')}</div>
      <div class="group"><h3 class="rst-h">${t('weeklyTasks')}<small class="rst" data-rst="week">${t('resetIn', { t: dur(rs.week) })}</small></h3>${d.wtasks.map((x, i) => row(x, i, 1)).join('')}</div>
      <p class="rst-note">${t('resetNote')}</p>`;
  }
  function albumTab() {
    const s = S();
    const list = LH.DEF_LIST.filter((d) => !d.tool && !d.unlockHidden);
    const have = list.filter((d) => s.album.has(d.id)).length;
    let h = `<div class="kpi one"><div><small>${t('album')}</small><b>${t('albumProgress', { n: have, m: list.length })}</b><span class="meter"><span style="width:${(have / list.length) * 100}%"></span></span></div></div>`;
    if (UI.albumTop) h += UI.albumTop(have, list.length);
    for (const c of LH.CATS) {
      const ds = list.filter((d) => (d.tab || d.cat) === c.id);
      if (!ds.length) continue;
      h += `<h3 class="alb-h"><span class="d" style="background:${c.dot}"></span>${L(c.name)}<small>${ds.filter((d) => s.album.has(d.id)).length}/${ds.length}</small></h3><div class="album">`;
      h += ds.map((d) => { const k = s.album.has(d.id); return `<div class="alb ${k ? '' : 'unk'}" ${k ? `data-alb="${d.id}"` : `data-unk="${d.id}"`}><img alt="" src="${R().thumb(d.id, k ? d.lv.length - 1 : 0)}"><span>${k ? L(d.name) : '?'}</span></div>`; }).join('');
      h += '</div>';
    }
    return h;
  }
  // the goals hub: one hero card (city level, stage and the next stage), then missions, daily tasks and achievements
  function heroCard(compact) {
    const s = S(), l = s.lvl || 1, need = G().levelNeed(l), req = G().stageReq();
    const xp = Math.min(1, (s.xp || 0) / Math.max(1, need));
    const pk = G().levelPerks(l), next5 = (Math.floor(l / 5) + 1) * 5;
    const perks = [pk.inc > 1 ? t('perkInc', { n: Math.round((pk.inc - 1) * 100) }) : null, pk.happy ? t('perkHap', { n: pk.happy }) : null].filter(Boolean);
    let h = `<div class="hero ${req && req.ready ? 'ready' : ''} ${compact ? 'compact' : ''}">
      <div class="hero-top h11">
        <span class="stg11"><b>${s.stage + 1}</b><small>/${LH.STAGES.length}</small></span>
        <div class="hmid"><small>${LH.lang === 'tr' ? 'Şehrin aşaması' : 'Town stage'}</small><h3>${L(LH.STAGES[s.stage].name)}</h3></div>
      </div>
      <div class="lv11"><b>${t('level')} ${l}</b><i><em style="width:${Math.max(4, xp * 100).toFixed(1)}%"></em></i><span>${t('xpLeft', { n: fmt(Math.max(0, Math.ceil(need - (s.xp || 0)))) })} · ${coin}+${LH.short(G().levelReward(l + 1))}</span></div>
      ${compact ? '' : `<p class="hperk">${perks.length ? `<b>${t('lvlPerks')}:</b> ${perks.join(' · ')} · ` : ''}${t('perkNext', { n: next5 })}</p>`}`;
    if (req && (!compact || req.ready)) {
      const keyDone = req.total - req.left;
      h += `<div class="hero-next"><div class="hn-head"><b>${t('stageNext', { s: L(req.next.name) })}</b><span>${req.ready ? t('ready') : t('reqsLeft', { n: req.left })}</span></div>
        <div class="rowm"><span class="rk">${t('popNeeded')}</span><span class="meter"><span style="width:${Math.min(100, (req.pop / req.need) * 100)}%"></span></span><span class="rv">${LH.short(req.pop)}/${LH.short(req.need)}</span></div>
        <div class="rowm"><span class="rk">${t('keyMissions')}</span><span class="meter"><span style="width:${req.total ? (keyDone / req.total) * 100 : 100}%"></span></span><span class="rv">${keyDone}/${req.total}</span></div>
        ${req.ready ? `<button class="btn" data-promote>${ic('star')}${t('promote', { s: L(req.next.name) })}</button>` : ''}</div>`;
    } else if (UI.heroFinal && !compact) h += UI.heroFinal();
    return h + '</div>';
  }
  // the road of stages: every stage in order, what it takes to get there and what it opens; any stage can be looked at
  function stagePath(sel) {
    const s = S(), tr = LH.lang === 'tr', cur = s.stage;
    let h = `<div class="sp10"><div class="sp10-road">${LH.STAGES.map((st, i) => `<button data-st="${i}" class="sp10-s ${i < cur ? 'past' : i === cur ? 'cur' : 'next'} ${i === sel ? 'on' : ''}"><i>${i < cur ? ic('check') : i > cur ? (i === cur + 1 ? `<b>${i + 1}</b>` : ic('lock')) : `<b>${i + 1}</b>`}</i><span>${L(st.name)}</span><small>${st.pop ? LH.short(st.pop) : (tr ? 'başlangıç' : 'start')}</small></button>`).join('<em></em>')}</div>`;
    const st = LH.STAGES[sel];
    const opens = LH.DEF_LIST.filter((d) => (d.stage || 0) === sel && !d.tool && !d.unlock && !d.iap && !d.unlockHidden && !d.souvenir && !d.metaUnlock && !G().banned(d));
    // what it takes: the people, and the key missions of the stage before
    const keyOf = (i) => LH.MISSIONS.filter((m) => m.stage === i && m.req);
    let need = '';
    if (sel > cur) {
      const pop = Math.floor(s.pop || 0), keys = keyOf(sel - 1), kd = keys.filter((m) => s.missions[m.id]).length, near = sel === cur + 1;
      need += `<div class="sp10-r"><span class="ri">${ic('person')}</span><span class="rt"><b>${tr ? 'Nüfus' : 'Population'} ${fmt(st.pop)}</b><small>${near ? `${fmt(pop)} / ${fmt(st.pop)}` : tr ? `Şu an ${fmt(pop)}` : `Now ${fmt(pop)}`}</small></span>${near ? `<span class="meter"><span style="width:${Math.min(100, (pop / st.pop) * 100)}%"></span></span>` : ''}</div>`;
      need += `<div class="sp10-r"><span class="ri">${ic('key')}</span><span class="rt"><b>${tr ? `${L(LH.STAGES[sel - 1].name)} anahtar görevleri` : `${L(LH.STAGES[sel - 1].name)} key missions`}</b><small>${keys.length ? `${near ? kd : 0} / ${keys.length}` : (tr ? 'yok' : 'none')}</small></span>${near && keys.length ? `<span class="meter"><span style="width:${(kd / keys.length) * 100}%"></span></span>` : ''}</div>`;
      if (sel > cur + 1) need += `<div class="sp10-r dim"><span class="ri">${ic('lock')}</span><span class="rt"><b>${tr ? `Önce ${LH.STAGES.slice(cur + 1, sel).map((x) => L(x.name)).join(', ')}` : `First ${LH.STAGES.slice(cur + 1, sel).map((x) => L(x.name)).join(', ')}`}</b><small>${tr ? 'aşamalar sırayla açılır' : 'stages open in order'}</small></span></div>`;
    }
    const state = sel < cur ? (tr ? 'Geçtin' : 'Passed') : sel === cur ? (tr ? 'Şu an buradasın' : 'You are here') : sel === cur + 1 ? (tr ? 'Sıradaki aşama' : 'Next stage') : (tr ? `${sel - cur} aşama ileride` : `${sel - cur} stages ahead`);
    h += `<div class="sp10-c ${sel < cur ? 'past' : sel === cur ? 'cur' : 'next'}"><div class="sp10-t"><b>${L(st.name)}</b><span>${state}</span></div>${need ? `<div class="sp10-need"><small class="sp10-k">${tr ? 'Gerekenler' : 'What it takes'}</small>${need}</div>` : ''}`;
    if (opens.length) {
      const show = opens.slice(0, 8);
      h += `<small class="sp10-k">${sel <= cur ? (tr ? 'Açtığı yapılar' : 'Opened') : (tr ? 'Açacağı yapılar' : 'It opens')} · ${opens.length}</small><div class="sp10-op">${show.map((d) => `<span title="${esc(L(d.name))}"><img alt="" src="${R().thumb(d.id, 0)}"></span>`).join('')}${opens.length > show.length ? `<span class="more">+${opens.length - show.length}</span>` : ''}</div>`;
    }
    return h + '</div></div>';
  }
  function goalCounts() {
    const s = S(), dd = s.daily;
    return {
      ach: Object.values(s.ach).filter((v) => v === 1).length,
      missions: Object.values(s.missions).filter((v) => v === 1).length + (G().storyReady() ? 1 : 0),
      daily: dd ? dd.tasks.concat(dd.wtasks).filter((tk) => !tk.done && G().taskProgress(tk)[0] >= tk.n).length + (dd.login ? 1 : 0) : 0,
    };
  }
  // open goals first; the finished and claimed ones fold into one "Completed" row that opens downwards
  function doneFold(list, isDone, row) {
    const open = list.filter((g) => !isDone(g)), done = list.filter(isDone);
    let h = open.length ? `<div class="group">${open.map(row).join('')}</div>` : '';
    if (done.length) {
      h += `<div class="group fold"><button class="fold-h ${UI.doneOpen ? 'on' : ''}" data-fold aria-expanded="${!!UI.doneOpen}"><span class="fi">${ic('check')}</span><b>${t('doneList')}</b><span class="fn">${done.length}</span><span class="fc">${ic('chev')}</span></button>
        ${UI.doneOpen ? `<div class="fold-b ${UI.doneAnim ? 'anim' : ''}">${done.map(row).join('')}</div>` : ''}</div>`;
    }
    return h;
  }
  RENDERERS.missions = function (body) {
    const s = S();
    if (!['missions', 'daily', 'ach'].includes(UI.mTab)) UI.mTab = 'missions';
    if (UI.mStage == null || UI.mStage < 0 || UI.mStage >= LH.STAGES.length) UI.mStage = s.stage; // any stage can be looked at, also far ahead
    const n = goalCounts();
    const tabs = [['missions', t('missions'), n.missions], ['daily', t('daily'), n.daily], ['ach', t('achievements'), n.ach]];
    let html = `<div class="sh-head"><h2>${t('missions')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      ${heroCard(UI.mTab !== 'missions')}
      <div class="seg">${tabs.map(([id, nm, c]) => `<button data-tab="${id}" class="${UI.mTab === id ? 'on' : ''}">${nm}${c ? ` <span class="badge">${c}</span>` : ''}</button>`).join('')}</div>`;
    if (UI.mTab === 'missions') {
      html += storyCard() + requestsBlock();
      html += stagePath(UI.mStage);
      const locked = UI.mStage > s.stage;
      const list = LH.MISSIONS.filter((m) => m.stage === UI.mStage);
      list.sort((a, b) => ((s.missions[b.id] === 1) - (s.missions[a.id] === 1)) || (!!s.missions[a.id] - !!s.missions[b.id]) || (b.req - a.req));
      if (list.length) html += `<div class="sp10-h">${LH.lang === 'tr' ? `${L(LH.STAGES[UI.mStage].name)} görevleri` : `${L(LH.STAGES[UI.mStage].name)} missions`}</div>`;
      html += doneFold(list, (m) => s.missions[m.id] === 2, (m) => mrow(m, 'm', locked));
    } else if (UI.mTab === 'daily') {
      html += dailyTab();
    } else {
      const list = LH.ACHIEVEMENTS.slice().sort((a, b) => ((s.ach[b.id] === 1) - (s.ach[a.id] === 1)) || (!!s.ach[a.id] - !!s.ach[b.id]));
      const done = Object.keys(s.ach).length;
      html += `<div class="kpi"><div><small>${t('done')}</small><b>${done}/${LH.ACHIEVEMENTS.length}</b><span class="meter"><span style="width:${(done / LH.ACHIEVEMENTS.length) * 100}%"></span></span></div><div class="md10"><small>${LH.lang === 'tr' ? 'Madalyalar' : 'Medals'}</small><span class="md10-row">${['gold', 'silver', 'bronze'].map((k) => { const n = LH.ACHIEVEMENTS.filter((a) => s.ach[a.id] && ((a.reward.gold || 0) >= 2000 ? 'gold' : (a.reward.gold || 0) >= 500 ? 'silver' : 'bronze') === k).length; return `<span class="m10 ${k} ${n ? '' : 'zero'}" title="${t('medal_' + k)}">${medalSvg(k)}<b>${n}</b></span>`; }).join('')}</span></div></div>`;
      html += doneFold(list, (a) => s.ach[a.id] === 2, (a) => mrow(a, 'ach'));
    }
    body.innerHTML = html;
    wireGoals(body);
    const fold = body.querySelector('[data-fold]');
    if (fold) fold.onclick = () => { UI.doneOpen = !UI.doneOpen; UI.doneAnim = UI.doneOpen; sfx('tap'); haptic('selection'); rerender(); };
    UI.doneAnim = false;
    let k = 0;
    UI.sheetLive = () => { if (++k % 4 === 0) rerender(); };
  };
  // the guide album (collection, sets, badges, memories) has its own button in the bottom bar
  RENDERERS.album = function (body) {
    const tabs = [['col', t('collection')], ['sets', t('sets')], ['badge', t('badges')], ['mem', t('memories')]].concat(UI.albumTabs.map((x) => [x.id, x.name()]));
    if (!tabs.some(([id]) => id === UI.gTab)) UI.gTab = 'col';
    const ex = UI.albumTabs.find((x) => x.id === UI.gTab);
    body.innerHTML = `<div class="sh-head"><h2>${t('album')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="gtabs">${tabs.map(([id, n]) => `<button data-gtab="${id}" class="${UI.gTab === id ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${ex ? ex.html() : UI.gTab === 'sets' ? setsTab() : UI.gTab === 'mem' ? memoriesTab() : UI.gTab === 'badge' && LH.life ? LH.life.badgesTab() : albumTab()}`;
    wireGoals(body);
    const on = body.querySelector('.gtabs .on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  function wireGoals(body) {
    const s = S();
    body.querySelector('[data-x]').onclick = () => closeSheet();
    const got = (g) => { sfx('coin'); haptic('medium'); toast(`${coin} +${fmt(g)}`, 'good', 1600); refreshHUD(); rerender(); };
    body.onclick = (e) => {
      const tab = e.target.closest('[data-tab]');
      if (tab) { UI.mTab = tab.dataset.tab; sfx('tap'); rerender(); $('#sheetBody').scrollTop = 0; return; }
      const gt = e.target.closest('[data-gtab]');
      if (gt) { UI.gTab = gt.dataset.gtab; sfx('tap'); rerender(); return; }
      const st = e.target.closest('[data-st]');
      if (st) { UI.mStage = +st.dataset.st; sfx('tap'); rerender(); return; }
      const go = e.target.closest('[data-go]');
      if (go) { goTo(go.dataset.go); return; }
      if (e.target.closest('[data-story]')) { const r = G().storyClaim(); if (r) got(r.gold || 0); return; }
      if (e.target.closest('[data-login]')) { const g = G().claimLogin(); if (g) got(g); return; }
      const tk = e.target.closest('[data-task]');
      if (tk) { const [w, i] = tk.dataset.task.split(':').map(Number); const g = G().claimTask(!!w, i); if (g) got(g); return; }
      const sh = e.target.closest('[data-show]');
      if (sh) {
        const h = s.byUid.get(+sh.dataset.show);
        if (h) { closeSheet(true); R().selected = h; R().cam.z = Math.max(R().cam.z, 1); R().centerOn(h.x + 0.5, h.y + 2.5); sfx('select'); }
        return;
      }
      for (const f of UI.goalClicks) if (f(e)) return;
      const al = e.target.closest('[data-alb]');
      if (al) { const d = LH.DEFS[al.dataset.alb]; sfx('tap'); if (UI.albumCard) UI.albumCard(d.id); else toast(`${L(d.name)} · ${L(d.desc)}`, '', 2600); return; }
      const un = e.target.closest('[data-unk]');
      if (un) { const d = LH.DEFS[un.dataset.unk]; sfx('tap'); toast(`${ic('lock')} ${t('albumUnk', { s: L(LH.STAGES[Math.min(LH.STAGES.length - 1, d.stage || 0)].name) })}`, '', 2600); return; }
      const cl = e.target.closest('[data-claim]');
      if (cl) {
        const [kind, id] = cl.dataset.claim.split(':');
        const r = G().claim(kind === 'ach' ? 'ach' : 'm', id);
        if (r) {
          sfx('coin'); haptic('medium');
          if (r.gold) toast(`${coin} +${fmt(r.gold)}`, 'good', 1600);
          if (r.unlock) toast(`${ic('star')} ${L(LH.DEFS[r.unlock].name)}`, 'good', 2600);
          refreshHUD(); rerender();
        }
        return;
      }
      if (e.target.closest('[data-promote]')) promote();
    };
  }
  function promote() {
    const unlocked = G().promote();
    if (!unlocked) return;
    closeSheet(true);
    sfx('stage'); haptic('heavy');
    refreshHUD();
    celebrate(L(LH.STAGES[S().stage].name), unlocked);
    const meta = G().meta();
    if (S().stage >= 2 && !meta.askedReview) { meta.askedReview = true; G().saveMeta(); setTimeout(() => rateApp(false), 6000); }
  }
  UI.promote = promote;

  // ---------- economy ---------------------------------------------------------------------------
  UI.eTab = 'overview';
  function econHead() {
    return `<div class="sh-head"><h2>${t('economy')}</h2><button class="btn sm goldbtn" data-shop>${coin}${t('buyGold')}</button><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="seg">${[['overview', t('overview')], ['production', t('production')], ['research', t('research')]].map(([id, n]) => `<button data-etab="${id}" class="${UI.eTab === id ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  }
  function econProduction(body) {
    const s = S(), e = s.econ;
    const row = (k, v, cls) => `<div class="line"><span class="k">${k}</span><span class="v ${cls || ''}">${v}</span></div>`;
    const ch = e.chains || [];
    const se = LH.SEASONS[s.season || 0];
    body.innerHTML = econHead() + `
      <div class="kpi">
        <div><small>${t('tourists')}</small><b>${fmt(e.tourists || 0)}</b><span class="meter"><span style="width:${Math.min(100, (e.tourists || 0) / 3)}%"></span></span></div>
        <div><small>${t('beds')}</small><b>${fmt(Math.min(e.tourists || 0, e.beds || 0))} / ${fmt(e.beds || 0)}</b><span class="meter blue"><span style="width:${Math.min(100, ((e.tourists || 0) / Math.max(1, e.beds || 0)) * 100)}%"></span></span></div></div>
      <div class="group"><h3>${t('tourists')} · ${SEASON_E[s.season || 0]} ${L(se.name)} ×${se.tour}</h3>${row(t('attraction'), fmt(e.attraction || 0))}${row(t('tourIncome'), '+' + fmt(e.tourInc || 0) + ' ' + t('perMin'), 'pos')}</div>
      ${UI.prodExtra ? UI.prodExtra() : ''}
      <div class="group"><h3>${t('chains')}</h3>
        <div class="status ${e.port ? 'ok' : 'warn'}" style="margin:6px 0 4px">${ic(e.port ? 'check' : 'info')}${t(e.port ? 'withPort' : 'noPort')}</div>
        ${marketBoard()}
        ${ch.length ? ch.map((c) => `<div class="chain">
            <div class="ch-row">${goodDot(c.in)}<b>${goodName(c.in)}</b><span class="arr">→</span>${c.out ? `${goodDot(c.out)}<b>${goodName(c.out)}</b>` : `<em>${LH.lang === 'tr' ? 'işleyen tesis yok' : 'no processor'}</em>`}<span class="v pos">${c.inc ? '+' + fmt(c.inc) : ''}</span></div>
            <div class="prog"><span class="meter amber"><span style="width:${c.cap ? Math.min(100, (c.used / c.cap) * 100) : 0}%"></span></span><span>${t('raw')} ${Math.round(c.raw)} · ${t('processed')} ${Math.round(c.used)}/${Math.round(c.cap)}</span></div></div>`).join('')
          : `<p class="empty">${t('helpChains')}</p>`}
        ${row(t('exported'), `${Math.round(e.exported || 0)}${t('perMinS')}`)}</div>`;
  }
  function econResearch(body) {
    const s = S(), e = s.econ, r = s.research;
    const cur = r.cur && LH.TECH.find((x) => x.id === r.cur);
    const rp = e.rp || 0;
    const RP = LH.lang === 'tr' ? 'AP' : 'RP';
    let h = econHead();
    if (!rp) h += `<div class="status warn">${ic('info')}${t('needLibrary')}</div>`;
    h += `<div class="kpi"><div><small>${t('rpMin')}</small><b>${rp % 1 ? rp.toFixed(1) : rp}</b><span class="meter"><span style="width:${Math.min(100, rp * 5)}%"></span></span></div>
      <div><small>${t('research')}</small><b>${r.done.length}/${LH.TECH.length}</b><span class="meter blue"><span style="width:${(r.done.length / LH.TECH.length) * 100}%"></span></span></div></div>`;
    if (cur) {
      const eta = rp ? Math.ceil((cur.cost - r.pts) / rp) : null;
      h += `<div class="next-card"><p style="margin:0 0 2px">${t('researching')}</p><h3>${L(cur.name)}</h3><p>${L(cur.desc)}</p>
        <div class="rowm"><span class="meter"><span style="width:${Math.min(100, (r.pts / cur.cost) * 100)}%"></span></span><span>${Math.floor(r.pts)}/${cur.cost} ${RP}${eta ? ` · ~${eta} ${LH.lang === 'tr' ? 'dk' : 'min'}` : ''}</span></div></div>`;
    }
    h += `<div class="group">${LH.TECH.map((x) => {
      const done = r.done.includes(x.id), on = r.cur === x.id, lock = (x.stage || 0) > s.stage;
      return `<div class="mrow ${done ? 'done' : ''} ${lock ? 'locked' : ''}"><div class="st">${ic(done ? 'check' : 'key')}</div><div class="mid"><b>${L(x.name)}</b><div class="prog">${L(x.desc)}</div><div class="prog"><span class="rw">${x.cost} ${RP}</span></div></div>
        ${done ? '' : on ? `<span class="pill">${t('researching')}</span>` : lock ? `<span class="pill dim">${ic('lock')}${L(LH.STAGES[x.stage].name)}</span>` : `<button class="btn sm" data-tech="${x.id}">${t('pick')}</button>`}</div>`;
    }).join('')}</div>`;
    body.innerHTML = h;
  }
  RENDERERS.economy = function (body) {
    if (UI.eTab !== 'overview') {
      (UI.eTab === 'research' ? econResearch : econProduction)(body);
      body.querySelector('[data-x]').onclick = () => closeSheet();
      body.onclick = (ev) => {
        const tb = ev.target.closest('[data-etab]');
        if (tb) { UI.eTab = tb.dataset.etab; sfx('tap'); rerender(); return; }
        const tc = ev.target.closest('[data-tech]');
        if (tc) { G().startResearch(tc.dataset.tech); sfx('select'); haptic('light'); rerender(); return; }
        for (const f of UI.econClicks) if (f(ev)) return;
      };
      let n = 0;
      UI.sheetLive = () => { if (++n % 5 === 0) rerender(); };
      return;
    }
    const s = S(), e = s.econ;
    const agg = e.agg || {};
    const sign = (v) => (v >= 0 ? '+' : '−') + fmt(Math.abs(v));
    const row = (k, v, cls) => `<div class="line"><span class="k">${k}</span><span class="v ${cls || ''}">${v}</span></div>`;
    const hrow = (k, v) => Math.round(v) ? row(k, (v >= 0 ? '+' : '−') + Math.abs(Math.round(v)), v >= 0 ? 'pos' : 'neg') : '';
    const evs = G().activeEvents();
    // power and water: what the city uses (grows with homes and jobs) against what the plants give (grows as you build them)
    const capKpi = (name, use, sup, cls) => {
      const U = Math.round(use || 0), Sp = Math.round(sup || 0), spare = Sp - U;
      const st = spare < 0 ? ['bad', t('capShort', { n: fmt(-spare) })] : spare === 0 ? ['low', t('capFull')] : spare < Math.max(4, Sp * 0.15) ? ['low', t('capLow', { n: fmt(spare) })] : ['ok', t(spare > Sp * 0.6 && Sp > 30 ? 'capMuch' : 'capSpare', { n: fmt(spare) })];
      // need against made as two bars on one scale, and when it runs short the plant that fixes it, right there
      const tr = LH.lang === 'tr', pw = cls === 'amber', M = Math.max(U, Sp, 1), w = (v) => Math.max(v ? 3 : 0, (v / M) * 100).toFixed(1);
      const fix = spare < 0 || st[0] === 'low' ? capFix(pw ? 'pwS' : 'waS') : null;
      return `<div class="cap11"><small>${name}</small>
        <div class="r"><span>${tr ? 'İhtiyaç' : 'Needed'}</span><b>${fmt(U)}</b></div><i class="bar"><em class="need" style="width:${w(U)}%"></em></i>
        <div class="r"><span>${tr ? 'Üretim' : 'Made'}</span><b>${fmt(Sp)}</b></div><i class="bar"><em class="${pw ? 'pw' : 'wa'}" style="width:${w(Sp)}%"></em></i>
        <span class="cap-st ${st[0]}">${spare < 0 ? (tr ? `${fmt(-spare)} eksik` : `${fmt(-spare)} short`) : fix ? (tr ? `Sadece ${fmt(spare)} boşta` : `Only ${fmt(spare)} spare`) : st[1]}</span>
        ${fix ? `<button class="fx ${spare < 0 ? '' : 'soft'}" data-go="def:${fix.id}">${ic(pw ? 'bolt' : 'drop')}<span>${tr ? (pw ? 'Santral kur' : 'Su pompası kur') : (pw ? 'Build a plant' : 'Build a pump')}</span></button>` : ''}</div>`;
    };
    // the plant to suggest: the open one that gives the most for its price
    const capFix = (key) => LH.DEF_LIST.filter((d) => d.cat === 'utilities' && !d.tool && d.lv && d.lv[0] && d.lv[0][key] > 0 && G().unlocked(d))
      .sort((a, b) => b.lv[0][key] / Math.max(1, G().costOf(b)) - a.lv[0][key] / Math.max(1, G().costOf(a)))[0] || null;
    // missing services: a small (!) opens which ones, how many homes lack them and a Go button
    const missRow = (a) => {
      const v = Math.round(a.miss || 0);
      if (!v) return '';
      const items = [['mSch', '🎒', 'school', 4], ['mHea', '🩺', 'clinic', 5], ['mSaf', '🚓', 'police', 3]].filter(([k]) => (a[k] || 0) > 0.05);
      const open = !!UI.missOpen;
      return `<div class="line why"><span class="k">${t('missSvc')}<button class="whyb ${open ? 'on' : ''}" data-why aria-expanded="${open}" aria-label="${t('missWhy')}">!</button></span><span class="v neg">−${v}</span></div>
        ${open ? `<div class="why-list">${items.map(([k, e, id, full]) => `<div class="why-row"><span class="we">${e}</span><div><b>${t(k)}</b><small>${Math.round(((a[k] || 0) / full) * 100) >= 99 ? t('missAll') : t('missPart', { p: Math.round(((a[k] || 0) / full) * 100) })}</small></div><span class="wv">−${Math.round(a[k] * 10) / 10}</span>${goBtn('def:' + id)}</div>`).join('')}<p class="why-note">${t('missNote')}</p></div>` : ''}`;
    };
    body.innerHTML = `
      ${econHead()}
      ${festCard()}
      <div class="group" style="padding-top:12px;padding-bottom:10px"><small style="color:var(--muted);font-weight:700;font-size:12px">${t('netIncome')}</small>
        <div class="big-net" data-e="net">${sign(e.net || 0)}<small>${t('goldMin')}</small></div>${splitBar(e)}<canvas class="spark" width="600" height="150"></canvas><div class="spark-l"></div></div>
      <div class="group"><h3>${t('balance')}</h3>
        ${row(t('taxes'), '+' + fmt(e.taxInc || 0), 'pos')}${row(t('commerce'), '+' + fmt(e.shopInc || 0), 'pos')}${row(t('industryInc'), '+' + fmt(e.indInc || 0), 'pos')}${e.tourInc ? row(t('tourIncome'), '+' + fmt(e.tourInc), 'pos') : ''}${(e.xInc || []).map((r) => row(r.k, (r.v >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(r.v))), r.v >= 0 ? 'pos' : 'neg')).join('')}${row(t('services'), '−' + fmt(e.upk || 0), 'neg')}
        <div class="line"><span class="k">${t('taxRate')}</span><span class="v" data-e="tax">${Math.round(s.tax * 10)}%</span></div>
        <input type="range" min="6" max="14" step="1" value="${Math.round(s.tax * 10)}" data-tax>
        <div class="legend-l" style="margin-bottom:10px"><span>${t('taxLow')} · +${t('happy')}</span><span>${t('taxHigh')} · +${t('gold')}</span></div></div>
      <p class="cap-help">${t('capHelp')}</p>
      <div class="kpi">
        ${capKpi(t('power'), e.pwU, e.pwS, 'amber')}${capKpi(t('water'), e.waU, e.waS, 'blue')}
        <div><small>${t('workers')}</small><b>${fmt(e.workers || 0)}</b><span class="meter"><span style="width:${Math.min(100, (e.staffing || 0) * 100)}%"></span></span></div>
        <div><small>${t('jobsOpen')}</small><b>${fmt(e.jobs || 0)}</b><span class="meter ${e.unemp > 0.1 ? 'red' : ''}"><span style="width:${Math.min(100, ((e.jobs || 0) / Math.max(1, e.workers || 1)) * 100)}%"></span></span></div>
      </div>
      <div class="group"><h3>${t('whatAffects')} · ${Math.round(s.happy)}%</h3>
        ${row(t('baseH'), '48')}${hrow(t('parks'), agg.nat || 0)}${hrow(t('servicesH'), agg.svc || 0)}${hrow(t('shopsH'), agg.shopV || 0)}${hrow(t('biomeH'), agg.bio || 0)}
        ${hrow(t('pollutionH'), -(agg.pol || 0))}${missRow(agg)}${hrow(t('taxesH'), e.taxAdj || 0)}${hrow(t('shortageH'), e.shortAdj || 0)}${hrow(t('unemploymentH'), e.unempAdj || 0)}${hrow(t('eventsH'), e.evAdj || 0)}${(e.xHap || []).map((r) => hrow(r.k, r.v)).join('')}${hrow(t('setsH'), agg.set || 0)}${hrow(`${SEASON_E[s.season || 0]} ${L(LH.SEASONS[s.season || 0].name)}`, e.seasonAdj || 0)}${e.hall ? hrow(L(LH.DEFS.cityhall.name), 5) : ''}
      </div>
      ${evs.length ? `<div class="group"><h3>${t('events')}</h3>${evs.map(({ ev, left }) => `<div class="line"><span class="k">${L(ev.title)}</span><span class="v">${Math.ceil(left)}s</span>${ev.fix ? `<button class="btn" style="height:34px" data-fix="${ev.id}">${t('fixFor', { n: fmt(ev.fix) })}</button>` : ''}</div>`).join('')}</div>` : ''}
      <div class="group"><h3>${t('stats')}</h3>
        ${row(t('population'), fmt(s.pop))}${row(t('buildings'), fmt(s.blist.filter((b) => LH.DEFS[b.id].cat !== 'roads').length))}${row(t('territories'), s.plots.size)}${LH.traffic && s.pop > 400 ? row(t('trafficKpi'), LH.traffic.label()) : ''}${row(t('earned'), fmt(s.stats.earned))}${row(t('day'), s.day)}</div>
      ${RENDERERS.policies ? `<div class="actions two"><button class="btn dark" data-open="policies">${ic('flag')}${t('policies')}</button><button class="btn dark" data-open="districts">${ic('map')}${t('districts')}</button></div>` : ''}`;
    body.querySelectorAll('[data-open]').forEach((el) => (el.onclick = () => { sfx('tap'); openSheet(el.dataset.open); }));
    body.querySelector('[data-x]').onclick = () => closeSheet();
    drawSpark(body.querySelector('.spark'), s.hist.gold);
    const rng = body.querySelector('[data-tax]');
    rng.oninput = () => { s.tax = rng.value / 10; body.querySelector('[data-e="tax"]').textContent = rng.value + '%'; G().refresh(); refreshHUD(); };
    wireFest(body);
    body.onclick = (e) => { const wy = e.target.closest('[data-why]'); if (wy) { UI.missOpen = !UI.missOpen; sfx('tap'); rerender(); return; } const go = e.target.closest('[data-go]'); if (go) { goTo(go.dataset.go); return; } const tb = e.target.closest('[data-etab]'); if (tb) { UI.eTab = tb.dataset.etab; sfx('tap'); rerender(); return; } const f = e.target.closest('[data-fix]'); if (f) { if (G().fixEvent(f.dataset.fix)) { sfx('coin'); rerender(); } else { sfx('error'); toast(t('tooPoor'), 'bad'); } } };
    let n = 0;
    UI.sheetLive = () => { if (++n % 5 === 0 && document.activeElement !== rng) rerender(); };
  };
  // money in against money out, as one bar under the big number
  function splitBar(e) {
    const inc = (e.taxInc || 0) + (e.shopInc || 0) + (e.indInc || 0) + (e.tourInc || 0), out = e.upk || 0, tot = Math.max(1, inc + out);
    const tr = LH.lang === 'tr';
    return `<div class="split"><span class="in" style="width:${(inc / tot) * 100}%"></span><span class="out" style="width:${(out / tot) * 100}%"></span></div>
      <div class="split-l"><span><i class="in"></i>${tr ? 'Gelen' : 'In'} +${fmt(Math.round(inc))}</span><span><i class="out"></i>${tr ? 'Giden' : 'Out'} −${fmt(Math.round(out))}</span></div>`;
  }
  // gold over the last few minutes: the line fills the box at its real pixel size, the labels sit underneath
  function drawSpark(c, data) {
    const lab = c.nextElementSibling, tr = LH.lang === 'tr', dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = c.clientWidth || 300, ch = c.clientHeight || 64;
    c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, cw, ch);
    if (!data || data.length < 2) { if (lab) lab.innerHTML = `<span>${tr ? 'Grafik birkaç saniye içinde dolar' : 'The chart fills in a few seconds'}</span>`; return; }
    const mn = Math.min(...data), mx = Math.max(...data), rg = mx - mn || 1, pad = 7, r = 4;
    const X = (i) => r + (i / (data.length - 1)) * (cw - r * 2), Y = (v) => ch - pad - ((v - mn) / rg) * (ch - pad * 2);
    x.beginPath(); data.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))));
    x.strokeStyle = '#5b8264'; x.lineWidth = 2; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke();
    x.lineTo(X(data.length - 1), ch); x.lineTo(X(0), ch); x.closePath();
    const g = x.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, 'rgba(91,130,100,.22)'); g.addColorStop(1, 'rgba(91,130,100,0)');
    x.fillStyle = g; x.fill();
    const last = data[data.length - 1];
    x.fillStyle = '#5b8264'; x.beginPath(); x.arc(X(data.length - 1), Y(last), r, 0, 7); x.fill();
    if (lab) {
      const sec = (data.length - 1) * 5, ago = sec >= 60 ? `${Math.round(sec / 60)} ${tr ? 'dk' : 'min'}` : `${sec} ${tr ? 'sn' : 's'}`;
      lab.innerHTML = `<span>${tr ? `${ago} önce` : `${ago} ago`} <b>${fmt(data[0])}</b></span><span>${tr ? 'Şimdi' : 'Now'} <b>${fmt(last)}</b></span>`;
    }
  }


  // ---------- views ------------------------------------------------------------------------------
  RENDERERS.views = function (body) {
    const opts = [['none', t('viewNone'), 'linear-gradient(135deg,#b8cd90,#8ebccb)'], ['happy', t('viewHappy'), 'linear-gradient(135deg,#cd5a50,#e9d782,#5aaa6e)'],
      ['pollution', t('viewPollution'), 'linear-gradient(135deg,#d6c7a0,#965050)'], ['services', t('viewServices'), 'linear-gradient(135deg,#cd5a50,#5aaa6e)'], ['land', t('viewLand'), 'linear-gradient(135deg,#e1a064,#5aaa6e)'], ...(LH.traffic ? [['traffic', t('viewTraffic'), 'linear-gradient(135deg,#5aaa6e,#e9d782,#cd5a50)']] : [])];
    body.innerHTML = `<div class="sh-head"><h2>${t('views')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="vopts">${opts.map(([id, n, bg]) => `<button data-v="${id}" class="${R().view === id ? 'on' : ''}"><span class="sw" style="background:${bg}"></span>${n}</button>`).join('')}</div>
      <div class="group"><div class="line"><span class="k">${t('grid')}</span><button class="toggle ${R().gridOn ? 'on' : ''}" data-grid></button></div></div>`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.onclick = (e) => {
      const v = e.target.closest('[data-v]');
      // the layer's name and legend stay on screen in a bar of their own while it is on (zfeat17.js)
      if (v) { R().view = v.dataset.v; sfx('tap'); closeSheet(true); }
      if (e.target.closest('[data-grid]')) { R().gridOn = !R().gridOn; S().settings.grid = R().gridOn; sfx('tap'); rerender(); }
    };
  };

  // ---------- shop (in-app purchases, see store.js) ---------------------------------------------------
  const pile = (n) => `<span class="pile p${n}">${'<span class="coin"></span>'.repeat(n + 1)}</span>`;
  RENDERERS.store = function (body) {
    const I = LH.iap;
    I.load();
    const ready = I.status === 'ready', off = I.status === 'unavailable';
    const price = (id) => (I.busy === id ? '<span class="spin"></span>' : I.prices[id] || (I.status === 'loading' ? '<span class="spin"></span>' : `<span class="poff">${ic('lock')}${LH.lang === 'tr' ? 'Fiyat bekleniyor' : 'Waiting for price'}</span>`));
    // offline: one slim banner with the way out, buttons say what they wait for instead of a dash
    const offNote = off ? `<div class="shop-off2"><span class="so-ic">${ic('info')}</span><p>${t('shopOff')}</p><button class="btn sm primary" data-retry>${t('retry')}</button></div>` : '';
    const dis = (id) => (ready && !I.busy ? '' : 'disabled');
    const own = I.isFounder();
    const bank = I.banked();
    body.innerHTML = `<div class="sh-head"><h2>${t('shop')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      ${bank ? `<p class="shop-bank">${coin}${t('iapBanked', { n: fmt(bank) })}</p>` : ''}
      ${offNote}
      <div class="fpack ${own ? 'own' : ''}">
        <div class="fd-top"><div class="fd-art"><img alt="" src="${R().thumb('goldfountain', 0)}"></div>
          <div><small>${t('oneTime')}</small><h3>${t('founderPack')}</h3></div></div>
        <ul><li>${coin}<span><b>${fmt(I.founderGold)}</b> ${t('goldWord')}</span></li><li>${ic('star')}<span>${t('founderFountain')}</span></li><li>${ic('moon')}<span>${t('founderOffline')}</span></li><li>${ic('trophy')}<span>${t('founderBadge')}</span></li></ul>
        ${own ? `<div class="fd-own">${ic('check')}${t('owned')}</div>` : `<button class="btn primary big" data-buy="${I.founder}" ${dis(I.founder)}>${price(I.founder)}</button>`}
      </div>
      <div class="group"><h3>${t('goldPacks')}</h3><div class="packs">${I.products.map((p) => `<button class="pack" data-buy="${p.id}" ${dis(p.id)}>
        ${p.tag ? `<span class="ptag ${p.tag}">${t(p.tag === 'best' ? 'bestValue' : 'popular')}</span>` : ''}${pile(p.coins)}<b>${fmt(p.gold)}</b><small>${t('goldWord')}</small><span class="pprice">${price(p.id)}</span></button>`).join('')}</div></div>
      ${UI.storeExtra ? UI.storeExtra(price, dis) : ''}
      <button class="linkbtn" data-restore ${I.restoring ? 'disabled' : ''}>${t(I.restoring ? 'restoring' : 'restore')}</button>
      <p class="fine">${t('shopFine')}</p>`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.onclick = (e) => {
      const b = e.target.closest('[data-buy]');
      if (b && !b.disabled) { sfx('select'); haptic('light'); I.buy(b.dataset.buy); return; }
      if (e.target.closest('[data-retry]')) { sfx('tap'); I.load(true); rerender(); return; }
      if (e.target.closest('[data-restore]')) { sfx('tap'); I.restore(); }
    };
  };
  UI.iapChanged = () => {
    document.body.classList.toggle('founder', !!(LH.iap && LH.iap.isFounder()));
    if (UI.sheet === 'store' || UI.sheet === 'settings') rerender();
  };
  UI.onPurchase = (id, gold, credited) => {
    sfx('coin'); haptic('heavy'); refreshHUD();
    if (id === LH.iap.founder && !LH.iap.restoring) setTimeout(() => toast(`${ic('star')} ${t('iapFounder')}`, 'good', 4200), gold ? 2600 : 0);
    if (gold) toast(`${coin} ${credited ? t('iapThanks', { n: fmt(gold) }) : t('iapBanked', { n: fmt(gold) })}`, 'good', 3200);
    if (LH.life && !LH.iap.restoring) LH.life.onPurchase(id);
  };
  UI.onPurchaseResult = (id, status) => {
    if (status === 'pending') toast(t('iapPending'), '', 4200);
    else if (status === 'fail') { sfx('error'); toast(t('iapFail'), 'bad'); }
  };
  UI.onRestored = (n, added) => {
    if (n < 0) { toast(t('shopOff'), 'bad'); return; }
    toast(n ? `${ic('check')} ${t('restored')}` : t('restoredNone'), n ? 'good' : '', 3200);
  };

  // ---------- settings ----------------------------------------------------------------------------
  RENDERERS.settings = function (body) {
    const s = S(), st = s ? s.settings : { music: 0.55, sfx: 0.8, haptics: true };
    body.innerHTML = `<div class="sh-head"><h2>${t('settings')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="group"><h3>${t('language')}</h3><div class="seg" style="margin:6px 0 12px"><button data-lang="tr" class="${LH.lang === 'tr' ? 'on' : ''}">Türkçe</button><button data-lang="en" class="${LH.lang === 'en' ? 'on' : ''}">English</button></div></div>
      <div class="group"><h3>${t('music')}</h3><input type="range" min="0" max="100" value="${Math.round(st.music * 100)}" data-music>
        <h3>${t('sfx')}</h3><input type="range" min="0" max="100" value="${Math.round(st.sfx * 100)}" data-sfx>
        <div class="line"><span class="k">${t('haptics')}</span><button class="toggle ${st.haptics ? 'on' : ''}" data-hap></button></div></div>
      ${s && !s.demo && !document.body.classList.contains('menu') ? `<div class="group"><h3>${t('gameH')}</h3>
        ${G().isFree() ? `<div class="line"><span class="k">${t('saveName')}</span><span class="rn" data-rn="${G().slot()}"><b>${esc(G().slotName(G().slot()))}</b><button class="xbtn sm" data-rename aria-label="${t('rename')}">${ic('pen')}</button></span></div>` : ''}
        <div class="actions" style="margin:6px 0 10px"><button class="btn" data-menu>${ic('home')}${t('mainMenu')}</button><button class="btn" data-new>${ic('plus')}${t('newGame')}</button></div>
        ${G().isFree() ? `<div class="actions" style="margin:0 0 10px"><button class="btn" data-saves>${ic('layers')}${t('saves')} · ${G().freeSaves().filter((x) => x.save || x.live).length}/3</button><button class="btn" data-savenow>${ic('check')}${t('saveNow')}</button></div>` : ''}
      <p class="hint" data-newhint hidden>${t(G().isFree() ? 'newHintFree' : 'newHint')}</p></div>` : ''}
      <button class="about-row" data-shop>${ic('star')}<span><b>${t('shop')}</b><small>${LH.iap && LH.iap.isFounder() ? t('founderPack') + ' · ' + t('owned') : t('buyGold') + ' · ' + t('founderPack')}</small></span><i class="chev">›</i></button>
      <button class="about-row" data-restore>${ic('up')}<span><b>${t(LH.iap && LH.iap.restoring ? 'restoring' : 'restore')}</b></span></button>
      <button class="about-row" data-guide>${ic('help')}<span><b>${t('howTo')}</b><small>${t('howToSub')}</small></span><i class="chev">›</i></button>
      ${RENDERERS.widgets ? `<button class="about-row" data-widgets>${ic('widgets')}<span><b>${t('widgetsT')}</b><small>${t('widgetsSub')}</small></span><i class="chev">›</i></button>` : ''}
      <button class="about-row" data-about>${ic('info')}<span><b>${t('about')}</b><small>${t('version', { v: appVersion() })} · ${LH.ABOUT ? LH.ABOUT.dev : ''}</small></span><i class="chev">›</i></button>
      <p class="empty">Little Horizon · ${t('credits')}</p>`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.querySelector('[data-about]').onclick = () => { sfx('tap'); openSheet('about'); };
    body.querySelector('[data-guide]').onclick = () => { sfx('tap'); openSheet('guide'); };
    const wg = body.querySelector('[data-widgets]'); if (wg) wg.onclick = () => { sfx('tap'); openSheet('widgets'); };
    body.querySelector('[data-music]').oninput = (e) => { st.music = e.target.value / 100; LH.audio.setMusic(st.music); };
    body.querySelector('[data-sfx]').oninput = (e) => { st.sfx = e.target.value / 100; LH.audio.setSfx(st.sfx); };
    body.querySelector('[data-sfx]').onchange = () => sfx('coin');
    body.onclick = (e) => {
      const lg = e.target.closest('[data-lang]');
      if (lg) { setLang(lg.dataset.lang); rerender(); return; }
      if (e.target.closest('[data-restore]')) { sfx('tap'); LH.iap.restore(); return; }
      if (e.target.closest('[data-hap]')) { st.haptics = !st.haptics; rerender(); haptic('medium'); return; }
      if (e.target.closest('[data-menu]')) { closeSheet(true); G().save(); UI.showMenu(); return; }
      if (e.target.closest('[data-rename]')) { renameInline(e.target.closest('[data-rn]')); return; }
      if (e.target.closest('[data-saves]')) { sfx('tap'); openSheet('saves'); return; }
      if (e.target.closest('[data-savenow]')) { G().save(); sfx('coin'); haptic('light'); toast(`${ic('check')} ${t('savedToast')} · ${esc(G().slotName(G().slot()))}`, 'good'); return; }
      const nw = e.target.closest('[data-new]');
      if (nw) {
        // free play: keep this city, start the new one in an empty slot (or ask which save to replace)
        if (G().isFree()) { newCity(); return; }
        if (!nw.dataset.sure) { nw.dataset.sure = 1; nw.classList.add('danger'); nw.innerHTML = `${ic('check')}${t('newSure')}`; body.querySelector('[data-newhint]').hidden = false; sfx('tap'); return; }
        const sid = S().scenario || 'main';
        G().reset(sid); closeSheet(true); startGame(true, sid);
      }
    };
  };
  function setLang(l) {
    LH.setLang(l);
    G().meta().lang = LH.lang; G().saveMeta(); // the player's own pick: kept over the phone's language
    if (S()) S().settings.lang = l;
    applyText();
    refreshHUD();
    if (S()) G().save();
  }
  UI.setLang = setLang;

  // back after a while: the gold earned meanwhile is the first card in the notification line (then the streak, the story)
  function welcomeCard(s, p) {
    if (S() !== s || s.pending !== p) return;
    const hrs = Math.floor(p.away / 3600), mins = Math.floor((p.away % 3600) / 60), tr = LH.lang === 'tr';
    const el = document.createElement('div'); el.className = 'event wb16';
    el.innerHTML = `<div class="top"><span class="mo">🌙</span><div><h4>${t('welcomeBack')}</h4><p>${hrs ? hrs + (tr ? ' sa ' : 'h ') : ''}${mins}${tr ? ' dk' : 'm'} · ${t('whileAway')}</p></div></div>
      <div class="big">${coin}+${fmt(p.gain)}</div><button class="btn primary" data-col>${t('collect')}</button>`;
    notify(el, { pri: 4, keep: true });
    el.querySelector('[data-col]').onclick = () => {
      if (S() === s && s.pending === p) { s.gold += p.gain; s.pending = null; sfx('coin'); haptic('medium'); refreshHUD(); }
      el.classList.add('out'); setTimeout(() => el.remove(), 320);
    };
  }
  UI.welcomeCard = welcomeCard;
  RENDERERS.welcome = function (body, p) {
    const hrs = Math.floor(p.away / 3600), mins = Math.floor((p.away % 3600) / 60);
    body.innerHTML = `<div class="sh-head"><h2>${t('welcomeBack')}<small>${hrs ? hrs + (LH.lang === 'tr' ? ' sa ' : 'h ') : ''}${mins}${LH.lang === 'tr' ? ' dk' : 'm'}</small></h2></div>
      <p style="margin:0 0 8px;color:var(--ink2)">${t('whileAway')}</p><div class="big-net" style="margin-bottom:18px;display:flex;align-items:center;gap:10px">${coin}+${fmt(p.gain)}</div>
      <button class="btn primary big" data-col>${t('collect')}</button>`;
    body.querySelector('[data-col]').onclick = () => { S().gold += p.gain; S().pending = null; sfx('coin'); haptic('medium'); closeSheet(true); refreshHUD(); };
  };

  // ---------- about ------------------------------------------------------------------------------------
  const native = (msg) => { try { window.webkit.messageHandlers.lh.postMessage(msg); return true; } catch (e) { return false; } };
  function appVersion() { return window.__LH_VERSION__ || '1.0'; }
  function openLink(url) { if (!url) return; if (!native({ type: 'open', url })) window.open(url, '_blank', 'noopener'); }
  UI.openLink = openLink;
  // the explicit button goes to the write-review page once the app has an App Store id; otherwise ask the system prompt
  function rateApp(explicit) {
    const id = LH.ABOUT && LH.ABOUT.appStoreId;
    if (explicit && id) openLink(`https://apps.apple.com/app/id${id}?action=write-review`);
    else native({ type: 'review' });
  }
  UI.rateApp = rateApp;
  RENDERERS.about = function (body) {
    const A = LH.ABOUT || {};
    const pill = (e, k) => `<span class="ab-pill"><span>${e}</span>${t(k)}</span>`;
    body.innerHTML = `<div class="sh-head"><h2>${t('about')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>
      <div class="ab-hero">
        <img class="ab-word" src="img/wordmark.png" alt="Little Horizon">
        <p>${t('tagline')}</p>
        <span class="ab-ver">${t('version', { v: appVersion() })}</span>
      </div>
      <div class="group"><h3>${t('aboutGame')}</h3><p class="ab-text">${L(A.game || { en: '', tr: '' })}</p>
        <div class="ab-pills">${pill('🎬', 'pNoAds')}${pill('👤', 'pNoData')}${pill('✈️', 'pOffline')}${pill('🎵', 'pMusic')}</div></div>
      <div class="group"><h3>${t('aboutDev')}</h3>
        <div class="ab-dev"><div class="ab-mono">${A.initials || ''}</div>${A.dev && A.dev !== A.initials || A.role ? `<div>${A.dev !== A.initials ? `<b>${A.dev || ''}</b>` : ''}${A.role ? `<small>${L(A.role)}</small>` : ''}</div>` : ''}</div>
        ${LH.iap && LH.iap.owns('lh.supporter') ? `<p class="ab-thanks">${ic('heart')}${t('supThanks')}</p>` : ''}
        ${A.bio ? `<p class="ab-text">${L(A.bio)}</p>` : ''}
        <div class="ab-links">
          ${A.email ? `<button class="btn sm" data-url="mailto:${A.email}?subject=Little%20Horizon">${ic('mail')}${t('writeMe')}</button>` : ''}
          ${(A.links || []).map((l) => `<button class="btn sm" data-url="${l.url}">${ic('link')}${l.label}</button>`).join('')}
        </div>
      </div>
      <div class="actions" style="margin-bottom:10px"><button class="btn primary" data-rate>${ic('star')}${t('rateGame')}</button></div>
      <div class="group ab-priv">${ic('shield')}<p>${t('privacyNote')} <a data-url="${A.privacyUrl || ''}">${t('privacyPolicy')}</a> · <a data-url="${A.supportUrl || ''}">${t('support')}</a></p></div>
      <p class="empty ab-foot">© ${A.year || new Date().getFullYear()} ${A.dev || ''} · ${t('madeWith')}<br>${t('thanks')}</p>`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.onclick = (e) => {
      const u = e.target.closest('[data-url]');
      if (u) { sfx('tap'); openLink(u.dataset.url); return; }
      if (e.target.closest('[data-rate]')) { sfx('tap'); haptic('light'); rateApp(true); }
    };
  };

  // ---------- saves: up to 3 named free-play cities ------------------------------------------------
  const esc = (UI.esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  function ago(ms) {
    const m = Math.max(0, (Date.now() - (ms || Date.now())) / 60000);
    return m < 2 ? t('agoNow') : m < 60 ? t('agoM', { n: Math.floor(m) }) : m < 1440 ? t('agoH', { n: Math.floor(m / 60) }) : t('agoD', { n: Math.floor(m / 1440) });
  }
  const inGame = () => !!S() && !S().demo && !document.body.classList.contains('menu');
  // start a new free-play city; the open one stays saved
  function newCity(target) {
    const slot = target || G().freeSlot();
    if (!slot) { sfx('tap'); openSheet('saves', 'replace'); return; }
    const cur = inGame() && G().isFree() ? G().slot() : null;
    const was = cur && cur !== slot ? G().slotName(cur) : null;
    if (inGame()) G().save();
    closeSheet(true);
    startGame(true, 'main', slot);
    const n = esc(G().slotName(slot));
    setTimeout(() => toast(`${ic('home')} ${was ? t('cityFounded', { n, o: esc(was) }) : t('cityFoundedNew', { n })}`, 'good', 3600), 700);
  }
  UI.newCity = newCity;
  // swap a name for a text field; Enter, ✓ or leaving the field saves it
  function renameInline(box) {
    if (!box || box.querySelector('input')) return;
    const slot = box.dataset.rn;
    box.innerHTML = `<input class="rn-in" maxlength="24" enterkeyhint="done" autocomplete="off" aria-label="${t('saveName')}" placeholder="${t('renameHint')}" value="${esc(G().slotName(slot))}"><button class="xbtn sm ok" data-ok aria-label="${t('saveNow')}">${ic('check')}</button>`;
    hydrateIcons(box);
    const inp = box.querySelector('input');
    inp.focus(); inp.select();
    let done = false;
    const commit = () => {
      if (done) return; done = true;
      const v = inp.value.trim();
      if (v) { G().renameSlot(slot, v); sfx('select'); haptic('light'); }
      if (UI.sheet) rerender();
      applyText();
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') { done = true; rerender(); } });
    inp.addEventListener('blur', () => setTimeout(commit, 120));
    box.querySelector('[data-ok]').addEventListener('click', (e) => { e.stopPropagation(); commit(); });
  }
  RENDERERS.saves = function (body, mode) {
    const replace = mode === 'replace';
    const list = G().freeSaves();
    const used = list.filter((x) => x.save || x.live).length;
    body.innerHTML = `<div class="sh-head"><h2>${t('saves')}<small>${t('slotsN', { n: used })}</small></h2><button class="xbtn" data-x>${ic('close')}</button></div>
      ${replace ? `<p class="saves-note">${t('savesFull')}</p>` : ''}
      ${list.map((x, i) => {
        // the free slots become one clear "new town" card at the end
        if (!x.save && !x.live) return '';
        const d = x.live ? S() : x.save;
        const stage = L(LH.STAGES[d.stage || 0].name);
        const when = x.live ? t('openNow') : ago(d.lastSave);
        const act = replace
          ? `<button class="btn danger" data-replace="${x.slot}">${t('replaceThis')}</button>`
          : x.live ? `<span class="save-live">${ic('check')}${t('openNow')}</span>`
            : `<button class="btn primary" data-play="${x.slot}">${ic('play')}${t('play')}</button><button class="btn sm del" data-del="${x.slot}" aria-label="${t('delSure')}">${ic('trash')}</button>`;
        return `<div class="save ${x.live ? 'live' : ''}">
          <div class="save-top"><span class="save-no">${i + 1}</span>
            <div class="save-b"><span class="rn" data-rn="${x.slot}"><b>${esc(x.name)}</b><button class="xbtn sm" data-rename aria-label="${t('rename')}">${ic('pen')}</button></span>
            <small>${stage} · ${fmt(Math.floor(d.pop || 0))} ${t('people')} · ${t('day')} ${d.day || 1} · ${when}</small></div></div>
          <div class="actions">${act}</div></div>`;
      }).join('')}
      ${(() => { const free = list.filter((x) => !x.save && !x.live), tr = LH.lang === 'tr'; if (!free.length || replace) return '';
        return `<button class="save new11" data-newslot="${free[0].slot}"><span class="pl">${ic('plus')}</span><span class="tx"><b>${tr ? 'Yeni şehir kur' : 'Start a new town'}</b><small>${tr ? `${free.length} boş yuva · her şehrin kendi kaydı olur` : `${free.length} free ${free.length > 1 ? 'slots' : 'slot'} · every town keeps its own save`}</small></span>${ic('chev')}</button>`; })()}`;
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.onclick = (e) => {
      if (e.target.closest('[data-rename]')) { renameInline(e.target.closest('[data-rn]')); return; }
      const ns = e.target.closest('[data-newslot]');
      if (ns) { newCity(ns.dataset.newslot); return; }
      const pl = e.target.closest('[data-play]');
      if (pl) { if (inGame()) G().save(); closeSheet(true); startGame(false, 'main', pl.dataset.play); return; }
      const rp = e.target.closest('[data-replace]');
      if (rp) {
        if (!rp.dataset.sure) { rp.dataset.sure = 1; rp.textContent = t('replaceSure'); haptic('light'); return; }
        const slot = rp.dataset.replace;
        const live = inGame() && G().slot() === slot;
        if (inGame() && !live) G().save();
        G().deleteSlot(slot);
        newCity(slot);
        return;
      }
      const dl = e.target.closest('[data-del]');
      if (dl) {
        if (!dl.dataset.sure) { dl.dataset.sure = 1; dl.classList.add('danger'); dl.innerHTML = t('delSure'); haptic('light'); return; }
        G().deleteSlot(dl.dataset.del); sfx('tap'); applyText(); rerender();
      }
    };
  };

  // ---------- scenarios ------------------------------------------------------------------------------
  const SCEN_E = { main: '🏡', island: '🏝️', forest: '🌲', drought: '🌵', paradise: '🏖️', fjord: '🏔️', archi: '⛵', oasis: '🌴', weekly: '📅' };
  UI.SCEN_E = SCEN_E;
  RENDERERS.scenarios = function (body) {
    const meta = G().meta();
    body.innerHTML = `<div class="sh-head"><h2>${t('scenarios')}</h2><button class="xbtn" data-x>${ic('close')}</button></div>` +
      LH.SCENARIOS.map((sc) => {
        if (sc.id === 'main') {
          const n = G().freeSaves().filter((x) => x.save).length;
          return `<div class="scen" style="--c:${sc.color}"><div class="scen-h"><span class="scen-ic">${SCEN_E.main}</span><div class="scen-t"><b>${L(sc.name)}</b></div></div>
          <p>${L(sc.desc)}</p>${n ? `<div class="scen-save">${ic('layers')}${t('slotsN', { n })}</div>` : ''}
          <div class="actions">${n ? `<button class="btn primary" data-saves>${t('saves')}</button>` : ''}<button class="btn ${n ? '' : 'primary'}" data-newcity>${ic('plus')}${t('newCity')}</button></div></div>`;
        }
        if (sc.card) return sc.card(G().peek(sc.id));
        const pk = G().peek(sc.id), won = meta.won && meta.won[sc.id];
        return `<div class="scen" style="--c:${sc.color}"><div class="scen-h"><span class="scen-ic">${SCEN_E[sc.id] || '🏙️'}</span><div class="scen-t"><b>${L(sc.name)}</b>${won ? `<span class="won">${ic('trophy')}${t('completed')}</span>` : ''}</div></div>
          <p>${L(sc.desc)}</p>
          ${pk ? `<div class="scen-save">${ic('person')}${fmt(Math.floor(pk.pop || 0))} · ${t('day')} ${pk.day || 1} · ${L(LH.STAGES[pk.stage || 0].name)}</div>` : ''}
          <div class="actions">${pk ? `<button class="btn primary" data-go="${sc.id}">${t('cont')}</button><button class="btn" data-new="${sc.id}">${t('newGame')}</button>` : `<button class="btn primary" data-new="${sc.id}">${ic('play')}${t('play')}</button>`}</div></div>`;
      }).join('');
    body.querySelector('[data-x]').onclick = () => closeSheet();
    body.onclick = (e) => {
      if (e.target.closest('[data-saves]')) { sfx('tap'); openSheet('saves'); return; }
      if (e.target.closest('[data-newcity]')) { newCity(); return; }
      const go = e.target.closest('[data-go]');
      if (go) { closeSheet(true); startGame(false, go.dataset.go); return; }
      const nw = e.target.closest('[data-new]');
      if (nw) {
        if (G().peek(nw.dataset.new) && !nw.dataset.sure && !nw.dataset.fresh) { nw.dataset.sure = 1; nw.textContent = t('resetConfirm'); haptic('light'); return; }
        closeSheet(true); startGame(true, nw.dataset.new);
      }
    };
  };

  // ---------- story dialog ------------------------------------------------------------------------------
  // the story waits its turn in the notification line (a stand-in keeps its place while the dialog is open)
  function storyDialog(ch) {
    if (document.body.classList.contains('menu') || !S() || S().demo) return;
    const slot = document.createElement('div'); slot.className = 'nqghost';
    notify(slot, { pri: 1, keep: true, onShow: () => storyShow(ch, slot) });
  }
  function storyShow(ch, slot) {
    if (document.body.classList.contains('menu') || !S() || S().demo) { slot.remove(); return; }
    let el = $('#storyDlg');
    if (!el) { el = document.createElement('div'); el.id = 'storyDlg'; el.className = 'ui'; document.body.appendChild(el); }
    const c = LH.CHARS[ch.who];
    el.innerHTML = `<div class="sd-card"><div class="sd-top" style="background:${c.bg}">${avatar(ch.who, 92)}</div>
      <p class="sd-kick">${t('chapter', { n: S().story.i + 1 })} · ${L(c.name)}</p>
      <p class="sd-text">“${L(ch.text)}”</p>
      <div class="sd-goal">${ic('flag')}<span>${L(ch.title)}</span><span class="rw">${coin}${fmt(ch.reward.gold || 0)}</span></div>
      <button class="btn primary big" data-ok>${t('storyNext')}</button></div>`;
    hydrateIcons(el);
    el.hidden = false;
    sfx('mission'); haptic('light');
    const done = () => { el.hidden = true; slot.remove(); };
    el.querySelector('[data-ok]').onclick = () => { done(); sfx('tap'); };
    el.onclick = (e) => { if (e.target === el) done(); };
  }
  UI.storyDialog = storyDialog;

  // ---------- daily login card ---------------------------------------------------------------------------
  function loginCard() {
    const s = S(), d = s && s.daily;
    if (!d || !d.login || document.body.classList.contains('menu')) return;
    if ($('#toasts .event.login')) return;
    const co = $('#coach'); if (co && !co.hidden) { setTimeout(loginCard, 6000); return; }
    const el = document.createElement('div');
    el.className = 'event login';
    // a streak card: flame, the week as seven dots, the reward as the one big button
    const days = Array.from({ length: 7 }, (_, i) => `<i class="${i < Math.min(7, d.streak) ? 'on' : ''} ${i === Math.min(7, d.streak) - 1 ? 'now' : ''}">${i + 1}</i>`).join('');
    el.className = 'event login l2';
    el.innerHTML = `<div class="l2top"><span class="l2fl">🔥</span><div><h4>${t('streak', { n: d.streak })}</h4><p>${t('newDay')}</p></div><button class="l2x" data-a="later" aria-label="${t('close')}">${icon('close')}</button></div>
      <div class="l2days">${days}</div>
      <button class="btn primary l2get" data-a="get">${t('loginReward')} · ${coin}+${fmt(d.login)}</button>`;
    notify(el, { ms: 12000, pri: 1 });
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 320); };
    el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'get') { const g = G().claimLogin(); if (g) { sfx('coin'); haptic('medium'); toast(`${coin} +${fmt(g)}`, 'good', 1600); } }
      kill(); refreshHUD();
    });
  }

  // ---------- bus line drafting --------------------------------------------------------------------------
  function finishLine() {
    const d = UI.lineDraft || [];
    if (d.length >= 2) {
      const l = G().addLine(d);
      if (!l) { sfx('error'); haptic('light'); toast(t('noPath'), 'bad'); return; }
      sfx('mission'); haptic('medium');
      toast(`${ic('road')} ${t('lines')} · ${t('lineStops', { n: d.length })}`, 'good', 2400);
      hydrateIcons($('#toasts'));
    }
    setMode('idle'); refreshHUD();
  }

  // ---------- celebrate ------------------------------------------------------------------------------
  function celebrate(name, unlocked, kicker) {
    const el = $('#celebrate');
    el.hidden = false;
    el.querySelector('.cel-kicker').textContent = kicker || (LH.lang === 'tr' ? 'Şehrin büyüdü' : 'Your settlement grew');
    el.querySelector('.cel-title').textContent = name;
    el.querySelector('.cel-sub').textContent = unlocked.length ? t('newUnlocks') : '';
    el.querySelector('.cel-list').innerHTML = unlocked.slice(0, 6).map((d) => `<div><img src="${R().thumb(d.id, 0)}" alt="">${L(d.name)}</div>`).join('');
    el.querySelector('#celOk').textContent = t('great');
    el.querySelector('#celOk').onclick = () => { el.hidden = true; sfx('tap'); };
    confetti(el.querySelector('#confetti'));
  }
  UI.celebrate = celebrate;
  function confetti(c) {
    const ctx = c.getContext('2d');
    c.width = innerWidth * 2; c.height = innerHeight * 2;
    const cols = ['#e58f7a', '#7ea6c9', '#e8c873', '#86b07a', '#b49ad0', '#f3f1ea'];
    const ps = Array.from({ length: 140 }, () => ({ x: c.width / 2, y: c.height * 0.45, vx: (Math.random() - 0.5) * 34, vy: -Math.random() * 34 - 8, r: Math.random() * 6.28, s: 8 + Math.random() * 10, c: cols[Math.floor(Math.random() * 6)] }));
    let f = 0;
    (function loop() {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += 0.9; p.vx *= 0.99; p.r += 0.15; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
      if (++f < 160 && !$('#celebrate').hidden) requestAnimationFrame(loop); else ctx.clearRect(0, 0, c.width, c.height);
    })();
  }

  // ---------- menu ----------------------------------------------------------------------------------
  UI.showMenu = function () {
    document.body.classList.add('menu');
    R().menuMode = true;
    setMode('idle');
    applyText();
    if (LH.audio) LH.audio.setEnv(false, false);
  };
  function startGame(isNew, sid, slotId) {
    if (LH.audio) LH.audio.unlock();
    // the last city's notifications don't follow into this one
    $$('#toasts > :not(#nqDots)').forEach((x) => x.remove()); const sd = $('#storyDlg'); if (sd) sd.hidden = true;
    if (isNew) G().newGame(undefined, sid || 'main', slotId);
    else if (!G().load(slotId || sid)) G().newGame(undefined, sid || 'main', slotId);
    const s = S();
    s.settings.lang = LH.lang; // the language follows the phone or the player's own pick, not the save
    applyText();
    LH.audio.setMusic(s.settings.music); LH.audio.setSfx(s.settings.sfx);
    R().gridOn = !!s.settings.grid;
    document.body.classList.remove('menu');
    R().menuMode = false;
    R().cam.z = 0.9;
    R().centerOn(6, 7);
    const banked = LH.iap ? LH.iap.flush() : 0;
    if (banked) setTimeout(() => toast(`${coin} ${t('iapThanks', { n: fmt(banked) })}`, 'good', 3200), 900);
    refreshHUD();
    sfx('open');
    if (s.pending) setTimeout(() => welcomeCard(s, s.pending), 500);
    else if (window.__LH_LINK__) setTimeout(() => UI.deepLink(window.__LH_LINK__), 700);
    const sc = G().scenario();
    if (isNew && sc.id !== 'main') setTimeout(() => toast(`${ic('target')} ${L(sc.desc)}`, 'good', 6000), 600);
    setTimeout(() => { if (S() === s) { G().pump(); refreshHUD(); } }, s.pending ? 1500 : 800);
  }
  UI.startGame = startGame;

  // ---------- wiring --------------------------------------------------------------------------------
  UI.init = function () {
    hydrateIcons(document);
    applyText();
    $('#fab').onclick = () => { if (LH.audio) LH.audio.unlock(); haptic('light'); if (UI.sheet === 'build') closeSheet(); else { setMode('idle'); openSheet('build'); } };
    $$('#nav [data-nav]').forEach((b) => (b.onclick = () => {
      if (LH.audio) LH.audio.unlock();
      const n = b.dataset.nav;
      haptic('light');
      if (n === 'land') { closeSheet(true); setMode('land'); sfx('open'); R().cam.z = Math.min(R().cam.z, 0.55); R().clamp(); return; }
      if (UI.sheet === n) closeSheet(); else openSheet(n);
    }));
    $('#res').onclick = (e) => { if (e.target.closest('.r.gold')) { sfx('tap'); openSheet('store'); } else openSheet('economy'); };
    $('#sheetBody').addEventListener('click', (e) => { if (e.target.closest('[data-shop]')) { sfx('tap'); openSheet('store'); } });
    $('#sheetBody').addEventListener('scroll', () => { UI.sheetScrollT = performance.now(); }, { passive: true });
    document.body.classList.toggle('founder', !!(LH.iap && LH.iap.isFounder()));
    // one place for goals: the card opens the hub (or moves up a stage when that is ready)
    $('#goalCard').onclick = () => {
      if (LH.audio) LH.audio.unlock();
      const r = G().stageReq(); if (r && r.ready) { promote(); return; }
      if (UI.sheet === 'missions') { closeSheet(); return; }
      haptic('light'); if (UI.mTab === 'album') UI.mTab = 'missions'; UI.mStage = S().stage; openSheet('missions');
    };
    $('#clockChip').onclick = () => {
      const s = S();
      if (s.paused) { s.paused = false; s.speed = 1; }
      else if (s.speed < 3) s.speed++;
      else s.paused = true;
      sfx('tap'); haptic('light'); UI.frame(1);
      if (s.paused) toast(t('paused'));
    };
    $('#gearBtn').onclick = () => openSheet('settings');
    $('#scrim').onclick = () => closeSheet();
    $('#pbCancel').onclick = () => { sfx('close'); setMode('idle'); };
    $('#pbPan').onclick = () => { UI.panLock = !UI.panLock; sfx('tap'); haptic('light'); updateBar(); };
    $('#pbOk').onclick = () => {
      if (UI.okHook && UI.okHook()) return; // zfeat13.js
      if (UI.mode === 'bulldoze') {
        const b = UI.bdTarget;
        if (b) { const rf = G().demolish(b); sfx('demolish'); haptic('heavy'); R().floater(b.x, b.y, '+' + fmt(rf)); UI.bdTarget = null; R().highlight = null; updateBar(); refreshHUD(); }
        else setMode('idle');
        return;
      }
      if (UI.mode === 'line') { finishLine(); return; }
      if (UI.mode === 'edit') { UI.fromInv = false; setMode('idle'); return; }
      if (UI.mode === 'grid') { UI.gridLay(); return; }
      if (UI.mode === 'land' || (UI.mode === 'place' && UI.def.quick)) { setMode('idle'); return; }
      confirmPlace();
    };
    $$('[data-z]').forEach((b) => (b.onclick = () => {
      const [w, h] = R().size();
      if (b.dataset.z === 'in') R().zoomAt(1.3, w / 2, h / 2);
      else if (b.dataset.z === 'out') R().zoomAt(1 / 1.3, w / 2, h / 2);
      else { R().cam.z = 0.9; R().centerOn(6, 7); }
      sfx('tap');
    }));
    // menu
    $('#mContinue').onclick = () => startGame(false);
    $('#mNew').onclick = () => newCity();
    $('#mSaves').onclick = () => { sfx('tap'); openSheet('saves'); };
    $('#mAch').onclick = () => { if (!S() || S().demo || !G().slot()) { if (!G().menuCity()) { applyText(); return; } } UI.mTab = 'ach'; openSheet('missions'); };
    $('#mSet').onclick = () => openSheet('settings');
    $('#mAbout').onclick = () => { sfx('tap'); openSheet('about'); };
    $('#mGuide').onclick = () => { sfx('tap'); openSheet('guide'); };
    $('#mScen').onclick = () => { if (LH.audio) LH.audio.unlock(); openSheet('scenarios'); };
    $$('.langs button').forEach((b) => (b.onclick = () => setLang(b.dataset.lang)));

    // game events
    G().on('tick', refreshHUD);
    // goals finished at the same moment arrive as one card ("2 achievements unlocked") instead of a stack of toasts
    const doneQ = []; let doneT = 0;
    const flushDone = () => {
      const q = doneQ.splice(0); if (!q.length) return;
      sfx('mission'); haptic('medium');
      if (q.length === 1) { const [k, g] = q[0]; toast(`${ic(k === 'ach' ? 'trophy' : 'flag')} ${t(k === 'ach' ? 'achDone' : 'missionDone')}: ${L(g.title)}`, 'good', 3200); hydrateIcons($('#toasts')); return; }
      const allAch = q.every(([k]) => k === 'ach'), allMis = q.every(([k]) => k === 'm');
      const head = LH.lang === 'tr' ? `${q.length} ${allAch ? 'başarım açıldı' : allMis ? 'görev tamamlandı' : 'hedef tamamlandı'}` : `${q.length} ${allAch ? 'achievements unlocked' : allMis ? 'missions complete' : 'goals complete'}`;
      const el = toast(`<span class="tm10"><i></i><i></i><b>${q.length}</b></span><span class="tt10"><b>${head}</b><small>${q.map(([, g]) => esc(L(g.title))).join(' · ')}</small></span><span class="tc10">${ic('chev')}</span>`, 'good merged', 4200);
      el.onclick = () => { UI.mTab = allMis ? 'missions' : 'ach'; openSheet('missions'); el.remove(); };
      hydrateIcons($('#toasts'));
    };
    const queueDone = (k, g) => { doneQ.push([k, g]); clearTimeout(doneT); doneT = setTimeout(flushDone, 450); };
    G().on('mission', (m) => queueDone('m', m));
    G().on('achievement', (a) => queueDone('ach', a));
    G().on('event', (ev, info) => {
      sfx('event'); haptic('light');
      if (info.gift) { toast(`${ic('star')} ${L(ev.title)} · ${coin}+${fmt(info.gift)}`, 'good', 3500); return; }
      eventCard(ev, info);
    });
    G().on('built', (b) => {
      const d = LH.DEFS[b.id];
      if (LH.needsRoad(d) && !G().hasRoadAt(b.x, b.y, d.size)) { toast(`${ic('road')} ${t('tutorial2')}`, 'bad', 2600); return; }
      const m = G().meta();
      if (!m.priceTip && G().costOf(d) > d.cost) { m.priceTip = 1; G().saveMeta(); setTimeout(() => toast(`↑ ${t('priceTip')}`, '', 4200), 900); }
    });
    G().on('plot', () => { });
    G().on('finished', (b) => { const d = LH.DEFS[b.id]; sfx('upgrade'); haptic('medium'); toast(`${ic('check')} ${t('builtDone', { b: L(d.name) })}`, 'good', 2600, { group: 'built', name: L(d.name), at: [b.x + d.size / 2, b.y + d.size / 2] }); hydrateIcons($('#toasts')); });
    G().on('request', ({ tpl, h, gold }) => { sfx('coin'); haptic('light'); R().floater(h.x, h.y, '+' + fmt(gold), '#4a6f53'); toast(`${tpl.e} ${t('reqDone')} · ${coin}+${fmt(gold)}`, 'good', 2400, { at: [h.x + 0.5, h.y + 0.5] }); });
    G().on('research', (x) => { sfx('mission'); haptic('medium'); toast(`${ic('key')} ${t('researchDone', { r: L(x.name) })}`, 'good', 3200); hydrateIcons($('#toasts')); });
    G().on('fire', (f) => { sfx('event'); haptic('medium'); toast(`🔥 ${t('fire')}`, 'bad', 4200, f ? { at: [f.x + 0.5, f.y + 0.5] } : undefined); });
    G().on('fireEnd', (f) => toast(f.saved ? `🚒 ${t('fireOut')}` : `🌲 ${t('fireBurnt')}`, f.saved ? 'good' : '', 2800, f ? { at: [f.x + 0.5, f.y + 0.5] } : undefined));
    G().on('season', (se) => toast(`${SEASON_E[S().season || 0]} ${L(se.name)}`, '', 2600));
    G().on('weather', (k) => { const w = LH.WEATHER[k]; if (!w || k === 'clear' || k === 'cloudy') return; toast(`${w.e} ${t('wxStart', { w: L(w.name) })}${w.tip ? `<br><small>${L(w.tip)}</small>` : ''}`, '', 3400); refreshHUD(); });
    G().on('scenarioWon', (sc) => { sfx('stage'); haptic('heavy'); celebrate(L(sc.name), [], t('scenarioWon')); });
    G().on('story', (ch) => setTimeout(() => UI.storyDialog(ch), 500));
    G().on('level', (l, gold) => { sfx('coin'); haptic('light'); toast(`🏅 <b>${t('levelUp', { n: l })}</b> ${coin}+${fmt(gold)}${l % 5 === 0 ? `<br><small>${t('perkInc', { n: Math.round((G().levelPerks(l).inc - 1) * 100) })}</small>` : ''}`, 'good', 3000, { group: 'level' }); refreshHUD(); });
    G().on('festival', () => { sfx('stage'); haptic('heavy'); if (R().fireworkVolley) R().fireworkVolley(6); toast(`🎉 ${t('festivalOn')}`, 'good', 3200); refreshHUD(); });
    G().on('set', (sd, si) => { sfx('mission'); haptic('medium'); R().sparkle(Math.floor(si.x), Math.floor(si.y), 1); toast(`${sd.e} ${t('newSet', { s: L(sd.name) })} · ${L(sd.desc)}`, 'good', 4200); });
    G().on('day', (d, mk) => { if (mk && S().blist.some((b) => LH.DEFS[b.id].proc)) toast(`📈 ${t('marketToast', { g: goodName(mk.good), m: mk.mult })}`, '', 3200); });
    G().on('newDay', () => { setTimeout(loginCard, 1800); if (UI.sheet && document.querySelector('#sheetBody [data-rst]')) rerender(); });
    setInterval(() => UI.tickReset && UI.tickReset(), 20000);
  };
})();
