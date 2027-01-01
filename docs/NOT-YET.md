# Dances the simulator can't do yet, and why

The simulator dances one hands-four's figures over and over down a set, usually to a 64-beat tune. Dances outside that
shape, or that use moves it doesn't know, don't play properly. This page lists what is known not to work, so a
caller isn't surprised. It was written in December 2026 from the 402 shared ContraDB dances used for testing
(`tests/library.js` writes the full, current to-do list to `library/report.txt`; the dances themselves aren't kept in
this repository).

At the time of writing: 376 of the 402 dances (94%) have every figure read, and 304 (76%) are read, progress
correctly and have no bumps, hand problems or moves that don't make sense.

## Out of scope (a different kind of dance)
- **Whole-set dances** where one couple travels the length of the set while the others wait or follow: the Virginia
  Reel ("top couple sashay to the bottom"), Galopede, Dipping and Diving, Microchasm ("peel the banana", "ones down
  the outsides, followed by twos, threes, fours"). The simulator has no "top couple" or "bottom of the set" yet.
- **Squares built from a longways card** ("heads go around two to form lines at the sides"). Square dances work for
  the moves in the move list, but forming lines from a square is not built.
- **Some square figures**: Texas star, wagon wheel, four leaf clover, dip and dive along a line of six, bend the line,
  "go around one" (or two) into lines of four, and split the sides. Each needs lines or stars the square can't hold yet.
- **Some English figures**: the sheepskin hey, a hey for three across the set in a longer set, and "dance around each
  other" (which says too little to know who goes where).

## Not working yet (contras the simulator should learn)
- **Sicilian circles with moves along the set or between circles.** Which Side is Up? and Jennifer's Whirlpool (with
  "large counter-rotating circles") lose track of who dances with whom after the first time through. The other two
  Sicilian circles in the test set (the Attleboro Reel and Circle of Fun) work.
- **Promenade "along the set"** (23 lines in the test set) is read as a plain promenade; "along the set on the right,
  past old neighbors and on to new" is a detail not used yet (Huckleberry Friend, Kimmswick Express, Which Side is Up?
  and others).
- **Moves not read yet**, each seen once or twice: the wizard's walk, one long way of writing the revolving door (named, or in
  parts, it's read), invert the star, slide the doors, larks or robins "drop out" / "dance in" as a move of their own. (January 2027: mirror mad robin,
  "petronella and halfway more" and "sashay in and out" are read now.)
- **Numbered neighbors far down a Becket set** ("1st, 2nd, 3rd, 4th neighbors", out and back): Four Have Sprung, One Shy of
  Twenty, Salute to Larry Jennings. In a duple improper set they're followed (3, 33-33). Tried for Becket in January 2027 by following everyone
  round the set as a loop: the right people meet, but where the chain ends in a wave or a swing the hands-fours around them don't follow, and Four Have Sprung, which
  arrives now (with the wrong people on the way), then got lost. In Larry Jennings the 1st neighbor is in the next hands-four to begin with. So it needs the hands-fours to move
  with the chain, not only the pairs.
- **Two or three neighbors along and back** in an improper set, with swings on the way: The Emptied Crack, Leave the Wine (whose "weave the line" also goes two places).
- **Progression lost** in about 40 dances whose figures are all read; these are the main to-do list in
  `library/report.txt`, and each fix tends to help several at once.

## Cards that look mistyped
Some shared cards don't add up to 64 beats, and the fault is usually the transcription, not the dance:
Twirling At The Altar (B1 adds to 34 beats), Midwest Folklore (66), Trip to Wilson and Peak Bagger (58). The
simulator plays them as written and Checks says the part is the wrong length; fix the beats in the editor to try
them.

Sicilian circles are written as 60 beats on ContraDB (the Attleboro Reel, Celebration, Circle of Fun): the arch and
dive is often shared as 4 beats where Nicole says it takes 8.

## In the move editor

- Moves for six dancers (contra corners, a hey for three couples) can't be opened or made there: a made move is for one, two, three, four or eight.
- Lifts, claps on a beat with a sound, and bending or bowing. A made move is a path, a facing, two hands and two feet for each dancer.
