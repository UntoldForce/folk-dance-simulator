// ----- The body and limbs, bare where clothes leave them bare -----
const LIMB = { arm: h => ({ bone: BONE[h].arm, to: [BONE.chest, [0, (h === 'L' ? -1 : 1) * BODY.shoulderSide, -BODY.shoulder]] }) };
// An arm, or a sleeve over it: rows at `ts` (down from the shoulder), each `out` off the skin (or `[out, more across]`).
function folkArm(K, S, h, ts, o) {
  const B = BONE[h], s = h === 'L' ? 1 : -1, n = o.n || 12, D = BODY, off = o.out || (() => 0), shift = t => (t < 0.02 ? (t < -0.03 ? 0.0365 : lerp3(0.003, 0.0165, clamp01((0.02 - t) / 0.036))) : 0) * s, at = (t, i) => { const a = (i + 0.5) / n * TAU - Math.PI, g = off(t, a), [x, y] = S.arm(a, t, g), sg = o.sag ? o.sag(t) : 0; return [x, y - shift(t) + s * S.armOut * (1 - ease3(t / 0.27)), (t < 0 ? 0.72 : 1) * -t - sg]; }, uv = o.uv && ((T) => (r, i) => FOLK_UV.arm(h, (i + 0.5) / n * TAU - Math.PI, -T[r]));
  const hi = ts.filter(t => t < 0.09), lo = ts.filter(t => t > 0.07), up = T => [...T].reverse(), sh = T => o.shade && (r => o.shade(T[r]));
  if (hi.length > 1) { const T = up(hi); K.grid(T.map(t => Array.from({ length: n }, (_, i) => at(t, i))), { ...o, out: 0, bone: B.arm, ring: true, to: [BONE.chest, [0, -s * D.shoulderSide, -D.shoulder]], w: r => 0.8 * ease3((0.062 - T[r]) / 0.1), uv: uv && uv(T), shade: sh(T) }); }
  if (lo.length > 1) { const T = up(lo); K.grid(T.map(t => Array.from({ length: n }, (_, i) => at(t, i))), { ...o, out: 0, bone: B.arm, ring: true, to: [B.fore, [0, 0, -D.arm]], w: r => ease3(0.5 - (D.arm - T[r]) / 0.13), uv: uv && uv(T), shade: sh(T) }); }
}
function folkLeg(K, S, h, ts, o) {
  const B = BONE[h], s = h === 'L' ? 1 : -1, n = o.n || 12, D = BODY, a0 = h === 'L' ? -Math.PI / 2 : -Math.PI * 1.5, off = o.out || (() => 0), at = (t, i) => { const a = a0 + i / n * TAU, [x, y] = S.leg(a, t, off(t, a)); return [x, y, -t]; }, uv = o.uv && (T => (r, i) => FOLK_UV.leg(h, a0 + i / n * TAU, -T[r]));
  const hi = ts.filter(t => t < 0.12), lo = ts.filter(t => t > 0.1), up = T => [...T].reverse(), sh = T => o.shade && (r => o.shade(T[r])), lv = T => o.level && (r => o.level(T[r]));
  if (hi.length > 1) { const T = up(hi); K.grid(T.map(t => Array.from({ length: n }, (_, i) => at(t, i))), { ...o, level: lv(T), out: 0, bone: B.thigh, ring: true, to: [BONE.hips, [0, -s * D.hipSide, 0]], w: r => 0.9 * ease3((0.09 - T[r]) / 0.14), uv: uv && uv(T), shade: sh(T) }); }
  if (lo.length > 1) { const T = up(lo); K.grid(T.map(t => Array.from({ length: n }, (_, i) => at(t, i))), { ...o, level: lv(T), out: 0, bone: B.thigh, ring: true, to: [B.shin, [0, 0, -D.thigh]], w: r => ease3(0.5 - (D.thigh - T[r]) / 0.13), uv: uv && uv(T), shade: sh(T) }); }
}
const ARM_ROWS = [-0.044, -0.036, -0.02, 0, 0.022, 0.05, 0.08, 0.11, 0.15, 0.19, 0.225, 0.252, 0.28, 0.308, 0.335, 0.37, 0.41, 0.45, 0.485, 0.515, 0.535], LEG_ROWS = [-0.05, -0.02, 0.02, 0.06, 0.11, 0.17, 0.23, 0.29, 0.34, 0.375, 0.41, 0.445, 0.48, 0.52, 0.57, 0.63, 0.69, 0.74, 0.79, 0.825];
// A ring of cloth round the body, from its hem to its top edge (`top(a)`), `out` off the skin.
function folkRound(K, S, low, top, out, o) {
  const n = o.n || 20, m = o.m || 9, val = (f, ...a) => (typeof f === 'function' ? f(...a) : f), A = o.open ? Array.from({ length: n + 1 }, (_, i) => i) : Array.from({ length: n }, (_, i) => i), rows = Array.from({ length: m + 1 }, (_, r) => A.map(i => { const u = r / m, a0 = i / n * TAU - Math.PI, a = o.open ? lerp3(o.open(lerp3(val(low, Math.PI), val(top, Math.PI), u)), TAU - o.open(lerp3(val(low, Math.PI), val(top, Math.PI), u)), i / n) : a0, z = lerp3(val(low, a), val(top, a), o.ease ? u ** o.ease : u); return S.body(a, z, val(out, a, z)); }));
  if (o.edge) { rows.unshift(rows[0].map(p => { const l = Math.hypot(p[0], p[1]); return [p[0] * (l - o.edge) / l, p[1] * (l - o.edge) / l, p[2] + 0.001]; })); rows.push(rows[rows.length - 1].map(p => { const l = Math.hypot(p[0], p[1]); return [p[0] * (l - o.edge) / l, p[1] * (l - o.edge) / l, p[2] + 0.0005]; })); }
  K.grid(rows, { bone: BONE.chest, to: [BONE.hips, [0, 0, -BODY.waist]], w: (r, i) => S.onBody(rows[r][i][2]), ring: !o.open, soft: 0.6, ...o, open: 0 }); return rows;
}
// A flat strip laid along the body: points [across, height, on the back], half as wide as `wide`.
function folkStrap(K, S, path, wide, out, o) { const rows = path.map(([y, z, back, w = wide, over]) => (over != null ? [[over, y - w, z], [over, y + w, z]] : [S.across(y - w, z, out, back), S.across(y + w, z, out, back)])); K.grid(rows, { bone: BONE.chest, to: [BONE.hips, [0, 0, -BODY.waist]], w: (r, i) => S.onBody(rows[r][i][2]), soft: 0.4, ...o }); return rows; }
// A strap that goes up the front, over the shoulder at `y`, and down the back: `front` and `back` as for a strip, and
// between them each edge of it follows the shoulder it's really on, `off` clear of it (closer if it's `under` something).
function folkYoke(K, S, front, y, back, wide, out, off, o) {
  const ends = [front[front.length - 1], back[0]], N = 7, edge = side => { const Y = y + (y < 0 ? -1 : 1) * side * wide; let lo = 0.3, hi = 0.432; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (S.body(Math.PI / 2, m)[1] > Math.abs(Y)) lo = m; else hi = m; }
    const half = k => { const e = ends[k], y0 = e[0] + (e[0] < 0 ? -1 : 1) * side * wide; return range(N, 0, 1).map(u => { const t = Math.sin(u * Math.PI / 2), z = lerp3(e[1], lo - 0.0005, t); return S.across(lerp3(y0, Y, t), z, 0, k); }); };
    const P = [...half(0), ...half(1).reverse().slice(1)]; return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], x = a[2] - b[2], z = b[0] - a[0], l = Math.hypot(x, z) || 1, u = Math.sin(i / (P.length - 1) * Math.PI), d = o.under ? off * (1 - 0.62 * u) : off + 0.0025 * u; return [p[0] - x / l * d, p[1], p[2] - z / l * d]; }); };
  const close = list => list.flatMap((p, i) => { const q = list[i + 1]; if (!q) return [p]; const n = Math.ceil(Math.abs(q[1] - p[1]) / 0.035); return range(n + 1, 0, 1).slice(0, -1).map(t => [lerp3(p[0], q[0], t), lerp3(p[1], q[1], t)]); });
  const L = edge(-1), R = edge(1), lay = (list, b) => close(list).map(([y, z]) => { const s = y < 0 ? -1 : 1; return [S.across(y - s * wide, z, out, b), S.across(y + s * wide, z, out, b)]; });
  const rows = [...lay(front, 0).slice(0, -1), ...L.map((p, i) => [p, R[i]]), ...lay(back, 1).slice(1)]; K.grid(rows, { bone: BONE.chest, to: [BONE.hips, [0, 0, -BODY.waist]], w: (r, i) => S.onBody(rows[r][i][2]), soft: 0.4, ...o, flip: y < 0 }); return rows;
}

