// ---------- Words and marks over a picture of the dance ----------
// The same over the flat floor and the 3D view: tags beside dancers, saved dancers' names, what the puzzled ones say, and the slap of a high five.
//   g: what to draw on; place: { s, at(p) } (how many pixels a metre is, and where a place in the hall is on the picture: [x, y]); colors: the page's.
// Puzzled dancers (Contra.compile's c.puzzled) get a speech bubble: "?" when the simulator can't read the figure
// and they stand there, or when they end a time through in the wrong place; "oof!" when two bump. Each pops up
// (a little after the others, so a crowd doesn't all pop at once), bobs, and fades.
const PUZZLED_SAY = { unread: ['?', '??', '?', 'huh?', '?!', '?'], lost: ['?', 'um…?', '??', 'wait, what?', '?'], bump: ['oof!', 'oops!', 'sorry!', 'oof!'] };
class Lettering {
  constructor(g, place, colors) { this.g = g; this.place = place; this.colors = colors; }

  // Small tags beside dancers ("1st", "2nd", "3rd": the followed couple's neighbors along the set).
  tags(c, t, tags) {
    const { g, place: v } = this;
    g.font = '700 11px "Instrument Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const tg of tags) {
      const p = Contra.poseAt(c, tg.id, t); if (!p || !isFinite(p.x)) continue;
      const [px, py] = v.at(p), x = px + (v.s > 90 ? 0.25 : 0.32) * v.s, y = py - (v.s > 90 ? 0.27 : 0.32) * v.s - tg.row * 15, w = g.measureText(tg.text).width + 10;
      g.fillStyle = tg.color; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 8, w, 16, 8) : g.rect(x - w / 2, y - 8, w, 16); g.fill();
      g.fillStyle = '#fff'; g.fillText(tg.text, x, y + 0.5);
    }
    g.textBaseline = 'alphabetic';
  }
  // A name on the picture, or just its star or heart; `y` is its foot. (`mine`: whether names are on, and the ids of You and your Partner.)
  name(x, y, size, k, mine = {}) {
    const mark = k.id === mine.primary ? '★' : k.id === mine.partner ? '♥' : '', text = [mark, mine.names ? k.name : ''].filter(Boolean).join(' '); if (!text) return;
    const { g, colors } = this;
    g.save(); g.font = `600 ${size}px "Instrument Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + size * 0.7, h = size * 1.35; g.fillStyle = colors.panel; g.strokeStyle = colors.muted; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h / 2); g.fill(); g.stroke(); g.fillStyle = colors.ink; g.fillText(text, x, y - h / 2 + 0.5); g.restore();
  }
  // (`rad`: how big a dancer is on the picture.)
  puzzled(c, t, rad, focus) {
    if (!c.puzzled || !c.puzzled.length) return;
    const { g, place: v, colors } = this;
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
      const w = Math.max(fs * 1.3, g.measureText(text).width + fs * 0.8), h = fs * 1.5, ink = q.why === 'bump' ? colors.warn : colors.ink;
      g.save();
      g.globalAlpha = Math.max(0, fade) * (focus && d.couple !== focus ? 0.35 : 1);
      // Anchored just above and right of the dancer; the bubble's tail points down at them.
      const [px, py] = v.at(p); g.translate(px + rad * 0.5, py - rad * 1.1 + bob); g.rotate(tilt); g.scale(scale, scale);
      const bx = -fs * 0.5, by = -h - fs * 0.45;
      g.beginPath();
      g.moveTo(bx + h / 2, by); g.lineTo(bx + w - h / 2, by); g.arc(bx + w - h / 2, by + h / 2, h / 2, -Math.PI / 2, Math.PI / 2);
      g.lineTo(bx + fs * 1.1, by + h); g.lineTo(-fs * 0.35, 0); g.lineTo(bx + fs * 0.55, by + h);   // the tail
      g.lineTo(bx + h / 2, by + h); g.arc(bx + h / 2, by + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5);
      g.closePath();
      g.fillStyle = colors.panel; g.fill(); g.strokeStyle = ink; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = ink; g.fillText(text, bx + w / 2, by + h / 2 + 1);
      g.restore();
    }
    g.textBaseline = 'alphabetic';
  }
  // The slap of a high five: little rays that burst out from where the two hands meet (`w`: 1 as they touch).
  slap(x, y, w, s) {
    const { g, colors } = this;
    const k = Math.max(0, (w - 0.8) / 0.2), r = Math.max(4, 0.09 * s);
    g.strokeStyle = colors.warn; g.lineWidth = Math.max(1.5, 0.03 * s);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.4, c = Math.cos(a), n = Math.sin(a); g.beginPath(); g.moveTo(x + c * r * 0.9, y + n * r * 0.9); g.lineTo(x + c * r * (0.9 + 1.1 * k), y + n * r * (0.9 + 1.1 * k)); g.stroke(); }
  }
}
