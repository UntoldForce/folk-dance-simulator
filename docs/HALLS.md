# Dance halls

The 3D view dances in a real room. Ryan asked for "a series of famous dance halls"; these are the first ones. Choose one in ☰ Menu ›
Dance floor, or travel to it on the dance map (the pin on the floor) and press **Dance here**. **Door**, one of the places to watch from, is there to look at the hall itself.

| Hall | Where | Size here | Built from |
|---|---|---|---|
| Old Spanish Ballroom | Glen Echo Park, Maryland (1933, Edward Schoeppe) | 20.7 × 33.5 m, 6.7 m high | The Historic American Buildings Survey's measured drawings and photos by Jack E. Boucher, [HABS MD-1080-B](https://www.loc.gov/pictures/item/md1467/), Library of Congress. No known restrictions on images made by the U.S. Government. |
| Guiding Star Grange | Greenfield, Massachusetts (1932) | 11.6 × 18.5 m, 3.9 m high | Photos on [guidingstargrange.org](https://guidingstargrange.org) and by the Friends of Greenfield Dance. The size is judged by eye from the photos. |
| Wightman School gymnasium | Squirrel Hill, Pittsburgh, Pennsylvania (1897, Ulysses J. L. Peoples; the gymnasium came with a later wing) | 20.9 × 18.4 m, 7.4 m high | Ryan's own photos from dances there, and those on the pages of [the building](https://carriagehouse.org/wightman-building/) and [Pittsburgh Contra Dance](https://pittsburghcontra.org). Measured from the photos (below). History: [Wikipedia](https://en.wikipedia.org/wiki/Wightman_School). |
| Avonworth Pavilion | Avonworth Community Park, north of Pittsburgh, Pennsylvania (it was already there, and needing repair, in [1968](https://www.avonworthcommunitypark.org/copy-of-park-history)) | 13.4 × 20.1 m, and a bay on the front; 7.8 m to the ridge | Ryan's own photos from a summer and a fall dance. Measured from the photos (below). Also looked at: a [front view](https://thevendry.com/venue/192851/avonworth-community-park-pittsburgh-pa/space/87108) and Ralf Brown's [pictures of dances there](https://ralf.zenfolio.com/dance/avonworth_pavilion), 2015 to 2019, when it was painted blue. |

![The Spanish Ballroom, from the door](pictures/hall-glen-echo.jpg)
![The Guiding Star Grange, from the door](pictures/hall-guiding-star.jpg)
![The Wightman School, from the door](pictures/hall-pittsburgh.jpg)
![The Avonworth Pavilion, from its far end](pictures/hall-avonworth.jpg)

The rooms are drawn from scratch, in the dancers' flat, clean style: **inspired by the places, not copies of them**. No photo is in
the page or in this repository, and the Grange's photos belong to the people who took them, so please don't add them.

What was guessed, and would be good to hear about from people who dance there: the Grange's size, which of its long walls has which
doors and windows, and anything that has changed at Glen Echo since the photos were taken.

**How Pittsburgh was measured.** Its floor has a pickleball court painted in red, which is always 20 × 44 feet, so two of Ryan's photos could be
lined up with each other and measured by it. The dark lines turned out to be a volleyball court with the same middle, which agrees. The room
comes to about 4,100 square feet; [one listing](https://www.localgymsandfitness.com/US/Pittsburgh/117654851628263/Pittsburgh's-Swing-City) says 4,000. Its depth is the least sure:
it's counted from the ribs, taking the two ends to be alike. Ryan says there are two pairs of doors to a hallway across from the stage, very close together;
what they look like is a guess, and so is the height at the very top. The National Register's papers (86002717) aren't online yet.

**How the pavilion was measured.** Its posts stand on a grid, so where they fall in a photo says where the camera was. Four of Ryan's photos from inside
agree to within a few dots of each other on one plan: six square bays by four, with two posts under the ridge. A photo of the front and one of Ryan's from the lawn
agree on the rest: the bay, the roof's height, the arch. How big a bay is comes from what's standing in it (a folding table 29 inches high, a rail taken to be 42,
grown-ups): 3.35 m, or 11 feet, give or take 7%. So the building is about 44 × 66 feet, or 2,900 square feet without
the bay. [One listing](https://discover.events.com/us/pennsylvania/pittsburgh/e/leisure/5th-annual-outdoor-summer-dance-party-498-camp-horne-pittsburgh-pennsylvania-15237-247586913) gives the dance floor 2,400, and calls it mahogany,
so the real one may be a little smaller than this.

- **From photos, and sure:** the plan, the posts and braces, the roof and its little arched windows, the open bay by the band's corner, the gate beside it, the ramp, the front bay
  with its lattice, the arch, the lamps. **The band's corner** is Ryan's word: the far left one, seen from the lawn. So is the end
  wall behind the band, closed the whole way across, as far as Ryan recalls.
- **Worked out:** that the lines run lengthwise, beside the posts on the hill's side, as in the summer photos.
- **Guessed:** how the iron rods cross; how steep the hill is, and which tree is where; how far the deck is below the floor (about 1.1 m) and its steps; the end wall away from the band, taken to have no opening.

## Outdoors (Avonworth)

The pavilion is the first hall with no walls to speak of. What's different:

- `sky` in `HALLS` is what's behind everything. The rest is built: trees, the hill and the lodge go in the group of the wall they're beyond, so they're out of the way
  when that side is open to you; the ground goes in `lines`, which is always drawn. Daylight doesn't come from lamps: things outside are made with `lit`, which shades them by the sun.
- `beside: 0.25` puts the lines up one side, a quarter of the room's width from the middle, because of the posts. A wider set makes the whole building wider, posts and all.
  `bandAt` moves the band along from the middle of the lines, toward its corner.
- `gloss` is how little the floor shines (0.8 is usual). A hall with a `gloss` of its own has true reflections of the room in its floor. The other halls ask for them too, but don't
  get them: the floor's own depth, left behind when its shape is marked out, hides everything below it. Clearing that depth for every hall would turn them on.
- `under` is given y as well as x, for a roof that slopes four ways.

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
| Avonworth Pavilion | [Avonworth Dances 2026](https://pittsburghcontra.org/avonworth-dances-2025/) (contra, waltz, Cajun, West Coast swing), QBurgh's calendar for [June](https://qburgh.com/?p=10019295) and [September](https://qburgh.com/?p=10019298) 2025 (412Step), [the summer party of 2018](https://discover.events.com/us/pennsylvania/pittsburgh/e/leisure/5th-annual-outdoor-summer-dance-party-498-camp-horne-pittsburgh-pennsylvania-15237-247586913) | [The park's history](https://www.avonworthcommunitypark.org/park-history), [the Heinz History Center](https://www.heinzhistorycenter.org/blog/food-fitness-camp-horne-perfect-summer-retreat). When the pavilion was built, neither says. The land was bought in 1907 (the park) and the camp opened in 1910 (the History Center) |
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
| Pinewoods Camp, Massachusetts | 3 | Pavilions among pines, with no walls. Avonworth shows how trees and sky are made | Which pavilion, photos all round |

**A good order.** Princeton, Nelson and Capital City first (simple, and between them they give the plain walls, tall windows and grange
pieces the others reuse), then Commodore Barry, Peterborough and Beantown Stomp. The Flurry and NEFFA go together, once there's a crowd.

**A crowd** would be the one new thing the engine room needs: other sets dancing the same dance further down the hall. Every dancer costs
drawing time, so distant ones would have to be much simpler shapes.

**The most useful thing anybody can send** is their own photos: one from each end, one along each side, one of the stage and one of the
ceiling, with the room's length and width, even if only counted in steps.
