/* Door engine. Draws a garage door from a small description and sets it into a photo.
   A door is worked out as a height map in inches, then lit, so panels, grooves and
   windows cast real shadows at any size and in any colour. */
(function (root) {
'use strict';
const STYLES = {
  classic:  { name: 'Classic raised panel', short: 'Classic', wins: ['none','clear','grid','arch'] },
  long:     { name: 'Long raised panel',    short: 'Long panel', wins: ['none','clear','grid','arch'] },
  stamped:  { name: 'Stamped carriage',     short: 'Stamped carriage', wins: ['none','clear','grid','arch'] },
  carriage: { name: 'Overlay carriage house', short: 'Carriage house', wins: ['none','clear','grid','arch'] },
  plank:    { name: 'Modern plank',         short: 'Modern plank', wins: ['none','clear','side'] },
  glass:    { name: 'Full-view glass',      short: 'Full glass', wins: ['clear','frost'] }
};
const WINS = { none: 'No windows', clear: 'Clear', grid: 'Divided', arch: 'Arched', side: 'Side stack', frost: 'Frosted' };
const COLORS = {
  white: ['White','#eeeeea'], almond: ['Almond','#ddd2bd'], sand: ['Sandstone','#b9a88e'], clay: ['Clay','#8d6f58'],
  gray: ['Gray','#8d9296'], charcoal: ['Charcoal','#44484c'], black: ['Black','#232527'], bronze: ['Bronze','#43372e'],
  green: ['Evergreen','#2f4a3e'], blue: ['Harbor blue','#2f4c6b'], red: ['Barn red','#7d2a26'],
  cedar: ['Cedar grain','#96633f', [[.30,.155,.075],[.47,.265,.14],[.60,.37,.21]]],
  walnut: ['Walnut grain','#5b3a26', [[.13,.07,.04],[.25,.145,.085],[.36,.22,.13]]]
};
const lin = c => (c /= 255) <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
const TO = new Uint8ClampedArray(4096); for (let i = 0; i < 4096; i++) { const v = i / 2048; TO[i] = Math.round(255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)); }
const srgb = v => TO[v < 0 ? 0 : v > 1.999 ? 4095 : v * 2048 | 0];
const hex = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16)));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
/* tileable value noise, 256 x 256 */
const NZ = (() => { const r = rng(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
function noise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), X = xi & 255, Y = (yi & 255) << 8, X1 = (xi + 1) & 255, Y1 = ((yi + 1) & 255) << 8;
  return (NZ[Y + X] * (1 - a) + NZ[Y + X1] * a) * (1 - b) + (NZ[Y1 + X] * (1 - a) + NZ[Y1 + X1] * a) * b; }

/* ---- 1. shape: heights in inches, plus glass and frame masks ---- */
function shape(o, W, H, k) {              // k = pixels per inch
  const hgt = new Float32Array(W * H), gl = new Uint8Array(W * H), wi = W / k, hi = H / k;
  const n = o.style === 'glass' ? 4 : Math.max(4, Math.round(hi / 21)), sh = hi / n, wide = wi > 140;
  const put = (x0, y0, x1, y1, f) => { const a = Math.max(0, Math.round(x0 * k)), b = Math.min(W, Math.round(x1 * k)), c = Math.max(0, Math.round(y0 * k)), d = Math.min(H, Math.round(y1 * k));
    for (let y = c; y < d; y++) for (let x = a; x < b; x++) f(y * W + x, Math.min((x + .5) / k - x0, x1 - (x + .5) / k), Math.min((y + .5) / k - y0, y1 - (y + .5) / k), (x + .5) / k, (y + .5) / k); };
  const cols = o.style === 'classic' ? (wide ? 8 : 4) : o.style === 'plank' ? (wide ? 4 : 2) : (wide ? 4 : 2), cw = wi / cols;
  const cell = (c, r, mx, my) => [c * cw + mx, r * sh + my, (c + 1) * cw - mx, (r + 1) * sh - my];
  /* raised panel: groove, slope back up, flat field */
  const raised = q => put(...q, (i, dx, dy) => { const d = Math.min(dx, dy); hgt[i] += d < .35 ? -.42 * smooth(d / .35) : d < .8 ? -.42 : d < 2.2 ? -.42 + .5 * smooth((d - .8) / 1.4) : .08; });
  const beads = q => put(...q, (i, dx, dy, x) => { const d = Math.min(dx, dy); let h = d < .5 ? -.38 * smooth(d / .5) : -.38; if (d > .7) { const w = (q[2] - q[0]) / Math.round((q[2] - q[0]) / 4.6), p = (x - q[0]) % w, g = Math.min(p, w - p); if (g < .22) h -= .22 * (1 - g / .22); } hgt[i] += h; });
  const win = (q, kind, fr) => { const [x0, y0, x1, y1] = q, w = x1 - x0, h = y1 - y0; fr = fr === undefined ? 1.5 : fr;
    put(x0, y0, x1, y1, (i, dx, dy, x, y) => {
      let inside = dx > fr && dy > fr, d = Math.min(dx, dy);
      if (kind === 'arch' && inside) { const t = (x - (x0 + x1) / 2) / (w / 2 - fr), top = y0 + fr + (h * .34) * (t * t); if (y < top) { inside = false; d = fr - (y - top < -1.2 ? 1.2 : top - y) * .5; } }
      if (inside && (kind === 'grid' || kind === 'arch')) { const cn = Math.max(2, Math.round((w - 2 * fr) / 9)), cwid = (w - 2 * fr) / cn, p = (x - x0 - fr) % cwid, g = Math.min(p, cwid - p); if ((g < .42 && x - x0 - fr > .5 && x1 - fr - x > .5) || (kind === 'grid' && Math.abs(y - (y0 + y1) / 2) < .42)) { hgt[i] = .1; return; } }
      if (inside) { hgt[i] = -.75; gl[i] = kind === 'frost' ? 2 : 1; } else hgt[i] = .34 * smooth(d / .3);
    }); };
  const top = o.win && o.win !== 'none' && o.style !== 'glass';
  const side = o.win === 'side';
  if (o.style === 'classic') for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) { const q = cell(c, r, wide ? 2.3 : 3, 3.2); if (top && r === 0) { if (wide) { if (c % 2 === 0) win([c * cw + 2.6, 3, (c + 2) * cw - 2.6, sh - 3], o.win); } else win([q[0], 3, q[2], sh - 3], o.win); } else raised(q); }
  if (o.style === 'long') for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) { const q = cell(c, r, 3.6, 3.2); top && r === 0 ? win([q[0], 3, q[2], sh - 3], o.win) : raised(q); }
  if (o.style === 'stamped') for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) { const q = cell(c, r, 4.2, 3.4); top && r === 0 ? win([q[0] - .4, 3, q[2] + .4, sh - 3], o.win) : beads(q); }
  if (o.style === 'carriage') {
    put(0, 0, wi, hi, (i, a, b, x) => { const p = x % 5.33, g = Math.min(p, 5.33 - p); if (g < .2) hgt[i] -= .2 * (1 - g / .2); });
    const B = .62, bd = 4.6, edge = (i, d) => { hgt[i] = B * smooth(d / .16); }, rowTop = sh;
    for (let c = 0; c < cols; c++) { const x0 = c * cw + .5, x1 = (c + 1) * cw - .5;
      put(x0, rowTop, x1, hi - .4, (i, dx, dy, x, y) => {                                   // cross-buck field with a board border
        const u = (x - x0) / (x1 - x0), v = (y - rowTop) / (hi - .4 - rowTop), wx = x1 - x0, hy = hi - .4 - rowTop, L = Math.hypot(wx, hy);
        const d1 = Math.abs(u - v) * wx * hy / L, d2 = Math.abs(u + v - 1) * wx * hy / L, half = bd * .5;
        if (dx < bd || dy < bd) edge(i, Math.min(dx, dy, Math.max(bd - dx, bd - dy))); else if (d1 < half) edge(i, half - d1); else if (d2 < half) edge(i, half - d2); });
      if (top) { put(x0, .4, x1, rowTop, (i, dx, dy) => edge(i, Math.min(dx, dy))); win([x0 + 3.2, 2.6, x1 - 3.2, sh - 2.4], o.win, 1.1); put(x0 + 3.2, 2.6, x1 - 3.2, sh - 2.4, i => { if (!gl[i]) hgt[i] += B; }); }
      else put(x0, .4, x1, rowTop, (i, dx, dy) => { if (dx < bd || dy < bd) edge(i, Math.min(dx, dy, Math.max(bd - dx, bd - dy))); });
    } }
  if (o.style === 'plank') { const p = sh / 3;
    put(0, 0, wi, hi, (i, a, b, x, y) => { const q = y % p, g = Math.min(q, p - q); if (g < .32) hgt[i] -= .34 * (1 - (g / .32) * (g / .32)); });
    if (top && !side) for (let c = 0; c < cols; c++) win(cell(c, 0, wide ? 4.5 : 4, 3.4), 'clear', 1);
    if (side) for (let r = 0; r < n; r++) win([wi - (wide ? 34 : 27), r * sh + 3.6, wi - 6, (r + 1) * sh - 3.6], 'clear', 1); }
  if (o.style === 'glass') for (let r = 0; r < n; r++) { const pc = wide ? 5 : 3, pw = (wi - 3) / pc; for (let c = 0; c < pc; c++) win([1.5 + c * pw + .9, r * sh + 1.6, 1.5 + (c + 1) * pw - .9, (r + 1) * sh - 1.6], o.win === 'frost' ? 'frost' : 'clear', .55); }
  for (let r = 1; r < n; r++) put(0, r * sh - .55, wi, r * sh + .55, (i, a, b, x, y) => { if (!gl[i]) { const g = Math.abs(y - r * sh) / .55; hgt[i] = Math.min(hgt[i], .1) - .55 * (1 - g * g); } });   // joints between sections
  return { hgt, gl, n, sh, wide };
}
/* ---- 2. light it once; colours reuse the result ---- */
const cache = new Map();
function relief(o, W, H, k) {
  const key = [o.style, o.win, W, H].join(); if (cache.has(key)) return cache.get(key);
  const s = shape(o, W, H, k), h = s.hgt, N = W * H, dif = new Float32Array(N), spe = new Float32Array(N);
  const px = new Float32Array(N); for (let i = 0; i < N; i++) px[i] = h[i] * k;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (!s.gl[i]) px[i] += (noise(x * .05 / k * 8, y * 1.6 / k * 8) - .5) * .055 * k + (noise(x * .35, y * .9) - .5) * .05;   // embossed grain
  /* soft occlusion: how far below the neighbourhood */
  const rad = Math.max(2, Math.round(1.5 * k)), t = new Float32Array(N), bl = new Float32Array(N);
  for (let y = 0; y < H; y++) { let a = 0; const r0 = y * W; for (let x = -rad; x <= rad; x++) a += px[r0 + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { t[r0 + x] = a; a += px[r0 + Math.min(W - 1, x + rad + 1)] - px[r0 + Math.max(0, x - rad)]; } }
  const nn = (2 * rad + 1) * (2 * rad + 1);
  for (let x = 0; x < W; x++) { let a = 0; for (let y = -rad; y <= rad; y++) a += t[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { bl[y * W + x] = a / nn; a += t[Math.min(H - 1, y + rad + 1) * W + x] - t[Math.max(0, y - rad) * W + x]; } }
  const LX = -.42, LY = -.58, LZ = .70, sx = LX / LZ, sy = LY / LZ, amb = .5, sun = .5 / LZ, steps = Math.min(12, Math.ceil(1.3 * k));
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const l = x ? i - 1 : i, r = x < W - 1 ? i + 1 : i, u = y ? i - W : i, d = y < H - 1 ? i + W : i;
    let nx = (px[l] - px[r]) * .5, ny = (px[u] - px[d]) * .5; const m = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= m; ny *= m;
    let sh = 1; for (let q = 1; q <= steps; q++) { const X = Math.round(x + sx * q), Y = Math.round(y + sy * q); if (X < 0 || Y < 0 || X >= W || Y >= H) break; const o2 = px[Y * W + X] - px[i] - q; if (o2 > 0) { sh = Math.min(sh, 1 - Math.min(1, o2 * .9)); if (sh < .05) break; } }
    const ao = clamp(1 - Math.max(0, bl[i] - px[i]) * .26 / Math.sqrt(k / 5), .42, 1);
    dif[i] = amb * ao * (.86 + .14 * m - .22 * ny) + sun * sh * Math.max(0, nx * LX + ny * LY + m * LZ);
    const nh = Math.max(0, nx * -.228 + ny * -.315 + m * .921); spe[i] = (Math.pow(nh, 60) * .8 * sh + .0035) * ao;
  }
  s.dif = dif; s.spe = spe; if (cache.size > 7) cache.delete(cache.keys().next().value); cache.set(key, s); return s;
}
/* ---- 3. colour, glass, hardware ---- */
const grainCache = new Map();
function grain(ramp, id, W, H, k, sh, up) {                    // up: boards run vertically
  const key = id + W + '.' + H + up; if (grainCache.has(key)) return grainCache.get(key);
  const a = new Float32Array(W * H * 3), p = sh / 3 * k;
  for (let y = 0, i = 0; y < H; y++) { for (let x = 0; x < W; x++, i += 3) {
    const row = Math.floor(up ? x / k / 5.33 : y / p), board = up ? 0 : Math.floor(x / (W / 3) + NZ[row * 7 & 255] * 2.7), s = NZ[(row * 31 + board * 57) & 65535], X = up ? y / k + s * 70 : x / k, Yy = (up ? x : y) / k + s * 90;
    const w = noise(X * .035 + s * 40, Yy * .5) * 3.2, rings = .5 + .5 * Math.sin((Yy * 2.1 + w * 3.4 + noise(X * .012, Yy * .2) * 9)), fine = noise(X * .22, Yy * 7.5);
    const t = clamp(rings * .55 + fine * .5 + (s - .5) * .2, 0, 1), c = t < .5 ? 0 : 1, f = t < .5 ? t * 2 : t * 2 - 1;
    for (let j = 0; j < 3; j++) a[i + j] = (ramp[c][j] * (1 - f) + ramp[c + 1][j] * f) ** 1.55; } }
  if (grainCache.size > 3) grainCache.clear(); grainCache.set(key, a); return a;
}
function paint(o) {
  const inW = o.w * 12, inH = o.h * 12, W = Math.round(o.px), k = W / inW, H = Math.round(inH * k), s = relief(o, W, H, k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), im = c.createImageData(W, H), D = im.data;
  const col = COLORS[o.color] || COLORS.white, base = hex(col[1]), g = col[2] ? grain(col[2], o.color, W, H, k, s.sh, o.style === 'carriage' || o.style === 'stamped' ? 1 : 0) : null, r = rng(9);
  const frameDark = o.style === 'glass';
  for (let i = 0, p = 0; i < W * H; i++, p += 4) {
    if (s.gl[i]) {                                             // window: sky above, trees below, dim room behind
      const x = (i % W) / W, y = (i / W | 0) / H, yy = o.style === 'glass' || o.win === 'side' ? y : clamp((y * s.n - .15) / .7, 0, 1);
      const tree = .46 + .20 * noise(x * 9 + 3, 2) + .07 * noise(x * 46, 9), up = yy < tree; let q;
      if (s.gl[i] === 2) { q = .50 + .12 * (1 - y) + .05 * noise(x * 14, y * 8); D[p] = srgb(q * .93); D[p + 1] = srgb(q); D[p + 2] = srgb(q * 1.0); }
      else { const sk = up ? .20 + .20 * (1 - yy / tree) : .018 + .03 * noise(x * 60, y * 50) * noise(x * 13, y * 20 + 4), st = .035 * smooth((noise(x * 5 + y * 3.1, 3.3) - .45) * 4), sh = Math.min(1, s.dif[i] + .28);
        D[p] = srgb((sk * .74 + st) * sh); D[p + 1] = srgb((sk * .88 + st) * sh); D[p + 2] = srgb((sk * 1.0 + st) * sh); }
    } else { const f = s.dif[i], e = s.spe[i] * (g ? .35 : 1), j = i * 3;
      D[p] = srgb((g ? g[j] : base[0]) * f + e); D[p + 1] = srgb((g ? g[j + 1] : base[1]) * f + e); D[p + 2] = srgb((g ? g[j + 2] : base[2]) * f + e); }
    D[p + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  if (o.hw && o.style !== 'glass' && o.style !== 'plank') hardware(c, o, s, k, inW, inH);
  const v = c.createLinearGradient(0, H - 1.6 * k, 0, H); v.addColorStop(0, 'rgba(12,12,14,0)'); v.addColorStop(.35, 'rgba(12,12,14,.92)'); c.fillStyle = v; c.fillRect(0, H - 1.6 * k, W, 1.6 * k);   // bottom seal
  if (o.set) {                                                 // shade from the header and jambs of a real opening
    const h = c.createLinearGradient(0, 0, 0, H * .16); h.addColorStop(0, 'rgba(8,10,16,.5)'); h.addColorStop(.35, 'rgba(8,10,16,.2)'); h.addColorStop(1, 'rgba(8,10,16,0)'); c.fillStyle = h; c.fillRect(0, 0, W, H * .16);
    for (const x of [0, W]) { const j = c.createLinearGradient(x, 0, x ? W - W * .012 : W * .012, 0); j.addColorStop(0, 'rgba(8,10,16,.42)'); j.addColorStop(1, 'rgba(8,10,16,0)'); c.fillStyle = j; c.fillRect(x ? W - W * .012 : 0, 0, W * .012, H); }
    if (o.tint) { c.globalCompositeOperation = 'multiply'; c.fillStyle = o.tint; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  }
  return cv;
}
function hardware(c, o, s, k, w, h) {
  const pair = s.wide ? [w * .25, w * .75] : [w * .5], iron = (f) => { c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = .6 * k; c.shadowOffsetX = .35 * k; c.shadowOffsetY = .5 * k; c.fillStyle = '#17181a'; f(); c.restore(); };
  const strap = (x, y, d) => { const L = 15; iron(() => { c.beginPath(); c.moveTo(x * k, (y - 1) * k); c.lineTo((x + d * (L - 3)) * k, (y - .55) * k); c.quadraticCurveTo((x + d * (L - 2)) * k, (y - 1.5) * k, (x + d * L) * k, y * k); c.quadraticCurveTo((x + d * (L - 2)) * k, (y + 1.5) * k, (x + d * (L - 3)) * k, (y + .55) * k); c.lineTo(x * k, (y + 1) * k); c.closePath(); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.22)'; for (const q of [1.6, 6, 10.4]) { c.beginPath(); c.arc((x + d * q) * k, (y - .1) * k, .3 * k, 0, 7); c.fill(); } };
  for (const m of pair) {
    for (const d of [-1, 1]) { const x = (m + d * 2.3) * k, y = (s.sh * 2 + (o.style === 'carriage' ? -3 : 0)) * k; iron(() => { c.beginPath(); c.roundRect(x - .62 * k, y - 5.4 * k, 1.24 * k, 2.2 * k, .5 * k); c.roundRect(x - .62 * k, y + 3.2 * k, 1.24 * k, 2.2 * k, .5 * k); c.fill(); c.beginPath(); c.roundRect(x - .4 * k, y - 4.4 * k, .8 * k, 8.8 * k, .4 * k); c.fill(); }); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - .22 * k, y - 4 * k, .16 * k, 8 * k); }
    const half = s.wide ? w * .25 : w * .5; for (const d of [-1, 1]) for (const y of [s.sh * .16 + (o.style === 'carriage' ? s.sh : 0) - (o.style === 'carriage' ? 1 : 1.6), h - 3]) strap(m + d * (half - .6), y, -d);
  }
}
/* ---- 4. set it into a photo ---- */
/* solve the 3x3 that sends a w x h rectangle onto four points */
function quadCSS(w, h, q) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q.flat(), dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, H = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + H * x3, d = y1 - y0 + g * y1, e = y3 - y0 + H * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${H / h},0,0,1,0,${x0},${y0},0,1)`;
}
/* one frame of the door at t = 0 shut .. 1 open, seen from outside, drawn in thin strips */
function frame(cx, img, back, t) {
  const W = cx.canvas.width, H = cx.canvas.height; cx.clearRect(0, 0, W, H);
  if (t > 0 && back) { cx.drawImage(back, 0, 0, W, H); }
  if (t <= 0) { cx.drawImage(img, 0, 0, W, H); return; }
  const r = H * .155, lift = t * H * .985, st = Math.max(2, Math.round(H / 170)), sy = img.height / H, arc = r * Math.PI / 2;
  const at = s => { const over = s - (H - r); if (over <= 0) return [H - s, 0]; if (over < arc) { const a = over / r; return [r - r * Math.sin(a), r * (1 - Math.cos(a))]; } return [0, r + (over - arc)]; };   // [screen y, depth]
  for (let y = 0; y < H; y += st) {                             // top strip first, so nearer strips cover it
    const s0 = H - y + lift, s1 = Math.max(lift, s0 - st), A = at(s0), B = at(s1), dep = (A[1] + B[1]) / 2 / H, f = 1 / (1 + dep * .17), horizon = H * .30;
    let ya = A[0], yb = B[0]; const fa = 1 / (1 + A[1] / H * .17), fb = 1 / (1 + B[1] / H * .17); ya = horizon + (ya - horizon) * fa; yb = horizon + (yb - horizon) * fb;
    const top = Math.min(ya, yb), hh = Math.abs(yb - ya) + 1; if (hh < .3) continue; const w = W * f;
    cx.drawImage(img, 0, y * sy, img.width, Math.min(st, H - y) * sy, (W - w) / 2, top, w, hh);
    if (dep > .002) { cx.fillStyle = `rgba(10,11,14,${Math.min(.78, dep * 2.6)})`; cx.fillRect((W - w) / 2, top, w, hh); }
  }
  const gy = H - lift, sg = cx.createLinearGradient(0, gy, 0, gy + H * .10); sg.addColorStop(0, 'rgba(0,0,0,.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); if (gy > r * .2) { cx.fillStyle = sg; cx.fillRect(0, gy, W, H * .10); }
}
function price(o) {                                            // sample installed prices, one door
  const b = { classic: 1150, long: 1250, stamped: 1500, carriage: 2550, plank: 1650, glass: 3300 }[o.style], big = o.w > 11 ? 1.62 : 1, w = { none: 0, clear: 230, grid: 290, arch: 340, side: 520, frost: 0 }[o.win] || 0;
  const v = (b + w * (o.style === 'glass' ? .5 : 1)) * big + (COLORS[o.color][2] ? 280 * big : ['white', 'almond', 'sand'].includes(o.color) ? 0 : 140) + (o.hw ? 95 * big : 0) + [0, 260, 480][o.ins || 0] * big + (o.opener ? 540 : 0);
  return [Math.round(v / 50) * 50, Math.round(v * 1.2 / 50) * 50];
}
root.Door = { STYLES, WINS, COLORS, paint, quadCSS, frame, price };
})(window);
