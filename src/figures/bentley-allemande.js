  // Bentley allemande (English allemande): the robin steps forward and turns in place holding up the named hand;
  // the lark walks once around her by that shoulder, and both step back.
  figure('bentleyAllemande', {
    name: 'Bentley allemande',
    about: 'An English allemande: the robin steps forward and holds up the named hand while the lark walks once around them by that shoulder, holding that hand; then both step back.',

    group: 'pair',
    path([lark, robin], call, ctx) {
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
    },
    hands: (ps, call) => sameHand(call.side, 0.1, 0.9)(ps),
    handsNamed: call => bothGive(call.side),
    handsUp: 1.2,
    eyesOn: true,
    how: 'One holds up the named hand and stands; the other takes it and walks around them by that shoulder; then both step back.',

    beats: 8,
    difficulty: 0.7,

    choices: { who: 'anyPair', side: 'hand' },
    usual: { who: 'partners', side: 'R' },
    editor: { cat: 1, beats: 8, say: '{who} Bentley allemande {side}', re: /bentley/, ecd: true },
    picture: { words: 'one walks round the other', side: 'R', mirror: 'y',
      draw(g, { pairOf, ring }, m) { const [a, b] = pairOf(m); g.hands(14, 50, 56, 50).go(a, ring(56, 50, 35, -160, 130)).at(b, 56, 50, 90).at(a, 14, 50, -90); } },
    lesson: {
      s: [
        [1, 'Take the hand held up for you, and start walking around {them}.', 'Hold up your {S} hand and stand still.'],
        [3, 'Walk all the way around them, {S} shoulder toward them.', 'Turn your head to follow as they walk around you.'],
        [7, 'Let go, and both step back.'],
      ],
      end: 'Both back where you began.',
      tip: 'The one in the middle is a post: tall, still, and a little amused.',
    },
    pet: 'allemande',
  });
