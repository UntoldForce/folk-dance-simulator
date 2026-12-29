// ---------- The light in a hall (for High and Best) ----------
// The bulbs and lamps of a hall as a few dozen lights, in the room's own measure: small bulbs close together count as one. Each is [x, y, z, how far it reaches, how bright].
function lightsOf(room, cell) {
  if (!room.h.air || !room.sparks) return room.lamps; const at = new Map(), v = room.sparks.v;
  for (let i = 0; i < v.length; i += 9) { if (v[i + 7] > 0.5) continue; const key = [0, 1, 2].map(j => Math.floor(v[i + j] / cell)).join(), e = at.get(key) || at.set(key, [0, 0, 0, 0]).get(key); e[0] += v[i]; e[1] += v[i + 1]; e[2] += v[i + 2]; e[3]++; }
  return [...at.values()].map(([x, y, z, n]) => [x / n, y / n, z / n, 1.5, n * 0.1]); }
const lightAt = ([X, Y, Z, r, b], x, y, z) => { const q = (X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2, far = 30 * r * r; return q > far ? 0 : b / (1 + q / (r * r)) * (1 - q / far) ** 2; };
// Two pictures of that light, made once for each room: on the floor (1 part in 4 is its usual brightness), and all through the room in layers, side by side.
const ROOM_LIGHT = { nx: 40, ny: 56, nz: 8, out: 3 };
function roomLight(room) {
  if (room.light2) return room.light2; const { W, L } = room, few = lightsOf(room, 2.6), all = lightsOf(room, 0.9), fx = 48, fy = 72, F = new Float32Array(fx * fy); let sum = 0;
  for (let j = 0; j < fy; j++) for (let i = 0; i < fx; i++) { const x = -W / 2 + W * (i + 0.5) / fx, y = -L + L * (j + 0.5) / fy; let e = 0; for (const l of all) { const d = Math.hypot(l[0] - x, l[1] - y, l[2]); e += lightAt(l, x, y, 0) * (0.25 + 0.75 * Math.max(0, l[2]) / d); } F[j * fx + i] = e; sum += e; }
  const mean = sum / (fx * fy) || 1, floor = new Uint8Array(fx * fy * 4); F.forEach((e, i) => { floor.fill(Math.min(255, Math.round(e / mean * 64)), i * 4, i * 4 + 4); });
  let air = null; if (room.h.air) { const { nx, ny, nz, out } = ROOM_LIGHT; air = new Uint8Array(nx * nz * ny * 4); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -W / 2 - out + (W + 2 * out) * i / (nx - 1), y = -L - out + (L + 2 * out) * j / (ny - 1), z = room.H * k / (nz - 1); let e = 0; for (const l of all) e += lightAt(l, x, y, z); const o = (j * nx * nz + k * nx + i) * 4; air.fill(Math.min(255, Math.round(e / mean * 48)), o, o + 4); } }
  return (room.light2 = { few, mean, floor, fx, fy, air }); }
// The colours of that light on the dancers: warm where a lamp shines, cool from all round, and how much of it there is. (A hall by night has its own.)
function lampsOn(hall, light) {
  if (hall && hall.h.air) return { warm: [1.5, 0.98, 0.52], cool: [0.17, 0.2, 0.34], much: 1 };
  return { warm: (hall ? hall.h.warm : [1, 1, 1]).map(v => v * 0.8), cool: [0.36, 0.37, 0.42], much: light && light.few.length && !hall.h.sky ? 0.55 : 0 };
}
// Which lights matter to each of `cast`: the `n` brightest where they stand, each less its share as the next one overtakes it (so none is ever switched on or off), and the rest as light from all round.
// Each gets `lit`: L, the lights; around, what's left; falls and dark, which way their shadows go and how dark they are.
function lightUp(cast, n, hall, light, lamps) {
  const nightly = !!(hall && hall.h.air), away = hall && hall.h.fall || [0.42, 0.3], world = lamps.much ? light.few.map(l => [...hall.at(l[0], l[1]), l[2], l[3], l[4] / light.mean]) : [];
  for (const k of cast) { const x = k.M[3], y = k.M[7], L = new Float32Array(4 * n), falls = [[0, 0], [0, 0], [0, 0], [0, 0]], dark = [1, 0, 0, 0], near = world.map(l => [lightAt(l, x, y, 1.1), l]).sort((p, q) => q[0] - p[0]), sum = near.reduce((z, l) => z + l[0], 0), next = near[n] ? near[n][0] : 0, edge = near[3] ? near[3][0] : 0; let used = 0;
    for (let i = 0; i < n && near[i]; i++) { const [e, l] = near[i], w = e - next, d = Math.hypot(l[0] - x, l[1] - y, l[2] - 1.1); used += w; L.set([l[0], l[1], l[2], w * (1 + 0.16 * d * d)], 4 * i); }
    let j = 1; if (!nightly) { falls[j] = away; dark[j++] = 0.62; } for (let i = 0; i < 3 && j < 4 && near[i]; i++) { const [e, l] = near[i], d = [(l[0] - x) / Math.max(1.5, l[2]), (l[1] - y) / Math.max(1.5, l[2])], m = Math.max(1, Math.hypot(...d) / 0.9); falls[j] = d.map(v => v / m); dark[j++] = Math.min(1, (nightly ? 1.7 : 1.2) * (e - edge) / (near[0][0] || 1)); }
    k.lit = { L, around: [Math.min(2.2, sum - used) * (nightly ? 0.42 : 0.5), nightly ? 0.72 : 0.9, 0, lamps.much], falls, dark }; }
}
