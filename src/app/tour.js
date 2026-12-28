// ---------- First visit: a quick tour of the basics; Help has the rest ----------
// Each step lights up one part of the page (none for the welcome) and says what it's for.
const TOUR_FLOOR = ['#floor', 'The dance floor', () => { const [L, R] = roleSet().map(w => w.toLowerCase()); return $('view3d').checked ? `The number over each dancer is their couple. Squares are ${L}, and circles are ${R}.\nTap a dancer to follow their couple through the dance.` : `This is the hall from overhead, with the band at the top. Squares are ${L}, and circles are ${R}, numbered by couple.\nTap a dancer to follow their couple through the dance. The 3D button shows people dancing it.`; }];
const TOUR_TABS = 'Watch: see the dance.\nEdit: change it, or write your own.\nCall: the dance card, as a caller reads it.\nLearn: how each move is danced.\nMusic: tunes, bands, and writing your own.\nMoves: change a move, or invent one.';
const TOUR_WELCOME = [null, 'Welcome!', 'Watch, build, and call contras, English country dances, and more.\nHere’s a quick tour.'];
// (Only in 3D: the buttons aren't there on the flat floor, so the step is left out.)
const TOUR_VIEWS = ['.floorwrap .v3views', 'Look around', 'Drag the floor to look around.\nThese buttons change where you watch from, such as the caller’s place or a dancer’s own eyes. The round 3D button switches to a simpler picture from overhead.'];
const TOUR = [
  TOUR_WELCOME, TOUR_FLOOR, TOUR_VIEWS,
  ['.tbar', 'Play the dance', 'Play (or the space bar) starts the dance. ◀ ▶ (or the arrow keys) go one beat at a time.\nThe speed and the music are here too.'],
  ['#rows', 'The dance, part by part', 'Each row is a part of the dance (A1, A2, B1, B2), usually 16 beats, with a picture of each move.\nClick a move to jump to it.'],
  ['#modeSeg', 'What would you like to do?', TOUR_TABS],
  ['.dancecard', 'Change the dance', 'Click a move in the list to see it danced, set it up, and add it to a part, or drag it into a row.\nFormation sets how the dancers line up. Text shows the dance written out.'],
  ['#dancesBtn', 'Choose a dance', 'Pick a featured dance or one from your own card box, or add one: from a photo of a card, typed in, or from scratch.\n☆ saves the dance on the floor to your card box.'],
  ['#checksOpen', 'Does it work?', 'Green is fine, amber is worth a look, and red is a problem, like dancers bumping into each other.\nOpen Checks to see why.'],
  ['#menuOpen', 'Everything else', 'The menu has the settings, and Help, which explains everything and can show this tour again. Enjoy the dance!'],
];
// On a phone, a shorter tour.
const TOUR_PHONE = [
  TOUR_WELCOME, TOUR_FLOOR, TOUR_VIEWS,
  ['#playbar', 'Play the dance', 'Play starts the dance. ◀ ▶ go one beat at a time. Beside them is the move being danced.\nThe speed and the music are just above.'],
  ['#modeSeg', 'What would you like to do?', TOUR_TABS],
  ['#dancesBtn', 'Choose a dance', 'Pick a featured dance or one from your own card box, or add your own.'],
  ['#menuOpen', 'Everything else', 'The menu has the checks (does the dance work?), the settings, and Help, which can show this tour again. Enjoy the dance!'],
];
const tour = { i: 0, el: null, steps: TOUR };
function tourPlace() {
  if ($('tour').hidden) return;
  const [sel] = tour.steps[tour.i], el = sel && document.querySelector(sel), spot = $('tourSpot'), card = $('tourCard');
  const vw = window.innerWidth, vh = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
  if (!el || !el.getClientRects().length) {
    spot.classList.add('none');
    card.style.left = `${(vw - cw) / 2}px`; card.style.top = `${Math.max(16, (vh - ch) / 2)}px`;
    return;
  }
  spot.classList.remove('none');
  const r = el.getBoundingClientRect(), pad = 6, top = Math.max(4, r.top - pad), bottom = Math.min(vh - 4, r.bottom + pad);
  Object.assign(spot.style, { left: `${Math.max(4, r.left - pad)}px`, top: `${top}px`, width: `${Math.min(vw - 8, r.width + 2 * pad)}px`, height: `${Math.max(0, bottom - top)}px` });
  // The card goes below the lit-up part if it fits, otherwise above it, otherwise over its lower edge.
  const left = Math.min(Math.max(16, r.left + r.width / 2 - cw / 2), vw - cw - 16);
  const y = bottom + 10 + ch <= vh - 8 ? bottom + 10 : top - 10 - ch >= 8 ? top - 10 - ch : Math.max(8, vh - ch - 16);
  card.style.left = `${left}px`; card.style.top = `${y}px`;
}
function tourShow(i) {
  tour.i = Math.max(0, Math.min(tour.steps.length - 1, i));
  const [sel, title, text] = tour.steps[tour.i], el = sel && document.querySelector(sel);
  $('tourStep').textContent = `${tour.i + 1} of ${tour.steps.length}`;
  $('tourTitle').textContent = title;
  $('tourText').textContent = typeof text === 'function' ? text() : text;
  $('tourBack').hidden = tour.i === 0;
  $('tourNext').textContent = tour.i === tour.steps.length - 1 ? 'Done' : tour.i === 0 ? 'Show me' : 'Next';
  $('tourSkip').hidden = tour.i === tour.steps.length - 1;
  if (el && el.getClientRects().length) {
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? 'start' : 'center', behavior: 'instant' });
  }
  tourPlace();
  requestAnimationFrame(tourPlace);
  $('tourNext').focus();
}
function tourStart() { tour.steps = (PHONE.matches ? TOUR_PHONE : TOUR).filter(([sel]) => { const el = sel && document.querySelector(sel); return !sel || (el && el.getClientRects().length); });   // (the editor only in Edit)
   if ($('helpDialog').open) $('helpDialog').close(); if ($('menu').open) $('menu').close(); setPlaying(false); $('tour').hidden = false; tourShow(0); }
function tourEnd() { $('tour').hidden = true; store('contra.toured', '1'); }
$('tourNext').onclick = () => (tour.i === tour.steps.length - 1 ? tourEnd() : tourShow(tour.i + 1));
$('tourBack').onclick = () => tourShow(tour.i - 1);
$('tourSkip').onclick = tourEnd;
$('tour').addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); tourEnd(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); $('tourNext').click(); }
  else if (e.key === 'ArrowLeft' && tour.i > 0) { e.preventDefault(); e.stopPropagation(); tourShow(tour.i - 1); }
  else if (e.key === 'Tab') { const b = [...$('tour').querySelectorAll('button')].filter(x => !x.hidden); const k = b.indexOf(document.activeElement);
    e.preventDefault(); b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
});
window.addEventListener('resize', tourPlace);
window.addEventListener('scroll', tourPlace, true);
$('helpOpen').onclick = () => openBeside('helpDialog');
$('helpClose').onclick = () => $('helpDialog').close();
$('helpTour').onclick = tourStart;
$('helpRefs').onclick = () => { $('helpDialog').close(); openBeside('refsDialog'); };
// (Shown once, on a first visit, after the page has drawn. "?notour" in the address skips it.)
// (Someone opening a shared dance sees the dance first; the message over the floor offers the tour.)
if (!recall('contra.toured') && !/[?&]notour\b/.test(location.search) && !sharedIn() && !tuneIn()) setTimeout(tourStart, 700);

