// ---------- The temporary hands-fours ----------
// For each figure, the dancers it has dancing together (Contra.compile's `fours`: the hands-four, or the four they make visiting the 2nd or 3rd neighbors, on a diagonal, in a wave across
// two hands-fours). Each is a soft outline that goes with its dancers through stars, slides and heys. Fours next to each other along a line are shaded alternately, so you can tell where one
// ends and the next begins. When the next figure puts dancers with someone else, the old outlines fade out and the new ones in over the last beats (at most SETTING_FADE) of the figure that
// takes them there; a four that stays together just stays. (What they look like is the renderer's: render/2d/.)
const SETTING_FADE = 2, HANDS_FOUR_SMOOTH = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];   // (beats; and the moments either side averaged to hold an outline steady, so a swing doesn't make it wobble)
// Going from some shapes to others, `x` of the way (0 to 1): each with how solid it is.
function shapesTo(now, then, x) {
  const kx = x * x * (3 - 2 * x), nowKeys = new Set(now.map(sh => sh.key)), thenKeys = new Set(then.map(sh => sh.key));
  return [...now.map(sh => [sh, thenKeys.has(sh.key) ? 1 : 1 - kx]), ...then.filter(sh => !nowKeys.has(sh.key)).map(sh => [sh, kx])];
}
// (Many lines, danced once: what's worked out for one of them is there beside each of the others too.)
const besides = (c, list, move) => c.copyMoves.flatMap(l => list.map(q => move(q, l.dx)));
// The outlines at a moment: { alpha, shade, points: where its dancers are }.
function foursAt(c, t) {
  if (c.one) return besides(c, foursAt(c.one, t), (q, dx) => ({ ...q, points: q.points.map(p => ({ x: p.x + dx, y: p.y })) }));
  const ks = c.calls.map((k, i) => i).filter(i => c.calls[i].t1 > c.calls[i].t0 && c.calls[i].fours);
  let at = ks.length - 1; while (at > 0 && c.calls[ks[at]].t0 > t + 1e-6) at--;
  const k0 = ks[at], k1 = ks[at + 1], cur = k0 == null ? [] : fourShapes(c, k0);
  let shapes = cur.map(sh => [sh, 1]);
  if (k1 != null) { const call = c.calls[k0], w = Math.max(0.5, Math.min(SETTING_FADE, call.t1 - call.t0)), x = (t - (call.t1 - w)) / w; if (x > 0) shapes = shapesTo(cur, fourShapes(c, k1), Math.min(1, x)); }
  return shapes.filter(([, alpha]) => alpha > 0.01).map(([sh, alpha]) => ({ alpha, shade: sh.shade, points: sh.ids.map(id => { let x = 0, y = 0; for (const dt of HANDS_FOUR_SMOOTH) { const q = Contra.poseAt(c, id, Math.max(0, Math.min(c.total, t + dt))); x += q.x; y += q.y; } return { x: x / HANDS_FOUR_SMOOTH.length, y: y / HANDS_FOUR_SMOOTH.length }; }) }));
}
// A label beside couples waiting out at the ends: it sits still beside where the couple waits, and changes with the hands-fours at each change of neighbors. { alpha, label, x, y }
function outsAt(c, t) {
  if (c.one) return besides(c, outsAt(c.one, t), (q, dx) => ({ ...q, x: q.x + dx }));
  const marks = settingMarks(c), mi = Math.max(0, marks.filter(m => m.T <= t + 1e-6).length - 1), mc = marks[mi], mn = marks[mi + 1], now = settingShapes(c, mc.p, mc.s);
  const shapes = mn && t > mn.T - mn.w ? shapesTo(now, settingShapes(c, mn.p, mn.s), Math.min(1, (t - (mn.T - mn.w)) / mn.w)) : now.map(sh => [sh, 1]);
  return shapes.filter(([sh, alpha]) => alpha > 0.01 && sh.label).map(([sh, alpha]) => ({ alpha, label: sh.label, x: sh.x, y: sh.y }));
}
// Every moment the hands-fours are set (each time through, and each change partway through), with the length of the
// move that brings the dancers there (the outlines change over it).
function settingMarks(c) {
  if (c.marks) return c.marks;
  const out = [];
  c.passes.forEach((pass, p) => [pass, ...(pass.stages || [])].forEach((st, s) => {
    const T = s ? st.t0 : pass.t0, call = c.calls.find(k => Math.abs(k.t1 - T) < 1e-6);
    out.push({ T, p, s, w: Math.max(0.5, Math.min(SETTING_FADE, call ? call.t1 - call.t0 : SETTING_FADE)) });
  }));
  return (c.marks = out);
}
// A figure's temporary hands-fours, for drawing: each known by who is in it (the same four keep the same key from one
// figure to the next) and shaded alternately along each line from the top.
function fourShapes(c, k) {
  const call = c.calls[k];
  if (call.shapes) return call.shapes;
  const lineOf = Object.fromEntries(c.couples.flatMap(q => [[q.lark, q.line], [q.robin, q.line]])), byLine = {};
  for (const ids of call.fours) {
    const y = ids.reduce((s, id) => s + Contra.poseAt(c, id, call.t0).y, 0) / ids.length;
    (byLine[lineOf[ids[0]]] = byLine[lineOf[ids[0]]] || []).push({ key: ids.slice().sort().join('+'), ids, y });
  }
  return (call.shapes = Object.values(byLine).flatMap(list => list.sort((a, b) => b.y - a.y).map((sh, i) => ({ ...sh, shade: i % 2 }))));
}
// The "out" labels of a time through, worked out once per compiled dance.
// Stage 0 is the start of the time through; stage s > 0, the s-th change of neighbors partway through it.
function settingShapes(c, p, s = 0) {
  c.shapes = c.shapes || {};
  const id = `${p}.${s}`;
  if (c.shapes[id]) return c.shapes[id];
  const pass = s ? { ...c.passes[p].stages[s - 1] } : c.passes[p], out = [];
  // "out" beside each waiting couple, where they stand at the start of the time through (so it doesn't follow them about).
  // (Partway through, a couple just left out crosses over to wait: the label goes where they wait.)
  for (const o of pass.outs) {
    const w = o.park || o.to, k = c.couples.find(q => q.id === o.couple), a = s && w ? w.lark : Contra.poseAt(c, k.lark, pass.t0), b = s && w ? w.robin : Contra.poseAt(c, k.robin, pass.t0);
    out.push({ key: `out ${o.couple}`, label: 'out', x: Math.min(a.x, b.x) - 0.35, y: (a.y + b.y) / 2 });
  }
  return (c.shapes[id] = out);
}
