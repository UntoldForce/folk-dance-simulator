  figure('balance', {
    name: 'Balance',
    about: 'Step forward and back in place, usually toward someone, with hands joined if named.',

    group: 'pair',
    path([p, q], move, around) {
      return [[p, q], [q, p]].map(([d, o]) => {
        const face = angleTo(d, o);
        return u => {
          const s = around.p.balanceStep * bump(u);
          return { x: d.x + s * Math.cos(face), y: d.y + s * Math.sin(face), a: settle(d.a, face, u, 0.25) };
        };
      });
    },
    hands: (dancers, move) => (move.hand ? sameHand(move.hand, 0, 1)(dancers) : []),
    handsNamed: move => bothGive(move.hand),
    eyesOn: true,
    onDiagonal: true,
    how: 'Step forward onto the right foot and bring the left beside it (or rock onto it, or kick), then step back onto the left and bring the right beside it.',

    beats: 4,
    difficulty: 0.05,
    gathers: 0.3,

    choices: { who: 'anyPair', side: 'hands' },
    usual: { who: 'neighbors', side: 'R' },
    editor: { family: 3, say: '{who} balance {side}' },
    picture: { words: 'step in, step back',
      draw(g, { pairOf }, m) { const [a, b] = pairOf(m); if (m.side) g.hands(16, 36, 84, 36); g.go('n', '29,70 71,70', { both: true }).at(a, 16, 36, 0).at(b, 84, 36, 180); } },
    lesson: {
      steps: [
        [1, 'Step toward {them} on your right foot,'],
        [2, 'and bring the left beside it, or touch it, or kick it: that’s style.'],
        [3, 'Step back on your left foot,'],
        [4, 'and bring the right beside it.'],
      ],
      end: 'Just where you began.',
      tip: 'Everyone in the hall lands on beats 1 and 3 together, and the floor makes music.',
    },
    pet: ['Ba-LANCE! I felt that in my toes.', 'Stomp responsibly, everybody.', 'My favorite part is when the whole floor goes THUMP.', 'Forward, back. Like a rocking chair with opinions.', 'The floor and I are having a conversation. It says THUD.'],

    versions: {
      'Balance and swing': {
        about: 'Take hands and balance, stepping toward each other and back in 4 beats, then swing for the rest of the time.',
        choices: { who: 'anyPair' },
        usual: { who: 'neighbors' },
        editor: { family: 1, say: '{who} balance & swing', recognize: /balance (and|&) swing/, beats: 16 },
        picture: { words: 'step in and out, then spin',
          draw: (g, { pairOf, swingPic }, m) => swingPic(g.go('n', '35,13 65,13', { both: true }), pairOf(m), 64, 31) },
        lesson: {
          steps: [
            [1, 'Take both hands (or right hands) with {them} and balance: step in on the right foot.'],
            [3, 'And step back on the left, keeping hold of the hands.'],
            [5, 'Use the stretch to come together into swing hold: your right hand on their back, your left hand out to the side with their right.', 'Use the stretch to come together into swing hold: your left hand on their right shoulder, your right hand out to the side in their left.'],
            [6, 'Swing clockwise, right feet close together.'],
            [15, 'Open out with your partner on your right, facing in.', 'Open out on the lark’s right, facing in.'],
          ],
          end: 'Side by side, the lark on the left and the robin on the right.',
          tip: 'Make the balance four clear counts, and let its last step fall into the swing.',
        },
      },
    },
  });
