/* =====================================================================
   EMBERVEIL — 3D star map: systems, planets, travel, traffic, cockpit
   ===================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const q = s => document.querySelector(s);
const V3 = THREE.Vector3;
let ckPhase = '';
let renderer, scene, camera, composer, bloom, ray, inited = false, active = false, last = 0;
let starfield, streaks, lanes, cockpit = null, cardKey = '', lastSlow = 0;
const sysObj = new Map(), bodyObj = new Map(), shipObj = new Map(), labels = new Map(), npcs = [], ticks = [];
const cam = { tgt: new V3(0, 0, 0), ttgt: new V3(), yaw: .5, tyaw: .5, pitch: .62, tpitch: .62, dist: 1600, tdist: 1300, follow: null };
const ptr = new THREE.Vector2();
const sel = () => UI.spaceSel;

/* ---------------- positions ---------------- */
const sysC = id => { const s = sysById(id); return new V3(s.x * LY, 0, s.z * LY); };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };
function bodyPos(b, out = new V3()) {
  const c = sysC(b.sys);
  if (b.type === 'nebula') return out.copy(c).add(new V3(24, 4, 12));
  const w = b.type === 'belt' ? .002 : .45 / Math.pow(b.orbit, 1.2), a = hash(b.id) * Math.PI * 2 + G.t * w;
  const r = b.type === 'belt' ? b.orbit : b.orbit;
  return out.set(c.x + Math.cos(a) * r, b.type === 'anomaly' ? 3 : 0, c.z + Math.sin(a) * r);
}
const sysTop = id => sysC(id).add(new V3(0, 16, 0));
function wp(p) { return p.b ? bodyPos(bodyById(p.b)).add(new V3(0, (bodyById(p.b).r || 4) * .2 + 2.5, 0)) : sysTop(p.s); }
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function shipPos(s, out = new V3()) {
  if (s.status === 'travel' && s.trip) {
    const L = tripLeg(s); if (!L) return out;
    const a = wp(L.leg.from), b = wp(L.leg.to);
    return out.copy(a).lerp(b, L.leg.warp ? ease(L.f) : smooth(0, 1, L.f));
  }
  const b = bodyById(s.at), p = bodyPos(b, out), k = G.space.ships.indexOf(s), ang = G.t * .08 + k * 1.3, rr = (b.type === 'planet' ? b.r * 2.2 : 9) + (k % 3) * 1.6;
  return p.add(new V3(Math.cos(ang) * rr, 2 + (k % 4) * .7, Math.sin(ang) * rr));
}

/* ---------------- textures ---------------- */
function radialTex(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TX = {};
function hn(i, j, k, s) { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 13.13) * 43758.5453; return v - Math.floor(v); }
function vnoise(x, y, z, s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hn(i, j, k, s), hn(i + 1, j, k, s), u), L(hn(i, j + 1, k, s), hn(i + 1, j + 1, k, s), u), v), L(L(hn(i, j, k + 1, s), hn(i + 1, j, k + 1, s), u), L(hn(i, j + 1, k + 1, s), hn(i + 1, j + 1, k + 1, s), u), v), w);
}
function fbm(x, y, z, s, o = 5) { let a = 0, f = 1, amp = .5, n = 0; for (let i = 0; i < o; i++) { a += amp * vnoise(x * f, y * f, z * f, s + i * 7); n += amp; f *= 2.03; amp *= .5; } return a / n; }
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
function planetTex(b) {
  const W = 320, H = 160, c = document.createElement('canvas'); c.width = W; c.height = H;
  const e = document.createElement('canvas'); e.width = W; e.height = H;
  const cl = document.createElement('canvas'); cl.width = W; cl.height = H;
  const x = c.getContext('2d'), xe = e.getContext('2d'), xc = cl.getContext('2d');
  const img = x.createImageData(W, H), em = xe.createImageData(W, H), ci = xc.createImageData(W, H), s = hash(b.id) * 100;
  const bio = b.biome; let hasEm = false, hasCl = false;
  for (let py = 0; py < H; py++) {
    const lat = (py / H - .5) * Math.PI, cy = Math.sin(lat), cr = Math.cos(lat);
    for (let px = 0; px < W; px++) {
      const lon = px / W * Math.PI * 2, X = Math.cos(lon) * cr, Z = Math.sin(lon) * cr, i = (py * W + px) * 4;
      let col = [0, 0, 0], h, glow = 0;
      const absl = Math.abs(cy);
      if (bio === 'gas') {
        const t = cy * 6 + fbm(X * 2, cy * 2, Z * 2, s, 4) * 2.2, band = .5 + .5 * Math.sin(t * 2.2);
        col = mixc(mixc(hex(0xe9d3a8), hex(0xb7784a), band), hex(0xf6ead0), Math.pow(fbm(X * 6, cy * 14, Z * 6, s + 3, 3), 3) * 1.4);
      } else {
        h = fbm(X * 1.6 + 9, cy * 1.6, Z * 1.6, s);
        if (bio === 'verdant' || bio === 'ocean' || bio === 'jungle') {
          const sea = bio === 'ocean' ? .6 : bio === 'jungle' ? .44 : .52;
          if (h < sea) col = mixc(hex(0x0b2a56), hex(0x2f7fb8), Math.pow(h / sea, 3));
          else { const t = (h - sea) / (1 - sea); col = bio === 'jungle' ? mixc(hex(0x1d5a26), hex(0x3f7a2c), t * 1.5) : mixc(mixc(hex(0x4f8a3c), hex(0x8f8a55), clamp(t * 2.2, 0, 1)), hex(0x8a7866), clamp(t * 2.5 - 1, 0, 1)); if (t < .04) col = hex(0xd8c890); }
          if (absl > .86 - h * .12) col = mixc(col, hex(0xf2f6fb), .92);
          hasCl = true; const cv = fbm(X * 3 + 4, cy * 3.4, Z * 3, s + 50, 4); const ca = clamp((cv - .5) * 3.2, 0, 1) * 255;
          ci.data[i] = ci.data[i + 1] = ci.data[i + 2] = 255; ci.data[i + 3] = ca;
        } else if (bio === 'desert') { const d = .5 + .5 * Math.sin((X * 14 + Z * 9 + h * 8)); col = mixc(mixc(hex(0xa8572c), hex(0xe2b177), h), hex(0xf1d3a0), d * .25); if (absl > .9) col = mixc(col, hex(0xf0e6da), .7); }
        else if (bio === 'ice') { col = mixc(hex(0x9fc4dc), hex(0xf3f8fc), clamp(h * 1.5 - .2, 0, 1)); const cr2 = Math.abs(fbm(X * 4, cy * 4, Z * 4, s + 9, 3) - .5); if (cr2 < .02) col = mixc(col, hex(0x3d7fae), .7); }
        else if (bio === 'volcanic') { col = mixc(hex(0x1c1412), hex(0x4f3a30), h); const r = 1 - Math.abs(fbm(X * 3, cy * 3, Z * 3, s + 21, 4) * 2 - 1); if (r > .9) { glow = (r - .9) * 10; col = mixc(col, hex(0xff6a1a), glow); hasEm = true; } }
      }
      img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
      em.data[i] = 255 * glow; em.data[i + 1] = 110 * glow; em.data[i + 2] = 20 * glow; em.data[i + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0); xe.putImageData(em, 0, 0); xc.putImageData(ci, 0, 0);
  const mk = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return { map: mk(c), em: hasEm ? mk(e) : null, clouds: hasCl ? mk(cl) : null };
}
function cloudTex() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = i / S - .5, dy = j / S - .5, r = Math.hypot(dx, dy) * 2, n = fbm(i / 24, j / 24, 1, 5, 4); const a = clamp((1 - r) * 1.3, 0, 1) * clamp(n * 1.8 - .45, 0, 1); const k = (j * S + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = a * 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------------- builders ---------------- */
const ATM = { verdant: 0x6fb6ff, ocean: 0x5ab0ff, jungle: 0x9fe07a, desert: 0xffb37a, ice: 0xbfe6ff, volcanic: 0xff7a3a, gas: 0xffe2b0 };
function atmosphere(r, col, sys) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { col: { value: new THREE.Color(col) }, star: { value: sysC(sys) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform vec3 col; uniform vec3 star; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = pow(1.-max(dot(vN,vV),0.),2.6); float l = smoothstep(-.35,.5,dot(vN,normalize(star-vW))); gl_FragColor = vec4(col*f*l*1.6, f*l); }',
  });
  return new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 48, 32), m);
}
function buildPlanet(b) {
  const g = new THREE.Group(), tx = planetTex(b);
  const mat = new THREE.MeshStandardMaterial({ map: tx.map, roughness: b.biome === 'ocean' ? .55 : .9, metalness: 0 });
  if (tx.em) { mat.emissiveMap = tx.em; mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 1.6; }
  const sph = new THREE.Mesh(new THREE.SphereGeometry(b.r, 64, 40), mat); sph.rotation.z = .3; g.add(sph);
  ticks.push(dt => sph.rotation.y += dt * .05);
  if (tx.clouds) { const cm = new THREE.Mesh(new THREE.SphereGeometry(b.r * 1.018, 64, 40), new THREE.MeshStandardMaterial({ map: tx.clouds, transparent: true, depthWrite: false, roughness: 1 })); cm.rotation.z = .3; g.add(cm); ticks.push(dt => cm.rotation.y += dt * .07); }
  g.add(atmosphere(b.r, ATM[b.biome] || 0xffffff, b.sys));
  if (b.ring) {
    const inner = b.r * 1.4, outer = b.r * 2.4, rg = new THREE.RingGeometry(inner, outer, 128, 1), uv = rg.attributes.uv, pos = rg.attributes.position;
    for (let i = 0; i < uv.count; i++) { const r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - inner) / (outer - inner), .5); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 4; const x = c.getContext('2d');
    for (let i = 0; i < 256; i++) { const a = (.25 + .6 * Math.abs(Math.sin(i * .21) * Math.sin(i * .053))) * (i < 8 || i > 246 ? .2 : 1); x.fillStyle = `rgba(${230 - i * .2 | 0},${205 - i * .3 | 0},${170 - i * .35 | 0},${a})`; x.fillRect(i, 0, 1, 4); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }));
    ring.rotation.x = -Math.PI / 2 + .35; g.add(ring);
  }
  // orbital station (docking arrives in Phase 3)
  const st = new THREE.Group(), hm = new THREE.MeshStandardMaterial({ color: 0xd9dde6, metalness: .6, roughness: .35 }), lm = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
  st.add(new THREE.Mesh(new THREE.TorusGeometry(.9, .12, 8, 32), hm));
  for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 1.8), hm); sp.rotation.y = i * Math.PI / 4; st.add(sp); }
  st.add(new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .7, 12), hm)); const lt = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), lm); lt.position.y = .45; st.add(lt);
  st.rotation.x = Math.PI / 2; const piv = new THREE.Group(); st.position.x = b.r * 1.9; piv.add(st); piv.rotation.z = .2; g.add(piv);
  ticks.push(dt => { piv.rotation.y += dt * .25; st.rotation.z += dt * .6; });
  return g;
}
function buildBelt(b) {
  const n = b.id === 'ashbelt' ? 900 : 650, geo = new THREE.IcosahedronGeometry(1, 0), mat = new THREE.MeshStandardMaterial({ color: b.id === 'tessarbelt' ? 0xbcd6e6 : 0x9a8f86, roughness: .95, flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), r = mulberry32(hash(b.id) * 1e6 | 0), qq = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, rr = b.orbit + (r() - .5) * (b.orbit * .22), y = (r() - .5) * 3, s = .25 + Math.pow(r(), 3) * 1.6;
    e.set(r() * 6, r() * 6, r() * 6); qq.setFromEuler(e); m.compose(new V3(Math.cos(a) * rr, y, Math.sin(a) * rr), qq, new V3(s, s * (.6 + r() * .6), s)); im.setMatrixAt(i, m);
  }
  const g = new THREE.Group(); g.add(im); ticks.push(dt => g.rotation.y += dt * .004); g.userData.centered = true; return g;
}
function buildNebula(b) {
  const g = new THREE.Group(), t = TX.cloud, r = mulberry32(77), cols = [0xb36bff, 0xff6bb8, 0x5fd0ff, 0x8a5bff];
  for (let i = 0; i < 46; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: cols[i % 4], transparent: true, opacity: .2 + r() * .22, blending: THREE.AdditiveBlending, depthWrite: false }));
    const a = r() * Math.PI * 2, d = r() * 60; sp.position.set(Math.cos(a) * d, (r() - .5) * 26, Math.sin(a) * d); const s = 30 + r() * 60; sp.scale.set(s, s, 1); sp.material.rotation = r() * 6; g.add(sp);
  }
  for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.4 + r() * .8, 0), new THREE.MeshStandardMaterial({ color: 0xe9c6ff, emissive: 0xb36bff, emissiveIntensity: 1.4, roughness: .2 })); c.position.set((r() - .5) * 30, (r() - .5) * 10, (r() - .5) * 30); g.add(c); }
  return g;
}
function buildAnomaly(b) {
  const g = new THREE.Group(), col = b.id === 'horizon' ? 0xff9a3a : 0x7fe8ff, r = mulberry32(hash(b.id) * 1e5 | 0);
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(.5 + r() * 1.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 2.2, roughness: .15, metalness: .3 })); c.position.set((r() - .5) * b.r * 2, (r() - .5) * b.r, (r() - .5) * b.r * 2); c.rotation.set(r() * 6, r() * 6, 0); g.add(c); ticks.push(dt => { c.rotation.y += dt * .4; }); }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .7 })); gl.scale.set(b.r * 5, b.r * 5, 1); g.add(gl);
  return g;
}
function hotColor(hx, k) { const c = new THREE.Color(hx); c.multiplyScalar(k); return c; }
function buildStar(s) {
  const g = new THREE.Group();
  if (s.hole) {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(s.size, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const disk = new THREE.Mesh(new THREE.RingGeometry(s.size * 1.35, s.size * 5.2, 160, 1), new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { time: { value: 0 }, inner: { value: 1.35 / 5.2 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float time; uniform float inner; varying vec2 vP; void main(){ float R = ${(s.size * 5.2).toFixed(2)}; vec2 p = vP / R; float r = length(p); float a = atan(p.y,p.x); float rn = clamp((r-inner)/(1.-inner),0.,1.);
        float sw = .55+.45*sin(a*5.+log(r)*16.-time*1.8) * sin(a*3.-log(r)*9.+time*.7); float b = pow(1.-rn,1.8)*(.5+.6*sw)*smoothstep(0.,.06,rn);
        vec3 c = mix(vec3(1.,.38,.1), vec3(1.,.93,.8), pow(1.-rn,3.)); gl_FragColor = vec4(c*b*2.6, b); }`,
    }));
    disk.rotation.x = -Math.PI / 2 + .28; g.add(disk); ticks.push((dt, t) => disk.material.uniforms.time.value = t);
    const ph = new THREE.Mesh(new THREE.TorusGeometry(s.size * 1.08, s.size * .05, 12, 96), new THREE.MeshBasicMaterial({ color: hotColor(0xffd9a0, 3), toneMapped: false })); ph.rotation.x = Math.PI / 2 - .1; g.add(ph);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: 0xff9a5a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 })); gl.scale.set(s.size * 16, s.size * 16, 1); g.add(gl);
    const pl = new THREE.PointLight(0xffb070, 2.2, 0, 0); g.add(pl);
    return g;
  }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(s.size, 48, 32), new THREE.MeshBasicMaterial({ color: hotColor(s.col, 2.6), toneMapped: false })));
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: s.col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(s.size * 9, s.size * 9, 1); g.add(gl);
  const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: s.col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .14 })); cor.scale.set(s.size * 16, s.size * 16, 1); g.add(cor);
  ticks.push((dt, t) => { const k = 1 + Math.sin(t * 1.7 + s.x) * .03; gl.scale.set(s.size * 9 * k, s.size * 9 * k, 1); });
  if (s.pulsar) {
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { col: { value: new THREE.Color(s.col) } },
      vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 col; varying float vY; void main(){ float a = pow(vY,2.2)*.55; gl_FragColor = vec4(col*a*2.2, a); }' });
    const beams = new THREE.Group();
    for (const d of [1, -1]) { const geo = new THREE.ConeGeometry(5, 170, 32, 1, true); geo.translate(0, -85, 0); const c = new THREE.Mesh(geo, bm); if (d < 0) c.rotation.x = Math.PI; beams.add(c); }
    const axis = new THREE.Group(); axis.rotation.z = .6; axis.add(beams); g.add(axis); ticks.push(dt => beams.rotation.x += dt * 1.6);
  }
  g.add(new THREE.PointLight(s.col, 3, 0, 0));
  return g;
}
function shipMesh(size, own, tint = 0xffffff) {
  const g = new THREE.Group(), s = .9 + size * .55;
  const hull = new THREE.MeshStandardMaterial({ color: own ? 0xe8e2d4 : 0x9aa3b2, metalness: .7, roughness: .35 }), trim = new THREE.MeshStandardMaterial({ color: own ? 0xf2c14e : tint, metalness: .9, roughness: .3, emissive: own ? 0x5a3a00 : 0x000000 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.5, .32, 2), hull); g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.3, .9, 6), hull); nose.rotation.x = Math.PI / 2; nose.position.z = 1.4; g.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.9, .06, .7), trim); wing.position.z = -.35; g.add(wing);
  const br = new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .5), trim); br.position.set(0, .24, .2); g.add(br);
  if (size > 2) { const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, .5, 1.3), hull); w2.position.z = -.2; g.add(w2); }
  const eg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: own ? 0xffc46a : tint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); eg.position.z = -1.15; eg.scale.set(1.4, 1.4, 1); g.add(eg);
  const trail = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.streak, color: own ? 0xffd38a : tint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); trail.center.set(.5, .5); g.add(trail);
  g.userData = { trail, eg }; g.scale.setScalar(s);
  return g;
}

/* ---------------- world ---------------- */
function buildWorld() {
  // background stars + galactic band
  const N = 9000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), r = mulberry32(9);
  for (let i = 0; i < N; i++) {
    let v; if (i < N * .55) { const a = r() * Math.PI * 2, b = (r() + r() + r() - 1.5) * .25; v = new V3(Math.cos(a), b, Math.sin(a)).normalize(); v.applyAxisAngle(new V3(1, 0, .3).normalize(), .9); }
    else v = new V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    v.multiplyScalar(3800); pos.set([v.x, v.y, v.z], i * 3);
    const t = r(), c = t < .2 ? [1, .8, .65] : t < .45 ? [.75, .85, 1] : [1, 1, 1], k = .35 + Math.pow(r(), 3) * 1.2; col.set([c[0] * k, c[1] * k, c[2] * k], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  starfield = new THREE.Group(); starfield.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, depthWrite: false, fog: false })));
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.cloud, color: [0x3a2a6a, 0x1f4a6a, 0x5a2a4a, 0x2a3a6a][i % 4], transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); const a = r() * 6.28; const v = new V3(Math.cos(a), (r() - .5) * .5, Math.sin(a)).normalize().multiplyScalar(3500); v.applyAxisAngle(new V3(1, 0, .3).normalize(), .9); sp.position.copy(v); const s = 900 + r() * 1300; sp.scale.set(s, s * .6, 1); sp.material.rotation = r() * 6; starfield.add(sp); }
  scene.add(starfield);
  // systems and bodies
  for (const s of SYSTEMS) {
    const g = buildStar(s); g.position.copy(sysC(s.id)); scene.add(g);
    const pick = new THREE.Mesh(new THREE.SphereGeometry(Math.max(14, s.size * 3), 12, 8), new THREE.MeshBasicMaterial()); pick.visible = false; pick.userData.pick = { kind: 'sys', id: s.id }; g.add(pick);
    sysObj.set(s.id, { g, pick });
  }
  for (const b of BODIES) {
    const g = b.type === 'planet' ? buildPlanet(b) : b.type === 'belt' ? buildBelt(b) : b.type === 'nebula' ? buildNebula(b) : buildAnomaly(b);
    scene.add(g);
    const pick = new THREE.Mesh(new THREE.SphereGeometry(b.type === 'planet' ? Math.max(b.r * 1.7, 5) : b.type === 'belt' ? 7 : b.r * 1.2, 12, 8), new THREE.MeshBasicMaterial()); pick.visible = false; pick.userData.pick = { kind: 'body', id: b.id }; scene.add(pick);
    let orbit = null;
    if (b.type === 'planet' || b.type === 'anomaly') {
      const pts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; pts.push(new V3(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit)); }
      orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffe39a, transparent: true, opacity: .13, depthWrite: false })); orbit.position.copy(sysC(b.sys)); scene.add(orbit);
    }
    bodyObj.set(b.id, { g, pick, orbit });
  }
  // lanes
  const lp = [], lc = [];
  for (let i = 0; i < SYSTEMS.length; i++) for (let j = i + 1; j < SYSTEMS.length; j++) { const d = sysDist(SYSTEMS[i], SYSTEMS[j]); if (d <= 13.5) { const a = sysTop(SYSTEMS[i].id), b = sysTop(SYSTEMS[j].id); lp.push(a.x, a.y - 16, a.z, b.x, b.y - 16, b.z); lc.push(SYSTEMS[i].id, SYSTEMS[j].id, d); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(lp.length).fill(.4), 3));
  lanes = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false })); lanes.userData.pairs = lc; scene.add(lanes);
  // NPC traffic
  const kinds = [{ n: 'Trader', c: 0xffb04a, s: 1.6 }, { n: 'Prospector', c: 0x7dff9a, s: 1 }, { n: 'Patrol', c: 0x6fb8ff, s: 1.3 }, { n: 'Liner', c: 0xffffff, s: 2.6 }, { n: 'Courier', c: 0xff7ad9, s: .7 }];
  for (let i = 0; i < 30; i++) { const k = kinds[i % kinds.length], m = shipMesh(k.s, false, k.c); scene.add(m); npcs.push({ m, k, from: pick(BODIES).id, to: null, t: 0, dur: 1, legs: null, wait: Math.random() * 20 }); }
  // warp streaks for the cockpit
  const sp2 = new Float32Array(600 * 6), r2 = mulberry32(3);
  for (let i = 0; i < 600; i++) { const a = r2() * 6.28, d = 3 + r2() * 30, z = -r2() * 400; sp2.set([Math.cos(a) * d, Math.sin(a) * d, z, Math.cos(a) * d, Math.sin(a) * d, z - 12 - r2() * 30], i * 6); }
  const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.BufferAttribute(sp2, 3));
  streaks = new THREE.LineSegments(stg, new THREE.LineBasicMaterial({ color: 0xbfe2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); streaks.frustumCulled = false; camera.add(streaks); scene.add(camera);
  scene.add(new THREE.AmbientLight(0x3a4466, 1.1));
}

/* ---------------- NPC traffic ---------------- */
function npcPlan(n) {
  const a = bodyById(n.from); let b = pick(BODIES); if (b.id === a.id) b = pick(BODIES);
  if (a.sys !== b.sys && Math.random() < .45) b = pick(BODIES.filter(x => x.sys === a.sys && x.id !== a.id)) || b;
  const path = route(a.sys, b.sys, 13) || [a.sys];
  const legs = [];
  if (path.length === 1) legs.push({ from: { b: a.id }, to: { b: b.id }, d: 14 + Math.random() * 10, warp: false });
  else { legs.push({ from: { b: a.id }, to: { s: path[0] }, d: 10, warp: false }); for (let i = 1; i < path.length; i++) legs.push({ from: { s: path[i - 1] }, to: { s: path[i] }, d: 10 + sysDist(sysById(path[i - 1]), sysById(path[i])) * 2.2, warp: true }); legs.push({ from: { s: path.at(-1) }, to: { b: b.id }, d: 10, warp: false }); }
  n.to = b.id; n.legs = legs; n.t = 0; n.dur = legs.reduce((s, l) => s + l.d, 0); n.off = new V3((Math.random() - .5) * 8, (Math.random() - .5) * 4 + 3, (Math.random() - .5) * 8);
}
const tmpA = new V3(), tmpB = new V3(), tmpC = new V3();
function npcTick(dt) {
  for (const n of npcs) {
    if (!n.legs) { n.wait -= dt; const p = bodyPos(bodyById(n.from), tmpA).add(new V3(0, 3, 0)); n.m.position.copy(p); n.m.visible = n.wait < 0 ? false : true; if (n.wait <= 0) npcPlan(n); continue; }
    n.t += dt * G.speed * (G.paused ? 0 : 1); let t = n.t, L = null;
    for (const l of n.legs) { if (t <= l.d) { L = l; break; } t -= l.d; }
    if (!L) { n.from = n.to; n.legs = null; n.wait = 6 + Math.random() * 18; continue; }
    n.m.visible = true; const f = clamp(t / L.d, 0, 1), a = wp(L.from).add(n.off), b = wp(L.to).add(n.off);
    const p = tmpB.copy(a).lerp(b, L.warp ? ease(f) : smooth(0, 1, f)); orient(n.m, p, b, L.warp ? Math.sin(f * Math.PI) : 0);
  }
}
function orient(m, p, target, warp) {
  const prev = m.position.clone(); m.position.copy(p);
  const dir = tmpC.copy(target).sub(p); if (dir.lengthSq() > .01) m.lookAt(target);
  const tr = m.userData.trail; tr.material.opacity = warp * .9; const len = 2 + warp * 26; tr.scale.set(len, .55, 1); tr.position.set(0, 0, -len * .5 / m.scale.x - 1);
  tr.material.rotation = 0; tr.visible = warp > .02;
}

/* ---------------- your ships ---------------- */
function syncShips() {
  for (const s of G.space.ships) if (!shipObj.has(s.id)) {
    const m = shipMesh(HULLS[s.hull].size, true); scene.add(m);
    const mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.diamond, color: 0xf2c14e, sizeAttenuation: false, depthTest: false, transparent: true })); mk.scale.set(.018, .018, 1); mk.renderOrder = 5; scene.add(mk);
    shipObj.set(s.id, { m, mk });
  }
  for (const [id, o] of shipObj) if (!shipById(id)) { scene.remove(o.m); scene.remove(o.mk); shipObj.delete(id); labels.get('ship' + id)?.remove(); labels.delete('ship' + id); }
}
function shipTick() {
  for (const s of G.space.ships) {
    const o = shipObj.get(s.id); if (!o) continue;
    const p = shipPos(s, new V3());
    if (s.status === 'travel') { const L = tripLeg(s), tgt = wp(L.leg.to); orient(o.m, p, tgt, L.leg.warp ? Math.sin(L.f * Math.PI) : 0); }
    else { const ahead = shipPos({ ...s }, new V3()); o.m.position.copy(p); const b = bodyPos(bodyById(s.at)); o.m.lookAt(b.x + (p.z - b.z), p.y, b.z - (p.x - b.x)); o.m.userData.trail.visible = false; }
    o.mk.position.copy(p).add(new V3(0, 2.2, 0));
    o.mk.material.color.setHex(s.status === 'mining' ? 0x72e3a6 : s.status === 'travel' ? 0xffe39a : 0xf2c14e);
  }
}

/* ---------------- labels ---------------- */
function label(key, html, cls, data) {
  let el = labels.get(key);
  if (!el) { el = document.createElement('div'); el.className = 'slabel ' + cls; Object.assign(el.dataset, data); q('#spaceLabels').appendChild(el); labels.set(key, el); }
  if (el._h !== html) { el.innerHTML = html; el._h = html; }
  return el;
}
const proj = new V3();
function place(el, p, show) {
  if (!show) { el.style.display = 'none'; return; }
  proj.copy(p).project(camera);
  if (proj.z > 1 || Math.abs(proj.x) > 1.2 || Math.abs(proj.y) > 1.2) { el.style.display = 'none'; return; }
  el.style.display = ''; el.style.transform = `translate(${((proj.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - proj.y) / 2 * innerHeight).toFixed(1)}px)`;
}
function labelTick() {
  const camPos = camera.position, S = sel();
  for (const s of SYSTEMS) {
    const known = G.space.known.includes(s.id), d = sysDist(sysById('aurel'), s);
    const el = label('sys' + s.id, `<b>${known ? s.name : 'Uncharted'}</b><small>${d ? d.toFixed(1) + ' ly' : 'Home'}</small>`, 'sys', { kind: 'sys', id: s.id });
    el.classList.toggle('on', !!S && S.kind === 'sys' && S.id === s.id); el.classList.toggle('unk', !known);
    place(el, sysC(s.id).add(new V3(0, -s.size * 1.6 - 4, 0)), !cockpit && camPos.distanceTo(sysC(s.id)) > 60);
  }
  for (const b of BODIES) {
    const known = G.space.known.includes(b.sys), p = bodyPos(b), d = camPos.distanceTo(p);
    const el = label('b' + b.id, `<b>${b.name}</b><small>${TYPE_NAME[b.type]}${b.mine ? ' · ◈' : ''}${b.danger ? ' · ⚠' + b.danger : ''}</small>`, 'body', { kind: 'body', id: b.id });
    el.classList.toggle('on', !!S && S.kind === 'body' && S.id === b.id);
    place(el, p.add(new V3(0, (b.type === 'planet' ? -b.r : -4) - 3, 0)), known && !cockpit && d < 420);
  }
  for (const s of G.space.ships) {
    const el = label('ship' + s.id, `${s.name}`, 'ship', { kind: 'ship', id: s.id }), o = shipObj.get(s.id);
    if (o) place(el, o.m.position.clone().add(new V3(0, 4, 0)), !cockpit && camPos.distanceTo(o.m.position) < 220);
  }
}

/* ---------------- selection card ---------------- */
function idleShips() { return G.space.ships.filter(s => s.status !== 'travel' && s.status !== 'sortie'); }
function selectThing(kind, id, focus = true) {
  UI.spaceSel = { kind, id }; cardKey = '';
  if (kind === 'body') {
    const b = bodyById(id), idle = idleShips().filter(s => s.at !== id);
    let pickL = b.mine ? idle.filter(s => shipStats(s).cargo > 0) : idle;
    if (!pickL.length) pickL = idle;
    const from = pickL[0] && pickL[0].at; UI.spacePick = new Set(pickL.filter(s => s.at === from).slice(0, b.mine ? 3 : 1).map(s => s.id));
    if (focus) focusOn(G.space.known.includes(b.sys) ? { kind: 'body', id } : { kind: 'sys', id: b.sys });
  } else if (kind === 'sys' && focus) focusOn({ kind: 'sys', id });
  else if (kind === 'ship' && focus) focusOn({ kind: 'ship', id: +id });
}
function cardHTML() {
  const S = sel(); if (!S) return `<div class="h">Star Map</div><div class="mute small mt">${window.Mobile && Mobile.on ? 'Tap a star to visit its system, or a world to send ships there. Drag to turn, pinch to zoom.' : 'Click a star to visit its system, or a world to send ships there. Left-drag to turn, right-drag to pan, scroll to zoom.'}</div>
    <div class="sect">Your Fleet</div>${G.space.ships.length ? G.space.ships.map(s => `<div class="sfrow" data-sa="ship" data-id="${s.id}"><span>${HULLS[s.hull].line === 'war' ? '⟁' : '▣'}</span><span class="grow"><b>${s.name}</b><small>${statusText(s)}</small></span></div>`).join('') : '<div class="mute small">No ships yet. Build one in the Fleet tab.</div>'}`;
  if (S.kind === 'ship') { const s = shipById(S.id); if (!s) return ''; const st = shipStats(s); return `<div class="row sp"><div class="h big">${s.name}</div><button class="btn ghost sm" data-sa="clear">✕</button></div><div class="mute small">${HULLS[s.hull].name} · ${statusText(s)}</div>
    <div class="statgrid">${['hull', 'shield', 'speed', 'cargo', 'fire', 'jump'].map(k => statPill(k, st[k])).join('')}</div>${st.cargo ? `<div class="row small mt"><span class="mute">Hold</span><div class="prog grow"><i style="width:${s.cargo / st.cargo * 100}%"></i></div><span class="mono">${fmt(s.cargo)}/${fmt(st.cargo)}</span></div>` : ''}
    <div class="row mt" style="gap:6px">${s.status === 'travel' ? `<button class="btn sm" data-sa="cockpit" data-id="${s.id}">◉ Cockpit</button>` : ''}${s.at !== 'aurel' && s.status !== 'travel' ? `<button class="btn ghost sm" data-sa="home" data-id="${s.id}">↩ Return Home</button>` : ''}${s.auto ? `<button class="btn ghost sm" data-sa="stopauto" data-id="${s.id}">■ Stop Mining Run</button>` : ''}</div>`; }
  if (S.kind === 'sys') {
    const s = sysById(S.id), known = G.space.known.includes(s.id), d = sysDist(sysById('aurel'), s);
    return `<div class="row sp"><div class="h big">${known ? s.name : 'Uncharted System'}</div><button class="btn ghost sm" data-sa="clear">✕</button></div><div class="mute small">${known ? `Star: ${s.star}` : 'Unknown star'} · ${d.toFixed(1)} ly from Aurel</div>
      <div class="small mt">${known ? s.desc : 'No charts exist. Send any ship to a world here to chart it and claim a discovery bounty.'}</div>
      <div class="sect">Destinations</div>${BODIES.filter(b => b.sys === s.id).map(b => `<div class="sfrow" data-sa="body" data-id="${b.id}"><span>${b.type === 'planet' ? '◍' : b.type === 'belt' ? '∴' : b.type === 'nebula' ? '☁' : '✷'}</span><span class="grow"><b>${known ? b.name : 'Unknown ' + TYPE_NAME[b.type].toLowerCase()}</b><small>${TYPE_NAME[b.type]}${b.mine ? ` · starmetal ×${b.mine}` : ''}${b.danger ? ` · danger ${b.danger}` : ''}</small></span></div>`).join('')}`;
  }
  const b = bodyById(S.id), sy = sysById(b.sys), known = G.space.known.includes(b.sys), here = G.space.ships.filter(s => s.at === b.id && s.status !== 'travel');
  let h = `<div class="row sp"><div class="h big">${known ? b.name : 'Uncharted'}</div><button class="btn ghost sm" data-sa="clear">✕</button></div><div class="mute small">${TYPE_NAME[b.type]} · ${known ? sy.name : 'unknown system'}</div><div class="small mt">${known ? b.desc : 'Uncharted. The first ship to arrive charts the whole system.'}</div>
    <div class="facts"><div><small>Danger</small><b class="${b.danger ? 'warnc' : ''}">${b.danger || 'None'}</b></div><div><small>Starmetal</small><b>${b.mine ? '×' + b.mine : '—'}</b></div><div><small>From home</small><b>${sysDist(sysById('aurel'), sy).toFixed(1)} ly</b></div></div>`;
  if (b.home) h += `<div class="note">⟁ ${CN()} Spaceport orbits here. Ships dock, unload and refit at home.</div>`;
  else if (b.type === 'planet') h += `<div class="note dim">An orbital station circles this world.</div>`;
  if (here.length) h += `<div class="sect">Your ships here</div>` + here.map(s => `<div class="sfrow"><span>${HULLS[s.hull].line === 'war' ? '⟁' : '▣'}</span><span class="grow"><b>${s.name}</b><small>${statusText(s)}${shipStats(s).cargo ? ` · hold ${fmt(s.cargo)}/${fmt(shipStats(s).cargo)}` : ''}</small></span>${b.home ? '' : `<button class="btn ghost sm" data-sa="home" data-id="${s.id}">↩</button>`}</div>`).join('');
  const avail = idleShips().filter(s => s.at !== b.id);
  h += `<div class="sect">Dispatch</div>`;
  if (!avail.length) return h + `<div class="mute small">${G.space.ships.length ? 'All your ships are busy or already here.' : 'No ships yet. Build one in the Fleet tab.'}</div>`;
  h += `<div class="chips">${avail.map(s => `<button class="schip ${UI.spacePick.has(s.id) ? 'on' : ''}" data-sa="pick" data-id="${s.id}" title="${statusText(s)}">${HULLS[s.hull].line === 'war' ? '⟁' : '▣'} ${s.name.replace('ECS ', '')}<small>${HULLS[s.hull].name}${s.at !== 'aurel' ? ' · ' + bodyById(s.at).name : ''}</small></button>`).join('')}</div>`;
  const ps = [...UI.spacePick].map(shipById).filter(s => s && s.status !== 'travel' && s.status !== 'sortie' && s.at !== b.id);
  if (ps.length) {
    const sq = squadStats(ps), plan = planTrip(ps[0].at, b.id, sq.speed, sq.jump, sq.size), g = guard(sq), sameFrom = ps.every(s => s.at === ps[0].at);
    const prob = !sameFrom ? 'Selected ships are in different places.' : !plan ? `No route: needs jumps longer than ${sq.jump} ly.` : (b.danger || 0) > g ? `Escort strength ${g} / ${b.danger} needed.` : '';
    h += `<div class="facts"><div><small>Squad speed</small><b>${fmt(sq.speed)}</b></div><div><small>Jump</small><b>${sq.jump} ly</b></div><div><small>Escort</small><b class="${(b.danger || 0) > g ? 'warnc' : ''}">${g}</b></div><div><small>ETA</small><b>${plan ? fmtT(G.dev.instant ? 1 : plan.total) : '—'}</b></div></div>${plan && plan.hops ? `<div class="note">${plan.ly.toFixed(1)} ly at ${fmt(plan.c)}c · about ${fmtShip(plan.shipHours)} ship time · ${plan.hops} drive charge${plan.hops > 1 ? 's' : ''}</div>` : ''}
      ${plan && plan.hops ? `<div class="mute small">Route: ${plan.path.map(id => G.space.known.includes(id) ? sysById(id).name : '?').join(' → ')} (${plan.hops} jump${plan.hops > 1 ? 's' : ''})</div>` : ''}
      ${prob ? `<div class="warnbox mt">${prob}</div>` : ''}
      <div class="row end mt" style="gap:6px"><button class="btn sm ${b.mine ? 'ghost' : ''}" data-sa="go" ${prob ? 'disabled' : ''}>➤ Set Course</button>${b.mine ? `<button class="btn grn sm" data-sa="mine" ${prob || !ps.some(s => shipStats(s).cargo > 0) ? 'disabled' : ''} title="Mine until full, haul home, repeat">⛏ Mining Run</button>` : ''}</div>`;
  } else h += `<div class="mute small">Pick ships above to plot a course.</div>`;
  return h;
}
function renderCard(force) {
  const el = q('#spaceCard'), h = cardHTML();
  if (force || el._h !== h) { el.innerHTML = h; el._h = h; }
}
function onCard(e) {
  const b = e.target.closest('[data-sa]'); if (!b || b.disabled) return;
  const a = b.dataset.sa, id = b.dataset.id; let err = null;
  if (a === 'clear') UI.spaceSel = null;
  else if (a === 'pick') { const n = +id; UI.spacePick.has(n) ? UI.spacePick.delete(n) : UI.spacePick.add(n); }
  else if (a === 'go' || a === 'mine') { const ids = [...UI.spacePick]; err = sendShips(ids, sel().id, a); if (!err) { notify(a === 'mine' ? `Mining run under way to ${bodyById(sel().id).name}` : `Course set for ${bodyById(sel().id).name}`, 'good'); UI.spacePick.clear(); } }
  else if (a === 'home') { err = recallShips([+id]); if (!err) notify('Heading home to Aurel.'); }
  else if (a === 'stopauto') { const s = shipById(id); if (s) { s.auto = false; notify(`${s.name} will finish this trip and stand down.`); } }
  else if (a === 'body') selectThing('body', id);
  else if (a === 'ship') selectThing('ship', +id);
  else if (a === 'cockpit') enterCockpit(+id);
  if (err) notify(err, 'bad');
  renderCard(true); renderPanel(true);
}

/* ---------------- camera ---------------- */
function followPos(f) {
  if (f.kind === 'sys') return sysC(f.id);
  if (f.kind === 'body') { const b = bodyById(f.id); return b.type === 'belt' ? sysC(b.sys) : bodyPos(b); }
  if (f.kind === 'ship') { const s = shipById(f.id); return s ? shipPos(s) : null; }
  return null;
}
function focusOn(f) {
  cam.follow = f;
  if (f.kind === 'sys') cam.tdist = 260;
  else if (f.kind === 'body') { const b = bodyById(f.id); cam.tdist = b.type === 'planet' ? Math.max(28, b.r * 7) : b.type === 'belt' ? b.orbit * 3.4 : b.type === 'nebula' ? 170 : 60; }
  else if (f.kind === 'ship') cam.tdist = 36;
}
function sectorView() { cam.follow = null; cam.ttgt.set(0, 0, -9.5 * LY); cam.tdist = 1300; cam.tpitch = .75; }
function setPtr(e) { const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera); }
function pickAt(e) {
  setPtr(e); const objs = [];
  for (const [id, o] of bodyObj) if (G.space.known.includes(bodyById(id).sys)) objs.push(o.pick);
  for (const o of sysObj.values()) objs.push(o.pick);
  for (const [id, o] of shipObj) objs.push(o.m);
  const hits = ray.intersectObjects(objs, true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.pick && ![...shipObj.values()].some(s => s.m === o)) o = o.parent; if (!o) continue; if (o.userData.pick) return o.userData.pick; for (const [id, s] of shipObj) if (s.m === o) return { kind: 'ship', id }; }
  return null;
}
let drag = null;
function onDown(e) { q('#space3d').focus(); drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, b: e.button, moved: false }; q('#space3d').setPointerCapture(e.pointerId); }
function onMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
  if (!drag.moved || cockpit) return;
  if (drag.b === 0 && !e.shiftKey) { cam.tyaw -= dx * .005; cam.tpitch = clamp(cam.tpitch + dy * .004, -1.2, 1.45); }
  else { const k = cam.dist * .0016, fx = Math.cos(cam.yaw), fz = -Math.sin(cam.yaw); if (cam.follow) { cam.ttgt.copy(cam.tgt); cam.follow = null; } cam.ttgt.x += (-dx * fx - dy * Math.sin(cam.yaw)) * k; cam.ttgt.z += (-dx * fz - dy * Math.cos(cam.yaw)) * k; }
}
function onUp(e) {
  if (drag && !drag.moved && drag.b === 0 && !cockpit) { const p = pickAt(e); if (p) selectThing(p.kind, p.id, false); else { UI.spaceSel = null; } renderCard(true); }
  drag = null;
}
function onDbl(e) { if (cockpit) return; const p = pickAt(e); if (p) selectThing(p.kind, p.id, true); }
function onWheel(e) { e.preventDefault(); if (cockpit) return; cam.tdist = clamp(cam.tdist * Math.pow(1.0013, e.deltaY), 12, 2600); }
function onKey(e) {
  if (!active || e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { if (cockpit) exitCockpit(); else if (UI.spaceSel) { UI.spaceSel = null; renderCard(true); } }
  else if (k === 'm') exit();
  else if (k === 'h' || k === 'home') { selectThing('body', 'aurel'); renderCard(true); }
  else if (k === 'c') { if (cockpit) exitCockpit(); else { const s = G.space.ships.find(s => s.status === 'travel'); if (s) enterCockpit(s.id); else notify('No ship is under way. Set a course first.', 'bad'); } }
  else if (k === 'g') sectorView();
}

/* ---------------- cockpit ---------------- */
function enterCockpit(id) {
  const s = shipById(id); if (!s || s.status !== 'travel') return notify('That ship is not under way.', 'bad');
  cockpit = id; q('#cockpit').classList.remove('hidden');
  if (window.Avatar && G.captain) { try { Avatar.portrait('cockpit', q('#ckCap')); q('#ckCapName').textContent = G.captain.name; q('.ck-cap').style.display = ''; } catch (e) { console.warn(e); } } else q('.ck-cap').style.display = 'none'; document.body.classList.add('cockpit'); camera.fov = 70; camera.updateProjectionMatrix();
  for (const el of labels.values()) el.style.display = 'none';
}
function exitCockpit() {
  cockpit = null; q('#cockpit').classList.add('hidden'); document.body.classList.remove('cockpit'); camera.fov = 45; camera.updateProjectionMatrix(); streaks.material.opacity = 0;
  const s = shipById(UI.spaceSel && UI.spaceSel.id); focusOn(s ? { kind: 'ship', id: s.id } : cam.follow || { kind: 'body', id: 'aurel' });
}
function cockpitTick(dt, t) {
  const s = shipById(cockpit); if (!s || s.status !== 'travel') { if (s) notify(`${s.name} has arrived at ${bodyById(s.at).name}`, 'good'); exitCockpit(); if (s) selectThing('body', s.at); return; }
  const L = tripLeg(s), o = shipObj.get(s.id), p = o.m.position, tgt = wp(L.leg.to), dir = tgt.clone().sub(p);
  if (dir.lengthSq() < .01) dir.set(0, 0, 1); dir.normalize();
  const eye = p.clone().add(dir.clone().multiplyScalar(2.4 * o.m.scale.x)).add(new V3(0, .5 * o.m.scale.x, 0));
  camera.position.copy(eye); camera.lookAt(eye.clone().add(dir)); o.m.visible = false;
  const w = L.leg.warp ? Math.sin(L.f * Math.PI) : 0;
  const ph = L.leg.warp ? (L.f > .85 ? 'out' : 'warp') : L.leg.spool ? 'spool' : 'sub';
  if (ph !== ckPhase && window.Sound) { if (ph === 'warp') Sound.play('warpIn'); else if (ph === 'out') Sound.play('warpOut'); else if (ph === 'spool') Sound.play('charge'); } ckPhase = ph;
  streaks.material.opacity = w * .9; streaks.position.z = ((t * 260) % 40) - 20; streaks.scale.z = 1 + w * 3;
  camera.fov = 70 + w * 28; camera.updateProjectionMatrix();
  const html = `<div class="ck-l"><small>VESSEL</small><b>${s.name}</b><small>${HULLS[s.hull].name}</small></div>
    <div class="ck-c"><small>${L.leg.warp ? (L.f < .15 ? 'ENTERING WARP' : L.f > .85 ? 'DROPPING OUT' : 'WARP') : L.leg.spool ? 'CHARGING DRIVE' : 'SUBLIGHT'}</small><b>${L.leg.warp ? fmt(Math.round(L.leg.c * Math.min(1, w * 1.6))) + 'c' : L.leg.spool ? Math.round(L.f * 100) + '%' : (L.leg.au || 0).toFixed(1) + ' AU'}</b><div class="prog"><i style="width:${((G.t - s.trip.start) / (s.trip.end - s.trip.start) * 100).toFixed(1)}%"></i></div></div>
    <div class="ck-r"><small>DESTINATION</small><b>${G.space.known.includes(bodyById(s.trip.to).sys) ? bodyById(s.trip.to).name : 'Uncharted'}</b><small>ETA ${fmtT(s.trip.end - G.t)}</small></div>`;
  const hud = q('#ckHud'); if (hud._h !== html) { hud.innerHTML = html; hud._h = html; }
}

/* ---------------- frame ---------------- */
function frame(now) {
  if (!active) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const t = now / 1000;
  syncShips();
  for (const b of BODIES) { const o = bodyObj.get(b.id), known = G.space.known.includes(b.sys); if (b.type === 'belt') { o.g.position.copy(sysC(b.sys)); } else bodyPos(b, o.g.position); if (b.type !== 'belt') o.pick.position.copy(o.g.position); else bodyPos(b, o.pick.position); o.g.visible = known; if (o.orbit) o.orbit.visible = known && !cockpit; }
  for (const f of ticks) f(dt, t);
  npcTick(dt); shipTick();
  for (const o of shipObj.values()) { o.m.visible = true; o.mk.visible = !cockpit; }
  if (cockpit) cockpitTick(dt, t);
  else {
    if (cam.follow) { const p = followPos(cam.follow); if (p) cam.ttgt.copy(p); }
    const k = 1 - Math.exp(-dt * 5);
    cam.tgt.lerp(cam.ttgt, k); cam.yaw += (cam.tyaw - cam.yaw) * k; cam.pitch += (cam.tpitch - cam.pitch) * k; cam.dist += (cam.tdist - cam.dist) * (1 - Math.exp(-dt * 3.2));
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(cam.tgt.x + Math.sin(cam.yaw) * cp * cam.dist, cam.tgt.y + sp * cam.dist, cam.tgt.z + Math.cos(cam.yaw) * cp * cam.dist);
    camera.lookAt(cam.tgt);
  }
  starfield.position.copy(camera.position);
  if (now - lastSlow > 500) { lastSlow = now; renderCard(); laneColors(); }
  labelTick();
  Perf.frame(); Perf.apply(renderer, composer); bloom.enabled = Perf.preset.bloom;
  composer.render();
}
function laneColors() {
  const best = G.space.ships.length ? Math.max(...G.space.ships.map(s => shipStats(s).jump)) : 0, pr = lanes.userData.pairs, c = lanes.geometry.attributes.color;
  for (let i = 0; i < pr.length / 3; i++) { const ok = pr[i * 3 + 2] <= best, known = G.space.known.includes(pr[i * 3]) && G.space.known.includes(pr[i * 3 + 1]); const col = ok ? [1, .8, .35] : known ? [.45, .5, .6] : [.25, .28, .35]; c.setXYZ(i * 2, ...col); c.setXYZ(i * 2 + 1, ...col); }
  c.needsUpdate = true;
}

/* ---------------- lifecycle ---------------- */
function init() {
  const cv = q('#space3d');
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Perf.ratio()); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x02030a);
  camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, .1, 9000);
  ray = new THREE.Raycaster();
  TX.glow = radialTex([[0, 'rgba(255,255,255,1)'], [.15, 'rgba(255,255,255,.55)'], [.45, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  TX.cloud = cloudTex();
  TX.diamond = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); x.rotate(Math.PI / 4); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(-14, -14, 28, 28); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-14, -14, 28, 28); const t = new THREE.CanvasTexture(c); return t; })();
  TX.streak = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 16; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.beginPath(); x.ellipse(64, 8, 64, 6, 0, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
  buildWorld();
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: Perf.mode === 'low' ? 0 : 4 })); composer.addPass(new RenderPass(scene, camera));
  // keep over-bright or invalid pixels out of the bloom: an overflowed half-float value turns the whole frame black
  composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(clamp(c.rgb, 0.0, 12.0), clamp(c.a, 0.0, 1.0)); }' }));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.05, .7, .82); composer.addPass(bloom); composer.addPass(new OutputPass());
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  cv.tabIndex = 0;
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', () => { drag = null; }); cv.addEventListener('dblclick', onDbl);
  cv.addEventListener('wheel', onWheel, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', onKey);
  q('#spaceCard').addEventListener('click', onCard);
  q('#spaceLabels').addEventListener('click', e => { const l = e.target.closest('.slabel'); if (!l) return; selectThing(l.dataset.kind, l.dataset.kind === 'ship' ? +l.dataset.id : l.dataset.id, true); renderCard(true); });
  q('#spaceBar').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    ({ exit, home: () => { selectThing('body', 'aurel'); renderCard(true); }, sector: sectorView, cockpit: () => onKey({ key: 'c', target: document.body }) })[b.dataset.s]();
  });
  q('#ckExit').addEventListener('click', exitCockpit);
  inited = true;
}
function enter(focus) {
  if (active) { if (focus) { selectThing(focus.kind, focus.id); renderCard(true); } return; }
  if (UI.inCity && window.City3D) City3D.exit();
  const fader = q('#fader'); fader.classList.add('on');
  setTimeout(() => {
    if (!inited) init();
    q('#space3d').classList.remove('hidden'); q('#spaceUI').classList.remove('hidden'); document.body.classList.add('inspace');
    active = true; UI.inSpace = true; UI.sel = null; if (window.setTab) setTab('fleet');
    cam.ttgt.copy(sysC('aurel')); cam.tgt.set(0, 0, -9.5 * LY); cam.dist = 2200; cam.yaw = cam.tyaw = .55; cam.pitch = .9; cam.tpitch = .55;
    if (focus) selectThing(focus.kind, focus.id); else { UI.spaceSel = null; focusOn({ kind: 'sys', id: 'aurel' }); }
    renderCard(true);
    last = performance.now(); requestAnimationFrame(frame);
    setTimeout(() => fader.classList.remove('on'), 80); q('#space3d').focus();
  }, 420);
}
function exit() {
  if (!active) return; Perf.reset();
  const fader = q('#fader'); fader.classList.add('on');
  setTimeout(() => {
    if (cockpit) exitCockpit();
    active = false; UI.inSpace = false;
    q('#space3d').classList.add('hidden'); q('#spaceUI').classList.add('hidden'); document.body.classList.remove('inspace');
    if (!window.__noSave) saveGame();
    setTimeout(() => fader.classList.remove('on'), 60);
  }, 420);
}
window.Starmap = { _dbg: () => ({ renderer, composer, scene, camera, bloom, cam }), enter, exit, get active() { return active; }, get cockpit() { return cockpit; }, select: (k, id) => { selectThing(k, id); renderCard(true); }, enterCockpit, exitCockpit, sectorView };
