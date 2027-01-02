// ---------- Music, the page: hearing tunes, and writing your own (#musicPage; docs/DESIGN.md, "The Music Update") ----------
// `ed.song` is never changed in place (see Score), so undo is a list of songs. `sel` holds the chosen notes of the track being
// worked on. The grid is one canvas the size of what you can see, stuck in place inside a box that scrolls.
const maker = (() => {
  const B = Score.BEAT, I = Score.INSTRUMENTS, ed = { song: null, at: 0, tool: 'draw', len: B / 2, vel: 90, chord: 'one', sel: new Set(), undo: [], redo: [], clip: null, ppb: 56, head: 0, cur: { m: 69, t: 0 }, key: false };
  const cv = $('muCanvas'), grid = $('muGrid'), says = t => { $('muSays').textContent = t || ''; }, track = () => ed.song.tracks[ed.at], drums = () => track().inst === 'drums', step = () => B / ed.song.feel;
  const coarse = () => matchMedia('(pointer: coarse)').matches, plural = (n, w) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;
  const COLOURS = ['--c9', '--c3', '--c4', '--c5', '--c2', '--c6', '--c1', '--c7', '--c8'], colourOf = i => COLOURS[i % COLOURS.length];
  const showing = () => document.body.classList.contains('mode-music');
  // Above the notes: the bars, then a lane for the dance's moves (`showDance`) and one for the chords.
  const RULER = 26, LANE = () => (coarse() ? 32 : 24), lanesOn = () => (showDance() ? ['dance', 'chords'] : ['chords']), showDance = () => $('muMoves').checked && !!(floorDance.danced && floorDance.danced.perPass), TOP = () => RULER + lanesOn().length * LANE(), laneAt = y => lanesOn()[Math.floor((y - RULER) / LANE())]; let rows = [], rowAt = {}, view = { w: 0, h: 0 };
  const rowH = () => (coarse() ? 26 : drums() ? 22 : 18), keysW = () => (drums() ? (view.w < 500 ? 96 : 122) : 54);

  // ----- Changing the song -----
  // `same`: a name for a run of changes that undo should take back all at once (a slider being dragged).
  let lastSame = null, saveSoon = null;
  function change(song, same) {
    if (song === ed.song) return; song = keepUp(song);
    if (!same || same !== lastSame) { ed.undo.push([ed.song, ed.at]); if (ed.undo.length > 200) ed.undo.shift(); }
    lastSame = same || null; ed.redo = []; put(song);
  }
  // The band's parts are written again when the tune, the chords or anything else they depend on has changed.
  function keepUp(s) {
    const was = ed.song, now = s.tracks[ed.at], mine = q => q.tracks.filter(t => !t.auto), a = mine(s), b = mine(was);
    if (!s.band && !was.band || ['band', 'chords', 'sits', 'hits', 'bars', 'bar', 'feel', 'key'].every(k => s[k] === was[k]) && a.length === b.length && a.every((t, i) => t.notes === b[i].notes && t.inst === b[i].inst)) return s;
    const next = withBand(s); if (now && now.auto) ed.sel.clear(); const at = next.tracks.findIndex(t => t === now || now && now.auto && t.auto && t.part === now.part); ed.at = Math.max(0, at); return next;
  }
  function put(song) { ed.song = { ...song, updated: Date.now() }; $('muSaved').textContent = 'Saving…'; clearTimeout(saveSoon); saveSoon = setTimeout(save, 500); if (player.on) player.changed(); refresh(); }
  async function save() { clearTimeout(saveSoon); saveSoon = null; const s = ed.song; if (!s) return; const ok = await musicBox.put(s); if (ed.song === s) $('muSaved').textContent = ok ? 'Saved on this device' : window.claude ? 'It isn’t being kept here. Save it with ☰ Menu › This page › Back up.' : 'This browser isn’t keeping it. Use Share or save.'; tuneList(); }
  function step1(from, to) { if (!ed[from].length) return; ed[to].push([ed.song, ed.at]); const [s, at] = ed[from].pop(); ed.at = Math.min(at, s.tracks.length - 1); ed.sel.clear(); lastSame = null; put(s); }
  const undo = () => step1('undo', 'redo'), redo = () => step1('redo', 'undo');
  const setTrack = (i, more, same) => change({ ...ed.song, tracks: ed.song.tracks.map((t, k) => (k === i ? { ...t, ...more } : t)) }, same);
  const total = () => ed.song.tracks.reduce((a, t) => a + t.notes.length, 0);
  // New notes for this track, put in order; what's chosen afterwards.
  function setNotes(notes, sel, same) {
    ed.sel = new Set(sel || []); const t = track(), more = { notes: notes.sort(Score.byTime) }; if (t.auto) { more.auto = false; queueMicrotask(() => says(`The ${I[t.inst].name.toLowerCase()} is yours now, so the band leaves it as you write it. Remove it to have the band’s own back.`)); }
    setTrack(ed.at, more, same);
  }
  function add(list, same) {
    const room = Score.MAX.notes - total(); if (list.length > room) { says(`A tune can have ${Score.MAX.notes.toLocaleString('en')} notes, and this one is full.`); list = list.slice(0, Math.max(0, room)); }
    const end = Score.endOf(ed.song), have = new Set(track().notes.map(n => n.t + '/' + n.m)), fresh = list.filter(n => n.t >= 0 && n.t < end && n.m >= 0 && n.m < 128 && !have.has(n.t + '/' + n.m)).map(n => ({ ...n, d: Math.min(n.d, end - n.t) }));
    if (fresh.length) setNotes([...track().notes, ...fresh], fresh, same); return fresh;
  }
  const chosen = () => track().notes.filter(n => ed.sel.has(n));
  const swap = (fn, same) => { const to = new Map(chosen().map(n => [n, fn(n)])); setNotes(track().notes.map(n => to.get(n) || n), to.values(), same); };
  function remove(list) { const gone = new Set(list); if (!gone.size) return; setNotes(track().notes.filter(n => !gone.has(n)), [...ed.sel].filter(n => !gone.has(n))); }
  // How far the chosen notes go: from the start of their first beat (or bar) to the end of their last.
  function span(list) {
    const a = Math.min(...list.map(n => n.t)), z = Math.max(...list.map(n => n.t + n.d)), bar = Score.barOf(ed.song), b0 = Math.floor(a / B) * B;
    if (z <= b0 + B) return [b0, B]; const f = Math.floor(a / bar) * bar; return [f, Math.ceil((z - f) / bar) * bar];
  }
  const chordOf = m => {
    const k = Score.KEYS[ed.song.key]; let steps = { major: [0, 4, 7], minor: [0, 3, 7], seventh: [0, 4, 7, 10], octave: [0, 12], key: [0, 4, 7] }[ed.chord] || [0];
    if (ed.chord === 'key' && k) { const set = new Set(k.notes), up = [0]; if (set.has(m % 12)) { for (let q = 1, c = 0; up.length < 3 && q < 12; q++) if (set.has((m + q) % 12) && ++c % 2 === 0) up.push(q); steps = up; } }
    return drums() ? [m] : steps.map(q => m + q).filter(q => q < 128);
  };
  const placed = (m, t, d) => chordOf(m).map(q => ({ t, d: drums() ? Math.min(d, step()) : d, m: q, v: ed.vel }));
  const ACTS = {
    all() { ed.sel = new Set(track().notes); refresh(); says(ed.sel.size ? `${plural(ed.sel.size, 'note')} chosen.` : 'There’s nothing here yet.'); },
    copy() { const l = chosen(); if (!l.length) return; const [from, len] = span(l); ed.clip = { len, drums: drums(), notes: l.map(n => ({ ...n, t: n.t - from })) }; refresh(); says(`Copied ${plural(l.length, 'note')}. Paste puts them at the line.`); },
    paste() { if (!ed.clip) return; const at = Math.floor(ed.head / B + 1e-6) * B, l = add(ed.clip.notes.map(n => ({ ...n, t: n.t + at }))); if (l.length) { ed.head = Math.min(at + ed.clip.len, Score.endOf(ed.song) - 1); if (player.on) player.seek(at); reveal(at); } says(l.length ? `Pasted ${plural(l.length, 'note')}.` : 'Those notes are here already, or there’s no room for them.'); },
    twice() { const l = chosen(); if (!l.length) return; const [, len] = span(l), q = add(l.map(n => ({ ...n, t: n.t + len }))); if (q.length) reveal(q[0].t); says(q.length ? '' : 'There’s no room after them. Make the tune longer in Tempo, key and more.'); },
    fill() { const l = chosen(); if (!l.length) return; const [from, len] = span(l), end = Score.endOf(ed.song), out = []; for (let k = 1; from + k * len < end; k++) for (const n of l) out.push({ ...n, t: n.t + k * len }); const q = add(out); says(q.length ? `Repeated to the end: ${plural(q.length, 'note')} more.` : 'They already go to the end.'); },
    up() { shift(12); }, down() { shift(-12); }, del() { const n = ed.sel.size; remove([...ed.sel]); says(n ? `Deleted ${plural(n, 'note')}.` : ''); },
  };
  function shift(dm, dt = 0) {
    const l = chosen(); if (!l.length) return; const end = Score.endOf(ed.song);
    if (drums()) { if (Math.abs(dm) === 12) return; const at = l.map(n => rowAt[n.m] - dm); if (at.some(r => r < 0 || r >= rows.length)) return; swap(n => ({ ...n, m: rows[rowAt[n.m] - dm], t: n.t + dt })); hear(chosen()); return; }
    if (l.some(n => n.m + dm < 0 || n.m + dm > 127 || n.t + dt < 0 || n.t + dt >= end)) return;
    swap(n => ({ ...n, m: n.m + dm, t: n.t + dt, d: Math.min(n.d, end - n.t - dt) })); if (dm) hear(chosen());
  }

  // ----- Playing -----
  // A click on every beat, and a count of four (or a bar, if that's longer or in three) before it starts.
  const STICKS = Score.blank({ tracks: [Score.track('drums', { notes: [76, 77].map(m => ({ t: 0, d: 60, m, v: 90 })) })] }), countOf = s => (s.bar === 3 || s.bar > 4 ? s.bar : 4);
  const player = { on: false, click: false, lead: 0, sticks: null, tick: 0, desk: null, chans: [], song: null, t0: 0, p0: 0, next: 0, timer: 0,
    rate: () => ed.song.bpm / 60 * B,
    room() { startAudio(true); if (!music.ctx) return null; if (!this.desk || this.desk.ac !== music.ctx) this.desk = Band.desk(music.ctx, music.out, 1.5); return this.desk; },
    tune() { const D = this.room(); if (!D) return; const key = s => s.tracks.map(t => t.inst).join(); if (this.song && this.chans.length && key(this.song) === key(ed.song)) { ed.song.tracks.forEach((t, i) => this.chans[i].set(t.vol, t.pan)); } else { for (const c of this.chans) c.close(); this.chans = ed.song.tracks.map(t => Band.channel(D, t.inst, t.vol, t.pan)); } this.song = ed.song; },
    async start(count = $('muCountIn').checked) {
      if (this.on) return; if (dancePlayer.playing) setPlaying(false);
      this.tune(); if (!music.ctx) { says('This browser can’t play sound.'); return; } this.on = true; buttons();
      const s = ed.song; await Promise.all([music.ctx.resume().catch(() => {}), Band.ready(music.ctx, s), Band.ready(music.ctx, STICKS)]); if (!this.on) return;
      if (ed.head >= Score.endOf(ed.song) - 1) ed.head = 0;
      if (count) ed.head = Math.floor(ed.head / B + 1e-6) * B; this.seek(ed.head, count ? countOf(ed.song) * B : 0); this.timer = setInterval(() => this.more(), 40); paint();
    },
    // Where the music is, in ticks from the start.
    now() { const p = this.p0 + Math.max(0, music.ctx.currentTime - this.t0) * this.rate0, end = Score.endOf(ed.song); return $('muLoop').checked ? p % end : Math.min(p, end); },
    seek(t, lead = 0) {
      ed.head = t; if (!this.on) return; for (const c of this.chans) c.stop(); if (this.sticks) this.sticks.close(); this.sticks = Band.channel(this.desk, 'drums', 78, 0);
      this.rate0 = this.rate(); this.p0 = this.next = t; this.lead = lead; this.tick = lead ? t - lead : Math.ceil(t / B - 1e-6) * B; this.t0 = music.ctx.currentTime + 0.06 + lead / this.rate0; this.joining = true; this.more();
    },
    // How many beats of the count are left.
    counting() { return this.on && this.lead && this.rate0 ? Math.max(0, Math.ceil((this.t0 - music.ctx.currentTime) * this.rate0 / B - 0.05)) : 0; },
    more() {
      const ac = music.ctx, end = Score.endOf(ed.song), loop = $('muLoop').checked, far = this.p0 + (ac.currentTime - this.t0 + (document.hidden ? 1.6 : 0.2)) * this.rate0;
      for (; this.tick < far; this.tick += B) { const counted = this.tick < this.p0, at = this.tick % end; if (counted || ($('muClick').checked || this.click) && (loop || this.tick < end)) Band.note(this.sticks, (counted ? this.tick === this.p0 - this.lead : at % Score.barOf(ed.song) === 0) ? 76 : 77, Math.max(ac.currentTime, this.t0 + (this.tick - this.p0) / this.rate0), 0.1, 100); }
      while (this.next < far) {
        const at = this.next % end, to = Math.min(end, at + far - this.next); if (!loop && this.next >= end) break;
        playSpan(ed.song, this.chans, at, to, this.t0 + (this.next - this.p0) / this.rate0, this.rate0, this.joining); this.joining = false; this.next += Math.max(1e-6, to - at);
      }
      if (!loop && this.p0 + (ac.currentTime - this.t0) * this.rate0 >= end) { if (keys.rec) keys.stop(); this.stop(); ed.head = 0; refresh(); }
    },
    changed() { const was = this.song; this.tune(); if (this.rate() !== this.rate0 || Score.endOf(was) !== Score.endOf(ed.song) || Score.heard(was).join() !== Score.heard(ed.song).join()) this.seek(this.now() % Score.endOf(ed.song)); },
    stop() { if (!this.on) return; if (this.timer) ed.head = this.now() % Score.endOf(ed.song); this.on = false; clearInterval(this.timer); this.timer = 0; for (const c of this.chans) c.stop(); if (this.sticks) this.sticks.stop(); buttons(); paint(); },
    toggle() { if (keys.rec) keys.stop(); else if (this.on) this.stop(); else this.start(); } };
  // Hear a note as it's put down or moved, unless the tune is playing.
  function hear(notes) { if (player.on || !notes.length) return; player.tune(); const c = player.chans[ed.at]; if (!c) return; c.stop(); for (const n of notes.slice(0, 6)) Band.note(c, n.m, music.ctx.currentTime + 0.01, 0.35, n.v || ed.vel); }

  // ----- The grid -----
  function layout() {
    const s = ed.song, t = track(); let list;
    if (t.inst === 'drums') { const kit = Score.KIT.map(k => k[0]), more = new Set(); for (const n of t.notes) if (!kit.includes(n.m)) more.add(n.m); list = [...kit, ...[...more].sort((a, b) => b - a)]; }
    else { let lo = 28, hi = 103; for (const n of t.notes) { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); } list = []; for (let m = hi; m >= lo; m--) list.push(m); }
    rows = list; rowAt = Object.fromEntries(rows.map((m, i) => [m, i]));
    const r = grid.getBoundingClientRect(), w = grid.clientWidth, h = grid.clientHeight, dpr = devicePixelRatio || 1; view = { w, h };
    $('muSize').style.width = keysW() + s.bars * s.bar * ed.ppb + 'px'; $('muSize').style.height = Math.max(h, TOP() + rows.length * rowH()) + 'px';
    if (w && (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr))) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    return r;
  }
  const X = t => keysW() + t / B * ed.ppb - grid.scrollLeft, Y = i => TOP() + i * rowH() - grid.scrollTop, T = x => (x - keysW() + grid.scrollLeft) / ed.ppb * B, R = y => Math.floor((y - TOP() + grid.scrollTop) / rowH());
  const isPart = () => { const b = Score.beatsOf(ed.song); return (b === 64 || b === 96) && 16 % ed.song.bar === 0; };   // (a tune the length of a dance shows its parts)
  let due = 0, box = null, wandered = 0;
  const paint = () => { if (!due) due = requestAnimationFrame(() => { due = 0; draw(); }); };
  function draw() {
    if (!ed.song || !showing() || $('muEdit').hidden || !view.w) return;
    const g = cv.getContext('2d'), dpr = devicePixelRatio || 1, cs = getComputedStyle(cv), col = k => cs.getPropertyValue(k).trim(), s = ed.song, K = keysW(), H = rowH(), { w, h } = view, bar = Score.barOf(s), end = Score.endOf(s), key = !drums() && Score.KEYS[s.key], st = step();
    const ink = col('--ink'), muted = col('--muted'), rule = col('--rule'), floor = col('--floor'), panel = col('--panel'), accent = col('--accent');
    if (player.on && player.timer) { ed.head = player.now(); follow(); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = floor; g.fillRect(0, 0, w, h);
    const r0 = Math.max(0, R(TOP())), r1 = Math.min(rows.length - 1, R(h)), t0 = Math.max(0, T(K)), t1 = Math.min(end, T(w)), black = m => [1, 3, 6, 8, 10].includes(m % 12);
    // Rows: the black keys' darker, or, with a key chosen, the notes outside it.
    for (let i = r0; i <= r1; i++) { const m = rows[i], y = Y(i), out = drums() ? i % 2 : key ? !key.notes.includes(m % 12) : black(m); if (out) { g.globalAlpha = 0.5; g.fillStyle = col('--bg'); g.fillRect(K, y, w, H); g.globalAlpha = 1; } if (!drums() && m % 12 === (key ? key.notes[key.minor ? 5 : 0] : 0)) { g.fillStyle = muted; g.globalAlpha = 0.55; g.fillRect(K, y + H - 1, w, 1); g.globalAlpha = 1; } else { g.fillStyle = rule; g.globalAlpha = 0.5; g.fillRect(K, y + H - 1, w, 1); g.globalAlpha = 1; } }
    const fine = ed.ppb / s.feel >= 9 ? st : B; for (let t = Math.ceil(t0 / fine) * fine; t <= t1; t += fine) { const x = Math.round(X(t)), big = t % bar === 0, beat = t % B === 0; if (beat && !big && ed.ppb < 12) continue; g.fillStyle = big ? muted : rule; g.globalAlpha = big ? 0.8 : beat ? 1 : 0.45; g.fillRect(x, TOP(), 1, h); } g.globalAlpha = 1;
    if (X(end) < w) { g.fillStyle = panel; g.fillRect(X(end), TOP(), w, h); g.fillStyle = muted; g.fillRect(X(end), TOP(), 2, h); }
    g.save(); g.beginPath(); g.rect(K, TOP(), w - K, h - TOP()); g.clip();
    // The other instruments' notes, faintly, so you can write one part to go with another; then this one's.
    const heard = Score.heard(s), name = H >= 16 && ed.ppb >= 40;
    if (!drums()) s.tracks.forEach((t, k) => { if (k === ed.at || t.inst === 'drums' || !heard[k]) return; g.fillStyle = col(colourOf(k)); g.globalAlpha = 0.28; for (const n of t.notes) { if (n.t > t1) break; if (n.t + n.d < t0 || rowAt[n.m] == null) continue; g.fillRect(X(n.t), Y(rowAt[n.m]) + 3, Math.max(2, n.d / B * ed.ppb - 1), H - 6); } }); g.globalAlpha = 1;
    const C = col(colourOf(ed.at)); g.font = `600 ${Math.min(12, H - 6)}px system-ui, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
    for (const n of track().notes) {
      if (n.t > t1) break; if (n.t + n.d < t0) continue; const x = X(n.t), y = Y(rowAt[n.m]) + 1, W = Math.max(4, n.d / B * ed.ppb - 1), on = ed.sel.has(n);
      g.fillStyle = panel; g.fillRect(x, y, W, H - 2); g.globalAlpha = 0.4 + 0.6 * n.v / 127; g.fillStyle = C; g.fillRect(x, y, W, H - 2); g.globalAlpha = 1;
      if (on) { g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, W - 2, H - 4); } if (name && !drums() && W > 24) { g.fillStyle = n.v > 55 ? floorOn(C) : ink; g.fillText(Score.noteName(n.m, s.key).replace(/-?\d+$/, ''), x + 5, y + (H - 2) / 2 + 0.5); }
    }
    if (ed.key && document.activeElement === cv && rowAt[ed.cur.m] != null) { g.strokeStyle = accent; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(X(ed.cur.t) + 1, Y(rowAt[ed.cur.m]) + 1, Math.max(8, ed.len / B * ed.ppb - 2), H - 3); g.setLineDash([]); }
    if (box) { const x = Math.min(X(box.t0), X(box.t1)), y = Math.min(box.y0, box.y1) - grid.scrollTop; g.fillStyle = accent; g.globalAlpha = 0.15; g.fillRect(x, y, Math.abs(X(box.t1) - X(box.t0)), Math.abs(box.y1 - box.y0)); g.globalAlpha = 1; g.strokeStyle = accent; g.lineWidth = 1; g.strokeRect(x, y, Math.abs(X(box.t1) - X(box.t0)), Math.abs(box.y1 - box.y0)); }
    g.restore();
    // The keys down the side, or the drums' names; bars and parts along the top; and the line that says where you are.
    g.fillStyle = panel; g.fillRect(0, TOP(), K, h);
    for (let i = r0; i <= r1; i++) {
      const m = rows[i], y = Y(i); g.textBaseline = 'middle';
      if (drums()) { g.fillStyle = ink; g.font = `${view.w < 500 ? 11 : 12.5}px system-ui, sans-serif`; g.fillText(Score.DRUMS[m] || `Drum ${m}`, 6, y + H / 2, K - 10); }
      else { const b = black(m); g.fillStyle = b ? '#20262b' : '#f4f1ea'; g.fillRect(0, y, b ? K * 0.62 : K - 1, H - (b ? 0 : 1)); if (b) { g.fillStyle = '#f4f1ea'; g.fillRect(K * 0.62, y, K * 0.38 - 1, H); g.fillStyle = '#b9b4a8'; g.fillRect(K * 0.62, y + H / 2, K * 0.38 - 1, 1); } g.fillStyle = b ? '#f4f1ea' : '#20262b'; g.font = `${m % 12 === 0 ? 700 : 400} 11px system-ui, sans-serif`; g.textAlign = b ? 'left' : 'right'; g.fillText(Score.noteName(m, s.key), b ? 4 : K - 5, y + H / 2); g.textAlign = 'left'; }
    }
    g.fillStyle = rule; g.fillRect(K - 1, TOP(), 1, h);
    g.fillStyle = panel; g.fillRect(0, 0, w, TOP()); g.fillStyle = rule; g.fillRect(0, RULER - 1, w, 1); g.fillRect(0, TOP() - 1, w, 1); lanes(g, col, { ink, muted, rule, panel, accent, K, w, t0, t1 }); g.save(); g.beginPath(); g.rect(K, 0, w - K, h); g.clip();
    const wide = bar / B * ed.ppb, every = [1, 2, 4, 8, 16, 32, 64].find(k => k * wide >= 30) || 128; g.font = '12px system-ui, sans-serif'; g.textBaseline = 'middle';
    for (let k = Math.floor(t0 / bar); k * bar < t1; k++) { if (k % every && !(isPart() && k * bar % (16 * B) === 0)) continue; const x = X(k * bar), part = isPart() && k * bar % (16 * B) === 0; g.fillStyle = muted; g.fillRect(x, part ? 0 : 14, 1, RULER - (part ? 0 : 14)); g.fillStyle = part ? ink : muted; g.font = part ? '700 13px system-ui, sans-serif' : '12px system-ui, sans-serif'; g.fillText(part ? 'A1 A2 B1 B2 C1 C2'.split(' ')[k * bar / (16 * B)] : k + 1, x + 4, RULER / 2); }
    g.restore(); g.fillStyle = col(colourOf(ed.at)); g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(I[track().inst].name, 6, RULER / 2, K - 10); g.save(); g.beginPath(); g.rect(K, 0, w - K, h); g.clip();
    const hx = Math.round(X(ed.head)); g.fillStyle = accent; g.fillRect(hx - 1, 0, 2, h); g.beginPath(); g.moveTo(hx - 6, 0); g.lineTo(hx + 6, 0); g.lineTo(hx, 9); g.fill(); g.restore();
    where(); if (player.on) paint();
  }
  const floorOn = c => { const [r, g, b] = rgb(c); return r * 0.3 + g * 0.59 + b * 0.11 > 125 ? '#111614' : '#ffffff'; };
  let shown = ''; const where = () => { const s = ed.song, b = Math.floor(ed.head / B + 1e-6), n = player.counting(), t = n ? `Count: ${n}` : `Bar ${Math.floor(b / s.bar) + 1}, beat ${b % s.bar + 1}`; if (t !== shown) $('muWhere').textContent = shown = t; };
  // The grid turns the page as the music reaches the edge, unless you've just scrolled away to look at something.
  function follow() { const x = X(ed.head), K = keysW(); if (performance.now() - wandered < 2500) return; if (x > view.w - 30 || x < K) { self = true; grid.scrollLeft = Math.max(0, ed.head / B * ed.ppb - 20); } }
  let self = false; grid.addEventListener('scroll', () => { if (!self) wandered = performance.now(); self = false; paint(); }, { passive: true });
  function reveal(t, m) { const x = X(t), K = keysW(); if (x < K || x > view.w - 40) { self = true; grid.scrollLeft = Math.max(0, t / B * ed.ppb - (view.w - K) / 3); } if (m != null && rowAt[m] != null) { const y = Y(rowAt[m]); if (y < TOP()) grid.scrollTop -= TOP() - y; else if (y > view.h - rowH() * 2) grid.scrollTop += y - view.h + rowH() * 2; } paint(); }
  // Start looking where the notes are, or where this instrument plays.
  function centre() { const n = track().notes, i = I[track().inst], m = n.length ? n.slice(0, 200).reduce((a, q) => a + q.m, 0) / Math.min(200, n.length) : Math.max(i.lo + 7, Math.min(i.hi - 7, 71)); grid.scrollTop = drums() ? 0 : Math.max(0, (rowAt[Math.round(m)] || 0) * rowH() - (view.h - TOP()) / 2); ed.cur.m = drums() ? 38 : Math.round(m); }
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // The note under the pointer (the last drawn, if two overlap), and whether it's by its right-hand end, where it's stretched.
  function under(x, y, near = 0) {
    if (x < keysW() || y < TOP()) return null; const t = T(x), m = rows[R(y)], slack = near / ed.ppb * B; let got = null;
    for (const n of track().notes) { if (n.t > t + slack) break; if (n.m === m && t >= n.t - slack && t <= Math.max(n.t + n.d, n.t + 4 / ed.ppb * B) + slack) got = n; }
    if (!got) return null; const wide = got.d / B * ed.ppb, edge = !drums() && X(got.t + got.d) - x < Math.min(coarse() ? 14 : 8, wide / 3); return { n: got, edge };
  }
  let drag = null, tap = null;
  const grab = (e, how) => { drag = { how, id: e.pointerId, ...how2(e) }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* it has gone */ } }, how2 = e => { const [x, y] = at(e); return { x, y, t: T(x), r: R(y), song: ed.song, moved: false }; };
  // On a touch screen, a finger on an empty part of the grid scrolls it (while drawing); on a note, or with the other tools, it works on the notes.
  cv.addEventListener('touchstart', e => { if (e.touches.length > 1 || !ed.song) return; const [x, y] = at(e.touches[0]); if (y < TOP() || (x >= keysW() && (ed.tool !== 'draw' || under(x, y, 4)))) e.preventDefault(); }, { passive: false });
  cv.addEventListener('contextmenu', e => { const [x, y] = at(e), u = under(x, y); e.preventDefault(); if (u && !coarse()) remove(ed.sel.has(u.n) ? [...ed.sel] : [u.n]); });
  cv.addEventListener('pointerdown', e => {
    if (e.button || !ed.song || drag) return; const [x, y] = at(e), touch = e.pointerType === 'touch', u = under(x, y, touch ? 4 : 0); ed.key = false; lastSame = null;
    if (y < RULER) { if (x >= keysW()) { grab(e, 'head'); headTo(x); } return; } if (y < TOP()) { grab(e, laneAt(y)); return; }
    if (x < keysW()) { if (rows[R(y)] != null) hear([{ m: rows[R(y)], v: ed.vel }]); return; }
    if (ed.tool === 'erase') { grab(e, 'erase'); if (u) remove([u.n]); return; }
    if (u) {
      const again = tap && tap.n === u.n && e.timeStamp - tap.at < 380; tap = { n: u.n, at: e.timeStamp };
      if (again) { tap = null; remove([u.n]); says('Deleted a note.'); return; }
      if (e.shiftKey) { if (ed.sel.has(u.n)) ed.sel.delete(u.n); else ed.sel.add(u.n); refresh(); return; }
      if (!ed.sel.has(u.n)) ed.sel = new Set([u.n]);
      $('muVel').value = ed.vel = u.n.v; grab(e, u.edge ? 'stretch' : 'move'); drag.lead = u.n; drag.from = chosen(); hear([u.n]); refresh(); return;
    }
    if (ed.tool === 'select') { grab(e, 'box'); drag.had = e.shiftKey ? [...ed.sel] : []; if (!e.shiftKey) ed.sel.clear(); box = { t0: T(x), t1: T(x), y0: y + grid.scrollTop, y1: y + grid.scrollTop }; refresh(); return; }
    if (touch) { drag = { how: 'tap', id: e.pointerId, ...how2(e) }; return; }
    lay(e, x, y);
  });
  const snap = () => Math.min(step(), ed.len);
  function lay(e, x, y) {
    const m = rows[R(y)], t = Math.floor(T(x) / snap()) * snap(); if (m == null || t < 0) return; if (t >= Score.endOf(ed.song)) { says('That’s past the end. Make the tune longer in Tempo, key and more.'); return; }
    const got = add(placed(m, t, ed.len), 'laid'); if (!got.length) return; hear(got); says(''); if (e) { grab(e, 'stretch'); drag.lead = got[0]; drag.from = got; drag.laid = true; drag.t = t + ed.len; tap = { n: got[0], at: e.timeStamp }; }
  }
  const headTo = x => { const t = Math.max(0, Math.min(Score.endOf(ed.song) - 1, Math.round(T(x) / B) * B)); if (player.on) player.seek(t); else ed.head = t; paint(); };
  cv.addEventListener('pointermove', e => {
    const [x, y] = at(e);
    if (!drag || e.pointerId !== drag.id) { if (e.pointerType === 'mouse' && ed.song) { const u = under(x, y); cv.style.cursor = y < RULER ? 'col-resize' : y < TOP() ? (x >= keysW() ? 'pointer' : 'default') : x < keysW() ? 'pointer' : ed.tool === 'erase' ? 'cell' : u ? (u.edge ? 'ew-resize' : 'move') : ed.tool === 'draw' ? 'crosshair' : 'default'; } return; }
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 4) return; drag.moved = true; const s = snap(), end = Score.endOf(ed.song);
    if (drag.how === 'tap' || drag.how === 'chords' || drag.how === 'dance') { drag = null; return; }
    if (drag.how === 'head') headTo(x); else if (drag.how === 'erase') { const u = under(x, y); if (u) remove([u.n]); }
    else if (drag.how === 'box') {
      box.t1 = T(x); box.y1 = y + grid.scrollTop; const a = Math.min(box.t0, box.t1), z = Math.max(box.t0, box.t1), r0 = Math.floor((Math.min(box.y0, box.y1) - TOP()) / rowH()), r1 = Math.floor((Math.max(box.y0, box.y1) - TOP()) / rowH());
      ed.sel = new Set([...drag.had, ...track().notes.filter(n => n.t < z && n.t + n.d > a && rowAt[n.m] >= r0 && rowAt[n.m] <= r1)]); buttons(); paint();
    } else {
      const from = drag.from, same = 'drag' + drag.id + drag.t; let to;
      if (drag.how === 'move') {
        let dt = Math.round((T(x) - drag.t) / s) * s, dr = R(y) - drag.r; dt = Math.max(dt, -Math.min(...from.map(n => n.t))); dt = Math.min(dt, end - Math.max(...from.map(n => n.t + Math.min(n.d, s))));
        const at = from.map(n => rowAt[n.m]); dr = Math.max(-Math.min(...at), Math.min(rows.length - 1 - Math.max(...at), dr)); if (dt === drag.dt && dr === drag.dr) return;
        if (dr !== (drag.dr || 0)) hear([{ ...drag.lead, m: rows[rowAt[drag.lead.m] + dr] }]); drag.dt = dt; drag.dr = dr; to = n => ({ ...n, t: n.t + dt, m: rows[rowAt[n.m] + dr], d: Math.min(n.d, end - n.t - dt) });
      } else { const z = drag.lead.t + drag.lead.d; let dd = Math.round((T(x) - (drag.laid ? z : drag.t)) / s + (drag.laid ? 0.5 : 0)) * s; if (drag.laid) dd = Math.max(0, dd); if (dd === drag.dd) return; drag.dd = dd; to = n => ({ ...n, d: Math.max(Math.min(s, n.d), Math.min(end - n.t, n.d + dd)) }); }
      const made = new Map(from.map(n => [n, to(n)])), base = drag.base || (drag.base = track().notes); setNotes(base.map(n => made.get(n) || n), made.values(), drag.laid ? 'laid' : same);
    }
  });
  const letGo = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; box = null; lastSame = null;
    if (e.type === 'pointerup' && d.how === 'tap') { const [x, y] = at(e); ed.sel.clear(); lay(null, x, y); lastSame = null; tap = { n: chosen()[0], at: e.timeStamp }; }
    if (d.how === 'chords' || d.how === 'dance') { if (e.type === 'pointerup' && d.x >= keysW()) { if (d.how === 'chords') pickChord(d.t); else toMove(d.t); } return; }
    if (d.how === 'move' && !d.moved && ed.sel.size > 1) ed.sel = new Set([d.lead]);
    refresh(); if (d.how === 'box') says(ed.sel.size ? `${plural(ed.sel.size, 'note')} chosen.` : '');
  };
  cv.addEventListener('pointerup', letGo); cv.addEventListener('pointercancel', letGo);
  grid.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, at(e)[0]); }, { passive: false });
  function zoom(k, x = view.w / 2) { const t = T(x); ed.ppb = Math.max(5, Math.min(200, ed.ppb * k)); layout(); self = true; grid.scrollLeft = t / B * ed.ppb + keysW() - x; paint(); }

  // ----- Chords, and a band that follows them -----
  const chordName = c => c.replace(/#/g, '♯').replace(/b/g, '♭'), runs = () => { const out = []; ed.song.chords.forEach((c, b) => { const o = out[out.length - 1]; if (o && o.c === c) o.to = b + 1; else out.push({ c, from: b, to: b + 1 }); }); return out; };
  function lanes(g, col, { ink, muted, rule, accent, K, w, t0, t1 }) {
    const H = LANE(); g.textBaseline = 'middle';
    lanesOn().forEach((lane, k) => {
      const y = RULER + k * H; g.fillStyle = muted; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(lane === 'dance' ? 'Dance' : 'Chords', 6, y + H / 2, K - 8); g.save(); g.beginPath(); g.rect(K, y, w - K, H); g.clip();
      if (lane === 'dance') { moves(g, col, y, H, K, w, ink, t0, t1); g.restore(); g.fillStyle = rule; g.fillRect(0, y + H - 1, w, 1); g.fillRect(K - 1, y, 1, H); return; }
      for (const r of runs()) { const a = X(r.from * B), z = X(r.to * B); if (!r.c || r.to * B < t0 || r.from * B > t1) continue; const on = pick1 && pick1.from < r.to && pick1.to > r.from; g.fillStyle = accent; g.globalAlpha = on ? 0.42 : 0.16; g.fillRect(a + 1, y + 2, z - a - 2, H - 5); g.globalAlpha = 1; g.fillStyle = ink; g.font = '600 13px system-ui, sans-serif'; if (z - a > 14) g.fillText(chordName(r.c), Math.max(a, K) + 5, y + H / 2, z - Math.max(a, K) - 7); }
      for (const b of ed.song.hits) { const x = X(b * B); if (x < K - 9 || x > w) continue; g.fillStyle = accent; g.beginPath(); g.moveTo(x + 1, y + H - 3); g.lineTo(x + 6, y + H - 10); g.lineTo(x + 11, y + H - 3); g.fill(); }   // (a big chord: a small peak)
      if (!ed.song.chords.some(Boolean)) { g.fillStyle = muted; g.font = '13px system-ui, sans-serif'; g.fillText(coarse() ? 'Tap here to choose a chord' : 'Click here to choose a chord', K + 8, y + H / 2); }
      if (pick1) { g.strokeStyle = accent; g.lineWidth = 2; g.strokeRect(X(pick1.from * B) + 1, y + 2, X(pick1.to * B) - X(pick1.from * B) - 2, H - 5); }
      g.restore(); g.fillStyle = rule; g.fillRect(0, y + H - 1, w, 1); g.fillRect(K - 1, y, 1, H);
    });
  }
  // The dance's moves, over the beats they're danced to, as many times through as the tune lasts. A tap goes to the start of one.
  let steps = { c: null, list: [] };
  function dance1() {
    if (steps.c !== floorDance.danced) { const list = floorDance.danced.calls.filter(k => k.pass === 0 && k.t1 > k.t0).map(k => { const m = moveOf(k); return { t0: k.t0, t1: k.t1, cat: m ? m.cat : 0, name: wordsOf(k, m).name, fig: k.fig }; }); steps = { c: floorDance.danced, list }; }
    return steps.list;
  }
  function moves(g, col, y, H, K, w, ink, t0, t1) {
    const per = floorDance.danced.perPass, plain = document.documentElement.hasAttribute('data-mono'); g.font = '13px system-ui, sans-serif';
    for (let k = Math.floor(t0 / B / per); k * per * B <= t1; k++) for (const m of dance1()) {
      const from = (k * per + m.t0) * B, a = X(from), z = X(Math.min(Score.endOf(ed.song), (k * per + m.t1) * B)); if (from >= Score.endOf(ed.song) || z < K || a > w) continue;
      const c = plain || !m.cat ? col('--muted') : col('--c' + m.cat); g.fillStyle = c; g.globalAlpha = 0.22; g.fillRect(a + 1, y + 2, z - a - 2, H - 5); g.globalAlpha = 1; g.fillRect(a + 1, y + 2, 3, H - 5);
      const x = Math.max(a, K) + 7, room = z - x - 3; if (room > 12) { g.save(); g.beginPath(); g.rect(x, y, room, H); g.clip(); g.fillStyle = ink; g.fillText(m.name, x, y + H / 2); g.restore(); }
    }
  }
  function toMove(t) { const per = floorDance.danced.perPass, b = t / B, k = Math.floor(b / per), m = dance1().find(q => b - k * per >= q.t0 && b - k * per < q.t1); if (!m) return; const at = (k * per + m.t0) * B; if (at >= Score.endOf(ed.song)) return; if (player.on) player.seek(at); else ed.head = at; paint(); says(`${m.name}: ${plural(m.t1 - m.t0, 'beat')}.`); }
  // The band's big chords, on both steps of every balance in the dance.
  function hitBalances(on) {
    const s = ed.song, list = []; if (on) for (let k = 0; k < Score.beatsOf(s); k += floorDance.danced.perPass) for (const b of balances()) if (k + b < Score.beatsOf(s)) list.push(k + b);
    if (on && !list.length) { says('This dance has no balances. You can still put a big chord anywhere: choose the chord, then “Big chord here”.'); refresh(); return; }
    change({ ...s, hits: list }); says(!on ? '' : `The band stops and plays one big chord on each step of the balances in ${floorDance.written.title ? `“${floorDance.written.title}”` : 'this dance'}.${s.band && s.chords.length ? '' : ' Choose a band to hear it.'}`);
  }
  // Choosing one: it goes from the beat you tapped to wherever the next one starts. On a chord's name, it's that chord you change.
  let pick1 = null;
  function pickChord(t, byKey) {
    const s = ed.song, b = Math.max(0, Math.min(Score.beatsOf(s) - 1, Math.floor(t / B + 1e-6))), all = runs(), at = all.find(r => b >= r.from && b < r.to), near = at && at.c && (b - at.from) * ed.ppb < 26 && !byKey, half = s.bar === 2 && ed.ppb < 20 ? 2 : 1;
    const from = near ? at.from : Math.max(at ? at.from : 0, Math.floor(b / half) * half), to = at ? at.to : Score.beatsOf(s); pick1 = { from, to }; paint();
    const say = q => `bar ${Math.floor(q / s.bar) + 1}${s.bar > 1 ? `, beat ${q % s.bar + 1}` : ''}`, box = $('muPick'), now = at && at.c || '', set = c => { closePick(); if (c === null) return; putChord(from, to, c); };
    const button = (c, more = {}) => el('button', { type: 'button', textContent: chordName(c), 'aria-pressed': String(c === now), onclick: () => set(c), ...more }), text = el('input', { type: 'text', maxLength: 11, value: '', placeholder: 'Bm7, D/F#', 'aria-label': 'Another chord', autocomplete: 'off', spellcheck: false });
    const other = () => { const c = tidyChord(text.value); if (c) set(c); else { bad.textContent = text.value.trim() ? 'That isn’t a chord I know. Try G, Em, A7 or D/F#.' : 'Type a chord first.'; text.focus(); } }, bad = el('p', { className: 'small', role: 'status' });
    text.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); other(); } };
    box.replaceChildren(el('div', { className: 'pkhead' }, el('b', { textContent: `From ${say(from)}` }), el('button', { type: 'button', textContent: '✕', 'aria-label': 'Close', onclick: closePick })), el('div', { className: 'pkkeys', role: 'group', 'aria-label': 'Chords in the key' }, ...keyChords(s.key || guessKey(s) || 'D').map(c => button(c))),
      el('div', { className: 'pkmore' }, text, el('button', { type: 'button', textContent: 'Use it', onclick: other })), bad, el('div', { className: 'pkmore' }, ...(from > 0 && (near || now) ? [el('button', { type: 'button', textContent: 'Same as before it', onclick: () => set(s.chords[from - 1] || '') })] : []), el('button', { type: 'button', textContent: 'No chord', onclick: () => set('') })), el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: s.hits.includes(from), onchange: e => { change({ ...ed.song, hits: (e.target.checked ? [...ed.song.hits, from] : ed.song.hits.filter(q => q !== from)).sort((a, b) => a - b) }); } }), ' Big chord here: the band stops for it'));
    box.hidden = false; const r = grid.getBoundingClientRect(), W = box.offsetWidth, x = r.left + Math.max(keysW(), X(from * B)); box.style.left = Math.max(8, Math.min(innerWidth - W - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - box.offsetHeight - 8, r.top + TOP() + 4)) + 'px'; box.querySelector('.pkkeys button').focus({ preventScroll: true });
  }
  const tidyChord = t => { const c = t.trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/^([a-g])/, x => x.toUpperCase()).replace(/\/([a-g])/, x => x.toUpperCase()).replace(/\s+/g, '').replace(/maj$|major$/i, '').replace(/min(or)?/i, 'm').replace(/aug/i, '+').replace(/°|o$/, 'dim'); return Score.CHORD.test(c) ? c : ''; };
  function closePick() { if (!pick1) return; pick1 = null; const had = $('muPick').contains(document.activeElement); $('muPick').hidden = true; if (had) cv.focus({ preventScroll: true }); paint(); }
  function putChord(from, to, c) { const s = ed.song, list = Array.from({ length: Score.beatsOf(s) }, (_, b) => (b >= from && b < to ? c : s.chords[b] || '')); change({ ...s, chords: list.some(Boolean) ? list : [] }); says(ed.song.band || !c ? '' : 'Choose a band, and it plays your chords.'); }
  document.addEventListener('pointerdown', e => { if (pick1 && !$('muPick').contains(e.target)) closePick(); }, true); grid.addEventListener('scroll', closePick, { passive: true });
  // Working them out from the tune; and a band to play them.
  function suggest(more = {}) {
    const s = { ...ed.song, ...more }, lead = leadOf(s); if (!lead || !lead.notes.length) return null; const got = suggestChords(s); if (!got.chords.some(Boolean)) return null; return { ...s, key: s.key || got.key, chords: got.chords };
  }
  const keyWords = k => k.replace('m', '').replace('#', '♯').replace('b', '♭') + (/m/.test(k) ? ' minor' : ' major');
  function setBand(id) {
    const s = ed.song, more = { band: id, sits: [], tracks: s.tracks.map(t => { if (t.auto || !t.part) return t; const { part, auto, ...rest } = t; return rest; }) };
    if (!id) { change({ ...s, ...more }); says('The band has gone home. What you wrote is still here.'); return; }
    const own = s.chords.some(Boolean), next = own ? { ...s, ...more } : suggest(more); change(next || { ...s, ...more }); const yours = ed.song.tracks.filter(t => !t.auto && t !== leadOf(ed.song) && t.notes.length).length;
    says(next ? `${own ? '' : `The chords are a suggestion, in ${keyWords(ed.song.key)}: ${coarse() ? 'tap' : 'click'} one to change it. `}The band follows your tune and its chords.${yours ? ' Your own other instruments still play: mute any you don’t want.' : ''}` : 'The band is ready. Write some of the tune and press Suggest chords, or choose chords yourself, above the notes.');
  }

  // ----- Playing it in: a piano on the screen, the computer's keys, or a real keyboard plugged in -----
  // `held` is what's down now: its sound, and where it began. While recording, a note goes in when it's let go, tidied to the nearest
  // step; one at a time, notes go in at the line, which moves on when every key is up.
  // (On a phone these three go in with the tempo and the key, so the notes aren't pushed off the screen.)
  const phone = matchMedia('(max-width: 760px)'), extras = ['muClick', 'muCountIn', 'muMoves'].map(id => $(id).parentNode), places = extras.map(x => { const c = document.createComment(''); x.before(c); return c; });
  const settle = () => extras.forEach((x, i) => { if (phone.matches) $('muFits').before(x); else places[i].after(x); }); settle(); phone.addEventListener('change', settle);
  const keys = (() => {
    const held = new Map(), box = $('muKeys'), LOW = 'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period'.split(' '), HIGH = 'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP'.split(' ');
    const PADS = 'KeyQ KeyW KeyE KeyR KeyT KeyA KeyS KeyD KeyF KeyG KeyZ KeyX KeyC KeyV KeyB'.split(' ');
    let base = 60, from = '', rec = false, chain = 0, midi = null, inputs = [], group = [], sized = 0;
    const open = () => !box.hidden, one = () => $('muOne').checked, el1 = m => $('muPiano').querySelector(`[data-m="${m}"]`), home1 = () => { const i = I[track().inst]; return Math.max(24, Math.min(84, Math.round((i.lo + i.hi) / 24) * 12 - 12)); };
    // Where the music is in the ears of whoever's playing: a sound takes a moment to come out, and an event to get here.
    const moment = e => { const ac = music.ctx, late = (ac.outputLatency || ac.baseLatency || 0) + (e && e.timeStamp ? Math.max(0, Math.min(0.2, (performance.now() - e.timeStamp) / 1000)) : 0); return player.p0 + (ac.currentTime - late - player.t0) * player.rate0; };
    function down(m, v = 96, e) {
      if (!ed.song || held.has(m) || m < 0 || m > 127) return; player.tune(); if (!music.ctx) { says('This browser can’t play sound.'); return; } const c = player.chans[ed.at]; if (!c) return;
      const h = { note: Band.note(c, m, music.ctx.currentTime, drums() ? 1 : 8, v), v, t: rec && player.timer ? moment(e) : null }; held.set(m, h); const k = el1(m); if (k) k.classList.add('on');
      if (one() && !rec) { if (!group.length) chain = ed.head; group.push({ t: Math.round(ed.head / step() + 1e-6) * step(), d: drums() ? Math.min(ed.len, step()) : ed.len, m, v }); lastSame = null; const got = write([group[group.length - 1]], 'one' + chain); if (!got) group.pop(); }
    }
    function up(m, e) {
      const h = held.get(m); if (!h) return; held.delete(m); const k = el1(m); if (k) k.classList.remove('on'); if (!drums()) h.note.stop(music.ctx.currentTime);
      if (rec && h.t != null) put1(m, h, moment(e)); else if (group.length && !held.size && one()) { group = []; next(ed.len); }
    }
    // A recorded note: to the nearest step, and round again if the tune is repeating.
    function put1(m, h, to) {
      const s = step(), end = Score.endOf(ed.song); let t = Math.round(h.t / s) * s; if (t < player.p0 - s) return; if (t < player.p0) t = player.p0; const d = drums() ? s : Math.max(s, Math.round((to - h.t) / s) * s); t = $('muLoop').checked ? t % end : t; if (t >= end) return; write([{ t, d, m, v: h.v }], 'rec' + chain);
    }
    // Written straight in, all of one recording taken back by one Undo.
    function write(list, same) {
      const end = Score.endOf(ed.song), room = Score.MAX.notes - total(), have = new Set(track().notes.map(n => n.t + '/' + n.m)), fresh = list.filter(n => n.t >= 0 && n.t < end && !have.has(n.t + '/' + n.m)).slice(0, Math.max(0, room)).map(n => ({ ...n, d: Math.min(n.d, end - n.t) })); if (!fresh.length) return 0;
      setNotes([...track().notes, ...fresh], [], same); return fresh.length;
    }
    const next = d => { ed.head = Math.min(Score.endOf(ed.song) - 1, Math.max(0, Math.round((ed.head + d) / step()) * step())); reveal(ed.head); paint(); };
    function back() { const s = step(), last = track().notes.filter(n => n.t < ed.head - 1).reduce((a, n) => Math.max(a, n.t), -1); if (last < 0) return; const gone = track().notes.filter(n => n.t === last); ed.head = last; remove(gone); reveal(last); }
    async function record() {
      if (rec) { stop(); return; } if (player.on) player.stop(); chain++; lastSame = null; rec = true; $('muOne').checked = false; const alone = !Score.heard(ed.song).some((on, i) => on && i !== ed.at && ed.song.tracks[i].notes.length); player.click = alone; show(); says(`Recording the ${I[track().inst].name.toLowerCase()} after the count.${alone ? ' You’ll hear a click to play to.' : ''}`); await player.start(true); if (!player.on) stop(); show();
    }
    function stop() { if (!rec) return; for (const m of [...held.keys()]) up(m); rec = false; player.click = false; if (player.on) player.stop(); lastSame = null; show(); says('Recorded, and tidied to the nearest step. Undo takes it all back.'); }
    const loose = () => { for (const [, h] of held) h.note.stop(music.ctx.currentTime); held.clear(); group = []; for (const k of box.querySelectorAll('.on')) k.classList.remove('on'); };
    // The piano: as many keys as there's room for; the letters are the computer's own keys. For drums, a pad for each.
    function layout() {
      if (!open() || !ed.song) return; const w = $('muPiano').clientWidth, t = track(), touch = coarse(), sig = [w, t.inst, base, ed.song.key, touch].join(); if (sig === sized || !w) return; sized = sig; loose(); const K = Score.KEYS[ed.song.key];
      if (t.inst === 'drums') { $('muPiano').className = 'pads'; $('muPiano').replaceChildren(...Score.KIT.map(([m, name], i) => { const k = PADS[i], b = el('div', { className: 'pad', 'data-m': m }, el('span', { textContent: name })); if (!touch && k) b.append(el('small', { textContent: k.replace(/Key|Digit/, '') })); return b; })); return; }
      $('muPiano').className = 'piano'; const count = Math.max(8, Math.min(22, Math.floor(w / (touch ? 42 : 38)))), W = w / count, white = [0, 2, 4, 5, 7, 9, 11], list = [];
      for (let i = 0; i < count; i++) { const m = base + 12 * Math.floor(i / 7) + white[i % 7]; if (m > 127) break; list.push([m, i * W, W, false]); } for (let i = 0; i < count - 1; i++) if (![2, 6].includes(i % 7)) { const m = base + 12 * Math.floor(i / 7) + white[i % 7] + 1; if (m < 128) list.push([m, (i + 1) * W - W * 0.3, W * 0.6, true]); }
      $('muPiano').replaceChildren(...list.map(([m, x, kw, b]) => { const q = m - base, letter = q < LOW.length ? (q < 12 ? LOW[q] : '') || HIGH[q - 12] : HIGH[q - 12], k = el('div', { className: 'pk' + (b ? ' black' : '') + (K && K.notes.includes(m % 12) ? ' in' : ''), 'data-m': m }); k.style.left = x + 'px'; k.style.width = kw + 'px'; if (m % 12 === 0) k.append(el('b', { textContent: 'C' + (m / 12 - 1) })); if (!touch && letter) k.append(el('small', { textContent: letter.replace(/Key|Digit/, '').replace('Comma', ',').replace('Period', '.') })); return k; }));
    }
    function show() {
      const s = ed.song; $('muPlayIn').setAttribute('aria-expanded', String(open())); $('muRec').textContent = rec ? '■ Stop recording' : '● Record'; $('muRec').classList.toggle('recording', rec); for (const id of ['muRest', 'muStep1']) $(id).hidden = !one(); for (const id of ['muLower', 'muHigher']) $(id).hidden = s && drums(); $('muMidi').hidden = !navigator.requestMIDIAccess; layout();
    }
    const swapTo = d => { base = Math.max(12, Math.min(96, base + d)); layout(); };
    function toggle(on = !open()) { if (rec) stop(); box.hidden = !on; $('muEdit').classList.toggle('playing', on); if (on) { from = track().inst; base = home1(); sized = ''; startAudio(true); if (music.ctx) { const i = I[from]; Band.ready(music.ctx, { tracks: [{ inst: from, notes: from === 'drums' ? Score.KIT.map(k => ({ m: k[0] })) : Array.from({ length: i.hi - i.lo + 1 }, (_, q) => ({ m: i.lo + q })) }] }); } already(); says(coarse() ? 'Tap the keys to play. Record writes down what you play.' : 'Play with the mouse, your computer’s keys or a piano keyboard. Record writes down what you play.'); } else loose(); show(); if (on && phone.matches) box.scrollIntoView({ block: 'end' }); }
    // A piano keyboard, by USB or Bluetooth. (The browser asks first. Safari has no way to do this.)
    async function connect(quiet) {
      try { midi = await navigator.requestMIDIAccess(); } catch (e) { if (!quiet) says(window !== window.top ? 'Pages inside Claude aren’t allowed to use a piano keyboard. It works on the simulator’s own website.' : 'The browser said no to using a piano keyboard. Its settings for this page can change that.'); return; }
      const find = () => { inputs = [...midi.inputs.values()].filter(i => i.state !== 'disconnected'); for (const i of inputs) i.onmidimessage = onMidi; $('muMidi').textContent = inputs.length ? `Connected: ${Score.words(inputs[0].name, 'keyboard').slice(0, 28)}` : 'No keyboard found yet'; }; midi.onstatechange = find; find();
      if (!quiet) says(inputs.length ? 'The piano keyboard is ready: play something.' : 'No piano keyboard found. Plug it in, or turn it on, and it’ll be noticed.');
    }
    const already = () => { if (!midi && navigator.permissions && navigator.requestMIDIAccess) navigator.permissions.query({ name: 'midi' }).then(q => { if (q.state === 'granted') connect(true); }).catch(() => {}); };
    const onMidi = e => { const [s, m, v] = e.data, op = s >> 4; if (!open() || !showing()) return; if (op === 9 && v) down(m, v, e); else if (op === 8 || op === 9) up(m, e); };
    // Fingers and the mouse: sliding along the keys plays them.
    const fingers = new Map(), keyAt = e => { const k = document.elementFromPoint(e.clientX, e.clientY), q = k && k.closest('#muPiano [data-m]'); return q ? +q.dataset.m : null; }, hard = (e, m) => { const k = el1(m), r = k && k.getBoundingClientRect(); return r && !drums() ? Math.round(64 + 50 * Math.min(1, (e.clientY - r.top) / r.height)) : 100; };
    $('muPiano').addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); const m = keyAt(e); if (m == null) return; try { e.target.releasePointerCapture(e.pointerId); } catch (x) { /* it had none */ } fingers.set(e.pointerId, m); down(m, hard(e, m), e); });
    addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const m = keyAt(e), was = fingers.get(e.pointerId); if (m === was) return; if (was != null) up(was, e); fingers.set(e.pointerId, m); if (m != null) down(m, hard(e, m), e); });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { const m = fingers.get(e.pointerId); if (!fingers.delete(e.pointerId)) return; if (m != null) up(m, e); });
    // The computer's keys, two rows of them, wherever the letters are printed.
    const codes = new Map(), noteOf = c => { if (drums()) { const i = PADS.indexOf(c); return i >= 0 ? Score.KIT[i][0] : null; } const a = LOW.indexOf(c), b = HIGH.indexOf(c); return a >= 0 ? base + a : b >= 0 ? base + 12 + b : null; };
    addEventListener('keydown', e => {
      if (!open() || !showing() || $('muEdit').hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input:not([type=range]):not([type=checkbox]), textarea, select, dialog, .mupick') || document.querySelector('dialog:modal')) return;
      const m = noteOf(e.code); if (m == null) { if (one() && !rec && e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); back(); } return; } e.preventDefault(); e.stopPropagation(); if (e.repeat || codes.has(e.code)) return; codes.set(e.code, m); down(m, 96, e);
    }, true);
    addEventListener('keyup', e => { const m = codes.get(e.code); if (m == null) return; codes.delete(e.code); up(m, e); }, true); addEventListener('blur', () => { codes.clear(); fingers.clear(); if (held.size) { if (rec) for (const m of [...held.keys()]) up(m); else loose(); } });
    $('muPlayIn').onclick = () => toggle(); $('muKeysClose').onclick = () => toggle(false); $('muRec').onclick = record; $('muLower').onclick = () => swapTo(-12); $('muHigher').onclick = () => swapTo(12); $('muMidi').onclick = () => connect(); $('muRest').onclick = () => next(ed.len); $('muStep1').onclick = back;
    $('muOne').onchange = () => { if (rec) stop(); group = []; show(); if (one()) says(`Each key you press goes in at the line, ${$('muLen').selectedOptions[0].textContent} long, and the line moves on. Change the length above.`); }; new ResizeObserver(layout).observe($('muPiano'));
    return { get rec() { return rec; }, open, toggle, stop, down, up, onMidi, refresh() { if (open()) { if (track().inst !== from) { from = track().inst; base = home1(); } show(); } }, close() { if (open()) toggle(false); } };
  })();

  // ----- The keyboard -----
  const spoken = () => { const n = track().notes.filter(q => q.m === ed.cur.m && q.t <= ed.cur.t && q.t + q.d > ed.cur.t).length, b = Math.floor(ed.cur.t / B), part = Math.round(ed.cur.t % B / step()); says(`${drums() ? Score.DRUMS[ed.cur.m] || 'Drum ' + ed.cur.m : Score.noteName(ed.cur.m, ed.song.key)}, bar ${Math.floor(b / ed.song.bar) + 1}, beat ${b % ed.song.bar + 1}${part ? `, step ${part + 1} of ${ed.song.feel}` : ''}${ed.song.chords[b] ? `, chord ${chordName(ed.song.chords[b])}` : ''}${n ? ': a note' : ''}`); };
  cv.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'c') { e.preventDefault(); pickChord(ed.cur.t, true); return; } const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d) {
      e.preventDefault(); ed.key = true; if (ed.sel.size) { shift(d[1] * (e.shiftKey ? 12 : 1), d[0] * (e.shiftKey ? Score.barOf(ed.song) : snap())); const f = chosen()[0]; if (f) { ed.cur = { m: f.m, t: f.t }; reveal(f.t, f.m); } return; }
      const r = Math.max(0, Math.min(rows.length - 1, (rowAt[ed.cur.m] ?? 0) - d[1] * (e.shiftKey && !drums() ? 12 : 1))), t = Math.max(0, Math.min(Score.endOf(ed.song) - snap(), ed.cur.t + d[0] * (e.shiftKey ? Score.barOf(ed.song) : snap()))); ed.cur = { m: rows[r], t }; reveal(t, ed.cur.m); spoken();
    } else if (e.key === 'Enter') { e.preventDefault(); ed.key = true; const on = track().notes.filter(q => q.m === ed.cur.m && q.t <= ed.cur.t && q.t + q.d > ed.cur.t); if (on.length) remove(on); else { hear(add(placed(ed.cur.m, ed.cur.t, ed.len))); ed.sel.clear(); refresh(); } spoken(); }
  });
  cv.addEventListener('focus', paint); cv.addEventListener('blur', paint);
  document.addEventListener('keydown', e => {
    if (!showing() || $('muEdit').hidden || !$('tour').hidden || e.target.closest('dialog') || document.querySelector('dialog:modal')) return; const typing = e.target.closest('input:not([type=range]):not([type=checkbox]), textarea, select'), k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey;
    if (k === 'escape') { if (pick1) closePick(); else if ($('muSettings').open) $('muSettings').open = false; else if (ed.sel.size) { ed.sel.clear(); says(''); refresh(); } return; }   // (Esc closes the settings, or lets go of the chosen notes)
    if (typing) return;
    if (cmd && k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } else if (cmd && k === 'y') { e.preventDefault(); redo(); }
    else if (cmd && { c: 1, v: 1, a: 1, x: 1, d: 1 }[k]) { e.preventDefault(); if (k === 'x') { ACTS.copy(); ACTS.del(); } else ACTS[{ c: 'copy', v: 'paste', a: 'all', d: 'twice' }[k]](); }
    else if ((k === 'delete' || k === 'backspace') && ed.sel.size) { e.preventDefault(); ACTS.del(); } else if (k === 'home') { e.preventDefault(); toStart(); }
    else if (k === ' ' && !e.target.closest('button, summary, input')) { e.preventDefault(); player.toggle(); }
  });

  // ----- The instruments, and the rest of the window -----
  const options = (sel, now) => { const by = {}; for (const [k, i] of Object.entries(I)) (by[i.group] || (by[i.group] = [])).push([k, i.name]); sel.replaceChildren(...Object.entries(by).map(([g, l]) => { const o = document.createElement('optgroup'); o.label = g; o.append(...l.map(([k, n]) => new Option(n, k, k === now, k === now))); return o; })); };
  const el = (tag, more = {}, ...kids) => { const x = document.createElement(tag); for (const [k, v] of Object.entries(more)) if (k in x && k !== 'list') x[k] = v; else x.setAttribute(k, v); x.append(...kids); return x; };
  let made = '', more = false;
  function tracks() {
    const s = ed.song, sig = JSON.stringify([ed.at, s.id, s.tracks.map(t => [t.inst, t.name, t.auto, t.part])]), heard = Score.heard(s), list = $('muTracks');
    if (sig !== made) {
      made = sig; const had = document.activeElement && list.contains(document.activeElement) ? document.activeElement.dataset.f : null;
      list.replaceChildren(...s.tracks.map((t, i) => {
        const on = i === ed.at, name = I[t.inst].name, sel = el('select', { 'aria-label': 'Instrument', 'data-f': 'i' + i }); options(sel, t.inst); sel.onchange = () => { const inst = sel.value, own = t.name === I[t.inst].name; pick(i); if ((inst === 'drums') !== (t.inst === 'drums') && t.notes.length) says('Drums and notes don’t match up, so the notes may land in odd places. Undo puts them back.'); setTrack(i, { ...((inst === 'drums') !== (t.inst === 'drums') && t.auto ? { auto: false } : {}), inst, name: own ? I[inst].name : t.name }); layout(); centre(); hear(track().notes.slice(0, 1).length ? track().notes.slice(0, 1) : [{ m: ed.cur.m }]); };
        const flag = (k, text, tip) => el('button', { type: 'button', textContent: text, title: tip, 'aria-label': `${text} ${name}`, 'data-k': k, 'data-f': k + i, onclick: () => setTrack(i, { [k]: !ed.song.tracks[i][k] }) }), row = el('div', { className: 'mutrack' + (on ? ' on' + (more ? ' more' : '') : ''), role: 'listitem' }, el('div', { className: 'l1' }, sel, flag('mute', 'Mute', 'Keep it quiet'), flag('solo', 'Solo', 'Hear only this one'), ...(on ? [el('button', { type: 'button', className: 'mo', textContent: 'More', 'aria-expanded': String(more), 'data-f': 'm' + i, onclick: e => { more = row.classList.toggle('more'); e.target.setAttribute('aria-expanded', String(more)); } })] : [])));
        row.style.setProperty('--tk', `var(${colourOf(i)})`); if (t.auto) row.classList.add('auto'); if (t.auto || t.name !== name) row.append(el('div', { className: 'nm', textContent: t.auto ? 'Follows the tune' : t.name }));
        if (on) { const slide = (k, label, min, max) => { const x = el('input', { type: 'range', min, max, value: t[k], 'aria-label': label, 'data-k': k, 'data-f': k + i }); x.oninput = () => setTrack(i, { [k]: +x.value }, k + i); x.onchange = () => { lastSame = null; }; if (k === 'pan') x.ondblclick = () => setTrack(i, { pan: 0 }); return x; }; row.append(el('div', { className: 'l2' }, el('span', { textContent: 'Volume' }), slide('vol', 'Volume', 0, 100), el('span', { textContent: 'Left–right' }), slide('pan', 'Left to right', -50, 50)), el('button', { type: 'button', className: 'outb', textContent: 'Remove', 'aria-label': `Remove the ${name}`, 'data-f': 'x' + i, disabled: s.tracks.length < 2 || !t.auto && s.tracks.filter(q => !q.auto).length < 2, onclick: () => takeOut(i) })); }
        else row.onclick = e => { if (!e.target.closest('button, select')) pick(i); };
        if (!on) { const b = el('button', { type: 'button', className: 'go', 'aria-label': `Edit the notes: ${name}`, 'data-f': 'e' + i, onclick: () => pick(i) }, el('span', { className: 'wide', textContent: 'Edit' }), el('span', { className: 'thin', textContent: name })); row.firstChild.append(b); } return row;
      }));
      if (had) { const f = list.querySelector(`[data-f="${had}"]`); if (f) f.focus(); }
    }
    [...list.children].forEach((row, i) => { const t = s.tracks[i]; row.classList.toggle('off', !heard[i]); for (const b of row.querySelectorAll('button[data-k]')) b.setAttribute('aria-pressed', String(t[b.dataset.k])); for (const x of row.querySelectorAll('input[data-k]')) if (+x.value !== t[x.dataset.k]) x.value = t[x.dataset.k]; });
    if ($('muBackBand').value !== s.band) $('muBackBand').value = s.band; $('muSuggest').disabled = !(leadOf(s) && leadOf(s).notes.length); $('muHits').checked = s.hits.length > 0;
    $('muAdd').disabled = s.tracks.length >= Score.MAX.tracks;
  }
  function pick(i) { if (i === ed.at) return; keys.stop(); ed.at = i; ed.sel.clear(); refresh(); centre(); paint(); const r = $('muTracks').children[i]; if (r) r.scrollIntoView({ block: 'nearest' }); }
  function takeOut(i) {
    const t = ed.song.tracks[i], s = { ...ed.song, sits: t.auto ? [...ed.song.sits, t.part] : ed.song.sits, tracks: ed.song.tracks.filter((_, k) => k !== i) }, name = I[t.inst].name.toLowerCase(); ed.sel.clear(); ed.at = Math.min(ed.at, s.tracks.length - 1); change(s); ed.at = Math.min(ed.at, ed.song.tracks.length - 1); refresh(); centre();
    says(t.auto ? `The ${name} sits out. Choose the band again to have everybody back.` : t.part && ed.song.band ? `Removed your ${name}. The band plays its own again.` : `Removed the ${name}. Undo brings it back.`);
  }
  // The next one to add: what a band is most likely missing.
  function addOne() { const s = ed.song, have = new Set(s.tracks.map(t => t.inst)), inst = ['fiddle', 'piano', 'bass', 'drums', 'guitar', 'strings', 'trumpet', 'flute', 'sax', 'trombone', 'banjo', 'accordion'].find(k => !have.has(k)) || 'piano'; change({ ...s, tracks: [...s.tracks, Score.track(inst)] }); pick(ed.song.tracks.length - 1); says(`Added: ${I[inst].name}. Choose another in its menu.`); }
  function buttons() {
    const n = ed.sel.size; $('muPlay').textContent = player.on ? 'Stop' : 'Play'; $('muUndo').disabled = !ed.undo.length; $('muRedo').disabled = !ed.redo.length;
    for (const b of document.querySelectorAll('.muacts [data-act]')) b.disabled = b.dataset.act === 'all' ? !track().notes.length : b.dataset.act === 'paste' ? !ed.clip || ed.clip.drums !== drums() : !n || (drums() && /up|down/.test(b.dataset.act));
    for (const b of $('muTool').children) b.setAttribute('aria-pressed', String(b.dataset.tool === ed.tool)); $('muChordBox').hidden = drums();
  }
  let lens = '';
  function songFacts() {
    const s = ed.song, set = (id, v) => { if (document.activeElement !== $(id) || $(id).tagName === 'SELECT') $(id).value = v; }; set('muName', s.name); set('muTempo', Math.round(s.bpm)); set('muFeel', s.feel); set('muBar', s.bar); set('muBars', s.bars); set('muKey', s.key);
    const beats = Score.beatsOf(s), sec = Math.round(beats / s.bpm * 60); $('muFits').textContent = `${plural(beats, 'beat')}, ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}. ${beats === 64 || beats === 96 ? `The length of ${beats === 64 ? 'most dances' : 'a longer dance (AABBCC)'}.` : 'Most dances are 64 beats: 32 bars of 2.'}`;
    $('muWaltz').hidden = s.bar !== 3; if (lens !== String(s.feel)) { lens = String(s.feel); const L = s.feel === 4 ? [[1 / 8, '⅛ beat'], [1 / 4, '¼ beat'], [1 / 2, '½ beat'], [1, '1 beat'], [1.5, '1½ beats'], [2, '2 beats'], [4, '4 beats'], [8, '8 beats']] : [[1 / 6, '⅙ beat'], [1 / 3, '⅓ beat'], [2 / 3, '⅔ beat'], [1, '1 beat'], [2, '2 beats'], [4, '4 beats'], [8, '8 beats']]; $('muLen').replaceChildren(...L.map(([b, n]) => new Option(n, Math.round(b * B)))); if (!L.some(([b]) => Math.round(b * B) === ed.len)) ed.len = Math.round(L[s.feel === 4 ? 2 : 1][0] * B); $('muLen').value = ed.len; }
  }
  function refresh() { if (!ed.song || $('muEdit').hidden) return; layout(); tracks(); buttons(); songFacts(); keys.refresh(); paint(); }
  new ResizeObserver(() => { if (ed.song && !$('muEdit').hidden) { layout(); paint(); } }).observe(grid);
  const toStart = () => { if (player.on) player.seek(0); else ed.head = 0; wandered = 0; grid.scrollLeft = 0; paint(); };

  // ----- Beginning, opening, closing -----
  // One of the old tunes as a song to change: played by any of the BANDS, or for a piece by its own players.
  const bandFor = (t, id) => BANDS[id] || BANDS[t.band] || (t.players ? t : BANDS.small);
  function fromTune(t, melody = true, band = '') {
    const name = melody ? `${t.name} (my version)` : t.n === 3 ? 'New jig' : 'New reel'; if (Object.hasOwn(BANDS, band) || !t.players) return tuneSong(t, Object.hasOwn(BANDS, band) ? band : t.band || 'small', { name, empty: !melody });
    const s = arrange(t, t, { name }); return { ...s, chords: tuneLayout(t).beats.map(b => b.ch || ''), tracks: s.tracks.map(({ part, auto, ...q }) => q) };   // (a piece with parts of its own: they're all yours to change)
  }
  // Hearing one before opening it: played straight through, once.
  const taste = { key: '', timer: 0, chans: [], old: [],
    async play(t, band, key, bpm = 0, own = []) {
      this.stop(); const D = player.room(); if (!D) { $('muHomeSays').textContent = 'This browser can’t play sound.'; return; }
      const list = t.medley ? setSongs(t, own) : [t.tracks ? t : arrange(t, bandFor(t, band), { hits: key === 'dance' && settings.bigHits ? balances() : [] })], ac = music.ctx; if (!list.length) return;
      const rate = (bpm || (t.medley ? tempoNow() : list[0].bpm)) / 60 * B; this.key = key; this.show(t, t.tracks || t.medley ? null : bandFor(t, band)); await Promise.all([ac.resume().catch(() => {}), Band.ready(ac, list[0])]); if (this.key !== key) return;
      let i = -1, next = 0, end = 0, t0 = ac.currentTime + 0.08; const turn = () => { i++; if (list[i] !== list[i - 1]) { const old = this.chans; setTimeout(() => { for (const c of old) c.close(); }, 3000); this.old.push(...old); this.chans = list[i].tracks.map(q => Band.channel(D, q.inst, q.vol, q.pan)); } if (i) t0 += end / rate; end = Score.endOf(list[i]); next = 0; if (list[i + 1]) Band.ready(ac, list[i + 1]); if (t.medley) this.now(t, i); }; turn();
      const more = () => { for (;;) { const far = Math.min(end, (ac.currentTime - t0 + (document.hidden ? 1.6 : 0.25)) * rate); if (far > next) { playSpan(list[i], this.chans, next, far, t0 + next / rate, rate, false); next = far; } if (next >= end && i + 1 < list.length) turn(); else break; } if ((ac.currentTime - t0) * rate > end + rate * 0.8) this.stop(); };
      more(); this.timer = setInterval(more, 40);
    },
    // Which tune of a medley it's on.
    now(m, i) { let k = 0; for (const [n, q] of m.medley.entries()) { if (i < k + q.times) { if (this.key === 'set') [...$('msList').children].forEach((li, j) => li.classList.toggle('on', j === n)); $('muNowSays').lastChild.textContent = `${nameOf(q.tune)}${q.times > 1 ? `, time ${i - k + 1} of ${q.times}` : ''}`; return; } k += q.times; } },
    stop() { this.key = ''; clearInterval(this.timer); this.timer = 0; for (const c of [...this.chans, ...this.old]) { c.stop(); setTimeout(() => c.close(), 400); } this.chans = []; this.old = []; this.show(); },
    show(t, band) {
      $('muNow').hidden = !t; for (const id of ['muNowDance', 'muNowOpen']) $(id).onclick = null;
      if (t) {
        const id = band && Object.keys(BANDS).find(k => BANDS[k] === band) || '', key = this.key; $('muNowSays').replaceChildren(el('b', { textContent: t.name }), ' ', el('span', { textContent: t.medley ? 'Your medley.' : t.tracks ? 'One of yours.' : `${t.by ? `by ${t.by}. ` : ''}${t.about}` }));
        $('muNowBand').parentNode.hidden = !band || key === 'dance'; if (band) { $('muNowBand').replaceChildren(...(t.players ? [new Option('Its own players', '')] : []), ...[...$('band').children].map(c => c.cloneNode(true))); $('muNowBand').value = id; $('muNowBand').onchange = e => this.play(t, e.target.value, key); }
        $('muNowDance').hidden = !t.tracks && !t.medley && !TUNES.includes(t); $('muNowDance').onclick = () => (t.medley ? dance('set:' + t.id) : t.tracks ? dance('song:' + t.id) : dance(t.id, id)); $('muNowOpen').onclick = () => (t.medley ? editSet(t) : t.tracks ? (this.stop(), edit(t)) : take(t, id)); $('muNowOpen').hidden = !!t.medley && !$('muSet').hidden;
      }
      for (const c of document.querySelectorAll('.mucard, .mutune')) { const on = c.dataset.key === this.key && !!t, b = c.querySelector('.hear'); c.classList.toggle('on', on); b.textContent = on ? '■' : '▶'; b.setAttribute('aria-label', `${on ? 'Stop' : 'Listen to'} ${c.dataset.name}`); }
      if (!t) for (const li of $('msList').children) li.classList.remove('on');
      $('msPlay').textContent = t && t.medley ? '■ Stop' : '▶ Listen'; $('muGiftHear').textContent = this.key === 'gift' ? '■ Stop' : '▶ Listen'; $('muTry').textContent = this.key === 'dance' && t ? '■ Stop' : '▶ Listen';
    } };
  // (It's kept in My music from the first change, not before: looking round doesn't fill the box.)
  const take = (t, band) => { taste.stop(); edit(fromTune(t, true, band), 'Change anything you like. Your version is saved from the first change.'); };
  const NEW = { reel: () => Score.blank({ name: 'New reel', key: 'D' }), jig: () => Score.blank({ name: 'New jig', feel: 3, key: 'D' }), reelband: () => fromTune(TUNES.find(t => t.id === 'soldier'), false), jigband: () => fromTune(TUNES.find(t => t.id === 'haste'), false),
    waltz: () => Score.blank({ name: 'New waltz', key: 'G', bar: 3, bpm: 120 }), waltzband: () => ({ ...fromTune(PIECES.find(t => t.id === 'breakwaltz'), false), name: 'New waltz' }) };
  function edit(song, note = '') {
    keys.close(); player.stop(); Object.assign(ed, { song, at: 0, undo: [], redo: [], head: 0, ppb: view.w && view.w < 500 ? 44 : 56 }); ed.sel.clear(); lastSame = null; made = lens = '';
    $('muHome').hidden = true; $('muEdit').hidden = false; $('muSaved').textContent = musicBox.get(song.id) ? 'Saved on this device' : ''; grid.scrollLeft = 0; refresh(); centre(); paint();
    says(note || (song.tracks.some(t => t.notes.length) ? '' : coarse() ? 'Tap the grid to add a note. Drag a note to move it, or its right-hand end to stretch it. Tap it twice to delete it.' : 'Click the grid to add a note, and drag to make it longer. Drag a note to move it, or its right-hand end to stretch it. Click it twice to delete it.'));
    if (music.ctx) Band.ready(music.ctx, song);
  }
  // ----- Medleys -----
  const nameOf = v => { const t = v.startsWith('song:') ? songOf(v) : TUNES.find(q => q.id === v); return t ? t.name : 'A tune that’s been deleted'; };
  // A medley as the songs to play, in order, one for each time through.
  const setSongs = (m, own = []) => m.medley.flatMap(q => { const s = q.tune.startsWith('song:') ? own.find(x => 'song:' + x.id === q.tune) || songOf(q.tune) : arrange(TUNES.find(t => t.id === q.tune), BANDS[q.band] || BANDS[settings.band] || BANDS[DEFAULT_BAND]); return s ? Array(q.times).fill(s) : []; });
  let set = null, setSoon = null; const newSet = () => { const more = [...$('tune').options].find(o => o.value === settings.tune && TUNES.some(t => t.id === o.value)), first = more && more.value !== 'cockade' && more.value !== 'dream' ? more.value : 'soldier'; editSet({ id: 'm' + Score.newId(), name: 'New medley', medley: [[first, 3], ['cockade', 3], ['dream', 2]].map(([tune, times]) => ({ tune, band: '', times })), updated: Date.now() }, true); };
  async function saveSet() { clearTimeout(setSoon); setSoon = null; if (!set) return; const ok = await musicBox.sets.put(set); $('msSaved').textContent = ok ? 'Saved on this device' : 'This browser isn’t keeping it.'; tuneList(); }
  function changeSet(more, soft) { set = { ...set, ...more, updated: Date.now() }; $('msSaved').textContent = 'Saving…'; clearTimeout(setSoon); setSoon = setTimeout(saveSet, 400); if (taste.key === 'set') taste.stop(); if (!soft) drawSet(); }
  function editSet(m, fresh) { taste.stop(); set = m; $('muHome').hidden = true; $('muSet').hidden = false; $('musicPage').scrollTop = 0; if (phone.matches) scrollTo(0, 0); $('msName').value = m.name; $('msSaved').textContent = musicBox.sets.get(m.id) ? 'Saved on this device' : ''; if (fresh) saveSet(); drawSet(); }
  function drawSet() {
    const list = set.medley, had = document.activeElement && document.activeElement.dataset.f, item = (i, more) => changeSet({ medley: list.map((q, k) => (k === i ? { ...q, ...more } : q)) }), move = (i, d) => { const l = [...list]; [l[i], l[i + d]] = [l[i + d], l[i]]; changeSet({ medley: l }); const b = $('msList').children[i + d].querySelector(`[data-d="${d}"]`); (b.disabled ? $('msList').children[i + d].querySelector('select') : b).focus(); };
    $('msList').replaceChildren(...list.map((q, i) => {
      const t = TUNES.find(x => x.id === q.tune), mine = q.tune.startsWith('song:'), s = mine && songOf(q.tune), tune = el('select', { 'aria-label': `Tune ${i + 1}`, 'data-f': 't' + i, onchange: e => item(i, { tune: e.target.value }) }), band = el('select', { 'aria-label': `Band for tune ${i + 1}`, 'data-f': 'b' + i, disabled: mine, onchange: e => item(i, { band: e.target.value }) });
      tune.append(...[...$('tune').children].filter(c => c.tagName === 'OPTGROUP' && c.label !== 'My medleys').map(c => c.cloneNode(true))); if (mine && !s) tune.prepend(new Option('A tune that’s been deleted', q.tune)); tune.value = q.tune; band.append(new Option(mine ? 'Its own instruments' : 'The band chosen for the dance', ''), ...(mine ? [] : [...$('band').children].map(c => c.cloneNode(true)))); band.value = mine ? '' : q.band;
      const key = t ? t.key : s && s.key; return el('li', {}, el('span', { className: 'n', textContent: i + 1 }), tune, band, el('label', { className: 'times' }, 'Times ', el('input', { type: 'number', min: 1, max: 20, value: q.times, 'aria-label': `How many times to play tune ${i + 1}`, 'data-f': 'n' + i, onchange: e => item(i, { times: Math.max(1, Math.min(20, Math.round(+e.target.value) || 1)) }) })), el('span', { className: 'small k', textContent: key ? keyWords(key) : '' }),
        el('span', { className: 'mv' }, el('button', { type: 'button', textContent: '↑', 'data-d': -1, 'aria-label': `Move ${nameOf(q.tune)} up`, disabled: !i, onclick: () => move(i, -1) }), el('button', { type: 'button', textContent: '↓', 'data-d': 1, 'aria-label': `Move ${nameOf(q.tune)} down`, disabled: i === list.length - 1, onclick: () => move(i, 1) }), el('button', { type: 'button', textContent: 'Remove', 'aria-label': `Remove ${nameOf(q.tune)}`, disabled: list.length < 2, onclick: () => changeSet({ medley: list.filter((_, k) => k !== i) }) })));
    }));
    if (had) { const f = $('msList').querySelector(`[data-f="${had}"]`); if (f) f.focus(); }
    const songs = setSongs(set), beats = songs.reduce((a, s) => a + Score.beatsOf(s), 0), sec = Math.round(beats / tempoNow() * 60), per = (floorDance.danced && floorDance.danced.perPass) || 64, times = list.reduce((a, q) => a + q.times * passesOf(q.tune), 0), runs = floorDance.danced && floorDance.danced.passes.length;
    $('msFits').textContent = `${plural(list.reduce((a, q) => a + q.times, 0), 'time')} through in all: ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} at ${Math.round(tempoNow())} beats a minute. ${!runs ? '' : times < runs ? `The dance runs ${runs} times, so the last tune plays ${plural(runs - times, 'time')} more.` : times > runs ? `The dance runs ${runs} times, so it ends before the medley does.` : `Just right for the dance, which runs ${runs} times.`}${list.some(q => { const t = TUNES.find(x => x.id === q.tune); return t && tuneLength(t) !== (per === 96 ? 96 : 64); }) ? ` A tune that isn’t as long as the dance is swapped for one that is while they dance.` : ''}`;
    $('msAdd').disabled = list.length >= MEDLEY_MAX;
  }
  function closeSet() { if (setSoon) saveSet(); set = null; $('muSet').hidden = true; }
  $('msBack').onclick = () => home(); $('msName').oninput = e => changeSet({ name: Score.words(e.target.value, 'My medley') }, true); $('msAdd').onclick = () => { const have = new Set(set.medley.map(q => q.tune)), n = (TUNES.find(t => t.id === set.medley[set.medley.length - 1].tune) || { n: 4 }).n, t = TUNES.find(q => !have.has(q.id) && q.n === n && tuneLength(q) === 64) || TUNES[0]; changeSet({ medley: [...set.medley, { tune: t.id, band: '', times: 2 }] }); };
  $('msPlay').onclick = () => (taste.key ? taste.stop() : taste.play(set, '', 'set')); $('msDance').onclick = async () => { const id = set.id; await saveSet(); dance('set:' + id); };
  // A book's tune as the dancers would have it, as a song.
  const bookSong = t => { const hits = settings.bigHits ? balances() : [], s = tuneSong(t, settings.band); return { ...(hits.length ? withBand({ ...s, hits }) : s), bpm: tempoNow() }; };
  function begin(song, note) { taste.stop(); edit(song, note); ed.song = song; save(); }
  let gone = null;
  async function home(note = '') {
    keys.close(); player.stop(); taste.stop(); if (saveSoon) await save(); ed.song = null; closeSet(); $('muEdit').hidden = true; $('muHome').hidden = false; $('musicPage').scrollTop = 0; await musicBox.ready();
    const all = musicBox.all(); $('muHomeSays').textContent = note;
    if (gone && note) $('muHomeSays').append(' ', el('button', { type: 'button', textContent: 'Undo', onclick: async () => { const s = gone; gone = null; await (s.medley ? musicBox.sets : musicBox).put(s); tuneList(); home(); } }));
    const sets = musicBox.sets.all(); $('muSets').hidden = !sets.length; $('muSetList').replaceChildren(...sets.map(m => {
      const key = 'set:' + m.id, row = el('div', { className: 'mutune' }, el('button', { type: 'button', className: 'hear', textContent: '▶', 'aria-label': `Listen to ${m.name}`, onclick: () => (taste.key === key ? taste.stop() : taste.play(m, '', key)) }), el('div', {}, el('b', { textContent: m.name }), el('small', { textContent: m.medley.map(q => `${nameOf(q.tune)} × ${q.times}`).join(', ') })), el('button', { type: 'button', textContent: 'Open', 'aria-label': `Open ${m.name}`, onclick: () => editSet(m) }), el('button', { type: 'button', textContent: 'Delete', 'aria-label': `Delete ${m.name}`, onclick: async () => { await musicBox.sets.del(m.id); gone = m; tuneList(); home(`Deleted “${m.name}”.`); } })); row.dataset.key = key; row.dataset.name = m.name; return row; }));
    $('muMine').hidden = !all.length; $('muList').replaceChildren(...(all.length ? all.map(s => { const b = Score.beatsOf(s), u = new Set(s.tracks.map(t => I[t.inst].name.toLowerCase())), say = [...u].slice(0, 4).join(', ') + (u.size > 4 ? ` and ${u.size - 4} more` : '');
      const key = 'song:' + s.id, row = el('div', { className: 'mutune' }, el('button', { type: 'button', className: 'hear', textContent: '▶', 'aria-label': `Listen to ${s.name}`, onclick: () => (taste.key === key ? taste.stop() : taste.play(s, '', key)) }), el('div', {}, el('b', { textContent: s.name }), el('small', { textContent: `${plural(b / s.bar, 'bar')}, ${say}` })), el('button', { type: 'button', textContent: 'Open', 'aria-label': `Open ${s.name}`, onclick: () => { taste.stop(); edit(s); } }), el('button', { type: 'button', textContent: 'Copy', 'aria-label': `Make a copy of ${s.name}`, onclick: async () => { await musicBox.put({ ...s, id: Score.newId(), name: Score.words(s.name.slice(0, 52) + ' (copy)'), updated: Date.now() }); tuneList(); home(); } }), el('button', { type: 'button', textContent: 'Delete', 'aria-label': `Delete ${s.name}`, onclick: async () => { await musicBox.del(s.id); gone = s; tuneList(); home(`Deleted “${s.name}”.`); } })); row.dataset.key = key; row.dataset.name = s.name; return row; }) : []));
  }
  async function openFile(f) {
    const tell = t => { if ($('muHome').hidden) says(t); else $('muHomeSays').textContent = t; };
    if (!f) return; if (f.size > 8e6) { tell('That file is too big to be a tune.'); return; }
    try { const { song, said } = Score.fromMidi(await f.arrayBuffer(), f.name); if (saveSoon) await save(); begin(song, `Opened “${f.name}”. ${said.join(' ')}`.trim()); } catch (e) { tell(/MIDI file|no notes/.test(e.message) ? e.message : 'That file couldn’t be read.'); }
  }
  // ----- Share or save: a link, an audio file, a MIDI file -----
  // `it` is a song, or a medley.
  const saver = (() => {
    let it = null, busy = false; const say = t => { $('saverNote').textContent = t; }, tunes = () => (it.medley ? setSongs(it) : Array(times()).fill(it)), times = () => Math.max(1, Math.min(30, Math.round(+$('saveTimes').value) || 1)), bpm = () => (it.medley ? tempoNow() : it.bpm), SR = 44100;
    const fileName = (n, ext) => (n.replace(/[‘’]/g, '\'').replace(/[\\/:*?"<>|“”]+/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '') || 'tune') + ext, file = ext => fileName(it.name, ext), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const secs = () => tunes().reduce((a, s) => a + Score.beatsOf(s), $('savePotatoes').checked ? 4 : 0) / bpm() * 60 + 2.5;
    const size = () => { const s = secs(); $('saveSize').textContent = `${clock(s)} long, about ${Math.max(1, Math.round(s * SR * 4 / 1e6))} MB (a WAV file).`; };
    function open(x) { if (busy) return; it = x; if (!(it.medley ? tunes() : it.tracks.filter(t => t.notes.length)).length) { says('There are no notes to share or save yet.'); return; } player.stop(); taste.stop(); $('saveTitle').textContent = `Share or save “${it.name}”`; $('saveTimesBox').hidden = $('saveSheetBox').hidden = $('saveMidiBox').hidden = !!it.medley; say(''); size(); $('saveDialog').showModal(); }
    async function link() {
      const songs = it.medley ? [...new Set(it.medley.map(q => q.tune))].filter(t => t.startsWith('song:')).map(songOf) : []; if (songs.some(s => !s)) { say('One of its tunes has been deleted, so there’s no link to make.'); return; }
      const url = linkHome() + '#tune=' + await packTune(it, songs), long = url.length > 2000; $('saveDialog').close(); showLink({ title: it.medley ? 'Share this medley' : 'Share this tune', link: url, subject: it.name, name: `“${it.name}”`, thing: it.medley ? 'the medley' : 'the tune', what: `Anyone who opens this link can hear “${it.name}”, dance to it and keep it.${long ? ` It’s a long one (${url.length.toLocaleString()} letters): email carries it, but some chat apps cut long links short.` : ''}`, about: 'The link is the music: its notes and instruments are packed into the address itself. Nothing is stored on a website.' });
    }
    // The sound itself, worked out faster than it plays: each tune once, with its last notes ringing over the next, and written
    // as many times as it's played. (Kept as whole numbers, a piece at a time: a dance's worth is too big to hold twice.)
    async function mix(list, rate, before, tell = () => {}) {
      const out = [], all = before ? [before, ...list] : list; let tail = [new Float32Array(0), new Float32Array(0)], at = 0, was = null, made = null, peak = 0, sum = 0; const frames = b => Math.round(b * SR);
      for (let i = 0; i <= all.length; i++) {
        const s = all[i]; if (s && s !== was) { tell(i / all.length); const len = Score.endOf(s) / rate, ac = new OfflineAudioContext(2, frames(len + 2.5), SR); await Band.ready(ac, s); const D = Band.desk(ac, ac.destination, 1.5), chans = s.tracks.map(t => Band.channel(D, t.inst, t.vol, t.pan)); playSpan(s, chans, 0, Score.endOf(s), 0, rate, false); const b = await ac.startRendering(); made = [b.getChannelData(0), b.getChannelData(1)]; was = s; }
        const next = s ? at + Score.endOf(s) / rate : at + 2.5, n = frames(next) - frames(at), bytes = new DataView(new ArrayBuffer(n * 4)), left = [0, 1].map(() => new Float32Array(s ? Math.max(made[0].length - n, tail[0].length - n, 0) : 0));
        for (let c = 0; c < 2; c++) { const a = s ? made[c] : [], t = tail[c]; for (let k = 0; k < n; k++) { const x = Math.max(-1, Math.min(1, (a[k] || 0) + (t[k] || 0))); peak = Math.max(peak, Math.abs(x)); sum += x * x; bytes.setInt16(k * 4 + c * 2, Math.round(x * 32767), true); } for (let k = 0; k < left[c].length; k++) left[c][k] = (a[k + n] || 0) + (t[k + n] || 0); }
        out.push(new Blob([bytes.buffer])); tail = left; at = next; await new Promise(ok => setTimeout(ok));
      }
      const size = out.reduce((a, b) => a + b.size, 0), H = new DataView(new ArrayBuffer(44)), txt = (o, t) => [...t].forEach((c, i) => H.setUint8(o + i, c.charCodeAt(0))); txt(0, 'RIFF'); H.setUint32(4, 36 + size, true); txt(8, 'WAVEfmt '); H.setUint32(16, 16, true); H.setUint16(20, 1, true); H.setUint16(22, 2, true); H.setUint32(24, SR, true); H.setUint32(28, SR * 4, true); H.setUint16(32, 4, true); H.setUint16(34, 16, true); txt(36, 'data'); H.setUint32(40, size, true);
      return { blob: new Blob([H.buffer, ...out], { type: 'audio/wav' }), secs: at, peak, rms: Math.sqrt(sum / (size / 2)) };
    }
    async function wav() {
      if (busy) return; const list = tunes(), name = file('.wav'); busy = true; $('saveWav').disabled = true; say('Playing it into a file…');
      try { const { blob } = await mix(list, bpm() / 60 * B, $('savePotatoes').checked ? potatoes(list[0], 4) : null, p => say(`Playing it into a file… ${Math.round(p * 100)}%`)); told(await cardBox.saveFile(name, blob, 'audio/wav'), name, 'audio'); } catch (e) { say('It wouldn’t fit in this device’s memory. Try fewer times through.'); } finally { busy = false; $('saveWav').disabled = false; }
    }
    const told = (r, name, kind, more = '') => say(r === 'saved' ? `Saved “${name}” (usually in your Downloads folder).${more}` : r === 'declined' ? '' : window.claude ? `Pages inside Claude aren’t allowed to save ${kind} files like this. It works on the simulator’s own website: a link takes the tune there.` : 'Couldn’t save a file here.');
    async function midi() { const name = file('.mid'); told(await cardBox.saveFile(name, Score.toMidi(it), 'audio/midi'), name, 'MIDI', it.tracks.some(t => t.mute && t.notes.length) ? ' Muted instruments are in it too, and other programs may play them.' : ''); }
    $('saveClose').onclick = () => $('saveDialog').close(); $('saveLink').onclick = link; $('saveWav').onclick = wav; $('saveMidi').onclick = midi; $('saveTimes').oninput = $('savePotatoes').onchange = size;
    $('saveSheet').onclick = () => { $('saveDialog').close(); sheet.open(it); };
    return { open, mix, fileName };
  })();
  // ----- Sheet music (what's drawn is in the script called `sheet`) -----
  const sheet = (() => {
    let s = null, r = null; const say = t => { $('sheetNote').textContent = t; };
    const drawn = (node, html) => { node.innerHTML = html; return node; };   // (only ever given Sheet's own drawings, which have made every name safe)
    function draw() {
      const v = $('sheetPart').value, drum = +v >= 0 && s.tracks[+v].inst === 'drums'; $('sheetPitch').disabled = drum; $('sheetChordsBox').hidden = !s.chords.some(Boolean); r = Sheet.write(s, { track: +v >= 0 ? +v : v, pitch: drum ? 'C' : $('sheetPitch').value, chords: $('sheetChords').checked }); if (!r) return;
      const left = el('span', {}), right = el('span', { textContent: [r.who, r.forWhom].filter(Boolean).join(', ') }); left.append(r.pace, drawn(el('span', { className: 'beat' }), r.beat), ` = ${r.bpm}`);
      $('sheetPaper').replaceChildren(el('h3', { textContent: r.title }), el('div', { className: 'top' }, left, right), ...r.systems.map(x => drawn(el('div', { className: 'line' }), x.svg)), el('p', { className: 'foot', textContent: 'Written out by the Folk Dance Simulator' }));
    }
    function open(song) {
      s = song; const parts = s.tracks.map((t, i) => [t, i]).filter(([t]) => t.notes.length); $('sheetPart').replaceChildren(...(parts.some(([t]) => t.inst !== 'drums') ? [new Option('The tune', 'tune')] : []), ...parts.map(([t, i]) => new Option(t.name, i)), ...(parts.length > 1 ? [new Option('Everyone together', 'all')] : [])); $('sheetPitch').value = 'C'; say(''); draw(); $('sheetDialog').showModal(); $('sheetDialog').scrollTop = 0;
    }
    // On paper, only the music: a copy of it goes at the end of the page, and everything else is hidden while it prints.
    function print() {
      let p = $('printPaper'); if (p) p.remove(); p = $('sheetPaper').cloneNode(true); p.id = 'printPaper'; document.body.append(p); document.body.classList.add('printing'); const title = document.title; document.title = r.title; const back = () => { document.body.classList.remove('printing'); document.title = title; p.remove(); removeEventListener('afterprint', back); }; addEventListener('afterprint', back); window.print();
    }
    // As one picture: the title and the lines, one under another.
    async function picture() {
      const W = r.systems[0].w, X = 60, k = W / 1000, line = (y, size, text, more = '') => `<text x="${W / 2 + X}" y="${y}" font-size="${size}" text-anchor="middle" ${more}>${esc(text)}</text>`; let y = 70 * k, body = line(y, 34 * k, r.title, 'font-weight="bold"'); y += 40 * k; const lead = `${r.pace ? r.pace + ' ' : ''}`, about = [r.who, r.forWhom].filter(Boolean).join(', ');
      body += `<text x="${X}" y="${y}" font-size="${19 * k}">${esc(lead)}</text><svg x="${X + lead.length * 9.5 * k}" y="${y - 27 * k}" width="${20 * k}" height="${32 * k}" preserveAspectRatio="xMinYMax meet"${r.beat.slice(r.beat.indexOf(' viewBox'))}<text x="${X + (lead.length * 9.5 + 22) * k}" y="${y}" font-size="${19 * k}">= ${r.bpm}</text><text x="${W + X}" y="${y}" font-size="${19 * k}" text-anchor="end">${esc(about)}</text>`; y += 14 * k;
      for (const x of r.systems) { body += `<svg x="${X}" y="${y}" width="${x.w}" height="${x.h}"${x.svg.slice(x.svg.indexOf(' viewBox'))}`; y += x.h + 10; } y += 24 * k; body += line(y, 13 * k, 'Written out by the Folk Dance Simulator', 'fill="#555"'); y += 40 * k;
      const w = W + 2 * X, z = Math.min(2, 14000 / y, Math.sqrt(3e7 / (w * y))), img = new Image(), c = document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(y * z); img.src = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${w} ${y}" font-family="Georgia, 'Times New Roman', serif"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`], { type: 'image/svg+xml' }));
      try { await img.decode(); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const b = await new Promise(ok => c.toBlob(ok, 'image/png')); const name = saver.fileName(r.title + (r.who ? ' - ' + r.who : ''), '.png'), done = await cardBox.saveFile(name, b, 'image/png'); say(done === 'saved' ? `Saved “${name}”.` : done === 'declined' ? '' : 'Couldn’t save a file here.'); } catch (e) { say('Couldn’t make the picture here.'); } finally { URL.revokeObjectURL(img.src); }
    }
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('sheetPart').onchange = () => { const t = s.tracks[+$('sheetPart').value]; $('sheetPitch').value = Sheet.usual(t); draw(); }; $('sheetPitch').onchange = () => { say({ C: 'For fiddle, flute, piano, guitar and most others.', Bb: 'For trumpet, clarinet and tenor sax.', Eb: 'For alto and baritone sax.', F: 'For French horn.' }[$('sheetPitch').value]); draw(); }; $('sheetChords').onchange = draw; $('sheetClose').onclick = () => $('sheetDialog').close(); $('sheetPrint').onclick = print; $('sheetPicture').onclick = picture; $('sheetPrint').hidden = window !== window.top;
    return { open };
  })();
  // A tune somebody shared, before you've said whether to keep it.
  let gift = null;
  async function gift1(got) {
    await home(); gift = got; const g = $('muGift'), s = got && got.song; g.hidden = false; for (const id of ['muGiftHear', 'muGiftKeep', 'muGiftDance']) $(id).hidden = !s; $('muGiftName').textContent = s ? s.name : 'That link to a tune is incomplete';
    $('muGiftSays').textContent = !s ? 'It can’t be opened. Ask for it again, and check that all of it was copied.' : s.medley ? `Someone shared this medley with you: ${plural(s.medley.length, 'tune')}.` : `Someone shared this tune with you: ${plural(s.bars, 'bar')}, ${[...new Set(s.tracks.filter(t => t.notes.length).map(t => I[t.inst].name.toLowerCase()))].slice(0, 5).join(', ')}.`; $('musicPage').scrollTop = 0; scrollTo(0, 0);
  }
  async function keepGift() { if (!gift) return null; const { song, songs } = gift, r = await addTunes([...songs, song]); gift = null; $('muGift').hidden = true; taste.stop(); return song.medley ? 'set:' + r.set : 'song:' + r.ids[r.ids.length - 1]; }
  $('muGiftHear').onclick = () => { if (taste.key === 'gift') { taste.stop(); return; } taste.play(gift.song, '', 'gift', 0, gift.songs); }; $('muGiftKeep').onclick = async () => { const n = gift.song.name; await keepGift(); home(`Kept “${n}” in your music.`); }; $('muGiftDance').onclick = async () => { const v = await keepGift(); if (v) dance(v); }; $('muGiftNo').onclick = () => { if (taste.key === 'gift') taste.stop(); gift = null; $('muGift').hidden = true; };
  // The dancers dance to it: a tune and a band, or a song of yours.
  function dance(tune, band) {
    taste.stop(); settings.setAll({ tune, ...(band ? { band } : {}), melody: true, music: true }); setMode('watch'); setPlaying(true);
  }
  async function waltzTo() { const s = ed.song; if (!parts.has('waltz')) await parts.use('waltz', () => {}); if (!parts.ifHere('waltz', () => Waltz.isWaltz(s))) { says('Write some of the tune first: eight bars or more.'); return; } player.stop(); await save(); parts.ifHere('waltz', () => waltz.open({ tune: 'song:' + s.id })); }
  async function danceTo() { const s = ed.song; player.stop(); await save(); dance('song:' + s.id); }
  async function enter() { if (dancePlayer.playing) setPlaying(false); if (set) drawSet(); else if (!ed.song) await home(); else requestAnimationFrame(refresh); }
  function leave() { if (setSoon) saveSet(); keys.stop(); player.stop(); taste.stop(); if (saveSoon) save(); }
  // What the dance would be danced to, heard from here at its tempo; and again if another tune or band is chosen meanwhile.
  const chosenTune = () => mySet() || mySong() || TUNES.find(t => t.id === settings.tune) || tuneFor(0), listen = () => taste.play(chosenTune(), settings.band, 'dance', tempoNow());
  const again = () => { if (taste.key === 'dance') listen(); };
  addEventListener('pagehide', () => { if (saveSoon) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && saveSoon) save(); if (document.hidden && player.on) player.more(); });

  $('muBar').append(...Array.from({ length: 12 }, (_, i) => new Option(i + 1, i + 1)));
  { const g = (label, minor) => { const o = document.createElement('optgroup'); o.label = label; o.append(...Object.keys(Score.KEYS).filter(k => Score.KEYS[k].minor === minor && Math.abs(Score.KEYS[k].sharps) < 7).map(k => new Option(k.replace('m', '').replace('#', '♯').replace('b', '♭') + (minor ? ' minor' : ' major'), k))); return o; }; $('muKey').append(new Option('Not set', ''), g('Major', false), g('Minor', true)); }
  {
    const length = t => { const s = Math.round(tuneLength(t) / (t.bpm || 112) * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    $('muSamples').append(...SAMPLES.map(([label, list]) => el('section', { className: 'mugroup' }, el('h4', { textContent: label }), el('div', { className: 'mucards' + (list.length < 7 ? ' few' : '') }, ...list.map(([id, band]) => {
      const t = pieceOf(id), key = `${id} ${band || ''}`, c = el('div', { className: 'mucard' }, el('button', { type: 'button', className: 'hear', textContent: '▶', 'aria-label': `Listen to ${t.name}`, onclick: () => (taste.key === key ? taste.stop() : taste.play(t, band, key)) }), el('div', {}, el('b', { textContent: t.name }), el('small', {}, t.by && !BANDS[band] ? t.by : bandFor(t, band).name, ', ', el('span', { textContent: length(t) }))), el('button', { type: 'button', className: 'open', textContent: 'Open', 'aria-label': `Open ${t.name}`, onclick: () => take(t, band) }));
      c.dataset.key = key; c.dataset.name = t.name; return c;
    })))));
    $('muTry').onclick = () => (taste.key === 'dance' ? taste.stop() : listen()); $('muGo').onclick = () => dance(settings.tune); $('muNowStop').onclick = () => taste.stop();
    $('muFromOld').onclick = () => { const t = chosenTune(); if (t.medley) editSet(t); else if (t.tracks) { taste.stop(); edit(t); } else { take(t, settings.band); if (settings.bigHits && balances().length) { ed.song = withBand({ ...ed.song, hits: balances() }); refresh(); } } };
  }
  for (const b of document.querySelectorAll('.mustart [data-new]')) b.onclick = () => (b.dataset.new === 'medley' ? newSet() : begin(NEW[b.dataset.new]()));
  $('muFile').onchange = e => { const f = e.target.files[0]; openFile(f); e.target.value = ''; };
  document.querySelector('label[for="muFile"]').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('muFile').click(); } });
  $('musicPage').addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); }); $('musicPage').addEventListener('drop', e => { if (e.dataTransfer.files.length) { e.preventDefault(); openFile(e.dataTransfer.files[0]); } });
  $('muBack').onclick = () => home(); $('muPlay').onclick = () => player.toggle(); $('muStart').onclick = toStart; $('muUndo').onclick = undo; $('muRedo').onclick = redo; $('muAdd').onclick = addOne; $('muExport').onclick = () => saver.open(ed.song); $('msPass').onclick = () => saver.open(set); $('muPass').onclick = () => { const t = chosenTune(); saver.open(t.tracks || t.medley ? t : bookSong(t)); }; $('muDance').onclick = danceTo; $('muWaltz').onclick = waltzTo; $('muIn').onclick = () => zoom(1.35); $('muOut').onclick = () => zoom(1 / 1.35);
  for (const b of $('muTool').children) b.onclick = () => { ed.tool = b.dataset.tool; buttons(); says({ draw: '', select: 'Drag a box round the notes you want.', erase: coarse() ? 'Tap or rub out notes.' : 'Click notes to rub them out, or drag across them.' }[ed.tool]); };
  for (const b of document.querySelectorAll('.muacts [data-act]')) b.onclick = () => ACTS[b.dataset.act]();
  $('muHits').onchange = e => hitBalances(e.target.checked); $('muMoves').onchange = () => { store('contra.mumoves', $('muMoves').checked ? '' : 'off'); refresh(); centre(); }; $('muMoves').checked = recall('contra.mumoves') !== 'off';
  $('muBackBand').onchange = e => setBand(e.target.value);
  $('muSuggest').onclick = () => { const s = suggest(); if (!s) { says('Write some of the tune first.'); return; } change(s); says(`Suggested chords, in ${keyWords(s.key)}. ${coarse() ? 'Tap' : 'Click'} one above the notes to change it.${s.band ? '' : ' Choose a band to hear them.'}`); }; $('muChordHere').onclick = () => { reveal(ed.head); if (grid.getBoundingClientRect().top < 0 || grid.getBoundingClientRect().top > innerHeight - 300) grid.scrollIntoView({ block: 'start' }); pickChord(ed.head, true); };
  $('muLen').onchange = e => { ed.len = +e.target.value; if (ed.sel.size) swap(n => ({ ...n, d: Math.min(ed.len, Score.endOf(ed.song) - n.t) })); }; $('muChord').onchange = e => { ed.chord = e.target.value; if (ed.chord === 'key' && !ed.song.key) says('No key is set, so these are major chords. Set one in Tempo, key and more.'); };
  $('muVel').oninput = e => { ed.vel = +e.target.value; if (ed.sel.size) swap(n => ({ ...n, v: ed.vel }), 'vel'); }; $('muVel').onchange = () => { lastSame = null; hear(chosen()); };
  $('muName').oninput = e => { change({ ...ed.song, name: Score.words(e.target.value, 'Untitled tune') }, 'name'); }; $('muName').onblur = () => { lastSame = null; $('muName').value = ed.song ? ed.song.name : ''; };
  const number = (id, k, min, max) => { $(id).onchange = e => { const v = Math.round(+e.target.value); if (!(v >= min && v <= max)) { e.target.value = Math.round(ed.song[k]); says(`${k === 'bpm' ? 'The tempo' : 'The number of bars'} goes from ${min} to ${max}.`); return; } if (v !== Math.round(ed.song[k])) resize({ [k]: v }); }; };
  // Shorter: notes past the new end go, and we say how many.
  function resize(more) { const s = { ...ed.song, ...more }, was = total(); if (s.chords.length && Score.beatsOf(s) !== s.chords.length) s.chords = Array.from({ length: Score.beatsOf(s) }, (_, b) => s.chords[b] || ''); s.hits = s.hits.filter(b => b < Score.beatsOf(s)); const end = Score.endOf(s); s.tracks = s.tracks.map(t => (t.notes.some(n => n.t + n.d > end) ? { ...t, notes: t.notes.filter(n => n.t < end).map(n => (n.t + n.d > end ? { ...n, d: end - n.t } : n)) } : t)); ed.sel.clear(); ed.head = Math.min(ed.head, end - 1); change(s); const n = was - total(); if (n) says(`${plural(n, 'note')} past the new end ${n === 1 ? 'was' : 'were'} taken off. Undo brings ${n === 1 ? 'it' : 'them'} back.`); }
  number('muTempo', 'bpm', 20, 400); number('muBars', 'bars', 1, Score.MAX.bars); $('muKey').onchange = e => change({ ...ed.song, key: e.target.value }); $('muFeel').onchange = e => change({ ...ed.song, feel: +e.target.value });
  // (Other bars, the same music: as many as it takes to hold as many beats.)
  $('muBar').onchange = e => { const bar = +e.target.value; resize({ bar, bars: Math.min(Score.MAX.bars, Math.ceil(Score.beatsOf(ed.song) / bar)) }); };
  return { ed, player, enter, leave, again, listen, home, edit, begin, openFile, fromTune, taste, act: ACTS, top: TOP, setBand, pickChord, keys, nameOf, setSongs, editSet, saver, sheet, gift: gift1, get set() { return set; }, redraw: refresh };
})();
floorDance.on('dance', () => { if (document.body.classList.contains('mode-music')) setTimeout(() => maker.redraw(), 0); });   // (the moves above the notes)
