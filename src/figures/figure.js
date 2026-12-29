  // ---------- Figures ----------
  // A figure is the idea of a move ("allemande"); a move is one use of it in a dance ("neighbor allemande left 1½, 8 beats").
  // Each figure has a file in src/figures/, with everything about it. `figure(code, { … })` puts it on the list, and the tables
  // the rest of the simulator uses are made from that list, by the figure's code (the engine's tables) or by its name (the page's).
  // Figures without a file yet are still written straight into those tables. allemande.js is a good one to copy.
  //
  // The code is what a dance's moves and saved links call it: once people have used it, it never changes.
  //
  //   name        what people call it, and what the page finds it by
  //   about       what it is, for someone who's never danced it
  //
  // How it's danced
  //   group       'pair' or 'four': how many dance it together
  //   path        (dancers, move, around) => a path for each dancer, from u = 0 to 1 (docs/ADDING-A-MOVE.md, step 2)
  //   hands       (dancers, move, around) => who holds whose hand, from when to when (see engine/holding.js); or 'none'
  //   handsNamed  (move, lark) => the hands the words ask for, for the Checks
  //   handsUp     how high joined hands are held in 3D, in metres, if it isn't at the waist (1)
  //   handsCross  true: an arm across the body is part of it
  //   eyesOn      true: they look at each other
  //   onDiagonal  true: it can be danced "on the left diagonal"
  //   leadIn      what comes first when it can't start from long lines (see SETUP in engine/how-long.js)
  //   how         the hold and the footwork, in a sentence or two
  //
  // How long, and how hard
  //   beats       a number, if it always goes the same distance; { onceRound: n } if it depends how far; or (move) => a number
  //   difficulty  0 needs no telling, 0.5 a usual evening's dancers manage, 1 is for experts (docs/RATINGS.md)
  //
  // In the editor
  //   choices     { who, side, amount }: what can be chosen (who: 'anyPair', or a list), and `usual`, how it starts out
  //   editor      { cat, say, re, beats, ecd … }: its family, how it's written in a dance, how to know it again (app/editor/pool.js)
  //   picture     { words, draw: (g, tools, m) => …, side, mirror }, or `like`, the name of the figure drawn the same (docs/ICONS.md)
  //   lesson      { s, end, tip }: the steps for Learn (app/learn/lessons.js)
  //   pet         lines for the pet; or the code of a figure whose lines it borrows
  //
  // A version is nearly the same figure under another name: it says only what's different, and has the rest from the main one.
  //   versions    { 'Its name': { code, … } } (with no code of its own, it's danced as the main one, and only the page tells them apart)
  //
  // `node tests/figure-files.js` checks that nothing's missing or misspelled.
  const FIGURE_FILES = [];
  function figure(code, { versions = {}, ...main }) {
    FIGURE_FILES.push({ code, ...main });
    for (const [name, its] of Object.entries(versions)) FIGURE_FILES.push({ code, ...main, pet: Array.isArray(main.pet) ? code : main.pet, ...its, name, versionOf: code });
  }
  // One thing about every figure that has it, by the figure's code, or by its name.
  const factsBy = (list, key, get) => Object.fromEntries(list.map(f => [f[key], get(f)]).filter(([, v]) => v != null && v !== false));
  const byFigure = get => factsBy(FIGURE_FILES.filter(f => f.code !== f.versionOf), 'code', get);
  const byName = get => factsBy(FIGURE_FILES, 'name', get);
