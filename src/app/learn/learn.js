// The dozen moves a new contra dancer meets in a first evening.
const FIRST_MOVES = ['Long lines', 'Circle', 'Star', 'Balance', 'Swing', 'Do-si-do', 'Allemande', 'Robins chain', 'Right and left through', 'Promenade across', 'Down the hall', 'Petronella', 'Hey for four'];
// The Learn page (Watch · Edit · Call · Learn): every move, danced on a floor of its own, with its lesson beside it and the
// step you're on lit up. You choose who you are: the lesson, the "You" on the floor and the small print all follow.
const learn = (() => {
  const me = { label: '', def: null, m: null, beats: 8, role: recall('contra.learn.role') === 'R' ? 'R' : 'L', part: true, id: '', pv: null, t: 0, playing: true, them: '', at: -1, fine: -1 };
  const num = d => +d.id.split('.')[1].replace(/\D/g, ''), roleOf = d => (d.role === 'lark' ? 'L' : 'R');
  const active = (who, d) => { const r = roleOf(d), n = num(d);
    return who === 'larks' ? r === 'L' : who === 'robins' ? r === 'R' : who === 'ones' ? n === 1 : who === 'twos' ? n === 2 : who === 'threes' ? n === 3 : who === 'heads' ? n % 2 === 1 : who === 'sides' ? n % 2 === 0
      : who === 'firstCorners' ? (r === 'L') === (n === 1) : who === 'secondCorners' ? (r === 'L') === (n === 2) : true; };
  const whoIs = () => (LESSONS[me.label].by === 'active' ? me.m.who || LESSONS[me.label].who : ''), byRole = who => who === 'larks' || who === 'robins';
  const THEM = { partners: 'your partner', neighbors: 'your neighbor', shadows: 'your shadow', larks: 'the other lark', robins: 'the other robin', ones: 'your partner', twos: 'your partner', threes: 'your partner', heads: 'your partner', sides: 'your partner' };
  // One step, or the tip or the ending, for whoever you are.
  const say = text => {
    const L = me.m.side === 'L', spin = me.def.side && SIDES[me.def.side].spin[L ? 0 : 1];
    return roleWords(text.replace(/\{S\}/g, L ? 'left' : 'right').replace(/\{O\}/g, L ? 'right' : 'left').replace(/\{T\}/g, spin > 0 ? 'counter-clockwise' : 'clockwise').replace(/\{U\}/g, spin > 0 ? 'clockwise' : 'counter-clockwise')
      .replace(/\{them\}/g, /orner/.test(me.m.who || '') ? 'your corner' : THEM[me.m.who] || (/^n\d/.test(me.m.who || '') ? 'your next neighbor' : 'the one beside you'))).replace(/^./, c => c.toUpperCase());
  };
  const usual = () => usualFor(me.def, { ...me.def.d });
  // The lesson's steps as they are for this dancer, on this preview's beats.
  function steps() {
    const L = LESSONS[me.label], a = L.by === 'active' ? active(whoIs(), me.pv.c.dancers.find(d => d.id === me.id)) : me.role === 'L', k = me.pv.beats / usual();
    const list = L.s.map(q => ({ from: Math.min(me.pv.beats, (q[0] - 1) * k), text: say(q.length > 2 ? (a ? q[1] : q[2]) : q[1]) }));
    list.forEach((q, i) => { q.to = i + 1 < list.length ? list[i + 1].from : me.pv.beats; }); return list;
  }
  function list() {
    const q = $('learnSearch').value.trim().toLowerCase(), box = $('learnList'); box.innerHTML = '';
    const hit = d => !q || roleWords(d.label).toLowerCase().includes(q) || d.label.toLowerCase().includes(q) || (d.re && d.re.test(q));
    const group = (name, defs) => { const on = defs.filter(hit); if (!on.length) return;
      const h = document.createElement('h3'); h.textContent = name; box.append(h);
      for (const d of on) { const b = document.createElement('button'); b.type = 'button'; b.className = `lmove cat${d.cat}`; b.dataset.move = d.label; b.innerHTML = signOf(d, { ...d.d }).svg; const t = document.createElement('span'); t.textContent = roleWords(d.label); b.append(t); b.onclick = () => open(d.label); box.append(b); } };
    if (!q) group('Start with these', FIRST_MOVES.map(l => POOL.find(d => d.label === l)));
    for (const c of CATEGORIES) group(c.name, POOL.filter(d => d.cat === c.id && d.fig && !d.made).sort((a, b) => a.label.localeCompare(b.label)));
    if (!box.children.length) { const e = document.createElement('p'); e.className = 'hint'; e.textContent = 'No move by that name yet.'; box.append(e); }
    mark();
  }
  const mark = () => { for (const b of $('learnList').querySelectorAll('.lmove')) b.setAttribute('aria-current', String(b.dataset.move === me.label)); };
  const seg = (label, items, on, pick) => { const w = document.createElement('div'); w.className = 'lopt'; const n = document.createElement('span'); n.textContent = label; const g = document.createElement('span'); g.className = 'seg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
    for (const [v, t] of items) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', String(v === on)); b.onclick = () => pick(v); g.append(b); } w.append(n, g); return w; };
  const menu = (label, items, on, pick) => { const w = document.createElement('label'); w.className = 'lopt'; const n = document.createElement('span'); n.textContent = label; const g = document.createElement('select');
    for (const [v, t] of items) g.append(new Option(t, v, false, v === on)); g.onchange = () => pick(g.value); w.append(n, g); return w; };
  function render() {
    const { def, m } = me, who = whoIs();
    me.beats = usualFor(def, m); me.pv = previewOf(def, m, me.beats);
    // Who you are: your role, and (when a move is for one couple, or two of the four) whether you're one of them.
    const mine = me.pv.c.dancers.filter(d => roleOf(d) === me.role), choose = who && !byRole(who);
    const d = mine.find(q => !choose || active(who, q) === me.part) || mine[0]; me.id = d.id;
    // (The one it's danced with, tagged on the floor.)
    const rel = Contra.relations(me.pv.c, d.id, me.pv.t0 + 0.1);
    me.them = !rel ? '' : m.who === 'partners' ? rel.partner : m.who === 'neighbors' && rel.neighbors[0] ? rel.neighbors[0].id : '';
    const R = roleSet();
    $('learnTitle').textContent = roleWords(def.label); $('learnSign').innerHTML = signOf(def, m).svg; $('learnHead').className = `lhead cat${def.cat}`;
    $('learnSay').textContent = `${sayMove(def, m)} · ${me.beats} beats${def.ecd ? ' · English country dance' : def.square ? ' · squares' : ''}`;
    $('learnDesc').textContent = roleWords(DESCRIPTIONS[def.label] || '');
    const o = $('learnOpts'); o.innerHTML = '';
    o.append(seg('You are', [['L', R[2]], ['R', R[3]]], me.role, v => { me.role = v; store('contra.learn.role', v); render(); }));
    if (choose) { const N = { ones: ['The ones', 'The twos'], twos: ['The twos', 'The ones'], heads: ['A head', 'A side'], sides: ['A side', 'A head'] }[who] || ['A corner named', 'One of the others']; if (me.pv.c.couples.length > 2 && /^(ones|twos)$/.test(who)) N[1] = 'Another couple';
      o.append(seg('In', [[true, N[0]], [false, N[1]]], me.part, v => { me.part = v; render(); })); }
    const set = v => { me.m = { ...me.m, ...v }; me.t = 0; render(); };
    if (def.who && def.who.length > 1) { const some = def.who === PAIR ? ['partners', 'neighbors'] : def.who; if (!some.includes(m.who)) some.push(m.who); o.append(menu(def.whoLabel || 'Danced by', some.map(w => [w, roleWords(w === 'custom' ? 'custom' : WHO_LABEL[w] || w)]), m.who, v => set({ who: v }))); }
    if (def.side && m.side) o.append(seg(def.side === 'hand' || def.side === 'hands' ? 'Hand' : def.side === 'pass' || def.side === 'shoulder' ? 'Shoulder' : 'Way', ['L', 'R'].map((v, i) => [v, SIDES[def.side].labels[i].replace(/ (hands?|shoulder)$/, '')]), m.side, v => set({ side: v })));
    if (def.amount) o.append(menu('How far', AMOUNTS[def.amount].map(a => [String(a[0]), a[1]]), String(m.amt), v => set({ amt: +v })));
    const ol = $('learnSteps'); ol.innerHTML = '';
    me.steps = steps();
    const w = x => Math.round(x) + 1;
    me.steps.forEach((q, i) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('small'), t = document.createElement('span'); b.type = 'button';
      const a = Math.min(w(q.from), me.pv.beats), z = Math.max(a, w(q.to) - 1); n.textContent = a === z ? `Beat ${a}` : `Beats ${a}–${z}`; t.textContent = q.text; b.append(n, t); b.onclick = () => { me.t = q.from; play(false); }; li.append(b); ol.append(li); });
    $('learnEnd').textContent = say(LESSONS[def.label].end); $('learnTip').textContent = say(LESSONS[def.label].tip);
    const desc = Contra.describe(me.pv.c, me.id, me.pv.t0 + 0.05), how = desc && desc.how;
    $('learnHowBox').hidden = !how; $('learnHow').textContent = roleWords(how || '');
    const k = me.pv.c.calls.findIndex(q => q.t0 >= me.pv.t0 - 1e-9), fl = $('learnFine'); fl.innerHTML = '';
    for (const st of Contra.moveSteps(me.pv.c, me.id, k, { key: 'learn' + roleSet()[0], name: id => { const q = me.pv.c.dancers.find(z => z.id === id); return roleWords(`${q.role} ${num(q)}`); } })) {
      const li = document.createElement('li'), a = document.createElement('small'); a.textContent = `Beat ${(Math.round((st.t0 - me.pv.t0) * 2) / 2 + 1).toString().replace('.5', '½')} `; li.append(a, st.text); fl.append(li); }
    me.at = -1; me.key = [me.label, JSON.stringify(m), $('swingRate').value, roleSet()[0]].join('|');
    $('learnScrub').max = me.pv.beats;
    mark(); play(me.playing); tick(0, 0);
  }
  function open(label, m) {
    const def = POOL.find(d => d.label === label) || POOL.find(d => d.label === 'Swing');
    me.label = def.label; me.def = def; me.m = { ...def.d, ...(m || {}) }; me.part = true; me.t = 0; me.playing = !calm.matches;
    store('contra.learn.move', def.label); document.body.classList.add('at-lesson'); render(); $('learnMain').scrollTop = 0; $('learnLesson').scrollTop = 0; if (STACKED.matches) scrollTo(0, 0);
  }
  function play(on) { me.playing = on; $('learnPlay').textContent = on ? 'Pause' : 'Play'; $('learnPlay').setAttribute('aria-pressed', String(on)); }
  function tick(dt, bps) {
    if (!document.body.classList.contains('mode-learn') || !me.pv) return;
    const n = me.pv.beats;
    if (me.playing) { me.t += dt * bps * +$('learnSpeed').value; if (me.t > n + 1.5) me.t = 0; }   // (a moment to see where it ends, then again)
    const u = Math.min(me.t, n), t = me.pv.t0 + u, cv = $('learnCanvas');
    const tags = [{ id: me.id, text: 'You', color: '#1f6f54', row: 0 }]; if (me.them && me.them !== me.id) tags.push({ id: me.them, text: me.m.who === 'partners' ? 'Partner' : 'Neighbor', color: '#5b6470', row: 0 });
    if (in3D && (three || make()).on) three.draw(me.pv.c, t, { trailFrom: me.pv.t0, trailOf: me.id, focusId: me.id, bounds: me.pv.bounds, tags, hats: $('hats').value });
    else drawFloor(cv, me.pv.c, t, { trailFrom: me.pv.t0, trailOf: me.id, bounds: me.pv.bounds, pad: { l: 0.65, r: 0.65, t: 0.6, b: 0.6 }, hands: true, tags });
    if (document.activeElement !== $('learnScrub') || me.playing) $('learnScrub').value = u;
    $('learnBeat').textContent = `Beat ${Math.min(n, Math.floor(u + 1e-6) + 1)} of ${n}`;
    let at = me.steps.findIndex(q => u >= q.from - 1e-6 && u < q.to - 1e-6); if (at < 0) at = me.steps.length - 1;
    if (at !== me.at) { me.at = at; [...$('learnSteps').children].forEach((li, i) => li.classList.toggle('on', i === at)); }
  }
  const next = by => { const all = [...$('learnList').querySelectorAll('.lmove')].map(b => b.dataset.move).filter((l, i, a) => a.indexOf(l) === i), i = all.indexOf(me.label); if (all.length) open(all[(i + by + all.length) % all.length]); };
  // Into the page: the last move looked at (on a phone, the list first).
  function enter() {
    if (!$('learnList').children.length || me.words !== roleSet()[0]) { me.words = roleSet()[0]; list(); }
    if (!me.pv) { const l = recall('contra.learn.move'); open(LESSONS[l] ? l : 'Swing'); if (PHONE.matches) back(); }
    else if (me.key !== [me.label, JSON.stringify(me.m), $('swingRate').value, roleSet()[0]].join('|')) render();
  }
  const back = () => document.body.classList.remove('at-lesson');
  $('learnSearch').addEventListener('input', list);
  $('learnPlay').onclick = () => { if (!me.playing && me.t >= me.pv.beats) me.t = 0; play(!me.playing); };
  $('learnScrub').oninput = e => { me.t = +e.target.value; play(false); };
  $('learnPrev').onclick = () => next(-1); $('learnNext').onclick = () => next(1);
  $('learnBack').onclick = () => { back(); const b = $('learnList').querySelector('[aria-current="true"]'); if (b) { b.scrollIntoView({ block: 'center' }); b.focus(); } };
  // Tap a dancer on the floor to be them.
  $('learnCanvas').onclick = e => { const cv = $('learnCanvas'), b = cv.getBoundingClientRect(), v = view(cv, me.pv.bounds, { l: 0.65, r: 0.65, t: 0.6, b: 0.6 }), t = me.pv.t0 + Math.min(me.t, me.pv.beats);
    const hit = me.pv.c.dancers.map(d => { const q = Contra.poseAt(me.pv.c, d.id, t); return { d, r: Math.hypot(v.X(q.x) - (e.clientX - b.left), v.Y(q.y) - (e.clientY - b.top)) }; }).sort((x, y) => x.r - y.r)[0];
    if (hit && hit.r < 44) be(hit.d); };
  function be(d) { me.role = roleOf(d); store('contra.learn.role', me.role); const w = whoIs(); if (w && !byRole(w)) me.part = active(w, d); render(); }
  // In 3D: made the first time a lesson is looked at that way.
  let three = null, in3D = false;
  const show3D = on => { in3D = on; if (three) three.show(on); };
  const make = () => { three = make3D($('learnFloor'), { stage: false, roles: true, keep: 'contra.view3d.learn', onPick: id => { if (clothes.pick(id)) return; const d = id && me.pv.c.dancers.find(z => z.id === id); if (d) be(d); } }); three.show(true); return three; };
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('mode-learn') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('dialog[open]') || !$('tour').hidden) return;
    if (e.key === ' ') { if (e.target.tagName !== 'BUTTON') { e.preventDefault(); $('learnPlay').click(); } }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); play(false); me.t = Math.max(0, Math.min(me.pv.beats, Math.round(me.t) + (e.key === 'ArrowRight' ? 1 : -1))); }
  });
  return { open: (label, m) => { setMode('learn'); open(label, m); }, enter, tick, me, steps, show3D, view: () => three, redress: () => { if (three) three.redraw(); } };
})();
