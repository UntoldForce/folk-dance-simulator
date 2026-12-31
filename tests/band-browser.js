// The band on the stage: everybody has the instrument you hear, there's room for them in every hall, and they play what's in the music.
//   node tests/band-browser.js
(async () => {
  const { page, done, check } = await require('./page')(), q = await page({ viewport: { width: 900, height: 600 } });

  const who = await q.evaluate(() => {
    const out = { wrong: [], unknown: Object.keys(Score.INSTRUMENTS).filter(id => !Object.hasOwn(PLAYERS, id)), as: [], drums: [] };
    for (const [id, band] of Object.entries(BANDS)) {
      for (const p of band.players) if (p[2] && p[2].as && !Object.hasOwn(PLAYERS, p[2].as)) out.as.push(p[2].as);
      const song = arrange(TUNES[0], band), all = playersOf(song, id), parts = all.flatMap(p => p.parts).sort((a, b) => a - b), heard = song.tracks.flatMap((t, i) => (t.notes.length ? [i] : []));
      if (String(parts) !== String(heard) || all.some(p => p.parts.some(i => song.tracks[i].inst !== p.inst))) out.wrong.push(id);
      const on = troupeOf({ song, band: id }); if (on.some(p => p.id !== p.kind.id)) out.wrong.push(id);
      if (/contra|duo|pair|small|trio|flutes/.test(id) && on.some(p => /drum/.test(p.id))) out.drums.push(id); }
    return out; });
  check(!who.unknown.length && !who.as.length, `every instrument there is to hear can be seen ${[...who.unknown, ...who.as]}`);
  check(!who.wrong.length, `in every band, each part of the music has one player, with the right instrument ${who.wrong}`);
  check(!who.drums.length, `no drums on the stage with a contra band ${who.drums}`);

  // Room for everyone, in every hall and on the plain stage.
  const room = await q.evaluate(() => {
    const c = floorDance.danced, out = { missing: [], close: [], caller: [], n: 0, far: [] };
    for (const h of ['', ...Object.keys(HALLS)]) { const m = h && hallPlace(h, c.bounds, c, false), on = h ? bandStage(m) : null;
      for (const id of Object.keys(BANDS)) { const l = troupeOf({ song: arrange(TUNES[0], BANDS[id]), band: id }), P = bandPlaces(on, l); out.n++;
        P.forEach((p, i) => { if (!p) { out.missing.push(`${h} ${id} ${l[i].id}`); return; } if (Math.hypot(p.x, p.y) < 0.6) out.caller.push(`${h} ${id} ${l[i].id}`); if (Math.abs(p.x) > 5.5) out.far.push(`${h} ${id}`);
          for (let k = 0; k < i; k++) if (P[k] && Math.hypot(p.x - P[k].x, p.y - P[k].y) < 0.45) out.close.push(`${h} ${id} ${l[i].id}+${l[k].id}`); }); } }
    return out; });
  check(!room.missing.length, `there's room for every band in every hall (${room.n} looked at) ${room.missing.slice(0, 8)}`);
  check(!room.close.length && !room.caller.length, `nobody stands in anybody else, or in the caller ${[...room.close, ...room.caller].slice(0, 8)}`);

  // Each player on their own: hands get to where the instrument is, everything moves with the music, and nothing jumps.
  const play = await q.evaluate(() => {
    const seen = new Set(), out = { reach: [], still: [], jump: [], nan: [], idle: [], back: [], show: [] };
    for (const id of Object.keys(BANDS)) { const song = arrange(TUNES[0], BANDS[id]), beats = Score.beatsOf(song);
      for (const p of troupeOf({ song, band: id })) { if (seen.has(p.id)) continue; seen.add(p.id); const put = { at: [0, 0, 0], a: 0 }, s = p.look.s; let last = null, moved = 0, far = 0, fast = 0, bad = false, holds = null; const from = Math.max(4, p.line.none ? 0 : p.line.g[0].on - 1);
        const look = b => { const all = performer(p, b, put), M = all[0].M, h = k => [3, 7, 11].map(i => M[BONE[k].fore * 12 + i]); return { all, L: h('L'), R: h('R') }; };
        const was = p.kind.play; p.kind.play = x => (holds = was(x));
        for (let i = 0; i <= 640; i++) { const b = from + i / 40, now = look(b);
          if (now.all.some(k => k.M.some(v => !Number.isFinite(v)))) bad = true;
          for (const k of ['L', 'R']) {   // (where the wrist was told to be, and where it is)
            const M = now.all[0].M, B = BONE[k].hand * 12; far = Math.max(far, Math.hypot(...[0, 1, 2].map(r => M[B + r * 4 + 3] - WRIST * M[B + r * 4 + 2] - s * holds[k].at[r])));
            if (last) { const v = Math.hypot(...now[k].map((x, j) => x - last[k][j])) * 40 * 1.95; fast = Math.max(fast, v); moved += Math.hypot(...holds[k].at.map((x, j) => x - last.at[k][j])); } }
          last = { L: now.L, R: now.R, at: { L: holds.L.at, R: holds.R.at } }; }
        const a = JSON.stringify([...look(9.3).all[0].M]); look(30); if (JSON.stringify([...look(9.3).all[0].M]) !== a) out.back.push(p.id);
        p.kind.play = was; out.show.push([p.id, +far.toFixed(3), +moved.toFixed(1), +fast.toFixed(1)]);
        if (bad) out.nan.push(p.id); if (far > 0.04) out.reach.push(`${p.id} ${far.toFixed(2)} m`); if (moved < 0.4) out.still.push(`${p.id} ${moved.toFixed(2)} m`); if (fast > 7) out.jump.push(`${p.id} ${fast.toFixed(1)} m/s`); } }
    return out; });
  if (process.env.SHOW) console.log(play.show.map(r => r.join('\t')).join('\n'));
  check(!play.nan.length, `everybody can be drawn at every moment ${play.nan}`);
  check(!play.reach.length, `hands get to where they play ${play.reach}`);
  check(!play.still.length, `everybody moves with the music ${play.still}`);
  check(!play.jump.length, `nobody jumps ${play.jump}`);
  check(!play.back.length, `a moment always looks the same, whichever way you come to it ${play.back}`);

  // On the floor: the Band view has them all in the picture, whatever the hall and the screen; and they move as the dance does.
  await q.evaluate(() => settings.set('view3d', 'on')); await q.waitForTimeout(400);
  const seen = await q.evaluate(() => { const bad = [];
    for (const h of Object.keys(HALLS)) { settings.set('hall', h); floor3.look('band'); floor3.camera.cut(); const c = floorDance.danced, m = hallPlace(h, c.bounds, c, settings.hallSize === 'real'), on = bandStage(m);
      for (const asp of [2.6, 0.8]) { const A = floor3.camera.aim({ c, t: 20, people: [], bounds: c.bounds, hall: m, asp }), M = Camera.matrix(A), l = troupeOf(bandNow(20)), P = bandPlaces(on, l);
        const inside = P.filter(p => { const [x, y] = on.at(p.x + on.x, p.y + on.y), z = on.z + p.z + 1.2, r = [0, 1, 3].map(i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i]); return r[2] > 0 && Math.abs(r[0] / r[2]) < 1 && Math.abs(r[1] / r[2]) < 1; }).length;
        if (inside < l.length / 2) bad.push(`${h} ${asp}: ${inside} of ${l.length}`); } }
    const c = floorDance.danced, look = t => JSON.stringify(bandAt(c.bounds, t, null, true, bandNow(t)).map(k => [...k.M].map(v => +v.toFixed(4)))), first = look(20.3), same = look(20.3) === first && look(20.6) !== first;
    return { bad, same }; });
  check(!seen.bad.length, `the Band view has the band in it, in every hall, wide or tall ${seen.bad}`); check(seen.same, 'they move with the dance, and stand still with it');
  await done();
})();
