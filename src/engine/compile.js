  function compileOnce(dance, opts = {}) {
    const P = { ...DEFAULTS, ...(opts.params || {}) };
    const passes = Math.max(1, Math.round(opts.passes || 1));
    const F = FORMATIONS[dance.formation] || FORMATIONS.improper;
    // A contra (longways, Becket, Sicilian circle, four facing four; proper only with swings or gentlespoons) has four
    // 16-beat parts, 64 beats: anything else is a problem (Nicole). Other dances (English, squares) vary: a caution.
    const CONTRA_LEN = ['longways', 'becket', 'sicilian', 'f4f'].includes(F.kind) && !(F.ones === -1 && F.twos === -1 &&
      !dance.parts.some(pt => pt.calls.some(k => k.fig === 'swing' || /\b(?:gentlespoons?|ladles?)\b/i.test(k.text || ''))));
    // A Sicilian circle is one big ring of at least 12 couples (Ryan, on Nicole's advice: two small circles of six
    // don't happen in a real hall, and long lines need a big ring). The Lines setting doesn't apply.
    const SICILIAN_MIN = 6;   // hands-fours: 12 couples
    const { dancers, start, couples, lines } = F.kind === 'sicilian'
      ? layoutFloor(1, Math.max(SICILIAN_MIN, opts.sets || 3), P, F)
      : layoutFloor(opts.lines || 2, opts.sets || 3, P, F);
    // (A formation that starts in waves: everyone steps into them from improper first, unseen, and starts there.)
    // (So does an improper dance that begins in a wave, "balance & Rory O'More right" first, as Galena does: the wave its
    // last line forms, often written "(0) form an ocean wave - robins by left hands …", or else a wave of four with
    // neighbors, robins in the middle.)
    let startIn = F.startIn;
    const firstCall = dance.parts[0] && dance.parts[0].calls[0], danceCalls = dance.parts.flatMap(p => p.calls), lastCall = danceCalls[danceCalls.length - 1];
    if (!startIn && (dance.formation === 'improper' || dance.formation === 'reverseImproper' || !dance.formation) && firstCall && /\brory o'? ?more\b|^balance (?:the |your )?wave\b/i.test(firstCall.text))
      startIn = !lastCall || lastCall === firstCall ? 'Form a wave of four (NR, WL)'
        : lastCall.fig === 'formWave' ? lastCall.text.replace(/[⁋+*]+\s*$/, '').trim()
        // (A last figure that ends in waves, "robins chain to long wavy line - robins face in": those waves.)
        : lastCall.form && lastCall.form.kind === 'long' ? (lastCall.form.faceIn === 'L' ? 'Form long waves (NL, larks face in)' : 'Form long waves (NR, robins face in)')
        : lastCall.form && lastCall.form.centers === 'L' ? 'Form a wave of four (NL, MR)' : 'Form a wave of four (NR, WL)';
    const layout0 = startIn ? { ...start } : null;
    if (startIn && !opts.leadIn) {
      const pre = compile({ ...parseDance(`A1\n(4) ${startIn}`), formation: F.startIn ? 'improper' : dance.formation || 'improper' }, { ...opts, passes: 1, loop: false, leadIn: true });
      for (const id in start) start[id] = { ...pre.final[id] };
    }
    const segs = {}, lineCx = {};
    let pose = { ...start };
    const lineStep = {};   // each dancer's step forward in long lines, while they're still to come back
    dancers.forEach(d => { segs[d.id] = []; lineCx[d.id] = lines[d.line].cx; });
    const calls = [], parts = [], warnings = dance.warnings.slice(), passInfo = [], puzzled = [];
    // Each figure as danced: a line with several figures in it becomes its steps, sharing out its beats; `src` is the
    // figure's place in the dance, so the editor can light up the block it came from.
    // ContraDB's "(0) form long waves - larks face in" says how the figure before it ends: it is danced as the end
    // of that figure (which then finishes in the wave), not as a figure of its own.
    const seq = dance.parts.flatMap(q => q.calls), endsIn = new Map();
    // (After a walk on, the wave is made with the new neighbors: see formWith in planOne.)
    seq.forEach((k, i) => { if (k.beats === 0 && k.fig === 'formWave' && k.form && i > 0) endsIn.set(seq[i - 1], k.form); });
    // "Larks allemande left ¾ to / (0) larks form a long wave in the center": the figure itself ends in the long
    // wave, so the dancers finish there rather than jumping to it afterwards.
    const endsCenter = new Map(), centerEnd = (k, i) => k.beats === 0 && k.fig === 'centerWave' && i > 0 && seq[i - 1].beats > 0 && !endsIn.has(seq[i - 1]);
    seq.forEach((k, i) => { if (centerEnd(k, i)) endsCenter.set(seq[i - 1], k.who); });
    const cueMark = new Set();
    seq.forEach((call, i) => { if (call.fig !== 'cue' || !/⁋/.test(call.text)) return; let j = i - 1; while (j >= 0 && !(seq[j].fig !== 'cue' && seq[j].beats > 0)) j--; if (j >= 0) cueMark.add(j); });
    const dancedAsWritten = part => part.calls.flatMap(call => {
      if (call.beats === 0 && call.fig === 'formWave' && call.form && seq.indexOf(call) > 0) return [];
      if (call.fig === 'cue') return [];
      if (centerEnd(call, seq.indexOf(call))) return [];
      // (A move with parts is danced as its parts, as a line with several figures is danced as its steps.)
      const src = seq.indexOf(call), steps = call.subs ? call.subs.map(q => [q.beats, q.text]) : call.steps ? splitLine(call.text, call.beats) : [], form = endsIn.get(call);
      const out = steps.length > 1 || call.subs ? steps.map(([beats, text]) => ({ ...call, ...parseFigure(text), beats, text, src, line: call.text, steps: undefined, subs: undefined })) : [{ ...call, src }];
      // ("Form an ocean wave & balance … and walk forward to ⁋": the wave is formed and balanced; the walk on leaves it.)
      for (let k = 1; k < out.length; k++) if (out[k].form && out[0].fig === 'formWave' && !['formWave', 'balanceWave', 'balance'].includes(out[k].fig) && !parseFigure(out[k].text).form) out[k] = { ...out[k], form: undefined };
      if (form) out[out.length - 1] = { ...out[out.length - 1], form };
      if (endsCenter.has(call)) out[out.length - 1] = { ...out[out.length - 1], centerEnd: endsCenter.get(call) };
      // ("Larks allemande right ¾ to a fleeting long line": the same, said on the one line.)
      const q = out[out.length - 1];
      if (!q.centerEnd && !q.form && q.fig && q.fig !== 'centerWave' && (q.who === 'larks' || q.who === 'robins') && /\bto (?:a |an |the )?(?:fleeting |brief |short |momentary )?long (?:wavy )?(?:line|wave)\b/i.test(q.text)) out[out.length - 1] = { ...q, centerEnd: q.who };
      // ("Star left 7/8 until larks meet in temporary long wavy line": the larks meet in a long line down the middle.)
      const until = !q.centerEnd && !q.form && q.fig && q.fig !== 'centerWave' && q.text.match(/\b(?:until|till|til)\s+(?:the\s+)?(larks|robins|gentlespoons|ladles)\s+meet\b.*\blong\s+(?:wav(?:e|y\s+line)|line)\b/i);
      if (until) out[out.length - 1] = { ...q, centerEnd: /^(larks|gentlespoons)$/i.test(until[1]) ? 'larks' : 'robins' };
      // (A cue's progression mark, "(0) look away from the star to form a minor set with shadow and second neighbor ⁋",
      // goes with the move that ends where the cue is.)
      if (cueMark.has(src) && !/⁋/.test(out[out.length - 1].text)) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text + ' ⁋' };
      // (A progression mark on the folded-in "(0) form ..." line stays with the figure that now ends there.)
      const folded = seq[src + 1];
      if ((form || endsCenter.has(call)) && folded && /⁋/.test(folded.text) && !/⁋/.test(out[out.length - 1].text)) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text + ' ⁋' };
      return out;
    });
    // A move the card gives no beats of its own ("(8) circle left 3 places / (0) pass through"): it takes its usual time
    // (at most 2 beats, and no more than a quarter of it) out of the move before it in the part, as dancers do, rather
    // than happening in no time at all (everyone would jump). First in its part ("(0) neighbors pull by left into /
    // (12) celtic hey"), it takes it from the start of the move after it. ("(0) form long waves" is the end of the move
    // before, above.)
    const danced = part => {
      const out = dancedAsWritten(part), usable = q => q && q.fig && q.beats > 0;
      for (let i = 0; i < out.length; i++) {
        const k = out[i], j = usable(out[i - 1]) ? i - 1 : usable(out[i + 1]) ? i + 1 : -1;
        if (k.beats > 0 || !k.fig || j < 0) continue;
        const typical = beatsFor(k), b = Math.min(typical || 2, 2, out[j].beats / 4);
        out[j] = { ...out[j], beats: out[j].beats - b }; out[i] = { ...k, beats: b, shared: true };
      }
      // "(4) long lines forward / (4) robins roll away": the lines go forward in the first and come back during the
      // second, rather than hurrying forward and back and then rolling away on the spot.
      for (let i = 0; i + 1 < out.length; i++) if (out[i].fig === 'longLines' && out[i].beats < 6 && oneWay(out[i]) && /^(rollAway|giveAndTake)$/.test(out[i + 1].fig || '')) {
        out[i] = { ...out[i], linesGo: true }; out[i + 1] = { ...out[i + 1], linesCome: true };
      }
      for (let i = 1; i < out.length; i++) if (out[i].fig === 'giveAndTake' && out[i - 1].fig === 'balanceRing') out[i] = { ...out[i], afterRing: true };
      return out;
    };
    const allCalls = dance.parts.flatMap(danced);
    // In a proper set (as English dances almost always are), your neighbour is the one beside you on your side,
    // the same role; in other formations it is the opposite role in the other couple, as in contra.
    // (A contra danced proper, with swings, or with ContraDB's gentlespoons and ladles, is still a contra: a neighbor
    // is the opposite role in the other couple (Pecan Pie: "neighbors swing" was two larks swinging).)
    const contraStyle = dance.parts.some(pt => pt.calls.some(k => k.fig === 'swing' || /\bbalance (?:and|&) swing\b/i.test(k.text || '') || /\b(?:gentlespoons?|ladles?)\b/i.test(k.text || '')));
    const PROPER = !contraStyle && ((F.kind === 'longways' || F.kind === 'triple') && F.ones === -1 && F.twos === -1 || (F.kind === 'set' && !F.crossed(1)));
    const castsFromLine = (a, b) => a && b && a.fig === 'leadDown' && a.dir === 'up' && !a.back && b.fig === 'castOff' && a.who === b.who && !b.long && b.hold !== 'alone' && (!PROPER || !!b.hold);
    const entryOf = (part, call) => {
      const flatPrev = () => allCalls[(allCalls.findIndex(q => q.src === call.src && q.text === call.text) - 1 + allCalls.length) % allCalls.length];
      // In a square, long lines become everyone forward and back, and "Heads ..." or "Sides ..." at the start
      // of a figure names the couples who dance it.
      const sq = F.kind === 'square';
      // Leading up the center just before a gate (Jefferson's Remorse: "ones up the center; twos gate ones", which The
      // Caller's Box calls a hand cast): the ones come up only as far as the others, between them, a line of four
      // facing up, ready to be gated round below them.
      if (call.fig === 'leadDown' && call.dir === 'up') {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text), next = allCalls[(i + 1) % allCalls.length];
        if (next && next.fig === 'gate') call = { ...call, toLine: true };
        // The same before a contra's cast off, unless it's danced without hands (Nicole, Chorus Jig). In an English dance, only if the dance names a hold.
        if (castsFromLine(call, next)) call = { ...call, toLine: true };
      }
      // The others make room for the ones, and stay out of the way till they're back (Nicole; `aside` in shared.js): `away` when the ones are
      // coming back next, `cameBack` when they're coming back now. (Turning alone at the bottom is still being away.)
      if ((call.fig === 'outside' || call.fig === 'leadDown') && !call.back) {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text), n = allCalls.length;
        const beside = step => { for (let j = 1; j < n; j++) { const q = allCalls[(((i + step * j) % n) + n) % n]; if (q.fig === 'turnAlone' || !q.beats) continue; return q.fig === call.fig && q.who === call.who && !q.back ? q : null; } return null; };
        const next = call.dir !== 'up' && beside(1), before = call.dir === 'up' && beside(-1);
        if (next && next.dir === 'up') call = { ...call, away: true };
        // (Straight back up, with no turn of its own written: they turn at the end of this one, in toward each other.)
        for (let j = 1; next && next.dir === 'up' && j < n; j++) { const q = allCalls[(i + j) % n]; if (q.beats) { if (q === next && !q.toLine) call = { ...call, turnIn: true }; break; } }
        if (before && before.dir !== 'up') call = { ...call, cameBack: true };
      }
      if (call.fig === 'castOff') {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text);
        if (castsFromLine(allCalls[(i - 1 + allCalls.length) % allCalls.length], call)) call = { ...call, fromLine: true };
      }
      if (call.fig === 'gate') {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text), prev = allCalls[(i - 1 + allCalls.length) % allCalls.length];
        if (prev && prev.fig === 'leadDown' && prev.dir === 'up') call = { ...call, from: Math.PI / 2 };
      }
      // A balance that doesn't say who, right after forming a wave, balances the wave; in a ring (or just before a
      // petronella), the ring.
      if (call.fig === 'balance' && (!call.who || call.who === 'all')) {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text), prev = allCalls[(i - 1 + allCalls.length) % allCalls.length], next = allCalls[(i + 1) % allCalls.length];
        if (prev && (prev.fig === 'formWave' || prev.form || prev.centerEnd || prev.fig === 'centerWave')) call = { ...call, fig: 'balanceWave', who: 'all' };
        else if ((prev && (['circle', 'balanceRing'].includes(prev.fig) || /\bring\b/i.test(prev.text))) || (next && next.fig === 'petronella')) call = { ...call, fig: 'balanceRing', who: 'all' };
      }
      // A balance straight before a swing with the same person is by both hands, if it doesn't name one (Nicole).
      if (call.fig === 'balance' && !call.hand) {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text), next = allCalls[(i + 1) % allCalls.length];
        if (next && next !== allCalls[i] && next.fig === 'swing' && (!next.who || next.who === call.who)) call = { ...call, both: true };
      }
      // In and out before a swing or a box the gnat (Nicole: rockGap), and that move starts from the stretch it ends in.
      if (['balance', 'swing', 'boxTheGnat', 'swatTheFlea'].includes(call.fig)) {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text && q.fig === call.fig), next = allCalls[i + 1], prev = allCalls[i - 1];
        if (rocks(call, next)) call = { ...call, rock: next.fig === 'swing' ? 2 * P.swingRadius : P.gnatClose };
        else if (rocks(prev, call) && prev.beats) call = { ...call, rocked: prev.beats };
      }
      // "Robins dance in to a long wave … and remain", then "larks dance in …": the robins stay in the middle, so
      // everyone ends in the one long wave.
      if (call.fig === 'centerWave' && (call.who === 'larks' || call.who === 'robins')) {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text);
        const back = [1, 2, 3].map(k => allCalls[i - k]).filter(Boolean), last = back.find(q => q.fig === 'centerWave');
        if (last && last.who !== call.who && last.who !== 'all' && back.slice(0, back.indexOf(last) + 1).some(q => /\b(remain|stay)/i.test(q.line || q.text))) call = { ...call, who: 'all' };
      }
      // Four facing four (or six facing six): the short lines are the lines they stand in, facing each other, so going
      // forward and back is toward the other line (Ryan), hands joined along each line.
      if (F.kind === 'f4f' && call.fig === 'shortLines' && call.fb) call = { ...call, fig: 'longLines' };
      // The same words mean different figures in a square, a contra and an English set.
      if (sq && !F.mixer && call.fig === 'starPromenade') call = { ...call, fig: 'promenade', who: 'partners', star: true, turns: /\bhome\b/i.test(call.text) ? null : call.turns };
      if (sq && call.fig === 'castAcross') call = { ...call, fig: null };
      if (!sq && call.fig === 'grandChain') call = { ...call, fig: 'chain' };
      if (!sq && call.fig === 'ripSnort') call = { ...call, four: true };
      // (Moves that need the shape of a square, or of two couples, stand still anywhere else, and Checks says so.)
      if (!sq && ['splitRing', 'leadOut', 'grandSquare', 'nextSquare'].includes(call.fig) || (F.kind === 'triple' || F.kind === 'set' && F.couples !== 2) && call.fig && (FIGURES[call.fig] || {}).visit) {
        const text = `${part.name}: “${call.text}” ${['splitRing', 'leadOut', 'grandSquare', 'nextSquare'].includes(call.fig) ? 'needs a square: choose Square as the formation' : 'is for two couples facing each other'}. Dancers stand still for those ${call.beats} beats.`;
        if (!warnings.some(w => w.text === text)) warnings.push({ level: 'bad', part: part.name, text });
        call = { ...call, fig: null };
      }
      if (call.fig === 'grandSquare' && call.beats <= 20) call = { ...call, turns: 0.5 };
      if (PROPER && /^promenade(Across)?$/.test(call.fig)) call = { ...call, fig: 'coupleRound', who: call.who === 'neighbors' ? 'neighbors' : 'partners', turns: /\bhalf\b|½|1\/2|\bacross\b/i.test(call.text) ? 0.5 : call.turns || (call.beats >= 12 ? 1 : 0.5) };
      if (PROPER && call.fig === 'poussette' && call.beats >= 12 && call.turns === 0.5 && !/half|½|1\/2/i.test(call.text)) call = { ...call, turns: 1 };
      if (call.fig === 'squareThrough' && call.round && (F.kind === 'set' || F.kind === 'triple') && (call.turns > 4 || /\b(six|all|everyone|three couples)\b/i.test(call.text))) call = { ...call, fig: 'circularHey' };
      // (A made move for the eight of a square needs a square.)
      if (call.fig === 'made' && call.made.size === 8 && !sq) {
        const text = `${part.name}: “${call.text}” is for the eight dancers of a square: choose Square as the formation. Dancers stand still for those ${call.beats} beats.`;
        if (!warnings.some(w => w.text === text)) warnings.push({ level: 'bad', part: part.name, text });
        call = { ...call, fig: null };
      }
      const fig = call.fig === 'made' ? figOf(call) : FIGURES[sq && call.fig === 'longLines' ? 'forwardBack' : call.fig];
      // (Couples named by number: 1 and 3 are the heads, 2 and 4 the sides; one on its own is `couples`.)
      const byNum = sq && !F.mixer && (call.couples || couplesOf(call.text)), both = byNum && byNum.length === 2 && byNum[0] % 2 === byNum[1] % 2;
      const crew = !sq || F.mixer ? null : /^\s*(the )?(heads|head couples?)\b/i.test(call.text) || call.who === 'heads' || both && byNum[0] % 2 ? 'heads'
        : /^\s*(the )?(sides|side couples?)\b/i.test(call.text) || call.who === 'sides' || both ? 'sides' : null;
      const couples = crew === 'heads' ? [1, 3] : crew === 'sides' ? [2, 4] : byNum || null;
      let who = call.who;
      // In a proper dance, a partner balance or swing straight after the actives' contra corners is theirs too: they
      // finish the corners in the middle, facing each other (Nicole: Chorus Jig's B2 "partners balance & swing" is
      // the ones', and so is "partners balance", then "partners swing"), unless it says everyone, both couples or the
      // twos. (Only after contra corners: after the ones' half figure eight, as in Pieces of Eight, everyone swings.)
      if ((F.kind === 'longways' || F.kind === 'triple') && F.ones === -1 && F.twos === -1 && who === 'partners' && ['balance', 'swing'].includes(call.fig)
        && !/\b(?:all|every(?:one|body)|both|twos)\b/i.test(call.line || call.text || '')) {
        const i = allCalls.findIndex(q => q.src === call.src && q.text === call.text), own = call.line || call.text;
        // (Past a partner balance just before, on its own line: "partners balance", then "partners swing".)
        const before = allCalls.slice(0, Math.max(0, i)).reverse().find(q => (q.line || q.text) !== own && !(q.fig === 'balance' && q.who === 'partners'));
        if (before && before.who === 'ones' && before.fig === 'contraCorners') who = 'ones';
      }
      // An unnamed pass through right after a circle or a star goes along the set (on to new neighbors, the usual
      // progression); otherwise across, to whoever is facing you.
      if (who === 'facing') { const prev = flatPrev(); who = prev && ['circle', 'star', 'balanceRing', 'petronella'].includes(prev.fig) ? 'along' : 'across'; }
      // On a diagonal with nobody named ("pull by right diagonal"): whoever is there.
      if (call.diag && fig && fig.group === 'pair' && (!who || who === 'all')) who = 'diagonal';
      // (Two head couples facing each other pass through, star through and the like with their opposites.)
      if (couples && fig && fig.group === 'pair' && (!who || who === crew || who === 'across' || who === 'all')) who = ['passThrough', 'starThrough', 'pullBy', 'boxTheGnat', 'swatTheFlea', 'dosido', 'seesaw', 'cross', 'shoulderRound', 'handTurn'].includes(call.fig) ? 'opposites' : 'partners';
      // Turning as a couple and the like, unnamed, is danced with the one beside you ("down the hall and turn as a
      // couple": the two walking side by side).
      if (fig && fig.group === 'pair' && (!who || who === 'all') && ['turnAsCouple', 'courtesyTurn', 'butterflyWhirl', 'californiaTwirl', 'rollAway', 'halfSashay'].includes(call.fig)) who = 'beside you';
      if (fig && fig.group === 'pair' && (!who || who === 'all')) {
        who = 'partners';
        // (A pull by across the set naming nobody, as in a zipper, is with whoever is across: nothing to say.)
        if (!(call.fig === 'pullBy' && (call.zipped || /\bacross\b/i.test(call.text)))) warnings.push({ level: 'warn', text: `${part.name}: “${call.text}” doesn't say who dances it; assuming partners.` });
      }
      // Couples named by number ("1s and 3s circle left"), for sets of a fixed size.
      const nums = [...new Set([...call.text.toLowerCase().matchAll(/\b(1s|2s|3s|4s|5s|6s|ones|twos|threes|fours|fives|sixes|first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th)\b(?! corner)/g)]
        .map(m => COUPLE_NUM[m[1]]))];
      return { part, call, fig, who, crew, nums, couples };
    };
    // (Figures danced at the same time as another, "|| Men shift left", are planned the same way; see planCall.)
    const flat = dance.parts.flatMap(part => danced(part).map(call => {
      const e = entryOf(part, call);
      if (call.with) e.with = call.with.map(w => entryOf(part, { ...w, src: call.src }));
      return e;
    }));
    // A zipper (Beneficial Tradition, XYZ): pull-bys across the set and on the diagonal in turn. After one on the
    // diagonal the hands-fours are mixed up, so the next across the set is with whoever stands across from you.
    // (Its last pull by often carries the progression mark: "pull by right diagonal ⁋" is still on the diagonal.)
    for (let i = 1; i < flat.length; i++) {
      const a = flat[i - 1].call, b = flat[i].call;
      if (a.fig !== 'pullBy' || b.fig !== 'pullBy' || !(a.diag || b.diag)) continue;
      flat[i - 1].zip = flat[i].zip = true;
      if (!b.diag && a.diag) flat[i].across = true;
    }
    // (One across the set naming nobody, "pull by left across the set": whoever is across from you.)
    for (const q of flat) if (q.zip && !q.call.diag && (!q.call.who || q.call.who === 'all')) q.across = true;
    const perPass = flat.reduce((s, k) => s + k.call.beats, 0);
    // Which neighbor a figure names: "2nd neighbors" (as in 3, 33-33), or in The Caller's Box shorthand N1, N2, N3. N2 is
    // the 2nd neighbor along the set when the dance comes back to N1 later in the time through (a visit); otherwise
    // it is the next neighbors, met for good (Robins on a Wire): see NEXT_NEIGHBORS below.
    const nVisit = flat.some((q, i) => /\b(?:SR)?N[2-4]\b/.test(q.call.text) && flat.slice(i + 1).some(r => /\b(?:SR)?N1\b|\b(1st|first)\s+neighbou?rs?\b/i.test(r.call.text)));
    const ordWord = text => { const m = text.match(/\b(1st|first|2nd|3rd|4th|second|third|fourth)\s+neighbou?rs?\b/i); if (m) return m[1];
      const n = nVisit && text.match(/\b(?:SR)?N([1-4])\b/); return n ? ['1st', '2nd', '3rd', '4th'][n[1] - 1] : null; };
    // Progressing partway through (many dances do, in B2): after a figure that takes dancers on to new neighbors
    // ("pass through to new neighbors", "slide left along the set", ContraDB's ⁋ mark), or before one danced with the
    // "next neighbors", couples form new hands-fours from where they stand. Once each time through.
    const PROGRESS_AFTER = /\b(to|meet) (the |your )?(next|new)\b|⁋|\balong (the )?(set|line)\b|\bprogress/i, NEXT_NEIGHBORS = nVisit ? /\b(next|new)\s+neighbou?rs?\b/i : /\b(next|new)\s+neighbou?rs?\b|\b(?:SR)?N[2-9]\b/i;
    const SENT_ON = /\b(to|face|facing|meet) (the |your |a )?(next|new) (neighbou?r|lark|robin|gent|lady|couple|ladle|gentlespoon|line|wave|ring|star)/i;
    const regroupAfter = new Set();
    const swingSure = new Map();   // flat call index of a swing → how clear its finishing side was (see the swing figure)
    let endChange = true;
    if (F.kind === 'longways' || F.kind === 'becket') {
      // In A1 a mark on a figure that stays put ("long lines forward & back ⁋"), or a figure danced with the "new
      // neighbors", means they met at the start of the time through; only a move along the set (a slide, a slice, a
      // pass through) moves them on there.
      const along = q => ['shift', 'slice', 'passThrough', 'promenadeAround', 'zigzag'].includes(q.call.fig) || (q.call.fig === 'adjust' && q.call.onward);
      // ("... to new neighbor ⁋" as the last figure progresses at the end, as usual: it isn't a change partway through.)
      const endsWithMark = flat.length > 0 && PROGRESS_AFTER.test(flat[flat.length - 1].call.text);
      // Every mark partway through is a change of neighbors (a double progression has two: Awesome Double Progression
      // Dance's "star left 4 places ⁋" and "ones swing, end facing down ⁋"). Without marks, "... new neighbors" says where.
      // ContraDB's marks aren't a reliable count (Star Step marks its star and its last swing for one progression), so
      // several changes are read only when the dance says it progresses more than once.
      // (Words that send them on, "... face next neighbor ⁋" (The Wrong Way's petronella), count in A1 too when they
      // are the dance's only cue. With a mark or "next neighbors" later on (A Different Bride: "petronella (turn a bit
      // more to face new neighbors) ⁋ ... next neighbors balance & swing ... California twirl ⁋"), the A1 words say
      // whom they meet at the start of the time through, as before.)
      const onlyCue = i => !flat.some((r, j) => j > i && (PROGRESS_AFTER.test(r.call.text) || NEXT_NEIGHBORS.test(r.call.text)));
      // (Nor when the card's next line says so: "neighbors balance & swing ⁋", then "(0) larks find new larks".)
      const findNew = q => { const k = seq[q.call.src + 1]; return !!k && k.fig === 'cue' && /\b(find|look for|meet)\b.*\b(new|next)\b/i.test(k.text); };
      const marked = (q, i) => i < flat.length - 1 && (PROGRESS_AFTER.test(q.call.text) || SENT_ON.test(q.call.text)) && (q.part !== dance.parts[0] || along(q) || (SENT_ON.test(q.call.text) && onlyCue(i)) || (PROGRESS_AFTER.test(q.call.text) && findNew(q)));
      if (dance.twice) {
        // Two times through the tune: a change of neighbors in each, at its mark, else at its move along the set (a slice,
        // a slide), else at its end.
        const h = flat.findIndex(q => /^2/.test(q.part.name)), n = flat.length, moves = q => ['shift', 'slice', 'zigzag', 'promenadeAround'].includes(q.call.fig);
        for (const [a, b] of [[0, h], [h, n]]) {
          const at = flat.map((q, i) => i).filter(i => i >= a && i < b), k = at.find(i => PROGRESS_AFTER.test(flat[i].call.text)) ?? at.find(i => moves(flat[i])) ?? b - 1;
          if (k < n - 1) regroupAfter.add(k);
        }
        endChange = regroupAfter.size < 2;
      } else if (dance.progression > 1) {
        flat.forEach((q, i) => { if (marked(q, i)) regroupAfter.add(i); });
        endChange = endsWithMark || !regroupAfter.size;
      } else {
        // One change: at the first mark partway through, or where "next neighbors" first appear.
        // (A walk on to a new wave "with N2" (Gaye's Groove) meets the next neighbors there; a later one "with N3" is a
        // visit further on, and the dance comes back to N2.)
        const k = flat.findIndex((q, i) => marked(q, i) || (i < flat.length - 1 && q.call.fig === 'walkDiagonal' && /\bN2\b|\b(next|new)\b/i.test(q.call.text))
          || (i < flat.length - 1 && !(endsWithMark && i === flat.length - 2) && NEXT_NEIGHBORS.test(flat[i + 1].call.text) && !NEXT_NEIGHBORS.test(q.call.text)
            // (In the first part, only right after a pass through up and down the set, which is what brings them (Zombie Walk:
            // "circle left 3/4, pass through up and down, new neighbor do-si-do"); otherwise they were met at the end of the
            // time through before.)
            && (flat[i + 1].part !== dance.parts[0] || (q.call.fig === 'passThrough' && q.call.who === 'along'))
            // (Not before a walk on "to the next neighbor": that is the move on, and the change comes after it.)
            && !(marked(flat[i + 1], i + 1) && /\b(to|meet) (the |your )?(next|new)\b/i.test(flat[i + 1].call.text))));
        if (k >= 0) regroupAfter.add(k);
        // (A wave formed as the last move of the time through is formed with the new neighbors, since the next time
        // through starts in it: the hands-fours change just before.)
        else if (flat.length > 1) { const q = flat[flat.length - 1].call; if (q.fig === 'formWave' && q.form) regroupAfter.add(flat.length - 2); }
        endChange = !regroupAfter.size;
      }
      // A zipper: each pull by across the set and the one on the diagonal after it progress once ("Zipper 2" is a
      // double progression), meeting new neighbors there.
      // (Only where every diagonal goes the same way: XYZ zips back the other way in B2.)
      const zipAt = flat.map((q, i) => i).filter(i => i > 0 && flat[i].zip && flat[i].call.diag && flat[i - 1].zip && !flat[i - 1].call.diag);
      if (zipAt.length && new Set(flat.filter(q => q.zip && q.call.diag).map(q => q.call.diag)).size === 1) {
        regroupAfter.clear();
        for (const i of zipAt) if (i < flat.length - 1) regroupAfter.add(i);
        endChange = zipAt.includes(flat.length - 1) || !regroupAfter.size;
      }
      // (Followed by where everyone stands: there is no one moment when neighbors change.)
      if (opts.stand) { regroupAfter.clear(); endChange = true; }
      // (Trying another moment for the change of neighbors: see compile.)
      if (opts.forceRegroup != null) { regroupAfter.clear(); if (opts.forceRegroup >= 0) regroupAfter.add(opts.forceRegroup); endChange = !regroupAfter.size; }
    }
    // How many places the dance progresses each time through: one for each change of neighbors (or as the dance says,
    // if more), and how far each change takes a couple waiting at the end.
    const changes = regroupAfter.size + (endChange ? 1 : 0), step = opts.stand ? 2 : Math.max(dance.progression, changes) / Math.max(1, changes); let nProg = opts.stand ? opts.places || 1 : Math.max(dance.progression, changes);
    const firstChange = regroupAfter.size ? Math.min(...regroupAfter) : -1;
    // A dance with a chain along the set (2nd or 3rd neighbors, as in 3, 33-33): couples waiting at the ends switch
    // sides quickly, while the 1st neighbors balance, so the chain can reach them on their new sides.
    const alongSet = F.kind === 'longways' && flat.some(q => /^(2nd|3rd|4th|second|third|fourth)$/i.test(ordWord(q.call.text) || ''));
    const crossBeats = Math.min(alongSet ? 4 : 8, perPass);

    // Everything about one time through that doesn't change call to call: its groups, who is out, which
    // way "in" is for each dancer, and the waiting couples' paths. A waiting couple moves at the start of its
    // wait to where the role it comes back in as stands:
    // - longways: partners trade sides (none in proper). Where the ones stand below the twos, the couple
    //   also lets the next couple past, moving two places toward the set.
    // - Becket: the couple crosses the set together, diagonally one place.
    // - triple minor: a couple reaching the bottom as ones comes back in as a two after one wait; a couple
    //   reaching the top waits out twice and comes back in as ones.
    // - four facing four: a line at the end turns around (each couple turning as a couple) and comes back in.
    const roundTheSet = flat.some(q => q.call.fig === 'promenadeAround');
    const cornersByRole = call => call.fig === 'contraCorners' && (call.who === 'larks' || call.who === 'robins');
    // A waiting couple's way from where they stand to `to` over `beats`: partners trading places pass by the right;
    // otherwise they move as a couple, the point between them travelling while the pair turns together counter-clockwise
    // (like a courtesy turn), so they arrive side by side without crossing paths. They end facing as `to` says (or in).
    const couplePath = (o, from, to, beats) => {
      const { lark, robin } = o.couple, out = {};
      if (dist(from[lark], to.robin) < 0.15 && dist(from[robin], to.lark) < 0.15 && F.kind !== 'f4f') {
        FIGURES.pullBy.plan([from[lark], from[robin]], { hand: 'R' }, { p: P, cx: o.cx }).forEach((f, i) => {
          out[o.couple[['lark', 'robin'][i]]] = turnAtEnd(f, faceInFrom(f(1), o.cx), beats);
        });
        return out;
      }
      const m0 = mid(from[lark], from[robin]), m1 = mid(to.lark, to.robin);
      const v0 = { x: from[lark].x - m0.x, y: from[lark].y - m0.y }, v1 = { x: to.lark.x - m1.x, y: to.lark.y - m1.y };
      let turn = wrap(Math.atan2(v1.y, v1.x) - Math.atan2(v0.y, v0.x));
      if (Math.abs(Math.abs(turn) - Math.PI) < 0.01) turn = Math.PI;
      const r1 = Math.hypot(v1.x, v1.y) / (Math.hypot(v0.x, v0.y) || 1);   // (closing up or opening out as they go)
      for (const [id, sign] of [[lark, 1], [robin, -1]]) {
        const d = from[id], f0 = o.facing != null ? o.facing : d.a == null ? faceInFrom(d, o.cx) : d.a;
        const f = u => { const s = mj(u), th = turn * s, m = { x: lerp(m0.x, m1.x, s), y: lerp(m0.y, m1.y, s) };
          const g = lerp(1, r1, s), vx = g * sign * (v0.x * Math.cos(th) - v0.y * Math.sin(th)), vy = g * sign * (v0.x * Math.sin(th) + v0.y * Math.cos(th));
          return { x: m.x + vx, y: m.y + vy, a: f0 + th }; };
        const e = to[id === lark ? 'lark' : 'robin'];
        out[id] = F.kind === 'f4f' ? f : turnAtEnd(f, e.a != null ? e.a : faceInFrom(e, o.cx), beats);
      }
      return out;
    };
    // Stepping in from where they wait: each walks straight to their place, turning to face in as they arrive.
    const stepInPath = (o, park, to) => {
      const out = {};
      for (const r of ['lark', 'robin']) {
        const p = park[r], e = to[r], a1 = e.a != null ? e.a : faceInFrom(e, o.cx) ?? p.a;
        out[o.couple[r]] = u => { const s = mj(u); return { x: lerp(p.x, e.x, s), y: lerp(p.y, e.y, s), a: lerpAngle(p.a, a1, mj((u - 0.35) / 0.65)) }; };
      }
      return out;
    };
    // ---------- Following people by where they stand (compile's `stand`) ----------
    // A Becket set as a ring of places: up one side and down the other, the way the first diagonal carries people. Each
    // couple's place is a number round it, in dancers' widths: two for each couple, so half-way places (between two
    // couples) are odd numbers, and the two places just beyond the ends of the lines are where couples wait.
    const standFrom = opts.stand ? flat.findIndex(q => q.call.diag && q.fig && q.fig.group === 'four') : -1, standDir = opts.stand && flat[standFrom].call.diag === 'R' ? -1 : 1;
    const standOut = [];   // for each line: the middles of its top and bottom rows at the start
    const homeOf = (id, q) => ({ line: dancers.find(d => d.id === id).line, side: q.x < lineCx[id] ? -1 : 1, y: q.y + (id.endsWith('L') ? 1 : -1) * (q.x < lineCx[id] ? -0.5 : 0.5) * P.neighborGap });
    const rowsOf = line => standOut[line] || (standOut[line] = (() => { const ys = couples.filter(c => c.line === line).map(c => (start[c.lark].y + start[c.robin].y) / 2); return { top: Math.max(...ys), bot: Math.min(...ys) }; })());
    const ringAt = h => { const g = P.neighborGap, { top, bot } = rowsOf(h.line); return h.side === -standDir ? (h.y - bot) / g : (2 * top - bot - h.y) / g + 2; };
    const ringLen = line => { const { top, bot } = rowsOf(line); return 2 * (top - bot) / P.neighborGap + 4; };
    const ringPlace = (line, s) => {
      const g = P.neighborGap, { top, bot } = rowsOf(line), len = ringLen(line), half = len / 2;
      s = ((s % len) + len) % len; if (s > len - 1.4) s -= len;
      const up = s < half - 1.4, y = up ? bot + s * g : 2 * top - bot - (s - 2) * g;
      return { line, side: up ? -standDir : standDir, y, out: y > top + 0.4 * g && !up || y < bot - 0.4 * g && up };
    };
    // Everyone standing beside someone of the other role on their side of the set, robin on the lark's right, as a couple.
    const sideBySides = from => {
      const out = [];
      for (const d of dancers) if (d.role === 'lark') {
        const h = homeOf(d.id, from[d.id]);
        const r = dancers.filter(e => e.role === 'robin' && e.line === d.line).map(e => ({ e, k: homeOf(e.id, from[e.id]) })).filter(q => q.k.side === h.side && Math.abs(q.k.y - h.y) < 0.3 * P.neighborGap)[0];
        if (r) out.push({ lark: d.id, robin: r.e.id, line: d.line, side: h.side, y: (h.y + r.k.y) / 2 });
      }
      return out;
    };
    // The hands-fours for the next move: each couple with the one straight across, or, for a move on a diagonal, the one
    // a couple's width along on that side. Couples waiting at the ends are in it as soon as somebody is there for them.
    const standPass = (base, from, q) => {
      const halves = sideBySides(from), off = q.call.diag && q.fig && q.fig.group === 'four' ? (q.call.diag === 'L' ? 2 : -2) * P.neighborGap : 0, groups = [], inFn = {};
      const couple = id => couples.find(c => c.lark === id || c.robin === id);
      for (const a of halves) if (a.side < 0) {
        const b = halves.find(h => h.side > 0 && h.line === a.line && Math.abs(h.y - a.y - off) < 0.3 * P.neighborGap); if (!b) continue;
        const [one, two] = F.becket < 0 ? [a, b] : [b, a], members = [couple(one.lark), couple(two.lark)];
        groups.push({ line: a.line, cx: lines[a.line].cx, cy: (a.y + b.y) / 2, ids: { L1: one.lark, R1: one.robin, L2: two.lark, R2: two.robin }, members, ones: members[0], twos: members[1], frame: null, toward: {} });
      }
      for (const d of dancers) inFn[d.id] = p => faceInFrom(p, lineCx[d.id]);
      return { ...base, groups, outs: [], cross: {}, inFn, standing: true };
    };
    // Partners balancing and swinging at the end of it, wherever they are: every couple, finishing on the side they are
    // on, half-way between them where the dance has left them a place apart (Penguin Pam: the robins have gone one
    // couple further than the larks, so they meet in the middle).
    const standPartners = from => couples.map(c => {
      const a = ringAt(homeOf(c.lark, from[c.lark])), len = ringLen(c.line); let gap = ringAt(homeOf(c.robin, from[c.robin])) - a; gap -= len * Math.round(gap / len);
      const to = ringPlace(c.line, a + gap / 2);
      return { ids: [c.lark, c.robin], cx: lines[c.line].cx, far: Math.abs(gap) > 2.5, slot: { x: lines[c.line].cx + to.side * P.partnerGap / 2, y: to.y }, right: to.side > 0 };
    });
    const near2 = (from, o, at) => dist(from[o.couple.lark], at.lark) < 0.08 && dist(from[o.couple.robin], at.robin) < 0.08;
    const startPass = (from, t0, midway, prev, stay, groupFrom) => {
      const before = prev && !opts.stand && new Set(prev.groups.flatMap(g => g.members.flatMap(a => g.members.filter(b => b !== a).map(b => a.id + '|' + b.id))));
      const toward = prev ? Object.assign({}, ...prev.groups.map(g => g.toward || {})) : {};
      const wasAt = prev ? Object.fromEntries(prev.groups.flatMap(g => g.members.map(c => [c.id, g.cy]))) : {};
      // (Followed by where they stand: a couple's role is the side they're on; one beyond the end of the lines waits there.)
      if (opts.stand) { prev = null; for (const c of couples) {
        const a = ringAt(homeOf(c.lark, from[c.lark])), len = ringLen(c.line); let gap = ringAt(homeOf(c.robin, from[c.robin])) - a; gap -= len * Math.round(gap / len);
        const at = ringPlace(c.line, a + gap / 2), ones = at.side === Math.sign(F.becket);
        c.role = ones !== at.out ? 'ones' : 'twos'; c.waiting = false; c.standAt = a + gap / 2; } }
      const { groups, outs } = formGroups(couples, lines, groupFrom || from, P, F, midway, midway && roundTheSet, before, stay, toward, wasAt);
      // (Staying with the same neighbors, couples keep the direction they had when they met them.)
      if (stay) for (const g of groups) for (const c of g.members) if (toward[c.id] !== undefined && before.has(g.members.map(m => m.id).join('|'))) g.toward[c.id] = toward[c.id];
      for (const g of groups) for (const m of g.members) m.waiting = false;
      const cross = {}, inFn = {};
      for (const g of groups) for (const id of Object.values(g.ids)) {
        if (g.faceIn) inFn[id] = () => g.faceIn[id];
        else if (g.center) inFn[id] = q => angleTo(q, g.center);
        else if (g.frame) inFn[id] = q => (toLocal(g.frame, q).x > 0 ? Math.PI : 0) + g.frame.th;
        else if (F.grid) inFn[id] = q => faceInFrom(q, g.cx);
      }
      for (const o of outs) {
        const c = o.couple, { lark, robin } = c, ctx = { p: P, cx: o.cx };
        // Dancers' experience (Settings): below 75% they don't know a couple reaching the top of a triple minor waits twice.
        const xp = P.experience ?? 1, longSet = F.kind === 'longways' || F.kind === 'becket';
        o.flips = F.kind !== 'triple' || c.role === 'ones' || c.waits + 1 >= 2 || xp < 0.75;
        const next = o.flips ? (c.role === 'ones' ? 'twos' : 'ones') : c.role;
        // Waiting out at an end (Ryan), a couple gets out of the way (see `park` below). (A couple already waiting there works
        // out its place from where it stood when it went out.)
        // (A couple at the top of a triple minor that waits again before coming back in stands where it is.)
        const parks = (longSet || (F.kind === 'triple' && o.flips)) && xp >= 0.5 && !roundTheSet;
        const already = c.waiting; c.waiting = true;
        if (!already || c.homeY == null) c.homeY = (from[lark].y + from[robin].y) / 2;
        const y0 = parks ? c.homeY : (from[lark].y + from[robin].y) / 2;
        let to, farther = null;
        if (F.kind === 'sicilian' && lines[c.line].center) {
          // A Sicilian circle has no ends either: a couple not facing another couple waits where they are, facing
          // into the circle (rather than being sent to the end of a line that isn't there).
          const ctr = lines[c.line].center;
          to = { lark: { ...from[lark], a: angleTo(from[lark], ctr) }, robin: { ...from[robin], a: angleTo(from[robin], ctr) } };
        } else if (F.kind === 'square') {
          // Squares have no ends: a couple not in a place just waits where they are, facing the nearest square.
          const sq = lines.reduce((b, q) => (dist(q.center, from[lark]) < dist(b.center, from[lark]) ? q : b));
          to = { lark: { ...from[lark], a: angleTo(from[lark], sq.center) }, robin: { ...from[robin], a: angleTo(from[robin], sq.center) } };
          for (const id of [lark, robin]) inFn[id] = q => angleTo(q, sq.center);
        } else if (F.kind === 'tempest') {
          // At the bottom the ones' line splits into side couples (twos); at the top side couples join into a line (ones).
          const side = Math.sign((from[lark].x + from[robin].x) / 2 - o.cx) || 1;
          to = tempestPlaces(next, side, o.cx, y0, P);
          for (const id of [lark, robin]) inFn[id] = () => to.lark.a;
        } else if (F.kind === 'f4f') {
          // Ones' lines face down and twos' up; the line turns around to face back into the set.
          const facing = c.role === 'ones' ? -Math.PI / 2 : Math.PI / 2;
          to = { lark: { x: from[robin].x, y: from[robin].y, a: facing + Math.PI }, robin: { x: from[lark].x, y: from[lark].y, a: facing + Math.PI } };
          o.facing = facing;
          for (const id of [lark, robin]) inFn[id] = () => null;
        } else {
          const shift = !o.flips ? 0 : F.kind === 'becket' ? (next === 'ones' ? -1 : 1) * P.neighborGap
            : F.kind === 'longways' && F.twosAt > 0 ? (next === 'ones' ? -2 : 2) * P.neighborGap : 0;
          to = couplePlaces(F, next, o.cx, y0 + shift, P);
          // Becket (Ryan: "often on a diagonal, but not always"): rather than assume, look at the dance. The waiting
          // couple takes the place of the couple of their new role in the hands-four nearest them, one place further
          // toward the end: just where the couple arriving at the end (moving one place) will look for them, standing
          // and facing as the dancers in the middle do at this moment (on the diagonal, across, or wherever).
          const ref = (F.kind === 'becket' || F.kind === 'longways') && o.flips ? groups.filter(g => g.line === c.line).sort((a, b) => Math.abs(a.cy - y0) - Math.abs(b.cy - y0))[0] : null;
          const R = ref && ref.members.find(q => q.role === next);
          if (R) {
            // (Only an expert knows how far each change takes them in a double or triple progression; others go a place.)
            const dy = (Math.sign(y0 - ref.cy) || 1) * (xp >= 1 ? step : 1) * P.neighborGap;
            to = { lark: { ...from[R.lark], y: from[R.lark].y + dy }, robin: { ...from[R.robin], y: from[R.robin].y + dy } };
            farther = { lark: { ...to.lark, y: to.lark.y + dy }, robin: { ...to.robin, y: to.robin.y + dy } };
          }
          // Less experienced dancers waiting at the end: a beginner (25%) just switches sides, the improper rule of thumb;
          // a clueless dancer (under 25%) stands where they are.
          if (longSet && xp < 0.5) to = xp < 0.25 ? { lark: { ...from[lark] }, robin: { ...from[robin] } }
            : { lark: { ...from[lark], x: 2 * o.cx - from[lark].x }, robin: { ...from[robin], x: 2 * o.cx - from[robin].x } };
        }
        // Waiting out at an end, a couple gets out of the way of the hands-four beside them (Ryan): a little beyond where
        // they come back in, side by side facing into the set (down the hall at the top, up it at the bottom), each dancer
        // on the side of the set they come back in on (partners one above the other on one side, as in a Becket set,
        // stand as a couple does, the robin on the lark's right). They walk into their place about 4 beats before they're
        // needed (see timeWaits). (Staying with the same neighbors partway through, a couple already waiting keeps the
        // place it was going to.)
        if (parks) {
          if (already && stay && c.backTo) to = c.backTo;
          c.backTo = o.to = to;
          const ln = dancers.filter(q => q.line === c.line && q.id !== lark && q.id !== robin);
          o.outward = Math.sign(y0 - ln.reduce((s, q) => s + from[q.id].y, 0) / Math.max(1, ln.length)) || 1;
          continue;
        }
        // (Couples that don't get out of the way: those in a dance that promenades round the set.)
        // A dance that changes neighbors partway through counts its time through from there: at the start of the
        // time through a Becket couple already waiting stays where it is (it went to its place when it started waiting).
        // (In a dance that changes neighbors partway through, where to go is worked out when they start waiting,
        // from how the dancers stand at that changeover; they go there during the next progression, arriving as
        // their new neighbors do, at the start of the next time through.)
        // (If their spot is free already they go straight there; if dancers still stand in it, they go during the
        // next progression, arriving as their new neighbors do.)
        // (Waiting for their spot to be free, partway through a dance, takes an experienced dancer: 75%.)
        if (longSet && regroupAfter.size && xp >= 0.75) {
          const taken = spot => Object.keys(from).some(id => id !== lark && id !== robin && [spot.lark, spot.robin].some(q => dist(from[id], q) < P.bodyGap + 0.25));
          // (Or dancers walk on into it later in the time through, as in Gaye's Groove's visit to N3.)
          const busy = midway && (taken(to) || flat.slice(firstChange + 1).some(e => e.call.fig === 'walkDiagonal'));
          // (Meanwhile they wait a place further out, clear of the couple still standing there, as Butter's couples
          // out at the top do after the slide left; at the next progression they step along into their place.)
          // (Not when the change comes with no beats to step along in: "(0) slide left along set ⁋".)
          const toChange = flat.slice(0, firstChange + 1).reduce((n, e) => n + e.call.beats, 0);
          if (midway && busy) { c.waitTo = o.later = to; if (farther && !taken(farther) && toChange >= 1) to = farther; } else if (midway) { c.waitTo = null; o.crossNow = true; }
          // (Stepping along into their place, they arrive with everyone else: by the time the dance changes neighbors.)
          else if (already && c.waitTo) { to = c.waitTo; o.beats = Math.min(crossBeats, toChange) || crossBeats; }
          else if (already) { o.to = { lark: { ...from[lark] }, robin: { ...from[robin] } }; continue; }
        }
        // A dance that progresses by promenading round the set: the waiting couple turns round where they stand
        // when the others promenade (see planCall), to face back into the set.
        if (roundTheSet && F.kind === 'longways') {
          const m = mid(from[lark], from[robin]), w = dist(from[lark], from[robin]) / 2, ln = dancers.filter(q => q.line === c.line);
          const F1 = ln.reduce((sum, q) => sum + from[q.id].y, 0) / ln.length > m.y ? Math.PI / 2 : -Math.PI / 2, r = F1 - Math.PI / 2;
          o.to = { lark: { x: m.x - w * Math.cos(r), y: m.y - w * Math.sin(r), a: F1 }, robin: { x: m.x + w * Math.cos(r), y: m.y + w * Math.sin(r), a: F1 } };
          continue;
        }
        o.to = to;
        if (dist(from[lark], to.lark) < 0.05 && dist(from[robin], to.robin) < 0.05) continue;
        Object.assign(cross, couplePath(o, from, to, o.beats || crossBeats));
      }
      // Where each couple getting out of the way waits: beyond their place and beyond any other couple waiting at that
      // end (a triple minor can have two), side by side facing into the set.
      for (const o of outs) {
        if (!o.outward) continue;
        const { to, outward } = o, others = outs.filter(q => q !== o && q.couple.line === o.couple.line && (q.outward || 0) !== -outward);
        const ys = [to.lark.y, to.robin.y, ...others.flatMap(q => [from[q.couple.lark].y, from[q.couple.robin].y, ...(q.to ? [q.to.lark.y, q.to.robin.y] : [])])]
          .filter(y => (y - (to.lark.y + to.robin.y) / 2) * outward > -0.3);
        const edge = outward > 0 ? Math.max(...ys) : Math.min(...ys), a = outward > 0 ? -Math.PI / 2 : Math.PI / 2;
        const yp = edge + outward * 0.6 * P.neighborGap, cxp = (to.lark.x + to.robin.x) / 2, w = 0.35;
        // (Each on the side of the set they come back in on; partners one above the other stand with the robin on the lark's right.)
        const lx = Math.abs(to.lark.x - to.robin.x) > 0.3 ? Math.sign(to.lark.x - to.robin.x) : -Math.sin(a);
        o.park = { lark: { x: cxp + lx * w, y: yp, a }, robin: { x: cxp - lx * w, y: yp, a } };
      }
      // Neighbors along the set ("1st, 2nd, 3rd neighbors", as in 3, 33-33): your 1st neighbor is your hands-four
      // neighbor beside you on your side; your 2nd and 3rd are the next dancers of their role along your side, on past
      // your 1st (only dancers in a hands-four: couples waiting at the ends are out of it).
      const nth = {};
      if (F.kind === 'longways') {
        const inSet = new Set(groups.flatMap(g => Object.values(g.ids)));
        for (const g of groups) { const { L1, R1, L2, R2 } = g.ids; if (!L2) continue;
          for (const [a, b] of [[L1, R2], [L2, R1], [R2, L1], [R1, L2]]) {
            const A = from[a], B = from[b], dir = Math.sign(B.y - A.y), other = a.endsWith('L') ? 'R' : 'L';
            if (Math.abs(A.x - B.x) > 0.3 || !dir) continue;
            nth[a] = dancers.map(d => d.id).filter(id => inSet.has(id) && id.endsWith(other) && Math.abs(from[id].x - A.x) < 0.3 && (from[id].y - A.y) * dir > 0.05)
              .sort((p, q) => Math.abs(from[p].y - A.y) - Math.abs(from[q].y - A.y));
          }
        }
      }
      return { groups, outs, cross, inFn, t0, nth, from0: from };
    };

    // A chain along the set ("1st neighbors pull by right, 2nd neighbors pull by left, 3rd neighbors box the gnat", as in
    // 3, 33-33): followed the way dancers follow it, rather than by counting. The dancers of each line stand in one loop:
    // down one side of the set and up the other, so a dancer reaching an end with nobody further along their side wraps
    // round it and takes hands with whoever is at the end of the other side, across the set (often their partner: in a
    // chain a partner can be a neighbor too; Ryan, December 2026). Couples waiting at the ends are in the loop. From the
    // start of the time through, each dancer's place in the loop and the way they're going round it: they set off toward
    // their 1st neighbor; a pull by passes them on, a box the gnat swaps them and turns everyone back the way they came;
    // at each later step two dancers of opposite roles, next to each other in the loop and coming toward each other,
    // take hands. null: the moves since the start of the time through aren't a chain, so it can't be followed.
    const chainPairs = (k, pass) => {
      if (!pass.from0 || F.kind !== 'longways' || pass.k0 == null || k < pass.k0) return null;
      const waiting = new Set(pass.outs.flatMap(o => [o.couple.lark, o.couple.robin])), loops = [], dir = {};
      // (Couples waiting at the ends join from where they go to wait, across the set from where they were.)
      const from = { ...pass.from0 };
      for (const o of pass.outs) if (o.to) { from[o.couple.lark] = o.to.lark; from[o.couple.robin] = o.to.robin; }
      const first = {};
      for (const g of pass.groups) { const { L1, R1, L2, R2 } = g.ids; if (!L2) continue; for (const [a, b] of [[L1, R2], [L2, R1]]) if (Math.abs(from[a].x - from[b].x) < 0.3) { first[a] = b; first[b] = a; } }
      for (const L of lines) {
        const inLine = dancers.map(d => d.id).filter(id => (first[id] || waiting.has(id)) && lines.reduce((b, M) => (Math.abs(M.cx - from[id].x) < Math.abs(b.cx - from[id].x) ? M : b)) === L);
        if (!inLine.length) continue;
        const side = id => (from[id].x > L.cx ? 1 : -1), ys = inLine.map(id => from[id].y), mid = (Math.min(...ys) + Math.max(...ys)) / 2;
        // (Round the loop: down the +x side, top to bottom, then up the -x side, bottom to top. A dancer's way round is +1
        // going that way, -1 the other; waiting dancers face into the set.)
        const loop = [...inLine.filter(id => side(id) > 0).sort((a, b) => from[b].y - from[a].y), ...inLine.filter(id => side(id) < 0).sort((a, b) => from[a].y - from[b].y)];
        for (const id of loop) { const up = first[id] ? Math.sign(from[first[id]].y - from[id].y) : Math.sign(mid - from[id].y) || 1; dir[id] = side(id) > 0 ? -up : up; }
        loops.push(loop);
      }
      const role = id => id.slice(-1), ordOf = q => ordWord(q.call.text);
      const step = (q, apply) => {
        const fig = q.call.fig, ord = ordOf(q), moves = fig === 'pullBy' || fig === 'boxTheGnat';
        const pairs = new Map(), swaps = [];
        for (const loop of loops) {
          const n = loop.length, at = i => loop[(i + n) % n];
          if (!ord || /^(1st|first)$/i.test(ord)) { for (let i = 0; i < n; i++) { const a = loop[i], b = first[a]; if (b && (at(i + 1) === b || at(i - 1) === b)) { pairs.set(a, b); if (at(i + 1) === b) swaps.push([loop, i]); } } }
          else if (n > 2) for (let i = 0; i < n; i++) { const a = loop[i], b = at(i + 1); if (role(a) !== role(b) && dir[a] > 0 && dir[b] < 0 && !pairs.has(a) && !pairs.has(b)) { pairs.set(a, b); pairs.set(b, a); swaps.push([loop, i]); } }
          // At the box the gnat everyone turns back the way they came, those waiting for it too.
          if (apply && fig === 'boxTheGnat') for (const id of loop) dir[id] = -dir[id];
        }
        if (apply && moves) for (const [loop, i] of swaps) { const j = (i + 1) % loop.length; [loop[i], loop[j]] = [loop[j], loop[i]]; }
        return pairs;
      };
      for (let j = pass.k0; j < k; j++) {
        const q = flat[j], fig = q.call.fig;
        if (!(fig === 'balance' || ((fig === 'pullBy' || fig === 'boxTheGnat') && /neighbou?rs?|\bN[1-9]?\b/i.test(q.call.text)))) return null;   // not a chain
        step(q, true);
      }
      return step(flat[k], false);
    };

    // Plan one call: a path for every dancer. `notes` collects anything odd about where dancers start.
    // A set of a fixed size: figures for four go to the named pair of couples, or to each hands-four from the top
    // (1s with 2s, 3s with 4s, ...); circles and the like likewise, unless the whole set is meant.
    const setPlans = (g, e) => {
      const { call, fig, who, nums } = e, n = Object.keys(g.ids).length / 2, L = c => g.ids['L' + c], R = c => g.ids['R' + c];
      const ok = c => c >= 1 && c <= n, pairs = (nums.length === 2 && nums.every(ok) ? [nums] : [[1, 2], [3, 4], [5, 6]]).filter(q => q.every(ok));
      // In a three-couple set, corners count from the middle couple: the middle robin's first corner is the
      // lark above her, the middle lark's is the robin below him; second corners are the other diagonals.
      const mid3 = n === 3 && nums.length !== 2;
      const plan = (ids, idmap = g.ids) => ({ ids, frame: null, idmap, p: { ...P, ringOpen: true } });
      const all0 = [...Array(n).keys()].map(i => i + 1);
      if (fig.group === 'four') {
        // (A cast is with whoever is next to them, up or down, wherever the couples have got to.)
        if (call.fig === 'castOff' && n > 2) {
          const a = nums.find(ok) || 1, y = c => mid(e.from[L(c)], e.from[R(c)]).y, up = call.up || call.up == null && a === n, b = all0.filter(c => c !== a && (up ? y(c) > y(a) : y(c) < y(a))).sort((p, q) => Math.abs(y(p) - y(a)) - Math.abs(y(q) - y(a)))[0];
          return b ? [{ ...plan([L(a), R(a), L(b), R(b)], { L1: L(a), R1: R(a), L2: L(b), R2: R(b) }), act: { who: 'ones', up } }] : [];
        }
        const whole = fig.whole || WHOLE_SET.has(call.fig) || n <= 2 || /\b(six|eight|ten|twelve|everyone|all)\b/i.test(call.text);
        const three = call.fig === 'heyThree' || call.fig === 'crossoverMirrorHey' || call.fig === 'contraCorners';
        if (three || (fig.any && (whole || nums.length > 2))) {
          const cs = three ? (nums.length >= 3 ? nums.slice(0, 3) : [1, 2, 3]).filter(ok) : whole ? [...Array(n).keys()].map(i => i + 1) : nums.filter(ok);
          return [plan(cs.flatMap(c => [L(c), R(c)]))];
        }
        return pairs.map(([a, b]) => plan([L(a), R(a), L(b), R(b)], { L1: L(a), R1: R(a), L2: L(b), R2: R(b) }));
      }
      const all = [...Array(n).keys()].map(i => i + 1);
      switch (who) {
        case 'ones': case 'twos': case 'threes': case 'fours': return ok(COUPLE_NUM[who]) ? [plan([L(COUPLE_NUM[who]), R(COUPLE_NUM[who])])] : [];
        case 'neighbors': if (PROPER) return pairs.flatMap(([a, b]) => [plan([L(a), L(b)]), plan([R(a), R(b)])]);   // falls through otherwise
        case 'corners': case 'opposites': return pairs.flatMap(([a, b]) => [plan([L(a), R(b)]), plan([L(b), R(a)])]);
        case 'firstCorners': return mid3 ? [plan([L(1), R(2)]), plan([L(2), R(3)])] : pairs.map(([a, b]) => plan([L(a), R(b)]));
        case 'secondCorners': return mid3 ? [plan([R(1), L(2)]), plan([R(2), L(3)])] : pairs.map(([a, b]) => plan([R(a), L(b)]));
        case 'larks': return pairs.map(([a, b]) => plan([L(a), L(b)]));
        case 'robins': return pairs.map(([a, b]) => plan([R(a), R(b)]));
        case 'sameRole': return pairs.flatMap(([a, b]) => [plan([L(a), L(b)]), plan([R(a), R(b)])]);
        default: return (nums.length && nums.every(ok) ? nums : all).map(c => plan([L(c), R(c)]));
      }
    };
    // In a square, "across the set" is across the square, and a place is a couple's spot around it.
    const ringP = sq => ({ ...P, partnerGap: 2 * sq.R });
    const hasSlot = p => F.grid && lines.some(sq => [1, 2, 3, 4].some(n => dist(slotPlaces(sq, n, P).mid, p) < 0.3));
    // Planning a figure: with others danced at the same time ("Women balance the wave || Men shift left"), each is
    // planned from where everyone stands, and each dancer dances the one that names them (larks, robins, ones,
    // twos); one that names nobody in particular is danced by whoever it moves. Everyone else dances the first.
    // Where a waiting couple's dancer is at time t: still where they stand, getting out of the way, waiting, or stepping in.
    const waitPose = (o, id, t) => {
      const { cross: c, stepIn: s } = o;
      if (s && t >= s.s0) return s.f[id](clamp01((t - s.s0) / (s.s1 - s.s0)));
      if (c && t >= c.s0) return c.f[id](clamp01((t - c.s0) / (c.s1 - c.s0)));
      return (c || s).f[id](0);
    };
    // The "temporary hands-fours" of a figure, for the page to outline: who it has dancing together. A hands-four whose
    // dancers all stay within it (each with their own, or some standing by) is that hands-four; where dancers reach
    // into another (a visit to the 2nd neighbors, a diagonal, a wave across two hands-fours) the fours are the ones they
    // make there, and pairs dancing with someone outside their own hands-four go with the nearest such pair.
    // (Whole-set figures, like long lines, and anything larger than a hands-four keep the hands-fours as they are.)
    // (Hands held across hands-fours, as in a wave with the 3rd neighbors, say who is together better than the figure.)
    const FOUR_REACH = 2, FOUR_SPAN = 3.4;   // (m: dancers further than this from everyone else in a group aren't dancing with it)
    // Split some dancers into lots dancing near each other (each within `reach` of another in the same lot at the start,
    // middle or end of the figure: `at` is where everyone is at those moments).
    const nearby = (ids, at, reach) => {
      const lots = [], close = (a, b) => at.some(q => dist(q[a], q[b]) < reach);
      for (const id of ids) {
        const near = lots.filter(l => l.some(o => close(o, id))), lot = [id, ...near.flat()];
        for (const l of near) lots.splice(lots.indexOf(l), 1);
        lots.push(lot);
      }
      return lots;
    };
    const foursOf = (planned, holds, pass, at) => {
      const from = at[at.length - 1];
      const home = {}; for (const g of pass.groups) for (const id of Object.values(g.ids)) home[id] = g;
      const held = holds.filter(h => h.b != null && !h.center && h.fig !== 'longLines').map(h => [h.a, h.b]);
      const together = held.some(([a, b]) => home[a] && home[b] && home[a] !== home[b]) ? held : [...planned, ...held];
      const root = {}, find = a => (root[a] === undefined || root[a] === a ? a : (root[a] = find(root[a])));
      for (const set of together) for (const id of set.slice(1)) { const x = find(set[0]), y = find(id); if (x !== y) root[x] = y; }
      const comps0 = {}; for (const set of together) for (const id of set) (comps0[find(id)] = comps0[find(id)] || new Set()).add(id);
      // (A figure can name two couples whose dancers are in different places, as when larks and robins meet their 3rd
      // neighbors at opposite ends: each lot standing together is its own group, not one spread across the set.)
      const comps = {}; let nc = 0;
      for (const set of Object.values(comps0)) for (const part of nearby([...set], at, FOUR_REACH)) comps[nc++] = new Set(part);
      const compOf = {}; for (const set of Object.values(comps)) for (const id of set) compOf[id] = set;
      const out = [], placed = new Set(), loose = [];
      for (const g of pass.groups) {
        const ids = Object.values(g.ids), mine = new Set(ids);
        const reach = ids.some(id => compOf[id] && [...compOf[id]].some(o => !mine.has(o)));
        if (!reach || g.longSet || g.center) { if (!g.longSet) { out.push(ids); ids.forEach(id => placed.add(id)); } }
      }
      for (const c of Object.values(comps)) {
        // (A couple waiting out at an end joins in when someone in the set dances with them, as with 3rd neighbors in a short set.)
        const ids = [...c].some(id => home[id]) ? [...c].filter(id => !placed.has(id)) : [];
        if (!ids.length) continue;
        if (ids.length >= 3 && ids.length <= 6) { out.push(ids); ids.forEach(id => placed.add(id)); } else loose.push(ids);
      }
      // (Pairs on their own, nearest first.)
      const mid = ids => ({ x: ids.reduce((s, id) => s + from[id].x, 0) / ids.length, y: ids.reduce((s, id) => s + from[id].y, 0) / ids.length });
      const smalls = loose.filter(ids => ids.length <= 2 && ids.every(id => !placed.has(id)));
      const options = smalls.flatMap((a, i) => smalls.slice(i + 1).map(b => [a, b, dist(mid(a), mid(b))])).sort((x, y) => x[2] - y[2]);
      const used = new Set();
      for (const [a, b, d] of options) if (!used.has(a) && !used.has(b) && d < 2.5 * P.neighborGap) { used.add(a); used.add(b); out.push([...a, ...b]); [...a, ...b].forEach(id => placed.add(id)); }
      // Anyone left (standing by while their hands-four reaches out): with whoever of their own hands-four is left.
      for (const g of pass.groups) { const rest = Object.values(g.ids).filter(id => !placed.has(id)); if (rest.length && !g.longSet) { out.push(rest); rest.forEach(id => placed.add(id)); } }
      // (Nothing stretched along the set: a long wave down the middle, or a pull by on a long diagonal, isn't a
      // hands-four, so it isn't outlined, as long lines aren't. A hands-four as it stands, or a square, always is.)
      const span = ids => Math.max(...at.map(q => Math.max(...ids.flatMap(a => ids.map(b => dist(q[a], q[b]))))));
      const homes = new Set(pass.groups.map(g => Object.values(g.ids).sort().join()));
      return out.filter(ids => homes.has(ids.slice().sort().join()) || span(ids) <= FOUR_SPAN);
    };
    const planCall = (k, from, pass, t0) => {
      const e = flat[k], main = planOne(k, from, pass, t0, e);
      if (!e.with) return main;
      for (const w of e.with) {
        if (!w.fig) continue;
        const sub = planOne(k, from, pass, t0, w), role = { larks: 'L', robins: 'R' }[w.who], num = { ones: '1', twos: '2' }[w.who];
        const moved = (fns, id) => [0.25, 0.5, 0.75, 1].some(u => dist(fns[id](u), from[id]) > 0.05);
        const mine = id => (role ? id.endsWith(role) : num ? pass.groups.some(g => Object.entries(g.ids).some(([key, v]) => v === id && key[1] === num))
          : moved(sub.fns, id) && !moved(main.fns, id));
        // A slide along the set danced by the same dancers as the figure ("butterfly whirl || shift left"): they do
        // both, dancing the figure as they travel.
        if (w.call.fig === 'shift' && !role && !num) {
          // (A couple waiting out at an end just slides, stepping in as the slide brings them.)
          const out = new Set(pass.outs.flatMap(o => [o.couple.lark, o.couple.robin]));
          for (const d of dancers) { const id = d.id, f = main.fns[id], g = sub.fns[id];
            if (out.has(id)) { if (g) main.fns[id] = g; continue; }
            if (f && g && moved(main.fns, id) && moved(sub.fns, id)) main.fns[id] = u => { const p = f(u), q = g(u); return { ...p, x: p.x + q.x - from[id].x, y: p.y + q.y - from[id].y }; }; }
          continue;
        }
        // Everyone sliding along the set while some of them trade places with the one beside them ("slice left while ones
        // roll away"): those do both, trading places as they slide.
        if (/^(slice|shift)$/.test(e.call.fig) && (!e.call.who || e.call.who === 'all') && /^(rollAway|halfSashay|trade|cross)$/.test(w.call.fig)) {
          // (Stepping less far in than the others: one of them rolls across in front already. Their hands leave the line's.)
          const both = new Set();
          for (const set of sub.together) if (set.length === 2) for (const id of set) { const f = main.fns[id], g = sub.fns[id], a0 = g && g(0).a, x1 = f && f(1).x;
            if (f && g) { both.add(id); main.fns[id] = u => { const p = f(u), q = g(u), x = lerp(from[id].x, x1, mj(u)); return { x: x + 0.3 * (p.x - x) + q.x - from[id].x, y: p.y + q.y - from[id].y, a: p.a == null || q.a == null || a0 == null ? p.a : p.a + q.a - a0 }; }; } }
          for (let i = main.holds.length - 1; i >= 0; i--) if (both.has(main.holds[i].a) || both.has(main.holds[i].b)) main.holds.splice(i, 1);
          main.holds.push(...sub.holds); for (const n of sub.notes) main.notes.add(n);
          continue;
        }
        const ids = new Set(dancers.map(d => d.id).filter(mine));
        for (const id of ids) { main.fns[id] = sub.fns[id]; delete main.acts[id]; if (sub.acts[id]) main.acts[id] = sub.acts[id]; }
        for (let i = main.holds.length - 1; i >= 0; i--) if (ids.has(main.holds[i].a) || ids.has(main.holds[i].b)) main.holds.splice(i, 1);
        for (const h of sub.holds) if (ids.has(h.a) && (h.b == null || ids.has(h.b))) main.holds.push(h);
        for (const n of sub.notes) main.notes.add(n);
        main.together = main.together.map(set => set.filter(id => !ids.has(id))).filter(set => set.length > 1);
        main.together.push(...sub.together.filter(set => set.every(id => ids.has(id))));
      }
      // (Two pairs turning at once in one hands-four, one in each half of the line: "larks allemande left || robins
      // allemande right". They keep clear of each other as two swinging couples do: see keepSwingsApart.)
      const turnR = { swing: P.swingRadius, allemande: P.allemandeGap / 2 }, turnGap = { swing: P.bodyGap, allemande: 0.3 };
      for (const g of pass.groups) {
        const ids = Object.values(g.ids), seen = new Set(), pairs = [];
        for (const h of main.holds) if (turnR[h.fig] && h.b != null && ids.includes(h.a) && ids.includes(h.b)) {
          const key = [h.a, h.b].sort().join(); if (!seen.has(key)) { seen.add(key); pairs.push({ ids: [h.a, h.b], r: turnR[h.fig], gap: turnGap[h.fig] }); } }
        if (pairs.length === 2 && new Set(pairs.flatMap(q => q.ids)).size === 4 && pairs.every(q => q.ids.every(id => main.fns[id])))
          keepSwingsApart(main.fns, pairs.map(q => q.ids), P, Math.max(pairs[0].r, pairs[1].r), Math.max(pairs[0].gap, pairs[1].gap));
      }
      return main;
    };
    // Groups for a figure on the diagonal: the half of each hands-four on one side of the set with the half of the next
    // hands-four on the other side, the next one up or down the set by which way is left (or right) as the dancers
    // face across. (Halves left over at the ends wait.)
    const diagGroups = (groups, from, side, role) => {
      const out = [], halves = [];
      for (const g of groups) {
        const ids = Object.values(g.ids);
        if (g.center || g.longSet || g.frame || ids.length !== 4) { out.push(g); continue; }
        const A = ids.filter(id => from[id].x < g.cx), B = ids.filter(id => from[id].x >= g.cx);
        if (A.length !== 2 || B.length !== 2) return groups;
        halves.push({ g, A, B, y: centroid(ids.map(id => from[id])).y });
      }
      const byLine = new Map();
      for (const h of halves) { if (!byLine.has(h.g.line)) byLine.set(h.g.line, []); byLine.get(h.g.line).push(h); }
      for (const hs of byLine.values()) {
        hs.sort((a, b) => a.y - b.y);
        // (Left and right as you face across the set, whichever way you happen to face just now: from the -x side,
        // facing +x, your left is +y.)
        const step = side === 'L' ? 1 : -1, taken = new Set();
        hs.forEach((h, i) => {
          // A figure led by one role (a chain) goes to whoever of that role is a place along on the far side, which
          // may be in their own hands-four (in a couple facing a couple a robin's left diagonal is the other robin);
          // a figure for two couples goes to the next couple along.
          let o = hs[i + step];
          const ref = role && h.A.find(id => id.endsWith(role));
          if (ref) {
            const row = Math.abs(from[h.A[0]].y - from[h.A[1]].y) || P.neighborGap, ty = from[ref].y + step * row;
            o = hs.filter(q => !taken.has(q)).map(q => ({ q, d: Math.min(...q.B.filter(id => id.endsWith(role)).map(id => Math.abs(from[id].y - ty))) })).sort((a, b) => a.d - b.d).find(x => x.d < 0.6 * row)?.q;
          }
          if (!o || taken.has(o)) return;
          taken.add(o);
          const ids = {};
          for (const [half, n] of [[h.A, 1], [o.B, 2]]) for (const id of half) ids[id.slice(-1) + n] = id;
          if (Object.keys(ids).length === 4) out.push({ ...h.g, ids, cy: (h.y + o.y) / 2 });
        });
      }
      return out;
    };
    const planOne = (k, from, pass, t0, e) => {
      const { call, fig, who, crew, couples: named } = e, fns = {}, notes = new Set(), holds = [], together = [], acts = {};
      // (`together`: who this figure has dancing with whom, for the page's outlines of each hands-four.)
      // Holds come back with dancer ids and times in beats.
      const addHolds = (name, ps, ctx, ids, as) => {
        if (!HOLDS[name] || /\bno hands\b|\bhands free\b|\bwithout hands\b|\bweave the ring\b/i.test(call.text || '')) return;   // ("circle left 4 places - no hands": none)
        for (const h of HOLDS[name](ps, as || call, ctx)) holds.push({ fig: as ? call.fig : name, a: ids[h.a], ah: h.ah, b: h.b == null ? null : ids[h.b], bh: h.bh,
          center: h.center ? ids : null, t0: t0 + h.u0 * call.beats, t1: t0 + h.u1 * call.beats, ...(h.frame ? { frame: true } : {}), ...(h.palm ? { palm: true } : {}), ...(h.high ? { high: true } : {}), ...(h.over ? { over: true } : {}), ...(h.z ? { z: h.z } : {}) });
      };
      // On a diagonal: each couple's half on one side with the next group's half on the other side (see diagGroups).
      const useDiag = call.diag && fig && (F.kind === 'longways' || F.kind === 'becket') && (fig.group === 'four' || ['diagonal', 'larks', 'robins'].includes(who))
        && !/\b(next|new|prev(ious)?)\s+neighbou?rs?\b/i.test(call.text) && (e.zip || !PROGRESS_AFTER.test(call.text))
        && !/^promenade/.test(call.fig);   // (a promenade on a diagonal goes across and along: see promenadeAcross)
      // (In a zipper, a pull by across the set after one on the diagonal: with whoever is straight across.)
      const across = !call.diag && e.across && fig && fig.group === 'pair' && (F.kind === 'longways' || F.kind === 'becket');
      const groups = useDiag && fig.group === 'four' && !pass.standing ? diagGroups(pass.groups, from, call.diag, call.fig === 'chain' ? (who === 'larks' ? 'L' : 'R') : null) : pass.groups;
      // Contra corners in a duple minor (Chorus Jig): each active's corners are on the diagonals, one of them in the next
      // hands-four, so the figure is planned for each whole line at once, the corners found among everyone in it.
      let planGroups = groups;
      if (call.fig === 'contraCorners' && (F.kind === 'longways' || F.kind === 'becket') && !useDiag && groups.length > 1
        && groups.every(g => !g.center && !g.longSet && !g.frame && Object.keys(g.ids).length === 4)) {
        const byLine = new Map();
        groups.forEach((g, n) => { const key = g.cx.toFixed(2); if (!byLine.has(key)) byLine.set(key, { ...g, ids: {}, wholeLine: true });
          for (const [kk, id] of Object.entries(g.ids)) byLine.get(key).ids[kk + '#' + n] = id; });
        // (A couple waiting at an end stands in line for it: one of them is a corner for the last dancer there. See leadIn.)
        if (cornersByRole(call)) pass.outs.forEach((o, n) => { const g = byLine.get(o.cx.toFixed(2)); if (g) { g.ids[`L0#out${n}`] = o.couple.lark; g.ids[`R0#out${n}`] = o.couple.robin; } });
        planGroups = [...byLine.values()];
      }
      // (Partners who aren't in the same hands-four: see standPartners.)
      if (pass.standing && who === 'partners' && fig && fig.group === 'pair') {
        const whole = g => g.ids.L1.slice(0, -1) === g.ids.R1.slice(0, -1) && g.ids.L2.slice(0, -1) === g.ids.R2.slice(0, -1), keep = groups.filter(whole), kept = new Set(keep.flatMap(g => Object.values(g.ids)));
        planGroups = [...keep, { cx: 0, ids: {}, own: standPartners(from).filter(o => !kept.has(o.ids[0])) }];
      }
      if (fig) for (const g of planGroups) {
        const size = Object.keys(g.ids).length;
        // Figures for four use the ones and twos of a hands-six, unless they work for any number (circles, lines).
        const groupWho = fig.group === 'four' ? (size > 4 && !fig.any ? 'four' : 'all') : who === 'neighbors' && PROPER ? 'beside' : who;
        // Each entry: who dances together, the frame it's planned in, and the keys naming them.
        let plans = g.own ? g.own.map(o => ({ ids: o.ids, frame: null, idmap: { L1: o.ids[0], R1: o.ids[1] }, own: o, slot: call.fig === 'swing' && call.end == null ? o.slot : null })) : g.wholeLine ? [{ ids: Object.values(g.ids), frame: null, idmap: g.ids }] : whoSets(groupWho, g.ids).map(ids => ({ ids, frame: g.frame, idmap: g.ids }));
        // The one beside you: each lark with the nearest robin, closest pairs first.
        if (who === 'beside you' && fig.group === 'pair') {
          const left = new Set(Object.values(g.ids)), pairs = [], isLark = id => id.endsWith('L');
          const all = [...left].filter(isLark).flatMap(a => [...left].filter(b => !isLark(b)).map(b => [a, b, dist(from[a], from[b])])).sort((x, y) => x[2] - y[2]);
          for (const [a, b] of all) if (left.has(a) && left.has(b)) { pairs.push([a, b]); left.delete(a); left.delete(b); }
          plans = pairs.map(ids => ({ ids, frame: g.frame, idmap: g.ids }));
        }
        // Along the set (the closest on your own side) or across it (the closest on the other side), from where
        // everyone stands, closest pairs first.
        if ((who === 'along' || who === 'across') && fig.group === 'pair' && !g.center && !g.longSet) {
          const left = new Set(Object.values(g.ids)), pairs = [], loc = id => (g.frame ? toLocal(g.frame, from[id]) : from[id]), cx = g.frame ? 0 : g.cx;
          const same = (a, b) => Math.sign(loc(a).x - cx) === Math.sign(loc(b).x - cx);
          const all = [...left].flatMap((a, i, arr) => arr.slice(i + 1).filter(b => same(a, b) === (who === 'along') && (call.fig !== 'madRobin' || a.slice(-1) !== b.slice(-1))).map(b => [a, b, dist(from[a], from[b])])).sort((x, y) => x[2] - y[2]);
          for (const [a, b] of all) if (left.has(a) && left.has(b)) { pairs.push([a, b]); left.delete(a); left.delete(b); }
          plans = pairs.map(ids => ({ ids, frame: g.frame, idmap: g.ids }));
        }
        if (g.longSet) plans = fig.square ? [] : setPlans(g, { ...e, from });
        else if (g.center) {
          // Squares: a figure for four (a chain, a right and left through) is danced by the heads, or the sides
          // when named; circles, stars and the like by the whole square unless heads or sides are named;
          // couple figures pair up within the square, each pair turned so they face in from the +x side.
          // (Couples who have gone visiting dance fours with the couple they stand facing: "couple one lead to the right,
          // circle four"; a visiting figure danced from home takes them there first.)
          const crewIds = named && g.boxes ? named.flatMap(k => [g.ids['L' + k], g.ids['R' + k]]) : null, inCrew = id => !crewIds || crewIds.includes(id);
          const fours = fig.visit || (fig.group === 'four' && !fig.square || who === 'opposites') && !(fig.any && /\b(?:all|eight|8|everyone|big|ladies|robins|larks|gents|men|women)\b/i.test(call.text)) ? (there => (fig.visit && (named || !there.length) ? visitsOf(g, from, named || [1, 3], true) : there))(visitsOf(g, from, named)) : [];
          if (!g.boxes && fig.group === 'four' && !fig.any && !fig.square) { notes.add('a figure for two couples has no hands-four in a circle mixer; dancers stand still'); plans = []; }
          else if (fours.length) plans = fours.flatMap(v => { const p = { ...P, visitGap: v.visitGap }; return fig.group === 'pair' ? whoSets(who, v.ids).map(ids => ({ ids, frame: v.frame, idmap: v.ids, p })) : [{ ids: Object.values(v.ids), frame: v.frame, idmap: v.ids, p }]; });
          else if (fig.square) plans = [{ ids: Object.values(g.ids).filter(id => fig.everyone || inCrew(id)), frame: g.frame, idmap: g.ids }];
          else if (fig.group === 'four' && (!fig.any || crew)) { const box = g.boxes[crew || 'heads']; plans = [{ ids: Object.values(box.ids), frame: box.frame, idmap: box.ids }]; }
          else if (fig.group === 'four') plans = [{ ids: Object.values(g.ids).filter((id, i) => who !== 'larks' && who !== 'robins' || Object.keys(g.ids)[i][0] === who[0].toUpperCase()), frame: g.frame, idmap: g.ids }];
          else plans = whoSets(who, g.ids).filter(ids => ids.every(inCrew)).map(ids => {
            const p = toLocal(g.frame, from[ids[0]]), step = TAU / g.ring.n, n = Math.round(wrap(Math.atan2(p.y, p.x) - slotAngle(1)) / step);
            return { ids, frame: { ...g.frame, th: slotAngle(1) + n * step }, idmap: g.ids, slot: { x: g.ring.R, y: 0 } };
          });
        }
        // (A visiting figure in a hands-four: the ones visit the twos, wherever the two couples stand facing.)
        if (fig.visit && !g.center && !g.longSet && size === 4) {
          const at = k => mid(from[g.ids['L' + k]], from[g.ids['R' + k]]), a = at(1), b = at(2), fr = { ...mid(a, b) };
          plans = [{ ids: Object.values(g.ids), frame: { ox: fr.x, oy: fr.y, th: angleTo(b, a) }, idmap: g.ids, p: { ...P, visitGap: Math.max(0.45, dist(a, b) / 2), visitHalf: Math.max(0.3, dist(from[g.ids.L1], from[g.ids.R1]) / 2) } }];
        }
        // (Both couples of a hands-four swinging at once, to finish facing across, finish on opposite sides of the set.)
        let sides = null;
        if (call.fig === 'swing' && call.end == null && !call.onSide && !g.center && !g.longSet && size === 4 && plans.length === 2 && plans.every(q => !q.slot && q.ids.length === 2)) {
          const loc = id => (g.frame ? toLocal(g.frame, from[id]) : from[id]), gc = centroid(Object.values(g.ids).map(loc));
          const ctx0 = { p: P, cx: g.frame ? 0 : g.cx, gc, everyone: true };
          const pick = plans.map(q => swingSideOf(loc(q.ids[0]), loc(q.ids[1]), call, ctx0));
          // (If both would pick the same side, the way round that has the four walk least: each lark to its spot on the
          // left of the side it faces in from, each robin on the right, level with the middle of the hands-four.)
          if (pick[0].right === pick[1].right) {
            const half = P.partnerGap / 2, hn = P.neighborGap / 2, cx = ctx0.cx;
            const cost = (q, r) => dist(loc(q.ids[0]), { x: cx + (r ? half : -half), y: gc.y + (r ? -hn : hn) }) + dist(loc(q.ids[1]), { x: cx + (r ? half : -half), y: gc.y + (r ? hn : -hn) });
            // (An even choice, as when the two couples stand mirror images of each other, goes the first way: not left to
            // rounding in the last decimal place.)
            const firstRight = cost(plans[0], true) + cost(plans[1], false) <= cost(plans[0], false) + cost(plans[1], true) + 1e-6;
            pick[0] = { right: firstRight }; pick[1] = { right: !firstRight };
          }
          sides = pick.map(q => q.right);
        }
        // A partner swing that ends a proper dance (Chorus Jig) finishes as the dance began, across the set with each on
        // their own side, ready to go again (The Caller's Box: "Ones swing; face up", then to places): each couple on
        // the row of the hands-four nearer it.
        let properRows = null;
        if (call.fig === 'swing' && call.end == null && !call.onSide && F.kind === 'longways' && F.ones === -1 && F.twos === -1 && !g.center && !g.longSet && size === 4
          && flat.slice(k + 1).every(q => !q.call.beats) && plans.length && plans.length <= 2 && plans.every(q => !q.slot && q.ids.length === 2)) {
          const mids = plans.map(q => mid(from[q.ids[0]], from[q.ids[1]]).y), gy = centroid(Object.values(g.ids).map(id => from[id])).y, hn = P.neighborGap / 2;
          const up = mids.length === 2 ? [mids[0] >= mids[1], mids[1] > mids[0]] : [mids[0] >= gy];
          properRows = up.map(u => gy + (u ? hn : -hn));
        }
        for (const [pi, { ids, frame, idmap, slot, p: planP, own, act }] of plans.entries()) {
          if (!g.longSet) together.push(ids);
          let ps = ids.map(id => from[id]);
          if (fig.group === 'pair' && dist(ps[0], ps[1]) > (own ? 2.6 : 2.0)) notes.add(`${WHO_LABEL[who] || who} start ${dist(ps[0], ps[1]).toFixed(1)} m apart`);
          const keyOf = id => Object.keys(idmap).find(key => idmap[key] === id);
          if (frame) ps = ps.map(p => toLocal(frame, p));
          const ctx = { p: planP || (g.center ? ringP(g.ring) : P), cx: frame ? 0 : own ? own.cx : g.cx, keys: ids.map(keyOf), slot, english: PROPER, sicilian: F.kind === 'sicilian', note: s => notes.add(s) };
          // A hands-four's middle, for pairs that should finish lined up with the other couple.
          // and where the rest of the group stand (a pair shouldn't finish on top of them).
          if (fig.group === 'pair' && !g.center && !g.longSet && size === 4) {
            const loc = id => (frame ? toLocal(frame, from[id]) : from[id]);
            ctx.gc = centroid(Object.values(g.ids).map(loc));
            ctx.everyone = whoSets(groupWho, g.ids).flat().length === size;
            ctx.others = Object.values(g.ids).filter(id => !whoSets(groupWho, g.ids).flat().includes(id)).map(loc);
          }
          // (Couples promenading across look out for the next hands-four, crossing beside them.)
          if (/^promenade(Across)?$/.test(call.fig) && !g.center) ctx.near = Object.keys(from).filter(id => !ids.includes(id)).map(id => (frame ? toLocal(frame, from[id]) : from[id]));
          if (sides) ctx.swingSide = sides[pi];
          if (own) ctx.swingSide = own.right;
          if (call.fig === 'swing') {
            ctx.flipSide = !!(opts.flipSwing && opts.flipSwing.includes(k));
            ctx.noteSure = v => swingSure.set(k, Math.min(swingSure.has(k) ? swingSure.get(k) : Infinity, v));
          }
          if (named) ctx.crew = named; else if (call.fig === 'leadOut') ctx.crew = visitsOf(g, from, null).map(v => v.k);
          if (ctx.crew && !ctx.crew.length) ctx.crew = [1, 3];
          if (g.center) ctx.sq = { R: g.ring.R, n: g.ring.n, spacing: g.ring.spacing, hasSlot: q => hasSlot(toWorld(frame, q)) };
          if (call.fig === 'contraCorners' && ids.length < 6) notes.add('contra corners needs both corners in the group (a triple minor or a three-couple set); the corners from the next hands-four are not included yet');
          if ((call.fig === 'heyThree' || call.fig === 'crossoverMirrorHey') && ids.length < 6) notes.add('a hey for three needs three dancers on each side (a hands-six or a three-couple set); dancers stand still');
          const half = P.partnerGap / 2, planCall = act ? { ...call, ...act } : properRows ? { ...call, places: [{ x: ctx.cx - half, y: properRows[pi] }, { x: ctx.cx + half, y: properRows[pi] }] } : call;
          // (Danced their own way, by somebody who has changed this move: see "My version of a basic move".)
          const own2 = call.fig !== 'made' && !act ? mineFor(call, ps, ctx.keys) : null, dance = own2 ? { ...planCall, made: own2 } : planCall;
          (own2 ? planMade(own2, ps, dance, ctx) : fig.plan(ps, planCall, ctx)).forEach((f, i) => (fns[ids[i]] = frame ? u => toWorld(frame, f(u)) : f));
          addHolds(own2 ? 'made' : call.fig, ps, ctx, ids, own2 ? dance : null);
          if (ctx.made) for (const z of ctx.made.acts) acts[ids[z.i]] = z.act;
        }
        // (Likewise two pairs allemanding at once: "larks allemande left while robins allemande right".)
        if ((call.fig === 'swing' || call.fig === 'allemande') && plans.length === 2 && plans.every(q => q.ids.length === 2) && !g.center)
          keepSwingsApart(fns, plans.map(q => q.ids), P, call.fig === 'swing' ? P.swingRadius : P.allemandeGap / 2, call.fig === 'swing' ? P.bodyGap : 0.3);
      }
      // "...; form a wave": the figure takes the first three quarters of its time, then everyone steps into the wave.
      // (The wave is made with whoever is there as the figure ends: where the neighbors change straight after it, that is
      // the new hands-fours, worked out from where the figure leaves everyone, as at the change itself.)
      const formWith = () => {
        const changes = (F.kind === 'longways' || F.kind === 'becket') && (k < flat.length - 1 ? regroupAfter.has(k) : endChange);
        if (!changes) return groups;
        const ends = {}; for (const d of dancers) { const e = (fns[d.id] || standStill(from[d.id]))(1); ends[d.id] = { x: e.x, y: e.y }; }
        const before = new Set(pass.groups.flatMap(g => g.members.flatMap(a => g.members.filter(b => b !== a).map(b => a.id + '|' + b.id))));
        const toward = Object.assign({}, ...pass.groups.map(g => g.toward || {})), wasAt = Object.fromEntries(pass.groups.flatMap(g => g.members.map(c => [c.id, g.cy])));
        return formGroups(couples, lines, ends, P, F, k < flat.length - 1, false, before, false, toward, wasAt).groups;
      };
      if (fig && call.form && call.fig !== 'formWave' && call.fig !== 'walkDiagonal') for (const g of formWith()) {
        if (g.center || g.longSet) continue;
        const keys = Object.keys(g.ids).slice(0, 4), ids = keys.map(k => g.ids[k]), fr = g.frame;
        const fn = id => fns[id] || standStill(from[id]), end = ids.map(id => { const e = fn(id)(1); return fr ? toLocal(fr, e) : e; });
        const t = waveTargets(end, keys, { p: P, cx: fr ? 0 : g.cx }, waveSpec(call, end, keys));
        ids.forEach((id, i) => {
          if (!t[i]) return;
          const f = fn(id), T = fr ? toWorld(fr, t[i]) : t[i];
          // (Into the wave over the last quarter, blending out of the figure as it finishes rather than after it.)
          const aEnd = f(1).a;
          fns[id] = u => { const p = f(Math.min(1, u / 0.85)), k = mj(clamp01((u - 0.7) / 0.3)); return { x: lerp(p.x, T.x, k), y: lerp(p.y, T.y, k), a: p.a == null || aEnd == null ? T.a : blendInto(p.a, aEnd, T.a, k) }; };
        });
        for (const [i, j] of waveNeighbours(t)) {
          // (The two turning in an allemande "to a wave" keep their hands joined into it.)
          const pair = h => h.b != null && ((h.a === ids[i] && h.b === ids[j]) || (h.a === ids[j] && h.b === ids[i]));
          const turning = call.fig === 'allemande' && holds.find(pair);
          if (turning) { turning.t1 = t0 + call.beats; continue; }
          // (Nor a second hold for two already holding hands as the wave forms: a promenade's right hands.)
          if (holds.some(h => pair(h) && h.t1 >= t0 + 0.85 * call.beats - 1e-6)) continue;
          holds.push({ fig: 'wave', a: ids[i], ah: 'near', b: ids[j], bh: 'near', t0: t0 + 0.85 * call.beats, t1: t0 + call.beats });
        }
      }
      // "...to / (0) form a long wave in the center": likewise into the long wave over the last part of the figure.
      if (fig && call.centerEnd && call.fig !== 'centerWave' && F.kind !== 'square' && F.kind !== 'set') for (const g of groups) {
        if (g.center || g.longSet) continue;
        const keys = Object.keys(g.ids).slice(0, 4), ids = keys.map(k => g.ids[k]), fr = g.frame;
        const fn = id => fns[id] || standStill(from[id]), end = ids.map(id => { const e = fn(id)(1); return fr ? toLocal(fr, e) : e; });
        const t = FIGURES.centerWave.plan(end, { ...call, fig: 'centerWave', who: call.centerEnd, joined: call.fig === 'allemande' ? call.hand : null }, { p: P, cx: fr ? 0 : g.cx, keys }).map(f => f(1));
        ids.forEach((id, i) => {
          if (dist(t[i], end[i]) < 0.02 && (t[i].a == null || end[i].a == null || Math.abs(wrap(t[i].a - end[i].a)) < 0.05)) return;
          const f = fn(id), T = fr ? toWorld(fr, t[i]) : t[i];
          const aEnd = f(1).a;
          fns[id] = u => { const p = f(Math.min(1, u / 0.85)), k = mj(clamp01((u - 0.7) / 0.3)); return { x: lerp(p.x, T.x, k), y: lerp(p.y, T.y, k), a: p.a == null || aEnd == null ? T.a : blendInto(p.a, aEnd, T.a, k) }; };
        });
        for (const [i, j] of middleLine(t, fr ? 0 : g.cx, P)) holds.push({ fig: 'centerWave', a: ids[i], ah: 'near', b: ids[j], bh: 'near', t0: t0 + 0.85 * call.beats, t1: t0 + call.beats });
      }
      // (A couple who starts waiting partway through, at a regroup, crosses over from then.)
      const local0 = t0 - (pass.crossFrom != null ? pass.crossFrom : pass.t0), local1 = local0 + call.beats;
      const during = w => w && t0 < w.s1 - 1e-9 && t0 + call.beats > w.s0 + 1e-9;
      for (const o of pass.outs) {
        const { lark, robin } = o.couple;
        const cb = o.beats || crossBeats;
        // (A couple getting out of the way at an end, or stepping back in: see timeWaits.)
        if (o.park && (during(o.cross) || during(o.stepIn))) {
          // (Setting off from wherever they are now: walking with the lines may have taken them elsewhere.)
          for (const w of [o.cross, o.stepIn]) if (w && t0 <= w.s0 + 1e-9 && [lark, robin].some(id => dist(w.f[id](0), from[id]) > 0.02 || (from[id].a != null && Math.abs(wrap(w.f[id](0).a - from[id].a)) > 0.02))) {
            const q = {}; for (const id of [lark, robin]) q[id] = { ...from[id], a: from[id].a != null ? from[id].a : w.f[id](0).a };
            w.f = w.make(q);
          }
          for (const id of [lark, robin]) fns[id] = u => waitPose(o, id, lerp(t0, t0 + call.beats, u));
        } else if (!o.park && local0 >= 0 && local0 < cb && pass.cross[lark]) {
          for (const id of [lark, robin]) {
            const f = pass.cross[id];
            fns[id] = u => f(clamp01(lerp(local0, local1, u) / cb));
          }
        } else if (call.fig === 'promenadeAround' && F.kind === 'longways') {
          // Promenading round the set to new neighbors: a couple waiting at an end turns round as a couple
          // (counter-clockwise, like a courtesy turn) to face back into the set, where a couple promenading their
          // way will meet them.
          const m = mid(from[lark], from[robin]), lineY = dancers.filter(q => q.line === o.couple.line).reduce((sum, q) => sum + from[q.id].y, 0) / dancers.filter(q => q.line === o.couple.line).length;
          const v0 = Math.atan2(from[robin].y - from[lark].y, from[robin].x - from[lark].x), w = dist(from[lark], from[robin]) / 2;
          const F1 = lineY > m.y ? Math.PI / 2 : -Math.PI / 2, turn = (((F1 - Math.PI / 2 - v0) % TAU) + TAU) % TAU;
          for (const [id, sign] of [[lark, -1], [robin, 1]]) fns[id] = u => { const v = v0 + turn * mj(u);
            return { x: m.x + sign * w * Math.cos(v), y: m.y + sign * w * Math.sin(v), a: v + Math.PI / 2 }; };
        } else if (call.fig === 'leadDown' && (F.kind === 'longways' || F.kind === 'becket') && !fns[lark] && !fns[robin]) {
          // A couple waiting at the foot, when a couple leads down the center past them (Chorus Jig), steps apart to let
          // them by, and back together as they lead back up.
          const y0 = (from[lark].y + from[robin].y) / 2, below = dancers.every(q => q.line !== o.couple.line || q.id === lark || q.id === robin || from[q.id].y > y0 + 0.3);
          for (const [id, other] of [[lark, robin], [robin, lark]]) {
            const d = from[id], side = Math.sign(d.x - from[other].x) || 1, apart = Math.abs(d.x - o.cx) > 0.6, pk = o.park && o.park[id === lark ? 'lark' : 'robin'];
            if (call.dir !== 'up' && below && !apart) fns[id] = u => ({ ...d, x: d.x + (o.cx + side * 0.75 - d.x) * mj(clamp01(u / 0.35)) });
            else if (call.dir === 'up' && apart) { const x1 = pk ? pk.x : o.cx + side * 0.35; fns[id] = u => ({ ...d, x: lerp(d.x, x1, mj(clamp01((u - 0.6) / 0.4))) }); }
          }
        } else if (call.fig === 'outside' && !call.intoLine && !PROPER && (F.kind === 'longways' || F.kind === 'becket') && !fns[lark] && !fns[robin]) {
          // A couple waiting at the foot steps in too, as the ones come down behind them.
          const y0 = (from[lark].y + from[robin].y) / 2, below = dancers.every(q => q.line !== o.couple.line || q.id === lark || q.id === robin || from[q.id].y > y0 + 0.3);
          if (below) for (const id of [lark, robin]) if (Math.abs(from[id].x - o.cx) > P.partnerGap / 2 - ASIDE - 0.05) fns[id] = aside(from[id], call, { p: P, cx: o.cx }, -ASIDE);
        } else if ((call.fig === 'downHall' || call.fig === 'upHall') && (F.kind === 'longways' || F.kind === 'becket')) {
          // Down the hall (and back up) is everyone: a couple waiting at an end walks with the lines, so the lines
          // don't walk through them. At the bottom they turn toward each other; at the top they face in again.
          // (Back up only as far as they went down: a couple still crossing over during down the hall stays put.)
          const at = o.park || o.to, dir = call.fig === 'downHall' ? -1 : 1, y0 = (from[lark].y + from[robin].y) / 2;
          if (dir < 0) o.hallFrom = y0;
          const rest = o.hallFrom != null ? o.hallFrom : at ? (at.lark.y + at.robin.y) / 2 : null;
          // (Only when the lines come straight back up: if they stay at the bottom for more, the couple waits where it is.)
          // (Looking past a turn at the bottom written as a move of its own: "down the hall, turn as a couple".)
          const turnOnly = q => q.call.fig === 'turnAsCouple' || q.call.fig === 'turnAlone' || !q.call.beats;
          let ka = (k + 1) % flat.length, kb = (k - 1 + flat.length) % flat.length;
          for (let n = 0; n < 3 && turnOnly(flat[ka]); n++) ka = (ka + 1) % flat.length;
          for (let n = 0; n < 3 && turnOnly(flat[kb]); n++) kb = (kb - 1 + flat.length) % flat.length;
          const after = flat[ka].call.fig, before = flat[kb].call.fig;
          // (A couple waiting at the bottom walks down ahead of the lines anyway, so the lines don't walk into them, and
          // comes back up with them.)
          const below = dancers.every(q => q.line !== o.couple.line || q.id === lark || q.id === robin || from[q.id].y > y0 + 0.3);
          const walk = dir < 0 ? (after === 'upHall' || below ? P.hallWalk : 0) : (before === 'downHall' || o.hallFrom != null) && rest != null && rest - y0 > 0.3 ? rest - y0 : 0;
          if (walk) for (const [id, other] of [[lark, robin], [robin, lark]]) {
            // (Back where they wait clear of the set, they face into it along the set again.)
            const d = from[id], toward = Math.sign(from[other].x - d.x) || 1, F0 = dir * Math.PI / 2, pk = o.park && o.park[id === lark ? 'lark' : 'robin'];
            const Fin = pk && Math.abs(d.x - pk.x) < 0.1 ? pk.a : faceInFrom(d, o.cx);
            // (At the lines' pace: threading the needle, they walk down in the first half and turn after.)
            const w1 = call.thread ? 0.5 : 0.9;
            fns[id] = u => { const t = trap(clamp01((u - 0.1) / (w1 - 0.1)), 0.2), a = settle(d.a, F0, u, 0.15), k = mj(clamp01((u - (call.thread ? 0.6 : 0.75)) / (call.thread ? 0.4 : 0.25)));
              return { x: d.x, y: d.y + dir * walk * t, a: dir < 0 ? a + toward * Math.PI * k : lerpAngle(a, Fin, k) }; };
          }
        }
      }
      // Long lines are everyone along each side: couples waiting at the ends step forward and back too, and hands
      // are held with whoever is beside you all the way along the line, across hands-fours (Ryan).
      if (call.fig === 'longLines' && F.kind !== 'square' && F.kind !== 'set') {
        for (const o of F.kind === 'f4f' ? [] : pass.outs) {
          const { lark, robin } = o.couple;
          // (Not a couple already waiting clear of the end of the set: they're out of the line.)
          if (fns[lark] || fns[robin] || (o.park && near2(from, o, o.park))) continue;
          FIGURES.longLines.plan([from[lark], from[robin]], call, { p: P, cx: o.cx }).forEach((f, i) => (fns[[lark, robin][i]] = f));
        }
        for (let i = holds.length - 1; i >= 0; i--) if (holds[i].fig === 'longLines') holds.splice(i, 1);
        // In a Sicilian circle the long lines are the two rings (Ryan): hands held all the way round the inner ring
        // and all the way round the outer ring, two circles of hands.
        // ("As couples forward and back" is each couple toward the couple they face, partners' inside hands joined.)
        if (F.kind === 'sicilian' && /\bas couples\b/i.test(call.text)) for (const c of couples) holds.push({ fig: 'longLines', a: c.lark, ah: 'near', b: c.robin, bh: 'near', t0, t1: t0 + call.beats });
        else if (F.kind === 'sicilian') for (const [li, L] of lines.entries()) {
          const ids = couples.filter(c => c.line === li).flatMap(c => [c.lark, c.robin]), rad = id => Math.hypot(from[id].x - L.center.x, from[id].y - L.center.y);
          const mean = ids.reduce((s, id) => s + rad(id), 0) / Math.max(1, ids.length), ang = id => Math.atan2(from[id].y - L.center.y, from[id].x - L.center.x);
          for (const ring of [ids.filter(id => rad(id) < mean), ids.filter(id => rad(id) >= mean)]) {
            ring.sort((a, b) => ang(a) - ang(b));
            ring.forEach((a, j) => { const b = ring[(j + 1) % ring.length], d = dist(from[a], from[b]);
              // (Between hands-fours the outer ring stands further apart: arms reach.)
              if (ring.length > 2 && d > 0.3 && d < 2.1 * P.neighborGap) holds.push({ fig: 'longLines', a, ah: 'near', b, bh: 'near', t0, t1: t0 + call.beats }); });
          }
        }
        else if (F.kind === 'f4f') {
          // (Each line across the hall, from one end to the other.)
          const up = dancers.map(d => d.id).filter(id => fns[id]).sort((a, b) => from[a].y - from[b].y || from[a].x - from[b].x), reach = 1.2 * P.neighborGap;
          for (const a of up) { const b = up.filter(o => Math.abs(from[o].y - from[a].y) < 0.3 && from[o].x - from[a].x > 0.4 * P.neighborGap && from[o].x - from[a].x < reach).sort((m, n) => from[m].x - from[n].x)[0];
            if (b) holds.push({ fig: 'longLines', a, ah: 'near', b, bh: 'near', t0, t1: t0 + call.beats }); }
        }
        else for (const L of lines) for (const side of [-1, 1]) {
          const on = dancers.map(d => d.id).filter(id => { const q = from[id], near = lines.reduce((b, M) => (Math.abs(M.cx - q.x) < Math.abs(b.cx - q.x) ? M : b));
            return near === L && Math.sign(q.x - L.cx) === side && Math.abs(q.x - L.cx) > 0.2; }).sort((a, b) => from[a].y - from[b].y);
          for (let j = 1; j < on.length; j++) {
            const a = from[on[j - 1]], b = from[on[j]];
            // (Only dancers standing in line, a sensible distance apart: not two on one spot, or far apart.)
            if (b.y - a.y > 0.4 * P.neighborGap && b.y - a.y < 1.2 * P.neighborGap && Math.abs(a.x - b.x) < 0.3) holds.push({ fig: 'longLines', a: on[j - 1], ah: 'near', b: on[j], bh: 'near', t0, t1: t0 + call.beats });
          }
        }
      }
      // A long wave down the middle is one line all the way along the set: hands are held with whoever is beside you
      // in it, across hands-fours too (and while it is balanced).
      if ((call.fig === 'centerWave' || call.fig === 'balanceWave') && F.kind !== 'square' && F.kind !== 'set') {
        const at = call.fig === 'centerWave' ? 1 : 0, u0 = call.fig === 'centerWave' ? 0.7 : 0;
        const end = {}; for (const d of dancers) end[d.id] = fns[d.id] ? fns[d.id](at) : from[d.id];
        const pairs = [], waitingNow = new Set(pass.outs.flatMap(o => [o.couple.lark, o.couple.robin]));
        for (const L of lines) {
          // (A couple waiting out at an end isn't in the wave, even while crossing the middle to switch sides.)
          const ids = dancers.map(d => d.id).filter(id => !waitingNow.has(id) && lines.reduce((b, M) => (Math.abs(M.cx - end[id].x) < Math.abs(b.cx - end[id].x) ? M : b)) === L);
          for (const [i, j] of middleLine(ids.map(id => end[id]), L.cx, P)) pairs.push([ids[i], ids[j]]);
        }
        // (A wave of four across the set made of dancers from two hands-fours, as when Gaye's Groove visits N3: hands
        // are held with whoever is beside you in it.)
        if (call.fig === 'balanceWave' && F.kind === 'longways') {
          const held = new Set(holds.filter(h => h.fig === call.fig).flatMap(h => [h.a, h.b]));
          for (const L of lines) {
            const ids = dancers.map(d => d.id).filter(id => !held.has(id) && Math.abs(end[id].x - L.cx) < 1.3);
            for (const [i, j] of waveNeighbours(ids.map(id => ({ ...end[id], a: end[id].a == null ? 0 : end[id].a })))) holds.push({ fig: call.fig, a: ids[i], ah: 'near', b: ids[j], bh: 'near', t0, t1: t0 + call.beats });
          }
        }
        if (pairs.length) {
          const inLine = new Set(pairs.flat());
          for (let i = holds.length - 1; i >= 0; i--) if (holds[i].fig === call.fig && (inLine.has(holds[i].a) || inLine.has(holds[i].b))) holds.splice(i, 1);
          for (const [a, b] of pairs) holds.push({ fig: call.fig, a, ah: 'near', b, bh: 'near', t0: t0 + u0 * call.beats, t1: t0 + call.beats });
        }
      }
      // "2nd (3rd, 4th) neighbors": each pairs with that neighbor along their side, across hands-fours; anyone whose
      // 2nd or 3rd neighbor would be past the end of the set waits for the chain to come back.
      const ord = ordWord(call.text);
      const N = ord ? { '2nd': 2, second: 2, '3rd': 3, third: 3, '4th': 4, fourth: 4 }[ord.toLowerCase()] : 0;
      if (N && fig && fig.group === 'pair' && pass.nth && Object.keys(pass.nth).length) {
        const chain = chainPairs(k, pass), mate = id => (chain ? chain.get(id) : (pass.nth[id] || [])[N - 1]), done = new Set(), waiting = new Set(pass.outs.flatMap(o => [o.couple.lark, o.couple.robin]));
        holds.length = 0; together.length = 0;   // (who dances with whom is planned afresh)
        for (const n of [...notes]) if (/start [\d.]+ m apart/.test(n)) notes.delete(n);   // (the hands-four's pairs, which aren't danced)
        for (const d of dancers) {
          const a = d.id, b = mate(a);
          if (done.has(a) || (waiting.has(a) && !(chain && chain.has(a)))) continue;
          done.add(a);
          if (b && mate(b) === a && !done.has(b)) {
            done.add(b);
            const ps = [from[a], from[b]], ctx = { p: P, cx: lineCx[a], keys: [a.endsWith('L') ? 'L1' : 'R1', b.endsWith('L') ? 'L2' : 'R2'] };
            together.push([a, b]); FIGURES[call.fig].plan(ps, call, ctx).forEach((f, i) => (fns[[a, b][i]] = f));
            addHolds(call.fig, ps, ctx, [a, b]);
          } else fns[a] = standStill(from[a]);
        }
      }
      // A neighbor further on met in passing ("N3 neighbor allemande right" after a walk on to a wave "with N3", Gaye's
      // Groove): each dances with the dancer of the other role beside them now, not their partner.
      // Shadows the same way: the nearest dancer of the other role who is neither your partner nor your neighbor in
      // this hands-four (usually in the next hands-four, beside your neighbor).
      const shadows = who === 'shadows' && fig && fig.group === 'pair' && F.kind !== 'square' && F.kind !== 'set';
      if (shadows || (!N && fig && fig.group === 'pair' && who === 'neighbors' && !nVisit && /\bN[3-9]\b/.test(call.text))) {
        const ids = dancers.map(d => d.id), done = new Set(), partnerOf = id => id.slice(0, -1) + (id.endsWith('L') ? 'R' : 'L'), waiting = new Set(pass.outs.flatMap(o => [o.couple.lark, o.couple.robin]));
        const nbr = {};
        if (shadows) for (const g of pass.groups) for (const [a, b] of [['L1', 'R2'], ['L2', 'R1']]) if (g.ids[a] && g.ids[b]) { nbr[g.ids[a]] = g.ids[b]; nbr[g.ids[b]] = g.ids[a]; }
        // (Two about as near, as in a long wave with a neighbor's dancer on each side: the one whose hand they've just been
        // holding, as "… catch shadow in left hand" has it; Nicole's step-by-step checks found shadows left with nobody.)
        const held = {}, last = calls.length ? calls[calls.length - 1] : null;
        if (last && Math.abs(last.t1 - t0) < 1e-6) for (const h of last.holds || []) if (h.b != null && !h.center && h.t1 >= t0 - 0.5) { (held[h.a] = held[h.a] || new Set()).add(h.b); (held[h.b] = held[h.b] || new Set()).add(h.a); }
        // (And, for a move by one hand, "shadows allemande left", the one on that side of them.)
        const hand = call.hand === 'R' || call.hand === 'L' ? call.hand : call.side === 'R' || call.side === 'L' ? call.side : null;
        const onSide = (a, b) => { if (!hand || from[a].a == null) return false; const sn = Math.sin(angleTo(from[a], from[b]) - from[a].a); return hand === 'L' ? sn > 0.3 : sn < -0.3; };
        const rank = (a, b) => dist(from[a], from[b]) - (held[a] && held[a].has(b) ? 0.3 : 0) - (onSide(a, b) ? 0.25 : 0);
        const near = a => ids.filter(b => b[b.length - 1] !== a[a.length - 1] && b !== partnerOf(a) && b !== nbr[a] && !waiting.has(b) && dist(from[a], from[b]) < (shadows ? 1.7 : 1.2)).sort((p, q) => rank(a, p) - rank(a, q))[0];
        // Everyone paired at once, the closest (best-ranked) pairs first, so that two about as near don't leave a dancer out.
        const match = new Map(), cand = [];
        for (const a of ids) { const nb = near(a); if (!nb) continue;
          for (const b of ids) if (a < b && b[b.length - 1] !== a[a.length - 1] && b !== partnerOf(a) && b !== nbr[a] && a !== nbr[b] && !waiting.has(a) && !waiting.has(b) && dist(from[a], from[b]) < (shadows ? 1.7 : 1.2)) cand.push([a, b, rank(a, b) + rank(b, a)]); }
        for (const [a, b] of cand.sort((x, y) => x[2] - y[2])) if (!match.has(a) && !match.has(b)) { match.set(a, b); match.set(b, a); }
        holds.length = 0; together.length = 0;
        for (const n of [...notes]) if (/start [\d.]+ m apart/.test(n)) notes.delete(n);
        for (const a of ids) {
          if (done.has(a)) continue;
          const b = match.get(a);
          if (!b || done.has(b)) {
            // (With no one there, at the end of the set, they dance it with an imaginary neighbor beside them on the
            // hand named, as dancers at the ends do, so they finish where the others do.)
            // (In a wave of four the dancers holding hands stand in its two halves: an end with the center beside it.)
            const dx = from[a].x - lineCx[a], gx = lineCx[a] + (Math.sign(dx) || 1) * (Math.abs(dx) > 0.7 ? 0.35 : 1.05);
            const alone = waiting.has(a) || Math.abs(dx) > 1.3 ? null : { x: gx, y: from[a].y, a: angleTo({ x: gx, y: from[a].y }, from[a]) };
            fns[a] = alone ? FIGURES[call.fig].plan([from[a], alone], call, { p: P, cx: lineCx[a], keys: ['L1', 'R2'] })[0] : standStill(from[a]);
            continue;
          }
          done.add(a); done.add(b);
          const ps = [from[a], from[b]], ctx = { p: P, cx: lineCx[a], keys: [a.endsWith('L') ? 'L1' : 'R1', b.endsWith('L') ? 'L2' : 'R2'] };
          together.push([a, b]); FIGURES[call.fig].plan(ps, call, ctx).forEach((f, i) => (fns[[a, b][i]] = f));
          addHolds(call.fig, ps, ctx, [a, b]);
        }
      }
      // After a move that ends "until larks meet in a temporary long wavy line" (star left 7/8, the eggbeater), the larks
      // have met the larks of the next hands-four in a line down the middle: a hand turn for them is with that one.
      const before = k > 0 ? flat[k - 1].call : null;
      if (fig && fig.group === 'pair' && (who === 'larks' || who === 'robins') && before && before.centerEnd === who && /\bmeet\b/i.test(before.text) && F.kind !== 'square' && F.kind !== 'set') {
        const role = who === 'larks' ? 'L' : 'R', ids = dancers.map(d => d.id).filter(id => id.endsWith(role) && Math.abs(from[id].x - lineCx[id]) < 0.3);
        const groupOf = id => pass.groups.findIndex(g => Object.values(g.ids).includes(id));
        const reach = a => ids.filter(b => b !== a && groupOf(b) !== groupOf(a) && dist(from[a], from[b]) < 1.4).sort((x, y) => dist(from[a], from[x]) - dist(from[a], from[y]))[0];
        const pairs = [], done = new Set();
        for (const a of ids) { const b = reach(a); if (b && !done.has(a) && !done.has(b) && reach(b) === a) { done.add(a); done.add(b); pairs.push([a, b]); } }
        if (pairs.length) {
          for (const id of ids) fns[id] = undefined;
          for (let i = holds.length - 1; i >= 0; i--) if (holds[i].a.endsWith(role) && holds[i].b && holds[i].b.endsWith(role)) holds.splice(i, 1);
          // (And they no longer dance it with the one in their own hands-four; one at the end of the line stands by.)
          for (let i = together.length - 1; i >= 0; i--) if (together[i].some(id => ids.includes(id))) together.splice(i, 1);
          for (const id of ids) if (!pairs.some(q => q.includes(id))) fns[id] = standStill(from[id]);
          for (const [a, b] of pairs) {
            const ps = [from[a], from[b]], ctx = { p: P, cx: lineCx[a], keys: [role + '1', role + '2'] };
            together.push([a, b]); FIGURES[call.fig].plan(ps, call, ctx).forEach((f, i) => (fns[[a, b][i]] = f));
            addHolds(call.fig, ps, ctx, [a, b]);
          }
        }
      }
      // A figure for two on a diagonal ("pull by right diagonal", "larks pull by right - next lark is on left
      // diagonal"): each dances with whoever stands across the set and a place along on that side (as they face
      // across), of the role named if one is.
      if ((useDiag || across) && fig.group === 'pair') {
        const ids = dancers.map(d => d.id), waiting = new Set(e.zip ? [] : pass.outs.flatMap(o => [o.couple.lark, o.couple.robin])), step = across ? 0 : call.diag === 'L' ? 1 : -1;
        const role = who === 'larks' ? 'L' : who === 'robins' ? 'R' : null, row = P.neighborGap;
        const target = a => { const left = from[a].x < lineCx[a]; return { x: 2 * lineCx[a] - from[a].x, y: from[a].y + (left ? step : -step) * row }; };
        const pick = a => ids.filter(b => b !== a && !waiting.has(b) && lineCx[b] === lineCx[a] && (from[b].x < lineCx[b]) !== (from[a].x < lineCx[a]) && (!role || b.endsWith(role)) && (!call.sameRole || b.slice(-1) === a.slice(-1)))
          .map(b => [b, dist(from[b], target(a))]).filter(([, d]) => d < 0.6 * row).sort((x, y) => x[1] - y[1])[0]?.[0];
        for (const id of ids) if (!role || id.endsWith(role)) { fns[id] = undefined; }
        for (let i = holds.length - 1; i >= 0; i--) if (!role || holds[i].a.endsWith(role)) holds.splice(i, 1);
        for (let i = together.length - 1; i >= 0; i--) if (together[i].length === 2 && together[i].some(id => !role || id.endsWith(role))) together.splice(i, 1);
        const done = new Set();
        for (const a of ids) {
          if (done.has(a) || (role && !a.endsWith(role))) continue;
          const b = pick(a);
          if (!b || done.has(b) || pick(b) !== a) continue;
          done.add(a); done.add(b);
          const ps = [from[a], from[b]], ctx = { p: P, cx: lineCx[a], keys: [a.endsWith('L') ? 'L1' : 'R1', b.endsWith('L') ? 'L2' : 'R2'] };
          together.push([a, b]); FIGURES[call.fig].plan(ps, call, ctx).forEach((f, i) => (fns[[a, b][i]] = f));
          addHolds(call.fig, ps, ctx, [a, b]);
        }
      }
      // Single file around the whole set: everyone in each line, couples waiting at the ends too.
      if (call.fig === 'singleFile' && call.scope === 'set' && (F.kind === 'longways' || F.kind === 'becket')) {
        for (let i = holds.length - 1; i >= 0; i--) if (holds[i].fig === 'singleFile') holds.splice(i, 1);
        for (const L of lines) {
          const ids = dancers.map(d => d.id).filter(id => lines.reduce((b, M) => (Math.abs(M.cx - from[id].x) < Math.abs(b.cx - from[id].x) ? M : b)) === L);
          singleFileSet(ids.map(id => from[id]), L.cx, P, call, ids).forEach((f, i) => (fns[ids[i]] = f));
        }
      }
      // "Return": each dancer goes back along the way they came in the move before, turned round to face where they go,
      // and turns back at the end to face as they did when it began.
      if (call.fig === 'retrace') {
        holds.length = 0;
        for (const d of dancers) {
          const sg = segs[d.id][segs[d.id].length - 1];
          if (!sg || Math.abs(sg.t1 - t0) > 1e-6) { const q = { ...from[d.id] }; fns[d.id] = () => q; continue; }
          const f = sg.f, turn = u => (u < 0.15 ? mj(u / 0.15) : u > 0.85 ? mj((1 - u) / 0.15) : 1);
          fns[d.id] = u => { const p = f(1 - clamp01(u)); return { x: p.x, y: p.y, a: p.a + Math.PI * turn(clamp01(u)) }; };
        }
      }
      // "… until robins stand left shoulder to left shoulder in the middle": as the move ends, each of them steps beside
      // the nearest dancer of their role, midway between them, with that shoulder toward them, facing as they were.
      if (call.endMiddle) {
        const role = call.endMiddle.who === 'larks' ? 'L' : 'R', ids = dancers.map(d => d.id).filter(id => id.endsWith(role) && fns[id]);
        const end = Object.fromEntries(ids.map(id => [id, fns[id](1)]));
        const near = a => ids.filter(b => b !== a && dist(end[a], end[b]) < 1.6).sort((x, y) => dist(end[a], end[x]) - dist(end[a], end[y]))[0];
        for (const a of ids) {
          const b = near(a);
          if (!b || near(b) !== a) continue;
          const e = end[a], m = mid(end[a], end[b]), side = call.endMiddle.side === 'L' ? 1 : -1;
          const tx = m.x - side * 0.22 * Math.cos(e.a + Math.PI / 2), ty = m.y - side * 0.22 * Math.sin(e.a + Math.PI / 2), f = fns[a];
          fns[a] = u => { const p = f(u), w = mj(clamp01((u - 0.7) / 0.3)); return w > 0 ? { ...p, x: p.x + (tx - e.x) * w, y: p.y + (ty - e.y) * w } : p; };
        }
      }
      for (const d of dancers) if (!fns[d.id]) fns[d.id] = standStill(from[d.id]);
      // Nobody hops: a move that would start a dancer a little away from where they stand (a figure planned from a
      // tidier place than they're in) has them ease into it over its first beat instead.
      for (const d of dancers) {
        const f = fns[d.id], p0 = f(0), q = from[d.id], ox = q.x - p0.x, oy = q.y - p0.y;
        if (Math.hypot(ox, oy) < 0.005 || !(call.beats > 0) || call.rocked) continue;   // (out of a balance's stretch they start from there: rockGap)
        const span = Math.min(1, 1 / call.beats);
        fns[d.id] = u => { const p = f(u), w = 1 - mj(clamp01(u / span)); return w > 0 ? { ...p, x: p.x + ox * w, y: p.y + oy * w } : p; };
      }
      return { fns, notes, holds, together, acts };
    };

    // Where each dancer should be after a time through, if the dance progresses as it should.
    const expectAfter = (pass, from, n = nProg) => {
      const want = {};
      for (const g of pass.groups) {
        if (g.center || g.longSet) continue;   // squares and fixed sets are checked at the end of each time through (squareWant)
        g.members.forEach((c, i) => {
          for (const id of [c.lark, c.robin]) {
            const p = from[id];
            if (F.kind === 'sicilian') {
              const L = lines[c.line], th = (c.role === 'ones' ? 1 : -1) * n * L.dphi, dx = p.x - L.center.x, dy = p.y - L.center.y;
              want[id] = { x: L.center.x + dx * Math.cos(th) - dy * Math.sin(th), y: L.center.y + dx * Math.sin(th) + dy * Math.cos(th), a: p.a + th };
            } else {
              const step = F.kind === 'f4f' ? P.partnerGap : F.kind === 'tempest' ? TEMPEST_STEP : P.neighborGap;
              const dy = F.kind === 'triple' ? (i === 0 ? -n : i === 1 ? n : 0) : c.role === 'ones' ? -n : n;
              want[id] = { x: p.x, y: p.y + dy * step, a: p.a };
            }
          }
        });
      }
      for (const o of pass.outs) {
        for (const r of ['lark', 'robin']) {
          const e = (o.rest || o.later || o.to)[r], id = o.couple[r];   // (where they wait, or the place they step along into)
          want[id] = { x: e.x, y: e.y, a: e.a != null ? e.a : e.x > o.cx ? Math.PI : 0 };   // facing in across the set
        }
      }
      return want;
    };

    // Squares don't progress along a line: after each time through, everyone should stand in a place in a
    // square (a lark's or a robin's spot), facing roughly toward its center: they may already be turning toward
    // the next figure (a corner swing). Partners may have changed.
    // Fixed sets are checked the same way: everyone in a place in their set (either side), facing across.
    const squareWant = after => {
      const spots = F.kind === 'set'
        ? lines.flatMap(L => L.places.flatMap(y => [-1, 1].map(side => { const q = { x: L.cx + side * P.partnerGap / 2, y, a: side > 0 ? Math.PI : 0 }; return { lark: q, robin: q }; })))
        : lines.flatMap(sq => Array.from({ length: sq.n }, (_, i) => slotPlaces(sq, i + 1, P))), want = {};
      for (const d of dancers) {
        const e = after[d.id], q = spots.map(s => s[d.role]).reduce((b, q) => (dist(q, e) < dist(b, e) ? q : b));
        want[d.id] = { ...q, a: Math.abs(wrap(e.a - q.a)) < Math.PI / 2 ? e.a : q.a };
      }
      return want;
    };

    // (Starting in waves, the hands-fours are the ones they stepped into the waves from.)
    // Couples waiting at the ends go forward and back with their line when the lines go forward and back (Ryan), so
    // they get out of the way after it rather than during it, holding hands across the set; likewise they walk down
    // the hall and back with the lines first.
    const leadIn = (ps, k, t) => {
      let i = k, lead = 0;
      const withLines = q => q.call.fig === 'longLines' || cornersByRole(q.call) || ((F.kind === 'longways' || F.kind === 'becket') && ['downHall', 'upHall', 'turnAsCouple', 'turnAlone'].includes(q.call.fig));
      while (i < flat.length && withLines(flat[i]) && lead < perPass) lead += flat[i++].call.beats;
      // (Only where there's time to cross before the dance comes round again.)
      if (lead && lead + crossBeats <= perPass) ps.crossFrom = (ps.crossFrom != null ? ps.crossFrom : t) + lead;
    };
    // When a couple waiting at an end is next needed, counting on from call k at time t: when the hands-fours next change
    // and they come back in (`due`), or earlier, when a chain along the set (3, 33-33) reaches them; and when this stage of
    // the time through ends (`life`), at the end of the time through or a change of neighbors partway through.
    const waitTimes = (k, t) => {
      let life = Infinity;
      for (let n = 0, j = k; n < 2 * flat.length; n++, j = (j + 1) % flat.length) {
        if (alongSet && /^(2nd|3rd|4th|second|third|fourth)$/i.test(ordWord(flat[j].call.text) || '')) return { life, due: t };
        if (j === standFrom) return { life: t, due: t };   // (the first move on a diagonal takes them in)
        t += flat[j].call.beats;
        const regroup = j < flat.length - 1 && regroupAfter.has(j), end = j === flat.length - 1;
        if ((regroup || end) && life === Infinity) life = t;
        if (regroup || (end && endChange)) return { life, due: t };
      }
      return { life, due: null };
    };
    // Waiting couples' timing (Ryan): at the start of their wait (after long lines with their line) they get out of the
    // way, just beyond the set (startPass's `park`), and about 4 beats before they're needed they walk into their place,
    // arriving as the couple coming to meet them does. A couple that waits again before coming back in (the top of a
    // triple minor) stays where it is. Without time for both, they go straight to their place.
    const timeWaits = (ps, k, t) => {
      const start = ps.crossFrom != null ? ps.crossFrom : t, { life, due } = waitTimes(k, t), from = ps.from0, cb = crossBeats;
      // (A move of theirs, planned from where they stand: `make` plans it again from wherever they are when it starts.)
      const going = (o, s0, b, to, q) => { const w = { s0, s1: s0 + b, make: q => couplePath(o, q, to, b) }; w.f = w.make(q); return w; };
      for (const o of ps.outs) {
        if (!o.park) continue;
        const c = o.couple, { lark, robin } = c;
        // Facing: waiting clear of the set they face along it, into the set; in their place they face in across it.
        for (const r of ['lark', 'robin']) {
          const pk = o.park[r], e = o.to[r];
          ps.inFn[c[r]] = q => (dist(q, pk) < 0.15 ? pk.a : e.a != null && dist(q, e) < 0.15 ? e.a : faceInFrom(q, o.cx));
        }
        // (Partway through stepping in as one stage of the time through ends and the next begins: they keep going.)
        if (c.stepIn && c.stepIn.s0 < t - 1e-9 && c.stepIn.s1 > t + 1e-9) { o.stepIn = c.stepIn; continue; }
        c.stepIn = null;
        const atPark = near2(from, o, o.park), comes = o.flips && due != null;
        if (comes && due - start >= (atPark ? 0 : cb) + 4) {
          if (!atPark) o.cross = going(o, start, cb, o.park, from);
          o.stepIn = c.stepIn = { s0: due - 4, s1: due, make: q => stepInPath(o, { lark: q[lark], robin: q[robin] }, o.to) };
          o.stepIn.f = stepInPath(o, o.park, o.to);
        } else if (comes) {
          const b = Math.max(1, Math.min(cb, due - start));
          if (!near2(from, o, o.to)) o.cross = going(o, start, b, o.to, from);
        } else {
          o.rest = o.park;
          const b = Math.min(cb, life - start);
          if (!atPark && b >= 1) o.cross = going(o, start, b, o.park, from);
        }
      }
    };

    let t = 0, pass = startPass(pose, 0, false, null, false, layout0), regroupWant = null;
    // With more than one change of neighbors in a time through (a double progression's zipper, Beneficial Tradition),
    // each change is checked on its own: everyone one step along, and couples at the ends out or back in as that
    // change has them (Nicole: checked over the whole time through, the couples at the ends looked lost).
    // (Each change is compared with the same change in the next time through, as the dance stands the same way at
    // both; the dancers should be the whole progression along.)
    const stageWant = new Map(), stageChecks = []; let stageN = 0;
    const stageCheck = (p, after, next, at) => {
      if (changes < 2) return;
      const ci = stageN++ % changes, was = stageWant.get(ci);
      // (A couple stepping out at the end of the set right at this change is checked by where the next stage has them.)
      const stepping = new Set(next.outs.flatMap(o => [o.couple.lark, o.couple.robin]));
      if (was) stageChecks.push({ p: was.p, at, ...checkPass(Object.fromEntries(Object.entries(was.want).filter(([id]) => !stepping.has(id))), after) });
      stageWant.set(ci, { p, want: expectAfter(next, after) });
    };
    // How far each couple has come round since the start of the time through, when it's danced by where they stand: the
    // dance progresses if everyone ends beside their partner, all the same number of places along.
    const standCheck = (after, at, p) => {
      const far = c => { const len = ringLen(c.line), a = ringAt(homeOf(c.lark, after[c.lark])), b = ringAt(homeOf(c.robin, after[c.robin])); let gap = b - a; gap -= len * Math.round(gap / len);
        if (Math.abs(gap) > 0.3) return null; const d = a + gap / 2 - c.standAt; return ((d % len) + len) % len; };
      const gone = couples.map(far), near = (x, n, len) => x != null && Math.abs(x - n - len * Math.round((x - n) / len)) < 0.3;
      if (p === 0 && !opts.places) { const n = Math.round(gone.filter(x => x != null)[0] || 0); nProg = n; }
      const off = couples.filter((c, i) => !(nProg > 0 && near(gone[i], nProg, ringLen(c.line)))).flatMap(c => [c.lark, c.robin]);
      return { good: dancers.length - off.length, total: dancers.length, off, at };
    };
    pass.k0 = 0;
    if (standFrom === 0) pass = standPass(pass, pose, flat[0]);
    if (pass.outs.length) { leadIn(pass, 0, 0); timeWaits(pass, 0, 0); }
    // Couples waiting out at an end: the one who came back in is in its group again; the waiting ones count a wait
    // and, if it's time, switch role (done when the hands-fours re-form).
    const endOfWait = pass => {
      for (const g of pass.groups) for (const c of g.members) c.waits = 0;
      for (const o of pass.outs) { o.couple.waits++; if (o.flips) { o.couple.role = o.couple.role === 'ones' ? 'twos' : 'ones'; o.couple.waits = 0; } }
    };
    for (let p = 0; p < passes; p++) {
      const passStart = t, before = pose;
      // (How the hands-fours stand, for the page to outline them: at the start of the time through, and again at each
      // change of neighbors partway through it, in stages.)
      const setting = (pass, pose) => ({
        groups: pass.groups.map(g => ({ line: g.line, cx: g.cx, cy: g.cy, ones: g.ones.id, twos: g.twos ? g.twos.id : null, members: g.members.map(c => c.id), square: g.square, set: !!g.longSet,
          frame: g.frame, pts: Object.values(g.ids).map(id => ({ x: pose[id].x, y: pose[id].y })) })),
        outs: pass.outs.map(o => ({ couple: o.couple.id, end: o.end, to: o.to, park: o.park })),
      });
      passInfo.push({ t0: t, want: expectAfter(pass, pose), ...setting(pass, pose), stages: [] });
      let k = 0;
      for (const part of dance.parts) {
        const pt0 = t;
        for (const call of danced(part)) {
          const { fig } = flat[k], t0 = t, t1 = t + call.beats;
          const { fns, notes, holds, together, acts } = planCall(k, pose, pass, t0);
          // Look ahead: plan the next call (in the next time through, after the last one) from where
          // everyone ends, to learn which way it wants each dancer to face.
          const ends = {};
          // Figures danced from a wave (who faces in or out is part of the formation) see each dancer's facing;
          // other figures are looked at without it, so they say which way they want dancers to face.
          const last = k === flat.length - 1, nextFig = flat[last ? 0 : k + 1].fig, keep = nextFig && nextFig.keepsFacing;
          // (Regrouping partway through also sees which way everyone faces: couples facing up or down the hall
          // after promenading round the set pair with the couple they face.)
          const facing = {};
          for (const d of dancers) { const e = fns[d.id](1); ends[d.id] = keep ? { x: e.x, y: e.y, a: e.a } : { x: e.x, y: e.y }; facing[d.id] = { x: e.x, y: e.y, a: e.a }; }
          let nextPass = pass;
          // Couples who moved to the next square dance the rest of this time through in their new squares.
          if (!last && F.kind === 'square' && call.fig === 'nextSquare') nextPass = startPass(ends, pass.t0);
          // Progressing partway through: this is where couples change neighbors and roles, so the progression is
          // checked from one such moment to the next (each time through's check is made at the next one).
          if (!last && regroupAfter.has(k)) {
            // (The time through is checked from one first change to the next.)
            if (k === firstChange) { if (regroupWant) passInfo[p - 1].check = { ...checkPass(regroupWant, ends), at: t1 }; }
            endOfWait(pass);
            nextPass = startPass(roundTheSet ? facing : ends, pass.t0, true, pass); nextPass.k0 = k + 1;
            passInfo[p].stages.push({ t0: t1, ...setting(nextPass, ends) });
            // (Without time to cross over before the time through ends, they cross at the start of the next.)
            const left = pass.t0 + perPass - t1;
            for (const o of nextPass.outs) if (o.crossNow && left < crossBeats) {
              const { lark, robin } = o.couple;
              o.couple.waitTo = o.later = o.to; o.to = { lark: { ...ends[lark] }, robin: { ...ends[robin] } };
              delete nextPass.cross[lark]; delete nextPass.cross[robin]; o.crossNow = false;
            }
            if (nextPass.outs.some(o => o.crossNow || o.park)) nextPass.crossFrom = t1;
            if (k === firstChange) regroupWant = expectAfter(nextPass, ends);
            stageCheck(p, ends, nextPass, t1);
          }
          // Following people by where they stand: hands-fours form afresh for a move on a diagonal, and again after it, with
          // whoever is there; in between, everyone stays with the four they're with.
          const onDiag = q => !!(q.call.diag && q.fig && q.fig.group === 'four');
          if (!last && standFrom >= 0 && k + 1 >= standFrom && (onDiag(flat[k]) || onDiag(flat[k + 1]))) {
            nextPass = standPass(pass, ends, flat[k + 1]);
            passInfo[p].stages.push({ t0: t1, ...setting(nextPass, ends) });
          }
          if (last && opts.stand) passInfo[p].check = standCheck(ends, t1, p);
          if (last) {
            if (endChange) endOfWait(pass);
            nextPass = startPass(ends, t1, false, pass, !endChange); nextPass.k0 = 0;
            if (standFrom === 0) nextPass = standPass(nextPass, ends, flat[0]);   // (a dance whose first move is on the diagonal)
            if (endChange) stageCheck(p, ends, nextPass, t1);
          }
          if (nextPass !== pass && nextPass.outs.length) { leadIn(nextPass, last ? 0 : k + 1, t1); timeWaits(nextPass, last ? 0 : k + 1, t1); }
          // A dance that doesn't loop (a single-move preview) ends without turning toward a next figure.
          const next = last && p === passes - 1 && opts.loop === false ? null : planCall(last ? 0 : k + 1, ends, nextPass, t1).fns;
          const newPose = {}, turned = {};
          for (const d of dancers) {
            const f0 = fns[d.id], end = f0(1);
            const inward = nextPass.inFn[d.id] || (q => faceInFrom(q, lineCx[d.id]));
            const target = !next ? null : !next[d.id].still ? next[d.id](0).a : inward(end);
            // (A swing ends as it says, facing across into the set unless told otherwise (Ryan): at most a slight turn
            // toward the next figure, as into a ring; anything more, the next figure turns them from there.)
            const swingEnd = call.fig === 'swing' && fig && !(target != null && end.a != null && Math.abs(wrap(target - end.a)) < Math.PI / 4);
            turned[d.id] = swingEnd ? f0 : fig || !f0.still ? turnAtEnd(f0, target, call.beats) : f0;
          }
          // Long lines forward, coming back in the move after (see danced, above): the step is laid over both moves, so
          // everything is still planned from the dancers' places in the lines.
          const lay = {};
          for (const d of dancers) {
            const f = turned[d.id];
            if (call.linesGo) {
              const a = f(0), m = f(0.5), s = (lineStep[d.id] = { x: m.x - a.x, y: m.y - a.y });
              lay[d.id] = s; turned[d.id] = u => { const q = f(u), b = march(u / 2) - march(u); return { ...q, x: q.x + s.x * b, y: q.y + s.y * b }; };
            } else if (call.linesCome && lineStep[d.id]) {
              const s = lineStep[d.id]; turned[d.id] = u => { const q = f(u), b = bump(0.5 + u / 2); return { ...q, x: q.x + s.x * b, y: q.y + s.y * b }; };
            }
          }
          // (Partners in promenade hold step aside together: nobody may come between their joined hands.)
          const bound = holds.filter(h => h.b != null && /^promenade|^starPromenade/.test(h.fig)).map(h => [h.a, h.b]);
          const room = opts.room === false ? { fs: turned, bumps: [] } : makeRoom(turned, dancers.map(d => d.id), call.beats, P, bound);
          for (const d of dancers) {
            const f = room.fs[d.id];
            segs[d.id].push({ t0, t1, f });
            newPose[d.id] = f(1); if (fns[d.id].home) newPose[d.id] = { ...newPose[d.id], x: fns[d.id].home.x, y: fns[d.id].home.y }; if (lay[d.id]) newPose[d.id] = { ...newPose[d.id], x: newPose[d.id].x - lay[d.id].x, y: newPose[d.id].y - lay[d.id].y };
          }
          pose = newPose;
          // Puzzled dancers (drawn with a speech bubble): everyone, through a figure the simulator can't read (they
          // stand there); and two dancers who bump, for a moment around when they do.
          if (!fig) for (const d of dancers) puzzled.push({ id: d.id, t0, t1, why: 'unread' });
          for (const b of room.bumps) for (const id of [b.a, b.b]) puzzled.push({ id, t0: t0 + b.u * call.beats - 0.75, t1: t0 + b.u * call.beats + 0.75, why: 'bump' });
          if (p === 0) {
            for (const n of notes) warnings.push({ level: 'warn', text: `${part.name}: “${call.text}”: ${n}.` });
            if (room.bumps.length) {
              const b = room.bumps.reduce((x, y) => (y.d < x.d ? y : x)), who = id => { const d = dancers.find(q => q.id === id); return `${d.role} ${d.num}`; };
              warnings.push({ level: 'warn', bump: true, text: `${part.name}: “${call.text}”: ${who(b.a)} and ${who(b.b)} bump into each other${room.bumps.length > 1 ? `, and ${room.bumps.length - 1} other pair${room.bumps.length > 2 ? 's' : ''}` : ''} (${b.d.toFixed(2)} m apart, beat ${(b.u * call.beats).toFixed(1)}).` });
            }
            // Quick for how far it goes (a tenth under is close enough: 8 beats for a do-si-do 1½ isn't).
            const need = beatsFor(call), far = PACE[call.fig];
            if (need && call.beats < need * 0.9 && !call.shared) warnings.push({ level: 'info', text: `${part.name}: “${call.text}” gets ${call.beats} beats; ${far ? `going that far takes about ${Math.round(need * 2) / 2} at a comfortable walk` : `${SOURCE[call.fig] || 'the ContraLab timing chart'} gives it ${need}`}. Expect it to feel quick.` });
            if ((call.beats === 8 && t0 % 8) || (call.beats === 16 && t0 % 16)) warnings.push({ level: 'info', text: `${part.name}: “${call.text}” is ${call.beats} beats but starts partway through a musical phrase.` });
          }
          // Hands already joined keep hold (Nicole: "allemande to short wavy lines", then "balance the wave": the
          // allemande hands stay joined into the wave rather than letting go and taking hold again a beat later).
          const prevCall = calls.length ? calls[calls.length - 1] : null;
          if (prevCall && prevCall.t1 === t0) for (const h of holds) {
            if (h.b == null || !(h.t0 > t0) || h.t0 - t0 > (call.fig === 'formWave' ? call.beats : 1)) continue;   // (a hold taken at once, or forming a wave)
            const same = (x, y) => x === y || x === 'near' || y === 'near';   // (and by the same hands)
            const kept = prevCall.holds.find(q => q.b != null && q.t1 >= t0 - 1e-6 && ((q.a === h.a && q.b === h.b && same(q.ah, h.ah) && same(q.bh, h.bh)) || (q.a === h.b && q.b === h.a && same(q.ah, h.bh) && same(q.bh, h.ah))));
            if (kept) h.t0 = t0;
          }
          // Out of a balance by both hands into a swing: the hands out to the side are joined already, and stay so; the other two
          // let go as they start to pull in, and go in one sweep (from `after`, `sweep` beats long) to the back and the shoulder.
          if (prevCall && prevCall.t1 === t0 && call.fig === 'swing') for (const h of [...holds]) {
            if (!h.frame) continue;
            const was = prevCall.fig === 'balance' && prevCall.both && prevCall.holds.filter(q => [q.a, q.b].includes(h.a) && [q.a, q.b].includes(h.b)); if (!was || was.length < 2) continue;
            const mine = was.find(q => (q.a === h.a ? q.ah : q.bh) === h.ah);
            if (!BODY_SPOTS.has(h.bh)) { h.t0 = t0; h.frameAt = t0 - 0.5; }
            else { h.t0 = t0 - 0.5; mine.t1 = h.t0; h.after = { a: mine.a, ah: mine.ah, b: mine.b, bh: mine.bh }; h.sweep = 1.5; }
          }
          calls.push({ ...flat[k].call, part: part.name, pass: p, t0, t1, ...(Object.keys(acts || {}).length ? { acts } : {}), flagged: notes.size > 0 || !fig, holds, together, fours: foursOf(together, holds, pass, [0, 0.5, 1].map(u => Object.fromEntries(dancers.map(d => [d.id, room.fs[d.id](u)])))) });
          t = t1; k++;
          pass = nextPass;
        }
        if (p === 0) {
          parts.push({ name: part.name, t0: pt0, t1: t });
          if (t - pt0 !== 16) warnings.push({ level: CONTRA_LEN ? 'bad' : 'warn', text: `${part.name} is ${t - pt0} beats long; a part is ${CONTRA_LEN ? '' : 'usually '}16.` });
        }
      }
      if (F.kind === 'square' || F.kind === 'set') passInfo[p].want = squareWant(pose);
      if (!regroupAfter.size && !opts.stand) passInfo[p].check = { ...checkPass(passInfo[p].want, pose), at: t };
    }
    // (Checked change by change as well: each dancer is checked at every change of the time through, and is where
    // the progression wants them when they are at one of them: a couple near the end of the set is stepping out or
    // back in at one change or another, Nicole's "lost" couples at the ends of Beneficial Tradition.)
    if (changes > 1) passInfo.forEach((pi, p) => {
      const mine = stageChecks.filter(q => q.p === p); if (!mine.length) return;
      const off = mine.map(q => q.off).reduce((a, b) => a.filter(id => b.includes(id))), total = Object.keys(pi.want).length;
      if (!pi.check || pi.check.off.length > off.length) pi.check = { good: total - off.length, total, off, at: mine[mine.length - 1].at };
    });
    // The last time through of a dance that progresses partway through has no next changeover to check it at.
    for (const pi of passInfo) if (!pi.check) { const n = Object.keys(pi.want).length; pi.check = { good: n, total: n, off: [], unchecked: true }; }
    // A time through in which no hands-fours form at all (everyone waiting out) has lost the dance, whatever else says.
    if (F.kind !== 'square' && F.kind !== 'set' && couples.length >= 4) for (const pi of passInfo) if (!pi.groups.length) pi.check = { ...pi.check, good: 0, off: Object.keys(pi.want) };
    if (perPass === 96 && parts.length === 6 && parts.every(q => q.t1 - q.t0 === 16)) warnings.push({ level: 'info', text: 'The dance is 96 beats long, six parts of 16: it needs a tune of 48 bars (three parts, AABBCC), not the usual 32.' });
    else if (perPass !== (dance.twice ? 128 : 64)) warnings.push({ level: CONTRA_LEN ? 'bad' : 'warn', text: `The dance is ${perPass} beats long; ${dance.twice ? 'two times through the tune is 128 (eight parts of 16)' : `a contra is ${CONTRA_LEN ? '' : 'usually '}64 (four parts of 16)`}.` });
    // And dancers who end a time through somewhere the progression didn't mean them to be: lost, for a few beats
    // either side of it.
    for (const pi of passInfo) if (pi.check.at != null) for (const id of pi.check.off) puzzled.push({ id, t0: pi.check.at - 4, t1: pi.check.at + 4, why: 'lost' });
    joinHolds(calls);
    const poseThen = (id, t) => { const i = calls.findIndex(k => k.t1 >= t), sg = segs[id][Math.max(0, i)]; return sg.f(clamp01((t - sg.t0) / (sg.t1 - sg.t0))); };
    // A hold "by the nearer hands" keeps the same hands all the way through (Ryan: hands shouldn't alternate very
    // rapidly). Two dancers nearly face to face are about as near by either hand, and choosing afresh every moment
    // flips between them; so each hold takes the hand that is nearer most of the time it is held, once.
    // And no hold is shorter than a beat (Ryan: no extremely fast hand holding): a touch in passing (a pull by in a grand
    // right and left, a hand in a hey) is held for a beat about its middle, within its figure's time, so the hand
    // is seen to take hold and let go rather than flash.
    for (const k of calls) for (const h of k.holds || []) {
      const len = h.t1 - h.t0;
      if (len >= MIN_HOLD - 1e-9) continue;
      const m = (h.t0 + h.t1) / 2, half = Math.min(MIN_HOLD, k.t1 - k.t0) / 2, c = Math.max(k.t0 + half, Math.min(k.t1 - half, m));
      h.t0 = Math.min(h.t0, c - half); h.t1 = Math.max(h.t1, c + half);
    }
    // (A dancer holding two people at once with "nearer hands" gives them one hand each.)
    for (const k of calls) {
      const taken = [], free = (id, hand, h) => !taken.some(q => q.id === id && q.hand === hand && q.h.t0 < h.t1 && h.t0 < q.h.t1 && q.with !== (id === h.a ? h.b : h.a));
      const pick = (id, vote, h) => { const want = vote >= 0 ? 'R' : 'L', other = want === 'R' ? 'L' : 'R'; return free(id, want, h) || !free(id, other, h) ? want : other; };
      for (const h of k.holds || []) if (!h.center) {
        if (h.ah !== 'near') taken.push({ id: h.a, hand: h.ah, h, with: h.b });
        if (h.b != null && h.bh !== 'near' && !BODY_SPOTS.has(h.bh)) taken.push({ id: h.b, hand: h.bh, h, with: h.a });
      }
      for (const h of k.holds || []) {
        if (h.center || (h.ah !== 'near' && h.bh !== 'near')) continue;
        const a0 = h.t0 + Math.min(0.4, (h.t1 - h.t0) / 4), a1 = h.t1 - Math.min(0.4, (h.t1 - h.t0) / 4), votes = { a: 0, b: 0 };
        for (let i = 0; i < 7; i++) {
          const t = lerp(a0, a1, i / 6), pa = poseThen(h.a, t), pb = poseThen(h.b, t);
          votes.a += nearHand(pa, pb) === 'R' ? 1 : -1; votes.b += nearHand(pb, pa) === 'R' ? 1 : -1;
        }
        if (h.ah === 'near') { h.ah = pick(h.a, votes.a, h); taken.push({ id: h.a, hand: h.ah, h, with: h.b }); }
        if (h.bh === 'near') { h.bh = pick(h.b, votes.b, h); taken.push({ id: h.b, hand: h.bh, h, with: h.a }); }
      }
    }
    // One hand, one job (Nicole): a hand let go of one hold before it takes the next. Where the simulator has a hand in
    // two holds at once (a circle that ends in a wave, an allemande into a line), the earlier lets go as the later takes
    // hold, a quarter of a beat before; a hand's job doesn't start before the one it follows has ended.
    {
      const uses = new Map(), use = (id, hand, h) => { const key = id + hand; if (!uses.has(key)) uses.set(key, []); uses.get(key).push(h); };
      for (const h of new Set(calls.flatMap(k => k.holds || []))) {
        if (h.center) { use(h.a, h.ah === 'L' ? 'L' : 'R', h); continue; }
        use(h.a, h.ah, h); if (h.b != null && !BODY_SPOTS.has(h.bh)) use(h.b, h.bh, h);
      }
      for (const list of uses.values()) {
        list.sort((x, y) => x.t0 - y.t0);
        for (let i = 1; i < list.length; i++) for (let j = 0; j < i; j++) {
          const e = list[j], l = list[i];
          if (e === l || l.t1 <= e.t0 + 1e-9) continue;
          // (A hand that goes straight from one person to another, the one hold ending as the next starts, lets go an
          // eighth of a beat first; one that carries on holding the same hand of the same person needs no gap.)
          const touch = e.t1 <= l.t0 + 1e-9, same = (e.a === l.a && e.b === l.b && e.ah === l.ah && e.bh === l.bh) || (e.a === l.b && e.b === l.a && e.ah === l.bh && e.bh === l.ah);
          if (touch && (same || l.after || e.t1 < l.t0 - 0.06)) continue;
          if (e.t1 <= l.t1) e.t1 = Math.max(e.t0 + 0.25, l.t0 - (touch ? 0.125 : 0.25));   // (the earlier hold lets go)
          if (e.t1 > l.t0 - 0.06) l.t0 = Math.min(l.t1 - 0.25, e.t1 + 0.125);   // (or the later waits for it)
        }
      }
    }
    warnings.push(...handChecks(calls.filter(k => k.pass === 0), poseThen));

    // In a Sicilian circle nobody is ever out (Nicole): it's a ring, so every couple always has a couple to dance with.
    if (F.kind === 'sicilian') {
      const outAt = passInfo.findIndex(pi => pi.outs.length || pi.stages.some(st => (st.outs || []).length));
      if (outAt >= 0) warnings.push({ level: 'bad', text: `Time ${outAt + 1} through: a couple is left out, but in a Sicilian circle every couple always has a couple to dance with. The simulator lost track of who dances with whom.` });
    }
    const xs = Object.values(start).map(p => p.x), ys = Object.values(start).map(p => p.y);
    // (The floor shows where everyone starts, and more where dancers go well beyond it along the set: couples
    // waiting a place further out at the ends, as in Gaye's Groove.)
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (F.kind === 'longways' || F.kind === 'becket') for (const id in segs) for (const sg of segs[id]) for (const u of [0, 0.5, 1]) { const y = sg.f(u).y; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (lo < Math.min(...ys) - 0.3) ys.push(lo);
    if (hi > Math.max(...ys) + 0.3) ys.push(hi);
    const result = {
      twice: !!dance.twice, P, kind: F.kind, dancers, couples, start, segs, calls, parts, passes: passInfo, perPass, total: t, warnings, final: pose, puzzled,
      progression: summarize(passInfo, nProg), changeAfter: opts.stand ? flat.map((q, i) => i).filter(i => i >= standFrom && flat[i].call.diag && flat[i].fig && flat[i].call.fig !== 'chain') : [...regroupAfter], swingSure, changeAtEnd: endChange && !opts.stand, stand: !!opts.stand, flatCalls: flat.map(e => e.call),
      bounds: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
    };
    if (opts.logic !== false) warnings.push(...moveChecks(result));
    return result;
  }

