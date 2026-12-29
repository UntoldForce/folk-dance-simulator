// ----- What's drawn on the floor under the dancers -----
// Where they've just been, as ribbons, and a ring round whoever is followed: one long strip of triangles, each point its place (3) and its colour, see-through or not (4).
// `q`: trail (how many beats back) or trailFrom (since when), focus, trailOf; paint: a strip to begin with; ink, lark, robin: colours, as red, green and blue from 0 to 1.
function trailsAt(c, t, people, q, { ink, lark, robin }) {
  const span = q.trailFrom != null ? t - q.trailFrom : q.trail || 0, out = q.paint || [];
  const ring = (f, col) => { for (let i = 0; i <= 28; i++) { const a = i / 28 * 2 * Math.PI, n = Math.cos(a), m = Math.sin(a); for (const r of [0.3, 0.345]) { const v = [f.x + r * n, f.y + r * m, 0.012, ...col, 0.9]; if (!i && r < 0.31 && out.length) out.push(...out.slice(-7), ...v); out.push(...v); } } };
  if (span > 0.05) for (const f of people) { if (q.focus && f.d.couple !== q.focus || q.trailOf && f.d.id !== q.trailOf) continue; const n = Math.min(80, Math.ceil(span / 0.1)), col = f.lark ? lark : robin; let was = null;
    for (let k = 0; k <= n; k++) { const tt = Math.max(0, t - span * (1 - k / n)), p = Contra.poseAt(c, f.d.id, tt), z = Contra.poseAt(c, f.d.id, Math.min(c.total, tt + 0.05)), l = Math.hypot(z.x - p.x, z.y - p.y); const m = l > 1e-4 ? [-(z.y - p.y) / l, (z.x - p.x) / l] : was || [1, 0]; was = m; const wd = 0.045 * k / n + 0.004, al = 0.7 * k / n;
      for (const s of [-1, 1]) { const v = [p.x + m[0] * wd * s, p.y + m[1] * wd * s, 0.01, ...col, al]; if (!k && s < 0 && out.length) out.push(...out.slice(-7), ...v); out.push(...v); } } }
  for (const f of people) if (q.trailOf === f.d.id || q.focus && f.d.couple === q.focus) ring(f, ink);
  return out;
}
