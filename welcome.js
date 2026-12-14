/* Emberveil: the welcome screen a new player sees before the tutorial.

   1. Choose how to keep your realm: Sign in with Google (games sync through your own
      Drive), Create a Google account (Google's sign-up in a new tab, then sign in),
      or Play without signing in (the game stays in this browser).
   2. Signed in, and your Drive already holds games? Continue one of them here, or
      start a new realm. Playing without signing in: the browser is asked to keep the
      game's storage, and where it can, you can keep a save file on your computer,
      which survives clearing the browser's data.
   3. "Returning? Open a save file" brings back a game from a save file.
   Then the welcome screen closes and the First steps tour begins.

   Shown once, for a brand-new realm in a browser that has not seen it (after a
   player clears site data it shows again, which is when "Open a save file" helps).
   The Saves tour covers the save file afterwards. */
const Welcome = (() => {
  const KEY = 'emberveil.welcomed', DROP = 'emberveil.dropFresh';
  // a player who continued a realm from Drive or a save file leaves behind the empty realm the game made at start: tidy it away
  { const d = localStorage.getItem(DROP); if (d) { localStorage.removeItem(DROP); const s = Saves.list().find(x => x.id === d); if (s && d !== Saves.current() && (s.keep || 1) <= 1) Saves.remove(d); } }
  const leaving = () => { localStorage.setItem(KEY, String(Date.now())); const c = Saves.current(); if (c) localStorage.setItem(DROP, c); window.__noSave = true; };
  let step = 'start', done = null, busy = '';
  const fresh = () => typeof G !== 'undefined' && G && G.b && G.b.keep <= 1 && G.t < DAY && !(G.tut && G.tut.tours && G.tut.tours.intro && G.tut.tours.intro.done);
  const needed = () => !localStorage.getItem(KEY) && !window.__noNationPrompt && !Cloud.on() && fresh();
  const gBtn = (a, label) => `<button class="btn wlg" data-wl="${a}"><span class="wlglogo">G</span>${label}</button>`;

  function html() {
    const err = Cloud.err ? `<div class="small mt" style="color:var(--red,#ff6b5e)">${esc(Cloud.err)}</div>` : '';
    const top = `<div class="wltitle">EMBERVEIL</div><div class="wlsub">Crowns of the Ashen Reach</div>`;
    if (step === 'start') return top + `<p class="wlintro">Raise Aurelholt from a palisade and a granary into a realm that reaches the stars. First, choose how to keep your progress.</p>
      <div class="wlopts">
        <div class="wlopt rec"><div class="grow"><b>Sign in with Google</b> <span class="tag">recommended</span><div class="small mute">Your realm is kept in your own Google Drive, so you can play on any computer or browser. Emberveil only sees its own hidden folder there.</div></div>${Cloud.configured ? gBtn('signin', busy === 'signin' ? 'Waiting for Google…' : 'Sign in with Google') : '<span class="small mute">Not set up on this copy</span>'}</div>
        <div class="wlopt"><div class="grow"><b>No Google account?</b><div class="small mute">Create one on Google's site (a new tab opens), then come back and sign in above.</div></div><button class="btn ghost" data-wl="create">Create an account</button></div>
        <div class="wlopt"><div class="grow"><b>Play without signing in</b><div class="small mute">Your realm stays in this browser and is kept when you close it. You can sign in later from ☰ Menu.</div></div><button class="btn ghost" data-wl="skip">Just play</button></div>
      </div>${err}
      <div class="row sp mt small"><span class="mute">${step === 'start' && busy === 'created' ? 'Made your account? Click <b>Sign in with Google</b>.' : ''}</span><a href="#" class="wllink" data-wl="open">Returning? Open a save file</a></div>`;
    if (step === 'drive') {
      const away = Cloud.away();
      return top + `<p class="wlintro">Signed in${Cloud.email() ? ' as <b>' + esc(Cloud.email()) + '</b>' : ''}. Your Google Drive already holds ${away.length === 1 ? 'a realm' : away.length + ' realms'}.</p>
        <div class="wlopts">${away.map(f => { const p = f.appProperties; return `<div class="wlopt"><div class="grow"><b>${esc(p.title)}</b><div class="small mute">Day ${esc(p.day)} · City Level ${esc(p.keep)} · saved ${Cloud.when(+p.at)}${p.dname ? ' on ' + esc(p.dname) : ''}</div></div><button class="btn grn" data-wl="continue" data-id="${esc(p.slot)}">Continue</button></div>`; }).join('')}
        <div class="wlopt"><div class="grow"><b>Start a new realm</b><div class="small mute">Your other realms stay in your Drive; open them any time from ☰ Menu.</div></div><button class="btn" data-wl="begin">New realm</button></div></div>${err}`;
    }
    if (step === 'local') {
      const sf = SaveFile, can = sf && sf.supported, linked = can && sf.has(Saves.current());
      return top + `<p class="wlintro"><b>Your game saves itself</b> in this browser every 30 seconds, at each dawn and when you leave, with backups every 5 minutes, hour and day (☰ Menu → Saves). It stays when you close the tab.</p>
        <div class="wlopts"><div class="wlopt"><div class="grow"><b>One thing to know</b><div class="small mute">Clearing this browser's site data (often bundled with "clear cookies") erases games kept only in the browser. Clearing just the cache is fine.</div></div></div>
        ${can ? `<div class="wlopt rec"><div class="grow"><b>Keep a save file on this computer</b> <span class="tag">recommended</span><div class="small mute">Pick a file once and the game keeps it up to date. It survives clearing the browser; open it from this screen to carry on.</div></div>${linked ? `<span class="tag idle">✓ ${esc(sf.name[Saves.current()])}</span>` : '<button class="btn grn" data-wl="file">Choose a file…</button>'}</div>`
          : `<div class="wlopt"><div class="grow"><b>Keep a copy</b><div class="small mute">Now and then use ☰ Menu → <b>Export</b> to download your realm as a file, or sign in to Cloud saves later.</div></div></div>`}</div>
        <div class="row end mt" style="gap:8px"><button class="btn ghost" data-wl="back">↩ Back</button><button class="btn ${linked || !can ? 'grn' : ''}" data-wl="begin">${linked || !can ? 'Begin' : 'Not now, begin'}</button></div>`;
    }
    if (step === 'saved') {
      const drive = Cloud.ready && Cloud.ready(), file = SaveFile && SaveFile.supported && SaveFile.has(Saves.current());
      const row = (icon, t, d) => `<div class="wlsave"><span class="wlsi">${icon}</span><div><b>${t}</b><div class="small mute">${d}</div></div></div>`;
      return top + `<p class="wlintro"><b>Your game saves itself.</b> There is no save button to remember.</p>
        <div class="wlsaves">
          ${row('⟳', 'Every 30 seconds', 'and at each dawn in the game, and the moment you close or leave the tab.')}
          ${drive ? row('☁', 'To your Google Drive', 'every 2 minutes and when you leave, so any computer you sign in on picks up where you left off.') : row('🖥', 'In this browser', 'kept when you close it. Sign in to Cloud saves from ☰ Menu any time to carry it to other devices.')}
          ${file ? row('💾', 'To your save file', 'about once a minute, on this computer.') : ''}
          ${row('🛟', 'Backups too', 'every 5 minutes, every hour and every day. ☰ Menu → Saves can roll back if something ever goes wrong.')}
        </div>
        <div class="row end mt"><button class="btn grn" data-wl="go">Got it, begin ⟶</button></div>`;
    }
    return '';
  }
  function render() { const c = document.querySelector('#welcome .wlcard'); if (c) c.innerHTML = html(); }

  function show(cb) {
    done = cb || null; step = 'start'; busy = '';
    { Cloud.hold = true; Cloud.preload(); Cloud.onChange = onCloud; }
    let el = document.getElementById('welcome'); if (!el) { el = document.createElement('div'); el.id = 'welcome'; el.innerHTML = '<div class="wlcard glass"></div>'; document.body.appendChild(el); }
    document.getElementById('nationPick')?.remove(); render();
  }
  // before the first game begins, one short card on how saving works
  function finish() {
    // the 'Just play' screen already explains saving, so it goes straight in; every other path gets the saving card once
    if (step !== 'saved' && step !== 'local' && document.getElementById('welcome')) { step = 'saved'; return render(); }
    localStorage.setItem(KEY, String(Date.now()));
    document.getElementById('welcome')?.remove();
    { Cloud.hold = false; Cloud.onChange = null; if (Cloud.ready()) Cloud.queue('manual'); }
    const cb = done; done = null; if (cb) cb();
  }
  // Google answered: continue a realm from Drive, or carry on with a new one
  function onCloud() {
    if (!document.getElementById('welcome') || step !== 'start') return render();
    if (!Cloud.ready()) { busy = ''; return render(); }
    Cloud.refresh().then(() => { if (Cloud.away().length) { step = 'drive'; render(); } else { notify(`☁ Signed in${Cloud.email() ? ' as ' + Cloud.email() : ''}. Your realm is kept in your Google Drive.`, 'good'); busy = ''; finish(); } }).catch(e => { Cloud.err = e.message; busy = ''; render(); });
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('#welcome [data-wl]'); if (!b) return; e.preventDefault(); const a = b.dataset.wl;
    if (a === 'signin') { busy = 'signin'; Cloud.err = ''; render(); Cloud.signIn(); setTimeout(() => { if (busy === 'signin' && !Cloud.ready()) { busy = ''; render(); } }, 60000); return; }
    if (a === 'create') { window.open('https://accounts.google.com/signup', '_blank', 'noopener'); busy = 'created'; return render(); }
    if (a === 'skip') { step = 'local'; SaveFile.persist(); return render(); }
    if (a === 'back') { step = 'start'; return render(); }
    if (a === 'file') { SaveFile.link().then(n => { notify('💾 Saving to ' + n + ' on this computer', 'good'); render(); }).catch(err => { if (err.name !== 'AbortError') notify(err.message, 'bad'); }); return; }
    if (a === 'begin') return finish();
    if (a === 'go') return finish();
    if (a === 'continue') { leaving(); Cloud.hold = false; Cloud.play(b.dataset.id).catch(err => { window.__noSave = false; localStorage.removeItem(DROP); notify(err.message, 'bad'); }); return; }
    if (a === 'open') { SaveFile.openFile().then(r => { leaving(); notify(`Opened “${r.title}” (Day ${r.day}, City Level ${r.keep})`, 'good'); Saves.switchTo(r.id); }).catch(err => { if (err.name !== 'AbortError') notify('That file cannot be used: ' + err.message, 'bad'); }); return; }
  });

  // the tutorial waits for the welcome screen
  const _boot = Tut.boot;
  Tut.boot = function () { if (needed()) show(() => _boot()); else _boot(); };
  return { show, needed, finish, get step() { return step; }, KEY };
})();
