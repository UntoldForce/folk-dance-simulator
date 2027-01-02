#!/usr/bin/env node
// Puts the page together from the files in src/. Run it after every change in src/:
//   node tools/build.js                  writes index.html, and the files in parts/
//   node tools/build.js --check          writes nothing; says whether they match src/ (GitHub runs this on every pull request)
//   node tools/build.js --whole FILE     writes the whole page as one file that needs nothing else (for a preview, or to keep). `--commit abc123` names the commit in its build line.
//
// src/index.html is the list: the page's own first and last lines, and an "include" line for each file, in order. Each include line is
// swapped for that file's text. The order matters: a script runs from top to bottom.
//
// index.html has what everybody needs. What only some people need is in parts/, and is fetched when somebody uses it (src/app/shared/parts.js):
//   <!-- part map --> … <!-- end part -->   the scripts between these lines go in parts/map.js. (A part can have several such places; they're joined in order.)
//   Every dance hall is a part by itself, without any line: a file in src/scene/halls/ that makes one (`HALLS.nelson = {…}`) goes in parts/hall-nelson.js.
//     Its plain facts (how big it is, what's said about it) are copied into index.html too, so the menus know about every hall before it's fetched.
//   <!-- made … -->                          something worked out here: see MADE.
// In index.html and parts/ the comments and the spaces at the start of lines are left out (tools/bare.js). Nothing else is changed.
//
// None of these files is ever edited by hand: the next build would write over it.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), src = path.join(root, 'src'), page = path.join(root, 'index.html'), partsDir = path.join(root, 'parts');
// (Windows may keep files with its own line ends; the page always has plain ones.)
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const js = v => JSON.stringify(v).replace(/<\//g, '<\\/').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const hallOf = (file, text) => { const m = /^scene\/halls\//.test(file) && text.match(/^HALLS\.(\w+) = \{/m); return m ? `hall-${m[1]}` : null; };

// The list, read: one entry for each line of it. `part` is the part it belongs to, if it isn't for everybody.
function listed() {
  const used = new Set(), wrong = [], lines = []; let part = null;
  read(path.join(src, 'index.html')).replace(/\n$/, '').split('\n').forEach((line, i) => {
    const m = line.match(/^<!-- (include|part|made|end part)(?: (\S+))? -->$/), at = `src/index.html:${i + 1}`;
    if (!m) { lines.push({ text: line, at, part }); return; }
    const [, what, name] = m;
    if (what === 'part') { if (part) wrong.push(`${at}: a part inside a part.`); part = name; return; }
    if (what === 'end part') { if (!part) wrong.push(`${at}: the end of a part that never began.`); part = null; return; }
    if (what === 'made') { lines.push({ made: name, at, part }); return; }
    if (used.has(name)) wrong.push(`src/index.html lists ${name} twice.`);
    used.add(name);
    if (!fs.existsSync(path.join(src, name))) { wrong.push(`src/index.html lists ${name}, but there's no such file in src/.`); return; }
    const text = read(path.join(src, name)).replace(/\n$/, ''); lines.push({ file: name, text, at, part: part || hallOf(name, text) });
  });
  if (part) wrong.push(`src/index.html: the part ${part} has no end.`);
  // A file nobody lists would quietly be left out of the page.
  const all = fs.readdirSync(src, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !f.name.startsWith('.') && f.name !== 'README.md')   // (a folder's README.md is for people)
    .map(f => path.relative(src, path.join(f.parentPath || f.path, f.name)).split(path.sep).join('/'));
  for (const file of all) if (file !== 'index.html' && !used.has(file)) wrong.push(`src/${file} isn't in the list, src/index.html, so it wouldn't be in the page.`);
  return { lines, wrong, files: used.size };
}

// ----- What's worked out from the files -----
// The places on the map that have a hall, in the map's order: { hall, id, name, short, pet }. (`pet`: what the pet says there.)
function hallPlaces(lines) {
  const code = lines.filter(l => l.file && /^places\/(?!land)/.test(l.file)).map(l => l.text).join('\n');
  return vm.runInNewContext(`${code}\nJSON.stringify(PLACES.filter(p => p.hall).map(p => ({ hall: p.hall, id: p.id, name: p.name, short: p.short, pet: NOTES[p.id].pet })))`);
}
// A hall's plain facts: whatever in `HALLS.nelson = {…}` is written out (numbers, words, lists of them). What's worked out by a function waits until the hall is fetched.
function plainFacts(text, acorn) {
  const tree = acorn.parse(text, { ecmaVersion: 'latest' }), made = tree.body.map(n => n.expression).find(e => e && e.type === 'AssignmentExpression' && e.left.object && e.left.object.name === 'HALLS');
  const no = Symbol('not plain'), plain = n => {
    if (n.type === 'Literal') return n.regex ? no : n.value;
    if (n.type === 'TemplateLiteral' && !n.expressions.length) return n.quasis[0].value.cooked;
    if (n.type === 'UnaryExpression' && n.operator === '-') { const v = plain(n.argument); return v === no ? no : -v; }
    if (n.type === 'BinaryExpression' && '+-*/'.includes(n.operator)) { const a = plain(n.left), b = plain(n.right); return typeof a === 'number' && typeof b === 'number' ? { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[n.operator] : no; }
    if (n.type === 'MemberExpression' && n.object.name === 'Math' && n.property.name === 'PI') return Math.PI;
    if (n.type === 'ArrayExpression') { const v = n.elements.map(plain); return v.includes(no) ? no : v; }
    if (n.type === 'ObjectExpression') { const o = {}; for (const p of n.properties) { if (p.type !== 'Property' || p.computed) return no; const v = plain(p.value); if (v !== no) o[p.key.name ?? p.key.value] = v; } return o; }
    return no;
  };
  const facts = plain(made.right); if (made.right.properties.some(p => p.key.name === 'scene')) facts.scene = true;   // (that it draws itself is a fact too)
  return facts;
}
const MADE = {
  // The halls there are, for the menus.
  'hall-list': b => `const HALL_PLACES = ${js(b.places.map(({ pet, ...p }) => p))};`,
  // What's known of each before it's fetched.
  'hall-facts': b => (b.light ? `Object.assign(HALLS, ${js(b.facts)});` : ''),
  // Which parts there are, each with the version that goes with this page. The hall that was danced in last is sent for straight away, while the rest of the page is still coming.
  'parts-list': b => (b.light ? `<script>var PARTS = ${js(b.versions)};
(() => { let h = 'glenEcho', flat = false; try { h = localStorage.getItem('contra.set.hall') || h; flat = localStorage.getItem('contra.set.view3d') === 'off'; } catch (e) { /* storage unavailable */ }
const n = 'hall-' + h; if (!flat && Object.hasOwn(PARTS, n)) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'script', href: 'parts/' + n + '.js?v=' + PARTS[n] })); })();</script>` : ''),
};

// The page in one piece, with everything in it. (`from`: which file and line each line of it came from.)
function whole({ commit } = {}) {
  const { lines, wrong, files } = listed(), places = JSON.parse(hallPlaces(lines)), out = [], from = [], last = new Map(lines.map((l, i) => [l.part, i])), b = { light: false, places };
  const add = (text, where) => text.split('\n').forEach((t, i) => { out.push(t); from.push(where(i)); });
  lines.forEach((l, i) => {
    if (l.made) { const t = MADE[l.made](b); if (t) add(t, () => `${l.at} (${l.made})`); } else add(l.text, l.file ? k => `src/${l.file}:${k + 1}` : () => l.at);
    if (l.part && last.get(l.part) === i) add(ending(l.part, places), () => `tools/build.js (the end of ${l.part})`);
  });
  let text = out.join('\n') + '\n'; if (commit) text = withCommit(text, commit);
  return { text, from, wrong, files };
}
// A part says so when it has all arrived; and a hall brings what it's called, and what the pet says there.
const ending = (part, places) => { const p = part.startsWith('hall-') && places.find(p => `hall-${p.hall}` === part); return `${p ? `Object.assign(HALLS.${p.hall}, ${js({ name: `${p.name}, ${p.short}`, pet: p.pet })});\n` : ''}parts.came('${part}');`; };
const withCommit = (text, commit) => text.replace(/^(const BUILD = \{ number: \d+, date: '[\d-]*', commit: ')'/m, `$1${commit.replace(/[^\w+]/g, '')}'`);

// The page as it's sent: index.html, and the parts ({ map: text, … }).
function light() {
  const { bareScript, bareStyle, barePage } = require('./bare.js'), acorn = require('internal/deps/acorn/acorn/dist/acorn');
  const { lines, wrong, files } = listed(); if (wrong.length) return { wrong, files };
  const places = JSON.parse(hallPlaces(lines)), names = [...new Set(lines.filter(l => l.part).map(l => l.part))], parts = {}, versions = {}, facts = {};
  for (const name of names) {
    const mine = lines.filter(l => l.part === name && l.file), other = mine.find(l => !l.file.endsWith('.js')); if (other) wrong.push(`${other.at}: only scripts can go in a part, not ${other.file}.`);
    const body = bareScript(mine.map(l => l.text).join('\n') + '\n' + ending(name, places), `parts/${name}.js`); versions[name] = require('crypto').createHash('sha256').update(body).digest('hex').slice(0, 8);
    parts[name] = `parts.check('${name}', '${versions[name]}');\n${body}`;
    const hall = mine.find(l => /^HALLS\.\w+ = \{/m.test(l.text)); if (hall) facts[name.slice(5)] = plainFacts(hall.text, acorn);
  }
  const b = { light: true, places, versions, facts }, text = lines.filter(l => !l.part).map(l => (l.made ? MADE[l.made](b) : l.text)).join('\n') + '\n'; let n = 0;
  const bare = text.split(/(<script[^>]*>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>)/).map(t => { const m = t.match(/^(<(script|style)[^>]*>)([\s\S]*)(<\/\2>)$/); return !m ? barePage(t) : m[1] + (m[2] === 'style' ? '\n' + bareStyle(m[3]) : '\n' + bareScript(m[3], `script ${++n} of index.html`)) + m[4]; }).join('');
  return { page: bare, parts, wrong, files };
}

module.exports = { build: whole, whole, light, listed };
if (require.main === module) {
  // (The reader of JavaScript that comes inside Node needs a word at the start.)
  if (!process.execArgv.includes('--expose-internals')) process.exit(require('child_process').spawnSync(process.execPath, ['--expose-internals', __filename, ...process.argv.slice(2)], { stdio: 'inherit' }).status);
  const args = process.argv.slice(2), after = k => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
  if (args.includes('--whole')) { const w = whole({ commit: after('--commit') }); if (w.wrong.length) { console.error(w.wrong.join('\n')); process.exit(1); } fs.writeFileSync(after('--whole'), w.text); console.log(`${after('--whole')} written: the whole page, in one file.`); process.exit(0); }
  const { page: text, parts, wrong, files } = light();
  if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
  const want = new Map([[page, text], ...Object.entries(parts).map(([n, t]) => [path.join(partsDir, `${n}.js`), t])]), name = f => path.relative(root, f).split(path.sep).join('/');
  const stale = [...want].filter(([f, t]) => !fs.existsSync(f) || read(f) !== t).map(([f]) => f), old = fs.existsSync(partsDir) ? fs.readdirSync(partsDir).filter(f => f.endsWith('.js')).map(f => path.join(partsDir, f)).filter(f => !want.has(f)) : [];
  if (args.includes('--check')) {
    if (!stale.length && !old.length) { console.log(`index.html and the ${want.size - 1} files in parts/ match the ${files} files in src/.`); process.exit(0); }
    for (const f of stale) console.error(`${name(f)} doesn't match src/.`); for (const f of old) console.error(`${name(f)} isn't made from anything in src/ any more.`);
    console.error('Changed something in src/? Run: node tools/build.js');
    console.error('Changed one of these files itself? Make the same change in src/, then run it: a build writes over them.');
    process.exit(1);
  }
  fs.mkdirSync(partsDir, { recursive: true }); for (const f of stale) fs.writeFileSync(f, want.get(f)); for (const f of old) fs.unlinkSync(f);
  const gz = t => Math.round(require('zlib').gzipSync(t).length / 1024);
  console.log(stale.length || old.length ? `Written from ${files} files: ${[...stale, ...old].map(name).join(', ').replace(/^(.{300}).*$/, '$1…')}.` : `index.html and parts/ are up to date (${files} files).`);
  console.log(`What's sent to open the page: ${gz(text)} KB. The ${Object.keys(parts).length} parts, if all were fetched: ${Object.values(parts).reduce((n, t) => n + gz(t), 0)} KB more.`);
}
