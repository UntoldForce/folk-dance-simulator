# The dance floor

The dance that's open, playing it, and drawing it.

## What's in it

| File | |
|---|---|
| `floor-dance.js` | The class that keeps the open dance: as written, as danced, and who's followed |
| `player.js` | The class that plays it: what beat it is |
| `how-many.js` | How many dancers the hall is comfortable with, and how many are on the floor |
| `open-dance.js` | Makes the two of them |
| `playing.js` | The Play buttons, what it says is being danced, and every frame |
| `times-through.js` | The strip of times through, and what repeats |
| `play-bar.js` | Keeps the play bar to one row: what doesn't fit goes under More |
| `ruler.js` | The ruler of beats |
| `hall-here.js` | The hall to draw now: each is fetched when somebody first dances in it |
| `draw.js` | Draws the floor |
| `zoom.js` | The flat floor, zooming it, and how tall it may be |
| `show-3d.js` | The 3D floor |
| `band-side.js` | Halls where the band is at the side |
| `floor-settings.js` | What the floor's settings do; tapping a dancer |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `floorDance`: the open dance. `floorDance.on('dance', fn)` tells you when it changes
- `runText`: put what's in the Text tab on the floor
- `ensureParts`: give a dance the parts it hasn't got
- `dancePlayer`, `seek`, `setPlaying`: playing it; go to a beat; play or pause
- `passAt`: which time through a beat is in
- `tempoNow`, `bpsNow`: the tempo, in beats a minute and a second
- `scrubFrom`: drag along the beats
- `draw`: draw the floor now
- `frame`: the first frame, which asks for the rest
- `floor2`, `floor3`: the flat floor and the 3D one
- `canvas`, `floorPlace`: what the flat floor is drawn on; where things on it are now
- `fitFloor`: fit it to the screen again
- `followDancer`: what tapping a dancer does
- `hallsBeen`: the halls they've danced in on this device, as parts of the page
- `hallWords`: "toward the band", said right for the hall
