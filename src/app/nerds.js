// ---------- Stats for nerds ----------
// Everything the engine knows about the couple being followed (or, with nobody followed, the whole floor), worked out
// from the compiled dance alone: speeds and turning by differencing the dancers' paths (poseAt) a twentieth of a beat
// either side, hands from handsAt, status from the figure's temporary hands-fours, the couples waiting out and the
// puzzled dancers. Seconds come from the tempo in Settings (the playback speed doesn't change them).
const NERD = { open: false, last: 0, cache: null, snap: null };
const G_EARTH = 9.81, NERD_H = 0.05;
const nf = (x, d = 2) => (x == null || !isFinite(x) ? '–' : (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d));
const nerdEsc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
// (The usual tempo, 108 beats a minute, is written once: the value of #tempo in the page.)
function tempoNow() { return +$('tempo').value || +$('tempo').defaultValue; }
const bpsNow = () => tempoNow() / 60;
// Position, velocity, acceleration, jerk, facing and its rates for one dancer at time t (per second, at the tempo).
function kinAt(c, id, t) {
  const h = NERD_H, tc = Math.max(2 * h, Math.min(c.total - 2 * h, t)), P = [-2, -1, 0, 1, 2].map(k => Contra.poseAt(c, id, tc + k * h));
  const b = bpsNow(), A = [P[0].a || 0]; for (let i = 1; i < 5; i++) A.push(A[i - 1] + wrapPi((P[i].a || 0) - (P[i - 1].a || 0)));
  const d1 = k => (P[3][k] - P[1][k]) / (2 * h) * b, d2 = k => (P[3][k] - 2 * P[2][k] + P[1][k]) / (h * h) * b * b;
  const d3 = k => (P[4][k] - 2 * P[3][k] + 2 * P[1][k] - P[0][k]) / (2 * h ** 3) * b ** 3;
  const vx = d1('x'), vy = d1('y'), ax = d2('x'), ay = d2('y'), jx = d3('x'), jy = d3('y'), speed = Math.hypot(vx, vy), acc = Math.hypot(ax, ay);
  const w = (A[3] - A[1]) / (2 * h) * b, alpha = (A[3] - 2 * A[2] + A[1]) / (h * h) * b * b;
  // Along the path (speeding up or slowing down) and across it (turning a corner: the "g-force" of a swing).
  const tang = speed > 1e-3 ? (vx * ax + vy * ay) / speed : 0, cent = speed > 1e-3 ? Math.abs(vx * ay - vy * ax) / speed : acc;
  const p = Contra.poseAt(c, id, t);
  return { x: p.x, y: p.y, a: p.a, vx, vy, speed, ax, ay, acc, tang, cent, jerk: Math.hypot(jx, jy), w, alpha, heading: speed > 0.02 ? Math.atan2(vy, vx) : null };
}
const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
const deg = r => (r == null ? null : r * 180 / Math.PI);
// Facing as a compass on the floor: up the hall (toward the band) is north.
const facingWord = a => { if (a == null) return '–'; const d = ((90 - deg(a)) % 360 + 360) % 360; return `${nf(d, 0)}° ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8]}`; };
// The stage of the time through at t (each change of neighbors starts one) and its hands-fours.
function stageAt(c, t) {
  const marks = settingMarks(c), i = Math.max(0, marks.filter(m => m.T <= t + 1e-6).length - 1), m = marks[i], pass = c.passes[m.p];
  return { ...m, i, next: marks[i + 1], groups: (m.s ? pass.stages[m.s - 1] : pass).groups, outs: (m.s ? pass.stages[m.s - 1] : pass).outs };
}
// Whole-dance running totals for one dancer (distance walked, turning), every quarter beat; worked out once.
function nerdTrack(c, id) {
  const key = 'track ' + id; c.nerd = c.nerd || {};
  if (c.nerd[key]) return c.nerd[key];
  const step = 0.25, n = Math.ceil(c.total / step), dist = [0], turn = [0], spd = [0];
  let p = Contra.poseAt(c, id, 0);
  for (let i = 1; i <= n; i++) {
    const q = Contra.poseAt(c, id, Math.min(c.total, i * step)), ds = Math.hypot(q.x - p.x, q.y - p.y);
    dist.push(dist[i - 1] + ds); turn.push(turn[i - 1] + Math.abs(wrapPi((q.a || 0) - (p.a || 0)))); spd.push(ds / step); p = q;
  }
  return (c.nerd[key] = { step, dist, turn, spd });
}
const trackAt = (tr, arr, t) => { const i = Math.max(0, Math.min(arr.length - 1, Math.floor(t / tr.step))); return arr[i]; };
// Graph series for this time through (speed, acceleration, turning, distance to partner), worked out once per pass.
function nerdSeries(c, couple, p) {
  const key = `series ${couple.id} ${p}`; c.nerd = c.nerd || {};
  if (c.nerd[key]) return c.nerd[key];
  const t0 = c.passes[p].t0, t1 = Math.min(c.total, t0 + c.perPass), step = 0.25, rows = [];
  for (let t = t0; t <= t1 + 1e-9; t += step) {
    const L = kinAt(c, couple.lark, t), R = kinAt(c, couple.robin, t);
    rows.push({ t, L, R, gap: Math.hypot(L.x - R.x, L.y - R.y) });
  }
  return (c.nerd[key] = { t0, t1, rows, bps: bpsNow() });
}
function nerdsToggle(on = !NERD.open) {
  NERD.open = on; $('nerds').hidden = !on; $('nerds').parentElement.classList.toggle('nerding', on); $('nerdsBtn').setAttribute('aria-pressed', String(on));
  NERD.last = 0; draw();
}
function nerdsTick(force) {
  if (!NERD.open || !state.c) return;
  const now = performance.now();
  if (!force && state.playing && now - NERD.last < 120) return;
  NERD.last = now;
  try { renderNerds(); } catch (e) { $('nerdNow').textContent = 'Stats for nerds hit a snag: ' + e.message; }
}
// The formation the dance is in when it meets new neighbors (Nicole: some line up Becket but progress improper).
function progressesInText(c) {
  if (!('pfText' in c)) {
    const pf = Contra.progressesIn(c), lines = c.kind === 'longways' || c.kind === 'becket';
    c.pfText = pf ? (/^(improper|indecent|proper|Becket)$/.test(pf) ? `${pf} formation` : pf) + (c.progression && c.progression.firstBad >= 0 ? ' (the progression goes wrong, so this may be off)' : '')
      : lines ? 'not clear (the couples aren’t in a hands-four when new neighbors meet)' : `– (worked out for longways and Becket dances; this is a ${c.kind})`;
  }
  return c.pfText;
}
// The engine's sizes (Contra's DEFAULTS), said so a person can picture them (Nicole: "are all the numbers meters?"): the
// setting's name, what it is, and what its number means: m (a length in metres), share (0 to 1), rad (an angle) or beats.
const PHYSICS = [
  ['How the set stands', [['partnerGap', 'Across the set, partner to partner', 'm'], ['neighborGap', 'Along the line, one dancer to the next', 'm'], ['lineSpacing', 'Between the middles of two lines', 'm'],
    ['squareRadius', 'Middle of a square to each couple', 'm'], ['squareGap', 'Between back-to-back squares', 'm'], ['bodyGap', 'Closest two dancers’ middles ever come', 'm']]],
  ['How far apart, move by move', [['handHold', 'Holding hands at arm’s length', 'm'], ['ringGap', 'Next to each other in a circle', 'm'], ['starRadius', 'Middle of a star to each dancer', 'm'], ['allemandeGap', 'In an allemande', 'm'],
    ['shoulderGap', 'In a shoulder round', 'm'], ['dosidoGap', 'Back to back in a do-si-do', 'm'], ['swingRadius', 'Middle of a swing to each dancer', 'm'], ['coupleTuck', 'Middle of a courtesy turn to each dancer', 'm'],
    ['gnatClose', 'Box the gnat, at its closest', 'm'], ['gnatReach', 'Box the gnat, at the end', 'm'], ['twirlLarkRadius', 'California twirl: how wide the lark walks round', 'm'], ['twirlRobinRadius', 'California twirl: how wide the robin turns', 'm']]],
  ['How far a step goes', [['linesStep', 'Forward in long lines, each side', 'm'], ['balanceStep', 'A balance', 'm'], ['passOffset', 'Stepping aside to pass someone', 'm'], ['gnatArchTuck', 'Drawing in under a box the gnat’s arch', 'm'], ['hallWalk', 'Down the hall, in one go', 'm']]],
  ['How they dance', [['swingBeatsPerTurn', 'One turn of a swing', 'beats'], ['allemandeLook', 'Most they turn away from each other in an allemande', 'rad'], ['experience', 'Dancers’ experience', 'share'], ['flow', 'Flow from move to move', 'share'],
    ['flowCarry', 'Pace kept through the join of two moves', 'share']]],
];
const inUnits = (v, unit) => {
  if (typeof v !== 'number') return nerdEsc(v);
  if (unit === 'm') { const inches = Math.round(v / 0.0254), ft = Math.floor(inches / 12); return `${v < 1 ? `${Math.round(v * 100)} cm` : `${+v.toFixed(2)} m`} <span class="nmute">(${[ft ? `${ft} ft` : '', inches % 12 || !ft ? `${inches % 12} in` : ''].filter(Boolean).join(' ')})</span>`; }
  return unit === 'share' ? `${Math.round(v * 100)}%` : unit === 'rad' ? `${Math.round(v * 180 / Math.PI)}°` : unit === 'beats' ? `${v} beats` : String(+v.toFixed(3));
};
function physicsHtml(P) {
  const named = new Set(PHYSICS.flatMap(([, list]) => list.map(q => q[0]))), rest = Object.keys(P).filter(k => !named.has(k)).map(k => [k, k, '']);
  return `<p class="nabout">Real distances, as if you measured the floor from above; a dancer counts from the middle of their body. (In Copy JSON they’re all in metres, angles in radians, and percentages from 0 to 1.)</p>`
    + [...PHYSICS, ...(rest.length ? [['Others', rest]] : [])].map(([title, list]) => `<div class="nlab">${title}</div><div class="nkv">${list.filter(([k]) => k in P).map(([k, says, unit]) => `<span title="${k}">${roleWords(says)}</span><span>${inUnits(P[k], unit)}</span>`).join('')}</div>`).join('');
}
function renderNerds() {
  const c = state.c, t = state.t, b = bpsNow(), [Lw, Rw, l1, r1] = roleSet();
  const p = passAt(t), k = c.calls.length ? c.calls[Contra.callIndexAt ? Contra.callIndexAt(c, Math.min(t, c.total - 1e-6)) : 0] : null;
  const st = stageAt(c, t), couple = state.highlight ? c.couples.find(q => q.id === state.highlight) : null;
  const beatIn = k ? t - k.t0 : 0, frac = k && k.t1 > k.t0 ? beatIn / (k.t1 - k.t0) : 0;
  const passBeat = t - c.passes[p].t0, bar = Math.floor(passBeat / 2) + 1;
  const hands = Contra.handsAt(c, t), snap = { t, beat: passBeat, pass: p + 1, tempo: b * 60 };
  $('nerdWho').textContent = couple ? `couple ${couple.num}${new Set(c.dancers.map(d => d.line)).size > 1 ? `, line ${couple.line + 1}` : ''}` : 'whole floor';
  // Now: where we are in the dance and the figure.
  const nextK = k ? c.calls.find(q => q.t0 >= k.t1 - 1e-9 && q.t1 > q.t0) : null;
  const two = txt => `<span class="two" title="${nerdEsc(txt)}">${nerdEsc(txt)}</span>`;   // (room for two lines, whether it needs them or not)
  $('nerdNow').innerHTML = `<div class="nkv fix">
    <span>time</span><span>beat ${nf(t, 2)} of ${c.total} · ${nf(t / b, 1)} s</span>
    <span>where</span><span>time ${p + 1} of ${c.passes.length} · ${nerdEsc(k ? k.part : '–')}</span>
    <span>· this time</span><span>beat ${nf(passBeat + 1, 2)} of ${c.perPass}</span>
    <span>· bar</span><span>${bar} of ${c.perPass / 2}</span>
    <span class="two">figure</span>${two(k ? roleWords(k.text) : '–')}
    <span class="two">next</span>${two(nextK ? roleWords(nextK.text) : 'end of the dance')}
    <span class="ph2">engine name</span><span class="ph2">${nerdEsc(k ? `${k.fig || 'unread'}${k.who ? ` · ${k.who}` : ''} · ${k.beats} beats` : '–')}</span></div>
    <div class="bar" title="How far through this figure"><i style="width:${nf(Math.min(1, frac) * 100, 1)}%"></i></div>`;
  snap.figure = k && { text: k.text, fig: k.fig, who: k.who, beats: k.beats, t0: k.t0, t1: k.t1, u: frac };
  const homeOf = id => st.groups.find(g => g.members.some(m => { const q = c.couples.find(x => x.id === m); return q && (q.lark === id || q.robin === id); }));
  const coupleOfId = id => c.couples.find(q => q.lark === id || q.robin === id);
  const nameOf = id => { const q = coupleOfId(id); return `${id.endsWith('L') ? l1 : r1} ${q ? q.num : '?'}`; };
  const puzzledNow = id => c.puzzled.filter(q => q.id === id && t >= q.t0 && t <= q.t1).map(q => q.why);
  // Status of one dancer: a line for each kind of thing, always there and always in the same place, with "–" when there's
  // nothing to say. [text, colour]; `all` is the same in full sentences, for Copy JSON.
  const statusOf = (id, kn) => {
    const cp = coupleOfId(id), out = { dancing: ['nobody just now', 'none'], role: ['–', 'none'], L: ['free', 'none'], R: ['free', 'none'], far: ['no', 'none'], moving: ['yes', ''], next: ['–', 'none'], trouble: ['none', 'none'], all: [] };
    const waiting = st.outs.some(o => o.couple === cp.id), going = kn.speed > 0.05;
    const four = k && k.fours ? k.fours.find(f => f.includes(id)) : null, home = homeOf(id);
    const homeIds = home ? home.members.flatMap(m => { const q = c.couples.find(x => x.id === m); return q ? [q.lark, q.robin] : []; }) : [];
    if (waiting) {
      const end = (Contra.poseAt(c, cp.lark, t).y + Contra.poseAt(c, cp.robin, t).y) / 2 > (c.bounds.minY + c.bounds.maxY) / 2 ? 'top' : 'bottom';
      out.dancing = [`waiting out at the ${end}`, 'out']; out.all.push(out.dancing[0]);
      if (going) { out.moving = ['to a new place', 'out']; out.all.push('on the move: crossing over or stepping in'); }
    } else if (four) {
      const others = [...new Set(four.filter(x => x !== id).map(x => coupleOfId(x)).filter(q => q && q.id !== cp.id).map(q => q.num))];
      const same = homeIds.length && four.length === homeIds.length && four.every(x => homeIds.includes(x)), them = `couple${others.length > 1 ? 's' : ''} ${others.join(', ')}`;
      out.dancing = [!others.length ? 'partner only' : same ? `${them} (own hands-four)` : `${them} (visiting)`, same ? 'good' : ''];
      out.all.push(same ? `in their hands-four${others.length ? ` with ${them}` : ''}` : others.length ? `visiting: dancing with ${them}` : 'on their own with their partner');
    }
    const role = home && !waiting ? (home.ones === cp.id ? 'ones' : home.twos === cp.id ? 'twos' : null) : null;
    if (role) { out.role = [role, '']; out.all.push(`dancing as ${role}`); }
    const why = puzzledNow(id).filter((w, i, a) => a.indexOf(w) === i);
    if (why.length) out.trouble = [why.map(w => ({ bump: 'bump!', lost: 'lost', unread: 'unread figure' })[w]).join(', '), 'warn'];
    for (const w of why) out.all.push({ bump: 'bump! too close to someone', lost: 'lost: not where the progression needs them', unread: 'puzzled: a figure the engine can’t read' }[w]);
    if (st.next && t > st.next.T - st.next.w) { out.next = ['next neighbors', '']; out.all.push('looking for their next neighbors (the dancer’s intuition)'); }
    const hs = hands[id];
    for (const h of ['L', 'R']) if (hs && hs[h] && hs[h].held) {
      const whose = hs[h].with && c.dancers.some(d => d.id === hs[h].with) ? nameOf(hs[h].with) : null, far = hs[h].stretch > 0.02 ? nf(hs[h].stretch * 100, 0) : null;
      if (hs[h].five) { out[h] = ['high five!', 'good']; out.all.push(`high five with ${whose}`); continue; }
      out[h] = [whose || 'in the middle', '']; if (far) out.far = [`${out.far[1] ? '' : out.far[0] + ', '}${h} ${far} cm`, '']; out.all.push(`${h === 'L' ? 'left' : 'right'} hand ${whose ? `with ${whose}` : 'in the middle'}${far ? ` · arm stretched ${far} cm` : ''}`);
    }
    if (kn.speed < 0.03 && Math.abs(kn.w) < 0.05) { out.moving = ['no', 'none']; out.all.push('standing still'); }
    return out;
  };
  if (couple) {
    const ids = [couple.lark, couple.robin], K = ids.map(id => kinAt(c, id, t));
const now = ids.map((id, i) => statusOf(id, K[i])), line = (label, key, cls = '') => `<span class="${cls}">${label}</span>${now.map(q => `<span class="${cls} ${q[key][1]}" title="${nerdEsc(q[key][0])}">${nerdEsc(q[key][0])}</span>`).join('')}`;
    $('nerdStatus').innerHTML = `<div class="nlab">Status</div><div class="ngrid fix">
      <span class="h">right now</span><span class="h hl">${l1} ${couple.num}</span><span class="h hr">${r1} ${couple.num}</span>
      ${line('dancing with', 'dancing', 'two')}
      ${line('dancing as', 'role')}
      ${line('left hand', 'L')}
      ${line('right hand', 'R')}
      ${line('arm stretched', 'far')}
      ${line('moving', 'moving')}
      ${line('looking for', 'next')}
      ${line('trouble', 'trouble')}</div>`;
    const row = (label, f, unit = '') => `<span>${label}</span>${K.map(q => `<span>${f(q)}${unit}</span>`).join('')}`;
    const near = ids.map(id => { let best = null; for (const d of c.dancers) if (d.id !== id) { const q = Contra.poseAt(c, d.id, t), me = Contra.poseAt(c, id, t), dd = Math.hypot(q.x - me.x, q.y - me.y); if (!best || dd < best.d) best = { id: d.id, d: dd }; } return best; });
    const gap = Math.hypot(K[0].x - K[1].x, K[0].y - K[1].y), sep = '<span class="sp"></span><span class="sp"></span><span class="sp"></span>';
    NERD.kinMode = 'couple';
    $('nerdKin').innerHTML = `<div class="ngrid">
      <span class="h">measure</span><span class="h hl">${l1} ${couple.num}</span><span class="h hr">${r1} ${couple.num}</span>
      ${row('position x, y (m)', q => `${nf(q.x)}, ${nf(q.y)}`)}
      ${row('facing', q => facingWord(q.a))}
      ${row('heading', q => (q.heading == null ? '–' : facingWord(q.heading)))}${sep}
      ${row('speed (m/s)', q => nf(q.speed))}
      ${row('speed (m/beat)', q => nf(q.speed / b))}
      ${row('velocity vx, vy', q => `${nf(q.vx)}, ${nf(q.vy)}`)}${sep}
      ${row('acceleration (m/s²)', q => nf(q.acc))}
      ${row('· along the path', q => nf(q.tang))}
      ${row('· sideways (turning)', q => `${nf(q.cent)} (${nf(q.cent / G_EARTH, 2)} g)`)}
      ${row('jerk (m/s³)', q => nf(q.jerk, 1))}${sep}
      ${row('spin (°/s)', q => nf(deg(q.w), 0))}
      ${row('spin (turns/min)', q => nf(q.w / (2 * Math.PI) * 60, 1))}
      ${row('spin accel. (°/s²)', q => nf(deg(q.alpha), 0))}${sep}
      <span>partners apart</span><span class="both">${nf(gap)} m</span><span hidden></span>
      ${row('nearest dancer', (q, i) => '')}
    </div>`;
    // (The nearest-dancer row is filled per dancer.)
    const cells = $('nerdKin').querySelectorAll('.ngrid > span'), lastRow = [...cells].slice(-2);
    lastRow.forEach((el, i) => { el.textContent = near[i] ? `${nameOf(near[i].id)} · ${nf(near[i].d)} m` : '–'; });
    snap.couple = { num: couple.num, line: couple.line, dancers: ids.map((id, i) => ({ id, ...Object.fromEntries(Object.entries(K[i]).map(([kk, v]) => [kk, typeof v === 'number' ? +v.toFixed(4) : v])), status: now[i].all, nearest: near[i] })) };
    drawNerdGraph(c, couple, p, t);
    // Fun with numbers: the whole dance so far.
    const tr = ids.map(id => nerdTrack(c, id)), sofar = (tri, arr) => trackAt(tri, arr, t);
    const walked = tr.map(x => sofar(x, x.dist)), turns = tr.map(x => sofar(x, x.turn) / (2 * Math.PI));
    const peak = tr.map(x => { const n = Math.max(1, Math.floor(t / x.step)); let m = 0, at = 0; for (let i = 1; i <= n && i < x.spd.length; i++) if (x.spd[i] > m) { m = x.spd[i]; at = i * x.step; } return { v: m * b, at }; });
    const ser = nerdSeries(c, couple, p), gs = ser.rows.filter(r => r.t <= t + 1e-9).flatMap(r => [r.L.cent, r.R.cent]), peakG = gs.length ? Math.max(...gs) / G_EARTH : 0;
    const met = new Set(); for (let pp = 0; pp <= p; pp++) for (const stg of [c.passes[pp], ...(c.passes[pp].stages || [])]) { if (stg.t0 > t) continue; for (const g of stg.groups) if (g.members.includes(couple.id)) g.members.forEach(m => m !== couple.id && met.add(m)); }
    const handsWith = new Set(); for (const call of c.calls) { if (call.t0 > t) break; for (const h of call.holds || []) if (h.t0 <= t && h.b != null) { if (ids.includes(h.a)) handsWith.add(h.b); if (ids.includes(h.b)) handsWith.add(h.a); } }
    ids.forEach(id => handsWith.delete(id));
    $('nerdFun').innerHTML = `<div class="nlab">So far this dance</div><div class="nfun">
      <div><b>${nf(walked[0], 1)} m · ${nf(walked[1], 1)} m</b><span>walked by the ${l1.toLowerCase()} · ${r1.toLowerCase()} (≈ ${nf((walked[0] + walked[1]) / 2 / 2, 0)} hands-fours’ worth)</span></div>
      <div><b>${nf(turns[0], 1)} · ${nf(turns[1], 1)} turns</b><span>spun round so far (the dizziness meter)</span></div>
      <div><b>${nf(Math.max(peak[0].v, peak[1].v), 2)} m/s</b><span>top speed so far (beat ${nf((peak[0].v >= peak[1].v ? peak[0] : peak[1]).at, 1)})</span></div>
      <div><b>${nf(peakG, 2)} g</b><span>peak sideways pull this time through (swings, mostly)</span></div>
      <div><b>${met.size} ${met.size === 1 ? 'couple' : 'couples'}</b><span>met as neighbors so far</span></div>
      <div><b>${handsWith.size} ${handsWith.size === 1 ? 'dancer' : 'dancers'}</b><span>held hands with so far</span></div></div>`;
    snap.sofar = { walked, turns, topSpeed: peak, peakG, neighborsMet: met.size, handsWith: [...handsWith] };
  } else {
    // The whole floor: tiles of what's happening now, every dancer's speed as a strip of bars (in the order they stand
    // in the set; click one to follow that couple), running totals, and graphs of the time through.
    const all = c.dancers.map(d => ({ id: d.id, k: kinAt(c, d.id, t) })), moving = all.filter(q => q.k.speed > 0.05);
    const fast = all.reduce((a, q) => (q.k.speed > a.k.speed ? q : a), all[0]);
    let close = null; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const d = Math.hypot(all[i].k.x - all[j].k.x, all[i].k.y - all[j].k.y); if (!close || d < close.d) close = { a: all[i].id, b: all[j].id, d }; }
    const holding = all.filter(q => hands[q.id] && (hands[q.id].L.held || hands[q.id].R.held)).length, puzzled = all.filter(q => puzzledNow(q.id).length).length;
    const spin = all.reduce((a, q) => (Math.abs(q.k.w) > Math.abs(a.k.w) ? q : a), all[0]);
    const avg = all.reduce((s, q) => s + q.k.speed, 0) / all.length;
    const tile = (big, label, sub = '', cls = '') => `<div class="${cls}"><b>${big}</b><span>${label}</span>${sub ? `<em>${sub}</em>` : ''}</div>`;
    $('nerdStatus').innerHTML = `<div class="nlab">Everyone right now</div><div class="ntiles">
      ${tile(`${moving.length}<small>/${all.length}</small>`, 'dancers moving', `<i class="meter"><i style="width:${nf(moving.length / all.length * 100, 0)}%"></i></i>`)}
      ${tile(nf(avg), 'average speed (m/s)')}
      ${tile(nf(fast.k.speed), 'fastest (m/s)', nerdEsc(nameOf(fast.id)))}
      ${tile(nf(Math.abs(deg(spin.k.w)), 0), 'fastest spin (°/s)', nerdEsc(nameOf(spin.id)))}
      ${tile(close ? nf(close.d) : '–', 'closest two (m)', close ? nerdEsc(`${nameOf(close.a)} & ${nameOf(close.b)}`) : '', close && close.d < 0.45 ? 'warn' : '')}
      ${tile(holding, 'holding hands')}
      ${tile(k && k.fours ? k.fours.length : '–', 'hands-fours', 'in this figure')}
      ${tile(st.outs.length, 'couples out', 'waiting at the ends')}
      ${tile(puzzled, 'puzzled', puzzled ? 'see the “?” marks' : 'nobody', puzzled ? 'warn' : 'good')}</div>`;
    if (NERD.kinMode !== 'floor') {
      NERD.kinMode = 'floor';
      $('nerdKin').innerHTML = `<div class="nlab">Every dancer’s speed right now</div><canvas id="nerdStrip" aria-label="Each dancer's speed, couple by couple, in the order they stand in the set"></canvas>
        <div class="nkey"><div class="sws"><span><i style="background:#8fb3ff"></i>${nerdEsc(l1)}s</span><span><i style="background:#ff9a80"></i>${nerdEsc(r1)}s</span><span><i style="background:#ffd27a"></i>puzzled</span></div>
        <p>One pair of bars for each couple, from the top of the set to the bottom${new Set(c.dancers.map(d => d.line)).size > 1 ? ', a line at a time' : ''}; the taller the bar, the faster they’re going. Couples waiting out are faint.</p></div>
        <div class="ntip">Click a couple here, or a dancer on the floor, to follow them: you’ll get their speed, acceleration, spin, hands, status and graphs.</div>`;
      $('nerdStrip').onclick = e => {
        const r = e.target.getBoundingClientRect(), x = e.clientX - r.left, hit = (NERD.strip || []).find(h => x >= h.x0 && x <= h.x1);
        if (hit) { state.highlight = hit.couple; state.panY = null; showJourney(); draw(); }
      };
    }
    drawNerdStrip(c, t, all, st);
    // Running totals for the whole floor (distance walked worked out once per dance).
    if (!c.nerd || !c.nerd.floorWalk) { c.nerd = c.nerd || {}; c.nerd.floorWalk = c.dancers.map(d => nerdTrack(c, d.id)); }
    const walked = c.nerd.floorWalk.reduce((s, tr) => s + trackAt(tr, tr.dist, t), 0), turned = c.nerd.floorWalk.reduce((s, tr) => s + trackAt(tr, tr.turn, t), 0) / (2 * Math.PI);
    const bumps = c.puzzled.filter(q => q.why === 'bump' && q.t0 <= t).length / 2, changes = settingMarks(c).filter(m => m.T <= t + 1e-6).length - 1;
    $('nerdFun').innerHTML = `<div class="nlab">So far this dance, everyone together</div><div class="nfun">
      <div><b>${walked >= 1000 ? `${nf(walked / 1000, 2)} km` : `${nf(walked, 0)} m`}</b><span>walked by the whole floor (≈ ${nf(walked / 1609.34, 2)} miles)</span></div>
      <div><b>${nf(turned, 0)} turns</b><span>spun round by everyone added up</span></div>
      <div><b>${Math.max(0, changes)}</b><span>times the neighbors have changed</span></div>
      <div><b>${Math.round(bumps)}</b><span>${Math.round(bumps) === 1 ? 'bump' : 'bumps'} between dancers so far</span></div></div>`;
    drawNerdGraph(c, null, p, t);
    snap.floor = { moving: moving.length, dancers: all.length, averageSpeed: avg, fastest: fast && { id: fast.id, speed: fast.k.speed }, fastestSpin: { id: spin.id, w: spin.k.w }, closest: close, holding, puzzled, sofar: { walked, turned, changes, bumps } };
  }
  // Engine.
  const pr = c.progression, chk = c.passes[p].check, warnBy = {}, puzBy = {};
  for (const w of c.warnings) warnBy[w.level] = (warnBy[w.level] || 0) + 1;
  for (const q of c.puzzled) puzBy[q.why] = (puzBy[q.why] || 0) + 1;
  const flat = c.flatCalls || [], changeAt = (c.changeAfter || []).map(i => flat[i] ? `after “${roleWords(flat[i].text)}”` : i).concat(c.changeAtEnd ? ['at the end of the time through'] : []);
  const L = state.level, xp = Math.round((c.P.experience ?? 1) * 100);
  const segs = couple ? c.segs[couple.lark].length : c.segs[c.dancers[0].id].length;
  const eng = [
    ['formation', `${nerdEsc(state.doc.formation)} (${nerdEsc(c.kind)})`],
    ['progresses in', nerdEsc(progressesInText(c))],
    ['set', `${new Set(c.dancers.map(d => d.line)).size} line(s) · ${c.couples.length} couples · ${c.dancers.length} dancers`],
    ['times through', `${c.passes.length} × ${c.perPass} beats = ${c.total} beats (${nf(c.total / b / 60, 1)} min at ${nf(b * 60, 0)} bpm)`],
    ['progression', `${state.doc.progression || 1}× · neighbors change ${nerdEsc(changeAt.join(', ') || '–')}`],
    ['moment found by engine', c.rescuedAt != null ? `yes: ${c.rescuedAt < 0 ? 'end of the time through' : nerdEsc(`after “${roleWords(flat[c.rescuedAt].text)}”`)}` : 'no (as written)'],
    ['progression check', chk ? `time ${p + 1}: ${chk.good}/${chk.total} in place${chk.off && chk.off.length ? ` · off: ${nerdEsc(chk.off.slice(0, 6).join(' '))}${chk.off.length > 6 ? '…' : ''}` : ''}` : '–'],
    ['whole dance', pr ? `${pr.firstBad < 0 ? 'progresses every time' : `breaks in time ${pr.firstBad + 1}`} (${pr.good}/${pr.total})` : '–'],
    ['ratings', state.ratings ? (state.ratings.sure ? '' : 'rough guess: ') + RATINGS.map(([kk, name]) => `${name} ${state.ratings[kk].stars}★ (${nf(state.ratings[kk].score, 2)})`).join(' · ') : state.ratings === null ? 'can’t rate' : 'working them out…'],
    ['rating measures', state.ratings ? nerdEsc(Object.entries(state.ratings.measures).map(([kk, v]) => `${kk} ${+v.toFixed(3)}`).join(' · ')) : '–'],
    ['difficulty', L === undefined ? 'working it out…' : L === null ? 'doesn’t progress even for experts' : `${nerdEsc(L.name)} (${Math.round(L.level * 100)}%)`],
    ['dancer brain', `${xp}% experience`],
    ['stage', `${st.i + 1} of ${settingMarks(c).length} (${st.s ? `change ${st.s} partway through` : 'start of a time through'})`],
    ['this figure', k ? `${k.fours ? k.fours.length : 0} temporary fours · ${(k.holds || []).length} hand-holds${k.flagged ? ' · flagged' : ''}` : '–'],
    ['figures', `${c.calls.length} danced (${flat.length} each time through)`],
    ['path pieces', `${segs} per dancer`],
    ['warnings', Object.entries(warnBy).map(([kk, v]) => `${v} ${kk}`).join(' · ') || 'none'],
    ['puzzled moments', Object.entries(puzBy).map(([kk, v]) => `${v} ${kk}`).join(' · ') || 'none'],
    ['compile', `${nf(state.compileMs, 1)} ms · drawing ${nf(state.fps, 0)} frames/s`],
    ['build', nerdEsc(buildText())],
  ];
  // (These change as the dance plays, so they always have room for two lines.)
  const live = new Set(['progression check', 'stage', 'this figure', 'compile']);
  $('nerdEngine').innerHTML = `<div class="nkv">${eng.map(([a, v]) => `<span>${a}</span><span${live.has(a) ? ' style="min-height:3.3em"' : ''}>${v}</span>`).join('')}</div>`;
  if (NERD.shownP !== c.P) { NERD.shownP = c.P; $('nerdParams').innerHTML = physicsHtml(c.P); }
  snap.build = { ...BUILD }; snap.engine = Object.fromEntries(eng.map(([a, v]) => [a, v.replace(/<[^>]+>/g, '')])); snap.P = c.P;
  NERD.snap = snap;
}
// Every dancer's speed now, as a pair of bars for each couple (lark, robin), in the order the couples stand in the set
// from the top, a line at a time. Remembers where each couple's bars are, for clicking.
function drawNerdStrip(c, t, all, st) {
  const cv = $('nerdStrip'); if (!cv) return;
  const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
  if (!r.width) return;
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const speed = Object.fromEntries(all.map(q => [q.id, q.k.speed])), out = new Set(st.outs.map(o => o.couple));
  const puzzled = new Set(c.puzzled.filter(q => t >= q.t0 && t <= q.t1).map(q => q.id));
  const lines = [...new Set(c.couples.map(q => q.line))].sort((a, b) => a - b);
  const order = lines.map(l => c.couples.filter(q => q.line === l).map(q => ({ q, y: (Contra.poseAt(c, q.lark, t).y + Contra.poseAt(c, q.robin, t).y) / 2 })).sort((a, b) => b.y - a.y).map(x => x.q));
  const n = c.couples.length, gapLine = 10, W = r.width - (lines.length - 1) * gapLine, slot = W / n, bw = Math.max(2, Math.min(9, slot / 2 - 1.5));
  const top = 4, base = r.height - 16, h = base - top, scale = Math.max(1.5, ...all.map(q => q.k.speed));
  g.fillStyle = '#ffffff0a'; g.fillRect(0, top, r.width, h);
  g.font = '10px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'top';
  NERD.strip = [];
  let x = 0;
  order.forEach((list, li) => {
    for (const q of list) {
      const cx = x + slot / 2, faded = out.has(q.id);
      [[q.lark, '#8fb3ff', -1], [q.robin, '#ff9a80', 1]].forEach(([id, col, side]) => {
        const v = speed[id] || 0, bh = Math.max(1.5, v / scale * h);
        g.globalAlpha = faded ? 0.35 : 1; g.fillStyle = puzzled.has(id) ? '#ffd27a' : col;
        g.fillRect(cx + (side < 0 ? -bw - 1 : 1), base - bh, bw, bh);
      });
      g.globalAlpha = 1;
      if (state.highlight === q.id) { g.strokeStyle = '#ffffffc0'; g.lineWidth = 1; g.strokeRect(x + 1.5, top + 0.5, slot - 3, h + 13); }
      g.fillStyle = faded ? '#ffd27a' : '#93a59f';
      if (slot >= 14 || q.num % 2) g.fillText(String(q.num), cx, base + 3);
      NERD.strip.push({ x0: x, x1: x + slot, couple: q.id });
      x += slot;
    }
    x += gapLine;
  });
}
// Four small graphs, stacked, for this time through: speed, acceleration, spin, partners apart (or, for the whole floor,
// the average and top speed). Figure starts are faint ticks, parts are labelled, and now is a bright line.
function drawNerdGraph(c, couple, p, t) {
  const cv = $('nerdGraph'), dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
  if (!r.width) return;
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const LC = '#8fb3ff', RC = '#ff9a80', MINT = '#8fe3c0', W = r.width, padL = 4, padR = 4;
  let series, t0, t1;
  if (couple) {
    const s = nerdSeries(c, couple, p); t0 = s.t0; t1 = s.t1;
    series = [
      ['Speed (metres a second)', s.rows.map(q => [q.t, q.L.speed, q.R.speed]), false],
      ['Acceleration (m/s²)', s.rows.map(q => [q.t, q.L.acc, q.R.acc]), false],
      ['Spin (degrees a second)', s.rows.map(q => [q.t, deg(q.L.w), deg(q.R.w)]), true],
      ['Distance between partners (m)', s.rows.map(q => [q.t, q.gap, null]), false]];
  } else {
    const key = `floor ${p}`; c.nerd = c.nerd || {};
    if (!c.nerd[key]) {
      // Every half beat: average and top speed, average and top spin, how many hold hands, and the closest two.
      const a = c.passes[p].t0, z = Math.min(c.total, a + c.perPass), rows = [], ids = c.dancers.map(d => d.id);
      for (let tt = a; tt <= z + 1e-9; tt += 0.5) {
        const ks = ids.map(id => kinAt(c, id, tt)), sp = ks.map(q => q.speed), w = ks.map(q => Math.abs(deg(q.w))), hs = Contra.handsAt(c, tt);
        let close = Infinity; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) close = Math.min(close, Math.hypot(ks[i].x - ks[j].x, ks[i].y - ks[j].y));
        rows.push({ t: tt, avg: sp.reduce((x, y) => x + y, 0) / sp.length, top: Math.max(...sp), wAvg: w.reduce((x, y) => x + y, 0) / w.length, wTop: Math.max(...w),
          hands: ids.filter(id => hs[id] && (hs[id].L.held || hs[id].R.held)).length, close });
      }
      c.nerd[key] = { a, z, rows };
    }
    const f = c.nerd[key]; t0 = f.a; t1 = f.z;
    series = [['Speed (metres a second)', f.rows.map(q => [q.t, q.avg, q.top]), false],
      ['Spin (degrees a second)', f.rows.map(q => [q.t, q.wAvg, q.wTop]), false],
      ['Dancers holding hands', f.rows.map(q => [q.t, q.hands, null]), false],
      ['Closest two dancers (m)', f.rows.map(q => [q.t, q.close, null]), false]];
  }
  const X = tt => padL + (tt - t0) / Math.max(1e-6, t1 - t0) * (W - padL - padR), n = series.length, H = (r.height - 20) / n;
  g.font = '12px ui-monospace, Menlo, monospace'; g.textBaseline = 'top';
  // Figure starts and part names along the bottom.
  const calls = c.calls.filter(q => q.pass === p && q.t1 > q.t0);
  series.forEach(([name, rows, signed], i) => {
    const top = i * H + 2, h = H - 26, vals = rows.flatMap(q => [q[1], q[2]]).filter(v => v != null && isFinite(v));
    // Scale to the usual range: a jolt where one figure hands over to the next can be ten times anything else.
    const mags = vals.map(Math.abs).sort((a, b) => a - b), top1 = Math.max(1e-6, mags[mags.length - 1] || 0);
    const hi = Math.min(top1, Math.max(1e-6, 1.4 * (mags[Math.floor(0.97 * (mags.length - 1))] || 0))), trimmed = top1 > hi * 1.05;
    const lo = signed ? -hi : 0, Y = v => top + 19 + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * h;
    g.fillStyle = '#ffffff0a'; g.fillRect(padL, top + 19, W - padL - padR, h);
    g.strokeStyle = '#ffffff14'; g.lineWidth = 1;
    for (const q of calls) { g.beginPath(); g.moveTo(X(q.t0) + 0.5, top + 19); g.lineTo(X(q.t0) + 0.5, top + 19 + h); g.stroke(); }
    if (signed) { g.strokeStyle = '#ffffff30'; g.beginPath(); g.moveTo(padL, Y(0)); g.lineTo(W - padR, Y(0)); g.stroke(); }
    const line = (j, col) => { g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); let on = false; for (const q of rows) { if (q[j] == null || !isFinite(q[j])) { on = false; continue; } const x = X(q[0]), y = Y(q[j]); on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; } g.stroke(); };
    if (couple) { line(1, LC); if (rows.some(q => q[2] != null)) line(2, RC); else line(1, MINT); } else { line(1, MINT); line(2, RC); }
    // (The values now are in the tables above; here, the title and the biggest value this time through.)
    g.fillStyle = '#a9b9b4'; g.textAlign = 'left'; g.fillText(`${name} · top ${nf(top1, top1 < 10 ? 2 : 0)}${trimmed ? ' (spikes cut off)' : ''}`, padL, top);
  });
  if (t >= t0 && t <= t1 + 1e-9) { g.strokeStyle = '#ffffffc0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(t), 19); g.lineTo(X(t), r.height - 20); g.stroke(); }
  g.fillStyle = '#93a59f'; g.textAlign = 'center';
  const parts = []; for (const q of calls) if (!parts.some(x => x.part === q.part)) parts.push(q);
  for (const q of parts) g.fillText(q.part, Math.min(W - 12, X(q.t0) + 10), r.height - 14);
  const [, , l1, r1] = roleSet(), sw = (col, txt) => `<span><i style="background:${col}"></i>${nerdEsc(txt)}</span>`;
  const key = (couple
    ? `<div class="sws">${sw(LC, `${l1} ${couple.num}`)}${sw(RC, `${r1} ${couple.num}`)}${sw(MINT, 'how far apart they are (last graph)')}</div>
       <p>Each graph runs from the start of this time through (left) to the end (right). The white line is now; the faint
       lines are where each figure starts, with A1, A2, B1, B2 along the bottom.</p>
       <p>Spin: above the middle line is turning left (anticlockwise); below it is turning right (clockwise, the way a swing goes).</p>`
    : `<div class="sws">${sw(MINT, 'everyone on average')}${sw(RC, 'the fastest one at that moment')}</div>
       <p>Each graph runs from the start of this time through (left) to the end (right). The white line is now; the faint
       lines are where each figure starts, with A1, A2, B1, B2 along the bottom.</p>
       <p>Speed and spin: when the two lines are close, everyone is moving alike; when the pink one jumps above, a few
       dancers are moving much faster than the rest. Holding hands counts the dancers with a hand in someone’s; the
       closest two dips toward zero when dancers pass close (a bump is under about half a metre).</p>`)
    + `<p>If one moment is far bigger than the rest (a sudden jump where one figure hands over to the next), its peak is
       cut off so the rest stays readable; the title says so, and still gives the biggest value.</p>`;
  if (NERD.key !== key) $('nerdKey').innerHTML = NERD.key = key;   // (only when it changes: this runs every update)
}
$('nerdsBtn').onclick = () => nerdsToggle();
$('nerdClose').onclick = () => nerdsToggle(false);
$('nerdCopy').onclick = async () => {
  const btn = $('nerdCopy');
  try { await navigator.clipboard.writeText(JSON.stringify(NERD.snap, null, 2)); btn.textContent = 'Copied'; } catch (e) { btn.textContent = 'Can’t copy here'; }
  setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1500);
};

