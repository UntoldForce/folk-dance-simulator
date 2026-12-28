// The 3D view, in a real browser: it turns on and off and is remembered; the bodies stand on the engine's feet and hold the
// engine's hands, in every move; every viewpoint draws; following, turning and coming closer work; and without 3D
// graphics the floor stays as it was.
(async () => {
  const { page, done, check, devices } = await require('./page')(), q = await page();
  const on = p => p.evaluate(() => ({ on: floor3.on, box: $('view3d').checked, btn: $('view3dBtn').getAttribute('aria-pressed'), shown: !floor3.el.hidden }));
  // How much of the picture isn't bare floor or background, and which role colours are in it.
  const look = (p, which = 'floor3') => p.evaluate(which => { const v = which === 'floor3' ? floor3 : learn.view(), gl = v.cv.getContext('webgl'); v.key = ''; v.redraw(); const w = v.cv.width, h = v.cv.height, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
    const near = hex => { const c = rgb(hex); let n = 0; for (let i = 0; i < d.length; i += 4) { const k = Math.max(d[i], d[i + 1], d[i + 2]) / Math.max(...c); if (k > 0.45 && [0, 1, 2].every(j => Math.abs(d[i + j] - c[j] * k) < 22)) n++; } return n / (w * h); }; return { lark: near(tokens.lark), robin: near(tokens.robin), err: gl.getError() }; }, which);
  await q.evaluate(() => { setPlaying(false); seek(20); $('hats').value = 'none'; $('hall').value = 'plain'; $('hall').dispatchEvent(new Event('change')); });   // (the colours are counted on a plain floor; the halls have their own test below)

  // A first visit: in 3D, in the Spanish Ballroom, and the tour says so. A choice of the flat floor or another hall is kept.
  for (const [name, o] of [['a computer', { viewport: { width: 1360, height: 850 } }], ['a phone', devices['iPhone 13']]]) { const c = await page(o, { first: true }), at = () => c.evaluate(() => ({ on: floor3.on, view: floor3.view, hall: $('hall').value, room: floor3.el.classList.contains('inhall') }));
    let f = await at(); check(f.on && f.view === 'hall' && f.hall === 'glenEcho' && f.room, `A first visit on ${name} is in 3D, in the Spanish Ballroom`);
    await c.waitForSelector('#tour:not([hidden])'); await c.click('#tourNext'); const floorText = await c.textContent('#tourText'); await c.click('#tourNext'); await c.waitForTimeout(700); check(!/overhead/.test(floorText) && await c.evaluate(() => { const a = $('tourSpot').getBoundingClientRect(), b = floor3.el.querySelector('.v3views').getBoundingClientRect(), k = $('tourCard').getBoundingClientRect(); return $('tourTitle').textContent === 'Look around' && a.top <= b.top && a.bottom >= b.bottom && (k.bottom <= b.top || k.top >= b.bottom); }), 'and the tour describes what is on the screen, and shows the view buttons without covering them'); await c.evaluate(() => tourEnd());
    await c.click('#view3dBtn'); await c.evaluate(() => { $('hall').value = 'guidingStar'; $('hall').dispatchEvent(new Event('change')); }); await c.reload(); await c.waitForTimeout(500); f = await at(); check(!f.on && f.hall === 'guidingStar', 'Choosing the flat floor or another hall is remembered'); await c.context().close(); }

  let s = await on(q); check(!s.on && !s.box && !s.shown, 'The floor is flat when that was chosen');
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
            const hd2 = f.hands[h]; if (hd2 && hd2.w > 0.99) { const e = at(BONE[h].hand, -BODY.fore), k = H[f.d.id][h]; ends[f.d.id + h] = [e, k, f]; }
          } }
        // Joined hands meet.
        for (const [id, [e, k, f]] of Object.entries(ends)) { if (!k.with || k.touch || k.stretch > 0.02) continue; const o = ['L', 'R'].map(h => ends[k.with + h]).filter(z => z && z[1].with === f.d.id).map(z => Math.hypot(...z[0].map((v, j) => v - e[j]))); if (o.length && Math.min(...o) > 0.15) out.push(`${def.label} at beat ${(t - pv.t0).toFixed(1)}: ${id}'s hand is ${Math.min(...o).toFixed(2)} m from the one it holds`); } } }
    far.sort((x, y) => x - y); const near = far.filter(v => v < 0.08).length / far.length; if (near < 0.97) out.push(`only ${(near * 100).toFixed(1)}% of feet are in place`);
    return { n, near, most: far[far.length - 1], bad: out.length, out: out.filter((x, i) => out.findIndex(y => y.split(' at')[0] === x.split(' at')[0]) === i).slice(0, 12) };
  });
  // A ricochet: palms flat together, fingers up, like a high ten; and nowhere else do hands bend back like that.
  const palms = await q.evaluate(() => {
    const c = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(8) Neighbors swing\n(8) Half hey, robins pass right to start, larks ricochet\nA2\n(8) Neighbors allemande right 1x'), { lines: 1, sets: 1, passes: 1 }), M = new Float32Array(BONES * 12), H = c.calls[1].holds[0];
    const hands = t => figuresAt(c, t).filter(f => f.lark).map(f => { figure(M, { ...f, look: f.look0 }); return ['L', 'R'].map(h => { const b = BONE[h].hand * 12, g = BONE[h].fore * 12, k = h === 'L' ? 1 : -1; return { up: -M[b + 10], palm: [-k * M[b + 1], -k * M[b + 5]], at: [0, 1, 2].map(r => M[b + r * 4 + 2] * -BODY.fore + M[b + r * 4 + 3]), bent: M.subarray(b, b + 12).some((v, i) => Math.abs(v - M[g + i]) > 1e-6) }; }); });
    const [a, b] = hands((H.t0 + H.t1) / 2), apart = Math.max(...[0, 1].map(i => Math.hypot(...a[i].at.map((v, n) => v - b[1 - i].at[n])))), facing = Math.max(...[0, 1].map(i => a[i].palm[0] * b[1 - i].palm[0] + a[i].palm[1] * b[1 - i].palm[1]));
    return { up: Math.min(...[...a, ...b].map(h => h.up)), apart, facing, high: a[0].at[2], others: [4, 20].some(t => hands(t).flat().some(h => h.bent)) };
  });
  check(palms.up > 0.97 && palms.facing < -0.95 && palms.apart < 0.06 && palms.high > 1.1 && palms.high < 1.45 && !palms.others, `A ricochet is palm to palm, fingers up (${JSON.stringify(palms)})`);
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

  // Skirts: they fly out in a swing, for both roles, hang when nobody spins, trail behind and settle again.
  const hems = await q.evaluate(() => {
    const kept = WARDROBE.set; WARDROBE.set = 'twirl'; WARDROBE.v++; const out = {}, see = (label, from, to) => { const def = POOL.find(d => d.label === label), pv = previewOf(def, { ...def.d }, 8), o = { lark: [], robin: [], jump: 0, bad: 0 }, was = {};
      for (let t = pv.t0 + from; t <= pv.t0 + to; t += 1 / 16) for (const f of figuresAt(pv.c, t)) { const h = f.hem, w = was[f.d.id]; if (!h || !isFinite(h.x + h.y + h.twist + h.fly)) { o.bad++; continue; } o[f.d.role].push(h.fly); if (w) o.jump = Math.max(o.jump, Math.hypot(h.x - w.x, h.y - w.y), Math.abs(h.fly - w.fly), Math.abs(h.twist - w.twist)); was[f.d.id] = h; } return { lark: Math.max(...o.lark), robin: Math.max(...o.robin), jump: o.jump, bad: o.bad }; };
    out.swing = see('Swing', 3, 6); out.lines = see('Long lines', 2, 7); WARDROBE.set = kept; WARDROBE.v++; return out; });
  check(!hems.swing.bad && hems.swing.lark > 0.35 && hems.swing.robin > 0.35 && hems.lines.lark < 0.12 && hems.lines.robin < 0.12, `Skirts fly out in a swing for both roles (${hems.swing.lark.toFixed(2)}, ${hems.swing.robin.toFixed(2)}) and hang in long lines (${hems.lines.lark.toFixed(2)})`);
  check(hems.swing.jump < 0.2 && hems.lines.jump < 0.2, `and never jump (${hems.swing.jump.toFixed(2)}, ${hems.lines.jump.toFixed(2)})`);

  // Choosing clothes: for everyone, a role, or one dancer; the last choice wins; it's kept, and nonsense isn't.
  { const c = await page(); await c.evaluate(() => { localStorage.setItem('contra.clothes', '{"set":"nope","lark":{"kind":"armour","top":"url(x)"},"one":{"<b>":{"kind":"gown"}}}'); }); await c.reload(); await c.waitForTimeout(500);
    check(await c.evaluate(() => WARDROBE.set === 'mix' && !Object.keys(WARDROBE.lark).length && !Object.keys(WARDROBE.one).length), 'Clothes that make no sense are left on the rail');
    await c.evaluate(() => $('menuClothes').click()); const worn = () => c.evaluate(() => { const D = state.c.dancers, by = r => [...new Set(D.filter(d => d.role === r).map(d => wearing(d).kind))].join(); return { lark: by('lark'), robin: by('robin'), one: wearing(D[0]).kind + wearing(D[0]).top, on: $('view3d').checked }; });
    check((await worn()).on && await c.isVisible('#clothesDialog'), 'Clothes opens its window, with the 3D view on');
    await c.click('#clKind [data-v="gown"]'); let w = await worn(); check(w.lark === 'gown' && w.robin === 'gown', 'Long dresses for everyone, both roles');
    await c.click('#clWho [data-v="lark"]'); await c.click('#clKind [data-v="skirt"]'); w = await worn(); check(w.lark === 'skirt' && w.robin === 'gown', 'then skirts for the larks');
    await c.evaluate(() => { const o = $('clOne'); o.value = state.c.dancers[0].id; o.onchange(); }); await c.click('#clKind [data-v="shorts"]'); await c.click('#clTop [aria-label="Red"]'); w = await worn(); check(w.one === 'shorts#c23b3b' && w.lark.split(',').length === 2, 'and red-topped shorts for just one');
    await c.reload(); await c.waitForTimeout(500); w = await worn(); check(w.one === 'shorts#c23b3b' && w.robin === 'gown', 'They’re still wearing it next time');
    await c.evaluate(() => $('menuClothes').click()); await c.click('#clWho [data-v="all"]'); await c.click('#clKind [data-v="trousers"]'); w = await worn(); check(w.lark === 'trousers' && w.robin === 'trousers' && w.one === 'trousers#c23b3b', 'Something for everyone replaces what was chosen before, and only that');
    await c.click('#clUndo'); check(await c.evaluate(() => !Object.keys(WARDROBE.one).length && !Object.keys(WARDROBE.lark).length), 'and it can all be undone'); await c.context().close(); }

  // (The band wears what it likes.) Everyone in their role's colour: ticked in Clothes for the floor, and always in Learn and Moves. Whatever they wear, nothing on them is the other role's colour, or anything else.
  { const c = await page(); await c.evaluate(() => { setPlaying(false); seek(4); $('menuClothes').click(); }); await c.selectOption('#clSet', 'barn'); await c.waitForTimeout(200);
    await c.evaluate(() => { window.seen = []; const g = garments; garments = (L, role, ...x) => { if (x[0] && (role === tokens.lark || role === tokens.robin)) seen.push([L.top, L.bottom, L.trim, role]); return g(L, role, ...x); }; });
    const odd = () => c.evaluate(async () => { const v = document.body.classList.contains('mode-learn') ? learn.view() : document.body.classList.contains('mode-moves') ? moveLab.view() : floor3; v.key = ''; seen.length = 0; if (v === floor3) draw(); await new Promise(ok => setTimeout(ok, 500)); const hue = s => { const [r, g, b] = rgb(s), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m || 1; return ((M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360; }, near = (a, b) => Math.abs(((hue(a) - hue(b) + 540) % 360) - 180) < 6; return { n: seen.length, odd: seen.filter(([t, b, x, role]) => t !== 'role' || !near(b, role) || !near(x, role)).length }; });
    let o = await odd(); check(o.n && o.odd > o.n / 3, `Clothes are all sorts of colours to begin with (${o.odd} of ${o.n})`); await c.click('#clRoles'); o = await odd(); check(o.n && !o.odd, `and all in the role's colour when that's ticked (${o.n} looked at)`); check(await c.evaluate(() => $('clTop').inert && JSON.parse(localStorage.getItem('contra.clothes')).roles === true), 'kept, with the colours put aside'); await c.click('#clRoles'); o = await odd(); check(o.odd > 0, 'and back again');
    for (const m of ['Learn', 'Moves']) { await c.evaluate(m => setMode(m), m.toLowerCase()); await c.waitForTimeout(900); o = await odd(); check(o.n && !o.odd && await c.evaluate(() => $('clRoles').checked && $('clRoles').disabled), `${m}: always in the role's colour`); }
    await c.evaluate(() => setMode('watch')); await c.waitForTimeout(200); check(await c.evaluate(() => !$('clRoles').checked && !$('clRoles').disabled), 'which leaves the floor as it was'); await c.context().close(); }

  // Kilts, patterns and extras: each can be picked, is drawn, and shows; "No extras" takes them off; holiday hats give way to a chosen one.
  { const c = await page(); await c.evaluate(() => { setPlaying(false); seek(4); $('hats').value = 'none'; $('menuClothes').click(); }); await c.selectOption('#clSet', 'trousers'); await c.waitForTimeout(300);
    const wrong = await c.evaluate(async () => { const out = [], gl = floor3.cv.getContext('webgl'), shot = () => { for (let i = 0; i < 3; i++) { floor3.key = ''; floor3.draw(state.c, 4, {}); } const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
      const tell = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return n; };
      for (const [id, list, part] of [['clTopPat', PATTERNS.slice(0, 5), 'topPat'], ['clBottomPat', PATTERNS, 'bottomPat'], ...Object.keys(EXTRAS).map(k => ['cl' + k[0].toUpperCase() + k.slice(1), EXTRAS[k], k])]) {
        $('clKind').querySelector('[data-v="skirt"]').click(); const press = v => $(id).querySelector(`[data-v="${v}"]`).click(); press(list[0][0]); const plain = shot();
        for (const [v, name] of list.slice(1)) { press(v); if (!state.c.dancers.every(d => wearing(d)[part] === v)) out.push(name + ' not worn'); const n = tell(plain, shot()); if (n < 60) out.push(`${name} doesn't show (${n})`); if (gl.getError()) out.push(name + ' upsets the graphics'); } press(list[0][0]); }
      return out; });
    check(!wrong.length, 'Every pattern and extra can be picked, and shows' + (wrong.length ? ': ' + wrong.join(', ') : ''));
    const hung1 = await c.evaluate(() => { $('clUndo').click(); $('clKind').querySelector('[data-v="kilt"]').click(); const M = new Float32Array(BONES * 12), bad = []; let n = 0;
      for (const label of ['Swing', 'Hey for four', 'Do-si-do', 'Long lines']) { const def = POOL.find(d => d.label === label), pv = previewOf(def, { ...def.d }, 8); for (let t = pv.t0; t < pv.t0 + 8; t += 1 / 8) for (const f of figuresAt(pv.c, t)) { figure(M, { ...f, look: f.look0 }); const g = garments(f.look, '#123456', M, f), at = [3, 7, 11].map(i => g.sporran[i] - M[i]), out = at[0] * M[0] + at[1] * M[4], down = at[2]; n++; if (!(out > 0.12 && out < 0.6 && down < -0.05 && down > -0.4) || !g.sporran.every(Number.isFinite)) bad.push(`${label} ${out.toFixed(2)} ${down.toFixed(2)}`); } }
      return { n, bad, tartan: state.c.dancers.every(d => wearing(d).bottomPat === 'tartan' && wearing(d).legs === 'knee') }; });
    check(hung1.tartan && !hung1.bad.length, `Kilts for both roles come in tartan, and the sporran hangs in front (${hung1.n} looked at${hung1.bad.length ? `; ${hung1.bad.length} wrong: ${hung1.bad.slice(0, 3).join('; ')}` : ''})`);
    await c.click('#clDice'); check(await c.evaluate(() => new Set(state.c.dancers.map(d => { const w = wearing(d); return [w.kind, w.topPat, w.bottomPat, w.head, w.neck, w.over, w.legs, w.trim].join(); })).size > state.c.dancers.length * 0.6), 'Surprise me dresses them all differently');
    await c.click('#clPlain'); check(await c.evaluate(() => state.c.dancers.every(d => { const w = wearing(d); return w.topPat === 'plain' && w.bottomPat === 'plain' && Object.keys(EXTRAS).every(k => w[k] === 'none'); })), 'No extras takes every one of them off');
    await c.evaluate(() => { $('hats').value = 'santa'; }); await c.click('#clHead [data-v="cowboy"]'); check(await c.evaluate(() => wearing(state.c.dancers[0]).chosen) && await c.isVisible('#clHats'), 'A hat you choose is worn in place of a holiday hat, and the window says so');
    await c.context().close(); }

  // The Clothes window is longer than most screens: its last button can be scrolled to, on a computer and on a phone.
  for (const [name, o] of [['a computer', { viewport: { width: 1360, height: 700 } }], ['a phone', devices['iPhone 13']]]) { const c = await page(o); await c.evaluate(() => { $('menuClothes').click(); }); await c.waitForTimeout(300); const r = await c.evaluate(() => { const d = $('clothesDialog'); d.scrollTop = 1e5; const b = $('clUndo').getBoundingClientRect(); return { b: b.bottom, h: innerHeight, side: d.scrollWidth - d.clientWidth }; }); check(r.b <= r.h && r.side <= 0, `On ${name}, all of the Clothes window can be reached`);
    // (The whole screen, as a person sees it: the 3D floor above the window isn't black.)
    const png = (await c.screenshot()).toString('base64'), dark = await c.evaluate(async png => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0); const r = floor3.cv.getBoundingClientRect(), z = im.width / innerWidth, d = g.getImageData((r.x + 10) * z, (r.y + 40) * z, 260 * z, 80 * z).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 6) n++; return n / (d.length / 4); }, png); check(dark < 0.02, `and the dancers can be seen behind it (${(dark * 100).toFixed(1)}% black)`); await c.context().close(); }
  // The viewpoints.
  for (const v of ['caller', 'above', 'eyes', 'hall']) { await q.click(`.floorwrap .v3views [data-view="${v}"]`); await q.waitForTimeout(200); l = await look(q); check(l.lark + l.robin > 0.004 && !l.err, `The "${v}" view shows dancers`); if (v === 'eyes') check(await q.evaluate(() => state.highlight != null), 'Looking through a dancer’s eyes follows that dancer'); }
  // Turning, coming closer, and tapping a dancer.
  await q.evaluate(() => followDancer(null)); const cam = () => q.evaluate(() => { floor3.redraw(); return [...floor3.cam.eye, floor3.yaw, floor3.zoom]; });
  let a = await cam(); await q.pull('.floorwrap .v3gl', 160, 30); let b = await cam(); check(Math.abs(b[3] - a[3]) > 0.4 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5, 'Dragging goes round the dance'); check(await q.evaluate(() => state.highlight == null), 'and a drag isn’t taken for a tap');
  await q.focus('.floorwrap .v3gl'); const beat = await q.evaluate(() => state.t); await q.keyboard.press('ArrowLeft'); a = await cam(); check(Math.abs(a[3] - b[3]) > 0.1 && await q.evaluate(t => state.t === t, beat), 'The arrow keys go round it too');
  await q.click('#zoomIn'); b = await cam(); check(b[4] > 1.2, '＋ comes closer'); await q.click('#zoomOut'); await q.click('.floorwrap .v3views [data-view="hall"]');
  // (The camera glides to its place, slowly on a busy computer: tap only once it's there.)
  for (let i = 0, was = ''; i < 60; i++) { await q.waitForTimeout(250); const now = (await cam()).map(v => v.toFixed(3)).join(); if (now === was && i > 2) break; was = now; }
  const spot = await q.evaluate(() => { const r = floor3.cv.getBoundingClientRect(), z = [...floor3.spots].sort((m, n) => m.far - n.far).find(k => k.x > 40 && k.x < r.width - 90 && k.y > 60 && k.y < r.height - 70); return { x: r.x + z.x, y: r.y + z.y, id: z.id }; });
  await q.mouse.click(spot.x, spot.y); check(await q.evaluate(id => state.focusId === id, spot.id), 'Tapping a dancer follows them');
  // Paused, nothing is drawn again and again.
  await q.waitForTimeout(900); check(await q.evaluate(async () => { const gl = floor3.cv.getContext('webgl'), was = gl.drawElements; let n = 0; gl.drawElements = function () { n++; return was.apply(gl, arguments); }; await new Promise(r => setTimeout(r, 400)); delete gl.drawElements; return n === 0; }), 'Paused, it rests instead of drawing the same picture again');
  // The graphics card can forget everything (a phone put away): it comes back.
  check(await q.evaluate(async () => { const x = floor3.cv.getContext('webgl').getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise(r => setTimeout(r, 200)); x.restoreContext(); await new Promise(r => setTimeout(r, 400)); floor3.key = ''; floor3.redraw(); return floor3.on && !floor3.cv.getContext('webgl').isContextLost(); }), 'It survives the graphics card starting again'); l = await look(q); check(l.lark > 0.002, 'and draws the dancers again');

  // The bodies: every part is sound, every haircut goes under a hat without coming through it, and both roles share every cut, build and beard.
  const bodies = await q.evaluate(() => { const G = bodyMesh(), bad = [], v = G.v, points = name => { const [from, n] = G.parts[name], out = []; for (let i = from; i < from + n; i++) out.push(G.i[i] * POINT); return out; };
    if (v.some(x => !Number.isFinite(x))) bad.push('numbers'); if (G.points > 65535) bad.push('too many points'); for (let i = 0; i < v.length; i += POINT) if (Math.abs(Math.hypot(v[i + 3], v[i + 4], v[i + 5]) - 1) > 0.02 || v[i + 8] < 0 || v[i + 8] > 1) { bad.push('point ' + i / POINT); break; }
    HAIRCUTS.forEach((cut, c) => { for (const k of ['', 'hat']) if (!G.parts['hair' + c + k] || G.parts['hair' + c + k][1] < 300) bad.push(cut.name + k); for (const i of points('hair' + c + 'hat')) if (v[i + 2] > 0.215 || (v[i + 2] > 0.18 && Math.hypot(v[i], v[i + 1]) > 0.118)) { bad.push(cut.name + ' comes through a hat'); break; } });
    // Everything there is to wear has its part, for every haircut and build; and no hat lets the top of a head through.
    for (const c in HAIRCUTS) for (const k of ['bandana', 'crown', 'bloom', 'ribbon']) if (!G.parts[k + c]) bad.push(k + c); for (const b of [0, 1]) for (const k of [...EXTRAS.neck, ...EXTRAS.over]) if (k[0] !== 'none' && !G.parts[k[0] + b]) bad.push(k[0] + b); for (const k of ['cap', 'cowboy', 'straw', 'glasses', 'shades', 'sporran', ...EXTRAS.legs.slice(1).map(k => k[0])]) if (!G.parts[k]) bad.push(k);
    const crown = Math.max(...points('body').filter(i => v[i + 6] === BONE.head).map(i => v[i + 2])); for (const k of ['cap', 'cowboy', 'straw']) if (Math.max(...points(k).filter(i => Math.hypot(v[i], v[i + 1]) < 0.06).map(i => v[i + 2])) < crown + 0.004) bad.push('a head comes through the ' + k);
    // Every set can give either role anything it can give the other.
    for (const [id, , pick] of CLOTHES_SETS) { const of = [true, false].map(lark => { const s = new Set(); for (let i = 1; i < 900; i++) for (const [k, x] of Object.entries(pick(dice(i, lark)))) s.add(k + x); return [...s].sort().join(); }); if (of[0] !== of[1]) bad.push(id + ' dresses the roles differently'); }
    const seen = [true, false].map(lark => { const s = new Set(); for (let i = 1; i < 400; i++) { const l = outfit(i, lark); s.add('trim' + l.trim).add('cut' + l.cut).add('build' + l.build).add('beard' + l.beard).add('shoe' + l.shoe); } return [...s].sort().join(); }); if (seen[0] !== seen[1]) bad.push('the roles differ'); return bad; });
  check(!bodies.length, 'Bodies, haircuts and hats are sound, and shared by both roles' + (bodies.length ? ': ' + bodies.slice(0, 6).join(', ') : ''));

  // The dance halls: the menu has them all; the room goes round every kind of set with nothing in the dancers' way; you never look through a wall.
  { const fs = require('fs'), path = require('path'), txt = Object.fromEntries(['butter', 'square-test', 'circle-mixer-test'].map(n => [n, fs.readFileSync(path.join(__dirname, '..', 'dances', n + '.txt'), 'utf8')])), h = await page({ viewport: { width: 760, height: 460 } }); await h.click('#view3dBtn');   // (a small window: it draws hundreds of pictures)
    check(await h.evaluate(() => [...$('hall').options].map(o => o.value).join() === ['plain', ...Object.keys(HALLS)].join() && [...$('hall').options].slice(1).every(o => HALLS[o.value].name === o.textContent) && !!HALLS[$('hall').value]), 'The menu lists every hall, and one is there from the start');
    const got = await h.evaluate(txt => { const bad = [], gl = floor3.cv.getContext('webgl'); let rooms = 0, most = 0; setPlaying(false); $('hats').value = 'none';
      for (const [name, t] of Object.entries(txt)) for (const [lines, sets] of name === 'butter' ? [[1, 1], [4, 6]] : [[2, 3]]) { $('lines').value = lines; $('sets').value = sets; loadDance(t); setPlaying(false); const b = state.c.bounds, mid = (b.minX + b.maxX) / 2;
        for (const id in HALLS) { const r = hallRoom(id, b), at = `${id}, ${name} ${lines}×${sets}`, top = b.maxY + r.h.apron + 0.9; rooms++; most = Math.max(most, r.v.length / 18); if (!r.v.every(isFinite)) bad.push(at + ': numbers');
          if (b.minX < mid - r.W / 2 + 0.9 || b.maxX > mid + r.W / 2 - 0.9 || b.minY < top - r.L + 0.9) bad.push(at + ': too small');
          for (let i = 0; i < r.v.length; i += 6) { const x = r.v[i] + mid, y = r.v[i + 1] + top; if (i / 6 < r.groups.fan[0] && r.v[i + 2] < 2.3 && x > b.minX && x < b.maxX && y > b.minY && y < b.maxY) { bad.push(at + ': something stands among the dancers'); break; } }
          $('hall').value = id; $('hall').dispatchEvent(new Event('change')); for (const [k, [v]] of V3_VIEWS.entries()) for (const yaw of k % 2 ? [0, 3.1] : [1.6, 4.7]) { floor3.look(v); floor3.yaw = yaw; floor3.cam = null; floor3.key = ''; draw(); const e = floor3.cam.eye, w = floor3.walls.split(' ');
            if (w.includes('E') && e[0] > mid + r.W / 2 || w.includes('W') && e[0] < mid - r.W / 2 || w.includes('N') && e[1] > top || w.includes('S') && e[1] < top - r.L || w.includes('C') && e[2] > r.H) bad.push(`${at}, ${v}: a wall in the way`); if (w.length < 3) bad.push(`${at}, ${v}: no room (${w})`); if (v === 'door' && w.length !== 6) bad.push(at + ': the door is outside'); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (gl.getError()) bad.push(at + ': drawing error'); } }
      return { bad, rooms, most }; }, txt);
    await h.waitForTimeout(300); check(!got.bad.length && got.most < 40000, `Every hall fits every set, keeps out of the dancers' way and is open on your side (${got.rooms} rooms, at most ${Math.round(got.most)} faces${got.bad.length ? '; ' + got.bad.slice(0, 5).join('; ') : ''})`);
    await h.click('#hallBtn'); check(await h.isVisible('#hall') && await h.evaluate(() => document.activeElement === $('hall')), 'The hall button opens the menu at the hall'); await h.selectOption('#hall', 'guidingStar'); check(await h.evaluate(() => /Greenfield/.test($('hallNote').textContent)), 'which says where it is');
    await h.evaluate(() => { $('menu').close(); floor3.look('door'); }); await h.reload(); await h.waitForTimeout(500); check(await h.evaluate(() => $('hall').value === 'guidingStar' && floor3.view === 'door' && /C/.test(floor3.walls)), 'It’s remembered');
    await h.evaluate(() => { $('hall').value = 'plain'; $('hall').dispatchEvent(new Event('change')); }); check(await h.evaluate(() => floor3.view === 'hall' && floor3.walls === '' && floor3.el.querySelector('[data-view="door"]').hidden), 'and a plain floor is still there to choose'); }

  // Learn has it too.
  await q.click('#modeLearn'); await q.evaluate(() => { learn.open('Swing'); }); await q.waitForTimeout(400); l = await look(q, 'learn'); check(l.lark > 0.004 && l.robin > 0.004, 'A lesson is danced in 3D too');
  await q.click('#learn3d'); check(!(await on(q)).on && await q.evaluate(() => learn.view().el.hidden), 'and its button turns 3D off everywhere'); await q.click('#learn3d'); await q.click('#modeWatch');
  await q.reload(); await q.waitForTimeout(700); s = await on(q); check(s.on && s.shown, 'It’s remembered for next time');
  await q.click('#view3dBtn'); s = await on(q); check(!s.on && !s.shown && await q.evaluate(() => { draw(); const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; return d.some(v => v > 200); }), 'Turned off, the flat floor is back');

  // The pet goes 3D with the floor, has something to say about it, and twirls when it's happy.
  { const p = await page(), st = () => p.evaluate(() => ({ on: pet3.on, d: pet3.d, say: $('petSay').hidden ? '' : $('petSay').textContent, canvas: !pet3.cv.hidden, svg: getComputedStyle($('petBtn').querySelector('.ppet')).visibility, spins: pet3.spins })), settle = d => p.waitForFunction(d => pet3.d === d && (d || !pet3.on), d, { timeout: 8000 });
    await p.evaluate(() => { setPlaying(false); $('hats').value = 'none'; $('pet').checked = true; pet.me = { hue: 200, hue2: 150, kind: 'cat', coat: 'spots', name: 'Jig', out: false }; petDraw(); petShow(); });
    await p.click('#view3dBtn'); await settle(1); let v = await st(); check(v.canvas && v.svg === 'hidden' && await p.evaluate(s => PET_EGGY.up.includes(s), v.say), `The egg goes 3D with the floor, and something inside has noticed (${v.say})`);
    await p.click('#petBtn'); await p.waitForFunction(() => pet.me.out, null, { timeout: 6000 }); await p.waitForTimeout(200); v = await st(); check(/Jig/.test(v.say) && v.spins === 1, 'It hatches in 3D, and jumps for joy');
    await p.click('#view3dBtn'); await settle(0); v = await st(); check(!v.canvas && v.svg === 'visible' && await p.evaluate(s => PET_DOWN.includes(s), v.say), `Back to flat, it’s the drawing again (${v.say})`);
    await p.click('#view3dBtn'); await settle(1); v = await st(); check(v.canvas && v.spins === 2 && await p.evaluate(s => PET_UP.includes(s), v.say), `and in 3D again it twirls (${v.say})`);
    // Every pet, coat and hat: its colours are in the picture, front and back, nothing is anywhere silly, and it's the size of the drawing.
    const odd = await p.evaluate(() => { const out = [], gl = pet3.cv.getContext('webgl'); for (const kind of PET_KINDS) for (const coat of PET_COATS) for (const hat of ['none', 'santa', 'elf', 'party']) { if (hat !== 'none' && coat !== 'plain') continue;
      pet.me = { hue: 200, hue2: 150, kind, coat, name: 'Jig', out: true }; petDraw(); $('hats').value = hat; petShow();
      for (const half of [0, 1]) { pet3.tricks = half ? [{ name: 'twirl', t: 0.3264 * 1150 - 50 }] : []; pet3.last = performance.now() - 50; pet3.tick(performance.now()); const w = pet3.cv.width, d = new Uint8Array(w * w * 4); gl.readPixels(0, 0, w, w, gl.RGBA, gl.UNSIGNED_BYTE, d); let n = 0, blue = 0, edge = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; if (d[i + 2] > d[i] + 40) blue++; const x = i / 4 % w, y = Math.floor(i / 4 / w); if (!x || !y || x === w - 1 || y === w - 1) edge++; }
        const say = `${kind}, ${coat}, ${hat}${half ? ', from behind' : ''}`; if (n / w / w < 0.15 || n / w / w > 0.45) out.push(`${say}: fills ${(n / w / w).toFixed(2)}`); if (blue / n < 0.45) out.push(`${say}: only ${(blue / n).toFixed(2)} its colour`); if (edge) out.push(`${say}: cut off`); if (gl.getError()) out.push(say + ': an error'); } } pet3.tricks = []; return out; });
    check(!odd.length, `Every pet, coat and hat is drawn, front and back (${odd.slice(0, 4).join('; ') || 'all'})`);
    const jokes = await p.evaluate(() => { const all = [...PET_UP, ...PET_DOWN, ...PET_SOLID, ...PET_FRACTAL, ...PET_EGGY.up, ...PET_EGGY.down], said = []; let same = 0; for (let i = 0; i < 24; i++) { $('view3dBtn').click(); const s = $('petSay').textContent; if (said.slice(-6).includes(s)) same++; said.push(s); } return { long: all.filter(s => s.length > 110), same, n: new Set(said).size, frac: said.some(s => PET_FRACTAL.includes(s)) }; });
    check(!jokes.long.length && !jokes.same && jokes.n > 12 && jokes.frac, `It has plenty of jokes, and doesn’t repeat itself; to and fro all day makes it a fractal (${jokes.n} in 24 presses${jokes.long.length ? '; too long: ' + jokes.long[0] : ''})`);
    // The browser takes its 3D away (as when the computer sleeps): it's the drawing for a moment, never nothing, even if 3D is pressed just then; and it comes back.
    const lost = await p.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = [], is = say => { const gl = pet3.on && pet3.cv.getContext('webgl'); out.push(pet3.on ? (gl.isContextLost() || pet3.cv.hidden ? say + ': gone' : '3D') : getComputedStyle($('petBtn').querySelector('.ppet')).visibility === 'visible' ? 'flat' : say + ': gone'); }, lose = () => pet3.cv.getContext('webgl').getExtension('WEBGL_lose_context').loseContext();
      if (!pet3.on) $('view3dBtn').click(); await wait(900); lose(); await wait(60); is('lost'); $('view3dBtn').click(); await wait(20); $('view3dBtn').click(); is('3D pressed just then'); await wait(30); is('and after'); for (let i = 0; i < 40 && !pet3.on; i++) await wait(200); is('later'); lose(); $('view3dBtn').click(); $('view3dBtn').click(); is('pressed before it noticed'); for (let i = 0; i < 40 && !pet3.on; i++) await wait(200); await wait(200); is('at last'); return out; });
    check(!lost.some(s => /gone/.test(s)) && lost[3] === '3D' && lost[5] === '3D', `If the browser takes its 3D away, the pet is never gone, and comes back in 3D (${lost.join(', ')})`);
    // A browser may quietly load the page again after a while behind another window: there must really be a pet in the picture, moving or not.
    const inked = () => p.evaluate(() => { const c = pet3.cv, gl = c.getContext('webgl'), d = new Uint8Array(c.width * c.height * 4); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, d); let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) n++; return pet3.on ? n / (c.width * c.height) : 0; });
    const seen = [await inked()]; for (const reducedMotion of ['no-preference', 'reduce']) { await p.emulateMedia({ reducedMotion }); await p.reload(); await p.waitForTimeout(600); seen.push(await inked()); }
    await p.evaluate(() => { const gl = pet3.cv.getContext('webgl'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(200); seen.push(await inked()); await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.waitForTimeout(100);
    check(seen.every(n => n > 0.15), `The pet is in the picture when the page opens in 3D, and when it comes back to the front (${seen.map(n => Math.round(n * 100) + '%').join(', ')})`);
    // It spins for a swing.
    const love = await p.evaluate(() => { const r = Math.random; Math.random = () => 0.5; $('hats').value = 'none'; petShow(); const i = state.c.calls.findIndex((k, i) => i && k.fig === 'swing'), n = pet3.spins; pet3.tricks = []; state.playing = true; state.t = state.c.calls[i].t0 - 0.1; petCheer(); state.t = state.c.calls[i].t0 + 0.1; petCheer(); state.playing = false; Math.random = r; return pet3.spins - n; });
    check(love >= 1, 'A swing sets it twirling');
    await p.reload(); await p.waitForTimeout(500); v = await st(); check(v.on && v.d === 1 && !v.say && !v.spins, 'Next time it’s 3D from the start, without a fuss');
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.click('#petBtn'); v = await st(); check(v.say && !v.spins, 'Where the device asks for less motion, it talks but doesn’t spin');
    await p.click('#view3dBtn'); v = await st(); check(!v.on && v.say, 'and goes flat at once'); }

  // Without 3D graphics.
  const n = await page(); await n.evaluate(() => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : was.apply(this, arguments); }; }); await n.click('#view3dBtn'); s = await on(n);
  check(!s.on && !s.box && !s.shown && await n.evaluate(() => /can’t draw 3D/.test($('view3dNote').textContent) && $('view3dBtn').disabled && !pet3.on), 'Where 3D can’t be drawn, it says so and the flat floor (and pet) stays');

  // The buttons keep clear of each other, of the pet and of Stats for nerds, and inside the floor, in any window.
  { const p = await page(), out = []; await p.evaluate(() => { $('pet').checked = true; petShow(); $('view3dBtn').click(); });
    for (const [w, h] of [[1400, 900], [1101, 700], [1000, 700], [999, 700], [700, 800], [390, 664], [320, 568], [844, 390]]) { await p.setViewportSize({ width: w, height: h });
      for (const stats of [false, true]) { await p.evaluate(on => { if (($('nerdsBtn').getAttribute('aria-pressed') === 'true') !== on) $('nerdsBtn').click(); }, stats); await p.waitForTimeout(90);
        out.push(...(await p.evaluate(() => { const f = document.querySelector('.floorwrap').getBoundingClientRect(), bad = [], R = Object.entries({ views: '.floorwrap .v3views', tools: '.zoomctl', pet: '#petBtn', stats: '#nerds' }).map(([n, q]) => [n, document.querySelector(q).getBoundingClientRect()]).filter(q => q[1].width);
          R.forEach(([n, a], i) => { if (n !== 'stats' && (a.left < f.left - 1 || a.right > f.right + 1 || a.top < f.top - 1 || a.bottom > f.bottom + 1)) bad.push(`${n} sticks out`); for (const [m, b] of R.slice(i + 1)) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) bad.push(`${n} and ${m} overlap`); });
          for (const b of document.querySelectorAll('.floorwrap .v3views button')) if (b.scrollWidth > b.clientWidth + 1) bad.push(`“${b.textContent}” doesn’t fit`); if (document.documentElement.scrollWidth > innerWidth) bad.push('the page is too wide'); return bad; })).map(b => `${w} by ${h}${stats ? ', with stats' : ''}: ${b}`)); } }
    check(!out.length, `The buttons on the floor are clear of everything in any window ${out.slice(0, 6).join('; ')}`); }
  await done();
})();
