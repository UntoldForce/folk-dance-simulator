# The places on the map

The land, and the dances. Facts need a source (docs/PLACES.md, docs/HALLS.md).

## What's in it

| File | |
|---|---|
| `land.js` | The land, borders and lakes |
| `famous-places.js` | The famous halls and dances |
| `more-places.js` | Some 280 more, a line each, and the weekends held at any of them |
| `world-places.js` | 46 more, outside North America, a line each |
| `places.js` | Puts them together |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `PLACES`: every place, with the dance weekends it hosts (`weekends`)
- `NOTES`, `NOTES_READ`: its dances, facts and what the pet says there; when they were gathered
- `sizeOf`, `stateOf`: whose name shows first; what state it's in (abroad, what country)
- `abroad`, `landOf`: whether it's across an ocean from North America; the land it's on, which is how far roads go
- `EARTH`: the land
