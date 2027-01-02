# Working on the simulator together

For anyone changing the project, by hand or with Claude. Ryan has the last word on what goes in.

## The way it goes

1. **Start from the latest.** Make a new branch from `main`, for one thing. Give it a name that says what: `zig-zag-picture`.
2. **Small steps.** Make one change in `src/`, run `node tools/build.js`, test it, save it (commit) with a sentence that says what's different for a dancer.
3. **Look at it.** On a computer and on a phone-sized window. In Dark and in Light.
4. **Run the tests** (below).
5. **Open a pull request**, in plain language: what changed, why, and two or three things to look at.
6. GitHub runs the tests again. When all six are green and Ryan's happy, it's merged, and **the website changes a minute or two later**.

## When two people are working at once

Two branches can touch the same lines, and every branch changes `index.html` and `parts/`, which are put together from the files in `src/`. It's fine if you:

- **Say what you're working on**, before you start.
- **Keep branches short.** Days, not weeks.
- **Bring in `main` often**, and always just before opening a pull request.
- **Leave alone what you're not changing.** Tidying someone else's lines is how clashes start.
- **Add near moves like yours**, not at the end of a list, where everyone adds.
- **Never push to someone else's branch** without asking.

If Git says there's a conflict, both people changed the same place. Usually *both* changes are wanted. Keep both, run
every test, and if you're not sure, ask whoever wrote the other one.

**A conflict in `index.html` or `parts/`** is never settled by hand. Settle the ones in `src/`, then run `node tools/build.js`, which writes them again.

A new move has a file of its own in `src/figures/`, so two people adding moves rarely clash. The places where you still might: `POOL`, the list of files in `src/index.html`, `tests/cases.js`, `tests/recording.json.br` (don't merge it: record it again), the end of `docs/DESIGN.md`, and the build number.

**The build number:** `node tools/bump-build.js`, once for each pull request, just before opening it. If someone else's went in first,
bring in `main`, then run it again. (The number is in `src/app/shared/build-number.js`; this builds the page too.)

## Tests

```
node tests/run.js                 # the dances work
node tests/figures.js             # every move on its own
node tests/figure-files.js        # nothing missing from a figure's file
node tests/collisions.js          # nobody bumps
node tests/human-pace.js          # nobody turns faster than a person can
node tests/arms-browser.js        # no arm goes through anybody, in 3D
node tests/front-doors.js         # the code keeps to its folders
node tests/editor-browser.js 1    # the page, first half
node tests/editor-browser.js 2    # the page, second half
node tests/bowling-browser.js     # dancer bowling
```

They don't get in each other's way, so run several at once. The last three need Playwright, which drives a real browser:
`npm install --no-save playwright`.

| You changed | Run at least |
|---|---|
| How something is danced, or read | the first three, and `editor-browser.js 1` |
| A picture of a move | `node tools/move-pictures.js`, and `editor-browser.js 1` |
| The page | both halves of `editor-browser.js` |
| Only words in `docs/` | nothing |

**A failing test is telling you something.** Find out what before you change the test. If the test is wrong, say so in the pull request.

## What never to do

- **Change `SHARE_WORDS`.** Every link people have shared would break.
- **Copy other people's words or drawings** in: a glossary's text, a website's dances. Dances go in `dances/` only with permission, noted in the file.
  See *References and thanks*.
- **Put in anything private**: emails, keys, passwords.
- **Edit `index.html` or `parts/`.** The next build writes over them. Change the file in `src/`, then run `node tools/build.js`; GitHub checks that the two match.
- **Add a server.** The page is plain files that open and run, and it works in a hall with no signal.

## Where to put things

| It's | It goes in |
|---|---|
| A decision, and why | [DESIGN.md](DESIGN.md) |
| An idea for later | [BACKLOG.md](BACKLOG.md) |
| Something it can't do | [NOT-YET.md](NOT-YET.md) |
| How a move is danced | [FIGURES.md](FIGURES.md) |
| Something every helper should know | `CLAUDE.md`, one line |
