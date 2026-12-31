// ---------- Zooming the floor (Ryan): ＋ / − on the floor; drag it up and down to move along the set ----------
// The flat floor. (Its camera keeps how close it is, and where it's been dragged to: scene/flat-camera.js.)
const floor2 = new FlatView(canvas, { side: c => bandAtSide(c) }); floor2.camera.zoom = Math.max(1, Math.min(4, +(recall('contra.zoom') || 1)));
// Where everything on it is now.
const floorPlace = () => floor2.place(floorDance.danced, dancePlayer.beat, { focus: floorDance.couple });
// How tall the floor may be on a phone: the screen, less what's above the floor and the play bar. Some apps show the page in a
// frame as tall as the page itself, where "the window's height" grows with the floor; then the phone's own screen height
// is used instead (and in CSS the floor is held to a shape that suits the set: no taller than 1.28 × the width).
function fitFloor() {
  const tall = innerHeight > screen.height ? screen.height - 140 : innerHeight;   // a window taller than the phone can't all be on screen
  const above = document.querySelector('.app').getBoundingClientRect().top + scrollY,   // (where the floor starts, even while Call hides it)
    bar = $('playbar').offsetHeight || 0;
  // (The moves' page counts from the screen's height too. 100svh is the height with the browser's own bars showing, so nothing jumps as they come and go.)
  document.documentElement.style.setProperty('--tall', innerHeight > screen.height ? tall + 'px' : CSS.supports('height', '1svh') ? '100svh' : '100vh');
  const cap = Math.max(260, Math.round(tall - above - bar - 12));
  document.documentElement.style.setProperty('--floorCap', cap + 'px');
  if (document.body.classList.contains('mode-learn')) document.documentElement.style.setProperty('--learnTop', Math.round($('learn').getBoundingClientRect().top + scrollY) + 'px');
  if (document.body.classList.contains('mode-moves')) document.documentElement.style.setProperty('--pageTop', Math.round($('movesPage').getBoundingClientRect().top + scrollY) + 'px');
  if (document.body.classList.contains('mode-music')) document.documentElement.style.setProperty('--pageTop', Math.round($('musicPage').getBoundingClientRect().top + scrollY) + 'px');
  // On a phone the top bar sticks with only the switch showing (see the CSS).
  const tb = document.querySelector('.topbar'), seg = $('modeSeg');
  const d = seg.getBoundingClientRect().top - tb.getBoundingClientRect().top;
  document.documentElement.style.setProperty('--stickTop', STACKED.matches ? `${-Math.round(d - 3)}px` : '0px');
}
fitFloor(); window.addEventListener('resize', fitFloor); window.addEventListener('load', fitFloor);   // (again once the fonts have set the title)

