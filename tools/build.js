#!/usr/bin/env node
// Puts index.html together from the files in src/. Run it after every change in src/:
//   node tools/build.js            writes index.html
//   node tools/build.js --check    writes nothing; says whether index.html matches src/ (GitHub runs this on every pull request)
//
// src/index.html is the list: the page's own first and last lines, and an "include" line for each file, in order. Each include line is
// swapped for that file's text, exactly as it is. The order matters: a script runs from top to bottom.
//
// index.html is never edited by hand: the next build would write over it.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = path.join(root, 'src'), page = path.join(root, 'index.html');
// (Windows may keep files with its own line ends; the page always has plain ones.)
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const linesOf = file => { const text = read(file); return (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n'); };

function build() {
  const out = [], from = [], used = new Set(), wrong = [];   // `from`: which file and line each line of the page came from
  const add = (file, lines) => lines.forEach((text, i) => { out.push(text); from.push(`src/${file}:${i + 1}`); });
  linesOf(path.join(src, 'index.html')).forEach((line, i) => {
    const m = line.match(/^<!-- include (\S+) -->$/);
    if (!m) { out.push(line); from.push(`src/index.html:${i + 1}`); return; }
    const file = m[1];
    if (used.has(file)) wrong.push(`src/index.html lists ${file} twice.`);
    used.add(file);
    if (fs.existsSync(path.join(src, file))) add(file, linesOf(path.join(src, file)));
    else wrong.push(`src/index.html lists ${file}, but there's no such file in src/.`);
  });
  // A file nobody lists would quietly be left out of the page.
  const all = fs.readdirSync(src, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !f.name.startsWith('.') && f.name !== 'README.md')   // (a folder's README.md is for people)
    .map(f => path.relative(src, path.join(f.parentPath || f.path, f.name)).split(path.sep).join('/'));
  for (const file of all) if (file !== 'index.html' && !used.has(file)) wrong.push(`src/${file} isn't in the list, src/index.html, so it wouldn't be in the page.`);
  return { text: out.join('\n') + '\n', from, wrong, files: used.size };
}

module.exports = { build };
if (require.main === module) {
  const { text, from, wrong, files } = build();
  if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
  const now = fs.existsSync(page) ? read(page) : '';
  if (process.argv.includes('--check')) {
    if (now === text) { console.log(`index.html matches the ${files} files in src/.`); process.exit(0); }
    const a = now.split('\n'), b = text.split('\n'), i = b.findIndex((line, k) => line !== a[k]), at = i < 0 ? b.length : i;
    console.error(`index.html doesn't match src/. The first difference is at line ${at + 1} of index.html, which comes from ${from[at] || 'the end of src/index.html'}.`);
    console.error('Changed something in src/? Run: node tools/build.js');
    console.error('Changed index.html itself? Make the same change in src/, then run it: a build writes over index.html.');
    process.exit(1);
  }
  if (now === text) console.log(`index.html is up to date (${files} files).`);
  else { fs.writeFileSync(page, text); console.log(`index.html written from ${files} files.`); }
}
