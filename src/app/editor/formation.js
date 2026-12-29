// Formation and progression live in the dance's header lines.
function setMeta(key, value) {
  const at = floorDance.written.metaLines.findIndex(([k]) => k.toLowerCase() === key.toLowerCase());
  if (at >= 0) floorDance.written.metaLines[at][1] = value; else floorDance.written.metaLines.push([key, value]);
}
// Common formations as picture buttons, grouped by kind of dance. Each picture is drawn from where the simulator
// actually starts everyone: larks as squares, robins as circles, a tick for the way each faces, the band at the top.
const FORM_PICKS = [
  ['Contra', [['improper', 'Improper'], ['becketCW', 'Becket']]],
  ['Starting in waves', [['longWavesLarksOut', 'Long waves, larks out'], ['longWavesRobinsOut', 'Long waves, robins out'], ['shortWaves', 'Short waves']]],
  ['English', [['proper', 'Proper'], ['set3Proper', 'Three-couple set']]],
  ['Square & circle', [['square', 'Square'], ['circleMixer', 'Circle mixer']]],
];
function formationIcon(key) {
  const name = Contra.FORMATIONS[key].name, c = Contra.compile(Contra.parseDance(`FormationBase: ${name}\nA1`), { lines: 1, sets: 1, passes: 1 });
  const ps = c.dancers.map(d => ({ ...c.start[d.id], lark: d.role === 'lark' })), xs = ps.map(p => p.x), ys = ps.map(p => p.y);
  const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5, span = Math.max(x1 - x0, y1 - y0);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, X = x => 24 + ((x - cx) / span) * 44, Y = y => 24 - ((y - cy) / span) * 44, r = Math.max(2.6, Math.min(5.2, 10 / span));
  const body = ps.map(p => {
    const x = X(p.x), y = Y(p.y), a = p.a || 0, tx = x + Math.cos(a) * r * 1.9, ty = y - Math.sin(a) * r * 1.9;
    const tick = `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke-width="1.4" stroke-linecap="round" class="${p.lark ? 'lk' : 'rb'}s"/>`;
    const shape = p.lark ? `<rect x="${(x - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" rx="1" class="lk"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" class="rb"/>`;
    return tick + shape;
  }).join('');
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><line x1="14" y1="2" x2="34" y2="2" class="band"/>${body}</svg>`;
}
function renderFormPicks() {
  const box = $('formPicks');
  box.innerHTML = FORM_PICKS.map(([group, list]) => `<div class="fpgroup"><span class="fplabel">${group}</span><div class="fpbtns">${list.map(([key, label]) =>
    `<button type="button" class="fpick" data-key="${key}" title="${label}: ${Contra.FORMATIONS[key].name}" aria-pressed="false"><span class="fpic"></span><span>${label}</span></button>`).join('')}</div></div>`).join('');
  for (const b of box.querySelectorAll('.fpick')) b.onclick = () => { $('formation').value = b.dataset.key; $('formation').onchange({ target: $('formation') }); };
}
// (Each picture is a little dance worked out, so they're drawn when the box they're in is first opened, or the page has time to spare.)
function drawFormPics() { for (const b of $('formPicks').querySelectorAll('.fpick')) { const q = b.querySelector('.fpic'); if (q) q.outerHTML = formationIcon(b.dataset.key); } }
function markFormPick() { for (const b of $('formPicks').querySelectorAll('.fpick')) b.setAttribute('aria-pressed', String(b.dataset.key === $('formation').value)); }
renderFormPicks();
// The pictures start folded away, to leave room for the moves; opening them is remembered.
// Formation and progression fold away under one line saying what they are (closed unless opened last time).
function setupSummary() {
  const f = $('formation'), prog = $('progression');
  $('setupSum').textContent = `${f.options[f.selectedIndex] ? f.options[f.selectedIndex].text : 'Unknown'} · ${prog.options[prog.selectedIndex].text.toLowerCase()} progression`;
  if (f.value && Contra.FORMATIONS[f.value] && setupSummary.shown !== f.value) { setupSummary.shown = f.value; $('setupPic').innerHTML = formationIcon(f.value); }
}
floorDance.on('dance', () => {
  const { said, written, danced } = floorDance, times = written.twice ? 2 : 1;   // (single, in each time through the tune)
  $('formation').value = said.formation; markFormPick();
  $('progression').value = String(Math.min(5, danced.stand ? written.progression : said.progression / times));   // (counted from the dancing, where the card doesn't say)
  setupSummary();
  $('formation').value = written.formation;   // (a Becket that doesn't say which way can be found to go counter-clockwise)
});
$('setupBox').open = recall('contra.setupBox') === 'open';
if ($('setupBox').open) drawFormPics(); else (window.requestIdleCallback || (f => setTimeout(f, 3000)))(drawFormPics);
$('setupBox').addEventListener('toggle', () => { if ($('setupBox').open) drawFormPics(); });
$('setupBox').addEventListener('toggle', () => store('contra.setupBox', $('setupBox').open ? 'open' : 'closed'));
$('formation').onchange = e => { setMeta('FormationBase', Contra.FORMATIONS[e.target.value].name); editor.sel = null; commit(true); };
$('progression').onchange = e => { setMeta('Progression', ['Single', 'Double', 'Triple', 'Quadruple', 'Quintuple'][+e.target.value - 1]); commit(true); };
$('newDance').onclick = afterAsking(() => {
  const blank = { title: 'New dance', author: '', meta: {}, metaLines: [['FormationBase', 'Duple Minor - Improper'], ['Progression', 'Single']], parts: [], warnings: [] };
  ensureParts(blank); dancePlayer.rewind(); openDance(Contra.serialize(blank));
});
$('undo').onclick = () => undoTo(history.at - 1);
$('redo').onclick = () => undoTo(history.at + 1);

settings.on(['lines', 'sets', 'passes', 'swingRate', 'flow', 'experience'], runText);
settings.on(['puzzled', 'fours', 'hands'], () => draw());
// How the pictures of moves look (docs/ICONS.md): the soft color behind them, and any color at all.
function setMoveLook() { const e = document.documentElement; e.dataset.wash = settings.washMoves ? 'on' : 'off'; e.toggleAttribute('data-mono', !settings.colorMoves); }
settings.on(['washMoves', 'colorMoves'], setMoveLook); setMoveLook();
settings.on('whoTags', () => { if (settings.whoTags && !floorDance.couple) followMiddle(); else { showJourney(); draw(); } });
settings.on('detail', () => { if (settings.detail && !floorDance.couple) followMiddle(); detailView.reset(); if (document.body.classList.contains('mode-call')) callerView.build(); requestAnimationFrame(() => { fitFloor(); draw(); }); });
const XP_NAMES = ['Clueless', 'Beginner', 'Intermediate', 'Experienced', 'Expert'];
const sayExperience = () => { const v = settings.experience; $('expVal').textContent = `${XP_NAMES[Math.round(v / 25)]} ${v}%`; };
const sayTrails = () => { const b = settings.trailLen; $('trailVal').textContent = b ? `${b} beat${b === 1 ? '' : 's'}` : 'Off'; };
settings.follow('experience', sayExperience); settings.follow('trailLen', sayTrails); sayExperience(); sayTrails();
document.addEventListener('keydown', e => {
  if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) || $('explorer').open || !$('tour').hidden || /mode-(learn|music)/.test(document.body.className)) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); undoTo(history.at + (e.shiftKey ? 1 : -1)); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); undoTo(history.at + 1); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && editor.sel) { e.preventDefault(); $('bRemove').click(); return; }
  if (e.key === 'Escape' && (editor.sel || editor.adding)) { editor.sel = null; editor.adding = null; editor.held = null; renderRows(); return; }
  if (e.key === ' ') { e.preventDefault(); setPlaying(!dancePlayer.playing); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); $('fwd').click(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); $('back').click(); }
});
