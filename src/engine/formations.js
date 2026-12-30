  // ---------- Formations ----------
  // kind 'longways' (duple minor, partners across the set): `ones`/`twos` give the side each couple's lark
  //   stands on (+1 = the +x side, the caller's left looking down the hall); `twosAt` puts the twos one place
  //   below (-1) or above (+1) the ones.
  // kind 'becket': partners side by side on one side, couples facing across; `becket` is the ones' side.
  // kind 'triple': hands-six (ones, then two couples below); `ones`/`twos` are the larks' sides for the
  //   active couple and the others.
  // kind 'f4f' (four facing four): lines of four across the hall; ones' lines face down, twos' lines face up.
  // kind 'sicilian': couples facing couples around a circle; ones face counter-clockwise, twos clockwise.
  // kind 'set': a longways set of a fixed number of couples (`couples`); `crossed(k)` says if couple k starts improper.
  // kind 'tempest': each minor set is a line of four (two ones couples) facing down between two twos couples on the
  //   sides facing across; each ones couple dances with the side couple nearest it.
  // kind 'longways' with `grid`: several contra lines side by side; couples may travel from one line to the next.
  // kind 'square': four couples facing the center, numbered counter-clockwise from couple 1 (backs to the band).
  //   `grid` packs squares edge to edge so couples can travel from one square to the next.
  const SICILIAN_MIN = 6;   // the fewest hands-fours in a Sicilian circle: 12 couples
  const FORMATIONS = {
    improper: { kind: 'longways', name: 'Duple Minor - Improper', ones: 1, twos: -1, twosAt: -1 },
    proper: { kind: 'longways', name: 'Duple Minor - Proper', ones: -1, twos: -1, twosAt: -1 },
    indecent: { kind: 'longways', name: 'Duple Minor - Indecent', ones: -1, twos: 1, twosAt: -1 },
    allImproper: { kind: 'longways', name: 'Duple Minor - All Improper', ones: 1, twos: 1, twosAt: -1 },
    progressedImproper: { kind: 'longways', name: 'Duple Minor - Progressed Improper', ones: 1, twos: -1, twosAt: 1 },
    reverseImproper: { kind: 'longways', name: 'Duple Minor - Reverse Progression Improper', ones: -1, twos: 1, twosAt: 1 },
    becketCW: { kind: 'becket', name: 'Duple Minor - Becket CW', becket: 1 },
    becketCCW: { kind: 'becket', name: 'Duple Minor - Becket CCW', becket: -1 },
    tripleProper: { kind: 'triple', name: 'Triple Minor - Proper', ones: -1, twos: -1, twosAt: -1 },
    tripleImproper: { kind: 'triple', name: 'Triple Minor - Ones Improper', ones: 1, twos: -1, twosAt: -1 },
    fourFacingFour: { kind: 'f4f', name: 'Four Facing Four' },
    sixFacingSix: { kind: 'f4f', name: 'Six Facing Six', perLine: 3 },
    singlet: { kind: 'set', name: 'Singlet', couples: 1, crossed: () => false },
    sicilian: { kind: 'sicilian', name: 'Sicilian Circle' },
    square: { kind: 'square', name: 'Square' },
    gridSquare: { kind: 'square', name: 'Grid Square', grid: true },
    circleMixer: { kind: 'square', name: 'Circle Mixer', mixer: true },
    tempest: { kind: 'tempest', name: 'Tempest' },
    gridContra: { kind: 'longways', name: 'Grid Contra - Improper', ones: 1, twos: -1, twosAt: -1, grid: true },
    // Starting in waves (Ryan): an improper set with everyone already in a wave. `startIn` is how they get there from
    // improper, without anyone changing places (a long wave holds neighbors' right hands with robins facing in, or
    // left hands with larks facing in); the simulator dances it before the dance begins.
    longWavesLarksOut: { kind: 'longways', name: 'Duple Minor - Improper - Long Waves, Larks Face Out', ones: 1, twos: -1, twosAt: -1, startIn: 'Form long waves (NR, robins face in)' },
    longWavesRobinsOut: { kind: 'longways', name: 'Duple Minor - Improper - Long Waves, Robins Face Out', ones: 1, twos: -1, twosAt: -1, startIn: 'Form long waves (NL, larks face in)' },
    shortWaves: { kind: 'longways', name: 'Duple Minor - Improper - Short Waves', ones: 1, twos: -1, twosAt: -1, startIn: 'Form a wave of four (NR, WL)' },
  };
  // Longways sets of a fixed size (two to six couples, often English): proper, or improper with the odd couples crossed.
  for (const [n, word] of [[2, 'Two'], [3, 'Three'], [4, 'Four'], [5, 'Five'], [6, 'Six']]) {
    FORMATIONS[`set${n}Proper`] = { kind: 'set', name: `${word} Couple Longways Set - Proper`, couples: n, crossed: () => false };
    FORMATIONS[`set${n}Improper`] = { kind: 'set', name: `${word} Couple Longways Set - Improper`, couples: n, crossed: k => k % 2 === 1 };
  }
  function formationOf(text) {
    const f = (text || '').toLowerCase();
    if (/tempest/.test(f)) return 'tempest';
    if (/six.fac(e|ing).six|6.fac(e|ing).6/.test(f)) return 'sixFacingSix';
    if (/singlet/.test(f)) return 'singlet';
    if (/^longways set|longways set for|whole.set/.test(f) && !/\d|two|three|four|five|six/.test(f)) return 'set6Proper';   // a whole-set dance (Virginia Reel)
    if (/four.facing.four|4.fac(e|ing).4|four.face.four|\b4\s*x\s*4\b|mescolanza|double contra/.test(f)) return /sicilian/.test(f) ? null : 'fourFacingFour';
    if (/grid contra|longways grid/.test(f)) return 'gridContra';
    if (/sicilian/.test(f)) return 'sicilian';
    if (/triple minor/.test(f)) return /improper|crossed/.test(f) ? 'tripleImproper' : 'tripleProper';
    if (/grid square/.test(f)) return 'gridSquare';
    if (/circle mixer|big circle|single circle|^circle$/.test(f)) return 'circleMixer';
    if (/square/.test(f) && !/double|five|5|six|6|hexagon|quadrille/.test(f)) return 'square';
    const size = /doublet|\btwo.couple|\b2.couple/.test(f) ? 2 : /triplet|three.couple|\b3.couple/.test(f) ? 3 : /quadruplet|four.couple|\b4.couple/.test(f) ? 4
      : /quintuplet|five.couple|\b5.couple/.test(f) ? 5 : /sextuplet|six.couple|\b6.couple/.test(f) ? 6 : 0;
    if (size && !/square|circle|horseshoe|triangle/.test(f)) return `set${size}${/improper|crossed/.test(f) || (size === 2 && !/proper/.test(f)) ? 'Improper' : 'Proper'}`;
    // Starting in waves: "Improper - Long Waves, Larks Face Out", "start in long wavy lines, robins face in", "short waves".
    if (/\bwav(e|es|y)\b/.test(f) && !/proper|improper/.test(f.replace(/\bimproper\b/g, '')) && !/indecent|progressed|reverse|all improper|becket|triple|square|circle|grid|sicilian|four.fac|set\b/.test(f)) {
      if (/short|of four|ocean/.test(f)) return 'shortWaves';
      const out = f.match(/\b(larks?|gents?|men|gentlespoons?|robins?|ladies|women|ladles?)\s+(?:face|facing)\s+(out|in)\b/);
      const larkWord = w => /^(lark|gent|men|gentlespoon)/.test(w);
      return out && larkWord(out[1]) === (out[2] === 'in') ? 'longWavesRobinsOut' : 'longWavesLarksOut';
    }
    // Other formations change how groups form and progress; they aren't supported yet.
    if (/triple|triplet|quadruplet|facing|tempest|circle|mixer|square|quadrille|hexagon|grid|zia|longways set|scatter|doublet|singlet|solo|horseshoe|tri-contra/.test(f)) return null;
    if (/becket/.test(f)) return /ccw|counter/.test(f) ? 'becketCCW' : 'becketCW';
    if (/all improper/.test(f)) return 'allImproper';
    if (/reverse|progressed indecent/.test(f)) return 'reverseImproper';
    if (/progressed improper/.test(f)) return 'progressedImproper';
    if (/indecent/.test(f)) return 'indecent';
    if (/improper/.test(f)) return 'improper';
    if (/proper/.test(f)) return 'proper';
    return f ? null : 'improper';
  }
  // Where a couple stands in a role (longways, triple or Becket), centred on height y in a line centred on cx.
  function couplePlaces(F, role, cx, y, P) {
    const half = P.partnerGap / 2, h = P.neighborGap / 2;
    if (F.kind === 'becket') {
      const side = role === 'ones' ? F.becket : -F.becket;   // facing in, the robin is on the lark's right
      return side > 0 ? { lark: { x: cx + half, y: y - h }, robin: { x: cx + half, y: y + h } }
        : { lark: { x: cx - half, y: y + h }, robin: { x: cx - half, y: y - h } };
    }
    const s = F[role];
    return { lark: { x: cx + s * half, y }, robin: { x: cx - s * half, y } };
  }
  // Tempest: where a couple of either role stands on one side (-1 left, +1 right) of the minor set at height y.
  // Ones face down (the robin on the -x side of the lark); twos stand on the sides facing across.
  const TEMPEST_STEP = 2.4;
  function tempestPlaces(role, side, cx, y, P) {
    const g = P.neighborGap;
    if (role === 'ones') { const a = -Math.PI / 2, x = cx + side * g; return { lark: { x: x + g / 2, y, a }, robin: { x: x - g / 2, y, a } }; }
    const x = cx + side * (2 * g + 0.4), a = side < 0 ? 0 : Math.PI;
    return { lark: { x, y: y - side * g / 2, a }, robin: { x, y: y + side * g / 2, a } };
  }
  // Group frames: figures are planned in a frame where the ones couple stands on the +x side facing -x
  // toward the twos (like a Becket hands-four), then turned and moved back onto the floor.
  const toLocal = (fr, p) => { const dx = p.x - fr.ox, dy = p.y - fr.oy, c = Math.cos(fr.th), s = Math.sin(fr.th);
    return { x: dx * c + dy * s, y: -dx * s + dy * c, a: p.a == null ? p.a : p.a - fr.th }; };
  const toWorld = (fr, p) => { const c = Math.cos(fr.th), s = Math.sin(fr.th);
    return { ...p, x: fr.ox + p.x * c - p.y * s, y: fr.oy + p.x * s + p.y * c, a: p.a == null ? p.a : p.a + fr.th }; };
  // The direction a couple faces, from where they stand: the robin is on the lark's right.
  const coupleFacing = (l, r) => Math.atan2(r.y - l.y, r.x - l.x) + Math.PI / 2;
  // Squares: couple k's place is at this angle from the square's center (couple 1 at the top, then
  // counter-clockwise). Facing in, the robin is on the lark's right, which is counter-clockwise around the square.
  // A ring (a square, or a circle mixer) has `n` couples at radius `R`.
  const slotAngle = (k, n = 4) => Math.PI / 2 + (k - 1) * TAU / n;
  function slotPlaces(sq, k, P) {
    const ph = slotAngle(k, sq.n), R = sq.R, h = P.neighborGap / 2, a = ph + Math.PI;
    const c = { x: sq.cx + R * Math.cos(ph), y: sq.cy + R * Math.sin(ph) }, t = { x: -Math.sin(ph), y: Math.cos(ph) };
    return { mid: c, lark: { x: c.x - t.x * h, y: c.y - t.y * h, a }, robin: { x: c.x + t.x * h, y: c.y + t.y * h, a } };
  }

