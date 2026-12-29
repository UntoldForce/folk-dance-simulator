  // Circular hey in a longer set (or grand chain): the top couple face each other, the others up and down; everyone keeps going
  // round the set the way they face, passing right and left by turns. `turns` is how many they pass.
  figure('circularHey', {
    name: 'Circular hey',
    about: 'A circular hey danced by the whole of a longer set: everyone passes right and left by turns, all the way round.',

    group: 'four',
    anyNumber: true,
    whole: true,
    path(dancers, move, around) {
      const side = s => dancers.map((d, i) => i).filter(i => Math.sign(dancers[i].x - around.cx) === s).sort((i, j) => dancers[j].y - dancers[i].y), l = side(-1), r = side(1), ring = [...l.slice(0, 1), ...r, ...l.slice(1).reverse()], N = ring.length;
      if (l.length !== r.length) return dancers.map(d => () => d);
      const changes = Math.max(1, Math.round(move.turns || N));
      const out = [];
      ring.forEach((i, k) => {
        const dir = k % 2 ? -1 : 1, spot = c => dancers[ring[(((k + dir * c) % N) + N) % N]], d = dancers[i];
        out[i] = u => {
          const v = Math.min(changes - 1e-9, u * changes), c = Math.floor(v), f = v - c, a = spot(c), b = spot(c + 1), s = f, h = angleTo(a, b), w = 0.24 * Math.sin(Math.PI * s) * (c % 2 ? -1 : 1);
          const ease = u * changes < 0.5 ? mj(u * changes) / Math.max(1e-6, u * changes) : 1, t = u * changes < 0.5 ? s * ease : s, prev = c ? angleTo(spot(c - 1), a) : h, next = c + 1 < changes ? angleTo(b, spot(c + 2)) : h;
          const x = lerp(a.x, b.x, t) - Math.sin(h) * w, y = lerp(a.y, b.y, t) + Math.cos(h) * w;
          return { x, y, a: settle(d.a, f < 0.5 ? h - wrap(h - prev) / 2 * (1 - mj(f / 0.35)) : h + wrap(next - h) / 2 * mj((f - 0.65) / 0.35), u, 0.4 / changes) };
        };
      });
      return out;
    },
    hands: 'none',
    how: 'No hands: pass by the shoulder, right and then left, a pass every two or three steps.',

    beats: { onceRound: 2 },
    difficulty: 0.6,

    pet: 'hey',
  });
