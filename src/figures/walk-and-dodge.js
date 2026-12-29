  // Walk and dodge (long waves): those facing in walk straight across and stay facing out; those facing out
  // sidestep (dodge) into the place beside them, still facing out.
  figure('walkDodge', {
    name: 'Walk and dodge',
    about: 'In long waves: those facing in walk straight across the set; those facing out sidestep into the place beside them. Everyone ends facing out.',

    group: 'four',
    keepsFacing: true,
    path(dancers, move, around) {
      return dancers.map((d, i) => {
        const F = d.a == null ? 0 : d.a, inward = Math.cos(F) * (around.cx - d.x) > 0;
        const e = inward ? { x: 2 * around.cx - d.x, y: d.y } : dancers[dancers.map((q, k) => k).filter(k => k !== i && Math.sign(dancers[k].x - around.cx) === Math.sign(d.x - around.cx))[0]] || d;
        return u => { const s = mj(u); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, u, 0.15) }; };
      });
    },
    hands: waveHolds('walkDodge', 0.85),

    beats: 4,
    difficulty: 0.75,

    editor: { family: 9, say: 'Walk and dodge', recognize: /walk and dodge/, setup: '(4) Form long waves (NR, robins face in)' },
    picture: { words: 'some walk across, some sidestep',
      draw(g, { both2, PIC }) { g.at('r', 15, 15, 0, PIC.few).at('l', 85, 15, 0, PIC.few).at('r', 85, 85, 180, PIC.few).at('l', 15, 85, 180, PIC.few); both2(g, ['r', 'r'], '36,15 72,15'); both2(g, ['l', 'l'], '85,30 85,72'); } },
    lesson: {
      steps: [
        [1, 'If you face in, walk straight across. If you face out, step sideways into the place they leave.'],
        [3, 'Settle, facing the same way as you were.'],
      ],
      end: 'Walkers are across the set; dodgers are one place along.',
      tip: 'Walkers walk, dodgers dodge: know which you are before the music gets there.',
    },
  });
