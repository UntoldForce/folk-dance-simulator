# Contra Dance Simulator — Design (Phase 0)

Status: Phase 0 decisions agreed (see below). The original brief is in [BRIEF.md](BRIEF.md).

## Existing tools

- [upadouble.info](https://upadouble.info/dance.php?id=OhGeez) — animated top-down contra dances (larks as rectangles, robins as ellipses), but only for dances already on the site; no dance entry or timing checks.
- [Taminations](https://www.squaredancehistory.org/items/show/739) — 500+ modern western square dance call animations with a sequencer; no contra.
- A hobby [contra simulation in J](https://code.jsoftware.com/wiki/User:Brian_Schott/code/turtleGraphics/3Dogl).

Nothing found combines dance entry, timing/speed checks and progression checks.

## Decisions

1. **Units:** meters internally (speeds in m/s, accelerations in m/s²); feet only as a display option later.
2. **Figures always name who does them** ("neighbors swing"); no inference.
3. **Invalid dances still run**, and the problems are flagged, so people can see why a dance breaks.
4. **End effects are always shown**, including the waiting couple's cross-over, animated.
5. **Multiple lines are part of the engine from Phase 1**, not a later visual add-on.

## Coordinate system

- **World frame in meters**, shared by all lines. Time in **beats**; a measure (bar) is 2 beats and is the main unit for entering and displaying figure lengths. Tempo converts beats to seconds.
- +y points up the hall toward the band; +x runs across the hall. Facing angle in radians, measured the standard math way: 0 = facing +x, π/2 = facing up the hall.
- **Each line has its own placement** (origin and direction) in the world frame. Lines default to side by side across the hall, but are not assumed to be parallel or equally spaced, so later formations (squares, grid squares) fit the same model.
- Defaults (configurable): partners 1.2 m apart across the line, neighbors 1.0 m apart along it (holding hands in long lines), one hands-four = 2.0 m of line, hand-hold radius ≈ 0.4 m, line centers 3 m apart.

## Data model

```
Dancer   { id, role: 'lark'|'robin', coupleId }
Couple   { id, startSlot }
Pose     { x, y, θ, hands: { L: dancerId|null, R: dancerId|null } }
Dance    { title, formation, progression: 1, parts: { A1:[Call], A2:…, B1:…, B2:… } }
Call     { figure: 'allemande', who: 'neighbors', params: { hand:'R', turns:1.5 }, beats: 8 }
Segment  { t0, t1, path(u) → {x, y, θ}, hands }   // u runs from 0 to 1
```

**Key decision:** the engine compiles the dance into a list of Segments per dancer, so `pose(dancer, t)` is a pure function of time. Scrubbing, stepping, looping, trails and speed calculations follow directly; nothing is simulated step by step.

**Groups are derived from position in the world frame**, re-done at the start of every time through: pair each couple facing down with the couple below it in the same line. A couple left over at an end is out, swaps role, crosses over and comes back in. This one rule handles progression, end effects and multiple progressions; "who meets whom" is a log of these pairings. Because grouping works on world positions rather than line numbers, figures that reach between lines can be added without changing the engine.

## Figures

A figure is a reusable rule: given its group's current poses and parameters, it returns a path and hand usage for each dancer, and sets the end state the next figure starts from. Paths are built from a few primitives: `orbit` (circle around a point), `line`, `track` (follow a shared closed loop) and `ease`.

```js
// Allemande right 1½ (pair, 8 beats). A right-hand turn is clockwise seen from above.
figure('allemande', { group: 'pair', beats: 8, params: { hand: 'R', turns: 1 } },
  ([a, b], p) => {
    const c = mid(a, b), sweep = p.turns * 2*PI * (p.hand === 'R' ? -1 : 1);
    return [a, b].map(d => ({
      path: orbit(c, angleFrom(c, d), sweep, radius: ease(dist(a,b)/2 → HAND_R → dist(a,b)/2)),
      facing: 'tangent',
      hands: { [p.hand]: other(d) }
    }));
  });   // after 1½ turns the two have swapped places and face the other way
```

```js
// Partner swing (pair, 8 beats). Swings rotate clockwise, about 1 turn per 2 beats.
// The final angle is solved so the swing ends robin on the lark's right, facing as asked.
figure('swing', { group: 'pair', beats: 8, params: { end: 'across' | 'up' | 'down' } },
  ([lark, robin], p) => {
    const c = mid(lark, robin);
    const sweep = -solveSweep(nominal: beats/2 * 2*PI, endFacing: p.end, robinOnRight: true);
    return both(orbit(c, …, sweep, radius: 0.9), facing: 'toward-center ± 90°',
                hands: { lark.R: robin, robin.L: lark });
  });
```

```js
// Hey for four (group of 4, 16 beats). All four follow ONE figure-eight track
// through the four spots, a quarter of the track apart.
figure('hey', { group: 'four', beats: 16, params: { start: 'robins-R', fraction: 1 } },
  (four, p) => {
    const T = figureEight(spotsOf(four), loopRadius: 0.45);
    const s0 = phaseOffsets(four, p.start);
    return four.map((d, i) => ({
      path: u => T.at(s0[i] + u * p.fraction * T.length),
      facing: 'tangent', hands: none,
      passes: derivePasses(T, s0)    // R, L, R, L shoulders, for later checks
    }));
  });   // half hey = fraction 0.5; fitting it into 8 beats doubles the speed
```

## Dance entry format

```
title: Test Dance
formation: duple-improper
progression: 1
A1: neighbors balance 4; neighbors swing 12
A2: long lines 8; robins chain 8
B1: partners balance 4; partners swing 12 end=across
B2: circle left 3/4 8; neighbors allemande right 1.5 8
```

Each part must total 16 beats (8 bars); the parser checks this.

## Technology

One page, plain JavaScript, Canvas 2D for the floor, ordinary HTML for controls. No server.

- The page is written as many files, in `src/`, and `node tools/build.js` puts them together into `index.html` (December 2026, Nicole and Ryan). `index.html` stays in the
  project, so it still opens by itself, but it's never edited by hand. Since January 2027 it has only what everybody needs, and fetches the rest when it's used ("Opening quickly"). For now the files are pasted one after another and nothing more; the names in one can be used in the others.

- Since the engine gives every position at any moment, drawing is "clear and redraw every dot"; trails are simple lines.
- Canvas stays smooth with hundreds of dancers; clicking a dancer is a nearest-dot lookup.
- The engine never touches the page, so it can be tested headlessly (positions, progression, speeds) before each step is reviewed in a browser.

## Phased build plan

| Phase | Delivers | Size |
|---|---|---|
| 1 | Animate all of "111" by Chris Page once through: duple improper, 1–4 lines, play/pause/scrub/step, A/B timeline, Caller's Box text entry; long lines, allemande, balance, pull by, box the gnat, swing, circle | ~900 lines |
| 2 | Groups re-formed each time through, progression, end effects, highlight one couple, "who met whom" log | +300 |
| 3 | Text entry format, full figure library (~25 figures at 30–60 lines each) | +1,000 |
| 4 | Speed per dancer and per figure, configurable threshold, rush warnings | +200 |
| 5 | Becket formation, slide progression, quintuple-progression test ("40 Years of Penguin Pam") | +200 |
| 6 | Hands (simple model) | +300 |
| 7 | Squares, then grid squares | +700 and up |

## Hands (Phase 6)

Built October 2026, with a Hands switch (on by default, remembered).

- **Each figure lists its holds** (`HOLDS` in the engine): who holds whom, with which hand ('R', 'L', or 'near' for
  whichever hand is toward the other), from when to when in the figure. A star's hands reach into the middle.
  Examples: allemande, arm and hand turns (the named hand); two-hand turn and poussette (both hands); swing
  (ballroom hold); courtesy turn (left hands in front, right behind her back); circles and long lines (neighbors'
  near hands); chains and right and left through (pull by in the middle, then a courtesy turn); promenade (skating
  hold); grand right and left (right, left, right... with each one met); lead down, down and up the hall, up a double.
  Figures without hands (do-si-do, hey, siding, shoulder round...) list none.
- **Geometry** (`handsAt`): shoulders 0.17 m either side, arms reach 0.6 m. Held hands meet halfway between the
  two shoulders, easing in and out over 0.4 beats; free hands rest by the side.
- **Drawing:** held arms reach to a small dot where the hands meet; a dashed red line shows hands that can't reach.
- In a three-couple set, first and second corners count from the middle couple (the tutorial's diagram): the
  middle robin's first corner is the lark above her and the middle lark's is the robin below him.
- **Checks**, over the middle of each hold: hands that would need to be more than about 1.5 m apart, one hand held by
  two people at once (problems), and a hand reaching across the body (a caution; figures that cross arms on purpose,
  such as the swing, courtesy turn and promenade, are left out).

Revised October 2026 (the rest of the plan):
- **Holds carry across figures.** When the same two people keep the same hands from one figure into the next (a
  balance into a pull by, a circle into a balance), it is one hold: hands no longer let go and re-grab at the join
  (`joinHolds`).
- **Hands on someone:** a hold can end on a place on the other dancer instead of their hand (`back`, `shoulderR`).
  The swing is now his left hand holding her right out to the side and his right hand at her back; the courtesy
  turn is left hands joined in front and his right hand at her back. Drawn as an open ring instead of a dot.
- **Hands meet in front** when two side by side would otherwise join hands inside a body (courtesy turn, promenade).
- **Lines** (down and up the hall, Dixie twirl) say which hand takes which: each takes the right hand of the one on
  their right in their left, rather than "the nearer hand", which flipped while dancers turned.
- **More figures take hands:** square through and rights and lefts (a hand with each one met, right then left),
  flutterwheel, give and take (two hands), slice (lines), forward and back (a ring, or couples' inside hands).
- **Drawing:** arms are drawn over the dancers with a thin light edge, so close holds show; free hands are hidden
  at the sides (the faded stubs are gone); an arm reaches out as a hold begins and comes back as it ends.
- **New check:** a hand let go of one person and taken by someone else within a quarter of a beat (a note).

Left out: elbows, crossed arms and body twist beyond the facing (dancers are dots).

## Collisions (October 2026)

Dancers are drawn 0.38 m across; `bodyGap` (0.4 m) is the closest two dancers' middles may come.

- **Figures are built to keep clear.** Couples turning together (courtesy turn, chains, gates, Dixie twirl) draw in
  hip to hip while turned across their line (`coupleTuck`); pair turns in a line (shoulder round, two-hand and
  hand turns, Bentley allemande) squeeze into an oval along the line (`ovalAt`, `roomBeside`) so they miss the
  pairs beside them; poussette couples close to arm's length and go round wide enough to pass; star through's lark
  passes behind the robin; figure eights round the one they cast around at about 0.42 m; a partner swing from
  straight across finishes level with the other couple, and a pair swinging while the others stand finishes in the
  middle if its side is taken.
- **Then everyone makes room** (`makeRoom`, after each figure is planned): where two dancers would still pass
  closer than `bodyGap`, both ease aside, sideways to the way they pass and keeping to one side all the way past,
  spread smoothly over the beats around. Nobody is moved at the start or end of a figure, so figures still join up.
  Nudges in single moves are under 0.3 m (`tests/collisions.js` checks).
- **Real bumps are reported:** if two dancers are still closer than about 0.32 m, the checks list it ("lark 1 and
  robin 2 bump into each other"), which usually means the figures don't fit together as written.
- `tests/collisions.js` runs every move (with its usual set-up, `Contra.SETUP`) and every test dance;
  `tests/editor-browser.js` runs every move in the list with each choice of who and side, as its preview plays it
  and with three hands-fours.

## Testing against real dances (October 2026)

`tools/fetch-contradb.js` downloads dances from ContraDB (contradb.com, whose robots.txt allows it), one request at a
time, keeping only those their owner marked "shared everywhere", and writes each in The Caller's Box layout to
`library/contradb/`. That folder isn't in the repository: the dances belong to their choreographers. (The Caller's Box
itself can't be reached from the cloud session: its security certificate fails.) `tests/library.js` runs every dance
there and writes `library/report.txt`: figures not read yet (most common first), dances whose progression goes wrong,
bumps, hand problems, crashes. It's a to-do list, not a pass/fail test.

**Looking at them in the page.** The Dances panel's "Check many dances" takes text files (picked or dropped) or pasted
text, each holding one dance or several separated by a line of `=====`. Each dance goes through `Contra.review` (what
it can't read, the time through its progression first goes wrong, its first bump and hand problem), one at a time so
the page stays responsive (about 20 seconds for 400). The list shows problem dances first, with what's wrong, and can
be narrowed by kind of problem and by formation; opening one puts ‹ 3 of 41 › at the top to step through the rest.
The list lasts until the page closes. `tools/bundle-library.js` puts the whole library in one file
(`library/all-dances.txt`) to load this way.

**Zig zag, the zipper, and a custom who (December 2026, Ryan and Nicole).**
- *Who › Other* in a move's card: every choice has a name (Shadows showed as "undefined"), and *Custom…* takes the
  caller's own words, written before the move: "Same-role N2 pull by right", "N2 neighbor pull by left". A placed move
  whose who isn't one of the usual choices opens with Custom… and its words, kept as written.
- *Zig zag* ("zig left zag right", "weave the line", "veer left, then right") is a progression: the two couples of the
  four trade places along the set, each dancer passing the one on their own side (right shoulders for zig left), then
  back into their lane, facing in. Rockin' Robin and Frock's Rockin' Frolic now progress. In Becket dances (Boys From
  Brooklyn, Walking on Air, Where Gnome Ann Has Gone Before) it doesn't yet: they still lose dancers, as before.
  Leave the Wine's "weave the line … to third neighbor" goes two places and isn't read.
- *Zipper* (Dan Pearl's, from Beneficial Tradition): "(16) Zipper 2", or "* Zipper 2:" with its pull-bys under it, is
  one move of pull-bys across the set and on the slight diagonal in turn; "same-role neighbor" on a diagonal is a
  dancer of your own role there. After a pull by on the diagonal the hands-fours are mixed up, so the next one across
  is with whoever stands across; each across-and-diagonal pair progresses once ("Zipper 2" is a double progression).
  In the middle of the set everyone ends where they should; couples reaching the ends don't yet (what they do there is
  Ryan's question). Where the diagonals go both ways (XYZ zips back in B2), the progression isn't counted this way.

**Reading every word (December 2026, Ryan: "improve the overall parsing of the contra terms").** Most library
failures were silent misreads: a figure was read but a detail in the line was ignored, so the simulator danced a plain
version. Now:
- *Partly read.* A line that is read but has a detail the simulator doesn't use yet (a diagonal, "until", "along the
  set", "drop out" ...) gets a warning in the Checks ("only partly read: ... danced as a plain ...") and is counted in
  `library/report.txt`. Library: 225 such lines before this work, 56 after.
- *Shadows* are a who: the nearest dancer of the other role who is neither your partner nor your neighbor in this
  hands-four. ("Chain to shadow", "with shadow" only say who you end up with; they aren't flagged.)
- *Diagonals.* "Left (right) diagonal" is as you face across the set. A figure led by one role (a chain) goes to
  whoever of that role is across and a place along on that side, which in a couple facing a couple is often in your
  own hands-four (a robin's left diagonal is the other robin: "left diagonal robins chain" in a Becket set is the
  usual chain). A figure for two couples goes to the next couple along. A figure for two ("pull by right diagonal")
  pairs person by person. Not when the line names next or previous neighbors, or marks the progression (⁋): the
  change of hands-fours already does it.
- *Mad robin* is danced with the one of the other role beside you on your side (usually your neighbor); "larks in
  front" says who passes nearer the middle of the set first, which sets the direction; "1¼ around" is read.
- *Half poussette - X pull Y back then left (right).* The ones pulling walk backward, then the couples go to the
  pullers' left (right): checked against A Thing of Trust, whose card also says "clockwise", and Songbird.
- *Allemande orbit.* "... while the robins orbit clockwise ½" is a new Orbit move (walk round the outside of the
  group); "loop back over your right shoulder" is a turn alone that way.
- *Hey until.* "... until partners meet the second time": the whole hey is planned and danced up to just before that
  meeting, over the beats given.
- *Swing.* "On robin's side" finishes on the side the robin is on; "ends facing up" is read like "end facing up".
- *Down (up) the hall forward then backward* (the Gay Gordons step): turn about halfway and keep going the same way.
- *Walk forward to ⁋* out of a wave: everyone walks on about a place to meet the next wave halfway.
- *Form an ocean wave & balance - larks by right hands and partners by left hands*: the hands go with forming the
  wave and the balance is danced (it used to be dropped). "Balance forward and back" is a balance.
- Not read on purpose, because a guess would mislead: zig zag (as a slide it sends couples facing up or down across
  the set), promenade "along the set on the right", rang tang, a star where one role drops out partway.
- Known trade-offs: XYZ (a zig-zag of diagonal pull-bys) and Spin Blend used to pass only because the old reading
  was wrong (everything with partners); now they're read as written and the set's ends don't cope yet.

**A 60th Birthday Dance (for Chris Deephouse), reviewed with Ryan.** What it taught the simulator:
- "Partners promenade counterclockwise around set one place to meet new neighbors": in a Becket set (Ryan: "the
  progression is on a diagonal") each couple goes half a place along its own side, the right side up and the left
  side down, leaning into the walk and straightening up again side by side; they turn to face their new neighbors
  on the diagonal, and stay on the diagonal until they form the wave (the robins of the two couples end level, so
  they step straight into the middle). Elsewhere (partners not on one side) it is a quarter round the hands-four,
  ending at its top and bottom facing out. Regrouping after it pairs each couple with the couple they face
  (`byFacing`). "Meet new neighbors" marks the progression, like ⁋. A couple waiting at an end crosses over to the
  other side half a place further out (from the moment it starts waiting), and promenades its half place back in
  with everyone else next time, meeting its new neighbors on the diagonal.
- "Becket" with no direction is read as counter-clockwise when the dance moves that way.
- A wave "robins by left hands and partners by right hands" is (PR, WL) in words. The two in the middle step
  forward into it keeping the way they face (a wave sees each dancer's facing). Formed the other way (the robins
  passing and turning round) the dance never progresses: couples end on the wrong side.
- The animation loop asks for its next frame first and draws each part separately: an error drawing one moment
  is logged once and shown as a note on the floor, instead of stopping the animation with a blank floor (Ryan saw
  the floor and preview go blank and stay blank). The builder's preview reuses one canvas.
- A bare "balance" right after forming a short wave balances the wave; in a ring (or before a petronella), the ring.
- "Down the hall and thread the needle": the center two make an arch, the ends go under it, everyone ends facing
  up. Couples waiting at the ends walk down the hall and back with the lines (when the lines come straight back up),
  so the lines don't walk through them.

**Becket couples waiting out (Ryan, November 2026: "often on a diagonal, but not always").** Rather than assume
where a waiting couple should be, they look at the dance: they take the place of the couple of their new role in
the hands-four nearest them, one place further toward the end (where the couple arriving at that end, moving one
place, will look for them), standing and facing as the dancers in the middle do at that moment. In a dance that
changes neighbors partway through this is worked out at the changeover; if their spot is free they go straight
there, and if dancers still stand in it they wait a place further out, clear of them, and step along into it during
the next progression, arriving as their new neighbors do (Butter, December 2026: after the slide left, the couple out
at the top had been standing on top of the top hands-four). The floor outlines the hands-fours again at each change
of neighbors partway through, not only at the start of the time through.
This replaced the special rules written for A 60th Birthday Dance. Analysis of the 130 Becket dances in the
library: 101 are fully read, 19 progress right; in every one of the others the couples in the middle go wrong
before any waiting couple matters (39 end in the middle of the set, 23 don't progress at all, 16 end on the other
side, 3 other), each from a figure read or danced wrongly. That is the work still to do for Becket.

**Moves checked against their definitions (November 2026).** The moves that almost never appear in a dance that
passes were looked up (search results from caller glossaries, Colin Hume, Paul Balliet, the UMD figures page,
CALLERLAB definitions; The Caller's Box itself can't be reached from the cloud session) and the 402 dances used as
the test: a reading that makes more real dances progress is the better one. Fixed:
- Roll away: "larks roll away partners (neighbors, shadows)": the larks roll them, who cross in front; the pair is
  the larks with their partners, not the larks with each other. 40 dances say it this way.
- Long waves holding right hands: each dancer has the other on their right (it was mirrored).
- Rory O'More: a slide (or spin) to your right in the wave into the next place, never a slide along the set.
- "(0) form long waves": how the figure before it ends. A bare balance after any wave balances the wave.
- Swings: both couples of a hands-four swinging at once finish level, facing across; from diagonally across a ring
  (after a circle) each couple goes to the side that is nearer for both; swinging to face down (or up) the hall
  the hands-four ends as an evenly spaced line of four.
- "Neighbors promenade" is with neighbors; "right left through (with courtesy turn)" is a right left through;
  "down the hall and turn as a couple / turn alone" on one line.
- Gate (Ryan): a hinge, the pair turning round the middle of their joined hands, one walking forward and the other
  backing up, until they face the way the call says, usually into the set. "Twos gate ones": the ones walk forward.
  "Larks gate neighbors": each lark with his neighbor. Ending facing up or down, the hands-four is a line of four.
- Long wave in the middle (Ryan): the larks, the robins, or everyone step into one long line right down the center
  of the set, each facing the opposite wall from the dancer beside them, hands joined all the way along (across
  hands-fours too), evenly spaced. Anyone of the other role in the middle backs out to the side they came from and
  faces in; dancers on the sides wait while the line balances. "Robins … balance the wave and remain", then "larks
  dance in": the robins stay, and everyone shares the line. Any line that says "long wave" and "center" (or
  "middle") is this move (Ryan, December 2026), and so is walking "in to a long wave": the dancers are the role
  named last before "long wave" ("ladles dance out while gentlespoons dance in to a long wave in the center" is the
  gentlespoons'; the ladles backing out is part of the move). Not when the line does something else in the wave
  ("balance the long wave in the middle"), or names the ones or twos (not danced yet).
Clean dances: 97 -> 116. Still to settle: contra corners, the figure eight, the mad robin.

**Lines (Ryan, November 2026).** Long lines are everyone along each side: hands are held with whoever is beside
you all the way along the line, across hands-fours, and couples waiting at the ends step forward and back with
everyone (only dancers standing in line, about a place apart, join hands). Short lines: each hands-four takes hands
in a line of four across the set, facing up or down the hall. Short wavy lines: from a line of four, every other
dancer turns to face the other way (a wave of four, everyone in place); "long wavy line" is long waves, and
"robins to the center to a long wavy line" the long wave in the middle.

What the first 402 dances taught the simulator:
- **Several figures on one line** ("(16) Neighbors balance & swing", "circle left 3/4 and pass through") stay one
  figure in the dance and one block in the editor, written as they were (Ryan: balance and swing is so common it
  should be one move; "Balance and swing" is in the move list too). They're danced as steps: the line is split at
  "&", "and", "then" or ";" when each part reads as a figure; later parts are danced by the same people unless they
  name others; each part but the last gets its usual length, the last the rest. Compiled calls carry `src`, the
  figure they came from. Names with "and" in them ("right and
  left through", "forward and back", "give and take", "1 & 1/2") stay whole.
- **Other spellings:** do si do, see saw, gyre (shoulder round), right left through, grand right left, pass by,
  Rory O'More (slide), "slide left along the set" (a shift, not the wave figure), "swing through" (not a swing; not
  built yet), "pass through to an ocean wave" (pass the ocean).
- **Who** is the first dancers a line names ("robins do-si-do 1½ to meet partner" is the robins'); couple numbers
  ("1s and 3s first corners") count only when nothing else is named; "… or …" alternatives are ignored.
- **"N places"** round a circle or star is N quarters.
- **"…swing, end facing down (up)"** ends the swing in the middle of the set facing that way; a pair swinging while the
  others stand finishes in the middle if its side is taken.
- **An unnamed pass through** goes along the set right after a circle or star (on to new neighbors), otherwise across.
- **"Promenade"** in a contra is a promenade across; **"grand right and left"** in a hands-four is rights and lefts.
- **Progressing partway through:** after a figure that takes dancers to new neighbors ("to new neighbors", "along the
  set", ContraDB's ⁋ mark, outside A1), or before one danced with the "next neighbors", couples form new hands-fours
  from where they stand. That moment is then the changeover: couples waiting out switch role there, and the
  progression is checked from one changeover to the next.
- **The progression check** looks only at where dancers stand (within 0.35 m), not which way they face: by the end of
  a time through they're already turning toward the next figure.

Later rounds (Ryan: keep "balance and swing" as one move; fix the Becket swing problem; add the missing figures):
- A line with a part the simulator doesn't know ("balance & box circulate" before box circulate was built) is reported
  as unknown rather than danced as just the part it knows. Words that say how a figure ends ("bend into a ring",
  "face…", "look for…", "meet…", "straight back") aren't figures. "Once or once and a half": the first is danced.
- Progressing partway through also happens in A1 after a move along the set (a slide, slice or pass through with
  ContraDB's ⁋); a ⁋ on a figure that stays put ("long lines forward & back ⁋") marks the first figure with the new
  neighbors and changes nothing. Regrouping partway through pairs couples standing side by side with the couple
  level across from them. A time through in which no hands-fours form at all counts as the progression going wrong
  (it had hidden failures).
- Turn as a couple, courtesy turn and the like, unnamed, are danced with the one beside you ("down the hall and turn
  as a couple" turns each pair walking side by side, not partners at opposite ends of the line).
- New figures: swing through, box circulate, arch and dive, cross trails, a long wave in the middle, one role to the
  middle and back, elbow turns, the right-hand chain.
- Becket: the "swing side" turned out not to be the cause (both choices give the same results). The Becket failures
  that remain come from where couples face after moves like the butterfly whirl and from end effects after
  progressing partway through; the first time through is right in about half of them.

After the first round: 75% of the dances had every figure read; 34% are read, progress correctly, and have no bumps or hand
problems (from 3%). Still to do: Becket and proper dances often finish with couples on the wrong side after a partner
swing (which side a swing ends on is a guess); figures not built yet (swing through, arch and dive, zig-zag, cross
trails, rang tang); notes in the figure text ("larks take partners", "look for your partner").

## Startup decisions

1. **Multiple lines:** always modeled by the engine; figures between lines are rare, so their controls and checks live under **Advanced settings**.
2. **Acceleration and direction of travel are first-class checks**, not extras. Many dances fail because they *feel* wrong even though they work on paper; that feeling comes from acceleration. See "Motion and flow" below.
3. **Every number is adjustable**, starting from: 108 beats/min (120 until December 2026), speed warning above 2.0 m/s, alert above 2.5 m/s.
4. **Entry format:** the layout The Caller's Box uses: part labels (A1, A2, B1, B2) and one figure per line with its length in beats in brackets, e.g. `(8) Women allemande left 1 & 1/2`. Men/Women and Gents/Ladies are read as Larks/Robins. Lengths can be displayed in bars.
5. **Test dances:** contradb's figure vocabulary (49 figure types, see below) is the reference for the figure library. The dances themselves are not in that repository.
6. **Desktop first**; phone and tablet layout later.

## End effects (Phase 2 decisions)

- **Hands-fours re-form every time through** from where couples stand: each ones couple takes hands with the twos couple one place below. Anyone left over is out at an end.
- **Waiting couples get out of the way** (Ryan, December 2026; this replaces crossing straight into their place and swinging there): see "Waiting out at the ends" below. At the top a twos couple becomes ones; at the bottom ones become twos.
- **Times through is adjustable, 1 to 30, default 8.**

## Formations

Chosen with the Formation dropdown or the `FormationBase:` line.

| Formation | Start | Ends of the set |
|---|---|---|
| Improper | Ones crossed (lark on the +x side, the caller's left looking down), twos proper; ones above twos | Wait one time, partners trade sides, switch role |
| Proper | Every lark on the -x side. "Neighbour" here means the dancer beside you on your side (the English meaning) | Wait one time, switch role (no crossing) |
| Indecent | Twos crossed, ones proper | As improper |
| All improper | Both couples crossed | As proper |
| Progressed improper | Ones below twos (improper after trading with neighbors) | Wait one time and switch role (Ryan); the couple lets the next couple past, moving two places toward the set |
| Reverse progression improper | Twos (top) crossed, ones below them proper | As progressed improper |
| Becket clockwise / counter-clockwise | Partners side by side on one side, couples facing across; clockwise has the ones (progressing down) on the +x side | Cross the set as a couple, diagonally one place, switch role |
| Triple minor (proper / ones improper) | Hands-six: ones, then two couples below them | At the top a couple waits out twice and comes back in as ones; ones reaching the bottom wait once and come back in as twos; at the very bottom the ones dance a hands-four with the one couple left |
| Four facing four | Lines of four across the hall, ones' lines facing down, twos' up; each couple meets the couple it faces as a hands-four | A line at the end turns around (each couple turning as a couple) and switches role |
| Sicilian circle | Couples facing couples around a circle; ones face counter-clockwise, twos clockwise; robins on the larks' right | None: the circle has no ends |
| Square | Four couples facing the center, 1.6 m from it; couple 1 at the top with backs to the band, then 2, 3, 4 counter-clockwise; robins on the larks' right | None. One square per "Squares across" |
| Grid contra (improper) | Duple improper lines packed side by side (the sides of neighboring lines 1.2 m apart); a couple belongs to whichever line it now stands in, so it can travel between lines | As improper, at the ends of each line. The figures that move couples between lines depend on the dance and haven't been checked against a real grid contra yet |
| Tempest | Each minor set is four couples: the ones' line of four faces down between two twos couples standing on the sides facing across; each ones couple dances with the side couple nearest it (2.4 m between minor sets) | At the bottom the ones' line splits into two side couples (twos); at the top two side couples join into a line (ones). Not yet checked against a real tempest dance |
| Two- to six-couple sets (proper, or improper with the odd couples crossed) | One fixed set per line, couples 1 m apart; "triplet", "quadruplet", "doublet" and "N couple longways set" are read | None. Couples are numbered by place each time through, so whoever is at the top is the first couple. Figures for four go to the named couples ("1s and 3s") or to each hands-four from the top (1s with 2s, 3s with 4s); long lines, up a double and the like use the whole set; circles open back out to places at the end |
| Circle mixer | One big ring of couples facing in (4 + 2 x "Circle size" couples), robins on the larks' right | None. Like a square: everyone takes the nearest place, so partners change; "corner" and "neighbor" mean the robin on the lark's left. Figures for two couples aren't defined here |
| Grid square | Squares packed edge to edge (couples of neighboring squares back to back, 1 m apart), "Squares across" by "Rows of squares" | Passing to the next square: a couple with no square beyond them stops in the opposite place of their own square and courtesy turns to face back in |

Each group re-forms every time through from where couples stand. In four facing four and Sicilian circles every
hands-four is planned in its own turned frame (ones couple on one side facing the twos), so figures work the same
way as in a Becket hands-four. In a hands-six, figures for four use the ones and twos; circles and lines use all six.

**Squares.** Each time through (and after couples pass to the next square), every dancer takes the nearest lark's or
robin's spot, so partners can change (after a corner swing, the corner is the new partner). In a square:

- "Heads ..." or "Sides ..." at the start of a figure names who dances it. Figures for four (chains, right and left
  through, hey) are danced by the heads unless the sides are named, planned like a Becket hands-four across the square.
- Circles, stars, balances and forward and back use the whole square unless heads or sides (or larks/robins for a
  star) are named. Long lines in a square become everyone forward and back.
- Couple figures pair up within the square: partners, corners (the robin on the lark's left; "neighbor" means corner
  here), heads or sides. A swing ends in the lark's place.
- New figures: promenade (home, or by an amount), grand right and left (half meets partners on the far side; all
  the way goes home), forward and back, and pass through to the next square.
- The check: after each time through, everyone stands in a place in a square, facing roughly in (within 90°, since
  they may already be turning toward the next figure).
- Circle mixers use the same machinery with any number of couples (promenade, grand right and left and corners work
  the same way); fixed sets use the same check, with places on either side of the set, facing across.

Also: six facing six (four facing four with lines of three couples), singlet (one couple), and a whole-set
"longways set" (shown as a six-couple proper set, like the Virginia Reel).

Not supported yet (checked against The Caller's Box glossary, October 2026): zia (contra lines crossing at right
angles, with squares where they meet), three facing three, tri-contra and circles of threesomes (partnerships of
three), scatter mixers, solo dances, double quadrilles and hexagons (more than one couple to a side, or six couples),
five-couple squares (a couple in the middle), horseshoes (top couple improper, the rest Becket) and triangles. Dances
in these are flagged and shown as improper. Not modelled within supported formations: indecent and proper Becket, a
doublet's rotating progression (neighbours become partners and the top of the hall turns 90 degrees each time), and
the tempest's usual progression (the ones' line goes down the hall and returns only as far as new neighbours).

## Waves

A wave of four (short wave) is a line of four across the set, alternate dancers facing opposite ways, hands joined;
long waves run down each side, alternately facing in and out. Dances reach them with a figure ending "; form wave of
four (NR,WL)" / "; form long waves (NR, women face in)" (the figure takes three quarters of its time, then everyone
steps into the wave), with "form ..." on its own, or with pass the ocean / pass the sea. The parentheses give the ends'
relationship and hand, and the centers (short) or who faces in (long). Figures from a wave (balance, trade the wave,
slide, spin the top, circulate, walk and dodge, scoot back) read the dancers' facing, so the engine keeps each
dancer's facing when it looks ahead to them (`keepsFacing`).

**Taminations** (github.com/bradchristie/taminations-flutter, tamtwirlers.org) animates modern western square dance
calls. It is GPL-3 licensed, so its code and animation data must not be copied into this MIT project; its CALLERLAB
definitions (which CALLERLAB allows to be reproduced with its notice) and its animations are used as references only.
One idea worth borrowing later: it works out hand holds from where dancers stand rather than listing them per figure.

### Walking on to new waves (Gaye's Groove, December 2026)
- "Walk forward on right (left) diagonal; form wave of four with N2": from a wave of four across the set everyone walks forward and one place to that side, half a hands-four along the set, into a wave with the dancers coming the other way. The hands-fours change there (the dance's progression).
- A second walk "with N3" is a visit: the hands-fours stay with N2. A pair figure named with N3 ("N3 neighbor allemande right 3/4") is danced with the dancer of the other role standing beside you (not your partner); at the end of the set, with no one there, dancers dance it with an imaginary neighbor so they finish where everyone else does.
- Couples waiting out at the ends wait clear of the set while the others visit N3 (now the rule for every dance: see "Waiting out at the ends").
- Hands in a wave are drawn between whoever stands beside each other in it, across hands-fours, within each line.
- The floor grows to show couples waiting beyond the start of the set (contra lines only).

## Workspace layout (October 2026, Ryan's request)

Like a video editor (Ryan's example: Adobe Premiere), nothing scrolls on a computer screen:
- **Top bar:** title, dance name, and three buttons: **Checks** (with its counts), **⚙ Settings**, **References**.
  Checks and Settings open as panels at the right edge, over the editor, so the floor stays in view.
- **The floor** fills whatever space is left. **The timeline is docked right under it:** play and step buttons,
  speed, a **Loop** menu (whole dance, this time through, this part, this figure) and the Hands switch; a
  **times-through strip** (one box per time through; click to go there; a mark above or below a box means a couple
  waits out at the top or bottom that time; a red edge means the progression went wrong); a **beat ruler** with the
  playhead (drag along it to move through the part); and the A1–B2 rows, where clicking an empty stretch jumps there.
  These replace the two old sliders.
- **Settings panel:** the floor (lines, hands-fours, times through), music (tempo, music, melody), how it looks (trail,
  role names), how it's danced (swing rate). Settings are remembered on the device.
- **The editor** (moves, builder, text) sits at the right and scrolls on its own. The move list starts with a
  **Most common** row (19 everyday contra moves, each with its picture), then the categories. A
  **search box** filters the list by name; it understands the other role names ("ladies chain") and older names
  ("gypsy").
- **Checks** shows labelled counts in the top bar: problems, cautions, passed.
- **Dances panel** (top bar): the examples ("111" and one dance for each other formation, the same text as the files in
  `dances/`, which the browser test checks) and **My dances**, saved by title on the device.
- **Next end effect** jumps to the start of the next time through where who is waiting out changes.
- **Journey chart:** the timeline's second view (**Parts | Journey**). Each couple in a line is a line on the chart:
  across, the whole run (bands for each time through); up and down, where the couple stands along the set at the
  start of each time through, top of the hall at the top. A hollow dot means that couple waits out at an end that
  time. The couple being followed is bold. Click a line to follow that couple; click anywhere to go to that moment.
  Shown for dances in lines (contra, English sets, Becket, triple minor, tempest, four facing four); squares and
  circles get a note instead.
- Phones start with one line (until a choice is remembered).
- **On the floor**, the dashed hands-four outlines cross-fade over the first two beats of a time through when the
  groups change (an outline that stays the same just stays), and the "out" label sits still beside where a waiting
  couple starts that time through instead of following them about.
- **Confused dancers say so** (for fun, and to point at problems): a speech bubble pops up over a dancer, bobs and
  fades. "?" (or "??", "huh?") over everyone through a figure the simulator can't read, while they stand there; "?"
  (or "um…?", "wait, what?") for 4 beats either side of the end of a time through over dancers who aren't where the
  progression should put them; "oof!" (or "oops!", "sorry!") for a moment over two dancers who bump. The engine
  lists these as `c.puzzled` ({id, t0, t1, why}); each dancer's bubble pops a little after the others' so a crowd
  doesn't pop at once. Only on the main floor (a move preview is one move on its own, so everyone would look lost at its end). A switch in Settings (How it looks) turns them off.
- **Formation, progression and formation pictures** fold away under one line saying what they are ("Formation Improper · single progression"), drawn as a button (callers found the plain line hard to spot): a small picture of the formation, its name, and "Change ▾" ("Done ▴" while open), closed by default to leave room for the moves; opening it is remembered. The pictures sit under the two menus: the common formations, grouped Contra (improper, Becket), English
  (proper, three-couple set) and Square & circle (square, circle mixer). Each picture is drawn from where the
  simulator starts everyone (larks as squares, robins as circles, a tick for facing, the band as a dotted line at
  the top), so it always matches the floor. The menu still holds every formation.
- Narrow or short screens (under 1000 px wide or 560 px tall) fall back to a scrolling page: floor and timeline
  first, the editor below.


**The move card (November 2026).** One card for setting up a move and for changing one already placed (tap a move
in the list, or a figure in the rows). It shows the move's name, its line in small print, the demo playing, the
choices (Partners and Neighbors as big buttons, anyone else in an "Other…" menu; which hand; how far), beats, and
"Add to A1" (the part can be changed) or Done / Remove. ‹ › flip to the move before or after in the list as shown.
- On a computer it is pinned at the top of the editor while the move list scrolls under it; nothing is dimmed, so
  you can keep clicking moves and watch the floor. Add keeps it open on the same move ("Added to A1 ✓").
- On a phone (wherever the whole page scrolls, under about 1000 px wide) it slides up from the bottom in front of
  everything, the rest dimmed; Add closes it, back where you were in the list. Pull it down by its handle or tap
  the dimmed page to close it (only a tap that starts on the dimmed page: the click after the tap that opened it
  lands there too). A swipe on a move in the list scrolls the list; a tap opens it.
- The help text is behind a "?" beside the search box.

### Dancer numbers on small screens (December 2026, Meghan)

The numbers on the dancers used to be drawn only when a dancer was at least 9 px across, so on a laptop screen (about
1366×768 or smaller), with the browser zoomed in, or with Windows display scaling, they vanished. It looked like a
Firefox problem (its toolbars leave a little less room) but wasn't one. Now they're drawn down to dancers 4.5 px
across, never smaller than 9 px type, outlined in the dancer's colour where the number spills past the dancer.
tests/editor-browser.js checks a 1280×650 window shows every number.

## Dance editor (decisions)

- The timeline is the editor: four rows (A1, A2, B1, B2), each 16 beats wide; each figure is a block as wide as its length.
- Drag a block to move it within or between parts; drag its right edge to change its length, snapping to 2 beats (Shift for 1 beat).
- A part that goes over 16 beats keeps its figures and is flagged in red; the dance still runs.
- The right-hand panel is wider and stays in view while the page scrolls. Its Editor tab holds the move builder and the pool of moves (drag into the part rows under the floor); its Text tab holds the same dance as Caller's Box text. Undo and Redo sit beside the tabs.
- The move builder shows a live preview: one hands-four dancing just that move on a loop, with the chosen modifiers. Moves that need a starting position get a short set-up first (e.g. a neighbor swing before a chain). **Explore** opens a larger view with play/pause, speed, a beat slider, a plain description, which way it turns, its usual length, and a note when the animation is an approximation.
- Following a couple is a small card at the top right of the floor: who they're with this time through, who's next, and the whole journey on request.
- The part that's playing is highlighted as the music goes.
- **Role names** are a choice: Larks / Robins (default), Gents / Ladies, or Men / Women. The floor, editor, readout and checks use the chosen names, and new figures are written with them; the dance text keeps its original wording otherwise. Choosing a gendered pair shows an info icon whose tooltip encourages gender-free calling.
- Every move is a base move plus modifiers: who dances it, which side (hand, shoulder or direction, with an arrow showing the way it turns), how far (fractions such as "once and a half", places around a ring for circles and stars, or half/full), and beats.
- The move builder at the top of the Moves column sets these with dropdowns, side toggles, a dial showing how far the move goes, and a beats stepper. Clicking a move in the pool sets up a new one (add it to a chosen part, or drag it in by its handle); clicking a figure in the rows changes it in place. Every change rewrites the text, re-runs the dance, and can be undone.
- **A move with parts** (December 2026, Ryan: Gaye's Groove): a card can give a move's total beats with its parts indented below it, each with its own beats (`(8) Revolving door` then `\t(4) …` lines). It stays one move: one block in the rows, with dashed lines between its parts, danced as its parts one after another. Its beats are its parts' beats (a note says so when the total written differs). Its card in the editor lists the parts, one to a line; changing the move's total beats shares them out among the parts. One indented line on its own is just another move.
- **Parts after a colon** (December 2026, Gaye's Groove as Ryan pasted it): pasting from The Caller's Box loses the indents, so a move ending in a colon, "(6) Revolving door:", takes the lines after it as its parts, as long as there are two or more and their beats add up to its own.

## Motion and flow (the "feel" checks)

The engine measures, for every dancer at every moment:

- **Speed** (m/s) — rushed or dawdling.
- **Speeding up / slowing down** (tangential acceleration, m/s²) — sudden starts and stops.
- **Turning force** (centripetal acceleration v²/r, m/s²) — tight, fast curves; swings and fast allemandes.
- **Spin rate** of the body (°/s) — twirls, swings, turn-alones; a dizziness measure.
- **Flow reversals** — a figure that ends travelling or turning one way followed by one that starts the opposite way (e.g. clockwise into counter-clockwise).

To make these numbers meaningful, figure paths must **join smoothly**: each figure declares how dancers enter and leave it (direction and speed), and the engine blends the joins instead of letting dots jump or turn instantly. Where a smooth join needs more acceleration than is comfortable, that is exactly what gets flagged.

### Engine survey (December 2026, Ryan's request)

Ryan asked for general engine improvements. Running all 402 shared dances and measuring motion found dancers
**jumping** between figures in 9 dances, and **sprinting** (over 1.5 m a beat) in 28 of the dances that otherwise work.
Three general rules came out of it, none about any one dance:

- **A move with no beats takes its usual time** from the move beside it: "(8) circle left 3 places / (0) pass through"
  gives the pass through 2 beats (at most 2, and no more than a quarter of the move it borrows from), taken from the end
  of the move before it in the part, or from the start of the move after when it comes first. It used to happen in no
  time at all, so everyone jumped. Its "expect it to feel quick" note is left out, since it now has its time.
- **"(0) MEANWHILE …" on its own line** is danced during the move above it, as if written on that line with "meanwhile".
- **Nobody hops into a move**: if a move would start a dancer a little away from where they stand (planned from a tidier
  place than they're in), they ease into it over its first beat.
- **Down the hall forms its line over about a beat and a half** (a fifth of an 8-beat move, as before), so a 4-beat down
  the hall isn't a scramble.

After: one dance still has a jump (a card layout the simulator doesn't read, "INSIDE FOURSOME: … WHILE OUTSIDE
TWOSOMES:"), and 20 dances sprint. One dance (Azure Aster) no longer "works": before, the robins' instant crossing
counted as infinitely fast, which let the progression search accept a fix that has dancers sprinting; now it honestly
doesn't. tests/run.js checks a made-up dance with a (0) pass through and a (0) MEANWHILE line, and that nobody in
dances/ jumps between figures.

### Lines the simulator couldn't read (December 2026, Ryan's request)

Ryan asked to look into the lines the simulator couldn't read, and to use resources for moves that didn't make sense.
The source for most was the choreographers' own notes on ContraDB (the dances' pages), plus Jeff Kaufman's write-up of
Rang Tang Contra. In the shared library, dances with every line read went from 85% to 93%.

- **Cues.** A line of no beats that tells dancers who to look for, which hands to take or who drops out ("(0) look
  away from partner to form minor set with shadow and first neighbor ⁋", "(0) larks find new larks", "(0) 1s take free
  hands", "(0) larks drop out at home", "(0) INSIDE FOURSOME:") is read as a cue: nobody moves, and the moves around
  it do the dancing. A ⁋ on a cue goes with the move that ends where the cue is.
- **Named moves**, read as moves the simulator knows (the card keeps the name; the editor writes back just the name):
  - **rang tang right/left**: allemande once, then the larks cross over by the left (beats − 2, then 2);
  - **eggbeater**: larks allemande right 1¾ while robins allemande left 1½;
  - **revolving door**: a star promenade halfway with the neighbor, then robins allemande right halfway (as Gaye's
    Groove writes it out);
    (Nicole: the larks are dropped off on the other side of the set. As part of a bigger move, a star promenade goes by its own
    words for who walks with whom, not by the heading; and a door that's only named has the robins' right hands in the middle.)
  - **waltz 1¼ around neighbors**: a two-hand turn 1¼;
  - **allemande ½ and a little bit more**: 5/8 (Rick Mohr: just past halfway, into a diagonal wave);
  - **balance the wave left and right**, **ones down the outsides one place** (a cast down one place),
    **stand still, let go hands and turn** (turn alone), Gaye's Groove's **walk diagonally right to join neighbor #2**.
- **Larks (robins) take partners / neighbors**: they bring that one back to their side of the set, like give and take
  without the step in ("long lines forward / larks take partners / partners swing").
- **Wordings**: "until larks meet …" says where a star ends, not who dances it; "3 places 7/8ths" is 7/8 of the way
  round; "with next neighbor and shadow" names who; "up and down" says which way; "then robins drop out" is a note;
  "robins chain, courtesy turn ¼ extra" is a chain.
- **The eggbeater's progression**: after "star left 7/8 until larks meet in a temporary long wavy line", the larks
  allemande with the lark they meet from the next hands-four. The move is right; the engine doesn't yet follow one
  role changing hands-fours on its own, so Eggbeater still doesn't progress.

Still not read (about 35 lines in 27 dances), by kind:
- **Whole-set moves of the top couple** (Virginia Reel and the like): sashay down and back, dip and dive, peel the
  banana, "ones down the outsides, followed by twos, threes…". These need figures for the whole set, not a hands-four.
- **One couple going around or between the other**: ones split the twos, wizard's walk, ones up the outsides, separate
  around one, arch and dive.
- **Squares**: heads go around two to form lines.
- **Sashay in and out** (a circle mixer).
- **One-off moves that want a demo**: invert the star, larks loop around neighbors with robins following, robins cast
  and loop, push back, slide across to an ocean wave, sliding doors, petronella and halfway more, mirror mad robin
  beak-to-beak, Doorbits' own revolving door, Galena's walk on to the next neighbor (an open question for Ryan).

## Basic vs Advanced settings

The engine always computes everything; the interface only decides what to show.

- **Basic:** the animation, the A1/A2/B1/B2 timeline, tempo, play/scrub, and red/yellow flags on the timeline where something is too fast, too abrupt, or reverses flow.
- **Advanced settings:** floor dimensions, every threshold, which checks are on, number and placement of lines, figures and checks between lines (e.g. lines too close together), per-dancer graphs of speed and acceleration over time.

## Stats for nerds (December 2026, Ryan's request)

A **Stats for nerds** button (next to Next end effect; in the ☰ Menu too) opens a dark panel over the floor (on a
wide screen it gets its own column and the floor moves over; on a phone it sits in the lower half). It is worked out
from the compiled dance alone, so it shows exactly what the engine did:
- **Now**: time in beats and seconds (at the Settings tempo, not the playback speed), the part, beat and bar, the
  figure as written and as read (`fig`, who, beats), how far through it, and the next one.
- **Status** chips for each dancer of the followed couple: in their hands-four or visiting another couple (from the
  figure's temporary hands-fours), waiting out at the top or bottom, dancing as ones or twos, puzzled (bump, lost,
  can't read), looking for their next neighbors (the last beats before neighbors change), each hand and who holds it
  (and how far the arm is stretched), standing still.
- **Measures** for lark and robin side by side: position, facing and heading (up the hall is north), speed,
  velocity, acceleration split into along-the-path and sideways (in g), jerk, spin (°/s and turns a minute), spin
  acceleration, nearest dancer, partners apart. These come from the dancers' paths a twentieth of a beat either side
  of now (numerical derivatives).
- **Graphs** of this time through: speed, acceleration, spin and partners apart (lark blue, robin pink; figure starts
  as ticks, parts labelled). A jolt where one figure hands over to the next can be ten times anything else, so the
  scale fits the usual range and says when a jolt is cut off. A key under the graphs says in words what each colour
  is and how to read them (Ryan found "everyone's average mint" obtuse): the white line is now, the faint lines are
  figure starts, and which way the spin graph turns. The values now aren't repeated on the graphs; they're in the
  tables above.
- *Room to read* (Nicole: "a little bit more space for readability"): roomier padding, line spacing and section
  gaps, slightly larger text, a wider column (490 px beside the floor), taller graphs with a clear gap under each
  title, and the measures grouped (where, speed, acceleration, spin, who's near) with space between the groups.
- **So far this dance**: metres walked, turns spun, top speed, peak sideways g, couples met as neighbors, dancers
  whose hands they've held.
- **Engine**: formation, set size, times through and length, where neighbors change (and whether the engine found
  that moment itself), this time's progression check, the difficulty level, the experience setting, the stage, the
  figure's temporary fours and hand-holds, warnings and puzzled moments by kind, compile time and drawing speed; and
  every physics setting (`P`).
With nobody followed, it describes the floor (made to look as good as the couple view, Ryan, December 2026): tiles
for now (dancers moving, average speed, the fastest and fastest spinner, the closest two, hands held, hands-fours,
couples out, puzzled); every dancer's speed as a pair of bars for each couple, in the order they stand in the set
(waiting couples faint, puzzled dancers amber; click a couple to follow them); running totals for everyone together
(distance walked, turns, changes of neighbors, bumps); and four graphs of the time through: speed and spin (everyone's
average and the top one), dancers holding hands, and the closest two dancers. **Copy JSON** copies a
snapshot of all of it. The panel updates about eight times a second while playing; the graphs and running totals are
worked out once per dance and couple.

**It stays put** (Ryan, December 2026: the list of what's happening pushed everything below it up and down). Status was a
row of labels that came and went. It's now a table, lark and robin side by side: dancing with, dancing as, each hand,
arm stretched, moving, looking for (next neighbors), trouble. Each line is always there, "–" when there's nothing to say. Lines whose words change have a fixed
height (`.fix`; `.two` for two lines, three on a phone), so nothing below them moves. Copy JSON still has full sentences.

## Build number (December 2026, Ryan's request)

Each version that goes onto the main page has a build number and date, shown at the foot of the ☰ Menu and the Help
window ("Build 45 · 13 December 2026") and in Stats for nerds (and its Copy JSON), so anyone reporting a problem can
say which version they saw. The number goes up by one with each pull request (`node tools/bump-build.js` raises it and
sets the date); it started at 45, after the 44 pull requests before it. A preview also names the commit it was made
from ("· preview of bd72952", with "+" when it has changes not yet committed), so a preview is never mistaken for the
main page's build.

## Figure vocabulary reference

contradb (github.com/contradb/contra, AGPL) defines these figure types, used here as a checklist for the figure library (vocabulary only; no code copied): allemande, allemande orbit, arch & dive, balance, balance the ring, box circulate, box the gnat, butterfly whirl, California twirl, chain, circle, contra corners, cross trails, do-si-do, dolphin hey, down/up the hall, figure 8, form long waves / a long wave / an ocean wave, gate, give & take, facing star, gyre, hey, long lines, mad robin, pass by, pass through, petronella, poussette, promenade, pull by (dancers / direction), revolving door, right left through, Rory O'More, roll away, slice, slide along set, square through, star, star promenade, stand still, swing, turn alone, zig zag.

## Games (October 2026)

**Dancer Bowling** (`games/dancer-bowling.html`) is a silly side project: its own page with a copy of the engine
(refreshed by `tools/fork-engine.js`). The pins are one line of three hands-fours dancing "111" in a loop, from
`Contra.compile` and `poseAt`. You drag anywhere to pull your gold dancer back (curving the drag adds spin, which
hooks the path) and let go. Rolling into a dancer:
- too hard (closing faster than 4 m/s): "oof!", −50, and they (and their neighbours, a little) are knocked aside;
- spinning the same way as a dancer who is turning (a swing or allemande, faster than 0.9 rad/s; a small arrow
  around them shows which way): "whee!", 100 × how many in a row this throw, and you're flung on in their direction;
  four in one throw is a STRIKE (+500);
- spinning the wrong way: "wrong way!", −20; otherwise "hi!", +20.
Coming to rest within 0.8 m of a dancer joins the dance: your dancer holds on to them for the rest of the game.
Ten dancers a game; the best score is remembered on the device. The camera follows the throw up the hall, so the
dancers are big enough to see on a phone.


**Dance cards (Gaye Fifer's idea, November 2026).** A third tab, Dance card, brings in a dance from a caller's card.
- Inside Claude (the published preview), "Take or choose a photo" sends the photo, shrunk to about 1600 pixels, to
  Claude on the viewer's own Claude account (the page's `sample` capability, with images). Claude writes the dance out
  in The Caller's Box layout and lists anything it couldn't read clearly; the viewer checks it beside the photo and
  presses Load dance. Nobody needs an API key; each viewer is asked once to allow it.
- Anywhere else (GitHub Pages) the photo button is hidden, with a link to the Claude copy, and the card can be typed in.
- Either way, `Contra.fromCard` writes out a card as written: the first line's title, formation (4x4, imp, Becket...)
  and author; part labels with the moves on the same line, split at semicolons; ditto marks; and, without beats, each
  part's 16 beats shared among its moves by how long each usually takes. `Contra.expandShorthand` writes out caller's
  shorthand (P, N, alle, B&S, F&B, R&L, dsd, W chain...; L and R at the start of a phrase are larks and robins, after
  a move left and right). The Text tab uses it too, for a line it can't otherwise read.

**Tour and help (Ryan, November 2026).** A first visit opens a quick tour of eight steps, each lighting up one part of
the page: the floor, playing, the part rows, the editor tabs, Dances, Checks and Help. It's remembered on the device and
doesn't open again. The ? Help button opens the full guide, a section for each feature, and can show the tour again.

**Heys: who starts, and the ricochet (Ryan, November 2026).** ContraDB writes heys as "larks start a half hey - lefts in
center, rights on ends"; the simulator only knew "larks pass left", so about 80 library heys were read as robins
starting by the right. Now the starter and the center shoulder are read from that wording. "Partners (or neighbors)
start ... rights on ends" passes them on the ends first; the pair coming in from the outside then pass in the center
(with everyone at the corners, the robins: to check with Ryan). A ricochet ("robins ricochet", "... second time"): the
pair reach out, touch hands at arm's length and bounce back where they came from, then follow each other's path, so the
hey stays whole for the others. After a half hey they are home again; two ricochets in a full hey end as an ordinary
hey (since December 2026 a full hey has one unless the card says "both times": see "Four moves cleaned up"). The editor's hey has a Ricochet choice (none, robins, larks). Clean dances 116 -> 118 (Five Long Years, Mad About You).

**Changing neighbors partway through (November 2026).** In a dance marked "⁋" partway through, couples find new
neighbors at that moment. A Becket dance doing that while partners are still across the set (out of a star, say:
Becket in the Kitchen's "star left 4 places ⁋") found nobody, because Becket couples were only paired side by side on
one side of the set; every couple was then sent out to wait and the floor froze from the second time through (44
library dances failed this way, 38 of them Becket). Now such a couple takes hands with the next couple one place along
the set, the one they haven't just danced with. And as a safety net in any longways or Becket dance, if no hands-four
forms at all, each ones couple takes hands with the nearest twos couple (preferring a new one) instead of everyone
waiting out: the floor no longer freezes (89 library dances did at some point; 6 Sicilian, four-facing-four and Becket
ones still do). Clean dances 118 -> 140.

**Progression: the dancer's intuition (Ryan, November 2026).** One rule replaces the formation-by-formation rules for
who dances with whom after the first time through, in longways and Becket sets. At every change of neighbors (the end
of a time through, or a "⁋" partway through), each couple takes hands with the nearest couple of the other role (ones
with twos) that they haven't just danced with, travelling past the couple they just danced with: their new neighbors
are beyond them, the way they faced them when they met (ones past their twos, twos past their ones; couples who met
level, as in a Becket, may go either way). As many couples as can be are paired, nearest first; a couple the moves
haven't brought to anyone new keeps dancing with the neighbors they have (the check reports it). In a dance that changes
neighbors partway through, the end of the time through is no change: everyone keeps the neighbors they have. The first
grouping still comes from the formation, which is what the formation means. Checked against the library first: the one
rule picked the same hands-fours as the old rules in all 272 changes of neighbors in the dances that worked. Clean
dances 140 -> 156; dances whose floor froze 89 -> 7. Next: the same idea for couples waiting at the ends, and the
dancers' experience slider (0% clueless to 100% knowing every rule, such as when to stay put in a double progression).

**Waiting at the ends, several changes, and the dancers' experience (Ryan, November 2026).** Couples out at an end, in
any longways or Becket formation, watch the set: they stand where the couple of the role they will come back as
stands in the nearest hands-four, one place further toward their end (in improper this comes out as switching sides; in
proper, not; in a Becket, on the diagonal or across, as the dance has it). In a dance marked "Progression: Double" (or
triple) every mark is a change of neighbors, and the end of the dance too if it is marked; at each change a waiting
couple moves one place (or not at all, where that is where they stand already). ContraDB's marks are not a reliable
count (Star Step marks two places for one progression), so this is only read when the dance says it is double or
triple. Settings > Dancers' experience (0%-100%, in steps of 25) sets how well the dancers read the progression; 100%
dancers still only follow the rules, they never rescue a dance whose moves don't progress (Ryan):
- 0% clueless: take hands with whoever is nearest (even the same couple), and stand still when out at the end.
- 25% beginner: look for new neighbors, the way they travel; when out at the end, switch sides.
- 50% intermediate: when out at the end, watch the set to see where their next role stands, wait clear of the set,
  and step into that place just before they're needed (December 2026: see "Waiting out at the ends").
- 75% experienced: also wait twice at the top of a triple minor.
- 100% expert: also know how far each change takes them in a double or triple progression.
A dance's progression difficulty (Checks; the library report) is the least experience from which every more
experienced floor progresses. In the library: 115 for beginners, 23 intermediate, 37 experienced (mostly Becket dances
changing neighbors partway through). It will be one ingredient of a star rating. Still to do: a known-good double
progression dance to test the expert level against (the library has none marked double).

**Long lines and couples at the ends (Ryan, November 2026).** When a time through starts with long lines (111), couples
waiting at the ends go forward and back with their line and switch sides afterwards, in the next 8 beats, instead of
crossing the set during the lines while holding hands with the dancers beside them. (In a dance too short to cross
after the lines before it comes round again, they cross during them as before.)

**Single file promenade (Ryan, November 2026).** Two moves. Around the hands-four: the circle's ring without hands,
each walking behind the next, facing the way they go, to the left (clockwise) or right, the named places. Around the
whole set ("whole set single file", "single file ... around the set"): everyone in each line, couples waiting at the ends
included, walks one loop of the set: along their side, round the end of the set, down the other side. A place is one
couple's spot along a side and going round an end is one place, so after whole places everyone stands on a spot again.

**My card box (Christine Merryman's idea, November 2026).** A caller's own dances, each on a virtual index card (cream
paper, a red line under the heading, blue rules, handwriting), in a library separate from the featured dances
(🗂 Card box, and in ♫ Dances).
- Kept on the device in the browser's database (IndexedDB), so a card can keep the photo it was read from; where that
  isn't available, in plain browser storage without photos. Dances saved the old way ("My dances") move in once.
- Cards come from the dance on the floor ("Add the dance on the floor", or "Save to my card box" in ♫ Dances, which
  saves back onto its card a dance opened from the box), from the Dance card tab (typed or read from a photo, with the
  photo kept), or from a text file (one dance or many, separated by =====).
- Search (title, choreographer, type of dance, moves, tags, notes); sort by newest, title, choreographer, type of
  dance, the caller's difficulty, flow, or the simulator's progression difficulty (worked out in the background);
  filter by type of dance, choreographer or tag.
- A big box stays quick (Ryan, December 2026: after importing 400 dances, tapping a card did nothing for minutes).
  Each card's progression difficulty takes the engine up to half a second, and the whole box used to be drawn again
  after every one, so the card being tapped was replaced before the tap landed. Now it is worked out in a background
  worker (its own copy of the engine), only that card's "Progression" line changes when it arrives, and an import
  saves all its cards in one go. Where a worker isn't allowed, it is worked out on the page in the gaps while nobody
  is tapping. A card's lines are remembered, so searching a big box redraws it quickly.
- A card opens full size (or as its photo), with the caller's difficulty and flow (1-5 stars), tags, notes, Dance it,
  Export this card and Delete.
- Export: one card, or the whole box in one file, as text in The Caller's Box layout with extra lines for the card's
  ratings, tags and notes ("Difficulty: 3", "Flow: 4", "Tags: ...", "Notes: ...", "Added: ..."), which import reads
  back; the rest of the simulator ignores them. Inside Claude, files are offered through the page's downloads
  capability; elsewhere as an ordinary download. Photos stay on the device.

**Folk Dance Simulator; Now playing; backing up the card box (Ryan, November 2026).** Renamed from Contra Dance
Simulator (it does English country dances, squares and more). The top bar says "Now playing: <title> by <author>".
The card box says plainly that cards are kept only on this device, in this browser, and offers "email a backup to
yourself": on a phone the share sheet offers the backup file to Mail; elsewhere the file is saved and a new email opens
saying which file to attach (a few cards go straight into the email). Each card can also be emailed on its own. Help
explains backing up and getting cards back with Import.

**Phone-friendly, and the Caller view (Ryan and Christine, November 2026).** Christine was overwhelmed opening the
simulator on her phone: the floor and Play were buried under buttons, expert controls and a 100-move list. On a phone
(640 px wide or less) it now opens for watching:
- one ☰ Menu instead of six buttons (Dances, card box, Caller view, Edit this dance, Read a dance card, Checks,
  Settings, Help, References), with the checks as one coloured dot beside it;
- a play bar fixed at the bottom of the screen (◀ Play ▶, the part and beat, the move);
- the expert playback controls (loop, hands, journey, next end effect, times through) behind More ▾;
- the editor behind ✎ Edit this dance;
- the floor's own "where" line hidden (the play bar says it) so the dancers draw bigger;
- a four-step tour (welcome, the floor, the play bar, the menu).
Everywhere, the move list starts folded: the most common moves, the groups closed until tapped or searched. On a
computer, References moved into Help (and the check counters drop their words below 1440 px) to keep the top bar on
one line.
Caller view (🎤): the dance on a big index card as a caller reads it, the line being danced highlighted and the next
marked; beside it "Now" and "Call next", with the beats until it, lighting up in the last few beats (up to 4, or half
of a short move), when a caller gives the call. Play, step and speed are the floor's own.

**The sample dance is 3, 33-33 (Ryan, November 2026).** A caller pointed out that "111" by Chris Page remixes 3, 33-33
by Steve Zakon-Anderson (CDS News, January 1993; on ContraDB as dance 203; the original at the Cambridge Folk Club's
contra pages). The original is now the dance on the floor at first and the first featured dance; 111 follows it, and
both are credited in References and thanks. Its "1st, 2nd, 3rd neighbors" are read as neighbors along the set: at the
start of each time through, a dancer's 1st neighbor is their hands-four neighbor on their side, and their 2nd and 3rd
are the next dancers of that role along their side, on past the 1st (couples waiting at the ends aren't in the chain; but see "The chain wraps round the ends of the set" below).
A line naming 2nd, 3rd or 4th neighbors pairs dancers that way, across hands-fours; anyone whose neighbor would be past
the end of the set waits for the chain to come back. Before, 2nd and 3rd neighbors were read as the same neighbor, so a
lark pulled by one robin back and forth instead of chaining down the set past three.

**The chain along the set, every time through (Ryan, November 2026).** On the 2nd, 4th ... times through of 3, 33-33,
with couples waiting at the ends, the box the gnat paired 3rd neighbors who were 3 m apart: dancers without a 2nd
neighbor had stood still while the rest of the chain moved on. Now the chain is followed as dancers follow it, rather
than by counting: from the start of the time through, each dancer's place along their side and the way they're going
(toward their 1st neighbor); a pull by passes them on; at the box the gnat everyone turns back the way they came; at
each step two dancers of opposite roles, next to each other and coming toward each other, take hands; anyone with
nobody coming waits for the chain to come back. Couples waiting at the ends switch sides quickly (in 4 beats, while
the 1st neighbors balance) and join the chain where it reaches them. Following a couple (tap a dancer) lists their
1st, 2nd and 3rd neighbors this time through, and tags those dancers on the floor ("1st", "2nd", "3rd", blue for the
lark's neighbors and red for the robin's).

**111 stays the sample for now (Ryan, November 2026).** Until a caller has checked 3, 33-33 in the simulator, 111 is
the dance on the floor at first; 3, 33-33 is the next featured dance. The Dance card tab's example card is now
3, 33-33 in caller's shorthand, with counts: a count after a move on a card, "(4)", is its beats (the rest of the
part's 16 are shared among the others), and a swing on its own counts 8.

**The move card on a phone, while watching (Ryan, November 2026).** The move card lived inside the editor, which a phone
folds away until "Edit this dance", so tapping a move in the part rows only dimmed the screen. On a phone the card now
lives outside the editor (it slides up from the bottom on its own anyway), and comes back into the editor on a wider
screen. And the click a phone sends after the tap that opened the card, where the finger was, no longer lands on the
card that just slid up under it (it could open Explore by mistake).

**The floor on a phone, and zoom (Ryan, December 2026).** On a phone the set is tall and narrow, so the floor was sized by
its height and about half its width went unused: on an iPhone 13 the dancers were 28 px across. The phone floor is now
taller: up to 1.28 × its width, and no more than the screen less what's above the floor and the play bar (dancers 36 px on an iPhone 13).
That limit uses the phone's own screen height as well as the window's: Ryan's first try filled "the window" (100dvh),
and on his phone, where the page sits in a frame as tall as the page, that ran past the bottom of the screen. ＋ and −
on the floor (every screen size) zoom in up to 4×, at most to the width of the set (＋ greys out when it can't go further: one step on a phone); zoomed in, the floor shows the
followed couple, or the middle of the set, and dragging it moves along the set (a drag never counts as a tap on a
dancer). The key and the band label hide while they would sit on the dancers. The zoom is remembered on the device
(`contra.zoom`).

**One coherent layout: Dances, Watch · Call · Edit, and ☰ (Ryan, December 2026).** What you could do with a dance had
spread over seven places: ♫ Dances, 🗂 Card box, the editor's Dance card tab, Text, 🎤 Caller view, and Checks,
Settings and Help each on their own button; two places to choose a dance, two to read a card photo, and the Caller
view looked like a window when it's really a way of using the page. Now there are three ideas (this replaces the
buttons described above):
- **Dances**, opened by tapping the dance's name at the top ("Now playing: … ▾"): one window, three tabs. *Featured*
  (the built-in dances, on index cards like the card box's), *My card box* (as before), and *＋ Add a dance* (read a
  card from a photo or typed in, which was the Dance card tab; start from scratch; paste a dance written out; import a
  file). It opens on the tab you last used. ☆ beside the name saves the dance on the floor to the card box (★ when it
  came from a card). *Check many dances* is a testing tool, so it moved to Settings › Advanced.
- **▶ Watch · 🎤 Call · ✎ Edit**, a switch beside the name: the same dance, used three ways. Watch is the floor alone
  (the whole width on a computer); Call puts the caller's card beside the floor (in place of it on a phone; the card
  scrolls itself, never the page), playing along with the floor's own controls; Edit puts the editor beside the floor
  (below it on a phone). Remembered on the device (`contra.mode`); a phone starts on Watch, a computer on Edit.
- **☰ Menu** on every screen: Dances, Checks, Settings, Help, References. On a computer the Checks lights stay at the
  top too, as the phone's coloured dot does.
- Ryan found the dance's name alone didn't say "the dances are here", so a **♫ Dances ▾** button now sits beside it
  (outlined like the editor's "Change ▾"); the name still opens Dances too.
- In a narrow window (under 1000 px, such as Claude's side panel on a computer) the page is in one column, and Call
  and Edit only added the card or the editor out of sight below the floor, so Ryan found the switch "non-functional".
  Wherever the page stacks, the switch now stays pinned at the top, Call puts the card above the floor, and Edit
  scrolls down to the editor.


**Two figures at once, and how a swing ends (Ryan, December 2026).** The Caller's Box writes figures danced at the
same time with `||` ("Women balance long wave in center || Men shift left", in Will Mentor's Robins on a Wire). A line
like that is one figure in the dance, the first, carrying the others `with` it; each is planned from where everyone
stands, and each dancer dances the one that names them (or, when it names nobody in particular, the one that moves
them). "While" reads the same way when both sides read as figures ("Robins allemande right while larks shift left").
In the editor such a line is changed as its text. "Larks shift left" shifts the larks alone. Pasting from The Caller's
Box keeps only the words of its glossary links, and "N2" (the second neighbor met) marks where neighbors change.
A swing ends with the robin on the lark's right, both facing across into the set, unless the line says otherwise:
before, its last moment turned the couple toward whatever the next figure wanted (a lark facing the wall, ready for a
chain's courtesy turn); now only a slight turn (under 45°, as into a ring), and the next figure turns them from there.
Robins on a Wire runs and progresses; its couples at the ends still come back in awkwardly in the second time through
(the end robin is left in the middle wave while her partner shifts out), so it is tested from `tests/` until they do.

**Starting in waves (Ryan, December 2026).** Three starting formations put an improper set in waves before the dance
begins: long waves with larks facing out (neighbors' right hands), long waves with robins facing out (left hands), and
short waves across the set with the robins in the middle. The simulator dances the wave from improper, unseen, and
starts there; the hands-fours are the ones they stepped into the waves from. Dancers already standing one place apart
on the sides keep their places when told to form long waves (everyone in a long wave holds hands on both sides, so
the named hand is held with whoever is on that side); a dance starting in short waves that ends by forming them again
forms them with the new neighbors. New neighbors in a short wave stand level with you across the line: what tells a
dancer they've moved on is that the hands-four as a whole is a place further along the hall.


**Keeping changes safe (Ryan, December 2026).** A dance that's on a card saves its changes onto the card as you edit,
a moment after the last change (Settings › My card box, on unless turned off; the line under the editor says
"saving…", then that changes are saved as you edit). Before another dance takes the floor's place (a featured dance,
a card from the box, a card read in, New dance, stepping through Check many dances), changes that aren't saved
anywhere are asked about: *Keep editing*, *Don't save*, or *Save* (onto its card, or to the card box as a new card).
On a card that saves as you edit, a change still waiting is saved at once instead of asking; a dance just read from a
card isn't kept anywhere yet, so leaving it always asks. Each dance opened starts its own undo history, so undo can't
bring a different dance back onto a card.

**Waiting out at the ends (Ryan, December 2026).** "When a couple progresses to the top or bottom of the set, have them
arrange themselves facing down (if at top) or up (if at bottom) ... stay out of the way of active hands-four ... move
into position about four counts before they're expected by the couple coming at 'em."
- At the start of its wait a couple steps out of the way, a little beyond the spot where it will come back in (0.6 m;
  at first a whole place, which Ryan found "comically far out"), and stands side by side facing into the set: down the hall at the top, up the hall at the bottom.
- Each dancer stands on the side of the set they come back in on (Ryan: "yes"). In an improper set that's the lark on
  the right at the top and on the left at the bottom, as seen with the band at the top; in a proper set the lark is on
  the left at both ends. Partners who come back in one above the other on one side (a Becket set, or a dance that
  changes neighbors partway through after a slide along the set) stand as a couple does, the robin on the lark's right.
- They walk into their place over the 4 beats before they're needed: when the hands-fours next change and the couple
  coming down (or up) the set meets them, at the start of the next time through or partway through (Butter, Gaye's
  Groove, Becket in the Kitchen); or earlier if a figure reaches along the set to them (3, 33-33's chain: there they
  switch sides in the first 4 beats, as before, since there's no time to wait clear).
- While waiting they just wait: no partner swing (Ryan: "just wait").
- They still go forward and back with their line in long lines at the start of their wait (Ryan: "have them join"),
  and walk down the hall and back with the lines first, then get out of the way. A couple already waiting clear of
  the set doesn't join long lines. A couple waiting at the bottom also walks down ahead of the lines when the lines go
  down the hall and stay there a while, and back up with them. (A turn at the bottom written as a move of its own,
  "down the hall, turn as a couple", no longer stops the waiting couple walking with the lines.)
- In a triple minor, a couple at the top that waits twice stands where it is through the first wait and gets out of the
  way for the second; with two couples waiting at one end, the one getting out of the way goes beyond the other.
- Beginners and clueless dancers (Settings › Dancers' experience below 50%) behave as before: they don't know to get
  out of the way. Squares, circle mixers, Sicilian circles, Tempest and four facing four are unchanged.
- The floor grows to show the couples waiting beyond the ends, so on a phone the whole set is drawn a little smaller
  (＋ still zooms in).
- Across the 402 ContraDB dances: dances that progress and have no bumps or lost dancers 209 -> 212, dances with a bump
  130 -> 106, dances with someone lost 193 -> 190; none got worse. Butter still needs intermediate dancers;
  Becket in the Kitchen works for beginners (an intermediate dancer used to get lost there, which was a
  mistake in the simulator, not in the dance).

**Every pair swings at the same pace (Ryan, December 2026: "why some dancers swing slower in Butter").** A swing turns
the whole number of times nearest the dancers' usual pace (Settings › swing speed) that still ends them where they
should be. In Butter's neighbor swing the two nearest choices are almost equally near, 2½ turns or 1½ in 8 beats, and
the couple just back in from waiting at the top starts a few centimetres differently from everyone else, so they took
1½ while everyone else took 2½. Now a near tie always goes to the brisker choice. Across the 402 ContraDB dances,
dances with a pair swinging a turn faster or slower than the rest 100 -> 18 (all but one of those already lose their
place, so their dancers start the swing from the wrong spots); nothing else changed.

**The chain wraps round the ends of the set (Ryan, December 2026).** "The 2nd and 3rd neighbors should be looking for
the neighbor who is out; importantly, a partner can be a neighbor in this context. This means that pull by movements
can cause wrap-around effects in the set." The dancers of each line now stand in one loop for a chain along the set
(3, 33-33): down one side and up the other. A dancer reaching an end with nobody further along their side wraps round
it and takes hands with whoever is at the end of the other side, across the set: in the first time through of 3,
33-33, the couples at the two ends pull by their own partner across the end at the 2nd neighbors, and the 3rd
neighbors' box the gnat wraps the same way. Couples waiting out at the ends are in the loop: they pull by each other
to switch sides in the first 4 beats (the 4 beats before the 2nd neighbors come to them) and then dance every step of
the chain. Before, anyone with nobody further along their side stood still: 8 of 12 dancers during the first box the
gnat. Now nobody does, for any size of set. (Other dances that name 2nd and 3rd neighbors for allemandes or swings,
such as Four Have Sprung and Dar Trek, aren't followed as a chain yet.)

**Moves we know, written another way (Ryan, December 2026).** "Look at other moves that might include variations on
moves that we already have, but are slightly different." From the shared ContraDB dances, these now read as the moves
they are: "right left grand" (grand right and left), "star-thru" (star through), "left shoulders around" (shoulder
round), "robins forward and back" (the robins only, as "robins to the middle and back" already was), "larks to the
center" on its own (they walk in) and "larks go back" or "back out" (straight back to their side, or out to the ring in
a circle), and an allemande that doesn't name a hand ("handy hand allemande", ContraDB's blank "allemande ____"): by
the handy hand, the one on the side the other dancer stands, as each faces (right when it's even).

**No extremely fast hand holding (Ryan, December 2026).** "In Trip to Brown the couples that are out alternate hands
very rapidly. Can you write a check that prevents extremely fast hand holding?" Two causes, both fixed. Hands held
"by the nearer hand" were chosen afresh at every moment, and two dancers nearly face to face (the couple out at the
end, crossing the middle to switch sides) are about as near by either hand, so the hand flipped many times a beat. Now
each hold takes the hand that is nearer most of the time it is held, once, and a dancer holding two people at once
gives them a hand each. And a touch in passing (a pull by in a grand right and left, a hand in a hey) could be held for
a tenth of a beat; now every hold lasts at least a beat (taking hold and letting go included), within its figure.
Couples waiting out at the ends aren't joined into a long wave in the center. The check (tests/run.js) watches every
hand in every test dance a tenth of a beat at a time: once a hand takes hold of someone it holds them at least half a
beat. In the shared ContraDB dances, 130 of 402 had such quick hands somewhere; now none do.

**Facing star (Ryan, December 2026).** "It's similar to a hands across star, but with either neighbors (or partners)
facing each other. Because of this, larks and robins use different hands and different roles will have different
forward and backward directions of travel. The overall behavior is similar to a regular star for the sake of the
simulator... In addition to the hands held in the middle, the outside/free hands hold with the dancer being faced. In
caller notes, this can be specified as CW or CCW or larks/robins walk forward. Options: Direction: Larks forward OR
Robins forward." Built as its own move (`facingStar`). It goes round like a star, everyone the same distance from the
middle. The role walking forward faces the way the star turns and the other role backs up, each pair 60 degrees apart
round the ring looking straight at each other. Turning clockwise, those walking forward put their right hands in and
those backing up their left (counter-clockwise, the other way round), and each holds their free hand with the one they
face. Read from: who walks forward ("larks walk forward"; "robins … backing up" means the larks walk forward), which way
("clockwise", "CCW"; or from a hand in the middle: "robins putting their left hands in and backing up" turns clockwise).
With no way given, it turns so that the dancers named face each other ("neighbors facing star"), else clockwise. The
move editor asks who walks forward, which way, and how many places.


**Walking forward out of a wave (Nicole and Ryan, December 2026).** Of the ContraDB dances that run cleanly but never
progress, the biggest group moves on by walking forward out of a wave ("walk forward to ⁋", "step forward ⁋", a Rory
O'More in long waves). Fixed: a walk on to the next wave changes hands-fours after it, even in A1 (before, a mark in A1
counted only on a move along the set like a slide or a pass through); "form an ocean wave & balance - … hands and walk
forward to ⁋" is formed, balanced, then walked out of (the walk used to be danced before the balance and pulled back
into the old wave); "step forward ⁋" is the walk on, not one step; a "(0) form an ocean wave … next neighbors" after
the walk or a Rory O'More isn't folded back into the move, since the move itself takes them to the new neighbors; a
Rory O'More in long waves takes the dancers at the ends of a hands-four on into the next one; and a box circulate from
long waves (Rory S'More) keeps them long waves, the crossers facing out on the far side. Six of the eight dances in
that group now progress (Evanesce, The Winter Storm, The Fabulous Couple, The Big Bicep, Rory S'More and its variation).
Still not: Summer of '84 (the wave after the walk is made with shadows, and partners meet again only at the swing)
and Apples and Concord Grapes (long waves turn into short ones between two Rory O'Mores).

**When neighbors change: find where the dance works (Ryan, December 2026).** Ryan asked that the engine understand
progression in general instead of being patched dance by dance. *Who* the new neighbors are already comes from where
the dancers stand (the dancer's intuition, above). *When* they change still comes from the card: the ⁋ mark, or a move
that takes them along the set. Telling the moment from the floor alone was tried and dropped: in evenly spaced lines a
couple standing between two others looks the same whether they have moved on or not, and a neighbor swing swaps
couples inside the four, so a pure "watch where they stand" rule broke 42 dances that worked. The rule now: when, as
written, a single-progression longways or Becket dance doesn't bring everyone one place along, the engine tries every
other moment to change neighbors (after each figure, or at the end of the time through), on a small practice set. It
keeps a moment only if everyone then ends up one place along, nobody bumps more than before, and nobody has to rush
(no faster than 1.8 m a beat, which nine in ten of the dances that already work stay under, unless the dance as
written is already faster). Of those it takes the fewest bumps, then the latest moment, since dancers stay with their
neighbors until they are done with them. The Checks list says so ("as written, the dancers don't move on to new
neighbors, so here they change neighbors after …"), so a caller can fix the card's mark. The rule knows no dance names,
figure names or wording: it only watches where dancers end up. The search is worked out once per dance and remembered;
a dance where no moment works costs about a second the first time. ContraDB library: dances that run cleanly and
progress 229 -> 288 of 402, none broken.

**Formations made with whoever is there (December 2026).** A wave formed at the end of a move ("walk forward to ⁋ /
(0) form an ocean wave … next neighbors") used to be made with the old hands-four, so the engine had a wording
exception: after a walk on, a Rory O'More or a slide, a wave naming "next neighbors" wasn't folded into the move. Now,
when the neighbors change straight after the move, the wave is made with the new hands-fours, worked out from where the
move leaves everyone (the same dancer's intuition as at the change itself), and the exception is gone. Likewise "a dance
that starts in short waves and ends by forming them again" became the general "a wave formed as the last move of the
time through is formed with the new neighbors, since the next time through starts in it". Tried and kept, since each
still does work the general rules don't: marks in A1 count only on a move along the set (without it 12 more dances need
the fallback); "next neighbors" on the following figure says where the change is (removing it helps 4 dances and hurts
5); "walk to the next neighbor ⁋" is the move on itself; the zipper's two changes (a double progression, which the
fallback doesn't cover); and Gaye's Groove's "N2". ContraDB library: unchanged at 288 of 402, and Chuck the Budgie now
works as written instead of through the fallback.

**Outlining the temporary hands-fours (Ryan, December 2026).** "Take another look at the code that draws a box or
parallelogram around each temporary hands four." The outlines used to be dashed rectangles fixed where each hands-four
stood at the start of the time through: they didn't move with the dancers (a star, a slide or a hey left them behind),
and a visit to other neighbors (Gaye's Groove's waves with the 2nd and 3rd neighbors) was still drawn round the home
hands-four, stretched across two waves. Now:
- *Who*: the engine records, for every figure, who it has dancing together (`fours` on each call): a hands-four whose
  dancers stay within it is that hands-four; where dancers reach into another (2nd or 3rd neighbors, a diagonal, a wave
  across two hands-fours, read from the hands they hold) the fours are the ones they make there, and pairs dancing
  outside their own hands-four go with the nearest such pair. Whole-set figures (long lines) keep the hands-fours.
  (Fixed after Ryan watched 3, 33-33: "it's drawing polygons across the entire set.") Dancers a figure names
  together but who are in different places (larks and robins meeting their 3rd neighbors at opposite ends) are
  split into the lots actually dancing near each other (within 2 m at the start, middle or end of the figure); a
  couple waiting out at an end joins in when someone in the set dances with them (3rd neighbors in a short set); and
  anything stretched more than 3.4 m along the set (a long wave down the middle, a pull by on a long diagonal) isn't
  a hands-four, so it isn't drawn, as long lines aren't.
- *Where*: each four is a rounded outline round where its dancers are at that moment (averaged over two beats either
  side, so it drifts gently rather than jiggling with every swing), so it travels with them.
- *Quiet* (Ryan: the first version, in the accent green with a shaded fill, was "visually very distracting" while
  watching; the thin line that followed was still too much): no line at all, just a faint shade of the ink round
  each four, a touch deeper on every other one along a line so you can tell where one ends and the next begins.
  Settings › How it looks › *Show the hands-fours* turns them off.
- *Changes*: when the next figure puts dancers with someone else (a change of neighbors, or a visit), the old outlines
  fade out and the new ones fade in over the last 2 beats of the move that takes them there. The "out" labels beside
  couples waiting at the ends stay put as before.

## Calling from a phone (December 2026)

Ryan found the card view hard to use on a phone. The card in Call view couldn't scroll (its lines were clipped
inside it), so by A2 the line being danced had dropped below the screen, and on a small phone no line showed at
all. Now the card itself scrolls and keeps the line being danced in the middle. On a phone the "Now" box is
dropped (the highlighted line, and the play bar, already say it) and "Call next" is a slim strip above the card,
so most of the screen is the card. A card opened from the card box fills the window, without the box's buttons,
search and backup note above it (they come back with ← All cards), and its title wraps instead of being cut off.
`tests/editor-browser.js` checks the line being danced stays on screen on an iPhone 13 and an iPhone SE.

## Christine's cards (December 2026)
Christine, a caller, sent photos of four of her cards in her own shorthand. Read through ＋ Add a dance, all four now run as written: nobody is puzzled, and each one moves on to new neighbors where it should.
- **Shorthand** the card reader now writes out: `R sh R` (right shoulder round), `C L 3/4`, `LLs`, `PS`/`NS`/`S`, `1x`/`2x`, `Ns`/`Rs`/`Ls`, `allo`, `Cal. twirl`, `Bal.`, "L allemande" for larks, a trailing "partner" moved to the front, and "Eight Years and Still Swinging by Bob Isaacs" split into title and author. A part with two lines and no beats written gets 8 and 8; balances keep 4.
- **Becket without a direction** is tried clockwise first; if it only works with a rescue and counter-clockwise works as written, it is read counter-clockwise, with a note (Eight Years and Still Swinging: the next neighbor is on the larks' left).
- **Down the hall from the sides** (Cascades): each couple wheels so the robin is on the lark's right; a California twirl "to face new neighbors" is with partners.
- **Marching** (March of the Coffee Zombies): "march 3 places clockwise" is single file, hands free; "step into a wave of 4 (PR, LL)" ends in that wave.
- **Zombie Walk**: "until robins stand left shoulder to left shoulder in the middle" ends a move with them there; the oval round the whole set with robins in the center is two ovals, each role its own way round; "Return" retraces the move before; "new neighbor" right after a pass through up and down, in A1, is where the neighbors change.
- In the library of 402 ContraDB dances, Cascades-style down the hall made nine more dances work cleanly; Stoolie's Jig and Fan in the Doorway, which had worked only by chance (with many bumps), now get lost; neither is Christine's.

## Fewer bumps (December 2026, Ryan's request)
A census of every bump in the 402 ContraDB dances (each pair of dancers closer than 0.32 m, the move, and whether they were in one hands-four or waiting at an end) showed that most bumps are not near misses but dancers sent to the wrong place: 60 of the 84 dances with bumps were also lost, and many bumps were two dancers on exactly the same spot at the end of a move. Three causes fixed:
- **Proper contras** read "neighbors" the English way (the same role beside you), so two larks swung each other (Pecan Pie). A dance with swings, or with ContraDB's gentlespoons and ladles, is a contra: a neighbor is the opposite role in the other couple.
- **Two couples swinging at once** each picked a side alone and could both pick the same side, ending on the same spots. They now decide together; if both want one side, the way round with the least walking wins (`swingSideOf` and planOne).
- **Up the hall** from anywhere but a line (straight after a partner swing) now forms the line first, as down the hall does, so the bend into a ring gives everyone their own place.
Library: dances with bumps 81 → 68, lost 104 → 96, clean 298 → 306. Rhonda's Reel now gets lost: its "end swing with 1s in center!" isn't modeled, and it had only worked with dancers overlapping. Tilt-A-Whirl likewise only looked right with dancers on top of each other.
Still to do: a couple waiting at an end can step in on top of a couple progressing up to it (Boys From Brooklyn, with zig left zag right), and the "shadow" right after a partner allemande ¾ in Rusty Frame.

## Lost dances (December 2026, Ryan's request)
A census of the 96 ContraDB dances whose dancers don't end where the progression puts them (`lost`), comparing each dancer's place after the first time through with where it should be, found the biggest shared cause: **swings finishing on the wrong side of the set.** A swing from straight across the set, or from beside each other, can finish on either side; the engine guessed (the lark's side, or the nearer side), and in 24 lost dances flipping one swing made the whole dance work. No fixed habit is right: "always the robin's side" fixed 14 and broke 15 others, because which side is right depends on how the dance flows on.
- **Dancers' intuition about swings.** Dancers who know the dance finish a swing where the dance carries on. When a dance doesn't progress as written, `compile` now first tries finishing its least certain swings on the other side (one, then two; `swingSure` records how clear each swing's side was), keeping the one with fewest bumps and no sprinting, before trying a different moment to change neighbors (the older rescue). The Checks say which swing (an info line), and `c.swingFlip` holds it. "Becket" with no direction still prefers the direction that works as written over one that needs a swing flipped.
Tried and held back:
- Snapping every swing back onto the set's even places (to undo half-place drift after a dolphin hey or a box circulate) fixed four dances but broke four others, pulling couples out of place in the middle of a trip down the hall; the drift is better fixed in the figures that cause it.
- Reading old-style active couple figures literally ("ones down the outside and turn alone", "ones up the center and cast off": only the ones go, the twos stand; today these are read as everyone going down the hall, or as a turn alone, or not at all). It fixed Hull's Victory but broke Jefferson's Remorse (where the ones must stop beside the twos for "twos gate ones"), Speed the Plough needed a rescue, and Chorus Jig bumped more at the foot of the set. Where the ones stop coming back up the center depends on what follows; worth another try with that in mind.
Library: lost 96 → 75, clean 306 → 327, dances with bumps 68 → 60.
Still to do: drift from a few figures (box circulate, dolphin hey); contra corners in a duple dance (Chorus Jig); shadows in Becket dances (Happy Trails, Write Triangles).

## Progression words inside moves (December 2026, Ryan's request)
Many cards say where the dancers go next inside a move: "petronella spin left, face next neighbor", "promenade left diagonal and face new neighbors", "robins roll away partners right to left to new lark", "butterfly whirl (shift left to next couple)". Ryan's point: these are explanations, and read carefully they say exactly what happens. Each is now read for what it says about the movement, not just as a mark.
- **Words that send dancers on** (`SENT_ON`: "to/face/meet a next or new neighbor, lark, robin, couple, wave…") mark the change of neighbors like ⁋ does, and count in A1 too when they are the dance's only cue (a later mark or "next neighbors", as in A Different Bride, still means the A1 words name whom they meet at the start of the time through).
- **Petronella to the left** goes one place to the left (clockwise), spinning the other way (The Wrong Way, whose title is the point).
- **Promenade across on a diagonal** goes across and one place along, toward that side as the couple faces across, to the new neighbors there.
- **Roll away "to a new lark"**: the roller stays and the one rolled goes on past them to the far side, where someone new comes to the roller's side (a plain roll away is a swap, and two in a row undo each other).
- **A slide in brackets** ("(shift left to next couple)") is danced at the same time as its figure, by the same dancers: the slide adds to the figure's path (in `planCall`). A couple waiting out at an end just slides.
- **Butterfly whirl** turns the couple until they face into the set, lark on the left: usually half a turn, once round when they already face in.
- **A Becket label that disagrees with the moves.** When a Becket dance doesn't progress the way its label says but does, as written, the other way round, and no move names a direction ("slide left", "clockwise"), it is danced the way the moves go, with a note in Checks (Carrot Cake and Candles says counter-clockwise but its left-diagonal promenade goes clockwise). With a move that names the way, the label stays (something else is wrong there).
Library (402 ContraDB dances): The Wrong Way, Carrot Cake and Candles, Winter Slide, Whirl-A-Way and Silver Lining now progress as written; none that worked broke. Lost 75 → 70, clean 327 → 332. The Menagerie briefly worked along the way, through a half-turn whirl and a direction flip cancelling each other out; with the whirl right it is back to not progressing, now with bumps (it was already lost).
Looked at, not done yet: "walk forward to next neighbor" from a wave across the set (Passing Through) and "allemande ¾ then turn away to new neighbors" (Spider Jive) need an allemande that ends side by side, as in a wave, rather than facing each other; "larks find new larks" (Snake in the Garden) is a cue line, and cues are dropped before the engine decides where neighbors change.

## Promenades keep couples together (December 2026, Ryan's request)
Ryan: nobody may pass between two dancers promenading, because their hands are joined (in Nothing Works and We Don't Know Why the larks walked straight through the neighbor promenade). A check now looks at every promenade: does anyone's path cross the line between the two joined dancers while they hold hands? Before: 34 of the 402 library dances had someone walk through. Now: none, and none of the dances in `dances/` (a test in `tests/run.js` keeps it so, with three made-up dances that failed before).
- **Promenade across the set**: partners come in shoulder to shoulder (half a metre) for the walk and open out again in the courtesy turn. The two couples pass each other by the left, each bending out to its right far enough to clear the other couple completely.
- **Next to the next hands-four**: the bends stay within the group's half of the room between it and the next group (crossing too), and when the hands-fours stand close, partners squeeze closer (down to shoulder to shoulder).
- **On a diagonal** the couples already pass each other a place apart, so they don't bend.
- **Neighbors facing across** ("partners swing, face across; neighbors promenade"): the neighbors meet in the middle and turn half way round as a couple, close together, opening out only at the end so they don't sweep into the next pair.
- **Stepping aside** (when two dancers come closer than a body's width, they ease apart): two dancers holding hands in a promenade step aside together, as one.
Library: no dance progressed differently; bumps fell in Kimmswick Express (84 → 72) and Eggbeater (10 → 8).

## Nobody walks through joined hands (December 2026, Ryan's request)
The promenade check, widened to every hand hold: does anyone's path cross the line between two dancers while they hold hands? Walking under an arch (arch and dive, thread the needle, anything "under") is allowed. Before: 73 of the 417 dances (library and `dances/`) had someone walk through; now 39, and only 10 of those otherwise work (the rest don't progress or have bumps, so their dancers are in the wrong places to begin with). The test in `tests/run.js` now checks every hold.
- **Two couples swinging at once** (or two pairs allemanding): each pair's swing was planned on its own, so when both couples change sides while swinging they went straight through each other. Now (`keepSwingsApart`) each couple, swinging as one, curves round the other, passing by the left, keeping their swings a body's width apart (allemandes, slower and at arm's length, a little closer). Also for two moves danced at once ("larks allemande left || robins allemande right").
- **Hand holds drawn when they're really held**: a swing from when the two have come together (15% in) until they open out; an allemande from a fifth of the way in. A circle "with no hands" has none.
- **Long lines forward** never go past the middle: lines that start close in (just out of a swing) step only as far as leaves a body's width between them.
- **Down the hall and bend into a ring** now bends: at the bottom the ends come forward and the centers back up until the four stand in a ring facing in (30 library dances say it). The hands down the hall are with whoever is beside you in the line, in the line's own order.
Library: Partner's Delight and The Menagerie now progress (clean 332 → 334, lost 70 → 68); bumps gone from Alternating Corners, Trip to IHOP, Here There and Yonder, Attleboro Reel, and fewer in 9 others. Slightly more bumps in two dances that already don't progress (Rhonda's Reel 18 → 26, Which Side is Up? 68 → 70).
Tried and undone: choosing afresh, at each close pass, which side two dancers step aside to (it fixed one swing but added bumps across the library; keeping the swings apart made it unnecessary).
Not done yet (dances that otherwise work): moves that combine several things in one line (Cosmos, Azure Aster: "allemande while robins pause, then follow your neighbor across"), a wave formed in the wrong order (Across the Ohio), a ring forming straight from a slide (Entangled in Monte Carlo), a ricochet hey (Bobbin' Robin), corners turning as a couple (Stoolie's Jig), contra corners (Contra Corners Special), and roll aways with extra rolls (Roll Away, Silver Anniversary Reel).

## More lost dances found their way (December 2026, Ryan's request)
Traced the 68 shared dances that still didn't progress, one by one. Most turn on how a single figure is danced in that dance (how far a gate turns, what "robins super twirl across" or an eggbeater does, how a mad robin 1¼ ends), which the card alone doesn't say; those are left until someone who knows the dance can say. The shared causes that could be fixed:
- **"Hey … until partners meet the second time"** counted one meeting twice: passing on an end loop, two dancers come close, drift a little apart as they curl round, and come close again. A pair meets only twice in a whole hey, half a hey apart, so close dips are one meeting. (Laura's 3/4 Century.)
- **A wave of one role down the middle**: "… to long wavy line of larks" was read as long waves on the sides, pulling the larks back out. Out of an allemande into that wave the two keep the allemande hand joined, so each faces the wall that hand reaches toward (and backs out to the right side later). A bare "balance" after a wave down the middle balances that wave, not partners.
- **A mark in A1** usually means you met these neighbors at the start of the time through, so it is passed over; not when the next line is a cue like "larks find new larks" (or "look for"): then the neighbors change there. (Snake in the Garden, both copies, now as written.)
- **The rescue search**, after trying another side for an unclear swing and another moment to change neighbors, now also tries both together: one swing finished on the other side, with the change where the card points (at its mark, just before the marked move, or at the end). Only those moments: allowed anywhere it found 11 more dances that "work" by accident at moments the card doesn't suggest, so those are not used. (Walking on Air, Allemandery My Dear Watson, Eggbeater, Going Our Opposite Waves, March of the Coffee Zombies.)
Library: lost 68 → 61 (clean or rescued 334 → 341), no other dance changed. Tried and undone: dancing a marked diagonal move ("left diagonal right left through ⁋") on the diagonal; it carried couples two places and broke two dances that worked.

## Moves checked against the web (December 2026, Ryan's request)

Ryan asked for each move to be broken down and checked against contra dance websites. Sources read: The Caller's
Box glossary and its dance pages (ibiblio.org), Cary Ravitz's choreography notes (beat counts and flow), the
Wikipedia contra choreography article, Paul Balliet's glossary and CDSS's Mary Dart appendix B. The move-by-move
findings are in REVIEW.md ("Web research"). The October review had already compared most moves with The Caller's Box,
so this pass looked hardest at the moves behind dances that still get stuck, and found that the old-style moves of
Chorus Jig, the best-known traditional contra, were nearly all read wrongly:

- **Down / up the outside** (new): the ones turn out and walk down behind their own line, two places, and back up the
  same lane to place. "... and into the center for a line facing down" ends in a line of four across the middle of
  the hands-four, the ones in the middle.
- **"Ones down the center"** sent the whole line down the hall; it is the ones leading down. Leading down, each
  stays on their own side of the middle (a proper couple used to cross over to have the lark on the left), and "lead
  up" comes back the same distance. A couple waiting at the foot steps apart to let them by.
- **"Ones turn alone"** turned everyone; now only the named dancers. Turn alone also now sees which way dancers face,
  so a move before it no longer turns them to face across first.
- **Cast off from the middle** (after leading up): the ones first part to their own sides, then cast, while the
  others wait. Chorus Jig's "ones up the center, cast around same-role neighbor" is read as The Caller's Box writes
  it: lead up, then cast off.
- **Contra corners in a duple minor**: your first corner is on your right diagonal, the second on your left (The
  Caller's Box), and in a duple minor one of them is in the next hands-four. The figure is now planned for the whole
  line at once; before, those allemandes were skipped.
- **A partner swing that ends a proper dance** finishes across the set, each on their own side, as the dance began
  (The Caller's Box: "Ones swing; face up", then to places), instead of both on one side as in an improper contra.
- **A gate after leading up** is a hand cast (The Caller's Box, Jefferson's Remorse: "the hand cast is called a
  gate"): the ones come up only as far as the twos, a line of four facing up, and are gated three quarters round into
  the place below, opening out a place apart.

Library: Chorus Jig now dances as written and progresses with no bumps; Contra Corners Special has fewer bumps
(18 → 8); Speed the Plough (American) now needs one swing finished on the other side (it used to work by accident,
with everyone walking down the hall). Hull's Victory and the Virginia Reel are still stuck (a couple turning as a
couple at the bottom then casting; a whole-set progression), with more bumps now that only the ones move. Not built
yet: arch and dive in a line of four (Jefferson's Reel), Galena's "walk to next neighbor 1s up, 2s down".

**Switch order: Watch · Edit · Call (Ryan, December 2026).** Ryan asked for Edit in the middle and Call on the far right. Only the order of the buttons and the wording that names them changed; what each one does is the same.

## Who's who, step by step, and do the moves make sense? (December 2026, Nicole's request)
Nicole asked for three things: a way to see, at any moment, who a dancer's partner, neighbors (1st, 2nd, 3rd where the dance has them) and shadow are; a very detailed, optional description of every move, down to what each hand is doing; and a check that every move is logical, possible and danceable, as part of the existing checks. Both page features are off until turned on in Settings.
- **Who's who** (Settings › Study the dance › "Who's who", `#whoTags`; engine `Contra.relations(c, id, t)`): small tags on the floor over the followed dancer's partner (P), neighbors (N1, N2, N3) and shadow (S), and a line under the follow box naming them; tap the other member of the followed couple to follow them instead. Neighbor numbers follow The Caller's Box: your 1st neighbor is the one you are dancing with now, your 2nd the next one along in the direction you progress. A dance that numbers its own neighbors (Gaye's Groove: "N2", "3rd neighbors") counts from the top of the time through, as its card does. Your shadow is whoever you dance the shadow moves with; in a dance with no shadow moves it is the nearest dancer of the other role who is neither partner nor neighbor (marked as a guess).
- **Step by step** (Settings › Study the dance › "Step by step", `#detail`; engine `Contra.describe`, `Contra.moveSteps`, `Contra.handState`, the `HOW` table): a panel under the floor with a card for the followed dancer, their partner, their neighbor and the neighbor's partner. Each card shows the move, how the move is danced (`HOW`), the step happening now (walk forward 0.8 m on the right diagonal, turning clockwise ½ turn …), what the right hand and the left hand are each doing (free, holding whose which hand, on whose back or shoulder), what is resting on them, which way they face and toward whom, and a list of every step of the move with its beats. The steps come from the animation itself, sampled every eighth of a beat, so the words describe what the dancers on the floor actually do. In Call mode each line of the card opens to show the same steps.
- **Do the moves make sense?** (`moveChecks` in the engine, run at the end of every `compile`; findings carry `logic: true` and a `kind`): the first time through is checked dancer by dancer.
  - *One hand, one job* (`clash`): no hand holds two things at once. Each dancer has one right hand and one left.
  - *Hands as the move is danced*: no hands in a do-si-do, shoulder round, pass through, hey and the like (`nohands`, unless the card says hands are used); the hands a move calls for (`hands`): right hands in an allemande right or a box the gnat, left in a swat the flea, the swing hold (the lark's right hand on the robin's back, left hand holding the robin's right, the robin's left on the lark's shoulder), hands round a circle, a hand in the middle of a star; hands along a line of four (`line`, a note).
  - *The right people* (`who`): partners dance the partner moves, the neighbor numbered on the card dances the neighbor moves, shadows the shadow moves. Not checked in dances that swap partners or name people some other way (next, original, opposite …).
  - *Somebody to dance with* (`alone`), away from the ends of the set, where a dancer may rightly wait.
  - *Danceable* (`fast`, `spin`, `jump`): nobody has to run (more than 1.8 m a beat), spin (more than 1½ turns a beat) or jump from one place to another between moves. At the ends of the set, where couples step out and back in, these are notes, not problems.
  The page's Checks list shows each finding, or "Moves make sense" when there are none; Check many dances (`Contra.review`) counts them; `tests/run.js` checks every dance in `dances/` has none and that the checks catch a planted mistake of each kind; `tests/figures.js` checks every figure on its own; `tests/library.js` lists them by kind.
- **What the checks found, and what was fixed**:
  - A hand going straight from one hold to the next (a circle ending in a wave, an allemande into a line, the flutterwheel's right hands across into the turn): the earlier hold now lets go a moment before the next is taken.
  - The swing hold now has the robin's left hand on the lark's shoulder (not drawn, but counted, so that hand is busy).
  - A circle "with no hands" or "hands free" holds none.
  - Shadows in a dance with shadow moves pair up all at once, preferring the one on the side of the hand the move names, instead of each taking their nearest; some dancers used to be left out.
  - Long lines in a circle mixer hold hands all round the ring.
  - The eggbeater: the lark at each end of the line, with no lark to turn with, now stands by instead of being counted with their own hands-four.
  - Box the gnat and swat the flea are described as Ryan breaks them down (draw in, ease out, then trade under the arch); the flutterwheel's description matches how it is danced here.
  Both sit in their own Settings section, **Study the dance** (Ryan suggested a debug section; "debug" is a programmer's word, and these are for learning a dance or checking it closely). Turning either feature on follows the couple at the top of the middle hands-four, if nobody is followed yet; after that, tapping the followed dancer again (or ✕) stops following as usual. With nobody followed, the step panel and the card's steps say to tap a dancer (Ryan found that Step by step used to pick a couple again at once, so you couldn't stop following).
  Library (402 dances): 9 dances still have a move problem (14 findings, below); hand problems 20 → 19; bumps (34), lost dances (46) and crashes (0) unchanged. Still flagged, for someone who knows the dance to look at: Becket dances that dance with 2nd and 3rd neighbors in turn (Four Have Sprung, Salute to Larry Jennings, One Shy of Twenty, Leave the Wine, The Emptied Crack; the simulator still dances those moves with the 1st neighbor), shadows of the same role (Which Side is Up?, The Fabulous Couple), a wave made with the partner where the shadow should be (Summer of '84), and a quick pass in A New Idea.

## Nicole's feedback, December 2026 (step 1: the page)
- **Window titles stay in view**: Settings, Checks, Help, the Menu and the other windows keep their title and ✕ at the top as their content scrolls, with the ✕ in the right-hand corner.
- **The editor doesn't jump while saving**: the card line keeps the same words while a change is being saved ("changes are saved as you edit"); only its button says Saving…, then Saved ★.
- **Step by step with nobody followed** is one line: "Step by step: Select a dancer on the floor to follow them and see more detailed information here." (Nicole's wording).
- **A wrong beat count is a problem** for a contra (longways, Becket, Sicilian circle, four facing four; a proper dance only if it has swings or gentlespoons): each part must be 16 beats and the dance 64. Other dances (English, squares, sets) vary, so for them it stays a caution.
- **The formation a dance progresses in** (`Contra.progressesIn`): the Checks line for a working progression names the formation the dancers are in when they meet new neighbors, e.g. "Progression works every time through (8 times), in improper formation". Becket in the Kitchen lines up Becket but progresses improper; Butter stays Becket; Gaye's Groove meets its new neighbors in a line of four across the set.
- **How fast is 1×?** The tempo in Settings: 108 beats a minute unless changed (it was 120; Ryan, December 2026: 108 is a more reasonable speed for contra). The other speeds are multiples of it: 27, 54, 162 and 216. The Speed menu now names each speed's beats a minute ("1× (108 bpm)"). With Music on, the tune plays two notes a beat, which can sound like 240.

## Nicole's feedback, December 2026 (step 2: the Eggbeater)
- **Reading a choreographer's own card** (Bill Olson's Eggbeater, as on his website): an all-caps title ("THE EGGBEATER" becomes "The Eggbeater", small words lower case), "A duple improper contra by Bill Olson" read as the formation and author (not as part A), the count after each move ("N allem L x 1.5 (8), W 1/2 chain across (8)"), a part running onto the next line, "x 1.5", "~7/8", "(with same Neighbors)" before a move, * marks, and a Notes section (left out). Pasting such a card into the Text tab and pressing Run reads it too, and the text becomes the simulator's own layout. A made-up dance in the same layout is in `tests/run.js` (the real card's words stay out of the tests).
- **Chains: the one who stays faces the chainer** (Nicole): in a robins chain the lark turns to face the robin coming toward him, takes her left hand as she comes out of the middle, and keeps turning with her (to his left) until they stand side by side, ready for the courtesy turn. A larks chain is the mirror image. Before, the lark turned his back to the set and waited facing out. The step-by-step text says the same.
- **A promenade that starts across the set is a caution** (Ryan chose caution): Nicole couldn't think of a promenade that starts with the two dancers on opposite sides of the set; some copies of the Eggbeater say "neighbor promenade" where Olson's card says the partners promenade. Checks now says, for example, "lark 1 and their neighbor (robin 2) start this promenade on opposite sides of the set, but a promenade starts side by side. Does the card mean partners?" (Not for a single file or chainsaw promenade, or one the move before sets up.) In the 402 library dances it finds only that copy of the Eggbeater.
- **The eggbeater allemandes** looked missing because the card didn't load; traced move by move, the larks turn 1¾ and the robins 1½ around alternating centers along the middle of the set without bumping. Nicole to recheck now that the card loads.

## Nicole's feedback, December 2026 (step 3: Sicilian circles)
- **One circle of at least 12 couples** (Ryan, on Nicole's advice): two circles of six don't happen in a real hall. The
  Lines setting is greyed out for a Sicilian circle, and Hands-fours says "at least 6".
- **The progression check** failed with six couples in a circle: after the first time through the simulator lost track
  of who dances with whom, and every couple was left "out". With twelve it works: the Attleboro Reel and Circle of
  Fun now progress (before, all four Sicilian circles in the library failed). Two still don't (Which Side is Up? and
  Jennifer's Whirlpool, with moves along the set and "large counter-rotating circles"); they failed before too.
- **Nobody is ever out in a Sicilian circle** (Nicole): if the simulator ever leaves a couple out there, Checks shows a
  problem saying it lost track of who dances with whom.
- **Long lines in a Sicilian circle** are the two rings (Nicole): the inner ring faces out, the outer ring faces in,
  hands joined all the way round, and they go forward toward each other and back. Partners stand close in a Sicilian
  circle, so the step is small (they meet a body's width apart). "As couples forward and back" still means each couple
  toward the couple they face.
- **Couples do-si-do** (Ryan chose its own move, in Hands-four rotations): "as couples do si do": partners side by side
  with inside hands joined do-si-do around the other couple together, passing right shoulders, back to back, and back
  to place, facing the same way throughout. It moves like a poussette.
- A made-up Sicilian circle in `tests/run.js` checks all of this (with an 8-beat arch and dive, as Nicole says the
  Attleboro Reel should have).

## Nicole's feedback, December 2026 (step 4: Chorus Jig, Beneficial Tradition, The Menagerie)
- **Chorus Jig: the ones' balance and swing** (Nicole). In a proper dance, a partner balance or swing straight after
  the ones' contra corners is the ones' too: they finish the corners in the middle, facing each other, and the twos
  stand. This also covers "partners balance", then "partners swing" on separate lines. It doesn't apply when the card
  says everyone, both couples or the twos, and it applies only after contra corners: after the ones' half figure eight
  (Pieces of Eight) everyone swings.
- **Beneficial Tradition: the zipper written out** (Nicole). The card shares its zipper as four pull-bys ("pull by left
  across the set", "pull by right diagonal", "pull by left diagonal", "pull by right diagonal - look for new robins").
  Pull-bys alternating left and right, the first across the set and the rights on a diagonal, are now read as the
  zipper: left across the set, then right on the right diagonal with a dancer of your own role. "Look for new robins"
  is a hint, not who dances it. XYZ, whose pull-bys name who dances them, is read as written.
- **A double progression is checked change by change.** Over a whole time through, the couples at the ends looked
  lost: in a double progression each couple near the end is stepping out or back in at one change or another. Now
  each change of neighbors is also compared with the same change in the next time through, and a dancer is in place
  when they are where the progression wants them at one of the changes. (Each change is compared with the same change
  next time, not the previous one, because the dance stands differently at different moments.) Checks names it: "2
  places (a double progression, though the card says single)". Beneficial Tradition now progresses.
- **Hands kept joined** (Nicole: "allemande to short wavy lines", then "balance the wave"). The allemande hands stay
  joined into the wave and its balance instead of letting go and taking hold again a beat later. This applies only
  to a hold taken straight away (within a beat) or forming a wave, and only by the same hands.
- **Star promenade rebuilt** (Nicole: partners in a modified promenade hold, near arms on each other's backs, one of
  each couple with a hand in the middle as in an allemande, the whole contraption turning forward). Partners are close
  side by side, as in a courtesy turn, and face the way they go. The hands in the middle are the larks' left unless the
  card says otherwise: "robins star promenade", "star promenade right", or The Caller's Box's "(WR)" (women's right).
  Right hands turn clockwise, left hands counter-clockwise. Who walks beside whom: partners, or neighbors when the card
  says so ("N2 neighbor star promenade", Gaye's Groove) or the move before does ("pick up neighbor").
- **Butterfly whirl stays close** (Nicole). Partners come in close at the start, turn as one, and open out to their
  usual places only at the very end (not in the middle of the set, where the other couple is). The whirl also sees
  which way the couple faces after a star promenade, so it turns the right amount; before, they could end with the
  robin standing in front of her lark.
- Made-up dances in `tests/run.js` check all of this. Library: 345 dances work (was 344); Beneficial Tradition is the
  one that changed. The Menagerie needs a three-part tune (its B2 is 48 beats), so it stays out of scope.

## Nicole's feedback, December 2026 (step 5: the editor, Who, and Sicilian long lines)
- **Replacing a move** (Nicole: setting up a new move, then deleting the old one, lost the new move's settings). A
  move set up in the move card is now kept while you tap a move in the dance. The card for that move then says "Set
  up: (8) Robins allemande left …" with a **Replace this move with it** button, which puts the new move, settings and
  all, in the old one's place. Remove brings the set-up move back to finish placing it; closing the card does too.
- **Change to** (for moves that don't import cleanly): every move in the dance has a "Change to" menu that turns it
  into another move, keeping its beats, and its who and hand where the new move has them.
- **Who › Other, in groups** (Nicole: "Threes" made no sense for an allemande, "Ones" was unclear, and there was no
  same-role choice). The choices are grouped: Neighbors by number (N2, N3), Same role (same-role neighbors (SRN),
  same-role N2 (SRN2) and N3 (SRN3)), One role (larks, robins, Lark 2, Lark 3, Robin 2, Robin 3: the larks with their N2 lark,
  and so on), Couples ("Ones (1s, the actives)", "Twos (2s)"; the threes only in a triple minor), and Others
  (shadows, corners). They write what a card would say: "N3 neighbor allemande …", "Same-role N2 …", "N2 larks …", and
  read back the same way. Custom… still takes any words.
- **The engine reads same-role neighbors**: "same-role neighbors", "same role", "SRN", "SRN2" pair larks with larks
  and robins with robins (the nearest ones, or the next ones along for N2 and N3). A move's preview shows them in a
  proper set, where same-role neighbors stand side by side (in an improper or Becket set they are on the diagonal,
  and two allemandes there would cross in the middle).
- **Long lines in a Sicilian circle hold hands round each ring** (Ryan): the inner ring and the outer ring each join
  hands all the way round, two circles of hands, instead of hands only within each couple's line. "As couples forward
  and back" keeps partners' hands joined.
- `docs/BACKLOG.md` holds ideas agreed but not scheduled (such as whether a dance wants more
  room along the set or between sets). `docs/NOT-YET.md` lists the dances the simulator can't do yet, and why
  (The Menagerie's three-part tune, whole-set dances like the Virginia Reel, two Sicilian circles, mistyped cards).
- Library: unchanged (345 dances progress); the editor tests in a real browser cover Replace, Change to and the new
  Who choices.

## Dance ratings (Ryan, December 2026)
Ryan's pet project: the simulator grades every dance on **Difficulty, Flow and Speed**, each **1–5 stars** (the same
scale as the caller's own Difficulty and Flow stars on the card box cards, so the two can sit side by side). It starts
as its own phase **after Nicole's feedback is merged**. The ratings show in **Checks** (each with a short "why"),
on **card box cards** (and as sort options), in the **library report**, and in the **Dances window** (Featured).

- **Difficulty**: how hard the moves are. Simple moves (balance, swing, circle, long lines) are easy; harder figures
  (contra corners, heys, mad robin, figure eights, and progressions that are hard to read) are hard. Ingredients: a
  difficulty for each move (to be agreed with Ryan), the hardest moves in the dance, how many different ones, and the
  progression difficulty the engine already works out (`Contra.progressionLevel`).
- **Speed** (Ryan's definition): (1) how the beats each move gets compare with the recommended timing (The Caller's
  Box where it gives counts; the engine already uses the ContraLab timing chart for "expect it to feel quick"), and
  (2) the dance's average travelling speed and turning speed, measured in the simulation, compared with the average over
  the ~400 library dances.
- **Flow** (Ryan agreed this as the starting point): how smoothly each move leads into the
  next, from what the engine already measures (see "Motion and flow"): reversals of travel or turning direction between
  moves, sudden starts and stops, hands let go and taken again, and dancers standing still waiting.

### Ratings rethought (build 67)
Ryan asked for a complete overhaul. **`docs/RATINGS.md`** has the principles, how each rating works, how they were
checked, and what the first version got wrong. In the engine: `rateMeasures` (moments, footwork, standing, timing),
`crowd` (Difficulty), `handClash` and `interruptions` (Flow), `rate` and `rateDance`. `STAR_AT` says where each star
begins. A reason is `{ text, t }` (t: the beat to go to). `rate` also gives `sure`/`doubt`, `facts` and `map`.
- Motion is read from the plan (`planAt`), so rating a dance no longer works out the smooth flow.
- **Stats for nerds > Engine** also says which formation the dance progresses in (Nicole): "improper formation" for
  Becket in the Kitchen, which lines up Becket.
- `tools/check-ratings.js` puts the free-hand rule to the test on `library/`.
- At the top of **Checks**: the question, the stars, what they mean in the hall, the reasons (tap one to go there), the
  dance at a glance, and facts for the caller.

### Ratings, step 2: cards, sorting, Featured, library report
- **Card box cards** show the simulator's stars on a line of their own ("Simulator: difficulty ★★★ · flow ★★ · speed
  ★★★★", in blue), beside the caller's own Difficulty and Flow (gold). They are worked out in the background worker
  along with the card's progression (`rateText`: `progressionLevel`, then `rateDance` with that level), stored on the
  card (`sim`), and worked out again when the card's text or the yardstick changes (`SIM_V`, a short fingerprint of
  `STAR_AT` and `MOVE_SKILL`). An opened card says them in words ("Difficulty 3 of 5 (moderate), ...").
- **Sorting** adds Simulator: difficulty (easiest first), flow (smoothest first) and speed (most relaxed first); cards
  not yet rated go last, and the box re-sorts once they all are.
- **Featured** cards show the same line, worked out in the background the first time and remembered on the device.
- **Library report** (`tests/library.js`): how many dances get each number of stars for each rating, and the dances at
  each end (easiest and hardest, choppiest and smoothest, most relaxed and fastest) with the simulator's reasons.
- A card whose dance the simulator can't wholly follow says "Simulator, a rough guess".


## Smoother movement, step 1: the chain (Ryan, December 2026)
Before working out Flow and Speed any further, figures should move more like people do: smooth, but still clear.
The first is the chain and its courtesy turn; other figures come later, one at a time.
- **No stop at beat 4.** The robin (the lark, in a larks chain) used to stop dead where the crossing ended and then
  start the turn. Now she comes out of the pull-by and curves on toward her partner. She arrives close beside him,
  already turning, a little short of facing out of the set (about 17°), at walking pace. The turn carries her on
  round, a bit more than half a circle, slowing to a stop as the couple faces in.
- **The lark** steps a little toward the couple's middle (instead of walking a whole place) and takes her. He turns
  nearly on the spot at first, then backs round as the couple opens out to its places. (Changed since: see "The courtesy
  turn has two halves" below.)
- **Smooth, measured.** Her way across is a *minimum-jerk* path, the smoothest one through the pass in the middle and
  into the turn. Jerk is how quickly acceleration changes; it is what a sudden lurch feels like. Measured paths of
  people's reaching and walking follow this kind of path closely. She goes through the middle at her average pace,
  heading between the way in and the way out. The turn is paced by her real speed, which falls smoothly to a stop.
  Facing eases into the turn's spin over a moment either side of the meeting.
- **Numbers** (robins chain after a neighbor swing): around beat 4 the robin keeps above 0.6 m a beat (she used to
  stop), and her jerk there is at most 3 (it was 3.6, while stopping). Over the whole chain her jerk peaks at 7.5
  (was 12.8), the lark's at 1.3 (was 11). Top speed 1.45 m/s and spin 281°/s (were 1.46 and 291).
  `tests/run.js` checks that the crosser keeps walking through beat 4 without a jolt.
- **Unchanged:** where everyone ends, who holds which hand, and progression. Of the 402 shared dances, 346 progress
  (was 345; none lost). The right and left through, which shares the courtesy turn, is danced as before for now.
  The next step could give it the same treatment.
- (Found along the way: when both couples of a hands-four swing at once and their two ways to finish are exactly
  even, the choice was left to rounding in the last decimal place. It now goes the first way every time.)

## Smoother movement, step 2: flow between all moves (Ryan, December 2026)
Ryan: people prefer smooth motion when they can and avoid jolts unless the dance calls for one; some jolts are a
pleasure (a balance) or fun (a ricochet). One general rule for every join between moves, rather than a fix per figure.
Each move is still planned on its own, starting and ending at rest (the *plan*: where everyone is, who holds which hand,
who progresses). What's drawn is the plan with three things added (`flowOf`, `flowAt`, `segAt`; Settings › Smooth flow,
on by default; `P.flow` 0 turns it all off, `P.flowCarry` sets how much pace carries through):
- **Carrying through.** A move that eases to rest at a join is retimed to arrive at walking pace instead (80% of its
  average pace), and the next one leaves at that pace. The path is the same; only the timing changes, with no jolt.
  Only for moves that do ease to rest there (measured, not listed by name).
- **Overlapping.** For up to a beat either side of the join (a quarter of the shorter move at most), dancers start
  the next move as they finish the last, the way people coarticulate, rounding the corner instead of stopping at it.
  Where the first move doesn't end quite where, or facing quite the way, the next begins, that is made up across the
  same window.
- **Keeping what the dance calls for.** A balance, set, clap or honour keeps its snap (a quarter-beat blend at most, no
  carrying through). Moves with beats of their own inside (box the gnat: in on 1, out on 2, round by 4; swat the flea,
  petronella, the twirls, star through) blend at their edges but keep their timing. A ricochet's bounce stays a bounce.
- **Safety.** At each join the blend is checked: nobody may come closer to anyone than a body's width (or than the plan
  has them), and two people holding hands straight through the join may not be pulled further apart. Where they would,
  that join slows down (less carrying through), then narrows, as people do through a tight spot.
- **Nobody's facing jumps.** Some moves' facing could change all at once: a turn worked out "the short way round" to
  a facing that is itself still moving flips side as it passes behind (the swing's opening out, a move ending in a
  wave, settling into a promenade, a ricochet's bounce, a waiting couple stepping in). Those are fixed where they
  start (`blendInto`), and a guard (`facingGuard`) finds any left and spreads each into a quick turn (about half a beat
  for a half turn), leaving each move's two ends as planned.
- **What reads the plan, what reads the motion.** Progression, the rescue search, who's who and the Checks read the
  plan (`planAt`); the drawing and Stats for nerds read the motion (`poseAt`), worked out once per dance when
  first asked. So turning flow on or off never changes whether a dance works or what Checks says, and compiling a
  dance (which progression searches do many times) costs no more than before.
- **Numbers** (the 15 test dances): dancers moving on both sides of a join stopped dead at 89% of joins; now 31% (most
  of the rest beside balances, on purpose). Average speed through a join 0.03 → 0.32 m a beat. Average peak jerk (the
  lurch) 11.7 → 6.1, the worst 167 → 58. Nobody closer (closest 0.40 m both ways), the same warnings. Sudden facing jumps in
  the 402 shared dances: over 250 (after the swing and ricochet fixes; more before) → none. 346 progress, as before; no warning changed.
  `tests/run.js` ("flow:") checks all of this; its other checks look at the plan, at the very beat moves hand over.

**No slingshot out of a chain (Nicole, December 2026).** Dancers seemed to be flung out of the courtesy turn. The chain's own
plan was fine. The trouble was carrying through: it retimes a move as if the move eased in and out the usual way, but a
chain walks at a steady pace and slows only in the turn. So the robin did the middle at about 0.4 m a beat and then rushed
the end at up to 0.9. Now a chain is timed by the ground its walker covers (`walkedOf`, `FLOW_WALKED`): she walks at a steady
pace nearly all the way and eases into the next move. The move either side of a chain also sets off
or arrives no faster than its own usual pace (`endShare`): a star's dancers used to lurch in to join hands. (A hey still starts briskly, as its first
pass does.) The path, the
places and the beats are the same, and joins that aren't beside a chain are danced as before. The 3D view follows, as it's
worked out from the same motion. (Timing every move this way was tried: allemandes, pull-bys and mad robins came out
steadier, but heys, star promenades and contra corners jerkier. Other moves could join `FLOW_WALKED` one at a time.)
Then, in Butter, she slowed a little too much at the end, from 0.40 to 0.24 m a beat, and lurched into the hey at 0.95
(Nicole). A chain now carries all its pace on into the next move, not the usual share of it, so she keeps 0.39 right
through the turn. A full hey starts with a quick pass and then a wait, so straight after a chain its first four beats go by the
ground covered (`openingOf`, `FLOW_RUSHED`) and she builds up evenly to about 0.7; the rest of the hey keeps its own timing.
(Timing the whole hey that way was tried: it hurried in the middle and crawled at the end.) She still eases a little as the
hey begins, because there she doubles back.

**No spin into a hey (Nicole, December 2026).** With the chain flowing on, the larks in Butter seemed to spin an extra time. They
always had: those who don't start a hey drift into the place beside them while the others pass, and the hey's track curls the
other way first, a hand's breadth. Following that curl they turned most of the way round (after swings and long lines
as well, and the robins when the larks start). Now they look to where they'll be half a metre on (`lookTo` in `heyPlan`): about a
quarter turn. Where everyone goes, and when, is unchanged.

**Four moves cleaned up (Nicole, December 2026).**
- **Long lines march** (`march`): a crisp start and end, a bit jerkier than other moves. Three steps in, each with a push of its
  own, together on beat 4, and the same back, a foot down on every beat. The high five at the ends is on beat 4. In the flow
  between moves (`FLOW_MARCH`) long lines keep their own timing: moves arrive in them and stand (a chain keeps its walk), and
  people step off out of them no faster than the next move's usual pace.
- **Heys are skinny** (`HEY_SHAPE`): everyone passes everyone about half a metre apart, middle to middle, shoulder to shoulder, where it was
  over 0.6; and nobody goes outside the two lines. The track was found by trying many, for the steadiest pace. It's a shorter
  walk, so a dance with a full hey can lose a star for Speed.
- **A ricochet in a full hey** is one bounce unless the card says more, the last time the two meet, so they end on the other side
  of the set from where the hey began. It was a bounce every time they met, which brought them home; that is now "both times".
- **Where a ricochet ends** (Nicole's definition, half heys and full): on the way in, the dancer passes the opposite-role dancer
  by one shoulder. They meet the same-role dancer at arm's length, like a quick balance: hands meet as
  a beat starts and they put their weight in towards each other for that beat, push out and away on the next, and have the
  last for getting into place (in a half hey: in on 6, away on 7, there on 8). While connected they turn about 45 degrees
  (`RICOCHET`; Nicole: 30 to 60), and they back away still facing. The smoothing between moves leaves that part alone (`beat` in `flowOf`), so it's on the beat. In from the
  top of the set means out to the bottom, and the other way round, so they and that opposite-role dancer
  trade places, on the side of the set they came in from. In a half hey the bouncing pair end where they began it (Ryan's rule gave
  the same places). When the bounce comes earlier in a full hey, they stop in the place it took them to, without going round the end again
  (`tradeEnds`), so there they do end somewhere new. Only a time when they really pass counts as meeting: the two who start a hey come near each other again
  just as it ends. A hey that ends with a bounce keeps its own timing
  (`lateBounce`, in the flow between moves): carrying through into a swing danced the bounce late and cut off the way back, so the lark
  never got to the robin's other side.
  It's pressed palms, like a high ten, not a hold (`palm` on a hold, `PALMS_UP`): in 3D the hands are flat together with the fingers up,
  elbows bending on the press. The 2D floor draws it as before. Step by step and Learn say it that way too.
- **A swing opens up before a hey** (`openAt`, `OPEN`; Nicole): the couple finish side by side, robin on the right, facing straight
  across the set as the swing's last beat ends, and only then step off. Blended like other joins, the robin left from the middle of the turn, near the
  middle of the set, and whirled round to set off. So the two moves barely overlap here, the swing doesn't carry through, and which way
  they face is smoothed on its own: the turn the swing gives them, spread evenly over its last two and a half beats, then gently to where they're going.
- **A swing's arms** are a ballroom hold (`ballroom`, `frame` on a hold): joined hands out to the side, his other hand on her left
  shoulder blade, hers on his shoulder (it wasn't drawn before). They used to join hands on the lark's chest. Only the arms changed.

**The courtesy turn has two halves (Nicole, December 2026).** In a courtesy turn both dancers circle the point between them,
moving equally far and equally fast. In a chain the lark had been the hub, nearly turning on the spot, while the robin
walked a wide circle round him; that also made her hurry. Now the lark steps over into the place his own robin
left and is already backing round when the other robin reaches him. He stands and offers his hand while the robins pull by,
then goes in two quick steps, on beats 3 and 4 (right foot, left foot), so he's ready when the turn starts on 5
(`P.chainSteps`; the feet in `stepPlan`). They turn
about the couple's middle, 0.3 m each side of it at first, always opposite each other, and open out to their places as
they finish. The robin's walk is shorter for it: about 0.4 m a beat all the way, nearly the same as the lark's in the turn.
If he's much further from there than two steps (left out of place by the move before, as after a slice left and straight
back), he sets off sooner instead of running. A larks chain is the mirror image. The right and left through already turned about the middle. `tests/run.js` checks it.
- **When he's already there** (Nicole): straight from the first long lines of an improper dance, the lark's own robin is on his left, so he's
  standing where the turn starts and has no step to make. He used to slide half a metre to his left and back round. Now he turns in
  place to watch the robin coming, and eases into the turn from where he stands as they take hands (`ready` and `place` in `courtesyFinish`).

## Welcome and sharing (Ryan, December 2026)

**Everyone starts on Watch**, computers included, until they choose something else (which is remembered).

**Sharing a dance by link.** Ryan doesn't want a database of dances: it could take away from The Caller's Box and
ContraDB, and cause ill will. So the link *is* the dance. `Contra.packDance` writes the dance's text with a code book
of the phrases dances use most (`SHARE_WORDS`, 1,071 of them; the 48 commonest are one letter, the rest two; any other
letter is spelled out), picking the shortest way. The moves of a dance come to about 70 letters, a whole link to about
180. Two letters at the end depend on all the rest, so a link cut short or mistyped is refused, not half opened.
- **The code book is frozen.** Links already sent depend on every entry and its place. A better one would be version 2,
  beside it (the first letter of a link is its version). `tests/run.js` fails if it changes. `tools/share-words.js`
  made it, from the moves of shared dances only (no titles, names or notes).
- The dance sits after `#`, not `?`: browsers keep that part to themselves, so it isn't even sent to the website.
- In the link: title, choreographer, permission, source, formation, moves, beats. Not in it: notes, tags, stars.
- Opening one shows the dance in Watch with a message saying it was shared and by whom it is; the visitor's own dance is
  asked about if unsaved, and can be come back to. The tour is offered in the message, not opened over the dance.
- A shared dance is a stranger's text: at most 8,000 letters and 1,024 beats, and always shown as plain words
  (`tests/editor-browser.js` tries web code in every field).

**Feedback** (☰ Menu › Send feedback). There's no server to receive it, so the form fills in a message (with the dance's
link, the build and the window size, all shown under "What gets sent") and opens the project's GitHub issues page, or a
form if `FEEDBACK_FORM` is set: a Google Form's address and its three questions' ids. Nothing is sent until the person
presses the button there.

**Photos of cards without a Claude link.** The simulator's page on claude.ai was private, so its link only worked for
Ryan. Now everyone can copy the reading instructions and give them, with the photo, to an AI assistant of their own.
`CLAUDE_COPY` turns the link back on; set it only to a page that is shared with everyone.

**Music.** Six tunes from the 1700s, long out of copyright, chosen in Settings (or a medley, a new one every other time
through), and a ♪ Music button beside Play. `TUNES` holds each in ABC, eight bars to a strain, AABB, 64 beats, with a
chord to a beat. In print by: Flowers of Edinburgh about 1737; Haste to the Wedding 1759 (as The Small Pin Cushion);
Soldier's Joy 1760s; Fisher's Hornpipe 1770s; The White Cockade 1770s; The Irish Washerwoman 1790. Notes checked
against the Nottingham Music Database; the plain settings and the chords are the simulator's. (Twelve more: "Tunes, bands and samples".) Garry Owen was left out:
the earliest printing found is 1806.

**48-bar tunes** (Ryan, December 2026; for dances of 96 beats, like 40 Years of Penguin Pam). Two more, with a third strain
(`C`), AABBCC. Chorus Jig: a reel despite its name; a skeleton of it in George Otis's American manuscript of 1793, notes
from the Fiddler's Companion and the Nottingham Music Database; each strain played twice here (players order them in many
ways). Jackson's Morning Brush: by the piper Walker Jackson, about 1775, printed in Dublin in 1790 (and probably about 1774); notes from
the Fiddler's Companion's copy of the 1790 printing. The tune is always as long as the dance (`tuneFor`): if the one chosen
isn't, one of the same kind plays instead (a jig for a jig), and the line under the menu says so.

**Plain words.** The reasons for the ratings, and the warnings, say "a little more than in most dances", not "0.34 (most
dances 0.27–0.39) m a beat". The numbers are in Stats for nerds. The scoring itself didn't change.

**Automatic tests.** `.github/workflows/tests.yml` runs every test on each pull request and each change to main.

## Dance Well and Prosper (December 2026, Ryan)

Ryan: "the breakdown of two things happening simultaneously isn't well understood by the engine."

- **Two things at once by the same dancers.** "Slice left while ones roll away": everyone slides and the ones trade places as
  they go. The two movements are added together (`planCall`), for a slice or a shift with a roll away, half sashay, trade
  or cross. The rolling pair step in less far, as one of them already rolls across in front. (Before, the roll away was read
  and then dropped. Two moves by *different* dancers, "larks allemande while robins orbit", already worked.)
- **Contra corners by role.** "Men turn contra corners": the two men of each hands-four are the actives and the women
  are the corners. A couple waiting at an end stands in line until it's over, so one of them can be a corner, then
  gets out of the way (`cornersByRole`). At the very end of the line an active has only one corner, and waits while the
  others turn the other one.
- **Two times through the tune.** Parts 2A1 to 2B2 (`dance.twice`): 128 beats, one progression in each half: at its mark,
  else at its move along the set, else at its end. The page shows eight rows; ratings are for each time through the tune.
- **A chain to someone who isn't there** is pointed out in Checks. This card's second half says "to neighbor N2", but out
  of a neighbor swing the chain goes to your partner, and the partner swing after it needs it to.

## Two, four and five places at a time (December 2026, Ryan)

Ryan asked for quadruple and quintuple progressions, with 40 Years of Penguin Pam and Contra Quad (both Seth Tepfer).

- **Whole couples crossing on a diagonal** ("left diagonal right and left through", "left diagonal half hey", in a Becket
  dance) land in another hands-four each time. There is no single moment when neighbors change, so the dancers are followed
  by where they stand (`stand` in `compile`/`compileOnce`): hands-fours form for a move on the diagonal with the couple a
  couple's width along, and again after it with whoever is straight across.
- **The places are counted, not taken from the card.** The set is a ring of places, up one side and down the other
  (`ringAt`, `ringPlace`); couples turn the corner at the ends by standing still for one diagonal. The dance progresses if
  everyone ends beside their partner, all the same number of places along. A place is a dancer's width, as in every other
  dance, so "left diagonal, then straight across" is two (The Caller's Box counts the same way).
- **Penguin Pam is five**: the couples go two (right and left through) and two (the heys), and the robins' chains take
  them two further than the larks. Partners end a place apart, and meet and swing half-way (`standPartners`).
- **Contra Quad is two**, by the moves on its card (one diagonal half hey, one across), whatever its name suggests; Barn
  Dance Caller's card for it also says two couples.
- `dances/four-places-test.txt` is a quadruple made up for testing.
- A dance is only danced this way if everyone ends up together without bumps; otherwise as before. Of the 402 shared dances
  this fixed Penguin Pam and An Arm and a Leg (counted as two places; its page gives no number to check against), and Weave
  Me the Sunshine now dances its diagonal hey as written (two places). Twirling At The Altar, whose card adds up to 66 beats,
  still doesn't work.
- **A hey on a diagonal** runs along the line between the two couples (`heyPlan`, `slant`).
- **48-bar tunes**: ContraDB has only A1 to B2, so a B2 of 48 beats is read as B2, C1 and C2.

## Holiday fun, themes and high fives (December 2026, Ryan)
- **High fives.** When lines go forward and back, the dancers at the ends high five the person they meet, "as real dancers
  do". `highFives` finds them from where the plan has everyone as the lines come closest: two dancers face to face, with
  the outside hand free and nobody beside them on that side. `handsAt` draws them (`{ fives: false }` leaves them out). They
  are for the drawing only: a touch, not a hold, so the checks and ratings don't count them. None in a Sicilian circle,
  whose lines have no ends, or where a short line faces nobody.
- **Four facing four**: "short lines forward and back" now goes toward the line they face (it used to shuffle everyone into
  a line facing up or down the hall), with hands joined all along each line, and those lines meet and high five.
- **Music** is one choice, beside Speed and in Settings: no music, beat only, melody and beat. The old pair of switches
  (Music, Fiddle) was confusing; they're still what's stored (`music`, `melody`), so earlier choices carry over.
- **Themes** (`LOOKS`, `setLook`; the colours are in the CSS as `[data-look="…"]`). Dark is the usual one for everyone; before,
  the page followed the device, which is now a choice ("Match my device"). The browser test measures the contrast of every theme. Some have
  something moving behind the page (`SKIES`), which shows faintly through the floor, under the dancers; it holds still
  for anyone whose device asks for less motion, or who turns it off.
- **☰ Menu › Fun stuff**: hats (Santa, elf, both, party) and the pet are on from December 1 through January 3 (`holidays`), and
  off the rest of the year, unless someone has chosen for themselves. A hat sits on the back of the head and flops out
  behind, so it never hides the dancer's number or which way they face.
- **The pet** hatches from an egg in the corner of the floor. Its kind, colours and name are random, and kept on the
  device (`contra.pet`). Its eyes follow the cursor, or a dancer when the cursor is still. `PET_SAYS` has its lines for each
  move: keep them short, kind and in contra words, and never at a dancer's expense.
- **More to say** (Ryan: "clever puns, fun facts, and just general cuteness… the pet comment about the halls"; December 2026). Besides the moves:
  `PET_ANY` (cuteness), `PET_PUNS`, `PET_FACTS`, `PET_OWN` (a few for each kind of pet), `petDay` (the hour, and a few days of the year), and what it
  thinks of the hall you're in (`pet` in `NOTES`, in the atlas block; `PET_PLAIN` for a plain floor). It speaks up when you choose another hall in 3D, and when it
  gets somewhere on the map. `fresh` picks one it hasn't said lately. At most 110 letters each. **A fun fact has to be true**: these are from
  Mount Vernon (Washington, dancing for three hours in March 1779), Jane Austen's letter of December 24, 1798, the Library of Congress (Playford's first book, 105
  dances), the Square Dance History Project (the Becket Reel, Camp Becket, 1958), the Smithsonian and Project Seahorse (seahorses), Patel and others, 2009 (Snowball the
  cockatoo), Verghese and others, 2003 (dancing and dementia: people who danced had it less often, which isn't proof that dancing prevents it), and the National Park Service (Glen Echo's carousel
  turns counterclockwise).
- **The pet in 3D** (`pet3`, Ryan): when the floor goes 3D, so does the pet, or its egg. The model is made from the drawing
  itself: each piece in `petSvg` has a `data-3` saying how it fills out (turned like a pot, blown up like a cushion, painted on),
  so a change to the drawing changes both. Only backs and tails, which the drawing can't have, are added (`PET_TAILS`). Going
  to 3D it springs out of the page; going back it's squashed flat. It twirls, jumps, flips and cartwheels (`TRICKS`) when it's
  happy: when it's clicked, hatches or goes 3D, and at the moves in `PET_LOVES`. Pressing the 3D button gets a joke about
  dimensions (`PET_UP`, `PET_DOWN`; keep the math true), but opening the page doesn't. With less motion asked for, it doesn't spin.
  A browser can take a page's 3D away at any moment; the pet is then the drawing until a new picture works (`gone`, `retry`), and
  now and then it checks that there's a tummy in the picture. It must never just vanish (Ryan saw it do that).
  What Ryan had seen: a browser throws away a page left behind another window for a while, and loads it again when you come back.
  The page then opened in 3D with nothing changing, and the pet's first picture was skipped as "nothing new to draw". The first
  picture is now always drawn, coming back to the page draws a fresh one, and the tests look at the picture itself, not the switch.
- **The buttons on the floor** (`.fbar`, Ryan: "they appear to just kind of exist") are two bars made like the Watch · Edit · Call ·
  Learn switch. At the side (`.zoomctl`): clothes, hall and 3D, a line, closer and farther; on a low floor (`squat`) in two columns.
  At the bottom (`.v3views`): where to watch from, each with an icon; with little room the icon goes over the word, and on a
  phone the bar goes right across with the pet standing on it. Learn has its own small one. A new button goes in one of these bars.

## A tune-up: speed, ease of use and sharing (December 2026, Ryan)
Ryan asked for the whole system to be looked over "from the ground up for performance, usability, and ease of sharing".

**Speed.** Measured in a browser on a computer slowed down four times, to stand in for an older phone. Nobody dances any
differently: all 421 dances in `library/` and `dances/` were compared with build 72, and every position, check and rating was
identical to the last digit.
- The courtesy turn's search was more than half of loading a dance, and the same turn was worked out again and again: it's now
  remembered (`turnMemo`), for exactly the same place and pace only. The arithmetic must stay in the same order: where a dancer
  could turn either way, the last digit decides which (a tidier version turned a few dancers the other way round).
- `unsafe` (the flow between moves) and `makeRoom` do the same sums without repeating them.
- The ratings and progression difficulty of the dance on the floor come from the background worker (`levelWorker`), which
  now does one job at a time, the dance on the floor first.
- The formation pictures are drawn when first seen or when the page is idle, and the web fonts no longer hold up the page.

**Sharing in one room.** The share window shows a square code (`Contra.qrCode`, our own, so nothing is sent to anyone) beside the link: a
caller holds it up and a room of dancers has the dance. It stops at 81 dots across, which cameras still read easily; a usual
dance needs about 50. It's always dark on white, whatever the theme. On a computer there's also "Email it".

**No signal.** Halls often have poor reception. On the project's website only, `sw.js` keeps the last copy of the page and
`manifest.webmanifest` lets it have an icon on a phone or computer (`app/`). The newest version always comes first: the kept
copy is only for when the website doesn't answer, or takes over 4 seconds. What's kept, and when, is in "Opening quickly". The page made as one file
(`node tools/build.js --whole FILE`) needs none of this and is the whole app. The card box asks the browser not to clear it when space runs short.

**Ease of use.** An accessibility checker (axe) went over every mode and window. The share button was 17 dots wide, and is now a
proper thumb's size on a phone, as is the star; on a phone "Now playing:" gives its room to the dance's name; menus without names, thin
headings and the page's structure are put right.

**Themes for Nicole**: Stardust (deep space: drifting clouds of violet, constellations that draw themselves, a ringed planet
with moons on their orbits) and Goldenrod (deep green and gold, a meadow with fireflies). Stardust's clouds are a small picture
redrawn twice a second and stretched, which nearly doubled its speed on a slow phone.

## A picture for every move (December 2026, Ryan and Nicole)
Nicole found the editor's blocks (a cropped name over a small sign shared by a whole family of moves) plain; Ryan asked for the
editor to be more useful and beautiful. After about ten rounds of samples, this is what they settled on. **How the pictures are drawn,
their rules, and how to add or fix one: [ICONS.md](ICONS.md).**

- **Every move has its own picture**: the dancers from above in their role's colour, with a nose for the way they face, and half arrows (the
  barb on the outside of the curve). One line weight, and nothing touches a dancer. White road signs on each family's colour came first; they
  were clear, but Nicole missed the role colours, and the colour was too much.
- **A picture has to be true.** The browser test compares every arrow with how the engine dances the move, by role.
- **It follows the move's settings**: left and right are mirror images; larks and robins change over.
- **Rows are measured in beats.** A part is one line on every screen, a beat is one width everywhere, and every row is the same height. ("A 4 beat
  movement should look 4 beats wide no matter where it is.") All the pictures are one size, and all the names; `fitRows` finds the
  largest at which every name fits. Up to 3 beats, the picture is on top, centered; longer, it's on the left.
- **Every move keeps its name**, because that's what the caller says. Where room is short, who dances it is one letter (P, N, L, R).
- **The move list** is cards: a big picture, the name, the usual beats. What the picture shows, in words, is in the tooltip.
- **A flagged block** has an amber line all round, since its bottom edge is now its family's colour.
- **Two settings** (Settings › How it looks), both on by default (Ryan): a soft colour behind each move, and colours on the moves at all.
  Without colour, larks are still square and robins round. The soft colour is as strong as it can be with dancers and words
  easy to read in every theme, which the browser test checks.

## Heys by either shoulder (December 2026, Ryan)
A hey used to pass by whichever shoulder came naturally from where the starters stood; "pass left" and "pass right" were danced
alike. Now the named shoulder is kept (`mirrored` in `heyPlan`), with the other one on the ends, and everyone still finishes in
the same places, so nothing after the hey changes. When no shoulder is named, it's the natural one. A hey also always goes across
the set, unless the starters stand one above the other: from the narrow square after a mad robin it used to run up and down the hall.

## Windows (December 2026, Ryan)
Every part of the page can be moved, resized and closed, and it all works one way (`makeWindow` in the page script):

- **Move** a window by its title or its ⠿. The editor, the caller's card, the moves, Step by step and Stats for nerds belong in the page: moving one makes it float, and **⤺** (or a double-click on the title) docks it again.
- **Resize** by any edge or corner. The bar between the floor and the moves makes the rows taller or shorter as the floor does the opposite,
  and their pictures and names grow to match; pulled right down, it closes the moves and leaves the play buttons. The bar beside the editor sets
  how wide it is. Watch, Edit and Call each keep their own sizes.
- **Close** with ✕; Escape closes the window in front. Closing the editor or the caller's card goes back to Watch.
- **Help and the references open beside the dance**, so the dance can be played while reading.
- **On a phone** there's no room to float. The bar under the floor sets its height, and a window's title pulls it down (to see the dance behind it) or away.
- Everything is remembered on the device and kept within reach on a smaller screen. Settings › Windows puts everything back. The keyboard can do all of it.

## Short screens (January 2027)
Ryan, with a photo of a laptop: "The dance floor is far too small. Can we make the editor smaller in the vertical sense, and can we simplify the play bar options on lower resolution screens? It tends to spill into a new row."
A laptop's browser shows about 1536 × 735 of page, or 1366 × 620. There the floor was at its least (160), and a dance of six parts ran off the bottom. Three things had taken the room:
- **The bars.** The top bar is one line from 1001 wide, and it's the dance's name that gives way. The play bar is one row at every width but a phone's (`play-bar.js`): what doesn't fit moves into **More ▾**, in the order
  people need it least: Stats for nerds, Next end effect, Hands, Loop, Parts and Journey. They're the same controls, moved, so everything that presses them still does. Under 820 tall, the times through share the row
  (never with less than 150 for them: then they keep a row of their own).
- **The rows of moves.** A row's height was fixed, so more parts meant less floor. Now all the rows together have a share of the screen's height (`--n` parts; `short-screens.css`), from 38 up to what they always were.
  A height somebody has dragged is still theirs. Over eight parts, the rows scroll.
- **The editor beside it.** Under 820 tall, what comes before the moves is closer together, and there are four moves across.

With the editor open, the floor went from 160 to 355 at 1536 × 735 (six parts), and from 160 to 322 at 1366 × 620 (four). `tests/windows-browser.js` measures seven sizes of screen, with four parts and with six.

## One menu (December 2026, Ryan)
The menu had grown into three things that didn't match: a list of buttons, a Settings panel of boxes, and a Fun stuff panel. They're one window now:

- **Sections on the left**: *This dance* (Dances, Checks, Share), *Settings* (Look, Dance floor, Dancers, Music, Study, Fun, This page) and *Help*. A
  section's settings show on the right, beside the floor, so a change can be seen as it's made. On a phone it's the list first, then the section, with ‹ to go back.
- **Every setting is the same kind of row**: a name, a few words about it, and a switch, menu or slider on the right.
- **Settings went where people would look**: high fives and confused dancers are about Dancers; hands-fours and trails are on the Dance floor; Stats for nerds is for Study; the theme is under Look only.
- **One set of icons** (`UI_ICONS`) for the menu and the top bar, in place of a mixture of emoji and symbols.

## Learn (December 2026, Ryan)
A fourth way to use the page, after Watch, Edit and Call: a lesson for every move the simulator knows.

- **A move at a time, on a floor of its own**, slowed to half speed, with *You* and the person you're dancing with marked. The lesson beside it is steps on the beat; the
  step being danced lights up, and clicking one goes there.
- **Both roles.** The steps are written for whoever you are (`LESSONS`: one text when both do the same, two when they don't). Where a move is for one couple or two of the
  four, you can also be one of the others: standing still well is part of a dance too.
- **It follows your choices**: the other hand, someone else, further around. Words such as *right* and *clockwise* are filled in from the move as it's set up.
- **In our own words**, in the voice of a friendly teacher: what to do, where you end, and one thing a teacher would add. No one's pronouns are assumed.
- **It must agree with the dance.** The test looks at every hand a lesson mentions and checks the simulator uses that hand. Writing the lessons found two holds that
  were wrong: a larks chain (now a true mirror image: right hands joined, the robin's left hand at the lark's back) and a flutterwheel (the robin brings the lark back with the free left hand).

## Feet (December 2026, Ryan)
Dancers glided. Now they step: "I want the engine to add in feet so that movement is more natural."

- **A foot on the floor doesn't move.** That's the whole difference between walking and gliding. It's put down on the beat, the body passes over it, and it's picked up when
  the other foot has the weight.
- **The dance leads and the feet follow.** The steps are worked out from where each dancer's body goes (`poseAt`). No move had to change, and nothing that checks or rates a dance looks at the feet.
- **Right and left in turn, one step a beat.** From a standstill, the right foot goes on the odd-numbered beats. Very fast stretches take two light steps a beat. Going sideways, as in
  a circle, the hips and toes turn toward the way they're going.
- **Some moves have a step of their own**: a swing is buzz-stepped (right foot on the beat near the middle, left pushing round between beats), a balance is step, touch, step, touch, and
  setting is right-left-right, left-right-left.
- **Standing still is standing still**: feet that are where they belong don't shuffle.
- Seen from above: two shoes in a lighter or darker shade of the dancer's color. A foot in the air is a little bigger and has a shadow; one that's down shows more of the dancer's color the more
  weight is on it, and looks shorter when its heel or toes are up. The body is drawn a little smaller so they show. ☰ Menu › Dancers › Feet turns them off.

### Weight (build 89)
Ryan: "Can you perhaps come up with a physical based movement system where dancers actually use their feet properly?" The first feet were put where the body would be, so they never explained why the body
moved. Now they do. A walking body is a pole balanced on one foot (an inverted pendulum): it falls away from the foot it's standing on, so to stop, a foot goes out in front; to set off, the body falls
ahead of its feet; to turn a corner, the foot lands on the outside of the bend. The same rule is used twice:
- **From the dance to the feet** (`restAt`, `footFall`). How the body speeds up, slows and bends says where the weight has to be, and the next foot lands there. Joined hands do part of the work
  (`SWAY.held`), so in a swing or an allemande the feet needn't go as far out. A foot never lands on the other one. Crossing over is only for walking, one foot past the other.
- **From the feet to the body** (`swayAt`). With the weight on one foot and then the other, a body sways a little. It's an offset for drawing only, 4 cm at most, that never adds up to drifting off, fades
  when someone turns fast, and comes out the same whether the dance is played or jumped into.
- **Each foot has a job** (`feetAt`): `load`, how much of the weight is on it (the two always make 1, and a foot in the air has none), and `roll`: it lands on the heel going forward and on the toes going
  back, and leaves by the ball and toes. A short step is quick and low, a long one takes longer, so between short steps both feet are down.
- **Hips and toes don't match the shoulders.** In a circle people walk along the ring with the hips turned part of the way. Toes turn out easily and in only a little (`FEET.toe`, `toeIn`).
- **Turning on the spot** (build 90): a foot goes down well round the turn and the body turns over it on the ball of the foot; the other one follows only when it would be twisted past `FEET.pivot`. Turning alone
  is three steps, not five.
- **Circles** (build 90): the hips turn most of the way toward the way they're going (`FEET.hip`) and the chest shares some of it, so the legs walk forward along the ring. A foot passes the standing foot on its own
  side even when the short way, inside the bend, is the other side. Feet cross about one moment in twenty now, where it was one in five.
- **Quick steps instead of lunges** (build 93; Ryan: "look at how far apart the feet are in the 2d version"). One step a beat was kept up until somebody went 85 cm in a beat, so in heys, pull bys, box the gnat and
  sliding along the set the feet were left up to a metre apart, and on tight turns they landed in the middle of the turn, on the other dancer's feet. Now a beat has two quick steps whenever one would leave a foot
  more than `FEET.reach` from the body (it lands too far ahead, or trails too long), as people do. A swing is stepped into, and somebody already moving off walks out of a balance. In the flat view, faint legs join
  the shoes to the body.
- `tests/feet.js` checks all of this. The numbers in `FEET` and `SWAY` were set by eye from footprint maps and from pictures taken at knee height, not by measuring real dancers.

## English and squares (December 2026, Ryan)
The English and square moves were gone through again against the manuals (docs/REVIEW.md, "English country and square dance moves"). What was decided:
- **Visiting.** In a traditional square, one or two couples go out to another and the four of them dance. Which couples are out isn't written down anywhere: it's worked out from where people
  stand (`visitsOf`), so any figure for four works for them, and the couples at home stand and watch.
- **The same words mean different things in different sets.** A promenade in a proper set is round the other couple; a star promenade in a square is a promenade; first corners start a hey in a
  proper set. The formation decides (`entryOf`).
- **A move that needs a square stands still anywhere else**, and Checks says to choose Square. It must never stop the page: `tests/run.js` runs every square figure in every kind of formation.
- **Rip and snort works in contras too**, as a ring of four, because dances borrow it.
- Long paths are written as places and times (`route`), which reads like a caller's description: by beat 4 you're under the arch, by beat 9 you're outside the corner.

## The 3D view (December 2026, Ryan)

**Everyone starts in 3D, in the Spanish Ballroom at Glen Echo** (Ryan), until they choose the flat floor or another hall, which is remembered
(`contra.set.view3d`, `contra.set.hall`). Only a choice is stored, so somebody who never touched the button starts in 3D too. Without 3D
graphics the floor is flat, as before, and the tour (`TOUR`) describes whichever is showing. The browser tests choose the flat floor
unless they ask for `page(o, { first: true })`.

Ryan asked for "a 3D visualizer option with actual dancer bodies", using the engine that's already there, in Rust if that helped.

**One truth, two pictures.** The 3D view decides nothing about the dance. Where people are and face comes from `poseAt`, their
feet from `feetAt`, their hands from `handsAt`; the flat floor uses the same three. 3D adds only height. So a dance can't look
right in one and wrong in the other, and nothing in the engine changed for it.

**The body** (`poseBones`) is 15 bones: hips, chest, head, and for each side an upper arm, forearm, hand, thigh, shin and foot. (A hand goes with its forearm; only palm to palm, in a ricochet, does the wrist bend. My dancers' hands, with their rings, nails and gloves, are on it too: `folkHands`.) The feet
are put where the engine has them; the hips ride as high as the leg with the weight on it allows, so they rise over each foot and dip between steps;
knees and elbows bend to fit. Heels land first and toes leave last (`ankleOf`), pivoting on the heel or the ball so the foot
doesn't slide. The body leans into a bend and against a stop, and the hips turn a little with each stride. Arms swing a little against the step, or reach for the hand they hold. Swinging couples lean back and look at each
other. Joined hands are at waist height, or as `HOLD_UP` says for the move; they go up when somebody passes under or between, and
never higher than both can reach.

**Bodies have weight** (`motionOf`; Ryan: "many of the moves are very jerky"). The engine is exact: a hand is held from this
moment, a hip is as high as this foot allows. Drawn just like that, people twitch. So each dancer is worked out eight times a beat
(`rowsAt`: where they are, facing, leaning, looking, how high the hips are, where each hand is) and what's drawn is a weighted
average of the moments around it, over a time that suits each part (`WIDE`): short for where they are, so they're still on the
beat, longer for hands and heads. Feet are never averaged: they stay where they're put down. A hand going from one hold to the next
goes straight there without dropping. Knees and elbows give a little instead of locking, and the elbow has a rule for which way to
point that holds for any arm. A foot in the air turns with the body, and one on the floor remembers which way round it has been
turned. Everybody's steps are planned at different moments, so that no one picture has to wait for all of them. The browser
test measures how suddenly each part of the body changes its speed, over every move, and fails if it goes up.

**What people look like** (`outfit`): skin, hair, beards, shoes, height and build are shared out to everyone, whatever their role,
and the same dancer always looks the same.

**The look of the dancers** (`bodyMesh`; Ryan: hair and other things looked "blobby or otherwise silly"; low-poly is fine, but with "a
nice stylized look and feel"). They should look carved from wood and painted: few, clean, flat faces, each one a plane you
could cut. The rules, for anything added to them:
- **Planes, not balls.** Everything is a sheet of flat faces (`sheet`, `loft`, `rope`). A ball stuck on (`gem`) is only for something round, such
  as a bun or a bobble. Shading is rounded a little (`soft`) on skin and cloth, and hardly at all on hair.
- **One piece.** Shoulders, elbows, hips, knees and the neck belong to two bones at once (`to`, `w`), so they bend without a gap. No limb
  is a separate sausage.
- **Hair is a shell** over the head with a hairline, a thickness and an edge (`HAIRCUTS`: `line` is how low it comes, `thick` how
  thick it is, `ball` for a round head of hair). Short hair tapers at the nape; long hair goes with the shoulders. Each cut
  is made a second time to go under a hat.
- **Edges are darker**: hems, cuffs, collars, turn-ups and soles are the same colour a shade down. That, not more shapes, is what makes clothes
  look made.
- **Faces are small and calm**: eyes with a glint, brows, a nose, a slight smile. Heads are a little larger than life (`BODY.head`).
- **Nothing says which role somebody is** but the colour of their top and their number: every cut, beard and build goes to both.
- **Hands lie on people and skirts, not in them** (`rowsAt`, `peopleAt`).
- **One light**: a warm lamp from up to one side, cool light from the rest of the room, and a brighter edge (`SHADERS.body`).

**Clothes** (`WARDROBE`, `wearing`, the Clothes window; Ryan: "either individually or as a set", with skirts and dresses "for both
roles"). A set for the whole hall, then anything different for everyone, a role, or one dancer (tap them while the window is
open). The last choice wins, for just the part that was chosen. Any role can wear anything, and no set gives the roles different
things. Tops and dresses are the role's colour unless another is picked; the numbers over heads show the role as well. Kept on the
device, for the floor and Learn.

**Kilts, patterns and extras** (Ryan: "kilts and other decorative items that might make the dancers look more interesting"). `EXTRAS`
has one thing for each place: head, glasses, neck, over the top, and legs. `PATTERNS` are tartan, stripes, dots, flowers and a ribbon hem.
- **A kilt** is the skirts' cloth, cut narrower, flat in front and pleated behind. It comes in tartan with knee socks unless
  something else is chosen. Its sporran hangs on the cloth itself (`hung`), so it swings with the kilt instead of vanishing into it.
- **Patterns are worked out in the shader** (`woven` in `SHADERS.body`), not kept as pictures. A line is never drawn thinner than the
  screen can show, and from far off the pattern melts into one colour, so nothing shimmers. Threads that would be too close to the
  cloth's own colour are swapped for one that shows (`threads` in `garments`).
- **Things on the hair fit the haircut**: a bandana, flower crown, flower and bow are each made once for every cut, from that cut's own
  shape. Things round the body are made for each build. Flat caps, straw hats and cowboy hats use the hair that's tucked in for holiday hats.
- **Holiday hats** (☰ Menu › Fun) go on over whatever the hall's set chose, but not over a hat somebody picked themselves.
- **In their role's colour** (`inRole`, Ryan): top to toe, the skirt or trousers a shade darker and anything extra a shade lighter, patterns and all. It's
  always so in Learn and the move editor, where telling the roles apart matters most (`new View3D(…, { roles: true })`). On the floor it's a tick box in
  Clothes (`WARDROBE.roles`), off to begin with. The colours somebody chose are kept for when it's unticked.
- **Sets** (`CLOTHES_SETS`): a bit of everything, cèilidh, barn dance, garden party, morris dancers, and the plainer ones. `Surprise me`
  dresses everyone afresh; `No extras` takes off every pattern and extra. Role colour stays the default for tops everywhere.
- **To add something**: a line in `EXTRAS`, a `part` in `bodyMesh` (named as `garments` asks for it), and a chance of it in a set or two.
  `tests/view3d-browser.js` tries every one on and fails if it can't be seen. There's room for 65,535 points; about 60,000 are used.

**Skirts** are a shape of their own (`SHADERS.cloth`), not part of the body. From the hips, the cloth hangs at a slant (`DRAPE`: how
long, how wide, how easily it flies). Its hem is a weight that follows the hips (`SWISH`, `hem` in `motionOf`): it trails when they set
off, winds round behind a turn, swishes past when they stop, and flies out by how fast they've been spinning, as a real one does. It
always goes round the knees and ankles inside it, and never through the floor. All of it is worked out from where the dancer has just been, so
the same moment looks the same however you got to it: playing, dragging the slider or stepping back.

**The hall**: boards, soft shadows, a polished floor's reflections, and a fiddler, a caller and a guitarist on a stage at the top,
keeping time with the dance. Colours come from the theme.

**Where to watch from**: the hall, the caller's place (without the caller, since that's you), above, and through a dancer's eyes,
with their own arms in view. Drag turns, ＋ and − (or the wheel, or two fingers) come closer, a tap follows. Zoomed in on a followed
couple, the view goes with them. The choice is remembered on the device, for the floor and for Learn.

**Why not Rust?** The slow part of 3D is painting the picture, and the graphics card does that whatever language the page is in.
What's left, working out everyone's bones, takes about two thousandths of a second for 96 dancers in plain JavaScript, out
of the 16 there are for each picture. Rust would have saved almost nothing, and cost the project its one self-contained file, with
nothing to build.

**Being kind to phones**: paused, nothing is drawn again; on a slow machine the reflections and the finest detail go first; and
where 3D can't be drawn at all, the setting says so and the flat floor stays.

### Dance halls (build 91, Ryan)

"Different styles to dance halls instead of just a blank hall… a series of famous dance halls." How to add one, and where each was
taken from, is in [HALLS.md](HALLS.md). What was decided:

- **The room is there from the start** (the Spanish Ballroom), because a real room says "dance" better than a bare floor. A plain
  floor is still in the menu.
- **True to size.** The Spanish Ballroom is as big as it really is, so a short set looks small in it, as it would there. A room only
  grows when the dance needs it.
- **Open on your side.** Walls between you and the dancers, and the ceiling from above, aren't drawn. The other choice, keeping the
  camera inside the room, would have made the small hall impossible to see whole.
- **Light is worked out once** and kept in the room's colours, so a hall costs about a tenth more drawing than a bare floor.
- **Boards even out far away**, or thin lines shimmer as you move.
- **Pittsburgh dances sideways** (build 108, Ryan): the lines run across the hall, the band is beside the middle of the set, and its head is on
  the left as you face them. The room turns round the dancers, so the engine knows nothing about it. How, and how the room was measured from
  Ryan's photos: [HALLS.md](HALLS.md).
- **Avonworth is outdoors** (Ryan: "a unique outdoor location for a contra dance"): open sides, a hill, trees and sky, and posts down the middle, so the lines run up
  one side of them to the band in its corner. How: [HALLS.md](HALLS.md), "Outdoors".
- **Avonworth at night** (December 2026, Ryan: "emphasize the fairy lights and make it a really beautiful experience", then "Yes please create the night pavilion"): a choice of its own,
  **At night**, under the hall's, only where there's a night to choose, and in Waltz Break!'s first page. Day is what it opens with. The lights are what you see by: they're warm on the
  boards and the dancers, and in the floor. Fireflies and stars keep still for anyone who has asked for less motion.
- **The Kalmar Nyckel** (December 2026, Ryan: "make it a contra dance at sea… absolutely beautiful… waves and dolphins and everything"): the first place that's
  imagined. The ship is real; her longer deck and the dance aren't, and the menu, the map and Help all say so. The deck stays level and
  the sea and the horizon tilt a little instead, so feet stay on the boards and nobody's stomach is tested. Dolphins come for a few seconds in every twenty-one, and never
  between you and the dancers. The sea stops when the dance is paused, and keeps still for anyone who has asked for less motion.
  Her guns fire each time the dance progresses (Ryan). They follow the dance, not the clock, so they never go off when you jump about in it or pause.

## The caller's card (December 2026)
Ryan: notes "and other things" should be seen and changed on the card itself, and the beats at the right were cut off.
- **Handwriting leans out past its own box**, so a line must never trim its edge (`overflow` on `.iline`): the last beat lost its
  right side. The beats have a column of their own, with room to lean. `tests/card-browser.js` measures the ink, in three fonts.
- **Writing on a card** (`cardPen`): the same on an open card and in Call (✎ Write, `callerView`). What's written on the moves is
  `card.marks`: `{ p: 'A1', i: 1, t: the move's words, say: the caller's words, note }`. It belongs to a move by its part and its words, so it
  follows the move when others change. If the move itself changes, it's kept under the dance (`.ileft`) and never put on another
  move: a caller must not read out the wrong words. The simulator never reads any of it, and it's never in a share link.
- **When it was called** is `card.called`: `[{ on: '2026-12-25', at: 'Greenfield' }]`. In a card's text file: `Called: 2026-12-25 | Greenfield`,
  `Your words: A1.2 | …` and `Move note: A1.2 | …` (the second move of A1).
- **Looking never makes a card; writing does** (`cardBox.forFloor`, which finds the dance's card if there is one).
- **The writing sizes itself** (`fit`): as big as shows the whole dance, never so big that lines wrap that needn't, never under 22 (20 on a
  phone). A− and A+ go from there. It doesn't change size while someone is writing.
- One strip for the next call (`#cvNextBox`), with a big countdown. "Now" is gone: the yellow line says it. Before the dance starts the
  card stays at its top, so the notes can be read. In Call only, the screen is kept on (`awake`).
- ⛶ shows only the card (`body.card-only`), with the phone's play bar.

## Nicole's caller notes, backups and plain names (December 2026)
From Nicole's pull request 83, whose menu and layout were left out (the menu stays as it is; Nicole and Ryan agreed).
- **Caller notes** are written on the open card itself, above the moves, and kept half a second after the last key. Their
  first two lines show on the small card; Call shows them all, above the moves, for a dance that's on a card
  (`#detailNotesBox`, `.inotes`, `callerView.notes`). They are never in a share link.
- **Back up and restore** (☰ Menu › This page; `mySettings`, `useSettings`): dances, settings (with the theme and the
  clothes) or both in one file. Dances alone are the card box's text file; with settings it's JSON. A file can come from
  anyone, so a setting is used only if it's a value it can have (`settings.fits`), and clothes only if we have them. A new
  setting goes in `SETTINGS`, and is then backed up too.
- **Sizes in plain words** at the end of Stats for nerds (`PHYSICS`): every number of the engine's `DEFAULTS` has a name
  and a unit, metric and feet. A new one needs a line there; the browser test fails without it.
- **Watch has an eye**, not an arrow that looked like Play. **Choose a dance** is the button beside the dance's name.
- "Saved" messages float under the bar, so they never squeeze the dance's name.

## The Music Update (December 2026, Ryan)
Ryan: a small music editor, where people make, change, save and play their own music on many instruments, in layers (drums,
strings, horns), and open and save MIDI files. (Now the Music tab: below.)
- **Three pieces.** `Score` (its own script, no page and no sound) is a tune as plain facts, with MIDI files in and out; `Band` makes the
  sounds; `maker` is the page (`#musicPage`). `musicBox` keeps the tunes, in IndexedDB (`contra-music`).
- **A beat is a dancer's step.** In a reel it's cut in four, in a jig in three (`feel`). A MIDI file in 6/8 has a beat of a dotted quarter
  note, one in 2/2 a half note, so an imported tune's tempo and bars mean what a dancer would say. A jig is saved in 6/8.
- **A song is never changed in place**: every edit makes a new one that shares what's the same. Undo is a list of songs.
- **Files come from anyone.** `Score.tidy` puts any song right before it's used, and its names are only ever text. `fromMidi` says in plain
  words what it had to change (one tempo, one meter, the nearest instrument), or why it can't read a file.
- **Our own mark in a file** (`OWN`) brings back what MIDI has no number for: a mandolin, a muted track, empty bars at the end. Other
  programs skip it. Never change its words.
- **The sounds are sums, not recordings**: plucked (a burst of noise going round a string), struck (overtones fading), blown and bowed (a wave
  through a filter), and drums. `node tools/band-check.js` measures them: in tune, as loud as each other, every note ends. A new
  instrument needs a line in `INSTRUMENTS` and in `VOICE`, and its `gain` from `--gains`.
- **The grid** is one canvas the size of what's on screen. A finger on an empty part scrolls; on a note, it moves the note. Tracks take their
  colors from the nine families' (`--c1` to `--c9`), never the roles'.
- **Dancing to it**: a tune of yours is chosen like any other (`song:` and its id in `#tune`) and plays at the dance's tempo. Shorter than the
  dance, it goes round again; about twice as long, it takes two times through. Beat only plays its drums and bass.
- **Inside Claude** a page isn't allowed to save a MIDI file, so it says to use the website. Back up and restore works there, and has your music in it.
- Not done: changes of tempo or meter within a tune.

### A Music tab, and a band for the dancers (Ryan)
"Add the band choice to the regular music menu and add the music menu to the main tabs." So Music is a fifth way to use the page, after
Learn, and the window it used to be is gone. At the top is the music for the dance on the floor (tune, band, tempo); then your tunes, the samples,
and starting something new. Opening a tune puts the editor in its place.
- **One choice in two places.** ☰ Menu › Music has the same three settings, for changing them while the dance goes on. Each follows the
  other (`TWINS`). Choosing one while you listen, or while they dance, changes what's playing.
- **One way to make the dancers' music**: `danceSong` gives the tune to the band with `arrange`, as the samples and the editor do, so all three sound
  the same. The page's first, simpler sound (a fiddle and a piano of its own) is gone; `duo` takes its place, and the simulator's own
  reel is a tune like the others. Everyone begins with the contra dance band. "Beat only" is the band without the tune, its harmony or its answers.
- **Your own tune** has its own instruments, so the band can't be chosen for it.
- **Only one thing plays**: going to Music stops the dance, and leaving it stops the listening.
- On a phone slowed to a quarter of its speed, seven instruments were never late, and the dance was drawn as smoothly as with two.

### Eight ideas for the editor (Ryan: "Build out ideas 1-8!")
- **A band for your own tune.** A song has `chords` (one to a beat), a `band`, who `sits` out and `hits`. `withBand` writes the parts of everyone in the
  band from the tune and its chords, on tracks marked `auto`, again after every change (`keepUp`). A part you change stops being `auto`, and is
  yours. Playing a book's tune this way gives the same notes as `arrange` does (tested). `suggestChords` finds chords by what fits the notes
  best and how chords usually follow each other; for the tunes in the book it agrees with the printed chords about three times in four, and
  most of the rest are chords that would do as well. It suggests; the person chooses.
- **Match the dance.** Two strips above the notes: the dance's moves, and the chords. Big chords are on both steps of a balance (`balances`), in the
  first time through. A setting does the same for the dancers' music (`bigHits`, off).
- **Potatoes.** Four or eight steps, long-short-short on the first chord, before the dance (`countIn`, off). One potato is one dancer's step. The dancers
  stand still for them: `dancePlayer.lead`.
- **Play it in** (`keys` in `maker`). A piano or drum pads on the screen, the computer's keys by where they are rather than what's printed on them,
  or a piano keyboard (Web MIDI: Chrome, Edge and Firefox, not Safari). A recorded note goes to the nearest step, allowing for the time
  sound takes to come out. A whole recording is one Undo. If nothing else is playing there's a click.
- **Medleys** (`tidyMedley`, `medleyAt`): kept beside the tunes in `musicBox.sets`, chosen as `set:` and an id. The last tune goes on for as long as the dance does.
- **A tune by link** (`Score.pack`, `packTune`, `#tune=`), the same idea as a dance's link. The band's parts aren't in it, only who plays, so a tune
  and a band of seven is about 350 letters. **Never change the order things are packed in**: add a new kind instead. A link is from a stranger:
  sizes are limited while it's unpacked, `tidy` puts it right, and nothing is kept until the person says so.
- **An audio file** (`saver.mix`): the same sounds, worked out faster than they play. A WAV, because every device plays one and browsers can write it
  without help; the price is ten megabytes a minute. Inside Claude neither WAV nor MIDI files can be saved, and the page says so.
- **Sheet music** (`<script id="sheet">`, `Sheet.write`; no page, no sound). A reel is written in cut time and a jig in six-eight, as fiddlers' books
  do. A swung tune is written straight, with "Swing" at the top. Notes go to the nearest place a reader would look for them, and a
  short note is written as long as the gap it leaves, if that's nearly as long. A strain that comes round the same is written once, with two endings if only
  its last bars differ; a band's part that changes the second time is written out. Guitars and basses are written an octave up and
  whistles an octave down, as they always are. `tests/music.js` reads every tune and piece back from its sheet: every bar full, every note there,
  every sharp and flat right. The shapes are from the Bravura font (SIL Open Font License; the notice is in the script and in References).

### Tunes, bands and samples (Ryan: more old music, and samples for many instruments)
"Having a bunch of multi-instrument samples might make this more fun, and easier for people to approach." So the editor opens on 21 samples
with a ▶, and any band can take one over while it plays. Opening one shows its parts, ready to change; it's kept from the first change, not before.
- **One list of tunes, one list of bands.** A band (`BANDS`) is a list of players, each with something to do (`PLAYS`: the tune, a harmony
  under it, a slow line, chords after the beat, a walking bass, a drum pattern…), worked out from the tune and its chords. `on` says which
  times through they play, so a band builds. A new tune gets every band, and a new band every tune, with nothing more to write.
- **Pieces** (`PIECES`) have parts of their own, for music that is more than a tune and chords. They can be played by any band too.
- **How loud**: measured, not heard. The tune is about as loud as the bass and the drums or louder, in every band.
- **What's in it**: only music long out of copyright, whose age has a source. The composers all died before 1930 (Joplin in 1917 was the
  last). Dates of the new dance tunes, from the Fiddler's Companion: Petronella, Gow's Repository, 1817 or 1820. Staten Island, Aird's second volume, Glasgow,
  1782. The De'il Among the Tailors, about 1790. The Girl I Left Behind Me, words and music, Dublin, 1791. The College Hornpipe, an American
  manuscript of about 1766. Speed the Plough, John Moorehead, 1799 or 1800. Hull's Victory, Howe's Musician's Companion, 1842. Morpeth Rant, Joshua
  Jackson's manuscript, 1798. Off She Goes, the Calvert Collection, 1799. Smash the Windows, Cahusac's dances for 1809. Nonesuch, Playford's first
  edition, 1651. Deck the Halls is Nos Galan in Edward Jones's Welsh collection (1784 or 1794: sources differ). Planxty Irwin is by Carolan, who died in
  1738. God Rest You Merry was a broadsheet by about 1760, its tune in print by 1829. Jingle Bells is of 1857; its chorus was a different tune then,
  and ours is the one sung now.
- **The settings are ours**, checked against the Nottingham Music Database (the tunes) and Mutopia's free scores (Pachelbel, Petzold, Beethoven, Grieg,
  Joplin). The Canon is cut to its first twenty bars of tune; the Mountain King is Grieg's tune and bass in our own arrangement.
- **Left out on purpose**: Turkey in the Straw, Buffalo Gals and Oh! Susanna, which were blackface minstrel songs; and tunes whose age we couldn't find.

## The move editor (December 2026, Ryan)

Ryan asked for a node-based editor for moves, like the ones for video effects: paths to bend, for one dancer up to a whole square, in 2D and 3D, with
hands and feet, within what a body can do; moves that can be named, shared and used in any dance; and every basic move in it too, so that one that
looks wrong can be put right without programming. It's the sixth place at the top, **Moves**.

**What a move is.** Plain facts, never changed in place: `{ id, name, about, beats, size (1, 2, 3, 4 or 8), who, sym, any, people, holds }`. Each person has a
`path` of nodes (`t` the beat, `x`, `y` in metres from the middle, and a facing: an angle `a`, or `look`: the way they're going, backwards, the middle, or a person),
hands that go somewhere (`L`, `R`: forward, out, up, from their own body) and, if they're written out, `feet` (steps, touches and kicks). `holds` are joined hands
from one beat to another. All of it is in the engine ("Moves people make"), which never touches the page; `tests/moves.js`.

- **Smoothing.** Through the nodes goes the path with the least jerk (Flash and Hogan's finding about how people move their arms, and it suits walking to music):
  quintic pieces, smooth in speed and acceleration, still at both ends and at a stop. A node is **pinned** to its beat, or **free**, and then it's timed by how
  far it has to go. So an even walk needs no beats set at all.
- **Fitting a dance.** A move is laid where its dancers are standing: turned and shifted to the best fit, with the difference at each end blended in. The next
  move starts from where they end up. Partners, neighbors, a role, or a hands-four: `partsFor` finds everybody who can dance it at once.
- **What a body can do.** `handLimit` and `footLimit` keep a hand within the shoulder and elbow's range (less behind, less across, none through the body) and a foot within a
  stride and the hip's turn, from published joint ranges (the CDC's Joint Range of Motion Study; Soucie and others, 2010). The 3D skeleton reaches for the same
  places. A pose out of range slides to the nearest one in it. `moveProblems` says who would have to run, spin, bump or let go, and when.
- **In a dance's text.** The words are the move's name, as for any move ("Partner bramble twirl"). The move itself is a line at the end, `Move:` and its letters
  (`packMove`: about 200 for two people, with a check that catches damage). So a dance needs nothing from the device it was made on. **Never change the order things
  are packed in**; add a new kind instead. In a dance's link the moves come after the dance, each with a dot before it, so links without any are as they always were.
- **A basic move as nodes** (`traceMove`): the dance is danced, and its path is written down with as few nodes as keep it within 5 cm and 8 degrees, on whole beats
  where they can be. Its hands come with it, and the steps too for a balance, a set or a swing.
- **Your way of a basic move** (`useMine`): kept with what the call says (`sayOf`: "do-si-do, once"), and danced wherever that's called and the dancers stand
  the same way round, or any way round if everybody ends where somebody began. `TUNED` is the same list, built in for everybody: see ADDING-A-MOVE.md.

**The page** (`moveLab`; `moveBox` keeps the moves, in IndexedDB, and tells the engine). The floor is the ordinary drawing, in 2D or 3D, with a clear sheet over it (`ink`)
for the lines and handles; `geo` says where a place is on the screen and back again, for both views, so one set of tools works in both. A hand in 3D is dragged in
the plane facing you. Everything that can be dragged can also be typed or chosen at the side, and every change can be undone.

- **Easy first.** It opens dancing. The hint on the floor is one sentence. Everything has a name dancers use: *on beat*, *facing*, *take hands*.
- **The same for the other half.** Most moves are the same for whoever's opposite, so changing one changes both, until you say not.
- **It saves itself**, except a basic move, which is only changed once you say **Dance it this way**.
- A dance keeps the version it was given. Changing a move later doesn't change dances behind your back: **Update it in the dance** does it for the one on the floor.

### Easier to change (December 2026)
Ryan: "it's a bit difficult to edit the move itself. I was trying to fix the Dolphin heys and the two handed turns using the move editor but it's not easy." A basic move opened as a thicket: up to 28 points
for each dancer, everybody's at once, and dragging one put a kink in the line. Two people couldn't be made to move as one at all. The tools are in the engine (`src/engine/move-tools.js`): each takes a move and gives a new one.

- **Few points, and only the chosen dancer's** (`fewerNodes`): within 5 cm of the path it had. Where somebody faces the way they're going it says so, instead of an angle at every point, so they still do when the path is changed. A hey for four went from 22 points to 7.
- **Dragging bends the path** (`pullMove`): what's within two beats either side goes along, less the further off it is. *Moves only that*, *Bends a lot* and *Moves it all* are the other choices (`ed.reach`). The glow on the line shows how much.
- **Draw** (`drawMove`): a line drawn by hand, smoothed, with as few points as keep to it.
- **Move as one** (`ties`, `keepTogether`): who goes with whom, how (right behind, at the left, at the right, facing), how close and when. Dragging either moves the one in front, and the other is laid out again. *Right behind* walks where the other walked. Where that path turns back on itself they keep their distance and step round the turn, or they'd be walked into. A point a beat, and more only where the bend needs it.
  The points are really in the move, so it dances the same anywhere that has never heard of ties; a tie is only kept so it can be edited again. In a link it comes after everything else (a flag of 8), which earlier versions ignore.
- **Hands by dragging** (`takeHands`): a hand onto a hand holds it, and away lets go. The buttons change the hold there is, for as long as it lasted, rather than adding another on top: one button makes one hand both.
- **Words**: *points*, not nodes, on the page. Exact numbers are folded away.

### On a phone (December 2026)
Ryan: "Moves page didn't work on smaller iPhone screens." It opened, but the floor began so far down that only a strip of it showed, Play and the beats were off the screen, and a finger on the floor couldn't scroll to them.
- **The first screen has the whole tool**: the name, what to change and whose, the floor, Play and the beats, from the first iPhone SE up. The floor takes what's left (`--tall`, set in `fitFloor`). Who dances it, saving,
  and snapping are under the beats (`#mvMore`; `settleIn` moves them there and back). Held sideways, the floor stays on the left and the rest goes by on the right.
- **Nothing to drag is ever under a button**: the dancers are drawn below *Move* and *Draw* (`clear`), and on the shortest screens those and the hint are under the beats instead (`LOW`).
- **Fingers**: one on the floor or the beats scrolls the page, unless it's on something to drag. Two come closer or go away. Back returns to the same place in the list.
- **Fields are 16px there**, since an iPhone zooms in on anything smaller when it's tapped, and stays there. (The other pages have some smaller ones still.)
- `tests/moves-browser.js` tries six small screens with made-up fingers. It's Chromium, not Safari: a real iPhone is still the judge.

## Starting in 3D, really (December 2026, Ryan)

The preview opened flat for Ryan although 3D had been the standard since build 105. Two ways that could happen, both mended in build 107:

- **An old choice.** The page remembers the last view chosen, and it still knew one from before 3D was how everyone starts. It's forgotten once
  (`contra.3dfirst`); a choice made after that is kept.
- **Graphics that weren't ready.** If the browser couldn't start 3D at that very moment, the page gave up until it was opened again. Now it's flat for the
  moment and tries again: after 0.3 seconds, then 0.6, and so on, six times, and whenever the page is looked at again (`late3D`). What's remembered isn't touched.

## The dance map (December 2026, Ryan)

"A map that shows the location of famous contra dances and halls throughout North America… Your pet, if hatched, would jump in a 3d or 2d
car or plane to visit the place. The animation should take less than 5 seconds but would be very fanciful and fun."

Opened by the pin on the floor, or ☰ Menu › Dance floor. It's also how to change halls from the floor: there was a house button for that, which only
opened the menu, and Ryan took it away because the map is more fun. The menu still has the list, with the plain floor.

![A pet on its way to Peterborough in a minibus](pictures/dance-map.jpg)

- **It works with no signal**, like everything else, so there are no map tiles: the whole map is one part of the page, fetched the first time it's opened and then kept. `EARTH` is Natural Earth's land, lakes,
  countries and states (public domain) to about a kilometer in North America and a few kilometers in Europe, Australia and New Zealand, packed into 37 KB by `tools/pack-map.js`.
  A shape that goes over the horizon is filled by following the edge of the ball. When the land right behind the ball is part of it, that comes out inside out and would paint every sea green (it did,
  halfway to Australia), so `fills` compares which way round it came out with which way it's stored (`way`) and turns it back. The map's test turns the globe to six such oceans.
- **A globe, not a flat map**: each place is a direction from the Earth's middle, turned and looked at from far away (`danceMap.spot`). Alaska isn't
  stretched, and it turns under a finger. The land is only drawn again when it moves.
- **Gold star**: a hall you can dance in here. Nothing else is a star: a hall on the list to build (docs/HALLS.md) had an open one, which confused people (Ryan). It has the same dot or diamond as any other place, and its card says how hard it would be.
  **Dot**: a place to dance. **Diamond**: a festival, weekend or camp. A **small diamond beside** a star or a dot: a dance weekend is held there too. The key over the list says so. Shapes, not only colours. Pins that would overlap become one with a number;
  tapping it goes closer. Everything on the map is in the list beside it as well, for keyboards and screen readers.
- **A weekend at a place that's on the map isn't another place** (Ryan, build 126: "ContraCopia and Philadelphia are listed as separate locations, even though both take place at the same place, and only the Philadelphia dance has a star"). A weekend, festival or camp session in the same hall, on the
  same grounds or a few minutes' walk away has a `host` and no town or pin of its own (`more-places.js` says how). `places.js` gives each host its `weekends`: 57 of them, at 36 places (ten at Pinewoods). The host has the small diamond, on the map and in the list, and its card has each weekend as a line to open, with its dates, story and
  website. The list still has the weekends by month, each saying where it is, and the search still finds them; choosing one goes to its host's card with that weekend open under the name (`danceMap.weekend`), and the pet talks about it. One abroad is only on its host's card. A visit saved for a weekend that had a pin counts for its host (`homeOf`). Two places in one
  building fail the test.
- **What's written about a place has to make sense by itself** (Ryan, build 126: "When a band once couldn't cover the rent, a Grange member told them, 'Don't worry about it tonight', which makes no sense"). Every line about every place was read again then. A fact is read alone, by a stranger: who, what and why it matters are in it, and "it" and "that" don't lean on the line before. If the story takes
  more room, give it the room, or leave it out. A joke can be silly, but what it's about has to be on the card, or known to anybody. And the pet is a bunny, a cat, a bear, a dragon, a chick or a sprout, so it doesn't bark (the test listens).
- **Facts from strangers' calendars go out of date**, so a card gives a day only when it's settled, links to the place's own site, and says to check.
- **What's on each hall's card** (Ryan: "list as many of them as possible"): `NOTES` has the dances held there (when, what, a few words), true stories
  about the place, and the pet's lines. The card says when they were gathered (`NOTES_READ`). The search looks through them, so "tango" finds the halls with
  tango. ☰ Menu › Dance floor › **About this hall** opens the card without a journey (`danceMap.about`). Sources are in docs/HALLS.md.
- **Every dance we could find** (Ryan, December 2026: "having 40 or so locations tends to make it seem a little difficult to find a dance"): `MORE_PLACES`, in
  the atlas, adds the weekly, monthly and better contras of the United States and Canada, and the dance weekends and camps, that have a date ahead. One line each, with its website and
  its hall. They join `PLACES` and `NOTES`, so everything that works for one place works for them. How they were chosen, where each was read, and those we couldn't confirm: PLACES.md.
- **The rest of the world** (Ryan, December 2026: "I would like to add a few more dots onto the global map"): `WORLD_PLACES`, 50 more in Europe, Australia and New Zealand, with a heading of their own in the list, "Around the world",
  by country (`abroad`). Contra is rarer there, so a group that dances a few times a year counts, as `often: 'seldom'`. The map still opens on North America, and you turn the globe to the rest. (There were to be buttons straight to North America, Europe and Oceania; Ryan left them out, for space is limited.) Nothing goes by road over water (`landOf`): the pet flies from London
  to Paris. `EARTH.names` has the countries as well, marked `*`, for they're always written whole.
- **Finding one among hundreds**: **All, Weekly, Monthly or more, Weekends** over the list (`danceMap.when`, from `often` and `month`), and the globe shows only what the list does
  (`danceMap.shown`), when you search as well. The dances are under their state or province (`stateOf`), and the weekends under the month they begin. A row says when, and a card has the address.
  Tapping a pin whose places never come apart (two halls round the corner from each other) lists them (`danceMap.bunch`).
- **Every place can be chosen on the map** (Ryan: Brooklyn couldn't be, so close to Manhattan). The map goes five times closer than it did (`RMAX`). Places that are still on top of each other
  there, a few streets apart, hang in a fan round their spot, each on a thread (`knots`, `fanOf`, from `FAN` in). The test taps its way to every place from the whole map:
  three taps at most, four on a phone. Choosing one that's already in view close up keeps the map as close as it is (`stay`).
- **The biggest dance's name comes first** (Ryan: Arden, small and monthly, stood where Philadelphia, large and weekly, should). `sizeOf`: how often it meets, a little more for a hall you can
  dance in here, and more for a dance that goes by a great city's name (`CITIES`). The biggest gives a shared pin its place and its name, names are written biggest first, and the biggest are
  always named. A gold number means there's a hall you can dance in behind it. On the whole map the pet is drawn smaller, so it doesn't stand in front of half of New England.
- **One list for halls and places.** `PLACES` with a `hall` makes the menu of dance halls, so a new hall can't be on one and not the other.

**The journeys** (`journeys`). `moment(s)` says where the vehicle and the pet are, s seconds in; `solid` (3D) and `flat` (2D) only draw it, so both views
make the same journey. Every one is the same three acts: the vehicle comes to the pet and it somersaults in; the trip, with the map moving below;
it hops out, with confetti. 3.3 to 4.8 seconds, by how far it is. The place's card is there from the start, and a tap skips to the end.

- **By distance** (`near`, in kilometers): the convertible and the minibus up to about a day or two's drive, the propeller plane for long ways. The plane
  climbs toward you and over your shoulder, and comes down again at the other end.
- **Surprises** (`egg`), about one trip in four: a hot-air balloon, a tugboat or a submarine between two places by the same sea, a bicycle on a short
  hop, and a unicycle, juggling. "Travel again" picks something different.
- **The pet is the one you hatched**, hat and all, from the same model as on the floor.
- An egg travels too (Ryan, build 107), and with the pet switched off the vehicle makes the trip by itself, so there's always a journey. With *less motion* asked for on the device, the pet is simply there.
- The dancers behind aren't drawn during a journey, or at all behind the map on a phone, so it stays smooth. The dance and its music go on.

**A new way to travel** needs a line in `RIDES`, a model in `MODELS`, a drawing in `FLAT`, and its movement in `moment` if none of the others' will do.
`tests/map-browser.js` tries every one in both views.

## Waltz Break! (December 2026, Ryan)

Ryan asked for "a fun minigame called Waltz Break!": "a rhythm game, first and foremost, but based on actual folk waltzing", that is "remarkably fun", uses the
music editor, and has 3D views "that allow players to enjoy the beauty of the dance halls as they waltz", with combos. A waltz is what a contra dance plays before
the break and at the end of the night, so it's the right game to find here.

**What you do is what a waltzer does.** Left foot, right foot, and the lead (the hands). Waltz steps alternate, and the foot that takes the *one* changes with every
bar, so two bars are six steps and that's how the steps are planned (`unitsOf`). The lark begins with the left and the robin with the right. The lead for a figure is
given on the three, just before it, as it is on the floor. Where the hands stay up (a twirl), you hold the key.

- **Easy**: only the one, with either foot. **Medium**: all three steps, and a figure in every eight bars. **Hard**: your feet follow the tune's own rhythm
  (running steps, one and three, or one long step and a wait), there's a figure in every four bars, and less room for error. **Expert**: the band plays 15% faster, more of the
  tune's rhythm is in your feet, steps show later, and a slip costs twice as much. (Ryan: "I also want you to have difficulty options, much like other games." The first three were called Gentle, Flowing and Flying at first.) **Walk me through it** teaches the first two in a minute and a half. It starts on Easy (Ryan), and then on whichever you picked last.
- **Being in time makes the dance grow**: from the box step, to travelling, to turning (half round in each bar), to sailing right round the hall. The band grows with it,
  from the tune, chords and bass to everybody. A missed step costs a little of that and never ends the dance: nobody is thrown off a dance floor.
- **Figures**: twirl, promenade, away and together, lark goes and robin goes, sweetheart, cross-step, two twirls, pivots, and a dip on the last note. The same one again
  soon is worth less, and ↓ asks for another. Each begins and ends in waltz hold facing the line of dance, so that any can follow any.
- **Everybody goes counterclockwise**, the quicker couples outside and the slower ones nearer the middle. Your footprints stay on the floor for a while, gold where you were in time.

**In time with the sound.** The game goes by the sound's own clock (`sound.follow`), takes off what the browser says about how late its sound comes out, and what you've
set yourself by tapping along. When a dozen steps are all late, or all early, by the same amount, the beat moves to meet them, once in a dance, and says so
(`drift`): wireless headphones are often a tenth of a second late or more, and nobody should have to know that to have fun.

**How hard it is was set with pretend players** (`tests/waltz.js`): exact, good, fair, sloppy, late, a beginner, two that press everything, and one asleep, in every tune
and level. Good timing (within about 0.025 seconds) gets five stars up to Hard and four on Expert; fair (0.045) gets four or more on Easy and Medium, four on Hard and three on Expert; pressing everything gets one. The whole band is in after about half a minute of good
dancing. No person has tuned it yet, so the numbers in `LEVELS` and `GOT` are the place to look if it feels too hard or too easy.

**The dancers** are the simulator's own bodies, but not its engine's: a waltz has no hands-fours, so `moment` says where each figure has the two of them, `pose`
evens that out, and `feet` puts each foot down where its dancer is about to be and leaves it there until the other has taken over. `View3D` draws people from anywhere now
(`draw(c, t, { figures, camera, paint, names })`).

**The logo** (Ryan: "a fun, retro 80s style look", "kind of like an arcade game") is chrome and neon, a striped sunset and a grid. There's nobody in it, on purpose: Ryan doesn't want the logo to say who dances which role. It's one drawing in the page, every letter a
path, so it needs no font. Its colours are its own, as a picture's are, and the rest of the game keeps to the theme's. It stands in the hall beside the first page, and above it on a phone, and keeps still when the device asks for less motion.
`docs/pictures/waltz-break.svg` is the same picture for other places.

**Any hall will do.** `clearOf` looks at what's built in a hall and finds the biggest clear floor, or the biggest way round if there are posts in the middle. The camera moves with you
and never turns with you: a slow look round the hall, from the middle, from behind and from in front, changing with the phrases. It keeps out of lamps, beams and posts, rises over other
couples, and never goes faster than a brisk walk. *The corner, keeping still* is a choice, and what you get when the device asks for less motion.

**Tunes.** Everything in the songbook in bars of three, and every tune of your own. *Change this tune* opens one in Music, *Write a waltz* starts one with a backing band, and *Waltz to it* brings it back.
A drum track called **Steps** is danced as it's written: the kick drum is your left foot and the snare your right. *Keep my steps in the tune* makes one from what you just did. Three old waltzes were added, and two new ones:

- *The South Wind*: Irish, in Edward Bunting's collection of 1809 (ttadev.org, with settings compared at folktunefinder.com).
- *Sheebeg and Sheemore*: Turlough O'Carolan, 1670 to 1738, "probably the first composed" of his tunes (tunearch.org).
- *Over the Waves*: Juventino Rosas, published 1888; he died in 1894 (tunearch.org, Wikipedia).
- *The Waltz Before the Break* and *Three Times Round the Hall* were written for this. *Ashokan Farewell* and other waltzes people love at contra dances are still in copyright, so they aren't here; anyone can bring in a file of one for themselves.
- Seven bands had no drumming in three, and now do (`waltz` in `BANDS`).

**Where the waltzing comes from**: Colin Hume's notes on waltzing (colinhume.com/dtwaltz.htm: count in sixes, the first step is the long one, half a turn in each bar); Dance Literacy on the waltz
(the box, the hesitation, the line of dance, the hand going up before a turn); Stanford's Social Dance pages (cross-step waltz; "The fast lane is on the outside"); and the Library of Dance's list of waltz
variations (the names of holds, and pivots). In cross-step waltz at Stanford the lark's right foot crosses first; here every figure begins on the lark's left, so the first cross is the left one.

## Dancers people make (December 2026, Ryan)

"I also want the ability for people to build their own contra dancer(s) and save them so they can see them dancing in the sets… Users should also be able to create their
'Primary' character and 'Favorite Partner' character, who they will start dances with."

![Dancers made in My dancers, on the floor of the Spanish Ballroom](pictures/my-dancers.jpg)

**What was decided**

- **They join the dance; nothing else changes.** With nobody made, the floor is drawn exactly as before. A saved dancer takes an ordinary dancer's place (`folks.cast`,
  after every `build`), and `wearing(d)` says so to everything else. The engine knows nothing about them.
- **Who dances where** (`Folk.cast`): the Primary and Favorite Partner are partners in the couple nearest the top (or the middle, or the bottom, as chosen), then everyone
  else who's ticked, from that couple outward, so you meet the people you've made. Someone who dances either role takes whichever place is left. Nobody is put in a role they
  don't dance, except the Partner when both of you asked for the same one. More dancers than places: the rest sit out, and the window says so.
- **Anyone can have anything.** No choice depends on another, in the lists or in Surprise me: beards and skirts, any body, any piercing. There's no question about gender. Role
  is only which side they like to dance. Head coverings are in a group of their own, not among the fancy dress, and a holiday hat never goes on top of one, or of any hat chosen.
- **Found at a glance**: a star over the Primary and a heart over the Partner, everyone's names if you like, and *Find on the floor* follows them. On the flat floor, a ring in
  the colour of their hair or hat.
- **In their role's colour** (Learn, the move editor, or when it's ticked in Clothes) their clothes change like everyone's; their faces don't.

**How a dancer is made**

- `Folk` holds every list (`L`), every choice and its usual value (`F`), and `tidyLook`, which turns anything at all into a proper dancer. A saved dancer is
  `{ v: 1, id, name, says, role, in, look }`.
- `folkMade(look)` builds one body for one dancer, in sections (head, hair, hat, top…). Each section notes which choices it read, so moving a slider for the nose doesn't remake the
  shoes. It hangs on the same 13 bones as everyone's, so all the dancing works as it is.
- `folkPaint` paints one picture for each: the face, freckles, tattoos, prints, the name badge. Everything is drawn for the simulator: no logos, no known characters, nobody's art.
- `folkGL` draws them. Bodies are made one at a time between frames, and an ordinary dancer in the same colours stands in until then. Further away, and in shadows and
  reflections, a lighter list of corners is used (`folkLight`); pictures are only as big as they look. A dancer has about four times the triangles of an ordinary one close up.
- Skirts are everybody's cloth, so they swing the same way.

**Adding something** (a hairstyle, a hat, a tattoo): add it to the end of its list in `Folk.L`, then draw it: `HAIR_STYLES`, `folkHat`, `INKS`, `LEG_CUT` and so on. The window finds it by
itself. `tests/folk.js` checks that each has a name and turns up by chance.

**For good:** once this is out, people have files. Never rename or take away an id, or change what a number means. A new choice needs a usual value that leaves old dancers looking as they did. If
the format ever has to change, raise `V` and keep reading the old one; `tests/folk.js` has a dancer from the first version that must always read the same.

## How fine the picture is (build 110, Ryan)

"Can you also alter the shaders in the 3d view to allow for glossy (reflective) dance floors, and to show more light sources? I would like to showcase the fairy lights in the pavilion (night)
scene… I would love for dynamics graphics quality, with higher-end computers showing more sophisticated shaders and light sources."

![The Avonworth Pavilion at night, at High](pictures/hall-avonworth-night.jpg)

**What was decided**

- **Five levels** (`GFX.levels`; ☰ Menu › Dance floor › Graphics). *Simple* and *Standard* draw as the page always did, and *VERY low* leaves out all it can (below). *High* and *Best* add reflections that soften with height, light from
  where the lamps really are, soft shadows and a glow. Learn and the move editor stay at Standard: there it's the move that matters.
- **Automatic** is usual. It begins from what the device is (`GFX.begin`: High on most, Standard on a small one or where the browser has no graphics card to draw with), times a few whole pictures, and
  goes up if they take under `FAST` thousandths of a second or down if over `SLOW`. It also steps down if the dancing itself turns slow, one level at a time. Phones and tablets stop at High.
  What it settles on is kept (`contra.gfxAuto`) and shown under Graphics, so somebody can tell us. The numbers are guesses until it's been tried on real machines.
- **One pavilion with a Night button**, not two halls: it's one place, with one story and one pin on the map. The button is on the floor beside the places to watch from, only where a hall has a night.
- **Floor shine** (Matte, As it is, Just polished) is for all levels but Simple and VERY low. "As it is" is each hall's own `gloss`.

**How it works** (`GFX`, `lightsOf`, `roomLight`, `FINE`, `fineKit`, then `finer` and `glossy` in `Renderer3D`)

- *Lights.* Each lamp in a hall and each bulb on a string is a light. Close together they count as one (`lightsOf`). What they do to the floor, and to the air all through the room after dark, is worked
  out once for each hall and kept as two small pictures (`roomLight`). Each dancer is lit by the nearest few (4, or 8 at Best), so they brighten as they turn under a string.
- *The floor.* First the hall and dancers upside down into a picture of their own, with each thing's height kept beside its colour; then a softened copy; then the floor mixes the two, sharp at the feet and softer
  higher up, stronger the lower you look, and broken a little from board to board. At night the brightest things in it are made brighter still, or the bulbs would be lost.
- *Shadows* are drawn into one picture too: one straight down, and one away from each of the nearest lights, all softened.
- *The glow* is whatever is very bright, softened and added back. There's none on the plain floor in a light theme: the page itself would glow.
- The floor's shader is made from `SHADERS.floor` by swapping its last line, and the dancers' by `LIGHTS`, so the boards are the same boards and the clothes the same clothes. `FINE.floor` says so if that line changes.
  Saved dancers' shaders are made from the same ones (`folkShaders`), so they're lit the same way.
- If a device can't make any of it, `me.plainer` is set and it's Standard from then on.

**VERY low, for the slowest computers (January 2027).** Ryan tried the 3D view on a low-end computer, and it was "very laggy": "turn off shadows, turn off reflections, and make the shaders as simple as possible." It's a level of its own, below Simple, which draws as it did; the name is his ("emphasize that it's very low, like 'VERY low'").

- *What goes:* shadows (everybody drawn a second time), reflections (already gone), patterns in cloth (each becomes the colour it makes from far away), the grain of the floor, bright edges, the glow round small
  lights, and the smoothing of edges. On the ship: foam, ripples, clouds, planks, and whatever was reflected in the sea. *What stays:* everyone's shape, colours, face and place, the halls, the band, and the dance.
- *How:* a graphics card works once for each corner of a shape and once for each dot on the screen, and there are far more dots. So the light is worked out at the corners, and a dot is only given its colour (`LOWEST` in
  `lowest.js`, `LOWEST_SEA` in `lowest-sea.js`). The dancers are made of flat faces, each lit one way, so they look nearly the same. Each of these shaders is made from the usual one, so a change to how bodies are put
  together is in both. The usual ones aren't made at all on a computer that starts there.
- *Edge smoothing* took about as long as all the rest, and a canvas either has it or hasn't, from the first time it's drawn on. So going to or from it takes a new canvas and renderer (`misfit`, `View3D.swap`).
- *Automatic* now remembers when it has come down to Simple or VERY low, and begins there next time. It only leaves Simple if a picture takes half of `FAST`, and VERY low a quarter, since the next one up takes so much longer.
  What it settled on is kept by name, not by number.
- *Measured* on a computer with no graphics card, 24 dancers, thousandths of a second for the card to draw a picture (Simple, VERY low; Standard for comparison): plain floor 58, 20 (89); Nelson 66, 23 (112); Avonworth at night 71, 24
  (136); the ship 119, 42 (119). 448 dancers at Glen Echo: 141, where Standard takes 598.
- *For every level*, keeping arms out of bodies (`clear.js`) takes two-fifths of the time it did, with exactly the same answers: it now sees at once when a body is nowhere near.

`tests/graphics-browser.js` draws every level in every kind of place, and tries Automatic with made-up speeds.

## One home for the settings, one for playing (December 2026)
Step 4 of splitting the app into parts. Before, the checkbox or list on the page *was* the setting, read in some 135 places, and any file could move
the beat. Neither class knows about the page, so `tests/classes.js` tries both without a browser.
- **`settings`** (the class is `src/app/settings/settings.js`): `settings.hall` reads one, `settings.set('hall', 'nelson')` changes it, `settings.on('hall', fn)`
  tells you. Numbers are numbers. Writing `settings.hall = …` is an error, so there's one way in.
  `forNow` uses a value without remembering it (a slider being dragged; 3D turned off because the device can't draw it), and only those who `follow` a
  setting hear of it.
- **What settings there are** is in `src/app/settings/list.js` (`SETTINGS`): where each starts, and what it can be. **`controls.js`** beside it ties each to the
  control with the same id. A new setting needs a line in the list and a control on the page: remembering it and backing it up come by themselves. The browser
  test checks that they agree.
- **Never rename a setting**: people have it saved as `contra.set.` and its name (`contra.hands` and `contra.roles` are older, so they have a `key`).
- **`dancePlayer`** (the class is `src/app/floor/player.js`; made in `open-dance.js`, and `playing.js` has who listens): `play`, `pause`, `seek`, `back`, `forward`, and `tick` every frame; `beat`, `playing` and `lead`
  (the count-in left) can only be read. It asks for the tempo, the count-in, the stretch to repeat and the sound's clock, and tells the Play buttons and the band.
  `seek(t)` and `setPlaying(on)` are short for it.
- Learn, the move editor, a move's close-up, the music editor and Waltz Break! still have players of their own, and the last two their own settings.

## From a beat to a picture (December 2026)
Step 5 of splitting the app into parts. One long function, `make3D`, used to do everything a 3D picture needs. Now each layer hands the next plain data:
1. **The engine** says where everyone is, with their feet and hands (`poseAt`, `feetAt`, `handsAt`).
2. **The body** (`src/body/`) makes a *person* of each dancer: `peopleAt` (where every part of them is, evened out), `posed` (their bones), `dressed` (their clothes, hat and colours).
3. **The scene** (`sceneAt`, `src/scene/scene.js`) puts them in a hall, with the band (`bandAt`), the trails on the floor (`trailsAt`) and a place to watch from. `lights.js` says which lamps light whom.
4. **The renderer** (`Renderer3D`) draws that. It asks nobody where anything is.

The flat floor skips the body: `flatSceneAt` (`scene/flat-scene.js`) is the dance and the beat, the hands-fours (`fours.js`), who's out, and where everything is seen from straight above; `Renderer2D` draws it.

- **Two renderers, one method.** `new Renderer2D(canvas).draw(scene)` and `new Renderer3D(canvas, letters).draw(scene)`. Neither looks anything up on the page or in the settings: colors, sizes, names and what to show
  come in the scene, and how fine to draw comes by `choose`. `Renderer3D` does ask the device what it can do, for Automatic. The words over both pictures (tags, names, speech bubbles) are drawn by the same code, `Lettering`.
- **Two views, used the same way** (`src/app/views/`). A view is the app's part: `FlatView` has a canvas and `View3D` an element with buttons, dragging and the keyboard; each has a camera and a renderer, reads the settings, and
  has `draw(c, t, q)`. The floor (`floor2`, `floor3`), Learn and the move editor have one of each and draw on whichever is showing; Waltz Break! has a `View3D`, and the little pictures of moves have a `FlatView`.
- **`FlatCamera`** (`scene/flat-camera.js`) fits everyone in, zooms (`zoom`) and stays where it's dragged (`pan`) or with whoever's followed. `aim` says where everything is on the picture, for drawing and for tapping (`floorPlace()`).

- **`Camera`** (`src/scene/camera.js`) is where the dance is watched from: its `view`, how far it's been turned, tipped and brought closer by hand, and the glide from one place to the next.
  Dragging and the buttons only tell it (`look`, `drag`, `turn`, `nearer`). `aim` is where it wants to be; `glide` is where it is now (`camera.now`). Each 3D view has one of its own: `floor3.camera`.
- **The body and the scene ask nothing of the app.** What they need is handed to them: `night` for a hall after dark (`hallPlace(id, bounds, dance, night)`), `playing` and `beatFor` (seconds a beat lasts) for the ship's guns.
- **Person, not figure.** In the 3D code, "figure" used to mean somebody's body. Now a figure is only ever something you dance.
- **Dancers people make**: who has whose place in a dance is the body's (`folkSeat`, `folkAt`, `body/people/seats.js`); who they are and what's kept is the app's (`folks`, `app/dancers/my-dancers.js`); how they're drawn is the renderer's (`render/3d/my-dancers.js`).
- **`tools/compare-people.js`** draws some 60 sets of pictures of the dancers, before and now, and says which differ: holds, clothes, hats, made dancers, every fineness, both floors, dragged and gliding, Learn, the move
  editor and Waltz Break!. Hands held one centimeter higher show up in it. With `TIME=1` it compares how long a picture takes instead.

## A file for each figure (December 2026)

Nicole's words for it: a **figure** is the idea ("allemande"), a **move** is one use of it in a dance ("neighbor allemande left 1½, 8 beats"). Everything about a figure used
to be spread over about 14 tables, half of them by its code and half by its name. Now it's in one file, `src/figures/allemande.js`: its path, hands, beats, difficulty,
how to do it, its place in the editor, picture, lesson and the pet's lines. `figure.js` says what each line means.

- **Figures are plain facts, not a family of classes.** A roll away or a hey wouldn't fit under one parent. A figure that's nearly another (an arm turn is an allemande by
  the elbow) is one of its `versions`, and says only what's different. A hand turn has a path of its own, so it's a figure of its own.
- **The tables are still there, made from the files** (`byFigure` by code, `byName` by name), so the rest of the simulator didn't have to change. The figures moved
  a family at a time: the allemande's first, then the other contra figures, then English and squares. Nothing is written into the tables by hand any more, but for a few lines that aren't figures (a cue, a move somebody made).
- **They were moved by a script,** word for word, not copied by hand, and every table, lesson and picture was then compared with the ones from before. What can be left out
  of a file is what nobody had written: `tests/figure-files.js` lists the figures with no hold or footwork for Step by step, and the ones the pet has nothing to say about.
- **When the same dance move has several names in the editor** (a robins chain and a larks chain; a circle and a broken circle), they share a file as versions. So do two figures that are one
  idea done two ways (box the gnat and swat the flea, a do-si-do and a seesaw; pass through, trade and cross, which all walk past someone).
- **Two figures the page never offers** (a circular hey for a longer set, and turning to face someone) have files with no editor part, picture or lesson.
- **What isn't in the file.** Reading a dance's words, because the first of some 160 rules that matches wins, so their order across figures is part of how they work. How figures fit
  together (a swing opening into a hey), which is about two figures. And lists that are choices about the page, such as the order of the editor's list and what Learn suggests first.
- **The files are part of the engine's function,** so a path can use the engine's helpers and the tests can run them alone. The words and pictures travel with every copy of the engine
  (the background ratings, the bowling game): about a fifth more. A picture is drawn with the page's tools, so its `draw` is handed them and reaches for nothing itself.

## One home for the open dance (December 2026)
Step 7 of splitting the app into parts, the first of three. Before, a shared object called `state` had the dance, who's followed, the editor's own bits and pieces and
a few notes to self, and anybody could change any of it. One long function, `build`, put a dance on the floor: it knew some fifteen other parts of the page, and told
each what to do.
- **`floorDance`** (the class is `src/app/floor/floor-dance.js`; made in `open-dance.js`) has the dance on the floor: `written`, as the words say it; `danced`, who is where at every beat;
  `couple` and `dancer`, who's being followed; `level` and `ratings`, which come a moment later. The class knows nothing about the page, so `tests/classes.js` tries it without a browser.
- **Two ways in.** `floorDance.read(text)` puts words on the floor (`runText()` does it with what's in the Text tab). `floorDance.follow(couple, dancer)` follows somebody, and `follow(null)`
  stops. Writing `floorDance.couple = …` is an error.
- **Whoever shows something about the dance asks to be told,** in its own file: `floorDance.on('dance', renderRows)`. So a new panel needs no change anywhere else. It also tells `'follow'`
  and `'rated'`. They're told in the order the files are in; only one thing counts on that, the player, which has to know the dance's length before anybody asks what beat it is, so it's in
  `open-dance.js`, first.
- **`said` and `written`**: a card can leave something out ("Becket", but not which way), and the dancing shows what it must be. `said` is what the card says, `written` what's right.
- **Changing the dance** is still the editor's: it changes the moves in `written`, then `commit()` writes the dance out as words, remembers it for undo, and reads it again. **`openDance(text, { card, base })`**
  is how another dance takes the floor, from wherever it comes: a featured one, a card, a photo, a link, a blank one.
- **What's only one part's business is there now:** `editor` (`editor/parts.js`) has the move that's open and the one being set up; `onCard` (`editor/saving.js`) says which card the dance is on.
- **How it was checked:** `tests/classes.js`; and the page from before and this one were opened together, every test dance put on both, somebody followed, a move taken out and put back, the settings
  changed, a card pasted, a link opened, and everything both showed compared after each: the same, at 198 moments.

## A front door for each folder (December 2026)
Step 7 of splitting the app into parts, the second of three. The files are pasted together, so any of them could use any name in another, and did: the list of moves was inside the editor, though
Learn, the move editor, the music editor, the cards and Checks all needed it, and 23 files lay loose in `src/app/` in no order.
- **Every file in the app has a folder** (`docs/README.md` has the map); only `start.js`, which sets it all going, is outside one. `shared/` is what everybody needs, and `move-list/` is the moves as the page shows
  them. `controls.js` and `buttons.js` are gone: a button's code is with the thing it belongs to.
- **Each folder has a front door**: its `README.md` says what's in it, and under "What others may use" the names the others may use. Everything else is the folder's own business, so it can be changed
  without looking anywhere else. It's the difference between public and private in other languages.
- **`tests/front-doors.js` checks it,** on every pull request: nobody uses a name that isn't on the list, or changes one of another folder's; a layer never reaches up; only the app touches the page;
  `shared/` counts on nobody but the settings; no name is made twice (the second would quietly take the first one's place); and every file is in its folder's README.
  `node tests/front-doors.js list` says who uses what of whom.
- **When it complains**, there are three ways out, best first: use something that's on the list already; have the other folder do the job, or tell you when it happens (`on`); or put the name on the list, with
  what it's for. A long list is a sign that two folders are really one, or that something in between is missing.
- **What it can't see**: the engine and the figures are one function, and have `Contra` for a front door already. And the page itself is still everybody's: any file can find any button by its id.
- **How it was checked:** the page from before and this one, side by side as for the open dance, with every button and setting that moved pressed on both: the same, at 244 moments.

## Casting off after leading up the center (Nicole, December 2026)
Chorus Jig's A2: "The hand holding for the casting isn't quite right." The ones were casting alone, round the outside, while the twos led up the middle
holding hands: the English way, which a proper set got even when the dance was a contra.

- **The shape.** The ones come up the center only as far as the twos, between them: a line of four facing up. Each one then turns with the two beside
  them, walking forward while the two backs up, three quarters round, until they face in with the ones a place down. It's the same turn as the gate
  after leading up.
- **The hold** is a choice on the figure (`hold` in `cast-off.js`; `HOLDINGS` in the move list). *Hand hold*, when the dance doesn't say: near hands, the
  twos' palms up and the ones' palms down on them. *Cozy hold*: near arms round each other's backs. *On their own*: no hands, the cast as it was. The
  dance's words say which ("Ones cast off in cozy hold"), so it's kept when a dance is saved or shared.
- **One figure.** The contra cast, "cast down" and "long cast" are all `castOff` (Nicole). English dances go on casting as they did, unless the dance
  names a hold.
- **Palms** (`over` on a hold, `turn` on a hand): 1 is a palm facing up, -1 one facing down, resting on it. Only this cast uses it so far.
- **Making room** (Nicole): in a contra, while the ones go down the outside the others take a step in, and while they lead down the middle a step back
  (`aside`, `ASIDE`, 25 cm, in `shared.js`). If the ones come straight back they stay there till then (`away`, `cameBack`, worked out in `compile`).
  Before, they stood still, or gave 6 cm. The ones' lane down the outside is 15 cm closer in, now there's room. English dances are as they were.
- **Coming straight back up the center**, the ones turn in toward each other at the bottom (`turnIn`; Nicole), and change to the other near hands
  as they do, so their outside hands are free for the cast.
- A proper dance with "balance and swing" on one line is a contra, as one with "swing" already was.

## Contra corners as one walk (Nicole, December 2026)
"Ideally, the ones should never be stopped, and should keep relatively smooth momentum (like a differently shaped hey, with allemands mixed in)." It was
four allemandes one after another: the ones nearly stopped three times and stood for the last two beats.

- **The path** (`cornersWalk` in `contra-corners.js`): circles with straight lines between them, like a belt round four wheels. Partner's circle is in the middle
  of the couple, clockwise; each corner's is a step in from the corner's place, the other way. An even walk all the way, about half a meter a beat,
  slowing only in the last beat for the balance. They finish where they used to, facing each other in the middle.
- **A corner** walks round the same point, always opposite: out to meet the active, once round, and home. They stand in between.
- **Hands** are held while the two are near enough, so the times come out of the path, not a list.
- **At an end of the line** with nobody for a corner, the active walks round the place where they'd be, and is on time for their partner. (They used to stand.)
- It keeps its own timing in the flow between moves (`FLOW_TIMED`): stretched to carry through at one end, the walk was no longer even.

## Balance and swing: hands and arms (Nicole, December 2026)
- **A balance before a swing is by both hands** (`both`, set in `compile`), whether the dance has them on one line or two. A hand the dance names wins,
  and "no hands" means none. The lark's left and the robin's right stay joined into the swing; the other two let go on the last "and" of the balance
  and go in one sweep to the back and the shoulder (`after`, `sweep` on a hold; `from`, `go` on a hand). They used to wait at the height of the hold.
- **They swing closer:** 44 cm apart, not 50 (`swingRadius`), and turned a little more to face each other (`SWING_TURN` in `swing.js`: 29 degrees, not 45). At
  50 cm the lark's arm couldn't reach round the robin: it went through their chest. At 40 the flow between moves found them too close, and stopped them.
- **The lark's right arm goes round** (`armRound` in `skeleton.js`): past the robin's side, under their arm, the wrist at the edge of their back and the hand
  bent round onto the left shoulder blade. It's worked out from where both bodies are drawn and how big they are front to back and side to side (`round`, `broad`),
  so it fits any two, made dancers too: where an arm is too short to get that far, the hand lies on the back as far round as it reaches, never in it (`lay`). Elbows are out (`elbows`)
  whenever two are this close, or they'd be in their own ribs.
- **From above**, a swing's arms bend at the elbow; they were drawn as curves.
- **Out of a swing** (`unsafe` in `flow.js`): where carrying on at full pace would bring somebody too close, the swing now finishes in its own time and they step off at
  full pace, before stopping is tried. Some swings used to stop dead there.
- **In and out** (`rockGap` in `shared.js`), for a balance before a swing, a box the gnat or a swat the flea (`rocks`; `rock` on the balance, `rocked` on the move after). As
  dancers count it: they close in until beat 2, to 42 cm apart, a little nearer than a swing; press there till the "and"; push away until beat 4, a foot further apart
  (six inches each); and on the "and" pull each other in. The next move starts from that stretch, already on its way in. Other balances are as they were: in
  and back to where they stood. The next move still reckons from the dancers' places (`home`), so where everyone goes doesn't depend on the balance.
- **Walked into:** the move before carries on into it, where other balances begin afresh, and from three quarters of a beat before it the gap between the
  two only gets smaller (`closingAt` in `flow.js`). Many moves open out to the dancers' places as they end (a hey, a chain, a do-si-do), and the two drifted apart
  just before coming in.
- **An allemande is palm to palm** (`high` on a hold; `up` in `moving.js` and `skeleton.js`), not a handshake: open palms flat together, fingers up, the wrist straight, and the forearm
  coming up from an elbow that hangs low. The palms face sideways, across the line between the two shoulders; that's what lets both lie flat with straight wrists.
  (In a ricochet they press toward each other, and the wrists bend back.) They meet at the middle of the palm, just below the shorter one's shoulder, or level
  with it beside somebody a good deal taller (`palmsAt`): any lower, and an arm this long can't come up steeply. It's the same in contra corners, scoot back, swing
  through, spin the top and the middle of a star promenade. Contra corners had the hands at the waist, and scoot back, swing through and spin the top didn't join hands to
  turn at all. Pull by, box the gnat, balances by one hand and the English hand turn keep the handshake, and an arm turn its own hold.

## Big dances (December 2026)
Ryan: "I would like to be able to render up to 1000 dancers at large events such as Dance Flurry." The most used to be 6 lines of 14; now it's 12 lines of 25, which is 1,200 dancers.
- **One line is worked out, the others are copies** (`src/engine/copies.js`). In a contra every full line dances the same, so with more than 60 dancers the first line is worked out and each other is that line, moved
  across. A thousand dancers are ready in about half a second instead of eleven. `planAt`, `poseAt`, `feetAt`, `handsAt` and the rest ask the line that was worked out (`c.one`, `c.from`), so nothing that uses a
  dance needs to know. `tests/crowd.js` dances everything in `dances/` both ways: the same to a few millimeters. Two can differ, and are named there: a Four Facing Four, whose lines stand close enough to take a
  hand from the wrong one, and a square with two hands exactly as near as each other.
- **What can't be copied** (a grid, whose lines dance with each other; a Sicilian circle, which has only one) is worked out in full. A grid stops at 240 dancers.
- **A crowd is drawn all at once** (`src/render/3d/crowd.js`, `src/body/crowd.js`). One at a time, 1,000 dancers would take some 26,000 instructions to the graphics card for each picture; now it's about 230. Each shape is
  sent once, with a table of where everybody's bones are. Dancers further away have plainer shapes (`CROWD.tall`: how tall they are on the screen), and those out of sight aren't sent. A dancer in a copied line has
  the height and build of the one they copy, and clothes and colors of their own. Dancers somebody made are still drawn one by one, exactly as made.
- **Holds are the same in a crowd** (`armsRound` in `moving.js`): who somebody's arm goes round is worked out among the bodies of the line that was worked out, before their bones are.
- **Small dances are drawn as before**: up to 60 dancers nothing here is used. A device that can't do it draws a crowd one at a time, as before, slowly.
- **The flat floor**: dancers get as small as they need to be to stay apart, without numbers and hats until there's room (＋ comes closer). Trails are one stroke for everybody of an age and role.
- **How many a hall holds, and whether it grows**: HALLS.md, "How many fit".
- **Not known**: how fast it goes on a real graphics card. The computer it was made on has none, so only the page's own share was measured: some 12 ms a picture for 1,000 dancers.

## The band on the stage (December 2026)

Ryan: "there usually aren't drums in most contra bands", and "the different bands should be animated along with the music, and each version of the band should have the correct instruments."

- **No drums in a contra band.** `contra` is fiddle, accordion, mandolin, piano, guitar and bass. The one with drums is still there, by its own name (`drummer`), and there are more of the small line-ups dances really have
  (`pair`, `trio`, `flutes`). A band's id is saved in settings, songs and medleys, so none is ever renamed.
- **Who's playing comes from the song** (`playersOf`, `src/music/players.js`), not from a list beside it: one person for the parts one person would play (a piano's bass and chords; a guitar's). So your own tunes, MIDI files and medleys have
  the right people on the stage too. `as` in `BANDS` says what it's called on a stage when that's not the sound's name: the session's drum is a bodhrán, the march's a side drum and a bass drum.
- **What they do comes from the notes** (`Line`, `src/scene/band/timing.js`): bow strokes change on the strong beats and are longer for long notes; the left hand goes up the neck for high notes and gets to a chord just before it; a
  strum goes down through the strings as the chord sounds; bellows and lungs only move air while there's something to hear; each drum hit in the music is hit on the kit. All of it is worked out from the beat alone, so it's right at any
  moment, paused, stepped, or backwards. Whoever isn't heard ("beat only", or a band that builds) stands ready.
- **An instrument is one entry** (`instrument(id, facts)`, `src/scene/band/kit.js`): its colours, its shapes, how much room it needs, whether it's played sitting, and `play`, which says where it is, where each hand goes, and how its player
  leans. Hands go exactly there (`hold` in `poseBones`), so a hand is on the string and not near it. A new sound in `Score.INSTRUMENTS` needs an entry here with the same id; the test fails without one.
- **A model of its own** (`bandMesh`): the dancers' body is nearly as big as one model can be (65,535 points). Moving pieces (a bow, bellows, a trombone's slide, cymbals) are bones of it.
- **Room in every hall** (`src/scene/band/room.js`): halls have pianos, chairs and loudspeakers on their stages, so the free floor is found by looking at what's built there, and a new hall needs nothing said. Those with the tune are in
  front, on the side they're heard from. Whoever doesn't fit on a small stage stands on the floor beside it, as they do in real ones. `open` in a hall's facts is for a stage with curtains (Amherst). Two chairs at Avonworth and
  Amherst's lectern were taken away to make room.
- **The Band view** is from just in front of the stage. In Waltz Break! the players join in as you do well, as you hear them do.
- **Not checked**: by a player of each instrument. The holds are from how they're usually played, simplified.

## At a human pace (January 2027)
Ryan asked for every dance to be gone through for anyone turning more than 180° in a beat, and for accelerations that aren't reasonable. Measured twenty times a beat, over the 20 dances
here, the 402 shared ones and every move on its own (8,479 moves danced):

| | Before | After |
|---|---|---|
| Moves where somebody turns more than half a turn in a beat | about 730 (9%) | 0 |
| The most anybody turns in a beat | 433° | 173° |
| The quickest moment, while everyone knows where they're going | 953° a beat | 258° a beat |
| Moves with a jolt (over 3.5 m a beat, each beat), in dances that work | 403 | 148 or so |

Speeds were fine: 99% of moves stay under 1.9 m a beat (a brisk walk is about 1), and the rest are nearly all dances where the simulator loses somebody. The turning came from the joins between moves,
above all the end of a swing: its last bit of spin, opening out, and turning to face whatever comes next, one on top of another. In one, a robin whirled 450° to face a way that was 96° off.

**Options**: (1) redraw the end of each move by hand, which is over a hundred moves and would have to be done again for each new one; (2) carry less pace from one move into the next, which brings back the
stopping and starting that Smooth flow took away; (3) look over the finished motion and spread out whatever's too fast. We took the third (`src/engine/human-pace.js`), since it holds for every move, now and later:
- **Turning** (`TURNING`): a turn that's too fast is spread evenly over the moments around it, for no longer than it needs (2½ beats either side at most), keeping as near as it can to the way they'd have faced. Where even that would be
  a whirl, a full turn is left out. That's rare (24 of some 3,500), and never a twirl or a spin that's part of the move.
- **Jolts** (`STEADY`): where anyone would be thrown about, everyone in the line is drawn at the middle of where they are over a slightly longer moment. The same for everyone, so couples, rings and held hands keep their shape. Nobody ends up more than 9 cm from
  where they were. Not where it would push two people together, unless the jolt is much the worse of the two. Never closer than 41 cm, if they weren't already.
- **Left alone**: the plan (`planAt`), so the checks, the ratings and who dances with whom; a move somebody made; everything, with Smooth flow off. Someone who's set the swing faster than usual gets the swing they asked for.
- What's left are dances where somebody has to be somewhere they can't get to in time. That's for the dance's own fix, not for smoothing.
- `tests/human-pace.js` holds every dance and move to it: 180° in a beat, 270° a beat at any moment, 6 m a beat each beat.

## Arms that go round people (January 2027)
Ryan and Nicole saw arms going through bodies and other arms. The engine works with where people's hands meet, and knows nothing about bodies or clothes; the 3D body then bent each arm by itself, without looking at who was in the way. Measured over every dance here,
a sample of the shared ones and every move on its own: at 12 of every 100 moments an arm was more than 3 cm inside somebody, most often the dancer's own ribs (a left hand held across the body in a chain or a promenade), and up to 21 cm.

**Options**: (1) look at what each dancer is wearing and go round that: dearer, different for every outfit, and wrong again with the next garment we add; (2) set the arms by hand in each move: over a hundred moves, and nothing for the joins between them;
(3) one body shape for everybody, a little bigger than any outfit's top, that every arm keeps out of. We took the third (`src/body/clear.js`), so clothes stay out of it:
- A hand that would be inside somebody goes to the outside. Joined hands go together, and never further than both can reach. A hand across your own body goes in front of it, never behind your back.
- An elbow swings round, as a real one can while the hand stays put, just far enough for the arm to be clear of bodies, heads and other arms. The palm stays as it was while it does. In an allemande it hardly may, so palms stay flat together.
- Worked out eight times a beat and evened out over half a beat either way (`motionOf`), so nothing jumps, and a moment always looks the same. It costs under a thousandth of a second a picture. In a big dance it's worked out for one line.
- In a swing, the lark's arm goes round the robin's side sooner, so it doesn't cut the corner of their back; and the robin's hand lies on the lark's shoulder, not in it.
- The dance is untouched, and so is the flat view: hands are drawn there where the engine has them.

After: more than 3 cm inside somebody at 1.4 of every 100 moments, and 6 cm at 0.4 (it was 4.3). What's left is nearly all two people passing with a hand joined and less room between them than they're wide (a pull by leaves about 33 cm between their middles), where an arm has nowhere to go. More room there would
be a change to the dancing, for Ryan and Nicole to decide.

It also showed up a mistake in the dancing: promenading in a big circle, couples faced part of the way out of the ring instead of along it (right for a square's four couples, wrong for any other number). They face the way they walk now.

## Opening another dance while one plays (January 2027)
From the backlog: the new dance started from the top, but the band kept quiet until the beat the old one had got to. Going back to the start for a new dance (`dancePlayer.rewind`) is now a seek like any other, so everything that listens to the player hears of it: the band drops what it was about to play and starts with the dancers.

## A Becket that turns out to go counter-clockwise (January 2027)
From the backlog: a card that says only "Becket", where the dancing shows it must go counter-clockwise, said "clockwise" in the line Formation folds under, and counter-clockwise in the menu below. Both now say what's danced. There's still one Becket picture, lit for both ways, as it shows where everyone stands and
that's the same; the menu says which way. Pressing the picture when it's lit changes nothing, so it can't turn a counter-clockwise dance round by accident.

## Two English figures read rightly (January 2027)
From the backlog: "Ones crossover mirror hey" was danced as an ordinary hey for three, and "Double figure eight, 2s cross up as 1s cast down" as the ones casting off, because the rules for "mirror hey" and "1s cast down" came first. The rules for these two (and half double figure eights) now come before those, in `src/engine/read-moves.js`. How each
one goes hasn't changed: it was built and checked against the tutorial's pictures (REVIEW.md), but the words never reached it. Someone who knows them should watch both. `MISREAD` in `tests/figure-files.js` is empty now, and should stay so.

## Room in a full hall: along the set, or between sets? (January 2027)
Nicole's idea, from the backlog: some dances want more room along the set and some between sets, and a caller who knows which can ask for "three shorter lines" or "two longer ones".

- The idea was to give a dance more space one way, then the other, and see what it did for the closest calls. That shows nothing: the simulator's hall is roomy and its dancers never stray, so every dance has room enough already. So it's done the other way round. `Contra.roomFor` (`src/engine/room.js`) **squeezes** the hall as a full one is (0.8 m from couple to couple, 2.3 m from set to set), and watches how near people come to those they aren't dancing with.
- It counts anyone within 0.75 m of somebody in another hands-four (along) or another set (between), the nearer the more. Where it's enough to be worth a caller's while (`ROOM_AT`), it says so, names the move it's most at, and says what helps. About one dance in six wants room each way.
- What it finds is what a dancer would say: petronellas, pull bys, contra corners and diagonals want room along the set; lines of four and waves want it between the sets.
- It shows in Checks, under the ratings, for the dance on the floor ("In a full hall: …"), worked out in the background with them. Only for longways sets that progress. It isn't a rating, and changes none. `tests/library.js` lists the dances that want most each way.
- How much people have to hurry hardly changed with the room, so it isn't counted. Stretched hands weren't looked at.

## Three more moves from the cards (January 2027)
From NOT-YET.md, the ones that could be read as something the simulator already dances, a little changed:

- **Petronella and halfway more** (`more` on a petronella): a place and a half round the ring. The spin is that much less, so everyone still faces in, and arrives between two places, ready to meet somebody in the middle.
- **Mirror mad robin** (`front` on a mad robin, by couple): the two sides go opposite ways, so one couple passes through the middle together and then the other. The card says who's first; the ones, if it doesn't.
- **Sashay in and out** (`sideways` on a forward and back), for a circle: partners face, both hands joined, and slip into the middle and out.

Following numbered neighbors far down a Becket set was tried and put back: NOT-YET.md says why.

## Opening quickly (January 2027)
Ryan: "as more halls are added, it can become a little slower on poor connections", and the core should come first, "while other things that are not necessary such as contra halls that are not in
use are loaded later, or perhaps not loaded at all". By then the page was one file of 1,339 KB (as sent, packed), and every new hall added to everybody's wait.

**What's sent.** `index.html` has what everybody needs: the engine, the dances, the floor in both views, the tunes, the editor and Learn. Everything else is a *part*, a file in `parts/` fetched when
somebody uses it: the dance map, the move editor, the Music page, Waltz Break!, My dancers, Stats for nerds, and every hall by itself. So a new hall costs those who dance in it some
10 KB, and everybody else its few facts for the menu. Comments and the spaces at the start of lines aren't sent either (`tools/bare.js`): nothing is renamed or squeezed, so a mistake can still be read and found.

| | Before | Now |
|---|---|---|
| Sent to open the page | 1,339 KB | 505 KB |
| First 3D picture, good connection | 1.0 s | 0.8 s |
| … slow 4G and a slow phone | 10.9 s | 5.6 s |
| … poor 3G and a slow phone | 31.8 s | 13.5 s |

(Measured in Chromium on one computer, with the connection and the processor held back, so they're for comparing and not promises.)

**How a part comes** (`src/app/shared/parts.js`). `src/index.html` marks what's in each (`<!-- part map -->`); halls need no mark. Code outside a part may only reach into it through `parts.use` (fetch it, then do this),
`parts.when` (once it's here) or `parts.ifHere`. `tests/front-doors.js` reads the code and fails on anything else, which is how a saved medley's name was found to need the whole Music page. The button that was pressed
says it's coming if that takes a moment, and that it couldn't if there's no signal. While a hall is on its way the dancers dance on a plain floor. The address of a part has a code made from its contents, so a page never gets
a part that doesn't fit it; if the website has changed since the page was opened, it says to open the page again.

**What waits** (`later`, `src/app/shared/page.js`). What everybody needs, but not in the first picture, is made afterwards, one thing at a time between pictures: the list of moves, the pet's 3D shape, and such.
Instruments are made when somebody plays them, and a hall's shape is worked out a third faster.

**With no signal** (`sw.js`). The page is the newest, unless it takes over 4 seconds; then the kept one opens, and the newer one is kept for next time. Parts are kept by their exact version.
On a good connection the page quietly fetches all the tools, and the halls you've danced in, a few seconds after it opens, so they work in a hall with no reception; on a poor one it doesn't.
**☰ Menu › Dance floor › Keep every hall** fetches all the halls.

**Drawing.** What took longest in a picture was looked for, and the pictures had to stay the same to the dot (`tools/compare-halls.js`, `tools/compare-people.js`: 154 sets of them).
- Keeping arms clear of people (`clearArms`) is worked out eight times a beat, so every few pictures one took longer than the rest. While the dance plays, the next ones are worked out in the browser's spare moments (`peopleAhead`).
- Somebody who can't be in the picture, nor their shadow, nor their reflection, isn't drawn: about an eighth less to draw through a dancer's eyes, nothing from the hall, where everyone is in view.
- Shadows aren't told colors, and the graphics card isn't asked twice what it can do.
- **Tried, and taken out**: joining one dancer's pieces into fewer orders (6%), leaving out points that are there twice (1%), and shadows from a third of the points (2%), which also made the page start later. In a computer without a graphics card nearly
  all the time goes on coloring dots, and only a lower setting (☰ Menu › Dance floor) helps that.

`tests/loading-browser.js` checks all this, and fails if `index.html` grows past 560 KB as sent: then look for what could be a part.
