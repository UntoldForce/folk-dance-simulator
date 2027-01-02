// Shared by the browser tests: opens the simulator in a real browser, from a small local web server.
//   const { page, done, check } = await require('./page')();  const q = await page({ viewport: { width: 1360, height: 850 } });
// Most of the page's parts come when they're wanted (src/app/shared/parts.js). Here they're all fetched before a test begins, so that it can reach into any of them, and again after a reload.
const wholly = q => { for (const how of ['goto', 'reload']) { const go = q[how].bind(q); q[how] = async (...a) => { const r = await go(...a); await q.evaluate(() => (typeof parts === 'undefined' ? null : Promise.allSettled(Object.keys(window.PARTS || {}).map(n => parts.fetch(n))))); await q.waitForFunction(() => typeof later === 'undefined' || later.done); return r; }; } return q; };
module.exports = async () => {
  const { chromium, devices } = require('playwright');
  const site = await require('./server')();
  const b = await chromium.launch(), errs = [], { url } = site;
  let failures = 0;
  const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
  // Most of the page's parts come when they're wanted: see `wholly` below.
  // `{ later: true }` leaves them to come as they do for a visitor (tests/loading-browser.js).
  // A new visitor's page (its own saved settings), with the tour out of the way. The floor starts flat, as most tests want it: `{ first: true }` leaves it as a visitor finds it (3D, with the tour).
  const page = async (opts = { viewport: { width: 1360, height: 850 } }, { first, later } = {}) => {
    const ctx = await b.newContext(opts); if (!first) await ctx.addInitScript(() => { try { localStorage.setItem('contra.3dfirst', 'yes'); if (localStorage.getItem('contra.set.view3d') == null) localStorage.setItem('contra.set.view3d', 'off'); } catch (e) {} });
    const q = await ctx.newPage(); q.setDefaultTimeout(8000); q.setDefaultNavigationTimeout(30000);
    q.on('pageerror', e => errs.push(e.message));
    if (!later) wholly(q);
    await q.goto(url + (first ? '' : '?notour')); await q.waitForFunction(() => window.Contra !== undefined || typeof floorDance !== 'undefined'); await q.waitForTimeout(500);
    // Drag from the middle of something by so many pixels.
    q.pull = async (sel, dx, dy, at) => {
      const r = await q.locator(sel).first().boundingBox(), x = r.x + (at ? at[0] : r.width / 2), y = r.y + (at ? at[1] : r.height / 2);
      await q.mouse.move(x, y); await q.mouse.down(); await q.mouse.move(x + dx / 2, y + dy / 2); await q.mouse.move(x + dx, y + dy, { steps: 3 }); await q.mouse.up(); await q.waitForTimeout(150);
    };
    q.box = sel => q.locator(sel).first().boundingBox();
    return q;
  };
  const done = async () => {
    check(errs.length === 0, `no page errors ${errs.join(' | ')}`);
    await b.close(); site.close();
    console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
    process.exit(failures ? 1 : 0);
  };
  return { page, done, check, devices };
};
module.exports.wholly = wholly;
