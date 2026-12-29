  // Form a wave: everyone steps into a wave of four across the set, or long waves on the sides.
  figure('formWave', {
    name: 'Form a wave of four',
    about: 'Four dancers make a line across the set, each facing the opposite way from the dancer beside them, hands joined: (NR, WL) means the ends hold right hands with their neighbors and the robins hold left hands in the center. Any figure can end this way: "...; form wave of four".',

    group: 'four',
    keepsFacing: true,
    path: (dancers, move, around) => intoWave(dancers, waveTargets(dancers, around.keys, around, waveSpec(move, dancers, around.keys))),
    // Waves: hands with the dancers beside you in the wave, once you're in it (or throughout a balance).
    hands: waveHolds('formWave', 0.7),
    handsUp: 1.24,
    how: 'Step into a wave: hands joined palm to palm with those beside you, facing alternate ways.',

    difficulty: 0.35,

    choices: { who: ['robins', 'larks'], side: 'hand' },
    usual: { who: 'robins', side: 'R' },
    editor: { family: 9, say: m => `Form a wave of four (N${m.side}, ${m.who === 'larks' ? 'M' : 'W'}${m.side === 'R' ? 'L' : 'R'})`, recognize: /wave of four|short wave|ocean wave/, beats: 4 },
    picture: { words: 'join in a wave, every other way',
      draw: (g, { wave4 }) => wave4(g) },
    lesson: {
      steps: [
        [1, 'Step into a line across the set, facing the opposite way from the ones on each side of you.'],
        [3, 'Take hands both sides, palm to palm, elbows bent. Two of the same role hold hands in the middle.'],
      ],
      end: 'In a wave of four, ready to balance.',
      tip: 'Elbows bent and hands up at shoulder height: it’s the bend that makes the balance feel good.',
    },
    pet: ['Surf’s up! Oh. Different kind of wave.', 'Balance the wave. Left, right, splash.', 'I brought my tiny surfboard.', 'A wavy line is a straight line having fun.'],

    versions: {
      'Form an alternating wave of four': {
        about: 'A wave of four across the set that alternates lark, robin, lark, robin, with a mixed pair in the center: (NR, PL) means the ends hold right hands with their neighbors and partners hold left hands in the center.',
        choices: { who: ['partners', 'neighbors'], side: 'hand' },
        usual: { who: 'partners', side: 'R' },
        editor: { family: 9, say: m => `Form a wave of four (${m.who === 'partners' ? 'N' : 'P'}${m.side}, ${m.who === 'partners' ? 'P' : 'N'}${m.side === 'R' ? 'L' : 'R'})`,
          recognize: /wave of four \([NP][RL], ?[NP][RL]\)/, beats: 4 },
        picture: { words: 'join in a wave, every other way',
          draw: (g, { wave4 }) => wave4(g, 50, 'rlrl') },
        lesson: {
          steps: [
            [1, 'Step into a line across the set, facing the opposite way from the ones on each side of you.'],
            [3, 'Take hands both sides, palm to palm, elbows bent.'],
          ],
          end: 'In a wave of four: larks and robins alternate.',
          tip: 'Check your neighbors: if you can both see each other’s nose without turning, one of you is the wrong way round.',
        },
      },
      'Short wavy lines': {
        about: 'Each hands-four makes a short line across the set, each dancer facing the opposite way from the one beside them, hands joined: a wave of four.',
        choices: null,
        usual: null,
        editor: { family: 9, say: 'Short wavy lines', recognize: /^(in(to)? )?(short )?wavy lines?$/, setup: '(8) In short lines, go forward and back', beats: 4 },
        lesson: {
          steps: [
            [1, 'Come into a line of four across the set, each facing the opposite way from the next.'],
            [3, 'Take hands with the ones beside you.'],
          ],
          end: 'In a wave of four, ready to balance.',
          tip: 'Short waves go across the set; long waves run along it.',
        },
      },
      'Form long waves': {
        about: 'Each side of the set becomes one long wave down the hall: dancers alternately face in and out, hands joined with the dancers beside them, e.g. (NR, robins face in). Any figure can end this way: "...; form long waves".',
        editor: { family: 9, say: m => `Form long waves (N${m.side}, ${m.who === 'larks' ? 'larks' : 'robins'} face in)`, recognize: /long waves?/, beats: 4 },
        picture: { words: 'long lines, facing in and out',
          draw(g) { [[22, 0], [78, 1]].forEach(([x, i]) => { for (let j = 0; j < 3; j++) g.hands(x, 12 + 25.3 * j, x, 37.3 + 25.3 * j); for (let j = 0; j < 4; j++) { const odd = (i + j) % 2; g.at(odd ? 'l' : 'r', x, 12 + 25.3 * j, (odd ? !i : i) ? 180 : 0, 0.6); } }); } },
        lesson: {
          steps: [
            [1, 'Take hands with the ones beside you along your side of the set.'],
            [2, 'One role turns to face in, the other to face out.'],
          ],
          end: 'In a long wave, all the way along the line.',
          tip: 'Your two hands hold two different people: know which is your neighbor, because you’ll need to.',
        },
      },
    },
  });
