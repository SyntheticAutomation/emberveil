/* Emberveil: cloud saves in the player's own Google Drive.

   - Sign in with Google (Google Identity Services, in the browser; there is no
     server of ours). The only permission asked for is Drive's hidden *app data*
     folder: Emberveil can read and write its own files there and nothing else in
     the player's Drive. The account's email is shown so you know who is signed in.
   - Each game is one gzip file, emberveil-<slot>.evs, holding the same checksummed
     EVS2 save the browser keeps. Its appProperties carry the title, day, City Level,
     the save's time stamp and which device wrote it.
   - The game you are playing uploads at most every 2 minutes, on Save now and when
     you leave. Before each upload the Drive copy is checked: if another device saved
     there since this device last synced, nothing is overwritten and you choose which
     to keep (the other one goes to Backups as a safety copy).
   - A game that is in your Drive but not in this browser can be fetched with
     "Play here". It keeps its slot id, so both devices keep syncing the same file.
   - Google access tokens last about an hour and are kept in localStorage, so a
     reload inside that hour needs nothing. Otherwise the first click or key press
     after loading asks Google again with no prompt (its window opens and closes by
     itself for an account that already agreed). Only if that fails does a small
     "Reconnect" chip appear.

   CLOUD_CLIENT_ID is an OAuth *client ID*: it is public by design (it is sent to
   every browser) and is not a secret. Its allowed origins are set in Google Cloud. */
const CLOUD_CLIENT_ID = '450059787149-95elnel1fjnchk25t8ir5s52rakp2sdj.apps.googleusercontent.com';

const Cloud = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/drive.appdata openid email';
  const DRIVE = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
  const LS = 'emberveil.cloud', SS = 'emberveil.cloud.token', EVERY = 120000;
  const tokSet = v => { try { v ? localStorage.setItem(SS, v) : localStorage.removeItem(SS); sessionStorage.removeItem(SS); } catch (e) { } };
  const configured = !!CLOUD_CLIENT_ID;
  const C = { configured, files: null, busy: false, err: '', lastPush: 0, _test: false, hold: false, onChange: null };   // hold: the welcome screen is open, so nothing uploads yet
  let S; try { S = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { S = {}; }
  S.known = S.known || {}; S.conflict = S.conflict || {};
  const persist = () => { if (!C._test) localStorage.setItem(LS, JSON.stringify(S)); };
  if (!S.device) { S.device = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); persist(); }
  const devName = () => { const u = navigator.userAgent; const os = /Windows/.test(u) ? 'Windows' : /iPhone|iPad/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Linux|CrOS/.test(u) ? 'Linux' : 'a device'; const br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'a browser'; return `${br} on ${os}`; };

  let token = null, exp = 0, tc = null, asking = false, auto = false, autoFail = false;   // auto: a silent renewal is under way; autoFail: it failed, so show Reconnect
  try { const t = JSON.parse(localStorage.getItem(SS) || sessionStorage.getItem(SS) || 'null'); if (t && t.exp > Date.now() + 60000) { token = t.token; exp = t.exp; } } catch (e) { }
  C.ready = () => !!token && Date.now() < exp - 30000;
  C.on = () => !!S.on;
  C.email = () => S.email || '';

  /* ---------- Google sign-in ---------- */
  let gisP = null;
  const gis = () => gisP || (gisP = new Promise((res, rej) => {
    if (window.google && google.accounts && google.accounts.oauth2) return res();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisP = null; rej(new Error('Google sign-in could not load (offline, or blocked by an extension)')); };
    document.head.appendChild(s);
  }));
  C.preload = () => { if (configured) gis().then(client).catch(() => { }); };
  function client() {
    if (tc) return tc;
    tc = google.accounts.oauth2.initTokenClient({ client_id: CLOUD_CLIENT_ID, scope: SCOPE, callback: onToken, error_callback: e => { asking = false; if (auto) { auto = false; autoFail = true; return redraw(); } C.err = e && e.type === 'popup_closed' ? 'Sign-in window closed.' : 'Sign-in did not finish' + (e && e.type ? ' (' + e.type + ')' : '') + '.'; redraw(); } });
    return tc;
  }
  async function onToken(r) {
    asking = false; const wasAuto = auto; auto = false;
    if (!r || r.error || !r.access_token) { if (wasAuto) { autoFail = true; return redraw(); } C.err = 'Google did not grant access' + (r && r.error ? ' (' + r.error + ')' : '') + '.'; return redraw(); }
    if (google.accounts.oauth2.hasGrantedAllScopes && !google.accounts.oauth2.hasGrantedAllScopes(r, 'https://www.googleapis.com/auth/drive.appdata')) { C.err = 'Emberveil needs the "app data" permission to keep your saves in Drive. Sign in again and leave it ticked.'; return redraw(); }
    token = r.access_token; exp = Date.now() + (+r.expires_in || 3600) * 1000; C.err = ''; autoFail = false;
    tokSet(JSON.stringify({ token, exp }));
    const first = !S.on; S.on = true; persist();
    try { const u = await (await api('https://www.googleapis.com/oauth2/v3/userinfo')).json(); if (u.email) { S.email = u.email; persist(); } } catch (e) { }
    if (first) notify(`☁ Cloud saves on${S.email ? ' for ' + S.email : ''}`, 'good');
    await C.check().catch(e => { C.err = e.message; });
    redraw();
  }
  // must run inside a click: browsers only allow the Google window from a user's gesture
  C.signIn = (quiet) => {
    if (!configured) return notify('Cloud saves are not set up on this copy of the game.', 'bad');
    if (!(window.google && google.accounts && google.accounts.oauth2)) { C.preload(); return notify('Connecting to Google… try again in a moment.'); }
    if (asking) return; asking = true; auto = false; C.err = '';
    client().requestAccessToken({ prompt: quiet || S.on ? '' : 'consent', login_hint: S.email || undefined });
  };
  C.signOut = () => {
    if (token && window.google && google.accounts) try { google.accounts.oauth2.revoke(token, () => { }); } catch (e) { }
    token = null; exp = 0; tokSet(null); S.on = false; S.email = ''; S.known = {}; S.conflict = {}; C.files = null; persist();
    notify('Signed out. Your games stay in this browser and in your Google Drive.'); redraw();
  };

  /* ---------- Drive (app data folder only) ---------- */
  async function api(url, o = {}) {
    if (!C.ready()) throw new Error('not signed in');
    const r = await fetch(url, { ...o, headers: { ...(o.headers || {}), Authorization: 'Bearer ' + token } });
    if (r.status === 401) { token = null; exp = 0; tokSet(null); redraw(); throw new Error('Google sign-in expired'); }
    if (!r.ok) { let m = r.status + ''; try { const j = await r.json(); m = (j.error && j.error.message) || m; } catch (e) { } throw new Error('Google Drive: ' + m); }
    return r;
  }
  async function pack(s) { if (!window.CompressionStream) return new Blob([s]); return await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); }
  async function unpack(buf) { const b = new Uint8Array(buf); if (b[0] === 0x1f && b[1] === 0x8b) return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); return new TextDecoder().decode(b); }
  async function upload(method, url, meta, raw) {
    const bd = 'ev' + Math.random().toString(36).slice(2);
    const body = new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: application/gzip\r\n\r\n`, await pack(raw), `\r\n--${bd}--`]);
    return (await api(url, { method, headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body })).json();
  }
  const F = 'id,name,modifiedTime,size,appProperties';
  const Drive = {
    async list() { const q = encodeURIComponent("name contains 'emberveil-' and trashed = false"); const j = await (await api(`${DRIVE}?spaces=appDataFolder&pageSize=100&fields=files(${F})&q=${q}`)).json(); return j.files || []; },
    async meta(id) { return (await api(`${DRIVE}/${id}?fields=${F}`)).json(); },
    async get(id) { return unpack(await (await api(`${DRIVE}/${id}?alt=media`)).arrayBuffer()); },
    create: (name, raw, props) => upload('POST', `${UP}?uploadType=multipart&fields=${F}`, { name, parents: ['appDataFolder'], mimeType: 'application/gzip', appProperties: props }, raw),
    update: (id, raw, props) => upload('PATCH', `${UP}/${id}?uploadType=multipart&fields=${F}`, { appProperties: props }, raw),
    async remove(id) { await api(`${DRIVE}/${id}`, { method: 'DELETE' }); },
  };
  let B = Drive;

  /* ---------- sync ---------- */
  C.refresh = async () => { const l = await B.list(), m = {}; for (const f of l) { const s = f.appProperties && f.appProperties.slot; if (s && (!m[s] || +f.appProperties.at > +m[s].appProperties.at)) m[s] = f; } return C.files = m; };
  const bestOf = id => { const r = Saves._.readSlot(id); return r && r.best; };
  // upload one game unless the Drive copy holds progress from another device that this device has not seen
  C.push = async (slot, { force = false, best = bestOf(slot), title } = {}) => {
    if (!slot || !best) return 'none';
    if (!C.files) await C.refresh();
    let f = C.files[slot];
    if (f) { try { f = C.files[slot] = await B.meta(f.id); } catch (e) { if (!/404/.test(e.message)) throw e; f = C.files[slot] = null; } }
    const p = f && f.appProperties, at = best.head.at || 0;
    if (p && +p.at === at) { S.known[slot] = at; persist(); return 'same'; }
    if (!force && p && p.device !== S.device && +p.at > (S.known[slot] || 0)) { S.conflict[slot] = p; persist(); redraw(); return 'conflict'; }
    const m = Saves.list().find(s => s.id === slot) || {};
    const props = { slot, title: String(title || m.title || 'Realm').slice(0, 40), day: String(Math.floor(best.data.t / DAY) + 1), keep: String(best.data.b.keep), at: String(at), device: S.device, dname: devName(), build: String(window.BUILD || '') };
    const r = f ? await B.update(f.id, best.raw, props) : await B.create(`emberveil-${slot}.evs`, best.raw, props);
    C.files[slot] = { ...(f || {}), ...r, appProperties: props };
    S.known[slot] = at; delete S.conflict[slot]; persist(); C.lastPush = Date.now();
    return 'pushed';
  };
  let lastQ = 0;
  C.queue = reason => {
    if (!C.ready() || C.busy || C.hold || window.__noSave) return;
    const now = Date.now(); if (!(reason === 'manual' || reason === 'leave' || now - lastQ > EVERY)) return;
    lastQ = now; C.busy = true;
    C.push(Saves.current()).then(r => { if (r === 'conflict') askConflict(Saves.current()); if (r === 'pushed' && reason === 'manual') notify('☁ Saved to Google Drive', 'good'); }).catch(e => { C.err = e.message; }).finally(() => { C.busy = false; redraw(); });
  };
  // after signing in: is the Drive copy of this game newer, from another device?
  C.check = async () => {
    await C.refresh(); const id = Saves.current(); if (!id) return;
    const f = C.files[id], best = bestOf(id); if (!f) return best && !C.hold ? C.push(id) : null;
    const p = f.appProperties, lAt = best ? best.head.at : 0;
    if (+p.at === lAt) { S.known[id] = lAt; persist(); return 'same'; }
    if (p.device !== S.device && +p.at > (S.known[id] || 0)) { S.conflict[id] = p; persist(); askConflict(id); return 'conflict'; }
    return C.hold ? null : C.push(id);
  };

  /* ---------- choosing between two copies ---------- */
  const when = ms => new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  function askConflict(id) {
    const p = S.conflict[id], best = bestOf(id); if (!p || typeof openModal !== 'function') return;
    const here = best ? `Day ${Math.floor(best.data.t / DAY) + 1} · City Level ${best.data.b.keep} · saved ${when(best.head.at)}` : 'nothing saved yet';
    openModal(`<div class="h big" style="font-size:20px">☁ Two versions of ${esc(p.title)}</div>
      <p class="small">Another device saved this game to your Google Drive after this browser last synced. Which one do you want to keep playing? The other is kept in <b>Backups</b> as a safety copy.</p>
      <div class="clpick"><div class="card"><div class="h">This browser</div><div class="small mute">${here}</div><button class="btn mt" data-cl="keephere" data-id="${esc(id)}">Keep this one</button></div>
      <div class="card"><div class="h">Google Drive</div><div class="small mute">Day ${esc(p.day)} · City Level ${esc(p.keep)} · saved ${when(+p.at)}${p.dname ? ' on ' + esc(p.dname) : ''}</div><button class="btn grn mt" data-cl="takecloud" data-id="${esc(id)}">Play the Drive copy</button></div></div>`);
  }
  async function takeCloud(id, play) {
    const f = C.files && C.files[id]; if (!f) throw new Error('that game is no longer in your Drive');
    const raw = await B.get(f.id), u = Saves._.unwrap(raw);   // throws if damaged: nothing is replaced
    const best = bestOf(id);
    if (best) await Saves.Backups.put(id, 'safety', best.raw, { title: f.appProperties.title, why: 'before taking the Google Drive copy' });
    if (id === Saves.current()) window.__noSave = true;
    Saves.adopt(id, f.appProperties.title, raw); S.known[id] = u.head.at; delete S.conflict[id]; persist();
    if (play || id === Saves.current()) { if (id === Saves.current()) location.reload(); else Saves.switchTo(id); }
  }
  async function keepHere(id) {
    const f = C.files && C.files[id];
    if (f) { try { const raw = await B.get(f.id); await Saves.Backups.put(id, 'safety', raw, { title: f.appProperties.title, why: 'Google Drive copy replaced by this browser\'s' }); } catch (e) { } }
    delete S.conflict[id]; persist(); const r = await C.push(id, { force: true }); if (r === 'pushed') notify('☁ This browser\'s game is now the one in your Drive', 'good');
  }

  /* ---------- Saves menu card ---------- */
  function cardHTML() {
    if (!configured) return `<div class="card mt svcloud"><div class="small mute">☁ Cloud saves with Google Drive are not set up on this copy of the game.</div></div>`;
    if (!S.on && !C.ready()) return `<div class="card mt svcloud"><div class="row sp"><div class="grow"><div class="h">☁ Cloud saves</div><div class="small mute">Keep your games in your own Google Drive and play them on any computer or browser. Emberveil only sees its own hidden folder there.</div></div><button class="btn grn" data-cl="signin">Sign in with Google</button></div>${C.err ? `<div class="small bad mt">${esc(C.err)}</div>` : ''}</div>`;
    const id = Saves.current(), k = S.known[id], cf = S.conflict[id];
    const status = !C.ready() ? '<span class="gold">Sign-in has expired.</span>' : cf ? '<span class="gold">Another device saved newer progress.</span>' : C.busy ? 'Syncing…' : k ? `This game was synced ${ago(Math.max(k, C.lastPush || 0))}.` : 'This game will upload with the next save.';
    return `<div class="card mt svcloud"><div class="row sp"><div class="grow"><div class="h">☁ Cloud saves <span class="tag">on</span></div><div class="small mute">${S.email ? 'Google account ' + esc(S.email) + ' · ' : ''}${status}</div></div>
      <div class="row" style="gap:6px">${!C.ready() ? '<button class="btn grn sm" data-cl="signin">Reconnect</button>' : cf ? `<button class="btn grn sm" data-cl="resolve" data-id="${esc(id)}">Choose…</button>` : '<button class="btn sm" data-cl="sync">Sync now</button>'}<button class="btn ghost sm" data-cl="signout">Sign out</button></div></div>
      ${C.err ? `<div class="small bad mt">${esc(C.err)}</div>` : ''}<div id="svCloudList" class="mt small mute">${C.ready() ? 'Looking in your Drive…' : ''}</div></div>`;
  }
  function listHTML() {
    const mine = new Set(Saves.list().map(s => s.id)), all = Object.values(C.files || {}).sort((a, b) => +b.appProperties.at - +a.appProperties.at);
    const away = all.filter(f => !mine.has(f.appProperties.slot));
    const n = all.length - away.length;
    let h = `<div class="small mute">${all.length ? `${all.length} game${all.length > 1 ? 's' : ''} in your Drive${n ? `, ${n} also in this browser` : ''}.` : 'No games in your Drive yet.'}</div>`;
    if (away.length) h += `<div class="sect">In your Drive, not in this browser</div>` + away.map(f => { const p = f.appProperties; return `<div class="rcrow"><div class="grow"><b>${esc(p.title)}</b><div class="small mute">Day ${esc(p.day)} · City Level ${esc(p.keep)} · saved ${when(+p.at)}${p.dname ? ' on ' + esc(p.dname) : ''}</div></div><button class="btn grn sm" data-cl="play" data-id="${esc(p.slot)}">Play here</button><button class="btn ghost sm" data-cl="drop" data-id="${esc(p.slot)}" title="Remove from Google Drive">🗑</button></div>`; }).join('');
    return h;
  }
  function fillList() { const el = document.getElementById('svCloudList'); if (!el || !C.ready()) return; C.refresh().then(() => { const e = document.getElementById('svCloudList'); if (e) e.innerHTML = listHTML(); }).catch(e => { const x = document.getElementById('svCloudList'); if (x) x.textContent = e.message; }); }
  function redraw() {
    const c = document.querySelector('#modalCard .svcloud'); if (c) { c.outerHTML = cardHTML(); fillList(); }
    chip(); if (C.onChange) try { C.onChange(); } catch (e) { }
  }
  C.cardHTML = cardHTML; C.when = when;
  C.play = id => takeCloud(id, true);
  C.away = () => { const mine = new Set(Saves.list().map(s => s.id)); return Object.values(C.files || {}).filter(f => !mine.has(f.appProperties.slot)).sort((a, b) => +b.appProperties.at - +a.appProperties.at); };
  if (typeof openSaves === 'function') {
    const _os = openSaves;
    openSaves = function (mode) { const r = _os.apply(this, arguments); const p = document.querySelector('#modalCard .svprot'); if (p && !document.querySelector('#modalCard .svcloud')) { p.insertAdjacentHTML('afterend', cardHTML()); fillList(); } C.preload(); return r; };
  }
  // after a browser restart the hour-long Google sign-in is gone: one small chip offers to reconnect
  function chip() {
    let el = document.getElementById('cloudChip'); const show = configured && S.on && !C.ready() && autoFail && !asking && !window.__noSave && !document.getElementById('welcome');
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'cloudChip'; el.className = 'btn sm'; el.dataset.cl = 'signin'; el.title = 'Google sign-in lasts about an hour. Reconnect to keep syncing this game to your Drive.'; document.body.appendChild(el); }
    el.textContent = '☁ Reconnect to Google Drive';
  }
  setInterval(chip, 4000);

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cl]'); if (!b) return; const a = b.dataset.cl, id = b.dataset.id;
    const run = (p, ok) => p.then(r => { if (ok) notify(ok, 'good'); redraw(); return r; }).catch(err => { C.err = err.message; notify(err.message, 'bad'); redraw(); });
    if (a === 'signin') return C.signIn();
    if (a === 'signout') { if (confirm('Sign out of Google? Your games stay in this browser and in your Drive; this browser just stops syncing.')) C.signOut(); return; }
    if (a === 'sync') { C.err = ''; return run(C.check(), null).then(r => { if (r === 'pushed' || r === 'same') notify('☁ In step with Google Drive', 'good'); }); }
    if (a === 'resolve') return askConflict(id);
    if (a === 'takecloud') { if (confirm('Replace this browser\'s copy with the one from Google Drive? This browser\'s copy goes to Backups first, then the page reloads.')) run(takeCloud(id, false)); return; }
    if (a === 'keephere') { closeModal(); return run(keepHere(id)); }
    if (a === 'play') { const p = C.files[id].appProperties; if (confirm(`Bring “${p.title}” (Day ${p.day}, City Level ${p.keep}) to this browser and play it? Your current game is saved first.`)) run(takeCloud(id, true)); return; }
    if (a === 'drop') { const p = C.files[id].appProperties; if (confirm(`Remove “${p.title}” from your Google Drive? Copies in your browsers are not touched. This cannot be undone.`)) run(B.remove(C.files[id].id).then(() => { delete C.files[id]; delete S.known[id]; persist(); }), 'Removed from Google Drive'); return; }
  });
  // the Google window may only open from a click or key press: the first one after loading (or near the
  // hour's end) asks for a fresh token with no prompt. One silent try per page; after a failure, Reconnect.
  const renew = () => {
    if (!configured || !S.on || asking || autoFail || window.__noSave || document.getElementById('welcome')) return;
    if (token && exp - Date.now() > 300000) return;
    if (!(window.google && google.accounts && google.accounts.oauth2)) return C.preload();
    asking = auto = true; client().requestAccessToken({ prompt: '', login_hint: S.email || undefined });
  };
  C._renew = { renew, state: () => ({ asking, auto, autoFail }), reset: () => { asking = auto = autoFail = false; } };
  for (const ev of ['click', 'keydown']) document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('[data-cl="signin"]')) { autoFail = false; return; } renew(); }, true);

  // every successful save of the game you are playing may go up to Drive
  const _save = Saves.save; Saves.save = function (reason = 'auto') { const ok = _save.call(Saves, reason); if (ok) C.queue(reason); return ok; };
  if (configured && S.on) { C.preload(); if (C.ready()) setTimeout(() => C.check().then(redraw).catch(e => { C.err = e.message; }), 4000); }

  /* ---------- self-test, for QA (an in-memory Drive; nothing leaves the browser) ---------- */
  C._selftest = async () => {
    const mem = {}, M = { async list() { return Object.values(mem).map(f => ({ ...f })); }, async meta(id) { if (!mem[id]) throw new Error('404'); return { ...mem[id] }; }, async get(id) { return mem[id].raw; },
      async create(name, raw, props) { const id = 'f' + Object.keys(mem).length; mem[id] = { id, name, raw, appProperties: { ...props } }; return { id }; }, async update(id, raw, props) { Object.assign(mem[id], { raw, appProperties: { ...props } }); return { id }; }, async remove(id) { delete mem[id]; } };
    const S0 = S, B0 = B, F0 = C.files, tok = [token, exp];
    S = { device: 'devA', known: {}, conflict: {} }; B = M; C.files = null; C._test = true; token = 'test'; exp = Date.now() + 36e5;
    const mk = (t, at) => ({ raw: 'qa-save-' + at, head: { at }, data: { t, b: { keep: 3 } } });
    try {
      if (await C.push('qa', { best: mk(100, 1000), title: 'QA' }) !== 'pushed') return 'first upload';
      if (Object.keys(mem).length !== 1) return 'no file in Drive';
      if (await C.push('qa', { best: mk(200, 2000) }) !== 'pushed' || +mem.f0.appProperties.at !== 2000) return 'update';
      if (await C.push('qa', { best: mk(200, 2000) }) !== 'same') return 'unchanged save uploaded again';
      Object.assign(mem.f0.appProperties, { device: 'devB', at: '3000' });               // another device plays on
      if (await C.push('qa', { best: mk(300, 2500) }) !== 'conflict') return 'overwrote newer progress from another device';
      if (+mem.f0.appProperties.at !== 3000) return 'Drive copy changed during a conflict';
      if (await C.push('qa', { best: mk(300, 2500), force: true }) !== 'pushed' || mem.f0.appProperties.device !== 'devA') return 'keeping this copy';
      S.known.qa = 2500; Object.assign(mem.f0.appProperties, { device: 'devB', at: '2400' });
      if (await C.push('qa', { best: mk(300, 2600) }) !== 'pushed') return 'an older save from another device blocked the upload';
      return null;
    } finally { S = S0; B = B0; C.files = F0; C._test = false; [token, exp] = tok; }
  };
  return C;
})();
