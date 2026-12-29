  // Chevron (English, from the tutorial's animation): one pair of corners (first corners by default) cross
  // diagonally, passing by the named shoulder; the other pair cast round the outside of their own side into the
  // crossers' places, while the crossers back straight across the set into the casters' places. In a proper
  // set this progresses the couples.
  figure('chevron', {
    name: 'Chevron',
    about: 'English: one pair of corners (usually first corners) cross diagonally by the named shoulder; the other pair cast round the outside of their own side into the crossers\' places while the crossers back straight across into theirs. In a proper set, the couples end progressed.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, first = keys.indexOf(move.who === 'secondCorners' ? 'R1' : 'L1');
      const out = dancers.map(d => () => d), side = move.side === 'L' ? -1 : 1, P = around.p;
      if (first < 0) return out;
      // The crossers are diagonally opposite (in a proper set, the named corners).
      const sideOf = i => Math.sign(dancers[i].x - around.cx), diag = [0, 1, 2, 3].find(i => sideOf(i) !== sideOf(first) && Math.abs(dancers[i].y - dancers[first].y) > 0.3);
      if (diag == null) return out;
      const cross = [first, diag], cast = [0, 1, 2, 3].filter(i => !cross.includes(i));
      // Everyone starts facing across the set.
      const across = i => (dancers[i].a != null ? dancers[i].a : sideOf(i) > 0 ? Math.PI : 0);
      for (const i of cross) {
        const d = dancers[i], X = dancers[cross.find(j => j !== i)], head = angleTo(d, X);
        // Then back up across the set to the caster's place at this end (who started level with X).
        const back = dancers[cast.find(j => Math.abs(dancers[j].y - X.y) < 0.3)] || d, faceBack = angleTo(back, X);
        out[i] = u => {
          if (u < 0.45) { const s = mj(u / 0.45), b = side * P.passOffset * Math.sin(Math.PI * s);
            return { x: lerp(d.x, X.x, s) + Math.sin(head) * b, y: lerp(d.y, X.y, s) - Math.cos(head) * b, a: lerpAngle(across(i), head, mj(u / 0.12)) }; }
          const s = mj((u - 0.5) / 0.45);
          return { x: lerp(X.x, back.x, s), y: lerp(X.y, back.y, s), a: lerpAngle(head, faceBack, mj((u - 0.45) / 0.15)) };
        };
      }
      for (const i of cast) {
        const d = dancers[i], T = dancers[cross.find(j => Math.sign(dancers[j].x - around.cx) === Math.sign(d.x - around.cx))] || d, outw = Math.sign(d.x - around.cx) || 1;
        const path = s => ({ x: lerp(d.x, T.x, s) + outw * 0.45 * Math.sin(Math.PI * s), y: lerp(d.y, T.y, s) });
        out[i] = u => { const s = mj(clamp01((u - 0.25) / 0.65)), p = path(s);
          return { ...p, a: lerpAngle(across(i), heading(path, Math.max(0.02, s)), mj((u - 0.25) / 0.15)) }; };
      }
      return out;
    },

    beats: 8,
    difficulty: 0.75,

    choices: { who: ['firstCorners', 'secondCorners'], side: 'pass' },
    usual: { who: 'firstCorners', side: 'R' },
    editor: { family: 2, say: '{who} chevron, crossing by the {side}', recognize: /chevron/, english: true },
    picture: { words: 'cross, then move along',
      draw(g, { PIC }) { g.at('l', 14, 16, 35).at('r', 86, 16, 180, PIC.few, { faint: true }).go('l', '30,32 60,48 76,68 62,86 22,86'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Wait a beat, then walk forward on the diagonal, passing the other corner by the {S} shoulder in the middle.', 'Wait while the other corners cross in the middle.'],
        [4, 'Arrive on the other side, still facing the way you were.', 'Turn out, and walk around the outside toward the place beside you.'],
        [5, 'Back straight across to your own side of the set.', 'Come in to that place.'],
        [8, 'Settle, facing in.', 'Turn to face in.'],
      ],
      end: 'Everyone has traded places with the one beside them.',
      tip: 'The path of the ones who cross is a V lying on its side: forward on the slant, straight back.',
    },
  });
