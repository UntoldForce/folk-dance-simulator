const TABS = [['tabEditor', 'panelEditor'], ['tabText', 'panelText']];
for (const [tab, panel] of TABS) {
  $(tab).onclick = () => {
    for (const [t, p] of TABS) { $(t).setAttribute('aria-selected', String(t === tab)); $(p).hidden = t !== tab; }
    store('contra.tab', tab);
  };
}
if (TABS.some(([t]) => t === recall('contra.tab'))) $(recall('contra.tab')).onclick();
setupCardImport();
$('exClose').onclick = () => $('explorer').close();
$('exMoves').onclick = async () => { const { def, m } = ex; $('explorer').close(); if (!def.made) { moveLab.basic(def.label, m); return; } await moveBox.ready(); setMode('moves'); if (moveBox.get(def.made.id)) moveLab.open(def.made.id); else moveLab.start(def.made, 'theirs'); };
$('exLearn').onclick = () => { $('explorer').close(); learn.open(ex.def.label, ex.m); };
$('refsOpen').onclick = () => openBeside('refsDialog');
$('poolSearch').addEventListener('input', renderPool);
// Settings and checks open as side panels without covering the floor; a second click on their button closes them.

for (const [open, dlg, close] of [['checksOpen', 'checksDialog', 'checksClose'], ['bulkOpen', 'dances', 'dancesClose']]) {
  $(open).onclick = () => { if ($(dlg).open) { $(dlg).close(); return; } for (const d of DRAWERS) if ($(d).open) $(d).close(); $(dlg).show(); };
  $(close).onclick = () => $(dlg).close();
}
// Escape closes the window in front.
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || document.querySelector('dialog:modal')) return;
  const open = [...DRAWERS, 'helpDialog', 'refsDialog'].map($).filter(d => d.open).sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0));
  if (open.length) open[0].close();
});
$('starSave').onclick = saveDance;
$('dancesOpen').onclick = $('nowBtn').onclick = $('dancesBtn').onclick = () => cardBox.open();
$('addNew').onclick = () => { $('cardBox').close(); $('newDance').click(); setEditing(true); $('tabEditor').click(); };
$('addText').onclick = () => { $('cardBox').close(); setEditing(true); $('tabText').click(); $('danceText').focus(); };
$('viewParts').onclick = () => setTimelineView(false);
$('viewJourney').onclick = () => setTimelineView(true);
$('journeyCanvas').addEventListener('pointerdown', journeyPointer);
if (recall('contra.view') === 'journey') setTimelineView(true);
// Jump to the start of the next time through where a couple goes out at an end or comes back in.
$('nextEnd').onclick = () => {
  const c = state.c, p = passAt(state.t), key = q => c.passes[q].outs.map(o => o.couple).sort().join();
  for (let q = p + 1; q < c.passes.length; q++) if (key(q) !== key(q - 1)) { seek(q * c.perPass); return; }
  for (let q = 1; q <= p; q++) if (key(q) !== key(q - 1)) { seek(q * c.perPass); return; }   // round to the first one
};
$('ruler').addEventListener('pointerdown', e => scrubFrom(e, null));
// On a phone, start with one line so the dancers aren't tiny (until a choice is remembered).
if (window.innerWidth < 640 && recall('contra.set.lines') == null) $('lines').value = '1';
// Hats and the pet come out for the holidays (Ryan): on from the start of December through January 3, unless someone has
// chosen for themselves; the rest of the year they're off until turned on, in ☰ Menu › Fun.
const holidays = d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 3);
$('hats').value = holidays(new Date()) ? 'mixed' : 'none'; $('pet').checked = holidays(new Date());
$('funNote').textContent = holidays(new Date()) ? 'Hats and the pet are out for the holidays, through January 3. Turn them off, or on for good, whenever you like: your choice is remembered on this device.' : 'What you choose here is remembered on this device.';
// Remember the settings on this device.
const REMEMBERED = ['lines', 'sets', 'passes', 'tempo', 'swingRate', 'experience', 'flow', 'trailLen', 'speed', 'loop', 'music', 'melody', 'tune', 'band', 'bigHits', 'countIn', 'puzzled', 'fours', 'whoTags', 'detail', 'autoSave', 'fives', 'feet', 'view3d', 'hall', 'hallNight', 'gfx', 'shine', 'hats', 'pet', 'skyMove', 'washMoves', 'colorMoves'];
// The menu of dance halls: the places on the map that are built. The first visit starts in the Spanish Ballroom.
const hallName = p => `${p.name}, ${p.short}`;
for (const p of PLACES) if (p.hall) $('hall').add(new Option(hallName(p), p.hall, p.hall === 'glenEcho', p.hall === 'glenEcho'));
// (Once only: a flat floor chosen before 3D was how everyone starts is forgotten. From then on the choice is kept, as ever.)
if (!recall('contra.3dfirst')) { store('contra.set.view3d', 'on'); store('contra.3dfirst', 'yes'); }
for (const id of REMEMBERED) {
  const el = $(id), v = recall('contra.set.' + id), box = el.type === 'checkbox';
  if (v != null) { if (box) el.checked = v === 'on'; else el.value = v; }
  el.addEventListener('change', () => store('contra.set.' + id, box ? (el.checked ? 'on' : 'off') : el.value));
}
$('trailLen').dispatchEvent(new Event('input'));
if (!$('tune').value) $('tune').value = TUNES[0].id;   // (a tune remembered from another version)
// (Your own tunes take a moment to fetch, so if one of them was playing it's chosen once they're here.)
musicBox.ready().then(() => { const v = recall('contra.set.tune') || ''; tuneList(); if (v.startsWith('song:') && musicBox.get(v.slice(5)) || v.startsWith('set:') && musicBox.sets.get(v.slice(4))) { $('tune').value = v; tuneAbout(); } musicTwins(); });
if (!$('band').value) $('band').value = DEFAULT_BAND;
$('musicOpen').onclick = () => { $('menu').close(); setMode('music'); };
musicShow(); tuneAbout(); musicTwins();
// The Speed menu names the beats a minute each speed plays at, from the tempo in Settings (1× is the tempo itself:
// Nicole asked how fast 1× is).
function speedLabels() {
  const bpm = tempoNow(), name = { 0.25: '¼×', 0.5: '½×', 1: '1×', 1.5: '1½×', 2: '2×' };
  for (const o of $('speed').options) o.textContent = `${name[o.value] || o.value + '×'} (${Math.round(bpm * +o.value)} bpm)`;
}
$('tempo').addEventListener('input', speedLabels); $('tempo').addEventListener('change', speedLabels); speedLabels();
$('refsClose').onclick = () => $('refsDialog').close();
$('refsDialog').onclick = e => { if (e.target === $('refsDialog')) $('refsDialog').close(); };   // a click on the backdrop closes it
$('explorer').addEventListener('click', e => { if (e.target === $('explorer')) $('explorer').close(); });
$('exPlay').onclick = () => { ex.playing = !ex.playing; $('exPlay').textContent = ex.playing ? 'Pause' : 'Play'; };
$('exScrub').oninput = e => { if (!ex.pv) return; ex.playing = false; $('exPlay').textContent = 'Play'; ex.t = ex.pv.t0 + +e.target.value; };
$('followClose').onclick = () => { state.highlight = null; state.focusId = null; showJourney(); draw(); };
