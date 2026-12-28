  // ---------- Step by step (Nicole) ----------
  // How each move is danced, beyond where the simulator walks people: the hold and the footwork, in a sentence or two
  // (The Caller's Box glossary, the English tutorial, the CDSS and Ravitz notes: see docs/REVIEW.md). `{w}` is who
  // it's danced with, `{h}` the hand named.
  const HOW = {
    ripSnort: 'Hands joined all round and held low; the couple opposite hold theirs up in an arch. Only the leading couple let go, and only of each other. A walking step.',
    grandSquare: 'No hands, or a light near hand as you walk beside someone. Three walking steps and a quarter turn on the fourth, keeping the lines of the square straight.',
    grandChain: 'Right hands together in the middle, a star of four; then the courtesy turn: left hand in left in front, the lark’s right hand on the robin’s back.',
    splitRing: 'Near hands with your partner until you part; then on your own round the outside.', leadOut: 'Near hands joined, held at waist height; a walking step.',
    peek: 'No hands. Lean round behind the other couple rather than walking all the way.', roundTwo: 'No hands: in single file, one close behind the other.',
    roundCouple: 'Near hands as you go between; no hands round the outside.', oyster: 'A ring of four, hands joined all the time. The two making the arch lift their joined hands high; the two diving bend their knees and duck.',
    birdie: 'Three in a ring with hands joined, circling left at a walk round the one inside.', basket: 'Arms round each other’s backs (or hands joined behind them), right feet close together in the middle; buzz step round to the left, each holding up their own weight.',
    leadAway: 'Near hands with the one beside you, held at waist height; turn in toward each other to come back.', leadThrough: 'Near hands with your partner through the middle; let go to cast.',
    toBottom: 'Turn out over your outside shoulder, and a quick walk down behind the line.', circularHey: 'No hands: pass by the shoulder, right and then left, a pass every two or three steps.', coupleRound: 'As a promenade: right hand in right and left in left, side by side. As a dance-round: a ballroom hold, turning clockwise.',
    swing: 'Swing hold: the lark’s right hand on the robin’s back below the shoulder blade, the robin’s left hand on the lark’s right shoulder, the lark’s left hand holding the robin’s right hand out to the side. Right feet side by side; buzz step, pushing round clockwise with the left foot like a scooter, leaning back a little against each other’s arms.',
    balance: 'Step forward onto the right foot and bring the left beside it (or rock onto it, or kick), then step back onto the left and bring the right beside it.',
    balanceRing: 'Hands joined in the ring, elbows bent: step in toward the middle on the right foot, then back out on the left.',
    balanceWave: 'Hands joined palm to palm, fingers up, with the dancers beside you in the wave: step forward on the right foot, then back on the left.',
    allemande: 'Hands join palm to palm, fingers up, elbows bent and close to the body; lean back a little against each other and walk forward around each other, the joined hands at the middle.',
    armTurn: 'Hook elbows (or hold forearms) and walk forward around each other.',
    handTurn: 'Join the named hands at shoulder height and walk forward around each other.',
    bentleyAllemande: 'One holds up the named hand and stands; the other takes it and walks around them by that shoulder; then both step back.',
    twoHandTurn: 'Face each other, both hands joined (right in left, left in right), and walk around each other clockwise.',
    dosido: 'Face each other; walk forward passing right shoulders, slide to your right behind them back to back, then walk backward passing left shoulders to place, facing the same way all the time. No hands.',
    seesaw: 'A left-shoulder do-si-do: walk forward passing left shoulders, slide left behind them back to back, back up passing right shoulders. No hands.',
    shoulderRound: 'Face each other and walk around each other, the named shoulders together, keeping eye contact all the way round. No hands.',
    circle: 'Join hands in a ring, elbows bent, hands at about shoulder height; walk (or slide) sideways in the direction called, everyone facing the middle.',
    star: 'Put the named hand into the middle (a wrist grip, or hands across with the one opposite) and walk forward around the middle.',
    facingStar: 'One hand into the middle, the other joined with the one beside you; walk the star around.',
    starPromenade: 'Partners close side by side, near arms round each other’s backs; the named role (larks unless said) joins hands in the middle as in an allemande (larks left, robins right); the whole star walks forward around.',
    pullBy: 'Take the named hand with the one facing you, pull past each other passing that shoulder, and let go.',
    passThrough: 'Walk forward past the person facing you, passing right shoulders. No hands.',
    boxTheGnat: 'Right hands joined (as after a balance): on beat 1 both draw in a little, on beat 2 ease back out; on beats 3–4 the lark raises the joined hands, the robin turns counterclockwise under them while the lark walks around clockwise; they change places and face each other, and the lark lets go at the end. Left hands free.',
    swatTheFlea: 'Left hands joined: the mirror image of box the gnat. Draw in a little and ease back out, then the lark raises the joined hands, the robin turns clockwise under them while the lark walks around counterclockwise; they change places and face each other. Right hands free.',
    californiaTwirl: 'Side by side, the lark’s right hand holding the robin’s left hand: raise them; the robin walks under counterclockwise while the lark walks around behind; they change places and face the other way.',
    starThrough: 'Facing, the lark’s right hand to the robin’s left, raised: the robin turns under to the left while the lark turns right; they end side by side.',
    courtesyTurn: 'Left hands joined in front, the lark’s right hand at the small of the robin’s back: the lark backs up while the robin walks forward, and the pair turns counterclockwise as one, to face in.',
    turnAsCouple: 'Side by side with near hands (or arms round waists): the pair turns as one, the inside dancer backing up and the outside one walking forward.',
    butterflyWhirl: 'Close side by side, arms around each other’s waists: the couple turns as one in place, the lark backing up and the robin walking forward, until they face into the set, then open out to their places.',
    rollAway: 'The roller guides the other with joined near hands; the one rolled crosses in front of the roller, turning once around, to the other side.',
    halfSashay: 'Facing the same way, both slide sideways past each other, one passing in front of the other, so they change places.',
    chain: 'The chainers pull by with right hands across the middle. The one across turns to face the chainer coming toward them, takes their left hand, and keeps turning with them until they are side by side; then they put their right hand at the small of the chainer’s back and courtesy turn them around to face in. (A larks chain is the mirror image: left hands in the middle, then right hands joined and the robin’s left hand at the lark’s back.)',
    openChain: 'The chainers pull by with right hands, then take left hands with the one across and turn around them, without a hand at the back.',
    rightLeftThrough: 'Pass through with the couple across, then the lark takes the robin beside them in a courtesy turn (left hands, the right at the small of the back) to face in.',
    hey: 'Weave through the other three in the line, passing the named shoulders in turn (right, then left, …). No hands, except a touch in passing.',
    longLines: 'Join hands with those beside you along your side (in a Sicilian circle, all the way round your ring); four steps forward toward the other line, four steps back. At the end of a line, your outside hand is free: high five the dancer you meet there.',
    forwardBack: 'Four steps forward and four steps back.',
    petronella: 'From a ring, let go and each spin clockwise (to your right) 1¼ times as you move one place counterclockwise around the ring; clap twice as you finish.',
    madRobin: 'A do-si-do with the person across the set, sliding so that you keep facing your partner (or neighbor) all the way round.',
    giveAndTake: 'The takers walk across, take the one opposite with both hands, and draw them back across to the takers’ side.',
    gate: 'Near hands joined: one stays as the hinge, backing round, while the other walks forward around, turning the pair like a gate.',
    castOff: 'Turn away from the center and walk around behind the neighbor, who turns with you (an arm round the waist or near hands), to finish one place along.',
    leadDown: 'Join near hands with your partner and walk down (or up) the center of the set.',
    outside: 'Turn out, away from the center, and walk down (or up) behind your own line, outside the set.',
    turnAlone: 'Turn around alone, in place, to face the other way.',
    contraCorners: 'The actives turn each other by the right, a first corner by the left, each other by the right and a second corner by the left; each corner turns with them and stands still otherwise.',
    downHall: 'Hands joined in a line of four facing down the hall; walk down, then turn as called and come back up.',
    upHall: 'Hands joined in a line of four; walk up the hall.',
    promenade: 'Skaters’ hold: right hands joined, left hands joined, side by side; walk together in the direction called.',
    promenadeAcross: 'Skaters’ hold (right hands joined, left hands joined), side by side: walk across the set, passing the other couple (larks pass left shoulders), and turn as a couple to face in.',
    promenadeAround: 'Skaters’ hold, side by side: walk around as a couple.',
    coupleDosido: 'Side by side with inside hands joined, each couple does a do-si-do around the other couple as one: forward passing right shoulders, across back to back, then backing home passing left shoulders, facing the same way all the time.',
    poussette: 'Both hands joined with the other dancer: one pushes forward while the other backs up, then across, the two couples going around each other.',
    slice: 'Hands along your side: step forward on the diagonal toward the couple named, then straight back.',
    zigzag: 'Step on the diagonal one way, then the other, as called, to a new place.',
    shift: 'Step sideways along the set to a new place.',
    veer: 'Step on the diagonal, forward and to the side named.',
    trade: 'Change places with the one beside you, walking around each other.',
    cross: 'Cross the set to the other side.',
    passOcean: 'Pass right shoulders with the one facing you and join hands in a wave with those beside you.',
    formWave: 'Step into a wave: hands joined palm to palm with those beside you, facing alternate ways.',
    circulate: 'Each walks forward one place around the box or wave, keeping the hand hold where there is one.',
    flutterwheel: 'The leaders (usually robins) join right hands in the middle and walk across, half way; each lets go and, with the free left hand, takes the dancer they come to by the right hand, bringing them back across beside them, so the leaders end where they started and the others have traded places.',
    squareThrough: 'A right hand to the one facing you, pull by; turn to face your partner; a left hand, pull by; and so on, for as many hands as called.',
    grandRL: 'Face your partner; a right hand to them, pull by; a left hand to the next, pull by; and so on around the ring.',
    turnSingle: 'Turn around alone, in place, in four small steps.',
    set: 'Set: a small step to the right and close, then a step to the left and close (a pas de basque in English dance).',
    siding: 'Walk forward to meet the other, passing left shoulders, and back again (siding, in English dance).',
    honour: 'Honour (bow or curtsey) to the one you face.',
    clap: 'Clap.',
    archDive: 'One couple makes an arch with joined near hands; the other couple ducks under; they change places.',
    figureEight: 'Walk a figure of eight around the other two, passing between them.',
    retrace: 'Go back the way you came.',
    singleFile: 'Walk one behind the other around the set.',
    orbit: 'Walk around the one named, while they do the same.',
    adjust: 'Small steps to your place for the next move.',
  };

  const NAMES0 = { L: 'lark', R: 'robin' };
  // Names a dancer for the step-by-step text: the role and couple number ("robin 4"), and who they are to `me` now.
  function nameFor(c, id, me, t, rel, opts = {}) {
    const d = c.dancers.find(q => q.id === id); if (!d) return 'someone';
    const k = c.couples.find(q => q.id === d.couple), base = opts.name ? opts.name(id) : `${d.role} ${k ? k.num : ''}`.trim();
    if (!me || id === me) return base;
    const r = rel || relations(c, me, t), nb = r && r.neighbors.find(n => n.id === id);
    const tag = r && r.partner === id ? 'partner' : nb ? (nb.n === 1 ? 'neighbor' : ['', '', '2nd neighbor', '3rd neighbor'][nb.n]) : r && r.shadow === id ? 'shadow' : '';
    return tag ? `${base} (${tag})` : base;
  }
  const HAND_WORD = { R: 'right hand', L: 'left hand' };
  const SPOT_WORD = { back: 'back', shoulderR: 'right shoulder', shoulderL: 'left shoulder' };
  // Every hand of one dancer at time t: free, holding someone's hand, on someone (a back, a shoulder), or in the middle
  // of a star; and the hands others have on them. `clash` lists a hand doing a second job at once.
  function handState(c, id, t) {
    const out = { R: null, L: null, on: [], clash: [] };
    if (!c.calls.length) return out;
    const k = c.calls[callIndexAt(c, Math.max(0, Math.min(c.total - 1e-6, t)))];
    const put = (hand, v) => { if (out[hand]) out.clash.push({ hand, a: out[hand], b: v }); else out[hand] = v; };
    for (const h of k.holds || []) {
      if (t < h.t0 || t > h.t1) continue;
      if (h.center) { if (h.a === id) put(h.ah === 'L' ? 'L' : 'R', { kind: 'center', ids: h.center.filter(x => x !== id), fig: h.fig }); continue; }
      const ah = h.ah === 'near' && h.b != null ? nearHand(poseAt(c, h.a, t), poseAt(c, h.b, t)) : h.ah;
      if (h.a === id) put(ah, BODY_SPOTS.has(h.bh) ? { kind: 'body', with: h.b, spot: h.bh, fig: h.fig } : { kind: 'hand', with: h.b, theirs: h.bh === 'near' ? nearHand(poseAt(c, h.b, t), poseAt(c, h.a, t)) : h.bh, fig: h.fig, ...(h.palm ? { palm: true } : {}) });
      else if (h.b === id) {
        if (BODY_SPOTS.has(h.bh)) out.on.push({ who: h.a, hand: ah, spot: h.bh, fig: h.fig });
        else put(h.bh === 'near' ? nearHand(poseAt(c, h.b, t), poseAt(c, h.a, t)) : h.bh, { kind: 'hand', with: h.a, theirs: ah, fig: h.fig, ...(h.palm ? { palm: true } : {}) });
      }
    }
    return out;
  }
  const handSig = s => ['R', 'L'].map(h => { const v = s[h]; return !v ? '-' : v.kind === 'center' ? 'c' : `${v.kind}:${v.with}:${v.theirs || v.spot}`; }).join('|') + '|' + s.on.map(o => o.who + o.spot).sort().join();
  function handText(c, me, t, v, rel, opts) {
    if (!v) return 'free';
    const nm = id => nameFor(c, id, me, t, rel, opts);
    if (v.kind === 'center') return `in the middle of the star${v.ids.length ? ` (with ${v.ids.map(id => nameFor(c, id, null, t, rel, opts)).join(', ')})` : ''}`;
    if (v.kind === 'body') return `on ${nm(v.with)}’s ${SPOT_WORD[v.spot]}`;
    return `${v.palm ? 'palm to palm with' : 'holding'} ${nm(v.with)}’s ${HAND_WORD[v.theirs] || 'hand'}`;
  }
  // Which way a facing (or a direction of travel) points on the floor: up the hall is toward the band; left and right
  // are as seen facing the band.
  function hallWord(a) {
    const d = ((a * 180 / Math.PI) % 360 + 360) % 360;
    return d < 22.5 || d >= 337.5 ? 'across the set to the right' : d < 67.5 ? 'up the hall on a diagonal, to the right' : d < 112.5 ? 'up the hall, toward the band'
      : d < 157.5 ? 'up the hall on a diagonal, to the left' : d < 202.5 ? 'across the set to the left' : d < 247.5 ? 'down the hall on a diagonal, to the left'
      : d < 292.5 ? 'down the hall, away from the band' : 'down the hall on a diagonal, to the right';
  }
  // Who a dancer is facing at time t: the nearest dancer within 1.8 m and 30° of straight ahead.
  function facingWhom(c, id, t) {
    const p = poseAt(c, id, t); if (p.a == null) return null;
    let best = null, bd = 1.8;
    for (const d of c.dancers) {
      if (d.id === id) continue;
      const q = poseAt(c, d.id, t), r = dist(p, q);
      if (r < bd && Math.abs(wrap(angleTo(p, q) - p.a)) < Math.PI / 6) { bd = r; best = d.id; }
    }
    return best;
  }
  function facingText(c, id, t, rel, opts) {
    const p = poseAt(c, id, t); if (p.a == null) return 'unknown';
    const w = facingWhom(c, id, t);
    return `${hallWord(p.a)}${w ? `, toward ${nameFor(c, w, id, t, rel, opts)}` : ''}`;
  }
  // How a dancer is moving at time t, from their path a tenth of a beat either side: speed (m a beat), which way
  // relative to where they face, and how fast they turn (turns a beat; + is counterclockwise).
  function motionAt(c, id, t, h = 0.1) {
    const t0 = Math.max(0, t - h), t1 = Math.min(c.total, t + h), a = poseAt(c, id, t0), b = poseAt(c, id, t1), p = poseAt(c, id, t), dt = Math.max(1e-6, t1 - t0);
    const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt, speed = Math.hypot(vx, vy), w = (a.a == null || b.a == null ? 0 : wrap(b.a - a.a)) / dt / TAU;
    const f = p.a == null ? 0 : p.a, fwd = vx * Math.cos(f) + vy * Math.sin(f), right = vx * Math.sin(f) - vy * Math.cos(f);
    const way = speed < 0.12 ? 'still' : Math.abs(fwd) >= Math.abs(right) * 0.8 ? (fwd > 0 ? 'forward' : 'back') : right > 0 ? 'right' : 'left';
    return { vx, vy, speed, w, way, heading: speed > 0.05 ? Math.atan2(vy, vx) : null };
  }
  const turnWord = x => { const q = Math.round(Math.abs(x) * 4) / 4, whole = Math.floor(q), frac = q - whole, f = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[frac];
    return q === 0 ? 'a little' : `${whole || ''}${f}${whole === 1 && !frac ? ' turn' : ' turns'}`.replace(/^(¼|½|¾) turns$/, '$1 turn'); };
  const meters = x => `${x < 0.95 ? x.toFixed(1) : (Math.round(x * 2) / 2).toFixed(1).replace(/\.0$/, '')} m`;
  const beatWord = x => { const q = Math.round(x * 4) / 4, w = Math.floor(q + 1e-6), f = q - w, fr = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[f] || ''; return `${w || !fr ? w : ''}${fr}`; };
  // When a step happens, as a dancer counts it: "beats 1–2" for the whole of beats 1 and 2 of the part, "beat 3" for
  // one beat, and for steps that start or end partway through a beat, how long they take from when they start
  // ("½ beat from beat 4½"). `s` and `e` are beats gone in the part.
  const spanWord = (s, e) => {
    const qs = Math.round(s * 4) / 4, qe = Math.round(e * 4) / 4, whole = x => Math.abs(x - Math.round(x)) < 1e-6;
    if (qe - qs < 0.25) return `beat ${beatWord(qs + 1)}`;
    if (whole(qs) && whole(qe)) return qe - qs === 1 ? `beat ${qs + 1}` : `beats ${qs + 1}–${qe}`;
    const d = qe - qs; return `${beatWord(d)} beat${d > 1 ? 's' : ''} from beat ${beatWord(qs + 1)}`;
  };

  // One move broken into its steps for one dancer, from what the simulator has them do: a new step wherever a hand is
  // taken or let go, or they change how they move (walking forward, backing up, sliding, turning round someone, standing)
  // for at least half a beat. Each step says what they do, with whom, both hands, any hand on them, and how they end up
  // facing. Beats count within the part, from 1, as on a caller's card.
  function moveSteps(c, id, k, opts = {}) {
    c.stepCache = c.stepCache || {};
    const key = `${id}#${k}#${opts.key || ''}`;
    if (c.stepCache[key]) return c.stepCache[key];
    const call = c.calls[k]; if (!call) return [];
    const t0 = call.t0, t1 = call.t1, len = t1 - t0, dt = len > 0 ? Math.min(0.125, len / 8) : 0;
    const rel = relations(c, id, t0 + len / 2);
    const passT0 = call.pass * c.perPass, part = c.parts.find(q => q.name === call.part) || { t0: 0 };
    const beatOf = t => t - passT0 - part.t0 + 1;
    if (!(len > 0)) {
      const hs = handState(c, id, t0);
      return (c.stepCache[key] = [{ t0, t1, beats: `beat ${beatWord(beatOf(t0))}`, zero: true, text: 'No time of its own: a cue for what comes next.', R: handText(c, id, t0, hs.R, rel, opts), L: handText(c, id, t0, hs.L, rel, opts), on: [], facing: facingText(c, id, t0, rel, opts), way: 'still' }]);
    }
    const ss = [];
    for (let t = t0; t < t1 - 1e-9; t += dt) {
      const tm = Math.min(t + dt / 2, t1 - 1e-6), m = motionAt(c, id, tm), hs = handState(c, id, tm);
      const cls = m.way === 'still' ? (Math.abs(m.w) > 0.12 ? (m.w < 0 ? 'spin-cw' : 'spin-ccw') : 'still') : `${m.way}${Math.abs(m.w) > 0.12 ? (m.w < 0 ? '-cw' : '-ccw') : ''}`;
      ss.push({ t, t2: Math.min(t + dt, t1), cls, sig: handSig(hs), hs, m });
    }
    // Runs of the same hands and the same way of moving; short wobbles (under half a beat) of movement join the run before.
    let runs = [];
    for (const s of ss) {
      const last = runs[runs.length - 1];
      if (last && last.sig === s.sig && last.cls === s.cls) { last.t2 = s.t2; last.n.push(s); } else runs.push({ t: s.t, t2: s.t2, sig: s.sig, cls: s.cls, n: [s] });
    }
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 0; i < runs.length; i++) {
        const r = runs[i]; if (r.t2 - r.t >= 0.5 || runs.length < 2) continue;
        // (Into the run before when the hands are the same; otherwise into the run after, so that hands let go of and
        // taken in passing are said as that run begins.)
        const prev = runs[i - 1], next = runs[i + 1], into = prev && prev.sig === r.sig ? prev : next || prev;
        if (into === prev) { prev.t2 = r.t2; prev.n.push(...r.n); } else { next.t = r.t; next.n.unshift(...r.n.map(q => ({ ...q, hs: next.n[0].hs }))); }
        runs.splice(i, 1); changed = true; break;
      }
    }
    // (Neighbouring runs that now match, after the joins.)
    runs = runs.reduce((acc, r) => { const l = acc[acc.length - 1]; if (l && l.sig === r.sig && l.cls === r.cls) { l.t2 = r.t2; l.n.push(...r.n); } else acc.push(r); return acc; }, []);
    const nm = x => nameFor(c, x, id, t0, rel, opts);
    const out = [];
    let prevHs = handState(c, id, Math.max(0, t0 - 0.05));
    for (const r of runs) {
      const a = poseAt(c, id, r.t), b = poseAt(c, id, Math.min(r.t2, t1 - 1e-6)), hs = r.n[Math.floor(r.n.length / 2)].hs;
      const travelled = r.n.reduce((s, q) => s + q.m.speed * (q.t2 - q.t), 0), net = dist(a, b);
      const turned = r.n.reduce((s, q) => s + q.m.w * (q.t2 - q.t), 0);
      // Who they go round: the one whose hand (or body) they hold, else the nearest within a metre all the way.
      const heldWith = ['R', 'L'].map(h => hs[h] && hs[h].with).find(Boolean) || (hs.on[0] && hs.on[0].who);
      const parts = [];
      // Hands taken and let go as the step begins.
      const said = new Set();
      for (const h of ['R', 'L']) {
        const was = prevHs[h], now = hs[h];
        const same = (x, y) => x && y && x.kind === y.kind && x.with === y.with && (x.theirs || x.spot) === (y.theirs || y.spot);
        if (was && !same(was, now)) parts.push(was.kind === 'center' ? `take your ${HAND_WORD[h]} out of the star` : was.palm ? `take your ${HAND_WORD[h]} away from ${nm(was.with)}’s` : `let go of ${nm(was.with)} with your ${HAND_WORD[h]}`);
        if (now && !same(was, now)) {
          parts.push(now.kind === 'center' ? `put your ${HAND_WORD[h]} into the middle of the star` : now.kind === 'body' ? `put your ${HAND_WORD[h]} on ${nm(now.with)}’s ${SPOT_WORD[now.spot]}`
            : now.palm ? `press the palm of your ${HAND_WORD[h]} against ${nm(now.with)}’s ${HAND_WORD[now.theirs] || 'hand'}`
            : `take ${nm(now.with)}’s ${HAND_WORD[now.theirs] || 'hand'} in your ${HAND_WORD[h]}`);
          said.add(now.with);
        }
      }
      for (const o of hs.on) if (!prevHs.on.some(q => q.who === o.who && q.spot === o.spot)) parts.push(`${nm(o.who)} puts their ${HAND_WORD[o.hand]} on your ${SPOT_WORD[o.spot]}`);
      for (const o of prevHs.on) if (!hs.on.some(q => q.who === o.who && q.spot === o.spot)) parts.push(`${nm(o.who)} takes their hand off your ${SPOT_WORD[o.spot]}`);
      // How they move.
      const spin = Math.abs(turned) >= 0.2 ? `${turned < 0 ? 'clockwise' : 'counterclockwise'}, ${turnWord(turned)}` : '';
      const dir = r.cls.split('-')[0], where = b.x !== a.x || b.y !== a.y ? hallWord(angleTo(a, b)).replace(/, toward the band|, away from the band/, '') : '';
      const ahead = facingWhom(c, id, (r.t + r.t2) / 2);
      if (dir === 'still' || travelled < 0.15) parts.push(spin ? `turn in place ${spin}` : 'stand in place');
      else if (spin && Math.abs(turned) >= 0.5 && (heldWith || net < 0.6 * travelled)) parts.push(`turn ${spin} around${heldWith ? ` with ${said.has(heldWith) ? 'them' : nm(heldWith)}` : ''}, moving about ${meters(travelled)}${net > 0.3 ? `, ending ${meters(net)} ${where}` : ''}`);
      else {
        const small = (net > 0.6 * travelled ? net : travelled) < 0.35;
        const verb = small ? (dir === 'forward' ? 'step forward' : dir === 'back' ? 'step back' : `step to your ${dir}`) : dir === 'forward' ? 'walk forward' : dir === 'back' ? 'back up' : `slide to your ${dir}`;
        parts.push(`${verb} ${meters(net > 0.6 * travelled ? net : travelled)}${net > 0.3 ? ` ${where}` : ''}${dir === 'forward' && ahead && !said.has(ahead) ? `, toward ${nm(ahead)}` : ''}${spin ? `, turning ${spin} as you go` : ''}`);
      }
      const text = parts.join('; ').replace(/^./, ch => ch.toUpperCase()) + '.';
      const tm = Math.min(r.t2, t1 - 1e-6);
      out.push({ t0: r.t, t1: r.t2, beats: spanWord(beatOf(r.t) - 1, beatOf(r.t2) - 1),
        text, R: handText(c, id, (r.t + r.t2) / 2, hs.R, rel, opts), L: handText(c, id, (r.t + r.t2) / 2, hs.L, rel, opts),
        on: hs.on.map(o => `${nm(o.who)}’s ${HAND_WORD[o.hand]} on your ${SPOT_WORD[o.spot]}`), facing: facingText(c, id, tm, rel, opts), way: r.cls, clash: hs.clash.length > 0 });
      prevHs = hs;
    }
    return (c.stepCache[key] = out);
  }
  // Right now, for one dancer: the move, the step of it they're in, both hands, who has a hand on them, which way
  // they face and how they're moving.
  function describe(c, id, t, opts = {}) {
    if (!c.calls.length) return null;
    const tt = Math.max(0, Math.min(c.total - 1e-6, t)), k = callIndexAt(c, tt), call = c.calls[k], steps = moveSteps(c, id, k, opts);
    const step = steps.find(s => tt >= s.t0 - 1e-9 && tt < s.t1) || steps[steps.length - 1];
    const rel = relations(c, id, tt), hs = handState(c, id, tt), m = motionAt(c, id, tt);
    const moving = m.way === 'still' ? (Math.abs(m.w) > 0.12 ? `turning in place ${m.w < 0 ? 'clockwise' : 'counterclockwise'}` : 'standing still')
      : `${m.way === 'forward' ? 'walking forward' : m.way === 'back' ? 'backing up' : `sliding to the ${m.way}`} ${hallWord(m.heading)}${Math.abs(m.w) > 0.12 ? `, turning ${m.w < 0 ? 'clockwise' : 'counterclockwise'}` : ''} ${m.speed < 0.35 ? 'slowly' : m.speed < 0.9 ? 'at a walk' : m.speed < 1.4 ? 'briskly' : 'nearly running'}`;
    return { id, name: nameFor(c, id, null, tt, rel, opts), k, call: call.text, fig: call.fig, how: HOW[call.fig] || null, steps, step, stepIndex: steps.indexOf(step),
      R: handText(c, id, tt, hs.R, rel, opts), L: handText(c, id, tt, hs.L, rel, opts), on: hs.on.map(o => `${nameFor(c, o.who, id, tt, rel, opts)}’s ${HAND_WORD[o.hand]} on your ${SPOT_WORD[o.spot]}`),
      clash: hs.clash, facing: facingText(c, id, tt, rel, opts), moving };
  }

