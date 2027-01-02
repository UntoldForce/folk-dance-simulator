// (An address that ends in #waltz opens straight into the game.)
const waltzIn = () => { if (location.hash !== '#waltz') return; clearHash(); parts.use('waltz', () => waltz.open()); };
addEventListener('hashchange', waltzIn);

$('danceText').value = recall('contra.dance') || SAMPLE;
onCard.id = (recall('contra.dance') && recall('contra.card')) || null;   // (still on the card it was on)
onCard.base = recall('contra.dance') ? recall('contra.base') : null;
if (onCard.base == null) { onCard.base = $('danceText').value; store('contra.base', onCard.base); }   // (so changes are noticed after a refresh too)
addEventListener('pagehide', () => autoSave(true));   // (and a change still waiting to be saved goes onto its card now)
settings.on('autoSave', showStar);
cardBox.ready().then(showStar);
readTokens();
if (document.body.classList.contains('mode-edit')) readyPool(); else later(readyPool);
runText();
history.list = [$('danceText').value]; history.at = 0;
if (sharedIn()) cardBox.ready().catch(() => {}).then(() => openShared(true));   // (opened from a shared link)
if (tuneIn()) openTune();
requestAnimationFrame(frame);
if (document.body.classList.contains('mode-learn')) learn.enter();   // (the page opened on Learn)
moveBox.ready(); if (document.body.classList.contains('mode-moves')) parts.use('moves', () => { if (document.body.classList.contains('mode-moves')) moveLab.enter(); });
if (moveIn()) openMove();
waltzIn();
