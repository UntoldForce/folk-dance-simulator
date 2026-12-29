// ---------- Couple journey chart ----------
// Where every couple in a line is along it (top of the hall at the top), through the whole run: couples
// zigzag down and up the set, wait out at the ends, and come back in. The couple you follow is drawn bold.
// Click anywhere to go to that moment; click near a couple's line to follow them.
const JOURNEY_KINDS = new Set(['longways', 'becket', 'triple', 'set', 'tempest', 'f4f']);
let chart = null;   // (worked out again when the dance is, or another line is followed)
function journeyData() {
  const c = floorDance.danced, hl = c.couples.find(k => k.id === floorDance.couple), line = hl ? hl.line : 0, key = `${floorDance.run}|${line}`;
  if (chart && chart.key === key) return chart;
  // One point per time through (where the couple stands as it starts), so the figures' own movement doesn't
  // blur the picture of how couples travel along the set; and whether they are out at an end that time.
  const couples = c.couples.filter(k => k.line === line).map(k => {
    const pts = [];
    for (let p = 0; p <= c.passes.length; p++) {
      const t = Math.min(p * c.perPass, c.total), a = Contra.poseAt(c, k.lark, t), b = Contra.poseAt(c, k.robin, t);
      pts.push([t, (a.y + b.y) / 2, p < c.passes.length && c.passes[p].outs.some(o => o.couple === k.id)]);
    }
    return { id: k.id, num: k.num, pts };
  });
  const ys = couples.flatMap(k => k.pts.map(p => p[1]));
  return (chart = { key, line, couples, yMin: Math.min(...ys), yMax: Math.max(...ys), lines: new Set(c.couples.map(k => k.line)).size });
}
function journeyView(cv) {
  const r = cv.getBoundingClientRect(), d = chart, pad = { l: 46, r: 30, t: 8, b: 16 };
  const X = t => pad.l + (t / floorDance.danced.total) * (r.width - pad.l - pad.r), Y = y => pad.t + ((d.yMax - y) / Math.max(0.5, d.yMax - d.yMin)) * (r.height - pad.t - pad.b);
  return { r, pad, X, Y, T: x => ((x - pad.l) / (r.width - pad.l - pad.r)) * floorDance.danced.total };
}
function drawJourney() {
  const cv = $('journeyCanvas'), c = floorDance.danced, dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
  if (!r.width) return;
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  if (!JOURNEY_KINDS.has(c.kind) || !c.calls.length) {
    $('journeyNote').textContent = !c.calls.length ? 'Add some figures to see where couples go.' : 'The journey chart is for dances in lines (contras, English sets, Becket, triple minor, tempest, four facing four). In squares and circles, follow a couple by clicking a dancer on the floor.';
    return;
  }
  const d = journeyData(), v = journeyView(cv);
  $('journeyNote').textContent = `${d.lines > 1 ? `Line ${d.line + 1}. ` : ''}Each line is a couple, at the start of each time through; a hollow dot means waiting out at an end. ${floorDance.couple ? 'Click another line to follow that couple' : 'Click a line to follow that couple'}, or anywhere to go to that moment.`;
  g.font = '500 10.5px "JetBrains Mono", monospace'; g.textBaseline = 'middle';
  // Times through: alternating bands, numbered along the bottom.
  c.passes.forEach((p, i) => {
    const x0 = v.X(i * c.perPass), x1 = v.X((i + 1) * c.perPass);
    if (i % 2) { g.fillStyle = tokens.rule; g.globalAlpha = 0.25; g.fillRect(x0, v.pad.t, x1 - x0, r.height - v.pad.t - v.pad.b); g.globalAlpha = 1; }
    g.fillStyle = tokens.muted; g.textAlign = 'center'; g.fillText(String(i + 1), (x0 + x1) / 2, r.height - 7);
  });
  g.textAlign = 'right'; g.fillStyle = tokens.muted; g.font = '600 11px "Instrument Sans", system-ui, sans-serif';
  g.fillText('Top', v.pad.l - 8, v.Y(d.yMax)); g.fillText('Bottom', v.pad.l - 8, v.Y(d.yMin));
  // Every couple's path; the one being followed last, bold, in the accent colour.
  const order = d.couples.slice().sort((a, b) => (a.id === floorDance.couple) - (b.id === floorDance.couple));
  g.lineJoin = 'round';
  for (const k of order) {
    const on = k.id === floorDance.couple;
    g.strokeStyle = on ? tokens.accent : tokens.muted; g.globalAlpha = on ? 1 : floorDance.couple ? 0.3 : 0.6; g.lineWidth = on ? 3 : 1.4;
    g.beginPath(); k.pts.forEach(([t, y], i) => (i ? g.lineTo(v.X(t), v.Y(y)) : g.moveTo(v.X(t), v.Y(y)))); g.stroke();
    // A dot where each time through starts: hollow while the couple waits out at an end.
    for (const [t, y, out] of k.pts.slice(0, -1)) {
      g.beginPath(); g.arc(v.X(t), v.Y(y), on ? 4 : 2.6, 0, Math.PI * 2);
      if (out) { g.fillStyle = tokens.panel; g.fill(); g.lineWidth = on ? 2 : 1.2; g.stroke(); g.lineWidth = on ? 3 : 1.4; } else { g.fillStyle = g.strokeStyle; g.fill(); }
    }
    const last = k.pts[k.pts.length - 1];
    g.fillStyle = on ? tokens.accent : tokens.muted; g.textAlign = 'left'; g.font = `${on ? 700 : 500} 11px "JetBrains Mono", monospace`;
    g.fillText(String(k.num), v.X(last[0]) + 6, v.Y(last[1]));
  }
  g.globalAlpha = 1;
  // The playhead, and where the followed couple is now.
  const x = v.X(Math.min(dancePlayer.beat, c.total));
  g.strokeStyle = tokens.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(x, v.pad.t - 4); g.lineTo(x, r.height - v.pad.b); g.stroke();
  const hk = d.couples.find(k => k.id === floorDance.couple);
  if (hk) { const ck = c.couples.find(k => k.id === hk.id), y = (Contra.poseAt(c, ck.lark, dancePlayer.beat).y + Contra.poseAt(c, ck.robin, dancePlayer.beat).y) / 2;
    g.fillStyle = tokens.accent; g.beginPath(); g.arc(x, v.Y(y), 5, 0, Math.PI * 2); g.fill(); }
}
function journeyPointer(e) {
  const cv = $('journeyCanvas'), c = floorDance.danced;
  if (!JOURNEY_KINDS.has(c.kind) || !c.calls.length) return;
  e.preventDefault(); setPlaying(false);
  const d = journeyData(), v = journeyView(cv), at = ev => { const x = ev.clientX - v.r.left; return Math.max(0, Math.min(c.total - 1e-3, v.T(x))); };
  // A click near a couple's line follows that couple (the nearest within 10 px).
  const t0 = at(e), y = e.clientY - v.r.top;
  let best = null, bd = 10;
  for (const k of d.couples) {
    const i = Math.min(k.pts.length - 2, Math.floor(t0 / c.perPass)), [ta, ya] = k.pts[i], [tb, yb] = k.pts[i + 1], yy = ya + (yb - ya) * ((t0 - ta) / Math.max(1e-6, tb - ta));
    const dd = Math.abs(v.Y(yy) - y); if (dd < bd) { bd = dd; best = k; }
  }
  if (best && best.id !== floorDance.couple) floorDance.follow(best.id);
  seek(t0);
  const go = ev => seek(at(ev)), up = () => { window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', up); };
  window.addEventListener('pointermove', go); window.addEventListener('pointerup', up);
}
function setTimelineView(journey) {
  $('journeyView').hidden = !journey; $('rows').hidden = journey; document.querySelector('.rulerrow').hidden = journey;
  $('viewParts').setAttribute('aria-pressed', String(!journey)); $('viewJourney').setAttribute('aria-pressed', String(journey));
  store('contra.view', journey ? 'journey' : 'parts');
}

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
