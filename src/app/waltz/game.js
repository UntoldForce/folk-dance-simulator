// ---------- Waltz Break!: the game, without the page or a sound ----------
// Like the engine and the score, this never touches the page, so `tests/waltz.js` can play it in Node: perfectly, sloppily and at random.
// The page's half (what you see, hear and press) is `waltz` in the page script. docs/DESIGN.md, "Waltz Break!", says what was decided.
//
// Time is in beats of the tune (a bar is three), and 0 is the tune's own beginning. What happens is planned in units of six beats, the
// six steps that a waltz comes round in. A couple begins and ends every unit in waltz hold, facing the line of dance, so any can follow any.
const Waltz = (() => {
  const TAU = 2 * Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, u) => a + (b - a) * u, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const span = (x, a, b) => ease((x - a) / (b - a));   // 0 before a, 1 after b
  // The same surprises every time for the same number.
  const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ----- How hard -----
  // win: how far from the beat a step may be, in seconds: right in time, nearly, and at all. gain: how much one step in time adds to the flow (there
  // are fewer steps when only the one counts). feet: 'any' if either foot will do. every: how many bars there are to a figure.
  // ahead: how many beats before it's due a step can be seen. tune: 1 if your feet follow the tune's rhythm, 2 if they do it wherever they can. speed: how much quicker
  // the band plays. slip: how many times over a missed step or a wrong foot costs.
  const LEVELS = {
    easy: { name: 'Easy', about: 'Step on the one of each bar, with either foot. Plenty of time to be right.', win: [0.085, 0.14, 0.2], gain: 2.7, feet: 'any', every: 8, ahead: 4.6, figures: ['twirl', 'promenade', 'away'] },
    medium: { name: 'Medium', about: 'All three steps, left and right, and a figure to lead in every eight bars.', win: [0.065, 0.115, 0.17], gain: 1, every: 8, ahead: 4.6, figures: ['twirl', 'promenade', 'away', 'goes', 'sweetheart', 'cross'] },
    hard: { name: 'Hard', about: 'Your feet follow the tune’s own rhythm, with twice the figures and less room for error.', win: [0.045, 0.08, 0.115], gain: 0.85, every: 4, ahead: 3.9, tune: 1, figures: ['twirl', 'promenade', 'away', 'goes', 'sweetheart', 'cross', 'spins', 'pivots'] },
    expert: { name: 'Expert', about: 'A faster band, trickier rhythms and less warning, and a slip costs twice as much.', win: [0.034, 0.062, 0.095], gain: 0.8, every: 4, ahead: 3.3, tune: 2, speed: 1.15, slip: 2, figures: ['goes', 'sweetheart', 'cross', 'spins', 'pivots', 'twirl', 'away'] },
  };
  // ----- What a couple can dance -----
  // bars: how long. steps: the lark's steps in one bar, [beat, how long it's held]; three to a bar if it doesn't say (last: in the last bar). hand: when the lead is given, [beat, how long
  // the hands stay up], from the figure's first beat: a lead comes just before the figure, on the three. far: how far round the hall it goes, for each six beats.
  // worth: points for dancing it well. All of them are things people do at a folk dance (sources: DESIGN.md).
  const THREE = [[0, 0], [1, 0], [2, 0]], HOLD = [[0, 2.4]], CANTER = [[0, 0], [2, 0]], RUN = [[0, 0], [1, 0], [1.5, 0], [2, 0]];
  const FIGURES = {
    box: { name: 'Box step', bars: 2, far: 0.45 }, travel: { name: 'Travelling', bars: 2, far: 1.7 }, turn: { name: 'Turning', bars: 2, far: 2.35 }, sail: { name: 'Sailing', bars: 2, far: 3 },
    twirl: { name: 'Twirl', bars: 2, far: 2, hand: [[-1, 4.5]], worth: 300, say: 'The hands go up on three, and the robin turns underneath.' },
    promenade: { name: 'Promenade', bars: 4, far: 2.1, hand: [[-1, 0], [8, 0]], worth: 400, say: 'Side by side, both facing the way you’re going.' },
    away: { name: 'Away and together', bars: 4, far: 1.3, steps: HOLD, last: THREE, hand: [[-1, 0]], worth: 400, say: 'Step and wait: open out, and in, and out. Then three steps to close.' },
    goes: { name: 'Lark goes, robin goes', bars: 4, far: 2, hand: [[-1, 4.5], [5, 4.5]], worth: 600, say: 'The lark turns under, and then the robin.' },
    sweetheart: { name: 'Sweetheart', bars: 4, far: 1.9, hand: [[-1, 1], [8, 1]], worth: 500, say: 'The robin rolls in to the lark’s arm, and out again.' },
    cross: { name: 'Cross-step', bars: 4, far: 2.1, hand: [[-1, 0], [3, 0], [6, 0]], worth: 500, say: 'The first step of each bar crosses in front.' },
    spins: { name: 'Two twirls', bars: 2, far: 2.1, hand: [[-1, 1.5], [2, 1.5]], worth: 500, say: 'Once round in each bar. Small steps.' },
    pivots: { name: 'Pivots', bars: 2, far: 1.7, steps: CANTER, hand: [[-1, 0]], worth: 600, say: 'Step on one and three, and turn all the way round in each bar.' },
    dip: { name: 'Dip', bars: 2, far: 0.35, steps: [[0, 5]], worth: 300, say: 'Hold on to the last note.' },
  };
  // How a dance grows: from the box step to sailing round the hall. at: how much flow it takes.
  const TIERS = [{ id: 'box', name: 'Finding the beat', at: 0 }, { id: 'travel', name: 'Travelling', at: 0.22 }, { id: 'turn', name: 'Turning', at: 0.5 }, { id: 'sail', name: 'Sailing', at: 0.82 }];
  const tierOf = flow => { let k = 0; TIERS.forEach((t, i) => { if (flow >= t.at - 1e-9) k = i; }); return k; };

  // ----- A tune, as something to waltz to -----
  // Any song in bars of three (Score's kind). Where its first whole bar is, how many there are, and in each the shape of its tune.
  const isWaltz = s => !!s && s.bar === 3 && Array.isArray(s.tracks) && s.tracks.some(t => t.notes.length) && s.bars >= 8;
  const stepsTrack = s => s.tracks.find(t => /^\s*steps\s*$/i.test(t.name) && t.notes.length);
  function read(song, start = 0, beat = 480) {
    const bars = Math.floor((song.bars * 3 - start) / 3), own = song.tracks.filter(t => t.inst !== 'drums' && t.notes.length), lead = own.find(t => !t.auto) || own[0], on = Array.from({ length: bars }, () => new Set());
    for (const n of lead ? lead.notes : []) { const q = Math.round((n.t / beat - start) * 4) / 4, b = Math.floor(q / 3); if (on[b]) on[b].add(q - b * 3); }
    const kind = on.map(o => (o.has(1) && o.has(1.5) && o.has(2) ? 'run' : o.has(2) && !o.has(1) ? 'lilt' : [...o].every(x => x < 0.6) ? 'long' : 'step')), mine = stepsTrack(song), steps = [];
    // (Steps somebody has written in the editor: the kick drum is a left foot and the snare a right, and any other note is whichever foot is next.)
    if (mine) for (const n of mine.notes) { const t = Math.round(n.t / beat * 4) / 4; if (t >= start - 1e-6 && !(steps.length && t - steps[steps.length - 1].t < 0.49)) steps.push({ t, len: n.d / beat > 1.6 ? n.d / beat * 0.9 : 0, foot: mine.inst === 'drums' && n.m === 36 ? 'L' : mine.inst === 'drums' && n.m === 38 ? 'R' : '' }); }
    return { start, bars, kind, steps, end: start + bars * 3 };
  }
  // The plan: which figure is in which bars. slots: the places for figures, each of which can be changed until it's nearly there.
  function plan(tune, level, seed = 1) {
    const L = LEVELS[level], r = dice(seed), slots = [], last = tune.bars - 2; let bag = [];
    for (let b = L.every; b + L.every <= last + 2; b += L.every) { const room = L.every === 8 ? 4 : b / 4 % 2 ? 4 : 2, to = Math.min(b + L.every, last); if (to - room < b) continue; slots.push({ i: slots.length, room, to, fig: null }); }
    for (const s of slots) { const ok = f => FIGURES[f].bars <= s.room; if (!bag.some(ok)) bag = [...bag, ...L.figures.map(f => [r(), f]).sort((a, b) => a[0] - b[0]).map(x => x[1])]; const i = bag.findIndex(ok); s.fig = bag.splice(i, 1)[0]; }
    return { level, seed, slots, last };
  }
  // The dance, unit by unit: { t, bars, fig, slot }. fig is '' where it's plain waltzing, and how well it's going says which kind.
  function unitsOf(tune, p) {
    const out = [], at = b => tune.start + b * 3; let b = 0; const figs = [...p.slots.map(s => ({ b: s.to - FIGURES[s.fig].bars, fig: s.fig, slot: s.i })), { b: p.last, fig: 'dip', slot: -1 }].sort((x, y) => x.b - y.b);
    for (const f of figs) { while (b < f.b) { const n = Math.min(2, f.b - b); out.push({ t: at(b), bars: n, fig: '', slot: -1 }); b += n; } out.push({ t: at(b), bars: FIGURES[f.fig].bars, fig: f.fig, slot: f.slot }); b += FIGURES[f.fig].bars; }
    return out;
  }
  // The steps in a unit, as the lark dances them: [beat from the tune's beginning, how long it's held]. Two bars always come out at an even number of
  // steps, so that the lark's left foot begins every unit, as it should.
  function rhythm(tune, u, level) {
    const F = FIGURES[u.fig], out = [];
    if (F && F.steps) { if (u.fig === 'dip') return [[u.t, 5]]; for (let b = 0; b < u.bars; b++) for (const [x, len] of b === u.bars - 1 && F.last || F.steps) out.push([u.t + b * 3 + x, len]); return out; }
    const b0 = Math.round((u.t - tune.start) / 3), fast = LEVELS[level].tune > 0, free = !u.fig || (fast && /promenade|sweetheart/.test(u.fig));
    for (let b = 0; b < u.bars; b += 2) {
      const [k0, k1] = [tune.kind[b0 + b], tune.kind[b0 + b + 1]]; let two = [THREE, THREE];
      if (free && u.bars - b >= 2) { if (k1 === 'long' && (fast || (b0 + b + 2) % 8 === 0)) two = [THREE, HOLD]; else if (fast) two = k0 === 'run' && k1 === 'run' ? [RUN, RUN] : k0 === 'run' ? [RUN, CANTER] : k1 === 'run' ? [CANTER, RUN] : k0 === 'long' ? [HOLD, THREE] : k0 === 'lilt' && k1 === 'lilt' && ((b0 + b) % 4 === 0 || LEVELS[level].tune > 1) ? [CANTER, CANTER] : two; }
      two.slice(0, u.bars - b).forEach((bar, i) => { for (const [x, len] of bar) out.push([u.t + (b + i) * 3 + x, len]); });
    }
    return out;
  }
  // Everything to press: { t, len, lane: 'L', 'R', 'H' (the lead) or 'A' (anything), one: it's a downbeat, fig, slot }.
  function chart(tune, p, o = {}) {
    const L = LEVELS[p.level], units = unitsOf(tune, p), notes = [], first = o.role === 'robin' ? 'R' : 'L', other = { L: 'R', R: 'L' };
    if (L.feet === 'any') {
      for (const u of units) { const F = FIGURES[u.fig]; for (let b = 0; b < u.bars; b++) { const t = u.t + b * 3, long = u.fig === 'dip' ? (b ? -1 : 5) : (u.fig === 'away' && b < 3) || (/twirl|goes/.test(u.fig) && b % 2 === 0) ? 2.4 : 0; if (long >= 0) notes.push({ t, len: long, lane: 'A', one: true, fig: u.fig, slot: u.slot, name: F && !b }); } }
    } else {
      let foot = first; const mine = tune.steps.length ? tune.steps : null, put = (t, len, u, f) => { const lane = f || foot; foot = other[lane]; notes.push({ t, len, lane, one: Math.abs((t - tune.start) % 3) < 0.01, fig: u.fig, slot: u.slot }); };
      for (const u of units) {
        const end = u.t + u.bars * 3; if (mine && u.fig !== 'dip') { for (const s of mine) if (s.t >= u.t - 1e-6 && s.t < end - 1e-6) put(s.t, s.len, u, s.foot && first === 'R' ? other[s.foot] : s.foot); }
        else { if (!mine) foot = first; for (const [t, len] of rhythm(tune, u, p.level)) put(t, len, u); }
        const F = FIGURES[u.fig]; if (F && F.hand) F.hand.forEach(([x, len], i) => notes.push({ t: u.t + x, len, lane: 'H', one: false, fig: u.fig, slot: u.slot, name: !i }));
      }
    }
    notes.sort((a, b) => a.t - b.t || (a.lane < b.lane ? -1 : 1)); notes.forEach((n, i) => { n.i = i; n.got = null; });
    return { notes, units };
  }

  // ----- Playing it -----
  // How good a step is: worth to the score, and what it does to the flow.
  const GOT = { perfect: { q: 1, flow: 0.013, name: 'In time' }, good: { q: 0.75, flow: 0.009, name: 'Good' }, ok: { q: 0.45, flow: 0.003, name: '' }, other: { q: 0.2, flow: -0.012, name: 'Other foot' }, miss: { q: 0, flow: -0.038, name: 'Missed' } };
  const WRONG_AT = 0.3;   // (with this little flow or less, nothing more is lost for a stray step: somebody finding the beat is left in peace)
  function play(tune, p, o = {}) {
    const L = LEVELS[p.level], secs = 60 / (o.bpm || 120), me = { tune, plan: p, ...chart(tune, p, o), flow: 0, combo: 0, best: 0, score: 0, got: { perfect: 0, good: 0, ok: 0, other: 0, miss: 0 }, late: [], log: [], danced: [], stray: 0, wild: [], loose: [], trip: -99, now: -99, down: {} };
    // (Never so wide that a step could be taken for the next one with the same foot.)
    const win = L.win.map(w => w / secs), wide = Math.min(win[2], 0.7), any = L.feet === 'any'; me.win = win; let from = 0, name = 0;
    const say = e => { me.log.push(e); if (me.log.length > 400) me.log.shift(); }, tier = () => tierOf(me.flow), times = () => tier() + 1, fits = (n, lane) => n.lane === lane || n.lane === 'A';
    const flow = d => { const was = tier(); me.flow = clamp(me.flow + d * L.gain, 0, 1); const now = tier(); if (now !== was) say({ kind: now > was ? 'up' : 'down', t: me.now, tier: now }); };
    me.tier = tier; me.times = times;
    function judge(n, kind, off) {
      n.got = kind; n.off = off; me.got[kind]++; if (off != null) me.late.push(off * secs); const G = GOT[kind], in1 = kind === 'perfect' || kind === 'good' || kind === 'ok';
      if (in1) { me.combo++; me.best = Math.max(me.best, me.combo); } else if (kind === 'miss') { if (me.combo > 7) say({ kind: 'lost', t: me.now, n: me.combo }); me.combo = 0; me.trip = me.now; }
      me.score += Math.round(100 * G.q * times() * (n.lane === 'H' ? 1.5 : 1)); flow(G.flow * (kind === 'miss' && any ? 0.7 : 1) * (G.flow < 0 ? L.slip || 1 : 1)); say({ kind, t: me.now, n, off });
      if (in1 && me.combo && me.combo % 25 === 0) say({ kind: 'run', t: me.now, n: me.combo });
    }
    // One press: the step nearest to it that hasn't been danced, with that foot. With the other foot, it's the right moment and the wrong foot: that's a small thing.
    me.press = (lane, t) => {
      me.now = Math.max(me.now, t); me.down[lane] = true; let hit = null, near = null;
      for (let i = from; i < me.notes.length; i++) { const n = me.notes[i], d = t - n.t; if (d < -wide) break; if (n.got || d > wide) continue; if (fits(n, lane)) { if (!hit || Math.abs(d) < Math.abs(t - hit.t)) hit = n; } else if (n.lane !== 'H' && lane !== 'H' && Math.abs(d) < win[1] && (!near || Math.abs(d) < Math.abs(t - near.t))) near = n; }
      if (hit) { const d = t - hit.t, a = Math.abs(d); judge(hit, a <= win[0] ? 'perfect' : a <= win[1] ? 'good' : 'ok', d); if (hit.len) { hit.by = lane; hit.held = 0; hit.from = Math.max(t, hit.t); } return hit; }
      if (near) { judge(near, 'other', t - near.t); return near; }
      { let d = null; for (let i = Math.max(0, from - 6); i < me.notes.length && me.notes[i].t < t + 0.75; i++) { const n = me.notes[i], x = t - n.t; if (!n.got || n.got === 'miss') if (fits(n, lane) && Math.abs(x) < 0.75 && (d == null || Math.abs(x) < Math.abs(d))) d = x; } if (d != null) me.wild.push(d * secs); }
      // (Three presses for nothing in two bars, and the run is over: steps are what counts, not how many.)
      me.loose = [...me.loose.filter(x => x > t - 6), t]; if (me.loose.length > 2) { me.loose = []; me.combo = 0; } me.stray++; if (me.flow > WRONG_AT) flow(-0.012); else me.flow = Math.max(0, me.flow - 0.004); say({ kind: 'stray', t }); return null;
    };
    const ended = (n, t) => { const share = clamp((Math.min(t, n.t + n.len) - n.from) / (n.len - (n.from - n.t) - 0.4), 0, 1); n.held = share; n.by = null; me.score += Math.round(60 * n.len * share * times()); say({ kind: share > 0.9 ? 'held' : 'let go', t, n }); };
    me.release = (lane, t) => { me.down[lane] = false; for (let i = Math.max(0, from - 12); i < me.notes.length; i++) { const n = me.notes[i]; if (n.t > t + 1) break; if (n.by === lane) ended(n, t); } };
    // Time goes by: what wasn't danced is missed, what's held to its end is done, and a figure that's over is counted.
    me.tick = t => {
      me.now = Math.max(me.now, t); while (from < me.notes.length && (me.notes[from].got || t - me.notes[from].t > wide)) { const n = me.notes[from++]; if (!n.got) judge(n, 'miss', null); }
      for (let i = Math.max(0, from - 12); i < me.notes.length && me.notes[i].t < t; i++) { const n = me.notes[i]; if (n.by && t >= n.t + n.len) ended(n, t); }
      for (; name < me.units.length && t > me.units[name].t + me.units[name].bars * 3 - 0.6; name++) { const u = me.units[name]; if (u.fig) figure(u); }
      me.over = t > tune.end + 0.5;
    };
    function figure(u) {
      const mine = me.notes.filter(n => n.fig === u.fig && n.t >= u.t - 1.5 && n.t < u.t + u.bars * 3), q = mine.reduce((a, n) => a + (n.got ? GOT[n.got].q : 0), 0) / (mine.length || 1), again = me.danced.slice(-3).filter(d => d.fig === u.fig).length, fresh = u.fig !== 'dip' && !me.danced.some(d => d.fig === u.fig), well = q >= 0.55;
      const pts = well ? Math.round(FIGURES[u.fig].worth * q * times() * [1, 0.6, 0.4, 0.3][again]) : 0; me.score += pts; me.danced.push({ fig: u.fig, q, pts }); say({ kind: 'figure', t: me.now, fig: u.fig, q, pts, fresh, again, well });
    }
    // Another figure in a place that's still to come: only while there's time to see it.
    me.next = t => p.slots.find(s => (s.to - FIGURES[s.fig].bars) * 3 + tune.start > t + 4.2);
    me.choose = (slot, fig, t) => {
      const F = FIGURES[fig], start = b => tune.start + (slot.to - b) * 3; if (!F || F.bars > slot.room || Math.min(start(F.bars), start(FIGURES[slot.fig].bars)) < t + 4.2) return false;
      slot.fig = fig; const fresh = chart(tune, p, o); fresh.notes.forEach((n, i) => { const w = me.notes[i]; if (w && w.t === n.t && w.lane === n.lane && w.got) fresh.notes[i] = w; }); me.notes = fresh.notes; me.units = fresh.units; return true;
    };
    me.other = t => { const s = me.next(t); if (!s) return null; const ok = L.figures.filter(f => FIGURES[f].bars <= s.room), i = ok.indexOf(s.fig); for (let k = 1; k < ok.length; k++) if (me.choose(s, ok[(i + k) % ok.length], t)) return s; return null; };
    // How early or late the presses have been, in seconds, if there are enough to tell: { by, spread }. The ones too far out to be steps count too, so that sound
    // which comes very late shows as well. A small spread says it's the sound, or a habit, and not the dancing. since: only the last so many.
    me.drift = since => { const all = [...me.late, ...me.wild], v = (since ? [...me.late.slice(-since), ...me.wild.slice(-since)] : all).sort((a, b) => a - b); return v.length > 8 ? { by: v[v.length >> 1], spread: v[Math.floor(v.length * 0.75)] - v[Math.floor(v.length * 0.25)], n: v.length } : null; };
    // How it went: the share of what could be danced, out of five stars, and how early or late on average (seconds; the middle one, so a stumble doesn't count).
    me.result = () => { const n = Object.values(me.got).reduce((a, b) => a + b, 0) || 1, share = Object.entries(me.got).reduce((a, [k, v]) => a + GOT[k].q * v, 0) / n, tidy = clamp(1 - me.stray / n * 0.5, 0.4, 1), all = share * tidy, off = me.drift(); return { score: me.score, best: me.best, got: me.got, share: all, stars: all >= 0.95 ? 5 : all >= 0.82 ? 4 : all >= 0.66 ? 3 : all >= 0.45 ? 2 : 1, late: off ? off.by : 0, danced: me.danced, steps: n, stray: me.stray }; };
    return me;
  }

  // ----- Round the hall -----
  // A way round a room (a box with round corners), measured along it from the middle of its far end, the way everyone goes: counterclockwise from above.
  function lane(box, inset) {
    const X = (box.x1 - box.x0) / 2 - inset, Y = (box.y1 - box.y0) / 2 - inset, cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, r = Math.min(X, Y) * 0.92, a = X - r, b = Y - r, q = r * Math.PI / 2, long = 4 * (a + b + q), legs = [[a, 0], [q, 1], [2 * b, 0], [q, 1], [2 * a, 0], [q, 1], [2 * b, 0], [q, 1], [a, 0]];
    const at = s => { s = ((s % long) + long) % long; let x = cx, y = cy - Y, w = 0; for (const [len, bend] of legs) { const k = Math.min(s, len); if (bend) { const t = k / r; x += r * (Math.sin(w + t) - Math.sin(w)); y += r * (Math.cos(w) - Math.cos(w + t)); w += t; } else { x += k * Math.cos(w); y += k * Math.sin(w); } s -= k; if (s <= 1e-9) break; } return [x, y, w]; };
    return { at, long, X, Y, cx, cy };
  }
  // The biggest clear rectangle in a room: `solid(x, y)` says what's taken, in squares of `step`.
  function clearing(x0, y0, x1, y1, solid, step = 0.25) {
    const nx = Math.floor((x1 - x0) / step), ny = Math.floor((y1 - y0) / step), high = new Int32Array(nx + 1); let best = null;
    for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) high[i] = solid(x0 + (i + 0.5) * step, y0 + (j + 0.5) * step) ? 0 : high[i] + 1;
      const st = []; for (let i = 0; i <= nx; i++) { let s = i; while (st.length && st[st.length - 1][1] >= (i < nx ? high[i] : 0)) { const [a, h] = st.pop(), w = i - a, size = Math.min(w, h) * 3 + Math.max(w, h); if (h && w && (!best || size > best.size)) best = { size, x0: x0 + a * step, x1: x0 + i * step, y1: y0 + (j + 1) * step, y0: y0 + (j + 1 - h) * step }; s = a; } st.push([s, i < nx ? high[i] : 0]); } }
    return best;
  }

  // The biggest way round there is, `wide` meters across, whatever is in the middle of it: a pavilion's posts, or tables. In bigger squares than the other, to be quick.
  function around(x0, y0, x1, y1, solid, wide = 1.9, step = 0.5) {
    const nx = Math.floor((x1 - x0) / step), ny = Math.floor((y1 - y0) / step), N = nx + 1, sum = new Int32Array(N * (ny + 1)), w = Math.ceil(wide / step); let best = null;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let hit = 0; for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) if (solid(x0 + (i + a) * step, y0 + (j + b) * step)) hit = 1; sum[(j + 1) * N + i + 1] = hit + sum[j * N + i + 1] + sum[(j + 1) * N + i] - sum[j * N + i]; }
    const all = (a, b, c, d) => (c > a && d > b ? sum[d * N + c] - sum[b * N + c] - sum[d * N + a] + sum[b * N + a] : 0), least = Math.ceil(5 / step);
    for (let a = 0; a < nx; a++) for (let c = a + least; c <= nx; c++) for (let b = 0; b < ny; b++) for (let d = b + least; d <= ny; d++) { const size = Math.min(c - a, d - b) * 3 + Math.max(c - a, d - b); if ((best && size <= best.size) || all(a, b, c, d) - all(a + w, b + w, c - w, d - w)) continue; best = { size, x0: x0 + a * step, x1: x0 + c * step, y0: y0 + b * step, y1: y0 + d * step }; }
    if (best) best.size *= step; return best;
  }

  // ----- How a couple moves -----
  // Each figure says where the two are and face from the couple's own middle: f forward along the line of dance, l to the left of it, a: facing (0 is the line of
  // dance); how far the pair of them is turned (`spin`), and where each hand is: [f, l, height], from the same middle and turned with it. `b` is the beat within the figure.
  const FAR = 0.245, OFF = 0.045, lilt = v => v + 0.095 * Math.sin(TAU * v);   // (the first step of the three is the long one)
  const go = b => { const n = Math.floor(b / 3 + 1e-9); return n + lilt(b / 3 - n); };   // bars gone, with the lilt in them
  // In a bar with one long step, they go on that step and then wait: b, bent so that `go` does that.
  const wait = (u, b) => { const n = Math.min(u.bars - 1, Math.floor(b / 3 + 1e-9)), from = u.t + n * 3; if (u.fig === 'dip' || !u.steps || u.steps.some(s => s[0] > from + 0.4 && s[0] < from + 2.6) || !u.steps.some(s => Math.abs(s[0] - from) < 0.2)) return b; return n * 3 + 3 * span(b - n * 3, -0.35, 1.9); };
  const HOLDS = d => ({ lark: { L: [0, 0.44, 1.3], R: [d + 0.03, -0.185, 1.17] }, robin: { R: [0, 0.44, 1.3], L: [-d + 0.05, -0.2, 1.38] } });   // waltz hold, d from the middle
  const SHAPES = {
    box: b => { const v = b % 6, f = 0.2 * (span(v, 0, 1) - span(v, 3, 4)), l = 0.2 * (span(v, 1, 2) - span(v, 4, 5)); return { mid: [f, l], spin: 0.1 * Math.sin(TAU * b / 6) }; },
    travel: b => ({ spin: 0.16 * Math.sin(TAU * b / 6) }),
    turn: b => ({ spin: -Math.PI * go(b) }),
    sail: b => ({ spin: -Math.PI * go(b), d: 0.265, lean: 0.05 }),
    pivots: b => ({ spin: -TAU * (b / 3 - 0.03 * Math.sin(TAU * b / 3)), d: 0.24, lean: 0.09 }),
    twirl: (b, n = 1) => { const open = span(b, 0, 1.2) - span(b, 4.6, 6), k = span(b, 0.4, 5.2), up = span(b, -0.4, 0.8) - span(b, 4.7, 5.7), w = { f: FAR + 0.12 * open, l: -0.05 }, top = [mix(0, w.f - 0.12, up), mix(0.44, w.l + 0.08, up), mix(1.3, 1.86, up)];
      return { spin: 0, lark: { f: -FAR - 0.1 * open, l: OFF + 0.05 * open, a: 0 }, robin: { ...w, a: Math.PI - TAU * n * k }, hands: { lark: { L: top, R: open > 0.35 ? null : 'hold' }, robin: { R: top, L: open > 0.35 ? null : 'hold' } } }; },
    spins: b => SHAPES.twirl(b, 2),
    goes: b => { if (b >= 6) return SHAPES.twirl(b - 6); const open = span(b, 0, 1.2) - span(b, 4.6, 6), k = span(b, 0.4, 5.2), up = span(b, -0.4, 0.8) - span(b, 4.7, 5.7), w = { f: -FAR - 0.06 * open, l: OFF }, top = [mix(0, w.f + 0.2, up), mix(0.44, w.l + 0.06, up), mix(1.3, 1.84, up)];
      return { spin: 0, lark: { ...w, a: -TAU * k }, robin: { f: FAR + 0.06 * open, l: -OFF, a: Math.PI }, hands: { lark: { L: top, R: open > 0.35 ? null : 'hold' }, robin: { R: top, L: open > 0.35 ? null : 'hold' } } }; },
    promenade: b => { const k = span(b, 0, 2.6), z = span(b, 9.2, 11.8), side = k - z; return { spin: 0, lark: { f: -FAR * (1 - side), l: mix(OFF, 0.27, side), a: 0 }, robin: { f: FAR * (1 - side), l: mix(-OFF, -0.27, side), a: Math.PI - Math.PI * k - Math.PI * z }, hands: side > 0.5 ? { lark: { L: [0.3, 0.14, 1.06], R: [-0.13, -0.36, 1.02] }, robin: { L: [0.3, 0.14, 1.06], R: [-0.13, -0.42, 1] } } : null }; },
    away: b => { const k = span(b, -0.3, 1.7), z = span(b, 9, 11.7), side = k - z, v = -Math.cos(Math.PI * (b - 1.4) / 3) * (span(b, 0.4, 1.7) - span(b, 8.6, 10.6)), out = -v; return { spin: 0, lark: { f: -FAR * (1 - side), l: mix(OFF, 0.4, side), a: 0.8 * out * side }, robin: { f: FAR * (1 - side), l: mix(-OFF, -0.4, side), a: Math.PI * (1 - side) - 0.8 * out * side },
      hands: side > 0.5 ? { lark: { R: [0.1 + 0.26 * out, 0, 1.06 + 0.1 * Math.abs(out)], L: [0.12 - 0.1 * out, 0.86, 1.12] }, robin: { L: [0.1 + 0.26 * out, 0, 1.06 + 0.1 * Math.abs(out)], R: [0.12 - 0.1 * out, -0.86, 1.12] } } : null }; },
    sweetheart: b => { const k = span(b, 0, 2.6), z = span(b, 9.2, 11.8), side = k - z; return { spin: 0, lark: { f: -FAR * (1 - side) - 0.07 * side, l: mix(OFF, 0.17, side), a: -0.1 * side }, robin: { f: FAR * (1 - side) + 0.07 * side, l: mix(-OFF, -0.19, side), a: Math.PI + Math.PI * k - Math.PI * z + 0.1 * side }, hands: side > 0.45 ? { lark: { R: [0.27, -0.33, 0.98], L: [0.36, 0.02, 1.08] }, robin: { L: [0.27, -0.33, 0.98], R: [0.36, 0.02, 1.08] } } : null }; },
    cross: b => { const v = (b % 6) / 3, k = 0.5 * Math.sin(Math.PI * (v % 1)) ** 2 * (v < 1 ? 1 : -1); return { spin: -Math.PI * go(b), d: 0.28, twist: k }; },
    dip: b => { const k = span(b, 0.2, 2.2); return { spin: -0.5 * k, d: 0.25, dip: k }; },
  };
  // One couple at one moment, in the room: { lark, robin }, each { x, y, a, hands: { L, R: [x, y, z] or null }, lean: [x, y], face: where they look }.
  function moment(u, t, way) {
    const b = clamp(t - u.t, 0, u.bars * 3), went = wait(u, b), S = SHAPES[u.fig](u.fig === 'away' ? b : went), n = u.bars * 3, [cx0, cy0, w] = way.at(u.s + u.ds * go(went) / u.bars), spin = w + (S.spin || 0), d = S.d || FAR, H = HOLDS(d), put = (f, l) => { const c = Math.cos(spin), s = Math.sin(spin); return [cx + c * f - s * l, cy + s * f + c * l]; };
    let cx = cx0, cy = cy0; if (S.mid) { cx += Math.cos(w) * S.mid[0] - Math.sin(w) * S.mid[1]; cy += Math.sin(w) * S.mid[0] + Math.cos(w) * S.mid[1]; }
    const L = S.lark || { f: -d, l: OFF, a: S.twist || 0 }, R = S.robin || { f: d, l: -OFF, a: Math.PI - (S.twist || 0) }, out = {}, sway = 0.045 * Math.sin(TAU * (b % 6) / 6 + 0.5);
    for (const [who, q] of [['lark', L], ['robin', R]]) {
      const [x, y] = put(q.f, q.l), hands = {}, mine = S.hands && S.hands[who]; for (const h of ['L', 'R']) { let v = mine ? mine[h] : 'hold'; if (v === undefined) v = null; if (v === 'hold') v = H[who][h]; hands[h] = v ? [...put(v[0], v[1]), v[2] - (S.dip ? 0.24 * S.dip : 0)] : null; }
      // (A little sway from side to side, bar by bar; and turning fast, a lean away from each other.)
      const a = spin + q.a, away = S.lean ? Math.atan2(y - cy, x - cx) : 0, lean = [-Math.sin(w) * sway + Math.cos(away) * (S.lean || 0), Math.cos(w) * sway + Math.sin(away) * (S.lean || 0)]; if (S.dip) { const k = S.dip * (who === 'robin' ? -0.62 : 0.26); lean[0] += Math.cos(a) * k; lean[1] += Math.sin(a) * k; }
      out[who] = { x, y, a, hands, lean, low: S.dip ? S.dip * (who === 'robin' ? 0.13 : 0.12) : 0 };
    }
    for (const [who, other] of [['lark', 'robin'], ['robin', 'lark']]) { const p = out[who], q = out[other]; p.gaze = clamp(turn(Math.atan2(q.y - p.y, q.x - p.x) - p.a), -0.8, 0.8) * (/promenade|away|travel|box/.test(u.fig) && who === 'lark' ? 0.55 : 0.8); }
    return out;
  }

  // Everyone on the floor. couples[0] is you and your partner. A couple is { units, lane, seat, num }; units are added as the dance goes on (`plan`), never changed.
  // `room`: the clear part of the hall. `start`: the beat of the first unit.
  function party(room, o = {}) {
    const r = dice(o.seed || 7), small = Math.min(room.x1 - room.x0, room.y1 - room.y0), lanes = [lane(room, 0.95)]; for (let k = 1; k < 3 && small / 2 - 0.95 - k * 2.6 > 1; k++) { const l = lane(room, 0.95 + k * 2.6); let clear = true; if (o.solid) for (let s = 0; s < l.long && clear; s += 0.4) { const [x, y] = l.at(s); for (let a = 0; a < 8; a++) if (o.solid(x + 0.75 * Math.cos(a * Math.PI / 4), y + 0.75 * Math.sin(a * Math.PI / 4))) clear = false; } if (clear) lanes.push(l); }
    // In your lane, the others keep their distance from you: they go as you go, so that nobody bumps. The lanes nearer the middle go round at their own pace, a slower one.
    const couples = [{ lane: 0, seat: 0, units: [] }], gap = 5.4, want = o.others == null ? 7 : o.others, seats = [1, -1, 2, -2, 3, -3, 4].filter(k => { const n = Math.floor(lanes[0].long / 4.4); return k > 0 ? k <= Math.ceil((n - 1) / 2) : -k <= Math.floor((n - 1) / 2); }), pace = Math.min(gap, lanes[0].long / (seats.length + 1)), inner = lanes.slice(1).map(l => Math.max(2, Math.min(5, Math.floor(l.long / 4.6))));
    for (let i = 0, a = 0, b = 0; i < want; i++) { const mid = lanes.length > 1 && i % 2 && b < inner.reduce((x, y) => x + y, 0); if (mid) { let k = 1, q = b; while (q >= inner[k - 1]) q -= inner[k++ - 1]; couples.push({ lane: k, seat: q, units: [] }); b++; } else if (a < seats.length) couples.push({ lane: 0, seat: seats[a++], units: [] }); }
    couples.forEach((c, i) => { c.i = i; c.way = lanes[c.lane]; c.wait = Math.floor(r() * 3); c.s = c.lane ? c.seat * c.way.long / inner[c.lane - 1] + 1.3 * c.lane : c.seat * pace; });
    const me = { couples, lanes, room, start: o.start || 0, until: o.start || 0 }, others = ['turn', 'turn', 'sail', 'travel', 'turn'], extra = ['twirl', 'twirl', 'promenade', 'cross', 'sweetheart', 'away', 'goes'];
    const steps = (u, foot) => { const F = FIGURES[u.fig], out = []; if (u.fig === 'dip') out.push([u.t, 5]); else for (let b = 0; b < u.bars; b++) for (const [x, len] of b === u.bars - 1 && F.last || F.steps || THREE) out.push([u.t + b * 3 + x, len]); return out; };
    const add = (c, u) => { u.s = c.s; u.ds = u.far * u.bars / 2; c.s += u.ds; u.steps = u.steps || steps(u); c.units.push(u); if (c.units.length > 9) c.units.shift(); c.to = u.t + u.bars * 3; };
    // The next unit for you, and for everyone who has finished theirs. `mine`: { fig, bars, steps, big } (big: how far round the hall you go, 1 being the usual).
    me.plan = mine => {
      const t = me.until, c0 = couples[0], from = c0.s, bars = mine.bars || FIGURES[mine.fig].bars, slow = /turn|sail/.test(mine.fig) && mine.steps && mine.steps.some(s => s[1] > 1.6), f = slow ? 'travel' : mine.fig;   // (a bar with one long step in it is danced straight on: nobody turns half round on one foot)
      add(c0, { t, bars, fig: f, far: FIGURES[f].far * (slow ? 0.9 : mine.big || 1), steps: mine.steps }); me.until = t + bars * 3;
      for (const c of couples.slice(1)) while ((c.to == null ? me.start : c.to) < me.until - 1e-6) {
        const at = c.to == null ? me.start : c.to, room1 = Math.round((me.until - at) / 3); let fig = others[Math.floor(r() * others.length)]; if (c.wait-- <= 0 && r() < 0.6) { const f = extra[Math.floor(r() * extra.length)]; if (FIGURES[f].bars <= room1) { fig = f; c.wait = 1 + Math.floor(r() * 3); } }
        if (mine.fig === 'dip') fig = 'dip'; const n = FIGURES[fig].bars; let far = c.lane ? (fig === 'away' ? 1.3 : 1.75) : null; if (far == null) { const share = (at + n * 3 - t) / (bars * 3), target = from + (c0.s - from) * share + c.seat * pace; far = clamp((target - c.s) / (n / 2), 0.3, 3.4); if (far < 0.9 && n === 2 && fig !== 'dip') fig = 'box'; if (fig === 'away' && far > 1.6) fig = 'promenade'; } if (fig === 'dip') far = 0.3; add(c, { t: at, bars: n, fig, far }); }
    };
    // Which unit a couple is in.
    const unit = (c, t) => { for (let i = c.units.length - 1; i > 0; i--) if (t >= c.units[i].t - 1e-9) return c.units[i]; return c.units[0]; };
    // What's drawn is evened out over the moments around it, so that nobody starts, stops or turns in an instant: the hands over a longer time.
    const N = 4, D = 0.13, near = Array.from({ length: 2 * N + 1 }, (_, i) => { const u = (i - N) * D, w = v => { const q = 1 - (u / v) ** 2; return q > 0 ? q ** 3 : 0; }; return [u, w(0.42), w(0.6)]; }), sum = k => near.reduce((a, n) => a + n[k], 0), S1 = sum(1), S2 = sum(2);
    const raw = (c, t) => moment(unit(c, t), t, c.way);
    function pose(c, t) {
      const rows = near.map(([u]) => raw(c, t + u)), mid = rows[N], out = {};
      for (const who of ['lark', 'robin']) {
        const o1 = { x: 0, y: 0, a: 0, gaze: 0, lean: [0, 0], low: 0, hands: {} }, m = mid[who]; let was = m.a, up = m.a; const angle = Array(rows.length); angle[N] = m.a; for (let i = N + 1; i < rows.length; i++) { up += turn(rows[i][who].a - was); was = rows[i][who].a; angle[i] = up; } was = up = m.a; for (let i = N - 1; i >= 0; i--) { up += turn(rows[i][who].a - was); was = rows[i][who].a; angle[i] = up; }
        rows.forEach((q, i) => { const p = q[who], w = near[i][1] / S1; o1.x += w * p.x; o1.y += w * p.y; o1.a += w * angle[i]; o1.low += w * p.low; const v = near[i][2] / S2; o1.gaze += v * p.gaze; o1.lean[0] += v * p.lean[0]; o1.lean[1] += v * p.lean[1]; });
        for (const h of ['L', 'R']) { let W = 0; const v = [0, 0, 0]; rows.forEach((q, i) => { const p = q[who].hands[h], w = near[i][2] / S2; if (p) { W += w; for (let k = 0; k < 3; k++) v[k] += w * (p[k] - (k < 2 ? q[who][k ? 'y' : 'x'] : 0)); } }); o1.hands[h] = W > 0.02 ? { x: o1.x + v[0] / W, y: o1.y + v[1] / W, z: v[2] / W, w: ease(W) } : null; }
        out[who] = o1;
      }
      return out;
    }
    // The feet. Each step is put down under where its dancer will be when their weight is on it, and stays there until the other foot has taken over. While a
    // step is held, the free foot closes and waits beside it. The robin steps with the other foot from the lark, at the same moments.
    function falls(c) {
      if (c.fallsFor === c.units[c.units.length - 1]) return c.falls; const all = []; let foot = 'L'; for (const u of c.units) { foot = u.foot || 'L'; for (const [t, len, f] of u.steps) { const h = f || foot; all.push({ t, h, len }); foot = h === 'L' ? 'R' : 'L'; } }
      const out = []; all.forEach((s, i) => { const next = all[i + 1] ? all[i + 1].t : s.t + 1; out.push({ ...s, next }); if (next - s.t > 1.6 && all[i + 1] && all[i + 1].h !== s.h) out.push({ t: s.t + 1, h: s.h === 'L' ? 'R' : 'L', touch: true, next }); });
      c.falls = { L: out.filter(s => s.h === 'L'), R: out.filter(s => s.h === 'R'), all }; c.fallsFor = c.units[c.units.length - 1]; return c.falls;
    }
    const spots = new WeakMap();
    function spot(c, s, who, side) { let m = spots.get(s); if (!m) spots.set(s, m = {}); if (m[who]) return m[who]; const tm = s.t + (s.touch ? 0.1 : (s.len > 1.6 ? 1.05 : Math.min(0.62, (s.next - s.t) * 0.5))), p = pose(c, tm)[who], k = side === 'L' ? 1 : -1, u = unit(c, s.t + 0.05), over = u.fig === 'cross' && Math.abs((s.t - u.t) % 3) < 0.01, wide = over ? -0.1 : 0.082, on = over ? 0.17 : 0.02; from = pose(c, s.t)[who], x = p.x - Math.sin(p.a) * k * wide + Math.cos(p.a) * on, y = p.y + Math.cos(p.a) * k * wide + Math.sin(p.a) * on, far = Math.hypot(x - from.x, y - from.y), z = far > 0.52 ? 0.52 / far : 1;
      return (m[who] = { x: from.x + (x - from.x) * z, y: from.y + (y - from.y) * z, a: p.a + k * 0.14 }); }   // (no step is longer than a leg)
    function feet(c, t, who, p) {
      const F = falls(c), out = {};
      for (const h of ['L', 'R']) {
        const list = F[who === 'lark' ? h : h === 'L' ? 'R' : 'L'], k = h === 'L' ? 1 : -1; let i = -1; while (i + 1 < list.length && list[i + 1].t <= t + 1e-9) i++; const now = list[i], next = list[i + 1], rest = { x: p.x - Math.sin(p.a) * k * 0.09, y: p.y + Math.cos(p.a) * k * 0.09, a: p.a + k * 0.14 };
        const A = now ? spot(c, now, who, h) : rest, lift = next ? Math.max(next.t - 0.8, now ? (now.touch ? now.t + 0.3 : Math.min(now.next + 0.18, next.t - 0.35)) : -1e9) : 1e9; let f;
        if (next && t > lift) { const u = clamp((t - lift) / (next.t - lift), 0, 1), e = ease(u), B = spot(c, next, who, h); f = { x: mix(A.x, B.x, e), y: mix(A.y, B.y, e), a: A.a + turn(B.a - A.a) * e, up: 0.5 * Math.sin(Math.PI * u), load: 0, roll: 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (1 - u) }; }
        else { const since = now ? t - now.t : 9; f = { ...A, up: 0, load: !now ? 0.5 : now.touch ? 0.12 : 1 - 0.95 * span(t, now.next - 0.05, now.next + 0.3), roll: 0 }; if (now && !now.touch) f.roll = 0.32 * span(t, now.next, Math.max(now.next + 0.05, lift)); f.a += clamp(turn(p.a + k * 0.14 - f.a), -0.55, 0.55) * span(since, 0.1, 0.9); }
        out[h] = f;
      }
      return out;
    }
    // How high they ride: down on the one, up on two and three.
    const rise = (c, t) => { const u = unit(c, t), v = (((t - u.t) % 3) + 3) % 3; return u.fig === 'dip' ? 0 : (span(v, 0.5, 1.6) - span(v, 2.35, 3)) * (u.fig === 'sail' || u.fig === 'pivots' ? 1.15 : 1); };
    me.pose = pose; me.feet = feet; me.unit = unit; me.falls = falls; me.rise = rise; return me;
  }

  // ----- The walk-through -----
  // Before a dance, a caller walks everybody through it. Eight bars at a time: what to do, and the words for it. It's a plan like any other.
  const WALK = [
    { bars: 8, level: 'easy', say: 'Listen for the one: ONE two three. Step on it with either foot.' }, { bars: 8, level: 'medium', say: 'Now all three steps: left, right, left. Then right, left, right.' },
    { bars: 8, level: 'medium', fig: 'twirl', say: 'A twirl: press the lead on three, and keep the hands up.' }, { bars: 8, level: 'medium', fig: 'away', say: 'Away and together: one long step to each bar, and hold it.' }, { bars: 0, level: 'medium', say: 'That’s waltzing. Keep going to the end.' }];
  function walk(tune, o = {}) {
    const p = { level: 'medium', seed: 1, slots: [], last: tune.bars - 2, walk: true }; let b = 0; const at = []; for (const w of WALK) { const to = w.bars ? b + w.bars : tune.bars; if (w.fig && to <= p.last) p.slots.push({ i: p.slots.length, room: 4, to, fig: w.fig }); at.push({ ...w, b, to, t: tune.start + b * 3 }); b = to; if (b >= tune.bars) break; }
    const g = play(tune, p, o), easy = tune.start + WALK[0].bars * 3; g.notes = g.notes.filter(n => n.t >= easy || n.one).map(n => (n.t < easy ? { ...n, lane: 'A' } : n)); g.notes.forEach((n, i) => { n.i = i; }); g.walk = at; g.next = () => null; g.other = () => null; return g;
  }

  return { LEVELS, FIGURES, TIERS, GOT, SHAPES, WALK, isWaltz, stepsTrack, read, plan, unitsOf, rhythm, chart, play, walk, lane, clearing, around, party, moment, tierOf, dice, clamp, mix, ease, span, turn };
})();
