// Works out the code book for share links (SHARE_WORDS in src/engine/share-links.js) from the shared test dances in library/: the
// short phrases ("\n(8) ", "neighbors", " long lines forward & back") that save the most room when each is written as
// one or two letters. Only phrases many dances use are kept, and never titles, choreographers or notes.
//
// THE CODE BOOK IS FROZEN: links people have already sent depend on it. Don't run this over version 1; a better book
// would be a version 2, beside it. Run: node tools/share-words.js > words.json
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), box = {};
vm.createContext(box); vm.runInContext(html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + '\nthis.Contra = Contra;', box);
const { Contra } = box, lib = path.join(__dirname, '..', 'library', 'contradb');
const texts = [...fs.readdirSync(lib).filter(f => f.endsWith('.txt')).map(f => path.join(lib, f)), ...fs.readdirSync(path.join(__dirname, '..', 'dances')).map(f => path.join(__dirname, '..', 'dances', f))]
  .map(f => { const d = Contra.parseDance(fs.readFileSync(f, 'utf8')); d.title = d.author = ''; d.metaLines = d.metaLines.filter(([k]) => /^(Formation|Progression)/.test(k)); return '\n' + Contra.serialize(d).replace(/\n\n/g, '\n'); });
// The same moves in the other common spelling: roles as men and women or larks and robins, a capital to start.
const cap = t => t.replace(/(\n\t?\(\d+\) )([a-z])/g, (_, a, b) => a + b.toUpperCase());
const all = [...texts, ...texts.map(cap)];
const pieces = t => t.match(/\n\t?\(\d+(?:\.\d+)?\) |\n[A-D][1-4]?(?=\n)|\n[A-Za-z]+:\t?|\s?[^\s]+|\s/g) || [];
const seen = new Map();
all.forEach((t, i) => { const p = pieces(t); for (let a = 0; a < p.length; a++) { let s = ''; for (let n = 0; n < 5 && a + n < p.length; n++) { s += p[a + n]; if (s.length > 34) break; let e = seen.get(s); if (!e) seen.set(s, e = { n: 0, in: new Set() }); e.n++; e.in.add(i); } } });
const chars = []; for (let c = 32; c < 127; c++) chars.push(String.fromCharCode(c)); chars.push('\n', '\t', '⁋', '½', '¼', '¾', '’', 'é');
const always = [' ⁋', ' ⁋\n', 'Permission:\t', 'Source:\t', 'full', 'https://www.ibiblio.org/contradance/thecallersbox/', "The Caller's Box", 'https://contradb.com/dances/', 'shared everywhere on ContraDB', '\nby ', 'Larks', 'larks', 'Robins', 'robins', 'Men', 'men', 'Women', 'women', 'Gents', 'Ladies', 'shoulder round', 'FormationDetail:\t', 'Duple Minor - Proper', 'Triple Minor', 'Four Facing Four', 'Sicilian Circle', 'Square', 'Double', 'Triple', 'Single', 'The ', 'ing', 'tion', 'er', 'an', 'th', 'on', 'in', 're', 'or', 'es', 'ar', 'en', 'al', 'st', 'le', '10', '12', '16'];
let pool = [...seen].filter(([s, e]) => s.length > 1 && e.in.size >= 8).sort((a, b) => b[1].n * (b[0].length - 1.6) - a[1].n * (a[0].length - 1.6)).slice(0, 4000).map(([s]) => s);
const SINGLE = 48, ROOM = 48 + 16 * 64 - 1;   // (the last code is the escape for any other letter)
let use = null, book = [...new Set([...chars, ...always, ...pool])];
const parse = (t, idx, cost) => { const N = t.length, best = new Array(N + 1).fill(1e9), from = new Array(N + 1); best[0] = 0;
  for (let i = 0; i < N; i++) { if (best[i] >= 1e9) continue; for (const L of idx.lens) { if (i + L > N) break; const k = t.substr(i, L), c = cost.get(k); if (c !== undefined && best[i] + c < best[i + L]) { best[i + L] = best[i] + c; from[i + L] = L; } }
    if (best[i] + 6 < best[i + 1]) { best[i + 1] = best[i] + 6; from[i + 1] = 1; } }
  const out = []; for (let j = N; j > 0; j -= from[j]) out.push(t.substr(j - from[j], from[j])); return [out.reverse(), best[N]]; };
for (let round = 0; round < 7; round++) {
  const cost = new Map(book.map((s, i) => [s, round && i < SINGLE ? 1 : 2])), idx = { lens: [...new Set(book.map(s => s.length))].sort((a, b) => a - b) };
  use = new Map(book.map(s => [s, 0])); let total = 0, raw = 0;
  for (const t of all) { const [p, c] = parse(t, idx, cost); total += c; raw += t.length; for (const s of p) if (use.has(s)) use.set(s, use.get(s) + 1); }
  console.error('round', round, 'book', book.length, 'of the text', (100 * total / raw).toFixed(1) + '%', 'average', Math.round(total / all.length));
  const must = new Set([...chars, ...always]), target = round >= 5 ? ROOM : Math.max(ROOM, Math.round(book.length * 0.7));
  const ranked = book.slice().sort((a, b) => use.get(b) - use.get(a));
  const extra = ranked.filter(s => !must.has(s)).sort((a, b) => use.get(b) * b.length - use.get(a) * a.length).slice(0, target - must.size);
  const keep = new Set([...must, ...extra]); book = ranked.filter(s => keep.has(s));
}
process.stdout.write(JSON.stringify(book));
