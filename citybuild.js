/* =====================================================================
   The build dock inside the walled city.
   🔨 Build on the city's bar opens a row of building cards along the
   bottom of the screen: picture, level, what it does, cost and time, and
   one button. Ready-to-upgrade buildings come first; chips filter by
   kind. Tapping a card flies the camera to that building and selects it.
   ===================================================================== */
(() => {
  const CB = { open: false, f: 'ready' };
  const kinds = () => ['ready', 'all', ...Object.keys(CLS)];
  const kindName = k => k === 'ready' ? '✓ Ready now' : k === 'all' ? 'All' : CLS[k].name;
  function stateOf(id) {
    const L = G.b[id], b = BUILDINGS[id];
    if (L >= MAX_LV) return ['max', 'Maximum'];
    if (isBuilding(id)) return ['busy', 'Building…'];
    if (id !== 'keep' && L >= G.b.keep) return ['lock', `Needs Keep Lv ${L + 1}`];
    if (id === 'keep' && keepBlocker()) return ['lock', `Needs ${keepBlocker()}`];
    if (!freeBuilder()) return ['wait', 'Builders busy'];
    if (!afford(bCost(id, L))) return ['poor', 'Short of resources'];
    return ['ok', L ? 'Upgrade' : 'Build'];
  }
  const shown = () => BIDS.filter(id => typeof bldOpenC !== 'function' || bldOpenC(id)).filter(id => CB.f === 'all' || (CB.f === 'ready' ? stateOf(id)[0] === 'ok' : BCAT[id] && BCAT[id].cls === CB.f))
    .sort((a, b) => (stateOf(a)[0] === 'ok' ? 0 : 1) - (stateOf(b)[0] === 'ok' ? 0 : 1) || (a === 'keep' ? -1 : b === 'keep' ? 1 : 0) || G.b[a] - G.b[b]);
  function cardHTML(id) {
    const L = G.b[id], b = BUILDINGS[id], [st, label] = stateOf(id), c = bCost(id, L), cls = BCAT[id] ? CLS[BCAT[id].cls] : null, E = typeof effectsOf === 'function' ? effectsOf(id, L)[0] : null;
    const q = buildQueues().find(x => x.id === id), pct = q ? clamp((G.t - q.start) / Math.max(1, q.end - q.start) * 100, 0, 100) : 0;
    return `<div class="cbk ${st}" data-cbf="${id}" style="--kc:${cls ? cls.col : '#f2c14e'}">
      <div class="cbk-top">${bTile(id, L)}<span class="cbk-lv">Lv ${L}</span></div>
      <div class="cbk-name">${b.name}</div>
      <div class="cbk-fx">${E ? `${E.k} <b>${E.f(E.v)}</b>` : esc(b.desc || '')}</div>
      ${q ? `<div class="cbk-prog"><i style="width:${pct}%"></i></div><div class="cbk-cost">⧗ ${fmtT(q.end - G.t)}</div>`
        : L >= MAX_LV ? '<div class="cbk-cost">Complete</div>'
        : `<div class="cbk-cost">${RES.filter(r => c[r]).map(r => `<span class="${G.res[r] >= c[r] ? '' : 'bad'}">${ic(r)} ${fmt(c[r])}</span>`).join(' ')} <span class="dim">⧗ ${fmtT(G.dev.instant ? 0 : bTime(id, L))}</span></div>`}
      <button class="btn sm ${st === 'ok' ? '' : 'ghost'}" data-cbu="${id}" ${st === 'ok' ? '' : 'disabled'}>${label}</button></div>`;
  }
  function render() {
    const d = document.getElementById('cbDock'); if (!d) return;
    const list = shown();
    d.innerHTML = `<div class="cbk-head"><b>🔨 Build</b><span class="dim small">${freeBuilder() ? `${builderSlots() - buildQueues().length} builder${builderSlots() - buildQueues().length === 1 ? '' : 's'} free` : 'All builders busy'}</span>
      <span class="cbk-chips">${kinds().map(k => `<button class="chip ${CB.f === k ? 'on' : ''}" data-cbk="${k}">${kindName(k)}</button>`).join('')}</span><button class="btn ghost sm" data-cb="close">✕</button></div>
      <div class="cbk-row">${list.length ? list.map(cardHTML).join('') : `<div class="dim small" style="padding:20px">${CB.f === 'ready' ? 'Nothing can be upgraded right now: builders busy, the Keep caps it, or resources are short. Try <b>All</b>.' : 'Nothing here yet.'}</div>`}</div>`;
  }
  function setOpen(on) {
    CB.open = on; const d = document.getElementById('cbDock'); if (!d) return;
    d.classList.toggle('hidden', !on); document.getElementById('cbBtn').classList.toggle('on', on);
    if (on) { if (CB.f === 'ready' && !BIDS.some(id => stateOf(id)[0] === 'ok')) CB.f = 'all'; render(); }
  }
  function init() {
    const bar = document.getElementById('cityBar'); if (!bar || document.getElementById('cbBtn')) return;
    const sep = bar.querySelector('.csep');
    sep.insertAdjacentHTML('afterend', '<button class="cbtn" id="cbBtn" data-cb="toggle" title="Build and upgrade (U)">🔨 Build</button>');
    document.getElementById('cityUI').insertAdjacentHTML('beforeend', '<div id="cbDock" class="glass hidden"></div>');
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-cb],[data-cbk],[data-cbu],[data-cbf]'); if (!t || !t.closest('#cityUI')) return;
      if (t.dataset.cb === 'toggle') return setOpen(!CB.open);
      if (t.dataset.cb === 'close') return setOpen(false);
      if (t.dataset.cbk) { CB.f = t.dataset.cbk; return render(); }
      if (t.dataset.cbu) { const id = t.dataset.cbu, err = startBuild(id); if (err) notify(err, 'bad'); else { notify(`Construction begins: ${BUILDINGS[id].name}`, 'good'); if (City3D.focus) City3D.focus(id); if (typeof renderPanel === 'function') renderPanel(true); } return render(); }
      if (t.dataset.cbf && City3D.focus) City3D.focus(t.dataset.cbf);
    });
    document.addEventListener('keydown', e => { if (City3D.active && (e.key === 'u' || e.key === 'U') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) setOpen(!CB.open); });
    setInterval(() => { if (CB.open && City3D.active) render(); }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.CityBuild = { open: () => setOpen(true), close: () => setOpen(false), get isOpen() { return CB.open; }, render, set filter(f) { CB.f = f; } };
})();
