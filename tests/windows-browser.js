// Windows (Ryan): every panel and window can be moved, resized and closed, on a computer and on a phone. Run: node tests/windows-browser.js
(async () => {
  const { page, done, check, devices } = await require('./page')();
  const q = await page();
  const h = sel => q.box(sel).then(r => Math.round(r.height)), wide = sel => q.box(sel).then(r => Math.round(r.width));
  // A laptop's screen isn't tall (Ryan: "the dance floor is far too small"): each bar is one line, every row of moves is on the screen, the floor gets its share, and nothing is lost: what isn't in the play bar is under More.
  { const z = await page({ viewport: { width: 1536, height: 735 } }), bad = [], seen = []; await z.evaluate(() => { setPlaying(false); settings.set('view3d', false); });
    const six = await z.evaluate(() => EXAMPLES.findIndex(t => /Penguin Pam/.test(t))), loose = ['nerdsBtn', 'nextEnd', 'hands', 'loop', 'viewJourney'];
    for (const [w, h, part] of [[1536, 735, 0.44], [1366, 620, 0.35], [1280, 600, 0.35], [1100, 700, 0.35], [1005, 700, 0.35], [1440, 800, 0.4], [1920, 970, 0.4]]) { await z.setViewportSize({ width: w, height: h }); for (const [which, n] of [[0, 4], [six, 6]]) for (const mode of ['edit', 'watch', 'call']) {
      await z.evaluate(([which, mode]) => { loadDance(EXAMPLES[which]); setMode(mode); }, [which, mode]); await z.waitForTimeout(160);
      const r = await z.evaluate(loose => { const b = e => $(e).getBoundingClientRect(), H = s => document.querySelector(s).offsetHeight; return { top: H('.topbar'), bar: H('.tbar'), floor: H('.floorwrap'), low: b('timeline').bottom, n: document.querySelectorAll('.rows .prow').length, wide: document.querySelector('.tbar').scrollWidth - document.querySelector('.tbar').clientWidth, out: document.documentElement.scrollWidth - innerWidth, tight: $('rows').classList.contains('tight'), times: $('passStrip').clientWidth, name: $('nowBtn').offsetWidth, lost: loose.filter(id => !b(id).width && !($('tbPop').contains($(id)) && b('tbMore').width)) }; }, loose);
      if (r.top > 40 || r.bar > 40 || r.wide > 1 || r.out > 0 || r.low > h || r.n !== n || r.times < 100 || r.lost.length || r.name < 30 || r.floor < h * (n === 6 ? part - 0.02 : part) || (r.tight && w > 1200)) bad.push(`${w}×${h} ${mode} ${n}: ${JSON.stringify(r)}`); if (mode === 'edit') seen.push(`${w}×${h}: ${r.floor}`); } }
    check(!bad.length, `On a screen that isn’t tall, one line for each bar, every row of moves, and room for the floor (${seen.join(', ')}) ${bad.slice(0, 3).join(' ')}`);
    await z.setViewportSize({ width: 1366, height: 620 }); await z.evaluate(() => { loadDance(EXAMPLES[0]); setMode('edit'); }); await z.waitForTimeout(200); await z.click('#tbMore'); const r = await z.evaluate(() => { const b = $('tbPop').getBoundingClientRect(); return b.width > 100 && b.top >= 0 && b.bottom <= innerHeight && b.right <= innerWidth && $('tbPop').contains(document.activeElement); });
    await z.click('#hands'); const hands = await z.evaluate(() => !settings.hands && !$('tbPop').hidden); await z.click('#hands'); await z.click('#viewJourney'); check(r && hands && await z.isHidden('#tbPop') && await z.isVisible('#journeyView'), 'More opens beside its button, and what’s in it works'); await z.click('#tbMore'); await z.click('#viewParts');
    await z.click('#tbMore'); await z.keyboard.press('Escape'); const esc = await z.isHidden('#tbPop') && await z.evaluate(() => document.activeElement === $('tbMore')); await z.click('#tbMore'); await z.mouse.click(300, 200); check(esc && await z.isHidden('#tbPop'), 'Escape closes it, and so does a click anywhere else');
    await z.setViewportSize({ width: 1920, height: 1080 }); await z.evaluate(() => setMode('watch')); await z.waitForTimeout(250); check(await z.isHidden('#tbMore') && await z.isVisible('#nerdsBtn') && await z.evaluate(() => document.querySelector('.passrow').parentElement === $('timeline')), 'On a big screen it’s all in the bar, as before'); await z.close(); }

  // The bars that share out the room.
  await q.click('#modeEdit'); await q.waitForTimeout(200);
  const f0 = await h('.floorwrap'), t0 = await h('.ptrack');
  await q.pull('#splitFloor', 0, -80);
  check(await h('.floorwrap') < f0 - 40 && await h('.ptrack') > t0 + 10, `dragging the bar under the floor up makes the moves taller and the floor shorter (moves ${t0} to ${await h('.ptrack')})`);
  await q.pull('#splitFloor', 0, 200);
  const small = await h('.ptrack');
  check(small < t0 && small >= 38, `and dragging it down does the opposite (moves ${small})`);
  check(await q.evaluate(() => [...document.querySelectorAll('.fblk')].every(b => { const w = b.querySelector('.words'); return w.offsetHeight <= b.clientHeight; })), 'the names still fit in the shortest rows');
  await q.pull('#splitFloor', 0, 260);
  check(await q.isHidden('#rows') && await q.isVisible('#play') && await q.isVisible('#rowsOpen'), 'pulled right down, the moves close; the play buttons stay');
  await q.click('#rowsOpen'); check(await q.isVisible('#rows'), '"Show the moves" brings them back');
  await q.locator('#splitFloor').dblclick(); await q.waitForTimeout(150);
  check(Math.abs(await h('.ptrack') - t0) < 2, 'a double-click on the bar puts it back');
  const s0 = await wide('.side'); await q.pull('#splitSide', -100, 0);
  check(Math.abs(await wide('.side') - s0 - 100) < 4, `the bar beside the editor makes it wider (${s0} to ${await wide('.side')})`);
  await q.focus('#splitSide'); await q.keyboard.press('ArrowRight'); await q.waitForTimeout(100);
  check(Math.abs(await wide('.side') - s0 - 76) < 5, 'and so do the arrow keys');
  // The editor comes loose, is kept there, and goes back.
  await q.pull('.side .wingrip', -300, 90);
  const e1 = await q.box('.side'), stage = await wide('.stage');
  check(await q.evaluate(() => document.querySelector('.side').classList.contains('win-free')) && stage > 1200, 'moved by its grip, the editor floats and the floor takes the room');
  await q.pull('.side', 60, 0, [e1.width - 3, 200]);
  check(Math.abs(await wide('.side') - e1.width - 60) < 4, 'its right edge resizes it');
  await q.reload(); await q.waitForTimeout(700);
  const e2 = await q.box('.side');
  check(Math.abs(e2.x - e1.x) < 3 && Math.abs(e2.y - e1.y) < 3 && Math.abs(e2.width - e1.width - 60) < 4, 'where a window was left is remembered');
  await q.setViewportSize({ width: 1100, height: 700 }); await q.waitForTimeout(300);
  const e3 = await q.box('.side .wingrip');
  check(e3.x >= 0 && e3.x < 1100 && e3.y >= 0 && e3.y < 690, 'in a smaller window it stays within reach');
  await q.setViewportSize({ width: 1360, height: 850 }); await q.waitForTimeout(250);
  await q.click('.side .winx'); check(await q.isHidden('.side') && await q.evaluate(() => document.body.classList.contains('mode-watch')), 'its ✕ closes it');
  await q.click('#modeEdit'); await q.waitForTimeout(150); await q.click('.side .winback'); await q.waitForTimeout(150);
  check(await wide('.stage') < 1000, '⤺ docks it again');
  // The menu: one window, every setting on a page of its own kind, each with its name and a way to change it.
  { const seen = await q.evaluate(async () => {
      const out = { pages: 0, empty: [], ids: [] }; openMenu('');
      for (const k of Object.keys(MENU_PAGES)) { openMenu(k); out.pages++; const s = document.querySelector(`#menu [data-for="${k}"]`);
        for (const o of s.querySelectorAll('.opt:not([hidden])')) { const c = o.querySelector('input, select, button'), n = o.querySelector('b'); if (!c || !c.offsetWidth || !n || !n.textContent.trim()) out.empty.push(k + ': ' + o.textContent.trim().slice(0, 20)); else out.ids.push(c.id || c.dataset.go); } }
      $('menu').close(); return out; });
    check(seen.pages === 7 && !seen.empty.length && new Set(seen.ids).size === seen.ids.length && seen.ids.length >= 22, `the menu: ${seen.pages} sections, ${seen.ids.length} settings, each with a name and a control ${seen.empty.join(', ')}`);
    const icons = await q.evaluate(() => [...document.querySelectorAll('[data-ic]')].filter(e => !e.querySelector('svg.ic path') || !UI_ICONS[e.dataset.ic]).length);
    check(!icons, 'every button in the menu and the top bar has an icon from the one set'); }
  // Everything else: grip, ✕, and it moves.
  const names = await q.evaluate(() => { const out = []; for (const w of Object.values(WINS)) { const e = w.el, x = e.querySelector('[aria-label="Close"], .winx, #nerdClose'); if (!e.querySelector('.wingrip') || !x) out.push(w.name); } return { bad: out, n: Object.keys(WINS).length, dialogs: [...document.querySelectorAll('dialog')].filter(d => !d.dataset.win).map(d => d.id) }; });
  check(!names.bad.length && !names.dialogs.length, `all ${names.n} windows have a grip and a ✕ ${[...names.bad, ...names.dialogs].join(', ')}`);
  for (const [open, id] of [['menuOpen', 'menu'], ['checksOpen', 'checksDialog'], ['helpOpen', 'helpDialog'], ['refsOpen', 'refsDialog'], ['dancesOpen', 'cardBox'], ['feedbackOpen', 'feedbackDialog'], ['backupOpen', 'backupDialog'], ['nerdsBtn', 'nerds']]) {
    await q.evaluate(i => $(i).click(), open); await q.waitForTimeout(120);
    const a = await q.box('#' + id); await q.pull(`#${id} .wingrip`, a.x > 300 || a.width > 1000 ? -120 : 120, 40);
    const c = await q.box('#' + id), moved = Math.abs(Math.abs(c.x - a.x) - 120) < 4;
    await q.pull('#' + id, -40, -50, [c.width - 5, c.height - 5]);
    const d = await q.box('#' + id), sized = c.width - d.width > 30 && c.height - d.height > 40;
    await q.locator(`#${id} [aria-label="Close"], #${id} [aria-label^="Close stats"]`).first().click();
    check(moved && sized && await q.isHidden('#' + id), `${id}: moves, resizes and closes (${Math.round(c.x - a.x)}, ${Math.round(c.width - d.width)} × ${Math.round(c.height - d.height)})`);
  }
  // Help sits beside the dance: the dance can be played while it's open, and Escape closes the window in front only.
  await q.evaluate(() => { $('menuOpen').click(); $('helpOpen').click(); }); await q.waitForTimeout(100);
  await q.keyboard.press('Escape');
  check(await q.evaluate(() => !$('helpDialog').open && $('menu').open), 'Escape closes the window in front, and leaves the one behind');
  await q.evaluate(() => $('winReset').click()); await q.waitForTimeout(200);
  check(await q.evaluate(() => !document.querySelector('.win-free') && !Object.keys(localStorage).some(k => /^contra\.win\./.test(k) && localStorage[k] && localStorage[k] !== '{}')), '"Put every window back" does');
  // A phone.
  const p = await page({ ...devices['iPhone 13'] }), ph = sel => p.box(sel).then(r => Math.round(r.height));
  const g0 = await ph('.floorwrap'); await p.pull('#splitFloor', 0, -120);
  check(Math.abs(await ph('.floorwrap') - g0 + 120) < 6, `phone: the bar under the floor resizes it (${g0} to ${await ph('.floorwrap')})`);
  await p.evaluate(() => $('menuOpen').click()); await p.waitForTimeout(100);
  await p.pull('#menu h2', 0, 300); const m = await p.box('#menu');
  check(m.y > 250 && Math.abs(m.y + m.height - p.viewportSize().height) < 3, 'phone: a window’s title pulls it down, to see the dance behind it');
  await p.pull('#menu h2', 0, 330); check(await p.isHidden('#menu'), 'phone: all the way down closes it');
  await p.click('#menuOpen'); await p.waitForTimeout(80); const list = await p.isVisible('#menu .menunav') && await p.isHidden('#menu .menupages');
  await p.click('#menu [data-page="music"]'); await p.waitForTimeout(80);
  check(list && await p.isVisible('#tune') && await p.isHidden('#menu .menunav') && await p.textContent('#menuTitle') === 'Music', 'phone: the menu is a list; a section opens in its place');
  await p.click('#menuBack'); check(await p.isVisible('#menu .menunav'), 'phone: and ‹ goes back to the list'); await p.click('#menuClose');
  check(await p.evaluate(() => document.documentElement.scrollWidth) <= p.viewportSize().width, 'phone: nothing sticks out sideways');
  await done();
})();
