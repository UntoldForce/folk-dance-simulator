  // Honour (bow and curtsey; also kiss and salute): face each other with a small dip toward them.
  figure('honour', {
    name: 'Honour',
    about: 'Bow or curtsey to the named dancer. Shown as facing them with a small dip toward them.',

    group: 'pair',
    path([p, q], move, around) {
      return [[p, q], [q, p]].map(([d, o]) => { const f = angleTo(d, o);
        return u => { const s = 0.06 * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: settle(d.a, f, u, 0.3) }; }; });
    },
    hands: 'none',
    how: 'Honour (bow or curtsey) to the one you face.',

    beats: 2,
    difficulty: 0,

    choices: { who: 'anyPair' },
    usual: { who: 'partners' },
    editor: { family: 3, say: 'Honour {who_l}', recognize: /hono(u)?r|bow|curts/, english: true },
    picture: { words: 'bow to each other',
      draw(g, { pairOf }, m) { const [a, b] = pairOf(m); g.at(a, 20, 66, 0).at(b, 80, 66, 180).go(a, '10,46 20,33 36,39', { free: true }).go(b, '90,46 80,33 64,39', { free: true }); } },
    lesson: {
      steps: [
        [1, 'Face {them} and bow or curtsey, however you like.'],
        [2, 'Come up again, looking at them.'],
      ],
      end: 'Just where you began.',
      tip: 'Take the whole phrase: it’s a hello, not a nod.',
    },
    pet: ['Such bowing! I bowed too. I’m just very low already.', 'I curtsied and fell over. Gracefully.'],
  });
