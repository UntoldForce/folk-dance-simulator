// The moves the figure and collision tests run, each from a suitable start. Used by tests/figures.js and
// tests/collisions.js.
const FIGS = [
  [8, 'Partner right shoulder round 1'], [8, 'Neighbor gypsy left shoulder'], [8, 'Neighbor arm right 1'], [8, 'Partner two-hand turn clockwise 1'],
  [4, 'Partner pass through by the right'], [4, 'Robins trade by right'], [4, 'Ones cross by right'], [4, 'Neighbor swat the flea'],
  [4, 'Partner California twirl'], [4, 'Neighbor star through'], [4, 'Partner roll away with a half sashay'], [4, 'Partner half sashay'],
  [8, 'Neighbor do-si-do 1 & 1/2'], [8, 'Partner seesaw'], [8, 'Mad robin clockwise around neighbor'], [4, 'Set to partner'],
  [4, 'Turn single right'], [4, 'Balance the wave'], [4, 'Balance the ring'], [8, 'Star right 1'], [8, 'Star left 3/4'], [8, 'Facing star clockwise 3 places, larks walk forward'], [8, 'Facing star counterclockwise 4 places, robins walk forward'],
  [4, 'Petronella turn'], [8, 'Partner poussette clockwise 1/2'], [6, 'Half poussette - robins pull partners back then left'], [8, 'Larks allemande left 1½ while the robins orbit clockwise ½'], [8, 'Robins allemande left 1½ while larks loop back over their right shoulders'], [8, 'Left diagonal robins chain'], [8, 'Right diagonal robins chain'], [4, 'Pull by right diagonal'], [8, 'Down the hall forward then backward'], [8, 'Up the hall forward then backward'], [8, 'Partners swing on robin\'s side'], [12, 'Larks start a hey - lefts in center, rights on ends - until partners meet the second time'], [4, 'Form an ocean wave & balance - larks by right hands and partners by left hands'], [8, 'Mad robin, larks in front'], [8, 'Mad robin, robins in front'], [4, 'Broken circle left 1/4'], [8, 'Single file promenade left 3 places'], [8, 'Single file promenade right 4 places'], [8, 'Whole set single file promenade left 2 places'], [8, 'Whole set single file promenade right 1 place'], [4, 'Star promenade 1/2'], [8, 'Weathervane 1/2'],
  [4, 'Partner courtesy turn'], [4, 'Partner turn as a couple'], [4, 'Neighbor gate counterclockwise 1/2'], [4, 'Partner butterfly whirl'],
  [8, 'Robins chain'], [8, 'Larks chain'], [8, 'Right and left through'], [8, 'Flutterwheel'], [8, 'Reverse flutterwheel'],
  [8, 'Square through 2'], [16, 'Square through 4'], [8, 'Robins give and take'], [8, 'Half hey, robins pass right to start'], [8, 'Half hey, robins pass left to start'], [8, 'Half hey, larks pass left to start'], [8, 'Half hey, larks pass right to start'], [16, 'Hey for four, robins pass left to start'],
  [16, 'Hey for four, larks pass left to start'], [8, 'Ones half figure eight'], [16, 'Ones figure eight'], [8, 'Slice left'], [4, 'Shift left'], [8, 'Zig left zag right'], [8, 'Zig right zag left'], [16, 'Zipper 2'],
  [2, 'Veer right'], [8, 'Ones lead down the center'], [8, 'Down the hall in a line of four'], [8, 'Up the hall in a line of four'], [8, 'In short lines, go forward and back'], [4, 'Short wavy lines'],
  [4, 'Ones cast off'], [4, 'Ones cast down'], [4, 'Neighbor box the gnat'], [4, 'Neighbor balance (RH)'], [8, 'As couples do-si-do'], [2, 'Face your partner'],
  // English country dance figures
  [8, 'Partner side right'], [8, 'Neighbor siding left'], [8, 'Partner sharp siding'], [8, 'Up a double and back'], [4, 'Fall back'],
  [2, 'Honour your partner'], [2, 'Clap'], [2, 'Robins adjust a little forward'], [2, 'Larks adjust a step to the left'], [2, 'Everyone adjust a step back'], [2, 'Ones adjust a little to the right'], [4, 'Neighbor hole in the wall cross'], [8, 'Partner turn by the right hand 1'],
  [4, 'Neighbor left hand turn 1/2'], [8, 'Partner Bentley allemande right'], [8, 'Neighbor back to back'],
  [8, 'Partner half draw poussette clockwise'], [16, 'Rights and lefts, 4 changes'], [8, 'First corners do-si-do'], [8, 'Half open ladies chain'], [8, 'First corners chevron, crossing by the right'], [16, 'Ones dolphin hey across the set'], [4, 'Turn single cloverleaf'], [4, 'Turn single up'], [8, 'Robins lead between and cast across'], [8, 'Ones long cast down'],
  [8, 'First lark crosses for a hey for three with the robins'], [16, 'Double figure eight, 2s cross up as 1s cast down'],
  // English moves added in December 2026 (from the English country dance manuals; docs/REVIEW.md).
  [8, 'Fall back and come forward'], [8, 'Neighbors lead out and back'], [8, 'Ones lead through and cast back'], [8, 'Ones lead down the middle and back'], [16, 'Partners waltz around'],
  [8, 'Ones half double figure eight'], [4, 'Set advancing'], [8, 'Basket swing'], [8, 'Rights and lefts, 2 changes'],
];
// English figures, run again in a proper set.
const ENGLISH = /(?<!'s )side|waltz|lead through|lead out|middle and back|come forward|changes|advancing|siding|double|fall back|honour|hole in the wall|hand turn|turn by|bentley|back to back|draw poussette|rights and lefts|corners|chevron|dolphin|cast|hey for three|turn single/i;
// Moves that need a particular lead-in: [formation, lead-in, beats, figure].
const LEADINS = [
  ['Duple Minor - Proper', '(8) Up a double and back', 8, 'Partners half promenade'],
  ['Triple Minor - Proper', '(4) Ones cast off', 16, 'Ones turn contra corners'],
  ['Duple Minor - Improper', '(8) Partner swing', 8, 'Partner promenade across the set'],
  ['Duple Minor - Becket CCW', '(8) Partner swing', 8, 'Partners promenade counterclockwise around the set one place to meet new neighbors'],
  ['Duple Minor - Becket CW', '(8) Partner swing', 8, 'Partners promenade clockwise around the set one place'],
  ['Duple Minor - Improper', '(8) Long lines forward & back', 8, 'Down the hall and thread the needle'],
  ['Duple Minor - Improper', '(8) Down the hall in a line of four', 4, 'Dixie twirl'],
  ['Duple Minor - Improper', '(8) Down the hall in a line of four', 2, 'Turn alone'],
  ['Duple Minor - Improper', '(4) Form a wave of four (NR, WL)', 4, 'Balance the wave'],
  ['Duple Minor - Improper', '(4) Circle left 2 places', 4, 'Return'],
  ['Duple Minor - Improper', '(4) Form a wave of four (NR, WL)', 6, 'Trade the wave'],
  ['Duple Minor - Improper', '(4) Form a wave of four (NR, WL)', 4, 'Slide right'],
  ['Duple Minor - Improper', '(4) Form a wave of four (NR, WL)', 4, 'Walk forward on right diagonal'],
  ['Duple Minor - Improper', '(4) Form a wave of four (NR, WL)', 8, 'Spin the top'],
  ['Duple Minor - Improper', '(4) Form a wave of four (NR, WL)', 8, 'Swing through'],
  ['Duple Minor - Improper', '(8) Neighbor swing', 4, 'Box circulate, robins cross'],
  ['Duple Minor - Becket CW', '(2) Robins walk forward; form long wave in center', 4, 'Larks shift left'],
  ['Duple Minor - Becket CW', '(2) Robins walk forward; form long wave in center', 4, 'Robins balance the wave || Larks shift left'],
  ['Duple Minor - Improper', '(8) Neighbor swing', 4, 'Box circulate, larks cross'],
  ['Duple Minor - Improper', '(8) In long lines, go forward and back', 4, 'Twos arch, ones dive'],
  ['Duple Minor - Improper', '(8) In long lines, go forward and back', 4, 'Cross trails'],
  ['Duple Minor - Improper', '(8) In long lines, go forward and back', 8, 'Mirror mad robin, twos first'],
  ['Duple Minor - Improper', '(4) Balance the ring', 4, 'Petronella and halfway more'],
  ['Circle Mixer', '(8) Partner do-si-do', 8, 'Sashay in and out'],
  // Chorus Jig's moves (The Caller's Box): down and up the outside, the ones alone turning, leading back up, casting
  // off from the middle, contra corners reaching into the next hands-four, and a gate after leading up.
  ['Duple Minor - Proper', '(2) Long lines forward & back', 8, 'Ones go down the outside'],
  ['Duple Minor - Proper', '(6) Ones go down the outside', 2, 'Ones turn alone'],
  ['Duple Minor - Proper', '(6) Ones go down the outside\n(2) Ones turn alone', 8, 'Ones go up the outside'],
  ['Duple Minor - Proper', '(6) Ones go down the outside\n(2) Ones turn alone', 8, 'Ones up the outsides and into the center for a line facing down'],
  ['Duple Minor - Proper', '(6) Ones lead down\n(2) Ones turn alone', 4, 'Ones lead up'],
  ['Duple Minor - Proper', '(6) Ones lead down\n(2) Ones turn alone\n(4) Ones lead up', 4, 'Ones cast off'],
  ['Duple Minor - Improper', '(6) Ones lead down\n(2) Ones turn alone\n(4) Ones lead up', 4, 'Ones cast off'],
  ['Duple Minor - Improper', '(6) Ones lead down\n(2) Ones turn alone\n(4) Ones lead up', 4, 'Ones cast off in cozy hold'],
  ['Duple Minor - Improper', '(6) Ones lead down\n(2) Ones turn alone\n(4) Ones lead up', 4, 'Ones cast off on their own'],
  ['Duple Minor - Improper', '(6) Ones lead down\n(2) Ones turn alone\n(4) Ones lead up', 8, 'Twos gate ones to face into the set'],
  ['Duple Minor - Proper', '(4) Ones cast off', 16, 'Ones turn contra corners'],
  ['Duple Minor - Improper', '(4) Form long waves (NR, robins face in)', 4, 'Circulate'],
  ['Duple Minor - Improper', '(4) Form long waves (NR, robins face in)', 4, 'Walk and dodge'],
  ['Duple Minor - Improper', '(4) Form long waves (NR, robins face in)', 8, 'Scoot back'],
  ['Duple Minor - Improper', '(8) Neighbor swing', 4, 'Pass the ocean'],
  ['Duple Minor - Improper', '(8) Neighbor swing', 4, 'Pass the sea'],
  ['Duple Minor - Improper', '(4) Long lines forward', 8, 'Circle left 3/4; form wave of four (NR, WL)'],
  ['Duple Minor - Improper', '(4) Long lines forward', 8, 'Neighbor do-si-do 1 & 1/4; form long waves (NR, women face in)'],
];
// Hey for three, in a three-couple set.
const TRIPLET = [[8, 'Hey for three on the sides, right shoulders to start'], [8, 'Half hey for three on the sides'], [16, 'Ones crossover mirror hey'],
  [8, 'Ones cast to the bottom'], [12, 'Six changes of a circular hey']];
// Square figures, in a square, after the heads go forward and back.
const SQUARE = [[16, 'Promenade home'], [8, 'Grand right and left'], [16, 'Grand right and left all the way'], [8, 'Heads pass through to the next square'],
  [8, 'Corner allemande left 1'], [8, 'Partner swing'], [8, 'Heads ladies chain'], [8, 'Sides right and left through'], [8, 'Circle left 1/2'],
  [8, 'Larks star right 1'], [8, 'Sides forward and back'],
  // Traditional western and southern square figures (December 2026; docs/REVIEW.md says where each is described).
  [16, 'Rip and snort'], [16, 'Couple 3 rip and snort'], [32, 'Grand square'], [16, 'Half grand square'], [16, 'Sides face, grand square'], [8, 'Weave the ring'], [8, 'Four ladies chain'], [10, 'Four ladies chain 3/4'],
  [4, 'Heads lead to the right'], [4, 'Sides lead to the right'], [12, 'Couple one split the ring'], [12, 'Heads split the ring'], [8, 'Heads promenade halfway around the outside'], [16, 'Heads promenade all the way around the outside'],
  [8, 'Basket swing'], [8, 'Heads opposite do-si-do'], [8, 'Heads square through 4'], [8, 'Heads star right 1']];
// Figures for a couple out visiting another, in a square, after the heads lead to the right.
const VISITING = [[8, 'Heads take a little peek'], [8, 'Heads around that couple'], [8, 'Heads through that couple'], [8, 'Heads dive for the oyster'], [16, 'Heads birdie in the cage'], [16, 'Heads chase the rabbit'], [16, 'Heads lady round the lady'],
  [8, 'Circle four'], [8, 'Star right'], [4, 'Heads on to the next'], [4, 'Heads go home']];
module.exports = { FIGS, ENGLISH, LEADINS, TRIPLET, SQUARE, VISITING };
