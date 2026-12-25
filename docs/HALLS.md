# Dance halls

The 3D view dances in a real room. Ryan asked for "a series of famous dance halls"; these are the first two. Choose one in ☰ Menu ›
Dance floor, or with the house button on the floor. **Door**, one of the places to watch from, is there to look at the hall itself.

| Hall | Where | Size here | Built from |
|---|---|---|---|
| Old Spanish Ballroom | Glen Echo Park, Maryland (1933, Edward Schoeppe) | 20.7 × 33.5 m, 6.7 m high | The Historic American Buildings Survey's measured drawings and photos by Jack E. Boucher, [HABS MD-1080-B](https://www.loc.gov/pictures/item/md1467/), Library of Congress. No known restrictions on images made by the U.S. Government. |
| Guiding Star Grange | Greenfield, Massachusetts (1932) | 11.6 × 18.5 m, 3.9 m high | Photos on [guidingstargrange.org](https://guidingstargrange.org) and by the Friends of Greenfield Dance. The size is judged by eye from the photos. |

![The Spanish Ballroom, from the door](pictures/hall-glen-echo.jpg)
![The Guiding Star Grange, from the door](pictures/hall-guiding-star.jpg)

The rooms are drawn from scratch, in the dancers' flat, clean style: **inspired by the places, not copies of them**. No photo is in
the page or in this repository, and the Grange's photos belong to the people who took them, so please don't add them.

What was guessed, and would be good to hear about from people who dance there: the Grange's size, which of its long walls has which
doors and windows, and anything that has changed at Glen Echo since the photos were taken.

## How a hall works

- `HALLS` (page script, just before `make3D`) has one entry for each: its name, a line about it, its size, the colour of its floor, the
  stage's height and how far it comes out, and `build`, which makes the room.
- **Measuring.** x goes across the room from its middle, y down it from the stage's wall (0) to the far end (−L), z up; all in metres.
  `k.on('E')` gives you a wall to put things on: `a` along it from its middle, z up from the floor, `out` from it into the room.
- **It grows.** A room is at least its true size, and longer or wider only when the dance needs it, so place things from `W` and `L`
  and repeat bays (see how both halls count their windows), never at a fixed place that could end up in a corner.
- **Open on your side.** Things are made in groups, one for each wall, the ceiling and the stage. Any wall between you and the dancers
  isn't drawn, nor the ceiling from above, like a doll's house. So put a thing in the group of the wall it stands against.
- **Light.** `k.lamp` (or `w.lamp`) puts a light somewhere. How it falls on the walls is worked out once, when the room is made, so
  more lamps don't slow the dancing. Things that shine themselves have a last number, `glow`, of about 1.
- The hall never changes the dance. The set stands near the stage, as at a real dance, and the band is on the hall's own stage.

## Adding one

1. Find photos from both ends and both sides, and a plan if there is one. Government surveys (HABS) are free to use; other people's
   photos are for looking at only. Write down where each fact came from.
2. Add a line to `HALLS` and a function like `grangeHall`, and an `<option>` with the same name to `#hall` in the page.
3. Look at it from **Door**, turning all the way round, and from **Hall**, with one line of dancers and with four; then next to the photos.
4. Run `node tests/view3d-browser.js`: it tries every hall round contras, squares and circles, and fails if the room is too small,
   if anything stands where people dance, or if a wall is in the way.
5. Add it to the table above, with its sources.
