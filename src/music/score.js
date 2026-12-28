// ---------- The score: a piece of music as plain facts, and MIDI files in and out ----------
// Like the engine, this never touches the page or makes a sound, so `tests/music.js` can run it in Node. The sounds are the
// Band and the window is the Music editor, both in the page script.
//
// A song: { v, id, name, bpm, feel, bar, bars, key, chords, band, sits, hits, tracks, updated }
//   feel: how a beat divides, 4 (a reel) or 3 (a jig); bar: beats in a bar; bars: how many bars; key: see KEYS, or ''.
//   chords: the chord on each beat ('' for none), or empty; band: which of the BANDS plays along ('' for none), and sits: which
//   of its players (counting from 1) have been sent home; hits: beats where the band stops for one big chord. The songbook's `withBand` writes what the rest play.
// A track: { inst, name, vol (0–100), pan (-50 left to 50 right), mute, solo, notes }, and for one of the band's players `part`
//   (which one) and `auto` (it's still the band's: it's written again whenever the tune or the chords change).
// A note: { t, d, m, v }: when it starts and how long it lasts, in ticks (BEAT to a beat); its pitch, as MIDI counts them (60
//   is middle C; on the drums, which drum); how hard it's played, 1–127.
// Songs are never changed in place: an edit makes a new one that shares what didn't change, so undo is a list of songs.
const Score = (() => {
  const BEAT = 480, MAX = { tracks: 16, bars: 400, notes: 20000, name: 60 };
  // `prog` is the instrument's number in General MIDI, the list every MIDI program shares; lo and hi are the notes it plays well.
  const INSTRUMENTS = {
    fiddle: { name: 'Fiddle', group: 'Strings', prog: 40, lo: 55, hi: 100 }, cello: { name: 'Cello', group: 'Strings', prog: 42, lo: 36, hi: 76 }, strings: { name: 'String section', group: 'Strings', prog: 48, lo: 36, hi: 96 },
    guitar: { name: 'Guitar', group: 'Plucked', prog: 25, lo: 40, hi: 84 }, mandolin: { name: 'Mandolin', group: 'Plucked', prog: 25, lo: 55, hi: 93 }, banjo: { name: 'Banjo', group: 'Plucked', prog: 105, lo: 48, hi: 86 }, harp: { name: 'Harp', group: 'Plucked', prog: 46, lo: 36, hi: 96 },
    piano: { name: 'Piano', group: 'Keys', prog: 0, lo: 24, hi: 105 }, accordion: { name: 'Accordion', group: 'Keys', prog: 21, lo: 41, hi: 93 }, organ: { name: 'Organ', group: 'Keys', prog: 19, lo: 36, hi: 96 }, harpsichord: { name: 'Harpsichord', group: 'Keys', prog: 6, lo: 36, hi: 89 }, bells: { name: 'Bells', group: 'Keys', prog: 9, lo: 60, hi: 103 },
    flute: { name: 'Flute', group: 'Winds', prog: 73, lo: 60, hi: 98 }, whistle: { name: 'Tin whistle', group: 'Winds', prog: 72, lo: 72, hi: 103 }, clarinet: { name: 'Clarinet', group: 'Winds', prog: 71, lo: 50, hi: 91 }, oboe: { name: 'Oboe', group: 'Winds', prog: 68, lo: 58, hi: 88 }, pipes: { name: 'Bagpipes', group: 'Winds', prog: 109, lo: 55, hi: 86 },
    trumpet: { name: 'Trumpet', group: 'Horns', prog: 56, lo: 54, hi: 86 }, sax: { name: 'Saxophone', group: 'Horns', prog: 65, lo: 49, hi: 85 }, horn: { name: 'French horn', group: 'Horns', prog: 60, lo: 41, hi: 77 }, trombone: { name: 'Trombone', group: 'Horns', prog: 57, lo: 34, hi: 72 }, tuba: { name: 'Tuba', group: 'Horns', prog: 58, lo: 26, hi: 60 }, brass: { name: 'Brass section', group: 'Horns', prog: 61, lo: 41, hi: 84 },
    bass: { name: 'Upright bass', group: 'Bass and drums', prog: 32, lo: 28, hi: 60 }, ebass: { name: 'Electric bass', group: 'Bass and drums', prog: 33, lo: 28, hi: 60 }, drums: { name: 'Drums', group: 'Bass and drums', prog: 0, lo: 35, hi: 81 },
    choir: { name: 'Choir', group: 'Voices and synths', prog: 52, lo: 43, hi: 86 }, lead: { name: 'Synth lead', group: 'Voices and synths', prog: 80, lo: 36, hi: 96 }, pad: { name: 'Synth pad', group: 'Voices and synths', prog: 89, lo: 36, hi: 90 },
  };
  // The drums, by General MIDI's numbers. The kit is what the grid always shows, top to bottom; the others show when a file has them.
  const KIT = [[49, 'Crash cymbal'], [51, 'Ride cymbal'], [46, 'Open hi-hat'], [42, 'Closed hi-hat'], [54, 'Tambourine'], [70, 'Shaker'], [56, 'Cowbell'], [76, 'Woodblock'], [39, 'Clap'], [50, 'High tom'], [47, 'Middle tom'], [45, 'Low tom'], [37, 'Side stick'], [38, 'Snare'], [36, 'Kick drum']];
  const MORE_DRUMS = { 35: 'Low kick drum', 40: 'Snare 2', 41: 'Floor tom', 43: 'Floor tom 2', 44: 'Hi-hat pedal', 48: 'Middle tom 2', 52: 'China cymbal', 53: 'Ride bell', 55: 'Splash cymbal', 57: 'Crash cymbal 2', 58: 'Vibraslap', 59: 'Ride cymbal 2', 60: 'High bongo', 61: 'Low bongo', 62: 'Muted conga', 63: 'High conga', 64: 'Low conga', 65: 'High timbale', 66: 'Low timbale', 67: 'High agogo', 68: 'Low agogo', 69: 'Cabasa', 71: 'Short whistle', 72: 'Long whistle', 73: 'Short guiro', 74: 'Long guiro', 75: 'Claves', 77: 'Low woodblock', 78: 'Muted cuica', 79: 'Open cuica', 80: 'Muted triangle', 81: 'Triangle' };
  const DRUMS = { ...MORE_DRUMS, ...Object.fromEntries(KIT) };
  const KEYS = {};   // 'D' or 'Em': { sharps (− for flats), minor, notes: the seven it uses, 0 being C }
  for (const [names, minor] of [['Cb Gb Db Ab Eb Bb F C G D A E B F# C#', false], ['Ab Eb Bb F C G D A E B F# C# G# D# A#', true]]) names.split(' ').forEach((n, i) => {
    const sharps = i - 7, major = ((sharps * 7) % 12 + 12) % 12;
    KEYS[n + (minor ? 'm' : '')] = { sharps, minor, notes: [0, 2, 4, 5, 7, 9, 11].map(x => (major + x) % 12) };
  });
  const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  // A chord's name: a root, what kind of chord, and another note in the bass if it has one (D/F#).
  const CHORD = /^([A-G][#b]?)(maj7|m7|m|7|6|dim|sus4|\+|5)?(?:\/([A-G][#b]?))?$/;
  const noteName = (m, key) => (KEYS[key] && KEYS[key].sharps < 0 ? FLAT : SHARP)[m % 12] + (Math.floor(m / 12) - 1);

  const clamp = (x, a, b, or = a) => { x = Number(x); return Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : or; };
  const words = (s, or = '') => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX.name) || or;
  const barOf = s => s.bar * BEAT, endOf = s => s.bars * barOf(s), beatsOf = s => s.bars * s.bar;
  const byTime = (a, b) => a.t - b.t || a.m - b.m;
  const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const track = (inst, more = {}) => ({ inst, name: INSTRUMENTS[inst].name, vol: 80, pan: 0, mute: false, solo: false, notes: [], ...more });
  const blank = (more = {}) => ({ v: 1, id: newId(), name: 'New tune', bpm: 108, feel: 4, bar: 2, bars: 32, key: '', chords: [], band: '', sits: [], hits: [], tracks: [track('fiddle')], updated: Date.now(), ...more });
  // Anything that claims to be a song (from the device's storage or somebody's file), made safe: every number in range, nothing extra.
  function tidy(s) {
    if (!s || typeof s !== 'object' || !Array.isArray(s.tracks)) return null;
    const out = blank({ id: typeof s.id === 'string' && /^[\w-]{1,40}$/.test(s.id) ? s.id : newId(), name: words(s.name, 'Untitled tune'), bpm: Math.round(clamp(s.bpm, 20, 400, 108) * 100) / 100, feel: +s.feel === 3 ? 3 : 4, bar: Math.round(clamp(s.bar, 1, 12, 2)), bars: Math.round(clamp(s.bars, 1, MAX.bars, 32)), key: Object.hasOwn(KEYS, s.key) ? s.key : '', updated: clamp(s.updated, 0, 8e15, 0) });
    if (Array.isArray(s.hits)) out.hits = [...new Set(s.hits.slice(0, 2000).map(n => Math.round(clamp(n, -1, beatsOf(out), -1))))].filter(b => b >= 0 && b < beatsOf(out)).sort((a, b) => a - b);
    let room = MAX.notes; const end = endOf(out);
    if (Array.isArray(s.chords) && s.chords.some(Boolean)) out.chords = Array.from({ length: beatsOf(out) }, (_, i) => (typeof s.chords[i] === 'string' && s.chords[i].length < 12 && CHORD.test(s.chords[i]) ? s.chords[i] : '')); if (!out.chords.some(Boolean)) out.chords = [];
    if (typeof s.band === 'string' && /^[a-z]{1,16}$/.test(s.band)) out.band = s.band;
    if (Array.isArray(s.sits)) out.sits = [...new Set(s.sits.slice(0, 16).map(n => Math.round(clamp(n, 0, 16, 0))))].filter(Boolean);
    out.tracks = s.tracks.slice(0, MAX.tracks).filter(t => t && typeof t === 'object').map(t => {
      const inst = Object.hasOwn(INSTRUMENTS, t.inst) ? t.inst : 'piano', notes = [];
      for (const n of Array.isArray(t.notes) ? t.notes : []) {
        if (!n || room <= 0) continue;
        const q = { t: Math.round(clamp(n.t, -1, 1e9, -1)), d: Math.round(clamp(n.d, 1, 1e9, 1)), m: Math.round(clamp(n.m, 0, 127, 60)), v: Math.round(clamp(n.v, 1, 127, 90)) };
        if (q.t < 0 || q.t >= end) continue;
        q.d = Math.min(q.d, end - q.t); notes.push(q); room--;
      }
      return { inst, name: words(t.name, INSTRUMENTS[inst].name), vol: Math.round(clamp(t.vol, 0, 100, 80)), pan: Math.round(clamp(t.pan, -50, 50, 0)), mute: !!t.mute, solo: !!t.solo, notes: notes.sort(byTime), ...(t.part > 0 && t.part <= 16 ? { part: Math.round(t.part), auto: !!t.auto } : {}) };
    });
    return out;
  }
  // Which tracks are heard: not the muted ones, and if any are on their own (solo), only those.
  const heard = s => { const solo = s.tracks.some(t => t.solo); return s.tracks.map(t => (solo ? t.solo : !t.mute)); };

  // ----- MIDI files -----
  // The nearest instrument here to each of General MIDI's 128, eight to a family.
  const NEAREST = ('piano piano piano piano piano piano harpsichord harpsichord|bells bells bells bells bells bells bells harp|organ organ organ organ organ accordion accordion accordion|guitar guitar guitar guitar guitar guitar guitar guitar|bass ebass ebass ebass ebass ebass ebass ebass|'
    + 'fiddle fiddle cello cello strings harp harp bass|strings strings strings strings choir choir choir brass|trumpet trombone tuba trumpet horn brass brass brass|sax sax sax sax oboe oboe oboe clarinet|whistle flute flute flute flute flute whistle flute|'
    + 'lead lead lead lead lead lead lead lead|pad pad pad pad pad pad pad pad|pad pad pad pad pad pad pad pad|guitar banjo banjo harp bells pipes fiddle oboe|bells bells bells bells bass bass bass bass|pad pad pad pad pad pad pad pad').split(/[ |]/);
  // Our own mark in a file (a "sequencer-specific" event, which other programs skip), so that what MIDI has no number for comes
  // back as it was: a mandolin, a muted track, bars left empty at the end.
  const OWN = 'folk-dance-simulator:';

  function toMidi(s) {
    // A jig is written the way musicians write one: a beat is a dotted quarter note, in 6/8.
    const jig = s.feel === 3, beat = jig ? 720 : 480, at = t => Math.round(t * beat / BEAT), end = at(endOf(s)), utf = x => [...new TextEncoder().encode(x)];
    const varlen = n => { const b = [n & 127]; while ((n >>= 7) > 0) b.unshift((n & 127) | 128); return b; };
    const meta = (k, b) => [0xff, k, ...varlen(b.length), ...b], u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
    const chunk = events => {   // events: [when, order, bytes]
      events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const out = []; let now = 0;
      for (const [t, , b] of events) { for (const x of varlen(t - now)) out.push(x); for (const x of b) out.push(x); now = t; }
      for (const x of [...varlen(Math.max(0, end - now)), ...meta(0x2f, [])]) out.push(x);
      return [77, 84, 114, 107, ...u32(out.length), ...out];
    };
    const us = Math.round(60e6 / (s.bpm * (jig ? 1.5 : 1))), K = KEYS[s.key];
    const head = [[0, 0, meta(3, utf(s.name))], [0, 1, meta(0x7f, [0x7d, ...utf(OWN + 'song')])], [0, 2, meta(0x51, [us >> 16 & 255, us >> 8 & 255, us & 255])], [0, 3, meta(0x58, [jig ? s.bar * 3 : s.bar, jig ? 3 : 2, jig ? 36 : 24, 8])]];
    if (K) head.push([0, 4, meta(0x59, [K.sharps & 255, K.minor ? 1 : 0])]);
    if (s.chords.length) head.push([0, 5, meta(0x7f, [0x7d, ...utf(OWN + 'chords:' + s.chords.join(' '))])]);
    if (s.hits.length) head.push([0, 7, meta(0x7f, [0x7d, ...utf(OWN + 'hits:' + s.hits.join())])]);
    if (s.band) head.push([0, 6, meta(0x7f, [0x7d, ...utf(`${OWN}band:${s.band}:${s.sits.join()}`)])]);
    const chunks = [chunk(head)]; let next = 0;
    for (const t of s.tracks) {
      const drums = t.inst === 'drums', ch = drums ? 9 : (next === 9 ? ++next : next); if (!drums) next = (next + 1) % 16;
      const ev = [[0, 0, meta(3, utf(t.name))], [0, 1, meta(0x7f, [0x7d, ...utf(OWN + t.inst + (t.mute ? ':muted' : '') + (t.part ? `:${t.auto ? 'auto' : 'part'}${t.part}` : ''))])], [0, 2, [0xc0 | ch, INSTRUMENTS[t.inst].prog]], [0, 3, [0xb0 | ch, 7, Math.round(t.vol * 1.27)]], [0, 4, [0xb0 | ch, 10, Math.max(0, Math.min(127, Math.round(64 + t.pan * 1.28)))]]];
      // (The same note can't sound twice at once: the first stops where the next begins.)
      const next1 = {}; const notes = [...t.notes].sort(byTime), stop = notes.map(n => n.t + n.d);
      for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i], q = next1[n.m]; if (q != null && q > n.t) stop[i] = Math.min(stop[i], q); next1[n.m] = n.t; }
      notes.forEach((n, i) => { const on = at(n.t), off = Math.max(on + 1, at(stop[i])); ev.push([on, 6, [0x90 | ch, n.m, n.v]], [off, 5, [0x80 | ch, n.m, 0]]); });
      chunks.push(chunk(ev));
    }
    return Uint8Array.from([77, 84, 104, 100, 0, 0, 0, 6, 0, 1, chunks.length >> 8, chunks.length & 255, 480 >> 8, 480 & 255].concat(...chunks));
  }

  // Reads a MIDI file: { song, said: what had to be changed, in plain words }. Throws an Error with a plain message if it can't.
  function fromMidi(bytes, fileName = '') {
    const B = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), NOT = 'This isn’t a MIDI file, or it’s damaged.';
    const tag = p => String.fromCharCode(...B.subarray(p, p + 4)), u16 = p => B[p] << 8 | B[p + 1], u32 = p => (B[p] << 24 | B[p + 1] << 16 | B[p + 2] << 8 | B[p + 3]) >>> 0;
    const text = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return String.fromCharCode(...b.subarray(0, 200)); } };
    let p = 0; if (tag(0) === 'RIFF') { while (p < Math.min(B.length, 4096) && tag(p) !== 'MThd') p++; }
    if (B.length < 22 || tag(p) !== 'MThd') throw new Error(NOT);
    const format = u16(p + 8), div = u16(p + 12), said = []; p += 8 + u32(p + 4);
    // Read each track's events, with times in the file's own ticks.
    const parts = [], tempos = [], sigs = []; let key = null, title = '', own = false, last = 0, cut = false, offset = 0; const also = {};
    for (let k = 0; p + 8 <= B.length && k < 1000; k++) {
      const name = tag(p), len = u32(p + 4), stop = Math.min(B.length, p + 8 + len); if (p + 8 + len > B.length && name === 'MTrk') cut = true; p += 8;
      if (name !== 'MTrk') { p = stop; continue; }
      let t = offset, status = 0, label = '', mine = ''; const chans = {};
      const chan = c => chans[c] || (chans[c] = { c, prog: 0, vol: 100, pan: 64, set: {}, notes: [], on: {}, pedal: false, held: [] });
      const finish = (n, when) => { n.d = Math.max(1, when - n.t); };
      const read = () => { let n = 0, b, i = 0; do { b = B[p++]; n = n * 128 + (b & 127); } while (b & 128 && p < stop && ++i < 4); return n; };
      while (p < stop) {
        t += read(); if (p >= stop) break;
        let b = B[p]; if (b & 128) { p++; if (b < 0xf0) status = b; } else { b = status; if (!b) throw new Error(NOT); }
        if (b === 0xff) {
          const kind = B[p++], n = read(), d = B.subarray(p, Math.min(stop, p + n)); p += n;
          if (kind === 3 && !label) label = words(text(d)); else if (kind === 0x51 && d.length > 2) tempos.push([t, d[0] << 16 | d[1] << 8 | d[2]]);
          else if (kind === 0x58 && d.length > 1) sigs.push([t, d[0], 2 ** d[1]]); else if (kind === 0x59 && d.length > 1 && !key) key = [d[0] << 24 >> 24, d[1]];
          else if (kind === 0x7f && d[0] === 0x7d && text(d.subarray(1)).startsWith(OWN)) { const q = text(d.subarray(1)).slice(OWN.length); own = true; if (q.startsWith('chords:')) also.chords = q.slice(7).split(' '); else if (q.startsWith('hits:')) also.hits = q.slice(5).split(',').map(Number); else if (q.startsWith('band:')) { const [, band, sits] = q.split(':'); also.band = band; also.sits = (sits || '').split(',').map(Number); } else mine = q; } else if (kind === 0x2f) break;
          continue;
        }
        if (b === 0xf0 || b === 0xf7) { const n = read(); p += n; continue; }
        if (b > 0xf0) continue;
        const c = chan(b & 15), a = B[p++], v = (b & 0xe0) === 0xc0 ? 0 : B[p++], op = b >> 4;
        if (op === 9 && v) { const n = { t, d: 0, m: a & 127, v: v & 127 }; (c.on[n.m] || (c.on[n.m] = [])).push(n); c.notes.push(n); }
        else if (op === 8 || op === 9) { const n = (c.on[a] || []).shift(); if (n) { if (c.pedal) c.held.push(n); else finish(n, t); } }
        else if (op === 12) { if (!c.notes.length) c.prog = a & 127; else if ((a & 127) !== c.prog) c.changed = true; }
        else if (op === 11 && (a === 7 || a === 10)) { const w = a === 7 ? 'vol' : 'pan'; if (!c.set[w]) { c[w] = v; c.set[w] = c.notes.length > 0; } }
        else if (op === 11 && a === 64) { c.pedal = v >= 64; if (!c.pedal) for (const n of c.held.splice(0)) finish(n, t); }   // (the piano's pedal: notes last until it comes up)
        else if (op === 14 && (v !== 64 || a)) c.bent = true;
      }
      p = stop; last = Math.max(last, t);
      for (const c of Object.values(chans)) { for (const n of [...Object.values(c.on).flat(), ...c.held]) finish(n, t); if (c.notes.length || mine) parts.push({ ...c, label, mine }); }
      if (!Object.keys(chans).length && label && !title) title = label;
      if (format === 2) offset = t;
    }
    if (cut) said.push('The end of the file is missing, so this is as much as could be read.');
    if (!parts.some(q => q.notes.length) && !own) throw new Error('There are no notes in this file.');
    // Beats and bars. The beat is what a dancer steps to: a quarter note in 2/4 and 4/4, a dotted quarter in 6/8, a half note in 2/2.
    sigs.sort((a, b) => a[0] - b[0]); tempos.sort((a, b) => a[0] - b[0]);
    const [, num, den] = sigs[0] || [0, 4, 4], jig = den === 8 && num % 3 === 0, beatQ = jig ? 1.5 : 4 / den, bar = jig ? num / 3 : num;
    // (Rarely, a file counts in film frames, not beats: then its tempo is ours to choose, and time is kept.)
    const smpte = div & 0x8000, perQ = smpte ? (256 - (div >> 8)) * (div & 255) / 2 : div || 480, first = tempos.length && !smpte ? tempos : [[0, 500000]];
    if (first[0][0] > 0) first.unshift([0, 500000]);
    // The tempo is the one that lasts longest.
    const spans = first.map(([t, us], i) => [us, (i + 1 < first.length ? first[i + 1][0] : Math.max(last, t + 1)) - t]), most = {}; for (const [us, n] of spans) most[us] = (most[us] || 0) + n;
    const us = +Object.entries(most).sort((a, b) => b[1] - a[1])[0][0] || 500000;
    if (spans.some(([u, n]) => n > 0 && Math.abs(u / us - 1) > 0.02)) said.push('It changes speed as it goes. Here it keeps to one tempo.');
    if (sigs.some(q => q[1] !== num || q[2] !== den)) said.push(`It changes meter. Here the bars are all like the first ones, ${num}/${den}.`);
    const f = BEAT / (perQ * beatQ), bpm = Math.round(60e6 / us / beatQ * 100) / 100;
    let ks = parts.map(q => ({ ...q, notes: q.notes.map(n => { const t = Math.round(n.t * f); return { t, d: Math.max(1, Math.round((n.t + n.d) * f) - t), m: n.m, v: n.v }; }).sort(byTime) }));
    let thirds = 0, fourths = 0; for (const q of ks) for (const n of q.notes) { const x = n.t % BEAT / BEAT; if (Math.min(Math.abs(x - 1 / 3), Math.abs(x - 2 / 3)) < 0.03) thirds++; else if (Math.min(Math.abs(x - 0.25), Math.abs(x - 0.75)) < 0.03) fourths++; }
    const asInst = q => { const [i] = q.mine.split(':'); return Object.hasOwn(INSTRUMENTS, i) ? i : q.c === 9 ? 'drums' : NEAREST[q.prog] || 'piano'; };
    const near = new Set();
    let tracks = ks.map(q => { const inst = asInst(q); if (!q.mine && inst !== 'drums' && INSTRUMENTS[inst].prog !== q.prog) near.add(INSTRUMENTS[inst].name); return { ...track(inst), name: q.label || INSTRUMENTS[inst].name, vol: Math.round(q.vol / 1.27), pan: Math.max(-50, Math.min(50, Math.round((q.pan - 64) / 1.28))), mute: /:muted/.test(q.mine), notes: q.notes, ...((m => m && { part: +m[2], auto: m[1] === 'auto' })(/:(auto|part)(\d+)/.exec(q.mine)) || {}) }; });
    if (near.size) said.push(`Some of its instruments aren’t in this band, so the nearest ones play: ${[...near].join(', ')}.`);
    if (ks.some(q => q.changed)) said.push('Some of its tracks change instrument halfway. Here each track keeps its first one.');
    if (ks.some(q => q.bent)) said.push('It slides between some notes. Here they’re played straight.');
    // Too many tracks: those with the same instrument are put together first.
    if (tracks.length > MAX.tracks) {
      const by = new Map(); for (const t of tracks) { const q = by.get(t.inst); if (q) q.notes = q.notes.concat(t.notes); else by.set(t.inst, { ...t }); }
      const had = tracks.length; tracks = [...by.values()].sort((a, b) => b.notes.length - a.notes.length); const over = tracks.length - MAX.tracks;
      said.push(`It has ${had} tracks, so those with the same instrument were put together${over > 0 ? `, and the ${over === 1 ? 'one' : over} with the fewest notes left out` : ''}.`); tracks = tracks.slice(0, MAX.tracks);
    }
    const B1 = clamp(bar, 1, 12, 4), end = Math.max(1, ...tracks.flatMap(t => t.notes.length ? [t.notes.reduce((a, n) => Math.max(a, n.t + n.d), 0)] : [])), whole = Math.round(last * f);
    // (A last note let go a hair late doesn't make another bar.)
    const want = Math.max(1, Math.ceil(((own ? Math.max(whole, end) : end) - 20) / (B1 * BEAT))), bars = Math.min(MAX.bars, want), count = tracks.reduce((a, t) => a + t.notes.filter(n => n.t < bars * B1 * BEAT).length, 0);
    if (want > bars) said.push(`It’s ${want} bars long. Only the first ${bars} fit here.`);
    if (count > MAX.notes) said.push(`It has ${count.toLocaleString('en')} notes, and only the first ${MAX.notes.toLocaleString('en')} fit here.`);
    if (count > MAX.notes) { const cutAt = tracks.flatMap(t => t.notes.map(n => n.t)).sort((a, b) => a - b)[MAX.notes]; for (const t of tracks) t.notes = t.notes.filter(n => n.t < cutAt); }
    const mode = key && Object.keys(KEYS).find(k => KEYS[k].sharps === key[0] && KEYS[k].minor === (key[1] === 1));
    const song = tidy({ name: title || (parts.length === 1 && parts[0].label) || words(fileName.replace(/\.(midi?|kar|rmi)$/i, '').replace(/[_-]+/g, ' '), 'Untitled tune'), bpm, feel: jig || thirds > fourths ? 3 : 4, bar: B1, bars, key: mode || '', ...also, tracks, updated: Date.now() });
    if (!song.tracks.length) song.tracks.push(track('fiddle'));
    return { song, said };
  }

  // ----- A song small enough for a link -----
  // Numbers, seven bits to a byte, small ones first: each note as how far it is from the one before. A band's own parts aren't in it,
  // only who plays, because the songbook's `withBand` writes them again. Links people have sent depend on this order: never change it,
  // add a new kind (the first number) instead. 1 is a song. 2 is a medley: its own facts as text, then the songs of yours it plays.
  const Packer = () => { const b = [], q = { b, n(x) { x = Math.round(x); while (x > 127) { b.push(x % 128 + 128); x = Math.floor(x / 128); } b.push(x); }, z(x) { q.n(x < 0 ? -2 * x - 1 : 2 * x); }, s(t) { const u = new TextEncoder().encode(t); q.n(u.length); for (const x of u) b.push(x); } }; return q; };
  const Unpacker = b => { let i = 0; const q = { n() { let x = 0, k = 1; for (;;) { if (i >= b.length || k > 2 ** 43) throw Error('short'); const y = b[i++]; x += y % 128 * k; if (y < 128) return x; k *= 128; } }, z() { const x = q.n(); return x % 2 ? -(x + 1) / 2 : x / 2; }, s() { const n = q.n(); if (n > b.length - i) throw Error('short'); return new TextDecoder().decode(b.subarray(i, i += n)); }, many(most) { const n = q.n(); if (n > most) throw Error('long'); return n; } }; return q; };
  function packSong(s, q) {
    q.n(1); q.s(s.name); q.n(s.bpm * 100); q.n(s.feel); q.n(s.bar); q.n(s.bars); q.s(s.key); q.s(s.band); q.n(s.sits.length); s.sits.forEach(q.n); q.n(s.hits.length); s.hits.forEach((x, i) => q.n(x - (i ? s.hits[i - 1] : 0)));
    const runs = []; for (const c of s.chords) { const o = runs[runs.length - 1]; if (o && o[0] === c) o[1]++; else runs.push([c, 1]); } q.n(runs.length); for (const [c, n] of runs) { q.s(c); q.n(n); }
    q.n(s.tracks.length); for (const t of s.tracks) {
      q.s(t.inst); q.s(t.name === INSTRUMENTS[t.inst].name ? '' : t.name); q.n(t.vol); q.n(t.pan + 50); q.n((t.mute ? 1 : 0) + (t.solo ? 2 : 0) + (t.auto ? 4 : 0)); q.n(t.part || 0); if (t.auto) continue;
      const N = t.notes, gcd = (a, b) => (b ? gcd(b, a % b) : a), g = N.reduce((a, n) => gcd(gcd(a, n.t), n.d), 0) || 1, by = f => N.forEach((n, i) => f(n, N[i - 1] || { t: 0, d: 0, m: 60, v: 90 })); q.n(N.length); q.n(g);
      by((n, o) => q.n((n.t - o.t) / g)); by((n, o) => q.z((n.d - o.d) / g)); by((n, o) => q.z(n.m - o.m)); by((n, o) => q.z(n.v - o.v));
    }
  }
  function unpackSong(q) {
    if (q.n() !== 1) return null; const s = { name: q.s(), bpm: q.n() / 100, feel: q.n(), bar: q.n(), bars: q.n(), key: q.s(), band: q.s(), chords: [], updated: Date.now() }, few = (n, f) => Array.from({ length: q.many(n) }, f); s.sits = few(16, q.n); let at = 0; s.hits = few(5000, () => (at += q.n()));
    for (let k = q.many(5000); k > 0; k--) { const c = q.s(); for (let n = q.many(5000); n > 0 && s.chords.length < 5000; n--) s.chords.push(c); }
    s.tracks = few(MAX.tracks, () => { const t = { inst: q.s(), name: q.s(), vol: q.n(), pan: q.n() - 50 }, f = q.n(); t.mute = !!(f & 1); t.solo = !!(f & 2); t.auto = !!(f & 4); t.part = q.n(); t.notes = []; if (!t.name) delete t.name; if (t.auto) return t; const n = q.many(MAX.notes), g = q.n(), N = t.notes = Array.from({ length: n }, () => ({})); let x = 0; for (const o of N) o.t = (x += q.n()) * g; x = 0; for (const o of N) o.d = (x += q.z()) * g; x = 60; for (const o of N) o.m = x += q.z(); x = 90; for (const o of N) o.v = x += q.z(); return t; });
    return tidy(s);
  }
  // A song, or a medley with the songs it needs ([] if none), to bytes and back; null for anything that isn't one.
  function pack(s, songs) { const q = Packer(); if (!s.medley) packSong(s, q); else { q.n(2); q.s(JSON.stringify({ name: s.name, medley: s.medley })); q.n(songs.length); for (const x of songs) { q.s(x.id); packSong(x, q); } } return Uint8Array.from(q.b); }
  function unpack(bytes) {
    try { if (bytes[0] === 1) { const song = unpackSong(Unpacker(bytes)); return song && { song }; } const q = Unpacker(bytes); if (q.n() !== 2) return null; const medley = JSON.parse(q.s()), songs = Array.from({ length: q.many(12) }, () => { const id = q.s(), s = unpackSong(q); return s && { ...s, id: /^[\w-]{1,40}$/.test(id) ? id : s.id }; }); return songs.every(Boolean) ? { medley, songs } : null; } catch (e) { return null; }
  }
  return { pack, unpack, CHORD, BEAT, MAX, INSTRUMENTS, KIT, DRUMS, KEYS, noteName, words, track, blank, tidy, heard, barOf, endOf, beatsOf, byTime, newId, toMidi, fromMidi };
})();
