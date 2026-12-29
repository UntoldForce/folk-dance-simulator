// ----- Move previews: one hands-four dancing just this move, on a loop -----
// What each move is, in plain words (our own descriptions; see docs/FIGURES.md).
const DESCRIPTIONS = {
  'Allemande': 'Face each other as you meet and join hands palm to palm, fingers up, then walk around each other. Allemande right turns clockwise, left counter-clockwise. Once and a half trades places.',
  'Swing': 'Ballroom-style hold, right hip to right hip, turning clockwise with a walking or buzz step. It ends with the lark on the left and the robin on the right, facing the way the next figure needs.',
  'Shoulder round': 'Walk around each other without touching, keeping eye contact. A right shoulder round turns clockwise. Older dances call this a "gypsy".',
  'Arm turn': 'Link arms and turn around each other, much like an allemande.',
  'Two-hand turn': 'Take both hands at arm\'s length and walk around each other.',
  'Pull by': 'Take the named hand with the person you face, pull past each other by that shoulder, and let go.',
  'Box the gnat': 'Right hands joined: pull in close, push back out, then circle around each other to trade places. The lark turns right and the robin turns left under the arch; you end face to face.',
  'Pass through': 'Walk forward past the person you face by the named shoulder, without hands.',
  'Swat the flea': 'The mirror image of box the gnat: left hands, trading places counter-clockwise.',
  'California twirl': 'Side by side, the lark\'s right hand in the robin\'s left. Raise the hands; the robin turns left under the arch while the lark walks around them. You end traded, facing the other way.',
  'Star through': 'Facing each other, the lark\'s right hand in the robin\'s left. The robin goes under the arch; the lark turns a quarter right and the robin a quarter left, ending side by side.',
  'Roll away': 'Side by side: the robin rolls across in front of the lark, turning a full circle without turning their back, while the lark sidesteps behind into their place.',
  'Half sashay': 'Side by side, trade places by sidestepping, the robin passing in front. You keep facing the same way.',
  'Trade': 'Two people on a diagonal cross to each other\'s places, passing by the named shoulder.',
  'Cross': 'Cross the set on a straight path, passing by the named shoulder (usually partners crossing over). Two dancers of the same role on a diagonal is really a trade.',
  'Balance': 'Step forward and back in place, usually toward someone, with hands joined if named.',
  'Long lines': 'Everyone on each side of the set holds hands with the people beside them, all the way along the line (across hands-fours too), takes four small steps toward the other line and four back. Partners meet close enough to clap.',
  'Short lines': 'Each hands-four takes hands in a line of four across the set, facing up or down the hall, and goes forward a few steps and back.',
  'Short wavy lines': 'Each hands-four makes a short line across the set, each dancer facing the opposite way from the one beside them, hands joined: a wave of four.',
  'Do-si-do': 'Face someone, walk forward passing right shoulders, slide right back to back, and fall back to place, always facing the same way.',
  'Seesaw': 'A do-si-do by the left shoulder.',
  'Mad robin': 'Facing across the set, travel an oval around the person beside you, a sideways do-si-do, keeping eye contact with the person across.',
  'Set': 'Step right, then left, in place, facing someone.',
  'Turn single cloverleaf': 'English: everyone turns single at once, each turning away from the middle of the set (the top couple up, the bottom couple down), so from above the four little circles make a four-leaf clover.',
  'Turn single': 'Walk forward round a small circle (about the size of a pizza) off to one side, turning all the way round: right turns clockwise, left counter-clockwise. You end where you started.',
  'Balance the wave': 'In a wave (a wave of four across the set, or long waves on the sides), hands joined with the dancers beside you, balance forward and back.',
  'Form a wave of four': 'Four dancers make a line across the set, each facing the opposite way from the dancer beside them, hands joined: (NR, WL) means the ends hold right hands with their neighbors and the robins hold left hands in the center. Any figure can end this way: "...; form wave of four".',
  'Form an alternating wave of four': 'A wave of four across the set that alternates lark, robin, lark, robin, with a mixed pair in the center: (NR, PL) means the ends hold right hands with their neighbors and partners hold left hands in the center.',
  'Form long waves': 'Each side of the set becomes one long wave down the hall: dancers alternately face in and out, hands joined with the dancers beside them, e.g. (NR, robins face in). Any figure can end this way: "...; form long waves".',
  'Pass the ocean': 'From couples on the sides: pass through across the set; the right-hand dancers hook left hands in the middle and turn to be the centers, while the others go on across and take right hands with the one they were standing beside. Ends in a right-handed wave of four.',
  'Pass the sea': 'The mirror image of pass the ocean: pass left shoulders, the left-hand dancers become the centers holding right hands, ending in a left-handed wave of four.',
  'Trade the wave': 'From a wave of four, the dancers facing the same way trade places, stepping forward and curving round toward each other, passing right shoulders. Ends become centers, everyone faces the other way, and the wave changes hands.',
  'Slide': 'From a wave, let go and sidestep to your right (or left), passing in front of the dancer there, into their place, still facing the same way. Often with a spin.',
 'Long wave in the middle': 'The named dancers (robins unless said) step into the middle of the set, keeping the way they face, and take hands in a long wave down the center; the others stay on the sides. Usually followed by a balance in the wave.',
  'Swing through': 'From a wave of four: each end and the center beside them turn half by the hand they hold (right in a right-handed wave), then the new centers turn half by the other hand. Everyone ends in a wave again.',
  'Box circulate': 'In the hands-four, the named dancers (robins unless said) cross straight over the set, passing right shoulders, and turn to face in; the others loop to their right round the outside into the place the crosser on their side has just left. Usually after a balance ("balance & box circulate").',
  'Arch and dive': 'Two couples facing each other trade places: one couple (the twos unless said) raise their joined inside hands into an arch and pass over, while the other couple ducks under it. They end facing on, away from each other.',
  'Cross trails': 'Everyone passes the one across the set by the right shoulder, then the one along the set by the left, ending diagonally across the hands-four from where they started.',
  'Spin the top': 'From a wave of four: each end and the center beside them turn half by the hand they hold; then the new centers turn three quarters by the other hand while the new ends walk a quarter round the outside. The wave ends turned a quarter.',
  'Circulate': 'In long waves: those facing in walk straight across the set and stay facing out; those facing out loop into the place of the dancer beside them and face in.',
  'Walk and dodge': 'In long waves: those facing in walk straight across the set; those facing out sidestep into the place beside them. Everyone ends facing out.',
  'Scoot back': 'In long waves: those facing out loop into the place beside them; those facing in walk to the middle, allemande right half, and walk on out to the far side.',
  'Balance the ring': 'Hands in a ring: step in toward the middle and back.',
  'Circle': 'Hands in a ring, everyone facing the middle. Circle left travels clockwise; the amount counts places around the ring.',
  'Single file promenade': 'No hands: the hands-four walks around its ring one behind the other, facing the way they go, to the left (clockwise, as in circle left) or the right, the named number of places.',
  'Return': 'Everyone turns around and goes back the way they came in the move before, to where it began, then turns to face as they did then.',
  'Single file around the set': 'Everyone in the set walks one behind the other along their side, round the corner at the end of the set, and on down the other side: to the left (clockwise) or the right. A place is one couple’s spot along a side; going round an end counts as one place.',
  'Star': 'Named hand in the middle, walk forward around. A right-hand star turns clockwise; the amount counts places.',
  'Facing star': 'A star with the dancers facing each other in pairs (neighbors or partners): one role walks forward round the star while the other backs up, facing them. So larks and robins put different hands in the middle (turning clockwise, those walking forward use their right, those backing up their left), and each joins their free hand with the dancer they face. The amount counts places.',
  'Petronella': 'From a ring, drop hands and move one place to your right, spinning clockwise, ending facing in again. Often finished with a clap.',
  'Poussette': 'Partners take two hands and orbit the other couple without turning; one walks forward, the other backs up.',
  'Broken circle': 'A circle in which only some hands are held. Shown as a circle.',
  'Star promenade': 'Two couples, arms around partners, larks\' left hands in the middle: the group turns together counter-clockwise.',
  'Weathervane': 'A star promenade that goes once around, usually without a butterfly whirl.',
  'Courtesy turn': 'Side by side, turn counter-clockwise around the point between you: the lark backs up while the robin walks forward.',
  'Turn as a couple': 'Side by side, turn together to face the other way. Shown as half a courtesy turn.',
  'English gate': 'Neighbours on each side of the set take near hands and turn a full circle, the two sides mirror images: the ones walk forward into the middle while the twos back up, and everyone ends where they started.',
  'Gate': 'Side by side, holding near hands, pivot around the middle: one walks forward, the other backs up. In English dances ("the 2s gate the 1s") neighbours on each side turn a full circle, mirror images, the ones walking forward into the middle and the twos backing up.',
  'Butterfly whirl': 'Side by side with arms around each other, spin as a pair, one going backward. Shown as half a turn.',
  'Dixie twirl': 'A line of four turns around without letting go of hands: as couples, a California twirl. The centers make an arch; the right-hand couple goes under it while the left-hand couple walks forward around them, and the line ends facing the other way.',
  'Turn alone': 'Let go of hands if needed and face the other way, each on your own. Shown turning toward the middle of the group.',
  'Promenade across': 'Couples side by side in promenade hold (right hands and left hands joined) walk straight across the set, then courtesy turn to face back in, ending directly across from where they started. The usual contra promenade.',
  'Robins chain': 'Robins pull by right across the set, then courtesy turn with the lark on the other side, ending facing in.',
  'Larks chain': 'The mirror image: larks pull by left across, then courtesy turn clockwise with the robin there.',
  'Right and left through': 'Pass the person across by the right shoulder, then courtesy turn with the one you crossed beside, ending facing in on the other side.',
  'Flutterwheel': 'Robins take right hands half way across, pick up the lark there, and bring them around to the robin\'s side. Larks trade places; robins end where they started.',
  'Square through': 'Pull by right across, turn a quarter to face along and pull by left, and so on for the number of hands.',
  'Give and take': 'Everyone takes two steps in; the named dancers take two hands with the person across and draw them back to their own side, usually into a swing.',
  'Hey for four': 'Four dancers weave along one track, a figure eight with an extra loop, passing alternate shoulders. The named pair pass first, in the middle. A half hey ends with everyone across the set. With a ricochet, the named pair don’t pass in the middle. They press palms, like a high ten: in toward each other for one beat, then away on the next, like a quick balance, turning a little (45 degrees) as they do. The last count is for getting in place for the next figure. Each goes back to the side of the set they came in from: in from the top means out to the bottom, so they trade places with the dancer there. In a full hey they bounce the last time they meet (“both times” is two bounces, and everyone ends home).',
  'Hey for three': 'Three dancers on a side weave a figure-eight path, passing alternate shoulders. Shown in a three-couple set, with both sides heying at once; it needs three dancers on a side.',
  'Figure eight': 'The active couple cross diagonally through the other couple and cast around them. A half figure eight ends on the other side of the set.',
  'Slice': 'As couples, four steps forward on the named diagonal, then fall straight back, one place along.',
  'Lead down': 'The active couple step into the middle, take inside hands, each on their own side, and walk down the hall; leading up comes back the same way.',
  'Down the outside': 'The active couple turn out, away from each other, and walk down the outside of their own line, behind the others, two places; up the outside comes back the same way to place.',
  'Down the hall': 'Form a line of four across the set and walk down the hall.',
  'Up the hall': 'Turn to face up, walk back up the hall, and bend the line into two couples facing across: the ends come forward, the centers back up.',
  'Cast off': 'The active couple turn away from each other and go down the outside one place while the others move up.',
  'Cast down': 'The active couple turn out and go down the outside one place while the others move up (in English dances they lead up through the middle, holding hands).',
  'Shift': 'As couples, sidestep along the line one place.',
  'Zig zag': 'Two couples trade places along the set: turn to face the way you are going, veer left past the one coming toward you on your side, then right, back into your own line, and face in again. Zig right goes the other way. It takes you on to new neighbors.',
  'Promenade around the set': 'Side by side in promenade hold, couples walk around the set, counter-clockwise unless the caller says, as many places as named, to meet new neighbors.',
  'Balance and swing': 'Take hands and balance, stepping toward each other and back in 4 beats, then swing for the rest of the time.',
  'Adjust': 'A small step or two forward, back or to the side, to be in the right place for the next move.',
  'Walk forward on a diagonal': 'From a wave, let go and walk forward on the named diagonal into a new wave with the next neighbors.',
  'Orbit': 'While the other two turn in the middle, walk around the outside of them, the way named, usually half way round to trade places.',
  'Veer': 'As couples, two steps forward and to the named side.',
  'Forward and back': 'In a square, the named couples (or everyone) walk four steps into the middle and four steps back.',
  'Promenade': 'In a square, partners side by side, lark on the inside, walk counter-clockwise around the square to the lark\'s home place, then wheel to face in.',
  'Grand right and left': 'In a square, face your partner and pull by right, then the next by left, and so on, larks going counter-clockwise and robins clockwise. Half way you meet your partner on the far side; all the way brings you home.',
  'Next square': 'In a grid square, the named couples pass through the middle of their square and carry on into the same place in the next square. A couple with no square beyond them turns as a couple to face back in.',
  'Hand turn': 'Step in, take the named hand at arm\'s length (a light finger clasp in English dances) and walk around each other, then step back out. Right turns clockwise.',
  'Bentley allemande': 'An English allemande: the robin steps forward and holds up the named hand while the lark walks once around them by that shoulder, holding that hand; then both step back.',
  'Rip and snort': 'In a square, everyone joins hands. One couple leads down the middle and under an arch made by the couple opposite, pulling the line after them. Then they let go of each other: the lark goes left, the robin right, and each draws half the line round the outside until everyone is home. The arching couple turn under their own arms to finish. Name another couple to have them lead: “Couple 3 rip and snort”.',
  'Split the ring': 'In a square, one couple goes down the middle and between the couple opposite. They part, lark to the left and robin to the right, and walk round the outside to home.',
  'Grand square': 'In a square, everyone walks the edges of a small square, four beats to a side, turning a quarter at each corner. The heads start forward while the sides back away from their partners. After 16 beats everyone is home, and then you do it all in reverse. Half stops after the first 16.',
  'Four robins chain': 'In a square, all four robins star by the right in the middle, half way round to the lark opposite (or three quarters, to the one after), who turns them with a courtesy turn.',
  'Weave the ring': 'A grand right and left without hands: larks go counter-clockwise and robins clockwise, passing right shoulders, then left, and so on until you meet your partner on the far side.',
  'Lead to the right': 'In a square, the named couples walk round to face the couple on their right, ready to dance with them. “On to the next” goes on to the couple after; “heads go home” brings them back.',
  'Promenade the outside': 'In a square, the named couples promenade counter-clockwise round behind the others, half way to the opposite place. It can go three quarters, or all the way home.',
  'Take a little peek': 'In a square, a couple facing another separates, and the two of them lean round behind the others to look at each other. Then they come back to the middle. Usually a swing follows.',
  'Around that couple': 'In a square, a couple facing another separates, goes round outside them, meets behind, and comes back between them. “Through that couple” goes between first, then back round the outside.',
  'Lady round the lady': 'In a square, a couple facing another goes between them and round the robin, the visiting robin leading. The robin then goes on round the lark alone, while the visiting lark waits: “lady round the lady, and the gent also; lady round the gent, and the gent don\'t go”.',
  'Chase the rabbit': 'In a square, a couple facing another weaves round the two of them, the lark chasing the robin round the other robin. Then the robin chases the lark round the other lark.',
  'Dive for the oyster': 'In a square, two couples join hands in a ring. The visiting couple ducks a little way under the others\' arch and backs out; then the others duck under theirs. No letting go.',
  'Birdie in the cage': 'In a square, two couples are together. The visiting robin (the birdie) stands in the middle while the other three circle left round. Then “birdie hops out and the crow hops in”: the lark takes a turn inside.',
  'Basket swing': 'Four dancers close in with their arms round each other\'s backs and buzz step round to the left, like a swing for four. (Callers also say “swing like thunder”.) In a square with nobody named, all eight do it.',
  'Lead out and back': 'English: the two on each side take near hands, turn their backs on the set, walk out toward the wall, turn in toward each other, and lead back.',
  'Lead through and cast back': 'English: the active couple takes hands and leads between the other two, then parts and casts back round them on the outside to place.',
  'Fall back and come forward': 'English: both lines walk backward away from each other, four steps, and come forward again to place.',
  'Lead down and back': 'The active couple takes near hands, leads down the middle of the set, turns in toward each other, and leads back up to place.',
  'Cast to the bottom': 'English, in a longer set: the active couple turns out and walks down the outside of the set, past everyone, to last place. The others move up.',
  'Circular hey for three couples': 'English: like rights and lefts, but in a set of three couples and usually without hands. The top couple face each other, the others face up and down, and everyone keeps going round the set, passing right shoulders, then left. Six changes bring you home.',
  'Dance-round': 'English: partners take a ballroom hold and waltz (or skip) round the other couple, each couple turning clockwise as they travel counter-clockwise.',
  'Half promenade': 'English: partners meet in the middle, take hands, and walk round counter-clockwise with the other couple to change places with them.',
  'Hole in the wall cross': 'Walk toward each other; just before you would bump, sidle around each other face to face in a half circle, then back away into each other\'s place.',
  'Chevron': 'English: one pair of corners (usually first corners) cross diagonally by the named shoulder; the other pair cast round the outside of their own side into the crossers\' places while the crossers back straight across into theirs. In a proper set, the couples end progressed.',
  'Back to back': 'The English name for a do-si-do: pass right shoulders, slide behind each other, and back up home, always facing the same way.',
  'Siding': 'Walk toward the other dancer and a little to your left so your right shoulders come side by side in the middle (left siding is the mirror image), then fall back home. Often done right, then left.',
  'Sharp siding': 'Cecil Sharp\'s version: cross to each other\'s places passing left shoulders, turning to keep facing each other, then come back along the same track.',
  'Up a double': 'Holding hands with your partner, face up the hall, take four steps up (or three and a close), then four back to place.',
  'Fall back': 'Facing the middle of the set, walk backward away from it, often holding your neighbor\'s hand.',
  'Honour': 'Bow or curtsey to the named dancer. Shown as facing them with a small dip toward them.',
  'Clap': 'Clap in time to the music. Dancers stay where they are.',
  'Couples do-si-do': 'As couples do-si-do: partners side by side with inside hands joined dance a do-si-do around the other couple together, passing right shoulders, back to back, and back to place. It moves like a poussette, but the couples face the same way throughout.',
  'Half draw poussette': 'Like a half poussette, but each couple also turns half round as they go, so whoever pushes keeps pushing and partners end on each other\'s side.',
  'Rights and lefts': 'A circular hey for four with hands: pull by your partner right, turn in, pull by your neighbor left, and so on. Four changes bring you home; two take you to your corner\'s place.',
  'Half open ladies chain': 'English: the robins meet in the middle and pull by right, going on to the far side. Each lark walks a small counter-clockwise loop along the side, away from home and back, and halfway round takes the arriving robin by the left hand to turn them half. Larks end home; robins end diagonally across from where they started.',
  'Dolphin hey': 'English: a hey for three across the set in which the active couple travel together as one unit, robin leading toward the robins\' side and lark leading back; at each end they turn around, so the lead changes. The other couple weave at the ends. Starts with the active couple in the middle of a line across.',
  'Crossover mirror hey': 'English, in a three-couple set: the first couple cross over at the very start, then each side heys for three, the two heys mirror images of each other. The first couple end crossed over.',
  'Hey for three on the side': 'English: one dancer (usually the first lark) crosses between the two dancers on the other side, passing the lower one by the right, and the three weave a figure eight along that side; the crosser loops back home at the end. The partner opposite waits.',
  'Cast across': 'English: the leaders (usually the robins), holding inside hands, lead across between the two dancers opposite, part, and cast back round the outside of them to their own places.',
  'Long cast': 'English: the casting couple first come into the middle to meet and touch hands, then turn out and cast down the outside one place, while the others lead up through the middle. Takes twice as long as a short cast.',
  'Double figure eight': 'English: both couples dance a full figure eight at once, out of step: the twos cross up through the middle while the ones cast down around the outside (or the other way round), following the same track. Everyone ends at home.',
  'Contra corners': 'Four allemandes by the active couple: allemande right 5/8 with the person across, left once with your first contra corner (across and one place to your right), right 3/4 with the person across, left once with your second corner (across and one place to your left). Shown in a triple minor; it ends in an unusual place, usually followed by a swing in the middle.',
};
// Moves animated from a description with some guesswork: worth checking by eye.
// Moves still simplified or not yet seen by a dancer (after the October 2026 review against The Caller's Box glossary
// and the English tutorial's animations; see docs/REVIEW.md).
const APPROX = new Set(['Balance the wave', 'Cross', 'Star through', 'Turn as a couple', 'Broken circle', 'Contra corners', 'Dixie twirl',
  'Promenade across', 'Turn alone', 'Half open ladies chain', 'Hey for four', 'Honour', 'Fall back']);
// Some moves need the dancers set up first: side by side with the chosen person, or couples on the sides.
const previews = new Map();
// The little dance a move's preview plays: its set-up (if it needs one) and the move, in the formation it's danced in.
function previewText(def, m, beats) {
  let setup = typeof def.setup === 'function' ? def.setup(m) : def.setup === 'triplet' || def.setup === 'none' ? '' : def.setup === 'triple' ? '(4) Ones cast off' : def.setup || Contra.SETUP[def.fig] || '';
  if (setup === 'pair') setup = /^srn/.test(m.who || '') ? '' : `(8) ${WHO_WORD[m.who] || 'Partner'} swing`;
  if (setup === 'facing') setup = `(8) ${m.who === 'partners' ? 'Neighbor' : 'Partner'} swing`;
  // Square moves are shown in a square (passing to the next square needs two squares of a grid).
  // English moves are shown in a proper set, as English dances almost always are (the half open ladies chain needs
  // a lark and a robin on each side, so it stays improper, as the tutorial describes it).
  // Same-role neighbors stand side by side in a proper set (in an improper or Becket one they are on the diagonal).
  const base = def.square || (def.setup === 'triplet' ? 'Triplet - Proper' : def.setup === 'triple' ? 'Triple Minor - Proper' : (def.ecd && def.fig !== 'openChain') || /^srn/.test(m.who || '') ? 'Duple Minor - Proper' : '');
  const line = sayMove(def, m);
  return { line, text: [base ? `FormationBase: ${base}` : '', 'A1', setup, `(${beats}) ${line}`, def.made ? '\nMove: ' + Contra.packMove(def.made) : ''].filter(Boolean).join('\n') };
}
function previewOf(def, m, beats) {
  if (!def || !def.fig) return null;
  const { line, text } = previewText(def, m, beats), key = [text, settings.swingRate].join('|');
  if (previews.has(key)) return previews.get(key);
  const dance = Contra.parseDance(text);
  const c = Contra.compile(dance, { lines: 1, sets: def.square === 'Grid Square' ? 2 : 1, passes: 1, loop: false, params: { swingBeatsPerTurn: settings.swingRate } });
  const last = c.calls[c.calls.length - 1], t0 = c.calls.find(q => q.src === last.src && q.pass === last.pass).t0, t1 = c.total, b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  for (const d of c.dancers) for (let t = t0; t <= t1; t += 0.25) {
    const p = Contra.poseAt(c, d.id, t);
    b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x); b.minY = Math.min(b.minY, p.y); b.maxY = Math.max(b.maxY, p.y);
  }
  const pv = { c, t0, t1, beats: t1 - t0, bounds: b, line, clock: 0 };
  previews.set(key, pv);
  return pv;
}
// Where a looping preview is at: through the move, then a short pause holding the end.
const loopAt = pv => pv.t0 + Math.min(pv.beats, pv.clock % (pv.beats + 1.5));

const previewViews = new WeakMap();   // (each canvas's view, made the first time)
function drawPreview(cv, pv, t) {
  if (!previewViews.has(cv)) previewViews.set(cv, new FlatView(cv, { pad: { l: 0.55, r: 0.55, t: 0.55, b: 0.55 } }));
  previewViews.get(cv).draw(pv.c, t, { trailFrom: $('exTrail') && cv.id === 'exCanvas' && !$('exTrail').checked ? t : pv.t0, bounds: pv.bounds, hands: settings.hands });
}

