  // Promenade around the set (Becket and contra: "partners promenade counterclockwise around the set one place to
  // meet new neighbors"): each couple, side by side in promenade hold, walks round the hands-four's center, a
  // quarter of the way for each place (counter-clockwise unless said). A couple facing across first wheels to face
  // the way they're going, comes in close beside each other, and keeps the lark on the left. After one place the
  // couples stand at the top and bottom of the old hands-four, half a set apart from the couple beyond, and face
  // out to meet them (or back in, if the call doesn't send them to new neighbors).
  figure('promenadeAround', {
    name: 'Promenade around the set',
    about: 'Side by side in promenade hold, couples walk around the set, counter-clockwise unless the caller says, as many places as named, to meet new neighbors.',

    group: 'four',
    path(dancers, move, around) {
      if (around.sq) return FIGURES.promenade.plan(dancers, move, around);
      const c = centroid(dancers), out = dancers.map(d => () => d), P = around.p, dir = move.dir || 1, th = dir * (move.turns || 0.25) * TAU;
      const r1 = Math.max(0.35, P.neighborGap - P.partnerGap / 2), close = 0.5;
      for (const [i, j] of promenadePairs(dancers, around, move.who)) {
        const m0 = mid(dancers[i], dancers[j]), r0 = Math.max(0.3, dist(c, m0)), phi0 = angleTo(c, m0), w0 = dist(dancers[i], dancers[j]);
        const F0 = facingOf(dancers[i], dancers[j], around), Fend = phi0 + th + (move.meet === false ? Math.PI : 0);
        // In a Becket set (partners side by side on one side) "one place" is half a place along their own side:
        // couples on the right go up and on the left down (counter-clockwise), so new neighbors stand on the
        // diagonal, and turn a little to face them. (The robins of the two couples end level with each other.)
        if (Math.abs(dancers[i].x - dancers[j].x) < 0.4 && Math.abs(m0.x - around.cx) > 0.3) {
          const sgn = dir * Math.sign(m0.x - around.cx), m1 = { x: m0.x, y: m0.y + sgn * (move.turns || 0.25) * 4 * P.neighborGap / 2 };
          const F1 = move.meet === false ? F0 : angleTo(m1, { x: 2 * around.cx - m1.x, y: m1.y + sgn * P.neighborGap });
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
    },
    hands: (dancers, move, around) => around.sq ? HOLDS.promenade(dancers, move, around) : promenadePairs(dancers, around, move.who).flatMap(([l, r]) => [hold(l, 'R', r, 'R', 0.15, 0.85), hold(l, 'L', r, 'L', 0.15, 0.85)]),
    handsCross: true,
    how: 'Skaters’ hold, side by side: walk around as a couple.',

    beats: { onceRound: 32 },
    difficulty: 0.2,

    choices: { who: ['partners', 'neighbors'], side: 'rot', amount: 'places' },
    usual: { who: 'partners', side: 'L', amount: 0.25, meet: true },
    editor: { family: 8,
      say: (m, { whoWord, SIDES }) => { const n = Math.round(m.amount * 4); return `${whoWord(m)} promenade around the set ${SIDES.rot.words[m.side === 'R' ? 1 : 0]} ${n} place${n === 1 ? '' : 's'}${m.meet ? ' to meet new neighbors' : ''}`; },
      recognize: /promenade.*around (the )?set/, setup: 'pair' },
    // (The picture is mirrored for the other way round, but the lark stays on the left, so then the roles swap.)
    picture: { words: 'couples walk round the set', side: 'L', mirror: 'x',
      draw(g, { both2, ring, PIC }, m) { const [a, b] = m.side === 'R' ? ['l', 'r'] : ['r', 'l']; g.hands(50, 13, 50, 37).hands(50, 63, 50, 87).at(a, 50, 13, 180, PIC.four).at(b, 50, 37, 180, PIC.four).at(b, 50, 63, 0, PIC.four).at(a, 50, 87, 0, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 40, -125, -228)); } },
    lesson: {
      steps: [
        [1, 'Side by side with {them} on your right, take both hands in front of you: right in right, left in left.', 'Side by side, with {them} on your left, take both hands in front of you: right in right, left in left.'],
        [2, 'Walk around the set together, {T}.'],
        [7, 'Turn in together at your new place.'],
      ],
      end: 'Along the set, side by side, facing new neighbors.',
      tip: 'Whoever is nearer the middle takes smaller steps, so that you stay side by side.',
    },
    pet: 'promenade',
  });
