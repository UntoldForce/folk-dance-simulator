// ----- The band and the caller, on their stage at the top of the hall -----
// The people who play the song you hear, each with the instrument you hear them on, playing the notes as they sound. `playing`, from the app: { song, band, at, silent, intro }: the song, whose band it is (in BANDS), the beat it has
// come to, which of its tracks aren't heard just now, and, while the band counts the dancers in, the song that is ({ song, at }) instead. It's all worked out from the beat, so it stops, starts and goes back with the dance.
//   bandAt(b, t, on, caller, playing): what to draw. `b`: where the dancers are; `on`: from bandStage; `caller`: false when you're watching from the caller's place, so you're the caller.
const SHIRTS = ['#c9a15a', '#5fa88a', '#a06cc0', '#c4574b', '#4d7fb3', '#e3dccb', '#6d7f3a', '#d08a3c', '#3f4c66', '#b86a86'], KNOWN = id => (Object.hasOwn(PLAYERS, id) ? id : 'fiddle');
// The people for a song, with what each hand has to play. Kept with the song, since songs are never changed in place.
const troupes = new WeakMap();
function troupeOf({ song, band, silent = [] }) {
  const key = (band || '') + '|' + silent.join(), had = troupes.get(song); if (had && had.key === key) return had.all; const beats = Score.beatsOf(song), seen = {};
  const all = playersOf(song, band).flatMap(p => { const id = KNOWN(p.as || p.inst), kind = PLAYERS[id], heard = p.parts.filter(i => !silent.includes(i)), line = new Line(heard.flatMap(i => song.tracks[i].notes), beats), hands = handsOf(kind, heard.map(i => song.tracks[i].notes), beats);
    return [id, ...(kind.friends || [])].map((id, k, all) => { const n = seen[id] = (seen[id] || 0) + 1; return { id, kind: PLAYERS[id], inst: p.inst, n, line, hands, pan: song.tracks[p.parts[0]].pan + (k - (all.length - 1) / 2) * 12, look: lookOf(id, n, PLAYERS[id]) }; }); });
  troupes.set(song, { key, all }); return all;
}
// The left hand has the lower part, if there are two, or else the lower notes, if they're far enough apart.
function handsOf(kind, parts, beats) {
  const mean = l => l.reduce((s, n) => s + n.m, 0) / (l.length || 1); if (parts.length > 1) { const by = [...parts].sort((a, b) => mean(a) - mean(b)); return [new Line(by[0], beats), new Line(by.slice(1).flat(), beats)]; }
  const l = parts[0] || [], lo = l.reduce((m, n) => Math.min(m, n.m), 127), hi = l.reduce((m, n) => Math.max(m, n.m), 0); if (hi - lo < 22) return [new Line([], beats), new Line(l, beats)]; const mid = (lo + hi) / 2; return [new Line(l.filter(n => n.m < mid), beats), new Line(l.filter(n => n.m >= mid), beats)];
}
// The same player every time: whoever plays the banjo here always does. (No skirts sitting down, or behind something held against the legs.)
function lookOf(id, n, kind) {
  const own = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7), i = own + n * 31, lark = i % 2 === 0, L = outfit(i, lark); const legs = kind.sits || id === 'bass' || /gown|dress|long/.test(L.kind) && i % 3 ? { kind: 'trousers', bottom: PANTS[i % PANTS.length], bottomPat: 'plain' } : {};
  return outfit(i, lark, { top: SHIRTS[(own + n * 7) % SHIRTS.length], over: L.over === 'waistcoat' ? 'waistcoat' : 'none', head: L.head === 'crown' ? 'none' : L.head, ...legs });
}
const carried = (M, [x, y, z], a, s) => { const c = Math.cos(a) * s, n = Math.sin(a) * s, out = new Float32Array(BONES * 12); for (let i = 0; i < M.length; i += 12) for (let k = 0; k < 4; k++) { const X = M[i + k], Y = M[i + 4 + k]; out[i + k] = c * X - n * Y + (k === 3 ? x : 0); out[i + 4 + k] = n * X + c * Y + (k === 3 ? y : 0); out[i + 8 + k] = s * M[i + 8 + k] + (k === 3 ? z : 0); } return out; };
const asBones = frames => { const M = new Float32Array(frames.length * 12); frames.forEach((F, i) => { for (let r = 0; r < 3; r++) { M[i * 12 + r * 4] = F.X[r]; M[i * 12 + r * 4 + 1] = F.Y[r]; M[i * 12 + r * 4 + 2] = F.Z[r]; M[i * 12 + r * 4 + 3] = F.O[r]; } }); return M; };
const PLAIN = { threads: [1, 1, 1, 1, 1, 1], pat: [0, 0], arms: [], more: [], hair: null, skirt: null, dim: 0 };
// Somebody with something to play (or a caller), as things to draw. `place`: { at: [x, y, z], a }; `line` and `hands`: what they play; b: the beat.
function performer({ kind, look, line, hands, n = 1 }, b, place) {
  const s = look.s, phase = n * 1.7 + kind.id.length, beat = Math.cos(2 * Math.PI * b), hz0 = kind.sits ? kind.sits + 0.09 : 0; let lean0 = [0, 0], sway0 = 0, hz = hz0, c0 = null;
  // Time is kept with one foot: the heel stays down and the toes come up, and down again on the beat.
  const left = n % 2 === 1, tap = -0.3 * wave(1 - Math.abs(((b % 1) + 1) % 1 * 2 - 1)), stand = kind.sits ? { L: [0.43, 0.14], R: [0.4, -0.14] } : { L: [0.03, 0.12], R: [-0.02, -0.12] };
  const feet = (own, press = {}) => Object.fromEntries(['L', 'R'].map(h => { const [x, y] = (own || stand)[h], taps = press[h] === undefined && (h === 'L') === left; return [h, { x, y, a: (h === 'L' ? 1 : -1) * 0.2, up: 0, roll: taps ? tap : -(press[h] || 0), load: taps ? 0.2 : 0.8 }]; }));
  if (!hz) hz = hipsOver(0, 0, 0, 1, feet()) - 0.018 - 0.013 * beat;
  const p = { b, beat, line, hands, n, hz, back: () => { const o = c0(0, 0, 0); return frameOf(o, V3.sub(c0(1, 0, 0), o), V3.sub(c0(0, 0, 1), o)); }, slow: (beats, more = 0) => Math.sin(2 * Math.PI * b / beats + phase + more), chest: (lean, sway = 0) => { lean0 = lean; sway0 = sway; const C = chestOf({ x: 0, y: 0, a: 0, hz, lean, sway }); return (c0 = (x, y, z) => V3.add(V3.add(V3.add(C.W, C.X, x), C.Y, y), C.up, z)); } };
  const r = kind.play(p), f = { x: 0, y: 0, a: 0, z: 0, s: 1, girth: look.girth, feet: feet(r.feet, r.taps), hz, sway: sway0, lean: r.lean || lean0, gaze: r.gaze || 0, nod: r.nod, hipTurn: 0, hold: { L: r.L, R: r.R }, hands: Object.fromEntries(['L', 'R'].map(h => { const [x, y, z] = r[h].at; return [h, { x, y, z, w: 1 }]; })) };
  const M = new Float32Array(BONES * 12), still = place.at[2] > 0.1, put = M => carried(M, place.at, place.a, s); poseBones(M, f);
  bandMesh([kind.id, ...(r.also || []).map(([id]) => id), ...(kind.sits && !kind.stool ? ['chair'] : [])]);
  const W = put(M), out = [{ ...garments(look, look.top, W, { ...f, s, a: place.a }), more: [], dim: 0, still }];
  for (const [part, ...frames] of r.things) out.push({ ...PLAIN, M: put(asBones(frames)), C: paintOf(kind).C, parts: [part], made: true, still });
  for (const [id, part, ...frames] of [...(r.also || []), ...(kind.sits && !kind.stool ? [['chair', 'chair', STANDING]] : [])]) out.push({ ...PLAIN, M: put(asBones(frames)), C: paintOf(PLAYERS[id]).C, parts: [part], made: true, still });
  return out;
}
const placesKept = { key: null, song: null, all: null };
function bandAt(b, t, on, caller = true, playing = null) {
  const cx = (b.minX + b.maxX) / 2, z = on ? on.z : 0.32, out = [], troupe = playing && playing.song ? troupeOf(playing) : [], turn = on ? on.turn : 0; bandMesh(['caller', ...troupe.map(p => p.kind.id)]);
  const key = on ? on.hall.key + '|' + on.y : '', K = placesKept; if (K.key !== key || K.troupe !== troupe) { if (troupe.length || K.key !== key) Object.assign(K, { key, troupe, all: bandPlaces(on, troupe) }); }
  const spot = (x, y) => on ? on.at(x + on.x, y + on.y) : [cx + x, b.maxY + 2.6 + y];
  if (!on) out.push({ ...PLAIN, M: carried(asBones([{ O: [0, 0, 0], X: [PLAIN_STAGE.x, 0, 0], Y: [0, (PLAIN_STAGE.y1 - PLAIN_STAGE.y0) / 2, 0], Z: [0, 0, 1] }]), [...spot(0, (PLAIN_STAGE.y0 + PLAIN_STAGE.y1) / 2), z], 0, 1), C: paintOf(PLAYERS.caller).C, parts: ['stage'], made: true, still: true });
  const now = playing ? playing.at : t, intro = playing && playing.intro, first = intro && (troupe.find(p => intro.song.tracks.some(q => q.inst === p.inst && q.notes.length)) || troupe[0]);
  troupe.forEach((p, i) => { const w = K.all[i]; if (!w) return; const [x, y] = spot(w.x, w.y);
    // (Before the dance, whoever counts it in plays the potatoes, and the rest are ready.)
    const who = !intro ? p : { ...p, ...introLines(intro.song, p === first) }; out.push(...performer(who, intro ? intro.at : now, { at: [x, y, z + w.z], a: w.a + turn })); });
  if (caller) { const [x, y] = spot(0, 0); out.push(...performer({ kind: PLAYERS.caller, look: CALLER_LOOK(), line: new Line([], 1), hands: [] }, t, { at: [x, y, z], a: -Math.PI / 2 + turn })); }
  return out;
}
const introLines = (song, plays) => { const kept = troupes.get(song) || troupes.set(song, {}).get(song), beats = Score.beatsOf(song); if (!kept.line) { const notes = song.tracks.flatMap(q => q.notes); Object.assign(kept, { line: new Line(notes, beats), none: new Line([], beats) }); kept.hands = handsOf({}, [notes], beats); } return plays ? { line: kept.line, hands: kept.hands } : { line: kept.none, hands: [kept.none, kept.none] }; };

// A folding chair, for those who sit.
instrument('chair', { paint: { metal: '#5d6068', seat: '#6e4a2c' }, shapes: k => k.part('chair', () => { k.block([-0.03, 0, 0.45], [0.19, 0.2, 0.012], 'seat').block([-0.255, 0, 0.8], [0.01, 0.2, 0.075], 'seat'); for (const s of [1, -1]) { k.tube([[0.15, s * 0.19, 0.45, 0.011], [-0.2, s * 0.19, 0.01, 0.011]], 'metal', { n: 5 }); k.tube([[-0.265, s * 0.19, 0.87, 0.011], [-0.2, s * 0.19, 0.46, 0.011], [0.17, s * 0.19, 0.01, 0.011]], 'metal', { n: 5 }); } }) });
// The caller, with a microphone: nobody's instrument, but made and held the same way.
let callerLook = null; const CALLER_LOOK = () => callerLook || (callerLook = outfit(11 * 13, false, { top: '#5fa88a' }));
instrument('caller', { room: [0.84, 0.84], paint: { metal: '#9aa0aa', dark: '#1d1d22', wood: '#8c4f29', card: '#f1ead9' }, shapes: k => {
  k.part('mic', () => k.round([0.36, 0, 0], [0, 0, 1], [[0, 0], [0, 0.13], [0.015, 0.13], [0.03, 0.013], [0.03, 0]], 'metal', { n: 12, soft: 0.3 }).tube([[0.36, 0, 0.02, 0.007], [0.36, 0, 1.44, 0.007]], 'metal').tube([[0.36, 0, 1.43, 0.012], [0.27, 0, 1.475, 0.014]], 'dark').ball([0.25, 0, 1.485], 0.026, 'metal', 7));
  k.part('card', () => k.block([0.05, 0, 0], [0.075, 0.052, 0.0015], 'card')); k.part('stage', () => k.block([0, 0, -0.16], [1, 1, 0.16], 'wood')); },
  play: p => { const wave1 = p.slow(8), lean = [0.02, 0.02 * p.slow(8)], c = p.chest(lean, 0.015 * p.slow(8)), H = c(0.26, 0.14, 0.2), F = frameOf(H, [0.5, -0.5, 0.25], [-0.8, 0, 0.6]); return { lean, sway: 0.015 * p.slow(8), gaze: 0.25 * p.slow(16), things: [['mic', STANDING], ['card', F]], L: press(on(F, 0.03, 0, 0), way(F, 0.7, -0.4, -0.1), way(F, 0, 0, 1), [-0.4, 0.6, -0.7]), R: grip(c(0.28 + 0.03 * p.beat, -0.27 - 0.05 * wave1, 0.1 + 0.05 * wave1), [0.75, -0.35, 0.45], [-0.25, 0.4, 0.9], [-0.4, -0.5, -0.75]) }; } });
