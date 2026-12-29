  // ---------- Figures ----------
  // A figure is the idea of a move ("allemande"); a move is one use of it in a dance ("neighbor allemande left 1½, 8 beats").
  // Each figure has a file in src/figures/, with everything about it. `figure(code, { … })` puts it on the list, and the tables
  // the rest of the simulator uses are made from that list, by the figure's code (the engine's tables) or by its name (the page's).
  // allemande.js is a good one to copy, and docs/ADDING-A-MOVE.md goes through it a step at a time.
  //
  // The code is what a dance's moves and saved links call it: once people have used it, it never changes.
  //
  //   name        what people call it, and what the page finds it by
  //   about       what it is, for someone who's never danced it
  //
  // How it's danced (`dancers`: where each one is; `move`: what the line of the dance says; `around`: the set, and everyone's sizes)
  //   group       'pair' or 'four': how many dance it together
  //   anyNumber   true: a 'four' that any number can dance (a circle, long lines)
  //   keepsFacing true: they start it facing whichever way they already are
  //   square      true: only a square dances it; `everyone`: with all eight in it, whichever couple is named
  //   visit       true: one couple goes out to another
  //   whole       true: always everybody in the set, however many
  //   path        (dancers, move, around) => a path for each dancer, from u = 0 to 1 (docs/ADDING-A-MOVE.md, step 2)
  //   hands       (dancers, move, around) => who holds whose hand, from when to when (see engine/holding.js); or 'none',
  //               if the Checks should say so when somebody is still holding one; or left out, if it could be either
  //   handsNamed  (move, lark) => the hands the words ask for, for the Checks
  //   handsUp     how high joined hands are held in 3D, in metres, if it isn't at the waist (1); or 'overhead', if somebody goes under them
  //   handsCross  true: an arm across the body is part of it
  //   eyesOn      true: they look at each other
  //   onDiagonal  true: it can be danced "on the left diagonal"
  //   leadIn      what comes first when it can't start from long lines (see SETUP in engine/how-long.js)
  //   how         the hold and the footwork, in a sentence or two, for Step by step
  //
  // How long, and how hard
  //   beats       a number, if it always goes the same distance; { onceRound: n } if it depends how far; or (move) => a number;
  //               or left out, if nobody has said: then `editor` has to say what to start with
  //   beatsFrom   where that number comes from, if it isn't the ContraLab chart (the Checks name it)
  //   difficulty  0 needs no telling, 0.5 a usual evening's dancers manage, 1 is for experts (docs/RATINGS.md)
  //   gathers     how well it brings lost dancers back in, from 0 to 1, if it does (hands joined, somebody to steer you)
  //
  // In the editor (a figure the page never offers, such as `face`, has none of these)
  //   choices     { who, side, amount, … }: what can be chosen (who: 'anyPair', or a list; hold: a list, the first of them if the dance
  //               doesn't say (HOLDINGS in app/move-list/list.js); `direction` and `ricochet` have one user each)
  //   usual       { who, side, amount, … }: how it starts out
  //   editor      { family, say, recognize, english, square, beats, setup }: its family (1 to 9), how it's written in a dance, how to
  //               know that wording again, true if it's English, the kind of square it's shown in, its beats only if the editor starts
  //               it with different ones from `beats`, and what comes first in its little preview, if that isn't `leadIn`.
  //               `say` is the words, with {who}, {side} and {amount} filled in, or (m, tools) => the words (`SAY_TOOLS` in
  //               app/move-list/list.js)
  //   picture     { words, draw: (g, tools, m) => …, side, mirror }, or `like`, the name of the figure drawn the same (docs/ICONS.md)
  //   lesson      { steps, end, tip }: the steps for Learn (app/learn/lessons.js)
  //   pet         lines for the pet; or the code of a figure whose lines it borrows
  //
  // A version is nearly the same figure under another name: it says only what's different, and has the rest from the main one
  // (null: the main one has this, and it doesn't).
  //   versions    { 'Its name': { code, … } } (with no code of its own, it's danced as the main one, and only the page tells them apart)
  //
  // `node tests/figure-files.js` checks that nothing's missing or misspelled.
  const FIGURE_FILES = [];
  function figure(code, { versions = {}, ...main }) {
    FIGURE_FILES.push({ code, ...main });
    for (const [name, its] of Object.entries(versions)) FIGURE_FILES.push({ code, ...main, pet: Array.isArray(main.pet) ? code : main.pet, ...its, name, versionOf: code });
  }
  // One thing about every figure that has it, by the figure's code (`byFigure`) or by its name (`byName`); and the codes of the figures
  // that something is true of (`figuresThat`).
  const factsBy = (list, key, get) => Object.fromEntries(list.map(f => [f[key], get(f)]).filter(([, v]) => v != null && v !== false));
  const byFigure = get => factsBy(FIGURE_FILES.filter(f => f.code !== f.versionOf), 'code', get);
  const byName = get => factsBy(FIGURE_FILES, 'name', get);
  const figuresThat = is => new Set(Object.keys(byFigure(is)));
