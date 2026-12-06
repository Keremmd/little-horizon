/* The rainbow: a thin, faint, natural bow far behind the town, like one seen through a window after the rain.
 * It belongs to the map, not the screen: it stands over the middle of your town, slides away when you pan to other
 * land and shrinks when you zoom out (it fades out on the painted far map). It is drawn under the roads, trees and
 * buildings, so the town stands in front of it. Only part of the bow shows; both ends melt into the air.
 * render.js runs the timer (a cloudy spell clearing up in daylight, half the time) and sets R.rbA (0..1) and R.rbAge
 * (seconds); it calls R.rainbowDraw(ctx, farAlpha) in world space right after the ground. Test switch: R.rainbow(26). */
(function () {
  const LH = window.LH, R = LH.render;
  // natural colours, outer (red) to inner (violet)
  const SPEC = [[236, 96, 92], [250, 160, 86], [252, 222, 110], [124, 204, 122], [92, 172, 222], [108, 124, 226], [156, 112, 214]];
  const spec = (f) => { const x = Math.max(0, Math.min(0.9999, f)) * (SPEC.length - 1), i = Math.floor(x), t = x - i, a = SPEC[i], b = SPEC[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  // a soft band of many thin rings, strongest in its middle
  function band(c, cx, cy, r, bw, alpha, reverse) {
    const n = 28;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, col = spec(reverse ? 1 - f : f), env = Math.sin(Math.PI * f) ** 0.7;
      c.strokeStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${(alpha * env).toFixed(3)})`;
      c.lineWidth = (bw / n) * 1.6; c.beginPath(); c.arc(cx, cy, r - f * bw, Math.PI, Math.PI * 2); c.stroke();
    }
  }
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3));

  // the bow, painted once in world units (at twice the detail)
  const RAD = 175, BW = 11, PAD = 30, SC = 2;
  let img = null;
  function bow() {
    if (img) return img;
    img = document.createElement('canvas'); img.width = (RAD * 2 + PAD * 2) * SC; img.height = (RAD + PAD * 2) * SC;
    const c = img.getContext('2d'); c.scale(SC, SC); const cx = RAD + PAD, cy = RAD + PAD;
    // a little brighter inside the bow, as in nature
    const sky = c.createRadialGradient(cx, cy, RAD * 0.45, cx, cy, RAD - BW); sky.addColorStop(0, 'rgba(255,255,255,0)'); sky.addColorStop(1, 'rgba(255,255,255,0.10)');
    c.fillStyle = sky; c.beginPath(); c.arc(cx, cy, RAD - BW, Math.PI, Math.PI * 2); c.fill();
    band(c, cx, cy, RAD, BW, 0.65);
    band(c, cx, cy, RAD * 1.16, BW * 0.8, 0.15, true); // the faint second bow, colours the other way round
    // only the upper part shows: both ends melt into the air well above the ground
    c.globalCompositeOperation = 'destination-in';
    let g;
    if (c.createConicGradient) {
      g = c.createConicGradient(Math.PI, cx, cy);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.07, 'rgba(0,0,0,0)'); g.addColorStop(0.2, 'rgba(0,0,0,1)');
      g.addColorStop(0.3, 'rgba(0,0,0,1)'); g.addColorStop(0.43, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    } else { // older iOS: fade from the top down instead
      g = c.createLinearGradient(0, PAD, 0, cy); g.addColorStop(0, '#000'); g.addColorStop(0.35, '#000'); g.addColorStop(0.75, 'rgba(0,0,0,0)');
    }
    c.fillStyle = g; c.fillRect(0, 0, cx * 2, cy + PAD);
    return img;
  }

  // the middle of the town (its buildings), looked up again every few seconds
  let town = null, townT = 0;
  function middle() {
    const now = performance.now(); if (town && now - townT < 3000) return town; townT = now;
    let su = 0, sv = 0, k = 0;
    for (const b of LH.state.blist) { const d = LH.DEFS[b.id]; if (d.road) continue; su += b.x + d.size / 2; sv += b.y + d.size / 2; k++; }
    town = k ? [su / k, sv / k] : [8, 10]; return town;
  }

  R.rainbowSpot = () => { const t = middle(); return [t[0] - 2.5, t[1] - 2.5]; }; // where the bow stands (zprop10.js flies there)
  R.rainbowDraw = function (ctx, FA) {
    const a = (R.rbA || 0) * (1 - (FA || 0)); if (a <= 0.01) return;
    const t = middle(), [x, y] = R.P(t[0] - 2.5, t[1] - 2.5, 0), grow = ease((R.rbAge || 0) / 3);
    ctx.save(); ctx.globalAlpha = a * grow;
    ctx.drawImage(bow(), x - RAD - PAD, y - RAD - PAD, RAD * 2 + PAD * 2, RAD + PAD * 2);
    ctx.restore();
  };
})();
