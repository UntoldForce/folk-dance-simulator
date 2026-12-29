// ---------- Step by step (Nicole) ----------
// Under the floor, for the four dancers of the followed couple's hands-four (the followed dancer first, then their
// partner, neighbor and the neighbor's partner): the move, the step of it each is in, both hands, any hand on them,
// which way they face and how they're moving, and every step of the move (Contra.describe). Refreshed when the move or
// a step changes, and a few times a second as dancers turn and travel.
const detailView = (() => {
  let last = '', lastAt = 0, detailOpen = false;   // (`detailOpen`: the list of every step is open, on all four)
  const esc = s => escaped(s), cap = s => String(s).replace(/^./, ch => ch.toUpperCase());
  const opts = () => ({ name: id => dancerName(floorDance.danced, id), key: roleSet()[2] });
  // Who to describe at time t: the followed dancer, their partner, their neighbor now and the neighbor's partner.
  function crew(t) {
    const c = floorDance.danced, me = focusDancer(); if (!me) return [];
    const rel = Contra.relations(c, me, t), nb = rel.neighbors.find(n => n.n === 1 && !rel.out) || null;
    const ids = [me, rel.partner];
    if (nb) { const k = c.couples.find(q => q.id === nb.couple); ids.push(nb.id, nb.id === k.lark ? k.robin : k.lark); }
    return ids.map(id => ({ id, tag: id === me ? 'you' : id === rel.partner ? 'P' : nb && id === nb.id ? 'N1' : '' }));
  }
  function tick(force) {
    const on = settings.detail && !!floorDance.danced && floorDance.danced.calls.length > 0;
    if ($('detailPanel').hidden === on) { $('detailPanel').hidden = !on; requestAnimationFrame(fitFloor); }
    if (!on) return;
    // (Nobody followed, as after tapping the followed dancer again: say how to choose someone, and leave it to them.)
    if (!floorDance.couple) {
      if (last !== 'nobody') { last = 'nobody'; $('dpTitle').textContent = 'Step by step:'; $('dpWhere').textContent = NOBODY_STEPS; $('dpHow').textContent = ''; $('dpCards').innerHTML = ''; }
      return;
    }
    const c = floorDance.danced, t = Math.min(dancePlayer.beat, c.total - 1e-6), who = crew(t), o = opts();
    const ds = who.map(w => ({ ...w, d: hallWords(Contra.describe(c, w.id, t, o)) })).filter(w => w.d);
    if (!ds.length) return;
    const key = ds.map(w => `${w.id}:${w.d.k}:${w.d.stepIndex}`).join() + o.key, now = performance.now();
    if (!force && key === last && now - lastAt < 250) return;
    const full = key !== last; last = key; lastAt = now;
    const k = c.calls[ds[0].d.k], p = passAt(t), part = c.parts.find(q => q.name === k.part) || { t0: 0 };
    $('dpTitle').textContent = `Step by step: ${roleWords(k.text)}`;
    $('dpWhere').textContent = `${k.part} · ${k.t1 - k.t0} beat${k.t1 - k.t0 === 1 ? '' : 's'} · beat ${Math.floor(t - p * c.perPass - part.t0) + 1}`;
    $('dpHow').textContent = ds[0].d.how ? `How it’s danced: ${roleWords(ds[0].d.how)}` : '';
    if (full) {
      $('dpCards').innerHTML = ds.map(w => `<div class="dpcard" data-id="${w.id}">
        <div class="dpwho">${w.tag ? `<span class="chipw" style="background:${WHO_COLORS[w.tag]}">${w.tag}</span>` : ''}${esc(cap(w.d.name))}</div>
        <div class="dpstep"></div><dl></dl>
        <details${detailOpen ? ' open' : ''}><summary>Every step of this move</summary><ol class="steplist">${w.d.steps.map((s, i) => `<li class="${i === w.d.stepIndex ? 'now' : ''}"><b>${esc(cap(s.beats))}:</b> ${esc(roleWords(s.text))}<br><span class="sh">Right hand ${esc(roleWords(s.R))} · left hand ${esc(roleWords(s.L))}${s.on.length ? ` · ${esc(roleWords(s.on.join('; ')))}` : ''} · ends facing ${esc(roleWords(s.facing))}</span></li>`).join('')}</ol></details></div>`).join('');
      for (const dt of $('dpCards').querySelectorAll('details')) dt.addEventListener('toggle', () => { detailOpen = dt.open; for (const o2 of $('dpCards').querySelectorAll('details')) o2.open = dt.open; });
    }
    for (const w of ds) {
      const el = $('dpCards').querySelector(`[data-id="${CSS.escape(w.id)}"]`); if (!el) continue;
      const s = w.d.step, n = w.d.steps.length;
      el.querySelector('.dpstep').innerHTML = `<b>Step ${w.d.stepIndex + 1} of ${n}</b> (${esc(s.beats)}): ${esc(roleWords(s.text))}`;
      const row = (a, b, cls = '') => `<dt>${a}</dt><dd${cls ? ` class="${cls}"` : ''}>${esc(roleWords(b))}</dd>`;
      el.querySelector('dl').innerHTML = row('Right hand', w.d.R) + row('Left hand', w.d.L) + (w.d.on.length ? row('On them', w.d.on.join('; ')) : '')
        + (w.d.clash.length ? row('Problem', `one hand doing two jobs at once (${w.d.clash.map(x => x.hand === 'R' ? 'right' : 'left').join(', ')})`, 'clash') : '')
        + row('Facing', w.d.facing) + row('Moving', w.d.moving);
    }
  }
  return { tick, reset: () => { last = ''; tick(true); } };
})();

// Turning it on, or Who’s who, follows somebody if nobody is followed yet.
settings.on('whoTags', () => { if (settings.whoTags && !floorDance.couple) followMiddle(); else { showJourney(); draw(); } });
settings.on('detail', () => { if (settings.detail && !floorDance.couple) followMiddle(); detailView.reset(); if (document.body.classList.contains('mode-call')) callerView.build(); requestAnimationFrame(() => { fitFloor(); draw(); }); });

settings.on('roleNames', showChecks);
