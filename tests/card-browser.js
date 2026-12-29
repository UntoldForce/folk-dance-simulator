// The caller's card (Call, and an open card in the card box): writing on it, what's kept, and how it fits. Usage: node tests/card-browser.js
(async () => {
  const { page, done, check, devices } = await require('./page')();
  const DANCE = 'Test Reel\nAuthor: Nobody\nFormation: Duple Minor - Improper\n\nA1\n(8) In long lines, go forward and back\n(8) Women allemande left 1 & 1/2\nA2\n(4) Partner balance\n(12) Partner swing\nB1\n(8) Circle left 3/4\n(8) Neighbor swing\nB2\n(8) Circle left 3/4\n(8) Neighbor swing\n';
  const put = q => q.evaluate(t => { loadDance(t); setMode('call'); }, DANCE).then(() => q.waitForTimeout(350));
  const line = (q, n) => q.locator('#cvCard .iline').nth(n), kept = q => q.evaluate(() => { const c = cardBox.all()[0]; return c && JSON.parse(JSON.stringify({ notes: c.notes, marks: c.marks, called: c.called, tags: c.tags, difficulty: c.difficulty, text: c.text })); });
  const saved = q => q.evaluate(() => new Promise(ok => { const r = indexedDB.open('contra-cardbox', 1); r.onsuccess = () => { const g = r.result.transaction('cards').objectStore('cards').getAll(); g.onsuccess = () => ok(g.result.length ? { notes: g.result[0].notes, marks: g.result[0].marks.length, called: g.result[0].called.length } : null); }; }));

  // Nothing at the right edge is trimmed: the card looks the same when nothing is allowed to trim it. (Ryan: the beats were cut off.)
  const trimmed = async (q, font) => q.evaluate(f => { const s = document.getElementById('tfont') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'tfont' })); s.textContent = f ? `.icard { font-family: ${f} !important; font-style: italic; }` : ''; callerView.build();
    const out = []; for (const b of $('cvCard').querySelectorAll('.ibeats')) { const cx = document.createElement('canvas').getContext('2d'), st = getComputedStyle(b); cx.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; const m = cx.measureText(b.textContent), lean = Math.max(0, m.actualBoundingBoxRight - m.width), r = b.getBoundingClientRect(), end = r.right - parseFloat(st.paddingRight) + lean;
      for (let p = b.parentElement; p; p = p.parentElement) { if (getComputedStyle(p).overflowX !== 'visible') { const c = p.getBoundingClientRect().left + p.clientLeft + p.clientWidth; if (end > c + 0.2) out.push(`${b.textContent} by ${(end - c).toFixed(1)} in ${p.className || p.id}`); } if (p.id === 'cvCard') break; } if (end > r.right) out.push(`${b.textContent} leans past its box`); }
    return out; }, font);
  const sizes = [[1360, 850], [1024, 720], [1800, 1000], [820, 1100], [390, 664], [320, 568]];
  await Promise.all(sizes.map(async ([w, h]) => {
    const q = await page({ viewport: { width: w, height: h } }); await put(q); const bad = [];
    for (const f of ['', 'Georgia, serif', 'monospace']) bad.push(...await trimmed(q, f)); await q.evaluate(() => { document.getElementById('tfont').textContent = ''; callerView.build(); });
    const fit = await q.evaluate(() => { const el = $('cvCard'), R = e => e.getBoundingClientRect(), T = R($('callerView').querySelector('.cvhead')), L = [...$('callerView').querySelectorAll('.cvhead > *')].filter(e => e.id !== 'cvTitle' && R(e).width);
      return { whole: el.scrollHeight <= el.clientHeight + 1, size: parseFloat(getComputedStyle(el).fontSize), wide: el.scrollWidth <= el.clientWidth + 1, page: document.documentElement.scrollWidth <= innerWidth, bar: T.height, near: L.every((a, i) => !i || R(a).left >= R(L[i - 1]).right - 1) }; });
    check(!bad.length && fit.wide && fit.page && fit.bar < 50 && fit.near, `${w} by ${h}: no beat is trimmed in any handwriting, the bar is one row, and nothing sticks out (${JSON.stringify(fit)}) ${bad.slice(0, 3).join('; ')}`);
    if (w >= 1360) check(fit.whole && fit.size >= 23, `${w} by ${h}: the whole dance shows at once, in writing as big as fits (${fit.size})`);
  }));

  const q = await page(); await put(q);
  check(await q.evaluate(() => cardBox.all().length === 0 && !onCard.id && $('cvCard').querySelector('.inotes').hidden), 'Looking at a dance in Call doesn’t make a card of it');
  // Tapping a move goes to it, this time through.
  await q.evaluate(() => { seek(floorDance.danced.perPass * 2 + 1); }); await line(q, 3).click(); await q.waitForTimeout(100);
  check(await q.evaluate(() => Math.abs(dancePlayer.beat - (floorDance.danced.perPass * 2 + 20)) < 0.01 && $('cvWhere').textContent === 'Time 3 of 8'), 'Tapping a move goes to it, in the same time through');
  // Writing: the notes, a move in the caller's own words, and a note under it.
  await q.click('#cvWrite'); await q.locator('#cvCard .inotes textarea').pressSequentially('Good opener\nBouncy tune', { delay: 5 });
  await line(q, 1).locator('.itext').click(); await q.locator('.ipen input').nth(0).fill('Robins, left hand, once and a half'); await q.locator('.ipen input').nth(1).fill('to your partner'); await q.keyboard.press('Enter');
  await line(q, 7).locator('.itext').click(); await q.locator('.ipen input').nth(1).fill('new neighbors next'); await q.locator('.ipen button').click();
  let k = await kept(q); check(await q.evaluate(() => cardBox.all().length) === 1 && k.notes === 'Good opener\nBouncy tune' && k.marks.length === 2 && k.marks[0].say === 'Robins, left hand, once and a half' && /Women allemande left/.test(k.text) && !/once and a half/.test(k.text), 'Writing on a dance makes one card for it, and leaves the dance itself alone');
  await q.locator('.cvfoot .stars').first().locator('button').nth(2).click(); await q.locator('.cvfoot label input').fill('easy, wedding'); await q.locator('.cvfoot .called > button').click(); await q.keyboard.type('Greenfield'); await q.waitForTimeout(650);
  k = await kept(q); const s = await saved(q), today = await q.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  check(k.difficulty === 3 && k.tags.join() === 'easy,wedding' && k.called.length === 1 && k.called[0].on === today && k.called[0].at === 'Greenfield', `Stars, tags, and when and where it was called are written there too (${JSON.stringify([k.difficulty, k.tags, k.called])})`);
  check(s && s.notes === 'Good opener\nBouncy tune' && s.marks === 2 && s.called === 1, `It’s all saved as it’s written (${JSON.stringify(s)})`);
  await q.click('#cvWrite'); await q.evaluate(() => { seek(4); callerView.update(); });
  let v = await q.evaluate(() => ({ next: $('cvNext').textContent, cue: $('cvCue').textContent, notes: $('cvCard').querySelector('.inotes span').textContent, foot: $('cvCard').querySelector('.cvfoot').textContent, boxes: $('cvCard').querySelectorAll('input, textarea').length, last: $('cvCard').querySelectorAll('.iline')[7].querySelector('.imark').textContent, other: $('cvCard').querySelectorAll('.iline')[5].querySelector('.imark').hidden }));
  check(v.next === 'A1: Robins, left hand, once and a half' && v.cue === 'to your partner' && /Good opener/.test(v.notes) && /★★★/.test(v.foot) && /Greenfield/.test(v.foot) && /wedding/.test(v.foot) && !v.boxes && v.last === 'new neighbors next' && v.other, 'Done: the card reads as it was written, the next call is in the caller’s words, and the same move in another part has no note');
  // The last time through.
  check(await q.evaluate(() => { seek(floorDance.danced.total - 1); callerView.update(); return $('cvNext').textContent === 'The dance ends' && /^Last time/.test($('cvWhere').textContent); }), 'The last call of the last time says the dance ends');
  // What's written follows its move when the dance changes round it, and is never put on another move.
  const after = async t => { await q.evaluate(t => { $('danceText').value = t; runText(); }, t); await q.waitForTimeout(250); return q.evaluate(() => ({ marks: [...$('cvCard').querySelectorAll('.iline')].map(l => l.querySelector('.imark').textContent), left: $('cvCard').querySelector('.ileft').hidden ? '' : $('cvCard').querySelector('.ileft').textContent })); };
  await q.evaluate(() => { settings.forNow('autoSave', false); });
  let a = await after(DANCE.replace('A1\n(8) In long', 'A1\n(0) Take hands\n(8) In long')); check(a.marks[2] === 'to your partner' && !a.left, `A note stays with its move when one is put in before it (${JSON.stringify(a.marks)})`);
  a = await after(DANCE.replace('Women allemande left 1 & 1/2', 'Women chain')); check(a.marks[1] === '' && /once and a half/.test(a.left) && /to your partner/.test(a.left), 'When the move itself changes, what was written is kept under the dance, not put on the new move');
  await after(DANCE);
  // The open card: the same writing there, and in the file it saves and reads back.
  const back = await q.evaluate(async () => { const c = cardBox.all()[0], t = cardBox.toText(c), r = cardBox.fromText(t); return { t, same: JSON.stringify([r.notes, r.called, r.tags, r.difficulty, r.marks.map(m => [m.p, m.i, m.t, m.say, m.note]), r.text.trim().replace(/\n+/g, '\n')]) === JSON.stringify([c.notes, c.called, c.tags, c.difficulty, c.marks.map(m => [m.p, m.i, m.t, m.say, m.note]), c.text.trim().replace(/\n+/g, '\n')]) }; });
  check(back.same && /^Your words: A1\.2 \| Robins, left hand/m.test(back.t) && /^Move note: B2\.2 \| new neighbors next/m.test(back.t) && /^Called: \d{4}-\d\d-\d\d \| Greenfield/m.test(back.t), 'Saved as a file and read back, everything written is still there');
  check(await q.evaluate(async () => { const r = await cardBox.importText(cardBox.allText()); return r.added === 0 && r.same === 1; }), 'A backup brought back to where it came from makes no second card');
  await q.evaluate(() => cardBox.show(onCard.id)); await q.waitForTimeout(250); await q.locator('#detailCard .itext').nth(2).click(); await q.locator('#detailCard .ipen input').nth(1).fill('<b>big</b> & bouncy'); await q.locator('#detailCard .ipen button').click();
  v = await q.evaluate(() => ({ box: $('detailCard').querySelectorAll('.imark')[2].textContent, plain: !$('detailCard').querySelector('.imark b'), call: $('cvCard').querySelectorAll('.imark')[2].textContent, called: $('detailCalled').querySelectorAll('.calledrow').length }));
  check(v.box === '<b>big</b> & bouncy' && v.plain && v.call === v.box && v.called === 1, `The open card can be written on in the same way, and Call shows it (${JSON.stringify(v)})`);
  await q.click('#detailBack'); check(/Called .*Greenfield/.test(await q.textContent('#boxGrid .icard')) && await q.evaluate(() => { $('boxSearch').value = 'greenfield'; $('boxSearch').oninput(); const n = $('boxGrid').querySelectorAll('.icard').length; $('boxSearch').value = ''; return n; }) === 1, 'The small card says when it was called, and searching finds what’s written');
  check(!/bouncy|Greenfield|opener/.test(decodeURIComponent(await q.evaluate(() => Contra.unpackDance ? JSON.stringify(Contra.unpackDance(Contra.packDance($('danceText').value))) : ''))), 'None of it goes in a share link'); await q.click('#boxClose');

  // The size of the writing, only the card, and the screen staying on.
  const size = () => q.evaluate(() => parseFloat(getComputedStyle($('cvCard')).fontSize)), s0 = await size(); await q.click('#cvBigger'); const s1 = await size(); await q.reload(); await q.waitForTimeout(700); const s2 = await size(); await q.click('#cvSmaller'); const s3 = await size();
  check(s1 > s0 * 1.1 && Math.abs(s2 - s1) < 1.1 && s3 < s2, `A+ makes the writing bigger, it’s remembered, and A− makes it smaller (${[s0, s1, s2, s3]})`);
  await q.click('#cvAlone'); await q.waitForTimeout(250); v = await q.evaluate(() => ({ floor: $('floor').offsetWidth, bar: $('playbar').offsetHeight, end: $('callerView').getBoundingClientRect().bottom <= $('playbar').getBoundingClientRect().top + 1 })); await q.click('#pbPlay'); await q.waitForTimeout(400);
  check(!v.floor && v.bar > 40 && v.end && await q.evaluate(() => dancePlayer.playing), 'Only the card: the floor goes, and the play bar comes'); await q.click('#pbPlay'); await q.click('#cvAlone'); check(await q.isVisible('#floor') && await q.isHidden('#playbar'), 'and back again');
  const w = await page(); await w.evaluate(() => { window.held = 0; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { held++; const l = new EventTarget(); l.release = async () => { held--; l.dispatchEvent(new Event('release')); }; return l; } } }); }); await put(w); const h1 = await w.evaluate(() => held); await w.evaluate(() => { setMode('call'); setMode('watch'); }); await w.waitForTimeout(100);
  check(h1 === 1 && await w.evaluate(() => held) === 0, 'The screen is kept on in Call, and only there');
  // Step by step, under its move (it stood beside it, squeezing the words).
  await put(w); await w.evaluate(() => { $('detail').checked = true; $('detail').dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(300);
  check(await w.evaluate(() => [...$('cvCard').querySelectorAll('.iline')].every(l => { const a = l.querySelector('.itext').getBoundingClientRect(), b = l.querySelector('.isteps').getBoundingClientRect(); return b.top >= a.bottom - 1 && b.width > a.width; })), 'Step by step stands under its move, right across the card');

  // On a phone.
  const p = await page(devices['iPhone 13']); await put(p); await p.tap('#cvWrite'); await line(p, 5).locator('.itext').tap(); await p.locator('.ipen input').nth(1).fill('hello'); await p.waitForTimeout(200);
  v = await p.evaluate(() => { const c = $('cvCard').getBoundingClientRect(), i = document.activeElement.getBoundingClientRect(), small = [...$('callerView').querySelectorAll('button')].filter(b => b.offsetWidth && !b.classList.contains('itext') && !b.classList.contains('winx') && !b.classList.contains('textlink') && !b.closest('.stars') && b.offsetHeight < 36).map(b => b.textContent); return { in: i.top >= c.top && i.bottom <= c.bottom + 1, font: parseFloat(getComputedStyle(document.activeElement).fontSize), small, next: $('cvNextBox').offsetHeight }; });
  check(v.in && v.font >= 16 && !v.small.length && !v.next, `On a phone, the box being written in is in view, and big enough to tap (${JSON.stringify(v)})`);
  await done();
})();
