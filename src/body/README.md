# A dancer in 3D

From where a dancer is (`poseAt`, `feetAt`, `handsAt`) to a person with bones and clothes. Nothing here knows about a page, a hall or a graphics card.

## What's in it

| File | |
|---|---|
| `kit.js` | What bodies are built from |
| `mesh.js` | Everybody's body, and its parts |
| `head.js` | The head, and haircuts |
| `skeleton.js` | Bones, and how hands are held |
| `clear.js` | Arms that go round people, not through them |
| `moving.js` | Where everyone is, evened out |
| `clothes.js` | What there is to wear, and who wears what |
| `dressing.js` | Putting it on |
| `crowd.js` | Hundreds of dancers: a few bodies, shared, and everyone's clothes as a table |
| `people/` | The dancers people make: `choices.js` is what one is made of, and the rest is how they look |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `peopleAhead`: works out the next moments of a dance that's playing, in a spare one
- `peopleAt`, `posed`, `dressed`: everybody at a moment; with their bones; and their clothes on
- `dressedCrowd`, `WEAR`, `BODY_ROW`: a crowd, ready to be drawn all at once; and what's where in its tables
- `poseBones`, `hipsOver`, `BONES`, `BONE`: one person's bones; how high their hips ride; how many bones there are, and which is which
- `bodyMesh`, `POINT`: the body to draw, and how many numbers each point of it has
- `HOLD_UP`, `HANDS_OVER`: how high hands are held, by figure; and the figures where somebody goes under
- `KINDS`, `SLEEVES`, `PATTERNS`, `EXTRAS`, `WEAR_COLORS`, `CLOTHES_SETS`, `DRAPE`: what there is to wear
- `WARDROBE`, `wearing`, `outfit`: what's been chosen; what a dancer wears; clothes for anyone
- `garments`, `sporransOf`: what to draw for it
- `meshKit`, `chestOf`, `PANTS`: for the band: what models are built with; where somebody's chest is; colours for trousers
- `Folk`: what a dancer people make can be, and their files
- `folkSeat`, `folkAt`, `folkNumber`: who dances where; a number of their own
- `folkMade`, `folkPaint`, `folkColors`, `folkSkirts`, `drawInk`, `ARMS_ONLY`: how one looks
- `rgb`, `V3`, `cross3`, `lerp3`, `ease3`: colours as numbers, and sums with points
