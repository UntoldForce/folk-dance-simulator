  // Birdie in the cage: the visiting robin steps into the middle and the other three join hands and circle left round her;
  // then she hops out into the ring as the lark (the crow) hops in; and out he comes again.
  figure('birdie', {
    name: 'Birdie in the cage',
    about: 'In a square, two couples are together. The visiting robin (the birdie) stands in the middle while the other three circle left round. Then “birdie hops out and the crow hops in”: the lark takes a turn inside.',

    group: 'four',
    visit: true,
    path(dancers, move, around) {
      const v = visitSpots(dancers, around), out = [], q = Math.PI / 4, ring = 0.74;
      const bird = v.act.find(a => a[1] > 0), crow = v.act.find(a => a[1] < 0); if (!bird || !crow) return v.still();
      // Where each stands round the ring of four, then with one of them inside (the other three spread out evenly).
      const four = {}, one = {}, two = {};
      for (const [i, s] of v.act) four[i] = s * q; for (const [i, s] of v.oth) four[i] = Math.PI - s * q;
      const B = bird[0], C = crow[0], other = v.oth.map(o => o[0]), up = other.find(i => Math.sin(four[i]) > 0), dn = other.find(i => i !== up);
      Object.assign(one, { [B]: q, [C]: -q + Math.PI / 12, [up]: 3 * q - Math.PI / 6 + Math.PI / 12 - Math.PI / 12, [dn]: Math.PI + q });
      Object.assign(two, { [C]: -q, [B]: q - Math.PI / 12, [up]: 3 * q, [dn]: Math.PI + q + Math.PI / 6 });
      // (`in`: how far into the middle: 1 is right in.)
      const inB = u => mj(u / 0.1) - mj((u - 0.44) / 0.1), inC = u => mj((u - 0.5) / 0.1) - mj((u - 0.9) / 0.1), spin = u => -TAU * (trap(clamp01((u - 0.05) / 0.42), 0.2) + trap(clamp01((u - 0.53) / 0.42), 0.2));
      return dancers.map((d, i) => {
        const inside = i === B ? inB : i === C ? inC : () => 0;
        return u => {
          const w1 = inB(u), w2 = inC(u), ang = lerp(lerp(four[i], one[i], w1), two[i], w2) + spin(u), k = inside(u), r = ring * (1 - k), S = mj(u / 0.1), E = mj((u - 0.93) / 0.07);
          const p = { x: r * Math.cos(ang), y: r * Math.sin(ang) }, home = { x: v.g * Math.sign(Math.cos(four[i])), y: v.h * Math.sign(Math.sin(four[i])) };
          // The one inside turns on the spot, the other way from the ring.
          const a = k > 0 ? lerpAngle(ang + Math.PI, 0, 0) + (i === B ? 2 : 2) * TAU * mj(clamp01((u - (i === B ? 0.08 : 0.56)) / 0.36)) : ang + Math.PI;
          return { x: lerp(lerp(d.x, p.x, S), home.x, E), y: lerp(lerp(d.y, p.y, S), home.y, E), a: settle(d.a, a, u, 0.1) };
        };
      });
    },
    hands: (dancers, move, around) => { const v = visitSpots(dancers, around), B = (v.act.find(a => a[1] > 0) || [])[0], C = (v.act.find(a => a[1] < 0) || [])[0], [a, b] = v.oth.map(q => q[0]); if (B == null || C == null) return [];
      return [hold(a, 'near', b, 'near', 0.04, 0.98), ...[[C, 0.1, 0.48], [B, 0.55, 0.88]].flatMap(([m, u0, u1]) => [hold(m, 'near', a, 'near', u0, u1), hold(m, 'near', b, 'near', u0, u1)])]; },
    how: 'Three in a ring with hands joined, circling left at a walk round the one inside.',

    beats: 16,
    difficulty: 0.4,

    choices: { who: ['heads', 'sides'] },
    usual: { who: 'heads' },
    editor: { family: 4, say: '{who} birdie in the cage', recognize: /cage/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
    picture: { words: 'three circle round one',
      draw(g, { roundRing }) { const q = [-90, 30, 150].map(a => [50 + 28 * Math.cos(a * Math.PI / 180), 50 + 28 * Math.sin(a * Math.PI / 180), a + 180]); q.forEach((a, i) => g.hands(a[0], a[1], q[(i + 1) % 3][0], q[(i + 1) % 3][1])); q.forEach((a, i) => g.at('lrl'[i], ...a, 0.6)); g.at('r', 50, 50, null, 0.6); roundRing(g, 45); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Robin: step into the middle. Lark: join hands round them with the other two.', 'Join hands in a ring of three round the robin who’s stepped in.'],
        [3, 'Robin: turn on the spot and look pretty. Lark: circle left.', 'Circle left.'],
        [8, 'Birdie hops out, crow hops in: the robin joins the ring, and the lark steps into the middle.', 'Let one out and the other in, and join up again.'],
        [10, 'Robin: circle left. Lark: flap a bit.', 'Circle left again.'],
        [15, 'The crow hops out: open up to four.', 'Open up to four.'],
      ],
      end: 'The two couples facing each other again.',
      tip: 'Inside the cage you may do what you like. Most people spin.',
    },
    pet: ['Is that MY cage? No, no, go ahead.', 'The crow hops in! I’m told crows are very tidy.'],
  });
