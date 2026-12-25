/* Emberveil: the march screen, kept short.
   One compact sheet instead of a long scroll: who leads (two slots; tap one for a single row
   of commanders, the best pick first), the troops (only those you have), one summary line with
   the Oracle's odds, the commander bonuses folded away, and the March button always in view.
   Replaces the stacked renderMarch (ui.js + ui_prog.js); the actions behind it are unchanged:
   mcmd / mcmd2 / mbest / mp / msummon / dispatch, the data-mt sliders and #msum. */
renderMarch = function () {
  const M = UI.march, e = M && findTarget(M.tKind, M.tId); if (!e) return closeModal();
  const gath = M.kind === 'gather', first = n => n.split(' ')[0];
  if (M.cmd2 === M.cmd || (M.cmd2 && cmdState(M.cmd2) && cmdState(M.cmd2).busy)) M.cmd2 = null;
  const isBest = M.best && M.cmd === M.best.cmd && M.cmd2 === M.best.cmd2;
  // every march needs two commanders, both free
  const need2 = !M.cmd || !M.cmd2 || (cmdState(M.cmd) && cmdState(M.cmd).busy);

  const slot = (which, id) => {
    const open = M.pick === which;
    if (!id) return `<div class="mqslot empty ${open ? 'on' : ''}" data-mq="open" data-id="${which}"><span class="mqplus">+</span><span class="small mute">${which === 'cmd' ? 'Commander' : 'Second'}</span></div>`;
    const d = cmdDef(id), c = cmdState(id);
    const sub = gath ? (gatherEdge(id) > .0005 ? `⛏ +${Math.round(gatherEdge(id) * 100)}%` : 'Lv ' + c.level) : `Lv ${c.level}${typeof leadCap === 'function' ? ' · ⚑' + fmt(which === 'cmd' ? leadCap(id) : Math.round(leadCap(id) * .5)) : ''}`;
    return `<div class="mqslot ${open ? 'on' : ''}" data-mq="open" data-id="${which}">${face(id, 38)}<div><div class="nm" style="color:${RARITY[d.rarity].col}">${first(d.name)}</div><div class="dim small">${sub}</div></div></div>`;
  };
  // one scrolling row of commanders for the open slot, best first
  let strip = '';
  if (M.pick) {
    const two = M.pick === 'cmd2', bp = two && typeof bestPartner === 'function' ? bestPartner(M) : null;
    const best = two ? bp : M.best && M.best.cmd;
    const pool = G.cmds.filter(c => !two || (c.id !== M.cmd && !c.busy));
    const score = c => (c.id === best ? 1e9 : 0) + (c.busy ? -1e8 : 0) + (gath ? gatherEdge(c.id) * 1e6 : 0) + c.level;
    strip = `<div class="mqstrip">${pool.slice().sort((a, b) => score(b) - score(a)).map(c => { const d = cmdDef(c.id), on = (two ? M.cmd2 : M.cmd) === c.id;
      return `<div class="mqc ${on ? 'on' : ''} ${c.busy ? 'off' : ''}" data-mq="${M.pick}" data-id="${c.id}" title="${esc(d.name)}${c.busy ? ' (in the field)' : ''}">${c.id === best ? '<span class="bestb">★</span>' : ''}${face(c.id, 34)}<div class="nm">${first(d.name)}</div></div>`; }).join('')}
</div>`;
  }
  const have = TT.filter(t => G.troops[t] > 0);
  const troops = have.map(t => `<div class="mqtr"><span title="${gath ? `carries ${fmt(TROOPS[t].load * loadMult(M.cmd))} each` : ''}">${TROOPS[t].name}</span><input type="range" min="0" max="${G.troops[t]}" value="${Math.min(M.troops[t] || 0, G.troops[t])}" data-mt="${t}"><span class="v" id="mv_${t}"></span></div>`).join('') || '<div class="dim small">No troops at home.</div>';
  const summon = M.kind === 'attack' && allies().length ? `<label class="toggle mqarms" data-act="msummon" title="${esc(allies().filter(a => G.t >= a.armsCd).map(a => a.short).join(', ') || 'Allies are resting')} send 30% of their host (−4 relations each)"><span class="sw ${M.summon ? 'on' : ''}"></span><span class="small">Call allies</span></label>` : '';
  const shielded = !gath && typeof cityShielded === 'function' && cityShielded(e);
  const warn = shielded ? `<div class="warnbox small">🛡 ${esc(e.name)} is under a shield for ${fmtT(e.shield - G.t)}. No army can march on it until then.</div>` : e.kind === 'city' && e.stance !== 'war' ? `<div class="warnbox small">${e.stance === 'neutral' ? `Attacking ${esc(e.name)} declares war.` : `Breaks your oath to ${esc(e.name)}: −25 Honor.`}</div>` : '';

  const h = `<div class="mqhead"><div><div class="h" style="font-size:18px">${gath ? '⛏ Gather' : '⚔ Attack'}</div><div class="mute small">${marchTargetName(e)}</div></div><button class="btn ghost sm" data-act="close">✕</button></div>
    <div class="mqslots">${slot('cmd', M.cmd)}${slot('cmd2', M.cmd2)}<button class="btn ghost sm mqbest" data-pa="mbest" ${isBest ? 'disabled' : ''} title="${isBest ? 'The best picks are selected' : 'Pick the best commanders for this march'}">★ Best</button></div>
    ${strip}
    <div class="row sp mqsect"><span class="sect" style="margin:0">Troops</span><span class="row" style="gap:4px"><button class="chip" data-act="mp" data-id="1">Max</button><button class="chip" data-act="mp" data-id=".5">Half</button><button class="chip" data-act="mp" data-id="0">Clear</button></span></div>
    <div class="mqtroops">${troops}</div>
    <div class="summary mqsum" id="msum"></div>
    ${M.cmd ? `<details class="mqfx" ${M.fx ? 'open' : ''}><summary>Commander bonuses on this march</summary>${marchEffects(M)}</details>` : ''}
    ${warn}${need2 ? `<div class="warnbox small mqneed2">Every march needs <b>two commanders</b>${G.cmds.filter(c => !c.busy).length < 2 ? ': fewer than two are free right now. Wait for one to come home.' : '. Tap a + slot or ★ Best.'}</div>` : ''}
    <div class="mqfoot">${summon}<span class="grow"></span><button class="btn ghost" data-act="close">Cancel</button><button class="btn ${gath ? 'grn' : 'red'}" data-act="dispatch" ${shielded || need2 ? 'disabled' : ''}>${gath ? 'Gather ⟶' : 'March ⟶'}</button></div>`;
  openModal(h); $('#modalCard').classList.add('mq');
  const fx = $('#modalCard .mqfx'); if (fx) fx.addEventListener('toggle', () => { M.fx = fx.open; });
  updateMarchSummary();
};
// the bonuses panel reads the same troop counts as the Oracle and the march itself, so it redraws with every slider move
{ const _ums = updateMarchSummary; updateMarchSummary = function () { const r = _ums.apply(this, arguments); const M = UI.march, fx = document.querySelector('#modalCard .mqfx');
    if (M && M.cmd && fx) { const sm = fx.querySelector('summary'); fx.innerHTML = ''; fx.appendChild(sm); fx.insertAdjacentHTML('beforeend', marchEffects(M)); } return r; }; }
{ const _cm = closeModal; closeModal = function () { const c = document.getElementById('modalCard'); if (c) c.classList.remove('mq'); return _cm.apply(this, arguments); }; }
document.addEventListener('click', e => {
  const b = e.target.closest('#modalCard [data-mq]'); if (!b || !UI.march) return; const M = UI.march, a = b.dataset.mq, id = b.dataset.id;
  if (a === 'open') { M.pick = M.pick === id ? null : id; return renderMarch(); }
  if (a === 'cmd') { if (!id || cmdState(id).busy) return; M.cmd = id; if (typeof bestPartner === 'function' && (!M.cmd2 || M.cmd2 === M.cmd)) M.cmd2 = M.cmd ? bestPartner(M) : null; M.pick = null; return renderMarch(); }
  if (a === 'cmd2') { if (!id || id === M.cmd) return; M.cmd2 = id; M.pick = null; return renderMarch(); }
});
