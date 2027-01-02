// ---------- The editor's buttons and keys ----------
// Its two tabs: the parts, and the words.
const TABS = [['tabEditor', 'panelEditor'], ['tabText', 'panelText']];
for (const [tab, panel] of TABS) {
  $(tab).onclick = () => {
    for (const [t, p] of TABS) { $(t).setAttribute('aria-selected', String(t === tab)); $(p).hidden = t !== tab; }
    store('contra.tab', tab);
  };
}
if (TABS.some(([t]) => t === recall('contra.tab'))) $(recall('contra.tab')).onclick();

$('run').onclick = () => { editor.sel = null; runText(); commit(true); };
$('starSave').onclick = saveDance;
// The editor and the card box: save the dance (onto its card, or as a new one), open your box, see the card's details.
$('edSave').onclick = $('textSave').onclick = () => saveDance();
$('edCopy').onclick = async () => { onCard.id = null; await saveDance(); };
$('edOpen').onclick = () => cardBox.open('box');
$('edInfo').onclick = () => cardBox.show(onCard.id);
$('undo').onclick = () => undoTo(history.at - 1);
$('redo').onclick = () => undoTo(history.at + 1);
$('poolSearch').addEventListener('input', renderPool);
settings.on('roleNames', () => { if ($('pool').children.length) renderPool(); renderRows(); });

// How the pictures of moves look (docs/ICONS.md): the soft color behind them, and any color at all.
function setMoveLook() { const e = document.documentElement; e.dataset.wash = settings.washMoves ? 'on' : 'off'; e.toggleAttribute('data-mono', !settings.colorMoves); }
settings.on(['washMoves', 'colorMoves'], setMoveLook); setMoveLook();

// The keys: undo and redo, the open move, and playing.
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
