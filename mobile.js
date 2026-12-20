'use strict';
/* =====================================================================
   EMBERVEIL — phones
   On a small or touch screen (body.mobile) the side panel becomes a
   bottom sheet: its tab row is the bottom bar, a tab opens the sheet and
   the open tab (or the grip, or a tap on the map) closes it. Two fingers
   pinch to zoom on the realm map, in the city and on the star map; a
   double tap stands in for a double click. Layout lives in style.css.
   ===================================================================== */
const Mobile = (() => {
  const mq = matchMedia('(max-width: 760px), (max-height: 520px) and (pointer: coarse)');
  const coarse = matchMedia('(pointer: coarse)');
  const body = () => document.body;
  const api = {
    get on() { return !!(document.body && document.body.classList.contains('mobile')); },
    get open() { return !!(document.body && document.body.classList.contains('sheet')); },
    slop: () => coarse.matches ? 10 : 4,   // how far a finger may wander and still count as a tap
    openSheet() { if (api.on) { body().classList.add('sheet'); fit(); } },
    closeSheet() { if (api.on) { body().classList.remove('sheet'); fit(); } },
    toggle() { api.open ? api.closeSheet() : api.openSheet(); },
    apply,
    // instructions written for a mouse and keyboard, said for a touch screen
    words(h) {
      return String(h)
        .replace(/Drag to pan, scroll to zoom, <b>H<\/b> to fly home/g, 'Drag to pan, pinch to zoom, <b>⌂</b> to fly home')
        .replace(/Drag to pan · right-drag or <b>Q\/E<\/b> to turn · scroll to zoom · click a building to inspect · <b>B<\/b> edits the layout\./g, 'Drag to pan · twist two fingers to turn · pinch to zoom · tap a building to inspect.')
        .replace(/<b>R<\/b> rotates · <b>arrows<\/b> nudge · <b>Del<\/b> removes decor · <b>Ctrl\+Z<\/b> undoes\./g, '<b>Rotate</b>, <b>Remove</b> and <b>Undo</b> are in the bar.')
        .replace(/<b>R<\/b> rotates, <b>Esc<\/b> or right-click cancels\./g, '<b>Rotate</b> turns it.')
        .replace(/<b>R<\/b> rotates, <b>Ctrl\+Z<\/b> undoes\./g, '<b>Rotate</b> and <b>Undo</b> are in the bar.')
        .replace(/Press <b>H<\/b> to fly home/g, 'Tap <b>⌂</b> to fly home')
        .replace(/ \(or <b>[A-Z]<\/b>\)/g, '')
        .replace(/Left-drag to turn, right-drag to pan, scroll to zoom/g, 'Drag to turn, pinch to zoom')
        .replace(/scroll to zoom/g, 'pinch to zoom').replace(/Scroll to zoom/g, 'Pinch to zoom')
        .replace(/double-click/g, 'double-tap').replace(/Double-click/g, 'Double-tap')
        .replace(/\bhover\b/g, 'tap').replace(/\bHover\b/g, 'Tap')
        .replace(/\bclick/g, 'tap').replace(/\bClick/g, 'Tap');
    },
  };
  // the collapsed sheet's height, for the cards that sit above it
  function fit() { const p = document.getElementById('panel'); if (!p || !api.on) return; requestAnimationFrame(() => { const t = p.querySelector('.tabs'); const h = (t ? t.offsetHeight : 52) + (parseFloat(getComputedStyle(p).paddingBottom) || 0); body().style.setProperty('--sheet', Math.round(h) + 'px'); }); }
  function apply() {
    const b = body(); if (!b) return;
    const on = mq.matches; b.classList.toggle('mobile', on); b.classList.toggle('land', on && innerWidth > innerHeight);
    if (!on) b.classList.remove('sheet');
    fit();
  }
  function init() {
    const p = document.getElementById('panel'); if (!p) return setTimeout(init, 100);
    if (!document.getElementById('sheetGrip')) { const g = document.createElement('div'); g.id = 'sheetGrip'; g.title = 'Close'; p.insertBefore(g, p.firstChild); g.addEventListener('click', () => api.closeSheet()); }
    // a tab opens the sheet; the open tab closes it
    p.querySelector('.tabs').addEventListener('click', e => {
      const b = e.target.closest('button[data-tab]'); if (!b || !api.on) return;
      if (api.open && b.dataset.tab === UI.tab) { e.stopImmediatePropagation(); api.closeSheet(); return; }
      api.openSheet();
    }, true);
    // a swipe down on the grip closes the sheet
    let sy = null; p.addEventListener('touchstart', e => { sy = e.target.id === 'sheetGrip' ? e.touches[0].clientY : null; }, { passive: true });
    p.addEventListener('touchend', e => { if (sy != null && e.changedTouches[0].clientY - sy > 40) api.closeSheet(); sy = null; }, { passive: true });
    // the lens menu folds to the lens in use; tap it to unfold
    document.addEventListener('click', e => {
      const b = e.target.closest('#lensbar button[data-w="lens"]'); if (!b || !api.on) return;
      const bar = b.parentElement; if (!bar.classList.contains('open')) { e.stopImmediatePropagation(); e.preventDefault(); bar.classList.add('open'); return; }
      setTimeout(() => bar.classList.remove('open'), 0);
    }, true);
    // fly home: the H key, as a button on the map
    const home = () => { const bar = document.getElementById('lensbar'); if (!bar) return setTimeout(home, 300); if (document.getElementById('homeBtn')) return; const b = document.createElement('button'); b.id = 'homeBtn'; b.title = 'Fly home'; b.innerHTML = '<span>⌂</span>'; b.onclick = () => { const p = player(); R.cam.tx = p.x; R.cam.ty = p.y; if (R.cam.tz < .5) R.cam.tz = 1.2; }; bar.insertBefore(b, bar.firstChild); };
    home();
    // walking into the city, the star map or the wardrobe puts the sheet away
    for (const o of [window.City3D, window.Starmap, window.Avatar]) { const k = o && (o.enter ? 'enter' : o.open ? 'open' : null); if (!k) continue; const f = o[k]; o[k] = function () { api.closeSheet(); return f.apply(this, arguments); }; }
    apply();
  }
  addEventListener('resize', apply); mq.addEventListener && mq.addEventListener('change', apply);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // code that switches tabs (buttons, tours, links) shows the sheet
  { const _st = setTab; setTab = function (t) { const r = _st.apply(this, arguments); const ld = document.getElementById('loading'); if (api.on && ld && ld.classList.contains('gone') && !UI.inSpace && !UI.inCity && !document.querySelector('.cstudio,#atlas')) api.openSheet(); return r; }; }

  /* ---------- two-finger pinch, and double tap, on the three map canvases ---------- */
  const BASE = { world: 1.0015, city3d: 1.0012, space3d: 1.0013 };   // each view's wheel zoom rate
  const pts = new Map(); let pinch = null, lastTap = null;
  // the three map canvases, or any page that offers its own pinch (el.__pinch(factor, x, y))
  const target = e => { if (!e.target || !e.target.closest) return null; if (BASE[e.target.id]) return e.target; for (let p = e.target; p && p !== document.body; p = p.parentElement) if (p.__pinch) return p; return null; };
  const mid = () => { const a = [...pts.values()]; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), a: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x) }; };
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return; const cv = target(e); if (!cv) return;
    if (cv.id === 'world' && api.open && pts.size === 0) api.closeSheet();
    if (cv.__pinch && pts.size === 0 && !e.target.closest(cv.__pinchArea || '*')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {   // the first finger's drag ends quietly, and the two fingers zoom from here on
      const first = [...pts.keys()][0];
      cv.dispatchEvent(new PointerEvent('pointercancel', { pointerId: first, pointerType: 'touch', clientX: e.clientX, clientY: e.clientY, bubbles: true }));
      const m = mid(); pinch = { cv, d: m.d, x: m.x, y: m.y, a: m.a };
      e.stopImmediatePropagation(); lastTap = null;
    } else if (pinch) e.stopImmediatePropagation();
  }, true);
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch' || !pts.has(e.pointerId)) return;
    pts.get(e.pointerId).x = e.clientX; pts.get(e.pointerId).y = e.clientY;
    if (!pinch) return; e.stopImmediatePropagation();
    if (pts.size < 2) return;
    const m = mid(), f = m.d / Math.max(1, pinch.d);
    if (pinch.cv.__pinch) { if (Math.abs(f - 1) > .004) { pinch.cv.__pinch(f, m.x, m.y); pinch.d = m.d; } }
    else if (Math.abs(f - 1) > .004) { const dy = -Math.log(f) / Math.log(BASE[pinch.cv.id]); pinch.cv.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: m.x, clientY: m.y, bubbles: true, cancelable: true })); pinch.d = m.d; }
    if (pinch.cv.id === 'world' && window.R && R.cam) { const dx = m.x - pinch.x, dy2 = m.y - pinch.y; R.cam.x -= dx / R.cam.z; R.cam.y -= dy2 / R.cam.z; R.cam.tx = R.cam.x; R.cam.ty = R.cam.y; }
    if (pinch.cv.__turn) { let da = m.a - pinch.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; pinch.cv.__turn(da, m.y - pinch.y); }
    pinch.x = m.x; pinch.y = m.y; pinch.a = m.a;
  }, true);
  const up = e => {
    if (e.pointerType !== 'touch' || !pts.has(e.pointerId)) return;
    const was = pts.get(e.pointerId); pts.delete(e.pointerId);
    if (pinch) { e.stopImmediatePropagation(); if (!pts.size) pinch = null; return; }
    if (e.type !== 'pointerup') return;
    // a second tap close to the first, soon after it, is a double tap
    const cv = target(e) || document.elementFromPoint(e.clientX, e.clientY); if (!cv || !BASE[cv.id]) return;
    const now = performance.now();
    if (lastTap && now - lastTap.t < 320 && Math.hypot(was.x - lastTap.x, was.y - lastTap.y) < 30) { lastTap = null; setTimeout(() => cv.dispatchEvent(new MouseEvent('dblclick', { clientX: was.x, clientY: was.y, bubbles: true })), 0); }
    else lastTap = { t: now, x: was.x, y: was.y };
  };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', e => { if (e.isTrusted) up(e); }, true);
  return api;
})();
window.Mobile = Mobile;
