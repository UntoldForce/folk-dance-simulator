// ---------- What you're doing, and the menu ----------
// (Christine's first visit, on a phone: watch first, everything else in one menu.)
// Watch · Edit · Call: what you're doing with the dance on the floor. Remembered on this device; everyone
// starts out watching (Ryan).
const DRAWERS = ['menu', 'checksDialog', 'dances'];   // the windows at the side
const MODES = { watch: 'modeWatch', edit: 'modeEdit', call: 'modeCall', learn: 'modeLearn', music: 'modeMusic', moves: 'modeMoves' };
function setMode(m, remember = true) {
  if (!MODES[m]) m = 'watch';
  for (const [k, id] of Object.entries(MODES)) { document.body.classList.toggle('mode-' + k, k === m); $(id).setAttribute('aria-pressed', String(k === m)); }
  if (remember) store('contra.mode', m);
  if (floorDance.written) { callerView.enter(m === 'call'); if (m === 'edit') readyPool(); }
  if (m === 'learn') { if (dancePlayer.playing) setPlaying(false); if (typeof layoutReady !== 'undefined') learn.enter(); }
  const here = () => document.body.classList.contains('mode-' + m);   // (by the time it has come, they may be somewhere else)
  if (m === 'music') parts.use('music', () => { if (here()) maker.enter(); }); else parts.ifHere('music', () => maker.leave());
  if (typeof layoutReady !== 'undefined') { if (m === 'moves') { if (dancePlayer.playing) setPlaying(false); parts.use('moves', () => { if (here()) moveLab.enter(); }); } else parts.ifHere('moves', () => moveLab.leave()); clothes.render(); }
  if (typeof layoutReady !== 'undefined') layoutFor(m);
  if (m !== 'edit' && STACKED.matches && remember) window.scrollTo(0, 0);   // back to the floor, or the card, from the editor below
  if (m === 'edit' && STACKED.matches && remember) requestAnimationFrame(() => document.querySelector('.side').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  requestAnimationFrame(() => { fitFloor(); if (floorDance.danced) draw(); });
}
const setEditing = on => setMode(on ? 'edit' : 'watch');
for (const [k, id] of Object.entries(MODES)) $(id).onclick = () => setMode(k);
setMode(recall('contra.mode') || 'watch', false);
$('checkDot').onclick = () => $('checksOpen').click();
// ☰ Menu: the sections of settings are pages of one window; everything else in it opens its own window.
const MENU_PAGES = Object.fromEntries([...document.querySelectorAll('#menu [data-page]')].map(b => [b.dataset.page, b]));
function openMenu(page) {
  const m = $('menu'), name = MENU_PAGES[page] ? page : '';
  for (const d of DRAWERS) if (d !== 'menu' && $(d).open) $(d).close();
  m.classList.toggle('at-page', !!name);   // (on a phone: the list, or one section)
  const shown = name || 'look';
  for (const [k, b] of Object.entries(MENU_PAGES)) { b.setAttribute('aria-current', String(k === shown)); m.querySelector(`[data-for="${k}"]`).hidden = k !== shown; }
  $('menuTitle').textContent = PHONE.matches && name ? MENU_PAGES[name].textContent.trim() : 'Menu';
  if (!m.open) m.show();
  m.scrollTop = 0;
}
for (const [k, b] of Object.entries(MENU_PAGES)) b.onclick = () => openMenu(k);
$('menuOpen').onclick = () => { if ($('menu').open) $('menu').close(); else openMenu(''); };
$('menuClose').onclick = () => $('menu').close();
$('menuBack').onclick = () => { const was = Object.keys(MENU_PAGES).find(k => MENU_PAGES[k].getAttribute('aria-current') === 'true'); openMenu(''); MENU_PAGES[was].focus(); };
for (const b of document.querySelectorAll('#menu [data-go]')) b.onclick = () => { $('menu').close(); $(b.dataset.go).click(); };

$('refsOpen').onclick = () => openBeside('refsDialog');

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

$('refsClose').onclick = () => $('refsDialog').close();
$('refsDialog').onclick = e => { if (e.target === $('refsDialog')) $('refsDialog').close(); };   // a click on the backdrop closes it
