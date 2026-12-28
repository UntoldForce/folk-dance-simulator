// ----- Whose they are, and where they dance -----
// `folks` keeps the dancers people make (on this device, under `contra.folk`) and gives them places. `primary` and `partner` are ids: You and your Favorite Partner, who begin
// each dance together. `in`: whether each is to be in the dances. `where`: where the two of you begin. `mix`: 0 for the order they're kept in; more for another order.
// Any dance can have them in it: `seat(c, { '1L': dancer })`. The floor's own is filled by `cast`, from `build`.
const folks = (() => {
  const KEY = 'contra.folk', me = { v: 0, full: false }, seats = new WeakMap(), hears = new Set();
  let kept = { primary: null, partner: null, where: 'top', on: true, names: false, mix: 0, dancers: [] };
  const clean = q => { const seen = new Set(), dancers = (Array.isArray(q && q.dancers) ? q.dancers : []).slice(0, Folk.MOST).map(Folk.tidy).filter(d => d && !seen.has(d.id) && seen.add(d.id)), has = id => (typeof id === 'string' && seen.has(id) ? id : null), primary = has(q && q.primary); return { primary, partner: has(q && q.partner) === primary ? null : has(q && q.partner), where: ['top', 'middle', 'bottom'].includes(q && q.where) ? q.where : 'top', on: !(q && q.on === false), names: !!(q && q.names === true), mix: Math.max(0, Math.min(1e6, Math.floor(+(q && q.mix)) || 0)), dancers }; };
  const load = () => { let q = null; try { q = JSON.parse(recall(KEY) || 'null'); } catch (e) { /* nothing kept, or not ours */ } kept = clean(q); };
  load();
  const find = id => kept.dancers.find(d => d.id === id) || null;
  // Something changed: kept, everyone given their places again, and whoever's listening told. False if this device has no room for more.
  const changed = (quiet) => { let ok = true; if (!quiet) try { localStorage.setItem(KEY, JSON.stringify({ v: Folk.V, ...kept })); } catch (e) { ok = false; } me.full = !ok; me.v++; WARDROBE.v++; if (state.c) { me.cast(state.c); if (typeof floor3 !== 'undefined' && floor3) { draw(); floor3.redraw(); } } for (const f of hears) f(); return ok; };
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) { load(); changed(true); } });
  // What an ordinary dancer in their place would need to know about them: how tall they are, how big round (`round`: where a hand on their back rests), whether they've a skirt that swings, and, until they've been drawn, their colours.
  const worn = (k, d) => { const q = k.look, skirt = Folk.SKIRTS[q.bottom] || q.topLen === 'long' || q.over === 'long', base = outfit(d.num + 40 * (d.line || 0), d.role === 'lark', { head: 'none', face: 'none', neck: 'none', over: 'none', legs: 'none', topPat: 'plain', bottomPat: 'plain' });
    return { ...base, skin: q.skin, hair: q.hairC, beard: 0, kind: q.bottom === 'kilt' ? 'kilt' : skirt ? 'skirt' : Folk.legsShow(q.bottom) ? 'shorts' : 'trousers', sleeves: q.sleeves === 'none' ? 'none' : /^(long|bishop|bell|threeq)$/.test(q.sleeves) ? 'full' : 'short', top: q.topC || 'role', bottom: q.bottomC, head: 'none', chosen: q.head !== 'none', s: 0.885 + 0.2 * q.height / 100, girth: 1, round: 1.03 + 0.25 * Math.max(-0.2, q.build / 100) + { close: 0, easy: 0.02, loose: 0.07 }[q.topFit] + (/^(none|braces|sash|crossed|apron)$/.test(q.over) ? 0 : 0.06), folk: k }; };
  Object.assign(me, {
    all: () => kept.dancers.slice(), get: find, primary: () => find(kept.primary), partner: () => find(kept.partner), set: () => ({ where: kept.where, on: kept.on, names: kept.names, mix: kept.mix }),
    of: d => { const s = seats.get(d); return s ? s.k : null; }, worn: d => { const s = seats.get(d); return s && (s.look || (s.look = worn(s.k, d))); },
    // Saved dancers into a dance: { a dancer's id: one of yours, or null for an ordinary one }.
    seat: (c, map) => { for (const d of c.dancers) if (Object.hasOwn(map, d.id)) { const k = map[d.id]; if (k && k.look) seats.set(d, { k }); else seats.delete(d); } motions.delete(c); return c; },
    cast: c => { const spot = id => Contra.poseAt(c, id, 0), order = kept.mix ? [...kept.dancers].sort((a, b) => folkNumber(a.id + kept.mix) - folkNumber(b.id + kept.mix)) : kept.dancers, couples = c.couples.map(k => { const a = spot(k.lark), b = spot(k.robin); return { id: k.id, lark: k.lark, robin: k.robin, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; });
      const r = kept.on ? Folk.cast(couples, order, kept.primary, kept.partner, kept.where) : { seats: {}, out: [], home: null }; me.seat(c, Object.fromEntries(c.dancers.map(d => [d.id, r.seats[d.id] || null]))); me.now = r; return r; },
    // Where somebody is on the floor now: { id, role, num, line }, or null.
    place: id => { const d = state.c && state.c.dancers.find(d => { const k = me.of(d); return k && k.id === id; }); return d || null; },
    put: (d, at) => { const i = kept.dancers.findIndex(z => z.id === d.id), k = Folk.tidy(d); if (i < 0) { if (kept.dancers.length >= Folk.MOST) return false; kept.dancers.splice(at == null ? kept.dancers.length : at, 0, k); } else kept.dancers[i] = k; const ok = changed(); if (!ok && i < 0) { kept.dancers = kept.dancers.filter(z => z !== k); changed(true); } return ok; },
    drop: id => { const i = kept.dancers.findIndex(z => z.id === id); if (i < 0) return null; const was = { d: kept.dancers[i], at: i, primary: kept.primary === id, partner: kept.partner === id }; kept.dancers.splice(i, 1); if (was.primary) kept.primary = null; if (was.partner) kept.partner = null; changed(); return was; },
    back: was => { if (!was || find(was.d.id)) return; kept.dancers.splice(Math.min(was.at, kept.dancers.length), 0, was.d); if (was.primary && !kept.primary) kept.primary = was.d.id; if (was.partner && !kept.partner) kept.partner = was.d.id; changed(); },
    // Primary and Favorite Partner: one of each at most, and never the same dancer. (Choosing one puts them in the dances too.)
    star: (what, id) => { const other = what === 'primary' ? 'partner' : 'primary'; kept[what] = id; if (id && kept[other] === id) kept[other] = null; const d = id && find(id); if (d) d.in = true; changed(); },
    choose: q => { kept = clean({ ...kept, ...q, dancers: kept.dancers }); changed(); }, include: (id, on) => { const d = find(id); if (d) { d.in = !!on; changed(); } }, move: (id, by) => { const i = kept.dancers.findIndex(z => z.id === id), j = i + by; if (i < 0 || j < 0 || j >= kept.dancers.length) return; const [d] = kept.dancers.splice(i, 1); kept.dancers.splice(j, 0, d); changed(); },
    // From a file or a backup: { added, same, left }. The same dancer again isn't added twice; one that's different but has the same id gets a new one.
    add: list => { const r = { added: 0, same: 0, left: 0, ids: [] }, bare = d => JSON.stringify([d.name, d.says, d.role, d.look]), have = new Set(kept.dancers.map(bare)); for (const x of (Array.isArray(list) ? list : []).slice(0, Folk.MOST)) { const d = Folk.tidy(x); if (!d) continue; if (have.has(bare(d))) { r.same++; continue; } if (kept.dancers.length >= Folk.MOST) { r.left++; continue; } if (find(d.id)) d.id = Folk.newId(); have.add(bare(d)); kept.dancers.push(d); r.ids.push(d.id); r.added++; } if (r.added && !changed()) { kept.dancers = kept.dancers.filter(d => !r.ids.includes(d.id)); r.left += r.added; r.added = 0; r.ids = []; changed(true); } return r; },
    kept: () => ({ v: Folk.V, ...kept, dancers: kept.dancers.slice() }), wear: q => { const was = kept.primary + '/' + kept.partner, r = me.add(q && q.dancers), has = id => typeof id === 'string' && find(id); if (!kept.primary && has(q.primary)) kept.primary = q.primary; if (!kept.partner && has(q.partner) && q.partner !== kept.primary) kept.partner = q.partner; if (kept.primary + '/' + kept.partner !== was) changed(); return r; },
    hear: f => hears.add(f), open: () => { if (typeof studio !== 'undefined') studio.show(); },
  });
  return me;
})();
// On the flat floor: a ring in the colour of their hair (or their hat), and their name if names are on. You and your Partner have a star and a heart.
function folkMarks(g, v, c, t, o, rad) {
  if (!folks.all().length || rad < 4) return; for (const d of c.dancers) { const k = folks.of(d); if (!k) continue; const p = Contra.poseAt(c, d.id, t), x = v.X(p.x), y = v.Y(p.y), q = k.look, col = !/^(none|bow|bloom|headband|sweatband|crown|tiara|cat|bunny|horns|antlers)$/.test(q.head) ? q.headC : q.hair === 'none' ? q.skin : q.hairC; g.globalAlpha = o.focus && d.couple !== o.focus ? 0.35 : 1;
    const r = rad * 0.8; g.lineWidth = Math.max(1.5, rad * 0.2); g.strokeStyle = col; g.beginPath(); if (d.role === 'lark') g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.32); else g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
}
function folkNames(g, v, c, t, o, rad) {   // (last of all, over everybody's arms)
  if (!folks.all().length || rad < 4) return; const names = folks.set().names, me = folks.primary(), them = folks.partner(); if (!names && !me && !them) return;
  for (const d of c.dancers) { const k = folks.of(d); if (!k || !(names || k === me || k === them)) continue; const p = Contra.poseAt(c, d.id, t); g.globalAlpha = o.focus && d.couple !== o.focus ? 0.35 : 1; folkTag(g, v.X(p.x), v.Y(p.y) - rad * 1.12, Math.max(10, Math.min(15, rad * 0.8)), k, names); } g.globalAlpha = 1;
}
// A name on the picture, or just its star or heart; `y` is its foot.
function folkTag(g, x, y, size, k, name) {
  const mark = k === folks.primary() ? '★' : k === folks.partner() ? '♥' : '', text = [mark, name ? k.name : ''].filter(Boolean).join(' '); if (!text) return;
  g.save(); g.font = `600 ${size}px "Instrument Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + size * 0.7, h = size * 1.35; g.fillStyle = tokens.panel; g.strokeStyle = tokens.muted; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h / 2); g.fill(); g.stroke(); g.fillStyle = tokens.ink; g.fillText(text, x, y - h / 2 + 0.5); g.restore();
}

