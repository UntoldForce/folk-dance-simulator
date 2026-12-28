  const FIGURES = {
    longLines: { group: 'four', any: true, plan(ps, call, ctx) {
      // (Never past the middle of the set: lines that start close in, say just out of a swing, step only as far as
      // leaves the two lines a body's width apart, rather than walking through each other.)
      // In a Sicilian circle the long lines are the two rings (Nicole): the inner ring faces out and the outer ring
      // faces in, hands joined all the way round, and they go forward toward each other and back. (In the hands-four's
      // own frame the rings run along x, so the two lines are apart in y.) "As couples forward and back" is
      // different: each couple goes toward the couple they face, along the ring.
      if (ctx.sicilian && !/\bas couples\b/i.test(call.text || '')) {
        const cy = centroid(ps).y;
        return ps.map(d => {
          const dir = Math.sign(cy - d.y) || 1, face = dir * Math.PI / 2, step = Math.max(0, Math.min(ctx.p.linesStep, Math.abs(d.y - cy) - ctx.p.bodyGap / 2));
          return u => ({ x: d.x, y: d.y + dir * step * march(u), a: settle(d.a, face, u) });
        });
      }
      return ps.map(d => {
        const dir = Math.sign(ctx.cx - d.x) || 1, face = dir > 0 ? 0 : Math.PI, step = Math.max(0, Math.min(ctx.p.linesStep, Math.abs(d.x - ctx.cx) - ctx.p.bodyGap / 2));
        return u => ({ x: d.x + dir * step * march(u), y: d.y, a: settle(d.a, face, u) });
      });
    } },

    // Short lines (Ryan: "the set, typically four people, join in a line"): the hands-four takes hands in a line
    // across the set, facing up or down the hall (as the call says, else the way they mostly face, else down), and
    // with "forward and back" goes a few steps that way and back.
    shortLines: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), F = shortLineFacing(ps, call), order = ps.map((d, i) => i).sort((i, j) => ps[j].x - ps[i].x), slot = {}, form = call.fb ? 0.3 : 1;
      order.forEach((i, k) => (slot[i] = ctx.cx + (1.5 - k) * 0.7));
      return ps.map((d, i) => u => { const s = mj(clamp01(u / form)), f = call.fb ? bump(clamp01((u - form) / (1 - form))) : 0;
        return { x: lerp(d.x, slot[i], s), y: lerp(d.y, c.y, s) + Math.sin(F) * ctx.p.linesStep * f, a: settle(d.a, F, u, 0.2) }; });
    } },

    allemande: { group: 'pair', plan([p, q], call, ctx) {
      const c = mid(p, q), r0 = dist(p, q) / 2, rh = Math.min(r0, ctx.p.allemandeGap / 2);
      const dir = handOf(call, p, q) === 'L' ? 1 : -1;            // left hand turns counter-clockwise seen from above
      const sweep = dir * call.turns * TAU;
      // A quarter or three quarters round ends across the line they started on, where others stand: from far
      // apart within a four (say robins on the diagonal), they finish at arm's length there rather than back out at that distance.
      const odd = Math.abs(((call.turns % 0.5) + 0.5) % 0.5 - 0.25) < 0.05, re = odd ? Math.max(rh, r0 - 0.8) : r0;
      // They face each other as they meet, then turn close together looking partly at each other.
      return [p, q].map(d => {
        const a0 = angleTo(c, d);
        return u => {
          const ang = a0 + sweep * trap(u, 0.25);
          const r = lerp(u > 0.5 ? re : r0, rh, u < 0.2 ? mj(u / 0.2) : u > 0.8 ? mj((1 - u) / 0.2) : 1);
          const toward = ang + Math.PI, turning = toward - dir * ctx.p.allemandeLook;
          const face = u < 0.2 ? lerpAngle(toward, turning, mj(u / 0.2)) : turning;
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, face, u) };
        };
      });
    } },

    balance: { group: 'pair', plan([p, q], call, ctx) {
      return [[p, q], [q, p]].map(([d, o]) => {
        const face = angleTo(d, o);
        return u => {
          const s = ctx.p.balanceStep * bump(u);
          return { x: d.x + s * Math.cos(face), y: d.y + s * Math.sin(face), a: settle(d.a, face, u, 0.25) };
        };
      });
    } },

    pullBy: { group: 'pair', plan([p, q], call, ctx) {
      const side = call.hand === 'L' ? -1 : 1;          // to pass right shoulders, each dancer veers left
      // Each passes through to the far side of the pair, ending at least a full place away
      // (dancers who start at arm's length, e.g. after box the gnat, travel on to their spots).
      const c = mid(p, q), rEnd = Math.max(dist(p, q) / 2, ctx.p.neighborGap / 2);
      return [[p, q], [q, p]].map(([d, o]) => {
        const head = angleTo(d, o), nx = -Math.sin(head), ny = Math.cos(head);
        const end = { x: c.x + rEnd * Math.cos(head), y: c.y + rEnd * Math.sin(head) };
        return u => {
          const s = mj(u), off = side * ctx.p.passOffset * Math.sin(Math.PI * s);
          return { x: lerp(d.x, end.x, s) + nx * off, y: lerp(d.y, end.y, s) + ny * off, a: settle(d.a, head, u, 0.3) };
        };
      });
    } },

    boxTheGnat: { group: 'pair', plan: (ps, call, ctx) => gnatPlan(ps, ctx, 1) },

    swing: { group: 'pair', plan([lark, robin], call, ctx) {
      const P = ctx.p, m0 = mid(lark, robin);
      // Unless told otherwise, a swing ends facing across into the set, robin on the lark's right, on the side the
      // couple is nearer (see swingSideOf; "partners swing on robin's side" says which).
      // (Both couples of a hands-four swinging at once finish on opposite sides: planOne settles which, `ctx.swingSide`.)
      const sso = swingSideOf(lark, robin, call, ctx), free = call.end == null && !call.places && !ctx.slot;
      let onRight = ctx.swingSide != null ? ctx.swingSide : sso.right;
      // (Dancers who know the dance finish a swing that could go either way on the side where the dance carries on:
      // compile tries the other side, `ctx.flipSide`, when the dance doesn't progress. `ctx.noteSure` hears how clear
      // the side was, so the least clear swings are tried first.)
      if (free && ctx.flipSide) onRight = !onRight;
      if (free && !call.onSide && ctx.noteSure) ctx.noteSure(sso.sure);
      const F = call.end != null ? call.end : (onRight ? Math.PI : 0);
      const half = P.partnerGap / 2, places = call.places;
      // Ending facing across, the couple drifts back to its side of the set while swinging.
      // With `places` (a couple waiting out at the end), they open out to those spots, facing each other.
      // In a square (`ctx.slot`) they finish in the lark's place.
      // Partners swinging from straight across a hands-four finish level with the other couple, facing them.
      const across = Math.abs(m0.x - ctx.cx) <= 0.1 && ctx.gc && ctx.everyone;
      // (Both couples of a hands-four swinging at once finish level with each other, facing across, as dancers do.)
      const level = across || (ctx.gc && ctx.everyone);
      // (Both pairs swinging to end facing up or down the hall finish as a line of four across the set, evenly spaced.)
      const line4 = call.end != null && ctx.gc && ctx.everyone && Math.abs(m0.x - ctx.cx) > 0.1;
      let m1 = places ? mid(places[0], places[1]) : ctx.slot ? ctx.slot : line4 ? { x: ctx.cx + (onRight ? 0.7 : -0.7), y: ctx.gc.y } : call.end != null ? m0 : { x: ctx.cx + (onRight ? half : -half), y: level ? ctx.gc.y : m0.y };
      // A pair swinging while the others stand (the ones swing) finishes where nobody stands: in the middle of the
      // set if their side is taken, facing the others.
      let Fend = F;
      if (!places && !ctx.slot && call.end == null && ctx.others && ctx.others.some(o => dist(o, m1) < P.neighborGap + P.bodyGap)) {
        m1 = { x: ctx.cx, y: m0.y }; Fend = ctx.gc && ctx.gc.y < m0.y ? -Math.PI / 2 : Math.PI / 2;
      }
      const a0 = angleTo(robin, lark), af = places ? angleTo(places[1], places[0]) : Fend + Math.PI / 2;  // lark ends on the left of the facing direction
      const sameSide = places && Math.sign(places[0].x - ctx.cx) === Math.sign(places[1].x - ctx.cx), Fin = places && places[0].x > ctx.cx ? Math.PI : 0;
      const rEnd = places ? dist(places[0], places[1]) / 2 : line4 ? 0.35 : Fend !== F ? P.bodyGap / 2 + 0.05 : P.neighborGap / 2;
      const faceEnd = places ? (sameSide ? [Fin, Fin] : [af + Math.PI, af]) : [Fend, Fend];
      const nominal = -(call.beats / P.swingBeatsPerTurn) * TAU; // swings turn clockwise
      const base = wrap(af - a0);
      // (The whole turns nearest the dancers' usual pace that end them where they should. When two choices are nearly
      // equally near, half a turn either side, as with Butter's neighbor swing, every pair takes the brisker one, so a
      // slightly different start doesn't leave one pair swinging a whole turn slower than everyone else.)
      const sweep = base - Math.round((base - nominal) / TAU + 0.1) * TAU;
      const r0 = dist(lark, robin) / 2;
      const radius = u => (u < 0.15 ? lerp(r0, P.swingRadius, mj(u / 0.15))
        : u > 0.85 ? lerp(P.swingRadius, rEnd, mj((u - 0.85) / 0.15)) : P.swingRadius);
      return [[lark, 0], [robin, Math.PI]].map(([d, off]) => u => {
        const ang = a0 + off + sweep * trap(u, 0.15), r = radius(u), m = { x: lerp(m0.x, m1.x, mj(u)), y: lerp(m0.y, m1.y, mj(u)) };
        // Face each other as they come together, then the hold: partner at the right front, right hip to right hip.
        const hold = u < 0.15 ? lerpAngle(ang + Math.PI, ang + Math.PI * 1.25, mj(u / 0.15)) : ang + Math.PI * 1.25;
        let a = settle(d.a, hold, u, 0.15);
        // Opening out of the hold: the turn still to make is reckoned from where the swing ends, not taken the short
        // way from wherever the spin has got to (which flips side as the couple turns, a sudden half turn).
        if (u > 0.85) a += wrap(faceEnd[off ? 1 : 0] - (a0 + off + sweep + Math.PI * 1.25)) * mj((u - 0.85) / 0.15);
        return { x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang), a };
      });
    } },

    circle: { group: 'four', any: true, plan(ps, call, ctx) {
      const dir = call.dir === 'R' ? 1 : -1;               // circle left travels clockwise seen from above
      // Take hands: the ring draws in until neighbors in it are ringGap apart; everyone faces the center.
      return ringPlan(ps, dir * call.turns * TAU, ctx.p.ringGap / (2 * Math.sin(Math.PI / ps.length)), ang => ang + Math.PI, ctx.p.ringOpen);
    } },
    // Single file promenade (Ryan): no hands, each walking behind the next, facing the way they go, to the left
    // (clockwise, like circle left) or right, the named number of places. Around the hands-four here; around the whole
    // set ("whole set single file") is planned where the dance is put together (see singleFileSet), as everyone takes part.
    // "Return": planned where the dance is put together, from the move before (each dancer's own path, backward).
    retrace: { group: 'four', any: true, keepsFacing: true, plan: ps => ps.map(d => () => ({ ...d })) },
    singleFile: { group: 'four', any: true, plan(ps, call, ctx) {
      const dir = call.dir === 'R' ? 1 : -1, r = (1.25 * ctx.p.ringGap) / (2 * Math.sin(Math.PI / ps.length));
      return ringPlan(ps, dir * call.turns * TAU, r, ang => ang + dir * Math.PI / 2, true);
    } },
    // ---------- Turns with one person ----------
    // Shoulder round (formerly "gypsy"): walk around each other without touching, looking at each other.
    shoulderRound: { group: 'pair', plan: (ps, call, ctx) => turnPair(ps, (call.side === 'L' ? 1 : -1) * call.turns * TAU, ctx.p.shoulderGap, 0, ctx.p) },
    armTurn: { group: 'pair', plan: (ps, call, ctx) => FIGURES.allemande.plan(ps, { ...call, hand: call.side }, ctx) },
    // Two-hand turn: both hands joined at arm's length, facing each other.
    twoHandTurn: { group: 'pair', plan: (ps, call, ctx) => turnPair(ps, (call.side === 'L' ? 1 : -1) * call.turns * TAU, ctx.p.handHold, 0, ctx.p) },

    // ---------- Trading places ----------
    passThrough: { group: 'pair', plan: (ps, call, ctx) => FIGURES.pullBy.plan(ps, { ...call, hand: call.side }, ctx) },
    trade: { group: 'pair', plan: (ps, call, ctx) => FIGURES.pullBy.plan(ps, { ...call, hand: call.side }, ctx) },
    cross: { group: 'pair', plan: (ps, call, ctx) => FIGURES.pullBy.plan(ps, { ...call, hand: call.side }, ctx) },
    // Swat the flea: the mirror image of box the gnat (left hands, around each other counter-clockwise).
    swatTheFlea: { group: 'pair', plan: (ps, call, ctx) => gnatPlan(ps, ctx, -1) },
    // California twirl: side by side, lark's right hand in robin's left. The robin turns left under the arch
    // on a tight path while the lark walks around in front of her turning right; they end traded, facing back.
    californiaTwirl: { group: 'pair', plan([lark, robin], call, ctx) {
      const c = mid(lark, robin), F = facingOf(lark, robin, ctx);
      return [[lark, -1, ctx.p.twirlLarkRadius], [robin, 1, ctx.p.twirlRobinRadius]].map(([d, turn, rIn]) => {
        const a0 = angleTo(c, d), r0 = dist(c, d);
        return u => {
          // The lark's loop out in front is kept shallow, clear of the couple across the set.
          const s = mj(u), r = lerp(r0, rIn, Math.sin(Math.PI * s)), at = ovalAt(c, a0, r, (ctx.p.partnerGap - ctx.p.bodyGap) / 2 - 0.05, -Math.PI * s);
          return { x: at.x, y: at.y, a: settle(d.a, F, u, 0.15) + turn * Math.PI * mj((u - 0.1) / 0.9) };
        };
      });
    } },
    // Star through: facing each other, lark's right in robin's left; robin goes under the arch.
    // The lark turns a quarter to the right, the robin a quarter to the left; they end side by side.
    starThrough: { group: 'pair', plan([lark, robin], call, ctx) {
      const c = mid(lark, robin), toward = angleTo(lark, robin), F = toward - Math.PI / 2, h = ctx.p.neighborGap / 2;
      const left = { x: Math.cos(F + Math.PI / 2), y: Math.sin(F + Math.PI / 2) };
      // They change sides as they turn: the robin turns under the arch, the lark passes behind her (CALLERLAB).
      const bow = ctx.p.bodyGap * 0.65, fx = Math.cos(F), fy = Math.sin(F);
      return [[lark, { x: c.x + left.x * h, y: c.y + left.y * h }, toward, -1, -bow], [robin, { x: c.x - left.x * h, y: c.y - left.y * h }, toward + Math.PI, 1, bow]]
        .map(([d, e, face, turn, off]) => u => {
          const s = mj(u), b = off * Math.sin(Math.PI * s);
          return { x: lerp(d.x, e.x, s) + fx * b, y: lerp(d.y, e.y, s) + fy * b, a: settle(d.a, face, u, 0.15) + turn * (Math.PI / 2) * mj((u - 0.15) / 0.85) };
        });
    } },
    // Roll away with a half sashay: side by side; the robin rolls across in front of the lark, turning a full
    // circle without turning her back on him, while he sidesteps behind into her place.
    // (The larks roll the robins across in front of them, unless the robins are rolling the larks.)
    // A roll away "to new lark" (Winter Slide: "robins roll away partners right to left to new lark"): the roller stays
    // and rolls their partner across in front of them, on past to the far side, where the roller has someone new beside
    // them (the one rolled to them from the next couple along).
    rollAway: { group: 'pair', plan: ([lark, robin], call, ctx) => call.onward ? rollOnPlan(call.roller === 'robins' ? robin : lark, call.roller === 'robins' ? lark : robin, ctx, call.roller === 'robins')
      : call.roller === 'robins' ? sashayPlan(robin, lark, ctx, true).reverse() : sashayPlan(lark, robin, ctx, true) },
    halfSashay: { group: 'pair', plan: ([lark, robin], call, ctx) => sashayPlan(lark, robin, ctx, false) },

    // ---------- Going out and coming back ----------
    // Do-si-do: pass right shoulders, back to back, fall back to place, always facing the same way.
    dosido: { group: 'pair', plan: (ps, call, ctx) => dosidoPlan(ps, -1, call.turns, ctx) },
    seesaw: { group: 'pair', plan: (ps, call, ctx) => dosidoPlan(ps, 1, call.turns, ctx) },
    // Mad robin: the pair beside each other travel an oval around each other while both keep facing across.
    madRobin: { group: 'pair', plan([p, q], call, ctx) {
      // (The one named "in front" passes nearer the middle of the set at the quarter turn: that picks the direction.)
      const c = mid(p, q), r0 = dist(p, q) / 2, keys = ctx.keys || [], turns = call.turns || 1;
      let dir = call.side === 'L' ? 1 : -1;
      const fi = call.side ? -1 : call.front ? keys.findIndex(k => k && (/[12]/.test(call.front) ? k[1] === call.front : k[0] === call.front)) : -1;
      if (fi >= 0) { const d = [p, q][fi], a0 = angleTo(c, d), xAt = s => c.x + r0 * Math.cos(a0 + s * Math.PI / 2);
        dir = Math.abs(xAt(1) - ctx.cx) < Math.abs(xAt(-1) - ctx.cx) ? 1 : -1; }
      const sweep = dir * TAU * turns;
      return [p, q].map(d => {
        const a0 = angleTo(c, d), face = d.x > ctx.cx ? Math.PI : 0;
        return u => { const ang = a0 + sweep * trap(u, 0.2), r = r0 * (1 - 0.25 * Math.sin(Math.PI * u));
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, face, u) }; };
      });
    } },
    // Set: facing each other, step right then left in place.
    set: { group: 'pair', plan([p, q], call, ctx) {
      return [[p, q], [q, p]].map(([d, o]) => {
        const face = angleTo(d, o), rx = Math.sin(face), ry = -Math.cos(face);
        // ("Set forward", or advancing: a little nearer with each step, to be followed by turning single back to place.)
        const go = call.advance ? Math.min(0.35, Math.max(0, dist(d, o) / 2 - 0.25)) : 0;
        return u => { const s = ctx.p.balanceStep * (u < 0.5 ? bump(u * 2) : -bump(u * 2 - 1)), f = go * (mj(u * 2) + mj(u * 2 - 1)) / 2;
          return { x: d.x + rx * s + f * Math.cos(face), y: d.y + ry * s + f * Math.sin(face), a: settle(d.a, face, u, 0.25) }; };
      });
    } },
    // Turn single: each dancer loops around a small circle in place, turning all the way round.
    // Turn single: walk forward round a small circle (about 0.4 m across) off to one side, turning all the way
    // round: right turns clockwise, left counter-clockwise (the tutorial's animation). "Up" or "down" starts the
    // turn toward that end of the hall; cloverleaf has everyone turn away from the middle of the set (the top
    // couple up, the bottom couple down), tracing a four-leaf clover.
    turnSingle: { group: 'four', any: true, plan(ps, call, ctx) {
      const c = centroid(ps);
      return ps.map(d => {
        const toward = call.cloverleaf ? Math.sign(d.y - c.y) || 1 : call.toward === 'up' ? 1 : call.toward === 'down' ? -1 : 0;
        // Turning up or down the set, the circle is kept small: the next couple may be turning toward them.
        const f = d.a == null ? (d.x > ctx.cx ? Math.PI : 0) : d.a, r = toward ? 0.13 : 0.2;
        // The circle lies on the side the dancer turns toward (left for counter-clockwise).
        const spin = toward ? (Math.sin(f + Math.PI / 2) * toward > 0 ? 1 : -1) : call.side === 'L' ? 1 : -1;
        const cx = d.x + r * Math.cos(f + spin * Math.PI / 2), cy = d.y + r * Math.sin(f + spin * Math.PI / 2), a0 = f - spin * Math.PI / 2;
        // ("Turn single back to place", after setting forward: out to their own side of the set as they turn.)
        const back = call.back && !ctx.sq ? ctx.cx + (Math.sign(d.x - ctx.cx) || 1) * ctx.p.partnerGap / 2 - d.x : 0;
        return u => { const th = spin * TAU * mj(u), ang = a0 + th;
          return { x: cx + r * Math.cos(ang) + back * mj(u), y: cy + r * Math.sin(ang), a: f + th }; };
      });
    } },
    // Balance the wave: each steps forward and back the way they face (direction of a wave balance varies).
    balanceWave: { group: 'four', any: true, keepsFacing: true, plan(ps, call, ctx) {
      // (Anyone not in the wave, like dancers on the sides of a long wave down the middle, waits where they are.)
      const inWave = new Set(waveNeighbours(ps.map(d => ({ ...d, a: d.a == null ? 0 : d.a }))).flat()), middle = middleLine(ps, ctx.cx, ctx.p).length > 0;
      return ps.map((d, i) => { const f = d.a == null ? 0 : d.a;
        if (middle && !inWave.has(i)) return () => ({ ...d });
        return u => { const s = ctx.p.balanceStep * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: f }; }; });
    } },
    // Balance the ring: hands in a ring, step in toward the center and back.
    balanceRing: { group: 'four', any: true, plan(ps, call, ctx) {
      const c = centroid(ps);
      return ps.map(d => { const f = angleTo(d, c);
        return u => { const s = 0.2 * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: settle(d.a, f, u, 0.25) }; }; });
    } },

    // ---------- Hands-four rotations ----------
    // Star: named hand in the middle, walk forward around. A right-hand star turns clockwise.
    star: { group: 'four', any: true, plan(ps, call, ctx) {
      const spin = call.side === 'L' ? 1 : -1;
      return ringPlan(ps, spin * call.turns * TAU, ctx.p.starRadius, ang => ang + spin * Math.PI / 2);
    } },
    // Facing star (Ryan): a star where the dancers face each other in pairs, neighbors (or partners). One role walks
    // forward round the star, the other backs up facing them, so the two roles use different hands in the middle
    // (turning clockwise, the forward role's right, the backing role's left), and each holds their free hand with
    // the dancer they face. It goes round like any star; `side` is the way it turns (R clockwise, L counter-clockwise)
    // and `who` the role walking forward.
    facingStar: { group: 'four', plan(ps, call, ctx) {
      const { spin, pairs } = facingStarSetup(ps, call, ctx), c = centroid(ps);
      // Round the star like any star, everyone the same distance from the middle; each facing pair draws closer
      // together round the ring (60 degrees apart instead of 90) and they look straight at each other. They spread
      // back out evenly as the star ends.
      const base = ringPlan(ps, spin * call.turns * TAU, ctx.p.starRadius, ang => ang + spin * Math.PI / 2, false, true), out = base.slice();
      const close = (Math.PI / 2 - Math.PI / 3) / 2, turn = (q, th) => { const dx = q.x - c.x, dy = q.y - c.y; return { x: c.x + dx * Math.cos(th) - dy * Math.sin(th), y: c.y + dx * Math.sin(th) + dy * Math.cos(th) }; };
      for (const [i, j] of pairs) {
        const at = u => { const w = mj(u / 0.2) - mj((u - 0.8) / 0.2), P = turn(base[i](u), spin * close * w), Q = turn(base[j](u), -spin * close * w); return [P, Q]; };
        out[i] = u => { const [P, Q] = at(u); return { ...P, a: settle(ps[i].a, angleTo(P, Q), u) }; };
        out[j] = u => { const [P, Q] = at(u); return { ...Q, a: settle(ps[j].a, angleTo(Q, P), u) }; };
      }
      return out;
    } },
    // Petronella turn: from a ring, everyone moves one place to their right (counter-clockwise around the ring)
    // while spinning clockwise three-quarters, so they face in again.
    petronella: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps);
      return ps.map(d => {
        const a0 = angleTo(c, d), r = dist(c, d), f0 = a0 + Math.PI;
        const dir = call.left ? -1 : 1;
        return u => { const s = mj(u), ang = a0 + dir * (Math.PI / 2) * s;
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, f0, u, 0.15) - dir * 1.5 * Math.PI * mj((u - 0.1) / 0.9) }; };
      });
    } },
    // Poussette: couples hold two hands and orbit each other, never turning; one walks forward, one backs up.
    poussette: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), pairs = whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 });
      let dir = call.side === 'L' ? 1 : -1;
      // Who pulls whom back, and then which way: each couple first moves the way the puller walks backward, then to
      // the puller's left (or right); that says which way round they go (unless the card says clockwise or not).
      if (call.pull && !call.sideSaid) {
        let s = 0;
        for (const [i, j] of pairs) {
          const [a, b] = (ctx.keys[i] || '')[0] === call.pull ? [i, j] : [j, i], m = mid(ps[i], ps[j]), r = { x: m.x - c.x, y: m.y - c.y };
          const back = { x: ps[a].x - ps[b].x, y: ps[a].y - ps[b].y }, side = call.pullTo === 'R' ? -1 : 1;
          const lft = { x: back.y * side, y: -back.x * side };   // (the puller faces the one pulled, -back; their left is that turned a quarter counter-clockwise)
          const cross = v => r.x * v.y - r.y * v.x;
          s += Math.sign(cross(back)) * 2 + Math.sign(cross(lft));
        }
        if (s) dir = Math.sign(s);
      }
      const sweep = dir * call.turns * TAU, out = [];
      for (const [i, j] of pairs) {
        const m = mid(ps[i], ps[j]), a0 = angleTo(c, m), r0 = dist(c, m), h0 = dist(ps[i], ps[j]) / 2, h1 = Math.min(h0, ctx.p.handHold / 2);
        // Partners close to arm's length, and the couples go round each other wide enough to pass clear.
        const r1 = Math.max(r0, h1 + ctx.p.bodyGap / 2 + 0.05);
        for (const k of [i, j]) {
          const d = ps[k], off = { x: d.x - m.x, y: d.y - m.y }, face = angleTo(d, ps[k === i ? j : i]);
          // A draw poussette also turns each couple half round as they go, so they end on the other side.
          out[k] = u => { const ang = a0 + sweep * trap(u, 0.25), spin = call.draw ? Math.sign(sweep) * Math.PI * mj(u) : 0, w = Math.sin(Math.PI * clamp01(u)) ** 0.5;
            const q = h0 ? lerp(h0, h1, w) / h0 : 1, r = lerp(r0, r1, w);
            const ox = q * (off.x * Math.cos(spin) - off.y * Math.sin(spin)), oy = q * (off.x * Math.sin(spin) + off.y * Math.cos(spin));
            return { x: c.x + r * Math.cos(ang) + ox, y: c.y + r * Math.sin(ang) + oy, a: settle(d.a, face, u) + spin }; };
        }
      }
      return out;
    } },
    // Couples do-si-do ("as couples do si do", Nicole): each couple, side by side with inside hands joined, dances a
    // do-si-do around the other couple as one: forward passing right shoulders, across back to back, and backing
    // home passing left shoulders, both couples facing the same way throughout. Like a poussette, the couples go
    // round each other, far enough out to pass clear; partners keep side by side.
    coupleDosido: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), pairs = whoSets(call.who === 'neighbors' ? 'neighbors' : 'partners', { L1: 0, R1: 1, L2: 2, R2: 3 }), out = [];
      const mids = pairs.map(([i, j]) => mid(ps[i], ps[j])), sweep = -(call.turns || 1) * TAU;
      pairs.forEach(([i, j], n) => {
        const m = mids[n], other = mids[1 - n] || c, F = angleTo(m, other), a0 = angleTo(c, m), r0 = dist(c, m);
        const h0 = dist(ps[i], ps[j]) / 2, h1 = Math.min(h0, ctx.p.handHold / 2), r1 = Math.max(r0, h1 + ctx.p.bodyGap / 2 + 0.08);
        for (const k of [i, j]) {
          const off = { x: ps[k].x - m.x, y: ps[k].y - m.y };
          out[k] = u => { const ang = a0 + sweep * trap(u, 0.15), w = Math.sin(Math.PI * clamp01(u)) ** 0.5, q = h0 ? lerp(h0, h1, w) / h0 : 1, r = lerp(r0, r1, w);
            return { x: c.x + r * Math.cos(ang) + q * off.x, y: c.y + r * Math.sin(ang) + q * off.y, a: settle(ps[k].a, F, u, 0.2) }; };
        }
      });
      return out;
    } },
    // Star promenade (and weathervane): two couples, arms around each other, larks' left hands in the middle;
    // the whole group turns counter-clockwise together.
    // (Nicole, from a caller's definition: "A four-person figure, done in a two-faced line orientation. Couples are in
    // a modified promenade hold, where their nearest arm is on each other's back. One person from each couple has hands
    // in the center in an allemande hold. The whole contraption rotates forward.") Partners close side by side, facing
    // the way they go; the named role (larks unless the card or the allemande before says robins) in the middle with
    // the named hand (larks left, robins right), turning that way: left hands counter-clockwise, right clockwise.
    starPromenade: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), { role, hand } = starPromenadeWho(call), dir = hand === 'R' ? -1 : 1, sweep = dir * call.turns * TAU;
      const keys = ctx.keys || [], rIn = ctx.p.coupleTuck, rOut = rIn + 2 * ctx.p.coupleTuck, out = [], mates = starPromenadeMates(ps, call, ctx);   // (partners as close as in a courtesy turn)
      const coupleOf = i => (mates[i] >= 0 ? mid(ps[i], ps[mates[i]]) : ps[i]);
      ps.forEach((d, i) => {
        const k = keys[i] || '', inner = k[0] === role, aC = angleTo(c, coupleOf(i)), r1 = inner ? rIn : rOut, r0 = dist(c, d), a0 = angleTo(c, d);
        out[i] = u => { const s = mj(clamp01(u / 0.2)), ang = lerp(a0, a0 + wrap(aC - a0), s) + sweep * trap(u, 0.2), r = lerp(r0, r1, s);
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, ang + dir * Math.PI / 2, u) }; };
      });
      return out;
    } },

    // ---------- Couple turns ----------
    // Courtesy turn: side by side, the couple turns counter-clockwise around the point between them
    // (lark backs up, robin walks forward) by half a turn.
    courtesyTurn: { group: 'pair', plan: (ps, call, ctx) => pivotPair(ps, ctx, Math.PI) },
    turnAsCouple: { group: 'pair', plan: (ps, call, ctx) => pivotPair(ps, ctx, Math.PI) },
    // Butterfly whirl: the couple turns as one (lark backing up, robin walking forward) until they face into the set,
    // usually half a turn; already facing in (after a star promenade that opened out), once round. (Whirl-A-Way.)
    butterflyWhirl: { group: 'pair', keepsFacing: true, plan(ps, call, ctx) {
      const c = mid(ps[0], ps[1]);
      if (call.turns != null || ctx.sq || Math.abs(c.x - ctx.cx) < 0.3) return pivotPair(ps, ctx, call.turns != null ? call.turns * TAU : Math.PI, true);
      const F0 = facingOf(ps[0], ps[1], ctx), T = c.x > ctx.cx ? Math.PI : 0;
      let th = ((T - F0) % TAU + TAU) % TAU;
      if (th < 0.5) th += TAU;
      return pivotPair(ps, ctx, th, true);
    } },
    // Gate. In an English (proper) set, as in the tutorial's animation, neighbours on a side turn a full circle by
    // default, the two sides mirror images: the dancers being gated (the ones, unless "1s gate the 2s") walk
    // forward into the middle while the gaters back up. Elsewhere, half a turn counter-clockwise by default.
    gate: { group: 'pair', plan(ps, call, ctx) {
      // Contra (Ryan): a hinge. The pair turn round the middle of their joined hands, the one being gated walking
      // forward and the gater backing up, until they face the way the call says (into the set unless it says up or
      // down). Ending facing up or down, the hands-four is a line of four across the set.
      if (!ctx.english && ctx.keys && !call.side && call.turns == null) {
        const keys = ctx.keys, gated = keys.findIndex(k => k && (/[12]/.test(call.gaters) ? k[1] !== call.gaters : k[0] !== call.gaters));
        if (gated >= 0) {
          const c = mid(ps[0], ps[1]), F0 = call.from != null ? call.from : facingOf(ps[0], ps[1], ctx), right = { x: Math.sin(F0), y: -Math.cos(F0) };
          const dir = (ps[gated].x - c.x) * right.x + (ps[gated].y - c.y) * right.y > 0 ? 1 : -1;   // gated on the right: counter-clockwise
          const T = call.face === 'down' ? -Math.PI / 2 : call.face === 'up' ? Math.PI / 2 : (c.x > ctx.cx ? Math.PI : 0);
          let th = dir > 0 ? ((T - F0) % TAU + TAU) % TAU : -(((F0 - T) % TAU + TAU) % TAU);
          if (Math.abs(th) < 0.05) th = dir * TAU;
          const line = call.face === 'up' || call.face === 'down', c1 = line ? { x: ctx.cx + (c.x > ctx.cx ? 0.7 : -0.7), y: c.y } : c;
          // (Ending one above the other on a side, facing in, as from a line of four facing up, they open out to a
          // place apart, as neighbors stand, rather than staying hip to hip.)
          const along = !line && Math.abs(Math.sin(angleTo(c, ps[0]) + th)) > 0.9, rA = ctx.p.neighborGap / 2;
          return ps.map(d => { const a0 = angleTo(c, d), r0 = dist(c, d), r1 = line ? 0.35 : r0;
            return u => { const s = trap(u, 0.25), ang = a0 + th * s, rt = tuckR(lerp(r0, r1, mj(u)), th * s, ctx.p), r = along ? lerp(rt, rA, mj(clamp01((u - 0.7) / 0.3))) : rt, m = { x: lerp(c.x, c1.x, mj(u)), y: lerp(c.y, c1.y, mj(u)) };
              return { x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang), a: settle(d.a, F0, u, 0.15) + th * s }; }; });
        }
      }
      const turns = call.turns != null ? call.turns : ctx.english ? 1 : 0.5;
      let dir = call.side ? (call.side === 'L' ? 1 : -1) : 1;
      if (!call.side && ctx.english && ctx.keys) {
        const g = ctx.keys.findIndex(k => k && k[1] !== (call.gaters || '2')), m = mid(ps[0], ps[1]);
        if (g >= 0) { const v = { x: ps[g].x - m.x, y: ps[g].y - m.y }; dir = -v.y * (ctx.cx - m.x) >= 0 ? 1 : -1; }   // the gated one moves toward the middle
      }
      return pivotPair(ps, ctx, dir * turns * TAU);
    } },

    // ---------- Two-couple exchanges ----------
    // Robins chain: robins pull by right through the middle to the other side, then courtesy turn
    // counter-clockwise with the lark there, ending facing in. A larks chain is the mirror image.
    chain: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, mover = call.who === 'larks' ? 'L' : 'R', sgn = mover === 'R' ? 1 : -1;
      const P = ctx.p, c = centroid(ps), out = [];
      const movers = keys.map((k, i) => (k[0] === mover ? i : -1)).filter(i => i >= 0), yOn = sideY(ps, ctx, call, c);
      const takers = keys.map((k, i) => (k[0] !== mover ? i : -1)).filter(i => i >= 0);
      for (const i of movers) {
        const sx = ps[i].x > ctx.cx ? -1 : 1;
        const j = takers.find(t => Math.sign(ps[t].x - ctx.cx) === sx) ?? takers.find(t => !out[t]);
        const couple = { [mover]: i, [mover === 'R' ? 'L' : 'R']: j };
        Object.assign(out, courtesyFinish(ps, couple, { x: ctx.cx + sx * P.partnerGap / 2, y: yOn(sx) }, sx > 0 ? Math.PI : 0, sgn, P, i));
      }
      return out;
    } },
    // Right and left through: pass the person across by the right shoulder, then courtesy turn
    // with the one you crossed beside, ending facing in on the other side.
    rightLeftThrough: { group: 'four', plan(ps, call, ctx) {
      const P = ctx.p, c = centroid(ps), out = [], keys = ctx.keys, yOn = sideY(ps, ctx, call, c);
      for (const sx of [1, -1]) {
        const side = [0, 1, 2, 3].filter(i => Math.sign(ps[i].x - ctx.cx) === -sx);   // now on the -sx side, crossing to sx
        if (side.length !== 2) continue;
        const L = side.find(i => keys[i][0] === 'L') ?? side[0], R = side.find(i => i !== L);
        Object.assign(out, courtesyFinish(ps, { L, R }, { x: ctx.cx + sx * P.partnerGap / 2, y: yOn(sx) }, sx > 0 ? Math.PI : 0, 1, P, null));
      }
      for (let i = 0; i < 4; i++) if (!out[i]) out[i] = () => ps[i];
      return out;
    } },
    // Flutterwheel: robins (the right-hand people) turn by right hands half way across, pick up the lark
    // there, and bring him around in a weak star promenade back to the robin's side. Larks trade places;
    // robins end where they started. A reverse flutterwheel is the mirror image, led by the larks.
    flutterwheel: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), lead = call.reverse ? 'L' : 'R', spin = call.reverse ? 1 : -1, keys = ctx.keys;
      return ps.map((d, i) => {
        const a0 = angleTo(c, d), r0 = dist(c, d), leads = keys[i][0] === lead;
        return u => {
          if (leads) {
            // They step into the middle first, so they turn there clear of the larks waiting at the sides.
            const ang = a0 + spin * Math.PI * mj(clamp01((u - 0.06) / 0.44)) + (u > 0.5 ? spin * Math.PI * mj((u - 0.5) / 0.5) : 0);
            const r = u < 0.5 ? lerp(r0, 0.3, mj(clamp01(u / 0.22))) : lerp(0.3, r0, mj((u - 0.5) / 0.5));
            return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, ang + spin * Math.PI / 2, u) };
          }
          // Larks wait facing in, then turn to walk around with the robin who brings them across.
          const ang = a0 + (u > 0.5 ? spin * Math.PI * mj((u - 0.5) / 0.5) : 0), waiting = a0 + Math.PI;
          const a = u <= 0.5 ? settle(d.a, waiting, u) : waiting + wrap(ang + spin * Math.PI / 2 - waiting) * mj(Math.min(1, (u - 0.5) / 0.15));
          return { x: c.x + r0 * Math.cos(ang), y: c.y + r0 * Math.sin(ang), a };
        };
      });
    } },
    // Square through: pull by right across, turn to face along and pull by left, and so on, for the number of hands.
    squareThrough: { group: 'four', plan(ps, call, ctx) {
      // (From across a square they walk in to the middle first, and end there facing the couples at the sides.)
      if (ctx.sq && !ctx.walked && ps.every(d => Math.abs(d.x) > 1)) {
        const at = ps.map(d => ({ ...d, x: Math.sign(d.x) * 0.6, y: Math.sign(d.y) * ctx.p.neighborGap / 2 })), k = 0.25, rest = this.plan(at.map(d => ({ ...d, a: d.x > 0 ? Math.PI : 0 })), call, { ...ctx, walked: true });
        return ps.map((d, i) => u => { if (u >= k) return rest[i]((u - k) / (1 - k)); const s = mj(u / k); return { x: lerp(d.x, at[i].x, s), y: lerp(d.y, at[i].y, s), a: settle(d.a, d.x > 0 ? Math.PI : 0, u, 0.1) }; });
      }
      const n = Math.max(1, Math.round(call.turns || 2)), c = centroid(ps);
      return ps.map(d => {
        const pts = [{ x: d.x, y: d.y }];
        for (let k = 0; k < n; k++) { const q = pts[k]; pts.push(k % 2 ? { x: q.x, y: 2 * c.y - q.y } : { x: 2 * ctx.cx - q.x, y: q.y }); }
        return u => {
          const v = Math.min(n - 1e-9, u * n), k = Math.floor(v), s = mj(v - k), a = pts[k], b = pts[k + 1];
          const head = angleTo(a, b), side = k % 2 ? -1 : 1, off = side * ctx.p.passOffset * Math.sin(Math.PI * s);
          const prev = k ? angleTo(pts[k - 1], a) : null, f = v - k;   // turn a quarter into each new hand
          const face = prev == null ? settle(d.a, head, u, 0.1 / n) : f < 0.3 ? prev + wrap(head - prev) * mj(f / 0.3) : head;
          return { x: lerp(a.x, b.x, s) - Math.sin(head) * off, y: lerp(a.y, b.y, s) + Math.cos(head) * off, a: face };
        };
      });
    } },
    // Give and take: everyone takes two steps in; the named dancers (robins unless said) take two hands with
    // the person across and draw them back to their own side, usually into a swing.
    giveAndTake: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, taker = call.who === 'larks' ? 'L' : 'R', out = [];
      // ("Larks take partners", "robins take neighbors home": no step in first, and the one named comes, from across the
      // set or from beside them in the line.)
      const named = k => (call.whom === 'partners' ? keys[k][1] === keys[i0][1] : keys[k][1] !== keys[i0][1]);
      let i0 = 0;
      const pulled = {};
      for (let i = 0; i < 4; i++) if (keys[i][0] === taker) {
        i0 = i;
        const j = [0, 1, 2, 3].filter(k => keys[k][0] !== taker && (call.whom ? named(k) : Math.sign(ps[k].x - ctx.cx) !== Math.sign(ps[i].x - ctx.cx)))
          .sort((a, b) => Math.abs(ps[a].y - ps[i].y) - Math.abs(ps[b].y - ps[i].y))[0];
        if (j !== undefined) pulled[j] = i;
      }
      return ps.map((d, i) => {
        const inward = d.x > ctx.cx ? -1 : 1, face = inward > 0 ? 0 : Math.PI, step = call.whom ? { x: d.x, y: d.y } : { x: d.x + inward * 0.3, y: d.y };
        const by = pulled[i], home = by !== undefined ? { x: ps[by].x + (ps[by].x > ctx.cx ? -0.45 : 0.45), y: ps[by].y } : { x: d.x, y: d.y };
        if (call.whom) return u => { const s = mj(u), p = { x: lerp(d.x, home.x, s), y: lerp(d.y, home.y, s) };
          return { ...p, a: by !== undefined ? settle(d.a, angleTo(p, ps[by]), u) : settle(d.a, face, u) }; };
        return u => { const s1 = mj(u / 0.5), s2 = mj((u - 0.5) / 0.5);
          const x = u < 0.5 ? lerp(d.x, step.x, s1) : lerp(step.x, home.x, s2), y = u < 0.5 ? d.y : lerp(step.y, home.y, s2);
          return { x, y, a: settle(d.a, face, u) }; };
      });
    } },

    // ---------- Weaves ----------
    // Hey for four: everyone follows one track, a figure eight with an extra loop, a quarter of the way apart.
    // The two named dancers start by passing in the middle by the named shoulder.
    // "... until partners meet the second time": the whole hey is planned, and danced up to just before that meeting
    // (the next figure starts there), over the beats given.
    hey: { group: 'four', plan(ps, call, ctx) {
      if (!call.until) return heyPlan(ps, call, ctx);
      const full = heyPlan(ps, { ...call, turns: 1 }, ctx), idx = {};
      (ctx.keys || []).forEach((k, i) => { if (k) idx[k] = i; });
      const pairs = whoSets(call.until.who, idx).filter(q => q.length === 2 && q.every(i => i != null));
      if (!pairs.length) return full;
      const N = 400, d = k => Math.min(...pairs.map(([i, j]) => dist(full[i](k / N), full[j](k / N))));
      const meets = [];
      for (let k = 1; k < N; k++) if (k / N > 0.04 && d(k) < 0.9 && d(k) <= d(k - 1) && d(k) < d(k + 1)) meets.push(k / N);
      // Passing on an end loop, two dancers come close, drift a little apart as they curl round, and come close again:
      // that is one meeting. A pair meets only twice in a whole hey, half a hey apart, so close dips are one meeting
      // (its middle is the moment they meet).
      const groups = [];
      for (const m of meets) { const g = groups[groups.length - 1]; if (g && m - g[g.length - 1] < 0.22) g.push(m); else groups.push([m]); }
      const u1 = groups.map(g => (g[0] + g[g.length - 1]) / 2)[(call.until.n || 1) - 1];
      if (u1 == null) return full;
      const stop = Math.max(0.05, u1 - 0.02);
      return full.map(f => u => f(u * stop));
    } },
    // Figure eight: the active couple cross diagonally through the other couple and cast around them;
    // a half figure eight ends on the other side of the set.
    figureEight: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, act = call.who === 'twos' ? '2' : '1', out = [];
      for (let i = 0; i < 4; i++) {
        if (keys[i][1] !== act) { out[i] = u => ({ ...ps[i], a: settle(ps[i].a, ps[i].x > ctx.cx ? Math.PI : 0, u) }); continue; }
        out[i] = eightPath(ps, keys, i, ctx, call.turns >= 1 ? 2 : 1, false);
      }
      return out;
    } },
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

    // ---------- Travel and progress ----------
    // Slice: as couples, four steps forward on the named diagonal, then fall straight back, one place along.
    slice: { group: 'four', plan: (ps, call, ctx) => sidestepPlan(ps, call, ctx, 0.35) },
    // (Shift: "Larks shift left" is the larks alone, the others staying where they are.)
    shift: { group: 'four', plan(ps, call, ctx) {
      const fs = sidestepPlan(ps, call, ctx, 0), only = { larks: k => k[0] === 'L', robins: k => k[0] === 'R', ones: k => k[1] === '1', twos: k => k[1] === '2' }[call.who];
      return only ? fs.map((f, i) => (only(ctx.keys[i] || '') ? f : () => ({ ...ps[i] }))) : fs;
    } },
    // Zig zag (zig left, zag right; "weave the line"; a veer left then right): a progression. The two couples of the
    // four trade places along the set, each dancer passing the one on their own side of the set: turning to face the
    // way they go, they veer left (right shoulders pass; "zig right" passes left), then right back into their lane,
    // and face in again. Each couple drifts to its left together, so the inner pair across the set pass clear too.
    zigzag: { group: 'four', plan(ps, call, ctx) {
      const side = call.side === 'R' ? -1 : 1, gap = ctx.p.bodyGap + 0.06;
      return ps.map((d, i) => {
        const mine = Math.sign(d.x - ctx.cx) || 1;
        const j = ps.findIndex((q, k) => k !== i && (Math.sign(q.x - ctx.cx) || 1) === mine);
        const F = mine > 0 ? Math.PI : 0;
        if (j < 0) return u => ({ ...d, a: settle(d.a, F, u) });
        const e = ps[j], dy = e.y - d.y, go = dy > 0 ? Math.PI / 2 : -Math.PI / 2;
        // Veering left toward the wall or toward the middle: room to pass the one on your side (gap) and the one
        // across the set veering the other way.
        const lx = Math.cos(go + side * Math.PI / 2), outward = Math.sign(lx) === mine;
        const W = Math.abs(d.x - ctx.cx) * 2, inner = Math.max(0.05, Math.min(gap / 2, (W - gap) / 2)), amt = outward ? Math.max(gap / 2, gap - inner) : inner;
        return u => { const s = mj(u), b = amt * bump(u);
          const a = u < 0.25 ? settle(d.a, go, u, 0.2) : u < 0.8 ? go : lerpAngle(go, F, mj((u - 0.8) / 0.2));
          return { x: lerp(d.x, e.x, s) + lx * b, y: lerp(d.y, e.y, s), a }; };
      });
    } },
    // Veer: as couples, two steps forward and to the named side.
    veer: { group: 'four', plan(ps, call, ctx) {
      return ps.map(d => { const f = d.a == null ? (d.x > ctx.cx ? Math.PI : 0) : d.a, side = call.side === 'L' ? 1 : -1;
        const e = { x: d.x + 0.3 * Math.cos(f) + side * 0.5 * Math.cos(f + Math.PI / 2), y: d.y + 0.3 * Math.sin(f) + side * 0.5 * Math.sin(f + Math.PI / 2) };
        return u => ({ x: lerp(d.x, e.x, mj(u)), y: lerp(d.y, e.y, mj(u)), a: f }); });
    } },
    // Lead down the center: the active couple step into the middle, take inside hands and walk down the hall.
    leadDown: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, act = call.who === 'twos' ? '2' : '1', dir = call.dir === 'up' ? 1 : -1, F = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const ones = [0, 1, 2, 3].filter(i => keys[i][1] === act), ys = ones.map(i => ps[i].y), y0 = (ys[0] + ys[1]) / 2;
      // (The same distance each way, so leading down, turning and leading back up brings them back to place.)
      const oy = [0, 1, 2, 3].filter(i => keys[i][1] !== act).map(i => ps[i].y), level = oy.reduce((a, b) => a + b, 0) / (oy.length || 1);
      const walk = ctx.p.hallWalk;
      // (Into a line of four facing up, for a gate: halfway between the two couples' places, the ones in the middle and
      // the others stepping up and out to the ends, so that a three-quarter gate leaves each one in the other's place.)
      if (call.toLine && oy.length === 2 && level - y0 > 0.5) {
        const yL = level + ctx.p.neighborGap / 2, inner = ctx.p.bodyGap / 2 + 0.02, outer = ctx.p.partnerGap / 2 * 2 - inner;
        return ps.map((d, i) => {
          const side = Math.sign(d.x - ctx.cx) || (keys[i][0] === 'L' ? -1 : 1), e = { x: ctx.cx + side * (keys[i][1] === act ? inner : outer), y: yL };
          if (keys[i][1] !== act) return u => { const s = mj(clamp01((u - 0.5) / 0.5)); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, clamp01((u - 0.5) / 0.5), 0.4) }; };
          return u => { const s = mj(u / 0.2), t = trap(clamp01((u - 0.15) / 0.85), 0.2);
            return { x: lerp(d.x, e.x, s), y: lerp(d.y, y0, s) + (yL - y0) * t, a: settle(d.a, F, u, 0.15) }; };
        });
      }
      return ps.map((d, i) => {
        // The others step back a touch to let them by.
        if (keys[i][1] !== act) return u => ({ ...d, x: d.x + Math.sign(d.x - ctx.cx) * 0.06 * bump(u), a: settle(d.a, d.x > ctx.cx ? Math.PI : 0, u) });
        // Lark on the left of the way they face, inside hands joined, close enough to pass the others clear.
        // (Each stays on their own side of the middle: proper, the lark is then on the right going down. Only if the two
        // stand on one side does the lark take the left.)
        const left = keys[i][0] === 'L' ? 1 : -1, own = Math.sign(d.x - ctx.cx), other = ps[ones.find(j => j !== i)];
        const sideOf = own && other && Math.sign(other.x - ctx.cx) === -own ? own : left * -dir, x1 = ctx.cx + sideOf * (ctx.p.bodyGap / 2 + 0.02);
        // ("Down the middle and back": halfway through they turn in toward each other, and lead back up to place.)
        if (call.back) return u => { const s = mj(u / 0.12) - mj((u - 0.88) / 0.12), t = trap(clamp01((u - 0.08) / 0.4), 0.25) - trap(clamp01((u - 0.54) / 0.4), 0.25), out = d.x > ctx.cx ? Math.PI : 0;
          return { x: lerp(d.x, x1, s), y: d.y + (y0 - d.y) * s + dir * 1.25 * walk * t, a: lerpAngle(settle(d.a, F, u, 0.1) + sideOf * -dir * -Math.PI * mj((u - 0.44) / 0.12), out, mj((u - 0.88) / 0.12)) }; };
        return u => { const s = mj(u / 0.2), t = trap(clamp01((u - 0.15) / 0.85), 0.2);
          return { x: lerp(d.x, x1, s), y: lerp(d.y, y0, s) + dir * walk * t, a: settle(d.a, F, u, 0.15) }; };
      });
    } },
    // Down the hall in a line of four: form a line across the set and walk down.
    // "...and thread the needle": at the bottom, the center two raise their joined hands in an arch and turn toward
    // each other to face up the hall, while the ends walk forward, curl in and come back up under the arch (the
    // right-hand end first, the other just behind) and out to their places, facing up.
    downHall: { group: 'four', plan(ps, call, ctx) {
      // (Left to right as they stand. Partners side by side on a side of the set (Cascades, after a partner swing) stand
      // level across it: as a couple wheels to face down, the one nearer the foot goes to the outside of the line.)
      const c = centroid(ps), slot = {}, walk = call.thread ? 0.5 : call.turn ? 0.65 : 1;
      const order = hallOrder(ps, ctx);
      order.forEach((i, k) => (slot[i] = ctx.cx + (1.5 - k) * 0.7));
      // (The line forms over about a beat and a half, a fifth of an 8-beat move: a short "(4) down the hall" isn't a scramble.)
      const form = Math.min(0.4, Math.max(0.2, 1.5 / (call.beats || 8)));
      const down = (d, i) => u => { const s = mj(u / form), t = trap(clamp01((u - form / 2) / (walk - form / 2)), 0.2);
        return { x: lerp(d.x, slot[i], s), y: lerp(d.y, c.y, s) - ctx.p.hallWalk * t, a: settle(d.a, -Math.PI / 2, u, 0.15) }; };
      // "...and turn as a couple": at the bottom each couple in the line wheels round together, so the two of them
      // trade places and face up; "...and turn alone": each turns round where they are (toward the middle of the line).
      if (call.turn) {
        const yb = c.y - ctx.p.hallWalk;
        return ps.map((d, i) => {
          const first = down(d, i), k = order.indexOf(i), pair = k < 2 ? [order[0], order[1]] : [order[2], order[3]];
          const mx = (slot[pair[0]] + slot[pair[1]]) / 2, off = slot[i] - mx, toward = Math.sign(ctx.cx - slot[i]) || 1;
          return u => { if (u <= walk) return first(u); const v = mj((u - walk) / (1 - walk));
            if (call.turn === 'alone') return { x: slot[i], y: yb, a: -Math.PI / 2 + toward * Math.PI * v };
            const th = Math.PI * v;   // the couple wheels counter-clockwise, like a courtesy turn
            return { x: mx + off * Math.cos(th), y: yb + off * Math.sin(th), a: -Math.PI / 2 + th }; };
        });
      }
      // (Forward then backward: halfway down each turns about, toward the middle of the line, and backs on down.)
      if (call.backward) return ps.map((d, i) => { const f = down(d, i), toward = Math.sign(ctx.cx - slot[i]) || 1;
        return u => { const p = f(u); return u < 0.4 ? p : { ...p, a: -Math.PI / 2 + toward * Math.PI * mj((u - 0.4) / 0.25) }; }; });
      // "...and bend into a ring": at the bottom the line bends round, the ends coming forward and the centers backing
      // up, until the four stand in a ring facing in, ready to balance it or circle (Jonjak's Journey).
      if (!call.thread && /\bbend\b[^.;]*\b(ring|circle)\b/i.test(call.text || '')) {
        const yb = c.y - ctx.p.hallWalk, q = ctx.p.ringGap / 2, bendAt = 0.7;
        const go = (d, i) => { const first = down(d, i), k = order.indexOf(i), sx = k < 2 ? 1 : -1, sy = k === 0 || k === 3 ? -1 : 1;
          const to = { x: ctx.cx + sx * q, y: yb + sy * q }, face = angleTo(to, { x: ctx.cx, y: yb });
          return u => { const p = first(Math.min(u, bendAt) / bendAt * walk); if (u <= bendAt) return p;
            const v = mj((u - bendAt) / (1 - bendAt)); return { x: lerp(p.x, to.x, v), y: lerp(p.y, to.y, v), a: lerpAngle(p.a, face, v) }; }; };
        return ps.map(go);
      }
      if (!call.thread) return ps.map(down);
      const yb = c.y - ctx.p.hallWalk, wide = ctx.p.bodyGap + 0.05;
      return ps.map((d, i) => {
        const first = down(d, i), k = order.indexOf(i), side = Math.sign(slot[i] - ctx.cx), end = k === 0 || k === 3;
        if (!end) {
          // A center: step a little wider to make the arch, turn toward the other center, and close in again.
          const x0 = slot[i], xw = ctx.cx + side * wide;
          return u => { if (u <= walk) return first(u); const v = (u - walk) / (1 - walk);
            return { x: lerp(x0, xw, bump(v)), y: yb, a: -Math.PI / 2 + side * Math.PI * mj(v) }; };
        }
        // An end: forward a step, curl in to the middle, up under the arch, and round back out to place.
        const x0 = slot[i], late = side < 0 ? 0 : 0.2;   // one end goes under a moment after the other
        const path = evenly(spline([{ x: x0, y: yb }, { x: x0 - side * 0.15, y: yb - 0.3 }, { x: ctx.cx + side * 0.45, y: yb - 0.45 }, { x: ctx.cx + side * 0.05, y: yb - 0.2 },
          { x: ctx.cx, y: yb + 0.2 }, { x: ctx.cx + side * 0.35, y: yb + 0.45 }, { x: ctx.cx + side * 0.8, y: yb + 0.35 }, { x: x0, y: yb }]));
        return u => { if (u <= walk) return first(u); const v = clamp01(((u - walk) / (1 - walk) - late) / 0.8), s = trap(v, 0.25), p = path(s);
          return { x: p.x, y: p.y, a: v >= 1 ? Math.PI / 2 : settle(-Math.PI / 2, lerpAngle(heading(path, s), Math.PI / 2, mj(clamp01((s - 0.6) / 0.4))), v, 0.15) }; };
      });
    } },
    // Up the hall: turn to face up, walk back up, and bend the line into two couples facing across
    // (the ends come forward, the centers back up).
    // (From anywhere but a line across the set, as after a partner swing, they first form the line, as down the hall
    // does: left to right as they stand; partners one above the other on a side wheel to face up, the one nearer the
    // head going to the outside. Otherwise two of them could finish the bend on the very same spot.)
    upHall: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), y1 = c.y + ctx.p.hallWalk, h = ctx.p.neighborGap / 2, half = ctx.p.partnerGap / 2;
      const inLine = ps.every(q => Math.abs(q.y - c.y) < 0.3), slot = {};
      const order = [0, 1, 2, 3].sort((i, j) => Math.abs(ps[j].x - ps[i].x) > 0.3 ? ps[j].x - ps[i].x : Math.sign((ps[i].x + ps[j].x) / 2 - ctx.cx) * (ps[j].y - ps[i].y));
      order.forEach((i, k) => (slot[i] = inLine ? ps[i].x : ctx.cx + (1.5 - k) * 0.7));
      const form = inLine ? 0 : Math.min(0.4, Math.max(0.2, 1.5 / (call.beats || 8)));
      return ps.map((d, i) => {
        const x0 = slot[i], side = x0 > ctx.cx ? 1 : -1, isEnd = ps.every((q, j) => Math.sign(slot[j] - ctx.cx) !== side || Math.abs(slot[j] - ctx.cx) <= Math.abs(x0 - ctx.cx) + 1e-6);
        const fin = { x: ctx.cx + side * half, y: y1 + (isEnd ? h : -h) };
        const toward = Math.sign(ctx.cx - x0) || 1;
        return u => { const f = form ? mj(clamp01(u / form)) : 1, t = trap(clamp01((u - form / 2) / (0.75 - form / 2)), 0.2), s = mj((u - 0.75) / 0.25);
          const x = u < 0.75 ? lerp(d.x, x0, f) : lerp(x0, fin.x, s), y = u < 0.75 ? (form ? lerp(d.y, c.y, f) + (y1 - c.y) * t : lerp(d.y, y1, t)) : lerp(y1, fin.y, s);
          // (Forward then backward: halfway up each turns about and backs on up, ending facing down.)
          const a = call.backward && u > 0.3 ? Math.PI / 2 - toward * Math.PI * mj((u - 0.3) / 0.25) : settle(d.a, Math.PI / 2, u, 0.15);
          return { x, y, a }; };
      });
    } },
    // Down (or up) the outside (The Caller's Box, "down outside"; Chorus Jig): the active couple turn out, away from
    // each other, and walk individually down the outside of their own line, behind the others, two places unless said;
    // "up the outside" comes back up the same lane, the same distance, and in to place. The others stand.
    outside: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, act = call.who === 'twos' ? '2' : '1', dir = call.dir === 'up' ? 1 : -1, gap = ctx.p.neighborGap, half = ctx.p.partnerGap / 2;
      // (Into a line of four across the set, facing down or up, the actives in the middle: they come up the outside past
      // the others and in above them, then step down into the middle as the others step out to the ends.)
      if (call.intoLine) {
        // (The line stands across the middle of the hands-four, halfway between the two couples' places: the ones' places
        // are a place above the twos', the twos' a place below.)
        const oy = ps.filter((d, i) => keys[i][1] !== act).map(d => d.y), yL = oy.reduce((a, b) => a + b, 0) / (oy.length || 1) + (act === '1' ? 1 : -1) * gap / 2, FL = call.intoLine === 'up' ? Math.PI / 2 : -Math.PI / 2;
        return ps.map((d, i) => {
          const side = Math.sign(d.x - ctx.cx) || (keys[i][0] === 'L' ? -1 : 1);
          if (keys[i][1] !== act) { const e = { x: ctx.cx + side * 1.05, y: yL };
            return u => { const s = mj(clamp01((u - 0.55) / 0.45)); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, FL, clamp01((u - 0.5) / 0.5), 0.4) }; }; }
          const lane = ctx.cx + side * (half + 0.5), inLane = Math.abs(d.x - lane) < 0.25, pts = [{ x: d.x, y: d.y }];
          if (!inLane) pts.push({ x: lane, y: d.y + 0.45 });
          pts.push({ x: lane, y: yL + 0.3 }, { x: ctx.cx + side * 0.75, y: yL + 0.6 }, { x: ctx.cx + side * 0.35, y: yL });
          const path = evenly(spline(pts));
          return u => { const s = trap(u, 0.2), p = path(s), h = heading(path, Math.min(s, 0.98));
            return { x: p.x, y: p.y, a: u > 0.8 ? lerpAngle(h, FL, mj((u - 0.8) / 0.2)) : settle(d.a, h, u, 0.15) }; };
        });
      }
      return ps.map((d, i) => {
        const across = d.x > ctx.cx ? Math.PI : 0;
        if (keys[i][1] !== act) return u => ({ ...d, a: settle(d.a, across, u, 0.2) });
        const out = Math.sign(d.x - ctx.cx) || (keys[i][0] === 'L' ? -1 : 1), lane = ctx.cx + out * (half + 0.5), F = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        const yT = d.y + dir * 2 * gap;
        const inLane = Math.abs(d.x - lane) < 0.25, pts = [{ x: d.x, y: d.y }];
        if (!inLane) pts.push({ x: lane, y: d.y + dir * 0.45 });
        if (dir > 0) pts.push({ x: lane, y: yT - 0.45 }, { x: ctx.cx + out * half, y: yT }); else pts.push({ x: lane, y: yT });
        const path = evenly(spline(pts));
        return u => { const s = trap(u, 0.2), p = path(s), h = heading(path, Math.min(Math.max(s, 0.02), 0.98));
          const a = dir > 0 && u > 0.8 ? lerpAngle(h, across, mj((u - 0.8) / 0.2)) : settle(d.a, h, u, 0.15);
          return { x: p.x, y: p.y, a }; };
      });
    } },
    // Cast off: the active couple turn away from each other and go down the outside one place;
    // the other couple move up into their places.
    // In an English (proper) set the other couple lead up (or down) through the middle, holding hands, to make room
    // (as in the tutorial's animation). A long cast first comes into the middle to touch hands, then casts.
    castOff: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, act = call.who === 'twos' ? '2' : '1', to = k => ps.filter((d, i) => (keys[i][1] === act) === k).reduce((q, d) => q + d.y, 0), dy = call.up != null && Math.abs(to(false) - to(true)) > 0.5 ? Math.sign(to(false) - to(true)) : act === '1' ? -1 : 1, gap = ctx.p.neighborGap, long = !!call.long;
      // (Coming from the middle, as after leading up the center: the active couple first part to their own sides, level
      // with their places, and then cast; the others wait for them.)
      const half = ctx.p.partnerGap / 2, pre = !long && ps.some((d, i) => keys[i][1] === act && Math.abs(d.x - ctx.cx) < half - 0.2) ? 0.3 : 0;
      if (pre) {
        const rest = this.plan(ps.map((d, i) => keys[i][1] === act ? { ...d, x: ctx.cx + Math.sign(d.x - ctx.cx || (keys[i][0] === 'L' ? -1 : 1)) * half } : d), call, ctx);
        return ps.map((d, i) => { const r = rest[i], s0 = r(0);
          return u => u < pre ? (keys[i][1] === act ? { x: lerp(d.x, s0.x, mj(u / pre)), y: d.y, a: settle(d.a, Math.atan2(0, s0.x - d.x), u / pre, 0.3) } : d) : r((u - pre) / (1 - pre)); });
      }
      return ps.map((d, i) => {
        const active = keys[i][1] === act, e = { x: d.x, y: d.y + (active ? dy : -dy) * gap }, out = d.x > ctx.cx ? 1 : -1;
        if (!active && ctx.english) {
          // Lead through the middle: in to inside hands, along, and back out to the side.
          const across = d.x > ctx.cx ? Math.PI : 0, along = dy > 0 ? -Math.PI / 2 : Math.PI / 2;
          return u => { const s = mj(clamp01((u - 0.2) / 0.8)), w = bump(clamp01((u - 0.15) / 0.85)), inn = w * (Math.abs(d.x - ctx.cx) - 0.3);
            return { x: d.x - out * inn, y: lerp(d.y, e.y, s), a: lerpAngle(settle(d.a, across, u, 0.15), along, Math.min(1, 1.6 * w)) }; };
        }
        if (!active) return u => ({ x: d.x, y: lerp(d.y, e.y, mj(u)), a: settle(d.a, d.x > ctx.cx ? Math.PI : 0, u, 0.2) });   // contra: the others step up
        const run = long ? 0.4 : 0;   // a long cast spends the first part meeting in the middle
        return u => {
          const k = long ? bump(clamp01(u / 0.45)) * (Math.abs(d.x - ctx.cx) - 0.25) : 0, s = mj(clamp01((u - run) / (1 - run))), bulge = out * 0.4 * Math.sin(Math.PI * s);
          const across = d.x > ctx.cx ? Math.PI : 0, down = dy > 0 ? Math.PI / 2 : -Math.PI / 2;
          const a = !long ? settle(d.a, down, u, 0.2) : u < run ? settle(d.a, across, u / run, 0.3) : lerpAngle(across, down, mj((u - run) / 0.15));
          return { x: lerp(d.x, e.x, s) + bulge - out * k, y: lerp(d.y, e.y, s), a };
        };
      });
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

    // Turn alone: each dancer turns to face the other way in place, turning toward the middle of the group.
    turnAlone: { group: 'four', any: true, keepsFacing: true, plan(ps, call, ctx) {
      const c = centroid(ps), only = whoKey(call.who);
      return ps.map((d, i) => {
        // ("Ones turn alone": only the ones; the others stand.)
        if (only && !only((ctx.keys || [])[i] || '')) return () => d;
        // ("Loop back over your right shoulder": clockwise; otherwise the way that turns toward the middle first.)
        const f = d.a == null ? (d.x > ctx.cx ? Math.PI : 0) : d.a, dir = call.side ? (call.side === 'R' ? -1 : 1) : Math.sin(angleTo(d, c) - f) >= 0 ? 1 : -1;
        return u => ({ x: d.x, y: d.y, a: f + dir * Math.PI * mj(u) });
      });
    } },
    // Orbit (the outside of an allemande orbit: "larks allemande left 1½ while the robins orbit clockwise ½"): walk
    // forward round the outside of the group, the named way, as far as it says (half by default).
    orbit: { group: 'four', any: true, plan(ps, call, ctx) {
      const c = centroid(ps), dir = call.side === 'L' ? 1 : -1, sweep = dir * (call.turns || 0.5) * TAU;
      return ps.map(d => {
        const a0 = angleTo(c, d), r0 = Math.max(dist(c, d), 0.75);
        return u => { const ang = a0 + sweep * trap(u, 0.15), r = lerp(dist(c, d), r0, Math.sin(Math.PI * u) ** 0.5);
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: u > 0.85 ? lerpAngle(ang + dir * Math.PI / 2, ang + Math.PI, mj((u - 0.85) / 0.15)) : settle(d.a, ang + dir * Math.PI / 2, u, 0.15) }; };
      });
    } },
    // Promenade across the set (contra): each couple, side by side in promenade hold, walks straight across to the
    // other side (couples level with each other bowing apart to pass by the left), then courtesy turns to face back
    // in, ending directly across from where they started.
    // On a diagonal ("partners promenade left diagonal and face new neighbors", Carrot Cake and Candles) each couple
    // also goes one place along, toward that side as they face across, to the new neighbors there.
    promenadeAcross: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), out = ps.map(d => () => d), plans = [], G = ctx.p.bodyGap, pad = (G + 0.04) / 2;
      // The room this hands-four has along the set: up to half way to the next dancers above and below (who are
      // crossing too, or standing out).
      const ys = ps.map(p => p.y), lo0 = Math.min(...ys), hi0 = Math.max(...ys), line = (ctx.near || []).filter(o => Math.abs(o.x - ctx.cx) < 2);
      const below = line.filter(o => o.y < lo0 - 0.05).map(o => o.y), above = line.filter(o => o.y > hi0 + 0.05).map(o => o.y);
      const lo = below.length ? (lo0 + Math.max(...below)) / 2 : -Infinity, hi = above.length ? (hi0 + Math.min(...above)) / 2 : Infinity;
      for (const [i, j] of promenadePairs(ps, ctx, call.who)) {
        const m00 = mid(ps[i], ps[j]), along = call.diag ? (call.diag === 'L' ? 1 : -1) * Math.sign(ctx.cx - m00.x) * ctx.p.neighborGap : 0;
        const m0 = m00, m1 = { x: 2 * ctx.cx - m0.x, y: m0.y + along }, F = angleTo(m0, m1);
        // Partners come in close, shoulder to shoulder in promenade hold, for the walk (Ryan: nobody may pass between
        // them, their hands are joined), and open out again as they courtesy turn. The two couples pass each other by
        // the left, each bending out to its right (or away from the middle, if already apart) far enough that the
        // couples clear each other completely. (Where the hands-fours stand close, partners squeeze in closer still.)
        const w0 = dist(ps[i], ps[j]), close = Math.min(w0, PROMENADE_WIDTH, Math.max(0.36, (hi - lo - 2 * G - 0.08) / 2)), mid0 = m0.y + along / 2 - c.y, e = Math.abs(mid0);
        const clear = close + G + 0.04, bow = (e > 0.05 ? Math.sign(mid0) : Math.sign(-Math.cos(F)) || 1) * Math.max(0, clear / 2 - e);
        plans.push({ i, j, m0, m1, F, close, w0, at: m0.y + along / 2, bow, clear });
      }
      // (They mustn't bend into the next hands-four, who are crossing too: each group keeps to its own half of the
      // room between them, and if one couple can't bend as far as it would like, the other bends further.)
      if (plans.length === 2) {
        const [a, b] = plans.slice().sort((p, q) => p.at + p.bow - (q.at + q.bow));
        let ya = a.at + a.bow, yb = b.at + b.bow;
        const min = lo + pad + a.close / 2, max = hi - pad - b.close / 2;
        if (ya < min) { ya = min; yb = Math.max(yb, ya + a.clear); }
        if (yb > max) { yb = max; ya = Math.min(ya, yb - b.clear); }
        a.bow = ya - a.at; b.bow = yb - b.at;
      }
      for (const { i, j, m0, m1, F, close, w0, bow } of plans) {
        const still = dist(m0, m1) < 0.3;
        for (const k of [i, j]) {
          const d = ps[k], off = { x: d.x - m0.x, y: d.y - m0.y }, k1 = w0 ? close / w0 : 1;
          out[k] = u => {
            if (u < 0.6) { const s = mj(u / 0.6), b = bow * mj(Math.min(1, s / 0.3)) * mj(Math.min(1, (1 - s) / 0.3)), q = lerp(1, k1, mj(Math.min(1, u / 0.15)));
              return { x: lerp(m0.x, m1.x, s) + q * off.x, y: lerp(m0.y, m1.y, s) + q * off.y + b, a: settle(d.a, F, u / 0.6, 0.2) }; }
            // Courtesy turn: counter-clockwise, half way round. (A pair that met in the middle and walks nowhere, as
            // neighbors facing across do, turns close together and opens out only at the end, clear of the next pair.)
            const v = (u - 0.6) / 0.4, th = Math.PI * mj(v), q = lerp(k1, 1, mj(still ? Math.max(0, (v - 0.6) / 0.4) : v));
            return { x: m1.x + q * (off.x * Math.cos(th) - off.y * Math.sin(th)), y: m1.y + q * (off.x * Math.sin(th) + off.y * Math.cos(th)), a: F + th };
          };
        }
      }
      return out;
    } },
    // Promenade around the set (Becket and contra: "partners promenade counterclockwise around the set one place to
    // meet new neighbors"): each couple, side by side in promenade hold, walks round the hands-four's center, a
    // quarter of the way for each place (counter-clockwise unless said). A couple facing across first wheels to face
    // the way they're going, comes in close beside each other, and keeps the lark on the left. After one place the
    // couples stand at the top and bottom of the old hands-four, half a set apart from the couple beyond, and face
    // out to meet them (or back in, if the call doesn't send them to new neighbors).
    promenadeAround: { group: 'four', plan(ps, call, ctx) {
      if (ctx.sq) return FIGURES.promenade.plan(ps, call, ctx);
      const c = centroid(ps), out = ps.map(d => () => d), P = ctx.p, dir = call.dir || 1, th = dir * (call.turns || 0.25) * TAU;
      const r1 = Math.max(0.35, P.neighborGap - P.partnerGap / 2), close = 0.5;
      for (const [i, j] of promenadePairs(ps, ctx, call.who)) {
        const m0 = mid(ps[i], ps[j]), r0 = Math.max(0.3, dist(c, m0)), phi0 = angleTo(c, m0), w0 = dist(ps[i], ps[j]);
        const F0 = facingOf(ps[i], ps[j], ctx), Fend = phi0 + th + (call.meet === false ? Math.PI : 0);
        // In a Becket set (partners side by side on one side) "one place" is half a place along their own side:
        // couples on the right go up and on the left down (counter-clockwise), so new neighbors stand on the
        // diagonal, and turn a little to face them. (The robins of the two couples end level with each other.)
        if (Math.abs(ps[i].x - ps[j].x) < 0.4 && Math.abs(m0.x - ctx.cx) > 0.3) {
          const sgn = dir * Math.sign(m0.x - ctx.cx), m1 = { x: m0.x, y: m0.y + sgn * (call.turns || 0.25) * 4 * P.neighborGap / 2 };
          const F1 = call.meet === false ? F0 : angleTo(m1, { x: 2 * ctx.cx - m1.x, y: m1.y + sgn * P.neighborGap });
          const Fmid = lerpAngle(F0, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.5), w1 = 0.6;
          // The couple leans into the walk (turning part way toward where they're going, closer together) and
          // straightens up again, side by side along their side of the set; only their faces turn to the diagonal.
          const face = u => (u < 0.5 ? lerpAngle(F0, Fmid, mj(u / 0.5)) : lerpAngle(Fmid, F1, mj((u - 0.5) / 0.5)));
          const lean = u => lerpAngle(F0, Fmid, bump(u)), width = u => lerp(w0, w1, bump(u));
          for (const [k, side] of [[i, -1], [j, 1]]) out[k] = u => {
            const p = lean(u) - Math.PI / 2, s = mj(u), h = (side * width(u)) / 2, mx = m0.x, my = lerp(m0.y, m1.y, s);
            return { x: mx + h * Math.cos(p), y: my + h * Math.sin(p), a: face(u) };
          };
          continue;
        }
        // The couple's middle goes round the arc; its heading is the way round (with a little turn in at each end).
        // Out at the start's distance while walking round (side by side, the inside dancers of the two couples are
        // then well clear of each other), stepping in to the end's distance only while turning to face out.
        const rT = close / 2 + P.bodyGap / 2 + 0.02;   // and no further out, or the outside dancers meet the next hands-four
        const at = (s, k = 0) => { const a = phi0 + th * s, r = s < 1 ? lerp(r0, rT, Math.min(1, s * 5)) : lerp(rT, r1, k); return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) }; };
        const along = s => phi0 + th * s + dir * Math.PI / 2;
        const face = u => u < 0.2 ? lerpAngle(F0, along(0), mj(u / 0.2)) : u > 0.8 ? lerpAngle(along(1), Fend, mj((u - 0.8) / 0.2)) : along((u - 0.2) / 0.6);
        const width = u => u < 0.2 ? lerp(w0, close, mj(u / 0.2)) : u > 0.8 ? lerp(close, w0, mj((u - 0.8) / 0.2)) : close;
        for (const [k, side] of [[i, -1], [j, 1]]) {   // lark on the left, robin on the right
          out[k] = u => {
            const f = face(u), m = u < 0.2 ? at(0) : u > 0.8 ? at(1, mj((u - 0.8) / 0.2)) : at(mj((u - 0.2) / 0.6)), h = (side * width(u)) / 2;
            return { x: m.x + h * Math.cos(f - Math.PI / 2), y: m.y + h * Math.sin(f - Math.PI / 2), a: f };
          };
        }
      }
      return out;
    } },
    // Dixie twirl (the glossary): a line of four turns round without letting go. As couples it is a California
    // twirl: the centers make an arch, the right-hand couple goes under it while the left-hand couple walks forward
    // round them, each couple turning half round, so the whole line ends reversed, facing the other way.
    dixieTwirl: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps), F = ps[0].a != null ? ps[0].a : -Math.PI / 2, fwd = { x: Math.cos(F), y: Math.sin(F) }, right = { x: Math.sin(F), y: -Math.cos(F) };
      const along = d => (d.x - c.x) * right.x + (d.y - c.y) * right.y, order = [0, 1, 2, 3].sort((a, b) => along(ps[a]) - along(ps[b]));
      const out = [];
      // Each couple draws in close as it turns, and the couple going over loops out in front far enough to clear the other.
      for (const [pair, spin, bulge] of [[order.slice(0, 2), -1, 0.8], [order.slice(2), 1, -0.15]]) {   // left couple over (clockwise), right couple under
        const m0 = mid(ps[pair[0]], ps[pair[1]]), m1 = { x: 2 * c.x - m0.x, y: 2 * c.y - m0.y };
        for (const i of pair) {
          const d = ps[i], off = { x: d.x - m0.x, y: d.y - m0.y }, r0 = Math.hypot(off.x, off.y);
          out[i] = u => { const s = mj(u), th = spin * Math.PI * s, b = bulge * Math.sin(Math.PI * s), k = r0 ? tuckR(r0, th, ctx.p) / r0 : 1;
            return { x: lerp(m0.x, m1.x, s) + fwd.x * b + k * (off.x * Math.cos(th) - off.y * Math.sin(th)), y: lerp(m0.y, m1.y, s) + fwd.y * b + k * (off.x * Math.sin(th) + off.y * Math.cos(th)), a: F + th }; };
        }
      }
      return out;
    } },
    // Contra corners (the glossary): four allemandes by the active couple. Each active dancer's first contra corner
    // is across the set and one place to their right (facing across); the second is across and one place to their
    // left. Partner allemande right 5/8; first corners allemande left once; partner allemande right 3/4; second
    // corners allemande left once. Both corners must be in the group (a hands-six or a three-couple set).
    contraCorners: { group: 'four', any: true, plan: (ps, call, ctx) => cornersPlan(ps, call, ctx).fns },

    // ---------- Waves ----------
    // Form a wave: everyone steps into a wave of four across the set, or long waves on the sides.
    formWave: { group: 'four', keepsFacing: true, plan: (ps, call, ctx) => intoWave(ps, waveTargets(ps, ctx.keys, ctx, waveSpec(call, ps, ctx.keys))) },
    // Pass the ocean (pass the sea): from couples on the sides, pass through across; the right-hand dancers (left-hand
    // for the sea) hook in the middle and turn a quarter to be the centers, the others go on across and take hands
    // with the one they were standing beside. Ends in a right-handed (left-handed) wave of four.
    passOcean: { group: 'four', plan(ps, call, ctx) {
      const sea = call.side === 'L', keys = ctx.keys;
      // The centers: whoever stands on the right (left for the sea) of the couple on each side.
      const sides = [-1, 1].map(sg => [0, 1, 2, 3].filter(i => Math.sign(ps[i].x - ctx.cx) === sg));
      const centerOf = on => { if (on.length !== 2) return null; const F = ps[on[0]].x > ctx.cx ? Math.PI : 0, r = { x: Math.sin(F), y: -Math.cos(F) };
        const proj = i => (ps[i].x - ctx.cx) * r.x + ps[i].y * r.y; return on.slice().sort((a, b) => proj(b) - proj(a))[sea ? 1 : 0]; };
      const cs = sides.map(centerOf);
      if (cs.includes(null)) return intoWave(ps, waveTargets(ps, keys, ctx, { kind: 'short', hand: sea ? 'L' : 'R' }));
      const beside = i => sides.find(on => on.includes(i)).find(j => j !== i);
      const t = waveTargets(ps, ps.map((d, i) => (cs.includes(i) ? 'R' : 'L') + i), ctx, { kind: 'short', hand: sea ? 'L' : 'R', centers: 'R', pair: (e, c) => beside(e) === c });
      return ps.map((d, i) => { const e = t[i], head = angleTo(d, e), off = (sea ? -1 : 1) * 0.15;
        return u => { const s = mj(u), b = off * Math.sin(Math.PI * s);
          return { x: lerp(d.x, e.x, s) + Math.sin(head) * b, y: lerp(d.y, e.y, s) - Math.cos(head) * b, a: u < 0.7 ? settle(d.a, head, u, 0.2) : lerpAngle(head, e.a, mj((u - 0.7) / 0.3)) }; }; });
    } },
    // Trade the wave (a wave of four): those facing the same way trade, stepping forward and curving round toward
    // each other, passing right shoulders; ends become centers and the wave changes hands.
    tradeWave: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      const idx = [0, 1, 2, 3], out = ps.map(d => () => d);
      for (const i of idx) {
        const j = idx.find(k => k !== i && Math.abs(wrap((ps[k].a || 0) - (ps[i].a || 0))) < 0.8);
        if (j == null) continue;
        const d = ps[i], e = ps[j], F = d.a || 0, fw = { x: Math.cos(F), y: Math.sin(F) };
        // Passing right shoulders: of the two, the one travelling toward its right goes wide.
        const goingRight = (e.x - d.x) * Math.sin(F) - (e.y - d.y) * Math.cos(F) > 0, depth = goingRight ? 0.95 : 0.4;
        const path = s => ({ x: lerp(d.x, e.x, s) + fw.x * depth * Math.sin(Math.PI * s), y: lerp(d.y, e.y, s) + fw.y * depth * Math.sin(Math.PI * s) });
        // They finish facing exactly the other way, ready for the new wave.
        out[i] = u => { const s = mj(u), p = path(s), a = settle(d.a, heading(path, Math.min(0.98, Math.max(0.02, s))), u, 0.1);
          return { ...p, a: u < 0.8 ? a : lerpAngle(a, F + Math.PI, mj((u - 0.8) / 0.2)) }; };
      }
      return out;
    } },
    // Slide right (left): from a wave, let go and sidestep to your right (left), passing in front of the dancer there,
    // into their place, still facing the same way.
    slideWave: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      const dir = call.side === 'L' ? -1 : 1;
      return ps.map((d, i) => {
        const F = d.a || 0, r = { x: Math.sin(F) * dir, y: -Math.cos(F) * dir };
        const j = ps.map((q, k) => k).filter(k => k !== i && ((ps[k].x - d.x) * r.x + (ps[k].y - d.y) * r.y) > 0.3).sort((a, b) => dist(ps[a], d) - dist(ps[b], d))[0];
        // (At the end of the group in a long wave, the next place along is in the next hands-four: a neighbor's
        // distance on, where that hands-four's dancer is sliding from.)
        const e = j != null ? ps[j] : { x: d.x + r.x * ctx.p.neighborGap, y: d.y + r.y * ctx.p.neighborGap };
        if (j == null && Math.abs(r.y) < 0.7) return () => d;
        return u => { const s = mj(u), b = 0.2 * Math.sin(Math.PI * s);
          return { x: lerp(d.x, e.x, s) + Math.cos(F) * b, y: lerp(d.y, e.y, s) + Math.sin(F) * b, a: settle(d.a, F, u, 0.15) }; };
      });
    } },
    // Walk forward on the right (left) diagonal (Gaye's Groove): from a wave of four across the set, let go and walk
    // forward and a little to that side, passing the dancer beside you: half a hands-four along the set and one place
    // across, into a new wave with the dancers coming the other way. Everyone still faces the same way.
    walkDiagonal: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      const dir = call.side === 'L' ? -1 : 1, go = ctx.p.neighborGap, over = 0.7;
      return ps.map(d => {
        const F = d.a == null ? 0 : d.a, e = { x: d.x + Math.cos(F) * go + Math.sin(F) * dir * over, y: d.y + Math.sin(F) * go - Math.cos(F) * dir * over };
        return u => { const s = mj(u); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, u, 0.15) }; };
      });
    } },
    // Circulate (long waves): those facing in walk straight across the set and stay facing out; those facing out loop
    // into the place of the dancer beside them (round the outside, so right in a right-handed wave) and face in.
    circulate: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      return ps.map((d, i) => {
        const F = d.a == null ? 0 : d.a, inward = Math.cos(F) * (ctx.cx - d.x) > 0;
        if (inward) { const e = { x: 2 * ctx.cx - d.x, y: d.y };
          return u => { const s = mj(u); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, u, 0.15) }; }; }
        const j = ps.map((q, k) => k).filter(k => k !== i && Math.sign(ps[k].x - ctx.cx) === Math.sign(d.x - ctx.cx)).sort((a, b) => dist(ps[a], d) - dist(ps[b], d))[0];
        if (j == null) return () => d;
        // A loop forward (out of the set) and round into the place beside them; "loop left" goes the other way round.
        // (The turn is the way round that starts them walking forward, out of the set.)
        const e = ps[j], m = mid(d, e), r = dist(d, e) / 2, a0 = angleTo(m, d), turn = Math.sin(F - a0) >= 0 ? 1 : -1;
        return u => { const s = mj(u), ang = a0 + turn * Math.PI * s, rr = r * (1 + 0.5 * Math.sin(Math.PI * s));
          return { x: m.x + rr * Math.cos(ang), y: m.y + rr * Math.sin(ang), a: settle(d.a, F + turn * Math.PI * s, u, 0.05) }; };
      });
    } },
    // Walk and dodge (long waves): those facing in walk straight across and stay facing out; those facing out
    // sidestep (dodge) into the place beside them, still facing out.
    walkDodge: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      return ps.map((d, i) => {
        const F = d.a == null ? 0 : d.a, inward = Math.cos(F) * (ctx.cx - d.x) > 0;
        const e = inward ? { x: 2 * ctx.cx - d.x, y: d.y } : ps[ps.map((q, k) => k).filter(k => k !== i && Math.sign(ps[k].x - ctx.cx) === Math.sign(d.x - ctx.cx))[0]] || d;
        return u => { const s = mj(u); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, u, 0.15) }; };
      });
    } },
    // Scoot back (long waves): those facing out loop right into the place beside them; those facing in walk
    // forward to meet in the middle, allemande right 1/2, and walk on out to the far side, ending facing out.
    scootBack: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      const isIn = i => Math.cos(ps[i].a || 0) * (ctx.cx - ps[i].x) > 0, ins = [0, 1, 2, 3].filter(isIn), outs = [0, 1, 2, 3].filter(i => !isIn(i));
      const loops = FIGURES.circulate.plan(ps, call, ctx), out = ps.slice().map(d => () => d);
      for (const i of outs) out[i] = loops[i];
      if (ins.length !== 2) return out;
      const ym = (ps[ins[0]].y + ps[ins[1]].y) / 2, M = { x: ctx.cx, y: ym };
      for (const i of ins) {
        const d = ps[i], sg = Math.sign(d.x - ctx.cx), meet = { x: ctx.cx + sg * 0.3, y: ym };
        const dest = ps[outs.find(k => Math.sign(ps[k].x - ctx.cx) === -sg)] || { x: 2 * ctx.cx - d.x, y: d.y };
        out[i] = u => {
          const a0 = angleTo(M, meet);
          if (u < 0.3) { const s = mj(u / 0.3), walk = settle(d.a, angleTo(d, meet), u / 0.3, 0.2);   // arriving, they turn to face each other
            return { x: lerp(d.x, meet.x, s), y: lerp(d.y, meet.y, s), a: u < 0.22 ? walk : lerpAngle(walk, a0 + Math.PI, mj((u - 0.22) / 0.08)) }; }
          if (u < 0.65) { const th = -Math.PI * mj((u - 0.3) / 0.35), ang = a0 + th;   // allemande right: clockwise
            return { x: M.x + 0.3 * Math.cos(ang), y: M.y + 0.3 * Math.sin(ang), a: ang + Math.PI + 1.0 * mj((u - 0.3) / 0.08) }; }
          const from = { x: M.x + 0.3 * Math.cos(a0 - Math.PI), y: M.y + 0.3 * Math.sin(a0 - Math.PI) }, s = mj((u - 0.65) / 0.35), head = angleTo(from, dest);
          return { x: lerp(from.x, dest.x, s), y: lerp(from.y, dest.y, s), a: lerpAngle(a0 + 1.0, head, mj((u - 0.65) / 0.1)) };
        };
      }
      return out;
    } },
    // Spin the top (a wave of four): each end and the center beside them turn 1/2 by the hand they hold; then the new
    // centers turn 3/4 by the other hand while the new ends move forward a quarter round the outside. The wave ends
    // turned a quarter, centers and ends swapped.
    spinTop: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      const c = centroid(ps), along = d => d.x - c.x, order = [0, 1, 2, 3].sort((a, b) => along(ps[a]) - along(ps[b]));
      const rightHanded = Math.abs(wrap((ps[order[0]].a || 0) - Math.PI / 2)) < 1.0;
      const h1 = rightHanded ? 'R' : 'L', h2 = rightHanded ? 'L' : 'R', cur = ps.slice(), segs = [];
      const run = (u0, u1, fns) => { for (const k in fns) cur[k] = fns[k](1); segs.push({ u0, u1, fns }); };
      const half = {};
      for (const [a, b] of [[order[0], order[1]], [order[2], order[3]]]) { const fs = FIGURES.allemande.plan([cur[a], cur[b]], { hand: h1, turns: 0.5 }, ctx); half[a] = fs[0]; half[b] = fs[1]; }
      run(0, 0.4, half);
      const byX = [0, 1, 2, 3].sort((a, b) => along(cur[a]) - along(cur[b])), ctr = [byX[1], byX[2]], ends = [byX[0], byX[3]], second = {};
      const fs = FIGURES.allemande.plan([cur[ctr[0]], cur[ctr[1]]], { hand: h2, turns: 0.75 }, ctx); second[ctr[0]] = fs[0]; second[ctr[1]] = fs[1];
      // The ends move up a quarter round the outside; turned along the line, the wave closes up to fit its hands-four.
      const fit = ctx.p.neighborGap - ctx.p.bodyGap / 2;
      for (const i of ends) { const d = cur[i], a0 = angleTo(c, d), r = dist(c, d), sw = (rightHanded ? -1 : 1) * Math.PI / 2;
        second[i] = u => { const ang = a0 + sw * mj(u), rr = lerp(r, Math.min(r, fit), mj(u)); return { x: c.x + rr * Math.cos(ang), y: c.y + rr * Math.sin(ang), a: (d.a || 0) + sw * mj(u) }; }; }
      run(0.4, 1, second);
      // Everyone squares up to the new wave at the end: facing straight across it, alternately, so it balances true.
      const axis = angleTo(cur[ends[0]], cur[ends[1]]), square = cur.map(q => { const a1 = axis + Math.PI / 2, a2 = axis - Math.PI / 2;
        return Math.abs(wrap((q.a || 0) - a1)) < Math.abs(wrap((q.a || 0) - a2)) ? a1 : a2; });
      const stAt = (d, i, u) => { let st = d;
        for (const sg of segs) { if (!sg.fns[i]) continue; if (u < sg.u0) return st; if (u <= sg.u1) { st = sg.fns[i]((u - sg.u0) / (sg.u1 - sg.u0)); break; } st = sg.fns[i](1); }
        return st; };
      return ps.map((d, i) => { const aEnd = stAt(d, i, 1).a || 0;
        return u => { const st = stAt(d, i, u); return u > 0.85 ? { ...st, a: blendInto(st.a || 0, aEnd, square[i], mj((u - 0.85) / 0.15)) } : st; }; });
    } },

    // Swing through (CALLERLAB): from a wave, the ends and the centers beside them turn half by the right (by the
    // left in a left-handed wave), then the new centers turn half by the other hand. Ends in a wave again.
    swingThrough: { group: 'four', keepsFacing: true, plan(ps, call, ctx) {
      const c = centroid(ps), along = d => d.x - c.x, order = [0, 1, 2, 3].sort((a, b) => along(ps[a]) - along(ps[b]));
      const rightHanded = Math.abs(wrap((ps[order[0]].a || 0) - Math.PI / 2)) < 1.0;
      const h1 = rightHanded ? 'R' : 'L', h2 = rightHanded ? 'L' : 'R', cur = ps.slice(), segs = [];
      const run = (u0, u1, fns) => { for (const k in fns) cur[k] = fns[k](1); segs.push({ u0, u1, fns }); };
      const half = {};
      for (const [a, b] of [[order[0], order[1]], [order[2], order[3]]]) { const fs = FIGURES.allemande.plan([cur[a], cur[b]], { hand: h1, turns: 0.5 }, ctx); half[a] = fs[0]; half[b] = fs[1]; }
      run(0, 0.5, half);
      const byX = [0, 1, 2, 3].sort((a, b) => along(cur[a]) - along(cur[b])), second = {};
      const fs = FIGURES.allemande.plan([cur[byX[1]], cur[byX[2]]], { hand: h2, turns: 0.5 }, ctx); second[byX[1]] = fs[0]; second[byX[2]] = fs[1];
      run(0.5, 1, second);
      return ps.map((d, i) => u => { let st = d; for (const sg of segs) { if (!sg.fns[i]) continue; if (u < sg.u0) return st; if (u <= sg.u1) return sg.fns[i]((u - sg.u0) / (sg.u1 - sg.u0)); st = sg.fns[i](1); } return st; });
    } },
    // Box circulate (as ContraDB's dances use it): in the hands-four, the named dancers (robins unless said) cross
    // straight over the set, passing by the right, and turn to face in; the others loop to their right, out round
    // the place beside them, into the place the crosser on their side has just left, ending facing in.
    boxCirculate: { group: 'four', plan(ps, call, ctx) {
      const crosser = call.who === 'larks' ? 'L' : 'R', keys = ctx.keys;
      // (From long waves, the others facing out (Rory S'More): the crossers walk on and stay facing out on the far side,
      // the others loop in to face in, and it is long waves again. From lines facing across, the crossers turn to face in.)
      const out = (d, side) => d.a != null && Math.cos(d.a) * side > 0.5;
      const fromWaves = ps.some((d, i) => keys[i][0] !== crosser && out(d, Math.sign(d.x - ctx.cx) || 1));
      return ps.map((d, i) => {
        const side = Math.sign(d.x - ctx.cx) || 1, faceIn = side > 0 ? Math.PI : 0;
        if (keys[i][0] === crosser) {
          const e = { x: 2 * ctx.cx - d.x, y: d.y };
          return u => { const s = mj(u), off = -side * ctx.p.passOffset * Math.sin(Math.PI * s);
            return { x: lerp(d.x, e.x, s), y: d.y + off, a: settle(d.a, faceIn, u, 0.1) + (fromWaves ? 0 : Math.PI * mj((u - 0.7) / 0.3)) }; };
        }
        const j = ps.findIndex((q, k) => k !== i && Math.sign(q.x - ctx.cx) === side);
        if (j < 0) return () => ({ ...d });
        const e = ps[j], m = mid(d, e), r = dist(d, e) / 2, a0 = angleTo(m, d), out = side > 0 ? 0 : Math.PI;
        // Round the outside: the half circle whose middle is away from the set.
        const sweep = Math.cos(a0 + Math.PI / 2 - out) > 0 ? Math.PI : -Math.PI;
        return u => { const s = mj(u), ang = a0 + sweep * s, p = { x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang) };
          const walk = ang + Math.sign(sweep) * Math.PI / 2;
          return { ...p, a: u < 0.75 ? settle(d.a, walk, u, 0.15) : lerpAngle(walk, faceIn + (sweep > 0 ? 0 : 0), mj((u - 0.75) / 0.25)) }; };
      });
    } },
    // Arch and dive: two couples facing each other trade places; one couple (the twos unless said) raise joined
    // inside hands and pass over, spreading a little, while the other ducks under, drawing in. They end facing on.
    archDive: { group: 'four', plan(ps, call, ctx) {
      const keys = ctx.keys, archers = call.archers || '2', out = [];
      const couple = n => [0, 1, 2, 3].filter(i => keys[i][1] === n);
      const [c1, c2] = [couple('1'), couple('2')];
      if (c1.length !== 2 || c2.length !== 2) return ps.map(d => () => ({ ...d }));
      const m1 = mid(ps[c1[0]], ps[c1[1]]), m2 = mid(ps[c2[0]], ps[c2[1]]);
      for (const [cp, from, to, n] of [[c1, m1, m2, '1'], [c2, m2, m1, '2']]) {
        const dir = angleTo(from, to), arch = n === archers;
        for (const i of cp) {
          const d = ps[i], off = { x: d.x - from.x, y: d.y - from.y };
          out[i] = u => { const s = mj(u), k = arch ? 1 + 0.35 * Math.sin(Math.PI * s) : 1 - 0.6 * Math.sin(Math.PI * s);
            return { x: lerp(from.x, to.x, s) + off.x * k, y: lerp(from.y, to.y, s) + off.y * k, a: settle(d.a, dir, u, 0.15) }; };
        }
      }
      return out;
    } },
    // Cross trails: everyone passes the one across the set by the right shoulder, then the one along the set by
    // the left, ending diagonally across the hands-four from where they started, facing in.
    crossTrails: { group: 'four', plan(ps, call, ctx) {
      const c = centroid(ps);
      return ps.map(d => {
        const p1 = { x: 2 * ctx.cx - d.x, y: d.y }, e = { x: 2 * ctx.cx - d.x, y: 2 * c.y - d.y }, faceIn = e.x > ctx.cx ? Math.PI : 0;
        const path = s => ({ x: (1 - s) ** 2 * d.x + 2 * s * (1 - s) * p1.x + s * s * e.x, y: (1 - s) ** 2 * d.y + 2 * s * (1 - s) * p1.y + s * s * e.y });
        return u => { const s = mj(u), p = path(s), h = heading(path, s); return { ...p, a: u < 0.8 ? settle(d.a, h, u, 0.1) : lerpAngle(h, faceIn, mj((u - 0.8) / 0.2)) }; };
      });
    } },

    // Into a long wave down the middle of the set (Ryan): the named dancers (larks, robins, or both) step into the
    // center line, keeping the way they face. They came from opposite sides, so neighbors in the line face opposite
    // ways, toward one wall then the other. Anyone of the other role standing in the middle backs out to the side
    // they came from, and faces in. With both, the four of a hands-four share the line, evenly spaced.
    centerWave: { group: 'four', any: true, keepsFacing: true, plan(ps, call, ctx) {
      const role = call.who === 'larks' ? 'L' : call.who === 'all' ? null : 'R', half = ctx.p.partnerGap / 2;
      const faceOf = d => (d.a != null ? d.a : d.x > ctx.cx ? Math.PI : 0);
      const ty = ps.map(d => d.y), movers = ps.map((d, i) => i).filter(i => (ctx.keys[i] || '')[0] === role).sort((i, j) => ps[i].y - ps[j].y);
      // (Two of a role line up a neighbor's distance apart, so the line is evenly spaced all down the set.)
      if (role && movers.length === 2) { const my = (ps[movers[0]].y + ps[movers[1]].y) / 2; movers.forEach((i, k) => (ty[i] = my + (k - 0.5) * ctx.p.neighborGap)); }
      if (!role) {
        // Both: in order down the line (and across, where two stand level), spaced evenly about the hands-four.
        const order = ps.map((d, i) => i).sort((i, j) => ps[i].y - ps[j].y || ps[i].x - ps[j].x), cy = ps.reduce((s, d) => s + d.y, 0) / ps.length;
        const step = ctx.p.neighborGap / 2;
        order.forEach((i, k) => (ty[i] = cy + (k - (order.length - 1) / 2) * step));
      }
      return ps.map((d, i) => {
        const mine = !role || (ctx.keys[i] || '')[0] === role, inMiddle = Math.abs(d.x - ctx.cx) < 0.3, inside = Math.abs(d.x - ctx.cx) < half - 0.1;
        if (!mine && !inside) return () => ({ ...d });
        const face = faceOf(d);
        // (Facing across the set, toward one wall or the other: whichever is nearer the way they faced, say out of a star.
        // Out of an allemande, the two who turned keep that hand joined: by the left, the lower one faces the wall on
        // the right of the set, the way their left hand reaches up to the other; by the right, the other wall.)
        const joinedAt = role && movers.length === 2 && (call.joined === 'L' || call.joined === 'R') ? movers.indexOf(i) : -1;
        const across = joinedAt >= 0 ? ((joinedAt === 0) === (call.joined === 'L') ? 0 : Math.PI) : Math.cos(face) >= 0 ? 0 : Math.PI;
        if (mine) return u => ({ x: lerp(d.x, ctx.cx, mj(u)), y: lerp(d.y, ty[i], mj(u)), a: lerpAngle(face, across, mj(u)) });
        // Backing out: away from the way they face, to their side of the set, then facing in. (Anyone else standing
        // inside the set, say out of a star, steps out to the side they are on.)
        const side = inMiddle ? (Math.cos(face) >= 0 ? -1 : 1) : Math.sign(d.x - ctx.cx), ex = ctx.cx + side * half, fin = side > 0 ? Math.PI : 0;
        return u => ({ x: lerp(d.x, ex, mj(u)), y: d.y, a: lerpAngle(face, fin, mj(clamp01((u - 0.5) / 0.5))) });
      });
    } },

    // ---------- English country dance ----------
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
    // Adjust (Ryan): the named dancers (everyone, larks, robins, ones, or twos) take a little step forward, back, to
    // their left, or to their right, from where they face, and keep facing that way. Everyone else stays put.
    // A step is 0.4 m; "a little" is half that.
    adjust: { group: 'four', any: true, keepsFacing: true, plan(ps, call, ctx) {
      const role = call.who === 'larks' ? 'L' : call.who === 'robins' ? 'R' : null, num = call.who === 'ones' ? '1' : call.who === 'twos' ? '2' : null;
      const len = call.onward ? ctx.p.neighborGap : 0.4 * (call.steps || 0.5), turn = { F: 0, L: Math.PI / 2, B: Math.PI, R: -Math.PI / 2 }[call.go] || 0;
      return ps.map((d, i) => {
        const key = ctx.keys[i] || '';
        if ((role && key[0] !== role) || (num && key[1] !== num)) return () => ({ ...d });
        const f = d.a != null ? d.a : d.x > ctx.cx ? Math.PI : 0, h = f + turn;
        // Back to their side ("larks go back"): straight across to the side of the set they are on, keeping their facing.
        // (In a circle or a square, back out to the ring, along the line from its center.)
        if (call.go === 'H' && ctx.sq) { const r = Math.hypot(d.x, d.y) || 1, k = ctx.sq.R / r; return u => ({ x: lerp(d.x, d.x * k, mj(u)), y: lerp(d.y, d.y * k, mj(u)), a: f }); }
        if (call.go === 'H') { const ex = ctx.cx + (Math.sign(d.x - ctx.cx) || 1) * ctx.p.partnerGap / 2; return u => ({ x: lerp(d.x, ex, mj(u)), y: d.y, a: f }); }
        return u => { const s = len * mj(u); return { x: d.x + s * Math.cos(h), y: d.y + s * Math.sin(h), a: f }; };
      });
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
    // Right or left hand turn: take the hand at arm's length (a finger clasp) and walk around each other.
    handTurn: { group: 'pair', plan: (ps, call, ctx) => turnPair(ps, (call.side === 'L' ? 1 : -1) * call.turns * TAU, ctx.p.handHold, 0.6, ctx.p) },
    // Bentley allemande (English allemande): the robin steps forward and turns in place holding up the named hand;
    // the lark walks once around her by that shoulder, and both step back.
    bentleyAllemande: { group: 'pair', plan([lark, robin], call, ctx) {
      // The lark's circle is an oval, narrower along the line, so the couples beside have room for theirs.
      const dir = call.side === 'L' ? 1 : -1, f = angleTo(robin, lark), c = { x: robin.x + 0.2 * Math.cos(f), y: robin.y + 0.2 * Math.sin(f) };
      const a0 = angleTo(c, lark), r0 = dist(c, lark), rr = 0.5, side = ctx.p.bodyGap - 0.02;
      const turn = u => dir * TAU * trap(clamp01((u - 0.12) / 0.76), 0.2);
      const larkAt = u => ovalAt(c, a0, u < 0.12 ? lerp(r0, rr, mj(u / 0.12)) : u > 0.88 ? lerp(rr, r0, mj((u - 0.88) / 0.12)) : rr, side, turn(u));
      return [
        u => { const at = larkAt(u); return { x: at.x, y: at.y, a: settle(lark.a, angleTo(c, at) + dir * Math.PI / 2, u, 0.12) }; },
        u => { const s = u < 0.12 ? mj(u / 0.12) : u > 0.88 ? mj((1 - u) / 0.12) : 1;
          return { x: lerp(robin.x, c.x, s), y: lerp(robin.y, c.y, s), a: settle(robin.a, angleTo(c, larkAt(u)), u, 0.12) }; },
      ];
    } },
    // Hey for three: the three dancers on each side of the set weave a figure eight along it, passing alternate
    // shoulders; the top dancer starts down toward the middle. A half hey swaps the ends.
    heyThree: { group: 'four', any: true, plan(ps, call, ctx) {
      const out = ps.map(d => () => d);
      for (const sideSign of [-1, 1]) {
        const idx = ps.map((d, i) => i).filter(i => Math.sign(ps[i].x - ctx.cx) === sideSign);
        if (idx.length === 3) Object.assign(out, heyThreeOnSide(ps, idx, sideSign, call.parallel && sideSign > 0 ? { ...call, side: call.side === 'L' ? 'R' : 'L' } : call));
      }
      return out;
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
    // Basket swing: the four (or the whole square) close in, arms round each other, and buzz-step round to the left.
    basket: { group: 'four', any: true, plan(ps, call, ctx) {
      const n = ps.length, r = Math.max(0.36, 0.24 / Math.sin(Math.PI / n)), turns = Math.max(1, Math.round((call.beats - 2) / (n > 4 ? 6 : 3.2)));
      return ringPlan(ps, -TAU * turns, r, ang => ang + Math.PI, false, true);
    } },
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

