# The dance editor

Changing the open dance: its rows of moves, the card of the move that's open, and saving. A change goes into `floorDance.written`, then `commit()`.

## What's in it

| File | |
|---|---|
| `parts.js` | What's being worked on, and a new move |
| `rows.js` | The rows of moves, and the list to choose from |
| `dragging.js` | Dragging moves |
| `builder.js` | The card of the move that's open |
| `explorer.js` | A larger look at one move |
| `formation.js` | The formation and progression, and a new dance |
| `saving.js` | Saving, undo, and opening another dance |
| `buttons.js` | The editor's buttons and the keys |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `openDance`: put another dance on the floor, wherever it comes from
- `leaving`, `afterAsking`: ask about changes that would be lost; do something only after that
- `commit`: the dance has been changed: write it out, remember it for undo, dance it
- `onCard`: the card the dance is on
- `saveDance`, `autoSave`, `showStar`: save it onto its card; the same by itself; say whether it's saved
- `sameDance`: whether two dances' words are the same dance
- `history`: the dance after each change, for undo
- `editor`: what's being worked on
- `readyPool`: make the list of moves, if it isn't there yet
- `renderPool`, `renderBuilder`, `fitRows`: show the list, the move's card, or the rows again
- `stepPreview`, `stepExplorer`: the little dances, for each frame
