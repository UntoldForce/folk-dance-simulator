// ---------- The renderer for the flat floor ----------
// Draws a scene (scene/flat-scene.js) on a canvas: `new Renderer2D(canvas).draw(scene)`. Renderer3D has the same method for its own scenes, so whoever shows the dance can swap one for the other.
// It's told everything it needs. Nothing is looked up on the page or in the settings here.
const MANY = 150;   // more dancers than this are drawn as small as they need to be to stay apart, and go without numbers and hats until there's room for them
const HANDS_FOUR_PAD = 0.4;   // how far a hands-four's outline stands off its dancers (m)
class Renderer2D {
  constructor(canvas) { this.canvas = canvas; }

  draw(scene) {
    const { c, t, q, size: { w, h, dpr }, colors, camera: v } = scene, cv = this.canvas, W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = this.g = cv.getContext('2d'), words = this.words = new Lettering(g, v, colors), focus = q.focus;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (q.full) this.setting(scene);
    this.trails(scene);
    // (With their feet showing, the body is drawn a little smaller, so the shoes show as they step.)
    const feet = q.feet && v.s > 22, many = c.dancers.length > MANY, rad = Math.max(many ? 2 : 5, (feet ? 0.168 : 0.19) * v.s);
    if (feet) for (const d of c.dancers) drawFeet(g, v, Contra.feetAt(c, d.id, t), d.role === 'lark', focus && d.couple !== focus ? 0.35 : 1, Contra.poseAt(c, d.id, t), Contra.swayAt(c, d.id, t), colors);
    g.globalAlpha = 1;
    this.dancers(scene, rad, feet);
    this.rings(scene, rad);
    this.hats(scene, rad);
    if (q.hands) this.hands(scene);
    this.names(scene, rad);
    if (q.puzzled) words.puzzled(c, t, rad, focus);
    if (q.tags) words.tags(c, t, q.tags);
  }

  // The whole floor: which way the band is, the temporary hands-fours, and who's out.
  setting({ colors, side, camera: v, fours, outs, c }) {
    const g = this.g;
    g.fillStyle = colors.muted; g.font = '600 11px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'center';
    // (Zoomed in, only while the top of the set is in view: otherwise it would sit on the dancers.)
    const bandY = v.Y(c.bounds.maxY + (v.w < 640 ? 0.85 : 1.3));
    if (!(v.closer && bandY < 34)) g.fillText(side ? '↑  HEAD OF THE HALL' : 'BAND  ↑  TOP OF THE HALL', v.w / 2, v.w < 640 ? Math.max(40, bandY) : Math.max(62, bandY));   // on a phone, just under the key
    if (side) { const x = Math.min(v.w - 12, v.X(c.bounds.maxX) + 40); g.save(); g.translate(x, v.h * 0.36); g.rotate(Math.PI / 2); g.fillText('↑  BAND', 0, 4); g.restore(); }
    // (Quiet, so it doesn't pull the eye from the dancers: no line, just a faint shade of the ink, a touch deeper on
    // every other four along a line so you can tell where one ends and the next begins. Settings can turn it off.)
    const ink = rgb(colors.ink).join(',');
    for (const four of fours) { roundedHull(g, four.points.map(v.at), HANDS_FOUR_PAD * v.s); g.fillStyle = `rgba(${ink},${(four.shade ? 0.045 : 0.028) * four.alpha})`; g.fill(); }
    g.fillStyle = colors.muted; g.font = '500 12px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'right';
    for (const o of outs) { g.globalAlpha = o.alpha; g.fillText(o.label, v.X(o.x), v.Y(o.y) + 4); }
    g.globalAlpha = 1;
  }

  // Where they've just been.
  trails({ c, t, q, colors, camera: v }) {
    const g = this.g, focus = q.focus;
    // Trails: thick and solid at the dancer, thinning and fading toward the oldest point.
    const span = q.trailFrom != null ? t - q.trailFrom : q.trail || 0;
    if (span > 0) {
      const step = span <= 4 ? 0.1 : 0.2, n = Math.ceil(span / step);
      const maxW = Math.max(c.dancers.length > MANY ? 0.8 : 2.5, (focus ? 0.08 : 0.06) * v.s), base = focus ? 0.75 : 0.5;
      g.lineCap = 'round';
      if (c.one && !focus && !q.trailOf) return this.trailsOfMany(c, t, { n, step, maxW, base, from: q.trailFrom, colors, v });
      for (const d of c.dancers) {
        if (focus && d.couple !== focus || q.trailOf && d.id !== q.trailOf) continue;
        const ink = rgb(d.role === 'lark' ? colors.lark : colors.robin), floor = rgb(colors.floor);
        let prev = null;
        for (let k = n; k >= 0; k--) {
          const tt = t - k * step;
          if (tt < 0 || (q.trailFrom != null && tt < q.trailFrom - 1e-9)) continue;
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
  }

  // The same for many lines, danced once: everybody's trail at the same age is one stroke.
  trailsOfMany(c, t, { n, step, maxW, base, from, colors, v }) {
    const g = this.g, floor = rgb(colors.floor);
    for (const role of ['lark', 'robin']) {
      const ink = rgb(colors[role]), who = c.one.dancers.filter(d => d.role === role); let was = null;
      for (let k = n; k >= 0; k--) {
        const tt = t - k * step; if (tt < 0 || from != null && tt < from - 1e-9) continue; const now = who.map(d => Contra.poseAt(c.one, d.id, tt));
        if (was) {
          const f = 1 - k / n; g.strokeStyle = `rgb(${ink.map((v, i) => Math.round(floor[i] + (v - floor[i]) * base * f)).join(',')})`; g.lineWidth = 0.5 + (maxW - 0.5) * f;
          g.beginPath(); for (const { dx } of c.copyMoves) now.forEach((p, i) => { g.moveTo(v.X(was[i].x + dx), v.Y(was[i].y)); g.lineTo(v.X(p.x + dx), v.Y(p.y)); }); g.stroke();
        }
        was = now;
      }
    }
  }

  // Each dancer: a square for a lark and a round one for a robin, a pointer for which way they face, and their number. (`feet`: with their feet showing, they sway over them.)
  dancers({ c, t, q, colors, camera: v }, rad, feet) {
    const g = this.g, focus = q.focus;
    for (const d of c.dancers) {
      const p = Contra.poseAt(c, d.id, t), give = feet ? Contra.swayAt(c, d.id, t) : null, x = v.X(p.x + (give ? give.x : 0)), y = v.Y(p.y + (give ? give.y : 0)), col = d.role === 'lark' ? colors.lark : colors.robin;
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
      if (q.trailOf === d.id) { g.strokeStyle = colors.ink; g.lineWidth = Math.max(2, rad * 0.09); g.stroke(); }
      if (focus === d.couple) { g.strokeStyle = colors.ink; g.lineWidth = 2; g.stroke(); }
      // The dancer's number, on the dancer. (Meghan, December 2026: on a laptop screen, or zoomed in the browser, the
      // dancers are small and the numbers used to vanish. They stay down to quite small dancers, at a readable size,
      // outlined in the dancer's colour where they spill past it.)
      if (rad >= (c.dancers.length > MANY ? 7 : 4.5)) {
        const size = Math.max(9, Math.round(rad * 0.95));
        g.font = `600 ${size}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (size > rad * 1.3) { g.strokeStyle = col; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(String(d.num), x, y + 0.5); }
        g.fillStyle = colors.panel; g.fillText(String(d.num), x, y + 0.5); g.textBaseline = 'alphabetic';
      }
    }
  }
  // Dancers people make: a ring in the colour of their hair (or their hat).
  rings({ c, t, q, camera: v }, rad) {
    if (rad < 4) return; const g = this.g;
    for (const d of c.dancers) { const k = folkAt(d); if (!k) continue; const p = Contra.poseAt(c, d.id, t), x = v.X(p.x), y = v.Y(p.y), z = k.look, col = !/^(none|bow|bloom|headband|sweatband|crown|tiara|cat|bunny|horns|antlers)$/.test(z.head) ? z.headC : z.hair === 'none' ? z.skin : z.hairC; g.globalAlpha = q.focus && d.couple !== q.focus ? 0.35 : 1;
      const r = rad * 0.8; g.lineWidth = Math.max(1.5, rad * 0.2); g.strokeStyle = col; g.beginPath(); if (d.role === 'lark') g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.32); else g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
  }
  hats({ c, t, q, colors, camera: v }, rad) {
    const g = this.g, focus = q.focus;
    if (!q.hats || q.hats === 'none' || rad < 3.5) return; const few = c.dancers.length <= MANY || rad > 9, dpr = g.getTransform().a, kept = this.kept && this.kept.rad === rad * dpr ? this.kept : (this.kept = { rad: rad * dpr });
    for (const d of c.dancers) {
      const p = Contra.poseAt(c, d.id, t), was = Contra.poseAt(c, d.id, Math.max(0, t - 0.4)), lag = Math.atan2(Math.sin(was.a - p.a), Math.cos(was.a - p.a));
      g.globalAlpha = focus && d.couple !== focus ? 0.35 : 1;
      const kind = q.hats === 'mixed' ? (((d.num >> 1) + (d.role === 'lark' ? 0 : 1)) % 2 ? 'santa' : 'elf') : q.hats, col = d.role === 'lark' ? colors.lark : colors.robin;
      if (few) { drawHat(g, v.X(p.x), v.Y(p.y), rad, p.a, Math.max(-1, Math.min(1, lag)), kind, col, d.num); continue; }
      // (Hundreds of small ones: each kind is drawn once, and then put on everybody's head.)
      const key = [kind, col, d.num % 12].join(), size = Math.ceil(rad * 6), hat = kept[key] || (kept[key] = (() => { const h = document.createElement('canvas'); h.width = h.height = Math.ceil(size * dpr); const k = h.getContext('2d'); k.scale(dpr, dpr); drawHat(k, size / 2, size / 2, rad, 0, 0, kind, col, d.num); return h; })());
      g.save(); g.translate(v.X(p.x), v.Y(p.y)); g.rotate(-p.a); g.drawImage(hat, -size / 2, -size / 2, size, size); g.restore();
    }
    g.globalAlpha = 1;
  }
  // Hands, drawn over the dancers so close holds show: an arm from the shoulder reaches out as a hold begins and
  // comes back as it ends; hands joined are marked with a small dark dot where they meet, and a hand resting on
  // someone (a swing, a courtesy turn) with an open ring. Free hands hang at the sides, hidden under the body.
  // A dashed red line shows hands that can't reach.
  hands({ c, t, q, colors, camera: v }) {
    const g = this.g, words = this.words, focus = q.focus;
    const H = Contra.handsAt(c, t, { fives: q.fives !== false }), armW = Math.max(c.dancers.length > MANY ? 0.7 : 1.5, 0.038 * v.s), edge = Math.min(2.5, armW * 1.7);
    g.lineCap = 'round';
    for (const d of c.dancers) {
      const dim = focus && d.couple !== focus ? 0.35 : 1, col = d.role === 'lark' ? colors.lark : colors.robin;
      for (const h of ['L', 'R']) {
        const k = H[d.id][h];
        if (!k.reach || k.reach < 0.05) continue;
        g.globalAlpha = dim;
        // A thin light edge keeps an arm visible where it crosses a dancer of the same colour.
        g.beginPath(); g.moveTo(v.X(k.sh.x), v.Y(k.sh.y)); if (k.elbow) { const m = q => (4 * k.elbow[q] - k.sh[q] - k[q]) / 2; g.quadraticCurveTo(v.X(m('x')), v.Y(m('y')), v.X(k.x), v.Y(k.y)); } else g.lineTo(v.X(k.x), v.Y(k.y));
        g.strokeStyle = colors.floor; g.lineWidth = armW + edge; g.stroke();
        g.strokeStyle = col; g.lineWidth = armW; g.stroke();
        if (!k.held) continue;
        if (k.five) { words.slap(v.X(k.x), v.Y(k.y), k.five, v.s); continue; }
        if (k.touch) { g.strokeStyle = colors.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(v.X(k.x), v.Y(k.y), armW * 0.7, 0, Math.PI * 2); g.stroke(); continue; }
        g.fillStyle = colors.ink; g.beginPath(); g.arc(v.X(k.x), v.Y(k.y), armW * 0.75, 0, Math.PI * 2); g.fill();
        if (k.stretch > 0.05 && k.to) {
          g.strokeStyle = colors.bad; g.lineWidth = 1.5; g.setLineDash([3, 3]);
          g.beginPath(); g.moveTo(v.X(k.x), v.Y(k.y)); g.lineTo(v.X(k.to.x), v.Y(k.to.y)); g.stroke(); g.setLineDash([]);
        }
      }
    }
    g.globalAlpha = 1;
  }
  // The names of dancers people make, if names are on, and a star or a heart for You and your Partner. (Last of all, over everybody's arms.)
  names({ c, t, q, camera: v }, rad) {
    const g = this.g, mine = q.mine || {}; if (rad < 4 || !mine.names && !mine.primary && !mine.partner) return;
    for (const d of c.dancers) { const k = folkAt(d); if (!k) continue; const p = Contra.poseAt(c, d.id, t); g.globalAlpha = q.focus && d.couple !== q.focus ? 0.35 : 1; this.words.name(v.X(p.x), v.Y(p.y) - rad * 1.12, Math.max(10, Math.min(15, rad * 0.8)), k, mine); }
    g.globalAlpha = 1;
  }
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
