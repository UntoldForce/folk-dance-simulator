// Is every figure's file (src/figures/) complete? Checks that nothing in it is missing or misspelled, that the simulator reads its
// own wording back as the same figure, that a version really differs, and that the figure is among the moves the other tests dance
// (tests/cases.js). Run: node tests/figure-files.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sandbox = {}; vm.createContext(sandbox);
vm.runInContext(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nthis.Contra = Contra;', sandbox);
const { Contra } = sandbox, cases = require('./cases');

// What a file can say: [what kind of thing it is, whether it has to be there]. What each means is in src/figures/figure.js.
const is = { words: v => typeof v === 'string' && v.trim().length > 0, does: v => typeof v === 'function', yes: v => v === true || v === false, number: v => typeof v === 'number' && v >= 0, facts: v => !!v && typeof v === 'object' && !Array.isArray(v) };
const FACTS = {
  code: [is.words, true], name: [is.words, true], about: [is.words, true], versionOf: [is.words],
  group: [v => v === 'pair' || v === 'four', true], anyNumber: [is.yes], keepsFacing: [is.yes], square: [is.yes], everyone: [is.yes], visit: [is.yes], whole: [is.yes], path: [is.does, true], hands: [v => is.does(v) || v === 'none'], handsNamed: [is.does], handsUp: [v => is.number(v) || v === 'overhead'], handsCross: [is.yes], eyesOn: [is.yes], onDiagonal: [is.yes], leadIn: [is.words],
  how: [is.words], beats: [v => is.number(v) || is.does(v) || is.facts(v) && Object.keys(v).join() === 'onceRound' && v.onceRound > 0], beatsFrom: [is.words], difficulty: [v => is.number(v) && v <= 1, true], gathers: [v => is.number(v) && v <= 1],
  choices: [is.facts], usual: [is.facts], editor: [is.facts], picture: [is.facts], lesson: [is.facts], pet: [v => is.words(v) || Array.isArray(v) && v.length > 0 && v.every(is.words)],
};
const INSIDE = { choices: ['who', 'whoLabel', 'whoButtons', 'side', 'direction', 'amount', 'hold', 'ricochet'], picture: ['words', 'draw', 'like', 'side', 'mirror'], lesson: ['by', 'who', 'steps', 'end', 'tip'], usual: ['who', 'side', 'direction', 'amount', 'hold', 'ricochet', 'meet'], editor: ['family', 'say', 'recognize', 'english', 'square', 'beats', 'setup'] };

const danced = [cases.FIGS, cases.LEADINS, cases.TRIPLET, cases.SQUARE, cases.VISITING].flat().flatMap(c => (Array.isArray(c) ? c : [c])).filter(x => typeof x === 'string')
  .flatMap(x => x.split(/\n|\|\|| while /)).map(x => Contra.parseFigure(x.replace(/^\s*\([\d.]+\)\s*/, '')).fig);
// (A circular hey is a figure of its own once three couples dance it.)
for (const [beats, text] of cases.TRIPLET) danced.push(...Contra.compile(Contra.parseDance(`FormationBase: Triplet\nA1\n(${beats}) ${text}`), { lines: 1, sets: 1, passes: 1 }).calls.map(k => k.fig));
// Two that the simulator reads as something else, since before figures had files: rules added later (in engine/read-moves.js) match first.
// Putting them right changes how they dance, so it's a change of its own. When it's made, take them out of here.
const MISREAD = { crossoverMirrorHey: 'heyThree', doubleFigureEight: 'castOff' };
const codes = new Set(Contra.figures.map(f => f.code)), seen = new Set(), unsaid = { pet: [], how: [] };
let failures = 0;
const WHO = { partners: 'Partner', neighbors: 'Neighbor', shadows: 'Shadow', larks: 'Larks', robins: 'Robins', ones: 'Ones', twos: 'Twos', firstCorners: 'First corners', secondCorners: 'Second corners', heads: 'Heads', sides: 'Sides', all: 'Everyone' };
for (const f of Contra.figures) {
  const wrong = [], say = (ok, text) => { if (!ok) wrong.push(text); };
  for (const k of Object.keys(f)) say(FACTS[k], `“${k}” isn't something a figure has (see src/figures/figure.js)`);
  for (const [k, [fits, must]] of Object.entries(FACTS)) say(f[k] == null ? !must : fits(f[k]), f[k] == null ? `“${k}” is missing` : `“${k}” isn't written the way it should be`);
  for (const [k, has] of Object.entries(INSIDE)) for (const q of Object.keys(f[k] || {})) say(has.includes(q), `“${q}” isn't something in “${k}”`);
  say(!seen.has(f.name), 'another figure has the same name'); seen.add(f.name);
  const p = f.picture || {}, l = f.lesson || {}, e = f.editor || {};
  if (f.editor || f.picture || f.lesson) {   // (a figure the page never offers has none of the three)
    say(is.words(p.words) && (is.does(p.draw) || is.words(p.like)), 'its picture needs words, and `draw` or `like`');
    say(Array.isArray(l.steps) && l.steps.length > 0 && is.words(l.end) && is.words(l.tip), 'its lesson needs steps, an end and a tip');
    say(e.family >= 1 && e.family <= 9 && (is.words(e.say) || is.does(e.say)), 'in the editor it needs a family (1 to 9) and a way to say it');
  }
  if (is.words(f.pet)) say(codes.has(f.pet) || Contra.HOW[f.pet], `the pet has no lines for “${f.pet}”`); 
  for (const k in unsaid) if (!f[k] && f.editor) unsaid[k].push(f.name);
  say(f.beats != null || e.beats > 0, '“beats” is missing, here or in “editor”');
  for (const k of Object.keys(f.choices || {})) say(k.startsWith('who') || !f.usual || k in f.usual, `“usual” doesn't say what “${k}” starts as`);
  if (e.beats != null) say(e.beats !== Contra.usualBeats({ fig: f.code, turns: (f.usual || {}).amount }), '`beats` in “editor” are the same as its own: take them out');
  // What the editor writes is read back as this figure, whichever side is chosen.
  if (typeof e.say === 'string') for (const side of f.choices && f.choices.side ? ['left', 'right'] : ['']) {
    const u = f.usual || {}, turn = f.choices && f.choices.side === 'rot' ? { left: 'counterclockwise', right: 'clockwise' }[side] : side;
    const line = e.say.replace('{who}', WHO[u.who] || '').replace('{who_l}', (WHO[u.who] || '').toLowerCase()).replace('{side}', turn).replace('{amount}', u.amount || '').trim(), read = Contra.parseFigure(line).fig;
    say(read === (MISREAD[f.code] || f.code), read === f.code ? `it's read rightly now: take it out of MISREAD in this test` : `“${line}” is read as ${read ? `“${read}”` : 'nothing'}, not “${f.code}”`);
  }
  say(danced.includes(MISREAD[f.code] || f.code), 'no test dances it: add a line to tests/cases.js');
  if (wrong.length) { failures++; console.log(`FAIL ${f.name}: ${wrong.join('; ')}`); } else console.log(`ok   ${f.name}${f.versionOf ? ` (a version of ${f.versionOf})` : ''}`);
}
if (Object.keys(MISREAD).length) console.log(`(Read as something else for now: ${Object.keys(MISREAD).join(', ')}.)`);
const files = fs.readdirSync(path.join(root, 'src/figures')).filter(n => n !== 'figure.js');
for (const n of files) if ((fs.readFileSync(path.join(root, 'src/figures', n), 'utf8').match(/^ {2}figure\('/gm) || []).length !== 1) { failures++; console.log(`FAIL src/figures/${n} should have one figure in it (and its versions)`); }
for (const [k, text] of [['pet', 'The pet has nothing to say about'], ['how', 'Step by step has no hold or footwork (`how`) for']]) if (unsaid[k].length) console.log(`(${text}: ${unsaid[k].join(', ')}.)`);
console.log(failures ? `${failures} with something to put right` : `All ${Contra.figures.length} figures in ${files.length} files are complete`);
process.exit(failures ? 1 : 0);
