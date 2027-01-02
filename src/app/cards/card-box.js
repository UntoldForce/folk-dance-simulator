// ---------- My card box (Christine Merryman's idea): a caller's own dances, each on an index card ----------
// Kept on this device (IndexedDB, so card photos fit; plain browser storage, without photos, if that isn't
// available), separate from the featured dances. Searchable and sortable by type of dance, choreographer, tags and the
// caller's own ratings; each card, or the whole box, exports as a text file in The Caller's Box layout, with the
// card's ratings, tags and notes as extra lines ("Difficulty: 3"), which the importer reads back.
// A card's progression difficulty and the simulator's own ratings (Difficulty, Flow, Speed) take the engine a moment
// (up to a second or so for a tricky dance), so the card box works them out in the background: in a worker, with its
// own copy of the engine, so the page never stops to wait. Where a worker isn't allowed, they are worked out here
// instead, in the gaps while nobody is tapping. `level(text)` gives { level, sim }: the progression level's name (null:
// it doesn't progress) and the stars ({ difficulty, flow, speed }, or null).
const rateText = (text, swing) => {
  try {
    // (For the dance on the floor, with its swing setting: the whole of both answers, for Checks.)
    if (swing) { const d = Contra.parseDance(text), params = { swingBeatsPerTurn: swing }, level = Contra.progressionLevel(d, { lines: 1, sets: 3, passes: 4, params }); const ratings = Contra.rateDance(d, { level, params }); if (ratings) ratings.room = Contra.roomFor(d, { params }); return { level, ratings }; }
    const d = Contra.parseDance(text), L = Contra.progressionLevel(d), R = Contra.rateDance(d, { level: L });
    return { level: L ? L.name : null, sim: R ? { difficulty: R.difficulty.stars, flow: R.flow.stars, speed: R.speed.stars, ...(R.sure ? {} : { guess: true }) } : null };
  } catch (e) { return { level: null, sim: null }; }
};
// (Which yardstick the stars were measured with: a card's stars are worked out again when it changes.)
const hashText = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const SIM_V = hashText(JSON.stringify([6, Contra.STAR_AT, Object.entries(Contra.MOVE_SKILL).sort()]));
const levelWorker = (() => {
  let w = null, failed = false, next = 0, lastTouch = 0, busy = null;
  const waiting = new Map(), line = [];   // (one at a time, and the dance on the floor goes to the front)
  const feed = () => { if (busy || !line.length || !w) return; busy = line.shift(); w.postMessage(busy); };
  const here = rateText;
  const giveUp = () => { failed = true; if (w) w.terminate(); w = null; busy = null; line.length = 0; const all = [...waiting.values()]; waiting.clear(); for (const f of all) f(undefined); };
  function start() {
    if (w || failed) return w;
    try {
      const src = $('engine').textContent + `
const rateText = ${rateText.toString()};
self.onmessage = e => self.postMessage({ id: e.data.id, r: rateText(e.data.text, e.data.swing) });`;
      w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = e => { const f = waiting.get(e.data.id); waiting.delete(e.data.id); busy = null; feed(); if (f) f(e.data.r); };
      w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); giveUp(); };
    } catch (e) { giveUp(); }
    return w;
  }
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastTouch = Date.now(); }, { capture: true, passive: true });
  const quietly = (text, swing) => new Promise(res => { const go = () => !swing && Date.now() - lastTouch < 1500 ? setTimeout(go, 500) : res(here(text, swing)); setTimeout(go, 30); });
  const level = (text, swing) => new Promise(res => {
    const ww = start();
    if (!ww) return quietly(text, swing).then(res);
    const id = ++next; waiting.set(id, lv => lv === undefined ? quietly(text, swing).then(res) : res(lv));
    // (Only the newest version of the dance on the floor matters: one still waiting in line is dropped.)
    if (swing) { const old = line.findIndex(q => q.swing); if (old >= 0) waiting.delete(line.splice(old, 1)[0].id); line.unshift({ id, text, swing }); } else line.push({ id, text });
    feed();
  });
  return { level, inWorker: () => !!start() };
})();

const cardBox = (() => {
  const LS = 'contra.box', META = /^(Difficulty|Flow|Tags|Notes|Added)\s*:/i;
  let dbp = null, cards = [], loaded = false, openId = null, showPhoto = false;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    try { const r = indexedDB.open('contra-cardbox', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('cards', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); }
  }));
  const req = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('cards', mode), q = fn(t.objectStore('cards')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  // (Asks the browser not to clear the cards when the device runs short of space. Firefox would stop to ask the person, so not there.)
  let asked = false; const keepSafe = () => { if (asked) return; asked = true; try { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); } catch (e) { /* not here */ } };
  const lsAll = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
  const lsSave = () => { try { localStorage.setItem(LS, JSON.stringify(cards.map(c => ({ ...c, photo: undefined })))); } catch (e) { /* storage unavailable */ } };
  const store = {
    all: () => req('readonly', st => st.getAll()).catch(() => lsAll()),
    put: c => (keepSafe(), req('readwrite', st => st.put(c)).catch(() => lsSave())),
    del: id => req('readwrite', st => st.delete(id)).catch(() => lsSave()),
  };
  const formName = key => { const o = $('formation').querySelector(`option[value="${key}"]`); return o ? o.textContent.replace(/ \(.*\)$/, '') : key; };
  // A card from a dance's text: its ratings, tags and notes come from extra lines, if it has them (an imported card).
  function fromText(text, extra = {}) {
    const lines = String(text).replace(/\r/g, '').split('\n'), meta = {}, keep = [], marks = [], called = [];
    for (const l of lines) {
      const was = l.match(/^Called\s*:\s*(\d{4}-\d\d-\d\d)\s*(?:\|\s*(.*))?$/i), pen = l.match(/^(Your words|Move note)\s*:\s*(\S+)\.(\d+)\s*\|\s*(.+)$/i);
      if (was) { called.push({ on: was[1], at: (was[2] || '').trim() }); continue; }
      if (pen) { const i = +pen[3] - 1, k = /^y/i.test(pen[1]) ? 'say' : 'note'; let q = marks.find(x => x.p === pen[2] && x.i === i); if (!q) marks.push(q = { p: pen[2], i, t: '', say: '', note: '' }); q[k] = pen[4].trim(); continue; }
      const m = l.match(/^(Difficulty|Flow|Tags|Notes|Added)\s*:\s*(.*)$/i); if (m) { const k = m[1].toLowerCase(); meta[k] = k === 'notes' && meta[k] ? meta[k] + '\n' + m[2] : m[2]; } else keep.push(l);
    }
    const clean = keep.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n', d = Contra.parseDance(clean);
    for (const q of marks) { const p = d.parts.find(p => p.name === q.p); q.t = p && p.calls[q.i] ? p.calls[q.i].text : ''; }
    return { id: extra.id || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: clean, title: d.title || 'Untitled dance', author: d.author || '',
      form: d.formation, difficulty: +meta.difficulty || 0, flow: +meta.flow || 0, tags: (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean), notes: meta.notes || '', marks, called,
      added: meta.added ? Date.parse(meta.added) || Date.now() : Date.now(), updated: Date.now(), ...extra, ...(extra.text ? {} : {}) };
  }
  // (What's written on the moves: "Your words: A1.2 | …" is for the second move of A1. What's left from moves that changed goes with the notes.)
  function penLines(c) {
    if (!(c.marks || []).length) return [];
    const { at, left } = cardPen.match(c.marks, cardPen.flat(linesOf(c.text)));
    return [...[...at].flatMap(([l, m]) => [m.say && `Your words: ${l.p}.${l.i + 1} | ${m.say}`, m.note && `Move note: ${l.p}.${l.i + 1} | ${m.note}`]).filter(Boolean), ...left.map(m => `Notes: (${[m.p, m.t].filter(Boolean).join(' ')}) ${[m.say, m.note].filter(Boolean).join(' · ')}`)];
  }
  // The card as text, for export: the dance, with its ratings, tags and notes after the heading.
  function toText(c) {
    const lines = c.text.trim().split('\n'), first = lines.findIndex(l => /^2?[A-D][1-4]?\b/.test(l.trim()) && !/^2?[A-D][1-4]?\s*:/.test(l.trim()));
    const meta = [c.difficulty ? `Difficulty: ${c.difficulty}` : '', c.flow ? `Flow: ${c.flow}` : '', c.tags.length ? `Tags: ${c.tags.join(', ')}` : '',
      ...(c.notes ? c.notes.split('\n').map(n => `Notes: ${n}`) : []), ...(c.called || []).map(q => `Called: ${q.on}${q.at ? ' | ' + q.at : ''}`), ...penLines(c), `Added: ${new Date(c.added).toISOString().slice(0, 10)}`].filter(Boolean);
    const at = first < 0 ? lines.length : first;
    return [...lines.slice(0, at), ...meta, '', ...lines.slice(at)].join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
  }
  async function load() {
    if (loaded) return;
    cards = (await store.all()) || [];
    // Dances saved the old way (by title, in "My dances") move into the card box once.
    let old = {}; try { old = JSON.parse(localStorage.getItem('contra.saved') || '{}'); } catch (e) { /* none */ }
    if (Object.keys(old).length && !cards.length) {
      for (const text of Object.values(old)) { const c = fromText(text); cards.push(c); await store.put(c); }
      try { localStorage.removeItem('contra.saved'); } catch (e) { /* storage unavailable */ }
    }
    loaded = true;
  }
  // Offer a text file to save: through Claude when the simulator is open there, else an ordinary download.
  async function saveFile(name, text, type = 'text/plain') {
    if (window.claude && typeof window.claude.use === 'function') {
      const dl = await window.claude.use('downloads').catch(() => null);
      if (dl) { try { await dl.save({ filename: name, data: text }); return 'saved'; } catch (e) { return e && e.code === 'declined' ? 'declined' : 'failed'; } }
    }
    const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'saved';
  }
  // Email a backup (or one card) to yourself. A web page can't send email itself: on a phone the share sheet offers the
  // file to Mail; elsewhere the file is saved and a new email opens, saying which file to attach (or, for a few cards,
  // holding the cards themselves).
  async function emailFile(name, text, what) {
    const subject = `Folk Dance Simulator: ${what}`;
    try {
      const file = new File([text], name, { type: 'text/plain' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: subject, text: `${what} from the Folk Dance Simulator. To bring them back, use Import… in the card box.` });
        return 'shared';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    const short = text.length < 1600;
    const saved = short ? 'saved' : await saveFile(name, text);
    const body = short ? `${what} from the Folk Dance Simulator. To bring them back, copy everything below into a text file and use Import… in the card box (or paste a dance into the Text tab).\n\n${text}`
      : `${what} from the Folk Dance Simulator.\n\nAttach the file "${name}" that was just saved (usually in your Downloads folder).\nTo bring the cards back, use Import… in the card box and choose that file.`;
    const a = document.createElement('a'); a.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    return saved === 'saved' ? (short ? 'mailed' : 'mail-attach') : saved;
  }
  const emailNote = (r, name) => r === 'shared' ? 'Sent to your share sheet: choose Mail (or your email app) and send it to yourself.'
    : r === 'mailed' ? 'A new email has opened with your cards in it: send it to yourself. (If nothing opened, use “Save as a file” and email the file.)'
    : r === 'mail-attach' ? `Saved “${name}”, and a new email has opened: attach that file and send it to yourself. (If no email opened, attach the file in your email as usual.)`
    : r === 'cancelled' || r === 'declined' ? '' : 'Couldn’t start an email here: use Export all to save the file, then attach it to an email.';
  const slug = t => (t || 'dance').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'dance';
  // An index card: title, type of dance and choreographer above the red line; the dance on the blue rules.
  function cardEl(c, full) {
    const el = document.createElement(full ? 'article' : 'button');
    if (!full) el.type = 'button';
    el.className = 'icard' + (full ? ' full' : '');
    const head = document.createElement('header'); head.setAttribute('role', 'presentation');
    for (const [cls, t] of [['ititle', c.title], ['iform', formName(c.form)], ['iby', c.author]]) if (t) { const sp = document.createElement('span'); sp.className = cls; sp.textContent = roleWords(t); head.appendChild(sp); }
    const body = document.createElement('div'); body.className = 'ilines';
    const pen = cardPen.draw(body, linesOf(c.text), { card: () => c, ...(full ? { pen: () => true, save: async fn => { fn(c); pen.paint(); keepSoon(c); callerView.refresh(); } } : {}) });
    const foot = document.createElement('footer'); foot.setAttribute('role', 'presentation');
    const bits = [c.difficulty ? `Difficulty <span class="istar">${'★'.repeat(c.difficulty)}</span>` : '', c.flow ? `Flow <span class="istar">${'★'.repeat(c.flow)}</span>` : '',
      cardPen.calledText(c).replace(/[&<]/g, x => x === '&' ? '&amp;' : '&lt;'), c.photo ? '📷' : ''].filter(Boolean);
    const bs = document.createElement('span'); bs.className = 'ibits'; bs.innerHTML = bits.join(' · ');
    const lv = document.createElement('span'); lv.className = 'ilevel'; lv.textContent = c.level ? `Progression: ${c.level}` : '';
    const sm = document.createElement('span'); sm.className = 'isim'; simLine(sm, c.sim);
    foot.append(bs, lv, sm);
    for (const t of c.tags) { const sp = document.createElement('span'); sp.className = 'itag'; sp.textContent = t; foot.appendChild(sp); }
    // (The caller's notes, above the moves. On an open card openCard puts the box to write them in there.)
    const says = !full && (c.notes || '').trim(), nt = document.createElement('div'); nt.className = 'inotes'; nt.textContent = says || '';
    el.append(head, ...(says ? [nt] : []), body, ...(full ? [pen.rest] : []), foot);
    if (!full) { el.setAttribute('aria-label', `${c.title}${c.author ? ' by ' + c.author : ''}${says ? '. Caller notes: ' + says : ''}`); el.onclick = () => openCard(c.id); el.dataset.id = c.id; }
    return el;
  }
  // Kept a moment after the last key, each card on its own.
  const soon = new Map(), keepSoon = c => { clearTimeout(soon.get(c)); c.updated = Date.now(); soon.set(c, setTimeout(() => { soon.delete(c); if (cards.includes(c)) store.put(c); }, 400)); };
  addEventListener('pagehide', () => { for (const [c, t] of soon) { clearTimeout(t); if (cards.includes(c)) store.put(c); } soon.clear(); });
  // The card of the dance on the floor; writing on a dance that has none makes one (or finds the one that's already there).
  let making = null;
  const forFloor = () => {
    const c = onCard.id && cards.find(x => x.id === onCard.id); if (c) return Promise.resolve(c);
    return making || (making = (async () => {
      await load(); const text = $('danceText').value; let k = cards.find(x => sameDance(x.text, text));
      if (!k) k = await add(fromText(text)); onCard.id = k.id; showStar(); return k;
    })().finally(() => { making = null; }));
  };
  // The lines written on a card, remembered for each dance's text, so a box of hundreds of cards draws quickly.
  const linesCache = new Map();
  function linesOf(text) {
    let parts = linesCache.get(text);
    if (!parts) {
      let d; try { d = Contra.parseDance(text); } catch (e) { d = { parts: [] }; }
      parts = d.parts.map(p => ({ name: p.name, calls: p.calls.map(k => ({ text: k.text, beats: k.beats })) }));
      linesCache.set(text, parts);
    }
    return parts;
  }
  const LEVEL_ORDER = { clueless: 0, beginner: 1, intermediate: 2, experienced: 3, expert: 4 };
  // The simulator's own stars (Ratings: Difficulty, Flow, Speed), worked out with the progression; cards not yet
  // rated go last.
  const simBy = (k, dir) => (a, b) => (a.sim ? dir * a.sim[k] : 9) - (b.sim ? dir * b.sim[k] : 9) || a.title.localeCompare(b.title);
  const simText = c => c.sim ? `${c.sim.guess ? 'The simulator can’t follow all of this dance. Its rough guess' : 'The simulator rates it'}: ${RATINGS.map(([k, name, words]) => `${name} ${c.sim[k]} of 5 (${words[c.sim[k] - 1]})`).join(', ')}.`
    : c.simV === SIM_V && c.levelFor === c.text ? 'The simulator can’t rate this dance yet.' : 'The simulator’s ratings: working them out…';
  function fillSelect(id, label, values, nice = v => v) {
    const sel = $(id), was = sel.value;
    sel.innerHTML = `<option value="">${label}</option>` + [...values].sort((a, b) => nice(a).localeCompare(nice(b))).map(v => `<option value="${String(v).replace(/"/g, '&quot;')}">${nice(v).replace(/</g, '&lt;')}</option>`).join('');
    sel.value = [...values].includes(was) ? was : '';
  }
  function render() {
    $('boxCount').textContent = `(${cards.length})`;
    fillSelect('boxForm', 'All types', new Set(cards.map(c => c.form)), formName);
    fillSelect('boxWho', 'All choreographers', new Set(cards.map(c => c.author).filter(Boolean)));
    fillSelect('boxTag', 'All tags', new Set(cards.flatMap(c => c.tags)));
    const q = $('boxSearch').value.trim().toLowerCase(), f = $('boxForm').value, w = $('boxWho').value, tg = $('boxTag').value, sort = $('boxSort').value;
    const words = q.split(/\s+/).filter(Boolean);
    let list = cards.filter(c => (!f || c.form === f) && (!w || c.author === w) && (!tg || c.tags.includes(tg))
      && words.every(x => [c.title, c.author, formName(c.form), c.tags.join(' '), c.notes, c.text, ...(c.marks || []).flatMap(m => [m.say, m.note]), ...(c.called || []).map(q => q.at)].join(' ').toLowerCase().includes(x)));
    const by = { added: (a, b) => b.added - a.added, title: (a, b) => a.title.localeCompare(b.title), author: (a, b) => (a.author || '~').localeCompare(b.author || '~') || a.title.localeCompare(b.title),
      form: (a, b) => formName(a.form).localeCompare(formName(b.form)) || a.title.localeCompare(b.title), diff: (a, b) => (a.difficulty || 9) - (b.difficulty || 9) || a.title.localeCompare(b.title),
      flow: (a, b) => b.flow - a.flow || a.title.localeCompare(b.title), level: (a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9) || a.title.localeCompare(b.title),
      called: (a, b) => cardPen.lastCalled(b).localeCompare(cardPen.lastCalled(a)) || a.title.localeCompare(b.title), rested: (a, b) => cardPen.lastCalled(a).localeCompare(cardPen.lastCalled(b)) || a.title.localeCompare(b.title),
      simDiff: simBy('difficulty', 1), simFlow: simBy('flow', -1), simSpeed: simBy('speed', 1) };
    list = list.sort(by[sort] || by.added);
    const grid = $('boxGrid'); grid.innerHTML = '';
    if (!cards.length) grid.innerHTML = '<p class="hint empty">No cards yet. Add the dance on the floor (or tap ☆ by its name at the top), or use ＋ Add a dance: a photo of your card works.</p>';
    else if (!list.length) grid.innerHTML = '<p class="hint empty">No cards match.</p>';
    for (const c of list) grid.appendChild(cardEl(c, false));
    queueLevels();
  }
  // The simulator's own progression difficulty for each card, worked out a card at a time in the background. Only that
  // card's "Progression" line changes when it arrives: the box isn't drawn again, so a card being tapped stays put.
  let leveling = false, levelsMoved = false;
  const levelText = c => c.level ? `Progression: works with ${c.level} dancers and up (☰ Menu › Dancers › Experience).` : c.levelFor === c.text ? 'Progression: the simulator can’t get this dance to progress yet.' : 'Progression: working it out…';
  function showLevel(c) {
    const el = [...$('boxGrid').children].find(x => x.dataset && x.dataset.id === c.id), lv = el && el.querySelector('.ilevel');
    if (lv) lv.textContent = c.level ? `Progression: ${c.level}` : '';
    const sm = el && el.querySelector('.isim'); if (sm) simLine(sm, c.sim);
    if (openId === c.id) { $('detailLevel').textContent = levelText(c); $('detailSim').textContent = simText(c); }
  }
  function queueLevels() {
    if (leveling) return;
    const c = cards.find(x => x.levelFor !== x.text || x.simV !== SIM_V);
    if (!c) {   // all done: if the box is sorted by progression or the simulator's stars, put the cards in their new order
      if (levelsMoved && $('cardBox').open && !openId && /^(level|sim)/.test($('boxSort').value)) render();
      levelsMoved = false; return;
    }
    leveling = true;
    const text = c.text;
    levelWorker.level(text).then(async r => {
      if (c.text === text && cards.includes(c)) { c.level = r.level; c.sim = r.sim; c.levelFor = text; c.simV = SIM_V; levelsMoved = true; showLevel(c); try { await store.put(c); } catch (e) { /* kept in memory */ } }
      leveling = false; queueLevels();
    });
  }
  function stars(box, value, set) {
    box.innerHTML = '';
    for (let i = 1; i <= 5; i++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = i <= value ? '★' : '☆'; b.setAttribute('aria-pressed', String(i <= value)); b.setAttribute('aria-label', `${i} of 5`);
      b.onclick = () => set(i === value ? 0 : i); box.appendChild(b); }
  }
  const notesBox = $('detailNotesBox'), growNotes = () => { const t = $('detailNotes'); t.style.height = 'auto'; if (t.scrollHeight) t.style.height = t.scrollHeight + 2 + 'px'; };
  function openCard(id) {
    const c = cards.find(x => x.id === id); if (!c) return;
    openId = id; $('boxGrid').hidden = true; $('boxDetail').hidden = false; $('dpBox').classList.add('cardopen');
    const holder = $('detailCard'); notesBox.remove(); holder.innerHTML = '';
    if (showPhoto && c.photo) { const img = document.createElement('img'); img.alt = `Photo of the card for ${c.title}`; img.src = URL.createObjectURL(c.photo); holder.appendChild(img); }
    else holder.appendChild(cardEl(c, true));
    // (The caller's notes are written on the card itself, above the moves; above the photo, if that's showing.)
    const moves = holder.querySelector('.ilines'); if (moves) moves.before(notesBox); else holder.prepend(notesBox);
    if (moves) holder.append(cardPen.mk('p', 'small', 'Tap a move to put it in your own words, or to add a note under it. The dance itself stays as it is.'));
    $('detailPhoto').hidden = !c.photo; $('detailPhoto').textContent = showPhoto ? 'Show the card' : 'Show the photo';
    const save = async () => { c.updated = Date.now(); await store.put(c); };
    let wait = 0; const keep = () => { clearTimeout(wait); if (cards.includes(c)) save(); callerView.refresh(); };   // (notes are kept as they're written)
    stars($('detailDiff'), c.difficulty, v => { c.difficulty = v; save(); openCard(id); });
    stars($('detailFlow'), c.flow, v => { c.flow = v; save(); openCard(id); });
    $('detailTags').value = c.tags.join(', '); $('detailNotes').value = c.notes || ''; growNotes(); requestAnimationFrame(growNotes);
    $('detailTags').onchange = () => { c.tags = $('detailTags').value.split(',').map(t => t.trim()).filter(Boolean); save(); openCard(id); };
    $('detailNotes').oninput = () => { c.notes = $('detailNotes').value; growNotes(); clearTimeout(wait); wait = setTimeout(keep, 500); };
    $('detailNotes').onchange = () => { c.notes = $('detailNotes').value; keep(); };
    cardPen.calledIn($('detailCalled'), () => c, async fn => { fn(c); keepSoon(c); callerView.refresh(); });
    $('detailLevel').textContent = levelText(c); $('detailSim').textContent = simText(c);
    $('detailDance').onclick = afterAsking(() => { $('cardBox').close(); loadDance(c.text, false, c.id); });
    $('detailExport').onclick = async () => { const r = await saveFile(`${slug(c.title)}.txt`, toText(c)); $('boxNote').textContent = r === 'saved' ? `Exported “${c.title}”.` : r === 'declined' ? '' : 'Couldn’t export here.'; };
    $('detailEmail').onclick = async () => { const name = `${slug(c.title)}.txt`; $('boxNote').textContent = emailNote(await emailFile(name, toText(c), `“${c.title}”`), name); };
    $('detailDelete').onclick = async () => { if (!confirm(`Delete the card for “${c.title}”? This can’t be undone.`)) return; cards = cards.filter(x => x.id !== id); await store.del(id); lsSave(); closeCard(); };
  }
  function closeCard() { openId = null; showPhoto = false; $('boxDetail').hidden = true; $('boxGrid').hidden = false; $('dpBox').classList.remove('cardopen'); render(); }
  async function add(c) { cards.push(c); await store.put(c); lsSave(); return c; }
  // Save the dance on the floor: back onto its card if it came from the box, else as a new card.
  async function saveFloor(copy = false) {
    await load();
    const text = $('danceText').value, c = !copy && onCard.id && cards.find(x => x.id === onCard.id);
    if (c) { const n = fromText(text, { id: c.id }); Object.assign(c, { text: n.text, title: n.title, author: n.author, form: n.form, updated: Date.now() }); await store.put(c); lsSave(); return `Saved “${c.title}” on its card.`; }
    const n = await add(fromText(text)); onCard.id = n.id;
    return `Added “${n.title}” to your card box.`;
  }
  async function importText(text) {
    await load();
    // (All the new cards are saved together, in one go: one at a time, a big file took seconds.)
    const same1 = t => t.replace(/\n\s*\n/g, '\n'), seen = new Set(cards.map(x => same1(x.text))), fresh = [];   // (blank lines don't make it another dance)
    let same = 0;
    for (const t of Contra.splitDances(text)) { const c = fromText(t); if (seen.has(same1(c.text))) { same++; continue; } seen.add(same1(c.text)); fresh.push(c); }
    if (fresh.length) { cards.push(...fresh); await req('readwrite', st => { for (const c of fresh) st.put(c); }).catch(() => {}); lsSave(); }
    return { added: fresh.length, same };
  }
  const allText = () => cards.slice().sort((a, b) => a.title.localeCompare(b.title)).map(toText).join('\n=====\n\n');
  // Files of dances, or backups with settings in them (Back up and restore): the dances go in the box, the settings are set.
  async function importFiles(files) {
    let added = 0, same = 0, set = 0, tunes = 0, hadTunes = 0, moves = 0, hadMoves = 0, people = 0, hadPeople = 0;
    for (const f of files) {
      let text = await f.text(), back = null;
      if (/^\s*\{/.test(text)) try { back = JSON.parse(text); } catch (e) { back = null; }
      if (back && back.what === BACKUP) { const r = await addTunes(back.music); tunes += r.added; hadTunes += r.same; const v = await moveBox.add(back.moves); moves += v.added; hadMoves += v.same; set += useSettings(back.settings); if (back.dancers) { const p = await parts.use('people', () => folks.wear(back.dancers)); people += p.added; hadPeople += p.same; } text = typeof back.dances === 'string' ? back.dances : ''; }
      else if (back) { const mine = await parts.use('people', () => Folk.read(text)); if (mine) { const p = folks.add(mine.dancers); people += p.added; hadPeople += p.same; text = ''; } }   // (a file of dancers people have made)
      if (text.trim()) { const r = await importText(text); added += r.added; same += r.same; }
    }
    render(); showStar();
    return [tunes || hadTunes ? `Imported ${tunes} tune${tunes === 1 ? '' : 's'}${hadTunes ? ` (${hadTunes} already here)` : ''}.` : '', moves || hadMoves ? `Imported ${moves} move${moves === 1 ? '' : 's'}${hadMoves ? ` (${hadMoves} already here)` : ''}.` : '', people || hadPeople ? `Added ${people} of your dancers${hadPeople ? ` (${hadPeople} already here)` : ''}.` : '', added || same || !(set || tunes || hadTunes || moves || hadMoves || people || hadPeople) ? `Imported ${added} card${added === 1 ? '' : 's'}${same ? ` (${same} already in your box)` : ''}.` : '', set ? 'Your settings are back.' : ''].filter(Boolean).join(' ');
  }
  // Dances, in three tabs: the featured dances, your own (the card box), and ways to add one. It opens where you were.
  const TABS = { featured: ['dtFeatured', 'dpFeatured'], box: ['dtBox', 'dpBox'], add: ['dtAdd', 'dpAdd'] };
  function showTab(name) {
    if (!TABS[name]) name = 'featured';
    for (const [k, [t, panel]] of Object.entries(TABS)) { $(t).setAttribute('aria-selected', String(k === name)); $(panel).hidden = k !== name; }
    if (name === 'featured') renderDances();
    if (name === 'box' && loaded) closeCard();   // (shows the whole box, up to date)
    try { localStorage.setItem('contra.dtab', name); } catch (e) { /* storage unavailable */ }
  }
  for (const k of Object.keys(TABS)) $(TABS[k][0]).onclick = () => showTab(k);
  async function open(tab) {
    await load(); closeCard(); showTab(typeof tab === 'string' ? tab : recall('contra.dtab') || 'featured');
    if (!$('cardBox').open) $('cardBox').showModal();
  }
  $('boxClose').onclick = () => $('cardBox').close();
  $('detailBack').onclick = closeCard;
  $('detailPhoto').onclick = () => { showPhoto = !showPhoto; openCard(openId); };
  for (const id of ['boxSearch']) $(id).oninput = render;
  for (const id of ['boxSort', 'boxForm', 'boxWho', 'boxTag']) $(id).onchange = render;
  $('boxAdd').onclick = async () => { $('boxNote').textContent = await saveFloor(); render(); showStar(); };
  $('boxExport').onclick = async () => {
    if (!cards.length) { $('boxNote').textContent = 'No cards to export yet.'; return; }
    const r = await saveFile(`card-box-${new Date().toISOString().slice(0, 10)}.txt`, allText());
    $('boxNote').textContent = r === 'saved' ? `Exported ${cards.length} cards in one text file: keep it as a backup, or send it to someone to import.` : r === 'declined' ? '' : 'Couldn’t export here.';
  };
  $('boxEmail').onclick = async () => {
    if (!cards.length) { $('boxNote').textContent = 'No cards to back up yet.'; return; }
    const name = `card-box-${new Date().toISOString().slice(0, 10)}.txt`;
    $('boxNote').textContent = emailNote(await emailFile(name, allText(), `My card box backup (${cards.length} card${cards.length === 1 ? '' : 's'})`), name);
  };
  $('boxImport').onchange = async e => {
    const files = [...e.target.files]; e.target.value = '';
    showTab('box'); $('boxNote').textContent = await importFiles(files);
  };
  for (const l of document.querySelectorAll('label[for="boxImport"]')) l.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('boxImport').click(); } };
  // (The editor asks which card a dance is on, and opens a card's details: its ratings, tags and notes.)
  const show = async id => { await open('box'); if (cards.some(c => c.id === id)) openCard(id); };
  return { open, show, ready: load, openCardId: () => openId, cardOf: id => cards.find(c => c.id === id), showTab, cardEl, forFloor, keepSoon, stars, has: id => cards.some(c => c.id === id), saveFloor, allText, importFiles, saveFile, emailFile, emailNote, add: async (text, photo) => { await load(); const c = await add(fromText(text, photo ? { photo } : {})); return c; }, toText, fromText, importText, all: () => cards };
})();

