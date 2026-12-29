// ---------- On a phone (Christine's first visit): watch first, everything else in one menu ----------
const PHONE = window.matchMedia('(max-width: 640px)');
$('pbPlay').onclick = () => $('play').click();
$('pbBack').onclick = () => $('back').click();
$('pbFwd').onclick = () => $('fwd').click();
$('tbMore').onclick = () => { const t = document.querySelector('.timeline'), on = t.classList.toggle('more'); $('tbMore').setAttribute('aria-expanded', String(on)); $('tbMore').textContent = on ? 'Less ▴' : 'More ▾'; };
// Watch · Edit · Call: what you're doing with the dance on the floor. Remembered on this device; everyone
// starts out watching (Ryan).
const DRAWERS = ['menu', 'checksDialog', 'dances'];   // the windows at the side
const MODES = { watch: 'modeWatch', edit: 'modeEdit', call: 'modeCall', learn: 'modeLearn', music: 'modeMusic', moves: 'modeMoves' };
const STACKED = window.matchMedia('(max-width: 1000px), (max-height: 560px)');   // the page in one column (see the CSS)
function setMode(m, remember = true) {
  if (!MODES[m]) m = 'watch';
  for (const [k, id] of Object.entries(MODES)) { document.body.classList.toggle('mode-' + k, k === m); $(id).setAttribute('aria-pressed', String(k === m)); }
  if (remember) store('contra.mode', m);
  if (floorDance.written) callerView.enter(m === 'call');
  if (m === 'learn') { if (dancePlayer.playing) setPlaying(false); if (typeof layoutReady !== 'undefined') learn.enter(); }
  if (m === 'music') maker.enter(); else maker.leave();
  if (typeof layoutReady !== 'undefined') { if (m === 'moves') { if (dancePlayer.playing) setPlaying(false); moveLab.enter(); } else moveLab.leave(); clothes.render(); }
  if (typeof layoutReady !== 'undefined') layoutFor(m);
  if (m !== 'edit' && STACKED.matches && remember) window.scrollTo(0, 0);   // back to the floor, or the card, from the editor below
  if (m === 'edit' && STACKED.matches && remember) requestAnimationFrame(() => document.querySelector('.side').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  requestAnimationFrame(() => { fitFloor(); if (floorDance.danced) draw(); });
}
const setEditing = on => setMode(on ? 'edit' : 'watch');
for (const [k, id] of Object.entries(MODES)) $(id).onclick = () => setMode(k);
setMode(recall('contra.mode') || 'watch', false);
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

