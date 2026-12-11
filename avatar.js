/* Emberveil: Captain creator and wardrobe (Phase 5, realism pass).
   The captain is sculpted by the in-house modeler (modeler.js) from an EMF
   description (captain_model.js), skinned to a full skeleton, groomed with
   strand-card hair (hair.js), and lit in a dressing chamber with PBR materials,
   ambient occlusion, depth of field and filmic tone mapping. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { captainModel, garmentLayers, BUILD_DEFAULTS, FACE_SLIDERS } from './captain_model.js';
import { buildHair, strandTexture } from './hair.js';
import { buildModel } from './modeler.js';

const PI = Math.PI, V3 = THREE.Vector3;

/* ---------------- catalogs ---------------- */
const BUILDS = { slim: 'Slim', athletic: 'Athletic', average: 'Average', strong: 'Strong', sturdy: 'Sturdy' };
const SKINS = ['#f3d9c6', '#e8c1a0', '#d8a47c', '#c48a62', '#a66d48', '#8a5636', '#6b3f26', '#4a2a1a', '#3a2016', '#ecc9b6'];
const EYES = ['#5a8a6a', '#3d6fa8', '#6b4a2c', '#2e2018', '#8a6a3a', '#7a8794', '#4a6a5a', '#9a7a3a', '#3a5a7a', '#5a4a6a'];
const HAIRCOL = ['#120d0a', '#2a1a12', '#4a2d1a', '#6e4224', '#a0652c', '#c89a5a', '#e2cc98', '#9a9aa2', '#e8e8ea', '#6a1a1e', '#b0401e', '#2a3f8a', '#4a2a7a', '#1f6a5a', '#b04a7a'];
const LIPS = ['#b4645a', '#c4787a', '#9a3a3a', '#7a2a3a', '#d08a7a', '#8a5048', '#a05a6a', '#6a3a32'];
const EXPRS = { neutral: 'Neutral', soft: 'Soft smile', smile: 'Smile', laugh: 'Laugh', smirk: 'Smirk', determined: 'Determined', fierce: 'Fierce', surprised: 'Surprised', wink: 'Wink', thinking: 'Thinking', sad: 'Sad', serene: 'Serene' };
const MAKEUP = { none: 'None', soft: 'Soft blush', liner: 'Lash liner', smoky: 'Smoky eyes', freckles: 'Freckles', warpaint: 'War paint', scar: 'Battle scar' };
const HAIRS = { pixie: 'Pixie', bob: 'Bob', lob: 'Shoulder cut', long: 'Long straight', wavy: 'Long waves', sidesweep: 'Side-swept', ponytail: 'High ponytail', lowtail: 'Low ponytail', bun: 'Top bun', braid: 'Single braid', braids: 'Twin braids', curls: 'Curls', undercut: 'Undercut', crest: 'Crest', buzz: 'Buzz cut' };
const FRINGES = { none: 'Swept back', straight: 'Straight bangs', part: 'Side part', curtain: 'Curtain', wisp: 'Wisps' };
const POSES = { idle: 'Relaxed', confident: 'Hands on hips', crossed: 'Arms crossed', salute: 'Salute', wave: 'Wave', victory: 'Victory', point: 'Command', thinking: 'Thinking', hero: 'Hero stance', bow: 'Court bow', lean: 'Weight shift', pilot: 'Pilot seat' };
const TOPS = { flight: 'Flight suit', uniform: 'Officer jacket', armor: 'Vanguard plate', tunic: 'Ranger tunic', sweater: 'Turtleneck', tee: 'Fitted tee', hoodie: 'Hoodie', blouse: 'Silk blouse', regal: 'Royal bodice', vest: 'Work vest' };
const BOTTOMS = { flight: 'Flight suit', trousers: 'Trousers', cargo: 'Cargo pants', leggings: 'Leggings', armor: 'Plate greaves', shorts: 'Shorts + tights', skirt: 'Knee skirt', longskirt: 'Long skirt', gown: 'Gown' };
const SHOES = { boots: 'Ankle boots', tallboots: 'Tall boots', magboots: 'Mag boots', sneakers: 'Sneakers', flats: 'Flats', heels: 'Heels' };
const OUTERS = { none: 'None', longcoat: 'Long coat', labcoat: 'Lab coat', bomber: 'Bomber jacket', cape: 'Cape', shawl: 'Shawl' };
const HEADS = { none: 'None', helmet: 'Flight helmet', headset: 'Comms headset', circlet: 'Circlet', crown: 'Ember crown', beret: 'Beret', cap: 'Field cap', goggles: 'Goggles', hood: 'Hood up' };
const ACCS = { belt: 'Belt', gloves: 'Gloves', scarf: 'Scarf', earrings: 'Earrings', necklace: 'Necklace', holster: 'Holster', sash: 'Sash', pauldron: 'Pauldron', wristcomm: 'Wrist comm', insignia: 'Rank insignia' };
const OUTFITS = {
  flight:   { name: 'Starward Flight Suit', top: 'flight', bottom: 'flight', shoes: 'boots', outer: 'none', head: 'headset', acc: ['belt', 'gloves', 'wristcomm'], c: { pri: '#2c3a50', sec: '#1a2233', trim: '#c9a24a', out: '#3a3f4a', shoe: '#1c1c22' } },
  captain:  { name: "Captain's Dress", top: 'uniform', bottom: 'trousers', shoes: 'tallboots', outer: 'none', head: 'none', acc: ['belt', 'insignia'], c: { pri: '#15151a', sec: '#101014', trim: '#c9a24a', out: '#121218', shoe: '#0c0c0e' } },
  vanguard: { name: 'Vanguard Armor', top: 'armor', bottom: 'armor', shoes: 'magboots', outer: 'cape', head: 'none', acc: ['pauldron', 'belt', 'holster'], c: { pri: '#6a6e76', sec: '#26282c', trim: '#b8913a', out: '#5a1a1e', shoe: '#2e3034' } },
  explorer: { name: 'Frontier Explorer', top: 'tunic', bottom: 'cargo', shoes: 'boots', outer: 'none', head: 'goggles', acc: ['scarf', 'belt', 'holster'], c: { pri: '#6e6248', sec: '#4a4436', trim: '#a8823a', out: '#5a4a32', shoe: '#3a2a1a' } },
  casual:   { name: 'Station Casual', top: 'sweater', bottom: 'trousers', shoes: 'sneakers', outer: 'none', head: 'none', acc: ['earrings', 'necklace'], c: { pri: '#cfc2aa', sec: '#2e3644', trim: '#d0b070', out: '#556070', shoe: '#e6e6e6' } },
  street:   { name: 'Dockside Street', top: 'tee', bottom: 'cargo', shoes: 'sneakers', outer: 'bomber', head: 'cap', acc: ['earrings'], c: { pri: '#dcdcdc', sec: '#30343a', trim: '#e0703a', out: '#3a3026', shoe: '#efefef' } },
  regalia:  { name: 'Court Regalia', top: 'regal', bottom: 'gown', shoes: 'heels', outer: 'cape', head: 'crown', acc: ['necklace', 'earrings'], c: { pri: '#5a1420', sec: '#3a0c16', trim: '#c9a24a', out: '#22080c', shoe: '#22080c' } },
  gala:     { name: 'Starlight Gala', top: 'blouse', bottom: 'longskirt', shoes: 'heels', outer: 'shawl', head: 'circlet', acc: ['earrings', 'necklace'], c: { pri: '#1c2a52', sec: '#121a34', trim: '#c8d0ee', out: '#9aa6d6', shoe: '#121a34' } },
  engineer: { name: 'Drive Engineer', top: 'vest', bottom: 'cargo', shoes: 'magboots', outer: 'none', head: 'goggles', acc: ['gloves', 'belt', 'wristcomm'], c: { pri: '#4a4c50', sec: '#34363a', trim: '#e0a030', out: '#b0501e', shoe: '#2a2a2a' } },
  scholar:  { name: 'Archive Scholar', top: 'blouse', bottom: 'skirt', shoes: 'flats', outer: 'labcoat', head: 'none', acc: ['necklace'], c: { pri: '#8aa0b8', sec: '#2a2e38', trim: '#c8a860', out: '#e8e8e4', shoe: '#2a2020' } },
  ranger:   { name: 'Verge Ranger', top: 'tunic', bottom: 'leggings', shoes: 'tallboots', outer: 'cape', head: 'none', acc: ['belt', 'scarf', 'holster'], c: { pri: '#3a4a34', sec: '#2a3026', trim: '#a8863a', out: '#28321f', shoe: '#3a2a1a' } },
  // festival outfits: earned at the third milestone of each festival, never sold
  bloomtide: { name: 'Bloomtide Petalweave', fest: 'bloomtide', festName: 'Bloomtide', top: 'blouse', bottom: 'longskirt', shoes: 'flats', outer: 'shawl', head: 'circlet', acc: ['necklace', 'earrings'], c: { pri: '#f2d6dc', sec: '#7aa86a', trim: '#e8c45a', out: '#b8e0a8', shoe: '#6a8a4a' } },
  sunspear:  { name: 'Sunspear Champion', fest: 'sunspear', festName: 'the Sunspear Games', top: 'armor', bottom: 'leggings', shoes: 'tallboots', outer: 'cape', head: 'circlet', acc: ['pauldron', 'belt', 'gloves'], c: { pri: '#e8c060', sec: '#6a3a1a', trim: '#fff0b0', out: '#c8401e', shoe: '#5a3418' } },
  lantern:   { name: 'Lantern Night Robes', fest: 'lantern', festName: 'Ember Harvest', top: 'regal', bottom: 'gown', shoes: 'flats', outer: 'shawl', head: 'none', acc: ['necklace', 'earrings', 'belt'], c: { pri: '#8a2a14', sec: '#3a120a', trim: '#ffb040', out: '#e07020', shoe: '#2a0e08' } },
  frostfire: { name: 'Frostfire Vigil Coat', fest: 'frostfire', festName: 'the Frostfire Vigil', top: 'uniform', bottom: 'trousers', shoes: 'tallboots', outer: 'longcoat', head: 'none', acc: ['scarf', 'gloves', 'insignia'], c: { pri: '#dfe8f2', sec: '#2a3a52', trim: '#7ad0ff', out: '#f2f6fa', shoe: '#1a2232' } },
  winter:   { name: 'Frostspire Expedition', top: 'sweater', bottom: 'trousers', shoes: 'tallboots', outer: 'longcoat', head: 'none', acc: ['scarf', 'gloves'], c: { pri: '#e6ddcc', sec: '#33333c', trim: '#b8c0d0', out: '#3e566e', shoe: '#2a2a30' } },
};
const earned = k => !OUTFITS[k] || !OUTFITS[k].fest || (typeof G !== 'undefined' && G.prog && G.prog.outfits.includes(OUTFITS[k].fest));
const SCENES = { cockpit: 'Cockpit', station: 'Station', away: 'Away mission', court: 'Royal court' };

const clone = o => JSON.parse(JSON.stringify(o));
function defaults() {
  return { v: 2, name: 'Captain Seren Vale', build: 'athletic', muscle: null, weight: null, shoulders: null, height: 1, skin: '#c48a62', eye: '#6b4a2c', brow: '#1a120c', browThick: .3, lips: '#9a5a50',
    makeup: 'none', fs: {}, expr: 'soft', pose: 'idle', hair: 'curls', fringe: 'none', hairCol: '#120d0a', hairHi: '#4a2d1a',
    outfit: clone(OUTFITS.captain), preset: 'captain', looks: [], scenes: { cockpit: 'flight', station: 'casual', away: 'vanguard', court: 'regalia' }, lock: false };
}
function cap() {
  if (!G.captain || G.captain.v !== 2) {
    const old = G.captain; G.captain = defaults();
    if (old) for (const k of ['name', 'build', 'height', 'skin', 'eye', 'brow', 'lips', 'expr', 'pose', 'hairCol', 'hairHi', 'looks', 'scenes', 'lock', 'outfit', 'preset', 'hair', 'fringe', 'makeup']) if (old[k] !== undefined) G.captain[k] = old[k];
    const C = G.captain; if (!HAIRS[C.hair]) C.hair = 'curls'; if (!EXPRS[C.expr]) C.expr = 'soft'; if (!MAKEUP[C.makeup]) C.makeup = 'none'; if (!FRINGES[C.fringe]) C.fringe = 'none';
  }
  return G.captain;
}
function sceneOutfit(scene) {
  const C = cap(); if (C.lock || !scene || scene === 'mirror') return C.outfit;
  const id = C.scenes[scene]; if (id && id.startsWith('look:')) { const l = C.looks[+id.slice(5)]; return l ? l.outfit : C.outfit; }
  return (earned(id) && OUTFITS[id]) || C.outfit;
}

/* ---------------- procedural detail maps ---------------- */
const DETAIL = {};
function detailTex(kind) {
  if (DETAIL[kind]) return DETAIL[kind];
  const N = 256, H = new Float32Array(N * N), rnd = (() => { let s = 7 + kind.length * 131; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const grid = (f) => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd(); return (x, y) => { x = ((x % f) + f) % f; y = ((y % f) + f) % f; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = g[i + f * j], b = g[(i + 1) % f + f * j], c = g[i + f * ((j + 1) % f)], d = g[(i + 1) % f + f * ((j + 1) % f)], su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv; }; };
  const n8 = grid(8), n32 = grid(32), n64 = grid(64), n128 = grid(128);
  const pts = Array.from({ length: 90 }, () => [rnd() * N, rnd() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N; let h = 0;
    if (kind === 'pores') { h = n128(u * 128, v * 128) * .5 + n64(u * 64, v * 64) * .3 + n8(u * 8, v * 8) * .2; h = h > .78 ? h - (h - .78) * 4 : h; }
    else if (kind === 'twill') { const t = (x + y * 2) % 8 / 8; h = Math.sin(t * PI) * .7 + n128(u * 128, v * 128) * .3; }
    else if (kind === 'weave') { const a = Math.sin(x / N * 2 * PI * 64), b = Math.sin(y / N * 2 * PI * 64); h = ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? a : b) * .5 + .5 + n64(u * 64, v * 64) * .2; }
    else if (kind === 'knit') { const cx = (x % 16) / 16, cy = (y % 12) / 12; h = 1 - Math.abs((cx < .5 ? cx : 1 - cx) * 2 - cy) * 1.4; h = Math.max(0, h) + n128(u * 128, v * 128) * .15; }
    else if (kind === 'leather') { let d1 = 1e9, d2 = 1e9; for (const p of pts) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } h = Math.min(1, (d2 - d1) / 6) * .7 + n128(u * 128, v * 128) * .3; }
    else if (kind === 'brushed') { h = n128(u * 2, v * 128) * .7 + n64(u * 64, v * 64) * .1; }
    else if (kind === 'fleece') { h = n128(u * 128, v * 128) * .6 + n64(u * 64, v * 64) * .4; }
    else if (kind === 'satin') { h = Math.sin(y / N * 2 * PI * 128) * .3 + .5 + n32(u * 32, v * 32) * .2; }
    else if (kind === 'panel') { const gx = x % 128, gy = y % 64; h = (gx < 2 || gy < 2) ? 0 : .8 + n32(u * 32, v * 32) * .1; }
    H[x + N * y] = h;
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const ctx = cv.getContext('2d'), img = ctx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const hx = H[(x + 1) % N + N * y] - H[(x - 1 + N) % N + N * y], hy = H[x + N * ((y + 1) % N)] - H[x + N * ((y - 1 + N) % N)];
    const nx = -hx * 2, ny = -hy * 2, nz = 1, l = Math.hypot(nx, ny, nz), i = (x + N * y) * 4;
    img.data[i] = (nx / l * .5 + .5) * 255; img.data[i + 1] = (ny / l * .5 + .5) * 255; img.data[i + 2] = (nz / l * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  return DETAIL[kind] = t;
}
// triplanar micro-detail normals in bind space, rotated by the skin matrix
function addDetail(mat, kind, scale, strength) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.dTex = { value: detailTex(kind) }; sh.uniforms.dScale = { value: scale }; sh.uniforms.dStr = { value: strength };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRestP; varying vec3 vRestN; varying vec3 vSkX; varying vec3 vSkY; varying vec3 vSkZ;')
      .replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n#ifdef USE_SKINNING\n mat3 _sk = mat3(modelMatrix) * mat3(skinMatrix);\n#else\n mat3 _sk = mat3(modelMatrix);\n#endif\n vSkX = _sk[0]; vSkY = _sk[1]; vSkZ = _sk[2];')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vRestP = position; vRestN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dTex; uniform float dScale; uniform float dStr; varying vec3 vRestP; varying vec3 vRestN; varying vec3 vSkX; varying vec3 vSkY; varying vec3 vSkZ;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 bw = pow(abs(normalize(vRestN)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        vec3 p = vRestP * dScale;
        vec3 tx = texture2D(dTex, p.zy).xyz * 2.0 - 1.0, ty = texture2D(dTex, p.xz).xyz * 2.0 - 1.0, tz = texture2D(dTex, p.xy).xyz * 2.0 - 1.0;
        vec3 pert = vec3(0.0, tx.y, tx.x) * bw.x + vec3(ty.x, 0.0, ty.y) * bw.y + vec3(tz.x, tz.y, 0.0) * bw.z;
        vec3 w = mat3(vSkX, vSkY, vSkZ) * pert;
        normal = normalize(normal + (viewMatrix * vec4(w, 0.0)).xyz * dStr);
      }`);
  };
  mat.customProgramCacheKey = () => 'detail-' + kind;
  return mat;
}
const MAT = {
  skin: { tex: 'pores', sc: 140, st: .35, rough: .5, sheen: .35, sheenColor: '#ff9a7a', cc: .08, ccr: .45 },
  flight: { tex: 'twill', sc: 160, st: .35, rough: .62, sheen: .4 }, wool: { tex: 'twill', sc: 260, st: .45, rough: .86, sheen: .55 },
  undersuit: { tex: 'knit', sc: 220, st: .3, rough: .55, sheen: .3 }, linen: { tex: 'weave', sc: 90, st: .55, rough: .9, sheen: .35 },
  knit: { tex: 'knit', sc: 60, st: .9, rough: .95, sheen: .8 }, cotton: { tex: 'weave', sc: 140, st: .35, rough: .88, sheen: .45 },
  fleece: { tex: 'fleece', sc: 120, st: .4, rough: 1, sheen: 1 }, silk: { tex: 'satin', sc: 120, st: .12, rough: .32, sheen: 1, sheenRough: .25 },
  brocade: { tex: 'weave', sc: 70, st: .45, rough: .5, sheen: .7, metal: .15 }, canvas: { tex: 'weave', sc: 80, st: .6, rough: .9, sheen: .3 },
  stretch: { tex: 'knit', sc: 400, st: .18, rough: .45, sheen: .5 }, satin: { tex: 'satin', sc: 120, st: .12, rough: .3, sheen: 1, sheenRough: .2 },
  tights: { tex: 'knit', sc: 500, st: .12, rough: .5, sheen: .7 }, plate: { tex: 'brushed', sc: 30, st: .18, rough: .3, metal: .85, cc: .35, ccr: .2 },
  leather: { tex: 'leather', sc: 90, st: .5, rough: .5, cc: .25, ccr: .35 }, leatherJacket: { tex: 'leather', sc: 60, st: .6, rough: .48, cc: .2, ccr: .4 },
  sneaker: { tex: 'knit', sc: 200, st: .35, rough: .7, sheen: .3 }, velvet: { tex: 'fleece', sc: 300, st: .25, rough: .95, sheen: 1, sheenRough: .5 },
  satinTrim: { tex: 'satin', sc: 160, st: .15, rough: .3, sheen: 1 }, glove: { tex: 'leather', sc: 160, st: .45, rough: .45, cc: .3, ccr: .3 },
};
function makeMat(kind, color, extra = {}) {
  const D = MAT[kind] || MAT.cotton;
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: D.rough, metalness: D.metal || 0, sheen: (D.sheen || 0) * .6, sheenRoughness: D.sheenRough ?? .6,
    sheenColor: new THREE.Color(D.sheenColor || color).multiplyScalar(D.sheenColor ? 1 : 1.25), clearcoat: D.cc || 0, clearcoatRoughness: D.ccr ?? .5, vertexColors: true, ...extra });
  return addDetail(m, D.tex, D.sc, D.st);
}
const metalMat = (c, r = .22) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: r, clearcoat: .3, clearcoatRoughness: .2 });

/* ---------------- modeler jobs (worker with main-thread fallback) ---------------- */
let worker = null, jobId = 0; const pending = new Map();
function runJob(model, only, layersOnly) {
  if (worker === null) { try { worker = new Worker(new URL('./modeler_worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { const p = pending.get(e.data.id); pending.delete(e.data.id); e.data.error ? p.rej(e.data.error) : p.res(e.data.res); }; worker.onerror = (e) => { console.warn('modeler worker failed, using main thread', e.message); worker = false; for (const [id, p] of pending) { pending.delete(id); runJob(p.model, p.only, p.layersOnly).then(p.res, p.rej); } }; } catch (e) { worker = false; } }
  if (!worker) return new Promise(r => setTimeout(() => { const m = { ...model, meshes: only ? model.meshes.filter(x => only.includes(x.name)) : model.meshes, layers: layersOnly ? model.layers : [] }; r(buildModel(m, layersOnly || null)); }, 0));
  const id = ++jobId; return new Promise((res, rej) => { pending.set(id, { res, rej, model, only, layersOnly }); worker.postMessage({ id, model, only, layersOnly }); });
}

/* ---------------- figure assembly ---------------- */
let bodyCache = { key: null, res: null }, garmentCache = { key: null, res: null }, figure = null, rig = null, building = null;
const bodyKey = C => JSON.stringify([C.build, C.muscle, C.weight, C.shoulders, C.skin, C.lips, C.brow, C.browThick, C.makeup, C.fs, C.hairCol, C.hair === 'buzz']);
const garmentKey = (C, O) => JSON.stringify([C.build, C.muscle, C.weight, C.shoulders, O.top, O.bottom, O.shoes, O.outer, [...O.acc].sort()]);
function toGeo(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(m.sw, 4)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  return g;
}
const LAYER_COLOR = { top: 'pri', vest: 'out', plate: 'pri', bottom: 'sec', tights: 'sec', greaves: 'pri', shoes: 'shoe', outer: 'out', belt: '#2a1d14', scarf: 'trim', sash: 'trim', holster: '#2e2016' };
async function ensureFigure(sceneKey = 'mirror', progress) {
  const C = cap(), O = sceneOutfit(sceneKey);
  const model = captainModel(C, O); model.layers = garmentLayers(O); model.offsetAdd = window.__offAdd ?? .004;
  const bk = bodyKey(C), gk = garmentKey(C, O);
  if (bodyCache.key !== bk) { progress && progress('Sculpting your captain…'); bodyCache = { key: bk, res: await runJob(model, ['body', 'head', 'hands'], null) }; }
  if (garmentCache.key !== gk) { progress && progress('Tailoring the outfit…'); garmentCache = { key: gk, res: await runJob(model, [], model.layers.map(l => l.name)) }; }
  assemble(C, O, model);
}
function assemble(C, O, model) {
  if (figure) { figure.parent && figure.parent.remove(figure); figure.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  figure = new THREE.Group(); figure.name = 'captain';
  const bones = {}, list = [];
  for (const b of model.bones) { const bone = new THREE.Bone(); bone.name = b.name; const par = b.parent ? model.bones.find(q => q.name === b.parent) : null; bone.position.set(b.p[0] - (par ? par.p[0] : 0), b.p[1] - (par ? par.p[1] : 0), b.p[2] - (par ? par.p[2] : 0)); bones[b.name] = bone; list.push(bone); if (b.parent) bones[b.parent].add(bone); }
  figure.add(bones.root); figure.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list);
  const col = O.c, gloves = O.acc.includes('gloves'), mats = {};
  const matFor = (name, kind, color) => mats[name] || (mats[name] = makeMat(kind, color));
  const addSkinned = (m, mat) => { const mesh = new THREE.SkinnedMesh(toGeo(m), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; figure.add(mesh); mesh.bind(skeleton); return mesh; };
  for (const m of bodyCache.res.meshes) {
    if (m.name === 'hands' && gloves) addSkinned(m, matFor('glove', 'glove', '#18161a'));
    else addSkinned(m, matFor('skin', 'skin', '#ffffff'));
  }
  const layerDefs = Object.fromEntries(model.layers.map(l => [l.name, l]));
  for (const m of garmentCache.res.meshes) {
    const L = layerDefs[m.name]; if (!L) continue;
    let c = LAYER_COLOR[m.name] || 'pri'; if (m.name === 'bottom' && O.bottom === 'flight') c = 'pri';
    addSkinned(m, matFor('L_' + m.name, L.material, c.startsWith('#') ? c : col[c]));
  }
  const headPos = new V3(...model.bones.find(b => b.name === 'head').p);
  rig = { bones, skeleton, eyes: [], lids: [], headPos, rest: {} };
  for (const n of ['mouthL', 'mouthR', 'browL', 'browR', 'cheekL', 'cheekR']) rig.rest[n] = bones[n].position.clone();
  const es = 1 + ((C.fs || {}).eyes || 0) * .1, er = .0122 * es;
  const skinLid = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(C.skin).multiplyScalar(.9), roughness: .5, sheen: .3, sheenColor: new THREE.Color('#ff9a7a') });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#0c0806', roughness: .6, map: strandTexture(), alphaTest: .3, side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.copy(new V3(.032 * s, 1.629, .066).sub(headPos)); bones.head.add(g);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(er, 48, 32), new THREE.MeshPhysicalMaterial({ map: irisTex(C.eye), roughness: .08, clearcoat: 1, clearcoatRoughness: .02 })); g.add(eye); rig.eyes.push(eye);
    const up = new THREE.Group(), lo = new THREE.Group(); g.add(up, lo);
    up.add(new THREE.Mesh(new THREE.SphereGeometry(er * 1.09, 40, 16, 0, 2 * PI, 0, .98), skinLid));
    lo.add(new THREE.Mesh(new THREE.SphereGeometry(er * 1.08, 40, 12, 0, 2 * PI, PI - .95, .95), skinLid));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(er * 1.09 * Math.sin(.98), C.makeup === 'liner' ? .0011 : .0006, 6, 40, PI * 1.05), new THREE.MeshStandardMaterial({ color: '#120a08', roughness: .7 }));
    ring.rotation.set(PI / 2, 0, -PI * .025); ring.position.y = er * 1.09 * Math.cos(.98); up.add(ring);
    const lp = [], lu = [], li = [];
    for (let k = 0; k < 34; k++) {
      const a = PI * (.06 + k / 33 * .88), rr = er * 1.09 * Math.sin(.98), x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = er * 1.09 * Math.cos(.98), out = new V3(x, 0, z).normalize(), L = .0055 * (.7 + Math.sin(k / 33 * PI) * .5), side = new V3(-out.z, 0, out.x).multiplyScalar(.0012);
      const base = new V3(x, y, z), tip = base.clone().add(out.clone().multiplyScalar(L * .7)).add(new V3(0, L * .6, 0)), b = lp.length / 3;
      for (const [p, u, v] of [[base.clone().sub(side), 0, 0], [base.clone().add(side), 1, 0], [tip.clone().sub(side), 0, 1], [tip.clone().add(side), 1, 1]]) { lp.push(p.x, p.y, p.z); lu.push(u, v); }
      li.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2)); lg.setIndex(li); lg.computeVertexNormals();
    up.add(new THREE.Mesh(lg, lashMat));
    rig.lids.push({ up, lo, side: s });
  }
  if (O.head !== 'helmet' && C.hair) {
    const covered = O.head === 'hood' || O.head === 'cap' || O.head === 'beret';
    const style = covered && !['pixie', 'buzz', 'undercut', 'crest'].includes(C.hair) ? (['long', 'wavy', 'sidesweep', 'lob'].includes(C.hair) ? C.hair : 'bob') : C.hair;
    const hg = buildHair(style, covered ? 'none' : C.fringe, headPos.toArray());
    if (hg) {
      const tex = strandTexture();
      const hm = new THREE.MeshPhysicalMaterial({ color: C.hairCol, map: tex, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: .4,
        sheen: 1, sheenRoughness: .3, sheenColor: new THREE.Color(C.hairHi), anisotropy: hg.attributes.tangent ? .7 : 0, anisotropyRotation: PI / 2, specularIntensity: .6 });
      const hair = new THREE.Mesh(hg, hm); hair.castShadow = true; hair.receiveShadow = true;
      hair.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .42 });
      bones.head.add(hair); rig.hair = hair;
    }
  }
  headwear(bones, headPos, O, C);
  accessories(bones, model, O);
  rig.mats = mats;
  figure.scale.setScalar(C.height || 1);
  stage.add(figure);
  seat.visible = C.pose === 'pilot';
  curPose = null;
}
function irisTex(color) {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#d8b0a8'); g.addColorStop(.12, '#f1ebe4'); g.addColorStop(.25, '#f6f2ee'); g.addColorStop(.38, '#f1ebe4'); g.addColorStop(.5, '#d8b0a8'); g.addColorStop(1, '#d8b0a8');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(190,70,70,.22)'; x.lineWidth = .7;
  for (let i = 0; i < 26; i++) { x.beginPath(); let px = W * .25 + W * (.12 + Math.random() * .06) * (i % 2 ? 1 : -1), py = Math.random() * H; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (W * .25 - px) * .25 + (Math.random() - .5) * 8; py += (Math.random() - .5) * 14; x.lineTo(px, py); } x.stroke(); }
  const cx = W * .25, cy = H / 2, R = 52, c = new THREE.Color(color);
  const ig = x.createRadialGradient(cx, cy, 6, cx, cy, R); ig.addColorStop(0, '#000'); ig.addColorStop(.3, `#${c.clone().multiplyScalar(.6).getHexString()}`); ig.addColorStop(.75, `#${c.getHexString()}`); ig.addColorStop(.93, `#${c.clone().multiplyScalar(.45).getHexString()}`); ig.addColorStop(1, 'rgba(20,14,10,.9)');
  x.fillStyle = ig; x.beginPath(); x.ellipse(cx, cy, R, R * .98, 0, 0, 7); x.fill();
  for (let i = 0; i < 160; i++) { const a = Math.random() * 2 * PI, r0 = 16 + Math.random() * 6, r1 = R * (.7 + Math.random() * .28); x.strokeStyle = `rgba(${Math.random() < .5 ? '255,240,210' : '20,12,8'},${.08 + Math.random() * .16})`; x.lineWidth = .8; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a + (Math.random() - .5) * .1) * r1, cy + Math.sin(a) * r1); x.stroke(); }
  x.fillStyle = '#050403'; x.beginPath(); x.arc(cx, cy, 15, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function attach(bone, worldPos, obj) { const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert(); obj.position.copy(worldPos.clone().applyMatrix4(inv)); bone.add(obj); return obj; }
const ray = new THREE.Raycaster();
function surfacePoint(from, dir) { ray.set(from, dir.clone().normalize()); const hits = ray.intersectObjects(figure.children.filter(o => o.isSkinnedMesh), false); return hits.length ? hits[0].point : null; }
function accessories(bones, model, O) {
  const acc = new Set(O.acc), gold = metalMat(O.c.trim), steel = metalMat('#9aa0a8', .3);
  figure.updateMatrixWorld(true);
  const S = (geo, mat, bone, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; attach(bones[bone], p, m); return m; };
  if (acc.has('earrings')) for (const s of [1, -1]) { S(new THREE.SphereGeometry(.0028, 16, 12), gold, 'head', new V3(.079 * s, 1.598, -.004)); S(new THREE.TorusGeometry(.005, .0009, 8, 24), gold, 'head', new V3(.08 * s, 1.59, -.004)).rotation.y = PI / 2; }
  if (acc.has('necklace')) { const n = S(new THREE.TorusGeometry(.068, .0011, 8, 64), gold, 'chest', new V3(0, 1.405, .012)); n.rotation.x = PI / 2 - .42; n.scale.set(1.05, 1, .95); const p = surfacePoint(new V3(0, 1.36, .4), new V3(0, 0, -1)); if (p) S(new THREE.OctahedronGeometry(.007), metalMat('#e8f4ff', .05), 'chest', p.add(new V3(0, 0, .004))); }
  if (O.top === 'uniform' || O.top === 'regal') for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const p = surfacePoint(new V3(.045 * s, 1.11 + i * .055, .4), new V3(0, 0, -1)); if (p) { const b = S(new THREE.CylinderGeometry(.0055, .0055, .003, 20), gold, 'chest', p.add(new V3(0, 0, .0012))); b.rotation.x = PI / 2; } }
  if (O.top === 'flight' || O.outer === 'bomber') { const pts = []; for (let y = 1.0; y <= 1.44; y += .02) { const p = surfacePoint(new V3(0, y, .4), new V3(0, 0, -1)); if (p) pts.push(p.add(new V3(0, 0, .0015))); } if (pts.length > 4) { const inv = new THREE.Matrix4().copy(bones.chest.matrixWorld).invert(); bones.chest.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().applyMatrix4(inv))), 40, .0018, 6), steel)); } }
  if (acc.has('insignia') || O.top === 'uniform') for (const s of [1, -1]) { const p = surfacePoint(new V3(.13 * s, 1.6, -.01), new V3(0, -1, 0)); if (p) { const b = S(new THREE.BoxGeometry(.05, .006, .06), gold, 'chest', p.add(new V3(0, .003, 0))); b.rotation.z = -s * .22; for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(.0045), metalMat('#f6e0a0', .1)); st.position.set(0, .004, -.018 + k * .016); st.scale.y = .4; b.add(st); } } }
  if (acc.has('belt')) { const p = surfacePoint(new V3(0, 1.0, .4), new V3(0, 0, -1)); if (p) S(new THREE.BoxGeometry(.04, .03, .006), gold, 'hips', p.add(new V3(0, 0, .003))); }
  if (acc.has('wristcomm')) { const p = surfacePoint(new V3(.5, .95, -.02), new V3(-1, 0, 0)); if (p) { const w = S(new THREE.BoxGeometry(.012, .045, .035), steel, 'l_forearm', p.add(new V3(.005, 0, 0))); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.028, .034), new THREE.MeshBasicMaterial({ color: '#5ae6ff' })); sc.rotation.y = PI / 2; sc.position.x = .0062; w.add(sc); } }
  if (acc.has('pauldron')) { const m = S(new THREE.SphereGeometry(.085, 32, 16, 0, 2 * PI, 0, PI / 2.2), metalMat(O.c.pri, .3), 'l_upperarm', new V3(.17, 1.43, -.015)); m.rotation.z = -.5; m.scale.set(1, .7, 1.05); }
}
function headwear(bones, headPos, O) {
  const h = O.head; if (h === 'none') return;
  const Cc = new V3(0, 1.637, -.014), trim = metalMat(O.c.trim), dark = new THREE.MeshPhysicalMaterial({ color: '#202228', roughness: .4, metalness: .3, clearcoat: .5 });
  const add = (geo, mat, p, rot) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.position.copy(p.clone().sub(headPos)); if (rot) m.rotation.set(...rot); bones.head.add(m); return m; };
  if (h === 'helmet') { add(new THREE.SphereGeometry(.128, 48, 32, 0, 2 * PI, 0, 2.15), new THREE.MeshPhysicalMaterial({ color: '#e6e6ea', roughness: .25, clearcoat: 1, clearcoatRoughness: .08 }), Cc.clone()); add(new THREE.SphereGeometry(.131, 48, 24, PI / 2 - .9, 1.8, .9, 1.0), new THREE.MeshPhysicalMaterial({ color: '#1a2230', roughness: .02, metalness: .9, clearcoat: 1 }), Cc.clone()); }
  if (h === 'headset') { add(new THREE.TorusGeometry(.1, .005, 10, 48, PI), dark, Cc.clone().add(new V3(0, .005, -.005))); for (const s of [1, -1]) add(new THREE.CylinderGeometry(.026, .026, .016, 32), dark, new V3(.083 * s, 1.62, -.006), [0, 0, PI / 2]); add(new THREE.CylinderGeometry(.002, .002, .09, 8), dark, new V3(.07, 1.585, .05), [1.2, .6, 0]); add(new THREE.SphereGeometry(.004, 12, 8), new THREE.MeshBasicMaterial({ color: '#5ae6ff' }), new V3(.035, 1.57, .085)); }
  if (h === 'circlet') { add(new THREE.TorusGeometry(.083, .0018, 8, 64), trim, new V3(0, 1.678, -.004), [PI / 2 - .32, 0, 0]).scale.set(1, 1.17, 1); add(new THREE.OctahedronGeometry(.007), metalMat('#cfe8ff', .02), new V3(0, 1.695, .094)); }
  if (h === 'crown') { add(new THREE.CylinderGeometry(.088, .09, .03, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: O.c.trim, metalness: 1, roughness: .22, side: THREE.DoubleSide }), new V3(0, 1.71, -.01), [-.12, 0, 0]); for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI; add(new THREE.ConeGeometry(.008, .034 + (i % 2) * .016, 12), trim, new V3(Math.sin(a) * .088, 1.735 + (i % 2 ? .006 : 0) + Math.cos(a) * .01, Math.cos(a) * .088 - .01)); } add(new THREE.OctahedronGeometry(.009), new THREE.MeshPhysicalMaterial({ color: '#c0281a', roughness: .05, clearcoat: 1 }), new V3(0, 1.712, .09)); }
  if (h === 'beret') { const m = add(new THREE.SphereGeometry(.1, 40, 24), makeMat('wool', O.c.sec, { vertexColors: false }), new V3(.012, 1.712, -.016)); m.scale.set(1.08, .36, 1.04); m.rotation.z = -.2; add(new THREE.CylinderGeometry(.009, .009, .002, 24), trim, new V3(.05, 1.72, .07), [1.1, 0, -.3]); }
  if (h === 'cap') { add(new THREE.SphereGeometry(.093, 40, 20, 0, 2 * PI, 0, PI / 2), makeMat('cotton', O.c.out, { vertexColors: false }), new V3(0, 1.662, -.012)); const br = add(new THREE.CylinderGeometry(.07, .07, .004, 32, 1, false, -PI / 2, PI), makeMat('cotton', O.c.out, { vertexColors: false }), new V3(0, 1.666, .07)); br.scale.z = 1.1; }
  if (h === 'goggles') { add(new THREE.TorusGeometry(.094, .006, 8, 48), makeMat('leather', '#2a1e14', { vertexColors: false }), new V3(0, 1.69, -.01), [PI / 2 - .28, 0, 0]); for (const s of [1, -1]) { add(new THREE.CylinderGeometry(.021, .021, .014, 32), metalMat('#8a7048', .3), new V3(.033 * s, 1.703, .088), [PI / 2 - .55, 0, 0]); add(new THREE.CircleGeometry(.017, 32), new THREE.MeshPhysicalMaterial({ color: '#2a3a3a', roughness: .02, metalness: .6, clearcoat: 1 }), new V3(.033 * s, 1.707, .096), [-.55, 0, 0]); } }
  if (h === 'hood') add(new THREE.SphereGeometry(.118, 48, 28, PI / 2 + .7, 2 * PI - 1.4, 0, 2.3), makeMat('wool', O.c.out, { vertexColors: false, side: THREE.DoubleSide }), new V3(0, 1.645, -.03));
}

/* ---------------- poses + expressions ---------------- */
const P = (o) => Object.assign({ hips: [0, 0, 0], hy: 0, spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], lS: [0, 0, .06], lE: [-.12, 0, 0], rS: [0, 0, -.06], rE: [-.12, 0, 0], lH: [0, 0, 0], rH: [0, 0, 0], lHp: [0, 0, .02], lK: [0, 0, 0], rHp: [0, 0, -.02], rK: [0, 0, 0], lF: [0, 0, 0], rF: [0, 0, 0] }, o);
const POSE = {
  idle: P({ lS: [.04, 0, .05], rS: [.04, 0, -.05], lE: [-.22, 0, 0], rE: [-.22, 0, 0], hips: [0, 0, .015], rHp: [-.03, 0, -.04], rK: [.06, 0, 0] }),
  confident: P({ hips: [0, 0, .04], spine: [0, 0, -.04], lS: [.15, 0, .7], lE: [0, 0, -1.6], rS: [.15, 0, -.7], rE: [0, 0, 1.6], lHp: [0, 0, .09], rHp: [0, 0, -.07], head: [-.03, 0, .02] }),
  crossed: P({ lS: [-.45, -.75, .12], lE: [-2.05, 0, 0], rS: [-.35, .75, -.12], rE: [-1.95, 0, 0], head: [-.02, .1, 0], lHp: [0, 0, .05], rHp: [0, 0, -.05] }),
  salute: P({ rS: [-.25, .3, -1.42], rE: [0, 0, 2.3], rH: [0, 0, .2], lS: [.02, 0, .06], lE: [-.1, 0, 0], head: [-.03, 0, 0] }),
  wave: P({ rS: [0, 0, -1.2], rE: [0, 0, -1.25], lS: [.05, 0, .06], lE: [-.25, 0, 0], head: [0, -.1, -.05] }),
  victory: P({ rS: [0, 0, -2.7], rE: [0, 0, -.15], lS: [.1, 0, .6], lE: [0, 0, -1.55], head: [-.1, 0, -.05], spine: [-.03, 0, .02] }),
  point: P({ rS: [-1.42, .1, -.08], rE: [-.05, 0, 0], lS: [.15, 0, .7], lE: [0, 0, -1.6], spine: [0, -.16, 0], head: [0, .14, 0], lHp: [-.14, 0, .05], lK: [.14, 0, 0] }),
  thinking: P({ rS: [-.5, .45, -.05], rE: [-2.2, 0, 0], rH: [.3, 0, 0], lS: [-.35, -.65, .05], lE: [-1.55, 0, 0], head: [.08, .08, .1], hips: [0, 0, -.03] }),
  hero: P({ lS: [.05, 0, .28], rS: [.05, 0, -.28], lE: [-.2, 0, -.15], rE: [-.2, 0, .15], lHp: [0, 0, .17], rHp: [0, 0, -.17], lF: [0, 0, -.17], rF: [0, 0, .17], head: [-.05, 0, 0], spine: [-.03, 0, 0] }),
  bow: P({ spine: [.4, 0, 0], neck: [.15, 0, 0], rS: [-.7, .5, -.1], rE: [-1.6, 0, 0], lS: [.45, 0, .35], lE: [-.3, 0, 0], hips: [.07, 0, 0], rHp: [-.1, 0, 0], lHp: [.16, 0, .05], lK: [.22, 0, 0] }),
  lean: P({ hips: [0, 0, .08], spine: [0, .1, -.1], lS: [.05, 0, .06], lE: [-.2, 0, 0], rS: [0, 0, -.62], rE: [0, 0, 1.5], lHp: [0, 0, -.04], rHp: [0, 0, -.16], rK: [.28, 0, 0], head: [0, -.1, .08] }),
  pilot: P({ hy: -.43, spine: [-.1, 0, 0], lHp: [-1.5, 0, .1], rHp: [-1.5, 0, -.1], lK: [1.45, 0, 0], rK: [1.45, 0, 0], lF: [.05, 0, 0], rF: [.05, 0, 0], lS: [-.55, 0, .16], lE: [-.9, 0, 0], rS: [-.55, 0, -.16], rE: [-.9, 0, 0] }),
};
const JMAP = { hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', lS: 'l_upperarm', lE: 'l_forearm', lH: 'l_hand', rS: 'r_upperarm', rE: 'r_forearm', rH: 'r_hand', lHp: 'l_thigh', lK: 'l_shin', lF: 'l_foot', rHp: 'r_thigh', rK: 'r_shin', rF: 'r_foot' };
const EXPR = {
  neutral: {}, soft: { m: [.0008, .0012, -.0008], ck: [0, .0008, .0005] },
  smile: { m: [.0022, .003, -.0022], ck: [0, .002, .0014], lo: .18, jaw: .015 }, laugh: { m: [.0028, .004, -.0026], ck: [0, .0028, .0018], lo: .32, up: .22, jaw: .09, br: [0, .0012, 0] },
  smirk: { mL: [.0024, .003, -.0018], ck: [0, .0008, .0008], brL: [0, .0016, 0] }, determined: { br: [-.0008, -.002, .0004], up: .12, m: [0, -.0003, 0] },
  fierce: { br: [-.0012, -.0032, .0006], up: .22, lo: .15, m: [-.0004, -.0009, 0] }, surprised: { br: [0, .004, 0], up: -.22, jaw: .08 },
  wink: { m: [.0018, .0026, -.0018], ck: [0, .0016, .0012], winkR: true }, thinking: { brL: [0, .0028, 0], brR: [0, -.001, 0], mR: [-.0004, -.0005, 0], look: [.22, .16] },
  sad: { brRot: .2, br: [0, .0008, 0], m: [0, -.002, .0004], up: .12, look: [0, -.14] }, serene: { up: .5, m: [.0008, .0012, -.0008] },
};

/* ---------------- stage ---------------- */
let renderer, scene, camera, composer, gtao, bokeh, bloom, grainPass, stage, seat, curPose = null, raf = 0, open = false, yaw = 0, camMode = 'full', previewScene = 'mirror';
let blinkT = 2, blink = 0, saccade = [0, 0], saccT = 1, t0 = performance.now(), last = performance.now();
const CAMS = { full: { y: .98, d: 3.9, fov: 28, look: .92 }, upper: { y: 1.5, d: 1.75, fov: 26, look: 1.42 }, face: { y: 1.62, d: .62, fov: 24, look: 1.6 } };
const camCur = { ...CAMS.full };
const GrainShader = { uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float t; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + t) * 43758.5453); } void main(){ vec4 c = texture2D(tDiffuse, vUv); float v = smoothstep(1.15, .35, length(vUv - .5) * 1.4); c.rgb *= mix(.72, 1.0, v); c.rgb += (h(vUv * 1000.0) - .5) * .018; gl_FragColor = c; }' };
function initStage() {
  if (renderer) return;
  const cv = document.getElementById('wardCanvas');
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.5, Perf.ratio())); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = .9; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  RectAreaLightUniformsLib.init();
  scene = new THREE.Scene(); scene.background = new THREE.Color('#07070a');
  camera = new THREE.PerspectiveCamera(28, 1, .03, 40);
  scene.add(chamberGroup());
  stage = new THREE.Group(); scene.add(stage);
  const key = new THREE.SpotLight(0xffe6cc, 60, 14, .42, .85, 2); key.position.set(1.8, 3.6, 2.6); key.target.position.set(0, 1.25, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.00015; key.shadow.normalBias = .015; key.shadow.camera.near = 1; key.shadow.camera.far = 8; scene.add(key, key.target);
  const softbox = new THREE.RectAreaLight(0xfff1e0, 9, 1.2, 1.6); softbox.position.set(-1.6, 1.8, 2.0); softbox.lookAt(0, 1.35, 0); scene.add(softbox);
  const rimL = new THREE.RectAreaLight(0x9fc4ff, 14, .35, 2.2); rimL.position.set(-1.4, 1.6, -1.6); rimL.lookAt(0, 1.3, 0); scene.add(rimL);
  const rimR = new THREE.RectAreaLight(0xffc890, 10, .35, 2.2); rimR.position.set(1.5, 1.6, -1.5); rimR.lookAt(0, 1.3, 0); scene.add(rimR);
  scene.add(new THREE.HemisphereLight(0xbfc8ff, 0x2a1e16, .25));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene(), .02).texture; scene.environmentIntensity = .55;
  seat = new THREE.Group(); const sm = new THREE.MeshPhysicalMaterial({ color: '#1c1e24', roughness: .35, metalness: .6, clearcoat: .4 });
  for (const [g, p, r] of [[new THREE.BoxGeometry(.52, .08, .52), [0, .46, .02]], [new THREE.BoxGeometry(.52, .8, .08), [0, .88, -.25], [-.12, 0, 0]], [new THREE.CylinderGeometry(.06, .16, .42, 24), [0, .21, 0]]]) { const m = new THREE.Mesh(g, sm); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = m.receiveShadow = true; seat.add(m); }
  scene.add(seat);
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, 1, 1); gtao.blendIntensity = .85; gtao.updateGtaoMaterial({ radius: .12, distanceExponent: 1.6, thickness: 1.2, scale: 1 }); composer.addPass(gtao);
  bokeh = new BokehPass(scene, camera, { focus: 1, aperture: .0012, maxblur: .008 }); bokeh.enabled = false; composer.addPass(bokeh);
  bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .22, .5, .92); composer.addPass(bloom);
  grainPass = new ShaderPass(GrainShader); composer.addPass(grainPass);
  composer.addPass(new OutputPass());
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, yaw }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag) yaw = drag.yaw + (e.clientX - drag.x) * .008; });
  cv.addEventListener('pointerup', () => drag = null);
  cv.addEventListener('wheel', e => { e.preventDefault(); const order = ['full', 'upper', 'face'], i = order.indexOf(camMode); camMode = order[Math.max(0, Math.min(2, i + (e.deltaY < 0 ? 1 : -1)))]; if (tab === 'pose') panel(); }, { passive: false });
}
function chamberGroup() {
  const g = new THREE.Group();
  const nm = detailTex('panel').clone(); nm.repeat.set(6, 3); nm.needsUpdate = true;
  const wallMat = new THREE.MeshPhysicalMaterial({ color: '#16161b', roughness: .38, metalness: .75, normalMap: nm, normalScale: new THREE.Vector2(.6, .6), clearcoat: .2, side: THREE.BackSide });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.6, 6, 1, true), wallMat); walls.position.y = 1.8; walls.rotation.y = PI / 6; g.add(walls);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.45, 6), new THREE.MeshPhysicalMaterial({ color: '#0e0d10', roughness: .16, metalness: .25, clearcoat: .6, clearcoatRoughness: .1 })); floor.rotation.x = -PI / 2; floor.rotation.z = PI / 6; floor.receiveShadow = true; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(3.45, 6), new THREE.MeshPhysicalMaterial({ color: '#121216', roughness: .5, metalness: .6 })); ceil.rotation.x = PI / 2; ceil.position.y = 3.6; g.add(ceil);
  const lightMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffe2bc', emissiveIntensity: 3.2 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + PI / 3, s = new THREE.Mesh(new THREE.BoxGeometry(.05, 3.2, .05), lightMat); s.position.set(Math.cos(a) * 3.28, 1.8, Math.sin(a) * 3.28); g.add(s); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .02, 12, 96), lightMat); ring.rotation.x = PI / 2; ring.position.y = 3.55; g.add(ring);
  const goldM = new THREE.MeshPhysicalMaterial({ color: '#b8913a', metalness: 1, roughness: .25 });
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(.95, .98, .06, 96), new THREE.MeshPhysicalMaterial({ color: '#151418', roughness: .3, metalness: .4, clearcoat: .7 })); plat.position.y = -.03; plat.receiveShadow = true; g.add(plat);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(.965, .008, 8, 128), goldM); edge.rotation.x = PI / 2; g.add(edge);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(.99, .004, 6, 128), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf80', emissiveIntensity: 2 })); glowRing.rotation.x = PI / 2; glowRing.position.y = -.055; g.add(glowRing);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, .06), goldM); frame.position.set(0, 1.35, -3.0); g.add(frame);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2), new THREE.MeshPhysicalMaterial({ color: '#202630', roughness: .02, metalness: 1 })); glass.position.set(0, 1.35, -2.96); g.add(glass);
  for (const s of [1, -1]) { const al = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.4, .5), new THREE.MeshPhysicalMaterial({ color: '#0c0c10', roughness: .6, metalness: .3, side: THREE.BackSide })); al.position.set(s * 2.05, 1.35, -2.55); al.rotation.y = -s * PI / 3; g.add(al); }
  return g;
}
function envScene() { const s = new THREE.Scene(); s.background = new THREE.Color('#050506'); s.add(chamberGroup()); s.add(new THREE.AmbientLight(0xffffff, .4)); const p = new THREE.PointLight(0xffe2c0, 30, 8); p.position.set(0, 3, 0); s.add(p); return s; }

/* ---------------- animation ---------------- */
function applyPose(k, t) {
  if (!rig) return;
  const C = cap(), tgt = POSE[C.pose] || POSE.idle, B = rig.bones;
  if (!curPose) curPose = clone(tgt);
  for (const j in JMAP) for (let i = 0; i < 3; i++) curPose[j][i] += (tgt[j][i] - curPose[j][i]) * k;
  curPose.hy += (tgt.hy - curPose.hy) * k;
  for (const j in JMAP) { const r = curPose[j]; B[JMAP[j]].rotation.set(r[0], r[1], r[2]); }
  const br = Math.sin(t * 1.35) * .008, sway = Math.sin(t * .37) * .012;
  B.hips.position.y = .97 + curPose.hy;
  if (C.pose !== 'pilot') { B.chest.rotation.x += br; B.spine.rotation.x -= br * .4; B.hips.rotation.z += sway * .5; B.spine.rotation.z -= sway * .6; B.head.rotation.y += Math.sin(t * .23) * .035; B.head.rotation.x += Math.sin(t * .31) * .01; B.l_upperarm.rotation.z += br; B.r_upperarm.rotation.z -= br; }
  if (C.pose === 'wave') B.r_forearm.rotation.z = -1.25 + Math.sin(t * 6.5) * .32;
  const E = EXPR[C.expr] || {};
  const setB = (n, v) => { const r = rig.rest[n]; if (!v) return B[n].position.copy(r); const mx = n.endsWith('R') ? -1 : 1; B[n].position.set(r.x + v[0] * mx, r.y + v[1], r.z + v[2]); };
  setB('mouthL', E.mL || E.m); setB('mouthR', E.mR || E.m); setB('browL', E.brL || E.br); setB('browR', E.brR || E.br); setB('cheekL', E.ck); setB('cheekR', E.ck);
  B.browL.rotation.z = E.brRot ? -E.brRot : 0; B.browR.rotation.z = E.brRot ? E.brRot : 0;
  B.jaw.rotation.x += ((E.jaw || 0) - B.jaw.rotation.x) * .2;
  for (const L of rig.lids) {
    const wink = E.winkR && L.side < 0 ? 1 : 0, close = Math.max(blink, wink), base = (E.up || 0) * .8;
    const up = base + close * (1 - base) * 1.02;
    L.up.rotation.x += (up * .95 - L.up.rotation.x) * (blink > 0 ? .6 : .2);
    L.lo.rotation.x += (-(E.lo || 0) * .45 - close * .12 - L.lo.rotation.x) * .3;
  }
  const look = E.look || [0, 0];
  for (const e of rig.eyes) { e.rotation.y += ((look[0] + saccade[0]) - e.rotation.y) * .35; e.rotation.x += ((-look[1] - saccade[1]) - e.rotation.x) * .35; }
  if (C.pose !== 'pilot') { figure.updateMatrixWorld(true); const a = new V3(), b = new V3(); B.l_foot.getWorldPosition(a); B.r_foot.getWorldPosition(b); const low = Math.min(a.y, b.y) / figure.scale.y - .085; B.hips.position.y -= low; }
}
function frame() {
  if (!open) return; raf = requestAnimationFrame(frame);
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
  const wrap = document.getElementById('wardStage'), w = wrap.clientWidth, h = wrap.clientHeight, pr = renderer.getPixelRatio();
  if (renderer.domElement.width !== Math.round(w * pr) || renderer.domElement.height !== Math.round(h * pr)) { renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  blinkT -= dt; if (blinkT < 0 && blink <= 0) { blink = 1; blinkT = 2.2 + Math.random() * 3.5; } if (blink > 0) blink = Math.max(0, blink - dt * 7);
  saccT -= dt; if (saccT < 0) { saccade = [(Math.random() - .5) * .14, (Math.random() - .5) * .08]; saccT = .6 + Math.random() * 1.8; }
  applyPose(Math.min(1, dt * 7), t);
  stage.rotation.y = yaw; seat.rotation.y = yaw;
  const C = cap(), T = CAMS[camMode], hs = C.height || 1, seated = C.pose === 'pilot' && camMode !== 'full' ? .43 : 0;
  for (const k of ['y', 'd', 'fov', 'look']) camCur[k] += (T[k] - camCur[k]) * Math.min(1, dt * 5);
  camera.fov = camCur.fov; camera.updateProjectionMatrix();
  camera.position.set(0, (camCur.y - seated) * (camMode === 'full' ? 1 : hs), camCur.d); camera.lookAt(0, (camCur.look - seated) * (camMode === 'full' ? 1 : hs), 0);
  bokeh.enabled = camMode !== 'full'; if (bokeh.enabled) bokeh.uniforms.focus.value = camCur.d;
  grainPass.uniforms.t.value = t % 10;
  composer.render(dt);
}

/* ---------------- UI ---------------- */
let tab = 'look';
const sw = (key, list, cur) => `<div class="wsw">${list.map(c => `<button class="sw ${c === cur ? 'on' : ''}" style="background:${c}" data-w="set" data-k="${key}" data-v="${c}"></button>`).join('')}<label class="sw pick" title="Custom colour"><input type="color" value="${cur}" data-w="color" data-k="${key}">+</label></div>`;
const chips = (key, obj, cur, path = 'set') => `<div class="wchips">${Object.entries(obj).map(([k, v]) => `<button class="chip ${k === cur ? 'on' : ''}" data-w="${path}" data-k="${key}" data-v="${k}">${v}</button>`).join('')}</div>`;
const slider = (label, key, val, min, max, step = .01, fmt = v => Math.round(v * 100)) => `<div class="wl">${label} <span class="dim">${fmt(val)}</span></div><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-w="range" data-k="${key}">`;
function panel() {
  const C = cap(), O = C.outfit, bd = BUILD_DEFAULTS[C.build];
  let h = `<div class="wtabs">${['look', 'face', 'hair', 'outfit', 'pose', 'scenes'].map(t => `<button class="${t === tab ? 'on' : ''}" data-w="tab" data-v="${t}">${{ look: 'Body', face: 'Face', hair: 'Hair', outfit: 'Wardrobe', pose: 'Pose', scenes: 'Scenes' }[t]}</button>`).join('')}</div><div class="wbody">`;
  if (tab === 'look') h += `<div class="wl">Name</div><input class="winput" maxlength="28" value="${C.name.replace(/"/g, '&quot;')}" data-w="name">
      <div class="wl">Build</div>${chips('build', BUILDS, C.build)}
      ${slider('Muscle', 'muscle', C.muscle ?? bd.muscle, 0, 1)}${slider('Physique', 'weight', C.weight ?? bd.weight, 0, 1)}${slider('Shoulders', 'shoulders', C.shoulders ?? bd.shoulders, 0, 1)}
      ${slider('Height', 'height', C.height, .93, 1.08, .005, v => Math.round(172 * v) + ' cm')}
      <div class="wl">Skin tone</div>${sw('skin', SKINS, C.skin)}`;
  if (tab === 'face') h += `<div class="wl">Expression</div>${chips('expr', EXPRS, C.expr)}
      <div class="wl">Sculpt</div><div class="wsliders">${Object.entries(FACE_SLIDERS).map(([k, n]) => `<label><span>${n}</span><input type="range" min="-1" max="1" step="0.05" value="${(C.fs || {})[k] || 0}" data-w="face" data-k="${k}"></label>`).join('')}</div>
      <div class="wl">Eyes</div>${sw('eye', EYES, C.eye)}
      <div class="wl">Brows</div>${sw('brow', HAIRCOL.slice(0, 9), C.brow)}${slider('Brow thickness', 'browThick', C.browThick || 0, 0, 1)}
      <div class="wl">Lips</div>${sw('lips', LIPS, C.lips)}
      <div class="wl">Makeup and marks</div>${chips('makeup', MAKEUP, C.makeup)}`;
  if (tab === 'hair') h += `<div class="wl">Style</div>${chips('hair', HAIRS, C.hair)}<div class="wl">Fringe</div>${chips('fringe', FRINGES, C.fringe)}<div class="wl">Colour</div>${sw('hairCol', HAIRCOL, C.hairCol)}<div class="wl">Highlight</div>${sw('hairHi', HAIRCOL, C.hairHi)}`;
  if (tab === 'outfit') h += `<div class="wl">Outfit presets</div><div class="wpresets">${Object.entries(OUTFITS).map(([k, o]) => `<button class="wpre ${C.preset === k ? 'on' : ''} ${o.fest ? 'fest' : ''} ${earned(k) ? '' : 'locked'}" data-w="preset" data-v="${k}" ${earned(k) ? '' : `disabled title="Earned in ${o.festName}: reach its third milestone"`}><i style="background:linear-gradient(135deg,${o.c.pri} 0 45%,${o.c.out} 45% 70%,${o.c.trim} 70%)"></i><span>${o.name}${o.fest ? `<small>${earned(k) ? '✦ Festival' : '🔒 ' + o.festName}</small>` : ''}</span></button>`).join('')}</div>
      <div class="wl">Top</div>${chips('top', TOPS, O.top, 'slot')}<div class="wl">Bottom</div>${chips('bottom', BOTTOMS, O.bottom, 'slot')}<div class="wl">Footwear</div>${chips('shoes', SHOES, O.shoes, 'slot')}
      <div class="wl">Outerwear</div>${chips('outer', OUTERS, O.outer, 'slot')}<div class="wl">Headwear</div>${chips('head', HEADS, O.head, 'slot')}
      <div class="wl">Accessories</div><div class="wchips">${Object.entries(ACCS).map(([k, v]) => `<button class="chip ${O.acc.includes(k) ? 'on' : ''}" data-w="acc" data-v="${k}">${v}</button>`).join('')}</div>
      <div class="wl">Colours</div><div class="wcols">${[['pri', 'Main'], ['sec', 'Second'], ['trim', 'Trim'], ['out', 'Outer'], ['shoe', 'Shoes']].map(([k, n]) => `<label style="--c:${O.c[k]}"><input type="color" value="${O.c[k]}" data-w="ocolor" data-k="${k}"><span>${n}</span></label>`).join('')}</div>
      <div class="wl">Saved looks <span class="dim">${C.looks.length}/8</span></div>
      <div class="wlooks">${C.looks.map((l, i) => `<div class="wlook"><button class="chip" data-w="wear" data-v="${i}">${l.name}</button><button class="chip x" data-w="dellook" data-v="${i}">✕</button></div>`).join('') || '<span class="dim small">Save your current outfit to reuse it in scenes.</span>'}</div>
      <button class="btn sm" data-w="savelook" ${C.looks.length >= 8 ? 'disabled' : ''}>Save current look</button>`;
  if (tab === 'pose') h += `<div class="wl">Pose</div>${chips('pose', POSES, C.pose)}<div class="wl">Camera</div><div class="wchips">${['full', 'upper', 'face'].map(k => `<button class="chip ${camMode === k ? 'on' : ''}" data-w="cam" data-v="${k}">${{ full: 'Full body', upper: 'Portrait', face: 'Close-up' }[k]}</button>`).join('')}</div><p class="dim small">Drag the stage to turn your captain. Scroll to zoom. Portrait and close-up use cinematic depth of field.</p>`;
  if (tab === 'scenes') {
    const opts = v => Object.entries(OUTFITS).filter(([k]) => earned(k) || v === k).map(([k, o]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${o.name}</option>`).join('') + C.looks.map((l, i) => `<option value="look:${i}" ${v === 'look:' + i ? 'selected' : ''}>★ ${l.name}</option>`).join('');
    h += `<p class="dim small">Your captain changes outfits to suit where they are. The cockpit is live now; station, away missions and court arrive with later phases.</p>
      <label class="wlock"><input type="checkbox" data-w="lock" ${C.lock ? 'checked' : ''}> Lock current outfit everywhere</label>
      ${Object.entries(SCENES).map(([k, n]) => `<div class="wscene"><span>${n}</span><select data-w="scene" data-k="${k}" ${C.lock ? 'disabled' : ''}>${opts(C.scenes[k])}</select><button class="chip ${previewScene === k ? 'on' : ''}" data-w="preview" data-v="${k}">Preview</button></div>`).join('')}
      <button class="chip ${previewScene === 'mirror' ? 'on' : ''}" data-w="preview" data-v="mirror">Back to mirror</button>`;
  }
  h += '</div>';
  document.getElementById('wardPanel').innerHTML = h; document.getElementById('wardName').textContent = C.name;
}
function setLoading(msg) { const el = document.getElementById('wardLoad'); if (!el) return; el.textContent = msg || ''; el.classList.toggle('on', !!msg); }
let rebuildTimer = 0;
function rebuild(delay = 0) {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(async () => {
    if (building) { building.again = true; return; }
    building = { again: false };
    try { await ensureFigure(previewScene, setLoading); } catch (e) { console.error(e); setLoading('The modeler hit an error: ' + e); building = null; return; }
    setLoading(''); const again = building.again; building = null; if (again) rebuild();
  }, delay);
}
function rebuildCheap() { if (!bodyCache.res || !garmentCache.res) return rebuild(); const O = sceneOutfit(previewScene); const m = captainModel(cap(), O); m.layers = garmentLayers(O); if (bodyCache.key !== bodyKey(cap()) || garmentCache.key !== garmentKey(cap(), O)) return rebuild(); assemble(cap(), O, m); }
function recolour() {
  if (!rig) return rebuild(); const O = sceneOutfit(previewScene);
  for (const [name, m] of Object.entries(rig.mats)) { if (!name.startsWith('L_')) continue; const n = name.slice(2); let c = LAYER_COLOR[n] || 'pri'; if (n === 'bottom' && O.bottom === 'flight') c = 'pri'; m.color.set(c.startsWith('#') ? c : O.c[c]); m.sheenColor.copy(m.color).multiplyScalar(1.25); }
}
function onInput(e) {
  const d = e.target.dataset, C = cap(); if (!d.w) return;
  if (d.w === 'name') { C.name = e.target.value.trim() || 'Captain'; document.getElementById('wardName').textContent = C.name; return; }
  if (d.w === 'range') { C[d.k] = +e.target.value; const lab = e.target.previousElementSibling && e.target.previousElementSibling.querySelector('.dim'); if (lab) lab.textContent = d.k === 'height' ? Math.round(172 * C.height) + ' cm' : Math.round(C[d.k] * 100); if (d.k === 'height') { if (figure) figure.scale.setScalar(C.height); } else rebuild(400); return; }
  if (d.w === 'face') { C.fs = { ...(C.fs || {}), [d.k]: +e.target.value }; rebuild(400); return; }
  if (d.w === 'color') { C[d.k] = e.target.value; if (d.k === 'hairHi' || d.k === 'eye') rebuildCheap(); else rebuild(300); return; }
  if (d.w === 'ocolor') { C.outfit.c[d.k] = e.target.value; e.target.parentElement.style.setProperty('--c', e.target.value); C.preset = null; recolour(); return; }
  if (d.w === 'scene') { C.scenes[d.k] = e.target.value; if (previewScene === d.k) rebuild(); return; }
  if (d.w === 'lock') { C.lock = e.target.checked; rebuild(); panel(); return; }
}
function onClick(e) {
  const b = e.target.closest('[data-w]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT' || b.tagName === 'LABEL') return;
  const d = b.dataset, C = cap();
  let mode = 'rebuild';
  switch (d.w) {
    case 'tab': tab = d.v; mode = 'none'; break;
    case 'set':
      if (d.k === 'build') { C.build = d.v; C.muscle = C.weight = C.shoulders = null; } else C[d.k] = d.v;
      if (['expr', 'pose'].includes(d.k)) mode = 'none';
      if (['eye', 'hair', 'fringe', 'hairHi'].includes(d.k)) mode = 'cheap';
      if (d.k === 'pose') seat.visible = d.v === 'pilot';
      break;
    case 'slot': C.outfit[d.k] = d.v; C.preset = null; if (d.k === 'head') mode = 'cheap'; break;
    case 'acc': { const a = C.outfit.acc, i = a.indexOf(d.v); i < 0 ? a.push(d.v) : a.splice(i, 1); C.preset = null; if (['earrings', 'necklace', 'wristcomm', 'pauldron', 'insignia', 'gloves'].includes(d.v)) mode = 'cheap'; break; }
    case 'preset': if (!earned(d.v)) return; C.outfit = clone(OUTFITS[d.v]); C.preset = d.v; break;
    case 'savelook': { const n = prompt('Name this look:', C.preset ? OUTFITS[C.preset].name + ' (mine)' : 'Custom look ' + (C.looks.length + 1)); if (!n) return; C.looks.push({ name: n.slice(0, 28), outfit: clone(C.outfit) }); mode = 'none'; break; }
    case 'wear': C.outfit = clone(C.looks[+d.v].outfit); C.preset = null; break;
    case 'dellook': C.looks.splice(+d.v, 1); for (const k in C.scenes) if (C.scenes[k].startsWith('look:')) C.scenes[k] = { cockpit: 'flight', station: 'casual', away: 'vanguard', court: 'regalia' }[k]; mode = 'none'; break;
    case 'cam': camMode = d.v; mode = 'none'; break;
    case 'preview': previewScene = d.v; if (d.v === 'cockpit') { C.pose = 'pilot'; seat.visible = true; } break;
    case 'random': randomize(); break;
    case 'reset': if (!confirm('Reset your captain to the default look?')) return; G.captain = defaults(); break;
    case 'close': return closeW();
    default: return;
  }
  if (mode === 'rebuild') rebuild(); else if (mode === 'cheap') rebuildCheap();
  panel();
}
function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
function randomize() {
  const C = cap(); C.build = rnd(Object.keys(BUILDS)); C.muscle = C.weight = C.shoulders = null; C.height = +(0.95 + Math.random() * .1).toFixed(3); C.skin = rnd(SKINS); C.eye = rnd(EYES);
  C.fs = Object.fromEntries(Object.keys(FACE_SLIDERS).map(k => [k, +((Math.random() - .5) * 1.2).toFixed(2)]));
  C.hair = rnd(Object.keys(HAIRS)); C.fringe = rnd(Object.keys(FRINGES)); C.hairCol = rnd(HAIRCOL); C.hairHi = rnd(HAIRCOL); C.brow = C.hairCol; C.expr = rnd(Object.keys(EXPRS)); C.makeup = rnd(Object.keys(MAKEUP)); C.lips = rnd(LIPS);
  const p = rnd(Object.keys(OUTFITS).filter(earned)); C.preset = p; C.outfit = clone(OUTFITS[p]); C.pose = rnd(Object.keys(POSE).filter(k => k !== 'pilot'));
}
function mount() {
  if (document.getElementById('wardrobe')) return;
  const el = document.createElement('div'); el.id = 'wardrobe'; el.className = 'hidden';
  el.innerHTML = `<div id="wardStage"><canvas id="wardCanvas"></canvas>
      <div class="wtitle"><small>Captain's Quarters · Wardrobe</small><b id="wardName"></b></div>
      <div id="wardLoad"></div>
      <div class="wbar"><button class="btn ghost sm" data-w="random">⚄ Randomize</button><button class="btn ghost sm" data-w="reset">Reset</button><button class="btn sm" data-w="close">Done</button></div></div>
    <aside id="wardPanel"></aside>`;
  document.body.appendChild(el);
  el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', e => { if (e.target.dataset.w === 'scene' || e.target.dataset.w === 'lock') onInput(e); });
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopPropagation(); closeW(); } }, true);
}
async function openW() {
  if (typeof G === 'undefined' || !G) return; mount(); cap(); initStage(); open = true; previewScene = 'mirror'; curPose = null;
  document.getElementById('wardrobe').classList.remove('hidden'); document.body.classList.add('inward');
  panel(); last = performance.now(); cancelAnimationFrame(raf); frame();
  if (!figure) setLoading('Sculpting your captain…');
  rebuild();
}
function closeW() {
  open = false; cancelAnimationFrame(raf); document.getElementById('wardrobe').classList.add('hidden'); document.body.classList.remove('inward');
  portraitCache = {}; if (window.saveGame && !window.__noSave) saveGame(); if (window.renderPanel) renderPanel(true);
}
let portraitCache = {};
async function makePortrait(sceneKey) {
  mount(); initStage(); const C = cap(), savePose = C.pose, prevS = previewScene;
  previewScene = sceneKey; if (sceneKey === 'cockpit') C.pose = 'pilot'; else if (['wave', 'bow'].includes(C.pose)) C.pose = 'idle';
  await ensureFigure(sceneKey); curPose = null; applyPose(1, 0); stage.rotation.y = .25; seat.rotation.y = .25; seat.visible = C.pose === 'pilot';
  const s = C.height || 1, cy = (1.6 - (C.pose === 'pilot' ? .43 : 0)) * s;
  renderer.setSize(320, 320, false); camera.aspect = 1; camera.fov = 26; camera.position.set(0, cy + .02, .72); camera.lookAt(0, cy - .03, 0); camera.updateProjectionMatrix();
  renderer.render(scene, camera); const url = renderer.domElement.toDataURL('image/jpeg', .9);
  C.pose = savePose; previewScene = prevS; seat.visible = C.pose === 'pilot';
  if (open) rebuild(); else renderer.setSize(1, 1, false);
  return url;
}
let portraitQ = Promise.resolve();
function portrait(sceneKey = 'mirror', img) {
  if (typeof G === 'undefined' || !G) return '';
  const k = sceneKey + JSON.stringify(cap());
  if (portraitCache[sceneKey] && portraitCache[sceneKey].k === k) { if (img) img.src = portraitCache[sceneKey].url; return portraitCache[sceneKey].url; }
  portraitQ = portraitQ.then(() => makePortrait(sceneKey)).then(url => { portraitCache[sceneKey] = { k, url }; if (img) img.src = url; }).catch(e => console.warn('portrait', e));
  return '';
}
window.Avatar = { open: openW, close: closeW, portrait, get active() { return open; }, _dbg: () => ({ figure, rig, bodyCache, garmentCache, renderer, scene }) };
