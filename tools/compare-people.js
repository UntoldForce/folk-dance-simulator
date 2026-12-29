// Draws the dancers as they were before a change and as they are now, and says which pictures differ: in 3D and on the flat floor, in clothes, hats and made
// dancers, in every hold, followed, dragged round and zoomed, in Learn, the move editor and Waltz Break!. For work that mustn't change what people see.
// The halls have a tool of their own (compare-halls.js), and so does how everyone dances (tests/recording.js).
// Run: node tools/compare-people.js [what to compare with] [folder for the pictures]    (as compare-halls.js)
//      TIME=1 node tools/compare-people.js    says how long a picture takes to draw instead, before and now
const fs = require('fs'), path = require('path'), was = process.argv[2] || 'origin/main', out = process.argv[3] || path.join(require('os').tmpdir(), 'people');
const dances = Object.fromEntries(fs.readdirSync(path.join(__dirname, '..', 'dances')).map(f => [f.replace('.txt', ''), fs.readFileSync(path.join(__dirname, '..', 'dances', f), 'utf8')]));

// In the page: `cmpPut` sets the page up through its own controls, as a person would; `cmpShow` shows a dance and gives the picture on the floor.
const kit = () => {
  let seed = 1; const real = Math.random; window.cmpSteady = f => { seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; try { return f(); } finally { Math.random = real; } };
  window.cmpNow = () => (typeof floorDance === 'undefined' ? { c: state.c, couple: state.highlight } : { c: floorDance.danced, couple: floorDance.couple });   // (`state`: how it was before step 7)
  window.cmpPut = q => { for (const [id, v] of Object.entries(q)) { const e = $(id), k = typeof v === 'boolean' ? 'checked' : 'value'; if (e[k] !== v) { e[k] = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); } } };
  window.cmpPics = (...els) => els.map(e => ({ url: e.toDataURL(), flat: !!e.getContext('2d') }));
  window.cmpFloor = () => { if (!floor3.on) { draw(); return cmpPics(canvas); } floor3.show(true); draw(); return cmpPics(floor3.cv, floor3.cv.nextElementSibling); };
  window.cmpShow = async ({ dance, beat = 20, set = {}, view, three = true, follow = null, wear, zoom = 1, look = 'dark' }) => {
    setMode('watch'); setPlaying(false); if (dance !== window.cmpDance) { loadDance(dance); window.cmpDance = dance; setPlaying(false); }
    cmpPut({ gfx: 'standard', shine: 'usual', hall: 'plain', hallNight: false, hats: 'none', pet: false, fives: true, hands: true, feet: true, whoTags: false, trailLen: '3', ...set }); setLook(look);
    clothes.wear({ set: 'mix', lark: {}, robin: {}, one: {}, roles: false, ...wear }); if (floor3.on !== three) $('view3dBtn').click(); setZoom(1); if (!three && zoom > 1) setZoom(zoom);
    const now = cmpNow(); if ((now.couple || null) !== (follow == null ? null : now.c.dancers[follow].couple)) followDancer(follow == null ? null : now.c.dancers[follow]); if (three) { floor3.look(view || 'hall'); if (zoom !== 1) floor3.nearer(zoom); }
    seek(beat); for (let i = 0; i < 90 && folks.all().length && three; i++) { floor3.show(true); draw(); await new Promise(r => setTimeout(r, 12)); if (!folkQueue.size && i > 8) break; } return cmpFloor();
  };
};
const D = dances, SHOTS = {
  // The dance itself, in each hold, in 3D from each place.
  'swing': { dance: D.butter, beat: 12 }, 'from the stage': { dance: D.butter, beat: 24.6, view: 'caller' }, 'from above': { dance: D.butter, beat: 37.3, view: 'above' }, 'through their eyes': { dance: D.butter, beat: 41, view: 'eyes', follow: 3 },
  'chain and hey': { dance: D.butter, beat: 51.5, zoom: 2 }, 'heads in the hall': { dance: D['gayes-groove'], beat: 29.2, set: { hall: 'nelson' } }, 'a wave': { dance: D['short-waves-test'], beat: 6.4, zoom: 1.6 }, 'a square': { dance: D['square-test'], beat: 14.3 }, 'a square in a hall across': { dance: D['square-test'], beat: 9, set: { hall: 'wightman' } },
  'a circle mixer': { dance: D['circle-mixer-test'], beat: 22 }, 'a triplet by night': { dance: D['triplet-test'], beat: 30, set: { hall: 'avonworth', hallNight: true } }, 'lines across the hall': { dance: D.butter, beat: 18, set: { hall: 'wightman' } }, 'at sea': { dance: D.butter, beat: 65, set: { hall: 'kalmarNyckel' } }, 'the door': { dance: D.butter, beat: 65, view: 'door', set: { hall: 'guidingStar' } },
  // Clothes and hats.
  ...Object.fromEntries(['ceilidh', 'barn', 'garden', 'morris', 'twirl', 'trousers', 'ball'].map(set => [`clothes, ${set}`, { dance: D.butter, beat: 13.4, zoom: 1.8, wear: { set } }])),
  'clothes chosen one by one': { dance: D.butter, beat: 60, zoom: 1.8, wear: { lark: { kind: 'kilt', head: 'cowboy', legs: 'knee' }, robin: { kind: 'dress', topPat: 'stripes', head: 'crown', over: 'vest' } } }, 'in their role’s colours': { dance: D.butter, beat: 13.4, wear: { roles: true } },
  ...Object.fromEntries(['santa', 'elf', 'party', 'mixed'].map(hats => [`hats, ${hats}`, { dance: D.butter, beat: 33, zoom: 1.5, set: { hats } }])),
  // The people on the floor being followed, tagged, dragged round, in every fineness.
  'followed, with trails': { dance: D.butter, beat: 45.5, follow: 2, set: { trailLen: '3', whoTags: true }, zoom: 1.7 }, 'high fives': { dance: D.butter, beat: 4.0, zoom: 1.6 }, 'simple': { dance: D.butter, beat: 12, set: { gfx: 'simple' } }, 'high, in a hall': { dance: D.butter, beat: 12, set: { gfx: 'high', hall: 'nelson' } }, 'best, at night': { dance: D.butter, beat: 12, set: { gfx: 'best', hall: 'glenEcho', hallNight: true } }, 'high, plain floor': { dance: D.butter, beat: 12, set: { gfx: 'high' } }, 'matte': { dance: D.butter, beat: 12, set: { shine: 'matte', hall: 'nelson' } }, 'mirror': { dance: D.butter, beat: 12, set: { shine: 'polished', hall: 'nelson' } }, 'light theme': { dance: D.butter, beat: 12, look: 'light' },
  // The flat floor.
  'flat': { dance: D.butter, beat: 12, three: false }, 'flat, followed': { dance: D.butter, beat: 45.5, three: false, follow: 2, set: { trailLen: '3', whoTags: true } }, 'flat, zoomed': { dance: D.butter, beat: 45.5, three: false, follow: 4, zoom: 2 }, 'flat, hats': { dance: D.butter, beat: 33, three: false, set: { hats: 'mixed' } }, 'flat, without feet': { dance: D.butter, beat: 29.7, three: false, set: { feet: false } }, 'flat, square': { dance: D['square-test'], beat: 14.3, three: false }, 'flat, band at the side': { dance: D.butter, beat: 20, three: false, set: { hall: 'wightman' } }, 'flat, light theme': { dance: D.butter, beat: 12, three: false, look: 'light' }, 'flat, high fives': { dance: D.butter, beat: 4, three: false },
};

(async () => {
  const s = await require('./side-by-side')({ was, out }), open = async () => { const two = await s.pair(); await Promise.all(two.map(q => q.evaluate(`(${kit})()`))); return two; };
  if (process.env.TIME) {
    const two = await open(), rows = [], names = ['swing', 'heads in the hall', 'high, in a hall', 'flat'];
    // (Turn about, so that whatever else the machine is doing slows both alike. The middle one of many goes: how long the page itself works on a picture, and how long until it's really drawn.)
    for (const n of names) { for (const q of two) { await q.evaluate(o => cmpShow(o), { ...SHOTS[n], dance: SHOTS[n].dance }); } const got = [[], []];
      for (let i = 0; i < 5; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) got[k].push(...await two[k].evaluate(() => { const gl = floor3.on && floor3.cv.getContext('webgl'), out = [], px = new Uint8Array(4); for (let j = 0; j < 7; j++) { seek((j * 9.17 + 5) % cmpNow().c.total); const a = performance.now(); draw(); const b = performance.now(); if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.push([b - a, performance.now() - a]); } return out; }));
      const mid = (v, j) => v.map(x => x[j]).sort((a, b) => a - b)[v.length >> 1].toFixed(1); rows.push(`${n.padEnd(20)} working it out ${mid(got[0], 0)} → ${mid(got[1], 0)} ms     drawn ${mid(got[0], 1)} → ${mid(got[1], 1)} ms`); }
    for (const r of rows) console.log(r); return s.end(() => 'timed, before → now');
  }
  const [first, second, third] = await Promise.all([open(), open(), open()]), left = Object.entries(SHOTS);
  const some = async two => { while (left.length) { const [name, o] = left.shift(); await s.same(name, two, q => q.evaluate(o => cmpShow(o), o)); } };
  await Promise.all([some(first), some(second), (async () => {
    const two = third, floor = (name, o, then) => s.same(name, two, async q => { await q.evaluate(o => cmpShow(o), o); return q.evaluate(then); });
    // By hand: dragged round, tipped, wheeled closer, and from the keyboard. (Real pointers; and then half way through gliding there, by a clock of our own.)
    for (const view of ['hall', 'eyes', 'door']) await s.same(`dragged round, ${view}`, two, async q => { await q.evaluate(o => cmpShow(o), { dance: D.butter, beat: 20, view, follow: 3, set: { hall: 'nelson' } }); const b = await q.locator('#floor ~ .v3 canvas, .v3 canvas').first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await q.mouse.move(x, y); await q.mouse.down(); await q.mouse.move(x + 60, y + 25, { steps: 3 }); await q.mouse.up(); await q.mouse.wheel(0, -300); await q.evaluate(() => { floor3.cv.focus(); }); await q.keyboard.press('ArrowLeft'); await q.keyboard.press('ArrowUp'); await q.keyboard.press('+'); await q.waitForTimeout(200); return q.evaluate(() => cmpFloor()); });
    await floor('gliding closer', { dance: D.butter, beat: 20, follow: 3 }, () => { const real = performance.now, T = real.call(performance), shots = []; let n = 0; performance.now = () => T + n; try { floor3.show(true); for (const go of [() => {}, () => floor3.nearer(2.2), () => {}, () => floor3.nearer(0.6), () => {}, () => {}]) { n += 24; go(); n += 24; draw(); shots.push(floor3.cv.toDataURL()); } } finally { delete performance.now; } return shots; });
    // Dancers people make.
    await Promise.all(two.map(q => q.evaluate(() => cmpSteady(() => { for (let i = 0; i < 6; i++) folks.put({ id: 'maker' + i, name: 'Dancer ' + i, says: 'they', role: 'either', in: true, look: Folk.random() }); folks.star('primary', 'maker0'); folks.star('partner', 'maker1'); folks.choose({ names: true, where: 'middle' }); }))));
    for (const [name, o] of Object.entries({ 'made dancers': { dance: D.butter, beat: 13.4, zoom: 1.8 }, 'made dancers in hats': { dance: D.butter, beat: 33, set: { hats: 'santa' } }, 'made dancers in role colours': { dance: D.butter, beat: 33, zoom: 1.8, wear: { roles: true } }, 'made dancers, high': { dance: D.butter, beat: 50, zoom: 1.5, set: { gfx: 'high', hall: 'nelson' } }, 'made dancers, flat': { dance: D.butter, beat: 13.4, three: false } })) await s.same(name, two, q => q.evaluate(o => cmpShow(o), o));
    await Promise.all(two.map(q => q.evaluate(() => { for (const d of folks.all()) folks.drop(d.id); })));
    // Learn, the move editor and Waltz Break!, in 3D and flat.
    for (const three of [true, false]) {
      await floor(`Learn${three ? '' : ', flat'}`, { dance: D.butter, three }, () => ['Swing', 'Hey', 'Robins chain'].flatMap(label => { learn.open(label); $('learnScrub').value = 3.4; $('learnScrub').oninput({ target: $('learnScrub') }); learn.tick(0, 2); const v = learn.view(); if (v && v.on) { v.show(true); learn.tick(0, 2); return cmpPics(v.cv, v.cv.nextElementSibling); } return cmpPics($('learnCanvas')); }));
      await floor(`the move editor${three ? '' : ', flat'}`, { dance: D.butter, three }, () => { moveLab.basic('Allemande'); moveLab.set({ t: 2.5 }); moveLab.tick(0, 2); const v = moveLab.view(); if (v && v.on) { v.show(true); moveLab.tick(0, 2); return cmpPics(v.cv, v.cv.nextElementSibling, $('mvInk')); } return cmpPics($('mvCanvas'), $('mvInk')); });
    }
    await s.same('Waltz Break!', two, async q => { await q.evaluate(o => cmpShow(o), { dance: D.butter }); await q.evaluate(() => waltz.open()); await q.waitForTimeout(400); return q.evaluate(() => { waltz.kept.view = 'still'; const out = []; for (const b of [6, 13.5]) { waltz.beat = b; waltz.three.show(true); waltz.picture(0); out.push(waltz.three.cv.toDataURL()); } return out; }); });
  })()]);
  s.end(n => `the dancers look just as they did in ${was} (${n} sets of pictures)`);
})();
