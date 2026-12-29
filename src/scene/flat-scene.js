// ---------- The flat floor's scene ----------
// Everything that's in the picture of the floor from above at a moment, for Renderer2D. Bodies aren't worked out for it: the dancers are the dance and the beat (Contra.poseAt, feetAt and handsAt say the rest).
//   flatSceneAt(c, t, q, camera, on): the dance `c` at beat `t`.
//   q: what to show, as the app asks for it: full (the whole floor, with its hands-fours unless `fours` is false, and the words round it), bounds, focus (the couple followed), trail or trailFrom, trailOf,
//      feet, hands, fives, hats, tags, puzzled, and mine (`names`: say what saved dancers are called; `primary` and `partner`: which of them are You and your Partner).
//   on: the picture itself: size ({ w, h, dpr }: how big, and how many of the screen's own points to each), colors, and side (true where the lines run across the hall, past the band).
function flatSceneAt(c, t, q, camera, { size, colors, side = false }) {
  const bounds = q.bounds || c.bounds;
  return { c, t, q, size, colors, side, bounds, camera: camera.aim({ ...size, c, t, focus: q.focus, bounds }), fours: q.full && q.fours !== false ? foursAt(c, t) : [], outs: q.full ? outsAt(c, t) : [] };
}
