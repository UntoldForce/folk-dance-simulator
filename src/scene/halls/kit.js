// The tools a hall is built with. `on(wall)` gives a wall's own way of measuring: `a` along it from its middle, z up, `out` from it into the room.
function hallKit(W, L, H, hall) {
  const groups = { N: [], S: [], E: [], W: [], C: [], deck: [], fan: [], lines: [] }, lamps = [], sparks = {}; let g = groups.N, lit = 0;
  const hex = c => (Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)), tone = (c, k) => hex(c).map(v => v * k);
  const add = V3.add, k = {
    W, L, H, hex, tone, into: n => { g = groups[n]; return k; }, lamp: (x, y, z, r, b) => lamps.push([x, y, z, r, b]),
    // A small light that glows (SHADERS.spark), in group n: how wide its glow is, its colour, and what it is. 'sky' is a group for the ones that are always there.
    spark(n, x, y, z, r, c, kind = 0) { (sparks[n] = sparks[n] || []).push(x, y, z, ...hex(c), r, kind, (++lit * 0.618034) % 1); return k; },
    // One flat face: from o along u and v (they turn anticlockwise seen from the front), in nu by nv pieces so that light can fall across it.
    quad(o, u, v, c, nu = 1, nv = 1, glow = 0) { const n = V3.norm(V3.cross(u, v)), col = hex(c); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = (s, t) => [0, 1, 2].map(q => o[q] + u[q] * s / nu + v[q] * t / nv), A = p(i, j), B = p(i + 1, j), C = p(i + 1, j + 1), D = p(i, j + 1); for (const z of [A, B, C, A, C, D]) g.push([z, n, col, glow]); } return k; },
    // A flat shape with corners `pts` [along, up], on the plane through o.
    poly(o, u, v, pts, c, glow = 0) { const n = V3.norm(V3.cross(u, v)), col = hex(c), P = pts.map(([s, t]) => [0, 1, 2].map(q => o[q] + u[q] * s + v[q] * t)); for (let i = 1; i + 1 < P.length; i++) for (const z of [P[0], P[i], P[i + 1]]) g.push([z, n, col, glow]); return k; },
    // A face through any corners, its front toward the point `to` (for curves, which have no walls to measure along).
    face(P, c, to, glow = 0) { let n = V3.norm(V3.cross(V3.sub(P[1], P[0]), V3.sub(P[2], P[0]))); if (V3.dot(n, V3.sub(to, P[0])) < 0) n = n.map(v => -v); const col = hex(c); for (let i = 1; i + 1 < P.length; i++) for (const z of [P[0], P[i], P[i + 1]]) g.push([z, n, col, glow]); return k; },
    // A box by its middle and half its sizes, along the axes u, v and up.
    box(o, h, c, u = [1, 0, 0], v = [0, 1, 0], glow = 0, w = [0, 0, 1]) { const at = (a, b, d) => [0, 1, 2].map(q => o[q] + u[q] * a * h[0] + v[q] * b * h[1] + w[q] * d * h[2]), s = (a, b) => [0, 1, 2].map(q => b[q] - a[q]), f = (a, b, d) => k.quad(a, s(a, b), s(a, d), c, 1, 1, glow);
      f(at(-1, -1, 1), at(1, -1, 1), at(-1, 1, 1)); f(at(-1, 1, -1), at(1, 1, -1), at(-1, -1, -1)); f(at(-1, -1, -1), at(1, -1, -1), at(-1, -1, 1)); f(at(1, 1, -1), at(-1, 1, -1), at(1, 1, 1)); f(at(1, -1, -1), at(1, 1, -1), at(1, -1, 1)); f(at(-1, 1, -1), at(-1, -1, -1), at(-1, 1, 1)); return k; },
    // A round thing standing up: rings of [radius, height].
    turned(x, y, rings, c, sides = 8, glow = 0) { for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < sides; j++) { const p = (r, a) => [x + r[0] * Math.cos(a), y + r[0] * Math.sin(a), r[1]], a = j / sides * 2 * Math.PI, b = (j + 1) / sides * 2 * Math.PI, P = [p(rings[i], a), p(rings[i], b), p(rings[i + 1], b), p(rings[i + 1], a)], n = V3.norm(V3.cross(V3.sub(P[1], P[0]).some(v => Math.abs(v) > 1e-6) ? V3.sub(P[1], P[0]) : V3.sub(P[2], P[3]), V3.sub(P[3], P[0]))); for (const q of [0, 1, 2, 0, 2, 3]) g.push([P[q], n, hex(c), glow]); } return k; },
    on(name) {
      const N = { N: [0, -1, 0], S: [0, 1, 0], E: [-1, 0, 0], W: [1, 0, 0] }[name], U = V3.cross([0, 0, 1], N), O = { N: [0, 0, 0], S: [0, -L, 0], E: [W / 2, -L / 2, 0], W: [-W / 2, -L / 2, 0] }[name], len = name === 'N' || name === 'S' ? W : L; g = groups[name];
      const at = (a, z, out = 0) => [0, 1, 2].map(q => O[q] + U[q] * a + N[q] * out + (q === 2 ? z : 0)), w = {
        len, at, U, N,
        flat: (a, z, wd, h, c, out = 0.02, glow = 0) => { k.quad(at(a - wd / 2, z, out), U.map(v => v * wd), [0, 0, h], c, Math.ceil(wd / 0.7), Math.ceil(h / 0.7), glow); return w; },
        shape: (pts, c, out = 0.02, glow = 0) => { k.poly(at(0, 0, out), U, [0, 0, 1], pts, c, glow); return w; },
        block: (a, z, wd, h, d, c, out = 0, glow = 0) => { k.box(at(a, z + h / 2, out + d / 2), [wd / 2, d / 2, h / 2], c, U, N.map(v => -v), glow); return w; },
        arch: (a, z, wd, h, c, out = 0.02, glow = 0, n = 8) => { const r = wd / 2, P = [[a - r, z], [a + r, z]]; for (let i = 0; i <= n; i++) P.push([a + r * Math.cos(Math.PI * i / n), z + h - r + r * Math.sin(Math.PI * i / n)]); return w.shape(P, c, out, glow); },
        post: (a, out, rings, c, sides = 6, glow = 0) => { const p = at(a, 0, out); k.turned(p[0], p[1], rings, c, sides, glow); return w; },
        // A picture frame round a shape: four strips.
        frame: (a, z, wd, h, t, d, c) => { w.block(a, z + h, wd + 2 * t, t, d, c); w.block(a, z - t, wd + 2 * t, t, d, c); w.block(a - wd / 2 - t / 2, z, t, h, d, c); return w.block(a + wd / 2 + t / 2, z, t, h, d, c); },
        // Glass in small panes.
        panes: (a, z, wd, h, nx, ny, glass, bar, out = 0.02, glow = 0) => { w.flat(a, z, wd, h, glass, out, glow); for (let i = 0; i <= nx; i++) w.block(a - wd / 2 + wd * i / nx, z, 0.035, h, 0.03, bar, out); for (let j = 0; j <= ny; j++) w.block(a, z + h * j / ny - 0.0175, wd, 0.035, 0.03, bar, out); return w; },
        lamp: (a, z, out, r, b) => { const p = at(a, z, out); lamps.push([...p, r, b]); return w; },
      }; return w; },
    // The light on every corner: what's everywhere, a little less low down and in the corners, and what each lamp adds.
    light() {
      const out = {}, [w0, w1, w2] = hall.warm, glows = {}, air = hall.air, base = hall.base, n = lamps.length, J = new Float64Array(n * 5); lamps.forEach((l, i) => J.set(l, i * 5));   // (plain numbers in rows: a hall has some fifty thousand corners, and this is most of what it takes to build one)
      let many = 0; for (const g in groups) many += groups[g].length; const all = new Float32Array(many * 6); let at = 0;
      const byLamps = (e, p, m) => { const px = p[0], py = p[1], pz = p[2], mx = m[0], my = m[1], mz = m[2]; for (let i = 0; i < n * 5; i += 5) { const X = J[i] - px, Y = J[i + 1] - py, Z = J[i + 2] - pz, r = J[i + 3], q = X * X + Y * Y + Z * Z, far = 16 * r * r; if (q < far) e += J[i + 4] * Math.max(0, 0.3 + 0.7 * (X * mx + Y * my + Z * mz) / (Math.sqrt(q) || 1)) / (1 + q / (r * r)) * (1 - q / far); } return e; };
      // After dark (`air`: the colour of what light the sky gives; `warm`: the lamps'), nothing shines with daylight, and the lamps' light falls on everything.
      const night = (p, m) => { const sky = base * (0.7 + 0.3 * m[2]) * (0.82 + 0.18 * Math.max(-1.5, Math.min(1, p[2] / 1.2))), k = byLamps(0, p, m); return air.map((v, i) => 1.12 * (1 - Math.exp(-1.15 * (sky * v + k * hall.warm[i])))); };
      const day = (p, m) => 1.12 * (1 - Math.exp(-byLamps(base * (0.86 + 0.14 * m[2]) * (0.82 + 0.18 * Math.min(1, p[2] / 1.2)), p, m) * 1.15));
      { let v = []; for (const n in sparks) { glows[n] = [v.length / 9, sparks[n].length / 9]; v = v.concat(sparks[n]); } if (v.length) glows.v = new Float32Array(v); }
      for (const g in groups) { const from = at / 6; let face = null, seen = [], lit = [];
        for (const [p, m, c, glow] of groups[g]) {
          if (m !== face) { face = m; seen = []; lit = []; } let e = air ? null : glow;   // (a face's corners are shared: each is lit once)
          if (!e) { let i = seen.length; while (i-- && seen[i] !== p); if (i >= 0) e = lit[i]; else { e = air ? night(p, m) : day(p, m); seen.push(p); lit.push(e); } }
          all[at++] = p[0]; all[at++] = p[1]; all[at++] = p[2];
          if (air) { all[at++] = Math.min(1, c[0] * e[0]); all[at++] = Math.min(1, c[1] * e[1]); all[at++] = Math.min(1, c[2] * e[2]); } else { all[at++] = Math.min(1, c[0] * e * (glow ? 1 : w0)); all[at++] = Math.min(1, c[1] * e * (glow ? 1 : w1)); all[at++] = Math.min(1, c[2] * e * (glow ? 1 : w2)); }
        }
        out[g] = [from, at / 6 - from]; }
      return { v: all, groups: out, sparks: glows.v ? glows : null, lamps }; },
  };
  return k;
}
const hallCache = new Map();
// A hall as it is now. (`night`: whether it's to be after dark. If the hall has a `night` in HALLS, that goes over the rest.)
const hallDark = (id, night) => !!(night && HALLS[id] && HALLS[id].night), hallAt = (id, night) => { const h = HALLS[id]; return hallDark(id, night) ? h.dark || (h.dark = { ...h, ...h.night }) : h; };
// Whether the real hall has floor for a dance `x` metres across and `y` along: 'roomy' (with a way round the dancers, and floor enough for each), 'tight', or 'no'.
// There's no rule for this, only what organizers say: about 20 square feet a dancer (docs/HALLS.md, "How many fit"). ROOM_FOR: metres to spare at each side and at the foot (or, on a floor that's laid, to its edge), and square metres each.
const ROOM_FOR = { roomy: { side: 1.5, foot: 1.1, edge: 0.6, each: 1.86 }, tight: { side: 0.9, foot: 0.7, edge: 0.3, each: 0 } };
function hallTakes(id, { x, y, dancers, kind }) {
  const h = HALLS[id]; if (!h) return 'roomy'; if (h.laid) { const fits = m => x + 2 * m.edge <= h.laid.W && y + 2 * m.edge <= h.laid.L && dancers * m.each <= h.laid.W * h.laid.L; return fits(ROOM_FOR.roomy) ? 'roomy' : fits(ROOM_FOR.tight) ? 'tight' : 'no'; }   // (a floor laid in a bigger room: they stay on it, and the way round is off it)
  const [across, along] = danceAcross(h, { kind }) ? [y, x] : [x, y], W = h.W * (1 - 2 * (h.beside || 0)), L = h.L - h.apron - (h.foot || 0);   // (beside a row of posts, there's only that side of the room, but nobody needs a way round next to them)
  const fits = m => across + m.side + (h.beside ? ROOM_FOR.tight.side : m.side) <= W && along + (h.gap || 0.9) + m.foot <= L && dancers * m.each <= W * L; return fits(ROOM_FOR.roomy) ? 'roomy' : fits(ROOM_FOR.tight) ? 'tight' : 'no';
}
// The room for a dance whose dancers take up `b`; side: they dance across it (see hallPlace). It's longer or wider than the real one when they need it; `real`: only if they couldn't be in it at all.
function hallRoom(id, b, side = false, night = false, real = false) {
  const h = hallAt(id, night); if (!h) return null; const X = b.maxX - b.minX, Y = b.maxY - b.minY, W = Math.max(h.W, h.laid ? X + h.W - h.laid.W + 0.6 : real ? ((side ? Y : X) + 0.9) / (1 - 2 * (h.beside || 0)) : Math.ceil(h.beside ? 2 * X + 3.6 : (side ? Y : X) + 4)), L = Math.max(h.L, h.laid ? Y + h.L - h.laid.L + 0.6 : real ? (side ? X : Y) + h.apron + (h.gap || 0.9) + 0.6 + (h.foot || 0) : Math.ceil((side ? X : Y) + 7)), near = !!h.seats && (side ? Y : X) <= h.seats, key = [id, W, L, near, ...(h.air ? ['night'] : [])].join(); let r = hallCache.get(key);
  if (!r) { const k = hallKit(W, L, h.H, h); k.near = near; h.build(k, h); r = { ...k.light(), key, h, W, L, H: h.H, fans: k.fans || [] }; if (hallCache.size > 3) hallCache.clear(); hallCache.set(key, r); }
  return r;
}
// Where the room goes, round these dancers. Nearly everywhere the lines run up the hall to the band, so the room's x and y are the
// dancers' own, moved along. In a `sideways` hall (Pittsburgh) the lines run across, past the band, with the head of the set at its left as
// you face it: the room is a quarter turn round, and the dancers dance just as they always do. (Squares and circles have no lines to turn:
// couple 1 has its backs to the band there too.) at, back: from the room's x and y to the dancers', and the other way.
function hallPlace(id, b, c, night = false, real = false) {
  const h = hallAt(id, night); if (!h) return null; const side = danceAcross(h, c), r = hallRoom(id, b, side, night, real), midX = (b.minX + b.maxX) / 2, midY = (b.minY + b.maxY) / 2, off = (h.beside || 0) * r.W + (h.laid ? h.laid.x : 0), gap = h.gap || 0.9, stage = (side ? b.maxX : b.maxY) + h.apron + gap;   // (stage: where its wall is)
  return { ...r, room: r, side, turn: side ? -Math.PI / 2 : 0, deep: h.apron + gap + (side ? b.maxX - b.minX : b.maxY - b.minY), at: side ? (x, y) => [stage + y, midY - x] : (x, y) => [midX + x - off, stage + y], back: side ? (x, y) => [midY - y, x - stage] : (x, y) => [x - midX + off, y - stage] };
}

