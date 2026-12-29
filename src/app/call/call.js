// ---------- Caller view (Ryan): the dance card as a caller reads it while calling ----------
// The dance on a big index card; the line being danced is highlighted and the next call is prompted, lighting up in
// its last few beats, when a caller gives it. Playing, stepping and the speed are the floor's own.
const callerView = (() => {
  let lines = [], last = '', stepsKey = '', noted = null, foot = null, pen = null, writing = false, size = 1;
  const mk = cardPen.mk, panel = $('callerView'), card = () => (onCard.id && cardBox.cardOf(onCard.id)) || null;
  // A change to the card this dance is on (which is made, if it has none yet), kept as it's written.
  // (`own`: the list at the foot of the card is drawing itself again, so it's left alone.)
  let ownFoot = false;
  const save = (fn, own) => { ownFoot = !!own; return cardBox.forFloor().then(c => { fn(c); cardBox.keepSoon(c); ownFoot = !!own; paint(); ownFoot = false; }); };
  // The caller's own notes, from the dance's card in the card box; and what's written on the moves and under them.
  function paint() {
    if (!noted) return;
    const c = card(), says = c && (c.notes || '').trim() || '', box = noted.querySelector('textarea');
    noted.hidden = !says && !writing; noted.querySelector('span').textContent = says; if (box && document.activeElement !== box) { box.value = c && c.notes || ''; grow(box); }
    pen.paint(); lines.forEach(q => { q.text = q.words; }); paintFoot(c); last = ''; update();
  }
  const grow = t => { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 2 + 'px'; };
  function paintFoot(c) {
    if (ownFoot) return;
    if (writing && foot.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;   // (being written in)
    foot.replaceChildren(); c = c || {};
    if (!writing) { for (const t of [c.difficulty && `Difficulty ${'★'.repeat(c.difficulty)}`, c.flow && `Flow ${'★'.repeat(c.flow)}`, cardPen.calledText(c)]) if (t) foot.append(mk('span', '', t)); for (const t of c.tags || []) foot.append(mk('span', 'itag', t)); foot.hidden = !foot.children.length; return; }
    foot.hidden = false;
    for (const [k, name] of [['difficulty', 'Your difficulty'], ['flow', 'Flow']]) { const row = mk('div', 'cvrow'), st = mk('div', 'stars'); st.setAttribute('role', 'group'); st.setAttribute('aria-label', name); cardBox.stars(st, c[k] || 0, v => save(q => { q[k] = v; })); row.append(mk('span', '', name), st); foot.append(row); }
    const lab = mk('label', 'cvrow'), tags = mk('input'); tags.type = 'text'; tags.placeholder = 'e.g. easy, wedding, gender-free'; tags.value = (c.tags || []).join(', '); tags.oninput = () => { const v = tags.value; save(q => { q.tags = v.split(',').map(t => t.trim()).filter(Boolean); }); }; lab.append(mk('span', '', 'Tags'), tags); foot.append(lab);
    const row = mk('div', 'cvrow'), list = mk('div', 'called'); cardPen.calledIn(list, card, save); row.append(mk('span', '', 'Called'), list); foot.append(row);
  }
  const formName = key => { const o = $('formation').querySelector(`option[value="${key}"]`); return o ? o.textContent : key; };
  function build() {
    const d = floorDance.written, el = $('cvCard'); el.innerHTML = ''; lines = [];
    const head = document.createElement('header'); head.setAttribute('role', 'presentation');
    for (const [cls, t] of [['ititle', d.title || 'Untitled dance'], ['iform', formName(d.formation)], ['iby', d.author]]) if (t) head.append(mk('span', cls, roleWords(t)));
    const body = mk('div', 'ilines');
    // (Tapping a move goes to it, this time through; while writing, it opens the boxes to write in.)
    pen = cardPen.draw(body, d.parts, { card, save, pen: () => writing, tap: l => { const per = floorDance.danced.perPass || 1; seek(Math.min(Math.floor(dancePlayer.beat / per), Math.max(0, (floorDance.danced.passes || []).length - 1)) * per + l.t0); } });
    let t = 0; lines = pen.lines;
    for (const l of lines) {
      l.t0 = t; t += l.beats; l.t1 = t; l.part = l.p; l.text = l.words;
      // (Step by step: the line's steps for each of the four, filled in by update() for the time through being danced.)
      if (settings.detail) { const st = l.steps = mk('details', 'isteps'); st.innerHTML = '<summary>Step by step</summary><div></div>'; l.el.append(st); }
    }
    noted = mk('div', 'inotes'); noted.append(mk('b', '', 'Caller notes'), mk('span'));
    if (writing) { const box = mk('textarea'); box.rows = 1; box.setAttribute('aria-label', 'Caller notes'); box.placeholder = 'How to teach it, tunes, what to watch for…'; box.oninput = () => { const v = box.value; grow(box); save(c => { c.notes = v; }); }; noted.append(box); }
    else noted.onclick = () => setWriting(true, true);
    foot = mk('footer', 'cvfoot'); el.append(head, noted, body, pen.rest, foot); stepsKey = ''; paint(); fit();
  }
  function setWriting(on, notes) {
    if (on === writing) return; writing = on; panel.classList.toggle('writing', on); $('cvWrite').lastChild.textContent = on ? 'Done' : 'Write'; $('cvWrite').classList.toggle('on', on); $('cvHint').hidden = !on;
    if (!floorDance.written) return; build(); const box = noted.querySelector('textarea'); if (box) { grow(box); if (notes) box.focus(); else $('cvCard').scrollTop = 0; }
  }
  // The writing is as big as lets the whole dance show at once, if that's a size to read by; A− and A+ go from there.
  const SIZES = [0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];
  function fit() {
    const el = $('cvCard'), room = el.clientHeight - 38; if (room < 60 || !lines.length) return;
    const set = f => { el.style.fontSize = f + 'px'; el.style.setProperty('--rule-h', Math.round(f * 1.5) + 'px'); }, moves = el.querySelector('.ilines'), tall = () => el.querySelector('header').offsetHeight + moves.offsetHeight, rows = f => { set(f); return Math.round(moves.offsetHeight / Math.round(f * 1.5)); };
    let lo = PHONE.matches ? 20 : 22, hi = 40;
    if (!settings.detail && !el.querySelector('.ipen')) { const least = rows(lo); while (hi - lo > 0.5) { const f = (lo + hi) / 2; if (rows(f) <= least && tall() <= room) lo = f; else hi = f; } }   // (never so big that lines wrap that needn't)
    set(Math.floor(lo * 2) / 2 * size); $('cvSmaller').disabled = size === SIZES[0]; $('cvBigger').disabled = size === SIZES[SIZES.length - 1];
    last = ''; update();
  }
  const resize = by => { size = SIZES[Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(size) + by))]; store('contra.cvsize', String(size)); fit(); };
  if (SIZES.includes(+recall('contra.cvsize'))) size = +recall('contra.cvsize');
  $('cvSmaller').onclick = () => resize(-1); $('cvBigger').onclick = () => resize(1); $('cvWrite').onclick = () => setWriting(!writing); $('cvMoves').onclick = () => setMode('edit');
  if (window.ResizeObserver) { let was = ''; new ResizeObserver(() => { const el = $('cvCard'), now = el.offsetWidth + 'x' + el.offsetHeight; if (now !== was && !(writing && el.contains(document.activeElement))) { was = now; fit(); } }).observe($('cvCard')); }   // (not while someone is writing: a phone's keyboard changes the size)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fit());
  // Only the card, without the floor (for a laptop or tablet by the microphone); the play bar comes along.
  function alone(on) { document.body.classList.toggle('card-only', on); $('cvAlone').setAttribute('aria-pressed', String(on)); $('cvAlone').title = on ? 'Show the floor again' : 'Only the card, without the floor'; store('contra.cvalone', on ? '1' : ''); requestAnimationFrame(() => { fitFloor(); if (floorDance.danced) draw(); }); }
  $('cvAlone').onclick = () => alone(!document.body.classList.contains('card-only'));
  // The screen stays on while the card is up: a phone that goes dark in the middle of a dance is no use to a caller.
  let lock = null, asking = false;
  async function awake() {
    const want = () => document.body.classList.contains('mode-call') && !document.hidden;
    if (!want()) { if (lock) { lock.release().catch(() => {}); lock = null; } return; }
    if (lock || asking || !navigator.wakeLock) return; asking = true;
    try { const l = await navigator.wakeLock.request('screen'); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch (e) { /* not allowed here */ }
    asking = false; if (!want()) awake();
  }
  document.addEventListener('visibilitychange', awake);
  const enter = on => { if (on) build(); else setWriting(false); awake(); };
  function update() {
    const c = floorDance.danced; if (!c || !lines.length) return;
    const per = c.perPass || 1, times = (c.passes || []).length, pass = Math.max(0, Math.min(Math.floor(dancePlayer.beat / per), times - 1)), local = dancePlayer.beat - pass * per;
    const i = Math.max(0, lines.findIndex(q => local >= q.t0 - 1e-6 && local < q.t1 - 1e-6)), cur = lines[i], again = i === lines.length - 1, over = again && pass === times - 1, nx = lines[(i + 1) % lines.length];
    const left = Math.max(0, Math.ceil(cur.t1 - local - 1e-6)), soon = left <= Math.min(4, Math.max(2, (cur.t1 - cur.t0) / 2));
    fillSteps(pass, i);
    const key = `${pass}|${i}|${left}`;
    if (key === last) return;
    const moved = !last || last.split('|')[1] !== String(i); last = key;
    lines.forEach((q, j) => { q.el.classList.toggle('cur', j === i); q.el.classList.toggle('next', !over && j === (i + 1) % lines.length && lines.length > 1); });
    $('cvWhere').textContent = pass === times - 1 && times > 1 ? `Last time (${times} of ${times})` : `Time ${pass + 1} of ${times}`;
    const say = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };   // (said aloud by a screen reader only when it changes)
    say('cvWhen', over ? 'Last time through' : again ? 'Call next · next time through' : 'Call next'); say('cvNext', over ? 'The dance ends' : `${nx.part}: ${nx.text}`); say('cvCue', over ? '' : nx.note);
    $('cvIn').replaceChildren(mk('span', '', left), ` beat${left === 1 ? '' : 's'}`);
    $('cvNextBox').classList.toggle('soon', soon);
    // (Scroll the card itself, never the page: the switch and the play bar stay where they are. Before the dance starts, the top of the card and its notes.)
    if (moved && !writing) { const el = $('cvCard'), start = !dancePlayer.playing && dancePlayer.beat < 1e-6; el.scrollTo({ top: start ? 0 : Math.max(0, cur.el.offsetTop - (cur.steps ? 12 : el.clientHeight / 2 - cur.el.offsetHeight / 2)), behavior: dancePlayer.playing ? 'smooth' : 'auto' }); }
  }
  // Each line's steps, for the followed dancer and the others of their hands-four, this time through; the line being
  // danced is opened, the one before closed (unless opened by hand).
  function fillSteps(pass, cur) {
    if (!settings.detail || !lines.length || !lines[0].steps) return;
    const c = floorDance.danced, me = focusDancer(), key = `${pass}|${me}|${roleSet()[2]}|${c.total}|${settings.hall}`;
    if (key !== stepsKey) {
      stepsKey = key;
      if (!me) { for (const ln of lines) ln.steps.lastChild.innerHTML = `<p class="sh">${NOBODY_STEPS}</p>`; }
      const o = { name: id => dancerName(c, id), key: roleSet()[2] }, esc = escaped, cap = x => String(x).replace(/^./, ch => ch.toUpperCase());
      if (me) for (const ln of lines) {
        const T0 = pass * c.perPass + ln.t0, T1 = pass * c.perPass + ln.t1, ks = c.calls.map((k, j) => [k, j]).filter(([k]) => k.pass === pass && k.t0 >= T0 - 1e-6 && k.t0 < Math.max(T1, T0 + 1e-3) - 1e-6);
        if (!ks.length) { ln.steps.lastChild.innerHTML = '<p class="sh">Nothing to break down.</p>'; continue; }
        const rel = Contra.relations(c, me, (T0 + T1) / 2), nb = rel.neighbors.find(n => n.n === 1 && !rel.out);
        const ids = [me, rel.partner]; if (nb) { const kk = c.couples.find(q => q.id === nb.couple); ids.push(nb.id, nb.id === kk.lark ? kk.robin : kk.lark); }
        ln.steps.lastChild.innerHTML = ks.map(([k, j]) => `${ks.length > 1 ? `<div class="sh">${esc(roleWords(k.text))}</div>` : ''}${Contra.HOW[k.fig] ? `<div class="sh">How: ${esc(roleWords(Contra.HOW[k.fig]))}</div>` : ''}`
          + ids.map(id => `<div class="idancer"><b>${esc(cap(dancerName(c, id)))}${id === me ? ' (followed)' : id === rel.partner ? ' (partner)' : nb && id === nb.id ? ' (neighbor)' : ''}</b><ol>${hallWords(Contra.moveSteps(c, id, j, o)).map(st =>
            `<li>${esc(cap(st.beats))}: ${esc(roleWords(st.text))}<br><span class="sh">Right hand ${esc(roleWords(st.R))} · left hand ${esc(roleWords(st.L))}${st.on.length ? ` · ${esc(roleWords(st.on.join('; ')))}` : ''} · facing ${esc(roleWords(st.facing))}</span></li>`).join('')}</ol></div>`).join('')).join('');
      }
    }
    if (cur !== fillSteps.cur) { const was = lines[fillSteps.cur]; if (was && was.steps && was.steps.dataset.auto) { was.steps.open = false; delete was.steps.dataset.auto; }
      const ln = lines[cur]; if (ln && ln.steps && !ln.steps.open) { ln.steps.open = true; ln.steps.dataset.auto = '1'; } fillSteps.cur = cur; }
  }
  if (recall('contra.cvalone')) alone(true);
  return { refresh: paint, build, update, enter, alone, writing: () => writing };
})();
floorDance.on('dance', () => { if (document.body.classList.contains('mode-call')) setTimeout(() => callerView.build(), 0); });
