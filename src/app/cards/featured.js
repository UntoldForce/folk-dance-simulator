// The ratings' names and the word for each number of stars (Checks, cards, Stats for nerds).
// (Then what the stars mean in the hall, and the question the rating answers: for Checks.)
const RATINGS = [['difficulty', 'Difficulty', ['very easy', 'easy', 'moderate', 'hard', 'very hard'],
    ['anyone can join in', 'fine with lots of new dancers', 'fine for a usual mixed evening', 'needs mostly experienced dancers', 'one for experts'], 'How experienced does the crowd need to be?'],
  ['flow', 'Flow', ['choppy', 'a bit choppy', 'fair', 'smooth', 'very smooth'],
    ['many interruptions', 'quite a few interruptions', 'some interruptions', 'hardly interrupted', 'nothing gets in the way'], 'Does each move leave you ready for the next?'],
  ['speed', 'Speed', ['relaxed', 'unhurried', 'usual', 'brisk', 'fast'],
    ['restful', 'unhurried', 'a usual amount of dancing', 'lively', 'a workout'], 'How hard will you work?']];
// The simulator's own stars on a card (the caller's own Difficulty and Flow are the gold ones): Difficulty, Flow, Speed.
function simLine(el, sim) {
  el.innerHTML = sim ? (sim.guess ? 'Simulator, a rough guess: ' : 'Simulator: ') + RATINGS.map(([k, name, words]) => `${name.toLowerCase()} <span class="istar" role="img" aria-label="${sim[k]} of 5 stars, ${words[sim[k] - 1]}">${'★'.repeat(sim[k])}</span>`).join(' · ') : '';
  el.title = sim ? 'The simulator’s own ratings (Checks says why)' : '';
}
// The featured dances, on index cards like the card box's: tap one to dance it. Their simulator stars are worked out
// in the background (as the card box's are) and remembered on this device.
function renderDances() {
  const ex = $('exampleList');
  if (ex.childElementCount) return;
  for (const text of EXAMPLES) {
    const c = cardBox.fromText(text); c.title = c.title.replace(/ \(test dance\)$/, '');
    const b = cardBox.cardEl(c, false); b.onclick = afterAsking(() => loadDance(text)); b.setAttribute('aria-label', `Dance ${c.title}${c.author ? ' by ' + c.author : ''}`); ex.appendChild(b);
    const key = 'contra.sim.' + SIM_V + '.' + hashText(text), sm = b.querySelector('.isim'), known = recall(key);
    if (known) { try { simLine(sm, JSON.parse(known)); continue; } catch (e) { /* worked out again */ } }
    featuredSim.push(() => levelWorker.level(text).then(r => { simLine(sm, r.sim); if (r.sim) store(key, JSON.stringify(r.sim)); }));
  }
  (function next() { const f = featuredSim.shift(); if (f) f().then(next); })();
}
const featuredSim = [];
function loadDance(text, fromList = false, cardId = null) {
  if (!fromList) bulk.at = -1;
  state.cardId = cardId;   // a dance from the card box is saved back onto its card
  freshDance(text);
  $('danceText').value = text; state.sel = null; state.addTo = null; dancePlayer.rewind(); build(); commit(true); $('dances').close(); if ($('cardBox').open) $('cardBox').close(); renderBulkStep();
}

