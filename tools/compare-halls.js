// Draws every dance hall as it was before a change and as it is now, and says which of them look different. For work that mustn't
// change how they look (moving code about, say). Both are drawn here, on the same machine, since another computer can draw the same
// room a shade differently; so no pictures are kept in the project. There are no dancers in them: only the halls.
// Run: node tools/compare-halls.js                 compares with the site (origin/main)
//      node tools/compare-halls.js HEAD~1          or with any commit or branch, or with a file
//      node tools/compare-halls.js HEAD~1 out      and where to put the pictures of those that differ (otherwise in the system's temporary folder)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), was = process.argv[2] || 'origin/main', out = process.argv[3] || path.join(require('os').tmpdir(), 'halls');
const pages = { before: fs.existsSync(was) ? fs.readFileSync(was) : execFileSync('git', ['-C', root, 'show', `${was}:index.html`], { maxBuffer: 1e9 }), after: fs.readFileSync(path.join(root, 'index.html')) };

(async () => {
  const server = require('http').createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(pages[q.url.startsWith('/before') ? 'before' : 'after']); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browsers = [], bad = [], errs = [];
  const open = async which => {
    const b = await chromium.launch(); browsers.push(b);   // (a browser each: pages in one browser draw one at a time)
    const ctx = await b.newContext({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' }), q = await ctx.newPage(); q.setDefaultTimeout(60000);   // (keeping still: otherwise the sea moves)
    q.on('pageerror', e => errs.push(`${which}: ${e.message}`));
    await q.goto(`http://127.0.0.1:${server.address().port}/${which}?notour`); await q.waitForFunction(() => typeof floor3 !== 'undefined' && typeof HALLS !== 'undefined'); await q.waitForTimeout(500);
    const halls = await q.evaluate(() => { setPlaying(false); seek(20); $('hats').value = 'none'; $('pet').checked = false; for (const id of ['hats', 'pet']) $(id).dispatchEvent(new Event('change')); if (!floor3.on) $('view3dBtn').click(); $('gfx').value = 'standard'; $('gfx').dispatchEvent(new Event('change')); return Object.keys(HALLS).map(id => [id, !!HALLS[id].night]); });
    return { q, halls };
  };
  // One hall from one place, by day or by night: the picture.
  const shot = (q, hall, night, view) => q.evaluate(([hall, night, view]) => {
    for (const [id, v] of [['hall', hall], ['hallNight', night]]) { const e = $(id), k = typeof v === 'boolean' ? 'checked' : 'value'; if (e[k] !== v) { e[k] = v; e.dispatchEvent(new Event('change')); } }
    floor3.look(view); floor3.cam = null; floor3.key = ''; floor3.draw(state.c, 20, { hall, figures: [], focusId: state.focusId }); return floor3.cv.toDataURL();
  }, [hall, night, view]);
  // How much of two pictures is different, and by how much at most (0 to 255).
  const off = (q, two) => q.evaluate(async two => {
    const [a, c] = await Promise.all(two.map(async u => { const i = new Image(); i.src = u; await i.decode(); const v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const g = v.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, v.width, v.height).data; }));
    if (a.length !== c.length) return [1, 255]; let n = 0, most = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - c[i]), Math.abs(a[i + 1] - c[i + 1]), Math.abs(a[i + 2] - c[i + 2])); if (d) n++; most = Math.max(most, d); } return [n * 4 / a.length, most];
  }, two);
  const pair = () => Promise.all([open('before'), open('after')]), pairs = await Promise.all([pair(), pair()]), had = new Map(pairs[0][0].halls), has = new Map(pairs[0][1].halls); let n = 0;   // (two pairs, to share the halls between them)
  for (const id of had.keys()) if (!has.has(id)) bad.push(`${id}: it isn’t there any more`);
  const left = [...has]; await Promise.all(pairs.map(async ([B, A]) => { while (left.length) {
    const [id, night] = left.shift();
    if (!had.has(id)) { console.log(`NEW   ${id}: nothing to compare it with`); continue; }
    const views = [...['door', 'hall', 'caller'].map(v => [false, v]), ...night ? [[true, 'door'], [true, 'hall']] : [], ...id === 'kalmarNyckel' ? [[false, 'sea']] : []];
    for (const [dark, view] of views) {
      const two = await Promise.all([shot(B.q, id, dark, view), shot(A.q, id, dark, view)]), name = `${id}, ${view}${dark ? ' at night' : ''}`; n++;
      if (process.env.KEEP || two[0] !== two[1]) { fs.mkdirSync(out, { recursive: true }); two.forEach((u, i) => fs.writeFileSync(path.join(out, `${name.replace(/, | /g, '-')}-${i ? 'after' : 'before'}.png`), Buffer.from(u.split(',')[1], 'base64'))); }   // (KEEP=1 keeps them all)
      if (two[0] !== two[1]) { const [share, most] = await off(A.q, two); bad.push(`${name}: ${(share * 100).toFixed(share < 0.01 ? 2 : 0)}% of the picture is different (by up to ${most} of 255)`); }
    }
  } }));
  await Promise.all(browsers.map(b => b.close())); server.close();
  for (const m of [...bad, ...errs]) console.log(`FAIL  ${m}`);
  console.log(bad.length || errs.length ? `\n${bad.length} of ${n} pictures differ${bad.length ? `. Look at them in ${out}` : ''}` : `PASS  ${has.size} halls look just as they did in ${was} (${n} pictures)`);
  process.exit(bad.length || errs.length ? 1 : 0);
})();
