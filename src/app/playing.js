// The player of the dance on the floor, and who listens to it: the Play buttons, and the band.
const dancePlayer = new Player({ beatsPerSecond: () => bpsNow() * settings.speed, countIn, span: loopSpan,
  soundClock: () => (music.ctx && music.ctx.state === 'running' && music.ctx.currentTime > 0 ? music.ctx.currentTime : null) });
const seek = t => dancePlayer.seek(t), setPlaying = on => (on ? dancePlayer.play() : dancePlayer.pause());
for (const what of ['play', 'pause']) dancePlayer.on(what, () => { for (const id of ['play', 'pbPlay']) $(id).textContent = dancePlayer.playing ? 'Pause' : 'Play'; });
dancePlayer.on('play', count => { music.next = count ? -count : null; startAudio(); bandReady(); });
for (const what of ['pause', 'seek']) dancePlayer.on(what, () => { music.next = null; floorBand.hush(); });
dancePlayer.on('again', beats => { if (music.next !== null) music.next -= beats; });

function updateReadout() {
  const c = state.c;
  if (!c.calls.length) { $('where').textContent = 'No figures yet'; $('what').textContent = ''; return; }
  const tt = Math.min(dancePlayer.beat, c.total - 1e-6), p = passAt(tt), local = tt - p * c.perPass, perPassCalls = c.calls.length / c.passes.length;
  const i = Contra.callIndexAt(c, tt), k = c.calls[i];
  const part = c.parts.find(q => local >= q.t0 && local < q.t1) || c.parts[c.parts.length - 1];
  const beat = Math.floor(local - part.t0) + 1;
  const passText = c.passes.length > 1 ? `Time ${p + 1} of ${c.passes.length} · ` : '';
  $('where').textContent = `${passText}${part.name} · beat ${beat} of ${part.t1 - part.t0} · bar ${Math.ceil(beat / 2)}`;
  $('what').textContent = roleWords(k.text);
  $('pbWhere').textContent = `${part.name} · beat ${beat}`; $('pbWhat').textContent = roleWords(k.text);
  if (dancePlayer.lead > 0) { const n = Math.min(countIn(), Math.ceil(dancePlayer.lead - 1e-6)), t = `Get ready: ${n}`; $('where').textContent = $('pbWhere').textContent = t; }
  if (document.body.classList.contains('mode-call')) callerView.update();
  $('passStrip').querySelectorAll('.pbox').forEach((el, j) => { el.classList.toggle('cur', j === p); if (j === p && state.passShown !== p) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  state.passShown = p;
  for (const el of $('rows').querySelectorAll('.fblk')) el.classList.toggle('active', +el.dataset.flat === k.src);
  const pi = c.parts.indexOf(part);
  $('rows').querySelectorAll('.prow').forEach((row, j) => row.classList.toggle('current', j === pi));
  $('rows').querySelectorAll('.ptrack').forEach((tr, j) => {
    const cur = tr.querySelector('.pcursor'), beats = part.t1 - part.t0;
    cur.hidden = j !== pi;
    if (j === pi) cur.style.left = `${((local - part.t0) / Math.max(16, beats)) * 100}%`;
  });
  const scale = Math.max(16, part.t1 - part.t0);
  if (state.rulerScale !== scale) renderRuler(scale);
  $('ruler').querySelector('.rhead').style.left = `${((local - part.t0) / scale) * 100}%`;
  for (const el of $('journey').children) el.classList.toggle('current', +el.dataset.p === p);
  if (state.followPass !== p) { state.followPass = p; updateFollowNow(); }
}

// Each frame asks for the next one first, and each part is drawn on its own: a mistake drawing one moment
// can't stop the animation (or leave the floor blank for good), and is reported once in the console.
function guarded(what, fn) {
  try { fn(); } catch (e) {
    if (!guarded.seen.has(what + e.message)) { guarded.seen.add(what + e.message); console.error(`Drawing ${what} failed:`, e); }
    if (what === 'the floor') try { showDrawError(e); } catch (e2) { /* nothing more we can do this frame */ }
  }
}
guarded.seen = new Set();
// After a failed drawing: put the canvas's settings back and say something went wrong, rather than a blank floor.
function showDrawError(e) {
  const g = canvas.getContext('2d'), dpr = window.devicePixelRatio || 1;
  // No canvas to draw on at all: the browser has run out of memory for drawing (Safari can, with many pages open).
  if (!g) { $('what').textContent = 'The browser has run out of memory for drawing. Reloading the page should bring the dancers back.'; return; }
  if (g.reset) g.reset(); else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setLineDash([]); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = tokens.muted; g.font = '500 13px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(`Something went wrong drawing this moment (${e.message}). Try another beat.`, canvas.width / dpr / 2, canvas.height / dpr / 2);
}
function frame(now) {
  requestAnimationFrame(frame);
  guarded('the dance', () => frameSteps(now));
}
function frameSteps(now) {
  dancePlayer.tick(now);
  if (dancePlayer.playing && dancePlayer.total && settings.music) scheduleMusic(bpsNow() * settings.speed);
  const pdt = Math.min(0.1, (now - (state.plast || now)) / 1000), pbps = tempoNow() / 60;
  state.plast = now;
  if (state.preview && !$('builder').hidden && $('bPrev')) { state.preview.clock += pdt * pbps * 0.75; guarded('the move preview', () => drawPreview($('bPrev'), state.preview, loopAt(state.preview))); }
  guarded('the move explorer', () => stepExplorer(pdt, pbps)); guarded('the lesson', () => learn.tick(pdt, pbps)); guarded('the move editor', () => moveLab.tick(pdt, pbps));
  guarded('the background', () => skyTick(now));
  guarded('the pet', () => petTick(now));
  if (!/mode-(music|moves)/.test(document.body.className) && !danceMap.covers() && !waltz.on) { guarded('the floor', draw); guarded('the readout', updateReadout); }   // (nobody can see it from Music, or behind the map or the waltz)
}

