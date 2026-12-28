  // ---------- Do the moves make sense? (Nicole) ----------
  // Checks over the first time through that each move is logical, possible and can be danced, from the step-by-step
  // view of every dancer: one hand does one job at a time (each dancer has one right hand and one left); hands are
  // used as the move is danced (no hands in a do-si-do, right hands in an allemande right, the swing hold, hands all
  // along a long line, …); the people a move names are the ones who dance it (partners with partners, the neighbor
  // the dance means, the shadow); nobody is left without anyone to dance a move with; and nobody has to run, spin or
  // jump faster than a person can. One note per move and kind of problem, naming a dancer and the beat.
  const NO_HANDS = new Set(['dosido', 'seesaw', 'shoulderRound', 'passThrough', 'turnAlone', 'outside', 'madRobin', 'cross', 'turnSingle', 'siding', 'sharpSiding',
    'honour', 'figureEight', 'heyThree', 'heyThreeSide', 'crossTrails', 'orbit', 'petronella', 'grandSquare', 'peek', 'roundTwo', 'circularHey', 'splitRing', 'face']);
  const NUM_WORD = { '2nd': 2, second: 2, '3rd': 3, third: 3 };
  const ROLE_HANDS = new Set(['swing', 'californiaTwirl', 'courtesyTurn']);   // (moves whose hands differ by role)
  // The hands a move is danced with, for one dancer of it (by role), as { R, L }: { kind: 'hand', theirs } for a hand
  // holding the other's right or left hand, { kind: 'body' } for a hand on them, { kind: 'center' } for a hand in the
  // middle of a star, 'held' for a hand joined with someone; undefined where the move doesn't say.
  function handsCalledFor(call, role) {
    const h = call.hand === 'R' || call.hand === 'L' ? call.hand : null, sd = call.side === 'R' || call.side === 'L' ? call.side : null, lark = role === 'L';
    const one = x => (x ? { [x]: { kind: 'hand', theirs: x } } : {});
    switch (call.fig) {
      case 'allemande': return one(h || sd);
      case 'armTurn': case 'handTurn': case 'bentleyAllemande': return one(sd);
      case 'pullBy': case 'balance': return one(h);
      case 'boxTheGnat': return one('R');
      case 'swatTheFlea': return one('L');
      case 'twoHandTurn': return { R: { kind: 'hand', theirs: 'L' }, L: { kind: 'hand', theirs: 'R' } };
      case 'swing': return lark ? { R: { kind: 'body' }, L: { kind: 'hand', theirs: 'R' } } : { R: { kind: 'hand', theirs: 'L' }, L: { kind: 'body' } };
      case 'californiaTwirl': return lark ? { R: { kind: 'hand', theirs: 'L' } } : { L: { kind: 'hand', theirs: 'R' } };
      case 'courtesyTurn': return lark ? { R: { kind: 'body' }, L: { kind: 'hand', theirs: 'L' } } : { L: { kind: 'hand', theirs: 'L' } };
      case 'circle': case 'balanceRing': return { R: 'held', L: 'held' };
      case 'star': return { [sd === 'L' ? 'L' : 'R']: { kind: 'center' } };
      default: return {};
    }
  }
  function moveChecks(c) {
    // (Judged from each move as planned, `planAt`: the flow between moves only ever lowers the peaks, and working it
    // out in every compile, as progression searches do many times, would double their time.)
    const poseAt = planAt;
    const out = [], calls = c.calls.map((k, i) => [k, i]).filter(([k]) => k.pass === 0 && k.t1 > k.t0);
    if (!calls.length) return out;
    const nameOf = id => { const d = c.dancers.find(q => q.id === id), k = d && c.couples.find(q => q.id === d.couple); return d ? `${d.role} ${k ? k.num : ''}`.trim() : id; };
    const outAt = (t, id) => { const k = c.dancers.find(q => q.id === id); const r = relations(c, id, t); return r && r.out ? true : false; };
    const sameHand = (v, want) => v && (want === 'held' ? v.kind === 'hand' : v.kind === want.kind && (!want.theirs || v.theirs === want.theirs));
    const say = (where, kind, level, text) => { if (!out.some(o => o.where === where && o.kind === kind)) out.push({ level, logic: true, where, kind, text: `${where}: ${text}` }); };
    for (const [k, i] of calls) {
      const where = `${k.part}: “${k.text}”`, len = k.t1 - k.t0, fig = k.fig;
      if (!fig) continue;
      const inFour = new Set((k.together || []).flat()), info0 = FIGURE_INFO[fig];
      // A promenade starts side by side (Nicole: "I can't think of a case where a promenade is started with dancers on
      // opposite sides of a set"). Some copies of a dance say "neighbor promenade" where they mean partners: caution.
      // (Not single file or a chainsaw promenade, nor one the move before sets up: "… take your neighbor in promenade
      // position as he comes in", or "single file … turn alone … promenade back".)
      const lately = [c.calls[i - 1], c.calls[i - 2]].some(q => q && /promenade/i.test(q.text || ''));
      if (/^promenade/.test(fig) && (c.kind === 'longways' || c.kind === 'becket') && !/single file|chainsaw/i.test(k.text) && !lately) {
        for (const four of k.together || []) {
          if (four.length !== 4) continue;
          const cx = four.reduce((a, id) => a + poseAt(c, id, k.t0).x, 0) / 4;
          for (const id of four.filter(x => x.endsWith('L'))) {
            if (outAt(k.t0, id)) continue;
            const r = relations(c, id, k.t0), mate = k.who === 'neighbors' ? r && r.neighbors[0] && r.neighbors[0].id : r && r.partner;
            if (!mate || !four.includes(mate)) continue;
            const p = poseAt(c, id, k.t0), q = poseAt(c, mate, k.t0);
            if ((p.x - cx) * (q.x - cx) < 0 && Math.abs(p.x - q.x) > 0.9 && Math.abs(p.x - q.x) > 1.5 * Math.abs(p.y - q.y)) {
              say(where, 'across', 'warn', `${nameOf(id)} and ${k.who === 'neighbors' ? 'their neighbor' : 'their partner'} (${nameOf(mate)}) start this promenade on opposite sides of the set, but a promenade starts side by side.${k.who === 'neighbors' ? ' Does the card mean partners?' : ''}`);
              break;
            }
          }
        }
      }
      // "Ladies chain to neighbor": is that who they come to? (Dance Well and Prosper's second half says neighbor, but out of
      // the neighbor swing it can only be their partner.)
      if (fig === 'chain') {
        const to = (k.text.match(/\bchain\b.*?\bto\s+(?:(?:your|their|the)\s+)?(partner|neighbou?r)/i) || [])[1], mover = k.who === 'larks' ? 'L' : 'R', at = c.dancers.map(d => ({ id: d.id, ...poseAt(c, d.id, k.t1 - 1e-6) }));
        const come = at.filter(d => d.id.endsWith(mover) && inFour.has(d.id) && !outAt(k.t1 - 1e-3, d.id)).map(d => [d.id, (at.filter(e => !e.id.endsWith(mover) && (k.together || []).some(q => q.includes(d.id) && q.includes(e.id))).sort((x, y) => dist(x, d) - dist(y, d))[0] || {}).id]).filter(q => q[1]);
        const partnered = come.filter(([a, b]) => a.slice(0, -1) === b.slice(0, -1)).length, wants = to && /^p/i.test(to);
        if (to && come.length && (wants ? partnered === 0 : partnered === come.length)) say(where, 'people', 'info', `the card says to ${wants ? 'partner' : 'neighbor'}, but from here the chain goes to your ${wants ? 'neighbor' : 'partner'}, and that’s how it’s danced.`);
      }
      // One hand, one job: no hand holds two things at once (a quarter of a beat in from each end of the move, where
      // one hold hands over to the next).
      for (let t = k.t0 + 0.25; t <= k.t1 - 0.25 + 1e-9; t += 0.25) {
        for (const d of c.dancers) {
          const hs = handState(c, d.id, t);
          if (hs.clash.length) { const x = hs.clash[0]; say(where, 'clash', 'warn', `${nameOf(d.id)}’s ${x.hand === 'R' ? 'right' : 'left'} hand would have to do two things at once (beat ${beatIn(c, k, t)}).`); break; }
        }
      }
      // The hands the move is danced with, in the middle of it, for everyone dancing it.
      // (Two moves at once, "larks allemande while robins pause", name different dancers; only the role a move names
      // dances it; "no hands" and "like a swing" say how it's danced.)
      const both = /\b(while|meanwhile)\b|\|\|/i.test(k.text), noHands = /\bno hands\b|\bhands free\b|\bwithout hands\b/i.test(k.text), loose = /\blike an?\b/i.test(k.text);
      const role = k.who === 'larks' ? 'L' : k.who === 'robins' ? 'R' : null;
      const mid = k.t0 + len / 2, dancing = c.dancers.filter(d => inFour.has(d.id) && !outAt(mid, d.id) && (!role || d.id.endsWith(role)));
      if (both || loose) { /* (checked move by move where the simulator reads them apart) */ }
      else if (NO_HANDS.has(fig) || (fig === 'hey' && !k.ricochet) || noHands) {
        for (const t of [k.t0 + 0.35 * len, mid, k.t0 + 0.65 * len]) for (const d of c.dancers) {
          if (!inFour.has(d.id)) continue;
          const hs = handState(c, d.id, t), held = ['R', 'L'].find(x => hs[x] && hs[x].kind !== 'center');
          if (held) { say(where, 'nohands', 'warn', `${nameOf(d.id)} is still holding ${hs[held].with ? nameOf(hs[held].with) + '’s' : 'a'} hand (${held === 'R' ? 'right' : 'left'}) at beat ${beatIn(c, k, t)}, but this move is danced without hands.`); break; }
        }
      } else {
        const pairOf = id => (k.together || []).find(st => st.length === 2 && st.includes(id));
        for (const d of dancing) {
          // (For a move for two, only those it pairs up, a lark with a robin where the move gives them different hands:
          // a dancer left over at an end of the set, or two of one role, are for the other checks.)
          const pr = pairOf(d.id), mate = pr && (pr[0] === d.id ? pr[1] : pr[0]);
          if (info0 && info0.group === 'pair' && (!mate || (ROLE_HANDS.has(fig) && mate.slice(-1) === d.id.slice(-1)) || outAt(mid, mate))) continue;
          const want = handsCalledFor(k, d.id.slice(-1)), hs = handState(c, d.id, mid);
          for (const hand of ['R', 'L']) {
            const w = want[hand]; if (!w) continue;
            if (!sameHand(hs[hand], w)) {
              const what = w === 'held' ? 'joined with the next dancer' : w.kind === 'body' ? 'on the other dancer' : w.kind === 'center' ? 'in the middle of the star' : `holding the other’s ${w.theirs === 'R' ? 'right' : 'left'} hand`;
              say(where, 'hands', 'warn', `${nameOf(d.id)}’s ${hand === 'R' ? 'right' : 'left'} hand should be ${what} in the middle of this move, but it’s ${handText(c, d.id, mid, hs[hand]).replace(/^holding/, 'holding')}.`);
            }
          }
        }
        // Lines: hands with whoever stands beside you, facing the same way, along the line.
        if (fig === 'longLines' || fig === 'downHall' || fig === 'upHall') {
          const t = mid;
          for (const d of dancing) {
            const p = poseAt(c, d.id, t), hs = handState(c, d.id, t); if (p.a == null) continue;
            for (const hand of ['R', 'L']) {
              if (hs[hand]) continue;
              const s = hand === 'R' ? -1 : 1, beside = c.dancers.find(o => { if (o.id === d.id || !inFour.has(o.id)) return false; const q = poseAt(c, o.id, t); if (q.a == null) return false;
                const r = dist(p, q), side = wrap(angleTo(p, q) - p.a); return r > 0.4 && r < 1.3 && Math.abs(side - s * Math.PI / 2) < Math.PI / 5 && Math.abs(wrap(q.a - p.a)) < Math.PI / 4; });
              if (beside) say(where, 'line', 'info', `${nameOf(d.id)}’s ${hand === 'R' ? 'right' : 'left'} hand is free, though ${nameOf(beside.id)} is right beside them in the line (beat ${beatIn(c, k, t)}).`);
            }
          }
        }
      }
      // Who dances with whom: the people the move names.
      const info = FIGURE_INFO[fig], who = k.who;
      // (Not in dances that change partners, "now your neighbor is your partner", nor where the move says which
      // neighbor in other words: next, new, previous, original.)
      const swaps = c.calls.some(q => /\b(new|next) partners?\b|\bneighbou?r is (now )?your (new )?partner\b|\bpartner is (now )?your\b/i.test(q.text || ''));
      if (info && info.group === 'pair' && !both && !swaps && ['partners', 'neighbors', 'shadows'].includes(who) && !/\b(next|new|prev(ious)?|original|old|former|N0|other|opposite|same[- ]role)\b/i.test(k.text)) {
        const m = (k.text.match(/\bN([1-9])\b/) || [])[1] || NUM_WORD[((k.text.match(/\b(2nd|second|3rd|third)\s+neighbou?r/i) || [])[1] || '').toLowerCase()];
        for (const d of c.dancers) {
          if (outAt(k.t0, d.id)) continue;
          const pair = (k.together || []).find(s => s.length === 2 && s.includes(d.id)), mate = pair ? (pair[0] === d.id ? pair[1] : pair[0]) : null;
          const r = relations(c, d.id, k.t0 + 0.01);
          if (!mate) {
            // (At the ends of the set there may be no neighbor or shadow to dance with; in the middle there always is.)
            const want = who === 'partners' ? r.partner : who === 'shadows' ? r.shadow : (r.neighbors.find(n => n.n === (+m || 1)) || {}).id;
            if (want && inMiddle(c, d.id, k.t0)) say(where, 'alone', 'warn', `${nameOf(d.id)} has nobody to dance it with${want ? ` (their ${who === 'partners' ? 'partner' : who === 'shadows' ? 'shadow' : 'neighbor'} would be ${nameOf(want)})` : ''}, at beat ${beatIn(c, k, k.t0)}.`);
            continue;
          }
          if (who === 'partners' && mate !== r.partner) say(where, 'who', 'warn', `${nameOf(d.id)} dances it with ${nameOf(mate)}, who isn’t their partner (${nameOf(r.partner)}).`);
          if (who === 'neighbors' && d.id.slice(-1) !== mate.slice(-1)) {
            const nb = r.neighbors.find(n => n.id === mate), wantN = +m || 1;
            if (!nb && mate !== r.partner && r.neighbors.length && inMiddle(c, d.id, k.t0)) say(where, 'who', 'warn', `${nameOf(d.id)} dances it with ${nameOf(mate)}, who isn’t one of their neighbors (their neighbor is ${nameOf(r.neighbors[0].id)}).`);
            else if (nb && nb.n !== wantN && inMiddle(c, d.id, k.t0)) say(where, 'who', 'warn', `${nameOf(d.id)} dances it with ${nameOf(mate)}, their ${['', '1st', '2nd', '3rd'][nb.n]} neighbor, but the dance means their ${['', '1st', '2nd', '3rd'][wantN]} neighbor.`);
          }
          if (who === 'shadows' && r.shadow && mate !== r.shadow && inMiddle(c, d.id, k.t0)) say(where, 'who', 'info', `${nameOf(d.id)} dances it with ${nameOf(mate)}, but their shadow in the rest of the dance is ${nameOf(r.shadow)}.`);
        }
      }
      // Possible to dance: no running (over 1.8 m a beat, about 3.5 m a second at 120 beats a minute), no spinning faster
      // than a turn and a half a beat, no jumps from one place to another, each for at least a quarter of a beat.
      for (const d of c.dancers) {
        let fast = 0, spin = 0;
        for (let t = k.t0; t < k.t1 - 1e-9; t += 0.125) {
          const a = poseAt(c, d.id, t), b = poseAt(c, d.id, Math.min(k.t1, t + 0.125)), dt = Math.min(0.125, k.t1 - t);
          const v = dist(a, b) / dt, w = a.a == null || b.a == null ? 0 : Math.abs(wrap(b.a - a.a)) / dt / TAU;
          fast = v > 1.8 ? fast + dt : 0; spin = w > 1.5 ? spin + dt : 0;
          if (fast >= 0.25) { say(where, 'fast', inMiddle(c, d.id, t) ? 'warn' : 'info', `${nameOf(d.id)} would have to run to get there in time, at beat ${beatIn(c, k, t)}.`); break; }
          if (spin >= 0.25) { say(where, 'spin', inMiddle(c, d.id, t) ? 'warn' : 'info', `${nameOf(d.id)} would have to spin ${w.toFixed(1)} turns a beat, faster than anyone can, at beat ${beatIn(c, k, t)}.`); break; }
        }
        const s0 = c.segs[d.id][i], s1 = c.segs[d.id][i + 1];
        if (s0 && s1) { const e = s0.f(1), b = s1.f(0); if (dist(e, b) > 0.2) say(where, 'jump', 'warn', `${nameOf(d.id)} would have to jump ${dist(e, b).toFixed(1)} m as the move ends.`); }
      }
    }
    return out;
  }
