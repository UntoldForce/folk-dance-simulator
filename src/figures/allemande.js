  // Allemande, and the arm turn: the same walk round each other, by the elbow.
  figure('allemande', {
    name: 'Allemande',
    about: 'Face each other as you meet and join hands palm to palm, fingers up, then walk around each other. Allemande right turns clockwise, left counter-clockwise. Once and a half trades places.',

    group: 'pair',
    path([p, q], call, ctx) {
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
    },
    // (Held from when they've come together, a fifth of the way in, as the path has it, until they part.)
    hands: (ps, call) => sameHand(handOf(call, ps[0], ps[1]), 0.2, 0.8)(ps),
    handsNamed: call => bothGive(namedHand(call)),
    handsUp: 1.2,
    eyesOn: true,
    onDiagonal: true,
    how: 'Hands join palm to palm, fingers up, elbows bent and close to the body; lean back a little against each other and walk forward around each other, the joined hands at the middle.',

    beats: { onceRound: 16 / 3 },   // (8 beats is 1½)
    difficulty: 0.15,

    choices: { who: 'anyPair', side: 'hand', amount: 'turns' },
    usual: { who: 'neighbors', side: 'R', amt: 1 },
    editor: { cat: 1, say: '{who} allemande {side} {amt}' },
    picture: { words: 'hold hands, walk round', side: 'R', mirror: 'x',
      draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g.hands(50, 24, 50, 76), [a, b]).at(a, 50, 16, 0).at(b, 50, 84, 180); } },
    lesson: {
      s: [
        [1, 'Step toward {them} and join {S} hands: palm to palm, fingers up, elbow bent.'],
        [2, 'Walk forward around each other, {T}. Lean back just a little, so you can both feel the weight.'],
        [6, 'Ease the hold and look for where you go next.'],
      ],
      end: 'Once around brings you back to where you began; once and a half trades your places.',
      tip: 'Give a little weight and get a little back: that is what makes it turn. Keep your thumb out of it, and never squeeze.',
    },
    pet: ['No thumbs! Thumbs are for hitchhiking.', 'Mind the wrists. Wrists are friends.', 'Round and round by the hand. I have no hands. I have dreams.', 'Hands at elbow height! Nobody’s pouring tea.', 'It’s a handshake that got carried away.'],

    versions: {
      'Arm turn': {
        code: 'armTurn',
        about: 'Link arms and turn around each other, much like an allemande.',
        path: (ps, call, ctx) => FIGURES.allemande.plan(ps, { ...call, hand: call.side }, ctx),
        hands: (ps, call) => sameHand(call.side, 0.12, 0.88)(ps),
        handsNamed: call => bothGive(call.side),
        handsUp: 1.08,
        onDiagonal: false,
        how: 'Hook elbows (or hold forearms) and walk forward around each other.',
        beats: { onceRound: 6 },
        difficulty: 0.1,
        editor: { cat: 1, beats: 8, say: '{who} arm {side} {amt}', re: /\barm (right|left)|arm turn/ },
        picture: { words: 'link elbows, walk round', side: 'R', mirror: 'x',
          draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g.hands(50, 32, 50, 68, 9), [a, b], 38, -40).at(a, 50, 28, 0).at(b, 50, 72, 180); } },
        lesson: {
          s: [
            [1, 'Link {S} elbows with {them}, or hold each other’s forearm.'],
            [2, 'Walk forward around each other, {T}.'],
            [7, 'Let go and step back to place.'],
          ],
          end: 'Back where you began, once around.',
          tip: 'Hold your own weight up, and keep the elbow soft.',
        },
      },
    },
  });
