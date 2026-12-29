// Draws every dance hall as it was before a change and as it is now, and says which of them look different. For work that mustn't
// change how they look (moving code about, say). Both are drawn here, on the same machine, since another computer can draw the same
// room a shade differently; so no pictures are kept in the project. There are no dancers in them: only the halls (tools/compare-people.js has the dancers).
// Run: node tools/compare-halls.js                 compares with the site (origin/main)
//      node tools/compare-halls.js HEAD~1          or with any commit or branch, or with a file
//      node tools/compare-halls.js HEAD~1 out      and where to put the pictures of those that differ (otherwise in the system's temporary folder)
const path = require('path'), was = process.argv[2] || 'origin/main', out = process.argv[3] || path.join(require('os').tmpdir(), 'halls');

(async () => {
  const s = await require('./side-by-side')({ was, out });
  const open = async () => { const two = await s.pair(), halls = await Promise.all(two.map(q => q.evaluate(() => { setPlaying(false); seek(20); $('hats').value = 'none'; $('pet').checked = false; for (const id of ['hats', 'pet']) $(id).dispatchEvent(new Event('change')); if (!floor3.on) $('view3dBtn').click(); $('gfx').value = 'standard'; $('gfx').dispatchEvent(new Event('change')); return Object.keys(HALLS).map(id => [id, !!HALLS[id].night]); }))); return { two, halls }; };
  // One hall from one place, by day or by night: the picture. (`figures` is what `people` was called before step 5.)
  const shot = (hall, night, view) => q => q.evaluate(([hall, night, view]) => {
    for (const [id, v] of [['hall', hall], ['hallNight', night]]) { const e = $(id), k = typeof v === 'boolean' ? 'checked' : 'value'; if (e[k] !== v) { e[k] = v; e.dispatchEvent(new Event('change')); } }
    floor3.look(view); floor3.show(true); floor3.draw(typeof floorDance === 'undefined' ? state.c : floorDance.danced, 20, { hall, night, figures: [], people: [], focusId: null }); return floor3.cv.toDataURL();
  }, [hall, night, view]);
  const pairs = await Promise.all([open(), open()]), had = new Map(pairs[0].halls[0]), has = new Map(pairs[0].halls[1]);   // (two pairs, to share the halls between them)
  for (const id of had.keys()) if (!has.has(id)) s.bad.push(`${id}: it isn’t there any more`);
  const left = [...has]; await Promise.all(pairs.map(async ({ two }) => { while (left.length) {
    const [id, night] = left.shift();
    if (!had.has(id)) { console.log(`NEW   ${id}: nothing to compare it with`); continue; }
    const views = [...['door', 'hall', 'caller'].map(v => [false, v]), ...night ? [[true, 'door'], [true, 'hall']] : [], ...id === 'kalmarNyckel' ? [[false, 'sea']] : []];
    for (const [dark, view] of views) await s.same(`${id}, ${view}${dark ? ' at night' : ''}`, two, shot(id, dark, view));
  } }));
  s.end(n => `${has.size} halls look just as they did in ${was} (${n} pictures)`);
})();
