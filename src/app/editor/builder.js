// ----- The move builder: set up a new move, or change the selected one -----
// editor.adding holds the move being set up: { def, m (modifiers), beats } for a new move.
function dial(def, m) {
  // How far the move goes: an arc from the top around a ring, in the direction it turns.
  if (!def.amount || def.amount === 'hands' || def.amount === 'steps') return '';
  const amt = m.amt || 1, spin = def.side && m.side ? SIDES[def.side].spin[m.side === 'L' ? 0 : 1] || -1 : -1;
  const frac = amt % 1 || 1, ang = frac * 2 * Math.PI, r = 20, cx = 28, cy = 28;
  const end = [cx + r * Math.sin(spin < 0 ? ang : -ang), cy - r * Math.cos(ang)];
  const arc = frac >= 0.999 ? `M${cx} ${cy - r}a${r} ${r} 0 1 ${spin < 0 ? 1 : 0} ${spin < 0 ? -0.01 : 0.01} 0` : `M${cx} ${cy - r}A${r} ${r} 0 ${frac > 0.5 ? 1 : 0} ${spin < 0 ? 1 : 0} ${end[0]} ${end[1]}`;
  const head = Math.atan2(end[1] - cy, end[0] - cx) + (spin < 0 ? Math.PI / 2 : -Math.PI / 2);
  const tip = (dx, dy) => `${end[0] + dx * Math.cos(head) - dy * Math.sin(head)} ${end[1] + dx * Math.sin(head) + dy * Math.cos(head)}`;
  const dots = def.amount === 'places' ? [0, 1, 2, 3].map(i => `<circle cx="${cx + r * Math.sin(i * Math.PI / 2)}" cy="${cy - r * Math.cos(i * Math.PI / 2)}" r="3" fill="currentColor" opacity="0.35"/>`).join('') : '';
  return `<svg class="dial" viewBox="0 0 56 56" aria-hidden="true"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--rule)" stroke-width="3"/>${dots}
    <path d="${arc}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M${tip(-6, -5)} L${end[0]} ${end[1]} L${tip(-6, 5)}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${amt > 1 ? `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${amt === 2 ? '×2' : '+1'}</text>` : ''}</svg>`;
}
const spinIcon = s => (s > 0 ? '↺' : s < 0 ? '↻' : '');

// The builder's preview canvas: one, moved into each new builder (some browsers, Safari especially, are slow to
// give back the memory of a canvas thrown away, and blank every canvas on the page when it runs out).
const bPrevCanvas = Object.assign(document.createElement('canvas'), { id: 'bPrev' });
// (Which move card has Custom… open for who, before anything is typed: "new" or the move's place in the dance.)
let whoCustomOpen = null;
const builderKey = () => (editor.sel ? `${editor.sel.part}.${editor.sel.index}` : 'new');
function renderBuilder() {
  const box = $('builder'), sel = editor.sel, k = sel && floorDance.written.parts[sel.part] && floorDance.written.parts[sel.part].calls[sel.index];
  let def, m, beats, editing = !!k;
  // (Figures danced at the same time, "… || Men shift left", are changed as their line of text.)
  // (So is a move with parts, "Revolving door" with its parts under it: its name, and its parts one to a line.)
  if (k) { def = k.with || k.subs ? null : moveOf(k); beats = k.beats; m = def ? readMods(def, k) : null; }
  else if (editor.adding) ({ def, m, beats } = editor.adding);
  const wasHidden = box.hidden;
  box.hidden = !k && !editor.adding;
  if (wasHidden && !box.hidden) editor.shownAt = performance.now();
  const phone = cardIsSheet();
  $('cardScrim').hidden = box.hidden || !phone;
  document.querySelectorAll('#pool .chip').forEach(c => c.classList.toggle('cur', !box.hidden && !!def && c.dataset.label === def.label));
  if (box.hidden) return;
  const cat = def ? def.cat : 0, partName = k ? floorDance.written.parts[sel.part].name : '';
  // (‹ › flip to the move before or after this one in the list, without closing the card.)
  let html = `<div class="bhandle" id="bHandle" aria-hidden="true"></div><div class="bhead cat${cat}">${def ? signOf(def, m).svg : icon(cat)}<strong>${def ? def.label : k && k.subs ? 'A move with parts' : k && k.with ? 'At the same time' : 'Unknown figure'}</strong>${k ? `<span class="small">in ${partName}</span>` : ''}
    ${!k && def ? '<span class="bnav"><button type="button" id="bPrevMove" aria-label="Previous move in the list" title="Previous move">‹</button><button type="button" id="bNextMove" aria-label="Next move in the list" title="Next move">›</button></span>' : ''}
    ${def ? '<button type="button" class="bexplore" id="bExplore" title="A closer look at this move">⤢ Explore</button>' : ''}<button type="button" class="bclose" id="bClose" aria-label="Close">✕</button></div>
    <div class="bsub" id="bLine"></div>`;
  editor.preview = def ? previewOf(def, m, beats) : null;
  if (editor.preview) html += `<div class="bpreview" id="bPrevBox"></div>`;
  if (def && !def.fig) html += `<p class="soonnote">Not animated yet: dancers stand still during it.</p>`;
  if (def) {
    html += `<div class="bgrid">`;
    // Who: big buttons when there are only a few choices (partners / neighbors), a menu when there are many.
    const whoName = w => { const x = WHO_EXTRA[w];
      if (x && x.role != null) { const [L, R, l1, r1] = roleSet(), one = x.role ? r1 : l1; return `${one} ${x.n} (${(x.role ? R : L).toLowerCase()} with their N${x.n} ${one.toLowerCase()})`; }
      return x ? x.label : w === 'larks' ? roleSet()[0] : w === 'robins' ? roleSet()[1] : w === 'ones' ? 'Ones (1s, the actives)' : w === 'twos' ? 'Twos (2s)' : w === 'threes' ? 'Threes (3s)' : WHO_LABEL[w]; };
    const customWho = m.who === 'custom' || whoCustomOpen === builderKey();
    if (def.who && (def.who.length <= 4 || def.whoButtons)) html += `<span class="blabel">${def.whoLabel || 'Who'}</span><div class="seg" role="group" aria-label="Who">${def.who.map(w => `<button type="button" data-who="${w}" aria-pressed="${m.who === w}">${whoName(w)}</button>`).join('')}</div>`;
    else if (def.who) {
      // Many choices: the everyday ones (partners, neighbors) as buttons, everyone else in a menu beside them.
      // (The 3s only in a triple minor; the rest in groups, Nicole: "Ones" could be the 1s or neighbor 1.)
      const big = ['partners', 'neighbors'].filter(w => def.who.includes(w)), triple = /^triple/.test(floorDance.written.formation || '');
      const other = def.who.filter(w => !big.includes(w) && (w !== 'threes' || triple || m.who === 'threes')), sel = !(big.includes(m.who) && !customWho);
      const opt = w => `<option value="${w}"${m.who === w && !customWho ? ' selected' : ''}>${whoName(w)}</option>`, grouped = new Set(WHO_GROUPS.flatMap(g => g[1]));
      const groups = WHO_GROUPS.map(([name, ws]) => [name, ws.filter(w => other.includes(w))]).filter(g => g[1].length);
      html += `<span class="blabel">Who</span><div class="seg" role="group" aria-label="Who">${big.map(w => `<button type="button" data-who="${w}" aria-pressed="${m.who === w}">${whoName(w)}</button>`).join('')}
        <select id="bWho" aria-label="Someone else"${sel ? ' class="on"' : ''}><option value=""${sel ? '' : ' selected'}>Other…</option>${other.filter(w => !grouped.has(w)).map(opt).join('')}${groups.map(([name, ws]) => `<optgroup label="${name}">${ws.map(opt).join('')}</optgroup>`).join('')}<option value="custom"${customWho ? ' selected' : ''}>Custom…</option></select></div>`;
      // Custom: the caller's own words for who, written before the move ("Same-role N2", "N2 neighbors").
      if (customWho) html += `<label for="bWhoText">Who exactly</label><input id="bWhoText" type="text" placeholder="Same-role N2, N2 neighbors…" value="${(m.who === 'custom' ? m.whoText || '' : whoWord(m)).replace(/"/g, '&quot;')}">`;
    }
    if (def.side) {
      const S = SIDES[def.side], opts = [...(S.none ? [[null, S.none, 0]] : []), ['L', S.labels[0], S.spin[0]], ['R', S.labels[1], S.spin[1]]];
      html += `<span class="blabel">Side</span><div class="seg" role="group" aria-label="Side">${opts.map(([v, label, spin]) =>
        `<button type="button" data-side="${v}" aria-pressed="${(m.side || null) === v}">${spinIcon(spin) ? `<span class="spin">${spinIcon(spin)}</span>` : ''}${label}</button>`).join('')}</div>`;
    }
    // Which way (adjust): forward, back, left, or right, from where each dancer faces.
    if (def.dirs) html += `<span class="blabel">Which way</span><div class="seg" role="group" aria-label="Which way">${[['F', 'Forward'], ['B', 'Back'], ['L', 'Left'], ['R', 'Right']].map(([v, l]) =>
      `<button type="button" data-go="${v}" aria-pressed="${m.go === v}">${l}</button>`).join('')}</div>`;
    // How they hold each other (cast off). When the dance doesn't say, it's the first.
    if (def.hold) html += `<span class="blabel">Hold</span><div class="seg" role="group" aria-label="Hold">${def.hold.map(v =>
      `<button type="button" data-hold="${v}" aria-pressed="${(m.hold || def.hold[0]) === v}">${HOLDINGS[v][0]}</button>`).join('')}</div>`;
    // A ricochet (hey): the named pair bounce off each other in the middle instead of passing.
    if (def.ricochet) html += `<span class="blabel">Ricochet</span><div class="seg" role="group" aria-label="Ricochet">${[[null, 'None'], ['robins', whoName('robins')], ['larks', whoName('larks')]].map(([v, l]) =>
      `<button type="button" data-rico="${v}" aria-pressed="${(m.rico || null) === v}">${l}</button>`).join('')}</div>`;
    if (def.amount) html += `<label for="bAmt">${def.amount === 'places' || def.amount === 'steps' ? 'How far' : def.amount === 'hands' ? 'Hands' : 'Amount'}</label>
      <div class="amtrow"><select id="bAmt">${AMOUNTS[def.amount].map(([v, l]) => `<option value="${v}"${m.amt === v ? ' selected' : ''}>${l}</option>`).join('')}</select>${dial(def, m)}</div>`;
    html += `</div>`;
  } else {
    html += `<div class="bgrid"><label for="bText">${k && k.subs ? 'Name' : 'Line'}</label><input id="bText" type="text">`;
    if (k && k.subs) html += `<label for="bSubs">Parts</label><textarea id="bSubs" rows="${Math.max(2, k.subs.length)}" spellcheck="false" aria-describedby="bSubsHint"></textarea><span></span><span class="small" id="bSubsHint">One part to a line, with its beats: (2) Neighbors pull by right. The move's beats are its parts' beats.</span>`;
    html += `</div>`;
  }
  html += `<div class="bgrid"><span class="blabel">Beats</span><div class="stepper"><button type="button" id="bLess" aria-label="One beat fewer">−</button><input id="bBeats" type="number" inputmode="numeric" min="1" max="64" step="1" value="${beats}" aria-label="Beats"><button type="button" id="bMore" aria-label="One beat more">+</button></div></div>`;
  const into = editor.addTo != null && floorDance.written.parts[editor.addTo] ? editor.addTo : playingPart();
  // A move in the dance can be changed into another (Nicole: "a better way to edit existing moves, especially for moves
  // that don't import cleanly"), keeping its beats; and replaced with a move set up beforehand, its settings and all.
  const held = editing && editor.held;
  if (editing) html += `<div class="bgrid"><label for="bChange">Change to</label><select id="bChange"><option value="">${def ? 'Another move…' : 'Choose a move…'}</option>${CATEGORIES.map(c => {
    const ds = POOL.filter(d => d.cat === c.id); return ds.length ? `<optgroup label="${c.name}">${ds.map(d => `<option value="${POOL.indexOf(d)}">${d.label}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div>`;
  if (held) html += `<div class="bheld" role="status">Set up: <b>(${held.beats}) ${sayMove(held.def, held.m).replace(/</g, '&lt;')}</b><button type="button" class="primary" id="bReplace">Replace this move with it</button></div>`;
  html += editing ? `<div class="bactions"><button type="button" id="bRemove">Remove</button><button type="button"${held ? '' : ' class="primary"'} id="bDone">Done</button></div>`
    : `<div class="bactions"><span class="bdrag" id="bDrag" title="Drag into a part">⠿ Drag into a part</span><select id="bPart" aria-label="Part to add it to">${floorDance.written.parts.map((p, i) => `<option value="${i}"${i === into ? ' selected' : ''}>${p.name}</option>`).join('')}</select><button type="button" class="primary" id="bAdd">Add to ${floorDance.written.parts[into] ? floorDance.written.parts[into].name : ''}</button></div>
       ${editor.added ? `<div class="bnote" role="status">${editor.added}</div>` : ''}`;
  editor.added = null;
  box.innerHTML = html;
  if ($('bPrevBox')) { bPrevCanvas.setAttribute('aria-label', `Preview of ${def.label}`); $('bPrevBox').appendChild(bPrevCanvas); }
  box.querySelector('.bhead').className = `bhead cat${cat}`;
  $('bLine').textContent = `(${beats}) ${def ? sayMove(def, m) : roleWords(k.text)}`;

  // Apply a change: to the selected figure straight away, or to the move being set up.
  const apply = (nm, nb) => {
    if (editing) {
      const placed = def ? newCall(def, nm, nb) : { ...k, beats: nb };
      floorDance.written.parts[sel.part].calls[sel.index] = placed;
      commit(true);
    } else { editor.adding = { def, m: nm, beats: nb }; renderBuilder(); }
  };
  if ($('bWho')) $('bWho').onchange = e => {
    if (e.target.value === 'custom') { whoCustomOpen = builderKey(); renderBuilder(); const w = $('bWhoText'); if (w) { w.focus(); w.select(); } return; }
    whoCustomOpen = null; if (e.target.value) apply({ ...m, who: e.target.value, whoText: undefined }, beats);
  };
  if ($('bWhoText')) $('bWhoText').onchange = e => { const w = e.target.value.trim(); if (w) apply({ ...m, who: 'custom', whoText: w }, beats); };
  box.querySelectorAll('.seg button[data-who]').forEach(b => (b.onclick = () => { whoCustomOpen = null; apply({ ...m, who: b.dataset.who, whoText: undefined }, beats); }));
  box.querySelectorAll('.seg button[data-side]').forEach(b => (b.onclick = () => apply({ ...m, side: b.dataset.side === 'null' ? null : b.dataset.side }, beats)));
  box.querySelectorAll('.seg button[data-go]').forEach(b => (b.onclick = () => apply({ ...m, go: b.dataset.go }, beats)));
  box.querySelectorAll('.seg button[data-hold]').forEach(b => (b.onclick = () => apply({ ...m, hold: b.dataset.hold }, beats)));
  box.querySelectorAll('.seg button[data-rico]').forEach(b => (b.onclick = () => apply({ ...m, rico: b.dataset.rico === 'null' ? null : b.dataset.rico }, beats)));
  // A move being set up takes the time its new distance needs (Ryan: half as far, half as long), unless its beats were
  // changed by hand. One already in the dance keeps its beats, which the rest of its part is counted around.
  if ($('bAmt')) $('bAmt').onchange = e => { const nm = { ...m, amt: +e.target.value }; apply(nm, !editing && beats === usualFor(def, m) ? usualFor(def, nm) : beats); };
  if ($('bText')) { $('bText').value = roleWords(k.text); $('bText').onchange = () => { k.text = $('bText').value.trim() || k.text; commit(true); }; }
  if ($('bSubs')) {
    $('bSubs').value = k.subs.map(q => `(${q.beats}) ${roleWords(q.text)}`).join('\n');
    $('bSubs').onchange = () => {
      const subs = $('bSubs').value.split('\n').map(l => l.trim().match(/^\(\s*(\d+(?:\.\d+)?)\s*\)\s*(.+)$/)).filter(Boolean).map(q => ({ beats: Number(q[1]), text: q[2].trim() }));
      if (!subs.length) return;
      k.subs = subs; k.beats = subs.reduce((n, q) => n + q.beats, 0); commit(true);
    };
  }
  // Beats: − and + step by one; or type the number (1 to 64), taken when you press Enter or leave the box.
  const setBeats = (n, refocus) => {
    n = Math.round(Number(n));
    if (!Number.isFinite(n) || n < 1) { $('bBeats').value = beats; return; }
    n = Math.min(64, n);
    if (n !== beats) apply(m, n); else $('bBeats').value = n;
    if (refocus && $('bBeats')) $('bBeats').focus();
  };
  $('bLess').onclick = () => setBeats(beats - 1);
  $('bMore').onclick = () => setBeats(beats + 1);
  $('bBeats').onchange = e => setBeats(e.target.value, document.activeElement === e.target);
  $('bBeats').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); setBeats(e.target.value, true); } };
  $('bBeats').onfocus = e => e.target.select();
  $('bClose').onclick = closeCard;
  if ($('bPrevMove')) { $('bPrevMove').onclick = () => flipMove(def, -1); $('bNextMove').onclick = () => flipMove(def, 1); }
  if ($('bDone')) $('bDone').onclick = closeCard;
  if ($('bPart')) $('bPart').onchange = e => { editor.addTo = +e.target.value; $('bAdd').textContent = `Add to ${floorDance.written.parts[editor.addTo].name}`; };
  dragToClose($('bHandle'), box);
  if ($('bExplore')) $('bExplore').onclick = () => openExplorer(def, m, beats);
  // (Removing a move, or closing its card, brings back the one being set up.)
  if (editing) $('bRemove').onclick = () => { floorDance.written.parts[sel.part].calls.splice(sel.index, 1); editor.sel = null; if (editor.held) { editor.adding = editor.held; editor.held = null; } commit(true); };
  if ($('bReplace')) $('bReplace').onclick = () => { const h = editor.held; floorDance.written.parts[sel.part].calls[sel.index] = newCall(h.def, h.m, h.beats); editor.held = null; commit(true); };
  if ($('bChange')) $('bChange').onchange = e => {
    const nd = POOL[+e.target.value]; if (!nd) return;
    // (Keeping who dances it, and the hand or way round, where the new move takes them.)
    const nm = { ...nd.d };
    if (m && nd.who && nd.who.includes(m.who)) nm.who = m.who;
    if (m && m.who === 'custom' && nd.who && typeof nd.say === 'string' && /^\{who\}\s/.test(nd.say)) { nm.who = 'custom'; nm.whoText = m.whoText; }
    if (m && nd.side && m.side && def && def.side === nd.side) nm.side = m.side;
    floorDance.written.parts[sel.part].calls[sel.index] = newCall(nd, nm, beats); commit(true);
  };
  else {
    $('bAdd').onclick = () => addMove(+$('bPart').value, newCall(def, m, beats), !phone);
    $('bDrag').addEventListener('pointerdown', e => startDrag(e, 'pool', { def, m, beats, el: $('bDrag') }));
  }
}

function playingPart() {
  const c = floorDance.danced, local = c.perPass ? dancePlayer.beat - passAt(dancePlayer.beat) * c.perPass : 0;
  return Math.max(0, c.parts.findIndex(p => local >= p.t0 && local < p.t1));
}
// Add a move to the end of a part. On a computer the card stays open on the same move (to add more); on a phone
// it closes, back to where you were in the list.
function addMove(pi, k, keepOpen) {
  const calls = floorDance.written.parts[pi].calls;
  calls.push(k);
  editor.sel = null; editor.addTo = pi;
  if (keepOpen) editor.added = `Added to ${floorDance.written.parts[pi].name} ✓`; else editor.adding = null;
  commit(true);
}
// The card is a sheet from the bottom wherever the whole page scrolls (phones, narrow windows).
const SHEET = matchMedia('(max-width: 1000px), (max-height: 560px)');
const cardIsSheet = () => SHEET.matches;
SHEET.addEventListener('change', () => renderBuilder());
function closeCard() { const back = editor.sel && editor.held; editor.sel = null; editor.adding = back || null; editor.held = null; renderRows(); }
// The move before or after this one in the list as it's shown (search included), skipping repeats.
function flipMove(def, step) {
  readyPool();
  const labels = [...new Set([...document.querySelectorAll('#pool .chip')].map(c => c.dataset.label))], i = labels.indexOf(def.label);
  const next = POOL.find(d => d.label === labels[(i + step + labels.length) % labels.length]);
  if (!next) return;
  editor.adding = { def: next, m: { ...next.d }, beats: usualFor(next) };
  renderBuilder();
  const chip = document.querySelector(`#pool .chip.cur`);
  if (chip && !cardIsSheet()) chip.scrollIntoView({ block: 'nearest' });
}
// On a phone, pull the card down by its handle (or its title) to close it.
function dragToClose(handle, box) {
  if (!handle || !cardIsSheet()) return;
  for (const el of [handle, box.querySelector('.bhead strong')]) el.addEventListener('pointerdown', e => {
    const y0 = e.clientY; let dy = 0;
    const move = ev => { dy = Math.max(0, ev.clientY - y0); box.style.transform = `translateY(${dy}px)`; };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      box.style.transform = ''; if (dy > 70) closeCard(); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  });
}
// (Only a tap that starts on the dimmed page closes the card: the click that follows the tap opening it lands there too.)
let scrimDown = false;
$('cardScrim').onpointerdown = () => { scrimDown = true; };
$('cardScrim').onclick = () => { if (scrimDown) closeCard(); scrimDown = false; };
$('poolHelpBtn').onclick = () => { const h = $('poolHelp'); h.hidden = !h.hidden; $('poolHelpBtn').setAttribute('aria-expanded', String(!h.hidden)); };

// The little dance on the card, once each frame.
function stepPreview(dt, bps) {
  if (!editor.preview || $('builder').hidden || !$('bPrev')) return;
  editor.preview.clock += dt * bps * 0.75; drawPreview($('bPrev'), editor.preview, loopAt(editor.preview));
}

// On a phone the move card slides up from the bottom of the screen on its own, so it lives outside the editor: tapping a
// move in the part rows opens it even while the editor is folded away (watching). Elsewhere it sits in the editor.
// (A tap that opens the card is followed by the phone's own click where the finger was, which can land on the card that
// just slid up under it, on Explore, say: the card ignores clicks for a moment after it opens.)
let lastDown = null;
document.addEventListener('pointerdown', e => { lastDown = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
$('builder').addEventListener('click', e => {
  const d = lastDown, shown = editor.shownAt || 0;
  if (d && d.t < shown && performance.now() - shown < 600 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 24) { e.stopPropagation(); e.preventDefault(); }
}, true);
const builderHome = $('builder').parentNode, builderNext = $('builder').nextSibling;
const placeBuilder = () => { if (PHONE.matches) document.body.appendChild($('builder')); else if ($('builder').parentNode !== builderHome) builderHome.insertBefore($('builder'), builderNext); };
placeBuilder();
PHONE.addEventListener('change', placeBuilder);
