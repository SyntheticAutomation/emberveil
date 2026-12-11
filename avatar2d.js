/* Emberveil: the captain's portrait studio. A 2D illustrated captain built on
   portrait2d.js: face, features, hair, wardrobe, mood and scene. Same API the
   rest of the game uses (Avatar.open, close, portrait, active). */
(() => {
  const PT = Portrait;
  const OUTFITS = {
    flight:   { name: 'Starward Flight Suit', top: 'flight', bottom: 'flight', shoes: 'boots', outer: 'none', head: 'headset', acc: ['belt', 'gloves', 'wristcomm'], c: { pri: '#2c3a50', sec: '#1a2233', trim: '#c9a24a', out: '#3a3f4a', shoe: '#1c1c22' } },
    captain:  { name: "Captain's Dress", top: 'uniform', bottom: 'trousers', shoes: 'tallboots', outer: 'none', head: 'none', acc: ['belt', 'insignia'], c: { pri: '#15151a', sec: '#101014', trim: '#c9a24a', out: '#121218', shoe: '#0c0c0e' } },
    vanguard: { name: 'Vanguard Armor', top: 'armor', bottom: 'armor', shoes: 'magboots', outer: 'cape', head: 'none', acc: ['pauldron', 'belt', 'holster'], c: { pri: '#6a6e76', sec: '#26282c', trim: '#b8913a', out: '#5a1a1e', shoe: '#2e3034' } },
    explorer: { name: 'Frontier Explorer', top: 'tunic', bottom: 'cargo', shoes: 'boots', outer: 'none', head: 'goggles', acc: ['scarf', 'belt', 'holster'], c: { pri: '#6e6248', sec: '#4a4436', trim: '#a8823a', out: '#5a4a32', shoe: '#3a2a1a' } },
    casual:   { name: 'Station Casual', top: 'sweater', bottom: 'trousers', shoes: 'sneakers', outer: 'none', head: 'none', acc: ['earrings', 'necklace'], c: { pri: '#cfc2aa', sec: '#2e3644', trim: '#d0b070', out: '#556070', shoe: '#e6e6e6' } },
    street:   { name: 'Dockside Street', top: 'tee', bottom: 'cargo', shoes: 'sneakers', outer: 'bomber', head: 'cap', acc: ['earrings'], c: { pri: '#dcdcdc', sec: '#30343a', trim: '#e0703a', out: '#3a3026', shoe: '#efefef' } },
    regalia:  { name: 'Court Regalia', top: 'regal', bottom: 'gown', shoes: 'heels', outer: 'cape', head: 'crown', acc: ['necklace', 'earrings'], c: { pri: '#5a1420', sec: '#3a0c16', trim: '#c9a24a', out: '#22080c', shoe: '#22080c' } },
    gala:     { name: 'Starlight Gala', top: 'blouse', bottom: 'longskirt', shoes: 'heels', outer: 'shawl', head: 'circlet', acc: ['earrings', 'necklace'], c: { pri: '#1c2a52', sec: '#121a34', trim: '#c8d0ee', out: '#9aa6d6', shoe: '#121a34' } },
    engineer: { name: 'Drive Engineer', top: 'vest', bottom: 'cargo', shoes: 'magboots', outer: 'none', head: 'goggles', acc: ['gloves', 'belt', 'wristcomm'], c: { pri: '#4a4c50', sec: '#34363a', trim: '#e0a030', out: '#b0501e', shoe: '#2a2a2a' } },
    scholar:  { name: 'Archive Scholar', top: 'blouse', bottom: 'skirt', shoes: 'flats', outer: 'labcoat', head: 'none', acc: ['necklace'], c: { pri: '#8aa0b8', sec: '#2a2e38', trim: '#c8a860', out: '#e8e8e4', shoe: '#2a2020' } },
    ranger:   { name: 'Verge Ranger', top: 'tunic', bottom: 'leggings', shoes: 'tallboots', outer: 'cape', head: 'none', acc: ['belt', 'scarf', 'holster'], c: { pri: '#3a4a34', sec: '#2a3026', trim: '#a8863a', out: '#28321f', shoe: '#3a2a1a' } },
    // festival outfits: earned at the third milestone of each festival, never sold
    bloomtide: { name: 'Bloomtide Petalweave', fest: 'bloomtide', festName: 'Bloomtide', top: 'blouse', bottom: 'longskirt', shoes: 'flats', outer: 'shawl', head: 'circlet', acc: ['necklace', 'earrings'], c: { pri: '#f2d6dc', sec: '#7aa86a', trim: '#e8c45a', out: '#b8e0a8', shoe: '#6a8a4a' } },
    sunspear:  { name: 'Sunspear Champion', fest: 'sunspear', festName: 'the Sunspear Games', top: 'armor', bottom: 'leggings', shoes: 'tallboots', outer: 'cape', head: 'circlet', acc: ['pauldron', 'belt', 'gloves'], c: { pri: '#e8c060', sec: '#6a3a1a', trim: '#fff0b0', out: '#c8401e', shoe: '#5a3418' } },
    lantern:   { name: 'Lantern Night Robes', fest: 'lantern', festName: 'Ember Harvest', top: 'regal', bottom: 'gown', shoes: 'flats', outer: 'shawl', head: 'none', acc: ['necklace', 'earrings', 'belt'], c: { pri: '#8a2a14', sec: '#3a120a', trim: '#ffb040', out: '#e07020', shoe: '#2a0e08' } },
    frostfire: { name: 'Frostfire Vigil Coat', fest: 'frostfire', festName: 'the Frostfire Vigil', top: 'uniform', bottom: 'trousers', shoes: 'tallboots', outer: 'longcoat', head: 'none', acc: ['scarf', 'gloves', 'insignia'], c: { pri: '#dfe8f2', sec: '#2a3a52', trim: '#7ad0ff', out: '#f2f6fa', shoe: '#1a2232' } },
    winter:   { name: 'Frostspire Expedition', top: 'sweater', bottom: 'trousers', shoes: 'tallboots', outer: 'longcoat', head: 'none', acc: ['scarf', 'gloves'], c: { pri: '#e6ddcc', sec: '#33333c', trim: '#b8c0d0', out: '#3e566e', shoe: '#2a2a30' } },
  };
  const earned = k => !OUTFITS[k] || !OUTFITS[k].fest || (typeof G !== 'undefined' && G.prog && G.prog.outfits.includes(OUTFITS[k].fest));
  const clone = o => JSON.parse(JSON.stringify(o));
  const SCENE_KEYS = ['cockpit', 'station', 'away', 'court'];
  const LIP_SW = [null, '#b4645a', '#c4787a', '#9a3a3a', '#7a2a3a', '#d08a7a', '#8a5048', '#a05a6a', '#5a2a2a'];

  function defaults() {
    return { v: 3, name: 'Captain Seren Vale', look: { skin: PT.SKIN[5], face: 'oval', soft: .55, eyes: 'almond', eyeCol: PT.EYE_COL[1], brows: 'soft', browCol: null, nose: 'straight', lips: 'medium', lipCol: null, hair: 'curls', hairCol: PT.HAIR_COL[0], facial: 'none', marks: [], makeup: 'none', expr: 'soft' },
      outfit: clone(OUTFITS.captain), preset: 'captain', looks: [], scenes: { cockpit: 'flight', station: 'casual', away: 'vanguard', court: 'regalia' }, lock: false, bg: 'mirror' };
  }
  // older captains (the 3D wardrobe) carry over their colours, hair and outfits
  function cap() {
    if (G.captain && G.captain.v === 3) return G.captain;
    const o = G.captain, C = defaults();
    if (o) {
      for (const k of ['name', 'outfit', 'preset', 'looks', 'scenes', 'lock']) if (o[k] !== undefined) C[k] = o[k];
      const L = C.look;
      if (o.skin) L.skin = o.skin; if (o.eye) L.eyeCol = o.eye; if (o.lips) L.lipCol = o.lips; if (o.hairCol) L.hairCol = o.hairCol;
      if (o.hair && PT.HAIRS[o.hair]) L.hair = o.hair; if (o.expr && PT.EXPRS[o.expr]) L.expr = o.expr;
      if (o.makeup) { const m = { soft: ['blush'], liner: ['liner'], smoky: ['smoky'] }[o.makeup]; if (m) L.makeup = m[0]; if (['freckles', 'warpaint', 'scar'].includes(o.makeup)) L.marks = [o.makeup]; }
    }
    G.captain = C; return C;
  }
  function params(C, outfit, expr) {
    const O = outfit || C.outfit;
    return { ...C.look, expr: expr || C.look.expr, top: O.top, outer: O.outer, head: O.head, headCol: O.headCol, acc: O.acc || [], c: O.c, age: 30 };
  }
  function sceneOutfit(C, scene) {
    if (C.lock || !scene || scene === 'mirror') return C.outfit;
    const id = C.scenes[scene]; if (id && id.startsWith('look:')) { const l = C.looks[+id.slice(5)]; return l ? l.outfit : C.outfit; }
    return (earned(id) && OUTFITS[id]) || C.outfit;
  }

  /* ---------- studio UI ---------- */
  let open = false, tab = 'face';
  function mount() {
    let el = document.getElementById('wardrobe'); if (el) return;
    el = document.createElement('div'); el.id = 'wardrobe'; el.className = 'hidden';
    el.innerHTML = `<div id="wardStage"><div class="wtitle"><small>Captain's Quarters · Portrait Studio</small><b id="wardName"></b></div>
      <div id="wardArt"></div><div id="wardThumbs"></div>
      <div class="wbar"><button class="btn ghost sm" data-w="random">⚄ Randomize</button><button class="btn ghost sm" data-w="reset">Reset</button><button class="btn sm" data-w="close">Done</button></div></div>
      <aside id="wardPanel"></aside>`;
    document.body.appendChild(el);
    el.addEventListener('click', onClick); el.addEventListener('input', onInput); el.addEventListener('change', onInput);
    addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopPropagation(); closeW(); } }, true);
  }
  function draw() {
    const C = cap(), bg = C.bg || 'mirror';
    document.getElementById('wardArt').innerHTML = PT.svg(params(C, sceneOutfit(C, bg)), { bg, size: 520, cls: 'wart', round: true });
    document.getElementById('wardThumbs').innerHTML = ['mirror', ...SCENE_KEYS].map(s => `<button class="wthumb ${bg === s ? 'on' : ''}" data-w="bg" data-v="${s}">${PT.svg(params(C, sceneOutfit(C, s)), { bg: s, size: 74, crop: 'square' })}<small>${PT.SCENES[s].name}</small></button>`).join('');
    document.getElementById('wardName').textContent = C.name;
  }
  const chips = (key, cat, cur, multi) => `<div class="wchips">${Object.entries(cat).map(([k, n]) => `<button class="chip ${(multi ? (cur || []).includes(k) : cur === k) ? 'on' : ''}" data-w="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;
  const swatches = (key, list, cur, names) => `<div class="wsw">${list.map((c, i) => c ? `<button class="sw ${cur === c ? 'on' : ''}" style="background:${c}" data-w="${key}" data-v="${c}" title="${names ? names[i] : c}"></button>` : `<button class="sw auto ${!cur ? 'on' : ''}" data-w="${key}" data-v="" title="Natural">A</button>`).join('')}<label class="sw pick" title="Custom colour">+<input type="color" data-w="${key}" value="${cur || '#888888'}"></label></div>`;
  function panel() {
    const C = cap(), L = C.look, O = C.outfit;
    const tabs = [['face', 'Face'], ['features', 'Features'], ['hair', 'Hair'], ['outfit', 'Wardrobe'], ['mood', 'Mood & Scene']];
    let h = `<div class="wtabs">${tabs.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-w="tab" data-v="${k}">${n}</button>`).join('')}</div><div class="wbody">`;
    if (tab === 'face') h += `<div class="wl">Name</div><input class="winput" maxlength="28" value="${C.name.replace(/"/g, '&quot;')}" data-w="name">
      <div class="wl">Skin tone</div>${swatches('skin', PT.SKIN, L.skin, PT.SKIN_NAMES)}
      <div class="wl">Face shape</div>${chips('face', PT.FACES, L.face)}
      <div class="wl">Features <span class="dim">softer ↔ stronger</span></div><input type="range" min="0" max="1" step=".05" value="${1 - L.soft}" data-w="soft">
      <div class="wl">Eye shape</div>${chips('eyes', PT.EYES, L.eyes)}
      <div class="wl">Eye colour</div>${swatches('eyeCol', PT.EYE_COL, L.eyeCol)}`;
    if (tab === 'features') h += `<div class="wl">Nose</div>${chips('nose', PT.NOSES, L.nose)}
      <div class="wl">Lips</div>${chips('lips', PT.LIPS, L.lips)}<div class="wl">Lip colour</div>${swatches('lipCol', LIP_SW, L.lipCol)}
      <div class="wl">Brows</div>${chips('brows', PT.BROWS, L.brows)}<div class="wl">Brow colour</div>${swatches('browCol', [null, '#120d0a', '#3e2716', '#6e4224', '#b07a3e', '#d9b57a', '#9a9aa2'], L.browCol)}
      <div class="wl">Makeup</div>${chips('makeup', PT.MAKEUP, L.makeup)}
      <div class="wl">Marks <span class="dim">pick any</span></div>${chips('marks', PT.MARKS, L.marks, true)}`;
    if (tab === 'hair') h += `<div class="wl">Style</div>${chips('hair', PT.HAIRS, L.hair)}<div class="wl">Colour</div>${swatches('hairCol', PT.HAIR_COL, L.hairCol)}<div class="wl">Facial hair</div>${chips('facial', PT.FACIAL, L.facial)}`;
    if (tab === 'outfit') {
      h += `<div class="wl">Outfit presets</div><div class="wpresets">${Object.entries(OUTFITS).map(([k, o]) => `<button class="wpre ${C.preset === k ? 'on' : ''} ${o.fest ? 'fest' : ''} ${earned(k) ? '' : 'locked'}" data-w="preset" data-v="${k}" ${earned(k) ? '' : `disabled title="Earned in ${o.festName}: reach its third milestone"`}><i style="background:linear-gradient(135deg,${o.c.pri} 0 45%,${o.c.out} 45% 70%,${o.c.trim} 70%)"></i><span>${o.name}${o.fest ? `<small>${earned(k) ? '✦ Festival' : '🔒 ' + o.festName}</small>` : ''}</span></button>`).join('')}</div>
        <div class="wl">Top</div>${chips('top', PT.TOPS, O.top)}<div class="wl">Over</div>${chips('outer', PT.OUTERS, O.outer)}
        <div class="wl">Headwear</div>${chips('head', PT.HEADS, O.head)}<div class="wl">Headwear colour</div>${swatches('headCol', [null, '#c9a24a', '#3a6a8a', '#d04a2a', '#2a5a3a', '#5a1420', '#e8e0d0', '#1a1a22', '#7a4aa0'], O.headCol)}
        <div class="wl">Accessories</div>${chips('acc', PT.ACCS, O.acc, true)}
        <div class="wl">Colours</div><div class="wcols">${[['pri', 'Main'], ['sec', 'Second'], ['trim', 'Trim'], ['out', 'Over']].map(([k, n]) => `<label style="--c:${O.c[k]}">${n}<input type="color" data-w="col" data-v="${k}" value="${O.c[k]}"></label>`).join('')}</div>
        <div class="wl">My looks</div><div class="wlooks">${C.looks.map((l, i) => `<div class="wlook"><button class="chip" data-w="uselook" data-v="${i}">★ ${l.name}</button><button class="chip x" data-w="dellook" data-v="${i}">✕</button></div>`).join('') || '<span class="dim small">Save outfits you like to reuse them per scene.</span>'}</div><button class="btn ghost sm" data-w="savelook">＋ Save this outfit</button>`;
    }
    if (tab === 'mood') {
      const opts = v => Object.entries(OUTFITS).filter(([k]) => earned(k) || v === k).map(([k, o]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${o.name}</option>`).join('') + C.looks.map((l, i) => `<option value="look:${i}" ${v === 'look:' + i ? 'selected' : ''}>★ ${l.name}</option>`).join('');
      h += `<div class="wl">Expression</div>${chips('expr', PT.EXPRS, L.expr)}
        <div class="wl">Backdrop</div>${chips('bg', Object.fromEntries(Object.entries(PT.SCENES).map(([k, s]) => [k, s.name])), C.bg)}
        <div class="wl">Outfit by scene</div><label class="wlock"><input type="checkbox" data-w="lock" ${C.lock ? 'checked' : ''}> Wear the current outfit everywhere</label>
        ${SCENE_KEYS.map(s => `<div class="wscene"><span>${PT.SCENES[s].name}</span><select data-w="scene" data-v="${s}" ${C.lock ? 'disabled' : ''}>${opts(C.scenes[s])}</select></div>`).join('')}`;
    }
    document.getElementById('wardPanel').innerHTML = h + '</div>';
  }
  function refresh(full) { if (full) panel(); draw(); }
  function onClick(e) {
    const b = e.target.closest('[data-w]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT' || b.disabled) return;
    const C = cap(), L = C.look, O = C.outfit, k = b.dataset.w, v = b.dataset.v;
    const toggle = (arr, x) => arr.includes(x) ? arr.filter(y => y !== x) : [...arr, x];
    switch (k) {
      case 'tab': tab = v; break;
      case 'close': return closeW();
      case 'reset': if (!confirm('Reset your captain to the default portrait?')) return; { const n = C.name; G.captain = defaults(); G.captain.name = n; } break;
      case 'random': randomize(); break;
      case 'skin': case 'eyeCol': case 'hairCol': L[k] = v; break;
      case 'lipCol': case 'browCol': L[k] = v || null; break;
      case 'face': case 'eyes': case 'nose': case 'lips': case 'brows': case 'makeup': case 'hair': case 'facial': case 'expr': L[k] = v; break;
      case 'marks': L.marks = toggle(L.marks, v); break;
      case 'preset': if (!earned(v)) return; C.outfit = clone(OUTFITS[v]); C.preset = v; break;
      case 'top': case 'outer': case 'head': O[k] = v; C.preset = null; break;
      case 'headCol': O.headCol = v || null; break;
      case 'acc': O.acc = toggle(O.acc || [], v); break;
      case 'bg': C.bg = v; break;
      case 'savelook': { const n = prompt('Name this outfit:', (C.preset && OUTFITS[C.preset] ? OUTFITS[C.preset].name + ' (mine)' : 'Custom look ' + (C.looks.length + 1))); if (!n) return; C.looks.push({ name: n.slice(0, 24), outfit: clone(O) }); break; }
      case 'uselook': C.outfit = clone(C.looks[+v].outfit); C.preset = null; break;
      case 'dellook': C.looks.splice(+v, 1); for (const s in C.scenes) if (C.scenes[s] && C.scenes[s].startsWith('look:')) C.scenes[s] = 'captain'; break;
      default: return;
    }
    if (window.Sound) Sound.play('dress');
    refresh(true);
  }
  function onInput(e) {
    const t = e.target, k = t.dataset.w; if (!k) return; const C = cap(), L = C.look;
    if (k === 'name') { C.name = t.value.trim() || 'Captain'; document.getElementById('wardName').textContent = C.name; return; }
    if (k === 'soft') { L.soft = 1 - +t.value; return draw(); }
    if (t.type === 'color') { if (k === 'col') { C.outfit.c[t.dataset.v] = t.value; C.preset = null; t.parentElement.style.setProperty('--c', t.value); } else if (k === 'headCol') C.outfit.headCol = t.value; else L[k] = t.value; return draw(); }
    if (k === 'scene' && e.type === 'change') { C.scenes[t.dataset.v] = t.value; return refresh(false); }
    if (k === 'lock' && e.type === 'change') { C.lock = t.checked; return refresh(true); }
  }
  function randomize() {
    const C = cap(), r = Math.random, pick = o => { const a = Array.isArray(o) ? o : Object.keys(o); return a[(r() * a.length) | 0]; }, L = C.look;
    L.skin = pick(PT.SKIN); L.face = pick(PT.FACES); L.eyes = pick(PT.EYES); L.nose = pick(PT.NOSES); L.lips = pick(PT.LIPS); L.brows = pick(PT.BROWS); L.soft = Math.round(r() * 20) / 20;
    L.eyeCol = pick(PT.EYE_COL); L.hair = pick(PT.HAIRS); L.hairCol = r() < .7 ? pick(PT.HAIR_COL.slice(0, 10)) : pick(PT.HAIR_COL); L.facial = r() < .3 ? pick(PT.FACIAL) : 'none';
    L.marks = r() < .4 ? [pick(PT.MARKS)] : []; L.makeup = r() < .3 ? pick(PT.MAKEUP) : 'none'; L.expr = pick(['soft', 'smile', 'smirk', 'determined', 'neutral', 'serene']); L.lipCol = null; L.browCol = null;
    const p = pick(Object.keys(OUTFITS).filter(earned)); C.preset = p; C.outfit = clone(OUTFITS[p]);
  }
  function openW() {
    if (typeof G === 'undefined' || !G) return; mount(); cap(); open = true;
    document.getElementById('wardrobe').classList.remove('hidden'); document.body.classList.add('inward'); refresh(true);
  }
  function closeW() {
    open = false; const el = document.getElementById('wardrobe'); if (el) el.classList.add('hidden'); document.body.classList.remove('inward');
    if (window.saveGame && !window.__noSave) saveGame(); if (window.renderPanel) renderPanel(true);
  }
  function portrait(sceneKey = 'mirror', img) {
    if (typeof G === 'undefined' || !G) return '';
    const C = cap(), url = PT.dataURL(PT.svg(params(C, sceneOutfit(C, sceneKey)), { bg: sceneKey, size: 320, crop: 'square', round: false }));
    if (img) img.src = url; return url;
  }
  window.Avatar = { open: openW, close: closeW, portrait, get active() { return open; }, params: () => params(cap()), OUTFITS, earned, _dbg: () => ({ figure: open ? document.querySelector('#wardArt svg') : null }) };
})();
