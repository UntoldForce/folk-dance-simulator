  // Orbit (the outside of an allemande orbit: "larks allemande left 1½ while the robins orbit clockwise ½"): walk
  // forward round the outside of the group, the named way, as far as it says (half by default).
  figure('orbit', {
    name: 'Orbit',
    about: 'While the other two turn in the middle, walk around the outside of them, the way named, usually half way round to trade places.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      const c = centroid(dancers), dir = move.side === 'L' ? 1 : -1, sweep = dir * (move.turns || 0.5) * TAU;
      return dancers.map(d => {
        const a0 = angleTo(c, d), r0 = Math.max(dist(c, d), 0.75);
        return u => { const ang = a0 + sweep * trap(u, 0.15), r = lerp(dist(c, d), r0, Math.sin(Math.PI * u) ** 0.5);
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: u > 0.85 ? lerpAngle(ang + dir * Math.PI / 2, ang + Math.PI, mj((u - 0.85) / 0.15)) : settle(d.a, ang + dir * Math.PI / 2, u, 0.15) }; };
      });
    },
    hands: 'none',
    how: 'Walk around the one named, while they do the same.',

    beats: { onceRound: 12 },
    difficulty: 0.5,

    choices: { who: ['robins', 'larks'], side: 'rot', amount: 'half' },
    usual: { who: 'robins', side: 'R', amount: 0.5 },
    editor: { family: 5, say: '{who} orbit {side} {amount}', recognize: /\borbit/ },
    picture: { words: 'go round outside the others', side: 'R', mirror: 'x',
      draw(g, { pairOf, both2, ring, PIC }, m) { const k = pairOf(m)[0], o = k === 'l' ? 'r' : 'l'; g.hands(36, 50, 64, 50).at(o, 36, 50, -90, 0.6, { faint: true }).at(o, 64, 50, 90, 0.6, { faint: true }).at(k, 50, 13, 0, PIC.few).at(k, 50, 87, 180, PIC.few); both2(g, [k, k], ring(50, 50, 38, -40, 52)); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Let go, and walk around the outside of the pair in the middle, {T}.', 'Turn each other in the middle while the others walk around you.'],
        [4, 'Carry on around the outside, to the far side.', 'Keep turning: you have more turns than you think.'],
        [8, 'Arrive on the other side, and face in.', 'Let go, and come out to the side.'],
      ],
      end: 'Half way puts the ones outside on the far side of the set.',
      tip: 'Outside, take long steps; inside, short ones. The trick is to arrive together.',
    },
    pet: ['One in the middle, one going round. You’re a tiny moon!'],
  });
