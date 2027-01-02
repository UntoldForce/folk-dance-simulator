// The page as it was and as it is now, side by side in real browsers, for the tools that compare their pictures (compare-halls.js, compare-people.js).
//   const s = await require('./side-by-side')({ was, out });   was: a commit, a branch or a file; out: a folder for the pictures of those that differ
//   const [before, after] = await s.pair({ viewport });        a page of each, with nothing moving by itself
//   await s.same('a name', [before, after], async (q, now) => …);   `…` gives a picture (a data: address) or a list of them, from each page; `now` is true for the page as it is now
//       A picture can also be { url, flat: true }: one drawn with letters on it. The browser doesn't always shade a letter quite the same, so a few hundred faint points are let by there.
//   s.end(n => `what to say if nothing differs`);
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright'), root = path.join(__dirname, '..');
// The page at a commit, in one piece. (Since January 2027 index.html is only the beginning of it, so it's put together again from that commit's own src/.)
function wholeOf(was) {
  if (fs.existsSync(was)) return fs.readFileSync(was); const git = (...a) => execFileSync('git', ['-C', root, ...a], { maxBuffer: 1e9 }), page = git('show', `${was}:index.html`); if (!page.includes('var PARTS')) return page;
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'page-')); try { execFileSync('tar', ['-x', '-C', dir], { input: git('archive', was, 'src', 'tools/build.js') }); return require(path.join(dir, 'tools/build.js')).whole().text; } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
module.exports = async ({ was = 'origin/main', out }) => {
  const pages = { before: wholeOf(was), after: require('./build').whole().text };   // (each all in one file: how it's sent isn't what's compared)
  const server = require('http').createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(pages[q.url.startsWith('/before') ? 'before' : 'after']); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browsers = [], bad = [], errs = []; let n = 0;
  const open = async (which, opts) => {
    const b = await chromium.launch({ args: ['--disable-accelerated-2d-canvas'] }); browsers.push(b);   // (a browser each: pages in one browser draw one at a time. And one way of drawing in two dimensions: left to itself, it changes over part way.)
    const ctx = await b.newContext({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce', ...opts }), q = await ctx.newPage(); q.setDefaultTimeout(60000);   // (keeping still: otherwise the sea moves)
    q.on('pageerror', e => errs.push(`${which}: ${e.message}`));
    await q.goto(`http://127.0.0.1:${server.address().port}/${which}?notour`); await q.waitForFunction(() => typeof floor3 !== 'undefined' && typeof HALLS !== 'undefined'); await q.waitForTimeout(500);
    return q;
  };
  // How much of two pictures is different, and by how much at most (0 to 255).
  const off = (q, two) => q.evaluate(async two => {
    const [a, c] = await Promise.all(two.map(async u => { const i = new Image(); i.src = u; await i.decode(); const v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const g = v.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, v.width, v.height).data; }));
    if (a.length !== c.length) return [1, 255, a.length]; let n = 0, most = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - c[i]), Math.abs(a[i + 1] - c[i + 1]), Math.abs(a[i + 2] - c[i + 2])); if (d) n++; most = Math.max(most, d); } return [n * 4 / a.length, most, n];
  }, two);
  return {
    pair: opts => Promise.all([open('before', opts), open('after', opts)]), bad,
    same: async (name, [B, A], take) => {
      const got = (await Promise.all([take(B, false), take(A, true)])).map(v => [v].flat()); n++; if (got[0].length !== got[1].length) { bad.push(`${name}: ${got[0].length} pictures before and ${got[1].length} now`); return; }
      for (let i = 0; i < got[0].length; i++) { const two = [got[0][i], got[1][i]].map(v => v.url || v), flat = got[1][i].flat, part = got[0].length > 1 ? `-${i + 1}` : '';
        if (process.env.KEEP || two[0] !== two[1]) { fs.mkdirSync(out, { recursive: true }); two.forEach((u, j) => fs.writeFileSync(path.join(out, `${name.replace(/[^\w]+/g, '-')}${part}-${j ? 'after' : 'before'}.png`), Buffer.from(u.split(',')[1], 'base64'))); }   // (KEEP=1 keeps them all)
        if (two[0] !== two[1]) { const [share, most, count] = await off(A, two); if (!(flat && count < 400 && most < 30)) bad.push(`${name}: ${(share * 100).toFixed(share < 0.01 ? 2 : 0)}% of the picture is different (by up to ${most} of 255)`); } }
    },
    end: async says => {
      await Promise.all(browsers.map(b => b.close())); server.close();
      for (const m of [...bad, ...errs]) console.log(`FAIL  ${m}`);
      console.log(bad.length || errs.length ? `\n${bad.length} of ${n} pictures differ${bad.length ? `. Look at them in ${out}` : ''}` : `PASS  ${says(n)}`);
      process.exit(bad.length || errs.length ? 1 : 0);
    },
  };
};
