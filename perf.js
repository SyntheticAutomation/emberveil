/* Emberveil: render quality and frame pacing.
   Every renderer (2D realm map, 3D city, star map, wardrobe) asks Perf for its
   pixel ratio. In Auto mode Perf watches frame times and lowers or raises the
   render resolution so the game stays responsive on any screen. */
const Perf = (() => {
  const KEY = 'emberveil.quality';
  const PRESETS = {
    auto:   { name: 'Auto', cap: 1.5, shadows: 2048, bloom: true, adaptive: true },
    high:   { name: 'High', cap: 2, shadows: 2048, bloom: true, adaptive: false },
    medium: { name: 'Balanced', cap: 1.1, shadows: 1024, bloom: true, adaptive: false },
    low:    { name: 'Performance', cap: .8, shadows: 0, bloom: false, adaptive: false },
  };
  let mode = localStorage.getItem(KEY) || 'auto'; if (!PRESETS[mode]) mode = 'auto';
  let scale = 1, acc = 0, n = 0, calm = 0, fpsShown = 0, lastT = performance.now();
  const listeners = new Set();
  const api = {
    PRESETS,
    get mode() { return mode; },
    get preset() { return PRESETS[mode]; },
    get scale() { return scale; },
    get fps() { return fpsShown; },
    // pixel ratio a renderer should use right now
    ratio() { return Math.max(.5, Math.min(PRESETS[mode].cap, devicePixelRatio || 1) * scale); },
    // the 2D realm map is cheap to draw, so it never drops below 90% of full sharpness
    ratio2d() { const full = Math.min(PRESETS[mode].cap, devicePixelRatio || 1); return Math.max(full * .9, api.ratio()); },
    // a new view starts at full sharpness and adapts from there
    reset() { if (scale !== 1) { scale = 1; acc = 0; n = 0; listeners.forEach(f => f()); } },
    set(m) { if (!PRESETS[m]) return; mode = m; scale = 1; localStorage.setItem(KEY, m); listeners.forEach(f => f()); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    // call once per rendered frame from the active renderer's loop
    frame() {
      const now = performance.now(), dt = now - lastT; lastT = now;
      if (dt > 250 || document.hidden) return; // tab switch or stall: ignore
      acc += dt; n++;
      if (acc < 1000) return;
      const avg = acc / n; fpsShown = Math.round(1000 / avg); acc = 0; n = 0;
      if (!PRESETS[mode].adaptive) return;
      const old = scale;
      // lower resolution only when clearly struggling (< ~33 fps); raise it again once frames are
      // comfortably smooth. 60 Hz screens cap frames at ~16.7 ms, so "smooth" must allow that.
      if (avg > 30) { scale = Math.max(.6, scale - (avg > 45 ? .2 : .1)); calm = 0; }
      else if (avg < 21) { if (++calm >= 2 && scale < 1) { scale = Math.min(1, scale + .15); calm = 0; } }
      else calm = 0;
      if (Math.abs(old - scale) > .001) listeners.forEach(f => f());
    },
    // apply the current ratio to a three.js renderer (and its composer) when it changed
    apply(renderer, composer, w = innerWidth, h = innerHeight) {
      const r = api.ratio();
      if (Math.abs(renderer.getPixelRatio() - r) > .01) { renderer.setPixelRatio(r); renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio && composer.setPixelRatio(r); composer.setSize(w, h); } }
    },
  };
  return api;
})();
window.Perf = Perf;
