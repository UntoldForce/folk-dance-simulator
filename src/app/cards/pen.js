// ---------- Writing on a card (December 2026, Ryan): a caller's own words for a move, and a note under it ----------
// Kept on the card as `marks`: [{ p: 'A1', i: 0, t: the move's words in the dance, say: the caller's words, note }]. They belong to a
// move by its part and its words, so they follow it when moves around it change; if the move itself changes, they're kept under
// the dance (`left`) and never put on another move. They change nothing the simulator dances. Everything here is shown with
// textContent: a card can come from someone else's file.
const cardPen = (() => {
  const key = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const flat = parts => parts.flatMap(p => p.calls.map((k, i) => ({ p: p.name, i, t: k.text, beats: k.beats })));
  function match(marks, lines) {
    const at = new Map(), done = new Set();
    for (const exact of [true, false]) for (const m of marks || []) {
      if (done.has(m)) continue;
      const l = lines.filter(l => !at.has(l) && l.p === m.p && key(l.t) === key(m.t) && (!exact || l.i === m.i)).sort((a, b) => Math.abs(a.i - m.i) - Math.abs(b.i - m.i))[0];
      if (l) { at.set(l, m); done.add(m); }
    }
    return { at, left: (marks || []).filter(m => !done.has(m)) };
  }
  function put(c, lines, l, k, v) {
    let m = match(c.marks, lines).at.get(l);
    if (!m) { m = { p: l.p, i: l.i, t: l.t, say: '', note: '' }; c.marks = [...(c.marks || []), m]; }
    m[k] = v.trim(); m.i = l.i; if (!m.say && !m.note) c.marks = c.marks.filter(x => x !== m);
  }
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  // The moves, a line each, into `body`. o.card() is the card they're on (if any); o.save(change) makes a change to it; o.tap(line, n)
  // is what tapping a move does (none: just words); o.pen: tapping opens the boxes to write in instead.
  function draw(body, parts, o = {}) {
    const lines = flat(parts), rest = mk('div', 'ileft'); let pen = null;
    lines.forEach((l, n) => {
      const el = l.el = mk('div', 'iline' + (l.i ? '' : ' first')), tx = l.tx = mk(o.tap || o.pen ? 'button' : 'span', 'itext'); l.nt = mk('div', 'imark');
      el.append(mk('span', 'ipart', l.i ? '' : l.p), tx, mk('span', 'ibeats', l.beats), l.nt); body.append(el);
      if (o.tap || o.pen) el.onclick = e => { if (e.target.closest('.ipen, .isteps')) return; if (o.pen && o.pen()) write(l); else if (o.tap) o.tap(l, n); };
    });
    function paint() {
      const { at, left } = match((o.card && o.card() || {}).marks, lines);
      for (const l of lines) { const m = at.get(l) || {}; l.words = m.say || roleWords(l.t); l.note = m.note || ''; l.tx.textContent = l.words; l.tx.title = m.say ? `The dance says: ${roleWords(l.t)}` : ''; l.nt.textContent = l.note; l.nt.hidden = !l.note; l.say = m.say || ''; }
      rest.replaceChildren(); rest.hidden = !left.length; if (!left.length) return;
      rest.append(mk('b', '', 'Written on moves that have changed'));
      for (const m of left) { const row = mk('div', '', `${m.p}, ${roleWords(m.t)}: ${[m.say, m.note].filter(Boolean).join(' · ')}`); if (o.pen && o.pen()) { const x = mk('button', '', '✕'); x.setAttribute('aria-label', 'Remove this note'); x.onclick = () => o.save(c => { c.marks = (c.marks || []).filter(q => q !== m); }); row.append(x); } rest.append(row); }
    }
    function shut() { if (pen) { pen.box.remove(); pen.l.el.classList.remove('penned'); pen = null; } }
    function write(l) {
      const again = pen && pen.l === l; shut(); if (again) return;
      const box = mk('div', 'ipen'); pen = { l, box }; l.el.classList.add('penned');
      for (const [k, name, hint] of [['say', 'Your words', roleWords(l.t)], ['note', 'A note under it', 'e.g. look for your shadow']]) {
        const lab = mk('label', '', name), inp = mk('input'); inp.type = 'text'; inp.maxLength = 300; inp.dataset.k = k; inp.placeholder = hint; inp.value = k === 'say' ? l.say : l.note;
        inp.oninput = () => { const v = inp.value; o.save(c => put(c, lines, l, k, v)).then(() => inp.scrollIntoView({ block: 'nearest' })); };
        inp.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); l.tx.focus(); } };
        lab.append(inp); box.append(lab);
      }
      const ok = mk('button', '', 'Done'); ok.onclick = () => { shut(); l.tx.focus(); }; box.append(ok); l.el.append(box);
      box.querySelector('input').focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' });
    }
    paint(); return { lines, rest, paint, shut };
  }
  // When and where it was called: c.called = [{ on: '2026-12-25', at: 'Greenfield' }], newest first.
  const day = on => { const [y, m, d] = on.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { dateStyle: 'medium' }); };
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const lastCalled = c => (c.called || []).reduce((a, q) => q.on > a ? q.on : a, '');
  const calledText = c => { const on = lastCalled(c), n = (c.called || []).length, at = on && c.called.find(q => q.on === on).at; return on ? `Called ${day(on)}${at ? ', ' + at : ''}${n > 1 ? ` (${n} times)` : ''}` : ''; };
  function calledIn(el, card, save) {
    const add = mk('button', '', '＋ I called it today'); el.replaceChildren(add);
    add.onclick = () => save(c => { c.called = [{ on: today(), at: '' }, ...(c.called || [])]; }, true).then(() => { calledIn(el, card, save); const q = el.querySelector('input[type=text]'); if (q) q.focus(); });
    for (const q of [...((card() || {}).called || [])].sort((a, b) => a.on < b.on ? 1 : a.on > b.on ? -1 : 0)) {
      const row = mk('div', 'calledrow'), on = mk('input'), at = mk('input'), x = mk('button', '', '✕'); on.type = 'date'; on.value = q.on; at.type = 'text'; at.value = q.at; at.maxLength = 120; at.placeholder = 'Where'; on.setAttribute('aria-label', 'The day you called it'); at.setAttribute('aria-label', 'Where you called it'); x.setAttribute('aria-label', 'Remove this one');
      on.onchange = () => { if (on.value) save(() => { q.on = on.value; }); else on.value = q.on; }; at.oninput = () => save(() => { q.at = at.value; });
      x.onclick = () => save(c => { c.called = c.called.filter(z => z !== q); }, true).then(() => calledIn(el, card, save)); row.append(on, at, x); el.append(row);
    }
  }
  return { flat, match, draw, mk, calledIn, calledText, lastCalled };
})();

