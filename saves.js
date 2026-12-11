/* Emberveil: save slots. Up to 10 titled games live in localStorage; the game you
   are playing autosaves to its own slot every 60 seconds of real time, on every
   in-game dawn, and when you leave the page. */
const Saves = (() => {
  const INDEX = 'emberveil.slots.v1', CUR = 'emberveil.current', SLOT = id => 'emberveil.slot.' + id, MAX = 10;
  const read = () => { try { return JSON.parse(localStorage.getItem(INDEX)) || []; } catch (e) { return []; } };
  const write = list => localStorage.setItem(INDEX, JSON.stringify(list));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function migrate() { // the old single save becomes slot one
    const list = read(); if (list.length) return;
    const old = localStorage.getItem(SAVE_KEY); if (!old) return;
    const id = newId(); localStorage.setItem(SLOT(id), old);
    let day = 1; try { day = Math.floor(JSON.parse(old).t / DAY) + 1; } catch (e) { }
    write([{ id, title: 'The Ashen Reach', day, power: 0, savedAt: Date.now(), created: Date.now() }]);
    localStorage.setItem(CUR, id); localStorage.removeItem(SAVE_KEY);
  }
  migrate();
  let pendingTitle = null;
  const api = {
    MAX,
    list: () => read().sort((a, b) => b.savedAt - a.savedAt),
    current: () => localStorage.getItem(CUR),
    currentMeta() { return read().find(s => s.id === api.current()) || null; },
    // what boot() should start from: saved data, or null for a brand-new game
    loadCurrent() {
      const id = api.current(); if (!id) return null;
      const raw = localStorage.getItem(SLOT(id)); if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { console.warn('save unreadable', e); return null; }
    },
    // after newGame() on a fresh slot, register it so autosave has somewhere to go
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
      const id = api.ensureSlot(), o = { ...G, explored: Array.from(G.explored).join('') };
      try { localStorage.setItem(SLOT(id), JSON.stringify(o)); }
      catch (e) { notify('Could not save: browser storage is full. Delete an old game in the Saves menu.', 'bad'); return false; }
      const list = read(), m = list.find(s => s.id === id);
      if (m) { m.day = Math.floor(G.t / DAY) + 1; m.power = typeof realmPower === 'function' ? Math.round(realmPower()) : 0; m.keep = G.b.keep; m.savedAt = Date.now(); m.auto = reason === 'auto'; m.captain = G.captain ? G.captain.name : ''; write(list); }
      api.lastSave = Date.now();
      return true;
    },
    saveAs(title) {
      const list = read(); if (list.length >= MAX) return false;
      const id = newId(); list.push({ id, title, day: 1, power: 0, savedAt: Date.now(), created: Date.now() }); write(list);
      localStorage.setItem(CUR, id); api.save('manual'); return true;
    },
    rename(id, title) { const list = read(), m = list.find(s => s.id === id); if (m) { m.title = title.slice(0, 40); write(list); } },
    remove(id) { write(read().filter(s => s.id !== id)); localStorage.removeItem(SLOT(id)); if (api.current() === id) localStorage.removeItem(CUR); },
    load(id) { api.save('auto'); window.__noSave = true; localStorage.setItem(CUR, id); location.reload(); },
    newGame(title, replaceId) {
      api.save('auto'); if (replaceId) api.remove(replaceId);
      window.__noSave = true; localStorage.removeItem(CUR); localStorage.setItem('emberveil.newTitle', (title || '').slice(0, 40) || `Realm ${read().length + 1}`); location.reload();
    },
  };
  return api;
})();
