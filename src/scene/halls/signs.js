// A word in plain capitals, made of short strokes (only the letters a sign has needed).
function signLetters(w, text, a, z, size, c, out) {
  const at = { A: [[0, 0, 0.35, 1], [0.35, 1, 0.7, 0], [0.12, 0.35, 0.58, 0.35]], R: [[0, 0, 0, 1], [0, 1, 0.5, 0.95], [0.5, 0.95, 0.5, 0.55], [0.5, 0.55, 0, 0.5], [0.2, 0.5, 0.62, 0]], D: [[0, 0, 0, 1], [0, 1, 0.45, 0.85], [0.45, 0.85, 0.62, 0.5], [0.62, 0.5, 0.45, 0.15], [0.45, 0.15, 0, 0]], E: [[0, 0, 0, 1], [0, 1, 0.52, 1], [0, 0.52, 0.42, 0.52], [0, 0, 0.52, 0]], N: [[0, 0, 0, 1], [0, 1, 0.62, 0], [0.62, 0, 0.62, 1]] }, step = 1.02 * size, x0 = a - (text.length * step - 0.36 * size) / 2;
  [...text].forEach((l, i) => { for (const [x, y, u, v] of at[l] || []) { const p = [x0 + i * step + x * size, z + y * size], q = [x0 + i * step + u * size, z + v * size], n = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [-(q[1] - p[1]) / n * size * 0.07, (q[0] - p[0]) / n * size * 0.07]; w.shape([[p[0] - m[0], p[1] - m[1]], [q[0] - m[0], q[1] - m[1]], [q[0] + m[0], q[1] + m[1]], [p[0] + m[0], p[1] + m[1]]], c, out); } });
}

// The big room of the Suzanne Patterson Center, Princeton, New Jersey (now the Center for Modern Aging): a low-pitched steel shed with
// rooms built inside it. The partitions on two sides stop at 10 feet, and the roof goes on over them to the outer walls behind.
// The roof: how high it is at x. Its ridge is over the middle of the whole shed, not of the dance floor. east, west, south: how far behind this room's walls the outer ones are.
const gableOf = (W, H, east = 4.9, west = 0.35, eave = 5.65) => { const mid = (east - west) / 2, half = (W + east + west) / 2; return { east, west, south: 4.7, mid, half, eave, slope: (H - eave) / half, z: x => H - (H - eave) * Math.min(1, Math.abs(x - mid) / half) }; };
