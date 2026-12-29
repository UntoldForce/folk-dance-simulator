  // Where a figure is usually danced from, when it can't start from long lines: a lead-in to dance first ('pair':
  // a swing with the same people, so they stand side by side; 'facing': a swing with the others, so the named pair
  // face each other across the set). Used by the move builder's preview and the tests.
  const SETUP = {
    ...byFigure(f => f.leadIn),
  };

  // Typical lengths in beats, for moves that always go the same distance: the ContraLab timing chart (contralab.org),
  // and Contrafusion for pull by (4 beats; 2 when done rapidly as a single change).
  const TYPICAL_BEATS = { ...byFigure(f => typeof f.beats !== 'object' && f.beats),
    castAcross: 8, heyThreeSide: 8, crossoverMirrorHey: 16, chevron: 8, openChain: 8, doubleFigureEight: k => (k.turns === 0.5 ? 8 : 16),
    forwardBack: 8, nextSquare: 8, ripSnort: k => (k.four ? 8 : 16), grandSquare: k => (k.turns === 0.5 ? 16 : 32), grandChain: k => (k.turns > 0.5 ? 10 : 8), leadOut: 4, peek: 8, roundCouple: 8, roundTwo: 16, oyster: 8, birdie: 16, splitRing: 12, face: 2,
    leadAway: k => (k.oneWay ? 4 : 8), leadThrough: 8, toBottom: 8,
    siding: 8, sharpSiding: 8, upDouble: 8, honour: 2, holeInWall: 4 };
  const SOURCE = { ...byFigure(f => f.beatsFrom), made: 'whoever made the move' };
  const oneWay = k => /\bforward\b/i.test(k.text || '') !== /\bback\b|&\s*b\b/i.test(k.text || '') || /\bon the way back\b/i.test(k.text || '');   // long lines forward only, or back only
  // Moves that can go different distances (Ryan: "if the standard movement takes 8 beats to go one full revolution, then
  // a half revolution should take 4"): the beats for once round, or for the whole of it (a full hey), at a comfortable
  // walk. From the ContraLab chart, read with how far choreographers go in the time it gives: its 8 beats for an
  // allemande are for 1½ (170 of 173 in the library), for a circle or a star once. Going round one person without
  // joined hands is a little slower: about 6 beats a turn, so once fits its 8 easily and 1½ is brisk (Cary Ravitz).
  // Square through is by the hand. docs/FIGURES.md, "How long moves take", has the table.
  const PACE = { ...byFigure(f => f.beats && f.beats.onceRound), dolphinHey: 16, grandRL: 16, circularHey: 2, coupleRound: 12 };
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

