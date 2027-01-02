// The whole page as one text, put together from src/ (tools/build.js): every script in it as it's written, whichever part it's sent in. For tests and tools that read scripts out of it in Node.
// (PAGE=file: another copy of the page to try.)
const fs = require('fs'); let text = null;
module.exports = () => { if (text == null) { if (process.env.PAGE) text = fs.readFileSync(process.env.PAGE, 'utf8'); else { const w = require('../tools/build.js').whole(); if (w.wrong.length) throw new Error(w.wrong.join('\n')); text = w.text; } } return text; };
