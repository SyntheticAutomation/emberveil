/* =====================================================================
   EMBERVEIL SCULPT MODELER
   Turns an EMF ("Emberveil Model Format") description into skinned meshes.

   An EMF model is plain JSON:
   {
     bones:  [{ name, parent, p:[x,y,z] }],                 // rest pose, world space
     prims:  [{ t:'ell'|'cone'|'box'|'torus', ..., bone, part, k, op:'add'|'sub', mesh? }],
     infl:   [{ bone, c:[x,y,z], r, s }],                    // extra skin influence spheres
     paint:  [{ c:[x,y,z], r, col:'#rrggbb', a, soft }],     // vertex colour painting
     meshes: [{ name, box:[[x0,y0,z0],[x1,y1,z1]], h, parts:[...], shrink:{part:m}, clip:[[nx,ny,nz,d]], ao }],
     layers: [{ name, box, h, offset, rules:[{parts, y:[a,b], t:[a,b]}], extras:[prims], folds, sub:[prims] }]
   }
   Surfaces are signed distance fields blended with smooth unions, meshed with
   surface nets, snapped back onto the exact surface, skinned by primitive
   proximity, and shaded with field-derived ambient occlusion.
   ===================================================================== */

const { sqrt, abs, min, max, exp, floor, sin } = Math;

/* ---------- distance functions ---------- */
function sdEll(x, y, z, P) {
  const rx = P.r[0], ry = P.r[1], rz = P.r[2];
  const px = (x - P.c[0]) / rx, py = (y - P.c[1]) / ry, pz = (z - P.c[2]) / rz;
  const k0 = sqrt(px * px + py * py + pz * pz);
  const qx = px / rx, qy = py / ry, qz = pz / rz, k1 = sqrt(qx * qx + qy * qy + qz * qz);
  return k1 < 1e-9 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1;
}
function sdCone(x, y, z, P) { // iq round cone
  const a = P.a, b = P.b, r1 = P.r1, r2 = P.r2;
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = x - a[0], pay = y - a[1], paz = z - a[2];
  const yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
  const wx = pax * l2 - bax * yy, wy = pay * l2 - bay * yy, wz = paz * l2 - baz * yy;
  const x2 = wx * wx + wy * wy + wz * wz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
}
function sdBox(x, y, z, P) {
  let px = x - P.c[0], py = y - P.c[1], pz = z - P.c[2];
  if (P.ry) { const c = Math.cos(P.ry), s = Math.sin(P.ry), nx = c * px - s * pz; pz = s * px + c * pz; px = nx; }
  if (P.rx) { const c = Math.cos(P.rx), s = Math.sin(P.rx), ny = c * py - s * pz; pz = s * py + c * pz; py = ny; }
  if (P.rz) { const c = Math.cos(P.rz), s = Math.sin(P.rz), nx = c * px - s * py; py = s * px + c * py; px = nx; }
  const r = P.r || 0, qx = abs(px) - P.h[0] + r, qy = abs(py) - P.h[1] + r, qz = abs(pz) - P.h[2] + r;
  const ox = max(qx, 0), oy = max(qy, 0), oz = max(qz, 0);
  return sqrt(ox * ox + oy * oy + oz * oz) + min(max(qx, max(qy, qz)), 0) - r;
}
function sdTorus(x, y, z, P) { // ring around axis n (unit), radii R (with optional xz squash s:[sx,sz]) and r
  let px = x - P.c[0], py = y - P.c[1], pz = z - P.c[2];
  if (P.tilt) { const c = Math.cos(P.tilt), s = Math.sin(P.tilt), nx = c * px + s * py; py = -s * px + c * py; px = nx; }
  if (P.tiltx) { const c = Math.cos(P.tiltx), s = Math.sin(P.tiltx), nz = c * pz + s * py; py = -s * pz + c * py; pz = nz; }
  const sx = P.s ? P.s[0] : 1, sz = P.s ? P.s[1] : 1;
  const q = sqrt((px / sx) ** 2 + (pz / sz) ** 2) * min(sx, sz) - P.R;
  return sqrt(q * q + py * py) - P.r;
}
const SD = { ell: sdEll, cone: sdCone, box: sdBox, torus: sdTorus };
function smin(a, b, k) { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }
function smaxSub(a, b, k) { return -smin(-a, b, k); } // a minus shape(b)

function primBox(P) {
  const m = (P.k || 0) + .004;
  if (P.t === 'ell') return [P.c[0] - P.r[0] - m, P.c[1] - P.r[1] - m, P.c[2] - P.r[2] - m, P.c[0] + P.r[0] + m, P.c[1] + P.r[1] + m, P.c[2] + P.r[2] + m];
  if (P.t === 'cone') { const r = max(P.r1, P.r2) + m; return [min(P.a[0], P.b[0]) - r, min(P.a[1], P.b[1]) - r, min(P.a[2], P.b[2]) - r, max(P.a[0], P.b[0]) + r, max(P.a[1], P.b[1]) + r, max(P.a[2], P.b[2]) + r]; }
  if (P.t === 'box') { const e = sqrt(P.h[0] ** 2 + P.h[1] ** 2 + P.h[2] ** 2) + m; return [P.c[0] - e, P.c[1] - e, P.c[2] - e, P.c[0] + e, P.c[1] + e, P.c[2] + e]; }
  const e = P.R * max(...(P.s || [1, 1])) + P.r + m; return [P.c[0] - e, P.c[1] - e, P.c[2] - e, P.c[0] + e, P.c[1] + e, P.c[2] + e];
}
const boxDist = (B, x0, y0, z0, x1, y1, z1) => { const dx = max(B[0] - x1, 0, x0 - B[3]), dy = max(B[1] - y1, 0, y0 - B[4]), dz = max(B[2] - z1, 0, z0 - B[5]); return sqrt(dx * dx + dy * dy + dz * dz); };

/* ---------- noise for folds ---------- */
function hash3(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(i, j, k), hash3(i + 1, j, k), u), L(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v),
    L(L(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), L(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}

/* ---------- evaluation ---------- */
function makeEval(prims, opts = {}) {
  const shrink = opts.shrink || {}, clip = opts.clip || [];
  return function (x, y, z, list = prims, out) {
    let d = 1e9, best = 1e9, bi = -1;
    for (let n = 0; n < list.length; n++) {
      const P = list[n]; let s = SD[P.t](x, y, z, P);
      if (P.op === 'sub') { d = smaxSub(d, s, P.k || 0); continue; }
      const sh = shrink[P.part]; if (sh) s += sh;
      if (s < best) { best = s; bi = n; }
      d = smin(d, s, P.k || 0);
    }
    for (const c of clip) d = max(d, c[0] * x + c[1] * y + c[2] * z - c[3]);
    if (out) out.i = bi;
    return d;
  };
}

/* ---------- grid ---------- */
function grid(box, h) {
  const [a, b] = box, nx = Math.ceil((b[0] - a[0]) / h) + 1, ny = Math.ceil((b[1] - a[1]) / h) + 1, nz = Math.ceil((b[2] - a[2]) / h) + 1;
  return { x0: a[0], y0: a[1], z0: a[2], h, nx, ny, nz, n: nx * ny * nz };
}
const BLK = 6;
function blockLists(G, prims, margin) {
  const bx = Math.ceil(G.nx / BLK), by = Math.ceil(G.ny / BLK), bz = Math.ceil(G.nz / BLK), lists = new Array(bx * by * bz), boxes = prims.map(primBox);
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    const x0 = G.x0 + i * BLK * G.h, y0 = G.y0 + j * BLK * G.h, z0 = G.z0 + k * BLK * G.h, s = BLK * G.h;
    const L = []; for (let p = 0; p < prims.length; p++) if (boxDist(boxes[p], x0, y0, z0, x0 + s, y0 + s, z0 + s) < margin) L.push(prims[p]);
    lists[i + bx * (j + by * k)] = L;
  }
  return { lists, bx, by };
}
function sampleField(G, ev, prims, margin, labels) {
  prims.forEach((p, i) => p._ix = i);
  const F = new Float32Array(G.n), BL = blockLists(G, prims, margin), out = { i: -1 };
  const lab = labels ? new Int16Array(G.n) : null;
  for (let k = 0; k < G.nz; k++) for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
    const L = BL.lists[(i / BLK | 0) + BL.bx * ((j / BLK | 0) + BL.by * (k / BLK | 0))], idx = i + G.nx * (j + G.ny * k);
    if (!L.length) { F[idx] = margin; if (lab) lab[idx] = -1; continue; }
    const d = ev(G.x0 + i * G.h, G.y0 + j * G.h, G.z0 + k * G.h, L, lab ? out : null);
    F[idx] = d; if (lab) lab[idx] = out.i < 0 ? -1 : L[out.i]._ix;
  }
  return { F, lab };
}

/* ---------- surface nets ---------- */
function surfaceNets(G, F) {
  const { nx, ny, nz, h, x0, y0, z0 } = G, cellIdx = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const pos = [], idx = [];
  const at = (i, j, k) => F[i + nx * (j + ny * k)];
  const CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { v[c] = at(i + CO[c][0], j + CO[c][1], k + CO[c][2]); if (v[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [e0, e1] of ED) {
      const a = v[e0], b = v[e1]; if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      sx += CO[e0][0] + (CO[e1][0] - CO[e0][0]) * t; sy += CO[e0][1] + (CO[e1][1] - CO[e0][1]) * t; sz += CO[e0][2] + (CO[e1][2] - CO[e0][2]) * t; cnt++;
    }
    cellIdx[i + (nx - 1) * (j + (ny - 1) * k)] = pos.length / 3;
    pos.push(x0 + (i + sx / cnt) * h, y0 + (j + sy / cnt) * h, z0 + (k + sz / cnt) * h);
  }
  const C = (i, j, k) => cellIdx[i + (nx - 1) * (j + (ny - 1) * k)];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, d, c, a, c, b); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = at(i, j, k), b = at(i + 1, j, k); if ((a < 0) !== (b < 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), a < 0); }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = at(i, j, k), b = at(i, j + 1, k); if ((a < 0) !== (b < 0)) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), a < 0); }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = at(i, j, k), b = at(i, j, k + 1); if ((a < 0) !== (b < 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), a < 0); }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
function trilinear(G, F, x, y, z) {
  const fx = (x - G.x0) / G.h, fy = (y - G.y0) / G.h, fz = (z - G.z0) / G.h;
  const i = max(0, min(G.nx - 2, floor(fx))), j = max(0, min(G.ny - 2, floor(fy))), k = max(0, min(G.nz - 2, floor(fz)));
  const u = fx - i, v = fy - j, w = fz - k, A = (a, b, c) => F[a + G.nx * (b + G.ny * c)];
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(A(i, j, k), A(i + 1, j, k), u), L(A(i, j + 1, k), A(i + 1, j + 1, k), u), v), L(L(A(i, j, k + 1), A(i + 1, j, k + 1), u), L(A(i, j + 1, k + 1), A(i + 1, j + 1, k + 1), u), v), w);
}
function finish(G, F, raw, fieldAt, snap) {
  const { pos } = raw, n = pos.length / 3, nor = new Float32Array(n * 3), e = G.h * .5;
  for (let v = 0; v < n; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    for (let s = 0; s < snap; s++) { // Newton projection onto the exact surface
      const d = fieldAt(x, y, z), gx = fieldAt(x + e, y, z) - fieldAt(x - e, y, z), gy = fieldAt(x, y + e, z) - fieldAt(x, y - e, z), gz = fieldAt(x, y, z + e) - fieldAt(x, y, z - e);
      const gl = sqrt(gx * gx + gy * gy + gz * gz) || 1, step = max(-G.h, min(G.h, d));
      x -= gx / gl * step; y -= gy / gl * step; z -= gz / gl * step;
    }
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    const gx = fieldAt(x + e, y, z) - fieldAt(x - e, y, z), gy = fieldAt(x, y + e, z) - fieldAt(x, y - e, z), gz = fieldAt(x, y, z + e) - fieldAt(x, y, z - e), gl = sqrt(gx * gx + gy * gy + gz * gz) || 1;
    nor[v * 3] = gx / gl; nor[v * 3 + 1] = gy / gl; nor[v * 3 + 2] = gz / gl;
  }
  return nor;
}

/* ---------- skinning ---------- */
function skinWeights(pos, prims, boneIx, infl, sigma = .011) {
  const n = pos.length / 3, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), boxes = prims.map(primBox);
  const acc = new Float64Array(boneIx.size);
  for (let v = 0; v < n; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; acc.fill(0);
    let dmin = 1e9; const ds = [];
    for (let p = 0; p < prims.length; p++) {
      const P = prims[p]; if (P.op === 'sub' || P.noskin) continue;
      if (boxDist(boxes[p], x, y, z, x, y, z) > .09) continue;
      const d = SD[P.t](x, y, z, P); ds.push([P, d]); if (d < dmin) dmin = d;
    }
    for (const [P, d] of ds) { const w = exp(-(d - dmin) / (P.sigma || sigma)); acc[boneIx.get(P.bone)] += w; }
    for (const I of infl || []) { const dx = x - I.c[0], dy = y - I.c[1], dz = z - I.c[2], t = 1 - sqrt(dx * dx + dy * dy + dz * dz) / I.r; if (t > 0) { let tot = 0; for (const a of acc) tot += a; acc[boneIx.get(I.bone)] += tot * (I.s || 1) * t * t * (3 - 2 * t); } }
    const top = [...acc.keys()].sort((a, b) => acc[b] - acc[a]).slice(0, 4); let tot = 0; for (const t of top) tot += acc[t];
    for (let q = 0; q < 4; q++) { SI[v * 4 + q] = top[q] || 0; SW[v * 4 + q] = tot ? acc[top[q]] / tot : (q === 0 ? 1 : 0); }
  }
  return { SI, SW };
}

/* ---------- colour + occlusion ---------- */
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => c ** 2.2); }
function colours(pos, nor, base, paint, fieldAt, ao) {
  const n = pos.length / 3, col = new Float32Array(n * 3), B = hexRGB(base), P = (paint || []).map(p => ({ ...p, rgb: hexRGB(p.col) }));
  for (let v = 0; v < n; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    let r = B[0], g = B[1], b = B[2];
    for (const p of P) {
      let t;
      if (p.line) { // capsule paint
        const [a, c] = p.line, bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2], l = bx * bx + by * by + bz * bz, s = max(0, min(1, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / l));
        const dx = x - a[0] - bx * s, dy = y - a[1] - by * s, dz = z - a[2] - bz * s; t = 1 - sqrt(dx * dx + dy * dy + dz * dz) / p.r;
      } else if (p.box) { t = (y > p.box[0] && y < p.box[1] && (!p.front || z > p.front)) ? 1 - abs(y - (p.box[0] + p.box[1]) / 2) / ((p.box[1] - p.box[0]) / 2) * .0 : 0; }
      else { const dx = (x - p.c[0]) / (p.sc ? p.sc[0] : 1), dy = (y - p.c[1]) / (p.sc ? p.sc[1] : 1), dz = (z - p.c[2]) / (p.sc ? p.sc[2] : 1); t = 1 - sqrt(dx * dx + dy * dy + dz * dz) / p.r; }
      if (t <= 0) continue;
      if (p.noise) t *= max(0, vnoise(x * p.noise, y * p.noise, z * p.noise) * 1.6 + (p.bias || 0));
      if (p.front !== undefined && p.box === undefined && nor[v * 3 + 2] < p.front) continue;
      const a = min(1, (p.soft ? t * t * (3 - 2 * t) : (t > 0 ? 1 : 0)) * (p.a ?? 1));
      if (p.mul) { r *= 1 + (p.rgb[0] / max(.001, B[0]) - 1) * a; g *= 1 + (p.rgb[1] / max(.001, B[1]) - 1) * a; b *= 1 + (p.rgb[2] / max(.001, B[2]) - 1) * a; }
      else { r += (p.rgb[0] - r) * a; g += (p.rgb[1] - g) * a; b += (p.rgb[2] - b) * a; }
    }
    if (ao && fieldAt) { // field-based ambient occlusion
      let occ = 0, w = .5;
      for (let s = 1; s <= 4; s++) { const dd = s * ao, f = fieldAt(x + nor[v * 3] * dd, y + nor[v * 3 + 1] * dd, z + nor[v * 3 + 2] * dd); occ += w * max(0, dd - f) / dd; w *= .6; }
      const k = max(.35, 1 - occ * 1.15); r *= k; g *= k; b *= k;
    }
    col[v * 3] = r; col[v * 3 + 1] = g; col[v * 3 + 2] = b;
  }
  return col;
}

/* ---------- public API ---------- */
export function evalModel(model, x, y, z) { return makeEval(model.prims.filter(p => !p.noskin))(x, y, z); }

export function buildModel(model, onlyLayers = null) {
  const t0 = performance.now(), boneIx = new Map(model.bones.map((b, i) => [b.name, i])), out = { bones: model.bones, meshes: [] };
  const bodyPrims = model.prims;
  // 1) organic meshes (body, head, hands)
  if (!onlyLayers) for (const M of model.meshes) {
    const prims = bodyPrims.filter(p => !M.parts || M.parts.includes(p.part) || (M.with && M.with.includes(p.part)));
    const ev = makeEval(prims, { shrink: M.shrink, clip: M.clip }), G = grid(M.box, M.h);
    const { F } = sampleField(G, ev, prims, .03);
    const raw = surfaceNets(G, F); if (!raw.idx.length) continue;
    const exact = (x, y, z) => ev(x, y, z);
    const nor = finish(G, F, raw, exact, M.snap ?? 2);
    const sk = skinWeights(raw.pos, prims, boneIx, model.infl);
    const col = colours(raw.pos, nor, M.color || '#ffffff', M.paint || model.paint, exact, M.ao ?? .006);
    out.meshes.push({ name: M.name, material: M.material || M.name, pos: raw.pos, nor, idx: raw.idx, col, si: sk.SI, sw: sk.SW });
  }
  // 2) garment layers: offset shells of the body masked by body part, plus extra shapes and folds
  const gridCache = new Map();
  for (const L of model.layers || []) {
    if (onlyLayers && !onlyLayers.includes(L.name)) continue;
    const G = grid(L.box, L.h), skinPrims = bodyPrims.filter(p => p.op !== 'sub' && !['face', 'eye'].includes(p.part));
    const gk = JSON.stringify([L.box, L.h]);
    if (!gridCache.has(gk)) gridCache.set(gk, sampleField(G, makeEval(skinPrims), skinPrims, .06, true));
    const { F: body, lab } = gridCache.get(gk);
    const cover = new Float32Array(G.n), ruleParts = (L.rules || []).map(r => ({ ...r, set: new Set(r.parts) }));
    const bones = Object.fromEntries(model.bones.map(b => [b.name, b]));
    for (let k = 0; k < G.nz; k++) for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
      const id = i + G.nx * (j + G.ny * k), li = lab[id]; if (li < 0) continue;
      const P = skinPrims[li], part = P.part, x = G.x0 + i * G.h, y = G.y0 + j * G.h, z = G.z0 + k * G.h;
      for (const R of ruleParts) {
        if (!R.set.has(part)) continue;
        if (R.y && (y < R.y[0] || y > R.y[1])) continue;
        if (R.t) { const b = bones[P.bone], c = model.bones.find(q => q.parent === P.bone && (!R.child || q.name === R.child)); if (b && c) { const dx = c.p[0] - b.p[0], dy = c.p[1] - b.p[1], dz = c.p[2] - b.p[2], l = dx * dx + dy * dy + dz * dz, t = ((x - b.p[0]) * dx + (y - b.p[1]) * dy + (z - b.p[2]) * dz) / l; if (t < R.t[0] || t > R.t[1]) continue; } }
        if (R.front !== undefined && z < R.front) continue;
        cover[id] = 1; break;
      }
    }
    // blur the coverage mask for clean hems
    for (let pass = 0; pass < 2; pass++) for (const [sx, sy, sz] of [[1, 0, 0], [0, G.nx, 0], [0, 0, G.nx * G.ny]]) {
      const s = sx + sy + sz, tmp = new Float32Array(cover);
      for (let id = s; id < G.n - s; id++) cover[id] = (tmp[id - s] + tmp[id] * 2 + tmp[id + s]) * .25;
    }
    const extras = L.extras || [], subs = L.sub || [], exEv = makeEval(extras), subEv = subs.length ? makeEval(subs.map(p => ({ ...p, op: 'add' }))) : null;
    const exBoxes = extras.map(primBox);
    const F = new Float32Array(G.n), off = (L.offset || .005) + (model.offsetAdd || 0), fold = L.folds || 0, joints = (L.foldAt || []);
    for (let k = 0; k < G.nz; k++) for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
      const id = i + G.nx * (j + G.ny * k), x = G.x0 + i * G.h, y = G.y0 + j * G.h, z = G.z0 + k * G.h;
      let d = body[id] - off; // solid offset shell; the inner cap stays hidden inside the body
      d = max(d, (.5 - cover[id]) * G.h * 3);
      if (extras.length) { let near = false; for (const B of exBoxes) if (boxDist(B, x, y, z, x, y, z) < G.h * 2) { near = true; break; } if (near) d = smin(d, exEv(x, y, z), L.ek ?? .006); }
      if (subEv) d = max(d, -subEv(x, y, z));
      if (fold && d < G.h * 2) {
        let jb = .35; for (const J of joints) { const dx = x - J[0], dy = y - J[1], dz = z - J[2]; jb += exp(-(dx * dx + dy * dy + dz * dz) / (J[3] || .004)); }
        const n1 = vnoise(x * 28, y * 9, z * 28), n2 = vnoise(x * 60 + 7, y * 60, z * 60);
        d -= fold * jb * (sin(y * 150 + n1 * 5 + x * 20) * .6 + n2 * .4);
      }
      F[id] = d;
    }
    const raw = surfaceNets(G, F); if (!raw.idx.length) continue;
    for (let t = 0; t < raw.idx.length; t += 3) { const a = raw.idx[t + 1]; raw.idx[t + 1] = raw.idx[t + 2]; raw.idx[t + 2] = a; } // shells face outward
    const tri = (x, y, z) => trilinear(G, F, x, y, z), nor = finish(G, F, raw, tri, 1);
    const skP = [...skinPrims, ...extras.filter(e => e.bone)];
    const sk = skinWeights(raw.pos, skP, boneIx, null, .02);
    const col = colours(raw.pos, nor, L.color || '#ffffff', L.paint, tri, L.ao ?? .008);
    out.meshes.push({ name: L.name, material: L.material || L.name, pos: raw.pos, nor, idx: raw.idx, col, si: sk.SI, sw: sk.SW, layer: true });
  }
  out.ms = Math.round(performance.now() - t0);
  return out;
}
