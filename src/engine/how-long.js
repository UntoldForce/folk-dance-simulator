  // Where a figure is usually danced from, when it can't start from long lines: a lead-in to dance first ('pair':
  // a swing with the same people, so they stand side by side; 'facing': a swing with the others, so the named pair
  // face each other across the set). Used by the move builder's preview and the tests.
  const SETUP = {
    ...byFigure(f => f.leadIn),
    californiaTwirl: 'pair', rollAway: 'pair', halfSashay: 'pair', courtesyTurn: 'pair', turnAsCouple: 'pair', butterflyWhirl: 'pair', gate: 'pair',
    chain: '(8) Neighbor swing', rightLeftThrough: '(8) Neighbor swing', hey: '(8) Neighbor swing', flutterwheel: '(8) Neighbor swing',
    starPromenade: '(8) Neighbor swing', giveAndTake: '(8) Neighbor swing', upHall: '(8) Down the hall in a line of four', petronella: '(4) Balance the ring',
    starThrough: 'facing',
    boxCirculate: '(8) Neighbor swing',
  };

  // Typical lengths in beats, for moves that always go the same distance: the ContraLab timing chart (contralab.org),
  // and Contrafusion for pull by (4 beats; 2 when done rapidly as a single change).
  const TYPICAL_BEATS = { ...byFigure(f => typeof f.beats !== 'object' && f.beats), outside: 6, centerWave: 4, swingThrough: 8, boxCirculate: 4, archDive: 4, crossTrails: 4, passOcean: 4, tradeWave: 6, spinTop: 8, scootBack: 6, circulate: 4, walkDodge: 4, contraCorners: 16, balanceRing: 4, balanceWave: 4, zigzag: 8,   // (a zig is 4 and a zag is 4)
    // (Give and take, 8: the lines go in and come back with it. Where the lines went forward in a move of their own before it, or the call is only "larks take partners", with no steps in, it's 4. So it is after balancing the ring: balance, then take them to your side, 8 for the two.)
    giveAndTake: k => (k.linesCome || k.afterRing || k.whom ? 4 : 8), shortLines: k => (k.fb ? 8 : 4), promenadeAcross: 8, promenadeAround: 8, turnAlone: 2, dixieTwirl: 4, castAcross: 8, heyThreeSide: 8, crossoverMirrorHey: 16, chevron: 8, openChain: 8, doubleFigureEight: k => (k.turns === 0.5 ? 8 : 16), longLines: k => (oneWay(k) ? 4 : 8), balance: 4, boxTheGnat: 4, swing: 4, pullBy: 4,
    swatTheFlea: 4, californiaTwirl: 4, starThrough: 4, rollAway: 4, halfSashay: 4,
    passThrough: 4, petronella: 4, courtesyTurn: 4, turnAsCouple: 4, chain: 8, rightLeftThrough: 8, flutterwheel: 8,
    forwardBack: 8, nextSquare: 8, ripSnort: k => (k.four ? 8 : 16), grandSquare: k => (k.turns === 0.5 ? 16 : 32), grandChain: k => (k.turns > 0.5 ? 10 : 8), leadOut: 4, peek: 8, roundCouple: 8, roundTwo: 16, oyster: 8, birdie: 16, basket: 8, splitRing: 12, face: 2,
    leadAway: k => (k.oneWay ? 4 : 8), leadThrough: 8, toBottom: 8,
    siding: 8, sharpSiding: 8, upDouble: 8, honour: 2, adjust: 2, holeInWall: 4 };
  const SOURCE = { made: 'whoever made the move', pullBy: 'Contrafusion', balanceRing: 'the simulator', balanceWave: 'the simulator', giveAndTake: 'the simulator', zigzag: 'the simulator' };
  const oneWay = k => /\bforward\b/i.test(k.text || '') !== /\bback\b|&\s*b\b/i.test(k.text || '') || /\bon the way back\b/i.test(k.text || '');   // long lines forward only, or back only
  // Moves that can go different distances (Ryan: "if the standard movement takes 8 beats to go one full revolution, then
  // a half revolution should take 4"): the beats for once round, or for the whole of it (a full hey), at a comfortable
  // walk. From the ContraLab chart, read with how far choreographers go in the time it gives: its 8 beats for an
  // allemande are for 1½ (170 of 173 in the library), for a circle or a star once. Going round one person without
  // joined hands is a little slower: about 6 beats a turn, so once fits its 8 easily and 1½ is brisk (Cary Ravitz).
  // Square through is by the hand. docs/FIGURES.md, "How long moves take", has the table.
  const PACE = { ...byFigure(f => f.beats.onceRound), circle: 8, star: 8, facingStar: 8, singleFile: 8, starPromenade: 8, coupleDosido: 8,
    dosido: 6, seesaw: 6, shoulderRound: 6, madRobin: 6, gate: 8, poussette: 12, promenadeAround: 32,
    hey: 16, heyThree: 8, figureEight: 16, dolphinHey: 16, grandRL: 16, orbit: 12, squareThrough: 2, circularHey: 2, coupleRound: 12 };
  // The beats a move needs for how far it goes (not rounded), or null if that isn't known.
  const beatsFor = k => {
    if (k.fig === 'made') return k.made ? k.made.beats : null;
    if (PACE[k.fig]) return k.turns > 0 ? PACE[k.fig] * k.turns : null;
    const u = TYPICAL_BEATS[k.fig]; return (typeof u === 'function' ? u(k) : u) || null;
  };
  // The beats it's usually given: what it needs, rounded up to even beats, or down to the end of an 8-beat phrase when
  // it's only a beat or so over (an allemande ¾ 4, once 6, 1½ 8; a do-si-do 1½ 8). Going once round one person has the
  // chart's 8, a beat or two to spare.
  const usualBeats = k => {
    const n = beatsFor(k); if (n == null || !PACE[k.fig]) return n;
    if (n === 6 && (PACE[k.fig] === 6 || PACE[k.fig] === 12)) return 8;   // (half a poussette or orbit too)
    return n > 8 && n % 8 <= 1.5 ? n - n % 8 : Math.max(2, Math.ceil(n / 2 - 1e-9) * 2);
  };

  // On a card that gives no count, what choreographers most often write: a circle or a star ¾, or an allemande once,
  // has a whole phrase (a circle ¾ has 8 in 141 of 200 library dances, 6 in 54), with time to settle into the next move.
  const beatsOnCard = k => (((k.fig === 'circle' || k.fig === 'star') && k.turns === 0.75) || (k.fig === 'allemande' && k.turns === 1) ? 8 : usualBeats(k));

