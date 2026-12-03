/* Removes the vertical "band" seams Gemini sometimes paints into the screenshot backgrounds.
 *   node fix-seams.js ../art/bg-04.png [more files…]
 * Finds the two strongest vertical tone steps (one in each half) in the upper part of the image,
 * then shifts the middle column's colour row by row so it meets the side bands without a step.
 * Only the top 30% is changed: below that the middle column is hidden behind the phone. */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const exe = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

function pageFix(src) {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      const w = img.width, h = img.height, c = document.createElement('canvas');
      c.width = w; c.height = h;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, w, h), p = d.data;
      const lum = (i) => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
      const top = Math.round(h * 0.25), lim = Math.round(h * 0.3);
      // signed step strength of every column over the top quarter
      const step = new Float32Array(w);
      for (let col = 4; col < w - 4; col++) {
        let s = 0;
        for (let y = 0; y < top; y += 2) s += lum((y * w + col + 3) * 4) - lum((y * w + col - 3) * 4);
        step[col] = s / (top / 2);
      }
      const find = (a, b) => { let best = a; for (let i = a; i < b; i++) if (Math.abs(step[i]) > Math.abs(step[best])) best = i; return best; };
      const L = find(Math.round(w * 0.12), Math.round(w * 0.45)), R = find(Math.round(w * 0.55), Math.round(w * 0.88));
      const res = { w, h, L, R, stepL: +step[L].toFixed(2), stepR: +step[R].toFixed(2), changed: false };
      if (Math.abs(step[L]) < 0.6 && Math.abs(step[R]) < 0.6) return done(res);
      // per-row colour offset at each seam (median-ish: mean of a narrow strip on both sides)
      const off = (y, sx, dir) => {
        const o = [0, 0, 0];
        for (let k = 6; k < 18; k++) for (let ch = 0; ch < 3; ch++) o[ch] += p[(y * w + sx - dir * k) * 4 + ch] - p[(y * w + sx + dir * k) * 4 + ch];
        return o.map((v) => v / 12);
      };
      const rowsL = [], rowsR = [];
      for (let y = 0; y < lim; y++) { rowsL.push(off(y, L, 1)); rowsR.push(off(y, R, -1)); }
      const smooth = (rows) => rows.map((_, y) => { const o = [0, 0, 0]; let n = 0; for (let k = Math.max(0, y - 40); k < Math.min(rows.length, y + 40); k++) { for (let ch = 0; ch < 3; ch++) o[ch] += rows[k][ch]; n++; } return o.map((v) => v / n); });
      const sL = smooth(rowsL), sR = smooth(rowsR);
      for (let y = 0; y < lim; y++) for (let col = L; col <= R; col++) {
        const t = (col - L) / Math.max(1, R - L);
        for (let ch = 0; ch < 3; ch++) {
          const i = (y * w + col) * 4 + ch;
          p[i] = Math.max(0, Math.min(255, p[i] + sL[y][ch] * (1 - t) + sR[y][ch] * t));
        }
      }
      // bridge the few pixels right on each seam so no thin line is left
      for (const sx of [L, R]) for (let y = 0; y < lim; y++) {
        const a0 = (y * w + sx - 7) * 4, b0 = (y * w + sx + 7) * 4;
        for (let k = -6; k <= 6; k++) {
          const t = (k + 7) / 14, i = (y * w + sx + k) * 4;
          for (let ch = 0; ch < 3; ch++) p[i + ch] = p[a0 + ch] * (1 - t) + p[b0 + ch] * t;
        }
      }
      x.putImageData(d, 0, 0);
      res.changed = true; res.png = c.toDataURL('image/png');
      done(res);
    };
    img.src = src;
  });
}

(async () => {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('usage: node fix-seams.js <image.png> […]'); return; }
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage();
  for (const f of files) {
    const src = 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
    const r = await page.evaluate(pageFix, src);
    if (r.changed) fs.writeFileSync(f, Buffer.from(r.png.split(',')[1], 'base64'));
    console.log(path.basename(f), r.changed ? 'fixed' : 'no seam', `L=${r.L} (${r.stepL}) R=${r.R} (${r.stepR})`);
  }
  await browser.close();
})();
