// Drives the editor in a real browser (needs Playwright). Run: node tests/editor-browser.js
// It has two halves that don't depend on each other, to run side by side: node tests/editor-browser.js 1 (the editor)
// and node tests/editor-browser.js 2 (first visit, card box, sharing, phone and small windows).
const PART = process.argv[2] || '';
const path = require('path');
const { chromium } = require('playwright');
// The page is served the way a website is, from a small local web server, rather than opened as a file: Chromium
// sometimes loses everything a page opened from a file saved in the browser (its settings) when it reloads, which made
// the check that the editor remembers its card after a reload fail now and then.
const http = require('http'), fs = require('fs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const ROOT = path.join(__dirname, '..');
let signal = true;   // (false: as in a hall with no reception)
const server = http.createServer((req, res) => {
  if (!signal) return req.socket.destroy();
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file));
});
let PAGE;
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  PAGE = `http://127.0.0.1:${server.address().port}/index.html`;
  let failures = 0; const errs = [];
  // Settings, Help, Dances and the rest are in the ☰ menu, on every screen.
  const viaMenu = async (pg, go) => { await pg.click('#menuOpen'); await pg.click(`#phoneMenu [data-go="${go}"]`); };
  const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
  const b = await chromium.launch();
  if (PART !== '2') {
  const p = await b.newPage({ viewport: { width: 1440, height: 1100 } });
  // (The first-visit tour is tested on its own below; here it has been seen already.)
  await p.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); } catch (e) {} });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(PAGE);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  check(await p.evaluate(() => state.doc.title === '111' && /111 by Chris Page/.test($('danceTitle').textContent)), 'the dance on the floor at first is 111 by Chris Page');
  await p.locator('#rows').scrollIntoViewIfNeeded();
  const lines = re => p.evaluate(r => $('danceText').value.split('\n').filter(l => new RegExp(r, 'i').test(l)), re);

  // Resize: A1's long lines one bar shorter.
  const g = await p.locator('.fblk[data-part="0"][data-index="0"] .grip').boundingBox(), tr = await p.locator('.ptrack[data-part="0"]').boundingBox();
  await p.mouse.move(g.x + 4, g.y + 10); await p.mouse.down(); await p.mouse.move(g.x + 4 - (tr.width / 16) * 2, g.y + 10, { steps: 6 }); await p.mouse.up();
  check((await lines('long lines'))[0].startsWith('(6)'), 'dragging a figure\'s edge shortens it by a bar');
  await p.keyboard.press('Control+z');
  check((await lines('long lines'))[0].startsWith('(8)'), 'undo puts it back');

  // Move: A2's box the gnat to the start of B2.
  const blk = await p.locator('.fblk[data-part="1"][data-index="4"]').boundingBox(), b2 = await p.locator('.ptrack[data-part="3"]').boundingBox();
  await p.mouse.move(blk.x + 10, blk.y + 10); await p.mouse.down(); await p.mouse.move(b2.x + 3, b2.y + 20, { steps: 10 }); await p.mouse.up();
  const text = await p.evaluate(() => $('danceText').value);
  check(/B2\n\(4\) Neighbor box the gnat/.test(text), 'dragging a figure moves it to the start of another part');
  await p.keyboard.press('Control+z');

  // Builder: robins allemande left once and a half, added to A2.
  await p.click('.chip[data-label="Allemande"]');
  await p.evaluate(() => { const f = drawPuzzled; window.puzzledOn = new Set(); drawPuzzled = (g, ...a) => { puzzledOn.add(g.canvas.id); return f(g, ...a); }; });
  await p.waitForTimeout(600);
  check(await p.evaluate(() => [...puzzledOn].every(id => id === 'floor')), 'confused-dancer bubbles are only drawn on the main floor, not in move previews');
  await p.selectOption('#bWho', 'robins'); await p.click('.seg button[data-side="L"]'); await p.selectOption('#bAmt', '1.5');
  check((await p.locator('#bLine').innerText()) === '(8) Robins allemande left 1 & 1/2', 'the builder previews the line with its modifiers');
  await p.selectOption('#bPart', '1'); await p.click('#bAdd');
  check((await lines('^\\(8\\) robins allemande left 1 & 1/2')).length === 1, 'Add puts the set-up move into the chosen part');

  // Changing a placed figure: the B2 circle keeps 3 places and switches to circle right.
  await p.click('.fblk[data-part="3"][data-index="0"]');
  check((await p.locator('#bAmt').inputValue()) === '0.75', 'a placed circle left 3/4 reads back as 3 places');
  await p.click('.seg button[data-side="R"]');
  check((await lines('^\\(6\\) circle right 3/4')).length === 1, 'switching the side rewrites it as circle right 3/4');

  // A move not animated yet keeps its modifiers.
  // A move being set up takes the beats its distance needs, unless they were changed by hand.
  { const beats = () => p.locator('#bBeats').inputValue(), got = [];
    await p.click('.chip:has-text("Allemande")'); for (const a of ['0.5', '1', '1.5', '0.75']) { await p.selectOption('#bAmt', a); got.push(await beats()); }
    await p.click('#bMore'); await p.selectOption('#bAmt', '1.5'); got.push(await beats());
    check(got.join() === '4,6,8,4,5', `the beats follow how far a new move goes, until they're changed by hand (${got.join(', ')})`); }
  await p.click('.chip:has-text("Do-si-do")'); await p.selectOption('#bAmt', '1.5'); await p.click('#bMore'); await p.click('#bMore');
  await p.selectOption('#bPart', '2'); await p.click('#bAdd');
  check((await lines('do-si-do'))[0] === '(10) Neighbor do-si-do 1 & 1/2', 'a do-si-do 1½ for 10 beats is added');
  check((await p.locator('#bAmt').inputValue()) === '1.5', 'and reads back as once and a half');
  // Beats: − and + go one beat at a time (from 1 too), and the number can be typed.
  await p.fill('#poolSearch', 'long wave in'); await p.waitForTimeout(150); await p.click('.chip:has-text("Long wave in the middle")');
  for (let i = 0; i < 4; i++) await p.click('#bLess');
  await p.click('#bMore'); await p.click('#bMore');
  check((await p.locator('#bBeats').inputValue()) === '3', 'beats go down to 1 and back up one at a time');
  await p.fill('#bBeats', '7'); await p.press('#bBeats', 'Enter');
  check((await p.locator('#bBeats').inputValue()) === '7', 'beats can be typed');
  await p.fill('#poolSearch', ''); await p.waitForTimeout(150);
  // And on a move already in the dance: the do-si-do just added, now 10 beats.
  const dsd = await p.evaluate(() => state.doc.parts[2].calls.length - 1);
  await p.click(`.fblk[data-part="2"][data-index="${dsd}"]`); await p.click('#bLess');
  check((await lines('do-si-do 1 & 1/2'))[0].startsWith('(9)'), 'a placed move\'s beats go down by one');
  await p.fill('#bBeats', '12'); await p.press('#bBeats', 'Enter');
  check((await lines('do-si-do 1 & 1/2'))[0].startsWith('(12)'), 'and can be typed');
  await p.fill('#bBeats', '10'); await p.press('#bBeats', 'Enter'); await p.click('#bDone');

  // Adjust: who, which way, and how far.
  await p.fill('#poolSearch', 'adjust'); await p.waitForTimeout(150); await p.click('.chip:has-text("Adjust")');
  await p.click('.seg button[data-who="larks"]'); await p.click('.seg button[data-go="L"]'); await p.selectOption('#bAmt', '1');
  await p.selectOption('#bPart', '2'); await p.click('#bAdd');
  check((await lines('adjust'))[0] === '(2) Larks adjust a step to the left', 'Adjust: larks a step to the left is added');
  const adj = await p.evaluate(() => state.doc.parts[2].calls.findIndex(k => k.fig === 'adjust'));
  await p.click(`.fblk[data-part="2"][data-index="${adj}"]`);
  check(await p.locator('.seg button[data-go="L"]').getAttribute('aria-pressed') === 'true' && (await p.locator('#bAmt').inputValue()) === '1', 'and reads back as left, a step');
  await p.click('.seg button[data-who="all"]'); await p.click('.seg button[data-go="F"]'); await p.selectOption('#bAmt', '0.5');
  check((await lines('adjust'))[0] === '(2) Everyone adjust a little forward', 'and can be changed to everyone, a little forward');
  await p.click('#bRemove'); await p.fill('#poolSearch', ''); await p.waitForTimeout(150);
  // Shift by one role: "Larks shift left".
  await p.fill('#poolSearch', 'shift'); await p.waitForTimeout(150); await p.click('.chip[data-label="Shift"]');
  await p.click('.seg button[data-who="larks"]'); await p.selectOption('#bPart', '2'); await p.click('#bAdd');
  check((await lines('shift'))[0] === '(4) Larks shift left', 'Shift: the larks alone shift left');
  const sh = await p.evaluate(() => state.doc.parts[2].calls.findIndex(k => k.fig === 'shift'));
  await p.click(`.fblk[data-part="2"][data-index="${sh}"]`); await p.click('#bRemove'); await p.fill('#poolSearch', ''); await p.waitForTimeout(150);

  // Who › Other (Nicole): every choice has a name, and Custom… takes the caller's own words ("Same-role N2"), kept
  // when the move is opened again.
  await p.fill('#poolSearch', 'pull by'); await p.waitForTimeout(150); await p.click('.chip[data-label="Pull by"]');
  const whoOpts = await p.locator('#bWho option').allTextContents();
  check(!whoOpts.some(o => /undefined/.test(o)) && whoOpts.includes('Shadows') && whoOpts[whoOpts.length - 1] === 'Custom…', `Pull by: Who › Other has no "undefined", has Shadows, and ends with Custom… (${whoOpts.join(', ')})`);
  await p.selectOption('#bWho', 'custom'); await p.waitForTimeout(100);
  await p.fill('#bWhoText', 'Larks with N2, robins with N3'); await p.press('#bWhoText', 'Tab'); await p.click('.seg button[data-side="R"]');
  check(/^\(\d+\) Larks with N2, robins with N3 pull by right$/.test(await p.locator('#bLine').innerText()), `Custom… writes the caller's own words for who (${await p.locator('#bLine').innerText()})`);
  await p.selectOption('#bPart', '2'); await p.click('#bAdd');
  const pb = await p.evaluate(() => state.doc.parts[2].calls.findIndex(k => /larks with n2/i.test(k.text)));
  await p.click(`.fblk[data-part="2"][data-index="${pb}"]`);
  check(await p.locator('#bWho').inputValue() === 'custom' && await p.locator('#bWhoText').inputValue() === 'Larks with N2, robins with N3', 'a placed move with a custom who opens with Custom… and its words');
  await p.click('#bRemove'); await p.fill('#poolSearch', ''); await p.waitForTimeout(150);

  // Who › Other in groups (Nicole): numbered neighbors (N2, N3), same-role neighbors (SRN, SRN2, SRN3), Lark 2 and
  // Robin 2, "Ones" plainly the 1s, and no 3s outside a triple minor. A placed "Same-role N2" reads back as that choice.
  await p.fill('#poolSearch', 'pull by'); await p.waitForTimeout(150); await p.click('.chip[data-label="Pull by"]');
  const groups = await p.locator('#bWho optgroup').evaluateAll(gs => gs.map(g => g.label)), opts2 = await p.locator('#bWho option').allTextContents();
  check(['Neighbors by number', 'Same role', 'One role', 'Couples'].every(g => groups.includes(g)) && ['Neighbor 3 (N3)', 'Same-role N3 (SRN3)', 'Ones (1s, the actives)'].every(o => opts2.includes(o))
    && opts2.some(o => /^Lark 2 \(larks with their N2 lark\)$/.test(o)) && !opts2.some(o => /^Threes/.test(o)), `Who › Other: grouped, with N2/N3, SRN, Lark 2, and the 1s named plainly (${opts2.join(', ')})`);
  await p.selectOption('#bWho', 'srn2'); await p.waitForTimeout(100);
  check(/^\(\d+\) Same-role N2 pull by/.test(await p.locator('#bLine').innerText()), `Same-role N2 writes "Same-role N2" (${await p.locator('#bLine').innerText()})`);
  await p.selectOption('#bPart', '2'); await p.click('#bAdd');
  const sr = await p.evaluate(() => state.doc.parts[2].calls.findIndex(k => /same-role n2/i.test(k.text)));
  await p.click(`.fblk[data-part="2"][data-index="${sr}"]`);
  check(await p.locator('#bWho').inputValue() === 'srn2', 'a placed "Same-role N2" move opens with Same-role N2 chosen');
  await p.click('#bRemove'); await p.fill('#poolSearch', ''); await p.waitForTimeout(150);

  // Replacing a move (Nicole): a move set up beforehand is kept while you tap one in the dance, which it replaces,
  // settings and all; removing the old one instead brings the set-up move back. And any move can be changed into another.
  await p.click('.chip[data-label="Allemande"]');
  await p.selectOption('#bWho', 'robins'); await p.click('.seg button[data-side="L"]'); await p.selectOption('#bAmt', '1.5');
  const old0 = await p.evaluate(() => state.doc.parts[3].calls[0].text);
  await p.click('.fblk[data-part="3"][data-index="0"]');
  check(await p.isVisible('#bReplace') && /Robins allemande left 1 & 1\/2/.test(await p.textContent('.bheld')), 'tapping a move in the dance with a move set up offers to replace it with that move');
  await p.click('#bReplace'); await p.waitForTimeout(100);
  const rep0 = await p.evaluate(() => state.doc.parts[3].calls[0]);
  check(rep0.text === 'Robins allemande left 1 & 1/2' && rep0.beats === 8, `Replace puts the set-up move, with its settings, in the old move's place (${rep0.text}, ${rep0.beats})`);
  await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(100);
  check(await p.evaluate(() => state.doc.parts[3].calls[0].text) === old0, 'and Undo puts the old move back');
  await p.click('.chip[data-label="Allemande"]'); await p.selectOption('#bWho', 'robins');
  await p.click('.fblk[data-part="3"][data-index="0"]'); await p.click('#bRemove'); await p.waitForTimeout(100);
  check(await p.isVisible('#bAdd') && /^\(6\) Robins allemande right/.test(await p.locator('#bLine').innerText()), `removing a move instead brings back the move being set up (${await p.locator('#bLine').innerText()})`);
  await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(100);
  const beats0 = await p.evaluate(() => state.doc.parts[3].calls[0].beats);
  await p.click('.fblk[data-part="3"][data-index="0"]');
  const starIx = await p.evaluate(() => String(POOL.findIndex(d => d.label === 'Star')));
  await p.selectOption('#bChange', starIx); await p.waitForTimeout(100);
  const ch = await p.evaluate(() => state.doc.parts[3].calls[0]);
  check(/^Star /.test(ch.text) && ch.beats === beats0, `Change to: a move in the dance becomes another, keeping its beats (${ch.text}, ${ch.beats})`);
  await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(100);
  check(await p.evaluate(() => state.doc.parts[3].calls[0].text) === old0, 'and Undo changes it back');
  await p.fill('#poolSearch', ''); await p.waitForTimeout(150);

  // Facing star: who walks forward, which way it turns, how many places (Ryan).
  await p.fill('#poolSearch', 'facing'); await p.waitForTimeout(150); await p.click('.chip[data-label="Facing star"]');
  check(/Walks forward/.test(await p.textContent('.bgrid')), 'Facing star: the card asks who walks forward');
  await p.click('.seg button[data-who="robins"]'); await p.click('.seg button[data-side="L"]'); await p.selectOption('#bPart', '2'); await p.click('#bAdd');
  check((await lines('facing star'))[0] === '(6) Facing star counterclockwise 3 places, robins walk forward', `Facing star: robins forward, counter-clockwise, is added (${(await lines('facing star'))[0]})`);
  const fst = await p.evaluate(() => state.doc.parts[2].calls.findIndex(k => k.fig === 'facingStar'));
  await p.click(`.fblk[data-part="2"][data-index="${fst}"]`);
  check(await p.locator('.seg button[data-who="robins"]').getAttribute('aria-pressed') === 'true' && await p.locator('.seg button[data-side="L"]').getAttribute('aria-pressed') === 'true', 'and reads back as robins forward, counter-clockwise');
  await p.click('#bRemove'); await p.fill('#poolSearch', ''); await p.waitForTimeout(150);

  // Dragging a set-up move in by the builder's handle.
  await p.click('.chip:has-text("Pull by")'); await p.click('.seg button[data-side="L"]');
  const h = await p.locator('#bDrag').boundingBox(), a1 = await p.locator('.ptrack[data-part="0"]').boundingBox();
  await p.mouse.move(h.x + 10, h.y + 8); await p.mouse.down(); await p.mouse.move(a1.x + a1.width - 4, a1.y + 20, { steps: 12 }); await p.mouse.up();
  check((await lines('^\\(4\\) partner pull by left')).length === 1, 'a set-up pull by left can be dragged into a part');

  // New dance: four empty parts; playing an empty dance does nothing; a first move can be built.
  // (111, changed and not in the card box: New dance asks first. Keep editing stays; Don't save goes ahead.)
  const title0 = await p.locator('#danceTitle').innerText();
  await p.click('#newDance'); await p.waitForTimeout(150);
  check(await p.isVisible('#leaveDialog') && /changes that aren't in your card box/.test(await p.textContent('#leaveText')), 'leaving a changed dance that isn\'t in the card box asks first');
  await p.click('#leaveCancel'); await p.waitForTimeout(100);
  check(!(await p.isVisible('#leaveDialog')) && (await p.locator('#danceTitle').innerText()) === title0, 'Keep editing stays on the dance');
  await p.click('#newDance'); await p.waitForTimeout(100); await p.click('#leaveDrop'); await p.waitForTimeout(150);
  check((await p.locator('#danceTitle').innerText()) === 'New dance', "Don't save goes ahead");
  // (From here the tests change dances freely; the question is checked again with the card box below.)
  const askFirst = on => p.evaluate(on => { if (!window.realLeaving) window.realLeaving = leaving; window.leaving = on ? window.realLeaving : () => Promise.resolve(true); }, on);
  await askFirst(false);
  await p.click('#play'); await p.waitForTimeout(400); await p.click('#play');
  check((await p.locator('.fblk').count()) === 0 && (await p.locator('#danceTitle').innerText()) === 'New dance', 'New dance starts four empty parts');
  await p.click('.chip:has-text("Circle")'); await p.selectOption('#bAmt', '0.75'); await p.selectOption('#bPart', '0'); await p.click('#bAdd');
  check(/A1\n\(6\) Circle left 3\/4/.test(await p.evaluate(() => $('danceText').value)), 'a first move can be added to the new dance');

  // Move explorer: opens from the builder, closes with Escape, and works for every move.
  await p.click('.chip:has-text("Robins chain")'); await p.waitForTimeout(200);
  check(await p.locator('#bPrev').isVisible(), 'the builder shows a live preview of the move');
  await p.click('#bExplore'); await p.waitForTimeout(400);
  check(await p.evaluate(() => $('explorer').open && /Robins pull by right/.test($('exDesc').textContent)), 'Explore opens the move with its description');
  await p.keyboard.press('Escape');
  check(!(await p.evaluate(() => $('explorer').open)), 'Escape closes the explorer');
  const opened = await p.evaluate(() => POOL.filter(d => { openExplorer(d, { ...d.d }, d.beats || 4); const ok = $('explorer').open; $('explorer').close(); return ok; }).length);
  const total = await p.evaluate(() => POOL.length);
  check((await p.evaluate(() => POOL.filter(d => !DESCRIPTIONS[d.label]).map(d => d.label))).length === 0, 'every move has a description');
  // Zig zag and promenade around the set: each choice reads back as the same choice, and a dance's own line keeps its ending.
  const kept = await p.evaluate(() => {
    const bad = [];
    for (const label of ['Zig zag', 'Promenade around the set']) {
      const def = POOL.find(d => d.label === label);
      for (const side of ['L', 'R']) for (const who of def.who || [undefined]) for (const amt of def.amount ? [0.25, 0.5, 1] : [undefined]) for (const meet of 'meet' in def.d ? [true, false] : [undefined]) {
        const m = { ...def.d, side, ...(who && { who }), ...(amt && { amt }), ...(meet !== undefined && { meet }) }, k = newCall(def, m), back = readMods(def, k);
        if (moveOf(k) !== def || Object.keys(m).some(q => back[q] !== m[q])) bad.push(`${k.text}: ${JSON.stringify(back)}`);
      }
    }
    return bad;
  });
  check(!kept.length, `zig zag and promenade around the set read back as chosen${kept.length ? ': ' + kept.join('; ') : ''}`);
  check(opened === total, `every move opens in the explorer (${opened} of ${total})`);

  // Collisions: every move in the list, with each choice of who and side, as its preview plays it and again on a
  // fuller floor (three hands-fours, so neighbouring groups can get in each other's way). Nobody should pass
  // closer than 0.38 m (where the dots would overlap).
  const bumps = await p.evaluate(() => {
    const out = [], close = (c, t0, t1) => { let m = Infinity, who = '';
      for (let t = t0; t <= t1 + 1e-9; t += 0.05) { const ps = c.dancers.map(d => Contra.poseAt(c, d.id, t));
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y); if (d < m) { m = d; who = `${c.dancers[i].role} ${c.dancers[i].num}, ${c.dancers[j].role} ${c.dancers[j].num} at beat ${(t - t0).toFixed(1)}`; } } }
      return { m, who }; };
    let n = 0;
    for (const def of POOL.filter(d => d.fig)) {
      const variants = [{ ...def.d }];
      for (const w of def.who || []) if (w !== def.d.who) variants.push({ ...def.d, who: w });
      if (def.side && def.d.side) variants.push({ ...def.d, side: def.d.side === 'L' ? 'R' : 'L' });
      for (const m of variants) for (const sets of [1, 3]) {
        const { text } = previewText(def, m, def.beats || 4), c = Contra.compile(Contra.parseDance(text), { lines: 1, sets: def.square === 'Grid Square' ? 2 : sets, passes: 1, loop: false });
        const k = c.calls[c.calls.length - 1], r = close(c, k.t0, k.t1); n++;
        if (r.m < 0.38) out.push(`${text.split('\n').pop()} [${sets} hands-four${sets > 1 ? 's' : ''}]: ${r.m.toFixed(2)} m (${r.who})`);
      }
    }
    return { out, n };
  });
  check(bumps.out.length === 0, `no move has dancers bumping into each other (${bumps.n} versions checked)${bumps.out.length ? '\n      ' + bumps.out.join('\n      ') : ''}`);

  // Move list: the most common moves first; search by name, by the other role names, or an older name.
  check(await p.locator('.pgroup.common .chip').count() >= 15, 'the most common moves are shown first');
  // Pictures of moves (docs/ICONS.md): every move has one, with words; everyday moves all look different; left and right are different.
  const signs = await p.evaluate(() => { const def = l => POOL.find(d => d.label === l), svg = (d, m) => signOf(d, m).svg, moves = POOL.filter(d => d.fig), al = def('Allemande');
    return { n: moves.length, none: moves.filter(d => !SIGNS[d.label]).map(d => d.label), bad: moves.filter(d => /NaN|Infinity|undefined/.test(svg(d)) || !signOf(d).words).map(d => d.label),
      same: COMMON.length - new Set(COMMON.map(l => svg(def(l)))).size, sides: svg(al, { ...al.d, side: 'L' }) !== svg(al, { ...al.d, side: 'R' }) }; });
  check(!signs.none.length && !signs.bad.length, `every move has a picture and its words (${signs.n})${signs.none.concat(signs.bad).map(x => '\n      ' + x).join('')}`);
  check(signs.same === 0 && signs.sides, 'each everyday move has its own picture, and left and right are different');
  // Nothing touches a dancer, in any picture set up any way: not an arrow, not a joined hand, not another dancer. All of it is on the board.
  const tight = await p.evaluate(() => { const out = [];
    for (const d of POOL.filter(q => q.fig)) for (const side of d.side ? ['L', 'R'] : [null]) { const g = signOf(d, { ...d.d, ...(side ? { side } : {}) }), name = `${d.label} ${side || ''}`.trim();
      if (g.gap < 2.5) out.push(`${name}: an arrow or a hand is ${g.gap.toFixed(1)} from a dancer`);
      if (g.box[0] < -4 || g.box[1] < -4 || g.box[2] > 104 || g.box[3] > 104) out.push(`${name}: off the edge`);
      g.dancers.forEach((a, i) => g.dancers.forEach((b, j) => { if (i !== j) for (let k = 0; k < 24; k++) { const t = k * Math.PI / 12; if (g.edge(a, [b.x + 11 * b.s * Math.cos(t), b.y + 11 * b.s * Math.sin(t)]) < 1.5) { out.push(`${name}: two dancers touch`); break; } } })); }
    return [...new Set(out)]; });
  check(!tight.length, `nothing touches a dancer in any picture${tight.map(x => '\n      ' + x).join('')}`);
  // The pictures are drawn by hand, so each arrow is compared with how the simulator dances the move: it goes the same way
  // round, and ends up in the same direction. (Moves danced by one pair may be drawn turned by a quarter.)
  // An arrow in a role's color is compared with dancers of that role.
  const wrong = await p.evaluate(() => {
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), out = []; let n = 0;
    const turned = pts => pts.reduce((w, q, i) => (i ? w + wrap(Math.atan2(q[1], q[0]) - Math.atan2(pts[i - 1][1], pts[i - 1][0])) : 0), 0) / (2 * Math.PI);
    for (const d of POOL.filter(q => q.fig)) for (const side of d.side ? ['L', 'R'] : [null]) {
      const m = { ...d.d, ...(side ? { side } : {}) }, c = Contra.compile(Contra.parseDance(previewText(d, m, usualFor(d, m)).text), { lines: 1, sets: d.square === 'Grid Square' ? 2 : 1, passes: 1, loop: false });
      const src = c.calls[c.calls.length - 1].src, ks = c.calls.filter(k => k.pass === 0 && k.src === src), main = ks.slice().sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0))[0], t0 = ks[0].t0, t1 = ks[ks.length - 1].t1;
      const waiting = new Set((c.passes[0].outs || []).flatMap(o => c.dancers.filter(q => q.couple === (o.id || o)).map(q => q.id))), groups = main.together || [];
      const ids = (groups.find(g => g.length > 1 && g.every(id => !waiting.has(id))) || groups[0] || c.dancers.slice(0, 4).map(q => q.id)).slice(0, 8), N = 100;
      const ways = ids.map(id => Array.from({ length: N + 1 }, (_, j) => { const q = Contra.planAt(c, id, Math.min(t1 - 1e-4, t0 + (t1 - t0) * j / N)); return [q.x, -q.y]; }));
      const mid = j => [0, 1].map(i => ways.reduce((s, w) => s + w[j][i], 0) / ways.length);
      const danced = ways.map((w, i) => ({ role: c.dancers.find(q => q.id === ids[i]).role[0], dx: w[N][0] - w[0][0], dy: w[N][1] - w[0][1], w: turned(w.map((q, j) => { const o = mid(j); return [q[0] - o[0], q[1] - o[1]]; })) }));
      signOf(d, m).paths.forEach((P, i) => { n++;
        const w = turned(P.map(q => [q[0] - 50, q[1] - 50])), way = Math.atan2(P[P.length - 1][1] - P[0][1], P[P.length - 1][0] - P[0][0]);
        if (!danced.filter(e => P.who === 'n' || e.role === P.who).some(e => { const both = Math.abs(e.w) > 0.15 && Math.abs(w) > 0.1; if (both && Math.sign(e.w) !== Math.sign(w)) return false; if (both && Math.abs(e.w) > 0.45 && Math.abs(w) > 0.2) return true;
          return Math.hypot(e.dx, e.dy) <= 0.4 || [0, 1, 2, 3].some(r => (r === 0 || d.cat <= 3) && Math.abs(wrap(way + r * Math.PI / 2 - Math.atan2(e.dy, e.dx))) < 0.8); })) out.push(`${d.label} ${side || ''}`.trim()); });
    }
    return { n, out }; });
  // (A hey by the left shoulder: the picture is right and the simulator isn't yet. See docs/NOT-YET.md.)
  const amiss = wrong.out.filter(x => x !== 'Hey for four L');
  check(wrong.n > 150 && !amiss.length, `every arrow goes the way its dancers go (${wrong.n} arrows)${amiss.map(x => '\n      ' + x).join('')}`);
  check(await p.locator('.pgroup.common .chip .sign').count() >= 15 && await p.locator('.pgroup.common .chip .cname').first().isVisible() && /spin/.test(await p.locator('.pgroup.common .chip').first().getAttribute('title')), 'the move list shows each picture with its name');
  // Words on the blocks: the move large, the rest small, and nothing left out.
  const said = await p.evaluate(() => ['Robins allemande left 1 & 1/2', 'Circle left 3/4', 'Partner balance (RH)', 'In long lines, go forward and back', 'Neighbor swing'].map(t => { const k = Contra.parseDance('Improper\nA1\n(8) ' + t).parts[0].calls[0], w = wordsOf(k, moveOf(k)); return w.name + ' | ' + w.more; }));
  check(said.join('; ') === 'Robins allemande left | 1½ times round; Circle left | ¾ round; Partner balance | Right hands; In long lines | Go forward and back; Neighbor swing | ' && await p.evaluate(() => [...document.querySelectorAll('#rows .fblk')].every(b => b.querySelector('.sign') && b.querySelector('.name').textContent && b.title)), `blocks show a picture, the move's name, and the details under it (${said.join('; ')})`);
  // The rows, on three sizes of screen: every row as tall as the rest, every beat as wide as the rest (and in line with the ruler), one size
  // of picture, one size of lettering, and every name whole.
  { const size = p.viewportSize(), was = await p.evaluate(() => { const t = Contra.serialize(state.doc); loadDance('Improper\nA1\n(2) Partner pull by right\n(2) Larks pull by left\n(2) Neighbor pull by right\n(2) Robins pull by left\n(2) Pass through\n(2) Slide left\n(4) Neighbor box the gnat\nA2\n(4) Partner balance (RH)\n(8) Robins chain\n(4) Circle left 1/2\nB1\n(8) In long lines, go forward and back\n(8) Robins allemande left 1 & 1/2\nB2\n(8) Half hey, robins pass right\n(6) Neighbor do-si-do\n(1) Clap\n(1) Clap'); return t; });
    for (const [w, h] of [[1280, 800], [1600, 1000], [390, 844], [360, 740]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
      const odd = await p.evaluate(() => { const out = [], box = e => e.getBoundingClientRect(), all = q => [...document.querySelectorAll('#rows ' + q)], one = (what, list) => { if (Math.max(...list) - Math.min(...list) > 0.6) out.push(`${what}: ${[...new Set(list.map(v => v.toFixed(1)))].join(', ')}`); };
        one('row heights', all('.ptrack').map(e => box(e).height)); one('a beat', all('.fblk').map(b => (box(b).width + 2) / state.doc.parts[+b.dataset.part].calls[+b.dataset.index].beats));
        one('left edges', [box($('ruler')).left, ...all('.ptrack').map(e => box(e).left)]); one('right edges', [box($('ruler')).right, ...all('.ptrack').map(e => box(e).right)]);
        one('pictures', all('.fblk').filter(b => box(b.querySelector('.pic')).width > 0 && b.offsetWidth > 35).map(b => box(b.querySelector('.pic')).width)); one('lettering', all('.name').map(e => parseFloat(getComputedStyle(e).fontSize)));
        for (const e of all('.name')) { if (e.clientWidth && (e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight + 1)) out.push(`cut short: ${e.textContent}`); const b = box(e.closest('.fblk')), q = box(e.parentNode); if (q.bottom > b.bottom || q.right > b.right + 0.5) out.push(`spills out: ${e.textContent}`); }
        if ($('rows').classList.contains('tight')) out.push('the names had to be broken'); if (out.length) out.push(`(lettering ${$('rows').style.getPropertyValue('--fs')}; ${[...document.fonts].filter(f => f.status === 'loaded').length} of the page's fonts arrived)`); return out; });
      check(!odd.length, `${w} wide: rows, beats, pictures and lettering are all one size, and every name fits${odd.map(x => '\n      ' + x).join('')}`); }
    await p.setViewportSize(size); await p.evaluate(t => loadDance(t), was); await p.waitForTimeout(150); }
  // Two settings: the soft colour behind each move, and colours at all. Both on until turned off, and remembered.
  { const look = () => p.evaluate(() => { const b = document.querySelector('#rows .fblk'), css = e => getComputedStyle(e), fills = [...document.querySelectorAll('#rows .sign :is(circle, rect:not(.hd))')].map(e => css(e).fill), grad = css(b).backgroundImage.match(/(?:color|rgb)\([^)]*\)/g) || [];
      return { on: [$('washMoves').checked, $('colorMoves').checked].join(), wash: new Set(grad).size > 1, colors: new Set(fills).size, edge: css(b).borderBottomColor }; });
    const flip = id => p.evaluate(k => $(k).click(), id), a = await look(); await flip('washMoves'); const b = await look(); await flip('colorMoves'); const m = await look();
    const kept = await p.evaluate(() => [recall('contra.set.washMoves'), recall('contra.set.colorMoves')].join()); await flip('washMoves'); await flip('colorMoves'); const z = await look();
    check(a.on === 'true,true' && a.wash && a.colors >= 2 && !b.wash && b.colors >= 2 && b.edge === a.edge && m.colors === 1 && m.edge !== a.edge && kept === 'off,off' && JSON.stringify(z) === JSON.stringify(a), `the soft colour and the colours of moves can each be turned off (${JSON.stringify([a, b, m])})`); }
  // A part with beats left has a space to tap: the next move is added there.
  const slot = await p.evaluate(() => { const was = Contra.serialize(state.doc), dance = 'Improper\nA1\n(8) Neighbors do-si-do\nB1\n(16) Partner balance and swing'; loadDance(dance); const el = document.querySelector('#rows .slot'); el && el.click(); const into = state.addTo, on = !!document.querySelector('#rows .slot.on'); loadDance(was); state.addTo = null; return { n: !!el, into, on }; }).catch(e => ({ err: e.message }));
  check(slot.n && slot.into === 0 && slot.on, `a part with room has a space to tap for the next move${slot.err ? ' ' + slot.err : ''}`);
  const found = async q => { await p.fill('#poolSearch', q); await p.waitForTimeout(50); return p.locator('#pool .chip').allTextContents(); };
  const chain = await found('chain');
  check(chain.length >= 3 && chain.every(x => /chain/i.test(x)), `searching "chain" shows only chains (${chain.length})`);
  check((await found('gypsy')).some(x => /shoulder round/i.test(x)), 'searching "gypsy" finds the shoulder round');
  check((await found('ladies chain')).some(x => /robins chain/i.test(x)), 'searching "ladies chain" finds the robins chain');
  check((await found('zzz')).length === 0 && await p.locator('#pool .hint').isVisible(), 'a search with no matches says so');
  await p.fill('#poolSearch', ''); await p.waitForTimeout(50);
  check(/problems?/.test(await p.locator('#checksOpen').textContent()) && /passed/.test(await p.locator('#checksOpen').textContent()), 'the Checks counts are labelled');

  // Dances panel: the examples are the test dances in dances/; save and load your own; next end effect.
  const fs = require('fs'), files = ['square', 'grid-square', 'circle-mixer', 'triplet', 'tempest'].map(n => fs.readFileSync(path.join(__dirname, '..', 'dances', `${n}-test.txt`), 'utf8').trimEnd());
  check(await p.evaluate(f => EXAMPLES.slice(8).every((t, i) => t === f[i]), files), 'the example dances match the test dances in dances/');
  check(await p.evaluate(f => f.every((x, i) => EXAMPLES[i] === x), ['111', '3-33-33', 'butter', 'gayes-groove', 'dance-well-and-prosper', 'penguin-pam', 'contra-quad', 'four-places-test'].map(n => fs.readFileSync(path.join(__dirname, '..', 'dances', `${n}.txt`), 'utf8').trimEnd())), 'the featured dances start with 111 (the default), 3, 33-33, Butter and Gaye\'s Groove, then the dances that go two, four and five places');
  // 40 Years of Penguin Pam: six rows, a quintuple progression, as pasted from ContraDB with no progression given.
  await p.evaluate(() => { loadDance('40 Years\nby: A Tester\n\nformation: Becket\n\n' + EXAMPLES[5].split('\n').slice(8).join('\n')); setMode('edit', false); }); await p.waitForTimeout(200);
  check(await p.evaluate(() => state.c.progression.expected === 5 && $('progression').value === '5' && /quintuple progression/.test($('setupSum').textContent) && state.doc.parts.map(q => q.name).join() === 'A1,A2,B1,B2,C1,C2'), 'a quintuple progression is counted from the dancing, named in the editor, and its six parts keep their order');
  await p.click('#dancesBtn'); await p.click('#dtFeatured'); await p.click('#exampleList .icard:has-text("Simple Square")'); await p.waitForTimeout(150);
  check(await p.evaluate(() => state.c.kind === 'square' && !$('cardBox').open), '♫ Dances opens the dances; a featured dance (an index card) loads from there');
  check((await p.textContent('#starSave')) === '☆', 'a featured dance isn\'t in the card box: ☆');
  await p.click('#starSave'); await p.waitForTimeout(300);
  check(/Added “Simple Square.*” to your card box/.test(await p.textContent('#saveNote')) && (await p.textContent('#starSave')) === '★', '☆ by the name adds the dance to the card box, and turns to ★');

  // Check many dances: load files (one holding two dances), list problems first, step through them with ‹ ›.
  const tmp = require('os').tmpdir(), broken = 'Broken Reel\nA1\n(8) Frobnicate the robins\n(8) Neighbors swing';
  fs.writeFileSync(path.join(tmp, 'two.txt'), `${files[0]}\n\n=====\n\n${broken}`);
  fs.writeFileSync(path.join(tmp, 'one.txt'), fs.readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8').replace(/^.*/, 'Second Broken\nA1\n(8) Wibble\n\n=====\n\n$&'));
  await viaMenu(p, 'settingsOpen'); await p.click('.sgroup[data-k="advanced"] summary'); await p.click('#bulkOpen');
  check(await p.isVisible('#dances') && !(await p.isVisible('#settings')), 'Settings › Check many dances… opens its panel');
  await p.setInputFiles('#bulkFile', [path.join(tmp, 'two.txt'), path.join(tmp, 'one.txt')]);
  await p.waitForFunction(() => bulk.items.length === 4 && !bulk.queue.length);
  check(await p.locator('#bulkList .dlist').count() === 2 && /Can't read: Frobnicate/.test(await p.locator('#bulkList .why').first().textContent()), 'loaded files are checked, and the list shows only the problem dances, saying what is wrong');
  await p.selectOption('#bulkKind', 'all');
  check(await p.locator('#bulkList .dlist').count() === 4 && /4 dances checked, 2 with no problems/.test(await p.textContent('#bulkNote')), 'All dances lists every one, with a count');
  await p.selectOption('#bulkKind', 'problems');
  await p.click('#bulkList .dlist >> nth=0'); await p.waitForTimeout(150);
  check(await p.evaluate(() => !$('dances').open && /Frobnicate/.test($('danceText').value) && !$('bulkStep').hidden && $('bulkPos').textContent === '1 of 2'), 'clicking one opens it, with ‹ 1 of 2 › at the top');
  await p.click('#bulkNext'); await p.waitForTimeout(150);
  check(await p.evaluate(() => /Wibble/.test($('danceText').value) && $('bulkPos').textContent === '2 of 2' && $('bulkNext').disabled), '› goes to the next problem dance');
  await p.click('#nowBtn'); await p.click('#dtFeatured'); await p.click('#exampleList .icard >> nth=0'); await p.waitForTimeout(100);
  check(await p.evaluate(() => $('bulkStep').hidden), 'opening a dance from elsewhere hides ‹ ›');
  await viaMenu(p, 'settingsOpen'); await p.click('#bulkOpen'); await p.click('#bulkClear');
  check(await p.locator('#bulkList .dlist').count() === 0 && await p.locator('#bulkBar').isHidden(), 'Clear empties the list');
  await p.click('#dancesClose');

  // Journey chart: the timeline's second view; clicking a couple's line follows them and goes to that moment.
  // The editor and the card box (Ryan): no "Load 111"; a line says whether the dance is on a card and saved there.
  check(await p.locator('#reset2, #reset').count() === 0 && !/Load “111”/.test(await p.textContent('.dancecard')), 'the editor has no "Load 111" button');
  await p.evaluate(() => { loadDance(EXAMPLES[0]); setMode('edit', false); }); await p.click('#tabEditor'); await p.waitForTimeout(200);
  check(/Not in your card box/.test(await p.textContent('#edCardText')) && (await p.textContent('#edSave')) === 'Save to my card box' && await p.isHidden('#edCopy'),
    'a featured dance in the editor: "Not in your card box yet", with Save to my card box');
  await p.click('#edSave'); await p.waitForTimeout(300);
  check(/On its card/.test(await p.textContent('#edCardText')) && await p.isDisabled('#edSave') && (await p.textContent('#starSave')) === '★', 'Save to my card box puts it on a card: saved, and ★ by its name');
  // Saving as you edit (on unless turned off in Settings): a moment after a change, it's on the card.
  await askFirst(true);
  const cid = await p.evaluate(() => state.cardId), onCard = re => p.evaluate(([id, re]) => new RegExp(re).test(cardBox.cardOf(id).text), [cid, re]);
  const cardH = await p.evaluate(() => $('edCard').getBoundingClientRect().height);
  await p.evaluate(() => { state.doc.parts[0].calls[0].beats = 7; commit(true); }); await p.waitForTimeout(150);
  const cardH2 = await p.evaluate(() => $('edCard').getBoundingClientRect().height);
  check(/saved as you edit\.$/.test(await p.textContent('#edCardText')) && (await p.textContent('#edSave')) === 'Saving…' && cardH2 === cardH,
    `saving as you edit: just after a change the button says Saving…, and the card line keeps its words and height (${cardH} → ${cardH2} px)`);
  await p.waitForTimeout(1600);
  check(await onCard('\\(7\\)') && /saved as you edit\.$/.test(await p.textContent('#edCardText')) && await p.isDisabled('#edSave'), 'a moment later the change is on its card');
  // Turned off, changes wait for Save, and leaving the dance asks first: Save changes saves them on the card.
  await p.evaluate(() => { $('autoSave').checked = false; $('autoSave').dispatchEvent(new Event('change')); state.doc.parts[0].calls[0].beats = 6; commit(true); }); await p.waitForTimeout(1600);
  check(/changes not saved/.test(await p.textContent('#edCardText')) && (await p.textContent('#edSave')) === 'Save changes to its card' && await onCard('\\(7\\)'),
    'with saving as you edit turned off: "changes not saved", and Save changes to its card');
  await p.click('#newDance'); await p.waitForTimeout(150);
  check(await p.isVisible('#leaveDialog') && /aren't saved on its card/.test(await p.textContent('#leaveText')) && (await p.textContent('#leaveSave')) === 'Save changes', 'leaving a card with changes not saved asks first');
  await p.click('#leaveSave'); await p.waitForTimeout(400);
  check(await onCard('\\(6\\)') && (await p.locator('#danceTitle').innerText()) === 'New dance', 'Save changes saves them on its card, then goes on');
  await p.evaluate(id => { $('autoSave').checked = true; $('autoSave').dispatchEvent(new Event('change')); loadDance(cardBox.cardOf(id).text, false, id); }, cid); await p.waitForTimeout(200);
  // (A change made just before opening another dance is saved on its card first.)
  await p.evaluate(() => { state.doc.parts[0].calls[0].beats = 5; commit(true); });
  await p.click('#newDance'); await p.waitForTimeout(400);
  check(await onCard('\\(5\\)') && !(await p.isVisible('#leaveDialog')), 'saving as you edit, opening another dance straight after a change saves it on its card first, without asking');
  await p.evaluate(id => loadDance(cardBox.cardOf(id).text, false, id), cid); await p.waitForTimeout(200);
  await askFirst(false);
  const cardsBefore = await p.evaluate(() => cardBox.all().length);
  await p.click('#edCopy'); await p.waitForTimeout(300);
  check(await p.evaluate(() => cardBox.all().length) === cardsBefore + 1, 'Save as a new card makes a second card');
  await p.click('#edInfo'); await p.waitForTimeout(300);
  check(await p.isVisible('#cardBox') && await p.isVisible('#boxDetail'), 'Card details… opens the card in the card box (its ratings, tags and notes)'); await p.click('#boxClose');
  await p.click('#edOpen'); await p.waitForTimeout(300);
  check(await p.isVisible('#cardBox') && await p.isVisible('#dpBox'), 'Open from my card box… opens your card box'); await p.click('#boxClose');
  // Before reloading, wait until the card the dance is on, with the dance as it is now, is in the card box's database
  // and the page's settings name that card (both are written a moment after a change), and no save is waiting.
  await p.waitForFunction(() => new Promise(res => {
    const id = state.cardId; if (!id || autoSave.t || localStorage.getItem('contra.card') !== id) return res(false);
    const r = indexedDB.open('contra-cardbox', 1);
    r.onsuccess = () => { const q = r.result.transaction('cards').objectStore('cards').get(id); q.onsuccess = () => { r.result.close(); res(!!q.result && sameDance(q.result.text, $('danceText').value) && localStorage.getItem('contra.dance') === $('danceText').value); }; q.onerror = () => res(false); };
    r.onerror = () => res(false);
  }), null, { timeout: 5000, polling: 200 }).catch(() => {});
  await p.reload(); await p.waitForFunction(() => /On its card/.test(document.getElementById('edCardText').textContent), null, { timeout: 6000 }).catch(() => {});
  check(/On its card/.test(await p.textContent('#edCardText')), 'after a reload the editor still knows which card the dance is on' + (/On its card/.test(await p.textContent('#edCardText')) ? '' : ` (${await p.textContent('#edCardText')})`));
  await p.evaluate(() => { $('danceText').value = EXAMPLES[0]; state.sel = null; build(); commit(true); }); await p.waitForTimeout(150);
  await p.click('#viewJourney'); await p.waitForTimeout(150);
  check(await p.locator('#journeyCanvas').isVisible() && !(await p.locator('#rows').isVisible()), 'Journey swaps the part rows for the couple journey chart');
  const spot = await p.evaluate(() => { const d = journeyData(), v = journeyView($('journeyCanvas')), k = d.couples[2], [t, y] = k.pts[3]; return { id: k.id, x: v.r.left + v.X(t + 0.5 * state.c.perPass) , y: v.r.top + v.Y((y + k.pts[4][1]) / 2), t }; });
  await p.mouse.click(spot.x, spot.y); await p.waitForTimeout(100);
  check(await p.evaluate(s => state.highlight === s.id && passAt(state.t) === 3, spot), 'clicking a couple\'s line in the chart follows that couple and goes to that time through');
  check(await p.evaluate(() => state.journeyChart.couples.some(k => k.pts.some(q => q[2]))), 'the chart knows when couples wait out at the ends');
  await p.click('#viewParts'); await p.waitForTimeout(100);
  check(await p.locator('#rows').isVisible(), 'Parts brings the rows back');

  // "Balance & swing" on one line: one block, shown as the Balance and swing move, lit while either step plays.
  await p.evaluate(() => { $('danceText').value = 'A1\n(16) Neighbors balance & swing\nA2\n(16) Partners balance and swing'; build(); seek(10); });
  await p.waitForTimeout(100);
  check(await p.evaluate(() => document.querySelectorAll('.fblk[data-part="0"]').length === 1 && moveOf(state.doc.parts[0].calls[0]).label === 'Balance and swing' && document.querySelector('.fblk[data-part="0"]').classList.contains('active')),
    'a balance & swing line is one block (the Balance and swing move), lit during its swing');
  await p.evaluate(() => { $('danceText').value = EXAMPLES[0]; state.sel = null; build(); commit(true); }); await p.waitForTimeout(100);

  // A move with parts (Ryan, Gaye's Groove): one block with dashed lines between its parts; its card lists the parts,
  // one to a line, and editing them changes the move's beats and the indented lines in the text.
  await p.evaluate(() => { $('danceText').value = 'A1\n(16) Pull by and swing\n\t(2) Neighbor pull by right\n\t(2) Larks pull by left\n\t(12) Partner swing\nA2\n(16) Partners balance and swing'; state.sel = null; build(); });
  await p.waitForTimeout(100);
  check(await p.evaluate(() => document.querySelectorAll('.fblk[data-part="0"]').length === 1 && document.querySelectorAll('.fblk[data-part="0"] .subtick').length === 2),
    'a move with parts is one block, with a dashed line between each part');
  await p.evaluate(() => { state.sel = { part: 0, index: 0 }; renderBuilder(); }); await p.waitForTimeout(100);
  check(await p.textContent('#builder .bhead strong') === 'A move with parts' && (await p.inputValue('#bSubs')).split('\n').length === 3, 'its card is "A move with parts", listing its three parts');
  await p.fill('#bSubs', '(2) Neighbor pull by right\n(2) Larks pull by left\n(8) Partner swing\n(4) Partner balance'); await p.locator('#bSubs').dispatchEvent('change'); await p.waitForTimeout(150);
  check(await p.evaluate(() => state.doc.parts[0].calls[0].beats === 16 && state.doc.parts[0].calls[0].subs.length === 4 && /\t\(4\) Partner balance/.test($('danceText').value)),
    'editing the parts changes the move and its indented lines in the text');
  await p.evaluate(() => { $('danceText').value = EXAMPLES[0]; state.sel = null; renderBuilder(); build(); commit(true); }); await p.waitForTimeout(100);

  // Formation and progression, with pictures of the common formations: folded under one line saying what they are.
  check(!(await p.locator('.fpick').first().isVisible()) && !(await p.locator('#formation').isVisible()) && await p.textContent('#setupSum') === 'Improper · single progression',
    'formation, progression and the pictures start folded away under "Formation Improper · single progression"');
  check(await p.locator('#setupPic svg').count() === 1 && /Change/.test(await p.evaluate(() => getComputedStyle(document.querySelector('.sumchange'), '::before').content)), 'the folded line looks like a button: a picture of the formation and "Change ▾"');
  await p.click('#setupBox summary'); await p.waitForTimeout(50);
  check(await p.locator('.fpick').count() === 9 && await p.locator('.fpick svg rect').count() > 0, 'nine common formations are shown as pictures (larks as squares, robins as circles), three of them starting in waves');
  await p.click('.fpick[data-key="becketCW"]'); await p.waitForTimeout(100);
  check(await p.evaluate(() => $('formation').value === 'becketCW' && /Becket/.test($('danceText').value) && document.querySelector('.fpick[aria-pressed="true"]').dataset.key === 'becketCW'), 'clicking the Becket picture sets the formation and marks it');
  check(await p.textContent('#setupSum') === 'Becket (clockwise) · single progression', 'and the folded line says so');
  await p.selectOption('#progression', '2'); await p.waitForTimeout(100);
  check(/double progression/.test(await p.textContent('#setupSum')) && /Progression:\s*Double/.test(await p.evaluate(() => $('danceText').value)), 'changing the progression updates the dance and the line');
  await p.selectOption('#progression', '1');
  await p.click('.fpick[data-key="improper"]'); await p.waitForTimeout(100);
  await p.click('#setupBox summary');

  // Floor outlines: each figure's temporary hands-fours, worked out once and drawn round the dancers where they are;
  // "out" labels stay put for each time through (they don't follow the couple about).
  check(await p.evaluate(() => { const c = state.c, k = c.calls.findIndex(q => q.pass === 1), a = fourShapes(c, k), o = settingShapes(c, 1);
    return a.length > 0 && a.every(s => s.ids.length >= 2) && fourShapes(c, k) === a && o.some(s => s.label === 'out') && settingShapes(c, 1) === o; }),
    'hands-four outlines come from each figure\'s fours, and "out" labels are fixed for each time through');

  // Stats for nerds: opens beside the floor, follows a couple, shows their numbers and graphs, and closes again.
  await p.evaluate(() => { $('nerdsBtn').click(); state.highlight = state.c.couples[1].id; state.t = state.c.perPass + 9.5; draw(); nerdsTick(true); });
  const nerd = await p.evaluate(() => ({ open: !$('nerds').hidden && $('nerdsBtn').getAttribute('aria-pressed') === 'true', who: $('nerdWho').textContent,
    speed: [...$('nerdKin').querySelectorAll('.ngrid > span')].find(e => /speed \(m\/s\)/.test(e.textContent)), now: $('nerdStatus').textContent,
    graph: $('nerdGraph').width > 0, snap: NERD.snap, fl: Math.max($('floor').getBoundingClientRect().left - $('nerds').getBoundingClientRect().right, $('nerds').getBoundingClientRect().left - $('floor').getBoundingClientRect().right) }));
  check(nerd.open && /couple/.test(nerd.who) && nerd.speed && /dancing with.*left hand.*right hand.*trouble/s.test(nerd.now) && nerd.graph && nerd.snap && nerd.snap.couple.dancers.every(d => isFinite(d.speed) && isFinite(d.acc) && isFinite(d.w)) && nerd.fl >= 0,
    'Stats for nerds shows the followed couple\'s speed, status and graphs beside the floor');
  // As the dance plays, the panel's sections keep their height, so what you're reading stays where it is (Ryan), and nothing is cut
  // off (but a very long move name, which ends in "…": it's in full above the floor).
  const steady = () => p.evaluate(() => { const was = { text: $('danceText').value, t: state.t, id: state.highlight }, out = [];
    for (const ex of [5, 3]) for (const who of [0, null]) { loadDance(EXAMPLES[ex]); state.highlight = who === null ? null : state.c.couples[who].id; const tall = {};
      for (let t = 0; t < state.c.perPass * 2; t += 3) { state.t = t; renderNerds(); for (const id of ['nerdNow', 'nerdStatus', 'nerdKin', 'nerdFun', 'nerdEngine']) (tall[id] = tall[id] || new Set()).add($(id).offsetHeight);
        for (const e of document.querySelectorAll('.nerds .fix > span')) if (!e.matches('#nerdNow .two') && (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 1)) out.push(`cut off: ${e.textContent}`); }
      for (const [id, h] of Object.entries(tall)) if (h.size > 1) out.push(`${id}: ${[...h].join(', ')}`); }
    $('danceText').value = was.text; build(); commit(true); state.t = was.t; state.highlight = was.id; draw(); nerdsTick(true); return out; });
  const still = await steady();
  // (Again with lettering a good deal wider than ours, as on a device without our font.)
  await p.evaluate(() => { const s = document.createElement('style'); s.id = 'wideType'; s.textContent = '.nerds .fix > span { letter-spacing: .06em; }'; document.head.append(s); });
  still.push(...(await steady()).map(x => `in wide lettering, ${x}`)); await p.evaluate(() => $('wideType').remove());
  check(!still.length, `Stats for nerds stays put as the dance plays${still.length ? ': ' + [...new Set(still)].slice(0, 4).join('; ') : ''}`);
  await p.evaluate(() => { state.highlight = null; draw(); nerdsTick(true); });
  check(await p.evaluate(() => /whole floor/.test($('nerdWho').textContent) && $('nerdStatus').querySelectorAll('.ntiles > div').length === 9 && NERD.strip.length === state.c.couples.length && /holding hands/i.test(NERD.snap && 'holding hands') && NERD.snap.floor.sofar.walked > 0),
    'with nobody followed, Stats for nerds shows the whole floor: tiles, a speed bar for every couple, running totals');
  await p.evaluate(() => { const h = NERD.strip[1], r = $('nerdStrip').getBoundingClientRect(); $('nerdStrip').dispatchEvent(new MouseEvent('click', { clientX: r.left + (h.x0 + h.x1) / 2, clientY: r.top + 20, bubbles: true })); });
  check(await p.evaluate(() => state.highlight === NERD.strip[1].couple && /couple/.test($('nerdWho').textContent)), 'clicking a couple in the speed strip follows them');
  await p.evaluate(() => { state.highlight = null; draw(); nerdsTick(true); });
  // Nicole: the formation a dance progresses in, in the Engine section (Becket in the Kitchen lines up Becket but
  // meets its new neighbors improper).
  const bk = await p.evaluate(txt => { const c = Contra.compile(Contra.parseDance(txt), { lines: 1, sets: 4, passes: 3 }); return progressesInText(c); }, fs.readFileSync(path.join(__dirname, '../dances/becket-in-the-kitchen.txt'), 'utf8'));
  check(/^improper formation$/.test(bk) && await p.evaluate(() => /formation|not clear|–/.test(NERD.snap.engine['progresses in'] || '')),
    `Stats for nerds › Engine says which formation the dance progresses in (Becket in the Kitchen: ${bk})`);
  await p.evaluate(() => $('nerdClose').click());
  check(await p.evaluate(() => $('nerds').hidden && !document.querySelector('.floorwrap').classList.contains('nerding')), 'Stats for nerds closes');

  // Who's who and Step by step both on (Ryan's bug): tapping the followed dancer again stops following, and it stays
  // stopped; the step panel says to tap a dancer instead of choosing one itself. Then both off again.
  {
    const tog = on => p.evaluate(on => { for (const id of ['whoTags', 'detail']) { $(id).checked = on; $(id).dispatchEvent(new Event('change', { bubbles: true })); } }, on);
    await tog(true); await p.evaluate(() => { setPlaying(false); state.t = 30; draw(); }); await p.waitForTimeout(200);
    const at = id => p.evaluate(id => { const r = $('floor').getBoundingClientRect(), v = view($('floor'), state.c.bounds), q = Contra.poseAt(state.c, id, state.t); return { x: r.left + v.X(q.x), y: r.top + v.Y(q.y) }; }, id);
    const id = await p.evaluate(() => { const k = state.c.couples.find(q => q.id !== state.highlight); return k.robin; });
    let pt = await at(id); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(150);
    const on = await p.evaluate(id => state.focusId === id && $('dpCards').querySelectorAll('.dpcard').length > 0, id);
    pt = await at(id); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(400);
    const off = await p.evaluate(() => ({ h: state.highlight, note: /Select a dancer/.test($('dpWhere').textContent), box: $('followBox').hidden }));
    check(on && off.h === null && off.note && off.box, `with Who's who and Step by step on, tapping the followed dancer again stops following, and it stays stopped (${JSON.stringify(off)})`);
    await p.evaluate(() => $('modeCall').click()); await p.waitForTimeout(300);
    check(await p.evaluate(() => state.highlight === null && [...document.querySelectorAll('.isteps')].some(d => /Select a dancer/.test(d.textContent))), 'and in Call mode the card\'s steps say to tap a dancer, without following anyone');
    await p.evaluate(() => $('modeEdit').click()); await tog(false); await p.waitForTimeout(200);
  }
  check(await p.evaluate(() => [...document.querySelectorAll('[data-build]')].length === 1 && [...document.querySelectorAll('[data-build]')].every(e => e.closest('#helpDialog') && /^Build \d+ · \d+ [A-Z][a-z]+ \d{4}/.test(e.textContent))), 'Help shows the build number and date (and the Menu doesn\'t)');

  // Workspace: nothing scrolls on a computer screen; the windows stand side by side, each the full height (Nicole).
  await p.evaluate(() => { $('danceText').value = EXAMPLES[0]; state.sel = null; build(); commit(true); }); await p.waitForTimeout(200);
  for (const [w, h] of [[1440, 900], [1366, 768], [1920, 1080]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    for (const open of [['watch'], ['watch', 'edit'], ['watch', 'call'], ['watch', 'edit', 'call'], ['edit'], ['call']]) {
      await p.evaluate(o => showWindows(o), open); await p.waitForTimeout(120);
      const lay = await p.evaluate(() => { const box = q => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return r.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null; };
        return { sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, watch: box('.floorwrap'), dance: box('.timeline'), edit: box('.side'), call: box('#callerView'), set: Math.round((state.c.bounds.maxY - state.c.bounds.minY) * view().s) }; });
      const shown = ['watch', 'dance', 'edit', 'call'].filter(k => lay[k]).map(k => lay[k]), right = ['watch', 'edit', 'call'].every(k => !!lay[k] === open.includes(k));
      const apart = shown.every((a, i) => shown.every((q, k) => i === k || a.r <= q.l + 1 || q.r <= a.l + 1 || a.b <= q.t + 1 || q.b <= a.t + 1));
      check(right && apart && lay.sh <= h && lay.sw <= w && shown.every(q => q.r <= w && q.b <= h) && (!lay.watch || (lay.watch.b - lay.watch.t > h - 100 && Math.abs(lay.watch.t - lay.dance.t) < 2)),
        `${w}×${h}, ${open.join(' + ')}: no scrolling, side by side, nothing overlapping${lay.watch ? ` (the set is ${lay.set} px tall)` : ''}`);
    }
  }
  await p.evaluate(() => setMode('edit')); await p.setViewportSize({ width: 1440, height: 1100 });
  // Each button opens and closes its own window, and closing the last one brings Watch back.
  { const now = () => p.evaluate(() => ['watch', 'edit', 'call'].filter(isOpen).join(' ')), got = [await now()];
    for (const id of ['modeCall', 'modeWatch', 'modeEdit', 'modeCall', 'modeEdit', 'modeEdit', 'modeEdit']) { await p.click('#' + id); got.push(await now()); }
    check(JSON.stringify(got) === JSON.stringify(['watch edit', 'watch edit call', 'edit call', 'call', 'watch', 'watch edit', 'watch', 'watch edit']) && await p.evaluate(() => recall('contra.windows') === 'watch edit'), `Watch, Edit and Call open and close on their own, and are remembered (${got.join(' → ')})`); }
  await viaMenu(p, 'settingsOpen'); await p.waitForTimeout(100);
  check(await p.locator('#settings').isVisible() && await p.locator('#lines').isVisible(), '☰ Menu › Settings opens a side panel with the floor settings');
  await p.keyboard.press('Escape');
  check(!(await p.locator('#settings').isVisible()), 'and Escape closes it');
  await p.click('#checksOpen'); await p.waitForTimeout(100);
  check(await p.locator('#checks li').count() > 0, 'Checks opens the list of checks');
  // The simulator's ratings at the top of Checks (Ryan): Difficulty, Flow and Speed on scales, each opening to say why.
  await p.waitForFunction(() => state.ratings !== undefined, null, { timeout: 15000 });
  const rt = await p.evaluate(() => ({ rows: [...document.querySelectorAll('#ratings summary')].map(e => `${e.querySelector('b').textContent}: ${[...e.querySelectorAll('small')].map(x => x.textContent).join('–')}, ${[...e.querySelectorAll('.scale i')].findIndex(x => x.className === 'on') + 1} of ${e.querySelectorAll('.scale i').length}`), why: document.querySelectorAll('#ratings li').length, stars: /[★☆]/.test($('ratings').textContent) }));
  check(rt.rows.length === 3 && ['Difficulty: easy–hard', 'Flow: choppy–smooth', 'Speed: relaxed–fast'].every((x, i) => rt.rows[i].startsWith(x) && /, [1-5] of 5$/.test(rt.rows[i])) && rt.why >= 3 && !rt.stars,
    `Checks shows the ratings as marks on scales: ${rt.rows.join(' · ')}`);
  // The dance at a glance: one tall button per moment, which goes there (two beats early) and plays.
  const gl = await p.evaluate(() => { const b = [...document.querySelectorAll('#ratings .rcol')], q = b[3], at = +q.dataset.t; q.click(); const out = { n: b.length, moves: state.ratings.map.length, ok: Math.abs(state.t - Math.max(0, at - 2)) < 0.5 && state.playing, label: q.getAttribute('aria-label') }; setPlaying(false); return out; });
  check(gl.n === gl.moves && gl.n > 4 && gl.ok && /Getting lost: .*Interruptions: .*Footwork: /.test(gl.label), `the dance at a glance: ${gl.n} moments, and tapping one goes there (${gl.label})`);
  await p.click('#checksClose');
  const nPass = await p.locator('#passStrip .pbox').count();
  await p.locator('#passStrip .pbox').nth(3).click(); await p.waitForTimeout(100);
  check(nPass === 8 && await p.evaluate(() => passAt(state.t) === 3), 'the times-through strip has a box per time through, and clicking one goes there');
  check(await p.locator('#passStrip .pbox .m').count() > 0, 'times when a couple waits out at an end are marked');
  const rb = await p.locator('#ruler').boundingBox();
  await p.mouse.move(rb.x + rb.width * 0.5, rb.y + 8); await p.mouse.down(); await p.mouse.move(rb.x + rb.width * 0.75, rb.y + 8, { steps: 4 }); await p.mouse.up();
  const local = await p.evaluate(() => state.t - passAt(state.t) * state.c.perPass);
  check(Math.abs(local % 16 - 12) < 0.3, `dragging along the beat ruler moves through the part (now beat ${(local % 16 + 1).toFixed(1)})`);
  await p.evaluate(() => seek(0)); await p.click('#nextEnd');
  check(await p.evaluate(() => { const p = passAt(state.t), k = q => state.c.passes[q].outs.map(o => o.couple).sort().join(); return p > 0 && state.t === p * state.c.perPass && k(p) !== k(p - 1); }), 'Next end effect jumps to a time through where who waits out changes');
  await p.evaluate(() => { seek(3 * state.c.perPass); });
  await p.evaluate(() => { $('loop').value = 'figure'; seek(3 * state.c.perPass + 9); setPlaying(true); });
  await p.waitForTimeout(3500);
  const inFig = await p.evaluate(() => { setPlaying(false); const k = state.c.calls[Contra.callIndexAt(state.c, state.t)]; return k.text; });
  check(/allemande/i.test(inFig), `Loop: this figure keeps playing the same figure (${inFig})`);
  await p.evaluate(() => { $('loop').value = 'all'; });

  // Settings: music starts off; hands toggle; references open in a pop-up.
  check(await p.evaluate(() => !$('music').checked && $('melody').checked), 'music starts off, with the fiddle ready to join in');
  await viaMenu(p, 'settingsOpen'); await p.click('#hands'); await p.waitForTimeout(100); await p.click('#hands'); await p.waitForTimeout(100);
  check(await p.evaluate(() => $('hands').checked), 'the hands switch turns off and back on');
  // Settings: the groups fold, the themes to start with, and it's remembered. The Menu is no wider than its box.
  check(await p.isHidden('#looks') && await p.isVisible('#lines') && /Dark/.test(await p.textContent('.sgroup[data-k="themes"] summary')), 'Settings: the themes start folded away, saying which is on');
  await p.click('.sgroup[data-k="themes"] summary'); await p.click('.sgroup[data-k="floor"] summary'); await p.waitForTimeout(80);
  check(await p.isVisible('#looks') && await p.isHidden('#lines') && await p.evaluate(() => recall('contra.group.themes') === 'open' && recall('contra.group.floor') === 'closed'), 'every group folds and opens, and is remembered');
  await p.click('.sgroup[data-k="floor"] summary'); await p.click('#settingsClose');
  await p.click('#menuOpen'); const mw = await p.evaluate(() => ({ over: $('phoneMenu').scrollWidth - $('phoneMenu').clientWidth, twice: ['dancesOpen', 'checksOpen', 'shareBtn'].filter(x => document.querySelector(`#phoneMenu [data-go="${x}"]`)) }));
  check(mw.over <= 0 && !mw.twice.length, `the Menu doesn't scroll sideways, and holds nothing the top bar already has (${JSON.stringify(mw)})`);
  await p.click('#menuClose');
  // Stats for nerds: every size the engine uses is named and has its unit.
  { const ph = await p.evaluate(() => ({ missing: Object.keys(state.c.P).filter(k => !PHYSICS.some(([, l]) => l.some(q => q[0] === k))), extra: PHYSICS.flatMap(([, l]) => l.map(q => q[0])).filter(k => !(k in state.c.P)), html: physicsHtml(state.c.P).replace(/<[^>]+>/g, '|') }));
    check(!ph.missing.length && !ph.extra.length && /Across the set, partner to partner\|+1\.2 m \|+\(3 ft 11 in\)/.test(ph.html), `Stats for nerds names every size and gives its unit (left out: ${ph.missing.concat(ph.extra).join(', ') || 'none'})`); }
  check(await p.evaluate(() => $('puzzled').checked && typeof drawPuzzled === 'function'), 'confused dancers say so, unless turned off in Settings');
  check(!(await p.locator('#refsDialog').isVisible()), 'references are hidden until asked for');
  await viaMenu(p, 'helpOpen'); await p.click('#helpRefs'); await p.waitForTimeout(150);
  check(await p.locator('#refsDialog').isVisible() && (await p.locator('#refsDialog a').count()) >= 6, 'the References button opens the list of sources');
  await p.click('#refsClose');
  check(!(await p.locator('#refsDialog').isVisible()), 'and it closes again');

  // The move card on a computer: pinned at the top of the editor, nothing dimmed; Add keeps it open (to add more).
  await p.evaluate(() => { $('danceText').value = EXAMPLES[0]; state.sel = null; build(); commit(true); }); await p.waitForTimeout(100);
  await p.click('.chip:has-text("Swing") >> nth=0'); await p.waitForTimeout(200);
  check(await p.evaluate(() => getComputedStyle($('builder')).position === 'sticky' && $('cardScrim').hidden), 'on a computer the move card is pinned above the move list, with nothing dimmed');
  await p.click('.seg button[data-who="neighbors"]'); await p.waitForTimeout(100);
  check(/Neighbor/.test(await p.textContent('#bLine')) && await p.getAttribute('.seg button[data-who="neighbors"]', 'aria-pressed') === 'true', 'Partners and Neighbors are big buttons on the card');
  const n0 = await p.evaluate(() => state.doc.parts[0].calls.length);
  await p.selectOption('#bPart', '0'); await p.click('#bAdd'); await p.waitForTimeout(150);
  check(await p.evaluate(n => state.doc.parts[0].calls.length === n + 1, n0) && await p.isVisible('#builder') && /Added to A1/.test(await p.textContent('.bnote')), 'Add puts it in the part and keeps the card open, saying so');
  const name0 = await p.textContent('.bhead strong'); await p.click('#bNextMove'); await p.waitForTimeout(100);
  check((await p.textContent('.bhead strong')) !== name0 && await p.locator('#pool .chip.cur').count() >= 1, '› shows the next move in the list, marked in the list');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  check(await p.isHidden('#builder'), 'Escape closes the card');

  // The move card on a phone: slides up in front, the rest dimmed; Add closes it, back where you were in the list.
  {
    const { devices } = require('playwright'), ctx = await b.newContext({ ...devices['iPhone 13'] }), q = await ctx.newPage();
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(PAGE); await q.evaluate(() => localStorage.clear()); await q.reload(); await q.waitForTimeout(300);
    // On a phone the page opens for watching: the editor is behind ✎ Edit in the switch at the top.
    check(await q.isHidden('.side') && (await q.getAttribute('#modeWatch', 'aria-pressed')) === 'true', 'on a phone the page opens on Watch, the editor hidden');
    await q.tap('#modeEdit'); await q.waitForTimeout(400);
    check(await q.isVisible('.side') && await q.isVisible('#floor'), '✎ Edit shows the editor, under the floor');
    await q.waitForTimeout(500);
    const segBox = await q.locator('#modeSeg').boundingBox();
    check(await q.evaluate(() => scrollY) > 200 && segBox.y >= 0 && segBox.y < 30 && segBox.y >= 2, `phone: ✎ Edit scrolls down to the editor, and the Watch · Edit · Call switch stays pinned at the top (at ${Math.round(segBox.y)}px)`);
    const chip = q.locator('.chip:has-text("Petronella")').first(); await chip.evaluate(e => e.scrollIntoView({ block: 'center' }));
    // (In the middle of the screen, clear of the Play bar: if the bar covers the move, which depends on the fonts the
    // computer has, Playwright scrolls the page itself before it taps. Then wait until nothing is moving.)
    const settled = () => q.evaluate(async () => { let y = scrollY, still = 0; for (let i = 0; i < 200 && still < 20; i++) { await new Promise(ok => setTimeout(ok, 25)); still = scrollY === y ? still + 1 : 0; y = scrollY; } return y; });
    const y0 = await settled();
    await chip.tap(); await q.waitForSelector('#builder', { state: 'visible' });
    await q.evaluate(() => Promise.all($('builder').getAnimations().map(a => a.finished.catch(() => {}))));
    const y1 = await settled();
    const box = await q.locator('#builder').boundingBox(), vh = await q.evaluate(() => innerHeight);
    check(await q.isVisible('#cardScrim') && Math.abs(box.y + box.height - vh) < 2 && y1 === y0, `on a phone, tapping a move slides the card up from the bottom, dims the rest, and keeps your place in the list (card ends at ${Math.round(box.y + box.height)} of ${vh}, scrolled ${y0} → ${y1})`);
    const n = await q.evaluate(() => state.doc.parts.reduce((s, x) => s + x.calls.length, 0));
    await q.tap('#bAdd'); await q.waitForTimeout(200);
    check(await q.isHidden('#builder') && await q.isHidden('#cardScrim') && await q.evaluate(n => state.doc.parts.reduce((s, x) => s + x.calls.length, 0) === n + 1, n), 'Add puts the move in and closes the card');
    await chip.tap(); await q.waitForTimeout(300); await q.mouse.click(200, 40); await q.waitForTimeout(200);
    check(await q.isHidden('#builder'), 'tapping the dimmed page closes the card');
    await q.locator('.fblk').first().scrollIntoViewIfNeeded(); await q.locator('.fblk').first().tap(); await q.waitForTimeout(300);
    check(await q.isVisible('#bDone') && await q.isVisible('#bRemove'), 'tapping a figure in the rows opens the same card to change it, with Done and Remove');
    await ctx.close();
  }

  // Dance card tab: outside Claude the photo button is hidden and points to the Claude copy; a card typed in as
  // written (shorthand, ditto marks, no beats) loads as a dance.
  {
    await p.click('#nowBtn'); await p.click('#dtAdd');
    check(await p.isHidden('#photoRow') && await p.isVisible('#photoAsk') && await p.evaluate(() => $('claudeLink').hidden === !CLAUDE_COPY), 'Dances › Add a dance: away from Claude, no photo button, but instructions to copy for an AI assistant (and no link to a page only its owner can open)');
    await p.fill('#cardText', 'Sidmouth Swirl    4x4  Bob Isaacs\nA1 Lines F&B; all circle R ½\nA2 corner alle L; grand R&L (starting w/ P)\nB1 all 8 "spin the top": P alle R½, robins star, L orbit to meet P\n" " " " P alle R½, larks star, R " " "\nB2 P B&S');
    await p.click('#cardLoad'); await p.waitForTimeout(150);
    // (If the dance on the floor has unsaved edits from the checks above, the page asks first: leave them.)
    if (await p.evaluate(() => $('leaveDialog').open)) { await p.click('#leaveDrop'); await p.waitForTimeout(200); }
    const st = await p.textContent('#cardStatus'), title = await p.evaluate(() => state.doc.title), n = await p.evaluate(() => state.doc.parts.reduce((s, x) => s + x.calls.length, 0));
    check((/^Loaded/.test(st) || !(await p.isVisible('#cardBox'))) && title === 'Sidmouth Swirl' && n === 7, `a typed dance card loads as the dance (${title}, ${n} moves): ${st}`);
    if (await p.isVisible('#cardBox')) await p.click('#boxClose');
  }

  // Dancer numbers on a small laptop screen (Meghan: they vanished when the dancers were drawn small).
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 650 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); } catch (e) {} window.__nums = new Set();
      const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (/^\d+$/.test(String(t))) window.__nums.add(String(t)); return f.call(this, t, ...a); }; });
    await q.goto(PAGE + '?notour'); await q.waitForTimeout(800);
    const n = await q.evaluate(() => ({ seen: window.__nums.size, couples: Math.max(...state.c.dancers.map(d => d.num)), rad: 0.19 * view().s }));
    check(n.seen >= n.couples, `on a small laptop screen (dancers ${n.rad.toFixed(1)} px) the dancers still show their numbers (${n.seen} of ${n.couples})`);
    await ctx.close();
  }

  // Calling from a phone (Ryan: the card view didn't work well on phones): the card scrolls along with the dance, so the
  // line being danced is always on screen, on a small phone too; and a card opened from the card box starts at the top.
  for (const dev of ['iPhone 13', 'iPhone SE']) {
    const { devices } = require('playwright'), ctx = await b.newContext({ ...devices[dev] }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    await q.goto(PAGE + '?notour'); await q.waitForTimeout(600);
    await q.evaluate(() => setMode('call'));
    const seen = [];
    for (const t of [2, 20, 40, 52, 60]) {
      await q.evaluate(t => { state.t = t; callerView.update(); }, t); await q.waitForTimeout(100);
      seen.push(await q.evaluate(() => { const cur = document.querySelector('#cvCard .iline.cur'), r = cur.getBoundingClientRect(), c = $('cvCard').getBoundingClientRect(), bar = $('playbar').getBoundingClientRect();
        return r.top >= c.top - 1 && r.bottom <= Math.min(c.bottom, bar.top) + 1; }));
    }
    check(seen.every(Boolean), `calling on a phone (${dev}): the line being danced stays on screen all the way through (${seen.map(x => x ? 'seen' : 'hidden').join(', ')})`);
    if (dev === 'iPhone 13') {
      await q.evaluate(() => setMode('watch'));
      await q.click('#dancesBtn'); await q.click('#dtAdd'); await q.fill('#cardText', 'Phone Card\nA1 N swing\nA2 P swing\nB1 N swing\nB2 P swing'); await q.click('#cardSave');
      await q.click('#dtBox'); await q.click('#dpBox .icard'); await q.waitForTimeout(200);
      const top = await q.evaluate(() => Math.round($('detailCard').getBoundingClientRect().top));
      check(top < 200, `on a phone, a card opened from the card box starts near the top of the screen (${top} px down)`);
    }
    await ctx.close();
  }

  // Named moves and cues (rang tang, eggbeater, revolving door, larks take partners, "(0) larks find new larks") load,
  // show in the rows as read (none greyed out as unknown), and keep their names on the card.
  {
    await p.click('#nowBtn'); await p.click('#dtAdd');
    await p.fill('#cardText', 'Named Moves\nFormation: improper\nA1\n(6) neighbors rang tang right\n(2) neighbors pull by left\n(0) larks find new larks\n(8) eggbeater\nA2\n(8) revolving door\n(8) partners swing\nB1\n(4) long lines forward\n(4) larks take partners\n(8) partners swing\nB2\n(16) neighbors balance & swing');
    await p.click('#cardLoad'); await p.waitForTimeout(150);
    if (await p.evaluate(() => $('leaveDialog').open)) { await p.click('#leaveDrop'); await p.waitForTimeout(200); }
    if (await p.isVisible('#cardBox')) await p.click('#boxClose');
    await p.evaluate(() => setMode('edit')); await p.waitForTimeout(200);
    const blocks = await p.locator('#rows .fblk').count(), soon = await p.locator('#rows .fblk.soon').count(), card = await p.evaluate(() => Contra.serialize(state.doc));
    check(blocks === 10 && soon === 0 && /\(6\) neighbors rang tang right\n\(2\)/.test(card) && /\(8\) revolving door\n/.test(card), `named moves and cues load and show as read (${blocks} blocks, ${soon} unread), and the card keeps their names`);
    await p.evaluate(() => setMode('watch'));
  }

  }
  if (PART !== '1') {
  // First visit: the tour opens by itself, steps through the basics lighting up each part, and once finished
  // doesn't come back; Help explains more and can show it again.
  for (const [label, opts] of [['computer', { viewport: { width: 1440, height: 1000 } }], ['phone', { ...require('playwright').devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(opts), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(PAGE);
    await q.waitForSelector('#tour:not([hidden])', { timeout: 3000 }).catch(() => {});
    check(await q.isVisible('#tourCard') && /Welcome/.test(await q.textContent('#tourTitle')), `${label}: on a first visit the tour opens with a welcome`);
    let n = 1, onScreen = true;
    while (!/Done/.test(await q.textContent('#tourNext')) && n < 20) {
      await q.click('#tourNext'); await q.waitForTimeout(350); n++;
      const box = await q.locator('#tourCard').boundingBox(), vp = q.viewportSize();
      if (!(box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width + 1 && box.y + box.height <= vp.height + 1)) onScreen = false;
    }
    check(n === (label === 'phone' ? 5 : 8) && onScreen, `${label}: the tour has ${label === 'phone' ? 5 : 8} steps, its card always fully on screen (${n})`);
    await q.click('#tourNext'); await q.waitForTimeout(100);
    check(await q.isHidden('#tour'), `${label}: Done closes the tour`);
    await q.reload(); await q.waitForTimeout(1200);
    check(await q.isHidden('#tour'), `${label}: the tour doesn't open again on the next visit`);
    await q.click('#menuOpen'); check(await q.isVisible('#phoneMenu'), `${label}: the ☰ Menu opens, with the rest in it`); await q.click('#phoneMenu [data-go="helpOpen"]');
    check(await q.isVisible('#helpDialog') && (await q.locator('#helpDialog details').count()) >= 8, `${label}: Help opens the full guide`);
    await q.click('#helpTour'); await q.waitForTimeout(200);
    check(await q.isHidden('#helpDialog') && await q.isVisible('#tourCard'), `${label}: Help can show the tour again`);
    await q.keyboard.press('Escape');
    check(await q.isHidden('#tour'), `${label}: Escape closes the tour`);
    await ctx.close();
  }

  // My card box (Christine Merryman's idea): the caller's own dances as index cards, kept on this device; added from the
  // floor, a dance card or a file; searched, sorted, rated; exported one card or all as a text file. Dances saved the
  // old way move in.
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); if (!sessionStorage.getItem('seeded')) { localStorage.setItem('contra.saved', JSON.stringify({ 'Old Favourite': 'Old Favourite\nby Someone\n\nFormation: Becket\n\nA1\n(8) Long lines forward and back\n(8) Robins chain\nA2\n(8) Circle left 3 places\n(8) Slide left along set\nB1\n(16) Neighbors balance & swing\nB2\n(16) Partners balance & swing\n' })); sessionStorage.setItem('seeded', '1'); } } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    await q.click('#nowBtn'); await q.click('#dtBox'); await q.waitForTimeout(300);
    check(await q.isVisible('#cardBox') && (await q.locator('#boxGrid .icard').count()) === 1 && /Old Favourite/.test(await q.textContent('#boxGrid')), 'card box: a dance saved the old way has moved in as a card');
    await q.click('#boxAdd'); await q.waitForTimeout(300);
    check((await q.locator('#boxGrid .icard').count()) === 2 && /Added “111”/.test(await q.textContent('#boxNote')), 'card box: "Add the dance on the floor" adds 111 as a card');
    const card = q.locator('#boxGrid .icard', { hasText: '111' });
    check(/A1/.test(await card.textContent()) && /Chris Page/.test(await card.textContent()) && /Improper/.test(await card.textContent()), 'a card shows its title, type of dance, choreographer and the dance part by part');
    await q.fill('#boxSearch', 'chris'); await q.waitForTimeout(100);
    check((await q.locator('#boxGrid .icard').count()) === 1, 'search finds cards by choreographer');
    await q.fill('#boxSearch', 'slide left'); await q.waitForTimeout(100);
    check((await q.locator('#boxGrid .icard').count()) === 1 && /Old Favourite/.test(await q.textContent('#boxGrid')), 'search finds cards by their moves');
    await q.fill('#boxSearch', ''); await q.selectOption('#boxForm', { label: 'Becket' }); await q.waitForTimeout(100);
    check((await q.locator('#boxGrid .icard').count()) === 1, 'filter by type of dance');
    await q.selectOption('#boxForm', ''); await q.selectOption('#boxSort', 'title'); await q.waitForTimeout(100);
    check(/^111/.test((await q.locator('#boxGrid .icard .ititle').first().textContent()).trim()), 'sort by title');
    await q.locator('#boxGrid .icard', { hasText: '111' }).click(); await q.waitForTimeout(200);
    check(await q.isVisible('#boxDetail') && await q.isVisible('#detailCard .icard.full'), 'tapping a card opens it full size');
    await q.locator('#detailDiff button').nth(2).click(); await q.locator('#detailFlow button').nth(4).click();
    await q.fill('#detailTags', 'classic, easy'); await q.locator('#detailTags').dispatchEvent('change');
    await q.fill('#detailNotes', 'Good first dance\nTeach the allemande'); await q.locator('#detailNotes').dispatchEvent('change'); await q.waitForTimeout(200);
    { const at = await q.evaluate(() => { const y = e => e.getBoundingClientRect(), n = y($('detailNotes')), c = $('detailCard').querySelector('.icard'); return { onCard: c.contains($('detailNotes')), above: n.bottom <= y(c.querySelector('.ilines')).top, whole: $('detailNotes').scrollHeight <= $('detailNotes').clientHeight + 1, label: $('detailNotes').labels[0].textContent }; });
      check(at.onCard && at.above && at.whole && at.label === 'Caller notes', `an open card has a Caller notes box, above the moves, that grows to hold them (${JSON.stringify(at)})`); }
    const [dl] = await Promise.all([q.waitForEvent('download'), q.click('#detailExport')]);
    const exported = require('fs').readFileSync(await dl.path(), 'utf8');
    check(dl.suggestedFilename() === '111.txt' && /Difficulty: 3/.test(exported) && /Flow: 5/.test(exported) && /Tags: classic, easy/.test(exported) && /Notes: Teach the allemande/.test(exported) && /\(8\) In long lines/.test(exported),
      'export one card: a text file with the dance, its ratings, tags and notes');
    await q.click('#detailBack'); await q.selectOption('#boxSort', 'diff'); await q.selectOption('#boxTag', 'easy'); await q.waitForTimeout(100);
    check((await q.locator('#boxGrid .icard').count()) === 1 && await q.evaluate(() => [...document.querySelectorAll('#boxGrid .isim .scale')].map(e => [...e.children].findIndex(i => i.classList.contains('mine')) + 1).slice(0, 2).join()) === '3,5' && /you: moderate/.test(await q.locator('#boxGrid .isim .scale').first().getAttribute('aria-label')) && (await q.textContent('#boxGrid .ikey')) === 'yours', 'filter by tag; the card shows your ratings, as gold rings on the scales, and says so');
    check(await q.evaluate(() => { const c = document.querySelector('#boxGrid .icard'), n = c.querySelector('.inotes'); return n.textContent === 'Good first dance\nTeach the allemande' && n.getBoundingClientRect().bottom <= c.querySelector('.ilines').getBoundingClientRect().top && /Caller notes: Good first/.test(c.getAttribute('aria-label')); }), 'the caller\'s notes show on the small card, above the moves');
    await q.selectOption('#boxTag', '');
    const [all] = await Promise.all([q.waitForEvent('download'), q.click('#boxExport')]);
    const allText = require('fs').readFileSync(await all.path(), 'utf8');
    check(/^card-box-\d{4}-\d\d-\d\d\.txt$/.test(all.suggestedFilename()) && (allText.match(/^=====/mg) || []).length === 1, 'Export all: every card in one text file, separated by =====');
    // Import into a fresh box: the cards come back with their ratings, tags and notes.
    const ctx2 = await b.newContext({ viewport: { width: 1280, height: 900 } }), r = await ctx2.newPage();
    r.on('pageerror', e => errs.push(e.message));
    await r.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); } catch (e) {} });
    await r.goto(PAGE); await r.waitForTimeout(800);
    await r.click('#nowBtn'); await r.click('#dtAdd'); await r.setInputFiles('#boxImport', { name: 'box.txt', mimeType: 'text/plain', buffer: Buffer.from(allText) }); await r.waitForTimeout(500);
    check(/Imported 2 cards/.test(await r.textContent('#boxNote')) && (await r.locator('#boxGrid .icard').count()) === 2 && await r.isVisible('#dpBox'), 'import the exported file into another card box (from Add a dance): both cards, shown in My card box');
    await r.locator('#boxGrid .icard', { hasText: '111' }).click(); await r.waitForTimeout(200);
    check((await r.inputValue('#detailTags')) === 'classic, easy' && (await r.inputValue('#detailNotes')) === 'Good first dance\nTeach the allemande' && (await r.getAttribute('#detailDiff button[aria-pressed="true"]', 'aria-label')) === '3 of 5, moderate',
      'an imported card keeps its ratings, tags and notes');
    const lined = []; for (const w of [360, 390, 820, 1280]) { await r.setViewportSize({ width: w, height: 900 }); await r.waitForTimeout(60);
      lined.push(...await r.evaluate(w => { const out = [], c = $('detailCard').querySelector('.icard').getBoundingClientRect(), tops = [...$('detailCard').querySelectorAll('.irate')].map(e => e.getBoundingClientRect());
        if (new Set(tops.map(x => Math.round(x.top))).size > 1 || tops.some(x => x.right > c.right - 8)) out.push(`${w}: the card`);
        for (const e of document.querySelectorAll('.pickline')) { const b = e.getBoundingClientRect(), k = [...e.querySelectorAll('span, button')].map(x => x.getBoundingClientRect()); if (b.height > 44 || k.some(x => x.right > b.right + 1)) out.push(`${w}: ${e.textContent}`); }
        return out; }, w)); }
    check(!lined.length, `the ratings are on one line on a card, and each of your own on one line, at every width${lined.length ? ': ' + lined.join('; ') : ''}`);
    await r.setViewportSize({ width: 1280, height: 900 });
    await r.click('#detailDance'); await r.waitForTimeout(400);
    check(!(await r.isVisible('#cardBox')) && (await r.evaluate(() => state.doc.title)) === '111' && (await r.textContent('#starSave')) === '★', '"Dance it" puts the card\'s dance on the floor, with ★ by its name');
    { const called = await r.evaluate(() => { showWindows(['watch', 'call']); const n = $('cvCard').querySelector('.inotes'), seen = { text: n.lastChild.textContent, above: n.getBoundingClientRect().bottom <= $('cvCard').querySelector('.ilines').getBoundingClientRect().top + 1, shown: n.offsetHeight > 0 };
        const id = state.cardId; state.cardId = null; showStar(); seen.none = n.hidden; state.cardId = id; showStar(); seen.back = !n.hidden; showWindows(['watch', 'edit']); return seen; });
      check(called.text === 'Good first dance\nTeach the allemande' && called.above && called.shown && called.none && called.back, `Call shows the caller's notes above the moves, for a dance on a card (${JSON.stringify(called)})`); }
    // From Add a dance, a typed card goes straight into the box.
    await r.click('#nowBtn'); await r.click('#dtAdd'); await r.fill('#cardText', 'Sidmouth Swirl    4x4  Bob Isaacs\nA1 Lines F&B; all circle R ½\nA2 corner alle L; grand R&L (starting w/ P)\nB1 all 8 "spin the top": P alle R½, robins star, L orbit to meet P\n" " " " P alle R½, larks star, R " " "\nB2 P B&S');
    await r.click('#cardSave'); await r.waitForTimeout(300);
    const savedNote = await r.textContent('#cardStatus');
    await r.click('#dtBox'); await r.waitForTimeout(300);
    check(/Saved “Sidmouth Swirl”/.test(savedNote) && /Sidmouth Swirl/.test(await r.textContent('#boxGrid')) && /Four facing four/.test(await r.textContent('#boxGrid')), 'Add a dance: "Save to my card box" adds the card');
    // Backing up by email: the card box says the cards are kept only on this device, and offers to email a backup.
    check(/only on this device/.test(await r.textContent('.boxlocal')) && await r.isVisible('#boxEmail'), 'the card box says cards are kept only on this device, with a button to email a backup');
    const [bk] = await Promise.all([r.waitForEvent('download', { timeout: 3000 }).catch(() => null), r.click('#boxEmail')]);
    const note = await r.textContent('#boxNote');
    check((bk ? /attach that file/.test(note) : /email has opened with your cards/.test(note)), `email a backup: the file is saved (or put in the email) and a new email opens: ${note}`);
    await ctx.close(); await ctx2.close();
  }
  // The card box on a phone: full screen, one card per row.
  {
    const { devices } = require('playwright'), ctx = await b.newContext({ ...devices['iPhone 13'] }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    await q.click('#nowBtn'); await q.click('#dtBox'); await q.click('#boxAdd'); await q.waitForTimeout(300);
    const box = await q.locator('#cardBox').boundingBox(), c1 = await q.locator('#boxGrid .icard').first().boundingBox(), vp = q.viewportSize();
    check(box.width >= vp.width - 2 && c1.x >= 0 && c1.x + c1.width <= vp.width, 'card box on a phone: fills the screen, cards fit across');
    await ctx.close();
  }

  // Phone-friendly (Christine): a play bar always at the bottom, the expert controls behind More, one dot for the checks;
  // the move list folded; the Caller view, the dance card as a caller reads it.
  {
    const { devices } = require('playwright'), ctx = await b.newContext({ ...devices['iPhone 13'] }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    const bar = await q.locator('#playbar').boundingBox(), vh = q.viewportSize().height;
    check(bar && Math.abs(bar.y + bar.height - vh) < 2 && await q.isVisible('#pbPlay'), 'phone: the play bar sits at the bottom of the screen');
    await q.evaluate(() => window.scrollTo(0, 2000)); await q.waitForTimeout(100);
    const bar2 = await q.locator('#playbar').boundingBox();
    check(Math.abs(bar2.y + bar2.height - vh) < 2, 'phone: the play bar stays there while scrolling');
    await q.tap('#pbFwd'); await q.tap('#pbFwd'); await q.waitForTimeout(100);
    check(/A1 · beat 3/.test(await q.textContent('#pbWhere')) && /long lines/i.test(await q.textContent('#pbWhat')), `phone: the play bar steps the dance and says where it is (${await q.textContent('#pbWhere')})`);
    check(await q.isHidden('#loop') && await q.isHidden('#passStrip'), 'phone: the expert controls start hidden');
    await q.evaluate(() => window.scrollTo(0, 0)); await q.tap('#tbMore'); await q.waitForTimeout(100);
    check(await q.isVisible('#loop') && await q.isVisible('#passStrip'), 'phone: More shows them');
    check(await q.isVisible('#checkDot') && /warn|bad|ok/.test(await q.getAttribute('#checkDot', 'class')) && await q.isHidden('#checksOpen'), 'phone: the checks are one coloured dot');
    // Tapping a move in the part rows opens its card, even with the editor folded away (Ryan found it only dimmed).
    const blk = q.locator('#rows .fblk').nth(1); await blk.scrollIntoViewIfNeeded(); await blk.tap(); await q.waitForTimeout(400);
    const card = await q.locator('#builder').boundingBox();
    check(await q.isHidden('.side') && await q.isVisible('#builder') && card && card.y + card.height <= vh + 1 && await q.isVisible('#bDone') && !(await q.evaluate(() => $('explorer').open)), 'phone: tapping a move in the part rows opens its card (and nothing on it by mistake), with the editor still folded away');
    await q.tap('#bDone'); await q.waitForTimeout(300);
    check(await q.isHidden('#builder') && await q.isHidden('#cardScrim'), 'phone: Done closes the card and the dimming');
    await q.evaluate(() => loadDance(EXAMPLES[1])); await q.waitForTimeout(200);
    const chipBox = await q.locator('#dancesBtn').boundingBox();
    check(await q.isVisible('#dancesBtn') && chipBox.x + chipBox.width <= q.viewportSize().width, 'phone: ♫ Dances sits beside the name, on screen even with a long name (3, 33-33 by Steve Zakon-Anderson)');
    await q.tap('#dancesBtn'); await q.waitForTimeout(200);
    check(await q.isVisible('#cardBox'), 'phone: ♫ Dances opens the dances'); await q.tap('#boxClose');
    await q.tap('#modeCall'); await q.waitForTimeout(300);
    { const both = await q.evaluate(() => { const c = $('callerView').getBoundingClientRect(), f = document.querySelector('.floorwrap').getBoundingClientRect(), bar = $('playbar').getBoundingClientRect(); return { c: c.height, f: f.height, seen: c.bottom <= f.top + 1 && f.bottom <= bar.top + 1 }; });
      check(both.seen && both.c > 200 && both.f > 190, `phone: 🎤 Call opens the card above the floor, both on the screen at once (card ${Math.round(both.c)} px, floor ${Math.round(both.f)} px)`); }
    await q.tap('#modeWatch'); await q.waitForTimeout(200);
    const cv = await q.locator('#callerView').boundingBox();
    check(await q.isVisible('#callerView') && await q.isHidden('#floor') && (await q.locator('#cvCard .iline.cur').count()) === 1 && cv.y + cv.height <= vh - 60, 'phone: with Watch closed, the card has the screen above the play bar, with the current line highlighted');
    for (let i = 0; i < 40; i++) await q.tap('#pbFwd');
    check(await q.evaluate(() => scrollY) === 0 && await q.isVisible('#modeSeg'), 'phone: as the dance moves on, the card scrolls, not the page');
    await q.tap('#modeCall'); await q.waitForTimeout(200);
    check(await q.isVisible('#floor') && await q.isHidden('#callerView'), 'phone: closing the last window brings the floor back');
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    check(await q.isHidden('#playbar') && await q.isVisible('#menuOpen') && await q.isVisible('#checksOpen') && await q.isHidden('#settingsOpen'), 'computer: no play bar; Checks and ☰ Menu at the top, Settings in the menu');
    check((await q.getAttribute('#modeWatch', 'aria-pressed')) === 'true' && await q.isHidden('.side'), 'computer: the page opens on Watch, as on a phone');
    await q.click('#modeEdit'); await q.waitForTimeout(200);
    check(await q.isVisible('.side'), 'computer: ✎ Edit puts the editor beside the floor');
    const w0 = (await q.locator('#rows').boundingBox()).width;
    await q.click('#modeEdit'); await q.waitForTimeout(200);
    check(await q.isHidden('.side') && await q.isVisible('#floor') && (await q.locator('#rows').boundingBox()).width > w0 + 200, 'computer: ✎ Edit again closes the editor and gives its room back');
    // (Checked in storage, not by reloading: this test browser sometimes loses a local file's storage on a quick reload.)
    check(await q.evaluate(() => recall('contra.windows') === 'watch'), 'which windows are open is remembered on this device');
    // Side by side, the floor is only as wide as its set: the key keeps clear of the dancers, and zoomed in, it's dragged across too.
    const clear = await q.evaluate(() => { const v = view(), k = document.querySelector('.topright').getBoundingClientRect(), f = $('floor').getBoundingClientRect(); return document.body.classList.contains('cols') && v.Y(state.c.bounds.minY) + f.top <= k.top + 1; });
    check(clear, 'computer: the key and the hint are below the dancers, not on them');
    const across = await q.evaluate(() => { setZoom(2); const b = state.c.bounds, x0 = view().X(b.minX); return { x0, over: view().X(b.maxX) - x0 > $('floor').getBoundingClientRect().width }; });
    { const f = await q.locator('#floor').boundingBox(), y = f.y + f.height / 2, x = f.x + f.width / 2; await q.mouse.move(x, y); await q.mouse.down(); await q.mouse.move(x + 60, y, { steps: 4 }); await q.mouse.up(); }
    const x1 = await q.evaluate(() => { const x = view().X(state.c.bounds.minX); setZoom(1); return x; });
    check(!across.over || Math.abs(x1 - across.x0) > 20, `computer: zoomed in, the floor can be dragged across (moved ${Math.round(x1 - across.x0)} px)`);
    await q.click('#modeEdit');
    check((await q.locator('#pool details.pgroup[open]').count()) === 0 && await q.isVisible('#pool .pgroup.common'), 'the move list starts folded: the most common moves, the groups closed');
    await q.fill('#poolSearch', 'chain'); await q.waitForTimeout(100);
    check((await q.locator('#pool details.pgroup[open]').count()) > 0, 'searching opens the groups with matches');
    await q.fill('#poolSearch', '');
    await q.evaluate(t => { $('danceText').value = t; build(); }, require('fs').readFileSync(path.join(__dirname, '..', 'dances', '111.txt'), 'utf8')); await q.waitForTimeout(200);
    await q.click('#modeCall'); await q.click('#modeEdit'); await q.waitForTimeout(300);
    const lines = q.locator('#cvCard .iline');
    check(await q.isVisible('#callerView') && await q.isVisible('#floor') && await q.isHidden('.side') && (await lines.count()) === 12 && /111/.test(await q.textContent('#cvCard header')), 'Call: the dance on a card, every line');
    check(/In long lines/.test(await q.textContent('#cvNow')) && /Robins allemande/.test(await q.textContent('#cvNext')) && /in 8 beats/.test(await q.textContent('#cvIn')), `Call: now, and the next call with the beats until it (${await q.textContent('#cvIn')})`);
    for (let i = 0; i < 5; i++) await q.click('#fwd');
    await q.waitForTimeout(150);
    check(/in 3 beats/.test(await q.textContent('#cvIn')) && /soon/.test(await q.getAttribute('#cvNextBox', 'class')), 'Call: the next call lights up in the last beats before it');
    for (let i = 0; i < 4; i++) await q.click('#fwd');
    await q.waitForTimeout(150);
    check((await lines.nth(1).getAttribute('class')).includes('cur') && /Robins allemande/.test(await q.textContent('#cvNow')), 'Call: the highlight moves on to the next line');
    await q.click('#play'); await q.waitForTimeout(600);
    check(await q.evaluate(() => state.playing) && (await lines.nth(1).getAttribute('class')).includes('cur'), 'Call: plays along with the floor beside it');
    await q.click('#play');
    await ctx.close();
  }

  // Following a couple in 3, 33-33 names their 1st, 2nd and 3rd neighbors, in the follow box and with tags on the floor.
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); localStorage.setItem('contra.set.lines', '1'); localStorage.setItem('contra.set.sets', '4'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    await q.evaluate(() => { $('danceText').value = EXAMPLES[1]; state.sel = null; build(); commit(true); }); await q.waitForTimeout(200);
    await q.evaluate(() => { state.highlight = state.c.couples.find(k => k.num === 3).id; showJourney(); seek(2); }); await q.waitForTimeout(200);
    const txt = await q.textContent('#followNbrs');
    check(/Lark 3's neighbors: 1st robin 4 · 2nd robin 6 · 3rd robin 8/.test(txt) && /Robin 3's neighbors: 1st lark 4/.test(txt), `following couple 3 names their 1st, 2nd and 3rd neighbors (${txt.replace(/\n/g, ' / ')})`);
    // At an end the chain wraps round the set: couple 2's 2nd neighbor is their own partner, and the box says so.
    await q.evaluate(() => { state.highlight = state.c.couples.find(k => k.num === 2).id; showJourney(); seek(2); }); await q.waitForTimeout(200);
    const end = await q.textContent('#followNbrs');
    check(/Lark 2's neighbors: 1st robin 1 · 2nd robin 2 \(partner\)/.test(end), `at the top of the set, couple 2's 2nd neighbor is their partner, across the end of the set (${end.replace(/\n/g, ' / ')})`);
    await ctx.close();
  }

  // The floor on a phone: taller than before, ＋/− zoom, drag to move along the set, tap a dancer to follow while zoomed.
  {
    const { devices } = require('playwright'), ctx = await b.newContext({ ...devices['iPhone 13'] }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    const m = () => q.evaluate(() => { const fr = $('floor').getBoundingClientRect(), v = view($('floor'), state.c.bounds); return { h: fr.height, px: 0.5 * v.s, panY: state.panY }; });
    const fit = await m(), vh = q.viewportSize().height;
    const gap = await q.evaluate(() => $('playbar').getBoundingClientRect().top - $('floor').getBoundingClientRect().bottom);
    // (Dancers are a little smaller than they could be: the floor leaves room for couples waiting a place beyond the ends.)
    check(fit.h > vh * 0.6 && fit.px >= 24 && gap >= 0, `phone: the floor fills most of the screen, above the play bar, and dancers are a good size (${Math.round(fit.h)}px tall, dancers ${Math.round(fit.px)}px)`);
    check(await q.isDisabled('#zoomOut') && await q.isVisible('#zoomIn'), 'phone: zoom buttons on the floor, − greyed out at full view');
    for (let i = 0; i < 4 && !(await q.isDisabled('#zoomIn')); i++) { await q.tap('#zoomIn'); await q.waitForTimeout(150); }
    const z2 = await m();
    check(z2.px > fit.px * 1.5 && await q.isHidden('.floorwrap .legend') && await q.isDisabled('#zoomIn'), `phone: ＋ makes the dancers bigger (${Math.round(fit.px)} → ${Math.round(z2.px)}px), tucks the key away, and greys out once the set fills the width`);
    const box = await q.locator('#floor').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height * 0.7;
    await q.mouse.move(x, y); await q.mouse.down(); for (let i = 1; i <= 8; i++) await q.mouse.move(x, y - i * 25); await q.mouse.up(); await q.waitForTimeout(150);
    const panned = await m();
    check(panned.panY != null && !(await q.evaluate(() => state.highlight)), 'phone: dragging the zoomed floor moves along the set (without following anyone)');
    const spot = await q.evaluate(() => { const v = view($('floor'), state.c.bounds), r = $('floor').getBoundingClientRect(), k = state.c.couples.find(k => { const p = Contra.poseAt(state.c, k.lark, state.t), yy = v.Y(p.y); return yy > 60 && yy < r.height - 60; }), p = Contra.poseAt(state.c, k.lark, state.t); return { x: r.left + v.X(p.x), y: r.top + v.Y(p.y), id: k.id }; });
    await q.tap('#floor', { position: { x: spot.x - box.x, y: spot.y - box.y } }); await q.waitForTimeout(150);
    check(await q.evaluate(id => state.highlight === id && state.panY == null, spot.id), 'phone: tapping a dancer while zoomed follows their couple, and the view goes with them');
    for (let i = 0; i < 4 && !(await q.isDisabled('#zoomOut')); i++) { await q.tap('#zoomOut'); await q.waitForTimeout(150); }
    const back = await m();
    check(Math.abs(back.px - fit.px) < 0.5 && await q.isVisible('.floorwrap .legend'), 'phone: − goes back to the whole set');
    await ctx.close();
  }

  // Some apps show the page in a frame as tall as the page: the floor must still fit the phone's own screen (Ryan's phone).
  {
    const { devices } = require('playwright'), ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 2400 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    const bottom = await q.evaluate(() => $('floor').getBoundingClientRect().bottom), screenH = 844;
    check(bottom < screenH - 100, `phone in a page-tall frame: the floor still ends on the phone's screen (bottom at ${Math.round(bottom)}px of ${screenH})`);
    await ctx.close();
  }

  // A narrow window (Claude's side panel on a computer): the page is in one column, so Call and Edit must change what's
  // on screen, not add something out of sight below the floor (Ryan: "those buttons are non-functional").
  {
    const ctx = await b.newContext({ viewport: { width: 850, height: 760 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(800);
    await q.click('#modeCall'); await q.waitForTimeout(300);
    const cv = await q.locator('#callerView').boundingBox();
    check(cv && cv.y < 200, `narrow window: 🎤 Call puts the card at the top, in view (at ${cv && Math.round(cv.y)}px)`);
    await q.click('#modeEdit'); await q.click('#modeEdit'); await q.waitForTimeout(700);   // (closed, and opened again)
    const side = await q.locator('.side').boundingBox(), seg = await q.locator('#modeSeg').boundingBox();
    check(side.y < 400 && seg.y >= 0 && seg.y < 40, `narrow window: ✎ Edit scrolls to the editor, the switch pinned at the top (editor at ${Math.round(side.y)}px, switch at ${Math.round(seg.y)}px)`);
    await q.click('#modeEdit'); await q.click('#modeWatch'); await q.click('#modeWatch'); await q.waitForTimeout(300);
    check(await q.evaluate(() => scrollY) < 5 && await q.isVisible('#floor') && await q.isHidden('.side'), 'narrow window: opening Watch goes back up to the floor');
    await ctx.close();
  }

  // A big import (Ryan: "clicking on the card does nothing for a while"): 200 cards, then a card opens on the first tap
  // while their progression is still being worked out in the background, and each card's line fills in.
  {
    const fs = require('fs'), dir = path.join(__dirname, '..', 'dances');
    const texts = fs.readdirSync(dir).filter(f => f.endsWith('.txt')).map(f => fs.readFileSync(path.join(dir, f), 'utf8').trim());
    const many = Array.from({ length: 200 }, (_, i) => texts[i % texts.length].replace(/^.*/, l => `${l} (copy ${i + 1})`)).join('\n=====\n');
    const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(() => { try { localStorage.setItem('contra.toured', '1'); if (localStorage.getItem('contra.mode') == null) localStorage.setItem('contra.mode', 'edit'); } catch (e) {} });
    await q.goto(PAGE); await q.waitForTimeout(500);
    await q.evaluate(() => cardBox.open('box'));
    const t0 = Date.now();
    await q.setInputFiles('#boxImport', { name: 'many.txt', mimeType: 'text/plain', buffer: Buffer.from(many) });
    await q.waitForFunction(() => /Imported 200 cards/.test($('boxNote').textContent), null, { timeout: 30000 });
    const took = Date.now() - t0;
    check(took < 3000, `card box: 200 dances import in ${took} ms`);
    let slowest = 0;
    for (let i = 0; i < 6; i++) {
      const t1 = Date.now();
      await q.locator('#boxGrid .icard').nth(i).click({ timeout: 2000 });
      const opened = await q.waitForFunction(() => !$('boxDetail').hidden, null, { timeout: 2000 }).then(() => true, () => false);
      slowest = Math.max(slowest, opened ? Date.now() - t1 : Infinity);
      await q.click('#detailBack');
    }
    const rated = await q.evaluate(() => cardBox.all().filter(c => c.levelFor === c.text).length);
    check(slowest < 1000 && rated < 200, `card box: while ${200 - rated} cards wait for their progression, a tapped card opens at once (slowest ${slowest} ms)`);
    await q.waitForFunction(() => [...document.querySelectorAll('#boxGrid .ilevel')].some(x => x.textContent), null, { timeout: 30000 }).catch(() => {});
    check(await q.evaluate(() => [...document.querySelectorAll('#boxGrid .ilevel')].some(x => /^Progression: /.test(x.textContent))), 'card box: progression shows on the cards as it is worked out');
    // The simulator's own ratings (Difficulty, Flow, Speed) arrive with the progression, and the box sorts by them.
    await q.waitForFunction(() => [...document.querySelectorAll('#boxGrid .isim')].filter(x => x.textContent).length >= 3, null, { timeout: 60000 }).catch(() => {});
    check(await q.evaluate(() => [...document.querySelectorAll('#boxGrid .isim')].some(x => /^Difficulty[a-z ]+Flow[a-z ]+Speed[a-z ]+$/.test(x.textContent) && x.querySelectorAll('.scale .on').length === 3)), 'card box: the simulator\'s difficulty, flow and speed show on the cards, each a mark on a scale');
    await q.selectOption('#boxSort', 'simDiff');
    const diffs = await q.evaluate(() => [...document.querySelectorAll('#boxGrid .icard')].map(c => [...c.querySelectorAll('.isim .scale')].slice(0, 1).flatMap(e => [...e.children]).findIndex(x => x.classList.contains('on')) + 1).filter(Boolean));
    check(diffs.length >= 3 && diffs.every((d, i) => !i || d >= diffs[i - 1]), `card box: sorts by the simulator's difficulty, easiest first (${diffs.slice(0, 8).join(' ')}…)`);
    await q.selectOption('#boxSort', 'added');
    // The featured dances get the simulator's ratings too.
    await q.evaluate(() => { if ($('cardBox').open) $('cardBox').close(); $('dancesOpen').click(); });
    await q.click('#dtFeatured');
    const feat = await q.waitForFunction(() => [...document.querySelectorAll('#exampleList .isim')].some(x => x.textContent), null, { timeout: 60000 }).then(() => true, () => false);
    check(feat, 'featured dances show the simulator\'s ratings');
    await ctx.close();
  }


  // Themes, hats and the dance-floor pet (Ryan, December 2026).
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: 'light' }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(PAGE + '?notour'); await q.waitForTimeout(400);
    const bg = () => q.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
    check(await q.evaluate(() => document.documentElement.dataset.look) === 'dark' && (await bg()) === 'rgb(17, 22, 20)', 'the dark theme is the usual one, even on a device set to light');
    // Every theme can be read: text on its background, and the dancers against the floor.
    const faint = await q.evaluate(() => {
      const lum = h => { const f = rgb(h).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, out = [];
      for (const [id] of LOOKS) { setLook(id); const cs = getComputedStyle(document.documentElement), v = k => cs.getPropertyValue('--' + k).trim();
        for (const k of ['bg', 'panel', 'floor', 'ink', 'muted', 'rule', 'accent', 'accent-ink', 'lark', 'robin', 'ok', 'warn', 'bad']) if (!/^#[0-9a-f]{6}$/i.test(v(k))) out.push(`${id} ${k} isn't a plain colour`);
        for (const [f, g, need] of [['ink', 'bg', 7], ['ink', 'panel', 7], ['ink', 'floor', 7], ['muted', 'bg', 4.5], ['muted', 'panel', 4.5], ['muted', 'floor', 4.5], ['accent-ink', 'accent', 4.5], ['accent', 'panel', 4], ['lark', 'floor', 4], ['robin', 'floor', 4], ['panel', 'lark', 4], ['panel', 'robin', 4], ['warn', 'panel', 4], ['bad', 'panel', 4], ['ok', 'panel', 4]])
          if (ratio(v(f), v(g)) < need) out.push(`${id}: ${f} on ${g} ${ratio(v(f), v(g)).toFixed(1)}`); }
      // (Dancers, arrows and words on each family's soft colour, at its strongest. The colour is mixed by the browser, so it's read back from a dot of it.)
      const dot = document.createElement('div'), px = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); $('rows').append(dot);
      const mix = css => { dot.style.color = ''; dot.style.color = css; px.fillStyle = getComputedStyle(dot).color; px.fillRect(0, 0, 1, 1); return '#' + [...px.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); };
      for (const [id] of LOOKS) { setLook(id); for (let i = 1; i <= 9; i++) { dot.className = `fblk cat${i}`; for (const g of ['g1', 'g3']) { const back = mix(`color-mix(in srgb, var(--cat) var(--${g}), var(--panel))`);
        for (const [k, need] of [['lark', 3], ['robin', 3], ['ink', 4.5], ['small', 4.5]]) { const r = ratio(mix(`var(--${k})`), back); if (!(r >= need)) out.push(`${id}: ${k} on family ${i} ${r.toFixed(2)}`); } }
        const e = ratio(mix('var(--cat)'), mix('var(--panel)')); if (!(e >= 3)) out.push(`${id}: the edge of family ${i} ${e.toFixed(2)}`); } }
      dot.remove();
      setLook('dark'); return out; });
    check(!faint.length, `every theme is easy to read (${faint.join('; ') || 'all of them'})`);
    await q.click('#menuOpen'); await q.click('#phoneMenu [data-go="settingsOpen"]'); await q.click('.sgroup[data-k="themes"] summary'); await q.click('#looks [data-id="snow"]'); await q.waitForTimeout(250);
    const snowy = () => q.evaluate(() => { const cv = $('sky'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return !cv.hidden && n > 200 ? cv.toDataURL().length + ':' + n : ''; });
    const s1 = await snowy(); await q.waitForTimeout(400); const s2 = await snowy();
    check(s1 && s2 && s1 !== s2, 'the snowy theme snows, behind the page');
    await q.uncheck('#skyMove'); await q.waitForTimeout(150); const s3 = await snowy(); await q.waitForTimeout(300);
    check(s3 && s3 === await snowy(), 'and holds still when the moving background is turned off');
    await q.reload(); await q.waitForTimeout(400);
    check(await q.evaluate(() => document.documentElement.dataset.look === 'snow' && tokens.floor === '#12233a' && !$('skyMove').checked), 'the theme is remembered, and the floor is drawn in its colours');
    await q.evaluate(() => setLook('auto', true));
    check(await q.evaluate(() => document.documentElement.dataset.look) === 'light' && await q.evaluate(() => $('sky').hidden), '“Match my device” is light on a light device, with nothing moving behind it');
    // Hats and the pet: on by themselves from December 1 through January 3.
    const days = await q.evaluate(() => [[2026, 10, 30], [2026, 11, 1], [2026, 11, 25], [2027, 0, 3], [2027, 0, 4], [2027, 6, 1]].map(d => holidays(new Date(...d))).join());
    check(days === 'false,true,true,true,false,false', `hats and the pet come out from December 1 through January 3 (${days})`);
    const at = async (when, keep) => { const cx = await b.newContext({ viewport: { width: 1280, height: 860 } }), pg = await cx.newPage(); pg.on('pageerror', e => errs.push(e.message));
      await pg.clock.setSystemTime(new Date(when)); await pg.goto(PAGE + '?notour'); await pg.waitForTimeout(300); if (keep) await keep(pg); const v = await pg.evaluate(() => [$('hats').value, $('pet').checked, !$('petBox').hidden].join()); return [v, pg, cx]; };
    const [xmas, pg, cx] = await at('2026-12-24T12:00:00'), [jan, , cx2] = await at('2027-01-04T12:00:00'); await cx2.close();
    check(xmas === 'mixed,true,true' && jan === 'none,false,false', `at Christmas they're on (${xmas}), on January 4 they're off (${jan})`);
    await pg.click('#menuOpen'); await pg.click('#phoneMenu [data-go="settingsOpen"]'); await pg.evaluate(() => { document.querySelector('.sgroup[data-k="fun"]').open = true; }); await pg.selectOption('#hats', 'none'); await pg.uncheck('#pet');
    check(await pg.isHidden('#petBox'), 'Fun stuff turns the pet off');
    await pg.reload(); await pg.waitForTimeout(300);
    check(await pg.evaluate(() => $('hats').value === 'none' && !$('pet').checked && $('petBox').hidden), 'and both stay off, holidays or not');
    await pg.click('#menuOpen'); await pg.click('#phoneMenu [data-go="settingsOpen"]'); await pg.evaluate(() => { document.querySelector('.sgroup[data-k="fun"]').open = true; }); await pg.check('#pet'); await pg.click('#settingsClose');
    check(/egg/i.test(await pg.getAttribute('#petBtn', 'aria-label')), 'turned back on, there is an egg');
    await pg.click('#petBtn'); await pg.waitForFunction(() => pet.me.out, null, { timeout: 5000 });
    const name = await pg.evaluate(() => pet.me.name);
    check((await pg.textContent('#petSay')).includes(name), `clicking it hatches a pet, who says hello (${name})`);
    const eyes = async (x, y) => { await pg.mouse.move(x, y); await pg.waitForTimeout(900); return pg.evaluate(() => pet.look.slice()); };
    const [e1, e2] = [await eyes(1200, 100), await eyes(5, 855)];
    check(e1[0] > 1 && e1[1] < -0.5 && e2[0] < 0 && e2[1] > 1, `its eyes follow the cursor (${e1.map(v => v.toFixed(1))} then ${e2.map(v => v.toFixed(1))})`);
    const said = await pg.evaluate(() => { const out = new Set(); let twice = 0, was = ''; seek(3); for (let i = 0; i < 40; i++) { $('petBtn').click(); const s = $('petSay').textContent; if (s === was) twice++; was = s; out.add(s); } return [out.size, twice, [...out].some(s => PET_SAYS.longLines.includes(s))]; });
    check(said[0] > 8 && !said[1] && said[2], `it has plenty to say, never the same thing twice running, and about the move being danced (${said[0]} things in 40 clicks)`);
    const odd = await pg.evaluate(() => { const figs = Object.keys(Contra.HOW), miss = Object.keys(PET_SAYS).concat(Object.values(PET_SAME)).filter(f => !PET_SAYS[f] || (f !== 'wave' && !figs.includes(f))), all = [...Object.values(PET_SAYS).flat(), ...PET_ANY, ...PET_WAIT]; return miss.concat(all.filter(s => s.length > 110)); });
    check(!odd.length, `every line it has is short, and for a move the simulator knows (${odd.join('; ') || 'all'})`);
    const safe = await pg.evaluate(() => { petSay('“<img src=x onerror=boom()>” is my favorite'); return $('petSay').children.length === 0; });
    check(safe, 'a dance\'s title, which may be a stranger\'s, is only ever shown as text');
    await pg.reload(); await pg.waitForTimeout(300);
    check(await pg.evaluate(n => pet.me.out && pet.me.name === n && $('petBox').classList.contains('out'), name), 'the same pet is there next time');
    await pg.evaluate(() => store('contra.pet', '{"hue":"red\\"><script>","out":true}')); await pg.reload(); await pg.waitForTimeout(300);
    check(await pg.evaluate(() => !pet.me.out && Number.isFinite(pet.me.hue)), 'a pet that doesn\'t make sense is a new egg');
    // Every kind of hat, on every dancer, in every theme's colours.
    check(await pg.evaluate(() => { for (const o of $('hats').options) { $('hats').value = o.value; $('hats').dispatchEvent(new Event('change')); seek(20); draw(); } return true; }), 'every kind of hat can be drawn');
    await cx.close(); await ctx.close();
  }

  // With no signal: the last copy opens; with one, always the newest (sw.js). Only on the website, or asked for with ?offline.
  {
    const ctx = await b.newContext({ viewport: { width: 1000, height: 800 } }), q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.goto(PAGE + '?notour'); check(await q.evaluate(async () => !(await navigator.serviceWorker.getRegistration()) && !document.querySelector('link[rel=manifest]')), 'a copy of the page anywhere else keeps nothing and asks for no other file');
    await q.goto(PAGE + '?notour&offline'); await q.evaluate(() => navigator.serviceWorker.ready); await q.waitForTimeout(300); await q.reload();
    const app = await q.evaluate(async () => { const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(); return m.name === 'Folk Dance Simulator' && (await Promise.all(m.icons.map(i => fetch(i.src).then(r => r.ok)))).every(Boolean); });
    check(app, 'the page can be put on a home screen: its name and icons are there');
    signal = false; server.closeAllConnections(); await q.reload();
    check(await q.evaluate(() => state.c.dancers.length > 0 && !!document.querySelector('#floor')), 'with no signal, the page still opens and dances');
    signal = true; await q.evaluate(async () => { const c = await caches.open("folk-dance-1"); for (const k of await c.keys()) if (/\/$/.test(k.url)) await c.put(k, new Response("old")); }); await q.reload();
    check(await q.evaluate(() => typeof state === "object" && !!state.c), 'with a signal, it\'s the website\'s own copy, not the kept one');
    await ctx.close();
  }

  // Sharing by link, opening one, the music menu and feedback (December 2026).
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }), q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(PAGE + '?notour'); await q.waitForTimeout(400);
    await q.click('#shareBtn'); await q.waitForTimeout(100);
    const link = await q.inputValue('#shareLink');
    check(/#dance=1[A-Za-z0-9_-]+$/.test(link) && link.length < 400, 'Share this dance: a link with the whole dance in it');
    const code = await q.evaluate(() => { const v = $('shareDots').querySelector('svg'), r = v.getBoundingClientRect(), n = +v.getAttribute('viewBox').split(' ')[2]; return { n, px: r.width, want: Contra.qrCode($('shareLink').value).flat().filter(Boolean).length, got: v.querySelector('path').getAttribute('d').split('M').length - 1, mail: decodeURIComponent($('shareMail').href) }; });
    check(code.px >= 200 && code.px / code.n >= 2.5 && code.got === code.want, `and a square code big enough for a phone's camera (${code.n - 8} dots across, ${Math.round(code.px)} px)`);
    check(code.mail.startsWith('mailto:') && code.mail.includes(link), 'and an email with the link in it');
    await q.click('#shareClose');
    await q.click('#musicOpen'); check(await q.isVisible('#musicBox') && await q.isVisible('#tune') && await q.isVisible('#tempo'), '♪ Music, beside Play, opens the music, the tune and the tempo');
    await q.selectOption('#musicMode', 'full');
    check(await q.evaluate(() => $('music').checked && $('melody').checked && /Music: on/.test($('musicOpen').textContent) && recall('contra.set.music') === 'on'), 'the music menu: melody and beat turns the music on, its button says so, and it is remembered');
    const heard = async v => { await q.selectOption('#musicMode', v); return q.evaluate(() => { const n = { tone: 0, fiddle: 0 }, was = tone, wasF = fiddle; tone = () => { n.tone++; }; fiddle = () => { n.fiddle++; }; if ($('music').checked) for (let b = 0; b < 16; b++) playBeat(b, 0, 2); tone = was; fiddle = wasF; return [n.tone > 0, n.fiddle > 0, $('musicMode').value].join(); }); };
    check((await heard('beat')) === 'true,false,beat' && (await heard('off')) === 'false,false,off' && (await heard('full')) === 'true,true,full', 'beat only has no melody, no music has neither, and melody and beat has both');
    const made = await q.evaluate(() => { const out = []; const was = tone, wasF = fiddle; tone = (m, w, l) => { out.push(m); }; fiddle = (m, w, l) => { out.push(m); };
      for (const o of $('tune').options) { $('tune').value = o.value; const n = out.length; for (let b = 0; b < 192; b++) playBeat(b, 0, 2); if (out.length - n < 200) return o.value; }
      tone = was; fiddle = wasF; return out.every(m => Number.isFinite(m) && m >= 36 && m <= 90) ? 'ok' : 'a note out of range'; });
    // A dance of 96 beats gets a 48-bar tune whichever is chosen, a jig for a jig, and any other dance a 32-bar one.
    const fits = await q.evaluate(() => { const was = $('danceText').value, out = [], ask = v => { $('tune').value = v; $('tune').dispatchEvent(new Event('change')); const t = tuneFor(0); return t ? t.id : 'own'; };
      loadDance(EXAMPLES[5]); out.push(...['soldier', 'haste', 'own', 'brush', 'medley'].map(ask)); ask('soldier'); out.push(/48 bars long, so it plays Chorus Jig/.test($('tuneAbout').textContent));
      loadDance(EXAMPLES[0]); out.push(/^A reel, played/.test($('tuneAbout').textContent), ...['soldier', 'brush', 'own', 'chorus'].map(ask)); ask('soldier'); $('danceText').value = was; build(); commit(true); return out.join(); });
    check(fits === 'chorus,brush,chorus,brush,chorus,true,true,soldier,haste,own,soldier', `the tune is always as long as the dance (${fits})`);
    check(made === 'ok', `every tune in the menu plays, bar by bar (${made})`);
    // 1x is 108 beats a minute, and the other speeds follow it; measured on the clock too.
    const speeds = await q.evaluate(() => [...$('speed').options].map(o => o.textContent.match(/\((\d+) bpm/)[1]).join(' '));
    check(speeds === '27 54 108 162 216', `the Speed menu runs from a usual 108 beats a minute (${speeds})`);
    const pace = await q.evaluate(async () => { seek(0); setPlaying(true); await new Promise(ok => setTimeout(ok, 500)); const t = state.t, w = performance.now(); await new Promise(ok => setTimeout(ok, 3000)); const r = (state.t - t) / (performance.now() - w) * 60000; setPlaying(false); return r; });
    check(Math.abs(pace - 108) < 4, `and it dances at that pace (${pace.toFixed(0)} beats a minute)`);
    await q.click('#menuOpen'); await q.click('#phoneMenu [data-go="feedbackOpen"]');
    await q.click('#fbSend'); check(/few words/.test(await q.textContent('#fbNote')), 'feedback: an empty message isn\'t sent');
    await q.fill('#fbText', 'The chain & the hey'); await q.waitForTimeout(50);
    const href = await q.getAttribute('#fbSend', 'href');
    check(/^https:\/\//.test(href) && decodeURIComponent(href.replace(/\+/g, ' ')).includes('The chain & the hey') && href.includes('%23dance%3D1'), 'feedback: the message and a link to the dance are filled in, ready to send');

    // A first visit, by link: the dance, in Watch, with a message instead of the tour.
    const ctx2 = await b.newContext({ viewport: { width: 1280, height: 860 } }), r = await ctx2.newPage(); r.setDefaultTimeout(8000);
    r.on('pageerror', e => errs.push(e.message));
    const mk = (pg, t) => pg.evaluate(t => location.origin + location.pathname + '#dance=' + Contra.packDance(t), t);
    const L1 = await mk(q, 'Made-up Reel\nby A Tester\n\nA1\n(16) Neighbors balance & swing\nA2\n(8) Circle left 3 places\n(8) Partners swing');
    await r.goto(L1); await r.waitForTimeout(1200);
    check(await r.evaluate(() => state.doc.title === 'Made-up Reel' && document.body.classList.contains('mode-watch') && $('tour').hidden && !$('sharedBar').hidden && !location.hash && $('sharedBack').hidden), 'opening a shared link shows that dance to watch, says who it\'s by, and doesn\'t start the tour over it');
    await r.click('#sharedSave'); await r.waitForTimeout(300);
    check(await r.evaluate(() => state.cardId && cardBox.has(state.cardId)), 'a shared dance can be saved to the card box');
    // Someone with a dance of their own that isn't saved: asked first, and can come back to it.
    await r.evaluate(() => { state.cardId = null; $('danceText').value = 'Mine\nA1\n(16) Partners balance & swing'; state.base = ''; store('contra.base', ''); store('contra.card', ''); state.sel = null; build(); commit(true); });
    await r.goto(L1); await r.waitForTimeout(500);
    check(await r.isVisible('#leaveDialog') && await r.evaluate(() => state.doc.title === 'Mine'), 'a shared link asks before replacing changes that aren\'t saved');
    if (await r.isVisible('#leaveDialog')) await r.click('#leaveDrop');
    await r.waitForTimeout(300); await r.click('#sharedBack'); await r.waitForTimeout(300);
    check(await r.evaluate(() => state.doc.title === 'Mine' && $('sharedBar').hidden), '"Back to my dance" brings it back');
    await r.goto(L1.slice(0, -4)); await r.waitForTimeout(300);
    check(/incomplete/.test(await r.textContent('#sharedText')) && await r.evaluate(() => state.doc.title === 'Mine'), 'a link cut short says so and changes nothing');
    // Back up and restore (Nicole): the settings and the dances in one file, brought back on another device; a file from
    // a stranger can only set what the page's own controls accept.
    {
      await q.evaluate(async () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); await saveDance(); $('trailLen').value = '5'; $('trailLen').dispatchEvent(new Event('change')); $('lines').value = '3'; $('lines').dispatchEvent(new Event('change')); store('contra.set.lines', '3'); setLook('barn', true); $('backupOpen').click(); await cardBox.ready(); });
      const n = await q.evaluate(() => cardBox.all().length), [dl] = await Promise.all([q.waitForEvent('download'), q.click('#bkSave')]), text = require('fs').readFileSync(await dl.path(), 'utf8');
      await r.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); $('backupOpen').click(); });
      const had = await r.evaluate(async () => { await cardBox.ready(); return cardBox.all().length; });
      await r.setInputFiles('#bkFile', { name: 'back.txt', mimeType: 'text/plain', buffer: Buffer.from(text) }); await r.waitForFunction(() => $('bkNote').textContent);
      const got = await r.evaluate(() => ({ cards: cardBox.all().length, trail: $('trailLen').value, lines: $('lines').value, look: document.documentElement.dataset.look, kept: recall('contra.set.trailLen') === '5' && recall('contra.look') === 'barn', on: new Set(state.c.dancers.map(d => d.line)).size, says: $('bkNote').textContent }));
      check(n > 0 && got.cards > had && got.trail === '5' && got.lines === '3' && got.on === 3 && got.look === 'barn' && got.kept, `Back up and restore: ${n} card(s) and the settings go in one file and come back on another device (${JSON.stringify(got)})`);
      const bad = await r.evaluate(() => { const was = JSON.stringify(mySettings()); const n = useSettings({ lines: '99', tempo: 'fast', tune: '<img>', flow: 'yes', theme: 'nope', constructor: 1, roleNames: '__proto__' }); return n === 0 && JSON.stringify(mySettings()) === was; });
      check(bad, 'a backup with settings that make no sense changes nothing');
      await r.evaluate(() => { setLook('dark', true); $('backupDialog').close(); });
    }
    // Shared text comes from strangers: nothing in it may run.
    const X = '<img src=x onerror=window.pwned=1>';
    await r.evaluate(() => { state.base = $('danceText').value; store('contra.base', state.base); });
    await r.goto(await mk(q, `${X}\nby ${X}\n\nPermission: ${X}\nFormationDetail: ${X}\nA1\n(8) neighbors swing ${X}\n(8) ${X}\nA2\n(8) partners swing || ${X}\n(8) hey ${X}`)); await r.waitForTimeout(500);
    if (await r.isVisible('#leaveDialog')) await r.click('#leaveDrop');
    await r.evaluate(async () => { const w = ms => new Promise(ok => setTimeout(ok, ms)); state.highlight = state.c.couples[0].id; showJourney(); $('nerdsBtn').click(); for (const m of ['call', 'edit', 'watch']) { setMode(m); await w(100); } $('checksOpen').click(); await w(400); for (const d of document.querySelectorAll('details')) d.open = true; await saveDance(); cardBox.open('box'); await w(400); });
    check(await r.evaluate(() => state.doc.title.includes('<img') && !window.pwned && !document.querySelector('img[src="x"]')), 'web code hidden in a shared dance is shown as plain words, never run');
    await ctx.close(); await ctx2.close();
  }
  }
  check(errs.length === 0, `no page errors ${errs.join(' | ')}`);
  await b.close(); server.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})();
