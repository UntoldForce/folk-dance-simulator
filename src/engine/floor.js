  // ---------- Building the floor ----------
  function layoutFloor(lines, sets, P, F) {
    const dancers = [], start = {}, couples = [], lineList = [], gap = P.neighborGap, half = P.partnerGap / 2;
    const add = (k, num, role, lark, robin, extra = {}) => {
      const couple = { id: `${k}.${num}`, line: k, num, role, lark: `${k}.${num}L`, robin: `${k}.${num}R`, waits: 0, ...extra };
      couples.push(couple);
      for (const [r, p] of [['lark', lark], ['robin', robin]]) {
        dancers.push({ id: couple[r], role: r, line: k, couple: couple.id, num, ones: role === 'ones' });
        start[couple[r]] = p;
      }
    };
    const faceIn = (p, cx) => ({ ...p, a: p.x > cx ? Math.PI : 0 });
    if (F.kind === 'square') {
      // A row of squares (one per line), or a grid of them (lines across, hands-fours down the hall).
      // A circle mixer is one big ring per line: 4 + 2 x "hands-fours" couples, about 1.6 m of the circle each.
      if (F.mixer) {
        const n = 4 + 2 * sets, R = Math.max(1.6, (n * 1.6) / TAU), S = 2 * R + 3;
        for (let k = 0; k < lines; k++) {
          const sq = { cx: (k - (lines - 1) / 2) * S, cy: 0, spacing: S, n, R };
          sq.top = R; sq.center = { x: sq.cx, y: 0 };
          lineList.push(sq);
          for (let m = 1; m <= n; m++) { const at = slotPlaces(sq, m, P); add(k, m, 'couples', at.lark, at.robin); }
        }
      } else {
      const rows = F.grid ? sets : 1, S = F.grid ? 2 * P.squareRadius + P.squareGap : 2 * P.squareRadius + 3;
      for (let row = 0; row < rows; row++) for (let k = 0; k < lines; k++) {
        const sq = { cx: (k - (lines - 1) / 2) * S, cy: ((rows - 1) / 2 - row) * S, spacing: S, n: 4, R: P.squareRadius };
        sq.top = sq.cy + P.squareRadius; sq.center = { x: sq.cx, y: sq.cy };
        const s = lineList.push(sq) - 1;
        for (let n = 1; n <= 4; n++) { const at = slotPlaces(sq, n, P); add(s, n, n % 2 ? 'heads' : 'sides', at.lark, at.robin); }
      }
      }
    } else if (F.kind === 'set') {
      // Each line is its own set of F.couples couples, one neighbor-gap apart, facing across.
      for (let k = 0; k < lines; k++) {
        const cx = (k - (lines - 1) / 2) * P.lineSpacing, n = F.couples, top = ((n - 1) / 2) * gap;
        lineList.push({ cx, top, places: Array.from({ length: n }, (_, i) => top - i * gap) });
        for (let i = 1; i <= n; i++) {
          const y = top - (i - 1) * gap, s = F.crossed(i) ? 1 : -1;
          add(k, i, 'set', faceIn({ x: cx + s * half, y }, cx), faceIn({ x: cx - s * half, y }, cx));
        }
      }
    } else if (F.kind === 'tempest') {
      // Minor sets 2.4 m apart down each line: the ones' line of four faces down between the side couples.
      for (let k = 0; k < lines; k++) {
        const cx = (k - (lines - 1) / 2) * 7, top = ((sets - 1) / 2) * TEMPEST_STEP;
        lineList.push({ cx, top });
        for (let j = 0; j < sets; j++) {
          const y = top - j * TEMPEST_STEP;
          for (const [b, side] of [[0, -1], [1, 1]]) {
            const o = tempestPlaces('ones', side, cx, y, P), t = tempestPlaces('twos', side, cx, y, P);
            add(k, 4 * j + b + 1, 'ones', o.lark, o.robin);
            add(k, 4 * j + b + 3, 'twos', t.lark, t.robin);
          }
        }
      }
    } else if (F.kind === 'sicilian') {
      // Couples evenly around each circle, P.partnerGap apart; partners side by side across the ring.
      const n = 2 * Math.max(2, sets), R = Math.max(1.6, (n * P.partnerGap) / TAU), dphi = TAU / n;
      for (let k = 0; k < lines; k++) {
        const cx = (k - (lines - 1) / 2) * (2 * R + 3);
        lineList.push({ cx, top: R, R, dphi, center: { x: cx, y: 0 } });
        for (let i = 0; i < n; i++) {
          const phi = Math.PI / 2 + i * dphi, ones = i % 2 === 0, F0 = ones ? phi + Math.PI / 2 : phi - Math.PI / 2;
          const out = { x: Math.cos(phi), y: Math.sin(phi) }, rightOut = ones;   // facing counter-clockwise, your right is outward
          const at = r => ({ x: cx + out.x * (R + r), y: out.y * (R + r), a: F0 });
          add(k, i + 1, ones ? 'ones' : 'twos', at(rightOut ? -gap / 2 : gap / 2), at(rightOut ? gap / 2 : -gap / 2));
        }
      }
    } else if (F.kind === 'f4f') {
      // Lines of four (or six) across the hall, P.partnerGap apart along it; ones' lines face down, twos' up.
      const per = F.perLine || 2, xs = per === 3 ? [-2, 0, 2] : [-1, 1];
      for (let k = 0; k < lines; k++) {
        const cx = (k - (lines - 1) / 2) * (per === 3 ? 7.5 : 5.5), rows = 2 * sets, top = ((rows - 1) / 2) * P.partnerGap;
        lineList.push({ cx, top });
        for (let row = 0; row < rows; row++) {
          const y = top - row * P.partnerGap, ones = row % 2 === 0, a = ones ? -Math.PI / 2 : Math.PI / 2;
          // Facing down, the robin's right-hand side is toward -x; facing up, toward +x.
          const s = ones ? -1 : 1;
          for (const [b, x0] of xs.entries()) {
            const lx = cx + x0 * gap - s * gap / 2, rx = cx + x0 * gap + s * gap / 2;
            add(k, row * per + b + 1, ones ? 'ones' : 'twos', { x: lx, y, a }, { x: rx, y, a });
          }
        }
      }
    } else {
      for (let k = 0; k < lines; k++) {
        const cx = (k - (lines - 1) / 2) * (F.grid ? 2 * P.partnerGap : P.lineSpacing), per = F.kind === 'triple' ? 3 : 2, top = ((sets * per - 1) / 2) * gap;
        lineList.push({ cx, top });
        for (let j = 0; j < sets; j++) {
          const roles = F.kind === 'triple' ? ['ones', 'twos', 'twos'] : ['ones', 'twos'];
          roles.forEach((role, i) => {
            let y;
            if (F.kind === 'becket') y = top - (2 * j + 0.5) * gap;
            else if (F.kind === 'triple') y = top - (3 * j + i) * gap;
            else y = top - (2 * j + (F.twosAt < 0 ? i : 1 - i)) * gap;
            const at = couplePlaces(F, role, cx, y, P), num = per * j + i + 1;
            add(k, num, role, faceIn(at.lark, cx), faceIn(at.robin, cx));
          });
        }
      }
    }
    couples.sort((a, b) => a.line - b.line || a.num - b.num);
    return { dancers, start, couples, lines: lineList };
  }

  // Form this time through's groups from where couples stand. Anyone left over is out (at an end).
  function formGroups(couples, lines, pose, P, F, midway, byFacing, before, stay, toward = {}, wasAt = {}) {
    const groups = [], outs = [], used = new Set(), gap = P.neighborGap;
    const midOf = c => ({ x: (pose[c.lark].x + pose[c.robin].x) / 2, y: (pose[c.lark].y + pose[c.robin].y) / 2 });
    const group = (members, frame, lineK) => {
      const keys = ['1', '2', '3', '4'];
      const ids = {};
      members.forEach((c, i) => { ids['L' + keys[i]] = c.lark; ids['R' + keys[i]] = c.robin; used.add(c); });
      const pts = Object.values(ids).map(id => pose[id]);
      // Which way along the hall each couple's neighbors were when they took hands (up +1, down -1, level 0): they
      // travel past them that way, so their next neighbors are beyond them (see the dancer's intuition below).
      const toward = {};
      if (members.length === 2) { const dy = midOf(members[1]).y - midOf(members[0]).y, s = Math.abs(dy) < 0.3 * gap ? 0 : Math.sign(dy); toward[members[0].id] = s; toward[members[1].id] = -s; }
      groups.push({ line: lineK, cx: lines[lineK].cx, cy: pts.reduce((s, p) => s + p.y, 0) / pts.length, ids, members, ones: members[0], twos: members[1], frame, toward });
    };
    // Grid contras: a couple belongs to whichever line they now stand in.
    const lineOf = c => (!F.grid || F.kind !== 'longways' ? c.line : lines.reduce((b, L, i) => (Math.abs(L.cx - midOf(c).x) < Math.abs(lines[b].cx - midOf(c).x) ? i : b), 0));
    if (F.kind === 'set') {
      // Each dancer takes the nearest spot in their set (either side); keys follow the places from the top,
      // so whoever stands in the top place this time through is the first couple.
      lines.forEach((L, s) => {
        const spots = L.places.flatMap((y, i) => [-1, 1].map(side => ({ place: i + 1, x: L.cx + side * P.partnerGap / 2, y })));
        const ids = couples.filter(c => c.line === s).flatMap(c => [c.lark, c.robin]), at = {}, options = [];
        for (const id of ids) spots.forEach((q, j) => options.push({ id, j, d: dist(pose[id], q) }));
        const takenSpot = new Set();
        for (const o of options.sort((a, b) => a.d - b.d)) if (!at[o.id] && !takenSpot.has(o.j)) { at[o.id] = spots[o.j]; takenSpot.add(o.j); }
        const keyed = {}, coupleOf = Object.fromEntries(couples.flatMap(c => [[c.lark, c], [c.robin, c]]));
        for (const id of ids) { const key = (id.endsWith('L') ? 'L' : 'R') + at[id].place; if (keyed[key]) return; keyed[key] = id; }
        const n = L.places.length;
        if (Object.keys(keyed).length !== 2 * n) return;
        const members = L.places.map((y, i) => coupleOf[keyed['L' + (i + 1)]]);
        members.forEach(c => used.add(c));
        groups.push({ line: s, cx: L.cx, cy: 0, ids: keyed, members, ones: members[0], twos: members[1], frame: null, longSet: L });
      });
    } else if (F.kind === 'tempest') {
      // Each ones couple takes hands with the side couple nearest it, on its own side of the set.
      for (const c of couples) {
        if (c.role !== 'ones') continue;
        const m = midOf(c), cx = lines[c.line].cx, side = Math.sign(m.x - cx) || 1;
        const t = couples.filter(q => q.role === 'twos' && q.line === c.line && !used.has(q) && Math.sign(midOf(q).x - cx) === side
          && Math.abs(midOf(q).y - m.y) < 0.5 * TEMPEST_STEP).sort((a, b) => dist(midOf(a), m) - dist(midOf(b), m))[0];
        if (!t) continue;
        const mt = midOf(t), o = mid(m, mt);
        group([c, t], { ox: o.x, oy: o.y, th: angleTo(mt, m) }, c.line);
        const across = side < 0 ? 0 : Math.PI;
        groups[groups.length - 1].faceIn = { [c.lark]: -Math.PI / 2, [c.robin]: -Math.PI / 2, [t.lark]: across, [t.robin]: across };
      }
    } else if (F.kind === 'square') {
      // Each dancer takes the lark's or robin's spot nearest to them; a square with all eight spots taken dances.
      // Keys follow the places (L1 is whoever stands in couple 1's lark spot), so partners can change.
      // The heads (places 1 and 3) and sides (2 and 4) can also dance as a hands-four: each `box` has the
      // frame figures for four are planned in (its first couple on +x facing -x).
      // Closest pairs of dancer and spot are settled first, so someone still in the middle (after a star)
      // goes to the nearest spot left over.
      const taken = lines.map(() => ({})), coupleOf = Object.fromEntries(couples.flatMap(c => [[c.lark, c], [c.robin, c]])), placed = new Set(), options = [];
      for (const c of couples) for (const role of ['lark', 'robin']) lines.forEach((sq, s) => {
        for (let k = 1; k <= sq.n; k++) options.push({ id: c[role], s, key: (role === 'lark' ? 'L' : 'R') + k, d: dist(pose[c[role]], slotPlaces(sq, k, P)[role]) });
      });
      for (const o of options.filter(o => o.d < 1.6).sort((a, b) => a.d - b.d)) {
        if (placed.has(o.id) || taken[o.s][o.key]) continue;
        taken[o.s][o.key] = o.id; placed.add(o.id);
      }
      lines.forEach((sq, s) => {
        const ns = Array.from({ length: sq.n }, (_, i) => i + 1), ids = taken[s], keys = ns.flatMap(k => ['L' + k, 'R' + k]);
        if (!keys.every(k => ids[k])) return;
        const members = ns.map(k => coupleOf[ids['L' + k]]);
        for (const k of keys) used.add(coupleOf[ids[k]]);
        const box = (a, b) => ({ ids: { L1: ids['L' + a], R1: ids['R' + a], L2: ids['L' + b], R2: ids['R' + b] }, frame: { ox: sq.cx, oy: sq.cy, th: slotAngle(a) } });
        groups.push({ line: s, cx: sq.cx, cy: sq.cy, ids: Object.fromEntries(keys.map(k => [k, ids[k]])), members, ones: members[0], twos: members[1],
          frame: { ox: sq.cx, oy: sq.cy, th: 0 }, center: sq.center, square: s, ring: sq, boxes: sq.n === 4 ? { heads: box(1, 3), sides: box(2, 4) } : null });
      });
    } else if (F.kind === 'triple') {
      // From the top of each line: each ones couple takes the next two couples below as twos and threes
      // (just one at the bottom of the line, making a hands-four).
      for (const L of lines.keys()) {
        const line = couples.filter(c => c.line === L).sort((a, b) => midOf(b).y - midOf(a).y);
        for (let i = 0; i < line.length; i++) {
          const c = line[i];
          if (c.role !== 'ones' || used.has(c)) continue;
          const below = [];
          for (let j = i + 1; j < line.length && below.length < 2; j++) {
            const q = line[j];
            if (q.role !== 'twos' || Math.abs(midOf(below.length ? below[below.length - 1] : c).y - midOf(q).y - gap) > 0.3 * gap) break;
            below.push(q);
          }
          if (below.length) group([c, ...below], null, L);
        }
      }
    } else if (F.kind === 'f4f' || F.kind === 'sicilian') {
      // Each ones couple takes hands with the twos couple they face, a partner-gap in front of them.
      for (const c of couples) {
        if (c.role !== 'ones') continue;
        const m = midOf(c), Fc = coupleFacing(pose[c.lark], pose[c.robin]), fx = Math.cos(Fc), fy = Math.sin(Fc);
        // The nearest twos couple in front of them (around a circle, "in front" curves a little).
        const ahead = couples.filter(q => q.role === 'twos' && q.line === c.line && !used.has(q)).map(q => ({ q, d: dist(midOf(q), m), dot: (midOf(q).x - m.x) * fx + (midOf(q).y - m.y) * fy }))
          .filter(o => o.dot > 0.5 * o.d && o.d < 1.6 * P.partnerGap).sort((a, b) => a.d - b.d)[0];
        const t = ahead && ahead.q;
        if (!t) continue;
        const mt = midOf(t), o = mid(m, mt);
        group([c, t], { ox: o.x, oy: o.y, th: angleTo(mt, m) }, c.line);
      }
    } else if (before) {
      // Dancer's intuition (Ryan): at every change of neighbors after the formation's first, each couple takes hands with
      // the nearest couple of the other role (ones with twos) that they haven't just danced with. This one rule picks the
      // same hands-fours as the formation-by-formation rules did in every dance that progressed (272 changes in the
      // library), and also works where they found nobody. A clueless dancer (experience under 25%) doesn't know to
      // look for new neighbors: they take hands with whoever is nearest, even the same couple again.
      // (After promenading round the set, partners side by side take hands with the couple they face: see below.)
      const knows = (P.experience ?? 1) >= 0.25, pairs = [];
      for (const c of couples) if (c.role === 'ones') for (const q of couples) if (q.role === 'twos' && lineOf(q) === lineOf(c)) {
        // (How far: between the nearest two of their dancers, as a dancer sees it. A couple's middle is no guide in a
        // ring or star, where partners stand across from each other.)
        const m = midOf(c), mq = midOf(q), d = Math.min(dist(m, mq), ...[c.lark, c.robin].flatMap(a => [q.lark, q.robin].map(b => dist(pose[a], pose[b]) + 0.2 * gap)));
        const old = before.has(c.id + '|' + q.id), had = x => [...before].some(k => k.startsWith(x.id + '|'));
        // (Neighbors are within reach: a place along the set, or across it on the diagonal. Staying put, only couples
        // without neighbors, back from the end, take new ones.)
        if (d > 1.7 * gap || (knows && old && !stay) || (stay && !old && (had(c) || had(q)))) continue;
        // Travelling past the couple you just danced with: your next neighbors are beyond them, the way you faced them
        // (ones past their twos, twos past their ones). Couples who stood level with theirs (a Becket) may go either way.
        const ahead = (x, y, s) => !knows || !s || (midOf(y).y - midOf(x).y) * s > 0.3 * gap;
        // (In a short wave across the set your new neighbors stand level with you, in your line: there it's the hands-four
        // as a whole that has moved on along the hall from where you met your last neighbors.)
        const level = Math.abs(midOf(q).y - m.y) < 0.3 * gap, cyNew = (m.y + mq.y) / 2;
        const movedOn = (x, s) => !s || (wasAt[x.id] != null && (cyNew - wasAt[x.id]) * s > 0.3 * gap);
        if (!stay && !(ahead(c, q, toward[c.id]) && ahead(q, c, toward[q.id])) && !(knows && level && !old && movedOn(c, toward[c.id]) && movedOn(q, toward[q.id]))) continue;
        // Facing each other (after promenading round the set) counts for a lot. (In a dance that changes neighbors
        // partway through, the end of the time through is no change at all: everyone stays with the neighbors they have.)
        let cost = stay && old ? -1 : d;
        if (byFacing) { const la = pose[c.lark].a; if (la != null) { const dot = ((mq.x - m.x) * Math.cos(la) + (mq.y - m.y) * Math.sin(la)) / Math.max(1e-6, d); cost += dot > 0.7 ? 0 : 3 * gap; } }
        pairs.push({ c, q, cost });
      }
      // Pair as many couples as can be, the nearest first: each ones couple tries its options from the nearest, and may
      // move another ones couple on to that couple's next option (so nobody is stranded at the end of the line when
      // everyone could have had someone).
      const opts = new Map(), match = new Map();
      for (const o of pairs.sort((a, b) => a.cost - b.cost)) { if (!opts.has(o.c)) opts.set(o.c, []); opts.get(o.c).push(o.q); }
      const tryPlace = (c, seen) => {
        for (const q of opts.get(c)) {
          if (seen.has(q)) continue;
          seen.add(q);
          if (!match.has(q) || tryPlace(match.get(q), seen)) { match.set(q, c); return true; }
        }
        return false;
      };
      for (const c of [...opts.keys()]) tryPlace(c, new Set());
      for (const o of pairs) if (match.get(o.q) === o.c && !used.has(o.c) && !used.has(o.q)) group([o.c, o.q], null, lineOf(o.c));
      // A couple the moves haven't brought to anyone new keeps dancing with the neighbors they have (and the check
      // reports that the dance doesn't progress), rather than everyone standing about.
      if (!stay) for (const c of couples) if (c.role === 'ones' && !used.has(c)) {
        const q = couples.find(x => x.role === 'twos' && !used.has(x) && before.has(c.id + '|' + x.id) && dist(midOf(c), midOf(x)) <= 1.7 * gap);
        if (q) group([c, q], null, lineOf(c));
      }
    } else {
      for (const c of couples) {
        if (c.role !== 'ones') continue;
        const m = midOf(c), cx = lines[c.line].cx;
        // After promenading round the set to new neighbors (byFacing), partners side by side take hands with the
        // twos couple they face: on the diagonal in a Becket set, or up or down the hall.
        const la = pose[c.lark].a, ra = pose[c.robin].a;
        if (byFacing && la != null && ra != null && Math.abs(wrap(la - ra)) < 0.6) {
          const fx = Math.cos(la), fy = Math.sin(la);
          const ahead = couples.filter(q => q.role === 'twos' && lineOf(q) === lineOf(c) && !used.has(q)).map(q => ({ q, d: dist(midOf(q), m), dot: (midOf(q).x - m.x) * fx + (midOf(q).y - m.y) * fy }))
            .filter(o => o.dot > 0.7 * o.d && o.d < 1.6 * P.partnerGap).sort((a, b) => a.d - b.d)[0];
          if (ahead) group([c, ahead.q], null, lineOf(c));
          continue;
        }
        // Partners standing side by side on one side of the set (a Becket, or a contra regrouping partway through,
        // after a slide along the set) take hands with the twos level with them across the set; partners across the set
        // (improper and the like), with the twos where the formation puts them (one place below, or above).
        const sideBySide = F.kind === 'becket' || (midway && Math.abs(m.x - cx) > 0.25), want = sideBySide ? 0 : F.twosAt * gap;
        const t = couples.find(q => q.role === 'twos' && lineOf(q) === lineOf(c) && !used.has(q) && Math.abs(midOf(q).y - m.y - want) < 0.3 * gap
          && (!sideBySide || Math.sign(midOf(q).x - cx) === -Math.sign(m.x - cx)));
        if (t) group([c, t], null, lineOf(c));
      }
    }
    for (const c of couples) if (!used.has(c)) outs.push({ couple: c, cx: lines[lineOf(c)].cx, end: c.role === 'twos' ? 'top' : 'bottom' });
    return { groups, outs };
  }

  function whoSets(who, ids) {
    const { L1, R1, L2, R2, L3, R3 } = ids;
    if (ids.L4) {
      // A whole square (or circle): your corner is the robin on your left (the couple before yours, counter-clockwise).
      const n = Object.keys(ids).length / 2, L = k => ids['L' + k], R = k => ids['R' + k], ns = Array.from({ length: n }, (_, i) => i + 1);
      switch (who) {
        case 'opposites': return n === 4 ? ns.map(k => [L(k), R((k + 1) % 4 + 1)]) : [];
        case 'neighbors': case 'corners': return ns.map(k => [L(k), R(k === 1 ? n : k - 1)]);
        case 'larks': return n === 4 ? [[L(1), L(3)], [L(2), L(4)]] : [];
        case 'robins': return n === 4 ? [[R(1), R(3)], [R(2), R(4)]] : [];
        case 'four': case 'all': return [Object.values(ids)];
        default: return ns.map(k => [L(k), R(k)]);
      }
    }
    switch (who) {
      case 'partners': return L3 ? [[L1, R1], [L2, R2], [L3, R3]] : [[L1, R1], [L2, R2]];
      case 'threes': return L3 ? [[L3, R3]] : [];
      case 'four': return [[L1, R1, L2, R2]];
      case 'all': return [L3 ? [L1, R1, L2, R2, L3, R3] : [L1, R1, L2, R2]];
      case 'neighbors': case 'corners': case 'opposites': return [[L1, R2], [L2, R1]];
      case 'shadows': return [];   // (in the next hands-four: see planOne)
      case 'beside': case 'sameRole': return [[L1, L2], [R1, R2]];   // English neighbours in a proper set: the one beside you
      case 'firstCorners': return [[L1, R2]];
      case 'secondCorners': return [[R1, L2]];
      case 'larks': return [[L1, L2]];
      case 'robins': return [[R1, R2]];
      case 'ones': return [[L1, R1]];
      case 'twos': return [[L2, R2]];
      default: return [[L1, R1, L2, R2]];
    }
  }

  // Turn a path's facing toward `target` over the last part of the figure (up to 1.5 beats).
  function turnAtEnd(f, target, beats) {
    if (target == null) return f;
    const w = Math.min(0.4, 1.5 / beats), fix = wrap(target - f(1).a);   // how far off the figure would end
    return u => { const p = f(u); return u <= 1 - w ? p : { ...p, a: p.a + fix * mj((u - 1 + w) / w) }; };
  }

  // Couples of a square gone visiting: each stands inside the square, robin on the lark's right as they face out at one at home. With `lead`, any of the couples
  // `act` still at home are paired with the one on their right, to go there. The four stand in a frame with the visitors on
  // its +x side, as the ones.
  function visitsOf(g, from, act, lead) {
    if (!g.boxes) return [];
    const loc = id => toLocal(g.frame, from[id]), R = g.ring.R, at = k => mid(loc(g.ids['L' + k]), loc(g.ids['R' + k])), out = [], taken = new Set();
    for (const k of [1, 2, 3, 4]) {
      if (act && !act.includes(k)) continue;
      const m = at(k), r = Math.hypot(m.x, m.y), L = loc(g.ids['L' + k]), face = Math.atan2(m.y, m.x), away = r < R * 0.75 && r > 0.15 && dist(L, loc(g.ids['R' + k])) < 1.6 && Math.cos(angleTo(L, loc(g.ids['R' + k])) - face + Math.PI / 2) > 0.5;
      if (!away && !lead) continue;
      const slot = away ? ((Math.round((face - slotAngle(1)) / (Math.PI / 2)) % 4) + 4) % 4 + 1 : k % 4 + 1;
      if (slot === k || taken.has(slot)) continue;
      taken.add(slot);
      const inner = Math.max(0.4, R - 1.2), d = (R + inner) / 2, phi = slotAngle(slot), o = toWorld(g.frame, { x: d * Math.cos(phi), y: d * Math.sin(phi) });
      out.push({ k, slot, ids: { L1: g.ids['L' + k], R1: g.ids['R' + k], L2: g.ids['L' + slot], R2: g.ids['R' + slot] }, frame: { ox: o.x, oy: o.y, th: g.frame.th + phi + Math.PI }, visitGap: (R - inner) / 2 });
    }
    return out;
  }

  const standStill = p => { const f = () => p; f.still = true; return f; };
  // Where a couple crossing to side sx finishes along the set: level with the group's middle, or, on a diagonal
  // (the two couples a place apart), level with those already on that side.
  const sideY = (ps, ctx, call, c) => sx => {
    if (!call.diag) return c.y;
    const on = ps.filter(p => Math.sign(p.x - ctx.cx) === sx);
    return on.length ? on.reduce((s, p) => s + p.y, 0) / on.length : c.y;
  };

  // Dancers give each other room. Where two would pass closer than `bodyGap` during a figure, both ease aside
  // a little, smoothly, as real dancers do; at the start and end of the figure nobody is moved, so figures still
  // join up. Returns the adjusted paths, and the closest pairs still left (a real bump, reported in the checks).
  // Dancers in `bound` pairs (holding hands in a promenade) are nudged as one, keeping their hands joined.
  // Two couples of a hands-four swinging (or allemanding) at once (Ryan: nobody may pass between dancers holding
  // hands): if their swings would overlap (say both couples change sides of the set while swinging), each couple, swinging as one,
  // curves round the other, passing by the left, just far enough that their swings stay a body's width apart.
  // (`gap`: how far apart the two turning circles stay; a swing's need a body's width, an allemande's, at arm's
  // length and slower, only to stay clear of each other.)
  function keepSwingsApart(fns, pairs, P, radius = P.swingRadius, gap = P.bodyGap) {
    const N = 60, D = 2 * radius + gap, us = Array.from({ length: N + 1 }, (_, k) => k / N);
    const cen = ([a, b], u) => { const p = fns[a](u), q = fns[b](u); return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; };
    const d = us.map(u => { const A = cen(pairs[0], u), B = cen(pairs[1], u); return { x: A.x - B.x, y: A.y - B.y }; });
    const len = v => Math.hypot(v.x, v.y);
    let kmin = 0; d.forEach((v, k) => { if (len(v) < len(d[kmin])) kmin = k; });
    if (len(d[kmin]) >= D) return;
    const R = { x: d[N].x - d[0].x, y: d[N].y - d[0].y };
    let q;
    if (len(R) > 0.2) {
      q = { x: R.y / len(R), y: -R.x / len(R) };                 // the first couple's right, as it goes past the other
      const s0 = d[kmin].x * q.x + d[kmin].y * q.y;
      if (Math.abs(s0) > 0.02 && s0 < 0) q = { x: -q.x, y: -q.y }; // (already passing the other way: keep to it)
    } else q = len(d[kmin]) > 0.02 ? { x: d[kmin].x / len(d[kmin]), y: d[kmin].y / len(d[kmin]) } : { x: 1, y: 0 };
    const qp = { x: -q.y, y: q.x };
    const need = d.map(v => { const side = v.x * qp.x + v.y * qp.y, along = v.x * q.x + v.y * q.y;
      return Math.abs(side) >= D ? 0 : Math.max(0, (Math.sqrt(D * D - side * side) - along) / 2); });
    // (Eased in and out: the widest need nearby, then averaged, and nothing at the very start and end.)
    const W = Math.round(N * 0.12), wide = need.map((v, k) => Math.max(...need.slice(Math.max(0, k - W), k + W + 1)));
    const sm = wide.map((v, k) => { const w = wide.slice(Math.max(0, k - W), k + W + 1); return (w.reduce((a, b) => a + b, 0) / w.length) * Math.min(1, k / 6, (N - k) / 6); });
    const at = u => { const x = clamp01(u) * N, k = Math.min(N - 1, Math.floor(x)); return lerp(sm[k], sm[k + 1], x - k); };
    pairs.forEach((pr, n) => { const sg = n === 0 ? 1 : -1;
      for (const id of pr) { const f = fns[id]; fns[id] = u => { const p = f(u), s = sg * at(u); return { ...p, x: p.x + s * q.x, y: p.y + s * q.y }; }; } });
  }

  function makeRoom(fs, ids, beats, P, bound = []) {
    const N = Math.max(24, Math.round(beats * 10)), G = P.bodyGap, us = Array.from({ length: N + 1 }, (_, k) => k / N);
    const base = ids.map(id => us.map(u => fs[id](u))), dx = ids.map(() => new Float64Array(N + 1)), dy = ids.map(() => new Float64Array(N + 1));
    // (The same places as plain lists of numbers: most of this is comparing distances, a quarter of the work of loading
    // a dance. `clear`: a pair plainly further apart than d, told without a square root.)
    const bx = base.map(path => Float64Array.from(path, p => p.x)), by = base.map(path => Float64Array.from(path, p => p.y));
    const at = (i, k) => ({ x: bx[i][k] + dx[i][k], y: by[i][k] + dy[i][k] });
    const clear = (i, j, k, d) => { const x = bx[i][k] + dx[i][k] - bx[j][k] - dx[j][k], y = by[i][k] + dy[i][k] - by[j][k] - dy[j][k]; return x * x + y * y > d * d * 1.000001 + 1e-9; };
    // Pairs that are ever close, found once from the paths as planned: only dancers whose areas of the floor
    // overlap during the figure are compared step by step.
    const box = base.map(path => path.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), x1: Math.max(b.x1, p.x), y0: Math.min(b.y0, p.y), y1: Math.max(b.y1, p.y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }));
    const order = ids.map((id, i) => i).sort((i, j) => box[i].x0 - box[j].x0), near = [];
    for (let a = 0; a < order.length; a++) for (let b = a + 1; b < order.length; b++) {
      const i = order[a], j = order[b];
      if (box[j].x0 > box[i].x1 + G) break;
      if (box[j].y0 > box[i].y1 + G || box[i].y0 > box[j].y1 + G) continue;
      let close = false; for (let k = 0; k <= N && !close; k++) close = Math.abs(bx[i][k] - bx[j][k]) < G + 0.3 && Math.abs(by[i][k] - by[j][k]) < G + 0.3;
      if (close) near.push(i < j ? [i, j] : [j, i]);
    }
    if (!near.length) return { fs, bumps: [] };
    const kernel = [1, 2, 3, 4, 3, 2, 1], ksum = 16, fade = k => Math.min(1, k / 4, (N - k) / 4);
    // Two dancers walking past each other step aside, sideways to the way they pass, and each keeps to the same
    // side all the way past (by the right shoulder if they'd meet head on). Dancers barely moving just ease apart.
    const vel = (i, k) => { const a = base[i][Math.max(0, k - 1)], b = base[i][Math.min(N, k + 1)]; return { x: b.x - a.x, y: b.y - a.y }; };
    const sideOf = near.map(([i, j]) => {
      let kmin = 0, dmin = Infinity;
      for (let k = 0; k <= N; k++) { if (clear(i, j, k, dmin)) continue; const d = Math.hypot(bx[i][k] - bx[j][k], by[i][k] - by[j][k]); if (d < dmin) { dmin = d; kmin = k; } }
      const vi = vel(i, kmin), vj = vel(j, kmin), v = { x: vi.x - vj.x, y: vi.y - vj.y }, n = Math.hypot(v.x, v.y);
      if (n < 1e-6) return 1;
      const off = ((base[i][kmin].x - base[j][kmin].x) * v.y - (base[i][kmin].y - base[j][kmin].y) * v.x) / n;   // + : i is to the right
      return Math.abs(off) < 0.02 ? 1 : Math.sign(off);
    });
    let moved = false;
    for (let round = 0; round < 8; round++) {
      const px = ids.map(() => new Float64Array(N + 1)), py = ids.map(() => new Float64Array(N + 1));
      let any = false;
      near.forEach(([i, j], n) => { for (let k = 1; k < N; k++) {
        if (clear(i, j, k, G)) continue;
        const a = at(i, k), b = at(j, k), d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d >= G) continue;
        any = true;
        const vi = vel(i, k), vj = vel(j, k), v = { x: vi.x - vj.x, y: vi.y - vj.y }, sp = Math.hypot(v.x, v.y) * N / beats;   // m per beat
        let ux, uy;
        if (sp > 0.15) { ux = (v.y / Math.hypot(v.x, v.y)) * sideOf[n]; uy = (-v.x / Math.hypot(v.x, v.y)) * sideOf[n]; }
        else if (d > 1e-3) { ux = (a.x - b.x) / d; uy = (a.y - b.y) / d; }
        else { ux = -Math.sin(base[i][k].a || 0); uy = Math.cos(base[i][k].a || 0); }
        const push = (G - d) / 2 + 0.01;
        px[i][k] += ux * push; py[i][k] += uy * push; px[j][k] -= ux * push; py[j][k] -= uy * push;
      } });
      if (!any) break;
      moved = true;
      // (A promenading couple steps aside together: each takes the average of the two nudges.)
      for (const [a, b] of bound) { const i = ids.indexOf(a), j = ids.indexOf(b); if (i < 0 || j < 0) continue;
        for (let k = 1; k < N; k++) { const mx = (px[i][k] + px[j][k]) / 2, my = (py[i][k] + py[j][k]) / 2; px[i][k] = px[j][k] = mx; py[i][k] = py[j][k] = my; } }
      // Spread each nudge over the beats around it, so dancers drift aside rather than jump.
      for (let i = 0; i < ids.length; i++) for (let k = 1; k < N; k++) {
        let sx = 0, sy = 0;
        kernel.forEach((w, o) => { const q = k + o - 3; if (q > 0 && q < N) { sx += w * px[i][q]; sy += w * py[i][q]; } });
        dx[i][k] += (sx / ksum) * 2.2 * fade(k); dy[i][k] += (sy / ksum) * 2.2 * fade(k);
      }
    }
    const bumps = [];
    for (const [i, j] of near) {
      let best = Infinity, when = 0;
      for (let k = 0; k <= N; k++) { if (clear(i, j, k, best)) continue; const a = at(i, k), b = at(j, k), d = Math.hypot(a.x - b.x, a.y - b.y); if (d < best) { best = d; when = k / N; } }
      if (best < G - 0.08) bumps.push({ a: ids[i], b: ids[j], d: best, u: when });
    }
    if (!moved) return { fs, bumps };
    const out = {};
    ids.forEach((id, i) => {
      const f = fs[id];
      if (!dx[i].some(v => v) && !dy[i].some(v => v)) { out[id] = f; return; }
      out[id] = u => { const p = f(u), v = clamp01(u) * N, k = Math.min(N - 1, Math.floor(v)), s = v - k;
        return { ...p, x: p.x + lerp(dx[i][k], dx[i][k + 1], s), y: p.y + lerp(dy[i][k], dy[i][k + 1], s) }; };
    });
    return { fs: out, bumps };
  }
  const faceInFrom = (p, cx) => (Math.abs(p.x - cx) > 0.1 ? (p.x > cx ? Math.PI : 0) : null);

  // When neighbors change (Ryan, December 2026): the card's marks and words ("⁋", "to new neighbors") say where, and
  // usually that works. Where it doesn't make the dance progress, the dancers try every other moment, as someone
  // learning a dance would, and take the one where it works most smoothly: everyone back in their places a time through
  // later, nobody walking into anyone, and nobody hurrying (no faster than dances that work already move). Nothing here
  // knows any dance or any figure: it only watches where the dancers end up. A note says when this happens.
  const RESCUE_SPEED = 1.8;   // m per beat: nine in ten of the shared dances that already progress never go faster
  const rescueMemo = new Map();
  const crossesDiagonally = dance => dance.parts.some(q => q.calls.some(k => k.diag && (k.fig === 'rightLeftThrough' || (k.fig === 'hey' && k.turns === 0.5))));
  const compile = (dance, opts = {}) => withMoves(dance.made, () => { const n = linesToCopy(dance, opts); return n ? copyLines(compileDance(dance, { ...opts, lines: 1 }), n, dance, opts) : compileDance(dance, opts); });
  const packs = new WeakMap(), packOf = m => { let s = packs.get(m); if (!s) packs.set(m, s = packMove(m)); return s; };
  function compileDance(dance, opts = {}) {
    // Whole couples crossing the set on a diagonal ("left diagonal right and left through", "left diagonal half hey", in a
    // Becket dance): each one lands them in another hands-four, so a dance can go two, four or five places in a time
    // through (Ryan: 40 Years of Penguin Pam, a quintuple progression). Danced as written, taking hands with whoever is
    // there each time (`stand`, see compileOnce), and the places are counted from where everyone ends up. Used where
    // everyone does end up together, the same number of places along, without bumps.
    if (/^becket/.test(dance.formation) && !dance.twice && !opts.leadIn && opts.forceRegroup == null && !opts.noRescue && crossesDiagonally(dance)) {
      const key = JSON.stringify(['stand', dance.formation, dance.parts.map(q => q.calls.map(k => [k.beats, k.text, ...(k.made ? [packOf(k.made)] : [])]))]);
      if (!rescueMemo.has(key)) {
        const r = compileOnce(dance, { lines: 1, sets: 5, passes: 3, loop: false, stand: true });
        rescueMemo.set(key, r.progression.firstBad < 0 && !r.puzzled.some(q => q.why === 'bump') ? r.progression.expected : 0);
      }
      if (rescueMemo.get(key)) {
        if (!dance.meta.progression) dance.progression = rescueMemo.get(key);   // (the card doesn't say, as on ContraDB)
        return compileOnce(dance, { ...opts, stand: true, places: rescueMemo.get(key) });
      }
    }
    // "Becket" with nothing in the dance to say which way it goes (Eight Years and Still Swinging, from Christine's card:
    // its "next neighbor" is on the larks' left): if it only works counter-clockwise, as written, it is that way round.
    if (dance.becketUnsaid && dance.formation === 'becketCW' && opts.forceRegroup == null && !opts.leadIn) {
      const cw = compile({ ...dance, becketUnsaid: false, becketFlipped: true }, opts);   // (as written, clockwise: no flip below)
      if (cw.progression.firstBad < 0 && cw.rescuedAt == null && !cw.swingFlip) return cw;
      const key = JSON.stringify(['ccw', dance.parts.map(q => q.calls.map(k => [k.beats, k.text, ...(k.made ? [packOf(k.made)] : [])]))]);
      if (!rescueMemo.has(key)) {
        const small = { lines: 1, sets: 3, passes: 2, loop: false, params: opts.params };
        rescueMemo.set(key, compileOnce({ ...dance, formation: 'becketCCW', becketUnsaid: false }, small).progression.firstBad < 0);
      }
      if (!rescueMemo.get(key)) return cw;
      dance.formation = 'becketCCW'; dance.becketUnsaid = false;
      dance.warnings.push({ level: 'info', text: `The formation says Becket without a direction; read as counter-clockwise, the way this dance progresses.` });
      return compile(dance, opts);
    }
    // A Becket dance whose moves go the other way round from its label (Carrot Cake and Candles says counter-clockwise,
    // but its "promenade left diagonal" goes clockwise): dancers dance the calls, so where the dance doesn't progress
    // the way the label says but does, as written, the other way, it is danced the way its moves go. (Not when a move
    // names the way round, "slide left", "clockwise": then the label and the moves agree, and something else is wrong.)
    const saysWay = () => dance.parts.some(q => q.calls.some(k => /clockwise|\bc?cw\b|slide (to the )?(left|right)/i.test(k.text)));
    if (/^becketC/.test(dance.formation) && !dance.becketUnsaid && !dance.becketFlipped && opts.forceRegroup == null && !opts.leadIn && !opts.noRescue && !saysWay()) {
      const other = dance.formation === 'becketCW' ? 'becketCCW' : 'becketCW';
      const key = JSON.stringify(['becketFlip', dance.formation, dance.parts.map(q => q.calls.map(k => [k.beats, k.text, ...(k.made ? [packOf(k.made)] : [])]))]);
      if (!rescueMemo.has(key)) {
        const small = { lines: 1, sets: 3, passes: 2, loop: false, params: opts.params };
        rescueMemo.set(key, compileOnce(dance, small).progression.firstBad >= 0 && compileOnce({ ...dance, formation: other }, small).progression.firstBad < 0);
      }
      if (rescueMemo.get(key)) {
        const said = dance.formation === 'becketCW' ? 'clockwise' : 'counter-clockwise', done = other === 'becketCW' ? 'clockwise' : 'counter-clockwise';
        dance.formation = other; dance.becketFlipped = true;
        dance.warnings.push({ level: 'info', text: `The formation says Becket ${said}, but the dance's moves carry the couples ${done}; danced the way the moves go.` });
      }
    }
    const c = compileOnce(dance, opts);
    const longSet = c.kind === 'longways' || c.kind === 'becket';
    if (!longSet || c.progression.firstBad < 0 || opts.leadIn || opts.forceRegroup != null || opts.noRescue || (opts.passes || 0) < 2 || (dance.progression || 1) > 1) return c;
    // (Worked out once for each dance, on a small set, and remembered.)
    const swing = opts.params && opts.params.swingBeatsPerTurn;
    const key = JSON.stringify([dance.formation, dance.parts.map(q => q.calls.map(k => [k.beats, k.text, ...(k.made ? [packOf(k.made)] : [])])), swing]);
    if (!rescueMemo.has(key)) {
      if (rescueMemo.size > 200) rescueMemo.clear();
      const small = { lines: 1, sets: 3, passes: 2, loop: false, params: swing ? { swingBeatsPerTurn: swing } : undefined };
      const score = r => ({ bumps: r.puzzled.filter(q => q.why === 'bump').length, speed: topSpeed(r) });
      const c0 = compileOnce(dance, small), mine = score(c0), n = c0.flatCalls.length, tried = new Set(c0.changeAtEnd ? [-1] : c0.changeAfter);
      const fits = r => { if (r.progression.firstBad >= 0) return null; const sc = score(r); return sc.speed > Math.max(RESCUE_SPEED, mine.speed) || sc.bumps > mine.bumps ? null : sc; };
      // First, as dancers who know the dance would: a swing finished on the other side of the set (the least clear
      // swings first, one, then two), keeping the one with fewest bumps.
      const sw = [...c0.swingSure].filter(([, v]) => v < 99).sort((a, b) => a[1] - b[1]).map(([k]) => k);
      let flip = null;
      for (const sets of [sw.map(k => [k]), sw.flatMap((a, i) => sw.slice(i + 1).map(b => [a, b]))]) {
        for (const ks of sets) {
          const sc = fits(compileOnce(dance, { ...small, flipSwing: ks }));
          if (sc && (!flip || sc.bumps < flip.sc.bumps)) flip = { sc, ks };
          if (flip && !flip.sc.bumps) break;
        }
        if (flip) break;
      }
      // Else, when neighbors change: latest moment first (dancers stay with their neighbors until they are done with
      // them); keep the one with fewest bumps.
      let best = null;
      if (!flip) for (const k of [-1, ...Array.from({ length: n - 1 }, (_, i) => n - 2 - i)]) {
        if (tried.has(k)) continue;
        const sc = fits(compileOnce(dance, { ...small, forceRegroup: k }));
        if (!sc) continue;
        if (!best || sc.bumps < best.sc.bumps) best = { sc, k };
        if (!best.sc.bumps) break;
      }
      // Else both at once (Going Our Opposite Waves: an unclear swing finished on the other side, and the change of
      // neighbors where the card's mark is, at the end): one swing at a time, the latest moment first.
      // (Only where the card points: at its mark, or just before the marked move, or at the end when the mark is on
      // the last move or there is none. Anywhere else, a dance that happens to come out right isn't the dance.)
      const marks = c0.flatCalls.map((q, i) => (/⁋/.test(q.text) ? i : -1)).filter(i => i >= 0);
      const pointed = new Set(marks.length ? marks.flatMap(i => (i === n - 1 ? [-1, n - 2] : [i, i - 1])) : [-1]);
      let both = null;
      if (!flip && !best) for (const k of [-1, ...Array.from({ length: n - 1 }, (_, i) => n - 2 - i)]) {
        if (tried.has(k) || !pointed.has(k)) continue;
        for (const s of sw) {
          const sc = fits(compileOnce(dance, { ...small, flipSwing: [s], forceRegroup: k }));
          if (sc && (!both || sc.bumps < both.sc.bumps)) both = { sc, ks: [s], k };
        }
        if (both && !both.sc.bumps) break;
      }
      rescueMemo.set(key, flip ? { flip: flip.ks } : best ? best.k : both ? { flip: both.ks, k: both.k } : null);
    }
    const k = rescueMemo.get(key);
    if (k && k.flip) {
      const r = compileOnce(dance, { ...opts, flipSwing: k.flip, ...(k.k != null ? { forceRegroup: k.k } : {}) });
      if (r.progression.firstBad >= 0) return c;
      for (const i of k.flip) {
        const what = `“${r.flatCalls[i].text.replace(/\s*[⁋+*]+\s*$/, '')}”`, clear = (c.swingSure.get(i) || 0) > 0.1;
        r.warnings.push({ level: 'info', text: `${what} could finish on either side of the set${clear ? ' (the nearer side is the usual guess)' : ''}; here it finishes on the side where the dance carries on to new neighbors.` });
      }
      r.swingFlip = k.flip;
      if (k.k != null) changedAt(r, k.k);
      return r;
    }
    if (k == null) return c;
    const r = compileOnce(dance, { ...opts, forceRegroup: k });
    if (r.progression.firstBad >= 0) return c;
    changedAt(r, k);
    return r;
  }
  function changedAt(r, k) {
    const where = k < 0 ? 'at the end of the time through' : `after “${r.flatCalls[k].text.replace(/\s*[⁋+*]+\s*$/, '')}”`;
    r.warnings.unshift({ level: 'warn', rescue: true, text: `Progression: as written, the dancers don't move on to new neighbors, so here they change neighbors ${where}, where the dance works. Check the card's progression mark (⁋), or a figure that should take them along the set.` });
    r.rescuedAt = k;
  }
  // The fastest any dancer moves in the second time through (m per beat), sampled every quarter beat, as planned
  // (each move on its own: the flow between moves doesn't change which progression works).
  function topSpeed(c) {
    let m = 0;
    const ids = c.dancers.map(d => d.id), t0 = c.perPass, t1 = Math.min(c.total, 2 * c.perPass);
    for (const id of ids) { let a = planAt(c, id, t0); for (let t = t0 + 0.25; t <= t1 + 1e-9; t += 0.25) { const b = planAt(c, id, t); m = Math.max(m, Math.hypot(b.x - a.x, b.y - a.y) / 0.25); a = b; } }
    return m;
  }
