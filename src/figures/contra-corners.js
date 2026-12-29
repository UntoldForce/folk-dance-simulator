  // Contra corners (the glossary): four allemandes by the active couple. Each active dancer's first contra corner
  // is across the set and one place to their right (facing across); the second is across and one place to their
  // left. Partner allemande right 5/8; first corners allemande left once; partner allemande right 3/4; second
  // corners allemande left once. Both corners must be in the group (a hands-six or a three-couple set).
  // Danced as one walk (Nicole): each active follows a hey of a different shape, round partner, corner, partner, corner, one way and then
  // the other, at an even pace and never stopping. It's worked out as circles to walk round (partner's about the middle of the couple,
  // clockwise; each corner's about a point a step in from the corner's place, the other way) with straight lines from one to the next.
  function cornersPlan(ps, call, ctx) {
    // (Usually an active couple's; "men turn contra corners" (Dance Well and Prosper) is the two men of each hands-four,
    // across from each other after one couple has rolled away, with the women for corners. `role`: which.)
    const role = { larks: 'L', robins: 'R' }[call.who], act = call.who === 'twos' ? '2' : '1', P = ctx.p, R = P.allemandeGap / 2;
    const keys = ctx.keys || [], A = ps.map((d, i) => i).filter(i => (role ? (keys[i] || '')[0] === role : (keys[i] || '')[1] === act));
    const out = { fns: ps.map(d => () => d), holds: [] };
    // The active couples: partners are the two actives of one hands-four (keys "L1#3": "#3" names the hands-four when
    // the whole line is planned at once, as for a duple minor, where one corner is in the next hands-four).
    const tag = i => (keys[i] || '').split('#')[1] || '', couples = [...new Set(A.map(tag))].map(g => A.filter(i => tag(i) === g)).filter(c => c.length === 2);
    // A corner: the dancer on your right (first) or left (second) diagonal as you face across, one place along on the
    // other side (The Caller's Box), whichever hands-four they are in. Each is turned by one active at a time.
    // (With nobody there, at an end of the line, the active walks round the place where they'd be.)
    const corners = side => { const used = new Set(), of = {};
      for (const i of couples.flat()) {
        const d = ps[i], F = d.x > ctx.cx ? Math.PI : 0, t = { x: 2 * ctx.cx - d.x, y: d.y - side * Math.cos(F) * P.neighborGap };
        const j = ps.map((q, k) => k).filter(k => !A.includes(k) && !used.has(k)).sort((a, b) => dist(ps[a], t) - dist(ps[b], t))[0];
        if (j != null && dist(ps[j], t) < 0.6) { used.add(j); of[i] = { j, at: ps[j] }; } else of[i] = { j: null, at: t };
      }
      return of; };
    const turned = [corners(1), corners(-1)], meets = ps.map(() => []);
    for (const two of couples) {
      const c = mid(ps[two[0]], ps[two[1]]);
      const walks = two.map(i => {
        const d = ps[i], a0 = angleTo(c, d), end = a0 - 0.75 * Math.PI, close = Math.min(R, 0.9 * dist(d, c));
        // (A step in from the corner's own place: a little across, a little along.)
        const spots = turned.map(t => { const q = t[i].at; return { x: q.x - 0.1 * Math.sign(q.x - c.x), y: q.y - 0.15 * Math.sign(q.y - c.y) }; });
        return cornersWalk(d, [{ ...c, r: close, way: -1 }, { ...spots[0], r: R, way: 1 }, { ...c, r: R, way: -1 }, { ...spots[1], r: R, way: 1 }],
          { x: c.x + R * Math.cos(end), y: c.y + R * Math.sin(end) }, spots);
      });
      // (Both keep the same time, so they meet in the middle together.)
      const marks = walks[0].marks.map((m, k) => (m + walks[1].marks[k]) / 2);
      const go = walks.map(w => u => { const s = trap(u, 0.06); let k = 0; while (k < marks.length - 2 && s > marks[k + 1]) k++;
        return w.at(lerp(w.marks[k], w.marks[k + 1], (s - marks[k]) / (marks[k + 1] - marks[k]))); });
      // When two are near enough to have hold of each other, looked up around the middle of their turn. (They
      // let go a little sooner than they take hold, or they'd be reaching back.)
      const held = (f, g, k, reach) => { const m = whenAt(marks, k); let a = m, b = m; const near = (u, by = 0) => dist(f(u), g(u)) < reach - by;
        while (a > 0.01 && near(a - 0.005)) a -= 0.005; while (b < 0.97 && near(b + 0.005, 0.06)) b += 0.005; return [a, b]; };
      const across = d => (d.x > ctx.cx ? Math.PI : 0);
      two.forEach((i, n) => {
        const d = ps[i], f = go[n], last = angleTo(f(1), c), e = f(1).a;
        out.fns[i] = u => { const p = f(u); return { x: p.x, y: p.y, a: settle(d.a, p.a, u, 0.08) + wrap(last - e) * mj((u - 0.88) / 0.12) }; };
        [0, 1].forEach(q => { const { j } = turned[q][i], M = walks[n].spots[q]; if (j == null) return;
          // The corner walks round the same point, always opposite: out to meet them, once round, and back to place.
          const home = ps[j], h0 = angleTo(M, home), r0 = dist(M, home), at = whenAt(marks, 2 * q + 1), span = [marks[4 * q + 3], marks[4 * q + 4]].map(m => untrap(m)), pad = 0.07;
          const from = span[0] - pad, to = Math.min(1, span[1] + pad), N = 60, turn = []; let last = null;
          for (let k = 0; k <= N; k++) { const a = angleTo(M, f(lerp(from, to, k / N))) + Math.PI - h0; last = last == null ? wrap(a) : last + wrap(a - last); turn.push(last); }
          const seen = v => { const x = clamp01(v) * N, k = Math.min(N - 1, Math.floor(x)); return lerp(turn[k], turn[k + 1], x - k); }, near = pad / (to - from) * 1.3;
          const g = u => { const v = (u - from) / (to - from), w0 = mj(v / near), w1 = mj((1 - v) / near), x = seen(v), a = v < 0.5 ? x * w0 : TAU + (x - TAU) * w1, r = lerp(r0, R, w0 * w1);
            return { x: M.x + r * Math.cos(h0 + a), y: M.y + r * Math.sin(h0 + a), a }; };
          meets[j].push({ from, to, g: (u, s) => { const p = g(u), look = h0 + Math.PI - P.allemandeLook, v = (u - from) / (to - from);
            // (Facing: from how they stood, partly toward the active as they turn, and on round to face across.)
            return { x: p.x, y: p.y, a: v < 0.5 ? s + p.a + wrap(look - s) * mj(v / 0.45) : lerp(s + TAU + wrap(across(home) - s), s + p.a + wrap(look - s), mj((1 - v) / 0.45)) }; } });
          const [a, b] = held(f, g, 2 * q + 1, 0.68); out.holds.push({ ...hold(i, 'L', j, 'L', a, b), high: true }); });
      });
      for (const k of [0, 2]) { const [a, b] = held(go[0], go[1], k, 0.75); out.holds.push({ ...hold(two[0], 'R', two[1], 'R', Math.max(a, 0.03), b), high: true }); }
    }
    meets.forEach((ms, j) => { if (!ms.length) return; ms.sort((a, b) => a.from - b.from);
      const home = ps[j], across = home.x > ctx.cx ? Math.PI : 0;
      out.fns[j] = u => { let p = home; for (const m of ms) { if (u < m.from) return p; if (u <= m.to) return m.g(u, p.a == null ? across : p.a); p = { ...home, a: across }; } return p; }; });
    return out;
  }
  // When, as a share of the move, an active is half way round circle `k` (0 to 3) of their walk; and the moment `trap` reaches a place.
  const untrap = s => { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (trap(m, 0.06) < s) lo = m; else hi = m; } return (lo + hi) / 2; };
  const whenAt = (marks, k) => untrap((marks[2 * k + 1] + marks[2 * k + 2]) / 2);
  // The walk from `from`, round each circle its own way (1: counter-clockwise), to `to`: a point by how far they've gone (0 to 1), and `marks`,
  // how far along each line and each part of a circle begins. They look partly toward the middle of the circle they're going round.
  function cornersWalk(from, circles, to, spots) {
    const stops = [{ x: from.x, y: from.y, r: 0, way: 1 }, ...circles, { ...to, r: 0, way: 1 }], lines = [], STEP = 0.01, pts = [], marks = [];
    for (let k = 1; k < stops.length; k++) { const a = stops[k - 1], b = stops[k], D = dist(a, b), s = b.way * b.r - a.way * a.r, L = Math.sqrt(Math.max(0.0001, D * D - s * s));
      const psi = angleTo(a, b) - Math.atan2(s, L), on = c => ({ x: c.x + Math.sin(psi) * c.way * c.r, y: c.y - Math.cos(psi) * c.way * c.r }); lines.push({ psi, p: on(a), q: on(b), L }); }
    let far = 0; const lean = Math.PI / 2 - DEFAULTS.allemandeLook;
    const add = (n, f) => { marks.push(far); for (let k = 0; k < n; k++) pts.push(f(k / n)); };
    let way = 0;
    lines.forEach((l, k) => { const next = circles[k];
      add(Math.max(2, Math.round(l.L / STEP)), v => ({ x: lerp(l.p.x, l.q.x, v), y: lerp(l.p.y, l.q.y, v), a: l.psi, lean: lerp(way, next ? next.way : 0, mj(v)) * lean })); far = pts.length;
      if (next) { const sweep = next.way * ((((lines[k + 1].psi - l.psi) * next.way) % TAU + TAU) % TAU), a0 = l.psi - next.way * Math.PI / 2;
        add(Math.max(2, Math.round(Math.abs(sweep) * next.r / STEP)), v => ({ x: next.x + next.r * Math.cos(a0 + sweep * v), y: next.y + next.r * Math.sin(a0 + sweep * v), a: l.psi + sweep * v, lean: next.way * lean })); far = pts.length; way = next.way; } });
    marks.push(far); pts.push({ x: to.x, y: to.y, a: lines[lines.length - 1].psi, lean: 0 });
    // (Rounded off where a line meets a circle, so that nobody starts or stops turning all at once.)
    for (let k = 1; k < pts.length; k++) pts[k].a = pts[k - 1].a + wrap(pts[k].a - pts[k - 1].a);
    let soft = pts.map(p => ({ x: p.x, y: p.y, a: p.a + p.lean }));
    for (let n = 0; n < 2; n++) { const was = soft; soft = was.map((p, i) => { const w = Math.min(10, i, was.length - 1 - i), s = { x: 0, y: 0, a: 0 }; for (let j = i - w; j <= i + w; j++) for (const q in s) s[q] += was[j][q] / (2 * w + 1); return s; }); }
    const N = soft.length - 1;
    return { spots, marks: marks.map(m => m / far), at: s => { const x = clamp01(s) * N, k = Math.min(N - 1, Math.floor(x)), p = soft[k], q = soft[k + 1]; return { x: lerp(p.x, q.x, x - k), y: lerp(p.y, q.y, x - k), a: lerp(p.a, q.a, x - k) }; } };
  }
  figure('contraCorners', {
    name: 'Contra corners',
    about: 'Four allemandes by the active couple: allemande right 5/8 with the person across, left once with your first contra corner (across and one place to your right), right 3/4 with the person across, left once with your second corner (across and one place to your left). Shown in a triple minor; it ends in an unusual place, usually followed by a swing in the middle.',

    group: 'four',
    anyNumber: true,
    path: (dancers, move, around) => cornersPlan(dancers, move, around).fns,
    hands: (dancers, move, around) => cornersPlan(dancers, move, around).holds,
    handsUp: 1.2,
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
      tip: 'Partner right, corner left, partner right, corner left. Keep walking: it’s one long curve, like a hey with hands. If you’re a corner: hold out your left hand, and all will be well.',
    },
    pet: ['Partner, corner, partner, corner… I need to lie down.', 'Contra corners! The boss level.'],
  });
