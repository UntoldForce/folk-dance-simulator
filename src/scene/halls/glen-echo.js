HALLS.glenEcho = {
  about: 'Glen Echo, Maryland, 1933. Made from the measured drawings and color photos in the Library of Congress.',
  W: 20.7, L: 33.5, H: 6.7, top: 5.5, floor: [0.82, 0.57, 0.34], apron: 1.3, deck: 0.8, warm: [1.08, 0.99, 0.82], base: 0.78, build: spanishBallroom,
};

// The Old Spanish Ballroom at Glen Echo Park, Maryland (Edward Schoeppe, 1933).
function spanishBallroom(k, h) {
  const { W, L, H } = k, top = h.top, OLIVE = '#d8c874', CREAM = '#f2dfae', TEAL = '#26697f', COPPER = '#b5692c', SALMON = '#d9714f', RED = '#c2463a', TILE = '#5b8fae', GOLD = '#e0b23c', NIGHT = '#1b2b47', GREEN = '#6f8a5c', IRON = '#2c2a2e', FRAME = '#ded3a0', WHITE = '#f3e9cf';
  // Along both sides: small arched windows with an iron balcony over a doorway at each end, and between them wide bays, each with five little arches above and a wide opening below.
  const ends = 4.3, n = Math.max(3, Math.round((L - 2 * ends) / 5)), bay = (L - 2 * ends) / n;
  for (const side of ['E', 'W']) {
    const w = k.on(side); w.flat(0, 0, L, top + 0.05, OLIVE, 0); w.block(0, 0, L, 0.26, 0.04, TEAL); w.block(0, top - 0.1, L, 0.12, 0.08, FRAME);
    for (let i = 0; i < n; i++) { const a = -L / 2 + ends + bay * (i + 0.5), u = Math.min(3.4, bay - 1.3), one = u / 5;
      for (let j = 0; j < 5; j++) { const x = a - u / 2 + one * (j + 0.5); w.arch(x, 3.86, one * 1.02, 1.46, '#a99c58', 0.015); w.arch(x, 3.86, one * 0.84, 1.36, NIGHT, 0.03, side === 'W' ? 0.95 : 0.6); w.block(x, 3.86, 0.022, 1.1, 0.02, IRON, 0.03); }
      for (let j = 0; j <= 5; j++) w.post(a - u / 2 + one * j, 0.07, [[0.075, 3.86], [0.05, 3.94], [0.05, 4.72], [0.085, 4.84], [0.085, 4.9]], j % 2 ? COPPER : SALMON, 6);
      for (let j = 0; j < 14; j++) w.block(a - (u + 0.3) / 2 + (u + 0.3) * (j + 0.5) / 14, 3.7, (u + 0.3) / 14 - 0.02, 0.15, 0.13, j % 2 ? RED : '#d4604c');
      w.shape([[a, 3.08], [a + 0.24, 3.66], [a - 0.24, 3.66]], '#3d6b86', 0.02); w.shape([[a, 3.18], [a + 0.18, 3.62], [a - 0.18, 3.62]], TILE, 0.03);
      // The wide opening: stepped at its top corners, glass or panels in it, and a painted railing across.
      const b = u / 2 + 0.05, step = (c, s, o, g) => w.shape([[a - b + s, 0], [a + b - s, 0], [a + b - s, 2.2 - s], [a + b - s - 0.14, 2.2 - s], [a + b - s - 0.14, 2.42 - s], [a + b - s - 0.34, 2.42 - s], [a + b - s - 0.34, 2.56 - s], [a - b + s + 0.34, 2.56 - s], [a - b + s + 0.34, 2.42 - s], [a - b + s + 0.14, 2.42 - s], [a - b + s + 0.14, 2.2 - s], [a - b + s, 2.2 - s]].map(p => p), c, o, g);
      step(FRAME, 0, 0.02); step('#8d8450', 0.1, 0.03); w.flat(a, 0.1, u - 0.55, 2.1, side === 'W' ? NIGHT : '#b04467', 0.045, side === 'W' ? 0.9 : 0); if (side === 'W') w.panes(a, 0.95, u - 0.55, 1.25, 8, 3, NIGHT, '#cfc48c', 0.05, 0.95);
      w.block(a, 0.88, u - 0.05, 0.09, 0.14, '#4a3524', 0.06); w.block(a, 0.1, u - 0.05, 0.09, 0.14, TEAL, 0.06); for (let j = 0; j < 15; j++) w.post(a - u / 2 + 0.12 + (u - 0.24) * j / 14, 0.13, [[0.028, 0.19], [0.05, 0.36], [0.026, 0.52], [0.05, 0.7], [0.03, 0.88]], [GOLD, SALMON, RED][j % 3], 5);
      if (i % 2 === (side === 'W' ? 0 : 1)) bench(k, w, a - 0.1);
    }
    for (let i = 0; i <= n; i++) { const a = -L / 2 + ends + bay * i;   // a painted pilaster, and under it a grille
      w.block(a, 3.62, 0.2, top - 3.72, 0.1, COPPER); w.block(a, 3.62, 0.09, top - 3.72, 0.13, GOLD); w.block(a, top - 0.26, 0.42, 0.16, 0.2, COPPER); w.block(a, 3.5, 0.34, 0.14, 0.17, FRAME); w.block(a, 3.42, 0.22, 0.1, 0.13, COPPER);
      w.block(a, 2.38, 0.66, 0.98, 0.05, SALMON); w.block(a, 2.46, 0.48, 0.82, 0.065, '#8a4a2a'); for (let q = 1; q < 5; q++) w.block(a, 2.46 + 0.82 * q / 5, 0.48, 0.03, 0.08, COPPER);
      w.lamp(a, 3.0, 0.9, 2.1, 0.42); }
    for (const e of [-1, 1]) { const a = e * (L / 2 - ends / 2);
      w.arch(a, 0, 1.6, 2.6, FRAME, 0.02); w.arch(a, 0, 1.3, 2.42, '#7fa3a0', 0.03, 0.42); w.block(a, 0, 1.3, 0.02, 0.04, TEAL);
      for (const s of [-1, 1]) { w.arch(a + s * 0.36, 3.86, 0.7, 1.46, '#a99c58', 0.015); w.arch(a + s * 0.36, 3.86, 0.58, 1.36, '#7fb6b8', 0.03, 0.62); } w.post(a, 0.07, [[0.08, 3.86], [0.05, 3.95], [0.05, 4.7], [0.09, 4.86]], COPPER, 6);
      w.block(a, 3.36, 1.8, 0.05, 0.42, IRON); w.block(a, 4.1, 1.86, 0.045, 0.045, IRON, 0.42); for (const s of [-1, 1]) w.block(a + s * 0.91, 4.1, 0.045, 0.045, 0.44, IRON); for (let j = 0; j <= 12; j++) { const x = a - 0.9 + 1.8 * j / 12; w.block(x, 3.4, 0.022, 0.72, 0.022, IRON, 0.43); } }
  }
  // The ceiling: tiles, curving down at both sides with hidden lights along the curve, and a band of plaster work with squares of leaves.
  k.into('C'); const cove = 2.6, arc = 8;
  for (const s of [-1, 1]) for (let i = 0; i < arc; i++) { const p = q => { const f = q / arc * Math.PI / 2; return [s * (W / 2 - cove * (1 - Math.cos(f))), top + (H - top) * Math.sin(f)]; }, A = p(i), B = p(i + 1), m = Math.round(L / 1.1); for (let j = 0; j < m; j++) { const y = -L * j / m, d = -L / m, c = k.tone(WHITE, 0.97 + 0.03 * ((i * 3 + j * 5) % 4) / 3); if (s > 0) k.quad([A[0], y, A[1]], [0, d, 0], [B[0] - A[0], 0, B[1] - A[1]], c); else k.quad([A[0], y + d, A[1]], [0, -d, 0], [B[0] - A[0], 0, B[1] - A[1]], c); } }
  { const w0 = W - 2 * cove, nx = Math.round(w0 / 1.1), ny = Math.round(L / 1.1); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.quad([-w0 / 2 + w0 * i / nx, -L * j / ny, H], [w0 / nx, 0, 0], [0, -L / ny, 0], k.tone(WHITE, 0.94 + 0.02 * ((i * 7 + j * 3) % 4)));
    const X = w0 / 2 - 0.35, y0 = -3.4, y1 = -L + 3.4, strip = (x, y, a, b) => k.box([x, y, H - 0.03], [a, b, 0.03], '#fff6df'); for (const s of [-1, 1]) for (const d of [-0.17, 0.17]) { strip(s * X + d, -L / 2, 0.06, L / 2); } for (const y of [y0, y1]) for (const d of [-0.17, 0.17]) strip(0, y + d, X, 0.06);
    const rose = (x, y) => { k.box([x, y, H - 0.05], [0.27, 0.27, 0.05], '#fff6df'); k.box([x, y, H - 0.08], [0.13, 0.13, 0.05], '#dccfa8'); }; const m = Math.round((y0 - y1) / 2.6); for (let i = 0; i <= m; i++) for (const s of [-1, 1]) rose(s * X, y0 + (y1 - y0) * i / m); for (let i = 1; i < 5; i++) for (const y of [y0, y1]) rose(-X + 2 * X * i / 5, y);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.box([s * w0 * 0.24, -L * (i + 0.5) / n, H - 0.02], [0.22, 0.42, 0.02], '#6b6455'); }
  for (let y = -1.5; y > -L; y -= 3) for (const s of [-1, 1]) k.lamp(s * (W / 2 - 0.3), y, top + 0.1, 1.9, 0.62);
  // The stage end: cream, with the stage in the middle between two tall lamps, and a door under a little balcony on either side.
  { const w = k.on('N'), o = 3.5, sill = h.deck, lid = 4.1, side = (W / 2 - o); w.flat(-W / 2 + side / 2, 0, side, H, CREAM, 0); w.flat(W / 2 - side / 2, 0, side, H, CREAM, 0); w.flat(0, lid, 2 * o, H - lid, CREAM, 0); for (const s of [-1, 1]) w.block(s * (W / 2 - (W / 2 - 4.9) / 2), 0, W / 2 - 4.9, 0.26, 0.04, TEAL);
    // Its frame, in steps.
    [[0, COPPER, 0.26], [0.2, '#8a4f22', 0.2], [0.4, COPPER, 0.14], [0.6, GREEN, 0.09]].forEach(([d, c, t]) => { for (const s of [-1, 1]) w.block(s * (o + d + 0.1), sill, 0.2, lid - sill + d + 0.2, t, c); w.block(0, lid + d, 2 * o + 2 * d + 0.4, 0.2, t, c); });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const r = 0.7 - i * 0.16; w.shape([[s * o, lid], [s * (o - r), lid], [s * o, lid - r]].sort(() => 0).slice()[s > 0 ? 'slice' : 'reverse'](), i % 2 ? '#8a4f22' : COPPER, 0.02 + i * 0.012); }
    // Inside: the night sky they painted, with stars.
    const D = 3.4, y = D; k.quad([-o - 0.4, y, sill], [2 * o + 0.8, 0, 0], [0, 0, 3.7], '#1c4a78', 10, 5); k.quad([-o, 0, sill], [0, D, 0], [0, 0, 3.7], '#173c63', 4, 4); k.quad([o, D, sill], [0, -D, 0], [0, 0, 3.7], '#173c63', 4, 4); k.quad([-o, 0, 4.45], [0, D, 0], [2 * o, 0, 0], '#10263f', 2, 4); k.into('deck').quad([-o, 0, sill], [2 * o, 0, 0], [0, D, 0], '#9a6a3e', 6, 3).into('N');
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const x = (rnd() - 0.5) * 2 * (o - 0.2), z = 2 + rnd() * 2.1, r = 0.012 + 0.016 * rnd(); k.quad([x - r, y - 0.02, z - r], [2 * r, 0, 0], [0, 0, 2 * r], '#fff2c4', 1, 1, 1); }
    k.into('deck'); for (let i = 0; i < 7; i++) chair(k, -o + 1 + i * (2 * o - 2) / 6, 2.3, sill, [0, -1], '#8c8f96', '#3b3d44');
    k.lamp(-2, 1.4, 3.8, 2.2, 0.75); k.lamp(2, 1.4, 3.8, 2.2, 0.75);
    // The front of the stage: stripes.
    const f = 4.7, d = h.apron, m = 34; k.box([0, -d / 2, sill - 0.03], [f, d / 2, 0.03], '#9a6a3e'); for (let i = 0; i < m; i++) k.quad([-f + 2 * f * i / m, -d, 0], [2 * f / m, 0, 0], [0, 0, sill - 0.06], i % 2 ? TEAL : SALMON); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const c = i % 2 ? TEAL : SALMON; if (s > 0) k.quad([f, -d + d * i / 4, 0], [0, d / 4, 0], [0, 0, sill - 0.06], c); else k.quad([-f, -d + d * (i + 1) / 4, 0], [0, -d / 4, 0], [0, 0, sill - 0.06], c); } k.box([0, -d - 0.02, sill - 0.02], [f + 0.05, 0.05, 0.05], TEAL); k.box([0, -d - 0.02, 0.06], [f + 0.03, 0.04, 0.06], TEAL);
    for (let i = 0; i < 4; i++) k.box([-f - 0.9 + 0.22 * i, -0.65, (i + 1) * sill / 10], [0.14, 0.45, (i + 1) * sill / 10], '#8a5a34');
    k.into('N');
    // The tall lamps: narrowing upward in steps, a shell of glass on top.
    for (const s of [-1, 1]) { const a = s * 5.15; [[0.42, 0.8, 2.6, COPPER, 0.16], [0.34, 0.8, 3.5, '#8a4f22', 0.22], [0.24, 0.8, 4.15, COPPER, 0.28], [0.12, 0.8, 4.5, GREEN, 0.33]].forEach(([r, z, t, c, dd]) => w.block(a, 0, 2 * r, t, dd, c)); w.block(a, 1.9, 0.1, 1.5, 0.35, '#ffb347', 0, 0.98);
      const P = [[a - 0.16, 4.5], [a + 0.16, 4.5]]; for (let i = 0; i <= 8; i++) { const q = -0.15 + (Math.PI + 0.3) * i / 8; P.push([a + 0.34 * Math.cos(q), 4.82 + 0.32 * Math.sin(q)]); } w.shape(P, '#ffd9a0', 0.2, 1); for (let i = 0; i < 5; i++) { const q = Math.PI * (i + 0.5) / 5; w.shape([[a, 4.52], [a + 0.33 * Math.cos(q) + 0.02, 4.82 + 0.31 * Math.sin(q)], [a + 0.33 * Math.cos(q) - 0.02, 4.82 + 0.31 * Math.sin(q)]], '#e8925a', 0.21, 0.95); } w.lamp(a, 4.8, 0.7, 1.5, 0.75); w.lamp(a, 2.4, 0.8, 1.1, 0.3);
      const c = s * Math.min(W / 2 - 1.9, 7.9);   // the balcony, and the door under it
      w.block(c, 3.3, 2.0, 0.12, 0.42, COPPER); w.block(c, 4.05, 2.0, 0.1, 0.42, GREEN); for (let j = 0; j < 8; j++) w.post(c - 0.86 + 1.72 * j / 7, 0.34, [[0.035, 3.42], [0.065, 3.58], [0.035, 3.74], [0.065, 3.9], [0.04, 4.05]], j % 2 ? SALMON : COPPER, 5); w.flat(c, 3.4, 1.86, 2.35, '#c9a968', 0.03); for (const e of [-1, 1]) w.block(c + e * 0.93, 3.4, 0.14, 2.4, 0.18, COPPER); w.block(c, 5.75, 2.3, 0.12, 0.45, GOLD); w.block(c, 5.87, 2.5, 0.1, 0.55, COPPER); w.shape([[c, 2.86], [c + 0.2, 3.28], [c - 0.2, 3.28]], TILE, 0.03);
      w.flat(c, 0, 1.6, 2.75, '#d9cf96', 0.03); w.block(c, 2.75, 1.66, 0.09, 0.08, FRAME); w.flat(c, 0, 0.92, 2.25, SALMON, 0.05); w.block(c, 2.25, 0.62, 0.1, 0.03, SALMON, 0.03); w.block(c + 0.34, 1.0, 0.06, 0.06, 0.08, GOLD); w.lamp(c, 2.6, 1.6, 1.8, 0.3); }
  }
  // The far end: a roof of red tiles along the wall, windows under it, and a row of wide doorways.
  { const w = k.on('S'); w.flat(0, 0, W, H, CREAM, 0); w.block(0, 0, W, 0.26, 0.04, TEAL); const m = 64; for (let i = 0; i < m; i++) { const a = -W / 2 + W * (i + 0.5) / m, p = w.at(a - W / m / 2, 4.95, 0.75), q = [0, 1, 2].map(z => w.at(a - W / m / 2, 5.6, 0.05)[z] - p[z]); k.quad(p, w.U.map(v => v * W / m), q, i % 2 ? RED : '#a93a30'); } w.block(0, 4.86, W, 0.1, 0.72, '#7a3b26');
    w.block(0, 3.0, 4.6, 1.9, 0.8, CREAM); w.block(0, 2.88, 4.8, 0.14, 0.9, COPPER); w.flat(0, 3.3, 3.8, 1.45, NIGHT, 0.82, 0.8); for (const s of [-1, 1]) w.post(s * 0.62, 0.9, [[0.12, 3.1], [0.08, 3.2], [0.08, 4.6], [0.13, 4.74]], COPPER, 8);
    const g = 7, gap = W / g; for (let i = 0; i < g; i++) { const a = (i - 3) * gap; if (i !== 3) { w.panes(a, 3.45, 1.15, 1.1, 4, 3, NIGHT, COPPER, 0.03, 0.9); w.frame(a, 3.45, 1.15, 1.1, 0.09, 0.07, GREEN); w.shape([[a, 2.9], [a + 0.18, 3.34], [a - 0.18, 3.34]], TILE, 0.03); } w.arch(a, 0, 1.95, 2.62, FRAME, 0.02, 0, 10); w.arch(a, 0, 1.66, 2.46, '#8b7c55', 0.03, 0, 10); w.flat(a, 0, 1.4, 2.0, '#cdbf8c', 0.035); w.block(a, 0, 0.03, 2.0, 0.03, '#8b7c55', 0.03);
      if (i < g - 1) { const x = a + gap / 2; w.shape([[x, 2.0], [x + 0.17, 2.5], [x - 0.17, 2.5]], '#ffd9a0', 0.12, 0.98); w.block(x, 2.5, 0.38, 0.05, 0.16, COPPER); w.lamp(x, 2.7, 0.5, 1.5, 0.5); } } }
  for (const s of [-1, 1]) for (let y = -5; y > -L + 2; y -= 6) k.lamp(s * W * 0.22, y, H - 1.4, 3.2, 0.22);
}
