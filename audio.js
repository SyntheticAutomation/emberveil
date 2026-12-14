/* Emberveil: sound. Everything is synthesized live with the Web Audio API, so the
   game has no audio files: each effect is designed from oscillators, filtered
   noise and a generated hall reverb, and the music is composed on the fly from
   original motifs, with its own theme for the realm, the city, space and the
   wardrobe, shaded by season and time of day. */
const Sound = (() => {
  const KEY = 'emberveil.audio';
  const S = Object.assign({ master: .8, music: .55, sfx: .8, amb: .5, mute: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  let ctx = null, out, busMusic, busSfx, busAmb, verb, verbSend, noiseBuf, started = false;
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  /* ---------- graph ---------- */
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = .004; comp.release.value = .2;
    out = ctx.createGain(); out.connect(comp); comp.connect(ctx.destination);
    busMusic = ctx.createGain(); busSfx = ctx.createGain(); busAmb = ctx.createGain();
    for (const b of [busMusic, busSfx, busAmb]) b.connect(out);
    verb = ctx.createConvolver(); verb.buffer = impulse(3.2, 2.4); verbSend = ctx.createGain(); verbSend.gain.value = 1; verbSend.connect(verb); verb.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    levels(); return true;
  }
  function impulse(sec, decay) {
    const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < ctx.sampleRate * .012 ? i / (ctx.sampleRate * .012) : 1); } }
    return b;
  }
  function levels() {
    if (!ctx) return; const m = S.mute ? 0 : S.master, t = ctx.currentTime;
    out.gain.setTargetAtTime(m, t, .05); busMusic.gain.setTargetAtTime(S.music * .5, t, .3); busSfx.gain.setTargetAtTime(S.sfx, t, .05); busAmb.gain.setTargetAtTime(S.amb * .6, t, .3);
  }
  // browsers only allow audio after a gesture
  function unlock() { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); if (!started) { started = true; Music.start(); Amb.start(); } }
  addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true });

  /* ---------- voices ---------- */
  const now = () => ctx.currentTime;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function env(g, t, a, peak, d, sus = 0, rel = .1, hold = 0) {
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    if (sus > 0) { g.gain.setTargetAtTime(peak * sus, t + a, d / 3); g.gain.setTargetAtTime(0.0001, t + a + hold, rel / 3); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function osc(type, f, t, dur, peak, dest, o = {}) {
    const g = ctx.createGain(), s = ctx.createOscillator(); s.type = type; s.frequency.setValueAtTime(f, t);
    if (o.slide) s.frequency.exponentialRampToValueAtTime(o.slide, t + (o.slideT || dur));
    if (o.detune) s.detune.value = o.detune;
    let node = s;
    if (o.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.setValueAtTime(o.lp, t); if (o.lpTo) f2.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur); f2.Q.value = o.q || .7; s.connect(f2); node = f2; }
    node.connect(g); g.connect(dest || busSfx); if (o.verb) { const v = ctx.createGain(); v.gain.value = o.verb; g.connect(v); v.connect(verbSend); }
    if (o.pan !== undefined && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.disconnect(); g.connect(p); p.connect(dest || busSfx); }
    env(g, t, o.a ?? .005, peak, dur, o.sus || 0, o.rel || .1, o.hold || 0);
    s.start(t); s.stop(t + (o.a ?? .005) + dur + (o.hold || 0) + (o.rel || .1) + .05);
    return s;
  }
  function noise(t, dur, peak, o = {}) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = o.rate || 1;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + dur); f.Q.value = o.q ?? 1;
    const g = ctx.createGain(); src.connect(f); f.connect(g); g.connect(o.dest || busSfx);
    if (o.verb) { const v = ctx.createGain(); v.gain.value = o.verb; g.connect(v); v.connect(verbSend); }
    env(g, t, o.a ?? .003, peak, dur, o.sus || 0, o.rel || .1, o.hold || 0);
    src.start(t, Math.random()); src.stop(t + (o.a ?? .003) + dur + (o.hold || 0) + (o.rel || .1) + .05);
    return src;
  }
  // bell: inharmonic partials
  function bell(f, t, peak = .2, dur = 2.2, dest, verbAmt = .5) { for (const [r, a, d] of [[1, 1, 1], [2.76, .45, .6], [5.4, .25, .35], [8.93, .12, .22], [.5, .3, 1.2]]) osc('sine', f * r, t, dur * d, peak * a, dest, { verb: verbAmt }); }
  // plucked string (harp / lute)
  function pluck(f, t, peak = .12, dur = 1.4, dest, o = {}) {
    osc('triangle', f, t, dur, peak, dest, { lp: f * (o.bright || 6), lpTo: f * 1.2, verb: o.verb ?? .35, pan: o.pan });
    osc('sine', f * 2, t, dur * .4, peak * .35, dest, { verb: o.verb ?? .35, pan: o.pan });
  }
  // brass-like horn
  function horn(f, t, dur, peak = .12, dest, o = {}) {
    for (const dt of [-6, 6]) osc('sawtooth', f, t, dur, peak * .5, dest, { a: o.a ?? .06, sus: .8, hold: dur * .7, rel: o.rel ?? .25, lp: f * 2.2, lpTo: f * 4, q: 1.2, detune: dt, verb: o.verb ?? .45 });
  }
  function drum(t, peak = .5, f = 90, dest) { osc('sine', f * 1.8, t, .35, peak, dest, { slide: f * .6, slideT: .3, verb: .15 }); noise(t, .08, peak * .25, { f: 900, q: .7, dest }); }

  /* ---------- sound effects ---------- */
  const lastPlayed = {};
  const SFX = {
    click() { const t = now(); osc('triangle', 1650, t, .045, .07, null, { slide: 1100 }); noise(t, .02, .03, { f: 4200, q: 3 }); },
    tab() { const t = now(); osc('sine', 880, t, .09, .06, null, { slide: 1320, slideT: .05 }); osc('triangle', 1760, t + .03, .06, .025); },
    hover() { const t = now(); osc('sine', 2400, t, .03, .012); },
    open() { const t = now(); noise(t, .22, .05, { type: 'bandpass', f: 600, fTo: 2600, q: .8 }); osc('sine', 520, t + .02, .25, .05, null, { slide: 780, verb: .4 }); },
    close() { const t = now(); noise(t, .16, .04, { type: 'bandpass', f: 2200, fTo: 500, q: .8 }); },
    error() { const t = now(); osc('square', 180, t, .09, .05, null, { lp: 900 }); osc('square', 140, t + .1, .14, .05, null, { lp: 700 }); },
    coin() { const t = now(); for (const [k, f] of [[0, 1975], [.06, 2637]]) { osc('square', f, t + k, .18, .03, null, { lp: 6000, verb: .3 }); osc('sine', f * 2, t + k, .25, .02, null, { verb: .4 }); } },
    build() { const t = now(); for (let i = 0; i < 3; i++) { const k = t + i * .17; osc('sine', 160 + i * 12, k, .14, .32, null, { slide: 70 }); noise(k, .06, .22, { f: 1800 + i * 300, q: 2.5, verb: .2 }); } noise(t + .55, .5, .05, { f: 500, q: .6, verb: .3 }); },
    complete() { const t = now(); [0, 4, 7, 12].forEach((s, i) => bell(midi(72 + s), t + i * .09, .09, 2.4)); },
    train() { const t = now(); drum(t, .45, 70); drum(t + .18, .3, 70); horn(midi(55), t + .1, .45, .1); horn(midi(62), t + .48, .7, .1); },
    research() { const t = now(); [0, 7, 14, 16, 21].forEach((s, i) => bell(midi(79 + s), t + i * .07, .05, 1.6, null, .7)); noise(t, 1.2, .02, { f: 7000, q: .5, verb: .8 }); },
    levelup() { const t = now(); [0, 4, 7, 11, 14].forEach((s, i) => pluck(midi(67 + s), t + i * .06, .1, 1.6)); bell(midi(91), t + .35, .06, 2.5); },
    notify() { const t = now(); bell(midi(84), t, .05, 1.1); bell(midi(91), t + .08, .035, 1); },
    good() { const t = now(); pluck(midi(76), t, .09); pluck(midi(83), t + .08, .08); pluck(midi(88), t + .16, .07, 1.8); },
    bad() { const t = now(); horn(midi(45), t, .5, .12, null, { a: .02 }); horn(midi(44), t + .35, .8, .12, null, { a: .02 }); drum(t, .35, 55); },
    envoy() { const t = now(); horn(midi(60), t, .35, .11); horn(midi(67), t + .32, .35, .11); horn(midi(72), t + .64, .9, .12); },
    season() { const t = now(); [0, 5, 9, 14, 17].forEach((s, i) => pluck(midi(62 + s), t + i * .13, .08, 2.6, null, { verb: .7 })); },
    march() { const t = now(); for (let i = 0; i < 4; i++) drum(t + i * .22, i % 2 ? .25 : .4, 60); horn(midi(50), t + .2, .9, .08); },
    clash() { const t = now(); for (let i = 0; i < 6; i++) { const k = t + i * .07 + Math.random() * .05; noise(k, .09, .25, { f: 2500 + Math.random() * 2500, q: 6, verb: .3 }); osc('square', 900 + Math.random() * 1500, k, .07, .03, null, { lp: 5000 }); } drum(t, .5, 50); },
    victory() { const t = now(); drum(t, .5, 60); [[60, 0, .3], [64, .25, .3], [67, .5, .3], [72, .75, 1.4]].forEach(([n, k, d]) => horn(midi(n), t + k, d, .12)); bell(midi(84), t + .75, .06, 3); },
    defeat() { const t = now(); drum(t, .45, 45); [[57, 0, .6], [55, .55, .6], [52, 1.1, 1.6]].forEach(([n, k, d]) => horn(midi(n - 12), t + k, d, .12, null, { a: .1 })); },
    lament() { const t = now(); drum(t, .35, 50); [[58, 0, .42], [57, .45, .42], [56, .9, .42], [55, 1.35, 1.6]].forEach(([n, k, d], i) => horn(midi(n - 12), t + k, d, .13, null, { a: .03, slide: i === 3 ? midi(n - 12) * .94 : undefined })); },
    gift() { const t = now(); for (let i = 0; i < 8; i++) osc('sine', 1800 + Math.random() * 2200, t + i * .045, .4, .03, null, { verb: .7 }); },
    launch() { const t = now(); noise(t, 2.2, .18, { type: 'lowpass', f: 200, fTo: 2400, q: .5, a: .4, verb: .4 }); osc('sawtooth', 50, t, 2.2, .1, null, { slide: 160, lp: 400, a: .3 }); },
    warpIn() { const t = now(); osc('sawtooth', 60, t, 1.6, .12, null, { slide: 900, lp: 300, lpTo: 6000, a: .3, verb: .5 }); noise(t, 1.6, .2, { type: 'bandpass', f: 200, fTo: 5000, q: 1.5, a: .5, verb: .6 }); bell(midi(96), t + 1.4, .05, 2); },
    warpOut() { const t = now(); osc('sawtooth', 900, t, 1.1, .1, null, { slide: 55, lp: 5000, lpTo: 200, verb: .5 }); noise(t, 1.1, .16, { type: 'bandpass', f: 5000, fTo: 150, q: 1.5, verb: .5 }); drum(t + 1, .35, 40); },
    charge() { const t = now(); osc('square', 110, t, 2.5, .03, null, { slide: 440, lp: 900, a: .5 }); },
    chime() { const t = now(); bell(midi(88), t, .05, 1.4); },
    dress() { const t = now(); noise(t, .35, .07, { type: 'highpass', f: 2500, fTo: 6000, q: .5, a: .05 }); },
    camera() { const t = now(); noise(t, .05, .12, { f: 3000, q: 1 }); noise(t + .07, .08, .08, { f: 1800, q: 1 }); },
  };
  function play(name, opt = {}) {
    if (!ctx || S.mute || ctx.state !== 'running' || !SFX[name]) return;
    const t = performance.now(); if (lastPlayed[name] && t - lastPlayed[name] < (opt.gap ?? 60)) return; lastPlayed[name] = t;
    try { SFX[name](); } catch (e) { console.warn('sfx', name, e); }
  }

  /* ---------- generative music: a composer with a library of named tracks ----------
     Every track is a short piece in song form (intro, A, A, B, A, outro...). It has its own key,
     mode, tempo, metre, chord progression and band, and a seeded melody that repeats in the
     A sections so the tune can be recognised. Tracks are grouped by mood and shuffled;
     when one ends (or the mood changes) the next crossfades in. */
  const MODES = {
    ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], hijaz: [0, 1, 4, 5, 7, 8, 10],
  };
  // name | mood | root midi | mode | bpm | beats per bar | progression (scale degrees, 1-based) | pad | arp | lead | lead2 | bass | drums | form
  const TRACK_TABLE = `
The Ashen Reach|realm|50|dorian|72|4|1 6 4 5 1 3 4 5|strings|harp|flute|cello|cello|none|IAABAO
Lanterns on the Old Road|realm|52|aeolian|66|3|1 6 3 7 1 4 5 1|strings|dulcimer|flute|harp|sine|soft|IAABAO
Morning over Sunfields|realm|55|ionian|84|4|1 5 6 4 1 5 4 5|glass|harp|flute|bell|sine|soft|IABABO
The Wanderer's Hearth|realm|53|mixolydian|76|3|1 7 4 1 1 7 4 5|strings|dulcimer|cello|flute|cello|frame|IAABAO
Embers and Rain|realm|48|aeolian|60|4|1 4 6 5 1 4 3 5|choir|harp|cello|bell|cello|none|IAABBAO
Thornwold Ballad|realm|57|dorian|90|3|1 4 1 5 1 4 6 5|strings|harp|flute|dulcimer|sine|frame|IAABAO
Greywater Crossing|realm|50|mixolydian|80|4|1 7 1 4 1 7 5 1|glass|dulcimer|flute|horn|cello|soft|IABAO
The Long Furrow|realm|45|aeolian|68|4|1 7 6 7 1 4 5 5|strings|harp|horn|cello|cello|none|IAABAO
Cinder Steppe Song|realm|52|hijaz|86|4|1 2 1 7 1 2 4 1|strings|dulcimer|flute|cello|sine|frame|IAABAO
Gilded Vale|realm|55|lydian|74|4|1 2 1 5 1 2 6 5|glass|harp|bell|flute|sine|none|IABAO
Drums at the March|war|45|aeolian|100|4|1 6 7 1 1 6 4 5|strings|none|horn|cello|cello|taiko|IAABAO
Banners of the Host|war|47|dorian|112|4|1 7 6 7 1 4 5 1|choir|dulcimer|horn|flute|cello|march|IABABO
Iron and Ember|war|43|harmonic|96|4|1 6 4 5 1 6 2 5|strings|harp|cello|horn|cello|taiko|IAABAO
The Burning Gate|war|45|phrygian|104|3|1 2 1 7 1 2 3 2|choir|none|horn|cello|cello|taiko|IAABAO
Riders of the Cinder Plain|war|50|aeolian|120|4|1 7 6 5 1 7 6 7|strings|dulcimer|horn|flute|cello|march|IABABO
Shieldwall|war|41|dorian|92|4|1 1 7 7 6 6 7 5|choir|none|cello|horn|cello|taiko|IAABAO
${CN()} Market|city|55|ionian|96|4|1 4 5 1 6 4 5 1|glass|dulcimer|flute|harp|sine|frame|IAABAO
The Baker's Lane|city|57|mixolydian|104|3|1 4 1 7 1 4 5 1|strings|harp|flute|dulcimer|sine|frame|IABABO
Fountain Square|city|53|lydian|88|4|1 2 3 2 1 2 6 5|glass|harp|bell|flute|sine|soft|IAABAO
Guildhall Dance|city|50|dorian|116|3|1 7 1 4 1 7 4 5|strings|dulcimer|flute|harp|cello|frame|IABABO
Stonecutters' Work Song|city|48|mixolydian|92|4|1 7 4 1 1 7 5 1|strings|dulcimer|horn|flute|cello|frame|IAABAO
Ember Nocturne|night|50|aeolian|54|4|1 6 3 7 1 6 4 5|choir|harp|bell|flute|sine|none|IAABAO
Moon over Mistmere|night|52|dorian|50|3|1 4 1 6 1 4 2 5|glass|harp|flute|bell|sine|none|IABAO
The Watch Fires|night|45|aeolian|58|4|1 7 6 4 1 7 6 5|strings|none|cello|bell|cello|none|IAABAO
Owl and Lantern|night|55|lydian|56|4|1 2 1 7 6 2 1 5|glass|kalimba|bell|flute|sine|none|IABAO
Sleepers of Duskwood|night|48|phrygian|52|3|1 2 1 7 1 2 6 5|choir|harp|flute|cello|sine|none|IAABAO
Between the Stars|space|48|lydian|56|4|1 2 1 5 1 2 6 5|glass|kalimba|bell|choir|sine|none|IAABAO
Orbital Hymn|space|46|ionian|52|4|1 5 6 4 1 5 2 5|choir|none|bell|flute|sine|none|IABAO
Nebula Drift|space|50|dorian|60|3|1 4 2 5 1 4 6 5|glass|kalimba|flute|bell|sine|none|IAABAO
The Black Between|space|44|aeolian|50|4|1 6 7 5 1 6 4 5|choir|none|cello|bell|sine|none|IABAO
Comet Lullaby|space|53|lydian|64|3|1 2 3 2 1 2 5 1|glass|kalimba|bell|flute|sine|none|IAABAO
Captain's Quarters|quarters|53|mixolydian|64|4|1 7 4 1 6 7 5 1|glass|harp|bell|flute|sine|none|IAABAO
Mirror and Candle|quarters|55|ionian|70|3|1 6 4 5 1 6 2 5|strings|kalimba|flute|bell|sine|none|IABAO
The Tailor's Waltz|quarters|57|dorian|84|3|1 4 1 5 1 4 6 5|strings|harp|flute|dulcimer|sine|soft|IABABO
Hall of Heroes|heroes|50|dorian|76|4|1 6 7 5 1 6 4 5|choir|harp|horn|flute|cello|frame|IAABAO
The Shieldbearer's Vow|heroes|48|aeolian|70|4|1 7 6 7 1 4 5 1|strings|harp|cello|horn|cello|soft|IAABAO
Road to the Summit|heroes|52|mixolydian|80|3|1 7 4 1 1 7 5 1|choir|dulcimer|flute|horn|cello|frame|IABABO
Songs of the Fallen|heroes|45|aeolian|60|4|1 4 6 5 1 4 7 1|choir|harp|cello|bell|cello|none|IAABAO
The Clash|battle|45|phrygian|124|4|1 2 7 1 1 2 3 2|strings|none|horn|cello|cello|taiko|IABABO
Steel on Steel|battle|43|harmonic|132|4|1 6 5 1 1 6 4 5|choir|dulcimer|horn|cello|cello|march|IABABO`;
  const TRACKS = TRACK_TABLE.trim().split('\n').map((l, i) => {
    const [name, mood, root, mode, bpm, beats, prog, pad, arp, lead, lead2, bass, drums, form] = l.split('|');
    return { id: i, name, mood, root: +root, scale: MODES[mode], mode, bpm: +bpm, beats: +beats, prog: prog.split(' ').map(n => +n - 1), pad, arp, lead, lead2, bass, drums, form, seed: 1013 * (i + 7) };
  });
  const MOOD_NAME = { realm: 'The Realm', war: 'War', city: '' + CN() + '', night: 'Night', space: 'The Stars', quarters: "Captain's Quarters", heroes: 'Hall of Heroes', battle: 'Battle' };
  const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ----- instruments -----
  function vib(src, f, t, dur, depth = .006, rate = 5.2) { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * depth, t + Math.min(.4, dur * .5)); l.connect(g); g.connect(src.frequency); l.start(t); l.stop(t + dur + .6); }
  const INST = {
    harp: (f, t, d, v, dest, pan) => pluck(f, t, .065 * v, Math.max(1.2, d * 1.4), dest, { verb: .5, pan }),
    dulcimer: (f, t, d, v, dest, pan) => { pluck(f, t, .05 * v, .9, dest, { bright: 12, verb: .35, pan }); osc('triangle', f * 1.004, t, .7, .02 * v, dest, { lp: f * 8, verb: .3, pan }); },
    kalimba: (f, t, d, v, dest, pan) => { osc('sine', f, t, 1.1, .06 * v, dest, { verb: .55, pan }); osc('sine', f * 4.01, t, .18, .015 * v, dest, { verb: .5, pan }); },
    bell: (f, t, d, v, dest) => bell(f, t, .032 * v, 2.4, dest, .8),
    flute: (f, t, d, v, dest, pan) => { const s = osc('sine', f, t, d, .055 * v, dest, { a: .07, sus: .85, hold: d * .8, rel: .25, verb: .5, pan }); vib(s, f, t, d); osc('triangle', f * 2, t, d, .008 * v, dest, { a: .1, sus: .8, hold: d * .7, rel: .2, verb: .4 }); noise(t, .1, .012 * v, { f: f * 2, q: 4, dest }); },
    horn: (f, t, d, v, dest) => horn(f / 2, t, Math.max(.3, d * .9), .05 * v, dest),
    cello: (f, t, d, v, dest, pan) => { const s = osc('sawtooth', f / 2, t, d, .035 * v, dest, { a: .12, sus: .85, hold: d * .85, rel: .3, lp: f * 1.4, q: .9, verb: .45, pan }); vib(s, f / 2, t, d, .005, 4.6); },
    choir: (f, t, d, v, dest) => { for (const dt of [-8, 8]) osc('sawtooth', f, t, d, .018 * v, dest, { a: .25, sus: .9, hold: d * .85, rel: .5, lp: 1100, q: 2.5, detune: dt, verb: .7 }); },
  };
  const PADS = {
    strings: { type: 'sawtooth', lp: 750, a: 1.6, lvl: 1 }, choir: { type: 'sawtooth', lp: 1150, a: 2.2, lvl: .8, q: 2.2 },
    glass: { type: 'triangle', lp: 3200, a: 1.2, lvl: 1.4 }, organ: { type: 'sine', lp: 4000, a: .6, lvl: 1.6 },
  };

  const Music = (() => {
    let mood = 'realm', track = null, gain = null, next = 0, step = 0, bar = 0, padNodes = [], timer = 0, wantMood = null, fadeAt = 0, history = [], skipReq = false;
    const deg = (T, d, oct = 0) => { const n = T.scale.length, o = Math.floor(d / n); return T.root + T.scale[((d % n) + n) % n] + 12 * (o + oct); };
    const chordFor = (T, sec, i) => { const d = T.prog[((sec === 'B' ? 4 : 0) + i) % T.prog.length]; return [d, d + 2, d + 4]; };
    const chordOf = (T, b) => chordFor(T, T.form[Math.floor(b / 4)] || 'O', b % 4);
    const barsOf = T => T.form.length * 4;
    // melodies: one per section letter, so every A sounds the same and B contrasts
    const melCache = new Map();
    function melody(T, sec, phraseIdx) {
      const key = `${T.id}|${sec}|${phraseIdx}`; if (melCache.has(key)) return melCache.get(key);
      const R = rngOf(T.seed + sec.charCodeAt(0) * 97 + phraseIdx * 13), spb = T.beats * 2, notes = [];
      const rhythms = T.beats === 3 ? [[2, 1, 1, 2], [3, 1, 2], [1, 1, 2, 2], [2, 2, 2], [4, 2]] : [[2, 2, 1, 1, 2], [3, 1, 2, 2], [2, 1, 1, 4], [1, 1, 2, 2, 2], [4, 2, 2], [2, 2, 4]];
      let cur = 2 + Math.floor(R() * 3);
      for (let b = 0; b < 2; b++) {
        const barN = phraseIdx * 2 + b, ch = chordFor(T, sec, barN % 4), rh = rhythms[Math.floor(R() * rhythms.length)]; let pos = 0;
        rh.forEach((len, i) => {
          if (pos >= spb) return; len = Math.min(len, spb - pos);
          if (i === 0) { const tgt = ch.map(c => c + 7).reduce((a, c) => Math.abs(c - cur) < Math.abs(a - cur) ? c : a); cur = tgt; }
          else { const mv = [-2, -1, -1, 1, 1, 2, 0, 3, -3][Math.floor(R() * 9)]; cur = Math.max(3, Math.min(13, cur + mv)); }
          const last = b === 1 && i === rh.length - 1;
          if (last && phraseIdx % 2 === 1) cur = 7;    // cadence home on the tonic
          notes.push({ at: b * spb + pos, len, d: cur, rest: !last && R() < .1 });
          pos += len;
        });
      }
      melCache.set(key, notes); return notes;
    }
    function pad(T, chord, t, dur) {
      for (const p of padNodes) try { p.g.gain.setTargetAtTime(0.0001, t, .7); p.s.stop(t + 4); } catch (e) { }
      padNodes = []; const P = PADS[T.pad] || PADS.strings;
      for (const d of chord) for (const dt of [-7, 7]) {
        const s = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        s.type = P.type; s.frequency.value = midi(deg(T, d, 0)); s.detune.value = dt; f.type = 'lowpass'; f.frequency.value = P.lp; f.Q.value = P.q || .5;
        s.connect(f); f.connect(g); g.connect(gain); const v = ctx.createGain(); v.gain.value = .6; g.connect(v); v.connect(verbSend);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.06 * P.lvl / chord.length, t + P.a); s.start(t); padNodes.push({ s, g });
      }
    }
    function bass(T, d, t, len, v) {
      const f = midi(deg(T, d, -1));
      if (T.bass === 'cello') INST.cello(f * 2, t, len, .8 * v, gain, 0);
      else if (T.bass === 'sine') { osc('sine', f, t, len, .08 * v, gain, { a: .02, sus: .8, hold: len * .7, rel: .2 }); }
    }
    function drums(T, s, t, v) {
      const spb = T.beats * 2, b = s % spb;
      if (T.drums === 'taiko') { if (b === 0) drum(t, .3 * v, 46, gain); if (b === spb / 2) drum(t, .2 * v, 52, gain); if (b === spb - 1) drum(t, .14 * v, 60, gain); }
      else if (T.drums === 'march') { if (b % 4 === 0) drum(t, .22 * v, 58, gain); noise(t, .05, (b % 2 ? .018 : .04) * v, { f: 2600, q: 1.2, dest: gain }); }
      else if (T.drums === 'frame') { if (b === 0) drum(t, .16 * v, 110, gain); if (b === 3 || (T.beats === 4 && b === 6)) noise(t, .06, .05 * v, { f: 1600, q: 1.5, dest: gain }); if (b % 2) noise(t, .025, .012 * v, { type: 'highpass', f: 6500, dest: gain }); }
      else if (T.drums === 'soft') { if (b === 0) drum(t, .12 * v, 70, gain); if (b % 2) noise(t, .02, .01 * v, { type: 'highpass', f: 7000, dest: gain }); }
    }
    function pick(m) {
      const pool = TRACKS.filter(x => x.mood === m); if (!pool.length) return TRACKS[0];
      const fresh = pool.filter(x => !history.slice(-Math.min(pool.length - 1, 4)).includes(x.id));
      const T = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
      history.push(T.id); if (history.length > 20) history.shift(); return T;
    }
    function begin(T, at) { track = T; step = 0; bar = 0; next = at; if (Sound._onTrack) try { Sound._onTrack(T); } catch (e) { } }
    function schedule() {
      if (!ctx || ctx.state !== 'running') return;
      if (!track) begin(pick(mood), ctx.currentTime + .1);
      const T = track, spb = T.beats * 2, beat = 60 / T.bpm, ahead = ctx.currentTime + .3;
      if (next < ctx.currentTime) next = ctx.currentTime + .05;
      while (next < ahead) {
        const t = next, s = step % spb;
        // end of piece, a skip, or a mood change: fade, breathe, and move on at a bar line
        if (s === 0 && (bar >= barsOf(T) || skipReq || (wantMood && wantMood !== mood))) {
          if (wantMood) { mood = wantMood; wantMood = null; } skipReq = false;
          gain.gain.setTargetAtTime(.0001, t, .5); const nt = pick(mood), gap = 1.8;
          setTimeout(() => { if (gain) gain.gain.setTargetAtTime(1, ctx.currentTime, .6); }, gap * 1000);
          begin(nt, t + gap); return;
        }
        const sec = T.form[Math.floor(bar / 4)] || 'O', inBar = bar % 4, chord = chordOf(T, bar);
        const lvl = { I: .55, A: .9, B: 1, O: .6 }[sec] || .8;
        if (s === 0) { pad(T, chord, t, beat * T.beats); bass(T, chord[0], t, beat * (T.beats === 3 ? 3 : 2), lvl); }
        if (s === spb / 2 && T.beats === 4) bass(T, chord[2] - 7, t, beat * 2, lvl * .8);
        // arpeggio
        if (T.arp !== 'none' && sec !== 'O') { const pat = sec === 'B' ? [0, 1, 2, 1, 3, 2, 1, 2] : [0, 2, 1, 2, 0, 2, 1, 2]; if (sec !== 'I' || s % 2 === 0) { const d = chord[pat[s % pat.length] % 3] + (pat[s % pat.length] === 3 ? 7 : 0); INST[T.arp](midi(deg(T, d, 1)), t, beat * .5, lvl * .75, gain, Math.sin(step * 1.3) * .45); } }
        // lead melody (A/B), counter-melody in B
        if (sec === 'A' || sec === 'B' || (sec === 'O' && inBar < 2)) {
          const phrase = Math.floor(inBar / 2), notes = melody(T, sec === 'O' ? 'A' : sec, phrase), pos = (inBar % 2) * spb + s;
          for (const n of notes) if (n.at === pos && !n.rest) { const f = midi(deg(T, n.d, 1)); INST[T.lead](f, t, n.len * beat * .5, lvl, gain, -.15); if (sec === 'B' && T.lead2 !== 'none' && n.len >= 2) INST[T.lead2](midi(deg(T, n.d - 2, 1)), t + beat * .5, n.len * beat * .5, lvl * .55, gain, .25); }
        }
        if (T.drums !== 'none' && sec !== 'I' && sec !== 'O') drums(T, step, t, lvl);
        next += beat / 2; step++; if (step % spb === 0) bar++;
      }
    }
    return {
      start() { gain = ctx.createGain(); gain.gain.value = 1; gain.connect(busMusic); timer = setInterval(schedule, 90); },
      set(m) { if (!MOOD_NAME[m]) return; if (m === mood && !wantMood) return; wantMood = m; },
      skip() { skipReq = true; },
      get theme() { return wantMood || mood; },
      get track() { return track; },
      progress() { return track ? Math.min(1, bar / barsOf(track)) : 0; },
    };
  })();

  /* ---------- ambience: wind, rain, crowd, ship hum ---------- */
  const Amb = (() => {
    const layers = {};
    function layer(name, make) { const g = ctx.createGain(); g.gain.value = 0; g.connect(busAmb); make(g); layers[name] = g; }
    return {
      start() {
        layer('wind', g => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = 220; lfo.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(g); s.start(); lfo.start(); });
        layer('rain', g => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = .9; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800; s.connect(f); f.connect(g); s.start(); });
        layer('crowd', g => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = .5; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2.5; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .31; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency); s.connect(f); f.connect(g); s.start(); lfo.start(); });
        layer('hum', g => { for (const [f, a] of [[55, 1], [110.5, .4], [165, .15]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = f; og.gain.value = a; o.connect(og); og.connect(g); o.start(); } });
        layer('void', g => { for (const [f, a] of [[41.2, 1], [61.7, .5], [82.4, .25]]) { const o = ctx.createOscillator(), og = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; og.gain.value = a; l.frequency.value = .07 + f / 2000; lg.gain.value = a * .5; l.connect(lg); lg.connect(og.gain); o.connect(og); og.connect(g); o.start(); l.start(); } });
        setInterval(update, 1000); update();
      },
    };
    function update() {
      if (!ctx) return;
      const t = ctx.currentTime, inCity = typeof UI !== 'undefined' && UI.inCity, inSpace = typeof UI !== 'undefined' && UI.inSpace, wardrobe = window.Avatar && Avatar.active;
      const wx = typeof G !== 'undefined' && G ? G.weather.type : 'clear';
      const want = { wind: wardrobe || inSpace ? 0 : (wx === 'storm' ? .5 : wx === 'snow' ? .32 : .14), rain: !wardrobe && !inSpace && (wx === 'rain' || wx === 'storm') ? (wx === 'storm' ? .22 : .13) : 0, crowd: inCity && !wardrobe ? .05 : 0, hum: inSpace ? .05 : wardrobe ? .015 : 0 };
      // the Commander Studio: each act of a journey has its own soundscape
      const scene = document.querySelector('.cstudio') ? window.CS_SCENE : null;
      if (scene) {
        want.crowd = 0; want.hum = 0; want.wind = { snow: .3, wind: .26, dust: .22, rain: .12, storm: .3, leaves: .08, mist: .06 }[scene] || 0; want.rain = scene === 'rain' ? .16 : 0; want.void = scene === 'stars' ? .16 : 0;
        if (scene === 'embers' || scene === 'smoke') for (let i = 0; i < 9; i++) noise(t + Math.random(), .012 + Math.random() * .03, .03 + Math.random() * .05, { f: 1500 + Math.random() * 3500, q: 1.5, dest: busAmb });
        if ((scene === 'mist' || scene === 'leaves' || scene === 'pollen') && Math.random() < .55) { const f0 = 2600 + Math.random() * 1600, at = t + Math.random() * .8; for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { const s = osc('sine', f0, at + i * .11, .08, .02, busAmb); s.frequency.setValueAtTime(f0, at + i * .11); s.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * .3), at + i * .11 + .07); } }
      } else want.void = 0;
      for (const k in want) layers[k] && layers[k].gain.setTargetAtTime(want[k], t, 1.2);
      // pick the music for where the player is
      let th = 'realm';
      const heroes = document.querySelector('#modal:not(.hidden) .journey, .cstudio:not(.hidden)');
      if (wardrobe) th = 'quarters'; else if (heroes) th = 'heroes'; else if (inSpace) th = 'space'; else if (inCity) th = 'city';
      else if (typeof G !== 'undefined' && G) { const threat = (G.marches || []).some(m => m.owner !== 'you' && m.tId === 'you') || (G.kingdoms || []).some(k => k.stance === 'war'); const h = typeof hour === 'function' ? hour() : 12; const close = (G.marches || []).some(m => m.owner !== 'you' && m.tId === 'you' && typeof marchETA === 'function' && marchETA(m) < 25); th = close ? 'battle' : threat ? 'war' : (h < 5.5 || h > 20.5) ? 'night' : 'realm'; }
      Music.set(th);
    }
  })();

  /* ---------- hooks into the game ---------- */
  function hook() {
    const wrap = (name, fn) => { const orig = window[name]; if (typeof orig !== 'function') return; window[name] = function (...a) { const r = orig.apply(this, a); try { fn(r, a); } catch (e) { } return r; }; };
    wrap('startBuild', r => play(r ? 'error' : 'build'));
    wrap('startTrain', r => play(r ? 'error' : 'train'));
    wrap('startResearch', r => play(r ? 'error' : 'research'));
    wrap('startShip', r => play(r ? 'error' : 'build'));
    wrap('sendShips', r => play(r ? 'error' : 'launch'));
    wrap('openModal', () => play('open'));
    wrap('closeModal', () => play('close', { gap: 200 }));
    wrap('setTab', () => play('tab'));
    wrap('notify', (r, [msg, kind]) => {
      const m = String(msg);
      if (/reached level|rose to level/.test(m)) return play('levelup');
      if (/have joined|completed|complete\b|research/i.test(m) && kind !== 'bad') return play('complete');
      if (/envoy from/i.test(m)) return play('envoy');
      if (/gift/i.test(m)) return play('gift');
      if (/launched/i.test(m)) return play('launch');
      if (/starmetal|tribute|Trade complete|returned with/i.test(m)) return play('coin');
      if (kind === 'season') return play('season');
      if (/marches on|massing troops|declares war|War declared/i.test(m)) return play('bad');
      if (kind === 'bad') return play('error');
      if (kind === 'good') return play('good');
      play('notify');
    });
    if (typeof UI !== 'undefined') { const prev = UI.onReport; UI.onReport = rep => { if (prev) prev(rep); play('clash'); setTimeout(() => play(rep.win ? 'victory' : 'defeat'), 650); }; }
    document.addEventListener('click', e => { const b = e.target.closest('button, .btn, .chip, [data-act]'); if (b && !b.disabled && !b.closest('.tabs')) play('click', { gap: 30 }); }, true);
  }
  // hook after the classic scripts have defined their functions
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);

  return {
    play, unlock,
    get settings() { return { ...S }; },
    set(k, v) { S[k] = v; save(); levels(); },
    music: t => Music.set(t),
    skip: () => Music.skip(),
    get theme() { return Music.theme; },
    get track() { return Music.track; },
    get progress() { return Music.progress(); },
    tracks: () => TRACKS.map(t => ({ name: t.name, mood: t.mood, moodName: MOOD_NAME[t.mood], key: t.mode })),
    moodName: m => MOOD_NAME[m],
    get ready() { return !!ctx && ctx.state === 'running'; },
  };
})();
window.Sound = Sound;
