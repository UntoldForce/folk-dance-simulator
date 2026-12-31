// ----- What a player in a band does -----
// Each takes the piece (`x`, from arrange) and the player's own settings (`o`), and gives notes: { t, d, m, v }, in beats.
const PLAYS = {
  // The tune itself, or one of a piece's own other parts.
  tune: x => x.tune.map(n => ({ t: n.at, d: n.len * 0.95, m: n.m, v: Number.isInteger(n.at) ? 100 : 84 })),
  part: (x, o) => (x.voices[o.part] || []).map(n => ({ t: n.at, d: n.len * (o.short || 0.96), m: n.m, v: Number.isInteger(n.at) ? 94 : 84 })),
  // Under the tune, moving with it: the nearest note of the chord that's a third or more below, on every half beat (in a jig, every beat).
  harmony: x => { const step = x.n === 3 ? 1 : 0.5, at = x.tune.filter(n => Math.abs(n.at / step - Math.round(n.at / step)) < 1e-6 && x.chord(n.at)); return at.map((n, i) => { const next = at[i + 1] ? at[i + 1].at : n.at + n.len, c = x.chord(n.at)[1].map(m => m % 12); let m = n.m - 3; while (!c.includes(m % 12)) m--; return { t: n.at, d: Math.min(next - n.at, 2) * 0.92, m, v: 76 }; }); },
  // A line of long notes that steps from chord to chord as little as it can, but always moves when the chord does.
  counter: (x, o) => { let was = o.near || 60; return x.changes(o.every || 2).map(({ at, len, c }) => { const all = []; for (const m of c[1]) for (let q = m % 12; q < 128; q += 12) if (Math.abs(q - (o.near || 60)) <= 9) all.push(q); const m = all.sort((a, b) => Math.abs(a - was) - Math.abs(b - was) || a - b)[at % 4 >= 2 && all.length > 1 ? 1 : 0]; was = m; return { t: at, d: len * 0.96, m, v: 78 }; }); },
  // The chords: after the beat (boom-chuck), held, picked one note at a time, or rolled like a banjo.
  chuck: (x, o) => x.each((b, c, k) => x.pulse(k) ? c[1].map(m => ({ t: b + (x.slow ? 0 : x.n === 3 ? 2 / 3 : 0.5), d: o.long || 0.25, m, v: x.slow && k ? 66 : 72 })) : []),
  held: (x, o) => x.changes(o.every || 2).flatMap(({ at, len, c }) => c[1].map(m => ({ t: at, d: len * 0.97, m, v: 66 }))),
  pick: x => x.each((b, c) => { const all = [c[0] + 12, ...c[1]], q = x.n === 3 ? 3 : 2, up = x.n === 3 ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 3]; return Array.from({ length: q }, (_, i) => ({ t: b + i / q, d: 1 / q * 1.6, m: all[up[((b % 2) * q + i) % up.length] % all.length], v: i ? 66 : 80 })); }),
  roll: x => x.each((b, c) => { const all = [...c[1], c[1][0] + 12], q = x.n === 3 ? 3 : 4, r = (x.n === 3 ? [[0, 2, 3], [1, 2, 3]] : [[0, 1, 3, 0], [1, 3, 0, 2]])[b % 2]; return r.map((i, j) => ({ t: b + j / q, d: 1 / q, m: all[i % all.length], v: j ? 72 : 90 })); }),
  // The bass: root and fifth, a line that walks from chord to chord, or long notes. A pulse on the electric bass is `pump`.
  boom: x => x.each((b, c, k) => { if (x.slow && k && !(x.bar === 4 && k === 2)) return []; const other = x.slow ? k === 2 : b % 2 === 1 && x.chord(b - 1) === c, m = c[0] + (other ? (c[0] >= 43 ? -5 : 7) : 0); return [{ t: b, d: x.slow ? 0.9 : 0.5, m, v: b % 2 ? 80 : 94 }]; }),
  walk: x => x.each((b, c) => { const next = x.chord(b + 1) || c, r = c[0], third = r + ((c[1].find(m => [3, 4].includes((m - r) % 12)) - r) % 12 || 4), to = next[0]; if (next === c) return (b % 2 ? [r + 7, third] : [r, third]).map((m, i) => ({ t: b + i / 2, d: 0.46, m, v: i ? 80 : 92 })); return [{ t: b, d: 0.46, m: b % 2 ? r + 7 : r, v: 92 }, { t: b + 0.5, d: 0.46, m: to > r + 1 ? to - 1 : to + 1, v: 80 }]; }),
  low: (x, o) => x.changes(o.every || 2).map(({ at, len, c }) => ({ t: at, d: len * 0.97, m: c[0], v: 78 })),
  pump: x => x.each((b, c) => (x.n === 3 ? [0, 2 / 3] : [0.5, 0.75]).map(q => ({ t: b + q, d: 0.22, m: c[0], v: q ? 84 : 96 }))),
  // The keynote and its fifth, all the way through, as on a bagpipe.
  drone: x => { const k = Score.KEYS[x.key] || { notes: [0], minor: false }, r = k.minor ? k.notes[5] : k.notes[0], out = []; for (let b = x.lead; b < x.total; b += 4) if (x.playing(b)) for (const m of [48 + r, 55 + r]) out.push({ t: b, d: Math.min(4, x.total - b), m, v: 60 }); return out; },
  // Drums: `beat` has a line for each drum, two beats of a dance tune or a bar of anything slower, X loud, x medium, o soft. `fill`
  // is what they play at the end of a strain, `crash` a cymbal at the start of the next, and `whole` one strain written out in full.
  drums: (x, o) => {
    const beat = x.n === 3 && o.jig ? o.jig : x.bar === 3 && o.waltz ? o.waltz : x.slow && o.slow ? o.slow : o.beat, span = x.slow ? x.bar : 2, out = [], V = { X: 108, x: 88, o: 58 };
    const lay = (rows, at) => { for (const [m, row] of Object.entries(rows)) [...row.replace(/ /g, '')].forEach((c, i, all) => { if (V[c]) out.push({ t: at + i * span / all.length, d: 0.12, m: +m, v: V[c] }); }); };
    for (const p of x.passes) { if (o.whole && o.whole[p.k]) { for (const [m, row] of Object.entries(o.whole[p.k])) [...row].forEach((c, i) => { if (V[c]) out.push({ t: p.start + i * p.beats / row.length, d: 0.12, m: +m, v: V[c] }); }); } else for (let b = p.start; b < p.start + p.beats; b += span) { const end = b + span >= p.start + p.beats; lay(end && o.fill && !(x.slow && !o.slow) ? { ...beat, ...(x.n === 3 ? o.fillJig || {} : x.bar === 3 ? {} : o.fill) } : beat, b); if (o.crash && b === p.start && p.i && !p.again) out.push({ t: b, d: 1, m: 49, v: 84 }); } }
    return out;
  },
};
// ----- The bands -----
// Each player: [instrument, what they do (PLAYS), settings]. Settings: vol, pan; oct, octaves up or down; soft, how hard they play (1 is as
// written); on, which times through the strains they play, so that a band can build: p.i is which (from 0) of p.n, p.k its letter,
// p.again the second time in a row; swell, [from, to], how loud from beginning to end; as, what it's called on the stage, where the
// sound is the nearest there is to it (a recorder is played by the flute; src/scene/band/).
const last = p => p.i >= p.n / 2, notFirst = p => p.i > 0;
// (Contra bands seldom have a drummer (Ryan): the piano, the guitar and the bass are the drums. Whoever wants one has 'drummer'.)
const CONTRA = [['fiddle', 'tune', { vol: 92, pan: -12 }], ['accordion', 'tune', { vol: 60, pan: 22, on: notFirst, soft: 0.85 }], ['mandolin', 'harmony', { vol: 56, pan: 34, on: last }], ['piano', 'chuck', { vol: 60, pan: -24 }], ['guitar', 'chuck', { vol: 50, pan: 14, long: 0.3 }], ['bass', 'boom', { vol: 66 }]];
const BANDS = {
  duo: { name: 'Just a fiddle and a piano', kind: 'dance', players: [['fiddle', 'tune', { vol: 92, pan: -8 }], ['piano', 'chuck', { vol: 60, pan: 10, soft: 0.86 }], ['piano', 'boom', { vol: 66, pan: 10 }]] },
  pair: { name: 'Just a fiddle and a guitar', kind: 'dance', players: [['fiddle', 'tune', { vol: 92, pan: -8 }], ['guitar', 'chuck', { vol: 60, pan: 10, long: 0.35 }], ['guitar', 'boom', { vol: 56, pan: 10, oct: 1 }]] },
  small: { name: 'Fiddle, piano and bass', kind: 'dance', players: [['fiddle', 'tune', { vol: 90 }], ['piano', 'chuck', { vol: 62, pan: -14, soft: 0.86 }], ['bass', 'boom', { vol: 64 }]] },
  trio: { name: 'Fiddle, banjo and guitar', kind: 'dance', players: [['fiddle', 'tune', { vol: 92, pan: -10 }], ['banjo', 'roll', { vol: 56, pan: 24 }], ['guitar', 'chuck', { vol: 58, pan: -22, long: 0.35 }], ['guitar', 'boom', { vol: 54, pan: -22, oct: 1 }]] },
  flutes: { name: 'Fiddle, flute and piano', kind: 'dance', players: [['fiddle', 'tune', { vol: 90, pan: -14 }], ['flute', 'tune', { vol: 58, pan: 20, oct: 1, on: p => p.k !== 'B' || p.again, soft: 0.9 }], ['piano', 'chuck', { vol: 60, pan: 8, soft: 0.86 }], ['piano', 'boom', { vol: 66, pan: 8 }]] },
  contra: { name: 'Contra dance band', kind: 'dance', players: CONTRA },
  drummer: { name: 'Contra dance band with a drummer', kind: 'dance', players: [...CONTRA, ['drums', 'drums', { vol: 40, on: notFirst, beat: { 36: 'x...o...x...o...', 37: '....o.......o...', 70: 'o.xoo.xoo.xoo.xo' }, waltz: { 36: 'x.....', 37: '..o.o.', 70: 'x.o.oo' }, jig: { 36: 'x..o..', 70: 'o.xo.x' }, fill: { 38: '........o.o.xoxo' }, fillJig: { 38: '...oxx' } }]] },
  oldtime: { name: 'Old-time string band', kind: 'dance', players: [['fiddle', 'tune', { vol: 92, pan: -10 }], ['banjo', 'roll', { vol: 58, pan: 24 }], ['mandolin', 'chuck', { vol: 50, pan: 36, long: 0.12, on: notFirst }], ['guitar', 'chuck', { vol: 60, pan: -26, long: 0.35 }], ['guitar', 'boom', { vol: 50, pan: -26, oct: 1 }], ['bass', 'boom', { vol: 64 }]] },
  session: { name: 'Irish session', kind: 'dance', players: [['whistle', 'tune', { vol: 78, pan: 14, oct: 1 }], ['fiddle', 'tune', { vol: 80, pan: -20, on: notFirst }], ['pipes', 'tune', { vol: 48, pan: 30, on: last, as: 'uilleann' }], ['pipes', 'drone', { vol: 24, on: last, as: 'uilleann' }], ['guitar', 'pick', { vol: 54, pan: -8 }], ['bass', 'low', { vol: 58 }], ['drums', 'drums', { vol: 34, as: 'bodhran', on: notFirst, beat: { 45: 'X.o.x.ooX.o.x.oo', 54: '......o.......o.' }, waltz: { 45: 'X..oxo', 54: '..o.o.' }, jig: { 45: 'Xooxoo', 54: '..o..o' }, fill: { 45: 'X.oox.ooXoxoxoXo' }, fillJig: { 45: 'XoxXxx' } }]] },
  march: { name: 'Marching brass band', kind: 'loud', players: [['trumpet', 'tune', { vol: 84, pan: -12 }], ['flute', 'tune', { vol: 60, pan: 24, oct: 1, on: last }], ['horn', 'harmony', { vol: 60, pan: 18, on: notFirst }], ['trombone', 'counter', { vol: 62, pan: 28, near: 55, on: notFirst }], ['brass', 'chuck', { vol: 44, pan: -28, long: 0.2 }], ['tuba', 'boom', { vol: 64 }], ['drums', 'drums', { vol: 40, as: 'sidedrum', crash: true, beat: { 36: 'X.......X.......', 38: 'o.x.o.xoo.x.ooxo' }, waltz: { 36: 'X.....', 38: '..x.xo' }, jig: { 36: 'X..x..', 38: 'o.xoox' }, slow: { 36: 'X...X...', 38: '..x.ooxo' }, fill: { 38: 'oxoxoxoxxxxxXXXX' }, fillJig: { 38: 'xxxXXX' } }]] },
  quartet: { name: 'String quartet and harpsichord', kind: 'gentle', players: [['fiddle', 'tune', { vol: 86, pan: -26 }], ['fiddle', 'harmony', { vol: 54, pan: -8, on: notFirst, soft: 0.85 }], ['strings', 'held', { vol: 40, pan: 16, on: p => p.i === 0, as: 'viola' }], ['strings', 'counter', { vol: 56, pan: 16, near: 57, on: notFirst, as: 'viola' }], ['cello', 'low', { vol: 62, pan: 28 }], ['harpsichord', 'pick', { vol: 46, pan: 6 }]] },
  winds: { name: 'Flute, oboe, clarinet and horn', kind: 'gentle', players: [['flute', 'tune', { vol: 82, pan: -16, oct: 1, on: p => p.k !== 'B' || p.again }], ['oboe', 'tune', { vol: 72, pan: 10, on: p => p.k === 'B' }], ['oboe', 'harmony', { vol: 46, pan: 10, on: p => p.k !== 'B' && p.again }], ['clarinet', 'pick', { vol: 48, pan: 24 }], ['horn', 'held', { vol: 40, pan: -26, oct: -1, on: notFirst }], ['bass', 'boom', { vol: 54 }]] },
  jazz: { name: 'Jazz combo', kind: 'loud', swing: true, players: [['clarinet', 'tune', { vol: 86, pan: -16 }], ['sax', 'harmony', { vol: 54, pan: 18, on: notFirst }], ['trumpet', 'counter', { vol: 40, pan: 30, near: 67, on: last }], ['piano', 'chuck', { vol: 50, pan: -28, long: 0.2 }], ['bass', 'walk', { vol: 56 }], ['drums', 'drums', { vol: 48, crash: true, beat: { 51: 'x...x..ox...x..o', 36: 'o.......o.......', 38: '...o......o.....', 42: '....x.......x...' }, waltz: { 51: 'x.x.xo', 36: 'o.....', 42: '..x...' }, jig: { 51: 'x.ox.o', 42: '...x..' }, fill: { 38: '......o.o.xoX.X.', 47: '.........x......' }, fillJig: { 38: '..oxxx' } }]] },
  rock: { name: 'Bagpipes and rock band', kind: 'loud', players: [['pipes', 'tune', { vol: 84, pan: -12 }], ['pipes', 'drone', { vol: 30, pan: -12 }], ['fiddle', 'tune', { vol: 78, pan: 24, oct: 1, on: last }], ['guitar', 'chuck', { vol: 52, pan: 30, long: 0.4, as: 'eguitar' }], ['organ', 'held', { vol: 34, pan: -30, on: notFirst }], ['ebass', 'pump', { vol: 62 }], ['drums', 'drums', { vol: 40, crash: true, on: notFirst, beat: { 36: 'X.....x.X.x.....', 38: '....X.......X...', 42: 'x.o.x.o.x.o.x.o.' }, waltz: { 36: 'X.....', 38: '..X.X.', 42: 'xoxoxo' }, jig: { 36: 'X....x', 38: '...X..', 42: 'xoxxox' }, fill: { 38: '....X...X.X.....', 50: '............X...', 47: '.............X..', 45: '..............XX' }, fillJig: { 38: 'X.X...', 50: '...X..', 47: '....X.', 45: '.....X' } }]] },
  synths: { name: 'Synths and drum machine', kind: 'loud', players: [['lead', 'tune', { vol: 80, pan: -8 }], ['bells', 'tune', { vol: 46, pan: 26, oct: 1, on: last }], ['pad', 'held', { vol: 46, every: 4 }], ['harp', 'roll', { vol: 44, pan: -28, oct: 1, on: notFirst }], ['ebass', 'pump', { vol: 60 }], ['drums', 'drums', { vol: 37, as: 'pads', crash: true, on: p => p.i > 0, beat: { 36: 'X...X...X...X...', 39: '....x.......x...', 42: 'o.o.o.o.o.o.o.o.', 46: '..x...x...x...x.' }, waltz: { 36: 'X.....', 39: '..x.x.', 42: 'oooooo' }, jig: { 36: 'X..X..', 39: '...x..', 46: '..x..x' }, fill: { 38: '....x...x.x.xxXX' }, fillJig: { 38: 'x.xxXX' } }]] },
  candle: { name: 'Harp, bells and choir', kind: 'gentle', players: [['harp', 'tune', { vol: 74, pan: -8 }], ['harp', 'pick', { vol: 50, pan: -8 }], ['bells', 'tune', { vol: 40, pan: 22, oct: 1, on: p => p.again }], ['choir', 'held', { vol: 44, on: last }], ['cello', 'low', { vol: 54, pan: 20, on: notFirst }]] },
  playford: { name: 'Recorders, lute and hand drum', kind: 'gentle', players: [['flute', 'tune', { vol: 84, pan: -14, oct: 1, as: 'recorder' }], ['oboe', 'harmony', { vol: 44, pan: 20, on: notFirst, as: 'recorder' }], ['cello', 'drone', { vol: 40, pan: 10 }], ['guitar', 'pick', { vol: 54, pan: 26, as: 'lute' }], ['harpsichord', 'chuck', { vol: 38, pan: -30, on: last }], ['drums', 'drums', { vol: 37, as: 'tabor', on: notFirst, beat: { 41: 'X.......x...x...', 54: '....x...x...x...' }, jig: { 41: 'X..x.x', 54: '..o..o' }, slow: { 41: 'X...x.x.', 54: '..x...x.' }, waltz: { 41: 'X...x.', 54: '..x.x.' } }]] },
  orchestra: { name: 'Orchestra', kind: 'loud', players: [['strings', 'tune', { vol: 90, pan: -24, oct: 1 }], ['flute', 'tune', { vol: 60, pan: 4, oct: 1, on: p => p.again }], ['clarinet', 'harmony', { vol: 44, pan: 14, on: notFirst }], ['horn', 'held', { vol: 44, pan: -14, oct: -1, on: notFirst }], ['trumpet', 'harmony', { vol: 44, pan: 26, on: p => p.last }], ['trombone', 'counter', { vol: 44, pan: 32, near: 53, on: last }], ['cello', 'chuck', { vol: 48, pan: 22, oct: -1 }], ['bass', 'boom', { vol: 58, pan: 28 }], ['drums', 'drums', { vol: 40, as: 'timpani', crash: true, on: last, beat: { 41: 'X.......x.......', 81: '....o.......o...', 38: '..........o.o.oo' }, jig: { 41: 'X..x..', 81: '...o..' }, slow: { 41: 'X...x...', 81: '..o...o.' }, waltz: { 41: 'X.....', 81: '..o.o.' }, fill: { 41: 'x.x.x.x.x.x.xxXX' }, fillJig: { 41: 'x.xxXX' } }]] },
};
// A tune, played by a band: a song for the music editor. A piece has a band of its own (`players`), but any band can play it.
function arrange(t, band, more = {}) {
  const laid = tuneLayout(t), { beats, passes, voices, lead } = laid, bar = laid.bar, slow = bar > 2, total = beats.length, B = Score.BEAT, playing = new Set();
  const tune = beats.flatMap((b, i) => b.notes.map(n => ({ ...n, at: i + n.at }))), passAt = b => { let p = passes[0]; for (const q of passes) if (q.start <= b + 1e-6) p = q; return p; };
  const chord = b => (beats[b = Math.floor(b + 1e-9)] ? chordNotes(beats[b].ch) : null);
  const x = { n: t.n, key: t.key, bar, slow, lead, total, beats, passes, voices, tune, chord, playing: b => playing.has(passAt(b).i),
    each: f => { const out = []; for (let b = lead; b < total; b++) { const c = chord(b); if (c) out.push(...f(b, c, (b - lead) % bar)); } return out; },
    // Which beats the chords come on: after every beat of a dance tune; in a waltz the second and third; in anything in four, two and four.
    pulse: k => !slow || (bar === 3 ? k > 0 : k % 2 === 1),
    // Where the chord changes, or every so many beats if it doesn't.
    changes: every => { const out = []; if (slow) every = bar === 3 ? 3 : Math.max(every, 2); for (let b = lead; b < total; b++) { const c = chord(b), o = out[out.length - 1]; if (!c) continue; if (o && o.c === c && o.at + o.len === b && (b - lead) % every) o.len++; else out.push({ at: b, len: 1, c }); } return out; } };
  // Big chords (`hits`, beats): the band stops for two beats and plays one chord together, while the tune goes on.
  const hits = new Set(more.hits || []), hitAt = b => { b = Math.floor(b + 1e-6); return hits.has(b) ? b : hits.has(b - 1) ? b - 1 : -1; }, stops = (play, o, list) => {
    if (!hits.size || play === 'tune' || play === 'part') return list; const out = [];
    for (const n of list) { if (hitAt(n.t) >= 0) continue; let end = n.t + n.d; for (let b = Math.floor(n.t) + 1; b < end; b++) if (hits.has(b)) { end = b; break; } out.push({ ...n, d: end - n.t }); }
    for (const b of hits) {
      const c = chord(b), low = /^(boom|walk|low|pump)$/.test(play); if (play === 'drums') out.push({ t: b, d: 0.12, m: 36, v: 116 }, { t: b, d: 0.12, m: 38, v: 96 }, { t: b, d: 1, m: 49, v: 88 });
      else if (c) for (const m of low ? [c[0]] : /^(harmony|counter)$/.test(play) ? c[1].slice(-1) : play === 'drone' ? [] : c[1]) out.push({ t: b, d: 0.8, m, v: low ? 112 : 106 }); }
    return out;
  };
  // Swing: of each pair of notes, the first is longer.
  const swing = band.swing && t.n !== 3 ? (span => q => { const w = Math.floor(q / span + 1e-9), h = q / span - w; return (w + (h < 0.5 ? h * 4 / 3 : 2 / 3 + (h - 0.5) * 2 / 3)) * span; })(t.n === 4 ? 0.5 : 1) : q => q;
  const tracks = band.players.map((p, i) => p && [...p.slice(0, 2), p[2] || {}, i + 1]).filter(p => p && (more.melody !== false || !/^(tune|harmony|counter)$/.test(p[1]))).map(([inst, play, o, part]) => {
    playing.clear(); for (const p of passes) if (!o.on || passes.length < 2 || o.on(p)) playing.add(p.i);   // (in a piece played once through, everybody plays)
    const I = Score.INSTRUMENTS[inst], notes = [];
    for (const n of stops(play, o, PLAYS[play](x, o))) {
      if (n.t < lead - 1e-6 ? !playing.has(0) : !playing.has(passAt(n.t).i)) continue;
      let m = n.m + 12 * (o.oct || 0); if (inst !== 'drums') { while (m < I.lo) m += 12; while (m > I.hi) m -= 12; }
      const at = swing(n.t), end = Math.min(total, swing(n.t + n.d)), loud = (o.soft || 1) * (o.swell ? o.swell[0] + (o.swell[1] - o.swell[0]) * n.t / total : 1);
      notes.push({ t: Math.round(at * B), d: Math.max(20, Math.round((end - at) * B)), m, v: Math.max(1, Math.min(127, Math.round(n.v * loud))) });
    }
    return Score.track(inst, { ...(o.name ? { name: o.name } : {}), vol: o.vol || 80, pan: o.pan || 0, notes: notes.sort(Score.byTime), part, auto: false });
  }).filter(q => q.notes.length);
  return Score.tidy(Score.blank({ name: t.name, bpm: t.bpm || 112, feel: t.n === 3 ? 3 : 4, bar, bars: Math.ceil(total / bar), key: t.key, hits: [...hits], tracks, ...(more.name ? { name: more.name } : {}) }));
}

// ----- A band for a tune of your own -----
// Your tune (the first track that's yours and isn't drums) laid out the way `arrange` wants it: 16 beats to a strain, A A B B.
const leadOf = s => s.tracks.find(t => !t.auto && t.inst !== 'drums');
function songLayout(s) {
  const B = Score.BEAT, total = Score.beatsOf(s), lead = leadOf(s), bar = s.bar, first = s.chords.length && !s.chords[0] ? s.chords.findIndex(Boolean) : 0, from = first === bar && total > bar * 4 ? bar : 0;
  const beats = Array.from({ length: total }, (_, b) => ({ notes: [], ch: s.chords[b] || null })), near = x => { const q = Math.round(x * 24) / 24; return Math.abs(q - x) < 0.004 ? q : x; };
  // One note at a time: the highest, where there are several. A note that nearly reaches the next one is as long as the gap.
  const top = []; for (const n of lead ? lead.notes : []) { const o = top[top.length - 1]; if (o && n.t - o.t < 20) { if (n.m > o.m) top[top.length - 1] = n; } else top.push(n); }
  let line = top.map((n, i) => { const gap = top[i + 1] ? top[i + 1].t - n.t : total * B - n.t, d = Math.min(n.d, gap); return { at: near(n.t / B), len: near((d > gap * 0.75 ? gap : d) / B), m: n.m }; });
  const mean = line.reduce((a, n) => a + n.m, 0) / (line.length || 1), oct = line.length ? (mean > 81 ? -Math.ceil((mean - 81) / 12) : mean < 60 ? Math.ceil((60 - mean) / 12) : 0) * 12 : 0;
  // (A tune written with a swing is straightened here, and `arrange` swings everybody together.)
  const span = s.feel === 4 ? 0.5 : 1, off = line.filter(n => { const h = n.at / span % 1; return h > 0.01; }), swung = s.feel === 4 && off.length > 3 && off.filter(n => Math.abs(n.at / span % 1 - 2 / 3) < 0.02).length > off.length * 0.6;
  const straight = q => { const w = Math.floor(q / span + 1e-9), h = q / span - w; return (w + (h < 2 / 3 ? h * 0.75 : 0.5 + (h - 2 / 3) * 1.5)) * span; };
  if (swung) line = line.map(n => { const at = near(straight(n.at)); return { ...n, at, len: near(straight(n.at + n.len) - at) }; });
  for (const n of line) { const b = Math.floor(n.at + 1e-9); beats[b].notes.push({ at: n.at - b, len: n.len, m: n.m + oct }); }
  const size = 16 % bar === 0 ? 16 : bar * 8, count = Math.max(1, Math.ceil((total - from) / size - 0.25)), passes = Array.from({ length: count }, (_, i) => ({ i, n: count, k: String.fromCharCode(65 + (i >> 1)), run: i % 2, again: i % 2 === 1, last: i === count - 1, start: from + i * size, beats: i === count - 1 ? total - from - i * size : size }));
  return { beats, passes, voices: {}, lead: from, bar, swung };
}
// The song with its band's parts written (again). What you've written stays; if you have your own bass, the band's sits out.
function withBand(s) {
  const band = Object.hasOwn(BANDS, s.band) ? BANDS[s.band] : null, own = s.tracks.filter(t => !t.auto), had = s.tracks.filter(t => t.auto);
  if (!band || !s.chords.some(Boolean)) return had.length ? { ...s, tracks: own.length ? own : [Score.track('fiddle')] } : s;
  const lead = leadOf(s), first = band.players.findIndex(p => p[1] === 'tune'), laid = songLayout(s), old = n => had.find(t => t.part === n);
  const players = band.players.map((p, i) => (i === first || s.sits.includes(i + 1) || own.some(t => t !== lead && (t.part ? t.part === i + 1 : t.inst === p[0] && t.notes.length)) ? null : old(i + 1) ? [old(i + 1).inst, ...p.slice(1)] : p));
  const made = arrange({ name: s.name, key: s.key || 'C', n: s.feel, bar: s.bar, laid }, { players, swing: band.swing && (laid.swung || !lead || !lead.notes.length) }, { hits: s.hits }).tracks.map(t => ({ ...t, auto: true }));
  // Everybody keeps their place in the list, and how loud they are.
  const tracks = []; for (const t of s.tracks) { if (!t.auto) { tracks.push(t); continue; } const n = made.find(q => q.part === t.part); if (n) { tracks.push({ ...t, notes: n.notes }); made.splice(made.indexOf(n), 1); } }
  return { ...s, tracks: [...tracks, ...made].slice(0, Score.MAX.tracks) };
}
// Which key a tune is in, from how long it spends on each note and where it ends.
function guessKey(s) {
  const w = Array(12).fill(0), lead = leadOf(s); if (!lead || !lead.notes.length) return ''; for (const n of lead.notes) w[n.m % 12] += Math.min(n.d, 960) * (n.t % Score.BEAT === 0 ? 1.4 : 1);
  // (The note it ends on is the one on the last bar's last beat, or first in a slow bar: after it may come some that lead back to the beginning.)
  const bar = Score.barOf(s), stop = Math.floor(lead.notes[lead.notes.length - 1].t / bar) * bar + (s.bar > 2 ? 0 : bar - Score.BEAT), end = lead.notes.filter(n => n.t <= stop).pop() || lead.notes[0], last = end.m % 12, all = w.reduce((a, b) => a + b, 0), score = k => { const K = Score.KEYS[k], home = K.minor ? K.notes[5] : K.notes[0], fifth = (home + 7) % 12, third = (home + (K.minor ? 3 : 4)) % 12; return (w.reduce((a, x, i) => a + (K.notes.includes(i) ? x : -3 * x), 0) + 0.7 * w[home] + 0.35 * w[fifth] + 0.3 * w[third]) / all + (last === home ? 0.6 : 0) - Math.abs(K.sharps) * 0.004 - (K.minor ? 0.2 : 0); };
  return Object.keys(Score.KEYS).filter(k => Math.abs(Score.KEYS[k].sharps) < 7).sort((a, b) => score(b) - score(a))[0];
}
// The chords a key is mostly made of, the usual ones first.
function keyChords(key) {
  const K = Score.KEYS[key] || Score.KEYS.C, flat = K.sharps < 0, name = p => (flat ? 'C Db D Eb E F Gb G Ab A Bb B' : 'C C# D D# E F F# G G# A A# B').split(' ')[p], n = K.notes.map(name);
  return K.minor ? [n[5] + 'm', n[4], n[1] + 'm', name((K.notes[2])) , n[0], n[3], n[2] + 'm', name((K.notes[2])) + '7'] : [n[0], n[4], n[3], n[5] + 'm', n[1] + 'm', n[4] + '7', n[2] + 'm', name((K.notes[0] + 10) % 12)];
}

// Chords that would go with a tune: { key, chords }. Each beat likes the chords that hold its notes, the long ones and those on the
// beat most of all; the key's own three chords come before the rest; a chord would rather last a bar or two than one beat; and a
// strain likes to end at home, by way of the fifth. The best way through all of that is found from the end backwards (Viterbi).
function suggestChords(s) {
  const key = s.key || guessKey(s); if (!key) return { key: '', chords: [] };
  const K = Score.KEYS[key], names = keyChords(key).filter(n => !/7$/.test(n)), L = songLayout({ ...s, key }), total = L.beats.length, C = names.map(n => chordNotes(n)), pcs = C.map((c, i) => { const r = c[0] % 12, m = /m$/.test(names[i]); return [r, (r + (m ? 3 : 4)) % 12, (r + 7) % 12]; });
  const like = K.minor ? [0.5, 0.25, 0.1, 0.25, 0.1, -0.1, -0.3] : [0.35, 0.25, 0.3, -0.3, -0.2, -0.7, -0.45], slow = s.bar > 2;
  // How well each chord fits each beat.
  const fit = L.beats.map((b, i) => C.map((_, k) => {
    let w = like[k]; const all = [...b.notes]; for (let q = 1; q < 4 && i - q >= 0; q++) for (const n of L.beats[i - q].notes) if (n.at + n.len > q + 0.1) all.push({ at: 0, len: n.at + n.len - q, m: n.m });   // (notes still sounding)
    for (const n of all) { const long = Math.min(n.len, 1 - n.at), on = n.at < 0.01 ? 1.65 : Math.abs(n.at - 0.5) < 0.01 ? 1.3 : 0.95, at = pcs[k].indexOf(n.m % 12); w += long * on * (at === 0 ? 2.1 : at > 0 ? 2 : n.m % 12 === (pcs[k][0] + 10) % 12 && k === 1 ? 0.3 : -1.5); } return w; }));
  for (const p of L.passes) { const end = p.start + p.beats - 1; if (fit[end]) { fit[end][0] += p.again || p.last ? 1.2 : 0.7; if (fit[end - 1]) fit[end - 1][0] += slow ? 1 : 0.5; const v = K.minor ? 3 : 1, q = end - (slow ? s.bar : 2); if (fit[q]) { fit[q][v] += 0.8; if (K.minor) fit[q][1] += 0.6; } } if (fit[p.start]) fit[p.start][0] += 0.5; }
  const cost = b => { const k = b - L.lead, z = L.passes.find(p => b >= p.start && b < p.start + p.beats), left = z ? z.start + z.beats - b : 0; if (!slow && left === 3) return 1; if (!slow && left === 2) return 0.4; return slow ? (k % s.bar === 0 ? 0.4 : s.bar === 4 && k % 4 === 2 ? 1.6 : 4) : k % 4 === 0 ? 0.5 : k % 2 === 0 ? 0.9 : 2.3; };
  let best = fit[0].slice(); const from = [];
  for (let b = 1; b < total; b++) { const c = cost(b), top = best.indexOf(Math.max(...best)); from.push(C.map((_, k) => (best[k] >= best[top] - c ? k : top))); best = C.map((_, k) => Math.max(best[k], best[top] - c) + fit[b][k]); }
  let k = best.indexOf(Math.max(...best)); const path = [k]; for (let b = total - 2; b >= 0; b--) path.unshift(k = from[b][k]);
  // A strain that comes round again with the same notes has the same chords.
  const sig = p => L.beats.slice(p.start, p.start + p.beats - 1).map(b => b.notes.map(n => n.at.toFixed(2) + n.m).join()).join('|'); for (const p of L.passes) if (p.again) { const o = L.passes[p.i - 1]; if (o.beats === p.beats && sig(o) === sig(p)) for (let i = 0; i < p.beats; i++) path[o.start + i] = path[p.start + i]; }
  const chords = path.map(q => names[q]); for (let b = 0; b < L.lead; b++) chords[b] = '';
  // Beats after the tune has stopped have no chord.
  const notes = leadOf(s) ? leadOf(s).notes : [], stop = notes.length ? Math.ceil(notes.reduce((a, n) => Math.max(a, n.t + n.d), 0) / Score.barOf(s) - 0.05) * s.bar : 0; for (let b = Math.max(stop, 0); b < total; b++) chords[b] = '';
  return { key, chords };
}
// A tune from the songbook to work on: the tune written out, its chords, and the band following it.
function tuneSong(t, band, more = {}) {
  const B = BANDS[band] || BANDS.small, p = B.players.find(q => q[1] === 'tune'), laid = tuneLayout(t), one = arrange(t, { players: [[p[0], 'tune', { ...p[2], on: null }]], swing: B.swing }, more), { part, auto, ...lead } = one.tracks[0];
  return withBand({ ...one, chords: laid.beats.map(b => b.ch || ''), band, tracks: [more.empty ? { ...lead, notes: [] } : lead] });
}

// ----- Medleys: a few tunes one after another, each played so many times -----
// { id, name, medley: [{ tune, band, times }], updated }: tune is one of TUNES by its id, or 'song:' and the id of one of yours; band is one
// of BANDS, or '' for whichever is chosen. The last tune goes on for as long as the dance does.
const MEDLEY_MAX = 12;
function tidyMedley(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.medley)) return null; const list = o.medley.slice(0, MEDLEY_MAX).filter(q => q && typeof q.tune === 'string' && (TUNES.some(t => t.id === q.tune) || /^song:[\w-]{1,40}$/.test(q.tune)));
  if (!list.length) return null; return { id: typeof o.id === 'string' && /^[\w-]{1,40}$/.test(o.id) ? o.id : 'm' + Score.newId(), name: Score.words(o.name, 'My medley'), medley: list.map(q => ({ tune: q.tune, band: typeof q.band === 'string' && Object.hasOwn(BANDS, q.band) ? q.band : '', times: Math.max(1, Math.min(20, Math.round(+q.times) || 1)) })), updated: Number.isFinite(+o.updated) ? +o.updated : 0 };
}
// Which tune a time through the dance has, and which time through that tune it is. `long(item)`: how many times through the dance one playing lasts.
function medleyAt(set, pass, long = () => 1) {
  for (let i = 0; i < set.medley.length; i++) { const item = set.medley[i], n = item.times * long(item); if (pass < n || i === set.medley.length - 1) return { item, i, pass }; pass -= n; }
}
// Potatoes: how a band says "ready". A shuffle on the first chord, long-short-short to each of a dancer's steps, "one potato, two
// potato": four of them are half a phrase of walking. For a jig, long-short. `sticks`: two sticks instead, when there's no melody.
function potatoes(s, count, sticks) {
  const B = Score.BEAT, c = chordNotes(s.chords && s.chords.find(Boolean) || (s.key || 'D')) || chordNotes('D'), lead = leadOf(s), can = ['fiddle', 'mandolin', 'banjo', 'guitar', 'accordion', 'piano', 'strings'], inst = sticks ? 'drums' : lead && can.includes(lead.inst) ? lead.inst : can.find(i => s.tracks.some(t => t.inst === i)) || 'fiddle';
  const r = c[0] % 12, root = 60 + r - (r < 7 ? 0 : 12), pair = [root, root + 7], notes = [];
  for (let b = 0; b < count; b++) for (const [at, d, v] of s.feel === 3 ? [[0, 0.6, 104], [2 / 3, 0.3, 80]] : [[0, 0.46, 104], [0.5, 0.22, 78], [0.75, 0.22, 88]]) for (const m of sticks ? [at ? 77 : 76] : pair) notes.push({ t: Math.round((b + at) * B), d: Math.round(d * B), m, v });
  return Score.blank({ name: 'Potatoes', bpm: s.bpm, feel: s.feel, bar: 1, bars: count, tracks: [Score.track(inst, { vol: 86, notes })] });
}
