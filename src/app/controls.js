// ---------- Controls ----------
$('play').onclick = () => setPlaying(!dancePlayer.playing);
$('back').onclick = () => dancePlayer.back();
$('fwd').onclick = () => dancePlayer.forward();
settings.on(['music', 'melody'], () => { music.next = null; if (settings.music && dancePlayer.playing) startAudio(); musicShow(); });
// One choice for the music, beside Play and in Settings: none, only the beat (bass and chords), or the melody with it.
// (Ryan: a music switch and a separate fiddle switch were confusing. Underneath they're still two settings, `music` and
// `melody`, so what people had chosen before is kept.)
const MUSIC_MODES = [...document.querySelectorAll('.musicmode')];
const musicShow = () => { const v = !settings.music ? 'off' : settings.melody ? 'full' : 'beat'; for (const el of MUSIC_MODES) { el.value = v; el.classList.toggle('on', v !== 'off'); } };
for (const el of MUSIC_MODES) el.addEventListener('change', () => {
  const v = el.value; settings.setAll({ music: v !== 'off', ...(v !== 'off' ? { melody: v === 'full' } : {}) });
});
function tuneList() {
  const group = (label, list) => { const g = document.createElement('optgroup'); g.label = label; g.append(...list.map(([v, n]) => new Option(n, v))); return g; }, names = size => TUNES.filter(t => tuneLength(t) === size).map(t => [t.id, t.name]), mine = musicBox.all().map(q => ['song:' + q.id, q.name]), sets = musicBox.sets.all().map(q => ['set:' + q.id, q.name]);
  $('tune').replaceChildren(...(sets.length ? [group('My medleys', sets)] : []), ...(mine.length ? [group('My music', mine)] : []), group('32 bars (AABB), for most dances', names(64)), group('48 bars (AABBCC), for longer dances', names(96)), new Option('A medley of everything: a new tune every other time', 'medley'));
  if (!settings.fits('tune', settings.tune)) settings.set('tune', TUNES[0].id);   // (the song that was playing has been deleted)
  $('tune').value = settings.tune; tuneAbout(); musicTwins();
}
{ const g = (label, k) => { const o = document.createElement('optgroup'); o.label = label; o.append(...Object.entries(BANDS).filter(([, b]) => b.kind === k).map(([id, b]) => new Option(b.name, id))); return o; }; $('band').append(g('For a dance', 'dance'), g('Gentle', 'gentle'), g('Loud', 'loud')); $('band').value = settings.band; $('muBackBand').append(new Option('No band', ''), ...[...$('band').children].map(c => c.cloneNode(true))); $('muBackBand').value = ''; }
// The same choices in two places, ☰ Menu › Music and the Music page: each follows the other.
const TWINS = { tune: 'muTune', band: 'muBand', tempo: 'muBpm', bigHits: 'muBig', countIn: 'muCount' };
function musicTwins() {
  { const m = mySet(); $('band').disabled = !!mySong() || !!m && m.medley.every(q => q.band || songOf(q.tune)); }
  for (const [a, b] of Object.entries(TWINS)) { if ($(a).tagName === 'SELECT') $(b).replaceChildren(...[...$(a).children].map(c => c.cloneNode(true))); if ($(b).type === 'checkbox') $(b).checked = settings[a]; else $(b).value = String(settings[a]); $(b).disabled = $(a).disabled; }
  $('muTuneAbout').textContent = $('tuneAbout').textContent;
}
for (const [a, b] of Object.entries(TWINS)) { settings.on(a, () => { tuneAbout(); musicTwins(); if (a !== 'tempo') { if (dancePlayer.playing) bandReady(); maker.again(); } }); $(b).onchange = () => { if (!settings.set(a, $(b).type === 'checkbox' ? $(b).checked : $(b).value)) musicTwins(); }; }
tuneList();
// What's said under the menu: about the tune, and which one plays instead if the chosen one isn't as long as the dance.
function tuneAbout() {
  const v = settings.tune, t = TUNES.find(x => x.id === v), plays = tuneFor(0), mine = mySong(), set = mySet();
  if (set) { $('tuneAbout').textContent = `Your medley: ${set.medley.map(q => `${maker.nameOf(q.tune)} (${q.times})`).join(', then ')}. The last one goes on until the dance ends.`; return; }
  if (mine) {
    const L = Score.beatsOf(mine), per = (floorDance.danced && floorDance.danced.perPass) || 64, n = Math.max(1, Math.round(L / per));
    $('tuneAbout').textContent = `Yours, with its own instruments, at the dance’s tempo. ${L === per ? 'It’s as long as the dance.' : L < per ? `It’s ${L} beats and the dance is ${per}, so it goes round again${per % L ? ', and starts afresh each time through the dance' : ''}.` : L === n * per ? `It lasts ${n} times through the dance.` : `It’s ${L} beats and the dance is ${per}, so ${L < n * per ? 'there’s a rest at the end' : 'its end is left off'}.`}`;
    return;
  }
  $('tuneAbout').textContent = v === 'medley' ? '' : plays === t ? t.about
    : `This dance is ${tuneSize() / 2} bars long, so it plays ${plays.name} instead, a tune of the same length. ${plays.about}`;
}
floorDance.on('dance', () => { tuneAbout(); musicTwins(); });   // (the tune has to be as long as the dance)
$('run').onclick = () => { editor.sel = null; runText(); commit(true); };
// The editor and the card box: save the dance (onto its card, or as a new one), open your box, see the card's details.
$('edSave').onclick = $('textSave').onclick = () => saveDance();
$('edCopy').onclick = async () => { onCard.id = null; await saveDance(); };
$('edOpen').onclick = () => cardBox.open('box');
$('edInfo').onclick = () => cardBox.show(onCard.id);
settings.on('roleNames', showRoles);
function showRoles() {
  const v = settings.roleNames, [L, R] = roleSet();
  store('contra.roles', v);
  $('genderNote').hidden = v === 'larks';
  $('larkName').textContent = L; $('robinName').textContent = R;
  renderPool(); renderRows(); showChecks(); updateReadout();
};
