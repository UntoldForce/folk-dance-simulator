// Checks the score (the music editor's songs, and MIDI files in and out) without a browser. Run: node tests/music.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const Score = new Function(html.match(/<script id="score">([\s\S]*?)<\/script>/)[1] + '\nreturn Score;')();
let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const note = (t, d, m, v = 90) => ({ t, d, m, v }), T = Score.track, B = Score.BEAT;
const bare = s => ({ ...s, id: 0, updated: 0 });
const back = s => Score.fromMidi(Score.toMidi(s));

// A song comes back from its MIDI file as it was: every instrument, reel and jig.
for (const feel of [4, 3]) {
  const kinds = Object.keys(Score.INSTRUMENTS), step = B / feel;
  for (let k = 0; k < kinds.length; k += 14) {
    const s = Score.tidy(Score.blank({ name: 'Bière & Ænglish №1', bpm: 113, feel, key: 'Em', bars: 32, tracks: kinds.slice(k, k + 14).map((inst, i) => T(inst, { name: `Part ${i}`, vol: 7 * i, pan: 6 * i - 40, mute: i === 3, notes: [note(i * step, step, 60 + i, 20 + i), note(4 * B, 3 * step, 50 + i), note(4 * B, B, 62 + i)] })) }));
    const r = back(s);
    check(same(bare(r.song), bare(s)) && !r.said.length, `${feel === 3 ? 'a jig' : 'a reel'} with ${s.tracks.length} tracks comes back from its MIDI file just as it was`);
    if (!same(bare(r.song), bare(s))) s.tracks.forEach((t, i) => { if (!same(t, r.song.tracks[i])) console.log('   ', JSON.stringify(t).slice(0, 300), '\n   ', JSON.stringify(r.song.tracks[i]).slice(0, 300)); });
  }
}
{ // Numbers chosen by dice (always the same dice): 60 songs.
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  let bad = 0;
  for (let k = 0; k < 60; k++) {
    const feel = rnd(2) + 3, bar = rnd(5) + 1, bars = rnd(60) + 1, end = bars * bar * B, step = B / feel, kinds = Object.keys(Score.INSTRUMENTS);
    const s = Score.tidy(Score.blank({ feel, bar, bars, bpm: 60 + rnd(120), key: Object.keys(Score.KEYS)[rnd(30)], tracks: Array.from({ length: 1 + rnd(8) }, () => { const at = {}; return T(kinds[rnd(kinds.length)], { notes: Array.from({ length: 40 }, () => note(rnd(end / step) * step, step, 40 + rnd(40), 1 + rnd(127))).filter(n => { const w = n.t + '/' + n.m; return at[w] ? false : (at[w] = true); }) }); }) }));
    if (!same(bare(back(s).song), bare(s))) bad++;
  }
  check(bad === 0, `60 songs made with dice come back just as they were (${bad} didn't)`);
}
{ const m = Score.toMidi(Score.blank({ tracks: [T('fiddle', { notes: [note(0, 960, 60), note(480, 480, 60)] })] })), s = Score.fromMidi(m).song; check(same(s.tracks[0].notes.map(n => [n.t, n.d]), [[0, 480], [480, 480]]), 'a note begun again while it sounds stops first'); }

{ const a = back(Score.blank()).song.id, b = back(Score.blank()).song.id; check(typeof a === 'string' && a.length > 5 && a !== b, 'a tune from a file gets a name of its own to be kept under'); }

// Files as other programs write them, byte by byte.
const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], str = s => [...s].map(c => c.charCodeAt(0));
const file = (format, div, ...tracks) => Uint8Array.from([...str('MThd'), 0, 0, 0, 6, 0, format, 0, tracks.length, div >> 8, div & 255, ...tracks.flatMap(t => [...str('MTrk'), ...u32(t.length), ...t])]);
const END = [0, 0xff, 0x2f, 0], sig = (n, d) => [0, 0xff, 0x58, 4, n, d, 24, 8], tempo = us => [0, 0xff, 0x51, 3, us >> 16 & 255, us >> 8 & 255, us & 255];
const read = (...a) => Score.fromMidi(file(...a), 'my_tune.mid'), ns = r => r.song.tracks[0].notes.map(n => [n.t, n.d, n.m]);
{ const r = read(0, 96, [0, 0x90, 60, 80, 96, 60, 0, 0, 64, 80, 96, 64, 0, ...END]); check(same(ns(r), [[0, 480, 60], [480, 480, 64]]), 'reads the short way of writing notes (running status, and a loudness of 0 to stop one)'); check(r.song.name === 'my tune' && r.song.bpm === 120 && r.song.bar === 4 && r.song.bars === 1, 'a file that says nothing about itself: its own name, 120 beats a minute, 4 to the bar'); }
{ const r = read(0, 96, [...sig(6, 3), ...tempo(333333), 0, 0x90, 60, 80, 48, 0x80, 60, 0, 0, 0x90, 62, 80, 48, 0x80, 62, 0, 0, 0x90, 64, 80, 48, 0x80, 64, 0, ...END]); check(same(ns(r), [[0, 160, 60], [160, 160, 62], [320, 160, 64]]) && r.song.feel === 3 && r.song.bar === 2 && r.song.bpm === 120, 'a 6/8 file is a jig: two beats to the bar, three notes to the beat'); }
{ const r = read(0, 96, [...sig(2, 1), ...tempo(272727), 0, 0x90, 60, 80, 48, 0x80, 60, 0, ...END]); check(same(ns(r), [[0, 120, 60]]) && r.song.bpm === 110 && r.song.bar === 2, 'a 2/2 file: a beat is a half note'); }
{ const r = read(0, 96, [0, 0xb0, 64, 127, 0, 0x90, 60, 80, 24, 0x80, 60, 0, 72, 0xb0, 64, 0, ...END]); check(same(ns(r), [[0, 480, 60]]), 'with the piano’s pedal down, a note lasts until it comes up'); }
{ const r = read(0, 96, [0, 0xc0, 24, 0, 0x90, 60, 80, 0, 0xc9, 0, 0, 0x99, 36, 80, 96, 0x80, 60, 0, 0, 0x89, 36, 0, ...END]); check(same(r.song.tracks.map(t => t.inst), ['guitar', 'drums']) && /nearest/.test(r.said.join()), 'one track with a guitar and drums in it becomes two; the nearest instrument is said to be so'); }
{ const r = read(1, 96, [...sig(4, 2), ...tempo(500000), 60, 0xff, 0x51, 3, 6, 26, 128, ...END], [0, 0x90, 60, 80, 96, 60, 0, 0, 0xe0, 0, 80, ...END]); check(/one tempo/.test(r.said.join()) && /straight/.test(r.said.join()), 'changes of tempo and slides are said to be left out'); }
{ const r = read(1, 96, ...Array.from({ length: 20 }, (_, i) => [0, 0xc0 | (i % 8), i * 6, 0, 0x90 | (i % 8), 40 + i, 80, 96, 0x80 | (i % 8), 40 + i, 0, ...END])); check(r.song.tracks.length <= Score.MAX.tracks && /20 tracks/.test(r.said.join()) && r.song.tracks.reduce((a, t) => a + t.notes.length, 0) >= 16, 'a file with 20 tracks: put together to fit, and says so'); }
for (const [what, bytes] of [['nothing', []], ['words', str('Hello, this is not a tune at all, sorry')], ['a header alone', [...str('MThd'), 0, 0, 0, 6, 0, 0, 0, 1, 0, 96]], ['no notes', [...file(0, 96, END)]]]) { let e = null; try { Score.fromMidi(Uint8Array.from(bytes)); } catch (x) { e = x.message; } check(e && /MIDI file|no notes/.test(e), `a file of ${what} is turned away: ${e}`); }
{ // A damaged file never hangs or breaks the page: it's read, or turned away in plain words.
  const good = Score.toMidi(Score.blank({ tracks: [T('piano', { notes: Array.from({ length: 50 }, (_, i) => note(i * 240, 240, 50 + i % 20)) }), T('drums', { notes: [note(0, 120, 36)] })] }));
  let seed = 3, odd = 0; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); }, t0 = Date.now();
  for (let k = 0; k < 3000; k++) { let b = Uint8Array.from(good); for (let i = 0; i < 1 + rnd(6); i++) b[rnd(b.length)] = rnd(256); if (k % 3 === 0) b = b.slice(0, rnd(b.length)); try { const { song } = Score.fromMidi(b); if (!same(song, Score.tidy(song)) || !song.tracks.length) odd++; } catch (e) { if (!/MIDI file|no notes/.test(e.message)) { odd++; console.log('   ', e.stack.split('\n').slice(0, 2).join(' ')); } } }
  check(!odd && Date.now() - t0 < 20000, `3,000 damaged files are read or turned away (${odd} went wrong, ${Date.now() - t0} ms)`);
}
// A song from anywhere is made safe.
{ const s = Score.tidy({ id: '<b>', name: '<img onerror=1>\u202e' + 'x'.repeat(99), bpm: 'NaN', bar: -4, bars: 1e9, feel: 3, key: '__proto__', tracks: [{ inst: 'constructor', vol: 1e9, notes: [{ t: -5, d: 1, m: 60 }, { t: 0, d: 1e12, m: 999, v: 'x' }, null] }, null, 7] });
  check(s && s.tracks.length === 1 && s.tracks[0].inst === 'piano' && s.tracks[0].notes.length === 1 && s.tracks[0].notes[0].m === 127 && s.bar === 1 && s.bars === Score.MAX.bars && s.key === '' && /^s/.test(s.id) && s.name.length <= 60, 'a song with nonsense in it is put right'); check([null, 5, {}, { tracks: 3 }].every(x => Score.tidy(x) === null), 'and something that isn’t a song isn’t one'); }
// The lists agree with each other.
{ const I = Object.values(Score.INSTRUMENTS); check(I.every(i => i.name && i.group && i.prog >= 0 && i.prog < 128 && i.lo < i.hi) && Score.KIT.every(([m, n]) => Score.DRUMS[m] === n) && Object.keys(Score.DRUMS).length === 47, `${I.length} instruments, and all 47 General MIDI drums named`);
  check(same(Score.KEYS.D.notes.slice().sort((a, b) => a - b), [1, 2, 4, 6, 7, 9, 11]) && same(Score.KEYS.Em.notes.slice().sort((a, b) => a - b), Score.KEYS.G.notes.slice().sort((a, b) => a - b)) && Score.noteName(60) === 'C4' && Score.noteName(70, 'F') === 'B♭4', 'keys and the names of notes'); }
// ----- The songbook: every tune adds up, every band can play every one of them, and nobody is given a note they can't play. -----
{
  const { TUNES, PIECES, BANDS, CHORDS, SAMPLES, PLAYS, arrange, tuneLayout, tuneBeats, tuneLength, tuneForm, abcNotes, chordsOf, sampleSong, pieceOf, tuneSong, withBand, suggestChords, guessKey, chordNotes, keyChords, leadOf, potatoes, tidyMedley, medleyAt } = new Function('Score', html.match(/<script id="songbook">([\s\S]*?)<\/script>/)[1] + '\nreturn { TUNES, PIECES, BANDS, CHORDS, SAMPLES, PLAYS, arrange, tuneLayout, tuneBeats, tuneLength, tuneForm, abcNotes, chordsOf, sampleSong, pieceOf, tuneSong, withBand, suggestChords, guessKey, chordNotes, keyChords, leadOf, potatoes, tidyMedley, medleyAt };')(Score);
  const near = (a, b) => Math.abs(a - b) < 1e-6, bad = [], all = [...TUNES, ...PIECES], beatsIn = (s, t) => abcNotes(s || '', t.key, t.n).beats;
  for (const t of all) {
    const dance = TUNES.includes(t), bar = t.bar || 2, L = tuneLayout(t), form = [...tuneForm(t)];
    if (!t.name || !t.about || !t.key || !Score.KEYS[t.key]) bad.push(`${t.id}: name, key or story`);
    form.forEach((k, i) => {
      const S = t[k], size = L.passes[i].beats, bars = S.abc.split('|').map(b => beatsIn(b, t)), next = form[i + 1] || (t.lead ? '' : form[0]), end = bars.pop();
      if (bars.some(b => !near(b % bar, 0) && !near(b % bar, bar)) || dance && (bars.length !== 7 || !bars.every(b => near(b, 2)) || size !== 16)) bad.push(`${t.name} ${k}: a bar that isn't full (${bars.map(b => +b.toFixed(2))})`);
      if (beatsIn(S.abc, t) + (next ? beatsIn(t[next].pick, t) : 0) > size + 1e-6) bad.push(`${t.name} ${k}: no room for the notes leading into ${next}`);
      if (chordsOf(S.ch).length !== size) bad.push(`${t.name} ${k}: ${chordsOf(S.ch).length} chords for ${size} beats`);
      for (const v in S.v || {}) if (!near(beatsIn(S.v[v], t), size)) bad.push(`${t.name} ${k}: the ${v} part is ${beatsIn(S.v[v], t)} beats of ${size}`);
    });
    const B = tuneBeats(t); if (B.some((b, i) => i >= L.lead && !CHORDS[b.ch]) || dance && (B.length !== (t.C ? 96 : 64) || B.some(b => !b.notes.length)) || B.length !== tuneLength(t)) bad.push(`${t.name}: a beat with no note or chord`);
  }
  check(TUNES.length >= 20 && TUNES.filter(t => t.C).length >= 2 && !bad.length && new Set(all.map(t => t.id)).size === all.length, `all ${TUNES.length} dance tunes fill 64 beats exactly, or 96, and ${PIECES.length} pieces add up, part by part${bad.length ? ': ' + bad.join('; ') : ''}`);
  // Sharps, flats, naturals, octaves and rests.
  const p = (s, k, n = 4) => abcNotes(s, k, n).notes.map(x => x.m).join();
  check(p('^c=cc', 'D') === '73,72,73' && p('c^c', 'G') === '72,73' && p('B=Be', 'F') === '70,71,76' && p("C,,Cc'z2d,", 'C') === '36,60,84,62' && near(abcNotes('z2A3/', 'C', 4).beats, 0.875), 'music written in letters is read: sharps, naturals, flats, octaves, rests');
  // Any band can play any of them.
  const odd = [], K = new Set(Object.keys(Score.INSTRUMENTS)); let n = 0;
  for (const t of all) for (const [id, b] of [...Object.entries(BANDS), ...(t.players ? [['own', t]] : [])]) {
    const s = arrange(t, b), end = Score.endOf(s), say = w => odd.push(`${t.name} by ${id}: ${w}`); n++;
    if (Score.beatsOf(s) !== tuneLength(t)) say('length'); if (!same(Score.tidy(s), s)) say('not a tidy song'); if (s.tracks.length < 3) say('hardly anybody plays');
    for (const q of s.tracks) { const I = Score.INSTRUMENTS[q.inst]; if (!K.has(q.inst) || !q.notes.length) say(q.inst + ' has nothing to play'); if (q.notes.some(x => x.t + x.d > end || !(x.d > 0))) say(q.inst + ' plays past the end'); if (q.notes.some(x => q.inst === 'drums' ? !Score.DRUMS[x.m] : x.m < I.lo || x.m > I.hi)) say(q.inst + ' has a note it can’t play'); }
    // The tune is all there: somebody plays every note of it.
    const had = new Set(s.tracks.filter(q => q.inst !== 'drums').flatMap(q => q.notes.map(x => `${x.t}|${x.m % 12}`))), swung = b.swing && t.n !== 3;
    if (!swung) { const lost = tuneBeats(t).flatMap((x, i) => x.notes.map(y => `${Math.round((i + y.at) * B)}|${y.m % 12}`)).filter(x => !had.has(x)); if (lost.length) say(`${lost.length} notes of the tune are lost`); }
  }
  check(!odd.length, `any band can play any of them: ${n} arrangements, every note of the tune in each, and nobody out of range${odd.length ? ': ' + odd.slice(0, 6).join('; ') : ''}`);
  const wrong = []; for (const [id, b] of Object.entries(BANDS)) if (!b.name || !['dance', 'gentle', 'loud'].includes(b.kind) || b.players.some(([i, w]) => !K.has(i) || !PLAYS[w])) wrong.push(id);
  const list = SAMPLES.flatMap(([, l]) => l); for (const [id, band] of list) if (!pieceOf(id) || (band && !BANDS[band]) || (!band && !pieceOf(id).players && !BANDS[pieceOf(id).band])) wrong.push(id);
  check(['duo', 'pair', 'small', 'trio', 'flutes', 'contra', 'oldtime'].every(b => BANDS[b].players.every(p => p[0] !== 'drums')) && BANDS.drummer.players.some(p => p[0] === 'drums'), 'the contra bands have no drums, except the one that says so');
  check(!wrong.length && new Set(list.map(l => l[0])).size === list.length && Object.keys(BANDS).every(b => /^(duo|pair|small|trio|flutes|drummer)$/.test(b) || list.some(([id, x]) => x === b || (!x && pieceOf(id).band === b))), `the ${list.length} samples are all there, and every band has one ${wrong.join(' ')}`);
  // The three fiddles of the canon really are in canon: each has the same notes, eight beats after the last.
  { const [a, b, c] = sampleSong('canon').tracks, from = (q, d) => q.notes.slice(0, 200).map(x => [x.t - d * B, x.m]); check(same(from(b, 8), from(a, 0)) && same(from(c, 16), from(a, 0)), 'the canon is a canon'); }
  // Swing makes the first of a pair longer, and leaves the beats where they were.
  { const t = pieceOf('dream'), on = arrange(t, BANDS.jazz).tracks[0].notes, off = arrange(t, { ...BANDS.jazz, swing: false }).tracks[0].notes; check(on.length === off.length && on.every((x, i) => (off[i].t % (B / 2) ? x.t > off[i].t : x.t === off[i].t)), 'jazz swings: the beats stay put and the notes between them come late'); }
  { const s = sampleSong('king'), r = back(s).song; check(same(s.tracks.map(q => [q.inst, q.notes]), r.tracks.map(q => [q.inst, q.notes])) && r.bpm === s.bpm, 'an orchestra goes into a MIDI file and comes back whole'); }

  // ----- A band for a tune of your own -----
  { // A tune written out, with the band working from it alone, comes out as the band plays it from the book.
    let off = 0, all2 = 0; for (const t of TUNES) for (const b in BANDS) { if (BANDS[b].swing) continue; const a = arrange(t, BANDS[b]), s = tuneSong(t, b), first = BANDS[b].players.findIndex(p => p[1] === 'tune') + 1; for (const q of a.tracks) { if (q.part === first) continue; const w = s.tracks.find(x => x.part === q.part), have = new Set((w ? w.notes : []).map(n => n.t + '/' + n.m)); all2 += q.notes.length; off += q.notes.filter(n => !have.has(n.t + '/' + n.m)).length; } }
    check(off < all2 * 0.01, `a band following a written-out tune plays what it would from the book (${off} notes of ${all2} differ)`);
    const s = tuneSong(pieceOf('soldier'), 'contra'), again = withBand(s); check(same(s, again) && s.tracks.filter(t => !t.auto).length === 1 && s.tracks.length === 6, 'doing it twice changes nothing');
    const g = withBand({ ...s, chords: s.chords.map(() => 'G') }), bass = x => x.tracks.find(t => t.inst === 'bass').notes; check(bass(g).every(n => [7, 2].includes(n.m % 12)) && !bass(s).every(n => [7, 2].includes(n.m % 12)) && g.tracks[0] === s.tracks[0], 'other chords, another bass line, and your tune is left alone');
    const mine = { ...s, tracks: s.tracks.map(t => (t.inst === 'bass' ? { ...t, auto: false, notes: [{ t: 0, d: 480, m: 40, v: 90 }] } : t)) }; check(bass(withBand(mine)).length === 1 && withBand(mine).tracks.length === 6, 'a bass you’ve changed stays yours');
    const d = tuneSong(pieceOf('soldier'), 'drummer'); check(d.tracks.some(t => t.inst === 'drums') && !withBand({ ...d, sits: [7] }).tracks.some(t => t.inst === 'drums') && withBand({ ...d, tracks: [d.tracks[0], Score.track('drums', { notes: [{ t: 0, d: 60, m: 36, v: 90 }] })] }).tracks.filter(t => t.inst === 'drums').length === 1, 'a player can sit out, and two don’t play the same drums');
    check(withBand({ ...s, band: '' }).tracks.length === 1 && withBand({ ...s, chords: [] }).tracks.length === 1 && withBand({ ...s, band: '__proto__' }).tracks.length === 1, 'no band, or no chords: just you');
    const back = Score.fromMidi(Score.toMidi(s)).song; check(same([back.chords, back.band, back.sits, back.tracks], [s.chords, s.band, s.sits, s.tracks]), 'the chords and the band go into a MIDI file and come back');
    const bad = Score.tidy({ ...s, chords: ['<b>', 'D', 7, 'H', 'constructor', 'Bb7'], band: '../x', sits: ['a', 3, 3, 99], tracks: [{ inst: 'bass', part: 1e9, auto: 'x', notes: [] }] }); check(same(bad.chords.slice(0, 7), ['', 'D', '', '', '', 'Bb7', '']) && bad.band === '' && same(bad.sits, [3, 16]) && bad.tracks[0].part === undefined, 'and nonsense in them is put right'); }
  { // Big chords: the band stops for two beats and hits once, together; the tune goes on.
    const bad = []; for (const t of TUNES) for (const b in BANDS) { const plain = arrange(t, BANDS[b]), s = arrange(t, BANDS[b], { hits: [16, 18] }), on = (q, x) => q.notes.filter(n => n.t >= x * 480 - 5 && n.t < x * 480 + 955); for (const q of s.tracks) { const p = plain.tracks.find(x => x.part === q.part), role = BANDS[b].players[q.part - 1][1]; if (role === 'tune') { if (p.notes.length !== q.notes.length) bad.push(`${t.id} ${b} tune`); } else if (role !== 'drone' && on(p, 16).length && (!on(q, 16).length || on(q, 16).some(n => n.t !== 16 * 480) || q.notes.some(n => n.t < 16 * 480 && n.t + n.d > 16 * 480 + 5) || on(p, 40).length !== on(q, 40).length)) bad.push(`${t.id} ${b} ${q.inst}`); } }
    check(!bad.length, `big chords: every band stops and hits together, for every tune, and the tune goes on ${bad.slice(0, 5).join(', ')}`);
    const s = withBand({ ...tuneSong(pieceOf('haste'), 'march'), hits: [4] }), back = Score.fromMidi(Score.toMidi(s)).song; check(same(back.hits, [4]) && same(Score.tidy({ ...s, hits: ['x', 5, 5, -1, 1e9, 2] }).hits, [2, 5]), 'and they’re kept with the song'); }
  { const m = tidyMedley({ name: 'x', medley: [{ tune: 'soldier', times: 2 }, { tune: 'song:s1', band: 'jazz', times: 1 }, { tune: 'haste', band: 'nope', times: 1e9 }, { tune: '__proto__' }, null] }), at = (p, long) => { const q = medleyAt(m, p, long); return [q.i, q.pass]; };
    check(m.medley.length === 3 && m.medley[2].band === '' && m.medley[2].times === 20 && tidyMedley({ medley: [] }) === null && tidyMedley({ medley: [{ tune: '<b>' }] }) === null && Score.tidy(m) === null, 'a medley is put right too, and isn’t taken for a tune');
    check(same([0, 1, 2, 3, 40].map(p => at(p)), [[0, 0], [0, 1], [1, 0], [2, 0], [2, 37]]) && same([2, 3, 4].map(p => at(p, x => (x.tune === 'song:s1' ? 2 : 1))), [[1, 0], [1, 1], [2, 0]]), 'which tune plays when, and the last goes on'); }
  { const p = potatoes(tuneSong(pieceOf('soldier'), 'contra'), 4), j = potatoes(tuneSong(pieceOf('washer'), 'session'), 8), n = [...new Set(p.tracks[0].notes.map(n => n.t))]; check(n.length === 12 && same(n.slice(0, 4), [0, 240, 360, 480]) && p.tracks[0].inst === 'fiddle' && p.tracks[0].notes.every(n => [2, 9].includes(n.m % 12)) && [...new Set(j.tracks[0].notes.map(n => n.t))].length === 16 && potatoes(Score.blank(), 4, true).tracks[0].inst === 'drums', 'four potatoes: long-short-short on the first chord, one to a step'); }
  { // Sheet music: what's written is what's played.
    const Sheet = new Function('Score', html.match(/<script id="songbook">([\s\S]*?)<\/script>/)[1] + html.match(/<script id="sheet">([\s\S]*?)<\/script>/)[1] + '\nreturn Sheet;')(Score);
    const all = [...TUNES.flatMap(t => ['contra', 'jazz'].map(b => tuneSong(t, b))), ...PIECES.map(p => arrange(p, p.players ? p : BANDS[p.band || 'small']))], bad = { full: [], notes: [], order: [], key: [] }; let count = 0, off = 0;
    for (const s of all) for (const pitch of ['C', 'Eb']) { const r = Sheet.write(s, { track: 'all', pitch }), M = r.meter;
      for (const q of r.staves) q.bars.forEach((b, i) => { let at = 0; for (const o of b) { if (Math.abs(o.at - at) > 0.01) bad.full.push(s.name + i); at = o.at + o.v; } if (Math.abs(at - M.len) > 0.01) bad.full.push(`${s.name} ${q.name} bar ${i + 1}: ${at}`); });
      // Every pitch that's played is written at its beat (to within a sixth of one), and nothing else; and its place on the staff and its sign say the same note.
      const seen = r.staves.filter(q => !q.drums).flatMap(q => q.bars.flatMap((b, i) => b.filter(o => o.ms && !o.from).flatMap(o => o.ms.map(m => [i * M.len + o.at, m])))), played = s.tracks.filter(t => t.inst !== 'drums').flatMap(t => t.notes.map(n => [n.t / 20, n.m])), key = l => l.map(n => n[1]).sort((a, b) => a - b).join(); count += played.length; off += Math.abs(played.length - seen.length); if (new Set(key(seen).split(',')).size !== new Set(key(played).split(',')).size) bad.notes.push(s.name);
      for (const q of r.staves) if (!q.drums) for (const b of q.bars) { const now = new Map(); for (const o of b) if (o.ms) o.heads.slice().reverse().forEach((h, k) => { const d = (40 - h.y) / 5 + (q.clef === 'bass' ? 18 : 30), L = ((d % 7) + 7) % 7, order = r.sharps > 0 ? [3, 0, 4, 1, 5, 2, 6] : [6, 2, 5, 1, 4, 0, 3]; if (h.sign !== null) now.set(d, h.sign); if (o.from) return; const sign = now.has(d) ? now.get(d) : order.slice(0, Math.abs(r.sharps)).includes(L) ? Math.sign(r.sharps) : 0, m = (Math.floor(d / 7) + 1) * 12 + [0, 2, 4, 5, 7, 9, 11][L] + sign; if (![...o.ms].some(x => x + q.up === m)) bad.key.push(`${s.name} ${q.name} ${m}`); }); }
      // With its repeats played as written, it's the whole tune.
      const out = []; let from = 0; for (let i = 0; i < r.bars.length; i++) { const b = r.bars[i]; if (b.open) from = i; out.push(b.i); if (b.close) { const one = r.bars.findIndex((x, k) => k >= from && x.ending === 1), stop = one >= 0 ? one : i + 1; for (let k = from; k < stop; k++) out.push(r.bars[k].i); } } const want = r.systems.length && s.bar === 2 && [32, 64, 96].includes(Score.beatsOf(s)) ? s.bars : null; if (want && out.length !== want) bad.order.push(`${s.name}: ${out.length}`); }
    check(!bad.full.length, `sheet music: every bar is full ${bad.full.slice(0, 4)}`); check(!bad.notes.length && off < count * 0.01, `every note is written (${count} of them) ${bad.notes.slice(0, 5)} ${off}`); check(!bad.key.length, `with the right sharps and flats, for E♭ instruments too ${bad.key.slice(0, 4)}`); check(!bad.order.length, `and the repeats come to the whole tune ${bad.order.slice(0, 5)}`);
    const joy = Sheet.write(tuneSong(TUNES.find(t => t.id === 'soldier'), 'contra')), jig = Sheet.write(tuneSong(TUNES.find(t => t.id === 'washer'), 'contra'), { pitch: 'Bb' }), rag = Sheet.write(Score.tidy(Score.blank({ name: '<b>&', feel: 4, bar: 4, bars: 1, key: 'C', tracks: [T('fiddle', { name: '<i>', notes: [note(0, 160, 72), note(160, 160, 74), note(320, 160, 76), note(720, 480, 73), note(1440, 480, 72)] })] })));
    check(joy.systems.length === 4 && joy.bars.filter(b => b.ending).length === 4 && joy.systems.map(q => q.bars.length).join() === '4,5,4,5', 'a reel fits on four lines, with first and second endings'); check(jig.meter.top === 6 && jig.sharps === 3 && jig.forWhom === 'For B♭ instruments', 'a jig in six-eight, and in G is in A for a clarinet');
    const b = rag.staves[0].bars[0]; check(same(b.map(o => [o.at, o.type, o.dot, !!o.ms, o.over || 0]), [[0, 3, 0, true, 24], [8, 3, 0, true, 24], [16, 3, 0, true, 24], [24, 3, 0, false, 0], [36, 3, 0, true, 0], [48, 2, 0, true, 0], [72, 2, 0, true, 0]]) && !/<[bi]>/.test(rag.systems[0].svg), `triplets, a note held over the middle of the bar, and names that are only names ${JSON.stringify(b.map(o => [o.at, o.type, o.dot, !!o.ms, o.over || 0]))}`); check(Sheet.write(Score.blank()) === null, 'nothing to write, nothing written'); }
  { // Links. The first is one made when they were new (December 2026): it must open for ever.
    const old = '1YxQITswtyElVeNQwJz8v9VHD3E_hLEwCTK65bMn5eSVFiYzMTAwCzEyuuRwsLvpuyhwMAsxsaZkpKTmpnL6VChCWuxoDAzMXg8QOVgNGIwU2WQax44ysKUWlucUMGm6MDIwVDEz6XqwFmYl5-QwBRiwsAA', s = Score.unpack(require('zlib').inflateRawSync(Buffer.from(old.slice(1), 'base64url'))).song;
    check(s.name === 'Sample “one”' && same([s.bpm, s.feel, s.bar, s.bars, s.key, s.band, s.sits, s.hits, s.chords.slice(6, 18)], [112.5, 4, 2, 16, 'Em', 'contra', [3], [0, 16], ['Em', 'Em', ...Array(8).fill('D/F#'), '', '']]) && same(s.tracks.map(t => [t.inst, t.name, t.vol, t.pan, t.mute, t.auto || false, t.notes.map(n => [n.t, n.d, n.m, n.v])]), [['fiddle', 'My fiddle', 71, -12, false, false, [[0, 240, 76, 90], [240, 230, 79, 101], [7200, 480, 64, 1]]], ['drums', 'Drums', 40, 20, true, false, [[0, 120, 36, 127]]], ['piano', 'Piano', 80, 0, false, true, []]]), 'a link to a tune made long ago still opens');
    const bare = x => ({ ...x, id: 0, updated: 0 }), sizes = [], bad = []; for (const x of [...TUNES.map(t => tuneSong(t, 'contra')), ...PIECES.map(p => arrange(p, p.players ? p : BANDS[p.band || 'small']))]) { const b = Score.pack(x); sizes.push(b.length); if (!same(bare(withBand(Score.unpack(b).song)), bare(Score.tidy(x)))) bad.push(x.name); } check(!bad.length, `every tune and piece goes through a link and comes out the same, band and all ${bad}`);
    const m = Score.unpack(Score.pack({ name: 'M', medley: [{ tune: 'song:s1', band: '', times: 2 }] }, [tuneSong(TUNES[0], 'small', {}, 0)].map(x => ({ ...x, id: 's1' })))); check(m.medley.name === 'M' && m.songs[0].id === 's1', 'a medley takes your tunes with it');
    let threw = 0, odd = 0; const good = Score.pack(tuneSong(TUNES[1], 'contra')), t0 = Date.now(); for (let i = 0; i < 400; i++) { const b = good.slice(0, i % 3 ? good.length : i * 7 % good.length); for (let k = 0; k < i % 5; k++) if (b.length) b[(i * 31 + k * 97) % b.length] = i * 53 % 256; try { const r = Score.unpack(b); if (r && r.song && !same(bare(Score.tidy(r.song)), bare(r.song))) odd++; } catch (e) { threw++; } } check(!threw && !odd && Date.now() - t0 < 8000, 'and a damaged link never does worse than not open'); }
  { // Chords worked out from the notes alone, against the ones the books give.
    let same1 = 0, n = 0, keys = 0; const root = c => c && /^([A-G][#b]?)(m(?!aj))?/.exec(c).slice(1).join(' '); for (const t of TUNES) { const s = tuneSong(t, 'duo'), r = suggestChords({ ...s, chords: [] }); keys += guessKey(s) === t.key; s.chords.forEach((c, i) => { n++; same1 += root(c) === root(r.chords[i]); }); }
    check(same1 / n > 0.73 && keys >= 19, `suggested chords are the books’ own ${Math.round(same1 / n * 100)}% of the time, and the key is right for ${keys} tunes of ${TUNES.length}`);
    check(same(suggestChords(Score.blank()).chords, []) && same(keyChords('G').slice(0, 3), ['G', 'D', 'C']) && same(keyChords('Em').slice(0, 4), ['Em', 'D', 'Am', 'B']), 'no tune, no chords; and the chords of a key, the usual ones first');
    const c = n => chordNotes(n) && [chordNotes(n)[0] % 12, chordNotes(n)[1].map(m => m % 12).sort((a, b) => a - b)]; check(same(c('D/F#'), [6, [2, 6, 9]]) && same(c('Ebm7'), [3, [1, 6, 10]]) && same(c('Asus4'), [9, [2, 4, 9]]) && c('H') === null && c('__proto__') === null && chordNotes('Ebm7') === chordNotes('Ebm7'), 'any chord by name'); }
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
