// ---------- The Kalmar Nyckel's guns, with the music (what they sound like, and when they fire: src/scene/ship/guns.js) ----------
// The music calls this for each beat it plays, so the guns are in time with the band, and quiet when the music is off. Two forward, and two aft on the next beat.
const GUNS = { loud: 0.6 };
function saluteAt(beat, when, bps) {
  if (!music.ctx) return; if (GUNS.ac !== music.ctx) { GUNS.ac = music.ctx; GUNS.made = []; }
  if (GUNS.made.length < 2) { const s = gunSound(24000, [1, 0.88][GUNS.made.length]), b = music.ctx.createBuffer(1, s.length, 24000); b.getChannelData(0).set(s); GUNS.made.push(b); }   // (one a beat, ahead of time: it takes a moment)
  if (progressBeats(floorDance.danced).some(m => Math.abs(Math.round(m) - beat) < 0.01)) GUNS.made.forEach((b, i) => { const s = music.ctx.createBufferSource(), g = music.ctx.createGain(); s.buffer = b; g.gain.value = GUNS.loud; s.connect(g); g.connect(music.out); s.start(when + i / bps); });
}
