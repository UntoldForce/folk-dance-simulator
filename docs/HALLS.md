# Dance halls

The 3D view dances in a real room. Ryan asked for "a series of famous dance halls"; these are the first three. Choose one in ☰ Menu ›
Dance floor, or travel to it on the dance map (the pin on the floor) and press **Dance here**. **Door**, one of the places to watch from, is there to look at the hall itself.

| Hall | Where | Size here | Built from |
|---|---|---|---|
| Old Spanish Ballroom | Glen Echo Park, Maryland (1933, Edward Schoeppe) | 20.7 × 33.5 m, 6.7 m high | The Historic American Buildings Survey's measured drawings and photos by Jack E. Boucher, [HABS MD-1080-B](https://www.loc.gov/pictures/item/md1467/), Library of Congress. No known restrictions on images made by the U.S. Government. |
| Guiding Star Grange | Greenfield, Massachusetts (1932) | 11.6 × 18.5 m, 3.9 m high | Photos on [guidingstargrange.org](https://guidingstargrange.org) and by the Friends of Greenfield Dance. The size is judged by eye from the photos. |
| Wightman School gymnasium | Squirrel Hill, Pittsburgh, Pennsylvania (1897, Ulysses J. L. Peoples; the gymnasium came with a later wing) | 20.9 × 18.4 m, 7.4 m high | Ryan's own photos from dances there, and those on the pages of [the building](https://carriagehouse.org/wightman-building/) and [Pittsburgh Contra Dance](https://pittsburghcontra.org). Measured from the photos (below). History: [Wikipedia](https://en.wikipedia.org/wiki/Wightman_School). |

![The Spanish Ballroom, from the door](pictures/hall-glen-echo.jpg)
![The Guiding Star Grange, from the door](pictures/hall-guiding-star.jpg)
![The Wightman School, from the door](pictures/hall-pittsburgh.jpg)

The rooms are drawn from scratch, in the dancers' flat, clean style: **inspired by the places, not copies of them**. No photo is in
the page or in this repository, and the Grange's photos belong to the people who took them, so please don't add them.

What was guessed, and would be good to hear about from people who dance there: the Grange's size, which of its long walls has which
doors and windows, and anything that has changed at Glen Echo since the photos were taken.

**How Pittsburgh was measured.** Its floor has a pickleball court painted in red, which is always 20 × 44 feet, so two of Ryan's photos could be
lined up with each other and measured by it. The dark lines turned out to be a volleyball court with the same middle, which agrees. The room
comes to about 4,100 square feet; [one listing](https://www.localgymsandfitness.com/US/Pittsburgh/117654851628263/Pittsburgh's-Swing-City) says 4,000. Its depth is the least sure:
it's counted from the ribs, taking the two ends to be alike. Ryan says there are two pairs of doors to a hallway across from the stage, very close together;
what they look like is a guess, and so is the height at the very top. The National Register's papers (86002717) aren't online yet.

## Dancing sideways (Pittsburgh)

In Pittsburgh the lines run **across** the hall. The band plays on its stage, beside the middle of the set, and the head of the set is on
the left as you look at the band. A hall says so with `sideways: true`, and `hallPlace` turns the *room* a quarter turn round the dancers.
The dance itself isn't touched. From there:

- **Hall** looks at the band across the set, so the head is on the left; **Caller** looks across the lines from the stage.
- The flat floor says "head of the hall" at the top, and the band is written at the side (`bandAtSide`).
- The step-by-step words say "up the hall, toward its head" where they'd say "toward the band" (`hallWords`).
- Squares and circles aren't turned: they have no lines, and couple 1 has its backs to the band as everywhere.

`hall.at(x, y)` goes from the room's own measurements to the dancers', and `hall.back` the other way. Use them, not `b.maxY`, for anything placed in a hall.

## How a hall works

- `HALLS` (page script, just before `make3D`) has one entry for each: a line about it, its size, the colour of its floor, the
  stage's height and how far it comes out, and `build`, which makes the room.
- **Measuring.** x goes across the room from its middle, y down it from the stage's wall (0) to the far end (−L), z up; all in metres.
  `k.on('E')` gives you a wall to put things on: `a` along it from its middle, z up from the floor, `out` from it into the room.
- **It grows.** A room is at least its true size, and longer or wider only when the dance needs it, so place things from `W` and `L`
  and repeat bays (see how both halls count their windows), never at a fixed place that could end up in a corner.
- **Open on your side.** Things are made in groups, one for each wall, the ceiling and the stage. Any wall between you and the dancers
  isn't drawn, nor the ceiling from above, like a doll's house. So put a thing in the group of the wall it stands against.
- **Light.** `k.lamp` (or `w.lamp`) puts a light somewhere. How it falls on the walls is worked out once, when the room is made, so
  more lamps don't slow the dancing. Things that shine themselves have a last number, `glow`, of about 1.
- **Curved ceilings**: `k.face` makes a face through any corners; `under` in `HALLS` says how high the ceiling is at x (see `vaultOf`). Things painted
  on the floor go in the group `lines`.
- The hall never changes the dance. The set stands near the stage, as at a real dance, and the band is on the hall's own stage.

## Adding one

1. Find photos from both ends and both sides, and a plan if there is one. Government surveys (HABS) are free to use; other people's
   photos are for looking at only. Write down where each fact came from.
2. Add a line to `HALLS` and a function like `grangeHall`. Then find the place in `PLACES` (`<script id="atlas">`; add it if it's new),
   take out its `wish` and write `hall: 'itsName'`, the same name as in `HALLS`. That's all the page needs: the hall joins the menu of
   dance halls, its star on the map turns gold, and its card gets a **Dance here** button.
3. Look at it from **Door**, turning all the way round, and from **Hall**, with one line of dancers and with four; then next to the photos.
4. Run `node tests/view3d-browser.js`: it tries every hall round contras, squares and circles, and fails if the room is too small,
   if anything stands where people dance, or if a wall is in the way.
   And `node tests/map-browser.js`, which fails if a hall is in one list and not the other.
5. Add it to the table above, with its sources, and take it off the list below.
6. Fill in its `NOTES` (just after `PLACES`): at least six dances, six facts and eight lines for the pet. The map's test checks. Say below where they came from.

## The dances and the stories: where they came from

Read in December 2026, for `NOTES`. Dance calendars change: read them again now and then, and change `NOTES_READ` when you do.

| Hall | Dances | Stories |
|---|---|---|
| Spanish Ballroom | [Glen Echo Park's social dances](https://glenechopark.org/social-dances), [Waltz Time](http://www.waltztimedances.org/), [Ballroom Time](https://ballroomtime.org/) | [The park's history](https://glenechopark.org/history), [SAH Archipedia](https://sah-archipedia.org/node/14419), [the Friday dance's history](https://mason.gmu.edu/~okelley/doc/fnd_intro.htm), [Wikipedia](https://en.wikipedia.org/wiki/Glen_Echo_Park_(Maryland)) |
| Guiding Star Grange | [Its calendar](https://guidingstargrange.org/calendar), [TopHill](https://stuartkenney.com/tophill/), [Friends of Greenfield Dance](http://www.friendsofgreenfielddance.org/events/) | [About the Grange](https://guidingstargrange.org/about) |
| Wightman School | [Pittsburgh Contra Dance](https://pittsburghcontra.org/), [PublicSource](https://www.publicsource.org/allegheny-county-senior-living-aging-activity-dance-bike-hike-pickleball/) (ballroom), [Salsa Pittsburgh](https://salsapittsburgh.com/), USA Dance Pittsburgh | [Carriage House](https://carriagehouse.org/wightman-building/), [Wikipedia](https://en.wikipedia.org/wiki/Wightman_School) |
| Commodore Barry Club | [Thursday Contra](https://thursdaycontra.com), [the Irish Center's groups](https://www.theirishcenter.com/organizations) | [Its history](https://www.theirishcenter.com/irish-center-history) |
| Princeton | [Princeton Country Dancers](https://www.princetoncountrydancers.org) | The same |
| Peterborough, Nelson | [Monadnock Folklore Society](https://www.monadnockfolk.org) | [Contra dance](https://en.wikipedia.org/wiki/Contra_dance) and [Nelson](https://en.wikipedia.org/wiki/Nelson,_New_Hampshire) on Wikipedia, New Hampshire Public Radio |
| Concord Scout House | [NEFFA](https://neffa.org/locations/concord-scout-house), [Monday Contras](https://mondaycontras.com/) | [Discover Concord](https://www.discoverconcordma.com/articles/650-where-community-meets-heritage-discover-concord-scout-house). How old the barn is, nobody agrees: about 1850 (NEFFA), about 1875 (the 2010 structure report) or the 1700s. So we don't say |
| Capital City Grange | [Its calendar](https://capitalcitygrange.org), through search results | |
| Folk School | [Its events](https://folkschool.org/events/) | [Wikipedia](https://en.wikipedia.org/wiki/John_C._Campbell_Folk_School) |
| Old Farmers' Ball | [Their site](https://oldfarmersball.com) | The same |
| New York | [CDNY](https://cdny.org) | [PFLAG](https://pflag.org/50years/) |
| Portland, Maine | [Maine Public's calendar](https://www.mainepublic.org/community-calendar/), Portland Swing Project | [Mechanics' Hall](https://mechanicshallmaine.org), Maine Home + Design |
| Toronto | [Toronto Contra Dance](https://sites.google.com/view/toronto-contra-dance) | The same |
| Ann Arbor | [AACTMAD](https://aactmad.org) | [Pittsfield Union Grange](https://pittsfieldgrange.org/) |
| Chicago | [The CDSS calendar](https://cdss.org/events/) | [Wikipedia](https://en.wikipedia.org/wiki/Irish_American_Heritage_Center) |
| Tapestry | [DanceMN](https://dancemn.org/submissions/tapestry-folkdance-center-dances-and-classes/) (a few years old: worth checking) | [Wikipedia](https://en.wikipedia.org/wiki/Tapestry_Folkdance_Center) |
| St. Louis | [Childgrove](https://www.childgrove.org) | The same |
| Nashville | [Nashville Country Dancers](https://www.nashvillecountrydancers.org) | The same |
| Atlanta | [Atlanta Contra Dance](https://www.contradance.org) | The same |
| Orlando, Austin, Phoenix | [The CDSS calendar](https://cdss.org/events/), their Meetup pages | [Austin Chronicle, 2007](https://www.austinchronicle.com/best-of-austin/year:2007/poll:critics/category:entertainment/austin-barn-dancers-best-way-to-dance-like-your-grandparents-did/) |
| Albuquerque | [FolkMADS](https://folkmads.org) | The same |
| Boulder | [CFOOTMAD](https://www.cfootmad.org), [colorado.dance](https://colorado.dance/venues/avalon-ballroom-boulder/) | The same |
| Berkeley | [BACDS](https://www.bacds.org) | The same |
| Portland, Oregon | [PCDC](https://portlandcountrydance.org) | [Norse Hall](https://www.norsehall.org/), Travel Portland |
| Vancouver | We found no contra calendar, and the card says so | [The Rogue Folk Club](https://roguefolk.bc.ca) |
| Fairbanks | [Contra Borealis](https://cdss.org/organizer/contra-borealis-dancers), [Explore Fairbanks](https://www.explorefairbanks.com) | [Pioneer Park](https://en.wikipedia.org/wiki/Pioneer_Park_(Fairbanks,_Alaska)) |

## Halls we'd like to build

Ryan would like at least ten more, on a branch of their own. The first seven are Ryan's list; the rest are suggestions. They're the open
stars on the dance map. How hard: **1** simple (plain walls, few details), **2** some work, **3** hard, or not enough known yet.

| Place | How hard | What it's like | What's missing |
|---|---|---|---|
| Commodore Barry Club, Philadelphia, Pennsylvania | 2 | The Irish Center's ballroom: one long room with a stage. [Its rental page](https://www.theirishcenter.com/facility-rental-catering) says it seats 340 at tables or 550 in rows | A dozen photos, its length and width |
| Suzanne Patterson Center (now the Center for Modern Aging), Princeton, New Jersey | 1 | [A plain, airy room](https://cdss.org/venue/suzanne-patterson-center) | Half a dozen photos, its size |
| Flurry Festival, Saratoga Springs, New York | 2 | [A conference center's](https://www.flurryfestival.org/about/) big square hall. Easy to build; what makes it the Flurry is the people | A way to draw a crowd (below) |
| Beantown Stomp, Cambridge, Massachusetts | 2 | [A Masonic hall of 1910](https://americanrepertorytheater.org/venue/cambridge-masonic-temple/) with a raised stage | Photos of the trim, its size |
| NEFFA, Marlborough, Massachusetts | 2 | [A hotel's](https://neffa.org/) exhibition hall | The crowd again, and which room |
| Sugar Hill Dance Weekend, Lake Monroe, Indiana | 3 | [A scout camp by a lake](https://cdss.org/event/sugar-hill-dance-weekend). (Taken to be the Sugar Hill Ryan meant: check first) | Nearly everything: we found no plans and few pictures |
| Peterborough Town House, New Hampshire | 2 | A brick town house of 1918; the dancing is upstairs, between tall windows with fanlights. The best described: [the National Register's papers](https://npgallery.nps.gov/AssetDetail/NRIS/96000194) go window by window | Photos of the inside, its size |
| Nelson Town Hall, New Hampshire | 1 | [Small, white and simple](https://cdss.org/venue/nelson-nh-town-hall-2), and dear to many dancers | Half a dozen photos, its size |
| Concord Scout House, Massachusetts | 2 | [An old barn](https://neffa.org/locations/concord-scout-house) with its beams showing | How the beams join |
| Capital City Grange, Vermont | 1 | A close cousin of the Guiding Star Grange: many of the same pieces | A few photos |
| John C. Campbell Folk School, North Carolina | 2 | A long timber room with a stage | Its size |
| Pinewoods Camp, Massachusetts | 3 | Pavilions among pines, with no walls. The first outdoor one, so trees have to be built | Which pavilion, photos all round |

**A good order.** Princeton, Nelson and Capital City first (simple, and between them they give the plain walls, tall windows and grange
pieces the others reuse), then Commodore Barry, Peterborough and Beantown Stomp. The Flurry and NEFFA go together, once there's a crowd.

**A crowd** would be the one new thing the engine room needs: other sets dancing the same dance further down the hall. Every dancer costs
drawing time, so distant ones would have to be much simpler shapes.

**The most useful thing anybody can send** is their own photos: one from each end, one along each side, one of the stage and one of the
ceiling, with the room's length and width, even if only counted in steps.
