  // Pass the ocean (pass the sea): from couples on the sides, pass through across; the right-hand dancers (left-hand
  // for the sea) hook in the middle and turn a quarter to be the centers, the others go on across and take hands
  // with the one they were standing beside. Ends in a right-handed (left-handed) wave of four.
  figure('passOcean', {
    name: 'Pass the ocean',
    about: 'From couples on the sides: pass through across the set; the right-hand dancers hook left hands in the middle and turn to be the centers, while the others go on across and take right hands with the one they were standing beside. Ends in a right-handed wave of four.',

    group: 'four',
    path(dancers, move, around) {
      const sea = move.side === 'L', keys = around.keys;
      // The centers: whoever stands on the right (left for the sea) of the couple on each side.
      const sides = [-1, 1].map(sg => [0, 1, 2, 3].filter(i => Math.sign(dancers[i].x - around.cx) === sg));
      const centerOf = on => { if (on.length !== 2) return null; const F = dancers[on[0]].x > around.cx ? Math.PI : 0, r = { x: Math.sin(F), y: -Math.cos(F) };
        const proj = i => (dancers[i].x - around.cx) * r.x + dancers[i].y * r.y; return on.slice().sort((a, b) => proj(b) - proj(a))[sea ? 1 : 0]; };
      const cs = sides.map(centerOf);
      if (cs.includes(null)) return intoWave(dancers, waveTargets(dancers, keys, around, { kind: 'short', hand: sea ? 'L' : 'R' }));
      const beside = i => sides.find(on => on.includes(i)).find(j => j !== i);
      const t = waveTargets(dancers, dancers.map((d, i) => (cs.includes(i) ? 'R' : 'L') + i), around, { kind: 'short', hand: sea ? 'L' : 'R', centers: 'R', pair: (e, c) => beside(e) === c });
      return dancers.map((d, i) => { const e = t[i], head = angleTo(d, e), off = (sea ? -1 : 1) * 0.15;
        return u => { const s = mj(u), b = off * Math.sin(Math.PI * s);
          return { x: lerp(d.x, e.x, s) + Math.sin(head) * b, y: lerp(d.y, e.y, s) - Math.cos(head) * b, a: u < 0.7 ? settle(d.a, head, u, 0.2) : lerpAngle(head, e.a, mj((u - 0.7) / 0.3)) }; }; });
    },
    hands: waveHolds('passOcean', 0.75),
    how: 'Pass right shoulders with the one facing you and join hands in a wave with those beside you.',

    beats: 4,
    difficulty: 0.6,

    editor: { family: 9, say: 'Pass the ocean', recognize: /pass the ocean/, setup: '(8) Neighbor swing' },
    picture: { words: 'pass across into a wave',
      draw(g, { wave4 }) { wave4(g, 82, 'lrrl', 0.6).go('n', '20,22 50,14 80,22', { free: true }).go('n', '80,38 50,46 20,38', { free: true }); } },
    lesson: {
      steps: [
        [1, 'Pass right shoulders with the one across from you.'],
        [2, 'Turn a quarter toward the one beside you.'],
        [4, 'Join hands in a wave of four.'],
      ],
      end: 'In a wave of four across the set.',
      tip: 'Pass, turn, touch: three small things in four beats.',
    },
    pet: 'formWave',

    versions: {
      'Pass the sea': {
        about: 'The mirror image of pass the ocean: pass left shoulders, the left-hand dancers become the centers holding right hands, ending in a left-handed wave of four.',
        editor: { family: 9, say: 'Pass the sea', recognize: /pass the sea/, setup: '(8) Neighbor swing' },
        picture: { words: 'pass by the left into a wave',
          draw(g, { wave4 }) { wave4(g, 82, 'lrrl', 0.6).go('n', '80,22 50,14 20,22', { free: true }).go('n', '20,38 50,46 80,38', { free: true }); } },
        lesson: {
          steps: [
            [1, 'Pass left shoulders with the one across from you.'],
            [2, 'Turn a quarter toward the one beside you.'],
            [4, 'Join hands in a wave of four.'],
          ],
          end: 'In a wave of four, the other way round from pass the ocean.',
          tip: 'The same as pass the ocean, by the other shoulder.',
        },
      },
    },
  });
