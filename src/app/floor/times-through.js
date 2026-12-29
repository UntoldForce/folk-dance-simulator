// ---------- Times through the dance ----------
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
// Jump to the start of the next time through where a couple goes out at an end or comes back in.
$('nextEnd').onclick = () => {
  const c = floorDance.danced, p = passAt(dancePlayer.beat), key = q => c.passes[q].outs.map(o => o.couple).sort().join();
  for (let q = p + 1; q < c.passes.length; q++) if (key(q) !== key(q - 1)) { seek(q * c.perPass); return; }
  for (let q = 1; q <= p; q++) if (key(q) !== key(q - 1)) { seek(q * c.perPass); return; }   // round to the first one
};
