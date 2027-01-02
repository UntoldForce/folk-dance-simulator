// ---------- Drawing the floor ----------
// The dance at this beat, on whichever floor is showing, and what goes along with it.
function draw() {
  const nowMs = performance.now(); if (draw.last) draw.fps = 0.9 * (draw.fps || 60) + 0.1 * (1000 / Math.max(1, nowMs - draw.last)); draw.last = nowMs;   // (how many pictures a second, for Stats for nerds)
  const ft = floorDance.couple ? followTags() : null;
  if (ft && ft.rel) { const key = ft.tags.map(q => q.id + q.text).join() + (ft.rel.out || ''); if (key !== draw.who) { draw.who = key; showWho(ft); } }
  const hall = floor3.on ? hallHere(settings.hall) : settings.hall;
  draw.shown = hall !== undefined; if (draw.shown) (floor3.on ? floor3 : floor2).draw(floorDance.danced, dancePlayer.beat, { trail: settings.trailLen, focus: floorDance.couple, focusId: floorDance.dancer, full: true, hands: settings.hands, puzzled: settings.puzzled, fours: settings.fours, fives: settings.fives, hats: settings.hats, tags: ft && ft.tags,
    band: floor3.on ? bandNow(dancePlayer.beat) : null, hall, night: settings.hallNight, hallReal: settings.hallSize === 'real', playing: dancePlayer.playing, beatFor: 60 / (tempoNow() * settings.speed) });
  if (!floor3.on) $('zoomIn').disabled = floor2.camera.zoom >= floor2.scene.camera.room - 0.01;   // grey out ＋ once it can't make the dancers bigger
  if (!$('journeyView').hidden) drawJourney();
  detailView.tick();
  parts.ifHere('nerds', () => nerdsTick());
}
