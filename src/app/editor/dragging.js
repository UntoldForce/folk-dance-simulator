// ----- Dragging: move a figure, resize it by its right edge, or bring one in from the pool -----
let drag = null;
function startDrag(e, kind, info) {
  if (e.button !== 0) return;
  e.preventDefault();
  drag = { kind, ...info, x0: e.clientX, y0: e.clientY, moved: false };
  if (kind === 'resize') {
    const k = floorDance.written.parts[info.part].calls[info.index], beats = floorDance.written.parts[info.part].calls.reduce((s, q) => s + q.beats, 0);
    drag.start = k.beats; drag.perBeat = info.track.getBoundingClientRect().width / Math.max(16, beats);
  }
  // Listen on the window: the rows are redrawn while resizing, so the block under the pointer gets replaced.
  window.addEventListener('pointermove', onDragMove);
  window.addEventListener('pointerup', onDragEnd);
  window.addEventListener('pointercancel', onDragEnd);
}

function onDragMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true;
  if (drag.kind === 'resize') {
    const step = e.shiftKey ? 1 : 2, raw = drag.start + dx / drag.perBeat;
    const beats = Math.max(step === 1 ? 1 : 2, Math.round(raw / step) * step);
    const k = floorDance.written.parts[drag.part].calls[drag.index];
    if (k.beats !== beats) { k.beats = beats; commit(false); }
    return;
  }
  if (!drag.ghost) {
    drag.ghost = document.createElement('div'); drag.ghost.className = 'ghost';
    const k = drag.kind === 'pool' ? null : floorDance.written.parts[drag.part].calls[drag.index], def = k ? moveOf(k) : drag.def, sign = signOf(def, k && def ? readMods(def, k) : undefined);
    drag.ghost.innerHTML = sign.svg; drag.ghost.className = `ghost art cat${def ? def.cat : 0}`;
    drag.ghost.append(k ? roleWords(k.text) : roleWords(def.label));
    document.body.appendChild(drag.ghost);
    if (drag.kind === 'move') drag.el.classList.add('dragging');
  }
  drag.ghost.style.left = `${e.clientX + 12}px`; drag.ghost.style.top = `${e.clientY + 10}px`;
  drag.target = dropTarget(e.clientX, e.clientY);
  document.querySelectorAll('.dropmark').forEach(m => m.remove());
  if (drag.target) {
    const m = document.createElement('div'); m.className = 'dropmark'; m.style.left = `${drag.target.x}px`;
    drag.target.track.appendChild(m);
  }
}

// Which part row is under the pointer, and where among its figures a drop would land.
function dropTarget(x, y) {
  const track = [...document.querySelectorAll('.ptrack')].find(t => { const r = t.getBoundingClientRect(); return y >= r.top - 6 && y <= r.bottom + 6 && x >= r.left - 30 && x <= r.right + 30; });
  if (!track) return null;
  const tr = track.getBoundingClientRect(), blocks = [...track.querySelectorAll('.fblk')];
  let index = blocks.length, mx = blocks.length ? blocks[blocks.length - 1].getBoundingClientRect().right - tr.left : 0;
  for (const b of blocks) {
    const r = b.getBoundingClientRect();
    if (x < r.left + r.width / 2) { index = +b.dataset.index; mx = r.left - tr.left; break; }
  }
  return { part: +track.dataset.part, index, track, x: mx };
}

function onDragEnd(e) {
  if (!drag) return;
  const d = drag;
  if (e && e.type === 'pointercancel') {
    drag = null;
    window.removeEventListener('pointermove', onDragMove); window.removeEventListener('pointerup', onDragEnd); window.removeEventListener('pointercancel', onDragEnd);
    if (d.ghost) { d.ghost.remove(); renderRows(); }
    document.querySelectorAll('.dropmark').forEach(m => m.remove());
    return;
  }
  drag = null;
  window.removeEventListener('pointermove', onDragMove);
  window.removeEventListener('pointerup', onDragEnd);
  window.removeEventListener('pointercancel', onDragEnd);
  if (d.ghost) d.ghost.remove();
  document.querySelectorAll('.dropmark').forEach(m => m.remove());
  if (d.kind === 'resize') { if (d.moved) { editor.sel = { part: d.part, index: d.index }; commit(true); } return; }
  if (!d.moved) {
    if (d.kind === 'pool') { if (d.el.id !== 'bDrag') { editor.sel = null; editor.held = null; editor.adding = { def: d.def, m: { ...d.def.d }, beats: usualFor(d.def) }; renderRows(); } }
    // (A move being set up is kept while you look at one in the dance, to replace it with: Nicole.)
    else { if (editor.adding) editor.held = editor.adding; editor.sel = { part: d.part, index: d.index }; editor.adding = null; seekToFigure(d.part, d.index); renderRows(); }
    return;
  }
  if (!d.target) { renderRows(); return; }
  const parts = floorDance.written.parts;
  let k, { part, index } = d.target;
  if (d.kind === 'pool') { k = newCall(d.def, d.m || d.def.d, d.beats); editor.adding = null; editor.held = null; }
  else {
    k = parts[d.part].calls.splice(d.index, 1)[0];
    if (d.part === part && d.index < index) index--;
  }
  parts[part].calls.splice(index, 0, k);
  editor.sel = { part, index };
  commit(true);
}


function seekToFigure(pi, ci) {
  const parts = floorDance.written.parts, c = floorDance.danced;
  let t = 0;
  for (let p = 0; p < pi; p++) t += parts[p].calls.reduce((s, k) => s + k.beats, 0);
  for (let i = 0; i < ci; i++) t += parts[pi].calls[i].beats;
  seek(passAt(dancePlayer.beat) * c.perPass + t);
}

