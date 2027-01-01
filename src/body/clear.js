// ----- Arms that go round people, not through them -----
// Nicole and Ryan: an arm must never be seen going through anybody, whatever they're wearing. So arms keep clear of a shape a little bigger than the bodies are (OUTLINE), the same for everyone and
// for all clothes: no garment is ever looked at. Worked out from the bones, eight times a beat, and evened out over time like the rest of a dancer's movement:
//   1. a hand that would be inside somebody goes to the outside of them; joined hands go there together;
//   2. an elbow swings round the line from its shoulder to its hand (what a real elbow can do while the hand stays where it is) as far as it needs to for the arm to be clear of bodies, heads and other arms, and no further.
// The dance is untouched: nobody stands anywhere else, and the engine's hands are where they were.

// A body from below the hips to the neck: how high above the waist (m), how far out in front or behind, and to the side. As wide as the widest top, over trousers, and a little more.
const OUTLINE = [[-0.3, 0.115, 0.165], [-0.1, 0.125, 0.175], [-0.03, 0.118, 0.164], [0.05, 0.107, 0.148], [0.13, 0.11, 0.152], [0.225, 0.122, 0.168], [0.295, 0.116, 0.178], [0.345, 0.098, 0.172], [0.378, 0.08, 0.144], [0.408, 0.068, 0.09], [0.46, 0.05, 0.055]];
const ALONG = [0.45, 0.72, 0.9, 0, 0.2, 0.4, 0.6, 0.8];   // (where on the upper arm, three, and on the forearm, five, it's asked about)
const CLEAR = { arm: 0.036, fore: 0.03, hand: 0.02, near: 0.4, wide: 0.5, turns: 26, most: 2.7, least: -0.7, back: 1.5, up: 15, slip: 5, front: 0.22, reach: 2000, long: 0.6 };
// How far inside somebody's body a point is (m; less than 0, or null, outside), and which way is out, level with the floor. `b`: from bodyOf.
// (It's asked this more than anything else, and mostly about places nowhere near: those are answered first, with null. OUTLINE_MOST: further from the middle than any of it. `depthIn` is the same without making anything, for where speed counts.)
const OUTLINE_MOST = 1.1 * Math.max(...OUTLINE.map(o => o[2]));
const wayOut = { f: 0, l: 0 };   // (which way is out, from the last time `depthIn` was asked)
function depthIn(b, px, py, pz, r) {
  const { W, X, Y, up } = b, x = px - W[0], y = py - W[1], h = pz - W[2], z = (x * up[0] + y * up[1] + h * up[2]) / b.s; if (z <= OUTLINE[0][0] || z >= OUTLINE[OUTLINE.length - 1][0]) return null;
  const g = b.s * b.girth, f = x * X[0] + y * X[1] + h * X[2], l = x * Y[0] + y * Y[1] + h * Y[2], most = OUTLINE_MOST * g + r; if (f * f + l * l > most * most) return null;
  let i = 0; while (z > OUTLINE[i + 1][0]) i++; const A = OUTLINE[i], B = OUTLINE[i + 1], u = (z - A[0]) / (B[0] - A[0]), far = Math.hypot(f, l) || 1e-6, e = (Math.abs(f / lerp3(A[1], B[1], u) / g) ** 2.5 + Math.abs(l / lerp3(A[2], B[2], u) / g) ** 2.5) ** 0.4 || 1e-6;
  wayOut.f = f / far; wayOut.l = l / far; return far / e - far + r;
}
const insideOf = (b, p, r) => { const by = depthIn(b, p[0], p[1], p[2], r); return by == null ? null : { by, f: wayOut.f, l: wayOut.l }; };
// The same for a head.
function inHead(b, px, py, pz, r) { const x = px - b.head[0], y = py - b.head[1], z = pz - b.head[2]; if (x * x + y * y + z * z > 0.09 * b.s * b.s) return -1; const far = Math.hypot(x, y, z) || 1e-6, e = Math.hypot(Math.hypot(x, y) / 0.108, z / 0.15) / b.s || 1e-6; return far / e - far + r; }
// How near two lines come to each other.
function lineGap(p1, q1, p2, q2) {
  const ax = q1[0] - p1[0], ay = q1[1] - p1[1], az = q1[2] - p1[2], bx = q2[0] - p2[0], by = q2[1] - p2[1], bz = q2[2] - p2[2], rx = p1[0] - p2[0], ry = p1[1] - p2[1], rz = p1[2] - p2[2];
  const a = ax * ax + ay * ay + az * az || 1e-9, e = bx * bx + by * by + bz * bz || 1e-9, f = bx * rx + by * ry + bz * rz, c = ax * rx + ay * ry + az * rz, b = ax * bx + ay * by + az * bz, k = a * e - b * b;
  let u = k > 1e-9 ? Math.max(0, Math.min(1, (b * f - c * e) / k)) : 0, v = (b * u + f) / e; if (v < 0) { v = 0; u = Math.max(0, Math.min(1, -c / a)); } else if (v > 1) { v = 1; u = Math.max(0, Math.min(1, (b - c) / a)); }
  return { gap: Math.hypot(p1[0] + ax * u - (p2[0] + bx * v), p1[1] + ay * u - (p2[1] + by * v), p1[2] + az * u - (p2[2] + bz * v)), u, v };
}
const bodyOf = q => { const C = chestOf(q), s = q.s; return { ...C, s, girth: q.girth || 1, q, head: V3.add(C.W, C.up, (BODY.neck + 0.145) * s) }; };
// What to change at one moment, for everybody (`people`, as personAt gives them): for each, { L, R }: { by: how far round the elbow swings, f, l, z: where the hand goes instead, forward, left and up }.
function clearArms(people) {
  const B = people.map(bodyOf), out = people.map(() => ({ L: { by: 0, f: 0, l: 0, z: 0 }, R: { by: 0, f: 0, l: 0, z: 0 } })), hands = [];
  const close = B.map((b, i) => B.filter((o, j) => j !== i && Math.hypot(o.W[0] - b.W[0], o.W[1] - b.W[1]) < 1.15));
  people.forEach((q, i) => { for (const h of ['L', 'R']) { const t = q.hands[h]; hands.push({ i, h, w: t.w, p: [t.x, t.y, t.z], was: [t.x, t.y, t.z], lies: h === 'R' ? (q.round ? q.round.w : 0) : q.reached || 0 }); } });
  // (A hand across somebody's own body goes in front of it: nobody reaches behind their own back.)
  const across = (a, b, p) => V3.dot(V3.sub(p, b.W), b.Y) * (a.h === 'L' ? 1 : -1) < 0.02;
  // 1. The hands. Those that meet go together. (To the front of somebody, if it's a close thing.)
  const seen = new Set();
  for (const a of hands) { if (seen.has(a)) continue; const with_ = a.w > 0.3 ? hands.filter(b => b.i !== a.i && b.w > 0.3 && !seen.has(b) && Math.hypot(...V3.sub(a.p, b.p)) < 0.09) : [], all = [a, ...with_]; for (const b of all) { seen.add(b); b.group = all; }
    if (all.some(b => b.lies > 0.5)) continue;
    const m = [0, 1, 2].map(n => all.reduce((s, b) => s + b.p[n], 0) / all.length), from = m.slice(), who = new Set(all.flatMap(b => [B[b.i], ...close[b.i]]));
    for (let k = 0; k < 4; k++) { let done = true; for (const b of who) { const g = insideOf(b, m, CLEAR.hand); if (!g || g.by <= 0) continue; done = false; const d = V3.sub(m, b.W), f = V3.dot(d, b.X) + (all.some(a => B[a.i] === b && across(a, b, m)) ? CLEAR.front : 0.05), l = V3.dot(d, b.Y), far = Math.hypot(f, l) || 1; for (const n of [0, 1, 2]) m[n] += (b.X[n] * f + b.Y[n] * l) / far * Math.min(0.16, g.by); } if (done) break; }
    const go = V3.sub(m, from); if (Math.hypot(...go) > 1e-6) for (const b of all) b.p = V3.add(b.p, go); }
  // 2. The elbows.
  const armAt = a => { const q = { ...people[a.i], hands: { ...people[a.i].hands, [a.h]: { ...people[a.i].hands[a.h], x: a.p[0], y: a.p[1], z: a.p[2] } } }, b = B[a.i], A = armOf(q, a.h, b); return Object.assign(a, { ring: null, b, k: a.h === 'L' ? 1 : -1, S: A.S0, E0: A.E, E: A.E, T: A.end, own: A.own, stiff: CLEAR.back * (close[a.i].some(o => Math.hypot(o.W[0] - b.W[0], o.W[1] - b.W[1]) < CLEAR.near) ? 5 : 1), free: Math.max(0.02, 1 - (people[a.i].up ? people[a.i].up[a.h] : 0)), by: 0, l1: A.fore * b.s, tip: armTip(A), hug: A.hug }); }, arms = hands.map(armAt);
  // (What doesn't depend on how far it swings is kept in `a.ring`, until the arm is somewhere else.)
  const turned = (a, by) => { let q = a.ring; if (!q) { const n = V3.norm(V3.sub(a.T, a.S)), v = V3.sub(a.E0, a.S), along = V3.dot(v, n), o = V3.add(v, n, -along); q = a.ring = { at: V3.add(a.S, n, along), o, x: V3.cross(n, o) }; } const c = Math.cos(by * a.k), s = Math.sin(by * a.k), { at, o, x } = q; return [at[0] + o[0] * c + x[0] * s, at[1] + o[1] * c + x[1] * s, at[2] + o[2] * c + x[2] * s]; };
  const costOf = (a, by, others) => {
    const E = by ? turned(a, by) : a.E0, { S, T } = a; let c = 0;
    for (let w = -1; w < close[a.i].length; w++) { const b = w < 0 ? a.b : close[a.i][w], own = b === a.b, top = b.head[2] - 0.2 * b.s;
      for (let n = own ? 1 : 0; n < 8; n++) { const u = ALONG[n], P = n < 3 ? S : E, Q = n < 3 ? E : T, x = P[0] + (Q[0] - P[0]) * u, y = P[1] + (Q[1] - P[1]) * u, z = P[2] + (Q[2] - P[2]) * u, r = n < 3 ? CLEAR.arm : CLEAR.fore, g = depthIn(b, x, y, z, r - (a.hug && !own && n > 5 ? 0.012 : 0)); let d = g != null ? g + (own ? 0 : 0.004) : 0; if (z > top) d = Math.max(d, inHead(b, x, y, z, r)); if (d > 0) c += d * d; } }
    if (others && others.length) { const M = lerpV(S, E, 0.35); for (const o of others) { const M2 = lerpV(o.S, o.E, 0.35);
      for (let fore = 0; fore < 2; fore++) for (let f2 = 0; f2 < 2; f2++) { const m = lineGap(fore ? E : M, fore ? T : E, f2 ? o.E : M2, f2 ? o.T : o.E); if (o.meet && fore && f2 && m.u > 0.6 && m.v > 0.6) continue; const d = (fore ? CLEAR.fore : CLEAR.arm) + (f2 ? CLEAR.fore : CLEAR.arm) - m.gap; if (d > 0) c += 4 * d * d; } } }
    const high = Math.max(0, E[2] - Math.max(a.S[2], a.T[2])); return c * 1e4 + a.stiff * (by / 0.8) ** 2 + CLEAR.up * high * 10;
  };
  const best = (a, others) => { const N = CLEAR.turns, step = CLEAR.most * a.free / N, low = Math.round(CLEAR.least * a.free / step), C = []; const at = i => (C[i - low + 1] ??= costOf(a, i * step, others)); let i = 0; for (let k = 1; k <= N; k++) { if (a.stiff * (k * step / 0.8) ** 2 >= at(i)) break; for (const s of [k, -k]) if (s >= low && at(s) < at(i)) i = s; }
    if (i === N || i === low || (i === 0 && at(0) < 0.02)) return i * step; const u = at(i - 1), v = at(i), w = at(i + 1), d = u + w - 2 * v; return (i + (d > 1e-9 ? Math.max(-0.5, Math.min(0.5, (u - w) / 2 / d)) : 0)) * step; };
  const settle = a => { if (!a.own) { a.by = best(a); a.E = turned(a, a.by); } }; arms.forEach(settle);
  // (A hand that lies on somebody's back or shoulder stays there, and so do palms held up together in an allemande.)
  const fixed = a => a.own || a.lies > 0.5 || (people[a.i].up && people[a.i].up[a.h] > 0.5);
  // 3. Where that isn't enough (a hand on the far side of somebody), the hand comes out to where the arm can go round them: pushed by whatever's in the way, the more the nearer the hand it is. In front, if it's a close thing.
  for (let k = 0; k < 5; k++) { const moved = new Set();
    for (const g of new Set(arms.map(a => a.group))) { if (!g || g.some(fixed) || g[0].w < 0.3) continue; let push = [0, 0];
      for (const a of g) { let most = 0, go = null; for (const b of [a.b, ...close[a.i]]) for (const u of [0.35, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8]) { const p = u < 1 ? lerpV(a.S, a.E, u) : lerpV(a.E, a.T, u - 1), i = insideOf(b, p, CLEAR.fore); if (!i || i.by <= 0.01) continue; const d = V3.sub(p, b.W), f = V3.dot(d, b.X) + (b === a.b && across(a, b, a.p) ? CLEAR.front : 0.04), l = V3.dot(d, b.Y), n = V3.norm(V3.sub(a.T, a.S)), way = [b.X[0] * f + b.Y[0] * l, b.X[1] * f + b.Y[1] * l], on = way[0] * n[0] + way[1] * n[1], o = [way[0] - on * n[0], way[1] - on * n[1]], far = Math.hypot(...o); if (far > 0.004 && i.by > most) { most = i.by; go = [o[0] / far, o[1] / far, Math.min(0.09, i.by / Math.max(0.5, u / 1.8))]; } }
        if (go) { push[0] += go[0] * go[2] + a.b.X[0] * most * 0.6; push[1] += go[1] * go[2] + a.b.X[1] * most * 0.6; } }
      if (Math.hypot(...push) < 0.004) continue;
      // (No further than everybody whose hand it is can reach.)
      for (let n = 0; n < 5 && g.some(a => { const far = p => Math.hypot(...V3.sub(p, a.S)), now = far(a.p); return far([a.p[0] + push[0], a.p[1] + push[1], a.p[2]]) > Math.max(now, (CLEAR.long + 0.1) * a.b.s); }); n++) push = n < 4 ? push.map(v => v / 2) : [0, 0];
      if (Math.hypot(...push) < 0.004) continue; for (const a of g) { a.p = [a.p[0] + push[0], a.p[1] + push[1], a.p[2]]; moved.add(a); } }
    if (!moved.size) break; for (const a of moved) { armAt(a); settle(a); } }
  const beside = a => { const near = arms.filter(o => o !== a && Math.hypot(o.S[0] - a.S[0], o.S[1] - a.S[1]) < 1.3 && (o.i !== a.i || a.w > 0.3)); for (const o of near) o.meet = a.w > 0.3 && o.w > 0.3 && Math.hypot(...V3.sub(o.tip, a.tip)) < 0.16; return near; };
  for (let k = 0; k < 2; k++) for (const a of arms) { if (a.own) continue; const near = beside(a);
    if (!near.some(o => costOf(a, a.by, [o]) > costOf(a, a.by) + 0.05)) continue; a.by = best(a, near); a.E = turned(a, a.by); }
  // 4. Still in somebody's way (two people squeezing past each other with an arm between them, say): the hand slips out of it, as little as will do. Joined hands stay joined, so they go together, and no further than all of them can reach.
  for (const g of new Set(arms.map(a => a.group))) { if (g.some(fixed)) continue; const near = g.map(beside), total = () => g.reduce((s, a, n) => s + costOf(a, a.by, near[n]) + CLEAR.reach * Math.max(0, Math.hypot(...V3.sub(a.p, a.S)) - CLEAR.long * a.b.s) ** 2, 0); let now = total(); if (now < CLEAR.slip) continue;
    const from = g.map(a => a.p), X = g[0].b.X, Y = g[0].b.Y, go = (f, l) => { g.forEach((a, n) => { a.p = [from[n][0] + X[0] * f + Y[0] * l, from[n][1] + X[1] * f + Y[1] * l, from[n][2]]; armAt(a); a.by = best(a, near[n]); a.E = turned(a, a.by); }); return total() + 130 * g.length * (f * f + l * l); };
    let at = [0, 0]; for (const step of [0.12, 0.12, 0.06]) { let won = null; for (let d = 0; d < 8; d++) { const f = at[0] + Math.cos(d * Math.PI / 4) * step, l = at[1] + Math.sin(d * Math.PI / 4) * step; if (Math.hypot(f, l) > 0.3) continue; const c = go(f, l); if (c < now - 0.5) { now = c; won = [f, l]; } } if (won) at = won; } go(...at); }
  for (const a of arms) out[a.i][a.h].by = a.by;
  for (const a of hands) { const d = V3.sub(a.p, a.was), b = B[a.i], o = out[a.i][a.h]; o.f = V3.dot(d, b.X); o.l = V3.dot(d, b.Y); o.z = d[2]; }
  return out;
}
const lerpV = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const armTip = A => V3.add(A.end, V3.norm(V3.sub(A.end, A.E)), 0.03);
