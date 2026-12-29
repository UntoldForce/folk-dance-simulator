// ---------- Shoes and hats, from straight above ----------
// Two shoes from above: round toes, a narrower waist, the heel. A foot in the air is a little bigger (nearer to you) and casts a
// shadow. One that's down is flat on the floor, more in the dancer's colour the more weight is on it, and shorter as its heel or its toes come up.
let shoePath = null;
function drawFeet(g, v, F, lark, dim, p, sw, colors) {
  shoePath = shoePath || new Path2D('M.15 0C.15 .05 .1 .056 .04 .052C0 .049 -.03 .036 -.07 .04C-.115 .042 -.125 .02 -.125 0C-.125 -.02 -.115 -.042 -.07 -.04C-.03 -.036 0 -.049 .04 -.052C.1 -.056 .15 -.05 .15 0Z');
  const col = lark ? colors.larkShoe : colors.robinShoe;
  // The legs, softly, from the hips to the heels, so a long step is somebody's step and not a stray shoe. (The body covers the rest.)
  if (p) { g.save(); g.globalAlpha = 0.4 * dim; g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 0.075 * v.s;
    for (const [k, m] of [['L', 1], ['R', -1]]) { const f = F[k]; g.beginPath(); g.moveTo(v.X(p.x + sw.x - m * 0.07 * Math.sin(p.a || 0)), v.Y(p.y + sw.y + m * 0.07 * Math.cos(p.a || 0))); g.lineTo(v.X(f.x - 0.07 * Math.cos(f.a)), v.Y(f.y - 0.07 * Math.sin(f.a))); g.stroke(); } g.restore(); }
  for (const k of ['L', 'R']) {
    const f = F[k], z = v.s * (1.08 + 0.14 * f.up), r = f.roll || 0, short = Math.cos(r), on = r > 0 ? 0.1 : -0.1, at = on * (1 - short) * z, x = v.X(f.x) + Math.cos(f.a) * at, y = v.Y(f.y) - Math.sin(f.a) * at;
    if (f.up > 0.04) { g.save(); g.globalAlpha = 0.28 * dim; g.translate(x + 0.035 * f.up * v.s, y + 0.05 * f.up * v.s); g.rotate(-f.a); g.scale(v.s * 1.08 * short, v.s * 1.08); g.fillStyle = '#000000'; g.fill(shoePath); g.restore(); }
    g.save(); g.globalAlpha = dim; g.translate(x, y); g.rotate(-f.a); g.scale(z * short, z); g.fillStyle = col; g.fill(shoePath);
    if (v.s > 45) { g.strokeStyle = colors.floor; g.lineWidth = 1.2 / z; g.stroke(shoePath); }
    g.globalAlpha = 0.6 * dim * Math.max(0, f.load - 0.5) * 2; g.fillStyle = lark ? colors.lark : colors.robin; g.fill(shoePath); g.restore();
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
