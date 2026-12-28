  // How experienced dancers must be for the dance's progression to work (Ryan): the lowest experience, of 0%
  // (clueless), 25% (beginner), 50% (intermediate), 75% (experienced) and 100% (expert), from which every more
  // experienced floor also progresses. null: it doesn't progress even with experts, or the formation has no ends.
  const LEVELS = [0, 0.25, 0.5, 0.75, 1], LEVEL_NAMES = ['clueless', 'beginner', 'intermediate', 'experienced', 'expert'];
  function progressionLevel(dance, opts = { lines: 1, sets: 3, passes: 4 }) {
    // (A dance whose change of neighbors had to be moved to make it work is judged with it moved there.)
    const at = compile(dance, opts).rescuedAt, fix = at != null ? { forceRegroup: at } : {};
    const works = x => compile(dance, { ...opts, ...fix, params: { ...(opts.params || {}), experience: x } }).progression.firstBad < 0;
    let level = null;
    for (let i = LEVELS.length - 1; i >= 0; i--) { if (works(LEVELS[i])) level = LEVELS[i]; else break; }
    return level == null ? null : { level, name: LEVEL_NAMES[LEVELS.indexOf(level)] };
  }

  // A quick health check of one dance, for looking through many at once: the lines it can't read, the time through
  // its progression first goes wrong in, and its first bump and hand problem. ok is true when there are none.
  function review(text) {
    let dance, c;
    try { dance = parseDance(text); c = compile(dance, { lines: 1, sets: 3, passes: 4 }); }
    catch (e) { return { title: (text.trim().split('\n')[0] || 'Untitled dance').trim(), crash: e.message, unread: [], ok: false }; }
    const unread = dance.parts.flatMap(p => p.calls.filter(k => !k.fig).map(k => k.unknownPart ? `${k.text} (“${k.unknownPart}”)` : k.text));
    const partial = dance.parts.flatMap(p => p.calls.filter(k => k.partial).map(k => `${k.text} (${k.partial.join(', ')})`));
    const bump = c.warnings.find(w => w.bump), hands = c.warnings.find(w => w.hands && w.level === 'warn');
    const logic = c.warnings.find(w => w.logic && w.level === 'warn');
    const progression = unread.length ? -1 : c.progression.firstBad;
    return { title: dance.title || 'Untitled dance', author: dance.author, formation: dance.formation, beats: c.perPass, unread, partial, progression,
      bump: bump && bump.text, hands: hands && hands.text, logic: logic && logic.text, ok: !unread.length && progression < 0 && !bump && !hands && !logic };
  }
  // The formation a longways or Becket dance is in when it meets new neighbors (Nicole: many dances start Becket but
  // progress improper): the hands-four nearest the middle, at the moment its new neighbors come together (the first
  // regroup of the second time through, or its start). Improper: the couple above has crossed over; indecent: the
  // couple below has; proper: neither; Becket: partners side by side, the couples across from each other.
  function progressesIn(c) {
    if (!(c.kind === 'longways' || c.kind === 'becket')) return null;
    const ps = c.passes[1] || c.passes[0]; if (!ps) return null;
    const st = ps.stages && ps.stages.length ? ps.stages[0] : ps, g = (st.groups || []).slice().sort((a, b) => Math.abs(a.cy) - Math.abs(b.cy))[0];
    if (!g || !g.ones || !g.twos) return null;
    const cp = id => c.couples.find(k => k.id === id), A = cp(g.ones), B = cp(g.twos); if (!A || !B) return null;
    const at = id => poseAt(c, id, st.t0 + 1e-6), side = q => (q.x > g.cx ? 1 : -1);
    let [u, d] = [[at(A.lark), at(A.robin)], [at(B.lark), at(B.robin)]];
    if ((u[0].y + u[1].y) < (d[0].y + d[1].y)) [u, d] = [d, u];
    if (side(u[0]) === side(u[1]) && side(d[0]) === side(d[1]) && side(u[0]) !== side(d[0])) return 'Becket';
    const level = Math.abs(u[0].y - u[1].y) < 0.4 && Math.abs(d[0].y - d[1].y) < 0.4, gap = (u[0].y + u[1].y - d[0].y - d[1].y) / 2;
    if (!level || gap < 0.6 || side(u[0]) === side(u[1]) || side(d[0]) === side(d[1])) return gap < 0.3 ? 'a line of four across the set' : null;
    const uCrossed = side(u[0]) > 0, dCrossed = side(d[0]) > 0;
    return uCrossed && !dCrossed ? 'improper' : !uCrossed && dCrossed ? 'indecent' : !uCrossed && !dCrossed ? 'proper' : null;
  }
