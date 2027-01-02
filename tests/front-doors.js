// Checks that the code keeps to its folders. The page's files are pasted together, so nothing but this stops one from using whatever it
// likes of another's. Three rules (DESIGN.md, "A front door for each folder" and "Opening quickly"):
//   1. A layer never reaches up: facts, the engine, bodies, scenes, renderers, the app. And only the app touches the page.
//   2. Each folder has a front door: the names under "What others may use" in its README.md. Anything else is its own business, and what is on
//      the list is only changed by the folder itself.
//   3. What's in a part of the page that comes later (src/index.html says what is) is only used through `parts.use`, `parts.when` or `parts.ifHere`: until somebody needs it, it isn't there.
// Run it with: node tests/front-doors.js            (the engine and the figures are one function, so the page's scripts can't see inside them)
//              node tests/front-doors.js list      which names each folder uses of the others, for filling in a README
const fs = require('fs'), path = require('path'), src = path.join(__dirname, '..', 'src');
// Something has to read the JavaScript: acorn, which comes inside Node. (It's not Node's to give away, so it needs a word at the start.)
let acorn; try { acorn = require('internal/deps/acorn/acorn/dist/acorn'); } catch (e) { try { acorn = require('acorn'); } catch (e2) { /* below */ } }
if (!acorn) {
  if (process.execArgv.includes('--expose-internals')) { console.error('This Node has no acorn inside it. Run: npm install --no-save acorn'); process.exit(1); }
  process.exit(require('child_process').spawnSync(process.execPath, ['--expose-internals', __filename, ...process.argv.slice(2)], { stdio: 'inherit' }).status);
}

const LAYERS = ['a layer of facts', 'the engine', 'the bodies', 'the scene', 'the renderers', 'the app'];
const layerOf = f => (/^(dances|music|places)\//.test(f) ? 0 : /^(engine|figures)\//.test(f) ? 1 : /^body\//.test(f) ? 2 : /^scene\//.test(f) ? 3 : /^render\//.test(f) ? 4 : 5);
const folderOf = f => (f.startsWith('app/') ? f.split('/').slice(0, 2).join('/') : f.split('/')[0]);   // (the app's own folders count one by one; app/start.js is its own)
// (What a pattern makes: `{ a, b: [c] }` makes a and c.)
const made = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(q => made(q.value || q.argument))
  : p.type === 'ArrayPattern' ? p.elements.flatMap(made) : p.type === 'AssignmentPattern' ? made(p.left) : p.type === 'RestElement' ? made(p.argument) : [];
const madeBy = n => (n.type === 'VariableDeclaration' ? n.declarations.flatMap(d => made(d.id)) : /^(Function|Class)Declaration$/.test(n.type) ? [n.id.name] : []);

// Every name a file uses that isn't its own, a parameter's or a loop's; `changed` are the ones it sets.
function namesIn(tree) {
  const used = new Set(), changed = new Set(), waits = new Map();   // (waits: for each name, the parts that are sure to be here each time it's used)
  const varsIn = (n, out) => { if (!n || typeof n !== 'object') return out; if (Array.isArray(n)) { n.forEach(x => varsIn(x, out)); return out; }   // (`var` belongs to the whole function)
    if (!n.type || /Function/.test(n.type)) return out; if (n.type === 'VariableDeclaration' && n.kind === 'var') madeBy(n).forEach(x => out.add(x)); for (const k in n) if (k !== 'type') varsIn(n[k], out); return out; };
  const walk = (n, own, sure = []) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(x => walk(x, own, sure)); return; }
    if (!n.type) return;
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'parts' && /^(use|when|ifHere)$/.test(n.callee.property.name) && n.arguments[0].type === 'Literal') { walk(n.callee, own, sure); walk(n.arguments.slice(1), own, [...sure, n.arguments[0].value]); return; }
    if (/Function/.test(n.type)) {
      own = new Set([...own, ...n.params.flatMap(made), ...(n.id ? [n.id.name] : []), ...varsIn(n.body, new Set()), 'arguments']);
    } else if (n.type === 'ClassExpression' && n.id) own = new Set([...own, n.id.name]);
    else if (n.type === 'BlockStatement' || n.type === 'StaticBlock') own = new Set([...own, ...n.body.flatMap(madeBy)]);
    else if (n.type === 'SwitchStatement') own = new Set([...own, ...n.cases.flatMap(c => c.consequent.flatMap(madeBy))]);
    else if (/^For/.test(n.type)) own = new Set([...own, ...[n.init, n.left].flatMap(x => (x ? madeBy(x) : []))]);
    else if (n.type === 'CatchClause') own = new Set([...own, ...made(n.param)]);
    if (n.type === 'Identifier' && !own.has(n.name)) { used.add(n.name); waits.set(n.name, [...(waits.get(n.name) || []), sure]); }
    if (n.type === 'AssignmentExpression' || n.type === 'UpdateExpression') for (const x of made(n.left || n.argument)) if (!own.has(x)) changed.add(x);
    if (n.type === 'MemberExpression' && n.object.name === 'document' && n.property.name === 'createElement') return;   // (a blank canvas to paint on isn't the page)
    for (const k in n) {
      if (k === 'type' || (k === 'label' && n.type !== 'Property')) continue;
      if (k === 'property' && n.type === 'MemberExpression' && !n.computed) continue;   // (the b in a.b, and in { b: 1 }, isn't a name)
      if (k === 'key' && !n.computed) continue;
      walk(n[k], own, sure);
    }
  };
  walk(tree.body, new Set());
  return { used, changed, waits };
}

const files = [...fs.readFileSync(path.join(src, 'index.html'), 'utf8').matchAll(/^<!-- include (\S+\.js) -->$/gm)].map(m => m[1]).filter(f => layerOf(f) !== 1);
const wrong = [], maker = new Map(), info = new Map(), noted = new Set();
for (const f of files) {
  const tree = acorn.parse(fs.readFileSync(path.join(src, f), 'utf8'), { ecmaVersion: 'latest' });
  for (const x of tree.body.flatMap(madeBy)) { if (maker.has(x) && maker.get(x) !== f) wrong.push(`${x} is made twice, in ${maker.get(x)} and in ${f}: the second quietly takes the first one's place.`); maker.set(x, f); }
  info.set(f, namesIn(tree));
}

// The front doors: `- `name`, `name`: what for` under "What others may use".
const doors = new Map();
for (const folder of new Set(files.map(folderOf))) {
  if (folder.endsWith('.js')) { doors.set(folder, new Set()); continue; }
  const file = path.join(src, folder, 'README.md');
  if (!fs.existsSync(file)) { wrong.push(`src/${folder}/ has no README.md, to say what's in it and what others may use.`); doors.set(folder, new Set()); continue; }
  const part = fs.readFileSync(file, 'utf8').split(/^## /m).find(p => p.startsWith('What others may use')) || '';
  const names = [...part.matchAll(/^- ((?:`[^`]+`(?:, )?)+):/gm)].flatMap(m => [...m[1].matchAll(/`([^`]+)`/g)].map(q => q[1]));
  for (const x of names) if (!maker.has(x) || folderOf(maker.get(x)) !== folder) wrong.push(`src/${folder}/README.md says others may use ${x}, but nothing in the folder makes it.`);
  doors.set(folder, new Set(names));
  // (Its files are listed too, so a new one gets a line.)
  const text = fs.readFileSync(file, 'utf8');
  for (const f of files) if (folderOf(f) === folder && !text.includes('`' + f.slice(folder.length + 1) + '`') && !text.includes('`' + f.slice(folder.length + 1).split('/')[0] + '/`')) wrong.push(`src/${folder}/README.md doesn't say what's in ${f.slice(folder.length + 1)}.`);
}

// What's in a part. (The dancers people make are only ever asked about when there is one, and `folks` sees to it that the part has come by then.)
const partOf = new Map(require('../tools/build.js').listed().lines.filter(l => l.file).map(l => [l.file, l.part || null])), SEEN_TO = ['render/3d/renderer.js folkGL', 'render/3d/renderer.js folkDressed', 'body/people/seats.js Folk'];
for (const f of files) for (const [x, times] of info.get(f).waits) { const part = maker.has(x) && partOf.get(maker.get(x)); if (part && part !== partOf.get(f) && !SEEN_TO.includes(`${f} ${x}`) && times.some(sure => !sure.includes(part))) wrong.push(`src/${f} uses ${x}, which is in the part "${part}" and may not be here yet: parts.use('${part}', () => …), or parts.ifHere.`); }

const borrowed = {};
for (const f of files) {
  const here = folderOf(f), { used, changed } = info.get(f);
  for (const x of used) {
    if (!maker.has(x)) { if (layerOf(f) < 5 && ['document', 'localStorage', 'location'].includes(x)) wrong.push(`src/${f} uses ${x}: only the app touches the page.`); continue; }
    const from = maker.get(x), there = folderOf(from); if (there === here) continue;
    ((borrowed[there] = borrowed[there] || {})[x] = borrowed[there][x] || new Set()).add(here); noted.add(x);
    if (layerOf(from) > layerOf(f)) wrong.push(`src/${f} uses ${x}, from src/${from}: ${LAYERS[layerOf(f)]} reaching up to ${LAYERS[layerOf(from)]}. Hand it over instead.`);
    else if (here === 'app/shared' && there.startsWith('app/') && there !== 'app/settings') wrong.push(`src/${f} uses ${x}, from src/${from}: everybody counts on app/shared, so it can't count on them. (Only on the settings.)`);
    else if (!doors.get(there).has(x)) wrong.push(`src/${f} uses ${x}, which is src/${from}'s own business. If others may use it, say so in src/${there}/README.md.`);
    if (changed.has(x)) wrong.push(`src/${f} changes ${x}, which is src/${from}'s: ask that folder to do it.`);
  }
}
if (process.argv[2] === 'list') { for (const [folder, names] of Object.entries(borrowed)) { console.log('\n' + folder); for (const [x, by] of Object.entries(names)) console.log(`  ${x} (${maker.get(x).split('/').pop()}): ${[...by].map(b => b.replace('app/', '')).join(', ')}`); } process.exit(0); }
const idle = [...doors].flatMap(([folder, names]) => [...names].filter(x => !noted.has(x)).map(x => `${x} (${folder})`));
if (idle.length) console.log(`On a list, but nobody outside uses them now: ${idle.join(', ')}.`);
for (const w of wrong) console.log('FAIL  ' + w);
const total = [...doors.values()].reduce((n, d) => n + d.size, 0);
console.log(wrong.length ? `\n${wrong.length} to put right` : `PASS  ${files.length} files in ${doors.size} folders keep to their layers and use each other only through ${total} names of ${maker.size}`);
process.exit(wrong.length ? 1 : 0);
