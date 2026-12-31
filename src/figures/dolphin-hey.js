  // Dolphin hey (English; the "alternating tandem reel of three" in Scottish dancing): a hey for three across the set in which the
  // active couple (the ones by default) are one of the three, one right behind the other. At each end the one in front goes wide and
  // the one behind cuts inside and takes the lead, so each leads one way across. The other couple
  // weave at the ends. Full (16 beats) brings everybody home; half trades the ends.
  figure('dolphinHey', {
    name: 'Dolphin hey',
    about: 'English: a hey for three across the set in which the active couple are one of the three, one right behind the other. At each end the one in front goes wide and the one behind cuts inside to lead back, so each of them leads one way across. The other couple weave at the ends.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : '1', idx = [0, 1, 2, 3];
      // (`toward`: which end they go to first, the other robin's unless the card says they pass the lark.)
      const end = toward => idx.find(i => keys[i][0] === toward && keys[i][1] !== act), pair = toward => idx.find(i => keys[i][0] === toward && keys[i][1] === act), first = move.toward === 'larks' ? 'L' : 'R', then = first === 'R' ? 'L' : 'R';
      const W = end(first), M = end(then); let tw = pair(first), tm = pair(then);
      const out = dancers.map(d => () => d);
      if ([W, M, tw, tm].some(i => i == null)) return out;
      // Whoever of the pair stands nearer that end leads the way there: the robin in a proper set, the lark in an improper one.
      if (dist(dancers[tw], dancers[W]) > dist(dancers[tm], dancers[W]) + 0.1) [tw, tm] = [tm, tw];
      // The track: a figure eight along the line from the other robin's end (-) to the other lark's end (+).
      const c = mid(dancers[W], dancers[M]), L = Math.max(0.6, dist(dancers[W], dancers[M]) / 2), e = { x: (dancers[M].x - dancers[W].x) / (2 * L), y: (dancers[M].y - dancers[W].y) / (2 * L) };
      const A = L / Math.cos(Math.PI / 6), B = 0.43 * (move.side === 'L' ? -1 : 1), f = { x: -e.y, y: e.x };
      const track = t => ({ x: c.x + e.x * A * Math.cos(t) + f.x * B * Math.sin(2 * t), y: c.y + e.y * A * Math.cos(t) + f.y * B * Math.sin(2 * t) });
      const span = (move.turns || 1) * TAU;
      // The pair are one unit, one straight behind the other along the track, so the one behind walks where the one in front walked. Who's in front:
      // +1 whoever led off, -1 the other. It changes round each end: whoever was in front swings wide, and the other cuts inside.
      // (The pair as a whole go a little wide there, or the inside one would have to turn on the spot.)
      const apart = 0.58, lead = t => Math.tanh(3.4 * Math.sin(t)), way = t => { const p = track(t - 0.01), q = track(t + 0.01); return Math.atan2(q.y - p.y, q.x - p.x); };
      const on = (t, k) => { for (let i = 0, d = k * lead(t) * apart / 16, z = t; k && i < 8; i++) t = z += d * 0.02 / dist(track(z - 0.01), track(z + 0.01)); return t; };
      const place = (t, z, k) => { const p = track(z); if (!k) return p; const h = way(z), l = lead(t), right = (0.14 * Math.cos(t) - k * apart / 2) * Math.sign(B) * Math.sqrt(1 - l * l); return { x: p.x + Math.sin(h) * right, y: p.y - Math.cos(h) * right }; };
      // The ends finish where the track does: at home or, after half, in each other's places. The pair come in from wherever they stand and fall in one behind
      // the other; then they're through the middle a little early and peel off, home again: the middle of the line, if that's where they were, or their own places.
      const home = mid(dancers[tw], dancers[tm]), early = clamp01(-((home.x - c.x) * f.x + (home.y - c.y) * f.y) * Math.sign(B)) * 0.55, outBy = early || dist(home, c) < 0.4 ? 0.12 : 0.22;
      for (const [i, t0, k] of [[W, 7 * Math.PI / 6, 0], [M, -Math.PI / 6, 0], [tw, Math.PI / 2, 1], [tm, Math.PI / 2, -1]]) {
        const d = dancers[i], other = dancers[i === tw ? tm : tw], stop = k ? d : track(t0 + span), inBy = k ? 0.2 : 0.12, last = k && dist(d, other) > 0.7 ? angleTo(d, other) : null;
        const setOff = way(on(t0 + span * trap(inBy, 0.1), k));
        out[i] = u => {
          const t = t0 + span * trap(u, 0.1) + (k ? early * mj((u - 0.72) / 0.22) : 0), z = on(t, k); let p = place(t, z, k), a = way(z);
          if (u < inBy) { const q = mj(u / inBy); p = { x: lerp(d.x, p.x, q), y: lerp(d.y, p.y, q) }; }
          if (u > 1 - outBy) { const q = mj((u - 1 + outBy) / outBy); p = { x: lerp(p.x, stop.x, q), y: lerp(p.y, stop.y, q) }; if (last != null) a = lerpAngle(a, last, q); }
          return { x: p.x, y: p.y, a: d.a != null && u < inBy ? lerpAngle(d.a, setOff, mj(u / inBy)) : a };   // (they turn once, to the way they'll be going)
        };
      }
      return out;
    },

    beats: { onceRound: 16 },
    difficulty: 0.9,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 7, say: '{who} dolphin hey across the set', recognize: /dolphin hey/, english: true, beats: 16 },
    picture: { words: 'a couple weaves as one',
      draw(g, { PIC }) { g.at('o', 44, 38, null, 0.6).at('o', 73, 60, null, 0.6).hands(8, 30, 24, 16).at('l', 8, 32, 55, PIC.four).at('r', 26, 16, 55, PIC.four).go('n', '22,42 28,64 42,72 58,50 70,28 90,34 94,62 78,84', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Fall in one right behind the other, about an arm’s length apart, and pass the first of the others.', 'Weave as if those two were one person.'],
        [4, 'Coming round the end: in front, swing wide; behind, cut inside. Now the other one leads.', 'Loop round your own end and come back in.'],
        [8, 'Straight across the middle, passing by the other shoulder.', 'Pass the pair again as you cross.'],
        [11, 'At the far end the lead changes back: wide in front, inside behind.', 'Loop round the far end.'],
        [14, 'Peel off home.', 'Follow the eight home.'],
      ],
      end: 'Everyone back where they began.',
      tip: 'It’s a hey for three, where one of the three is two people. Behind? Watch the back in front of you. In front? Trust that somebody’s there.',
    },
    pet: 'hey',
  });
