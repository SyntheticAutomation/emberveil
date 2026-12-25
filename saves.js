/* Emberveil: save slots and save protection.
   Up to 10 titled games live in localStorage; the game you are playing autosaves
   every 30 seconds, at each in-game dawn and when you leave the page.

   Protection (format EVS2):
   - Every save is a one-line header (format, schema, time, build, checksum, length)
     followed by the game data. A save that is cut short or changed fails its check.
   - Each slot keeps two copies, "a" and "b". A new save goes into the copy that is
     not current, is read back, and only then is the old copy removed, so a crash or
     a full disk in the middle of a save never destroys the last good one.
   - Data carries a schema number; older saves are migrated step by step on load,
     and saves from a newer build are refused instead of being overwritten.
   - Rotating backups in IndexedDB (gzip): every 5 minutes (12 kept), hourly (24),
     daily (30), manual saves (10), plus safety copies made before a restore or an
     import, damaged copies, and the final state of deleted games.
   - When serve.py is running, a copy also goes to disk outside the game folder.
   - If no good copy can be read on start, a recovery screen offers the backups.
   - Only one browser tab saves a given game at a time. */
if (/[?&]nosave\b/.test(location.search)) window.__noSave = true;   // testing: open the game without ever writing its save
const Saves = (() => {
  const INDEX = 'emberveil.slots.v1', CUR = 'emberveil.current', SLOT = id => 'emberveil.slot.' + id, MAX = 10;
  const GEN = (id, g) => SLOT(id) + '.' + g, LOCK = id => 'emberveil.lock.' + id;
  const SCHEMA = 2, FORMAT = 'EVS2', FILE = 'emberveil-save-file';
  const read = () => { try { return JSON.parse(localStorage.getItem(INDEX)) || []; } catch (e) { return []; } };
  const write = list => localStorage.setItem(INDEX, JSON.stringify(list));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const build = () => window.BUILD || 'dev';
  const TAB = newId();

  /* ---------- format: checksum, schema, validation ---------- */
  function hash(s) { // cyrb53: fast 53-bit checksum, enough to catch truncation and damage
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  // each entry turns schema N into N+1; add one whenever the save data changes shape
  const MIGRATIONS = {
    1: d => { d.schema = 2; return d; },   // 1 → 2: only adds the schema number
  };
  function migrate(d) {
    let v = d.schema || 1;
    if (v > SCHEMA) throw new Error(`it was made by a newer version of Emberveil (save format ${v}; this build reads up to ${SCHEMA})`);
    while (v < SCHEMA) { if (!MIGRATIONS[v]) throw new Error(`no upgrade path from save format ${v}`); d = MIGRATIONS[v](d); v = d.schema; }
    return d;
  }
  function validate(d) { // structural checks on serialized data; returns plain-English problems
    const num = x => typeof x === 'number' && isFinite(x), p = [];
    if (!d || typeof d !== 'object') return ['not a saved game'];
    if (!num(d.t) || d.t < 0) p.push('game clock');
    if (!num(d.seed)) p.push('world seed');
    if (!d.b || !num(d.b.keep) || d.b.keep < 1 || d.b.keep > MAX_LV) p.push('City Level');
    if (!d.res || !RES.every(r => num(d.res[r]))) p.push('resources');
    if (typeof d.explored !== 'string' || (d.explored[0] !== 'r' && ![150 * 150, FOG * FOG].includes(d.explored.length))) p.push('map exploration');
    if (!Array.isArray(d.cmds)) p.push('commanders');
    if (!d.troops || typeof d.troops !== 'object') p.push('troops');
    return p;
  }
  const plain = () => ({ ...G, explored: encodeFog(G.explored), schema: SCHEMA });
  function wrap(P, meta = {}) {
    const h = { f: FORMAT, v: SCHEMA, at: Date.now(), build: build(), sum: hash(P), len: P.length, ...meta };
    return JSON.stringify(h) + '\n' + P;
  }
  // raw text → { head, data, P }; throws an Error whose message says what is wrong
  function unwrap(raw) {
    if (typeof raw !== 'string' || !raw.length) throw new Error('the save is empty');
    let head, P;
    if (raw.startsWith('{"f":"')) {
      const i = raw.indexOf('\n'); if (i < 0) throw new Error('the save header is incomplete');
      try { head = JSON.parse(raw.slice(0, i)); } catch (e) { throw new Error('the save header is unreadable'); }
      if (head.f !== FORMAT) throw new Error(`unknown save format "${head.f}"`);
      P = raw.slice(i + 1);
      if (P.length !== head.len) throw new Error(`the save is cut short (${P.length} of ${head.len} characters)`);
      if (hash(P) !== head.sum) throw new Error('the checksum does not match: the data was damaged or edited');
    } else { head = { f: 'legacy', v: 1, at: 0 }; P = raw; }   // saves from before build 20261215a
    let d; try { d = JSON.parse(P); } catch (e) { throw new Error('the game data is not readable'); }
    d = migrate(d);
    const bad = validate(d); if (bad.length) throw new Error('missing or invalid: ' + bad.join(', '));
    return { head, data: d, P };
  }
  const tryUnwrap = raw => { try { return unwrap(raw); } catch (e) { return { err: e.message }; } };

  /* ---------- the two-copy slot ---------- */
  function readSlot(id) {
    const all = [];
    for (const [k, g] of [[SLOT(id), 'legacy'], [GEN(id, 'a'), 'a'], [GEN(id, 'b'), 'b']]) {
      const raw = localStorage.getItem(k); if (raw == null) continue;
      all.push({ k, g, raw, ...tryUnwrap(raw) });
    }
    const ok = all.filter(x => !x.err).sort((a, b) => b.head.at - a.head.at);
    return { best: ok[0] || null, all };
  }
  // write raw into the copy that is not current, read it back, then drop the others
  function writeSlot(id, raw) {
    const list = read(), m = list.find(s => s.id === id);
    let cur = m && m.gen; if (!cur) cur = localStorage.getItem(GEN(id, 'a')) != null ? 'a' : 'b';
    const g = cur === 'a' ? 'b' : 'a', k = GEN(id, g);
    try { localStorage.setItem(k, raw); }
    catch (e) { // storage full: make room by dropping a pre-EVS2 copy if a newer good copy exists, then try once more
      if (localStorage.getItem(SLOT(id)) != null && localStorage.getItem(GEN(id, cur)) != null) { localStorage.removeItem(SLOT(id)); localStorage.setItem(k, raw); } else throw e;
    }
    if (localStorage.getItem(k) !== raw) throw new Error('the browser did not keep the save');
    if (m) { m.gen = g; write(list); }
    localStorage.removeItem(GEN(id, cur)); localStorage.removeItem(SLOT(id));
    return g;
  }

  /* ---------- one tab saves a game at a time ---------- */
  const lockHolder = id => { try { const l = JSON.parse(localStorage.getItem(LOCK(id)) || 'null'); return l && l.tab !== TAB && Date.now() - l.at < 10000 ? l : null; } catch (e) { return null; } };
  function heartbeat() { const id = api.current(); if (!id || window.__noSave) return; if (!lockHolder(id)) localStorage.setItem(LOCK(id), JSON.stringify({ tab: TAB, at: Date.now() })); }
  setInterval(heartbeat, 3000);
  addEventListener('pagehide', () => { const id = api.current(); try { const l = JSON.parse(localStorage.getItem(LOCK(id)) || 'null'); if (l && l.tab === TAB) localStorage.removeItem(LOCK(id)); } catch (e) { } });

  /* ---------- rotating backups in IndexedDB ---------- */
  const Backups = (() => {
    const DB = 'emberveil-backups', ST = 'snaps';
    const KEEP = { roll: 12, hour: 24, day: 30, manual: 10, safety: 10, damaged: 10, deleted: 10 };
    const LABEL = { roll: 'Every 5 minutes', hour: 'Hourly', day: 'Daily', manual: 'Manual save', safety: 'Safety copy', damaged: 'Damaged copy', deleted: 'Deleted game' };
    let dbp = null;
    const ok = () => typeof indexedDB !== 'undefined';
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore(ST, { keyPath: 'k' }); s.createIndex('slot', 'slot'); };
      r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
    }));
    const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const done = t => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); });
    async function pack(s) { if (!window.CompressionStream) return s; return await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); }
    async function unpack(v) { if (typeof v === 'string') return v; return await new Response(v.stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
    async function list(slot) {
      if (!ok()) return []; const db = await open(), s = db.transaction(ST).objectStore(ST);
      const all = await req(slot ? s.index('slot').getAll(slot) : s.getAll());
      return all.map(({ raw, ...m }) => m).sort((a, b) => b.at - a.at);
    }
    async function get(k) { const db = await open(); const r = await req(db.transaction(ST).objectStore(ST).get(k)); return r ? { ...r, raw: await unpack(r.raw) } : null; }
    async function del(keys) { if (!keys.length) return; const db = await open(), t = db.transaction(ST, 'readwrite'), s = t.objectStore(ST); for (const k of keys) s.delete(k); await done(t); }
    async function prune(slot, kind) {
      const old = (await list(slot)).filter(r => r.kind === kind).slice(KEEP[kind] || 10);
      await del(old.map(r => r.k));
    }
    // bucket: records in the same bucket replace each other (hourly and daily keep the latest of their hour or day)
    async function put(slot, kind, raw, meta = {}, bucket) {
      if (!ok()) return null; const at = Date.now(), k = `${slot}|${kind}|${bucket != null ? bucket : at}`;
      const rec = { k, slot, kind, at, size: raw.length, build: build(), ...meta, raw: await pack(raw) };
      const db = await open(), t = db.transaction(ST, 'readwrite'); t.objectStore(ST).put(rec); await done(t);
      await prune(slot, kind); return k;
    }
    const lastRoll = {};
    async function rotate(slot, raw, meta, force) {
      const now = Date.now(); if (!force && lastRoll[slot] && now - lastRoll[slot] < 300000) return false;
      lastRoll[slot] = now; const d = new Date(now), day = d.toISOString().slice(0, 10), hour = day + 'T' + String(d.getUTCHours()).padStart(2, '0');
      await put(slot, 'roll', raw, meta); await put(slot, 'hour', raw, meta, hour); await put(slot, 'day', raw, meta, day);
      return true;
    }
    async function count(slot) { const l = await list(slot); return { n: l.length, last: l[0] ? l[0].at : 0 }; }
    return { put, get, list, del, rotate, count, LABEL, KEEP, ok, _lastRoll: lastRoll };
  })();

  /* ---------- optional copy on disk, through serve.py ---------- */
  const Disk = (() => {
    const H = { 'X-Emberveil': '1' };
    const D = { ok: null, dir: '', last: 0, err: '' };
    D.enabled = () => localStorage.getItem('emberveil.disk') !== 'off';
    D.setEnabled = on => on ? localStorage.removeItem('emberveil.disk') : localStorage.setItem('emberveil.disk', 'off');
    D.local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // the disk API only exists on serve.py, on this computer
    D.probe = async () => {
      if (!D.local) { D.ok = false; return false; }
      try { const r = await fetch('/api/ping', { headers: H, cache: 'no-store' }); const j = r.ok ? await r.json() : null; D.ok = !!(j && j.emberveil === 1); D.dir = j ? j.dir : ''; }
      catch (e) { D.ok = false; }
      return D.ok;
    };
    D.put = async (slot, raw, kind = 'auto') => {
      if (D.ok === null) await D.probe(); if (!D.ok) return false;
      try { const r = await fetch(`/api/save?slot=${encodeURIComponent(slot)}&kind=${kind}`, { method: 'POST', headers: { ...H, 'Content-Type': 'text/plain' }, body: raw }); D.err = r.ok ? '' : await r.text(); if (r.ok) D.last = Date.now(); return r.ok; }
      catch (e) { D.err = e.message; return false; }
    };
    D.list = async slot => { if (D.ok === null) await D.probe(); if (!D.ok) return []; try { const r = await fetch(`/api/saves?slot=${encodeURIComponent(slot)}`, { headers: H, cache: 'no-store' }); return r.ok ? await r.json() : []; } catch (e) { return []; } };
    D.get = async (slot, name) => { const r = await fetch(`/api/save?slot=${encodeURIComponent(slot)}&name=${encodeURIComponent(name)}`, { headers: H, cache: 'no-store' }); if (!r.ok) throw new Error(await r.text()); return await r.text(); };
    D.remove = async slot => fetch(`/api/save?slot=${encodeURIComponent(slot)}`, { method: 'DELETE', headers: H });
    return D;
  })();
  Disk.probe();

  /* ---------- files: export and import ---------- */
  const slug = s => (s || 'realm').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'realm';
  function fileFor(raw, title) {
    const u = unwrap(raw), d = u.data;
    const text = JSON.stringify({ format: FILE, v: SCHEMA, title, exported: new Date().toISOString(), build: build(), day: Math.floor(d.t / DAY) + 1, keep: d.b.keep, save: raw });
    const date = new Date().toISOString().slice(0, 10);
    return { text, name: `${slug(title)}-day${Math.floor(d.t / DAY) + 1}-${date}.emberveil.json` };
  }
  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  // accepts an exported file, a bare EVS2 save, or an old raw save; returns { title, raw, data, head } or throws
  function parseImport(text) {
    let title = 'Imported realm', raw = text;
    if (typeof text !== 'string' || !text.trim()) throw new Error('the file is empty');
    if (text.startsWith('{"format"')) {
      let f; try { f = JSON.parse(text); } catch (e) { throw new Error('the file is not readable (it may be cut short)'); }
      if (f.format !== FILE) throw new Error('this is not an Emberveil save file');
      raw = f.save; title = f.title || title;
    }
    const u = unwrap(raw);
    return { title, raw, data: u.data, head: u.head };
  }

  /* ---------- the slot list ---------- */
  function migrateOldKey() { // the very first single-save format becomes slot one
    const list = read(); if (list.length) return;
    const old = localStorage.getItem(SAVE_KEY); if (!old) return;
    const id = newId(); localStorage.setItem(SLOT(id), old);
    let day = 1; try { day = Math.floor(JSON.parse(old).t / DAY) + 1; } catch (e) { }
    write([{ id, title: 'The Ashen Reach', day, power: 0, savedAt: Date.now(), created: Date.now() }]);
    localStorage.setItem(CUR, id); localStorage.removeItem(SAVE_KEY);
  }
  migrateOldKey();
  let pendingTitle = null, warned = {};
  const warnOnce = (k, msg) => { if (warned[k]) return; warned[k] = 1; if (typeof notify === 'function') notify(msg, 'bad'); console.warn(msg); };
  const metaOf = (d, title) => ({ title, day: Math.floor(d.t / DAY) + 1, keep: d.b.keep });
  function addSlot(title, raw, data) {
    const list = read(); if (list.length >= MAX) throw new Error(`all ${MAX} save slots are used; delete one first`);
    const id = newId(); list.push({ id, title: title.slice(0, 40), day: Math.floor(data.t / DAY) + 1, keep: data.b.keep, power: 0, savedAt: Date.now(), created: Date.now() }); write(list);
    writeSlot(id, wrap(unwrap(raw).P, { slot: id })); return id;
  }

  const api = {
    MAX, SCHEMA, Backups, Disk,
    list: () => read().sort((a, b) => b.savedAt - a.savedAt),
    current: () => localStorage.getItem(CUR),
    currentMeta() { return read().find(s => s.id === api.current()) || null; },
    get readOnly() { const id = api.current(); return !!(id && lockHolder(id)); },
    // kept for old callers: the newest good copy of the current game, or null
    loadCurrent() { const id = api.current(); if (!id) return null; const { best } = readSlot(id); return best ? best.data : null; },
    // what boot() starts from: saved data, null for a new game; a damaged save opens the recovery screen instead
    async boot() {
      if (window.__noSave && /[?&]fresh\b/.test(location.search)) return null;   // testing: a brand-new realm that is never saved
      const id = api.current(); if (!id) return null;
      const { best, all } = readSlot(id), known = read().some(s => s.id === id);
      if (best) {
        for (const x of all) if (x.err) { console.warn(`A save copy (${x.g}) was damaged (${x.err}); the good copy was used.`); Backups.put(id, 'damaged', x.raw, { title: (api.currentMeta() || {}).title, why: x.err }).catch(() => { }); }
        return best.data;
      }
      if (!all.length && !known) return null;
      return api.recover(id, all.length ? all.map(x => x.err) : ['the saved data is missing from this browser']);
    },
    // full-screen recovery: lists every backup it can find; never deletes anything
    async recover(id, reasons) {
      window.__noSave = true;
      const meta = read().find(s => s.id === id) || { title: 'This realm' };
      for (const x of readSlot(id).all) if (x.err) await Backups.put(id, 'damaged', x.raw, { title: meta.title, why: x.err }).catch(() => { });
      const opts = [];
      for (const r of await Backups.list(id).catch(() => [])) { if (r.kind === 'damaged') continue; const b = await Backups.get(r.k); const u = tryUnwrap(b.raw); opts.push({ src: 'browser', label: Backups.LABEL[r.kind] || r.kind, at: r.at, raw: b.raw, u }); }
      for (const f of await Disk.list(id)) { try { const raw = await Disk.get(id, f.name); opts.push({ src: 'disk', label: 'On disk: ' + f.name, at: f.mtime * 1000, raw, u: tryUnwrap(raw) }); } catch (e) { } }
      opts.sort((a, b) => b.at - a.at);
      const good = opts.filter(o => !o.u.err);
      const el = document.createElement('div'); el.id = 'recovery';
      const row = (o, i) => `<div class="rcrow ${o.u.err ? 'bad' : ''}"><div class="grow"><b>${o.label}</b> · ${new Date(o.at).toLocaleString()}<div class="small mute">${o.u.err ? 'Unusable: ' + esc(o.u.err) : `Day ${Math.floor(o.u.data.t / DAY) + 1} · City Level ${o.u.data.b.keep} · build ${esc(o.u.head.build || '?')}`}</div></div>${o.u.err ? '' : `<button class="btn ${i === 0 ? 'grn' : ''}" data-rc="restore" data-i="${opts.indexOf(o)}">Restore</button>`}</div>`;
      el.innerHTML = `<div class="rccard glass"><div class="h big" style="font-size:22px">${esc(meta.title)} needs attention</div>
        <p>The latest save could not be opened: ${reasons.map(esc).join('; ')}.</p>
        <p class="small mute">Nothing has been deleted. The damaged copy is kept in your backups and you can download it below.</p>
        <div class="sect">${good.length ? 'Backups you can restore (newest first)' : 'No usable backup was found'}</div>
        <div class="rclist">${opts.map(row).join('') || '<div class="small mute">This browser has no backups of this game yet.</div>'}</div>
        <div class="row mt" style="flex-wrap:wrap;gap:8px"><button class="btn ghost" data-rc="damaged">⇩ Download the damaged save</button><button class="btn ghost" data-rc="import">⇧ Import a save file…</button><button class="btn ghost" data-rc="new">Start a new game (keeps this one)</button></div></div>`;
      document.body.appendChild(el);
      el.addEventListener('click', async e => {
        const b = e.target.closest('[data-rc]'); if (!b) return; const a = b.dataset.rc;
        if (a === 'restore') { const o = opts[+b.dataset.i]; writeSlot(id, wrap(o.u.P, { slot: id })); const list = read(), m = list.find(s => s.id === id); if (m) { Object.assign(m, metaOf(o.u.data, m.title), { savedAt: Date.now() }); write(list); } location.reload(); }
        if (a === 'damaged') { const x = readSlot(id).all[0]; if (x) download(`${slug(meta.title)}-damaged-${new Date().toISOString().slice(0, 10)}.txt`, x.raw); else alert('There is no damaged copy left in this browser.'); }
        if (a === 'import') api.pickImport(r => { if (r.err) return alert('That file cannot be used: ' + r.err); localStorage.setItem(CUR, r.id); location.reload(); });
        if (a === 'new') { localStorage.removeItem(CUR); location.reload(); }
      });
      return new Promise(() => { });   // the page reloads from one of the buttons above
    },
    ensureSlot() {
      let id = api.current(), list = read();
      if (id && list.some(s => s.id === id)) return id;
      id = newId(); const title = pendingTitle || localStorage.getItem('emberveil.newTitle') || `Realm ${list.length + 1}`;
      localStorage.removeItem('emberveil.newTitle');
      list.push({ id, title, day: 1, power: 0, savedAt: Date.now(), created: Date.now() });
      while (list.length > MAX) list.splice(list.findIndex(s => s.id !== id), 1); // never happens via the UI, which asks first
      write(list); localStorage.setItem(CUR, id); return id;
    },
    save(reason = 'auto') {
      if (window.__noSave || typeof G === 'undefined' || !G) return false;
      const id = api.ensureSlot();
      if (lockHolder(id)) { warnOnce('tab', 'This game is open in another tab. This tab will not save, so the other tab\'s progress stays safe.'); return false; }
      let o, P; try { o = plain(); P = JSON.stringify(o); } catch (e) { warnOnce('ser', 'Could not save: ' + e.message); return false; }
      const bad = validate(o); if (bad.length) { warnOnce('val', `Save skipped: the game state looks damaged (${bad.join(', ')}). Your last good save is untouched.`); return false; }
      const raw = wrap(P, { slot: id, day: Math.floor(o.t / DAY) + 1, keep: o.b.keep });
      try { writeSlot(id, raw); }
      catch (e) { notify('Could not save: browser storage is full. Delete an old game in the Saves menu, or export this one.', 'bad'); return false; }
      localStorage.setItem(LOCK(id), JSON.stringify({ tab: TAB, at: Date.now() }));
      const list = read(), m = list.find(s => s.id === id);
      if (m) { m.day = Math.floor(G.t / DAY) + 1; m.power = typeof realmPower === 'function' ? Math.round(realmPower()) : 0; m.keep = G.b.keep; m.savedAt = Date.now(); m.auto = reason === 'auto'; m.captain = G.captain ? G.captain.name : ''; write(list); }
      api.lastSave = Date.now();
      const bm = { title: m ? m.title : '', day: Math.floor(o.t / DAY) + 1, keep: o.b.keep };
      const manual = reason === 'manual';
      (async () => {
        const rolled = await Backups.rotate(id, raw, bm, false);
        if (manual) await Backups.put(id, 'manual', raw, bm);
        if (Disk.enabled() && (rolled || manual || reason === 'leave')) await Disk.put(id, raw, manual ? 'manual' : 'auto');
      })().catch(e => warnOnce('bk', 'Backup failed: ' + e.message));
      return true;
    },
    saveAs(title) {
      const list = read(); if (list.length >= MAX) return false;
      const id = newId(); list.push({ id, title, day: 1, power: 0, savedAt: Date.now(), created: Date.now() }); write(list);
      localStorage.setItem(CUR, id); api.save('manual'); return true;
    },
    rename(id, title) { const list = read(), m = list.find(s => s.id === id); if (m) { m.title = title.slice(0, 40); write(list); } },
    remove(id) {
      const m = read().find(s => s.id === id), { best } = readSlot(id);
      if (best) Backups.put(id, 'deleted', best.raw, { title: m ? m.title : '', day: Math.floor(best.data.t / DAY) + 1, keep: best.data.b.keep }).catch(() => { });
      write(read().filter(s => s.id !== id)); for (const k of [SLOT(id), GEN(id, 'a'), GEN(id, 'b'), LOCK(id)]) localStorage.removeItem(k);
      if (api.current() === id) localStorage.removeItem(CUR);
    },
    load(id) { api.save('auto'); window.__noSave = true; localStorage.setItem(CUR, id); location.reload(); },
    newGame(title, replaceId) {
      api.save('auto'); if (replaceId) api.remove(replaceId);
      window.__noSave = true; localStorage.removeItem(CUR); localStorage.setItem('emberveil.newTitle', (title || '').slice(0, 40) || `Realm ${read().length + 1}`); location.reload();
    },
    /* export / import / restore */
    exportCurrent() {
      const m = api.currentMeta() || { title: 'Realm' }; const P = JSON.stringify(plain());
      const f = fileFor(wrap(P, { slot: api.current() }), m.title); download(f.name, f.text); return f.name;
    },
    async exportBackup(k) { const r = await Backups.get(k); const f = fileFor(r.raw, (r.title || 'Realm') + ' (backup)'); download(f.name, f.text); return f.name; },
    parseImport,
    // put a save into the slot with this exact id (a copy from Google Drive keeps its id, so it keeps syncing to the same file)
    adopt(id, title, raw) {
      const u = unwrap(raw), list = read(); let m = list.find(s => s.id === id);
      if (!m) { if (list.length >= MAX) throw new Error(`all ${MAX} save slots are used; delete one first`); m = { id, title: (title || 'Realm').slice(0, 40), power: 0, created: Date.now() }; list.push(m); }
      Object.assign(m, metaOf(u.data, m.title), { savedAt: Date.now() }); write(list);
      writeSlot(id, raw); return id;
    },
    switchTo(id) { api.save('auto'); window.__noSave = true; localStorage.setItem(CUR, id); location.reload(); },
    importText(text) { const p = parseImport(text); const id = addSlot(p.title + ' (imported)', p.raw, p.data); return { id, title: p.title, day: Math.floor(p.data.t / DAY) + 1, keep: p.data.b.keep }; },
    pickImport(cb) {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.txt,application/json';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { cb(api.importText(await f.text())); } catch (e) { cb({ err: e.message }); } };
      inp.click();
    },
    // put a backup back into its own slot (or a new slot if that game was deleted); a safety copy of the live game is made first
    async restore(k) {
      const r = await Backups.get(k); if (!r) throw new Error('that backup no longer exists');
      const u = unwrap(r.raw), list = read(), m = list.find(s => s.id === r.slot);
      if (!m) { const id = addSlot((r.title || 'Restored realm') + ' (restored)', r.raw, u.data); return { id, newSlot: true }; }
      if (r.slot === api.current() && typeof G !== 'undefined' && G) { const P = JSON.stringify(plain()); await Backups.put(r.slot, 'safety', wrap(P, { slot: r.slot }), { title: m.title, day: Math.floor(G.t / DAY) + 1, keep: G.b.keep, why: 'before a restore' }); }
      writeSlot(r.slot, wrap(u.P, { slot: r.slot })); Object.assign(m, metaOf(u.data, m.title), { savedAt: Date.now() }); write(read().map(s => s.id === m.id ? { ...s, ...m, gen: s.gen } : s));
      return { id: r.slot, newSlot: false };
    },
    // internals, for QA
    _: { hash, wrap, unwrap, validate, migrate, readSlot, writeSlot, fileFor, GEN, SLOT, LOCK, TAB, lockHolder, addSlot },
  };
  return api;
})();
