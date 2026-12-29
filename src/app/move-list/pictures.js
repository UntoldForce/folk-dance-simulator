// ----- Pictures of moves -----
// Every move has a picture: the dancers from above, where they start, and an arrow for where each one goes. How they are
// built, the rules they keep, and how to add or fix one: docs/ICONS.md. In short:
//   - Squares are larks and circles are robins, in their role's color, with a nose for the way they face. White is
//     "everyone" or "either role". Gray lines are joined hands.
//   - Arrows are half arrows (the barb on the outside of the curve), in the color of whoever walks them.
//   - The board is 100 by 100, across the set from left to right, the band at the top. A picture that stays between 17
//     and 83 from top to bottom is "wide" by itself: it fills a 2-beat block, where a square one has to shrink.
//   - Arrows and hands are cut back until they clear every dancer, so a picture only says roughly where they start and end.
// tests/editor-browser.js compares every arrow with the engine's own motion, so a picture has to agree with the dance.
const PIC = { arrow: 6.5, hand: 4.5, gap: 2.6, dancer: 0.84, four: 0.64, few: 0.76, top: 17, bottom: 83 };
const smooth = pts => {   // a curve through "x,y x,y …"
  const P = pts.split(' ').map(p => p.split(',').map(Number)), out = []; if (P.length < 3) return P;
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let j = 0; j < 10; j++) { const t = j / 10, f = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); } }
  out.push(P[P.length - 1]); return out;
};
const ring = (x, y, r, a0, a1, ry = r) => Array.from({ length: 41 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 40) * Math.PI / 180; return [x + r * Math.cos(a), y + ry * Math.sin(a)]; });   // degrees, clockwise from the right
const halfTurn = p => (typeof p === 'string' ? smooth(p) : p).map(([x, y]) => [100 - x, 100 - y]);   // the same path for the dancer opposite
function signMaker(fx = false, fy = false) {
  const f1 = v => +v.toFixed(1), M = ([x, y]) => [fx ? 100 - x : x, fy ? 100 - y : y], ang = a => { if (fx) a = 180 - a; return fy ? -a : a; };
  const arrows = [], hands = [], dancers = [], raw = [], s = { paths: [] };
  // An arrow. who: l, r, or n (everyone, or a couple together). path: "x,y x,y …", a ring, or points.
  // both: a head at each end; plain: none; cut: [[x, y]…] where it goes under another; free: not compared with the engine; faint.
  s.go = (who, path, o = {}) => { let P = (typeof path === 'string' ? smooth(path) : path).map(M); if (!o.free && !o.both && !o.plain) s.paths.push(Object.assign(P.slice(), { who }));
    const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))); for (let j = 1; j <= n; j++) Q.push([0, 1].map(k => P[i - 1][k] + (P[i][k] - P[i - 1][k]) * j / n)); }
    arrows.push({ who, P: Q, o: { ...o, cut: (o.cut || []).map(M) } }); return s; };
  // A dancer: l, r, or o (either role). a: the way they face, in degrees (0 right, 90 down). s: size.
  s.at = (k, x, y, a = null, size = PIC.dancer, o = {}) => { const [X, Y] = M([x, y]); dancers.push({ k, x: X, y: Y, a: a == null ? null : ang(a), s: size, o }); return s; };
  s.hands = (x, y, u, v, w = PIC.hand) => { const [a, b] = M([x, y]), [c, d] = M([u, v]); hands.push({ P: Array.from({ length: 81 }, (_, i) => [a + (c - a) * i / 80, b + (d - b) * i / 80]), w }); return s; };
  s.arch = (x, y, u, v, up = 10) => { hands.push({ P: Array.from({ length: 41 }, (_, i) => M([x + (u - x) * i / 40, y + (v - y) * i / 40 - up * Math.sin(Math.PI * i / 40)])), w: PIC.hand }); return s; };
  s.box = (x, y, w, h) => { const [X, Y] = M([x + w / 2, y + h / 2]); raw.push(`<rect class="hd" x="${f1(X - w / 2)}" y="${f1(Y - h / 2)}" width="${w}" height="${h}" rx="6"/>`); return s; };
  s.flip = axis => { if (axis === 'x') fx = !fx; else fy = !fy; return s; };
  // How far a point is from a dancer's edge, nose and all (less than 0: inside).
  const edge = (d, [x, y]) => { const t = (d.a || 0) * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), X = (x - d.x) / d.s, Y = (y - d.y) / d.s, u = X * c + Y * n, v = Math.abs(Y * c - X * n);
    let m; if (d.k === 'l') { const p = Math.abs(u) - 7, q = v - 7; m = Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - 3.5; } else m = Math.hypot(u, v) - 11;
    if (d.a != null && u > 0) { const k = Math.max(0, Math.min(1, ((u - 8) * 14 - (v - 7) * 7) / 245)), side = Math.hypot(u - 8 - 14 * k, v - 7 + 7 * k), inside = u > 8 && v < (22 - u) / 2; m = Math.min(m, (inside ? -side : side) - 1.2); }
    return m * d.s; };
  const off = p => dancers.reduce((m, d) => Math.min(m, edge(d, p)), 99);
  // (An arrow's ends keep clear of joined hands too. What it passes on the way is up to the drawing.)
  const held = [], clear = p => held.reduce((m, h) => Math.min(m, ...h.P.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]) - h.w / 2)), off(p));
  // Half an arrowhead: a barb on the outside of the curve (on a straight arrow, the side away from the middle), smooth inside.
  const head = P => { const n = P.length - 1, m = Math.max(0, n - 4), q = Math.max(0, n - 22), way = (i, j) => Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]), a = way(m, n), z = Math.sin(a - way(q, Math.min(q + 4, n))), [x, y] = P[n], N = [-Math.sin(a), Math.cos(a)], d = N[0] * (x - 50) + N[1] * (y - 50);
    const k = Math.abs(z) > 0.03 ? -Math.sign(z) : Math.abs(d) > 2 ? Math.sign(d) : Math.sign(N[1] + N[0] / 10) || 1, at = (u, v) => [x + u * Math.cos(a) + k * v * N[0], y + u * Math.sin(a) + k * v * N[1]];
    return [at(-1, -2.5), at(13.5, -2.5), at(-2.5, 12.5), at(-1, 2.5)]; };
  const outline = H => H.flatMap((p, i) => { const q = H[(i + 1) % H.length]; return Array.from({ length: 6 }, (_, j) => [p[0] + (q[0] - p[0]) * j / 6, p[1] + (q[1] - p[1]) * j / 6]); });
  const line = P => P.map(q => `${f1(q[0])} ${f1(q[1])}`).join('L');
  s.done = () => {
    let least = 99, hs = '', as = '', ds = ''; const all = [], w = PIC.arrow / 2, near = P => Math.min(...outline(head(P)).map(clear)) - 0.8;
    for (const h of hands) { let P = h.P.slice(); const r = h.w / 2 + PIC.gap; while (P.length > 2 && off(P[0]) < r) P.shift(); while (P.length > 2 && off(P[P.length - 1]) < r) P.pop();
      if (P.length < 3) continue; const at = Math.min(...P.map(off)) - h.w / 2; least = Math.min(least, at); held.push({ P: P.filter((_, i) => i % 4 === 0 || i === P.length - 1), w: h.w }); all.push(...P.flatMap(([x, y]) => [[x - h.w / 2, y - h.w / 2], [x + h.w / 2, y + h.w / 2]])); hs += `<path class="hd" d="M${line(P)}" stroke-width="${h.w}"/>`; }
    for (const { who, P: whole, o } of arrows) {
      let parts = [[]]; for (const p of whole) { if (o.cut.some(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < 7.5)) { if (parts[parts.length - 1].length) parts.push([]); } else parts[parts.length - 1].push(p); }
      parts = parts.filter(p => p.length > 3); let t = '';
      parts.forEach((P, i) => { const first = !i, last = i === parts.length - 1, tip = last && !o.plain;
        if (o.both) while (P.length > 9 && Math.min(near(P), near([...P].reverse())) < PIC.gap) { P.shift(); P.pop(); }
        else { if (first) while (P.length > 9 && clear(P[0]) < w + PIC.gap) P.shift(); if (last) while (P.length > 9 && ((tip && near(P) < PIC.gap) || clear(P[P.length - 1]) < w + PIC.gap)) P.pop(); }
        const H = [...(tip ? [head(P)] : []), ...(o.both ? [head([...P].reverse())] : [])];
        least = Math.min(least, ...P.map(p => off(p) - w), ...H.map(h => Math.min(...outline(h).map(off)) - 0.8)); all.push(...P.flatMap(([x, y]) => [[x - w, y - w], [x + w, y + w]]), ...H.flat());
        t += `<path class="go" d="M${line(P)}"/>` + H.map(h => `<path class="hf" d="M${line(h)}Z"/>`).join(''); });
      as += `<g class="${who}"${o.faint ? ' opacity=".45"' : ''}>${t}</g>`; }
    for (const d of dancers) { const z = v => f1(v * d.s); all.push([d.x, d.y - 11 * d.s], [d.x, d.y + 11 * d.s]); if (d.a != null) all.push([d.x, d.y + 22 * d.s * Math.sin(d.a * Math.PI / 180)]);
      ds += `<g class="${d.k === 'o' ? 'n' : d.k}"${d.o.faint ? ' opacity=".45"' : ''} transform="translate(${f1(d.x)} ${f1(d.y)}) rotate(${f1(d.a || 0)})">${d.a == null ? '' : `<path class="ns" d="M${z(22)} 0L${z(8)} ${z(7)}L${z(8)} ${z(-7)}Z"/>`}${d.k === 'l' ? `<rect x="${z(-10.5)}" y="${z(-10.5)}" width="${z(21)}" height="${z(21)}" rx="${z(3.5)}"/>` : `<circle r="${z(11)}"/>`}</g>`; }
    const ys = all.map(p => p[1]), wide = Math.min(...ys) >= PIC.top - 0.5 && Math.max(...ys) <= PIC.bottom + 0.5;
    s.dancers = dancers; s.edge = edge; s.gap = least; s.wide = wide; s.box4 = [Math.min(...all.map(p => p[0])), Math.min(...ys), Math.max(...all.map(p => p[0])), Math.max(...ys)];
    return `<svg class="sign${wide ? ' wide' : ''}" viewBox="${wide ? `-4 ${PIC.top} 108 ${PIC.bottom - PIC.top}` : '-4 -4 108 108'}" aria-hidden="true">${raw.join('')}${hs}${as}${ds}</svg>`;
  };
  return s;
}
// Who a move is for: two larks, two robins, or one of each.
const pairOf = m => (/^(lark|srn)/.test(m.who || '') ? ['l', 'l'] : /^robin/.test(m.who || '') ? ['r', 'r'] : ['l', 'r']);
// The same path for two dancers opposite each other.
const both2 = (g, [a, b], path, o) => g.go(a, path, o).go(b, halfTurn(path), o);
const ends2 = (g, [a, b], fa = 0, fb = 180) => g.at(a, 13, 50, fa).at(b, 87, 50, fb);
// Two dancers, above and below, going round each other clockwise.
const roundEach = (g, two, r = 36, from = -30, to = 49) => both2(g, two, ring(50, 50, r, from, to));
// Everyone round a ring clockwise.
const roundRing = (g, r = 41.5) => both2(g, ['n', 'n'], ring(50, 50, r, -155, -28));
const fourAt = (g, turn = 0, d = 17, size = PIC.four, kinds = 'rlrl') => { [[-1, -1, 45], [1, -1, 135], [1, 1, 225], [-1, 1, 315]].forEach(([x, y, a], i) => g.at(kinds[i], 50 + x * d, 50 + y * d, a + turn, size)); return g; };
const square4 = (g, d = 17, open = false) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [50 + x * d, 50 + y * d]); q.forEach((p, i) => { if (!(open && i === 0)) g.hands(...p, ...q[(i + 1) % 4]); }); return g; };
const cross4 = (g, d = 17) => g.hands(50 - d, 50 - d, 50 + d, 50 + d).hands(50 + d, 50 - d, 50 - d, 50 + d);
const LINE = [9, 36.3, 63.7, 91];
const joined4 = (g, y = 50) => { for (let i = 0; i < 3; i++) g.hands(LINE[i], y, LINE[i + 1], y); return g; };
// Four in a wave, joined, facing up and down in turn; four in a line, facing one way.
const wave4 = (g, y = 50, kinds = 'lrrl', size = PIC.few) => { joined4(g, y); LINE.forEach((x, i) => g.at(kinds[i], x, y, i % 2 ? 90 : -90, size)); return g; };
const line4 = (g, y, a) => { joined4(g, y); LINE.forEach((x, i) => g.at(a > 0 ? 'rlrl'[i] : 'lrlr'[i], x, y, a, PIC.four)); return g; };
const swingPic = (g, [a, b], y = 50, r = 38) => { const d = r > 35 ? 21 : 18.5, z = r > 35 ? 0.84 : 0.76; return g.go(a, ring(50, y, r, -160, -22)).go(b, ring(50, y, r, 20, 158)).at(a, 50 - d, y, 0, z).at(b, 50 + d, y, 180, z); };
// Two who meet by a hand and trade places, passing right shoulders (the first from the left, over the top).
const swapPic = (g, two, o = {}) => { both2(g, two, '24,38 38,28 54,27 73,35'); if (o.hold) g.hands(24, 50, 76, 50); if (o.arch) g.arch(38, 54, 62, 54); return ends2(g, two, o.fa, o.fb); };
const passPic = (g, [a, b]) => both2(g, [a, b], '45,37 82,37').at(a, 13, 37, 0).at(b, 87, 63, 180);
const couplePic = (g, thick) => both2(g.hands(50, 35, 50, 65, thick), ['n', 'n'], ring(50, 50, 40, 60, -55)).at('r', 50, 34, 180).at('l', 50, 66, 180);
// A couple on each side of the set, facing across: lark on the left, robin on the right, as they stand.
const couples = (g, x = 13, d = 17, size = PIC.four, hold = false) => { if (hold) g.hands(x, 50 - d, x, 50 + d).hands(100 - x, 50 - d, 100 - x, 50 + d); return g.at('l', x, 50 - d, 0, size).at('r', x, 50 + d, 0, size).at('r', 100 - x, 50 - d, 180, size).at('l', 100 - x, 50 + d, 180, size); };
// A chain: two cross by the hand on the diagonal; the other two stand at their corners.
const chainPic = (g, mover, stander) => { const q = (a, n) => [50 + 0.707 * (a - n), 50 - 0.707 * (a + n)], P = smooth([q(-34, 9), q(-14, 14), q(10, 14), q(34, 8)].map(p => p.join()).join(' '));
  return both2(g, [mover, mover], P).at(stander, 17, 27, 0).at(stander, 83, 73, 180).at(mover, ...q(-49, 0), -45).at(mover, ...q(49, 0), 135); };
const lineUp = (g, others = true) => { if (others) g.at('l', 12, 66, 0, 0.6, { faint: true }).at('r', 88, 66, 180, 0.6, { faint: true }); return g; };
// (What a figure's file can draw with: `draw` is handed these.)
const PICTURE_TOOLS = { pairOf, both2, ends2, roundEach, roundRing, fourAt, square4, cross4, LINE, joined4, wave4, line4, swingPic, swapPic, passPic, couplePic, couples, chainPic, lineUp, smooth, ring, halfTurn, PIC };
// [a few words, how it's drawn (for the right hand, or clockwise), the side it's drawn for, which way it's mirrored for the other side]
const SIGNS = Contra.byName(({ picture: p }) => p && [p.words, p.like ? (g, m) => SIGNS[p.like][1](g, m) : (g, m) => p.draw(g, PICTURE_TOOLS, plainly(m)), p.side, p.mirror]);
// The picture for a move, as it's set up, and the words that go with it. (The mirror image for the other hand, or the
// other way.) Drawn once for each way a move can be set up, then remembered.
const signMemo = new Map();
function signOf(def, m = def && def.d) {
  const key = def ? (def.made ? 'made' + Contra.packMove(def.made) : def.label + JSON.stringify(m || {})) : '', had = signMemo.get(key); if (had) return { ...had, words: roleWords(had.say) };
  if (def && def.made) return madeSign(def, key);
  const e = def && SIGNS[def.label], turn = e && e[2] && m.side && m.side !== 'handy' && m.side !== e[2] ? e[3] : null, g = signMaker(turn === 'x', turn === 'y');
  if (e) e[1](g, m || {}); else [26, 50, 74].forEach(x => g.at('o', x, 50, null, 0.6));
  const out = { svg: g.done(), paths: g.paths, gap: g.gap, wide: g.wide, box: g.box4, dancers: g.dancers, edge: g.edge, say: e ? e[0] : '' };
  if (signMemo.size > 600) signMemo.clear(); signMemo.set(key, out); return { ...out, words: roleWords(out.say) };
}

// A made move's picture: everybody where they begin, with the way they go.
function madeSign(def, key) {
  const P = Contra.solveMove(def.made).people, B = def.made.beats, N = P.length, L = P.map(p => Array.from({ length: 41 }, (_, i) => p.pos(B * i / 40))), all = L.flat(), x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x)), y0 = Math.min(...all.map(p => p.y)), y1 = Math.max(...all.map(p => p.y));
  const k = 70 / Math.max(x1 - x0, y1 - y0, 0.9), X = x => 50 + (x - (x0 + x1) / 2) * k, Y = y => 50 - (y - (y0 + y1) / 2) * k, g = signMaker(), who = i => (def.made.people[i].key[0] === 'L' ? 'l' : 'r');
  L.forEach((l, i) => { if (P[i].long > 0.3 && (N < 8 || i % 2 === 0)) g.go(who(i), l.filter((p, j) => !j || j === 40 || Math.hypot(p.x - l[j - 1].x, p.y - l[j - 1].y) * k > 0.4).map(p => [X(p.x), Y(p.y)]), { free: true }); }); L.forEach((l, i) => g.at(who(i), X(l[0].x), Y(l[0].y), -P[i].start.a * 180 / Math.PI, N > 4 ? 0.42 : N > 2 ? 0.52 : 0.66));
  const out = { svg: g.done(), paths: g.paths, gap: g.gap, wide: g.wide, box: g.box4, dancers: g.dancers, edge: g.edge, say: 'your own move' }; signMemo.set(key, out); return { ...out, words: out.say };
}

// The words on a move's block: what it is, large, and the rest of its line (which hand, how far, with whom) small under it.
// Nothing is left out. A move with nothing more to say gets its sign's words, if there's room.
function wordsOf(k, def) {
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  let t = roleWords(k.text || '').replace(/\s*⁋\s*$/, '').replace(/\b(\d) ?(?:&|and) ?(\d\/\d)/g, '$1$2').replace(/(\d?)(1\/4|1\/2|3\/4)\b/g, (x, n, f) => n + { '1/4': '¼', '1/2': '½', '3/4': '¾' }[f]).trim(), more = '';
  const lead = /^((?:on|in|from|with|as)\b[^,]*),\s*(.+)$/i.exec(t);
  if (lead && !/^go\b/i.test(lead[2])) { t = lead[2]; more = lead[1]; }
  const far = def && (def.amount === 'turns' || def.amount === 'places') && /^(.*\S)\s+(\d?[¼½¾]|1|2|once|twice)$/i.exec(t);
  if (far) { t = far[1]; const n = far[2].toLowerCase(); more = `${n === '1' || n === 'once' ? 'once' : n === '2' || n === 'twice' ? 'twice' : n.length > 1 ? n + ' times' : n} round${more ? ', ' + more : ''}`; }
  else { const at = t.slice(4).search(/[,;:]\s|\s[-–]\s|\s[([]|\s(?:with|to|for|into|by the|across|around|while|along|until|starting|in a|in the)\s/i); if (at >= 0) { more = [t.slice(at + 4).replace(/^[\s,;:–-]+/, ''), more].filter(Boolean).join(', '); t = t.slice(0, at + 4); } }
  more = more.replace(/^\((RH|LH)\)$/, (x, h) => (h === 'RH' ? 'right hands' : 'left hands')).replace(/^\(([^()]*)\)$/, '$1');
  return { name: cap(t.trim()), more: cap(more.trim()) };
}

