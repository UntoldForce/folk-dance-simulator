# What every part of the page uses

The small things everybody needs. Everybody counts on this folder, so it counts on nobody but the settings.

## What's in it

| File | |
|---|---|
| `page.js` | Finding things on the page, its icons, remembering things on this device |
| `roles.js` | What the two roles are called |
| `colors.js` | The theme's colours, for whatever draws |
| `parts.js` | The parts of the page that are fetched when somebody uses them (DESIGN.md, "Opening quickly") |
| `build-number.js` | Which build this is (`tools/bump-build.js` changes it) |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `$`: a thing on the page, by its id
- `store`, `recall`: remember something on this device, and get it back
- `escaped`: text made safe to go inside HTML. A dance's words can be a stranger's
- `uiIcon`: one of the page's icons
- `PHONE`, `STACKED`: whether the screen is a phone's; whether the page is in one column
- `calm`: whether they've asked their device for less movement
- `guarded`: runs something that's drawn every frame, so a mistake in it can't stop everything else
- `later`: does something once the floor has been drawn for the first time, so the page opens sooner
- `parts`: the parts of the page that come later: do something with one (`use`), once it's here (`when`), or only if it is (`ifHere`)
- `pick`: one of a list, by chance
- `roleWords`: a dance's words with the chosen names for the roles
- `roleSet`, `ROLE_SETS`: the chosen names (Larks, Robins, Lark, Robin), and every pair there is
- `tokens`, `readTokens`: the theme's colours; reading them again when it changes
- `BUILD`, `buildText`: the build, and how it's written
