# The settings

One home for them all: `settings.hall` reads one, `settings.set('hall', 'nelson')` changes it, `settings.on('hall', fn)` tells you when it changes. Never read a control on the page.

## What's in it

| File | |
|---|---|
| `settings.js` | The class that keeps them |
| `list.js` | Every setting there is, and what it can be. **A new one goes here** |
| `controls.js` | Ties each to its control on the page |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `settings`: the settings
- `SETTINGS`: the list: where each starts, and what it can be
- `holidays`: whether a day is in the holidays, when the hats and the pet come out
- `hallName`: what a hall is called in the menu
