// The 3D view, in a real browser: it turns on and off and is remembered; the bodies stand on the engine's feet and hold the
// engine's hands, in every move; every viewpoint draws; following, turning and coming closer work; and without 3D
// graphics the floor stays as it was.
(async () => {
  const { page, done, check, devices } = await require('./page')(), q = await page();
  const on = p => p.evaluate(() => ({ on: floor3.on, box: $('view3d').checked, btn: $('view3dBtn').getAttribute('aria-pressed'), shown: !floor3.el.hidden }));
  // How much of the picture isn't bare floor or background, and which role colours are in it.
  const look = (p, which = 'floor3') => p.evaluate(which => { const v = which === 'floor3' ? floor3 : learn.view(), gl = v.cv.getContext('webgl'); v.key = ''; v.redraw(); const w = v.cv.width, h = v.cv.height, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
    const near = hex => { const c = rgb(hex); let n = 0; for (let i = 0; i < d.length; i += 4) { const k = Math.max(d[i], d[i + 1], d[i + 2]) / Math.max(...c); if (k > 0.45 && [0, 1, 2].every(j => Math.abs(d[i + j] - c[j] * k) < 22)) n++; } return n / (w * h); }; return { lark: near(tokens.lark), robin: near(tokens.robin), err: gl.getError() }; }, which);
  await q.evaluate(() => { setPlaying(false); seek(20); $('hats').value = 'none'; });

  let s = await on(q); check(!s.on && !s.box && !s.shown, 'The floor starts flat');
  await q.click('#view3dBtn'); s = await on(q); check(s.on && s.box && s.btn === 'true' && s.shown, 'The 3D button turns it on, and the setting in the menu with it');
  let l = await look(q); check(l.lark > 0.004 && l.robin > 0.004 && !l.err, `Dancers in both roles' colours are drawn (${(l.lark * 100).toFixed(1)}% and ${(l.robin * 100).toFixed(1)}% of the picture)`);

  // Every move in the list: the bodies agree with the engine.
  const bad = await q.evaluate(() => {
    const out = [], far = [], M = new Float32Array(BONES * 12), at = (b, z) => [0, 1, 2].map(r => M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]); let n = 0;
    for (const def of POOL) { const pv = previewOf(def, { ...def.d }, usualFor(def, { ...def.d })); if (!pv) continue;
      for (let i = 0; i <= 16; i++) { const t = pv.t0 + (pv.beats || pv.t1 - pv.t0 || 8) * i / 16, F = figuresAt(pv.c, t), H = Contra.handsAt(pv.c, Math.min(pv.c.total, t)), ends = {};
        for (const f of F) { const hd = figure(M, { ...f, look: f.look0 }), say = m => out.push(`${def.label} at beat ${(t - pv.t0).toFixed(1)}: ${f.d.id} ${m}`); n++;
          if (M.some(v => !isFinite(v))) { say('has a bone that is not anywhere'); continue; }
          if (hd.z < 1.38 || hd.z > 1.95) say(`head at ${hd.z.toFixed(2)} m`);
          for (const h of ['L', 'R']) {
            const an = at(BONE[h].shin, -BODY.shin), ft = f.feet[h], off = Math.hypot(an[0] - ft.x, an[1] - ft.y); far.push(off); if (off > 0.7) say(`${h} foot ${off.toFixed(2)} m from its place`);
            const thigh = at(BONE[h].thigh, -BODY.thigh), knee = at(BONE[h].shin, 0); if (Math.hypot(...thigh.map((v, j) => v - knee[j])) > 0.02) say(`${h} knee has come apart`);
            const hd2 = f.hands[h]; if (hd2 && hd2.w > 0.99) { const e = at(BONE[h].fore, -BODY.fore), k = H[f.d.id][h]; ends[f.d.id + h] = [e, k, f]; }
          } }
        // Joined hands meet.
        for (const [id, [e, k, f]] of Object.entries(ends)) { if (!k.with || k.touch || k.stretch > 0.02) continue; const o = ['L', 'R'].map(h => ends[k.with + h]).filter(z => z && z[1].with === f.d.id).map(z => Math.hypot(...z[0].map((v, j) => v - e[j]))); if (o.length && Math.min(...o) > 0.15) out.push(`${def.label} at beat ${(t - pv.t0).toFixed(1)}: ${id}'s hand is ${Math.min(...o).toFixed(2)} m from the one it holds`); } } }
    far.sort((x, y) => x - y); const near = far.filter(v => v < 0.08).length / far.length; if (near < 0.97) out.push(`only ${(near * 100).toFixed(1)}% of feet are in place`);
    return { n, near, most: far[far.length - 1], bad: out.length, out: out.filter((x, i) => out.findIndex(y => y.split(' at')[0] === x.split(' at')[0]) === i).slice(0, 12) };
  });
  check(bad.bad === 0 && bad.n > 5000, `In every move, the bodies stand on the dance's feet and hold its hands (${bad.n} figures looked at; ${(bad.near * 100).toFixed(1)}% of feet in place, the furthest ${bad.most.toFixed(2)} m off, on its toes${bad.bad ? `; ${bad.bad} wrong: ${bad.out.join('; ')}` : ''})`);

  // Nothing about a body jerks: how suddenly each part changes its speed (metres per beat, per beat), over every move.
  const jolt = await q.evaluate(() => {
    const M = new Float32Array(BONES * 12), at = (b, z) => [0, 1, 2].map(r => M[b * 12 + r * 4 + 2] * z + M[b * 12 + r * 4 + 3]), dt = 1 / 24, got = { hips: [], head: [], hand: [], elbow: [], knee: [] };
    for (const def of POOL) { const pv = previewOf(def, { ...def.d }, usualFor(def, { ...def.d })), was = {}; if (!pv) continue;
      for (let t = pv.t0; t < pv.t0 + (pv.beats || 8); t += dt) for (const f of figuresAt(pv.c, t).slice(0, 2)) { const hd = figure(M, { ...f, look: f.look0 }), p = { hips: [0, 0, M[11]], head: [hd.x, hd.y, hd.z], hand: at(BONE.R.fore, -BODY.fore), elbow: at(BONE.L.fore, 0), knee: at(BONE.L.shin, 0) }, w = was[f.d.id] || (was[f.d.id] = []);
        w.push(p); if (w.length > 3) w.shift(); if (w.length === 3) for (const k in p) got[k].push(Math.hypot(...p[k].map((v, i) => v - 2 * w[1][k][i] + w[0][k][i])) / dt / dt); } }
    return Object.fromEntries(Object.entries(got).map(([k, v]) => [k, v.sort((x, y) => x - y)[Math.floor(v.length * 0.995)]]));
  });
  const calm = { hips: 1.2, head: 6, hand: 12, elbow: 16, knee: 60 };
  check(Object.keys(calm).every(k => jolt[k] < calm[k]), `Bodies move evenly in every move (${Object.entries(jolt).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}; at most ${Object.values(calm).join(', ')})`);

  // The viewpoints.
  for (const v of ['caller', 'above', 'eyes', 'hall']) { await q.click(`.floorwrap .v3views [data-view="${v}"]`); await q.waitForTimeout(200); l = await look(q); check(l.lark + l.robin > 0.004 && !l.err, `The "${v}" view shows dancers`); if (v === 'eyes') check(await q.evaluate(() => state.highlight != null), 'Looking through a dancer’s eyes follows that dancer'); }
  // Turning, coming closer, and tapping a dancer.
  await q.evaluate(() => followDancer(null)); const cam = () => q.evaluate(() => { floor3.redraw(); return [...floor3.cam.eye, floor3.yaw, floor3.zoom]; });
  let a = await cam(); await q.pull('.floorwrap .v3gl', 160, 30); let b = await cam(); check(Math.abs(b[3] - a[3]) > 0.4 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5, 'Dragging goes round the dance'); check(await q.evaluate(() => state.highlight == null), 'and a drag isn’t taken for a tap');
  await q.focus('.floorwrap .v3gl'); const beat = await q.evaluate(() => state.t); await q.keyboard.press('ArrowLeft'); a = await cam(); check(Math.abs(a[3] - b[3]) > 0.1 && await q.evaluate(t => state.t === t, beat), 'The arrow keys go round it too');
  await q.click('#zoomIn'); b = await cam(); check(b[4] > 1.2, '＋ comes closer'); await q.click('#zoomOut'); await q.click('.floorwrap .v3views [data-view="hall"]');
  await q.waitForTimeout(700); const spot = await q.evaluate(() => { const r = floor3.cv.getBoundingClientRect(), z = [...floor3.spots].sort((m, n) => m.far - n.far).find(k => k.x > 40 && k.x < r.width - 90 && k.y > 60 && k.y < r.height - 70); return { x: r.x + z.x, y: r.y + z.y, id: z.id }; });
  await q.mouse.click(spot.x, spot.y); check(await q.evaluate(id => state.focusId === id, spot.id), 'Tapping a dancer follows them');
  // Paused, nothing is drawn again and again.
  await q.waitForTimeout(900); check(await q.evaluate(async () => { const gl = floor3.cv.getContext('webgl'), was = gl.drawElements; let n = 0; gl.drawElements = function () { n++; return was.apply(gl, arguments); }; await new Promise(r => setTimeout(r, 400)); delete gl.drawElements; return n === 0; }), 'Paused, it rests instead of drawing the same picture again');
  // The graphics card can forget everything (a phone put away): it comes back.
  check(await q.evaluate(async () => { const x = floor3.cv.getContext('webgl').getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 200)); x.restoreContext(); await new Promise(r => setTimeout(r, 400)); floor3.key = ''; floor3.redraw(); return floor3.on && !floor3.cv.getContext('webgl').isContextLost(); }), 'It survives the graphics card starting again'); l = await look(q); check(l.lark > 0.002, 'and draws the dancers again');

  // Learn has it too.
  await q.click('#modeLearn'); await q.evaluate(() => { learn.open('Swing'); }); await q.waitForTimeout(400); l = await look(q, 'learn'); check(l.lark > 0.004 && l.robin > 0.004, 'A lesson is danced in 3D too');
  await q.click('#learn3d'); check(!(await on(q)).on && await q.evaluate(() => learn.view().el.hidden), 'and its button turns 3D off everywhere'); await q.click('#learn3d'); await q.click('#modeWatch');
  await q.reload(); await q.waitForTimeout(700); s = await on(q); check(s.on && s.shown, 'It’s remembered for next time');
  await q.click('#view3dBtn'); s = await on(q); check(!s.on && !s.shown && await q.evaluate(() => { draw(); const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; return d.some(v => v > 200); }), 'Turned off, the flat floor is back');

  // Without 3D graphics.
  const n = await page(); await n.evaluate(() => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : was.apply(this, arguments); }; }); await n.click('#view3dBtn'); s = await on(n);
  check(!s.on && !s.box && !s.shown && await n.evaluate(() => /can’t draw 3D/.test($('view3dNote').textContent) && $('view3dBtn').disabled), 'Where 3D can’t be drawn, it says so and the flat floor stays');

  // On a phone the buttons keep out of each other's way.
  const p = await page(devices['iPhone 13']); await p.tap('#view3dBtn'); await p.waitForTimeout(400);
  const fit = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), v = r('.floorwrap .v3views'), z = r('.zoomctl'), e = $('petBox').hidden ? { right: 0 } : r('#petBtn'); return { h: v.height, clear: v.right <= z.left && v.left >= e.right, wide: document.documentElement.scrollWidth <= innerWidth }; });
  check(fit.h < 50 && fit.clear && fit.wide, 'On a phone the view buttons are one row, clear of the rest');
  await done();
})();
