const passAt = t => (floorDance.danced.perPass ? Math.min(floorDance.danced.passes.length - 1, Math.floor(Math.min(t, floorDance.danced.total - 1e-6) / floorDance.danced.perPass)) : 0);

// The followed couple's journey: who they meet each time through, and when they wait out at an end.
// A dancer's 1st, 2nd, 3rd ... neighbors in a time through, from who they hold hands with in the moves that name them.
const ORD = { '1st': 1, first: 1, '2nd': 2, second: 2, '3rd': 3, third: 3, '4th': 4, fourth: 4 };
function namedNeighbors(c, id, p) {
  const out = {};
  for (const k of c.calls) {
    if (k.pass !== p) continue;
    const m = (k.text || '').match(/\b(1st|first|2nd|second|3rd|third|4th|fourth)\s+neighbou?rs?\b/i); if (!m) continue;
    const n = ORD[m[1].toLowerCase()]; if (out[n]) continue;
    for (const h of k.holds || []) { if (h.a === id && h.b) { out[n] = h.b; break; } if (h.b === id) { out[n] = h.a; break; } }
  }
  return out;
}
const dancerName = (c, id) => { const k = c.couples.find(q => q.lark === id || q.robin === id); return k ? `${(k.lark === id ? roleSet()[2] : roleSet()[3]).toLowerCase()} ${k.num}` : id; };
const nthWord = n => ['', '1st', '2nd', '3rd', '4th'][n];
// Who's who (Nicole), for the dancer being followed: their partner, 1st, 2nd and 3rd neighbors and shadow (see
// Contra.relations), tagged on the floor and listed in the follow box. Colours: partner purple, neighbors green
// (paler further on), shadow slate; the dancer themselves gets a "you" tag.
const WHO_COLORS = { you: '#c2410c', P: '#7c3aed', N1: '#15803d', N2: '#4d9a6a', N3: '#7fb38f', S: '#475569' };
function focusDancer() {
  const c = floorDance.danced, k = floorDance.couple && c.couples.find(q => q.id === floorDance.couple); if (!k) return null;
  return floorDance.dancer === k.robin ? k.robin : k.lark;
}
function whoIsWho() {
  if (!settings.whoTags || !floorDance.couple) return null;
  const id = focusDancer(); if (!id) return null;
  return Contra.relations(floorDance.danced, id, dancePlayer.beat);
}
// The followed couple's named neighbors this time through (or, with Who's who on, the followed dancer's partner,
// neighbors and shadow): listed in the follow box, tagged on the floor.
function followTags() {
  const c = floorDance.danced, id = floorDance.couple; if (!id) return null;
  const rel = whoIsWho();
  if (rel) {
    const tags = [], rows = {}, add = (who, text) => { if (!who) return; rows[who] = (rows[who] || 0); tags.push({ id: who, text, color: WHO_COLORS[text] || WHO_COLORS.N3, row: rows[who]++ }); };
    add(rel.id, 'you'); add(rel.partner, 'P');
    for (const nb of rel.neighbors) add(nb.id, 'N' + nb.n);
    add(rel.shadow, 'S');
    return { tags, lines: [], rel };
  }
  const k = c.couples.find(q => q.id === id), p = passAt(dancePlayer.beat), tags = [], lines = [];
  for (const [who, color] of [[k.lark, tokens.lark], [k.robin, tokens.robin]]) {
    const nb = namedNeighbors(c, who, p), ns = Object.keys(nb).map(Number).sort();
    if (!ns.length) continue;
    ns.forEach(n => tags.push({ id: nb[n], text: nthWord(n), color, row: 0 }));
    // (At an end of the set a chain wraps round, and a dancer's 2nd or 3rd neighbor can be their own partner.)
    const partner = q => k.lark === q || k.robin === q;
    lines.push(`${dancerName(c, who).replace(/^./, ch => ch.toUpperCase())}'s neighbors: ${ns.map(n => `${nthWord(n)} ${dancerName(c, nb[n])}${partner(nb[n]) ? ' (partner)' : ''}`).join(' · ')}`);
  }
  return { tags, lines };
}
// The list in the follow box: which of the couple, and who's who for them now.
function showWho(ft) {
  const on = !!(ft && ft.rel); $('whoBox').hidden = !on; if (!on) return;
  const c = floorDance.danced, k = c.couples.find(q => q.id === floorDance.couple), rel = ft.rel, cap = s => s.replace(/^./, ch => ch.toUpperCase());
  const pick = $('whoPick'), want = [k.lark, k.robin].map(x => `${x}|${x === rel.id}`).join();
  if (pick.dataset.k !== want) {
    pick.dataset.k = want; pick.innerHTML = '<span class="small muted">Who’s who for</span>';
    for (const x of [k.lark, k.robin]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = cap(dancerName(c, x)); b.setAttribute('aria-pressed', String(x === rel.id));
      b.onclick = () => floorDance.follow(k.id, x); pick.appendChild(b);
    }
  }
  const row = (tag, label, who, note = '') => `<li><span class="chip" style="background:${WHO_COLORS[tag]}">${tag}</span><span class="wlab">${label}: </span>${who ? `<b>${nerdEsc(dancerName(c, who))}</b>` : '<span class="muted">none</span>'}${note ? ` <span class="muted wnote">${note}</span>` : ''}</li>`;
  let html = row('P', 'Partner', rel.partner);
  const words = ['', '1st neighbor', '2nd neighbor', '3rd neighbor'];
  if (rel.out) html += `<li class="muted">Waiting out at the ${rel.out}: no neighbor until they come back in</li>`;
  for (const nb of rel.neighbors) html += row('N' + nb.n, words[nb.n], nb.id, nb.n > 1 ? (nb.n === 2 ? '(the next one along the set)' : '(the one after that)') : '(in their hands-four now)');
  if (!rel.neighbors.length && !rel.out) html += `<li class="muted">No neighbors in this formation</li>`;
  html += rel.shadow ? row('S', 'Shadow', rel.shadow, rel.shadowGuessed ? '(the nearest one; the dance names shadows but doesn’t pair them)' : '')
    : `<li class="muted"><span class="chip" style="background:${WHO_COLORS.S}">S</span><span class="wlab">Shadow: </span>${rel.namesShadow ? 'couldn’t tell who' : 'none'}<span class="wnote">${rel.namesShadow ? '' : ' (no move in this dance names one)'}</span></li>`;
  $('whoList').innerHTML = html;
}
const NOBODY_STEPS = 'Select a dancer on the floor to follow them and see more detailed information here.';   // (Nicole’s wording)
// With Who's who just turned on and nobody followed, follow the couple at the top of the middle hands-four.
function followMiddle() {
  const c = floorDance.danced, line0 = c.couples.filter(k => k.line === 0).sort((a, b) => a.num - b.num); if (!line0.length) return;
  const k = line0[Math.max(0, Math.floor((line0.length - 1) / 2))];
  floor2.camera.pan = null; floorDance.follow(k.id, k.lark);
}
for (const what of ['dance', 'follow']) floorDance.on(what, showJourney);
floorDance.on('follow', () => draw());
let journey = null;   // (who the followed couple meets, each time through)
function showJourney() {
  const c = floorDance.danced, id = floorDance.couple;
  $('followBox').hidden = !id; $('followHint').hidden = !!id;
  if (!id) return;
  const couple = c.couples.find(k => k.id === id), lines = new Set(c.dancers.map(d => d.line)).size;
  $('followTitle').textContent = `Following couple ${couple.num}${lines > 1 ? ` in line ${couple.line + 1}` : ''}`;
  journey = Contra.meetings(c, id);
  const ol = $('journey');
  ol.innerHTML = '';
  journey.forEach((m, p) => {
    const li = document.createElement('li'); li.dataset.p = p; li.innerHTML = journeyText(m); ol.appendChild(li);
  });
  updateFollowNow();
}
const journeyText = m => (m.place ? `In place ${m.place} <span class="muted">of the set</span>` : m.square ? `In square ${m.square} <span class="muted">as couple ${m.as}</span>`
  : m.with ? `With couple ${m.with} <span class="muted">as ${m.as}</span>` : `<span class="muted">Out at the ${m.out}: cross over and wait</span>`);
function updateFollowNow() {
  if (!floorDance.couple || !journey) return;
  const p = passAt(dancePlayer.beat), m = journey[p], next = journey[p + 1];
  const ft = followTags();
  $('followNbrs').textContent = ft && ft.lines.length ? ft.lines.join('\n') : ''; $('followNbrs').hidden = !(ft && ft.lines.length);
  showWho(ft);
  $('followNow').innerHTML = `Time ${p + 1}: ${journeyText(m)}${next ? `<br><span class="muted">Next: ${next.place ? `place ${next.place}` : next.square ? `square ${next.square} as couple ${next.as}` : next.with ? `couple ${next.with}` : `out at the ${next.out}`}</span>` : ''}`;
}

