// ---------- My moves (December 2026, Ryan: "the move editor"; docs/DESIGN.md) ----------
// The moves somebody has made, and their own ways of dancing the basic ones, kept on this device like their tunes (IndexedDB). The
// engine is told of every change (`tell`), and the made moves join the list of moves (POOL) as a family of their own.
const madeDefs = new WeakMap();
// A made move as the list of moves has them (see POOL): who can dance it is up to how many it's for.
function madeDef(m) {
  let d = madeDefs.get(m); if (d) return d;
  d = { label: m.name, cat: 10, fig: 'made', made: m, beats: m.beats, setup: 'none', about: m.about, ...(m.size === 8 ? { square: 'Square' } : {}), d: {} };
  if (m.size === 2) { d.who = PAIR.includes(m.who) ? PAIR : [...PAIR, m.who]; d.say = '{who} ' + m.name; d.d.who = m.who; }
  else if (m.size === 1) { d.who = ['all', 'larks', 'robins', 'ones', 'twos']; d.d.who = d.who.includes(m.who) ? m.who : 'all'; d.say = q => Contra.sayMade(m, q.who); }
  else d.say = () => Contra.sayMade(m, m.size === 3 ? m.who : 'four');
  madeDefs.set(m, d); return d;
}
const aboutMove = def => (def.made ? def.made.about || 'A move somebody made in the move editor.' : DESCRIPTIONS[def.label] || '');
const newMoveId = () => 'm' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('');
const moveBox = (() => {
  const moves = new Map(), fixes = new Map(); let dbp = null, loading = null, kept = true;
  const db = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('contra-moves', 1); r.onupgradeneeded = () => r.result.createObjectStore('moves', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const req = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('moves', mode), q = fn(t.objectStore('moves')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  const take = x => { if (!x || typeof x !== 'object') return null; const m = Contra.tidyMove(x.move); if (!m) return null; if (typeof x.sig === 'string') { const f = { id: 'fix:' + x.sig.slice(0, 300), sig: x.sig.slice(0, 300), label: String(x.label || '').slice(0, 60), m: m.from ? m.from.m : {}, move: m, updated: +x.updated || 0 }; fixes.set(f.sig, f); return f; } const q = { id: m.id, move: m, updated: +x.updated || 0 }; moves.set(m.id, q); return q; };
  const all = () => [...moves.values()].sort((a, b) => b.updated - a.updated).map(q => q.move);
  function tell() {
    Contra.useMoves(all()); Contra.useMine([...fixes.values()]); previews.clear();
    for (let i = POOL.length - 1; i >= 0; i--) if (POOL[i].made) POOL.splice(i, 1); POOL.push(...all().map(madeDef).sort((a, b) => a.label.localeCompare(b.label)));
    if (typeof renderPool === 'function' && $('pool').children.length) renderPool();
  }
  const put = async q => { try { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); } catch (e) { /* not here */ } try { await req('readwrite', st => st.put(q)); kept = true; } catch (e) { kept = false; } return kept; };
  const ready = () => loading || (loading = req('readonly', st => st.getAll()).then(list => { for (const x of list) if (!(x && x.move && moves.has(x.move.id))) take(x); }).catch(() => { kept = false; }).then(() => { if (moves.size || fixes.size) { tell(); if (floorDance.written && fixes.size) runText(); } }));
  return { ready, all, tell, get: id => moves.get(id) && moves.get(id).move, fix: sig => fixes.get(sig), fixes: () => [...fixes.values()], raw: () => [...moves.values(), ...fixes.values()],
    put(m) { const q = { id: m.id, move: m, updated: Date.now() }; moves.set(m.id, q); tell(); return put(q); },
    putFix(sig, label, move) { const f = { id: 'fix:' + sig, sig, label, m: move.from ? move.from.m : {}, move, updated: Date.now() }; fixes.set(sig, f); tell(); return put(f); },
    async del(id) { moves.delete(id); tell(); try { await req('readwrite', st => st.delete(id)); } catch (e) { /* it was never kept */ } },
    async delFix(sig) { fixes.delete(sig); tell(); try { await req('readwrite', st => st.delete('fix:' + sig)); } catch (e) { /* it was never kept */ } },
    // Moves from a backup or a card file: ones that are here already stay as they are; one that's changed since comes in beside it.
    async add(list) { const r = { added: 0, same: 0 }; await ready(); for (const x of (Array.isArray(list) ? list : []).slice(0, 1000)) { if (!x || !x.move) continue; const m = Contra.tidyMove(x.move); if (!m) continue;
      if (typeof x.sig === 'string') { if (fixes.has(x.sig)) r.same++; else { const f = take(x); if (f) { await put(f); r.added++; } } continue; }
      const had = moves.get(m.id); if (had && Contra.packMove(had.move) === Contra.packMove(m)) { r.same++; continue; } const q = take({ move: had ? { ...m, id: newMoveId(), name: `${m.name.slice(0, 34)} again` } : m, updated: Date.now() }); await put(q); r.added++; }
      if (r.added) tell(); return r; } };
})();
function newCall(def, m = def.d, beats) {
  const text = sayMove(def, m), k = Contra.parseDance('A1\n(1) ' + text + (def.made ? '\n\nMove: ' + Contra.packMove(def.made) : '')).parts[0].calls[0];
  return { ...k, beats: beats || usualFor(def, m), text };
}
const history = { list: [], at: -1 };

