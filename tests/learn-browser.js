// The Learn page: a lesson for every move, from both roles, that agrees with how the simulator dances it. Run: node tests/learn-browser.js
(async () => {
  const { page, done, check, devices } = await require('./page')();
  const q = await page();
  await q.click('#modeLearn'); await q.waitForTimeout(300);
  check(await q.isVisible('#learnSteps') && await q.isHidden('.app') && await q.textContent('#learnTitle') === 'Swing', 'Learn opens on a lesson, in place of the dance');
  // Every move, as both roles.
  const r = await q.evaluate(() => {
    const out = { n: 0, none: [], bad: [], same: 0, hands: [] };
    for (const d of POOL.filter(d => d.fig)) {
      if (!LESSONS[d.label] || !DESCRIPTIONS[d.label]) { out.none.push(d.label); continue; }
      out.n++;
      const text = {};
      for (const role of ['L', 'R']) for (const side of d.side ? ['L', 'R'] : [null]) {
        learn.me.role = role; learn.open(d.label, side ? { side } : {});
        const all = $('learnLesson').textContent, st = learn.me.steps, me = learn.me, c = me.pv.c, n = me.pv.beats;
        if (/[{}]|undefined|NaN|null/.test(all)) out.bad.push(`${d.label} ${role}: words left unfilled`);
        if (/\b(he|she|him|her|his|hers)\b/i.test(all)) out.bad.push(`${d.label}: ${all.match(/.{20}\b(he|she|him|her|his|hers)\b.{10}/i)[0]}`);
        if (st.some((s, i) => !s.text || (i && s.from <= st[i - 1].from)) || st[0].from !== 0) out.bad.push(`${d.label} ${role}: steps out of order`);
        if (!c.dancers.find(x => x.id === me.id) || (me.id.endsWith(role) === false)) out.bad.push(`${d.label}: you are ${me.id}`);
        if (side !== 'L') text[role] = st.map(s => s.text).join(' ');
        // Told to stand still for the whole move: the dancer hardly moves. Told to walk: they do.
        let far = 0; const a = Contra.poseAt(c, me.id, me.pv.t0); for (let t = 0; t <= n; t += 0.25) { const p = Contra.poseAt(c, me.id, me.pv.t0 + t); far = Math.max(far, Math.hypot(p.x - a.x, p.y - a.y)); }
        if (/^(Stand still|Wait\.)/.test(st[0].text) && far > 0.75) out.bad.push(`${d.label} ${role}: told to stand still, but goes ${far.toFixed(1)} m`);
        // A hand the lesson says you give or take, or are given: at some time in the move that hand of yours is held (or on somebody).
        for (const s of st) for (const m of s.text.matchAll(/[Yy]our (left|right) hand (?:on|in theirs|to theirs|to the|in the middle)|[Gg]ive (?:\w+ ){1,3}your (left|right) hand|[Tt]ake (left|right) hands/g)) {
          const h = (m[1] || m[2] || m[3]) === 'left' ? 'L' : 'R'; let held = false;
          for (let t = 0; t < n && !held; t += 0.125) held = !!Contra.handState(c, me.id, me.pv.t0 + t)[h];
          if (!held && !/hip/.test(s.text)) out.hands.push(`${d.label} (${role}${side ? ', ' + side : ''}): “${m[0]}”`);
        }
      }
      if (text.L === text.R) out.same++;
    }
    return out;
  });
  check(!r.none.length && r.n > 90, `every one of the ${r.n} moves has a lesson ${r.none.join(', ')}`);
  check(!r.bad.length, `each makes sense as a lark and as a robin ${r.bad.slice(0, 8).join('; ')}`);
  check(!r.hands.length, `a hand the lesson uses is a hand the simulator uses ${[...new Set(r.hands)].slice(0, 12).join('; ')}`);
  // Choosing who you are.
  await q.click('#learnList [data-move="Robins chain"]'); await q.click('#learnOpts button:has-text("Robin")'); const asR = await q.textContent('#learnSteps');
  await q.click('#learnOpts button:has-text("Lark")'); const asL = await q.textContent('#learnSteps');
  check(/pull past/i.test(asR) && !/pull past/i.test(asL) && await q.evaluate(() => learn.me.id.endsWith('L')), 'the robins chain reads differently for a lark and a robin');
  await q.click('#learnList [data-move="Allemande"]'); await q.click('#learnOpts button:has-text("Left")');
  check(/left hands/.test(await q.textContent('#learnSteps')) && /left/.test(await q.textContent('#learnSay')), 'an allemande by the left: the lesson says left');
  await q.click('#learnList [data-move="Cast off"]'); await q.click('#learnOpts button:has-text("The twos")');
  check(await q.evaluate(() => /2/.test(learn.me.id)), 'a move for one couple can be learned as the other');
  // The step being danced lights up; clicking one goes there; the keys go a beat at a time.
  await q.click('#learnList [data-move="Do-si-do"]'); await q.click('#learnSteps li:nth-child(3) button'); await q.waitForTimeout(80);
  check(await q.evaluate(() => learn.me.t === 4 && !learn.me.playing && $('learnSteps').children[2].classList.contains('on')), 'click a step: the dance goes there, and the step lights up');
  await q.evaluate(() => document.activeElement.blur()); await q.keyboard.press('ArrowRight'); await q.keyboard.press('ArrowRight'); await q.keyboard.press('ArrowRight'); await q.waitForTimeout(80);
  check(await q.evaluate(() => $('learnSteps').children[3].classList.contains('on')), 'the arrow keys go beat by beat');
  await q.click('#learnPlay'); await q.waitForTimeout(500); check(await q.evaluate(() => learn.me.t > 0 && learn.me.playing), 'Play plays it');
  // Finding, sizes, and coming from the editor.
  await q.fill('#learnSearch', 'gnat'); check(await q.locator('.lmove').count() === 1, 'searching finds the move'); await q.fill('#learnSearch', '');
  const w0 = (await q.box('#learnLesson')).width; await q.pull('#splitLesson', -80, 0); check((await q.box('#learnLesson')).width > w0 + 60, 'the lesson can be made wider'); await q.locator('#splitLesson').dblclick();
  await q.evaluate(() => { setMode('edit'); const d = POOL.find(x => x.label === 'Petronella'); openExplorer(d, { ...d.d }, 4); }); await q.click('#exLearn');
  check(await q.isVisible('#learnSteps') && await q.textContent('#learnTitle') === 'Petronella', 'Explore › Learn it step by step opens the lesson');
  await q.evaluate(() => { $('roleNames').value = 'gents'; $('roleNames').dispatchEvent(new Event('change')); }); await q.click('#modeWatch'); await q.click('#modeLearn');
  check(await q.isVisible('#learnOpts button:has-text("Gent")'), 'the lessons use your role names');
  await q.reload(); await q.waitForTimeout(500); check(await q.textContent('#learnTitle') === 'Petronella', 'the page remembers where you were');
  // Whatever the window's size, the whole picture shows and nothing lies over anything else.
  { const p = await page(), out = []; await p.click('#modeLearn');
    for (const d3 of ['flat', '3D']) { if (d3 === '3D') await p.click('#learn3d');
      for (const [w, h] of [[390, 664], [700, 900], [1000, 600], [1100, 600], [1100, 850], [1101, 600], [1366, 650], [1920, 1080]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => learn.open('Hey for four')); await p.waitForTimeout(80);
        const bad = await p.evaluate(() => { const r = e => e.getBoundingClientRect(), over = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1, f = r($('learnFloor')), m = r($('learnMain')), pic = [...$('learnFloor').querySelectorAll('canvas')].filter(e => e.offsetHeight).map(r);
          return [pic.some(q => q.bottom > f.bottom + 1) && 'the picture is cut off', over(f, r($('learnLesson'))) && 'the picture covers the lesson', over(m, r($('learnLesson'))) && 'the cards overlap', over(f, r(document.querySelector('.lctl'))) && 'the picture covers its buttons', f.height < 200 && 'the picture is tiny'].filter(Boolean); });
        out.push(...bad.map(b => `${d3}, ${w} by ${h}: ${b}`)); } }
    check(!out.length, `the picture is whole and clear of the words in any window ${out.slice(0, 6).join('; ')}`); }
  const p = await page({ ...devices['iPhone 13'] });
  await p.click('#modeLearn'); await p.waitForTimeout(200); check(await p.isVisible('#learnList') && await p.isHidden('#learnMain'), 'phone: the list first');
  await p.click('#learnList [data-move="Star"]'); await p.waitForTimeout(200); check(await p.isVisible('#learnMain') && await p.isHidden('#learnList') && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: then the lesson, in its place, nothing off the side');
  await p.click('#learnBack'); check(await p.isVisible('#learnList'), 'phone: and ‹ goes back');
  await done();
})();
