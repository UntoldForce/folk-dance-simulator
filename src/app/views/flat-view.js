// ---------- A dance on a canvas, seen from above ----------
// Puts the pieces together for the flat floor: a canvas on the page, its camera and its renderer. `new FlatView(canvas, { pad, side }).draw(c, t, q)` draws the dance `c` at beat `t`; what `q` can say is in
// scene/flat-scene.js. The floor, Learn, the move editor and the little pictures of moves each have one. View3D (view-3d.js) is used the same way, so any of them can swap one for the other.
//   pad: how much room to leave round the dancers, in metres (none said: a whole floor's); side: whether the band is at the side, for a dance.
class FlatView {
  constructor(canvas, { pad = null, side = () => false } = {}) { this.cv = canvas; this.camera = new FlatCamera(pad); this.renderer = new Renderer2D(canvas); this.side = side; this.scene = null; }
  get size() { const r = this.cv.getBoundingClientRect(); return { w: r.width, h: r.height, dpr: window.devicePixelRatio || 1 }; }
  draw(c, t, q = {}) { this.renderer.draw(this.scene = flatSceneAt(c, t, { feet: settings.feet, mine: folks.mine(), ...q }, this.camera, { size: this.size, colors: tokens, side: !!q.full && this.side(c) })); }
  // Where everything is on the canvas, without drawing it (what FlatCamera's `aim` gives). For tapping and dragging.
  place(c, t, { focus, bounds = c.bounds } = {}) { return this.camera.aim({ ...this.size, c, t, focus, bounds }); }
}
