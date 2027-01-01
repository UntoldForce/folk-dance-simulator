# Figure notes for the engine

Our own working notes on how each figure moves, written for building the simulator.
The authoritative definitions are in the glossary of [The Caller's Box](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm)
(by Chris Page and Michael Dyck); each figure links to its entry there. These notes paraphrase
and add what the engine needs (paths, turn direction, where people end). They are not a copy of the glossary.

Status: **built** = animated in the simulator; **planned** = not animated yet (dancers stand still during it).

Figures marked built were animated from the descriptions here and in The Caller's Box glossary. These are
approximations Ryan should check by eye: hey for four (start positions other than diagonal starters), robins/larks
chain, right and left through, flutterwheel, star promenade and weathervane, give and take, figure eight, slice,
shift, veer, lead down, down and up the hall, cast off, petronella, poussette, California twirl, star through,
roll away, balance the wave (forward and back only), cross (treated as a pass through), turn as a couple and
butterfly whirl (a couple turn until they face into the set, usually half a turn), and the square figures (promenade, grand right and left, forward and back,
pass through to the next square) and the English figures (siding, sharp siding, up a double, fall back, honour,
hole in the wall cross, hand turn, Bentley allemande, half draw poussette, hey for three). Every move in the pool is now animated. The full review against The Caller's Box glossary and the English
tutorial is in [REVIEW.md](REVIEW.md). Built from or checked against the tutorial's animated GIFs (Ryan supplied them; identified by matching
each GIF's size to the tutorial page's image list): dolphin hey, double figure eight, half draw poussette, half open
ladies chain, chevron, mad robin, cast down and long cast, cast across, crossover mirror hey, hey for three on the side,
Bentley allemande, hole in the wall cross (first corners), siding (meeting level, shoulder to shoulder), the English
gate (neighbours on each side, a full circle, mirror images, the gated couple walking forward) and the hey for four
across starting in the middle (the ends loop out while the middle pair pass first), sharp siding (two narrow lanes),
turn single (a small circle off to one side; cloverleaf: everyone turns away from the middle), and up a double
(hands across the set, then acknowledging partners).

The tutorial's animations appear to be drawn mirror-image (its "turn single left" turns clockwise in the GIF), so
directions follow the tutorial's text and shapes follow the animations.

**Neighbour in a proper set** (Ryan's call): English dances are almost always proper, and there your neighbour is the
dancer beside you on your side (the same role). In improper and other formations it stays the contra meaning, the
opposite role in the other couple.

English figures follow [English Country Dance Basics, a Tutorial](https://upadouble.info/ecdTutorial.php) by
George W. Williams V (CC BY 4.0). Some English names are read as the matching contra figure: back to back is a
do-si-do, arming is an arm turn, rights and lefts (a circular hey for four) is a square through by changes, foot it is
a set, and kiss or salute is an honour. "Allemande" alone keeps its contra meaning; the English one is the Bentley
allemande. 

Typical beats come from the [ContraLab](https://contralab.org/) Contra Timing Chart where it lists the figure
(Ryan supplied the chart). Pull by isn't in the chart; per Contrafusion it typically takes 4 beats, or 2 when done rapidly as a single change. Balance the ring, balance the wave (4 each), give and take (8) and a zig zag (8) are set by hand (December 2026). The simulator notes any figure given fewer beats than the chart, and any 8- or 16-beat
figure that doesn't start on a phrase boundary (8-beat calls start an 8-beat phrase; 16-beat calls start A1, A2, B1 or B2).

### How long moves take
A move that can go different distances takes time in proportion (Ryan: "if the standard movement takes 8 beats to go
one full revolution, then a half revolution should take 4"). Each figure's file says the beats for once round, or for
the whole of it (`beats: { onceRound: … }`, gathered in `PACE`); `beatsFor` multiplies by how far the move goes. The checks, the ratings, the card reader and the editor
all use it.

The chart gives one number for each move and mostly doesn't say how far, so it was read with 376 shared dances. An
allemande that gets 8 beats is nearly always 1½ (170 of the 173 that go 1½ have 8), and ¾ usually gets 4 (34 of 40). A circle with 8 is
once round; half a circle gets 4 (19 of 21).

| Move | Once round (or the whole) | ¼ | ½ | ¾ | 1 | 1½ |
|---|---|---|---|---|---|---|
| Allemande | 5⅓ beats (chart: 8, for 1½) | 1⅓ | 2⅔ | 4 | 5⅓ | 8 |
| Circle, star, facing star, single file, star promenade, gate, do-si-do as couples | 8 (chart; the last three from the other moves like them) | 2 | 4 | 6 | 8 | 12 |
| Do-si-do, seesaw, shoulder round, mad robin, arm, hand and two-hand turns | 6 (the chart's 8 leaves a little to spare; Cary Ravitz has 1½ in 8 as rushed) | 1½ | 3 | 4½ | 6 | 9 |
| Hey for four, figure eight, grand right and left | 16 | | 8 | 12 | 16 | |
| Poussette, orbit | 12 (half in 6–8, Cary Ravitz) | | 6 | | 12 | |
| Hey for three | 8 (English; contra dances often give it 12–16) | | 4 | | 8 | |
| Square through | 2 a hand | | | | | |

The **usual** beats (`usualBeats`, what the editor sets) round these up to even beats, or down to the end of an 8-beat
phrase: an allemande ½ is 4, once 6, 1½ 8; a do-si-do is 8, once or 1½. A card with no counts follows what
choreographers most often write (`beatsOnCard`): a circle or a star ¾ and an allemande once get 8.

A move with less than nine tenths of what it needs gets the "expect it to feel quick" note. Long lines forward only is
4 beats; followed by a roll away or a give and take, the lines come back during that move.

## Conventions

- **Up** is toward the band. **Ones** progress down the set, **twos** up.
- **Clockwise** seen from above is the direction of circle left, allemande right, right shoulder round and swing.
  Counter-clockwise is circle right, allemande left, left shoulder round.
- **After a swing** (Ryan, December 2026) the lark is on the left and the robin on the right, both facing across into the set, unless the line says otherwise ("…, end facing down"). At most a slight turn toward the next figure (under 45°, as into a ring); the next figure turns them from there (a chain's lark doesn't pre-face the wall).
- **Improper:** from proper (all larks on one side), the ones cross over. **Becket:** start beside your partner on the side.
- **Neighbor** with one person means the opposite-role neighbor unless "same-role" is said.
  **Shadow:** someone in your hands-four, not your partner, who takes your partner's role there.
- **Allemande amounts** count from when the two are first close. In the center of the set they are in halves:
  a half means someone crosses the set.
- **Ending a figure:** dancers finish each figure already facing the way the next figure needs (Ryan's rule),
  turning over the last part of the figure (up to 1½ beats). Anyone who stands still in the next figure finishes facing
  into the set instead (e.g. in "111" the robins end the partner pull by facing in while the larks pull by).
- **Hey amounts:** ¼ = two passes; ½ = three or four passes (everyone crosses); full = seven or eight passes.
- **Hands** (Nicole, December 2026): each dancer has one right hand and one left, and each does one job at a time; a hand
  lets go of one hold before it takes the next. No hands in a do-si-do, shoulder round, pass through, hey (unless it
  says hands), mad robin, cross trails or figure eight. The swing hold: the lark's right hand on the robin's back, the
  lark's left hand holding the robin's right, the robin's left hand on the lark's right shoulder. `moveChecks` checks
  all this, and that moves are danced with the people they name, without running or spinning (DESIGN.md).
- **Flow between moves** (Ryan, December 2026): each figure here is planned on its own, from rest to rest. What's
  drawn flows from one into the next (carrying the pace through, starting the next as the last finishes), except that
  balances keep their snap and box the gnat, petronellas and twirls their beats (DESIGN.md, "Smoother movement, step 2").
- **Neighbor numbers:** your 1st neighbor is the one you dance with now; your 2nd is the next one along the way you
  progress. A card that numbers its neighbors counts from the top of the time through.

### How dances are written (The Caller's Box layout)

| Mark | Meaning |
|---|---|
| `(8)` | Beats for the figure |
| `;` | Then (one figure after another) |
| `,` or `\|\|` | At the same time (two figures at once) |
| `[...]` | Who does it |
| `R` / `L` | Right / left (hand or shoulder), e.g. `(NR)` = neighbor, right |
| `~` | Partial pass, ending shoulder to shoulder |
| `&`, `/` | Numbers: `1 & 1/2` |

Two figures at the same time: the simulator reads `||` (and "while", when each side reads as a figure on its own:
"Robins allemande right while larks shift left"). The line is one figure in the dance, the first, with the others it
goes `with`; each is planned from where everyone stands, and each dancer dances the one that names them (larks,
robins, ones, twos), or, if it names nobody in particular, the one that moves them. The commas The Caller's Box also
uses for "at the same time" are still read as "and then". Glossary links pasted from The Caller's Box
(`[Women](https://…#women)`) are dropped down to their words, and "N2" (the second neighbor met) is read as where
neighbors change.

## Categories in the editor

Moves are grouped by what they do to the dancers' positions. Each category has a color and an icon in the editor.

| # | Category | What it does |
|---|---|---|
| 1 | Turn with one person | Two dancers connect and revolve around each other; where they end depends on the amount |
| 2 | Trade places | Two dancers swap spots |
| 3 | Go out and come back | Dancers move but end where they started |
| 4 | Hands-four rotations | All four turn together as a unit, by an amount |
| 5 | Couple turns | Two dancers side by side turn as a pair to face a new direction |
| 6 | Two-couple exchanges | Couples swap sides of the set through a structured pattern |
| 7 | Weaves | Dancers thread past each other along a figure-eight path |
| 8 | Travel and progress | Couples move along the set or to new neighbors |

Each figure's category is the `family` in its file (`src/figures/`), and the order of the list is `POOL` in `src/app/move-list/list.js`. Moves that aren't animated yet can still be
placed in a dance; dancers stand still during them and the checks show a caution.

## Figures

| Figure | Who | Typical beats | How it moves | Ends | Status |
|---|---|---|---|---|---|
| [Long lines forward and back](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#long-lines-go-forward-and-back) | Everyone, hands joined along each side (the whole line, across hands-fours; couples just starting to wait at the ends too, before they step out of the way). In a Sicilian circle, hands joined all the way round the inner ring and round the outer ring | 8 (forward and back) | Marching, crisp at the start and the end: three small steps toward the center and together on beat 4, three back and together on 8. Partners come close enough to clap or bump (about 0.4 m apart, center to center); this is intended, and collision checks must not flag it (Never past the middle: lines that start close in step only as far as leaves a body's width between them.) The dancers at the ends of the lines high five the one they meet, with the free outside hand (drawing only). | Where they started | built |
| Short lines ("in short lines, go forward and back") | Hands-four, a line of four across the set | 8 (4 just to form) | The hands-four takes hands in a line across the set, facing up or down the hall (as the call says, else the way they mostly face, else down); forward a few steps and back Four facing four: the short lines are the lines they stand in, so they go toward each other as long lines do, and high five at the ends. | Where the line formed | built |
| Short wavy lines | Hands-four, a wave of four across the set | 4 | From a line of four: everyone keeps their place and every other dancer turns to face the other way, hands joined (a wave of four). With who's in the middle named ("robins by left") it forms that wave instead. "In short wavy lines, balance" balances it | A wave of four | built |
| [Balance](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#balance) | Pair (or ring, wave, line) | 4 | Footwork in place, usually toward and away from someone. `(RH)` = right hands joined; before a swing, both hands unless it names one. Before a swing or a box the gnat: in to swing distance by beat 2, out a foot further by beat 4, then pull in | Where they started (before a swing or a box the gnat, already coming in) | built (pairs) |
| [Allemande](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#allemande) | Pair | 8 | Face each other as you meet, then hands joined palm to palm, fingers up, just below the shoulder, and turn close together (about 0.6 m apart, near swing distance): right = clockwise, left = counter-clockwise (Two pairs allemanding at once in one hands-four keep their turning circles clear of each other.) | Depends on amount; 1½ trades places | built |
| [Pull by](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#pull-by) | Pair | 4 (2 when done rapidly) | Take the named hand and pass by that shoulder, keep going | On the far side, facing on | built |
| [Box the gnat](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#box-the-gnat) | Pair facing, right hands | 4 | Ryan's beat-by-beat: beat 1 both pull in close; beat 2 push back out a little; beats 3–4 circle around each other to trade places while the lark turns right and the robin turns left under the arch | Traded, facing, at arm's length; lark lets go at the end of beat 4 | built |
| [Swing](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#swing) | Pair | 4–8 or longer; balance and swing is usually 4 + 12 (or a double balance 8 + 8) | Ballroom hold (the lark's left and robin's right hands joined out to the side, the lark's right hand on the robin's left shoulder blade, the robin's left hand on the lark's right shoulder), clockwise around each other (walk or buzz step) (Two couples swinging at once keep their swings a body's width apart: if both change sides, each curves round the other, passing by the left.) | Lark left, robin right, facing across into the set unless told otherwise | built |
| [Circle left / right](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#circle-left-right) | Hands-four | 8 | Hands in a ring, everyone facing the center; the ring draws in so neighbors are about 0.9 m apart (about 1.3 m across); left = clockwise, right = counter-clockwise, by the amount | Facing as the next figure needs | built |
| [Swat the flea](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#swat-the-flea) | Pair facing, left hands | 4 | Mirror image of box the gnat | Traded, facing | built |
| [California twirl](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#california-twirl) | Pair side by side, lark's right with robin's left | 4 | Raise hands, trade places, robin under the arch | Traded, facing the opposite way | built |
| [Do-si-do](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#do-si-do) | Pair | 8 | Walk forward passing right shoulders, step right, back up to place; no turning of the body | Where they started | built |
| [Seesaw](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#seesaw) | Pair | 8 | Do-si-do by the left shoulder | Where they started | built |
| [Shoulder round](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#shoulder-round) (formerly "gypsy") | Pair | 8 | Like an allemande without touching, looking at each other; right shoulder = clockwise. "Gypsy" in older dances is read and shown as shoulder round | Depends on amount | built |
| [Star](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#star) | Hands-four | 8 to go once around | Named hand in the center (wrist grip, or [hands-across](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#hands-across-star)), walk forward around | By the amount | built |
| Facing star (Ryan) | Hands-four | 8 for 3 places | A star in two pairs (neighbors or partners) facing each other: one role walks forward round it, the other backs up facing them. Turning clockwise, those walking forward put their right hands in the middle and those backing up their left; each pair holds their free hands. Pairs stand 60 degrees apart round the ring, looking straight at each other. Options: who walks forward (larks or robins), which way (clockwise or counter-clockwise); read from "robins … backing up", "CW", or a hand in the middle | By the amount (places) | built |
| [Ladies (robins) chain](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#ladies-chain) | Robins, with a lark each | 8 across; 16 over and back | Robins pull by right across, veer right, then [courtesy turn](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#courtesy-turn) with the lark on the other side. The lark faces the robin coming toward him, takes her left hand and turns with her (to his left) until they stand side by side, then courtesy turns (Nicole, December 2026). It flows (Ryan, December 2026): the robin doesn't stop at beat 4. Out of the pull-by she curves on toward her lark and comes in close beside him, already turning, a little short of facing out of the set. The turn carries her on round (a bit more than half a circle), slowing to a stop as they face in. The lark steps over into the place his own robin left, in two quick steps on beats 3 and 4, and is already backing round when they meet; the two circle the point midway between them, equally far and equally fast (Nicole, December 2026), and open out to their places as they finish. Her way across is a minimum-jerk path (the smoothest way through the pass in the middle and into the turn, the kind people's movements follow), so there's no jolt where crossing becomes turning. She walks at a steady pace nearly all the way and eases into the next move, with no rush at the end (Nicole, December 2026) | Robins have crossed | built |
| [Courtesy turn](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#courtesy-turn) | Couple side by side | 4 | Counter-clockwise around a point between them: lark backs up, robin walks forward | Usually half way round | built |
| [Gents (larks) chain](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#gents-chain) | Larks | 8 | Mirror of the ladies chain: larks pull by left, clockwise courtesy turn | Larks have crossed | built |
| [Right and left through](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#right-and-left-through) | Two couples facing | 8 across; 16 over and back | Pass through (or pull by right), then courtesy turn with the one you travel with | Couples traded sides | built |
| [Pass through](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#pass-through) | Pairs facing | 4 | Walk forward passing the named shoulder, no hands | Past, facing on | built |
| [Hey](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#hey) | Four | 16 full; hey for three 12–16 | Figure-eight weave with an extra loop; centers pass one shoulder, then everyone the other shoulder on the sides; ends loop. A skinny path: everyone passes close, shoulder to shoulder (about 0.5 m, middle to middle), inside the two lines | Half: everyone crossed; full: home | built |
| Single file promenade (Ryan) | Hands-four | 8 | No hands: walk around the hands-four's ring one behind the next, facing the way you go, to the left (clockwise, as in circle left) or the right, the named places ("single file promenade three places", "circle left 3 places single file") | The named places around | built |
| Single file around the whole set (Ryan) | Everyone in the set, couples at the ends too | 8 | One behind the next along your side of the set, round the corner at the end, and on down the other side; left is clockwise. A place is one couple's spot along a side, and going round an end counts as one place | The named places along the loop, on a spot in the line | built |
| The oval, two ways round (Zombie Walk) | Everyone in the set | 8 | "With robins in the center, single file promenade the oval (larks clockwise, robins counterclockwise)": the role in the center walks a narrow oval down the middle, the other one round the outside, each its own way; everyone walks at an even pace, so a place is an equal share of the way round | The named places (4 if not said), each on their own oval | built |
| Marching (March of the Coffee Zombies) | Hands-four | 8 | "March 3 places counterclockwise" is a single file promenade, hands free | The named places around | built |
| Return (Zombie Walk) | Everyone | 8 | Turn around and go back the way you came in the move before, to where it began; turn back at the end to face as you did then | Where the move before began | built |
| Hey until someone meets ("… until partners meet the second time") | Four | As given | The whole hey is planned and danced up to that meeting, over the beats given; passing on an end loop counts once (the pair come close, curl round, and come close again) | Where they meet: partners meet the second time back on the side where the lark began | built |
| Hey for four, by the other shoulder | Four | As the hey | From a robin's place on her lark's right the robins naturally pass right shoulders, and the larks left. Told the other shoulder, everyone weaves the mirror image of the usual path: the starters go straight in to pass by the shoulder named while the others step round behind them; at the end the last two pass, then curl round each other into their usual places. A line that names no shoulder is danced the natural way |
| Hey with a ricochet (Ryan) | Four | As the hey | Where the named pair would pass in the middle, they meet at arm's length and press palms, fingers up, like a high ten: they press in for a beat, push away on the next (in a half hey, in on 6, away on 7, in place on 8), turning about 45 degrees while connected, and back away, then carry on along each other's path. In from the top of the set means out to the bottom. They pass the other role by one shoulder on the way in, and come back past them on the other side. "Larks start a half hey - lefts in center, rights on ends" is the larks passing left shoulders in the middle first; "partners start … rights on ends" passes partners on the ends first | "Larks ricochet" in a full hey is once, the last time they meet; "first time", "second time" and "both times" say otherwise. Half: the ricocheting pair back home, the others crossed; full with one, the last time they meet: the pair on the other side, the others on their own; full with two: everyone home | built |
| [Mad robin](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#mad-robin) | Pair beside each other, facing someone across | 8 | Sideways do-si-do around the person beside you, keeping eye contact across. A "mirror mad robin" goes opposite ways on the two sides, so one couple passes through the middle together ("twos beak to beak"), then the other; the ones first if it isn't said | Where they started | built |
| [Petronella turn](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#petronella-turn) | Hands-four in a ring | 4, with a clap-clap on beats 3½–4 | Drop hands, move one place to the right, spinning clockwise ("petronella to the left": one place to the left, spinning counter-clockwise). "And halfway more": a place and a half, still facing in at the end | One place to the right (or left) | built |
| [Roll away (half sashay)](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#roll-away) | Pair side by side | 4 | One sidesteps; the other rolls in front of them a full turn without turning their back ("… to a new lark": the roller stays, and the one rolled goes on past to the far side, where a new partner-for-now comes to the roller's side) | Traded, facing the same way (or the rolled one place beyond) | built |
| [Slice](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#slice) | Couples on the side | 8 | As couples, four steps forward on the named diagonal, then back four facing straight across | One place along | built |
| [Give and take](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#give-and-take) | Two couples facing | 8 (4 where the lines went forward just before, or after balancing the ring) | Two steps in, take two hands with the person across; the named one pulls them back to their side | Usually into a swing | built |
| [Gate](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#gate) | Pair side by side, near hands | 4–8 | Pivot around the middle of the joined hands: one walks forward, the other backs up ("twos gate ones": the ones walk forward), until facing as the call says, usually into the set (Ryan) | Facing as called; facing up or down, the hands-four is a line of four across the set | built |
| [Star promenade](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#star-promenade) / [butterfly whirl](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#butterfly-whirl) | Two couples | 4 + 4 | Centers hold hands in the middle (larks' left unless the card says robins, right, or "(WR)"), partners close side by side with near arms round each other's backs, all walk forward around (right hands clockwise, left counter-clockwise); partners unless the card or the move before says neighbors. Then couples spin as a unit, staying close, until they face into the set, lark on the left, opening out to their places at the end (a slide in brackets, "butterfly whirl (shift left to next couple)", is danced at the same time) | Usually across the set | built |
| [Line of four down / up the hall](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#line-of-four-go-down-up-the-hall) | Hands-four in a line | 8 + 8 | Walk down the hall in a line, turn (alone or as couples), come back | Back in the set | built |
| [Turn alone](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#turn-alone) | Individuals | 1–2 | Face the other way; direction depends on the figures around it | Same place, turned 180° ("ones turn alone": only the ones) | built |
| Orbit (ContraDB's allemande orbit) | The pair not turning | 4–8 | Walk forward round the outside of the group, the named way (clockwise or counter-clockwise), half way unless said, while the others allemande | Across from where they started (half) | built |
| Zig zag (zig left, zag right; weave the line; veer left, then right) | Everyone in the four | 8 (a zig is 4, a zag is 4) | The two couples trade places along the set (a progression): each dancer faces the way they go, veers left past the one on their own side (right shoulders; "zig right" passes left), veers right back into their lane, and faces in again | A place along the set, same side | built |
| Zipper (Beneficial Tradition) | Everyone | 8 each time | Pull by the one across the set by the left, face back in, then pull by the one of your own role on the right diagonal by the right; each time through progresses once ("Zipper 2": four pull-bys, a double progression). Written as "(16) Zipper 2" or "* Zipper 2:" with its pull-bys below | Two places on (Zipper 2) | built (in the middle of the set; ends not yet) |
| [Contra corners](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#contra-corners) | Ones (actives), or the two men or two women of each hands-four | 16 | Allemandes: across right ⅝, first corner left 1, across right ¾, second corner left 1, danced as one even walk without stopping. First corner = across and one place to your right (facing across) | Unusual position; usually into a center swing | built (in a duple minor, as in Chorus Jig, one corner is in the next hands-four: the whole line is planned at once) |
| [Down / up the outside](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#down-outside) | Ones (actives) | 8 | Turn out, away from each other, and walk down the outside of your own line, behind the others, two places; "up the outside" comes back up the same lane into place ("... and into the center for a line facing down": back up past the others and in between them, a line of four across the middle of the hands-four). The others stand | Two places down, or home | built |
| [Lead down / up](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#lead-down-up) | Ones (actives) | 4–8 | Into the middle, inside hands joined, each on their own side, and down the hall; "lead up" comes back the same distance ("ones down the center" reads the same). Just before a gate, only as far as the others, a line of four facing up | Down the hall, or home | built |
| Hand cast (a gate after leading up) | Twos gate the ones | 8 | From a line of four facing up (ones in the middle), each one and the two beside them pivot round their joined hands, the one walking forward, three quarters, until facing into the set; they open out a place apart (The Caller's Box: Jefferson's Remorse calls this cast a gate) | Ones a place below the twos | built |
| [Promenade](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#promenade) | Couples in a square | 8 from across the square | Side by side, lark on the inside, walk counter-clockwise around the square; wheel a quarter turn into it and back out to face in | Home (the lark's place) or by the amount | built |
| [Grand right and left](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#grand-right-and-left) | Everyone in a square | 8 half, 16 all the way | Pull by partner right, next left, and so on; larks counter-clockwise, robins clockwise, weaving inside and outside | Half: meet partner on the far side; all the way: home | built |
| Forward and back | Heads, sides or everyone | 8 | Four steps into the middle and four back | Where they started | built |
| Pass through to the next square | Heads or sides in a grid square | 8 | Walk forward through the middle, passing right shoulders, into the same place in the next square | Next square, or (no square beyond) the opposite place after a courtesy turn | built |
| Siding (English) | Pair | 8 | Walk toward each other and a little to your left so right shoulders come side by side (left siding: mirror), then fall back, facing each other | Home | built |
| Sharp siding (English) | Pair | 8 | Cross to each other's places passing left shoulders while turning to keep facing, then back along the same track | Home | built |
| Up a double and back (English) | Everyone | 8 | Face up the hall (or down), four steps forward, four back | Home | built |
| Fall back (English) | Everyone | 4 | Facing the middle, walk backward away from it | Further out | built |
| Honour (English) | Pair | 2 | Bow or curtsey to each other (a small dip toward them) | Home | built |
| Adjust | Everyone, larks, robins, ones, or twos | 2 | A little (0.2 m), a step (0.4 m), or two steps forward, back, left, or right, from where each dancer faces; they keep facing that way, and everyone else stays put. Written "Robins adjust a little forward", "Everyone adjust a step to the left" | A little way off | built |
| Hole in the wall cross (English) | Pair, usually corners | 4 | Approach, sidle around each other face to face (right shoulders), back away | Traded | built |
| Hand turn (English) | Pair | 4 half, 8 full | A one-hand turn at arm's length (finger clasp) | By the amount | built |
| Bentley allemande (English) | Lark and robin | 8 | The robin steps forward and turns in place with the named hand raised; the lark walks once around her by that shoulder | Home | built |
| Couples do-si-do ("as couples do si do") | Two couples | 8 | Partners side by side, inside hands joined, do-si-do around the other couple together: forward passing right shoulders, back to back, backing home; facing the same way throughout (Nicole, December 2026) | Home | built |
| Half draw poussette (English) | Two couples | 8 | A half poussette in which each couple also turns half round, so they end on each other's side | Progressed, sides traded | built |
| Hey for three | Three on each side (a hands-six or a three-couple set) | 8 (English), 12–16 (contra) | Figure eight along each side, top dancer starting toward the middle; half swaps the ends | Home (full), ends swapped (half) | built |
| Double figure eight (English) | Both couples | 16 | Everyone on the figure-eight track around both couples, out of step: by default the twos cross up through the middle while the ones cast down around the outside (the same track backwards); "1s cross" swaps them | Home | built |
| Half open ladies chain (English) | Robins, with the larks | 8 | Robins pull by right in the middle and go on to the far lark's place; each lark loops along his side (outside first), and halfway round takes the arriving robin's left hand to turn her half | Larks home; robins diagonally across | built |
| Chevron (English) | Two couples, proper | 8 | One pair of corners (first by default) cross diagonally by the named shoulder; the other pair cast round the outside of their own side into the crossers' places while the crossers back straight across into theirs | Progressed, still proper | built |
| Dolphin hey, dolphin reel (English; in Scottish dancing the [alternating tandem reel of three](https://www.scottish-country-dancing-dictionary.com/alternating-tandem-reel-of-three.html)) | Active couple as one unit, with the other couple | 16 | A hey for three across the set in which one of the three is a couple, one right behind the other (about half a metre). At each end the one in front goes wide while the one behind cuts inside and takes the lead. Whoever's nearer the first end leads off; they go to the other robin's end first unless the card says they pass the lark | Everyone home (full); the ends traded (half); the pair where they came in from | built |
| Cast across (English) | Leaders (robins by default) | 8 | Holding inside hands, lead across between the two opposite, part, and cast back round the outside of them | Home | built |
| Cast off, after leading up the center | Active couple | 4 | From a line of four facing up (the ones in the middle), each one turns with the two beside them, the one walking forward and the two backing up, until they face in. Near hands (the ones' palms down on the twos'), a cozy hold, or on their own | One place down | built |
| Long cast (English) | Active couple | 8 | Come into the middle to touch hands, then turn out and cast down one place; in a proper set the others lead up through the middle holding hands (also in a short cast) | One place down | built |
| Hey for three on the side (English) | One crosser (first lark by default) and the two opposite | 8 | The crosser goes between the two on the other side, passing the lower one by the right, and the three weave a figure eight along that side; the crosser loops back home | Home | built |
| Crossover mirror hey (English) | Three-couple set | 16 | The first couple cross over, then each side heys for three, the two heys mirror images | First couple crossed; others home | built |
| [Dixie twirl](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#dixie-twirl) | Line of four | 4 | As couples, a California twirl: the centers arch, the right-hand couple goes under, the left-hand couple walks forward round them | Line reversed, facing the other way | built |
| [Promenade across the set](https://www.ibiblio.org/contradance/thecallersbox/Glossary.htm#promenade-across-the-set) | Couples | 8 | Side by side in promenade hold, shoulder to shoulder (nobody passes between them), straight across the set, the two couples passing by the left and bending clear of each other and of the next hands-four; then courtesy turn ("on the left/right diagonal": also one place along, toward that side as they face across). Neighbors facing across meet in the middle and turn half way round as a couple | Across from where they started (or one place along), facing in | built |
| Promenade around the set (ContraDB: "partners promenade counterclockwise around set one place to meet new neighbors") | Couples | 8 | Becket: half a place along their own side (right side up, left side down, counter-clockwise unless said), leaning into the walk in promenade hold and straightening up again; they turn to face new neighbors on the diagonal. Otherwise a quarter round the hands-four. Couples waiting at the ends cross over while waiting and promenade back in | On the diagonal with new neighbors, robins level (a Becket progression) | built |
| Down the hall and thread the needle | Line of four | 8 | Down the hall (half the time), then the center two raise their joined hands in an arch and turn toward each other to face up, while the ends walk forward, curl in and come up under the arch (one just after the other) and back out to place | Same places in the line, facing up the hall | built |
| Down the hall and bend into a ring | Line of four | 8 | Down the hall in a line of four, then the line bends round: the ends come forward and the centers back up, until the four stand in a ring facing in | A ring at the bottom, ready to balance it or circle | built |
| Form a wave of four / long waves | Hands-four | 4 (or the end of any figure: "...; form wave of four (NR,WL)") | Short wave: a line across the set, alternate dancers facing up and down, hands joined; (NR,WL) = ends hold right hands with neighbors, robins left hands in the center; (NR, PL) = an alternating wave, lark, robin, lark, robin, neighbours on the ends and partners in the center. Long waves: each side alternately facing in and out, e.g. (NR, women face in) | In the wave | built |
| Pass the ocean / pass the sea | Couples on the sides | 4 | Pass through across; the right-hand dancers (left for the sea) hook in the middle as centers, the others go on across and take hands with the one they stood beside | Right-handed (left-handed) wave of four | built |
| Balance the wave | A wave | 4 | Hands joined in the wave, balance forward and back | Same wave | built |
| Trade the wave | Wave of four | 6 | Those facing the same way trade, curving round toward each other, passing right shoulders | Ends and centers swapped, facing the other way, other hand | built |
| Slide right / left | A wave | 4 | Let go, sidestep to your right (left) in front of the dancer there into their place | Same facing | built |
| Walk forward on the right / left diagonal | Wave of four across the set | 4 | Let go and walk forward and a little to that side, passing the dancer beside you: half a hands-four along the set and one place across (Gaye's Groove) | A new wave with the dancers coming the other way ("with N2"); same facing | built |
| Spin the top | Wave of four | 8 | Ends and adjacent centers turn ½; new centers turn ¾ while the ends walk a quarter round | Wave turned a quarter | built (squares up at the end: everyone faces straight across the new wave, all four holding hands) |
| Circulate | Long waves | 4 | Facing in: walk across. Facing out: loop into the place beside you | Long waves again | built |
| Walk and dodge | Long waves | 4 | Facing in: walk across. Facing out: sidestep into the place beside you | All facing out | built |
| Scoot back | Long waves | 6–8 | Facing out: loop into the place beside you. Facing in: walk to the middle, allemande right ½, walk on out to the far side | Long waves again | built |
| Swing through | Wave of four | 8 | Ends and the centers beside them turn half by the hand they hold, then the new centers half by the other | Wave of four | built |
| Box circulate | Hands-four, facing across | 4 (after a 4-beat balance) | The named role (robins unless said) crosses straight over, passing right shoulders, and turns to face in (from long waves they stay facing out, so it is long waves again); the others loop right round the outside into the place the crosser on their side left | Hands-four, facing across | built |
| Arch and dive | Two couples facing | 4 | Couples trade places; the archers (twos unless said) spread a little and pass over, the divers draw in and pass under | Couples facing away | built |
| Cross trails | Hands-four | 4 | Pass the one across by the right shoulder, then the one along the set by the left; end diagonally across | Hands-four, facing in | built |
| Long wave in the middle | Contra lines | 4 | The larks, robins or everyone step into one line down the center of the set, neighbors in the line facing opposite walls, hands joined all along it (Ryan); others in the middle back out to their side and face in | A long wave down the center | built |
| Rip and snort | Square (or a ring of four) | 16 (8 for four) | Hands joined all round; the named couple (one, unless said) lead under the opposite couple's arch, let go of each other, and go lark left, robin right round the outside, each drawing a line of three | Home, in a ring | built |
| Grand square | Square | 32 (half: 16) | The edges of a quarter of the square, four beats a side; heads forward first, then all in reverse | Home | built |
| Four ladies chain | Square | 8 (¾: 10) | A right-hand star half (or ¾) round, then a courtesy turn | Robins across (or one on); larks home | built |
| Lead to the right | Square, named couples | 4 | Round the inside to face the next couple; "on to the next", "go home" | Visiting | built |
| Peek, around that couple, lady round the lady, chase the rabbit, dive for the oyster, birdie in the cage | A visiting couple and the couple they face | 8 or 16 | See REVIEW.md, English country and square dance moves | Facing the same couple | built |
| Split the ring | Square, named couple(s) | 12 | Down the middle, between the couple opposite, part, and round the outside | Home | built |
| Basket swing | Four or eight | 8 | Close in, arms round, buzz step to the left | A ring at home | built |
| Lead out and back (English) | Neighbors | 8 | Backs to the set, out, turn in, back | Home | built |
| Lead through and cast back (English) | Active couple | 8 | Between the other two, part, back up the outside | Home | built |
| Cast to the bottom (English) | Active couple, three-couple set | 8 | Down the outside past everyone; the others move up | Last place | built |
| Circular hey for three couples (English) | Three-couple set | 2 a change | Tops face across, the rest up and down; right and left by turns all the way round | Six changes: home | built |
| Dance-round, half promenade (English) | Two couples | 16, 8 | Round the other couple counter-clockwise, turning clockwise in a ballroom hold, or side by side | Home, or places traded | built |
