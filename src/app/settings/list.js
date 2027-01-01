// ---------- Every setting there is ----------
// `start` is what it is until somebody chooses: true or false makes it a switch, `among` a list to choose from, and `min`, `max` and `step` a
// number. Each has a control on the page with the same id (controls.js puts them together), and is remembered on this device and backed up.
// Never rename one: people have them saved.
const holidays = d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 3);
const upTo = n => Array.from({ length: n }, (_, i) => i + 1);   // (twelve lines of 25 hands-fours: 1,200 dancers)
const SETTINGS = {
  // The floor and the dancers
  lines: { start: () => (window.innerWidth < 640 ? 1 : 2), among: upTo(12) },   // (on a phone, one line, so the dancers aren't tiny)
  sets: { start: 3, among: upTo(25) },
  passes: { start: 8, min: 1, max: 30, step: 1 },
  experience: { start: 100, min: 0, max: 100, step: 25 },
  flow: { start: true },
  swingRate: { start: 4, among: [2, 3, 4, 5, 6] },
  feet: { start: true }, fives: { start: true }, puzzled: { start: true }, fours: { start: true },
  hands: { start: true, key: 'contra.hands' },
  trailLen: { start: 3, min: 0, max: 8, step: 0.5 },
  roleNames: { start: 'larks', among: ['larks', 'gents', 'men'], key: 'contra.roles' },
  // The 3D view
  view3d: { start: true },
  hall: { start: 'glenEcho', among: ['plain', ...PLACES.filter(p => p.hall).map(p => p.hall)] },   // (the first visit starts in the Spanish Ballroom)
  hallNight: { start: false },
  hallSize: { start: 'grow', among: ['grow', 'real'] },   // (whether a hall grows round a big dance: app/floor/how-many.js)
  gfx: { start: 'auto', among: ['auto', 'lowest', 'simple', 'standard', 'high', 'best'] },
  shine: { start: 'usual', among: ['matte', 'usual', 'polished'] },
  // Playing, and the music
  speed: { start: 1, among: [0.25, 0.5, 1, 1.5, 2] },
  loop: { start: 'all', among: ['all', 'pass', 'part', 'figure'] },
  tempo: { start: 108, min: 40, max: 200, step: 1 },
  music: { start: false }, melody: { start: true },   // (one choice on the page: no music, the beat, or both)
  tune: { start: TUNES[0].id, among: () => [...TUNES.map(t => t.id), 'medley', ...musicBox.all().map(q => 'song:' + q.id), ...musicBox.sets.all().map(q => 'set:' + q.id)] },
  band: { start: DEFAULT_BAND, among: Object.keys(BANDS) },
  bigHits: { start: false },
  countIn: { start: 0, among: [0, 4, 8] },
  // Study, the editor and the look of the page
  whoTags: { start: false }, detail: { start: false },
  autoSave: { start: true },
  washMoves: { start: true }, colorMoves: { start: true }, skyMove: { start: true },
  // Hats and the pet come out for the holidays (Ryan): on from the start of December through January 3, unless someone has chosen for
  // themselves; the rest of the year they're off until turned on, in ☰ Menu › Fun.
  hats: { start: () => (holidays(new Date()) ? 'mixed' : 'none'), among: ['none', 'mixed', 'santa', 'elf', 'party'] },
  pet: { start: () => holidays(new Date()) },
};
// (Once only: a flat floor chosen before 3D was how everyone starts is forgotten. From then on the choice is kept, as ever.)
if (!recall('contra.3dfirst')) { store('contra.set.view3d', 'on'); store('contra.3dfirst', 'yes'); }
const settings = new Settings(SETTINGS, { read: recall, write: store });
