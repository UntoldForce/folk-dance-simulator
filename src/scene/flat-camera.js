// ---------- The flat floor's camera ----------
// The floor seen from straight above, up the hall at the top. It knows how much room to leave round the dancers (`pad`, metres; or none said, and it's worked out for a whole floor with
// words over it), how close it is (`zoom`, 1: everybody fits), and where it's been dragged to (`pan`, metres along the set; null: it stays with whoever's followed, or in the middle).
class FlatCamera {
  constructor(pad = null) { this.pad = pad; this.zoom = 1; this.pan = null; }
  // The middle of the picture along the set, when it's zoomed in.
  middle({ c, t, focus, bounds: b }) {
    if (this.pan != null) return this.pan;
    const k = focus && c.couples.find(q => q.id === focus);
    if (k) { const a = Contra.poseAt(c, k.lark, t), r = Contra.poseAt(c, k.robin, t); if (isFinite(a.y) && isFinite(r.y)) return (a.y + r.y) / 2; }
    return (b.minY + b.maxY) / 2;
  }
  // How metres on the floor map to pixels on a picture `w` by `h`: everything in `bounds` fits, with some room around it. (`shot`: w, h, bounds, and to follow somebody c, t and focus.)
  // It gives { w, h, s, X, Y, at, closer, room }: `s` is how many pixels a metre is, X and Y (or `at`, both at once) are where a place is, `closer` is whether it's zoomed in, and `room` how far it could be here.
  aim(shot) {
    const { w, h, bounds: b } = shot, titled = !this.pad && w >= 640;
    const pad = this.pad ? { ...this.pad } : { l: 0.8, r: 0.8, t: w < 640 ? 1.3 : 1.6, b: 0.7 };   // on a phone the play bar says where you are, so the floor keeps only the key at the top
    const W = b.maxX - b.minX + pad.l + pad.r; let H = b.maxY - b.minY + pad.t + pad.b;
    let s = Math.min(w / W, h / H);
    // (In a short window, keep the strip with the move's name and the band's label clear of a couple waiting at the top.)
    const strip = Math.min(80, h / 4);
    if (titled && pad.t * s < strip) { s = Math.min(s, (h - strip) / (H - pad.t)); H += strip / s - pad.t; pad.t = strip / s; }
    let ox = (w - W * s) / 2 + pad.l * s, oy = (h - H * s) / 2 + pad.t * s;
    // Zoomed in (＋ on the floor): bigger dancers, up to the set filling the width, centred on the couple being followed or
    // wherever the floor was dragged to; the floor is dragged up and down to move along the set.
    const room = Math.min(4, Math.max(1.25, w / W / s));
    if (this.zoom > 1) {
      s = Math.min(s * this.zoom, s * room);
      ox = (w - W * s) / 2 + pad.l * s;
      const half = h / 2 / s, lo = b.minY - pad.b + half, hi = b.maxY + pad.t - half;
      const cy = lo > hi ? (b.minY + b.maxY) / 2 : Math.max(lo, Math.min(hi, this.middle(shot)));
      oy = h / 2 - (b.maxY - cy) * s;
    }
    const X = x => ox + (x - b.minX) * s, Y = y => oy + (b.maxY - y) * s;
    return { w, h, s, room, closer: this.zoom > 1, X, Y, at: p => [X(p.x), Y(p.y)] };
  }
}
