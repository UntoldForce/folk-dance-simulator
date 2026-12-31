  // ---------- Feet (December 2026, Ryan) ----------
  // Dancers walk as bodies do. Somebody walking is an upside-down pendulum: their weight stands on one foot and is always
  // falling away from it, and the next foot is put down to catch it. The physics (the "linear inverted pendulum"):
  //     how the body speeds up  =  SWAY.w² × (where the body is − where its weight rests on the floor)
  // Read one way, it says where a foot has to go for the body to move as the dance has it (`footFall`): ahead of somebody
  // slowing down, behind somebody setting off, outside somebody going round a bend. Read the other way, it says how a
  // body moves over the feet it has (`swayAt`): from side to side over each foot, and a little faster between them than over them.
  // The dance leads and the feet follow (poseAt), so a dance itself is unchanged, and nothing that checks or rates it looks here.
  //   Walking: one step a beat, right and left in turn, for as long as somebody is going anywhere. Fast, turning quickly, or
  //     when a single step would leave a foot out of reach of the body: two quick ones.
  //   Swings: a buzz step. The right foot comes down on every beat close to the middle of the pair, and the left pushes
  //     round on every half beat.
  //   Balances: step on the right, touch the left beside it, step on the left, touch the right beside it.
  //   Setting: right, left, right; left, right, left ("1 and 2, 3 and 4").
  // Feet that are where they should be stay put. Standing dancers begin with the right foot on an odd-numbered beat, unless
  // they're setting off to the left.
  //   half, wide: how far a foot is from the middle, standing and walking. fast, spin: metres and radians in a beat that need two steps.
  //   reach: how far from the body's middle a foot may be left before it takes two steps instead of one.
  //   near, turn: how far out of place a foot must be before somebody standing moves it. going, turning: what counts as going somewhere, and as turning. pivot: how far somebody turns on the ball of a foot before taking another step.
  //   toe, twist: how far a hip and an ankle turn out. apart: the least room between two feet side by side. lean: how far a foot goes out for a bend.
  const FEET = { half: 0.1, wide: 0.075, fast: 0.72, spin: 1.5, reach: 0.4, near: 0.075, turn: 0.4, going: 0.13, turning: 0.45, pivot: 0.9, twist: 0.6, toe: 0.95, toeIn: 0.35, hip: 1.3, apart: 0.125, lean: 0.12 };
  // w: how quickly a body falls, for each beat: √(9.8 ÷ 0.92 m) at 108 beats a minute. held: how much of a bend is left to the feet when hands are pulling round it.
  const SWAY = { w: 1.81, held: 0.35, most: 0.04, grid: 8 };
  const BALANCES = /^(balance|balanceRing|balanceWave)$/;
  // Where a foot (side -1 left, 1 right) belongs under somebody standing at time t.
  function footHome(c, id, side, t) {
    const p = poseAt(c, id, Math.max(0, Math.min(c.total, t))), a = p.a || 0;
    return { x: p.x + side * FEET.half * Math.sin(a), y: p.y - side * FEET.half * Math.cos(a), a: a - side * 0.12 };
  }
  // How somebody is going over the `len` beats from T: how far, which way from the way they face (`rel`), how far round they turn.
  function goingAt(c, id, T, len) {
    const at = t => poseAt(c, id, Math.max(0, Math.min(c.total, t))), p = at(T), m = at(T + len / 2), q = at(T + len), dx = q.x - p.x, dy = q.y - p.y;
    const a0 = p.a || 0, turn = wrap((m.a || 0) - a0) + wrap((q.a || 0) - (m.a || 0)), face = a0 + wrap((m.a || 0) - a0), far = Math.hypot(dx, dy), path = dist(p, m) + dist(m, q);
    return { p, m, q, far: path, turn, face, rel: far > 0.02 ? wrap(Math.atan2(dy, dx) - face) : 0 };
  }
  // Where the weight should rest, on average, for the `len` beats from T, so that the body goes where the dance has it.
  function restAt(c, id, T, len, g) {
    const at = t => poseAt(c, id, Math.max(0, Math.min(c.total, t))), h = 0.2, v = t => { const a = at(t - h), b = at(t + h); return [(b.x - a.x) / (2 * h), (b.y - a.y) / (2 * h)]; };
    const v0 = v(T), v1 = v(T + len), k = callIndexAt(c, Math.max(0, Math.min(c.total - 1e-6, T + len / 2))), pulled = c.calls[k] && (c.calls[k].holds || []).some(o => o.a === id || o.b === id);
    const f = (pulled ? SWAY.held : 1) / (SWAY.w * SWAY.w) / len; let ox = (v1[0] - v0[0]) * f, oy = (v1[1] - v0[1]) * f; const l = Math.hypot(ox, oy); if (l > 1e-6) { const m = FEET.lean * Math.tanh(l / FEET.lean) / l; ox *= m; oy *= m; }
    return { x: (g.p.x + 4 * g.m.x + g.q.x) / 6 - ox, y: (g.p.y + 4 * g.m.y + g.q.y) / 6 - oy };
  }
  // Where a foot comes down at T to carry the weight for `len` beats. Going sideways, the hips turn part of the way and the feet
  // walk; slowly, they step to the side and close. It never lands across the other foot, or on it.
  function footFall(c, id, side, T, len, other) {
    const g = goingAt(c, id, T, len), z = restAt(c, id, T, len, g), speed = g.far / len; let rel = g.rel;
    if (Math.cos(rel) < -0.35) rel = wrap(rel + Math.PI);   // (walking backward: the feet still point the way they face)
    const go = clamp01((speed - 0.12 - 0.08 * Math.sin(rel) ** 2) / 0.2), way = g.face + rel * go, hip = Math.max(-FEET.hip, Math.min(FEET.hip, rel * 0.85)) * go;
    // Toes turn out freely and in only a little.
    const out = -side, want = rel * go - hip, toe = g.face + hip + Math.max(out > 0 ? -FEET.toeIn : -FEET.toe, Math.min(out > 0 ? FEET.toe : FEET.toeIn, want)) + out * 0.12 * (1 - 0.6 * go);
    const half = lerp(FEET.half, FEET.wide, clamp01(speed / 0.5)), n = { x: Math.sin(way) * side, y: -Math.cos(way) * side }; let x = z.x + n.x * half, y = z.y + n.y * half;
    const dx = x - other.x, dy = y - other.y, over = dx * n.x + dy * n.y, along = Math.abs(dy * n.x - dx * n.y), room = lerp(FEET.apart, -0.25, mj((along - 0.16) / 0.26));
    if (over < room) { const by = 0.16 * Math.tanh((room - over) / 0.16); x += n.x * by; y += n.y * by; }
    return { x, y, a: toe };
  }
  // In a swing: the right foot near the middle of the pair, the left out behind it, both along the way round.
  function footSwing(c, id, mate, side, t) {
    const p = poseAt(c, id, t), q = poseAt(c, mate, t), m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, d = Math.max(0.05, dist(m, p)), ox = (p.x - m.x) / d, oy = (p.y - m.y) / d;
    const r = side > 0 ? 0.15 : Math.max(0.3, d + 0.06), toe = Math.atan2(-ox, oy);   // (clockwise round the middle)
    const lag = side > 0 ? -0.03 : 0.1;
    return { x: m.x + ox * r - Math.cos(toe) * lag, y: m.y + oy * r - Math.sin(toe) * lag, a: toe - (side > 0 ? 0.2 : 0) };
  }
  // Every step one dancer takes in the dance: for each foot, when it lifts (t0), when it lands (t1), from (a) and to (b).
  // Worked out as far as it's asked for (`until`), so that changing a dance doesn't wait for steps nobody has seen yet.
  function stepsOf(c, id, until = Infinity) {
    if (c.one) return copySteps(c, id, until);
    c.feet = c.feet || {}; const plan = c.feet[id] || (c.feet[id] = stepPlan(c, id));
    // (A little further than asked: a step in the air now lands up to a beat later.)
    // (Not everybody at the same moment, or the picture would hitch: each plans ahead from a different beat.)
    if (plan.done < until + 2 && plan.done < c.total) plan.more(Math.min(c.total, until + 4 + 6 * ((Object.keys(c.feet).indexOf(id) * 0.618) % 1)));
    return plan;
  }
  function stepPlan(c, id) {
    const S = [-1, 1], at = {}, out = { L: [], R: [], done: 0 }, key = { '-1': 'L', 1: 'R' }, landed = { '-1': -9, 1: -9 };
    for (const s of S) at[s] = footHome(c, id, s, 0);
    out.start = { L: at[-1], R: at[1] };
    let last = -1, still = 9;   // the foot that stepped last, and how many beats nobody has stepped
    // One step: foot s lands at T, to carry the weight for `len` beats (a touch goes beside the other foot, lightly).
    const put = (s, T, len, to, touch) => {
      const f = at[s], off = dist(f, to), turned = Math.abs(wrap(to.a - f.a));
      // It lifts once the other foot has the weight, and not before it has carried its own. A short step is a quick one: nobody
      // holds a foot in the air for longer than it takes to move it.
      const from = Math.max(landed[s] + 0.12, landed[-s] + Math.min(0.14, len * 0.22), T - Math.min(0.82, 0.42 + 0.5 * off + 0.1 * Math.min(1, turned)));
      const o = at[-s], ux = to.x - f.x, uy = to.y - f.y, l = off || 1, u = Math.max(0, Math.min(1, ((o.x - f.x) * ux + (o.y - f.y) * uy) / (l * l))), gap = ((o.x - f.x) * uy - (o.y - f.y) * ux) / l;   // (how far off the way the standing foot is)
      // It passes the standing foot on its own side (going forward, the left foot goes by to the left), even when the short way, inside a bend, is the other side.
      const ahead = (Math.cos(to.a) * ux + Math.sin(to.a) * uy) / l, own = -s * Math.sign(ahead), clear = own * gap;
      const round = u < 0.05 || u > 0.95 ? 0 : l > 0.25 && Math.abs(ahead) > 0.5 && turned < 2 && clear > -0.2 ? own * Math.min(0.28, Math.max(0, 0.13 - clear)) : Math.max(0, 0.13 - Math.abs(gap)) * (Math.abs(gap) < 0.02 ? s : Math.sign(gap));
      out[key[s]].push({ t0: Math.min(from, T - 0.12), t1: T, a: f, b: to, touch: !!touch, round }); at[s] = to; landed[s] = T; last = touch ? -s : s; still = 0; return true;
    };
    const walk = (T, len) => {
      const g = goingAt(c, id, T, len), going = g.far > FEET.going * len;
      // Going somewhere: right and left in turn, on every beat. To set off to the side, the foot on that side goes first.
      if (going) { const s = still < 2 ? -last : g.far > 0.2 * len && Math.sin(g.rel) > 0.75 ? -1 : g.far > 0.2 * len && Math.sin(g.rel) < -0.75 ? 1 : Math.round(T) % 2 === 0 ? 1 : -1; put(s, T, len, footFall(c, id, s, T, len, at[-s])); return; }
      // Turning on the spot: a foot goes down well round the turn, and the body turns over it on the ball of the foot. The other one
      // comes after it only when it would be twisted too far.
      if (Math.abs(g.turn) > FEET.turning * len * 0.5) {
        const lead = g.turn > 0 ? -1 : 1, off = s => Math.abs(wrap(footHome(c, id, s, T + len).a - at[s].a)), order = still < 2 ? [-last, last] : [lead, -lead];
        for (const s of order) if (off(s) > FEET.pivot || dist(at[s], footHome(c, id, s, T + len)) > FEET.pivot * 0.2) { put(s, T, len, footHome(c, id, s, T + (s === order[0] ? 2 : 1.5) * Math.max(len, 0.5))); return; }
        still += len; return;
      }
      // Standing: a foot that's been left behind closes up to the other one.
      for (const s of still < 2 ? [-last, last] : [1, -1]) { const h = footHome(c, id, s, T + len / 2); if (dist(at[s], h) > FEET.near || Math.abs(wrap(h.a - at[s].a)) > FEET.turn) { put(s, T, len, h); return; } }
      still += len;
    };
    // Whether one step from T would leave the foot out of reach of the body: as it lands, or before the other one has taken over.
    const strides = (T, len) => { const g = goingAt(c, id, T, len), z = restAt(c, id, T, len, g); return g.far > FEET.going * len && Math.max(dist(z, g.p), dist(z, poseAt(c, id, Math.min(c.total, T + len + 0.1)))) > FEET.reach || (still < 1 && dist(at[last], poseAt(c, id, Math.min(c.total, T + Math.max(0.14, len - 0.65)))) > FEET.reach + 0.04); };
    const far = (a, b) => dist(poseAt(c, id, Math.max(0, a)), poseAt(c, id, Math.min(c.total, b)));
    let T = 0, i = 0;
    out.more = to => { for (; i < c.calls.length && T < to; i++) {
      const k = c.calls[i]; if (!(k.t1 > k.t0) || k.t1 <= T + 1e-6) continue;
      // Steps somebody wrote out themselves (a made move): just those, where and when they say. A kick goes out and comes back.
      const own = k.acts && k.acts[id] && k.acts[id].m.people[k.acts[id].who].feet;
      if (own) {
        const f = (k.t1 - k.t0) / k.acts[id].m.beats, spot = (q, at) => { const p = poseAt(c, id, Math.min(c.total, at)), a = p.a || 0, s = q.h === 'L' ? q.s : -q.s; return { x: p.x + q.f * Math.cos(a) - s * Math.sin(a), y: p.y + q.f * Math.sin(a) + s * Math.cos(a), a: a + (q.h === 'L' ? q.a : -q.a) }; };
        own.forEach((q, n) => { const T = Math.max(0.12, k.t0 + q.t * f), s = q.h === 'L' ? -1 : 1, len = Math.max(0.25, own[n + 1] ? (own[n + 1].t - q.t) * f : 1);
          if (q.kind === 'kick') { const t1 = Math.min(k.t1, T + 0.45), t0 = Math.max(landed[s] + 0.05, landed[-s] + 0.05, T - 0.5); if (t1 - t0 > 0.3) { const back = footHome(c, id, s, t1); out[key[s]].push({ t0, t1, a: at[s], b: back, kick: spot(q, T), top: (T - t0) / (t1 - t0), round: 0 }); at[s] = back; landed[s] = t1; last = -s; still = 0; } }
          else put(s, T, len, spot(q, T), q.kind === 'touch'); });
        T = k.t1; still = 0; continue;
      }
      const mate = k.fig === 'swing' && (k.holds || []).map(h => (h.a === id ? h.b : h.b === id ? h.a : null)).find(Boolean);
      const moves = BALANCES.test(k.fig) || k.fig === 'set' ? Math.max(far(k.t0, k.t0 + 1), far(k.t0, k.t0 + 2), far(k.t0, k.t0 + 0.5)) : 0;
      if (moves > 0.04 && moves < (k.rock ? 0.8 : 0.5)) {
        for (let b = k.t0; b < k.t1 - 0.5; b += 4) {
          if (k.fig === 'set') for (const [dt, s] of [[0, 1], [0.5, -1], [1, 1], [2, -1], [2.5, 1], [3, -1]]) put(s, b + dt, 0.5, footHome(c, id, s, b + dt + 0.5));
          else { let off = false; for (const [dt, s] of [[0, 1], [1, -1], [2, -1], [3, 1]]) {
            if (b + dt >= k.t1) break;
            // (Somebody already on their way into the next move walks out of the balance, instead of stepping to where it would have ended.)
            // (In and out before a swing: where they press in close, and then where they've pushed out to: rockGap.)
            const to = footHome(c, id, s, k.rock ? b + (dt < 2 ? ROCK.push : ROCK.out) : dt < 2 ? b + 2 : Math.min(k.t1, b + 4)); if (dt > 1 && dist(to, poseAt(c, id, b + dt)) > FEET.reach) { T = b + dt; if (!off) { off = true; still = 0; last = -s; } if (far(T, T + 1) > FEET.reach) { walk(T, 0.5); walk(T + 0.5, 0.5); } else walk(T, 1); continue; }
            put(s, b + dt, 1, to, dt % 2 === 1); } }
        }
        if (out.R.length && out.R[out.R.length - 1].touch) last = -1; else if (k.fig === 'set') last = -1; T = k.t1; still = 0; continue;   // (the right foot only touched: it goes next)
      }
      for (T = Math.max(T, k.t0); T < k.t1 - 1e-6 && T < to;) {
        const next = Math.min(k.t1, Math.floor(T + 1e-6) + 1), len = next - T;
        // In a chain the one who stays steps over to the side on beat 3, with the foot on that side, and the other one follows on 4 (Nicole).
        if (k.fig === 'chain' && Math.abs(T - (k.t0 * 3 + k.t1) / 4) < 0.01 && far(k.t0 + 1, T) < 0.25 && far(T, T + 1) > 0.2) {
          const s = k.who === 'larks' ? -1 : 1; put(s, T, 1, footHome(c, id, s, T + 0.6)); put(-s, T + 1, 1, footHome(c, id, -s, T + 1.5)); T += 2; continue;
        }
        // Long lines march: a step on every beat, small as it is, and the feet together on the fourth.
        if (k.fig === 'longLines' && len > 0.9 && far(k.t0, k.t0 + 2) > 0.1) {
          const s = still < 2 ? -last : 1; put(s, T, 1, far(T, T + 1) > 0.05 ? footFall(c, id, s, T, 1, at[-s]) : footHome(c, id, s, T + 0.5)); T = next; continue;
        }
        const pair = mate ? dist(poseAt(c, id, T + len / 2), poseAt(c, mate, T + len / 2)) : 9;
        if (mate && pair < 0.75 && T > k.t0 + 0.5 && T < k.t1 - 1 && len > 0.9) {
          put(1, T, 0.5, footSwing(c, id, mate, 1, T + 0.3)); put(-1, T + 0.5, 0.5, footSwing(c, id, mate, -1, T + 0.8));
        } else if (len > 0.9 && ((mate && T < k.t0 + 1e-6) || far(T, next) > FEET.fast || Math.abs(goingAt(c, id, T, len).turn) > FEET.spin || strides(T, len))) { walk(T, 0.5); walk(T + 0.5, 0.5); }
        else if (len > 0.3) walk(T, len);
        T = next;
      }
      if (T < k.t1 - 1e-6) break;   // (far enough for now: the rest of this move later)
    }
      if (i >= c.calls.length && out.done < c.total) { for (const s of S) if (dist(at[s], footHome(c, id, s, c.total)) > FEET.near) put(s, c.total, 0.5, footHome(c, id, s, c.total)); T = c.total; }
      out.done = T;
    };
    return out;
  }
  // How far a foot put down at `since` is turned from the way the body faces at `t` (no more than an ankle and a hip allow). If
  // it's a lot, the turn is followed from when the foot landed: past half way round, the angle alone would say the other way.
  function footTwist(c, id, f, since, t) {
    const b = poseAt(c, id, t).a, most = FEET.toe + FEET.twist; if (b == null) return 0;
    let tw = wrap(f.a - b);
    if (Math.abs(tw) > 1 && t > since) { const n = Math.min(24, Math.ceil((t - since) / 0.25)); let was = poseAt(c, id, since).a; tw = wrap(f.a - was); for (let i = 1; i <= n; i++) { const a = i === n ? b : poseAt(c, id, since + (t - since) * i / n).a; tw -= wrap(a - was); was = a; } }
    return Math.max(-most, Math.min(most, tw));
  }
  // How a step meets the floor and leaves it, from how far it goes along the foot (`fwd`, metres, forward or back). Going forward the
  // heel lands first, and the toes leave last; going back, the other way round. (Radians: heel up is more than 0, toes up less.)
  const landing = q => (q.touch ? 0.38 : q.fwd > 0 ? -0.3 * Math.min(1, Math.max(0, q.fwd - 0.12) / 0.6) : 0.4 * Math.min(1, -q.fwd / 0.45)), leaving = q => (q.fwd > 0 ? 0.16 + 0.6 * Math.min(1, q.fwd / 0.8) : 0.16 - 0.3 * Math.min(1, -q.fwd / 0.5));
  // Both feet at time t: where, which way the toes point, how high (0 on the floor, 1 the top of a long step), `roll` (how far it's
  // tipped onto its toes, or its heel), `load` (how much of the weight it carries, 0 to 1), and `land`, the beat it was last put
  // down. Also `weight`: -1 all on the left foot, 1 all on the right.
  function feetAt(c, id, t) {
    if (c.one) return copyFeet(c, id, t);
    const st = stepsOf(c, id, t), out = {}, p = poseAt(c, id, t), next = {};
    for (const k of ['L', 'R']) {
      const list = st[k]; let lo = 0, hi = list.length;   // the last step that has begun
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t0 <= t) lo = m + 1; else hi = m; }
      const q = list[lo - 1], n = next[k] = list[lo]; for (const z of [q, n]) if (z && z.fwd == null) z.fwd = (z.b.x - z.a.x) * Math.cos(z.b.a) + (z.b.y - z.a.y) * Math.sin(z.b.a);
      if (!q) out[k] = { ...st.start[k], up: 0, land: -9, roll: 0 };
      else if (t >= q.t1) { const u = clamp01((t - q.t1) / (q.touch ? 0.9 : 0.2)); out[k] = { ...q.b, up: 0, land: q.t1, touch: q.touch, roll: landing(q) * (q.touch ? 1 : 1 - mj(u)) }; }
      else if (q.kick) {
        // (Out to where it kicks, low and with the toe pointed, and home again.)
        const u = (t - q.t0) / (q.t1 - q.t0), m = u < q.top ? mj(u / q.top) : 1 - mj((u - q.top) / (1 - q.top)), from = u < q.top ? q.a : q.b;
        out[k] = { x: lerp(from.x, q.kick.x, m), y: lerp(from.y, q.kick.y, m), a: p.a == null ? q.b.a : p.a + wrap(q.kick.a - p.a) * m + wrap(from.a - p.a) * (1 - m), up: 2.2 * m, land: q.t1, swing: u, roll: 0.5 * m, kick: true };
      }
      else {
        const u = (t - q.t0) / (q.t1 - q.t0), e = mj(u), len = dist(q.a, q.b), way = 4 * e * (1 - e) * q.round / (len || 1);
        // (Which way it points is counted from the body, so that it turns with the body, never the other way about.)
        if (q.ra == null) { q.ra = footTwist(c, id, q.a, lo > 1 ? list[lo - 2].t1 : 0, q.t0); q.rb = footTwist(c, id, q.b, q.t1, q.t1); }
        // (It goes round the standing foot, not through it.)
        out[k] = { x: lerp(q.a.x, q.b.x, e) - (q.b.y - q.a.y) * way, y: lerp(q.a.y, q.b.y, e) + (q.b.x - q.a.x) * way, a: p.a == null ? q.a.a + wrap(q.b.a - q.a.a) * e : p.a + lerp(q.ra, q.rb, e), up: Math.sin(Math.PI * u) * Math.min(1, 0.3 + len * 0.7), land: q.t1, swing: u, roll: lerp(leaving(q) * (1 - mj(clamp01(u / 0.65))), landing(q), mj(clamp01((u - 0.4) / 0.6))) };
      }
      // A foot on the floor turns on its ball as the body turns over it.
      if (p.a != null && out[k].swing == null) out[k].a = p.a + footTwist(c, id, out[k], Math.max(0, out[k].land), t);
    }
    // Who has the weight. It goes across to the foot that has just landed until the other one lifts; before a standing foot
    // lifts, it leans over to the other; and standing still, it's shared.
    const { L, R } = out, l = L.land > R.land ? 'L' : 'R', o = l === 'L' ? 'R' : 'L';
    let w;   // (on foot l, the last to land)
    if (out[l].swing != null) w = 0; else if (out[o].swing != null) w = 1;
    else {
      const T1 = out[l].land, nl = next[l] ? next[l].t0 : Infinity, no = next[o] ? next[o].t0 : Infinity, rest = out[l].touch ? 0.12 : 0.5, soon = Math.min(nl, no), over = (a, b) => mj(clamp01((t - a) / Math.max(0.02, b - a)));
      if (no < nl && no - T1 < 0.7) w = over(T1, no); else { w = rest * over(T1, T1 + Math.min(0.35, (soon - T1) / 2)); if (t > soon - 0.35) w = lerp(w, no < nl ? 1 : 0, over(Math.max(T1, soon - 0.35), soon)); }
    }
    out[l].load = w; out[o].load = 1 - w;
    // The heel comes up as the weight goes on to the other foot.
    for (const k of ['L', 'R']) { const n = next[k], f = out[k]; if (f.swing == null && n && t > n.t0 - 0.4) { const u = mj(clamp01((t - n.t0 + 0.4) / 0.4)); f.roll = lerp(f.roll, leaving(n), u); } }
    out.weight = R.load - L.load;
    return out;
  }
  // How a body really goes over those feet: poseAt, and with it the sway and the give of walking (a few centimetres). Where the weight
  // rests isn't quite where the dance would have it: it's on one foot and then the other. The pendulum says where that takes the body:
  // an average of it over the moments around (`SWAY.k`: e^(-w·|time|), the only way to follow it without falling over), less what's
  // the same from one pair of steps to the next, so that nobody drifts away from the dance.
  SWAY.k = (() => { const g = SWAY.grid, n = Math.round(3.5 * g), K = [], out = []; let sum = 0; for (let j = -n; j <= n; j++) sum += K[j + n] = Math.abs(j) <= 2.5 * g ? Math.exp(-SWAY.w * Math.abs(j) / g) : 0; for (let j = 0; j <= 2 * n; j++) { let box = 0; for (let k = -g; k <= g; k++) box += (K[j + k] || 0) * (Math.abs(k) === g ? 0.5 : 1) / (2 * g); out[j] = (K[j] - box) / sum; } return out; })();
  function swayAt(c, id, t) {
    if (c.one) return swayAt(c.one, c.from[id].id, t);
    if (!c.calls.length) return { x: 0, y: 0 };
    c.sway = c.sway || {}; const g = SWAY.grid, m = c.sway[id] || (c.sway[id] = { q: new Map(), s: new Map() }), n = (SWAY.k.length - 1) / 2;
    // Where the weight rests, from where it should: in front of the dancer, and to the left.
    const rest = j => { let v = m.q.get(j); if (v) return v; const T = Math.max(0, Math.min(c.total, j / g)), F = feetAt(c, id, T), p = poseAt(c, id, T), h = 0.3, b = poseAt(c, id, Math.max(0, T - h)), f = poseAt(c, id, Math.min(c.total, T + h)), k = 1 / (SWAY.w * SWAY.w * h * h); let x = (f.x - 2 * p.x + b.x) * k - p.x, y = (f.y - 2 * p.y + b.y) * k - p.y;
      for (const z of [F.L, F.R]) { const on = 0.03 + (z.roll > 0 ? 0.12 * z.roll : 0.25 * z.roll); x += z.load * (z.x + Math.cos(z.a) * on); y += z.load * (z.y + Math.sin(z.a) * on); }
      const ca = Math.cos(p.a || 0), sa = Math.sin(p.a || 0); v = [x * ca + y * sa, y * ca - x * sa]; m.q.set(j, v); return v; };
    const at = j => { let v = m.s.get(j); if (v) return v; let x = 0, y = 0; for (let i = -n; i <= n; i++) { const r = rest(j + i), k = SWAY.k[i + n]; x += k * r[0]; y += k * r[1]; } // (Turning fast, a dancer stays over their feet: a sway that turned with them would be a wobble.)
      const T = Math.max(0, Math.min(c.total, j / g)), spin = Math.abs(wrap((poseAt(c, id, Math.min(c.total, T + 0.25)).a || 0) - (poseAt(c, id, Math.max(0, T - 0.25)).a || 0))) / 0.5, l = Math.hypot(x, y) || 1, z = SWAY.most * Math.tanh(l / SWAY.most) / l / (1 + (spin / 1.6) ** 2); v = [x * z, y * z]; m.s.set(j, v); return v; };
    const u = Math.max(0, Math.min(c.total, t)) * g, j = Math.floor(u), f = u - j, W = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; let x = 0, y = 0;
    W.forEach((w, i) => { const v = at(j - 1 + i); x += w * v[0]; y += w * v[1]; });
    const a = poseAt(c, id, t).a || 0, ca = Math.cos(a), sa = Math.sin(a); return { x: x * ca - y * sa, y: x * sa + y * ca, fwd: x, side: y };
  }

