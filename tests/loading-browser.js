// How the page opens: little is sent at first, and everything else comes when somebody uses it (src/app/shared/parts.js; docs/DESIGN.md, "Opening quickly").
//   node tests/loading-browser.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), root = path.join(__dirname, '..');
const MOST = 560;   // KB sent before anybody can see the dancers, the hall not counted. If this fails, something has been added to the part everybody waits for that could come later: see DESIGN.md before raising it.
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), asked = [], errs = []; let off = null, other = null, signal = true, failures = 0;
  const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
  const site = await require('./server')({ on: (req, res) => { const at = req.url.split('?')[0].slice(1); asked.push(at); if (!signal) { req.socket.destroy(); return false; } if (off && off.test(at)) { res.statusCode = 503; res.end(); return false; } if (other && other.test(at)) { res.setHeader('content-type', 'text/javascript'); res.end(fs.readFileSync(path.join(root, at), 'utf8').replace(/^parts\.check\('([\w-]+)', '\w+'\)/, "parts.check('$1', 'newer')")); return false; } } });
  const parted = () => asked.filter(a => a.startsWith('parts/')).map(a => a.slice(6, -3)), page = async ({ set = {}, query = '?notour' } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 820 } }); await ctx.addInitScript(s => { try { for (const k in s) if (localStorage.getItem(k) == null) localStorage.setItem(k, s[k]); } catch (e) {} }, { 'contra.3dfirst': 'yes', ...set });
    const q = await ctx.newPage(); q.setDefaultTimeout(15000); q.setDefaultNavigationTimeout(40000); q.on('pageerror', e => errs.push(e.message)); asked.length = 0; await q.goto(site.url + query); await q.waitForFunction(() => later.done); return q; };
  const has = (q, n) => q.evaluate(n => parts.has(n), n), here = (q, n) => q.waitForFunction(n => parts.has(n), n), pill = q => q.evaluate(() => ($('fetching').hidden ? '' : $('fetching').textContent));

  // What's sent.
  const kb = zlib.gzipSync(fs.readFileSync(path.join(root, 'index.html')), { level: 9 }).length / 1024; check(kb < MOST, `the page is ${kb.toFixed(0)} KB to send (${MOST} at most)`);
  const q = await page(); check(parted().join() === 'hall-glenEcho', `and the only other thing fetched is the hall they're in (${parted().join(', ')})`);
  check(await q.evaluate(() => floor3.on && floor3.renderer.ready && $('pool').children.length > 5 && hallHere(settings.hall) === 'glenEcho'), 'the dancers are in it, and the list of moves is made once they are');
  await q.evaluate(() => settings.set('hall', 'nelson')); await here(q, 'hall-nelson'); check(await q.evaluate(() => hallHere('nelson') === 'nelson') && parted().join() === 'hall-glenEcho,hall-nelson', 'another hall is fetched when it\'s chosen, and no others');
  await q.evaluate(() => settings.set('hall', 'plain')); await q.reload(); await q.waitForFunction(() => later.done); check(parted().length === 2, 'on a plain floor no hall is fetched'); await q.context().close();
  { const f = await page({ set: { 'contra.set.view3d': 'off' } }); check(parted().length === 0, `nor in the flat view (${parted().join()})`); await f.evaluate(() => settings.set('view3d', true)); await here(f, 'hall-glenEcho'); check(await f.evaluate(() => hallHere('glenEcho') === 'glenEcho'), 'but it comes when the view turns 3D'); await f.context().close(); }

  // Everything that's in a part, opened the way people open it.
  const OPENS = [
    ['map', 'the dance map', q => q.click('#mapBtn'), () => $('mapDialog').open],
    ['moves', 'the move editor', q => q.click('#modeMoves'), () => $('mvList').children.length > 0],
    ['music', 'the Music page', q => q.click('#modeMusic'), () => $('musicPage').offsetHeight > 100 && $('muHome').offsetHeight > 0],
    ['nerds', 'Stats for nerds', q => q.evaluate(() => $('nerdsBtn').click()), () => !$('nerds').hidden],
    ['people', 'My dancers', q => q.evaluate(() => $('menuFolk').click()), () => $('folkDialog').open],
    ['waltz', 'Waltz Break!', q => q.evaluate(() => $('waltzOpen').click()), () => waltz.on],
  ];
  const fresh = []; for (const [n, name, open, seen] of OPENS) fresh.push(await (async () => { const q = await page(), before = await has(q, n); await open(q); const ok = await q.waitForFunction(seen).then(() => true, () => false); await q.waitForTimeout(300); const say = await pill(q); await q.context().close(); return [name, !before && ok && !say]; })());
  for (const [name, ok] of fresh) check(ok, `${name} is fetched and opens the first time it's pressed`);
  { const w = await page({ query: '?notour#waltz' }); check(await w.waitForFunction(() => parts.has('waltz') && waltz.on).then(() => true, () => false), 'a link to Waltz Break! opens it'); await w.context().close(); }
  { const m = await page({ set: { 'contra.mode': 'moves' } }); check(await m.waitForFunction(() => parts.has('moves') && $('mvList').children.length > 0).then(() => true, () => false), 'and so does a page that was left on Moves'); await m.context().close(); }

  // When something doesn't come.
  off = /parts\/(map|hall-nelson)/; const r = await page(); await r.click('#mapBtn'); await r.waitForFunction(() => /couldn’t be fetched/.test($('fetching').textContent)); check(!await has(r, 'map') && !await r.evaluate(() => $('mapDialog').open) && !await r.getAttribute('#mapBtn', 'aria-busy'), `with no connection it says so: “${await pill(r)}”`);
  await r.evaluate(() => settings.set('hall', 'nelson')); await r.waitForFunction(() => /couldn’t be fetched/.test($('hallNote').textContent)); check(await r.evaluate(() => hallHere('nelson') === 'glenEcho' && floor3.renderer.ready), 'a hall that doesn\'t come leaves them dancing in the one before, and the menu says why');
  off = null; await r.click('#mapBtn'); await r.waitForFunction(() => parts.has('map') && $('mapDialog').open); check(true, 'pressed again with a connection, it opens'); await r.waitForTimeout(5200); await r.waitForFunction(() => hallHere('nelson') === 'nelson'); check(await r.evaluate(() => !/couldn’t/.test($('hallNote').textContent)), 'and the hall comes by itself'); await r.context().close();
  off = /hall-/; const p = await page(); await p.waitForFunction(() => draw.shown); check(await p.evaluate(() => hallHere('glenEcho') === 'plain'), 'a page whose hall doesn\'t come opens on a plain floor'); await p.context().close(); off = null;
  other = /parts\/(map|hall-nelson)/; const v = await page(); await v.click('#mapBtn'); await v.waitForFunction(() => /newer version/.test($('fetching').textContent)); check(await v.locator('#fetching button').isVisible() && !await has(v, 'map'), `a part from a newer version of the page isn't used: “${await pill(v)}”`);
  await v.evaluate(() => settings.set('hall', 'nelson')); await here(v, 'hall-nelson'); other = null; check(true, 'but a hall is'); errs.splice(0, errs.length, ...errs.filter(e => !/is from another version/.test(e))); await v.click('#fetching button'); await v.waitForFunction(() => typeof later !== 'undefined' && later.done); await v.click('#mapBtn'); await here(v, 'map'); check(true, 'Reload puts that right'); await v.context().close();

  // The dancers people make are kept as they were, whether or not what draws them has come.
  { const d = await page(); await d.evaluate(() => $('menuFolk').click()); await d.waitForFunction(() => $('folkDialog').open); const kept = await d.evaluate(() => { folks.put({ id: Folk.newId(), name: 'Ash', look: Folk.random() }); return recall('contra.folk'); }).catch(e => String(e)); check(/"dancers":\[\{/.test(kept), 'somebody makes a dancer');
    off = /people/; await d.reload(); await d.waitForFunction(() => later.done); await d.evaluate(() => { runText(); settings.set('clothes', settings.clothes); }); await d.waitForTimeout(300); check(!await has(d, 'people') && await d.evaluate(() => recall('contra.folk')) === kept, 'with no connection the next time, they\'re still kept as they were'); off = null;
    await d.reload(); await here(d, 'people'); await d.waitForTimeout(300); check(await d.evaluate(() => recall('contra.folk')) === kept && await d.evaluate(() => folks.all().length) === JSON.parse(kept).dancers.length, 'and with one, they dance again'); await d.context().close(); }

  // What the page knows about a hall before it has come is what the hall says itself.
  { const h = await page(); const facts = () => h.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(HALLS).map(([id, f]) => [id, Object.fromEntries(Object.entries(f).filter(([k]) => !['dark', 'pet', 'build', 'name'].includes(k)).map(([k, v]) => [k, typeof v === 'function' || v]).sort())])))), a = JSON.parse(await facts()), order = await h.evaluate(() => [...$('hall').options].map(o => o.value).join());
    await h.evaluate(async () => { for (const n of Object.keys(PARTS)) await parts.fetch(n); }); const z = JSON.parse(await facts()), wrong = Object.keys(z).filter(id => JSON.stringify(a[id]) !== JSON.stringify(Object.fromEntries(Object.keys(a[id] || {}).map(k => [k, z[id][k]])))), less = Object.keys(z).flatMap(id => ['W', 'L', 'H', 'apron', 'about'].filter(k => z[id][k] !== undefined && !(a[id] && k in a[id])).map(k => `${id}.${k}`));
    check(Object.keys(a).length === Object.keys(z).length && !wrong.length && !less.length, `the facts of all ${Object.keys(z).length} halls are right before they're fetched ${[...wrong, ...less].join(', ')}`); check(await h.evaluate(() => Object.keys(HALLS).every(id => HALLS[id].build || HALLS[id].scene)) && order.split(',').length === Object.keys(z).length + 1, 'every one can be fetched, and is in the menu');
    await h.context().close(); }

  // Kept for when there's no signal (sw.js).
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 820 } }); await ctx.addInitScript(() => localStorage.setItem('contra.3dfirst', 'yes')); const s = await ctx.newPage(); s.on('pageerror', e => errs.push(e.message)); await s.goto(site.url + '?notour&offline');
    const kept = () => s.evaluate(async () => (await (await caches.open('folk-dance-1')).keys()).map(k => new URL(k.url)).filter(u => u.pathname.includes('/parts/')).map(u => u.pathname.split('/').pop().slice(0, -3)).sort()); let list = []; for (let i = 0; i < 40 && list.length < 7; i++) { await s.waitForTimeout(500); list = await kept(); }
    check(list.join() === 'hall-glenEcho,map,moves,music,nerds,people,waltz', `once the page has been open a while, the rest of it is kept too, with the halls they've been in (${list.join()})`);
    asked.length = 0; await s.reload(); await s.waitForFunction(() => later.done); await s.click('#mapBtn'); await here(s, 'map'); check(!parted().length, `and isn't fetched again (${parted().join()})`); await s.keyboard.press('Escape');
    // (An older version of a part goes when a new one is kept.)
    await s.evaluate(async () => { const c = await caches.open('folk-dance-1'), k = (await c.keys()).find(k => k.url.includes('/parts/nerds')); await c.put(k.url.replace(/v=.*/, 'v=old'), new Response('old')); await c.delete(k); await fetch(k.url).then(r => r.text()); }); check((await kept()).filter(n => n === 'nerds').length === 1, 'only the newest version of each is kept');
    await s.click('#menuOpen, #menuBtn').catch(() => {}); check(await s.evaluate(() => !$('hallsKeepRow').hidden), 'the menu offers to keep every hall'); await s.evaluate(() => $('hallsKeep').click()); await s.waitForFunction(() => $('hallsKeep').hidden, null, { timeout: 30000 }); const all = (await kept()).filter(n => n.startsWith('hall-')).length, n = await s.evaluate(() => Object.keys(HALLS).length); check(all === n, `and keeps them (${all} of ${n}): “${await s.textContent('#hallsKept')}”`);
    signal = false; site.server.closeAllConnections(); await s.reload(); await s.waitForFunction(() => later.done); await s.evaluate(() => settings.set('hall', 'avalon')); await here(s, 'hall-avalon'); await s.click('#modeMusic'); await here(s, 'music'); check(await s.evaluate(() => floorDance.danced.dancers.length > 0), 'with no signal the page opens, in any hall, with the Music page'); signal = true; await ctx.close(); }

  // All in one file (tools/build.js --whole): nothing is ever fetched.
  { const w = await b.newPage(); w.on('pageerror', e => errs.push(e.message)); const whole = await require('./server')({ page: require('./whole'), on: req => { asked.push(req.url.split('?')[0].slice(1)); } }); asked.length = 0; await w.goto(whole.url + '?notour'); await w.waitForFunction(() => later.done); await w.click('#mapBtn'); await w.waitForFunction(() => $('mapDialog').open); check(!parted().length && await w.evaluate(() => $('hallsKeepRow').hidden && !!HALLS.avalon.build && parts.has('map')), 'a page that\'s all one file has everything in it'); whole.close(); }

  check(errs.length === 0, `no page errors ${errs.join(' | ')}`); await b.close(); site.close(); console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed'); process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
