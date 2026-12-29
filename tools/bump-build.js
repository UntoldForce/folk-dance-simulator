#!/usr/bin/env node
// Raises the build number by one, sets its date to today, and puts index.html together again. Run it once for each pull request
// (each version that goes onto the main page): node tools/bump-build.js
// (node tools/bump-build.js --show just prints the current build.)
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'src', 'app', 'shared', 'build-number.js'), text = fs.readFileSync(file, 'utf8');
const re = /const BUILD = \{ number: (\d+), date: '(\d{4}-\d{2}-\d{2})', commit: '' \};/;
const m = text.match(re);
if (!m) { console.error('No BUILD line found in src/app/shared/build-number.js'); process.exit(1); }
if (process.argv.includes('--show')) { console.log(`Build ${m[1]}, ${m[2]}`); process.exit(0); }
const now = new Date(), pad = n => String(n).padStart(2, '0');
const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, number = +m[1] + 1;
fs.writeFileSync(file, text.replace(re, `const BUILD = { number: ${number}, date: '${date}', commit: '' };`));
console.log(`Build ${m[1]} → ${number}, ${date}`);
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit' });
