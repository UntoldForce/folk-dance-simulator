// ----- Making it -----
// `grid(rows, o)`: rows of points joined into a sheet, like `sheet` in `meshKit`, but with a place on the picture (`uv(r, i)`), shading that can be round in one
// place and flat in another (`soft(r, i)`), and points shared where it's all round, which keeps faces light. `ring`: joined up all the way round. Columns go round to the left as rows go up (or `flip`).
function folkKit() {
  const K = meshKit(), U = [], val = (f, ...a) => (typeof f === 'function' ? f(...a) : f);
  const plain = () => { while (U.length < K.V.length / POINT * 2) U.push(-1); };
  K.grid = (rows, o) => {
    plain(); const n = rows[0].length, R = rows.length, cols = o.ring ? n : n - 1, S = rows.map(r => r.map(() => [0, 0, 0])), F = [], flip = o.flip ? -1 : 1, unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
    for (let r = 0; r + 1 < R; r++) for (let i = 0; i < cols; i++) { const j = (i + 1) % n, P = [rows[r][i], rows[r][j], rows[r + 1][j], rows[r + 1][i]], q = [[r, i], [r, j], [r + 1, j], [r + 1, i]], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), cut = d(P[0], P[2]) <= d(P[1], P[3]) ? [[0, 1, 2], [0, 2, 3]] : [[1, 2, 3], [1, 3, 0]];
      const N = cut.map(t => { const [A, B, C] = t.map(z => P[z]); return cross3([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]).map(v => v * flip); }); cut.forEach((t, k) => t.forEach(z => { const s = S[q[z][0]][q[z][1]]; for (let x = 0; x < 3; x++) s[x] += N[k][x]; })); if (o.level) for (const v of N) v[2] *= 1 - o.level(r, i); F.push({ r, i, q, P, cut, N }); }
    if (o.level) S.forEach((row, r) => row.forEach((v, i) => (v[2] *= 1 - o.level(r, i))));
    const all = o.soft == null || o.soft === 1, put = (r, i, c, m) => { const p = rows[r][i % n], w = o.to ? val(o.w, r, i % n) : 0, off = o.to ? o.to[1] : [0, 0, 0], t = o.uv ? o.uv(r, c) : [-1, -1]; K.V.push(...p, ...m, o.bone, o.to ? o.to[0] : o.bone, w, val(o.mat, r, i % n), p[0] - off[0], p[1] - off[1], p[2] - off[2], o.shade ? val(o.shade, r, i % n) : 1); U.push(t[0], t[1]); return K.V.length / POINT - 1; };
    if (all && typeof o.mat !== 'function') { const base = rows.map((_, r) => Array.from({ length: cols + 1 }, (_, i) => put(r, i % n, i, unit(S[r][i % n])))); for (const f of F) { const k = [base[f.r][f.i], base[f.r][f.i + 1], base[f.r + 1][f.i + 1], base[f.r + 1][f.i]]; f.cut.forEach((t, z) => { if (Math.hypot(...f.N[z]) > 1e-12) K.I.push(...t.map(x => k[x])); }); } return; }
    for (const f of F) { const big = f.N.map(v => Math.hypot(...v)), both = unit([0, 1, 2].map(x => f.N[0][x] + f.N[1][x])); const mat = val(o.mat, f.r, f.i), k = f.q.map(([r, i], z) => { const s = o.soft == null ? 1 : val(o.soft, r, i), m = unit(S[r][i]), nn = unit(both.map((v, x) => v * (1 - s) + m[x] * s)), c = z === 1 || z === 2 ? f.i + 1 : f.i; const was = o.mat; o.mat = mat; const at = put(r, i, c, nn); o.mat = was; return at; }); f.cut.forEach((t, z) => { if (big[z] > 1e-12) K.I.push(...t.map(x => k[x])); }); }
  };
  // Straps and hems: a strip along a path of [middle, sideways, half width].
  K.done = () => { plain(); return { v: K.V, i: K.I, u: U }; };
  return K;
}
const range = (n, from, to) => Array.from({ length: n }, (_, i) => lerp3(from, to, i / (n - 1)));

// The head, ears and neck.
const FACE_ROWS = [0, 0.006, 0.014, 0.022, 0.03, 0.038, 0.0455, 0.0515, 0.0565, 0.0605, 0.0635, 0.0675, 0.0725, 0.079, 0.0848, 0.0885, 0.092, 0.0965, 0.1015, 0.107, 0.114, 0.121, 0.128, 0.1345, 0.141, 0.1475, 0.154, 0.1605, 0.168, 0.178, 0.19, 0.203, 0.217, 0.23, 0.242, 0.252, 0.26, 0.2655, 0.268];
const FACE_COLS = (() => { const h = [0, 0.045, 0.09, 0.128, 0.17, 0.22, 0.28, 0.35, 0.43, 0.52, 0.62, 0.73, 0.86, 1.02, 1.2, 1.4, 1.62, 1.88, 2.2, 2.55, 2.9]; return [...h.slice(1).reverse().map(v => -v), ...h, Math.PI]; })();
function folkHead(K, q, S) {
  const B = BONE, M = FMAT, C = FACE_COLS;
  K.grid(FACE_ROWS.map(z => C.map(a => S.head(a, z))), { bone: B.head, mat: M.skin, ring: true, uv: (r, i) => FOLK_UV.head(i === C.length ? Math.PI + 0.24 : C[i] === undefined ? Math.PI : C[i], FACE_ROWS[r]), shade: r => lerp3(0.8, 1, clamp01(FACE_ROWS[r] / 0.05)) });
  // Ears: an outside edge, a rim, and a hollow in the middle. `S.ear(side, u, v, out)`: a place on one (u back, v up, metres).
  const size = 1 + 0.32 * q.earS / 100 + 0.12 * S.old, point = clamp01((q.earP + 100) / 200), flare = 0.42 + 0.34 * q.earO / 100;
  S.ear = (s, u, v, out = 0) => { const o = S.head(s * 1.6, 0.124), c = Math.cos(flare), n = Math.sin(flare), up = v * size + (v > 0 ? point * 0.03 * (v / 0.03) ** 2 : 0), b = u * size - v * 0.16; return [o[0] + 0.006 - b * c - out * n, o[1] + s * (b * n + out * c - 0.002), o[2] + up]; };
  const E = curveOf([[-0.5, 0.0215, 0], [0, 0.019, 0], [0.5, 0.0205, 0], [1, 0.029, 0], [1.5, 0.031, 0], [2, 0.03, 0], [2.6, 0.0265, 0], [3.2, 0.0235, 0], [3.8, 0.0235, 0], [4.4, 0.028, 0], [4.9, 0.0275, 0], [5.78, 0.0215, 0]]), n = 14;
  for (const s of [1, -1]) { const at = (k, out, dx = 0) => Array.from({ length: n }, (_, i) => { const w = i / n * TAU, r = E(w > 5.78 ? w - TAU : w)[0] * k; return S.ear(s, 0.0135 + Math.cos(w) * r * 0.62 * -1 + dx, Math.sin(w) * r, out); });
    K.grid([at(0.9, -0.004), at(1, 0.004), at(0.97, 0.0075), at(0.78, 0.0068), at(0.66, 0.0028), at(0.36, 0.0008), at(0.02, 0.0012)], { bone: B.head, mat: M.skin, ring: true, soft: 0.75, flip: s > 0, shade: r => [0.8, 0.94, 1, 0.97, 0.82, 0.72, 0.78][r] }); }
  // The neck goes with the head and the shoulders.
  const nz = [-0.085, -0.06, -0.03, 0.0, 0.025, 0.045], k = 1 + 0.2 * q.build / 100 + 0.1 * q.shoulders / 100, nc = 14; K.grid(nz.map((z, r) => Array.from({ length: nc }, (_, i) => { const a = (i + 0.5) / nc * TAU - Math.PI, [x, y] = roundish(a, [0.052, 0.046, 0.043, 0.043, 0.044, 0.04][r] * k, [0.056, 0.052, 0.049, 0.048, 0.048, 0.046][r] * k, [0.062, 0.05, 0.046, 0.045, 0.045, 0.043][r] * k); return [x - 0.003, y, z]; })), { bone: B.head, mat: M.skin, ring: true, to: [B.chest, [0, 0, -BODY.neck]], w: r => [1, 0.85, 0.6, 0.3, 0.08, 0][r], shade: r => [0.96, 0.92, 0.85, 0.76, 0.68, 0.6][r], uv: (r, i) => FOLK_UV.head((i + 0.5) / nc * TAU - Math.PI, -0.078 + (nz[r] + 0.085) / 0.13 * 0.074) });
}

