  figure('swing', {
    name: 'Swing',
    about: 'Ballroom-style hold, right hip to right hip, turning clockwise with a walking or buzz step. It ends with the lark on the left and the robin on the right, facing the way the next figure needs.',

    group: 'pair',
    path([lark, robin], move, around) {
      const P = around.p, m0 = mid(lark, robin);
      // Unless told otherwise, a swing ends facing across into the set, robin on the lark's right, on the side the
      // couple is nearer (see swingSideOf; "partners swing on robin's side" says which).
      // (Both couples of a hands-four swinging at once finish on opposite sides: planOne settles which, `around.swingSide`.)
      const sso = swingSideOf(lark, robin, move, around), free = move.end == null && !move.places && !around.slot;
      let onRight = around.swingSide != null ? around.swingSide : sso.right;
      // (Dancers who know the dance finish a swing that could go either way on the side where the dance carries on:
      // compile tries the other side, `around.flipSide`, when the dance doesn't progress. `around.noteSure` hears how clear
      // the side was, so the least clear swings are tried first.)
      if (free && around.flipSide) onRight = !onRight;
      if (free && !move.onSide && around.noteSure) around.noteSure(sso.sure);
      const F = move.end != null ? move.end : (onRight ? Math.PI : 0);
      const half = P.partnerGap / 2, places = move.places;
      // Ending facing across, the couple drifts back to its side of the set while swinging.
      // With `places` (a couple waiting out at the end), they open out to those spots, facing each other.
      // In a square (`around.slot`) they finish in the lark's place.
      // Partners swinging from straight across a hands-four finish level with the other couple, facing them.
      const across = Math.abs(m0.x - around.cx) <= 0.1 && around.gc && around.everyone;
      // (Both couples of a hands-four swinging at once finish level with each other, facing across, as dancers do.)
      const level = across || (around.gc && around.everyone);
      // (Both pairs swinging to end facing up or down the hall finish as a line of four across the set, evenly spaced.)
      const line4 = move.end != null && around.gc && around.everyone && Math.abs(m0.x - around.cx) > 0.1;
      let m1 = places ? mid(places[0], places[1]) : around.slot ? around.slot : line4 ? { x: around.cx + (onRight ? 0.7 : -0.7), y: around.gc.y } : move.end != null ? m0 : { x: around.cx + (onRight ? half : -half), y: level ? around.gc.y : m0.y };
      // A pair swinging while the others stand (the ones swing) finishes where nobody stands: in the middle of the
      // set if their side is taken, facing the others.
      let Fend = F;
      if (!places && !around.slot && move.end == null && around.others && around.others.some(o => dist(o, m1) < P.neighborGap + P.bodyGap)) {
        m1 = { x: around.cx, y: m0.y }; Fend = around.gc && around.gc.y < m0.y ? -Math.PI / 2 : Math.PI / 2;
      }
      const a0 = angleTo(robin, lark), af = places ? angleTo(places[1], places[0]) : Fend + Math.PI / 2;  // lark ends on the left of the facing direction
      const sameSide = places && Math.sign(places[0].x - around.cx) === Math.sign(places[1].x - around.cx), Fin = places && places[0].x > around.cx ? Math.PI : 0;
      const rEnd = places ? dist(places[0], places[1]) / 2 : line4 ? 0.35 : Fend !== F ? P.bodyGap / 2 + 0.05 : P.neighborGap / 2;
      const faceEnd = places ? (sameSide ? [Fin, Fin] : [af + Math.PI, af]) : [Fend, Fend];
      const nominal = -(move.beats / P.swingBeatsPerTurn) * TAU; // swings turn clockwise
      const base = wrap(af - a0);
      // (The whole turns nearest the dancers' usual pace that end them where they should. When two choices are nearly
      // equally near, half a turn either side, as with Butter's neighbor swing, every pair takes the brisker one, so a
      // slightly different start doesn't leave one pair swinging a whole turn slower than everyone else.)
      const sweep = base - Math.round((base - nominal) / TAU + 0.1) * TAU;
      const r0 = dist(lark, robin) / 2;
      // (Out of a balance they're still coming in from its stretch: rockGap.)
      const rocked = move.rocked, pulled = rocked ? rocked / 4 / Math.max(1, Math.round(rocked / 4)) / move.beats : 0;
      const radius = u => (u < pulled ? rockGap(2 * r0, rocked, rocked + u * move.beats, 2 * P.swingRadius) / 2 : !rocked && u < 0.15 ? lerp(r0, P.swingRadius, mj(u / 0.15))
        : u > 0.85 ? lerp(P.swingRadius, rEnd, mj((u - 0.85) / 0.15)) : P.swingRadius);
      // (How far round from facing each other: enough for right side to right side, and little enough for his arm to go round her: Nicole.)
      const SWING_TURN = 0.5;
      return [[lark, 0], [robin, Math.PI]].map(([d, off]) => u => {
        const ang = a0 + off + sweep * trap(u, 0.15), r = radius(u), m = { x: lerp(m0.x, m1.x, mj(u)), y: lerp(m0.y, m1.y, mj(u)) };
        // Face each other as they come together, then the hold: partner at the right front, right hip to right hip.
        const hold = u < 0.15 ? lerpAngle(ang + Math.PI, ang + Math.PI + SWING_TURN, mj(u / 0.15)) : ang + Math.PI + SWING_TURN;
        let a = settle(d.a, hold, u, 0.15);
        // Opening out of the hold: the turn still to make is reckoned from where the swing ends, not taken the short
        // way from wherever the spin has got to (which flips side as the couple turns, a sudden half turn).
        if (u > 0.85) a += wrap(faceEnd[off ? 1 : 0] - (a0 + off + sweep + Math.PI + SWING_TURN)) * mj((u - 0.85) / 0.15);
        return { x: m.x + r * Math.cos(ang), y: m.y + r * Math.sin(ang), a };
      });
    },
    // Swing (ballroom hold): his left hand holds her right out to the side, his right arm goes round to her left shoulder
    // blade, her left hand rests on his right shoulder (`frame`: held as in a ballroom; see handGeometry).
    // (Held from when they've come together, 15% of the way in, as the swing plan has it, until they open out.)
    hands: (dancers, move, around) => { const [l, r] = larkFirst(around); return ballroom(l, r); },
    handsNamed: (move, lark) => (lark ? { R: { kind: 'body' }, L: { kind: 'hand', theirs: 'R' } } : { R: { kind: 'hand', theirs: 'L' }, L: { kind: 'body' } }),
    handsUp: 1.2,
    handsCross: true,
    eyesOn: true,
    onDiagonal: true,
    how: 'Swing hold: the lark’s right hand on the robin’s back below the shoulder blade, the robin’s left hand on the lark’s right shoulder, the lark’s left hand holding the robin’s right hand out to the side. Right feet side by side; buzz step, pushing round clockwise with the left foot like a scooter, leaning back a little against each other’s arms.',

    beats: 4,
    difficulty: 0.1,
    gathers: 0.8,

    choices: { who: 'anyPair' },
    usual: { who: 'partners' },
    editor: { family: 1, say: '{who} swing', beats: 8 },
    picture: { words: 'spin together, close hold',
      draw: (g, { pairOf, swingPic }, m) => swingPic(g, pairOf(m)) },
    lesson: {
      steps: [
        [1, 'Meet {them}: put your right hand on their back, just below the shoulder blade, and hold their right hand in your left, out to the side.', 'Meet {them}: rest your left hand on their right shoulder, and give your right hand to their left, out to the side.'],
        [2, 'Right feet close together, turn clockwise: walk, or buzz step, the right foot staying near the middle and the left pushing round like a scooter.'],
        [7, 'Slow the turn. Let go of the hand out to the side and open up, your right arm bringing the robin to your right.', 'Slow the turn. Roll off the lark’s right arm so that you finish on their right.'],
      ],
      end: 'Side by side, facing in: the lark on the left, the robin on the right.',
      tip: 'Look at each other’s faces (or a shoulder) and not at the floor: it stops you getting dizzy. Hold yourself up; the connection is a lean, not a hug.',
    },
    pet: ['Wheee! I get dizzy just watching.', 'Look in their eyes. That’s how you don’t fall over!', 'A good swing is two people sharing one invisible maypole.', 'Give weight! Not too much. Just… a buttered-toast amount.', 'Buzz step, buzz step, buzz step. I’m basically a bee.', 'Hold me up and I’ll hold you up. That’s the whole secret.', 'Somebody’s skirt just waved at me.', 'Right feet close, everybody lean back, and WHOOSH.'],
  });
