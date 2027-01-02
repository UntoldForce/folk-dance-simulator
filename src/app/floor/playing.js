// ---------- Playing the dance on the floor ----------
// Who listens to its player (made in open-dance.js): the Play buttons, and the band.
for (const what of ['play', 'pause']) dancePlayer.on(what, () => { for (const id of ['play', 'pbPlay']) $(id).textContent = dancePlayer.playing ? 'Pause' : 'Play'; });
dancePlayer.on('play', count => { music.next = count ? -count : null; startAudio(); bandReady(); });
for (const what of ['pause', 'seek']) dancePlayer.on(what, () => { music.next = null; floorBand.hush(); });
dancePlayer.on('again', beats => { if (music.next !== null) music.next -= beats; });

$('play').onclick = () => setPlaying(!dancePlayer.playing);
$('back').onclick = () => dancePlayer.back();
$('fwd').onclick = () => dancePlayer.forward();
// (The same, in the bar along the bottom of a phone.)
$('pbPlay').onclick = () => $('play').click();
$('pbBack').onclick = () => $('back').click();
$('pbFwd').onclick = () => $('fwd').click();
// The Speed menu names the beats a minute each speed plays at, from the tempo in Settings (1× is the tempo itself:
// Nicole asked how fast 1× is).
function speedLabels() {
  const bpm = tempoNow(), name = { 0.25: '¼×', 0.5: '½×', 1: '1×', 1.5: '1½×', 2: '2×' };
  for (const o of $('speed').options) o.textContent = `${name[o.value] || o.value + '×'} (${Math.round(bpm * +o.value)} bpm)`;
}
settings.follow('tempo', speedLabels); speedLabels();
settings.on('roleNames', updateReadout);

function updateReadout() {
  const c = floorDance.danced;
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
  $('passStrip').querySelectorAll('.pbox').forEach((el, j) => { el.classList.toggle('cur', j === p); if (j === p && renderPasses.shown !== p) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  renderPasses.shown = p;
  for (const el of $('rows').querySelectorAll('.fblk')) el.classList.toggle('active', +el.dataset.flat === k.src);
  const pi = c.parts.indexOf(part);
  $('rows').querySelectorAll('.prow').forEach((row, j) => row.classList.toggle('current', j === pi));
  $('rows').querySelectorAll('.ptrack').forEach((tr, j) => {
    const cur = tr.querySelector('.pcursor'), beats = part.t1 - part.t0;
    cur.hidden = j !== pi;
    if (j === pi) cur.style.left = `${((local - part.t0) / Math.max(16, beats)) * 100}%`;
  });
  const scale = Math.max(16, part.t1 - part.t0);
  if (renderRuler.scale !== scale) renderRuler(scale);
  $('ruler').querySelector('.rhead').style.left = `${((local - part.t0) / scale) * 100}%`;
  for (const el of $('journey').children) el.classList.toggle('current', +el.dataset.p === p);
  if (updateFollowNow.pass !== p) { updateFollowNow.pass = p; updateFollowNow(); }
}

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
// (Each frame asks for the next one first, so a mistake can't be the last.)
function frame(now) {
  requestAnimationFrame(frame);
  guarded('the dance', () => frameSteps(now));
}
function frameSteps(now) {
  dancePlayer.tick(now);
  if (dancePlayer.playing && dancePlayer.total && settings.music) scheduleMusic(bpsNow() * settings.speed);
  const pdt = Math.min(0.1, (now - (frameSteps.last || now)) / 1000), pbps = tempoNow() / 60;
  frameSteps.last = now;
  guarded('the move preview', () => stepPreview(pdt, pbps));
  guarded('the move explorer', () => stepExplorer(pdt, pbps)); guarded('the lesson', () => learn.tick(pdt, pbps)); guarded('the move editor', () => parts.ifHere('moves', () => moveLab.tick(pdt, pbps)));
  guarded('the background', () => skyTick(now));
  if (later.begun()) guarded('the pet', () => petTick(now));   // (its model is made once the dancers are there)
  if (!/mode-(music|moves)/.test(document.body.className) && !parts.ifHere('map', () => danceMap.covers()) && !parts.ifHere('waltz', () => waltz.on)) { guarded('the floor', draw, showDrawError); guarded('the readout', updateReadout); if (draw.shown) later.begin(); } else later.begin();   // (nobody can see it from Music, or behind the map or the waltz)
}
