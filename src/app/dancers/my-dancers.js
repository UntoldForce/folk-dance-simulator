// ----- Whose they are, and where they dance -----
// `folks` keeps the dancers people make (on this device, under `contra.folk`) and gives them places. `primary` and `partner` are ids: You and your Favorite Partner, who begin
// each dance together. `in`: whether each is to be in the dances. `where`: where the two of you begin. `mix`: 0 for the order they're kept in; more for another order.
// Any dance can have them in it: `seat(c, { '1L': dancer })` (body/people/seats.js). The floor's own is filled by `cast`, when the dance changes.
const folks = (() => {
  const KEY = 'contra.folk', me = { v: 0, full: false }, hears = new Set();
  let kept = { primary: null, partner: null, where: 'top', on: true, names: false, mix: 0, dancers: [] };
  const clean = q => { const seen = new Set(), dancers = (Array.isArray(q && q.dancers) && parts.has('people') ? q.dancers : []).slice(0, 999).map((d, i) => parts.ifHere('people', () => i < Folk.MOST && Folk.tidy(d))).filter(d => d && !seen.has(d.id) && seen.add(d.id)), has = id => (typeof id === 'string' && seen.has(id) ? id : null), primary = has(q && q.primary); return { primary, partner: has(q && q.partner) === primary ? null : has(q && q.partner), where: ['top', 'middle', 'bottom'].includes(q && q.where) ? q.where : 'top', on: !(q && q.on === false), names: !!(q && q.names === true), mix: Math.max(0, Math.min(1e6, Math.floor(+(q && q.mix)) || 0)), dancers }; };
  const load = () => { let q = null; try { q = JSON.parse(recall(KEY) || 'null'); } catch (e) { /* nothing kept, or not ours */ } me.soon = !!(q && Array.isArray(q.dancers) && q.dancers.length) && !parts.has('people'); kept = clean(q); if (me.soon) fetchThem(); };
  const fetchThem = () => { if (me.soon) parts.fetch('people').catch(() => { /* there's no connection: ordinary dancers for now */ }); };
  const find = id => kept.dancers.find(d => d.id === id) || null;
  // Something changed: kept, everyone given their places again, and whoever's listening told. False if this device has no room for more.
  const changed = (quiet) => { if (me.soon) return false; let ok = true; if (!quiet) try { localStorage.setItem(KEY, JSON.stringify({ v: parts.ifHere('people', () => Folk.V), ...kept })); } catch (e) { ok = false; } me.full = !ok; me.v++; WARDROBE.v++; if (floorDance.danced) { me.cast(floorDance.danced); if (typeof floor3 !== 'undefined' && floor3) { draw(); floor3.redraw(); } } for (const f of hears) f(); return ok; };
  // (Nobody who hasn't made a dancer needs what they're made of. Somebody who has: it's fetched as the page opens, and until it's here nothing of theirs is written over.)
  load(); parts.when('people', () => { if (me.soon) { load(); changed(true); } }); addEventListener('online', fetchThem);
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) { load(); changed(true); } });
  Object.assign(me, {
    all: () => kept.dancers.slice(), get: find, primary: () => find(kept.primary), partner: () => find(kept.partner), set: () => ({ where: kept.where, on: kept.on, names: kept.names, mix: kept.mix }),
    // For whoever draws them: whether names are on, and which two are You and your Partner (their ids).
    mine: () => ({ names: kept.names, primary: kept.primary, partner: kept.partner }),
    of: folkAt,
    seat: folkSeat,
    cast: c => { const spot = id => Contra.poseAt(c, id, 0), order = kept.mix ? [...kept.dancers].sort((a, b) => folkNumber(a.id + kept.mix) - folkNumber(b.id + kept.mix)) : kept.dancers, couples = c.couples.map(k => { const a = spot(k.lark), b = spot(k.robin); return { id: k.id, lark: k.lark, robin: k.robin, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; });
      const r = kept.on && kept.dancers.length ? parts.ifHere('people', () => Folk.cast(couples, order, kept.primary, kept.partner, kept.where)) : { seats: {}, out: [], home: null }; me.seat(c, Object.fromEntries(c.dancers.map(d => [d.id, r.seats[d.id] || null]))); me.now = r; return r; },
    // Where somebody is on the floor now: { id, role, num, line }, or null.
    place: id => { const d = floorDance.danced && floorDance.danced.dancers.find(d => { const k = me.of(d); return k && k.id === id; }); return d || null; },
    put: (d, at) => parts.ifHere('people', () => { const i = kept.dancers.findIndex(z => z.id === d.id), k = Folk.tidy(d); if (i < 0) { if (kept.dancers.length >= Folk.MOST) return false; kept.dancers.splice(at == null ? kept.dancers.length : at, 0, k); } else kept.dancers[i] = k; const ok = changed(); if (!ok && i < 0) { kept.dancers = kept.dancers.filter(z => z !== k); changed(true); } return ok; }),
    drop: id => { const i = kept.dancers.findIndex(z => z.id === id); if (i < 0) return null; const was = { d: kept.dancers[i], at: i, primary: kept.primary === id, partner: kept.partner === id }; kept.dancers.splice(i, 1); if (was.primary) kept.primary = null; if (was.partner) kept.partner = null; changed(); return was; },
    back: was => { if (!was || find(was.d.id)) return; kept.dancers.splice(Math.min(was.at, kept.dancers.length), 0, was.d); if (was.primary && !kept.primary) kept.primary = was.d.id; if (was.partner && !kept.partner) kept.partner = was.d.id; changed(); },
    // Primary and Favorite Partner: one of each at most, and never the same dancer. (Choosing one puts them in the dances too.)
    star: (what, id) => { const other = what === 'primary' ? 'partner' : 'primary'; kept[what] = id; if (id && kept[other] === id) kept[other] = null; const d = id && find(id); if (d) d.in = true; changed(); },
    choose: q => { kept = clean({ ...kept, ...q, dancers: kept.dancers }); changed(); }, include: (id, on) => { const d = find(id); if (d) { d.in = !!on; changed(); } }, move: (id, by) => { const i = kept.dancers.findIndex(z => z.id === id), j = i + by; if (i < 0 || j < 0 || j >= kept.dancers.length) return; const [d] = kept.dancers.splice(i, 1); kept.dancers.splice(j, 0, d); changed(); },
    // From a file or a backup: { added, same, left }. The same dancer again isn't added twice; one that's different but has the same id gets a new one.
    add: list => parts.ifHere('people', () => { const r = { added: 0, same: 0, left: 0, ids: [] }, bare = d => JSON.stringify([d.name, d.says, d.role, d.look]), have = new Set(kept.dancers.map(bare)); for (const x of (Array.isArray(list) ? list : []).slice(0, Folk.MOST)) { const d = Folk.tidy(x); if (!d) continue; if (have.has(bare(d))) { r.same++; continue; } if (kept.dancers.length >= Folk.MOST) { r.left++; continue; } if (find(d.id)) d.id = Folk.newId(); have.add(bare(d)); kept.dancers.push(d); r.ids.push(d.id); r.added++; } if (r.added && !changed()) { kept.dancers = kept.dancers.filter(d => !r.ids.includes(d.id)); r.left += r.added; r.added = 0; r.ids = []; changed(true); } return r; }),
    kept: () => ({ v: parts.ifHere('people', () => Folk.V) || 1, ...kept, dancers: kept.dancers.slice() }), wear: q => { const was = kept.primary + '/' + kept.partner, r = me.add(q && q.dancers), has = id => typeof id === 'string' && find(id); if (!kept.primary && has(q.primary)) kept.primary = q.primary; if (!kept.partner && has(q.partner) && q.partner !== kept.primary) kept.partner = q.partner; if (kept.primary + '/' + kept.partner !== was) changed(); return r; },
    hear: f => hears.add(f), open: () => { parts.use('people', () => studio.show()); },
  });
  return me;
})();
floorDance.on('dance', () => folks.cast(floorDance.danced));   // (they take their places)
