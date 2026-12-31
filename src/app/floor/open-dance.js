// ---------- The dance on the floor, and playing it ----------
// (Made here, and nowhere else: floorDance and dancePlayer. What each can do is in floor-dance.js and player.js.)
const canvas = $('floor');
const floorDance = new FloorDance({
  read(text) {
    let dance = Contra.parseDance(text);
    // A card pasted into the Text tab as written (counts after the figures, parts after a colon, as on a choreographer's
    // own page: Nicole pasted Bill Olson's Eggbeater): nothing reads in the usual layout, so read it as a card.
    if (!dance.parts.some(p => p.calls.length)) {
      const card = Contra.fromCard(text), d2 = card !== text && Contra.parseDance(card);
      if (d2 && d2.parts.some(p => p.calls.length)) { text = card; dance = d2; }
    }
    ensureParts(dance);
    return { text, dance };
  },
  dance: written => howMany.dance(written, ({ lines, sets }) => Contra.compile(written, { lines, sets, passes: Math.max(1, Math.min(30, Math.round(settings.passes) || 8)),
    params: { swingBeatsPerTurn: settings.swingRate, experience: settings.experience / 100, flow: settings.flow ? 1 : 0 } })),
});
const dancePlayer = new Player({ beatsPerSecond: () => bpsNow() * settings.speed, countIn: () => countIn(), span: loopSpan,
  soundClock: () => (music.ctx && music.ctx.state === 'running' && music.ctx.currentTime > 0 ? music.ctx.currentTime : null) });
const seek = t => dancePlayer.seek(t), setPlaying = on => (on ? dancePlayer.play() : dancePlayer.pause());
// Everyone else who shows something about the dance asks to be told, in their own files. These two are first, because the others count on them.
floorDance.on('dance', () => { if ($('danceText').value !== floorDance.text) $('danceText').value = floorDance.text; dancePlayer.load(floorDance.danced.total); });
// Puts what's in the Text tab on the floor.
const runText = () => floorDance.read($('danceText').value);

// Which time through the dance a beat is in, from 0.
const passAt = t => (floorDance.danced.perPass ? Math.min(floorDance.danced.passes.length - 1, Math.floor(Math.min(t, floorDance.danced.total - 1e-6) / floorDance.danced.perPass)) : 0);
// The tempo in the music's settings, in beats a minute and a second. (The speed it's played at is another matter.)
function tempoNow() { return settings.tempo || SETTINGS.tempo.start; }
const bpsNow = () => tempoNow() / 60;
// Every dance has its parts, whether or not there's anything in them.
const PART_NAMES = ['A1', 'A2', 'B1', 'B2'], PART_NAMES_2 = [...PART_NAMES, 'C1', 'C2', 'D1', 'D2', ...PART_NAMES.map(n => '2' + n)];   // (written out for two times through the tune: 2A1 to 2B2)
function ensureParts(d) {
  for (const name of d.twice ? PART_NAMES_2.filter(n => !/^[CD]/.test(n)) : PART_NAMES) if (!d.parts.some(p => p.name === name)) d.parts.push({ name, calls: [] });
  d.parts.sort((a, b) => PART_NAMES_2.indexOf(a.name) - PART_NAMES_2.indexOf(b.name));
}
