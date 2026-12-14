// محرك معالجة الصور — يعمل كله داخل الجهاز ولا يرسل أي صورة.
// لا يولّد هذا المحرك محتوى جديداً: يقص ويقوّم ويعدّل الإضاءة والألوان فقط، فلا تتغير الأرقام أو الأختام أو الصور.

export const MM_PER_IN = 25.4;

/* ---------- تحميل الصور ---------- */
export function loadFile(file, maxSide = 2400) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const x = c.getContext('2d', {willReadFrequently: true});
      x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
export function canvasFrom(src, maxSide = 2400) {
  const w0 = src.videoWidth || src.width, h0 = src.videoHeight || src.height;
  const k = Math.min(1, maxSide / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext('2d', {willReadFrequently: true}).drawImage(src, 0, 0, c.width, c.height);
  return c;
}

/* ---------- كشف الحواف ---------- */
export const fullCorners = c => [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]];
export function detect(src, maxW = 360) {
  const W0 = src.videoWidth || src.width, H0 = src.videoHeight || src.height;
  const k = Math.min(1, maxW / Math.max(W0, H0));
  const w = Math.max(8, Math.round(W0 * k)), h = Math.max(8, Math.round(H0 * k));
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const tx = t.getContext('2d', {willReadFrequently: true}); tx.drawImage(src, 0, 0, w, h);
  const d = tx.getImageData(0, 0, w, h).data;
  const R = [], G = [], B = [], band = 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x >= band && x < w - band && y >= band && y < h - band) continue;
    const i = (y * w + x) * 4; R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]);
  }
  const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
  const mr = med(R.slice()), mg = med(G.slice()), mb = med(B.slice());
  let dev = 0; for (let i = 0; i < R.length; i++) dev += Math.abs(R[i] - mr) + Math.abs(G[i] - mg) + Math.abs(B[i] - mb);
  dev /= R.length;
  const T = Math.max(55, dev * 2.6);
  const m = new Uint8Array(w * h);
  for (let p = 0, i = 0; p < w * h; p++, i += 4) m[p] = (Math.abs(d[i] - mr) + Math.abs(d[i + 1] - mg) + Math.abs(d[i + 2] - mb)) > T ? 1 : 0;
  const lab = new Int32Array(w * h), st = new Int32Array(w * h);
  let best = 0, bestL = 0, L = 0;
  for (let p = 0; p < w * h; p++) {
    if (!m[p] || lab[p]) continue;
    L++; let n = 0, sp = 0; st[sp++] = p; lab[p] = L;
    while (sp) {
      const q = st[--sp]; n++;
      const x = q % w, y = (q / w) | 0;
      if (x > 0 && m[q - 1] && !lab[q - 1]) { lab[q - 1] = L; st[sp++] = q - 1; }
      if (x < w - 1 && m[q + 1] && !lab[q + 1]) { lab[q + 1] = L; st[sp++] = q + 1; }
      if (y > 0 && m[q - w] && !lab[q - w]) { lab[q - w] = L; st[sp++] = q - w; }
      if (y < h - 1 && m[q + w] && !lab[q + w]) { lab[q + w] = L; st[sp++] = q + w; }
    }
    if (n > best) { best = n; bestL = L; }
  }
  const frac = best / (w * h);
  const full = [[0, 0], [W0, 0], [W0, H0], [0, H0]];
  if (frac < 0.08 || frac > 0.9) return {corners: full, found: false, frac};
  let tl = [0, 0, 1e9], tr = [0, 0, -1e9], br = [0, 0, -1e9], bl = [0, 0, 1e9];
  for (let p = 0; p < w * h; p++) {
    if (lab[p] !== bestL) continue;
    const x = p % w, y = (p / w) | 0;
    if (x + y < tl[2]) tl = [x, y, x + y];
    if (x + y > br[2]) br = [x, y, x + y];
    if (x - y > tr[2]) tr = [x, y, x - y];
    if (x - y < bl[2]) bl = [x, y, x - y];
  }
  const s = 1 / k;
  const c = [tl, tr, br, bl].map(q => [Math.min(W0, Math.max(0, (q[0] + .5) * s)), Math.min(H0, Math.max(0, (q[1] + .5) * s))]);
  if (quadArea(c) < 0.06 * W0 * H0) return {corners: full, found: false, frac};
  return {corners: c, found: true, frac: quadArea(c) / (W0 * H0)};
}
export function quadArea(c) { return Math.abs(c.reduce((a, p, i) => { const q = c[(i + 1) % 4]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; }
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function quadSize(c) { return [(dist(c[0], c[1]) + dist(c[3], c[2])) / 2, (dist(c[0], c[3]) + dist(c[1], c[2])) / 2]; }
export function quadRatio(c) { const [w, h] = quadSize(c); return w / h; }
export const rot = c => [c[3], c[0], c[1], c[2]];
export function orient(c, d) { const r = quadRatio(c); return ((r >= 1) !== (d.w >= d.h)) ? rot(c) : c; }
// تدوير دقيق للزوايا حول مركزها
function fineRotate(c, deg) {
  if (!deg) return c;
  const cx = c.reduce((a, p) => a + p[0], 0) / 4, cy = c.reduce((a, p) => a + p[1], 0) / 4, r = deg * Math.PI / 180;
  const cs = Math.cos(r), sn = Math.sin(r);
  return c.map(([x, y]) => [cx + (x - cx) * cs - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * cs]);
}

/* ---------- تقويم المنظور ---------- */
function sq2quad(c) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = c;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) > 1e-9 && (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9)) { g = (dx3 * dy2 - dx2 * dy3) / det; h = (dx1 * dy3 - dx3 * dy1) / det; }
  return {a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0, d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0, g, h};
}
export function srcData(side) {
  if (!side.sd) side.sd = side.src.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, side.src.width, side.src.height).data;
  return side.sd;
}
// يقص ويقوّم إلى مستطيل W×H، والتحسين اختياري
export function warp(side, W, H, p) {
  const src = side.src, sw = src.width, sh = src.height, sd = srcData(side);
  const m = sq2quad(fineRotate(side.corners, p ? p.angle : 0));
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const ox = out.getContext('2d'), od = ox.createImageData(W, H), o = od.data;
  for (let y = 0; y < H; y++) {
    const v = (y + .5) / H;
    for (let x = 0; x < W; x++) {
      const u = (x + .5) / W, den = m.g * u + m.h * v + 1;
      let sx = (m.a * u + m.b * v + m.c) / den - .5, sy = (m.d * u + m.e * v + m.f) / den - .5;
      if (sx < 0) sx = 0; if (sy < 0) sy = 0; if (sx > sw - 1.001) sx = sw - 1.001; if (sy > sh - 1.001) sy = sh - 1.001;
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy;
      const i00 = (iy * sw + ix) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy, j = (y * W + x) * 4;
      o[j] = sd[i00] * w00 + sd[i10] * w10 + sd[i01] * w01 + sd[i11] * w11;
      o[j + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
      o[j + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
      o[j + 3] = 255;
    }
  }
  if (p) enhance(o, W, H, p);
  ox.putImageData(od, 0, 0);
  return out;
}
// أقصى دقة حقيقية تسمح بها الصورة الأصلية (بكسل لكل ملم) — لا تكبير وهمي
export function sourcePxPerMm(side, d) {
  const [qw, qh] = quadSize(side.corners);
  return Math.min(qw / d.w, qh / d.h);
}

/* ---------- التحسين ---------- */
export const DEFAULTS = {auto: true, wb: false, exposure: 0, bri: 0, con: 1, highlights: 0, shadows: 0, temp: 0, gamma: 1, sat: 1, sharp: 0, clarity: 0, denoise: 0, deshadow: 0, mode: 'color', angle: 0};
export const PRESETS = [
  {id: 'auto', name: 'تحسين تلقائي', p: {auto: true, con: 1.08, sat: 1.15, sharp: .4}},
  {id: 'deshadow', name: 'إزالة الظلال', p: {auto: true, deshadow: 1, con: 1.06, sat: 1.1, sharp: .3}},
  {id: 'text', name: 'توضيح الكتابة', p: {auto: true, con: 1.2, sharp: 1, clarity: .6, sat: 1.05}},
  {id: 'vivid', name: 'تقوية الألوان', p: {auto: true, con: 1.1, sat: 1.4, sharp: .3}},
  {id: 'old', name: 'مستمسك قديم', p: {auto: true, wb: true, deshadow: .6, con: 1.15, sat: 1.3, gamma: .9, clarity: .4, denoise: .4, sharp: .4}},
  {id: 'bw', name: 'أبيض وأسود', p: {auto: true, deshadow: 1, mode: 'bw'}},
  {id: 'gray', name: 'رمادي', p: {auto: true, con: 1.1, mode: 'gray', sharp: .4}},
  {id: 'orig', name: 'استعادة الأصل', p: {auto: false}}
];
export const presetParams = id => ({...DEFAULTS, ...(PRESETS.find(x => x.id === id) || PRESETS[0]).p});

// تمويه سريع على خريطة مصغرة (لإزالة الظلال والوضوح)
function smallBlur(lum, W, H, f) {
  const w = Math.max(4, Math.round(W / f)), h = Math.max(4, Math.round(H / f));
  const s = new Float32Array(w * h), n = new Float32Array(w * h);
  for (let y = 0; y < H; y++) { const yy = Math.min(h - 1, (y / f) | 0); for (let x = 0; x < W; x++) { const q = yy * w + Math.min(w - 1, (x / f) | 0); s[q] += lum[y * W + x]; n[q]++; } }
  for (let i = 0; i < s.length; i++) s[i] /= n[i] || 1;
  const t = new Float32Array(w * h), r = 2;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0, c = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { a += s[y * w + xx]; c++; } } t[y * w + x] = a / c; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0, c = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { a += t[yy * w + x]; c++; } } s[y * w + x] = a / c; }
  }
  return (x, y) => { // استيفاء ثنائي
    const fx = Math.min(w - 1.001, Math.max(0, x / f - .5)), fy = Math.min(h - 1.001, Math.max(0, y / f - .5));
    const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = iy * w + ix;
    return s[i] * (1 - ax) * (1 - ay) + s[i + 1] * ax * (1 - ay) + s[i + w] * (1 - ax) * ay + s[i + w + 1] * ax * ay;
  };
}
function boxBlur3(o, W, H) {
  const out = new Uint8ClampedArray(o.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; const i = (yy * W + xx) * 4; r += o[i]; g += o[i + 1]; b += o[i + 2]; n++; } }
    const j = (y * W + x) * 4; out[j] = r / n; out[j + 1] = g / n; out[j + 2] = b / n; out[j + 3] = 255;
  }
  return out;
}
export function enhance(o, W, H, p) {
  const N = W * H;
  // ١. تقليل التشويش
  if (p.denoise > 0) { const b = boxBlur3(o, W, H), a = p.denoise; for (let i = 0; i < o.length; i += 4) { o[i] += (b[i] - o[i]) * a; o[i + 1] += (b[i + 1] - o[i + 1]) * a; o[i + 2] += (b[i + 2] - o[i + 2]) * a; } }
  let lum = new Float32Array(N);
  const updLum = () => { for (let i = 0, j = 0; j < N; i += 4, j++) lum[j] = .299 * o[i] + .587 * o[i + 1] + .114 * o[i + 2]; };
  updLum();
  // ٢. إزالة الظلال: تسوية الإضاءة بقسمة الصورة على خلفيتها الناعمة
  if (p.deshadow > 0) {
    const bg = smallBlur(lum, W, H, Math.max(8, Math.round(Math.max(W, H) / 40)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = y * W + x, i = j * 4, b = Math.max(30, bg(x, y)), k = 1 + (235 / b - 1) * p.deshadow;
      o[i] *= k; o[i + 1] *= k; o[i + 2] *= k;
    }
    updLum();
  }
  // ٣. توازن الأبيض (العالم الرمادي) وحرارة اللون
  let kr = 1, kg = 1, kb = 1;
  if (p.wb) {
    let sr = 0, sg = 0, sb = 0;
    for (let i = 0; i < o.length; i += 16) { sr += o[i]; sg += o[i + 1]; sb += o[i + 2]; }
    const m = (sr + sg + sb) / 3, cl = v => Math.min(1.25, Math.max(.8, v));
    kr = cl(m / sr); kg = cl(m / sg); kb = cl(m / sb);
  }
  // ٤. منحنى الإضاءة الموحّد لكل القنوات (يحفظ الألوان الأصلية)
  let lo = 0, hi = 255;
  if (p.auto) {
    const hist = new Uint32Array(256); let n = 0;
    for (let j = 0; j < N; j += 4) { hist[lum[j] | 0]++; n++; }
    let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * .005) { lo = v; break; } }
    acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * .995) { hi = v; break; } }
    if (hi - lo < 40) { lo = 0; hi = 255; }
    lo = Math.min(lo, 60); hi = Math.max(hi, 190);
  }
  const ev = Math.pow(2, p.exposure), L = new Float32Array(256);
  for (let v = 0; v < 256; v++) {
    let x = (v - lo) / (hi - lo); x = Math.max(0, Math.min(1, x * ev));
    x = Math.pow(x, 1 / p.gamma);
    if (p.shadows) x = x + p.shadows * .35 * x * (1 - x) * (1 - x) * 4;
    if (p.highlights) x = x + p.highlights * .35 * x * x * (1 - x) * 4;
    x = (x - .5) * p.con + .5 + p.bri / 255;
    L[v] = Math.max(0, Math.min(1, x)) * 255;
  }
  const t = p.temp * 0.6, s = p.sat;
  for (let i = 0; i < o.length; i += 4) {
    let r = L[Math.min(255, o[i] * kr) | 0] + t, g = L[Math.min(255, o[i + 1] * kg) | 0], b = L[Math.min(255, o[i + 2] * kb) | 0] - t;
    const y = .299 * r + .587 * g + .114 * b;
    o[i] = y + (r - y) * s; o[i + 1] = y + (g - y) * s; o[i + 2] = y + (b - y) * s;
  }
  // ٥. الوضوح (تباين محلي واسع) والحدة (تباين دقيق)
  if (p.clarity > 0 || p.mode === 'bw') { updLum(); }
  if (p.clarity > 0) {
    const bl = smallBlur(lum, W, H, Math.max(4, Math.round(Math.max(W, H) / 120)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x, i = j * 4, dlt = (lum[j] - bl(x, y)) * p.clarity * .8; o[i] += dlt; o[i + 1] += dlt; o[i + 2] += dlt; }
  }
  if (p.sharp > 0) {
    const b = boxBlur3(o, W, H), a = p.sharp * 1.2;
    for (let i = 0; i < o.length; i += 4) { o[i] += (o[i] - b[i]) * a; o[i + 1] += (o[i + 1] - b[i + 1]) * a; o[i + 2] += (o[i + 2] - b[i + 2]) * a; }
  }
  // ٦. الأوضاع: رمادي، أو أبيض وأسود بعتبة محلية
  if (p.mode === 'gray') { for (let i = 0; i < o.length; i += 4) { const y = .299 * o[i] + .587 * o[i + 1] + .114 * o[i + 2]; o[i] = o[i + 1] = o[i + 2] = y; } }
  if (p.mode === 'bw') {
    updLum();
    const bg = smallBlur(lum, W, H, Math.max(6, Math.round(Math.max(W, H) / 60)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x, i = j * 4, v = lum[j] < bg(x, y) - 12 ? 0 : 255; o[i] = o[i + 1] = o[i + 2] = v; }
  }
}

/* ---------- فحص الجودة ---------- */
// يعيد: سطوع متوسط، نسبة الانعكاس، مقياس الحدة (تباين اللابلاسيان)
export function quality(canvasOrVideo, maxW = 240) {
  const W0 = canvasOrVideo.videoWidth || canvasOrVideo.width, H0 = canvasOrVideo.videoHeight || canvasOrVideo.height;
  const k = Math.min(1, maxW / Math.max(W0, H0)), w = Math.max(8, Math.round(W0 * k)), h = Math.max(8, Math.round(H0 * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(canvasOrVideo, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, lum = new Float32Array(w * h);
  let sum = 0, glare = 0;
  for (let i = 0, j = 0; j < w * h; i += 4, j++) { const v = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; lum[j] = v; sum += v; if (d[i] > 248 && d[i + 1] > 248 && d[i + 2] > 248) glare++; }
  let lsum = 0, lsq = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x2 = 1; x2 < w - 1; x2++) { const j = y * w + x2, l = 4 * lum[j] - lum[j - 1] - lum[j + 1] - lum[j - w] - lum[j + w]; lsum += l; lsq += l * l; n++; }
  const mean = lsum / n;
  return {brightness: sum / (w * h), glare: glare / (w * h), sharpness: lsq / n - mean * mean};
}
// كشف الانعكاس داخل المستمسك بعد القص
export function glareRatio(canvas) { return quality(canvas, 200).glare; }
