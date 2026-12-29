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
// The moves in the order the editor lists them. A name by itself is a figure with a file of its own (src/figures/), which says the
// rest; one that isn't named here comes at the end of its family.
// (A figure's file uses plain names, and this is the one place they become the list's short ones.)
const fromFile = Contra.byName(({ code, name, choices = {}, usual: { amount, ...usual } = {}, editor: { family, say, recognize, english, ...more } }) => ({
  label: name, fig: code, cat: family, ...choices, ...(choices.who === 'anyPair' ? { who: PAIR } : {}), d: { ...usual, ...(amount == null ? {} : { amt: amount }) },
  say: typeof say === 'function' ? m => say(plainly(m)) : say.replace('{amount}', '{amt}'), ...(recognize ? { re: recognize } : {}), ...(english ? { ecd: true } : {}),
  beats: Contra.usualBeats({ fig: code, turns: amount }), ...more }));   // (`more` has the file's own `beats` for the editor, if it's different)
const POOL = [
  'Allemande',
  { cat: 1, label: 'Balance and swing', fig: 'balance', who: PAIR, d: { who: 'neighbors' }, beats: 16, say: '{who} balance & swing', re: /balance (and|&) swing/ },
  { cat: 1, label: 'Swing', fig: 'swing', who: PAIR, beats: 8, d: { who: 'partners' }, say: '{who} swing' },
  { cat: 1, label: 'Shoulder round', fig: 'shoulderRound', who: PAIR, side: 'shoulder', amount: 'turns', d: { who: 'partners', side: 'R', amt: 1 }, beats: 8, say: '{who} {side} shoulder round {amt}', re: /shoulder a?round|gyps/ },
  'Arm turn',
  'Two-hand turn',
  'Hand turn',
  'Bentley allemande',
  { cat: 2, label: 'Pull by', fig: 'pullBy', who: PAIR, side: 'pass', d: { who: 'partners', side: 'R' }, say: '{who} pull by {side}' },
  { cat: 2, label: 'Box the gnat', fig: 'boxTheGnat', who: PAIR, d: { who: 'neighbors' }, say: '{who} box the gnat' },
  { cat: 2, label: 'Pass through', fig: 'passThrough', who: PAIR, side: 'pass', d: { who: 'partners', side: 'R' }, beats: 4, say: '{who} pass through by the {side}', re: /pass (through|thru)/ },
  { cat: 2, label: 'Swat the flea', fig: 'swatTheFlea', who: PAIR, d: { who: 'neighbors' }, beats: 4, say: '{who} swat the flea', re: /swat the flea/ },
  { cat: 2, label: 'California twirl', fig: 'californiaTwirl', who: PAIR, d: { who: 'partners' }, beats: 4, say: '{who} California twirl', re: /california twirl/ },
  { cat: 2, label: 'Star through', fig: 'starThrough', who: PAIR, d: { who: 'neighbors' }, beats: 4, say: '{who} star through', re: /star (through|thru)/ },
  { cat: 2, label: 'Roll away', fig: 'rollAway', who: PAIR, d: { who: 'partners' }, beats: 4, say: '{who} roll away with a half sashay', re: /roll ?away/ },
  { cat: 2, label: 'Half sashay', fig: 'halfSashay', who: PAIR, d: { who: 'partners' }, beats: 4, say: '{who} half sashay', re: /half sashay/ },
  { cat: 2, label: 'Trade', fig: 'trade', who: ['robins', 'larks'], side: 'pass', d: { who: 'robins', side: 'R' }, beats: 4, say: '{who} trade by {side}', re: /\btrade\b/ },
  { cat: 2, label: 'Arch and dive', fig: 'archDive', who: ['twos', 'ones'], d: { who: 'twos' }, beats: 4, say: m => (m.who === 'ones' ? 'Ones arch, twos dive' : 'Twos arch, ones dive'), re: /\barch\b|\bdive\b/ },
  { cat: 2, label: 'Cross trails', fig: 'crossTrails', d: {}, beats: 4, say: 'Cross trails', re: /cross trails?/ },
  { cat: 2, label: 'Cross', fig: 'cross', who: ['ones', 'twos', 'robins', 'larks'], side: 'pass', d: { who: 'ones', side: 'R' }, beats: 4, say: '{who} cross by {side}', re: /\bcross\b/ },
  { cat: 2, label: 'Hole in the wall cross', fig: 'holeInWall', who: PAIR, d: { who: 'firstCorners' }, beats: 4, say: '{who} hole in the wall cross', re: /hole in the wall/, ecd: true },
  { cat: 2, label: 'Chevron', fig: 'chevron', who: ['firstCorners', 'secondCorners'], side: 'pass', d: { who: 'firstCorners', side: 'R' }, beats: 8, say: '{who} chevron, crossing by the {side}', re: /chevron/, ecd: true },
  { cat: 3, label: 'Balance', fig: 'balance', who: PAIR, side: 'hands', d: { who: 'neighbors', side: 'R' }, say: '{who} balance {side}' },
  { cat: 3, label: 'Long lines', fig: 'longLines', d: {}, say: 'In long lines, go forward and back' },
  { cat: 3, label: 'Short lines', fig: 'shortLines', d: {}, beats: 8, say: 'In short lines, go forward and back', re: /short lines|lines? of four/ },
  { cat: 3, label: 'Back to back', fig: 'dosido', who: PAIR, d: { who: 'partners' }, beats: 8, say: '{who} back to back', re: /back to back/, ecd: true },
  { cat: 3, label: 'Siding', fig: 'siding', who: PAIR, side: 'shoulder', d: { who: 'partners', side: 'R' }, beats: 8, say: '{who} side {side}', re: /\bsid(e|ing)\b/, ecd: true },
  { cat: 3, label: 'Sharp siding', fig: 'sharpSiding', who: PAIR, d: { who: 'partners' }, beats: 8, say: '{who} sharp siding', re: /sharp siding|swirly/, ecd: true },
  { cat: 3, label: 'Up a double', fig: 'upDouble', d: {}, beats: 8, say: 'Up a double and back', re: /(up|down) a double/, ecd: true },
  { cat: 3, label: 'Fall back and come forward', fig: 'fallBack', d: {}, beats: 8, say: 'Fall back and come forward', re: /fall back\b.*(forward|together|return)/, ecd: true },
  { cat: 3, label: 'Lead out and back', fig: 'leadAway', d: {}, beats: 8, say: 'Neighbors lead out and back', re: /lead (out|away)/, ecd: true },
  { cat: 3, label: 'Lead through and cast back', fig: 'leadThrough', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} lead through and cast back', re: /lead .*cast/, ecd: true },
  { cat: 3, label: 'Lead down and back', fig: 'leadDown', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} lead down the middle and back', re: /\band (?:lead |come )?(?:back|return)\b/, ecd: true },
  { cat: 3, label: 'Fall back', fig: 'fallBack', d: {}, beats: 4, say: 'Fall back', re: /fall back/, ecd: true },
  { cat: 3, label: 'Return', fig: 'retrace', d: {}, beats: 8, say: 'Return', re: /^return\b|\bretrace\b/ },
  { cat: 3, label: 'Adjust', fig: 'adjust', who: ['all', 'larks', 'robins', 'ones', 'twos'], whoButtons: true, dirs: true, amount: 'steps', d: { who: 'robins', go: 'F', amt: 0.5 }, beats: 2,
    say: m => `${WHO_LABEL[m.who]} adjust ${AMOUNTS.steps.find(([v]) => v === m.amt)[1].toLowerCase()} ${{ F: 'forward', B: 'back', L: 'to the left', R: 'to the right' }[m.go]}`, re: /\badjust\b/ },
  { cat: 3, label: 'Honour', fig: 'honour', who: PAIR, d: { who: 'partners' }, beats: 2, say: 'Honour {who_l}', re: /hono(u)?r|bow|curts/, ecd: true },
  { cat: 3, label: 'Clap', fig: 'clap', d: {}, beats: 2, say: 'Clap', re: /\bclap/, ecd: true },
  { cat: 3, label: 'Take a little peek', fig: 'peek', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} take a little peek', re: /peek/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 3, label: 'Dive for the oyster', fig: 'oyster', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} dive for the oyster', re: /oyster/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 3, label: 'Grand square', fig: 'grandSquare', amount: 'half', d: { amt: 1 }, beats: 32, say: m => (m.amt === 0.5 ? 'Half grand square' : 'Grand square'), re: /grand square/, square: 'Square' },
  { cat: 3, label: 'Forward and back', fig: 'forwardBack', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} forward and back', re: /forward (and|&) back/, square: 'Square' },
  { cat: 3, label: 'Do-si-do', fig: 'dosido', who: PAIR, amount: 'turns', d: { who: 'neighbors', amt: 1 }, beats: 8, say: '{who} do-si-do {amt}', re: /do-?s[ia]-?do|dosido|dosado/ },
  { cat: 3, label: 'Seesaw', fig: 'seesaw', who: PAIR, amount: 'turns', d: { who: 'partners', amt: 1 }, beats: 8, say: '{who} seesaw {amt}', re: /see-?saw/ },
  { cat: 3, label: 'Mad robin', fig: 'madRobin', who: ['neighbors', 'partners'], side: 'rot', d: { who: 'neighbors', side: 'R' }, beats: 8, say: 'Mad robin {side} around {who_l}', re: /mad robin/ },
  { cat: 3, label: 'Set', fig: 'set', who: PAIR, d: { who: 'partners' }, beats: 4, say: 'Set to {who_l}', re: /^set\b|\bset to\b/ },
  { cat: 3, label: 'Turn single cloverleaf', fig: 'turnSingle', d: {}, beats: 4, say: 'Turn single cloverleaf', re: /turn single clover/, ecd: true },
  { cat: 3, label: 'Turn single', fig: 'turnSingle', side: 'way', d: { side: 'R' }, beats: 4, say: 'Turn single {side}', re: /turn single/ },
  { cat: 9, label: 'Form an alternating wave of four', fig: 'formWave', who: ['partners', 'neighbors'], side: 'hand', d: { who: 'partners', side: 'R' }, beats: 4,
    say: m => `Form a wave of four (${m.who === 'partners' ? 'N' : 'P'}${m.side}, ${m.who === 'partners' ? 'P' : 'N'}${m.side === 'R' ? 'L' : 'R'})`, re: /wave of four \([NP][RL], ?[NP][RL]\)/ },
  { cat: 9, label: 'Form a wave of four', fig: 'formWave', who: ['robins', 'larks'], side: 'hand', d: { who: 'robins', side: 'R' }, beats: 4,
    say: m => `Form a wave of four (N${m.side}, ${m.who === 'larks' ? 'M' : 'W'}${m.side === 'R' ? 'L' : 'R'})`, re: /wave of four|short wave|ocean wave/ },
  { cat: 9, label: 'Short wavy lines', fig: 'formWave', d: {}, beats: 4, say: 'Short wavy lines', re: /^(in(to)? )?(short )?wavy lines?$/, setup: '(8) In short lines, go forward and back' },
  { cat: 9, label: 'Form long waves', fig: 'formWave', who: ['robins', 'larks'], side: 'hand', d: { who: 'robins', side: 'R' }, beats: 4,
    say: m => `Form long waves (N${m.side}, ${m.who === 'larks' ? 'larks' : 'robins'} face in)`, re: /long waves?/ },
  { cat: 9, label: 'Pass the ocean', fig: 'passOcean', d: {}, beats: 4, say: 'Pass the ocean', re: /pass the ocean/, setup: '(8) Neighbor swing' },
  { cat: 9, label: 'Pass the sea', fig: 'passOcean', d: {}, beats: 4, say: 'Pass the sea', re: /pass the sea/, setup: '(8) Neighbor swing' },
  { cat: 9, label: 'Balance the wave', fig: 'balanceWave', d: {}, beats: 4, say: 'Balance the wave', re: /balance (the )?(long |short )?wave|wavy line/, setup: '(4) Form a wave of four (NR, WL)' },
  { cat: 9, label: 'Trade the wave', fig: 'tradeWave', d: {}, beats: 6, say: 'Trade the wave', re: /trade the wave/, setup: '(4) Form a wave of four (NR, WL)' },
  { cat: 9, label: 'Slide', fig: 'slideWave', side: 'way', d: { side: 'R' }, beats: 4, say: 'Slide {side}', re: /^slide (right|left)/, setup: '(4) Form a wave of four (NR, WL)' },
  { cat: 9, label: 'Walk forward on a diagonal', fig: 'walkDiagonal', side: 'way', d: { side: 'R' }, beats: 4, say: 'Walk forward on {side} diagonal; form wave of four with N2', re: /walk forward on (the )?(right|left) diagonal/, setup: '(4) Form a wave of four (NR, WL)' },
  { cat: 9, label: 'Long wave in the middle', fig: 'centerWave', who: ['robins', 'larks', 'all'], d: { who: 'robins' }, beats: 4, say: m => `${m.who === 'larks' ? 'Larks' : m.who === 'all' ? 'Everyone' : 'Robins'} dance in to a long wave in the center`, re: /long[\s-]wav(e|es|y[\s-]lines?)\b.*\b(center|centre|middle)\b|\b(center|centre|middle)\b.*\blong[\s-]wav(e|es|y[\s-]lines?)\b/ },
  { cat: 9, label: 'Swing through', fig: 'swingThrough', d: {}, beats: 8, say: 'Swing through', re: /swing th(r)?(ough|u)/, setup: '(4) Form a wave of four (NR, WL)' },
  { cat: 9, label: 'Spin the top', fig: 'spinTop', d: {}, beats: 8, say: 'Spin the top', re: /spin the top/, setup: '(4) Form a wave of four (NR, WL)' },
  { cat: 9, label: 'Circulate', fig: 'circulate', d: {}, beats: 4, say: 'Circulate', re: /\bcirculate\b/, setup: '(4) Form long waves (NR, robins face in)' },
  { cat: 9, label: 'Walk and dodge', fig: 'walkDodge', d: {}, beats: 4, say: 'Walk and dodge', re: /walk and dodge/, setup: '(4) Form long waves (NR, robins face in)' },
  { cat: 9, label: 'Scoot back', fig: 'scootBack', d: {}, beats: 8, say: 'Scoot back', re: /scoot back/, setup: '(4) Form long waves (NR, robins face in)' },
  { cat: 3, label: 'Balance the ring', fig: 'balanceRing', d: {}, beats: 4, say: 'Balance the ring', re: /balance (the )?ring/ },
  { cat: 4, label: 'Circle', fig: 'circle', side: 'ring', amount: 'places', d: { side: 'L', amt: 1 }, say: 'Circle {side} {amt}' },
  { cat: 4, label: 'Single file around the set', fig: 'singleFile', side: 'ring', amount: 'places', d: { side: 'L', amt: 0.5 }, say: 'Whole set single file promenade {side} {amt}', re: /single[- ]file.*\b(whole|entire|the) set|(whole|entire) set.*single[- ]file/ },
  { cat: 4, label: 'Single file promenade', fig: 'singleFile', side: 'ring', amount: 'places', d: { side: 'L', amt: 0.75 }, say: 'Single file promenade {side} {amt}', re: /single[- ]file/ },
  { cat: 4, label: 'Star', fig: 'star', side: 'hand', amount: 'places', d: { side: 'R', amt: 1 }, beats: 8, say: 'Star {side} {amt}', re: /^star (right|left)|hands across/ },
  { cat: 4, label: 'Facing star', fig: 'facingStar', who: ['larks', 'robins'], whoLabel: 'Walks forward', side: 'rot', amount: 'places', d: { who: 'larks', side: 'R', amt: 0.75 }, beats: 8,
    say: m => `Facing star ${m.side === 'L' ? 'counterclockwise' : 'clockwise'} ${Math.round(m.amt * 4)} place${Math.round(m.amt * 4) === 1 ? '' : 's'}, ${m.who === 'robins' ? 'robins' : 'larks'} walk forward`, re: /facing star/, setup: '(8) Neighbor swing' },
  { cat: 4, label: 'Box circulate', fig: 'boxCirculate', who: ['robins', 'larks'], d: { who: 'robins' }, beats: 4, say: m => `Box circulate, ${(m.who === 'larks' ? 'larks' : 'robins')} cross`, re: /box circulate/ },
  { cat: 4, label: 'Petronella', fig: 'petronella', d: {}, beats: 4, say: 'Petronella turn', re: /petronella/ },
  { cat: 4, label: 'Poussette', fig: 'poussette', who: ['partners', 'neighbors'], side: 'rot', amount: 'half', d: { who: 'partners', side: 'R', amt: 0.5 }, beats: 8, say: '{who} poussette {side} {amt}', re: /poussette/ },
  { cat: 4, label: 'Couples do-si-do', fig: 'coupleDosido', who: ['partners', 'neighbors'], d: { who: 'partners' }, beats: 8, say: m => `As couples do-si-do${m.who === 'neighbors' ? ' (with neighbors)' : ''}`, re: /couples? (?:do-?si-?do|dosido)/ },
  { cat: 4, label: 'Dance-round', fig: 'coupleRound', d: {}, beats: 16, say: 'Partners waltz around', re: /(waltz|polka|dance) (a)?round|dance-?round/, ecd: true },
  { cat: 4, label: 'Half promenade', fig: 'promenade', d: {}, beats: 8, say: 'Partners half promenade', re: /half promenade/, ecd: true },
  { cat: 4, label: 'Basket swing', fig: 'basket', d: {}, beats: 8, say: 'Basket swing', re: /basket|like thunder/ },
  { cat: 4, label: 'Birdie in the cage', fig: 'birdie', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 16, say: '{who} birdie in the cage', re: /cage/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 4, label: 'Half draw poussette', fig: 'poussette', who: ['partners', 'neighbors'], side: 'rot', d: { who: 'partners', side: 'R', amt: 0.5 }, beats: 8, say: '{who} half draw poussette {side}', re: /draw poussette/, ecd: true },
  { cat: 4, label: 'Broken circle', fig: 'circle', side: 'ring', amount: 'places', d: { side: 'L', amt: 0.25 }, beats: 4, say: 'Broken circle {side} {amt}', re: /broken circle/ },
  { cat: 4, label: 'Star promenade', fig: 'starPromenade', amount: 'half', d: { amt: 0.5 }, beats: 4, say: 'Star promenade {amt}', re: /star promenade/ },
  { cat: 4, label: 'Weathervane', fig: 'starPromenade', amount: 'half', d: { amt: 1 }, beats: 8, say: 'Weathervane {amt}', re: /weathervane/ },
  { cat: 5, label: 'Courtesy turn', fig: 'courtesyTurn', who: ['partners', 'neighbors'], d: { who: 'partners' }, beats: 4, say: '{who} courtesy turn', re: /courtesy turn/ },
  { cat: 5, label: 'Turn as a couple', fig: 'turnAsCouple', who: ['partners', 'neighbors'], d: { who: 'partners' }, beats: 4, say: '{who} turn as a couple', re: /turn as (a )?couples?|wheel around/ },
  { cat: 5, label: 'English gate', fig: 'gate', d: {}, beats: 8, setup: 'none', say: '2s gate the 1s', re: /\b(1s|2s|ones|twos) gate/, ecd: true },
  { cat: 5, label: 'Gate', fig: 'gate', who: ['partners', 'neighbors'], side: 'rot', amount: 'turns', d: { who: 'neighbors', side: 'L', amt: 0.5 }, beats: 4, say: '{who} gate {side} {amt}', re: /\bgate\b/ },
  { cat: 5, label: 'Butterfly whirl', fig: 'butterflyWhirl', who: ['partners', 'neighbors'], d: { who: 'partners' }, beats: 4, say: '{who} butterfly whirl', re: /butterfly whirl/ },
  { cat: 5, label: 'Dixie twirl', fig: 'dixieTwirl', d: {}, beats: 4, say: 'Dixie twirl', re: /dixie twirl/, setup: '(8) Down the hall in a line of four' },
  { cat: 5, label: 'Turn alone', fig: 'turnAlone', d: {}, beats: 2, say: 'Turn alone', re: /turn alone/ },
  { cat: 5, label: 'Orbit', fig: 'orbit', who: ['robins', 'larks'], side: 'rot', amount: 'half', d: { who: 'robins', side: 'R', amt: 0.5 }, beats: 8, say: '{who} orbit {side} {amt}', re: /\borbit/ },
  { cat: 6, label: 'Robins chain', fig: 'chain', d: {}, beats: 8, say: 'Robins chain', re: /(robins|ladies|women)'? chain/ },
  { cat: 6, label: 'Larks chain', fig: 'chain', d: {}, beats: 8, say: 'Larks chain', re: /(larks|gents|men)'? chain/ },
  { cat: 6, label: 'Right and left through', fig: 'rightLeftThrough', d: {}, beats: 8, say: 'Right and left through', re: /right and left (through|thru)/ },
  { cat: 6, label: 'Flutterwheel', fig: 'flutterwheel', d: {}, beats: 8, say: 'Flutterwheel', re: /flutterwheel/ },
  { cat: 6, label: 'Square through', fig: 'squareThrough', amount: 'hands', d: { amt: 2 }, beats: 8, say: 'Square through {amt}', re: /square (through|thru)/ },
  { cat: 6, label: 'Four robins chain', fig: 'grandChain', who: ['robins', 'larks'], amount: 'chain4', d: { who: 'robins', amt: 0.5 }, beats: 8, say: m => `Four ${m.who === 'larks' ? 'larks' : 'robins'} chain${m.amt === 0.75 ? ' 3/4' : ''}`, re: /chain/, square: 'Square' },
  { cat: 6, label: 'Circular hey for three couples', fig: 'squareThrough', d: {}, beats: 12, say: 'Six changes of a circular hey', re: /\bsix changes\b|for (?:six|three couples)/, ecd: true, setup: 'triplet' },
  { cat: 6, label: 'Rights and lefts', fig: 'squareThrough', amount: 'hands', d: { amt: 4 }, beats: 16, say: 'Rights and lefts, {amt} changes', re: /rights and lefts|circular hey/, ecd: true },
  { cat: 6, label: 'Half open ladies chain', fig: 'openChain', d: {}, beats: 8, say: 'Half open ladies chain', re: /open (ladies|robins|women)'? chain/, ecd: true },
  { cat: 6, label: 'Give and take', fig: 'giveAndTake', who: ['robins', 'larks'], d: { who: 'robins' }, beats: 8, say: '{who} give and take', re: /give.and.take/ },
  { cat: 7, label: 'Hey for four', fig: 'hey', who: ['robins', 'larks', 'partners', 'neighbors'], side: 'pass', amount: 'half', ricochet: true, d: { who: 'robins', side: 'R', amt: 0.5, rico: null }, beats: 8,
    say: m => `${m.amt === 0.5 ? 'Half hey' : 'Hey for four'}, ${WHO_LABEL[m.who].toLowerCase()} pass ${m.side === 'L' ? 'left' : 'right'} to start${m.rico ? `, ${m.rico} ricochet${m.ricoWhen || ''}` : ''}`, re: /\bhey\b(?! for (three|3))/ },
  { cat: 7, label: 'Hey for three', fig: 'heyThree', side: 'pass', amount: 'half', d: { side: 'R', amt: 1 }, beats: 8,
    say: m => `${m.amt === 0.5 ? 'Half hey for three' : 'Hey for three'} on the sides, ${m.side === 'L' ? 'left' : 'right'} shoulders to start`, re: /hey for (three|3)/, setup: 'triplet' },
  { cat: 7, label: 'Around that couple', fig: 'roundCouple', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} around that couple', re: /couple/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 7, label: 'Chase the rabbit', fig: 'roundTwo', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 16, say: '{who} chase the rabbit', re: /chase/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 7, label: 'Lady round the lady', fig: 'roundTwo', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 16, say: '{who} lady round the lady', re: /round/, square: 'Square', setup: m => `(4) ${m.who === 'sides' ? 'Sides' : 'Heads'} lead to the right` },
  { cat: 7, label: 'Dolphin hey', fig: 'dolphinHey', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 16, say: '{who} dolphin hey across the set', re: /dolphin hey/, ecd: true },
  { cat: 7, label: 'Crossover mirror hey', fig: 'crossoverMirrorHey', d: {}, beats: 16, say: 'Ones crossover mirror hey', re: /crossover mirror hey/, ecd: true, setup: 'triplet' },
  { cat: 7, label: 'Hey for three on the side', fig: 'heyThreeSide', d: {}, beats: 8, say: 'First lark crosses for a hey for three with the robins', re: /(1st|first|2nd|second) \w+ .*hey for (three|3)/, ecd: true },
  { cat: 7, label: 'Double figure eight', fig: 'doubleFigureEight', d: {}, beats: 16, say: 'Double figure eight, 2s cross up as 1s cast down', re: /double (full )?figure.?(8|eight)/, ecd: true },
  { cat: 7, label: 'Figure eight', fig: 'figureEight', who: ['ones', 'twos'], amount: 'half', d: { who: 'ones', amt: 0.5 }, beats: 8,
    say: m => `${WHO_WORD[m.who]} ${m.amt === 0.5 ? 'half figure eight' : 'figure eight'}`, re: /figure (8|eight)/ },
  { cat: 8, label: 'Slice', fig: 'slice', side: 'way', d: { side: 'L' }, beats: 8, say: 'Slice {side}', re: /\bslice\b/ },
  { cat: 8, label: 'Lead down', fig: 'leadDown', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} lead down the center', re: /lead (down|up)/ },
  { cat: 8, label: 'Down the outside', fig: 'outside', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} go down the outside', re: /(down|up) (?:the )?outsides?/ },
  { cat: 8, label: 'Down the hall', fig: 'downHall', d: {}, beats: 8, say: 'Down the hall in a line of four', re: /down the (hall|center)/ },
  { cat: 8, label: 'Up the hall', fig: 'upHall', d: {}, beats: 8, say: 'Up the hall in a line of four', re: /up the (hall|center)|come back/ },
  { cat: 8, label: 'Cast to the bottom', fig: 'toBottom', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} cast to the bottom', re: /bottom|third place|last place/, ecd: true, setup: 'triplet' },
  { cat: 8, label: 'Cast off', fig: 'castOff', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 4, say: '{who} cast off', re: /cast off/ },
  { cat: 8, label: 'Long cast', fig: 'castOff', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 8, say: '{who} long cast down', re: /long cast/, ecd: true },
  { cat: 3, label: 'Cast across', fig: 'castAcross', who: ['robins', 'larks'], d: { who: 'robins' }, beats: 8, say: '{who} lead between and cast across', re: /cast across|lead (between|through) .*cast/, ecd: true },
  { cat: 8, label: 'Cast down', fig: 'castOff', who: ['ones', 'twos'], d: { who: 'ones' }, beats: 4, say: '{who} cast down', re: /cast down/ },
  // (Larks or robins alone shift into the places the others leave: the preview first sends the others into a long wave in the center.)
  { cat: 8, label: 'Shift', fig: 'shift', who: ['all', 'larks', 'robins'], side: 'way', d: { who: 'all', side: 'L' }, beats: 4,
    setup: m => m.who === 'larks' ? '(2) Robins walk forward; form long wave in center' : m.who === 'robins' ? '(2) Larks walk forward; form long wave in center' : '', say: m => `${m.who && m.who !== 'all' ? `${WHO_LABEL[m.who]} shift` : 'Shift'} ${m.side === 'R' ? 'right' : 'left'}`, re: /^((larks|robins|men|women|gents|ladies) )?shift\b/ },
  { cat: 8, label: 'Veer', fig: 'veer', side: 'way', d: { side: 'L' }, beats: 2, say: 'Veer {side}', re: /^veer\b/ },
  { cat: 8, label: 'Rip and snort', fig: 'ripSnort', d: {}, beats: 16, say: 'Rip and snort', re: /snort/, square: 'Square' },
  { cat: 8, label: 'Lead to the right', fig: 'leadOut', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 4, say: '{who} lead to the right', re: /lead/, square: 'Square' },
  { cat: 8, label: 'Split the ring', fig: 'splitRing', d: {}, beats: 12, say: 'Couple one split the ring', re: /split|separate/, square: 'Square' },
  { cat: 8, label: 'Weave the ring', fig: 'grandRL', d: {}, beats: 8, say: 'Weave the ring', re: /weave/, square: 'Square' },
  { cat: 8, label: 'Promenade the outside', fig: 'promenade', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} promenade halfway around the outside', re: /outside|halfway/, square: 'Square' },
  { cat: 8, label: 'Zig zag', fig: 'zigzag', side: 'way', d: { side: 'L' }, beats: 8, say: m => (m.side === 'R' ? 'Zig right, zag left' : 'Zig left, zag right'), re: /\bzig|weave the line/ },
  // (`meet`: whether the line sends the couples on to new neighbors, kept as the dance has it.)
  { cat: 8, label: 'Promenade around the set', fig: 'promenadeAround', who: ['partners', 'neighbors'], side: 'rot', amount: 'places', d: { who: 'partners', side: 'L', amt: 0.25, meet: true }, beats: 8, setup: 'pair',
    say: m => { const n = Math.round(m.amt * 4); return `${whoWord(m)} promenade around the set ${SIDES.rot.words[m.side === 'R' ? 1 : 0]} ${n} place${n === 1 ? '' : 's'}${m.meet ? ' to meet new neighbors' : ''}`; }, re: /promenade.*around (the )?set/ },
  { cat: 8, label: 'Promenade', fig: 'promenade', d: {}, beats: 8, say: 'Promenade home', re: /promenade/, square: 'Square', setup: '(8) Grand right and left' },
  { cat: 8, label: 'Grand right and left', fig: 'grandRL', amount: 'half', d: { amt: 0.5 }, beats: 8, say: m => (m.amt === 1 ? 'Grand right and left all the way' : 'Grand right and left'), re: /grand right/, square: 'Square' },
  { cat: 8, label: 'Next square', fig: 'nextSquare', who: ['heads', 'sides'], d: { who: 'heads' }, beats: 8, say: '{who} pass through to the next square', re: /next square/, square: 'Grid Square' },
  { cat: 8, label: 'Promenade across', fig: 'promenadeAcross', who: ['partners', 'neighbors'], d: { who: 'partners' }, beats: 8, say: '{who} promenade across the set', re: /promenade across/, setup: 'pair' },
  { cat: 8, label: 'Contra corners', fig: 'contraCorners', who: ['ones', 'twos', 'larks', 'robins'], d: { who: 'ones' }, beats: 16, say: '{who} turn contra corners', re: /contra corners/, setup: 'triple' },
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
// Who a move is danced by, as written: one of the usual words, or the caller's own ("Custom…": "Same-role N2").
const whoWord = m => (m.who === 'custom' ? m.whoText || '' : WHO_EXTRA[m.who] ? WHO_EXTRA[m.who].word : WHO_WORD[m.who] || '');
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
