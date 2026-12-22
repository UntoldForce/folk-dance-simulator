// Works out the ratings' yardstick from the shared test dances in library/ (see tools/fetch-contradb.js) and writes
// it into index.html's RATING_NORMS: each speed measure's average and spread, and where each star begins.
//   node tools/rating-norms.js          (prints the numbers and rewrites the line in index.html)
//   node tools/rating-norms.js --dry    (prints only)
// Speed and Flow stars are spread by the library: the slowest or roughest tenth get 1 star, the next fifth 2, the
// middle two fifths 3, the next fifth 4, the fastest or smoothest tenth 5. Difficulty's stars are fixed (by move).
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'index.html'), html = fs.readFileSync(file, 'utf8');
const Contra = new Function(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + ';return Contra;')();
const dir = path.join(__dirname, '..', 'library', 'contradb');
if (!fs.existsSync(dir)) { console.error('No library/contradb: run node tools/fetch-contradb.js first.'); process.exit(1); }
const ms = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) {
  try {
    const c = Contra.compile(Contra.parseDance(fs.readFileSync(path.join(dir, f), 'utf8')), { lines: 1, sets: 3, passes: 3 });
    ms.push(Contra.rateMeasures(c));
  } catch (e) { /* a dance that doesn't compile has no rating */ }
}
const r4 = x => +x.toFixed(4), stat = k => { const a = ms.map(m => m[k]), m = a.reduce((s, x) => s + x, 0) / a.length; return { m: r4(m), sd: r4(Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length)) }; };
const N = { n: ms.length, speed: stat('speed'), spin: stat('spin'), timing: stat('timing') };
const q = (a, f) => { a = a.slice().sort((x, y) => x - y); return r4(a[Math.min(a.length - 1, Math.floor(a.length * f))]); }, Q = [0.1, 0.3, 0.7, 0.9];
const speeds = ms.map(m => Contra.rateScores.speed(m, N)), roughs = ms.map(m => Contra.rateScores.rough(m));
N.cut = { difficulty: Contra.RATING_NORMS.cut.difficulty, flow: Q.map(f => q(roughs, f)), speed: Q.map(f => q(speeds, f)) };
const line = `  const RATING_NORMS = ${JSON.stringify(N).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ').replace(/\{/g, '{ ').replace(/\}/g, ' }')};`;
console.log(line);
if (!process.argv.includes('--dry')) {
  const re = /^  const RATING_NORMS = .*(?:\n    cut: .*)?$/m;
  if (!re.test(html)) { console.error('RATING_NORMS line not found'); process.exit(1); }
  fs.writeFileSync(file, html.replace(re, line));
  console.log(`index.html updated from ${ms.length} dances.`);
}
