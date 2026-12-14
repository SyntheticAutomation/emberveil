/* Emberveil: while an enemy army is marching on Aurelholt, the edges of the screen glow red and pulse.
   The glow hugs the frame and fades toward the centre (layered inset shadows), so it never covers the
   map. It ignores clicks, and the welcome screen and loading screen hide it. Fades out once the last
   army arrives, turns back or is called off. */
(() => {
  const el = document.createElement('div'); el.id = 'raidGlow'; el.setAttribute('aria-hidden', 'true');
  const tag = document.createElement('div'); tag.id = 'raidTag';
  const add = () => { if (!document.body) return setTimeout(add, 50); document.body.append(el, tag); }; add();
  let on = false;
  function tick() {
    if (typeof G === 'undefined' || !G || !G.marches || typeof incomingArmies !== 'function') return;
    // saves from before the fix could have a shield up with an army still on its way: the shield starts when that battle ends
    if (typeof youShielded === 'function' && youShielded() && youUnderAttack() && !G.youShieldFixed) { G.youShield = 0; G.youShieldFixed = 1; }
    const inc = incomingArmies(), show = inc.length > 0 && !document.getElementById('welcome');
    if (show !== on) { on = show; el.classList.toggle('on', on); tag.classList.toggle('on', on); }
    if (on) { const m = inc.slice().sort((a, b) => marchETA(a) - marchETA(b))[0], k = kingdomById(m.owner);
      tag.innerHTML = `⚔ ${inc.length > 1 ? inc.length + ' armies' : esc(k ? k.name : 'An army')} marching on Aurelholt · <b>${fmtT(marchETA(m))}</b>`; }
  }
  setInterval(tick, 500);
  tag.addEventListener('click', () => { if ('asub' in UI) UI.asub = 'defend'; setTab('army'); });
  window.RaidGlow = { tick, get on() { return on; } };
})();
