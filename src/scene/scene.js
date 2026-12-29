// ---------- The scene ----------
// Everything that's in the picture at a moment, as plain data for a renderer: who's there, posed and dressed, in which hall, watched from where. Nothing here draws.
//   sceneAt(c, t, q, camera, on): the dance `c` at beat `t`.
//   q: what to show, as the app asks for it: hall, night, bounds, hats, fives, focus and focusId (who's followed), trail…; mine (as in flat-scene.js); people: somebody else's dancers, worked out already, and place: a camera's
//      place of theirs (Waltz Break! has both).
//   on: the picture itself: size ({ w, h, dpr }: how big, and how many of the screen's own points to each), gap (thousandths of a second since the last one), colors (the page's, as '#…'), roles (everyone in their role's colour), and stage (false for just the dancers).
// It gives all that and { c, t, q, view, bounds, hall, people, dancers, band, trails, camera }: `people` are bones and places, `dancers` and `band` what to draw for them, `camera` where it is now ({ eye, at, tan, asp, who }).
function sceneAt(c, t, q, camera, { size, gap, colors, roles = false, stage = true }) {
  const asp = size.w / size.h, bounds = q.bounds || c.bounds, room = stage && bounds.maxX - bounds.minX < 40, hall = room ? hallPlace(q.hall, bounds, c, q.night) : null, people = posed(q.people || peopleAt(c, t, q));
  const goal = q.place ? { ...q.place, asp } : camera.aim({ c, t, people, bounds, hall, focus: q.focus, focusId: q.focusId, asp }), at = camera.glide(goal, gap, !!q.place), eyes = camera.view === 'eyes', rgb1 = s => rgb(s).map(v => v / 255);
  const dancers = dressed(people, { colors, hats: q.hats, roles, focus: eyes ? null : q.focus }); if (goal.who) for (const k of dancers) k.hide = k.person.d.id === goal.who.d.id;   // (not your own face, from inside it)
  return { c, t, q, size, gap, colors, roles, view: camera.view, bounds, stage: room, hall, people, dancers, band: room ? bandAt(bounds, t, bandStage(hall), camera.view !== 'caller') : [], trails: trailsAt(c, t, people, q, { ink: rgb1(colors.ink), lark: rgb1(colors.lark), robin: rgb1(colors.robin) }), camera: at };
}
