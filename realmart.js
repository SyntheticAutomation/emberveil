/* =====================================================================
   realmart.js - art library for the Realm Talents screen.
   Pure SVG string builders, no DOM access, no external assets.

   Globals:
     RART_THEME                       discipline palettes and moods
     rartLandscape(disc,w,h,seed)     layered <svg> backdrop (parallax-ready)
     rartDefs()                       shared <defs> (inject once per screen)
     rartMedallion(opts)              one talent node <g>, centred on 0,0
     rartGlyph(id,size,color)         engraved icon <g>, centred on 0,0
     RART_GLYPHS                      list of glyph ids
     rartPath(x1,y1,x2,y2,opts)       curved connection between two nodes
     rartPathD(x1,y1,x2,y2)           just the "d" of that curve
     rartCSS                          animation / state CSS (inject once)
     rartSelfTest()                   null when everything renders

   Performance notes:
   - Landscapes use gradients only (no filters); dots, windows and stars are
     merged into single <path> elements, so each backdrop is a few hundred
     elements at most and is meant to be rendered once per discipline.
   - Medallions reuse gradients from rartDefs() by id. Glow halos are radial
     gradients, not blur filters. The only filter (rart-glow) is used by
     acquired legendary medallions, of which there are very few.
   - CSS animations touch only opacity / transform / stroke-dashoffset.
     Animated transforms live on inner groups (.rm-body, .rm-sel, .rm-rays),
     so the UI may freely set transform="translate(x,y)" on the outer .rm.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- utils */
  var PI = Math.PI, TAU = PI * 2;
  function f(n) { return Math.round(n * 10) / 10; }
  function rng(seed) {
    var a = (seed >>> 0) || 0x9e3779b9;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function P2(p) { return f(p[0]) + ' ' + f(p[1]); }
  /* Catmull-Rom spline through points -> cubic bezier path (open). */
  function smooth(pts) {
    var d = 'M' + P2(pts[0]);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ' C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + P2(p2);
    }
    return d;
  }
  function poly(pts) { return 'M' + pts.map(P2).join(' L') + ' Z'; }
  /* Point at fraction t along a polyline (good enough for placing props). */
  function along(pts, t) {
    var L = 0, segs = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segs.push(l); L += l;
    }
    var want = L * t;
    for (var j = 0; j < segs.length; j++) {
      if (want <= segs[j] || j === segs.length - 1) {
        var k = segs[j] ? Math.min(1, want / segs[j]) : 0;
        return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k,
          Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0])];
      }
      want -= segs[j];
    }
    return [pts[0][0], pts[0][1], 0];
  }
  /* A horizon line: layered sines plus seeded jitter. */
  function ridgePts(r, W, y0, amp, n, rough) {
    var ph1 = r() * TAU, ph2 = r() * TAU, ph3 = r() * TAU, fr = 1.2 + r() * 1.6, out = [];
    for (var i = 0; i <= n; i++) {
      var x = -W * 0.03 + i * (W * 1.06) / n, u = x / W;
      out.push([x, y0 + amp * (Math.sin(u * fr * TAU + ph1) * 0.6 + Math.sin(u * fr * 2.7 * TAU + ph2) * 0.3 +
        Math.sin(u * 9.1 * TAU + ph3) * 0.1) + (r() - 0.5) * rough]);
    }
    return out;
  }
  function ridgeD(pts, bottom, jag) {
    var d = jag ? 'M' + pts.map(P2).join(' L') : smooth(pts);
    return d + ' L' + f(pts[pts.length - 1][0]) + ' ' + f(bottom) + ' L' + f(pts[0][0]) + ' ' + f(bottom) + ' Z';
  }
  /* Many small circles merged into one path. */
  function dotsD(list) {
    var d = '';
    for (var i = 0; i < list.length; i++) {
      var x = list[i][0], y = list[i][1], q = list[i][2];
      d += 'M' + f(x - q) + ' ' + f(y) + 'a' + f(q) + ' ' + f(q) + ' 0 1 0 ' + f(q * 2) + ' 0a' + f(q) + ' ' + f(q) + ' 0 1 0 ' + f(-q * 2) + ' 0';
    }
    return d;
  }
  function rectD(x, y, w, h) { return 'M' + f(x) + ' ' + f(y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'z'; }
  function starD(n, ro, ri, rot) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) {
      var a = (rot || -PI / 2) + i * PI / n, q = i % 2 ? ri : ro;
      pts.push([Math.cos(a) * q, Math.sin(a) * q]);
    }
    return poly(pts);
  }
  function gearD(cx, cy, ro, ri, n, hole) {
    var pts = [], st = TAU / n;
    for (var i = 0; i < n; i++) {
      var a = i * st;
      [[ri, 0], [ro, 0.14], [ro, 0.44], [ri, 0.58]].forEach(function (p) {
        pts.push([cx + Math.cos(a + st * p[1]) * p[0], cy + Math.sin(a + st * p[1]) * p[0]]);
      });
    }
    var d = poly(pts);
    if (hole) d += 'M' + f(cx + hole) + ' ' + f(cy) + 'a' + f(hole) + ' ' + f(hole) + ' 0 1 0 ' + f(-hole * 2) + ' 0a' + f(hole) + ' ' + f(hole) + ' 0 1 0 ' + f(hole * 2) + ' 0z';
    return d;
  }
  function roundPoly(pts, rad) {
    var n = pts.length, d = '';
    for (var i = 0; i < n; i++) {
      var p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      var la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      var k = Math.min(rad, la / 2, lb / 2);
      var q1 = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k];
      var q2 = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k];
      d += (i ? ' L' : 'M') + P2(q1) + ' Q' + P2(p) + ' ' + P2(q2);
    }
    return d + ' Z';
  }
  function ngon(n, R, rot, sy) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (rot || 0) + i * TAU / n;
      pts.push([Math.cos(a) * R, Math.sin(a) * R * (sy || 1)]);
    }
    return pts;
  }
  /* Uniform Catmull-Rom sampling: n points per segment. */
  function sampleSpline(pts, n) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (var k = 0; k < n; k++) {
        var t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(function (c) {
          return 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3);
        }));
      }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }
  /* Filled ribbon along a sampled curve; width from wf(y) (perspective). */
  function ribbon(pts, wf) {
    var A = [], B = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
      var dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, w = wf(p[1]) / 2;
      A.push([p[0] - dy / l * w, p[1] + dx / l * w]); B.unshift([p[0] + dy / l * w, p[1] - dx / l * w]);
    }
    return poly(A.concat(B));
  }
  /* Soft cloud: a union of overlapping ellipses, two tones. */
  function cloud(r, cx, cy, w, col, op) {
    var d = '', d2 = '', n = 4 + Math.floor(r() * 3);
    for (var i = 0; i < n; i++) {
      var ex = cx - w / 2 + (i + 0.5) * w / n + (r() - 0.5) * w * 0.1, rx = w / n * (0.8 + r() * 0.6), ry = rx * (0.22 + r() * 0.2), ey = cy - ry * (0.3 + r() * 0.5) * Math.sin(PI * (i + 0.5) / n);
      d += 'M' + f(ex - rx) + ' ' + f(ey) + 'a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(rx * 2) + ' 0a' + f(rx) + ' ' + f(ry) + ' 0 1 0 ' + f(-rx * 2) + ' 0';
      d2 += 'M' + f(ex - rx * 0.6) + ' ' + f(ey + ry * 0.2) + 'a' + f(rx * 0.6) + ' ' + f(ry * 0.5) + ' 0 1 0 ' + f(rx * 1.2) + ' 0a' + f(rx * 0.6) + ' ' + f(ry * 0.5) + ' 0 1 0 ' + f(-rx * 1.2) + ' 0';
    }
    return '<path d="' + d + '" fill="' + col + '" opacity="' + f(op * 100) / 100 + '"/><path d="' + d2 + '" fill="' + col + '" opacity="' + f(op * 70) / 100 + '"/>';
  }
  function layer(n, depth, inner) {
    return '<g class="rl rl-' + n + '" data-depth="' + depth + '">' + inner + '</g>';
  }
  function lg(id, x1, y1, x2, y2, stops, extra) {
    return '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"' + (extra || '') + '>' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') +
      '</linearGradient>';
  }
  function rg(id, stops, extra) {
    return '<radialGradient id="' + id + '"' + (extra || '') + '>' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] != null ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') +
      '</radialGradient>';
  }
  /* A soft light pool: ellipse filled with a shared radial gradient. */
  function pool(id, cx, cy, rx, ry, op) {
    return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="url(#' + id + ')"' + (op != null ? ' opacity="' + op + '"' : '') + '/>';
  }

  /* --------------------------------------------------------------- themes */
  var RART_THEME = {
    economy: {
      name: 'Economy', metal: 'gold',
      mood: 'Golden fields at dusk, caravans on the trade roads and every market window lit.',
      palette: { sky1: '#0e1322', sky2: '#4e2e1d', ground: '#241b10', glow: '#ffbe5c', path: '#6b5a3a',
        pathLit: '#ffd27a', ink: '#f6e7c4', accent: '#ffe3a1', accent2: '#e98a3a', face: '#5c3c10' }
    },
    military: {
      name: 'Military', metal: 'ember',
      mood: 'Volcanic ridges, citadels on the heights and banners burning against the ash.',
      palette: { sky1: '#0b0507', sky2: '#360e0c', ground: '#190b09', glow: '#ff5a2a', path: '#5a2a20',
        pathLit: '#ff8a3d', ink: '#ffdccb', accent: '#ffc07a', accent2: '#ff3b2a', face: '#5a1408' }
    },
    construction: {
      name: 'Construction', metal: 'bronze',
      mood: 'Fortresses carved into the mountains, aqueducts and cranes against a forge-lit sky.',
      palette: { sky1: '#0b111b', sky2: '#332c22', ground: '#1c1915', glow: '#e9a25a', path: '#5c5448',
        pathLit: '#f0b56a', ink: '#efe2cf', accent: '#ffd39a', accent2: '#9fb4c8', face: '#3e2a16' }
    },
    diplomacy: {
      name: 'Diplomacy', metal: 'silver',
      mood: 'Moonlit palace gardens, quiet pools and candlelit pavilions where treaties are made.',
      palette: { sky1: '#050b16', sky2: '#0d2436', ground: '#0a1b17', glow: '#59e0b0', path: '#2f5a56',
        pathLit: '#7fe8d0', ink: '#e2f4ff', accent: '#bff5e6', accent2: '#6aa8ff', face: '#0b3a3a' }
    },
    astral: {
      name: 'Astral', metal: 'violet',
      mood: 'Floating ruins among nebulae, constellations, and a crack running through the sky.',
      palette: { sky1: '#05040f', sky2: '#1b1140', ground: '#0d0a1f', glow: '#9d7bff', path: '#3b3166',
        pathLit: '#b99bff', ink: '#ece6ff', accent: '#dacdff', accent2: '#5aa8ff', face: '#2a1660' }
    }
  };
  var DISCS = ['economy', 'military', 'construction', 'diplomacy', 'astral'];
  function disc(d) { return RART_THEME[d] ? d : 'economy'; }

  /* ------------------------------------------------------- landscapes */
  /* Each painter returns { defs, layers:[5 strings] }. ids are prefixed. */

  function vignette(id, W, H) {
    return {
      def: rg(id, [[0, '#000', 0], [0.62, '#000', 0.08], [1, '#000', 0.72]], ' cx="50%" cy="48%" r="72%"'),
      el: '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>'
    };
  }

  /* Small house cluster: returns {body, roof, win} merged path data. */
  function town(r, cx, base, n, s, litChance) {
    var body = '', win = '', spread = n * 9 * s, list = [];
    for (var i = 0; i < n; i++) {
      var w = (7 + r() * 8) * s, h = (6 + r() * 9) * s * (1 - Math.abs(i / (n - 1 || 1) - 0.5) * 0.7);
      list.push([cx - spread / 2 + (i / (n - 1 || 1)) * spread + (r() - 0.5) * 4 * s, w, h]);
    }
    list.forEach(function (q, i) {
      var x = q[0], w = q[1], h = q[2], top = base - h, roof = w * (0.45 + r() * 0.25);
      if (i === Math.floor(n / 2)) { /* the market tower */
        var tw = 5 * s, th = h + 16 * s;
        body += 'M' + f(x) + ' ' + f(base) + 'V' + f(base - th) + 'L' + f(x + tw / 2) + ' ' + f(base - th - 12 * s) + 'L' + f(x + tw) + ' ' + f(base - th) + 'V' + f(base) + 'Z';
        win += rectD(x + tw / 2 - 0.9 * s, base - th + 4 * s, 1.8 * s, 2.6 * s);
      }
      body += 'M' + f(x) + ' ' + f(base) + 'V' + f(top) + 'L' + f(x + w / 2) + ' ' + f(top - roof) + 'L' + f(x + w) + ' ' + f(top) + 'V' + f(base) + 'Z';
      var nw = 1 + Math.floor(r() * 2.4);
      for (var k = 0; k < nw; k++) {
        if (r() < litChance) win += rectD(x + w * (0.2 + r() * 0.55), top + h * (0.25 + r() * 0.4), 1.6 * s, 2 * s);
      }
    });
    return { body: body, win: win };
  }

  function paintEconomy(W, H, r, P, id) {
    var vg = vignette(id + 'v', W, H), L = [], HZ = 0.35;
    var defs = lg(id + 'sky', 0, 0, 0, 1, [[0, P.sky1], [0.16, '#24182a'], [0.28, P.sky2], [HZ, '#8a5228']]) +
      rg(id + 'sun', [[0, '#ffd48a', 0.6], [0.3, '#f2994a', 0.2], [1, '#f2994a', 0]]) +
      rg(id + 'warm', [[0, '#ffc46a', 0.45], [1, '#ffc46a', 0]]) +
      lg(id + 'riv', 0, 0, 0, 1, [[0, '#6a4a34'], [0.35, '#24324a'], [1, '#121a28']]) +
      lg(id + 'gnd', 0, 0, 0, 1, [[0, '#2e2212'], [1, '#100b06']]) +
      ['#4a3a16|#5f4c1e|-18', '#38351a|#4a4720|24', '#4a3016|#5e4024|-58', '#2c2312|#33291a|80'].map(function (s, i) {
        var c = s.split('|');
        return '<pattern id="' + id + 'f' + i + '" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(' + c[2] + ')">' +
          '<rect width="9" height="9" fill="' + c[0] + '"/><rect width="9" height="2.6" fill="' + c[1] + '"/></pattern>';
      }).join('') + vg.def;

    /* L0 sky: dusk gradient, low sun, soft clouds */
    var s = '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'sky)"/>' +
      pool(id + 'sun', W * 0.7, H * (HZ - 0.02), W * 0.42, H * 0.2) +
      '<circle cx="' + f(W * 0.7) + '" cy="' + f(H * (HZ - 0.015)) + '" r="' + f(W * 0.02) + '" fill="#ffdc9a" opacity=".75"/>';
    for (var i = 0; i < 6; i++) s += cloud(r, r() * W, H * (0.05 + r() * 0.2), W * (0.1 + r() * 0.12), '#f3a65a', 0.05 + r() * 0.05);
    L.push(s);

    /* L1 far hills, a hill town, a windmill */
    var far = ridgePts(r, W, H * (HZ - 0.01), H * 0.02, 24, 3), far2 = ridgePts(r, W, H * (HZ + 0.02), H * 0.02, 20, 4);
    s = '<path d="' + ridgeD(far, H) + '" fill="#2a1d1c"/>' + '<path d="' + ridgeD(far2, H) + '" fill="#231810"/>';
    var tn = town(r, W * 0.24, H * (HZ + 0.01), 7, 0.8, 0.5);
    s += '<path d="' + tn.body + '" fill="#170f0b"/><path d="' + tn.win + '" fill="#ffc768" opacity=".75"/>';
    var mx = W * 0.9, my = H * (HZ + 0.025);
    s += '<path d="M' + f(mx - 4) + ' ' + f(my) + 'L' + f(mx - 2.5) + ' ' + f(my - 22) + 'H' + f(mx + 2.5) + 'L' + f(mx + 4) + ' ' + f(my) + 'Z" fill="#170f0b"/>' +
      '<path d="M' + f(mx) + ' ' + f(my - 20) + 'l13 -11M' + f(mx) + ' ' + f(my - 20) + 'l-11 -13M' + f(mx) + ' ' + f(my - 20) + 'l-13 11M' + f(mx) + ' ' + f(my - 20) + 'l11 13" stroke="#170f0b" stroke-width="2"/>';
    L.push(s);

    /* L2 patchwork fields in perspective, river, road, bridge */
    var g0 = H * (HZ + 0.03);
    s = '<path d="' + ridgeD(ridgePts(r, W, g0, H * 0.01, 16, 3), H) + '" fill="url(#' + id + 'gnd)"/>';
    var vx = W * 0.5, vy = H * (HZ - 0.12), nb = 9, bnd = [], fields = '', hedge = '', orch = [], fb = ['', '', '', '', '', '', '', ''];
    for (var bi = 0; bi <= nb; bi++) {
      var u = bi / nb;
      bnd.push({ y: g0 + H * 0.02 + (H * 1.04 - g0) * (u * 0.55 + u * u * 0.45), a: H * 0.004 * (1 + bi), ph: r() * TAU, fr: 1 + r() * 2 });
    }
    function wy(b, x) { return b.y + b.a * Math.sin(x / W * b.fr * TAU + b.ph); }
    for (var ro = 0; ro < nb; ro++) {
      var T = bnd[ro], B = bnd[ro + 1], k0 = (B.y - vy) / (T.y - vy), x = -W * 0.3 + r() * 20;
      while (x < W * 1.3) {
        var wdt = W * (0.035 + r() * 0.07), xa = x, xb = x + wdt, top = [], bot = [];
        for (var sI = 0; sI <= 4; sI++) { var xx = xa + (xb - xa) * sI / 4; top.push([xx, wy(T, xx)]); }
        for (sI = 4; sI >= 0; sI--) { var xt = xa + (xb - xa) * sI / 4, xbb = vx + (xt - vx) * k0; bot.push([xbb, wy(B, xbb)]); }
        if (r() < 0.86) {
          fb[Math.floor(r() * 4) * 2 + (r() < 0.5 ? 0 : 1)] += poly(top.concat(bot)); /* merged per pattern + tone */
        } else {
          for (var o = 0; o < 5; o++) { var tq = (o + 0.5) / 5; orch.push([top[2][0] + (bot[2][0] - top[2][0]) * tq + (r() - 0.5) * wdt * 0.6, top[2][1] + (bot[2][1] - top[2][1]) * tq, 1.5 + ro * 0.5]); }
        }
        hedge += 'M' + P2(top[0]) + 'L' + P2(bot[bot.length - 1]);
        x = xb + 1.5;
      }
      var hl = [];
      for (var hx = -20; hx <= W + 20; hx += W / 24) hl.push([hx, wy(B, hx)]);
      hedge += smooth(hl);
    }
    fb.forEach(function (d, k) { if (d) fields += '<path d="' + d + '" fill="url(#' + id + 'f' + (k >> 1) + ')" opacity="' + (k & 1 ? 0.82 : 0.55) + '"/>'; });
    s += fields + '<path d="' + dotsD(orch) + '" fill="#141006"/>' +
      '<path d="' + hedge + '" stroke="#0e0905" stroke-width="2.2" opacity=".75" fill="none"/>';
    var X = [W * 0.5, H * 0.66]; /* river / road crossing */
    var river = [[W * 0.63, g0 + 4], [W * 0.58, H * 0.47], [W * 0.44, H * 0.55], X, [W * 0.42, H * 0.82], [W * 0.3, H * 1.04]];
    var road = [[-20, H * 0.84], [W * 0.22, H * 0.74], X, [W * 0.74, H * 0.53], [W + 20, H * 0.45]];
    function depthW(y, a, b) { return a + Math.max(0, (y - g0) / (H - g0)) * b; }
    var rv = ribbon(sampleSpline(river, 12), function (y) { return depthW(y, 3, 34); });
    var rdr = ribbon(sampleSpline(road, 12), function (y) { return depthW(y, 1.5, 9); });
    s += '<path d="' + rdr + '" fill="#a07a44" opacity=".32"/>' +
      '<path d="' + smooth(road) + '" stroke="#24180c" stroke-width="1" stroke-dasharray="6 9" opacity=".55" fill="none"/>' +
      '<path d="' + rv + '" fill="#0b0f18" stroke="#0b0f18" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + rv + '" fill="url(#' + id + 'riv)"/>' +
      '<path d="' + smooth(river) + '" stroke="#ffd59a" stroke-width="1.1" stroke-dasharray="3 24" opacity=".4" fill="none"/>';
    var bw = depthW(X[1], 3, 34) * 2 + 14, bx = X[0] - bw / 2, by = X[1];
    s += '<path d="M' + f(bx) + ' ' + f(by - 4) + 'H' + f(bx + bw) + 'V' + f(by + 7) + 'H' + f(bx + bw - 5) + 'A' + f(bw / 2 - 5) + ' ' + f(bw / 4) + ' 0 0 0 ' + f(bx + 5) + ' ' + f(by + 7) + 'H' + f(bx) + 'Z" fill="#2a1d12" stroke="#8a6a38" stroke-width=".8"/>' +
      '<path d="M' + f(bx) + ' ' + f(by - 7) + 'H' + f(bx + bw) + 'M' + f(bx + 3) + ' ' + f(by - 7) + 'v3M' + f(bx + bw - 3) + ' ' + f(by - 7) + 'v3" stroke="#8a6a38" stroke-width="1.1"/>' +
      '<path d="' + dotsD([[bx + 1, by - 10, 1.4], [bx + bw - 1, by - 10, 1.4]]) + '" fill="#ffd27a"/>';
    L.push(s);

    /* L3 market towns with light pools; a caravan on the road */
    s = '';
    [[0.14, 0.78, 8, 1.4], [0.8, 0.52, 7, 1.0], [0.9, 0.86, 6, 1.6], [0.38, 0.45, 5, 0.75]].forEach(function (t) {
      var cx = W * t[0], cy = H * t[1];
      s += pool(id + 'warm', cx, cy - 6, 70 * t[3], 30 * t[3]);
      var tt = town(r, cx, cy, t[2], t[3], 0.8);
      s += '<path d="' + tt.body + '" fill="#140d08"/><path d="' + tt.win + '" fill="#ffcf73"/>';
    });
    var cv = '', lamps = [];
    for (var c = 0; c < 3; c++) {
      var p = along(road, 0.25 + c * 0.024), ang = f(p[2] * 180 / PI);
      cv += '<g transform="translate(' + P2(p) + ') rotate(' + ang + ')"><path d="M-7 -4h12v4h-12zM-6.5 -4c0-6 11-6 11 0" fill="#1d130a" stroke="#c8a466" stroke-width=".6"/>' +
        '<circle cx="-4" cy="1" r="2" fill="#1d130a"/><circle cx="3" cy="1" r="2" fill="#1d130a"/><path d="M5 -2l6 -1" stroke="#1d130a" stroke-width="1.2"/></g>';
      lamps.push([p[0] + 6, p[1] - 6, 1.3]);
    }
    s += cv + '<path d="' + dotsD(lamps) + '" fill="#ffe0a0"/>';
    L.push(s);

    /* L4 foreground: dark bank, wheat stalks, fireflies, vignette */
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.97, H * 0.02, 12, 6), H + 5) + '" fill="#080604"/>';
    var wheat = '', ears = [];
    for (var k = 0; k < 70; k++) {
      var wx = r() < 0.5 ? r() * W * 0.22 : W - r() * W * 0.22, wh = 20 + r() * 50, lean = (r() - 0.5) * 16;
      wheat += 'M' + f(wx) + ' ' + f(H + 2) + 'q' + f(lean / 2) + ' ' + f(-wh / 2) + ' ' + f(lean) + ' ' + f(-wh);
      ears.push([wx + lean, H - wh - 3, 1.6 + r()]);
    }
    s += '<path d="' + wheat + '" stroke="#120d06" stroke-width="1.4" fill="none"/><path d="' + dotsD(ears) + '" fill="#2a1e0c"/>';
    var ff = [];
    for (k = 0; k < 18; k++) ff.push([r() * W, H * (0.6 + r() * 0.35), 0.7 + r() * 0.9]);
    s += '<path d="' + dotsD(ff) + '" fill="#ffd27a" opacity=".55"/>' + vg.el;
    L.push(s);
    return { defs: defs, layers: L };
  }

  /* crenellated rectangle (tower or wall), closed path */
  function crenRect(x, w, base, top, mw, mh) {
    var d = 'M' + f(x) + ' ' + f(base) + 'V' + f(top - mh), n = Math.max(1, Math.round(w / (mw * 2))), st = w / (n * 2 - 1);
    for (var i = 0; i < n * 2 - 1; i++) {
      var xx = x + (i + 1) * st;
      d += 'H' + f(xx) + 'V' + f(i % 2 ? top - mh : top);
    }
    return d + 'H' + f(x + w) + 'V' + f(base) + 'Z';
  }

  function paintMilitary(W, H, r, P, id) {
    var vg = vignette(id + 'v', W, H), L = [];
    var defs = lg(id + 'sky', 0, 0, 0, 1, [[0, P.sky1], [0.5, '#220a0b'], [0.75, P.sky2], [1, '#1a0807']]) +
      rg(id + 'cal', [[0, '#ffb35a', 0.9], [0.3, '#ff5a1f', 0.45], [1, '#ff3a10', 0]]) +
      rg(id + 'hz', [[0, '#ff4a1a', 0.35], [1, '#ff4a1a', 0]]) +
      lg(id + 'lava', 0, 0, 1, 0, [[0, '#ffd27a'], [0.4, '#ff6a24'], [1, '#a81e0a']]) +
      lg(id + 'rock', 0, 0, 0, 1, [[0, '#2a1311'], [1, '#0c0605']]) + vg.def;

    var s = '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'sky)"/>' + pool(id + 'hz', W * 0.6, H * 0.6, W * 0.7, H * 0.3);
    for (var i = 0; i < 9; i++) {
      s += '<ellipse cx="' + f(r() * W) + '" cy="' + f(H * (0.08 + r() * 0.3)) + '" rx="' + f(W * (0.1 + r() * 0.15)) + '" ry="' + f(10 + r() * 22) + '" fill="#160807" opacity="' + f(0.35 + r() * 0.3) + '"/>';
    }
    L.push(s);

    /* L1 volcano with caldera glow and lit smoke */
    var vx = W * 0.67, vt = H * 0.24, cw = W * 0.035;
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.56, H * 0.04, 22, 10), H, true) + '" fill="#1e0c0b"/>';
    s += '<path d="M' + f(W * 0.38) + ' ' + f(H * 0.64) + 'C' + f(W * 0.52) + ' ' + f(H * 0.5) + ' ' + f(vx - cw * 2) + ' ' + f(vt + 30) + ' ' + f(vx - cw) + ' ' + f(vt) +
      'L' + f(vx + cw) + ' ' + f(vt + 3) + 'C' + f(vx + cw * 2.4) + ' ' + f(vt + 40) + ' ' + f(W * 0.86) + ' ' + f(H * 0.5) + ' ' + f(W * 1.02) + ' ' + f(H * 0.62) + 'V' + f(H) + 'H' + f(W * 0.38) + 'Z" fill="#1a0a09"/>';
    var smoke = '';
    for (i = 0; i < 7; i++) {
      var sy = vt - 30 - i * 34, sx = vx + i * i * 4 + (r() - 0.5) * 20, sr = 40 + i * 22;
      smoke += cloud(r, sx, sy, sr * 2, i < 2 ? '#5a1e12' : '#2a1212', 0.5 - i * 0.05);
    }
    s += pool(id + 'cal', vx, vt - 10, cw * 5, cw * 3.4) + smoke + pool(id + 'cal', vx, vt, cw * 2.2, cw * 0.9);
    var streak = '';
    for (i = 0; i < 5; i++) {
      var sx0 = vx + (r() - 0.5) * cw * 1.6, pts = [[sx0, vt + 2]];
      for (var j = 1; j < 6; j++) pts.push([sx0 + (sx0 - vx) * j * 0.9 + (r() - 0.5) * 14, vt + j * (14 + r() * 16)]);
      streak += smooth(pts);
    }
    s += '<path d="' + streak + '" stroke="url(#' + id + 'lava)" stroke-width="2" fill="none" opacity=".75"/>';
    L.push(s);

    /* L2 ridge citadel with burning banners */
    var ridge = ridgePts(r, W, H * 0.58, H * 0.03, 14, 8);
    ridge.forEach(function (p) { p[1] -= Math.max(0, 1 - Math.abs(p[0] / W - 0.22) * 2.6) * H * 0.1; });
    s = '<path d="' + ridgeD(ridge, H, true) + '" fill="url(#' + id + 'rock)"/>';
    var cx = W * 0.22, base = H * 0.5, cit = '', wins = [], flags = '', flames = '';
    var TW = [[-170, 40, 96], [-60, 34, 136], [14, 46, 170], [126, 40, 108]];
    cit += crenRect(cx - 160, 320, base + 14, base - 36, 6, 8) + crenRect(cx - 230, 70, base + 30, base - 10, 5, 6) + crenRect(cx + 160, 80, base + 30, base - 4, 5, 6);
    cit += 'M' + f(cx + 14) + ' ' + f(base + 14) + 'v-22a14 14 0 0 1 28 0v22z';
    TW.forEach(function (t) {
      var tx = cx + t[0], tt = base - t[2];
      cit += crenRect(tx, t[1], base + 10, tt, 4, 6);
      wins.push([tx + t[1] / 2, tt + 14, 1.8], [tx + t[1] / 2, tt + 30, 1.5]);
      var px = tx + t[1] / 2, py = tt - 6;
      flags += 'M' + f(px) + ' ' + f(py) + 'v-30';
      cit += 'M' + f(px + 1) + ' ' + f(py - 29) + 'h22l-6 6 6 6h-22z';
      flames += 'M' + f(px + 22) + ' ' + f(py - 24) + 'c4 -3 3 -8 1 -11c0 4 -3 4 -4 7c-1 -2 -2 -3 -2 -5c-2 3 -1 7 5 9z';
    });
    s += '<path d="' + cit + '" fill="#120708" stroke="#3a120c" stroke-width=".6"/>' +
      '<path d="' + flags + '" stroke="#2a1010" stroke-width="1.6"/>' +
      '<path d="' + flames + '" fill="#ffb347" opacity=".85"/>' +
      '<path d="' + dotsD(wins) + '" fill="#ff8a3d"/>' + pool(id + 'hz', cx, base - 40, 260, 110, 0.55);
    /* recolour the flag cloth (drawn inside cit) with a crimson overlay */
    var cloth = '';
    TW.forEach(function (t) {
      var px = cx + t[0] + t[1] / 2, py = base - t[2] - 6;
      cloth += 'M' + f(px + 1) + ' ' + f(py - 29) + 'h22l-6 6 6 6h-22z';
    });
    s += '<path d="' + cloth + '" fill="#9c1518"/>';
    L.push(s);

    /* L3 basalt plain with lava rivers and glowing cracks */
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.72, H * 0.025, 18, 8), H, true) + '" fill="#110706"/>';
    var lav = '';
    [[[W * 0.55, H * 0.66], [W * 0.5, H * 0.76], [W * 0.62, H * 0.86], [W * 0.56, H * 1.02]],
      [[W * 0.98, H * 0.74], [W * 0.84, H * 0.8], [W * 0.78, H * 0.9], [W * 0.86, H * 1.02]]].forEach(function (pts) {
      lav += smooth(pts);
    });
    s += '<path d="' + lav + '" stroke="#ff4a1a" stroke-width="16" opacity=".14" fill="none"/>' +
      '<path d="' + lav + '" stroke="url(#' + id + 'lava)" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="' + lav + '" stroke="#ffe2a0" stroke-width="1" fill="none" opacity=".8"/>';
    var crack = '';
    for (i = 0; i < 12; i++) {
      var x0 = r() * W, y0 = H * (0.76 + r() * 0.2), d = 'M' + f(x0) + ' ' + f(y0);
      for (j = 0; j < 4; j++) { x0 += 8 + r() * 18; y0 += (r() - 0.5) * 12; d += 'L' + f(x0) + ' ' + f(y0); }
      crack += d;
    }
    s += '<path d="' + crack + '" stroke="#ff7a30" stroke-width="1" fill="none" opacity=".5"/>';
    L.push(s);

    /* L4 jagged foreground, broken spears, embers */
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.95, H * 0.03, 30, 26), H + 5, true) + '" fill="#070303"/>';
    var spears = '';
    for (i = 0; i < 9; i++) {
      var bx = r() < 0.5 ? r() * W * 0.25 : W - r() * W * 0.25, by = H * (0.95 + r() * 0.04), ln = 30 + r() * 40, a = -PI / 2 + (r() - 0.5) * 0.7;
      spears += 'M' + f(bx) + ' ' + f(by) + 'l' + f(Math.cos(a) * ln) + ' ' + f(Math.sin(a) * ln);
    }
    s += '<path d="' + spears + '" stroke="#0d0605" stroke-width="2.2"/>';
    var em1 = [], em2 = [];
    for (i = 0; i < 70; i++) (r() < 0.75 ? em1 : em2).push([r() * W, H * (0.2 + r() * 0.8), r() < 0.75 ? 0.7 + r() * 0.6 : 1.4 + r()]);
    s += '<path d="' + dotsD(em1) + '" fill="#ffb05a" opacity=".55"/><path d="' + dotsD(em2) + '" fill="#ff7a30" opacity=".7"/>' + vg.el;
    L.push(s);
    return { defs: defs, layers: L };
  }

  /* Aqueduct: solid deck with arched openings, closed path. */
  function aqueductD(x0, x1, yt, yb, n, pw) {
    var sw = (x1 - pw - x0) / n, ya = yt + (yb - yt) * 0.35 + (sw - pw) / 2, rad = (sw - pw) / 2;
    var d = 'M' + f(x0) + ' ' + f(yt) + 'H' + f(x1) + 'V' + f(yb) + 'H' + f(x1 - pw);
    for (var i = n - 1; i >= 0; i--) {
      var sx = x0 + i * sw;
      d += 'V' + f(ya) + 'A' + f(rad) + ' ' + f(rad) + ' 0 0 0 ' + f(sx + pw) + ' ' + f(ya) + 'V' + f(yb) + 'H' + f(sx);
    }
    return d + 'Z';
  }

  function paintConstruction(W, H, r, P, id) {
    var vg = vignette(id + 'v', W, H), L = [];
    var defs = lg(id + 'sky', 0, 0, 0, 1, [[0, P.sky1], [0.45, '#1d2230'], [0.68, P.sky2], [0.8, '#4a3220']]) +
      rg(id + 'forge', [[0, '#ffb760', 0.5], [1, '#ffb760', 0]]) +
      lg(id + 'mtn', 0, 0, 0, 1, [[0, '#2c2d35'], [1, '#121216']]) +
      lg(id + 'stone', 0, 0, 0, 1, [[0, '#3b352e'], [1, '#14110e']]) + vg.def;

    var s = '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'sky)"/>' + pool(id + 'forge', W * 0.5, H * 0.62, W * 0.6, H * 0.22, 0.7);
    for (var i = 0; i < 6; i++) {
      s += cloud(r, r() * W, H * (0.06 + r() * 0.22), W * (0.12 + r() * 0.12), '#9fb4c8', 0.04 + r() * 0.04);
    }
    L.push(s);

    /* L1 great mountains with snow caps */
    var peaks = [[0.08, 0.34, 0.2], [0.27, 0.22, 0.24], [0.5, 0.1, 0.3], [0.72, 0.2, 0.24], [0.93, 0.3, 0.2]];
    var mt = 'M' + f(-W * 0.05) + ' ' + f(H * 0.62), snow = '', face = '';
    peaks.forEach(function (p, i) {
      var px = W * p[0], py = H * p[1], hw = W * p[2] / 2;
      mt += 'L' + f(px - hw * 0.55) + ' ' + f(py + H * 0.16 + r() * 20) + 'L' + f(px - hw * 0.2) + ' ' + f(py + 30 + r() * 20) + 'L' + f(px) + ' ' + f(py) +
        'L' + f(px + hw * 0.25) + ' ' + f(py + 36 + r() * 20) + 'L' + f(px + hw * 0.6) + ' ' + f(py + H * 0.18 + r() * 20);
      snow += 'M' + f(px) + ' ' + f(py) + 'L' + f(px - 18) + ' ' + f(py + 26) + 'l7 -5 6 7 6 -8 8 6 6 -2Z';
      face += poly([[px, py], [px + hw * 0.25, py + 40], [px + hw * 0.6, py + H * 0.19], [px + hw * 0.05, py + H * 0.24], [px - hw * 0.05, py + 50]]);
    });
    mt += 'L' + f(W * 1.05) + ' ' + f(H * 0.62) + 'V' + f(H) + 'H' + f(-W * 0.05) + 'Z';
    s = '<path d="' + mt + '" fill="url(#' + id + 'mtn)"/><path d="' + face + '" fill="#4a4652" opacity=".22"/><path d="' + snow + '" fill="#c7d2de" opacity=".22"/>';
    L.push(s);

    /* L2 fortress carved into the central massif + aqueduct */
    var cx = W * 0.5, base = H * 0.56, fort = '', wins = [];
    fort += crenRect(cx - 190, 380, base, base - 70, 6, 7);
    fort += crenRect(cx - 130, 260, base - 60, base - 130, 5, 6);
    fort += crenRect(cx - 40, 80, base - 120, base - 210, 5, 7);
    fort += 'M' + f(cx - 14) + ' ' + f(base - 216) + 'L' + f(cx) + ' ' + f(base - 262) + 'L' + f(cx + 14) + ' ' + f(base - 216) + 'Z';
    [-190, -150, 150, 190].forEach(function (o) { fort += 'M' + f(cx + o - 12) + ' ' + f(base) + 'L' + f(cx + o - 4) + ' ' + f(base - 90) + 'H' + f(cx + o + 4) + 'L' + f(cx + o + 12) + ' ' + f(base) + 'Z'; });
    for (i = 0; i < 26; i++) {
      var tier = i % 3, wy = base - [30, 95, 170][tier] + (r() - 0.5) * 14, ww = [340, 230, 60][tier];
      wins.push([cx + (r() - 0.5) * ww, wy, 1.6 + r() * 0.6]);
    }
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.6, H * 0.02, 18, 6), H) + '" fill="#17151a"/>' +
      pool(id + 'forge', cx, base - 80, 260, 140, 0.35) +
      '<path d="' + fort + '" fill="url(#' + id + 'stone)" stroke="#6a5a44" stroke-width=".7"/>' +
      '<path d="' + dotsD(wins) + '" fill="#ffbf6a"/>';
    var aq = aqueductD(W * 0.0, W * 0.38, H * 0.6, H * 0.71, 7, 10) + aqueductD(W * 0.02, W * 0.36, H * 0.565, H * 0.6, 12, 5);
    s += '<path d="' + aq + '" fill="#1b1816" stroke="#5c5448" stroke-width=".7"/>' +
      '<path d="M0 ' + f(H * 0.563) + 'H' + f(W * 0.36) + '" stroke="#7fb0d0" stroke-width="1.2" opacity=".5"/>';
    L.push(s);

    /* L3 crane, scaffolding, gears, hoisted block */
    var kx = W * 0.78, ky = H * 0.68, top = H * 0.3, lat = '';
    lat += 'M' + f(kx - 6) + ' ' + f(ky) + 'V' + f(top) + 'M' + f(kx + 6) + ' ' + f(ky) + 'V' + f(top);
    for (var y = ky; y > top + 10; y -= 14) lat += 'M' + f(kx - 6) + ' ' + f(y) + 'L' + f(kx + 6) + ' ' + f(y - 14);
    lat += 'M' + f(kx - 50) + ' ' + f(top) + 'H' + f(kx + 170) + 'M' + f(kx) + ' ' + f(top - 22) + 'L' + f(kx + 170) + ' ' + f(top) + 'M' + f(kx) + ' ' + f(top - 22) + 'L' + f(kx - 50) + ' ' + f(top) +
      'M' + f(kx + 140) + ' ' + f(top) + 'V' + f(top + 90);
    var sc = '', sx0 = W * 0.86, sy0 = H * 0.72;
    for (i = 0; i < 5; i++) sc += 'M' + f(sx0 + i * 22) + ' ' + f(sy0) + 'V' + f(sy0 - 110);
    for (i = 0; i < 6; i++) sc += 'M' + f(sx0 - 4) + ' ' + f(sy0 - i * 22) + 'H' + f(sx0 + 92);
    for (i = 0; i < 4; i++) sc += 'M' + f(sx0 + i * 22) + ' ' + f(sy0 - (i % 2) * 22) + 'l22 -22';
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.74, H * 0.02, 16, 5), H) + '" fill="#110f0d"/>' +
      '<path d="' + lat + '" stroke="#2c2620" stroke-width="2.2" fill="none"/>' +
      '<path d="' + sc + '" stroke="#3a3026" stroke-width="1.6" fill="none"/>' +
      '<path d="' + rectD(kx + 128, top + 90, 24, 16) + '" fill="#2a241e" stroke="#8a7458" stroke-width=".8"/>' +
      '<path d="' + rectD(sx0 + 4, sy0 - 66, 84, 66) + '" fill="#1c1814" opacity=".9"/>' +
      '<path d="' + dotsD([[sx0 + 30, sy0 - 40, 1.8], [sx0 + 60, sy0 - 20, 1.6]]) + '" fill="#ffbf6a"/>' +
      '<path d="' + gearD(W * 0.1, H * 0.92, 90, 76, 16, 22) + gearD(W * 0.2, H * 0.86, 46, 38, 11, 10) + '" fill="#1d1813" stroke="#7a6446" stroke-width="1" fill-rule="evenodd"/>';
    L.push(s);

    /* L4 quarry blocks, chain, sparks, vignette */
    var blocks = '', bev = '';
    [[0.62, 0.93, 90, 40], [0.7, 0.9, 60, 30], [0.68, 0.96, 120, 50], [0.95, 0.94, 100, 46]].forEach(function (b) {
      var bx = W * b[0], by = H * b[1];
      blocks += rectD(bx, by, b[2], b[3]);
      bev += 'M' + f(bx) + ' ' + f(by + 4) + 'h' + f(b[2]);
    });
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.97, H * 0.015, 12, 5), H + 5) + '" fill="#080706"/>' +
      '<path d="' + blocks + '" fill="#14110e" stroke="#2c261f" stroke-width="1"/><path d="' + bev + '" stroke="#3e352b" stroke-width="1"/>' +
      '<path d="M' + f(W * 0.3) + ' -5Q' + f(W * 0.36) + ' ' + f(H * 0.12) + ' ' + f(W * 0.42) + ' -5" stroke="#1c1814" stroke-width="3" stroke-dasharray="6 3" fill="none"/>';
    var sp = [];
    for (i = 0; i < 26; i++) sp.push([W * 0.5 + (r() - 0.5) * 400, H * (0.3 + r() * 0.4), 0.6 + r() * 0.8]);
    s += '<path d="' + dotsD(sp) + '" fill="#ffc27a" opacity=".5"/>' + vg.el;
    L.push(s);
    return { defs: defs, layers: L };
  }

  /* onion dome on a drum: returns closed path */
  function domeD(cx, base, w, h) {
    var hw = w / 2;
    return 'M' + f(cx - hw) + ' ' + f(base) + 'C' + f(cx - hw * 1.25) + ' ' + f(base - h * 0.45) + ' ' + f(cx - hw * 0.2) + ' ' + f(base - h * 0.7) + ' ' + f(cx) + ' ' + f(base - h) +
      'C' + f(cx + hw * 0.2) + ' ' + f(base - h * 0.7) + ' ' + f(cx + hw * 1.25) + ' ' + f(base - h * 0.45) + ' ' + f(cx + hw) + ' ' + f(base) + 'Z' +
      'M' + f(cx - 0.8) + ' ' + f(base - h) + 'v' + f(-h * 0.25) + 'h1.6v' + f(h * 0.25) + 'z';
  }

  function paintDiplomacy(W, H, r, P, id) {
    var vg = vignette(id + 'v', W, H), L = [];
    var defs = lg(id + 'sky', 0, 0, 0, 1, [[0, P.sky1], [0.55, P.sky2], [0.75, '#0f2a2c']]) +
      rg(id + 'moon', [[0, '#cfe6ff', 0.32], [0.4, '#7fb4e0', 0.1], [1, '#7fb4e0', 0]]) +
      rg(id + 'lamp', [[0, '#ffcf7a', 0.55], [1, '#ffcf7a', 0]]) +
      lg(id + 'pool', 0, 0, 0, 1, [[0, '#153a4a'], [0.5, '#0c2433'], [1, '#081a22']]) +
      lg(id + 'gnd', 0, 0, 0, 1, [[0, '#0e2620'], [1, '#06110e']]) + vg.def;

    var mx = W * 0.79, my = H * 0.17, mr = W * 0.042, st = [];
    for (var i = 0; i < 120; i++) st.push([r() * W, r() * H * 0.5, 0.4 + r() * 0.8]);
    var s = '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'sky)"/>' +
      '<path d="' + dotsD(st) + '" fill="#dbe9ff" opacity=".45"/>' + pool(id + 'moon', mx, my, mr * 7, mr * 6) +
      '<path d="M' + f(mx + mr * 0.3) + ' ' + f(my - mr) + 'A' + f(mr) + ' ' + f(mr) + ' 0 1 0 ' + f(mx + mr * 0.95) + ' ' + f(my + mr * 0.5) +
      'A' + f(mr * 0.82) + ' ' + f(mr * 0.82) + ' 0 1 1 ' + f(mx + mr * 0.3) + ' ' + f(my - mr) + 'Z" fill="#eaf2ff" opacity=".92"/>';
    for (i = 0; i < 4; i++) {
      s += cloud(r, W * (0.3 + r() * 0.7), H * (0.08 + r() * 0.2), W * (0.1 + r() * 0.1), '#9fc4e6', 0.05);
    }
    L.push(s);

    /* L1 palace silhouette with domes and minarets */
    var cx = W * 0.5, base = H * 0.52, pal = '', wins = [];
    pal += rectD(cx - 260, base - 50, 520, 50) + rectD(cx - 120, base - 90, 240, 40) + rectD(cx - 60, base - 120, 120, 30);
    pal += domeD(cx, base - 118, 120, 120) + domeD(cx - 150, base - 48, 56, 60) + domeD(cx + 150, base - 48, 56, 60) +
      domeD(cx - 75, base - 88, 40, 42) + domeD(cx + 75, base - 88, 40, 42);
    [-300, -230, 230, 300].forEach(function (o) {
      var tx = cx + o, th = 130 + (Math.abs(o) === 300 ? 0 : 30);
      pal += rectD(tx - 5, base - th, 10, th) + rectD(tx - 8, base - th + 20, 16, 4) + domeD(tx, base - th, 14, 18);
      wins.push([tx, base - th + 40, 1.4]);
    });
    for (i = 0; i < 14; i++) wins.push([cx - 240 + i * 37, base - 22, 1.7]);
    for (i = 0; i < 6; i++) wins.push([cx - 100 + i * 40, base - 66, 1.6]);
    s = '<path d="' + ridgeD(ridgePts(r, W, H * 0.52, H * 0.015, 14, 3), H) + '" fill="#08151a"/>' +
      '<path d="' + pal + '" fill="#09141c" stroke="#6fa3c7" stroke-width=".7" stroke-opacity=".3"/>' +
      '<path d="' + dotsD(wins) + '" fill="#ffd38a" opacity=".85"/>';
    var cyp = '';
    for (i = 0; i < 12; i++) {
      var tx2 = r() < 0.5 ? W * (0.05 + r() * 0.2) : W * (0.75 + r() * 0.2), tb = H * 0.54, thh = 30 + r() * 30;
      cyp += 'M' + f(tx2) + ' ' + f(tb) + 'c-6 -' + f(thh * 0.4) + ' -3 -' + f(thh * 0.8) + ' 0 -' + f(thh) + 'c3 ' + f(thh * 0.2) + ' 6 ' + f(thh * 0.6) + ' 0 ' + f(thh) + 'z';
    }
    s += '<path d="' + cyp + '" fill="#061210"/>';
    L.push(s);

    /* L2 parterre gardens and the reflecting pool */
    s = '<rect y="' + f(H * 0.53) + '" width="' + W + '" height="' + f(H * 0.47) + '" fill="url(#' + id + 'gnd)"/>';
    var pl = [[cx - 26, H * 0.545], [cx + 26, H * 0.545], [cx + 150, H * 1.01], [cx - 150, H * 1.01]];
    var hedges = '', paths = '';
    for (var row = 0; row < 5; row++) {
      var y0 = H * (0.57 + row * 0.08 + row * row * 0.006), hh = 10 + row * 6;
      for (var side = -1; side <= 1; side += 2) {
        for (var k = 0; k < 3; k++) {
          var inner = 40 + row * 30 + k * (70 + row * 30), wd = 50 + row * 22, hx = cx + side * inner;
          var x1 = side > 0 ? hx : hx - wd;
          hedges += roundPoly([[x1, y0], [x1 + wd, y0], [x1 + wd + side * row * 4, y0 + hh], [x1 + side * row * 4, y0 + hh]], 5);
        }
      }
      paths += 'M' + f(cx - 60 - row * 70) + ' ' + f(y0 - 4) + 'H' + f(cx + 60 + row * 70);
    }
    s += '<path d="' + paths + '" stroke="#2d4442" stroke-width="2" opacity=".35"/>' +
      '<path d="' + hedges + '" fill="#0b2a20" stroke="#2a6a4c" stroke-width=".8" stroke-opacity=".6"/>' +
      '<path d="' + poly([[pl[0][0] - 8, pl[0][1] - 3], [pl[1][0] + 8, pl[1][1] - 3], [pl[2][0] + 16, pl[2][1]], [pl[3][0] - 16, pl[3][1]]]) + '" fill="#1d2f30"/>' +
      '<path d="' + poly(pl) + '" fill="url(#' + id + 'pool)"/>' +
      '<ellipse cx="' + f(cx + 30) + '" cy="' + f(H * 0.8) + '" rx="10" ry="' + f(H * 0.12) + '" fill="#cfe6ff" opacity=".12"/>';
    var shim = '';
    for (i = 0; i < 14; i++) { var sy = H * (0.6 + i * 0.027); shim += 'M' + f(cx + 30 - 8 - i) + ' ' + f(sy) + 'h' + f(14 + i * 1.5); }
    s += '<path d="' + shim + '" stroke="#e6f2ff" stroke-width="1" opacity=".28"/>';
    L.push(s);

    /* L3 candlelit pavilions, lantern strings, cypress rows */
    s = '';
    var lamps = [], lanternLines = '';
    [[0.2, 0.7, 1.1], [0.82, 0.72, 1.2]].forEach(function (pv) {
      var px = W * pv[0], py = H * pv[1], sc = pv[2];
      s += pool(id + 'lamp', px, py - 20 * sc, 90 * sc, 46 * sc) +
        '<path d="M' + f(px - 40 * sc) + ' ' + f(py - 40 * sc) + 'Q' + f(px) + ' ' + f(py - 74 * sc) + ' ' + f(px + 40 * sc) + ' ' + f(py - 40 * sc) +
        'Q' + f(px + 30 * sc) + ' ' + f(py - 44 * sc) + ' ' + f(px) + ' ' + f(py - 46 * sc) + 'Q' + f(px - 30 * sc) + ' ' + f(py - 44 * sc) + ' ' + f(px - 40 * sc) + ' ' + f(py - 40 * sc) + 'Z' +
        'M' + f(px - 30 * sc) + ' ' + f(py) + 'V' + f(py - 43 * sc) + 'M' + f(px + 30 * sc) + ' ' + f(py) + 'V' + f(py - 43 * sc) + 'M' + f(px - 10 * sc) + ' ' + f(py) + 'V' + f(py - 46 * sc) + 'M' + f(px + 10 * sc) + ' ' + f(py) + 'V' + f(py - 46 * sc) + '" fill="#08130f" stroke="#08130f" stroke-width="2.4"/>' +
        '<path d="M' + f(px - 36 * sc) + ' ' + f(py) + 'h' + f(72 * sc) + 'v4h' + f(-72 * sc) + 'z" fill="#0c1a16"/>';
      lamps.push([px, py - 22 * sc, 3 * sc]);
    });
    for (i = 0; i < 3; i++) {
      var ax = W * (0.08 + i * 0.3), ay = H * (0.6 + r() * 0.04), bx = ax + W * 0.2, by = ay + (r() - 0.5) * 20;
      var mxx = (ax + bx) / 2, myy = Math.max(ay, by) + 30;
      lanternLines += 'M' + f(ax) + ' ' + f(ay) + 'Q' + f(mxx) + ' ' + f(myy) + ' ' + f(bx) + ' ' + f(by);
      for (var t = 0.1; t < 0.95; t += 0.12) {
        var lx = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mxx + t * t * bx, ly = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * myy + t * t * by;
        lamps.push([lx, ly + 3, 1.7]);
      }
    }
    s += '<path d="' + lanternLines + '" stroke="#1a2a24" stroke-width="1" fill="none"/>' +
      '<path d="' + dotsD(lamps.map(function (l) { return [l[0], l[1], l[2] * 3.2]; })) + '" fill="#ffcf7a" opacity=".12"/>' +
      '<path d="' + dotsD(lamps) + '" fill="#ffdc96"/>';
    var cy2 = '';
    for (side = -1; side <= 1; side += 2) {
      for (k = 0; k < 6; k++) {
        var tt = k / 5, px2 = cx + side * (40 + tt * 190), pb = H * (0.57 + tt * 0.38), ht = 26 + tt * 70, wd2 = 6 + tt * 10;
        cy2 += 'M' + f(px2) + ' ' + f(pb) + 'C' + f(px2 - wd2) + ' ' + f(pb - ht * 0.3) + ' ' + f(px2 - wd2 * 0.4) + ' ' + f(pb - ht * 0.8) + ' ' + f(px2) + ' ' + f(pb - ht) +
          'C' + f(px2 + wd2 * 0.4) + ' ' + f(pb - ht * 0.8) + ' ' + f(px2 + wd2) + ' ' + f(pb - ht * 0.3) + ' ' + f(px2) + ' ' + f(pb) + 'Z';
      }
    }
    s += '<path d="' + cy2 + '" fill="#051410" stroke="#2a5a46" stroke-width=".6" stroke-opacity=".4"/>';
    L.push(s);

    /* L4 foliage frame, rose buds, fireflies, vignette */
    var leaves = '', roses = [], flies = [];
    for (i = 0; i < 40; i++) {
      var lx2 = r() < 0.5 ? r() * W * 0.18 : W - r() * W * 0.18, ly2 = H * (0.82 + r() * 0.2), a = r() * PI, ll = 14 + r() * 22;
      leaves += 'M' + f(lx2) + ' ' + f(ly2) + 'q' + f(Math.cos(a + 0.5) * ll * 0.6) + ' ' + f(Math.sin(a + 0.5) * ll * 0.6) + ' ' + f(Math.cos(a) * ll) + ' ' + f(Math.sin(a) * ll) +
        'q' + f(Math.cos(a - 0.5) * -ll * 0.6) + ' ' + f(Math.sin(a - 0.5) * -ll * 0.6) + ' ' + f(-Math.cos(a) * ll) + ' ' + f(-Math.sin(a) * ll) + 'z';
      if (r() < 0.4) roses.push([lx2, ly2 - 4, 2 + r() * 1.5]);
    }
    for (i = 0; i < 22; i++) flies.push([r() * W, H * (0.55 + r() * 0.4), 0.7 + r() * 0.8]);
    s = '<path d="' + leaves + '" fill="#041009"/><path d="' + dotsD(roses) + '" fill="#b0304e" opacity=".55"/>' +
      '<path d="' + dotsD(flies) + '" fill="#bff5e6" opacity=".5"/>' + vg.el;
    L.push(s);
    return { defs: defs, layers: L };
  }

  function paintAstral(W, H, r, P, id) {
    var vg = vignette(id + 'v', W, H), L = [];
    var defs = rg(id + 'sky', [[0, P.sky2], [0.6, '#0c0824'], [1, P.sky1]], ' cx="45%" cy="40%" r="80%"') +
      rg(id + 'n0', [[0, '#8a4dff', 0.32], [0.5, '#6a3ad8', 0.1], [1, '#6a3ad8', 0]]) +
      rg(id + 'n1', [[0, '#2f6bff', 0.28], [0.5, '#2f6bff', 0.08], [1, '#2f6bff', 0]]) +
      rg(id + 'n2', [[0, '#d04dd8', 0.22], [1, '#d04dd8', 0]]) +
      rg(id + 'pl', [[0, '#5a7aff'], [0.7, '#24226a'], [1, '#0b0a24']], ' cx="35%" cy="30%" r="75%"') +
      rg(id + 'isl', [[0, '#b99bff', 0.4], [1, '#b99bff', 0]]) + vg.def;

    var s = '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + 'sky)"/>';
    for (var i = 0; i < 8; i++) {
      s += '<ellipse cx="' + f(r() * W) + '" cy="' + f(r() * H * 0.85) + '" rx="' + f(W * (0.12 + r() * 0.2)) + '" ry="' + f(H * (0.08 + r() * 0.14)) + '" fill="url(#' + id + 'n' + (i % 3) + ')" transform="rotate(' + f((r() - 0.5) * 50) + ')"/>';
    }
    var s1 = [], s2 = [], s3 = [], tw = '';
    for (i = 0; i < 260; i++) {
      var q = r(), p = [r() * W, r() * H];
      if (q < 0.7) s1.push([p[0], p[1], 0.4 + r() * 0.5]); else if (q < 0.95) s2.push([p[0], p[1], 0.8 + r() * 0.5]);
      else { s3.push([p[0], p[1], 1.4 + r() * 0.6]); tw += 'M' + f(p[0] - 6) + ' ' + f(p[1]) + 'h12M' + f(p[0]) + ' ' + f(p[1] - 6) + 'v12'; }
    }
    s += '<path d="' + dotsD(s1) + '" fill="#cfc6ff" opacity=".45"/><path d="' + dotsD(s2) + '" fill="#e9e4ff" opacity=".7"/>' +
      '<path d="' + dotsD(s3) + '" fill="#fff"/><path d="' + tw + '" stroke="#e6dcff" stroke-width=".6" opacity=".55"/>';
    L.push(s);

    /* L1 constellations and a ringed planet */
    var cl = '', cs = [];
    for (var c = 0; c < 4; c++) {
      var ox = W * (0.1 + c * 0.24 + r() * 0.06), oy = H * (0.1 + r() * 0.3), n = 5 + Math.floor(r() * 3), pts = [];
      for (var j = 0; j < n; j++) pts.push([ox + (r() - 0.3) * 130, oy + (r() - 0.5) * 110]);
      pts.sort(function (a, b) { return a[0] - b[0]; });
      cl += 'M' + pts.map(P2).join(' L');
      if (n > 5) cl += 'M' + P2(pts[1]) + ' L' + P2(pts[n - 2]);
      pts.forEach(function (pp) { cs.push([pp[0], pp[1], 1.6 + r() * 1.2]); });
    }
    var plx = W * 0.86, ply = H * 0.2, plr = W * 0.035;
    s = '<path d="' + cl + '" stroke="#b9a8ff" stroke-width="1" opacity=".28" fill="none" stroke-dasharray="1 3"/>' +
      '<path d="' + dotsD(cs.map(function (a) { return [a[0], a[1], a[2] * 3]; })) + '" fill="#b99bff" opacity=".12"/><path d="' + dotsD(cs) + '" fill="#f4efff"/>' +
      '<g transform="translate(' + f(plx) + ' ' + f(ply) + ') rotate(-18)"><path d="M' + f(-plr * 1.9) + ' 0A' + f(plr * 1.9) + ' ' + f(plr * 0.5) + ' 0 0 1 ' + f(plr * 1.9) + ' 0" stroke="#8a7acc" stroke-width="2" fill="none" opacity=".6"/>' +
      '<circle r="' + f(plr) + '" fill="url(#' + id + 'pl)"/><path d="M' + f(-plr * 1.9) + ' 0A' + f(plr * 1.9) + ' ' + f(plr * 0.5) + ' 0 0 0 ' + f(plr * 1.9) + ' 0" stroke="#c4b6ff" stroke-width="2" fill="none" opacity=".75"/></g>';
    L.push(s);

    /* L2 floating islands with ruins */
    s = '';
    [[0.13, 0.6, 1.9], [0.4, 0.3, 1.1], [0.64, 0.76, 1.6], [0.9, 0.5, 1.3], [0.3, 0.88, 0.9], [0.78, 0.18, 0.7]].forEach(function (is) {
      var ix = W * is[0], iy = H * is[1], sc = is[2], w = 120 * sc, top = [], und = [];
      for (var k = 0; k <= 8; k++) top.push([ix - w / 2 + k * w / 8, iy + (r() - 0.5) * 4 * sc]);
      for (k = 1; k < 8; k++) und.push([ix + w / 2 - k * w / 8 + (r() - 0.5) * 6, iy + (Math.sin(k / 8 * PI) * (50 + r() * 30) + r() * 12) * sc]);
      var dpath = 'M' + top.map(P2).join(' L') + ' L' + und.map(P2).join(' L') + ' Z';
      var roots = '';
      for (k = 0; k < 4; k++) { var rx = ix + (r() - 0.5) * w * 0.4, ry = iy + 40 * sc; roots += 'M' + f(rx) + ' ' + f(ry) + 'q' + f((r() - 0.5) * 10) + ' ' + f(15 * sc) + ' ' + f((r() - 0.5) * 6) + ' ' + f(30 * sc + r() * 20); }
      var ruin = '', arch = '', strata = '';
      for (k = 0; k < 2; k++) {
        var cxx = ix - w * (0.32 - k * 0.12), ch = (16 + r() * 20) * sc, cw2 = 5 * sc;
        ruin += 'M' + f(cxx) + ' ' + f(iy) + 'V' + f(iy - ch) + 'L' + f(cxx + cw2) + ' ' + f(iy - ch + (r() < 0.5 ? 4 : -3) * sc) + 'V' + f(iy) + 'Z';
      }
      ruin += rectD(ix - w * 0.05, iy - 4 * sc, 9 * sc, 4 * sc);
      var ax = ix + w * 0.16, ah = 20 * sc, ar = 11 * sc;
      arch = 'M' + f(ax) + ' ' + f(iy) + 'V' + f(iy - ah) + 'A' + f(ar) + ' ' + f(ar) + ' 0 0 1 ' + f(ax + ar * 1.5) + ' ' + f(iy - ah - ar * 0.86) +
        'M' + f(ax + ar * 2) + ' ' + f(iy) + 'V' + f(iy - ah * 0.55);
      for (k = 1; k <= 2; k++) {
        var sp2 = [];
        for (var m2 = 1; m2 < 8; m2++) sp2.push([ix - w / 2 + m2 * w / 8, iy + k * 9 * sc * Math.sin(m2 / 8 * PI) + (r() - 0.5) * 3]);
        strata += 'M' + sp2.map(P2).join(' L');
      }
      s += pool(id + 'isl', ix, iy + 50 * sc, w * 0.7, 40 * sc, 0.5) +
        '<path d="' + roots + '" stroke="#2a2050" stroke-width="1.2" fill="none"/>' +
        '<path d="' + dpath + '" fill="#110b26" stroke="#3e2f7a" stroke-width=".8"/>' +
        '<path d="M' + top.map(P2).join(' L') + '" stroke="#b99bff" stroke-width="1.4" fill="none" opacity=".6"/>' +
        '<path d="' + strata + '" stroke="#4a3a8a" stroke-width=".8" fill="none" opacity=".5"/>' +
        '<path d="' + ruin + '" fill="#1a1338" stroke="#6a58b8" stroke-width=".6"/>' +
        '<path d="' + arch + '" stroke="#1a1338" stroke-width="' + f(4.5 * sc) + '" fill="none"/><path d="' + arch + '" stroke="#6a58b8" stroke-width=".6" fill="none" opacity=".7"/>';
    });
    L.push(s);

    /* L3 the fracture in reality, with shards */
    var fx0 = W * 0.56, fy0 = H * 0.04, fr = [[fx0, fy0]], br = '';
    for (i = 1; i < 12; i++) {
      var pp2 = fr[i - 1];
      fr.push([pp2[0] + 18 + r() * 18, pp2[1] + 26 + r() * 20]);
      if (r() < 0.45) {
        var bx = fr[i][0], by = fr[i][1], dd = 'M' + f(bx) + ' ' + f(by);
        for (j = 0; j < 3; j++) { bx += (r() - 0.2) * 26; by += 6 + r() * 14; dd += 'L' + f(bx) + ' ' + f(by); }
        br += dd;
      }
    }
    var fd = 'M' + fr.map(P2).join(' L');
    var shards = '';
    for (i = 0; i < 9; i++) {
      var sp = fr[1 + Math.floor(r() * 10)], sx = sp[0] + (r() - 0.5) * 120, sy = sp[1] + (r() - 0.5) * 60, ss = 3 + r() * 7, a = r() * TAU;
      shards += poly([[sx + Math.cos(a) * ss * 2, sy + Math.sin(a) * ss * 2], [sx + Math.cos(a + 2.2) * ss, sy + Math.sin(a + 2.2) * ss], [sx + Math.cos(a + 3.8) * ss * 1.3, sy + Math.sin(a + 3.8) * ss * 1.3]]);
    }
    s = '<path d="' + fd + '" stroke="#c9b6ff" stroke-width="22" opacity=".06" fill="none" stroke-linejoin="round"/>' +
      '<path d="' + fd + br + '" stroke="#a98bff" stroke-width="4" opacity=".28" fill="none" stroke-linejoin="round"/>' +
      '<path d="' + fd + br + '" stroke="#f4efff" stroke-width="1.1" opacity=".85" fill="none"/>' +
      '<path d="' + shards + '" fill="#1a1240" stroke="#cbbcff" stroke-width=".7" stroke-opacity=".7"/>';
    L.push(s);

    /* L4 near rock edge, motes, vignette */
    var motes = [];
    for (i = 0; i < 40; i++) motes.push([r() * W, r() * H, 0.6 + r() * 1.1]);
    s = '<path d="M-10 ' + f(H + 5) + 'V' + f(H * 0.9) + 'Q' + f(W * 0.06) + ' ' + f(H * 0.86) + ' ' + f(W * 0.14) + ' ' + f(H * 0.93) + 'L' + f(W * 0.2) + ' ' + f(H + 5) + 'Z" fill="#06040e"/>' +
      '<path d="' + dotsD(motes) + '" fill="#d9ccff" opacity=".4"/>' + vg.el;
    L.push(s);
    return { defs: defs, layers: L };
  }

  var PAINTERS = { economy: paintEconomy, military: paintMilitary, construction: paintConstruction, diplomacy: paintDiplomacy, astral: paintAstral };
  var DEPTHS = ['0.05', '0.15', '0.3', '0.5', '0.8'];

  function rartLandscape(dsc, w, h, seed) {
    dsc = disc(dsc); w = w || 1600; h = h || 1000;
    seed = (seed == null ? 7 : seed) >>> 0;
    var id = 'rl' + dsc.slice(0, 3) + seed.toString(36) + '_';
    var out = PAINTERS[dsc](w, h, rng(seed ^ hashStr(dsc)), RART_THEME[dsc].palette, id);
    return '<svg class="rart-land rart-land-' + dsc + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs>' + out.defs + '</defs>' +
      out.layers.map(function (l, i) { return layer(i, DEPTHS[i], l); }).join('') + '</svg>';
  }

  /* ------------------------------------------------------------- defs */
  var METALS = {
    gold: ['#fff4c8', '#f2c14e', '#8a5a17', '#f7d77a', '#5e3a0c'],
    silver: ['#ffffff', '#c9d6e2', '#5d6b7a', '#e6eef6', '#38424e'],
    bronze: ['#ffd9a8', '#c98a4a', '#5e3618', '#e0a868', '#3a2210'],
    ember: ['#ffe0b0', '#ff8a3d', '#7a1c0a', '#ffb46a', '#4a0e06'],
    violet: ['#f0e6ff', '#a98bff', '#3e2690', '#cdb8ff', '#241556'],
    iron: ['#9a9ca2', '#5d6068', '#2a2c31', '#70737b', '#1c1d21'],
    stone: ['#8d8a96', '#4c4a56', '#24222b', '#62606c', '#141319']
  };
  var _defsCache = null;
  function rartDefs() {
    if (_defsCache) return _defsCache;
    var d = '<defs>';
    Object.keys(METALS).forEach(function (m) {
      var c = METALS[m];
      d += lg('rart-rim-' + m, 0, 0, 1, 1, [[0, c[0]], [0.22, c[1]], [0.5, c[2]], [0.74, c[3]], [1, c[4]]]);
    });
    DISCS.forEach(function (k) {
      var p = RART_THEME[k].palette;
      d += rg('rart-face-' + k, [[0, p.glow, 0.9], [0.45, p.face], [1, '#07080c']], ' cx="50%" cy="42%" r="62%"');
      d += rg('rart-face-idle-' + k, [[0, p.face], [0.7, '#0d0f16'], [1, '#05060a']], ' cx="50%" cy="40%" r="65%"');
      d += rg('rart-halo-' + k, [[0, p.glow, 0.55], [0.4, p.glow, 0.18], [1, p.glow, 0]]);
      d += lg('rart-path-' + k, 0, 0, 180, 70, [[0, p.pathLit], [0.5, p.glow], [1, p.accent]], ' gradientUnits="userSpaceOnUse" spreadMethod="reflect"');
    });
    d += rg('rart-face-dim', [[0, '#2a2b31'], [0.7, '#111217'], [1, '#08090c']], ' cx="50%" cy="40%" r="65%"');
    d += lg('rart-spec', 0, 0, 0, 1, [[0, '#fff', 0.5], [1, '#fff', 0]]);
    d += lg('rart-veil', 0, 0, 1, 1, [[0, '#cfc6ff', 0.18], [0.5, '#000', 0.05], [1, '#cfc6ff', 0.12]]);
    d += lg('rart-sheen', 0, 0, 1, 0, [[0, '#a99cff', 0], [0.5, '#a99cff', 0.35], [1, '#a99cff', 0]]);
    d += '<filter id="rart-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b"/>' +
      '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    d += '<filter id="rart-inset" x="-10%" y="-10%" width="120%" height="120%"><feOffset dx="0" dy="2"/><feGaussianBlur stdDeviation="2" result="o"/>' +
      '<feComposite in="SourceAlpha" in2="o" operator="out" result="i"/><feFlood flood-color="#000" flood-opacity=".7"/><feComposite in2="i" operator="in"/>' +
      '<feComposite in2="SourceGraphic" operator="over"/></filter>';
    d += '</defs>';
    return (_defsCache = d);
  }

  /* ----------------------------------------------------------- glyphs */
  /* 24-unit grid centred on 0,0. Tokens: %F solid fill (no stroke),
     %f fill plus stroke, %h translucent fill. Colour applied at render. */
  function swordG() {
    return '<path d="M0 -11l2 3v11h-4v-11z"/><path d="M-6 3h12"/><path d="M0 4v5"/><circle cy="10.5" r="1.5" %F/>';
  }
  var GL = {
    wheat: function () {
      var d = '<path d="M0 11V-10"/>', g = '';
      [-7, -3, 1, 5].forEach(function (y) {
        g += 'M0 ' + y + 'c-3.5 -.4 -5.5 -3 -5.5 -5.5 3 .3 5.5 2.4 5.5 5.5zM0 ' + y + 'c3.5 -.4 5.5 -3 5.5 -5.5 -3 .3 -5.5 2.4 -5.5 5.5z';
      });
      return d + '<path d="' + g + 'M0 -9c-1 -1.2 -1 -2.6 0 -3.4 1 .8 1 2.2 0 3.4z" %f/>';
    },
    coin: '<circle r="9.5"/><circle r="6.8" stroke-width="1"/><path d="M0 -4l1.2 2.5 2.7.4-2 1.9.5 2.7L0 2.2-2.4 3.5l.5-2.7-2-1.9 2.7-.4z" %F/>',
    coins_stack: '<path d="M-8 5v3a8 3 0 0 0 16 0v-3M-8 1v4a8 3 0 0 0 16 0v-4M-8 -3v4a8 3 0 0 0 16 0v-4"/><ellipse cy="-3" rx="8" ry="3" %h/><path d="M-3 -3h6" stroke-width="1"/>',
    scales: '<path d="M0 -9V10M-5 10h10M-9 -6h18M-9 -6l-3 7M-9 -6l3 7M9 -6l-3 7M9 -6l3 7"/><circle cy="-9.5" r="1.5" %F/><path d="M-12.5 1h7a3.5 3 0 0 1-7 0zM5.5 1h7a3.5 3 0 0 1-7 0z" %f/>',
    wagon: '<path d="M-10 -4h17v6h-17z" %h/><path d="M-9 -4c0-7 15-7 15 0"/><circle cx="-6" cy="5" r="3.5"/><circle cx="4" cy="5" r="3.5"/><circle cx="-6" cy="5" r=".8" %F/><circle cx="4" cy="5" r=".8" %F/><path d="M7 0l5 -2"/>',
    caravan: '<path d="M-10 2C-10 -3 -7 -6 -4 -6C-2 -6 -1 -3 0 -3C1 -3 2 -7 4 -7C6 -7 7 -4 7 -1L9 -6L11.5 -7L12 -5.6L10 -4L9 1C8 3 6 3 5 3L-8 3Z" %h/><path d="M-8 3v8M-5 3v8M3 3v8M6 2.5v8.5"/><circle cx="10.4" cy="-5.8" r=".6" %F/>',
    chest: '<path d="M-9 -1h18v10h-18z"/><path d="M-9 -1v-3a9 5 0 0 1 18 0v3" %h/><path d="M-9 3h18"/><path d="M-1.6 1h3.2v4.5h-3.2z" %F/>',
    key: '<circle cx="-5" cy="-5" r="4.5"/><circle cx="-5" cy="-5" r="1.5" %F/><path d="M-2 -2l12 12M5 5l2.5 -2.5M8 8l2.5 -2.5"/>',
    ship_sail: '<path d="M-10 4h20l-3 5h-14z" %f/><path d="M0 4V-11"/><path d="M1.5 -10c6 3 7.5 9 7 12h-7z" %h/><path d="M-1.5 -8c-5 3-6.5 7-7 10h7z"/><path d="M0 -11l3.5 1.2L0 -8.6" %F/>',
    bridge: '<path d="M-12 -1h24"/><path d="M-8 9V4a8 6 0 0 1 16 0v5"/><path d="M-12 -1v10M12 -1v10M-10 -1v-4M-5 -1v-4M0 -1v-4M5 -1v-4M10 -1v-4M-11 -5h22"/><path d="M-11 11c2-1 4 1 6 0s4 1 6 0 4 1 6 0" stroke-width="1"/>',
    market_stall: '<path d="M-11 -4l2 -6h18l2 6z" %h/><path d="M-11 -4a2.75 2 0 0 0 5.5 0a2.75 2 0 0 0 5.5 0a2.75 2 0 0 0 5.5 0a2.75 2 0 0 0 5.5 0"/><path d="M-9 -2V10M9 -2V10M-10 4h20"/><circle cx="-4" cy="2" r="1.6" %F/><circle cx="0" cy="2" r="1.6" %F/><circle cx="4" cy="2" r="1.6" %F/>',
    lantern: '<circle cy="-10.5" r="1.5"/><path d="M-4 -6l2 -3h4l2 3z" %f/><path d="M-5 -6h10l-1 11h-8z"/><path d="M-5 5h10v2.5h-10z" %f/><path d="M0 -3c2 2 2.2 4 0 5.5-2.2-1.5-2-3.5 0-5.5z" %F/>',
    anvil: '<path d="M-11 -5h15c0 3 3 4 8 4-3 1.5-7 1.5-8 3v3h-9v-3c-2-1-6-2.5-6-7z" %f/><path d="M-7 5h10l2.5 5h-15z" %f/>',
    hammer: '<path d="M-9 -10h11v6h-11z" %f/><path d="M2 -9l6 -1.5v6L2 -6"/><path d="M-5 -4v15" stroke-width="2.6"/>',
    crane: '<path d="M-7 11V-7M-4 11V-7M-7 9l3 -3-3 -3 3 -3-3 -3 3 -3"/><path d="M-10 -9h21M-7 -7l1.5 -4 1.5 4M-5.5 -11l14.5 2M9 -9v9"/><path d="M6 1h6v4h-6z" %f/>',
    gear: function () { return '<path d="' + gearD(0, 0, 10.5, 8, 10, 3) + '" fill-rule="evenodd" %h/>'; },
    arch: '<path d="M-10 11V-1a10 10 0 0 1 20 0v12"/><path d="M-6 11V0a6 6 0 0 1 12 0v11"/><path d="M-1.6 -11.5h3.2l-.6 4.5h-2z" %F/><path d="M-8.5 -5.5l3.4 2M8.5 -5.5l-3.4 2M-10 3h4M6 3h4" stroke-width="1"/>',
    tower: '<path d="M-5 11V-5h10v16"/><path d="M-6.5 -5v-5h2.5v2h2v-2h4v2h2v-2h2.5v5z" %f/><path d="M-1 -1h2v4h-2z" %F/><path d="M-2.2 11v-3a2.2 2.2 0 0 1 4.4 0v3" %F/>',
    wall: '<path d="M-11 -5h22v15h-22z"/><path d="M-11 -5v-4h4v4M-3 -5v-4h6v4M7 -5v-4h4v4" %f/><path d="M-11 0h22M-11 5h22M-5 -5v5M5 -5v5M0 0v5M-8 5v5M8 5v5" stroke-width="1"/>',
    castle: '<path d="M-11 10V-3h2v-2h2v2h1v-2h2v2h1V-10h1.5v1.5h3V-10H3v7h1v-2h2v2h1v-2h2v2h2v13H3V5a3 3 0 0 0-6 0v5z" %f/><path d="M-.8 -7h1.6v2.5h-1.6z" fill="#000" fill-opacity=".45" stroke="none"/>',
    scroll: '<path d="M-7 -9h12a2.5 2.5 0 0 1 0 5h-1v13h-12a2.5 2.5 0 0 1 0-5h1z"/><path d="M5 -9a2.5 2.5 0 0 0 0 5" %h/><path d="M-4 -1h6M-4 2h6M-4 5h4" stroke-width="1.1"/>',
    quill: '<path d="M9 -11c-8 2-13 9-14.5 17 3-1 6-3 8.5-6-1 0-2.2 0-3.2-.5 2.2-.5 4.2-1.5 5.5-3-1 0-2 0-3-.5 3-1 5.6-3 6.7-7z" %h/><path d="M-5.5 6l-4.5 5"/><path d="M5 -7l-9 12" stroke-width="1"/>',
    seal: function () {
      var pts = [];
      for (var i = 0; i < 24; i++) { var a = i * TAU / 24, q = i % 2 ? 8.2 : 9.6; pts.push([Math.cos(a) * q, Math.sin(a) * q - 1.5]); }
      return '<path d="' + smooth(pts.concat([pts[0]])) + 'Z" %h/><circle cy="-1.5" r="5.6"/><path d="M-2.5 -3.5l2.5 -1.6 2.5 1.6v3.5h-5z" %F/><path d="M-4 7.5l-2 4.5 2.2 -1 1 2 1 -5M4 7.5l2 4.5 -2.2 -1 -1 2 -1 -5"/>';
    },
    crown: '<path d="M-10 6l-1.5 -11 5.5 5 6 -8 6 8 5.5 -5 -1.5 11z" %h/><path d="M-10 9.5h20"/><circle cx="-11.5" cy="-5" r="1.4" %F/><circle cy="-8" r="1.4" %F/><circle cx="11.5" cy="-5" r="1.4" %F/><circle cy="3" r="1.4" %F/>',
    handshake: '<path d="M-12 -1l4 -4h5l5 4"/><path d="M12 -1l-4 -4h-3l-7 3 2 2.2 3.5 -1"/><path d="M-8 -1l6 7c1 1 2.5 1 3.5 0l5.5 -5"/><path d="M-4 3l2.5 2.5M-2 1l2.5 2.5M0 -.6l2.5 2.5" stroke-width="1.1"/><path d="M-12 -1v6M12 -1v6" stroke-width="2.4"/>',
    dove: '<path d="M-11 3c4 0 6.5 -1 8.5 -4 -1 -3.5 0 -6.5 3 -8.5 0 3.5 1 5.5 3 6.5 2 -2 4.5 -3 6.5 -3 -1 1 -2 2 -2 4 1 4.5 -1.5 8.5 -6.5 9.5l-4 3.5 -1 -3.3c-3 0 -5.5 -2 -7.5 -4.7z" %f/><path d="M7 -1l4.5 1.5M9 .5l1 2" stroke-width="1.2"/>',
    mask: '<path d="M-11 -4c4 -2.2 7.5 -2.2 11 1 3.5 -3.2 7 -3.2 11 -1 0 5.5 -3 9 -7 9 -2 0 -3 -2 -4 -4 -1 2 -2 4 -4 4 -4 0 -7 -3.5 -7 -9z" %h/><ellipse cx="-5" cy="0" rx="2.6" ry="1.6" %F/><ellipse cx="5" cy="0" rx="2.6" ry="1.6" %F/><path d="M-11 -4l-1 7M11 -4l1 7" stroke-width="1"/>',
    eye: '<path d="M-11.5 0c4.5 -6.5 18.5 -6.5 23 0 -4.5 6.5 -18.5 6.5 -23 0z"/><circle r="4.2"/><circle r="1.9" %F/><path d="M0 -8v-3M-6 -7l-1.5 -2.5M6 -7l1.5 -2.5" stroke-width="1.1"/>',
    spider_web: function () {
      var d = '', rings = [3.5, 6.8, 10];
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; d += 'M0 0L' + f(Math.cos(a) * 11) + ' ' + f(Math.sin(a) * 11); }
      rings.forEach(function (q) {
        for (var i = 0; i < 8; i++) {
          var a = i * TAU / 8, b = (i + 1) * TAU / 8, m = (a + b) / 2;
          d += (i ? 'Q' : 'M' + f(Math.cos(a) * q) + ' ' + f(Math.sin(a) * q) + 'Q') + f(Math.cos(m) * q * 0.8) + ' ' + f(Math.sin(m) * q * 0.8) + ' ' + f(Math.cos(b) * q) + ' ' + f(Math.sin(b) * q);
        }
      });
      return '<path d="' + d + '" stroke-width="1.1"/><circle cx="3" cy="5" r="1.8" %F/>';
    },
    rose: '<path d="M-6 -4c0 5 3 8 6 8s6 -3 6 -8c-2 1 -4 1 -6 -1 -2 2 -4 2 -6 1z" %h/><path d="M-6 -4c0 -4 3 -7 6 -7s6 3 6 7"/><path d="M-2.5 -4.5c0 -2.4 5 -2.4 5 0s-2.6 3 -3.6 1.2" stroke-width="1.2"/><path d="M0 4v8"/><path d="M0 8.5c2 -2 5 -2 6 -1 -1 2 -4 3 -6 1z" %F/><path d="M0 6.5l-2 -1" stroke-width="1"/>',
    chalice: '<path d="M-7.5 -10h15c0 7.5 -3 10.5 -7.5 10.5s-7.5 -3 -7.5 -10.5z" %h/><path d="M0 .5v6.5"/><circle cy="4" r="1.4" %F/><path d="M-5.5 10.5c0 -2.2 2 -3.4 5.5 -3.4s5.5 1.2 5.5 3.4z" %f/><path d="M-5 -6.5h10" stroke-width="1"/>',
    moon: '<path d="M3 -10.5a10.5 10.5 0 1 0 7.8 15.6a8.4 8.4 0 1 1 -7.8 -15.6z" %f/><path d="M8 -8l.6 1.6 1.6 .6 -1.6 .6 -.6 1.6 -.6 -1.6 -1.6 -.6 1.6 -.6z" %F/>',
    sword: swordG,
    crossed_swords: function () { return '<g transform="rotate(-42)">' + swordG() + '</g><g transform="rotate(42)">' + swordG() + '</g>'; },
    shield: '<path d="M0 -11l9.5 3.2v6c0 6.3 -4.2 10.3 -9.5 13.3 -5.3 -3 -9.5 -7 -9.5 -13.3v-6z" %h/><path d="M-6.5 3l6.5 -5.5 6.5 5.5"/><path d="M-6.5 7l6.5 -5.5 6.5 5.5" stroke-width="1.1"/>',
    helm: '<path d="M-8 10v-9c0 -7 3.2 -10 8 -10s8 3 8 10v9z" %h/><path d="M-8 1h16M-1.2 1v8M1.2 1v8" stroke-width="1.4"/><path d="M0 -9c2.5 -2.5 6.5 -2.5 9 .5" stroke-width="2"/>',
    banner: '<path d="M-8 -11v23"/><circle cx="-8" cy="-11.5" r="1.4" %F/><path d="M-8 -10h17l-3.5 5.5 3.5 5.5h-17" %h/><path d="M-3 -6.5l2 2 2 -2 2 2" stroke-width="1.1"/>',
    bow: '<path d="M-3 -11.5c9.5 4 9.5 19 0 23"/><path d="M-3 -11.5v23" stroke-width="1"/><path d="M-11 0h17"/><path d="M8.5 0l-4 -2.6v5.2z" %F/><path d="M-11 0l-1.5 -2.5M-11 0l-1.5 2.5M-9 0l-1.5 -2.5M-9 0l-1.5 2.5" stroke-width="1"/>',
    horse: '<path d="M-7 11h14v-2c0 -5 -1 -9 -3 -12 -2 -3 -5 -5 -8 -5l-1 -2 -2 2c-2 1 -4 4 -5 7l1 2 3 -1c1 0 2 1 2 2c-1 2 -1 5 -1 7z" %h/><path d="M2 -6c2 2 3 5 3 9M-8.5 11h17"/><circle cx="-5" cy="-4.5" r="1" %F/>',
    spear: '<g transform="rotate(45)"><path d="M0 12V-5"/><path d="M0 -12.5l3 6.5 -3 3 -3 -3z" %f/><path d="M-2.5 -2.5h5"/><path d="M0 -2.5c-1 2 -2.5 3 -3.5 3.5M0 -2.5c1 2 2.5 3 3.5 3.5" stroke-width="1"/></g>',
    skull: '<path d="M-8 0c0 -6 3 -9 8 -9s8 3 8 9c0 3 -2 4 -3 5v3.5h-10v-3.5c-1 -1 -3 -2 -3 -5z" %h/><circle cx="-3.5" cy="0" r="2.3" %F/><circle cx="3.5" cy="0" r="2.3" %F/><path d="M0 3l-1 2h2z" %F/><path d="M-2 8.5v-2.5M0 8.5v-2.5M2 8.5v-2.5" stroke-width="1"/>',
    flame: '<path d="M0 -11.5c2 5 7.5 7 7.5 13a7.5 7.5 0 0 1 -15 0c0 -3 2 -5 3 -7 0 3 1 4 2.2 4 0 -4 0 -7 2.3 -10z"/><path d="M0 9.5c-2.2 0 -3.4 -1.6 -3.4 -3.3 0 -2.2 2.2 -3.3 3.4 -5.5 1.2 2.2 3.4 3.3 3.4 5.5 0 1.7 -1.2 3.3 -3.4 3.3z" %F/>',
    phoenix: '<path d="M0 0C-3 -4 -7 -8 -12 -9c2 3 3 6 6 8 -2 0 -4 1 -5 2 3 1 6 0 8 -1M0 0C3 -4 7 -8 12 -9c-2 3 -3 6 -6 8 2 0 4 1 5 2 -3 1 -6 0 -8 -1" %h/><path d="M0 -7c1.5 0 2.2 1 1.6 2.2L0 2 -1.6 -4.8C-2.2 -6 -1.5 -7 0 -7z" %F/><path d="M0 2c-1 4 -4 6 -4 9.5 2 -1 3 -3 4 -4.5 1 1.5 2 3.5 4 4.5 0 -3.5 -3 -5.5 -4 -9.5"/>',
    star: function () { return '<path d="' + starD(5, 11, 4.6) + '" %h/><circle r="1.6" %F/>'; },
    comet: '<circle cx="6" cy="-6" r="3.8" %F/><path d="M3 -3L-10.5 10.5M4.8 -1.5L-5 11M1.5 -4.8L-11 5" />',
    constellation: '<path d="M-9.5 7L-4 -2 2 1 6.5 -7.5 10.5 -3M2 1l2.5 8.5" stroke-width="1"/><circle cx="-9.5" cy="7" r="1.6" %F/><circle cx="-4" cy="-2" r="2" %F/><circle cx="2" cy="1" r="1.6" %F/><circle cx="6.5" cy="-7.5" r="2.3" %F/><circle cx="10.5" cy="-3" r="1.4" %F/><circle cx="4.5" cy="9.5" r="1.6" %F/>',
    hourglass: '<path d="M-7.5 -11.5h15M-7.5 11.5h15M-6 -11.5c0 6 5 8 5 11.5s-5 5.5 -5 11.5M6 -11.5c0 6 -5 8 -5 11.5s5 5.5 5 11.5"/><path d="M-3.6 7.8l3.6 -3 3.6 3 1 3h-9.2z" %F/><path d="M-4 -7.5h8c-1 2 -3 3 -4 4 -1 -1 -3 -2 -4 -4z" %F/>',
    portal: '<path d="M-8.5 11.5V-2a8.5 9.5 0 0 1 17 0v13.5"/><ellipse cy="2" rx="4.8" ry="7.2"/><ellipse cy="2" rx="2" ry="4" %F/><path d="M-11 11.5h22"/>',
    crystal: '<path d="M0 -11.5l6 6 -2 16.5h-8l-2 -16.5z" %h/><path d="M-6 -5.5h12M0 -11.5l-2 6 2 16.5M0 -11.5l2 6" stroke-width="1"/><path d="M7 3l3.5 -3 1.5 4 -2 6h-3z"/>',
    planet: '<circle r="6.2" %h/><path d="M-4.5 -2.5c3 1 6 1 9 0" stroke-width="1"/><g transform="rotate(-20)"><path d="M-11.5 0a11.5 3.6 0 0 0 23 0"/><path d="M-11.5 0c0 -.9 1.4 -1.7 3.8 -2.3M11.5 0c0 -.9 -1.4 -1.7 -3.8 -2.3"/></g>',
    spiral: function () {
      var pts = [];
      for (var t = 0; t <= 5.6 * PI; t += 0.35) { var q = 0.6 + t * 0.58; pts.push([Math.cos(t) * q, Math.sin(t) * q]); }
      return '<path d="' + smooth(pts) + '"/><circle r="1.4" %F/>';
    },
    eye_star: function () { return '<path d="M-11.5 0c4.5 -6.5 18.5 -6.5 23 0 -4.5 6.5 -18.5 6.5 -23 0z"/><path d="' + starD(4, 5, 1.6) + '" %F/>'; },
    rune: '<path d="M0 -11.5v23M0 -5l6 -5.5M0 -5l-6 -5.5M0 3l6 5.5M0 3l-6 5.5"/>',
    tree: '<path d="M0 -11.5a5 5 0 0 1 5 4 4.5 4.5 0 0 1 2.2 8 4 4 0 0 1 -5.2 3h-4a4 4 0 0 1 -5.2 -3 4.5 4.5 0 0 1 2.2 -8 5 5 0 0 1 5 -4z" %h/><path d="M0 11.5v-9M0 6l-3 -3M0 4l3 -3M-5 11.5h10"/>',
    mountain: '<path d="M-12 10.5l8 -13 4 5 5 -11.5 7 19.5z" %h/><path d="M5 -9l-2.6 5.6 2 -1 1.6 1.4 1.4 -1.8 1.6 1.2z" %F/>',
    river: '<path d="M-7 -11.5c6 3.5 -3 8.5 3 12s-3 8 2 11M0 -11.5c6 3.5 -3 8.5 3 12s-3 8 2 11M7 -11.5c6 3.5 -3 8.5 3 12s-3 8 2 11"/>',
    wheel: function () {
      var d = '';
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; d += 'M' + f(Math.cos(a) * 2.6) + ' ' + f(Math.sin(a) * 2.6) + 'L' + f(Math.cos(a) * 8) + ' ' + f(Math.sin(a) * 8); }
      return '<circle r="10"/><circle r="8" stroke-width="1"/><path d="' + d + '" stroke-width="1.3"/><circle r="2.4" %F/>';
    },
    bell: '<path d="M-7.5 6c0 -4 0 -11 7.5 -11s7.5 7 7.5 11l2 2.2h-19z" %h/><path d="M0 -5v-4.5"/><circle cy="-10.5" r="1.4"/><circle cy="10.3" r="2" %F/>'
  };
  var RART_GLYPHS = Object.keys(GL);
  var _glyphCache = {};

  function rartGlyph(gid, size, color) {
    size = size || 24; color = color || 'currentColor';
    var src = GL[gid] || GL.rune, key = (GL[gid] ? gid : 'rune');
    var body = _glyphCache[key] || (_glyphCache[key] = typeof src === 'function' ? src() : src);
    body = body.replace(/%F/g, 'fill="' + color + '" stroke="none"')
      .replace(/%f/g, 'fill="' + color + '"')
      .replace(/%h/g, 'fill="' + color + '" fill-opacity=".28"');
    return '<g class="rg rg-' + key + '" transform="scale(' + f(size / 24 * 100) / 100 + ')" fill="none" stroke="' + color +
      '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + body + '</g>';
  }

  /* -------------------------------------------------------- medallions */
  var SCALE = { minor: 1, major: 1.3, keystone: 1.46, legendary: 1.78, hidden: 1.2 };
  /* Outline path of the medallion body for a rarity at radius R. */
  function shapeD(rar, R, h) {
    if (rar === 'major') {
      var pts = ngon(6, R, -PI / 2);
      pts[3] = [pts[3][0], pts[3][1] * 1.12];
      return roundPoly(pts, R * 0.22);
    }
    if (rar === 'keystone') return roundPoly(ngon(8, R, PI / 8), R * 0.06);
    if (rar === 'hidden') {
      var r = rng(h), q = [];
      for (var i = 0; i < 9; i++) { var a = -PI / 2 + i * TAU / 9 + (r() - 0.5) * 0.25; q.push([Math.cos(a) * R * (0.86 + r() * 0.16), Math.sin(a) * R * (0.86 + r() * 0.16)]); }
      return roundPoly(q, R * 0.12);
    }
    return 'M' + f(R) + ' 0A' + f(R) + ' ' + f(R) + ' 0 1 1 ' + f(-R) + ' 0A' + f(R) + ' ' + f(R) + ' 0 1 1 ' + f(R) + ' 0Z';
  }
  function scaleD(rar, R, h, k) { return shapeD(rar, R * k, h); }
  function arcD(R, a0, a1) {
    return 'M' + f(Math.cos(a0) * R) + ' ' + f(Math.sin(a0) * R) + 'A' + f(R) + ' ' + f(R) + ' 0 ' + (a1 - a0 > PI ? 1 : 0) + ' 1 ' + f(Math.cos(a1) * R) + ' ' + f(Math.sin(a1) * R);
  }

  function rartMedallion(o) {
    o = o || {};
    var rar = SCALE[o.rarity] ? o.rarity : 'minor', st = o.state || 'locked', dk = disc(o.disc), T = RART_THEME[dk], P = T.palette;
    var r0 = o.r || 22, R = r0 * SCALE[rar], h = hashStr((o.glyph || '') + rar + dk + (o.id || ''));
    var lit = st === 'acquired' || st === 'maxed', locked = st === 'locked', undisc = st === 'undiscovered';
    var sel = st === 'selected' || !!o.selected;
    var cls = 'rm rm-' + rar + ' rm-' + st + ' rm-d-' + dk + (st === 'available' || (st === 'selected' && !lit) ? ' rm-avail' : '');
    var out = '<g class="' + cls + '">';
    var body = shapeD(rar, R, h);

    if (undisc) {
      out += '<g class="rm-body"><path d="' + body + '" transform="translate(0 2)" fill="#000" opacity=".5"/>' +
        '<path d="' + body + '" fill="#06070b" stroke="#8f86c8" stroke-opacity=".38" stroke-width="1"/>' +
        '<path d="' + scaleD(rar, R, h, 0.84) + '" fill="none" stroke="#8f86c8" stroke-opacity=".14" stroke-width=".8" stroke-dasharray="2 3"/>' +
        '<path class="rm-sheen" d="' + scaleD(rar, R, h, 0.78) + '" fill="url(#rart-sheen)"/>' +
        (rar === 'hidden' ? '<path d="M' + f(-R * 0.3) + ' ' + f(-R * 0.6) + 'l' + f(R * 0.2) + ' ' + f(R * 0.5) + ' ' + f(-R * 0.1) + ' ' + f(R * 0.3) + ' ' + f(R * 0.3) + ' ' + f(R * 0.4) + '" stroke="#8f86c8" stroke-opacity=".18" fill="none"/>' : '') +
        '</g>';
      if (sel) out += selRing(R, P);
      return out + '</g>';
    }

    var metal = locked ? 'iron' : rar === 'legendary' ? 'gold' : rar === 'hidden' ? 'stone' : T.metal;
    var rim = 'url(#rart-rim-' + metal + ')';
    var face = lit ? 'url(#rart-face-' + dk + ')' : locked ? 'url(#rart-face-dim)' : 'url(#rart-face-idle-' + dk + ')';
    var gcol = lit ? P.accent : locked ? '#77736a' : '#e8dcc2';
    var rimW = { minor: 0.17, major: 0.2, keystone: 0.18, legendary: 0.16, hidden: 0.16 }[rar];
    var inner = scaleD(rar, R, h, 1 - rimW);

    out += '<g class="rm-body">';
    if (lit) out += '<circle class="rm-halo" r="' + f(R * (rar === 'legendary' ? 2.3 : 1.9)) + '" fill="url(#rart-halo-' + dk + ')"/>';
    out += '<circle class="rm-wave" r="' + f(R) + '" fill="none" stroke="' + P.pathLit + '" stroke-width="2" opacity="0"/>';

    /* ornaments behind the body */
    if (rar === 'legendary') {
      var rays = '';
      for (var i = 0; i < 24; i++) {
        var a = i * TAU / 24, len = R * (i % 2 ? 1.3 : 1.55), wa = i % 2 ? 0.07 : 0.1;
        rays += 'M' + f(Math.cos(a - wa) * R * 0.9) + ' ' + f(Math.sin(a - wa) * R * 0.9) + 'L' + f(Math.cos(a) * len) + ' ' + f(Math.sin(a) * len) + 'L' + f(Math.cos(a + wa) * R * 0.9) + ' ' + f(Math.sin(a + wa) * R * 0.9) + 'Z';
      }
      out += '<g class="rm-rays"' + (lit ? ' filter="url(#rart-glow)"' : '') + '><path d="' + rays + '" fill="' + rim + '" opacity="' + (locked ? 0.45 : lit ? 0.95 : 0.7) + '"/></g>';
      /* crown crest above the ring */
      var cy = -R * 1.02, cw = R * 0.62;
      out += '<path d="M' + f(-cw) + ' ' + f(cy + 2) + 'L' + f(-cw * 1.1) + ' ' + f(cy - R * 0.36) + 'L' + f(-cw * 0.45) + ' ' + f(cy - R * 0.12) + 'L0 ' + f(cy - R * 0.5) +
        'L' + f(cw * 0.45) + ' ' + f(cy - R * 0.12) + 'L' + f(cw * 1.1) + ' ' + f(cy - R * 0.36) + 'L' + f(cw) + ' ' + f(cy + 2) + 'Z" fill="' + rim + '" stroke="#2a1a06" stroke-width=".8"/>' +
        '<path d="' + dotsD([[-cw * 1.1, cy - R * 0.36, R * 0.06], [0, cy - R * 0.5, R * 0.07], [cw * 1.1, cy - R * 0.36, R * 0.06]]) + '" fill="' + (lit ? P.accent : locked ? '#5d6068' : P.glow) + '"/>';
    }
    if (rar === 'keystone') {
      var pr = '';
      for (i = 0; i < 4; i++) {
        var b = -PI / 2 + i * PI / 2, c = Math.cos(b), s = Math.sin(b), pc = -s, ps = c;
        pr += 'M' + f(c * R * 0.86 + pc * R * 0.2) + ' ' + f(s * R * 0.86 + ps * R * 0.2) + 'L' + f(c * R * 1.32) + ' ' + f(s * R * 1.32) + 'L' + f(c * R * 0.86 - pc * R * 0.2) + ' ' + f(s * R * 0.86 - ps * R * 0.2) + 'Z';
      }
      out += '<path d="' + pr + '" fill="' + rim + '" stroke="#000" stroke-opacity=".5" stroke-width=".8"/>';
    }

    /* body: drop shadow, metal, face */
    out += '<path d="' + body + '" transform="translate(0 ' + f(R * 0.09) + ')" fill="#000" opacity=".55"/>' +
      '<path d="' + body + '" fill="' + rim + '" stroke="#000" stroke-opacity=".6" stroke-width=".8"/>' +
      '<path d="' + inner + '" fill="' + face + '" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/>' +
      '<path d="' + scaleD(rar, R, h, 1 - rimW * 0.45) + '" fill="none" stroke="#fff" stroke-opacity="' + (locked ? 0.06 : 0.16) + '" stroke-width=".7"/>';

    if (rar === 'major') out += '<path d="' + scaleD(rar, R, h, 1 - rimW - 0.1) + '" fill="none" stroke="' + rim + '" stroke-width="1.3" opacity=".85"/>';
    if (rar === 'keystone') {
      var oo = ngon(8, R * (1 - rimW), PI / 8), ii = ngon(8, R * 0.52, PI / 8), fc = '';
      for (i = 0; i < 8; i++) fc += 'M' + P2(oo[i]) + 'L' + P2(ii[i]);
      out += '<path d="' + fc + poly(ii) + '" fill="none" stroke="#fff" stroke-opacity="' + (lit ? 0.22 : 0.1) + '" stroke-width=".8"/>';
    }
    if (rar === 'legendary') {
      var beads = [];
      for (i = 0; i < 20; i++) { var ba = i * TAU / 20; beads.push([Math.cos(ba) * R * 0.92, Math.sin(ba) * R * 0.92, R * 0.035]); }
      out += '<path d="' + dotsD(beads) + '" fill="#2a1a06" opacity=".7"/>' +
        '<circle r="' + f(R * 0.66) + '" fill="none" stroke="' + rim + '" stroke-width="1.2"/>';
    }
    if (rar === 'hidden') {
      var rr = rng(h ^ 0x5bd1), cr = '';
      for (i = 0; i < 3; i++) {
        var ca = rr() * TAU, x0 = Math.cos(ca) * R * 0.95, y0 = Math.sin(ca) * R * 0.95, dd = 'M' + f(x0) + ' ' + f(y0);
        for (var k = 0; k < 3; k++) { x0 *= 0.68; y0 *= 0.68; x0 += (rr() - 0.5) * R * 0.25; y0 += (rr() - 0.5) * R * 0.25; dd += 'L' + f(x0) + ' ' + f(y0); }
        cr += dd;
      }
      var runes = '';
      for (i = 0; i < 9; i++) {
        var ra = -PI / 2 + i * TAU / 9 + 0.35, rx = Math.cos(ra) * R * 0.9, ry = Math.sin(ra) * R * 0.9, t = Math.floor(rr() * 3);
        runes += 'M' + f(rx) + ' ' + f(ry - 2) + 'v4' + (t === 0 ? 'm0 -4l2 2' : t === 1 ? 'm-1.5 -1.5l3 1' : 'm0 -2l-2 2');
      }
      out += '<path d="' + cr + '" stroke="#000" stroke-opacity=".7" stroke-width="1.2" fill="none"/>' +
        '<path d="' + runes + '" stroke="' + (lit ? P.accent : '#b9b2d8') + '" stroke-opacity="' + (lit ? 0.9 : 0.45) + '" stroke-width=".8" fill="none"/>' +
        (lit ? '' : '<path d="' + inner + '" fill="url(#rart-veil)"/>');
    }
    if (st === 'maxed') out += '<path d="' + scaleD(rar, R, h, 1 - rimW - 0.05) + '" fill="none" stroke="' + P.accent + '" stroke-width="1.4" opacity=".9"/>';

    /* engraved glyph: dark recess offset, then the metal stroke */
    var gs = R * (rar === 'legendary' ? 0.95 : rar === 'keystone' ? 0.9 : 1.05);
    var g = o.glyph || 'rune';
    out += '<g transform="translate(.7 1)" opacity=".7">' + rartGlyph(g, gs, '#000') + '</g>' + rartGlyph(g, gs, gcol);

    /* specular sheen on the upper face */
    out += '<ellipse cx="' + f(-R * 0.18) + '" cy="' + f(-R * 0.46) + '" rx="' + f(R * 0.5) + '" ry="' + f(R * 0.2) + '" transform="rotate(-18)" fill="url(#rart-spec)" opacity="' + (locked ? 0.25 : 0.5) + '"/>';
    out += '</g>';

    /* breathing rim for available nodes */
    if (cls.indexOf('rm-avail') >= 0) out += '<path class="rm-avail-ring" d="' + scaleD(rar, R, h, 1.08) + '" fill="none" stroke="' + P.pathLit + '" stroke-width="2"/>';

    /* rank pips */
    var ranks = o.ranks | 0, rank = Math.max(0, Math.min(ranks, o.rank | 0));
    if (ranks > 1) {
      var pr2 = R * (rar === 'keystone' ? 1.16 : rar === 'legendary' ? 1.14 : 1.18) + 3, span = Math.min(PI * 0.9, ranks * 0.32), gap = 0.06;
      var on = '', off = '', a0 = PI / 2 + span / 2;
      for (i = 0; i < ranks; i++) {
        var s0 = a0 - (i + 1) * span / ranks + gap / 2, s1 = a0 - i * span / ranks - gap / 2;
        if (i < rank) on += arcD(pr2, s0, s1); else off += arcD(pr2, s0, s1);
      }
      out += '<g class="rm-pips">' + (off ? '<path d="' + off + '" stroke="#000" stroke-opacity=".55" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="' + off + '" stroke="#6a6658" stroke-width="2" fill="none" stroke-linecap="round"/>' : '') +
        (on ? '<path d="' + on + '" stroke="#000" stroke-opacity=".55" stroke-width="3.6" fill="none" stroke-linecap="round"/><path class="rm-pip-on" d="' + on + '" stroke="' + P.pathLit + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' : '') + '</g>';
    }
    if (sel) out += selRing(R, P);
    return out + '</g>';
  }
  function selRing(R, P) {
    var rr = R * 1.42 + 6;
    return '<circle class="rm-sel-glow" r="' + f(rr) + '" fill="none" stroke="' + P.pathLit + '" stroke-opacity=".25" stroke-width="5"/>' +
      '<circle class="rm-sel" r="' + f(rr) + '" fill="none" stroke="' + P.accent + '" stroke-width="1.6" stroke-dasharray="' + f(rr * 0.35) + ' ' + f(rr * 0.17) + '"/>';
  }

  /* ------------------------------------------------------------ paths */
  function rartPathD(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    var h = hashStr(f(x1) + ',' + f(y1) + ',' + f(x2) + ',' + f(y2)), sgn = h & 1 ? 1 : -1, off = L * (0.1 + ((h >> 3) % 10) / 100) * sgn;
    if (h & 2) { /* gentle S */
      return 'M' + f(x1) + ' ' + f(y1) + 'C' + f(x1 + dx * 0.35 + nx * off) + ' ' + f(y1 + dy * 0.35 + ny * off) + ' ' + f(x1 + dx * 0.65 - nx * off) + ' ' + f(y1 + dy * 0.65 - ny * off) + ' ' + f(x2) + ' ' + f(y2);
    }
    return 'M' + f(x1) + ' ' + f(y1) + 'Q' + f(x1 + dx * 0.5 + nx * off * 1.2) + ' ' + f(y1 + dy * 0.5 + ny * off * 1.2) + ' ' + f(x2) + ' ' + f(y2); /* arc */
  }
  function rartPath(x1, y1, x2, y2, opts) {
    opts = opts || {};
    var dk = disc(opts.disc), P = RART_THEME[dk].palette, d = rartPathD(x1, y1, x2, y2);
    if (opts.raw) return d;
    var extra = opts.id ? ' data-id="' + opts.id + '"' : '';
    if (!opts.lit) {
      return '<g class="rp rp-' + dk + '"' + extra + '><path d="' + d + '" stroke="#000" stroke-opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="' + d + '" stroke="' + P.path + '" stroke-width="2" fill="none" stroke-linecap="round"' + (opts.dashed ? ' stroke-dasharray="3 6"' : '') + '/></g>';
    }
    return '<g class="rp rp-lit rp-' + dk + '"' + extra + '><path d="' + d + '" stroke="' + P.glow + '" stroke-opacity=".18" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '<path d="' + d + '" stroke="#000" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="' + d + '" stroke="url(#rart-path-' + dk + ')" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '<path class="rp-flow" d="' + d + '" stroke="#fff" stroke-opacity=".8" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-dasharray="2 22"/></g>';
  }

  /* -------------------------------------------------------------- CSS */
  var rartCSS = [
    '.rart-land{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}',
    '.rart-land .rl{will-change:transform}',
    '.rm-body,.rm-sel,.rm-rays,.rm-wave,.rm-halo{transform-box:fill-box;transform-origin:center}',
    '.rm-avail-ring{animation:rm-breathe 2.8s ease-in-out infinite}',
    '@keyframes rm-breathe{0%,100%{opacity:.25}50%{opacity:.95}}',
    '.rm-sel{animation:rm-spin 16s linear infinite}',
    '@keyframes rm-spin{to{transform:rotate(360deg)}}',
    '.rm-acquired .rm-halo,.rm-maxed .rm-halo{animation:rm-halo 4.5s ease-in-out infinite}',
    '@keyframes rm-halo{0%,100%{opacity:.75}50%{opacity:1}}',
    '.rm-legendary.rm-acquired .rm-rays,.rm-legendary.rm-maxed .rm-rays{animation:rm-spin 90s linear infinite}',
    '.rm-locked{opacity:.78}',
    '.rm-undiscovered .rm-sheen{animation:rm-shimmer 5s ease-in-out infinite}',
    '@keyframes rm-shimmer{0%,100%{opacity:0}50%{opacity:.6}}',
    '.rp-lit .rp-flow{animation:rp-flow 1.4s linear infinite}',
    '@keyframes rp-flow{to{stroke-dashoffset:-48}}',
    '.rp{pointer-events:none}',
    /* unlock burst: add class rm-burst to the outer .rm for ~0.8s */
    '.rm-burst .rm-body{animation:rm-pop .75s cubic-bezier(.2,.9,.3,1.25) both}',
    '.rm-burst .rm-wave{animation:rm-wave .8s ease-out both}',
    '@keyframes rm-pop{0%{transform:scale(.72);filter:brightness(2.4)}55%{transform:scale(1.12)}100%{transform:scale(1);filter:none}}',
    '@keyframes rm-wave{0%{opacity:.95;transform:scale(1);stroke-width:3}100%{opacity:0;transform:scale(2.6);stroke-width:.5}}',
    /* legendary unlock sequence: add class rm-legend to the outer .rm for ~2.4s */
    '.rm-legend .rm-body{animation:rm-legend-body 2.2s cubic-bezier(.2,.8,.25,1) both}',
    '.rm-legend .rm-rays{animation:rm-legend-rays 2.2s cubic-bezier(.2,.8,.25,1) both}',
    '.rm-legend .rm-wave{animation:rm-wave 1.1s ease-out 3 both}',
    '@keyframes rm-legend-body{0%{transform:scale(.4);filter:brightness(3) saturate(.2);opacity:0}25%{opacity:1}45%{transform:scale(1.22);filter:brightness(2)}70%{transform:scale(.96)}100%{transform:scale(1);filter:none}}',
    '@keyframes rm-legend-rays{0%{transform:scale(.3) rotate(-60deg);opacity:0}50%{opacity:1}100%{transform:scale(1) rotate(0)}}',
    '@media (prefers-reduced-motion:reduce){.rm-avail-ring,.rm-sel,.rm-halo,.rm-rays,.rm-sheen,.rp-flow,.rm-burst .rm-body,.rm-burst .rm-wave,.rm-legend .rm-body,.rm-legend .rm-rays,.rm-legend .rm-wave{animation:none!important}' +
      '.rm-avail-ring{opacity:.7}.rm-undiscovered .rm-sheen{opacity:.3}}'
  ].join('\n');

  /* -------------------------------------------------------- self test */
  function rartSelfTest() {
    try {
      for (var i = 0; i < RART_GLYPHS.length; i++) {
        var g = rartGlyph(RART_GLYPHS[i], 24, '#fff');
        if (!g || g.length < 40 || g.indexOf('%') >= 0) return 'glyph failed: ' + RART_GLYPHS[i];
      }
      var rar = ['minor', 'major', 'keystone', 'legendary', 'hidden'], sts = ['locked', 'available', 'acquired', 'maxed', 'selected', 'undiscovered'];
      for (var d = 0; d < DISCS.length; d++) {
        for (var a = 0; a < rar.length; a++) for (var b = 0; b < sts.length; b++) {
          var m = rartMedallion({ rarity: rar[a], state: sts[b], disc: DISCS[d], glyph: RART_GLYPHS[(a * 7 + b) % RART_GLYPHS.length], ranks: 3, rank: 1 });
          if (typeof m !== 'string' || m.indexOf('<g') < 0 || m.indexOf('NaN') >= 0) return 'medallion failed: ' + [DISCS[d], rar[a], sts[b]].join('/');
        }
        var l = rartLandscape(DISCS[d], 1600, 1000, 11);
        if (l.indexOf('<svg') !== 0 || l.indexOf('NaN') >= 0) return 'landscape failed: ' + DISCS[d];
        if (rartPath(0, 0, 100, 40, { disc: DISCS[d], lit: true }).indexOf('NaN') >= 0) return 'path failed: ' + DISCS[d];
      }
      if (rartGlyph('no_such_glyph').indexOf('rg-rune') < 0) return 'fallback glyph failed';
    } catch (e) { return 'exception: ' + (e && e.message); }
    return null;
  }

  var root = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  root.RART_THEME = RART_THEME;
  root.RART_GLYPHS = RART_GLYPHS;
  root.rartLandscape = rartLandscape;
  root.rartDefs = rartDefs;
  root.rartMedallion = rartMedallion;
  root.rartGlyph = rartGlyph;
  root.rartPath = rartPath;
  root.rartPathD = rartPathD;
  root.rartCSS = rartCSS;
  root.rartSelfTest = rartSelfTest;
})();
