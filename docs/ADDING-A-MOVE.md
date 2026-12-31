# Adding a move

Two words first. A **figure** is the idea ("allemande"). A **move** is one use of it in a dance ("neighbor allemande left 1½, 8 beats"). What
you add is a figure, and nearly everything about it goes in **one file** in `src/figures/`.

| | What | Where |
|---|---|---|
| ☐ | The figure's file | `src/figures/my-move.js` |
| ☐ | A line that includes it | `src/index.html`, with the other figures |
| ☐ | A line that reads it | `parseMain`, in `src/engine/read-moves.js` |
| ☐ | Its place in the editor's list | `POOL`, in `src/app/move-list/list.js` |
| ☐ | A line that dances it | `tests/cases.js` |
| ☐ | A line about it | `docs/FIGURES.md` |

After each change run `node tools/build.js`, which puts the page, `index.html`, together again. Never change `index.html` itself. Then run
`node tests/figure-files.js`: it says what's missing or misspelled.

**Only a new name for something the simulator already dances?** It may need only a line that reads it (step 3). If people should also find it by that
name in the editor, make it a [version](#a-version-of-another-figure).

**Made of moves that exist already?** Then have the reader turn it into those, as `zipper` and the eggbeater do, and don't write a figure.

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

## 2. Write its file

Copy the closest figure in `src/figures/`, or start from this one. It's complete, and it works. `src/figures/figure.js` lists everything a file can say.

```js
  // My move: two dancers walk round each other by the hand.
  figure('myMove', {
    name: 'My move',
    about: 'Take hands and walk around each other, back to where you began.',

    group: 'pair',
    path([p, q], move, around) {
      const c = mid(p, q), r = dist(p, q) / 2, way = move.side === 'L' ? 1 : -1;   // (minus is clockwise)
      return [p, q].map(d => {
        const start = angleTo(c, d);
        return u => {                                                               // u: from 0 (it begins) to 1 (it ends)
          const angle = start + way * move.turns * TAU * trap(u, 0.25);
          return { x: c.x + r * Math.cos(angle), y: c.y + r * Math.sin(angle), a: settle(d.a, angle + Math.PI, u) };
        };
      });
    },
    hands: (dancers, move) => sameHand(move.side, 0.2, 0.8)(dancers),
    how: 'Joined hands at waist height, arms a little bent. A walking step.',

    beats: { onceRound: 8 },
    difficulty: 0.2,

    choices: { who: 'anyPair', side: 'hand', amount: 'turns' },
    usual: { who: 'partners', side: 'R', amount: 1 },
    editor: { family: 1, say: '{who} my move {side} {amount}' },
    picture: { words: 'walk round by the hand', side: 'R', mirror: 'x',
      draw(g, { pairOf, roundEach }, m) { const [a, b] = pairOf(m); roundEach(g.hands(50, 24, 50, 76), [a, b]).at(a, 50, 16, 0).at(b, 50, 84, 180); } },
    lesson: {
      steps: [
        [1, 'Take {S} hands with {them}.'],
        [2, 'Walk forward around each other, {T}.'],
        [7, 'Let go, back where you began.'],
      ],
      end: 'Where you began.',
      tip: 'Look at each other, not at your feet.',
    },
    pet: ['Round they go! I counted. Once.', 'I tried this with a lamp post.'],
  });
```

Then add it to `src/index.html`, anywhere after `figure.js` among the figures:

```html
<!-- include figures/my-move.js -->
```

**The code** (`'myMove'`) is what dances and saved links call it. Once people have used it, it never changes. The **name** is what people see, and can.

### Its path

`path` takes where the dancers are and gives back a function for each of them: where they are at `u`.

| | |
|---|---|
| `group` | `'pair'` or `'four'`: how many dance it together |
| `dancers` (here `p, q`) | Where each dancer is: `x` and `y` in **meters**, `a` the way they face |
| `move` | What the line of the dance said: `move.turns`, `move.side`, `move.hand`, `move.who`, `move.text` |
| `around` | What's around them: `around.cx` is the middle of the set; `around.p` has the sizes (`partnerGap`, `neighborGap`, `bodyGap`…) |
| `u` | How far through the move, 0 to 1. Not beats |

The engine's directions are a mathematician's: **x** grows to the right, **y** grows **up the hall toward the band**, and angles go
counterclockwise from the right. (The pictures of moves are different: there, y grows *down*. See [ICONS.md](ICONS.md).)

- **Start where the dancer is.** At `u = 0` the path must give back `d.x, d.y`. A jump is the most common mistake.
- **Start and stop gently.** Use `mj(u)` for a smooth walk, `trap(u, 0.25)` for one that gets going, cruises and slows, `bump(u)` for there
  and back.
- **Turn gently**: `settle(d.a, facing, u)` turns them from the way they came in.
- **Nobody within `around.p.bodyGap`** of anybody else.
- **Don't trust that they start in the right place.** The move before may leave them a bit off.
- **A file never touches the page.** No `document`, no `$`. That's what lets the tests run it alone.

### Its hands

- **`hands`** says who holds what, from when to when. The helpers are in `src/engine/holding.js`. If nobody holds hands, say `'none'`.
  **Easy to miss**: left out, nothing complains, and no hands are drawn.
- **`handsUp`**, only if they aren't at waist height in 3D: the height in meters, or `'overhead'` if somebody goes under them.
- **`how`** is the hold and the footwork in a sentence or two, for *Step by step*.

### How long, and how hard

- **`beats`**: a number if it always goes the same distance; `{ onceRound: 8 }` if it depends how far. The checks, the ratings, the card reader
  and the editor all use it, so don't repeat it anywhere. Add it, and where it's from, to "How long moves take" in [FIGURES.md](FIGURES.md).
- **`difficulty`**: 0 needs no telling, 0.5 a usual evening's dancers manage, 1 is for experts. Place it beside moves you'd teach to the same
  crowd. Read the principles in [RATINGS.md](RATINGS.md) first. If you change a number, the cards people have saved work out their stars again by
  themselves.
- **`leadIn`**, if it can't be danced from long lines: what comes first.

### In the editor

- **`choices`** is what can be chosen. Leave out what can't. **`usual`** is how it starts out: the commonest way it's danced.
- **`editor.family`** is 1 to 9 (`CATEGORIES`, in `src/app/move-list/families.js`): what it does to where people *are*.
- **`editor.say`** is how it's written in a dance. **Step 3 has to read this back as the same figure.** Keep it short: it's the name on the block, and in
  2 beats on a phone there's room for about "P pull by right".
- **`editor.english: true`** for an English country dance figure, **`editor.square`** for a square's.
- **`about`** is what it is, for someone who's never danced it.

If it's not danced quite right yet, add its name to `APPROX` in `src/app/move-list/previews.js`, which says so on the page.

### Its picture, its lesson, and the pet

- **`picture`**: [ICONS.md](ICONS.md) has all of it. In short: copy the closest one, run `node tools/move-pictures.js "My move"`, look.
- **`lesson`**: the steps, each with the beat it starts on, for whoever you are. Give two texts where the lark and the robin (or the ones and the twos) do different
  things. `{S}`, `{T}` and `{them}` follow the hand, the turn and the person chosen. The format is explained at the top of `src/app/learn/lessons.js`.
- **`pet`**: two or three lines, 110 letters at most. Silly is good; unkind isn't. Or the code of a figure whose lines it can borrow.

### A version of another figure

A near-twin, such as the arm turn (an allemande by the elbow), goes in the same file under `versions`, and says only what's different. `null` means the
main figure has this and it doesn't. With a `code` of its own it's danced its own way; without one, only the page tells the two apart, by `editor.recognize`.

```js
    versions: {
      'My move by the elbow': {
        about: 'The same, with elbows linked.',
        editor: { family: 1, say: '{who} my move by the elbow {side} {amount}', recognize: /my move by the elbow/ },
        …
      },
    },
```

## 3. Read it: `parseMain`

This turns a line of a dance into a move. It isn't in the figure's file because the order matters. Add one line in `src/engine/read-moves.js`, near figures like it:

```js
if (/my move/.test(t)) return { fig: 'myMove', who: who || 'partners', side: lr(), turns: amount(1) };
```

(`lr()` reads left or right, `rot()` clockwise or counterclockwise, and `amount(1)` how far, or 1 if the line doesn't say. The lines around it show more.)

- **The first line that matches wins**, so a longer name goes before a shorter one inside it.
- Think of the ways callers write it: short forms, old names, "thru" for "through".
- **"Gypsy" is still read, but always shown as "shoulder round".**
- If the line can carry a detail that changes the move, add it to `DETAILS`, so the page can say when a detail was missed.
- **Never change `SHARE_WORDS`.** Links people have already sent depend on it.

## 4. Put it in the list: `POOL`

Add its name to `POOL` in `src/app/move-list/list.js`, where you'd look for it. Without that it goes last in its family.

## 5. Test it

Add a line to `tests/cases.js`, which the figure and collision tests share: `FIGS` if it can start from long lines, or `LEADINS` with what
comes before it. Test each way it can go, left and right, short and long.

If reading it was tricky, add a check to `tests/run.js` with the wordings you thought of. Use **made-up dances, or ones in `dances/`**. Don't
paste in dances from ContraDB or anyone's website.

```
node tests/figure-files.js        # nothing missing, and its own wording is read back
node tests/figures.js             # smooth, not too fast, nobody jumps
node tests/collisions.js          # nobody bumps
node tests/human-pace.js          # nobody turns faster than a person can
node tests/arms-browser.js        # in 3D, no arm goes through anybody (SHOW=1: the worst, by move)
node tests/run.js                 # everything else still dances
node tests/learn-browser.js       # every hand its lesson mentions is one the simulator uses
node tests/editor-browser.js 1    # its picture agrees with how it's danced
node tests/editor-browser.js 2
node tests/view3d-browser.js      # its feet and hands in 3D
```

`node tests/recording.js` will say the new one is "not recorded yet". Record it with `--save`, once everything else in it passes.

Then **watch it**, in a real dance, at half speed, with a dancer followed. The tests know when it's impossible. Only a dancer knows when it's
wrong.

## 6. Write it down

- [FIGURES.md](FIGURES.md): how it's danced, and its beats.
- [REVIEW.md](REVIEW.md): how it compares with the glossary.
- [NOT-YET.md](NOT-YET.md): anything it can't do yet.
- The sheet of pictures: `node tools/move-pictures.js`.

---

## Changing a figure that's there

- **The quick way:** open it in **Moves**, drag it right, and choose *Copy it as text*. Put the last two lines into `TUNED` in `src/engine/made-moves.js` as
  `{ sig: '…', move: '…' }`, and everybody dances it that way. Good for a path or a hand; for how it fits other moves, change its file.
- **How it's danced, how long, how hard, its words:** its file. Then `node tests/figures.js`, and watch it. Does its picture still tell the truth?
- **What it's called:** change `name` in its file, and wherever else the page lists it by name: `POOL`, `COMMON`, `APPROX`, `CAT_MOVE`, and the tests. Keep reading the old
  name.
- **How it flows into other moves** (a swing opening into a hey) is about two figures, so it isn't in either file: see `src/engine/flow.js` and `compile.js`.

## Where the tables went

The rest of the simulator still asks for `FIGURES`, `HOLDS`, `TYPICAL_BEATS`, `PACE`, `MOVE_SKILL`, `HOW`, `SETUP`, `DESCRIPTIONS`, `SIGNS`, `LESSONS` and `PET_SAYS`. They're
made from the files, so there's nothing to add to them.
