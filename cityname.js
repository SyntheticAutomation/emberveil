/* =====================================================================
   Your city's name. At founding it takes your nation's name (The Roman
   Republic founds "Roman Republic"). When the Ember Keep reaches City
   Level 3 you are asked to name it yourself; you can rename it any time
   from the City tab (tap the name). Every mention in the game uses the
   current name (CN() in game.js).
   ===================================================================== */
const CITY_NAME_LV = 3, CITY_NAME_MAX = 28;
const nationCityName = N => N.name.replace(/^The\s+/i, '');
function setCityName(name) {
  name = String(name || '').replace(/[<>"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, CITY_NAME_MAX);
  if (name.length < 2) return 'A name needs at least 2 letters.';
  const k = kingdomById('you'); if (!k) return 'No city.';
  if (G.kingdoms.some(x => x.id !== 'you' && x.name.toLowerCase() === name.toLowerCase())) return 'A rival realm already bears that name.';
  const old = k.name; k.name = name; G.prog.cityNamed = Date.now();
  if (old !== name && typeof annal === 'function') annal(`${old} is renamed ${name}.`, '#f2c14e');
  if (typeof renderPanel === 'function') renderPanel(true);
  return null;
}
// founding: the city takes the nation's name (only while it still has the default name)
{ const _cn = chooseNation; chooseNation = function (id) {
    const r = _cn.apply(this, arguments), N = NATIONS[id], k = kingdomById('you');
    if (!r && N && k && k.name === 'Aurelholt' && !(G.prog && G.prog.cityNamed)) k.name = nationCityName(N);
    return r;
  };
}
function renameHTML(first) {
  const N = typeof nationOf === 'function' ? nationOf() : null, cur = CN();
  return `<div class="cname"><div class="h big" style="font-size:22px">${first ? 'Name your city' : 'Rename your city'}</div>
    <div class="mute small">${first ? `Your city has reached City Level ${CITY_NAME_LV}. Until now it has carried ${N ? `your nation's name` : 'its founding name'}; give it a name of its own. Every report, letter and map label will use it.` : 'Every report, letter and map label will use the new name.'}</div>
    <input id="cnInput" class="winput" maxlength="${CITY_NAME_MAX}" value="${esc(cur)}" style="width:100%;margin-top:12px;font-size:18px;padding:8px 10px">
    <div class="small mt" id="cnErr" style="color:#ff9a8a"></div>
    <div class="row end mt" style="gap:8px">${first ? `<button class="btn ghost" data-cn="keep">Keep "${esc(cur)}"</button>` : '<button class="btn ghost" data-act="close">Cancel</button>'}<button class="btn grn" data-cn="save">Name it</button></div></div>`;
}
function openRename(first) { openModal(renameHTML(first)); const i = document.getElementById('cnInput'); if (i) { i.focus(); i.select(); } }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cn]'); if (!b || !G) return;
  if (b.dataset.cn === 'keep') { G.prog.cityNamed = Date.now(); closeModal(); return; }
  if (b.dataset.cn === 'save') { const err = setCityName((document.getElementById('cnInput') || {}).value); if (err) { const el = document.getElementById('cnErr'); if (el) el.textContent = err; return; } closeModal(); notify(`Your city is now ${CN()}.`, 'good'); }
  if (b.dataset.cn === 'open') openRename(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'cnInput') document.querySelector('[data-cn=save]')?.click(); });
// at City Level 3 (or on loading a save already past it), ask once, when nothing else is on screen
setInterval(() => {
  if (typeof G === 'undefined' || !G || !G.prog || G.prog.cityNamed || G.b.keep < CITY_NAME_LV || window.__noNationPrompt) return;
  if (!document.getElementById('modal').classList.contains('hidden') || document.getElementById('welcome') || document.getElementById('nationPick') || (typeof Tut !== 'undefined' && Tut.step >= 0)) return;
  openRename(true);
}, 2000);
