  // ---------- Hands ----------
  // Who holds whose hand during each figure (how a hold is written: holding.js). Figures not listed are danced without hands.
  const HOLDS = {
    ...byFigure(f => typeof f.hands === 'function' && f.hands),
    made: (ps, call, ctx) => madeHolds(ps, call, ctx),   // (see the moves people make)
  };

  // Where each dancer's hands are: shoulders 0.17 m either side, arms reach 0.6 m. A held hand meets its partner's
  // halfway between the two shoulders (stretched toward it if that's out of reach); a free hand hangs by the side.
  // A hold eases in and out over 0.4 beats. `poseOf(id)` gives each dancer's pose at time t.
  const SHOULDER = 0.17, REACH = 0.6;
  const FRAME_OUT = 0.3, BLADE = 0.1;   // a ballroom hold: how far out to the side the joined hands are, and how far round her back his other hand is
  const MIN_HOLD = 1;   // beats: the shortest a hand is held (taking hold and letting go included)
  // Holds where crossing an arm in front of or behind the body is part of the figure.
  const CROSSED_ON_PURPOSE = figuresThat(f => f.handsCross);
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
      const set = (id, h, target, other, turn) => {
        const hand = out[id][h], d = dist(hand.sh, target), r = Math.min(d, REACH), ux = d ? (target.x - hand.sh.x) / d : 0, uy = d ? (target.y - hand.sh.y) / d : 0;
        out[id][h] = { sh: hand.sh, x: lerp(hand.x, hand.sh.x + ux * r, ease), y: lerp(hand.y, hand.sh.y + uy * r, ease), held: ease > 0.5, reach: ease, with: other, stretch: d - REACH, to: target, ...(k.palm ? { palm: true } : {}), ...(turn ? { turn } : {}), ...(k.z ? { z: k.z } : {}) };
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
      set(k.a, ah, m, k.b, k.over ? -1 : 0); set(k.b, bh, m, k.a, k.over ? 1 : 0);   // (`turn`: 1 a palm facing up, -1 one resting on it, facing down)
    }
    return out;
  }

