  // Siding: walk forward toward the other, a little to your left (right siding) so right shoulders come
  // side by side in the middle, then fall back home, facing them throughout.
  figure('siding', {
    name: 'Siding',
    about: 'Walk toward the other dancer and a little to your left so your right shoulders come side by side in the middle (left siding is the mirror image), then fall back home. Often done right, then left.',

    group: 'pair',
    path([p, q], move, around) {
      // When another pair sides across the same middle at the same time (corners), the four pass wider round it.
      const shared = around.gc && around.everyone && dist(mid(p, q), around.gc) < 0.3, c = mid(p, q), side = move.side === 'L' ? -1 : 1, w = shared ? 0.45 : 0.3;
      return [[p, q], [q, p]].map(([d, o]) => {
        // They meet level in the middle, each a step to their own left (right siding), shoulder to shoulder.
        const f = angleTo(d, o), t = { x: c.x - Math.sin(f) * side * w, y: c.y + Math.cos(f) * side * w };
        return u => { const s = bump(u); return { x: lerp(d.x, t.x, s), y: lerp(d.y, t.y, s), a: settle(d.a, f, u, 0.15) }; };
      });
    },
    hands: 'none',
    how: 'Walk forward to meet the other, passing left shoulders, and back again (siding, in English dance).',

    beats: 8,
    difficulty: 0.2,

    choices: { who: 'anyPair', side: 'shoulder' },
    usual: { who: 'partners', side: 'R' },
    editor: { family: 3, say: '{who} side {side}', recognize: /\bsid(e|ing)\b/, english: true },
    picture: { words: 'side by side, then back', side: 'R', mirror: 'y',
      draw(g, { pairOf }, m) { const [a, b] = pairOf(m); g.go(a, '50,36 72,36', { both: true }).go(b, '28,64 50,64', { both: true }).at(a, 13, 36, 0).at(b, 87, 64, 180); } },
    lesson: {
      steps: [
        [1, 'Walk forward toward {them}, a little to one side, so that you come {S} shoulder to {S} shoulder.'],
        [4, 'Pause there, side by side, looking at each other.'],
        [5, 'Walk backward to place.'],
      ],
      end: 'Back where you began. The dance often repeats it on the other side.',
      tip: 'Three steps and a close. All of it is in the look.',
    },
    pet: ['Side by side, have a look, and back. Hmm! Nice.'],

    versions: {
      // Sharp (swirly) siding: cross to each other's places passing left shoulders while turning to keep facing
      // each other, then come back along the same track.
      // (As in the tutorial's animation: two narrow lanes, each dancer stepping to their right of the straight line.)
      'Sharp siding': {
        code: 'sharpSiding',
        about: 'Cecil Sharp\'s version: cross to each other\'s places passing left shoulders, turning to keep facing each other, then come back along the same track.',
        path([p, q], move, around) {
          const lane = (d, o) => { const h = angleTo(d, o), w = 0.22; return s => { const k = Math.sqrt(Math.max(0, Math.sin(Math.PI * s)));
            return { x: lerp(d.x, o.x, s) + Math.sin(h) * w * k, y: lerp(d.y, o.y, s) - Math.cos(h) * w * k }; }; };
          const lp = lane(p, q), lq = lane(q, p);
          return [[lp, lq, p], [lq, lp, q]].map(([mine, theirs, d]) => u => {
            const s = mj(bump(u)), me = mine(s), them = theirs(s);
            return { ...me, a: settle(d.a, angleTo(me, them), u, 0.15) };
          });
        },
        how: null,
        difficulty: 0.4,
        choices: { who: 'anyPair' },
        usual: { who: 'partners' },
        editor: { family: 3, say: '{who} sharp siding', recognize: /sharp siding|swirly/, english: true },
        picture: { words: 'trade sides and come back',
          draw(g, { pairOf }, m) { const [a, b] = pairOf(m); g.go(a, '50,36 88,36', { both: true }).go(b, '12,64 50,64', { both: true }).at(a, 13, 36, 0).at(b, 87, 64, 180); } },
        lesson: {
          steps: [
            [1, 'Walk forward past {them}, left shoulder to left shoulder, curving to keep facing them.'],
            [4, 'Arrive in their place, facing them.'],
            [5, 'Go back along the same path, still facing them.'],
          ],
          end: 'Back where you began.',
          tip: 'Think of a ribbon between the two of you that never twists.',
        },
        pet: null,
      },
    },
  });
