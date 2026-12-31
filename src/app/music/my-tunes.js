// ---------- Your own music: the box your tunes are kept in ----------
// Kept on this device, in IndexedDB like the card box (a tune from a MIDI file can be too big for anything smaller).
const musicBox = (() => {
  let songs = new Map(), sets = new Map(), dbp = null, loading = null, kept = true;
  const db = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('contra-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const req = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('songs', mode), q = fn(t.objectStore('songs')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }));
  const ready = () => loading || (loading = req('readonly', st => st.getAll()).then(all => { for (const s of all) { const m = tidyMedley(s); if (m) { if (!sets.has(m.id)) sets.set(m.id, m); continue; } const t = Score.tidy(s); if (t && !songs.has(t.id)) songs.set(t.id, t); } }).catch(() => { kept = false; }));
  return { ready, get: id => songs.get(id), all: () => [...songs.values()].sort((a, b) => b.updated - a.updated),
    // Your medleys, kept beside them.
    sets: { get: id => sets.get(id), all: () => [...sets.values()].sort((a, b) => b.updated - a.updated), async put(s) { sets.set(s.id, s); try { await req('readwrite', st => st.put(s)); kept = true; } catch (e) { kept = false; } return kept; }, async del(id) { sets.delete(id); try { await req('readwrite', st => st.delete(id)); } catch (e) { /* it was never kept */ } } },
    // Says whether it's really kept: a private window, or a full device, may not.
    async put(s) { songs.set(s.id, s); try { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); } catch (e) { /* not here */ } try { await req('readwrite', st => st.put(s)); kept = true; } catch (e) { kept = false; } return kept; },
    async del(id) { songs.delete(id); try { await req('readwrite', st => st.delete(id)); } catch (e) { /* it was never kept */ } } };
})();
// The song chosen for the dancers (in Music, or ☰ Menu › Music), if it's one of yours.
const mySong = () => { const v = settings.tune; return v.startsWith('song:') ? musicBox.get(v.slice(5)) : null; };

// Plays a song's notes on time. `from` and `to` are where we are in the song, in ticks; `when` is the moment `from` sounds.
const RHYTHM = ['drums', 'bass', 'ebass'];
function playSpan(song, chans, from, to, when, ticksPerSec, joining, only) {
  const heard = Score.heard(song);
  song.tracks.forEach((t, i) => {
    if (!heard[i] || !chans[i] || (only && !only.includes(t.inst))) return;
    let a = 0, b = t.notes.length; while (a < b) { const c = (a + b) >> 1; if (t.notes[c].t < from) a = c + 1; else b = c; }
    // (Joining halfway: notes that are already sounding come in for what's left of them.)
    if (joining && t.inst !== 'drums') for (const n of t.notes) { if (n.t >= from) break; if (n.t + n.d > from + 60) Band.note(chans[i], n.m, when, (n.t + n.d - from) / ticksPerSec, n.v); }
    for (; a < t.notes.length && t.notes[a].t < to; a++) { const n = t.notes[a]; Band.note(chans[i], n.m, when + (n.t - from) / ticksPerSec, n.d / ticksPerSec, n.v); }
  });
}
// Your song for the dancers, a beat at a time (from playBeat), at the dance's tempo. A song shorter than the dance goes round
// again, starting afresh at the top of each time through; one twice as long or more is spread over that many times through.
// (Which beat of a song that is, at beat b of a time through that's `per` beats long.)
const beatIn = (song, b, pass, per) => { const L = Score.beatsOf(song), n = Math.max(1, Math.round(L / per)); return L < per ? b % L : (pass % n) * per + b; };
const floorBand = {
  desk: null, song: null, chans: [],
  play(song, b, pass, per, when, beatsPerSec, only) {
    if (!this.desk || this.desk.ac !== music.ctx) this.desk = Band.desk(music.ctx, music.out, 1.5);
    // (Another song: the last notes of the one before ring on until this one starts.)
    if (this.song !== song) { for (const c of this.chans) { for (const n of c.live) n.stop(when); setTimeout(() => c.close(), Math.max(0, when - music.ctx.currentTime) * 1000 + 150); } this.song = song; this.chans = song.tracks.map(t => Band.channel(this.desk, t.inst, t.vol, t.pan)); }
    const L = Score.beatsOf(song), at = beatIn(song, b, pass, per);
    if (at < L) playSpan(song, this.chans, at * Score.BEAT, (at + 1) * Score.BEAT, when, beatsPerSec * Score.BEAT, false, only);
  },
  hush() { for (const c of this.chans) c.stop(); },
};

