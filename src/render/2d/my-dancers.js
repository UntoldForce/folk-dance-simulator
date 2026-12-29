// ---------- Dancers people make, on the flat floor ----------
// On the flat floor: a ring in the colour of their hair (or their hat), and their name if names are on. You and your Partner have a star and a heart.
function folkMarks(g, v, c, t, o, rad) {
  if (!folks.all().length || rad < 4) return; for (const d of c.dancers) { const k = folks.of(d); if (!k) continue; const p = Contra.poseAt(c, d.id, t), x = v.X(p.x), y = v.Y(p.y), q = k.look, col = !/^(none|bow|bloom|headband|sweatband|crown|tiara|cat|bunny|horns|antlers)$/.test(q.head) ? q.headC : q.hair === 'none' ? q.skin : q.hairC; g.globalAlpha = o.focus && d.couple !== o.focus ? 0.35 : 1;
    const r = rad * 0.8; g.lineWidth = Math.max(1.5, rad * 0.2); g.strokeStyle = col; g.beginPath(); if (d.role === 'lark') g.roundRect(x - r, y - r, r * 2, r * 2, r * 0.32); else g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
}
function folkNames(g, v, c, t, o, rad) {   // (last of all, over everybody's arms)
  if (!folks.all().length || rad < 4) return; const names = folks.set().names, me = folks.primary(), them = folks.partner(); if (!names && !me && !them) return;
  for (const d of c.dancers) { const k = folks.of(d); if (!k || !(names || k === me || k === them)) continue; const p = Contra.poseAt(c, d.id, t); g.globalAlpha = o.focus && d.couple !== o.focus ? 0.35 : 1; folkTag(g, v.X(p.x), v.Y(p.y) - rad * 1.12, Math.max(10, Math.min(15, rad * 0.8)), k, names); } g.globalAlpha = 1;
}
// A name on the picture, or just its star or heart; `y` is its foot.
function folkTag(g, x, y, size, k, name) {
  const mark = k === folks.primary() ? '★' : k === folks.partner() ? '♥' : '', text = [mark, name ? k.name : ''].filter(Boolean).join(' '); if (!text) return;
  g.save(); g.font = `600 ${size}px "Instrument Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width + size * 0.7, h = size * 1.35; g.fillStyle = tokens.panel; g.strokeStyle = tokens.muted; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h / 2); g.fill(); g.stroke(); g.fillStyle = tokens.ink; g.fillText(text, x, y - h / 2 + 0.5); g.restore();
}

