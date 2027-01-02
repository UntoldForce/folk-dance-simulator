// ----- Everybody, moving -----
// How high the hips ride: as high as the leg with the weight on it allows, though never a crouch. So they rise as the body passes over a
// foot and dip between steps, the more the longer the step. A foot in the air holds nobody down: that knee bends.
function hipsOver(x, y, a, s, feet) {
  const reach = (BODY.thigh + BODY.shin) * s * 0.985, hz = BODY.hip * s; let low = 0;
  for (const [h, k] of [['L', 1], ['R', -1]]) { const f = feet[h], n = ankleOf(f, s), d = Math.hypot(n[0] - (x - Math.sin(a) * k * BODY.hipSide * s), n[1] - (y + Math.cos(a) * k * BODY.hipSide * s)); low = Math.max(low, (hz - (n[2] + Math.sqrt(Math.max(0.2, reach * reach - d * d)))) * ease3((f.load == null ? 0.5 : f.load) / 0.35)); }
  return hz - 0.085 * s * (1 - Math.exp(-low / (0.085 * s)));
}
// What each dancer is doing at a moment, as one row of numbers (the names are in CH). The hands are where they are in the hall: held, or at the side.
const CH = { x: 0, y: 1, a: 2, leanX: 3, leanY: 4, gaze: 5, hz: 6, hip: 7, swing: 8, sway: 9, L: 10, R: 15, palm: 20, turnL: 22, turnR: 23, round: 24, elbows: 25, upL: 26, upR: 27, n: 28 };   // (each hand: x, y, z, how far it has gone out, and whether it's a high five; `palm`, two numbers: which way flat hands press, and how far they're up; `turn`: 1 a palm facing up, -1 one facing down; `round`: how far the right arm has gone round somebody; below 0, how far the left one has gone up to their shoulder; `elbows`: 1 with elbows out; `up`: 1 in an allemande, the forearm coming up from a low elbow)
// How high the palms meet in an allemande: just below the shorter one's shoulder, or level with it beside somebody a good deal taller.
const palmsAt = sizes => { const low = Math.min(...sizes); return 1.32 * (low + 0.35 * (Math.max(...sizes) - low)) - 0.02; };
// (`cast`: whom to work it out for, each { id, s, skirt }: everybody in the dance, once each; or for a crowd, some of them again at another size.)
function rowsAt(c, t, o, sizes, cast) {
  const T = Math.max(0, Math.min(c.total, t)), at = u => Math.max(0, Math.min(c.total, u)), H = Contra.handsAt(c, T, { fives: o.fives !== false }), call = c.calls.length ? c.calls[Contra.callIndexAt(c, Math.min(T, Math.max(0, c.total - 1e-6)))] : { fig: '' }, fig = call.fig || '', P = {};
  for (const d of c.dancers) P[d.id] = Contra.poseAt(c, d.id, T);
  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), raised = {};
  // Joined hands go up when somebody else is passing between the two, or one of them is turning under.
  const lift = (id, k) => { const key = [id, k.with].sort().join() + Math.round(k.to ? k.to.x * 50 : 0); if (raised[key] != null) return raised[key];
    const A = P[id], B = P[k.with], vx = B.x - A.x, vy = B.y - A.y, l2 = vx * vx + vy * vy || 1; let up = 0;
    for (const d of c.dancers) { if (d.id === id || d.id === k.with) continue; const p = P[d.id], u = ((p.x - A.x) * vx + (p.y - A.y) * vy) / l2; if (u < 0.12 || u > 0.88) continue; up = Math.max(up, 1 - ease3((Math.abs((p.x - A.x) * vy - (p.y - A.y) * vx) / Math.sqrt(l2) - 0.25) / 0.5)); }
    if (HANDS_OVER.has(fig)) up = Math.max(up, 1 - ease3((Math.min(far(k, A), far(k, B)) - 0.26) / 0.4));
    return (raised[key] = up); };
  // (No higher than both can reach.)
  const up1 = (id, k, s = sizes[id]) => { const r = 0.62 * s, w = Math.hypot(k.x - k.sh.x, k.y - k.sh.y) + 0.03; return 1.27 * s + Math.sqrt(Math.max(0, r * r - w * w)); };
  const top = (id, k, s) => { const o = ['L', 'R'].map(z => H[k.with][z]).filter(z => z.with === id).map(z => up1(k.with, z)); return Math.min(up1(id, k, s), ...o); };
  // (Arms hang a little wider over a skirt, so the hands rest on it and not in it.)
  return cast.map(d => {
    const p = P[d.id], s = d.s, a = p.a || 0, b = Contra.poseAt(c, d.id, at(T - 0.2)), f = Contra.poseAt(c, d.id, at(T + 0.2)), v = [(f.x - b.x) / 0.4, (f.y - b.y) / 0.4], feet = Contra.feetAt(c, d.id, T), give = Contra.swayAt(c, d.id, T), R = new Float64Array(CH.n), ca = Math.cos(a), sa = Math.sin(a);
    const swing = Math.max(-0.2, Math.min(0.2, ((feet.R.x - feet.L.x) * ca + (feet.R.y - feet.L.y) * sa) * 0.45)), hz = hipsOver(p.x + give.x, p.y + give.y, a, s, feet), quick = [(f.x - 2 * p.x + b.x) / 0.04, (f.y - 2 * p.y + b.y) / 0.04];
    let gaze = 0, lean = [v[0] * 0.03 + 0.09 * Math.tanh(quick[0] * 0.7), v[1] * 0.03 + 0.09 * Math.tanh(quick[1] * 0.7)];   // (into a bend, forward to set off, back to stop)
    for (const [h, side] of [['L', 1], ['R', -1]]) {
      const k = H[d.id][h], m = CH[h], w = k.reach || 0, out = (d.skirt ? 0.3 : 0.247) * s, on = (0.05 + side * swing) * s; let rest = [p.x - sa * side * out + ca * on, p.y + ca * side * out + sa * on, hz - 0.09 * s];
      // (A free hand somebody has sent somewhere, in a made move.)
      if (k.free) rest = [lerp3(rest[0], k.free.x, k.free.w), lerp3(rest[1], k.free.y, k.free.w), lerp3(rest[2], k.free.z * s, k.free.w)];
      let to = rest;
      // Where a hand is once it's in its hold.
      const swung = fig === 'swing' || fig === 'balance';   // (the hands go into the swing as the balance ends)
      const placeOf = k => {
        let z = k.five ? 1.58 : k.touch ? (k.reached && swung ? 1.37 : 1.13) : k.palm ? PALMS_UP : k.high ? palmsAt([s, ...(k.level || [k.with]).map(id => sizes[id] || s)]) : k.z || HOLD_UP[fig] || 1; if (k.with && !k.touch && !k.five && !k.palm) z = Math.max(Math.min(z, 1), Math.min(lerp3(z, 1.73, lift(d.id, k)), top(d.id, k, s)));
        // (Where the hold is, once the hand has got there: `reach` says how far on its way it is.)
        const t2 = k.to || k, dx = t2.x - k.sh.x, dy = t2.y - k.sh.y, l = Math.hypot(dx, dy) || 1, r = Math.min(l, 0.62); const to = [k.sh.x + dx / l * r, k.sh.y + dy / l * r, z];
        // (A hand on somebody's back lies on it, not in it: out to the outside of their body.)
        if (k.touch && k.with && P[k.with] && z < 1.2) { const q = P[k.with], sq = sizes[k.with], l2 = far(p, q) || 1, tilt = swung ? 0.13 * w * (z - 0.87 * sq) : 0, X = to[0] - q.x - (q.x - p.x) / l2 * tilt, Y = to[1] - q.y - (q.y - p.y) / l2 * tilt, qa = q.a || 0, u = X * Math.cos(qa) + Y * Math.sin(qa), near = (k.sh.y - q.y) * Math.cos(qa) - (k.sh.x - q.x) * Math.sin(qa), v = Y * Math.cos(qa) - X * Math.sin(qa) + 0.06 * Math.tanh(near / 0.1), g = outside(Math.hypot(u / 0.16, v / 0.205) / sq / sizes['round ' + k.with]), un = u * g - (X * Math.cos(qa) + Y * Math.sin(qa)), vn = v * g - (Y * Math.cos(qa) - X * Math.sin(qa)); to[0] += un * Math.cos(qa) - vn * Math.sin(qa); to[1] += un * Math.sin(qa) + vn * Math.cos(qa); }
        return to;
      };
      // (On its way from one hold straight to the next: `from`, `go`.)
      if (w) { const go = k.from ? k.go : 1; to = placeOf(k); if (go < 1) to = placeOf(k.from).map((n, i) => lerp3(n, to[i], go));
        if (k.round || k.reached || (fig === 'swing' && k.held)) R[CH.elbows] = 1;
        if (k.round) R[CH.round] = ease3(w * go); else if (k.reached) R[CH.round] = -ease3(w * go);
        // (One hand resting on the other: palm on palm, the one facing down on top.)
        if (k.turn) { to[2] -= k.turn * 0.013; R[CH['turn' + h]] = k.turn * ease3(w); }
        // (An allemande: open palms flat together, each hand on its own side of the line between the two shoulders. The forearm comes up to it: see poseBones.)
        if (k.high) { const t2 = k.to || k, dx = t2.x - k.sh.x, dy = t2.y - k.sh.y, l = Math.hypot(dx, dy) || 1; to[0] += side * -dy / l * PALM_THICK; to[1] += side * dx / l * PALM_THICK; R[CH['up' + h]] = ease3(w); }
        // (Palm to palm: each hand on its own side of where they meet, pressing toward the other dancer.)
        if (k.palm && P[k.with]) { const q = P[k.with], l2 = far(p, q) || 1, nx = (q.x - p.x) / l2, ny = (q.y - p.y) / l2; to[0] -= nx * 0.016; to[1] -= ny * 0.016; const up = ease3(w * 1.6); if (up > Math.hypot(R[CH.palm], R[CH.palm + 1])) { R[CH.palm] = nx * up; R[CH.palm + 1] = ny * up; } }
        if (k.with && (k.palm || EYES_ON.has(fig))) { const q = P[k.with], g = turn3(Math.atan2(q.y - p.y, q.x - p.x) - a); if (Math.abs(g) < 2) gaze = Math.max(-0.75, Math.min(0.75, g)) * w; if (fig === 'swing') { const l2 = far(p, q) || 1; lean = [(p.x - q.x) / l2 * 0.13 * w, (p.y - q.y) / l2 * 0.13 * w]; } } }
      R[m] = lerp3(rest[0], to[0], w); R[m + 1] = lerp3(rest[1], to[1], w); R[m + 2] = lerp3(rest[2], to[2], w); R[m + 3] = w; R[m + 4] = k.five || 0;
    }
    R[CH.x] = p.x + give.x; R[CH.y] = p.y + give.y; R[CH.a] = a; R[CH.leanX] = lean[0]; R[CH.leanY] = lean[1]; R[CH.gaze] = gaze; R[CH.hz] = hz; R[CH.swing] = swing; R[CH.sway] = -0.012 * feet.weight * s;   // (the hip goes out a little over the foot that has the weight)
    R[CH.hip] = 0.38 * (Math.sin(feet.L.a - a) + Math.sin(feet.R.a - a)) + 0.22 * Math.max(-0.5, Math.min(0.5, (feet.R.x - feet.L.x) * ca + (feet.R.y - feet.L.y) * sa));   // (the hips turn part of the way with the feet, and with each stride)
    return R;
  });
}

// Bodies have weight: nothing about a person starts, stops or turns in an instant. So a row isn't used as it is. It's worked out
// eight times a beat and kept, and what's drawn at any moment is a weighted average of the rows around it, over a time that suits
// each part (WIDE, in beats either way): short for where they are, so that they still dance on the beat, longer for heads
// and hands. The feet aren't averaged: they stay exactly where they're put down. Rows are kept, so a slow computer works out no more of them than
// a fast one. Hands that go from one hold to the next go straight there, without dropping to the side.
// How much further out something has to be, to be outside: `e` is how far out it is, 1 being the edge. (Eased, so nothing jumps as it gets there.)
const outside = e => { const f = Math.max(e, 0.35); return 0.5 * (f + 1 + Math.sqrt((f - 1) ** 2 + 0.03)) / f; };
const GRID = 8, KEPT = 128, WIDE = new Float64Array(CH.n).fill(0.55); WIDE[CH.x] = WIDE[CH.y] = 0.4; WIDE[CH.a] = 0.5; WIDE[CH.leanX] = WIDE[CH.leanY] = WIDE[CH.gaze] = 1; WIDE[CH.hz] = 0.4; WIDE[CH.hip] = 0.6; WIDE[CH.swing] = WIDE[CH.sway] = 0.6; WIDE[CH.L + 4] = WIDE[CH.R + 4] = 0.2; WIDE[CH.palm] = WIDE[CH.palm + 1] = 0.45;
const motions = new WeakMap();
const SWISH = (() => { const lag = [], spin = [], w0 = 4.4, z = 0.3, w = w0 * Math.sqrt(1 - z * z); for (let k = 0; k <= 26; k++) { const t = k / GRID; lag.push(Math.exp(-z * w0 * t) * Math.sin(w * t)); spin.push(t * Math.exp(-t / 0.3)); } return Object.fromEntries(Object.entries({ lag, spin }).map(([n, v]) => { const s = v.reduce((a, b) => a + b, 0); return [n, v.map(q => q / s)]; })); })();
function motionOf(c, o) {
  let m = motions.get(c); if (m && m.fives === (o.fives !== false) && m.v === WARDROBE.v && m.more === (o.more || '')) return m;
  const sizes = Object.fromEntries(c.dancers.flatMap(d => { const w = wearing(d); return [[d.id, w.s], ['round ' + d.id, w.round || 1], ['broad ' + d.id, w.broad || w.round || 1]]; })), cast = [...c.dancers.map(d => ({ id: d.id, s: sizes[d.id], skirt: o.crowd || !!DRAPE[wearing(d).kind] })), ...(o.extra || [])], raw = new Map(), full = new Map();
  const keep = (map, j, make) => { let v = map.get(j); if (!v) { v = make(); map.set(j, v); if (map.size > KEPT) map.delete(map.keys().next().value); } return v; };
  const rawAt = j => keep(raw, j, () => rowsAt(c, j / GRID, o, sizes, cast));
  // A hand on its way from one hold to another, less than a beat apart: straight across, moving along with the dancer.
  const rows = j => keep(full, j, () => { const now = rawAt(j); return now.map((R, i) => { let out = R;
    for (const h of [CH.L, CH.R]) { if (R[h + 3] > 0.97) continue; let b = 0, f = 0; for (let k = 1; k <= 6 && !(b && f); k++) { if (!b && rawAt(j - k)[i][h + 3] > 0.97) b = k; if (!f && rawAt(j + k)[i][h + 3] > 0.97) f = k; } if (!b || !f || b + f > 8) continue;
      const A = rawAt(j - b)[i], B = rawAt(j + f)[i], u = ease3(b / (b + f)); if (out === R) out = R.slice(); for (const k of [0, 1]) out[h + k] = lerp3(A[h + k] + R[k] - A[k], B[h + k] + R[k] - B[k], u); out[h + 2] = lerp3(A[h + 2], B[h + 2], u); }
    return out; }); });
  // Everyone's row at time t; or only some parts of it (`only`), for how fast somebody turns.
  const kernel = {}, all = [...Array(CH.n).keys()], at = (t, only = all) => { const x = t * GRID, wide = Math.max(...only.map(n => WIDE[n])) * GRID, j0 = Math.ceil(x - wide + 1e-9), near = []; for (let j = j0; j < x + wide; j++) near.push(rows(j));
    for (const n of only) { const w = WIDE[n] * GRID; if (kernel[w] && kernel[w].x === x && kernel[w].j0 === j0) continue; let sum = 0; const W = new Float64Array(near.length); for (let k = 0; k < W.length; k++) { const u = (j0 + k - x) / w, v = Math.abs(u) < 1 ? 1 - u * u : 0; sum += W[k] = v * v * v; } for (let k = 0; k < W.length; k++) W[k] /= sum; kernel[w] = { x, j0, W }; }
    return cast.map((_, i) => { const out = new Float64Array(CH.n); for (const n of only) { const { W } = kernel[WIDE[n] * GRID]; let v = 0;
      if (n === CH.a) { let a = near[0][i][n], was = a; for (let k = 0; k < W.length; k++) { const b = near[k][i][n]; a += turn3(b - was); was = b; v += W[k] * a; } } else for (let k = 0; k < W.length; k++) v += W[k] * near[k][i][n];
      out[n] = v; } return out; }); };
  // Skirts: the hem is a weight on the end of the cloth, so it follows where the hips have been. It trails behind when they set off or
  // turn, swishes past when they stop (SWISH.lag), and flies out by how fast they've been spinning (SWISH.spin).
  const paths = new Map(), hems = new Map(), path = j => keep(paths, j, () => { const t = Math.max(0, Math.min(c.total, j / GRID)); return cast.map(d => Contra.poseAt(c, d.id, t)); });
  const hemAt = j => keep(hems, j, () => { const P = SWISH.lag.map((_, k) => path(j - k)); return cast.map((_, i) => { let x = 0, y = 0, a = 0, spin = 0, back = 0; for (let k = 0; k < P.length; k++) { const p = P[k][i], step = k ? turn3((P[k - 1][i].a || 0) - (p.a || 0)) : 0; back -= step; x += SWISH.lag[k] * p.x; y += SWISH.lag[k] * p.y; a += SWISH.lag[k] * back; spin += SWISH.spin[k] * (step * GRID) ** 2; } return [x, y, (P[0][i].a || 0) + a, spin]; }); });
  const hem = (t, i, x, y, a) => { const u = t * GRID, j = Math.floor(u), f = u - j, W = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6], out = [0, 0, 0, 0];
    W.forEach((w, k) => { const q = hemAt(j - 1 + k)[i]; out[0] += w * (q[0] - x); out[1] += w * (q[1] - y); out[2] += w * turn3(q[2] - a); out[3] += w * q[3]; }); const l = Math.hypot(out[0], out[1]) || 1, m = 0.24 * Math.tanh(l / 0.24) / l; return { x: out[0] * m, y: out[1] * m, twist: 0.9 * Math.tanh(out[2] / 0.9), fly: Math.atan(0.17 * out[3]) }; };
  // Arms kept out of people (clear.js), worked out and evened out in the same way. Somebody who's there twice (a crowd's extras) moves as the first of them does.
  const clears = new Map(), first = cast.map(k => c.dancers.findIndex(d => d.id === k.id)), clearAt = j => keep(clears, j, () => { const t = Math.max(0, Math.min(c.total, j / GRID)), now = at(t).slice(0, c.dancers.length); return clearArms(armsRound(c, t, c.dancers.map((d, i) => personAt(c, t, d, i, now[i], wearing(d), null)), now, sizes)); });
  const clear = (people, t) => { const x = t * GRID, wide = CLEAR.wide * GRID, near = []; let sum = 0; for (let j = Math.ceil(x - wide + 1e-9); j < x + wide; j++) { const u = (j - x) / wide, w = (1 - u * u) ** 3; near.push([w, clearAt(j)]); sum += w; }
    people.forEach((q, i) => { const { X, Y } = chestOf(q); q.clear = {}; for (const h of ['L', 'R']) { let by = 0, f = 0, l = 0, z = 0; for (const [w, all] of near) { const k = all[first[i]][h]; by += w * k.by; f += w * k.f; l += w * k.l; z += w * k.z; } q.clear[h] = by / sum; const o = q.hands[h]; o.x += (X[0] * f + Y[0] * l) / sum; o.y += (X[1] * f + Y[1] * l) / sum; o.z += z / sum; } }); return people; };
  // What the next pictures will need, one piece at a time: for the moments when there's nothing else to do, so that no one picture has to wait for it. False if it's all there.
  const ahead = t => { const j0 = Math.floor((t + CLEAR.wide) * GRID); for (let j = j0; j <= Math.min(j0 + 3, Math.ceil((c.total + CLEAR.wide) * GRID)); j++) if (!clears.has(j)) { clearAt(j); return true; } return false; };
  m = { at, hem, clear, ahead, sizes, cast, more: o.more || '', v: WARDROBE.v, fives: o.fives !== false }; motions.set(c, m); return m;
}

// Everybody at time t: a person for each dancer, as plain numbers. (`peopleAt`, then `poseBones` for their bones and `dressed` for their clothes.)
function peopleAt(c, t, o = {}) {
  if (c.one) return crowdAt(c, t, o);   // (many lines, danced once: crowd.js)
  const T = Math.max(0, Math.min(c.total, t)), M = motionOf(c, o), now = M.at(T);
  return M.clear(armsRound(c, T, c.dancers.map((d, i) => { const look = wearing(d); return personAt(c, T, d, i, now[i], look, DRAPE[look.kind] ? M : null); }), now, M.sizes), T);
}
// Works ahead on a dance that's being drawn, in a spare moment.
const peopleAhead = (c, t) => { const m = motions.get(c.one || c); return !!m && m.ahead(t); };
// One of them, from their row of numbers. (`M`: whose skirts to swing, if they've one.)
function personAt(c, T, d, i, R, look, M) {
    const lark = d.role === 'lark', hand = h => ({ x: R[h], y: R[h + 1], z: R[h + 2], w: Math.min(1, R[h + 3]), five: R[h + 4] });
    return { d, i, lark, look, feet: Contra.feetAt(c, d.id, T), hands: { L: hand(CH.L), R: hand(CH.R) }, x: R[CH.x], y: R[CH.y], a: R[CH.a], s: look.s, girth: look.girth, lean: [R[CH.leanX], R[CH.leanY]], gaze: R[CH.gaze], swing: R[CH.swing], hz: R[CH.hz], hipTurn: R[CH.hip], sway: R[CH.sway], palm: [R[CH.palm], R[CH.palm + 1]], turn: { L: R[CH.turnL], R: R[CH.turnR] }, elbows: R[CH.elbows], up: { L: R[CH.upL], R: R[CH.upR] }, hem: M ? M.hem(T, i, R[CH.x], R[CH.y], R[CH.a]) : null };
}
// Whose back somebody's arm is going round, in a swing: poseBones takes the arm round them, from where the two are drawn. (Everybody's rows as they are in `now`.)
function armsRound(c, T, people, now, sizes) {
  people.forEach((p, i) => { const w = now[i][CH.round]; if (w < 0) p.reached = -w; if (w < 0.01) return;
    let mate = null, off = 2; for (const k of c.calls) { if (k.t0 > T + 1.5 || k.t1 < T - 1.5) continue; for (const h of k.holds || []) if (h.frame && h.bh === 'back' && h.a === p.d.id) { const by = Math.max(0, h.t0 - T, T - h.t1); if (by < off) { off = by; mate = h.b; } } }
    const q = mate && people.find(z => z.d.id === mate); if (q) p.round = { w, mate: q, wide: sizes['round ' + mate], broad: sizes['broad ' + mate] }; });
  return people;
}

