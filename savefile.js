/* Emberveil: a save file on the player's own computer, kept up to date.

   Browser storage (localStorage, IndexedDB) is wiped when a player clears their
   browser's site data. A real file on disk is not. Where the browser supports the
   File System Access API (Chrome, Edge, Opera on desktop), the player can pick a
   file once; the game then rewrites it at most once a minute, on Save now and when
   the page closes. The file is an ordinary export (.emberveil.json), so Import and
   "Open a save file" on the welcome screen both read it.

   Browsers ask again for permission to write after a restart: a small
   "Resume saving to file" button appears, one click and it carries on.
   Also asks the browser to treat the game's storage as persistent, so it is not
   cleaned up automatically when the disk runs low. */
const SaveFile = (() => {
  const supported = typeof window.showSaveFilePicker === 'function' && window.isSecureContext;
  const DB = 'emberveil-file', ST = 'h', EVERY = 60000;
  const F = { supported, last: 0, err: '', perm: {}, name: {}, persisted: null };
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); }; }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }); };
  const getH = id => supported && id ? tx('readonly', s => s.get(id)).catch(() => null) : Promise.resolve(null);
  const setH = (id, h) => tx('readwrite', s => s.put(h, id));
  const delH = id => tx('readwrite', s => s.delete(id));

  // persistent storage: protects against automatic eviction (not against the player clearing data)
  F.persist = async () => { try { if (navigator.storage && navigator.storage.persist) F.persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { F.persisted = false; } return F.persisted; };
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(v => F.persisted = v).catch(() => { });

  const title = id => ((Saves.list().find(s => s.id === id) || {}).title) || 'Realm';
  F.textFor = id => { const b = Saves._.readSlot(id).best; if (!b) throw new Error('nothing saved yet'); return Saves._.fileFor(b.raw, title(id)).text; };
  const slug = s => (s || 'realm').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'realm';
  async function writeTo(h, id) { const w = await h.createWritable(); await w.write(F.textFor(id)); await w.close(); F.last = Date.now(); F.err = ''; }
  async function state(id) {
    const h = await getH(id); if (!h) { F.perm[id] = null; return null; }
    F.name[id] = h.name; try { F.perm[id] = await h.queryPermission({ mode: 'readwrite' }); } catch (e) { F.perm[id] = 'prompt'; }
    return h;
  }

  // must run inside a click
  F.link = async (id = Saves.current()) => {
    if (!supported) throw new Error('this browser cannot keep a save file; use Export instead');
    Saves.save('manual');
    const h = await window.showSaveFilePicker({ suggestedName: `${slug(title(id))}.emberveil.json`, types: [{ description: 'Emberveil save', accept: { 'application/json': ['.json'] } }] });
    await setH(id, h); F.perm[id] = 'granted'; F.name[id] = h.name; await writeTo(h, id); F.persist(); redraw(); return h.name;
  };
  F.resume = async (id = Saves.current()) => { const h = await getH(id); if (!h) return; F.perm[id] = await h.requestPermission({ mode: 'readwrite' }); if (F.perm[id] === 'granted') { Saves.save('manual'); await writeTo(h, id); } redraw(); };
  F.unlink = async (id = Saves.current()) => { await delH(id); F.perm[id] = null; delete F.name[id]; redraw(); };
  F.has = id => !!F.name[id];

  let lastQ = 0, busy = false;
  F.queue = reason => {
    const id = Saves.current(); if (!supported || busy || window.__noSave || !id) return;
    const now = Date.now(); if (!(reason === 'manual' || reason === 'leave' || now - lastQ > EVERY)) return;
    lastQ = now; busy = true;
    state(id).then(h => h && F.perm[id] === 'granted' ? writeTo(h, id) : null).catch(e => { F.err = e.message; }).finally(() => { busy = false; chip(); });
  };

  // "Open a save file": read an exported file and carry on with it (keeping its own game id), linking it for future saves
  F.openFile = async () => {
    let h = null, text;
    if (supported && typeof window.showOpenFilePicker === 'function') { [h] = await window.showOpenFilePicker({ types: [{ description: 'Emberveil save', accept: { 'application/json': ['.json'], 'text/plain': ['.txt'] } }] }); text = await (await h.getFile()).text(); }
    else text = await new Promise((res, rej) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.txt,application/json'; i.onchange = async () => i.files[0] ? res(await i.files[0].text()) : rej(new Error('no file chosen')); i.click(); });
    const p = Saves.parseImport(text);   // throws with a plain reason if the file is damaged
    const id = (p.head && p.head.slot) || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    Saves.adopt(id, p.title, p.raw);
    if (h) { try { if ((await h.requestPermission({ mode: 'readwrite' })) === 'granted') await setH(id, h); } catch (e) { } }
    return { id, title: p.title, day: Math.floor(p.data.t / DAY) + 1, keep: p.data.b.keep };
  };

  /* ---------- Saves menu row and the resume chip ---------- */
  function rowHTML() {
    const id = Saves.current(), n = F.name[id], p = F.perm[id];
    const keep = F.persisted ? 'Browser storage is marked persistent, so the browser will not clean it up on its own.' : '';
    if (!supported) return `<div class="small mt svfile"><span class="mute">Clearing this browser's site data erases games kept only here. Sign in to Cloud saves, or Export now and then. ${keep}</span></div>`;
    if (!n) return `<div class="small mt svfile"><div class="row sp"><span class="mute grow">Clearing this browser's site data erases games kept only here. A save file on your computer survives that. ${keep}</span><button class="btn sm" data-sf="link">💾 Keep a save file…</button></div></div>`;
    return `<div class="small mt svfile"><div class="row sp"><span class="grow">💾 Saving to <b>${esc(n)}</b> on this computer${p === 'granted' ? (F.last ? ' · last written ' + ago(F.last) : '') : ' · <span style="color:var(--gold,#f2c14e)">paused until you allow it again</span>'}${F.err ? ' · <span style="color:var(--red,#ff6b5e)">' + esc(F.err) + '</span>' : ''}</span>${p === 'granted' ? '' : '<button class="btn grn sm" data-sf="resume">Resume</button>'}<button class="btn ghost sm" data-sf="unlink">Stop</button></div></div>`;
  }
  function redraw() { const r = document.querySelector('#modalCard .svfile'); if (r) r.outerHTML = rowHTML(); chip(); }
  F.rowHTML = rowHTML;
  if (typeof openSaves === 'function') {
    const _os = openSaves;
    openSaves = function () { const r = _os.apply(this, arguments); const d = document.querySelector('#modalCard .svdisk'); if (d && !document.querySelector('#modalCard .svfile')) { d.insertAdjacentHTML('afterend', rowHTML()); state(Saves.current()).then(redraw).catch(() => { }); } return r; };
  }
  function chip() {
    const id = Saves.current(); let el = document.getElementById('fileChip');
    const show = supported && id && F.name[id] && F.perm[id] === 'prompt' && !window.__noSave && !document.getElementById('welcome');
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'fileChip'; el.className = 'btn sm'; el.dataset.sf = 'resume'; el.title = 'Browsers ask again after a restart before a page may write to a file.'; document.body.appendChild(el); }
    el.textContent = `💾 Resume saving to ${F.name[id]}`;
  }
  setTimeout(() => state(Saves.current()).then(chip).catch(() => { }), 3000);
  setInterval(chip, 5000);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sf]'); if (!b) return; const a = b.dataset.sf;
    const fail = err => { if (err && err.name === 'AbortError') return; F.err = err.message; notify(err.message, 'bad'); redraw(); };
    if (a === 'link') F.link().then(n => notify('💾 Saving to ' + n + ' on this computer', 'good')).catch(fail);
    if (a === 'resume') F.resume().then(() => { if (F.perm[Saves.current()] === 'granted') notify('💾 Saving to file again', 'good'); }).catch(fail);
    if (a === 'unlink') { if (confirm('Stop writing to the save file? The file stays on your computer as it is now.')) F.unlink().catch(fail); }
  });

  const _save = Saves.save; Saves.save = function (reason = 'auto') { const ok = _save.call(Saves, reason); if (ok) F.queue(reason); return ok; };
  return F;
})();
