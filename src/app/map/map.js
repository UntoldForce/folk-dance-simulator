// ---------- The dance map ----------
// Ryan: a map or globe of the famous dances and halls of North America (and since then, of the world), opened by a button on the floor. Halls you can dance in here are
// stars (only those: open stars for halls we'd like to build confused people, says Ryan), and choosing a place sends the pet there (see "The pet's journeys", below).
// The places and the land are in the atlas block. The globe is drawn on a plain canvas: every point is kept as a place on a ball of
// radius 1, and `R` is how many pixels that is. Nothing is fetched, so it works with no signal.
const danceMap = (() => {
  const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p);
  const unit = (lat, lon) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)], back = p => [Math.asin(clamp(p[1], -1, 1)) / D, Math.atan2(p[0], p[2]) / D];
  const place = Object.fromEntries(PLACES.map((p, n) => [p.id, { ...p, n, u: unit(...p.at), size: sizeOf(p) }])), all = Object.values(place);
  // The dance weekends held at places that are on the map already. They aren't places of their own: each opens its host's card. `homeOf`: the place anything by that id is at.
  const weekends = Object.fromEntries(all.flatMap(p => (p.weekends || []).map(w => [w.id, w]))), homeOf = id => (Object.hasOwn(place, id) ? id : Object.hasOwn(weekends, id) ? weekends[id].host : null);
  const el = $('mapDialog'), cv = $('mapCanvas'), g = cv.getContext('2d'), RMAX = 80000, FAN = 9000, GAP = 27;
  const me = { view: { lat: 41, lon: -92, R: 0 }, at: null, been: [], picked: null, stale: true, fly: null, trail: null, pins: [], place, when: '', shown: null, bunch: null, weekend: null };
  let W = 0, H = 0, land = null, raf = 0, drag = null, spin = null, last = 0, tones = null;

  // The packed land: numbers as letters, each point as a step from the one before.
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', VAL = Object.fromEntries([...LETTERS].map((c, i) => [c, i]));
  function unpack(s) {
    return s.split('.').map(w => {
      const n = []; let v = 0, sh = 0; for (const c of w) { const b = VAL[c]; v |= (b & 31) << sh; if (b & 32) sh += 5; else { n.push(v & 1 ? -(v + 1) / 2 : v / 2); v = sh = 0; } }
      const p = new Float32Array(n.length / 2 * 3), m = [0, 0, 0]; let x = 0, y = 0, turn = 0; for (let i = 0; i < n.length; i += 2) { turn += x * n[i + 1] - y * n[i]; x += n[i]; y += n[i + 1]; const u = unit(y / EARTH.step, x / EARTH.step); p.set(u, i / 2 * 3); u.forEach((q, k) => { m[k] += q; }); }
      const l = Math.hypot(...m) || 1; m.forEach((q, k) => { m[k] = q / l; }); let far = 1; for (let i = 0; i < p.length; i += 3) far = Math.min(far, p[i] * m[0] + p[i + 1] * m[1] + p[i + 2] * m[2]); return { p, mid: m, wide: Math.acos(clamp(far, -1, 1)), way: Math.sign(turn + x * n[1] - y * n[0]) };
    });
  }
  // Which way the ball is turned: from a place on it to right, up and toward us.
  const turned = v => { const a = v.lon * D, b = v.lat * D, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b); return [ca, 0, -sa, -sb * sa, cb, -sb * ca, cb * sa, sb, cb * ca]; };
  const spot = (u, T = turned(me.view)) => { const R = me.view.R; return { x: W / 2 + R * (T[0] * u[0] + T[1] * u[1] + T[2] * u[2]), y: H / 2 - R * (T[3] * u[0] + T[4] * u[1] + T[5] * u[2]), z: T[6] * u[0] + T[7] * u[1] + T[8] * u[2] }; };
  const under = (x, y) => { const R = me.view.R, a = (x - W / 2) / R, b = (H / 2 - y) / R, q = a * a + b * b; if (q > 1) return null; const c = Math.sqrt(1 - q), T = turned(me.view); return back([0, 1, 2].map(i => a * T[i] + b * T[3 + i] + c * T[6 + i])); };
  const apart = (a, b) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), km = (a, b) => 6371 * apart(a, b);
  const smallest = () => Math.min(W, H) * 0.46, home = () => ({ lat: 41, lon: -92, R: clamp(Math.min(W / 0.94, H / 0.66), smallest(), 1200) });

  // Its colours come from the theme: sea and land are the theme's own, tinted.
  function colours() {
    const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n).trim(), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((q, i) => Math.round(q + (B[i] - q) * k)).join()})`; };
    const plain = document.documentElement.dataset.look === 'contrast', light = hex(v('--panel')).reduce((a, b) => a + b) > 380;
    return { ink: v('--ink'), muted: v('--muted'), panel: v('--panel'), accent: v('--accent'), bg: v('--bg'), sea: plain ? '#000000' : mix(v('--floor'), '#3d8fd1', light ? 0.34 : 0.2), deep: plain ? '#000000' : mix(v('--bg'), '#2a6aa8', light ? 0.4 : 0.14), land: plain ? '#2b2b2b' : mix(v('--panel'), '#86a860', light ? 0.36 : 0.3), coast: plain ? '#ffffff' : mix(v('--panel'), v('--ink'), 0.5), line: mix(v('--panel'), v('--ink'), light ? 0.3 : 0.36), star: '#ffc93c', starInk: '#4a3300', light };
  }
  const starAt = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; g[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); };
  const sort = p => (p.hall ? 0 : p.wish ? 1 : 2), first = (a, b) => (b.id === me.picked) - (a.id === me.picked) || b.size - a.size || sort(a) - sort(b) || a.n - b.n;
  const seen = p => !me.shown || me.shown.has(p.id) || p.id === me.picked || (p.id === me.at && petHere());

  function draw() {
    const c = tones = tones || colours(), v = me.view, R = v.R, T = turned(v), dpr = Math.min(2, devicePixelRatio || 1), cx = W / 2, cy = H / 2; land = land || { land: unpack(EARTH.land), lakes: unpack(EARTH.lakes), countries: unpack(EARTH.countries), states: unpack(EARTH.states), names: EARTH.names.split('|').map(n => { const [k, lon, lat, ...w] = n.split(' '); return { k, u: unit(+lat, +lon), name: w.join(' ') }; }) };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
    const seen = Math.asin(Math.min(1, Math.hypot(W, H) / 2 / R)) + 0.02, all = R > Math.hypot(W, H) / 2;
    if (!all) { const h = g.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.12); h.addColorStop(0, c.sea); h.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.6; g.fillStyle = h; g.beginPath(); g.arc(cx, cy, R * 1.12, 0, 7); g.fill(); g.globalAlpha = 1; }
    const s = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R); s.addColorStop(0, c.sea); s.addColorStop(1, c.deep); g.fillStyle = all ? c.sea : s; g.beginPath(); if (all) g.rect(0, 0, W, H); else g.arc(cx, cy, R, 0, 7); g.fill();
    // Lines round the ball, every 15 degrees.
    g.strokeStyle = c.ink; g.globalAlpha = 0.07; g.lineWidth = 1; g.beginPath(); for (let k = -75; k <= 180; k += 15) for (const up of k <= 75 ? [0, 1] : [1]) { let pen = false; for (let q = up ? -90 : -180; q <= (up ? 90 : 180); q += 3) { const u = unit(up ? q : k, up ? k : q), z = T[6] * u[0] + T[7] * u[1] + T[8] * u[2]; if (z < 0) { pen = false; continue; } const p = spot(u, T); g[pen ? 'lineTo' : 'moveTo'](p.x, p.y); pen = true; } } g.stroke(); g.globalAlpha = 1;
    // A shape on the far side is pushed out to the edge of the ball, and follows the edge round: so land that goes over the horizon still fills.
    // Land right behind the ball comes out inside out that way (its edge goes round the other way, `way`), and would paint every sea: the whole ball, added, turns it back.
    const fills = list => { for (const { p, mid, wide, way } of list) { if (Math.acos(clamp(mid[0] * T[6] + mid[1] * T[7] + mid[2] * T[8], -1, 1)) > seen + wide) continue; let was = null, first = true, sum = 0, px = 0, py = 0, sx = 0, sy = 0; const to = (x, y) => { if (first) { sx = x; sy = y; } else sum += px * y - py * x; g[first ? 'moveTo' : 'lineTo'](cx + R * x, cy - R * y); px = x; py = y; first = false; }; for (let i = 0; i < p.length; i += 3) { let x = T[0] * p[i] + T[2] * p[i + 2], y = T[3] * p[i] + T[4] * p[i + 1] + T[5] * p[i + 2]; const z = T[6] * p[i] + T[7] * p[i + 1] + T[8] * p[i + 2]; if (z < 0) { const a = Math.atan2(y, x); if (was != null) { let d = a - was; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; for (let k = 1, n = Math.ceil(Math.abs(d) / 0.09); k < n; k++) to(Math.cos(was + d * k / n), Math.sin(was + d * k / n)); } was = a; x = Math.cos(a); y = Math.sin(a); } else was = null; to(x, y); } g.closePath(); sum += px * sy - py * sx; if (sum * way < -0.6) { if (all) g.rect(0, 0, W, H); else { g.moveTo(cx + R, cy); g.arc(cx, cy, R, 0, 7); g.closePath(); } } } };
    const ways = list => { for (const { p, mid, wide } of list) { if (Math.acos(clamp(mid[0] * T[6] + mid[1] * T[7] + mid[2] * T[8], -1, 1)) > seen + wide) continue; let pen = false; for (let i = 0; i < p.length; i += 3) { if (T[6] * p[i] + T[7] * p[i + 1] + T[8] * p[i + 2] < 0) { pen = false; continue; } g[pen ? 'lineTo' : 'moveTo'](cx + R * (T[0] * p[i] + T[2] * p[i + 2]), cy - R * (T[3] * p[i] + T[4] * p[i + 1] + T[5] * p[i + 2])); pen = true; } } };
    g.fillStyle = c.land; g.beginPath(); fills(land.land); g.fill('evenodd'); g.strokeStyle = c.coast; g.lineWidth = R > 2500 ? 1.4 : 1; g.beginPath(); ways(land.land); g.stroke();
    if (R > 420) { g.strokeStyle = c.line; g.lineWidth = 0.8; g.globalAlpha = clamp((R - 420) / 500, 0, 1); g.beginPath(); ways(land.states); g.stroke(); g.globalAlpha = 1; }
    g.fillStyle = all ? c.sea : s; g.strokeStyle = c.coast; g.lineWidth = 0.8; g.beginPath(); fills(land.lakes); g.fill(); g.stroke();
    g.strokeStyle = c.coast; g.lineWidth = 1.6; g.beginPath(); ways(land.countries); g.stroke();
    if (!me.fly || !me.fly.ride) names(c, T, R);
    if (me.trail) trail(c, T);
    pins(c, T, R);
  }
  // Drawn as it went: a dashed line behind the pet.
  function trail(c, T) { const { path, upTo } = me.trail; g.strokeStyle = c.accent; g.lineWidth = 3; g.setLineDash([2, 9]); g.beginPath(); let pen = false; for (let i = 0, n = 90; i <= n * upTo; i++) { const p = spot(path(i / n), T); if (p.z < 0) { pen = false; continue; } g[pen ? 'lineTo' : 'moveTo'](p.x, p.y); pen = true; } g.stroke(); g.setLineDash([]); }
  let taken = [];
  const free = b => !taken.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) && b[0] > 2 && b[2] < W - 2 && b[1] > 2 && b[3] < H - 2;
  function names(c, T, R) {   // states and provinces: letters, then whole names. Countries (`*`): always the whole name
    me.states = []; if (R < 900) return; for (const n of land.names) { const p = spot(n.u, T); if (p.z < 0 || p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue; me.states.push({ ...p, text: R > 2600 || n.k === '*' ? n.name : n.k }); }
  }
  // Places in one building, or round the corner from each other, never come apart however close you go. From `FAN` in, they hang in a fan under
  // their spot instead, each on a thread, so that every place can be tapped. `knots`: who hangs together. `fanOf`: how wide the fan of n is, and where each hangs.
  function fanOf(n) {   // up to four on an arc; more in two columns, so that every name has room
    if (n > 4) { const tall = Math.ceil(n / 2), y = i => (i - (tall - 1) / 2) * GAP; return { r: Math.hypot(46, y(0)), at: i => (i < tall ? [-46, y(i)] : [46, y(i - tall)]) }; }
    const r = 26, wide = (n - 1) * 1.06; return { r, at: i => { const a = wide * (0.5 - i / (n - 1)); return [-r * Math.sin(a), r * Math.cos(a)]; } };
  }
  function knots(of) {
    const mid = k => { const m = [0, 1, 2].map(i => k.reduce((v, p) => v + p.u[i], 0)), l = Math.hypot(...m); return m.map(v => v / l); }, room = (a, b) => (a.r || b.r ? a.r + b.r + 24 : GAP) / RMAX, out = [];
    for (const p of of) { let k = { of: [p], u: p.u, r: 0 }; for (let o; (o = out.find(o => apart(o.u, k.u) < room(o, k)));) { out.splice(out.indexOf(o), 1); const all = [...o.of, ...k.of]; k = { of: all, u: mid(all), r: fanOf(all.length).r }; } out.push(k); }
    return out.map(k => k.of.sort((a, b) => a.n - b.n));
  }
  const hosts = p => p.kind === 'hall' && !!p.weekends, diamond = (x, y, k) => { g.beginPath(); g.moveTo(x, y - k); g.lineTo(x + k, y); g.lineTo(x, y + k); g.lineTo(x - k, y); g.closePath(); };
  function pins(c, T, R) {
    const going = me.fly && me.fly.ride, out = []; let here = all.filter(seen).map(p => ({ p, ...spot(p.u, T) })).filter(q => q.z > 0.05 && q.x > -30 && q.x < W + 30 && q.y > -30 && q.y < H + 30).sort((a, b) => first(a.p, b.p));
    if (!going && R >= FAN) {
      const at = new Map(here.map(q => [q.p, q])), ks = knots(here.map(q => q.p)).map(k => { const m = k.map(p => at.get(p)); return { m, x: m.reduce((v, q) => v + q.x, 0) / m.length, y: m.reduce((v, q) => v + q.y, 0) / m.length, fan: m.length > 1 && fanOf(m.length) }; });
      for (const k of ks) if (k.fan && !ks.some(o => o !== k && Math.hypot(o.x - k.x, o.y - k.y) < k.fan.r + (o.fan ? o.fan.r : 0) + 22)) { k.m.forEach((q, i) => { const [x, y] = k.fan.at(i); out.push({ ...q, x: k.x + x, y: k.y + y, from: q, side: Math.abs(x) < k.fan.r * 0.3 ? 0 : Math.sign(x), also: [] }); }); here = here.filter(q => !k.m.includes(q)); }
      out.sort((a, b) => first(a.p, b.p));
    }
    // Places too close to tell apart share one pin, the biggest one's, with how many more there are. A small map has room for fewer names, unless there are only a few places on it.
    const small = R < 700, reach = small ? 32 : 25; for (const q of here) { const near = !going && out.find(o => !o.from && Math.hypot(o.x - q.x, o.y - q.y) < reach); if (near) near.also.push(q.p); else out.push({ ...q, also: [] }); }
    // A dance that also hosts a weekend has a small diamond beside its pin, the shape a weekend has on this map. `wide`: how far the pin reaches to the right with it.
    for (const q of out) { const on = q.p.id === me.picked; q.hosts = !going && hosts(q.p); q.dx = (q.p.hall ? 13 : 10.5) * (small ? 0.82 : 1) * (on ? 1.35 : 1); q.dk = (small ? 4.6 : 6) * (on ? 1.2 : 1); q.wide = q.hosts ? q.dx + q.dk : 0; }
    me.pins = out; taken = out.map(({ p, x, y, wide }) => { const r = (p.hall ? 10 : p.kind === 'hall' ? 7 : 8) * (small ? 0.85 : 1); return [x - r, y - r, x + Math.max(r, wide), y + r]; }); const font = getComputedStyle(document.body).fontFamily;
    const pet = !going && spotOfPet(T); if (pet) { const k = me.petSize(); taken.push([pet.x - 28 * k, pet.y - 60 * k, pet.x + 28 * k, pet.y + 4]); }
    g.strokeStyle = g.fillStyle = c.ink; g.lineWidth = 1.2; for (const q of out) if (q.from) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(q.from.x, q.from.y); g.lineTo(q.x, q.y); g.stroke(); g.globalAlpha = 1; g.beginPath(); g.arc(q.from.x, q.from.y, 2.4, 0, 7); g.fill(); }
    for (const q of [...out].reverse()) {
      const { p, x, y } = q, on = p.id === me.picked, r = (going && !on ? 5 : small ? 7.5 : 9) * (on ? 1.35 : 1);
      if (on) { g.fillStyle = c.accent; g.globalAlpha = 0.28; g.beginPath(); g.arc(x, y, r + 9, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.lineWidth = 1.6;
      if (p.hall) { starAt(x, y, r * 1.28); g.fillStyle = c.star; g.strokeStyle = c.starInk; g.fill(); g.stroke(); }
      else { if (p.kind === 'hall') { g.beginPath(); g.arc(x, y, r * 0.66, 0, 7); } else diamond(x, y, r * 0.9); g.fillStyle = c.accent; g.strokeStyle = c.panel; g.fill(); g.stroke(); }
      if (q.hosts) { diamond(x + q.dx, y, q.dk); g.fillStyle = c.accent; g.strokeStyle = c.panel; g.fill(); g.stroke(); }
    }
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    const say = (t, x, y, col, halo) => { g.lineWidth = 3.4; g.strokeStyle = halo; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    const over = b => taken.reduce((v, q) => v + Math.max(0, Math.min(b[2], q[2]) - Math.max(b[0], q[0])) * Math.max(0, Math.min(b[3], q[3]) - Math.max(b[1], q[1])), 0) + (b[0] < 0 || b[1] < 0 || b[2] > W || b[3] > H ? 200 : 0);
    // The biggest first (and a fan's before its neighbors'): its name, where there's room, and then how many more there are, at whichever corner has room. One of the biggest is always
    // named, if need be over a small pin. A gold number has a hall you can dance in here behind it.
    const turn = q => (q.p.id === me.picked ? 0 : q.p.size >= 5 ? 1 : q.from ? 2 : 3); me.named = []; for (const q of [...out].sort((a, b) => turn(a) - turn(b))) {
      const { p, x, y } = q, on = p.id === me.picked, n = q.also.length, big = p.size >= 5, box = (l, u, w, h) => [l, u, l + w, u + h], best = list => list.reduce((a, b) => (over(b) < over(a) - 1 ? b : a));
      if (going ? on : on || !small || p.size >= 4 || out.length < 12) {
        g.font = `${on || big ? 700 : 600} ${on ? 14 : small ? 11.5 : big ? 13.5 : 12.5}px ${font}`; const w = g.measureText(p.short).width + 4, r = small ? 9 : 12, out = Math.max(r, q.wide + 3), right = [x + out, y], left = [x - r - w, y], under = [x - w / 2, y + r + 7], above = [x - w / 2, y - r - 8];
        const ways = (q.side < 0 ? [left, under] : q.side > 0 ? [right, under] : q.from ? [under, right, left] : [right, left, under, above, [x + out - 3, y + 8], [x + out - 3, y - 8], [x - r - w + 3, y + 8], [x - r - w + 3, y - 8]]).map(([l, m]) => box(l, m - 8, w, 16)), b = ways.find(free) || (on || big || q.from ? best(ways) : null);
        if (b && (free(b) || on || over(b) < (p.size >= 6 || q.from ? 300 : 150))) { taken.push(b); g.textAlign = 'left'; say(p.short, b[0] + 2, b[1] + 8.5, c.ink, c.panel); me.named.push(p.id); }
      }
      if (n) { const t = '+' + n, h = small ? 14 : 16, gold = !p.hall && q.also.some(o => o.hall); g.font = `700 ${small ? 10 : 11}px ${font}`; const w = Math.max(h + 2, g.measureText(t).width + (small ? 7 : 9)), b = best([[x + 5, y - h - 3], [x + 5, y + 4], [x - 5 - w, y - h - 3], [x - 5 - w, y + 4], [x + Math.max(11, q.wide + 2), y - h / 2], [x - 11 - w, y - h / 2]].map(([l, u]) => box(l, u, w, h))); g.fillStyle = gold ? c.star : c.ink; g.beginPath(); g.roundRect(b[0], b[1], w, h, h / 2); g.fill(); g.fillStyle = gold ? c.starInk : c.panel; g.textAlign = 'center'; g.fillText(t, b[0] + w / 2, b[1] + h / 2 + 0.4); taken.push(b); }
    }
    if (!going) { g.textAlign = 'center'; for (const s of me.states || []) { g.font = `600 ${R > 2600 ? 13 : 11}px ${font}`; const w = g.measureText(s.text).width / 2 + 4; if (!free([s.x - w, s.y - 8, s.x + w, s.y + 8])) continue; g.globalAlpha = 0.8; g.fillStyle = c.muted; g.fillText(s.text, s.x, s.y); g.globalAlpha = 1; } }
  }
  // The pet is smaller on the whole map, so it doesn't stand in front of half of New England.
  me.petSize = () => (W < 480 ? 0.8 : 1) * (0.55 + 0.45 * clamp(Math.log(me.view.R / 600) / Math.log(4), 0, 1));
  const petHere = () => settings.pet && pet.me, spotOfPet = T => { if (!petHere()) return null; const p = spot(place[me.at].u, T); return p.z > 0.05 && p.x > -40 && p.x < W + 40 && p.y > -20 && p.y < H + 90 ? p : null; };

  // ---- Moving about ----
  const set = v => { me.view = { lat: clamp(v.lat, -80, 85), lon: ((v.lon + 540) % 360) - 180, R: clamp(v.R, smallest(), RMAX) }; me.stale = true; };
  const between = (a, b, k) => { const w = apart(a, b), s = Math.sin(w); return w < 1e-6 ? a : a.map((q, i) => (q * Math.sin((1 - k) * w) + b[i] * Math.sin(k * w)) / s); };
  me.between = between;
  // Gliding to a view: straight round the ball, rising a little on a long way.
  function glide(to, ms = 750) {
    spin = null; const from = { ...me.view }, a = unit(from.lat, from.lon), b = unit(to.lat, to.lon), far = apart(a, b); to = { ...to, R: clamp(to.R, smallest(), RMAX) }; if (calm.matches || !el.open) { me.fly = null; set(to); return; }
    const low = Math.min(from.R, to.R, Math.max(smallest(), W * 1.1 / Math.max(far, 1e-3))), dip = Math.log(low / Math.sqrt(from.R * to.R)); me.fly = { t0: performance.now(), ms, step: k => { const e = ease(k), [lat, lon] = back(between(a, b, e)); set({ lat, lon, R: Math.exp(Math.log(from.R) * (1 - e) + Math.log(to.R) * e + (dip < 0 ? dip * Math.sin(Math.PI * e) : 0)) }); } };
  }
  const zoom = (k, x = W / 2, y = H / 2) => { const p = under(x, y), v = me.view; set({ ...v, R: v.R * k }); if (p) { const q = spot(unit(...p)); pan(x - q.x, y - q.y); } };
  function pan(dx, dy) { const v = me.view; set({ ...v, lon: v.lon - dx / v.R / Math.max(0.2, Math.cos(v.lat * D)) / D, lat: v.lat + dy / v.R / D }); }
  const fit = list => { const m = [0, 1, 2].map(i => list.reduce((s, p) => s + p.u[i], 0)), l = Math.hypot(...m), u = m.map(q => q / l), wide = Math.max(...list.map(p => apart(u, p.u))), [lat, lon] = back(u); return { lat, lon, R: clamp(Math.min(W, H) * 0.42 / Math.max(wide, 1e-4), me.view.R * 1.7, RMAX) }; };
  // Close enough for a knot to hang in its fan, clear of everybody else.
  const roomFor = k => { const { r } = fanOf(k.length), v = fit(k), far = Math.min(1, ...all.filter(p => seen(p) && !k.includes(p)).map(p => Math.min(...k.map(o => apart(o.u, p.u))))); return { ...v, R: clamp((r + 60) / far, Math.max(FAN * 1.4, Math.min(me.view.R, FAN * 4)), RMAX) }; };
  const nearest = (x, y) => { let best = null, d = 24; for (const q of me.pins) { const e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; best = q; } } return best; };
  function tap(x, y) {
    if (me.fly && me.fly.ride) { me.finish(); return; }
    const q = nearest(x, y); if (!q) return; if (!q.also.length) { choose(q.p.id); return; }
    // Several places: go closer, till they come apart. Those that never will (two halls round the corner from each other) hang in a fan, and are listed as well.
    const of = [q.p, ...q.also], ks = knots(of); if (me.view.R < RMAX * 0.98 && ks.length > 1) { glide(fit(of)); return; }
    me.bunch = of.map(p => p.id); me.picked = me.weekend = null; me.trail = null; me.stale = true; card(); list(); $('mapSide').scrollTop = 0; glide(roomFor(ks[0]), 700);
  }
  const fingers = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { if (e.button) return; cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (me.fly && !me.fly.ride) me.fly = null; spin = null; drag = { x: e.offsetX, y: e.offsetY, x0: e.offsetX, y0: e.offsetY, moved: false, vx: 0, vy: 0, t: performance.now() }; pinch = 0; });
  cv.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) { cv.style.cursor = nearest(e.offsetX, e.offsetY) ? 'pointer' : ''; return; } fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (me.fly && me.fly.ride) return;
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (pinch) { zoom(d / pinch, x, y); pan(x - drag.x, y - drag.y); } pinch = d; drag = { ...drag, x, y, moved: true, vx: 0, vy: 0 }; return; }
    const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (!drag.moved && Math.hypot(e.offsetX - drag.x0, e.offsetY - drag.y0) < 5) return; const now = performance.now(), dt = Math.max(8, now - drag.t); pan(dx, dy); drag = { ...drag, x: e.offsetX, y: e.offsetY, moved: true, vx: dx / dt, vy: dy / dt, t: now };
  });
  const up = e => { if (!fingers.delete(e.pointerId)) return; pinch = 0; if (fingers.size) { const [x, y] = [...fingers.values()][0]; drag = { ...drag, x, y, moved: true, vx: 0, vy: 0 }; return; } const d = drag; drag = null; if (!d || e.type === 'pointercancel') return; if (!d.moved) tap(e.offsetX, e.offsetY); else if (!calm.matches && performance.now() - d.t < 60 && Math.hypot(d.vx, d.vy) > 0.15) spin = [d.vx, d.vy]; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (me.fly && me.fly.ride) return; me.fly = null; zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * 0.0032), e.offsetX, e.offsetY); }, { passive: false });
  cv.addEventListener('keydown', e => { const a = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (a) pan(...a); else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4); else if (e.key === '0') glide(home()); else return; e.preventDefault(); e.stopPropagation(); });
  $('mapIn').onclick = () => glide({ ...me.view, R: me.view.R * 1.9 }, 300); $('mapOut').onclick = () => glide({ ...me.view, R: me.view.R / 1.9 }, 300); $('mapHome').onclick = () => glide(home());

  // ---- The list, and a place's card ----
  const GEM = 'M10 4l6 6-6 6-6-6z', gem = `<svg class="mapmark" viewBox="0 0 20 20" aria-hidden="true"><path d="${GEM}" fill="var(--accent)"/></svg>`;
  const mark = p => `<svg class="mapmark" viewBox="0 0 20 20" aria-hidden="true">${p.hall ? `<path d="M10 1.800l2.500 5.300 5.800.7-4.300 4 1.100 5.800L10 14.700l-5.100 2.900L6 11.800l-4.300-4 5.800-.7z" fill="#ffc93c" stroke="#4a3300" stroke-width="1.500" stroke-linejoin="round"/>` : p.kind === 'hall' ? '<circle cx="10" cy="10" r="4.500" fill="var(--accent)"/>' : `<path d="${GEM}" fill="var(--accent)"/>`}</svg>`;
  // What the marks mean, over the list.
  $('mapKey').innerHTML = [[{ hall: 1 }, 'Dance here'], [{ kind: 'hall' }, 'Regular dance'], [{}, 'Weekend or camp']].map(([p, t]) => `<span>${mark(p)}${t}</span>`).join('');
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const MONTHS = 'January,February,March,April,May,June,July,August,September,October,November,December'.split(','), byName = (a, b) => a.short.localeCompare(b.short);
  // The long groups have headings of their own: a state or province for the dances, the month they begin for the weekends, and the country for all of those abroad.
  // (A weekend with a host is under its month too, and says where it is. One abroad is only on its host's card. A hall is under its own heading, but not when only weekends are asked for.)
  const GROUPS = [['Dance here in the simulator', p => p.hall], ['Halls we’d like to build', p => p.wish && !p.hall], ['More places to dance', p => !p.wish && !p.hall && p.kind === 'hall' && !abroad(p), stateOf], ['Festivals, weekends and camps', p => p.host || (!p.wish && !p.hall && p.kind !== 'hall' && !abroad(p) && p.month), p => MONTHS[p.month - 1] || 'At other times'], ['Around the world', p => !p.host && !p.wish && !p.hall && abroad(p), stateOf]];
  const WHEN = { weekly: p => p.often === 'weekly', monthly: p => !!p.often && p.often !== 'seldom', away: p => p.kind !== 'hall' || !!p.weekends };
  function rows(of) {
    const ul = make('ul'); for (const p of of) { const b = make('button', 'maprow'); b.type = 'button'; b.dataset.place = p.id; const at = p.host && place[p.host]; b.innerHTML = at ? gem : mark(p); const t = make('span'), name = make('b', '', p.name); if (hosts(p)) { name.append(' '); name.insertAdjacentHTML('beforeend', gem); name.lastChild.classList.add('mapgem'); } t.append(name, make('small', '', at ? `${p.when} · ${at.address && at.kind === 'hall' ? '' : at.name + ', '}${at.town}` : p.town + (p.when ? ' · ' + p.when : ''))); b.append(t); if (me.been.includes(p.id)) b.append(make('i', 'mapbeen', 'visited')); b.onclick = () => choose(p.id); const li = make('li'); li.append(b); ul.append(li); } return ul;
  }
  function list() {
    const box = $('mapList'), find = $('mapFind').value.trim().toLowerCase(), words = p => [p.name, p.short, p.town, p.when, p.about, ...(p.facts || [])], has = list => !find || list.join(' ').toLowerCase().includes(find);
    // A place is found by its weekends too: ContraCopia finds the Irish Center.
    const own = p => [...words(p), ...(NOTES[p.id].dances || []).flat(), ...(NOTES[p.id].facts || [])], hit = p => (!me.when || WHEN[me.when](p)) && has([...own(p), ...(p.weekends || []).flatMap(words)]), of = all.filter(hit); box.replaceChildren();
    const away = me.when === 'away', held = me.when && !away ? [] : of.filter(p => !abroad(p)).flatMap(p => (p.weekends || []).filter(w => has([...words(w), p.name, p.short, p.town]))), rowsOf = [...of.filter(p => !(away && p.kind === 'hall' && !abroad(p))), ...held];
    // The globe shows the same places as the list.
    me.shown = of.length < all.length ? new Set(of.map(p => p.id)) : null; me.stale = true; for (const b of $('mapWhen').children) b.setAttribute('aria-pressed', b.dataset.when === me.when);
    const title = (tag, text, n) => { const h = make(tag, '', text + ' '); h.append(make('i', '', String(n))); return h; };
    if (me.bunch) { const b = make('button', 'linkish', '‹ All places'); b.type = 'button'; b.id = 'mapEverywhere'; b.onclick = () => { me.bunch = null; list(); $('mapFind').focus({ preventScroll: true }); }; box.append(b, title('h3', 'Close together here', me.bunch.length), rows(me.bunch.map(id => place[id]).sort(byName))); }
    else for (const [name, is, by] of GROUPS) {
      const some = rowsOf.filter(is); if (!some.length) continue; box.append(title('h3', name, some.length)); if (!by) { box.append(rows(some)); continue; }
      const parts = new Map(); for (const p of [...some].sort(byName)) { const k = by(p); parts.set(k, [...(parts.get(k) || []), p]); } const order = k => (MONTHS.includes(k) ? String.fromCharCode(65 + MONTHS.indexOf(k)) : k);
      for (const k of [...parts.keys()].sort((a, b) => order(a).localeCompare(order(b)))) box.append(title('h4', k, parts.get(k).length), rows(parts.get(k)));
    }
    if (!of.length && !me.bunch) box.append(make('p', 'small', me.when ? 'Nothing by that name among these. Try All.' : 'No place by that name on the map yet.'));
    const n = me.been.length, egg = petHere() && !pet.me.out, who = egg ? 'the egg' : petHere() ? pet.me.name : ''; $('mapPet').textContent = (n > 1 ? `${egg ? 'The egg has' : who ? who + ' has' : 'You’ve'} been to ${n} of the ${all.length} places.` : who ? `Choose a place, and ${who} will go and see it.` : 'Choose a place to travel there.') + (egg ? ' Hatch it on the dance floor to see who’s inside.' : '');
  }
  const HARD = ['', 'Simple to build', 'Some work to build', 'Hard to build'];
  function card() {
    const p = place[me.picked], box = $('mapCard'); $('mapSide').classList.toggle('oncard', !!p); box.hidden = !p; if (!p) return; box.replaceChildren();
    const back = make('button', 'linkish', me.bunch ? `‹ ${me.bunch.length} places close together` : '‹ All places'); back.type = 'button'; back.id = 'mapBack'; back.onclick = () => { me.finish(); me.picked = me.weekend = null; me.stale = true; card(); list(); $('mapFind').focus({ preventScroll: true }); };
    const h = make('h3', '', p.name), story = make('p', '', p.about); h.id = 'mapName'; h.tabIndex = -1; box.append(back, h, make('p', 'maptown', p.town + (p.when ? ' · ' + p.when : '')), ...(p.address ? [make('p', 'maptown', p.address)] : []), story);
    if (p.hall) { const s = make('p', 'mapstate'); s.innerHTML = mark(p); s.append(make('span', '', p.imagined ? 'You can dance here, but only in the simulator.' : 'You can dance here in the simulator.')); box.append(s); }
    else if (p.wish) { const s = make('div', 'mapstate'), t = make('span'); t.append(make('b', '', 'On our list. ' + HARD[p.wish[0]] + '. '), p.wish[1]); s.append(t); box.append(s); }
    const row = make('div', 'row'), go = (text, act, cls) => { const b = make('button', cls, text); b.type = 'button'; b.onclick = act; row.append(b); return b; };
    if (p.hall) go('Dance here', () => dance(p), 'primary').id = 'mapDance';
    const a = make('a', 'btnlink', 'Their website'); a.href = p.web; a.target = '_blank'; a.rel = 'noopener'; row.append(a);
    if (!calm.matches) { const b = go(me.from && me.from !== p.id ? 'Travel again' : 'Travel here', () => again()); b.id = 'mapAgain'; b.title = 'Go once more, some other way'; }
    box.append(row); const { dances, facts } = NOTES[p.id];
    // The weekends held here, each opened by a press. One by itself is open. The one that was asked for is open too, and comes first, right under the place's name.
    if (p.weekends) {
      const asked = p.weekends.find(w => w.id === me.weekend), all = asked ? [asked, ...p.weekends.filter(w => w !== asked)] : p.weekends, div = make('div', 'mapweekends'), part = [make('h4', '', p.kind === 'camp' ? 'Weekends and weeks here' : all.length > 1 ? 'Dance weekends here' : 'A dance weekend here'), div]; if (asked) story.before(...part); else box.append(...part);
      for (const w of all) {
        const d = make('details'), s = make('summary'), t = make('span'), link = make('a', 'btnlink', 'Its website'); d.dataset.weekend = w.id; d.open = w === asked || all.length === 1; link.href = w.web; link.target = '_blank'; link.rel = 'noopener';
        s.innerHTML = gem; t.append(make('b', '', w.name), make('small', '', w.when)); s.append(t); d.append(s, make('p', '', w.about)); if (w.where) d.append(make('p', 'small', w.where + '.')); if (w.facts) { const ul = make('ul', 'mapfacts'); for (const f of w.facts) ul.append(make('li', '', f)); d.append(ul); } d.append(link); div.append(d);
      }
    }
    if (dances) { const ul = make('ul', 'mapdances'); for (const [when, what, more] of dances) { const li = make('li'); li.append(make('small', '', when), make('b', '', what)); if (more) li.append(make('span', '', more)); ul.append(li); } box.append(make('h4', '', p.imagined ? 'What’s really held aboard' : 'The dances'), ul); }
    if (facts) { const ul = make('ul', 'mapfacts'); for (const t of facts) ul.append(make('li', '', t)); box.append(make('h4', '', 'Did you know?'), ul); }
    box.append(make('p', 'small', (dances ? `Gathered in ${NOTES_READ}. ` : '') + (p.imagined ? 'No contra dance is held here: we imagined it. Her real sailing days are on her own website.' : 'Dances move and change. Check with the organizers before you travel.'))); $('mapSide').scrollTop = 0;
  }
  function dance(p) { me.finish(); el.close(); setMode('watch'); settings.set('hall', p.hall); if (!settings.view3d && !$('view3d').disabled) settings.set('view3d', true); }
  const keep = () => store('contra.map', JSON.stringify({ at: me.at, been: me.been }));
  // Not so close that there's nothing round it; but a place that's on the map already, close up, stays as close as it is.
  const stay = p => { const q = spot(p.u), v = me.view.R; return v > 6000 && q.z > 0 && q.x > 0 && q.x < W && q.y > 0 && q.y < H ? v : 0; };
  const near = p => { const [lat, lon] = p.at; return { lat, lon, R: stay(p) || clamp(me.view.R, 2600, 6000) }; };
  function choose(id) {
    const p = place[homeOf(id)]; if (!p) return; me.finish(); const from = me.at; me.weekend = p.id === id ? null : id; id = me.picked = p.id; me.trail = null; me.stale = true;
    const goes = from !== id; if (goes) { me.from = from; me.at = id; if (!me.been.includes(from)) me.been.push(from); if (!me.been.includes(id)) me.been.push(id); keep(); }
    card(); list(); if (goes && !calm.matches && el.open && journeys.go(place[from], p)) return; glide(near(p), 900);
  }
  // The same trip again, another way.
  function again() { const p = place[me.picked]; if (!p) return; me.finish(); let from = place[me.from && me.from !== p.id ? me.from : p.id === 'glenEcho' ? 'guidingStar' : 'glenEcho']; me.at = p.id; journeys.go(from, p, true); }
  // The map hides the floor on a phone, and a journey is better smooth: the dancers wait to be drawn. (The dance and its music go on.)
  me.covers = () => el.open && (PHONE.matches || !!(me.fly && me.fly.ride));
  me.finish = () => { if (me.fly) { const f = me.fly; me.fly = null; if (f.done) f.done(); } };

  // ---- Open, close, and one picture ----
  function size() { const b = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(b.width), h = Math.round(b.height); if (!w || !h || (w === W && h === H)) return; const was = W; W = me.W = w; H = me.H = h; cv.width = w * dpr; cv.height = h * dpr; if (!me.view.R) me.view = home(); else if (!was) set(me.view); set(me.view); }
  function tick(now) {
    if (!el.open) { raf = 0; return; } raf = requestAnimationFrame(tick);
    guarded('the map', () => {
      size(); if (!W) return; const dt = Math.min(60, now - last); last = now;
      if (me.fly) { const f = me.fly, k = clamp((now - f.t0) / f.ms, 0, 1); f.step(k); if (k >= 1 && me.fly === f) { me.fly = null; if (f.done) f.done(); } } else if (spin) { pan(spin[0] * dt, spin[1] * dt); const q = Math.exp(-dt / 260); spin = [spin[0] * q, spin[1] * q]; if (Math.hypot(...spin) < 0.02) spin = null; }
      const moved = me.stale; if (me.stale) { me.stale = false; draw(); } journeys.tick(now, moved);
    });
  }
  me.open = () => {
    for (const d of DRAWERS) if ($(d).open) $(d).close(); me.bunch = null;
    if (!me.at) { let k = null; try { k = JSON.parse(recall('contra.map')); } catch (e) { /* a fresh start */ } const here = all.find(p => p.hall && p.hall === settings.hall) || place.glenEcho; me.at = (k && homeOf(k.at)) || here.id; me.been = k && Array.isArray(k.been) ? [...new Set(k.been.map(i => (typeof i === 'string' ? homeOf(i) : null)).filter(Boolean))] : []; }
    if (!el.open) { if (el.showModal) el.showModal(); else el.show(); } tones = null; me.stale = true; W = H = 0; size(); card(); list(); journeys.wake(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    if (!PHONE.matches) $(me.picked ? 'mapName' : 'mapFind').focus({ preventScroll: true });
  };
  // A hall's card, without going anywhere: "About this hall" in the menu.
  me.about = id => { me.open(); me.picked = id; me.weekend = null; me.trail = null; me.stale = true; card(); glide(near(place[id]), 700); if (!PHONE.matches) $('mapName').focus({ preventScroll: true }); };
  el.addEventListener('close', () => { if (el.open) return; me.finish(); journeys.sleep(); fingers.clear(); drag = spin = null; });
  $('mapClose').onclick = () => el.close(); $('mapBtn').onclick = me.open; $('mapFind').addEventListener('input', () => { me.bunch = null; list(); });
  for (const b of $('mapWhen').children) b.onclick = () => { me.when = b.dataset.when; me.bunch = null; list(); $('mapSide').scrollTop = 0; };
  Object.assign(me, { weekends, tap, draw, stay, sizeOf, spot, spotOfPet, turned, unit, backTo: back, km, apart, set, glide, near, choose, petHere, card, list, smallest, tones: () => tones, RMAX }); return me;
})();

