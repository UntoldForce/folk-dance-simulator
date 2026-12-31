// ----- What a player's hands do, from the notes -----
// A `Line` is what one hand (or one person) plays in a song, as moments: `on` when each begins, in beats, `off` when it stops, and its lowest, highest and middle note. Everything here is
// worked out from the beat alone, so the band can be looked at any moment, forward or back, and always plays what's heard.
const wave = u => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));
class Line {
  constructor(notes, beats) {
    const all = [...notes].sort((a, b) => a.t - b.t), B = Score.BEAT, g = this.g = []; this.beats = beats; this.kept = {};
    for (const n of all) { const q = g[g.length - 1], on = n.t / B, off = (n.t + n.d) / B; if (q && on - q.on < 0.045) { q.off = Math.max(q.off, off); q.lo = Math.min(q.lo, n.m); q.hi = Math.max(q.hi, n.m); q.v = Math.max(q.v, n.v); q.all.push(n.m); } else g.push({ on, off, lo: n.m, hi: n.m, v: n.v, all: [n.m] }); }
    for (const q of g) q.mid = q.all.reduce((s, m) => s + m, 0) / q.all.length;
  }
  get none() { return !this.g.length; }
  // Which moment it is: the last one that has begun (-1 before the first), when that was and when the next one is. (After the last one comes the first again.)
  at(b) { const g = this.g; let lo = 0, hi = g.length; while (lo < hi) { const m = (lo + hi) >> 1; if (g[m].on <= b + 1e-6) lo = m + 1; else hi = m; } const i = lo - 1; return { i, q: g[i], since: i < 0 ? 99 : b - g[i].on, next: g[i + 1], to: (g[i + 1] ? g[i + 1].on : g.length ? g[0].on + this.beats : b + 99) - b }; }
  // A number for each moment, gliding from one to the next so as to be there in time. `lead`: how many beats ahead it sets off.
  glide(b, of, lead = 0.3) { const g = this.g; if (!g.length) return of(null); const { i, q, next, to } = this.at(b), n = next || g[0], v = of(q || g[0]), gap = i < 0 ? 1 : n.on + (next ? 0 : this.beats) - q.on, L = Math.min(lead, gap * 0.7); return to >= L ? v : v + (of(n) - v) * wave(1 - to / L); }
  // How far a finger, or a stick, is off what it strikes: 0 as it strikes and while it's held, up to 1 between.
  lift(b, held = 0.5) { if (this.none) return 1; const { i, q, since, to } = this.at(b), gap = since + to, down = i < 0 ? 0 : Math.min(Math.max(0.04, (q.off - q.on) * held), gap * 0.45), room = Math.max(0.05, gap - down), rise = Math.min(0.22, room / 2), fall = Math.min(0.26, room / 2), top = Math.min(1, room / 0.4); return top * Math.min(wave((since - down) / rise), wave(to / fall)); }
  // A strum: 1 above the strings, -1 below them, going down through them as each chord sounds and coming back up between.
  strum(b) { if (this.none) return 0.3; const { i, q, since, to } = this.at(b), T = Math.min(since + to, 0.75); if (to < 0.3 && since >= T - 1e-6) return 0.9 * Math.sin(Math.PI * (1 - to / 0.3)); return i < 0 || since >= T ? 0 : -Math.sin(2 * Math.PI * since / T) * (0.55 + 0.45 * q.v / 110); }
  // Picking: down through the string on one note, up on the next.
  pick(b) { if (this.none) return 0; const { i, since, to } = this.at(b), T = Math.min(since + to, 0.5); return i < 0 || since >= T ? 0 : Math.sin(Math.PI * (i + since / T)); }
  // 1 while they're playing, 0 when they have nothing to do for a while: ready a moment before the first note, and not put down at every rest.
  awake(b, wait = 2.5) { if (this.none) return 0; const { q, i, to } = this.at(b), quiet = i < 0 ? 99 : Math.max(0, b - q.off); return Math.max(1 - wave((quiet - wait) / 1.2), 1 - wave((to - 0.6) / 1.4)); }
  sounding(b) { const { i, q } = this.at(b); return i < 0 || this.none ? 0 : 1 - wave((b - q.off) / 0.3); }
  keep(name, make) { return this.kept[name] || (this.kept[name] = make(this.g)); }
  // A bow: how far along it touches the string (metres from the hand). Down on the strong beats and up between, as fiddlers do: where that wouldn't come out, two notes share a stroke. Longer notes, more bow.
  bow(b, least = 0.06, most = 0.44) {
    const x = this.keep('bow', g => { const way = g.map(() => 1); g.forEach((q, i) => { if (!i) return; way[i] = -way[i - 1]; const strong = Math.abs(q.on / 2 - Math.round(q.on / 2)) < 0.02; if (strong && way[i] < 0) { way[i] = 1; if (i > 1) way[i - 1] = way[i - 2]; if (i > 1 && way[i - 1] > 0) way[i - 1] = -1; } });
      const out = [0.2]; g.forEach((q, i) => { const long = Math.min((g[i + 1] ? g[i + 1].on : q.off) - q.on, q.off - q.on + 0.2), len = Math.min(0.42, 0.07 + 0.36 * long); out.push(Math.max(0, Math.min(1, out[i] + way[i] * len / 0.42))); }); return out; });
    if (this.none) return least + 0.3 * (most - least); const { i, q, since, to } = this.at(b), u = i < 0 ? x[0] : x[i] + (x[i + 1] - x[i]) * wave(since / Math.min(since + to, q.off - q.on + 0.15)); return least + (most - least) * u;
  }
  // How much air has gone through by now, in beats of sound: for bellows, which only move while there's something to hear.
  air(b) { if (this.none) return 0; const sum = this.keep('air', g => { let s = 0, end = 0; return g.map((q, i) => { const was = s; s += Math.max(0, (g[i + 1] ? Math.min(q.off, g[i + 1].on) : q.off) - q.on); return was; }); }), { i, q, since } = this.at(b); return i < 0 ? 0 : sum[i] + Math.min(since, q.off - q.on); }
}
