// ----- The head and the hair -----
// The head, as heights above the top of the neck: [height, to the front, to the back, to each side].
const HEAD = [[0.004, 0.052, 0.02, 0.026], [0.02, 0.082, 0.045, 0.047], [0.056, 0.093, 0.07, 0.072], [0.1, 0.095, 0.094, 0.086], [0.14, 0.091, 0.105, 0.09], [0.178, 0.096, 0.109, 0.091], [0.22, 0.084, 0.102, 0.081], [0.25, 0.056, 0.074, 0.056], [0.266, 0.02, 0.03, 0.02]];
const headAt = (a, z) => { let k = 0; while (k < HEAD.length - 2 && z > HEAD[k + 1][0]) k++; const A = HEAD[k], B = HEAD[k + 1], u = Math.max(0, Math.min(1, (z - A[0]) / (B[0] - A[0]))), q = A.map((v, i) => lerp3(v, B[i], u)), c = Math.cos(a), s = Math.sin(a), e = v => Math.sign(v) * Math.abs(v) ** 0.9; return [(c > 0 ? q[1] : q[2]) * e(c), q[3] * e(s), z]; };
// Hair is a shell over the head: from a hairline, up to the crown, with a real thickness and edge. For each way round from the face
// (0 the front, 1 a side, 2 the back), `line` is how low it comes and `thick` how thick it is (`k`: 0 at the hairline, 1 at the crown). `side` is
// -1 on the dancer's right to 1 on their left. Below the ears it hangs straight, and goes with the shoulders.
const HAIRLINES = { short: [[0, 0.222], [0.35, 0.216], [0.62, 0.178], [0.85, 0.125], [1.05, 0.15], [1.25, 0.1], [2, 0.062]], back: [[0, 0.226], [0.4, 0.218], [0.7, 0.175], [0.95, 0.15], [1.15, 0.13], [1.35, 0.085], [2, 0.056]] };
const along = (L, x) => { for (let i = 1; i < L.length; i++) if (x <= L[i][0]) return lerp3(L[i - 1][1], L[i][1], ease3((x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); return L[L.length - 1][1]; };
const HAIRCUTS = [
  { name: 'crop', line: HAIRLINES.short, thick: (f, s, k) => 0.01 + 0.016 * k + (f < 0.7 ? 0.012 * k * (1 - k) * 4 : 0) + 0.006 * s * k },
  { name: 'bob', long: true, line: [[0, 0.19], [0.38, 0.184], [0.5, 0.14], [0.62, 0.05], [0.8, 0.018], [2, 0.004]], thick: (f, s, k) => 0.02 + 0.012 * (1 - k) * Math.min(1, f) + 0.01 * k },
  { name: 'top bun', line: HAIRLINES.back, thick: (f, s, k) => 0.009 + 0.01 * k, more: (K, o) => { K.gem([-0.066, 0, 0.284], [0.05, 0.054, 0.044], { ...o, n: 8, rows: 5, soft: 0.2 }); } },
  { name: 'ponytail', line: HAIRLINES.back, thick: (f, s, k) => 0.01 + 0.012 * k, more: (K, o, hat) => { const z = hat ? 0.12 : 0.19; K.rope([[-0.1, 0, z, 0.016], [-0.128, 0, z + 0.008, 0.022]], { ...o, mat: CLOTH.top }); K.rope([[-0.122, 0, z + 0.008, 0.02], [-0.152, 0, z - 0.005, 0.034], [-0.17, 0, z - 0.06, 0.04, 0.034], [-0.166, 0, z - 0.14, 0.034, 0.03], [-0.15, 0, z - 0.215, 0.02], [-0.14, 0, z - 0.26, 0.002]], o); } },
  { name: 'afro', line: [[0, 0.212], [0.4, 0.2], [0.65, 0.15], [0.9, 0.09], [1.3, 0.05], [2, 0.04]], ball: 0.158, rough: 0.005, n: 16, m: 8 },
  { name: 'quiff', line: HAIRLINES.short, thick: (f, s, k) => 0.008 + 0.012 * ease3(k * 2) + 0.03 * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.12)) * Math.max(0, 1 - f) },
  { name: 'long', long: true, line: [[0, 0.224], [0.25, 0.2], [0.48, 0.12], [0.62, -0.03], [0.85, -0.1], [2, -0.135]], thick: (f, s, k) => 0.016 + 0.01 * k + 0.006 * (1 - k) },
  { name: 'side sweep', line: HAIRLINES.short, lean: true, thick: (f, s, k) => 0.012 + 0.014 * k + (f < 0.9 ? 0.02 * Math.max(0, s + 0.4) * Math.sin(Math.PI * Math.min(1, k + 0.15)) : 0) },
  { name: 'thinning', line: [[0, 0.2], [0.5, 0.2], [0.72, 0.17], [0.9, 0.125], [1.05, 0.15], [1.25, 0.1], [2, 0.062]], stop: 0.205, thick: (f, s, k) => (f < 0.78 ? -0.006 : 0.013 - 0.01 * k) },
  { name: 'curls', line: [[0, 0.2], [0.4, 0.192], [0.62, 0.15], [0.85, 0.1], [1.25, 0.066], [2, 0.05]], ball: 0.137, rough: 0.005, curl: 0.0085, n: 18, m: 9 },
  { name: 'braid', line: HAIRLINES.back, thick: (f, s, k) => 0.011 + 0.01 * k, more: (K, o) => { const P = [[-0.1, 0.0, 0.1, 0.018]]; for (let i = 0; i < 7; i++) { const z = 0.075 - i * 0.045, r = 0.027 - i * 0.0018; P.push([-0.128 - 0.004 * i, 0.006 * (i % 2 ? 1 : -1), z, r], [-0.122 - 0.004 * i, 0, z - 0.024, r * 0.66]); } P.push([-0.146, 0, -0.262, 0.012]); K.rope(P, { ...o, n: 6 }); K.rope([[-0.146, 0, -0.255, 0.014], [-0.146, 0, -0.272, 0.014]], { ...o, mat: CLOTH.top }); K.rope([[-0.146, 0, -0.27, 0.01], [-0.147, 0, -0.295, 0.018], [-0.146, 0, -0.33, 0.002]], o); } },
  { name: 'locs', line: HAIRLINES.back, thick: (f, s, k) => 0.016 + 0.012 * k, more: (K, o, hat) => { for (let i = 0; i < 13; i++) { const a = Math.PI * (0.42 + 1.16 * i / 12), l = 0.02 - 0.07 * Math.sin(Math.PI * i / 12) - 0.022 * (i % 3), p = headAt(a, 0.15), q = [p[0] * 1.24 - 0.004, p[1] * 1.27]; K.rope([[p[0] * 1.02, p[1] * 1.02, hat ? 0.165 : 0.185, 0.013], [q[0], q[1], 0.13, 0.0155], [q[0] * 1.03, q[1] * 1.03, 0.04, 0.015], [q[0] * 1.02, q[1] * 1.02, l, 0.012], [q[0] * 1.02, q[1] * 1.02, l - 0.012, 0.002]], { ...o, n: 5 }); } } },
];

