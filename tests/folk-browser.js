// The dancers people make, in a real browser: making one, keeping them, dancing with them, and other people's files. Run: node tests/folk-browser.js
(async () => {
  const { page, done, check, devices } = await require('./page')();
  const q = await page(), ev = (f, a) => q.evaluate(f, a), wait = ms => q.waitForTimeout(ms);
  // Until somebody makes one, nothing about the floor is different.
  await ev(() => { settings.forNow('view3d', true); show3D(); settings.forNow('hats', 'none'); setPlaying(false); seek(20); draw(); });
  check(await ev(() => folks.all().length === 0 && folks.primary() === null && floorDance.danced.dancers.every(d => !folks.of(d) && !wearing(d).folk) && !WARDROBE.folk), 'With no dancers made, everyone is an ordinary dancer');

  // The window, from the menu.
  await ev(() => { openMenu('dancers'); $('menuFolk').click(); }); await wait(300);
  check(await ev(() => $('folkDialog').open && !$('menu').open && document.querySelectorAll('#folkHome .fpic').length === 6), '☰ Menu › Dancers › My dancers opens, with six people to begin from');
  await ev(() => $('folkNew').click()); await wait(400);
  check(await ev(() => !$('folkBench').hidden && $('folkHome').hidden && $('folkTabs').children.length === 14), 'Make a dancer opens the workbench');

  // Every choice there is can be reached, does something, and can be undone.
  const reach = await ev(() => { const tried = new Set(), stuck = [], names = new Set(); for (const t of [...$('folkTabs').children].map(b => b.dataset.v)) { studio.go(t); if (t === 'ink') $('folkInkAdd').click(); if (t === 'pierce') { const s = $('folkPanel').querySelector('select'); s.value = 'stud'; s.onchange(); if (studio.bench().now.look.pierce.length) tried.add('pierce'); }
      if (t === 'bottom') $('folkPanel').querySelector('[data-v="skirt"]').click();
      const was = JSON.stringify(studio.bench().now.look), list = [...$('folkPanel').querySelectorAll('button[data-v], input[type=range], input[type=checkbox], input[type=color]')]; for (const e of list) { const before = JSON.stringify(studio.bench().now.look); if (!e.isConnected) continue; if (e.tagName === 'BUTTON') e.click(); else if (e.type === 'range') { e.value = +e.value > (+e.min + +e.max) / 2 ? e.min : e.max; e.oninput(); e.onchange(); } else if (e.type === 'checkbox') e.click(); else { e.value = '#12ab9f'; e.oninput(); e.onchange(); }
        const now = studio.bench().now.look, old = JSON.parse(before); for (const k in now) if (JSON.stringify(now[k]) !== JSON.stringify(old[k])) tried.add(k); if (!e.getAttribute('aria-label') && !e.textContent.trim() && !(e.labels && e.labels.length)) names.add(t + ' ' + (e.dataset.v || e.type)); }
      if (JSON.stringify(studio.bench().now.look) === was) stuck.push(t); }
    return { left: Object.keys(Folk.blank()).filter(k => !tried.has(k) && !/^(printT)$/.test(k)), stuck, names: [...names] }; });
  check(!reach.left.length && !reach.stuck.length, `Every part of a dancer has a control that changes it (left: ${reach.left.join(', ') || 'none'}; ${reach.stuck.join(', ')})`); check(!reach.names.length, `and every control has a name for a screen reader ${reach.names.slice(0, 5).join(', ')}`);
  check(await ev(() => { const a = JSON.stringify(studio.bench().now), n = studio.bench().past; $('folkUndo').click(); const b = JSON.stringify(studio.bench().now); $('folkRedo').click(); return n > 50 && a !== b && JSON.stringify(studio.bench().now) === a; }), 'Undo and Redo');
  check(await ev(() => { const v = $('folkView'), at = studio.bench().goal[0]; v.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); return studio.bench().goal[0] !== at; }), 'The arrow keys turn them round');
  check(await ev(() => { studio.paintNow(); const c = $('folkView'), g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < g.length; i += 4) if (g[i] > 200) n++; return n / (g.length / 4) > 0.05; }), 'and they’re in the picture');

  // Leaving asks, once.
  await ev(() => $('folkClose').click()); check(await ev(() => $('folkDialog').open && !$('folkAsk').hidden), 'Closing with something not saved asks first'); await ev(() => $('folkAskStay').click());
  await ev(() => { $('folkName').value = 'Wren'; $('folkName').oninput(); $('folkName').onchange(); $('folkSave').click(); }); await wait(300);
  check(await ev(() => folks.all().length === 1 && folks.primary().name === 'Wren' && folks.place(folks.primary().id)), 'The first one saved is the Primary, and is on the floor');

  // The two of them begin together, wherever that is, and are drawn as themselves.
  await ev(() => { const k = { ...JSON.parse(JSON.stringify(folks.primary())), id: Folk.newId(), name: '<b>Ash</b>', look: Folk.random() }; folks.put(k); folks.star('partner', k.id); }); await wait(200);
  check(await ev(() => ['top', 'middle', 'bottom'].every(w => { folks.choose({ where: w }); const a = folks.place(folks.primary().id), b = folks.place(folks.partner().id); return a && b && a.couple === b.couple && a.role !== b.role; })), 'Primary and Favorite Partner begin as partners: top, middle and bottom');
  check(await ev(() => !$('folkHome').querySelector('b b') && $('folkHome').textContent.includes('<b>Ash</b>')), 'A name is only ever words');
  check(await ev(async () => { $('folkClose').click(); for (let i = 0; i < 80; i++) { floor3.key = ''; draw(); await new Promise(r => setTimeout(r, 15)); if (!folkQueue.size && i > 8) break; } const gl = floor3.cv.getContext('webgl'); return folkBodies.has(folks.primary().look) && gl.getError() === 0 && !floor3.renderer.plain; }), 'and are drawn in the dance');
  const forms = await ev(() => [...$('formation').options].map(o => o.value).map(f => { $('formation').value = f; $('formation').dispatchEvent(new Event('change')); runText(); const a = folks.place(folks.primary().id), b = folks.place(folks.partner().id); draw(); return a && b && a.couple === b.couple ? '' : f; }).filter(Boolean)); check(!forms.length, `in every formation ${forms.join(', ')}`);
  check(await ev(() => { for (const v of ['hall', 'caller', 'above', 'eyes']) { floor3.look(v); draw(); } settings.forNow('hats', 'santa'); draw(); settings.forNow('hats', 'none'); floor3.look('hall'); settings.forNow('view3d', false); show3D(); draw(); settings.forNow('view3d', true); show3D(); return true; }), 'from every place to watch from, in holiday hats, and on the flat floor');
  check(await ev(() => { $('clothesBtn').click(); clothes.pick(folks.place(folks.primary().id).id); const on = $('clothesDialog').classList.contains('isfolk') && /Edit Wren/.test($('clFolk').textContent); $('clothesClose').click(); return on; }), 'In Clothes, one of yours says so, with a way to edit them');

  // Their hands are on the hand's own bone, as everybody's are, so they bend back when palms are pressed in a ricochet; with gloves, rings and nails too.
  const palms = await ev(() => ['none', 'open', 'full'].map(g => { const look = { ...Folk.random(), gloves: g, rings: 'few', nails: '#aa3355', aids: [] }, b = folkMade(look), F = POINT + 2, [from, n] = b.parts.arms, on = { hand: 0, fore: 0 }; for (const h of ['L', 'R']) for (let k = from; k < from + n; k++) { const a = b.i[k] * F, w = [b.v[a + 6], b.v[a + 7]]; if (w[0] === BONE[h].hand && b.v[a + 2] < -0.2) on.hand++; if (w.includes(BONE[h].fore) && w[0] === BONE[h].fore) on.fore++; } return on; }));
  check(palms.every(p => p.hand > 1000 && !p.fore), `Their hands bend at the wrist, rings and gloves and all (${JSON.stringify(palms)})`);

  // Copy, leave out, delete and undo; kept after the page is opened again.
  // In a swing the lark's hand lies on the robin's back, not in it, whatever shapes the two are made (Nicole).
  const sunk = await ev(() => {
    const plain = Folk.random(), F = POINT + 2; for (const k of ['build', 'shoulders', 'chest', 'belly', 'hips', 'arms', 'legs']) plain[k] = 0; Object.assign(plain, { height: 50, aids: [], over: 'none', top: 'tee', topFit: 'easy', topLen: 'hip' });
    return [[{}, {}], [{ height: 95 }, { height: 5 }], [{ height: 5 }, { height: 95 }], [{ build: 100, belly: 100 }, { build: 100, chest: 100, belly: 100 }], [{ build: -100 }, { build: -100 }]].map(([a, b]) => {
      const c = Contra.compile(Contra.parseDance('Formation: improper\nA1\n(16) Neighbors balance and swing'), { lines: 1, sets: 1, passes: 1, loop: false }), looks = { lark: { ...plain, ...a }, robin: { ...plain, ...b } }, k = c.calls[1], h = k.holds.find(h => h.bh === 'back'), M = {};
      folkSeat(c, Object.fromEntries(c.dancers.map(d => [d.id, { id: d.id, look: looks[d.role] }]))); for (const p of peopleAt(c, k.t0 + 6)) poseBones(M[p.d.id] = new Float32Array(BONES * 12), p);
      const at = (m, b, z) => [0, 1, 2].map(r => m[b * 12 + r * 4 + 2] * z + m[b * 12 + r * 4 + 3]), into = (m, p) => { const o = BONE.chest * 12, d = [0, 1, 2].map(r => p[r] - m[o + r * 4 + 3]); return [0, 1, 2].map(n => { const v = [m[o + n], m[o + 4 + n], m[o + 8 + n]]; return (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2); }); };
      const B = folkMade(looks.robin), [from, n] = B.parts.top, skin = (l, u) => { let far = 0; for (let i = 0; i < n; i++) { const p = B.i[from + i] * F; if (B.v[p] < 0 && Math.hypot(B.v[p + 1] - l, B.v[p + 2] - u) < 0.03) far = Math.max(far, -B.v[p]); } return far; };
      return +Math.max(...[-0.26, -0.29, -0.32, -0.35].map(z => { const [f, l, u] = into(M[h.b], at(M[h.a], BONE.R.hand, z)); return skin(l, u) + f; })).toFixed(3); }); });
  check(sunk.every(v => v < 0.032), `In a swing the hand lies on the back, not in it, whatever shapes they are (${sunk.join(', ')})`);
  const list = await ev(() => { studio.show(); const more = (id, t) => [...document.querySelectorAll(`[data-id="${id}"] .fmore button`)].find(b => b.textContent === t).click(), id = folks.primary().id, out = []; more(id, 'Copy'); out.push(folks.all().map(d => d.name).join()); folks.include(folks.all()[1].id, false); out.push(!!folks.place(folks.all()[1].id)); more(id, 'Delete'); out.push(folks.all().length, folks.primary()); $('folkUndrop').click(); out.push(folks.all().length, folks.primary() && folks.primary().name); return out; });
  check(list[0].startsWith('Wren,Wren 2') && list[1] === false && list[2] === 2 && list[3] === null && list[4] === 3 && list[5] === 'Wren', `Copy, leave out of the dances, delete, and undo (${list.join(' | ')})`);
  const kept = await ev(() => JSON.stringify(folks.kept())); await q.reload(); await wait(700); check(await ev(() => JSON.stringify(folks.kept())) === kept, 'They’re all there when the page is opened again');

  // Files: out and in, twice, and a stranger's.
  check(await ev(() => { const text = Folk.write(folks.all()), r = folks.add(Folk.read(text).dancers); return r.added === 0 && r.same === 3; }), 'Your own file again adds nobody twice');
  check(await ev(() => { const r = folks.add(Folk.read(JSON.stringify({ what: 'Folk Dance Simulator dancers', v: 1, dancers: [{ id: folks.all()[0].id, name: '<img src=x onerror="window.bitten=1">', look: { hair: 'zzz', skin: 'red;background:url(x)', ink: [{ d: 'words', p: 'chest', w: '"><script>window.bitten=1</scr' + 'ipt>' }] } }] })).dancers); studio.show(); return r.added === 1 && new Set(folks.all().map(d => d.id)).size === 4 && !$('folkHome').querySelector('img, script') && !window.bitten; }), 'A stranger’s file can’t replace yours or do anything');
  check(await ev(async () => { $('folkClose').click(); await $('backupOpen').onclick(); const s = $('bkFolkSays').textContent, b = { ...folks.kept() }; for (const d of folks.all()) folks.drop(d.id); const r = folks.wear(b); $('backupDialog').close(); return /4/.test(s) && r.added === 4 && folks.primary() && folks.primary().name === 'Wren'; }), 'and a backup brings back everyone, and who’s the Primary');

  // More dancers than places; and a hall full of them.
  check(await ev(() => { const n = floorDance.danced.dancers.length; folks.add(Array.from({ length: n + 6 }, (_, i) => ({ id: Folk.newId(), name: 'D' + i, look: Folk.random() }))); const on = floorDance.danced.dancers.filter(d => folks.of(d)).length; studio.show(); const says = $('folkHome').textContent; $('folkClose').click(); return on === n && /sitting out/.test(says); }), 'With more dancers than places, every place is one of yours and the rest sit out');

  // On a phone: nothing sideways, things big enough to tap, and the picture in sight.
  if (devices) { const c = await page(devices['iPhone 13']); await c.evaluate(() => { studio.show(); document.querySelector('#folkHome .fpic').click(); }); await c.waitForTimeout(500);
    const m = await c.evaluate(() => { const d = $('folkDialog'), small = [...d.querySelectorAll('#folkBench button')].filter(b => b.offsetWidth && b.getBoundingClientRect().height < 24).map(b => b.textContent.slice(0, 20)); return { side: d.scrollWidth - d.clientWidth, small, view: $('folkView').getBoundingClientRect().height, save: $('folkSave').getBoundingClientRect().bottom <= innerHeight + 1, panel: $('folkPanel').getBoundingClientRect().height }; });
    check(m.side <= 1 && !m.small.length && m.view > 120 && m.save && m.panel > 100, `On a phone it all fits (${JSON.stringify(m)})`); }
  await done();
})();
