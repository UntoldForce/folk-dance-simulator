// The dance map and the pet's journeys, in a real browser. Run: node tests/map-browser.js
(async () => {
  const { page, done, check, devices } = await require('./page')();
  const wide = { viewport: { width: 1280, height: 800 } }, hatch = q => q.evaluate(() => { pet.me = { hue: 200, hue2: 20, kind: 'bunny', coat: 'spots', name: 'Petronella', out: true }; petSave(); petDraw(); petShow(); });
  const q = await page(wide);

  // ---- The atlas ----
  const wrong = await q.evaluate(() => {
    // South, north, west and east of each country, a little roughly: a slip in a number, or a missing minus, lands outside.
    const BOXES = { 'North America': [14, 72, -170, -52], England: [49.8, 55.9, -6.5, 1.9], Wales: [51.3, 53.5, -5.4, -2.6], Scotland: [54.6, 60.9, -8.7, -0.7], Austria: [46.3, 49.1, 9.5, 17.2], Denmark: [54.5, 57.8, 8, 15.2], France: [41.3, 51.1, -5.2, 9.6], Germany: [47.2, 55.1, 5.8, 15.1], Switzerland: [45.8, 47.9, 5.9, 10.5], Australia: [-43.7, -10, 113, 153.7], 'New Zealand': [-47.3, -34.3, 166.4, 178.6] };
    const bad = [], ids = new Set(), say = (p, t) => bad.push(`${p.id}: ${t}`);
    for (const p of PLACES) {
      if (ids.has(p.id)) say(p, 'twice'); ids.add(p.id);
      const [lat, lon] = p.at, box = BOXES[WORLD_PLACES.some(w => w.id === p.id) ? stateOf(p) : 'North America']; if (!box || !(lat > box[0] && lat < box[1] && lon > box[2] && lon < box[3])) say(p, `isn’t in ${box ? 'its country' : 'a country we know'}`);
      for (const k of ['name', 'short', 'town', 'about']) if (!p[k] || /!/.test(p[k])) say(p, `its ${k}`); if (!/^https:\/\//.test(p.web)) say(p, 'its website'); if (!['hall', 'fest', 'camp'].includes(p.kind)) say(p, 'its kind');
      if (p.hall && !HALLS[p.hall]) say(p, 'its hall isn’t in HALLS'); if (p.wish && !([1, 2, 3].includes(p.wish[0]) && p.wish[1])) say(p, 'its wish'); if (p.sea && !['east', 'west'].includes(p.sea)) say(p, 'its sea'); if (p.imagined && !/imagined/.test(p.about)) say(p, 'should say it’s imagined');
    }
    // More about each: its dances, its story, and what the pet says there.
    const heard = new Set();
    for (const p of PLACES) {
      const n = NOTES[p.id]; if (!n) { say(p, 'has nothing in NOTES'); continue; } if (!n.pet || !n.pet.length) say(p, 'the pet has nothing to say'); if (p.kind === 'hall' && !(n.dances && n.dances.length && n.facts && n.facts.length)) say(p, 'needs dances and facts'); if (p.hall && !(n.dances.length > 5 && n.facts.length > 5 && n.pet.length > 7)) say(p, 'is built, so it needs more to say');
      for (const t of n.pet) { if (t.length > 110 || heard.has(t)) say(p, `“${t}” is too long, or said twice`); heard.add(t); }
      for (const d of n.dances || []) if (d.length !== 3 || !d[0] || !d[1] || /!/.test(d.join())) say(p, `the dance ${d[1]}`); for (const t of n.facts || []) if (/!/.test(t) || !/[.”?]$/.test(t)) say(p, `“${t}”`);
    }
    for (const id in NOTES) if (!PLACES.some(p => p.id === id)) bad.push(`${id} has notes, but isn’t on the map`);
    for (const id in HALLS) if (!PLACES.some(p => p.hall === id)) bad.push(`${id} is built, but isn’t on the map`);
    for (const id of ['commodoreBarry', 'princeton', 'flurry', 'beantown', 'neffa', 'sugarHill', 'peterborough']) if (!PLACES.find(p => p.id === id && (p.wish || p.hall))) bad.push(`${id} should be on the list to build`);
    // Those in MORE_PLACES and WORLD_PLACES also say how often, or in which month, and where the hall is. Only the ones abroad can be seldom.
    for (const p of [...MORE_PLACES, ...WORLD_PLACES]) { if ((p.kind === 'hall') !== ['weekly', 'twice', 'monthly', ...(WORLD_PLACES.includes(p) ? ['seldom'] : [])].includes(p.often) || (p.kind === 'hall') === (p.month >= 1 && p.month <= 12)) say(p, 'how often, or its month'); if (!p.address || !p.when) say(p, 'its address, or when'); }
    return bad;
  });
  check(!wrong.length, `every place is filled in, and every hall that's built is a star ${wrong.join('; ')}`);
  check(await q.evaluate(() => [...$('hall').options].map(o => o.value).join() === ['plain', ...PLACES.filter(p => p.hall).map(p => p.hall)].join() && $('hall').value === 'glenEcho'), 'the menu of dance halls is made from the map, and starts in the Spanish Ballroom');

  // ---- Opening it, and moving about ----
  await hatch(q); await q.click('#mapBtn'); await q.waitForTimeout(400);
  const n = await q.evaluate(() => PLACES.length); check(await q.locator('.maprow').count() === n, `the button on the floor opens the map, and all ${n} places are in its list`);
  check(await q.evaluate(() => { const c = $('mapCanvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4000) s.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); return s.size > 3; }), 'land and sea are drawn');
  // With land right behind the ball, its shape comes out inside out, and once painted the whole ocean green. (Places off the lines round the ball, and no pins.)
  const green = await q.evaluate(() => {
    const c = $('mapCanvas'), v = { ...danceMap.view }, was = danceMap.shown, out = []; danceMap.shown = new Set();
    for (const [name, lat, lon, land] of [['the South Pacific', -32, -128, 0], ['the Pacific', 8, -157, 0], ['off Chile', -40, -100, 0], ['the Tasman Sea', -38, 163, 0], ['the Southern Ocean', -58, -70, 0], ['the Indian Ocean', -32, 82, 0], ['Australia', -24, 133, 1], ['Brazil', -8, -52, 1], ['Kansas', 38, -98, 1], ['Siberia', 62, 98, 1]]) {
      Object.assign(danceMap.view, { lat, lon, R: danceMap.smallest() }); danceMap.draw(); const [, g, b] = c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data; if ((g > b) !== !!land) out.push(name);
    }
    Object.assign(danceMap.view, v); danceMap.shown = was; danceMap.draw(); return out;
  }); check(!green.length, `the seas are sea and the land is land, whichever way the globe is turned ${green.join(', ')}`);
  const where = () => q.evaluate(() => ({ ...danceMap.view })), v0 = await where(); await q.pull('#mapCanvas', 120, 40); const v1 = await where(); check(v1.lon < v0.lon - 1 && v1.lat > v0.lat, 'dragging turns the globe');
  await q.mouse.move(400, 400); await q.mouse.wheel(0, -400); await q.waitForTimeout(150); check((await where()).R > v1.R * 1.4, 'the wheel zooms'); await q.click('#mapHome'); await q.waitForTimeout(1000); check(Math.abs((await where()).R - v0.R) < 1, 'and the globe button shows all of it again');
  // Only a hall you can dance in is a star. One we'd like to build is a dot or a diamond, in the map's own green, like any other place.
  const stars = await q.evaluate(() => {
    const bad = [], v = { ...danceMap.view }, was = danceMap.shown, c = $('mapCanvas'), k = c.width / c.clientWidth, shape = [...document.querySelectorAll('.maprow')].map(r => [r.dataset.place, r.querySelector('.mapmark path')?.getAttribute('stroke')]);
    for (const [id, star] of shape) if (!!star !== !!danceMap.place[id].hall) bad.push(id + ' in the list');
    const g = c.getContext('2d'); g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(); const green = [1, 3, 5].map(i => parseInt(g.fillStyle.slice(i, i + 2), 16)).join();
    for (const p of PLACES.filter(p => p.wish)) { danceMap.shown = new Set([p.id]); Object.assign(danceMap.view, { lat: p.at[0], lon: p.at[1], R: 4000 }); danceMap.draw(); const at = danceMap.pins.find(q => q.p.id === p.id); if ([...g.getImageData(at.x * k, at.y * k, 1, 1).data].slice(0, 3).join() !== green) bad.push(p.id + ' on the map'); }
    Object.assign(danceMap.view, v); danceMap.shown = was; danceMap.draw(); return bad;
  }); check(!stars.length, `only the halls you can dance in are stars ${stars.join(', ')}`);
  // To the other side of the ball and back: the places there are in view, and the biggest is named.
  const look = (q, k) => q.evaluate(k => { const [lat, lon, w, h] = { Europe: [51.6, 4, 0.37, 0.31], Oceania: [-36.5, 157, 0.72, 0.5] }[k]; Object.assign(danceMap.view, { lat, lon, R: Math.min(danceMap.W / w, danceMap.H / h) }); danceMap.draw(); }, k);
  const there = {}; for (const [k, ids] of [['Europe', ['london', 'edinburgh', 'graz']], ['Oceania', ['melbourne', 'brisbane', 'christchurch']]]) { await look(q, k); there[k] = await q.evaluate(ids => ids.every(i => { const p = danceMap.spot(danceMap.place[i].u); return p.z > 0 && p.x > 0 && p.x < danceMap.W && p.y > 0 && p.y < danceMap.H; }) && danceMap.named.includes(ids[0]), ids); } check(Object.values(there).every(Boolean), `turned to Europe or Oceania, the map shows the places there, and names the biggest ${JSON.stringify(there)}`); await q.click('#mapHome'); await q.waitForTimeout(1000);
  await q.click('#mapFind'); await q.keyboard.type('vermont'); const inVermont = await q.evaluate(() => PLACES.filter(p => /vermont/i.test(JSON.stringify([p.name, p.short, p.town, p.about, NOTES[p.id].dances, NOTES[p.id].facts]))).length); check(await q.locator('.maprow').count() === inVermont && inVermont > 2 && inVermont < n / 4, `the list can be searched: ${inVermont} places for “vermont”`); await q.fill('#mapFind', '');
  // The filters: the list and the globe show the same places, and the long groups have headings.
  const kinds = {}; for (const k of ['weekly', 'monthly', 'away']) { await q.click(`[data-when="${k}"]`); await q.waitForTimeout(60); kinds[k] = await q.evaluate(k => { const want = PLACES.filter(p => (k === 'away' ? p.kind !== 'hall' : k === 'weekly' ? p.often === 'weekly' : !!p.often && p.often !== 'seldom')), pins = danceMap.pins.flatMap(o => [o.p, ...o.also]); return { of: want.length, rows: document.querySelectorAll('.maprow').length, right: want.every(p => document.querySelector(`[data-place="${p.id}"]`)), pins: pins.every(p => want.some(w => w.id === p.id) || p.id === danceMap.at), on: document.querySelectorAll('#mapWhen [aria-pressed="true"]').length }; }, k); }
  await q.click('[data-when=""]'); check(Object.values(kinds).every(k => k.of > 20 && k.of < n && k.rows === k.of && k.right && k.pins && k.on === 1) && await q.locator('.maprow').count() === n, `weekly, monthly or more, and weekends: the list and the globe agree ${JSON.stringify(kinds)}`);
  const heads = await q.evaluate(() => [...document.querySelectorAll('#mapList h4')].map(h => h.firstChild.data.trim())); check(heads.includes('Maine') && heads.includes('British Columbia') && heads.includes('Denmark') && heads.indexOf('New Zealand') > heads.indexOf('December') && heads.indexOf('January') < heads.indexOf('April') && heads.indexOf('April') > 0 && !heads.some(h => /Manhattan|Brooklyn|At other times/.test(h)), `the dances are by state, the weekends by month, and those abroad by country (${heads.length} headings)`);
  const tapAt = id => q.evaluate(i => { const b = $('mapCanvas').getBoundingClientRect(), s = danceMap.spot(danceMap.place[i].u); return [b.x + s.x, b.y + s.y]; }, id);
  const before = await where(); await q.mouse.click(...await tapAt('guidingStar')); await q.waitForTimeout(1000); check((await where()).R > before.R * 1.6 && await q.isHidden('#mapCard'), 'a pin with several places in it opens out when it’s tapped');
  // Places in one spot: tapping their pin lists them, and goes in till each hangs in a fan by itself.
  const pinAt = id => q.evaluate(i => { const b = $('mapCanvas').getBoundingClientRect(), s = danceMap.pins.find(o => o.p.id === i); return s && !s.also.length ? [b.x + s.x, b.y + s.y] : null; }, id), rest = t => t.waitForTimeout(100).then(() => t.waitForFunction(() => !danceMap.fly, null, { timeout: 9000 })).then(() => t.waitForTimeout(80));
  await q.evaluate(() => { const p = danceMap.place.pinewoods.at; danceMap.finish(); danceMap.set({ lat: p[0], lon: p[1], R: 5000 }); }); await q.waitForTimeout(100); await q.mouse.click(...await tapAt('pinewoods')); await rest(q);
  const camps = await q.locator('.maprow').count(); check(camps > 5 && camps < 25 && await q.isVisible('#mapEverywhere') && await q.locator('[data-place="pinewoods"]').count() === 1, `places in the same spot are listed: ${camps} at Pinewoods`);
  check(await q.evaluate(n => danceMap.pins.filter(o => o.from && danceMap.km(o.p.u, danceMap.place.pinewoods.u) < 0.1).length === n && danceMap.pins.every(o => !o.from || danceMap.km(o.p.u, danceMap.place.pinewoods.u) > 0.1 || danceMap.named.includes(o.p.id)), camps) && !!await pinAt('escape'), 'and each has a pin and a name of its own in the fan'); await q.click('#mapEverywhere'); check(await q.locator('.maprow').count() === n, 'and there’s a way back to all of them');
  await q.mouse.click(...await pinAt('escape')); await q.waitForTimeout(200); check(await q.evaluate(() => danceMap.picked) === 'escape', 'any of them can be chosen on the map'); await q.evaluate(() => danceMap.finish());
  // Manhattan and Brooklyn, 8 km apart (Ryan: Brooklyn couldn't be chosen).
  await q.click('#mapBack'); await q.evaluate(() => { danceMap.at = 'glenEcho'; danceMap.set({ lat: 40.72, lon: -74, R: 6000 }); }); await q.waitForTimeout(100); const shared = !await pinAt('brooklyn'); let taps = 0; while (!await pinAt('brooklyn') && taps++ < 4) { await q.mouse.click(...await tapAt('newYork')); await rest(q); }
  const pair = [await pinAt('newYork'), await pinAt('brooklyn')]; check(shared && taps === 1 && pair[0] && pair[1] && Math.hypot(pair[0][0] - pair[1][0], pair[0][1] - pair[1][1]) > 25, `a tap on New York’s shared pin brings Brooklyn out (${taps})`); const close = (await where()).R; await q.mouse.click(...pair[1]); await q.waitForTimeout(200); const chose = await q.evaluate(() => danceMap.picked); await q.evaluate(() => danceMap.finish()); await rest(q);
  check(chose === 'brooklyn' && Math.abs((await where()).R / close - 1) < 0.02 && !!await pinAt('newYork'), 'and it can be chosen, and the map stays as close as it was');
  // Every place, from the whole map, by tapping the pin it's in. The far ones start from the whole globe, turned to their side.
  const everyone = t => t.evaluate(() => {
    const m = danceMap, was = { at: m.at, been: [...m.been] }, far = [], home = { lat: 41, lon: -92, R: Math.min(m.W / 0.94, m.H / 0.66) }, go = m.glide; let most = 0, gap = 99;
    for (const { id } of PLACES) { m.at = 'glenEcho'; m.picked = m.bunch = null; m.set(home); m.draw(); const u = m.spot(m.place[id].u); if (u.z < 0.1 || u.x < 0 || u.y < 0 || u.x > m.W || u.y > m.H) m.set(abroad(m.place[id]) ? { lat: m.place[id].at[0] / 2, lon: m.place[id].at[1], R: 1 } : { lat: 45, lon: -120, R: 1 }); let k = 0; while (m.picked !== id && k++ < 6) { m.draw(); const pin = m.pins.find(o => o.p.id === id || o.also.some(p => p.id === id)); if (!pin) break; m.tap(pin.x, pin.y); if (m.picked) gap = Math.min(gap, ...m.pins.filter(o => o !== pin).map(o => Math.hypot(o.x - pin.x, o.y - pin.y))); if (m.picked) break; } if (m.picked !== id) far.push(id); most = Math.max(most, k); }
    m.picked = m.bunch = null; m.at = was.at; m.been = was.been; m.set(home); m.card(); m.list(); return { most, far, gap: Math.round(gap) };
  });
  const still = await page({ ...wide, reducedMotion: 'reduce' }); await still.click('#mapBtn'); await still.waitForTimeout(200); const reach = await everyone(still); check(!reach.far.length && reach.most <= 3 && reach.gap >= 24, `every place can be chosen on the map, in ${reach.most} taps at most from the whole of it ${JSON.stringify(reach)}`); await still.close();
  // Whose name comes first (Ryan: Philadelphia, not Arden).
  const named = t => t.evaluate(() => { danceMap.picked = null; danceMap.at = 'glenEcho'; danceMap.been = []; const bad = [], seen = []; for (const [lat, lon] of [[41, -92], [40, -75.4], [42, -73], [45, -121], [37, -80]]) for (const R of [400, 890, 1500, 3000, 6000, 12000]) { danceMap.set({ lat, lon, R }); danceMap.draw(); const size = p => p.size, inside = o => o.x > 0 && o.y > 0 && o.x < danceMap.W && o.y < danceMap.H; for (const o of danceMap.pins) { if (o.also.some(p => size(p) > size(o.p))) bad.push(`${o.p.id} stands for somebody bigger at ${R}`); if (o.also.some(p => p.id === 'commodoreBarry')) seen.push(o.p.id); if (o.p.id === 'commodoreBarry' && inside(o) && !danceMap.named.includes('commodoreBarry')) bad.push(`Philadelphia has no name at ${R}`); } } return { bad: [...new Set(bad)], seen: [...new Set(seen)], sizes: ['commodoreBarry', 'arden'].map(i => danceMap.place[i].size) }; });
  const first = await named(q); check(!first.bad.length && !first.seen.includes('arden') && first.sizes[0] > first.sizes[1], `the biggest dance gives a shared pin its name: Philadelphia before Arden ${JSON.stringify(first)}`);
  await q.evaluate(() => { danceMap.picked = null; danceMap.card(); danceMap.list(); }); await q.click('#mapHome'); await rest(q); const big = await q.evaluate(() => danceMap.pins.filter(o => o.p.size >= 6 && o.x > 0 && o.x < danceMap.W && !danceMap.named.includes(o.p.id)).map(o => o.p.id)); check(!big.length, `and the great cities are all named on the whole map ${big}`);

  // ---- Every way of travelling, flat and solid ----
  const trip = (from, to, want) => q.evaluate(([a, b, w]) => { danceMap.finish(); danceMap.picked = danceMap.at = b; return journeys.go(danceMap.place[a], danceMap.place[b], false, w); }, [from, to, want]);
  // At moments all the way through, from when the map has swung round to the pet: is everything a number, and is the pet (or its vehicle) on the map?
  const through = () => q.evaluate(async () => {
    const long = journeys.now ? danceMap.fly.ms / 1000 : 0, odd = []; let seen = 0, all = 0; const flat = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v) : typeof v === 'number' && !Number.isFinite(v) ? [k] : []));
    for (let s = 0.6; s < long - 0.05; s += 0.35) {
      const f = danceMap.fly; f.t0 = performance.now() - s * 1000; f.step(s / long); odd.push(...flat(journeys.now())); journeys.tick(performance.now(), true); all++;
      const c = document.querySelector('.ride3'); if (journeys.solid && c) { const gl = c.getContext('webgl'), w = c.width, h = c.height, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; if (k > 300) seen++; }
      else { const m = $('mapCanvas').getBoundingClientRect(); if ([...document.querySelectorAll('#mapRide svg')].some(e => { const b = e.getBoundingClientRect(); return getComputedStyle(e).visibility !== 'hidden' && b.width > 10 && b.right > m.left && b.left < m.right && b.bottom > m.top && b.top < m.bottom; })) seen++; }
    } return { long, odd: [...new Set(odd)], seen, all };
  });
  for (const solid of [false, true]) {
    if (solid) { await q.click('#mapClose'); await q.click('#view3dBtn'); await q.waitForTimeout(300); await q.click('#mapBtn'); await q.waitForTimeout(200); check(await q.evaluate(() => journeys.solid && !!document.querySelector('.ride3')), 'with the 3D view on, the pet on the map is solid too'); }
    for (const ride of await q.evaluate(() => journeys.rides)) {
      const ways = /boat|sub/.test(ride) ? ['berkeley', 'juneau'] : /cycle/.test(ride) ? ['glenEcho', 'commodoreBarry'] : ['folkSchool', 'annArbor']; const off = await trip(...ways, ride), r = await through();
      // (The plane goes over the viewer's shoulder, so for a moment it's out of sight.)
      check(off && !r.odd.length && r.long < 5 && r.seen >= r.all - (ride === 'plane' ? 3 : 0), `${solid ? '3D' : 'flat'}: ${ride}, ${r.long.toFixed(1)} s, seen at ${r.seen} of ${r.all} moments ${r.odd.join()}`);
    }
  }
  await q.evaluate(() => danceMap.finish());
  // Which one: by how far it is, and a boat only along a coast.
  const rides = await q.evaluate(() => { const go = (a, b) => { const o = new Set(); for (let i = 0; i < 60; i++) { journeys.go(danceMap.place[a], danceMap.place[b], i % 2 > 0); danceMap.finish(); o.add(journeys.log[journeys.log.length - 1]); } return [...o].sort().join(); }; return { near: go('beantown', 'scoutHouse'), far: go('glenEcho', 'fairbanks'), day: go('glenEcho', 'guidingStar'), sea: go('berkeley', 'juneau'), ocean: go('beantown', 'london'), channel: go('london', 'paris'), abroad: go('london', 'bristol') }; });
  check(rides.near === 'bicycle,unicycle' && rides.far === 'plane' && /car/.test(rides.day) && /bus/.test(rides.day) && !/plane|boat|sub/.test(rides.day) && /boat/.test(rides.sea) && /sub/.test(rides.sea) && rides.ocean === 'plane' && /plane/.test(rides.channel) && !/car|bus|cycle/.test(rides.channel) && /car|bus/.test(rides.abroad), `the way it travels suits the distance ${JSON.stringify(rides)}`);

  // ---- Choosing a place ----
  await q.evaluate(() => { danceMap.picked = null; danceMap.card(); danceMap.list(); }); await q.click('[data-place="peterborough"]'); await q.waitForTimeout(300);
  check(await q.textContent('#mapName') === 'Peterborough Town House' && /Some work to build/.test(await q.textContent('#mapCard')) && await q.evaluate(() => !!danceMap.fly.ride), 'choosing a place sends the pet, and shows its card straight away: on the list, and how hard it would be');
  const t0 = Date.now(); await q.waitForFunction(() => !danceMap.fly, null, { timeout: 9000 }); await q.waitForTimeout(100); check(Date.now() - t0 < 6500 && await q.isVisible('#mapSay'), 'it gets there by itself, and has something to say');
  await q.click('#mapAgain'); await q.waitForTimeout(300); const mid = await q.evaluate(() => !!danceMap.fly && danceMap.fly.ride); await q.mouse.click(400, 300); await q.waitForTimeout(100); check(mid && await q.evaluate(() => !(danceMap.fly && danceMap.fly.ride)), '“Travel again” goes once more, and a tap on the map skips to the end');
  await q.click('#mapBack'); check(await q.isVisible('#mapFind') && /been to 2 of/.test(await q.textContent('#mapPet')) && await q.locator('.mapbeen').count() === 2, 'the list remembers where the pet has been');
  await q.click('[data-place="guidingStar"]'); await q.click('#mapDance'); await q.waitForTimeout(300); check(await q.evaluate(() => !$('mapDialog').open && $('hall').value === 'guidingStar' && $('view3d').checked), '“Dance here” closes the map and takes the dancers to that hall');
  check(await q.evaluate(() => !document.querySelector('.ride3')), 'and the map’s 3D is put away');
  check(await q.evaluate(() => NOTES.guidingStar.pet.includes($('petSay').textContent)), 'the pet looks round the hall, and has something to say about it');
  await q.evaluate(() => openMenu('floor')); await q.click('#hallAbout'); await q.waitForTimeout(150);
  const about = await q.evaluate(() => ({ name: $('mapName').textContent, dances: document.querySelectorAll('.mapdances li').length, facts: document.querySelectorAll('.mapfacts li').length, want: [NOTES.guidingStar.dances.length, NOTES.guidingStar.facts.length], text: $('mapCard').textContent, wide: $('mapSide').scrollWidth - $('mapSide').clientWidth, at: danceMap.at, ride: !!(danceMap.fly && danceMap.fly.ride) }));
  check(about.name === 'Guiding Star Grange' && about.dances === about.want[0] && about.facts === about.want[1] && /English country dance/.test(about.text) && /Did you know/.test(about.text) && about.wide <= 0 && !about.ride, `☰ Menu › About this hall opens its card, with ${about.dances} dances and ${about.facts} facts`);
  await q.click('#mapBack'); await q.fill('#mapFind', 'tango'); const tango = await q.locator('.maprow').evaluateAll(r => r.map(b => b.dataset.place)); check(tango.includes('glenEcho') && tango.includes('boulder') && !tango.includes('nelson'), `the search finds a kind of dance too (${tango})`); await q.fill('#mapFind', ''); await q.click('#mapClose');
  await q.evaluate(() => { $('hall').value = 'plain'; $('hall').dispatchEvent(new Event('change')); }); check(await q.isHidden('#hallAboutRow') && await q.evaluate(() => PET_PLAIN.includes($('petSay').textContent)), 'a plain floor has no story to read, and the pet says so'); await q.evaluate(() => { $('hall').value = 'guidingStar'; $('hall').dispatchEvent(new Event('change')); });
  await q.reload(); await q.waitForTimeout(600); check(await q.evaluate(() => $('hall').value) === 'guidingStar', 'the hall is kept for next time'); await q.click('#mapBtn'); await q.waitForTimeout(200); check(await q.evaluate(() => danceMap.at) === 'guidingStar', 'and so is where the pet is');

  // ---- An egg, no pet, less motion, and nonsense in what was saved ----
  const landed = () => q.waitForFunction(() => !danceMap.fly, null, { timeout: 9000 });
  await q.evaluate(() => { $('mapDialog').close(); pet.me = { ...pet.me, out: false }; petSave(); petDraw(); petShow(); }); await q.click('#mapBtn'); check(/the egg/i.test(await q.textContent('#mapPet')) && /Hatch it/.test(await q.textContent('#mapPet')), 'an egg travels too, and the map says it can be hatched');
  await q.click('[data-place="chicago"]'); await q.waitForTimeout(250); check(await q.evaluate(() => !!(danceMap.fly && danceMap.fly.ride) && danceMap.at === 'chicago') && await q.textContent('#mapAgain') === 'Travel again', 'choosing a place sends the egg, and there’s a button to travel again'); await landed(); await q.waitForTimeout(100); check(/egg/.test(await q.textContent('#mapSay')), 'the egg has something to say about it');
  await q.evaluate(() => { $('mapDialog').close(); settings.forNow('pet', false); petShow(); store('contra.map', '{"at":"__proto__","been":["constructor",5,"nelson"]}'); danceMap.at = null; }); await q.click('#mapBtn'); check(await q.evaluate(() => danceMap.at === 'guidingStar' && danceMap.been.join() === 'nelson'), 'nonsense in what was saved is ignored');
  await q.click('#mapBack'); await q.click('[data-place="nashville"]'); await q.waitForTimeout(250); const alone = await through(); check(alone.seen >= alone.all - 3 && !alone.odd.length && await q.isVisible('#mapAgain'), `with the pet turned off, the car goes by itself, seen at ${alone.seen} of ${alone.all} moments`); await landed(); await q.waitForTimeout(100); check(await q.isHidden('#mapSay'), 'and nobody says anything');
  const calm = await page({ ...wide, reducedMotion: 'reduce' }); await hatch(calm); await calm.click('#mapBtn'); await calm.click('[data-place="berkeley"]'); await calm.waitForTimeout(150); check(await calm.evaluate(() => !danceMap.fly && danceMap.at === 'berkeley' && Math.abs(danceMap.view.lon + 122) < 1), 'with less motion asked for, the pet is simply there'); await calm.close();

  // ---- On a phone ----
  const p = await page(devices['iPhone 13']); await hatch(p); await p.click('#mapBtn'); await p.waitForTimeout(400);
  const f = await p.evaluate(() => { const d = $('mapDialog').getBoundingClientRect(), m = $('mapCanvas').getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, d: [d.left, d.right - innerWidth, d.bottom - innerHeight], m: [m.width, m.height], row: document.querySelector('.maprow').getBoundingClientRect().height }; }); check(f.over <= 0 && f.d[0] >= -1 && f.d[1] <= 1 && f.d[2] <= 1 && f.m[0] > 300 && f.m[1] > 220 && f.row >= 44, `on a phone the map is over the list, and all of it fits ${JSON.stringify(f)}`);
  check(await p.evaluate(() => { const n = danceMap.named; return n.length >= 6 && ['commodoreBarry', 'chicago', 'portland'].every(i => n.includes(i)) && new Set([...$('mapWhen').children].map(b => b.offsetTop)).size === 1; }), 'the whole map has its biggest places named there too, and the filters are in one row');
  const small = await page({ ...devices['iPhone 13'], reducedMotion: 'reduce' }); await small.click('#mapBtn'); await small.waitForTimeout(200); const touch = await everyone(small); check(!touch.far.length && touch.most <= 4 && touch.gap >= 24, `and every place can be chosen by touch, in ${touch.most} taps at most ${JSON.stringify(touch)}`); await small.close();
  await look(p, 'Oceania'); const labels = await p.evaluate(() => danceMap.named); check(['brisbane', 'melbourne', 'hobart'].every(i => labels.includes(i)), `with room for them, small places have their names on a phone too: ${labels.join(', ')}`); await p.tap('#mapHome'); await p.waitForTimeout(1000);
  await p.tap('[data-place="princeton"]'); await p.waitForTimeout(200); check(await p.isVisible('#mapName') && await p.evaluate(() => danceMap.covers()), 'a place opens with a tap, and the dancers behind aren’t drawn meanwhile'); await p.click('#mapClose'); await p.waitForTimeout(100); check(await p.evaluate(() => !danceMap.covers() && !danceMap.fly), 'closing the map stops the journey');
  await p.click('#menuBtn').catch(() => p.evaluate(() => openMenu())); await p.evaluate(() => openMenu('floor')); await p.click('#mapOpen'); check(await p.evaluate(() => $('mapDialog').open && !$('menu').open), '☰ Menu › Dance floor opens it too');
  await done();
})();
