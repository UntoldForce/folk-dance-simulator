# The project's documents

**Start here if you're…**

| | Read |
|---|---|
| Helping for the first time | [Working together](CONTRIBUTING.md) |
| Adding or changing a move | [Adding a move](ADDING-A-MOVE.md) |
| Drawing or fixing a move's picture | [Pictures of moves](ICONS.md) |
| Building a dance hall for the 3D view | [Dance halls](HALLS.md) |
| Adding a dance to the map, or fixing its day | [The places on the map](PLACES.md) |
| Adding hair, clothes or a tattoo for the dancers people make | [Design](DESIGN.md), "Dancers people make" |
| Changing how the page looks or what it says | [Style guide](STYLE-GUIDE.md) |
| Wondering why something is the way it is | [Design](DESIGN.md) (long: search it) |

**To look things up**

| | |
|---|---|
| [FIGURES.md](FIGURES.md) | How each move is danced, how long it takes, and how dances are written |
| [REVIEW.md](REVIEW.md) | Every move compared with The Caller's Box glossary and the English tutorial |
| [RATINGS.md](RATINGS.md) | What the stars mean and how they're worked out |
| [NOT-YET.md](NOT-YET.md) | What it can't do yet, and why |
| [BACKLOG.md](BACKLOG.md) | Ideas agreed on, waiting their turn |
| [BRIEF.md](BRIEF.md) | What Ryan first asked for |

## A map of the code

The page is `index.html`, with the files in `parts/` that it fetches when somebody uses them (the dance map, the Music page, each hall…). Both are put together from
the files in `src/`. **Change the files in `src/`, then run `node tools/build.js`.** Never change `index.html` or `parts/` themselves: the next build writes over them.
What goes in which part, and why: [DESIGN.md](DESIGN.md), "Opening quickly".

[`src/index.html`](../src/index.html) lists every file in order. The order matters, because the page's script runs from top to bottom. The files are
pasted one after another, so names are shared; what may be used from where is up to each folder's front door (below). A new file needs a line in the list, and one in its folder's `README.md`.

| Folder | What's there | Good places to start |
|---|---|---|
| **`src/page/`** | What's on the page before any script: a file for each window and panel, and its colours and sizes in `styles/` | `floor.html`, `help.html`, `styles/themes.css` |
| **`src/engine/`** | Works out where everyone is. Never touches the page. All one function: `start.js` opens it, `end.js` closes it | |
| · moves | The pieces that paths and holds are made from, and the figures as the engine asks for them | `figures.js`, `shared.js`, `holding.js` |
| **`src/figures/`** | A file for each figure, with everything about it: its path, hands, beats, difficulty, lesson, picture. The tables the rest uses are made from these. Part of the engine's function, and never touches the page | `figure.js`, `allemande.js` |
| · hands | Who holds whose, and how long moves take | `hands.js`, `how-long.js` |
| · reading | From a dance's words to moves, callers' shorthand, and back to words | `read-moves.js`, `read-dance.js`, `cards.js`, `writing.js` |
| · links, and moves people make | A dance packed into a web address; a move as nodes on paths | `share-links.js`, `made-moves.js`, `move-tools.js` (changing one) |
| · the floor | Where dancers start, who dances with whom, and progression | `formations.js`, `floor.js`, `compile.js` |
| · where they are | `planAt`: each move by itself. `poseAt`: flowing from one to the next, as drawn. Hands and feet at any moment | `flow.js`, `human-pace.js`, `hands-at.js`, `feet.js` |
| · about a dance | Do the moves make sense? How to do each. Difficulty, Flow and Speed | `checks.js`, `steps.js`, `ratings.js`, `room.js` |
| **`src/dances/`** | The dances that come with the page | `samples.js`, `examples.js` |
| **`src/music/`** | Tunes, bands, tunes as plain facts and MIDI files, sheet music. Never touches the page | `tunes.js`, `bands.js`, `score.js`, `sheet.js` |
| **`src/places/`** | The land, and every place on the dance map. Never touches the page | `famous-places.js`, `more-places.js`, `world-places.js`, `places.js` |
| **`src/body/`** | A dancer in 3D: head and hair, shape, skeleton, clothes, how they move. `people/` has the dancers people make | `moving.js`, `skeleton.js`, `clothes.js`, `dressing.js`, `people/choices.js` |
| **`src/scene/`** | What's in a picture, on the flat floor or in 3D: the cameras, the band, the lights; the dance halls, a file for each with its size, floor and light, then how it's built; the ship | `scene.js`, `camera.js`, `flat-scene.js`, `halls/halls.js`, `halls/kit.js`, `halls/nelson.js`, `ship/ship.js` |
| **`src/render/`** | Drawing a scene: the floor from above (`2d/`), in 3D (`3d/`), and the words over both. Never touches the page | `2d/renderer.js`, `3d/renderer.js`, `lettering.js` |
| **`src/app/`** | Everything you can press. `start.js` sets it all going | `floor/open-dance.js`, `start.js` |
| · `shared/`, `settings/` | What every part uses: finding things on the page, colours, what the roles are called. The one place each setting is kept | `shared/page.js`, `settings/list.js` |
| · `floor/`, `views/` | The open dance and who's followed, playing it, and drawing it. A view is a dance on the page, flat or in 3D | `floor/floor-dance.js`, `floor/playing.js`, `views/view-3d.js` |
| · `study/` | Checks, who's who, journeys, step by step, Stats for nerds | `study/checks.js` |
| · `move-list/` | Every move as the page shows it: the list, the words, the pictures, the little dances | `move-list/list.js`, `move-list/pictures.js` |
| · `editor/`, `cards/` | Changing the open dance; a caller's own dances | `editor/rows.js`, `editor/saving.js`, `cards/card-box.js` |
| · `call/`, `learn/`, `music/`, `move-editor/` | The other pages | `call/call.js`, `learn/learn.js`, `music/editor.js`, `move-editor/move-lab.js` |
| · `dancers/`, `map/`, `waltz/`, `pet/` | Clothes and the dancers people make; the dance map; Waltz Break!; the pet | `dancers/my-dancers.js`, `map/map.js`, `waltz/waltz.js`, `pet/sayings.js` |
| · `windows/`, `sharing/` | The menu, windows, themes and the tour; links and feedback | `windows/modes-and-menu.js`, `sharing/sharing.js` |

**Each folder has a front door.** Its `README.md` says what's in it and what other folders may use. The rest is its own business, and `node tests/front-doors.js` fails if anything goes round it,
or if a layer uses one above it (the order is facts, engine, body, scene, render, app).

**From a dance to the screen:** words → `parseDance` → moves → `compile` → a path for each dancer → `poseAt` → `flatSceneAt` (seen from above) → `Renderer2D` (the picture). In 3D: → `poseAt` → `peopleAt` (people) → `sceneAt` (in a hall, from somewhere) → `Renderer3D` (the picture).

## Tools

| | |
|---|---|
| `tools/build.js` | Puts `index.html` and `parts/` together from `src/`. With `--check` it only says whether they match. `--whole FILE` writes the whole page as one file that needs nothing else |
| `tools/bare.js` | Used by the build: takes the comments out of what's sent |
| `tools/move-pictures.js` | Draws moves' pictures and says what's wrong with them |
| `tools/compare-halls.js`, `tools/compare-people.js` | Draw every hall, and the dancers, as they were and as they are now, and say what looks different |
| `tools/bump-build.js` | The next build number |
| `tools/preview.sh` | A copy of the page to share as a preview |
| `tools/fork-engine.js` | Gives the bowling game a fresh copy of the engine |
| `tools/fetch-contradb.js`, `tools/bundle-library.js`, `tests/library.js` | A big set of dances to try everything on (never put in the project) |
| `tools/check-ratings.js` | Tries out the ratings' free-hand rule on that set |
| `tools/share-words.js` | How the code book for links was made. Don't run it again: old links would break |
