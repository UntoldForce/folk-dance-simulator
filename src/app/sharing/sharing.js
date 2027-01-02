// ---------- Sharing a dance by link (Ryan), and feedback ----------
// The link is the dance: Contra.packDance squeezes its text into the part of the address after #, which browsers keep to
// themselves (it isn't even sent to the website). There is no list of dances anywhere, so nothing here competes with
// the collections callers already use, and the choreographer's name travels with the dance.
const SITE = 'https://untoldforce.github.io/folk-dance-simulator/';
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* try the old way */ }
  // (Inside the open dialog, if there is one: the rest of the page can't take the focus then.)
  const t = document.createElement('textarea'), home = document.querySelector('dialog[open]') || document.body;
  t.value = text; t.style.cssText = 'position:fixed;opacity:0'; home.appendChild(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not here */ }
  t.remove(); return ok;
}
const linkHome = () => (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin + location.pathname : SITE), danceLink = text => { const k = Contra.packDance(text); return k && linkHome() + '#dance=' + k; };
const danceName = d => (d.title ? `“${d.title}”${d.author ? ' by ' + d.author : ''}` : 'an untitled dance');
function openShare(text) {
  const d = Contra.parseDance(text), link = d.parts.some(p => p.calls.length) ? danceLink(text) : null;
  showLink({ title: 'Share this dance', link, subject: d.title || 'A dance', name: danceName(d), thing: 'the dance', about: 'The link is the dance: its title, choreographer, moves and beats are packed into the address itself. Nothing is stored on a website, and your own notes, tags and stars aren’t in it.',
    what: link ? `Anyone who opens this link sees ${danceName(d)} danced.` : d.parts.some(p => p.calls.length) ? 'This dance is too long to fit in a link.' : 'There are no moves to share yet.' });
}
// A link to a dance or a tune, with ways to pass it on.
function showLink({ title, what, link, subject, name, thing, about }) {
  $('shareNote').textContent = ''; $('shareTitle').textContent = title; $('shareWhat').textContent = what; $('shareAbout').textContent = about; $('shareQrGets').textContent = thing;
  $('shareLink').value = link || ''; $('shareLink').hidden = !link; $('shareCopy').hidden = !link;
  $('shareSend').hidden = !link || !navigator.share || window !== window.top;
  $('shareSend').onclick = () => navigator.share({ title: subject, text: `${name}, in the Folk Dance Simulator`, url: link }).catch(() => {});
  $('shareMail').hidden = !link || !$('shareSend').hidden || window !== window.top || link.length > 6000;
  $('shareMail').href = link ? `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${name}, in the Folk Dance Simulator:\n\n${link}\n`)}` : '';
  // (The square code: always dark on white, with a white border, whatever the theme, because cameras need it so.)
  const Q = link && Contra.qrCode(link), n = Q ? Q.length + 8 : 0; $('shareQr').hidden = !Q;
  $('shareDots').innerHTML = Q ? `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="A square code holding the link, for a phone’s camera" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#000" d="${Q.map((r, y) => r.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')).join('')}"/></svg>` : '';
  if (!$('shareDialog').open) $('shareDialog').showModal();
}
// A tune's link: the same idea, after #tune=. The first letter says how the rest is packed: 1 is squeezed (deflate), 0 isn't.
const through = async (bytes, stream, most) => { const r = new Blob([bytes]).stream().pipeThrough(stream).getReader(), out = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel(); throw Error('long'); } out.push(value); } return new Uint8Array(await new Blob(out).arrayBuffer()); };
async function packTune(s, songs) {
  let b = Score.pack(s, songs), k = '0'; try { b = await through(b, new CompressionStream('deflate-raw'), 1e7); k = '1'; } catch (e) { /* an older browser: a longer link */ }
  let t = ''; for (let i = 0; i < b.length; i += 8000) t += String.fromCharCode(...b.subarray(i, i + 8000)); return k + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpackTune(k) {
  try { if (!/^[01][\w-]+$/.test(k) || k.length > 4e5) return null; let b = Uint8Array.from(atob(k.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (k[0] === '1') b = await through(b, new DecompressionStream('deflate-raw'), 1e6);
    const r = Score.unpack(b); if (!r) return null; if (r.song) return r.song.tracks.length ? { song: withBand(r.song), songs: [] } : null; const m = tidyMedley(r.medley); return m && m.medley.every(q => !q.tune.startsWith('song:') || r.songs.some(s => 'song:' + s.id === q.tune)) ? { song: m, songs: r.songs.map(withBand) } : null; } catch (e) { return null; }
}
$('shareBtn').onclick = () => openShare($('danceText').value);
$('detailShare').onclick = () => { const c = cardBox.cardOf(cardBox.openCardId()); if (c) openShare(c.text); };
$('shareClose').onclick = () => $('shareDialog').close();
$('shareLink').onfocus = () => $('shareLink').select();
$('shareCopy').onclick = async () => { const ok = await copyText($('shareLink').value); $('shareNote').textContent = ok ? 'Copied ✓' : 'Select the link above and copy it.'; if (!ok) $('shareLink').focus(); };

// On the project's own website, the page can be put on a phone's home screen or a computer's desktop, and works where
// there's no signal (sw.js keeps the last copy; manifest.webmanifest names it and its icon). Anywhere else, this file on its
// own included, none of this happens. (?offline: the browser test tries it on its own computer.)
let installer = null;
if (window === window.top && 'serviceWorker' in navigator && (location.href.startsWith(SITE) || /[?&]offline\b/.test(location.search))) {
  const link = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.appendChild(l); };
  link('manifest', 'manifest.webmanifest'); link('apple-touch-icon', 'app/icon-192.png');
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* it still works, with a signal */ }));
  // The parts of the page that come later are kept too, once it has been open a while, with the halls they've danced in, or every hall if they've asked for that. (Not on a slow connection, unless they ask.)
  const sw = navigator.serviceWorker, every = () => recall('contra.halls.all') === 'on', ready = sw.ready.then(() => sw.controller || new Promise(ok => sw.addEventListener('controllerchange', ok, { once: true }))), note = $('hallsKept');
  const keepThem = async say => { await ready; const q = await parts.keep(every() || hallsBeen(), say); if (say || every()) kept(q); }, kept = q => { const all = every() && q.got === q.of; note.textContent = all ? 'Every hall is kept on this device, so you can dance in any of them with no signal' : every() ? 'Not all of them could be fetched. Try again with a better signal' : note.textContent; $('hallsKeep').hidden = all; };
  if (parts.split) { $('hallsKeepRow').hidden = false; ready.then(() => setTimeout(() => { if (!parts.slow()) keepThem(); }, 6000)); }
  $('hallsKeep').onclick = async () => { const b = $('hallsKeep'); b.disabled = true; store('contra.halls.all', 'on'); note.textContent = 'Fetching them…'; await keepThem((got, of) => { note.textContent = `Fetching them: ${got} of ${of}`; }); b.disabled = false; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; $('menuInstall').hidden = false; });
  addEventListener('appinstalled', () => { installer = null; $('menuInstall').hidden = true; });
}
$('installOpen').onclick = async () => { if (!installer) return; const q = installer; installer = null; $('menuInstall').hidden = true; q.prompt(); };

// Opening one. The dance that was on the floor is kept, to come back to.
const shared = { before: null };
const sharedIn = () => { const m = location.hash.match(/^#dance=(.*)$/); return m ? { text: Contra.unpackDance(m[1]) } : null; };
// (The address goes back to the plain one, so a refresh after changing the dance doesn't undo the changes.)
const clearHash = () => { try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* stays */ } };
function sharedBar(text) {
  $('sharedText').textContent = text ? `Someone shared this dance with you: ${danceName(Contra.parseDance(text))}. Press Play to watch it.` : 'That link to a dance is incomplete, so it can’t be opened. Ask for it again, and check that all of it was copied.';
  $('sharedSave').hidden = !text; $('sharedBack').hidden = !(text && shared.before); $('sharedTour').hidden = !!recall('contra.toured');
  $('sharedBar').hidden = false;
}
const onFloor = () => ({ text: $('danceText').value, card: onCard.id, base: onCard.base });
const putOnFloor = (text, card, base) => { seek(0); openDance(text, { card, base }); };
// (Changes to the dance on the floor that aren't saved anywhere are asked about first, as when choosing another dance.)
async function openShared(first) {
  const s = sharedIn(); if (!s) return;
  clearHash();
  if (!s.text) { sharedBar(null); return; }
  if (!await leaving()) return;
  setPlaying(false);
  shared.before = (!first || recall('contra.dance')) && !sameDance($('danceText').value, s.text) ? onFloor() : null;
  putOnFloor(s.text, null, s.text); setMode('watch', false); sharedBar(s.text);
}
const tuneIn = () => { const m = location.hash.match(/^#tune=(.*)$/); return m && m[1]; };
async function openTune() { const k = tuneIn(); if (!k) return; clearHash(); const got = await unpackTune(k); if ($('sharedBar')) $('sharedBar').hidden = true; for (const d of document.querySelectorAll('dialog[open]')) d.close(); setMode('music', false); await parts.use('music', () => maker.gift(got)); }
// A move's link: the move itself, after #move=.
const moveIn = () => { const m = location.hash.match(/^#move=(.*)$/); return m && m[1]; };
async function openMove() { const k = moveIn(); if (!k) return; clearHash(); await moveBox.ready(); if ($('sharedBar')) $('sharedBar').hidden = true; for (const d of document.querySelectorAll('dialog[open]')) d.close(); parts.use('moves', () => moveLab.gift(Contra.unpackMove(k))); }
addEventListener('hashchange', () => { openShared(false); openTune(); openMove(); });
$('sharedClose').onclick = () => { $('sharedBar').hidden = true; fitFloor(); };
$('sharedSave').onclick = async () => { await saveDance(); $('sharedSave').hidden = true; };
$('sharedBack').onclick = async () => { const b = shared.before; if (!b || !await leaving()) return; shared.before = null; $('sharedBar').hidden = true; putOnFloor(b.text, b.card, b.base); };
$('sharedTour').onclick = () => { $('sharedBar').hidden = true; tourStart(); };

