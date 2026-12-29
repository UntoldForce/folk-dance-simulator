// ---------- The dance on the floor ----------
// The one place the open dance is kept: as it's written, as it's danced, and who's being followed. Nothing in this file knows about the
// page: it's told how to do what it needs (`asks`), and tells whoever wants to know. What beat it's at is the player's (player.js).
//
//   asks.read(text)     reads the words: { text, dance } (the text may come back tidied)
//   asks.dance(dance)   works out how it's danced
//
//   floorDance.read(text)                put these words on the floor
//   floorDance.follow(couple, dancer)    follow a couple, or one of them; follow(null) stops
//   floorDance.on('dance', fn)           be told when the dance has been read and worked out again
//
// It tells: 'dance', 'follow', and 'rated' (its ratings, which take a moment longer, are here).
class FloorDance {
  #asks; #told = []; #text = ''; #written = null; #said = null; #danced = null; #run = 0; #took = 0; #level; #ratings; #couple = null; #dancer = null;
  constructor(asks) { this.#asks = asks; }
  get text() { return this.#text; }
  get written() { return this.#written; }     // the dance as written: its title, its parts and their moves. The editor changes these, then commits them (editor/saving.js)
  get said() { return this.#said; }           // the formation and progression as the card says them (how it's danced can show otherwise, and then `written` has what's right)
  get danced() { return this.#danced; }       // the dance as danced: who is where at every beat
  get run() { return this.#run; }             // goes up by one each time it's worked out
  get took() { return this.#took; }           // how long that took, in milliseconds
  get level() { return this.#level; }         // how hard its progression is, and its stars: undefined until they've been worked out, null if they can't be
  get ratings() { return this.#ratings; }
  get couple() { return this.#couple; }       // who's being followed: the couple, and which of the two if one was chosen
  get dancer() { return this.#dancer; }
  set couple(v) { throw new Error('Follow somebody with floorDance.follow(couple, dancer)'); }   // (or it would be let go by without a word)
  set dancer(v) { this.couple = v; }
  on(what, fn) { this.#told.push([what, fn]); }

  read(text) {
    const { text: tidy, dance } = this.#asks.read(text);
    this.#text = tidy; this.#written = dance; this.#said = { formation: dance.formation, progression: dance.progression };
    const start = performance.now(); this.#danced = this.#asks.dance(dance); this.#took = performance.now() - start;
    this.#run++; this.#level = this.#ratings = undefined;
    if (this.#couple && !this.#danced.dancers.some(d => d.couple === this.#couple)) this.#couple = this.#dancer = null;   // (nobody by that number in this one)
    this.#tell('dance');
  }
  // The ratings, for the time it was worked out (`run`): if it's been worked out again since, they're no use.
  rate(run, { level, ratings }) { if (run !== this.#run) return; this.#level = level; this.#ratings = ratings || null; this.#tell('rated'); }
  follow(couple, dancer = null) { this.#couple = couple; this.#dancer = couple ? dancer : null; this.#tell('follow'); }
  // (In the order they asked. A mistake in one listener is reported, and the rest still hear.)
  #tell(what) { for (const [w, fn] of [...this.#told]) if (w === what) try { fn(); } catch (e) { setTimeout(() => { throw e; }); } }
}
