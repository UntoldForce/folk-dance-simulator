  // Into a long wave down the middle of the set (Ryan): the named dancers (larks, robins, or both) step into the
  // center line, keeping the way they face. They came from opposite sides, so neighbors in the line face opposite
  // ways, toward one wall then the other. Anyone of the other role standing in the middle backs out to the side
  // they came from, and faces in. With both, the four of a hands-four share the line, evenly spaced.
  figure('centerWave', {
    name: 'Long wave in the middle',
    about: 'The named dancers (robins unless said) step into the middle of the set, keeping the way they face, and take hands in a long wave down the center; the others stay on the sides. Usually followed by a balance in the wave.',

    group: 'four',
    anyNumber: true,
    keepsFacing: true,
    path(dancers, move, around) {
      const role = move.who === 'larks' ? 'L' : move.who === 'all' ? null : 'R', half = around.p.partnerGap / 2;
      const faceOf = d => (d.a != null ? d.a : d.x > around.cx ? Math.PI : 0);
      const ty = dancers.map(d => d.y), movers = dancers.map((d, i) => i).filter(i => (around.keys[i] || '')[0] === role).sort((i, j) => dancers[i].y - dancers[j].y);
      // (Two of a role line up a neighbor's distance apart, so the line is evenly spaced all down the set.)
      if (role && movers.length === 2) { const my = (dancers[movers[0]].y + dancers[movers[1]].y) / 2; movers.forEach((i, k) => (ty[i] = my + (k - 0.5) * around.p.neighborGap)); }
      if (!role) {
        // Both: in order down the line (and across, where two stand level), spaced evenly about the hands-four.
        const order = dancers.map((d, i) => i).sort((i, j) => dancers[i].y - dancers[j].y || dancers[i].x - dancers[j].x), cy = dancers.reduce((s, d) => s + d.y, 0) / dancers.length;
        const step = around.p.neighborGap / 2;
        order.forEach((i, k) => (ty[i] = cy + (k - (order.length - 1) / 2) * step));
      }
      return dancers.map((d, i) => {
        const mine = !role || (around.keys[i] || '')[0] === role, inMiddle = Math.abs(d.x - around.cx) < 0.3, inside = Math.abs(d.x - around.cx) < half - 0.1;
        if (!mine && !inside) return () => ({ ...d });
        const face = faceOf(d);
        // (Facing across the set, toward one wall or the other: whichever is nearer the way they faced, say out of a star.
        // Out of an allemande, the two who turned keep that hand joined: by the left, the lower one faces the wall on
        // the right of the set, the way their left hand reaches up to the other; by the right, the other wall.)
        const joinedAt = role && movers.length === 2 && (move.joined === 'L' || move.joined === 'R') ? movers.indexOf(i) : -1;
        const across = joinedAt >= 0 ? ((joinedAt === 0) === (move.joined === 'L') ? 0 : Math.PI) : Math.cos(face) >= 0 ? 0 : Math.PI;
        if (mine) return u => ({ x: lerp(d.x, around.cx, mj(u)), y: lerp(d.y, ty[i], mj(u)), a: lerpAngle(face, across, mj(u)) });
        // Backing out: away from the way they face, to their side of the set, then facing in. (Anyone else standing
        // inside the set, say out of a star, steps out to the side they are on.)
        const side = inMiddle ? (Math.cos(face) >= 0 ? -1 : 1) : Math.sign(d.x - around.cx), ex = around.cx + side * half, fin = side > 0 ? Math.PI : 0;
        return u => ({ x: lerp(d.x, ex, mj(u)), y: d.y, a: lerpAngle(face, fin, mj(clamp01((u - 0.5) / 0.5))) });
      });
    },
    hands: (dancers, move, around) => middleLine(FIGURES.centerWave.plan(dancers, move, around).map(f => f(1)), around.cx).map(([i, j]) => hold(i, 'near', j, 'near', 0.7, 1)),

    beats: 4,
    difficulty: 0.5,

    choices: { who: ['robins', 'larks', 'all'] },
    usual: { who: 'robins' },
    editor: { family: 9, say: m => `${m.who === 'larks' ? 'Larks' : m.who === 'all' ? 'Everyone' : 'Robins'} dance in to a long wave in the center`,
      recognize: /long[\s-]wav(e|es|y[\s-]lines?)\b.*\b(center|centre|middle)\b|\b(center|centre|middle)\b.*\blong[\s-]wav(e|es|y[\s-]lines?)\b/ },
    picture: { words: 'walk in to a line in the middle',
      draw(g, { pairOf, both2 }, m) { const [k] = pairOf(m), o = k === 'l' ? 'r' : 'l'; g.hands(50, 10, 50, 90).at(k, 4, 28, 0, 0.6).at(k, 96, 72, 180, 0.6).at(o, 94, 28, 180, 0.6, { faint: true }).at(o, 6, 72, 0, 0.6, { faint: true }); both2(g, [k, k], '21,28 34,28'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Walk forward into the middle of the set, between the lines.', 'Stand still.'],
        [3, 'Take hands in one long wave, all the way along the set.', 'Look who has arrived in front of you.'],
      ],
      end: 'One role in a long wave in the middle; the others at the sides.',
      tip: 'Go no further than the middle: the one across is coming too.',
    },
    pet: 'formWave',
  });
