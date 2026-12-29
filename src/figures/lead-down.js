  // Lead down the center: the active couple step into the middle, take inside hands and walk down the hall.
  figure('leadDown', {
    name: 'Lead down',
    about: 'The active couple step into the middle, take inside hands, each on their own side, and walk down the hall; leading up comes back the same way.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, act = move.who === 'twos' ? '2' : '1', dir = move.dir === 'up' ? 1 : -1, F = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      const ones = [0, 1, 2, 3].filter(i => keys[i][1] === act), ys = ones.map(i => dancers[i].y), y0 = (ys[0] + ys[1]) / 2;
      // (The same distance each way, so leading down, turning and leading back up brings them back to place.)
      const oy = [0, 1, 2, 3].filter(i => keys[i][1] !== act).map(i => dancers[i].y), level = oy.reduce((a, b) => a + b, 0) / (oy.length || 1);
      const walk = around.p.hallWalk;
      // (Into a line of four facing up, for a gate: halfway between the two couples' places, the ones in the middle and
      // the others stepping up and out to the ends, so that a three-quarter gate leaves each one in the other's place.)
      if (move.toLine && oy.length === 2 && level - y0 > 0.5) {
        const yL = level + around.p.neighborGap / 2, inner = around.p.bodyGap / 2 + 0.02, outer = around.p.partnerGap / 2 * 2 - inner;
        return dancers.map((d, i) => {
          const side = Math.sign(d.x - around.cx) || (keys[i][0] === 'L' ? -1 : 1), e = { x: around.cx + side * (keys[i][1] === act ? inner : outer), y: yL };
          if (keys[i][1] !== act) return u => { const s = mj(clamp01((u - 0.5) / 0.5)); return { x: lerp(d.x, e.x, s), y: lerp(d.y, e.y, s), a: settle(d.a, F, clamp01((u - 0.5) / 0.5), 0.4) }; };
          return u => { const s = mj(u / 0.2), t = trap(clamp01((u - 0.15) / 0.85), 0.2);
            return { x: lerp(d.x, e.x, s), y: lerp(d.y, y0, s) + (yL - y0) * t, a: settle(d.a, F, u, 0.15) }; };
        });
      }
      return dancers.map((d, i) => {
        // The others step back to let them by: in a contra a good step, in an English dance only a touch.
        if (keys[i][1] !== act && !around.english) return aside(d, move, around, ASIDE);
        if (keys[i][1] !== act) return u => ({ ...d, x: d.x + Math.sign(d.x - around.cx) * 0.06 * bump(u), a: settle(d.a, d.x > around.cx ? Math.PI : 0, u) });
        // Lark on the left of the way they face, inside hands joined, close enough to pass the others clear.
        // (Each stays on their own side of the middle: proper, the lark is then on the right going down. Only if the two
        // stand on one side does the lark take the left.)
        const left = keys[i][0] === 'L' ? 1 : -1, own = Math.sign(d.x - around.cx), other = dancers[ones.find(j => j !== i)];
        const sideOf = own && other && Math.sign(other.x - around.cx) === -own ? own : left * -dir, x1 = around.cx + sideOf * (around.p.bodyGap / 2 + 0.02);
        // ("Down the middle and back": halfway through they turn in toward each other, and lead back up to place.)
        if (move.back) return u => { const s = mj(u / 0.12) - mj((u - 0.88) / 0.12), t = trap(clamp01((u - 0.08) / 0.4), 0.25) - trap(clamp01((u - 0.54) / 0.4), 0.25), out = d.x > around.cx ? Math.PI : 0;
          return { x: lerp(d.x, x1, s), y: d.y + (y0 - d.y) * s + dir * 1.25 * walk * t, a: lerpAngle(settle(d.a, F, u, 0.1) + sideOf * -dir * -Math.PI * mj((u - 0.44) / 0.12), out, mj((u - 0.88) / 0.12)) }; };
        // (Coming straight back up, they turn in toward each other at the bottom, not both over the same shoulder: Nicole.)
        const turn = move.turnIn ? -sideOf * Math.PI : 0;
        return u => { const s = mj(u / 0.2), t = trap(clamp01((u - 0.15) / 0.85), 0.2);
          return { x: lerp(d.x, x1, s), y: lerp(d.y, y0, s) + dir * walk * t, a: settle(d.a, F, u, 0.15) + turn * mj((u - 0.8) / 0.2) }; };
      });
    },
    hands: (dancers, move, around) => { const act = move.who === 'twos' ? '2' : '1', two = dancers.map((d, i) => i).filter(i => (around.keys[i] || '')[1] === act);
      // (Coming straight back up, they've turned round, so it's the other hands that are near.)
      if (two.length === 2 && move.cameBack) { const [l, r] = dancers[two[0]].x < dancers[two[1]].x ? two : [two[1], two[0]]; return [hold(l, 'R', r, 'L', 0.15, 1)]; }
      return two.length === 2 ? (move.back ? [hold(two[0], 'near', two[1], 'near', 0.1, 0.47), hold(two[0], 'near', two[1], 'near', 0.55, 0.9)] : [hold(two[0], 'near', two[1], 'near', 0.15, move.turnIn ? 0.88 : 1)]) : []; },
    how: 'Join near hands with your partner and walk down (or up) the center of the set. The others step back to make room.',

    difficulty: 0.1,

    choices: { who: ['ones', 'twos'] },
    usual: { who: 'ones' },
    editor: { family: 8, say: '{who} lead down the center', recognize: /lead (down|up)/, beats: 8 },
    picture: { words: 'down the middle',
      draw(g, { lineUp, PIC }) { lineUp(g).at('l', 72, 14, 90, PIC.few).at('r', 28, 14, 90, PIC.few).go('l', '70,34 61,48 60,90').go('r', '30,34 39,48 40,90'); } },
    lesson: {
      by: 'active',
      steps: [
        [1, 'Take your partner’s hand and walk down the middle of the set.', 'Take a step back to make room, and stay there till they’re back.'],
        [7, 'Slow down, and get ready to turn.', 'They’ll be back.'],
      ],
      end: 'Down the middle of the set, side by side.',
      tip: 'Longer steps than you think: you have to get somewhere.',
    },
    pet: ['Down the middle! Everybody’s watching. No pressure.'],

    versions: {
      'Lead down and back': {
        about: 'The active couple takes near hands, leads down the middle of the set, turns in toward each other, and leads back up to place.',
        editor: { family: 3, say: '{who} lead down the middle and back', recognize: /\band (?:lead |come )?(?:back|return)\b/, english: true, beats: 8 },
        picture: { words: 'down the middle, and back up',
          draw(g, { lineUp, PIC }) { lineUp(g).hands(34, 13, 66, 13).at('l', 68, 13, 90, PIC.few).at('r', 32, 13, 90, PIC.few).go('n', '50,26 50,96', { both: true }); } },
        lesson: {
          by: 'active',
          steps: [
            [1, 'Take your partner’s near hand and walk down the middle.', 'Step back a little to make room.'],
            [4, 'Let go, turn in toward each other, and take the other hands.', 'They’re on their way back.'],
            [5, 'Lead back up to your places.', 'Stay where you are.'],
          ],
          end: 'Everyone where they began.',
          tip: 'Turn a beat early. It’s the coming back that makes people late.',
        },
      },
    },
  });
