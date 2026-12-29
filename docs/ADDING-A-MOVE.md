# Adding a move

Everything a new move needs, in the order to do it. Most moves need every step, and each is small. A move that's a new
name for something the simulator already dances may need only steps 1, 3, 6 and 7.

Everything is in `src/`; the checklist says which file. Line numbers change, so search for the names in `code letters`. After each change run
`node tools/build.js`, which puts the page, `index.html`, together again. Never change `index.html` itself.

> **Figures are moving into files of their own.** Everything about the allemande is in one file, `src/figures/allemande.js`, and each of the
> other contra figures has one too. The English and square figures follow. **Give a new move a file too:** copy the closest
> one in `src/figures/`, add it to the list in `src/index.html`, and fill it in. `src/figures/figure.js` says what each line is, and
> `node tests/figure-files.js` says what's missing. The steps below still explain each part; where one names a table (`HOLDS`, `LESSONS`…), write it in
> the file instead. (A file has plainer names: `move` for `call`, `around` for `ctx`, `dancers` for `ps`, `path` for `plan`; and in the editor's part, `family` for `cat`,
> `usual` for `d`, `amount` for `amt`, `recognize` for `re`, `english` for `ecd`.) Only three things stay outside it: reading it (step 3), a line in `tests/cases.js` (step 9), and the notes in `docs/`.
> For its place in the editor's list, add its name to `POOL`; without that it goes last in its family.

> **How do I know I'm done?** The tests catch many things that are left out, but not all. The last column of
> [the checklist](#checklist) says which.

---

## 1. Know the move

Before any code, write down:

- **What it is**, in two or three sentences, in your own words.
- **Who dances it**: partners, neighbors, a role, all four?
- **Where they start, and where they end.** Which way are they facing at each end?
- **Which way round?** Clockwise or counterclockwise, seen from above.
- **Whose hands?** Which hand of whose, and when do they let go?
- **How many beats**, and does that change with how far it goes?

Good places to check are in the page's *References and thanks*: The Caller's Box glossary first, then the others. **Read them and write
your own words. Never copy their text.** Put your notes in [FIGURES.md](FIGURES.md), and say where the beats came from.

If sources disagree, or it's danced differently in different places, ask Ryan or Nicole. A dancer's answer beats a guess.

## 2. Make it dance: `FIGURES`

One entry, in the engine. It takes where the dancers are and gives back a path for each.

```js
myMove: { group: 'pair', plan([p, q], call, ctx) {
  const c = mid(p, q), r = dist(p, q) / 2;
  return [p, q].map(d => {
    const start = angleTo(c, d);
    return u => {                                     // u goes from 0 (the move begins) to 1 (it ends)
      const angle = start - call.turns * TAU * trap(u, 0.25);   // minus is clockwise
      return { x: c.x + r * Math.cos(angle), y: c.y + r * Math.sin(angle), a: settle(d.a, angle + Math.PI, u) };
    };
  });
} },
```

| | |
|---|---|
| `group` | `'pair'` or `'four'`: how many dance it together |
| `ps` (here `p, q`) | Where each dancer is: `x` and `y` in **meters**, `a` the way they face |
| `call` | What the line of the dance said: `call.turns`, `call.side`, `call.hand`, `call.who`, `call.text` |
| `ctx` | Around them: `ctx.cx` is the middle of the set; `ctx.p` has the sizes (`partnerGap`, `neighborGap`, `bodyGap`…) |
| `u` | How far through the move, 0 to 1. Not beats |

The engine's directions are a mathematician's: **x** grows to the right, **y** grows **up the hall toward the band**, and angles go
counterclockwise from the right. (The pictures of moves are different: there, y grows *down*. See [ICONS.md](ICONS.md).)

Rules for a path:

- **Start where the dancer is.** At `u = 0` the path must give back `d.x, d.y`. A jump is the most common mistake.
- **Start and stop gently.** Use `mj(u)` for a smooth walk, `trap(u, 0.25)` for one that gets going, cruises and slows, `bump(u)` for there
  and back.
- **Turn gently**: `settle(d.a, facing, u)` turns them from the way they came in.
- **Nobody within `ctx.p.bodyGap`** of anybody else.
- **Don't trust that they start in the right place.** The move before may leave them a bit off.
- **The engine never touches the page.** No `document`, no `$`. That's what lets the tests run it alone.

Is it made of moves that exist already? Then have the reader turn it into those, as `zipper` and the eggbeater do, and don't write
a new path.

**Hands:** add a line to `HOLDS` saying who holds what, from when to when. If nobody holds hands, add the move to `NO_HANDS`.
**Lead-in:** if it can't be danced from long lines, say what comes first in `SETUP`.

## 3. Read it: `parseMain`

This turns a line of a dance into a move. Add one line, near moves like it:

```js
if (/my move/.test(t)) return { fig: 'myMove', who: who || 'partners', side: lr(), turns: amount(1) };
```

(`lr()` reads left or right, `rot()` clockwise or counterclockwise, and `amount(1)` how far, or 1 if the line doesn't say. The lines around it show more.)

- **Order matters.** The first line that matches wins, so a longer name goes before a shorter one inside it.
- Think of the ways callers write it: short forms, old names, "thru" for "through".
- **"Gypsy" is still read, but always shown as "shoulder round".**
- If the line can carry a detail that changes the move, add it to `DETAILS`, so the page can say when a detail was missed.
- **Never change `SHARE_WORDS`.** Links people have already sent depend on it.

## 4. How long it takes

- **Always the same distance?** `TYPICAL_BEATS`: `myMove: 8`.
- **Depends on how far?** `PACE`: the beats for once round.

One rule serves the checks, the ratings, the card reader and the editor, so set it once and don't repeat it. Add the
row, and where it's from, to "How long moves take" in [FIGURES.md](FIGURES.md).

## 5. How hard it is, and how to do it

- **`MOVE_SKILL`**: 0 needs no telling, 0.5 a usual evening's dancers manage, 1 is for experts. Place it beside moves you'd teach to
  the same crowd. Read the principles in [RATINGS.md](RATINGS.md) first. If you change a number, the
  cards people have saved work out their stars again by themselves.
- **`HOW`**: the hold and the footwork in a sentence or two, for *Step by step*.

## 6. Put it in the editor: `POOL`

```js
{ cat: 1, label: 'My move', fig: 'myMove', who: PAIR, side: 'hand', amount: 'turns',
  d: { who: 'partners', side: 'R', amt: 1 }, beats: 8, say: '{who} my move {side} {amt}', re: /my move/ },
```

| | |
|---|---|
| `cat` | The family, 1 to 9 (`CATEGORIES`): what it does to where people *are* |
| `label` | The name people know. Everything else finds the move by this |
| `who`, `side`, `amount` | What can be chosen. Leave out what can't |
| `d` | How it starts out: the commonest way it's danced |
| `say` | How it's written in a dance. **Step 3 has to read this back as the same move** |
| `re` | How to know it again, when moves share one `fig` |
| `ecd: true` | An English country dance move |

Keep `say` short: it's the name on the block, and in 2 beats on a phone there's room for about "P pull by right".

Then `DESCRIPTIONS`: what it is, for someone who's never danced it. And if it's not danced quite right yet, add it to `APPROX`, which says so
on the page.

And its lesson for the Learn page, in `LESSONS`: the steps, each with the beat it starts on, for whoever you are. Give two texts where the lark and the robin
(or the ones and the twos) do different things, and use `{S}`, `{T}` and `{them}` so that the words follow the hand, the turn and the person chosen. The format is written
above the list. `node tests/learn-browser.js` checks that every hand you mention is one the simulator uses.

**In 3D** a new move works by itself. Only if its hands are held somewhere other than waist height does its figure need a line in
`HOLD_UP` (the height in metres), or a place in `HANDS_OVER` if somebody turns under them (in a file: `handsUp`, the height or `'overhead'`). `node tests/view3d-browser.js` checks it.

## 7. Draw it: `SIGNS`

[ICONS.md](ICONS.md) has all of it. In short: copy the closest one, run `node tools/move-pictures.js "My move"`, look.

## 8. Something for the pet: `PET_SAYS`

Two or three lines. Silly is good; unkind isn't.

## 9. Test it

Add it to `tests/cases.js`, which the figure and collision tests share: `FIGS` if it can start from long lines, or `LEADINS` with what
comes before it. Test each way it can go, left and right, short and long.

If reading it was tricky, add a check to `tests/run.js` with the wordings you thought of. Use **made-up dances, or ones in `dances/`**. Don't
paste in dances from ContraDB or anyone's website.

```
node tests/figures.js             # smooth, not too fast, nobody jumps
node tests/collisions.js          # nobody bumps
node tests/run.js                 # everything else still dances
node tests/editor-browser.js 1    # its picture agrees with how it's danced
node tests/editor-browser.js 2
```

Then **watch it**, in a real dance, at half speed, with a dancer followed. The tests know when it's impossible. Only a dancer knows when it's
wrong.

## 10. Write it down

- [FIGURES.md](FIGURES.md): how it's danced, and its beats.
- [REVIEW.md](REVIEW.md): how it compares with the glossary.
- [NOT-YET.md](NOT-YET.md): anything it can't do yet.
- The sheet of pictures: `node tools/move-pictures.js`.

---

## Checklist

| | What | Where | If you forget |
|---|---|---|---|
| ☐ | `FIGURES` | `src/engine/figures.js` | It doesn't dance; the tests say so |
| ☐ | `HOLDS`, or `NO_HANDS` | `src/engine/hands.js` or `src/engine/checks.js` | Hands aren't drawn. **Easy to miss** |
| ☐ | `SETUP`, if it needs a lead-in | `src/engine/how-long.js` | The preview looks odd; bumps in the tests |
| ☐ | `parseMain` | `src/engine/read-moves.js` | The page says it doesn't know the move |
| ☐ | `TYPICAL_BEATS` or `PACE` | `src/engine/how-long.js` | No "too fast" warning. **Easy to miss** |
| ☐ | `MOVE_SKILL` | `src/engine/ratings.js` | The difficulty is a guess. **Easy to miss** |
| ☐ | `HOW` | `src/engine/steps.js` | *Step by step* has less to say. **Easy to miss** |
| ☐ | `POOL` | `src/app/editor/pool.js` | It isn't in the move list |
| ☐ | `DESCRIPTIONS` | `src/app/editor/previews.js` | Its card has no words. **Easy to miss** |
| ☐ | `LESSONS` | `src/app/learn/lessons.js` | Learn has no lesson for it; a test fails |
| ☐ | `SIGNS` | `src/app/editor/pictures.js` | Three gray shapes for a picture; a test fails |
| ☐ | `PET_SAYS` | `src/app/pet/sayings.js` | The pet has nothing to say |
| ☐ | A line for it | `tests/cases.js` | Nobody knows if it breaks. **Easy to miss** |
| ☐ | A line for it | `docs/FIGURES.md` | The next person starts from nothing |

## Changing a move that's there

- **The quick way:** open it in **Moves**, drag it right, and choose *Copy it as text*. Put the last two lines into `TUNED` in `src/engine/made-moves.js` as
  `{ sig: '…', move: '…' }`, and everybody dances it that way. Good for a path or a hand; for how it fits other moves, change `FIGURES`.
- **If it has a file in `src/figures/`,** everything below is in that file.
- **How it's danced:** `FIGURES`, then `node tests/figures.js`, then watch it. Does its picture still tell the truth?
- **How long it takes:** `TYPICAL_BEATS` or `PACE`, and the table in FIGURES.md.
- **What it's called:** the `label` is used in `POOL`, `SIGNS`, `DESCRIPTIONS`, `COMMON`, `APPROX`, `CAT_MOVE` and the tests. Change all of them. Keep
  reading the old name.
