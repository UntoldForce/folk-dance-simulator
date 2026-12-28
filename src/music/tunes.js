// ---------- The songbook: old tunes, the bands that play them, and pieces for several instruments ----------
// Like the score, this never touches the page or makes a sound: `tests/music.js` runs it in Node, after the score.
//
// TUNES are the dance tunes: the dancers can dance to each one, played by any band (Music, or ☰ Menu › Music), and it can be opened in the
// music editor. All are long out of copyright, set plainly here. Each strain (A and B, and C in a 48-bar tune, for dances
// of 96 beats: 40 Years of Penguin Pam) is eight bars in ABC, the letters folk musicians write tunes in: capitals are the
// lower octave and small letters the higher, a comma or ' puts a note an octave further down or up, z is a rest, a number
// makes a note longer, / halves it. `pick` leads into the strain from the end of the one before, whose last bar leaves room
// for it. `n` is the notes to a beat (a reel or hornpipe 4, a jig 3); the chords are one to a beat; ^ and = before a note
// are a sharp and a natural, and a strain can have a `key` of its own. Dates: DESIGN.md "Music".
const TUNES = [
  { id: 'soldier', name: 'Soldier’s Joy', about: 'A reel, played on both sides of the Atlantic since about the 1760s.', key: 'D', n: 4,
    A: { pick: 'FG', abc: 'AFDF AFDF|A2d2 d2cB|AFDF AFDF|G2E2 E2FG|AFDF AFDF|A2d2 d2g2|fafd egec|e2d2 d2', ch: 'D D D G D D Em A D D D G D A D D' },
    B: { pick: 'de', abc: 'f2fd fagf|e2ec egfe|f2fd fagf|edcB A2de|fdfd fagf|ecec egfe|fafd egec|e2d2 d2', ch: 'D D A A D D Em A D D A A D A D D' } },
  { id: 'cockade', name: 'The White Cockade', about: 'A Scottish tune in print by the 1770s, a favorite of fifers and fiddlers.', key: 'G', n: 4,
    A: { pick: 'GA', abc: 'B2B2 B2AG|B2B2 B2g2|d2B2 B2AG|B2A2 A2GA|B2B2 cBAG|B2d2 g2ga|bagf agfe|d2B2 B2', ch: 'G G G G G G Am D G D G Em G D G G' },
    B: { pick: 'Bc', abc: 'd2B2 g2Bc|d2d2 d2Bc|d2B2 g2fg|a2A2 A2GA|B2B2 cBAG|B2d2 g2ga|bagf agfe|d2B2 B2', ch: 'G G G G G G A D G D G Em G D G G' } },
  { id: 'edinburgh', name: 'Flowers of Edinburgh', about: 'A Scottish reel printed in London about 1737.', key: 'G', n: 4,
    A: { pick: 'D2', abc: 'G2G2 B2GB|d2B2 g3e|d2B2 BAGA|B2G2 E2D2|G2G2 B2GB|d2B2 g3e|d2B2 BAGA|B2G2 G2', ch: 'G G G C G G C D G G G C G D G G' },
    B: { pick: 'f2', abc: 'g4 f3e|B2e2 e2ef|g2g2 fagf|B2e2 e4|dBGB d2d2|edef g2e2|d2B2 BAGA|B2G2 G2', ch: 'Em Em Em Em Em Em Em D G G C C G D G G' } },
  { id: 'fisher', name: 'Fisher’s Hornpipe', about: 'From a London dancing master’s book of the 1770s.', key: 'D', n: 4,
    A: { pick: 'A2', abc: 'dAFA GBAG|FDFD GBAG|FDFD GBAG|FEDF E2A2|dAFA GBAG|FDFD GBAG|FAdf gece|d2f2 d2', ch: 'D G D G D G D A D G D G D A D D' },
    B: { pick: 'cd', abc: 'ecAc efge|fedf edcd|ecAc efge|fedB A2dc|BGDG BdcB|AFDF AFdA|BcdB cdec|d2f2 d2', ch: 'A A D D A A D A G G D D Em A D D' } },
  { id: 'haste', name: 'Haste to the Wedding', about: 'A jig in print in London by 1759.', key: 'D', n: 3,
    A: { pick: 'F/G/', abc: 'A2A A2f|ede fdB|A2A AGF|GFG EFG|A2A A2f|ede fdB|A2A a2g|fdd d2', ch: 'D D G G D D Em A D D G G D A D D' },
    B: { pick: 'd/e/', abc: 'fga agf|gab bag|fga agf|gfg efg|a3 f3|ede fdB|A2A a2g|fdd d2', ch: 'D D Em A D Bm G A D Bm G G D A D D' } },
  { id: 'washer', name: 'The Irish Washerwoman', about: 'A jig in print by 1790, and still the one everybody knows.', key: 'G', n: 3,
    A: { pick: 'd/c/', abc: 'BGG DGG|BGB dcB|cAA EAA|cAc edc|BGG DGG|BGB dcB|cBc Adc|BGG G2', ch: 'G G G G Am Am D D G G G G C D G G' },
    B: { pick: 'g', abc: 'gdg gdg|gdg bag|fdf fdf|fdf agf|egg dgg|cgg BgB|cBc Adc|BGG G2', ch: 'G G G G D D D D C G C G C D G G' } },
  { id: 'petronella', name: 'Petronella', about: 'A Scottish tune printed by Nathaniel Gow around 1820. Its dance is where the petronella turn comes from.', key: 'D', n: 4,
    A: { pick: 'dA', abc: 'F2AF E2AF|D2D2 D2FA|d2cd e2d2|cdBc A2dA|F2AF E2AF|D2D2 D2FA|d2cd e2c2|d4 d2', ch: 'D A D D G A A7 A D A D D G A7 D D' },
    B: { pick: 'dA', abc: 'F2fd A2af|g2gf edcB|A2ec A2ge|f2fd AdAF|D2fd A2af|g2gf edcB|A2ec Agec|d4 d2', ch: 'D D Em Em A A7 D A D D Em Em A A7 D D' } },
  { id: 'staten', name: 'Staten Island', about: 'A hornpipe printed in Glasgow in 1782, with a surprise in its second half: a C natural.', key: 'D', n: 4,
    A: { pick: 'AG', abc: 'FDFG A2A2|dfed dcBA|B2GB A2FA|G2E2 E2AG|FDFG A2A2|dfed dcBA|d2d2 efge|f2d2 d2', ch: 'D D D D G D Em A D D D D G A D D' },
    B: { pick: 'fg', abc: 'a2fa g2eg|f2df ecA2|=c2=c2 efge|=c2=c2 efge|a2fa g2eg|f2df ecA2|d2d2 efge|f2d2 d2', ch: 'D A D A C C C C D A D A D A D D' } },
  { id: 'dream', name: 'The Devil’s Dream', about: 'A New England favorite. In Scotland, where it began about 1790, it’s The De’il Among the Tailors.', key: 'A', n: 4,
    A: { pick: 'eg', abc: 'a2eg a2eg|a2ea fedc|dfBf dfBf|dfba gefg|a2eg a2eg|a2ea fedc|defd ecBA|E2G2 A2', ch: 'A A A A Bm Bm Bm E7 A A A A D A E7 A' },
    B: { pick: 'ed', abc: 'ceAe ceAe|ceag fedc|dfBf dfBf|dfba gfed|ceAe ceAe|ceag fedc|defd ecBA|E2G2 A2', ch: 'A A A A Bm Bm Bm E7 A A A A D A E7 A' } },
  { id: 'girl', name: 'The Girl I Left Behind Me', about: 'Also called Brighton Camp: a marching and dancing tune, in print in Dublin by 1791.', key: 'G', n: 4,
    A: { pick: 'gf', abc: 'e2dc B2A2|B2G2 E2EF|G2G2 GABc|d2dc B2gf|e2dc B2A2|B2G2 E2G2|FGAF D2EF|G2G2 G2', ch: 'G G G C G G G D7 G G G C D D7 G G' },
    B: { pick: 'dc', abc: 'B2d2 e2f2|g2dc BAG2|Bcd2 e2f2|g2g2 f2gf|e2dc B2A2|BAGF E2G2|FGAF DEFD|G2G2 G2', ch: 'G D7 G D7 G D7 A7 D G G G C D D7 G G' } },
  { id: 'college', name: 'The College Hornpipe', about: 'Better known as the Sailor’s Hornpipe, and in Americans’ handwritten tune books by the 1760s.', key: 'G', n: 4,
    A: { pick: 'gf', abc: 'g2G2 G2dc|Bdg2 gbag|a2A2 A2AG|FAd2 d2ef|gfed edcB|cBAG GFED|EGFA GBAc|B2G2 G2', ch: 'G G G G A7 A7 D D G C Am D7 C D7 G G' },
    B: { pick: 'dc', abc: 'Bdgd Bdgd|e2c2 c2ed|^ceae ^ceae|f2d2 d2B2|c2e2 edcB|cBAG GFED|EGFA GBAc|B2G2 G2', ch: 'G G C C A7 A7 D D C C Am D7 C D7 G G' } },
  { id: 'plough', name: 'Speed the Plough', about: 'A reel said to be by John Moorehead of Armagh, written about 1800.', key: 'A', n: 4,
    A: { pick: 'E2', abc: 'ABcd efec|eaec efec|dfdB cecA|Bcdc BGEG|ABcd efec|eaec efec|dece BeAe|EGBG A2', ch: 'A A A A D A Bm E7 A A A A E7 E7 E7 A' },
    B: { pick: 'e2', abc: 'a2ga aAce|a2gf ecA2|dfdB cecA|Bcdc BGE2|cAeA fAeA|fgaf ecAc|dece BeAe|EGBG A2', ch: 'A A A A D A Bm E7 A A D A E7 E7 E7 A' } },
  { id: 'hull', name: 'Hull’s Victory', about: 'Named for a sea battle of 1812 (the Constitution beat the Guerriere), and in a Boston tune book of 1842.', key: 'F', n: 4,
    A: { pick: 'c2', abc: 'f2fe f2fg|agfe f2AB|c2cd c2B2|ABGA F2c2|f2fe f2fa|g2g2 g2ag|fedc =Bcd=B|c2c2 c2', ch: 'F F F F C C7 F F F F C C Dm G7 C C' },
    B: { pick: 'c2', abc: 'f2fg agfe|d2B2 B2ef|g2ga bagf|e2c2 c2de|f2fe f2fa|g2ge g2gb|agfa gfeg|f2a2 f2', ch: 'F F Bb Bb Gm Gm C C7 F F C C7 F C7 F F' } },
  { id: 'morpeth', name: 'Morpeth Rant', about: 'From Northumberland, in the north of England: in fiddlers’ handwritten books by 1798.', key: 'D', n: 4,
    A: { pick: 'A2', abc: 'd2AG FDFA|BGBd cAce|f2fd gfed|c2e2 e2A2|d2AG FDFA|BGBd cAce|f2fd gfed|A2d2 d2', ch: 'D D G A D G A A D D G A Bm A7 D D' },
    B: { pick: 'fe', abc: 'dfaf dfaf|gfef g2ef|gfed cdeg|fefg f3f|dfaf dfaf|gfef g2ef|gfed ceag|f2d2 d2', ch: 'D D Em Em A A7 D A Bm Bm Em Em A A7 D D' } },
  { id: 'offshe', name: 'Off She Goes', about: 'A jig in print by 1799.', key: 'D', n: 3,
    A: { pick: 'A', abc: 'F2A G2B|ABc d3|F2A G2B|AFD E3|F2A G2B|ABc d2e|f2d g2f|edc d2', ch: 'D G A7 D D G D A D G A7 D D Em A7 D' },
    B: { pick: 'g', abc: 'faf def|gbg efg|faf def|ecA A2g|faf def|gbg efg|fed g2f|edc d2', ch: 'D D Em A7 D D A A7 D D Em A7 D Em A7 D' } },
  { id: 'smash', name: 'Smash the Windows', about: 'A jig in a London dance book for the year 1809. Dancers in England call it Roaring Jelly.', key: 'D', n: 3,
    A: { pick: 'A', abc: 'DED F2A|d2f ecA|G2B F2A|E2F GFE|DED F2A|d2f ecA|Bgf edc|d3 d2', ch: 'D D D A G D Em A7 D D Bm A G A7 D D' },
    B: { pick: 'f/g/', abc: 'a2f d2f|A2a agf|g2e c2e|A2g gfe|f2d g2e|a2f bag|fed edc|d3 d2', ch: 'D D D D A A7 A7 A D Em D G D A7 D D' } },
  { id: 'greensleeves', name: 'Greensleeves', about: 'From the time of Queen Elizabeth the First. Slow it’s a love song; quick, it’s a jig.', key: 'Am', n: 3,
    A: { pick: 'A', abc: 'c2d e3/f/e|d2B G3/A/B|c2A A3/^G/A|B2^G E2A|c2d e3/f/e|d2B G3/A/B|c3/B/A ^G3/^F/^G|A3 A2', ch: 'Am C G G Am F E E7 Am C G G Am E7 Am Am' },
    B: { pick: '', abc: 'g3 g3/f/e|d2B G3/A/B|c2A A3/^G/A|B2^G E3|g3 g3/f/e|d2B G3/A/B|c3/B/A ^G3/^F/^G|A3 A2', ch: 'C C G G Am F E E7 C C G G Am E7 Am Am' } },
  { id: 'nonesuch', name: 'Nonesuch', about: 'From the first English book of country dances, John Playford’s, in 1651.', key: 'Dm', n: 4,
    A: { pick: 'A2', abc: 'A2F2 G2A2|F2EF D2A2|A2F2 G2A2|F4 F2A2|A2F2 G2A2|F2EF D2A2|A2F2 G2A2|F4 D2', ch: 'Dm Dm Dm Dm Dm C Dm Dm F C Dm Dm F C Dm Dm' },
    B: { pick: 'E2', abc: 'E2C2 D2E2|F2EF D2E2|E2C2 D2E2|F4 D2E2|E2C2 D2E2|F2EF D2E2|E2C2 D2E2|F4 D2', ch: 'C C Dm Dm Am Am Dm Dm C C Dm Dm Am C Dm Dm' } },
  // Three strains, AABBCC: 48 bars.
  { id: 'chorus', name: 'Chorus Jig', about: 'A reel, despite its name, and a New England favorite: in an American manuscript of 1793.', key: 'D', n: 4,
    A: { pick: 'AG', abc: 'F2DF ABAG|FADF A2d2|D3F ABAF|GFEF G2AG|F2DF ABAG|FADF A2d2|D3F ABAF|GFEF G2', ch: 'D D D D D D C C D D D D D D C C' },
    B: { key: 'G', pick: 'Bc', abc: 'dBcA BGFG|Ad^cd A2Bc|dBcA BGFG|AcBA G2Bc|dBcA BGFG|ABcd efge|dBcA BGFG|AcBA G2', ch: 'G G D D G G D G G G Am C G G D G' },
    C: { pick: 'ag', abc: 'fddd fddd|fdfg abag|fddd fddd|=cdef g2ag|fddd fddd|fdfg abag|fddd fddd|=cdef g2', ch: 'D D D A D D C C D D D A D D C C' } },
  { id: 'brush', name: 'Jackson’s Morning Brush', about: 'A jig by the Irish piper Walker Jackson, about 1775. The brush is thought to be a fox’s tail.', key: 'D', n: 3,
    A: { pick: 'D', abc: 'DFE EFD|DFA AFA|BAB d2f|gee e2D|DFE EFD|DFA AFA|BAB d2e|fdd d2', ch: 'D D D D G D Em A D D D D G A D D' },
    B: { pick: 'g', abc: 'fed f/g/af|fda fdB|AFA dfa|gfg e2g|fed f/g/af|g/a/bg f/g/af|fed e/f/ge|fdd d2', ch: 'D D D Bm D D Em A D D G D D A D D' },
    C: { pick: 'g', abc: 'fdf ece|dBd AGF|EFG dfa|gfg e2g|fdf edc|dB/c/d/B/ AFA|DFA d2e|fdd d2', ch: 'D A G D Em D Em A D A G D D A D D' } },
  // (The simulator's own, from before it knew any others.)
  { id: 'own', name: 'The simulator’s own reel', about: 'A reel written for this simulator.', key: 'D', n: 4,
    A: { abc: 'A2F2A2d2|f2e2d2A2|B2G2B2d2|c2e2a2e2|d2f2a2f2|e2d2c2d2|B2d2c2e2|d2A2d4', ch: 'D D D D G G A A D D D D G A D D' },
    B: { abc: 'a2f2d2f2|g2d2B2d2|f2a2f2d2|e2c2A2c2|d2f2a2f2|g2f2e2d2|c2e2a2g2|f2e2d4', ch: 'D D G G D D A A D D G G A A D D' } },
];
// The chords: [the bass note, the notes above it].
const CHORDS = { D: [38, [62, 66, 69]], G: [43, [62, 67, 71]], A: [45, [61, 64, 69]], C: [36, [60, 64, 67]], E: [40, [59, 64, 68]], F: [41, [60, 65, 69]], Bb: [46, [62, 65, 70]], 'F#': [42, [61, 66, 70]],
  Em: [40, [59, 64, 67]], Am: [45, [60, 64, 69]], Bm: [47, [62, 66, 71]], Dm: [38, [62, 65, 69]], Gm: [43, [62, 67, 70]], Fm: [41, [60, 65, 68]], 'F#m': [42, [61, 66, 69]],
  A7: [45, [61, 64, 67]], D7: [38, [60, 66, 69]], E7: [40, [62, 64, 68]], G7: [43, [62, 65, 71]], C7: [36, [58, 64, 67]], B7: [47, [63, 66, 69]], 'D+': [38, [62, 66, 70]], 'F#5': [42, [61, 66]], 'F#dim': [42, [60, 66]] };
// Any other chord somebody writes (Score.CHORD), made the same way: its root in the bass, and the rest near middle C.
const PITCH = n => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
const CHORD_KINDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [4, 7, 10], m7: [3, 7, 10], maj7: [4, 7, 11], 6: [0, 4, 9], dim: [0, 3, 6], sus4: [0, 5, 7], '+': [0, 4, 8], 5: [0, 7] }, madeChords = new Map();
function chordNotes(name) {
  if (!name) return null; if (Object.hasOwn(CHORDS, name)) return CHORDS[name]; if (madeChords.has(name)) return madeChords.get(name);
  const q = Score.CHORD.exec(name), root = q && (PITCH(q[1]) + 12) % 12, low = q && (q[3] ? (PITCH(q[3]) + 12) % 12 : root);
  const made = q ? [36 + low, CHORD_KINDS[q[2] || ''].map(s => 60 + (root + s) % 12).sort((a, b) => a - b)] : null; madeChords.set(name, made); return made;
}
// A strain of ABC as its notes: [when it starts and how long it lasts, in beats, and its pitch].
function abcNotes(abc, key, n) {
  const sharps = (Score.KEYS[key] || { sharps: 0 }).sharps, sharp = 'FCGDAEB'.slice(0, Math.max(0, sharps)), flat = 'BEADGCF'.slice(0, Math.max(0, -sharps)), step = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 }, out = [];
  let at = 0;
  for (const [, acc, ch, octave, num, half] of abc.matchAll(/([\^=]?)([A-Ga-gz])([,']*)(\d*)(\/?)/g)) {
    const L = (num ? +num : 1) * (half ? 0.5 : 1) / n, up = ch.toUpperCase();
    if (ch !== 'z') { let m = step[up] + (ch === up ? 0 : 12) + (acc ? (acc === '^' ? 1 : 0) : sharp.includes(up) ? 1 : flat.includes(up) ? -1 : 0); for (const c of octave) m += c === ',' ? -12 : 12; out.push({ at, len: L, m }); }
    at += L;
  }
  return { notes: out, beats: at };
}
// A whole tune, strain by strain (`form`; AABB, or AABBCC with three), as notes and chords beat by beat.
const tuneLength = t => (t.form ? tuneBeats(t).length : t.C ? 96 : 64), tuneForm = t => t.form || (t.C ? 'AABBCC' : 'AABB');
const chordsOf = s => (s || '').split(' ').filter(Boolean).flatMap(c => { const [name, times] = c.split('*'); return Array(+times || 1).fill(name); });
function tuneBeats(t) { return tuneLayout(t).beats; }
// The same, with where each time through a strain begins: { beats, passes, voices }. A piece with a `lead` begins with a bar
// that has only the first strain's pick-up in it; its strains are as long as their notes, to a whole bar.
function tuneLayout(t) {
  if (t.laid) return t.laid;
  const form = [...tuneForm(t)], bar = t.bar || 2, lead = t.lead ? bar : 0, passes = [], beats = [], voices = {}, put = (to, x) => { const b = Math.floor(x.at + 1e-9); if (beats[b]) to(beats[b], { ...x, at: x.at - b }); };
  const read = (S, abc) => abcNotes(abc || '', S.key || t.key, t.n);
  let start = lead;
  form.forEach((k, i) => {
    const S = t[k], next = t[form[i + 1]] || (lead ? null : t[form[0]]), size = Math.ceil((read(S, S.abc).beats - 1e-6) / bar) * bar, run = i && form[i - 1] === k ? passes[i - 1].run + 1 : 0;
    passes.push({ i, n: form.length, k, run, again: run % 2 === 1, last: i === form.length - 1, start, beats: size, next }); start += size;
  });
  for (let b = 0; b < start; b++) beats.push({ notes: [], ch: null });
  const add = (b, x) => b.notes.push(x), pick = (S, end) => { if (!S || !S.pick) return; const p = read(S, S.pick); for (const x of p.notes) put(add, { ...x, at: end + x.at - p.beats }); };
  if (lead) pick(t[form[0]], lead);
  for (const p of passes) {
    const S = t[p.k]; for (const x of read(S, S.abc).notes) put(add, { ...x, at: x.at + p.start }); pick(p.next, p.start + p.beats);
    chordsOf(S.ch).forEach((c, j) => { if (beats[p.start + j]) beats[p.start + j].ch = c; });
    for (const v in S.v || {}) for (const x of read(S, S.v[v]).notes) (voices[v] = voices[v] || []).push({ ...x, at: x.at + p.start, p });
  }
  return (t.laid = { beats, passes, voices, lead, bar });
}

