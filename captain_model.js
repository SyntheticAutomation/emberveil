/* Emberveil captain: EMF model definition (adult, realistic proportions ~7.5 heads).
   Units are metres at a base height of 1.72 m; the rig is scaled for height. */

const X = (v, s) => [v[0] * s, v[1], v[2]];
const mirror = (P) => {
  const m = JSON.parse(JSON.stringify(P));
  for (const k of ['c', 'a', 'b']) if (Array.isArray(m[k])) m[k][0] *= -1;
  if (Array.isArray(m.line)) for (const q of m.line) q[0] *= -1;
  if (m.bone) m.bone = m.bone.replace(/^l_/, 'r_').replace(/L$/, 'R');
  if (m.part) m.part = m.part.replace(/^l_/, 'r_');
  if (m.ry) m.ry *= -1; if (m.rz) m.rz *= -1; if (m.tilt) m.tilt *= -1;
  return m;
};
const both = (P) => [P, mirror(P)];

export const BUILD_DEFAULTS = {
  slim: { muscle: .25, weight: .15, shoulders: .45 }, athletic: { muscle: .7, weight: .35, shoulders: .6 },
  average: { muscle: .4, weight: .5, shoulders: .5 }, strong: { muscle: 1, weight: .6, shoulders: .85 }, sturdy: { muscle: .6, weight: .85, shoulders: .7 },
};
export const FACE_SLIDERS = { faceL: 'Face length', jaw: 'Jaw width', chin: 'Chin', cheek: 'Cheekbones', brow: 'Brow ridge', eyes: 'Eye size', noseL: 'Nose length', noseW: 'Nose width', bridge: 'Nose bridge', lips: 'Lip fullness', mouthW: 'Mouth width', ears: 'Ear size' };

export function bones() {
  const B = [
    ['root', null, [0, 0, 0]], ['hips', 'root', [0, .97, 0]], ['spine', 'hips', [0, 1.08, 0]], ['chest', 'spine', [0, 1.26, -.005]],
    ['neck', 'chest', [0, 1.44, -.012]], ['head', 'neck', [0, 1.535, 0]], ['headEnd', 'head', [0, 1.72, 0]],
    ['jaw', 'head', [0, 1.6, -.005]], ['jawEnd', 'jaw', [0, 1.54, .07]],
    ['mouthL', 'head', [.024, 1.572, .088]], ['mouthR', 'head', [-.024, 1.572, .088]],
    ['browL', 'head', [.034, 1.66, .082]], ['browR', 'head', [-.034, 1.66, .082]],
    ['cheekL', 'head', [.044, 1.598, .07]], ['cheekR', 'head', [-.044, 1.598, .07]],
    ['l_upperarm', 'chest', [.172, 1.405, -.018]], ['l_forearm', 'l_upperarm', [.19, 1.125, -.035]], ['l_hand', 'l_forearm', [.2, .878, -.012]], ['l_handEnd', 'l_hand', [.205, .76, .0]],
    ['l_thigh', 'hips', [.088, .93, 0]], ['l_shin', 'l_thigh', [.096, .52, .012]], ['l_foot', 'l_shin', [.1, .085, -.018]], ['l_toe', 'l_foot', [.1, .02, .11]],
  ];
  const out = B.map(([name, parent, p]) => ({ name, parent, p }));
  for (const b of B) if (b[0].startsWith('l_')) out.push({ name: b[0].replace('l_', 'r_'), parent: b[1].replace('l_', 'r_'), p: X(b[2], -1) });
  return out;
}

export function captainModel(C, O) {
  const bd = BUILD_DEFAULTS[C.build] || BUILD_DEFAULTS.athletic;
  const mu = C.muscle ?? bd.muscle, wt = C.weight ?? bd.weight, sh = C.shoulders ?? bd.shoulders, f = C.fs || {};
  const fv = k => (f[k] || 0);
  const S = .94 + sh * .12, M = .92 + mu * .14, W = .9 + wt * .22, Lm = (.94 + mu * .08) * (.95 + wt * .1);
  const prims = [];
  const add = (...ps) => { for (const p of ps.flat()) prims.push(p); };
  const E = (c, r, bone, part, k = .03, extra = {}) => ({ t: 'ell', c, r, bone, part, k, ...extra });
  const K = (a, b, r1, r2, bone, part, k = .025, extra = {}) => ({ t: 'cone', a, b, r1, r2, bone, part, k, ...extra });

  /* ----- torso ----- */
  add(E([0, .955, -.006], [.15 * W, .1, .108 * W], 'hips', 'pelvis', .045));
  add(both(E([.068, .9, -.042], [.078 * W, .088, .075 * W], 'hips', 'pelvis', .04)));            // glutes
  add(E([0, 1.075, .0], [.118 * W, .11, .086 * W], 'spine', 'torso', .06));                        // waist
  add(E([0, 1.02, .03], [.1 * W, .07, .06 * W], 'spine', 'torso', .04));                            // lower abdomen
  add(E([0, 1.245, -.006], [.132 * S, .15, .094], 'chest', 'torso', .06));                         // ribcage
  add(E([0, 1.33, .006], [.145 * S, .07, .08], 'chest', 'torso', .045));                           // upper chest
  add(E([0, 1.31, -.045], [.13 * S, .1, .055], 'chest', 'torso', .04));                            // shoulder blades
  add(both(E([.052, 1.272, .052], [.054, .05, .04], 'chest', 'torso', .035)));                    // natural adult chest, fixed proportions
  add(both(K([0, 1.445, -.022], [.148 * S, 1.405, -.022], .04, .03, 'chest', 'torso', .035)));     // trapezius
  add(both(E([.04 * S, 1.39, .035], [.05, .012, .02], 'chest', 'torso', .03)));                   // collarbones
  add(K([0, 1.385, -.015], [0, 1.565, .002], .052, .047, 'neck', 'neck', .03));
  add(both(K([.03, 1.47, -.028], [.012, 1.4, .03], .014, .012, 'neck', 'neck', .02)));             // sternocleidomastoid

  /* ----- arms ----- */
  const arm = [
    E([.17 * S, 1.385, -.014], [.052 * M, .066, .054 * M], 'l_upperarm', 'l_upper', .03),          // deltoid
    K([.172 * S, 1.39, -.018], [.19, 1.13, -.034], .043 * Lm, .034 * Lm, 'l_upperarm', 'l_upper', .025),
    E([.182, 1.265, .002], [.032 * M, .075, .034 * M], 'l_upperarm', 'l_upper', .025),            // biceps
    E([.186, 1.26, -.04], [.03 * M, .08, .03 * M], 'l_upperarm', 'l_upper', .025),                // triceps
    K([.19, 1.125, -.034], [.2, .89, -.013], .035 * Lm, .025, 'l_forearm', 'l_fore', .02),
    E([.193, 1.055, -.024], [.036 * M, .07, .031 * M], 'l_forearm', 'l_fore', .025),
    K([.2, .9, -.013], [.202, .865, -.01], .025, .024, 'l_forearm', 'l_fore', .01),               // wrist
  ];
  add(arm, arm.map(mirror));

  /* ----- hands (high resolution mesh) ----- */
  const hand = [E([.204, .83, -.006], [.013, .042, .039], 'l_hand', 'l_hand', .012, { t: 'box', c: [.204, .83, -.006], h: [.012, .04, .037], r: .011 })];
  const fingers = [[.026, .078], [.009, .085], [-.008, .08], [-.024, .066]];
  for (const [z0, len] of fingers) {
    let p = [.205, .79, z0 - .006], dir = [-.08, -1, .03], r = .0085 * (len / .08);
    const segs = [.45, .3, .25], bend = [.18, .32, .22];
    let ang = 0;
    for (let s = 0; s < 3; s++) {
      ang += bend[s]; const L = len * segs[s];
      const d = [Math.sin(ang) * -1 * .9 + dir[0], -Math.cos(ang), dir[2]], dl = Math.hypot(...d);
      const q = [p[0] + d[0] / dl * L, p[1] + d[1] / dl * L, p[2] + d[2] / dl * L];
      hand.push(K(p, q, r, r * .88, 'l_hand', 'l_hand', .004)); p = q; r *= .88;
    }
  }
  hand.push(K([.196, .82, .03], [.19, .79, .052], .012, .01, 'l_hand', 'l_hand', .008), K([.19, .79, .052], [.182, .765, .058], .0095, .0085, 'l_hand', 'l_hand', .003));
  add(hand, hand.map(mirror));

  /* ----- legs ----- */
  const leg = [
    K([.088, .935, -.002], [.096, .53, .012], .082 * W * (.96 + mu * .06), .05 * Lm, 'l_thigh', 'l_thigh', .045),
    E([.1, .77, .022], [.062 * M, .15, .062 * M], 'l_thigh', 'l_thigh', .035),                      // quads
    E([.06, .8, .0], [.045 * W, .13, .05], 'l_thigh', 'l_thigh', .035),                              // inner thigh
    E([.096, .52, .024], [.044, .048, .044], 'l_shin', 'l_shin', .025),                              // knee
    K([.096, .51, .01], [.1, .1, -.012], .047 * Lm, .03, 'l_shin', 'l_shin', .025),
    E([.097, .38, -.022], [.044 * M, .095, .046 * M], 'l_shin', 'l_shin', .03),                      // calf
    K([.1, .098, -.018], [.1, .035, .118], .031, .027, 'l_foot', 'l_foot', .02),
    E([.1, .045, -.032], [.03, .035, .04], 'l_foot', 'l_foot', .02),                                 // heel
    E([.1, .03, .1], [.042, .022, .045], 'l_foot', 'l_foot', .02),                                   // forefoot
  ];
  add(leg, leg.map(mirror));

  /* ----- head (high resolution mesh) ----- */
  const fl = 1 + fv('faceL') * .06, jw = 1 + fv('jaw') * .14, ck = fv('cheek'), nl = 1 + fv('noseL') * .18, nw = 1 + fv('noseW') * .22, lp = 1 + fv('lips') * .28, es = 1 + fv('eyes') * .1;
  const H = (c, r, k = .02, bone = 'head', part = 'head', x = {}) => E(c, r, bone, part, k, x);
  add(H([0, 1.637, -.014], [.074, .093, .094], .03));                                               // cranium
  add(H([0, 1.66, .034], [.064, .058, .056], .03));                                                // forehead
  add(H([0, 1.605 - .004 * fv('faceL'), .034], [.059, .058 * fl, .06], .025));                     // midface
  add(both(K([.052 * jw, 1.6, -.008], [.028 * jw, 1.548 - .01 * (fl - 1) * 5, .058], .019, .016, 'jaw', 'face', .022)));  // jawline
  add(E([0, 1.54 - .006 * fv('chin') - .01 * (fl - 1) * 4, .068 + .004 * fv('chin')], [.022, .019, .018], 'jaw', 'face', .018));  // chin
  add(both(H([.046, 1.618, .06 + .004 * ck], [.026, .016 + .002 * ck, .022], .02, 'head', 'face')));  // cheekbones
  add(both(E([.038, 1.588, .058], [.03, .03, .03], 'cheekL', 'face', .022)));                     // cheeks
  add(both(K([0, 1.662, .085], [.05, 1.659, .068], .011 + .002 * fv('brow'), .009, 'head', 'face', .02)));  // brow ridge
  add(both({ t: 'ell', c: [.032, 1.629, .084], r: [.02 * es, .016 * es, .016], bone: 'head', part: 'face', k: .008, op: 'sub' }));  // eye sockets
  add(K([0, 1.648, .087 + .003 * fv('bridge')], [0, 1.603 - .01 * (nl - 1), .103 * (.98 + nl * .02)], .0075 * nw, .011 * nw, 'head', 'face', .012));  // nose bridge
  add(E([0, 1.598 - .01 * (nl - 1), .103 * (.98 + nl * .02)], [.012 * nw, .011, .011], 'head', 'face', .008));  // nose tip
  add(both(E([.0125 * nw, 1.596 - .008 * (nl - 1), .093], [.0085 * nw, .0075, .009], 'head', 'face', .008)));    // alae
  add({ t: 'ell', c: [0, 1.589 - .008 * (nl - 1), .1], r: [.011 * nw, .003, .006], bone: 'head', part: 'face', k: .004, op: 'sub' });  // nostril shadow
  add(E([0, 1.579, .091], [.021 * (1 + fv('mouthW') * .12), .0062 * lp, .011], 'head', 'face', .008));          // upper lip
  add(E([0, 1.5665, .0885], [.019 * (1 + fv('mouthW') * .12), .0075 * lp, .0115], 'jaw', 'face', .008));       // lower lip
  add({ t: 'ell', c: [0, 1.5728, .099], r: [.024 * (1 + fv('mouthW') * .12), .0011, .012], bone: 'head', part: 'face', k: .002, op: 'sub' });  // lip line
  add(both({ t: 'ell', c: [.023, 1.5725, .089], r: [.004, .0025, .006], bone: 'mouthL', part: 'face', k: .003, op: 'sub' }));  // mouth corners
  add(E([0, 1.587, .094], [.006, .007, .004], 'head', 'face', .006));                              // philtrum
  const er = 1 + fv('ears') * .12;
  add(both(E([.074, 1.62, -.008], [.009, .028 * er, .018 * er], 'head', 'head', .006)));         // ears
  add(both({ t: 'ell', c: [.08, 1.622, -.006], r: [.004, .016 * er, .009 * er], bone: 'head', part: 'head', k: .003, op: 'sub' }));

  /* ----- skin influences for face bones (expressions) ----- */
  const infl = [
    { bone: 'mouthL', c: [.024, 1.573, .09], r: .022, s: 1.4 }, { bone: 'mouthR', c: [-.024, 1.573, .09], r: .022, s: 1.4 },
    { bone: 'browL', c: [.034, 1.662, .082], r: .026, s: 1.2 }, { bone: 'browR', c: [-.034, 1.662, .082], r: .026, s: 1.2 },
    { bone: 'cheekL', c: [.042, 1.6, .066], r: .024, s: .8 }, { bone: 'cheekR', c: [-.042, 1.6, .066], r: .024, s: .8 },
  ];

  /* ----- skin colour painting ----- */
  const sk = C.skin, paint = [
    { c: [0, 1.572, .09], r: .026, sc: [1, .42, 1], col: C.lips, a: .85, soft: true },
    { c: [0, 1.6, .1], r: .02, col: '#c46a5a', a: .18, soft: true, mul: true },
    ...both({ c: [.045, 1.593, .062], r: .03, col: '#d0705a', a: C.makeup === 'soft' || C.makeup === 'gold' ? .4 : .16, soft: true }),
    ...both({ c: [.076, 1.62, -.008], r: .03, col: '#c8624e', a: .2, soft: true }),
    ...both({ line: [[.016, 1.664, .088], [.054, 1.666, .07]], r: .0042 + .001 * (C.browThick || 0), col: C.brow, a: .92, soft: true, noise: 900, bias: .55 }),
    ...both({ c: [.032, 1.626, .088], r: .017, col: '#5a3a38', a: C.makeup === 'smoky' ? .65 : .18, soft: true }),
  ];
  if (C.makeup === 'freckles') paint.push({ c: [0, 1.605, .085], r: .06, sc: [1, .45, 1], col: '#7a4028', a: .7, noise: 520, bias: -.55 });
  if (C.makeup === 'warpaint') paint.push(...both({ line: [[.03, 1.6, .088], [.065, 1.61, .058]], r: .005, col: '#a81e1e', a: .9 }), ...both({ line: [[.033, 1.588, .088], [.064, 1.596, .058]], r: .004, col: '#a81e1e', a: .9 }));
  if (C.makeup === 'scar') paint.push({ line: [[-.05, 1.662, .07], [-.038, 1.606, .078]], r: .0022, col: '#b0706a', a: .9 });
  if (C.hair !== 'none') paint.push({ c: [0, 1.68, -.02], r: .1, sc: [1, .9, 1], col: C.hairCol, a: C.hair === 'buzz' ? .85 : .65, noise: C.hair === 'buzz' ? 1500 : 0, bias: .7 }); // scalp under hair

  /* ----- meshes ----- */
  const handParts = ['l_hand', 'r_hand'];
  const meshes = [
    { name: 'body', material: 'skin', color: sk, box: [[-.36, 0, -.2], [.36, 1.6, .2]], h: .0065, parts: ['pelvis', 'torso', 'neck', 'l_upper', 'l_fore', 'r_upper', 'r_fore', 'l_thigh', 'l_shin', 'l_foot', 'r_thigh', 'r_shin', 'r_foot'], shrink: { neck: .0007 }, clip: [[0, 1, 0, 1.52]], paint: [] },
    { name: 'head', material: 'skin', color: sk, box: [[-.1, 1.47, -.125], [.1, 1.75, .13]], h: .0021, parts: ['head', 'face', 'neck'], clip: [[0, -1, 0, -1.475]], paint, ao: .004 },
    { name: 'hands', material: C._gloves ? 'glove' : 'skin', color: C._gloves ? '#ffffff' : sk, box: [[-.235, .72, -.06], [.235, .9, .08]], h: .0022, parts: handParts, with: ['l_fore', 'r_fore'], clip: [[0, 1, 0, .89]], paint: [], ao: .004 },
  ];
  return { bones: bones(), prims, infl, meshes, paint };
}

/* ---------- garments as EMF layers ---------- */
const TORSO = ['torso', 'neck'], ARMS_U = ['l_upper', 'r_upper'], ARMS_F = ['l_fore', 'r_fore'], LEGS_U = ['l_thigh', 'r_thigh'], LEGS_L = ['l_shin', 'r_shin'], FEET = ['l_foot', 'r_foot'];
const elbowJ = [[.19, 1.125, -.034, .003], [-.19, 1.125, -.034, .003]], kneeJ = [[.096, .52, .02, .004], [-.096, .52, .02, .004]], waistJ = [[0, 1.08, .06, .006]];
const BOX = [[-.42, 0, -.26], [.42, 1.62, .26]];

export function garmentLayers(O) {
  const L = [];
  const top = O.top, bot = O.bottom, sho = O.shoes, out = O.outer, acc = new Set(O.acc || []);
  const h = .0065;
  // ---- tops ----
  const topRules = (sleeve, neckT = .1, hem = 1.0) => [{ parts: ['torso'], y: [hem, 2] }, { parts: ['pelvis'], y: [hem, 2] }, { parts: ['neck'], t: [0, neckT] },
    ...(sleeve !== 'none' ? [{ parts: ARMS_U, t: [-1, sleeve === 'short' ? .45 : 2] }] : []), ...(sleeve === 'long' ? [{ parts: ARMS_F, t: [0, .93] }] : [])];
  const TOP = {
    flight: { off: .004, sleeve: 'long', neck: .35, hem: .9, mat: 'flight', folds: .0012 },
    uniform: { off: .006, sleeve: 'long', neck: .32, hem: .93, mat: 'wool', folds: .001 },
    armor: { off: .004, sleeve: 'long', neck: .45, hem: .92, mat: 'undersuit', folds: .0008 },
    tunic: { off: .006, sleeve: 'long', neck: .12, hem: .8, mat: 'linen', folds: .0018 },
    sweater: { off: .007, sleeve: 'long', neck: .45, hem: .95, mat: 'knit', folds: .0016 },
    tee: { off: .0035, sleeve: 'short', neck: .05, hem: .97, mat: 'cotton', folds: .0012 },
    hoodie: { off: .01, sleeve: 'long', neck: .2, hem: .93, mat: 'fleece', folds: .002 },
    blouse: { off: .005, sleeve: 'long', neck: .15, hem: .97, mat: 'silk', folds: .0018 },
    regal: { off: .006, sleeve: 'long', neck: .32, hem: .95, mat: 'brocade', folds: .0008 },
    vest: { off: .004, sleeve: 'short', neck: .05, hem: .95, mat: 'cotton', folds: .001 },
  }[top] || {};
  const extrasTop = [];
  if (top === 'uniform' || top === 'regal') extrasTop.push({ t: 'cone', a: [0, 1.44, -.02], b: [0, 1.488, -.022], r1: .064, r2: .058, bone: 'neck', k: .01 });
  if (top === 'hoodie') extrasTop.push({ t: 'torus', c: [0, 1.43, -.06], R: .075, r: .026, s: [1.1, .9], tiltx: .5, bone: 'chest' });
  if (top === 'tunic') extrasTop.push({ t: 'cone', a: [0, 1.0, -.005], b: [0, .82, -.005], r1: .145, r2: .19, bone: 'hips', k: .02 });
  L.push({ name: 'top', material: TOP.mat, color: '#ffffff', box: BOX, h, offset: TOP.off, rules: topRules(TOP.sleeve, TOP.neck, TOP.hem), extras: extrasTop, folds: TOP.folds, foldAt: [...elbowJ, ...waistJ], ek: .008 });
  if (top === 'vest') L.push({ name: 'vest', material: 'canvas', box: BOX, h, offset: .011, rules: [{ parts: ['torso'], y: [.98, 1.42] }, { parts: ['pelvis'], y: [.98, 2] }], extras: [{ t: 'box', c: [.06, 1.1, .1], h: [.03, .035, .012], r: .004, bone: 'spine' }, { t: 'box', c: [-.06, 1.1, .1], h: [.03, .035, .012], r: .004, bone: 'spine' }], sub: [{ t: 'box', c: [0, 1.3, .16], h: [.03, .16, .08] }], folds: .0008 });
  if (top === 'armor') L.push({ name: 'plate', material: 'plate', box: BOX, h, offset: .016, rules: [{ parts: ['torso'], y: [1.06, 1.43] }], extras: [{ t: 'ell', c: [0, 1.29, .03], r: [.15, .12, .1], bone: 'chest' }, ...[1, -1].map(s => ({ t: 'ell', c: [.175 * s, 1.41, -.015], r: [.075, .045, .07], bone: s > 0 ? 'l_upperarm' : 'r_upperarm' }))], ek: .012, folds: 0 });
  // ---- bottoms ----
  const B = {
    flight: { mat: 'flight', off: .004, legs: 1, folds: .0014 }, trousers: { mat: 'wool', off: .005, legs: 1, folds: .0016 }, cargo: { mat: 'canvas', off: .007, legs: 1, folds: .002 },
    leggings: { mat: 'stretch', off: .0018, legs: 1, folds: .0004 }, armor: { mat: 'undersuit', off: .004, legs: 1, folds: .0008 }, shorts: { mat: 'canvas', off: .006, legs: .32, folds: .0012 },
    skirt: { mat: 'wool', off: .005, legs: 0, skirt: .46 }, longskirt: { mat: 'silk', off: .005, legs: 0, skirt: .82 }, gown: { mat: 'satin', off: .005, legs: 0, gown: true },
  }[bot] || {};
  const legRules = B.legs >= 1 ? [{ parts: ['pelvis'], y: [0, 1.0] }, { parts: ['torso'], y: [0, 1.0] }, { parts: LEGS_U }, { parts: LEGS_L, t: [0, .93] }] : [{ parts: ['pelvis'], y: [0, 1.0] }, { parts: ['torso'], y: [0, 1.0] }, { parts: LEGS_U, t: [0, B.legs || .12] }];
  const exB = [];
  if (bot === 'cargo') for (const s of [1, -1]) exB.push({ t: 'box', c: [.15 * s, .72, .0], h: [.012, .05, .045], r: .006, bone: s > 0 ? 'l_thigh' : 'r_thigh' });
  if (B.skirt) exB.push({ t: 'cone', a: [0, 1.0, -.008], b: [0, 1.0 - B.skirt, -.008], r1: .135, r2: .16 + B.skirt * .2, bone: 'hips', k: .02 });
  if (B.gown) exB.push({ t: 'cone', a: [0, 1.02, -.006], b: [0, .015, -.01], r1: .13, r2: .42, bone: 'hips', k: .03 });
  L.push({ name: 'bottom', material: B.mat, color: '#ffffff', box: BOX, h, offset: B.off, rules: legRules, extras: exB, folds: B.folds || .0006, foldAt: [...kneeJ, ...waistJ] });
  if (B.legs < 1 || B.skirt || B.gown) L.push({ name: 'tights', material: 'tights', box: BOX, h, offset: .0012, rules: [{ parts: LEGS_U }, { parts: LEGS_L, t: [0, .95] }], folds: 0 });
  if (bot === 'armor') L.push({ name: 'greaves', material: 'plate', box: BOX, h, offset: .012, rules: [{ parts: LEGS_L, t: [.05, .7] }], extras: kneeJ.map(([x, y, z]) => ({ t: 'ell', c: [x, y, z + .01], r: [.05, .055, .04], bone: x > 0 ? 'l_shin' : 'r_shin' })), folds: 0, ek: .01 });
  // ---- footwear ----
  const SH = { boots: [.58, .007], tallboots: [.2, .007], magboots: [.55, .013], sneakers: [.9, .008], flats: [.97, .004], heels: [.97, .004] }[sho] || [.9, .006];
  L.push({ name: 'shoes', material: sho === 'sneakers' ? 'sneaker' : sho === 'magboots' ? 'plate' : 'leather', box: [[-.2, -.02, -.1], [.2, .6, .2]], h: .005, offset: SH[1], rules: [{ parts: FEET }, { parts: LEGS_L, t: [SH[0], 2] }],
    extras: [1, -1].map(s => ({ t: 'box', c: [.1 * s, .008, .045], h: [.042, .009, .095], r: .008, bone: s > 0 ? 'l_foot' : 'r_foot' })).concat(sho === 'heels' ? [1, -1].map(s => ({ t: 'box', c: [.1 * s, .03, -.04], h: [.012, .03, .012], r: .004, bone: s > 0 ? 'l_foot' : 'r_foot' })) : []), folds: sho === 'tallboots' ? .0008 : 0, foldAt: [[.1, .12, 0, .003], [-.1, .12, 0, .003]] });
  // ---- outerwear ----
  if (out === 'longcoat' || out === 'labcoat') L.push({ name: 'outer', material: out === 'labcoat' ? 'cotton' : 'wool', box: BOX, h, offset: .016, rules: [{ parts: ['torso'], y: [.9, 2] }, { parts: ['pelvis'] }, { parts: ['neck'], t: [0, .3] }, { parts: ARMS_U }, { parts: ARMS_F, t: [0, .9] }],
    extras: [{ t: 'cone', a: [0, 1.0, -.01], b: [0, .66, -.025], r1: .15, r2: .172, bone: 'hips', k: .02 }], sub: [{ t: 'box', c: [0, .62, .21], h: [.03, .26, .1], rx: .12 }, { t: 'box', c: [0, .3, 0], h: [.4, .22, .4] }, { t: 'box', c: [0, 1.33, .17], h: [.025, .1, .06] }], folds: .0016, foldAt: [...elbowJ, ...waistJ] });
  if (out === 'bomber') L.push({ name: 'outer', material: 'leatherJacket', box: BOX, h, offset: .016, rules: [{ parts: ['torso'], y: [1.0, 2] }, { parts: ['neck'], t: [0, .2] }, { parts: ARMS_U }, { parts: ARMS_F, t: [0, .88] }], extras: [{ t: 'torus', c: [0, 1.0, -.002], R: .125, r: .014, s: [1.12, .78], bone: 'spine' }], sub: [{ t: 'box', c: [0, 1.25, .16], h: [.012, .3, .05] }], folds: .002, foldAt: [...elbowJ] });
  if (out === 'cape') L.push({ name: 'outer', material: 'velvet', box: [[-.42, .15, -.32], [.42, 1.55, .1]], h, offset: .02, rules: [{ parts: ['torso'], y: [1.36, 2], }],
    extras: [{ t: 'cone', a: [0, 1.42, -.03], b: [0, .2, -.1], r1: .16, r2: .36, bone: 'chest', k: .03 }], sub: [{ t: 'cone', a: [0, 1.5, -.02], b: [0, .1, -.08], r1: .145, r2: .34 }, { t: 'box', c: [0, .8, .26], h: [.6, .8, .27] }], folds: .003, foldAt: [] });
  if (out === 'shawl') L.push({ name: 'outer', material: 'knit', box: BOX, h, offset: .02, rules: [{ parts: ['torso'], y: [1.3, 1.45] }, { parts: ARMS_U, t: [0, .25] }], folds: .002 });
  // ---- accessories that are soft goods ----
  if (acc.has('belt')) L.push({ name: 'belt', material: 'leather', box: [[-.25, .9, -.2], [.25, 1.1, .2]], h: .004, offset: .012, rules: [{ parts: ['pelvis', 'torso'], y: [.985, 1.02] }], folds: 0 });
  if (acc.has('scarf')) L.push({ name: 'scarf', material: 'knit', box: [[-.2, 1.2, -.15], [.2, 1.55, .2]], h: .005, offset: .02, rules: [{ parts: ['neck'], t: [0, .5] }], extras: [{ t: 'box', c: [.05, 1.32, .12], h: [.035, .1, .012], r: .008, rz: .12, bone: 'chest' }], folds: .002 });
  if (acc.has('sash')) L.push({ name: 'sash', material: 'satinTrim', box: BOX, h, offset: .006, rules: [], extras: [{ t: 'torus', c: [0, 1.2, 0], R: .15, r: .014, s: [1.05, .72], tilt: .7, bone: 'chest' }], folds: 0, ek: .002 });
  if (acc.has('holster')) L.push({ name: 'holster', material: 'leather', box: [[-.3, .55, -.15], [0, 1.0, .15]], h: .005, offset: .004, rules: [{ parts: ['r_thigh'], t: [.1, .3] }], extras: [{ t: 'box', c: [-.17, .74, 0], h: [.016, .07, .04], r: .008, bone: 'r_thigh' }], folds: 0 });
  return L;
}
