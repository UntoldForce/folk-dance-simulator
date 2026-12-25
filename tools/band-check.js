// Listens to the music editor's band for you: plays every instrument into a file in memory and measures it.
//   node tools/band-check.js            in tune? as loud as each other? does each note end?
//   node tools/band-check.js --gains    also prints the `gain` each instrument needs to be as loud as the rest
// `tests/music-browser.js` runs the same measurements (exported here).
async function listen(q) {
  return q.evaluate(async () => {
    const SR = 44100, out = [];
    const play = async (inst, notes, secs, opts = {}) => {
      const ac = new OfflineAudioContext(1, Math.round(SR * secs), SR), D = opts.desk ? Band.desk(ac, ac.destination) : { ac, in: ac.destination }, ch = Band.channel(D, inst, opts.vol || 80);
      for (const [m, at, dur, v] of notes) Band.note(ch, m, at, dur, v || 90);
      return (await ac.startRendering()).getChannelData(0);
    };
    const rms = (x, a, b) => { let s = 0; for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) s += x[i] * x[i]; return Math.sqrt(s / ((b - a) * SR)); };
    // Loudness as ears hear it, near enough: low notes count for less, and high ones for a little more.
    const heard = (x, a, b) => { let l1 = 0, s = 0, l2 = 0; const k = 1 - Math.exp(-2 * Math.PI * 180 / SR), n = Math.round((b - a) * SR); for (let i = 0; i < n; i++) { const v = x[Math.round(a * SR) + i]; l1 += k * (v - l1); const h = v - l1; l2 += 0.2 * (h - l2); const w = h + 0.6 * (h - l2); s += w * w; } return Math.sqrt(s / n); };
    // How far from the right pitch, in hundredths of a semitone: the wave laid over itself one turn later (and several).
    const cents = (x, a, b, f) => {
      const n = Math.round((b - a) * SR), i0 = Math.round(a * SR), turns = Math.max(1, Math.min(8, Math.floor(f * (b - a) / 4))), at = SR / f * turns, score = L => { let s = 0; const w = Math.floor(L), q = L - w; for (let i = 0; i < n - at * 1.05; i++) s += x[i0 + i] * (x[i0 + i + w] * (1 - q) + x[i0 + i + w + 1] * q); return s; };
      let best = -1e9, bl = at; for (let c = -60; c <= 60; c += 2) { const L = at * Math.pow(2, -c / 1200), s = score(L); if (s > best) { best = s; bl = c; } } return bl;
    };
    for (const [inst, I] of Object.entries(Score.INSTRUMENTS)) {
      if (inst === 'drums') continue;
      const mid = Math.round((I.lo + I.hi) / 2), row = { inst, off: [], loud: [], after: 0, peak: 0, bad: false };
      for (const m of [I.lo, mid - 7, mid, mid + 5, I.hi - 5]) {
        const f = 440 * Math.pow(2, (m - 69) / 12), x = await play(inst, [[m, 0.05, 0.8]], 2.6);
        row.bad = row.bad || x.some(v => !Number.isFinite(v)); row.peak = Math.max(row.peak, x.reduce((a, v) => Math.max(a, Math.abs(v)), 0));
        if (inst !== 'bells') row.off.push(cents(x, 0.35, 0.75, f)); row.loud.push(heard(x, 0.05, 0.75)); row.after = Math.max(row.after, rms(x, 2.3, 2.6) / rms(x, 0.05, 0.8));
      }
      out.push(row);
    }
    const drums = []; for (const m of Object.keys(Score.DRUMS)) { const x = await play('drums', [[+m, 0.02, 0.1]], 3); drums.push({ m: +m, peak: x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), loud: heard(x, 0.02, 0.12), bad: x.some(v => !Number.isFinite(v)), after: rms(x, 2.8, 3) }); }
    // Everybody at once, as hard as they can: the room keeps it from breaking up.
    const ac = new OfflineAudioContext(2, SR * 3, SR), D = Band.desk(ac, ac.destination); let k = 0;
    for (const inst of Object.keys(Score.INSTRUMENTS).slice(0, 16)) { const ch = Band.channel(D, inst, 100), I = Score.INSTRUMENTS[inst]; for (let b = 0; b < 4; b++) for (const j of [0, 4, 7]) Band.note(ch, Math.max(I.lo, Math.min(I.hi, 60 + j + (k % 3) * 12 - 12)), b * 0.5, 0.45, 127); k++; }
    const buf = (await ac.startRendering()), peak = Math.max(...[0, 1].map(c => buf.getChannelData(c).reduce((a, v) => Math.max(a, Math.abs(v)), 0)));
    return { rows: out, drums, peak };
  });
}
module.exports = listen;
if (require.main === module) (async () => {
  const { page } = await require('../tests/page.js')(), q = await page(), t0 = Date.now(), r = await listen(q), mean = a => a.reduce((x, y) => x + y, 0) / a.length, want = 0.05;
  const gains = await q.evaluate(() => Object.fromEntries(Object.entries(Band.VOICE).map(([k, v]) => [k, v.gain])));
  for (const x of r.rows) console.log(x.inst.padEnd(12), 'out of tune by', x.off.map(c => String(c).padStart(4)).join(''), ' loud', x.loud.map(v => (v * 1000).toFixed(0).padStart(4)).join(''), ' peak', x.peak.toFixed(2), ' after', x.after.toExponential(0), x.bad ? 'BROKEN' : '', process.argv.includes('--gains') ? 'gain ' + (gains[x.inst] * want / mean(x.loud)).toFixed(2) : '');
  console.log('drums', r.drums.map(d => `${d.m}:${d.peak.toFixed(2)}/${(d.loud * 1000).toFixed(0)}${d.bad ? '!!' : ''}`).join(' '), '\neverybody at once: peak', r.peak.toFixed(2), `(${Date.now() - t0} ms)`);
  process.exit(0);
})();
