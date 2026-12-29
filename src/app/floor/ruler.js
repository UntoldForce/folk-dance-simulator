// The beat ruler over the part rows (16 beats, or the length of a longer part), with the playhead on it.
function renderRuler(scale) {
  const r = $('ruler');
  renderRuler.scale = scale;
  r.innerHTML = '';
  for (let b = 0; b <= scale; b++) {
    const t = document.createElement('i'); t.className = 'tick' + (b % 2 ? '' : ' bar'); t.style.left = `${(b / scale) * 100}%`; r.appendChild(t);
    if (b < scale && b % 2 === 0) { const n = document.createElement('span'); n.className = 'num'; n.textContent = b + 1; n.style.left = `${((b + 0.5) / scale) * 100}%`; r.appendChild(n); }
  }
  const h = document.createElement('i'); h.className = 'rhead'; r.appendChild(h);
}
// Scrubbing: drag along the ruler (in the current part) or press on an empty stretch of a part's row (that part).
function scrubFrom(e, partIndex) {
  const c = floorDance.danced, el = e.currentTarget;
  if (!c.calls.length) return;
  e.preventDefault(); setPlaying(false);
  const go = ev => {
    const p = passAt(dancePlayer.beat), base = p * c.perPass, local = dancePlayer.beat - base;
    const part = partIndex != null ? c.parts[partIndex] : c.parts.find(q => local >= q.t0 && local < q.t1) || c.parts[c.parts.length - 1];
    if (!part) return;
    const r = el.getBoundingClientRect(), scale = Math.max(16, part.t1 - part.t0), beat = Math.max(0, Math.min(part.t1 - part.t0 - 1e-3, ((ev.clientX - r.left) / r.width) * scale));
    seek(base + part.t0 + beat);
  };
  go(e);
  const up = () => { window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', up); };
  window.addEventListener('pointermove', go); window.addEventListener('pointerup', up);
}
$('ruler').addEventListener('pointerdown', e => scrubFrom(e, null));
