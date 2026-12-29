  // Each figure's path. The ones with a file (src/figures/) come from there; the rest are still here.
  const FIGURES = {
    ...byFigure(f => ({ group: f.group, any: f.anyNumber, keepsFacing: f.keepsFacing, plan: f.path })),

    // ---------- English country dance ----------
    // Dolphin hey (English, from the tutorial's animation): a hey for three across the set in which the active
    // couple (the ones by default) travel together as one unit, robin leading toward the robins' side and lark
    // leading back: at each end they turn around, so the lead changes. The other couple's robin and lark weave
    // at the ends. Full (16 beats) brings the ends home; half trades them. The pair end in the middle of the line.
    dolphinHey: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, act = call.who === 'twos' ? '2' : '1', idx = [0, 1, 2, 3];
      const W = idx.find(i => keys[i][0] === 'R' && keys[i][1] !== act), M = idx.find(i => keys[i][0] === 'L' && keys[i][1] !== act);
      const tw = idx.find(i => keys[i][0] === 'R' && keys[i][1] === act), tm = idx.find(i => keys[i][0] === 'L' && keys[i][1] === act);
      const out = ps.map(d => () => d);
      if ([W, M, tw, tm].some(i => i == null)) return out;
      // The track: a figure eight along the line from the other robin's end (-) to the other lark's end (+).
      const c = mid(ps[W], ps[M]), L = Math.max(0.6, dist(ps[W], ps[M]) / 2), e = { x: (ps[M].x - ps[W].x) / (2 * L), y: (ps[M].y - ps[W].y) / (2 * L) };
      const A = L / Math.cos(Math.PI / 6), B = 0.42 * (call.side === 'L' ? -1 : 1), f = { x: -e.y, y: e.x };
      const track = t => ({ x: c.x + e.x * A * Math.cos(t) + f.x * B * Math.sin(2 * t), y: c.y + e.y * A * Math.cos(t) + f.y * B * Math.sin(2 * t) });
      const span = (call.turns || 1) * TAU;
      // Who leads the pair: +1 the robin (heading toward the robins' end), -1 the lark; side by side as they turn.
      const lead = t => Math.tanh(3 * Math.sin(t));
      // Which side of the pair each takes: whoever starts nearer that side (so they don't cross to get there).
      const h0 = Math.atan2(track(Math.PI / 2 + 0.01).y - track(Math.PI / 2 - 0.01).y, track(Math.PI / 2 + 0.01).x - track(Math.PI / 2 - 0.01).x);
      const robinRight = (ps[tw].x - ps[tm].x) * Math.sin(h0) - (ps[tw].y - ps[tm].y) * Math.cos(h0) >= 0 ? 1 : -1;
      const place = (t0, i, k) => s => {
        const t = t0 + span * s;
        if (k == null) return track(t);
        // Side by side a shoulder-width apart, the leader a little ahead; the lead changes as the pair turns at each end.
        const p = track(t), h = Math.atan2(track(t + 0.01).y - track(t - 0.01).y, track(t + 0.01).x - track(t - 0.01).x);
        const side = 0.22 * k * robinRight, ahead = 0.16 * lead(t) * k;
        return { x: p.x + Math.sin(h) * side + Math.cos(h) * ahead, y: p.y - Math.cos(h) * side + Math.sin(h) * ahead };
      };
      const units = [[W, 7 * Math.PI / 6, null], [M, -Math.PI / 6, null], [tw, Math.PI / 2, 1], [tm, Math.PI / 2, -1]];
      for (const [i, t0, k] of units) {
        // The pair face the way the pair is travelling, which turns smoothly round each end.
        // Everyone ends where the track does: the ends back at (or, after half, across from) their places, the pair
        // in the middle of the line, as they started in the tutorial's animation.
        const d = ps[i], path = place(t0, i, k), unit = place(t0, i, null), end = path(1);
        out[i] = u => {
          const s = trap(u, 0.1);
          let p = path(s);
          if (u < 0.12) { const q = mj(u / 0.12); p = { x: lerp(d.x, p.x, q), y: lerp(d.y, p.y, q) }; }
          if (u > 0.88) { const q = mj((u - 0.88) / 0.12); p = { x: lerp(p.x, end.x, q), y: lerp(p.y, end.y, q) }; }
          return { x: p.x, y: p.y, a: settle(d.a, heading(unit, s), u, 0.1) };
        };
      }
      return out;
    } },
    // Chevron (English, from the tutorial's animation): one pair of corners (first corners by default) cross
    // diagonally, passing by the named shoulder; the other pair cast round the outside of their own side into the
    // crossers' places, while the crossers back straight across the set into the casters' places. In a proper
    // set this progresses the couples.
    chevron: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, first = keys.indexOf(call.who === 'secondCorners' ? 'R1' : 'L1');
      const out = ps.map(d => () => d), side = call.side === 'L' ? -1 : 1, P = ctx.p;
      if (first < 0) return out;
      // The crossers are diagonally opposite (in a proper set, the named corners).
      const sideOf = i => Math.sign(ps[i].x - ctx.cx), diag = [0, 1, 2, 3].find(i => sideOf(i) !== sideOf(first) && Math.abs(ps[i].y - ps[first].y) > 0.3);
      if (diag == null) return out;
      const cross = [first, diag], cast = [0, 1, 2, 3].filter(i => !cross.includes(i));
      // Everyone starts facing across the set.
      const across = i => (ps[i].a != null ? ps[i].a : sideOf(i) > 0 ? Math.PI : 0);
      for (const i of cross) {
        const d = ps[i], X = ps[cross.find(j => j !== i)], head = angleTo(d, X);
        // Then back up across the set to the caster's place at this end (who started level with X).
        const back = ps[cast.find(j => Math.abs(ps[j].y - X.y) < 0.3)] || d, faceBack = angleTo(back, X);
        out[i] = u => {
          if (u < 0.45) { const s = mj(u / 0.45), b = side * P.passOffset * Math.sin(Math.PI * s);
            return { x: lerp(d.x, X.x, s) + Math.sin(head) * b, y: lerp(d.y, X.y, s) - Math.cos(head) * b, a: lerpAngle(across(i), head, mj(u / 0.12)) }; }
          const s = mj((u - 0.5) / 0.45);
          return { x: lerp(X.x, back.x, s), y: lerp(X.y, back.y, s), a: lerpAngle(head, faceBack, mj((u - 0.45) / 0.15)) };
        };
      }
      for (const i of cast) {
        const d = ps[i], T = ps[cross.find(j => Math.sign(ps[j].x - ctx.cx) === Math.sign(d.x - ctx.cx))] || d, outw = Math.sign(d.x - ctx.cx) || 1;
        const path = s => ({ x: lerp(d.x, T.x, s) + outw * 0.45 * Math.sin(Math.PI * s), y: lerp(d.y, T.y, s) });
        out[i] = u => { const s = mj(clamp01((u - 0.25) / 0.65)), p = path(s);
          return { ...p, a: lerpAngle(across(i), heading(path, Math.max(0.02, s)), mj((u - 0.25) / 0.15)) }; };
      }
      return out;
    } },
    // Double figure eight (English): both couples dance a full figure eight at once, out of step: one couple
    // crosses through the middle first while the other casts around the outside first (the same track backwards).
    // By default the twos cross and the ones cast; "1s cross" swaps them. Everyone ends at home.
    doubleFigureEight: { group: 'four', plan(ps, call, ctx) {
      const casters = call.castFirst || '1';
      // Everyone is moving, so the loops can be tight; the next hands-four's loops come toward these ones.
      return ps.map((d, i) => eightPath(ps, ctx.keys, i, ctx, call.turns === 0.5 ? 1 : 2, ctx.keys[i][1] === casters, 0.28));
    } },
    // Half open ladies chain (English): the robins pull by right in the middle and go on to the lark's place on the
    // far side, while each lark walks a small loop along his side (round the outside first), away from his place and back;
    // halfway round he takes the arriving robin's left hand and they turn half. Larks end home; robins end
    // diagonally across from where they started.
    openChain: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, mover = call.who === 'larks' ? 'L' : 'R', dir = mover === 'R' ? 1 : -1, P = ctx.p, C = centroid(ps);
      const out = ps.map(d => u => ({ ...d, a: d.a })), idx = [0, 1, 2, 3], movers = idx.filter(i => keys[i][0] === mover);
      if (movers.length !== 2) return out;
      for (const m of movers) {
        const other = movers.find(o => o !== m), side = Math.sign(ps[other].x - ctx.cx);
        const t = idx.find(i => keys[i][0] !== mover && Math.sign(ps[i].x - ctx.cx) === side);
        if (t == null) continue;
        const A = ps[t], B = ps[other], Ms = mid(A, B), r = dist(A, B) / 2, angA = angleTo(Ms, A), d = ps[m];
        // The lark's loop goes round the outside of the set first (as in the tutorial's animation), keeping the
        // middle clear for the robins; the turn carries on the same way round.
        const way = Math.sign(Math.cos(angA + Math.PI / 2)) === Math.sign(Ms.x - ctx.cx) ? 1 : -1;
        // The traveller's way in: a curve through the middle, passing the other traveller by the right.
        const head = angleTo(d, A), off = { x: Math.sin(head) * dir * P.passOffset, y: -Math.cos(head) * dir * P.passOffset };
        const bend = { x: 2 * (C.x + off.x) - (d.x + A.x) / 2, y: 2 * (C.y + off.y) - (d.y + A.y) / 2 };
        const along = s => ({ x: (1 - s) ** 2 * d.x + 2 * (1 - s) * s * bend.x + s * s * A.x, y: (1 - s) ** 2 * d.y + 2 * (1 - s) * s * bend.y + s * s * A.y });
        out[m] = u => {
          // Arriving, she turns to face the lark she'll turn with.
          if (u < 0.5) { const s = mj(u / 0.5), p = along(s), a = settle(d.a, heading(along, s), u / 0.5, 0.2);
            return { ...p, a: u < 0.38 ? a : lerpAngle(a, angA + Math.PI, mj((u - 0.38) / 0.12)) }; }
          const ang = angA + way * Math.PI * mj((u - 0.5) / 0.5), rt = tuckR(r, ang - angA, P);
          return { x: Ms.x + rt * Math.cos(ang), y: Ms.y + rt * Math.sin(ang), a: ang + Math.PI };
        };
        out[t] = u => {
          // He waits until the robins have passed each other in the middle, then sets off round his loop.
          const ang = angA + way * Math.PI * (mj(clamp01((Math.min(u, 0.5) - 0.15) / 0.35)) + (u > 0.5 ? mj((u - 0.5) / 0.5) : 0));
          const walk = settle(A.a, ang + way * Math.PI / 2, clamp01((u - 0.1) / 0.4), 0.3), rt = u > 0.5 ? tuckR(r, ang - angA, P) : r;
          return { x: Ms.x + rt * Math.cos(ang), y: Ms.y + rt * Math.sin(ang), a: u >= 0.5 ? ang + Math.PI : u < 0.38 ? walk : lerpAngle(walk, ang + Math.PI, mj((u - 0.38) / 0.12)) };
        };
      }
      return out;
    } },

    // Cast across (English, from the tutorial's animation): the leaders (robins by default), holding inside hands,
    // lead across between the two dancers opposite, part, and cast back round the outside of those dancers to home.
    castAcross: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, lead = call.who === 'larks' ? 'L' : 'R', out = ps.map(d => () => d);
      const leaders = [0, 1, 2, 3].filter(i => keys[i][0] === lead);
      // The two leaders start side by side on one side of the set (an English proper set); otherwise nobody moves.
      if (leaders.length !== 2 || Math.sign(ps[leaders[0]].x - ctx.cx) !== Math.sign(ps[leaders[1]].x - ctx.cx)) return out;
      const ym = (ps[leaders[0]].y + ps[leaders[1]].y) / 2, sL = Math.sign(ps[leaders[0]].x + ps[leaders[1]].x - 2 * ctx.cx) || 1;
      for (const i of leaders) {
        const d = ps[i], w = Math.max(0.4, Math.abs(d.x - ctx.cx)), hy = Math.max(0.3, Math.abs(d.y - ym)), sy = Math.sign(d.y - ym) || 1;
        const at = (t, v) => ({ x: ctx.cx + sL * t * w, y: ym + sy * v * hy });   // t: 1 own side, -1 far side; v: 1 own end
        // Hands joined, a shoulder-width apart, between the two opposite; the loop back stays inside their own hands-four.
        const path = spline([at(1, 1), at(0.5, 0.45), at(-1, 0.4), at(-1.7, 0.55), at(-1.6, 1.4), at(-0.5, 1.5), at(0.7, 1.3), at(1, 1)]);
        out[i] = u => { const s = trap(u, 0.15), p = path(s); return { ...p, a: settle(d.a, heading(path, s), u, 0.1) }; };
      }
      // The two they lead between step apart a little to let them through, then in toward each other to let them
      // cast round behind.
      for (const j of [0, 1, 2, 3].filter(j => keys[j][0] !== lead && Math.sign(ps[j].x - ctx.cx) !== sL)) {
        const d = ps[j], sy = Math.sign(d.y - ym) || 1;
        out[j] = u => ({ ...d, y: d.y + sy * (0.12 * bump(clamp01((u - 0.1) / 0.4)) - 0.22 * bump(clamp01((u - 0.45) / 0.45))) });
      }
      return out;
    } },
    // Hey for three on the side (English, from the tutorial's animation): one dancer (the first lark by default)
    // crosses into the middle of the other side and heys with the two there, then loops back home.
    heyThreeSide: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, out = ps.map(d => () => d), a = keys.indexOf(call.active || 'L1');
      if (a < 0) return out;
      const side = -Math.sign(ps[a].x - ctx.cx) || 1, two = [0, 1, 2, 3].filter(i => i !== a && Math.sign(ps[i].x - ctx.cx) === side);
      if (two.length !== 2) return out;
      const x = (ps[two[0]].x + ps[two[1]].x) / 2, virtual = ps.map((d, i) => (i === a ? { ...d, x, y: (ps[two[0]].y + ps[two[1]].y) / 2 } : d));
      const three = heyThreeOnSide(virtual, [a, ...two], side, call);
      for (const i of two) out[i] = three[i];
      // The crosser takes the first and last quarter to get across and back, easing into and out of the hey.
      const f = three[a], home = ps[a], p0 = f(0.25), p1 = f(0.75);
      out[a] = u => {
        if (u < 0.25) { const k = mj(u / 0.25), go = settle(home.a, angleTo(home, p0), u / 0.25, 0.3);
          return { x: lerp(home.x, p0.x, k), y: lerp(home.y, p0.y, k), a: u < 0.17 ? go : lerpAngle(go, p0.a, mj((u - 0.17) / 0.08)) }; }
        if (u > 0.75) { const k = mj((u - 0.75) / 0.25), back = angleTo(p1, home);
          return { x: lerp(p1.x, home.x, k), y: lerp(p1.y, home.y, k), a: lerpAngle(p1.a, back, mj((u - 0.75) / 0.08)) }; }
        return f(u);
      };
      return out;
    } },
    // Crossover mirror hey (English, from the tutorial's animation): in a three-couple set the first couple cross
    // over at the start, then each side heys for three, the two heys mirror images. The first couple end crossed.
    crossoverMirrorHey: { group: 'four', any: true, plan(ps, call, ctx) {
      const keys = ctx.keys, act = call.who === 'twos' ? '2' : call.who === 'threes' ? '3' : '1', out = ps.map(d => () => d);
      const crossed = ps.map((d, i) => (keys[i] && keys[i][1] === act ? { ...d, x: 2 * ctx.cx - d.x } : d));
      for (const sideSign of [-1, 1]) {
        const idx = ps.map((d, i) => i).filter(i => Math.sign(crossed[i].x - ctx.cx) === sideSign);
        if (idx.length !== 3) continue;
        const three = heyThreeOnSide(crossed, idx, sideSign, call);
        for (const i of idx) {
          if (keys[i][1] !== act) { out[i] = three[i]; continue; }
          // Crossing over, passing partner by the right in the middle, straight into the hey.
          const d = ps[i], f = three[i], head = angleTo(d, crossed[i]);
          out[i] = u => {
            if (u >= 0.15) return f(u);
            const p = f(0.15), k = mj(u / 0.15), b = 0.2 * Math.sin(Math.PI * k);
            return { x: lerp(d.x, p.x, k) + Math.sin(head) * b, y: lerp(d.y, p.y, k) - Math.cos(head) * b, a: settle(d.a, angleTo(d, p), u / 0.15, 0.4) };
          };
        }
      }
      return out;
    } },

    // Siding: walk forward toward the other, a little to your left (right siding) so right shoulders come
    // side by side in the middle, then fall back home, facing them throughout.
    siding: { group: 'pair', plan([p, q], call, ctx) {
      // When another pair sides across the same middle at the same time (corners), the four pass wider round it.
      const shared = ctx.gc && ctx.everyone && dist(mid(p, q), ctx.gc) < 0.3, c = mid(p, q), side = call.side === 'L' ? -1 : 1, w = shared ? 0.45 : 0.3;
      return [[p, q], [q, p]].map(([d, o]) => {
        // They meet level in the middle, each a step to their own left (right siding), shoulder to shoulder.
        const f = angleTo(d, o), t = { x: c.x - Math.sin(f) * side * w, y: c.y + Math.cos(f) * side * w };
        return u => { const s = bump(u); return { x: lerp(d.x, t.x, s), y: lerp(d.y, t.y, s), a: settle(d.a, f, u, 0.15) }; };
      });
    } },
    // Sharp (swirly) siding: cross to each other's places passing left shoulders while turning to keep facing
    // each other, then come back along the same track.
    // (As in the tutorial's animation: two narrow lanes, each dancer stepping to their right of the straight line.)
    sharpSiding: { group: 'pair', plan([p, q], call, ctx) {
      const lane = (d, o) => { const h = angleTo(d, o), w = 0.22; return s => { const k = Math.sqrt(Math.max(0, Math.sin(Math.PI * s)));
        return { x: lerp(d.x, o.x, s) + Math.sin(h) * w * k, y: lerp(d.y, o.y, s) - Math.cos(h) * w * k }; }; };
      const lp = lane(p, q), lq = lane(q, p);
      return [[lp, lq, p], [lq, lp, q]].map(([mine, theirs, d]) => u => {
        const s = mj(bump(u)), me = mine(s), them = theirs(s);
        return { ...me, a: settle(d.a, angleTo(me, them), u, 0.15) };
      });
    } },
    // Up a double and back: face up the hall (or down), four steps forward and four back.
    upDouble: { group: 'four', any: true, plan(ps, call, ctx) {
      const F = call.dir === 'down' ? -Math.PI / 2 : Math.PI / 2;
      // Back in place, they turn to acknowledge their partner across the set.
      return ps.map(d => { const across = d.x > ctx.cx ? Math.PI : 0;
        return u => { const s = 0.8 * bump(u); return { x: d.x + s * Math.cos(F), y: d.y + s * Math.sin(F), a: lerpAngle(settle(d.a, F, u, 0.15), across, mj((u - 0.85) / 0.15)) }; }; });
    } },
    // Fall back: facing the middle of the group, walk backward away from it (and stay there).
    fallBack: { group: 'four', any: true, plan(ps, call, ctx) {
      // Straight back out from the set, across it (not away from the middle of the group, which would crowd the
      // groups beside it); in a ring, back from its middle.
      const c = centroid(ps);
      return ps.map(d => { const f = ctx.sq ? angleTo(d, c) : d.x > ctx.cx ? Math.PI : 0;
        return u => { const s = call.back ? 0.6 * bump(u) : 0.5 * mj(u); return { x: d.x - s * Math.cos(f), y: d.y - s * Math.sin(f), a: settle(d.a, f, u, 0.15) }; }; });
    } },
    // Honour (bow and curtsey; also kiss and salute): face each other with a small dip toward them.
    honour: { group: 'pair', plan([p, q], call, ctx) {
      return [[p, q], [q, p]].map(([d, o]) => { const f = angleTo(d, o);
        return u => { const s = 0.06 * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: settle(d.a, f, u, 0.3) }; }; });
    } },
    // Clap: everyone stays where they are.
    clap: { group: 'four', any: true, plan: ps => ps.map(d => () => d) },
    // Hole in the wall cross: walk toward each other, sidle around each other (right shoulders) face to face,
    // and back away into the other's place.
    holeInWall: { group: 'pair', plan([p, q], call, ctx) {
      const c = mid(p, q), r0 = dist(p, q) / 2, rc = Math.min(r0, 0.3), dir = call.side === 'L' ? 1 : -1;
      return [p, q].map(d => { const a0 = angleTo(c, d);
        return u => { const ang = a0 + dir * Math.PI * mj((u - 0.3) / 0.4), r = u < 0.3 ? lerp(r0, rc, mj(u / 0.3)) : u > 0.7 ? lerp(rc, r0, mj((u - 0.7) / 0.3)) : rc;
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, ang + Math.PI, u, 0.15) }; }; });
    } },

    // ---------- Squares ----------
    // Forward and back: everyone (or the named couples) walks toward the middle of the group and backs out.
    forwardBack: { group: 'four', any: true, plan(ps, call, ctx) {
      // Only the larks or only the robins when named ("robins to the middle and back"); in a contra they go in
      // across the set rather than toward the middle of the group.
      const c = centroid(ps), only = call.who === 'larks' ? 'L' : call.who === 'robins' ? 'R' : null;
      return ps.map((d, i) => { if (only && (ctx.keys[i] || '')[0] !== only) return () => ({ ...d });
        const f = only && !ctx.sq ? (d.x > ctx.cx ? Math.PI : 0) : angleTo(d, c), step = only && !ctx.sq ? Math.max(0, Math.abs(d.x - ctx.cx) - 0.3) : Math.min(0.9, 0.35 * dist(d, c));
        return u => { const s = step * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: settle(d.a, f, u) }; }; });
    } },
    // The figures below are planned around the square's center (0, 0), with each dancer's key (L1..R4).
    // Promenade: partners side by side, lark on the inside, walk counter-clockwise around the square. They wheel
    // a quarter turn into the promenade at the start and wheel back to face in at the end. "Home" (the default)
    // is the lark's place; an amount goes that far and ends at the nearest place. Each lark promenades with the
    // robin beside him (after a corner swing, the corner), or his partner when two robins are as close.
    promenade: { group: 'four', square: true, plan(ps, call, ctx) {
      // In a contra "promenade" means promenading across the set.
      if (!ctx.sq) return FIGURES.promenadeAcross.plan(ps, call, ctx);
      // (`star`: a star promenade, the larks' left hands in the middle. `outside`: round behind the couples who stay.)
      const R = ctx.sq.R, Rt = call.star ? 0.78 : call.outside ? R + 0.7 : R, n = ctx.sq.n, h = ctx.p.neighborGap / 2, out = [], q = TAU / n, taken = new Set(), pairs = promenadePairs(ps, ctx, call.who), s1 = slotAngle(1, n);
      // Couples may stand between places (after a swing, say); they all keep the same spacing, so each is snapped
      // to its place by the same amount, and no two couples end in one place.
      const phis = pairs.map(([i, j]) => { const m = mid(ps[i], ps[j]); return Math.atan2(m.y, m.x); });
      const c = Math.atan2(...['sin', 'cos'].map(fn => phis.reduce((t, p) => t + Math[fn]((p - s1) * n), 0))) / n;
      for (const [pi, [i, j]] of pairs.entries()) {
        const key = ctx.keys[i];
        const L0 = ps[i], R0 = ps[j], m0 = mid(L0, R0), phi0 = phis[pi], r0 = Math.hypot(m0.x, m0.y), psi0 = angleTo(L0, R0);
        let travel;
        if (call.turns) travel = s1 + Math.round((phi0 - c - s1) / q) * q + Math.round((c + call.turns * TAU) / q) * q - phi0;
        else { travel = ((slotAngle(+key.slice(1), n) - phi0) % TAU + TAU) % TAU; if (travel < q / 2) travel += TAU; }
        const place = u => {
          const phi = phi0 + travel * trap(u, 0.25), r = lerp(lerp(r0, Rt, mj(u / 0.25)), R, mj((u - 0.78) / 0.22));
          const psi = phi + wrap(psi0 - phi0) * (1 - mj(u / 0.2)) + (Math.PI / 2) * mj((u - 0.8) / 0.2);
          // Side by side in the skating hold, close together, opening out to their places at the end.
          const hh = lerp(h, ctx.p.coupleTuck, mj(Math.min(u / 0.25, (1 - u) / 0.2, 1)));
          const m = { x: r * Math.cos(phi), y: r * Math.sin(phi) }, o = { x: hh * Math.cos(psi), y: hh * Math.sin(psi) };
          return { L: { x: m.x - o.x, y: m.y - o.y, a: psi + q }, R: { x: m.x + o.x, y: m.y + o.y, a: psi + q } };
        };
        const p0 = place(0);
        for (const [k, role, d] of [[i, 'L', L0], [j, 'R', R0]]) {
          const fix = { x: d.x - p0[role].x, y: d.y - p0[role].y };
          out[k] = u => { const p = place(u)[role], f = 1 - mj(u / 0.2);
            return { x: p.x + fix.x * f, y: p.y + fix.y * f, a: settle(d.a, p.a, u, 0.15) }; };
        }
      }
      return out;
    } },
    // Grand right and left: larks travel counter-clockwise and robins clockwise around the ring, starting
    // with partners by the right and weaving (inside, outside) past each one they meet. Half (the default)
    // meets partners on the far side; all the way brings them home.
    grandRL: { group: 'four', square: true, plan(ps, call, ctx) {
      // In a hands-four (a contra) it's rights and lefts round the four: half is two changes, all the way four.
      if (!ctx.sq) return FIGURES.squareThrough.plan(ps, { ...call, turns: Math.max(1, Math.round((call.turns || 0.5) * 4)) }, ctx);
      // Larks and robins alternate around the ring, `step` apart; each meets the next one every `step` of travel.
      const R = ctx.sq.R, n = ctx.sq.n, w = 0.3, step = Math.PI / n, base = slotAngle(1, n) + step / 2, span = (call.turns || 0.5) * TAU;
      return ps.map((d, i) => {
        const dir = ctx.keys[i][0] === 'L' ? 1 : -1, a0 = Math.atan2(d.y, d.x), spot = base + Math.round((a0 - base) / step) * step;
        // Larks pass the first person on the inside, robins on the outside.
        const path = s => { const trav = span * s, ang = spot + dir * trav, r = R - dir * w * Math.sin(n * trav); return { x: r * Math.cos(ang), y: r * Math.sin(ang) }; };
        return u => {
          const s = trap(u, 0.12), p = path(s), k = mj(u / 0.12);
          return { x: lerp(d.x, p.x, k), y: lerp(d.y, p.y, k), a: settle(d.a, heading(path, s), u, 0.12) };
        };
      });
    } },
    // Pass through to the next square (grid squares): the named couples walk forward through the middle,
    // passing right shoulders, into the same place in the next square. A couple with no square beyond them
    // stops in the opposite place of their own square and courtesy turns to face back in.
    nextSquare: { group: 'four', square: true, plan(ps, call, ctx) {
      const out = [], off = ctx.p.passOffset, R = ctx.sq.R;
      ctx.keys.forEach((key, i) => {
        const j = ctx.keys.indexOf('R' + key.slice(1));
        if (key[0] !== 'L' || j < 0) return;
        // Walk from the couple's place (wherever they actually start) toward and past the center.
        const home = slotPlaces({ cx: 0, cy: 0, n: ctx.sq.n, R }, +key.slice(1), ctx.p), m0 = home.mid;
        const dir = { x: -m0.x / R, y: -m0.y / R }, F = Math.atan2(dir.y, dir.x);
        const far = { x: m0.x + dir.x * ctx.sq.spacing, y: m0.y + dir.y * ctx.sq.spacing }, through = ctx.sq.hasSlot(far);
        const len = through ? ctx.sq.spacing : 2 * R, walk = through ? 1 : 0.7, M = { x: m0.x + dir.x * len, y: m0.y + dir.y * len };
        for (const [k, spot] of [[i, home.lark], [j, home.robin]]) {
          const d = ps[k], e = { x: spot.x + dir.x * len, y: spot.y + dir.y * len };
          out[k] = u => {
            // Keep right all the way, passing the couple across the square and then the one coming from the next square.
            const s = mj(u / walk), side = Math.max(off, ctx.p.bodyGap / 2 + 0.02) * mj(Math.min(1, s / 0.15, (1 - s) / 0.15));
            const p = { x: lerp(d.x, e.x, s) + dir.y * side, y: lerp(d.y, e.y, s) - dir.x * side };
            if (u <= walk) return { ...p, a: settle(d.a, F, u, 0.1) };
            const th = Math.PI * mj((u - walk) / (1 - walk)), vx = p.x - M.x, vy = p.y - M.y;
            return { x: M.x + vx * Math.cos(th) - vy * Math.sin(th), y: M.y + vx * Math.sin(th) + vy * Math.cos(th), a: F + th };
          };
        }
      });
      return out;
    } },
    // ---------- Squares: traditional figures (December 2026; sources in docs/REVIEW.md) ----------
    // Rip and snort: hands joined all round, the leading couple (couple 1 unless named) go down the middle and under an
    // arch made by the couple opposite, let go of each other, and go round the outside to home, the lark to the left and the
    // robin to the right, each drawing the line behind them through the arch. The couple who made the arch turn under it.
    ripSnort: { group: 'four', square: true, everyone: true, plan(ps, call, ctx) {
      if (!ctx.sq) return snortOfFour(ps, call, ctx);
      const R = ctx.sq.R, th = slotAngle(call.couple || 1) - Math.PI / 2, T = 16, out = ps.map(d => () => ({ ...d }));
      // Places as if the leading couple were couple 1, at the top facing down; `s` is 1 on the lark's side (their left).
      const at = (t, x, y) => [t / T, ...turned({ x, y }, th)], who = (role, k) => ctx.keys.indexOf(role + ((((call.couple || 1) - 1 + k) % 4) + 1));
      const chain = [[['L', 0], ['R', 3], ['L', 3]], [['R', 0], ['L', 1], ['R', 1]]];
      const track = [
        s => [at(1.6, 0.21 * s, R - 0.6), at(4.4, 0.21 * s, 0.5 - R), at(5.6, 0.24 * s, -R - 0.25), at(7.1, 0.95 * s, -R - 0.5), at(9, 1.8 * s, 0.1 - R), at(11.2, 2.2 * s, 0), at(13.4, 1.5 * s, R - 0.15), at(15.2, 0.5 * s, R)],
        s => [at(2.6, 0.95 * s, 0.75), at(4.2, 0.26 * s, 0.1), at(5.7, 0.21 * s, 0.5 - R), at(6.9, 0.24 * s, -R - 0.25), at(8.4, 0.95 * s, -R - 0.5), at(10.2, 1.85 * s, 0.15 - R), at(12, 2.0 * s, -0.35), at(14, R * s, 0.5)],
        s => [at(3.2, 1.3 * s, -0.05), at(5.2, 0.5 * s, -0.25), at(7, 0.21 * s, 0.5 - R), at(8.2, 0.24 * s, -R - 0.25), at(9.7, 0.95 * s, -R - 0.5), at(11.5, 1.75 * s, 0.25 - R), at(13.2, R * s, -0.5)],
      ];
      chain.forEach((line, n) => line.forEach(([role, k], j) => { const i = who(role, k); if (i >= 0) out[i] = route(ps[i], track[j](n ? -1 : 1), { end: faceMiddle }); }));
      for (const [role, s] of [['R', 1], ['L', -1]]) {
        const i = who(role, 2), d = ps[i]; if (i < 0) continue;
        const go = route(d, [at(2.5, 0.68 * s, -R), at(10, 0.68 * s, -R), at(13, 0.5 * s, -R)], { end: faceMiddle });
        out[i] = u => ({ ...go(u), a: th + Math.PI / 2 + s * TAU * mj((u * T - 9.6) / 3.8) });
        const f = out[i]; out[i] = u => { const p = f(u); return { ...p, a: settle(d.a, p.a, u, 0.1) }; };
      }
      return out;
    } },
    // Grand square: everyone walks the edges of a small square in their own corner of the set, three steps and a quarter turn
    // to each side: the heads go forward into the middle while the sides, facing their partners, back away. After 16 beats all
    // are home, and the second 16 (unless it's half) is the same track the other way.
    grandSquare: { group: 'four', square: true, everyone: true, plan(ps, call, ctx) {
      const R = ctx.sq.R, h = ctx.p.neighborGap / 2, legs = (call.turns || 1) >= 1 ? 8 : 4;
      return ps.map((d, i) => {
        const home = slotPlaces({ cx: 0, cy: 0, n: 4, R }, +ctx.keys[i].slice(1), ctx.p)[ctx.keys[i][0] === 'L' ? 'lark' : 'robin'];
        const sx = Math.sign(home.x), sy = Math.sign(home.y), side = +ctx.keys[i].slice(1) % 2 === 0, first = (call.first === 'sides') === side ? 0 : 2;
        const pts = [[h, R], [h, h], [R, h], [R, R]].map(([x, y]) => ({ x: x * sx, y: y * sy })), inY = -sy * Math.PI / 2, inX = sx > 0 ? Math.PI : 0;
        // (A head begins at the top of the square and a side at the bottom of theirs; whichever go first walk forward.)
        const s0 = side ? 2 : 0, way = first === 0 ? 1 : -1;
        const spot = k => pts[(((s0 + way * (side ? -1 : 1) * k) % 4) + 4) % 4];
        // Each stretch is walked facing across the set or along it, so that you always see your partner or your opposite.
        const stops = Array.from({ length: legs + 1 }, (_, k) => spot(k <= 4 ? k : 8 - k)), face = k => (Math.abs(stops[k].x - stops[k + 1].x) > 0.1 ? inX : inY);
        return u => {
          const v = Math.min(legs - 1e-9, u * legs), k = Math.floor(v), f = v - k, s = trap(clamp01(f / 0.86), 0.2), a = stops[k], b = stops[k + 1];
          const now = face(k), next = k + 1 < legs ? face(k + 1) : d.a == null ? now : Math.atan2(-home.y, -home.x) && (side ? inX : inY), w = 1 - mj(u * legs / 0.8);
          return { x: lerp(a.x, b.x, s) + (d.x - home.x) * w, y: lerp(a.y, b.y, s) + (d.y - home.y) * w, a: settle(d.a, lerpAngle(now, next, mj((f - 0.72) / 0.28)), u, 0.06) };
        };
      });
    } },
    // Four ladies chain: all four robins (larks) star by the right (left) in the middle, halfway to their opposites or three
    // quarters to the ones on their other side, and are courtesy turned there.
    grandChain: { group: 'four', square: true, everyone: true, plan(ps, call, ctx) {
      const mover = call.who === 'larks' ? 'L' : 'R', way = mover === 'R' ? -1 : 1, q = Math.round((call.turns || 0.5) * 4), R = ctx.sq.R, h = ctx.p.neighborGap / 2, out = [];
      ps.forEach((d, i) => {
        const role = ctx.keys[i][0], goes = role === mover, k = ((Math.round((Math.atan2(d.y, d.x) - slotAngle(1)) / (Math.PI / 2)) % 4) + 4) % 4 + 1, slot = goes ? (((k - 1 + way * q) % 4) + 4) % 4 + 1 : k;
        const phi = slotAngle(slot), M = { x: R * Math.cos(phi), y: R * Math.sin(phi) }, inn = phi + Math.PI;
        // The two turn once half round beside each other, close together, and open out at the end.
        const turn = u => { const s = trap(clamp01((u - 0.5) / 0.5), 0.3), o = phi + Math.PI / 2 * (role === 'R' ? 1 : -1) + way * Math.PI * (1 - s), r = lerp(h, ctx.p.coupleTuck, bump(clamp01((u - 0.32) / 0.68)) ** 0.5);
          return { x: M.x + r * Math.cos(o), y: M.y + r * Math.sin(o), a: inn + way * Math.PI * (1 - s) }; };
        const a0 = Math.atan2(d.y, d.x), r0 = Math.hypot(d.x, d.y), sweep = way * (((phi - a0) * way % TAU + TAU) % TAU);
        const star = u => { const s = trap(clamp01(u / 0.58), 0.25), ang = a0 + sweep * s, r = lerp(r0, 0.5, mj(u / 0.32)); return { x: r * Math.cos(ang), y: r * Math.sin(ang), a: ang + way * Math.PI / 2 }; };
        out[i] = u => {
          const t = turn(u);
          if (!goes) { const s = mj((u - 0.16) / 0.34); return { x: lerp(d.x, t.x, s), y: lerp(d.y, t.y, s), a: u < 0.5 ? lerpAngle(d.a == null ? inn : d.a, t.a, mj((u - 0.3) / 0.25)) : t.a }; }
          const g = star(u), s = mj((u - 0.32) / 0.3); return { x: lerp(g.x, t.x, s), y: lerp(g.y, t.y, s), a: settle(d.a, lerpAngle(g.a, t.a, s), u, 0.12) };
        };
      });
      return out;
    } },
    // Lead to the right (or left): the named couples go round the inside of the square to face the next couple. "On to the
    // next" goes on to the one after; "home" is back to their own place, facing in.
    leadOut: { group: 'four', square: true, everyone: true, plan(ps, call, ctx) {
      const R = ctx.sq.R, h = ctx.p.neighborGap / 2, inner = Math.max(0.4, R - ctx.p.partnerGap), out = ps.map(d => () => ({ ...d })), act = ctx.crew || [1, 3];
      for (const k of act) {
        const i = ctx.keys.indexOf('L' + k), j = ctx.keys.indexOf('R' + k); if (i < 0 || j < 0) continue;
        const m = mid(ps[i], ps[j]), r0 = Math.hypot(m.x, m.y), a0 = Math.atan2(m.y, m.x), away = r0 < R * 0.75, face0 = angleTo(ps[i], ps[j]) + Math.PI / 2;
        const near = Math.round((a0 - slotAngle(1)) / (Math.PI / 2)), step = call.side === 'L' ? -1 : 1;
        let to = call.home ? k - 1 : away ? near : k - 1;
        if (!call.home) do to += step; while (act.includes((((to % 4) + 4) % 4) + 1));
        const a1 = slotAngle(1) + to * Math.PI / 2, sweep = call.home ? wrap(a1 - a0) : step * ((((a1 - a0) * step + 0.5) % TAU + TAU) % TAU - 0.5), r1 = call.home ? R : inner, face1 = call.home ? a1 + Math.PI : a1;
        const far = Math.abs(sweep) > 2;
        const place = u => { const s = trap(u, 0.25), a = a0 + sweep * s, r = lerp(r0, r1, s) + (far ? 0.25 * bump(u) : 0), f = face0 + wrap(face1 - face0 - (far ? sweep : 0)) * s + (far ? sweep * s : 0);
          return { m: { x: r * Math.cos(a), y: r * Math.sin(a) }, f }; };
        for (const [n, side] of [[i, 1], [j, -1]]) {
          const d = ps[n], w0 = dist(ps[i], ps[j]) / 2;
          out[n] = u => { const { m: c, f } = place(u), w = lerp(w0, h, mj(u)) - 0.12 * bump(u); return { x: c.x - side * w * Math.sin(f), y: c.y + side * w * Math.cos(f), a: settle(d.a, f, u, 0.2) }; };
        }
      }
      return out;
    } },
    // ---------- One couple visits another (squares, and any hands-four facing) ----------
    // These are for the visiting couple (keys 1) and the couple they visit (keys 2), planned with the visitors on the +x side
    // facing them. Take a little peek: the visitors separate, look at each other behind the others, and come back.
    peek: { group: 'four', visit: true, plan(ps, call, ctx) {
      const v = visitSpots(ps, ctx), out = v.still();
      for (const [i, s] of v.act) out[i] = route(ps[i], [[0.24, 0.05, 1.05 * s], [0.44, -1.0, 0.8 * s], [0.54, -1.0, 0.8 * s], [0.76, 0.05, 1.05 * s], [0.97, v.g, v.h * s]], { end: Math.PI, look: [0.4, 0.6, u => -s * Math.PI / 2] });
      return out;
    } },
    // Round that couple and through that couple: the visitors separate, go round outside the others, meet behind them, take
    // near hands and come back between them. `through` first is the same track the other way (and so is the mountaineer loop,
    // hands joined all the way, the others turning under their arms at the end).
    roundCouple: { group: 'four', visit: true, plan(ps, call, ctx) {
      const v = visitSpots(ps, ctx), out = v.still(0.7), far = [[0.17, 0.05, 1.12], [0.36, -1.05, 0.85], [0.47, -1.15, 0.25], [0.6, -v.g, 0.21], [0.78, 0.1, 0.22]];
      for (const [i, s] of v.act) {
        const pts = call.through ? far.slice().reverse().map(([u, x, y]) => [0.97 - u, x, y * s]) : far.map(([u, x, y]) => [u, x, y * s]);
        out[i] = route(ps[i], [...pts, [0.97, v.g, v.h * s]], { end: Math.PI });
      }
      if (call.loop) for (const [i, s] of v.oth) { const f = out[i]; out[i] = u => { const p = f(u); return { ...p, a: p.a - s * TAU * mj((u - 0.5) / 0.35) }; }; }
      return out;
    } },
    // Lady round the lady (and the gent also; lady round the gent, and the gent don't go), and chase the rabbit: between the
    // couple and round one of them, first the robin leading round the robin, then round the lark: alone, or chased back.
    roundTwo: { group: 'four', visit: true, plan(ps, call, ctx) {
      const v = visitSpots(ps, ctx), out = v.still(0.62), [lead, tail] = [v.act.find(q => q[1] > 0), v.act.find(q => q[1] < 0)];
      if (!lead || !tail) return out;
      // Round the one at y = side * h: in through the middle, out behind them, and back along the outside to (x, y).
      const loop = (t0, side, own) => [[1.6, -0.05, 0.12 * side], [2.6, -v.g, 0.02 * side], [3.6, -1.08, 0.38 * side], [4.5, -0.95, 0.98 * side], [5.4, -0.25, 1.12 * side], [6.9, v.g, own]].map(([t, x, y]) => [(t0 + t) / 16, x, y]);
      const chase = !!call.chase, R = lead[0], L = tail[0], lag = 1.1;
      out[R] = route(ps[R], [...loop(0, -1, v.h), ...loop(chase ? 8 + lag : 8, 1, v.h)], { end: Math.PI });
      out[L] = route(ps[L], [...loop(lag, -1, -v.h), ...(chase ? loop(8, 1, -v.h) : [])], { end: Math.PI });
      return out;
    } },
    // Dive (duck) for the oyster: hands joined in a ring of four, the visitors duck a little way under the others' arch and
    // back out, and then the others duck under theirs.
    oyster: { group: 'four', visit: true, plan(ps, call, ctx) {
      const v = visitSpots(ps, ctx), out = [];
      for (const [i, s, a] of [...v.act.map(q => [...q, 1]), ...v.oth.map(q => [...q, -1])]) {
        const d = ps[i], f = a > 0 ? Math.PI : 0;
        out[i] = u => { const go = bump(clamp01(a > 0 ? u * 2 : u * 2 - 1)), arch = bump(clamp01(a > 0 ? u * 2 - 1 : u * 2)), k = mj(u / 0.12);
          return { x: lerp(d.x, a * v.g, k) - a * go * (v.g + 0.18) , y: lerp(d.y, s * v.h, k) + s * (0.12 * arch - 0.28 * go), a: settle(d.a, f, u, 0.12) }; };
      }
      return out;
    } },
    // Birdie in the cage: the visiting robin steps into the middle and the other three join hands and circle left round her;
    // then she hops out into the ring as the lark (the crow) hops in; and out he comes again.
    birdie: { group: 'four', visit: true, plan(ps, call, ctx) {
      const v = visitSpots(ps, ctx), out = [], q = Math.PI / 4, ring = 0.74;
      const bird = v.act.find(a => a[1] > 0), crow = v.act.find(a => a[1] < 0); if (!bird || !crow) return v.still();
      // Where each stands round the ring of four, then with one of them inside (the other three spread out evenly).
      const four = {}, one = {}, two = {};
      for (const [i, s] of v.act) four[i] = s * q; for (const [i, s] of v.oth) four[i] = Math.PI - s * q;
      const B = bird[0], C = crow[0], other = v.oth.map(o => o[0]), up = other.find(i => Math.sin(four[i]) > 0), dn = other.find(i => i !== up);
      Object.assign(one, { [B]: q, [C]: -q + Math.PI / 12, [up]: 3 * q - Math.PI / 6 + Math.PI / 12 - Math.PI / 12, [dn]: Math.PI + q });
      Object.assign(two, { [C]: -q, [B]: q - Math.PI / 12, [up]: 3 * q, [dn]: Math.PI + q + Math.PI / 6 });
      // (`in`: how far into the middle: 1 is right in.)
      const inB = u => mj(u / 0.1) - mj((u - 0.44) / 0.1), inC = u => mj((u - 0.5) / 0.1) - mj((u - 0.9) / 0.1), spin = u => -TAU * (trap(clamp01((u - 0.05) / 0.42), 0.2) + trap(clamp01((u - 0.53) / 0.42), 0.2));
      return ps.map((d, i) => {
        const inside = i === B ? inB : i === C ? inC : () => 0;
        return u => {
          const w1 = inB(u), w2 = inC(u), ang = lerp(lerp(four[i], one[i], w1), two[i], w2) + spin(u), k = inside(u), r = ring * (1 - k), S = mj(u / 0.1), E = mj((u - 0.93) / 0.07);
          const p = { x: r * Math.cos(ang), y: r * Math.sin(ang) }, home = { x: v.g * Math.sign(Math.cos(four[i])), y: v.h * Math.sign(Math.sin(four[i])) };
          // The one inside turns on the spot, the other way from the ring.
          const a = k > 0 ? lerpAngle(ang + Math.PI, 0, 0) + (i === B ? 2 : 2) * TAU * mj(clamp01((u - (i === B ? 0.08 : 0.56)) / 0.36)) : ang + Math.PI;
          return { x: lerp(lerp(d.x, p.x, S), home.x, E), y: lerp(lerp(d.y, p.y, S), home.y, E), a: settle(d.a, a, u, 0.1) };
        };
      });
    } },
    // Split the ring: the couple go down the middle and between the couple opposite, part, and go round the outside to home, the
    // lark to the left and the robin to the right. Both head couples at once pass right shoulders on the way, in the middle and again
    // outside.
    splitRing: { group: 'four', square: true, everyone: true, plan(ps, call, ctx) {
      const R = ctx.sq.R, act = ctx.crew || [1], two = act.length > 1, out = ps.map(d => () => ({ ...d }));
      ctx.keys.forEach((key, i) => {
        const k = +key.slice(1), d = ps[i];
        if (act.includes(k)) {
          const th = slotAngle(k) - Math.PI / 2, s = key[0] === 'L' ? 1 : -1, wide = two && s > 0 ? 0.42 : 0, pass = two ? 0.3 : 0;
          const pts = two ? [[0.2, s * 0.5 - 0.2, 0], [0.4, s * 0.45, 0.35 - R], [0.5, s * (1.1 + wide), -R - 0.05]] : [[0.18, s * 0.24, 0.2], [0.36, s * 0.21, -R], [0.44, s * 0.6, -R - 0.5]];
          out[i] = route(d, [...pts, [0.6, s * (R + 0.35 + wide), -R * 0.6], [0.74, s * (R + 0.7 + wide), 0.1], [0.88, s * (R + 0.1 + wide * 0.6), R * 0.85], [0.98, s * 0.5, R]].map(([u, x, y]) => [u, ...turned({ x, y }, th)]), { end: faceMiddle });
        } else if (!two && k === (act[0] + 1) % 4 + 1) {
          const t = { x: -Math.sin(slotAngle(k)), y: Math.cos(slotAngle(k)) }, o = (d.x * t.x + d.y * t.y) >= 0 ? 1 : -1;
          out[i] = u => { const g = 0.18 * (mj(u / 0.22) - mj((u - 0.45) / 0.25)) * o; return { ...d, x: d.x + t.x * g, y: d.y + t.y * g }; };
        }
      });
      return out;
    } },
    // Turn to face someone, where you stand.
    face: { group: 'pair', plan: ([p, q]) => [[p, q], [q, p]].map(([d, o]) => u => ({ ...d, a: settle(d.a, angleTo(d, o), u, 1) })) },
    // ---------- More English figures (December 2026; sources in docs/REVIEW.md) ----------
    // Lead out: each two side by side on their side of the set take near hands, turn their backs on it, walk out, turn toward
    // each other and lead back in.
    leadAway: { group: 'four', any: true, whole: true, plan(ps, call, ctx) {
      const far = Math.min(0.75, (ctx.p.lineSpacing - ctx.p.partnerGap) / 2 - ctx.p.bodyGap / 2 - 0.05);
      return ps.map((d, i) => {
        const sx = Math.sign(d.x - ctx.cx) || 1, mate = ps.filter((q, j) => j !== i && Math.sign(q.x - ctx.cx) === sx).sort((a, b) => dist(a, d) - dist(b, d))[0], o = mate && Math.abs(mate.y - d.y) > 0.05 ? Math.sign(mate.y - d.y) : 1;
        const outw = sx > 0 ? 0 : Math.PI, by = call.oneWay ? 1 : 0.5;
        // (Out and in again: they turn in toward the one beside them each time.)
        return u => { const s = far * (call.oneWay ? mj(u) : trap(clamp01((u - 0.06) / 0.4), 0.25) - trap(clamp01((u - 0.56) / 0.42), 0.25)), t1 = mj((u) / (0.16 * by * 2)), t2 = call.oneWay ? 0 : mj((u - 0.44) / 0.16);
          const start = d.a == null ? outw + Math.PI : d.a, inward = outw + Math.PI, turnOut = o * sx * Math.PI;
          // ("Lead back in" after leading out: turn in toward the one beside you, and lead to place.)
          if (call.inward) return { x: d.x + (ctx.cx + sx * ctx.p.partnerGap / 2 - d.x) * trap(clamp01((u - 0.15) / 0.85), 0.25), y: d.y, a: outw + wrap(start - outw) * (1 - mj(u / 0.1)) - turnOut * t1 };
          return { x: d.x + sx * s, y: d.y + o * 0.08 * bump(u), a: start + wrap(inward - start) * mj(u / 0.05) + turnOut * t1 - turnOut * t2 }; };
      });
    } },
    // Lead through and cast back: the named couple lead up (or down) through the middle between the other two, part, and cast
    // round them on the outside back to place.
    leadThrough: { group: 'four', plan(ps, call, ctx) {
      const act = call.who === 'twos' ? '2' : '1', mine = [0, 1, 2, 3].filter(i => ctx.keys[i][1] === act), theirs = [0, 1, 2, 3].filter(i => !mine.includes(i));
      const y0 = (ps[mine[0]].y + ps[mine[1]].y) / 2, y1 = (ps[theirs[0]].y + ps[theirs[1]].y) / 2, dir = Math.sign(y1 - y0) || 1, half = ctx.p.partnerGap / 2;
      return ps.map((d, i) => {
        const s = Math.sign(d.x - ctx.cx) || (ctx.keys[i][0] === 'L' ? -1 : 1), across = s > 0 ? Math.PI : 0, X = x => ctx.cx + s * x;
        if (!mine.includes(i)) return u => ({ x: d.x + s * (0.1 * bump(clamp01(u / 0.45)) - 0.12 * bump(clamp01((u - 0.4) / 0.5))), y: d.y, a: settle(d.a, across, u) });
        return route(d, [[0.17, X(0.23), y0 + dir * 0.25], [0.36, X(0.21), y1], [0.47, X(0.45), y1 + dir * 0.4], [0.58, X(half + 0.32), y1 + dir * 0.28], [0.7, X(half + 0.42), y1 - dir * 0.2], [0.95, X(half), y0]], { end: across });
      });
    } },
    // To the bottom: the named couple cast down the outside (or lead down the middle) past everyone below them to last place,
    // and the rest move up one.
    toBottom: { group: 'four', any: true, whole: true, plan(ps, call, ctx) {
      const n = ps.length / 2, ys = [...new Set(ps.map(d => +d.y.toFixed(1)))].sort((a, b) => b - a), top = Math.max(...ps.map(d => d.y)), bot = Math.min(...ps.map(d => d.y)), num = String(call.couple || 1), gap = ctx.p.neighborGap;
      const m = ps.filter((d, i) => ctx.keys[i][1] === num), y0 = m.length ? centroid(m).y : top;
      return ps.map((d, i) => {
        const s = Math.sign(d.x - ctx.cx) || (ctx.keys[i][0] === 'L' ? -1 : 1), across = s > 0 ? Math.PI : 0, half = ctx.p.partnerGap / 2;
        if (ctx.keys[i][1] !== num) { const up = d.y < y0 - 0.3 ? gap : 0; return u => { const k = trap(clamp01((u - (call.inside ? 0.3 : 0.12)) / 0.6), 0.3); return { x: d.x + (call.inside ? s * 0.14 * bump(clamp01((u - 0.1) / 0.8)) : 0), y: d.y + up * k, a: settle(d.a, across, u) }; }; }
        const X = x => ctx.cx + s * x;
        return call.inside ? route(d, [[0.22, X(0.21), y0 - 0.3], [0.68, X(0.21), bot + 0.12], [0.97, X(half), bot]], { end: across })
          : route(d, [[0.16, X(half + 0.42), y0 - 0.12], [0.74, X(half + 0.42), bot + 0.25], [0.97, X(half), bot]], { end: across });
      });
    } },
    // Circular hey in a longer set (or grand chain): the top couple face each other, the others up and down; everyone keeps going
    // round the set the way they face, passing right and left by turns. `turns` is how many they pass.
    circularHey: { group: 'four', any: true, whole: true, plan(ps, call, ctx) {
      const side = s => ps.map((d, i) => i).filter(i => Math.sign(ps[i].x - ctx.cx) === s).sort((i, j) => ps[j].y - ps[i].y), l = side(-1), r = side(1), ring = [...l.slice(0, 1), ...r, ...l.slice(1).reverse()], N = ring.length;
      if (l.length !== r.length) return ps.map(d => () => d);
      const changes = Math.max(1, Math.round(call.turns || N));
      const out = [];
      ring.forEach((i, k) => {
        const dir = k % 2 ? -1 : 1, spot = c => ps[ring[(((k + dir * c) % N) + N) % N]], d = ps[i];
        out[i] = u => {
          const v = Math.min(changes - 1e-9, u * changes), c = Math.floor(v), f = v - c, a = spot(c), b = spot(c + 1), s = f, h = angleTo(a, b), w = 0.24 * Math.sin(Math.PI * s) * (c % 2 ? -1 : 1);
          const ease = u * changes < 0.5 ? mj(u * changes) / Math.max(1e-6, u * changes) : 1, t = u * changes < 0.5 ? s * ease : s, prev = c ? angleTo(spot(c - 1), a) : h, next = c + 1 < changes ? angleTo(b, spot(c + 2)) : h;
          const x = lerp(a.x, b.x, t) - Math.sin(h) * w, y = lerp(a.y, b.y, t) + Math.cos(h) * w;
          return { x, y, a: settle(d.a, f < 0.5 ? h - wrap(h - prev) / 2 * (1 - mj(f / 0.35)) : h + wrap(next - h) / 2 * mj((f - 0.65) / 0.35), u, 0.4 / changes) };
        };
      });
      return out;
    } },
    // In a proper set, two couples promenade round each other: partners meet in the middle, and both couples go counter-clockwise,
    // lark on the inside. Half changes places. As a dance-round (`spin`) they go round the same way in a ballroom hold,
    // each couple turning clockwise as they go.
    coupleRound: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), out = [], sweep = TAU * (call.turns || 0.5);
      for (const [i, j] of whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 })) {
        const [l, r] = (ctx.keys[i] || 'L')[0] === 'L' ? [i, j] : [j, i], m = mid(ps[l], ps[r]), a0 = angleTo(c, m), r0 = dist(c, m), w0 = dist(ps[l], ps[r]) / 2, psi0 = angleTo(ps[l], ps[r]);
        // The line from lark to robin: at the start as they stand; on the way, robin on the outside; at the end opened out again.
        const inn = wrap(a0 - psi0), spins = Math.max(1, Math.round((call.turns || 0.5) * 3));
        const end = psi0 + (Math.abs(wrap(2 * psi0)) < 0.5 || Math.abs(Math.abs(wrap(2 * psi0))) < 0.5 ? 0 : sweep);
        const at = u => {
          const s = trap(u, 0.2), th = a0 + sweep * s, k0 = mj(u / 0.18), k1 = mj((u - 0.82) / 0.18), rr = lerp(lerp(r0, 0.72, k0), r0, k1), w = lerp(lerp(w0, call.spin ? 0.22 : 0.25, k0), w0, k1);
          const psi = call.spin ? psi0 - (TAU * spins) * trap(u, 0.15) : lerp(psi0 + inn * k0 + sweep * s * k0, end + Math.round((a0 + sweep - end) / TAU) * TAU, k1);
          const M = { x: c.x + rr * Math.cos(th), y: c.y + rr * Math.sin(th) };
          return { L: { x: M.x - w * Math.cos(psi), y: M.y - w * Math.sin(psi), a: call.spin ? psi : psi + Math.PI / 2 }, R: { x: M.x + w * Math.cos(psi), y: M.y + w * Math.sin(psi), a: call.spin ? psi + Math.PI : psi + Math.PI / 2 } };
        };
        for (const [n, role] of [[l, 'L'], [r, 'R']]) { const d = ps[n], across = d.x > ctx.cx ? Math.PI : 0;
          out[n] = u => { const p = at(u)[role]; return { ...p, a: settle(d.a, call.spin ? p.a : lerpAngle(p.a, end % TAU === 0 || true ? angleTo(at(1)[role], at(1)[role === 'L' ? 'R' : 'L']) : across, mj((u - 0.85) / 0.15)), u, 0.15) }; }; }
      }
      return out;
    } },
  };

