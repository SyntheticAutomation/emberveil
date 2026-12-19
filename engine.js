'use strict';
/* =====================================================================
   EMBERVEIL — engine: noise, procedural terrain, world renderer
   ===================================================================== */
// the realm is 38,400 map units across (WS: map units per cell of the original 1,200-unit grid). The heightmap is a
// 1,200-cell grid (TSC map units a cell) with mid-scale and fine noise on top; terrain tiles are painted from it on demand.
const WS = 32, WORLD = 1200 * WS, TN = 1200, TSC = WORLD / TN, SEA = 0.40;
const ZMIN = .02, ZMAX = 4;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nextFrame = () => new Promise(r => setTimeout(r, 0));
const TAU = Math.PI * 2;
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const rgbf = (c, f) => `rgb(${clamp(c[0] * f, 0, 255) | 0},${clamp(c[1] * f, 0, 255) | 0},${clamp(c[2] * f, 0, 255) | 0})`;

function Noise(seed) {
  const r = mulberry32(seed), p = new Uint16Array(512), v = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const h = (x, y) => v[p[p[x & 255] + (y & 255)]];
  function n2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  function fbm(x, y, o) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }
  function tile(x, y, P) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const X0 = ((xi % P) + P) % P, Y0 = ((yi % P) + P) % P, X1 = (X0 + 1) % P, Y1 = (Y0 + 1) % P;
    const a = h(X0, Y0), b = h(X1, Y0), c = h(X0, Y1), d = h(X1, Y1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  function fbmTile(x, y, o, P) { let s = 0, a = .5, n = 0, f = 1; for (let i = 0; i < o; i++) { s += a * tile(x * f + i * 31, y * f + i * 17, P * f); n += a; a *= .5; f *= 2; } return s / n; }
  return { n2, fbm, fbmTile };
}

/* Seasonal palettes */
const PALETTES = [
  { deep: [12, 44, 82], shallow: [64, 168, 182], foam: [214, 242, 240], sand: [226, 210, 158], dry: [156, 182, 92], lush: [84, 152, 66], forest: [44, 108, 54], forest2: [72, 134, 58], conifer: [30, 84, 56], hill: [132, 140, 88], rock: [124, 116, 104], rock2: [156, 150, 142], snow: [242, 246, 250], snowline: .80 },
  { deep: [10, 48, 92], shallow: [56, 184, 198], foam: [222, 248, 244], sand: [236, 216, 160], dry: [192, 180, 96], lush: [112, 158, 62], forest: [48, 104, 46], forest2: [82, 128, 50], conifer: [34, 80, 50], hill: [152, 146, 92], rock: [134, 122, 106], rock2: [166, 158, 146], snow: [244, 246, 250], snowline: .86 },
  { deep: [14, 42, 76], shallow: [70, 156, 170], foam: [212, 236, 232], sand: [220, 198, 150], dry: [200, 164, 90], lush: [172, 146, 70], forest: [178, 80, 36], forest2: [214, 136, 46], conifer: [44, 86, 58], hill: [152, 128, 84], rock: [124, 112, 100], rock2: [154, 146, 138], snow: [240, 244, 248], snowline: .76 },
  { deep: [16, 36, 66], shallow: [92, 148, 172], foam: [234, 246, 252], sand: [196, 194, 186], dry: [214, 222, 230], lush: [184, 198, 210], forest: [128, 116, 104], forest2: [150, 138, 124], conifer: [40, 70, 70], hill: [200, 206, 216], rock: [132, 136, 148], rock2: [178, 184, 196], snow: [250, 252, 255], snowline: .5, snowTrees: true },
];

const TILE = 256, TILE_CACHE = matchMedia('(pointer: coarse)').matches ? 120 : 240;   // phones keep fewer terrain tiles in memory
// terrain tile levels: map units per pixel, and the zoom from which each level is drawn (below the last: the overview)
const TILE_U = [1, 4, 16], TILE_ZL = [.6, .15, .04], TILE_Z = TILE_ZL[0];
const tileLevel = z => TILE_ZL.findIndex(t => z >= t);
const Terrain = {
  N: TN, H: null, M: null, canvas: null, mini: null, season: -1, seed: 0, waterPts: [],
  async generate(seed, progress) {
    this.seed = seed;
    const N = this.N, nz = Noise(seed), H = new Float32Array(N * N), M = new Float32Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const nx = x / N * 3.2, ny = y / N * 3.2;
        const qx = nz.fbm(nx + 1.7, ny + 9.2, 4), qy = nz.fbm(nx + 8.3, ny + 2.8, 4);
        let f = nz.fbm(nx + 1.8 * qx, ny + 1.8 * qy, 6); f = (f - .5) * 2.0 + .5;
        const dx = x / N - .5, dy = y / N - .5, d = Math.sqrt(dx * dx + dy * dy) * 2;
        H[y * N + x] = f + .18 - d * d * .6;
        M[y * N + x] = (nz.fbm(nx * 1.3 + 40, ny * 1.3 + 21, 4) - .5) * 2.2 + .5;
      }
      if ((y & 31) === 0) { progress(.04 + .76 * y / N, y < N * .45 ? 'Raising mountains…' : 'Carving coastlines…'); await nextFrame(); }
    }
    this.H = H; this.M = M; this.nzD = Noise(seed + 777); this.tiles = new Map();
    progress(.84, 'Gathering clouds…'); await nextFrame();
    this.makeClouds(nz);
    const r = mulberry32(seed + 3); this.waterPts = [];
    for (let k = 0; k < 240000 && this.waterPts.length < 6000; k++) {
      const x = r() * N, y = r() * N, h = H[(y | 0) * N + (x | 0)];
      if (h < SEA - .004 && h > SEA - .16) this.waterPts.push([x * TSC, y * TSC, r() * TAU, .7 + r() * .9]);
    }
  },
  // height at a map point: the heightmap, smoothly interpolated, plus fine detail so coasts and hills are not blocky
  hB(A, x, y) { const N = this.N, gx = clamp(x / TSC - .5, 0, N - 1.001), gy = clamp(y / TSC - .5, 0, N - 1.001), i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, o = j * N + i, a = A[o], b = A[o + 1], c = A[o + N], d = A[o + N + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; },
  hD(x, y) { return this.nzD ? (this.nzD.fbm(x * .022, y * .022, 3) - .5) * .03 : 0; },
  hM(x, y) { return this.nzD ? (this.nzD.fbm(x * .0016 + 31.7, y * .0016 + 57.3, 4) - .5) * .07 : 0; },   // bays, headlands and hills between the grid cells
  hAt(x, y) { return this.hB(this.H, x, y) + this.hM(x, y) + this.hD(x, y); },
  mAt(x, y) { return this.hB(this.M, x, y); },
  elev(x, y) { return (this.hAt(x, y) - SEA) / (1 - SEA); },
  paint(season) {
    this.season = season; if (this.tiles) this.tiles.clear();
    const N = this.N, H = this.H, M = this.M, P = PALETTES[season];
    if (!this.canvas) { this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = N; }
    const c = this.canvas.getContext('2d'), img = c.createImageData(N, N), D = img.data, rnd = mulberry32(this.seed + 99);
    let R_ = 0, G_ = 0, B_ = 0;
    const mix = (col, t) => { R_ += (col[0] - R_) * t; G_ += (col[1] - G_) * t; B_ += (col[2] - B_) * t; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, h = H[i];
      const hl = H[x > 1 ? i - 2 : i], hr = H[x < N - 2 ? i + 2 : i], hu = H[y > 1 ? i - 2 * N : i], hd = H[y < N - 2 ? i + 2 * N : i];
      let f;
      if (h < SEA) {
        const dd = clamp((SEA - h) / .22, 0, 1);
        R_ = P.shallow[0]; G_ = P.shallow[1]; B_ = P.shallow[2];
        mix(P.deep, Math.pow(dd, .55));
        const foam = 1 - smooth(0, .028, dd); if (foam > 0) mix(P.foam, foam * .65);
        f = 1 + ((hl - hr) + (hu - hd)) * 6;
      } else {
        const e = (h - SEA) / (1 - SEA), m = M[i];
        R_ = P.dry[0]; G_ = P.dry[1]; B_ = P.dry[2];
        mix(P.lush, smooth(.3, .7, m));
        mix(P.forest, smooth(.52, .68, m) * (1 - smooth(.38, .55, e)) * .5);
        mix(P.sand, 1 - smooth(0, .03, e));
        mix(P.hill, smooth(.36, .55, e));
        mix(P.rock, smooth(.5, .66, e));
        mix(P.rock2, smooth(.66, .82, e));
        mix(P.snow, smooth(P.snowline, P.snowline + .07, e));
        const k = 9 + e * 34, nx = (hl - hr) * k, ny = (hu - hd) * k, len = Math.sqrt(nx * nx + ny * ny + 1);
        f = .38 + 1.15 * clamp((-.6 * nx - .6 * ny + .53) / len, 0, 1);      }
      const j = 1 + (rnd() - .5) * .05, o = i * 4;
      D[o] = R_ * f * j; D[o + 1] = G_ * f * j; D[o + 2] = B_ * f * j; D[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    this.drawTrees(c, P);
    if (!this.mini) { this.mini = document.createElement('canvas'); this.mini.width = this.mini.height = 400; }
    const mc = this.mini.getContext('2d'); mc.imageSmoothingQuality = 'high'; mc.drawImage(this.canvas, 0, 0, 400, 400);
  },
  drawTrees(c, P) {
    const N = this.N, H = this.H, M = this.M, r = mulberry32(this.seed + 5), trees = [];
    for (let k = 0; k < 30000; k++) {
      const x = r() * N, y = r() * N, i = (y | 0) * N + (x | 0), h = H[i];
      if (h < SEA + .012) continue;
      const e = (h - SEA) / (1 - SEA), m = M[i];
      const dens = smooth(.5, .68, m) * (1 - smooth(.42, .62, e));
      const con = e > .3 || r() < .18;
      if (r() < dens * .95) trees.push([x, y, 1.9 + r() * 1.6, con, r()]);
      else if (r() < .01 && e > .03 && e < .5) trees.push([x, y, 1.5 + r(), false, r()]);
    }
    trees.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s, con, v] of trees) {
      c.fillStyle = 'rgba(8,20,12,.3)'; c.beginPath(); c.ellipse(x + s * .8, y + s * .5, s * 1.1, s * .55, 0, 0, TAU); c.fill();
      if (con) {
        const b = P.conifer;
        c.fillStyle = rgbf(b, .8); c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x + s, y + s * .4); c.lineTo(x - s, y + s * .4); c.fill();
        c.fillStyle = rgbf(b, 1.3); c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x - s, y + s * .4); c.lineTo(x - s * .1, y + s * .2); c.fill();
        if (P.snowTrees) { c.fillStyle = 'rgba(245,250,255,.9)'; c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x + s * .45, y - s * 1.2); c.lineTo(x - s * .45, y - s * 1.2); c.fill(); }
      } else {
        const b = v < .5 ? P.forest : P.forest2;
        c.fillStyle = rgbf(b, .78); c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
        c.fillStyle = rgbf(b, 1.2); c.beginPath(); c.arc(x - s * .32, y - s * .36, s * .55, 0, TAU); c.fill();
      }
    }
  },
  // a tile of terrain, TILE pixels square at TILE_U[lv] map units a pixel, painted from the same palette
  has(ti, tj, lv = 0) { return this.tiles.has(lv + ':' + ti + ',' + tj); },
  tile(ti, tj, lv = 0) {
    const key = lv + ':' + ti + ',' + tj, T = TILE, u = TILE_U[lv], have = this.tiles.get(key);
    if (have) { this.tiles.delete(key); this.tiles.set(key, have); return have; }
    const cv = document.createElement('canvas'); cv.width = cv.height = T;
    const c = cv.getContext('2d'), img = c.createImageData(T, T), D = img.data, P = PALETTES[this.season], H = this.H, M = this.M;
    const x0 = ti * T * u, y0 = tj * T * u, S = T + 2, det = new Float32Array(S * S), mid = new Float32Array(S * S), rnd = mulberry32((ti * 73856093 ^ tj * 19349663 ^ lv * 83492791 ^ this.seed) | 0);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const px = x0 + (x - .5) * u, py = y0 + (y - .5) * u; mid[y * S + x] = this.hM(px, py); det[y * S + x] = lv ? 0 : this.hD(px, py); }
    const gm = 2 * TSC / u;   // the mid-scale slope, measured over the same span as the grid's
    let R_ = 0, G_ = 0, B_ = 0; const mix = (col, t) => { R_ += (col[0] - R_) * t; G_ += (col[1] - G_) * t; B_ += (col[2] - B_) * t; };
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const wx = x0 + (x + .5) * u, wy = y0 + (y + .5) * u, di = (y + 1) * S + x + 1, h = this.hB(H, wx, wy) + mid[di] + det[di];
      const gl = this.hB(H, wx - 2 * TSC, wy) - this.hB(H, wx + 2 * TSC, wy) + (mid[di - 1] - mid[di + 1]) * gm + (det[di - 1] - det[di + 1]) * 4, gu = this.hB(H, wx, wy - 2 * TSC) - this.hB(H, wx, wy + 2 * TSC) + (mid[di - S] - mid[di + S]) * gm + (det[di - S] - det[di + S]) * 4;
      let f;
      if (h < SEA) {
        const dd = clamp((SEA - h) / .22, 0, 1); R_ = P.shallow[0]; G_ = P.shallow[1]; B_ = P.shallow[2];
        mix(P.deep, Math.pow(dd, .55)); const foam = 1 - smooth(0, .028, dd); if (foam > 0) mix(P.foam, foam * .65);
        f = 1 + (gl + gu) * 6;
      } else {
        const e = (h - SEA) / (1 - SEA), m = this.hB(M, wx, wy);
        R_ = P.dry[0]; G_ = P.dry[1]; B_ = P.dry[2];
        mix(P.lush, smooth(.3, .7, m)); mix(P.forest, smooth(.52, .68, m) * (1 - smooth(.38, .55, e)) * .5); mix(P.sand, 1 - smooth(0, .03, e));
        mix(P.hill, smooth(.36, .55, e)); mix(P.rock, smooth(.5, .66, e)); mix(P.rock2, smooth(.66, .82, e)); mix(P.snow, smooth(P.snowline, P.snowline + .07, e));
        const k = 9 + e * 34, nx = gl * k, ny = gu * k, len = Math.sqrt(nx * nx + ny * ny + 1);
        f = .38 + 1.15 * clamp((-.6 * nx - .6 * ny + .53) / len, 0, 1);
      }
      const j = 1 + (rnd() - .5) * .05, o = (y * T + x) * 4;
      D[o] = R_ * f * j; D[o + 1] = G_ * f * j; D[o + 2] = B_ * f * j; D[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    if (lv) { this.tiles.set(key, cv); while (this.tiles.size > TILE_CACHE) this.tiles.delete(this.tiles.keys().next().value); return cv; }
    // trees: each tile's trees are fixed by its coordinates, and the trees of the eight around it are drawn too so none is cut at an edge
    const trees = [];
    for (let dj = -1; dj <= 1; dj++) for (let dI = -1; dI <= 1; dI++) {
      const r = mulberry32(((ti + dI) * 2654435761 ^ (tj + dj) * 40503 ^ this.seed * 7) | 0), bx = (ti + dI) * T, by = (tj + dj) * T;
      for (let k = 0; k < 1400; k++) {
        const tx = bx + r() * T, ty = by + r() * T, a = r(), b = r(), sz = r(), v = r();
        if (tx < x0 - 8 || ty < y0 - 12 || tx > x0 + T + 8 || ty > y0 + T + 8) continue;
        const h = this.hAt(tx, ty); if (h < SEA + .012) continue;
        const e = (h - SEA) / (1 - SEA), m = this.mAt(tx, ty), dens = smooth(.5, .68, m) * (1 - smooth(.42, .62, e)), con = e > .3 || b < .18;
        if (a < dens * .95) trees.push([tx - x0, ty - y0, 1.9 + sz * 1.6, con, v]); else if (a > .99 && e > .03 && e < .5) trees.push([tx - x0, ty - y0, 1.5 + sz, false, v]);
      }
    }
    trees.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s, con, v] of trees) {
      c.fillStyle = 'rgba(8,20,12,.3)'; c.beginPath(); c.ellipse(x + s * .8, y + s * .5, s * 1.1, s * .55, 0, 0, TAU); c.fill();
      if (con) { const b = P.conifer; c.fillStyle = rgbf(b, .8); c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x + s, y + s * .4); c.lineTo(x - s, y + s * .4); c.fill(); c.fillStyle = rgbf(b, 1.3); c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x - s, y + s * .4); c.lineTo(x - s * .1, y + s * .2); c.fill();
        if (P.snowTrees) { c.fillStyle = 'rgba(245,250,255,.9)'; c.beginPath(); c.moveTo(x, y - s * 2.3); c.lineTo(x + s * .45, y - s * 1.2); c.lineTo(x - s * .45, y - s * 1.2); c.fill(); } }
      else { const b = v < .5 ? P.forest : P.forest2; c.fillStyle = rgbf(b, .78); c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); c.fillStyle = rgbf(b, 1.2); c.beginPath(); c.arc(x - s * .32, y - s * .36, s * .55, 0, TAU); c.fill(); }
    }
    this.tiles.set(key, cv); while (this.tiles.size > TILE_CACHE) this.tiles.delete(this.tiles.keys().next().value);
    return cv;
  },
  makeClouds(nz) {
    const S = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
    const cc = mk(), sc = mk(), ci = cc.getContext('2d').createImageData(S, S), si = sc.getContext('2d').createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = nz.fbmTile(x / S * 4, y / S * 4, 5, 4), a = smooth(.5, .7, v), o = (y * S + x) * 4, lit = smooth(.5, .85, v);
      ci.data[o] = 222 + 33 * lit; ci.data[o + 1] = 228 + 27 * lit; ci.data[o + 2] = 242 + 13 * lit; ci.data[o + 3] = a * 235;
      si.data[o] = 8; si.data[o + 1] = 16; si.data[o + 2] = 34; si.data[o + 3] = a * 255;
    }
    cc.getContext('2d').putImageData(ci, 0, 0); sc.getContext('2d').putImageData(si, 0, 0);
    this.cloudTex = cc; this.shadowTex = sc;
  },
};

/* =====================================================================
   Renderer
   ===================================================================== */
const R = { cv: null, ctx: null, W: 0, H: 0, dpr: 1, time: 0, hits: [], parts: [], flash: 0, fogCv: null, fogSmall: null,
  cam: { x: WORLD / 2, y: WORLD / 2, z: .5, tx: WORLD / 2, ty: WORLD / 2, tz: 1.2 } };

function initRender() {
  R.cv = document.getElementById('world'); R.ctx = R.cv.getContext('2d');
  resize(); addEventListener('resize', resize); Perf.onChange(() => { if (Math.abs(R.dpr - Perf.ratio2d()) > .01) resize(); });
}
function resize() {
  R.dpr = Perf.ratio2d(); R.W = innerWidth; R.H = innerHeight;
  R.cv.width = R.W * R.dpr; R.cv.height = R.H * R.dpr;
  const c = document.createElement('canvas'); c.width = R.W; c.height = R.H;
  const x = c.getContext('2d'), g = x.createRadialGradient(R.W / 2, R.H / 2, Math.min(R.W, R.H) * .32, R.W / 2, R.H / 2, Math.hypot(R.W, R.H) * .6);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,4,14,.6)'); x.fillStyle = g; x.fillRect(0, 0, R.W, R.H); R.vign = c;
}
const w2s = (x, y) => [(x - R.cam.x) * R.cam.z + R.W / 2, (y - R.cam.y) * R.cam.z + R.H / 2];
const s2w = (x, y) => [(x - R.W / 2) / R.cam.z + R.cam.x, (y - R.H / 2) / R.cam.z + R.cam.y];

const DAYKEYS = [[0, [60, 76, 142]], [4.6, [66, 80, 148]], [6, [226, 150, 156]], [7.4, [255, 230, 205]], [9, [255, 255, 255]], [16.4, [255, 251, 238]], [18, [255, 186, 128]], [19.2, [196, 118, 132]], [20.5, [82, 88, 158]], [24, [60, 76, 142]]];
function dayColor(h) {
  for (let i = 0; i < DAYKEYS.length - 1; i++) {
    const [a, ca] = DAYKEYS[i], [b, cb] = DAYKEYS[i + 1];
    if (h >= a && h <= b) { const t = (h - a) / (b - a); return [lerp(ca[0], cb[0], t), lerp(ca[1], cb[1], t), lerp(ca[2], cb[2], t)]; }
  }
  return [255, 255, 255];
}

function buildFog() {
  fogDirty = false;
  const FC = 1200;
  if (!R.fogSmall) { R.fogSmall = document.createElement('canvas'); R.fogSmall.width = R.fogSmall.height = FOG; R.fogCv = document.createElement('canvas'); R.fogCv.width = R.fogCv.height = FC; }
  const x = R.fogSmall.getContext('2d'), img = x.createImageData(FOG, FOG);
  for (let i = 0; i < FOG * FOG; i++) { const o = i * 4; img.data[o] = 14; img.data[o + 1] = 20; img.data[o + 2] = 36; img.data[o + 3] = G.explored[i] ? 0 : 242; }
  x.putImageData(img, 0, 0);
  const y = R.fogCv.getContext('2d'), cl = FC / FOG; y.clearRect(0, 0, FC, FC);
  y.filter = `blur(${(cl * 1.6).toFixed(1)}px)`; y.drawImage(R.fogSmall, -cl * 2, -cl * 2, FC + cl * 4, FC + cl * 4); y.filter = 'none';
  y.globalCompositeOperation = 'source-atop'; y.globalAlpha = .5;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) y.drawImage(Terrain.cloudTex, i * 240, j * 240, 240, 240);
  y.globalAlpha = 1; y.globalCompositeOperation = 'source-over';
}

function drawTiled(ctx, tex, alpha, ox, oy, T) {
  const c = R.cam, x0 = c.x - R.W / 2 / c.z, y0 = c.y - R.H / 2 / c.z, x1 = c.x + R.W / 2 / c.z, y1 = c.y + R.H / 2 / c.z;
  ctx.globalAlpha = alpha;
  for (let i = Math.floor((x0 - ox) / T); i * T + ox < x1; i++) for (let j = Math.floor((y0 - oy) / T); j * T + oy < y1; j++)
    ctx.drawImage(tex, ox + i * T, oy + j * T, T + 1, T + 1);
  ctx.globalAlpha = 1;
}

function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
function tri(ctx, a, b, c, d, e, f) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.closePath(); ctx.fill(); }

function drawCastle(ctx, x, y, s, col, lvl, t, night) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, 4, 4, 0, 4, 46); g.addColorStop(0, rgba(col, .38)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ell(ctx, 0, 4, 46, 22); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.38)'; ell(ctx, 4, 9, 30, 11); ctx.fill();
  // platform
  ctx.fillStyle = '#5e564a'; ctx.beginPath(); ctx.ellipse(0, 5, 26, 11, 0, 0, Math.PI); ctx.lineTo(-26, 0); ctx.ellipse(0, 0, 26, 11, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  const pg = ctx.createLinearGradient(-20, -10, 20, 10); pg.addColorStop(0, '#cfc4ad'); pg.addColorStop(1, '#988d78');
  ctx.fillStyle = pg; ell(ctx, 0, 0, 26, 11); ctx.fill();
  ctx.strokeStyle = 'rgba(255,245,220,.55)'; ctx.lineWidth = 1; ell(ctx, 0, 0, 22, 9); ctx.stroke();
  const win = night > .15 ? `rgba(255,${190 + 30 * Math.sin(t * 3)},110,${.5 + .5 * night})` : '#3a3226';
  const tower = (tx, ty, w, h, rh) => {
    ctx.fillStyle = '#ddd2ba'; ctx.fillRect(tx - w / 2, ty - h, w, h);
    ctx.fillStyle = '#a3977f'; ctx.fillRect(tx, ty - h, w / 2, h);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(tx - w / 2, ty - 2, w, 2);
    ctx.fillStyle = rgbf(col, 1.12); tri(ctx, tx - w / 2 - 1.6, ty - h, tx, ty - h - rh, tx + w / 2 + 1.6, ty - h);
    ctx.fillStyle = rgbf(col, .62); tri(ctx, tx, ty - h - rh, tx + w / 2 + 1.6, ty - h, tx, ty - h);
    ctx.fillStyle = win; ctx.fillRect(tx - 1.6, ty - h * .62, 2.2, 3.2);
  };
  tower(-17, -2, 7, 13 + Math.min(lvl, 10) * .4, 8);
  tower(17, -2, 7, 13 + Math.min(lvl, 10) * .4, 8);
  // keep
  const kh = 20 + Math.min(lvl, 20) * .5;
  tower(0, 0, 13, kh, 13);
  // flag
  const fy = -kh - 13;
  ctx.strokeStyle = '#2b241b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(0, fy - 11); ctx.stroke();
  const wv = Math.sin(t * 4 + x * .1) * 1.6;
  ctx.fillStyle = rgbf(col, 1.2); ctx.beginPath(); ctx.moveTo(0, fy - 11); ctx.quadraticCurveTo(6, fy - 13 + wv, 13, fy - 9 + wv); ctx.quadraticCurveTo(6, fy - 7 - wv, 0, fy - 6); ctx.fill();
  if (lvl >= 3) { tower(-10, 8, 6.5, 10, 7); tower(10, 8, 6.5, 10, 7); }
  // gate
  ctx.fillStyle = '#c9bea6'; ctx.fillRect(-4, 4, 8, 6); ctx.fillStyle = '#2a2218'; ctx.beginPath(); ctx.arc(0, 10, 2.6, Math.PI, 0); ctx.fill();
  ctx.restore();
}

function drawCamp(ctx, x, y, s, t, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(ctx, 2, 5, 19, 7); ctx.fill();
  ctx.fillStyle = 'rgba(92,62,38,.6)'; ell(ctx, 0, 2, 17, 7); ctx.fill();
  const tent = (tx, ty, sc) => {
    ctx.fillStyle = '#9a3d30'; tri(ctx, tx - 6 * sc, ty, tx, ty - 10 * sc, tx + 6 * sc, ty);
    ctx.fillStyle = '#5e211b'; tri(ctx, tx, ty - 10 * sc, tx + 6 * sc, ty, tx + 1 * sc, ty);
    ctx.fillStyle = '#1e120c'; tri(ctx, tx - 1.8 * sc, ty, tx, ty - 4.5 * sc, tx + 1.8 * sc, ty);
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(tx, ty - 10 * sc); ctx.lineTo(tx, ty - 12.5 * sc); ctx.stroke();
  };
  tent(-9, 0, 1); tent(9, -2, .9); tent(1, 8, 1.05);
  // spiked banner
  ctx.strokeStyle = '#2b1c12'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(-16, -14); ctx.stroke();
  const wv = Math.sin(t * 5 + seed) * 1.5;
  ctx.fillStyle = '#c2312a'; ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(-8, -12 + wv); ctx.lineTo(-11, -10 + wv * .5); ctx.lineTo(-8, -8 + wv); ctx.lineTo(-16, -8); ctx.fill();
  // fire
  const f = .8 + .2 * Math.sin(t * 13 + seed) + .1 * Math.sin(t * 29 + seed * 3);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,110,30,.55)'; ell(ctx, 0, 2, 5 * f, 3.6 * f); ctx.fill();
  ctx.fillStyle = 'rgba(255,190,70,.85)'; ctx.beginPath(); ctx.moveTo(-2.2, 3); ctx.quadraticCurveTo(0, -5 * f, 2.2, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,250,200,.9)'; ell(ctx, 0, 2, 1.2, 1.6); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}

function drawNode(ctx, n, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ell(ctx, 2, 4, 16, 6); ctx.fill();
  if (n.type === 'food') {
    ctx.fillStyle = '#b8902f'; ell(ctx, 0, 0, 16, 8); ctx.fill();
    ctx.save(); ell(ctx, 0, 0, 16, 8); ctx.clip();
    ctx.strokeStyle = '#ecc964'; ctx.lineWidth = 1.5;
    for (let i = -24; i < 24; i += 4) { ctx.beginPath(); ctx.moveTo(i - 6, -9); ctx.lineTo(i + 6, 9); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,60,10,.6)'; ctx.lineWidth = 1; ell(ctx, 0, 0, 16, 8); ctx.stroke();
    ctx.fillStyle = '#e9c35a'; ell(ctx, 8, -3, 3.2, 2.6); ctx.fill(); ctx.fillStyle = '#c99a32'; ell(ctx, 9, -2, 2, 1.8); ctx.fill();
  } else if (n.type === 'wood') {
    for (const [tx, ty, sc] of [[-7, -2, 1], [6, -4, 1.15], [0, -6, .9]]) {
      ctx.fillStyle = '#1f5236'; tri(ctx, tx, ty - 14 * sc, tx + 5 * sc, ty + 1, tx - 5 * sc, ty + 1);
      ctx.fillStyle = '#2f7a4b'; tri(ctx, tx, ty - 14 * sc, tx - 5 * sc, ty + 1, tx, ty);
    }
    for (let i = 0; i < 3; i++) {
      const ly = 5 - i * 2.6, lx = -2 + (i % 2) * 2;
      ctx.fillStyle = '#7a4a24'; ctx.fillRect(lx - 8, ly - 1.4, 14, 2.8);
      ctx.fillStyle = '#e5be86'; ell(ctx, lx + 6, ly, 1.4, 1.4); ctx.fill();
    }
  } else if (n.type === 'stone') {
    const rock = (rx, ry, sc) => {
      ctx.fillStyle = '#6d727b'; ctx.beginPath(); ctx.moveTo(rx - 7 * sc, ry + 2); ctx.lineTo(rx - 4 * sc, ry - 6 * sc); ctx.lineTo(rx + 3 * sc, ry - 8 * sc); ctx.lineTo(rx + 7 * sc, ry - 1 * sc); ctx.lineTo(rx + 5 * sc, ry + 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b9bec6'; ctx.beginPath(); ctx.moveTo(rx - 4 * sc, ry - 6 * sc); ctx.lineTo(rx + 3 * sc, ry - 8 * sc); ctx.lineTo(rx + 1 * sc, ry - 2 * sc); ctx.lineTo(rx - 6 * sc, ry); ctx.closePath(); ctx.fill();
    };
    rock(-6, 2, 1); rock(6, 0, 1.2); rock(0, 6, .8);
  } else {
    const sh = .6 + .4 * Math.sin(t * 3 + n.id);
    const crys = (cx, cy, h, a) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      const g = ctx.createLinearGradient(-3, -h, 3, 0); g.addColorStop(0, '#fff6c4'); g.addColorStop(.5, '#f2c14e'); g.addColorStop(1, '#94600f');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(3, -h * .7); ctx.lineTo(2.6, 0); ctx.lineTo(-2.6, 0); ctx.lineTo(-3, -h * .7); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    ctx.fillStyle = '#585048'; ell(ctx, 0, 2, 11, 5); ctx.fill();
    crys(-5, 3, 10, -.35); crys(5, 3, 11, .3); crys(0, 4, 15, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,230,150,${.35 * sh})`; ell(ctx, 0, -4, 12, 10); ctx.fill();
    ctx.fillStyle = `rgba(255,255,230,${sh})`; ctx.fillRect(-1, -14, 2, 7); ctx.fillRect(-3.5, -11.5, 7, 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

function drawMarker(ctx, x, y, s, col, glyph, t, bob, ring) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 6 + bob) * 1.2 * s); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ell(ctx, 1, 10, 8, 2.6); ctx.fill();
  ctx.strokeStyle = '#21180f'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -18); ctx.stroke();
  const wv = Math.sin(t * 7 + bob) * 1.6;
  ctx.fillStyle = rgbf(col, 1.1); ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(7, -19 + wv, 13, -15 + wv); ctx.quadraticCurveTo(7, -11 - wv, 0, -11); ctx.fill();
  const g = ctx.createRadialGradient(-2, -1, 1, 0, 2, 9); g.addColorStop(0, rgbf(col, 1.5)); g.addColorStop(1, rgbf(col, .7));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 2, 8, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.4; ctx.stroke();
  if (ring != null) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 2, 11, -Math.PI / 2, -Math.PI / 2 + TAU * ring); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.font = '700 8px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyph, 0, 2.5);
  ctx.restore();
}

function pill(ctx, x, y, text, col, sz = 11) {
  ctx.font = `700 ${sz}px Cinzel,Georgia,serif`; const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(10,12,20,.72)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - sz * .9, w, sz * 1.8, sz); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + .5);
}

function visibleAt(x, y) {
  if (G.dev.reveal) return true;
  const cs = WORLD / FOG, i = clamp(x / cs | 0, 0, FOG - 1), j = clamp(y / cs | 0, 0, FOG - 1);
  return !!G.explored[j * FOG + i];
}
function onScreen(px, py, m = 60) { return px > -m && py > -m && px < R.W + m && py < R.H + m; }

// ---- map readability: node halos, threat-coloured camps, region names ----
const NODE_COL = { food: [242, 193, 78], wood: [95, 208, 122], stone: [169, 193, 224], gold: [255, 213, 74] };
const NODE_ICON = { food: '❦', wood: '♣', stone: '◆', gold: '◎' };
function nodeHalo(ctx, n, x, y, s, t) {
  const c = NODE_COL[n.type] || [255, 255, 255], p = .5 + .5 * Math.sin(t * 2 + n.id);
  const g = ctx.createRadialGradient(x, y + 2 * s, 2, x, y + 2 * s, 30 * s); g.addColorStop(0, rgba(c, .32)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + 2 * s, 30 * s, 15 * s, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(c, .55 + .3 * p); ctx.lineWidth = 1.6; ctx.setLineDash(n.occupied ? [] : [4, 4]); ctx.lineDashOffset = -t * 6;
  ctx.beginPath(); ctx.ellipse(x, y + 2 * s, 24 * s, 11 * s, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
}
function campThreat(c) { const mine = Math.max(1, typeof bestMarchPower === 'function' ? bestMarchPower() : troopPower(G.troops)), B = typeof bandOf === 'function' && bandOf(c), r = troopPower(c.troops) * (B ? B.edge.atk * B.edge.def : 1) / mine; return r <= .6 ? ['#9be37a', 'easy'] : r <= 1 ? ['#ffd166', 'risky'] : ['#ff7a6b', 'too strong']; }
const REGION_NAMES = ['The Ashen Reach', 'Emberfen', 'Thornwold', 'Greywater Downs', 'The Cinder Steppe', 'Mistmere', 'Hollowpine', 'The Gilded Vale', 'Stormcrag', 'Duskwood', 'The Saltmarsh', 'Brightwater', 'Oldstone Heights', 'The Glimmering Coast',
  'Ravenmoor', 'The Long Wold', 'Sunken Fells', 'Ironmarch', 'The Amber Downs', 'Frostholm', 'Wyrmscar', 'The Quiet Shore', 'Copperfield', 'Hawkridge', 'The Barrow Lands', 'Silverrun', 'Blackthorn Vale', 'The Windward Isles', 'Starfall Plain', 'Kettlemere', 'The Red Waste', 'Lantern Hills', 'Mossgate', 'The Sundered Coast', 'Highcairn', 'Willowmere',
  'The Pale Marches', 'Cinderholt Wastes', 'Gloamreach', 'The Tidelands', 'Brackenmoor', 'Saltspire Cape', 'The Hollow Steppe', 'Larkspur Downs', 'Embervale', 'The Shattered Isles', 'Foxglove Weald', 'Grimtooth Peaks',
  'The Drowned Fens', 'Ashwind Plateau', 'Rookhaven', 'The Golden Steppe', 'Wintermere', 'Thistledown', 'The Iron Coast', 'Sablewood', 'Bramblecross', 'The Weeping Hills', 'Dawnmarch', 'Hearthfell'];
function regionLabels() {
  if (R.regions) return R.regions;
  const out = [], seed = (G.seed || 7) * 9301; let k = 0;
  const RG = 8;
  for (let gy = 0; gy < RG; gy++) for (let gx = 0; gx < RG; gx++) {
    const x = (gx + .5) / RG * WORLD, y = (gy + .5) / RG * WORLD;
    if (Terrain.elev(x, y) < .04) continue;
    if (G.kingdoms.some(c => dist(c.x, c.y, x, y) < 1500)) continue;
    out.push({ x, y, name: REGION_NAMES[(k++ + seed) % REGION_NAMES.length] });
  }
  return R.regions = out;
}
function drawWorldEntities(ctx, night) {
  const z = R.cam.z, far = z < .3, s = far ? clamp(z * 1.7, .3, .5) : clamp(z * .9, .5, 1.6), t = R.time;
  R.hits = [];
  const items = [];
  for (const n of G.nodes) if (visibleAt(n.x, n.y)) items.push(['node', n]);
  for (const c of G.camps) if (visibleAt(c.x, c.y)) items.push(['camp', c]);
  for (const k of G.kingdoms) if (visibleAt(k.x, k.y)) items.push(['city', k]);
  items.sort((a, b) => a[1].y - b[1].y);

  // territories
  for (const k of G.kingdoms) {
    if (!visibleAt(k.x, k.y)) continue;
    const [px, py] = w2s(k.x, k.y), r = (far ? 1500 : 260) * z; if (!(r > 1) || !onScreen(px, py, r)) continue;
    const c = hexRgb(k.color), g = ctx.createRadialGradient(px, py, r * .15, px, py, r);
    g.addColorStop(0, rgba(c, .16)); g.addColorStop(.8, rgba(c, .07)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    ctx.setLineDash([2, 7]); ctx.lineDashOffset = -t * 4; ctx.strokeStyle = rgba(c, .5); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(px, py, r * .88, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }

  // AI intents (requires Skywatch Spire)
  if (G.b.watchtower >= 1 || G.dev.reveal) {
    const me = player(), wr = typeof watchRange === 'function' ? watchRange() : Infinity;
    for (const id in G.intents) {
      const it = G.intents[id], k = kingdomById(id), tg = findTarget(it.tKind, it.tId);
      if (!k || !tg) continue;
      if (!G.dev.reveal && tg.id !== 'you' && me && dist(k.x, k.y, me.x, me.y) > wr && dist(tg.x, tg.y, me.x, me.y) > wr) continue;   // the Spire watches as far as its watch range
      const [ax, ay] = w2s(k.x, k.y), [bx, by] = w2s(tg.x, tg.y), col = hexRgb(k.color);
      ctx.setLineDash([3, 7]); ctx.lineDashOffset = -t * 14; ctx.strokeStyle = rgba(col, .55); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      const pr = 14 + 4 * Math.sin(t * 5);
      ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, pr * s, 0, TAU); ctx.stroke();
      for (let a = 0; a < 4; a++) { const an = a * Math.PI / 2 + t; ctx.beginPath(); ctx.moveTo(bx + Math.cos(an) * pr * s * .6, by + Math.sin(an) * pr * s * .6); ctx.lineTo(bx + Math.cos(an) * pr * s * 1.4, by + Math.sin(an) * pr * s * 1.4); ctx.stroke(); }
      R.intentLabels = R.intentLabels || [];
      R.intentLabels.push([bx, by - pr * s - 14, `${k.short} intent · ${Math.max(0, Math.ceil(it.at - G.t))}s`, k.color]);
    }
  }

  // march paths
  for (const m of G.marches) {
    const [cx, cy] = bez(m, m.p);
    if (m.owner !== 'you' && !visibleAt(cx, cy)) continue;
    const col = hexRgb(ownerColor(m.owner));
    if (m.phase !== 'gather') {
      ctx.beginPath();
      const steps = 24, from = m.p, to = m.phase === 'out' ? 1 : 0;
      for (let i = 0; i <= steps; i++) { const [wx, wy] = bez(m, lerp(from, to, i / steps)); const [px, py] = w2s(wx, wy); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.strokeStyle = rgba(col, .18); ctx.lineWidth = 6; ctx.stroke();
      ctx.setLineDash([7, 7]); ctx.lineDashOffset = -t * 26; ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    }
  }

  for (const [kind, e] of items) {
    const [px, py] = w2s(e.x, e.y);
    if (!onScreen(px, py)) continue;
    if (far && kind !== 'city') {   // far out: deposits and camps are small dots
      if (z < .035) continue;
      const col = kind === 'node' ? NODE_COL[e.type] || [255, 255, 255] : hexRgb(campThreat(e)[0]);
      ctx.fillStyle = rgba(col, .95); ctx.beginPath(); ctx.arc(px, py, kind === 'node' ? 2.2 : 2.8, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(10,12,20,.7)'; ctx.lineWidth = 1; ctx.stroke();
      R.hits.push({ kind, id: e.id, x: px, y: py, r: 7 }); continue;
    }
    if (kind === 'node') { nodeHalo(ctx, e, px, py, s, t); drawNode(ctx, e, px, py, s * 1.3, t); R.hits.push({ kind, id: e.id, x: px, y: py - 2 * s, r: 24 * s }); }
    else if (kind === 'camp') { drawCamp(ctx, px, py, s, t, e.id); R.hits.push({ kind, id: e.id, x: px, y: py - 2 * s, r: 20 * s }); }
    else { drawCastle(ctx, px, py, s * 1.15, hexRgb(e.color), e.id === 'you' ? G.b.keep : e.lvl, t, night); R.hits.push({ kind, id: e.id, x: px, y: py - 12 * s, r: 32 * s }); }
  }

  // march markers + trails
  for (const m of G.marches) {
    const [wx, wy] = bez(m, m.p);
    if (m.owner !== 'you' && !visibleAt(wx, wy)) continue;
    const [px, py] = w2s(wx, wy); if (!onScreen(px, py)) continue;
    const col = hexRgb(ownerColor(m.owner));
    let ring = null;
    if (m.phase === 'gather') ring = clamp((G.t - m.gStart) / (m.gEnd - m.gStart), 0, 1);
    const glyph = m.owner === 'you' ? (m.cmd ? cmdDef(m.cmd).name[0] : '⚔') : '☠';
    const ox = m.phase === 'gather' ? 14 * s : 0;
    drawMarker(ctx, px + ox, py - 6 * s, s, col, glyph, t, m.id, ring);
    R.hits.push({ kind: 'march', id: m.id, x: px + ox, y: py - 6 * s, r: 14 * s, pri: 1 });
  }

  // selection
  if (UI.sel) {
    const e = entityOf(UI.sel);
    if (e) {
      const [wx, wy] = UI.sel.kind === 'march' ? bez(e, e.p) : [e.x, e.y];
      const [px, py] = w2s(wx, wy), rr = (UI.sel.kind === 'city' ? 40 : 24) * s * (1 + .05 * Math.sin(t * 4));
      ctx.save(); ctx.strokeStyle = 'rgba(255,225,140,.95)'; ctx.lineWidth = 2; ctx.shadowColor = '#f2c14e'; ctx.shadowBlur = 12;
      ctx.setLineDash([10, 6]); ctx.lineDashOffset = t * 20; ctx.beginPath(); ctx.ellipse(px, py + 3 * s, rr, rr * .45, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
}

function drawLights(ctx, night) {
  if (night < .08) return;
  const z = R.cam.z, s = z < .3 ? clamp(z * 1.7, .3, .5) : clamp(z * .9, .5, 1.6), t = R.time;
  const glow = (px, py, r, c, a) => { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2); };
  for (const k of G.kingdoms) { if (!visibleAt(k.x, k.y)) continue; const [px, py] = w2s(k.x, k.y); if (onScreen(px, py, 120)) { glow(px, py - 10 * s, 85 * s, [255, 160, 70], .42 * night); glow(px, py - 18 * s, 30 * s, [255, 220, 150], .4 * night); } }
  if (z >= .3) for (const c of G.camps) { if (!visibleAt(c.x, c.y)) continue; const [px, py] = w2s(c.x, c.y); if (onScreen(px, py, 80)) glow(px, py, 42 * s * (.9 + .1 * Math.sin(t * 11 + c.id)), [255, 120, 40], .55 * night); }
  for (const m of G.marches) { const [wx, wy] = bez(m, m.p); if (m.owner !== 'you' && !visibleAt(wx, wy)) continue; const [px, py] = w2s(wx, wy); if (onScreen(px, py)) glow(px, py - 8 * s, 26 * s, [255, 190, 110], .5 * night); }
}

function drawLabels(ctx) {
  const z = R.cam.z, s = z < .3 ? clamp(z * 1.7, .3, .5) : clamp(z * .9, .5, 1.6);
  if (z < 1.6 && z > .035) for (const g of regionLabels()) {
    if (!visibleAt(g.x, g.y)) continue; const [px, py] = w2s(g.x, g.y); if (!onScreen(px, py, 200)) continue;
    ctx.save(); ctx.font = `italic 600 ${Math.round(15 + 6 * Math.min(1, z))}px Cinzel,Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = '3px'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,8,16,.45)'; ctx.strokeText(g.name.toUpperCase(), px, py); ctx.fillStyle = 'rgba(255,238,205,.42)'; ctx.fillText(g.name.toUpperCase(), px, py); ctx.restore();
  }
  for (const k of G.kingdoms) {
    if (!visibleAt(k.x, k.y)) continue;
    const [px, py] = w2s(k.x, k.y); if (!onScreen(px, py)) continue;
    ctx.font = `700 ${Math.round(12 + 2 * s)}px Cinzel,Georgia,serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,8,16,.85)'; ctx.strokeText(k.name, px, py + 30 * s); ctx.fillStyle = k.color; ctx.fillText(k.name, px, py + 30 * s);
    if (k.id !== 'you' && k.stance) { const S = STANCE[k.stance]; pill(ctx, px, py + 30 * s + 19, `${S.icon} ${S.name}`, S.col, 9.5); }
  }
  if (z > .7) for (const c of G.camps) {
    if (!visibleAt(c.x, c.y)) continue;
    const [px, py] = w2s(c.x, c.y); if (!onScreen(px, py)) continue;
    const [tc, tw] = campThreat(c); const bi = typeof bandOf === 'function' && bandOf(c) ? bandOf(c).icon : '☠'; pill(ctx, px, py - 24 * s, z > 1.1 ? `${bi} Lv ${c.lvl} · ${tw}` : `${bi} ${c.lvl}`, tc, 10);
  }
  if (z > .55) for (const n of G.nodes) {
    if (!visibleAt(n.x, n.y)) continue;
    const [px, py] = w2s(n.x, n.y); if (!onScreen(px, py)) continue;
    const c = rgba(NODE_COL[n.type] || [255, 255, 255], 1);
    pill(ctx, px, py + 22 * s, z > 1.1 ? `${NODE_ICON[n.type]} Lv ${n.lvl || 1} ${RES_NAME[n.type]} ${fmt(n.amount)}${n.occupied ? ' · ⛏' : ''}` : `${NODE_ICON[n.type]} ${n.lvl || 1} · ${fmt(n.amount)}`, c, 9.5);
  }
  // your marches: what they are doing and time left
  for (const m of G.marches) {
    if (m.owner !== 'you') continue; const [wx, wy] = bez(m, m.p), [px, py] = w2s(wx, wy); if (!onScreen(px, py)) continue;
    const left = m.phase === 'gather' ? m.gEnd - G.t : marchETA(m), what = m.phase === 'gather' ? '⛏ gathering' : m.phase === 'back' ? '⟲ returning' : m.kind === 'gather' ? '⛏ en route' : '⚔ marching';
    pill(ctx, px + (m.phase === 'gather' ? 14 * s : 0), py - 26 * s, `${what} · ${fmtT(Math.max(0, left))}`, '#f2c14e', 9);
  }
  if (R.intentLabels) { for (const [x, y, tx, c] of R.intentLabels) pill(ctx, x, y, tx, c, 10); R.intentLabels = null; }
}

function drawSparkles(ctx, night) {
  const t = R.time, z = R.cam.z, k = 1 - night * .65;
  ctx.fillStyle = '#fff';
  for (const [x, y, ph, sp] of Terrain.waterPts) {
    const [px, py] = w2s(x, y); if (!onScreen(px, py, 4)) continue;
    const a = Math.pow(Math.max(0, Math.sin(t * sp + ph)), 14) * k; if (a < .04) continue;
    const r = 1.6 * clamp(z, .6, 2.4);
    ctx.globalAlpha = a * .9; ctx.fillRect(px - r, py - .5, r * 2, 1); ctx.fillRect(px - .5, py - r, 1, r * 2);
  }
  ctx.globalAlpha = 1;
}

function initWeatherParts() {
  R.parts = []; for (let i = 0; i < 700; i++) R.parts.push({ x: Math.random() * R.W, y: Math.random() * R.H, v: .6 + Math.random() * .8, r: Math.random() });
}
function drawWeather(ctx, dt) {
  const w = G.weather.type, t = R.time;
  if (w === 'rain' || w === 'storm') {
    const n = w === 'storm' ? 650 : 360;
    ctx.strokeStyle = 'rgba(190,210,240,.38)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < n; i++) { const p = R.parts[i]; p.y += 900 * p.v * dt; p.x -= 160 * p.v * dt; if (p.y > R.H) { p.y = -20; p.x = Math.random() * (R.W + 200); } if (p.x < -20) p.x += R.W + 40; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3 * p.v, p.y + 16 * p.v); }
    ctx.stroke();
    if (w === 'storm' && Math.random() < dt * .12) R.flash = 1;
  } else if (w === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 300; i++) { const p = R.parts[i]; p.y += 50 * p.v * dt; p.x += Math.sin(t * p.v + i) * 22 * dt; if (p.y > R.H) { p.y = -5; p.x = Math.random() * R.W; } ctx.globalAlpha = .4 + .6 * p.r; ctx.beginPath(); ctx.arc(p.x, p.y, .8 + 1.8 * p.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  if (R.flash > 0) { document.getElementById('flash').style.opacity = R.flash * .55; R.flash = Math.max(0, R.flash - dt * 3); if (!R.flash) document.getElementById('flash').style.opacity = 0; }
}

function render(dt) {
  const ctx = R.ctx, cam = R.cam, W = R.W, H = R.H, dpr = R.dpr;
  R.time += dt;
  cam.tx = clamp(cam.tx, 0, WORLD); cam.ty = clamp(cam.ty, 0, WORLD); cam.tz = clamp(cam.tz, ZMIN, ZMAX);
  const k = 1 - Math.pow(.0005, dt);
  cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.z += (cam.tz - cam.z) * k;
  const z = cam.z, P = PALETTES[Terrain.season];
  const wt = () => ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
  const st = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  st(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.fillStyle = `rgb(${P.deep})`; ctx.fillRect(0, 0, W, H);
  wt(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(Terrain.canvas, 0, 0, WORLD, WORLD);
  const lv = tileLevel(z);
  if (lv >= 0) {   // terrain tiles at the level for this zoom, a few new ones a frame; a coarser cached tile stands in meanwhile
    const x0 = cam.x - W / 2 / z, y0 = cam.y - H / 2 / z, x1 = cam.x + W / 2 / z, y1 = cam.y + H / 2 / z;
    let budget = R.tileBudget ?? 3;
    const each = (L, fn) => { const span = TILE * TILE_U[L], n = Math.ceil(WORLD / span); for (let j = clamp(Math.floor(y0 / span), 0, n - 1); j <= clamp(Math.floor(y1 / span), 0, n - 1); j++) for (let i = clamp(Math.floor(x0 / span), 0, n - 1); i <= clamp(Math.floor(x1 / span), 0, n - 1); i++) fn(i, j, span); };
    if (lv + 1 < TILE_U.length) each(lv + 1, (i, j, span) => { if (Terrain.has(i, j, lv + 1)) ctx.drawImage(Terrain.tile(i, j, lv + 1), i * span, j * span, span + .6 * TILE_U[lv + 1], span + .6 * TILE_U[lv + 1]); });
    each(lv, (i, j, span) => { if (!Terrain.has(i, j, lv) && budget-- <= 0) return; ctx.drawImage(Terrain.tile(i, j, lv), i * span, j * span, span + .6 * TILE_U[lv], span + .6 * TILE_U[lv]); });
  }
  const wind = R.time * 7, cs = Math.max(1, .5 / z);
  drawTiled(ctx, Terrain.shadowTex, .2 * clamp((z - .08) / .2, 0, 1), wind, wind * .35, 760 * cs);
  st();
  const dc = dayColor(hour()), night = 1 - (dc[0] + dc[1] + dc[2]) / 765;
  drawSparkles(ctx, night);
  drawWorldEntities(ctx, night);
  // high clouds when zoomed out or misty
  const wx = G.weather.type;
  const ca = clamp((.95 - z) / .45, 0, 1) * .5 * clamp((z - .12) / .25, 0, 1) + (wx === 'fog' ? .38 : 0) + (wx === 'storm' ? .22 : 0);
  if (ca > .01) { wt(); drawTiled(ctx, Terrain.cloudTex, ca, wind * 1.7 + 200, wind * .6 + 90, 900 * cs); st(); }
  if (!G.dev.reveal) { if (fogDirty && R.time - (R.fogAt ?? -9) > .35) { buildFog(); R.fogAt = R.time; } wt(); ctx.drawImage(R.fogCv, 0, 0, WORLD, WORLD); st(); }
  // day / night + weather grading
  let tint = dc;
  const wmix = { storm: [[140, 148, 170], .42], rain: [[176, 186, 204], .25], fog: [[210, 214, 224], .16], snow: [[220, 228, 240], .12] }[wx];
  if (wmix) tint = tint.map((v, i) => v * lerp(1, wmix[0][i] / 255, wmix[1]));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${tint[0] | 0},${tint[1] | 0},${tint[2] | 0})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter'; drawLights(ctx, night);
  ctx.globalCompositeOperation = 'source-over';
  drawLabels(ctx);
  drawWeather(ctx, dt);
  ctx.drawImage(R.vign, 0, 0, W, H);
}
