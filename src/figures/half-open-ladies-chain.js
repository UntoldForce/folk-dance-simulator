  // Half open ladies chain (English): the robins pull by right in the middle and go on to the lark's place on the
  // far side, while each lark walks a small loop along his side (round the outside first), away from his place and back;
  // halfway round he takes the arriving robin's left hand and they turn half. Larks end home; robins end
  // diagonally across from where they started.
  figure('openChain', {
    name: 'Half open ladies chain',
    about: 'English: the robins meet in the middle and pull by right, going on to the far side. Each lark walks a small counter-clockwise loop along the side, away from home and back, and halfway round takes the arriving robin by the left hand to turn them half. Larks end home; robins end diagonally across from where they started.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, mover = move.who === 'larks' ? 'L' : 'R', dir = mover === 'R' ? 1 : -1, P = around.p, C = centroid(dancers);
      const out = dancers.map(d => u => ({ ...d, a: d.a })), idx = [0, 1, 2, 3], movers = idx.filter(i => keys[i][0] === mover);
      if (movers.length !== 2) return out;
      for (const m of movers) {
        const other = movers.find(o => o !== m), side = Math.sign(dancers[other].x - around.cx);
        const t = idx.find(i => keys[i][0] !== mover && Math.sign(dancers[i].x - around.cx) === side);
        if (t == null) continue;
        const A = dancers[t], B = dancers[other], Ms = mid(A, B), r = dist(A, B) / 2, angA = angleTo(Ms, A), d = dancers[m];
        // The lark's loop goes round the outside of the set first (as in the tutorial's animation), keeping the
        // middle clear for the robins; the turn carries on the same way round.
        const way = Math.sign(Math.cos(angA + Math.PI / 2)) === Math.sign(Ms.x - around.cx) ? 1 : -1;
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
    },
    hands: (dancers, move, around) => {
      const mover = move.who === 'larks' ? 'L' : 'R', h = mover === 'R' ? 'R' : 'L', g = mover === 'R' ? 'L' : 'R', movers = dancers.map((d, i) => i).filter(i => roleAt(around, i) === mover);
      if (movers.length !== 2) return [];
      const out = [hold(movers[0], h, movers[1], h, 0.18, 0.34)];
      for (const m of movers) {
        const other = movers.find(o => o !== m), t = dancers.map((d, i) => i).find(i => roleAt(around, i) !== mover && Math.sign(dancers[i].x - around.cx) === Math.sign(dancers[other].x - around.cx));
        if (t != null) out.push(hold(m, g, t, g, 0.45, 1));
      }
      return out;
    },
    how: 'The chainers pull by with right hands, then take left hands with the one across and turn around them, without a hand at the back.',

    beats: 8,
    difficulty: 0.6,

    editor: { family: 6, say: 'Half open ladies chain', recognize: /open (ladies|robins|women)'? chain/, english: true },
    picture: { words: 'robins cross, open turn',
      draw: (g, { chainPic }) => chainPic(g.flip('y'), 'r', 'l') },
    lesson: {
      steps: [
        [1, 'Turn away and walk a little loop along your side, out of your place and back.', 'Walk to the middle and pull by right hands with the other robin.'],
        [4, 'Take the arriving robin by the left hand.', 'Give your left hand to the lark on the far side.'],
        [5, 'Turn them half around.', 'Turn half around with them.'],
        [8, 'Finish in your own place, facing in.'],
      ],
      end: 'Larks home; robins on the other side of the set.',
      tip: 'Open means no hand on the back: just the left hands.',
    },
    pet: 'chain',
  });
