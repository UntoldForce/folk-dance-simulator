# Making the music

The sounds, the tune for the dance, and the music editor. Songs as plain facts are in `src/music/`.

## What's in it

| File | |
|---|---|
| `band.js` | The instruments |
| `dance-music.js` | Playing along with the dance |
| `choosing.js` | Choosing the tune and the band |
| `my-tunes.js` | The box your own tunes are kept in, and playing one for the dancers |
| `salute.js` | The ship's guns |
| `editor.js` | The music editor |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `music`, `startAudio`: the sound of the page, and turning it on
- `bandReady`, `scheduleMusic`, `countIn`, `floorBand`: the band for the dance: getting ready, the next notes, how long it counts in, your own tune
- `bandNow`: who's playing what at a beat of the dance, for the stage
- `DEFAULT_BAND`: the band it starts with
- `tuneList`: fill the list of tunes again
- `musicBox`: your own tunes
- `maker`: the music editor: `enter`, `leave`, `taste`
- `Band`, `playSpan`: the instruments; playing a stretch of a song
