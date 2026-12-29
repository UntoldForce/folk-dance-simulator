  // ---------- Hands ----------
  // Who holds whose hand during each figure (how a hold is written: holding.js). Figures not listed are danced without hands.
  const HOLDS = {
    ...byFigure(f => typeof f.hands === 'function' && f.hands),
    made: (ps, call, ctx) => madeHolds(ps, call, ctx),   // (see the moves people make)
    openChain: (ps, call, ctx) => {
      const mover = call.who === 'larks' ? 'L' : 'R', h = mover === 'R' ? 'R' : 'L', g = mover === 'R' ? 'L' : 'R', movers = ps.map((d, i) => i).filter(i => roleAt(ctx, i) === mover);
      if (movers.length !== 2) return [];
      const out = [hold(movers[0], h, movers[1], h, 0.18, 0.34)];
      for (const m of movers) {
        const other = movers.find(o => o !== m), t = ps.map((d, i) => i).find(i => roleAt(ctx, i) !== mover && Math.sign(ps[i].x - ctx.cx) === Math.sign(ps[other].x - ctx.cx));
        if (t != null) out.push(hold(m, g, t, g, 0.45, 1));
      }
      return out;
    },
    // Forward and back: a whole ring holds hands all round; couples (heads, sides) hold inside hands.
    forwardBack: (ps, call, ctx) => (ps.length > 4 ? ringHolds(ps, 0, 1) : partnerPairs(ctx).map(([l, r]) => hold(l, 'near', r, 'near'))),
    castAcross: (ps, call, ctx) => { const lead = call.who === 'larks' ? 'L' : 'R', two = ps.map((d, i) => i).filter(i => roleAt(ctx, i) === lead);
      return two.length === 2 ? [hold(two[0], 'near', two[1], 'near', 0.08, 0.4)] : []; },
    upDouble: (ps, call, ctx) => partnerPairs(ctx).map(([l, r]) => hold(l, 'near', r, 'near')),
    // Promenade: the skating hold, right hands and left hands joined.
    promenade: (ps, call, ctx) => !ctx.sq ? HOLDS.promenadeAcross(ps, call, ctx) : call.star ? promenadePairs(ps, ctx, call.who).flatMap(([l, r]) => [{ a: l, ah: 'L', center: true, u0: 0.2, u1: 0.8 }, hold(l, 'R', r, 'back', 0.2, 0.8), hold(r, 'L', l, 'back', 0.2, 0.8)]) : promenadePairs(ps, ctx, call.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]),
    ripSnort: (ps, call, ctx) => { if (!ctx.sq) { const [d, a] = snorters(ps, call, ctx), n = (i, j, u0 = 0, u1 = 1) => hold(i, 'near', j, 'near', u0, u1); return d.length < 2 || a.length < 2 ? [] : [n(d[0], d[1], 0, 0.3), n(d[0], a[0]), n(d[1], a[1]), n(a[0], a[1])]; }
      const i = (role, k) => ctx.keys.indexOf(role + ((((call.couple || 1) - 1 + k) % 4) + 1)), near = (a, b, u0 = 0, u1 = 1) => hold(a, 'near', b, 'near', u0, u1);
      const [L0, R0, L1, R1, L2, R2, L3, R3] = [0, 1, 2, 3].flatMap(k => [i('L', k), i('R', k)]);
      return [near(L0, R0, 0, 0.37), near(R0, L1, 0, 0.94), near(L1, R1, 0, 0.94), near(R1, L2, 0, 0.94), near(L2, R2, 0, 0.94), near(R2, L3, 0, 0.94), near(L3, R3, 0, 0.94), near(R3, L0, 0, 0.94)]; },
    grandChain: (ps, call, ctx) => { const mover = call.who === 'larks' ? 'L' : 'R', h = mover === 'R' ? 'R' : 'L', o = h === 'R' ? 'L' : 'R', fns = FIGURES.grandChain.plan(ps, call, ctx), of = r => ps.map((d, i) => i).filter(i => ctx.keys[i][0] === r);
      return of(mover).flatMap(i => { const j = nearestAt(fns, i, 1, j => ctx.keys[j][0] !== mover); return [{ a: i, ah: h, center: true, u0: 0.12, u1: 0.42 }, hold(j, o, i, o, 0.5, 1), hold(j, h, i, 'back', 0.5, 1)]; }); },
    leadOut: (ps, call, ctx) => (ctx.crew || [1, 3]).map(k => hold(ctx.keys.indexOf('L' + k), 'near', ctx.keys.indexOf('R' + k), 'near', 0, 1)),
    roundCouple: (ps, call, ctx) => { const v = visitSpots(ps, ctx), a = v.act.map(q => q[0]), o = v.oth.map(q => q[0]); if (a.length < 2 || o.length < 2) return [];
      return call.loop ? [hold(a[0], 'near', o[0], 'near', 0, 0.94), hold(a[1], 'near', o[1], 'near', 0, 0.94), hold(o[0], 'near', o[1], 'near', 0, 0.94), hold(a[0], 'near', a[1], 'near', 0, 0.42)]
        : call.through ? [hold(a[0], 'near', a[1], 'near', 0.05, 0.5)] : [hold(a[0], 'near', a[1], 'near', 0.45, 0.9)]; },
    oyster: ps => ringHolds(ps, 0, 1),
    birdie: (ps, call, ctx) => { const v = visitSpots(ps, ctx), B = (v.act.find(a => a[1] > 0) || [])[0], C = (v.act.find(a => a[1] < 0) || [])[0], [a, b] = v.oth.map(q => q[0]); if (B == null || C == null) return [];
      return [hold(a, 'near', b, 'near', 0.04, 0.98), ...[[C, 0.1, 0.48], [B, 0.55, 0.88]].flatMap(([m, u0, u1]) => [hold(m, 'near', a, 'near', u0, u1), hold(m, 'near', b, 'near', u0, u1)])]; },
    leadAway: (ps, call, ctx) => [-1, 1].flatMap(s => { const on = ps.map((d, i) => i).filter(i => (Math.sign(ps[i].x - ctx.cx) || 1) === s).sort((i, j) => ps[i].y - ps[j].y); return on.length < 2 ? [] : call.oneWay ? [hold(on[0], 'near', on[1], 'near', 0.2, 1)] : [hold(on[0], 'near', on[1], 'near', 0.12, 0.46), hold(on[0], 'near', on[1], 'near', 0.6, 0.97)]; }),
    leadThrough: (ps, call, ctx) => { const a = [0, 1, 2, 3].filter(i => ctx.keys[i][1] === (call.who === 'twos' ? '2' : '1')); return [hold(a[0], 'near', a[1], 'near', 0.12, 0.4)]; },
    toBottom: (ps, call, ctx) => { const a = ps.map((d, i) => i).filter(i => ctx.keys[i][1] === String(call.couple || 1)); return call.inside && a.length === 2 ? [hold(a[0], 'near', a[1], 'near', 0.12, 0.75)] : []; },
    coupleRound: (ps, call, ctx) => whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 }).flatMap(([i, j]) => { const [l, r] = (ctx.keys[i] || 'L')[0] === 'L' ? [i, j] : [j, i];
      return call.spin ? ballroom(l, r) : [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]; }),
    // Grand right and left: a hand with each person met, right then left, as they pass.
    grandRL: (ps, call, ctx) => {
      if (!ctx.sq) return HOLDS.squareThrough(ps, { ...call, turns: Math.max(1, Math.round((call.turns || 0.5) * 4)) }, ctx);
      const n = ctx.sq.n, step = Math.PI / n, span = (call.turns || 0.5) * TAU, out = [];
      ctx.keys.forEach((key, i) => {
        if (key[0] !== 'L') return;
        for (let m = 0; step / 2 + m * step <= span + 1e-9; m++) {
          const s = 0.12 + 0.76 * ((step / 2 + m * step) / span), j = ctx.keys.indexOf('R' + (((+key.slice(1) - 1 + m) % n) + 1)), h = m % 2 ? 'L' : 'R';
          if (j >= 0) out.push(hold(i, h, j, h, s - 0.05, s + 0.05));
        }
      });
      return out;
    },
  };

  // Where each dancer's hands are: shoulders 0.17 m either side, arms reach 0.6 m. A held hand meets its partner's
  // halfway between the two shoulders (stretched toward it if that's out of reach); a free hand hangs by the side.
  // A hold eases in and out over 0.4 beats. `poseOf(id)` gives each dancer's pose at time t.
  const SHOULDER = 0.17, REACH = 0.6;
  const FRAME_OUT = 0.3, BLADE = 0.1;   // a ballroom hold: how far out to the side the joined hands are, and how far round her back his other hand is
  const MIN_HOLD = 1;   // beats: the shortest a hand is held (taking hold and letting go included)
  // Holds where crossing an arm in front of or behind the body is part of the figure.
  const CROSSED_ON_PURPOSE = new Set(['promenade', ...Object.keys(byFigure(f => f.handsCross))]);
  function shoulder(p, h) { const s = h === 'R' ? 1 : -1; return { x: p.x + s * SHOULDER * Math.sin(p.a), y: p.y - s * SHOULDER * Math.cos(p.a) }; }
  function nearHand(p, q) { return dist(shoulder(p, 'R'), q) < dist(shoulder(p, 'L'), q) ? 'R' : 'L'; }
  function handGeometry(ids, holds, poseOf, t) {
    const out = {};
    for (const id of ids) {
      const p = poseOf(id);
      out[id] = {};
      for (const h of ['L', 'R']) { const sh = shoulder(p, h); out[id][h] = { sh, x: sh.x + 0.1 * Math.cos(p.a), y: sh.y + 0.1 * Math.sin(p.a), held: false }; }
    }
    for (const k of holds) {
      if (t < k.t0 || t > k.t1) continue;
      const ease = mj(Math.min((t - k.t0) / 0.4, (k.t1 - t) / 0.4, 1)), pa = poseOf(k.a);
      // `reach` is how far the hand has gone out toward its hold (0 at the side, 1 there).
      const set = (id, h, target, other) => {
        const hand = out[id][h], d = dist(hand.sh, target), r = Math.min(d, REACH), ux = d ? (target.x - hand.sh.x) / d : 0, uy = d ? (target.y - hand.sh.y) / d : 0;
        out[id][h] = { sh: hand.sh, x: lerp(hand.x, hand.sh.x + ux * r, ease), y: lerp(hand.y, hand.sh.y + uy * r, ease), held: ease > 0.5, reach: ease, with: other, stretch: d - REACH, to: target, ...(k.palm ? { palm: true } : {}), ...(k.z ? { z: k.z } : {}) };
        // (In a ballroom hold the arms are rounded, not poles: each elbow lifts out, away from the other dancer.)
        if (k.frame) {
          const h2 = out[id][h], q = poseOf(other), dx = h2.x - h2.sh.x, dy = h2.y - h2.sh.y, l = Math.hypot(dx, dy) || 1, m = mid(h2.sh, h2), away = Math.sign((m.x - q.x) * -dy + (m.y - q.y) * dx) || 1;
          const by = away * ease * Math.min(k.bh === 'back' ? 0.08 : 0.04, Math.sqrt(Math.max(0, 0.3 * 0.3 - l * l / 4)));
          h2.elbow = { x: m.x - dy / l * by, y: m.y + dx / l * by };
        }
      };
      if (k.center) {
        const c = centroid(k.center.map(poseOf)), ah = k.ah;
        set(k.a, ah, c, null);
        continue;
      }
      const pb = poseOf(k.b), ah = k.ah === 'near' ? nearHand(pa, pb) : k.ah;
      // A hand on someone (the back, a shoulder): only the one reaching moves a hand.
      if (BODY_SPOTS.has(k.bh)) {
        const spot = k.bh === 'back' ? { x: pb.x - 0.1 * Math.cos(pb.a), y: pb.y - 0.1 * Math.sin(pb.a) } : shoulder(pb, k.bh === 'shoulderR' ? 'R' : 'L');
        if (k.frame && k.bh === 'back') { spot.x -= BLADE * Math.sin(pb.a); spot.y += BLADE * Math.cos(pb.a); }   // (her left shoulder blade: the side his arm comes round)
        set(k.a, ah, spot, k.b); out[k.a][ah].touch = true;
        continue;
      }
      const bh = k.bh === 'near' ? nearHand(pb, pa) : k.bh, m = mid(out[k.a][ah].sh, out[k.b][bh].sh);
      // In a ballroom hold the joined hands are out to the side, to the lark's left and the robin's right.
      if (k.frame) {
        const sx = Math.sin(pb.a) - Math.sin(pa.a), sy = Math.cos(pa.a) - Math.cos(pb.a), sl = Math.hypot(sx, sy) || 1, px = -(pb.y - pa.y), py = pb.x - pa.x, pl = Math.hypot(px, py) || 1;
        const x = sx / sl + px / pl, y = sy / sl + py / pl, l = Math.hypot(x, y) || 1; m.x += x / l * FRAME_OUT; m.y += y / l * FRAME_OUT;
      }
      // Hands can't meet inside someone: side by side (a courtesy turn, a promenade) they join out in front.
      const fx = Math.cos(pa.a) + Math.cos(pb.a), fy = Math.sin(pa.a) + Math.sin(pb.a), fl = Math.hypot(fx, fy);
      for (let i = 0; i < 6 && fl > 0.5 && Math.min(dist(m, pa), dist(m, pb)) < 0.26; i++) { m.x += (fx / fl) * 0.05; m.y += (fy / fl) * 0.05; }
      set(k.a, ah, m, k.b); set(k.b, bh, m, k.a);
    }
    return out;
  }

