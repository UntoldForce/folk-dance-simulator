// ---------- Dance editor: four part rows, a pool of moves, and figure settings ----------
// What's being worked on: `sel`, the move of the dance that's open ({ part, index }); `adding`, a new move being set up ({ def, m, beats }); `held`, the
// new move that's put aside while one of the dance's own is open; `addTo`, the part new moves go in; `preview`, the little dance on the move's card;
// `added`, what it says when a move has just gone in; `shownAt`, when the card last opened.
const editor = { sel: null, adding: null, held: null, addTo: null, preview: null, added: null, shownAt: 0 };

// A new move for the dance: written as its line of text and read back, so it has all that a move read from a card has.
function newCall(def, m = def.d, beats) {
  const text = sayMove(def, m), k = Contra.parseDance('A1\n(1) ' + text + (def.made ? '\n\nMove: ' + Contra.packMove(def.made) : '')).parts[0].calls[0];
  return { ...k, beats: beats || usualFor(def, m), text };
}
