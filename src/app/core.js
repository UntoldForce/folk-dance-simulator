const $ = id => document.getElementById(id);
const canvas = $('floor'), ctx2d = canvas.getContext('2d');
const state = { c: null, highlight: null };   // (what beat it's at is dancePlayer's, and the settings are in settings)
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');   // whether they've asked their device for less movement

// The page's icons: one hand drew them all (20 × 20, round-ended lines, no fill), so they look like a set. Give a button
// data-ic="name". (The moves have pictures of their own: SIGNS.)
const RING = 'M10 17.5a7.5 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15Z';
const UI_ICONS = {
  moves: 'M4 15.500C6 5 12 16 16 5M4 15.500v.01M16 5v.01M2.500 14h3v3h-3zM14.500 3.500h3v3h-3zM8.700 9.200h3v3h-3z',
  start: 'M5 4.500v11M15 4.500 7.500 10l7.500 5.500z',
  alone: 'M7.500 3H3v4.500M12.500 3H17v4.500M7.500 17H3v-4.500M12.500 17H17v-4.500',
  side: 'M6.5 5.5h7l4 9.5h-15ZM5 9.5h10M10 5.5V15', door: 'M5 17V3h10v14M2.5 17h15M12 10.200v.01', night: 'M15.800 12.300A6.500 6.500 0 0 1 7.700 4.200a6.500 6.500 0 1 0 8.100 8.100Z', ship: 'M2.500 13.500h15l-2.500 4h-10zM10 13.500V2.500M10 3.500c4 1.500 5.500 4.500 5.500 7.500H10M8 5.500c-2.500 1.500-3.500 3.500-3.500 5.500H8z',
  globe: RING + 'M2.500 10h15M10 2.500c-5 5-5 10 0 15M10 2.500c5 5 5 10 0 15',
  map: 'M10 17.500s5.500-5.200 5.500-9.300a5.500 5.500 0 0 0-11 0c0 4.100 5.500 9.300 5.500 9.300ZM10 10.300a2.100 2.100 0 1 0 0-4.200 2.100 2.100 0 0 0 0 4.200Z',
  clothes: 'M7.300 3 3 5.300l1.300 3.500L6 8.200V17h8V8.200l1.700.6L17 5.300 12.700 3a2.700 2.700 0 0 1-5.400 0Z',
  menu: 'M3.500 5.500h13M3.500 10h13M3.500 14.500h13', watch: 'M2 10C4.600 6.300 7.200 4.700 10 4.700S15.400 6.300 18 10C15.400 13.700 12.800 15.300 10 15.300S4.600 13.700 2 10ZM7.300 10a2.700 2.700 0 1 0 5.400 0 2.700 2.700 0 1 0-5.400 0Z', edit: 'M3.500 16.500l.8-3.600L13.600 3.600a1.600 1.600 0 0 1 2.300 0l.5.5a1.600 1.600 0 0 1 0 2.300L7.100 15.700z',
  call: 'M10 12.500a2.700 2.700 0 0 0 2.700-2.700V5.200a2.700 2.700 0 0 0-5.400 0v4.600A2.700 2.700 0 0 0 10 12.500ZM5 9.500a5 5 0 0 0 10 0M10 14.500v3', learn: 'M10 5.500C8 4 5.500 3.700 3 4v11.500c2.500-.3 5 0 7 1.500 2-1.500 4.500-1.800 7-1.500V4c-2.500-.3-5 0-7 1.500ZM10 5.500V17',
  dances: 'M6 6.500h11v9.500H6zM3 13V3.500h11M9 10h5M9 13h3', checks: RING + 'M6.800 10.200l2.200 2.200 4.300-4.700', share: 'M10 12.500V2.800M6.500 6 10 2.500 13.500 6M6 9H4.500v8h11V9H14',
  look: RING + 'M10 2.500v15M10 6.500h5.500M10 10h7M10 13.500h5.500', floor: 'M3 3h14v14H3zM7.300 7.300h.01M12.700 7.300h.01M7.300 12.700h.01M12.700 12.700h.01', music: 'M7.500 15V4.500l8.500-2V13M7.500 15a2.300 2.300 0 1 1-4.600 0 2.300 2.300 0 0 1 4.600 0ZM16 13a2.300 2.300 0 1 1-4.600 0 2.300 2.300 0 0 1 4.600 0Z',
  dancers: 'M7 8.500a2.600 2.600 0 1 0 0-5.200 2.600 2.600 0 0 0 0 5.200ZM2.300 16.500c0-3 2-5 4.700-5s4.700 2 4.700 5M12.800 8.700a2.300 2.300 0 1 0-.4-4.500M14 11.700c2.200.3 3.700 2.200 3.700 4.800', study: 'M8.800 14.600a5.800 5.800 0 1 0 0-11.600 5.800 5.800 0 0 0 0 11.600ZM13 13l4.300 4.300',
  fun: 'M9 3l1.700 4.800L15.500 9.500l-4.800 1.700L9 16l-1.700-4.800L2.500 9.500l4.800-1.700zM16 3v3.400M14.300 4.700h3.400', page: 'M3 4h14v12H3zM3 7.500h14M8 7.500V16', help: RING + 'M7.900 7.800a2.200 2.200 0 1 1 3.300 1.900c-.8.4-1.200.9-1.200 1.700M10 14h.01',
  tour: 'M5 17.500V3M5 3.500h10l-2.500 3.200L15 10H5', feedback: 'M3 4.500h14V14H9l-4 3v-3H3z', thanks: 'M10 16.500S3 12.300 3 7.600A3.600 3.600 0 0 1 10 6a3.600 3.600 0 0 1 7 1.600c0 4.700-7 8.900-7 8.900Z', install: 'M10 3v9M6.500 8.500 10 12l3.500-3.500M3.500 14v3h13v-3' };
const uiIcon = name => `<svg class="ic" viewBox="0 0 20 20" aria-hidden="true"><path d="${UI_ICONS[name]}"/></svg>`;
for (const e of document.querySelectorAll('[data-ic]')) { const w = [...e.childNodes], t = document.createElement('span'); t.append(...w.filter(n => n.nodeType === 3)); e.prepend(t); e.insertAdjacentHTML('afterbegin', uiIcon(e.dataset.ic)); }
function store(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* storage unavailable */ } }
function recall(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

function build() {
  state.buildId = (state.buildId || 0) + 1;   // the journey chart is worked out again for each new run
  let dance = Contra.parseDance($('danceText').value);
  // A card pasted into the Text tab as written (counts after the figures, parts after a colon, as on a choreographer's
  // own page: Nicole pasted Bill Olson's Eggbeater): nothing reads in the usual layout, so read it as a card.
  if (!dance.parts.some(p => p.calls.length)) {
    const card = Contra.fromCard($('danceText').value);
    if (card !== $('danceText').value) { const d2 = Contra.parseDance(card); if (d2.parts.some(p => p.calls.length)) { $('danceText').value = card; dance = d2; } }
  }
  ensureParts(dance);
  state.doc = dance;
  $('formation').value = dance.formation;
  if ($('formPicks').children.length) markFormPick();
  $('progression').value = String(Math.min(5, dance.progression / (dance.twice ? 2 : 1)));   // (single, in each time through the tune)
  setupSummary();
  const passes = Math.max(1, Math.min(30, Math.round(settings.passes) || 8));
  if (document.body.classList.contains('mode-call')) setTimeout(() => callerView.build(), 0);
  const compileStart = performance.now();
  state.c = Contra.compile(dance, { lines: settings.lines, sets: settings.sets, passes, params: { swingBeatsPerTurn: settings.swingRate, experience: settings.experience / 100, flow: settings.flow ? 1 : 0 } });
  state.compileMs = performance.now() - compileStart; folks.cast(state.c);   // (the dancers people have made take their places)
  if (state.c.stand) { $('progression').value = String(Math.min(5, dance.progression)); setupSummary(); }   // (counted from the dancing, where the card doesn't say)
  if (document.body.classList.contains('mode-music')) setTimeout(() => maker.redraw(), 0);   // (the moves above the notes)
  tuneAbout(); musicTwins();   // (the tune has to be as long as the dance)
  $('formation').value = dance.formation;   // (a Becket that doesn't say which way can be found to go counter-clockwise)
  // How experienced dancers must be for the progression to work (shown in Checks): worked out after the floor is drawn.
  state.level = undefined; const levelFor = state.buildId;
  // (Then the ratings, which use it: on their own standard floor, so a dance always gets the same stars.)
  state.ratings = undefined;
  // In the background, so the page never stops for them; the text as it was read, and the swing setting they use.
  levelWorker.level($('danceText').value, settings.swingRate || 4).then(r => { if (state.buildId !== levelFor) return; state.level = r.level; state.ratings = r.ratings || null; showChecks(); });
  // The floor settings mean different things per formation: squares across and rows of a grid, circles and
  // their size, sets side by side (a fixed set has its own size), or minor sets down a tempest.
  const kind = state.c.kind, mixer = dance.formation === 'circleMixer';
  document.querySelector('label[for="lines"] b').textContent = mixer ? 'Circles' : kind === 'square' ? 'Squares across' : kind === 'set' ? 'Sets' : 'Lines';
  document.querySelector('label[for="sets"] b').textContent = mixer ? 'Circle size' : kind === 'square' ? 'Rows of squares' : kind === 'tempest' ? 'Minor sets' : kind === 'sicilian' ? 'Hands-fours (at least 6)' : 'Hands-fours in each line';
  $('sets').disabled = dance.formation === 'square' || kind === 'set';
  // (A Sicilian circle is always one big circle: Lines doesn't apply.)
  $('lines').disabled = kind === 'sicilian'; $('lines').title = kind === 'sicilian' ? 'A Sicilian circle is one big circle of at least 12 couples.' : '';
  dancePlayer.load(state.c.total);
  $('danceTitle').textContent = dance.title ? `${dance.title}${dance.author ? ' by ' + dance.author : ''}` : 'Untitled dance';
  showStar();
  renderRows();
  renderPasses();
  showChecks(dance);
  if (state.highlight && !state.c.dancers.some(d => d.couple === state.highlight)) state.highlight = null;
  showJourney();
}

