for (const p of PLACES) if (HALLS[p.hall]) HALLS[p.hall].name = hallName(p);   // (written once, with the place)
bandAtSide = c => !!c && danceAcross(HALLS[settings.hall], c);
settings.on('view3d', show3D);
for (const id of ['view3dBtn', 'learn3d']) $(id).onclick = () => settings.set('view3d', !settings.view3d);
// The dance hall is chosen in ☰ Menu › Dance floor; the button on the floor goes there.
// What Automatic has settled on, under Graphics in the menu.
function gfxSay() { const n = floor3.level(), l = GFX.levels[n]; $('gfxNote').textContent = settings.gfx === 'auto' ? `Automatic picks what this device can draw smoothly${floor3.on ? `. Now: ${l.name}` : ''}` : { simple: 'For a slow device: no reflections, and a coarser picture', standard: 'Reflections in polished floors', high: 'Soft reflections, light from every lamp, soft shadows and a glow', best: 'As High, with more lights, more shadows and finer detail. For a fast computer' }[settings.gfx]; }
const hallShow = () => { const h = HALLS[settings.hall]; $('hallAboutRow').hidden = !h; $('hallNightRow').hidden = floor3.nightBtn.hidden = !(h && h.night); floor3.nightBtn.setAttribute('aria-pressed', String(hallDark(settings.hall, settings.hallNight))); $('hallNote').textContent = h ? h.about : 'The room round the dancers in the 3D view'; floor3.el.classList.toggle('inhall', !!h); floor3.el.querySelector('[data-view="door"]').hidden = !h; floor3.el.querySelector('[data-view="sea"]').hidden = !(h && h.scene); if (!h && floor3.camera.view === 'door' || !(h && h.scene) && floor3.camera.view === 'sea') floor3.look('hall'); };
settings.on('hall', () => { hallShow(); draw(); if (state.c) detailView.reset(); }); settings.on('hallNight', () => { hallShow(); draw(); }); settings.on(['gfx', 'shine'], () => { draw(); gfxSay(); }); hallShow(); gfxSay();
show3D();
{
  let drag = null;
  canvas.addEventListener('pointerdown', e => { if (floor2.camera.zoom > 1) drag = { y: e.clientY, from: floor2.camera.middle({ c: state.c, t: dancePlayer.beat, focus: state.highlight, bounds: state.c.bounds }), moved: false }; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    drag.moved = true;
    floor2.camera.pan = drag.from + dy / floorPlace().s;
    draw();
  });
  const end = () => { if (drag && drag.moved) state.dragged = true; drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}
canvas.addEventListener('click', e => {
  if (state.dragged) { state.dragged = false; return; }   // (the end of dragging the floor along, not a tap on a dancer)
  const r = canvas.getBoundingClientRect(), v = floorPlace(), mx = e.clientX - r.left, my = e.clientY - r.top;
  let best = null, bestD = 0.45 * v.s;
  for (const d of state.c.dancers) {
    const p = Contra.poseAt(state.c, d.id, dancePlayer.beat), dd = Math.hypot(v.X(p.x) - mx, v.Y(p.y) - my);
    if (dd < bestD) { bestD = dd; best = d; }
  }
  followDancer(best);
});
// (Tapping the other dancer of the couple being followed follows them instead; tapping the same dancer again stops.)
function followDancer(best) {
  if (best && best.couple === state.highlight && best.id !== state.focusId) state.focusId = best.id;
  else { state.highlight = best && best.couple !== state.highlight ? best.couple : null; state.focusId = state.highlight ? best.id : null; }
  if (state.highlight) floor2.camera.pan = null;   // (zoomed in, the floor follows the couple)
  showJourney(); draw();
}
