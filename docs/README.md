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

## A map of `index.html`

It's one long file, in this order. Search for the words in `code letters`; line numbers don't last.

| Part | What's there | Search for |
|---|---|---|
| Styles | Themes first, then each part of the page | `<style>`, `[data-look=` |
| The page | The floor, the rows, the windows, Settings, Help, thanks | `id="settings"`, `id="helpDialog"` |
| **The engine** | Works out where everyone is. Never touches the page | `<script id="engine">` |
| · moves | One entry for each move's paths | `const FIGURES` |
| · hands | Who holds whose | `const HOLDS` |
| · reading | From a dance's words to moves | `parseMain`, `parseDance` |
| · cards | Callers' shorthand | `expandShorthand` |
| · links | A dance packed into a web address | `SHARE_WORDS` |
| · moves people make | A move as nodes on paths: smoothing, reach, packing, and turning a basic move into nodes | `Moves people make` |
| · the floor | Who dances with whom, and progression | `compileOnce`, `formGroups` |
| · checks | Do the moves make sense? | `moveChecks` |
| · step by step | How to do each move | `const HOW` |
| · where they are | `planAt`: each move by itself. `poseAt`: flowing from one to the next, as drawn | `function poseAt` |
| · ratings | Difficulty, Flow and Speed | `MOVE_SKILL` |
| **The score** | A tune as plain facts, and MIDI files in and out. Never touches the page | `<script id="score">` |
| **The songbook** | Old tunes, the bands that play them, and pieces for several instruments. Never touches the page | `<script id="songbook">` |
| **Waltz Break!** | The rhythm game by itself: what to press, how it's judged, how everybody waltzes. Never touches the page | `<script id="waltzing">` |
| **The atlas** | The land, and every place on the dance map. Never touches the page | `<script id="atlas">` |
| **Sheet music** | A tune written out for people to read. Never touches the page | `<script id="sheet">` |
| **The page's script** | Everything you can press | |
| · pictures | Each move's picture | `SIGNS`, `signMaker` |
| · moves | The move list, and how each is set up and written | `const POOL` |
| · my card box | A caller's own dances, kept on the device | `My card box` |
| · the rows | Blocks, sizes, dragging | `renderRows`, `fitRows` |
| · a move up close | The preview, the big view, the settings | `DESCRIPTIONS`, `renderBuilder` |
| · music | The tune the dancers dance to, and the band that plays it | `tuneFor`, `danceSong`, `playBeat` |
| · the band | The sounds of the music editor's instruments | `const Band` |
| · the music editor | Tracks, the grid of notes, playing, your own tunes | `const maker`, `musicBox` |
| · playing it in, medleys, sharing and saving | The parts of the music page with a name of their own | `const keys`, `drawSet`, `const saver`, `const sheet` |
| · drawing | The floor and the dancers | `function drawFloor` |
| · in 3D | The same dance with bodies: the shapes, the skeleton, the camera | `bodyMesh`, `function figure`, `make3D` |
| · the dance map | The globe, the list of places, and the pet's journeys | `const danceMap`, `const journeys` |
| · Waltz Break! | What you see, hear and press | `const waltz = ` |
| · Learn | A lesson for every move | `LESSONS` |
| · the move editor | Paths, hands and feet to drag, the beats, your own moves | `const moveLab`, `const moveBox` |
| · Call mode | The card a caller reads | `callerView` |
| · themes and fun | Colors, falling snow, hats, the pet | `LOOKS`, `SKIES`, `PET_SAYS`, `pet3` |

**From a dance to the screen:** words → `parseDance` → moves → `compile` → a path for each dancer → `poseAt` → `drawFloor`.

## Tools

| | |
|---|---|
| `tools/move-pictures.js` | Draws moves' pictures and says what's wrong with them |
| `tools/bump-build.js` | The next build number |
| `tools/preview.sh` | A copy of the page to share as a preview |
| `tools/fork-engine.js` | Gives the bowling game a fresh copy of the engine |
| `tools/fetch-contradb.js`, `tools/bundle-library.js`, `tests/library.js` | A big set of dances to try everything on (never put in the project) |
| `tools/check-ratings.js` | Tries out the ratings' free-hand rule on that set |
| `tools/share-words.js` | How the code book for links was made. Don't run it again: old links would break |
