  // Flutterwheel: robins (the right-hand people) turn by right hands half way across, pick up the lark
  // there, and bring him around in a weak star promenade back to the robin's side. Larks trade places;
  // robins end where they started. A reverse flutterwheel is the mirror image, led by the larks.
  figure('flutterwheel', {
    name: 'Flutterwheel',
    about: 'Robins take right hands half way across, pick up the lark there, and bring them around to the robin\'s side. Larks trade places; robins end where they started.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), lead = move.reverse ? 'L' : 'R', spin = move.reverse ? 1 : -1, keys = around.keys;
      return dancers.map((d, i) => {
        const a0 = angleTo(c, d), r0 = dist(c, d), leads = keys[i][0] === lead;
        return u => {
          if (leads) {
            // They step into the middle first, so they turn there clear of the larks waiting at the sides.
            const ang = a0 + spin * Math.PI * mj(clamp01((u - 0.06) / 0.44)) + (u > 0.5 ? spin * Math.PI * mj((u - 0.5) / 0.5) : 0);
            const r = u < 0.5 ? lerp(r0, 0.3, mj(clamp01(u / 0.22))) : lerp(0.3, r0, mj((u - 0.5) / 0.5));
            return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, ang + spin * Math.PI / 2, u) };
          }
          // Larks wait facing in, then turn to walk around with the robin who brings them across.
          const ang = a0 + (u > 0.5 ? spin * Math.PI * mj((u - 0.5) / 0.5) : 0), waiting = a0 + Math.PI;
          const a = u <= 0.5 ? settle(d.a, waiting, u) : waiting + wrap(ang + spin * Math.PI / 2 - waiting) * mj(Math.min(1, (u - 0.5) / 0.15));
          return { x: c.x + r0 * Math.cos(ang), y: c.y + r0 * Math.sin(ang), a };
        };
      });
    },
    // Flutterwheel: the leaders join right hands in the middle, then each takes the one they bring across on her left arm.
    hands: (dancers, move, around) => {
      const lead = move.reverse ? 'L' : 'R', fns = FIGURES.flutterwheel.plan(dancers, move, around), leads = dancers.map((d, i) => i).filter(i => roleAt(around, i) === lead), out = [];
      if (leads.length === 2) out.push(hold(leads[0], lead === 'R' ? 'R' : 'L', leads[1], lead === 'R' ? 'R' : 'L', 0.12, 0.5));
      for (const i of leads) { const j = nearestAt(fns, i, 0.6, j => roleAt(around, j) !== lead); if (j != null) out.push(hold(i, lead === 'R' ? 'L' : 'R', j, lead === 'R' ? 'R' : 'L', 0.5, 0.95)); }
      return out;
    },
    leadIn: '(8) Neighbor swing',
    how: 'The leaders (usually robins) join right hands in the middle and walk across, half way; each lets go and, with the free left hand, takes the dancer they come to by the right hand, bringing them back across beside them, so the leaders end where they started and the others have traded places.',

    beats: 8,
    difficulty: 0.45,

    editor: { family: 6, say: 'Flutterwheel', recognize: /flutterwheel/ },
    picture: { words: 'two turn, and collect the others',
      draw(g, { both2, ring, PIC }) { g.hands(37, 63, 63, 37).at('r', 38, 62, -135, PIC.four).at('r', 62, 38, 45, PIC.four).at('l', 16, 16, 90, PIC.four).at('l', 84, 84, -90, PIC.four); both2(g, ['r', 'r'], ring(50, 50, 40, 80, 192)); } },
    lesson: {
      steps: [
        [1, 'Wait while the robins turn each other in the middle, and get your right hand ready.', 'Take right hands with the other robin and walk half way around.'],
        [4, 'Give your right hand to the robin who comes by.', 'Pick up the lark there with your free hand.'],
        [5, 'Walk back across with them.', 'Bring them back across with you.'],
        [8, 'Finish side by side, facing in.'],
      ],
      end: 'Robins home, with a different lark beside them.',
      tip: 'Robins drive; larks hitch a ride.',
    },
    pet: ['Flutter! WHEEL! I get to say both.'],
  });
