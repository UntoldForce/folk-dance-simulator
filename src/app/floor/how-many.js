// ---------- How many fit ----------
// How many lines and hands-fours there are on the floor, how many the hall is comfortable with, and what to say about it (Ryan: "a 'comfortable' number of dancers based on the hall's dimensions, and
// a warning that the hall can't accommodate more"). Halls grow round a bigger dance, unless `hallSize` is 'real': then only as many dance as the real room has floor for.
// What a hall takes is worked out from its own measurements (`hallTakes`, scene/halls/) and how much floor a dance needs (`Contra.floorPlan`).
const howMany = (() => {
  const MOST = 1200, WHOLE = 240, found = new Map(); let now = null, was = ''; const real = () => settings.hallSize === 'real' && !!HALLS[settings.hall];   // (WHOLE: for a dance whose lines can't be copied from one)
  const plan = (dance, lines, sets) => { const p = Contra.floorPlan(dance, { lines, sets }); return { ...p, lines, sets, takes: hallTakes(settings.hall, p), over: p.dancers > (p.copies ? MOST : WHOLE) }; };
  // The most of this kind of dance that the hall takes: with room to spare ('roomy'), or at all ('tight' too).
  function most(dance, tight) {
    const key = [settings.hall, dance.formation, tight].join(); if (found.has(key)) return found.get(key); let best = null;
    for (const lines of SETTINGS.lines.among) { let any = false; for (const sets of SETTINGS.sets.among) { const p = plan(dance, lines, sets); if (p.takes === 'no' || p.takes === 'tight' && !tight) break; any = true; if (!best || p.dancers > best.dancers) best = p; } if (!any) break; }
    found.set(key, best); return best;
  }
  // What's asked for, less whatever doesn't fit: lines first, if they're too wide, then hands-fours.
  function onFloor(dance) {
    let { lines, sets } = settings, p = plan(dance, lines, sets); const no = () => p.over || real() && p.takes === 'no';
    while (no() && lines > 1) { const q = plan(dance, lines, 1); if (!(real() && q.takes === 'no' || q.over)) break; p = plan(dance, --lines, sets); }
    while (no() && sets > 1) p = plan(dance, lines, --sets);
    return p;
  }
  // Dances it with as many as fit: { lines, sets } goes to `compile`. (Now and then a dance spreads further at the ends than most: then with one hands-four less in each line.)
  function dance(written, compile) {
    let p = onFloor(written), c = compile(p); const fits = () => { const b = c.bounds; return !real() || hallTakes(settings.hall, { x: b.maxX - b.minX, y: b.maxY - b.minY, dancers: c.dancers.length, kind: c.kind }) !== 'no'; };
    while (p.takes !== 'no' && !fits() && p.sets > 1) c = compile(p = plan(written, p.lines, p.sets - 1)); now = p; was = [settings.hall, settings.hallSize].join(); return c;
  }
  // Whether another number would fit, now that the hall or its size has changed.
  const changed = written => { const p = onFloor(written); return was !== [settings.hall, settings.hallSize].join() && (p.lines !== now.lines || p.sets !== now.sets); };
  const shape = (dance, p) => (/longways|becket|triple/.test(p.kind) ? `${p.lines} line${p.lines === 1 ? '' : 's'} of ${p.sets} hands-four${p.sets === 1 ? '' : 's'}` : '');
  // { hall: what the hall is comfortable with, floor: how many are dancing, bad: 0 (fine), 1 (a squeeze) or 2 (it can't take them) }
  function say(dance) {
    const asked = plan(dance, settings.lines, settings.sets), cosy = most(dance, false), full = most(dance, true), n = p => p.dancers.toLocaleString('en-US'), of = p => { const s = shape(dance, p); return s ? ` (${s})` : ''; }, less = asked.dancers > now.dancers;
    const out = { now, hall: !HALLS[settings.hall] ? '' : cosy ? `Comfortable for about ${n(cosy)} dancers${of(cosy)}` : full ? `A squeeze for this dance, even with ${n(full)} dancers` : 'Too small for this dance', floor: `${n(now)} dancers`, bad: 0 };
    if (less && asked.over && (!real() || asked.takes !== 'no')) return { ...out, bad: 2, floor: `That would be ${n(asked)} dancers, more than can be shown at once. ${n(now)} are dancing.` };
    if (now.takes === 'no') return { ...out, bad: 2, floor: `${n(now)} dancers wouldn’t fit in the real hall${full ? `, which holds about ${n(full)}${of(full)}` : ''}. It’s drawn larger here.` };
    if (less) return { ...out, bad: 2, floor: `This hall can’t take any more dancers. You asked for ${n(asked)}; ${n(now)} are dancing${of(now)}, and that fills it. For more, let the hall grow.` };
    if (now.takes === 'tight') return { ...out, bad: 1, floor: `${n(now)} dancers: they fit, but it’s a squeeze.` };
    return out;
  }
  return { dance, changed, say, most };
})();
