// The card the dance on the floor is on (its id, or null), and how the dance was when it came (see freshDance).
const onCard = { id: null, base: null };
// ☆ by the dance's name saves it to the card box (★ once it's on a card; tapping again saves your changes onto that card).
async function saveDance() {
  const r = await cardBox.saveFloor();
  $('saveNote').textContent = r.replace(/ to your card box\.$/, ' to your card box ★').replace(/ on its card\.$/, ' on its card ★');
  showStar(); clearTimeout(saveDance.t); saveDance.t = setTimeout(() => { $('saveNote').textContent = ''; }, 4000);
}
// The editor's card line: on a card or not, and whether the dance has changed since it was saved there.
// (Empty parts don't count: the editor shows a short dance with all four, waiting to be filled.)
const sameDance = (a, b) => { const plain = t => { const d = Contra.parseDance(t); d.parts = d.parts.filter(p => p.calls.length); return Contra.serialize(d).trim(); }; try { return plain(a) === plain(b); } catch (e) { return a.trim() === b.trim(); } };
function renderEdCard() {
  const c = onCard.id && cardBox.cardOf(onCard.id), changed = !!c && !sameDance(c.text, $('danceText').value), auto = autoSaveOn();
  $('edCard').classList.toggle('changed', changed && !auto);
  $('edCardText').textContent = !c ? 'Not in your card box yet.'
    : auto ? `★ On its card in your card box (“${c.title}”): changes are saved as you edit.`   // (the same words while it saves, so the editor doesn't jump: Nicole)
    : changed ? `★ Editing your card “${c.title}”: changes not saved on it yet.` : `★ On its card in your card box (“${c.title}”), saved.`;
  for (const id of ['edSave', 'textSave']) { $(id).textContent = !c ? 'Save to my card box' : changed ? (auto ? 'Saving…' : 'Save changes to its card') : 'Saved ★'; $(id).disabled = !!c && !changed; }
  $('edCopy').hidden = !c; $('edInfo').hidden = !c;
  if (changed && auto && !autoSave.t) autoSave();
}
// Saving as you edit (☰ Menu › This page; on unless turned off): a moment after the last change to a dance that's
// on a card, the change goes onto its card. (Undo works as before; what undo brings back is saved too.)
const autoSaveOn = () => settings.autoSave;
function autoSave(now = false) {
  clearTimeout(autoSave.t); autoSave.t = null;
  const id = onCard.id, c = id && cardBox.cardOf(id);
  if (!c || !autoSaveOn() || sameDance(c.text, $('danceText').value)) return Promise.resolve();
  // (Only onto the card it was changed for: another dance may have taken its place by then.)
  const go = () => { autoSave.t = null; return onCard.id === id ? cardBox.saveFloor().then(() => { if (onCard.id === id) showStar(); }) : Promise.resolve(); };
  if (now) return go();
  autoSave.t = setTimeout(go, 1200);
  return Promise.resolve();
}
// Each dance opened starts its own undo history, and remembers how it came (`onCard.base`: what it was when opened, or
// '' when it isn't kept anywhere, like a card just read), to tell later whether it has changes that aren't saved.
function freshDance(base) {
  clearTimeout(autoSave.t); autoSave.t = null;
  history.list = []; history.at = -1;
  onCard.base = base; store('contra.base', base);
}
// Before another dance takes this one's place: changes that aren't saved anywhere are asked about first (on a card
// that saves as you edit, they're saved straight away instead). Resolves true to go ahead.
function leaving() {
  const c = onCard.id && cardBox.cardOf(onCard.id), text = $('danceText').value;
  if (c && autoSaveOn()) return autoSave(true).then(() => true);
  const changed = c ? !sameDance(c.text, text) : onCard.base != null && !sameDance(onCard.base, text);
  if (!changed) return Promise.resolve(true);
  const title = (floorDance.written && floorDance.written.title) || 'This dance';
  $('leaveText').textContent = c ? `Your changes to “${c.title}” aren't saved on its card yet.` : `“${title}” has changes that aren't in your card box. Save it as a card to keep them?`;
  $('leaveSave').textContent = c ? 'Save changes' : 'Save to my card box';
  return new Promise(res => {
    const d = $('leaveDialog'), done = v => { d.onclose = null; d.close(); res(v); };
    $('leaveX').onclick = $('leaveCancel').onclick = () => done(false);
    $('leaveDrop').onclick = () => done(true);
    $('leaveSave').onclick = async () => { await saveDance(); done(true); };
    d.onclose = () => res(false);   // (Esc: keep editing)
    d.showModal();
  });
}
const afterAsking = fn => (...a) => leaving().then(ok => { if (ok) fn(...a); });
function showStar() {
  store('contra.card', onCard.id || '');
  renderEdCard(); callerView.refresh();
  const on = !!onCard.id;
  $('starSave').textContent = on ? '★' : '☆'; $('starSave').setAttribute('aria-pressed', String(on));
  $('starSave').title = on ? 'On a card in your card box: tap to save your changes onto it' : 'Save to my card box';
  $('starSave').setAttribute('aria-label', $('starSave').title);
}

floorDance.on('dance', () => {
  const { title, author } = floorDance.written; $('danceTitle').textContent = title ? `${title}${author ? ' by ' + author : ''}` : 'Untitled dance';
  showStar();
});
// Another dance takes the floor. `card`: the card it's on, if it's on one; `base`: see freshDance.
function openDance(text, { card = null, base = text } = {}) {
  onCard.id = card; freshDance(base);
  $('danceText').value = text; editor.sel = null; runText(); commit(true);
}

// Every edit goes through here: write the dance out as text, remember it for undo, and re-run it.
function commit(record = true) {
  const text = Contra.serialize(floorDance.written);
  $('danceText').value = text;
  store('contra.dance', text);
  if (record) { history.list = history.list.slice(0, history.at + 1); history.list.push(text); history.at = history.list.length - 1; }
  runText();
}
function undoTo(at) {
  if (at < 0 || at >= history.list.length) return;
  history.at = at; $('danceText').value = history.list[at]; store('contra.dance', history.list[at]);
  editor.sel = null; runText();
}

// The dance as it was after each change, for undo.
const history = { list: [], at: -1 };
