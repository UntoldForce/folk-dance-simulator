// ---------- Drawing the floor ----------
// The dance at this beat, on whichever floor is showing, and what goes along with it.
function draw() {
  const nowMs = performance.now(); if (state.lastDraw) state.fps = 0.9 * (state.fps || 60) + 0.1 * (1000 / Math.max(1, nowMs - state.lastDraw)); state.lastDraw = nowMs;
  const ft = state.highlight ? followTags() : null;
  if (ft && ft.rel) { const key = ft.tags.map(q => q.id + q.text).join() + (ft.rel.out || ''); if (key !== state.whoKey) { state.whoKey = key; showWho(ft); } }
  (floor3.on ? floor3 : floor2).draw(state.c, dancePlayer.beat, { trail: settings.trailLen, focus: state.highlight, focusId: state.focusId, full: true, hands: settings.hands, puzzled: settings.puzzled, fours: settings.fours, fives: settings.fives, hats: settings.hats, tags: ft && ft.tags,
    hall: settings.hall, night: settings.hallNight, playing: dancePlayer.playing, beatFor: 60 / (tempoNow() * settings.speed) });
  if (!floor3.on) $('zoomIn').disabled = floor2.camera.zoom >= floor2.scene.camera.room - 0.01;   // grey out ＋ once it can't make the dancers bigger
  if (!$('journeyView').hidden) drawJourney();
  detailView.tick();
  nerdsTick();
}
