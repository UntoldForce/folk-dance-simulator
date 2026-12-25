# Style guide

How the simulator looks and talks, so that new parts fit in. The pictures of moves have [their own page](ICONS.md).

## What we're after

It's for dancers and callers, not for programmers, often on a phone, in a dim hall, with music on. So:

1. **You can tell what it is at a glance.** If it needs explaining, make it simpler.
2. **The dance comes first.** The floor and the moves get the room. Buttons and settings stay out of the way.
3. **Words back up pictures.** Never a picture on its own for something people say aloud.
4. **Same thing, same look.** One size, one line weight, one place.
5. **Nothing shouts.** Bright color is for dancers, and for problems.

## Words

- **Plain and short.** "Two dancers bump", not "collision detected".
- **Say what to do**, not only what's wrong.
- **Larks and robins** by default. People can choose other names, so on the page always pass a move's words through `roleWords`.
- **"Shoulder round"**, never the old name.
- **They**, for a dancer.
- Buttons are verbs: *Add*, *Save*, *Open from my card box…* (with "…" when another window opens).
- No exclamation marks outside the pet and the tour.
- **Spelling on the page:** "colour", "neighbor", "center". It's a mixture, but it's the same mixture everywhere. Keep to it.
- **Text from a shared link or a photo is a stranger's.** Show it only with `textContent`, or escaped. Never as HTML.

## Color

Never write a color into a rule or a drawing. Use the names, and every theme works:

| Name | For |
|---|---|
| `--bg`, `--panel`, `--floor` | The page, the cards on it, the dance floor |
| `--ink`, `--muted` | Words; quieter words |
| `--rule` | Thin lines and edges |
| `--accent`, `--accent-ink` | The one thing to press, and the words on it |
| `--lark`, `--robin` | **The two roles, and nothing else** |
| `--ok`, `--warn`, `--bad` | Fine; worth a look; a problem |
| `--c1` to `--c9`, and `--cat` | The nine families of moves; the family of the move you're in |

- **Color is never the only clue.** Larks are square and robins round. Checks have words as well as lights.
- **Contrast**, in every theme: words 4.5 to 1 (main text 7), shapes 3 to 1. The browser test checks this.
- A new theme needs a full set, in **plain six-digit colors** (`#1a2b3c`): the floor is painted from them. Add it to `LOOKS`, and to
  `SKIES` if something moves behind it.
- Dark is the usual theme. Look at **Dark, Light and High contrast** when you change something.

## Type

| Name | For |
|---|---|
| `--font-display` | Headings, the names of parts |
| `--font-body` | Everything else |
| `--font-mono` | Counts of beats, the ruler, the dance as text |

Fonts come from the internet and may not arrive, so it has to work without them. **Don't squeeze or stretch letters to make them fit.** Shorten
the words or make them smaller.

## Shape and room

- Corners: 6 to 9 for small things, 11 to 13 for cards. Fully round for the pill buttons.
- One thin line round a card. No shadows, except on things that float.
- **Things to tap are at least 40 high** on a phone.
- **Buttons over the floor** live in a bar (`.fbar`), never loose: a pill with a thin line and a soft shadow, the chosen one filled in.
- Check at **360, 390, 820 and 1280** wide. Nothing should scroll sideways.
- A thing's size should follow the **room it has**, not the size of the screen: the same rows are 340 wide on a phone, 700 beside the editor
  and 1100 in Watch. `fitRows` is the example.

## Moving things

- Only dancers move on their own. Everything else moves because someone did something.
- **Respect "reduce motion"**: check `calm.matches`.
- Quick: up to about a fifth of a second.

## Settings

- The usual choice should be right for most people, without looking in Settings.
- One checkbox does one thing, and says what you get when it's **on**.
- Remember it on the device: add the setting's `id` to the list that begins `for (const id of ['lines', 'sets', …`.
- It's a row (`.opt`) in the ☰ Menu: its name in bold, a few words under it if the name isn't enough, and the control on the right. A checkbox looks like a switch by itself.
- Put it with its kind: **Look** (colors and backgrounds), **Dance floor** (what's on it), **Dancers** (who they are and how they dance), **Music**, **Study** (help for learning), **Fun**, **This page** (windows, saving, tools).

## Icons

- Buttons use one set of line icons, `UI_ICONS`: 20 × 20, one line weight, round ends, no fill. Add yours there and put it on with `data-ic="name"`.
- No emoji on buttons: they look different on every device, and never like each other. (Moves have [pictures of their own](ICONS.md).)

## Everyone

- Everything works from the keyboard, and shows where you are.
- A button that's only a picture has an `aria-label`. A picture that only repeats its words has `aria-hidden="true"`.
- Test on a real phone when you can. A small window isn't a phone.
