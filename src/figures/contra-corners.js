  // Contra corners (the glossary): four allemandes by the active couple. Each active dancer's first contra corner
  // is across the set and one place to their right (facing across); the second is across and one place to their
  // left. Partner allemande right 5/8; first corners allemande left once; partner allemande right 3/4; second
  // corners allemande left once. Both corners must be in the group (a hands-six or a three-couple set).
  figure('contraCorners', {
    name: 'Contra corners',
    about: 'Four allemandes by the active couple: allemande right 5/8 with the person across, left once with your first contra corner (across and one place to your right), right 3/4 with the person across, left once with your second corner (across and one place to your left). Shown in a triple minor; it ends in an unusual place, usually followed by a swing in the middle.',

    group: 'four',
    anyNumber: true,
    path: (dancers, move, around) => cornersPlan(dancers, move, around).fns,
    hands: (dancers, move, around) => cornersPlan(dancers, move, around).holds,
    how: 'The actives turn each other by the right, a first corner by the left, each other by the right and a second corner by the left; each corner turns with them and stands still otherwise.',

    beats: 16,
    difficulty: 0.75,

    choices: { who: ['ones', 'twos', 'larks', 'robins'] },
    usual: { who: 'ones' },
    editor: { family: 8, say: '{who} turn contra corners', recognize: /contra corners/, setup: 'triple' },
    picture: { words: 'partner, corner, partner, corner',
      draw(g) { g.at('l', 34, 50, 0, 0.6).at('r', 66, 50, 180, 0.6).at('r', 24, 20, null, 0.6, { faint: true }).at('l', 76, 80, null, 0.6, { faint: true }).go('l', '44,34 42,12 24,4 6,18 16,40', { free: true }).go('r', '56,66 58,88 76,96 94,82 84,60', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Turn your partner by the right, about half way, to face your first corner (on your right).', 'Wait. If an active is looking at you, get your left hand ready.'],
        [5, 'Turn your first corner by the left, once around.', 'If you’re the first corner: turn them once by the left, and stay where you are.'],
        [9, 'Turn your partner by the right again, a bit further, to face your second corner (on your left).', 'Wait again.'],
        [13, 'Turn your second corner by the left, once around.', 'If you’re the second corner: your turn, once by the left.'],
      ],
      end: 'The active couple in the middle, usually about to balance and swing.',
      tip: 'Partner right, corner left, partner right, corner left. If you’re a corner: stand still and hold out a hand, and all will be well.',
    },
    pet: ['Partner, corner, partner, corner… I need to lie down.', 'Contra corners! The boss level.'],
  });
