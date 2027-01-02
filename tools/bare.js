// What a browser doesn't need, left out: the comments, and the spaces that line things up. About a fifth of the page is either, and everybody would have to wait for it.
// Nothing else changes: no name is shortened, and every script is read both ways afterwards, to be certain that it says exactly the same.
// (Used by tools/build.js. The reader, acorn, comes with Node: it's what `--expose-internals` is for.)
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const how = { ecmaVersion: 'latest', sourceType: 'script' };

// Two pieces that would run together without a space: `return x`, `a - -b`, `1 .toFixed()`, `a / /b/`.
const word = /[\w$\u0080-\uffff]/, joins = (a, b) => word.test(a) && (word.test(b) || b === '\\' || b === '#') || (a === '+' || a === '-' || a === '/') && a === b || /\d/.test(a) && b === '.';

// A script without them. (A new line stays one: some lines end without a semicolon.)
function bareScript(text, name = 'a script') {
  const out = []; let at = 0, last = '', before;
  const between = (gap, next) => (/[\n\u2028\u2029]/.test(gap) ? '\n' : gap && joins(last, next) ? ' ' : '');
  for (const t of acorn.tokenizer(text, how)) {
    const now = text.slice(t.start, t.end); if (t.start === t.end) continue;   // (an empty piece of a `template`)
    // (A template's own text has no gaps round it: it's all one.)
    out.push(at ? between(text.slice(at, t.start), now[0]) : '', now); at = t.end; last = now.slice(-1); before = t;
  }
  const bare = out.join('') + '\n'; same(text, bare, name); return bare;
}
// Both read into what they mean, and compared, all but where things are.
function same(a, b, name) {
  const plain = text => JSON.stringify(acorn.parse(text, how), (k, v) => (k === 'start' || k === 'end' ? undefined : typeof v === 'bigint' ? `${v}n` : v instanceof RegExp ? String(v) : v));
  if (plain(a) !== plain(b)) throw new Error(`tools/bare.js changed what ${name} says. That's a mistake in tools/bare.js.`);
}

// Styles: comments, the spaces at the start of each line, and empty lines. (What's in quotes is left alone.)
const bareStyle = text => text.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\*[\s\S]*?\*\//g, m => (m.startsWith('/*') ? '' : m)).split('\n').map(l => l.trim()).filter(Boolean).join('\n') + '\n';
// The page's own text: only its comments. (Spaces can show there. `<!--wrap-->` is a mark for publishing.)
const barePage = text => text.replace(/(^|\n)[ \t]*<!--(?!wrap)[\s\S]*?-->[ \t]*(?=\n)|[ \t]*<!--(?!wrap)[\s\S]*?-->/g, '');

module.exports = { bareScript, bareStyle, barePage };
