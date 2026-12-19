/* =====================================================================
   EMBERVEIL — walk-in 3D city with layout editing
   ===================================================================== */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TILE = 2; let GRID = cityGrid(), HALF = GRID * TILE / 2, plaza = null, roadOut = null;   // the grid grows every 10 City Levels
const q = s => document.querySelector(s);
let renderer, scene, camera, composer, bloom, sun, moon, hemi, sky, ground, gridLines, plate, plateEdge, raycaster, wallGroup, outerTrees;
let inited = false, active = false, last = 0, edit = false, sel = null, drag = null, pan = null, orbit = null, placing = null, hoverUid = null;
let builtEra = null, builtSeason = -1, builtWall = -1, tipKey = '', lastSync = 0, buildingId = null;
const groups = new Map(), sig = new Map(), anim = [], smoke = [], walkers = [];
const undoS = [], redoS = [];
const cam = { x: 0, z: 2, tx: 0, tz: 2, yaw: .785, tyaw: .785, pitch: .9, tpitch: .9, dist: 160, tdist: 60 };
const ptr = new THREE.Vector2(), keys = {};

/* ---------------- textures ---------------- */
function canvasTex(size, draw, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(rep, rep); return t;
}
const rnd = mulberry32(777);
const T = {};
function makeTextures() {
  T.grass = canvasTex(512, (x, S) => {
    x.fillStyle = '#c9d6b0'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { const r = 20 + rnd() * 60, g = x.createRadialGradient(rnd() * S, rnd() * S, 0, rnd() * S, rnd() * S, r); x.fillStyle = `rgba(${150 + rnd() * 60},${170 + rnd() * 50},${110 + rnd() * 40},.25)`; x.beginPath(); x.arc(rnd() * S, rnd() * S, r, 0, 7); x.fill(); }
    for (let i = 0; i < 9000; i++) { const px = rnd() * S, py = rnd() * S, l = 140 + rnd() * 115; x.strokeStyle = `rgba(${l * .8 | 0},${l | 0},${l * .62 | 0},.55)`; x.lineWidth = .8 + rnd(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 3, py - 2 - rnd() * 5); x.stroke(); }
  }, 70);
  T.plaza = canvasTex(512, (x, S) => {
    x.fillStyle = '#b9ab90'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 4000; i++) { const l = 150 + rnd() * 70; x.fillStyle = `rgba(${l},${l * .92 | 0},${l * .78 | 0},.35)`; x.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 3, 2 + rnd() * 3); }
    for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(120,150,80,.18)'; x.beginPath(); x.arc(rnd() * S, rnd() * S, 10 + rnd() * 30, 0, 7); x.fill(); }
  }, 6);
  T.cobble = canvasTex(256, (x, S) => {
    x.fillStyle = '#4a4540'; x.fillRect(0, 0, S, S);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const l = 150 + rnd() * 70, ox = (j % 2) * 16;
      x.fillStyle = `rgb(${l},${l * .95 | 0},${l * .86 | 0})`; x.beginPath(); x.roundRect(i * 32 + ox + 2 - 16, j * 32 + 2, 28, 28, 8); x.fill();
      x.fillStyle = `rgb(${l},${l * .95 | 0},${l * .86 | 0})`; x.beginPath(); x.roundRect(i * 32 + ox + 2 + 240, j * 32 + 2, 28, 28, 8); x.fill();
    }
  });
  T.brick = canvasTex(256, (x, S) => {
    x.fillStyle = '#8c8275'; x.fillRect(0, 0, S, S);
    for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { const l = 190 + rnd() * 50; x.fillStyle = `rgb(${l},${l * .95 | 0},${l * .86 | 0})`; x.fillRect(i * 44 + (j % 2) * 22 + 2, j * 21.33 + 2, 40, 18); }
  }, 1);
  T.shingle = canvasTex(256, (x, S) => {
    x.fillStyle = '#6a6a6a'; x.fillRect(0, 0, S, S);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 17; i++) { const l = 175 + rnd() * 70; x.fillStyle = `rgb(${l},${l},${l})`; x.beginPath(); x.roundRect(i * 17 + (j % 2) * 8, j * 16, 15, 18, [0, 0, 6, 6]); x.fill(); }
  }, 1);
  T.field = canvasTex(256, (x, S) => {
    for (let i = 0; i < 32; i++) { const l = i % 2 ? 230 : 160; x.fillStyle = `rgb(${l},${l},${l})`; x.fillRect(0, i * 8, S, 8); }
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * .25})`; x.fillRect(rnd() * S, rnd() * S, 1, 3); }
  }, 1);
  T.soft = canvasTex(64, (x, S) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); });
}

/* ---------------- materials ---------------- */
const M = {};
const std = (o) => new THREE.MeshStandardMaterial(o);
function makeMaterials() {
  M.stone = std({ color: 0xe6dcc6, roughness: .9, map: T.brick });
  M.stoneP = std({ color: 0xd9ccb2, roughness: .95 });
  M.stoneDark = std({ color: 0x8f8574, roughness: .95, map: T.brick });
  M.plaster = std({ color: 0xf1e7d2, roughness: .92 });
  M.timber = std({ color: 0x6b4428, roughness: .85 });
  M.wood = std({ color: 0x8a5a34, roughness: .8 });
  M.woodDark = std({ color: 0x3f2717, roughness: .9 });
  M.roof = std({ color: 0xb5473a, roughness: .7, map: T.shingle });
  M.slate = std({ color: 0x4d5d74, roughness: .6, map: T.shingle });
  M.gold = std({ color: 0xf2c14e, metalness: 1, roughness: .25 });
  M.bronze = std({ color: 0xb8875a, metalness: .85, roughness: .35 });
  M.win = std({ color: 0x2a2018, emissive: 0xffb25a, emissiveIntensity: 0, roughness: .4 });
  M.lamp = std({ color: 0xffe0a0, emissive: 0xffb25a, emissiveIntensity: 0, roughness: .3 });
  M.crystal = std({ color: 0x9fe8ff, emissive: 0x47c8ff, emissiveIntensity: 1.6, roughness: .1, metalness: .2, transparent: true, opacity: .9 });
  M.flame = new THREE.MeshBasicMaterial({ color: 0xffb04a });
  M.water = std({ color: 0x3d94c4, roughness: .08, metalness: .2, transparent: true, opacity: .88 });
  M.leaf = std({ color: 0x4f8f3a, roughness: .85, flatShading: true });
  M.leaf2 = std({ color: 0x6aa548, roughness: .85, flatShading: true });
  M.pine = std({ color: 0x2f6a44, roughness: .85, flatShading: true });
  M.trunk = std({ color: 0x5b3a22, roughness: .9 });
  M.field = std({ color: 0xd9b04a, roughness: .95, map: T.field });
  M.crop = std({ color: 0xe2bd55, roughness: .9 });
  M.hay = std({ color: 0xe0c070, roughness: 1 });
  M.dirt = std({ color: 0x8c6b4a, roughness: 1 });
  M.sand = std({ color: 0xd8c39a, roughness: 1 });
  M.rock = std({ color: 0x9a9890, roughness: .95, flatShading: true });
  M.cobble = std({ color: 0xd8d0c4, roughness: .9, map: T.cobble });
  M.clothR = std({ color: 0xb8323a, roughness: .8, side: THREE.DoubleSide });
  M.clothG = std({ color: 0xf2c14e, roughness: .7, side: THREE.DoubleSide });
  M.hedge = std({ color: 0x3f7a35, roughness: .9, flatShading: true });
  M.flowers = [0xff6b8a, 0xffd166, 0xc084fc, 0xffffff, 0xff8a3d].map(c => std({ color: c, roughness: .7 }));
  M.people = [0x8e3b46, 0x3b6e8e, 0x6e8e3b, 0x8e6e3b, 0x5a4a7a, 0xb08a5a].map(c => std({ color: c, roughness: .85 }));
  M.skin = std({ color: 0xe0b48e, roughness: .8 });
}

/* ---------------- geometry helpers ---------------- */
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
const Bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
const Cy = (rt, rb, h, mat, x = 0, y = 0, z = 0, s = 20) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), mat, x, y + h / 2, z);
const Co = (r, h, mat, x = 0, y = 0, z = 0, s = 20) => mesh(new THREE.ConeGeometry(r, h, s), mat, x, y + h / 2, z);
const Sp = (r, mat, x = 0, y = 0, z = 0, d = 1) => mesh(new THREE.IcosahedronGeometry(r, d), mat, x, y, z);
function Gable(w, h, d, mat, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .25, uv.getY(i) * .25);
  return mesh(g, mat, x, y, z);
}
function windows(g, w, d, y, n, x0 = 0, z0 = 0) {
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n - .5;
    g.add(Bx(.28, .42, .06, M.win, x0 + t * w * .8, y, z0 + d / 2 + .02));
    g.add(Bx(.28, .42, .06, M.win, x0 + t * w * .8, y, z0 - d / 2 - .02));
  }
}
function crenels(g, cx, cz, r, y, n = 10, mat = M.stoneP) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.add(Bx(.26, .3, .26, mat, cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); } }
function tower(g, x, z, r, h, roof = M.roof) {
  g.add(Cy(r * .94, r, h, M.stone, x, 0, z));
  g.add(Cy(r * 1.12, r * 1.12, .22, M.stoneP, x, h, z));
  crenels(g, x, z, r * 1.02, h + .22, 9);
  g.add(Co(r * 1.25, r * 2.3, roof, x, h + .22, z));
  for (let i = 0; i < Math.floor(h / 1.4); i++) g.add(Bx(.2, .34, .06, M.win, x, .8 + i * 1.3, z + r * .96));
}
function flag(g, x, y, z, mat = M.clothG, s = 1) {
  g.add(Cy(.035 * s, .035 * s, 1.6 * s, M.woodDark, x, y, z, 6));
  const cloth = mesh(new THREE.PlaneGeometry(.95 * s, .55 * s, 6, 2), mat, x + .48 * s, y + 1.3 * s, z);
  const base = cloth.geometry.attributes.position.array.slice();
  cloth.userData.tick = (t) => { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; p.setZ(i, Math.sin(t * 4 + bx * 5 + x) * .09 * (bx + .48 * s)); } p.needsUpdate = true; };
  anim.push(cloth); g.add(cloth);
}
function pine(g, x, z, s = 1) { g.add(Cy(.09 * s, .13 * s, .6 * s, M.trunk, x, 0, z, 6)); g.add(Co(.65 * s, 1.5 * s, M.pine, x, .45 * s, z, 7)); g.add(Co(.48 * s, 1.1 * s, M.pine, x, 1.25 * s, z, 7)); }
function oak(g, x, z, s = 1) { g.add(Cy(.12 * s, .18 * s, 1 * s, M.trunk, x, 0, z, 7)); g.add(Sp(.75 * s, M.leaf, x, 1.45 * s, z)); g.add(Sp(.55 * s, M.leaf2, x + .35 * s, 1.85 * s, z - .2 * s)); g.add(Sp(.5 * s, M.leaf, x - .4 * s, 1.7 * s, z + .25 * s)); }
function chimney(g, x, y, z) { g.add(Bx(.35, .9, .35, M.stoneDark, x, y, z)); g.userData.smoke = (g.userData.smoke || []).concat([[x, y + 1, z]]); }

/* ---------------- building builders ---------------- */
function scaffold(w, d, h) {
  const s = new THREE.Group(); s.name = 'scaffold';
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, d / 2], [0, -d / 2]]) s.add(Cy(.05, .05, h, M.wood, x, 0, z, 5));
  for (let y = 1; y < h; y += 1.2) { s.add(Bx(w, .06, .08, M.wood, 0, y, d / 2)); s.add(Bx(w, .06, .08, M.wood, 0, y, -d / 2)); s.add(Bx(.08, .06, d, M.wood, w / 2, y, 0)); s.add(Bx(.08, .06, d, M.wood, -w / 2, y, 0)); }
  return s;
}
const Lh = L => L <= 25 ? L : 25 + (L - 25) * .25; // heights keep growing past 25, gently
const BUILD = {
  keep(L) {
    const g = new THREE.Group(), s = 1 + Math.min(.4, Math.sqrt(L) * .04);
    g.add(Bx(7.6, .45, 7.6, M.stoneDark));
    for (const [x, z, w, d] of [[0, -3.3, 6.6, .5], [-3.3, 0, .5, 6.6], [3.3, 0, .5, 6.6], [-2.15, 3.3, 2.3, .5], [2.15, 3.3, 2.3, .5]]) {
      g.add(Bx(w, 1.5, d, M.stone, x, .45, z));
      const n = Math.round(Math.max(w, d) / .55); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; g.add(Bx(.24, .3, .24, M.stoneP, x + (w > d ? t * w : 0), 1.95, z + (d > w ? t * d : 0))); }
    }
    g.add(Bx(2, 2.1, .7, M.stone, 0, .45, 3.3)); g.add(Bx(1.1, 1.3, .75, M.woodDark, 0, .45, 3.32));
    const hh = 2.4 * s; g.add(Bx(4.2, hh, 3.4, M.plaster, 0, .45, -.5)); windows(g, 4.2, 3.4, .45 + hh * .45, 4, 0, -.5);
    g.add(Gable(4.6, 1.6, 3.8, M.roof, 0, .45 + hh, -.5));
    const th = 4.8 + Math.min(L, 25) * .17 + Math.max(0, L - 25) * .05; tower(g, 0, -.9, 1.1, th + .45, M.roof);
    g.add(Sp(.22, M.gold, 0, th + .45 + .22 + 2.6, -.9)); flag(g, 0, th + 3.1, -.9, M.clothG, 1.1);
    for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) tower(g, x, z, .62, 2.6 + Math.min(L, 40) * .06);
    if (L >= 6) { tower(g, -2.1, -2.3, .5, 3.6 + Math.min(L, 40) * .08, M.slate); tower(g, 2.1, -2.3, .5, 3.6 + Math.min(L, 40) * .08, M.slate); }
    if (L >= 12) { const d = mesh(new THREE.SphereGeometry(1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, 0, .45 + hh + 1.2, 1.1); g.add(d); }
    flag(g, -3.3, 3.2 + Lh(L) * .06 + 1.6, 3.3, M.clothR, .8); flag(g, 3.3, 3.2 + Lh(L) * .06 + 1.6, 3.3, M.clothR, .8);
    g.userData.h = th + 4; return g;
  },
  farm(L) {
    const g = new THREE.Group();
    const f = mesh(new THREE.BoxGeometry(4.8, .12, 5.4), M.field, -1.3, .06, 0); f.material = M.field; g.add(f);
    const rows = 7 + Math.min(L, 10);
    for (let i = 0; i < rows; i++) { const z = -2.4 + i * (4.8 / (rows - 1)); g.add(Bx(4.4, .22 + Math.min(L, 20) * .006, .18, M.crop, -1.3, .12, z)); }
    g.add(Bx(2.1, 1.4, 2.2, M.plaster, 2.6, 0, 1.3)); g.add(Gable(2.5, 1.1, 2.5, M.roof, 2.6, 1.4, 1.3));
    windows(g, 2.1, 2.2, .7, 2, 2.6, 1.3); chimney(g, 3.1, 1.6, 1.8);
    // windmill
    const wy = 3.4 + Lh(L) * .05;
    g.add(Cy(.45, .75, wy, M.plaster, 2.6, 0, -1.6, 12)); g.add(Co(.6, .9, M.roof, 2.6, wy, -1.6, 12));
    const hub = new THREE.Group(); hub.position.set(2.6, wy - .3, -.95);
    for (let i = 0; i < 4; i++) { const b = Bx(.28, 2.2, .04, M.wood, 0, 0, 0); b.geometry.translate(0, 0, 0); const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; b.position.y = 1.1; arm.add(b); hub.add(arm); }
    hub.add(Sp(.14, M.woodDark));
    hub.userData.tick = (t, dt) => { hub.rotation.z -= dt * 1.2; }; anim.push(hub); g.add(hub);
    for (const [x, z] of [[1.4, -2.4], [.9, -1.9]]) g.add(Sp(.38, M.hay, x, .3, z));
    g.userData.h = wy + 1.6; return g;
  },
  mill(L) {
    const g = new THREE.Group();
    g.add(Bx(5.6, .1, 5.6, M.dirt));
    g.add(Bx(3.2, 1.6 + Lh(L) * .03, 2.4, M.timber, -.6, 0, -.8)); g.add(Gable(3.6, 1.2, 2.8, M.roof, -.6, 1.6 + Lh(L) * .03, -.8));
    g.add(Bx(3.3, .12, 2.5, M.wood, -.6, .9, -.8)); windows(g, 3.2, 2.4, 1, 3, -.6, -.8); chimney(g, -1.6, 1.9, -1.3);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const lg = Cy(.22, .22, 2.2, M.wood, 1.6, 0, 0, 10); lg.rotation.x = Math.PI / 2; lg.position.set(.9 + i * .46 + r * .23, .22 + r * .4, 1.6); g.add(lg); }
    pine(g, -2.2, 1.8, 1.1); pine(g, -1.2, 2.3, .9); pine(g, 2.3, -2.1, 1.2);
    g.add(Bx(.8, .6, .8, M.wood, 2.2, 0, -.6));
    g.userData.h = 4; return g;
  },
  quarry(L) {
    const g = new THREE.Group();
    g.add(Cy(2.8, 2.9, .1, M.dirt, 0, 0, 0, 24));
    const n = 7 + Math.min(L, 12);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = 1.6 + (i % 3) * .4, s = .45 + (i % 4) * .18; const rk = Sp(s, M.rock, Math.cos(a) * r, s * .6, Math.sin(a) * r, 0); rk.rotation.set(i, i * 2, 0); g.add(rk); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(Bx(.6, .45, .6, M.stoneP, -.6 + i * .65, j * .45, .2));
    g.add(Cy(.08, .08, 3.2, M.wood, .9, 0, -.9, 6)); const beam = Bx(2.2, .1, .1, M.wood, 1.6, 3.1, -.9); g.add(beam);
    g.add(Cy(.015, .015, 1.4, M.woodDark, 2.5, 1.75, -.9, 4)); g.add(Bx(.4, .3, .4, M.stoneP, 2.5, 1.45, -.9));
    g.userData.h = 4.2; return g;
  },
  mint(L) {
    const g = new THREE.Group();
    g.add(Bx(3.7, .3, 3.7, M.stoneP)); g.add(Bx(3.3, .25, 3.3, M.stoneP, 0, .3, 0));
    const ch = 1.8 + Lh(L) * .03;
    for (const [x, z] of [[-1.3, -1.3], [0, -1.3], [1.3, -1.3], [-1.3, 1.3], [0, 1.3], [1.3, 1.3], [-1.3, 0], [1.3, 0]]) g.add(Cy(.16, .18, ch, M.plaster, x, .55, z, 12));
    g.add(Bx(2.1, ch, 2.1, M.stoneP, 0, .55, 0));
    g.add(Bx(3.4, .25, 3.4, M.stoneP, 0, .55 + ch, 0));
    g.add(mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, 0, .8 + ch, 0));
    g.add(Sp(.16, M.gold, 0, 1.95 + ch, 0));
    for (let i = 0; i < 5; i++) g.add(Cy(.18, .18, .05, M.gold, 1.4, .3 + i * .05, 1.55, 14));
    g.userData.h = ch + 3; return g;
  },
  barracks(L) {
    const g = new THREE.Group();
    g.add(Bx(7.6, .08, 5.6, M.sand, 0, 0, 0));
    const hh = 1.9 + Lh(L) * .03; g.add(Bx(5.2, hh, 2.4, M.stone, -.9, 0, -1.4)); g.add(Gable(5.6, 1.3, 2.8, M.slate, -.9, hh, -1.4));
    g.children[g.children.length - 1].rotation.y = 0; windows(g, 5.2, 2.4, hh * .5, 5, -.9, -1.4); chimney(g, -2.7, hh + .4, -1.8);
    for (let i = 0; i < 3; i++) { const x = .4 + i * 1.1, z = 1.4; g.add(Cy(.05, .05, 1.2, M.woodDark, x, 0, z, 6)); g.add(Cy(.22, .22, .5, M.hay, x, .6, z, 10)); g.add(Sp(.16, M.hay, x, 1.3, z)); }
    g.add(Bx(1.2, .9, .12, M.wood, -2.6, 0, 1.6)); for (let i = 0; i < 4; i++) g.add(Cy(.025, .025, 1.3, M.stoneDark, -3 + i * .26, 0, 1.68, 4));
    flag(g, 3.2, 0, -2.2, M.clothR); flag(g, 3.2, 0, -.6, M.clothR);
    g.userData.h = hh + 2.6; return g;
  },
  academy(L) {
    const g = new THREE.Group();
    if (L === 0) return plot(5.6, 5.6);
    g.add(Bx(5.4, .3, 5.4, M.stoneP));
    g.add(Bx(4, 1.8, 3, M.plaster, -.4, .3, .4)); windows(g, 4, 3, 1.1, 3, -.4, .4); g.add(Gable(4.4, 1.1, 3.4, M.slate, -.4, 2.1, .4));
    const th = 3.6 + Lh(L) * .14; tower(g, 1.4, -1.3, 1.05, th, M.slate);
    const cr = mesh(new THREE.OctahedronGeometry(.42, 0), M.crystal, 1.4, th + 3.4, -1.3); cr.castShadow = false;
    cr.userData.tick = (t) => { cr.rotation.y = t * .8; cr.position.y = th + 3.4 + Math.sin(t * 1.6) * .15; }; anim.push(cr); g.add(cr);
    const tel = Cy(.12, .16, 1.5, M.bronze, -1.6, 2.6, -1.3, 10); tel.rotation.z = .7; g.add(tel);
    g.userData.h = th + 4.2; return g;
  },
  watchtower(L) {
    const g = new THREE.Group();
    if (L === 0) return plot(3.6, 3.6);
    g.add(Bx(3.4, .3, 3.4, M.stoneDark));
    const th = 6 + Lh(L) * .22; g.add(Cy(.75, 1.05, th, M.stone, 0, .3, 0, 16));
    g.add(Bx(2.1, .25, 2.1, M.stoneP, 0, th + .3, 0)); crenels(g, 0, 0, 1, th + .55, 12);
    for (const [x, z] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) g.add(Cy(.06, .06, 1.2, M.woodDark, x, th + .55, z, 6));
    const rf = Co(1.4, 1.3, M.roof, 0, th + 1.75, 0, 4); rf.rotation.y = Math.PI / 4; g.add(rf);
    const fl = Sp(.28, M.flame, 0, th + 1, 0); fl.castShadow = false;
    fl.userData.tick = (t) => { const s = 1 + Math.sin(t * 13) * .12 + Math.sin(t * 7) * .08; fl.scale.set(s, s * 1.2, s); }; anim.push(fl); g.add(fl);
    g.userData.beacon = [0, th + 1, 0];
    for (let i = 0; i < 4; i++) g.add(Bx(.22, .4, .06, M.win, 0, 1.4 + i * 1.3, .9 - i * .03));
    g.userData.h = th + 3.4; return g;
  },
};
BUILD.infirmary = function (L) {
  if (L === 0) return plot(5.6, 5.6);
  const g = new THREE.Group();
  g.add(Bx(5.4, .3, 5.4, M.stoneP));
  // long white hall with a red-tiled roof
  g.add(Bx(4.6, 1.7, 2.6, M.plaster, 0, .3, -.6)); windows(g, 4.6, 2.6, 1, 4, 0, -.6); g.add(Gable(5, 1, 3, M.roof, 0, 2, -.6));
  // a wing that grows with level
  const wing = 1.2 + Math.min(1.4, Lh(L) * .05); g.add(Bx(1.8, wing, 1.8, M.plaster, -1.3, .3, 1.4)); g.add(Gable(2.1, .7, 2.1, M.roof, -1.3, .3 + wing, 1.4));
  // red-cross banner over the door, herb garden, lit lanterns
  const cr = new THREE.Group(); cr.add(Bx(.9, .9, .06, M.plaster, 0, 0, 0)); cr.add(Bx(.6, .18, .08, M.clothR, 0, .36, 0)); cr.add(Bx(.18, .6, .08, M.clothR, 0, .21, 0)); cr.position.set(.9, 1.15, .72); g.add(cr);
  for (let i = 0; i < 4; i++) g.add(Bx(.5, .25, .5, M.woodDark || M.stoneP, .9 + (i % 2) * .7, .3, 1.5 + (i >> 1) * .7));
  for (const x of [-2.4, 2.4]) { g.add(Cy(.05, .05, 1.2, M.woodDark || M.stoneP, x, .3, .9, 6)); const l = Sp(.14, M.lamp, x, 1.55, .9); l.castShadow = false; g.add(l); }
  g.userData.h = 4; return g;
};
// Royal Vault: a squat strongroom under a dome, gilded door, iron bands; cracks and scaffolding when breached
BUILD.vault = function (L) {
  if (L === 0) return plot(5.6, 5.6);
  const g = new THREE.Group(), iron = std({ color: 0x3a3d44, metalness: .8, roughness: .45 }), h = 1.8 + Math.min(1.6, Lh(L) * .06);
  g.add(Bx(5.4, .3, 5.4, M.stoneDark));
  g.add(Bx(4.4, h, 4.4, M.stone, 0, .3, 0));
  for (const y of [.3 + h * .35, .3 + h * .75]) g.add(Bx(4.5, .14, 4.5, iron, 0, y, 0));          // iron bands
  const dome = mesh(new THREE.SphereGeometry(1.9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), L >= 40 ? M.gold : M.roof, 0, .3 + h, 0); g.add(dome);
  g.add(Cy(.18, .18, .8, M.gold, 0, .3 + h + 1.8, 0, 8)); g.add(Sp(.22, M.gold, 0, .3 + h + 2.7, 0));
  g.add(Bx(1.3, 1.5, .12, M.gold, 0, .3, 2.23)); const wheel = Cy(.22, .22, .1, iron, 0, .95, 2.3, 16); wheel.rotation.x = Math.PI / 2; g.add(wheel);   // the great door and its wheel
  for (const x of [-1.6, 1.6]) { g.add(Cy(.32, .36, h + .3, M.stone, x, .3, 2.1, 10)); const l = Sp(.14, M.lamp, x, .3 + h + .55, 2.1); l.castShadow = false; g.add(l); }
  if (G.vault && G.vault.breached) { const crack = Bx(.12, h * .7, .05, iron, .9, .5, 2.22); crack.rotation.z = .5; g.add(crack); g.add(scaffold(4.6, 4.6, h)); }
  g.userData.h = h + 3.2; return g;
};
BUILD.spaceport = function (L) {
  if (L === 0) return plot(9.4, 9.4);
  const g = new THREE.Group(), metal = std({ color: 0xdfe3ea, metalness: .7, roughness: .3 }), glass = std({ color: 0x9fd8ff, emissive: 0x3aa8ff, emissiveIntensity: .6, roughness: .1, metalness: .3, transparent: true, opacity: .85 });
  g.add(Bx(9.6, .3, 9.6, M.stoneDark));
  g.add(Cy(3.5, 3.7, .22, M.stoneP, .8, .3, .8, 40));
  const ring = mesh(new THREE.TorusGeometry(2.9, .07, 8, 48), M.gold, .8, .55, .8); ring.rotation.x = Math.PI / 2; g.add(ring);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(Sp(.09, M.lamp, .8 + Math.cos(a) * 3.35, .6, .8 + Math.sin(a) * 3.35, 0)); }
  // control tower
  const th = 4 + Lh(L) * .14; g.add(Cy(.45, .6, th, metal, -3.6, .3, -3.6, 14)); g.add(Cy(1, .8, .9, glass, -3.6, .3 + th, -3.6, 16)); g.add(Co(1.05, .5, metal, -3.6, 1.2 + th, -3.6, 16));
  const bc = Sp(.12, M.flame, -3.6, 1.85 + th, -3.6); bc.castShadow = false; bc.userData.tick = t => { bc.visible = Math.sin(t * 4) > 0; }; anim.push(bc); g.add(bc);
  // hangar
  const hg = mesh(new THREE.CylinderGeometry(1.6, 1.6, 4.2, 24, 1, false, 0, Math.PI), metal, 3.3, .3, -2.8); hg.rotation.z = Math.PI / 2; hg.rotation.y = Math.PI / 2; g.add(hg);
  g.add(Bx(.1, 1.5, 3.2, M.woodDark, 3.3, .3, -.66));
  // ship on the pad, grows with level
  const s = .7 + Math.min(1.25, Math.sqrt(L) * .125), ship = new THREE.Group();
  ship.add(Bx(.7 * s, .45 * s, 2.6 * s, metal, 0, 0, 0)); const nose = mesh(new THREE.ConeGeometry(.42 * s, 1.2 * s, 6), metal, 0, .22 * s, 1.9 * s); nose.rotation.x = Math.PI / 2; ship.add(nose);
  ship.add(Bx(2.8 * s, .08 * s, .9 * s, M.gold, 0, .18 * s, -.4 * s)); ship.add(Bx(.4 * s, .3 * s, .7 * s, glass, 0, .45 * s, .5 * s));
  const eng = Sp(.18 * s, M.lamp, 0, .22 * s, -1.35 * s, 0); ship.add(eng);
  ship.position.set(.8, .55, .8); ship.rotation.y = .6;
  ship.userData.tick = t => { ship.position.y = .55 + Math.sin(t * 1.3) * .04; }; anim.push(ship); g.add(ship);
  for (const [x, z] of [[-3.8, 3.8], [3.8, 3.8]]) { g.add(Bx(.8, .8, .8, M.wood, x, .3, z)); g.add(Bx(.6, .6, .6, M.wood, x + .2, 1.1, z - .1)); }
  g.userData.lamp = [0, 1, 0]; g.userData.h = th + 2.4; return g;
};
function plot(w, d) {
  const g = new THREE.Group();
  g.add(Bx(w, .18, d, M.stoneP)); g.add(scaffold(w * .7, d * .7, 2.4));
  for (let i = 0; i < 3; i++) g.add(Bx(.5, .3, .5, M.stoneP, -w * .3 + i * .55, .18, d * .3));
  g.userData.h = 3.2; g.userData.plot = true; return g;
}
/* ---------- buildings that open with City Level (districts.js) ---------- */
// one small helper per idea: a plinth, a hall with a gable roof, and the detail that says what the building is
const DW = { '3,3': [5.6, 5.6], '4,3': [7.6, 5.6], '4,4': [7.6, 7.6] };
function dSize(id) { const f = (typeof CITY_FOOT !== 'undefined' && CITY_FOOT[id]) || [3, 3]; return DW[f.join(',')] || [f[0] * 1.9, f[1] * 1.9]; }
function dHall(g, w, h, d, wall, roof, x = 0, z = 0) { g.add(Bx(w, h, d, wall, x, .3, z)); windows(g, w, d, .3 + h * .5, Math.max(2, Math.round(w)), x, z); g.add(Gable(w + .3, h * .55, d + .3, roof, x, .3 + h, z)); }
const DBUILD = {
  market(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .25, D, M.cobble));
    const n = 2 + Math.min(4, Math.floor(Lh(L) / 6)); for (let i = 0; i < n; i++) { const x = -W / 2 + 1 + (i % 3) * (W - 2) / 2, z = i < 3 ? -1.2 : 1.2;
      for (const [dx, dz] of [[-.6, -.5], [.6, -.5], [-.6, .5], [.6, .5]]) g.add(Cy(.05, .05, 1.3, M.woodDark, x + dx, .25, z + dz, 6));
      const aw = Bx(1.5, .1, 1.3, i % 2 ? M.clothR : M.clothG, x, 1.55, z); aw.rotation.z = .08; g.add(aw); g.add(Bx(1.1, .5, .8, M.wood, x, .25, z)); }
    g.add(Cy(.1, .1, 2.4, M.bronze, 0, .25, 0, 8)); g.add(Bx(1.4, .08, .08, M.bronze, 0, 2.5, 0)); g.userData.h = 3.2; return g; },
  stables(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .25, D, M.dirt)); dHall(g, W * .7, 1.6, D * .45, M.timber, M.roof, -W * .1, -D * .22);
    for (let i = 0; i < 4; i++) g.add(Bx(.08, .7, D * .4, M.woodDark, -W / 2 + .4 + i * (W - .8) / 3, .25, D * .22)); g.add(Bx(W - .6, .08, .08, M.woodDark, 0, .75, D * .42));
    for (let i = 0; i < 2 + (L >= 40); i++) { const hs = new THREE.Group(); hs.add(Bx(.9, .45, .3, M.woodDark, 0, .55, 0)); hs.add(Bx(.25, .45, .22, M.woodDark, .45, .85, 0)); for (const x of [-.35, .3]) hs.add(Cy(.05, .05, .55, M.woodDark, x, 0, 0, 5)); hs.position.set(-1.5 + i * 1.5, .25, D * .2); hs.rotation.y = i * .9; g.add(hs); }
    g.userData.h = 3; return g; },
  range(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .2, D, M.field)); dHall(g, 2.2, 1.3, 1.8, M.timber, M.roof, -W / 2 + 1.4, 0);
    for (let i = 0; i < 3; i++) { const t = Cy(.42, .42, .1, M.hay, W / 2 - 1, .9, -1.5 + i * 1.5, 16); t.rotation.z = Math.PI / 2; g.add(t); const c = Cy(.2, .2, .12, M.clothR, W / 2 - 1.05, .9, -1.5 + i * 1.5, 12); c.rotation.z = Math.PI / 2; g.add(c); g.add(Cy(.05, .05, .7, M.woodDark, W / 2 - 1, .2, -1.5 + i * 1.5, 5)); }
    for (let i = 0; i < 3; i++) g.add(Bx(W - 3.6, .02, .05, M.hedge, .6, .21, -1.5 + i * 1.5)); flag(g, -W / 2 + .4, 1.8, D / 2 - .4, M.clothG, .8); g.userData.h = 3; return g; },
  guild(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .3, D, M.stoneP)); const h = 2 + Math.min(1.6, Lh(L) * .06); dHall(g, W * .75, h, D * .6, M.stone, M.slate, 0, -.4);
    g.add(Cy(.08, .1, h + 2.4, M.woodDark, W * .38, .3, D * .3, 6)); const jib = Bx(2.2, .1, .1, M.woodDark, W * .38 - 1, h + 2.6, D * .3); g.add(jib); g.add(Bx(.4, .4, .4, M.stone, W * .38 - 1.9, h + 1.2, D * .3));
    for (let i = 0; i < 3; i++) g.add(Bx(.6, .4, .6, M.stoneP, -W / 2 + .6 + i * .7, .3, D / 2 - .5)); g.userData.h = h + 3; return g; },
  tavern(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .25, D, M.cobble)); dHall(g, W * .8, 1.5, D * .55, M.plaster, M.roof, 0, -.5); g.add(Bx(W * .5, 1.1, D * .4, M.timber, -W * .15, 1.8, -.5)); g.add(Gable(W * .55, .6, D * .45, M.roof, -W * .15, 2.9, -.5));
    const sg = Bx(.6, .45, .06, M.gold, W * .3, 1.4, D * .05); g.add(sg); g.add(Bx(.06, .06, .5, M.woodDark, W * .3, 1.75, -.1));
    for (const x of [-1.2, .4]) { g.add(Bx(.9, .06, .5, M.wood, x, .65, D / 2 - .6)); g.add(Cy(.18, .18, .4, M.wood, x + .6, .25, D / 2 - .6, 8)); } const l = Sp(.14, M.lamp, -W * .4, 1.6, D * .05); l.castShadow = false; g.add(l); g.userData.h = 3.6; return g; },
  workshop(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .25, D, M.dirt)); dHall(g, W * .5, 2, D * .7, M.timber, M.roof, -W * .22, 0);
    const tb = new THREE.Group(); tb.add(Bx(1.6, .25, 1, M.woodDark, 0, .3, 0)); for (const s of [-1, 1]) { const a = Bx(.12, 2.2, .12, M.woodDark, 0, .4, s * .4); a.rotation.x = s * .25; tb.add(a); } const arm = Bx(.1, .1, 3, M.wood, 0, 2.4, 0); arm.rotation.x = -.5; tb.add(arm); tb.add(Bx(.5, .5, .5, M.stone, 0, 1.3, -1.2)); tb.position.set(W * .25, .25, 0); tb.rotation.y = .4; g.add(tb);
    for (let i = 0; i < 3; i++) { const lg = Cy(.15, .15, 2, M.trunk, W * .25 - .6 + i * .35, .45, D / 2 - .5, 8); lg.rotation.z = Math.PI / 2; g.add(lg); } g.userData.h = 4; return g; },
  temple(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .4, D, M.stoneP)); g.add(Bx(W - .8, .3, D - .8, M.stoneP, 0, .4, 0)); const h = 2.2 + Math.min(1.4, Lh(L) * .05);
    for (let i = 0; i < 6; i++) for (const z of [-1, 1]) g.add(Cy(.18, .2, h, M.plaster, -W / 2 + .9 + i * (W - 1.8) / 5, .7, z * (D / 2 - .9), 10));
    g.add(Bx(W - 1.2, .3, D - 1.2, M.stoneP, 0, .7 + h, 0)); g.add(Gable(W - 1.2, .9, D - 1.2, M.gold, 0, 1 + h, 0)); g.add(Cy(.5, .6, .5, M.bronze, 0, .7, 0, 12));
    const fl = Sp(.35, M.flame, 0, 1.5, 0); fl.castShadow = false; fl.userData.tick = t => { const s = 1 + Math.sin(t * 11) * .15; fl.scale.set(s, s * 1.3, s); }; anim.push(fl); g.add(fl); g.userData.h = h + 2.4; return g; },
  observatory(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .3, D, M.stoneP)); const th = 3 + Lh(L) * .1; g.add(Cy(1.5, 1.7, th, M.stone, 0, .3, 0, 20));
    const dome = mesh(new THREE.SphereGeometry(1.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.bronze, 0, .3 + th, 0); g.add(dome); g.add(Bx(.4, 1.6, .2, M.stoneDark, 0, .3 + th, 1.35));
    const tel = Cy(.18, .26, 2.2, M.bronze, 0, .3 + th + .8, .6, 10); tel.rotation.x = -.9; g.add(tel); dome.userData.tick = t => { dome.rotation.y = t * .1; }; anim.push(dome); g.userData.h = th + 2.6; return g; },
  caravan(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .25, D, M.sand)); for (const [w, d, x, z] of [[W, .5, 0, -D / 2 + .25], [W, .5, 0, D / 2 - .25], [.5, D, -W / 2 + .25, 0], [.5, D, W / 2 - .25, 0]]) if (z !== D / 2 - .25) g.add(Bx(w, 1.6, d, M.plaster, x, .25, z)); else { g.add(Bx(W * .35, 1.6, d, M.plaster, -W * .32, .25, z)); g.add(Bx(W * .35, 1.6, d, M.plaster, W * .32, .25, z)); }
    g.add(Bx(W * .3, .3, .6, M.plaster, 0, 1.6, D / 2 - .25)); g.add(Cy(.6, .6, .5, M.stone, 0, .25, 0, 14)); const wt = Cy(.5, .5, .1, M.water, 0, .7, 0, 14); wt.castShadow = false; g.add(wt);
    for (const [x, z, c] of [[-2, -1.6, M.clothR], [2, -1.6, M.clothG], [-2, 1.4, M.clothG]]) g.add(Co(.9, 1.2, c, x, .25, z, 4)); g.userData.h = 2.6; return g; },
  foundry(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .3, D, M.stoneDark)); dHall(g, W * .75, 1.8, D * .6, M.stone, M.slate, -.2, -.4);
    for (const x of [-1, 1.2]) { g.add(Cy(.35, .45, 3.4 + Math.min(2, Lh(L) * .08), M.stoneDark, x, .3, -1.4, 10)); const sm = Sp(.3, M.flame, x, 3.9 + Math.min(2, Lh(L) * .08), -1.4); sm.castShadow = false; sm.userData.tick = t => { sm.scale.setScalar(.8 + Math.sin(t * 9 + x) * .2); }; anim.push(sm); g.add(sm); }
    g.add(Bx(.9, .5, .6, M.stoneDark, 1.6, .3, D / 2 - .7)); const glow = Bx(.5, .2, .4, M.flame, 1.6, .8, D / 2 - .7); glow.castShadow = false; g.add(glow); g.userData.h = 5; return g; },
  gardens(L, W, D) { const g = new THREE.Group(); const tiers = 3 + (L >= 40); for (let i = 0; i < tiers; i++) { const s = 1 - i * .2; g.add(Bx(W * s, .7, D * s, M.stone, 0, i * .7, 0)); g.add(Bx(W * s - .3, .15, D * s - .3, M.hedge, 0, i * .7 + .7, 0));
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6; g.add(Sp(.35, i % 2 ? M.flowers : M.leaf, Math.cos(a) * W * s * .38, i * .7 + 1, Math.sin(a) * D * s * .38)); } }
    const fw = Cy(.3, .3, .6, M.water, 0, tiers * .7, 0, 10); fw.castShadow = false; g.add(fw); g.userData.h = tiers * .7 + 1.4; return g; },
  colossus(L, W, D) { const g = new THREE.Group(); g.add(Bx(W, .5, D, M.stoneP)); g.add(Bx(2.4, 1.6, 2.4, M.stone, 0, .5, 0)); const s = 1 + Math.min(.8, Lh(L) * .03), mat = L >= 40 ? M.gold : M.bronze, b = 2.1;
    g.add(Bx(.9 * s, 1.6 * s, .5 * s, mat, 0, b + .9 * s, 0)); for (const x of [-.25, .25]) g.add(Bx(.3 * s, .9 * s, .35 * s, mat, x * s, b, 0)); g.add(Sp(.32 * s, mat, 0, b + 2.8 * s, 0));
    const arm = Bx(.22 * s, 1.3 * s, .22 * s, mat, .6 * s, b + 2 * s, 0); arm.rotation.z = -.4; g.add(arm); const tch = Sp(.22 * s, M.flame, .95 * s, b + 3.4 * s, 0); tch.castShadow = false; g.add(tch);
    for (let i = 0; i < 5; i++) g.add(Co(.08 * s, .3 * s, M.gold, (i - 2) * .12 * s, b + 3 * s, 0, 4)); g.userData.h = b + 4 * s; return g; },
};
for (const id in DBUILD) BUILD[id] = L => { const [W, D] = dSize(id); return L === 0 ? plot(W, D) : DBUILD[id](L, W, D); };
// any other building without a model of its own still draws as a plain hall rather than breaking the city
const BUILD_FALLBACK = id => L => { const [W, D] = dSize(id); if (L === 0) return plot(W, D); const g = new THREE.Group(); g.add(Bx(W, .3, D, M.stoneP)); dHall(g, W * .7, 1.8, D * .6, M.plaster, M.roof); g.userData.h = 3.4; return g; };
for (const id of Object.keys(typeof BUILDINGS !== 'undefined' ? BUILDINGS : {})) if (!BUILD[id]) BUILD[id] = BUILD_FALLBACK(id);
const DECO = {
  road() { const g = new THREE.Group(); const r = mesh(new THREE.BoxGeometry(2, .07, 2), M.cobble, 0, .035, 0); r.castShadow = false; g.add(r); g.userData.h = 1; return g; },
  tree() { const g = new THREE.Group(); oak(g, 0, 0, 1.05); g.userData.h = 3; return g; },
  lantern() { const g = new THREE.Group(); g.add(Cy(.06, .09, 1.7, M.woodDark, 0, 0, 0, 8)); g.add(Bx(.32, .38, .32, M.woodDark, 0, 1.65, 0)); g.add(Sp(.14, M.lamp, 0, 1.84, 0)); g.add(Co(.3, .26, M.woodDark, 0, 2.03, 0, 4)); g.userData.lamp = [0, 1.84, 0]; g.userData.h = 2.6; return g; },
  banner() { const g = new THREE.Group(); g.add(Cy(.05, .07, 2.6, M.woodDark, 0, 0, 0, 8)); g.add(Sp(.09, M.gold, 0, 2.65, 0)); const c = mesh(new THREE.PlaneGeometry(.7, 1.4, 2, 8), M.clothR, 0, 1.75, .06); const base = c.geometry.attributes.position.array.slice(); c.userData.tick = t => { const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const by = base[i * 3 + 1]; p.setZ(i, .06 + Math.sin(t * 2.5 + by * 3) * .06 * (.7 - by)); } p.needsUpdate = true; }; anim.push(c); g.add(c); g.add(Bx(.76, .06, .06, M.gold, 0, 2.45, .06)); g.userData.h = 3.2; return g; },
  statue() { const g = new THREE.Group(); g.add(Bx(1.1, .6, 1.1, M.stoneP)); g.add(Bx(.8, .25, .8, M.stoneP, 0, .6, 0)); g.add(Cy(.18, .3, 1, M.bronze, 0, .85, 0, 10)); g.add(Sp(.17, M.bronze, 0, 2.05, 0)); const sw = Bx(.06, 1.1, .06, M.gold, .28, 1.4, 0); sw.rotation.z = -.3; g.add(sw); g.add(Bx(.6, .5, .1, M.bronze, -.24, 1.2, .12)); g.userData.h = 2.8; return g; },
  garden() { const g = new THREE.Group(); g.add(Bx(3.8, .1, 3.8, M.dirt)); for (const [x, z, w, d] of [[0, -1.75, 3.8, .3], [0, 1.75, 3.8, .3], [-1.75, 0, .3, 3.2], [1.75, 0, .3, 3.2]]) g.add(Bx(w, .5, d, M.hedge, x, .1, z)); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .35 + (i % 5) * .25; g.add(Sp(.12, M.flowers[i % 5], Math.cos(a) * r, .28, Math.sin(a) * r, 0)); } g.userData.h = 1.6; return g; },
  fountain() {
    const g = new THREE.Group();
    g.add(Cy(1.75, 1.85, .55, M.stoneP, 0, 0, 0, 32)); const w = Cy(1.55, 1.55, .05, M.water, 0, .48, 0, 32); w.castShadow = false; g.add(w);
    g.add(Cy(.18, .26, 1.5, M.stoneP, 0, .5, 0, 12)); g.add(Cy(.7, .3, .25, M.stoneP, 0, 1.9, 0, 20)); const w2 = Cy(.62, .62, .04, M.water, 0, 2.1, 0, 20); w2.castShadow = false; g.add(w2);
    const orb = Sp(.18, M.crystal, 0, 2.5, 0); orb.castShadow = false; orb.userData.tick = t => { orb.position.y = 2.5 + Math.sin(t * 2) * .08; }; anim.push(orb); g.add(orb);
    g.userData.h = 3.2; return g;
  },
};

/* ---------------- world ---------------- */
const SEASON_TINT = [
  { grass: 0x8fc46a, leaf: 0x4f9a3a, leaf2: 0x76b54a, crop: 0x9fcf5a, field: 0x93b860, hedge: 0x3f8035 },
  { grass: 0x9dbd5a, leaf: 0x4d8a32, leaf2: 0x6c9e3e, crop: 0xe8c45a, field: 0xd9b04a, hedge: 0x3c7530 },
  { grass: 0xb4a35c, leaf: 0xc8642e, leaf2: 0xe0a03c, crop: 0xc9984a, field: 0xa8834a, hedge: 0x6a6a30 },
  { grass: 0xe4ebf2, leaf: 0xdfe8ef, leaf2: 0xf2f6fa, crop: 0xe9eef2, field: 0xdde4ea, hedge: 0x9fb2b0 },
];
function applySeason() {
  const s = season(), c = SEASON_TINT[s]; builtSeason = s;
  ground.material.color.setHex(c.grass); M.leaf.color.setHex(c.leaf); M.leaf2.color.setHex(c.leaf2); M.crop.color.setHex(c.crop); M.field.color.setHex(c.field); M.hedge.color.setHex(c.hedge);
  M.pine.color.setHex(s === 3 ? 0x3d6a5c : 0x2f6a44);
  // each Era re-dresses the city: timber and fieldstone → dressed stone → marble and gilt → ember-glass → starborne
  const e = ERAS.indexOf(eraOf(G.b.keep)), P = ERA_LOOK[e];
  M.stone.color.setHex(P.stone); M.stoneP.color.setHex(P.trim); M.plaster.color.setHex(P.plaster);
  M.roof.color.setHex(s === 3 ? 0xd8dde4 : P.roof); M.slate.color.setHex(s === 3 ? 0xdfe4ea : P.slate);
  M.gold.emissive.setHex(P.glow); M.gold.emissiveIntensity = P.glowI; M.win.emissive.setHex(P.win);
  M.stone.metalness = M.plaster.metalness = P.metal; M.stone.roughness = M.plaster.roughness = P.rough;
}
const ERA_LOOK = [
  { stone: 0xd9ccb2, trim: 0xc9bb9e, plaster: 0xeadcc0, roof: 0x9a5a3a, slate: 0x55606e, glow: 0x000000, glowI: 0, win: 0xffb25a, metal: 0, rough: .95 },
  { stone: 0xe6dcc6, trim: 0xd9ccb2, plaster: 0xf1e7d2, roof: 0xb5473a, slate: 0x4d5d74, glow: 0x000000, glowI: 0, win: 0xffb25a, metal: 0, rough: .9 },
  { stone: 0xf4f0e8, trim: 0xe8dcc0, plaster: 0xfaf6ee, roof: 0x2f5a8a, slate: 0x2a3e66, glow: 0xffc860, glowI: .15, win: 0xffc870, metal: .05, rough: .55 },
  { stone: 0x5a4a48, trim: 0x8a6048, plaster: 0x6e5a52, roof: 0x8a2a1e, slate: 0x3a2222, glow: 0xff7a2a, glowI: .6, win: 0xff7a2a, metal: .1, rough: .5 },
  { stone: 0xdfe8f2, trim: 0xb8c8dc, plaster: 0xeef4fa, roof: 0x3a5a9a, slate: 0x22304a, glow: 0x7ad0ff, glowI: .8, win: 0x9ad8ff, metal: .35, rough: .3 },
];
function buildWorld() {
  // sky dome
  sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top,hor,bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0. ? mix(hor,top,pow(smoothstep(0.,.9,h),.55)) : mix(hor,bot,smoothstep(0.,.25,-h)); gl_FragColor=vec4(c,1.); }',
  }));
  scene.add(sky);
  ground = new THREE.Mesh(new THREE.CircleGeometry(700, 64), std({ color: 0x9dbd5a, roughness: 1, map: T.grass }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  buildGrounds();
  plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x72e3a6, transparent: true, opacity: .4, depthWrite: false }));
  plate.rotation.x = -Math.PI / 2; plate.position.y = .08; plate.visible = false; plate.renderOrder = 2; scene.add(plate);
  plateEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: 0x72e3a6 }));
  plateEdge.rotation.x = -Math.PI / 2; plateEdge.position.y = .09; plateEdge.visible = false; scene.add(plateEdge);
  // distant scenery
  const hillMat = std({ color: 0x6f8f52, roughness: 1, flatShading: true }), rockMat = std({ color: 0x8a8a92, roughness: 1, flatShading: true }), snow = std({ color: 0xf4f7fb, roughness: .9, flatShading: true });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2, d = 220 + (i % 3) * 40, h = mesh(new THREE.SphereGeometry(60 + (i % 4) * 18, 10, 6), hillMat, Math.cos(a) * d, -20, Math.sin(a) * d); h.scale.y = .45; h.castShadow = false; scene.add(h); }
  for (let i = 0; i < 9; i++) { const a = -2.2 + i * .28, d = 360 + (i % 2) * 50, hgt = 140 + (i % 3) * 60, m = mesh(new THREE.ConeGeometry(70 + (i % 3) * 20, hgt, 7), rockMat, Math.cos(a) * d, hgt / 2 - 10, Math.sin(a) * d); m.castShadow = false; scene.add(m); const cap = mesh(new THREE.ConeGeometry((70 + (i % 3) * 20) * .38, hgt * .38, 7), snow, m.position.x, hgt * .81 - 10 + 1, m.position.z); cap.castShadow = false; scene.add(cap); }
  // road out of the gate
  // villagers
  for (let i = 0; i < 18; i++) {
    const v = new THREE.Group();
    const body = mesh(new THREE.CapsuleGeometry(.17, .42, 4, 8), M.people[i % M.people.length], 0, .45, 0); v.add(body);
    v.add(mesh(new THREE.SphereGeometry(.13, 12, 8), M.skin, 0, .92, 0));
    v.userData = { x: 0, z: 0, tx: 0, tz: 0, sp: 1.2 + Math.random() * .8, ph: Math.random() * 9, wait: Math.random() * 3 };
    scene.add(v); walkers.push(v);
  }
  // smoke sprites
  for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft, color: 0xdedad2, transparent: true, opacity: 0, depthWrite: false })); s.userData.life = 0; scene.add(s); smoke.push(s); }
}
// plaza, grid, outer woods and the gate road: everything whose size follows the city grid
function buildGrounds() {
  GRID = cityGrid(); HALF = GRID * TILE / 2;
  for (const o of [plaza, gridLines, outerTrees, roadOut]) if (o) scene.remove(o);
  plaza = new THREE.Mesh(new THREE.PlaneGeometry(GRID * TILE + 1, GRID * TILE + 1), std({ color: 0x9a8c70, roughness: 1, map: T.plaza }));
  plaza.material.map.repeat && plaza.material.map.repeat.set(GRID / 26, GRID / 26);
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = .015; plaza.receiveShadow = true; scene.add(plaza);
  gridLines = new THREE.GridHelper(GRID * TILE, GRID, 0xffffff, 0xffffff);
  gridLines.material.transparent = true; gridLines.material.opacity = .22; gridLines.position.y = .05; gridLines.visible = !!edit; scene.add(gridLines);
  outerTrees = new THREE.Group(); const r2 = mulberry32(42);
  for (let i = 0; i < 170; i++) {
    const a = r2() * Math.PI * 2, d = HALF + 10 + r2() * 110, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > 20 && Math.abs(x) < 8) continue;
    r2() < .55 ? pine(outerTrees, x, z, 1.4 + r2() * 1.4) : oak(outerTrees, x, z, 1.3 + r2() * 1.2);
  }
  scene.add(outerTrees);
  roadOut = new THREE.Mesh(new THREE.PlaneGeometry(4, 120), std({ color: 0xd8d0c4, roughness: .95, map: T.cobble.clone() }));
  roadOut.material.map.repeat.set(2, 60); roadOut.material.map.needsUpdate = true; roadOut.rotation.x = -Math.PI / 2; roadOut.position.set(0, .02, HALF + 61); roadOut.receiveShadow = true; scene.add(roadOut);
}
// when the city grows: new ground, walls on the new line, every building slides to its new place
function regrid() {
  if (typeof ensureCityGrid === 'function') ensureCityGrid();
  if (cityGrid() === GRID) return false;
  buildGrounds(); buildWalls(); for (const it of G.city.items) { const g = groups.get(it.uid); if (g) { const [cx, cz] = itemCenter(it); g.position.set(cx, g.position.y, cz); if (g.userData.target) Object.assign(g.userData.target, { x: cx, z: cz }); } }
  return true;
}
function buildWalls() {
  const L = G.b.wall; builtWall = L;
  if (wallGroup) { scene.remove(wallGroup); }
  wallGroup = new THREE.Group();
  const h = 2.2 + Lh(L) * .1, off = HALF + .9, gate = 3.2;
  const seg = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), w = Bx(len, h, .9, M.stone, (x1 + x2) / 2, 0, (z1 + z2) / 2); w.rotation.y = -Math.atan2(z2 - z1, x2 - x1); wallGroup.add(w);
    const n = Math.floor(len / .7); for (let i = 0; i < n; i++) { const t = (i + .5) / n; const c = Bx(.32, .34, .95, M.stoneP, x1 + (x2 - x1) * t, h, z1 + (z2 - z1) * t); c.rotation.y = w.rotation.y; wallGroup.add(c); }
  };
  seg(-off, -off, off, -off); seg(-off, -off, -off, off); seg(off, -off, off, off); seg(-off, off, -gate, off); seg(gate, off, off, off);
  const tw = (x, z, r, th) => { const g = new THREE.Group(); tower(g, 0, 0, r, th); g.position.set(x, 0, z); wallGroup.add(g); };
  for (const [x, z] of [[-off, -off], [off, -off], [-off, off], [off, off]]) tw(x, z, 1.3, h + 1.8);
  for (const [x, z] of [[0, -off], [-off, 0], [off, 0]]) tw(x, z, 1, h + 1.2);
  tw(-gate - .6, off, 1.15, h + 2.2); tw(gate + .6, off, 1.15, h + 2.2);
  const arch = Bx(gate * 2 + .6, .8, 1.1, M.stone, 0, h + .2, off); wallGroup.add(arch);
  const gf = new THREE.Group(); flag(gf, 0, h + 1, 0, M.clothG, 1.2); gf.position.set(0, 0, off); wallGroup.add(gf);
  scene.add(wallGroup);
}

/* ---------------- items ---------------- */
function itemCenter(it, x = it.x, y = it.y, rot = it.rot) { const [w, d] = itemFoot(it, rot); return [(x + w / 2 - GRID / 2) * TILE, (y + d / 2 - GRID / 2) * TILE]; }
function itemSig(it) { return it.kind === 'bld' ? `${it.id}:${G.b[it.id]}:${isBuilding(it.id) ? 1 : 0}:${builtSeason}:${it.id === 'vault' && G.vault && G.vault.breached ? 'x' : ''}` : `${it.type}:${builtSeason}`; }
function buildItem(it) {
  const old = groups.get(it.uid);
  if (old) { scene.remove(old); old.traverse(o => { if (o.userData.tick) { const i = anim.indexOf(o); if (i >= 0) anim.splice(i, 1); } }); }
  const g = it.kind === 'bld' ? BUILD[it.id](G.b[it.id]) : DECO[it.type]();
  if (it.kind === 'bld' && isBuilding(it.id) && !g.userData.plot) { const [w, d] = CITY_FOOT[it.id]; g.add(scaffold(w * TILE * .92, d * TILE * .92, (g.userData.h || 4) * .7)); }
  g.traverse(o => { o.userData.uid = it.uid; });
  // footprint outline shown in edit mode
  const [w, d] = it.kind === 'bld' ? CITY_FOOT[it.id] : DECOR[it.type].foot;
  const fe = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w * TILE - .12, d * TILE - .12)), new THREE.LineBasicMaterial({ color: 0xffe39a, transparent: true, opacity: .55 }));
  fe.rotation.x = -Math.PI / 2; fe.position.y = .07; fe.name = 'foot'; fe.visible = edit; g.add(fe);
  const [cx, cz] = itemCenter(it);
  const prev = old ? old.position : null;
  g.position.set(prev ? prev.x : cx, prev ? prev.y : 0, prev ? prev.z : cz);
  g.rotation.y = old ? old.rotation.y : -it.rot * Math.PI / 2;
  g.userData.item = it; g.userData.target = { x: cx, z: cz, y: 0, r: -it.rot * Math.PI / 2 };
  scene.add(g); groups.set(it.uid, g); sig.set(it.uid, itemSig(it));
  return g;
}
function removeItemMesh(uid) { const g = groups.get(uid); if (!g) return; scene.remove(g); g.traverse(o => { const i = anim.indexOf(o); if (i >= 0) anim.splice(i, 1); }); groups.delete(uid); sig.delete(uid); }
function retarget(it) { const g = groups.get(it.uid); if (!g) return; const [cx, cz] = itemCenter(it); Object.assign(g.userData.target, { x: cx, z: cz, r: -it.rot * Math.PI / 2 }); }
function rebuildAll() { for (const uid of [...groups.keys()]) removeItemMesh(uid); for (const it of G.city.items) buildItem(it); }
function sync() {
  regrid();
  if (season() !== builtSeason || eraOf(G.b.keep) !== builtEra) { builtEra = eraOf(G.b.keep); applySeason(); }
  if (G.b.wall !== builtWall) buildWalls();
  const ids = new Set(G.city.items.map(i => i.uid));
  for (const uid of [...groups.keys()]) if (!ids.has(uid) && uid !== 'ghost') removeItemMesh(uid);
  for (const it of G.city.items) if (!groups.has(it.uid) || sig.get(it.uid) !== itemSig(it)) buildItem(it);
}

/* ---------------- picking & coordinates ---------------- */
const gPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3();
function setPtr(e) { const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); raycaster.setFromCamera(ptr, camera); }
function groundAt(e) { setPtr(e); return raycaster.ray.intersectPlane(gPlane, hitV) ? hitV.clone() : null; }
function tileAt(p) { return { x: Math.floor(p.x / TILE + GRID / 2), y: Math.floor(p.z / TILE + GRID / 2) }; }
function pickItem(e) {
  setPtr(e);
  const objs = []; for (const [uid, g] of groups) if (uid !== 'ghost') objs.push(g);
  const hits = raycaster.intersectObjects(objs, true);
  for (const h of hits) { let o = h.object; if (o.name === 'foot') continue; const uid = o.userData.uid; if (uid != null) return G.city.items.find(i => i.uid === uid); }
  return null;
}
// the Bastion Walls ring the city and are not a placed item, so they are picked separately
function wallHit(e) {
  if (!wallGroup) return false; setPtr(e);
  const w = raycaster.intersectObject(wallGroup, true)[0]; if (!w) return false;
  const objs = []; for (const [uid, g] of groups) if (uid !== 'ghost') objs.push(g);
  const it = raycaster.intersectObjects(objs, true).find(h => h.object.name !== 'foot');
  return !it || w.distance < it.distance;   // a building standing in front of the wall wins
}
const itemName = it => it.kind === 'bld' ? BUILDINGS[it.id].name : DECOR[it.type].name;

/* ---------------- edit operations ---------------- */
function pushUndo(op) { undoS.push(op); if (undoS.length > 120) undoS.shift(); redoS.length = 0; refreshBar(); }
function applyOp(op, dir) {
  if (op.type === 'move') { const it = G.city.items.find(i => i.uid === op.uid); if (!it) return; const s = dir < 0 ? op.from : op.to; it.x = s.x; it.y = s.y; it.rot = s.rot; retarget(it); }
  else if (op.type === 'add' || op.type === 'remove') {
    const adding = (op.type === 'add') === (dir > 0);
    if (adding) { G.city.items.push(op.item); buildItem(op.item); } else { G.city.items = G.city.items.filter(i => i.uid !== op.item.uid); removeItemMesh(op.item.uid); if (sel && sel.uid === op.item.uid) setSel(null); }
  }
}
function doUndo() { const op = undoS.pop(); if (!op) return; applyOp(op, -1); redoS.push(op); refreshBar(); saveSoon(); }
function doRedo() { const op = redoS.pop(); if (!op) return; applyOp(op, 1); undoS.push(op); refreshBar(); saveSoon(); }
let saveT = 0; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(() => { if (!window.__noSave) saveGame(); }, 600); }
function rotateSel() {
  if (drag) { drag.rot = (drag.rot + 1) % 4; const [w, d] = itemFoot(drag.it, drag.rot); drag.x = clamp(drag.x, 0, GRID - w); drag.y = clamp(drag.y, 0, GRID - d); updateDragVisual(); return; }
  if (placing) { placing.it.rot = (placing.it.rot + 1) % 4; updatePlacing(placing.last); return; }
  if (!sel) return notify('Select something to rotate.', 'bad');
  const it = sel, nr = (it.rot + 1) % 4, [w, d] = itemFoot(it, nr);
  // keep it centered where it is, then find the nearest free spot
  const [ow, od] = itemFoot(it); let bx = Math.round(it.x + (ow - w) / 2), by = Math.round(it.y + (od - d) / 2);
  const spot = nearestFree(it, bx, by, nr);
  if (!spot) return notify('No room to rotate here.', 'bad');
  const from = { x: it.x, y: it.y, rot: it.rot }; it.x = spot.x; it.y = spot.y; it.rot = nr; retarget(it);
  pushUndo({ type: 'move', uid: it.uid, from, to: { x: it.x, y: it.y, rot: it.rot } }); saveSoon();
}
function nearestFree(it, x, y, rot) {
  const [w, d] = itemFoot(it, rot);
  for (let r = 0; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = clamp(x + dx, 0, GRID - w), ny = clamp(y + dy, 0, GRID - d);
    if (cityCanPlace(it, nx, ny, rot)) return { x: nx, y: ny };
  }
  return null;
}
function removeSel() {
  if (!sel) return notify('Select a decoration to remove.', 'bad');
  if (sel.kind === 'bld') return notify('Buildings can be moved, not demolished.', 'bad');
  const it = sel; G.city.items = G.city.items.filter(i => i.uid !== it.uid); removeItemMesh(it.uid);
  const c = DECOR[it.type].cost; for (const k in c) G.res[k] += Math.floor(c[k] / 2);
  pushUndo({ type: 'remove', item: it }); setSel(null); saveSoon(); notify(`${DECOR[it.type].name} removed (half refunded)`);
}
function showPlate(it, x, y, rot, ok) {
  const [w, d] = itemFoot(it, rot), [cx, cz] = itemCenter(it, x, y, rot);
  plate.visible = plateEdge.visible = true;
  plate.scale.set(w * TILE, d * TILE, 1); plateEdge.scale.set(w * TILE, d * TILE, 1);
  plate.position.set(cx, .08, cz); plateEdge.position.set(cx, .09, cz);
  const col = ok ? 0x72e3a6 : 0xff5d5d; plate.material.color.setHex(col); plateEdge.material.color.setHex(col);
}
function hidePlate() { plate.visible = plateEdge.visible = false; }
function updateDragVisual() {
  const ok = cityCanPlace(drag.it, drag.x, drag.y, drag.rot); drag.ok = ok;
  showPlate(drag.it, drag.x, drag.y, drag.rot, ok);
  const g = groups.get(drag.it.uid), [cx, cz] = itemCenter(drag.it, drag.x, drag.y, drag.rot);
  Object.assign(g.userData.target, { x: cx, z: cz, y: .9, r: -drag.rot * Math.PI / 2 });
}
function startPlacing(type) {
  if (placing) cancelPlacing();
  const it = { uid: 'ghost', kind: 'decor', type, x: 0, y: 0, rot: 0 };
  const g = DECO[type](); g.traverse(o => { if (o.material && !Array.isArray(o.material)) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .65; } o.castShadow = false; });
  g.userData.target = { x: 0, z: 0, y: .25, r: 0 }; scene.add(g); groups.set('ghost', g);
  placing = { type, it, g, last: null };
  setSel(null); refreshBar();
}
function cancelPlacing() { if (!placing) return; removeItemMesh('ghost'); placing = null; hidePlate(); refreshBar(); }
function updatePlacing(p) {
  if (!placing || !p) return; placing.last = p;
  const it = placing.it, [w, d] = itemFoot(it), t = tileAt(p);
  it.x = clamp(t.x - Math.floor((w - 1) / 2), 0, GRID - w); it.y = clamp(t.y - Math.floor((d - 1) / 2), 0, GRID - d);
  const ok = cityCanPlace(it, it.x, it.y, it.rot) && afford(DECOR[it.type].cost);
  showPlate(it, it.x, it.y, it.rot, ok);
  const [cx, cz] = itemCenter(it); Object.assign(placing.g.userData.target, { x: cx, z: cz, r: -it.rot * Math.PI / 2 });
  if (!placing.g.userData.shown) { placing.g.position.set(cx, .25, cz); placing.g.userData.shown = true; }
}
function commitPlacing() {
  const it = placing.it, c = DECOR[it.type].cost;
  if (!cityCanPlace(it, it.x, it.y, it.rot)) return false;
  if (!afford(c)) { notify(`Not enough resources for ${DECOR[it.type].name}.`, 'bad'); return false; }
  pay(c);
  const n = { uid: G.city.uid++, kind: 'decor', type: it.type, x: it.x, y: it.y, rot: it.rot };
  G.city.items.push(n); const g = buildItem(n); g.position.y = .6;
  pushUndo({ type: 'add', item: n }); saveSoon();
  return true;
}

/* ---------------- selection & tip ---------------- */
function setSel(it) { sel = it; tipKey = ''; refreshBar(); }
function tipHTML(it) {
  if (it.kind === 'bld') {
    const L = G.b[it.id], b = BUILDINGS[it.id], c = bCost(it.id, L), capped = it.id !== 'keep' && L >= G.b.keep, busy = !freeBuilder() || isBuilding(it.id);
    const can = !busy && !capped && L < MAX_LV && afford(c) && !(it.id === 'keep' && keepBlocker());
    return `<div class="row sp"><span class="h">${b.name}</span><span class="lvl">Lv ${L}</span></div><div class="mute small" style="margin:3px 0 8px">${b.desc}</div>
      ${L < MAX_LV ? costHTML(c) : ''}${it.id === 'keep' && keepBlocker() ? `<div class="small" style="color:#ff9a8a">Needs ${keepBlocker()}</div>` : ''}<div class="row mt" style="gap:6px">
      <button class="btn sm" data-cc="upgrade" ${can ? '' : 'disabled'}>${L ? 'Upgrade' : 'Build'}${capped ? ' (Keep)' : busy ? ' (busy)' : ''}</button><button class="btn ghost sm" data-ci="inspect" data-id="${it.id}">ⓘ Inspect</button>
      ${edit ? '<button class="btn ghost sm" data-cc="rotate">↻</button>' : '<button class="btn ghost sm" data-cc="move">✥ Move</button>'}</div>`;
  }
  const d = DECOR[it.type];
  return `<div class="row sp"><span class="h">${d.name}</span><span class="dim small">${d.foot[0]}×${d.foot[1]}</span></div><div class="row mt" style="gap:6px">
    ${edit ? '<button class="btn ghost sm" data-cc="rotate">↻ Rotate</button><button class="btn ghost sm" data-cc="remove">✕ Remove</button>' : '<button class="btn ghost sm" data-cc="move">✥ Move</button>'}</div>`;
}
function updateTip() {
  const tip = q('#cityTip');
  if (!sel || drag || placing) { tip.classList.add('hidden'); return; }
  const g = groups.get(sel.uid); if (!g) { tip.classList.add('hidden'); return; }
  const v = new THREE.Vector3(g.position.x, (g.userData.h || 3) + .6, g.position.z).project(camera);
  if (v.z > 1) { tip.classList.add('hidden'); return; }
  const r = renderer.domElement.getBoundingClientRect();
  tip.style.left = ((v.x + 1) / 2 * r.width) + 'px'; tip.style.top = ((1 - v.y) / 2 * r.height - 10) + 'px';
  const key = sel.uid + ':' + edit + ':' + (sel.kind === 'bld' ? G.b[sel.id] + ':' + (BUILD_Q.map(k => G.q[k] ? G.q[k].id : '').join(',')) + ':' + Math.floor(G.t / 2) : '');
  if (key !== tipKey) { tipKey = key; tip.innerHTML = tipHTML(sel); }
  tip.classList.remove('hidden');
}
// one floating timer per builder at work (the old single bar only showed the build that finished first)
function updateProg() {
  const host = q('#cityProg').parentNode, live = new Set();
  for (const b of buildQueues()) {
    const it = G.city.items.find(i => i.kind === 'bld' && i.id === b.id), g = it && groups.get(it.uid);
    let el = q('#cityProg_' + b.qk);
    if (!el) { el = document.createElement('div'); el.id = 'cityProg_' + b.qk; el.className = 'cityProgB'; el.innerHTML = '<span></span><div class="prog"><i></i></div>'; host.appendChild(el); }
    live.add(el.id);
    const v = g ? new THREE.Vector3(g.position.x, (g.userData.h || 3) + .2, g.position.z).project(camera) : b.id === 'wall' ? new THREE.Vector3(0, 5, HALF + 1).project(camera) : null;   // the walls have no plot: their timer sits over the gate
    const hideTip = sel && sel.id === b.id && !q('#cityTip').classList.contains('hidden');
    if (!v || v.z > 1 || hideTip) { el.classList.add('hidden'); continue; }
    const r = renderer.domElement.getBoundingClientRect();
    el.style.left = ((v.x + 1) / 2 * r.width) + 'px'; el.style.top = ((1 - v.y) / 2 * r.height) + 'px';
    el.querySelector('span').textContent = `${BUILDINGS[b.id].name} → Lv ${G.b[b.id] + 1} · ${fmtT(b.end - G.t)}`;
    el.querySelector('i').style.width = (b.end <= b.start ? 100 : clamp((G.t - b.start) / (b.end - b.start) * 100, 0, 100)) + '%';
    el.classList.remove('hidden');
  }
  for (const el of [...host.querySelectorAll('.cityProgB')]) if (!live.has(el.id)) el.remove();
}
function refreshBar() {
  q('#cEdit').classList.toggle('on', edit);
  q('#cEdit').textContent = edit ? '✓ Done Editing' : '✥ Edit Layout';
  q('[data-c=rotate]').disabled = !(sel || drag || placing);
  q('[data-c=remove]').disabled = !(sel && sel.kind === 'decor');
  q('[data-c=undo]').disabled = !undoS.length; q('[data-c=redo]').disabled = !redoS.length;
  q('#decorBar').classList.toggle('hidden', !edit);
  q('#decorBar').querySelectorAll('.dbtn').forEach(b => b.classList.toggle('on', !!placing && placing.type === b.dataset.d));
  q('#cityHint').innerHTML = (h => window.Mobile && Mobile.on ? Mobile.words(h) : h)(edit
    ? (placing ? `Placing <b>${DECOR[placing.type].name}</b>. Click to place, drag to paint roads, <b>R</b> rotates, <b>Esc</b> or right-click cancels.`
      : `<b>Edit mode.</b> Drag any building to move it (it snaps to the grid). Green means it fits; red means something is in the way. <b>R</b> rotates · <b>arrows</b> nudge · <b>Del</b> removes decor · <b>Ctrl+Z</b> undoes.`)
    : `<b>${CN()}.</b> Drag to pan · right-drag or <b>Q/E</b> to turn · scroll to zoom · click a building to inspect · <b>B</b> edits the layout.`);
}
function setEdit(on) {
  edit = on; if (!on) { cancelPlacing(); hidePlate(); }
  gridLines.visible = on;
  for (const g of groups.values()) { const f = g.getObjectByName('foot'); if (f) f.visible = on; }
  tipKey = ''; refreshBar();
}

/* ---------------- input ---------------- */
function onDown(e) {
  renderer.domElement.focus();
  if (e.button === 2 || (e.button === 0 && e.altKey)) { if (placing && e.button === 2) { cancelPlacing(); return; } orbit = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); return; }
  if (e.button !== 0) return;
  const p = groundAt(e);
  if (placing) { if (p) updatePlacing(p); if (commitPlacing()) { placing.paint = true; placing.lastTile = placing.it.x + ':' + placing.it.y; if (!e.shiftKey && placing.type !== 'road') { cancelPlacing(); } } renderer.domElement.setPointerCapture(e.pointerId); return; }
  const it = pickItem(e);
  if (it && edit && p) {
    const t = tileAt(p);
    drag = { it, offx: it.x - t.x, offy: it.y - t.y, x: it.x, y: it.y, rot: it.rot, from: { x: it.x, y: it.y, rot: it.rot }, sx: e.clientX, sy: e.clientY, moved: false, ok: true };
    setSel(it); renderer.domElement.setPointerCapture(e.pointerId); return;
  }
  pan = { p, sx: e.clientX, sy: e.clientY, moved: false, it }; renderer.domElement.setPointerCapture(e.pointerId);
}
function onMove(e) {
  if (orbit) { cam.tyaw -= (e.clientX - orbit.x) * .006; cam.tpitch = clamp(cam.tpitch + (e.clientY - orbit.y) * .004, .35, 1.35); orbit = { x: e.clientX, y: e.clientY }; return; }
  if (drag) {
    const p = groundAt(e); if (!p) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
    drag.moved = true;
    const t = tileAt(p), [w, d] = itemFoot(drag.it, drag.rot);
    const nx = clamp(t.x + drag.offx, 0, GRID - w), ny = clamp(t.y + drag.offy, 0, GRID - d);
    if (nx !== drag.x || ny !== drag.y || !plate.visible) { drag.x = nx; drag.y = ny; updateDragVisual(); }
    return;
  }
  if (placing) {
    const p = groundAt(e); if (!p) return; updatePlacing(p);
    if (placing.paint && e.buttons & 1 && placing.type === 'road') { const k = placing.it.x + ':' + placing.it.y; if (k !== placing.lastTile) { placing.lastTile = k; commitPlacing(); } }
    return;
  }
  if (pan) {
    if (!pan.moved && Math.hypot(e.clientX - pan.sx, e.clientY - pan.sy) < 4) return;
    pan.moved = true;
    if (pan.p) { const p = groundAt(e); if (p) { cam.x += pan.p.x - p.x; cam.z += pan.p.z - p.z; cam.tx = cam.x; cam.tz = cam.z; placeCamera(); } }
    return;
  }
  const it = pickItem(e); hoverUid = it ? it.uid : null;
  renderer.domElement.style.cursor = it ? (edit ? 'grab' : 'pointer') : placing ? 'copy' : wallHit(e) ? 'pointer' : 'default';
}
function onUp(e) {
  if (orbit) { orbit = null; return; }
  if (drag) {
    const it = drag.it;
    if (drag.moved) {
      if (drag.ok && (drag.x !== drag.from.x || drag.y !== drag.from.y || drag.rot !== drag.from.rot)) {
        it.x = drag.x; it.y = drag.y; it.rot = drag.rot;
        pushUndo({ type: 'move', uid: it.uid, from: drag.from, to: { x: it.x, y: it.y, rot: it.rot } }); saveSoon();
      } else if (!drag.ok) notify("Can't place it there: the spot is occupied.", 'bad');
    }
    retarget(it); groups.get(it.uid).userData.target.y = 0; hidePlate(); drag = null; tipKey = ''; return;
  }
  if (placing) { placing.paint = false; return; }
  if (pan) { if (!pan.moved) { if (!placing && wallHit(e) && typeof inspectBuilding === 'function') { setSel(null); if (window.setTab) setTab('city'); inspectBuilding('wall'); pan = null; return; } const it = pickItem(e); setSel(it); if (it && it.kind === 'bld' && window.setTab) { setTab('city'); } } pan = null; }
}
function onWheel(e) { e.preventDefault(); cam.tdist = clamp(cam.tdist * Math.pow(1.0012, e.deltaY), 16, 120); }
function onKey(e) {
  if (!active || e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (e.type === 'keyup') { keys[k] = false; return; }
  keys[k] = true;
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); return; }
  if (k === 'b') setEdit(!edit);
  else if (k === 'r') rotateSel();
  else if (k === 'q') cam.tyaw += Math.PI / 4;
  else if (k === 'e') cam.tyaw -= Math.PI / 4;
  else if (k === 'm') exit();
  else if (k === 'delete' || k === 'backspace') { if (edit) removeSel(); }
  else if (k === 'escape') { if (placing) cancelPlacing(); else if (drag) { retarget(drag.it); groups.get(drag.it.uid).userData.target.y = 0; hidePlate(); drag = null; } else if (sel) setSel(null); else if (edit) setEdit(false); }
  else if (edit && sel && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    e.preventDefault();
    // nudge relative to the current camera heading so arrows feel natural
    const yaw = cam.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    let dx = 0, dz = 0; if (k === 'arrowup') { dx = fx; dz = fz; } if (k === 'arrowdown') { dx = -fx; dz = -fz; } if (k === 'arrowleft') { dx = fz; dz = -fx; } if (k === 'arrowright') { dx = -fz; dz = fx; }
    const sx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0, sy = sx ? 0 : Math.sign(dz);
    const it = sel, nx = it.x + sx, ny = it.y + sy;
    if (cityCanPlace(it, nx, ny, it.rot)) { const from = { x: it.x, y: it.y, rot: it.rot }; it.x = nx; it.y = ny; retarget(it); pushUndo({ type: 'move', uid: it.uid, from, to: { x: nx, y: ny, rot: it.rot } }); saveSoon(); }
    else notify('Blocked.', 'bad');
  }
}

/* ---------------- frame ---------------- */
function placeCamera() {
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  camera.position.set(cam.x + Math.sin(cam.yaw) * cp * cam.dist, sp * cam.dist, cam.z + Math.cos(cam.yaw) * cp * cam.dist);
  camera.lookAt(cam.x, 0, cam.z);
}
const C3 = (h) => new THREE.Color(h);
function lighting() {
  const h = hour(), el = Math.sin((h - 6) / 12 * Math.PI), day = smooth(-.08, .3, el), dusk = clamp(1 - Math.abs(el) / .32, 0, 1) * smooth(-.25, .05, el);
  const az = (h - 6) / 12 * Math.PI;
  sun.position.set(Math.cos(az) * -80, Math.max(.08, el) * 110 + 6, -40 + Math.sin(az) * 20);
  sun.intensity = 3.2 * smooth(0, .22, el);
  sun.color.copy(C3(0xfff1dc)).lerp(C3(0xff9a5a), dusk * .85);
  moon.intensity = .55 * (1 - day);
  hemi.intensity = .22 + .38 * day;
  hemi.color.copy(C3(0x2a3a6a)).lerp(C3(0xcfe3ff), day);
  hemi.groundColor.copy(C3(0x141a24)).lerp(C3(0x6b6a4a), day);
  const top = C3(0x070c1e).lerp(C3(0x2f6fc4), day), hor = C3(0x1a2346).lerp(C3(0xcfe2f2), day).lerp(C3(0xff9e66), dusk * .8);
  if (G.weather.type === 'storm' || G.weather.type === 'rain') { top.lerp(C3(0x4a5262), .55 * day); hor.lerp(C3(0x8a919c), .5 * day); sun.intensity *= .45; }
  if (G.weather.type === 'fog') { hor.lerp(C3(0xd0d6de), .5 * day); }
  sky.material.uniforms.top.value.copy(top); sky.material.uniforms.hor.value.copy(hor); sky.material.uniforms.bot.value.copy(C3(0x10140f).lerp(C3(0x5b6a44), day));
  scene.fog.color.copy(hor);
  scene.fog.near = G.weather.type === 'fog' ? 70 : 150; scene.fog.far = G.weather.type === 'fog' ? 420 : 650;
  const night = 1 - day;
  M.win.emissiveIntensity = .15 + 2.6 * night; M.lamp.emissiveIntensity = .4 + 3.2 * night;
  for (const k in M) { const m = M[k]; if (m && m.isMaterial) m.envMapIntensity = .06 + .22 * day; }
  ground.material.envMapIntensity = .05;
  renderer.toneMappingExposure = .82 + .25 * night;
  return night;
}
function tickWalkers(dt, t) {
  const occ = (x, z) => { const tx = Math.floor(x / TILE + GRID / 2), ty = Math.floor(z / TILE + GRID / 2); if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return true; for (const o of G.city.items) { if (o.kind === 'decor' && o.type === 'road') continue; const [w, d] = itemFoot(o); if (tx >= o.x && tx < o.x + w && ty >= o.y && ty < o.y + d) return true; } return false; };
  for (const v of walkers) {
    const u = v.userData;
    if (!u.init) { for (let i = 0; i < 40; i++) { const x = (Math.random() - .5) * GRID * TILE, z = (Math.random() - .5) * GRID * TILE; if (!occ(x, z)) { u.x = u.tx = x; u.z = u.tz = z; break; } } u.init = true; }
    const dx = u.tx - u.x, dz = u.tz - u.z, d = Math.hypot(dx, dz);
    if (d < .1) {
      u.wait -= dt; if (u.wait > 0) { v.position.set(u.x, 0, u.z); continue; }
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 9, x = u.x + Math.cos(a) * r, z = u.z + Math.sin(a) * r;
        let ok = true; for (let s = 1; s <= 8; s++) if (occ(u.x + (x - u.x) * s / 8, u.z + (z - u.z) * s / 8)) { ok = false; break; }
        if (ok) { u.tx = x; u.tz = z; break; }
      }
      u.wait = 1 + Math.random() * 4; continue;
    }
    const st = Math.min(d, u.sp * dt); u.x += dx / d * st; u.z += dz / d * st;
    v.position.set(u.x, Math.abs(Math.sin(t * 9 + u.ph)) * .06, u.z); v.rotation.y = Math.atan2(dx, dz);
  }
}
function tickSmoke(dt) {
  const em = [];
  for (const g of groups.values()) if (g.userData.smoke) for (const s of g.userData.smoke) { const v = new THREE.Vector3(...s); g.localToWorld(v); em.push(v); }
  for (const s of smoke) {
    if (s.userData.life <= 0) { if (em.length && Math.random() < dt * 6) { const e = em[(Math.random() * em.length) | 0]; s.position.copy(e); s.userData.life = 1; s.userData.v = .5 + Math.random() * .4; } else { s.material.opacity = 0; continue; } }
    const u = s.userData; u.life -= dt / 5; s.position.y += u.v * dt; s.position.x += dt * .25;
    const sc = .5 + (1 - u.life) * 2.4; s.scale.set(sc, sc, 1); s.material.opacity = Math.max(0, u.life) * .32;
  }
}
function frame(now) {
  if (!active) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const t = now / 1000;
  if (now - lastSync > 400) { lastSync = now; sync(); }
  // keyboard pan relative to heading
  const sp = cam.dist * .9 * dt, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  if (keys.w || keys.arrowup && !edit) { cam.tx += fx * sp; cam.tz += fz * sp; }
  if (keys.s || keys.arrowdown && !edit) { cam.tx -= fx * sp; cam.tz -= fz * sp; }
  if (keys.a || keys.arrowleft && !edit) { cam.tx += fz * sp; cam.tz -= fx * sp; }
  if (keys.d || keys.arrowright && !edit) { cam.tx -= fz * sp; cam.tz += fx * sp; }
  cam.tx = clamp(cam.tx, -HALF - 14, HALF + 14); cam.tz = clamp(cam.tz, -HALF - 14, HALF + 20);
  const k = 1 - Math.exp(-dt * 9);
  cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k; cam.yaw += (cam.tyaw - cam.yaw) * k; cam.pitch += (cam.tpitch - cam.pitch) * k; cam.dist += (cam.tdist - cam.dist) * (1 - Math.exp(-dt * 4));
  placeCamera();
  const night = lighting();
  sun.target.position.set(cam.x, 0, cam.z); sun.position.add(new THREE.Vector3(cam.x, 0, cam.z));
  sky.position.copy(camera.position);
  // items glide to their targets (fast enough to feel direct, smooth enough to read)
  const kk = 1 - Math.exp(-dt * 20);
  for (const [uid, g] of groups) {
    const tg = g.userData.target; if (!tg) continue;
    const lift = (uid === hoverUid && edit && !drag) ? .15 : 0;
    g.position.x += (tg.x - g.position.x) * kk; g.position.z += (tg.z - g.position.z) * kk; g.position.y += ((tg.y || 0) + lift - g.position.y) * kk;
    let dr = tg.r - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * kk;
  }
  for (const o of anim) o.userData.tick(t, dt);
  tickWalkers(dt, t); tickSmoke(dt);
  bloom.strength = .35 + .45 * night;
  updateTip(); updateProg();
  Perf.frame(); Perf.apply(renderer, composer);
  const pq = Perf.preset; if (sun.castShadow !== pq.shadows > 0) { sun.castShadow = pq.shadows > 0; } bloom.enabled = pq.bloom;
  composer.render();
}

/* ---------------- lifecycle ---------------- */
function init() {
  const cv = q('#city3d');
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Perf.ratio()); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcfe2f2, 140, 620);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .5, 2500);
  raycaster = new THREE.Raycaster();
  hemi = new THREE.HemisphereLight(0xcfe3ff, 0x6b6a4a, .7); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff1dc, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 1; sc.far = 300; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun); scene.add(sun.target);
  moon = new THREE.DirectionalLight(0x8fa8ff, .4); moon.position.set(60, 90, 40); scene.add(moon);
  makeTextures(); makeMaterials(); buildWorld(); applySeason(); buildWalls();
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: Perf.mode === 'low' ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .5, .93); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  addEventListener('resize', () => { if (!renderer) return; renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  cv.tabIndex = 0;
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp);
  // a second finger takes over: the one-finger gesture ends where it is; two fingers twist and tilt the view
  cv.addEventListener('pointercancel', e => { orbit = null; pan = null; if (placing) placing.paint = false; if (drag) onUp(e); });
  cv.__turn = (da, dy) => { cam.tyaw -= da; cam.tpitch = clamp(cam.tpitch + dy * .004, .35, 1.35); };
  cv.addEventListener('wheel', onWheel, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  // toolbar
  q('#cityBar').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b || b.disabled) return;
    ({ exit, edit: () => setEdit(!edit), rotate: rotateSel, remove: removeSel, undo: doUndo, redo: doRedo, camL: () => cam.tyaw += Math.PI / 4, camR: () => cam.tyaw -= Math.PI / 4 })[b.dataset.c]();
  });
  q('#decorBar').innerHTML = Object.entries(DECOR).map(([k, d]) => `<button class="dbtn" data-d="${k}" title="${d.name}"><div class="g">${d.icon}</div><div class="n">${d.name.split(' ').pop()}</div><div class="c">${Object.entries(d.cost).map(([r, v]) => fmt(v) + ' ' + RES_NAME[r]).join(' · ')}</div></button>`).join('');
  q('#decorBar').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; placing && placing.type === b.dataset.d ? cancelPlacing() : startPlacing(b.dataset.d); });
  q('#cityTip').addEventListener('click', e => {
    const b = e.target.closest('[data-cc]'); if (!b || b.disabled || !sel) return;
    const a = b.dataset.cc;
    if (a === 'upgrade') { const err = startBuild(sel.id); if (err) notify(err, 'bad'); else { notify(`Construction begins: ${BUILDINGS[sel.id].name}`, 'good'); sync(); } renderPanel(true); }
    if (a === 'move') setEdit(true);
    if (a === 'rotate') rotateSel();
    if (a === 'remove') removeSel();
    tipKey = '';
  });
  inited = true;
}
function enter() {
  if (active) return;
  // coming from the star map: close it first, then walk in once its fade has finished
  if (window.Starmap && Starmap.active) { Starmap.exit(); return setTimeout(enter, 520); }
  const fader = q('#fader'); fader.classList.add('on');
  setTimeout(() => {
    if (!inited) init();
    regrid(); rebuildAll(); applySeason();
    q('#city3d').classList.remove('hidden'); q('#cityUI').classList.remove('hidden'); document.body.classList.add('incity');
    active = true; UI.inCity = true; UI.sel = null;
    cam.x = cam.tx = 0; cam.z = cam.tz = 4; cam.dist = 170; cam.tdist = 46; cam.pitch = .55; cam.tpitch = .9; cam.yaw = cam.tyaw + .9;
    setEdit(false); setSel(null); refreshBar();
    last = performance.now(); requestAnimationFrame(frame);
    setTimeout(() => fader.classList.remove('on'), 60);
    q('#city3d').focus();
  }, 420);
}
function exit() { if (window.Perf) Perf.reset();
  if (!active) return;
  const fader = q('#fader'); fader.classList.add('on');
  setTimeout(() => {
    cancelPlacing(); setEdit(false); setSel(null);
    active = false; UI.inCity = false;
    q('#city3d').classList.add('hidden'); q('#cityUI').classList.add('hidden'); document.body.classList.remove('incity');
    if (!window.__noSave) saveGame();
    setTimeout(() => fader.classList.remove('on'), 60);
  }, 420);
}
/* ---------------- portrait snapshots of a building at any level (used by the building inspector) ---------------- */
let snapR = null, snapS = null, snapC = null, matsReady = false;
const snapCache = new Map();
function eraLook(L) {
  const P = ERA_LOOK[ERAS.indexOf(eraOf(L))];
  M.stone.color.setHex(P.stone); M.stoneP.color.setHex(P.trim); M.plaster.color.setHex(P.plaster); M.roof.color.setHex(P.roof); M.slate.color.setHex(P.slate);
  M.gold.emissive.setHex(P.glow); M.gold.emissiveIntensity = P.glowI; M.win.emissive.setHex(P.win); M.stone.metalness = M.plaster.metalness = P.metal; M.stone.roughness = M.plaster.roughness = P.rough;
}
function snapshot(id, L, w = 420, h = 260) {
  const key = `${id}:${L}:${w}x${h}`; if (snapCache.has(key)) return snapCache.get(key);
  try {
    if (!M.stone) { makeTextures(); makeMaterials(); }
    if (!snapR) {
      snapR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      snapR.toneMapping = THREE.ACESFilmicToneMapping; snapR.outputColorSpace = THREE.SRGBColorSpace; snapR.shadowMap.enabled = true; snapR.shadowMap.type = THREE.PCFSoftShadowMap;
      snapS = new THREE.Scene(); const pm = new THREE.PMREMGenerator(snapR); snapS.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
      snapS.add(new THREE.HemisphereLight(0xdfe8ff, 0x6b5a3a, .9));
      const s = new THREE.DirectionalLight(0xffe2b8, 3.2); s.position.set(-14, 22, 12); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); const sc = s.shadow.camera; sc.left = sc.bottom = -14; sc.right = sc.top = 14; snapS.add(s);
      const gr = new THREE.Mesh(new THREE.CircleGeometry(13, 48), new THREE.MeshStandardMaterial({ color: 0x6f7d4a, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; gr.name = 'ground'; snapS.add(gr);
      snapC = new THREE.PerspectiveCamera(30, w / h, .5, 400);
    }
    snapR.setSize(w, h); snapC.aspect = w / h; snapC.updateProjectionMatrix();
    eraLook(L);
    const g = BUILD[id](L); snapS.add(g);
    const box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), r = Math.max(sz.x, sz.z, sz.y * 1.2);
    snapC.position.set(c.x + r * 1.25, c.y + r * .95, c.z + r * 1.45); snapC.lookAt(c.x, c.y * .8, c.z);
    snapR.render(snapS, snapC);
    const url = snapR.domElement.toDataURL('image/png');
    snapS.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    if (inited) eraLook(G.b.keep);
    snapCache.set(key, url); if (snapCache.size > 60) snapCache.delete(snapCache.keys().next().value);
    return url;
  } catch (e) { console.warn('snapshot failed', e); return null; }
}
// fly the camera to a building and select it (the build dock uses this)
function focusBld(id) { const it = G.city.items.find(i => i.kind === 'bld' && i.id === id); if (!it) return false; const [x, z] = itemCenter(it); cam.tx = x; cam.tz = z; cam.tdist = Math.min(cam.tdist, 34); setSel(it); return true; }
window.City3D = { snapshot, enter, exit, focus: focusBld, get active() { return active; }, _debug: () => ({ groups: groups.size, edit, sel: sel && sel.uid, undo: undoS.length, cam, grid: GRID }), _step: () => { sync(); camera.updateMatrixWorld(); updateProg(); } };
