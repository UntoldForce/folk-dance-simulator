  // Hey for four: everyone follows one track, a figure eight with an extra loop, a quarter of the way apart.
  // The two named dancers start by passing in the middle by the named shoulder.
  // "... until partners meet the second time": the whole hey is planned, and danced up to just before that meeting
  // (the next figure starts there), over the beats given.
  figure('hey', {
    name: 'Hey for four',
    about: 'Four dancers weave along one track, a figure eight with an extra loop, passing alternate shoulders. The named pair pass first, in the middle. A half hey ends with everyone across the set. With a ricochet, the named pair don’t pass in the middle. They press palms, like a high ten: in toward each other for one beat, then away on the next, like a quick balance, turning a little (45 degrees) as they do. The last count is for getting in place for the next figure. Each goes back to the side of the set they came in from: in from the top means out to the bottom, so they trade places with the dancer there. In a full hey they bounce the last time they meet (“both times” is two bounces, and everyone ends home).',

    group: 'four',
    path(dancers, move, around) {
      if (!move.until) return heyPlan(dancers, move, around);
      const full = heyPlan(dancers, { ...move, turns: 1 }, around), idx = {};
      (around.keys || []).forEach((k, i) => { if (k) idx[k] = i; });
      const pairs = whoSets(move.until.who, idx).filter(q => q.length === 2 && q.every(i => i != null));
      if (!pairs.length) return full;
      const N = 400, d = k => Math.min(...pairs.map(([i, j]) => dist(full[i](k / N), full[j](k / N))));
      const meets = [];
      for (let k = 1; k < N; k++) if (k / N > 0.04 && d(k) < 0.9 && d(k) <= d(k - 1) && d(k) < d(k + 1)) meets.push(k / N);
      // Passing on an end loop, two dancers come close, drift a little apart as they curl round, and come close again:
      // that is one meeting. A pair meets only twice in a whole hey, half a hey apart, so close dips are one meeting
      // (its middle is the moment they meet).
      const groups = [];
      for (const m of meets) { const g = groups[groups.length - 1]; if (g && m - g[g.length - 1] < 0.22) g.push(m); else groups.push([m]); }
      const u1 = groups.map(g => (g[0] + g[g.length - 1]) / 2)[(move.until.n || 1) - 1];
      if (u1 == null) return full;
      const stop = Math.max(0.05, u1 - 0.02);
      return full.map(f => u => f(u * stop));
    },
    // The wave down the middle: the two in the middle of each hands-four hold hands.
    // (Within the hands-four here; the line is joined across hands-fours where the dance is put together.)
    // A ricochet: the two press palms, like a high ten, as they bounce off each other (`palm`: nobody is held; the 3D view and the words say so).
    hands: (dancers, move, around) => (move.ricochet ? heyPlan(dancers, move, around).touches || [] : []).flatMap(q => [hold(q.i, 'R', q.j, 'L', q.u, q.v), hold(q.i, 'L', q.j, 'R', q.u, q.v)]).map(h => ({ ...h, palm: true })),
    onDiagonal: true,
    leadIn: '(8) Neighbor swing',
    how: 'Weave through the other three in the line, passing the named shoulders in turn (right, then left, …). No hands, except a touch in passing.',

    beats: { onceRound: 16 },
    difficulty: 0.5,

    choices: { who: ['robins', 'larks', 'partners', 'neighbors'], side: 'pass', amount: 'half', ricochet: true },
    usual: { who: 'robins', side: 'R', amount: 0.5, ricochet: null },
    editor: { family: 7,
      say: (m, { WHO_LABEL }) => `${m.amount === 0.5 ? 'Half hey' : 'Hey for four'}, ${WHO_LABEL[m.who].toLowerCase()} pass ${m.side === 'L' ? 'left' : 'right'} to start${m.ricochet ? `, ${m.ricochet} ricochet${m.ricochetWhen || ''}` : ''}`,
      recognize: /\bhey\b(?! for (three|3))/ },
    picture: { words: 'weave past each person', side: 'R', mirror: 'y',
      draw(g, { pairOf, halfTurn }, m) { const [a] = pairOf(m.who === 'partners' || m.who === 'neighbors' ? { who: 'robins' } : m), o = a === 'l' ? 'r' : 'l', P = Array.from({ length: 61 }, (_, i) => { const u = 0.075 + 0.8 * i / 60; return [8 + 84 * u, 50 + 30 * Math.sin(3 * Math.PI * u)]; });
    g.go(a, P, { cut: [[64, 50]] }).go(o, halfTurn(P), { cut: [[36, 50]] }).at(a, 5, 47, 0).at(o, 95, 53, 180); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Start: walk to the middle and pass the other one of your role by the {S} shoulder.', 'Wait a moment, then come in behind them.'],
        [3, 'Pass the next one, at the side, by the {O} shoulder.', 'Pass the first one to arrive by the {O} shoulder.'],
        [5, 'Loop out at the end, turning back in.', 'Cross the middle, passing the other one of your role by the {S} shoulder.'],
        [7, 'Come in again behind the others.', 'Pass by the {O} shoulder at the side, and out.'],
      ],
      end: 'Half a hey puts everyone across the set; a full hey brings everyone home.',
      tip: '{S} shoulders in the middle, {O} shoulders at the sides. It’s a figure eight with four people on it: if you’re lost, keep walking and look for the gap. With a ricochet, the two in the middle press palms, fingers up, like a high ten. Press in for one beat and push away on the next, like a quick balance. Then use the last count to get in place for the next figure.',
    },
    pet: ['Hey! …Hey! …Hey! …Hey!', 'It’s a braid made of people. I love it.', 'If you get lost in the hey, smile and keep weaving.', 'Pass a shoulder, pass a shoulder, wink, pass a shoulder.', 'Hey there. And there. And there. And there.', 'I’d draw you a map of the hey, but it’s mostly scribble.'],
  });
