  // Cast off: the active couple turn away from each other and go down the outside one place;
  // the other couple move up into their places.
  // In an English (proper) set the other couple lead up (or down) through the middle, holding hands, to make room
  // (as in the tutorial's animation). A long cast first comes into the middle to touch hands, then casts.
  figure('castOff', {
    name: 'Cast off',
    about: 'The active couple turn away from each other and go down the outside one place while the others move up.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : '1', to = k => dancers.filter((d, i) => (keys[i][1] === act) === k).reduce((q, d) => q + d.y, 0), dy = move.up != null && Math.abs(to(false) - to(true)) > 0.5 ? Math.sign(to(false) - to(true)) : act === '1' ? -1 : 1, gap = around.p.neighborGap, long = !!move.long;
      // (Coming from the middle, as after leading up the center: the active couple first part to their own sides, level
      // with their places, and then cast; the others wait for them.)
      const half = around.p.partnerGap / 2, pre = !long && dancers.some((d, i) => keys[i][1] === act && Math.abs(d.x - around.cx) < half - 0.2) ? 0.3 : 0;
      if (pre) {
        const rest = FIGURES.castOff.plan(dancers.map((d, i) => keys[i][1] === act ? { ...d, x: around.cx + Math.sign(d.x - around.cx || (keys[i][0] === 'L' ? -1 : 1)) * half } : d), move, around);
        return dancers.map((d, i) => { const r = rest[i], s0 = r(0);
          return u => u < pre ? (keys[i][1] === act ? { x: lerp(d.x, s0.x, mj(u / pre)), y: d.y, a: settle(d.a, Math.atan2(0, s0.x - d.x), u / pre, 0.3) } : d) : r((u - pre) / (1 - pre)); });
      }
      return dancers.map((d, i) => {
        const active = keys[i][1] === act, e = { x: d.x, y: d.y + (active ? dy : -dy) * gap }, out = d.x > around.cx ? 1 : -1;
        if (!active && around.english) {
          // Lead through the middle: in to inside hands, along, and back out to the side.
          const across = d.x > around.cx ? Math.PI : 0, along = dy > 0 ? -Math.PI / 2 : Math.PI / 2;
          return u => { const s = mj(clamp01((u - 0.2) / 0.8)), w = bump(clamp01((u - 0.15) / 0.85)), inn = w * (Math.abs(d.x - around.cx) - 0.3);
            return { x: d.x - out * inn, y: lerp(d.y, e.y, s), a: lerpAngle(settle(d.a, across, u, 0.15), along, Math.min(1, 1.6 * w)) }; };
        }
        if (!active) return u => ({ x: d.x, y: lerp(d.y, e.y, mj(u)), a: settle(d.a, d.x > around.cx ? Math.PI : 0, u, 0.2) });   // contra: the others step up
        const run = long ? 0.4 : 0;   // a long cast spends the first part meeting in the middle
        return u => {
          const k = long ? bump(clamp01(u / 0.45)) * (Math.abs(d.x - around.cx) - 0.25) : 0, s = mj(clamp01((u - run) / (1 - run))), bulge = out * 0.4 * Math.sin(Math.PI * s);
          const across = d.x > around.cx ? Math.PI : 0, down = dy > 0 ? Math.PI / 2 : -Math.PI / 2;
          const a = !long ? settle(d.a, down, u, 0.2) : u < run ? settle(d.a, across, u / run, 0.3) : lerpAngle(across, down, mj((u - run) / 0.15));
          return { x: lerp(d.x, e.x, s) + bulge - out * k, y: lerp(d.y, e.y, s), a };
        };
      });
    },
    hands: (dancers, move, around) => {
      const act = move.who === 'twos' ? '2' : '1', of = k => dancers.map((d, i) => i).filter(i => (around.keys[i] || '')[1] === k), a = of(act), o = of(act === '1' ? '2' : '1'), out = [];
      if (move.long && a.length === 2) out.push(hold(a[0], 'near', a[1], 'near', 0.15, 0.3));
      if (around.english && o.length === 2) out.push(hold(o[0], 'near', o[1], 'near', 0.3, 0.75));
      return out;
    },
    how: 'Turn away from the center and walk around behind the neighbor, who turns with you (an arm round the waist or near hands), to finish one place along.',

    difficulty: 0.3,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 8, say: '{who} cast off', recognize: /cast off/, beats: 4 },
    picture: { words: 'round the outside, down a place',
      draw(g, { PIC }) { g.at('l', 34, 66, 0, 0.6, { faint: true }).at('r', 66, 66, 180, 0.6, { faint: true }).at('l', 66, 18, 0, PIC.few).at('r', 34, 18, 180, PIC.few).go('l', '84,20 94,42 90,72 68,90').go('r', '16,20 6,42 10,72 32,90'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Come up beside the one you’re casting with, and take near hands or put an arm around their back.', 'Take hold of the active dancer beside you.'],
        [2, 'Walk forward around them, to the place below.', 'Turn on the spot, backing up as they walk around you.'],
        [4, 'Face in.', 'Face in.'],
      ],
      end: 'The active couple is one place further down.',
      tip: 'It’s a small turn as a couple, with your neighbor.',
    },
    pet: ['Cast off! Mind the anchor.', 'Round the outside, like a very small parade.'],

    versions: {
      'Cast down': {
        about: 'The active couple turn out and go down the outside one place while the others move up (in English dances they lead up through the middle, holding hands).',
        editor: { family: 8, say: '{who} cast down', recognize: /cast down/, beats: 4 },
        picture: { words: 'round the outside, down a place', like: 'Cast off' },
        lesson: {
          by: 'active',
          steps: [
            [1, 'Turn up and out, away from your partner,', 'Step in and up,'],
            [2, 'and walk down behind the ones below you.', 'into the place above you.'],
            [4, 'Come into line one place down.', 'Settle in line.'],
          ],
          end: 'The couple who cast are one place down.',
          tip: 'Casting always starts by turning away, even though it feels like the long way round.',
        },
      },
      'Long cast': {
        about: 'English: the casting couple first come into the middle to meet and touch hands, then turn out and cast down the outside one place, while the others lead up through the middle. Takes twice as long as a short cast.',
        editor: { family: 8, say: '{who} long cast down', recognize: /long cast/, english: true, beats: 8 },
        picture: { words: 'the long way round, down a place',
          draw(g, { PIC }) { g.at('l', 34, 72, 0, 0.6, { faint: true }).at('r', 66, 72, 180, 0.6, { faint: true }).at('l', 32, 30, -60, PIC.few).at('r', 68, 30, -120, PIC.few).go('r', '64,12 82,10 94,34 92,66 72,90').go('l', '36,12 18,10 6,34 8,66 28,90'); } },
        lesson: {
          by: 'active',
          steps: [
            [1, 'Come into the middle and touch hands with your partner.', 'Wait, facing up.'],
            [3, 'Turn out, and cast down around the outside.', 'Lead up the middle, into the place they left.'],
            [7, 'Finish one place down, facing in.', 'Turn to face in.'],
          ],
          end: 'The couples have changed places.',
          tip: 'It takes its time: the start of it is almost a bow.',
        },
      },
    },
  });
