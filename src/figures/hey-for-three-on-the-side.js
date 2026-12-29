  // Hey for three on the side (English, from the tutorial's animation): one dancer (the first lark by default)
  // crosses into the middle of the other side and heys with the two there, then loops back home.
  figure('heyThreeSide', {
    name: 'Hey for three on the side',
    about: 'English: one dancer (usually the first lark) crosses between the two dancers on the other side, passing the lower one by the right, and the three weave a figure eight along that side; the crosser loops back home at the end. The partner opposite waits.',

    group: 'four',
    path(dancers, move, around) {
      const keys = around.keys, out = dancers.map(d => () => d), a = keys.indexOf(move.active || 'L1');
      if (a < 0) return out;
      const side = -Math.sign(dancers[a].x - around.cx) || 1, two = [0, 1, 2, 3].filter(i => i !== a && Math.sign(dancers[i].x - around.cx) === side);
      if (two.length !== 2) return out;
      const x = (dancers[two[0]].x + dancers[two[1]].x) / 2, virtual = dancers.map((d, i) => (i === a ? { ...d, x, y: (dancers[two[0]].y + dancers[two[1]].y) / 2 } : d));
      const three = heyThreeOnSide(virtual, [a, ...two], side, move);
      for (const i of two) out[i] = three[i];
      // The crosser takes the first and last quarter to get across and back, easing into and out of the hey.
      const f = three[a], home = dancers[a], p0 = f(0.25), p1 = f(0.75);
      out[a] = u => {
        if (u < 0.25) { const k = mj(u / 0.25), go = settle(home.a, angleTo(home, p0), u / 0.25, 0.3);
          return { x: lerp(home.x, p0.x, k), y: lerp(home.y, p0.y, k), a: u < 0.17 ? go : lerpAngle(go, p0.a, mj((u - 0.17) / 0.08)) }; }
        if (u > 0.75) { const k = mj((u - 0.75) / 0.25), back = angleTo(p1, home);
          return { x: lerp(p1.x, home.x, k), y: lerp(p1.y, home.y, k), a: lerpAngle(p1.a, back, mj((u - 0.75) / 0.08)) }; }
        return f(u);
      };
      return out;
    },
    hands: 'none',

    beats: 8,
    difficulty: 0.6,

    editor: { family: 7, say: 'First lark crosses for a hey for three with the robins', recognize: /(1st|first|2nd|second) \w+ .*hey for (three|3)/, english: true },
    picture: { words: 'cross over and weave in',
      draw(g, { PIC }) { g.at('l', 13, 20, 0, PIC.few).at('r', 70, 30, 180, PIC.four).at('r', 74, 69, 180, PIC.four).go('l', '30,14 60,8 90,18 92,38 74,49 50,60 52,82 76,88', { free: true }); } },
    lesson: {
      steps: [
        [1, 'The one who crosses goes between the two on the other side.'],
        [3, 'All three weave a figure eight along that side. The one left behind waits.'],
        [7, 'The one who crossed loops home.'],
      ],
      end: 'Everyone back where they began.',
      tip: 'If your partner has gone off to dance with the others: enjoy the view, they’ll be back.',
    },
  });
