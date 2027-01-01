// ---------- A crowd ----------
// Up to a thousand dancers (Ryan: "large events such as Dance Flurry"). In a dance with many lines, every line does what the first one does (engine/copies.js), so only the first line's bodies are
// worked out, and everybody else is one of those bodies in another place, in clothes of their own. A thousand dancers in ten lines are about as much work as a hundred.
// `peopleAt` gives a crowd as it gives anybody: a person for each dancer. But each here is only a name, their clothes, and `b`, whose body they have; the rest is read from that body when somebody asks.
// They're as tall as the one whose body they have. A dancer somebody made (`Folk`) always has a body of their own, for they must look as they were made.
class CrowdDancer {
  constructor(d, i, look, b, dx, all) { Object.assign(this, { d, i, look, b, dx, all, lark: d.role === 'lark' }); }
  get body() { return this.all.now[this.b]; }
  get x() { return this.body.x + this.dx; } get y() { return this.body.y; }
  get hd() { const h = this.body.hd; return { x: h.x + this.dx, y: h.y, z: h.z }; }
  get M() { const M = Float32Array.from(this.body.M); for (let b = 3; b < M.length; b += 12) M[b] += this.dx; return M; }
  get hands() { const { L, R } = this.body.hands; return { L: { ...L, x: L.x + this.dx }, R: { ...R, x: R.x + this.dx } }; }
  get feet() { const f = this.body.feet, go = q => ({ ...q, x: q.x + this.dx }); return { ...f, L: go(f.L), R: go(f.R) }; }
  // The same as a plain person, for whoever draws them by themselves.
  alone() { const { d, i, look, lark } = this, round = this.body.round; return { ...this.body, ...(round ? { round: { ...round, mate: { ...round.mate, x: round.mate.x + this.dx } } } : {}), d, i, look, lark, x: this.x, hd: this.hd, M: this.M, hands: this.hands, feet: this.feet }; }
}
for (const n of ['a', 's', 'girth', 'lean', 'gaze', 'swing', 'hz', 'hipTurn', 'sway', 'palm', 'hem']) Object.defineProperty(CrowdDancer.prototype, n, { get() { return this.body[n]; } });

// Who's in it, and whose body each has: worked out when the dance or somebody's clothes change.
const crowds = new WeakMap();
function crowdOf(c) {
  let m = crowds.get(c); if (m && m.v === WARDROBE.v) return m; const one = c.one, at = new Map(one.dancers.map((d, i) => [d.id, i])), sizes = one.dancers.map(d => wearing(d)), extra = [], makers = []; m = { v: WARDROBE.v, now: [], extra };
  m.people = c.dancers.map((d, i) => { const { id, dx } = c.from[d.id], look = wearing(d); let b = at.get(id); if (look.folk) { extra.push({ id, s: look.s, skirt: !!DRAPE[look.kind] }); makers.push({ d: one.dancers[b], look }); b = one.dancers.length + extra.length - 1; }
    return new CrowdDancer(d, i, look.folk ? look : { ...look, s: sizes[b].s, girth: sizes[b].girth }, b, dx, m); });
  m.people.crowd = m; m.bodies = [...one.dancers.map((d, i) => ({ d, look: sizes[i] })), ...makers]; m.skirted = m.bodies.map(() => false); for (const f of m.people) if (DRAPE[f.look.kind]) m.skirted[f.b] = true;
  m.more = extra.map(q => q.id + q.s + q.skirt).join() || 'crowd'; crowds.set(c, m); return m;
}
function crowdAt(c, t, o) {
  const m = crowdOf(c), one = c.one, T = Math.max(0, Math.min(one.total, t)), M = motionOf(one, { ...o, crowd: true, extra: m.extra, more: m.more }), rows = M.at(T);
  const was = m.now; m.now = M.clear(armsRound(one, T, m.bodies.map(({ d, look }, i) => personAt(one, T, d, i, rows[i], look, m.skirted[i] ? M : null)), rows, M.sizes), T);
  m.now.forEach((f, i) => { f.M = was[i] ? was[i].M : new Float32Array(BONES * 12); f.hd = poseBones(f.M, f); });
  return m.people;
}

// What to draw for a crowd, for a renderer that can draw many at once, as two tables of numbers (four to a place).
//   wear: a row for each dancer, changed only when something about them does: [whose body, how far across, how faint, -], [the patterns on top and below, -, -], [thread 1], [thread 2],
//     16 colours (CLOTH), the skirt's colour, its cut (and how much it flies), its weave.
//   bodies: a row for each body, new every picture: its bones (BONES × 3), the knees and ankles (4), and how a skirt hangs from it. After those, a row for each kilt's sporran.
//   parts: who wears each part of the body mesh; skirts: who has one.
const WEAR = { body: 0, pat: 1, thread: 2, color: 4, skirt: 20, cut: 21, weave: 22, n: 23 }, BODY_ROW = { legs: BONES * 3, hem: BONES * 3 + 4, n: BONES * 3 + 5 };
// `how`: as for `dressed`; alone: those who'll be drawn by themselves.
function dressedCrowd(people, how, alone) {
  const m = people.crowd, key = [how.colors.lark, how.colors.robin, how.hats, !!how.roles, how.focus, alone.map(f => f.d.id)].join('|'); let k = m.worn;
  if (!k || k.key !== key) {
    const out = new Set(alone), wear = new Float32Array(people.length * WEAR.n * 4), parts = {}, skirts = [], hung = new Map(), B = m.bodies.length;
    people.forEach((f, i) => {
      const L = f.look, g = garmentsOf(f, how, null), at = i * WEAR.n * 4, put = (n, v) => wear.set(v, at + n * 4); put(WEAR.body, [f.b, f.dx, g.dim, 0]); put(WEAR.pat, g.pat); put(WEAR.thread, g.threads.slice(0, 3)); put(WEAR.thread + 1, g.threads.slice(3)); for (let n = 0; n < 16; n++) put(WEAR.color + n, g.C.subarray(n * 3, n * 3 + 3));
      if (out.has(f)) return; for (const n of [...g.parts, ...(g.hair ? [g.hair] : []), ...g.more]) (parts[n] = parts[n] || []).push(i);
      if (g.skirt) { put(WEAR.skirt, g.skirt.color); put(WEAR.cut, [...g.skirt.cut, g.skirt.fly]); put(WEAR.weave, g.skirt.weave); skirts.push(i); } if (L.kind === 'kilt') { hung.set(f.b, hung.get(f.b) ?? B + hung.size); put(WEAR.body, [f.b, f.dx, g.dim, hung.get(f.b)]); (parts.sporran = parts.sporran || []).push(i); } });
    k = m.worn = { key, wear, parts, skirts, hung, rows: B + hung.size, bodies: new Float32Array((B + hung.size) * BODY_ROW.n * 4), people };
  }
  m.now.forEach((f, i) => { const at = i * BODY_ROW.n * 4; k.bodies.set(f.M, at); if (!m.skirted[i]) return; const { hem, legs } = hanging(f.M, f); for (let n = 0; n < 4; n++) k.bodies.set(legs.slice(n * 3, n * 3 + 3), at + (BODY_ROW.legs + n) * 4); k.bodies.set(hem, at + BODY_ROW.hem * 4);
    if (k.hung.has(i)) k.bodies.set(hung(f.M, { cut: [...DRAPE.kilt.slice(0, 2), 1], hem: [hem[0], hem[1], hem[2], hem[3] * DRAPE.kilt[2]], legs }), k.hung.get(i) * BODY_ROW.n * 4); });
  return k;
}
