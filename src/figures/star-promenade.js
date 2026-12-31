  // Star promenade (and weathervane): two couples, arms around each other, larks' left hands in the middle;
  // the whole group turns counter-clockwise together.
  // (Nicole, from a caller's definition: "A four-person figure, done in a two-faced line orientation. Couples are in
  // a modified promenade hold, where their nearest arm is on each other's back. One person from each couple has hands
  // in the center in an allemande hold. The whole contraption rotates forward.") Partners close side by side, facing
  // the way they go; the named role (larks unless the card or the allemande before says robins) in the middle with
  // the named hand (larks left, robins right), turning that way: left hands counter-clockwise, right clockwise.
  figure('starPromenade', {
    name: 'Star promenade',
    about: 'Two couples, arms around partners, larks\' left hands in the middle: the group turns together counter-clockwise.',

    group: 'four',
    path(dancers, move, around) {
      const c = centroid(dancers), { role, hand } = starPromenadeWho(move), dir = hand === 'R' ? -1 : 1, sweep = dir * move.turns * TAU;
      const keys = around.keys || [], rIn = around.p.coupleTuck, rOut = rIn + 2 * around.p.coupleTuck, out = [], mates = starPromenadeMates(dancers, move, around);   // (partners as close as in a courtesy turn)
      const coupleOf = i => (mates[i] >= 0 ? mid(dancers[i], dancers[mates[i]]) : dancers[i]);
      dancers.forEach((d, i) => {
        const k = keys[i] || '', inner = k[0] === role, aC = angleTo(c, coupleOf(i)), r1 = inner ? rIn : rOut, r0 = dist(c, d), a0 = angleTo(c, d);
        out[i] = u => { const s = mj(clamp01(u / 0.2)), ang = lerp(a0, a0 + wrap(aC - a0), s) + sweep * trap(u, 0.2), r = lerp(r0, r1, s);
          return { x: c.x + r * Math.cos(ang), y: c.y + r * Math.sin(ang), a: settle(d.a, ang + dir * Math.PI / 2, u) }; };
      });
      return out;
    },
    hands: (dancers, move, around) => { const { role, hand } = starPromenadeWho(move), other = hand === 'R' ? 'L' : 'R', mates = starPromenadeMates(dancers, move, around);
      return dancers.flatMap((d, i) => { const mate = mates[i];
        if (roleAt(around, i) !== role) return [];
        // (The hand in the middle, and near arms round each other's backs.)
        return [{ a: i, ah: hand, center: true, high: true, u0: 0.15, u1: 1 }, ...(mate >= 0 ? [hold(i, other, mate, 'back', 0.15, 1), hold(mate, hand, i, 'back', 0.15, 1)] : [])]; }); },
    leadIn: '(8) Neighbor swing',
    how: 'Partners close side by side, near arms round each other’s backs; the named role (larks unless said) joins hands in the middle as in an allemande (larks left, robins right); the whole star walks forward around.',

    beats: { onceRound: 8 },
    difficulty: 0.45,

    choices: { amount: 'half' },
    usual: { amount: 0.5 },
    editor: { family: 4, say: 'Star promenade {amount}', recognize: /star promenade/ },
    picture: { words: 'couples round a joined middle',
      draw(g, { both2, ring, PIC }) { g.hands(50, 38, 50, 62).hands(50, 14, 50, 38).hands(50, 62, 50, 86).at('l', 50, 37, 180, PIC.four).at('l', 50, 63, 0, PIC.four).at('r', 50, 13, 180, PIC.four).at('r', 50, 87, 0, PIC.four); both2(g, ['n', 'n'], ring(50, 50, 40, -125, -228)); } },
    lesson: {
      steps: [
        [1, 'Join left hands in the middle with the other lark, and put your right arm around the robin beside you.', 'Tuck in close beside the lark, your left arm around their back.'],
        [2, 'Walk forward around the middle. You have the short way round: small steps.', 'Walk forward around the outside. You have the long way round: big steps.'],
        [4, 'Let go of the middle, and stay close for what comes next.'],
      ],
      end: 'Half way puts you on the other side of the set.',
      tip: 'A butterfly whirl nearly always follows, so don’t let go of each other.',
    },
    pet: 'star',

    versions: {
      'Weathervane': {
        about: 'A star promenade that goes once around, usually without a butterfly whirl.',
        usual: { amount: 1 },
        editor: { family: 4, say: 'Weathervane {amount}', recognize: /weathervane/ },
        picture: { words: 'a line turns like a wheel', like: 'Star promenade' },
        lesson: {
          steps: [
            [1, 'Join hands in the middle, arm around the one beside you, in a line of four.'],
            [2, 'Walk around the middle in small steps, all in line.', 'Walk around the outside in big steps, all in line.'],
            [8, 'Stop with the line straight.'],
          ],
          end: 'All the way around the middle.',
          tip: 'Everyone watches the line: keep it as straight as the thing on the church roof.',
        },
      },
    },
  });
