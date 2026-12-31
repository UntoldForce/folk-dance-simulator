# Tunes, bands and songs as facts

No page and no sound. Only music that's out of copyright, with a source for its date in DESIGN.md.

## What's in it

| File | |
|---|---|
| `tunes.js` | The tunes, as ABC |
| `pieces.js` | Pieces with several written parts, and the samples |
| `bands.js` | The bands, and what each plays with a tune |
| `players.js` | The people a song takes |
| `score.js` | A song: its tidy form, links and MIDI files |
| `sheet.js` | Sheet music |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `TUNES`, `PIECES`, `SAMPLES`, `pieceOf`: the tunes, the pieces, the samples, and one by its id
- `tuneLength`, `tuneLayout`: how long a tune is; it laid out in notes
- `BANDS`, `arrange`, `tuneSong`, `potatoes`: the bands; a tune as one plays it; the same, to work on; the way in
- `withBand`, `suggestChords`, `keyChords`, `guessKey`, `leadOf`, `songLayout`: a band for a tune of your own
- `playersOf`: who's playing in a song
- `tidyMedley`, `medleyAt`, `MEDLEY_MAX`: medleys
- `Score`: songs, their links and MIDI files
- `Sheet`: sheet music
