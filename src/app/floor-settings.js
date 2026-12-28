for (const p of PLACES) if (HALLS[p.hall]) HALLS[p.hall].name = hallName(p);   // (written once, with the place)
$('view3d').addEventListener('change', show3D);
for (const id of ['view3dBtn', 'learn3d']) $(id).onclick = () => { $('view3d').checked = !$('view3d').checked; $('view3d').dispatchEvent(new Event('change')); };
// The dance hall is chosen in ☰ Menu › Dance floor; the button on the floor goes there.
// What Automatic has settled on, under Graphics in the menu.
function gfxSay() { const n = floor3.level(), l = GFX.levels[n]; $('gfxNote').textContent = $('gfx').value === 'auto' ? `Automatic picks what this device can draw smoothly${floor3.on ? `. Now: ${l.name}` : ''}` : { simple: 'For a slow device: no reflections, and a coarser picture', standard: 'Reflections in polished floors', high: 'Soft reflections, light from every lamp, soft shadows and a glow', best: 'As High, with more lights, more shadows and finer detail. For a fast computer' }[$('gfx').value]; }
const hallShow = () => { const h = HALLS[$('hall').value]; $('hallAboutRow').hidden = !h; $('hallNightRow').hidden = floor3.nightBtn.hidden = !(h && h.night); floor3.nightBtn.setAttribute('aria-pressed', String(hallDark($('hall').value))); $('hallNote').textContent = h ? h.about : 'The room round the dancers in the 3D view'; floor3.el.classList.toggle('inhall', !!h); floor3.el.querySelector('[data-view="door"]').hidden = !h; floor3.el.querySelector('[data-view="sea"]').hidden = !(h && h.scene); if (!h && floor3.view === 'door' || !(h && h.scene) && floor3.view === 'sea') floor3.look('hall'); };
$('hall').addEventListener('change', () => { hallShow(); draw(); if (state.c) detailView.reset(); }); $('hallNight').addEventListener('change', () => { hallShow(); draw(); }); for (const id of ['gfx', 'shine']) $(id).addEventListener('change', () => { draw(); gfxSay(); }); hallShow(); gfxSay();
show3D();
{
  let drag = null;
  canvas.addEventListener('pointerdown', e => { if (state.zoom > 1) drag = { y: e.clientY, from: floorCentre(state.c.bounds), moved: false }; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    drag.moved = true;
    state.panY = drag.from + dy / view(canvas, state.c.bounds).s;
    draw();
  });
  const end = () => { if (drag && drag.moved) state.dragged = true; drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}
canvas.addEventListener('click', e => {
  if (state.dragged) { state.dragged = false; return; }   // (the end of dragging the floor along, not a tap on a dancer)
  const r = canvas.getBoundingClientRect(), v = view(canvas, state.c.bounds), mx = e.clientX - r.left, my = e.clientY - r.top;
  let best = null, bestD = 0.45 * v.s;
  for (const d of state.c.dancers) {
    const p = Contra.poseAt(state.c, d.id, state.t), dd = Math.hypot(v.X(p.x) - mx, v.Y(p.y) - my);
    if (dd < bestD) { bestD = dd; best = d; }
  }
  followDancer(best);
});
// (Tapping the other dancer of the couple being followed follows them instead; tapping the same dancer again stops.)
function followDancer(best) {
  if (best && best.couple === state.highlight && best.id !== state.focusId) state.focusId = best.id;
  else { state.highlight = best && best.couple !== state.highlight ? best.couple : null; state.focusId = state.highlight ? best.id : null; }
  if (state.highlight) state.panY = null;   // (zoomed in, the floor follows the couple)
  showJourney(); draw();
}
