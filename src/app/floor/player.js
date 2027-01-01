// ---------- The player: what beat the dance on the floor is at, and whether it's playing ----------
// Nothing in this file knows about the page or the sound: it's told what it needs to ask (`asks`), and tells whoever wants to know.
// Learn, the move editor and the music editor have small players of their own.
//
//   asks.beatsPerSecond()   how fast it goes
//   asks.countIn()          how many beats the band counts before the first step (0: none)
//   asks.span()             the stretch it plays over and over: [from, to], in beats
//   asks.soundClock()       the sound's own clock, in seconds, or null while there's no sound
//
// It tells: 'play' (with the beats of count-in), 'pause', 'seek', and 'again' (it has gone back to the start of the stretch, this many beats).
class Player {
  #beat = 0; #total = 0; #playing = false; #lead = 0; #leadEnd = null; #since = 0; #last = 0; #asks; #told = [];
  constructor(asks) { this.#asks = asks; }
  get beat() { return this.#beat; }
  get total() { return this.#total; }          // how many beats there are, in every time through
  get playing() { return this.#playing; }
  get lead() { return this.#lead; }            // the beats of count-in still to go; the dancers wait at 0 until it's 0
  on(what, fn) { this.#told.push([what, fn]); }

  // A dance of this many beats is on the floor. It stays at the beat it was at, if there is one.
  load(total) { this.#total = total; this.#beat = Math.min(this.#beat, total); }
  // Back to the first beat, for a new dance, playing on if it was playing. (While the band counts in, it's there already.)
  rewind() { if (this.#beat > 0) this.seek(0); }
  seek(beat) { this.#beat = Math.max(0, Math.min(this.#total, beat)); this.#lead = 0; this.#tell('seek'); }
  play(now = performance.now()) {
    const count = this.#beat < 1e-6 && this.#total ? this.#asks.countIn() : 0;
    this.#playing = true; this.#last = this.#since = now; this.#leadEnd = null; this.#lead = count ? count + 0.2 : 0;   // (a moment more, for the first sound to be ready)
    this.#tell('play', count);
  }
  pause() { this.#playing = false; this.#lead = 0; this.#tell('pause'); }
  // A beat back or on, stopping on it.
  back() { this.pause(); this.seek(Math.ceil(this.#beat - 1e-6) - 1); }
  forward() { this.pause(); this.seek(Math.floor(this.#beat + 1e-6) + 1); }

  // Every frame: moves on by the time that's gone by since the last one (never more than a tenth of a second).
  tick(now) {
    const dt = Math.min(0.1, (now - this.#last) / 1000); this.#last = now;
    if (!this.#playing || !this.#total) return;   // (an empty dance has nothing to play)
    const speed = this.#asks.beatsPerSecond(), [from, to] = this.#asks.span();
    if (this.#lead > 0) this.#count(now, dt, speed); else this.#beat += dt * speed;
    if (this.#beat >= to) { this.#beat -= to - from; this.#tell('again', to - from); }
  }
  // While the band counts in, the dancers wait. It goes by the sound's own clock, so the band doesn't stumble into the first beat. A browser can
  // take a moment to let the first sound out: it waits for that, though not for ever.
  #count(now, dt, speed) {
    const clock = this.#asks.soundClock();
    if (clock != null) { if (this.#leadEnd == null) this.#leadEnd = clock + this.#lead / speed; this.#lead = (this.#leadEnd - clock) * speed; } else if (now - this.#since > 1500) this.#lead -= dt * speed;
    if (this.#lead <= 0) { this.#beat = -this.#lead; this.#lead = 0; }
  }
  // (A mistake in one listener is reported, and the rest still hear.)
  #tell(what, x) { for (const [w, fn] of [...this.#told]) if (w === what) try { fn(x); } catch (e) { setTimeout(() => { throw e; }); } }
}
