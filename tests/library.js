// Runs every dance in library/ (see tools/fetch-contradb.js) through the simulator and reports what it can't do
// yet: figures it doesn't recognise (most common first), dances whose progression goes wrong, dancers bumping,
// hand problems, moves that don't make sense (moveChecks) and crashes, and how the simulator rates the dances
// (Difficulty, Flow, Speed: how many get each number of stars, and the dances at each end). Not a pass/fail test: a
// to-do list. Run: node tests/library.js [-v]
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const sandbox = {}; vm.createContext(sandbox);
vm.runInContext(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nthis.Contra = Contra;', sandbox);
const { Contra } = sandbox;
const verbose = process.argv.includes('-v');

const root = path.join(__dirname, '..', 'library');
const files = fs.existsSync(root) ? fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith('.txt') && !/report\.txt$|all-dances\.txt$/.test(f)).map(f => path.join(root, f)) : [];
if (!files.length) { console.log('No dances in library/. Run: node tools/fetch-contradb.js'); process.exit(0); }

const unread = new Map(), formations = new Map(), problems = { crash: [], progression: [], bump: [], hands: [], logic: [], length: [] };
const logicKinds = new Map();   // 'kind level' -> findings (see moveChecks in the engine)
let clean = 0, allRead = 0, partlyDances = 0;
const partly = new Map();   // details the simulator doesn't use yet ("diagonal", "until") -> [lines, an example]
const levels = new Map();   // progression difficulty (how experienced the dancers must be) -> dances
const room = [];            // [name, which way it wants more room in a full hall] for every longways dance that progresses
const rated = [];           // [name, rating] for every dance with every figure read
// A figure's text with who and amounts taken out, so the same figure is counted together.
const shape = t => t.toLowerCase().replace(/\b(partners?|neighbou?rs?|shadows?|larks?|robins?|ones|twos|1s|2s|first|second|next|new|original)\b/g, '')
  .replace(/[\d½¼¾/&.,()]+/g, ' ').replace(/\s+/g, ' ').trim();
for (const f of files) {
  const name = path.relative(root, f), text = fs.readFileSync(f, 'utf8');
  let dance, c;
  try {
    dance = Contra.parseDance(text);
    formations.set(dance.formation, (formations.get(dance.formation) || 0) + 1);
    c = Contra.compile(dance, { lines: 1, sets: 3, passes: 4 });
  } catch (e) { problems.crash.push(`${name}: ${e.message}`); continue; }
  const calls = dance.parts.flatMap(p => p.calls), miss = calls.filter(k => !k.fig);
  for (const k of miss) { const s = shape(k.text); unread.set(s, [(unread.get(s) || [0])[0] + 1, k.text]); }
  if (!miss.length) allRead++;
  const part = calls.filter(k => k.partial);
  if (part.length) partlyDances++;
  for (const k of part) for (const d of k.partial) partly.set(d, [(partly.get(d) || [0])[0] + 1, k.text]);
  const bad = c.progression.firstBad !== -1, bumps = c.warnings.filter(w => w.bump), hands = c.warnings.filter(w => w.hands && w.level === 'warn');
  const logic = c.warnings.filter(w => w.logic && w.level === 'warn');
  for (const w of c.warnings.filter(w => w.logic)) logicKinds.set(`${w.kind} ${w.level}`, (logicKinds.get(`${w.kind} ${w.level}`) || 0) + 1);
  if (logic.length) problems.logic.push(`${name} (${dance.title}): ${logic[0].text}${logic.length > 1 ? ` (and ${logic.length - 1} more)` : ''}`);
  const long = c.perPass !== 64;
  if (!miss.length && bad) problems.progression.push(`${name} (${dance.title}): goes wrong in time ${c.progression.firstBad + 1}`);
  if (bumps.length) problems.bump.push(`${name} (${dance.title}): ${bumps[0].text}`);
  if (hands.length) problems.hands.push(`${name} (${dance.title}): ${hands[0].text}`);
  if (long) problems.length.push(`${name} (${dance.title}): ${c.perPass} beats`);
  if (!miss.length && !bad && !bumps.length && !hands.length && !logic.length) clean++;
  // How experienced the dancers must be for the progression to work (longways and Becket sets that progress).
  const L = !miss.length && !bad && (c.kind === 'longways' || c.kind === 'becket') ? Contra.progressionLevel(dance) : undefined;
  if (L !== undefined) {
    const key = L ? `${Math.round(L.level * 100)}% ${L.name}` : 'only at another experience';
    if (!levels.has(key)) levels.set(key, []);
    levels.get(key).push(`${name} (${dance.title})`);
  }
  // The simulator's ratings (the same ones Checks and the card box show).
  if (!miss.length) { const r = Contra.rateDance(dance, L ? { level: L } : {}); if (r) rated.push([`${name} (${dance.title})`, r]); }
  // Which way it wants more room in a full hall (longways sets that progress).
  if (L) { const r = Contra.roomFor(dance); if (r) room.push([`${name} (${dance.title})`, r]); }
}

const pct = n => `${Math.round((100 * n) / files.length)}%`;
const lines = [`${files.length} dances. Every figure read: ${allRead} (${pct(allRead)}). Read, progress correctly, no bumps, hand or move problems: ${clean} (${pct(clean)}).`, '',
  'Formations: ' + [...formations].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '), '',
  'Figures not read yet (times seen, an example):',
  ...[...unread].sort((a, b) => b[1][0] - a[1][0]).slice(0, verbose ? 400 : 60).map(([s, [n, ex]]) => `  ${String(n).padStart(4)}  ${ex}`), '',
  `Partly read (the figure is read, but a detail in the line isn't used yet): ${[...partly.values()].reduce((s, [n]) => s + n, 0)} lines in ${partlyDances} dances (detail, lines, an example):`,
  ...[...partly].sort((a, b) => b[1][0] - a[1][0]).map(([d, [n, ex]]) => `  ${d.padEnd(18)} ${String(n).padStart(4)}  ${ex}`), ''];
lines.push(`In a full hall (${room.length} longways dances): ` + [['neither', 'fit'], ['along', 'want more room along the set'], ['between', 'between the sets'], ['both', 'both ways']].map(([k, w]) => `${w} ${room.filter(q => q[1].wants === k).length}`).join(', '),
  ...[['along', 'along the set'], ['between', 'between the sets']].flatMap(([k, w]) => [`  Most ${w}:`, ...[...room].sort((a, b) => b[1][k].score - a[1][k].score).slice(0, 8).map(([n, r]) => `    ${r[k].score.toFixed(1)}  ${n}: “${r[k].text}”`)]), '');
// Ratings: how the stars spread over the library (nothing is graded on a curve: docs/RATINGS.md), and the dances at
// each end with the reasons the simulator gives.
const RATE = [['difficulty', 'Difficulty', 'easiest', 'hardest'], ['flow', 'Flow', 'choppiest', 'smoothest'], ['speed', 'Speed', 'most relaxed', 'fastest']];
lines.push(`Ratings (${rated.length} dances with every figure read; stars, how many dances):`);
for (const [k, label, lo, hi] of RATE) {
  const count = [1, 2, 3, 4, 5].map(n => rated.filter(([, r]) => r[k].stars === n).length);
  lines.push(`  ${label.padEnd(10)} ${count.map((n, i) => `${'★'.repeat(i + 1)} ${n}`).join('   ')}`);
  // (Flow's score is roughness: higher is choppier.)
  const v = r => (k === 'flow' ? -r[k].score : r[k].score), sorted = rated.slice().sort((a, b) => v(a[1]) - v(b[1])), show = verbose ? 10 : 3;
  const why = r => r[k].why && r[k].why.length ? ` (${r[k].why[0].text})` : '';
  for (const [end, list] of [[lo, sorted.slice(0, show)], [hi, sorted.slice(-show).reverse()]])
    lines.push(`    ${end}: ` + list.map(([n, r]) => `${n} ${r[k].stars}★${why(r)}`).join(' | '));
}
lines.push('');
lines.push('Progression difficulty (the least experienced dancers it works for; Settings > Dancers\' experience):',
  ...[...levels].sort((a, b) => parseInt(a[0]) - parseInt(b[0])).flatMap(([k, list]) => [`  ${k}: ${list.length}`, ...list.slice(0, verbose ? 1000 : 5).map(s => '    ' + s)]), '');
for (const [k, label] of [['crash', 'Crashes'], ['progression', 'Progression goes wrong (every figure read)'], ['bump', 'Dancers bump'], ['hands', 'Hand problems'], ['logic', 'Moves that don\'t make sense (hands, who, running, spinning)'], ['length', 'Not 64 beats (often the transcription)']])
  lines.push(`${label}: ${problems[k].length}`, ...problems[k].slice(0, verbose ? 1000 : 15).map(s => '  ' + s), '');
lines.push('Move checks by kind (kind, level, findings; info is a note, not a problem):', ...[...logicKinds].sort((a, b) => b[1] - a[1]).map(([k, n]) => `  ${k.padEnd(14)} ${String(n).padStart(4)}`), '');
const report = lines.join('\n');
fs.writeFileSync(path.join(root, 'report.txt'), report);
console.log(report);
