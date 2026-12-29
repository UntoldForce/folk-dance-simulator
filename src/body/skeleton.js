// ----- The skeleton -----
// Everything a dancer's bones need: where they stand (`x`, `y`, facing `a`, on a floor at `z`), their size `s`, their feet
// (as `feetAt` gives them), which way they look (`gaze`, from the way they face), and what each hand reaches for (`{ x, y, z, w }`: w is how far it has gone out, 0 to 1).
// Fills `M` with one 3 × 4 matrix for each bone, and returns where the head is.
const V3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
// Where an ankle is, over a foot (`feetAt`). Tipped forward, a foot stands on its ball, and then its toes; tipped back, on its heel.
function ankleOf(f, s = 1) {
  const r = f.roll || 0, on = r > 0 ? 0.085 + 0.045 * Math.min(1, r / 0.5) : -0.1, back = -0.045 - on, c = Math.cos(r), n = Math.sin(r), along = (on + back * c + BODY.ankle * n) * s;
  return [f.x + Math.cos(f.a) * along, f.y + Math.sin(f.a) * along, (BODY.ankle * c - back * n + 0.05 * f.up) * s];
}
function poseBones(M, q) {
  const { x, y, a, z = 0, s = 1, feet, hands = {}, lean = [0, 0], gaze = 0, swing = 0, girth = 1 } = q, D = BODY;
  const put = (b, X, Y, Z, O, kx = 1, ky = 1, kz = 1) => { const m = b * 12; for (let r = 0; r < 3; r++) { M[m + r * 4] = X[r] * kx; M[m + r * 4 + 1] = Y[r] * ky; M[m + r * 4 + 2] = Z[r] * kz; M[m + r * 4 + 3] = O[r]; } };
  const flat = (w, up = [0, 0, 1]) => { const f = [Math.cos(w), Math.sin(w), 0], Y = V3.norm(V3.cross(up, f)); return [V3.cross(Y, up), Y, up]; };
  // Where a two-part limb bends: `from` and `to` its ends, l1 and l2 its lengths, bending toward `pole`. As it comes near its
  // full length it gives a little (a few percent) instead of locking: a knee that locks straight snaps when it bends again.
  const bend = (from, to, l1, l2, pole) => { const v = V3.sub(to, from), d = Math.max(1e-6, Math.hypot(v[0], v[1], v[2])), L = l1 + l2, soft = L * 0.965, give = L - soft - 1e-3, e = d <= soft ? d : soft + give * (1 - Math.exp((soft - d) / give)), g = d / e; l1 *= g; l2 *= g;
    const n = V3.norm(v), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), up = Math.sqrt(Math.max(0, l1 * l1 - k * k)); return V3.add(V3.add(from, n, k), V3.norm(V3.add(pole, n, -V3.dot(pole, n))), up); };
  // A bone from one point to another, its front toward `fwd`.
  const bone = (b, from, to, fwd, len, g = girth) => { const v = V3.sub(from, to), Z = V3.norm(v), Y = V3.norm(V3.cross(Z, fwd)), X = V3.cross(Y, Z); put(b, X, Y, Z, from, s * g, s * g, Math.hypot(...v) / len); };
  // The legs first. The hips are at `hz` (hipsOver, evened out); a foot too far away for that comes up on its toes, and then is drawn along.
  const hipTwist = q.hipTurn || 0, hipA = a + hipTwist, side = w => [-Math.sin(w), Math.cos(w), 0], reach = (D.thigh + D.shin) * s * 1.005, H = side(hipA), hz = q.hz;
  const leg = {}, sx = x + H[0] * q.sway, sy = y + H[1] * q.sway;
  for (const [h, k] of [['L', 1], ['R', -1]]) { const f = feet[h], hx = sx + H[0] * k * D.hipSide * s, hy = sy + H[1] * k * D.hipSide * s, g = leg[h] = { f, hx, hy, heel: 0, ank: ankleOf(f, s) };
    const k2 = V3.sub(g.ank, [hx, hy, 0]), far = Math.hypot(k2[0], k2[1]), can = hh => Math.sqrt(Math.max(0, reach * reach - (hz - hh) ** 2)), over = far - can(g.ank[2]);
    if (over > 0) { const lift = 0.11 * s * (1 - Math.exp(-over / (0.11 * s))); g.ank[2] += lift; g.heel = lift / 0.13; const most = can(g.ank[2]); if (far > most) { g.ank[0] = hx + k2[0] / far * most; g.ank[1] = hy + k2[1] / far * most; } } }
  for (const h of ['L', 'R']) { const g = leg[h], j = [g.hx, g.hy, z + hz], an = [g.ank[0], g.ank[1], z + g.ank[2]], f = [Math.cos(g.f.a), Math.sin(g.f.a), 0], knee = bend(j, an, D.thigh * s, D.shin * s, [f[0], f[1], 0.15]), tip = (g.f.roll || 0) + g.heel;
    bone(BONE[h].thigh, j, knee, f, D.thigh); bone(BONE[h].shin, knee, an, f, D.shin); const F = [f[0] * Math.cos(tip), f[1] * Math.cos(tip), -Math.sin(tip)], Y = side(g.f.a), Z = V3.cross(F, Y); put(BONE[h].foot, F, Y, Z, V3.add(an, Z, -D.ankle * s * 0.9), s, s, s); }
  const O = [sx, sy, z + hz], up = V3.norm([lean[0], lean[1], 1]), half = V3.norm([lean[0] / 2, lean[1] / 2, 1]);
  put(BONE.hips, ...flat(hipA, half), O, s * girth, s * girth, s);
  const twist = a - swing * 0.35 + hipTwist * 0.45, [X, Y] = flat(twist, up), W = V3.add(O, half, D.waist * s); put(BONE.chest, X, Y, up, W, s * girth, s * girth, s);
  // The arms: hanging and swinging a little with the step, or out to a hand.
  const flatOf = q.palm ? Math.min(1, Math.hypot(q.palm[0], q.palm[1])) : 0;
  for (const [h, k] of [['L', 1], ['R', -1]]) {
    // (Palm to palm, it's the wrist that goes there, just under the palm, and the hand bends back from it: `fore` is as far as that.)
    const fore = D.fore - (D.fore - 0.235) * flatOf, S0 = V3.add(V3.add(W, up, D.shoulder * s), Y, k * D.shoulderSide * s * girth), t = hands[h], T = [t.x, t.y, z + t.z - 0.075 * s * flatOf], v = V3.sub(T, S0), d = Math.hypot(...v), most = (D.arm + fore) * s, k2 = Math.min(1.12, Math.max(1, d / most)), end = d > most * 1.12 ? V3.add(S0, V3.norm(v), most * 1.12) : T;
    // Which way the elbow points. With the arm forward, down and a little out (C), it's back and down (E0); for any other arm it's
    // carried round from there the shortest way. The only arm that leaves in doubt points up and back through the head.
    // (Seen from a little behind the shoulder, so that a hand passing close by it isn't in doubt either.)
    const of = (f, o, z) => V3.add(V3.add([up[0] * z, up[1] * z, up[2] * z], X, f), Y, k * o), C = of(0.508, 0.609, -0.609), n = V3.norm(V3.add(V3.sub(end, S0), C, 0.24 * s)), E0 = of(-0.782, 0.05, -0.602), pole = V3.add(E0, V3.add(C, n), -V3.dot(E0, n) / Math.max(0.05, 1 + V3.dot(C, n)));
    const E = bend(S0, end, D.arm * s * k2, fore * s * k2, pole), fwd = [-pole[0], -pole[1], -pole[2]];
    bone(BONE[h].arm, S0, E, fwd, D.arm); bone(BONE[h].fore, E, end, fwd, fore); const f0 = BONE[h].fore * 12, h0 = BONE[h].hand * 12; M.copyWithin(h0, f0, f0 + 12);
    // (A palm turned up or down: the hand turns at the wrist, round the line of the forearm.)
    const by = q.turn ? q.turn[h] : 0;
    if (by) { const col = n => V3.norm([M[f0 + n], M[f0 + 4 + n], M[f0 + 8 + n]]), Z = col(2), Y0 = col(1), up0 = [0, 0, by > 0 ? -k : k], want = V3.norm(V3.add(up0, Z, -V3.dot(up0, Z))), turn = Math.atan2(V3.dot(V3.cross(Y0, want), Z), V3.dot(Y0, want)) * Math.min(1, Math.abs(by)), c = Math.cos(turn), n = Math.sin(turn);
      for (let r = 0; r < 3; r++) { const i = h0 + r * 4, X1 = M[i], Y1 = M[i + 1]; M[i] = c * X1 + n * Y1; M[i + 1] = c * Y1 - n * X1; } }
    if (flatOf > 0) { const N = V3.norm([q.palm[0], q.palm[1], 0]), col = n => V3.norm([M[f0 + n], M[f0 + 4 + n], M[f0 + 8 + n]]), mix = (a, b) => a.map((v, i) => lerp3(v, b[i], flatOf)), Z = V3.norm(mix(col(2), [0, 0, -1])), y0 = mix(col(1), N.map(v => -k * v)), Y2 = V3.norm(V3.add(y0, Z, -V3.dot(y0, Z)));
      put(BONE[h].hand, V3.cross(Y2, Z), Y2, Z, V3.add(end, Z, fore * s), s, s, s); }
  }
  const N = V3.add(W, up, D.neck * s), hu = V3.norm([lean[0] * 0.4, lean[1] * 0.4, 1]); put(BONE.head, ...flat(a + gaze, hu), N, s * BODY.head, s * BODY.head, s * BODY.head);
  return { x: N[0], y: N[1], z: N[2] + 0.13 * s };
}

// How high joined hands are held (metres), by figure; and the figures where somebody goes under them.
const PALMS_UP = 1.27;   // (a ricochet: palms pressed together, fingers up, between the chest and the shoulders)
const HOLD_UP = { ...Contra.byFigure(f => f.handsUp !== 'overhead' && f.handsUp), wave: 1.24 };
const HANDS_OVER = Contra.figuresThat(f => f.handsUp === 'overhead'), EYES_ON = Contra.figuresThat(f => f.eyesOn);
