// ----- Squeezed: the accordion -----
// Its right half stays with its player, the left half goes out and back with the air, and the folds between are spread out evenly: a bone each. x is to the player's left, z out of the front, y up.
const FOLDS = 7;
instrument('accordion', { room: [1.1, 0.8], paint: { red: '#a11f2b', dark: '#5e1019', ivory: '#f4f1e8', ebony: '#17171a', silver: '#cdd0d6', fold: '#2a2326', edge: '#c9b88a', grille: '#e6dcc4' }, shapes: k => k.part('accordion', () => {
  k.block([-0.055, 0, 0], [0.055, 0.2, 0.09], 'red').block([-0.055, 0, 0.094], [0.035, 0.17, 0.006], 'grille').block([-0.145, -0.01, 0.045], [0.035, 0.195, 0.028], 'dark');
  for (let i = 0; i < 17; i++) k.face([-0.145, 0.17 - i * 0.0222, 0.0745], [0.034, 0, 0], [0, 0.0098, 0], 'ivory', [-0.145, 0, 0]); for (let i = 0; i < 16; i++) if (i % 7 !== 2 && i % 7 !== 6) k.block([-0.132, 0.159 - i * 0.0222, 0.0785], [0.02, 0.0055, 0.004], 'ebony');
  k.bone(1).block([0.05, 0, 0], [0.05, 0.19, 0.085], 'red').block([0.05, 0, 0.087], [0.032, 0.15, 0.004], 'grille').tube([[0.105, 0.15, 0.01, 0.012], [0.135, 0, 0.01, 0.014], [0.105, -0.15, 0.01, 0.012]], 'dark'); for (let i = 0; i < 6; i++) k.block([0.102, 0.12 - i * 0.045, -0.04], [0.004, 0.008, 0.03], 'silver');
  for (let i = 0; i < FOLDS; i++) k.bone(2 + i).block([0, 0, 0], [0.006, 0.192, 0.088], i % 2 ? 'edge' : 'dark').block([0, 0, 0], [0.022, 0.178, 0.074], 'fold'); }),
  play: p => {
    const { line, b, beat } = p, open = 0.25 + 0.75 * wave(Math.abs(((line.air(b) / 3.5) % 2) - 1)), lean = [0.03 + 0.01 * beat, -0.04 + 0.04 * open], c = p.chest(lean, 0.015 * p.slow(4)), O = c(0.235, -0.09, 0.14), F = frameOf(O, V3.sub(c(0.235, 0.91, 0.18), O), V3.sub(c(1, 0, 0.12), c(0, 0, 0)));
    const wide = 0.05 + 0.2 * open, turn = 0.1 + 0.4 * open, at = u => { const a = turn * u, r = wide / turn; return frameOf(on(F, r * Math.sin(a), -r * (1 - Math.cos(a)), 0), way(F, Math.cos(a), -Math.sin(a), 0), F.Z); }, end = at(1);
    const y = line.glide(b, q => (q ? 0.13 - Math.max(0, Math.min(1, (q.hi - 58) / 30)) * 0.27 : 0), 0.25), dip = 0.012 * line.lift(b);
    return { lean, gaze: -0.25 + 0.2 * p.slow(16), nod: [0.05 + 0.03 * beat, 0.05 * p.slow(8)], things: [['accordion', F, end, ...Array.from({ length: FOLDS }, (_, i) => at((i + 1) / (FOLDS + 1)))]],
      R: press(on(F, -0.145, y, 0.088 + dip), way(F, 0.75, 0.15, -0.35), way(F, -0.1, 0, -1), [-0.4, -0.75, -0.45]), L: grip(on(end, 0.115, -0.02, -0.03), way(end, -0.1, 0.2, 0.95), way(end, -1, 0, 0), [-0.5, 0.7, -0.55]) };
  } });
