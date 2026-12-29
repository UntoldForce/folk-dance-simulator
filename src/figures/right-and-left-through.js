  // Right and left through: pass the person across by the right shoulder, then courtesy turn
  // with the one you crossed beside, ending facing in on the other side.
  figure('rightLeftThrough', {
    name: 'Right and left through',
    about: 'Pass the person across by the right shoulder, then courtesy turn with the one you crossed beside, ending facing in on the other side.',

    group: 'four',
    path(dancers, move, around) {
      const P = around.p, c = centroid(dancers), out = [], keys = around.keys, yOn = sideY(dancers, around, move, c);
      for (const sx of [1, -1]) {
        const side = [0, 1, 2, 3].filter(i => Math.sign(dancers[i].x - around.cx) === -sx);   // now on the -sx side, crossing to sx
        if (side.length !== 2) continue;
        const L = side.find(i => keys[i][0] === 'L') ?? side[0], R = side.find(i => i !== L);
        Object.assign(out, courtesyFinish(dancers, { L, R }, { x: around.cx + sx * P.partnerGap / 2, y: yOn(sx) }, sx > 0 ? Math.PI : 0, 1, P, null));
      }
      for (let i = 0; i < 4; i++) if (!out[i]) out[i] = () => dancers[i];
      return out;
    },
    // Right and left through: courtesy turn with the one who crossed beside you.
    hands: (dancers, move, around) => dancers.map((d, i) => i).filter(i => roleAt(around, i) === 'L').flatMap(l => {
      const r = dancers.map((d, i) => i).find(i => roleAt(around, i) === 'R' && Math.sign(dancers[i].x - around.cx) === Math.sign(dancers[l].x - around.cx));
      return r == null ? [] : [hold(l, 'L', r, 'L', 0.5, 1), hold(l, 'R', r, 'back', 0.5, 1)];
    }),
    handsCross: true,
    onDiagonal: true,
    leadIn: '(8) Neighbor swing',
    how: 'Pass through with the couple across, then the lark takes the robin beside them in a courtesy turn (left hands, the right at the small of the back) to face in.',

    beats: 8,
    difficulty: 0.35,
    gathers: 0.3,

    editor: { family: 6, say: 'Right and left through', recognize: /right and left (through|thru)/ },
    picture: { words: 'pass across, turn as a couple',
      draw(g, { both2, couples }) { couples(g); both2(g, ['n', 'n'], '32,40 66,40'); } },
    lesson: {
      steps: [
        [1, 'Pass through: walk across, passing the one coming toward you by the right.'],
        [4, 'Take the robin beside you: left hands in front, your right hand on the small of their back.', 'Give your left hand to the lark beside you.'],
        [5, 'Back up, turning the two of you counter-clockwise.', 'Walk forward around, turning counter-clockwise.'],
        [8, 'Finish facing in, side by side.'],
      ],
      end: 'Across the set, facing in, still on the same side of each other.',
      tip: 'It’s a pass through and a courtesy turn, joined up.',
    },
    pet: ['Excuse me, pardon me, lovely to see you.', 'Through you go! And a turn for good manners.', 'Two by two and round we go. Very orderly. Lovely queue.'],
  });
