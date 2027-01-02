// ---------- Waltz Break! (December 2026, Ryan): a rhythm game, waltzing round the hall ----------
// The game itself (what to press, how good it was, and how everybody moves) is `Waltz`, in the script called waltzing. This is what you see, hear and press:
// the hall and its dancers in 3D (`View3D`, with people and a camera of its own), the steps coming toward you, and the band, which plays up as you dance well.
const waltz = (() => {
  const el = $('waltz'), ink = $('wzInk'), KEY = 'contra.waltz', B = Score.BEAT, me = { on: false, mode: '', beat: 0, bps: 2, g: null, party: null };
  const kept = (() => { const o = { tune: 'southwind', hall: '', level: 'easy', role: 'lark', band: '', speed: 1, view: 'auto', taps: true, delay: 0, crowd: 7, look: 1, best: {}, walked: false }; try { const k = JSON.parse(recall(KEY) || '{}'); for (const n in o) if (typeof k[n] === typeof o[n] && k[n] !== null) o[n] = k[n]; } catch (e) { /* nothing kept */ } { const now = { gentle: 'easy', flowing: 'medium', flying: 'hard' }; o.level = now[o.level] || o.level; for (const k of Object.keys(o.best)) { const [, id, l] = k.match(/^(.*) (\w+)$/) || []; if (now[l]) { o.best[`${id} ${now[l]}`] = o.best[k]; delete o.best[k]; } } }   // (what the levels were called at first)
    if (!Object.hasOwn(Waltz.LEVELS, o.level)) o.level = 'easy'; o.delay = Waltz.clamp(o.delay, -0.3, 0.5); return o; })(), keep = () => store(KEY, JSON.stringify(kept));
  me.kept = kept; const { clamp, mix, ease, turn } = Waltz, TAU = 2 * Math.PI, role = k => roleSet()[k === 'lark' ? 2 : 3], plural = (n, w) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;

  // ----- The tunes -----
  // Everything there is in bars of three: the songbook's pieces, and yours. A new one of either kind is on the list by itself.
  const pieces = () => PIECES.filter(t => t.bar === 3), mine = () => musicBox.all().filter(Waltz.isWaltz), tuneOf = v => (v.startsWith('song:') ? mine().find(s => 'song:' + s.id === v) : pieces().find(t => t.id === v)) || null;
  // How the band plays it. Its players all play all the time here (`on: null`), and who you hear depends on how the waltz is going: from the tune, the chords
  // and the bass to everyone (`layers`: how far along each of them comes in).
  const LAYER = { chuck: 0, boom: 0, low: 0, walk: 0, pump: 0, pick: 0, drums: 1, held: 2, roll: 2, drone: 2, harmony: 2, counter: 3, tune: 3, part: 0 };
  function songFor(v, band = '') {
    const t = tuneOf(v); if (!t) return null; let song, players = null;
    if (t.tracks) { song = t; players = BANDS[t.band] && BANDS[t.band].players; } else { const b = BANDS[band] || BANDS[t.band] || (t.players ? t : BANDS.small); players = b.players; song = arrange(t, { ...b, players: b.players.map(p => [p[0], p[1], { ...p[2], on: null }]) }); }
    let first = true; const layers = song.tracks.map(q => { const p = players && q.part && (q.auto || !t.tracks) && players[q.part - 1]; if (!p) return 0; if (p[1] === 'tune' && first) { first = false; return 0; } return LAYER[p[1]] || 0; });
    return { song, layers, band: t.tracks ? t.band : BANDS[band] ? band : BANDS[t.band] ? t.band : t.players ? '' : 'small', start: t.tracks ? songLayout(t).lead : tuneLayout(t).lead, name: t.name, about: t.tracks ? 'One of yours.' : `${t.by ? t.by + '. ' : ''}${t.about || ''}` };
  }

  // ----- The sound, and the time by it -----
  // The game goes by the sound's own clock. That clock moves in jumps, so it's followed by the page's; and what's heard now was sent out a moment ago
  // (`lag`: what the browser says, and what you've added to it).
  const sound = { desk: null, chans: [], taps: null, t0: 0, next: 0, was: 0, at: 0, timer: 0,
    get ac() { return music.ctx && music.ctx.state === 'running' ? music.ctx : null; }, lag() { const a = this.ac; return kept.delay + (a ? Math.min(0.4, (a.outputLatency || 0) || (a.baseLatency || 0)) : 0); },
    now(p = performance.now()) { return this.at + (p - this.was) / 1000; },
    follow() { const p = performance.now(), a = this.ac; let t = this.now(p); if (a) { const off = a.currentTime - t; t += Math.abs(off) > 0.08 ? off : off * 0.08; } this.at = t; this.was = p; },
    async wake() { startAudio(true); const a = music.ctx; if (a && a.state !== 'running') await Promise.race([a.resume().catch(() => {}), new Promise(ok => setTimeout(ok, 600))]); this.follow(); if (this.ac && (!this.desk || this.desk.ac !== a)) { this.desk = Band.desk(a, music.out, 1.5); this.taps = Band.channel(this.desk, 'drums', 62, 0); } return !!this.ac; },
    // Beat `beat` of the tune sounds at `t0 + beat / bps`.
    begin(beat) { this.follow(); this.t0 = this.now() + 0.12 - beat / me.bps; this.next = beat; this.joined = true; this.level = -1; clearInterval(this.timer); this.timer = setInterval(() => this.more(), 40); this.more(); },
    beat(p) { return (this.now(p) - this.lag() - this.t0) * me.bps; },
    more() { if (!this.ac || !me.tune || !/count|play/.test(me.mode)) return; this.follow(); const far = (this.now() + (document.hidden ? 1.2 : 0.3) - this.t0) * me.bps, end = me.read.end + 0.01, to = Math.min(far, end); if (to > this.next) { const a = Math.max(0, this.next), when = this.t0 + a / me.bps; if (to > a) { playSpan(me.tune.song, this.chans, a * B, to * B, when, me.bps * B, this.joined); this.joined = false; }
      for (let b = Math.ceil(this.next - 1e-6); b < to && b < me.go; b++) if (b >= me.from) this.tick(b, this.t0 + b / me.bps); this.next = to; } },
    tick(b, when) { const one = ((b - me.read.start) % 3 + 3) % 3 === 0; if (this.taps) Band.note(this.taps, one ? 76 : 77, when, 0.1, one ? 112 : 84); },
    // Who's playing: everyone whose layer has been reached.
    play(level) { if (level === this.level || !this.chans.length) return; this.level = level; me.tune.song.tracks.forEach((t, i) => this.chans[i].set(me.tune.layers[i] <= level ? t.vol : 0, t.pan)); },
    tap(kind, lane) { if (!kept.taps || !this.ac || !this.taps) return; const a = this.ac.currentTime; if (kind === 'miss') return; if (lane === 'H') Band.note(this.taps, 81, a, 0.1, kind === 'perfect' ? 64 : 44); else { Band.note(this.taps, 37, a, 0.1, kind === 'perfect' ? 84 : kind === 'other' || kind === 'stray' ? 30 : 60); if (kind === 'perfect') Band.note(this.taps, 36, a, 0.1, 58); } },
    clap() { if (!this.ac || !this.taps) return; const a = this.ac.currentTime + 0.2, r = Waltz.dice(5); for (let i = 0; i < 90; i++) { const u = r(); Band.note(this.taps, 39, a + 3.4 * u ** 0.8, 0.1, 26 + 50 * r() * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85))); } },
    stop() { clearInterval(this.timer); this.timer = 0; for (const c of this.chans) { c.stop(); setTimeout(() => c.close(), 400); } this.chans = []; if (this.taps) this.taps.stop(); } };
  me.sound = sound;

  // ----- The hall -----
  // Any hall in HALLS, as it is: where there's room to waltz is found by looking at what's built in it (up to head height), so a new hall needs nothing said about it.
  let three = null, room = null; const looked = new Map();
  function clearOf(hall) {
    const key = hall.key + '|' + (hall.side ? 1 : 0); if (looked.has(key)) return looked.get(key); const X = hall.W / 2, L = hall.L, S = 0.25, nx = Math.ceil(hall.W / S), ny = Math.ceil(L / S), taken = new Uint8Array(nx * ny), v = hall.v, top = 1.95, front = -(hall.h.apron || 0) - Math.max(0.5, (hall.h.band || 0) - (hall.h.apron || 0) + 0.9);
    // (And what's in the air, up to 5 meters, in blocks of 40 cm: lamps, beams and posts, for the camera to keep out of.)
    const A = 0.4, ax = Math.ceil(hall.W / A), ay = Math.ceil(L / A), air = new Uint16Array(ax * ay);
    const mark = (x, y, z) => { const i = Math.floor((x + X) / S), j = Math.floor((y + L) / S); if (z > 0.12 && z < top && i >= 0 && j >= 0 && i < nx && j < ny) taken[j * nx + i] = 1; const a = Math.floor((x + X) / A), b = Math.floor((y + L) / A), c = Math.floor((z - 0.8) / A); if (c >= 0 && c < 11 && a >= 0 && b >= 0 && a < ax && b < ay) air[b * ax + a] |= 1 << c; };
    for (const n in hall.groups) { if (n === 'lines') continue; const [from, count] = hall.groups[n]; for (let q = from; q < from + count; q += 3) { const P = [0, 1, 2].map(k => [v[(q + k) * 6], v[(q + k) * 6 + 1], v[(q + k) * 6 + 2]]), lo = Math.min(P[0][2], P[1][2], P[2][2]), hi = Math.max(P[0][2], P[1][2], P[2][2]); if (hi < 0.12 || lo > 5) continue; const far = Math.max(Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), Math.hypot(P[2][0] - P[0][0], P[2][1] - P[0][1]), Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1])), step = Math.max(1, Math.ceil(far / 0.2), Math.ceil((hi - lo) / 0.35));
      for (let a = 0; a <= step; a++) for (let b = 0; a + b <= step; b++) { const u = a / step, w = b / step; mark(P[0][0] + u * (P[1][0] - P[0][0]) + w * (P[2][0] - P[0][0]), P[0][1] + u * (P[1][1] - P[0][1]) + w * (P[2][1] - P[0][1]), P[0][2] + u * (P[1][2] - P[0][2]) + w * (P[2][2] - P[0][2])); } } }
    const solid = (x, y) => y > front || !!taken[clamp(Math.floor((y + L) / S), 0, ny - 1) * nx + clamp(Math.floor((x + X) / S), 0, nx - 1)], open1 = Waltz.clearing(-X, -L, X, 0, solid, S), ring = Waltz.around(-X, -L, X, 0, solid);
    const c = { box: ring && (!open1 || ring.size > open1.size * S * 1.12) ? ring : open1, solid, air: (x, y, z) => { const a = Math.floor((x + X) / A), b = Math.floor((y + L) / A), c = Math.floor((z - 0.8) / A); return a < 0 || b < 0 || a >= ax || b >= ay || (c >= 0 && c < 11 && (air[b * ax + a] >> c & 1) === 1); } }; looked.set(key, c); return c;
  }
  // The dance, as the 3D view wants one: nobody's moves are in it, because where everyone is gets worked out here.
  const floorOf = id => { const h = HALLS[id], x = h ? (h.beside ? 2 : Math.max(2, h.W / 2 - 2.2)) : 7, y = h ? 3 : 9; return { bounds: { minX: -x, maxX: x, minY: -y, maxY: y }, dancers: [], couples: [], calls: [], total: 1e9, kind: 'square waltz' }; };
  function enter(id) {
    // (A hall nobody has been in yet is fetched first. It's a plain floor until then, and if somebody's already waltzing, until they stop: see `rest`.)
    if (HALLS[id] && !HALLS[id].build) { parts.use(`hall-${id}`, () => { if (me.mode === 'setup' && kept.hall === id) rest(); }).catch(() => {}); id = 'plain'; }
    const c = floorOf(id), hall = hallPlace(id, c.bounds, c, settings.hallNight); let box = { x0: -6.8, x1: 6.8, y0: -8.8, y1: 8.8 }, walls = { x0: -11, x1: 11, y0: -13, y1: 11, z: 8 }, solid = null, air = null;
    if (hall) { const f = clearOf(hall), k = f.box || { x0: -3, x1: 3, y0: -hall.L / 2 - 3, y1: -hall.L / 2 + 3 }, O = hall.at(0, 0), I = hall.at(1, 0), J = hall.at(0, 1), back = (x, y) => [(x - O[0]) * (I[0] - O[0]) + (y - O[1]) * (I[1] - O[1]), (x - O[0]) * (J[0] - O[0]) + (y - O[1]) * (J[1] - O[1])], p = hall.at(k.x0, k.y0), q = hall.at(k.x1, k.y1), a = hall.at(-hall.W / 2, -hall.L), b = hall.at(hall.W / 2, 0); box = { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]) }; walls = { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]), z: hall.H }; solid = (x, y) => f.solid(...back(x, y)); air = (x, y, z) => f.air(...back(x, y), z); }
    room = { id, c, hall, box, walls, solid, air }; me.room = room;
  }
  // Who's dancing: you and your partner first. If you've made dancers of your own (`folks`), your Primary and your Favorite Partner are the two.
  function gather(start, seed) {
    const p = me.party = Waltz.party(room.box, { others: kept.crowd, start, seed, solid: room.solid }), c = room.c; c.dancers = p.couples.flatMap((k, i) => ['lark', 'robin'].map(r => ({ id: `${i + 1}${r === 'lark' ? 'L' : 'R'}`, num: i ? i * 2 + 7 : kept.look, role: r, couple: 'w' + i, line: 0 })));
    if (typeof folks !== 'undefined' && folks.seat) { try { const you = folks.primary(), them = folks.partner(), lark = kept.role === 'lark'; folks.seat(c, { '1L': lark ? you : them, '1R': lark ? them : you }); } catch (e) { console.error('Your dancers could not come to the waltz:', e); } }
    c.dancers.forEach(d => { d.look = null; }); cam.set = false; prints.length = 0;
  }
  const lookOf = d => (d.look && d.v === WARDROBE.v ? d.look : (d.v = WARDROBE.v, d.look = wearing(d)));
  // Everybody at a beat, for `View3D`.
  function people(t) {
    const p = me.party, out = [], g = me.g, trip = g && me.mode === 'play' ? t - g.trip : 99, wob = trip < 2.4 ? 0.075 * Math.sin(trip * 7) * Math.exp(-trip * 1.6) : 0;
    p.couples.forEach((k, i) => {
      const two = (lookOf(room.c.dancers[i * 2]).s + lookOf(room.c.dancers[i * 2 + 1]).s) / 2, now = p.pose(k, t), was = p.pose(k, t - 0.35), up = p.rise(k, t);
      for (const [w, who] of ['lark', 'robin'].entries()) {
        const d = room.c.dancers[i * 2 + w], L = lookOf(d), s = L.s, q = now[who], b = was[who], feet = p.feet(k, t, who, q), skirt = !!DRAPE[L.kind], v = [(q.x - b.x) / 0.35, (q.y - b.y) / 0.35], spin = turn(q.a - b.a) / 0.35, a = q.a, ca = Math.cos(a), sa = Math.sin(a); if (!i && wob) { q.x -= sa * wob; q.y += ca * wob; q.lean[0] -= sa * wob * 1.6; q.lean[1] += ca * wob * 1.6; }
        for (const h of ['L', 'R']) { const f = feet[h]; f.roll = Math.max(f.roll, 0.36 * up * Math.min(1, f.load * 1.5)); }
        const hz = hipsOver(q.x, q.y, a, s, feet) - q.low + 0.012 * up, stride = clamp(((feet.R.x - feet.L.x) * ca + (feet.R.y - feet.L.y) * sa) * 0.4, -0.16, 0.16), hands = {};
        for (const [h, side] of [['L', 1], ['R', -1]]) { const m = q.hands[h], o = (skirt ? 0.3 : 0.25) * s, on = (0.05 + side * stride) * s, rest = [q.x - sa * side * o + ca * on, q.y + ca * side * o + sa * on, hz - 0.09 * s], u = m ? m.w : 0; hands[h] = { x: mix(rest[0], m ? m.x : 0, u), y: mix(rest[1], m ? m.y : 0, u), z: mix(rest[2], m ? m.z * (0.5 + 0.5 * two) : 0, u), w: 1 }; }
        const fast = Math.hypot(...v), trail = fast > 1e-6 ? 0.24 * Math.tanh(fast * 0.22 / 0.24) / fast : 0;
        out.push({ d, i: i * 2 + w, lark: !w, look: L, feet, hands, x: q.x, y: q.y, a, s, girth: L.girth, lean: q.lean, gaze: q.gaze, swing: stride * 0.5, hz, hipTurn: 0, sway: 0, hem: skirt ? { x: -v[0] * trail, y: -v[1] * trail, twist: clamp(-spin * 0.3, -0.9, 0.9), fly: Math.atan(0.2 * spin * spin) } : null });
      }
    });
    return out;
  }
  me.people = people;

  // Where your feet have been, on the floor in the light of how well they were placed: gold in time, paler otherwise. They fade behind you, and at the end
  // they're the map of your waltz.
  const prints = []; me.prints = prints;
  const SOLE = [[0.125, 0], [0.11, 0.032], [0.07, 0.045], [0.02, 0.038], [-0.005, 0.03], [-0.005, -0.03], [0.02, -0.038], [0.07, -0.045], [0.11, -0.032]], HEEL = [[-0.03, 0.028], [-0.075, 0.03], [-0.1, 0], [-0.075, -0.03], [-0.03, -0.028]];
  const TINT = { perfect: [1, 0.78, 0.25], good: [0.98, 0.95, 0.86], ok: [0.8, 0.84, 0.86], other: [0.62, 0.62, 0.68] };
  function print(n) {
    const p = me.party, k = p.couples[0], t = n.t + 0.03, now = p.pose(k, t), you = kept.role, them = you === 'lark' ? 'robin' : 'lark', foot = n.lane === 'A' ? null : n.lane;
    for (const who of [you, them]) { const F = p.feet(k, t, who, now[who]), h = foot ? (who === you ? foot : foot === 'L' ? 'R' : 'L') : F.L.load > F.R.load ? 'L' : 'R', f = F[h]; prints.push({ x: f.x, y: f.y, a: f.a, t: n.t, c: TINT[n.got] || TINT.ok, k: who === you ? 1 : 0.45 }); }
  }
  function paint(t) {
    const out = [], long = me.g ? 14 + 26 * me.g.flow : 20, put = (P, f, c, al) => { const co = Math.cos(f.a), s = Math.sin(f.a), at = ([x, y]) => [f.x + x * co - y * s, f.y + x * s + y * co, 0.011, ...c, al], V = []; for (let i = 0, j = P.length - 1; i <= j; i++, j--) { V.push(at(P[i])); if (i < j) V.push(at(P[j])); } if (out.length) out.push(...out.slice(-7), ...V[0]); for (const v of V) out.push(...v); };
    for (let i = Math.max(0, prints.length - 90); i < prints.length; i++) { const f = prints[i], age = t - f.t, al = f.k * 0.9 * clamp(1 - age / long, 0, 1); if (al > 0.02) { put(SOLE, f, f.c, al); put(HEEL, f, f.c, al); } }
    return out;
  }

  // ----- Where it's watched from -----
  // From inside the hall, moving with the two of you but never turning with them, so it doesn't make anybody dizzy: a slow look round the whole room as you go round it.
  // back: behind you, along the way everyone goes; in: toward the middle; up: how high. It changes with the phrases of the tune. In between two lanes and two couples,
  // so nobody walks through it; and when a couple comes between, it rises to look over them.
  const SHOTS = { middle: { back: 0.8, in: 4.5, up: 2.3 }, follow: { back: 4.6, in: 1.3, up: 2.15 }, ahead: { back: -4.5, in: 1.3, up: 2.05 }, wide: { back: 6, in: 5, up: 3.1 } }, ROUND = ['middle', 'follow', 'ahead', 'wide', 'follow', 'ahead'], cam = { set: false, shot: 'middle', was: null, k: 1 }, WAYS = [0, -0.4, 0.45, -0.7].flatMap(z => [1, 0.65, 1.35, 0.35].map(i => [z, i])), NEAR = [[0, 0, 0], [0.4, 0, 0], [-0.4, 0, 0], [0, 0.4, 0], [0, -0.4, 0], [0, 0, 0.35], [0, 0, -0.3]];
  function camera(t, dt, asp, high, side = 0) {
    const p = me.party.pose(me.party.couples[0], t), k = me.party.couples[0], u = me.party.unit(k, t), s = u.s + u.ds * clamp((t - u.t) / (u.bars * 3), 0, 1), c = [(p.lark.x + p.robin.x) / 2, (p.lark.y + p.robin.y) / 2], W = room.walls, slow = v => (cam.set ? 1 - Math.exp(-dt * v) : 1), tall = asp < 0.8, tan = tall ? 0.62 : 0.55;
    if (!cam.set) { cam.c = [...c]; cam.s = s; cam.k = 1; cam.was = null; cam.near = 1; cam.over = 0; cam.way = 0; cam.dz = 0; cam.di = 1; } cam.c[0] += (c[0] - cam.c[0]) * slow(2.6); cam.c[1] += (c[1] - cam.c[1]) * slow(2.6); cam.s += (s - cam.s) * slow(2);
    if (kept.view === 'still' || calm.matches) { cam.set = true; const e = [W.x0 + (W.x1 - W.x0) * 0.12, W.y0 + (W.y1 - W.y0) * 0.06, clamp(W.z - 0.6, 2.6, 4)], m = [(W.x0 + W.x1) / 2, mix(W.y0, W.y1, 0.6)], far = Math.hypot(m[0] - e[0], m[1] - e[1]); return { eye: e, at: [m[0], m[1], 1 - far * tan * high * 0.9], tan: tan * 1.15 }; }
    const phrase = Math.floor((t - (me.read ? me.read.start : 0)) / 24), want = kept.view === 'auto' ? ROUND[((phrase % ROUND.length) + ROUND.length) % ROUND.length] : kept.view in SHOTS ? kept.view : 'middle'; if (want !== cam.shot) { cam.was = cam.now || null; cam.shot = want; cam.k = 0; } cam.k = Math.min(1, cam.k + dt / 5);
    cam.near += ((/twirl|spins|goes|dip|sweetheart/.test(u.fig) ? 0.88 : 1) - cam.near) * slow(1.4); const S = SHOTS[want], e1 = ease(cam.k), shot = e => { if (!cam.was) return S; const a = cam.was, r0 = Math.hypot(a.back, a.in), r1 = Math.hypot(S.back, S.in), g = mix(Math.atan2(a.in, a.back), Math.atan2(S.in, S.back), e), d = mix(r0, r1, e); return { back: d * Math.cos(g), in: d * Math.sin(g), up: mix(a.up, S.up, e) }; }; cam.now = shot(e1);   // (from one to another it goes round you, on the inside)
    const z = cam.near * (tall ? 1.18 : 1), deep = Math.min(k.way.X, k.way.Y) * 1.15, least = tall ? 5.2 : 4.3;
    const place = (s1, c1, di, now = cam.now) => { const q = k.way.at(s1 - now.back * z), inn = Math.min(now.in * z * di, deep), e = [q[0] - Math.sin(q[2]) * inn, q[1] + Math.cos(q[2]) * inn], X = e[0] - c1[0], Y = e[1] - c1[1], d = Math.hypot(X, Y) || 1; if (d < least) { e[0] = c1[0] + X / d * least; e[1] = c1[1] + Y / d * least; } return [clamp(e[0], W.x0 + 0.5, W.x1 - 0.5), clamp(e[1], W.y0 + 0.5, W.y1 - 0.5)]; };   // (cutting a corner, it doesn't come too near)
    // Lamps, beams and posts: from a few places near where it wants to be, the one with the clearest look at you, now and in a moment. It goes there slowly, ahead of time.
    if (room.air) {
      const pace = u.ds / (u.bars * 3) * me.bps, over = 1.25 * cam.over, when = [0, 0.7, 1.5].map(v => { const s1 = cam.s + pace * v; return [s1, v ? k.way.at(s1) : cam.c, v ? shot(ease(Math.min(1, cam.k + v / 5))) : cam.now]; }); let best = 1e9, pick = 0, here = 0;
      WAYS.forEach(([dz, di], i) => { let cost = Math.abs(dz) * 0.7 + Math.abs(di - 1) * 0.9 - (i === cam.way ? 0.5 : 0); for (const [s1, c1, now] of when) { const e = place(s1, c1, di, now), h = Math.min(now.up + dz + over * (1 - 0.7 * clamp(-dz / 0.4, 0, 1)), W.z - 0.4), X = c1[0] - e[0], Y = c1[1] - e[1], far = Math.hypot(X, Y) || 1; for (const [a, b, g] of NEAR) if (room.air(e[0] + a, e[1] + b, h + g)) cost += 1.4; for (let d = 0.6; d < far - 0.9; d += 0.3) if (room.air(e[0] + X * d / far, e[1] + Y * d / far, h + (1.2 - h) * d / far)) cost += 0.35 + 1.1 * (1 - d / far); } if (cost < best) { best = cost; pick = i; } });
      { const e = place(cam.s, cam.c, cam.di), h = Math.min(cam.now.up + cam.dz + over, W.z - 0.4); for (const [a, b, g] of NEAR) here += room.air(e[0] + a, e[1] + b, h + g); }
      const rate = here ? 4.5 : 1.7; cam.way = pick; cam.dz += (WAYS[pick][0] - cam.dz) * slow(rate); cam.di += (WAYS[pick][1] - cam.di) * slow(rate);
    }
    const eye = place(cam.s, cam.c, cam.di); if (cam.set) { const X = eye[0] - cam.e[0], Y = eye[1] - cam.e[1], d = Math.hypot(X, Y), most = 2.6 * dt; if (d > most) { eye[0] = cam.e[0] + X / d * most; eye[1] = cam.e[1] + Y / d * most; } } cam.e = [eye[0], eye[1]];   // (never faster than a brisk walk)
    let over = 0; const X = cam.c[0] - eye[0], Y = cam.c[1] - eye[1], far = Math.hypot(X, Y) || 1; for (const o of me.party.couples.slice(1)) { const v = me.party.unit(o, t), [x, y] = o.way.at(v.s + v.ds * clamp((t - v.t) / (v.bars * 3), 0, 1)), along = ((x - eye[0]) * X + (y - eye[1]) * Y) / far, off = Math.abs((x - eye[0]) * Y - (y - eye[1]) * X) / far; if (along > -0.8 && along < far - 0.6) over = Math.max(over, 1 - ease((off - 0.7) / 1.3)); }
    cam.over += (over - cam.over) * slow(1.7); cam.set = true; eye.push(Math.min(cam.now.up + cam.dz + 1.25 * cam.over * (1 - 0.7 * clamp(-cam.dz / 0.4, 0, 1)), W.z - 0.4)); const w = k.way.at(cam.s)[2];
    return { eye, at: [cam.c[0] + Math.cos(w) * 0.4, cam.c[1] + Math.sin(w) * 0.4, 1 - Math.hypot(far, eye[2] - 1) * tan * high].map((v, i) => v + (side && i < 2 ? side * tan * asp * [-Y, X][i] : 0)), tan };
  }

  // ----- What's drawn over the hall -----
  const FD = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif', FB = '"Instrument Sans", system-ui, sans-serif', floats = [], big = { text: '', small: '', t: -9 }, rgba = (c, a) => `rgba(${rgb(c).join(',')},${a})`, GOLD = '#ffcf5a';
  const shout = (text, small = '', gold = false) => { Object.assign(big, { text, small, gold, t: performance.now() / 1000 }); };
  // The way the steps come: a strip of floor running away from you. at(x, z): x from -1 to 1 across it, z from 0 (here) to 1 (as far as you can see).
  function track(w, h) { const phone = w < 640, wide = phone ? Math.min(w * 0.94, 420) : Math.min(460, w * 0.42), y0 = h - (phone ? Math.max(118, h * 0.17) : Math.max(82, h * 0.13)), y1 = h * (phone ? 0.5 : 0.585), K = 1.7, end = 1 / (1 + K); return { phone, wide, y0, y1, at: (x, z) => { const s = 1 / (1 + K * z), u = (1 - s) / (1 - end); return [w / 2 + x * wide / 2 * mix(1, s, 0.9), y0 - (y0 - y1) * u, mix(1, s, 0.9)]; } }; }
  const LANES = { L: -0.62, H: 0, R: 0.62, A: 0 };
  function shoe(g, x, y, r, side, fill, line) {
    g.save(); g.translate(x, y); g.rotate(side * 0.12); g.scale(r * (side < 0 ? 1 : -1), r); const p = new Path2D('M-.12 -.98C.3 -1.02 .5 -.62 .46 -.2 .43 .08 .3 .2 .28 .38L-.3 .38C-.34 .16 -.52 -.02 -.52 -.36 -.52 -.72 -.4 -.95 -.12 -.98Z M-.27 .52L.27 .52C.32 .86 .2 1.02 0 1.02 -.2 1.02 -.32 .86 -.27 .52Z'); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = 2.2 / r; g.stroke(p); } g.restore();
  }
  function hand(g, x, y, r, fill, line) {   // (two hands meeting, going up)
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.86, y - r * 0.1); g.lineTo(x + r * 0.4, y - r * 0.1); g.lineTo(x + r * 0.4, y + r * 0.72); g.lineTo(x - r * 0.4, y + r * 0.72); g.lineTo(x - r * 0.4, y - r * 0.1); g.lineTo(x - r * 0.86, y - r * 0.1); g.closePath(); g.lineJoin = 'round'; if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = 2.2; g.stroke(); }
  }
  function hud(g, w, h, t) {
    const G = me.g, T = track(w, h), mineC = tokens[kept.role] || '#f08d72', any = Waltz.LEVELS[me.level].feet === 'any', ahead = Waltz.LEVELS[me.level].ahead, now = performance.now() / 1000, dark = 'rgba(12,16,20,';
    // The strip.
    { const a = T.at(-1, -0.3), b = T.at(1, -0.3), c = T.at(1, 1), d = T.at(-1, 1), f = g.createLinearGradient(0, T.y1, 0, T.y0); f.addColorStop(0, dark + '0)'); f.addColorStop(0.25, dark + '.62)'); f.addColorStop(1, dark + '.78)'); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = f; g.fill(); }
    const s0 = me.read.start, z = n => (n - t) / ahead; g.lineCap = 'round';
    for (let b = Math.ceil(t - 0.4); b < t + ahead; b++) { const one = ((b - s0) % 3 + 3) % 3, u = z(b); if (u < -0.08 || u > 1) continue; const p = T.at(-0.97, u), q = T.at(0.97, u), fade = Math.min(1, (1 - u) * 4); g.strokeStyle = `rgba(255,255,255,${(one ? 0.13 : 0.42) * fade})`; g.lineWidth = one ? 1 : 2.4 * p[2]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.fillStyle = `rgba(255,255,255,${(one ? 0.5 : 0.95) * fade})`; g.font = `${one ? 500 : 700} ${(one ? 13 : 19) * p[2]}px ${FD}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(String(one + 1), p[0] - 7, p[1]); }
    // Where to be in time.
    const beatNow = Math.max(0, 1 - ((t % 1) + 1) % 1 * 2.2), R = (T.phone ? 27 : 25), press = L => G && G.down[L];
    if (any) { const p = T.at(0, 0), on = press('A') || press('L') || press('R') || press('H'); g.strokeStyle = on ? mineC : `rgba(255,255,255,${0.7 + 0.3 * beatNow})`; g.lineWidth = 3; g.fillStyle = on ? rgba(mineC, 0.4) : dark + '.5)'; pill(g, p[0], p[1], T.wide * 0.4, R); g.fill(); g.stroke(); }
    else { for (const [L, side] of [['L', -1], ['R', 1]]) { const p = T.at(LANES[L], 0), on = press(L); g.beginPath(); g.arc(p[0], p[1], R * 1.32, 0, TAU); g.fillStyle = on ? rgba(mineC, 0.42) : dark + '.55)'; g.fill(); g.strokeStyle = on ? mineC : `rgba(255,255,255,${0.55 + 0.35 * beatNow})`; g.lineWidth = 2.4; g.stroke(); shoe(g, p[0], p[1], R * 0.86, side, null, `rgba(255,255,255,${on ? 1 : 0.6})`); }
      const p = T.at(0, 0), on = press('H'); g.fillStyle = on ? rgba(GOLD, 0.45) : dark + '.55)'; g.strokeStyle = on ? GOLD : `rgba(255,255,255,${0.45 + 0.3 * beatNow})`; g.lineWidth = 2.4; pill(g, p[0], p[1], R * 1.5, R); g.fill(); g.stroke(); hand(g, p[0], p[1], R * 0.62, null, `rgba(255,255,255,${on ? 1 : 0.5})`); }
    // What's coming, the far ones first.
    if (G) { const list = G.notes; let last = list.length - 1; while (last > 0 && list[last].t > t + ahead) last--; for (let i = last; i >= 0 && list[i].t + list[i].len > t - 1; i--) { const n = list[i], hold = n.len && n.by; if (n.got && !hold) continue; const x = LANES[n.lane], u0 = hold ? 0 : z(n.t), u = Math.max(-0.1, u0), p = T.at(x, u), fade = Math.min(1, (1 - u) * 5) * (u0 < 0 ? clamp(1 + u0 * 7, 0, 1) : 1), col = n.lane === 'H' ? GOLD : mineC; if (fade <= 0 || u > 1) continue; g.globalAlpha = fade;
      if (n.len) { const e = clamp(z(n.t + n.len), 0, 1), k = n.lane === 'A' ? 0.34 : n.lane === 'H' ? 0.12 : 0.13, A = T.at(x - k, u), B1 = T.at(x + k, u), C = T.at(x + k, e), D = T.at(x - k, e); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B1[0], B1[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath(); g.fillStyle = rgba(col, hold ? 0.8 : 0.42); g.fill(); }
      const r = R * p[2] * (n.one ? 1.02 : 0.76);
      if (n.lane === 'A') { pill(g, p[0], p[1], T.wide * 0.37 * p[2], R * 0.72 * p[2]); g.fillStyle = col; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = tokens.panel; g.font = `700 ${20 * p[2]}px ${FD}`; g.textAlign = 'center'; g.fillText(n.len ? 'Hold' : 'One', p[0], p[1] + 1); }
      else if (n.lane === 'H') { pill(g, p[0], p[1], r * 1.75, r * 1.02); g.fillStyle = GOLD; g.fill(); hand(g, p[0], p[1], r * 0.72, '#3a2a08'); }
      else { g.beginPath(); g.arc(p[0], p[1], r * 1.22, 0, TAU); g.fillStyle = n.one ? '#fff' : rgba(col, 1); g.fill(); if (n.one) { g.strokeStyle = col; g.lineWidth = 3.4 * p[2]; g.stroke(); } shoe(g, p[0], p[1], r * 0.86, n.lane === 'L' ? -1 : 1, n.one ? col : tokens.panel); }
      if (n.name && n.fig && u > 0.02) { g.fillStyle = '#fff'; g.font = `600 ${Math.max(11, 16 * p[2])}px ${FD}`; g.textAlign = 'left'; const q = T.at(1, u); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 5; g.fillText(Waltz.FIGURES[n.fig].name, q[0] + 8, q[1]); g.shadowBlur = 0; } g.globalAlpha = 1; } }
    // How each step was, where it landed.
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i], age = now - f.t; if (age > 0.75) { floats.splice(i, 1); continue; } const p = T.at(LANES[f.lane], 0), k = age / 0.75, c = f.kind === 'perfect' ? GOLD : f.kind === 'good' ? '#ffffff' : f.kind === 'ok' ? '#c9d2d8' : '#ff9d8a'; if (/perfect|good|ok/.test(f.kind) && !calm.matches) { g.strokeStyle = c; g.globalAlpha = (1 - k) * 0.9; g.lineWidth = 4 * (1 - k) + 0.5; g.beginPath(); g.arc(p[0], p[1], R * (1.3 + 1.1 * ease(k)), 0, TAU); g.stroke(); if (f.kind === 'perfect') for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + f.t, r = R * (1.5 + 2 * ease(k)); g.fillStyle = c; g.beginPath(); g.arc(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * 0.7, 3 * (1 - k), 0, TAU); g.fill(); } }
      g.globalAlpha = 1 - k * k; if (T.phone || f.lane === 'A' || f.lane === 'H') { if (f.lane !== 'H' || f.kind !== 'perfect') text(g, f.text, p[0], p[1] - R * 1.75 - 16 * ease(k), 15, c, 700); } else { const side = f.lane === 'L' ? -1 : 1; text(g, f.text, p[0] + side * (R * 1.6 + 14), p[1] - 10 * ease(k), 16, c, 700, side < 0 ? 'right' : 'left'); } g.globalAlpha = 1; }
    if (!G) return;
    // The flow: how the dance is growing.
    { const x = w / 2 - Math.min(150, w * 0.36), W = 2 * (w / 2 - x), y = T.y0 + R * 1.32 + (T.phone ? 34 : 28), k = G.tier(), Ts = Waltz.TIERS; g.lineCap = 'butt'; Ts.forEach((s, i) => { const a = s.at, b = Ts[i + 1] ? Ts[i + 1].at : 1, x0 = x + W * a + (i ? 2 : 0), x1 = x + W * b; g.fillStyle = 'rgba(12,16,20,.6)'; bar1(g, x0, y, x1 - x0, 7); const u = clamp((G.flow - a) / (b - a), 0, 1); if (u > 0) { g.fillStyle = i === 3 ? GOLD : mineC; bar1(g, x0, y, (x1 - x0) * u, 7); } }); text(g, Ts[k].name, w / 2, y - 13, T.phone ? 15 : 16, k === 3 ? GOLD : '#fff', 700); }
    // The count, and the run of steps in time.
    { const x = T.phone ? 18 : Math.max(18, w / 2 - T.wide / 2 - 150), y = T.phone ? 92 : T.y0 - 60; g.textAlign = 'left'; if (G.combo > 3) { const pop = 1 + 0.16 * Math.max(0, 1 - (now - (me.hitAt || 0)) * 7); text(g, String(G.combo), x, y, (T.phone ? 30 : 44) * pop, '#fff', 700, 'left'); text(g, 'in a row', x, y + (T.phone ? 22 : 32), 13, 'rgba(255,255,255,.85)', 500, 'left'); }
      const X = T.phone ? w - 18 : Math.min(w - 18, w / 2 + T.wide / 2 + 150); text(g, G.score.toLocaleString('en'), X, y, T.phone ? 24 : 32, '#fff', 700, 'right'); if (G.times() > 1) text(g, `× ${G.times()}`, X, y + (T.phone ? 22 : 30), T.phone ? 16 : 19, GOLD, 700, 'right'); }
    // Which one is you: before it starts, and all the way through when you're watched from far off.
    if (three && three.on && three.VP && (me.mode === 'count' || kept.view === 'still' || calm.matches)) { const q = me.party.pose(me.party.couples[0], t)[kept.role], V = three.VP, z = 1.98, c = [0, 1, 3].map(k => V[k] * q.x + V[4 + k] * q.y + V[8 + k] * z + V[12 + k]); if (c[2] > 0.5) { const X = clamp((c[0] / c[2] + 1) / 2 * w, 24, w - 24), Y = clamp((1 - c[1] / c[2]) / 2 * h, 40, h); text(g, 'You', X, Y - 15, T.phone ? 15 : 17, '#fff', 700); g.fillStyle = mineC; g.beginPath(); g.moveTo(X - 7, Y - 4); g.lineTo(X + 7, Y - 4); g.lineTo(X, Y + 5); g.closePath(); g.fill(); } }
    // What the caller would say.
    const age = now - big.t; if (age < 1.9 && big.text) { const a = Math.min(1, age * 7, (1.9 - age) * 2.5), y = h * (T.phone ? 0.2 : 0.14); g.globalAlpha = a; text(g, big.text, w / 2, y, (T.phone ? 30 : 44) * (calm.matches ? 1 : 1 + 0.12 * Math.max(0, 1 - age * 6)), big.gold ? GOLD : '#fff', 700); if (big.small) text(g, big.small, w / 2, y + (T.phone ? 26 : 36), T.phone ? 15 : 18, '#fff', 500); g.globalAlpha = 1; }
    if (me.mode === 'count') { const b = Math.floor(t + 1e-6), n = ((b - s0) % 3 + 3) % 3; if (b >= me.from && t < me.go) { const k = t - b; g.globalAlpha = clamp(1.5 - k * 1.3, 0, 1); text(g, String(n + 1), w / 2, mix(T.y0, T.y1, 0.52), (n ? 60 : 84) * (calm.matches ? 1 : 1 + 0.15 * (1 - ease(k * 3))), n ? '#fff' : GOLD, 700); g.globalAlpha = 1; } }
    if (G.walk) { const s = [...G.walk].reverse().find(q => t >= q.t - 4); if (s) lines(g, s.say, w / 2, h * (T.phone ? 0.21 : 0.12), T.phone ? 17 : 21, Math.min(w - 40, 820)); }
  }
  function pill(g, x, y, rx, ry) { g.beginPath(); const r = Math.min(rx, ry); g.moveTo(x - rx + r, y - ry); g.lineTo(x + rx - r, y - ry); g.arc(x + rx - r, y, r, -Math.PI / 2, Math.PI / 2); g.lineTo(x - rx + r, y + ry); g.arc(x - rx + r, y, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); }
  function bar1(g, x, y, w, h) { g.beginPath(); g.rect(x, y, Math.max(0, w), h); g.fill(); }
  function text(g, s, x, y, size, col, weight = 600, align = 'center') { g.font = `${weight} ${size}px ${FD}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,12,16,.72)'; g.lineWidth = Math.max(2.5, size * 0.14); g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
  function lines(g, s, x, y, size, wide) { g.font = `600 ${size}px ${FD}`; const out = ['']; for (const k of s.split(' ')) { const q = out[out.length - 1]; if (q && g.measureText(q + ' ' + k).width > wide) out.push(k); else out[out.length - 1] = q ? q + ' ' + k : k; } out.forEach((q, i) => text(g, q, x, y + i * size * 1.35, size, '#fff', 600)); }
  // The light: warmer, and closing in a little, the better it goes; and at its best, small lights in the air.
  function glow(g, w, h, t) {
    const k = me.g ? me.g.flow : 0.3, f = g.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.35, w / 2, h * 0.45, Math.hypot(w, h) * 0.6); f.addColorStop(0, 'rgba(255,190,90,0)'); f.addColorStop(1, `rgba(60,24,10,${0.16 + 0.26 * k})`); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const n = Math.round(clamp((k - 0.8) * 5, 0, 1) * 34); if (!n || calm.matches || !three || !three.VP) return; const V = three.VP, W = room.walls; for (let i = 0; i < n; i++) { const r = Waltz.dice(i * 77 + 5), x = mix(W.x0 + 1, W.x1 - 1, r()), y = mix(W.y0 + 1, W.y1 - 1, r()), z0 = 1.6 + r() * Math.min(3, W.z - 2), p = [x + 0.3 * Math.sin(t * 0.3 + i), y + 0.3 * Math.cos(t * 0.26 + i * 2), z0 + 0.2 * Math.sin(t * 0.5 + i * 3)], c = [0, 1, 3].map(q => V[q] * p[0] + V[4 + q] * p[1] + V[8 + q] * p[2] + V[12 + q]); if (c[2] < 1) continue; const X = (c[0] / c[2] + 1) / 2 * w, Y = (1 - c[1] / c[2]) / 2 * h, s = clamp(26 / c[2], 1.5, 7) * (0.7 + 0.3 * Math.sin(t * 2 + i)); g.globalAlpha = 0.5; g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(X, Y, s, 0, TAU); g.fill(); g.globalAlpha = 0.95; g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(X, Y, s * 0.42, 0, TAU); g.fill(); g.globalAlpha = 1; }
  }
  // Without 3D: the hall from above, with everybody in it.
  function flat(g, w, h, t) { const W = room.walls, k = Math.min(w / (W.x1 - W.x0 + 1), h / (W.y1 - W.y0 + 1)), X = x => w / 2 + (x - (W.x0 + W.x1) / 2) * k, Y = y => h / 2 - (y - (W.y0 + W.y1) / 2) * k; g.fillStyle = tokens.floor; g.fillRect(0, 0, w, h); g.strokeStyle = tokens.rule; g.lineWidth = 2; g.strokeRect(X(W.x0), Y(W.y1), (W.x1 - W.x0) * k, (W.y1 - W.y0) * k); me.party.couples.forEach((c, i) => { const p = me.party.pose(c, t); for (const r of ['lark', 'robin']) { const q = p[r]; g.fillStyle = tokens[r]; g.globalAlpha = i ? 0.5 : 1; g.beginPath(); g.arc(X(q.x), Y(q.y), 0.24 * k, 0, TAU); g.fill(); g.strokeStyle = tokens.ink; g.beginPath(); g.moveTo(X(q.x), Y(q.y)); g.lineTo(X(q.x + 0.36 * Math.cos(q.a)), Y(q.y + 0.36 * Math.sin(q.a))); g.stroke(); } }); g.globalAlpha = 1; }

  // ----- Dancing -----
  // What the couple does next: the figure that's planned, or plain waltzing of the kind the flow has reached.
  function plan(t) {
    const p = me.party, g = me.g; for (let guard = 0; p.until < t + 3.1 && guard < 40; guard++) {
      if (!g || !/count|play|pause|load/.test(me.mode)) { p.plan({ fig: ['turn', 'sail', 'twirl', 'turn', 'promenade', 'sail', 'goes'][((Math.floor(p.until / 6) % 7) + 7) % 7] }); continue; }
      const u = g.units.find(q => Math.abs(q.t - p.until) < 0.01); if (!u) { if (p.until >= me.read.end - 0.01) break; p.plan({ fig: 'box' }); continue; }
      const own = g.notes.filter(n => /[LR]/.test(n.lane) && n.t >= u.t - 0.01 && n.t < u.t + u.bars * 3 - 0.01), flip = kept.role === 'robin', steps = own.length > 1 || u.fig === 'dip' && own.length ? own.map(n => [n.t, n.len, flip ? (n.lane === 'L' ? 'R' : 'L') : n.lane]) : undefined;
      p.plan({ fig: u.fig || (u.bars < 2 ? 'travel' : Waltz.TIERS[g.tier()].id), bars: u.bars, steps, big: 1 + 0.12 * g.flow });
    }
  }
  function told() {
    const g = me.g, now = performance.now() / 1000; for (const e of g.log.splice(0)) {
      if (Waltz.GOT[e.kind]) { const late = e.off > 0; floats.push({ kind: e.kind, lane: e.n.lane, t: now, text: e.kind === 'ok' ? (late ? 'A little late' : 'A little early') : Waltz.GOT[e.kind].name }); if (e.kind !== 'miss') { me.hitAt = now; if (e.n.lane !== 'H') print(e.n); } sound.tap(e.kind, e.n.lane); }
      else if (e.kind === 'stray') sound.tap('stray', 'L');
      else if (g.walk) continue;   // (a caller is talking)
      else if (e.kind === 'up') shout(Waltz.TIERS[e.tier].name, ['', 'Off you go, round the hall', 'And now you turn as you go', 'The whole band is with you'][e.tier], e.tier === 3);
      else if (e.kind === 'run') shout(`${e.n} in a row`);
      else if (e.kind === 'figure' && e.well) shout(Waltz.FIGURES[e.fig].name, `+${e.pts.toLocaleString('en')}${e.fresh ? ', a new figure' : ''}`, e.q > 0.9);
    }
    // (Steps that are all late, or all early, by the same amount are in time with something: sound that's slow to arrive, most likely. The beat moves to meet them, once in a dance.)
    if (!me.moved && me.mode === 'play' && g.late.length + g.wild.length >= 12) { const d = g.drift(14); if (d && Math.abs(d.by) > 0.065 && d.spread < 0.075) { me.moved = d.by; kept.delay = clamp(kept.delay + d.by, -0.3, 0.5); keep(); g.late.length = g.wild.length = 0; shout('There', 'The beat has moved to meet your steps'); } }
    sound.play(g.walk ? 3 : g.tier()); showNext();
  }
  function showNext() { const g = me.g, s = g && me.mode !== 'pause' && g.next(me.beat), b = $('wzNext'), key = s ? s.i + s.fig : ''; if (b.dataset.k === key) return; b.dataset.k = key; b.hidden = !s; if (s) { $('wzNextName').textContent = Waltz.FIGURES[s.fig].name; b.title = roleWords(Waltz.FIGURES[s.fig].say); } }
  async function start(o = {}) {
    const id = tuneOf(kept.tune) ? kept.tune : pieces()[0].id, v = o.walk ? 'southwind' : id, tune = songFor(v, kept.band); if (!tune) return;
    quiet(); el.dataset.mode = me.mode = 'load'; me.walk = !!o.walk; me.tune = tune; me.id = v; me.level = o.walk ? 'medium' : kept.level; me.bps = tune.song.bpm / 60 * (o.walk ? 0.78 : kept.speed * (Waltz.LEVELS[me.level].speed || 1)); me.read = Waltz.read(tune.song, tune.start, B); if (o.walk) me.read = { ...me.read, bars: Math.min(48, me.read.bars), end: tune.start + 3 * Math.min(48, me.read.bars) };
    const seed = o.walk ? 1 : Math.floor(Math.random() * 1e6), opt = { role: kept.role, bpm: me.bps * 60 }; me.g = o.walk ? Waltz.walk(me.read, opt) : Waltz.play(me.read, Waltz.plan(me.read, me.level, seed), opt);
    await sound.wake(); if (sound.ac) { await Band.ready(sound.ac, tune.song); await Band.ready(sound.ac, { tracks: [{ inst: 'drums', notes: [36, 37, 39, 76, 77, 81].map(m => ({ m })) }] }); if (me.mode !== 'load') return; sound.chans = tune.song.tracks.map(t => Band.channel(sound.desk, t.inst, 0, t.pan)); }
    // Two bars to count in, the tune's own lead-in at the end of them.
    me.from = tune.start - 6; me.go = tune.start; gather(me.from, seed); plan(me.from); floats.length = 0; big.t = -9; me.moved = 0; $('wzName').textContent = o.walk ? tune.name : `${tune.name} · ${Waltz.LEVELS[me.level].name}`; el.dataset.mode = me.mode = 'count'; sound.begin(me.from - 0.2); show(); says('Get ready.'); $('wzPlay').focus({ preventScroll: true });
  }
  function pause(on = true) {
    if (on) { if (!/count|play/.test(me.mode)) return; me.held = me.beat; el.dataset.mode = me.mode = 'pause'; clearInterval(sound.timer); for (const c of sound.chans) c.stop(); for (const k in me.g.down) if (me.g.down[k]) me.g.release(k, me.beat); show(); $('wzOn').focus(); return; }
    // (On again: from the bar before, with the count.)
    if (me.mode !== 'pause') return; const s = me.read.start, bar = s + Math.floor((me.held - s) / 3) * 3; me.from = bar - 3; me.go = Math.max(bar, Math.min(me.held, bar + 3)); el.dataset.mode = me.mode = 'count'; sound.wake().then(() => { sound.begin(me.from); show(); $('wzPlay').focus({ preventScroll: true }); });
  }
  function done() {
    const g = me.g, r = me.last = g.result(), key = `${me.id} ${me.level}`, was = kept.best[key] || { score: 0, stars: 0 }, record = !me.walk && r.score > was.score; me.record = record && was.score > 0; if (me.walk) kept.walked = true; else kept.best[key] = { score: Math.max(was.score, r.score), stars: Math.max(was.stars, r.stars) }; const all = Object.keys(kept.best); if (all.length > 300) delete kept.best[all[0]]; keep();
    el.dataset.mode = me.mode = 'done'; clearInterval(sound.timer); if (r.share > 0.3) sound.clap(); results(r); show(); $('wzAgain').focus({ preventScroll: true });
  }
  function quiet() { sound.stop(); me.g = null; floats.length = 0; big.t = -9; }
  // The page behind the game: the hall, with everybody waltzing, and nothing to press.
  function rest() { quiet(); if (room && room.id !== kept.hall && (!HALLS[kept.hall] || HALLS[kept.hall].build)) enter(kept.hall); el.dataset.mode = me.mode = 'setup'; me.read = null; me.bps = 1.75; me.t0 = performance.now(); gather(0, 11); plan(0); setup(); show(); }

  let raf = 0, last = 0;
  function frame(now) {
    if (!me.on) { raf = 0; return; } raf = requestAnimationFrame(frame); guarded('the waltz', () => step(now));
  }
  function step(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; if (me.mode === 'load') return; const playing = /count|play/.test(me.mode);
    if (playing) { sound.follow(); if (!sound.ac && sound.timer) sound.more(); me.beat = sound.beat(); if (me.mode === 'count' && me.beat >= me.go - 0.6) { el.dataset.mode = me.mode = 'play'; } if (me.beat > me.go - 1.5 || me.mode === 'play') me.g.tick(me.beat); told(); if (me.beat > me.read.end + 1.5) { done(); return; } }
    else if (me.mode === 'pause') me.beat = me.held; else if (me.mode === 'done') me.beat = Math.min(me.beat + dt * me.bps, me.read.end + 30); else me.beat = (now - me.t0) / 1000 * me.bps;
    if (me.mode === 'tap') tapping(now); picture(dt);
  }
  // The band on the stage: whoever you can hear is playing, and the rest join in as you do well.
  const stand = { key: '', tune: null };
  function stageBand(t) {
    if (!me.tune && stand.key !== kept.tune + kept.band) { stand.key = kept.tune + kept.band; stand.tune = songFor(tuneOf(kept.tune) ? kept.tune : pieces()[0].id, kept.band); } const tune = me.tune || stand.tune; if (!tune) return null;
    const live = /count|play|pause/.test(me.mode) && me.g, level = live && !me.walk ? me.g.tier() : 9; return { song: tune.song, band: tune.band, at: live ? t : -9, silent: tune.layers.flatMap((l, i) => (l > level ? [i] : [])) };
  }
  function picture(dt) {
    const t = me.beat; plan(t); const r = el.getBoundingClientRect(), w = Math.max(2, r.width), h = Math.max(2, r.height), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (ink.width !== W || ink.height !== H) { ink.width = W; ink.height = H; }
    const game = /count|play|pause/.test(me.mode), g = ink.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    if (three && three.on) three.draw(room.c, t, { people: people(t), place: camera(t, dt, w / h, game ? (w < 640 ? 0.27 : 0.17) : w < 640 ? 0.42 : me.mode === 'setup' ? -0.3 : 0, me.mode === 'setup' && w > 640 ? 440 / w : 0), hall: room.id, night: settings.hallNight, bounds: room.c.bounds, paint: paint(t), names: false, band: stageBand(t) }); else flat(g, w, h, t);
    glow(g, w, h, t); if (game) hud(g, w, h, t); if (game) $('wzBar').style.transform = `scaleX(${clamp((t - me.read.start) / (me.read.end - me.read.start), 0, 1).toFixed(4)})`;
  }
  me.picture = picture; me.step = step; me.track = track; me.plan = plan; me.camera = camera;

  // ----- Pressing -----
  // By where a key is, or what's on it. A finger: the left of the screen is the left foot, the right is the right, and the middle is the lead.
  const KEYS = { KeyF: 'L', KeyD: 'L', KeyS: 'L', KeyA: 'L', ArrowLeft: 'L', KeyJ: 'R', KeyK: 'R', KeyL: 'R', ArrowRight: 'R', Space: 'H', ArrowUp: 'H', KeyG: 'H', KeyH: 'H' }, fingers = new Map();
  const when = e => sound.beat(e && e.timeStamp > 1e3 && Math.abs(performance.now() - e.timeStamp) < 400 ? e.timeStamp : undefined);
  const down = (lane, e) => { if (me.mode === 'tap') { tapped(e); return; } if (!/count|play/.test(me.mode)) return; const t = when(e); if (t < me.go - 1.2) return; me.g.press(lane, t); told(); }, up = (lane, e) => { if (me.g && /count|play/.test(me.mode)) me.g.release(lane, when(e)); };
  const another = () => { if (me.g && /count|play/.test(me.mode) && me.g.other(me.beat)) showNext(); };
  addEventListener('keydown', e => {
    if (!me.on) return; const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'radio' && e.target.type !== 'checkbox', live = /count|play|tap/.test(me.mode);
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (/count|play/.test(me.mode)) pause(); else if (me.mode === 'pause') pause(false); else if (/tap|done/.test(me.mode)) rest(); else close(); return; }
    e.stopImmediatePropagation();   // (nothing behind the game hears its keys)
    if (!live || typing || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyP' && me.mode !== 'tap') { e.preventDefault(); pause(); return; } if (e.code === 'ArrowDown' || e.code === 'KeyN') { e.preventDefault(); if (!e.repeat) another(); return; }
    const lane = KEYS[e.code]; if (!lane || (e.target.closest && e.target.closest('button') && e.target.id !== 'wzPlay' && e.code === 'Space' && me.mode === 'tap')) return; e.preventDefault(); if (!e.repeat) down(lane, e);
  }, true);
  addEventListener('keyup', e => { if (!me.on) return; const lane = KEYS[e.code]; if (lane && /count|play/.test(me.mode)) { e.preventDefault(); up(lane, e); } }, true);
  const laneAt = x => { const w = el.clientWidth || innerWidth; return x < w * 0.38 ? 'L' : x > w * 0.62 ? 'R' : 'H'; };
  $('wzPlay').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); const lane = laneAt(e.clientX); fingers.set(e.pointerId, lane); down(lane, e); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const lane = fingers.get(e.pointerId); if (!lane) return; fingers.delete(e.pointerId); if (![...fingers.values()].includes(lane)) up(lane, e); });
  $('wzPlay').addEventListener('contextmenu', e => e.preventDefault());

  // ----- When the sound comes late -----
  // Clicks to tap along with. The middle of how far off the taps were is how much later than the page thinks the sound is heard (or the taps are felt).
  const tap = { hits: [], next: 0, t0: 0 };
  async function tapStart() { quiet(); await sound.wake(); el.dataset.mode = me.mode = 'tap'; me.read = { start: 0, end: 1e9, bars: 1e6 }; tap.hits = []; tap.next = 0; tap.t0 = sound.now() + 0.6; $('wzTapSays').textContent = sound.ac ? 'Tap along with the clicks: any key, or anywhere on the screen.' : 'There’s no sound here to be late.'; show(); $('wzPlay').focus({ preventScroll: true }); }
  function tapping() { sound.follow(); if (!sound.ac) return; const each = 0.5; while (tap.next < 40 && tap.t0 + tap.next * each < sound.now() + 0.3) { Band.note(sound.taps, tap.next % 3 ? 77 : 76, tap.t0 + tap.next * each, 0.1, tap.next % 3 ? 84 : 112); tap.next++; } if (tap.next >= 40 && sound.now() > tap.t0 + 41 * each) tapDone(); }
  function tapped(e) { const lat = sound.lag() - kept.delay, p = e && Math.abs(performance.now() - e.timeStamp) < 400 ? e.timeStamp : performance.now(), t = sound.now(p) - lat - tap.t0, k = Math.round(t / 0.5), off = t - k * 0.5; if (k < 1) return; tap.hits.push(off); $('wzTapSays').textContent = `${tap.hits.length} of 16`; if (tap.hits.length >= 16) tapDone(); }
  function tapDone() { const l = tap.hits.slice(3).sort((a, b) => a - b); if (l.length > 5) { const m = l[l.length >> 1]; kept.delay = Math.round(clamp(m, -0.3, 0.5) * 1000) / 1000; keep(); } rest(); $('wzMore').open = true; $('wzDelaySays').textContent = l.length > 5 ? `Set from your taps: ${ms(kept.delay)}.` : 'Not enough taps to tell. Nothing was changed.'; }
  const ms = s => `${Math.abs(s).toFixed(2)} seconds ${s < 0 ? 'early' : 'late'}`;

  // ----- Choosing, and how it went -----
  const says = t => { $('wzSays').textContent = t; }, dusk = () => { const h = HALLS[kept.hall]; $('wzNightRow').hidden = !(h && h.night); $('wzNight').checked = settings.hallNight; };   // (the same choice as the menu's)
  function show() { $('wzSetup').hidden = $('wzTitle').hidden = me.mode !== 'setup'; $('wzPaused').hidden = me.mode !== 'pause'; $('wzDone').hidden = me.mode !== 'done'; $('wzTap').hidden = me.mode !== 'tap'; const game = /count|play|pause/.test(me.mode); $('wzTop').hidden = !game; $('wzPlay').hidden = !/count|play|tap/.test(me.mode); if (!game) { $('wzNext').hidden = true; $('wzNext').dataset.k = ''; } }
  const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
  function setup() {
    const sel = $('wzTune'), group = (label, list) => { const o = document.createElement('optgroup'); o.label = label; o.append(...list.map(([v, n]) => { const b = kept.best[`${v} ${kept.level}`]; return new Option(n + (b ? `  ${stars(b.stars)}` : ''), v); })); return o; }, own = mine();
    sel.replaceChildren(...(own.length ? [group('Your waltzes', own.map(s => ['song:' + s.id, s.name]))] : []), group('Ready to waltz to', pieces().map(t => [t.id, t.name]))); if (!tuneOf(kept.tune)) kept.tune = pieces()[0].id; sel.value = kept.tune;
    const h = $('wzHall'); h.replaceChildren(...[...$('hall').options].map(o => new Option(o.textContent, o.value))); if (![...h.options].some(o => o.value === kept.hall)) kept.hall = settings.hall; h.value = kept.hall; dusk();
    const b = $('wzBand'); b.replaceChildren(new Option('The one that suits the tune', ''), ...[...$('band').children].map(c => c.cloneNode(true))); b.value = kept.band; if (b.selectedIndex < 0) b.value = kept.band = '';
    for (const r of document.querySelectorAll('input[name="wzLevel"]')) r.checked = r.value === kept.level; for (const r of $('wzRole').children) { r.textContent = role(r.dataset.v); r.setAttribute('aria-pressed', String(r.dataset.v === kept.role)); }
    $('wzSpeed').value = String(kept.speed); $('wzView3').value = kept.view; $('wzCrowd').value = String(kept.crowd); $('wzTaps').checked = kept.taps; $('wzDelay').value = Math.round(kept.delay * 1000); about();
  }
  function about() {
    const t = tuneOf(kept.tune), b = kept.best[`${kept.tune} ${kept.level}`], s = t && t.tracks, song = songFor(kept.tune, kept.band), secs = song ? Math.round(Score.beatsOf(song.song) / song.song.bpm * 60 / kept.speed / (Waltz.LEVELS[kept.level].speed || 1)) : 0; $('wzLevelSays').textContent = Waltz.LEVELS[kept.level].about; $('wzAbout').textContent = song ? `${song.about} ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}.${s && Waltz.stepsTrack(t) && kept.level !== 'easy' ? ' The steps are the ones written in it.' : ''}${b ? ` Your best: ${b.score.toLocaleString('en')}.` : ''}` : '';
    $('wzBand').disabled = !!s; $('wzEdit').textContent = s ? 'Open it in Music' : 'Change this tune'; $('wzStart').textContent = kept.walked || Object.keys(kept.best).length ? 'Waltz' : 'Start waltzing'; $('wzDelaySays').textContent = kept.delay ? `Now: ${ms(kept.delay)}.` : '';
    const you = typeof folks !== 'undefined' && folks.primary && folks.primary(); $('wzWho').textContent = you ? `You’re ${you.name}${folks.partner() ? `, waltzing with ${folks.partner().name}` : ''}.` : ''; $('wzLook').hidden = !!you;
  }
  function results(r) {
    const n = r.steps, inTime = r.got.perfect + r.got.good, late = r.late; $('wzDoneLevel').textContent = me.walk ? '' : `${me.tune.name} · ${Waltz.LEVELS[me.level].name}`; $('wzDoneTitle').textContent = me.walk ? 'That’s the walk-through' : ['A brave start', 'You found the beat', 'A good waltz', 'A lovely waltz', 'You floated'][r.stars - 1];
    $('wzStars').textContent = stars(r.stars); $('wzStars').setAttribute('aria-label', `${plural(r.stars, 'star')} out of 5`); $('wzScore').textContent = r.score.toLocaleString('en'); $('wzRecord').hidden = !me.record;
    $('wzFacts').replaceChildren(...[['In time', `${Math.round(inTime / n * 100)}%`], ['Best run', plural(r.best, 'step')], ['Round the hall', `${(me.party.couples[0].s / me.party.couples[0].way.long).toFixed(1)} times`]].map(([k, v]) => { const d = document.createElement('div'), a = document.createElement('b'), c = document.createElement('span'); a.textContent = v; c.textContent = k; d.append(a, c); return d; }));
    const by = new Map(); for (const d of r.danced) { const o = by.get(d.fig) || { n: 0, q: 0 }; o.n++; o.q += d.q; by.set(d.fig, o); } $('wzFigures').replaceChildren(...[...by].map(([k, o]) => { const li = document.createElement('li'); li.textContent = `${roleWords(Waltz.FIGURES[k].name)}${o.n > 1 ? ` × ${o.n}` : ''}`; const s = document.createElement('small'); s.textContent = o.q / o.n > 0.9 ? 'beautifully' : o.q / o.n > 0.7 ? 'well' : o.q / o.n > 0.45 ? 'nearly' : 'next time'; li.append(' ', s); return li; }));
    const off = Math.abs(late) > 0.022 && inTime + r.got.ok > 12; $('wzLateBox').hidden = !off && !me.moved; if (me.moved) $('wzLate').textContent = `Your steps were ${ms(me.moved)} at first, so the beat moved to meet them, and it’s kept that way. “Music, camera and timing” has the setting.`; else if (off) $('wzLate').textContent = `You were ${ms(late)} on average. If it felt right to you, the sound may be reaching you late.`; $('wzLateFix').hidden = !!me.moved; $('wzLateFix').dataset.by = late; $('wzKeepSteps').hidden = me.walk; map();
  }
  // Your waltz from above: every step you took.
  function map() {
    const cv = $('wzMap'), g = cv.getContext('2d'), W = room.walls, dpr = Math.min(2, window.devicePixelRatio || 1), h = 190, k = Math.min((h - 12) / (W.y1 - W.y0), 300 / (W.x1 - W.x0)), w = (W.x1 - W.x0) * k + 12; cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = tokens.floor; g.fillRect(0, 0, w, h); g.strokeStyle = tokens.rule; g.lineWidth = 1.5; g.strokeRect(6, 6, w - 12, (W.y1 - W.y0) * k); const light = rgb(tokens.floor).reduce((a, b) => a + b) > 380;
    for (const f of prints) { if (f.k < 1) continue; const c = f.c === TINT.perfect ? (light ? '#b87a00' : '#ffc740') : tokens.muted; g.fillStyle = c; g.beginPath(); g.arc(6 + (f.x - W.x0) * k, 6 + (W.y1 - f.y) * k, f.c === TINT.perfect ? 1.9 : 1.4, 0, TAU); g.fill(); }
  }
  // Your steps as a part in the tune: a drum for each foot, in a track called Steps, opened in Music. A tune with a track of that name is waltzed with
  // those steps, so this is also how to write steps of your own.
  async function keepSteps() {
    const g = me.g || me.kept1, t = tuneOf(me.id); if (!g || !t) return; const base = t.tracks ? t : tuneSong(t, Object.hasOwn(BANDS, kept.band) ? kept.band : t.band || 'small'); let foot = 'L'; const notes = g.notes.filter(n => n.lane !== 'H' && /perfect|good|ok/.test(n.got || '')).map(n => { const f = n.lane === 'A' ? foot : n.lane; foot = f === 'L' ? 'R' : 'L'; return { t: Math.round(n.t * B), d: Math.max(120, Math.round(n.len * B)), m: f === 'L' ? 36 : 38, v: n.one ? 104 : 80 }; });
    const song = Score.tidy({ ...base, id: Score.newId(), name: Score.words(`${t.name.slice(0, 44)} (my steps)`), tracks: [...base.tracks.filter(q => !/^\s*steps\s*$/i.test(q.name)).slice(0, Score.MAX.tracks - 1), Score.track('drums', { name: 'Steps', vol: 60, notes })], updated: Date.now() }); kept.tune = 'song:' + song.id; keep(); await close(); setMode('music'); parts.use('music', () => maker.begin(song, 'Your steps are the last part, Steps: the kick drum is your left foot and the snare your right. Move them, add some, and press Waltz to it.'));
  }
  async function toEditor(fresh) { const t = tuneOf(kept.tune); await close(); setMode('music'); parts.use('music', () => { if (fresh) { document.querySelector('.mustart [data-new="waltzband"]').click(); return; } if (t.tracks) maker.edit(t); else maker.edit(maker.fromTune(t, true, kept.band), 'Change anything you like. Your version is saved from the first change, and then it’s in Waltz Break! too.'); }); }

  // ----- Coming and going -----
  let behind = [];
  async function open(o = {}) {
    if (me.on) return; if (dancePlayer.playing) setPlaying(false); for (const d of document.querySelectorAll('dialog[open]')) d.close(); await musicBox.ready(); if (o.tune) { kept.tune = o.tune; keep(); }
    readTokens(); me.on = true; el.hidden = false; document.body.classList.add('waltzing'); behind = [...document.body.children].filter(x => x !== el && !x.inert && !/^(SCRIPT|STYLE)$/.test(x.tagName)); for (const x of behind) x.inert = true; me.back = document.activeElement;
    if (!three) { three = new View3D($('wzScene'), { stage: true }); three.cv.tabIndex = -1; me.three = three; } if (!three.show(true)) three.on = false; if (!Object.hasOwn(HALLS, kept.hall) && kept.hall !== 'plain') kept.hall = settings.hall; enter(kept.hall); rest(); last = performance.now(); if (!raf) raf = requestAnimationFrame(frame); $('wzStart').focus({ preventScroll: true });
  }
  async function close() { if (!me.on) return; quiet(); me.on = false; me.mode = ''; el.hidden = true; document.body.classList.remove('waltzing'); for (const x of behind) x.inert = false; behind = []; if (three) three.show(false); looked.clear(); if (me.back && me.back.isConnected) me.back.focus({ preventScroll: true }); requestAnimationFrame(() => { fitFloor(); }); }
  me.open = open; me.close = close; me.start = start; me.pause = pause; me.rest = rest; me.enter = enter; me.gather = gather; me.songFor = songFor; me.clearOf = clearOf; me.pieces = pieces; me.keepSteps = keepSteps; me.tap = tap; me.down = down; me.up = up; me.told = told;

  // Every setting, kept on this device.
  const set = (k, v) => { kept[k] = v; keep(); about(); };
  $('wzLevels').append(...Object.entries(Waltz.LEVELS).map(([id, L], n) => { const l = document.createElement('label'), i = document.createElement('input'), d = document.createElement('span'), b = document.createElement('b'), s = document.createElement('small'); i.type = 'radio'; i.name = 'wzLevel'; i.value = id; i.onchange = () => { set('level', id); setup(); }; b.textContent = L.name; s.className = 'wzpips'; s.setAttribute('aria-hidden', 'true'); for (let k = 0; k < 4; k++) { const p = document.createElement('i'); if (k <= n) p.className = 'on'; s.append(p); } d.append(b, s); l.append(i, d); return l; }));
  $('wzTune').onchange = e => set('tune', e.target.value); $('wzHall').onchange = e => { set('hall', e.target.value); dusk(); enter(kept.hall); rest(); }; $('wzNight').onchange = e => { settings.set('hallNight', e.target.checked); enter(kept.hall); rest(); }; $('wzBand').onchange = e => set('band', e.target.value); $('wzSpeed').onchange = e => set('speed', +e.target.value); $('wzView3').onchange = e => set('view', e.target.value); $('wzCrowd').onchange = e => { set('crowd', +e.target.value); rest(); }; $('wzTaps').onchange = e => set('taps', e.target.checked); $('wzDelay').onchange = e => set('delay', clamp(Math.round(+e.target.value) || 0, -300, 500) / 1000);
  for (const b of $('wzRole').children) b.onclick = () => { set('role', b.dataset.v); gather(0, 11); me.t0 = performance.now(); setup(); };
  $('wzLook').onclick = () => { set('look', kept.look % 97 + 1); room.c.dancers.slice(0, 2).forEach(d => { d.num = kept.look; d.look = null; }); };
  $('wzStart').onclick = () => start(); $('wzWalk').onclick = () => start({ walk: true }); $('wzClose').onclick = () => close(); $('wzTapGo').onclick = tapStart; $('wzTapStop').onclick = () => rest(); $('wzEdit').onclick = () => toEditor(false); $('wzNew').onclick = () => toEditor(true);
  $('wzStop').onclick = () => pause(); $('wzOn').onclick = () => pause(false); $('wzRestart').onclick = () => start({ walk: me.walk }); $('wzQuit').onclick = () => rest(); $('wzNext').onclick = e => { e.preventDefault(); another(); };
  $('wzAgain').onclick = () => start({ walk: me.walk }); $('wzOther').onclick = () => rest(); $('wzKeepSteps').onclick = keepSteps; $('wzLateFix').onclick = () => { kept.delay = clamp(kept.delay + +$('wzLateFix').dataset.by, -0.3, 0.5); keep(); $('wzLate').textContent = 'Done. The steps wait for the sound now.'; $('wzLateFix').hidden = true; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && me.on) pause(); }); addEventListener('blur', () => { if (me.on && /count|play/.test(me.mode)) pause(); });
  $('waltzOpen').onclick = () => { $('menu').close(); open(); }; $('muWaltzOpen').onclick = () => open();
  return me;
})();
