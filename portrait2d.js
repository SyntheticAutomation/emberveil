/* Emberveil: illustrated 2D portraits. One painterly SVG engine draws the
   captain and every commander: face shape, eyes, nose, lips, brows, ears, a
   wide range of skin tones and hair textures, headwear, marks and clothing.
   Every figure is an adult with natural proportions (head and shoulders only). */
const Portrait = (() => {
  const SKIN = ['#f7e1d3', '#f0d0b6', '#e5b893', '#d6a27b', '#bf8a60', '#a6714b', '#8a5a3b', '#6f452d', '#553222', '#3d2418', '#efd2c2', '#d9ad84'];
  const SKIN_NAMES = ['Porcelain', 'Ivory', 'Sand', 'Honey', 'Amber', 'Bronze', 'Chestnut', 'Umber', 'Mahogany', 'Ebony', 'Rose', 'Olive'];
  const EYE_COL = ['#3b2516', '#5a3a1e', '#7a5430', '#8a6a3a', '#4f7a4a', '#5a8a6a', '#3d6fa8', '#6a8fb8', '#7a8794', '#9a7a3a', '#5a4a6a', '#2a1a10'];
  const HAIR_COL = ['#0f0b09', '#24170f', '#3e2716', '#5e3a20', '#8a5a2c', '#b07a3e', '#d9b57a', '#ecd9a8', '#9a9aa2', '#e8e8ea', '#7a1e22', '#b0401e', '#2a3f8a', '#4a2a7a', '#1f6a5a', '#b04a7a'];
  const FACES = { oval: 'Oval', round: 'Round', square: 'Square', heart: 'Heart', long: 'Long', diamond: 'Diamond' };
  const EYES = { almond: 'Almond', round: 'Round', hooded: 'Hooded', monolid: 'Monolid', downturned: 'Downturned', upturned: 'Upturned' };
  const NOSES = { straight: 'Straight', button: 'Button', aquiline: 'Aquiline', broad: 'Broad', narrow: 'Narrow', wide: 'Wide and soft' };
  const LIPS = { medium: 'Medium', thin: 'Thin', full: 'Full', wide: 'Wide', bow: "Cupid's bow" };
  const BROWS = { soft: 'Soft', arched: 'Arched', straight: 'Straight', angled: 'Angled', bold: 'Bold' };
  const HAIRS = {
    bald: 'Shaved', buzz: 'Buzz cut', crop: 'Short crop', fade: 'High fade', undercut: 'Undercut', pompadour: 'Pompadour', crest: 'Crest',
    twists: 'Twists', afro: 'Afro', coils: 'Coils', cornrows: 'Cornrows', locs: 'Locs', boxbraids: 'Box braids',
    pixie: 'Pixie', bob: 'Bob', lob: 'Shoulder cut', long: 'Long straight', wavy: 'Long waves', sidesweep: 'Side-swept', curls: 'Curls', longcurls: 'Long curls',
    ponytail: 'High ponytail', lowtail: 'Low ponytail', bun: 'Top bun', topknot: 'Topknot', doublebun: 'Double buns', braid: 'Single braid', braids: 'Twin braids',
  };
  const FACIAL = { none: 'None', stubble: 'Stubble', short: 'Short beard', full: 'Full beard', goatee: 'Goatee', mustache: 'Mustache', braided: 'Braided beard' };
  const MARKS = { freckles: 'Freckles', scar: 'Scar', beauty: 'Beauty mark', warpaint: 'War paint', tattoo: 'Cheek tattoo', vitiligo: 'Vitiligo', bindi: 'Bindi', gold: 'Gold paint', lines: 'Laugh lines' };
  const MAKEUP = { none: 'None', blush: 'Soft blush', liner: 'Winged liner', smoky: 'Smoky eyes', kohl: 'Kohl' };
  const EXPRS = { neutral: 'Neutral', soft: 'Soft smile', smile: 'Smile', laugh: 'Laugh', smirk: 'Smirk', determined: 'Determined', fierce: 'Fierce', surprised: 'Surprised', wink: 'Wink', serene: 'Serene', sad: 'Wistful' };
  const TOPS = { uniform: 'Officer jacket', flight: 'Flight suit', armor: 'Plate armor', tunic: 'Tunic', sweater: 'Turtleneck', tee: 'Crew neck', hoodie: 'Hoodie', blouse: 'Open collar', regal: 'Royal bodice', vest: 'Vest' };
  const OUTERS = { none: 'None', longcoat: 'Long coat', labcoat: 'Lab coat', bomber: 'Fur collar', cape: 'Cape', shawl: 'Shawl', warplate: 'War plate', fur: 'Fur mantle', tabard: 'Surcoat' };
  const HEADS = { none: 'None', circlet: 'Circlet', crown: 'Ember crown', goggles: 'Goggles', headset: 'Comms headset', helmet: 'Flight helmet', beret: 'Beret', cap: 'Field cap', hood: 'Hood up', warhelm: 'Crested war helm', hijab: 'Hijab', turban: 'Turban', headwrap: 'Headwrap' };
  const ACCS = { earrings: 'Earrings', hoops: 'Hoops', necklace: 'Necklace', insignia: 'Insignia', scarf: 'Scarf', pauldron: 'Pauldron', sash: 'Sash' };
  const SCENES = {
    mirror: { name: 'Quarters', a: '#3a2a1e', b: '#120c0a', glow: '#ffcf8a' },
    cockpit: { name: 'Cockpit', a: '#0e2a4a', b: '#04070f', glow: '#7ad0ff' },
    station: { name: 'Station', a: '#1c3a3e', b: '#081214', glow: '#9af0e0' },
    away: { name: 'Away mission', a: '#7a3a22', b: '#1a0c10', glow: '#ffb070' },
    court: { name: 'Royal court', a: '#5a1420', b: '#14060a', glow: '#ffd690' },
  };

  /* ---------- helpers ---------- */
  const n2 = v => Math.round(v * 10) / 10;
  const P = (x, y) => `${n2(x)} ${n2(y)}`;
  const clampC = v => Math.max(0, Math.min(255, Math.round(v)));
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(r, g, b) { return '#' + [r, g, b].map(v => clampC(v).toString(16).padStart(2, '0')).join(''); }
  const shade = (h, k) => { const [r, g, b] = rgb(h); return hex(r * k, g * k, b * k); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  const lum = h => { const [r, g, b] = rgb(h); return (.299 * r + .587 * g + .114 * b) / 255; };
  // smooth closed (or open) curve through points (Catmull-Rom → cubic Bézier)
  function smooth(pts, closed = true) {
    const n = pts.length; let d = `M${P(...pts[0])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
      d += `C${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(...p2)}`;
    }
    return d + (closed ? 'Z' : '');
  }
  const mirrorPts = pts => pts.map(([x, y]) => [200 - x, y]);
  const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const hashStr = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  // a bumpy closed outline, for curly textures
  function bumpy(cx, cy, rx, ry, bumps, amp, from = 0, to = Math.PI * 2, seed = 1) {
    const r = rng(seed), pts = [], n = bumps * 3;
    for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n, k = 1 + (i % 3 === 1 ? amp * (.7 + r() * .6) : -amp * .25); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return pts;
  }

  const FACE_GEO = {
    oval: { fw: 31, cw: 35, jw: 28, chw: 10, chin: 141 }, round: { fw: 33, cw: 37.5, jw: 33, chw: 15, chin: 137 }, square: { fw: 34, cw: 35.5, jw: 34, chw: 16, chin: 139 },
    heart: { fw: 35, cw: 35.5, jw: 26, chw: 8, chin: 140 }, long: { fw: 30, cw: 32.5, jw: 28, chw: 11, chin: 147 }, diamond: { fw: 28, cw: 37.5, jw: 27, chw: 9, chin: 141 },
  };
  const EYE_GEO = {
    almond: { w: 9.6, h: 4.5, tilt: 1.6, crease: 1 }, round: { w: 9, h: 5.6, tilt: 0, crease: 1 }, hooded: { w: 9.6, h: 4.3, tilt: .6, crease: 1, hood: .55 },
    monolid: { w: 10.2, h: 3.7, tilt: 2.6, crease: 0 }, downturned: { w: 9.6, h: 4.6, tilt: -2.4, crease: 1 }, upturned: { w: 9.6, h: 4.4, tilt: 3.4, crease: 1 },
  };
  const NOSE_GEO = { straight: { nw: 7.2, len: 0, br: 1 }, button: { nw: 6.8, len: -3, br: .6, round: 1 }, aquiline: { nw: 7, len: 2, br: 1.4, hook: 1 }, broad: { nw: 9.8, len: 0, br: .7 }, narrow: { nw: 5.6, len: 1, br: 1.2 }, wide: { nw: 11, len: -1, br: .5, round: 1 } };
  const LIP_GEO = { medium: { w: 12, u: 3.4, l: 4.2, bow: 1 }, thin: { w: 11.5, u: 2.2, l: 2.8, bow: .6 }, full: { w: 12.5, u: 4.8, l: 6, bow: 1.2 }, wide: { w: 15, u: 3.6, l: 4.4, bow: .9 }, bow: { w: 11, u: 4, l: 4.6, bow: 2.2 } };
  const EXPR_GEO = {
    neutral: { c: 0, open: 1, brow: [0, 0] }, soft: { c: 1.8, open: .95, brow: [0, 0] }, smile: { c: 3.4, open: .82, brow: [-.5, -.5], cheek: 1 }, laugh: { c: 4, open: .6, brow: [-1, -1], mouth: 1, cheek: 1 },
    smirk: { c: 0, smirk: 3.2, open: .92, brow: [0, -1.4] }, determined: { c: -.4, open: .86, brow: [1.6, 0] }, fierce: { c: -1.2, open: .78, brow: [3.2, -.6] },
    surprised: { c: 0, open: 1.28, brow: [-4, -4], mouth: .5 }, wink: { c: 2.6, open: 1, wink: 1, brow: [0, -.6] }, serene: { c: 1.4, open: 0, brow: [-.6, -.6] }, sad: { c: -1.6, open: .9, brow: [-3, 1] },
  };

  function defaults() {
    return { skin: SKIN[4], face: 'oval', soft: .5, eyes: 'almond', eyeCol: EYE_COL[1], brows: 'soft', browCol: null, nose: 'straight', lips: 'medium', lipCol: null,
      hair: 'curls', hairCol: HAIR_COL[0], facial: 'none', marks: [], makeup: 'none', expr: 'soft', age: 32,
      top: 'uniform', outer: 'none', head: 'none', headCol: '#c9a24a', acc: ['insignia'], c: { pri: '#15151a', sec: '#101014', trim: '#c9a24a', out: '#121218' } };
  }

  /* ---------- drawing ---------- */
  function svg(p, opt = {}) {
    p = { ...defaults(), ...p }; p.c = { ...defaults().c, ...(p.c || {}) };
    const id = 'p' + (opt.uid || hashStr(JSON.stringify(p) + (opt.bg || '') + (opt.frame || '')).toString(36));
    const G = FACE_GEO[p.face] || FACE_GEO.oval, soft = p.soft ?? .5, E = EXPR_GEO[p.expr] || EXPR_GEO.neutral;
    const jw = G.jw - soft * 2.5 + (1 - soft) * 1.5, chw = G.chw - soft * 1.5, top = 52, chin = G.chin - soft * 1.5, cw = G.cw;
    const sk = p.skin, skD = shade(sk, .78), skDD = shade(sk, .6), skL = mix(sk, '#ffffff', .22), dark = lum(sk) < .42;
    const hc = p.age >= 55 ? mix(p.hairCol, '#d8d8dc', .6) : p.age >= 45 ? mix(p.hairCol, '#bdbdc2', .25) : p.hairCol, hcD = shade(hc, .55), hcL = mix(hc, '#ffffff', lum(hc) < .2 ? .18 : .3);
    const lipCol = p.lipCol || mix(shade(sk, dark ? .72 : .86), '#b0524a', dark ? .22 : .38), browCol = p.browCol || (lum(hc) > .6 ? shade(hc, .55) : shade(hc, .9));
    const head = p.head || 'none', covered = ['hijab', 'turban', 'headwrap', 'helmet', 'warhelm'].includes(head), noHair = head === 'hijab' || head === 'helmet' || head === 'warhelm';
    const scene = SCENES[opt.bg] || null, glow = scene ? scene.glow : (opt.glow || '#ffd690');
    const defs = [], back = [], body = [], face = [], front = [], fx = [];
    const D = s => defs.push(s);
    D(`<filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="${id}b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter><filter id="${id}b1"><feGaussianBlur stdDeviation=".7"/></filter>`);
    D(`<linearGradient id="${id}sk" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="${skL}"/><stop offset=".55" stop-color="${sk}"/><stop offset="1" stop-color="${skD}"/></linearGradient>`);
    D(`<radialGradient id="${id}hl" cx=".36" cy=".38" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="${dark ? .2 : .16}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);
    D(`<linearGradient id="${id}hc" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${hcL}"/><stop offset=".45" stop-color="${hc}"/><stop offset="1" stop-color="${hcD}"/></linearGradient>`);
    const cloth = (k, c) => { D(`<linearGradient id="${id}${k}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${mix(c, '#ffffff', .14)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, .6)}"/></linearGradient>`); return `url(#${id}${k})`; };
    const fPri = cloth('cp', p.c.pri), fSec = cloth('cs', p.c.sec), fOut = cloth('co', p.c.out), fHead = cloth('ch', p.headCol || p.c.trim);
    D(`<linearGradient id="${id}gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".45" stop-color="${p.c.trim}"/><stop offset="1" stop-color="${shade(p.c.trim, .55)}"/></linearGradient>`);
    D(`<linearGradient id="${id}mt" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset=".4" stop-color="${mix(p.c.pri, '#9aa4b0', .6)}"/><stop offset="1" stop-color="${shade(mix(p.c.pri, '#6a7480', .5), .5)}"/></linearGradient>`);
    const gold = `url(#${id}gd)`, metal = `url(#${id}mt)`;

    /* face outline */
    const fr = [[100, top], [100 + G.fw * .72, top + 4], [100 + G.fw, top + 21], [100 + cw, 95], [100 + cw * .96, 109], [100 + jw, 124], [100 + chw + 6.5, chin - 6], [100 + chw * .5, chin - 1]];
    const fpts = [...fr, [100, chin], ...mirrorPts(fr.slice(1)).reverse()];
    const facePath = smooth(fpts);
    D(`<clipPath id="${id}fc"><path d="${facePath}"/></clipPath>`);

    /* background */
    if (scene) {
      back.push(`<rect width="200" height="240" fill="url(#${id}bg)"/>`);
      D(`<radialGradient id="${id}bg" cx=".5" cy=".38" r=".8"><stop offset="0" stop-color="${scene.a}"/><stop offset="1" stop-color="${scene.b}"/></radialGradient>`);
      const r = rng(hashStr(opt.bg));
      if (opt.bg === 'cockpit') back.push(`<g stroke="${glow}" stroke-opacity=".22" fill="none"><path d="M0 70 L60 40 L140 40 L200 70"/><path d="M0 200 L40 160 L160 160 L200 200"/><circle cx="160" cy="70" r="16"/><path d="M146 70h28M160 56v28"/></g>` + Array.from({ length: 24 }, () => `<circle cx="${n2(r() * 200)}" cy="${n2(r() * 150)}" r="${n2(.4 + r())}" fill="#fff" opacity="${n2(.2 + r() * .5)}"/>`).join(''));
      if (opt.bg === 'station') back.push(`<g fill="${glow}" opacity=".08">${[20, 70, 120, 170].map(x => `<rect x="${x - 18}" y="30" width="36" height="90" rx="6"/>`).join('')}</g><rect y="150" width="200" height="4" fill="${glow}" opacity=".15"/>`);
      if (opt.bg === 'away') back.push(`<circle cx="150" cy="56" r="26" fill="#ffcf9a" opacity=".55"/><circle cx="150" cy="56" r="40" fill="#ffcf9a" opacity=".12"/><path d="M0 170 Q50 140 100 160 T200 150 V240 H0Z" fill="#2a1418" opacity=".7"/>`);
      if (opt.bg === 'court') back.push(`<g fill="${shade(scene.a, .6)}"><path d="M18 0h28v120l-14 -10 -14 10z"/><path d="M154 0h28v120l-14 -10 -14 10z"/></g><g fill="${glow}" opacity=".35"><circle cx="32" cy="40" r="5"/><circle cx="168" cy="40" r="5"/></g>`);
      if (opt.bg === 'mirror') back.push(`<path d="M30 240 V70 Q30 20 100 20 Q170 20 170 70 V240" fill="none" stroke="${glow}" stroke-opacity=".25" stroke-width="2"/><path d="M38 240 V72 Q38 28 100 28 Q162 28 162 72 V240" fill="${glow}" opacity=".05"/>`);
      back.push(`<ellipse cx="100" cy="96" rx="80" ry="70" fill="${glow}" opacity=".12" filter="url(#${id}b2)"/>`);
    } else if (opt.bgCol) {
      D(`<radialGradient id="${id}bg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${opt.bgCol}" stop-opacity=".75"/><stop offset="1" stop-color="#0b0f1a"/></radialGradient>`);
      back.push(`<rect width="200" height="240" fill="url(#${id}bg)"/>`);
    }

    /* ---------- hair (back layer) ---------- */
    const H = p.hair;
    const longBack = (len, wid = 46, wave = 0) => { const pts = [[100, 40], [100 + wid * .8, 52], [100 + wid, 92], [100 + wid + 2, len - 30]]; for (let i = 0; i <= 4; i++) pts.push([100 + wid - i * wid * .5 + (wave ? Math.sin(i * 2.1) * wave : 0), len + (i % 2 ? -4 : 2) * (wave ? 1.6 : .6)]); const all = [...pts, ...mirrorPts(pts.slice(1, 4)).reverse()]; return all.filter((v, i) => i < pts.length || true); };
    if (!noHair && !covered) {
      if (['long', 'wavy', 'sidesweep', 'longcurls', 'locs', 'boxbraids'].includes(H)) {
        const len = { long: 214, wavy: 206, sidesweep: 210, longcurls: 196, locs: 222, boxbraids: 226 }[H];
        if (H === 'longcurls') back.push(`<path d="${smooth(bumpy(100, 118, 60, 82, 16, .09, Math.PI * .92, Math.PI * 2.08, 7), false)}Z" fill="url(#${id}hc)"/>`);
        else back.push(`<path d="${smooth([[100, 40], [140, 50], [148, 96], [150, len - 40], [140, len], [100, len - 8], [60, len], [50, len - 40], [52, 96], [60, 50]])}" fill="url(#${id}hc)"/>`);
        if (H === 'wavy') back.push(`<path d="M58 120 Q66 150 56 180 M142 120 Q134 150 144 180 M64 100 Q72 140 64 196 M136 100 Q128 140 136 196" stroke="${hcL}" stroke-opacity=".35" stroke-width="2" fill="none"/>`);
        if (H === 'locs' || H === 'boxbraids') { const r = rng(9); let s = ''; for (let i = 0; i < 16; i++) { const x = 54 + i * 6.1, l = len - 10 - r() * 26, w = H === 'locs' ? 5.6 : 4; s += `<path d="M${x} 70 Q${x + (x < 100 ? -6 : 6)} 130 ${x + (x < 100 ? -4 : 4)} ${l}" stroke="${i % 2 ? hc : hcD}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`; if (H === 'boxbraids') s += `<path d="M${x} 72 Q${x + (x < 100 ? -6 : 6)} 130 ${x + (x < 100 ? -4 : 4)} ${l}" stroke="${hcL}" stroke-width="${w * .9}" stroke-dasharray="2 3" stroke-opacity=".45" fill="none"/>`; } back.push(s); }
      }
      if (['bob', 'lob', 'curls'].includes(H)) {
        const len = H === 'bob' ? 140 : H === 'lob' ? 168 : 156;
        if (H === 'curls') back.push(`<path d="${smooth(bumpy(100, 104, 54, 56, 14, .12, Math.PI * .9, Math.PI * 2.1, 3), false)}Z" fill="url(#${id}hc)"/>`);
        else back.push(`<path d="${smooth([[100, 40], [140, 50], [146, 96], [148, len - 10], [136, len], [100, len - 4], [64, len], [52, len - 10], [54, 96], [60, 50]])}" fill="url(#${id}hc)"/>`);
      }
      if (H === 'afro') back.push(`<path d="${smooth(bumpy(100, 78, 64, 58, 22, .06, 0, Math.PI * 2, 5))}" fill="url(#${id}hc)"/><path d="${smooth(bumpy(100, 78, 56, 50, 18, .07, 0, Math.PI * 2, 6))}" fill="${hcL}" opacity=".12"/>`);
      if (H === 'coils') back.push(`<path d="${smooth(bumpy(100, 82, 52, 48, 16, .12, 0, Math.PI * 2, 8))}" fill="url(#${id}hc)"/>`);
      if (H === 'braid' || H === 'braids') { const sides = H === 'braids' ? [-1, 1] : [1]; for (const s of sides) { let b = ''; for (let i = 0; i < 9; i++) b += `<ellipse cx="${100 + s * (40 - i * .6)}" cy="${126 + i * 11}" rx="${7 - i * .3}" ry="7" fill="${i % 2 ? hc : hcD}" stroke="${hcD}" stroke-width=".6"/>`; front.push(`<g>${b}<path d="M${100 + s * 36} 222 l${s * 2} 12" stroke="${p.c.trim}" stroke-width="3"/></g>`); } }
      if (H === 'ponytail') back.push(`<path d="M128 56 Q170 64 160 140 Q154 176 166 206 Q140 178 142 130 Q144 88 122 70Z" fill="url(#${id}hc)"/>`);
      if (H === 'lowtail') back.push(`<path d="M134 110 Q160 130 150 180 Q146 200 156 214 Q134 200 136 170 Q138 136 128 118Z" fill="url(#${id}hc)"/>`);
    }
    if (head === 'hood') back.push(`<path d="${smooth([[100, 26], [150, 42], [160, 100], [158, 160], [140, 176], [100, 180], [60, 176], [42, 160], [40, 100], [50, 42]])}" fill="${fOut}"/><path d="${smooth([[100, 34], [142, 48], [150, 100], [146, 150], [100, 162], [54, 150], [50, 100], [58, 48]])}" fill="${shade(p.c.out, .45)}"/>`);
    if (head === 'hijab') back.push(`<path d="${smooth([[100, 36], [146, 52], [156, 100], [152, 140], [166, 176], [160, 206], [100, 214], [40, 206], [34, 176], [48, 140], [44, 100], [54, 52]])}" fill="${fHead}"/><path d="M60 150 Q70 190 66 210 M140 150 Q130 190 134 210 M84 170 Q100 182 116 170" stroke="${shade(p.headCol || p.c.trim, .7)}" stroke-width="1.4" fill="none" opacity=".6"/>`);
    if (p.outer === 'cape') back.push(`<path d="M24 240 Q30 176 66 160 L134 160 Q170 176 176 240Z" fill="${shade(p.c.out, .7)}"/>`);

    /* ---------- body and clothing ---------- */
    const shoulders = `M0 240 L2 212 C8 186 36 172 70 164 C78 162 84 158 86 150 L114 150 C116 158 122 162 130 164 C164 172 192 186 198 212 L200 240Z`;
    body.push(`<path d="M86 118 L86 156 Q100 166 114 156 L114 118Z" fill="url(#${id}sk)"/><ellipse cx="100" cy="${chin + 4}" rx="20" ry="7" fill="${skDD}" opacity=".5" filter="url(#${id}b)"/>`);
    const T = p.top;
    const torso = T === 'armor' ? metal : fPri;
    body.push(`<path d="${shoulders}" fill="${torso}"/>`);
    body.push(`<path d="M86 150 Q100 162 114 150" stroke="${shade(T === 'armor' ? '#8a929c' : p.c.pri, .5)}" stroke-width="3" fill="none" opacity=".5" filter="url(#${id}b1)"/>`);
    if (T === 'uniform') body.push(`<path d="M86 136 L86 154 Q100 164 114 154 L114 136 Q100 146 86 136Z" fill="${fPri}" stroke="${gold}" stroke-width="1.6"/><path d="M100 160 V240" stroke="${shade(p.c.pri, .55)}" stroke-width="1.4"/>${[176, 194, 212, 230].map(y => `<circle cx="91" cy="${y}" r="2.1" fill="${gold}"/><circle cx="109" cy="${y}" r="2.1" fill="${gold}"/>`).join('')}<path d="M40 176 Q56 166 72 166 L74 176 Q56 176 42 186Z M160 176 Q144 166 128 166 L126 176 Q144 176 158 186Z" fill="${gold}" opacity=".9"/>`);
    if (T === 'flight') body.push(`<path d="M88 150 L100 168 L112 150 Q100 158 88 150" fill="${shade(p.c.pri, .7)}"/><path d="M100 166 V240" stroke="${p.c.trim}" stroke-width="2"/><rect x="128" y="186" width="22" height="12" rx="2" fill="${p.c.trim}" opacity=".85"/><rect x="50" y="186" width="18" height="10" rx="2" fill="${p.c.sec}" stroke="${p.c.trim}" stroke-width=".8"/>`);
    if (T === 'armor') body.push(`<ellipse cx="38" cy="196" rx="36" ry="24" fill="${metal}" stroke="${shade(p.c.trim, .6)}" stroke-width="1.5"/><ellipse cx="162" cy="196" rx="36" ry="24" fill="${metal}" stroke="${shade(p.c.trim, .6)}" stroke-width="1.5"/><path d="M84 148 L116 148 L122 172 Q100 182 78 172Z" fill="${metal}" stroke="${gold}" stroke-width="1.4"/><path d="M60 214 Q100 226 140 214" stroke="${gold}" stroke-width="2" fill="none"/><path d="M14 196 Q38 186 62 196 M138 196 Q162 186 186 196" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>`);
    if (T === 'tunic') body.push(`<path d="M86 152 L100 188 L114 152" fill="url(#${id}sk)" stroke="${shade(p.c.pri, .6)}" stroke-width="1.6"/>${[160, 168, 176].map(y => `<path d="M${92 + (y - 160) * .3} ${y} L${108 - (y - 160) * .3} ${y + 4}" stroke="${p.c.trim}" stroke-width="1.2"/>`).join('')}<path d="M0 222 Q100 236 200 222" stroke="${fSec}" stroke-width="8" fill="none"/>`);
    if (T === 'sweater') body.push(`<path d="M84 124 L84 156 Q100 164 116 156 L116 124 Q100 130 84 124Z" fill="${fPri}"/>${[128, 134, 140, 146, 152].map(y => `<path d="M85 ${y} Q100 ${y + 5} 115 ${y}" stroke="${shade(p.c.pri, .7)}" stroke-width="1" fill="none"/>`).join('')}`);
    if (T === 'tee') body.push(`<path d="M84 152 Q100 172 116 152" stroke="${shade(p.c.pri, .7)}" stroke-width="3" fill="none"/>`);
    if (T === 'hoodie') body.push(`<path d="M70 162 Q100 186 130 162 Q120 150 100 152 Q80 150 70 162Z" fill="${shade(p.c.pri, .82)}"/><path d="M94 178 L92 206 M106 178 L108 206" stroke="${p.c.trim}" stroke-width="1.6"/>`);
    if (T === 'blouse') body.push(`<path d="M86 150 L100 180 L114 150" fill="url(#${id}sk)"/><path d="M84 148 L74 170 L94 166 L100 182 Z M116 148 L126 170 L106 166 L100 182Z" fill="${mix(p.c.pri, '#ffffff', .2)}" stroke="${shade(p.c.pri, .65)}" stroke-width=".8"/>`);
    if (T === 'regal') body.push(`<path d="M70 164 Q100 196 130 164" fill="url(#${id}sk)"/><path d="M68 164 Q100 200 132 164" stroke="${gold}" stroke-width="4" fill="none"/>${Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = 68 + 64 * t, y = 164 + Math.sin(t * Math.PI) * 18; return `<circle cx="${n2(x)}" cy="${n2(y + 5)}" r="1.4" fill="${gold}"/>`; }).join('')}<path d="M100 196 V240" stroke="${gold}" stroke-width="1.5" opacity=".7"/>`);
    if (T === 'vest') body.push(`<path d="M84 150 L100 170 L116 150" fill="${mix(p.c.sec, '#ffffff', .5)}"/><path d="M60 168 L90 162 L100 240 L56 240Z M140 168 L110 162 L100 240 L144 240Z" fill="${fSec}"/><circle cx="96" cy="200" r="1.8" fill="${p.c.trim}"/><circle cx="96" cy="220" r="1.8" fill="${p.c.trim}"/>`);
    const O = p.outer;
    if (O === 'longcoat' || O === 'labcoat') { const oc = O === 'labcoat' ? cloth('lb', '#eceae4') : fOut; body.push(`<path d="M0 240 L2 212 C8 186 36 172 70 164 L84 156 L96 240Z" fill="${oc}"/><path d="M200 240 L198 212 C192 186 164 172 130 164 L116 156 L104 240Z" fill="${oc}"/><path d="M84 156 L74 196 L90 192Z M116 156 L126 196 L110 192Z" fill="${O === 'labcoat' ? '#d8d6d0' : shade(p.c.out, .75)}"/>`); }
    if (O === 'bomber') body.push(`<path d="M60 166 Q100 190 140 166 Q130 150 100 152 Q70 150 60 166Z" fill="${mix(p.c.out, '#d8c8a8', .6)}"/>${Array.from({ length: 14 }, (_, i) => `<path d="M${64 + i * 5.2} ${166 + Math.sin(i / 13 * Math.PI) * 14} l1 4" stroke="#fff" stroke-opacity=".3"/>`).join('')}`);
    if (O === 'cape') body.push(`<path d="M0 240 L2 210 C8 184 36 168 74 160 L78 176 Q40 190 26 240Z M200 240 L198 210 C192 184 164 168 126 160 L122 176 Q160 190 174 240Z" fill="${fOut}"/><circle cx="78" cy="170" r="5" fill="${gold}"/><circle cx="122" cy="170" r="5" fill="${gold}"/><path d="M78 170 Q100 182 122 170" stroke="${gold}" stroke-width="1.4" fill="none"/>`);
    if (O === 'warplate') {   // layered pauldrons, engraved, with a gorget
      const tr = shade(p.c.trim, .55);
      for (const s of [-1, 1]) for (let k = 2; k >= 0; k--) { const y = 162 + k * 13, dx = 44 + k * 4; body.push(`<path d="M${100 + s * dx} ${y + 4} Q${100 + s * (94 + k * 3)} ${y - 14} ${100 + s * (106 + k * 2)} ${y + 46} Q${100 + s * 80} ${y + 32} ${100 + s * (dx + 2)} ${y + 30}Z" fill="${metal}" stroke="${tr}" stroke-width="1.4"/><path d="M${100 + s * (dx + 8)} ${y + 8} Q${100 + s * 86} ${y - 2} ${100 + s * (96 + k * 2)} ${y + 34}" stroke="${gold}" stroke-width="1" fill="none" opacity=".7"/>${[0, 1, 2].map(j => `<circle cx="${100 + s * (dx + 10 + j * 14)}" cy="${y + 10 + j * 5}" r="1.5" fill="${gold}"/>`).join('')}`); }
      body.push(`<path d="M78 150 Q100 170 122 150 L126 168 Q100 188 74 168Z" fill="${metal}" stroke="${gold}" stroke-width="1.2"/><path d="M80 160 Q100 178 120 160" stroke="${gold}" stroke-width=".8" fill="none" opacity=".7"/><path d="M100 186 V240" stroke="${tr}" stroke-width="2" opacity=".6"/><path d="M86 196 Q100 206 114 196 M84 214 Q100 224 116 214" stroke="${gold}" stroke-width=".9" fill="none" opacity=".55"/>`);
    }
    if (O === 'fur') {   // a heavy fur mantle over the shoulders
      const fc = mix(p.c.out, '#7a5a3c', .65), fl = mix(fc, '#e8d8b8', .35), fd = shade(fc, .6);
      body.push(`<path d="M2 230 C8 186 48 160 84 154 Q100 172 116 154 C152 160 192 186 198 230 Q150 204 100 212 Q50 204 2 230Z" fill="${fc}"/>` + Array.from({ length: 34 }, (_, i) => { const t = i / 33, x = 6 + t * 188, y = 222 - Math.sin(t * Math.PI) * 58 + (i % 3) * 4; return `<path d="M${x} ${y} q${(i % 2 ? 3 : -3)} ${-9 - (i % 4) * 2} ${(i % 2 ? 6 : -2)} ${-15 - (i % 5)}" stroke="${i % 3 ? fl : fd}" stroke-width="${1.4 + (i % 3) * .5}" fill="none" stroke-linecap="round" opacity=".85"/>`; }).join('') + `<path d="M40 202 Q100 226 160 202" stroke="${fd}" stroke-width="5" fill="none" opacity=".4"/>`);
    }
    if (O === 'tabard') {   // a pale surcoat over mail, with a sunburst emblem
      const tc = mix('#ece6d6', p.c.trim, .12), sc = shade(p.c.pri, .9);
      body.push(`<path d="M64 170 Q100 182 136 170 L146 240 L54 240Z" fill="${tc}" stroke="${gold}" stroke-width="1.4"/><path d="M68 176 Q100 188 132 176" stroke="${gold}" stroke-width="1" fill="none" opacity=".6"/><circle cx="100" cy="214" r="11" fill="${sc}" stroke="${gold}" stroke-width="1.6"/>${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<path d="M${100 + Math.cos(a) * 13} ${214 + Math.sin(a) * 13} L${100 + Math.cos(a) * 18} ${214 + Math.sin(a) * 18}" stroke="${gold}" stroke-width="1.6"/>`; }).join('')}<circle cx="100" cy="214" r="4" fill="${gold}"/>`);
    }
    if (O === 'shawl') body.push(`<path d="M10 220 C20 186 56 164 86 158 Q100 176 114 158 C144 164 180 186 190 220 Q150 200 100 206 Q50 200 10 220Z" fill="${fOut}"/><path d="M30 206 Q60 190 90 196 M170 206 Q140 190 110 196" stroke="${mix(p.c.out, '#ffffff', .3)}" stroke-width="1.2" fill="none" opacity=".6"/>`);
    const A = p.acc || [];
    if (A.includes('scarf')) body.push(`<path d="M80 140 Q100 158 120 140 L124 160 Q100 176 76 160Z" fill="${p.c.trim}"/><path d="M112 160 L118 204 L106 206 L104 168Z" fill="${shade(p.c.trim, .8)}"/>`);
    if (A.includes('necklace')) body.push(`<path d="M84 152 Q100 178 116 152" stroke="${gold}" stroke-width="1.2" fill="none"/><path d="M100 172 l-4 6 l4 6 l4 -6z" fill="${p.c.trim}" stroke="#fff3" stroke-width=".6"/>`);
    if (A.includes('insignia')) body.push(`<path d="M134 190 l6 -4 l6 4 l-2 8 h-8z" fill="${gold}" stroke="${shade(p.c.trim, .5)}" stroke-width=".6"/>`);
    if (A.includes('sash')) body.push(`<path d="M40 176 L56 168 L170 240 L148 240Z" fill="${p.c.trim}" opacity=".9"/>`);
    if (A.includes('pauldron')) body.push(`<path d="M138 168 Q176 170 190 204 Q164 196 140 190Z" fill="${metal}" stroke="${gold}" stroke-width="1.2"/>`);

    /* ---------- ears ---------- */
    const earX = cw + .5;
    if (!['hijab', 'helmet'].includes(head)) for (const s of [-1, 1]) face.push(`<path d="M${100 + s * (earX - 3)} 98 Q${100 + s * (earX + 7)} 92 ${100 + s * (earX + 6)} 104 Q${100 + s * (earX + 5)} 116 ${100 + s * (earX - 2)} 116Z" fill="${s < 0 ? skL : skD}"/><path d="M${100 + s * (earX + 2)} 100 Q${100 + s * (earX + 4)} 106 ${100 + s * (earX)} 112" stroke="${skDD}" stroke-width="1" fill="none" opacity=".6"/>`);

    /* ---------- face ---------- */
    face.push(`<path d="${facePath}" fill="url(#${id}sk)"/>`);
    face.push(`<g clip-path="url(#${id}fc)"><path d="${facePath}" fill="url(#${id}hl)"/><ellipse cx="${100 + cw * .9}" cy="112" rx="14" ry="34" fill="${skDD}" opacity=".18" filter="url(#${id}b2)"/><ellipse cx="100" cy="${top + 4}" rx="40" ry="12" fill="${skDD}" opacity=".12" filter="url(#${id}b2)"/>`);
    const blush = (p.makeup === 'blush' ? .3 : .07) + (E.cheek ? .05 : 0);
    face.push(`<ellipse cx="78" cy="115" rx="10" ry="6" fill="#e0706a" opacity="${blush}" filter="url(#${id}b)"/><ellipse cx="122" cy="115" rx="10" ry="6" fill="#e0706a" opacity="${blush}" filter="url(#${id}b)"/>`);
    if ((p.marks || []).includes('vitiligo')) face.push(`<path d="${smooth(bumpy(118, 82, 12, 9, 6, .25, 0, Math.PI * 2, 11))}" fill="${mix(sk, '#f8e8e0', .7)}" opacity=".9" filter="url(#${id}b1)"/><path d="${smooth(bumpy(82, 128, 9, 7, 5, .25, 0, Math.PI * 2, 12))}" fill="${mix(sk, '#f8e8e0', .7)}" opacity=".9" filter="url(#${id}b1)"/>`);
    // cheekbone and jaw contour, laugh lines, age
    face.push(`<path d="M${100 - cw + 6} 118 Q${100 - jw + 4} 130 ${100 - chw - 4} ${chin - 6}" stroke="${skDD}" stroke-width="3" opacity=".12" fill="none" filter="url(#${id}b)"/>`);
    if (p.age >= 45 || (p.marks || []).includes('lines')) face.push(`<path d="M88 122 Q84 130 87 136 M112 122 Q116 130 113 136" stroke="${skDD}" stroke-width="1" fill="none" opacity="${p.age >= 55 ? .5 : .32}"/>`);
    if (p.age >= 45) face.push(`<path d="M80 72 Q100 69 120 72 M84 77 Q100 75 116 77" stroke="${skDD}" stroke-width=".7" fill="none" opacity=".35"/><path d="M${100 - 15.5 - 12} 98 l-4 -2 M${100 - 15.5 - 12} 101 l-4 1 M${100 + 15.5 + 12} 98 l4 -2 M${100 + 15.5 + 12} 101 l4 1" stroke="${skDD}" stroke-width=".6" opacity=".45"/>`);
    face.push(`</g>`);

    /* eyes */
    const EG = EYE_GEO[p.eyes] || EYE_GEO.almond, open = E.open;
    for (const s of [-1, 1]) {
      const cx = 100 + s * 15.5, cy = 100, w = EG.w, h = EG.h, inner = [cx - s * w, cy + EG.tilt / 2], outer = [cx + s * w, cy - EG.tilt / 2];
      const closed = open === 0 || (E.wink && s === 1);
      // socket shading
      face.push(`<ellipse cx="${cx}" cy="${cy - 3}" rx="${w + 3}" ry="${h + 3}" fill="${skDD}" opacity="${p.makeup === 'smoky' ? .5 : .14}" filter="url(#${id}b)"/>`);
      if (p.makeup === 'smoky') face.push(`<ellipse cx="${cx}" cy="${cy - 4}" rx="${w + 2}" ry="${h + 2}" fill="#2a1a2a" opacity=".35" filter="url(#${id}b)"/>`);
      if (closed) { face.push(`<path d="M${P(...inner)} Q${P(cx, cy + h * .7)} ${P(...outer)}" stroke="#1a1210" stroke-width="1.6" fill="none" stroke-linecap="round"/>`); continue; }
      const up = `M${P(...inner)} Q${P(cx - s * w * .15, cy - h * 1.6 * open)} ${P(...outer)}`, lo = `Q${P(cx + s * w * .1, cy + h * 1.08 * Math.max(.7, open))} ${P(...inner)}`;
      D(`<clipPath id="${id}e${s > 0 ? 'r' : 'l'}"><path d="${up} ${lo}Z"/></clipPath>`);
      const ir = Math.min(h * 1.02, w * .55) * (EG.hood ? .95 : 1);
      face.push(`<path d="${up} ${lo}Z" fill="#f2ebe4"/><g clip-path="url(#${id}e${s > 0 ? 'r' : 'l'})"><circle cx="${cx + s * .3}" cy="${cy + .4}" r="${n2(ir)}" fill="url(#${id}ir)"/><circle cx="${cx + s * .3}" cy="${cy + .4}" r="${n2(ir * .42)}" fill="#0a0808"/><circle cx="${cx - 1.4}" cy="${cy - ir * .4}" r="1" fill="#fff" opacity=".9"/><path d="${up}" stroke="${skDD}" stroke-width="${n2(h * .9)}" opacity=".25" fill="none"/></g>`);
      const lw = p.makeup === 'liner' || p.makeup === 'kohl' ? 2.2 : 1.5;
      face.push(`<path d="${up}" stroke="#1a1210" stroke-width="${lw}" fill="none" stroke-linecap="round"/><path d="M${P(...outer)} ${lo}" stroke="${p.makeup === 'kohl' ? '#1a1210' : skDD}" stroke-width="${p.makeup === 'kohl' ? 1.2 : .7}" fill="none" opacity="${p.makeup === 'kohl' ? .9 : .5}"/>`);
      if (p.makeup === 'liner') face.push(`<path d="M${P(...outer)} l${s * 4} -2.6" stroke="#1a1210" stroke-width="1.6" stroke-linecap="round"/>`);
      if (EG.crease) face.push(`<path d="M${P(inner[0] + s * 1, inner[1] - 2)} Q${P(cx, cy - h * 2.3 * Math.max(.8, open))} ${P(outer[0] - s * .5, outer[1] - 2.6)}" stroke="${skDD}" stroke-width=".8" fill="none" opacity=".55"/>`);
      if (EG.hood) face.push(`<path d="M${P(inner[0], inner[1] - 1.5)} Q${P(cx, cy - h * 2)} ${P(outer[0] + s * 1, outer[1] - .5)} Q${P(cx, cy - h * 1.15)} ${P(inner[0], inner[1] - 1.5)}Z" fill="${sk}"/>`);
      face.push(`<path d="M${P(inner[0] + s * 1, cy + h * 1.6)} Q${P(cx, cy + h * 2.3)} ${P(outer[0] - s * 1, cy + h * 1.4)}" stroke="${skDD}" stroke-width=".6" fill="none" opacity=".3"/>`);
    }
    const ic = p.eyeCol;
    D(`<radialGradient id="${id}ir" cx=".45" cy=".45" r=".55"><stop offset="0" stop-color="${mix(ic, '#ffffff', .25)}"/><stop offset=".7" stop-color="${ic}"/><stop offset="1" stop-color="${shade(ic, .4)}"/></radialGradient>`);

    /* brows */
    const BT = { soft: [2.6, 2], arched: [2.4, 4], straight: [2.8, .6], angled: [3, 3.4], bold: [4.2, 1.8] }[p.brows] || [2.6, 2];
    const bth = BT[0] * (1.15 - soft * .3);
    for (const s of [-1, 1]) {
      const by = 85.5, inX = 100 + s * 5.5, outX = 100 + s * 27, inY = by + 1.5 + E.brow[0] - (E.smirk && s > 0 ? 1.6 : 0), outY = by + 1 + E.brow[1], midY = by - BT[1] + (E.brow[0] + E.brow[1]) / 2;
      const mx = 100 + s * (p.brows === 'angled' ? 20 : 16);
      face.push(`<path d="M${P(inX, inY + bth / 2)} Q${P(mx, midY + bth * .6)} ${P(outX, outY)} Q${P(mx, midY - bth * .6)} ${P(inX, inY - bth / 2)}Z" fill="${browCol}" stroke="${browCol}" stroke-width=".4" stroke-linejoin="round"/>`);
    }

    /* nose */
    const NG = NOSE_GEO[p.nose] || NOSE_GEO.straight, tip = 117 + NG.len, nw = NG.nw;
    face.push(`<path d="M103 96 Q${104 + NG.br} ${tip - 10} ${104 + nw * .45} ${tip - 2}" stroke="${skDD}" stroke-width="2.6" opacity=".28" fill="none" filter="url(#${id}b1)"/>`);
    if (NG.hook) face.push(`<path d="M99 100 Q101 106 99.5 112" stroke="${skL}" stroke-width="1.6" opacity=".6" fill="none"/>`);
    face.push(`<ellipse cx="99" cy="${tip - 2.2}" rx="${NG.round ? 3.4 : 2.6}" ry="2" fill="#fff" opacity=".22"/><path d="M${100 - nw} ${tip - 1.4} Q${100 - nw - 2.2} ${tip + 3} ${100 - nw * .35} ${tip + 3.4} Q100 ${tip + 4.8} ${100 + nw * .35} ${tip + 3.4} Q${100 + nw + 2.2} ${tip + 3} ${100 + nw} ${tip - 1.4}" stroke="${skDD}" stroke-width="1.15" fill="none" opacity=".7"/><ellipse cx="${100 - nw * .42}" cy="${tip + 2.3}" rx="1.7" ry=".9" fill="${shade(sk, .4)}" opacity=".65"/><ellipse cx="${100 + nw * .42}" cy="${tip + 2.3}" rx="1.7" ry=".9" fill="${shade(sk, .4)}" opacity=".65"/>`);

    /* facial hair (under the mouth) */
    const F = p.facial || 'none', my = tip + 12;
    if (F === 'stubble') { D(`<pattern id="${id}st" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="${hcD}"/></pattern>`); face.push(`<path d="M${100 - cw + 4} 110 Q${100 - jw} 132 ${100 - chw} ${chin - 2} Q100 ${chin + 2} ${100 + chw} ${chin - 2} Q${100 + jw} 132 ${100 + cw - 4} 110 Q${100 + 18} 122 100 ${my - 5} Q${100 - 18} 122 ${100 - cw + 4} 110Z" fill="url(#${id}st)" opacity=".7"/>`); }
    if (['short', 'full', 'braided', 'goatee'].includes(F)) {
      const ext = F === 'full' || F === 'braided' ? 14 : F === 'short' ? 4 : 2;
      const beard = F === 'goatee' ? `M${100 - 11} ${my + 2} Q100 ${my + 4} ${100 + 11} ${my + 2} Q${100 + 10} ${chin + ext} 100 ${chin + ext + 2} Q${100 - 10} ${chin + ext} ${100 - 11} ${my + 2}Z`
        : `M${100 - cw + 2} 104 Q${100 - cw + 1} 126 ${100 - chw - 8} ${chin - 4 + ext * .5} Q100 ${chin + ext + 4} ${100 + chw + 8} ${chin - 4 + ext * .5} Q${100 + cw - 1} 126 ${100 + cw - 2} 104 L${100 + cw - 5} 106 Q${100 + 20} 124 ${100 + 9} ${my + 4} Q100 ${my + 7} ${100 - 9} ${my + 4} Q${100 - 20} 124 ${100 - cw + 5} 106Z`;
      face.push(`<path d="${beard}" fill="url(#${id}hc)"/><path d="${beard}" fill="none" stroke="${hcL}" stroke-width=".8" stroke-dasharray="1.5 2.5" opacity=".4"/>`);
      if (F === 'braided') face.push(`${[0, 1, 2].map(i => `<ellipse cx="100" cy="${chin + 18 + i * 7}" rx="${4.4 - i * .6}" ry="4" fill="${i % 2 ? hc : hcD}"/>`).join('')}<rect x="96" y="${chin + 36}" width="8" height="3" rx="1" fill="${p.c.trim}"/>`);
    }
    if (['short', 'full', 'braided', 'goatee', 'mustache'].includes(F)) face.push(`<path d="M${100 - 14} ${my + 1} Q${100 - 8} ${my - 5} 100 ${my - 3.4} Q${100 + 8} ${my - 5} ${100 + 14} ${my + 1} Q${100 + 6} ${my - 1} 100 ${my} Q${100 - 6} ${my - 1} ${100 - 14} ${my + 1}Z" fill="${hc}"/>`);

    /* mouth */
    const LG = LIP_GEO[p.lips] || LIP_GEO.medium, lw = LG.w, mY = my + 3, c = E.c, sm = E.smirk || 0, cL = c, cR = c + sm;
    const upper = `M${P(100 - lw, mY - cL)} C${P(100 - lw * .55, mY - LG.u * .75)} ${P(100 - 3, mY - LG.u - LG.bow * .4)} ${P(100, mY - LG.u + LG.bow * .5)} C${P(100 + 3, mY - LG.u - LG.bow * .4)} ${P(100 + lw * .55, mY - LG.u * .75)} ${P(100 + lw, mY - cR)}`;
    const line = `Q${P(100, mY + 1 - (c > 2 ? -1 : 0))} ${P(100 - lw, mY - cL)}`;
    if (E.mouth) {
      const oh = E.mouth * 7;
      face.push(`<path d="M${P(100 - lw, mY - cL)} Q${P(100, mY - 1.5)} ${P(100 + lw, mY - cR)} Q${P(100, mY + oh * 1.6)} ${P(100 - lw, mY - cL)}Z" fill="#3a1414"/><path d="M${P(100 - lw + 2.5, mY - cL + .6)} Q100 ${mY + .4} ${P(100 + lw - 2.5, mY - cR + .6)} L${P(100 + lw - 4, mY + 1.8)} Q100 ${mY + 3} ${P(100 - lw + 4, mY + 1.8)}Z" fill="#f4efe8"/>`);
      face.push(`<path d="${upper} Q${P(100, mY - 1.4)} ${P(100 - lw, mY - cL)}Z" fill="${shade(lipCol, .88)}"/><path d="M${P(100 - lw, mY - cL)} Q${P(100, mY + oh * 1.6 + LG.l)} ${P(100 + lw, mY - cR)} Q${P(100, mY + oh * 1.6 + 1)} ${P(100 - lw, mY - cL)}Z" fill="${lipCol}"/>`);
    } else {
      face.push(`<path d="${upper} ${line}Z" fill="${shade(lipCol, .86)}"/><path d="M${P(100 - lw, mY - cL)} Q${P(100 - lw * .3, mY + LG.l * 1.55)} ${P(100, mY + LG.l * 1.5)} Q${P(100 + lw * .3, mY + LG.l * 1.55)} ${P(100 + lw, mY - cR)} ${line.replace(/Q[^ ]+ [^ ]+ ([^ ]+ [^ ]+)$/, (m) => m)}Z" fill="${lipCol}"/>`);
      face.push(`<ellipse cx="100" cy="${mY + LG.l * .75}" rx="${lw * .4}" ry="${LG.l * .3}" fill="#fff" opacity=".18"/><path d="M${P(100 - lw, mY - cL)} ${line.replace(/^Q/, 'Q')}" stroke="${shade(lipCol, .45)}" stroke-width=".9" fill="none"/>`);
      face.push(`<path d="M${P(100 - lw, mY - cL)} Q${P(100, mY + 1 - (c > 2 ? -1.2 : 0))} ${P(100 + lw, mY - cR)}" stroke="${shade(lipCol, .4)}" stroke-width="1" fill="none" stroke-linecap="round"/>`);
      if (c > 1.5 || sm) face.push(`<path d="M${P(100 - lw - 1.5, mY - cL - 1)} q-1 1.6 .2 3" stroke="${skDD}" stroke-width=".7" fill="none" opacity="${c > 1.5 ? .5 : 0}"/><path d="M${P(100 + lw + 1.5, mY - cR - 1)} q1 1.6 -.2 3" stroke="${skDD}" stroke-width=".7" fill="none" opacity=".5"/>`);
    }
    face.push(`<ellipse cx="100" cy="${mY + LG.l * 1.5 + 4}" rx="6" ry="2.4" fill="${skDD}" opacity=".18" filter="url(#${id}b1)"/>`);

    /* marks */
    const M = p.marks || [];
    if (M.includes('freckles')) { const r = rng(hashStr(sk + 'f')); let s = ''; for (let i = 0; i < 34; i++) { const side = i % 2 ? 1 : -1, x = 100 + side * (5 + r() * 26), y = 104 + r() * 16; s += `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(.4 + r() * .45)}" fill="${shade(sk, .66)}" opacity=".42"/>`; } face.push(s); }
    if (M.includes('scar')) face.push(`<path d="M76 84 L86 112" stroke="${mix(sk, '#d07a7a', .5)}" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M76 84 L86 112" stroke="${skL}" stroke-width=".7" stroke-linecap="round"/>${[0, 1, 2].map(i => `<path d="M${78 + i * 3} ${90 + i * 7} l3 -1.5" stroke="${mix(sk, '#d07a7a', .5)}" stroke-width=".7"/>`).join('')}`);
    if (M.includes('beauty')) face.push(`<circle cx="114" cy="${mY - 4}" r="1.1" fill="#2a1810"/>`);
    if (M.includes('warpaint')) { const wc = shade(p.c.trim === '#c9a24a' ? '#a02a22' : p.c.trim, .7); face.push(`<g opacity=".72" filter="url(#${id}b1)"><path d="M70 108 Q78 104 88 107 L86 111 Q78 109 71 112Z M130 108 Q122 104 112 107 L114 111 Q122 109 129 112Z" fill="${wc}"/><path d="M73 116 L88 114 M127 116 L112 114" stroke="${wc}" stroke-width="2.2" stroke-linecap="round"/></g><path d="M100 72 L100 88" stroke="${wc}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`); }
    if (M.includes('tattoo')) face.push(`<g stroke="#26304a" stroke-width="1" fill="none" opacity=".7"><path d="M122 112 q8 4 6 14 M126 110 q8 6 4 18 M118 118 l6 2"/></g>`);
    if (M.includes('bindi')) face.push(`<circle cx="100" cy="88" r="1.9" fill="#c0202a"/><circle cx="100" cy="88" r="1.9" fill="none" stroke="#ffd690" stroke-width=".5"/>`);
    if (M.includes('gold')) face.push(`<g fill="${gold}">${[[72, 106], [70, 111], [74, 116], [128, 106], [130, 111], [126, 116]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1"/>`).join('')}</g>`);

    /* ---------- hair (front layer) ---------- */
    const cap = (vol, hairY, sideY, partX = 100, fill = `url(#${id}hc)`) => `<path d="M${100 - 38 - vol} ${sideY} C${100 - 42 - vol} ${48 - vol} ${100 - 22} ${38 - vol * 1.2} 100 ${38 - vol * 1.2} C${100 + 22} ${38 - vol * 1.2} ${100 + 42 + vol} ${48 - vol} ${100 + 38 + vol} ${sideY} L${100 + 33} ${sideY} C${100 + 33} ${hairY + 6} ${partX + 14} ${hairY - 4} ${partX} ${hairY} C${partX - 14} ${hairY - 4} ${100 - 33} ${hairY + 6} ${100 - 33} ${sideY}Z" fill="${fill}"/>`;
    const strands = (pts, op = .35) => `<path d="${pts}" stroke="${hcL}" stroke-width="1.3" stroke-opacity="${op}" fill="none" stroke-linecap="round"/>`;
    if (!noHair) {
      if (head === 'turban' || head === 'headwrap') { if (['crop', 'fade', 'buzz', 'twists', 'coils', 'afro', 'cornrows', 'curls', 'locs', 'boxbraids', 'long', 'wavy'].includes(H)) front.push(`<path d="M${100 - 36} 98 Q${100 - 37} 86 ${100 - 33} 80 L${100 - 30} 96Z M${100 + 36} 98 Q${100 + 37} 86 ${100 + 33} 80 L${100 + 30} 96Z" fill="url(#${id}hc)"/>`); }
      else switch (H) {
        case 'bald': front.push(`<ellipse cx="88" cy="58" rx="12" ry="6" fill="#fff" opacity=".12"/>`); break;
        case 'buzz': front.push(`<g opacity=".82">${cap(1, 66, 92)}</g>`); break;
        case 'crop': front.push(cap(4, 64, 90) + strands(`M80 54 q10 -6 22 -2 M96 50 q12 -3 22 4`)); break;
        case 'fade': D(`<linearGradient id="${id}fd" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="${hc}"/><stop offset="1" stop-color="${hc}" stop-opacity=".15"/></linearGradient>`); front.push(cap(2, 66, 94, 100, `url(#${id}fd)`) + `<path d="M${100 - 30} 60 Q100 30 ${100 + 30} 60 Q100 52 ${100 - 30} 60Z" fill="url(#${id}hc)"/>` + strands(`M78 50 q4 -4 8 0 M92 46 q4 -4 8 0 M106 46 q4 -4 8 0`, .3)); break;
        case 'undercut': front.push(`<g opacity=".6">${cap(1, 66, 94)}</g><path d="M62 70 Q60 40 100 34 Q146 32 146 62 Q120 50 92 60 Q74 66 62 70Z" fill="url(#${id}hc)"/>` + strands(`M70 60 Q100 42 140 52 M76 64 Q100 50 130 56`)); break;
        case 'pompadour': front.push(cap(3, 66, 92) + `<path d="M66 64 Q62 30 100 26 Q140 26 136 60 Q120 44 100 46 Q78 46 66 64Z" fill="url(#${id}hc)"/>` + strands(`M76 52 Q100 30 128 48`)); break;
        case 'crest': front.push(`<g opacity=".55">${cap(1, 66, 94)}</g><path d="M88 66 Q84 34 100 22 Q116 34 112 66 Q100 58 88 66Z" fill="url(#${id}hc)"/>`); break;
        case 'twists': { let s = cap(3, 64, 92); for (let i = 0; i < 11; i++) { const x = 66 + i * 6.8, y = 46 + Math.abs(i - 5) * 2.4; s += `<path d="M${x} ${y + 16} Q${x - 2} ${y + 6} ${x + 1} ${y - 4}" stroke="${i % 2 ? hc : hcD}" stroke-width="5.4" stroke-linecap="round" fill="none"/><path d="M${x - 1} ${y + 12} l2 -3 M${x - 1} ${y + 5} l2 -3" stroke="${hcL}" stroke-width="1" opacity=".5"/>`; } front.push(s); break; }
        case 'afro': front.push(`<path d="${smooth([...bumpy(100, 66, 50, 30, 10, .08, Math.PI * 1.02, Math.PI * 1.98, 21), [134, 80], [100, 66], [66, 80]])}" fill="url(#${id}hc)"/>`); break;
        case 'coils': { let s = cap(3, 62, 92); const r = rng(5); for (let i = 0; i < 22; i++) { const a = Math.PI * (1.05 + .9 * i / 21), x = 100 + Math.cos(a) * 40, y = 70 + Math.sin(a) * 28; s += `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(5 + r() * 2)}" fill="${i % 3 ? hc : hcD}"/>`; } front.push(s); break; }
        case 'cornrows': { let s = cap(1.5, 62, 96); for (let i = -4; i <= 4; i++) s += `<path d="M${100 + i * 7} 62 Q${100 + i * 9} 46 ${100 + i * 11} 34" stroke="${hcD}" stroke-width="1.4" fill="none"/><path d="M${100 + i * 7 + 3} 60 Q${100 + i * 9 + 3} 46 ${100 + i * 11 + 3} 36" stroke="${hcL}" stroke-width="1" stroke-dasharray="2 2" opacity=".5" fill="none"/>`; front.push(s); break; }
        case 'locs': case 'boxbraids': { let s = cap(3, 62, 94, 96); for (let i = 0; i < 5; i++) { const x = 100 - cw - 3 - i * 2.6, l = 160 + i * 9; s += `<path d="M${x + 6} 72 Q${x - 4} 110 ${x - 2} ${l}" stroke="${i % 2 ? hc : hcD}" stroke-width="${H === 'locs' ? 5.2 : 3.8}" stroke-linecap="round" fill="none"/>`; } front.push(s + strands(`M78 50 Q96 44 120 52`, .3)); break; }
        case 'pixie': front.push(cap(3, 62, 88, 112) + `<path d="M66 68 Q76 50 112 54 Q96 60 88 74 Q76 70 66 68Z" fill="url(#${id}hc)"/>` + strands(`M74 60 Q92 52 112 56`)); break;
        case 'bob': front.push(cap(4, 62, 120, 108) + `<path d="M62 76 Q70 52 104 54 Q92 62 84 80 Z" fill="url(#${id}hc)"/>` + strands(`M70 70 Q86 56 106 56 M140 80 Q144 100 142 118`)); break;
        case 'lob': front.push(cap(4, 64, 128, 92) + strands(`M68 80 Q64 110 66 128 M134 80 Q138 110 134 128`)); break;
        case 'long': front.push(cap(4, 64, 112, 100) + `<path d="M62 92 Q58 140 66 196 L74 196 Q66 140 68 96Z M138 92 Q142 140 134 196 L126 196 Q134 140 132 96Z" fill="url(#${id}hc)"/>` + strands(`M66 100 Q62 140 68 190 M134 100 Q138 140 132 190`)); break;
        case 'wavy': front.push(cap(5, 64, 110, 106) + `<path d="M62 92 Q54 120 64 140 Q56 160 66 190 L72 188 Q66 160 72 140 Q64 120 68 96Z M138 92 Q146 120 136 140 Q144 160 134 190 L128 188 Q134 160 128 140 Q136 120 132 96Z" fill="url(#${id}hc)"/>`); break;
        case 'sidesweep': front.push(cap(5, 66, 110, 124) + `<path d="M60 92 Q62 56 124 56 Q100 64 86 82 Q72 98 70 120 Q62 110 60 92Z" fill="url(#${id}hc)"/>` + strands(`M70 90 Q84 66 118 58`)); break;
        case 'curls': case 'longcurls': { let s = cap(5, 62, 100); const r = rng(13); for (let i = 0; i < 14; i++) { const a = Math.PI * (1.05 + .9 * i / 13), x = 100 + Math.cos(a) * 38, y = 66 + Math.sin(a) * 24; s += `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(5.5 + r() * 2.5)}" fill="${i % 2 ? hc : hcD}"/><circle cx="${n2(x - 1.5)}" cy="${n2(y - 1.5)}" r="1.6" fill="${hcL}" opacity=".4"/>`; } front.push(s); break; }
        case 'ponytail': case 'lowtail': front.push(cap(2, 64, 92, 100) + strands(`M70 64 Q100 40 132 62 M76 58 Q104 42 128 56`, .4) + (H === 'ponytail' ? `<path d="M122 52 q8 -4 10 4" stroke="${p.c.trim}" stroke-width="3" fill="none"/>` : '')); break;
        case 'bun': case 'topknot': case 'doublebun': {
          let s = cap(2, 64, 92) + strands(`M70 64 Q100 42 132 64`, .35);
          if (H === 'doublebun') s += `<circle cx="72" cy="46" r="13" fill="url(#${id}hc)"/><circle cx="128" cy="46" r="13" fill="url(#${id}hc)"/>`;
          else s += `<circle cx="100" cy="${H === 'topknot' ? 28 : 32}" r="${H === 'topknot' ? 10 : 15}" fill="url(#${id}hc)"/><path d="M${H === 'topknot' ? 90 : 86} ${H === 'topknot' ? 36 : 42} Q100 ${H === 'topknot' ? 40 : 46} ${H === 'topknot' ? 110 : 114} ${H === 'topknot' ? 36 : 42}" stroke="${p.c.trim}" stroke-width="2.4" fill="none"/>`;
          front.push(s); break; }
        case 'braid': case 'braids': front.push(cap(2, 64, 96, H === 'braids' ? 100 : 92) + strands(`M70 64 Q100 44 132 64`, .35)); break;
        default: front.push(cap(3, 64, 92));
      }
    }

    /* ---------- headwear ---------- */
    const hcl = p.headCol || p.c.trim, hd = shade(hcl, .65);
    if (head === 'circlet') front.push(`<path d="M62 74 Q100 62 138 74" stroke="${gold}" stroke-width="2.6" fill="none"/><path d="M100 64 l-4 5 l4 5 l4 -5z" fill="${p.c.trim === '#c9a24a' ? '#4ad0ff' : p.c.trim}" stroke="#fff8" stroke-width=".6"/>`);
    if (head === 'crown') front.push(`<path d="M64 62 L66 38 L78 52 L88 30 L100 48 L112 30 L122 52 L134 38 L136 62 Q100 54 64 62Z" fill="${gold}" stroke="${shade(p.c.trim, .5)}" stroke-width="1"/><circle cx="100" cy="56" r="3" fill="#ff5a2a"/><circle cx="82" cy="58" r="2" fill="#ffb02a"/><circle cx="118" cy="58" r="2" fill="#ffb02a"/>`);
    if (head === 'goggles') front.push(`<path d="M58 66 Q100 54 142 66" stroke="${hd}" stroke-width="5" fill="none"/><circle cx="84" cy="60" r="9" fill="${metal}"/><circle cx="116" cy="60" r="9" fill="${metal}"/><circle cx="84" cy="60" r="6" fill="#5ab8e0" opacity=".8"/><circle cx="116" cy="60" r="6" fill="#5ab8e0" opacity=".8"/><circle cx="82" cy="58" r="1.6" fill="#fff" opacity=".8"/><circle cx="114" cy="58" r="1.6" fill="#fff" opacity=".8"/>`);
    if (head === 'headset') front.push(`<path d="M${100 - earX - 4} 100 Q${100 - earX - 8} 36 100 34 Q${100 + earX + 8} 36 ${100 + earX + 4} 100" stroke="#2a2e36" stroke-width="3.4" fill="none"/><rect x="${100 + earX - 2}" y="94" width="10" height="16" rx="4" fill="#2a2e36"/><path d="M${100 + earX + 2} 108 Q${100 + 26} 134 ${100 + 10} 134" stroke="#2a2e36" stroke-width="2" fill="none"/><circle cx="${100 + 9}" cy="134" r="2.4" fill="${p.c.trim}"/>`);
    if (head === 'helmet') front.push(`<path d="${smooth([[100, 28], [146, 40], [154, 96], [150, 130], [138, 134], [134, 92], [126, 66], [100, 60], [74, 66], [66, 92], [62, 134], [50, 130], [46, 96], [54, 40]])}" fill="${metal}" stroke="${shade(p.c.pri, .5)}" stroke-width="1"/><path d="M66 64 Q100 50 134 64 L132 56 Q100 40 68 56Z" fill="#3a8ac0" opacity=".7"/><path d="M60 46 Q100 26 140 46" stroke="${p.c.trim}" stroke-width="2.4" fill="none"/>`);
    if (head === 'beret') front.push(`<path d="M58 66 Q54 38 96 34 Q146 32 148 56 Q142 66 120 64 Q90 60 58 66Z" fill="${fHead}"/><circle cx="74" cy="58" r="3" fill="${gold}"/>`);
    if (head === 'cap') front.push(`<path d="M62 68 Q60 36 100 34 Q140 36 138 68Z" fill="${fHead}"/><path d="M58 68 Q100 60 142 68 Q100 76 58 68Z" fill="${hd}"/><path d="M96 42 l4 -4 l4 4 l-4 4z" fill="${gold}"/>`);
    if (head === 'hood') front.push(`<path d="M52 96 Q48 40 100 34 Q152 40 148 96 Q150 60 100 50 Q50 60 52 96Z" fill="${fOut}"/>`);
    if (head === 'warhelm') {
      const tr = shade(p.c.trim, .5), pl = p.headCol || p.c.pri;
      front.push(`<path d="M100 30 Q124 6 158 12 Q138 18 124 26 Q146 22 160 30 Q132 32 112 38Z" fill="${pl}" stroke="${shade(pl, .6)}" stroke-width=".8"/><path d="M108 32 Q128 16 150 16 M110 36 Q134 26 154 28" stroke="${mix(pl, '#ffffff', .4)}" stroke-width=".8" fill="none" opacity=".6"/>`);
      front.push(`<path d="${smooth([[100, 28], [142, 40], [152, 82], [150, 128], [138, 132], [132, 92], [126, 76], [100, 68], [74, 76], [68, 92], [62, 132], [50, 128], [48, 82], [58, 40]])}" fill="${metal}" stroke="${tr}" stroke-width="1.5"/>`);
      front.push(`<path d="M56 78 Q100 62 144 78" stroke="${gold}" stroke-width="4" fill="none"/><path d="M56 78 Q100 62 144 78" stroke="${shade(p.c.trim, .4)}" stroke-width="1" fill="none" opacity=".6"/><path d="M100 30 V66" stroke="${gold}" stroke-width="3"/><path d="M100 70 L100 106" stroke="${metal}" stroke-width="6" stroke-linecap="round"/><path d="M100 70 L100 106" stroke="${tr}" stroke-width="1" opacity=".6"/>${[62, 138].map(x => `<circle cx="${x}" cy="${x < 100 ? 84 : 84}" r="2" fill="${gold}"/>`).join('')}`);
    }
    if (head === 'hijab') front.push(`<path d="M${100 - cw - 2} 112 Q${100 - cw - 6} 58 100 52 Q${100 + cw + 6} 58 ${100 + cw + 2} 112" stroke="${fHead}" stroke-width="8" fill="none"/><path d="M${100 - cw - 4} 110 Q${100 - jw - 6} 146 100 ${chin + 12} Q${100 + jw + 6} 146 ${100 + cw + 4} 110" stroke="${fHead}" stroke-width="7" fill="none"/><path d="M70 60 Q100 50 130 60" stroke="${mix(hcl, '#ffffff', .3)}" stroke-width="1.2" fill="none" opacity=".6"/>`);
    if (head === 'turban') front.push(`<path d="${smooth([[100, 22], [138, 30], [146, 62], [136, 74], [100, 68], [64, 74], [54, 62], [62, 30]])}" fill="${fHead}"/><path d="M60 64 Q100 36 142 40 M58 52 Q96 30 138 32 M64 70 Q100 52 140 58" stroke="${hd}" stroke-width="1.6" fill="none" opacity=".7"/><path d="M96 62 L104 62 L100 40Z" fill="${hd}" opacity=".5"/>`);
    if (head === 'headwrap') front.push(`<path d="${smooth([[100, 8], [140, 14], [156, 40], [140, 70], [100, 66], [60, 70], [44, 40], [60, 14]])}" fill="${fHead}"/><path d="M52 42 Q100 6 150 30 M56 56 Q100 28 148 50 M100 10 Q86 30 96 64" stroke="${hd}" stroke-width="1.8" fill="none" opacity=".7"/><path d="M140 14 Q160 4 166 18 Q152 22 146 30Z" fill="${fHead}"/>`);
    if (A.includes('earrings') && !['hijab', 'helmet'].includes(head)) for (const s of [-1, 1]) front.push(`<circle cx="${100 + s * (earX + 2)}" cy="119" r="2" fill="${gold}"/><path d="M${100 + s * (earX + 2)} 121 l0 5" stroke="${gold}"/><circle cx="${100 + s * (earX + 2)}" cy="127" r="1.8" fill="${p.c.trim === '#c9a24a' ? '#4ad0ff' : '#fff'}"/>`);
    if (A.includes('hoops') && !['hijab', 'helmet'].includes(head)) for (const s of [-1, 1]) front.push(`<circle cx="${100 + s * (earX + 2)}" cy="124" r="5.5" fill="none" stroke="${gold}" stroke-width="1.5"/>`);

    /* ---------- light and frame ---------- */
    fx.push(`<path d="${facePath}" fill="none" stroke="${glow}" stroke-opacity=".28" stroke-width="2.4" clip-path="url(#${id}rim)" filter="url(#${id}b1)"/>`);
    D(`<clipPath id="${id}rim"><rect x="112" y="0" width="100" height="240"/></clipPath>`);
    D(`<radialGradient id="${id}vg" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>`);
    if (opt.bgCol) {   // painterly light for commander portraits: warm key light, cool shadow side, canvas grain
      D(`<radialGradient id="${id}key" cx=".22" cy=".22" r=".7"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".38"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient><linearGradient id="${id}sh" x1="0" x2="1"><stop offset=".55" stop-color="#0a1020" stop-opacity="0"/><stop offset="1" stop-color="#0a1020" stop-opacity=".35"/></linearGradient><filter id="${id}gr" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .5 0 0 0 0 .42 0 0 0 .55 0"/></filter>`);
      fx.push(`<rect width="200" height="240" fill="url(#${id}key)" style="mix-blend-mode:soft-light"/><rect width="200" height="240" fill="url(#${id}sh)"/><rect width="200" height="240" filter="url(#${id}gr)" opacity=".16" style="mix-blend-mode:overlay"/>`);
    }
    if (scene || opt.bgCol) fx.push(`<rect width="200" height="240" fill="url(#${id}vg)"/>`);

    const crop = opt.crop || 'bust', vb = crop === 'head' ? '38 32 124 124' : crop === 'square' ? '10 22 180 180' : '0 0 200 240';
    const [vx, vy, vw, vh] = vb.split(' ').map(Number), w = opt.size || 200, h = Math.round(w * vh / vw);
    const frame = opt.frame ? `<rect x="${vx + 1}" y="${vy + 1}" width="${vw - 2}" height="${vh - 2}" rx="${vw * .16}" fill="none" stroke="${opt.frame}" stroke-width="${vw / 60}"/>` : '';
    const clip = opt.round !== false ? `<clipPath id="${id}cl"><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" rx="${vw * .16}"/></clipPath>` : '';
    return `<svg class="${opt.cls || 'face'}" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs>${defs.join('')}${clip}</defs><g ${clip ? `clip-path="url(#${id}cl)"` : ''}>${back.join('')}${body.join('')}${face.join('')}${front.join('')}${fx.join('')}</g>${frame}</svg>`;
  }
  const cache = new Map();
  function cached(key, p, opt) { let s = cache.get(key); if (!s) { s = svg(p, opt); if (cache.size > 400) cache.clear(); cache.set(key, s); } return s; }
  const dataURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  return { svg, cached, dataURL, defaults, hashStr, rng, mix, shade, SKIN, SKIN_NAMES, EYE_COL, HAIR_COL, FACES, EYES, NOSES, LIPS, BROWS, HAIRS, FACIAL, MARKS, MAKEUP, EXPRS, TOPS, OUTERS, HEADS, ACCS, SCENES };
})();
window.Portrait = Portrait;
