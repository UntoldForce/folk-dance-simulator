// Puts the rule behind the Flow rating ("use the hand that's free") to the test on the shared dances in library/ (see
// tools/fetch-contradb.js): do choreographers follow it? Two questions:
//   1. Where a move could be danced with either hand (allemandes and stars), does the hand the choreographer wrote
//      clash less often than the other one would?
//   2. Does each dance clash less than its own moves in a shuffled order?
//   node tools/check-ratings.js      (it only reads the dances, so it takes a few seconds)
// How many stars dances get is in library/report.txt (tests/library.js). See docs/RATINGS.md.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const Contra = new Function(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + ';return Contra;')();
const dir = path.join(__dirname, '..', 'library', 'contradb');
if (!fs.existsSync(dir)) { console.error('No library/contradb: run node tools/fetch-contradb.js first.'); process.exit(1); }
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const flip = h => (h === 'L' ? 'R' : 'L');
let written = 0, other = 0, both = 0, better = 0, worse = 0, same = 0, n = 0;
for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.txt'))) {
  let moves; try { moves = Contra.parseDance(fs.readFileSync(path.join(dir, f), 'utf8')).parts.flatMap(p => p.calls).filter(k => k.beats > 0 && k.fig !== 'cue'); } catch (e) { continue; }
  if (moves.length < 4 || moves.some(k => !k.fig)) continue;
  n++;
  const cost = (a, b) => Contra.handClash([a], [b]).cost, round = M => M.reduce((s, k, i) => s + cost(M[(i + M.length - 1) % M.length], k), 0);
  moves.forEach((k, i) => {
    if (k.fig !== 'allemande' && k.fig !== 'star') return;
    const before = moves[(i + moves.length - 1) % moves.length], a = cost(before, k), b = cost(before, k.fig === 'star' ? { ...k, side: flip(k.side), hand: undefined } : { ...k, hand: flip(k.hand) });
    if (a < b) written++; else if (b < a) other++; else both++;
  });
  const real = round(moves); let mix = 0;
  for (let t = 0; t < 40; t++) { const M = moves.slice(); for (let i = M.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [M[i], M[j]] = [M[j], M[i]]; } mix += round(M) / 40; }
  if (real < mix - 1e-9) better++; else if (real > mix + 1e-9) worse++; else same++;
}
console.log(`${n} dances.`);
console.log(`1. Allemandes and stars where one hand is free and the other busy: the choreographer chose the free hand ${written} times, the busy one ${other} times (${Math.round(100 * written / (written + other || 1))}% free). Neither or both free: ${both}.`);
console.log(`2. Smoother than its own moves shuffled: ${better} dances; rougher: ${worse}; no difference: ${same}.`);
