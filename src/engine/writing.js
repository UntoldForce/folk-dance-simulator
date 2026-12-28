  // ---------- Writing a dance back out (The Caller's Box layout) ----------
  const WHO_TEXT = { partners: 'Partner', neighbors: 'Neighbor', shadows: 'Shadow', larks: 'Larks', robins: 'Robins', ones: 'Ones', twos: 'Twos', corners: 'Corner', firstCorners: 'First corners', secondCorners: 'Second corners', fours: 'Fours', opposites: 'Opposites', heads: 'Heads', sides: 'Sides' };
  function turnsText(n) {
    const whole = Math.floor(n + 1e-9), frac = Math.round((n - whole) * 4);
    const f = ['', '1/4', '1/2', '3/4'][frac];
    return whole && f ? `${whole} & ${f}` : f || String(whole);
  }
  // The line for a figure, from its settings; used when the editor creates or changes a figure.
  function callText(k) {
    const who = WHO_TEXT[k.who] ? WHO_TEXT[k.who] + ' ' : '', side = h => (h === 'L' ? 'left' : h === 'handy' ? 'handy hand' : 'right');
    switch (k.fig) {
      case 'longLines': return 'In long lines, go forward and back';
      case 'shortLines': return k.fb ? 'In short lines, go forward and back' : 'Form short lines';
      case 'allemande': return `${who}allemande ${side(k.hand)} ${turnsText(k.turns)}`;
      case 'balance': return `${who}balance${k.hand ? ` (${k.hand}H)` : ''}`;
      case 'pullBy': return `${who}pull by ${side(k.hand)}`;
      case 'boxTheGnat': return `${who}box the gnat`;
      case 'swing': return `${who}swing`;
      case 'circle': return `Circle ${k.dir === 'R' ? 'right' : 'left'} ${turnsText(k.turns)}`;
      case 'facingStar': { const n = Math.round(k.turns * 4); return `Facing star ${k.side === 'L' ? 'counterclockwise' : 'clockwise'} ${n} place${n === 1 ? '' : 's'}, ${k.who === 'robins' ? 'robins' : 'larks'} walk forward`; }
      default: return k.text || '';
    }
  }
  function serialize(d) {
    const out = [];
    if (d.title) out.push(d.title);
    if (d.author) out.push(`by ${d.author}`);
    if (out.length) out.push('');
    for (const [k, v] of d.metaLines) out.push(v ? `${k}:\t${v}` : `${k}:`);
    for (const part of d.parts) {
      out.push(part.name);
      for (const k of part.calls) {
        out.push(`(${k.beats}) ${k.text}`);
        // (A move's parts, indented under it; if the move's length was changed, its parts share the new length.)
        // (A named move's parts, a zipper's or a rang tang's, come from its name: the card keeps just the name.)
        const subs = k.named ? [] : k.subs || [], total = subs.reduce((n, q) => n + q.beats, 0);
        let left = k.beats;
        subs.forEach((q, i) => { const b = i === subs.length - 1 ? left : total ? Math.max(0.5, Math.round((q.beats * k.beats / total) * 2) / 2) : 0; left -= b; out.push(`\t(${b}) ${q.text}`); });
      }
      out.push('');
    }
    const made = madeOf(d); if (made.length) { out.push(''); for (const m of made) out.push('Move:\t' + packMove(m)); }
    return out.join('\n').trim() + '\n';
  }
