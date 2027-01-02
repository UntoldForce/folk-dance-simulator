// ---------- The camera ----------
// Where the dance is watched from. A camera knows its view (one of V3_VIEWS), how far it's been turned (`yaw`) and tipped (`tip`) from there by hand, how close it is (`zoom`), and where it
// is this moment (`now`), so that it can glide to a new place instead of jumping. It doesn't know what it's filming until it's asked, nor who draws the picture.
// A place is { eye, at, tan, asp }: where it stands, what it looks at, half the height it takes in a meter away, and the picture's shape (wide over tall); `who`: whose eyes it's looking through.
class Camera {
  constructor(view = 'hall') { this.view = view; this.yaw = 0; this.tip = 0; this.zoom = 1; this.now = null; this.settled = false; }
  // From another place, straight on again.
  look(view) { this.view = view; this.yaw = this.tip = 0; this.zoom = 1; }
  nearer(k) { this.zoom = Math.max(0.5, Math.min(5, this.zoom * k)); }
  turn(yaw, tip) { this.yaw += yaw; this.tip = Math.max(-1.4, Math.min(1.4, this.tip + tip)); }
  // Dragged by so many pixels: round the dancers, or, from among them, looking about.
  drag(dx, dy) { const inside = /eyes|door/.test(this.view), k = inside ? 0.004 : 0.007; this.turn((inside ? 1 : -1) * dx * k, dy * k); }
  // The next picture is of something else: go straight there.
  cut() { this.now = null; }

  // Where it wants to be: far enough back that everyone fits, however the page is shaped. (`shot`: c, t, people, bounds, hall, focus, focusId, and asp, the picture's shape.)
  aim({ c, t, people, bounds: b, hall, focus, focusId, asp }) {
    const tan = Math.tan(this.view === 'eyes' ? 0.56 : 0.36), who = people.find(f => f.d.id === focusId) || (focus && people.find(f => f.d.couple === focus)) || people[Math.floor(people.length / 2)];
    if (this.view === 'eyes' && who) {
      let sx = 0, sy = 0, X = 0, Y = 0; const N = 5; for (let i = -N; i <= N; i++) { const p = Contra.poseAt(c, who.d.id, Math.max(0, Math.min(c.total, t + i * 0.12))); sx += Math.cos(p.a); sy += Math.sin(p.a); X += p.x; Y += p.y; }
      const a = Math.atan2(sy, sx) + this.yaw, n = 2 * N + 1, z = 1.6 * who.s, e = [X / n * 0.4 + who.x * 0.6, Y / n * 0.4 + who.y * 0.6, z]; return { eye: e, at: [e[0] + Math.cos(a), e[1] + Math.sin(a), z - 0.14 + this.tip], tan: tan / Math.sqrt(this.zoom), who, asp };
    }
    if (this.view === 'door' && hall) {   // (a few steps in, past the end of the dancers, looking up the room to the band)
      const rx = hall.W * 0.3, ry = Math.max(0.6 + 0.6 * (hall.h.foot || 0) - hall.L, -hall.deep - 6.5), [x, y] = hall.at(rx, ry), a = Math.atan2(1 - ry, -hall.W * 0.42) + hall.turn + this.yaw, e = [x, y, 2.3]; return { eye: e, at: [x + Math.cos(a), y + Math.sin(a), 2.3 + 0.03 + this.tip], tan: Math.min(1.05, Math.max(0.46, 0.62 / asp)) / Math.sqrt(this.zoom), asp }; }
    if (this.view === 'band') {   // (just in front of the stage; and on a narrow screen farther back and higher, over the dancers' heads, so that the band fits)
      const on = bandStage(hall || null), [x, y] = on ? on.at(on.x, on.y + 0.3) : [(b.minX + b.maxX) / 2, b.maxY + 2.9], wideAs = 0.52, d = Math.max(3.1, Math.min(8.5, 2.75 / (wideAs * asp))) / this.zoom, yaw = (on ? on.turn : 0) - Math.PI / 2 + this.yaw, tip = Math.max(0.03, Math.min(1.5, 0.16 + 0.05 * Math.max(0, d * this.zoom - 3.1) + this.tip)), m = [x, y, (on ? on.z : 0.32) + 0.92];
      return { eye: V3.add(m, [Math.cos(yaw) * Math.cos(tip), Math.sin(yaw) * Math.cos(tip), Math.sin(tip)], d), at: m, tan: wideAs, asp }; }
    if (this.view === 'sea' && hall && hall.h.scene) return hall.h.scene.from(hall, this, tan, asp);
    const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2, wide = asp > 1.15, long = b.maxY - b.minY > b.maxX - b.minX; let base = { hall: wide && long ? [-0.22, 0.44] : [-Math.PI / 2 + 0.35, 0.55], caller: [Math.PI / 2, 0.4], above: [-Math.PI / 2, 1.42] }[this.view] || [-1.2, 0.5];
    if (hall && hall.side) base = { hall: wide ? [Math.PI + 0.24, 0.29] : [-Math.PI / 2 - 0.4, 0.55], caller: [0, 0.4], above: [wide ? Math.PI : -Math.PI / 2, 1.42] }[this.view] || base;   // (sideways: facing the band, so that the head of the set is on the left)
    if (hall && hall.h.look) base = hall.h.look[this.view === 'hall' && !wide ? 'tall' : this.view] || base;
    const yaw = base[0] + this.yaw, tip = Math.max(0.06, Math.min(1.5, base[1] + this.tip)), f = [Math.cos(yaw) * Math.cos(tip), Math.sin(yaw) * Math.cos(tip), Math.sin(tip)], r = [-Math.sin(yaw), Math.cos(yaw), 0], up = V3.cross(f, r);
    const mid = [cx, cy + (hall && hall.h.look && this.view === 'hall' && wide ? hall.h.look.aft : 0), hall && hall.h.look && this.view !== 'above' ? hall.h.look.up : 0.8]; let d = 1;
    for (const x of [b.minX, b.maxX]) for (const y of [b.minY, b.maxY]) for (const z of [0, 1.9]) { const v = V3.sub([x, y, z], mid), n = V3.dot(v, f); d = Math.max(d, n + Math.abs(V3.dot(v, r)) / (tan * asp * 0.93), n + Math.abs(V3.dot(v, up)) / (tan * 0.82)); }
    d /= this.zoom;
    // (Closer in, with a couple followed: the camera goes along with them.)
    const pair = focus && people.filter(z => z.d.couple === focus); if (pair && pair.length && this.zoom > 1.05) { const k = ease3((this.zoom - 1) / 0.6); mid[0] = lerp3(cx, (pair[0].x + pair[pair.length - 1].x) / 2, k); mid[1] = lerp3(cy, (pair[0].y + pair[pair.length - 1].y) / 2, k); }
    return { eye: V3.add(mid, f, d), at: mid, tan, asp };
  }
  // Part of the way to `goal`, `gap` thousandths of a second after the last picture: where it is now. (Straight there from another view or another pair of eyes, in anybody's eyes, or after a rest; and wherever
  // it's put, `put`, when somebody else is moving it.) `settled`: it has arrived, so if nothing else moves, nor need the picture.
  glide(goal, gap, put = false) {
    const from = this.view + (goal.who ? goal.who.d.id : ''), was = this.now, go = !put && was && was.view === from && this.view !== 'eyes' && gap < 400, k = Math.min(1, gap / 130), part = n => (go ? was[n].map((v, i) => lerp3(v, goal[n][i], k)) : goal[n]), at = { ...goal, eye: part('eye'), at: part('at') };
    this.settled = [0, 1, 2].every(i => Math.abs(at.eye[i] - goal.eye[i]) + Math.abs(at.at[i] - goal.at[i]) < 0.004); this.now = { ...at, view: from }; return at;
  }
  // From the room to the picture, as the graphics card wants it: 16 numbers. `z`: how far it can see.
  static matrix(A, z = 90) {
    const f = V3.norm(V3.sub(A.eye, A.at)), r = V3.norm(V3.cross([0, 0, 1], f)), u = V3.cross(f, r), n = 0.06, a = 1 / (A.tan * A.asp), b = 1 / A.tan, k = (z + n) / (n - z), m = 2 * z * n / (n - z), t = [r, u, f].map(v => -V3.dot(v, A.eye));
    const row = (v, w) => [v[0], v[1], v[2], w], R = row(r, t[0]).map(v => v * a), U = row(u, t[1]).map(v => v * b), D = row(f, t[2]), out = new Float32Array(16); for (let i = 0; i < 4; i++) { out[i * 4] = R[i]; out[i * 4 + 1] = U[i]; out[i * 4 + 2] = D[i] * k + (i === 3 ? m : 0); out[i * 4 + 3] = -D[i]; } return out;
  }
}
