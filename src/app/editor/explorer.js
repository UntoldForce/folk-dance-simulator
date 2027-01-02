// ----- The move explorer: a larger look at one move, with its description -----
const ex = { pv: null, t: 0, playing: true };
function openExplorer(def, m, beats) {
  const pv = previewOf(def, m, beats), cat = CATEGORIES.find(c => c.id === def.cat);
  ex.pv = pv; ex.t = pv ? pv.t0 : 0; ex.playing = true; ex.def = def; ex.m = { ...m }; $('exLearn').hidden = !LESSONS[def.label] || !!def.made; $('exMoves').hidden = !def.fig;
  $('exTitle').textContent = def.label;
  $('exIcon').innerHTML = signOf(def, m).svg; $('exHead').className = `exhead cat${def.cat}`;
  $('exCat').textContent = cat ? cat.name : '';
  $('exDesc').textContent = roleWords(aboutMove(def));
  const facts = [['Line', `(${beats}) ${sayMove(def, m)}`]];
  if (def.who && m.who) facts.push(['Who', m.who === 'larks' ? roleSet()[0] : m.who === 'robins' ? roleSet()[1] : WHO_EXTRA[m.who] ? roleWords(WHO_EXTRA[m.who].label || WHO_EXTRA[m.who].word) : m.who === 'custom' ? m.whoText : WHO_LABEL[m.who]]);
  if (def.ecd) facts.push(['Style', 'English country dance']);
  if (def.side && m.side) {
    const S = SIDES[def.side], i = m.side === 'L' ? 0 : 1, spin = S.spin[i];
    facts.push(['Side', `${S.labels[i]}${spin ? `, turning ${spin < 0 ? 'clockwise' : 'counter-clockwise'} (seen from above)` : ''}`]);
  }
  if (def.hold) facts.push(['Hold', HOLDINGS[m.hold || def.hold[0]][0]]);
  if (def.ricochet && m.rico) facts.push(['Ricochet', m.rico === 'larks' ? roleSet()[0] : roleSet()[1]]);
  if (def.amount && m.amt != null) facts.push(['How far', (AMOUNTS[def.amount].find(a => a[0] === m.amt) || [, String(m.amt)])[1]]);
  const typical = usualFor(def, m);
  facts.push(['Length', `${beats} beats${typical ? ` (usually ${typical})` : ''}`]);
  $('exFacts').innerHTML = facts.map(([k]) => `<dt>${k}</dt><dd></dd>`).join('');
  $('exFacts').querySelectorAll('dd').forEach((dd, i) => (dd.textContent = roleWords(facts[i][1])));
  $('exFlag').hidden = !(APPROX.has(def.label) || !def.fig);
  $('exFlag').textContent = !def.fig ? 'Not animated yet: in a dance, the dancers stand still during this move.'
    : 'This animation is an approximation from the descriptions. If it doesn\'t look like the real move, say what\'s wrong and it can be corrected.';
  $('exStage').hidden = !pv;
  if (pv) { $('exScrub').max = pv.beats; $('exPlay').textContent = 'Pause'; }
  $('explorer').showModal();
}
function stepExplorer(dt, bps) {
  const pv = ex.pv;
  if (!pv || !$('explorer').open) return;
  if (ex.playing) {
    ex.t += dt * bps * +$('exSpeed').value;
    if (ex.t > pv.t1 + 1) ex.t = pv.t0;   // hold the end for a beat, then go again
  }
  const t = Math.min(ex.t, pv.t1);
  drawPreview($('exCanvas'), pv, t);
  $('exScrub').value = t - pv.t0;
  $('exBeat').textContent = `Beat ${Math.min(pv.beats, Math.floor(t - pv.t0) + 1)} of ${pv.beats}`;
}

// Its buttons.
$('exClose').onclick = () => $('explorer').close();
$('exMoves').onclick = async () => { const { def, m } = ex; $('explorer').close(); if (!def.made) { parts.use('moves', () => moveLab.basic(def.label, m)); return; } await moveBox.ready(); setMode('moves'); parts.use('moves', () => { if (moveBox.get(def.made.id)) moveLab.open(def.made.id); else moveLab.start(def.made, 'theirs'); }); };
$('exLearn').onclick = () => { $('explorer').close(); learn.open(ex.def.label, ex.m); };
$('explorer').addEventListener('click', e => { if (e.target === $('explorer')) $('explorer').close(); });
$('exPlay').onclick = () => { ex.playing = !ex.playing; $('exPlay').textContent = ex.playing ? 'Pause' : 'Play'; };
$('exScrub').oninput = e => { if (!ex.pv) return; ex.playing = false; $('exPlay').textContent = 'Play'; ex.t = ex.pv.t0 + +e.target.value; };
