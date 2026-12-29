  // To the bottom: the named couple cast down the outside (or lead down the middle) past everyone below them to last place,
  // and the rest move up one.
  figure('toBottom', {
    name: 'Cast to the bottom',
    about: 'English, in a longer set: the active couple turns out and walks down the outside of the set, past everyone, to last place. The others move up.',

    group: 'four',
    anyNumber: true,
    whole: true,
    path(dancers, move, around) {
      const n = dancers.length / 2, ys = [...new Set(dancers.map(d => +d.y.toFixed(1)))].sort((a, b) => b - a), top = Math.max(...dancers.map(d => d.y)), bot = Math.min(...dancers.map(d => d.y)), num = String(move.couple || 1), gap = around.p.neighborGap;
      const m = dancers.filter((d, i) => around.keys[i][1] === num), y0 = m.length ? centroid(m).y : top;
      return dancers.map((d, i) => {
        const s = Math.sign(d.x - around.cx) || (around.keys[i][0] === 'L' ? -1 : 1), across = s > 0 ? Math.PI : 0, half = around.p.partnerGap / 2;
        if (around.keys[i][1] !== num) { const up = d.y < y0 - 0.3 ? gap : 0; return u => { const k = trap(clamp01((u - (move.inside ? 0.3 : 0.12)) / 0.6), 0.3); return { x: d.x + (move.inside ? s * 0.14 * bump(clamp01((u - 0.1) / 0.8)) : 0), y: d.y + up * k, a: settle(d.a, across, u) }; }; }
        const X = x => around.cx + s * x;
        return move.inside ? route(d, [[0.22, X(0.21), y0 - 0.3], [0.68, X(0.21), bot + 0.12], [0.97, X(half), bot]], { end: across })
          : route(d, [[0.16, X(half + 0.42), y0 - 0.12], [0.74, X(half + 0.42), bot + 0.25], [0.97, X(half), bot]], { end: across });
      });
    },
    hands: (dancers, move, around) => { const a = dancers.map((d, i) => i).filter(i => around.keys[i][1] === String(move.couple || 1)); return move.inside && a.length === 2 ? [hold(a[0], 'near', a[1], 'near', 0.12, 0.75)] : []; },
    how: 'Turn out over your outside shoulder, and a quick walk down behind the line.',

    beats: 8,
    difficulty: 0.35,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 8, say: '{who} cast to the bottom', recognize: /bottom|third place|last place/, english: true, setup: 'triplet' },
    picture: { words: 'round the outside to the end',
      draw(g, { PIC }) { [44, 70].forEach(y => g.at('l', 34, y, 0, 0.6, { faint: true }).at('r', 66, y, 180, 0.6, { faint: true })); g.at('l', 66, 16, 0, PIC.few).at('r', 34, 16, 180, PIC.few).go('l', '84,16 93,36 92,72 78,88 60,89', { free: true }).go('r', '16,16 7,36 8,72 22,88 40,89', { free: true }); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Turn out, away from your partner, and walk down behind your line.', 'Wait for them to go, then move up one place.'],
        [6, 'Come in at the bottom of the set.', 'Face in again.'],
      ],
      end: 'The couple is at the bottom; everyone else is one place up.',
      tip: 'Take the first turn wide, and use all eight steps.',
    },
    pet: 'outside',
  });
