// ---------- Zooming the floor (Ryan): ＋ / − on the floor; drag it up and down to move along the set ----------
state.zoom = Math.max(1, Math.min(4, +(recall('contra.zoom') || 1)));
state.panY = null;   // where the floor was dragged to (metres along the set), or null to follow the couple being followed
function floorCentre(b) {
  if (state.panY != null) return state.panY;
  if (state.highlight && state.c) { const k = state.c.couples.find(q => q.id === state.highlight);
    if (k) { const a = Contra.poseAt(state.c, k.lark, dancePlayer.beat), r = Contra.poseAt(state.c, k.robin, dancePlayer.beat); if (isFinite(a.y) && isFinite(r.y)) return (a.y + r.y) / 2; } }
  return (b.minY + b.maxY) / 2;
}
// How tall the floor may be on a phone: the screen, less what's above the floor and the play bar. Some apps show the page in a
// frame as tall as the page itself, where "the window's height" grows with the floor; then the phone's own screen height
// is used instead (and in CSS the floor is held to a shape that suits the set: no taller than 1.28 × the width).
function fitFloor() {
  const tall = innerHeight > screen.height ? screen.height - 140 : innerHeight;   // a window taller than the phone can't all be on screen
  const above = document.querySelector('.app').getBoundingClientRect().top + scrollY,   // (where the floor starts, even while Call hides it)
    bar = $('playbar').offsetHeight || 0;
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

