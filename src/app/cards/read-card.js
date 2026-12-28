// ---------- Dance card: a dance from a photo of a caller's card, or the card typed in ----------
// Reading a photo asks Claude, on the viewer's own Claude account, which only works when the simulator is opened
// inside Claude. Anywhere else the card can still be typed in: the engine's fromCard writes out the shorthand.
// CLAUDE_COPY is the simulator's page on claude.ai, for the link in Add a dance. Leave it empty (no link is shown)
// unless that page is shared with everyone: a private one opens only for its owner. Everybody can copy the
// instructions instead (#photoAsk) and give them, with the photo, to an AI assistant of their own.
const CLAUDE_COPY = '';
const CARD_PROMPT = names => `This photo shows a contra dance card handwritten or printed by a dance caller. Write the dance out for a dance simulator.

Layout to use (The Caller's Box layout):
<title>
by <choreographer>

Formation: <formation, e.g. Improper, Becket, Proper, Four facing four, Sicilian circle, Square, Triple minor>

A1
(<beats>) <move>
(<beats>) <move>
A2
...
B1
...
B2
...

Rules:
- One move per line, with its beats in brackets. Each part (A1, A2, B1, B2) is 16 beats in all. Cards often leave beats out: use the usual timing (a balance and swing 16; a swing, circle, allemande, do-si-do, star, chain, long lines forward and back 8; a balance 4).
- Write shorthand out in full: P partner, N neighbor, Sh shadow, C corner, alle allemande, B&S balance and swing, F&B forward and back, R&L right and left through, grand R&L grand right and left, dsd do-si-do, W/L at the start of a phrase robins (ladies), M/G gents = larks. L and R after a move mean left and right; at the start of a phrase in a modern card, larks and robins. Say "shoulder round", never "gypsy".
- Ditto marks (" or 〃) repeat the words written above them: write the line out in full.
- "4x4" means four facing four. "imp" means improper.
- Keep moves in the dancers' words where they are a single move; use these move names where they fit: ${names}.
- If a word is hard to read, give your best reading and list it under "unsure".

Answer with JSON only: {"isDanceCard": true or false, "text": "<the dance in the layout above>", "unsure": ["<short note about anything you are not sure of, quoting the card>"]}`;

function setupCardImport() {
  if (CLAUDE_COPY) { $('openInClaude').href = CLAUDE_COPY; $('claudeLink').hidden = false; }
  $('photoAsk').onclick = async () => {
    const ask = CARD_PROMPT(POOL.map(p => p.label).join(', ')).replace(/Answer with JSON only:[\s\S]*$/, 'Answer with only the dance in the layout above, with nothing before or after it. If a word was hard to read, add a last line starting "Notes:" that says which.');
    status(await copyText(ask) ? 'Copied. Paste it to your AI assistant with the photo of the card, then paste its answer here and check it against the card.' : 'This page can’t copy here. Type the card in below instead.');
  };
  const status = (msg, busy) => { $('cardStatus').textContent = msg; $('cardStatus').classList.toggle('thinking', !!busy); };
  const unsure = list => { const ul = $('cardUnsure'); ul.replaceChildren(...(list || []).map(t => Object.assign(document.createElement('li'), { textContent: t }))); ul.hidden = !(list && list.length); };
  let sample = null, maxCount = 0, cardPhoto = null;
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('sample').then(async fn => {
      if (!fn) return;
      const lim = await fn.limits().catch(() => null);
      if (!lim || !lim.images) return;
      sample = fn; maxCount = lim.images.maxCount || 1;
      $('photoRow').hidden = false; $('photoElsewhere').hidden = true;
      if (lim.images.mediaTypes && lim.images.mediaTypes.length) $('photoFile').accept = lim.images.mediaTypes.join(',');
    }).catch(() => {});
  }
  // Phone photos are big: shrink to about 1600 pixels on the long side, as a JPEG, before sending.
  const shrink = file => new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => (b ? resolve(b) : reject(new Error('shrink'))), 'image/jpeg', 0.88);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This photo could not be opened. Try a JPEG or PNG.')); };
    img.src = url;
  });
  $('photoFile').onchange = async () => {
    const file = $('photoFile').files[0];
    $('photoFile').value = '';
    if (!file || !sample) return;
    const pv = $('photoPreview');
    if (pv.src) URL.revokeObjectURL(pv.src);
    pv.src = URL.createObjectURL(file); pv.hidden = false;
    unsure([]);
    status('Claude is reading the card', true);
    try {
      const blob = await shrink(file);
      cardPhoto = blob;   // kept with the card if it is saved to the card box
      const names = POOL.map(p => p.label).join(', ');
      const ans = await sample.json(CARD_PROMPT(names), { images: [blob].slice(0, maxCount), modelTier: 'default' });
      if (!ans || ans.isDanceCard === false || !ans.text) { status("Claude couldn't find a dance on this photo. Try a sharper photo, straight on, or type the card in."); return; }
      $('cardText').value = Contra.fromCard(String(ans.text));
      unsure(Array.isArray(ans.unsure) ? ans.unsure.map(String).slice(0, 12) : []);
      status('Check it against the card, fix anything that looks wrong, then press Load dance.');
    } catch (e) {
      const code = e && e.code;
      status(code === 'not_granted' ? 'Claude wasn’t allowed to read the photo. You can still type the card in.'
        : code === 'rate_limited' ? 'Claude is busy right now. Try again in a minute.'
        : code === 'images_unavailable' ? 'Photos can’t be sent to Claude from here. You can still type the card in.'
        : `Claude couldn't read the card (${(e && e.message) || 'something went wrong'}). Try again, or type it in.`);
    }
  };
  $('cardLoad').onclick = async () => {
    const raw = $('cardText').value.trim();
    if (!raw) { status('Type the card in, or take a photo of it, first.'); return; }
    const text = Contra.fromCard(raw), d = Contra.parseDance(text), unread = d.parts.flatMap(p => p.calls.filter(k => !k.fig).map(k => `${p.name}: ${k.text}`));
    if (!d.parts.length) { status('No parts found. Start each part with its name: A1, A2, B1, B2.'); return; }
    if (!await leaving()) return;
    $('cardText').value = text;
    // (Read from a card, it isn't kept anywhere yet: leaving it asks first.)
    state.cardId = null; freshDance('');
    $('danceText').value = text; state.sel = null; build(); commit(true);
    showStar();
    if (!unread.length) { status(''); $('cardBox').close(); return; }
    status(unread.length ? `Loaded. The simulator can't do ${unread.length === 1 ? 'one move' : unread.length + ' moves'} yet; they stand still there: ${unread.join('; ')}.` : 'Loaded. Press play to watch it, or switch to the Editor to change it.');
  };
  // Save the card (and its photo, if Claude read one) into the card box.
  $('cardSave').onclick = async () => {
    const raw = $('cardText').value.trim();
    if (!raw) { status('Type the card in, or take a photo of it, first.'); return; }
    const text = Contra.fromCard(raw), d = Contra.parseDance(text);
    if (!d.parts.length) { status('No parts found. Start each part with its name: A1, A2, B1, B2.'); return; }
    $('cardText').value = text;
    const c = await cardBox.add(text, cardPhoto);
    status(`Saved “${c.title}” to your card box${cardPhoto ? ', with its photo' : ''}.`);
  };
  $('cardClear').onclick = () => { cardPhoto = null; $('cardText').value = ''; const pv = $('photoPreview'); if (pv.src) URL.revokeObjectURL(pv.src); pv.removeAttribute('src'); pv.hidden = true; unsure([]); status(''); };
}

