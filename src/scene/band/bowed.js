// ----- Bowed: fiddles, violas, cellos, and the upright bass (plucked, as dance bands do) -----
// (Upright ones have x up and z to the front, so y is to the player's right.)
// Their outline, for a body one long: half of it, from the end with the pin to where the neck starts.
const VIOLIN = mirrored([[0, 0], [0.015, 0.15], [0.07, 0.235], [0.17, 0.285], [0.28, 0.28], [0.36, 0.23], [0.4, 0.165], [0.5, 0.15], [0.6, 0.155], [0.65, 0.2], [0.74, 0.225], [0.86, 0.21], [0.95, 0.14], [1, 0.06]]);
// A body of the family: `L` long, `deep`, its neck `neck` long, with strings `up` above its front at the bridge.
function violinBody(k, L, deep, neck, up, w = 1) {
  const s = L, h = deep / 2, line = VIOLIN.map(([x, y]) => [x * L, y * L * w]);
  k.slab(line, -h, h, 'wood', { side: 'rib', bulge: 0.028 * s, mid: [0.5 * s, 0] });
  k.block([0.47 * s, 0, h + up * 0.45], [0.008 * s, 0.055 * s, up * 0.5], 'pale').block([0.16 * s, 0, h + up * 0.55], [0.15 * s, 0.034 * s, 0.008 * s], 'black');   // (the bridge and the tailpiece)
  for (const y of [1, -1]) k.block([0.5 * s, y * 0.105 * s, h + 0.014 * s], [0.075 * s, 0.007 * s, 0.006 * s], 'black');   // (the f-holes)
  k.tube([[0.96 * s, 0, 0, 0.034 * s], [s + neck, 0, h * 0.6, 0.026 * s]], 'rib').block([(0.72 * s + s + neck) / 2, 0, h + up * 0.62], [(0.28 * s + neck) / 2, 0.034 * s, 0.011 * s], 'black');
  const e = s + neck; k.tube([[e, 0, h * 0.6, 0.027 * s], [e + 0.16 * s, 0, h * 0.2, 0.024 * s], [e + 0.23 * s, 0, h * 0.2 + 0.03 * s, 0.03 * s], [e + 0.235 * s, 0, h * 0.2 + 0.05 * s, 0.001]], 'rib'); for (const [x, y] of [[0.05, 1], [0.1, -1], [0.14, 1], [0.18, -1]]) k.block([e + x * s, y * 0.055 * s, h * 0.4], [0.008 * s, 0.035 * s, 0.013 * s], 'black');
  for (const y of [-1.5, -0.5, 0.5, 1.5]) k.face([(0.3 * s + e) / 2, y * 0.015 * s, h + up * 0.8], [(e - 0.3 * s) / 2, 0, 0], [0, 0.003 * s ** 0.5, 0], 'string', [0.5 * s, 0, 0]);
}
// A bow along its own x, the hand's end at 0.
const bowShape = (k, L) => { k.tube([[-0.02, 0, 0.012, 0.0055], [L * 0.5, 0, 0.004, 0.0045], [L, 0, 0.018, 0.004]], 'stick', { n: 5 }).block([0.03, 0, 0], [0.022, 0.006, 0.011], 'black').block([L - 0.006, 0, 0.004], [0.006, 0.005, 0.014], 'stick').block([L / 2, 0, -0.011], [L / 2 - 0.02, 0.0045, 0.0015], 'hair'); };
// Which string a note is on (0 the lowest), and how far up it the finger goes (metres), when the lowest is `low` and the strings are fifths apart.
const stringOf = (m, low) => Math.max(0, Math.min(3, Math.floor((m - low) / 7))), stopAt = (m, low, L) => L * (1 - 2 ** (-Math.max(0, m - low - 7 * stringOf(m, low)) / 12));

function fiddler(low, L) {
  const S = L / 0.355;
  return p => {
    const { line, b, beat } = p, up = line.awake(b), sing = line.sounding(b), string = line.glide(b, q => (q ? stringOf(q.hi, low) : 1.5), 0.16), stop = line.glide(b, q => (q ? stopAt(q.hi, low, 0.33 * S) : 0.03), 0.12), u = line.bow(b), tilt = 0.27 - 0.2 * string;
    const lean = [0.05 + 0.03 * p.slow(4), 0.07 * p.slow(8, 1) + 0.02], c = p.chest(lean, 0.012 * p.slow(4)), F = frameOf(c(0.045, 0.085, 0.4), V3.sub(c(0.86, 0.6, 0.36 + 0.02 * beat), c(0.045, 0.085, 0.4)), V3.sub(c(0.05, -0.12, 1), c(0, 0, 0)));
    // The bow crosses the strings between the bridge and the fingerboard, at a slope that says which one it's on.
    const P = on(F, 0.6 * L, 0, 0.028 * S + 0.02 * S + 0.014 + 0.045 * (1 - up)), d = way(F, 0.05, -Math.cos(tilt), Math.sin(tilt) - 0.1 * (1 - up)), B = frameOf(V3.add(P, d, u), d.map(v => -v), way(F, 0, 0, 1)), hand = on(B, 0.02, 0, 0.02);
    const N = on(F, L + 0.13 * S - stop, 0, 0.01), tap = 0.012 * (1 - line.lift(b));
    return { lean, sway: 0.012 * p.slow(4), gaze: 0.42, nod: [0.1 + 0.045 * sing * beat, 0.16], things: [['fiddle' + low, F], ['bow', B]],
      R: grip(hand, V3.add(way(B, 0.55, 0, -0.75), way(F, 0.35, 0, 0)), way(B, 0.5, 0.1, -0.5), [-0.15, -0.8, -0.35 + 0.22 * (1.5 - string)]),
      L: grip(V3.add(N, way(F, 0, -0.012 - tap, -0.03)), way(F, -0.25, -0.12, 1), way(F, -0.35, 1, 0.15), [0.1, -0.15, -1]) };
  };
}
const STRINGS_PAINT = { wood: '#9a4f22', rib: '#713514', black: '#1d1816', pale: '#e3c48f', string: '#cfcac0', stick: '#5d2f17', hair: '#ece6d6' };
const bow = k => k.part('bow', () => bowShape(k, 0.72));
instrument('fiddle', { room: [0.95, 0.8], paint: STRINGS_PAINT, shapes: k => { k.part('fiddle55', () => violinBody(k, 0.355, 0.036, 0.135, 0.03)); bow(k); }, play: fiddler(55, 0.355) });
instrument('viola', { room: [1, 0.8], paint: { ...STRINGS_PAINT, wood: '#8a3f1c' }, shapes: k => k.part('fiddle48', () => violinBody(k, 0.405, 0.04, 0.15, 0.032)), play: fiddler(48, 0.405) });
instrument('strings', { room: [0.95, 0.8], friends: ['strings', 'strings'], paint: STRINGS_PAINT, play: fiddler(55, 0.355) });

// The cello stands on its pin between its player's knees, and leans back on them.
instrument('cello', { sits: 0.46, room: [1.05, 1], back: true, turn: 0.15, paint: { ...STRINGS_PAINT, wood: '#a3551f', pin: '#b9bcc2' }, shapes: k => { k.part('cello', () => { violinBody(k, 0.76, 0.125, 0.27, 0.075, 0.98); k.wire([-0.32, 0, 0], [0.02, 0, 0], 0.006, 'pin'); }); },
  play: p => {
    const { line, b } = p, up = line.awake(b), string = line.glide(b, q => (q ? stringOf(q.lo, 36) : 1.5), 0.2), stop = line.glide(b, q => (q ? stopAt(q.lo, 36, 0.68) : 0.1), 0.2), u = line.bow(b, 0.09, 0.4), tilt = 0.3 - 0.2 * string;
    const lean = [0.13 + 0.03 * p.slow(8), 0.03 * p.slow(8, 2)], c = p.chest(lean), F0 = frameOf([0.54, 0.0, 0.012], V3.sub(c(0.1, 0.115, 0.36), [0.54, 0.0, 0.012]), [1, 0, 0.6]), F = shifted(F0, 0.32, 0, 0);
    const P = on(F, 0.43, 0, 0.145 + 0.05 * (1 - up)), d = way(F, 0, Math.cos(tilt), Math.sin(tilt) * 0.8 + 0.1), B = frameOf(V3.add(P, d, u), d.map(v => -v), way(F, 0, 0, 1)), N = on(F, 0.98 - stop, 0, 0.12);
    return { lean, gaze: -0.1, nod: [0.12, -0.06], feet: { L: [0.42, 0.4], R: [0.38, -0.4] }, things: [['cello', F], ['bow', B]], R: grip(on(B, 0.02, 0, 0.02), way(B, 0.5, -0.5, -0.6), way(B, 0.4, 0, -0.8), [-0.3, -0.8, 0.1]), L: grip(N, way(F, -0.15, 1, 0.1), way(F, 0, 0.1, -1), [-0.2, 0.9, -0.4]) };
  } });

// The upright bass: plucked by the fingers of the right hand, over the end of the fingerboard.
instrument('bass', { room: [1.05, 0.95], back: true, turn: 0.12, paint: { ...STRINGS_PAINT, wood: '#8f4a20', rib: '#5f2c12', pin: '#b9bcc2' }, shapes: k => k.part('bass', () => { violinBody(k, 1.1, 0.19, 0.42, 0.1, 1.02); k.wire([-0.14, 0, 0], [0.02, 0, 0], 0.009, 'pin'); }),
  play: p => {
    const { line, b, beat } = p, up = line.awake(b), stop = line.glide(b, q => (q ? 0.08 + 0.55 * (1 - 2 ** (-((q.lo - 28) % 5 + (q.lo > 43 ? q.lo - 43 : 0)) / 12)) * 1.6 : 0.2), 0.3), pull = line.strum(b), lean = [0.05 + 0.012 * beat, 0.03 * p.slow(4) - 0.03], c = p.chest(lean, -0.03);
    const F0 = frameOf([0.42, 0.27, 0.01], [-0.15, -0.045, 1], [1, -0.75, 0.1]), F = shifted(F0, 0.14, 0, 0), N = on(F, 1.42 - stop, 0, 0.14), P = on(F, 0.8, 0.02 + 0.055 * pull * up, 0.19 + 0.02 * (1 - up));
    return { lean, sway: -0.03, gaze: 0.12, nod: [0.05 + 0.05 * beat, -0.05], things: [['bass', F]], R: press(P, way(F, -0.35, -0.9, -0.1), way(F, 0, -0.2, -1), [-0.35, -0.85, 0.05]), L: grip(N, way(F, 0.1, 0.95, 0.15), way(F, 0, -0.1, -1), [-0.1, 0.85, -0.5]) };
  } });
