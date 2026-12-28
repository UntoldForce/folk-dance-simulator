// ---------- The band: the sounds of the music editor's instruments ----------
// Every sound is made here, from sums; there are no recordings to fetch. Three ways of making one:
//   plucked: a burst of noise going round a string (Karplus and Strong's way), worked out once for every three notes;
//   struck: the overtones of a string or a bar, each fading in its own time, worked out the same way; and the drums;
//   blown and bowed: a steady wave through a filter that opens as the note is played, with a little breath and vibrato.
// `gain` evens the instruments out (measured: tools/band-check.js). `body` is what the instrument's box or bell adds:
// [Hz, dB, how narrow]. A desk is the band in a room; a channel is one player at it, with a volume and a place left to right.
const Band = (() => {
  const saw = (n, tilt = 1) => Array.from({ length: n }, (_, i) => 1 / Math.pow(i + 1, tilt));
  const VOICE = {
    fiddle: { wave: saw(24, 1), in: 0.045, out: 0.09, open: [3, 1400], bite: 0.5, vib: [5.6, 13, 0.22], breath: 0.012, body: [[290, 4, 2], [480, 5, 3], [1150, 3, 2], [2900, 5, 1.4]], gain: 0.31 },
    cello: { wave: saw(24, 1.05), in: 0.06, out: 0.12, open: [4, 700], bite: 0.4, vib: [5.2, 12, 0.25], breath: 0.01, body: [[180, 4, 2], [400, 4, 3], [900, 3, 2]], gain: 0.46 },
    strings: { wave: saw(20, 1.1), many: [-9, 0, 8], in: 0.11, out: 0.26, open: [4, 900], bite: 0.2, vib: [5, 7, 0.1], body: [[450, 3, 2], [2400, 2, 1]], gain: 0.4 },
    flute: { wave: [1, 0.32, 0.1, 0.05, 0.02], in: 0.05, out: 0.08, open: [8, 1500], bite: 0, vib: [5, 10, 0.25], breath: 0.05, gain: 0.36 },
    whistle: { wave: [1, 0.12, 0.16, 0.03, 0.02], in: 0.02, out: 0.05, open: [8, 3000], bite: 0, vib: [5.5, 7, 0.3], breath: 0.045, gain: 0.26 },
    clarinet: { wave: [1, 0.03, 0.6, 0.04, 0.35, 0.05, 0.2, 0.06, 0.12, 0.05, 0.07, 0.04, 0.04], in: 0.035, out: 0.07, open: [7, 1100], bite: 0.15, vib: [5, 3, 0.4], breath: 0.012, gain: 0.39 },
    oboe: { wave: [0.55, 0.8, 1, 0.85, 0.5, 0.35, 0.25, 0.2, 0.12, 0.1, 0.06, 0.04], in: 0.035, out: 0.06, open: [9, 2000], bite: 0.1, vib: [5.5, 9, 0.3], body: [[1100, 4, 2], [2800, 3, 2]], gain: 0.38 },
    pipes: { wave: [0.7, 0.9, 1, 0.8, 0.75, 0.5, 0.45, 0.35, 0.3, 0.2, 0.15, 0.12, 0.1], many: [-3, 3], in: 0.012, out: 0.03, open: [12, 3500], bite: 0, body: [[1000, 4, 2], [2200, 4, 2]], gain: 0.4 },
    trumpet: { wave: saw(22, 0.75), in: 0.03, out: 0.07, open: [2.4, 700], bite: 1.6, vib: [5.2, 8, 0.4], body: [[1200, 4, 1.4], [2500, 3, 1.5]], gain: 0.5 },
    trombone: { wave: saw(22, 0.8), in: 0.045, out: 0.09, open: [2.4, 400], bite: 1.5, vib: [4.8, 6, 0.5], body: [[520, 4, 1.5], [1500, 2, 1.5]], gain: 0.65 },
    horn: { wave: saw(14, 1.15), in: 0.06, out: 0.13, open: [2.2, 300], bite: 0.8, vib: [4.8, 3, 0.5], body: [[450, 4, 1.5]], gain: 0.45 },
    tuba: { wave: saw(14, 1.1), in: 0.05, out: 0.09, open: [2.4, 180], bite: 0.8, body: [[230, 4, 1.5]], gain: 0.8 },
    sax: { wave: [1, 0.85, 0.7, 0.62, 0.4, 0.36, 0.3, 0.22, 0.2, 0.14, 0.1, 0.08, 0.06, 0.05], in: 0.03, out: 0.08, open: [4, 900], bite: 0.7, vib: [5, 12, 0.3], breath: 0.03, body: [[650, 4, 2], [1500, 3, 2]], gain: 0.45 },
    brass: { wave: saw(20, 0.85), many: [-7, 0, 6], in: 0.035, out: 0.12, open: [2.4, 600], bite: 1.5, body: [[900, 3, 1.2], [2200, 2, 1.5]], gain: 0.5 },
    accordion: { wave: [1, 0.8, 0.75, 0.5, 0.55, 0.35, 0.35, 0.25, 0.22, 0.16, 0.12, 0.1], many: [-7, 6], in: 0.03, out: 0.07, open: [6, 1500], bite: 0.2, body: [[700, 3, 1.5], [1800, 3, 1.5]], gain: 0.44 },
    organ: { wave: [1, 0.8, 0.45, 0.5, 0.06, 0.25, 0.03, 0.3, 0, 0.06, 0, 0.1], many: [-2, 2], in: 0.02, out: 0.12, open: [14, 3000], bite: 0, gain: 0.42 },
    choir: { wave: saw(20, 1.2), many: [-11, 0, 10], in: 0.13, out: 0.3, open: [6, 900], bite: 0.1, vib: [5, 10, 0.15], breath: 0.012, body: [[620, 9, 3], [1080, 8, 4], [2700, 4, 4]], gain: 0.3 },
    lead: { wave: [1, 0, 0.33, 0, 0.2, 0, 0.14, 0, 0.11, 0, 0.09], many: [-5, 5], in: 0.008, out: 0.08, open: [4, 1200], bite: 1, vib: [5.5, 7, 0.35], gain: 0.28 },
    pad: { wave: saw(16, 1), many: [-10, 0, 9], in: 0.3, out: 0.55, open: [2.5, 500], bite: 0.3, gain: 0.5 },
    guitar: { pluck: { bright: 0.55, ring: 3.2, at: 0.17 }, out: 0.12, body: [[110, 4, 2], [220, 3, 2], [2500, 2, 1]], gain: 1.1 },
    mandolin: { pluck: { bright: 0.8, ring: 1.5, at: 0.12, pair: 6 }, out: 0.08, body: [[420, 4, 2], [1600, 3, 1.5]], gain: 1.7 },
    banjo: { pluck: { bright: 0.92, ring: 0.9, at: 0.09 }, out: 0.07, body: [[380, 3, 2], [900, 6, 1.5], [2600, 4, 1.5]], gain: 1.25 },
    harp: { pluck: { bright: 0.35, ring: 4, at: 0.35 }, out: 0.5, body: [[250, 2, 1]], gain: 1.1 },
    harpsichord: { pluck: { bright: 0.97, ring: 2.6, at: 0.07, pair: 2 }, out: 0.06, body: [[1800, 3, 1]], gain: 1.2 },
    bass: { pluck: { bright: 0.22, ring: 1.7, at: 0.25 }, out: 0.09, body: [[90, 4, 1.5], [190, 3, 2], [750, 3, 1.5]], gain: 1.35 },
    ebass: { pluck: { bright: 0.4, ring: 3, at: 0.2 }, out: 0.07, body: [[90, 3, 1], [800, 2, 1.5]], gain: 1.25 },
    piano: { struck: 'piano', out: 0.16, body: [[180, 2, 1]], gain: 1.05 },
    bells: { struck: 'bells', out: 0.7, gain: 0.5 },
    drums: { gain: 1 },
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const dice = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 2147483648 - 1;   // (the same noise every time)
  // A buffer with its loudest moment at 1 and no click at either end.
  function finish(x, sr) {
    let top = 1e-9; for (const v of x) top = Math.max(top, Math.abs(v));
    const n = Math.min(x.length, Math.round(sr * 0.03)); for (let i = 0; i < x.length; i++) x[i] /= top; for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n;
    return x;
  }
  function pluck(f, sr, { bright, ring, at, pair }) {
    const secs = Math.min(4, ring * Math.min(1.6, Math.pow(220 / f, 0.35)) * 1.1), out = new Float32Array(Math.round(sr * secs));
    for (const cents of pair ? [-pair / 2, pair / 2] : [0]) {
      const F = f * Math.pow(2, cents / 1200), damp = 0.5 - 0.42 * bright * Math.min(1, 0.55 + f / 900), w = 2 * Math.PI * F / sr;
      // (The string's length in samples, less what the softening filter adds; the part of a sample left over is an all-pass.)
      const soft = Math.atan2(damp * Math.sin(w), 1 - damp + damp * Math.cos(w)) / w, whole = sr / F - soft, N = Math.floor(whole - 0.3), frac = whole - N, ap = (1 - frac) / (1 + frac);
      const loss = Math.hypot(1 - damp + damp * Math.cos(w), damp * Math.sin(w)), keep = Math.min(0.99995, Math.pow(0.001, 1 / (F * secs)) / loss);
      const line = new Float32Array(N), r = dice(77 + Math.round(f)), smooth = 0.25 + 0.75 * bright; let low = 0, mean = 0;
      for (let i = 0; i < N; i++) { low += smooth * (r() - low); line[i] = low; }
      const pick = Math.max(1, Math.round(N * at)), src = line.slice(); for (let i = 0; i < N; i++) { line[i] = src[i] - src[(i + N - pick) % N]; mean += line[i] / N; }
      for (let i = 0; i < N; i++) line[i] -= mean;
      let p = 0, last = 0, xin = 0, yout = 0;
      for (let i = 0; i < out.length; i++) {
        const x = line[p]; out[i] += x;
        const y = keep * ((1 - damp) * x + damp * last); last = x;
        yout = ap * y + xin - ap * yout; xin = y; line[p] = yout; if (++p === N) p = 0;
      }
    }
    return finish(out, sr);
  }
  // Overtones, each [times the note, how loud, how long it takes to fade], added up.
  function ringing(list, secs, sr, knock) {
    const out = new Float32Array(Math.round(sr * secs));
    for (const [f, a, fade] of list) {
      if (f > sr * 0.45) continue;
      const w = 2 * Math.PI * f / sr, k = Math.exp(-6.9 / (fade * sr)), c = 2 * k * Math.cos(w), kk = k * k; let y1 = 0, y2 = -a * Math.sin(w) / k;
      for (let i = 0; i < out.length; i++) { const y = c * y1 - kk * y2; out[i] += y1; y2 = y1; y1 = y; }
    }
    if (knock) { const r = dice(5); let low = 0; for (let i = 0; i < sr * 0.03; i++) { low += 0.12 * (r() - low); out[i] += knock * low * Math.exp(-i / (sr * 0.006)); } }
    return finish(out, sr);
  }
  function struck(kind, f, sr) {
    if (kind === 'bells') return ringing([[f, 1, 2.6], [f * 2.756, 0.42, 1.1], [f * 5.404, 0.2, 0.45], [f * 8.933, 0.08, 0.2]], 2.6, sr);
    const list = [], long = 9 * Math.pow(110 / f, 0.55), B = 0.00025 * Math.pow(f / 220, 1.1) + 0.0001, n = Math.min(26, Math.floor(9000 / f));
    for (let k = 1; k <= Math.max(3, n); k++) {
      const g = f * k * Math.sqrt(1 + B * k * k), a = Math.pow(k, -0.9) * Math.exp(-g / 3200) * (0.35 + Math.abs(Math.sin(Math.PI * k / 8))), fade = Math.max(0.25, long / (1 + 0.22 * k));
      list.push([g, a * 0.6, fade * 0.35], [g * 1.0004, a * 0.4, fade]);
    }
    return ringing(list, Math.min(4, long * 0.8), sr, 0.5);
  }
  // The drums. `hum`: [Hz at the hit, Hz after, how fast it falls, how long, how loud]; `hiss`: [how loud, how long, the lowest
  // Hz, the highest]; `metal`: how much of the clang six out-of-tune waves make; `hits`: when it's struck again (a clap, a rattle).
  const DRUM = {
    36: { hum: [130, 46, 0.035, 0.42, 1], hiss: [0.25, 0.012, 800, 5000], gain: 1 }, 35: { hum: [100, 40, 0.05, 0.55, 1], hiss: [0.1, 0.012, 500, 3000], gain: 1 },
    38: { hum: [240, 175, 0.02, 0.14, 0.7], hiss: [0.9, 0.2, 900, 9000], gain: 0.8 }, 40: { hum: [280, 210, 0.02, 0.11, 0.7], hiss: [0.9, 0.16, 1500, 11000], gain: 0.8 },
    37: { hum: [900, 780, 0.01, 0.035, 1], hiss: [0.5, 0.02, 1500, 7000], gain: 0.5 }, 39: { hiss: [1, 0.16, 800, 4500], hits: [0, 0.011, 0.023], gain: 0.6 },
    42: { hiss: [0.6, 0.045, 7000, 16000], metal: 0.5, gain: 0.35 }, 44: { hiss: [0.5, 0.06, 5000, 14000], metal: 0.4, gain: 0.35 }, 46: { hiss: [0.6, 0.4, 6500, 16000], metal: 0.5, gain: 0.35 },
    49: { hiss: [1, 1.5, 3500, 15000], metal: 0.35, gain: 0.45 }, 57: { hiss: [1, 1.3, 4500, 16000], metal: 0.35, gain: 0.45 }, 52: { hiss: [1, 1.1, 2500, 14000], metal: 0.6, gain: 0.4 }, 55: { hiss: [1, 0.6, 5000, 16000], metal: 0.3, gain: 0.4 },
    51: { hiss: [0.35, 1, 6000, 15000], metal: 0.6, ping: [3150, 0.35], gain: 0.35 }, 59: { hiss: [0.35, 0.9, 6000, 15000], metal: 0.6, ping: [3600, 0.35], gain: 0.35 }, 53: { hiss: [0.1, 0.5, 6000, 15000], metal: 0.4, ping: [2600, 0.8], gain: 0.35 },
    54: { hiss: [0.7, 0.13, 6000, 15000], metal: 0.6, hits: [0, 0.02], gain: 0.4 }, 70: { hiss: [1, 0.055, 4500, 12000], slow: 0.012, gain: 0.3 }, 69: { hiss: [1, 0.09, 4000, 12000], slow: 0.01, gain: 0.3 },
    56: { ping: [562, 1], ping2: 845, fade: 0.2, gain: 0.45 }, 67: { ping: [1180, 1], ping2: 2300, fade: 0.25, gain: 0.4 }, 68: { ping: [880, 1], ping2: 1720, fade: 0.25, gain: 0.4 },
    76: { hum: [1000, 960, 0.01, 0.07, 1], gain: 0.55 }, 77: { hum: [760, 730, 0.01, 0.08, 1], gain: 0.55 }, 75: { hum: [2450, 2420, 0.01, 0.06, 1], gain: 0.45 }, 80: { ping: [4200, 1], ping2: 6100, fade: 0.07, gain: 0.3 }, 81: { ping: [4200, 1], ping2: 6100, fade: 1.2, gain: 0.3 },
    50: { hum: [270, 195, 0.05, 0.32, 1], hiss: [0.2, 0.02, 500, 5000], gain: 0.8 }, 48: { hum: [235, 168, 0.05, 0.36, 1], hiss: [0.2, 0.02, 500, 5000], gain: 0.8 }, 47: { hum: [205, 145, 0.05, 0.4, 1], hiss: [0.2, 0.02, 500, 5000], gain: 0.85 }, 45: { hum: [170, 118, 0.055, 0.45, 1], hiss: [0.2, 0.02, 400, 4000], gain: 0.85 }, 43: { hum: [140, 96, 0.06, 0.5, 1], hiss: [0.2, 0.02, 400, 4000], gain: 0.9 }, 41: { hum: [115, 80, 0.06, 0.55, 1], hiss: [0.2, 0.02, 400, 4000], gain: 0.9 },
    60: { hum: [430, 400, 0.02, 0.14, 1], gain: 0.55 }, 61: { hum: [320, 295, 0.02, 0.18, 1], gain: 0.6 }, 62: { hum: [350, 330, 0.02, 0.06, 1], gain: 0.55 }, 63: { hum: [345, 315, 0.02, 0.24, 1], gain: 0.6 }, 64: { hum: [240, 215, 0.02, 0.28, 1], gain: 0.65 }, 65: { hum: [440, 400, 0.02, 0.25, 1], hiss: [0.3, 0.03, 1500, 9000], gain: 0.55 }, 66: { hum: [330, 300, 0.02, 0.3, 1], hiss: [0.3, 0.03, 1500, 9000], gain: 0.55 },
    71: { ping: [2300, 1], ping2: 2330, fade: 0.12, gain: 0.3 }, 72: { ping: [2300, 1], ping2: 2330, fade: 0.5, gain: 0.3 }, 58: { hiss: [1, 0.5, 1800, 5000], hits: [0, 0.04, 0.08, 0.12, 0.16, 0.2], gain: 0.35 }, 73: { hiss: [1, 0.02, 2000, 8000], hits: [0, 0.02, 0.04, 0.06], gain: 0.3 }, 74: { hiss: [1, 0.02, 2000, 8000], hits: [0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18, 0.21], gain: 0.3 },
    78: { hum: [420, 520, 0.05, 0.1, 1], gain: 0.4 }, 79: { hum: [360, 560, 0.09, 0.22, 1], gain: 0.4 },
  };
  function drum(m, sr) {
    const D = DRUM[m] || DRUM[37], H = D.hum, S = D.hiss, fade = D.fade || (D.ping ? 0.5 : 0), secs = Math.max(H ? H[3] * 1.5 : 0, S ? S[1] * 2.2 + (D.hits ? D.hits.at(-1) : 0) : 0, fade * 1.6, 0.05), out = new Float32Array(Math.round(sr * secs)), r = dice(900 + m);
    let turn = 0, lo = 0, lo2 = 0, hi = 0, hi2 = 0; const kl = S ? 1 - Math.exp(-2 * Math.PI * S[2] / sr) : 0, kh = S ? 1 - Math.exp(-2 * Math.PI * Math.min(S[3], sr * 0.45) / sr) : 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr; let y = 0;
      if (H) { turn += 2 * Math.PI * (H[1] + (H[0] - H[1]) * Math.exp(-t / H[2])) / sr; y += H[4] * Math.sin(turn) * Math.exp(-4.6 * t / H[3]) * Math.min(1, t / 0.001); }
      if (S) {
        let x = r(); if (D.metal) { let q = 0; for (const f of [2050, 3067, 3692, 5236, 5401, 8000]) q += (t * f) % 1 < 0.5 ? 1 : -1; x = x * (1 - D.metal) + q / 4 * D.metal; }
        hi += kh * (x - hi); hi2 += kh * (hi - hi2); lo += kl * (hi2 - lo); lo2 += kl * (hi2 - lo - lo2);
        let env = 0; for (const h of D.hits || [0]) if (t >= h) env = Math.exp(-4.6 * (t - h) / (h === (D.hits || [0]).at(-1) ? S[1] : 0.02));
        y += S[0] * (hi2 - lo - lo2) * env * (D.slow ? Math.min(1, t / D.slow) : 1);
      }
      if (D.ping) y += D.ping[1] * 0.5 * (Math.sin(2 * Math.PI * D.ping[0] * t) + 0.7 * Math.sin(2 * Math.PI * (D.ping2 || D.ping[0] * 1.48) * t)) * Math.exp(-4.6 * t / fade) * Math.min(1, t / 0.001);
      out[i] = y;
    }
    return finish(out, sr);
  }

  // What's been worked out already, for each sound card's speed.
  const made = new Map(), waves = new WeakMap();
  function sample(ac, inst, m) {
    const V = VOICE[inst], z = inst === 'drums' ? m : Math.round(m / 3) * 3, id = `${ac.sampleRate} ${inst} ${z}`;
    let b = made.get(id);
    if (!b) { const x = inst === 'drums' ? drum(m, ac.sampleRate) : V.pluck ? pluck(hz(z), ac.sampleRate, V.pluck) : struck(V.struck, hz(z), ac.sampleRate); b = ac.createBuffer(1, x.length, ac.sampleRate); b.copyToChannel(x, 0); made.set(id, b); }
    return [b, inst === 'drums' ? 1 : hz(m) / hz(z)];
  }
  const kit = ac => { let k = waves.get(ac); if (!k) { const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), x = n.getChannelData(0), r = dice(1); for (let i = 0; i < x.length; i++) x[i] = r(); waves.set(ac, k = { hiss: n, wave: {} }); } return k; };
  function wave(ac, inst) {
    const k = kit(ac); if (k.wave[inst]) return k.wave[inst];
    const a = VOICE[inst].wave, im = new Float32Array(a.length + 1); a.forEach((v, i) => { im[i + 1] = v; });
    return (k.wave[inst] = ac.createPeriodicWave(new Float32Array(a.length + 1), im));
  }

  // The room: everyone together, a little of the hall's echo, and a hand on the volume when it all gets loud at once.
  function desk(ac, dest, level = 0.8) {
    const input = ac.createGain(), all = ac.createGain(), echo = ac.createConvolver(), wet = ac.createGain(), hold = ac.createDynamicsCompressor(), n = Math.round(ac.sampleRate * 1.1), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const x = b.getChannelData(c), r = dice(31 + c); let low = 0; for (let i = 0; i < n; i++) { low += 0.35 * (r() - low); x[i] = low * Math.exp(-5.5 * i / n) * Math.min(1, i / (ac.sampleRate * 0.008)); } }
    echo.buffer = b; wet.gain.value = 0.2; all.gain.value = level; hold.threshold.value = -14; hold.knee.value = 14; hold.ratio.value = 5; hold.attack.value = 0.004; hold.release.value = 0.16;
    // (And a ceiling: nothing goes past what a speaker can do. Up to 0.7 it changes nothing.)
    const top = ac.createWaveShaper(); top.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = (i / 1024 - 1) * 2, a = Math.abs(x); return a < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); }); const half = ac.createGain(); half.gain.value = 0.5;
    input.connect(all); input.connect(echo); echo.connect(wet); wet.connect(all); all.connect(hold); hold.connect(half); half.connect(top); top.connect(dest);
    return { ac, in: input, level: all.gain, close() { for (const q of [input, all, echo, wet, hold, half, top]) q.disconnect(); } };
  }
  function channel(D, inst, vol = 80, pan = 0) {
    const ac = D.ac, V = VOICE[inst], input = ac.createGain(), vols = ac.createGain(), side = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); let at = input;
    for (const [f, db, q] of V.body || []) { const e = ac.createBiquadFilter(); e.type = 'peaking'; e.frequency.value = f; e.gain.value = db; e.Q.value = q; at.connect(e); at = e; }
    at.connect(vols); vols.connect(side); side.connect(D.in);
    const how = v => V.gain * Math.pow(v / 80, 1.6);
    vols.gain.value = how(vol); if (side.pan) side.pan.value = pan / 50;
    const ch = { ac, inst, in: input, live: new Set(), ring: null,
      set(v, p) { vols.gain.setTargetAtTime(how(v), ac.currentTime, 0.015); if (side.pan) side.pan.setTargetAtTime(p / 50, ac.currentTime, 0.015); },
      // Quiet now, whatever's still to come: what has begun fades in a moment.
      stop() { for (const n of [...ch.live]) n.stop(ac.currentTime); },
      close() { ch.stop(); setTimeout(() => { for (const q of [input, vols, side]) q.disconnect(); }, 400); } };
    return ch;
  }
  // One note: when it starts and how long it lasts in seconds, how hard (1–127). What comes back can stop it early.
  function note(ch, m, when, dur, vel = 90) {
    const { ac, inst } = ch, V = VOICE[inst], g = ac.createGain(), hard = vel / 127, loud = 0.12 + 0.88 * Math.pow(hard, 1.5), src = []; let tail = V.out, end;
    when = Math.max(when, ac.currentTime);
    g.connect(ch.in);
    if (V.wave) {
      const f = hz(m), F = ac.createBiquadFilter(), top = ac.sampleRate * 0.45, rest = Math.min(top, V.open[1] + f * V.open[0] * (0.55 + 0.6 * hard)), wide = Math.min(top, rest * (1 + V.bite * hard)), n = (V.many || [0]).length, rise = Math.min(V.in, dur * 0.5);
      F.type = 'lowpass'; F.Q.value = 0.5; F.frequency.setValueAtTime(Math.max(120, rest * (V.bite ? 0.5 : 1)), when); F.frequency.linearRampToValueAtTime(wide, when + rise * 1.3); F.frequency.setTargetAtTime(rest, when + rise * 1.3, 0.12);
      let lfo = null, deep = null;
      if (V.vib && dur > V.vib[2] + 0.12) { lfo = ac.createOscillator(); deep = ac.createGain(); lfo.frequency.value = V.vib[0]; deep.gain.setValueAtTime(0, when); deep.gain.setValueAtTime(0, when + V.vib[2] * 0.6); deep.gain.linearRampToValueAtTime(V.vib[1], when + V.vib[2] + 0.25); lfo.connect(deep); src.push(lfo); }
      for (const c of V.many || [0]) { const o = ac.createOscillator(); o.setPeriodicWave(wave(ac, inst)); o.frequency.value = f; o.detune.value = c; if (deep) deep.connect(o.detune); o.connect(F); src.push(o); }
      if (V.breath) { const b = ac.createBufferSource(), bg = ac.createGain(), bf = ac.createBiquadFilter(); b.buffer = kit(ac).hiss; b.loop = true; bf.type = 'bandpass'; bf.frequency.value = Math.min(top, f * 2.5); bf.Q.value = 0.8; bg.gain.setValueAtTime(V.breath * 5, when); bg.gain.setTargetAtTime(V.breath, when + rise, 0.04); b.connect(bf); bf.connect(bg); bg.connect(g); src.push(b); }
      F.connect(g);
      const L = loud * 0.5 / Math.sqrt(n);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(L, when + rise); g.gain.setTargetAtTime(L * 0.82, when + rise, 0.15);
      end = when + Math.max(dur - V.out * 0.35, rise); g.gain.setTargetAtTime(0, end, V.out / 3);
    } else {
      const [b, rate] = sample(ac, inst, m), s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; src.push(s);
      const drums = inst === 'drums'; let to = g;
      if (!drums) { const F = ac.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = Math.min(ac.sampleRate * 0.45, 700 + hz(m) * 3 + 9000 * hard * hard); F.connect(g); to = F; }   // (played softly, it's darker too)
      s.connect(to); g.gain.setValueAtTime(loud * (drums ? (DRUM[m] || DRUM[37]).gain : 0.7), when);
      if (drums) { tail = 0; end = when + b.duration; if ((m === 42 || m === 44) && ch.ring) ch.ring.stop(when); }   // (a closed hi-hat stops an open one)
      else { end = Math.min(when + dur, when + b.duration / rate); g.gain.setTargetAtTime(0, end, V.out / 3); }
    }
    const off = end + tail * 2 + 0.02; let left = src.length;
    const n = { from: when, stop(t) { t = Math.max(t, ac.currentTime); if (t >= off) return; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.012); for (const s of src) { try { s.stop(Math.max(t, when) + 0.09); } catch (e) { /* it had ended */ } } } };
    ch.live.add(n); if (inst === 'drums' && m === 46) ch.ring = n;
    for (const s of src) { s.onended = () => { if (!--left) { ch.live.delete(n); if (ch.ring === n) ch.ring = null; g.disconnect(); } }; s.start(when); s.stop(off); }
    return n;
  }
  // The sounds a song will want, worked out before it starts so it never stumbles: a few at a time, so the page keeps moving.
  async function ready(ac, song) {
    const want = new Map(); for (const t of song.tracks) if (!VOICE[t.inst].wave) for (const n of t.notes) want.set(t.inst + (t.inst === 'drums' ? n.m : Math.round(n.m / 3)), [t.inst, n.m]);
    let t0 = performance.now(); for (const [i, m] of want.values()) { sample(ac, i, m); if (performance.now() - t0 > 24) { await new Promise(ok => setTimeout(ok)); t0 = performance.now(); } }
  }
  return { VOICE, DRUM, desk, channel, note, ready, sample };
})();

