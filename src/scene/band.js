// ----- The band and the caller, on their stage at the top of the hall, keeping time -----
// `b`: where the dancers are; `on`: the hall's own stage, or null for a plain one; `caller`: false when you're watching from the caller's place, so you're the caller.
const bandStage = hall => hall && { at: hall.at, turn: hall.turn, x: (hall.h.beside || 0) * hall.W + (hall.h.bandAt || 0), y: hall.h.band == null ? 0.55 : hall.h.band, z: hall.h.deck };
function bandAt(b, t, on, caller = true) {
  const cx = (b.minX + b.maxX) / 2, spot = dx => on ? on.at(dx + on.x, on.y) : [cx + dx, b.maxY + 2.6], z = on ? on.z : 0.32, out = [], still = M => { const m = new Float32Array(BONES * 12); m.set(M); return m; }, plain = { C: garments(outfit(3, true), '#7a5230').C, threads: [1, 1, 1, 1, 1, 1], pat: [0, 0], arms: [], more: [], dim: 0, still: true };
  if (!on) out.push({ M: still([0, 2.1, 0, cx, 1, 0, 0, b.maxY + 2.7, 0, 0, 1, z]), ...plain, parts: ['stage'] });
  const beat = Math.sin(Math.PI * t), bob = k => ({ L: { x: 0, y: 0, a: 0, up: 0 }, R: { x: 0, y: 0, a: 0, up: Math.max(0, Math.sin(2 * Math.PI * (t + k))) * 0.45 } });
  [[-1.15, 5, '#c9a15a', ['fiddle', 'bow'], () => ({ L: { f: 0.47, s: 0.2, z: 1.36 }, R: { f: 0.3 + 0.05 * beat, s: -0.16 - 0.16 * beat, z: 1.36 - 0.05 * beat } })], [0, 11, '#5fa88a', ['mic'], () => ({ L: { f: 0.24, s: 0.12, z: 1.28 }, R: { f: 0.2, s: -0.3, z: 1.05 + 0.05 * beat } })], [1.15, 8, '#a06cc0', ['guitar'], () => ({ L: { f: 0.2, s: 0.5, z: 1.13 }, R: { f: 0.24, s: -0.08, z: 0.98 + 0.07 * beat } })]].forEach(([dx, n, shirt, more, hold], i) => {
    if (i === 1 && !caller) return;
    const L = outfit(n * 13, i % 2 === 0), [x, y] = spot(dx), a = -Math.PI / 2 - dx * 0.12 + (on ? on.turn : 0), X = [Math.cos(a), Math.sin(a)], Y = [-Math.sin(a), Math.cos(a)], at = (f, s) => ({ x: x + X[0] * f + Y[0] * s, y: y + X[1] * f + Y[1] * s }), feet = bob(i * 0.5), M = new Float32Array(BONES * 12), hands = {}, H = hold();
    for (const h of ['L', 'R']) { Object.assign(feet[h], at(0.04, h === 'L' ? 0.11 : -0.11), { a: a + (h === 'L' ? 0.2 : -0.2) }); hands[h] = { ...at(H[h].f, H[h].s), z: H[h].z * L.s, w: 1 }; }
    poseBones(M, { x, y, a, z, s: L.s, girth: L.girth, feet, hands, gaze: i ? 0 : 0.35, swing: 0, hz: hipsOver(x, y, a, L.s, feet), hipTurn: 0, sway: 0 }); if (more[0] === 'mic') { const m = still([X[0], Y[0], 0, x, X[1], Y[1], 0, y, 0, 0, L.s, z]); out.push({ M: m, ...plain, parts: ['mic'] }); }
    out.push({ ...garments(L, shirt, M, { a, hipTurn: 0, s: L.s, girth: L.girth }), more: more.filter(p => p !== 'mic'), dim: 0, still: true }); });
  return out;
}
