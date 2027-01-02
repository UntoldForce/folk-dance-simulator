bandAtSide = c => !!c && danceAcross(HALLS[settings.hall], c);
settings.on('view3d', show3D);
for (const id of ['view3dBtn', 'learn3d']) $(id).onclick = () => settings.set('view3d', !settings.view3d);
// The dance hall is chosen in ☰ Menu › Dance floor; the button on the floor goes there.
// What Automatic has settled on, under Graphics in the menu.
function gfxSay() { const n = floor3.level(), l = GFX.levels[n]; $('gfxNote').textContent = settings.gfx === 'auto' ? `Automatic picks what this device can draw smoothly${floor3.on ? `. Now: ${l.name}` : ''}` : { lowest: 'For a very slow computer: no shadows, no reflections, and plain clothes and floors', simple: 'For a slow device: no reflections, and a coarser picture', standard: 'Reflections in polished floors', high: 'Soft reflections, light from every lamp, soft shadows and a glow', best: 'As High, with more lights, more shadows and finer detail. For a fast computer' }[settings.gfx]; }
const hallShow = () => { const h = HALLS[settings.hall]; $('hallAboutRow').hidden = !h; $('hallNightRow').hidden = floor3.nightBtn.hidden = !(h && h.night); floor3.nightBtn.setAttribute('aria-pressed', String(hallDark(settings.hall, settings.hallNight))); $('hallNote').textContent = hallHere.missing(settings.hall) ? 'This hall couldn’t be fetched, so it’s a plain floor for now. It comes when there’s a connection.' : h ? h.about : 'The room round the dancers in the 3D view'; floor3.el.classList.toggle('inhall', !!h); floor3.el.querySelector('[data-view="door"]').hidden = !h; floor3.el.querySelector('[data-view="sea"]').hidden = !(h && h.scene); if (!h && floor3.camera.view === 'door' || !(h && h.scene) && floor3.camera.view === 'sea') floor3.look('hall'); };
settings.on('hall', () => { hallShow(); draw(); if (floorDance.danced) detailView.reset(); }); settings.on('hallNight', () => { hallShow(); draw(); }); settings.on(['gfx', 'shine'], () => { draw(); gfxSay(); }); hallShow(); gfxSay();
show3D();
// What the floor's own settings are called, and which of them count, goes by the formation: squares across and rows of a grid, circles and
// their size, sets side by side (a fixed set has its own size), or minor sets down a tempest.
floorDance.on('dance', () => {
  const { formation } = floorDance.written, { kind } = floorDance.danced, mixer = formation === 'circleMixer';
  document.querySelector('label[for="lines"] b').textContent = mixer ? 'Circles' : kind === 'square' ? 'Squares across' : kind === 'set' ? 'Sets' : 'Lines';
  document.querySelector('label[for="sets"] b').textContent = mixer ? 'Circle size' : kind === 'square' ? 'Rows of squares' : kind === 'tempest' ? 'Minor sets' : kind === 'sicilian' ? 'Hands-fours (at least 6)' : 'Hands-fours in each line';
  $('sets').disabled = formation === 'square' || kind === 'set';
  // (A Sicilian circle is always one big circle: Lines doesn't apply.)
  $('lines').disabled = kind === 'sicilian'; $('lines').title = kind === 'sicilian' ? 'A Sicilian circle is one big circle of at least 12 couples.' : '';
});
let floorDragged = false;
{
  let drag = null;
  canvas.addEventListener('pointerdown', e => { if (floor2.camera.zoom > 1) drag = { y: e.clientY, from: floor2.camera.middle({ c: floorDance.danced, t: dancePlayer.beat, focus: floorDance.couple, bounds: floorDance.danced.bounds }), moved: false }; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    drag.moved = true;
    floor2.camera.pan = drag.from + dy / floorPlace().s;
    draw();
  });
  const end = () => { if (drag && drag.moved) floorDragged = true; drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}
canvas.addEventListener('click', e => {
  if (floorDragged) { floorDragged = false; return; }   // (the end of dragging the floor along, not a tap on a dancer)
  const r = canvas.getBoundingClientRect(), v = floorPlace(), mx = e.clientX - r.left, my = e.clientY - r.top;
  let best = null, bestD = 0.45 * v.s;
  for (const d of floorDance.danced.dancers) {
    const p = Contra.poseAt(floorDance.danced, d.id, dancePlayer.beat), dd = Math.hypot(v.X(p.x) - mx, v.Y(p.y) - my);
    if (dd < bestD) { bestD = dd; best = d; }
  }
  followDancer(best);
});
// (Tapping the other dancer of the couple being followed follows them instead; tapping the same dancer again stops.)
function followDancer(best) {
  const on = best && (best.couple !== floorDance.couple || best.id !== floorDance.dancer);
  if (on) floor2.camera.pan = null;   // (zoomed in, the floor follows the couple)
  floorDance.follow(on ? best.couple : null, on ? best.id : null);
}

// How many are dancing, under Lines and Hands-fours; and how many the hall is comfortable with, under its size.
function sayHowMany() { const q = howMany.say(floorDance.written), el = $('howMany'); $('hallSizeRow').hidden = !HALLS[settings.hall]; $('hallHolds').textContent = q.hall; if (el.textContent !== q.floor) el.textContent = q.floor; el.classList.toggle('squeeze', q.bad === 1); el.classList.toggle('toomany', q.bad === 2); }
floorDance.on('dance', sayHowMany);
// (Another hall, or its size: danced again only if a different number fit.)
settings.on(['hall', 'hallSize'], () => { if (!floorDance.danced) return; if (howMany.changed(floorDance.written)) runText(); else sayHowMany(); draw(); });
// What dances the dance again, or only draws it again.
settings.on(['lines', 'sets', 'passes', 'swingRate', 'flow', 'experience'], runText);
settings.on(['puzzled', 'fours', 'hands'], () => draw());
const XP_NAMES = ['Clueless', 'Beginner', 'Intermediate', 'Experienced', 'Expert'];
const sayExperience = () => { const v = settings.experience; $('expVal').textContent = `${XP_NAMES[Math.round(v / 25)]} ${v}%`; };
const sayTrails = () => { const b = settings.trailLen; $('trailVal').textContent = b ? `${b} beat${b === 1 ? '' : 's'}` : 'Off'; };
settings.follow('experience', sayExperience); settings.follow('trailLen', sayTrails); sayExperience(); sayTrails();
// What the roles are called, in the key under the floor.
function showRoles() {
  const [L, R] = roleSet();
  $('genderNote').hidden = settings.roleNames === 'larks'; $('larkName').textContent = L; $('robinName').textContent = R;
}
settings.on('roleNames', showRoles); showRoles();
