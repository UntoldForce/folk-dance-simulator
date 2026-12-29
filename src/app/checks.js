// The ratings at the top of Checks: each with the question it answers, its stars, what they mean in the hall, and why.
// A reason about a moment in the dance is a button that goes there. Then the dance at a glance, moment by moment.
const starText = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const MAP_ROWS = [['lost', 'Getting lost', q => q.lost / 0.6], ['rough', 'Interruptions', q => q.rough / 1], ['work', 'Footwork', q => (q.work - 0.2) / 0.9]];
const mapHeight = v => Math.round(100 * Math.max(0, Math.min(1, v)));
const inWords = v => (v < 12 ? 'very little' : v < 35 ? 'a little' : v < 65 ? 'some' : 'a lot');
function showRatings() {
  const r = floorDance.ratings, el = $('ratings');
  if (r === undefined) { if (!el.childElementCount) el.innerHTML = '<p class="rnote">Ratings: working them out…</p>'; el.classList.add('waiting'); return; }
  el.classList.remove('waiting');
  if (!r) { el.innerHTML = '<p class="rnote">Ratings: this dance doesn’t run, so it can’t be rated.</p>'; return; }
  const open = new Set([...el.querySelectorAll('details[open]')].map(d => d.dataset.k)), words = t => nerdEsc(roleWords(t));
  const f = r.facts, beats = n => (n ? `${n} beats` : 'none'), end = r.map.length ? r.map[r.map.length - 1].t + r.map[r.map.length - 1].beats : 64;
  const why = w => (w.t == null ? `<li>${words(w.text)}</li>` : `<li><button type="button" class="rgo" data-t="${w.t}" title="Go to this moment">${words(w.text)}</button></li>`);
  const parts = r.map.filter((q, i) => !i || r.map[i - 1].part !== q.part);
  el.innerHTML = (r.sure ? '' : `<p class="rguess"><b>A rough guess:</b> ${words(r.doubt.join(' and '))}.</p>`)
    + RATINGS.map(([k, name, , hall, asks]) => `<details data-k="${k}"${open.has(k) ? ' open' : ''}><summary><b>${name}</b><span class="rstars" role="img" aria-label="${r[k].stars} of 5 stars">${starText(r[k].stars)}</span><span class="rword">${hall[r[k].stars - 1]}</span></summary>
    <p class="rask">${asks}</p><ul>${r[k].why.map(why).join('')}</ul></details>`).join('')
    + `<div class="rmap"><h3>The dance at a glance</h3>
      <div class="rmaprows"><div class="rlabels" aria-hidden="true">${MAP_ROWS.map(m => `<span>${m[1]}</span>`).join('')}</div>
      <div class="rstrip">${r.map.map(q => { const h = MAP_ROWS.map(m => mapHeight(m[2](q))); return `<button type="button" class="rcol" data-t="${q.t}" style="left:${100 * q.t / end}%;width:${100 * q.beats / end}%" data-say="${words(`${q.part}: ${q.name}`)}" aria-label="${words(`${q.part}, ${q.name}. Getting lost: ${inWords(h[0])}. Interruptions: ${inWords(h[1])}. Footwork: ${inWords(h[2])}.`)}">${h.map(v => `<i><b style="height:${v}%"></b></i>`).join('')}</button>`; }).join('')}</div>
      <span></span><div class="rparts" aria-hidden="true">${parts.map(q => `<span style="left:${100 * q.t / end}%">${nerdEsc(q.part || '')}</span>`).join('')}</div></div>
      <p class="rsay" id="ratingSay">Taller means more. Tap a moment to go there.</p></div>
    <p class="rfacts"><b>For the caller:</b> partner swing ${beats(f.partnerSwing)}, neighbor swing ${beats(f.neighborSwing)}; ${f.pieces} different pieces to teach; each dancer ${f.rest < 1 ? 'is never left standing' : `stands and waits about ${Math.round(f.rest)} beats`}.</p>
    <p class="rnote">The stars describe a dance; they don’t say how good it is. Many favorites are hard, or stop and go, on purpose.</p>`;
  const say = el.querySelector('#ratingSay'), usual = say.textContent;
  for (const b of el.querySelectorAll('.rcol')) { b.onpointerenter = b.onfocus = () => { say.textContent = b.dataset.say; }; b.onpointerleave = b.onblur = () => { say.textContent = usual; }; }
  // (Two beats early, to see it coming; on a phone, where Checks covers the floor, it closes.)
  for (const b of el.querySelectorAll('[data-t]')) b.onclick = () => {
    const c = floorDance.danced; seek(passAt(dancePlayer.beat) * c.perPass + Math.max(0, +b.dataset.t - 2)); if (matchMedia('(max-width: 760px)').matches) $('checksDialog').close(); setPlaying(true);
  };
}
// Checks: a red / yellow / green count on the summary line; open it to see what failed.
for (const what of ['dance', 'rated']) floorDance.on(what, showChecks);
// How experienced dancers must be for the progression to work, and the ratings, which use it: on their own standard floor, so a dance always gets
// the same stars. In the background, so the page never stops for them; the text as it was read, and the swing setting they use.
floorDance.on('dance', () => { const run = floorDance.run; levelWorker.level(floorDance.text, settings.swingRate || 4).then(r => floorDance.rate(run, r)); });
function showChecks() {
  showRatings();
  const c = floorDance.danced, ul = $('checks'), items = [];
  const pr = c.progression, MULTI = { 2: 'double', 3: 'triple', 4: 'quadruple', 5: 'quintuple' };
  // (A double progression is named, and when the card says otherwise, that too: Nicole, Beneficial Tradition.)
  const said = floorDance.written && floorDance.written.meta && floorDance.written.meta.progression ? Number(floorDance.written.progression) || 0 : 0;
  const word = c.twice && pr.expected === 2 ? 'two places, one in each time through the tune' : pr.expected === 1 ? 'one place' : `${pr.expected} places (a ${MULTI[pr.expected] || pr.expected + '-place'} progression${said && said !== pr.expected ? `, though the card says ${said === 1 ? 'single' : MULTI[said] || said}` : ''})`;
  const times = pr.passes === 1 ? 'after one time through' : `every time through (${pr.passes} times)`;
  if (c.kind === 'square' || c.kind === 'set') {
    // Squares, circles and fixed sets: everyone should end in a place (who is where depends on the dance).
    const place = c.kind === 'set' ? 'a place in the set, facing across' : 'a place in the ring, facing in';
    if (pr.firstBad < 0) items.push(['ok', `Everyone ends ${times} in ${place}.`]);
    else items.push(['bad', `In time ${pr.firstBad + 1}, ${pr.total - pr.good} of ${pr.total} dancers don't end in ${place}. Watch the end of that time through to see where they go.`]);
  } else if (pr.firstBad < 0) {
    // (And the formation they're in as they meet new neighbors, which can differ from how the dance lines up: Nicole.)
    const pf = Contra.progressesIn(c), pfText = !pf ? '' : /^(improper|indecent|proper|Becket)$/.test(pf) ? `, in ${pf} formation` : `, in ${pf}`;
    items.push(['ok', `Progression works ${times}${pfText}: dancing couples move ${word.replace(/^(one place|two places|\d+ places)/, '$1 along')} and face their new neighbors; couples out at the ends come back in with their new role.`]);
  }
  else items.push(['bad', `Progression breaks in time ${pr.firstBad + 1}: ${pr.total - pr.good} of ${pr.total} dancers don't end ${word.replace(/^(one place|two places|\d+ places)/, '$1 along')}, on their own side, facing across. Watch the end of that time through to see where they go.`]);
  // How experienced the dancers must be for the progression to work (longways and Becket sets).
  if (c.kind === 'longways' || c.kind === 'becket') {
    const L = floorDance.level, xpNow = settings.experience;
    if (L === undefined) items.push(['ok', 'Progression difficulty: working it out…']);
    else if (L === null) items.push(['warn', 'Progression difficulty: the progression doesn’t work even with expert dancers.']);
    else {
      const pct = Math.round(L.level * 100), who = { clueless: 'any dancers, even clueless ones', beginner: 'beginners and up', intermediate: 'intermediate dancers and up', experienced: 'experienced dancers and up', expert: 'expert dancers only' }[L.name];
      items.push([pct > xpNow ? 'warn' : 'ok', `Progression difficulty: works with ${who}${pct > xpNow ? `; the dancers are set to ${xpNow}% in ☰ Menu › Dancers, so they get lost` : ''}.`]);
    }
  }
  // A move from the pool that isn't animated yet is a caution; text the simulator can't recognise is a problem.
  const notYet = w => w.call && moveOf(w.call);
  for (const w of c.warnings) {
    if (notYet(w)) items.push(['warn', `${w.part}: “${w.call.text}” (${notYet(w).label}) isn't animated yet. Dancers stand still for those ${w.call.beats} beats.`]);
    else items.push([w.level === 'info' ? 'warn' : w.level, w.text]);
  }
  if (!c.warnings.some(w => w.call)) items.push(['ok', 'Every figure is animated.']);
  if (!c.warnings.some(w => w.hands)) items.push(['ok', 'Hands: every hand hold can reach, and nobody holds two people with one hand.']);
  if (!c.warnings.some(w => w.logic && w.level !== 'info')) items.push(['ok', 'Moves make sense: each hand does one job at a time, hands are used as each move is danced, each move is danced with the people it names, and nobody has to run, spin or jump.']);
  if (!c.warnings.some(w => /beats long/.test(w.text))) items.push(['ok', `Every part is 16 beats and the dance is ${c.twice ? '128: two times through the tune' : '64'}.`]);
  if (!c.warnings.some(w => /musical phrase/.test(w.text))) items.push(['ok', '8- and 16-beat figures start on a phrase.']);
  const count = l => items.filter(i => i[0] === l).length;
  // (On a phone, one dot for the checks: red if there's a problem, amber for cautions, else green.)
  $('checkDot').className = 'phoneonly checkdot ' + (count('bad') ? 'bad' : count('warn') ? 'warn' : 'ok');
  $('checkDot').setAttribute('aria-label', `Checks: ${count('bad')} problems, ${count('warn')} cautions`);
  $('menuChecksSum').textContent = count('bad') ? `${count('bad')} problem${count('bad') === 1 ? '' : 's'}` : count('warn') ? `${count('warn')} to look at` : 'all fine';
  $('lights').innerHTML = [['bad', 'problem', 'problems'], ['warn', 'caution', 'cautions'], ['ok', 'passed', 'passed']]
    .map(([l, one, many]) => `<span class="light ${l}${count(l) ? '' : ' zero'}">${count(l)}<small>${count(l) === 1 ? one : many}</small></span>`).join('');
  $('checksOpen').setAttribute('aria-label', `Checks: ${count('bad')} problems, ${count('warn')} cautions, ${count('ok')} passed`);
  $('checksOpen').title = `${count('bad')} problems, ${count('warn')} cautions, ${count('ok')} passed`;
  ul.innerHTML = '';
  const order = { bad: 0, warn: 1, ok: 2 };
  for (const [level, text] of items.sort((a, b) => order[a[0]] - order[b[0]])) {
    const li = document.createElement('li'); li.className = level === 'ok' ? 'ok passed' : level; li.textContent = roleWords(text); ul.appendChild(li);
  }
}

// The stretch playback loops over (see the Loop menu), in beats from the start of the run.
function loopSpan() {
  const c = floorDance.danced, mode = settings.loop, t = Math.min(dancePlayer.beat, c.total - 1e-6), p = passAt(t), base = p * c.perPass;
  if (mode === 'pass') return [base, base + c.perPass];
  if (mode === 'part') { const local = t - base, part = c.parts.find(q => local >= q.t0 && local < q.t1) || c.parts[0]; return part ? [base + part.t0, base + part.t1] : [0, c.total]; }
  if (mode === 'figure' && c.calls.length) { const k = c.calls[Contra.callIndexAt(c, t)], same = c.calls.filter(q => q.pass === k.pass && q.src === k.src); return [same[0].t0, same[same.length - 1].t1]; }
  return [0, c.total];
}

// The times-through strip: one box per time through. Click one to go there. A mark above a box means a couple
// waits out at the top that time, below means at the bottom; a red edge means the progression went wrong.
floorDance.on('dance', renderPasses);
function renderPasses() {
  const c = floorDance.danced, strip = $('passStrip');
  strip.innerHTML = '<span class="plead">Times through</span>';
  c.passes.forEach((ps, p) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pbox';
    const top = ps.outs.filter(o => o.end === 'top'), bot = ps.outs.filter(o => o.end !== 'top'), bad = ps.check && ps.check.good < ps.check.total;
    if (bad) b.classList.add('bad');
    const coupleList = os => os.map(o => (c.couples.find(q => q.id === o.couple) || {}).num).filter(Boolean).join(', ');
    const notes = [top.length ? `couple ${coupleList(top)} waits out at the top` : '', bot.length ? `couple ${coupleList(bot)} waits out at the bottom` : '', bad ? 'the progression goes wrong' : ''].filter(Boolean);
    b.title = `Time ${p + 1}${notes.length ? ': ' + notes.join('; ') : ''}`;
    b.innerHTML = `${p + 1}${top.length ? '<span class="m top"></span>' : ''}${bot.length ? '<span class="m bot"></span>' : ''}`;
    b.onclick = () => { const cur = passAt(dancePlayer.beat); seek(p * c.perPass + (dancePlayer.beat - cur * c.perPass)); };
    strip.appendChild(b);
  });
  renderPasses.shown = null;
}

