  // ---------- Ratings: Difficulty, Flow and Speed, 1–5 stars (Ryan, December 2026; DESIGN.md "Dance ratings") ----------
  // Each rating answers a question a caller or a dancer asks, and its stars mean the same whatever other dances there
  // are (nothing is graded on a curve):
  //   Difficulty: how experienced must the crowd be, for hardly anyone to get lost?
  //   Flow:       does each move leave me ready for the next: a free hand, facing the right way, on time?
  //   Speed:      how much ground do my feet cover, and how tight is the timing?
  // Every star is explained by moments in the dance ({ text, t }: t is the beat, so the page can go there).
  //
  // How hard each move is for a crowd, on the dancers' experience scale (0: nobody needs telling; 0.5: a usual evening's
  // dancers manage; 1: experts). Checked against which moves beginners' programmes leave out (docs/RATINGS.md).
  const MOVE_SKILL = {
    circle: 0.05, longLines: 0, forwardBack: 0, clap: 0, honour: 0, upDouble: 0, balance: 0.05, balanceRing: 0.05, set: 0.05, adjust: 0.05,
    upHall: 0.05, fallBack: 0.05, star: 0.05, dosido: 0.1, twoHandTurn: 0.05, swing: 0.1, downHall: 0.1, promenade: 0.25, passThrough: 0.2,
    turnSingle: 0.1, turnAlone: 0.1, armTurn: 0.1, handTurn: 0.1, shortLines: 0.1, leadDown: 0.1, cue: 0.1,
    allemande: 0.15, shoulderRound: 0.15, seesaw: 0.2, turnAsCouple: 0.2, siding: 0.2, shift: 0.2, outside: 0.2, singleFile: 0.2, promenadeAround: 0.2,
    petronella: 0.25, halfSashay: 0.25, promenadeAcross: 0.25, rollAway: 0.3, californiaTwirl: 0.3, chain: 0.3, courtesyTurn: 0.3, castOff: 0.3,
    gate: 0.3, cross: 0.3, trade: 0.3, giveAndTake: 0.4, rightLeftThrough: 0.35, pullBy: 0.2, boxTheGnat: 0.35, balanceWave: 0.35, formWave: 0.35,
    slice: 0.35, archDive: 0.35, slideWave: 0.4, walkDiagonal: 0.4, grandRL: 0.4, nextSquare: 0.4, retrace: 0.4, veer: 0.4, sharpSiding: 0.4,
    swatTheFlea: 0.45, starPromenade: 0.45, butterflyWhirl: 0.45, figureEight: 0.45, facingStar: 0.6, zigzag: 0.45, flutterwheel: 0.45, starThrough: 0.45,
    hey: 0.5, madRobin: 0.5, poussette: 0.5, coupleDosido: 0.5, centerWave: 0.5, castAcross: 0.5, orbit: 0.5, squareThrough: 0.55, heyThree: 0.55,
    heyThreeSide: 0.6, passOcean: 0.6, tradeWave: 0.6, dixieTwirl: 0.6, openChain: 0.6, holeInWall: 0.6, swingThrough: 0.7, bentleyAllemande: 0.7,
    leadOut: 0.2, face: 0.05, peek: 0.2, basket: 0.25, leadAway: 0.25, oyster: 0.3, leadThrough: 0.35, toBottom: 0.35, coupleRound: 0.4, birdie: 0.4, splitRing: 0.4, grandChain: 0.4, roundCouple: 0.45, roundTwo: 0.5, circularHey: 0.6, ripSnort: 0.6, grandSquare: 0.6,
    contraCorners: 0.75, doubleFigureEight: 0.75, chevron: 0.75, circulate: 0.75, boxCirculate: 0.75, walkDodge: 0.75, crossTrails: 0.75,
    scootBack: 0.8, spinTop: 0.8, crossoverMirrorHey: 0.85, dolphinHey: 0.9,
  };
  // Named moves, by the card's words (they compile to the moves they're made of).
  const NAMED_SKILL = [[/\begg\s*beater\b/i, 0.8, 'the eggbeater'], [/\brevolving door\b/i, 0.55, 'the revolving door'], [/\brang[- ]?tang\b/i, 0.55, 'the rang tang']];
  // Moves that gather people in again: hands joined, somebody to steer you. How much of the crowd's muddle each clears
  // up in 8 beats (0–1).
  const GATHERS = { swing: 0.8, circle: 0.8, longLines: 0.8, forwardBack: 0.65, balanceRing: 0.65, promenade: 0.55, downHall: 0.5, upHall: 0.5, star: 0.5,
    dosido: 0.4, courtesyTurn: 0.4, balance: 0.3, shoulderRound: 0.3, chain: 0.3, rightLeftThrough: 0.3 };
  const FIND_WHO = /\bshadows?\b|\bsame[- ]role\b|\bsrn\d?\b|\bcorners?\b|\b(?:2nd|3rd|second|third) neighbou?rs?\b|\bN[3-9]\b/i;
  const UNEVEN = /\bmirror|\bhandy hand|\bsplit|\bassist|\bdiagonal|\bwhile\b|\bmeanwhile\b|\bothers?\b/i;
  const NEW_WHO = /\b(?:next|new|2nd|second|3rd|third) neighbou?rs?\b|\bN[2-9]\b/i;
  // The fewest beats a move is comfortable in: what it needs for how far it goes (beatsFor, above), or less for a few
  // that dances often give less than the chart does without anyone hurrying (a pull by in 2).
  const beatsNeeded = k => {
    if (k.fig === 'swing') return 6;
    if (/^balance/.test(k.fig || '')) return Math.min(4, k.beats);
    if (/^(pullBy|passThrough|shift|adjust|turnAlone|turnAsCouple|rollAway|formWave|walkDiagonal|slideWave|cross|trade|castOff)$/.test(k.fig)) return 2;
    if (/^(boxTheGnat|swatTheFlea|californiaTwirl)$/.test(k.fig)) return 3;
    return beatsFor(k);
  };
  // The hand each move leaves busy, and the hand it asks for first, for a lark ('L') or a robin ('R'); null: neither.
  // (Out of a swing the couple opens side by side, robin on the right, inside hands joined: the lark's left hand and
  // the robin's right are free. That is why larks allemande left and robins chain by the right.)
  const HAND_OF = k => k.hand || (/^(star|shoulderRound)$/.test(k.fig) ? k.side || 'R' : k.fig === 'boxTheGnat' ? 'R' : k.fig === 'swatTheFlea' ? 'L' : null);
  const handBusy = (k, role) => /^(swing|californiaTwirl|giveAndTake|downHall|upHall|turnAsCouple|promenade)$/.test(k.fig) ? (role === 'L' ? 'R' : 'L')
    : /^(allemande|star|pullBy|boxTheGnat|swatTheFlea)$/.test(k.fig) ? HAND_OF(k)
      : k.fig === 'chain' && k.who === 'larks' ? (role === 'R' ? 'L' : null) : /^(chain|courtesyTurn|rightLeftThrough)$/.test(k.fig) && role === 'L' ? 'R' : null;
  const handAsked = (k, role) => k.fig === 'chain' ? (k.who === 'larks' ? (role === 'L' ? 'L' : null) : role === 'R' ? 'R' : null)
    : /^(allemande|star|pullBy|boxTheGnat|swatTheFlea|balance)$/.test(k.fig) ? HAND_OF(k) : null;
  const dances = (k, role) => k.fig === 'chain' || !(k.who === 'larks' && role === 'R') && !(k.who === 'robins' && role === 'L');
  const CLOCKWISE = k => k.fig === 'swing' || k.fig === 'dosido' || k.fig === 'petronella' || (k.fig === 'circle' && k.dir !== 'R') || (/^(allemande|star|shoulderRound)$/.test(k.fig) && HAND_OF(k) === 'R');

  // Where each star begins. Difficulty: the experience the crowd needs. Flow: how many interruptions a dancer meets each
  // time through. Speed: metres of footwork a beat, with tight timing added on.
  const STAR_AT = { difficulty: [0.36, 0.52, 0.72, 0.95], flow: [0.2, 0.6, 1.2, 2], speed: [0.5, 0.58, 0.68, 0.78] };
  const starsAt = (x, cut) => 1 + cut.filter(v => x >= v).length;

  // What the ratings are worked out from, over one time through (the second, once the dance has settled), for the
  // dancers who aren't waiting out at an end.
  function rateMeasures(c) {
    const p = c.passes.length > 1 ? 1 : 0, P0 = c.passes[p].t0, per = c.perPass, dt = 0.25;
    const out = new Set((c.passes[p].outs || []).map(o => o.couple)), ids = c.dancers.filter(d => !out.has(d.couple)).map(d => d.id);
    const calls = c.calls.filter(k => k.pass === p && k.t1 > k.t0 + 1e-9);
    // Moves danced at the same time are one moment.
    const moments = [];
    for (const k of calls) { const m = moments[moments.length - 1]; if (m && Math.abs(m.t0 - k.t0) < 1e-6) { m.calls.push(k); m.t1 = Math.max(m.t1, k.t1); } else moments.push({ t0: k.t0, t1: k.t1, calls: [k] }); }
    for (const m of moments) { m.t = m.t0 - P0; m.beats = m.t1 - m.t0; m.name = shortName(m.calls[0].text); }
    // Footwork and rest, from each move as planned (not the drawn smoothing).
    const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
    let walk = 0, turn = 0, rest = 0; for (const m of moments) { m.work = 0; m.rest = 0; }
    const at = t => moments.find(m => t < m.t1 - 1e-6) || moments[moments.length - 1];
    for (const id of ids) {
      let prev = planAt(c, id, P0 + 1e-6), since = null; const ends = t => { if (since != null && t - since >= 4 - 1e-6) for (let q = since; q < t - 1e-6; q += dt) { const m = at(q); if (m.calls.some(k => /^balance|^honour|^clap/.test(k.fig || ''))) continue; rest += dt; m.rest += dt / ids.length; } since = null; };
      for (let t = P0; t < P0 + per - 1e-6; t += dt) {
        const q = planAt(c, id, Math.min(t + dt, P0 + per) - 1e-6), d = Math.hypot(q.x - prev.x, q.y - prev.y), a = Math.abs(ang(prev.a, q.a));
        walk += d; turn += a; const m = at(t); m.work += (d + FOOT * a) / ids.length;
        if (d < 0.02 && a < 0.04) { if (since == null) since = t; } else ends(t);
        prev = q;
      }
      ends(P0 + per);
    }
    // (A dance written for two times through the tune is measured for each time through it, like any other.)
    const times = c.twice ? 2 : 1, n = (ids.length || 1) * times; walk /= n; turn /= n * 2 * Math.PI; rest /= n;
    // Timing: how many beats short each move is.
    let short = 0;
    for (const m of moments) for (const k of m.calls) { const u = beatsNeeded(k); m.short = Math.max(m.short || 0, u && k.beats < u * 0.75 - 1e-6 ? (u - k.beats) / u : 0); if (u && k.beats >= u * 1.6 && k.beats - u >= 3 && /^(circle|star|allemande|dosido|chain|shoulderRound|petronella|pullBy|passThrough)$/.test(k.fig)) m.loose = true; }
    for (const m of moments) short += m.short * m.beats;
    // Pieces: how many different things there are to remember (Larry Jennings' "piece count").
    const pieces = new Set(calls.filter(k => k.fig !== 'balance' && k.fig !== 'cue').map(k => `${k.fig}|${k.who}|${k.dir || HAND_OF(k) || ''}`)).size;
    const swing = who => calls.filter(k => k.fig === 'swing' && k.who === who).reduce((s, k) => s + k.beats, 0) / times;
    return { pass: p, per, times, dancers: ids.length, moments, walk, turn, rest, tight: per ? short / per : 0, pieces, unread: calls.filter(k => !k.fig),
      partnerSwing: swing('partners'), neighborSwing: swing('neighbors'), places: (c.progression && c.progression.expected || 1) / times, lost: !!c.progression && c.progression.firstBad >= 0,
      fixed: !(c.kind === 'longways' || c.kind === 'becket') };
  }
  const FOOT = 0.3;   // metres of footwork for each radian turned on the spot

  // A move's name for a reason: the card's words, without the asides, and not too long.
  const shortName = t => { const u = String(t).replace(/\s*\([^)]*\)/g, '').replace(/\s*⁋/g, '').split(/[;:]\s/)[0].trim() || String(t); return u.length > 44 ? u.slice(0, 42).replace(/\s+\S*$/, '') + '…' : u; };
  const nameList = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  // Difficulty: a crowd of one experience dances it. At each moment some slip (more, the further the move is beyond
  // them), and some of those already lost are gathered in again by whoever has their hand. The rating is the least
  // experience for which a fifth or less of the dance is spent lost.
  function crowd(m) {
    const seen = new Set();
    for (const q of m.moments) {
      let top = -1; const why = [];
      for (const k of q.calls) {
        const nm = NAMED_SKILL.find(([re]) => re.test(k.text || '')), base = k.zipped ? 0.75 : nm ? nm[1] : k.fig ? MOVE_SKILL[k.fig] != null ? MOVE_SKILL[k.fig] : 0.45 : 0.3, w = [];
        const held = new Set(); for (const h of k.holds || []) { held.add(h.a); if (h.b != null) held.add(h.b); }
        let d = base + 0.25 * (1 - Math.min(1, held.size / (m.dancers || 1)));   // (no hands: nobody to steer you)
        if (base >= 0.3) q.learn = true;
        if (base >= 0.45) w.push('a harder move'); else if (base >= 0.3) w.push('a move newer dancers have to learn');
        if (FIND_WHO.test(k.text || '')) { d += 0.2; w.push('you have to find someone who isn’t your partner or neighbor'); }
        if (UNEVEN.test(k.text || '')) { d += 0.2; w.push('not everyone does the same thing'); }
        if (q.short > 0) { d += 0.3 * q.short; w.push('less time than it needs'); }
        if (seen.has(k.fig) && !k.zipped) d -= 0.1;
        seen.add(k.fig);
        if (d > top) { top = d; q.crux = k; q.cruxWhy = w; q.crux.label = k.zipped ? 'the zipper' : nm ? nm[2] : null; }
      }
      q.demand = top;
      q.gather = Math.max(...q.calls.map(k => GATHERS[k.fig] || 0.15));
    }
    const lostAt = (e, mark) => {
      let p = 0, tot = 0, b = 0;
      for (let round = 0; round < 2; round++) { tot = b = 0; for (const q of m.moments) {
        const slip = 1 / (1 + Math.exp(-(q.demand - e - 0.1) / 0.2)), back = 1 - Math.pow(1 - q.gather, q.beats / 8);
        p = p * (1 - back) + (1 - p) * slip; tot += p * q.beats; b += q.beats; if (mark) { q.slip = slip; q.lost = p; }
      } }
      return b ? tot / b : 0;
    };
    let lo = -1.5, hi = 2.5; for (let i = 0; i < 24; i++) { const x = (lo + hi) / 2; if (lostAt(x) > 0.2) lo = x; else hi = x; }
    lostAt(0.4, true);   // (the map in Checks shows where a usual evening's crowd would struggle)
    return hi;
  }
  // The same person again: "3rd neighbors box the gnat", then "3rd neighbors pull by right" (or just "neighbors swing").
  const whichOne = k => { const m = String(k.text || '').match(/\b(next|new|2nd|second|3rd|third|4th|fourth|N[2-9])\b(?= neighbou?rs?\b|\b)/i); return m ? ({ next: 'n2', new: 'n2', '2nd': 'n2', second: 'n2', '3rd': 'n3', third: 'n3', '4th': 'n4', fourth: 'n4' })[m[1].toLowerCase()] || m[1].toLowerCase() : null; };
  const samePerson = (p, k) => p.who === k.who && (!NEW_WHO.test(k.text || '') || whichOne(p) === whichOne(k));
  // Going from the moves `before` to the moves `after`: does anyone need a hand that somebody else still has? cost:
  // 0 (no) to 1 (everyone does).
  function handClash(before, after) {
    let cost = 0, who = null;
    for (const role of ['L', 'R']) for (const k of after) {
      const want = dances(k, role) && handAsked(k, role); if (!want) continue;
      const p = before.find(b => dances(b, role)); if (!p || handBusy(p, role) !== want) continue;
      // (Not when it's the same person again, or the hands already joined in the middle of a star go on.)
      const same = samePerson(p, k), middle = p.fig === 'star' && (/^(larks|robins)$/.test(k.who) || k.fig === 'chain');
      if (same || middle || (p.fig === 'boxTheGnat' && k.fig === 'star')) continue;
      cost += p.fig === 'star' ? 0.25 : 0.5;   // (a star's hands are easily let go)
      who = { k, want, p, role: k.who === 'larks' || k.who === 'robins' ? k.who : who ? 'everyone' : role === 'L' ? 'larks' : 'robins' };
    }
    return { cost, who };
  }
  // Flow: the interruptions a dancer meets at each join and in each move, each worth up to about 1.
  function interruptions(m) {
    const M = m.moments, found = [];
    const add = (q, cost, text, kind) => {
      if (!(cost > 0)) return; q.rough = (q.rough || 0) + cost;
      const old = kind && found.find(f => f.kind === kind); if (old) { old.cost += cost; old.more++; if (cost > old.most) Object.assign(old, { most: cost, text, t: q.t }); } else found.push({ cost, text, t: q.t, kind, more: 0, most: cost });   // (the worst of a kind is the one named)
    };
    M.forEach((q, i) => {
      const before = M[(i + M.length - 1) % M.length], next = M[(i + 1) % M.length];
      const hc = handClash(before.calls, q.calls), who = hc.who;
      if (who) add(q, hc.cost, `into “${shortName(who.k.text)}”: ${who.role === 'everyone' ? 'everyone needs' : who.role + ' need'} the ${who.want === 'L' ? 'left' : 'right'} hand, which is still busy from “${shortName(who.p.text)}”`);
      // Out of a couple facing across, straight to somebody behind or beside them.
      const b0 = before.calls[0], k0 = q.calls.find(k => /^(allemande|balance|swing|dosido|seesaw|shoulderRound|boxTheGnat|pullBy)$/.test(k.fig) && NEW_WHO.test(k.text || ''));
      if (k0 && /^(chain|rightLeftThrough|courtesyTurn|swing)$/.test(b0.fig) && !samePerson(b0, k0)) add(q, 0.75, `into “${shortName(k0.text)}”: you end “${shortName(b0.text)}” facing across, and have to turn away to find the next person`);
      // Out of time, worst when a balance (which can't be late) comes next.
      if (q.short > 0) { const bal = next.calls.some(k => /^balance/.test(k.fig || '')); add(q, Math.min(1, 1.5 * q.short) * (bal ? 1.3 : 1), `“${q.name}” is rushed: ${q.beats} beats is less than it needs${bal ? ', and the balance after it can’t wait' : ''}`); }
      if (q.loose) add(q, 0.3, `“${q.name}” has more time than it needs, so dancers wait or dawdle`, 'loose');
      // A swing that stops in the middle of the music's phrase.
      const s = q.calls.find(k => k.fig === 'swing'), end = q.t + q.beats;
      if (s && Math.abs(end / 8 - Math.round(end / 8)) > 1e-6) add(q, 0.6, `“${shortName(s.text)}” ends in the middle of a phrase, so the music doesn’t say when to stop`);
      if (q.rest >= 1) add(q, q.rest / 16, `during “${q.name}”, ${q.rest / q.beats > 0.75 ? 'everyone stands and waits' : q.rest / q.beats > 0.4 ? 'about half the dancers stand and wait' : 'some dancers stand and wait'}`, 'wait');
      // A short move between two balances never gets going.
      if (q.beats <= 4 && before.calls.some(k => /^balance/.test(k.fig || '')) && next.calls.some(k => /^balance/.test(k.fig || '')) && before.beats <= 4) add(q, 0.15, `“${q.name}” is a short move between two balances: fun, but stop and go`, 'short');
    });
    // Round and round clockwise for too long. (A balance in between lets heads settle.)
    let run = 0, best = 0, from = 0, start = 0;
    for (const q of M.concat(M)) { if (q.calls.every(k => CLOCKWISE(k))) { if (!run) start = q.t; run += q.beats; if (run > best) { best = run; from = start; } } else run = 0; }
    best = Math.min(best, m.per); m.clockwise = best;
    if (best > 40) found.push({ cost: Math.min(1, (best - 32) / 24), text: `${best} beats in a row turning clockwise, which can make dancers dizzy`, t: from });
    return found.sort((a, b) => b.cost - a.cost);
  }
  // The ratings: { difficulty, flow, speed } each { stars, score, why: [{ text, t }] }; sure (false: a rough guess, and
  // doubt says why); facts (for the caller) and map (a moment-by-moment picture of the dance). opts.level: the
  // progression difficulty (progressionLevel's answer), if already worked out; it adds to Difficulty.
  function rate(c, opts = {}) {
    const m = rateMeasures(c), lv = opts.level, say = (text, t) => (t == null ? { text } : { text, t });
    // Difficulty
    let need = crowd(m) + 0.03 * (m.pieces - 8) + (m.fixed || /proper/i.test(c.P && c.P.formation || '') && !/improper/i.test(c.P.formation) ? 0.1 : 0) + (m.places > 1 ? 0.1 : 0);
    if (lv && lv.level >= 1) need += 0.25; else if (lv && lv.level >= 0.75) need += 0.12;
    // (One star is for dances with nothing to learn: a chain or a wave somewhere makes it two at least.)
    if (m.moments.some(q => q.learn)) need = Math.max(need, STAR_AT.difficulty[0]);
    const dStars = starsAt(need, STAR_AT.difficulty), dWhy = [], hard = m.moments.filter(q => q.demand >= 0.3 && (q.cruxWhy.length || dStars >= 3)).sort((a, b) => b.demand - a.demand), told = new Set();
    const groups = new Map();
    for (const q of hard) { const k = q.crux, id = k.fig + k.who; if (told.has(id) || told.size >= 4) continue; told.add(id); const w = (q.cruxWhy.length ? q.cruxWhy : ['no hands to help']).join('; '); if (!groups.has(w)) groups.set(w, []); groups.get(w).push(q); }
    for (const [w, qs] of groups) dWhy.push(say(`${nameList([...new Set(qs.map(q => `“${shortName(q.crux.text)}”`))])}: ${qs.length > 1 ? w.replace('a harder move', 'harder moves').replace('a move newer', 'moves newer').replace('it needs', 'they need') : w}`, qs[0].t));
    if (!dWhy.length) dWhy.push(say('no hard moves: they can be picked up in one walk-through'));
    dWhy.push(say(m.pieces <= 6 ? `only ${m.pieces} different pieces to remember` : m.pieces <= 9 ? `${m.pieces} different pieces to remember: about usual` : `${m.pieces} different pieces to remember: a lot`));
    const kind = m.moments.filter(q => q.gather >= 0.5).reduce((s, q) => s + q.beats, 0) / (m.per || 1);
    if (kind >= 0.6) dWhy.push(say('forgiving: plenty of joined hands and swings where anyone lost is gathered in again')); else if (kind < 0.35) dWhy.push(say('few places to recover: once lost, it’s hard to get back in'));
    if (m.places > 1) dWhy.push(say(`a ${{ 2: 'double', 3: 'triple', 4: 'quadruple', 5: 'quintuple' }[m.places] || m.places + '-place'} progression`));
    if (lv && lv.level >= 0.75) dWhy.push(say(`the progression needs ${lv.name} dancers`));
    // Flow
    const rough = interruptions(m), total = rough.reduce((s, r) => s + r.cost, 0) / m.times;
    const fWhy = rough.filter(r => r.cost >= 0.1).slice(0, 4).map(r => say(r.text + (r.more ? ` (and ${r.more} more like it)` : ''), r.t));
    if (total < STAR_AT.flow[0]) fWhy.unshift(say('each move leaves a hand free and the time to use it: one leads into the next'));
    // Speed
    const work = m.walk + FOOT * 2 * Math.PI * m.turn, pace = m.per ? work * m.times / m.per : 0, sp = pace + 0.5 * m.tight;
    const sWhy = [say(`each dancer walks about ${Math.round(m.walk)} meters and turns round about ${Math.round(m.turn)} times, each time through`)];
    const busy = m.moments.filter(q => q.beats >= 4).slice().sort((a, b) => b.work / b.beats - a.work / a.beats)[0], tight = m.moments.filter(q => q.short > 0);
    if (busy) sWhy.push(say(`busiest: “${busy.name}”`, busy.t));
    sWhy.push(tight.length ? say(`${tight.length === 1 ? 'one move has' : tight.length + ' moves have'} less time than ${tight.length === 1 ? 'it needs' : 'they need'}: “${tight.slice().sort((a, b) => b.short - a.short)[0].name}”${tight.length > 1 ? ' most of all' : ''}`, tight.slice().sort((a, b) => b.short - a.short)[0].t) : say('no move is badly rushed'));
    sWhy.push(say(m.rest < 1 ? 'nobody stands and waits' : `each dancer stands and waits for about ${Math.round(m.rest)} beats, each time through`));
    const doubt = [];
    if (m.unread.length) doubt.push(m.unread.length === 1 ? 'one move couldn’t be read' : `${m.unread.length} moves couldn’t be read`);
    if (m.lost) doubt.push('the progression doesn’t work out');
    return {
      difficulty: { stars: dStars, score: need, why: dWhy }, flow: { stars: 6 - starsAt(total, STAR_AT.flow), score: total, why: fWhy }, speed: { stars: starsAt(sp, STAR_AT.speed), score: sp, why: sWhy },
      sure: !doubt.length, doubt,
      facts: { pieces: m.pieces, partnerSwing: m.partnerSwing, neighborSwing: m.neighborSwing, rest: m.rest, clockwise: m.clockwise, walk: m.walk, turn: m.turn },
      map: m.moments.map(q => ({ t: q.t, beats: q.beats, name: q.name, part: q.calls[0].part, lost: q.lost, rough: q.rough || 0, work: q.beats ? q.work / q.beats : 0 })),
      measures: { walk: m.walk, turn: m.turn, rest: m.rest, tight: m.tight, pieces: m.pieces, clockwise: m.clockwise, dancers: m.dancers },
    };
  }
  // A dance's ratings on their own standard floor (three hands-fours, three times through), so the same dance gets
  // the same stars in Checks, on its card and in the library report, whatever the Settings. null if it won't run.
  function rateDance(dance, opts = {}) {
    try { return rate(compile(dance, { lines: 1, sets: 3, passes: 3, params: opts.params }), opts); } catch (e) { return null; }
  }
