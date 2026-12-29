  // Dixie twirl (the glossary): a line of four turns round without letting go. As couples it is a California
  // twirl: the centers make an arch, the right-hand couple goes under it while the left-hand couple walks forward
  // round them, each couple turning half round, so the whole line ends reversed, facing the other way.
  figure('dixieTwirl', {
    name: 'Dixie twirl',
    about: 'A line of four turns around without letting go of hands: as couples, a California twirl. The centers make an arch; the right-hand couple goes under it while the left-hand couple walks forward around them, and the line ends facing the other way.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), F = dancers[0].a != null ? dancers[0].a : -Math.PI / 2, fwd = { x: Math.cos(F), y: Math.sin(F) }, right = { x: Math.sin(F), y: -Math.cos(F) };
      const along = d => (d.x - c.x) * right.x + (d.y - c.y) * right.y, order = [0, 1, 2, 3].sort((a, b) => along(dancers[a]) - along(dancers[b]));
      const out = [];
      // Each couple draws in close as it turns, and the couple going over loops out in front far enough to clear the other.
      for (const [pair, spin, bulge] of [[order.slice(0, 2), -1, 0.8], [order.slice(2), 1, -0.15]]) {   // left couple over (clockwise), right couple under
        const m0 = mid(dancers[pair[0]], dancers[pair[1]]), m1 = { x: 2 * c.x - m0.x, y: 2 * c.y - m0.y };
        for (const i of pair) {
          const d = dancers[i], off = { x: d.x - m0.x, y: d.y - m0.y }, r0 = Math.hypot(off.x, off.y);
          out[i] = u => { const s = mj(u), th = spin * Math.PI * s, b = bulge * Math.sin(Math.PI * s), k = r0 ? tuckR(r0, th, around.p) / r0 : 1;
            return { x: lerp(m0.x, m1.x, s) + fwd.x * b + k * (off.x * Math.cos(th) - off.y * Math.sin(th)), y: lerp(m0.y, m1.y, s) + fwd.y * b + k * (off.x * Math.sin(th) + off.y * Math.cos(th)), a: F + th }; };
        }
      }
      return out;
    },
    hands: dancers => lineHolds(dancers, dancers[0].a != null ? dancers[0].a : -Math.PI / 2, 0, 1),
    handsUp: 'overhead',
    handsCross: true,

    beats: 4,
    difficulty: 0.6,

    editor: { family: 5, say: 'Dixie twirl', recognize: /dixie twirl/, setup: '(8) Down the hall in a line of four' },
    picture: { words: 'ends cross and turn the line',
      draw(g, { LINE, joined4, PIC }) { joined4(g); LINE.forEach((x, i) => g.at('lrlr'[i], x, 50, -90, PIC.four)); g.go('r', '93,64 78,80 50,86 22,80 8,68').go('l', '7,32 22,18 50,12 78,18 92,30'); } },
    lesson: {
      steps: [
        [1, 'In a line of four with hands joined, the middle pair raise an arch.'],
        [2, 'One end leads across and under the arch while the other end walks around the front.'],
        [4, 'Unwind into a line of four facing the other way.'],
      ],
      end: 'In a line of four, facing the other way.',
      tip: 'Never let go. If you’re in a knot, you let go.',
    },
  });
