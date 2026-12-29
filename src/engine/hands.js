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
  const FRAME_OUT = 0.42, BLADE = 0.1;   // a ballroom hold: how far out to the side the joined hands are, and how far round her back his other hand is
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
      const framed = !k.frame ? 0 : k.frameAt == null ? 1 : mj(clamp01((t - k.frameAt) / 1.5));   // (how far joined hands have become a swing's)
      const ease = mj(Math.min((t - k.t0) / 0.4, (k.t1 - t) / 0.4, 1)), pa = poseOf(k.a);
      // `reach` is how far the hand has gone out toward its hold (0 at the side, 1 there).
      const set = (id, h, target, other, turn) => {
        const hand = out[id][h], d = dist(hand.sh, target), r = Math.min(d, REACH), ux = d ? (target.x - hand.sh.x) / d : 0, uy = d ? (target.y - hand.sh.y) / d : 0;
        out[id][h] = { sh: hand.sh, x: lerp(hand.x, hand.sh.x + ux * r, ease), y: lerp(hand.y, hand.sh.y + uy * r, ease), held: ease > 0.5, reach: ease, with: other, stretch: d - REACH, to: target, ...(k.palm ? { palm: true } : {}), ...(turn ? { turn } : {}), ...(k.z ? { z: k.z } : {}), ...(k.high ? { high: true } : {}) };
        // (In a ballroom hold the arms bend at the elbow, which goes out, away from the other dancer.)
        if (framed) {
          const h2 = out[id][h], q = poseOf(other), dx = h2.x - h2.sh.x, dy = h2.y - h2.sh.y, l = Math.hypot(dx, dy) || 1, m = mid(h2.sh, h2), away = Math.sign((m.x - q.x) * -dy + (m.y - q.y) * dx) || 1;
          const by = away * ease * framed * Math.min(k.bh === 'back' ? 0.16 : 0.1, Math.sqrt(Math.max(0, 0.3 * 0.3 - l * l / 4)));
          h2.elbow = { x: m.x - dy / l * by, y: m.y + dx / l * by };
        }
      };
      if (k.center) {
        const c = centroid(k.center.map(poseOf)), ah = k.ah;
        set(k.a, ah, c, null);
        if (k.high) out[k.a][ah].level = k.center.filter(id => dist(poseOf(id), c) < 0.6);   // (whose hands it meets there, all at one height)
        continue;
      }
      const pb = poseOf(k.b), ah = k.ah === 'near' ? nearHand(pa, pb) : k.ah;
      // A hand on someone (the back, a shoulder): only the one reaching moves a hand.
      if (BODY_SPOTS.has(k.bh)) {
        const spot = k.bh === 'back' ? { x: pb.x - 0.1 * Math.cos(pb.a), y: pb.y - 0.1 * Math.sin(pb.a) } : shoulder(pb, k.bh === 'shoulderR' ? 'R' : 'L');
        if (k.frame && k.bh === 'back') { spot.x -= BLADE * Math.sin(pb.a); spot.y += BLADE * Math.cos(pb.a); }   // (her left shoulder blade: the side his arm comes round)
        // (Straight from a joined hand, in one sweep: `from` where that would be by now, and `go` how far it has got from there.)
        const go = k.after ? mj((t - k.t0) / k.sweep) : 1, was = go < 1 ? handGeometry([k.a, k.b], [{ ...k.after, t0: t - 9, t1: t + 9 }], poseOf, t)[k.a][ah] : null;
        set(k.a, ah, spot, k.b);
        if (was) { const h2 = out[k.a][ah], sh = h2.sh, d = dist(sh, spot), r = Math.min(d, REACH) / (d || 1); Object.assign(h2, { x: lerp(was.x, sh.x + (spot.x - sh.x) * r, go), y: lerp(was.y, sh.y + (spot.y - sh.y) * r, go), held: true, reach: 1, from: was, go }); if (h2.elbow) { const m = mid(sh, h2); h2.elbow = { x: lerp(m.x, h2.elbow.x, go), y: lerp(m.y, h2.elbow.y, go) }; } }
        out[k.a][ah].touch = true; if (k.frame) out[k.a][ah][k.bh === 'back' ? 'round' : 'reached'] = true;   // (`round`: the arm goes round them, not only the hand on them; `reached`: up to their shoulder)
        continue;
      }
      const bh = k.bh === 'near' ? nearHand(pb, pa) : k.bh, m = mid(out[k.a][ah].sh, out[k.b][bh].sh);
      // In a ballroom hold the joined hands are out to the side, to the lark's left and the robin's right.
      if (framed) {
        const sx = Math.sin(pb.a) - Math.sin(pa.a), sy = Math.cos(pa.a) - Math.cos(pb.a), sl = Math.hypot(sx, sy) || 1, px = -(pb.y - pa.y), py = pb.x - pa.x, pl = Math.hypot(px, py) || 1;
        const x = sx / sl + px / pl, y = sy / sl + py / pl, l = Math.hypot(x, y) || 1; m.x += x / l * FRAME_OUT * framed; m.y += y / l * FRAME_OUT * framed;
      }
      // Hands can't meet inside someone: side by side (a courtesy turn, a promenade) they join out in front.
      const fx = Math.cos(pa.a) + Math.cos(pb.a), fy = Math.sin(pa.a) + Math.sin(pb.a), fl = Math.hypot(fx, fy);
      for (let i = 0; i < 6 && fl > 0.5 && Math.min(dist(m, pa), dist(m, pb)) < 0.26; i++) { m.x += (fx / fl) * 0.05; m.y += (fy / fl) * 0.05; }
      set(k.a, ah, m, k.b, k.over ? -1 : 0); set(k.b, bh, m, k.a, k.over ? 1 : 0);   // (`turn`: 1 a palm facing up, -1 one resting on it, facing down)
    }
    return out;
  }

