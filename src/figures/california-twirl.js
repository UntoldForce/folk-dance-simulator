  // California twirl: side by side, lark's right hand in robin's left. The robin turns left under the arch
  // on a tight path while the lark walks around in front of her turning right; they end traded, facing back.
  figure('californiaTwirl', {
    name: 'California twirl',
    about: 'Side by side, the lark\'s right hand in the robin\'s left. Raise the hands; the robin turns left under the arch while the lark walks around them. You end traded, facing the other way.',

    group: 'pair',
    path([lark, robin], move, around) {
      const c = mid(lark, robin), F = facingOf(lark, robin, around);
      return [[lark, -1, around.p.twirlLarkRadius], [robin, 1, around.p.twirlRobinRadius]].map(([d, turn, rIn]) => {
        const a0 = angleTo(c, d), r0 = dist(c, d);
        return u => {
          // The lark's loop out in front is kept shallow, clear of the couple across the set.
          const s = mj(u), r = lerp(r0, rIn, Math.sin(Math.PI * s)), at = ovalAt(c, a0, r, (around.p.partnerGap - around.p.bodyGap) / 2 - 0.05, -Math.PI * s);
          return { x: at.x, y: at.y, a: settle(d.a, F, u, 0.15) + turn * Math.PI * mj((u - 0.1) / 0.9) };
        };
      });
    },
    hands: (dancers, move, around) => { const [l, r] = larkFirst(around); return [hold(l, 'R', r, 'L')]; },
    handsNamed: (move, lark) => (lark ? { R: { kind: 'hand', theirs: 'L' } } : { L: { kind: 'hand', theirs: 'R' } }),
    handsUp: 'overhead',
    handsCross: true,
    leadIn: 'pair',
    how: 'Side by side, the lark’s right hand holding the robin’s left hand: raise them; the robin walks under counterclockwise while the lark walks around behind; they change places and face the other way.',

    beats: 4,
    difficulty: 0.3,

    choices: { who: 'anyPair' },
    usual: { who: 'partners' },
    editor: { family: 2, say: '{who} California twirl', recognize: /california twirl/ },
    picture: { words: 'swap, turning under to face back',
      draw: (g, { pairOf, swapPic }, m) => swapPic(g, pairOf(m), { hold: true, fa: -90, fb: -90 }) },
    lesson: {
      steps: [
        [1, 'Side by side with {them}: raise your right hand, which has their left.', 'Side by side with {them}: raise your left hand, which is in their right.'],
        [2, 'Walk forward around the outside, turning clockwise.', 'Walk forward under the arch, turning counter-clockwise.'],
        [4, 'Bring the hands down, side by side again.'],
      ],
      end: 'Facing the other way, the robin still on the lark’s right.',
      tip: 'It’s a way to turn a couple round and keep everyone on the proper side.',
    },
    pet: ['Under the arch! Mind your hats.', 'Twirl! And now you’re facing the future.', 'California! In four beats! Planes are so slow.'],
  });
