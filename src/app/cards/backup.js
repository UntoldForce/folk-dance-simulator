// ---------- Back up and restore (Nicole: export the settings too): your dances, your music, your settings, or all of them, in one file ----------
// Dances alone are the card box's own text file, which anyone can read and import. With settings in it, the file is JSON:
// { what, made, settings: { id: value, theme, clothes }, dances: the same text, music: [songs] }. A file can come from anyone, so only settings the page
// knows are used, each only with a value its own control accepts.
const BACKUP = 'Folk Dance Simulator backup';
// Tunes from a backup join the ones here. One that's here already isn't added again; if it has changed since, both are kept.
async function addTunes(list) {
  const r = { added: 0, same: 0 }; if (!Array.isArray(list)) return r; await musicBox.ready(); const bare = q => JSON.stringify({ ...q, id: 0, updated: 0 }), have = new Map(musicBox.all().map(q => [bare(q), q.id])), moved = new Map(); r.ids = [];
  for (const x of list.slice(0, 2000)) { const q = Score.tidy(x); if (!q) continue; if (have.has(bare(q))) { r.same++; moved.set(q.id, have.get(bare(q))); r.ids.push(have.get(bare(q))); continue; } if (musicBox.get(q.id)) { const id = Score.newId(); moved.set(q.id, id); q.id = id; } have.set(bare(q), q.id); r.ids.push(q.id); await musicBox.put(q); r.added++; }
  // (Medleys after the tunes: a tune that was given a new name in the box keeps its place in them.)
  const bareSet = q => JSON.stringify({ ...q, id: 0, updated: 0 }), sets = new Map(musicBox.sets.all().map(q => [bareSet(q), q.id])); for (const x of list.slice(0, 2000)) { const q = tidyMedley(x); if (!q) continue; q.medley = q.medley.map(m => (m.tune.startsWith('song:') && moved.has(m.tune.slice(5)) ? { ...m, tune: 'song:' + moved.get(m.tune.slice(5)) } : m)); if (sets.has(bareSet(q))) { r.same++; r.set = sets.get(bareSet(q)); continue; } if (musicBox.sets.get(q.id)) q.id = 'm' + Score.newId(); sets.set(bareSet(q), r.set = q.id); await musicBox.sets.put(q); r.added++; }
  if (r.added) tuneList(); return r;
}
const mySettings = () => ({ ...settings.all(), theme: look, clothes: clothes.kept() });
function useSettings(set) {
  if (!set || typeof set !== 'object') return 0;
  let n = settings.setAll(Object.fromEntries(settings.names.filter(k => Object.hasOwn(set, k) && settings.fits(k, set[k])).map(k => [k, set[k]])));   // (the floor is worked out once, for all of them)
  if (LOOKS.some(l => l[0] === set.theme)) { setLook(set.theme, true); n++; }
  if (set.clothes && typeof set.clothes === 'object') { clothes.wear(set.clothes); n++; }
  return n;
}
{
  const file = async () => {
    await cardBox.ready(); if (folks.soon) await parts.use('people', () => {});
    await musicBox.ready(); const dances = $('bkDances').checked && cardBox.all().length ? cardBox.allText() : '', mine = $('bkSettings').checked, tunes = $('bkMusic').checked ? [...musicBox.all(), ...musicBox.sets.all()] : [], moves = (await moveBox.ready(), $('bkMoves').checked ? moveBox.raw() : []), people = $('bkFolk').checked && folks.all().length ? folks.kept() : null, day = new Date().toISOString().slice(0, 10);
    if (!dances && !mine && !tunes.length && !moves.length && !people) { $('bkNote').textContent = $('bkFolk').checked || $('bkDances').checked || $('bkMusic').checked || $('bkMoves').checked ? 'There’s nothing to save there yet.' : 'Choose what to save first.'; return null; }
    return mine || tunes.length || moves.length || people ? { name: `folk-dance-backup-${day}.txt`, text: JSON.stringify({ what: BACKUP, made: day, ...(mine ? { settings: mySettings() } : {}), dances, ...(tunes.length ? { music: tunes } : {}), ...(moves.length ? { moves } : {}), ...(people ? { dancers: people } : {}) }) } : { name: `card-box-${day}.txt`, text: dances };
  };
  $('backupOpen').onclick = async () => {
    $('bkNote').textContent = ''; $('backupDialog').showModal(); await cardBox.ready(); const n = cardBox.all().length;
    $('bkDancesSays').textContent = n ? `My dances: the ${n === 1 ? 'one card' : n + ' cards'} in my card box, with my ratings, tags, notes and words (not photos)` : 'My dances (your card box is empty so far)';
    await musicBox.ready(); const k = musicBox.all().length + musicBox.sets.all().length; $('bkMusicSays').textContent = k ? `My music: ${k === 1 ? 'one tune' : k + ' tunes'}` : 'My music (none so far)';
    await moveBox.ready(); const q = moveBox.raw().length; $('bkMovesSays').textContent = q ? `My moves: ${q === 1 ? 'one' : q}, with any basic moves I’ve changed` : 'My moves (none so far)';
    if (folks.soon) await parts.fetch('people').catch(() => {}); const p = folks.all().length; $('bkFolkSays').textContent = p ? `My dancers: ${p === 1 ? 'one' : p}` : 'My dancers (none so far)';
  };
  $('backupClose').onclick = () => $('backupDialog').close();
  $('backupDialog').onclick = e => { if (e.target === $('backupDialog')) $('backupDialog').close(); };
  $('bkSave').onclick = async () => { const f = await file(); if (!f) return; const r = await cardBox.saveFile(f.name, f.text); $('bkNote').textContent = r === 'saved' ? `Saved “${f.name}” (usually in your Downloads folder).` : r === 'declined' ? '' : 'Couldn’t save a file here.'; };
  $('bkEmail').onclick = async () => { const f = await file(); if (f) $('bkNote').textContent = cardBox.emailNote(await cardBox.emailFile(f.name, f.text, 'My backup'), f.name); };
  $('bkFile').onchange = async e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) $('bkNote').textContent = await cardBox.importFiles(files); };
}

