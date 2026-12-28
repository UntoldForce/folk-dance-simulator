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
const SIGNS = {
  // [a few words, how it's drawn (for the right hand, or clockwise), the side it's drawn for, which way it's mirrored for the other side]
  'Allemande': ['hold hands, walk round', (g, m) => { const [a, b] = pairOf(m); roundEach(g.hands(50, 24, 50, 76), [a, b]).at(a, 50, 16, 0).at(b, 50, 84, 180); }, 'R', 'x'],
  'Balance and swing': ['step in and out, then spin', (g, m) => swingPic(g.go('n', '35,13 65,13', { both: true }), pairOf(m), 64, 31)],
  'Swing': ['spin together, close hold', (g, m) => swingPic(g, pairOf(m))],
  'Shoulder round': ['circle each other, eye to eye', (g, m) => { const [a, b] = pairOf(m); roundEach(g, [a, b], 40, -62).at(a, 50, 27, 90).at(b, 50, 73, -90); }, 'R', 'x'],
  'Arm turn': ['link elbows, walk round', (g, m) => { const [a, b] = pairOf(m); roundEach(g.hands(50, 32, 50, 68, 9), [a, b], 38, -40).at(a, 50, 28, 0).at(b, 50, 72, 180); }, 'R', 'x'],
  'Two-hand turn': ['both hands, walk round', (g, m) => { const [a, b] = pairOf(m); roundEach(g.hands(39, 16, 39, 84).hands(61, 16, 61, 84), [a, b], 40, -45, 48).at(a, 50, 16, 90).at(b, 50, 84, -90); }, 'R', 'x'],
  'Hand turn': ['hold hands, walk round', (g, m) => SIGNS['Allemande'][1](g, m), 'R', 'x'],
  'Bentley allemande': ['one walks round the other', (g, m) => { const [a, b] = pairOf(m); g.hands(14, 50, 56, 50).go(a, ring(56, 50, 35, -160, 130)).at(b, 56, 50, 90).at(a, 14, 50, -90); }, 'R', 'y'],
  'Pull by': ['one hand, pull past', (g, m) => swapPic(g, pairOf(m)), 'R', 'y'],
  'Box the gnat': ['swap under joined right hands', (g, m) => swapPic(g, pairOf(m).reverse(), { hold: true })],
  'Pass through': ['walk past, shoulder to shoulder', (g, m) => passPic(g, pairOf(m)), 'R', 'y'],
  'Swat the flea': ['swap under joined left hands', (g, m) => swapPic(g.flip('y'), pairOf(m).reverse(), { hold: true })],
  'California twirl': ['swap, turning under to face back', (g, m) => swapPic(g, pairOf(m), { hold: true, fa: -90, fb: -90 })],
  'Star through': ['swap under an arch', (g, m) => swapPic(g, pairOf(m), { arch: true })],
  'Roll away': ['one rolls across the other', (g, m) => swapPic(g.flip('y'), pairOf(m), { hold: true, fa: 90, fb: 90 })],
  'Half sashay': ['swap places side by side', (g, m) => swapPic(g.flip('y'), pairOf(m), { fa: 90, fb: 90 })],
  'Trade': ['swap places, turn back', (g, m) => swapPic(g, pairOf(m)), 'R', 'y'],
  'Arch and dive': ['one couple under the other', g => { g.hands(12, 84, 88, 84).at('l', 66, 14, 90, PIC.few).at('r', 34, 14, 90, PIC.few).at('l', 12, 84, -90, PIC.few).at('r', 88, 84, -90, PIC.few).go('r', '34,34 34,72').go('l', '66,34 66,72').go('l', '12,64 12,22').go('r', '88,64 88,22'); }],
  'Cross trails': ['pass across, then cross again', g => { g.at('l', 87, 20, 180, PIC.few).at('r', 13, 20, 0, PIC.few).go('l', '70,10 50,10 34,34 24,58 20,88').go('r', '36,31 58,37 74,58 80,88', { cut: [[39, 26]] }); }],
  'Cross': ['walk past to the other side', (g, m) => passPic(g, pairOf(m)), 'R', 'y'],
  'Hole in the wall cross': ['meet, turn, back out to swap', (g, m) => swapPic(g, pairOf(m))],
  'Chevron': ['cross, then move along', g => { g.at('l', 14, 16, 35).at('r', 86, 16, 180, PIC.few, { faint: true }).go('l', '30,32 60,48 76,68 62,86 22,86'); }],
  'Balance': ['step in, step back', (g, m) => { const [a, b] = pairOf(m); if (m.side) g.hands(16, 36, 84, 36); g.go('n', '29,70 71,70', { both: true }).at(a, 16, 36, 0).at(b, 84, 36, 180); }],
  'Long lines': ['walk in, then back out', g => { g.hands(15, 25, 15, 75).hands(85, 25, 85, 75).go('n', '37,47 63,47', { both: true }).at('r', 15, 25, 0).at('l', 85, 25, 180).at('r', 85, 75, 180).at('l', 15, 75, 0); }],
  'Short lines': ['walk in, then back out', g => { line4(g, 12, 90); line4(g, 88, -90); g.go('n', '50,32 50,68', { both: true }); }],
  'Back to back': ['round each other, back to back', (g, m) => { const [a, b] = pairOf(m); both2(g, [a, b], ring(50, 50, 38, -148, -32)).at(a, 36, 50, 180, PIC.few).at(b, 64, 50, 0, PIC.few); }],
  'Siding': ['side by side, then back', (g, m) => { const [a, b] = pairOf(m); g.go(a, '50,36 72,36', { both: true }).go(b, '28,64 50,64', { both: true }).at(a, 13, 36, 0).at(b, 87, 64, 180); }, 'R', 'y'],
  'Sharp siding': ['trade sides and come back', (g, m) => { const [a, b] = pairOf(m); g.go(a, '50,36 88,36', { both: true }).go(b, '12,64 50,64', { both: true }).at(a, 13, 36, 0).at(b, 87, 64, 180); }],
  'Up a double': ['up together, then back', g => { g.hands(32, 84, 68, 84).go('l', '32,60 32,14', { both: true }).go('r', '68,60 68,14', { both: true }).at('l', 32, 86, -90).at('r', 68, 86, -90); }],
  'Fall back': ['back away from each other', g => { [32, 68].forEach(y => g.go('l', `23,${y} 11,${y}`).go('r', `77,${y} 89,${y}`).at('l', 34, y, 0, 0.6).at('r', 66, y, 180, 0.6)); }],
  'Return': ['come back to place', g => { g.go('l', '80,36 36,36', { free: true }).go('r', '20,64 64,64', { free: true }).at('l', 13, 36, 0).at('r', 87, 64, 180); }],
  'Adjust': ['a small step into place', (g, m) => { const [a] = pairOf(m), d = { F: [0, -1], B: [0, 1], L: [-1, 0], R: [1, 0] }[m.go || 'F'], s = d[1] < 0 ? 2 : -2; g.at(a, 50 - d[0] * 20, 50 - d[1] * 21, -90).go(a, `${50 + d[0] * s},${50 + d[1] * s} ${50 + d[0] * 34},${50 + d[1] * 32}`, { free: true }); }],
  'Honour': ['bow to each other', (g, m) => { const [a, b] = pairOf(m); g.at(a, 20, 66, 0).at(b, 80, 66, 180).go(a, '10,46 20,33 36,39', { free: true }).go(b, '90,46 80,33 64,39', { free: true }); }],
  'Clap': ['clap hands', g => { g.at('o', 50, 50, null); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.hands(50 + 22 * Math.cos(a), 50 + 18 * Math.sin(a), 50 + 42 * Math.cos(a), 50 + 30 * Math.sin(a)); } }],
  'Forward and back': ['walk in, then back out', g => { g.hands(32, 14, 68, 14).hands(32, 86, 68, 86).at('l', 68, 14, 90, PIC.few).at('r', 32, 14, 90, PIC.few).at('r', 68, 86, -90, PIC.few).at('l', 32, 86, -90, PIC.few).go('n', '50,30 50,70', { both: true }); }],
  'Do-si-do': ['round each other, back to back', (g, m) => { const [a, b] = pairOf(m); roundEach(g, [a, b], 36, -58).at(a, 50, 16, 90).at(b, 50, 84, -90); }],
  'Seesaw': ['a do-si-do by the left', (g, m) => { const [a, b] = pairOf(m); roundEach(g.flip('x'), [a, b], 36, -58).at(a, 50, 16, 90).at(b, 50, 84, -90); }],
  'Mad robin': ['round each other, facing across', (g, m) => { const [a, b] = pairOf(m); roundEach(g, [a, b], 38, -50).at(a, 52, 24, 180).at(b, 52, 76, 180); }, 'R', 'y'],
  'Set': ['step right, step left', (g, m) => { const [a, b] = pairOf(m); g.go(b, '40,24 40,76', { both: true }).go(a, '60,24 60,76', { both: true }).at(b, 13, 50, 0, PIC.few).at(a, 87, 50, 180, PIC.few); }],
  'Turn single cloverleaf': ['each turns out in a small loop', g => { g.at('l', 25, 50, 180, 0.6).at('r', 75, 50, 0, 0.6).go('l', ring(25, 50, 20.5, -40, -300), { free: true }).go('r', ring(75, 50, 20.5, 220, 480), { free: true }); }],
  'Turn single': ['turn round on your own', g => { g.at('o', 50, 52, -90).go('n', ring(50, 52, 26, -55, 215), { free: true }); }, 'R', 'x'],
  'Balance the ring': ['ring steps in, then out', g => { fourAt(square4(g, 30), 0, 30, PIC.four).go('n', '31,50 69,50', { both: true }); }],
  'Cast across': ['between them, round and home', g => { g.at('r', 87, 34, 180, PIC.four).at('r', 87, 66, 180, PIC.four).at('l', 36, 27, 0, PIC.four).at('l', 36, 73, 0, PIC.four).go('r', '70,40 44,44 16,40 14,14 40,8 74,12').go('r', '70,60 44,56 16,60 14,86 40,92 74,88'); }],
  'Circle': ['join hands and go round', g => { roundRing(fourAt(square4(g))); }, 'L', 'x'],
  'Single file around the set': ['follow each other round the set', g => { [['r', 34, 34, 0], ['l', 64, 34, 0], ['r', 66, 66, 180], ['l', 36, 66, 180]].forEach(q => g.at(...q, 0.6)); roundRing(g, 43); }, 'L', 'x'],
  'Single file promenade': ['follow each other round', g => { roundRing(fourAt(g, -90)); }, 'L', 'x'],
  'Star': ['hands in the middle, go round', g => { roundRing(fourAt(cross4(g, 18), -90, 18)); }, 'R', 'x'],
  'Facing star': ['a star, some going backward', g => { cross4(g, 18); [['r', 32, 32, 135], ['l', 68, 32, 45], ['r', 68, 68, -45], ['l', 32, 68, 225]].forEach(q => g.at(...q, PIC.four)); roundRing(g); }, 'R', 'x'],
  'Box circulate': ['everyone moves on one place', g => { g.at('l', 15, 15, 90, PIC.few).at('r', 85, 15, 180, PIC.few).at('l', 85, 85, -90, PIC.few).at('r', 15, 85, 0, PIC.few); both2(g, ['r', 'r'], '64,15 28,15'); both2(g, ['l', 'l'], '15,36 15,72'); }],
  'Petronella': ['one place right, spinning', g => { [['l', 50, 13, 90], ['r', 87, 50, 180], ['l', 50, 87, -90], ['r', 13, 50, 0]].forEach(([k, x, y, a], i) => g.go(k, ring(50, 50, 38, -114 + 90 * i, -147 + 90 * i)).at(k, x, y, a, 0.8)); }],
  'Poussette': ['couples push and pull round', g => { [28, 72].forEach((y, i) => { g.hands(28, y - 10, 72, y - 10).hands(28, y + 10, 72, y + 10).at(i ? 'l' : 'r', 28, y, 0, PIC.few).at(i ? 'r' : 'l', 72, y, 180, PIC.few); }); both2(g, ['n', 'n'], ring(50, 50, 44, -28, 32)); }, 'R', 'x'],
  'Couples do-si-do': ['two couples, back to back', g => { g.hands(38, 28, 62, 28).hands(38, 72, 62, 72).at('r', 36, 28, 90, PIC.four).at('l', 64, 28, 90, PIC.four).at('l', 36, 72, -90, PIC.four).at('r', 64, 72, -90, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 42, -42, 42)); }],
  'Half draw poussette': ['couples curve round to swap', g => { [30, 70].forEach((y, i) => { g.hands(32, y, 68, y).at(i ? 'l' : 'r', 32, y, 0, PIC.four).at(i ? 'r' : 'l', 68, y, 180, PIC.four); }); both2(g, ['n', 'n'], ring(50, 50, 42, -38, 50)); }, 'R', 'x'],
  'Broken circle': ['circle with an open side', g => { roundRing(fourAt(square4(g, 17, true))); }, 'L', 'x'],
  'Star promenade': ['couples round a joined middle', g => { g.hands(50, 38, 50, 62).hands(50, 14, 50, 38).hands(50, 62, 50, 86).at('l', 50, 37, 180, PIC.four).at('l', 50, 63, 0, PIC.four).at('r', 50, 13, 180, PIC.four).at('r', 50, 87, 0, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 40, -125, -228)); }],
  'Weathervane': ['a line turns like a wheel', (g, m) => SIGNS['Star promenade'][1](g, m)],
  'Courtesy turn': ['turn as a couple, side by side', g => couplePic(g)],
  'Turn as a couple': ['turn round, side by side', g => couplePic(g)],
  'English gate': ['one couple swings the other', g => { g.hands(50, 54, 50, 16).hands(50, 54, 50, 84).at('l', 50, 50, 180, PIC.few).at('r', 50, 16, 180, PIC.few).at('r', 50, 84, 0, PIC.few); both2(g, ['r', 'r'], ring(50, 50, 37, -118, -225), { free: true }); }],
  'Gate': ['swing round like a gate', (g, m) => { const [a, b] = pairOf(m); g.hands(56, 52, 56, 16).at(b, 56, 52, 180).at(a, 56, 15, 180).go(a, ring(56, 52, 37, -118, -250)); }, 'L', 'x'],
  'Butterfly whirl': ['arms round, whirl forward', g => couplePic(g, 9)],
  'Dixie twirl': ['ends cross and turn the line', g => { joined4(g); LINE.forEach((x, i) => g.at('lrlr'[i], x, 50, -90, PIC.four)); g.go('r', '93,64 78,80 50,86 22,80 8,68').go('l', '7,32 22,18 50,12 78,18 92,30'); }],
  'Turn alone': ['turn to face the other way', g => { g.at('o', 50, 58, -90).go('n', ring(50, 58, 27, 170, 372), { free: true }); }],
  'Orbit': ['go round outside the others', (g, m) => { const k = pairOf(m)[0], o = k === 'l' ? 'r' : 'l'; g.hands(36, 50, 64, 50).at(o, 36, 50, -90, 0.6, { faint: true }).at(o, 64, 50, 90, 0.6, { faint: true }).at(k, 50, 13, 0, PIC.few).at(k, 50, 87, 180, PIC.few); both2(g, [k, k], ring(50, 50, 38, -40, 52)); }, 'R', 'x'],
  'Robins chain': ['robins cross, then a courtesy turn', g => chainPic(g, 'r', 'l')],
  'Larks chain': ['larks cross, then a courtesy turn', g => chainPic(g.flip('y'), 'l', 'r')],
  'Right and left through': ['pass across, turn as a couple', g => { couples(g); both2(g, ['n', 'n'], '32,40 66,40'); }],
  'Flutterwheel': ['two turn, and collect the others', g => { g.hands(37, 63, 63, 37).at('r', 38, 62, -135, PIC.four).at('r', 62, 38, 45, PIC.four).at('l', 16, 16, 90, PIC.four).at('l', 84, 84, -90, PIC.four); both2(g, ['r', 'r'], ring(50, 50, 40, 80, 192)); }],
  'Square through': ['pull across, then along', (g, m) => { const n = Math.max(2, Math.min(4, m.amt || 2)), P = ['70,15 24,15', '15,24 15,76', '24,85 76,85', '85,76 85,34']; for (let i = 0; i < n; i++) g.go('l', P[i], i === n - 1 ? { free: true } : { plain: true }); g.at('l', 86, 15, 180); }],
  'Rights and lefts': ['pull past, all round the square', (g, m) => { const n = Math.max(2, Math.min(4, m.amt || 4)), P = ['30,15 76,15', '85,24 85,76', '76,85 24,85', '15,76 15,34']; for (let i = 0; i < n; i++) g.go('l', P[i], i === n - 1 ? { free: true } : { plain: true }); g.at('l', 14, 15, 0); }],
  'Half open ladies chain': ['robins cross, open turn', g => chainPic(g.flip('y'), 'r', 'l')],
  'Give and take': ['bring someone to your side', (g, m) => { const [k] = pairOf(m), o = k === 'l' ? 'r' : 'l'; g.at(o, 12, 34, 0, PIC.four).at(k, 88, 34, 180, PIC.four).at(k, 12, 66, 0, PIC.four).at(o, 88, 66, 180, PIC.four); both2(g, [o, o], '30,34 70,34'); }],
  'Hey for four': ['weave past each person', (g, m) => { const [a] = pairOf(m.who === 'partners' || m.who === 'neighbors' ? { who: 'robins' } : m), o = a === 'l' ? 'r' : 'l', P = Array.from({ length: 61 }, (_, i) => { const u = 0.075 + 0.8 * i / 60; return [8 + 84 * u, 50 + 30 * Math.sin(3 * Math.PI * u)]; });
    g.go(a, P, { cut: [[64, 50]] }).go(o, halfTurn(P), { cut: [[36, 50]] }).at(a, 5, 47, 0).at(o, 95, 53, 180); }, 'R', 'y'],
  'Hey for three': ['three weave a figure eight', g => { const P = Array.from({ length: 81 }, (_, i) => { const t = 0.35 + i / 80 * 5.35; return [50 + 43 * Math.cos(t), 50 - 25 * Math.sin(2 * t)]; }); g.at('o', 23, 50, null, 0.6).at('o', 77, 50, null, 0.6).go('n', P.slice(0, 45), { plain: true }).go('n', P.slice(44), { cut: [[50, 50]], free: true }); }, 'R', 'y'],
  'Dolphin hey': ['a couple weaves as one', g => { g.at('o', 44, 38, null, 0.6).at('o', 73, 60, null, 0.6).hands(8, 30, 24, 16).at('l', 8, 32, 55, PIC.four).at('r', 26, 16, 55, PIC.four).go('n', '22,42 28,64 42,72 58,50 70,28 90,34 94,62 78,84', { free: true }); }],
  'Crossover mirror hey': ['cross, then weave down the sides', g => { g.at('l', 9, 12, 20, PIC.four).at('r', 91, 12, 160, PIC.four).at('o', 26, 62, null, 0.6).at('o', 74, 62, null, 0.6).go('l', '28,19 62,32 92,52 88,76 70,88', { free: true }).go('r', '72,19 38,32 8,52 12,76 30,88', { cut: [[50, 26.5]], free: true }); }],
  'Hey for three on the side': ['cross over and weave in', g => { g.at('l', 13, 20, 0, PIC.few).at('r', 70, 30, 180, PIC.four).at('r', 74, 69, 180, PIC.four).go('l', '30,14 60,8 90,18 92,38 74,49 50,60 52,82 76,88', { free: true }); }],
  'Double figure eight': ['both couples weave an eight', g => { g.at('l', 26, 25, null, 0.6).at('r', 74, 25, null, 0.6).at('l', 26, 75, null, 0.6).at('r', 74, 75, null, 0.6).go('n', '62,42 88,46 93,22 74,8 56,20 44,80 26,92 7,78 12,54 38,42', { free: true }); }],
  'Figure eight': ['cross, and round the other two', g => { g.at('l', 84, 12, 145, PIC.few).at('r', 16, 12, 35, PIC.few).at('r', 29, 62, 0, 0.6, { faint: true }).at('l', 71, 62, 180, 0.6, { faint: true }).go('l', '68,26 54,46 46,74 30,86 10,74 8,52 18,36').go('r', '32,26 46,46 54,74 70,86 90,74 92,52 82,36', { cut: [[50, 57]] }); }],
  'Slice': ['slant in to new neighbors, back out', g => { g.hands(12, 64, 12, 88).hands(88, 36, 88, 12).at('l', 12, 64, 0, PIC.four).at('r', 12, 89, 0, PIC.four).at('l', 88, 36, 180, PIC.four).at('r', 88, 11, 180, PIC.four); both2(g, ['n', 'n'], '30,70 45,54 42,34 14,26', {}); }, 'L', 'y'],
  'Lead down': ['down the middle', g => { lineUp(g).at('l', 72, 14, 90, PIC.few).at('r', 28, 14, 90, PIC.few).go('l', '70,34 61,48 60,90').go('r', '30,34 39,48 40,90'); }],
  'Down the outside': ['round and down the outside', g => { g.at('l', 34, 66, 0, 0.6, { faint: true }).at('r', 66, 66, 180, 0.6, { faint: true }).at('l', 66, 16, 0, PIC.few).at('r', 34, 16, 180, PIC.few).go('l', '84,18 92,34 90,90').go('r', '16,18 8,34 10,90'); }],
  'Down the hall': ['a line of four walks down', g => { line4(g, 17, 90); [21, 50, 79].forEach(x => g.go('n', `${x},38 ${x},88`)); }],
  'Up the hall': ['the line walks back up', g => { line4(g, 83, -90); [21, 50, 79].forEach(x => g.go('n', `${x},62 ${x},12`)); }],
  'Cast off': ['round the outside, down a place', g => { g.at('l', 34, 66, 0, 0.6, { faint: true }).at('r', 66, 66, 180, 0.6, { faint: true }).at('l', 66, 18, 0, PIC.few).at('r', 34, 18, 180, PIC.few).go('l', '84,20 94,42 90,72 68,90').go('r', '16,20 6,42 10,72 32,90'); }],
  'Long cast': ['the long way round, down a place', g => { g.at('l', 34, 72, 0, 0.6, { faint: true }).at('r', 66, 72, 180, 0.6, { faint: true }).at('l', 32, 30, -60, PIC.few).at('r', 68, 30, -120, PIC.few).go('r', '64,12 82,10 94,34 92,66 72,90').go('l', '36,12 18,10 6,34 8,66 28,90'); }],
  'Cast down': ['round the outside, down a place', (g, m) => SIGNS['Cast off'][1](g, m)],
  'Shift': ['slide along to someone new', (g, m) => { const who = m.who === 'larks' ? 'l' : m.who === 'robins' ? 'r' : 'n', P = m.side === 'R' ? '14,32 14,68' : '14,68 14,32'; both2(g, [who, who], P); couples(g, 31, 15, 0.72); }],
  'Veer': ['slant past to someone new', g => { g.at('l', 13, 50, 0, PIC.four).at('r', 13, 72, 0, PIC.four).at('l', 87, 50, 180, PIC.four).at('r', 87, 28, 180, PIC.four); both2(g, ['n', 'n'], '32,53 56,33'); }, 'L', 'y'],
  'Zig zag': ['slant past the others, then back into line', g => { g.at('r', 36, 13, 90, PIC.four).at('l', 60, 13, 90, PIC.four).at('l', 40, 87, -90, PIC.four).at('r', 64, 87, -90, PIC.four); both2(g, ['n', 'n'], '62,30 80,46 80,56 66,70'); }, 'L', 'x'],
  // (Mirrored for the other way round, but the lark stays on the left, so then the roles swap.)
  'Promenade around the set': ['couples walk round the set', (g, m) => { const [a, b] = m.side === 'R' ? ['l', 'r'] : ['r', 'l']; g.hands(50, 13, 50, 37).hands(50, 63, 50, 87).at(a, 50, 13, 180, PIC.four).at(b, 50, 37, 180, PIC.four).at(b, 50, 63, 0, PIC.four).at(a, 50, 87, 0, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 40, -125, -228)); }, 'L', 'x'],
  'Promenade': ['couples walk round together', g => { g.hands(50, 13, 50, 37).hands(50, 63, 50, 87).at('r', 50, 13, 180, PIC.four).at('l', 50, 37, 180, PIC.four).at('l', 50, 63, 0, PIC.four).at('r', 50, 87, 0, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 40, -125, -228)); }],
  'Grand right and left': ['pass hand to hand, both ways', g => { g.at('r', 50, 9, 0, PIC.four).at('l', 50, 34, 180, PIC.four).go('r', ring(50, 50, 41, -62, 190)).go('l', ring(50, 52, 18, -130, -350)); }],
  'Next square': ['through to the next square', g => { g.box(20, 4, 60, 40).box(20, 56, 60, 40).at('l', 36, 16, 90, 0.6).at('r', 64, 84, -90, 0.6).go('n', '36,36 36,90').go('n', '64,64 64,10'); }],
  'Promenade across': ['couples walk across and turn', g => { couples(g, 13, 17, PIC.four, true); both2(g, ['n', 'n'], '32,60 66,60'); }],
  // Squares and English sets (December 2026).
  'Rip and snort': ['under the arch, and round the outside', g => { g.arch(26, 72, 74, 72, 14).at('l', 26, 72, -90, 0.6).at('r', 74, 72, -90, 0.6).at('r', 38, 12, 90, PIC.four).at('l', 62, 12, 90, PIC.four).go('l', '61,28 56,52 57,76 70,92 86,84 89,58 88,30', { free: true }).go('r', '39,28 44,52 43,76 30,92 14,84 11,58 12,30', { free: true }); }],
  'Split the ring': ['between them, and round the outside', g => { g.at('l', 24, 72, -90, 0.6, { faint: true }).at('r', 76, 72, -90, 0.6, { faint: true }).at('r', 38, 12, 90, PIC.four).at('l', 62, 12, 90, PIC.four).go('l', '61,28 56,52 57,76 70,92 86,84 89,58 88,30', { free: true }).go('r', '39,28 44,52 43,76 30,92 14,84 11,58 12,30', { free: true }); }],
  'Grand square': ['in, across, back and home', g => { g.at('r', 38, 12, 90, PIC.four).at('l', 62, 12, 90, PIC.four).go('l', '62,32 62,54 88,54 88,16 80,14', { free: true }).go('r', '38,32 38,54 12,54 12,16 20,14', { free: true }); }],
  'Four robins chain': ['four star half way, then a courtesy turn', (g, m) => { const k = m.who === 'larks' ? 'l' : 'r'; if (k === 'l') g.flip('x'); fourAt(cross4(g, 18), -90, 18, PIC.four, k.repeat(4)); both2(g, [k, k], ring(50, 50, 41.5, -155, -28), { free: true }); }],
  'Weave the ring': ['in and out, passing by', g => { [[50, 12], [12, 50], [50, 88]].forEach(([x, y]) => g.at('r', x, y, null, 0.6, { faint: true })); g.at('l', 88, 42, -90, PIC.four).go('l', '84,24 64,28 50,30 34,24 20,8 4,24 14,30 30,42 30,58 14,72 6,84 22,94 34,76 50,70 66,76', { free: true }); }],
  'Lead to the right': ['go and face the next couple', g => { g.at('l', 10, 46, 0, PIC.four, { faint: true }).at('r', 10, 84, 0, PIC.four, { faint: true }).hands(48, 12, 84, 12).at('r', 48, 12, 90, PIC.four).at('l', 84, 12, 90, PIC.four).go('n', '68,28 66,50 52,62 30,65', { free: true }); }],
  'Promenade the outside': ['couples walk round behind the rest', g => { g.at('l', 38, 50, 0, 0.6, { faint: true }).at('r', 62, 50, 180, 0.6, { faint: true }).hands(50, 9, 50, 29).hands(50, 71, 50, 91).at('r', 50, 8, 180, 0.6).at('l', 50, 27, 180, 0.6).at('l', 50, 73, 0, 0.6).at('r', 50, 92, 0, 0.6); both2(g, ['n', 'n'], ring(50, 50, 42, -122, -230), { free: true }); }],
  'Take a little peek': ['look round behind them, and back', g => { g.at('l', 62, 36, 90, 0.6, { faint: true }).at('r', 38, 36, 90, 0.6, { faint: true }).at('l', 30, 86, -90, PIC.four).at('r', 70, 86, -90, PIC.four).go('l', '22,66 14,40 26,14', { both: true }).go('r', '78,66 86,40 74,14', { both: true }); }],
  'Around that couple': ['round them, and back between', g => { g.at('l', 72, 40, 90, 0.6, { faint: true }).at('r', 28, 40, 90, 0.6, { faint: true }).at('l', 32, 88, -90, PIC.four).at('r', 68, 88, -90, PIC.four).go('l', '20,76 8,50 12,24 30,12', { free: true }).go('r', '80,76 92,50 88,24 70,12', { free: true }).go('n', '50,18 50,72', { free: true }); }],
  'Lady round the lady': ['between them, and round each', g => { g.at('l', 74, 42, 90, 0.6, { faint: true }).at('r', 28, 42, 90, 0.6, { faint: true }).at('l', 28, 88, -90, PIC.four).at('r', 72, 88, -90, PIC.four).go('r', '64,74 52,52 46,26 28,14 8,30 10,56 28,66 46,64', { free: true }); }],
  'Chase the rabbit': ['one chases one, round the two', g => { g.at('l', 75, 50, 180, 0.6, { faint: true }).at('r', 25, 50, 0, 0.6, { faint: true }).go('l', '40,34 26,24 6,34 4,60 22,76 38,68', { free: true }).go('r', '60,34 74,24 94,34 96,60 78,76 62,68', { free: true }).at('r', 50, 44, 0, 0.6).at('l', 50, 72, -90, 0.6); }],
  'Dive for the oyster': ['duck under the arch, and back out', g => { g.arch(16, 32, 84, 32, 14).hands(34, 84, 66, 84).at('r', 16, 32, 90, PIC.four).at('l', 84, 32, 90, PIC.four).at('l', 32, 84, -90, PIC.four).at('r', 68, 84, -90, PIC.four).go('n', '50,74 50,34', { both: true }); }],
  'Birdie in the cage': ['three circle round one', g => { const q = [-90, 30, 150].map(a => [50 + 28 * Math.cos(a * Math.PI / 180), 50 + 28 * Math.sin(a * Math.PI / 180), a + 180]); q.forEach((a, i) => g.hands(a[0], a[1], q[(i + 1) % 3][0], q[(i + 1) % 3][1])); q.forEach((a, i) => g.at('lrl'[i], ...a, 0.6)); g.at('r', 50, 50, null, 0.6); roundRing(g, 45); }],
  'Basket swing': ['arms round, and spin together', g => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i, q) => g.hands(50 + 14 * x, 50 + 14 * y, 50 + 14 * q[(i + 1) % 4][0], 50 + 14 * q[(i + 1) % 4][1], 9)); fourAt(g, 0, 15, 0.6); roundRing(g, 41); }],
  'Lead out and back': ['turn away, walk out, come back', g => { g.hands(40, 14, 40, 50).hands(60, 14, 60, 50).at('r', 40, 14, 180, 0.6).at('l', 40, 50, 180, 0.6).at('l', 60, 14, 0, 0.6).at('r', 60, 50, 0, 0.6).go('n', '45,78 10,78', { both: true }).go('n', '55,78 90,78', { both: true }); }],
  'Lead through and cast back': ['between them, round and home', g => { g.at('l', 24, 58, 0, 0.6, { faint: true }).at('r', 76, 58, 180, 0.6, { faint: true }).at('r', 33, 14, 90, PIC.four).at('l', 67, 14, 90, PIC.four).go('l', '62,30 55,56 60,84 84,86 94,60 90,28', { free: true }).go('r', '38,30 45,56 40,84 16,86 6,60 10,28', { free: true }); }],
  'Fall back and come forward': ['back away, then come in', g => { g.at('l', 35, 32, 0, PIC.few).at('r', 65, 32, 180, PIC.few).go('l', '45,66 10,66', { both: true }).go('r', '55,66 90,66', { both: true }); }],
  'Lead down and back': ['down the middle, and back up', g => { lineUp(g).hands(34, 13, 66, 13).at('l', 68, 13, 90, PIC.few).at('r', 32, 13, 90, PIC.few).go('n', '50,26 50,96', { both: true }); }],
  'Cast to the bottom': ['round the outside to the end', g => { [44, 70].forEach(y => g.at('l', 34, y, 0, 0.6, { faint: true }).at('r', 66, y, 180, 0.6, { faint: true })); g.at('l', 66, 16, 0, PIC.few).at('r', 34, 16, 180, PIC.few).go('l', '84,16 93,36 92,72 78,88 60,89', { free: true }).go('r', '16,16 7,36 8,72 22,88 40,89', { free: true }); }],
  'Circular hey for three couples': ['pass right, pass left, all the way round', g => { g.at('l', 14, 12, 0, PIC.four).at('r', 86, 12, 180, PIC.four).go('l', '32,14 50,24 72,32 84,54 82,88', { free: true }).go('r', '68,14 50,24 28,32 16,54 18,88', { free: true, cut: [[50, 24]] }).at('o', 50, 58, null, 0.6, { faint: true }).at('o', 50, 86, null, 0.6, { faint: true }); }],
  'Dance-round': ['couples turn as they go round', g => { [26, 74].forEach((y, i) => g.hands(38, y, 62, y, 9).at(i ? 'l' : 'r', 36, y, 0, 0.6).at(i ? 'r' : 'l', 64, y, 180, 0.6)); both2(g, ['n', 'n'], ring(50, 50, 43, 46, -34), { free: true }); }],
  'Half promenade': ['couples walk round to change places', g => SIGNS['Promenade'][1](g)],
  'Contra corners': ['partner, corner, partner, corner', g => { g.at('l', 34, 50, 0, 0.6).at('r', 66, 50, 180, 0.6).at('r', 24, 20, null, 0.6, { faint: true }).at('l', 76, 80, null, 0.6, { faint: true }).go('l', '44,34 42,12 24,4 6,18 16,40', { free: true }).go('r', '56,66 58,88 76,96 94,82 84,60', { free: true }); }],
  'Form an alternating wave of four': ['join in a wave, every other way', g => wave4(g, 50, 'rlrl')],
  'Form a wave of four': ['join in a wave, every other way', g => wave4(g)],
  'Short wavy lines': ['join in a wave, every other way', g => wave4(g)],
  'Form long waves': ['long lines, facing in and out', g => { [[22, 0], [78, 1]].forEach(([x, i]) => { for (let j = 0; j < 3; j++) g.hands(x, 12 + 25.3 * j, x, 37.3 + 25.3 * j); for (let j = 0; j < 4; j++) { const odd = (i + j) % 2; g.at(odd ? 'l' : 'r', x, 12 + 25.3 * j, (odd ? !i : i) ? 180 : 0, 0.6); } }); }],
  'Pass the ocean': ['pass across into a wave', g => { wave4(g, 82, 'lrrl', 0.6).go('n', '20,22 50,14 80,22', { free: true }).go('n', '80,38 50,46 20,38', { free: true }); }],
  'Pass the sea': ['pass by the left into a wave', g => { wave4(g, 82, 'lrrl', 0.6).go('n', '80,22 50,14 20,22', { free: true }).go('n', '20,38 50,46 80,38', { free: true }); }],
  'Balance the wave': ['step forward, step back', g => { wave4(g, 50, 'lrrl', 0.6); LINE.forEach((x, i) => { const d = i % 2 ? 1 : -1; g.go('lrrl'[i], `${x},${50 + d * 20} ${x},${50 + d * 37}`, { free: true }); }); }],
  'Trade the wave': ['hand turns swap the wave', g => { wave4(g, 50, 'lrrl', 0.6).go('l', '93,72 78,88 52,88 37,74').go('l', '7,28 22,12 48,12 63,26'); }],
  'Slide': ['slide past the next person', g => { wave4(g, 50, 'lrrl', 0.6).go('l', '91,70 79,77 66,71').go('r', '37,70 25,77 11,71').go('l', '9,30 21,23 34,29').go('r', '63,30 75,23 89,29'); }, 'R', 'x'],
  'Walk forward on a diagonal': ['slant forward to a new wave', g => { wave4(g, 50, 'lrrl', 0.6).go('l', '16,31 28,15').go('r', '71,31 83,15').go('l', '84,69 72,85').go('r', '29,69 17,85'); }, 'R', 'x'],
  'Long wave in the middle': ['walk in to a line in the middle', (g, m) => { const [k] = pairOf(m), o = k === 'l' ? 'r' : 'l'; g.hands(50, 10, 50, 90).at(k, 4, 28, 0, 0.6).at(k, 96, 72, 180, 0.6).at(o, 94, 28, 180, 0.6, { faint: true }).at(o, 6, 72, 0, 0.6, { faint: true }); both2(g, [k, k], '21,28 34,28'); }],
  'Swing through': ['turn by the right, then the left', g => { wave4(g, 50, 'lrrl', 0.6).go('l', '93,72 79,88 63,74', { free: true }).go('l', '7,28 21,12 37,26', { free: true }); }],
  'Spin the top': ['turn, then the middle keeps turning', g => { g.hands(50, 38, 50, 62).at('l', 50, 36, 180, 0.6).at('l', 50, 64, 0, 0.6).at('r', 10, 50, -90, 0.6).at('r', 90, 50, 90, 0.6); both2(g, ['l', 'l'], ring(50, 50, 24, 45, -45)); both2(g, ['r', 'r'], ring(50, 50, 40, 205, 262)); }],
  'Circulate': ['everyone moves on one place', g => { g.at('r', 15, 15, 0, PIC.few).at('l', 85, 15, 90, PIC.few).at('r', 85, 85, 180, PIC.few).at('l', 15, 85, -90, PIC.few); both2(g, ['r', 'r'], '36,15 72,15'); both2(g, ['l', 'l'], '85,36 85,72'); }],
  'Walk and dodge': ['some walk across, some sidestep', g => { g.at('r', 15, 15, 0, PIC.few).at('l', 85, 15, 0, PIC.few).at('r', 85, 85, 180, PIC.few).at('l', 15, 85, 180, PIC.few); both2(g, ['r', 'r'], '36,15 72,15'); both2(g, ['l', 'l'], '85,30 85,72'); }],
  'Scoot back': ['half turn in the middle and back', g => { g.hands(38, 50, 62, 50).at('r', 36, 50, -90, 0.6).at('r', 64, 50, 90, 0.6).at('l', 89, 14, 90, 0.6).at('l', 11, 86, -90, 0.6); both2(g, ['r', 'r'], ring(50, 50, 28, 215, 322)); both2(g, ['l', 'l'], '89,34 89,76'); }],
};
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

