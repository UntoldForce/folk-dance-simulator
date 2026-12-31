# The list of moves

Each move as the page shows it: its place in the list, its words, its picture, and a little dance of it. What a move *is* comes from its figure's file (`src/figures/`).

## What's in it

| File | |
|---|---|
| `list.js` | Every move in order, who can do it and which way, and writing one as words. **A new move's place is here** |
| `families.js` | The families of moves, with their colours and signs |
| `pictures.js` | The pictures (docs/ICONS.md) |
| `previews.js` | The little dances |
| `my-moves.js` | The box that moves people make are kept in |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `POOL`: every move, in order
- `CATEGORIES`, `CAT_MOVE`, `icon`: the families, the best-known move of each, and a family's sign
- `sayMove`: a move as a line of a dance
- `moveOf`, `readMods`: which move a line of a dance is, and its choices
- `usualFor`: how many beats a move usually gets
- `WHO_LABEL`, `WHO_EXTRA`, `WHO_GROUPS`, `PAIR`, `whoWord`: who a move can be with, and how that's said
- `SIDES`, `AMOUNTS`, `HOLDINGS`: which hand or way, how far, and which hold
- `signOf`, `wordsOf`: a move's picture, and the words on its block
- `previewOf`, `drawPreview`, `loopAt`: a move's little dance, drawing it, and where it is as it goes round
- `aboutMove`, `DESCRIPTIONS`, `APPROX`: what a move is, in words; and the ones that aren't danced quite right yet
- `moveBox`, `madeDef`, `newMoveId`: the box of moves people make; one as the list has it; a name for a new one
