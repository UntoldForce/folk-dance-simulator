  // Hole in the wall cross: walk toward each other, sidle around each other (right shoulders) face to face,
  // and back away into the other's place.
  figure('holeInWall', {
    name: 'Hole in the wall cross',
    about: 'Walk toward each other; just before you would bump, sidle around each other face to face in a half circle, then back away into each other\'s place.',

    group: 'pair',
    path([p, q], move, around) {
      const c = mid(p, q), r0 = dist(p, q) / 2, rc = Math.min(r0, 0.3), dir = move.side === 'L' ? 1 : -1;
      return [p, q].map(d => { const a0 = angleTo(c, d);
        return u => { const ang = a0 + dir * Math.PI * mj((u - 0.3) / 0.4), r = u < 0.3 ? lerp(r0, rc, mj(u / 0.3)) : u > 0.7 ? lerp(rc, r0, mj((u - 0.7) / 0.3)) : rc;
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, ang + Math.PI, u, 0.15) }; }; });
    },

    beats: 4,
    difficulty: 0.6,

    choices: { who: 'anyPair' },
    usual: { who: 'firstCorners' },
    editor: { family: 2, say: '{who} hole in the wall cross', recognize: /hole in the wall/, english: true },
    picture: { words: 'meet, turn, back out to swap',
      draw: (g, { pairOf, swapPic }, m) => swapPic(g, pairOf(m)) },
    lesson: {
      steps: [
        [1, 'If you’re one of the two crossing, walk to meet in the middle.'],
        [2, 'Pass by the right, turning to face each other as you go by, close together.'],
        [3, 'Back away into the other’s place, still facing them.'],
      ],
      end: 'The two corners have traded places, facing each other.',
      tip: 'The moment in the middle is the whole point. Take your time there.',
    },
  });
