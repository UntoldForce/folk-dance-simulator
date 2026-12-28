// ---------- Controls ----------
$('play').onclick = () => setPlaying(!state.playing);
$('back').onclick = () => { setPlaying(false); seek(Math.ceil(state.t - 1e-6) - 1); };
$('fwd').onclick = () => { setPlaying(false); seek(Math.floor(state.t + 1e-6) + 1); };
$('music').addEventListener('change', () => { music.next = null; if ($('music').checked && state.playing) startAudio(); musicShow(); });
// One choice for the music, beside Play and in Settings: none, only the beat (bass and chords), or the melody with it.
// (Ryan: a music switch and a separate fiddle switch were confusing. Underneath they're still two settings, `music` and
// `melody`, so what people had chosen before is kept.)
const MUSIC_MODES = [...document.querySelectorAll('.musicmode')];
const musicShow = () => { const v = !$('music').checked ? 'off' : $('melody').checked ? 'full' : 'beat'; for (const el of MUSIC_MODES) { el.value = v; el.classList.toggle('on', v !== 'off'); } };
for (const el of MUSIC_MODES) el.addEventListener('change', () => {
  const v = el.value; $('music').checked = v !== 'off'; if (v !== 'off') $('melody').checked = v === 'full';
  for (const id of ['melody', 'music']) $(id).dispatchEvent(new Event('change'));
});
function tuneList() {
  const group = (label, list) => { const g = document.createElement('optgroup'); g.label = label; g.append(...list.map(([v, n]) => new Option(n, v))); return g; }, names = size => TUNES.filter(t => tuneLength(t) === size).map(t => [t.id, t.name]), was = $('tune').value, mine = musicBox.all().map(q => ['song:' + q.id, q.name]), sets = musicBox.sets.all().map(q => ['set:' + q.id, q.name]);
  $('tune').replaceChildren(...(sets.length ? [group('My medleys', sets)] : []), ...(mine.length ? [group('My music', mine)] : []), group('32 bars (AABB), for most dances', names(64)), group('48 bars (AABBCC), for longer dances', names(96)), new Option('A medley of everything: a new tune every other time', 'medley'));
  if (was) { $('tune').value = was; if (!$('tune').value) { $('tune').value = TUNES[0].id; $('tune').dispatchEvent(new Event('change')); } }   // (the song that was playing has been deleted)
  if ($('tune').value) tuneAbout(); musicTwins();
}
{ const g = (label, k) => { const o = document.createElement('optgroup'); o.label = label; o.append(...Object.entries(BANDS).filter(([, b]) => b.kind === k).map(([id, b]) => new Option(b.name, id))); return o; }; $('band').append(g('For a dance', 'dance'), g('Gentle', 'gentle'), g('Loud', 'loud')); $('band').value = DEFAULT_BAND; $('muBackBand').append(new Option('No band', ''), ...[...$('band').children].map(c => c.cloneNode(true))); $('muBackBand').value = ''; }
// The same choices in two places, ☰ Menu › Music and the Music page: each follows the other.
const TWINS = { tune: 'muTune', band: 'muBand', tempo: 'muBpm', bigHits: 'muBig', countIn: 'muCount' };
function musicTwins() {
  { const m = mySet(); $('band').disabled = !!mySong() || !!m && m.medley.every(q => q.band || songOf(q.tune)); }
  for (const [a, b] of Object.entries(TWINS)) { if ($(a).tagName === 'SELECT') $(b).replaceChildren(...[...$(a).children].map(c => c.cloneNode(true))); $(b).value = $(a).value; $(b).checked = $(a).checked; $(b).disabled = $(a).disabled; }
  $('muTuneAbout').textContent = $('tuneAbout').textContent;
}
for (const [a, b] of Object.entries(TWINS)) { $(a).addEventListener('change', () => { tuneAbout(); musicTwins(); if (a !== 'tempo') { if (state.playing) bandReady(); maker.again(); } }); $(b).onchange = () => { if ($(a).type === 'checkbox') $(a).checked = $(b).checked; else $(a).value = $(b).value; $(a).dispatchEvent(new Event('change')); }; }
tuneList();
// What's said under the menu: about the tune, and which one plays instead if the chosen one isn't as long as the dance.
function tuneAbout() {
  const v = $('tune').value, t = TUNES.find(x => x.id === v), plays = tuneFor(0), mine = mySong(), set = mySet();
  if (set) { $('tuneAbout').textContent = `Your medley: ${set.medley.map(q => `${maker.nameOf(q.tune)} (${q.times})`).join(', then ')}. The last one goes on until the dance ends.`; return; }
  if (mine) {
    const L = Score.beatsOf(mine), per = (state.c && state.c.perPass) || 64, n = Math.max(1, Math.round(L / per));
    $('tuneAbout').textContent = `Yours, with its own instruments, at the dance’s tempo. ${L === per ? 'It’s as long as the dance.' : L < per ? `It’s ${L} beats and the dance is ${per}, so it goes round again${per % L ? ', and starts afresh each time through the dance' : ''}.` : L === n * per ? `It lasts ${n} times through the dance.` : `It’s ${L} beats and the dance is ${per}, so ${L < n * per ? 'there’s a rest at the end' : 'its end is left off'}.`}`;
    return;
  }
  $('tuneAbout').textContent = v === 'medley' ? '' : plays === t ? t.about
    : `This dance is ${tuneSize() / 2} bars long, so it plays ${plays.name} instead, a tune of the same length. ${plays.about}`;
}
$('run').onclick = () => { state.sel = null; build(); commit(true); };
// The editor and the card box: save the dance (onto its card, or as a new one), open your box, see the card's details.
$('edSave').onclick = $('textSave').onclick = () => saveDance();
$('edCopy').onclick = async () => { state.cardId = null; await saveDance(); };
$('edOpen').onclick = () => cardBox.open('box');
$('edInfo').onclick = () => cardBox.show(state.cardId);
$('roleNames').onchange = () => {
  const v = $('roleNames').value, [L, R] = roleSet();
  store('contra.roles', v);
  $('genderNote').hidden = v === 'larks';
  $('larkName').textContent = L; $('robinName').textContent = R;
  renderPool(); renderRows(); showChecks(); updateReadout();
};
