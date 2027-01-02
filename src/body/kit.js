// ---------- The 3D view (December 2026, Ryan) ----------
// The same dance, danced by people. Everything comes from the engine as it is: where each dancer is and faces (`poseAt`),
// where each foot is (`feetAt`), and whose hand is where (`handsAt`). What's added here is height: a skeleton of 13 bones is
// stood on those feet and reaches for those hands (`poseBones`), and one body, made of simple rounded shapes (`bodyMesh`), is
// drawn on it for each dancer by the graphics card (WebGL, which every browser has: nothing to download, no library).
// `Renderer3D` (src/render/3d/) draws them, and `View3D` (src/app/views/) puts that on the page; the floor and Learn each have their own. Metres; x across, y up the hall, z up.
const BONE = { hips: 0, chest: 1, head: 2, L: { arm: 3, fore: 4, thigh: 5, shin: 6, foot: 7, hand: 13 }, R: { arm: 8, fore: 9, thigh: 10, shin: 11, foot: 12, hand: 14 } }, BONES = 15;   // (a hand goes with its forearm, except palm to palm)
const CLOTH = { skin: 0, top: 1, bottom: 2, trim: 3, shoe: 4, hair: 5, eye: 6, mouth: 7, hat: 8, brim: 9, wood: 10, metal: 11, sole: 12, white: 13, gold: 14, sock: 15 };
const BODY = { hip: 0.884, hipSide: 0.085, thigh: 0.41, shin: 0.41, ankle: 0.075, waist: 0.1, shoulder: 0.355, shoulderSide: 0.165, neck: 0.464, head: 1.07, arm: 0.28, fore: 0.31, top: 1.76 };

// A colour ('#2a4b8d') as its red, green and blue, 0 to 255.
const rgb = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };

// Shapes. The style is carved and painted wood: few, clean, flat planes (docs/DESIGN.md, "The look of the dancers"). Everything is a
// sheet: rows of points joined up into flat faces. A face can belong to two bones at once (`to`, `w`), so that shoulders, elbows,
// hips and knees bend as one piece. Each point is kept as: where it is seen from its first bone (3), which way it faces (3), first bone,
// second bone, how much it goes with the second, colour (4), where it is seen from the second bone (3), and how shaded it is (1).
const POINT = 14, CUTS = [[[0, 1, 2], [0, 2, 3]], [[1, 2, 3], [1, 3, 0]]], NOWHERE = [0, 0, 0];
function meshKit() {
  const V = [], I = [], parts = {}, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, val = (f, ...a) => (typeof f === 'function' ? f(...a) : f);
  // o: bone, mat; to: [second bone, where it is from the first], w(row); shade(row, col); soft (0 to 1: how rounded the shading is); open (not joined up into a ring).
  // (Every shape on the page goes through here as it opens, tens of thousands of points, so it's written for speed: plain numbers, and no small lists.)
  const sheet = (rows, o) => {
    const n = rows[0].length, m = rows.length, cols = o.open ? n - 1 : n, soft = o.soft || 0, hard = 1 - soft, from = o.from, S = new Float64Array(m * n * 3), M = new Float64Array(m * 3), F = [];
    if (!from) for (let r = 0; r < m; r++) for (let i = 0; i < n; i++) for (let x = 0; x < 3; x++) M[r * 3 + x] += rows[r][i][x] / n;
    for (let r = 0; r + 1 < m; r++) for (let i = 0; i < cols; i++) {
      const j = (i + 1) % n, A = rows[r][i], B = rows[r][j], C = rows[r + 1][j], D = rows[r + 1][i], P = [A, B, C, D], at = [(r * n + i) * 3, (r * n + j) * 3, ((r + 1) * n + j) * 3, ((r + 1) * n + i) * 3];
      // (Cut each four-sided face along its shorter diagonal.)
      const cut = Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]) <= Math.hypot(B[0] - D[0], B[1] - D[1], B[2] - D[2]) ? CUTS[0] : CUTS[1];
      const c0 = (A[0] + B[0] + C[0] + D[0]) / 4 - (from ? from[0] : (M[r * 3] + M[r * 3 + 3]) / 2), c1 = (A[1] + B[1] + C[1] + D[1]) / 4 - (from ? from[1] : (M[r * 3 + 1] + M[r * 3 + 4]) / 2), c2 = (A[2] + B[2] + C[2] + D[2]) / 4 - (from ? from[2] : (M[r * 3 + 2] + M[r * 3 + 5]) / 2), N = [0, 0, 0, 0, 0, 0];
      for (let k = 0; k < 2; k++) {
        const t = cut[k], a = P[t[0]], b = P[t[1]], c = P[t[2]], u0 = b[0] - a[0], u1 = b[1] - a[1], u2 = b[2] - a[2], w0 = c[0] - a[0], w1 = c[1] - a[1], w2 = c[2] - a[2]; let x = u1 * w2 - u2 * w1, y = u2 * w0 - u0 * w2, z = u0 * w1 - u1 * w0;
        const s = (from || !o.open) && x * c0 + y * c1 + z * c2 < 0 ? -1 : 1; x *= s; y *= s; z *= s; N[k * 3] = x; N[k * 3 + 1] = y; N[k * 3 + 2] = z;
        for (let e = 0; e < 3; e++) { const q = at[t[e]]; S[q] += x; S[q + 1] += y; S[q + 2] += z; }
      }
      F.push({ r, i, j, P, at, cut, N });
    }
    for (const { r: fr, i: fi, j: fj, P, at, cut, N } of F) {
      const b0 = Math.hypot(N[0], N[1], N[2]), b1 = Math.hypot(N[3], N[4], N[5]), l0 = b0 || 1, l1 = b1 || 1, x0 = N[0] / l0, y0 = N[1] / l0, z0 = N[2] / l0, x1 = N[3] / l1, y1 = N[4] / l1, z1 = N[5] / l1;
      const put = (z, nx, ny, nz) => {
        const r = z < 2 ? fr : fr + 1, i = z === 0 || z === 3 ? fi : fj, p = P[z], q = at[z], l = Math.hypot(S[q], S[q + 1], S[q + 2]) || 1, x = nx * hard + S[q] / l * soft, y = ny * hard + S[q + 1] / l * soft, k = nz * hard + S[q + 2] / l * soft, d = Math.hypot(x, y, k) || 1, off = o.to ? o.to[1] : NOWHERE;
        V.push(p[0], p[1], p[2], x / d, y / d, k / d, o.bone, o.to ? o.to[0] : o.bone, o.to ? val(o.w, r, i) : 0, val(o.mat, fr, fi), p[0] - off[0], p[1] - off[1], p[2] - off[2], o.shade ? val(o.shade, r, i) : 1); return V.length / POINT - 1;
      };
      if (b0 < 1e-9 || b1 < 1e-9 || x0 * x1 + y0 * y1 + z0 * z1 > 0.97) { const x = N[0] + N[3], y = N[1] + N[4], z = N[2] + N[5], l = Math.hypot(x, y, z) || 1, k = [put(0, x / l, y / l, z / l), put(1, x / l, y / l, z / l), put(2, x / l, y / l, z / l), put(3, x / l, y / l, z / l)]; for (const t of cut) I.push(k[t[0]], k[t[1]], k[t[2]]); }
      else { if (b0 > 1e-9) I.push(put(cut[0][0], x0, y0, z0), put(cut[0][1], x0, y0, z0), put(cut[0][2], x0, y0, z0)); if (b1 > 1e-9) I.push(put(cut[1][0], x1, y1, z1), put(cut[1][1], x1, y1, z1), put(cut[1][2], x1, y1, z1)); }
    }
  };
  // A ring of n points: [height, how far to the front, to the back, to each side, centre x, centre y]. It has a flat face at the front.
  const ring = ([z, f, b, s, cx = 0, cy = 0], n = 10, square = 0.9) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), e = v => Math.sign(v) * Math.abs(v) ** square; return [cx + (c > 0 ? f : b) * e(c), cy + s * e(d), z]; });
  const loft = (rings, o) => { const n = o.n || 10, rows = rings.map(r => ring(r, n, o.square)), end = r => [Array.from({ length: n }, () => [r[4] || 0, r[5] || 0, r[0]])]; sheet([...(o.ends === false ? [] : end(rings[0])), ...rows, ...(o.ends === false ? [] : end(rings[rings.length - 1]))], o); };
  // A rope through points in space, [x, y, z, thickness across, thickness front to back], for a ponytail or a braid.
  const rope = (pts, o) => { const n = o.n || 6; sheet(pts.map((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], T = unit(sub(b, a)), side = unit(cross(T, Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), up = cross(T, side); return Array.from({ length: n }, (_, i) => { const w = (i + 0.5) / n * 2 * Math.PI; return [0, 1, 2].map(x => p[x] + up[x] * p[3] * Math.cos(w) + side[x] * (p[4] || p[3]) * Math.sin(w)); }); }), o); };
  const gem = ([x, y, z], [rx, ry, rz], o) => { const n = o.n || 7, m = o.rows || 4, jig = o.jig || (() => 1); sheet(Array.from({ length: m + 1 }, (_, r) => { const a = Math.PI * (r / m - 0.5), c = Math.max(0.001, Math.cos(a)); return Array.from({ length: n }, (_, i) => { const w = (i + (r % 2) / 2) / n * 2 * Math.PI, k = jig(r, i); return [x + rx * c * Math.cos(w) * k, y + ry * c * Math.sin(w) * k, z + rz * Math.sin(a) * k]; }); }), { from: [x, y, z], ...o }); };
  const box = (bone, mat, [x, y, z], [a, b, c], taper = 1) => sheet([[0, 0], [1, 1], [1, 1], [0, 0]].map(([k], r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]) => [x + a * u * k * (r > 1 ? taper : 1), y + b * v * k * (r > 1 ? taper : 1), z + (r < 2 ? -c : c)])), { bone, mat, from: [x, y, z] });
  const part = (name, make) => { const from = I.length; make(); parts[name] = [from, I.length - from]; };
  return { V, I, parts, sheet, ring, loft, rope, gem, box, part };
}
const cross3 = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
const lerp3 = (a, b, u) => a + (b - a) * u, ease3 = u => { const s = Math.max(0, Math.min(1, u)); return s * s * (3 - 2 * s); }, turn3 = a => Math.atan2(Math.sin(a), Math.cos(a));

