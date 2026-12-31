// ---------- Music for the dancers: a tune (TUNES) played by a band (BANDS), or one of your own; 32 bars (AABB) per time through, or 48 (AABBCC) for a dance of 96 beats ----------
const music = { ctx: null, out: null, next: null };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function startAudio(always) {   // (always: the music editor, whatever the dance's music is set to)
  if (!always && !settings.music) return;
  try {
    if (!music.ctx) {
      music.ctx = new (window.AudioContext || window.webkitAudioContext)();
      music.out = music.ctx.createGain(); music.out.gain.value = 0.5; music.out.connect(music.ctx.destination);
    }
    if (music.ctx.state === 'suspended') music.ctx.resume();
  } catch (e) { music.ctx = null; }
}

// Which tune plays in a time through: the one chosen, or in a medley a new one every other time. It has to be as long as
// the dance: a dance of 96 beats gets a 48-bar tune, any other a 32-bar one, of the same kind as the one chosen (a jig for
// a jig).
const tuneSize = () => (floorDance.danced && floorDance.danced.perPass === 96 ? 96 : 64);
function tuneFor(pass, v = settings.tune) {
  const size = tuneSize(), fit = TUNES.filter(t => tuneLength(t) === size), t = TUNES.find(q => q.id === v);
  if (v === 'medley') return fit[Math.floor(pass / 2) % fit.length];
  if (t && tuneLength(t) === size) return t;
  return fit.find(q => q.n === (t ? t.n : 4));
}
// Your own medley, if that's what's chosen, and what it has for a time through the dance.
const mySet = () => { const v = settings.tune; return v.startsWith('set:') ? musicBox.sets.get(v.slice(4)) : null; };
const songOf = v => (v.startsWith('song:') ? musicBox.get(v.slice(5)) : null), passesOf = v => { const s = songOf(v); return s ? Math.max(1, Math.round(Score.beatsOf(s) / ((floorDance.danced && floorDance.danced.perPass) || 64))) : 1; };

// The song for a time through the dance: yours, or the tune as the chosen band plays it. "Beat only" is the band without its
// tune, or your song's drums and bass; if it has neither, the chosen band's.
// Where the dance balances: both steps of each, in beats from the start of a time through.
const balances = () => (floorDance.danced ? floorDance.danced.calls.filter(k => k.pass === 0 && /^balance/.test(k.fig || '')).flatMap(k => { const out = []; for (let t = k.t0; t < k.t1; t += 2) out.push(t); return out; }) : []);
const DEFAULT_BAND = 'contra', played = new Map();
const chosenFor = pass => { const set = mySet(), q = set && medleyAt(set, pass, x => passesOf(x.tune)).item, band = q && q.band || settings.band; return { v: q ? q.tune : settings.tune, band: Object.hasOwn(BANDS, band) ? band : DEFAULT_BAND }; };
function danceSong(pass, melody = settings.melody) {
  const { v, band } = chosenFor(pass);
  const mine = songOf(v); if (mine && (melody || mine.tracks.some(q => RHYTHM.includes(q.inst) && q.notes.length))) return mine;
  const t = tuneFor(pass, v), hits = settings.bigHits ? balances() : [], key = `${t.id} ${band} ${melody} ${hits}`; if (!played.has(key)) { if (played.size > 60) played.clear(); played.set(key, arrange(t, BANDS[band], { melody, hits })); } return played.get(key);
}
// Before the first step, if you like (☰ Menu › Music › Before it starts): the band's potatoes, while the dancers wait.
const countIn = () => (settings.music ? settings.countIn || 0 : 0);
function countSong() { const s = danceSong(0), n = countIn(), key = `potatoes ${n} ${s.id || ''} ${settings.melody} ${s.name}`; if (!played.has(key)) played.set(key, potatoes(s, n, !settings.melody)); return played.get(key); }
function playBeat(b, when, beatsPerSec) {
  if (b < 0) { const s = countSong(); floorBand.play(s, b + Score.beatsOf(s), 0, 64, when, beatsPerSec, null); return; }
  const per = (floorDance.danced && floorDance.danced.perPass) || 64, pass = Math.floor(b / per), song = danceSong(pass); b -= pass * per;
  if (b === per - 16 && music.ctx) Band.ready(music.ctx, danceSong(pass + 1));   // (in a medley, the next tune may have other sounds)
  const set = mySet(); floorBand.play(song, b, set ? medleyAt(set, pass, x => passesOf(x.tune)).pass : pass, per, when, beatsPerSec, musicBox.get(song.id) === song && !settings.melody ? RHYTHM : null);
}
// The band gets ready when it's chosen, or as the dance starts, so it doesn't stumble.
const bandReady = () => { if (music.ctx && dancePlayer.lead > 0) Band.ready(music.ctx, countSong()); if (music.ctx && settings.music) return Band.ready(music.ctx, danceSong(floorDance.danced && floorDance.danced.perPass ? Math.floor(dancePlayer.beat / floorDance.danced.perPass) : 0)); };

// Who's on the stage, and what they're playing at a beat of the dance (`playing` for bandAt, in src/scene/band/). They play whether or not you have the sound on. With "beat only", those who aren't heard stand by.
function bandNow(beat) {
  const c = floorDance.danced, per = (c && c.perPass) || 64, pass = Math.max(0, Math.floor(Math.min(beat, (c && c.total || 1e9) - 1e-6) / per)), heard = danceSong(pass), full = settings.melody ? heard : danceSong(pass, true), b = beat - pass * per, set = mySet();
  const { v, band } = chosenFor(pass), own = songOf(v), from = own === heard ? own : full, silent = settings.melody ? [] : from.tracks.flatMap((t, i) => (from === own ? RHYTHM.includes(t.inst) : heard.tracks.some(q => q.part === t.part)) ? [] : [i]);
  const lead = dancePlayer.lead > 0 ? countSong() : null, at = beatIn(from, b, set ? medleyAt(set, pass, x => passesOf(x.tune)).pass : pass, per);
  return { song: from, band: own ? own.band : band, at, silent, intro: lead && { song: lead, at: Score.beatsOf(lead) - dancePlayer.lead }, toJSON: () => [from.id || from.name, band, at, silent, dancePlayer.lead] };   // (toJSON: what makes one picture differ from the next)
}
function scheduleMusic(beatsPerSec) {
  if (!music.ctx || music.ctx.state !== 'running') return;
  const at = dancePlayer.lead > 0 ? -dancePlayer.lead : dancePlayer.beat, ahead = at + 0.25 * beatsPerSec;   // (while the band counts in, we're before the beginning)
  if (music.next === null) music.next = Math.ceil(at - 1e-6);
  while (music.next < ahead) {
    playBeat(music.next < 0 ? music.next : music.next % floorDance.danced.total, music.ctx.currentTime + (music.next - at) / beatsPerSec, beatsPerSec);
    { const h = floor3.on && music.next > 0 && HALLS[settings.hall]; if (h && h.salute) saluteAt(music.next, music.ctx.currentTime + (music.next - at) / beatsPerSec, beatsPerSec); }   // (the ship's guns, when the dance progresses)
    music.next++;
  }
}

