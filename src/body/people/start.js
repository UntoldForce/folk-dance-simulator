// ---------- Dancers people make ----------
// `Folk` (its own script) knows what they can be made of. Here they're drawn: `folkBody(look)` makes one body for one saved dancer, from what they've
// chosen, on the same 13 bones as everybody else, in the same style (docs/DESIGN.md, "Dancers people make"). It's a mesh of its own (the shared one
// is nearly full), in sections: only what a change touches is made again (`folkSection`). Faces, tattoos and prints are painted on a picture that wraps
// round it (`folkPaint`), laid out by FOLK_UV. `folks` keeps the saved ones and finds them places in the dance.
const FMAT = Object.fromEntries(['skin', 'top', 'bottom', 'over', 'shoe', 'hair', 'hair2', 'ink', 'white', 'gold', 'silver', 'rose', 'black', 'gem', 'hat', 'hat2', 'glass', 'lens', 'round', 'round2', 'sock', 'sock2', 'sole', 'belt', 'wrist', 'beard', 'back', 'back2', 'aid', 'glove', 'mask', 'under'].map((n, i) => [n, i]));
const gauss = (x, w) => Math.exp(-(x * x) / (w * w)), clamp01 = v => Math.max(0, Math.min(1, v)), TAU = 2 * Math.PI;
// A smooth curve through rows of numbers, [where, a, b, …], that never overshoots them.
const curveOf = rows => { const n = rows.length, k = rows[0].length - 1, m = rows.map((_, i) => Array.from({ length: k }, (_, j) => { if (!i || i === n - 1) return 0; const a = (rows[i][j + 1] - rows[i - 1][j + 1]) / (rows[i][0] - rows[i - 1][0]), b = (rows[i + 1][j + 1] - rows[i][j + 1]) / (rows[i + 1][0] - rows[i][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }));
  for (const i of [0, n - 1]) for (let j = 0; j < k; j++) { const o = i ? i - 1 : 1; m[i][j] = 1.5 * (rows[o][j + 1] - rows[i][j + 1]) / (rows[o][0] - rows[i][0]) - m[o][j] / 2; }
  return x => { let i = 0; while (i < n - 2 && x > rows[i + 1][0]) i++; const A = rows[i], B = rows[i + 1], h = B[0] - A[0], u = clamp01((x - A[0]) / h), u2 = u * u, u3 = u2 * u; return A.slice(1).map((v, j) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m[i][j] + (3 * u2 - 2 * u3) * B[j + 1] + (u3 - u2) * h * m[i + 1][j]); }; };
const roundish = (a, f, b, s, e = 0.9) => { const c = Math.cos(a), d = Math.sin(a), q = v => Math.sign(v) * Math.abs(v) ** e; return [(c > 0 ? f : b) * q(c), s * q(d)]; };

// Where each part of a person is on their picture (0 to 1, from the top left). The head: how far round (`a`, 0 the front, + their left) and how high; most of the width is the face.
// Limbs: how far round and how far down. The seams are where nobody looks.
const FOLK_UV = {
  FACE: 1.9, LOW: -0.08, HIGH: 0.272,
  head: (a, z) => [0.5 + (Math.abs(a) <= 1.9 ? a / 1.9 * 0.42 : Math.sign(a) * (0.42 + (Math.abs(a) - 1.9) / (Math.PI - 1.9) * 0.08)), 0.5 * (0.272 - z) / 0.352],
  arm: (h, a, t) => [(h === 'L' ? 0 : 0.17) + 0.17 * (0.01 + 0.98 * (a + Math.PI) / TAU), 0.5 + 0.5 * (0.05 - t) / 0.7],
  leg: (h, a, t) => { const from = h === 'L' ? -Math.PI / 2 : -Math.PI * 1.5; return [(h === 'L' ? 0.34 : 0.49) + 0.15 * (0.01 + 0.98 * (a - from) / TAU), 0.5 + 0.5 * (0.06 - t) / 0.94]; },
  body: (a, z) => [0.64 + 0.18 * (0.01 + 0.98 * (a + Math.PI) / TAU), 0.5 + 0.5 * (0.44 - z) / 0.64],
  hand: (h, x, z) => [(h === 'L' ? 0.865 : 0.955) + x / 0.09 * 0.08, 0.93 - z / 0.13 * 0.09], nail: [0.84, 0.86],
  print: (y, z) => [0.91 + y / 0.3 * 0.18, 0.5 + 0.25 * (0.36 - z) / 0.32], badge: (u, v) => [0.825 + 0.17 * u, 0.755 + 0.07 * v],
};

