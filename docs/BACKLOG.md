# Backlog

Things noticed and agreed worth doing, not yet scheduled. Newest at the top. When one is picked up, move it into
`DESIGN.md` with the decisions made.

## Opening another dance while one is playing: no music for a while
Found in December 2026; older than that. With the music on, open another dance while one plays: the new dance starts from the beginning, but the band is
silent until it gets to the beat the old one was at. `dancePlayer.rewind()` goes back to the first beat without telling the band, whose next note
(`music.next`, `src/app/floor/playing.js`) is still the old one. Seeking does tell it, which is why a dance opened from a link is all right.

## A Becket that turns out to go counter-clockwise: the editor's summary says clockwise
Found in December 2026; older than that. When a card says only "Becket" and the dancing shows it must go counter-clockwise, the line that Formation folds under
still says "Becket (clockwise)", and the Becket picture button is lit, while the menu below them rightly says counter-clockwise. The words are set from
`floorDance.said` and the menu from `floorDance.written` (`src/app/editor/formation.js`). To see it: `dances/becket-in-the-kitchen.txt` with the "- CCW" taken off.
To decide: the picture buttons have only one Becket, which sets clockwise. Should it be lit for both?

## Two English figures that are read as something else
Found in December 2026, while giving every figure a file of its own; older than that. The simulator can dance both, but the words for them, even the
ones its own editor writes, are read as a different figure, because an earlier rule in `src/engine/read-moves.js` matches first:

- "Ones crossover mirror hey" is danced as an ordinary hey for three (the rule for "mirror hey" comes first).
- "Double figure eight, 2s cross up as 1s cast down" is danced as a cast off by the ones (the rule for "1s cast down" comes first).

Putting them right changes how they dance, so someone who knows the figures should watch them afterwards. Then take them out of `MISREAD` in
`tests/figure-files.js`, which fails until that's done, and record the dancing again (`node tests/recording.js --save`).

## Chorus Jig: hands in the casting (A2)
Nicole, December 2026: "The hand holding for the casting in A2 isn't quite right." The ones go down the center and
cast off around the twos; who takes whose hand, and when they let go, needs checking against how the dance is
taught (the ones come back up the center and cast, each turning away from their partner around the standing two).
Look at it with Settings › Study the dance › Step by step turned on.

## Space: up and down the set, or between sets? (an idea from Nicole for Ryan)
Some dances want more room along the set (long lines, moves down the hall, wide heys), others more room across, or
between neighboring sets (circles that swell, swings that drift). The simulator could work out which a dance needs
more: run it with extra space one way, then the other, and compare the closest calls, hand stretches and running.
A caller could then tell the hall "two long lines" or "three shorter ones". Two or three sets side by side would also
show when one set's dancers drift into the next.
