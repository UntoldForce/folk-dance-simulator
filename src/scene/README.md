# What's in a picture

Plain facts for a renderer to draw: where everyone is, the hall, the band, the lights, and where it's seen from.

## What's in it

| File | |
|---|---|
| `scene.js` | A 3D picture's scene |
| `flat-scene.js` | The floor from above's |
| `camera.js` | Where the 3D view looks from |
| `flat-camera.js` | The same, from above |
| `views.js` | The views there are buttons for |
| `lights.js` | Which lamps light whom |
| `band/band.js` | The band and the caller on their stage: who's there, what they look like, and what to draw |
| `band/room.js` | Where each of them stands: finds the room among a hall's own things |
| `band/timing.js` | What a player's hands do, from the notes |
| `band/kit.js` | `instrument`, `PLAYERS`, and what instruments are built and held with |
| `band/bowed.js`, `band/fretted.js`, `band/keys.js` | Fiddles to the bass; guitars, banjo, mandolin, lute; keyboards |
| `band/accordion.js`, `band/winds.js`, `band/brass.js` | Squeezed; blown; horns |
| `band/drums.js`, `band/others.js` | Drums of every kind; the harp and singers |
| `trails.js` | The trails on the floor |
| `fours.js` | Hands-fours, and when they change |
| `halls/` | A file for each hall; `halls.js` says what goes in one, and `kit.js` is what they're built with (docs/HALLS.md) |
| `ship/` | The Kalmar Nyckel, her sea (and a plain one, `lowest-sea.js`, for VERY low graphics), and her guns |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `sceneAt`, `flatSceneAt`: the scene at a moment, in 3D and from above
- `Camera`, `FlatCamera`, `V3_VIEWS`: where it's seen from
- `HALLS`, `hallPlace`, `hallDark`, `danceAcross`: the halls; where one is round the dancers; whether it's night there; whether the lines run across it
- `hallTakes`: whether a hall has room for so many
- `roomLight`, `lampsOn`, `lightUp`, `ROOM_LIGHT`: the light
- `bandMesh`: what the band plays, as one model (the people are `bodyMesh`)
- `settingMarks`: when the hands-fours change
- `progressBeats`, `gunSound`: when the ship's guns go off, and how one sounds
