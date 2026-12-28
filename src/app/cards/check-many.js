// Checking many dances at once: load text files (or paste), each holding one dance or several separated by a line of
// =====. Each is run through Contra.review, one at a time so the page stays responsive, and listed with what's wrong;
// problems first. Kept only until the page closes.
const bulk = { items: [], queue: [], at: -1, kind: 'problems', form: '' };
const BULK_KINDS = [['problems', 'Problems', r => !r.ok], ['unread', 'Moves not read', r => r.crash || r.unread.length], ['progression', 'Progression goes wrong', r => r.progression >= 0],
  ['bump', 'Dancers bump', r => r.bump], ['hands', 'Hand problems', r => r.hands], ['ok', 'No problems found', r => r.ok], ['all', 'All dances', () => true]];
const formName = f => (Contra.FORMATIONS[f] && Contra.FORMATIONS[f].name) || f || 'Unknown formation';
function bulkShown() {
  const test = BULK_KINDS.find(k => k[0] === bulk.kind)[2];
  return bulk.items.filter(it => test(it.r) && (!bulk.form || it.r.formation === bulk.form));
}
// The worst thing about a dance, in a few words, and how bad it is.
function bulkWhy(r) {
  if (r.crash) return ['bad', `The simulator stopped with an error: ${r.crash}`];
  if (r.unread.length) return ['bad', `Can't read: ${r.unread.join('; ')}`];
  const out = [];
  if (r.progression >= 0) out.push(`Progression goes wrong in time ${r.progression + 1}.`);
  if (r.bump) out.push(r.bump);
  if (r.hands) out.push(r.hands);
  if (r.beats !== 64) out.push(`${r.beats} beats each time through.`);
  return [r.progression >= 0 ? 'bad' : r.ok ? 'ok' : 'warn', out.join(' ') || 'No problems found.'];
}
function addBulk(texts) {
  for (const text of texts.flatMap(t => Contra.splitDances(t))) bulk.queue.push(text);
  $('bulkText').value = '';
  if (bulk.queue.length) setTimeout(bulkStepQueue, 0);
  renderBulk();
}
function bulkStepQueue() {
  const text = bulk.queue.shift();
  if (text === undefined) return;
  bulk.items.push({ text, r: Contra.review(text) });
  renderBulk();
  if (bulk.queue.length) setTimeout(bulkStepQueue, 0);
}
function renderBulk() {
  const n = bulk.items.length, list = $('bulkList');
  $('bulkBar').hidden = !n;
  const good = bulk.items.filter(it => it.r.ok).length;
  $('bulkNote').textContent = !n && !bulk.queue.length ? '' : `${bulk.queue.length ? `Checking… ${n} of ${n + bulk.queue.length}. ` : ''}${n} dance${n === 1 ? '' : 's'} checked, ${good} with no problems found.`;
  // Filter: what's wrong, then formation (with counts).
  const forms = [...new Set(bulk.items.map(it => it.r.formation))].sort();
  if (bulk.form && !forms.includes(bulk.form)) bulk.form = '';
  const kindN = k => bulk.items.filter(it => k[2](it.r) && (!bulk.form || it.r.formation === bulk.form)).length;
  const formN = fm => bulk.items.filter(it => BULK_KINDS.find(k => k[0] === bulk.kind)[2](it.r) && (!fm || it.r.formation === fm)).length;
  $('bulkKind').innerHTML = BULK_KINDS.map(k => `<option value="${k[0]}">${k[1]} (${kindN(k)})</option>`).join('');
  $('bulkForm').innerHTML = ['', ...forms].map(fm => `<option value="${fm}">${fm ? formName(fm) : 'Every formation'} (${formN(fm)})</option>`).join('');
  $('bulkKind').value = bulk.kind; $('bulkForm').value = bulk.form;
  const shown = bulkShown(), cur = bulk.items[bulk.at];
  list.innerHTML = ''; list.className = 'blist';
  for (const it of shown.slice(0, 500)) {
    const [level, why] = bulkWhy(it.r), dot = document.createElement('span'), b = document.createElement('button'), w = document.createElement('div');
    dot.className = 'dot ' + level;
    b.type = 'button'; b.className = 'dlist' + (it === cur ? ' on' : ''); b.textContent = it.r.title + (it.r.author ? ` (${it.r.author})` : '');
    b.onclick = afterAsking(() => { bulk.at = bulk.items.indexOf(it); loadDance(it.text, true); });
    w.className = 'why'; w.textContent = why;
    list.append(dot, b, w);
  }
  if (shown.length > 500) list.insertAdjacentHTML('beforeend', `<p class="hint" style="grid-column: 2">And ${shown.length - 500} more: narrow the list to see them.</p>`);
  if (n && !shown.length) list.innerHTML = '<p class="hint">None of the checked dances match.</p>';
  renderBulkStep();
}
// ‹ 3 of 41 › at the top while a dance from the list is open: steps through the list as it's filtered.
function renderBulkStep() {
  const shown = bulkShown(), i = shown.indexOf(bulk.items[bulk.at]);
  $('bulkStep').hidden = i < 0;
  if (i < 0) return;
  $('bulkPos').textContent = `${i + 1} of ${shown.length}`;
  $('bulkPos').title = bulkWhy(shown[i].r)[1];
  $('bulkPrev').disabled = i === 0; $('bulkNext').disabled = i === shown.length - 1;
}
function bulkGo(step) {
  const shown = bulkShown(), it = shown[shown.indexOf(bulk.items[bulk.at]) + step];
  if (it) afterAsking(() => { bulk.at = bulk.items.indexOf(it); loadDance(it.text, true); })();
}
$('bulkPrev').onclick = () => bulkGo(-1);
$('bulkNext').onclick = () => bulkGo(1);
$('bulkKind').onchange = e => { bulk.kind = e.target.value; renderBulk(); };
$('bulkForm').onchange = e => { bulk.form = e.target.value; renderBulk(); };
$('bulkClear').onclick = () => { bulk.items = []; bulk.queue = []; bulk.at = -1; renderBulk(); };
$('bulkCheck').onclick = () => addBulk([$('bulkText').value]);
const readFiles = async files => addBulk(await Promise.all([...files].filter(f => !/\.(png|jpe?g|gif|pdf|zip)$/i.test(f.name)).map(f => f.text())));
$('bulkFile').onchange = e => { readFiles(e.target.files); e.target.value = ''; };
const drop = $('bulkDrop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); readFiles(e.dataTransfer.files); };
