// ---------- Drawing ----------
let tokens = {};
function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  for (const k of ['floor', 'ink', 'muted', 'rule', 'accent', 'lark', 'robin', 'panel', 'warn', 'bad']) tokens[k] = cs.getPropertyValue('--' + k).trim();
  for (const k of ['lark', 'robin']) { const a = rgb(tokens[k]), b = rgb(tokens.ink); tokens[k + 'Shoe'] = `rgb(${a.map((v, i) => Math.round(v * 0.5 + b[i] * 0.5)).join(',')})`; }   // (their shoes: the role's colour, nearer the ink's)
}

const rgb = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };

// How metres on the floor map to pixels on a canvas: fit `b` (bounds in metres) with some room around it.
function view(cv = canvas, b = state.c.bounds, pad) {
  const r = cv.getBoundingClientRect(), titled = !pad && r.width >= 640;
  pad = pad || { l: 0.8, r: 0.8, t: r.width < 640 ? 1.3 : 1.6, b: 0.7 };   // on a phone the play bar says where you are, so the floor keeps only the key at the top
  const W = b.maxX - b.minX + pad.l + pad.r; let H = b.maxY - b.minY + pad.t + pad.b;
  let s = Math.min(r.width / W, r.height / H);
  // (In a short window, keep the strip with the move's name and the band's label clear of a couple waiting at the top.)
  const strip = Math.min(80, r.height / 4);
  if (titled && pad.t * s < strip) { s = Math.min(s, (r.height - strip) / (H - pad.t)); H += strip / s - pad.t; pad.t = strip / s; }
  let ox = (r.width - W * s) / 2 + pad.l * s, oy = (r.height - H * s) / 2 + pad.t * s;
  // Zoomed in (＋ on the floor): bigger dancers, up to the set filling the width, centred on the couple being followed or
  // wherever the floor was dragged to; the floor is dragged up and down to move along the set.
  const room = Math.min(4, Math.max(1.25, r.width / W / s));   // how far ＋ can go on this screen
  if (cv === canvas && state.zoom > 1) {
    s = Math.min(s * state.zoom, s * room);
    ox = (r.width - W * s) / 2 + pad.l * s;
    const half = r.height / 2 / s, lo = b.minY - pad.b + half, hi = b.maxY + pad.t - half;
    const cy = lo > hi ? (b.minY + b.maxY) / 2 : Math.max(lo, Math.min(hi, floorCentre(b)));
    oy = r.height / 2 - (b.maxY - cy) * s;
  }
  return { s, room, X: x => ox + (x - b.minX) * s, Y: y => oy + (b.maxY - y) * s, w: r.width, h: r.height };
}

function draw() {
  const nowMs = performance.now(); if (state.lastDraw) state.fps = 0.9 * (state.fps || 60) + 0.1 * (1000 / Math.max(1, nowMs - state.lastDraw)); state.lastDraw = nowMs;
  const ft = state.highlight ? followTags() : null;
  if (ft && ft.rel) { const key = ft.tags.map(q => q.id + q.text).join() + (ft.rel.out || ''); if (key !== state.whoKey) { state.whoKey = key; showWho(ft); } }
  const how = { trail: +$('trailLen').value, focus: state.highlight, full: true, hands: $('hands').checked, puzzled: $('puzzled').checked, fours: $('fours').checked, fives: $('fives').checked, hats: $('hats').value, tags: ft && ft.tags };
  if (floor3 && floor3.on) floor3.draw(state.c, state.t, { ...how, focusId: state.focusId, hall: $('hall').value }); else drawFloor(canvas, state.c, state.t, how);
  if (!$('journeyView').hidden) drawJourney();
  detailView.tick();
  nerdsTick();
}

// Draw a compiled dance at time t on a canvas. `full` adds the band label, hands-four outlines and "out"
// labels; `trailFrom` starts trails at that time instead of `trail` beats back; `bounds`/`pad` set the view.
function drawFloor(cv, c, t, o) {
  const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect();
  if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) {
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  }
  const g = cv.getContext('2d'), v = view(cv, o.bounds || c.bounds, o.pad), P = c.P;
  if (cv === canvas && !o.bounds) $('zoomIn').disabled = state.zoom >= v.room - 0.01;   // grey out ＋ once it can't make the dancers bigger
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, v.w, v.h);
  if (o.full) drawSetting(g, v, c, t, P, o.fours !== false);
  drawDancers(g, v, c, t, o);
  if (o.tags) drawTags(g, v, c, t, o.tags);
}
// Small tags beside dancers ("1st", "2nd", "3rd": the followed couple's neighbors along the set).
function drawTags(g, v, c, t, tags) {
  g.font = '700 11px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const tg of tags) {
    const p = Contra.poseAt(c, tg.id, t); if (!p || !isFinite(p.x)) continue;
    const [px, py] = v.at ? v.at(p) : [v.X(p.x), v.Y(p.y)], x = px + (v.s > 90 ? 0.25 : 0.32) * v.s, y = py - (v.s > 90 ? 0.27 : 0.32) * v.s - tg.row * 15, w = g.measureText(tg.text).width + 10;
    g.fillStyle = tg.color; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 8, w, 16, 8) : g.rect(x - w / 2, y - 8, w, 16); g.fill();
    g.fillStyle = '#fff'; g.fillText(tg.text, x, y + 0.5);
  }
  g.textBaseline = 'alphabetic';
}

// In a hall where the lines run across, past the band (HALLS' `sideways`): the flat floor shows the band at the side, and the words for
// "up the hall" name its head and not the band. (Said once the halls are there, further down.)
let bandAtSide = () => false;
const hallWords = v => !bandAtSide(state.c) ? v : typeof v === 'string' ? v.replace(/toward the band/g, 'toward its head').replace(/away from the band/g, 'away from its head') : Array.isArray(v) ? v.map(hallWords) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, hallWords(q)])) : v;
function drawSetting(g, v, c, t, P, fours = true) {
  g.fillStyle = tokens.muted; g.font = '600 11px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'center';
  // (Zoomed in, only while the top of the set is in view: otherwise it would sit on the dancers.)
  const bandY = v.Y(c.bounds.maxY + (v.w < 640 ? 0.85 : 1.3));
  if (!(state.zoom > 1 && bandY < 34)) g.fillText(bandAtSide(c) ? '↑  HEAD OF THE HALL' : 'BAND  ↑  TOP OF THE HALL', v.w / 2, v.w < 640 ? Math.max(40, bandY) : Math.max(62, bandY));   // on a phone, just under the key
  if (bandAtSide(c)) { const x = Math.min(v.w - 12, v.X(c.bounds.maxX) + 40); g.save(); g.translate(x, v.h * 0.36); g.rotate(Math.PI / 2); g.fillText('↑  BAND', 0, 4); g.restore(); }

  // The temporary hands-fours: for each figure, the dancers it has dancing together (Contra.compile's `fours`: the
  // hands-four, or the four they make visiting the 2nd or 3rd neighbors, on a diagonal, in a wave across two
  // hands-fours). Each is a soft rounded outline drawn round where its dancers are now (held a little steady, so a
  // swing doesn't make it wobble), so it travels with them through stars, slides and heys. Fours next to each other
  // along a line are shaded alternately, so you can tell where one ends and the next begins. When the next figure
  // puts dancers with someone else, the old outlines fade out and the new ones in over the last beats (at most
  // SETTING_FADE) of the figure that takes them there; a four that stays together just stays.
  const ks = c.calls.map((k, i) => i).filter(i => c.calls[i].t1 > c.calls[i].t0 && c.calls[i].fours);
  let at = ks.length - 1; while (at > 0 && c.calls[ks[at]].t0 > t + 1e-6) at--;
  const k0 = ks[at], k1 = ks[at + 1], cur = k0 == null ? [] : fourShapes(c, k0);
  let draws = fours ? cur.map(sh => [sh, 1]) : [];
  if (k1 != null && fours) {
    const call = c.calls[k0], w = Math.max(0.5, Math.min(SETTING_FADE, call.t1 - call.t0)), x = (t - (call.t1 - w)) / w;
    if (x > 0) {
      const kx = Math.min(1, x) ** 2 * (3 - 2 * Math.min(1, x)), then = fourShapes(c, k1);
      const nowKeys = new Set(cur.map(sh => sh.key)), thenKeys = new Set(then.map(sh => sh.key));
      draws = [...cur.map(sh => [sh, thenKeys.has(sh.key) ? 1 : 1 - kx]), ...then.filter(sh => !nowKeys.has(sh.key)).map(sh => [sh, kx])];
    }
  }
  // (Quiet, so it doesn't pull the eye from the dancers: no line, just a faint shade of the ink, a touch deeper on
  // every other four along a line so you can tell where one ends and the next begins. Settings can turn it off.)
  const pad = HANDS_FOUR_PAD * v.s, ink = rgb(tokens.ink).join(',');
  for (const [sh, alpha] of draws) {
    if (alpha <= 0.01) continue;
    const pts = sh.ids.map(id => { let x = 0, y = 0; for (const dt of HANDS_FOUR_SMOOTH) { const q = Contra.poseAt(c, id, Math.max(0, Math.min(c.total, t + dt))); x += q.x; y += q.y; } return [v.X(x / HANDS_FOUR_SMOOTH.length), v.Y(y / HANDS_FOUR_SMOOTH.length)]; });
    roundedHull(g, pts, pad);
    g.fillStyle = `rgba(${ink},${(sh.shade ? 0.045 : 0.028) * alpha})`; g.fill();
  }
  // A label beside couples waiting out at the ends: it sits still beside where the couple waits, and changes with the
  // hands-fours at each change of neighbors.
  const marks = settingMarks(c), mi = Math.max(0, marks.filter(m => m.T <= t + 1e-6).length - 1), mc = marks[mi], mn = marks[mi + 1];
  const labelsNow = settingShapes(c, mc.p, mc.s);
  let labels = labelsNow.map(sh => [sh, 1]);
  if (mn && t > mn.T - mn.w) {
    const x = Math.min(1, (t - (mn.T - mn.w)) / mn.w), kx = x * x * (3 - 2 * x), then = settingShapes(c, mn.p, mn.s);
    const nowKeys = new Set(labelsNow.map(sh => sh.key)), thenKeys = new Set(then.map(sh => sh.key));
    labels = [...labelsNow.map(sh => [sh, thenKeys.has(sh.key) ? 1 : 1 - kx]), ...then.filter(sh => !nowKeys.has(sh.key)).map(sh => [sh, kx])];
  }
  g.fillStyle = tokens.muted; g.font = '500 12px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'right';
  for (const [sh, alpha] of labels) {
    if (alpha <= 0.01 || !sh.label) continue;
    g.globalAlpha = alpha; g.fillText(sh.label, v.X(sh.x), v.Y(sh.y) + 4);
  }
  g.globalAlpha = 1;
}
// How far the hands-four outline stands off its dancers (m), and the moments (beats either side) averaged to hold it steady.
const HANDS_FOUR_PAD = 0.4, HANDS_FOUR_SMOOTH = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
// Every moment the hands-fours are set (each time through, and each change partway through), with the length of the
// move that brings the dancers there (the outlines change over it).
function settingMarks(c) {
  if (c.marks) return c.marks;
  const out = [];
  c.passes.forEach((pass, p) => [pass, ...(pass.stages || [])].forEach((st, s) => {
    const T = s ? st.t0 : pass.t0, call = c.calls.find(k => Math.abs(k.t1 - T) < 1e-6);
    out.push({ T, p, s, w: Math.max(0.5, Math.min(SETTING_FADE, call ? call.t1 - call.t0 : SETTING_FADE)) });
  }));
  return (c.marks = out);
}
// The path round some points with a margin `r` (in pixels): their convex hull, its corners rounded off.
function roundedHull(g, pts, r) {
  const ps = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => { const h = []; for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  let hull = [...half(ps), ...half(ps.slice().reverse())];
  // (Points on top of each other, or all on one spot.)
  hull = hull.filter((q, i) => i === 0 || Math.hypot(q[0] - hull[i - 1][0], q[1] - hull[i - 1][1]) > 0.5);
  g.beginPath();
  if (hull.length < 2) { const q = hull[0] || ps[0]; g.arc(q[0], q[1], r, 0, 2 * Math.PI); return; }
  const n = hull.length, out = i => { const a = hull[i], b = hull[(i + 1) % n]; return Math.atan2(a[0] - b[0], b[1] - a[1]); };
  for (let i = 0; i < n; i++) g.arc(hull[i][0], hull[i][1], r, out((i - 1 + n) % n), out(i));
  g.closePath();
}
const SETTING_FADE = 2;
// A figure's temporary hands-fours, for drawing: each known by who is in it (the same four keep the same key from one
// figure to the next) and shaded alternately along each line from the top.
function fourShapes(c, k) {
  const call = c.calls[k];
  if (call.shapes) return call.shapes;
  const lineOf = Object.fromEntries(c.couples.flatMap(q => [[q.lark, q.line], [q.robin, q.line]])), byLine = {};
  for (const ids of call.fours) {
    const y = ids.reduce((s, id) => s + Contra.poseAt(c, id, call.t0).y, 0) / ids.length;
    (byLine[lineOf[ids[0]]] = byLine[lineOf[ids[0]]] || []).push({ key: ids.slice().sort().join('+'), ids, y });
  }
  return (call.shapes = Object.values(byLine).flatMap(list => list.sort((a, b) => b.y - a.y).map((sh, i) => ({ ...sh, shade: i % 2 }))));
}
// The "out" labels of a time through, worked out once per compiled dance.
// Stage 0 is the start of the time through; stage s > 0, the s-th change of neighbors partway through it.
function settingShapes(c, p, s = 0) {
  c.shapes = c.shapes || {};
  const id = `${p}.${s}`;
  if (c.shapes[id]) return c.shapes[id];
  const pass = s ? { ...c.passes[p].stages[s - 1] } : c.passes[p], out = [];
  // "out" beside each waiting couple, where they stand at the start of the time through (so it doesn't follow them about).
  // (Partway through, a couple just left out crosses over to wait: the label goes where they wait.)
  for (const o of pass.outs) {
    const w = o.park || o.to, k = c.couples.find(q => q.id === o.couple), a = s && w ? w.lark : Contra.poseAt(c, k.lark, pass.t0), b = s && w ? w.robin : Contra.poseAt(c, k.robin, pass.t0);
    out.push({ key: `out ${o.couple}`, label: 'out', x: Math.min(a.x, b.x) - 0.35, y: (a.y + b.y) / 2 });
  }
  return (c.shapes[id] = out);
}

// Puzzled dancers (Contra.compile's c.puzzled) get a speech bubble: "?" when the simulator can't read the figure
// and they stand there, or when they end a time through in the wrong place; "oof!" when two bump. Each pops up
// (a little after the others, so a crowd doesn't all pop at once), bobs, and fades.
const PUZZLED_SAY = { unread: ['?', '??', '?', 'huh?', '?!', '?'], lost: ['?', 'um…?', '??', 'wait, what?', '?'], bump: ['oof!', 'oops!', 'sorry!', 'oof!'] };
function drawPuzzled(g, v, c, t, rad, focus) {
  if (!c.puzzled || !c.puzzled.length) return;
  const fs = Math.max(11, Math.round(rad * 1.05)), byId = Object.fromEntries(c.dancers.map((d, i) => [d.id, [d, i]]));
  const shown = new Map();
  for (const q of c.puzzled) {
    const [d, i] = byId[q.id], late = (i * 0.37) % 0.6;   // a dancer's own small delay, the same every time
    if (t < q.t0 + late || t > q.t1) continue;
    // A bump outranks being lost, which outranks an unread figure.
    const rank = { bump: 3, lost: 2, unread: 1 }[q.why];
    if (!shown.has(q.id) || rank > shown.get(q.id).rank) shown.set(q.id, { q, d, i, late, rank });
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${fs}px "Instrument Sans", system-ui, sans-serif`;
  for (const { q, d, i, late } of shown.values()) {
    const words = PUZZLED_SAY[q.why], text = words[(i * 7 + Math.floor(q.t0 / 16)) % words.length];
    const a = t - q.t0 - late, pop = Math.min(1, a / 0.35), fade = Math.min(1, (q.t1 - t) / 0.4);
    const scale = pop < 1 ? 0.4 + 0.6 * pop + 0.35 * Math.sin(pop * Math.PI) : 1;   // pops up with a little overshoot
    const p = Contra.poseAt(c, d.id, t), bob = Math.sin((t + i) * Math.PI) * 2, tilt = q.why === 'bump' ? 0 : Math.sin((t + i * 0.5) * Math.PI * 0.8) * 0.12;
    const w = Math.max(fs * 1.3, g.measureText(text).width + fs * 0.8), h = fs * 1.5, ink = q.why === 'bump' ? tokens.warn : tokens.ink;
    g.save();
    g.globalAlpha = Math.max(0, fade) * (focus && d.couple !== focus ? 0.35 : 1);
    // Anchored just above and right of the dancer; the bubble's tail points down at them.
    const [px, py] = v.at ? v.at(p) : [v.X(p.x), v.Y(p.y)]; g.translate(px + rad * 0.5, py - rad * 1.1 + bob); g.rotate(tilt); g.scale(scale, scale);
    const bx = -fs * 0.5, by = -h - fs * 0.45;
    g.beginPath();
    g.moveTo(bx + h / 2, by); g.lineTo(bx + w - h / 2, by); g.arc(bx + w - h / 2, by + h / 2, h / 2, -Math.PI / 2, Math.PI / 2);
    g.lineTo(bx + fs * 1.1, by + h); g.lineTo(-fs * 0.35, 0); g.lineTo(bx + fs * 0.55, by + h);   // the tail
    g.lineTo(bx + h / 2, by + h); g.arc(bx + h / 2, by + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5);
    g.closePath();
    g.fillStyle = tokens.panel; g.fill(); g.strokeStyle = ink; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = ink; g.fillText(text, bx + w / 2, by + h / 2 + 1);
    g.restore();
  }
  g.textBaseline = 'alphabetic';
}

function drawDancers(g, v, c, t, o) {   // (`o.hats`: see drawHat; `o.fives`: high fives)
  const focus = o.focus;
  // Trails: thick and solid at the dancer, thinning and fading toward the oldest point.
  const span = o.trailFrom != null ? t - o.trailFrom : o.trail || 0;
  if (span > 0) {
    const step = span <= 4 ? 0.1 : 0.2, n = Math.ceil(span / step);
    const maxW = Math.max(2.5, (focus ? 0.08 : 0.06) * v.s), base = focus ? 0.75 : 0.5;
    g.lineCap = 'round';
    for (const d of c.dancers) {
      if (focus && d.couple !== focus || o.trailOf && d.id !== o.trailOf) continue;
      const ink = rgb(d.role === 'lark' ? tokens.lark : tokens.robin), floor = rgb(tokens.floor);
      let prev = null;
      for (let k = n; k >= 0; k--) {
        const tt = t - k * step;
        if (tt < 0 || (o.trailFrom != null && tt < o.trailFrom - 1e-9)) continue;
        const p = Contra.poseAt(c, d.id, tt), pt = [v.X(p.x), v.Y(p.y)];
        if (prev) {
          const f = 1 - k / n;
          // Fade by mixing toward the floor color rather than transparency, so overlapping joins don't show as beads.
          const w = base * f;
          g.strokeStyle = `rgb(${ink.map((v, i) => Math.round(floor[i] + (v - floor[i]) * w)).join(',')})`;
          g.lineWidth = 0.5 + (maxW - 0.5) * f;
          g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(pt[0], pt[1]); g.stroke();
        }
        prev = pt;
      }
    }
  }

  // Their feet, under them (Contra.feetAt). The body is drawn a little smaller, so the shoes show as they step.
  const feet = $('feet').checked && !o.noFeet && v.s > 22, rad = Math.max(5, (feet ? 0.168 : 0.19) * v.s);
  if (feet) for (const d of c.dancers) drawFeet(g, v, Contra.feetAt(c, d.id, t), d.role === 'lark', focus && d.couple !== focus ? 0.35 : 1, Contra.poseAt(c, d.id, t), Contra.swayAt(c, d.id, t));
  g.globalAlpha = 1;
  for (const d of c.dancers) {
    // (With their feet showing, they sway over them.)
    const p = Contra.poseAt(c, d.id, t), give = feet ? Contra.swayAt(c, d.id, t) : null, x = v.X(p.x + (give ? give.x : 0)), y = v.Y(p.y + (give ? give.y : 0)), col = d.role === 'lark' ? tokens.lark : tokens.robin;
    g.globalAlpha = focus && d.couple !== focus ? 0.35 : 1;
    // Facing: a small pointer in front of the dancer (screen y runs downward).
    const fx = Math.cos(p.a), fy = -Math.sin(p.a);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x + fx * rad * 1.75, y + fy * rad * 1.75);
    g.lineTo(x - fy * rad * 0.6, y + fx * rad * 0.6);
    g.lineTo(x + fy * rad * 0.6, y - fx * rad * 0.6);
    g.closePath(); g.fill();
    g.beginPath();
    if (d.role === 'lark') g.roundRect(x - rad, y - rad, rad * 2, rad * 2, rad * 0.35); else g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
    if (o.trailOf === d.id) { g.strokeStyle = tokens.ink; g.lineWidth = Math.max(2, rad * 0.09); g.stroke(); }
    if (focus === d.couple) { g.strokeStyle = tokens.ink; g.lineWidth = 2; g.stroke(); }
    // The dancer's number, on the dancer. (Meghan, December 2026: on a laptop screen, or zoomed in the browser, the
    // dancers are small and the numbers used to vanish. They stay down to quite small dancers, at a readable size,
    // outlined in the dancer's colour where they spill past it.)
    if (rad >= 4.5) {
      const size = Math.max(9, Math.round(rad * 0.95));
      g.font = `600 ${size}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (size > rad * 1.3) { g.strokeStyle = col; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(String(d.num), x, y + 0.5); }
      g.fillStyle = tokens.panel; g.fillText(String(d.num), x, y + 0.5); g.textBaseline = 'alphabetic';
    }
  }
  folkMarks(g, v, c, t, o, rad);
  if (o.hats && o.hats !== 'none') for (const d of c.dancers) {
    const p = Contra.poseAt(c, d.id, t), was = Contra.poseAt(c, d.id, Math.max(0, t - 0.4)), lag = Math.atan2(Math.sin(was.a - p.a), Math.cos(was.a - p.a));
    g.globalAlpha = focus && d.couple !== focus ? 0.35 : 1;
    drawHat(g, v.X(p.x), v.Y(p.y), rad, p.a, Math.max(-1, Math.min(1, lag)), o.hats === 'mixed' ? (((d.num >> 1) + (d.role === 'lark' ? 0 : 1)) % 2 ? 'santa' : 'elf') : o.hats, d.role === 'lark' ? tokens.lark : tokens.robin, d.num);
  }
  g.globalAlpha = 1;
  // Hands, drawn over the dancers so close holds show: an arm from the shoulder reaches out as a hold begins and
  // comes back as it ends; hands joined are marked with a small dark dot where they meet, and a hand resting on
  // someone (a swing, a courtesy turn) with an open ring. Free hands hang at the sides, hidden under the body.
  // A dashed red line shows hands that can't reach.
  if (o.hands) {
    const H = Contra.handsAt(c, t, { fives: o.fives !== false }), armW = Math.max(1.5, 0.038 * v.s);
    g.lineCap = 'round';
    for (const d of c.dancers) {
      const dim = focus && d.couple !== focus ? 0.35 : 1, col = d.role === 'lark' ? tokens.lark : tokens.robin;
      for (const h of ['L', 'R']) {
        const k = H[d.id][h];
        if (!k.reach || k.reach < 0.05) continue;
        g.globalAlpha = dim;
        // A thin light edge keeps an arm visible where it crosses a dancer of the same colour.
        g.beginPath(); g.moveTo(v.X(k.sh.x), v.Y(k.sh.y)); if (k.elbow) { const m = q => (4 * k.elbow[q] - k.sh[q] - k[q]) / 2; g.quadraticCurveTo(v.X(m('x')), v.Y(m('y')), v.X(k.x), v.Y(k.y)); } else g.lineTo(v.X(k.x), v.Y(k.y));
        g.strokeStyle = tokens.floor; g.lineWidth = armW + 2.5; g.stroke();
        g.strokeStyle = col; g.lineWidth = armW; g.stroke();
        if (!k.held) continue;
        if (k.five) { slap(g, v.X(k.x), v.Y(k.y), k.five, v.s); continue; }
        if (k.touch) { g.strokeStyle = tokens.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(v.X(k.x), v.Y(k.y), armW * 0.7, 0, Math.PI * 2); g.stroke(); continue; }
        g.fillStyle = tokens.ink; g.beginPath(); g.arc(v.X(k.x), v.Y(k.y), armW * 0.75, 0, Math.PI * 2); g.fill();
        if (k.stretch > 0.05 && k.to) {
          g.strokeStyle = tokens.bad; g.lineWidth = 1.5; g.setLineDash([3, 3]);
          g.beginPath(); g.moveTo(v.X(k.x), v.Y(k.y)); g.lineTo(v.X(k.to.x), v.Y(k.to.y)); g.stroke(); g.setLineDash([]);
        }
      }
    }
    g.globalAlpha = 1;
  }
  g.globalAlpha = 1;
  folkNames(g, v, c, t, o, rad);
  if (o.puzzled) drawPuzzled(g, v, c, t, rad, focus);
}

// Two shoes from above: round toes, a narrower waist, the heel. A foot in the air is a little bigger (nearer to you) and casts a
// shadow. One that's down is flat on the floor, more in the dancer's colour the more weight is on it, and shorter as its heel or its toes come up.
let shoePath = null;
function drawFeet(g, v, F, lark, dim, p, sw) {
  shoePath = shoePath || new Path2D('M.15 0C.15 .05 .1 .056 .04 .052C0 .049 -.03 .036 -.07 .04C-.115 .042 -.125 .02 -.125 0C-.125 -.02 -.115 -.042 -.07 -.04C-.03 -.036 0 -.049 .04 -.052C.1 -.056 .15 -.05 .15 0Z');
  const col = lark ? tokens.larkShoe : tokens.robinShoe;
  // The legs, softly, from the hips to the heels, so a long step is somebody's step and not a stray shoe. (The body covers the rest.)
  if (p) { g.save(); g.globalAlpha = 0.4 * dim; g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 0.075 * v.s;
    for (const [k, m] of [['L', 1], ['R', -1]]) { const f = F[k]; g.beginPath(); g.moveTo(v.X(p.x + sw.x - m * 0.07 * Math.sin(p.a || 0)), v.Y(p.y + sw.y + m * 0.07 * Math.cos(p.a || 0))); g.lineTo(v.X(f.x - 0.07 * Math.cos(f.a)), v.Y(f.y - 0.07 * Math.sin(f.a))); g.stroke(); } g.restore(); }
  for (const k of ['L', 'R']) {
    const f = F[k], z = v.s * (1.08 + 0.14 * f.up), r = f.roll || 0, short = Math.cos(r), on = r > 0 ? 0.1 : -0.1, at = on * (1 - short) * z, x = v.X(f.x) + Math.cos(f.a) * at, y = v.Y(f.y) - Math.sin(f.a) * at;
    if (f.up > 0.04) { g.save(); g.globalAlpha = 0.28 * dim; g.translate(x + 0.035 * f.up * v.s, y + 0.05 * f.up * v.s); g.rotate(-f.a); g.scale(v.s * 1.08 * short, v.s * 1.08); g.fillStyle = '#000000'; g.fill(shoePath); g.restore(); }
    g.save(); g.globalAlpha = dim; g.translate(x, y); g.rotate(-f.a); g.scale(z * short, z); g.fillStyle = col; g.fill(shoePath);
    if (v.s > 45) { g.strokeStyle = tokens.floor; g.lineWidth = 1.2 / z; g.stroke(shoePath); }
    g.globalAlpha = 0.6 * dim * Math.max(0, f.load - 0.5) * 2; g.fillStyle = lark ? tokens.lark : tokens.robin; g.fill(shoePath); g.restore();
  }
}

// A hat, seen from above like the dancer: the brim across the back of the head, clear of their number, and the point
// flopping out behind, clear of the pointer that shows which way they face. The tip swings out as they turn (`lag`: how
// far behind the turn it is).
function drawHat(g, x, y, r, a, lag, kind, own, num) {
  g.save(); g.translate(x, y); g.rotate(-a); g.lineJoin = 'round'; g.lineCap = 'round';
  const back = 0.62 * r, w = 0.76 * r, L = (kind === 'party' ? 1.55 : 1.95) * r, tx = -Math.cos(lag) * L, ty = Math.sin(lag) * L;
  const [crown, edge, brim, tip] = { santa: ['#d8232f', '#8d1019', '#ffffff', '#ffffff'], elf: ['#1f9a4c', '#0f5c2b', '#d8232f', '#ffd24a'], party: [['#8a5cf0', '#f0569b', '#2fb0d8', '#f2a52b'][num % 4], '#3a2458', '#ffd24a', '#fff3b0'] }[kind];
  if (kind === 'elf') for (const s of [-1, 1]) { g.fillStyle = own; g.strokeStyle = edge; g.lineWidth = 0.06 * r; g.beginPath(); g.moveTo(-0.1 * r, s * 0.8 * r); g.lineTo(-0.5 * r, s * 1.5 * r); g.lineTo(-0.62 * r, s * 0.7 * r); g.closePath(); g.fill(); g.stroke(); }   // (pointed ears)
  g.fillStyle = crown; g.strokeStyle = edge; g.lineWidth = Math.max(0.8, 0.07 * r);
  g.beginPath(); g.moveTo(-back, -w);
  if (kind === 'party') { g.lineTo(tx, ty); g.lineTo(-back, w); } else { g.quadraticCurveTo(-1.3 * r, -0.75 * r, tx, ty); g.quadraticCurveTo(-1.3 * r, 0.75 * r, -back, w); }
  g.closePath(); g.fill(); g.stroke();
  // The brim: white fur for Santa, a zigzag for an elf, a gold band for a party.
  const line = (col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
    if (kind === 'elf') for (let i = 0; i <= 6; i++) g[i ? 'lineTo' : 'moveTo'](-(i % 2 ? 0.92 : 0.64) * r, w * (i / 3 - 1)); else { g.moveTo(-back - 0.06 * r, -w); g.lineTo(-back - 0.06 * r, w); } g.stroke(); };
  const lw = (kind === 'santa' ? 0.34 : 0.2) * r; line(kind === 'santa' ? '#9aa7b3' : edge, lw + Math.max(1, 0.08 * r)); line(brim, lw);
  g.fillStyle = tip; g.strokeStyle = kind === 'santa' ? '#9aa7b3' : '#8a6410'; g.lineWidth = Math.max(0.8, 0.06 * r); g.beginPath(); g.arc(tx, ty, (kind === 'santa' ? 0.32 : 0.22) * r, 0, Math.PI * 2); g.fill(); g.stroke();
  g.restore();
}
// The slap of a high five: little rays that burst out from where the two hands meet (`w`: 1 as they touch).
function slap(g, x, y, w, s) {
  const k = Math.max(0, (w - 0.8) / 0.2), r = Math.max(4, 0.09 * s);
  g.strokeStyle = tokens.warn; g.lineWidth = Math.max(1.5, 0.03 * s);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.4, c = Math.cos(a), n = Math.sin(a); g.beginPath(); g.moveTo(x + c * r * 0.9, y + n * r * 0.9); g.lineTo(x + c * r * (0.9 + 1.1 * k), y + n * r * (0.9 + 1.1 * k)); g.stroke(); }
}

