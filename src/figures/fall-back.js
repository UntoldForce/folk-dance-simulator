  // Fall back: facing the middle of the group, walk backward away from it (and stay there).
  figure('fallBack', {
    name: 'Fall back',
    about: 'Facing the middle of the set, walk backward away from it, often holding your neighbor\'s hand.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      // Straight back out from the set, across it (not away from the middle of the group, which would crowd the
      // groups beside it); in a ring, back from its middle.
      const c = centroid(dancers);
      return dancers.map(d => { const f = around.sq ? angleTo(d, c) : d.x > around.cx ? Math.PI : 0;
        return u => { const s = move.back ? 0.6 * bump(u) : 0.5 * mj(u); return { x: d.x - s * Math.cos(f), y: d.y - s * Math.sin(f), a: settle(d.a, f, u, 0.15) }; }; });
    },

    difficulty: 0.05,

    editor: { family: 3, say: 'Fall back', recognize: /fall back/, english: true, beats: 4 },
    picture: { words: 'back away from each other',
      draw(g) { [32, 68].forEach(y => g.go('l', `23,${y} 11,${y}`).go('r', `77,${y} 89,${y}`).at('l', 34, y, 0, 0.6).at('r', 66, y, 180, 0.6)); } },
    lesson: {
      steps: [
        [1, 'Facing the middle, walk backward away from it, holding your neighbor’s near hand if you like.'],
        [4, 'Close your feet.'],
      ],
      end: 'A little outside your line, ready to come in again.',
      tip: 'Small steps, and look across, not behind you.',
    },

    versions: {
      'Fall back and come forward': {
        about: 'English: both lines walk backward away from each other, four steps, and come forward again to place.',
        editor: { family: 3, say: 'Fall back and come forward', recognize: /fall back\b.*(forward|together|return)/, english: true, beats: 8 },
        picture: { words: 'back away, then come in',
          draw(g, { PIC }) { g.at('l', 35, 32, 0, PIC.few).at('r', 65, 32, 180, PIC.few).go('l', '45,66 10,66', { both: true }).go('r', '55,66 90,66', { both: true }); } },
        lesson: {
          steps: [
            [1, 'Facing your partner, walk backward three steps and close your feet.'],
            [5, 'Come forward to your place again.'],
          ],
          end: 'Back in your line.',
          tip: 'Keep looking at your partner: that’s what it’s for.',
        },
      },
    },
  });
