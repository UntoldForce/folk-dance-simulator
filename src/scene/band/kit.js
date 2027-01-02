// ----- What instruments are made of, and how they're held -----
// Each instrument has an entry in PLAYERS, made by `instrument` in the files beside this one:
//   sits: how high its player's seat is (none: they stand); room: how wide and how deep the two of them are, in metres; back: they play behind the others; turn: how far they turn to the side, so that you see what they do (1: a quarter of a circle).
//   paint: its colours by name; shapes(k): its parts, k.part(name, () => …), each piece on a bone of its own if it moves; play(p): how it's held and played at a moment (`p`, from band.js), which gives
//     { lean, gaze, nod, sway: how the player stands; L, R: their hands (`grip`, `press`); things: [[part, ...frames]]: what to draw, and where each of its bones is }.
// A player's own directions: x in front, y to the left, z up, in metres from the floor between their feet. An instrument's: x along it (away from the player, or up), z out of its front.
const PLAYERS = {}, instrument = (id, facts) => { PLAYERS[id] = { id, room: [0.95, 0.8], ...facts }; };
// A frame: where something is (`O`), which way its x goes, and roughly which way its z does. `on(F, x, y, z)`: a spot on it; `way(F, x, y, z)`: a direction.
function frameOf(O, x, z) { const X = V3.norm(x), Y = V3.norm(V3.cross(z, X)), Z = V3.cross(X, Y); return { O, X, Y, Z }; }
const way = (F, x, y, z) => [0, 1, 2].map(i => F.X[i] * x + F.Y[i] * y + F.Z[i] * z), on = (F, x, y, z) => V3.add(F.O, way(F, x, y, z)), shifted = (F, x, y, z) => ({ ...F, O: on(F, x, y, z) });
const STANDING = frameOf([0, 0, 0], [1, 0, 0], [0, 0, 1]);   // (what's on the floor, where the player is)
const between = (a, b, u) => a.map((v, i) => lerp3(v, b[i], u));
// A hand: `grip` has its palm on a spot, `press` its fingertips. Which way the fingers go, which way the palm looks, and (if it matters) which way the elbow points.
const grip = (at, fingers, palm, elbow) => { const f = V3.norm(fingers), p = V3.norm(V3.add(palm, f, -V3.dot(palm, f))); return { at: V3.add(V3.add(at, f, -0.06), p, -0.024), f, p, elbow }; };
const press = (at, fingers, palm, elbow) => { const f = V3.norm(fingers), p = V3.norm(V3.add(palm, f, -V3.dot(palm, f))); return { at: V3.add(V3.add(at, f, -0.112), p, -0.02), f, p, elbow }; };
const moved = (h, d) => ({ ...h, at: V3.add(h.at, d) });

// An instrument's colours. (They start at 3 in a palette of 16: the first three are for skin and cloth, which can have patterns.)
const paintOf = P => { const names = Object.keys(P.paint); if (!P.C) { P.C = new Float32Array(48); names.forEach((n, i) => P.C.set(rgb(P.paint[n]).map(v => v / 255), (i + 3) * 3)); } return { C: P.C, of: n => { const i = names.indexOf(n); if (i < 0) throw new Error(`no ${n} in its paint`); return i + 3; } }; };

// The shapes. (The dancers' model has no room left, so instruments are a model of their own, with the same kind of points.)
// Each is made the first time somebody plays it: there are some thirty, and a band has five or six. `bandMesh(ids)` is the model with those in it, and whatever was wanted before (`v` and `i` are new lists when it has grown).
let bandMade = null;
function bandMesh(ids = Object.keys(PLAYERS)) {
  const had = bandMade && bandMade.has, want = ids.filter(id => !had || !had.has(id)); if (had && !want.length) return bandMade; const k = bandMade ? bandMade.k : meshKit(), has = had || new Set();
  const make = P => { const paint = paintOf(P), mat = m => paint.of(m); let bone = 0; if (!P.shapes) return;
    const T = {
      part: (name, f) => k.part(name, () => { bone = 0; f(); }), bone: n => { bone = n; return T; },
      // A flat body with this outline ([x, y], the right way round for its middle), from z0 to z1: its front, its back and its side can be different colours. `bulge`: how far the front and back swell.
      slab(line, z0, z1, m, { side = m, back = side, bulge = 0, mid } = {}) { const n = line.length, c = mid || [line.reduce((s, p) => s + p[0], 0) / n, line.reduce((s, p) => s + p[1], 0) / n], z = (z0 + z1) / 2, from = [c[0], c[1], z], ring = (u, h) => line.map(p => [lerp3(c[0], p[0], u), lerp3(c[1], p[1], u), h]);
        for (const [h, w, s] of [[z1, m, 1], [z0, back, -1]]) k.sheet(bulge ? [ring(0, h + s * bulge), ring(0.6, h + s * bulge * 0.75), ring(1, h)] : [ring(0, h), ring(1, h)], { bone, mat: mat(w), from, soft: bulge ? 0.5 : 0 }); k.sheet([ring(1, z0), ring(1, z1)], { bone, mat: mat(side), soft: 0.3 }); return T; },
      // Something round: along the line from A, going `d`, rings of [how far along, how wide]. `m` can be a colour for each ring.
      round(A, d, rings, m, { n = 10, soft = 0.5, flat = 1 } = {}) { const F = frameOf(A, d, Math.abs(V3.norm(d)[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]); k.sheet(rings.map(([x, r]) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI; return on(F, x, r * Math.cos(a), r * flat * Math.sin(a)); })), { bone, mat: typeof m === 'string' ? mat(m) : r => mat(m[Math.min(r, m.length - 1)]), soft }); return T; },
      // A tube through points [x, y, z, how thick].
      tube(pts, m, { n = 6, soft = 0.5 } = {}) { k.rope(pts, { bone, mat: mat(m), n, soft }); return T; },
      block([x, y, z], [a, b, c], m, taper = 1) { k.box(bone, mat(m), [x, y, z], [a, b, c], taper); return T; },
      ball(at, r, m, n = 8) { k.gem(at, Array.isArray(r) ? r : [r, r, r], { bone, mat: mat(m), n, rows: Math.max(4, n - 2), soft: 0.6 }); return T; },
      // One flat face: its middle, and half its sides `u` and `v`; it's seen from the side that's away from `from`.
      face(c, u, v, m, from) { const p = (a, b) => [0, 1, 2].map(i => c[i] + u[i] * a + v[i] * b); k.sheet([[p(-1, -1), p(1, -1)], [p(-1, 1), p(1, 1)]], { bone, mat: mat(m), open: true, from }); return T; },
      // A thin line from A to B (a string, a wire), `w` wide, seen from anywhere.
      wire: (A, B, w, m) => T.tube([[...A, w], [...B, w]], m, { n: 3, soft: 0 }),
    }; P.shapes(T); };
  for (const id of want) { has.add(id); make(PLAYERS[id]); }
  if (k.V.length / POINT > 65535) throw new Error('The band’s model is full: 65,535 points at most.');
  return (bandMade = { k, has, get v() { return new Float32Array(k.V); }, get i() { return new Uint16Array(k.I); }, parts: k.parts, points: k.V.length / POINT });
}
// An outline from half of it: [x, how wide] from one end to the other, the same on both sides.
const mirrored = half => [...half.map(([x, y]) => [x, y]), ...[...half].reverse().filter(([, y]) => y > 1e-4).map(([x, y]) => [x, -y])];
const circle = (r, n = 16, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
