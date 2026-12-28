  const CUE = /^(?:(?:\S+\s+)?(?:look|find)\b|return to\b|open up\b|stay(?:ing)? with\b|meanwhile\b)|\b(?:take|catch|drop|join)\b.*\bhands?\b|\bdrop out\b|\bturn out\b|:\s*$/i;
  function parseDance(src) {
    // (Its made moves first, so that its lines can name them: see "Moves people make".)
    const made = [...String(src).matchAll(/^[ \t]*Move:[ \t]*([A-Za-z0-9_-]{12,})[ \t]*$/gmi)].map(q => unpackMove(q[1])).filter(Boolean), names = new Set();
    const list = made.filter(m => !names.has(m.name.toLowerCase()) && names.add(m.name.toLowerCase())).slice(0, 40), d = withMoves(list, () => readDance(src)); if (list.length) d.made = list; return d;
  }
  function readDance(src) {
    // Copied from The Caller's Box with its glossary links ("[Women](https://…#women) [allemande](…)"): the words only.
    src = String(src).replace(/\[([^\]\n]*)\]\((?:https?:)?[^)\s]*\)/g, '$1');
    // Copied from a ContraDB page: each figure's beats on a line of their own (after the part's name, "A1  2"), the
    // figure on the next line. Written as "(2) slide left along set".
    {
      // (Only once the parts have begun: a dance may be called "111".)
      const ls = src.split(/\r?\n/), out = [], beatsOnly = /^\s*(?:(2?[A-D][1-4]?)\s+)?(\d+(?:\.\d+)?)\s*$/;
      let inParts = false;
      for (let i = 0; i < ls.length; i++) {
        if (/^\s*2?[A-D][1-4]?\b/.test(ls[i])) inParts = true;
        const m = inParts && ls[i].match(beatsOnly);
        let j = i + 1; while (j < ls.length && !ls[j].trim()) j++;
        const next = j < ls.length ? ls[j].trim() : '';
        if (m && next && !beatsOnly.test(next) && !/^2?[A-D][1-4]?\b/.test(next) && !/^\(/.test(next) && !/^[A-Za-z ]+:/.test(next)) {
          if (m[1]) out.push(m[1]);
          out.push(`(${m[2]}) ${next}`); i = j;
        } else out.push(ls[i]);
      }
      src = out.join('\n');
    }
    // (Or copied with tabs between: "A1 ⇥ 8 ⇥ circle left 3 places", then "⇥ 8 ⇥ neighbors swing".)
    src = src.replace(/^(2?[A-D][1-4]?)[ ]*\t[ \t]*(\d+(?:\.\d+)?)[ ]*\t[ \t]*(?=\S)/gm, '$1\n($2) ').replace(/^[ ]*\t[ \t]*(\d+(?:\.\d+)?)[ ]*\t[ \t]*(?=\S)/gm, '($1) ');
    const dance = { title: '', author: '', meta: {}, metaLines: [], progression: 1, parts: [], warnings: [] };
    let part = null, lastIndent = 0, colonParts = 0;
    const rows = src.split(/\r?\n/).filter(r => r.trim()), indentOf = r => r.match(/^[ \t]*/)[0].replace(/\t/g, '    ').length;
    for (const [i, raw] of rows.entries()) {
      const line = raw.trim();
      // A move broken down into its parts, as on some callers' cards (Ryan: Gaye's Groove): "(8) Revolving door", then
      // each part on its own line, indented under it, with its own beats. It stays one move, danced as its parts.
      // (A move has two parts or more: one indented line on its own is just another move.)
      const indent = indentOf(raw), top = part && part.calls[part.calls.length - 1], beatLine = r => /^\(\s*\d+(?:\.\d+)?\s*\)/.test(r.trim());
      const sub = top && (colonParts > 0 || indent > lastIndent && (top.subs || (rows[i + 1] && indentOf(rows[i + 1]) > lastIndent && beatLine(rows[i + 1])))) && line.match(/^\(\s*(\d+(?:\.\d+)?)\s*\)\s*(.+)$/);
      if (sub) { (top.subs = top.subs || []).push({ beats: Number(sub[1]), text: sub[2].trim() }); colonParts--; continue; }
      colonParts = 0;
      // ("* Zipper 2:", a move's name on a line of its own, then its parts on the lines below, with their beats.)
      const named = part && line.match(/^[*•]\s*(.+?)\s*:\s*$/);
      if (named) {
        let n = 0; while (rows[i + 1 + n] && beatLine(rows[i + 1 + n])) n++;
        const z = named[1].match(/^zipper\s+(\d+)\b/i); if (z) n = Math.min(n, 2 * Number(z[1]));
        if (n > 1) { part.calls.push({ beats: 0, text: named[1], ...parseFigure(named[1]), subs: [] }); colonParts = n; continue; }
      }
      // (The Caller's Box, copied from the top of the page: "This is dance #14573 in The Caller's Box, a contra dance
      // database.", "Download as JSON". Neither is the title.)
      if (!part && (/^\S*\s*is dance #\d+ in the caller.?s box/i.test(line) || /^\W*download as json\W*$/i.test(line))) continue;
      const label = line.match(/^(2?[A-D][1-4]?)\b\s*(.*)$/);
      let fig = (label ? label[2] : line).match(/^\(\s*(\d+(?:\.\d+)?)\s*\)\s*(.+)$/);
      // ("(8) larks allemande left once / (0) MEANWHILE robins cross the set": a line of no beats that starts with
      // meanwhile is danced during the move above it, as if written on its line with "meanwhile".)
      const above = !label && part && part.calls[part.calls.length - 1], meanwhile = /^(?:meanwhile|at the same time)\b,?\s*/i;
      if (fig && above && Number(fig[1]) === 0 && above.beats > 0 && !above.subs && meanwhile.test(fig[2])) {
        part.calls.pop(); dance.warnings = dance.warnings.filter(w => w.call !== above);
        fig = [fig[0], String(above.beats), above.text + ' meanwhile ' + fig[2].replace(meanwhile, '')];
      }
      if (label && (fig || !label[2])) {
        part = { name: label[1], calls: [] }; dance.parts.push(part);
        if (!fig) continue;
      }
      if (fig) {
        lastIndent = indent;
        if (!part) { part = { name: 'A1', calls: [] }; dance.parts.push(part); }
        // A line with several figures ("Neighbors balance & swing") stays one figure in the dance, as written;
        // it's danced as its steps (see compile). It's read as its first step, for its name and colour.
        // (A line it can't read may be caller's shorthand, "P alle R½": read written out in full, if that reads.)
        let text = fig[2].trim();
        // (A line that's a made move, and nothing else, whatever words are in its name.)
        const own = madeIn(text); if (own && own.whole) { part.calls.push({ beats: Number(fig[1]), text, ...own.read }); continue; }
        // A slide along the set in brackets ("butterfly whirl (shift left to next couple)", Whirl-A-Way) is danced at
        // the same time as the figure: the couples whirl as they slide.
        text = text.replace(/^([^()|]+?)\s*\(\s*((?:shift|slide)\s+(?:to the\s+)?(?:left|right)\b[^()]*)\)\s*/i, '$1 || $2 ');
        // Figures danced at the same time (The Caller's Box writes "Women balance the wave || Men shift left"; also
        // "Robins allemande left while larks shift left"): one figure in the dance, the first, with the others it
        // goes `with`. Each dancer dances the one that names them (see compile).
        const together = text.split(/\s*\|\|\s*/), whiles = together.length > 1 ? together : text.split(/\s+(?:while|meanwhile)\s+|\s*[,;]\s*(?:and\s+)?(?:meanwhile|at the same time),?\s+|\s+as\s+(?=(?:the\s+)?(?:larks?|robins?|men|women|gents|ladies|gentlespoons|ladles|everyone)\b)/i);
        // ("as" only between dancers named by role, "Robins balance as larks slide left": "2s cross up as 1s cast down" is one figure.)
        if (whiles.length > 1 && together.length < 2 && !/\s+(?:while|meanwhile|at the same time)\b/i.test(text) && !/^\s*(?:the\s+)?(?:larks?|robins?|men|women|gents|ladies|gentlespoons|ladles|everyone)\b/i.test(text)) whiles.length = 1;
        if (whiles.length > 1 && (together.length > 1 || whiles.every(x => parseFigure(x).fig))) {
          const beats = Number(fig[1]), call = { beats, text, ...parseFigure(whiles[0]), with: [] };
          for (const x of whiles.slice(1)) {
            const w = { beats, text: x, ...parseFigure(x) };
            if (w.fig) call.with.push(w);
            else dance.warnings.push({ level: 'bad', call, part: part.name, text: `${part.name}: “${x}” isn't a figure the simulator knows yet. Those dancers stand still for those ${beats} beats.` });
          }
          if (!call.fig) dance.warnings.push({ level: 'bad', call, part: part.name, text: `${part.name}: “${whiles[0]}” isn't a figure the simulator knows yet. Those dancers stand still for those ${beats} beats.` });
          if (!call.with.length) delete call.with;
          part.calls.push(call);
          continue;
        }
        let steps = splitLine(text, Number(fig[1]));
        const unread = st => (st.length === 1 ? !parseFigure(st[0][1]).fig || st[0][2] : st.some(q => !parseFigure(q[1]).fig));
        if (unread(steps)) { const full = expandShorthand(text), st = splitLine(full, Number(fig[1])); if (full !== text && !unread(st)) { text = full; steps = st; } }
        const unknownPart = steps.length === 1 && steps[0][2];
        const call = { beats: Number(fig[1]), text, ...parseFigure(steps.length > 1 ? steps[0][1] : text), ...(steps.length > 1 ? { steps: steps.length } : {}) };
        if (unknownPart) { call.fig = null; call.unknownPart = unknownPart; }
        // (Pasted from The Caller's Box the indents are lost: "(6) Revolving door:", a colon, then its parts on the
        // lines below, as long as their beats add up to its beats.)
        if (/:\s*$/.test(text)) {
          let sum = 0, n = 0;
          for (let j = i + 1; j < rows.length && sum < call.beats; j++, n++) { const q = rows[j].trim().match(/^\(\s*(\d+(?:\.\d+)?)\s*\)/); if (!q) break; sum += Number(q[1]); }
          if (n > 1 && Math.abs(sum - call.beats) < 1e-9) {
            colonParts = n; call.text = text.replace(/\s*:\s*$/, '');
            const pf = parseFigure(call.text); call.fig = pf.fig; call.who = pf.who; delete call.unknownPart; delete call.steps;
          }
        }
        // A line of no beats that says who to look for, which hands to take or who drops out ("(0) look away from partner to
        // form minor set with shadow and first neighbor", "(0) larks find new larks", "(0) 1s take free hands", "(0) INSIDE
        // FOURSOME:") is a cue: nobody moves for it, and the moves around it do the dancing.
        if (!call.fig && !colonParts && call.beats === 0 && CUE.test(call.text)) { call.fig = 'cue'; call.who = null; delete call.unknownPart; delete call.steps; }
        if (!call.fig && !colonParts) dance.warnings.push({ level: 'bad', call, part: part.name, text: `${part.name}: “${call.text}” isn't a figure the simulator knows yet. Dancers stand still for those ${call.beats} beats.` });
        part.calls.push(call);
        continue;
      }
      const kv = line.match(/^([A-Za-z ]+):\s*(.*)$/);
      if (kv) {
        const key = kv[1].trim().toLowerCase();
        if (key === 'move' && /^[A-Za-z0-9_-]{12,}$/.test(kv[2])) { if (!unpackMove(kv[2])) dance.warnings.push({ level: 'bad', text: 'A move that came with this dance is damaged and can’t be read.' }); continue; }
        dance.meta[key] = kv[2].trim();
        dance.metaLines.push([kv[1].trim(), kv[2].trim()]);
        if (key === 'by' && !dance.author) dance.author = kv[2].trim();   // ContraDB's "by: Gene Hubert"
        if (key === 'progression') dance.progression = { single: 1, double: 2, triple: 3, quadruple: 4, quintuple: 5 }[kv[2].trim().toLowerCase()] || 1;
        continue;
      }
      if (/^by\s+/i.test(line)) dance.author = line.replace(/^by\s+/i, '');
      else if (!dance.title) dance.title = line;
    }
    // Written out for two times through the tune (The Caller's Box: A1 to B2, then 2A1 to 2B2, "PhraseStructure 8*8*2"),
    // as when the men lead the first time and the women the second. "Single progression" is each time through the tune, so
    // the whole of it progresses twice.
    if (dance.parts.some(p => /^2[A-D]/.test(p.name)) && dance.parts.some(p => /^[A-D]/.test(p.name))) { dance.twice = true; dance.progression *= 2; }
    // A dance to a 48-bar tune (three parts, 96 beats: 40 Years of Penguin Pam), from ContraDB, which has room for A1 to B2
    // only and puts the rest in B2: after its first 16 beats comes C1, then C2.
    { const [a1, a2, b1, b2] = dance.parts, len = q => q.calls.reduce((n, k) => n + k.beats, 0);
      if (dance.parts.map(q => q.name).join() === 'A1,A2,B1,B2' && [a1, a2, b1].every(q => len(q) === 16) && len(b2) === 48) {
        const cut = [[], [], []]; let n = 0, fits = true;
        for (const k of b2.calls) { const i = Math.floor(n / 16); fits = fits && n + k.beats <= 16 * (i + 1); if (fits) cut[i].push(k); n += k.beats; }
        if (fits) { b2.calls = cut[0]; dance.parts.push({ name: 'C1', calls: cut[1] }, { name: 'C2', calls: cut[2] });
          for (const w of dance.warnings) for (const q of dance.parts.slice(4)) if (w.call && q.calls.includes(w.call) && w.part === 'B2') { w.text = w.text.replace(/^B2/, q.name); w.part = q.name; } }
      } }
    // (A move with parts: its beats are its parts' beats; it's read as its first part where its own name isn't a
    // figure the simulator knows, "Revolving door", for its colour; only parts it can't read are reported.)
    // A zipper written on its own ("(16) Zipper 2", Beneficial Tradition's signature figure): each time through the
    // figure is a pull by across the set by the left, then one on the right diagonal by the right, with a dancer of
    // your own role there. It progresses once each time.
    for (const p of dance.parts) for (const call of p.calls) {
      const z = !call.subs && call.text.match(/^zipper(?:\s+(\d+))?\s*[⁋+*]*$/i);
      if (!z) continue;
      const n = Number(z[1] || 1), b = call.beats / (2 * n);
      call.subs = Array.from({ length: n }, () => [{ beats: b, text: 'Pull by left across the set' }, { beats: b, text: 'On right diagonal, same-role neighbor pull by right' }]).flat(); call.named = true;
      if (/⁋/.test(call.text)) call.subs[call.subs.length - 1].text += ' ⁋';
    }
    // A zipper written out as its pull-bys (Nicole, Beneficial Tradition as shared on ContraDB: "pull by left across
    // the set", "pull by right diagonal", "pull by left diagonal", "pull by right diagonal - look for new robins"):
    // pull-bys alternating left and right, the first across the set and the rights on a diagonal. There "left" and
    // "right" are the hands, and a hint like "look for new robins" doesn't name who dances; each is danced as the
    // zipper's own: left across the set, then right on the right diagonal with a dancer of your own role.
    for (const p of dance.parts) {
      const cs = p.calls, isPull = k => k && !k.subs && !k.with && k.fig === 'pullBy';
      for (let i = 0; i < cs.length; i++) {
        let j = i; while (isPull(cs[j])) j++;
        const run = cs.slice(i, j);
        if (run.length >= 2 && run.length % 2 === 0 && run.every((k, n) => k.hand === (n % 2 ? 'R' : 'L')) && /\bacross\b/i.test(run[0].text)
          && run.filter((k, n) => n % 2).every(k => /\bdiagonal\b/i.test(k.text)) && run.every(k => !k.who || /\blook for\b/i.test(k.text)) && run.some(k => /\bdiagonal\b/i.test(k.text) && k.hand === 'L' || /\blook for\b/i.test(k.text))) {
          run.forEach((k, n) => Object.assign(k, { who: undefined, diag: undefined, zipped: true }, parseFigure(n % 2 ? 'On right diagonal, same-role neighbor pull by right' : 'Pull by left across the set')));
        }
        i = Math.max(i, j);
      }
    }
    // Who walks beside whom in a star promenade, from the move before when the star promenade doesn't say: "larks
    // allemande left once, pick up neighbor" (215), "scoop your partner" (418), "look for your partner and" (254).
    { const all = dance.parts.flatMap(p => p.calls);
      all.forEach((call, i) => {
        if (call.fig !== 'starPromenade' || /\bneighbou?rs?\b|\bpartners?\b|\bN\d\b/i.test(call.text) || !i) return;
        const m = all[i - 1].text.match(/\b(?:pick(?:ing)? up|scoop(?:ing)?|look(?:ing)? for|find)\b[^,.;]*?\b(partner|neighbou?r)/i);
        if (m) call.mate = /^p/i.test(m[1]) ? 'partners' : 'neighbors';
      }); }
    for (const p of dance.parts) for (const call of p.calls) {
      if (call.subs || call.with) continue;
      const t = call.text.replace(/\s*[⁋+*]+\s*$/, '').trim();
      for (const [re, read] of SPLIT_FIRST) {
        const m = t.match(re); if (!m) continue;
        const r = read(m, call.beats);
        if (r.some(([b]) => !(b > 0)) || r.some(([, x]) => !parseFigure(x).fig)) continue;
        call.subs = r.map(([beats, text]) => ({ beats, text })); call.named = true; call.fig = null;
        if (/⁋/.test(call.text)) call.subs[call.subs.length - 1].text += ' ⁋';
        break;
      }
    }
    // Named moves the simulator reads as moves it knows (Ryan, December 2026: the lines it couldn't read yet), from the
    // choreographers' own notes on ContraDB. Each is tried only on a line nothing else read.
    for (const p of dance.parts) for (const call of p.calls) {
      if (call.fig || call.subs || call.with) continue;
      const t = call.text.replace(/\s*[⁋+*]+\s*$/, '').trim();
      for (const [re, read] of NAMED) {
        const m = t.match(re); if (!m) continue;
        const r = read(m, call.beats);
        if (Array.isArray(r)) {
          if (r.some(([b]) => !(b > 0))) continue;
          call.subs = r.map(([beats, text]) => ({ beats, text })); call.named = true;
          if (/⁋/.test(call.text)) call.subs[call.subs.length - 1].text += ' ⁋';
        } else {
          const [first, ...rest] = r.split(/\s*\|\|\s*/), f = parseFigure(first);
          if (!f.fig || rest.some(x => !parseFigure(x).fig)) continue;
          Object.assign(call, f, { reading: r }); delete call.unknownPart; delete call.steps;
          if (rest.length) call.with = rest.map(x => ({ beats: call.beats, text: x, ...parseFigure(x) }));
          dance.warnings = dance.warnings.filter(w => w.call !== call || w.level !== 'bad');
        }
        break;
      }
    }
    for (const p of dance.parts) for (const call of p.calls) if (call.subs) {
      const total = call.subs.reduce((n, q) => n + q.beats, 0);
      if (Math.abs(total - call.beats) > 1e-9) dance.warnings.push({ level: 'warn', call, part: p.name, text: `${p.name}: the parts of “${call.text}” add up to ${total} beats; it says ${call.beats}. It's danced as its parts.` });
      call.beats = total; delete call.steps; delete call.with; delete call.unknownPart;
      if (!call.fig) { const { fig, who } = parseFigure(call.subs[0].text); Object.assign(call, { fig, who }); }
      dance.warnings = dance.warnings.filter(w => w.call !== call || w.level !== 'bad');
      for (const q of call.subs) if (!parseFigure(q.text).fig) dance.warnings.push({ level: 'bad', call, part: p.name, text: `${p.name}: “${q.text}” (part of “${call.text}”) isn't a figure the simulator knows yet. Dancers stand still for those ${q.beats} beats.` });
    }
    // Lines read as a move whose details weren't all used (see DETAILS).
    for (const p of dance.parts) for (const call of p.calls) {
      if (!call.fig || call.zipped) continue;
      const readings = [call, ...(call.with || []), ...(call.steps ? splitLine(call.text, call.beats).map(([, t]) => parseFigure(t)) : []), ...(call.subs || []).map(q => parseFigure(q.text))];
      const missed = ignoredDetails(call.text, readings);
      if (missed.length) {
        call.partial = missed;
        dance.warnings.push({ level: 'warn', partial: true, call, part: p.name, text: `${p.name}: “${call.text}” is only partly read: the simulator doesn't use ${missed.map(m => `“${m}”`).join(' or ')} yet, so it's danced as a plain ${call.fig.replace(/([A-Z])/g, ' $1').toLowerCase()}.` });
      }
    }
    const named = dance.meta.formationbase || dance.meta.formation || '';
    dance.formation = formationOf(named) || 'improper';
    // (The Caller's Box puts a starting wave in FormationDetail: "Wave of four (NR,WL)" on a duple improper dance, as
    // Gaye's Groove does, is the short waves start; "Long waves (NR, women face in)", the long waves.)
    const detail = (dance.meta.formationdetail || '').toLowerCase();
    if (dance.formation === 'improper' && /\bwav(e|es|y)\b/.test(detail)) {
      const w = formationOf(detail);
      const hands = (detail.match(/\(([^)]*)\)/) || [, ''])[1].replace(/\s/g, '');
      if (w === 'shortWaves' ? /^nr,(wl|rl|ll)$/.test(hands) : /^long/.test(w || '') && /^nr\b/.test(hands)) dance.formation = w;
    }
    if (!formationOf(named)) dance.warnings.push({ level: 'warn', text: `Formation “${named}” isn't supported yet; showing duple improper.` });
    // "Becket" without a direction (as ContraDB often has it): counter-clockwise if the dance moves that way
    // ("promenade counterclockwise ... to meet new neighbors", "slide right").
    if (dance.formation === 'becketCW' && !/\bcw\b|clockwise/i.test(named)) {
      const texts = dance.parts.flatMap(q => q.calls.map(k => k.text.toLowerCase()));
      const ccw = texts.some(t => /counter-?clockwise|anti-?clockwise|\bccw\b|slide (to the )?right/.test(t));
      const cw = texts.some(t => /slide (to the )?left|\bclockwise\b|\bcw\b/.test(t.replace(/counter-?clockwise|anti-?clockwise/g, '')));
      if (ccw && !cw) {
        dance.formation = 'becketCCW';
        dance.warnings.push({ level: 'info', text: `The formation says Becket without a direction; read as counter-clockwise, the way this dance moves.` });
      } else if (!ccw && !cw) dance.becketUnsaid = true;   // (compile tries both ways: see there)
    }
    return dance;
  }

