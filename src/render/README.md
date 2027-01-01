# Drawing

A scene goes in, a picture comes out. A renderer is told everything, and looks nothing up.

## What's in it

| File | |
|---|---|
| `2d/` | From above, on a plain canvas |
| `3d/` | In 3D, with WebGL: `renderer.js` draws, `shaders.js` is for the graphics card, `graphics.js` is how fine it is, `lowest.js` is the plain picture for the slowest computers, `crowd.js` draws hundreds of dancers at once |
| `lettering.js` | The words over both |

## What others may use

Anything else in here is the folder's own business. (`node tests/front-doors.js` checks.)

- `Renderer2D`, `Renderer3D`: the two renderers: `draw(scene)`
- `GFX`: how fine the 3D picture is
- `folkGL`: drawing the dancers people make
