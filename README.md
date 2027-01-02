# Folk Dance Simulator

**Welcome! See a dance before you dance it.**

### [▶ Open the simulator](https://untoldforce.github.io/folk-dance-simulator/)

It's free, it runs in your web browser on a computer or a phone, and there's nothing to install and no account to make. Once you've opened it, it works in a hall with no signal, too.

![A contra dance seen from above, with the moves laid out below the dance floor](docs/pictures/watch.png)

The Folk Dance Simulator shows folk dances in a 3D hall or from above: contra dances first of all, and English country dances, squares, circle mixers and Sicilian circles too. Type in a dance, or choose one, and a hall full of dancers dances it, beat by beat.

![The same dance in 3D, with a band on the stage](docs/pictures/3d.png)

## Who it's for

- **Dancers**: see how a dance goes, slow it down, and follow one couple all the way along the line.
- **Callers**: read a dance off a caller's card that says what to call next, keep your own card box, and see how hard, how smooth and how quick a dance is.
- **Choreographers**: build a dance move by move and find out whether it works before you try it on real people.
- **Anyone curious** about what goes on in that hall with the fiddle music coming out of it.

## What you can do

- **Watch** any dance, with old dance tunes to go with it, played by the band you choose: a contra band, an Irish session, brass, jazz and more.
- **Make your own music** for it: start from old tunes played by some twenty bands, each of them on the stage with its own instruments, layer fiddles, horns, strings and drums, or write just the tune and let a band join in. Share it by link, save it to play at a dance, or print the sheet music.
- **See it in 3D**, danced by people: from the hall, from the caller's place, or through a dancer's own eyes. Dance in a famous hall: the Spanish Ballroom at Glen Echo Park, the Guiding Star Grange, Pacific Lodge in Amherst, the Wightman School in Pittsburgh, the Gild Hall in Arden, the open-air Avonworth Pavilion, the deck of a tall ship at sea, the Irish Center in Philadelphia, the Suzanne Patterson Building in Princeton, the Cambridge Masonic Hall near Boston, the Town House in Peterborough, New Hampshire, the Town Hall in Nelson, the Scout House in Concord, the Capital City Grange in Vermont, the Folk School’s Community Room in Brasstown, the old wooden gym near Asheville, the gym under the Church of the Village in New York, Camp Friendship in Brooklyn, the open pavilion at Pinewoods Camp, Mechanics’ Hall in Portland, Maine, the Flurry Festival’s big hall in Saratoga Springs, the Erin Ballroom in Chicago, Tapestry Folkdance Center in Minneapolis, the Odd Fellows Hall in Santa Fe, the Irish Cultural Center in Phoenix, the Avalon Ballroom in Boulder, the Carrillo Ballroom in Santa Barbara, Norse Hall in Portland, Oregon, the Laurel Theater in Knoxville, or Kennedy Hall in London. In Amherst and Pittsburgh the lines run sideways ([about the halls](docs/HALLS.md)).
- **Dance under the lights**: at the Avonworth Pavilion, press Night, and strings of small lights shine in the polished floor. At Pinewoods it's bare bulbs, with the dark woods all round. A faster computer draws more of it.
- **Find a dance on the map**: dances and halls across North America, and in Europe, Australia and New Zealand, and a pet that drives, flies or cycles there to see them.
- **Waltz**: Waltz Break! is a rhythm game. Step on the beat and waltz round the hall with your partner, from Easy to Expert, to old tunes or ones you write yourself.
- **Learn** any move, from either role, slowly and step by step.
- **Make your own moves**, or change how any move is danced: bend each dancer's path on the floor, say when they get where, and place their hands and feet, seen from above or in 3D.
- **Edit**: drag moves into place, change their beats, or type the dance in as you'd write it on a card.
- **Call**: the dance as an index card, with each call lit up in time to give it.
- **Check** it: do the beats add up, does everyone meet new neighbors, does anyone bump, get lost, or need three hands?
- **Share** a dance with a link, or hold up its square code for a room full of phones. The whole dance is packed into the link itself; nothing is stored on a website.

<img src="docs/pictures/waltz-break.svg" alt="Waltz Break! in chrome and neon letters, over a striped sunset and a glowing grid" width="420">

<img src="docs/pictures/phone.png" alt="The caller's card on a phone" width="260">

![The move editor: a hey for four in 3D, with one dancer's path on the floor to bend](docs/pictures/move-editor.png)

## Whose dances are these?

Dances belong to the people who wrote them. The simulator comes with only a few, and it isn't a collection. To find dances, visit the people who look after them so well: [The Caller's Box](https://www.ibiblio.org/contradance/thecallersbox/) and [ContraDB](https://contradb.com/). When you share a dance, keep the choreographer's name on it.

## Tell us what looks wrong

Dancers know best. If a move doesn't go the way you'd dance it, or you have an idea, choose **☰ Menu › Send feedback** in the simulator, or [write to us here](https://github.com/UntoldForce/folk-dance-simulator/issues/new/choose). It isn't perfect: [here is what it can't do yet](docs/NOT-YET.md).

## Thanks

Made by Ryan Gingo, with Nicole Brittany testing it, and built on the generosity of callers, choreographers and dancers who share what they know. They're thanked by name under **☰ Menu › References and thanks**.

New to contra dancing? Find a dance near you and go. Everyone was a beginner once, and you don't need a partner.

---

<details>
<summary>For programmers</summary>

The simulator is one page, [`index.html`](index.html), and the [`parts/`](parts) it fetches when they're used: plain JavaScript and a canvas, no libraries. Both are put together from the files in [`src/`](src): change those, then run `node tools/build.js`. For a copy in one file that runs anywhere, run `node tools/build.js --whole my-copy.html`.

- **[Start here](docs/README.md)**: every document, and a map of the code. To help out: [working together](docs/CONTRIBUTING.md), [adding a move](docs/ADDING-A-MOVE.md), [pictures of moves](docs/ICONS.md) and the [style guide](docs/STYLE-GUIDE.md).
- [`docs/DESIGN.md`](docs/DESIGN.md) says how it works and why; [`docs/FIGURES.md`](docs/FIGURES.md) says how each move is danced.
- Tests, which also run by themselves on every pull request:

  ```
  node tests/run.js               # the dances work
  node tests/figures.js           # every move on its own
  node tests/collisions.js        # nobody walks into anyone
  node tests/editor-browser.js    # the page, in a real browser (needs Playwright)
  ```

[MIT license](LICENSE).

</details>
