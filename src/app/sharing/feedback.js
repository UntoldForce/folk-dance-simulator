// Feedback. There's no server to send it to, so it opens the project's page on GitHub, or a form if there is one, with
// everything already filled in. Nothing is sent until the person presses Send there, and "What gets sent" shows it all.
// FEEDBACK_FORM: a Google Form's address and its three questions' ids: { url, kind, text, about }; null for GitHub.
const FEEDBACK_FORM = null;
function feedbackParts() {
  const link = $('fbDance').checked && danceLink($('danceText').value);
  return { kind: $('fbKind').value, text: $('fbText').value.trim(), about: [link && `Dance: ${danceName(floorDance.written)}\n${link}`, `${buildText()}, window ${innerWidth} × ${innerHeight}${PHONE.matches ? ' (phone layout)' : ''}`].filter(Boolean).join('\n') };
}
const feedbackAll = () => { const f = feedbackParts(); return `${f.kind}\n\n${f.text || '(your message)'}\n\n${f.about}`; };
function renderFeedback() {
  const f = feedbackParts(), q = o => new URLSearchParams(o).toString();
  $('fbAll').textContent = feedbackAll();
  // (A web address can only be so long: past that, the message is copied by hand.)
  const long = f.text.length > 4000, body = `${f.text}\n\n---\n${f.about}`;
  $('fbSend').href = FEEDBACK_FORM ? `${FEEDBACK_FORM.url}?${q({ usp: 'pp_url', [FEEDBACK_FORM.kind]: f.kind, [FEEDBACK_FORM.text]: f.text.slice(0, 4000), [FEEDBACK_FORM.about]: f.about })}`
    : `https://github.com/UntoldForce/folk-dance-simulator/issues/new?${q({ title: `${f.kind}: ${f.text.split('\n')[0].slice(0, 60)}`, body: body.slice(0, 5000) })}`;
  $('fbSend').textContent = FEEDBACK_FORM ? 'Continue to the form' : 'Continue on GitHub';
  $('fbHow').textContent = (FEEDBACK_FORM ? 'Opens a short form with this filled in; press Submit there to send it.' : 'Opens the project’s page on GitHub with this filled in; press Create there to send it. That needs a free GitHub account, and anyone can read it, so leave out anything private.')
    + (long ? ' Your message is long: copy it and paste it there.' : '');
}
$('feedbackOpen').onclick = () => { $('fbNote').textContent = ''; renderFeedback(); $('feedbackDialog').showModal(); $('fbText').focus(); };
$('feedbackClose').onclick = () => $('feedbackDialog').close();
for (const id of ['fbKind', 'fbText', 'fbDance']) $(id).addEventListener('input', renderFeedback);
$('fbSend').onclick = e => { if (!$('fbText').value.trim()) { e.preventDefault(); $('fbNote').textContent = 'Write a few words first.'; $('fbText').focus(); } };
$('fbCopy').onclick = async () => { $('fbNote').textContent = await copyText(feedbackAll()) ? 'Copied ✓' : 'This page can’t copy here: select the text under “What gets sent”.'; };

