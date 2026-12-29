// ----- Move previews: one hands-four dancing just this move, on a loop -----
// What each move is, in plain words (our own descriptions; see docs/FIGURES.md).
const DESCRIPTIONS = {
  ...Contra.byName(f => f.about),
  'Forward and back': 'In a square, the named couples (or everyone) walk four steps into the middle and four steps back.',
  'Promenade': 'In a square, partners side by side, lark on the inside, walk counter-clockwise around the square to the lark\'s home place, then wheel to face in.',
  'Grand right and left': 'In a square, face your partner and pull by right, then the next by left, and so on, larks going counter-clockwise and robins clockwise. Half way you meet your partner on the far side; all the way brings you home.',
  'Next square': 'In a grid square, the named couples pass through the middle of their square and carry on into the same place in the next square. A couple with no square beyond them turns as a couple to face back in.',
  'Rip and snort': 'In a square, everyone joins hands. One couple leads down the middle and under an arch made by the couple opposite, pulling the line after them. Then they let go of each other: the lark goes left, the robin right, and each draws half the line round the outside until everyone is home. The arching couple turn under their own arms to finish. Name another couple to have them lead: “Couple 3 rip and snort”.',
  'Split the ring': 'In a square, one couple goes down the middle and between the couple opposite. They part, lark to the left and robin to the right, and walk round the outside to home.',
  'Grand square': 'In a square, everyone walks the edges of a small square, four beats to a side, turning a quarter at each corner. The heads start forward while the sides back away from their partners. After 16 beats everyone is home, and then you do it all in reverse. Half stops after the first 16.',
  'Four robins chain': 'In a square, all four robins star by the right in the middle, half way round to the lark opposite (or three quarters, to the one after), who turns them with a courtesy turn.',
  'Weave the ring': 'A grand right and left without hands: larks go counter-clockwise and robins clockwise, passing right shoulders, then left, and so on until you meet your partner on the far side.',
  'Lead to the right': 'In a square, the named couples walk round to face the couple on their right, ready to dance with them. “On to the next” goes on to the couple after; “heads go home” brings them back.',
  'Promenade the outside': 'In a square, the named couples promenade counter-clockwise round behind the others, half way to the opposite place. It can go three quarters, or all the way home.',
  'Take a little peek': 'In a square, a couple facing another separates, and the two of them lean round behind the others to look at each other. Then they come back to the middle. Usually a swing follows.',
  'Around that couple': 'In a square, a couple facing another separates, goes round outside them, meets behind, and comes back between them. “Through that couple” goes between first, then back round the outside.',
  'Lady round the lady': 'In a square, a couple facing another goes between them and round the robin, the visiting robin leading. The robin then goes on round the lark alone, while the visiting lark waits: “lady round the lady, and the gent also; lady round the gent, and the gent don\'t go”.',
  'Chase the rabbit': 'In a square, a couple facing another weaves round the two of them, the lark chasing the robin round the other robin. Then the robin chases the lark round the other lark.',
  'Dive for the oyster': 'In a square, two couples join hands in a ring. The visiting couple ducks a little way under the others\' arch and backs out; then the others duck under theirs. No letting go.',
  'Birdie in the cage': 'In a square, two couples are together. The visiting robin (the birdie) stands in the middle while the other three circle left round. Then “birdie hops out and the crow hops in”: the lark takes a turn inside.',
  'Lead out and back': 'English: the two on each side take near hands, turn their backs on the set, walk out toward the wall, turn in toward each other, and lead back.',
  'Lead through and cast back': 'English: the active couple takes hands and leads between the other two, then parts and casts back round them on the outside to place.',
  'Fall back and come forward': 'English: both lines walk backward away from each other, four steps, and come forward again to place.',
  'Cast to the bottom': 'English, in a longer set: the active couple turns out and walks down the outside of the set, past everyone, to last place. The others move up.',
  'Dance-round': 'English: partners take a ballroom hold and waltz (or skip) round the other couple, each couple turning clockwise as they travel counter-clockwise.',
  'Half promenade': 'English: partners meet in the middle, take hands, and walk round counter-clockwise with the other couple to change places with them.',
  'Hole in the wall cross': 'Walk toward each other; just before you would bump, sidle around each other face to face in a half circle, then back away into each other\'s place.',
  'Chevron': 'English: one pair of corners (usually first corners) cross diagonally by the named shoulder; the other pair cast round the outside of their own side into the crossers\' places while the crossers back straight across into theirs. In a proper set, the couples end progressed.',
  'Siding': 'Walk toward the other dancer and a little to your left so your right shoulders come side by side in the middle (left siding is the mirror image), then fall back home. Often done right, then left.',
  'Sharp siding': 'Cecil Sharp\'s version: cross to each other\'s places passing left shoulders, turning to keep facing each other, then come back along the same track.',
  'Up a double': 'Holding hands with your partner, face up the hall, take four steps up (or three and a close), then four back to place.',
  'Fall back': 'Facing the middle of the set, walk backward away from it, often holding your neighbor\'s hand.',
  'Honour': 'Bow or curtsey to the named dancer. Shown as facing them with a small dip toward them.',
  'Clap': 'Clap in time to the music. Dancers stay where they are.',
  'Half open ladies chain': 'English: the robins meet in the middle and pull by right, going on to the far side. Each lark walks a small counter-clockwise loop along the side, away from home and back, and halfway round takes the arriving robin by the left hand to turn them half. Larks end home; robins end diagonally across from where they started.',
  'Dolphin hey': 'English: a hey for three across the set in which the active couple travel together as one unit, robin leading toward the robins\' side and lark leading back; at each end they turn around, so the lead changes. The other couple weave at the ends. Starts with the active couple in the middle of a line across.',
  'Crossover mirror hey': 'English, in a three-couple set: the first couple cross over at the very start, then each side heys for three, the two heys mirror images of each other. The first couple end crossed over.',
  'Hey for three on the side': 'English: one dancer (usually the first lark) crosses between the two dancers on the other side, passing the lower one by the right, and the three weave a figure eight along that side; the crosser loops back home at the end. The partner opposite waits.',
  'Cast across': 'English: the leaders (usually the robins), holding inside hands, lead across between the two dancers opposite, part, and cast back round the outside of them to their own places.',
  'Double figure eight': 'English: both couples dance a full figure eight at once, out of step: the twos cross up through the middle while the ones cast down around the outside (or the other way round), following the same track. Everyone ends at home.',
};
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

