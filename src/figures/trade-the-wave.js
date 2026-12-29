  // Trade the wave (a wave of four): those facing the same way trade, stepping forward and curving round toward
  // each other, passing right shoulders; ends become centers and the wave changes hands.
  figure('tradeWave', {
    name: 'Trade the wave',
    about: 'From a wave of four, the dancers facing the same way trade places, stepping forward and curving round toward each other, passing right shoulders. Ends become centers, everyone faces the other way, and the wave changes hands.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      const idx = [0, 1, 2, 3], out = dancers.map(d => () => d);
      for (const i of idx) {
        const j = idx.find(k => k !== i && Math.abs(wrap((dancers[k].a || 0) - (dancers[i].a || 0))) < 0.8);
        if (j == null) continue;
        const d = dancers[i], e = dancers[j], F = d.a || 0, fw = { x: Math.cos(F), y: Math.sin(F) };
        // Passing right shoulders: of the two, the one travelling toward its right goes wide.
        const goingRight = (e.x - d.x) * Math.sin(F) - (e.y - d.y) * Math.cos(F) > 0, depth = goingRight ? 0.95 : 0.4;
        const path = s => ({ x: lerp(d.x, e.x, s) + fw.x * depth * Math.sin(Math.PI * s), y: lerp(d.y, e.y, s) + fw.y * depth * Math.sin(Math.PI * s) });
        // They finish facing exactly the other way, ready for the new wave.
        out[i] = u => { const s = mj(u), p = path(s), a = settle(d.a, heading(path, Math.min(0.98, Math.max(0.02, s))), u, 0.1);
          return { ...p, a: u < 0.8 ? a : lerpAngle(a, F + Math.PI, mj((u - 0.8) / 0.2)) }; };
      }
      return out;
    },
    hands: waveHolds('tradeWave', 0.85),
    handsUp: 1.24,

    beats: 6,
    difficulty: 0.6,

    editor: { family: 9, say: 'Trade the wave', recognize: /trade the wave/, setup: '(4) Form a wave of four (NR, WL)' },
    picture: { words: 'hand turns swap the wave',
      draw(g, { wave4 }) { wave4(g, 50, 'lrrl', 0.6).go('l', '93,72 78,88 52,88 37,74').go('l', '7,28 22,12 48,12 63,26'); } },
    lesson: {
      steps: [
        [1, 'Let go and walk forward out of the wave, curving round toward the person who was beside you.'],
        [3, 'Trade places, passing by the right shoulder.'],
        [5, 'Join hands in a new wave, the other way round.'],
      ],
      end: 'In a wave again, in a new place.',
      tip: 'Look for the empty hand: that’s where you’re going.',
    },
  });
