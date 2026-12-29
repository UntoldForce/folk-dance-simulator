# Looking closer at a dance

Everything that explains the open dance. It only looks: nothing here changes it.

## What's in it

| File | |
|---|---|
| `checks.js` | Checks: does it work, and its ratings |
| `whos-who.js` | The dancer you follow: whom they meet, partner, neighbors, shadow |
| `journey.js` | Where everyone goes, as lines |
| `step-by-step.js` | What each hand and foot does |
| `nerds.js` | Stats for nerds |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `followTags`, `showWho`, `updateFollowNow`: who's who, on the floor and in the box, for each frame
- `focusDancer`, `dancerName`, `NOBODY_STEPS`: the dancer being followed; what a dancer is called; what to say when it's nobody
- `drawJourney`: draw the journeys
- `detailView`: step by step
- `nerdsTick`: Stats for nerds, for each frame
