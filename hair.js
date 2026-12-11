/* Emberveil hair: groom generator. Grows thousands of strand cards from a scalp,
   simulates gravity, combing and collision against the head and shoulders, and
   emits textured ribbon geometry with anisotropic highlights. */
import * as THREE from 'three';

const { sqrt, sin, cos, abs, max, min, PI, random } = Math;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const COLL = [ // ellipsoid colliders, world space at rest (metres)
  { c: [0, 1.637, -.014], r: [.077, .096, .097] }, { c: [0, 1.66, .034], r: [.067, .061, .059] }, { c: [0, 1.605, .034], r: [.061, .062, .063] },
  { c: [.074, 1.62, -.008], r: [.014, .032, .022] }, { c: [-.074, 1.62, -.008], r: [.014, .032, .022] },
  { c: [0, 1.47, -.012], r: [.058, .1, .058] }, { c: [0, 1.33, -.03], r: [.19, .085, .11] }, { c: [0, 1.22, -.03], r: [.15, .16, .105] },
];
function ell(p, E) { const x = (p[0] - E.c[0]) / E.r[0], y = (p[1] - E.c[1]) / E.r[1], z = (p[2] - E.c[2]) / E.r[2]; return sqrt(x * x + y * y + z * z); }
function collide(p, margin) {
  for (const E of COLL) {
    const k = ell(p, E), lim = 1 + margin / min(...E.r);
    if (k < lim) { const s = lim / max(k, 1e-4); for (let i = 0; i < 3; i++) p[i] = E.c[i] + (p[i] - E.c[i]) * s; }
  }
}
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const HEAD_C = [0, 1.64, 0];

function scalpOK(p) {
  const [x, y, z] = p;
  if (abs(x) > .062 && y < 1.66 && z > -.035 && z < .03) return false; // around the ears
  if (z > .045) return y > 1.692 + x * x * 3;
  if (z > -.01) return y > 1.652 + (z + .01) / .055 * .04;
  return y > 1.652 - min(1, (-.01 - z) / .065) * .088;
}
function roots(n) {
  const out = [], C = COLL[0], ga = PI * (3 - sqrt(5));
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const yy = 1 - (i + .5) / (n * 3) * 2, r = sqrt(1 - yy * yy), th = i * ga, d = [cos(th) * r, yy, sin(th) * r];
    const p = [C.c[0] + d[0] * C.r[0], C.c[1] + d[1] * C.r[1], C.c[2] + d[2] * C.r[2]];
    if (scalpOK(p)) out.push({ p, n: norm([(p[0] - C.c[0]) / C.r[0] ** 2, (p[1] - C.c[1]) / C.r[1] ** 2, (p[2] - C.c[2]) / C.r[2] ** 2]) });
  }
  return out;
}

/* style table: len (m), grav, back (comb backwards), side (comb from part), lift, wave [amp,freq], curl [radius,turns], tie, layers */
const STYLES = {
  pixie: { len: .07, grav: .25, back: .5, side: .8, lift: .5, n: 1400 },
  bob: { len: .17, grav: .8, back: .2, side: .6, lift: .35, n: 1500, cut: 1.535 },
  lob: { len: .24, grav: .9, back: .2, side: .5, lift: .3, n: 1500, cut: 1.44 },
  long: { len: .46, grav: 1, back: .25, side: .45, lift: .3, n: 1700 },
  wavy: { len: .44, grav: .95, back: .25, side: .45, lift: .35, n: 1600, wave: [.012, 5] },
  sidesweep: { len: .4, grav: .95, back: .15, side: 1.1, lift: .35, n: 1600, part: .035 },
  ponytail: { len: .1, grav: 0, back: 1, side: 0, lift: .2, n: 1400, tie: [0, 1.7, -.1], tail: .38 },
  lowtail: { len: .1, grav: 0, back: 1, side: 0, lift: .15, n: 1400, tie: [0, 1.58, -.1], tail: .34 },
  bun: { len: .1, grav: 0, back: 1, side: 0, lift: .2, n: 1400, tie: [0, 1.74, -.06], bun: .045 },
  braid: { len: .1, grav: 0, back: 1, side: 0, lift: .15, n: 1400, tie: [0, 1.6, -.1], braid: .4 },
  braids: { len: .1, grav: 0, back: .3, side: 1, lift: .15, n: 1400, twin: true, braid: .3 },
  curls: { len: .14, grav: .2, back: .2, side: .3, lift: 1.1, n: 1500, curl: [.012, 4] },
  undercut: { len: .12, grav: .35, back: .3, side: 1, lift: .6, n: 1300, shaved: 1.665 },
  crest: { len: .1, grav: -.6, back: .4, side: 0, lift: 1.5, n: 1200, shaved: 1.7, ridge: .028 },
  buzz: { len: .006, grav: 0, back: .2, side: 0, lift: 1, n: 2600 },
};
export const HAIR_STYLES = Object.keys(STYLES);

function grow(root, S, fringe, part) {
  const p = [...root.p], nrm = root.n, pts = [p.slice()];
  const front = root.p[2] > .035 && root.p[1] > 1.68;
  let len = S.len * (.85 + rnd() * .3), grav = S.grav, lift = S.lift;
  // combing direction: away from the part line, and backwards
  const sideDir = [Math.sign(p[0] - part) || 1, 0, 0];
  let comb = norm([sideDir[0] * S.side, 0, -S.back]);
  let tie = S.tie;
  if (S.twin) tie = [p[0] > 0 ? .07 : -.07, 1.56, -.035];
  if (S.shaved && p[1] < S.shaved && !(S.ridge && abs(p[0]) < S.ridge)) { len = .004; tie = null; grav = 0; lift = 1; }
  if (S.ridge && abs(p[0]) >= S.ridge && p[1] >= S.shaved) { len = .004; tie = null; lift = 1; }
  if (front && fringe !== 'none' && !S.shaved) {
    tie = null;
    if (fringe === 'straight') { comb = [0, .2, 1]; len = .075; grav = 1.4; }
    if (fringe === 'part') { comb = norm([p[0] > part ? 1 : -.4, .1, .6]); len = .11; grav = 1; }
    if (fringe === 'curtain') { comb = norm([Math.sign(p[0]) * 1, 0, .5]); len = .13; grav = 1.1; }
    if (fringe === 'wisp' && rnd() < .5) { comb = [0, 0, 1]; len = .09; grav = 1.5; }
  }
  const steps = tie ? 12 : max(4, Math.round(len / .012)), seg = len / steps;
  let dir = norm([nrm[0] * lift + comb[0], nrm[1] * lift + comb[1], nrm[2] * lift + comb[2]]);
  const margin = .0025 + rnd() * .006;
  for (let s = 0; s < steps; s++) {
    if (tie) { const t = (s + 1) / steps, q = [root.p[0] + (tie[0] - root.p[0]) * t, root.p[1] + (tie[1] - root.p[1]) * t, root.p[2] + (tie[2] - root.p[2]) * t]; const k = sin(t * PI) * .02; const o = norm([q[0] - HEAD_C[0], q[1] - HEAD_C[1], q[2] - HEAD_C[2]]); for (let i = 0; i < 3; i++) p[i] = q[i] + o[i] * k; }
    else { dir = norm([dir[0], dir[1] - grav * .22, dir[2]]); for (let i = 0; i < 3; i++) p[i] += dir[i] * seg; }
    collide(p, margin);
    if (S.cut && p[1] < S.cut) { p[1] = S.cut; pts.push(p.slice()); break; }
    if (front && fringe === 'straight' && p[1] < 1.668 && p[2] > .05) { pts.push(p.slice()); break; }
    pts.push(p.slice());
  }
  return pts;
}
function tailFrom(tie, len, sway = 1) {
  const p = [tie[0] + (rnd() - .5) * .022, tie[1] + (rnd() - .5) * .014, tie[2] + (rnd() - .5) * .018], pts = [p.slice()];
  let dir = norm([(rnd() - .5) * .3, -.2, -1]); const n = 18, seg = len * (.8 + rnd() * .3) / n, margin = .004 + rnd() * .012;
  for (let s = 0; s < n; s++) { dir = norm([dir[0] * .95, dir[1] - .25, dir[2] * .9 - .02]); for (let i = 0; i < 3; i++) p[i] += dir[i] * seg; collide(p, margin); pts.push(p.slice()); }
  return pts;
}
function braidStrands(top, len, out) { // three interleaved bundles
  const n = 26;
  for (let b = 0; b < 3; b++) for (let k = 0; k < 14; k++) {
    const pts = [], ph = b * 2 * PI / 3, jitter = [(rnd() - .5) * .006, (rnd() - .5) * .006];
    for (let s = 0; s <= n; s++) {
      const t = s / n, y = top[1] - t * len, w = .014 * (1 - t * .55);
      const x = top[0] + sin(t * 18 + ph) * w + jitter[0], z = top[2] - .01 - t * .03 + sin(t * 36 + ph) * w * .45 + jitter[1];
      const p = [x, y, z]; collide(p, .004); pts.push(p);
    }
    out.push({ pts, w: .011 });
  }
}
function bunStrands(c, r, out) {
  for (let k = 0; k < 160; k++) {
    const pts = [], a0 = rnd() * 2 * PI, tilt = (rnd() - .5) * 1.4, rr = r * (.6 + rnd() * .45);
    for (let s = 0; s <= 16; s++) { const a = a0 + s / 16 * PI * 1.6; pts.push([c[0] + cos(a) * rr, c[1] + sin(a) * rr * cos(tilt) * .7, c[2] + sin(a) * rr * sin(tilt)]); }
    out.push({ pts, w: .012 });
  }
}

/* ---------- strand texture ---------- */
let TEX = null;
export function strandTexture() {
  if (TEX) return TEX;
  const W = 128, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  x.clearRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const px = 4 + random() * (W - 8), w = .6 + random() * 1.8, end = H * (.55 + random() * .45), a = .45 + random() * .55, sh = .75 + random() * .25;
    const g = x.createLinearGradient(0, 0, 0, end); g.addColorStop(0, `rgba(${255 * sh | 0},${255 * sh | 0},${255 * sh | 0},${a})`); g.addColorStop(.85, `rgba(255,255,255,${a * .8})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.strokeStyle = g; x.lineWidth = w; x.beginPath(); x.moveTo(px, 0);
    for (let y = 0; y <= end; y += 16) x.lineTo(px + sin(y * .02 + i) * 1.4, y); x.stroke();
  }
  TEX = new THREE.CanvasTexture(cv); TEX.colorSpace = THREE.SRGBColorSpace; TEX.anisotropy = 8;
  return TEX;
}

/* ---------- geometry ---------- */
export function buildHair(style, fringe = 'part', origin = [0, 1.535, 0]) {
  const S = STYLES[style]; if (!S) return null;
  seed = 12345;
  const part = S.part ?? (fringe === 'part' ? .03 : 0), strands = [];
  const R = roots(S.n);
  for (const r of R) {
    const pts = grow(r, S, fringe, part);
    strands.push({ pts, w: S.len < .02 ? .0045 : .0105, short: S.len < .02 || pts.length < 4 });
  }
  if (S.tail) for (let i = 0; i < 520; i++) strands.push({ pts: tailFrom(S.tie, S.tail), w: .011 });
  if (S.bun) bunStrands(S.tie, S.bun, strands);
  if (S.braid && !S.twin) braidStrands(S.tie, S.braid, strands);
  if (S.twin) { braidStrands([.07, 1.56, -.035], S.braid, strands); braidStrands([-.07, 1.56, -.035], S.braid, strands); }
  if (S.curl) for (const st of strands) { const [rad, turns] = S.curl, ph = rnd() * 6.28, n = st.pts.length; st.pts = st.pts.map((p, i) => { const t = i / (n - 1), o = norm([p[0] - HEAD_C[0], 0.0001, p[2] - HEAD_C[2]]), a = ph + t * turns * 2 * PI; return [p[0] + o[2] * sin(a) * rad * t, p[1] + cos(a) * rad * t, p[2] - o[0] * sin(a) * rad * t]; }); }
  if (S.wave) for (const st of strands) { const [amp, fr] = S.wave, n = st.pts.length, ph = rnd(); st.pts = st.pts.map((p, i) => { const t = i / (n - 1), o = norm([p[0], 0, p[2] + .02]); const w = sin((t * fr + ph) * 2 * PI) * amp * t; return [p[0] + o[2] * w, p[1], p[2] - o[0] * w]; }); }

  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (const st of strands) {
    const P = st.pts, n = P.length; if (n < 2) continue;
    const base = pos.length / 3, shade = .82 + rnd() * .3;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[min(n - 1, i + 1)], o = P[max(0, i - 1)], tng = norm([q[0] - o[0], q[1] - o[1], q[2] - o[2]]);
      const out = norm([p[0] - HEAD_C[0], (p[1] - HEAD_C[1]) * .6, p[2] - HEAD_C[2]]);
      const side = norm(cross(tng, out)), t = i / (n - 1), w = st.w * (1 - t * .55) * .5;
      for (const s of [-1, 1]) { pos.push(p[0] + side[0] * w * s - origin[0], p[1] + side[1] * w * s - origin[1], p[2] + side[2] * w * s - origin[2]); nor.push(out[0], out[1], out[2]); uv.push(s < 0 ? 0 : 1, 1 - t); const c = shade * (.6 + .4 * min(1, t * 3 + (st.short ? .6 : 0))); col.push(c, c, c); }
      if (i < n - 1) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  try { g.computeTangents(); } catch (e) { }
  return g;
}
