  // Forward and back: everyone (or the named couples) walks toward the middle of the group and backs out.
  figure('forwardBack', {
    name: 'Forward and back',
    about: 'In a square, the named couples (or everyone) walk four steps into the middle and four steps back.',

    group: 'four',
    anyNumber: true,
    path(dancers, move, around) {
      // Only the larks or only the robins when named ("robins to the middle and back"); in a contra they go in
      // across the set rather than toward the middle of the group.
      const c = centroid(dancers), only = move.who === 'larks' ? 'L' : move.who === 'robins' ? 'R' : null;
      return dancers.map((d, i) => { if (only && (around.keys[i] || '')[0] !== only) return () => ({ ...d });
        const f = only && !around.sq ? (d.x > around.cx ? Math.PI : 0) : angleTo(d, c), step = only && !around.sq ? Math.max(0, Math.abs(d.x - around.cx) - 0.3) : Math.min(0.9, 0.35 * dist(d, c));
        return u => { const s = step * bump(u); return { x: d.x + s * Math.cos(f), y: d.y + s * Math.sin(f), a: settle(d.a, f, u) }; }; });
    },
    // Forward and back: a whole ring holds hands all round; couples (heads, sides) hold inside hands.
    hands: (dancers, move, around) => (dancers.length > 4 ? ringHolds(dancers, 0, 1) : partnerPairs(around).map(([l, r]) => hold(l, 'near', r, 'near'))),
    how: 'Four steps forward and four steps back.',

    beats: 8,
    difficulty: 0,
    gathers: 0.65,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 3, say: '{who} forward and back', recognize: /forward (and|&) back/, square: 'Square' },
    picture: { words: 'walk in, then back out',
      draw(g, { PIC }) { g.hands(32, 14, 68, 14).hands(32, 86, 68, 86).at('l', 68, 14, 90, PIC.few).at('r', 32, 14, 90, PIC.few).at('r', 68, 86, -90, PIC.few).at('l', 32, 86, -90, PIC.few).go('n', '50,30 50,70', { both: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Take your partner’s near hand and walk forward four steps.', 'Stand still.'],
        [5, 'Walk backward four steps to place.', 'Get ready: it’s often your turn next.'],
      ],
      end: 'Back at your own side of the square.',
      tip: 'Meet the other couple, say hello, and go home.',
    },
    pet: 'longLines',
  });
