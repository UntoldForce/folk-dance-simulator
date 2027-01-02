floorDance.on('dance', renderRows);
function renderRows() {
  const rows = $('rows'), d = floorDance.written, c = floorDance.danced;
  rows.innerHTML = ''; rows.style.setProperty('--n', d.parts.length); rows.classList.toggle('many', d.parts.length > 8);   // (how tall each may be: short-screens.css)
  let flat = 0;
  const to = editor.sel ? null : d.parts[editor.addTo], room = to && to.calls.reduce((n, k) => n + k.beats, 0) < 16;
  $('poolNow').hidden = !room; $('poolNow').textContent = room ? `Adding to ${to.name}: choose a move below.` : '';
  d.parts.forEach((part, pi) => {
    const beats = part.calls.reduce((s, k) => s + k.beats, 0), scale = Math.max(16, beats);
    const row = document.createElement('div'); row.className = 'prow';
    const label = document.createElement('div'); label.className = 'plabel' + (beats !== 16 ? ' over' : '');
    label.innerHTML = `${part.name}<small>${beats}/16</small>`;
    const track = document.createElement('div'); track.className = 'ptrack' + (beats > 16 ? ' over' : ''); track.dataset.part = pi;
    track.style.setProperty('--bar', `${(2 / scale) * 100}%`);
    if (beats > 16) { const m = document.createElement('div'); m.className = 'end16'; m.style.left = `${(16 / scale) * 100}%`; track.appendChild(m); }
    let at = 0;
    part.calls.forEach((k, ci) => {
      // (A block with several figures in it is danced as several steps; it's flagged if any step is.)
      const src = flat++, compiled = c.calls.find(q => q.pass === 0 && q.src === src && q.flagged) || c.calls.find(q => q.pass === 0 && q.src === src), b = document.createElement('div');
      const move = moveOf(k);
      b.className = `fblk cat${move ? move.cat : 0}` + (k.fig ? '' : ' soon') + (compiled && compiled.flagged && k.fig ? ' flag' : '') + (editor.sel && editor.sel.part === pi && editor.sel.index === ci ? ' sel' : '');
      b.dataset.part = pi; b.dataset.index = ci; b.dataset.flat = src;
      b.style.left = `calc(${(at / scale) * 100}% + 1px)`; b.style.width = `calc(${(k.beats / scale) * 100}% - 2px)`;
      b.title = `${roleWords(k.text)} (${k.beats} beats)`;
      if (k.beats / scale * 16 <= 3) b.classList.add('short'); if (k.beats / scale * 16 <= 5) b.classList.add('brief');
      const sign = signOf(move, move ? readMods(move, k) : null), say = wordsOf(k, move), who = /^(N\d neighbou?rs?|\S+?)(?='s |\s)/i.exec(say.name), one = who && whoLetter(who[1]);
      b.innerHTML = `<span class="in"><span class="pic">${sign.svg}</span><span class="words"><span class="name"></span><span class="more"></span></span></span><span class="grip" aria-hidden="true"></span>`;
      // (Where room is short, who dances it is one letter: "P pull by right".)
      const name = b.querySelector('.name'), bit = (cls, t) => { const q = document.createElement('span'); q.className = cls; q.textContent = t; return q; };
      if (one) name.append(bit('who', who[1]), bit(`who1 ${one[1]}`, one[0]), say.name.slice(who[1].length)); else name.textContent = say.name;
      if (say.more) b.querySelector('.more').textContent = say.more; else b.querySelector('.more').remove();
      // (A move with parts: a faint line where each part begins, and its parts in the tooltip.)
      if (k.subs) {
        let s = 0;
        for (const q of k.subs.slice(0, -1)) { s += q.beats; const d = document.createElement('span'); d.className = 'subtick'; d.style.left = `${(s / k.beats) * 100}%`; b.appendChild(d); }
        b.title += '\n' + k.subs.map(q => `  (${q.beats}) ${roleWords(q.text)}`).join('\n');
      }
      b.addEventListener('pointerdown', e => startDrag(e, e.target.classList.contains('grip') ? 'resize' : 'move', { part: pi, index: ci, el: b, track }));
      track.appendChild(b);
      at += k.beats;
    });
    if (beats < 16) {
      const slot = document.createElement('button'); slot.type = 'button'; slot.className = 'slot' + (editor.addTo === pi && !editor.sel ? ' on' : ''); slot.style.left = `calc(${(beats / 16) * 100}% + 1px)`; slot.style.width = `calc(${((16 - beats) / 16) * 100}% - 2px)`;
      slot.textContent = beats > 9 ? '＋' : `＋ ${16 - beats} beats to fill`; slot.title = `Add a move to ${part.name}: ${16 - beats} beats to fill`; slot.setAttribute('aria-label', slot.title);
      slot.addEventListener('pointerdown', e => e.stopPropagation());
      slot.onclick = () => { editor.addTo = pi; editor.sel = null; renderRows(); if (STACKED.matches) $('poolSearch').closest('.searchrow').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' }); };
      track.appendChild(slot);
    }
    const cur = document.createElement('div'); cur.className = 'pcursor'; cur.hidden = true; track.appendChild(cur);
    track.addEventListener('pointerdown', e => { if (e.target === track && !drag) scrubFrom(e, pi); });
    row.append(label, track); rows.appendChild(row);
  });
  fitRows();
  renderBuilder();
}
// Who dances a move, as one letter for small blocks, and the role it stands for (for its color): "Partner" is P, "Robins" is R.
function whoLetter(w) {
  const n = /^n(\d)/i.exec(w); if (n) return ['N' + n[1], ''];
  const k = { partner: 'P', neighbor: 'N', neighbour: 'N', shadow: 'S', lark: 'L', robin: 'R', gent: 'G', men: 'M', man: 'M', ladie: 'L', lady: 'L', women: 'W', woman: 'W' }[w.toLowerCase().replace(/s$/, '')];
  return k ? [k, /^(lark|gent|me|ma)/i.test(w) ? 'L' : /^(robin|lad|wom)/i.test(w) ? 'R' : ''] : null;
}
// One size for every picture and one for all the lettering, for the room the rows have: the largest at which every name fits.
// First with who's dancing written out, then (in the small blocks) as one letter; on a narrow screen always as one letter, and
// if need be with every picture a little smaller.
let fitted = '';
function fitRows(again) {
  if (again) fitted = '';
  const rows = $('rows'), track = rows.querySelector('.ptrack'), w = track ? track.clientWidth : 0; if (!w) return;
  const blocks = [...rows.querySelectorAll('.fblk')], tall = track.clientHeight, key = [w, tall, ...blocks.map(b => b.style.width + b.textContent)].join('|'); if (key === fitted) return; fitted = key;
  const narrow = w < 560, set = (k, on) => rows.classList.toggle(k, on), size = z => rows.style.setProperty('--fs', z + 'px');
  // (Rows pulled taller or shorter than usual have pictures and names to match.)
  const big = tall > 74 ? (tall - 74) * 0.8 : tall < 54 ? (tall - 54) * 0.9 : 0;
  const picture = f => rows.style.setProperty('--pw', `${f * Math.min((narrow ? 47 : tall > 70 ? 57 : tall > 60 ? 50 : 44) + big, w / 8 - 4)}px`);
  set('narrow', narrow); set('tight', false); rows.style.setProperty('--top', '1px');
  const fits = b => { const q = b.querySelector('.words'), n = q.firstChild; return !q.clientWidth || (n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight + 1 && q.offsetHeight <= b.clientHeight - (b.classList.contains('short') ? b.querySelector('.pic').offsetHeight + 2 : 0)); };
  for (const [brief, f] of narrow ? [[true, 1], [true, 0.82]] : [[false, 1], [true, 1]]) { set('brief', brief); picture(f); for (let z = narrow ? 11 : tall > 74 ? Math.min(18, 14.5 + Math.round((tall - 74) / 8) / 2) : tall > 60 ? 14.5 : 13.5; z >= (narrow ? (f < 1 ? 8 : 9) : brief ? 11 : 12.5); z -= 0.5) { size(z); if (blocks.every(fits)) return level(); } }
  set('tight', true); level();
  // (The pictures of the short moves all sit at one height, whether their names take one line or two.)
  function level() { const h = Math.max(0, ...blocks.filter(b => b.classList.contains('short')).map(b => b.querySelector('.words').offsetHeight + b.querySelector('.pic').offsetHeight + 1)); rows.style.setProperty('--top', `${Math.max(1, Math.floor((tall - 5 - h) / 2))}px`); }
}
new ResizeObserver(() => fitRows()).observe($('rows')); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRows(true));

// The moves danced most often in contras, shown first so they're quick to find.
const COMMON = ['Balance and swing', 'Swing', 'Allemande', 'Do-si-do', 'Balance', 'Circle', 'Star', 'Long lines', 'Robins chain', 'Right and left through',
  'Hey for four', 'Pull by', 'Box the gnat', 'Shoulder round', 'Petronella', 'Mad robin', 'California twirl', 'Courtesy turn', 'Down the hall', 'Slice'];
// Does a move match what's typed in the search box? Every word must appear in its name (in either set of role
// names), or the text must read as that move (so "gypsy" finds the shoulder round, "ladies chain" the robins chain).
function moveMatches(def, query) {
  const q = query.toLowerCase().replace(/\b(ladies|women|lady|woman)\b/g, 'robins').replace(/\b(gents|men|gent|man)\b/g, 'larks').replace(/\bgyps(y|ie)\b/g, 'shoulder round').trim();
  if (!q) return true;
  const hay = `${def.label} ${roleWords(def.label)} ${CATEGORIES.find(c => c.id === def.cat).name}`.toLowerCase();
  return q.split(/\s+/).every(w => hay.includes(w)) || !!(def.re && (def.re.test(q) || def.re.test(query.toLowerCase())));
}
const poolOpen = new Set();
// (The list is nearly two hundred pictures, so it's made when Edit opens, or once the page has settled.)
function readyPool() { if (!$('pool').children.length) renderPool(); }
function renderPool() {
  const pool = $('pool'), query = $('poolSearch').value.trim();
  pool.innerHTML = '';
  const chipFor = (def, cls = '') => {
    const chip = document.createElement('button'); chip.type = 'button';
    chip.className = 'chip' + (def.fig ? '' : ' soon') + cls;
    chip.title = def.fig ? `${roleWords(def.label)}: click to set it up, or drag into a part` : `${def.label}: not animated yet. You can still place it; dancers stand still during it.`;
    const sign = signOf(def);
    if (def.fig) chip.title += ` (${sign.words})`;
    chip.innerHTML = `<span class="sg pict">${sign.svg}</span><span class="cwords"><span class="cname">${roleWords(def.label)}</span><small>${usualFor(def)} beats</small></span>`;
    chip.dataset.label = def.label;

    chip.addEventListener('pointerdown', e => startDrag(e, 'pool', { def, el: chip }));
    return chip;
  };
  if (!query) {
    const group = document.createElement('div'); group.className = 'pgroup common';
    group.innerHTML = `<div class="ghead">★ <span>Most common</span></div><div class="chips"></div>`;
    for (const label of COMMON) { const def = POOL.find(d => d.label === label); if (def) group.querySelector('.chips').appendChild(chipFor(def, ` cat${def.cat}`)); }
    pool.appendChild(group);
  }
  let found = 0;
  for (const cat of CATEGORIES) {
    const all = POOL.filter(d => d.cat === cat.id), moves = all.filter(d => moveMatches(d, query));
    if (!moves.length) continue;
    found += moves.length;
    // (The groups stay folded, so the list starts short, unless searching or opened.)
    const group = document.createElement('details'); group.className = `pgroup cat${cat.id}`; group.open = !!query || poolOpen.has(cat.id);
    group.addEventListener('toggle', () => { if (query) return; if (group.open) poolOpen.add(cat.id); else poolOpen.delete(cat.id); });
    group.innerHTML = `<summary><span class="cpic pict">${signOf(cat.id === 10 ? all[0] : POOL.find(d => d.label === CAT_MOVE[cat.id])).svg}</span><span>${cat.name}</span><small>${query ? moves.length + ' found' : `${all.length} moves`}</small></summary><div class="chips"></div>`;
    for (const def of moves) group.querySelector('.chips').appendChild(chipFor(def));
    pool.appendChild(group);

  }
  if (query && !found) pool.innerHTML = `<p class="hint">No moves match “${query.replace(/[<&]/g, '')}”. Try one word, like “chain”, “hey” or “turn”.</p>`;
}
