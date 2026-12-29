// ----- Move previews: one hands-four dancing just this move, on a loop -----
// What each move is, in plain words (our own descriptions; see docs/FIGURES.md).
const DESCRIPTIONS = Contra.byName(f => f.about);
// Moves animated from a description with some guesswork: worth checking by eye.
// Moves still simplified or not yet seen by a dancer (after the October 2026 review against The Caller's Box glossary
// and the English tutorial's animations; see docs/REVIEW.md).
const APPROX = new Set(['Balance the wave', 'Cross', 'Star through', 'Turn as a couple', 'Broken circle', 'Contra corners', 'Dixie twirl',
  'Promenade across', 'Turn alone', 'Half open ladies chain', 'Hey for four', 'Honour', 'Fall back']);
// Some moves need the dancers set up first: side by side with the chosen person, or couples on the sides.
const previews = new Map();
// The little dance a move's preview plays: its set-up (if it needs one) and the move, in the formation it's danced in.
function previewText(def, m, beats) {
  let setup = typeof def.setup === 'function' ? def.setup(m) : def.setup === 'triplet' || def.setup === 'none' ? '' : def.setup === 'triple' ? '(4) Ones cast off' : def.setup || Contra.SETUP[def.fig] || '';
  if (setup === 'pair') setup = /^srn/.test(m.who || '') ? '' : `(8) ${WHO_WORD[m.who] || 'Partner'} swing`;
  if (setup === 'facing') setup = `(8) ${m.who === 'partners' ? 'Neighbor' : 'Partner'} swing`;
  // Square moves are shown in a square (passing to the next square needs two squares of a grid).
  // English moves are shown in a proper set, as English dances almost always are (the half open ladies chain needs
  // a lark and a robin on each side, so it stays improper, as the tutorial describes it).
  // Same-role neighbors stand side by side in a proper set (in an improper or Becket one they are on the diagonal).
  const base = def.square || (def.setup === 'triplet' ? 'Triplet - Proper' : def.setup === 'triple' ? 'Triple Minor - Proper' : (def.ecd && def.fig !== 'openChain') || /^srn/.test(m.who || '') ? 'Duple Minor - Proper' : '');
  const line = sayMove(def, m);
  return { line, text: [base ? `FormationBase: ${base}` : '', 'A1', setup, `(${beats}) ${line}`, def.made ? '\nMove: ' + Contra.packMove(def.made) : ''].filter(Boolean).join('\n') };
}
function previewOf(def, m, beats) {
  if (!def || !def.fig) return null;
  const { line, text } = previewText(def, m, beats), key = [text, settings.swingRate].join('|');
  if (previews.has(key)) return previews.get(key);
  const dance = Contra.parseDance(text);
  const c = Contra.compile(dance, { lines: 1, sets: def.square === 'Grid Square' ? 2 : 1, passes: 1, loop: false, params: { swingBeatsPerTurn: settings.swingRate } });
  const last = c.calls[c.calls.length - 1], t0 = c.calls.find(q => q.src === last.src && q.pass === last.pass).t0, t1 = c.total, b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const d of c.dancers) for (let t = t0; t <= t1; t += 0.25) {
    const p = Contra.poseAt(c, d.id, t);
    b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x); b.minY = Math.min(b.minY, p.y); b.maxY = Math.max(b.maxY, p.y);
  }
  const pv = { c, t0, t1, beats: t1 - t0, bounds: b, line, clock: 0 };
  previews.set(key, pv);
  return pv;
}
// Where a looping preview is at: through the move, then a short pause holding the end.
const loopAt = pv => pv.t0 + Math.min(pv.beats, pv.clock % (pv.beats + 1.5));

const previewViews = new WeakMap();   // (each canvas's view, made the first time)
function drawPreview(cv, pv, t) {
  if (!previewViews.has(cv)) previewViews.set(cv, new FlatView(cv, { pad: { l: 0.55, r: 0.55, t: 0.55, b: 0.55 } }));
  previewViews.get(cv).draw(pv.c, t, { trailFrom: $('exTrail') && cv.id === 'exCanvas' && !$('exTrail').checked ? t : pv.t0, bounds: pv.bounds, hands: settings.hands });
}

