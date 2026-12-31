// ----- Where everybody in the band stands -----
// `bandStage(hall)`: the hall's own stage, or null for a plain one. x across it from the middle of the band, y toward the wall behind, z up; `at` takes that to the hall's floor.
const bandStage = hall => hall && { hall, at: hall.at, turn: hall.turn, x: (hall.h.beside || 0) * hall.W + (hall.h.bandAt || 0), y: hall.h.band == null ? 0.55 : hall.h.band, z: hall.h.deck };
// Each hall's stage is full of its own things (a piano, chairs, loudspeakers), so where there's room is found by looking at what's built there: a new hall needs nothing said about it. How far every
// spot is from anything in the way, or from the edge of the stage, on squares of 15 cm.
const STAGE_X = 5.4, STAGE_Y = [-0.6, 3.6], SQUARE = 0.15, stagesSeen = new Map();
function stageRoom(on, z = on.z) {
  const { hall } = on, key = [hall.key, hall.W, on.y, z].join(), had = stagesSeen.get(key); if (had) return had;
  const nx = Math.round(2 * STAGE_X / SQUARE) + 1, ny = Math.round((STAGE_Y[1] - STAGE_Y[0]) / SQUARE) + 1, full = new Uint8Array(nx * ny), under = new Uint8Array(nx * ny), v = hall.v || [], x0 = on.x - STAGE_X, y0 = on.y + STAGE_Y[0];
  const cell = (x, y) => { const i = Math.round((x - x0) / SQUARE), j = Math.round((y - y0) / SQUARE); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  for (const n in hall.groups || {}) { if (n === 'lines' || n === 'fan' || n === 'C') continue; const [from, count] = hall.groups[n];
    for (let q = from; q < from + count; q += 3) {
      const P = [0, 1, 2].map(k => [v[(q + k) * 6], v[(q + k) * 6 + 1], v[(q + k) * 6 + 2] - z]), lo = Math.min(P[0][2], P[1][2], P[2][2]), hi = Math.max(P[0][2], P[1][2], P[2][2]); if (hi < -0.05 || lo > 1.95) continue;
      if (Math.max(P[0][0], P[1][0], P[2][0]) < x0 || Math.min(P[0][0], P[1][0], P[2][0]) > x0 + 2 * STAGE_X || Math.max(P[0][1], P[1][1], P[2][1]) < y0 || Math.min(P[0][1], P[1][1], P[2][1]) > on.y + STAGE_Y[1]) continue;
      const floor = hi < 0.05, side = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), step = Math.max(1, Math.ceil(Math.max(side(0, 1), side(1, 2), side(0, 2)) / (SQUARE * 0.8)), Math.ceil((hi - lo) / 0.3));
      for (let a = 0; a <= step; a++) for (let b = 0; a + b <= step; b++) { const u = a / step, w = b / step, at = k => P[0][k] + u * (P[1][k] - P[0][k]) + w * (P[2][k] - P[0][k]), i = cell(at(0), at(1)), h = at(2); if (i < 0) continue; if (floor) under[i] = 1; else if (h > 0.05 && h < 1.95) full[i] = 1; }
    } }
  // (On the floor there's floor everywhere, up to the walls, and not too near the dancers.)
  const flat = z < 0.03 || !under.some(Boolean), bad = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= ny) return true; const y = y0 + j * SQUARE; return !!full[j * nx + i] || (flat ? y > -0.02 || y < -(hall.h.apron || 0) + 0.1 || Math.abs(x0 + i * SQUARE) > hall.W / 2 - 0.15 : !under[j * nx + i]); };
  const R = 6, far = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let d = R * SQUARE; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const e = Math.hypot(a, b) * SQUARE; if (e < d && bad(i + a, j + b)) d = e; } far[j * nx + i] = d; }
  const out = { free: (x, y) => { const i = cell(x + on.x, y + on.y); return i < 0 ? 0 : far[i]; } }; if (stagesSeen.size > 24) stagesSeen.clear(); stagesSeen.set(key, out); return out;
}
const PLAIN_STAGE = { x: 3.9, y0: -0.75, y1: 2.15 }, plainRoom = { free: (x, y) => Math.min(PLAIN_STAGE.x - Math.abs(x), y - PLAIN_STAGE.y0, PLAIN_STAGE.y1 - y) };
// Who stands where: [{ x, y, z, a }] for each of `list` (null: there's no room for them, which only happens to the biggest bands on the smallest stages), `a` the way they face, `z` how far below the stage they are. The caller
// has the middle. Those with the tune are in front, the others behind them where the stage is deep enough, and everybody's on the side they're heard from. From there each goes to the nearest spot with room.
// If somebody's left over, whoever needs the most room chooses first, and then those left over stand on the floor beside the stage, as they do in small halls.
function bandPlaces(on, list) {
  let best = null; for (const big of [false, true]) { const out = placesFor(on, list, big), n = out.reduce((s, p) => s + (p ? (p.tight < 0.7 ? 1 : 0) : 10), 0); if (!best || n < best.n) best = { out, n }; if (!n) break; } return best.out;
}
function placesFor(on, list, big) {
  const room = on ? stageRoom(on) : plainRoom, taken = [{ x: 0, y: 0, r: 0.42 }], out = list.map(() => null), rows = [list.map((p, i) => [p, i]).filter(([p]) => !p.kind.back), list.map((p, i) => [p, i]).filter(([p]) => p.kind.back)];
  if (list.length < 3) { rows[0].push(...rows[1]); rows[1] = []; }
  rows.forEach((row, back) => { const all = row.sort((a, b) => a[0].pan - b[0].pan || a[1] - b[1]), n = all.length, left = Math.ceil(n / 2 - (n % 2 && all[Math.floor(n / 2)][0].pan > 0 ? 0.6 : 0));
    all.forEach((q, k) => { q.push(back ? (k - (n - 1) / 2) * Math.min(1.7, 5.2 / n) * (n === 1 ? 0 : 1) + (n % 2 ? 0.55 : 0) : k < left ? -1.2 - (left - 1 - k) * 1.1 : 1.2 + (k - left) * 1.1, back ? 1.15 : 0.12); }); });
  const size = p => p.kind.room[0] + p.kind.room[1], turnAt = (p, x) => -Math.PI / 2 - Math.max(-1, Math.min(1, x / 0.4)) * ((p.kind.turn || 0) * Math.PI / 2 + 0.05 + 0.04 * Math.abs(x)), order = rows.flatMap(row => row.sort((a, b) => Math.abs(a[2]) - Math.abs(b[2])));
  if (big) order.sort((a, b) => size(b[0]) - size(a[0]));
  const put = ([p, i, wx, wy], room, z, squeeze = [1, 0.86, 0.74]) => { const r = size(p) / 4, mid = p.kind.mid ?? (p.kind.room[1] - 0.55) / 2; let best = null;
    for (const tight of squeeze) { for (let y = STAGE_Y[0]; y <= STAGE_Y[1]; y += SQUARE) for (let x = -STAGE_X; x <= STAGE_X; x += SQUARE) {
      if (!z && y < -0.15) continue; const a = turnAt(p, Math.abs(x) < 0.2 ? wx || 0.4 : x), cx = x + Math.cos(a) * mid, cy = y + Math.sin(a) * mid; if (room.free(cx, cy) < r * tight * 0.82 || room.free(x, y) < 0.3 * tight) continue;
      if (taken.some(t => Math.hypot(t.x - cx, t.y - cy) < (t.r + r) * tight)) continue; const cost = Math.hypot(x - wx, 1.5 * (y - wy)) + (Math.sign(x) !== Math.sign(wx) ? 0.3 : 0) + (on && on.hall.h.open ? 3 * Math.max(0, Math.abs(x) - on.hall.h.open) : 0); if (!best || cost < best.cost) best = { cost, tight, x, y, z, a, cx, cy, r }; }
      if (best) break; }
    if (best) { out[i] = best; taken.push({ x: best.cx, y: best.cy, r: best.r }); } };
  for (const q of order) put(q, room, 0); if (on && on.z > 0.03) for (const q of order) if (!out[q[1]]) put(q, stageRoom(on, 0), -on.z);
  for (const q of order) if (!out[q[1]]) put(q, room, 0, [0.62, 0.52]);
  return out;
}
