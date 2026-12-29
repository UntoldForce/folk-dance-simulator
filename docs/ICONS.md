# Pictures of moves

Every move in the editor has a small picture. This page is the whole recipe: what the pictures say, the rules they all keep,
how the drawing code works, and how to add a new one or fix an old one. It's written for whoever does it next, person or
Claude.

![Every move's picture](pictures/moves.jpg)

**In a hurry?** Read [What a picture says](#what-a-picture-says), copy the closest line in `SIGNS` in `src/app/editor/pictures.js`, then run
`node tools/move-pictures.js "Your move"` and look at the result.

---

## Where they came from

Ryan and Nicole went through about ten rounds in December 2026 to get here. These are the decisions, so nobody has to make
them twice:

| We tried | What we learned |
|---|---|
| A cropped name and a tiny sign shared by a whole family | Too plain; every move looked alike |
| Little scenes with detail in them | "It's hard to tell what's going on" |
| White signs on solid color blocks, like road signs | Clear, but the role colors were missed, and the color shouted |
| Full arrowheads | Heavy at small sizes. **Half arrows** read better |
| Dots or two lines for a 16-beat part, or stretching blocks to fit | "A 4 beat movement should look 4 beats wide no matter where it is" |
| Squeezed letters to make names fit | "It looks compressed" |
| Taller rows for 2-beat moves | "Make sure that each line takes up the same amount of vertical space" |

What stayed: dancers from above in their role's color, big noses, half arrows, one line weight, and a name on every move.

---

## What a picture says

You're looking down from above, **with the band at the top**, the same as on the dance floor.

| You see | It means | In the code |
|---|---|---|
| A square with a point | A lark, facing the way of the point | `g.at('l', x, y, angle)` |
| A circle with a point | A robin, facing the way of the point | `g.at('r', x, y, angle)` |
| A white shape (black on light themes) | Either role | `g.at('o', …)` |
| A pale dancer | Someone standing there who doesn't move | `{ faint: true }` |
| A colored arrow | Where that role walks | `g.go('l' or 'r', path)` |
| A white arrow (black on light themes) | Everyone, or a couple together | `g.go('n', path)` |
| An arrow with a head at each end | There and back (a balance, long lines) | `{ both: true }` |
| A gray line | Joined hands | `g.hands(x1, y1, x2, y2)` |
| The colored edge under it, and the soft color behind | The family of move (`--c1` to `--c9`) | done for you |

### One idea per picture

Show **the one thing a dancer has to know**, not the whole move:

- Dancers are shown **where they start**, facing the way they start.
- An arrow shows the **main walk**. A robins chain is two robins crossing; the courtesy turn that follows is left to the words.
- Use as few dancers as you can: two for a partner move, four for a ring or a star.
- If a move is mostly standing (a wave), just show the shape.

The words do the rest. Every move keeps its **name** under or beside its picture, because the name is what the caller says.

---

## The rules

The kit does most of this by itself. The tests check numbers 3, 5, 6 and 7; the others need your eye.

1. **One line weight.** Arrows are 6.5, joined hands 4.5 (9 for a close hold such as a butterfly whirl). Never set your own.
2. **Half arrows.** One barb, on the **outside** of the curve, and the inside edge smooth. On a straight arrow the barb is on the
   side away from the middle.
3. **Nothing touches a dancer.** Arrows and hands stop at least **2.6** short of every dancer, nose included.
4. **Color means something.** A role's color is only for that role. Everything else is ink (white or black, by theme).
5. **Left and right are mirror images.** Draw one side; the other is made for you.
6. **Everything stays on the board**, from −4 to 104 each way.
7. **It has to be true.** Every arrow is compared with how the simulator dances the move. If they disagree, one of them is wrong:
   find out which.
8. **It has to work small.** The smallest is about 38 pixels wide, on a phone. If you can't tell it from its neighbors at that size,
   take something out.

---

## The board

Each picture is drawn on a board 100 wide and 100 tall. `0,0` is the top left; `50,50` is the middle.

```
          the band
   0,0 ───────────── 100,0
    │                   │
    │  left      right  │       Angles are the way a dancer faces, in degrees:
    │  side      side   │         0 → right     90 ↓ down (away from the band)
    │                   │       180 ← left     -90 ↑ up (toward the band)
 0,100 ──────────── 100,100
```

Good places to stand:

| Dancers | Where | Size |
|---|---|---|
| Two, across from each other | `13,50` and `87,50` | `0.84` (the usual; `PIC.dancer`) |
| Two, above and below | `50,16` and `50,84` | `0.84` |
| Three or four | corners, or a line at x = 9, 36, 64, 91 | `0.76` (`PIC.few`) or `0.64` (`PIC.four`) |
| Bystanders | anywhere clear | `0.6`, faint |

At size 1 a body is 11 from middle to edge and the nose reaches 22. Multiply by the size.

### Wide pictures

A 2-beat block is short and wide, so a tall picture has to shrink to fit. If everything in a picture stays **between 17 and 83 from
top to bottom**, the kit notices and calls it *wide*: it then fills the width of a 2-beat block. You don't switch this on; just lay
the move on its side. **Any move that's usually 2 beats should be wide**, and most 4-beat ones are better that way.

---

## The code

It's all in `src/app/editor/pictures.js`.

| Name | What it is |
|---|---|
| `SIGNS` | The table: one line for each move, by its name in the move list (`POOL`) |
| `signMaker` | The drawing kit: `g.at`, `g.go`, `g.hands` and so on |
| `signOf(move, settings)` | Makes the picture for a move as it's set up, and remembers it |
| `wordsOf` | The words on a block: the name, and the details under it |
| `PIC` | The sizes: line weights, the gap, dancers, the wide band |
| CSS `.sign`, `.pict`, `--g1` to `--g4` | The colors |

### A line in `SIGNS`

```js
'Allemande': ['hold hands, walk round', (g, m) => { … }, 'R', 'x'],
//  name         a few words for           how to draw it   │    │
//               the tooltip                                │    which way to mirror it for the other side
//                                                          the side you drew
```

- **The name** must match the move's `label` in `POOL` exactly.
- **The few words** say what the picture shows, under about 35 letters, in small letters.
- **The drawing** gets the kit (`g`) and the move's settings (`m`: `m.who`, `m.side`, `m.amt`).
- **The last two** are only for a move with a left and a right. `'x'` swaps left and right (turns, circles and stars);
  `'y'` swaps top and bottom (passing by one shoulder or the other, crossing the set).

**If the move has a file in `src/figures/`,** its picture is there, with the same four things under names. The drawing kit's helpers are handed to it:

```js
picture: { words: 'hold hands, walk round', side: 'R', mirror: 'x', draw(g, { pairOf, roundEach }, m) { … } },
```

### The kit

| Write | For |
|---|---|
| `g.at(who, x, y, angle, size, { faint })` | A dancer. `null` for the angle leaves off the nose |
| `g.go(who, path, options)` | An arrow |
| `g.hands(x1, y1, x2, y2)` | Joined hands. Draw from dancer to dancer: it's trimmed for you |
| `g.arch(x1, y1, x2, y2)` | Joined hands held up as an arch |
| `g.box(x, y, width, height)` | A thin outline (one square of a grid) |
| `g.flip('x')` or `g.flip('y')` | Mirrors everything after it. For a move that's always the mirror of another (a seesaw) |

**A path** is one of:

- `'24,38 38,28 54,27 73,35'`: a smooth curve through those points. Two points make a straight line.
- `ring(x, y, radius, from, to)`: part of a circle round `x,y`, in degrees. Going up in number is **clockwise** on screen.

**An arrow's options:** `both` (a head at each end), `plain` (no head), `cut: [[x, y]]` (a break where it goes under another arrow),
`faint`, and `free`.

> **`free: true` means "don't compare this arrow with the simulator".** It's for arrows that show an idea and not a walk: the bow in
> an honour, a turn on the spot, a path that ends where it began. Don't use it to quiet a failing test.

**You don't need to be exact about where an arrow starts and ends.** Draw it to the dancer; the kit cuts it back until it's clear.

### Ready-made shapes

Most moves are one of these. Use them, and moves that are alike will look alike.

| Shape | What it draws | Used by |
|---|---|---|
| `pairOf(m)` | Who the two dancers are, from the move's settings | nearly every partner move |
| `roundEach(g, two)` | Two arrows, each going round the other | allemande, do-si-do |
| `swingPic(g, two)` | Close together, spinning | swing |
| `swapPic(g, two, { hold, arch, fa, fb })` | Curving past each other to swap places | pull by, box the gnat |
| `passPic(g, two)` | Straight past each other | pass through, cross |
| `couplePic(g)` | A couple turning side by side | courtesy turn |
| `chainPic(g, mover, stander)` | Two crossing on the diagonal, two standing | the chains |
| `roundRing(g)`, `fourAt(g)`, `square4(g)`, `cross4(g)` | Arrows round a ring; four dancers; hands in a ring; hands across | circle, star |
| `wave4(g)`, `line4(g, y, angle)` | A wave of four; a line of four | waves, down the hall |
| `couples(g)` | A couple on each side of the set | right and left through, shift |
| `both2(g, [a, b], path)` | One path, and the same for the dancer opposite | anything danced by two at once |

---

## Add a picture, step by step

Say the new move is a **zig zag**: two couples trade places along the set, veering one way and then back.

1. **Say it in one sentence**, the way you'd teach it. *"Slant past the others, then back into line."* That's what to draw, and it's
   the few words too.
2. **Find the closest move** on the sheet above. It has dancers facing up and down and an arrow each: closest is *arch and dive*, or *slice*.
3. **Put the dancers in**, where they start and facing the way they start. Two couples, one above and one below, facing each other:
   ```js
   g.at('r', 36, 13, 90, PIC.four).at('l', 60, 13, 90, PIC.four)      // the couple at the top, facing down
    .at('l', 40, 87, -90, PIC.four).at('r', 64, 87, -90, PIC.four);   // the couple at the bottom, facing up
   ```
4. **Add the arrows.** A couple moves together, so they're `n`. The other couple does the same thing from the other end, so `both2`
   draws both:
   ```js
   both2(g, ['n', 'n'], '62,30 80,46 80,56 66,70');
   ```
5. **Say which side you drew** and how to mirror it. This is zig *left*, and the other is left and right swapped:
   ```js
   'Zig zag': ['slant past the others, then back into line', g => { … }, 'L', 'x'],
   ```
6. **Look at it**:
   ```
   node tools/move-pictures.js "Zig zag"
   ```
   It draws both sides large on the board's grid, shows the real sizes beside them, and says if anything touches or falls off. The
   picture is saved as `library/move-pictures.png` (which isn't kept in the project).
7. **Run the check** that arrows agree with the dancing: `node tests/editor-browser.js 1`.
8. **Redraw the sheet** on this page: `node tools/move-pictures.js`.

### Fix a picture

Same tool, same loop. What the messages mean:

| It says | Do this |
|---|---|
| *an arrow or a hand comes within 1.8 of a dancer* | The ends are trimmed for you, so this is the **middle** of an arrow passing too close. Bend the path away, or make that dancer smaller |
| *goes off the board* | Move the last point in. A barb sticks out 12.5 to the side of the line |
| *has no picture yet* | There's no line in `SIGNS` with exactly that name |
| The test: *every arrow goes the way its dancers go*, with a move's name | Watch the move in the editor. Is the arrow the wrong way round, in the wrong role's color, or missing the mirror setting? If the picture is right and the *dancing* is wrong, note it in [NOT-YET.md](NOT-YET.md) |
| The test: *two dancers touch* | Move them apart. A nose needs room too |

Two things that go wrong quietly:

- **An arrow that's too short** has been trimmed to a stub. Start it further from the dancer, or give it a longer way round.
- **Two arrows that touch each other.** The kit only watches dancers, so look for this yourself.

---

## In the rows

`renderRows` makes the blocks and `fitRows` sizes them. What Ryan asked for, and the tests hold to on four sizes of screen:

- **One part is one line**, on every screen.
- **A beat is the same width everywhere**, in every row and on the ruler. A block is exactly its beats wide.
- **Every row is the same height.** Never taller because of short moves.
- **Every picture is one size, and so is every name.** `fitRows` finds the largest lettering at which *every* name fits
  (`--fs`), and one picture width (`--pw`). It never squeezes letters.
- **Picture on the left, name beside it, details small underneath.** Blocks of **3 beats or less** put the picture on top, centered, with the
  name under it.
- **When room is short, who dances it becomes one letter**: P partner, N neighbor, L larks, R robins (in their color), S shadow. The
  whole line is always in the tooltip.
- **No beat numbers on the blocks.** The ruler shows them.

If a name doesn't fit, **shorten the name** (its `say` in `POOL`) before touching the sizes.

---

## Colors and the two settings

Both are in Settings › How it looks. Both are **on** unless turned off, and each device remembers.

| Setting | On | Off | How |
|---|---|---|---|
| A soft colour behind each move | The family's color fades across the block | A plain block | `data-wash="off"` on the page sets `--g1` to `--g4` to 0% |
| Colours on the moves | Role colors; family colors | Everything black, white and gray | `data-mono` on the page: `--lark` and `--robin` become `--ink`, and `--cat` becomes `--muted` |

Turn both off for a completely plain look, good for printing. **Without color you can still tell larks from robins, because squares and
circles are different shapes.** Keep it that way: never let color be the only clue.

`--g1` and `--g2` are how strong the soft color is at the left and right of a block; `--g3` and `--g4` are the same for the cards in the
move list. They're as strong as they can be with dancers still easy to see: half as strong again was tried, and it hid the dancers. On every
theme's strongest spot:

- Dancers and arrows need a contrast of at least **3 to 1**.
- Words need at least **4.5 to 1**.

`tests/editor-browser.js` checks all nine families in every theme. If you change a color, run it.

Never write a color into a picture. Use the kit, and it will follow the theme and both settings.

---

## Checklist

- [ ] The name in `SIGNS` matches the move's `label`
- [ ] It shows one idea, and the few words say the same thing
- [ ] Dancers are where they start, facing the way they start
- [ ] Role colors only for that role; everyone together is `n`
- [ ] Left and right are both right
- [ ] Usually 2 beats? Then it's wide
- [ ] You can tell what it is at the smallest size
- [ ] No arrows touch each other
- [ ] `node tools/move-pictures.js "Name"` finds nothing wrong
- [ ] `node tests/editor-browser.js 1` passes
- [ ] The sheet is redrawn: `node tools/move-pictures.js`
