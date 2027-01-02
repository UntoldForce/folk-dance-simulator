// ----- 3D on the floor and in Learn: one setting (☰ Menu › Dance floor), and a button on each -----
var floor3 = new View3D(canvas.parentElement, { before: $('nerds'), keep: 'contra.view3d.from', night: () => { settings.set('hallNight', !settings.hallNight); }, onLevel: () => gfxSay(), onPick: id => (clothes.pick(id) ? null : followDancer(id && floorDance.danced.dancers.find(d => d.id === id))),
  // (Through someone's eyes: somebody has to be followed.)
  onView: v => { if (v === 'eyes' && floorDance.danced && !floorDance.couple && floor3 && floor3.on) followDancer(floorDance.danced.dancers[Math.floor(floorDance.danced.dancers.length / 2)]); } });
// If the graphics aren't ready (a page opened in the background, or a busy device), it's flat for now and tries again: a few times by itself,
// and whenever the page is looked at again.
const late3D = { note: $('view3dNote').textContent, title: $('view3dBtn').title, tries: 0, timer: 0, want: false };
late3D.again = () => { clearTimeout(late3D.timer); if (!late3D.want || floor3.on) return; settings.forNow('view3d', true); show3D(); if (floor3.on) petShow(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) late3D.again(); });
const show3D = () => {
  const on = settings.view3d, ok = floor3.show(on); learn.show3D(on && ok); parts.ifHere('moves', () => moveLab.show3D(on && ok));
  if (!ok) { settings.forNow('view3d', false); $('view3dNote').textContent = 'This browser or device can’t draw 3D, so the floor stays as it is'; if (late3D.tries < 6) late3D.timer = setTimeout(late3D.again, 300 * 2 ** late3D.tries++); }
  else if (late3D.want) $('view3dNote').textContent = late3D.note; late3D.want = !ok;
  for (const id of ['view3dBtn', 'learn3d']) { $(id).setAttribute('aria-pressed', String(settings.view3d)); if (!ok) { $(id).disabled = true; $(id).title = $('view3dNote').textContent; } else if ($(id).disabled) { $(id).disabled = false; $(id).title = late3D.title; } }
  canvas.parentElement.classList.toggle('in3d', settings.view3d); $('learnFloor').classList.toggle('in3d', settings.view3d); setZoom(floor2.camera.zoom);
};
