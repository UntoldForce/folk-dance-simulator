// ---------- Her guns (December 2026, Ryan): "have the guns fire every time people progress in the dance" ----------
// When a dance progresses, in beats from its start. A contra: where its couples change neighbors, partway through or at the end of each time. Anything else: at the
// end of each time through that leaves people in new places, so a square whose dancers go home has none.
const PROGRESS = new WeakMap();
function progressBeats(c) {
  let out = PROGRESS.get(c); if (out) return out; PROGRESS.set(c, out = []); if (!c.perPass || !c.passes.length) return out; const n = c.calls.length / c.passes.length, contra = c.kind === 'longways' || c.kind === 'becket';
  c.passes.forEach((_, p) => { const end = Math.min(c.total, (p + 1) * c.perPass); if (contra) { if (!c.stand) for (const k of c.changeAfter) if (c.calls[p * n + k]) out.push(c.calls[p * n + k].t1); if (c.stand || c.changeAtEnd) out.push(end); return; }
    const gone = c.dancers.filter(d => { const a = Contra.poseAt(c, d.id, p * c.perPass), b = Contra.poseAt(c, d.id, end); return Math.hypot(a.x - b.x, a.y - b.y) > 0.9; }); if (gone.length > c.dancers.length / 4) out.push(end); });
  return out;
}
// The sound of a gun out at sea: a crack, a low thump that falls, a rumble, and a little of it back off the shore. Made here from noise: no recording.
function gunSound(rate, low = 1) {
  const n = Math.floor(rate * 2.4), v = new Float32Array(n); let seed = 11, a = 0, b = 0, r = 0, turn = 0, most = 0; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  for (let i = 0; i < n; i++) { const t = i / rate, w = noise(), cut = 1 - Math.exp(-2 * Math.PI * (210 + 2700 * Math.exp(-t * 16)) / rate), deep = 1 - Math.exp(-2 * Math.PI * 95 / rate); a += cut * (w - a); b += cut * (a - b); r += deep * (w - r); turn += 2 * Math.PI * low * (36 + 74 * Math.exp(-t * 15)) / rate;
    const start = Math.min(1, t / 0.002); v[i] = start * (0.5 * w * Math.exp(-t * 95) + 3.4 * b * Math.exp(-t * 5.2) + 0.8 * Math.sin(turn) * Math.exp(-t * 5.2) + 2.4 * r * Math.exp(-t * 2.1) * Math.min(1, t * 14)); }
  for (const [late, much] of [[0.43, 0.2], [0.71, 0.1]]) { const d = Math.floor(late * rate); let s = 0; for (let i = n - 1; i >= d; i--) { s += 0.14 * (v[i - d] - s); v[i] += much * s; } }
  for (let i = 0; i < n; i++) { v[i] = Math.tanh(1.9 * v[i]); v[i] *= Math.min(1, (n - i) / (0.4 * rate)); most = Math.max(most, Math.abs(v[i])); } for (let i = 0; i < n; i++) v[i] /= most; return v;
}
// The music calls this for each beat it plays, so the guns are in time with the band, and quiet when the music is off. Two forward, and two aft on the next beat.
const GUNS = { loud: 0.6 };
function saluteAt(beat, when, bps) {
  if (!music.ctx) return; if (GUNS.ac !== music.ctx) { GUNS.ac = music.ctx; GUNS.made = []; }
  if (GUNS.made.length < 2) { const s = gunSound(24000, [1, 0.88][GUNS.made.length]), b = music.ctx.createBuffer(1, s.length, 24000); b.getChannelData(0).set(s); GUNS.made.push(b); }   // (one a beat, ahead of time: it takes a moment)
  if (progressBeats(state.c).some(m => Math.abs(Math.round(m) - beat) < 0.01)) GUNS.made.forEach((b, i) => { const s = music.ctx.createBufferSource(), g = music.ctx.createGain(); s.buffer = b; g.gain.value = GUNS.loud; s.connect(g); g.connect(music.out); s.start(when + i / bps); });
}
