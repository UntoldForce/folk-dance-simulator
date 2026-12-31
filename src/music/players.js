// ----- Who's playing -----
// A song as the people it takes, for whoever wants to show them (src/scene/band/). One person has all the tracks they'd play in life: a piano's bass
// and its chords are two hands of one pianist, and two tunes on an oboe that never sound together are one oboist.
//   playersOf(song, band): [{ inst, as, parts }]: the instrument it sounds like; what it's called on the stage, if that's something else (`as`, in BANDS); and which of the song's tracks are theirs.
const MANY_NOTES = /^(piano|organ|harpsichord|accordion|harp|bells|lead|pad|drums|pipes)$/;   // (one person can play several parts at once)
const playersKept = new WeakMap();
function playersOf(song, band = song.band) {
  const kept = playersKept.get(song); if (kept && kept.band === band) return kept.all;
  const book = Object.hasOwn(BANDS, band || '') ? BANDS[band].players : [], all = [];
  const busy = parts => parts.flatMap(i => song.tracks[i].notes.map(n => [n.t, n.t + n.d])).sort((a, b) => a[0] - b[0]);
  // (Never both at once, give or take a note that's held on a little.)
  const apart = (parts, i) => { const a = busy(parts), b = busy([i]); let k = 0, over = 0; for (const [s, e] of b) { while (k < a.length && a[k][1] <= s + 30) k++; if (k < a.length && a[k][0] < e - 30) over++; } return over < b.length * 0.02; };
  song.tracks.forEach((t, i) => {
    if (!t.notes.length) return; const role = t.part && book[t.part - 1] && book[t.part - 1][0] === t.inst ? book[t.part - 1] : null, as = role && role[2] && role[2].as || '';
    const same = all.find(p => p.inst === t.inst && p.as === as && (MANY_NOTES.test(t.inst) || (role && p.role && /^(chuck|boom)$/.test(role[1]) && /^(chuck|boom)$/.test(p.role[1])) || apart(p.parts, i)));
    if (same) same.parts.push(i); else all.push({ inst: t.inst, as, parts: [i], role });
  });
  for (const p of all) delete p.role;
  playersKept.set(song, { band, all }); return all;
}
