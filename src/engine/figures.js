  // The figures as the rest of the engine asks for them, by code: how many dance it, and `plan`, which gives a path for each dancer.
  // Everything here comes from the figures' own files (src/figures/).
  const FIGURES = byFigure(f => ({ group: f.group, any: f.anyNumber, keepsFacing: f.keepsFacing, square: f.square, everyone: f.everyone, visit: f.visit, whole: f.whole, plan: f.path }));

