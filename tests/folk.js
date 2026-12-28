// The dancers people make (`Folk`): what one is made of, files of them from anybody, and who dances where.
// node tests/folk.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.env.PAGE || path.join(__dirname, '..', 'index.html'), 'utf8'), part = id => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const Folk = new Function('rgb', part('folk') + '\nreturn Folk;')(rgb), C = new Function(part('engine') + '\nreturn Contra;')();
let bad = 0, n = 0; const ok = (yes, what) => { n++; if (!yes) { bad++; console.log('FAIL  ' + what); } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const make = (i, o) => ({ v: 1, id: 'dtest' + i.toString(36), name: 'Tester ' + i, says: '', role: 'any', in: true, look: Folk.random(rnd), ...o });

// --- What a dancer is made of ---
{ const usual = Folk.blank(); ok(same(Folk.tidyLook(usual), usual) && same(Folk.tidyLook(null), usual) && same(Folk.tidyLook([]), usual), 'nothing at all is an ordinary dancer');
  const seen = {}; for (let i = 0; i < 1500; i++) { const q = Folk.random(rnd); if (i < 300 && !same(Folk.tidyLook(q), q)) { ok(false, 'a dancer by chance is a proper one'); break; } for (const k in q) if (typeof q[k] === 'string' && q[k][0] !== '#') (seen[k] = seen[k] || new Set()).add(q[k]); }
  for (const k of ['hair', 'eye', 'mouth', 'beard', 'top', 'bottom', 'shoes', 'head']) { const gone = Folk.L[Folk.F[k][1]].filter(z => !seen[k].has(z[0]) && z[0] !== 'dots').map(z => z[0]); ok(!gone.length, `by chance, every ${k} turns up in the end: not ${gone}`); };
  for (const k in Folk.L) { const ids = Folk.L[k].map(z => z[0]); ok(new Set(ids).size === ids.length && Folk.L[k].every(z => z[1] && /^[a-zA-Z0-9]+$/.test(z[0])), `${k}: each has a name of its own`); }
  const all = new Set(Object.values(Folk.GROUPS).flat()); ok(Object.keys(usual).every(k => all.has(k)) && [...all].every(k => k in usual), 'every choice is in a group, so Surprise me and Start this over reach it');
  const q = Folk.random(rnd), r = Folk.random(rnd, q, ['hair']); ok(Object.keys(q).every(k => Folk.GROUPS.hair.includes(k) || same(q[k], r[k])), 'a surprise for the hair changes only the hair');
  // (Anyone can have anything: what one choice is doesn't change what the others are likely to be. Skirts are as common with beards as without.)
  let w = [0, 0], b = [0, 0]; for (let i = 0; i < 6000; i++) { const z = Folk.random(rnd), a = z.beard === 'none' ? 0 : 1; b[a]++; if (Folk.SKIRTS[z.bottom]) w[a]++; } ok(Math.abs(w[0] / b[0] - w[1] / b[1]) < 0.06, `skirts are for everybody (${(100 * w[0] / b[0]).toFixed(0)}% and ${(100 * w[1] / b[1]).toFixed(0)}%)`);
  ok(Folk.describe({ look: q }).length > 30 && !/undefined|, ,|  /.test(Folk.describe({ look: q })), 'they can be put in words'); }

// --- A dancer saved by the first version, for good: this must always read the same ---
{ const OLD = { v: 1, id: 'dfirst0001', name: 'Wren', says: 'they/them', role: 'robin', in: false, look: { height: 62, build: -20, age: 70, skin: '#8a5435', freckles: 40, eye: 'hooded', iris: '#5b8350', brows: 'bushy', mouth: 'grin', noseW: 33, hair: 'locs', hairC: '#c9cacc', mix: 'tips', hairC2: '#2f7fc1', beard: 'short', ink: [{ d: 'fern', p: 'foreL', c: '#26323c', s: 120, r: -15, x: 5, y: -8 }, { d: 'words', p: 'chest', c: '#26323c', s: 100, r: 0, x: 0, y: 0, w: 'balance' }], pierce: [{ p: 'septum', t: 'ring', c: 'silver' }], top: 'waist', bottom: 'kilt', bottomP: 'tartan', shoes: 'jazz', head: 'kippah', aids: ['hearL'], glasses: 'round' } };
  const d = Folk.tidy(OLD), q = d.look; ok(d.id === OLD.id && d.name === 'Wren' && d.says === 'they/them' && d.role === 'robin' && d.in === false, 'an old dancer: who they are');
  for (const k in OLD.look) if (k !== 'top') ok(same(q[k], OLD.look[k]), `an old dancer: their ${k}`); ok(q.top === 'tee' && q.shoeC === '#24262d', 'and what it doesn’t say, or we don’t know, is the usual'); ok(same(Folk.read(Folk.write([d])).dancers, [d]), 'out to a file and back');
  ok(same(Folk.read(JSON.stringify(OLD)).dancers[0], d), 'one on their own is a file too'); const later = JSON.parse(Folk.write([d])); later.v = 2; ok(Folk.read(JSON.stringify(later)).newer === true, 'a file from a newer version says so'); }

// --- Files from anybody ---
for (const x of ['', 'null', '3', '"hi"', '[]x', '{}', '{"what":"something else","dancers":[]}', '{"what":"Folk Dance Simulator dancers"}', '{"look":3}']) { const r = Folk.read(x); ok(!r || !r.dancers.length, 'nonsense isn’t a dancer: ' + x); }
{ const evil = { v: 1, id: '<img>', name: '<img src=x onerror=alert(1)>\u202e\u0000 and a very long name indeed', says: 'x'.repeat(5000), role: 'boss', in: 'yes', look: { skin: 'url(http://x)', hair: '__proto__', height: 1e99, build: NaN, topC: '#ABCDEF', ink: Array(500).fill({ d: 'words', p: 'chest', w: '<b>' + 'w'.repeat(99), s: -5 }), pierce: Array(99).fill({ p: 'septum', t: 'x', c: 'y' }), aids: ['hearL', 'hearL', 'zzz'], printT: 'y'.repeat(99), extra: { deep: 1 } } }, d = Folk.tidy(evil), q = d.look;
  ok(/^d[0-9a-z]{4,20}$/.test(d.id) && [...d.name].length <= 24 && !/[\u0000-\u001f\u202e]/.test(d.name) && [...d.says].length <= 20 && d.role === 'any' && d.in === true, 'a stranger’s dancer is cut down to size'); ok(/^#[0-9a-f]{6}$/.test(q.skin) && q.hair === 'crop' && q.height === 100 && q.build === 0 && q.topC === '#abcdef' && !('extra' in q), 'and has only choices we know');
  ok(q.ink.length === 12 && q.ink.every(z => [...z.w].length <= 14 && z.s === 30) && q.pierce.length === 1 && q.pierce[0].t === 'stud' && q.aids.length === 1 && [...q.printT].length <= 14, 'and no more of anything than there’s room for');
  const many = Folk.read(JSON.stringify({ what: 'Folk Dance Simulator dancers', v: 1, dancers: Array.from({ length: 260 }, (_, i) => make(i)) })); ok(many.dancers.length === Folk.MOST && many.left === 260 - Folk.MOST, 'and no more dancers than we keep'); ok(Folk.tidy(JSON.parse('{"look":{"__proto__":{"hair":"afro"}}}')).look.hair === 'crop' && ({}).hair === undefined, 'nothing is slipped in behind'); }

// --- Who dances where: every formation, one line to four ---
const forms = [...new Set([...html.matchAll(/<select id="formation"[\s\S]*?<\/select>/g)][0][0].match(/value="(\w+)"/g).map(v => v.slice(7, -1)))]; ok(forms.length >= 10, `${forms.length} formations`);
const floor = (form, lines, sets) => { const d = C.parseDance('Title: T\nFormation: Improper\n\nA1\n(16) Circle left once\n'); d.formation = form; const c = C.compile(d, { lines, sets, passes: 1 }); return { c, couples: c.couples.map(k => { const a = C.poseAt(c, k.lark, 0), b = C.poseAt(c, k.robin, 0); return { id: k.id, lark: k.lark, robin: k.robin, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }) }; };
for (const form of forms) for (const lines of [1, 2, 4]) { let F; try { F = floor(form, lines, 3); } catch (e) { ok(false, `${form}, ${lines}: ${e.message}`); continue; } const { c, couples } = F, places = c.dancers.length; if (places < 4) continue; const role = id => c.dancers.find(d => d.id === id).role;
  for (const [what, list] of [['more dancers than places', Array.from({ length: places + 5 }, (_, i) => make(i, { role: ['any', 'lark', 'robin'][i % 3] }))], ['a few', Array.from({ length: 4 }, (_, i) => make(i))], ['too many of one role', Array.from({ length: places }, (_, i) => make(i, { role: i < 3 ? 'any' : 'lark' }))]]) for (const where of ['top', 'middle', 'bottom']) {
    list[1].in = what !== 'a few'; const r = Folk.cast(couples, list, list[0].id, list[2].id, where), sat = Object.entries(r.seats), at = id => (sat.find(([, d]) => d.id === id) || [])[0], home = couples.find(k => k.id === r.home), who = `${form}, ${lines} line${lines > 1 ? 's' : ''}, ${what}, ${where}`;
    ok(sat.length + r.out.length === list.filter(d => d.in).length && new Set(sat.map(z => z[1].id)).size === sat.length && sat.every(([id]) => c.dancers.some(d => d.id === id)), `${who}: everyone has one place, or sits out`);
    ok(home && [home.lark, home.robin].includes(at(list[0].id)) && [home.lark, home.robin].includes(at(list[2].id)), `${who}: Primary and Favorite Partner begin as partners`);
    ok(sat.every(([id, d]) => d.role === 'any' || d.role === role(id) || d === list[2]), `${who}: nobody else is put in a role they don’t dance`);
    if (what === 'more dancers than places') ok(sat.length === places, `${who}: no place goes empty while somebody waits`); } }
{ const { couples } = floor('improper', 2, 3), a = make(1, { role: 'lark' }), b = make(2, { role: 'lark' }), r = Folk.cast(couples, [a, b], a.id, b.id, 'top'), k = couples.find(z => z.id === r.home); ok(r.seats[k.lark] === a && r.seats[k.robin] === b, 'both want to be the lark: the Primary is, and they still dance together');
  ok(Object.keys(Folk.cast(couples, [], null, null).seats).length === 0 && Object.keys(Folk.cast([], [a], a.id, null).seats).length === 0, 'nobody, or nowhere: nothing goes wrong'); const top = Math.max(...couples.map(z => z.y)), low = Math.min(...couples.map(z => z.y)); ok(k.y === top && couples.find(z => z.id === Folk.cast(couples, [a], a.id, null, 'bottom').home).y === low, 'the top is by the band, the bottom at the other end'); }

console.log(`${n} checks of the dancers people make, ${bad} failed`); process.exit(bad ? 1 : 0);
