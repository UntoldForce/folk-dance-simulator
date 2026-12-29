// ----- Moves and their modifiers -----
// Each move has a base and up to three modifiers: who dances it, which side (hand, shoulder or direction),
// and how far. `say` writes the move as a line of dance text; modifiers fill in {who}, {side} and {amt}.
// Numbered and same-role neighbors (Nicole): who they are, how a line of dance writes them, and how to know them again.
// "Lark 2" is the larks with the lark of their 2nd neighbor couple (The Caller's Box: "N2 women allemande").
const WHO_EXTRA = {
  n2: { word: 'N2 neighbor', label: 'Neighbor 2 (N2)', re: /^(?:n2|neighbou?rs? n2|n2 neighbou?rs?|2nd neighbou?rs?|second neighbou?rs?)$/ },
  n3: { word: 'N3 neighbor', label: 'Neighbor 3 (N3)', re: /^(?:n3|neighbou?rs? n3|n3 neighbou?rs?|3rd neighbou?rs?|third neighbou?rs?)$/ },
  srn: { word: 'Same-role neighbors', label: 'Same-role neighbors (SRN)', re: /^(?:same[- ]role neighbou?rs?|srn1?)$/ },
  srn2: { word: 'Same-role N2', label: 'Same-role N2 (SRN2)', re: /^(?:same[- ]role n2(?: neighbou?rs?)?|srn2)$/ },
  srn3: { word: 'Same-role N3', label: 'Same-role N3 (SRN3)', re: /^(?:same[- ]role n3(?: neighbou?rs?)?|srn3)$/ },
  larks2: { word: 'N2 larks', role: 0, n: 2, re: /^n2 (?:larks|men|gents)$/ },
  larks3: { word: 'N3 larks', role: 0, n: 3, re: /^n3 (?:larks|men|gents)$/ },
  robins2: { word: 'N2 robins', role: 1, n: 2, re: /^n2 (?:robins|women|ladies)$/ },
  robins3: { word: 'N3 robins', role: 1, n: 3, re: /^n3 (?:robins|women|ladies)$/ },
};
const PAIR = ['partners', 'neighbors', 'shadows', 'corners', 'firstCorners', 'secondCorners', 'larks', 'robins', 'ones', 'twos', 'threes', ...Object.keys(WHO_EXTRA)];
// The Other… menu in groups, so "Ones" reads as the 1s (the actives), not neighbor 1.
const WHO_GROUPS = [['Neighbors by number', ['n2', 'n3']], ['Same role', ['srn', 'srn2', 'srn3']], ['One role', ['larks', 'robins', 'larks2', 'larks3', 'robins2', 'robins3']],
  ['Couples', ['ones', 'twos', 'threes']], ['Others', ['shadows', 'corners', 'firstCorners', 'secondCorners']]];
const WHO_WORD = { all: 'Everyone', partners: 'Partner', neighbors: 'Neighbor', shadows: 'Shadow', corners: 'Corner', firstCorners: 'First corners', secondCorners: 'Second corners', larks: 'Larks', robins: 'Robins', ones: 'Ones', twos: 'Twos', threes: 'Threes', heads: 'Heads', sides: 'Sides', opposites: 'Opposite' };
const WHO_LABEL = { all: 'Everyone', partners: 'Partners', neighbors: 'Neighbors', shadows: 'Shadows', corners: 'Corners', firstCorners: 'First corners', secondCorners: 'Second corners', larks: 'Larks', robins: 'Robins', ones: 'Ones', twos: 'Twos', threes: 'Threes', heads: 'Heads', sides: 'Sides' };
// Sides are stored as 'L' or 'R'. `spin` is the way the move turns seen from above: 1 counter-clockwise, -1 clockwise.
const SIDES = {
  hand: { words: ['left', 'right'], labels: ['Left hand', 'Right hand'], spin: [1, -1] },
  ring: { words: ['left', 'right'], labels: ['Left', 'Right'], spin: [-1, 1] },        // circle left travels clockwise
  shoulder: { words: ['left', 'right'], labels: ['Left shoulder', 'Right shoulder'], spin: [1, -1] },
  pass: { words: ['left', 'right'], labels: ['Left', 'Right'], spin: [0, 0] },
  rot: { words: ['counterclockwise', 'clockwise'], labels: ['Counter-clockwise', 'Clockwise'], spin: [1, -1] },
  way: { words: ['left', 'right'], labels: ['Left', 'Right'], spin: [0, 0] },
  hands: { words: ['(LH)', '(RH)'], labels: ['Left hands', 'Right hands'], spin: [0, 0], none: 'No hands' },
};
const AMOUNTS = {
  chain4: [[0.5, 'Across the square'], [0.75, 'Three quarters']],
  steps: [[0.5, 'A little'], [1, 'A step'], [2, 'Two steps']],
  turns: [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, 'Once'], [1.25, '1¼'], [1.5, 'Once and a half'], [1.75, '1¾'], [2, 'Twice']],
  places: [[0.25, '1 place'], [0.5, '2 places'], [0.75, '3 places'], [1, 'All the way'], [1.25, '5 places']],
  half: [[0.5, 'Half'], [1, 'Full']],
  hands: [[2, '2 hands'], [3, '3 hands'], [4, '4 hands']],
};
// Who a move is danced by, as written: one of the usual words, or the caller's own ("Custom…": "Same-role N2").
const whoWord = m => (m.who === 'custom' ? m.whoText || '' : WHO_EXTRA[m.who] ? WHO_EXTRA[m.who].word : WHO_WORD[m.who] || '');
// The moves in the order the editor lists them. A name by itself is a figure with a file of its own (src/figures/), which says the
// rest; one that isn't named here comes at the end of its family.
// (A figure's file uses plain names. Here they become the list's short ones, and `plainly` turns a move's back.)
const shortly = ({ amount: amt, direction: go, ricochet: rico, ...d }) => ({ ...d, ...(amt === undefined ? {} : { amt }), ...(go === undefined ? {} : { go }), ...(rico === undefined ? {} : { rico }) });
const plainly = m => ({ ...m, amount: m.amt, direction: m.go, ricochet: m.rico, ricochetWhen: m.ricoWhen });
const SAY_TOOLS = { whoWord, WHO_WORD, WHO_LABEL, SIDES, AMOUNTS };   // (what a file's `say` and `setup` can write with)
const written = f => (typeof f === 'function' ? m => f(plainly(m), SAY_TOOLS) : f);
const fromFile = Contra.byName(({ code, name, choices, usual, editor: { family, say, recognize, english, setup, ...more } }) => {
  const { who, direction, ...rest } = choices || {}, d = usual || {};   // (a version says null for what the main figure has and it doesn't)
  return { label: name, fig: code, cat: family, ...(who ? { who: who === 'anyPair' ? PAIR : who } : {}), ...rest, ...(direction ? { dirs: true } : {}), d: shortly(d),
    say: typeof say === 'function' ? written(say) : say.replace('{amount}', '{amt}'), ...(recognize ? { re: recognize } : {}), ...(english ? { ecd: true } : {}), ...(setup ? { setup: written(setup) } : {}),
    beats: Contra.usualBeats({ fig: code, turns: d.amount }), ...more };   // (`more` has the file's own `beats` for the editor, if it's different)
});
const POOL = [
  'Allemande',
  'Balance and swing',
  'Swing',
  'Shoulder round',
  'Arm turn',
  'Two-hand turn',
  'Hand turn',
  'Bentley allemande',
  'Pull by',
  'Box the gnat',
  'Pass through',
  'Swat the flea',
  'California twirl',
  'Star through',
  'Roll away',
  'Half sashay',
  'Trade',
  'Arch and dive',
  'Cross trails',
  'Cross',
  { cat: 2, label: 'Hole in the wall cross', fig: 'holeInWall', who: PAIR, d: { who: 'firstCorners' }, beats: 4, say: '{who} hole in the wall cross', re: /hole in the wall/, ecd: true },
  { cat: 2, label: 'Chevron', fig: 'chevron', who: ['firstCorners', 'secondCorners'], side: 'pass', d: { who: 'firstCorners', side: 'R' }, beats: 8, say: '{who} chevron, crossing by the {side}', re: /chevron/, ecd: true },
  'Balance',
  'Long lines',
  'Short lines',
  'Back to back',
  { cat: 3, label: 'Siding', fig: 'siding', who: PAIR, side: 'shoulder', d: { who: 'partners', side: 'R' }, beats: 8, say: '{who} side {side}', re: /\bsid(e|ing)\b/, ecd: true },
  { cat: 3, label: 'Sharp siding', fig: 'sharpSiding', who: PAIR, d: { who: 'partners' }, beats: 8, say: '{who} sharp siding', re: /sharp siding|swirly/, ecd: true },
  { cat: 3, label: 'Up a double', fig: 'upDouble', d: {}, beats: 8, say: 'Up a double and back', re: /(up|down) a double/, ecd: true },
  { cat: 3, label: 'Fall back and come forward', fig: 'fallBack', d: {}, beats: 8, say: 'Fall back and come forward', re: /fall back\b.*(forward|together|return)/, ecd: true },
  { cat: 3, label: 'Lead out and back', fig: 'leadAway', d: {}, beats: 8, say: 'Neighbors lead out and back', re: /lead (out|away)/, ecd: true },
  { cat: 3, label: 'Lead through and cast back', fig: 'leadThrough', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} lead through and cast back', re: /lead .*cast/, ecd: true },
  'Lead down and back',
  { cat: 3, label: 'Fall back', fig: 'fallBack', d: {}, beats: 4, say: 'Fall back', re: /fall back/, ecd: true },
  'Return',
  'Adjust',
  { cat: 3, label: 'Honour', fig: 'honour', who: PAIR, d: { who: 'partners' }, beats: 2, say: 'Honour {who_l}', re: /hono(u)?r|bow|curts/, ecd: true },
  { cat: 3, label: 'Clap', fig: 'clap', d: {}, beats: 2, say: 'Clap', re: /\bclap/, ecd: true },
  { cat: 3, label: 'Take a little peek', fig: 'peek', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} take a little peek', re: /peek/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 3, label: 'Dive for the oyster', fig: 'oyster', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} dive for the oyster', re: /oyster/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 3, label: 'Grand square', fig: 'grandSquare', amount: 'half', d: { amt: 1 }, beats: 32, say: m => (m.amt === 0.5 ? 'Half grand square' : 'Grand square'), re: /grand square/, square: 'Square' },
  { cat: 3, label: 'Forward and back', fig: 'forwardBack', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} forward and back', re: /forward (and|&) back/, square: 'Square' },
  'Do-si-do',
  'Seesaw',
  'Mad robin',
  'Set',
  'Turn single cloverleaf',
  'Turn single',
  'Form an alternating wave of four',
  'Form a wave of four',
  'Short wavy lines',
  'Form long waves',
  'Pass the ocean',
  'Pass the sea',
  'Balance the wave',
  'Trade the wave',
  'Slide',
  'Walk forward on a diagonal',
  'Long wave in the middle',
  'Swing through',
  'Spin the top',
  'Circulate',
  'Walk and dodge',
  'Scoot back',
  'Balance the ring',
  'Circle',
  'Single file around the set',
  'Single file promenade',
  'Star',
  'Facing star',
  'Box circulate',
  'Petronella',
  'Poussette',
  'Couples do-si-do',
  { cat: 4, label: 'Dance-round', fig: 'coupleRound', d: {}, beats: 16, say: 'Partners waltz around', re: /(waltz|polka|dance) (a)?round|dance-?round/, ecd: true },
  { cat: 4, label: 'Half promenade', fig: 'promenade', d: {}, beats: 8, say: 'Partners half promenade', re: /half promenade/, ecd: true },
  'Basket swing',
  { cat: 4, label: 'Birdie in the cage', fig: 'birdie', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 16, say: '{who} birdie in the cage', re: /cage/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  'Half draw poussette',
  'Broken circle',
  'Star promenade',
  'Weathervane',
  'Courtesy turn',
  'Turn as a couple',
  'English gate',
  'Gate',
  'Butterfly whirl',
  'Dixie twirl',
  'Turn alone',
  'Orbit',
  'Robins chain',
  'Larks chain',
  'Right and left through',
  'Flutterwheel',
  'Square through',
  { cat: 6, label: 'Four robins chain', fig: 'grandChain', who: ['robins', 'larks'], amount: 'chain4', d: { who: 'robins', amt: 0.5 }, beats: 8, say: m => `Four ${m.who === 'larks' ? 'larks' : 'robins'} chain${m.amt === 0.75 ? ' 3/4' : ''}`, re: /chain/, square: 'Square' },
  'Circular hey for three couples',
  'Rights and lefts',
  { cat: 6, label: 'Half open ladies chain', fig: 'openChain', d: {}, beats: 8, say: 'Half open ladies chain', re: /open (ladies|robins|women)'? chain/, ecd: true },
  'Give and take',
  'Hey for four',
  'Hey for three',
  { cat: 7, label: 'Around that couple', fig: 'roundCouple', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} around that couple', re: /couple/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 7, label: 'Chase the rabbit', fig: 'roundTwo', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 16, say: '{who} chase the rabbit', re: /chase/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 7, label: 'Lady round the lady', fig: 'roundTwo', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 16, say: '{who} lady round the lady', re: /round/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 7, label: 'Dolphin hey', fig: 'dolphinHey', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 16, say: '{who} dolphin hey across the set', re: /dolphin hey/, ecd: true },
  { cat: 7, label: 'Crossover mirror hey', fig: 'crossoverMirrorHey', d: {}, beats: 16, say: 'Ones crossover mirror hey', re: /crossover mirror hey/, ecd: true, setup: 'triplet' },
  { cat: 7, label: 'Hey for three on the side', fig: 'heyThreeSide', d: {}, beats: 8, say: 'First lark crosses for a hey for three with the robins', re: /(1st|first|2nd|second) \w+ .*hey for (three|3)/, ecd: true },
  { cat: 7, label: 'Double figure eight', fig: 'doubleFigureEight', d: {}, beats: 16, say: 'Double figure eight, 2s cross up as 1s cast down', re: /double (full )?figure.?(8|eight)/, ecd: true },
  'Figure eight',
  'Slice',
  'Lead down',
  'Down the outside',
  'Down the hall',
  'Up the hall',
  { cat: 8, label: 'Cast to the bottom', fig: 'toBottom', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} cast to the bottom', re: /bottom|third place|last place/, ecd: true, setup: 'triplet' },
  'Cast off',
  'Long cast',
  { cat: 3, label: 'Cast across', fig: 'castAcross', who: ['robins', 'larks'], d: { who: 'robins' }, beats: 8, say: '{who} lead between and cast across', re: /cast across|lead (between|through) .*cast/, ecd: true },
  'Cast down',
  // (Larks or robins alone shift into the places the others leave: the preview first sends the others into a long wave in the center.)
  'Shift',
  'Veer',
  { cat: 8, label: 'Rip and snort', fig: 'ripSnort', d: {}, beats: 16, say: 'Rip and snort', re: /snort/, square: 'Square' },
  { cat: 8, label: 'Lead to the right', fig: 'leadOut', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 4, say: '{who} lead to the right', re: /lead/, square: 'Square' },
  { cat: 8, label: 'Split the ring', fig: 'splitRing', d: {}, beats: 12, say: 'Couple one split the ring', re: /split|separate/, square: 'Square' },
  { cat: 8, label: 'Weave the ring', fig: 'grandRL', d: {}, beats: 8, say: 'Weave the ring', re: /weave/, square: 'Square' },
  { cat: 8, label: 'Promenade the outside', fig: 'promenade', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} promenade halfway around the outside', re: /outside|halfway/, square: 'Square' },
  'Zig zag',
  // (`meet`: whether the line sends the couples on to new neighbors, kept as the dance has it.)
  'Promenade around the set',
  { cat: 8, label: 'Promenade', fig: 'promenade', d: {}, beats: 8, say: 'Promenade home', re: /promenade/, square: 'Square', setup: '(8) Grand right and left' },
  { cat: 8, label: 'Grand right and left', fig: 'grandRL', amount: 'half', d: { amt: 0.5 }, beats: 8, say: m => (m.amt === 1 ? 'Grand right and left all the way' : 'Grand right and left'), re: /grand right/, square: 'Square' },
  { cat: 8, label: 'Next square', fig: 'nextSquare', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} pass through to the next square', re: /next square/, square: 'Grid Square' },
  'Promenade across',
  'Contra corners',
].map(d => (typeof d === 'string' ? fromFile[d] : d));
POOL.push(...Object.values(fromFile).filter(d => !POOL.includes(d)));
const FIG_NAMES = Object.fromEntries(POOL.filter(d => d.fig).map(d => [d.fig, d.label]));

const amtText = (def, a) => {
  if (a == null) return '';
  if (def.amount === 'hands') return String(a);
  if (def.amount === 'half') return a === 0.5 ? '1/2' : '1';
  if (a === 1 && /do-si-do|seesaw|gypsy/.test(def.say)) return '';   // "once around" is the default for these
  const whole = Math.floor(a + 1e-9), f = ['', '1/4', '1/2', '3/4'][Math.round((a - whole) * 4)];
  return whole && f ? `${whole} & ${f}` : f || String(whole);
};
// Whether words before a move ("Neighbors", "the larks") are just one of the usual choices, any role names.
const usualWho = w => {
  const norm = x => x.toLowerCase().replace(/^the\s+/, '').replace(/s$/, '');
  const words = [...Object.values(WHO_WORD), ...Object.values(WHO_LABEL), ...Object.values(ROLE_SETS).flat(), 'all', '1s', '2s'].map(norm);
  return words.includes(norm(w));
};
// Write a move with its modifiers as a line of dance text.
function sayMove(def, m) {
  const side = def.side && m.side ? (m.side === 'handy' ? 'handy hand' : SIDES[def.side].words[m.side === 'L' ? 0 : 1]) : '';
  let t = typeof def.say === 'function' ? def.say(m)
    : def.say.replace('{who_l}', m.who ? whoWord(m).toLowerCase() : '').replace('{who}', m.who ? whoWord(m) : '')
      .replace('{side}', side).replace('{amt}', amtText(def, m.amt));
  t = t.replace(/\s+/g, ' ').trim();
  return roleWords(t.charAt(0).toUpperCase() + t.slice(1));
}
// Which pool move a figure in the dance is: by its animated figure, or by recognising its text.
function moveOf(k) {
  if (k.made) return madeDef(k.made);
  const full = (k.text || '').toLowerCase(), t = full.replace(/^(partners?|neighbou?rs?|ones|twos|larks|robins|men|women|gents|ladies)\s+/, '');
  const byText = d => d.re && (d.re.test(t) || d.re.test(full));
  // Several pool moves can share one animated figure (robins and larks chain, cast off and cast down): pick by text.
  if (k.fig === 'cue') return null;
  if (k.fig) { const same = POOL.filter(d => d.fig === k.fig); return same.find(byText) || same.find(d => !d.re) || same[0]; }
  return POOL.find(byText) || null;
}
// Read a placed figure's modifiers back, from what was parsed or from its text.
function readMods(def, k) {
  const t = k.text.toLowerCase(), m = { ...def.d };
  const kw = k.fig === 'hey' ? k.starter : k.who;
  if (def.who) { const w = kw && def.who.includes(kw) ? kw : def.who.find(w => new RegExp(`\\b${w.replace(/s$/, '')}`).test(t)); if (w) m.who = w; }
  // (Someone the usual choices don't name, "Same-role N2 pull by right", "N2 neighbor pull by left": a custom who,
  // the words before the move, kept as written.)
  if (def.who && typeof def.say === 'string' && /^\{who\}\s/.test(def.say)) {
    const phrase = def.say.replace(/^\{who\}\s+/, '').split('{')[0].trim().toLowerCase(), at = phrase ? t.indexOf(phrase) : -1;
    const before = at > 0 ? k.text.slice(0, at).trim() : '';
    if (before && !usualWho(before)) { m.who = 'custom'; m.whoText = before; }
    // (Unless they are one of the numbered or same-role choices: "N2 neighbor", "Same-role N3", "N2 robins".)
    const extra = before && Object.keys(WHO_EXTRA).find(w => def.who.includes(w) && WHO_EXTRA[w].re.test(before.toLowerCase().replace(/\s+/g, ' ')));
    if (extra) { m.who = extra; delete m.whoText; }
  }
  if (def.side) {
    if (k.fig && ('side' in k || 'hand' in k || 'dir' in k)) m.side = 'side' in k ? k.side : 'hand' in k ? k.hand : typeof k.dir === 'number' ? (k.dir > 0 ? 'L' : 'R') : k.dir;
    else if (def.side === 'rot') m.side = /counter-?clockwise|ccw/.test(t) ? 'L' : /clockwise|\bcw\b/.test(t) ? 'R' : m.side;
    else if (def.side === 'hands') m.side = /\(lh\)/.test(t) ? 'L' : /\(rh\)/.test(t) ? 'R' : null;
    else m.side = /\bleft\b/.test(t) ? 'L' : /\bright\b/.test(t) ? 'R' : m.side;
  }
  if (def.dirs && k.go) m.go = k.go;
  if ('meet' in def.d) m.meet = !!k.meet;
  if (def.amount === 'steps' && k.steps) m.amt = k.steps;
  if (def.ricochet) m.rico = k.ricochet && k.ricochet[0] && ['robins', 'larks'].includes(k.ricochet[0].who) ? k.ricochet[0].who : null;
  if (m.rico) m.ricoWhen = k.ricochet[0].time === 'all' || k.ricochet.length > 1 && k.ricochet.every(q => q.who === m.rico) ? ' both times' : k.ricochet[0].time === 1 ? ' first time' : k.ricochet[0].time === 2 ? ' second time' : '';   // (which time, if the card says)
  if (def.amount && def.amount !== 'steps') {
    if (k.fig && k.turns != null) m.amt = k.turns;
    else if (def.amount === 'half') m.amt = /half|1\/2/.test(t) ? 0.5 : /\b(full|1)\b|for four|figure eight/.test(t) && !/half/.test(t) ? 1 : m.amt;
    else { const n = parseAmount(t); if (n) m.amt = n; }
  }
  return m;
}
function parseAmount(t) {
  t = t.replace(/two-hand/g, '').replace(/½/g, ' 1/2').replace(/&|\band\b/g, ' ');
  let total = 0, found = false;
  for (const tok of t.match(/\d+\s*\/\s*\d+|\d+(\.\d+)?/g) || []) { const [n, d] = tok.split('/').map(Number); total += d ? n / d : n; found = true; }
  return found ? total : null;
}
// A new figure for the dance from a move and its modifiers; read back through the parser so animated moves get their settings.
// The beats a move is usually given for how far it goes: half an allemande half as long as a whole one.
function usualFor(def, m = def.d) {
  if (def.ecd && def.amount && def.fig === 'squareThrough') return def.beats * m.amt / def.d.amt;   // (rights and lefts: four beats a change)
  return (def.fig && def.fig !== 'swing' && def.fig !== 'balance' && (def.amount || !def.beats) && Contra.usualBeats({ fig: def.fig, turns: m.amt })) || def.beats || 4;
}
