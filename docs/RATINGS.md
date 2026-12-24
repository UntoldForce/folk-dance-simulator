# The simulator's ratings

On the page each rating is a mark on a scale of five places (easy to hard, choppy to smooth, relaxed to fast), because more isn't better.
This page counts the places as stars, as the engine does: ★ is the first place, ★★★★★ the last.

Ryan asked (December 2026) for the ratings to be rethought from the ground up. This page says what they stand for, how
they work, how they were checked, and what they can't do. (The first version, and why it was replaced, is at the end.)

## Six principles
1. **A rating answers a question somebody in the hall really asks.** Difficulty: *how experienced does the crowd need to
   be?* Flow: *does each move leave me ready for the next?* Speed: *how hard will I work?*
2. **The places on a scale mean something by themselves.** The first place on Difficulty's is "anyone can join in", whatever other dances
   there are. Nothing is graded on a curve, so a dance's ratings don't change because another dance was added, and good
   dances are allowed to get good marks.
3. **Every star can be traced to a moment.** The reasons name moves, and tapping one goes there. If the simulator can't
   point at the moment, it shouldn't be taking the star.
4. **Describe, don't judge.** There is no overall "how good is this dance" score. Plenty of favorites are hard, or stop
   and go, on purpose.
5. **Say when unsure.** If a move can't be read, or the progression doesn't work out, the stars are "a rough guess".
6. **Test it against dancers, not against ourselves.** Rules come from what callers and choreographers have written down,
   and are checked on dances they rated or wrote.

## How they work
All three look at the second time through, on a standard floor (three hands-fours), at the dancers who aren't waiting out.

### Difficulty: a crowd that can get lost, and be found again
A crowd of one experience dances the dance. At each move, some slip: more, the further the move is beyond them. A move
asks more of them if it is a harder move (`MOVE_SKILL`), if **no hands** are held to steer you, if you must **find
someone** other than partner or neighbor, if **not everyone does the same thing**, or if it is **short of time**. Then
swings, circles and long lines **gather people in** again (`GATHERS`), and the slip is forgiven. Difficulty is the least
experience at which no more than a fifth of the dance is spent lost. A little is added for more **pieces to remember**
(Larry Jennings' "piece count"), an unusual formation, a double progression, or a progression that is hard to follow.

| Stars | In the hall |
|---|---|
| ★ | anyone can join in |
| ★★ | fine with lots of new dancers |
| ★★★ | fine for a usual mixed evening |
| ★★★★ | needs mostly experienced dancers |
| ★★★★★ | one for experts |

### Flow: how often are you interrupted?
Flow adds up the interruptions each dancer meets in one time through; five stars means hardly any.
- **A busy hand**: the next move needs a hand that somebody else still has. (Out of a swing the lark's left hand and the
  robin's right hand are free: that is why larks allemande left and robins chain by the right.)
- **Turning away** from where a courtesy turn or a swing leaves you, to find the next person.
- **Rushed** moves (worst before a balance, which can't be late), and moves with much more time than they need.
- **A swing that ends in the middle of a phrase**, so the music doesn't say when to stop.
- **Standing and waiting** for four beats or more.
- **A short move between two balances** (a little: it's fun, but stop and go).
- **More than 40 beats in a row turning clockwise**, with no balance to settle your head, which makes people dizzy.

### Speed: how much footwork, in how much time?
Ryan's definition: how far you travel and turn, and how tight the timing is. It is measured in meters of footwork a
beat (a turn on the spot counts too), with moves short of time adding to it. The reasons say how far each dancer walks and
how often they turn round.
How much time a move needs goes by how far it goes (docs/FIGURES.md, "How long moves take"): 4 beats is plenty for half an
allemande and too few for 1½.

### Also shown
**The dance at a glance**: getting lost, interruptions and footwork, moment by moment from A1 to B2. **For the caller**:
partner and neighbor swing, pieces to teach, and how long dancers stand. These are facts, not marks.

## How they were checked
None of these dances' words are in the project, only the counts.

- **"Use the free hand" is what choreographers do.** In 376 shared dances, where one hand is free and the other busy,
  allemandes and stars use the free one 137 times out of 148. Shuffle each dance's moves, and the real order has fewer
  busy hands in 146 dances, more in 21. (`node tools/check-ratings.js`. The
  exceptions in `handClash` were added after looking at the misses; before them it was already 91%.)
- **"Keep turning the same way" is not.** The first version took marks off for turning one way, then the other.
  Choreographers do that about as often as not (185 joins against 237): with a change of hands it's a pleasure. Removed.
- **Moves beginners' programmes avoid.** Callers' programmes on ContraDB for beginners, families and one-night stands
  leave out rollaways, mad robins, box the gnat, waves, right and left through and heys, and favor promenades, down the hall,
  do-si-do, long lines and circles: close to the order of `MOVE_SKILL`, which was written first.
- **Difficulty against callers' own labels.** David Smukler marks his dances from one star to five. On the 81 the
  simulator reads (nearly) whole, the new stars are within one of his for 72 (the old: 70) and exact for 33 (old: 28);
  the order agrees better (0.38, where 1 is perfect and 0 is chance; old: 0.26). On the 23 read perfectly there is
  no real difference (0.50 and 0.52). Given one dance from a beginners' programme and one from a challenging one, it
  picks the challenging one 69% of the time (old: 66%). So Difficulty is **a modest improvement**, not a solved problem.
  (Not a perfectly blind test: how much "no hands" counts was raised after seeing these results, because Cary Ravitz
  lists it first and they agreed; and where the stars begin was set in round numbers after seeing the spread.)
- **Speed** has had no outside check: nobody seems to have published how tiring dances are.

## What they can't do
- They read the card, not the hall: a good caller, a slow band, or a helpful neighbor changes everything.
- Flow knows hands, time and direction, not feel. Two dances with five stars can feel quite different.
- One person's difficulty isn't another's. The best next check is dancers' own stars: rate cards in My card box.

## Where the ideas come from
Larry Jennings, Dan Pearl and Ted Sannella, "Planning Dances for Mixed-Level Groups" (CDSS News, 1988): low piece counts,
symmetry, no odd moves, hands joined, forgiving. Cary Ravitz, *Notes on Contra Dance Choreography*: free hands, timing
before a balance, swings and phrases, too much clockwise, short moves between balances. Mary Dart, *Contra Dance
Choreography*: callers name flow first when asked what makes a good dance. David Smukler's difficulty stars. ContraDB's
callers and choreographers.

## The first version, and why it went
It measured the dancers' drawn motion (turning back, sudden starts and stops, hands retaken) and gave stars by rank
among about 400 shared dances. So it partly rated the drawing, not the dance, and a tenth of all dances had to get one star
for Flow however good they were: 111, a much-loved dance, was one of them. It now has four.
