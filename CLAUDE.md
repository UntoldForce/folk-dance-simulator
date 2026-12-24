# Folk Dance Simulator — working notes for Claude

Read `docs/DESIGN.md` first; it holds the agreed decisions. The original brief is `docs/BRIEF.md`.

## Ground rules
- One self-contained HTML file, plain JavaScript, Canvas 2D. No server, no build step, no frameworks.
- Meters and beats internally. Dances are entered in The Caller's Box layout (beats in brackets).
- The engine never touches the page, so it can be tested headlessly with Node.
- Work in small steps. Test each step before pushing it.

## Workflow with Ryan
- Use "shoulder round", never "gypsy" (dances that say gypsy are still read, and shown as shoulder round).
- Ryan is a contra dancer and not a programmer. Explain in plain language; avoid jargon.
- One branch per phase. Push after every verified step.
- After each step: publish a preview link, say what changed, and name 2–3 things to look at.
- At the end of a phase: open a pull request with a plain-language summary. Ryan merges it.
- Each pull request raises the build number: run `node tools/bump-build.js` (number +1, today's date) before opening it. The build shows at the foot of the ☰ Menu and Help, and in Stats for nerds; previews also name their commit.

## Layout
- `index.html` is the whole app. The `<script id="engine">` block is the engine; `tests/run.js` loads it in Node.
- `tools/preview.sh` writes the copy to publish as a preview: the whole page, with the commit named in its build line.
- The page script's editor section (part rows, pool, dragging, settings) edits a parsed dance and writes it back with `Contra.serialize`.
- `tests/figures.js` runs every figure on its own and checks speeds, turning and continuity; `tests/collisions.js` checks nobody walks into anyone (both share the move list in `tests/cases.js`).
- `tests/editor-browser.js` drives the editor in a real browser (Playwright); run it after editor changes. It serves the page from a small local web server, not as a file: Chromium sometimes loses a file page's saved settings (localStorage) when it reloads.
- `tools/fetch-contradb.js` downloads shared dances from ContraDB into `library/` (not committed); `tests/library.js` runs them all and writes `library/report.txt`, a to-do list; `tools/bundle-library.js` makes `library/all-dances.txt` to load in the page's Dances panel (Check many dances).
- `games/` holds silly side projects built on a copy of the engine (one self-contained file each): `games/dancer-bowling.html`. `tools/fork-engine.js` refreshes their engine copy from `index.html`; `tests/bowling-browser.js` plays the bowling game on a phone-sized screen.
- Test dances live in `dances/`. How each figure moves is in `docs/FIGURES.md`; the review of every move and formation against The Caller's Box glossary and the English tutorial is `docs/REVIEW.md`. Agreed-but-unscheduled ideas are in `docs/BACKLOG.md`; dances the simulator can't do yet, and why, in `docs/NOT-YET.md`.
- The page has three ideas (see DESIGN.md, December 2026): the **Dances** window (`#cardBox`: Featured, My card box, ＋ Add a dance; opened by tapping the dance's name), the **Watch · Edit · Call** switch (`setMode`, body classes `mode-watch`/`mode-call`/`mode-edit`), and the **☰ Menu** (`#phoneMenu`, on every screen; it presses the hidden `#dancesOpen`, `#settingsOpen`, `#helpOpen` buttons).
- Dances › ＋ Add a dance reads a caller's card: `Contra.fromCard` and `Contra.expandShorthand` write out shorthand; inside Claude a photo is read by Claude through the page's `sample` capability (publish the preview with `capabilities: {sample: {images: true}, downloads: true}`).
- A first-visit tour (`TOUR`, remembered as `contra.toured`; `?notour` skips it) and the Help dialog explain the page; browser tests mark the tour as seen.
- Progression is one general rule, the dancer's intuition (formGroups and startPass; see DESIGN.md): `P.experience` (Settings > Dancers' experience) sets how well dancers read it, and `Contra.progressionLevel` gives a dance's progression difficulty (Checks, `tests/library.js`).
- The card box (`cardBox` in the page script) is the caller's own library of dances as index cards, in IndexedDB; publish the preview with `capabilities: {sample: {images: true}, downloads: true}` so exports work inside Claude.
- **Diagonal progressions** (`stand` in `compile`/`compileOnce`; DESIGN.md "Two, four and five places at a time"): where whole Becket couples cross on a diagonal, dancers are followed by where they stand and the places counted from where they end up.
- **Ratings** (Difficulty, Flow, Speed, 1–5 stars; `docs/RATINGS.md`: read its principles before changing them): `Contra.rate`/`rateDance` in the engine (`crowd`, `handClash`, `interruptions`, `STAR_AT`, `MOVE_SKILL`), `showRatings` in the page script (top of Checks, with the dance at a glance); on card box and Featured cards via `rateText` in the background worker (`levelWorker`), stored as `card.sim`, redone when `SIM_V` changes (raise its first number if the rules change but `STAR_AT` and `MOVE_SKILL` don't); sort options `simDiff`/`simFlow`/`simSpeed`; a ratings section in `library/report.txt`. `tools/check-ratings.js` tests the free-hand rule on `library/`.
- **How long moves take**: one rule for the checks, ratings, card reader and editor: `PACE` × how far (`beatsFor`), rounded for the music (`usualBeats`); fixed-distance moves are in `TYPICAL_BEATS`. The table and where it comes from: `docs/FIGURES.md`.
- **Stats for nerds** (`#nerdsBtn`, `#nerds`, `renderNerds` in the page script) shows the followed couple's motion (numerical derivatives of `poseAt`), status and the engine's view; `NERD.snap` is what Copy JSON copies.
- **Who's who** (Settings › Study the dance, `#whoTags`; `Contra.relations`, `followTags`/`showWho` in the page script) tags partner, neighbors and shadow; **Step by step** (Settings › Study the dance, `#detail`; `Contra.describe`/`moveSteps`/`handState` and the `HOW` table; `detailView` and the Call mode `.isteps`) describes each move hand by hand. Both default off.
- **Flow between moves** (`flowOf`, `flowAt`, `segAt`, `facingGuard` next to `poseAt`; DESIGN.md "Smoother movement, step 2"): `poseAt` is the drawn motion, flowing between moves; `planAt` is each move on its own. Progression, rescue, `relations`, `moveChecks` and the ratings read `planAt` (so a compile never works out the flow, which is costly); drawing and Stats for nerds read `poseAt`, which works out the flow once per compiled dance, when first asked. Settings › Smooth flow sets `P.flow` (0 = off). `tests/run.js` checks the plan (it swaps `Contra.poseAt` for `planAt`) and the flow itself (`livePoseAt`, "flow:" checks).
- `moveChecks` (end of `compile`; findings have `logic: true` and a `kind`) checks one hand one job, hands as each move is danced, the right people, nobody alone, running, spinning or jumping. It feeds the page Checks, `Contra.review`, `tests/run.js`, `tests/figures.js` and `tests/library.js`. Keep `dances/` free of its warnings.
- **Share links** (`packDance`/`unpackDance`/`SHARE_WORDS` in the engine; "Sharing a dance by link" in the page script; DESIGN.md "Welcome and sharing"): the whole dance is in the address after `#dance=`. Never edit `SHARE_WORDS`: links people have sent depend on it. Text from a link is a stranger's: only ever show it with `textContent` or escaped.
- **Feedback** (`#feedbackDialog`) opens a filled-in GitHub issue, or a Google Form once `FEEDBACK_FORM` is set. `CLAUDE_COPY` (the link to the simulator inside Claude) stays empty unless that page is shared with everyone.
- **High fives** (`highFives`, drawn through `handsAt`; pass `{ fives: false }` for holds only): the ends of lines going forward and back.
- **Themes** (`LOOKS`/`setLook`, CSS `[data-look="…"]`, moving backgrounds `SKIES`): colours must be plain 6-digit hex; the browser test checks every theme's contrast. Dark is the default.
- **Fun stuff** (☰ Menu, `#funDialog`): hats (`drawHat`) and the pet (`petSvg`, `PET_SAYS`, `petTick`), on by default only from December 1 through January 3 (`holidays`). A new move deserves a line in `PET_SAYS`.
- **Music**: `TUNES` (ABC strings; `tests/run.js` checks they add up; a third strain `C` makes a 48-bar tune), `tuneFor` (always a tune as long as the dance), `playBeat`, `#tune` in Settings, `#musicMode` (no music, beat only, melody and beat; stored as `music` and `melody`).
- All tests run on GitHub for every pull request (`.github/workflows/tests.yml`). `tests/editor-browser.js` has two halves to run side by side (`1` and `2`).
- **Speed**: `turnMemo` (courtesy turns), `clockOf`/`unsafe` (flow) and `makeRoom` are written for speed; a change there must dance exactly as before (DESIGN.md "A tune-up"). The dance on the floor is rated in `levelWorker`.
- **Works with no signal**: `sw.js`, `manifest.webmanifest` and `app/` (icons) are only for the website (`SITE`) or `?offline` (tests); newest version first, the kept copy only if there's no answer. `index.html` must keep working alone. **Share codes**: `Contra.qrCode`.
- **Pictures of moves** (`SIGNS`, `signMaker`, `signOf`, `wordsOf` in the page script): dancers from above in role colours, half arrows, words beside them. **Read `docs/ICONS.md` before touching one.** A new move needs a line in `SIGNS`; `node tools/move-pictures.js "Name"` draws it large and says what's wrong; the browser test compares every arrow with how the engine dances the move, by role. The rows (`renderRows`, `fitRows`): a beat is one width everywhere, rows are one height, pictures one size, names one size. Settings `washMoves` and `colorMoves` (`setMoveLook`, `data-wash`, `data-mono`).
- **Adding a move** touches about a dozen places: follow `docs/ADDING-A-MOVE.md`. Colours, type, wording and sizes: `docs/STYLE-GUIDE.md`. More than one person works on this now (Nicole adds moves on her own branches): `docs/CONTRIBUTING.md`. A map of `index.html`: `docs/README.md`.
- `README.md` is the project's welcome page; its pictures are in `docs/pictures/`.
