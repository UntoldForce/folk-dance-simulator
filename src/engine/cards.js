  // ---------- Dance cards: caller's shorthand ----------
  // Callers' cards abbreviate ("P alle R½", "N B&S", "Lines F&B"). Written out in full, the simulator can read them.
  // L and R at the start of a phrase are larks and robins ("L orbit"); after a move they are left and right ("alle L").
  function expandShorthand(text) {
    let t = String(text);
    // Hands and shoulders first: "R sh R" (right shoulder round), and an R or L just before "allemande" is the hand when
    // the phrase says who dances it some other way ("R allo w/P", "Larks L allemande", "N L. allemande").
    t = t.replace(/\b([RL])\.?\s*sh\.?,?\s*\1\b\.?/gi, (m, h) => `${/r/i.test(h) ? 'right' : 'left'} shoulder round`)
      .replace(/\b([RL])\.?\s*(?:sh|shldr)\b\.?/g, (m, h) => `${h === 'R' ? 'right' : 'left'} shoulder`)
      .replace(/\bC\s*([LR])\b(?=\.?\s*(?:[½¼¾]|\d|x\b|once|twice))/g, 'circle $1')                 // "C L 3/4", "CL ¾"
      .replace(/^(\s*)LLs?\b\.?/, '$1long lines')                                                      // "LL F&B", "LLs fwd"
      .replace(/\)\s+(?=(?:[Rr]obins|[Ll]arks|Rs|Ls|W|M|P|N|[Pp]artners?|[Nn]eighbou?rs?)\b)/g, '), ')           // "(½ way) Robins L allo"
      .replace(/\(\s*((?:\d+\s*)?(?:[½¼¾]|\d\s*\/\s*\d))\s*(?:way)?\s*\)/g, '$1');                  // "(½ way)" -> "½"
    t = t.split(/(?<=[,;])/).map(ph => /\b(?:P|N|Sh|partners?|neighbou?rs?|shadows?|larks|robins|Ls|Rs|w\/)\b|\bw\//i.test(ph.replace(/^\s*[LR]\.?\s+(?=al)/, ''))
      ? ph.replace(/\b([LR])\.?\s+(?=(?:allemande|alle|alla|allem|alem|alm|allo)\b)/g, (m, h) => `${h === 'R' ? 'right' : 'left'} `) : ph).join('');
    const R = [
      [/\b(?:B|bal)\.?\s*[&+]\s*(?:S|sw)\b\.?/gi, 'balance and swing'],
      [/\bPS\b/g, 'partner swing'], [/\bNS\b/g, 'neighbor swing'], [/\bS\b/g, 'swing'], [/\bsw\b\.?/gi, 'swing'],
      [/\bN's\b/g, 'neighbors'], [/\b(\d+)\.5\b/g, '$1 1/2'], [/\b(\d+)\.25\b/g, '$1 1/4'], [/\b(\d+)\.75\b/g, '$1 3/4'],
      [/\bcal(?:if)?\.?\s*twirl\b/gi, 'California twirl'],
      [/\b1x\b/gi, 'once'], [/\b2x\b/gi, 'twice'],
      [/\bNs\b/g, 'neighbors'], [/\bPs\b/g, 'partners'], [/\bRs\b/g, 'robins'], [/\bLs\b/g, 'larks'],
      [/\bF\s*[&+]\s*B\b/g, 'forward and back'], [/\bfwd\b/gi, 'forward'],
      [/\bgrand\s+R\s*[&+]\s*L\b/gi, 'grand right and left'],
      [/\bR\s*[&+]\s*L(?:\s+(?:thru|through))?\b/g, 'right and left through'],
      [/\b(?:alle|alla|allem|alem|alm|allo)\b\.?/gi, 'allemande'],
      [/\b(?:dsd|d-s-d)\b/gi, 'do-si-do'],
      [/\b(?:ptnrs?|ptrs?|prtnrs?|pards?)\b/gi, 'partners'], [/\b(?:nbrs?|neighs?|nghbrs?)\b/gi, 'neighbors'], [/\bshads?\b/gi, 'shadows'],
      [/\bprom\b\.?/gi, 'promenade'], [/\bbal\b\.?/gi, 'balance'], [/\bcirc?\b\.?/gi, 'circle'], [/\bthru\b/gi, 'through'],
      [/\bw\/\s*/gi, 'with '], [/\bRH\b/g, 'right hand'], [/\bLH\b/g, 'left hand'], [/\bCCW\b/g, 'counterclockwise'], [/\bCW\b/g, 'clockwise'],
      [/\ball\s+8\b/gi, 'all eight'], [/\ball\s+4\b/gi, 'all four'],
      [/\bP\b/g, 'partner'], [/\bN\b/g, 'neighbor'], [/\bSh\b/g, 'shadow'], [/\bC\b/g, 'corner'],
      [/\bW\b/g, 'robins'], [/\bM\b/g, 'larks'],
      [/\b([LR])(?=[½¼¾\d])/g, '$1 '],                 // "R½" -> "R ½"
      [/(^|[,;:]\s*|\bthen\s+)L\s+(?=chain\b)/g, '$1ladies '],
      [/(^|[,;:]\s*|\bthen\s+)L\b(?!\s*[½¼¾\d])/g, '$1larks'], [/(^|[,;:]\s*|\bthen\s+)R\b(?!\s*[½¼¾\d])/g, '$1robins'],
      [/\b([LR])\.(?=\s)/g, '$1'],                   // "L. allemande"
      [/\bL\b/g, 'left'], [/\bR\b/g, 'right'],
      [/["“”]([^"“”]+)["“”]/g, '$1'],                  // "spin the top" -> spin the top
    ];
    for (const [re, to] of R) t = t.replace(re, to);
    t = t.replace(/\s+/g, ' ').trim();
    // "Bal & S partner": who dances it, written after the move, goes first.
    t = t.replace(/^(balance and swing|swing|do-si-do|allemande\b.*?)\s+(partners?|neighbou?rs?|shadows?)(\s*\(.*\))?$/i, '$2 $1$3');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // Ditto marks (" " ") under a line repeat the words above them. Lined up by the words around them: leading marks
  // copy the start of the line above, up to where this line's own words begin there; marks after a word copy what
  // followed the matching word above, to the end of that phrase.
  const DITTO = /^(?:["“”〃]|''|-"-|do\.?|ditto|h)$/i;
  function fillDittos(line, prev) {
    const tk = line.split(/\s+/).filter(Boolean);
    if (!prev || !tk.some(w => /^(?:["“”〃]|''|-"-|ditto)$/i.test(w))) return line;
    const pv = prev.split(/\s+/).filter(Boolean), bare = w => w.toLowerCase().replace(/[^a-z0-9½¼¾]/g, '');
    const out = [];
    for (let i = 0; i < tk.length;) {
      if (!DITTO.test(tk[i]) || (/^(do\.?|h)$/i.test(tk[i]) && !(i > 0 && DITTO.test(tk[i - 1])) && !(DITTO.test(tk[i + 1] || '')))) { out.push(tk[i++]); continue; }
      let b = i; while (b < tk.length && DITTO.test(tk[b])) b++;
      if (i === 0) {
        const j = b < tk.length ? pv.findIndex((w, k) => bare(w) === bare(tk[b]) && (b + 1 >= tk.length || bare(pv[k + 1] || '') === bare(tk[b + 1]))) : -1;
        const end = j > 0 ? j : pv.findIndex(w => /:$/.test(w)) + 1;
        out.push(...pv.slice(0, end > 0 ? end : 0));
      } else {
        const anchor = i >= 2 ? bare(tk[i - 2]) : null, j = anchor ? pv.findIndex(w => bare(w) === anchor) : -1;
        if (j >= 0) { const rest = []; for (let k = j + 2; k < pv.length; k++) { rest.push(pv[k]); if (/[,;]$/.test(pv[k])) break; } out.push(...rest); }
      }
      i = b;
    }
    return out.join(' ');
  }
  // One figure as a card writes it, tidied for reading: a remark in brackets at the start ("(with same Neighbors) Cir L
  // 3/4") or left open at the end ("Eggbeater (Men allem R x ~1.75 WHILE ..." when the line was cut) is dropped, as is
  // "x" or "~" before an amount ("x ~7/8"); "(to meet new N's)" is the progression mark.
  function cardFigure(f) {
    const m = String(f).trim().match(/^(.*?)\s*(\(\s*\d{1,2}\s*\))?\s*$/s);
    let body = m[1], count = m[2] || '';
    body = body.replace(/^\([^()]*\)\s*/, '');
    const open = body.lastIndexOf('('); if (open >= 0 && body.indexOf(')', open) < 0) body = body.slice(0, open);
    const prog = /\(\s*to\s+meet\s+new\b[^()]*\)/i.test(body);
    body = body.replace(/\(\s*to\s+meet\s+new\b[^()]*\)/gi, '').replace(/\bx\s*~?\s*(?=[\d½¼¾])/gi, '').replace(/~\s*/g, '').replace(/\s+/g, ' ').trim();
    if (!body) return '';
    return body + (prog ? ' ⁋' : '') + (count ? ' ' + count : '');
  }
  // A dance card as written ("Sidmouth Swirl  4x4  Bob Isaacs", "A1 Lines F&B; all circle R ½", ...) into the
  // Caller's Box layout the simulator reads. Lines already in that layout ("(8) ...") are kept. Without beats, a
  // part's 16 beats are shared among its figures by how long each usually takes.
  function fromCard(src) {
    const FORM = /\b(4\s*x\s*4|4\s*fac(?:e|ing)\s*4|four facing four|becket(?:\s+c?cw)?|(?:duple\s+)?improper|imp|(?:duple\s+)?proper|triple minor|sicilian|square|circle mixer|indecent)\b/i;
    let lines = String(src).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.some(l => /^\(\s*\d+(?:\.\d+)?\s*\)/.test(l) || /^2?[A-D][1-4]?\s+\(\s*\d/.test(l))) return src;   // already the usual layout
    // A card with its notes after the dance ("Notes: *The Eggbeater figure is a 'While' figure..."): the notes aren't
    // figures, and footnote stars on the figures go. (Bill Olson's own Eggbeater card, from Nicole.)
    const noteAt = lines.findIndex(l => /^notes?\s*:/i.test(l));
    if (noteAt > 0) lines = lines.slice(0, noteAt);
    lines = lines.map(l => l.replace(/\*+/g, '').trim()).filter(Boolean);
    // A part's name on a line of its own, its moves under it (as David Smukler's pages are laid out): read as one line.
    for (let i = 0; i + 1 < lines.length; i++) if (/^[A-D]\s*[1-4]?\s*[:.)-]?$/.test(lines[i]) && !/^[A-D]\s*[1-4]?\s*[:.)-]?(?:\s|$)/.test(lines[i + 1])) lines.splice(i, 2, lines[i] + ' ' + lines[i + 1]);
    // Counts written after each figure, several to a line ("N allem L x 1.5 (8), W 1/2 chain across (8)"): a line that
    // doesn't end with its count goes on in the next one, so wrapped lines are put back together.
    const TRAIL = /\(\s*\d{1,2}\s*\)\s*[,;.]?\s*$/, trailing = lines.filter(l => /\(\s*\d{1,2}\s*\)\s*(?:[,;]|$)/.test(l)).length >= 2;
    if (trailing) {
      const joined = [], isLabel = l => /^([A-D])\s*[,.]?\s*([1-4₁₂₃₄]?)\s*[:.)-]?\s+/.test(l) && /^[A-D]\s*[1-4₁₂₃₄]?\s*[:.)-]/.test(l);
      for (const l of lines) {
        const prev = joined[joined.length - 1];
        if (prev && !isLabel(l) && joined.some(isLabel) && !TRAIL.test(prev)) joined[joined.length - 1] = prev + ' ' + l;
        else joined.push(l);
      }
      lines = joined;
    }
    let title = '', author = '', formation = '';
    const parts = [];
    let prevRaw = null;
    for (const line0 of lines) {
      const label = line0.match(/^([A-D])\s*[,.]?\s*([1-4₁₂₃₄]?)\s*[:.)-]?\s+(.*)$/);
      // ("A duple improper contra by Bill Olson" is a sentence about the dance, not part A.)
      const sentence = label && !label[2] && !/^[A-D]\s*[:.)-]/.test(line0) && (FORM.test(label[3]) || /\bby\s+[A-Z]/.test(label[3]));
      const isPart = label && !sentence && !(parts.length === 0 && !label[2] && !title);
      if (isPart || (parts.length && !FORM.test(line0) && !/^by\s/i.test(line0))) {
        let body = isPart ? label[3] : line0;
        body = fillDittos(body, prevRaw); prevRaw = body;
        if (isPart) parts.push({ name: label[1] + ('₁₂₃₄'.indexOf(label[2]) >= 0 && label[2] ? '₁₂₃₄'.indexOf(label[2]) + 1 : label[2] || ''), lines: [] });
        parts[parts.length - 1].lines.push(body.split(/\s*;\s*/).flatMap(q => trailing ? q.split(/(?<=\(\s*\d{1,2}\s*\))\s*[,.]?\s+/) : [q]).map(cardFigure).filter(Boolean));
        continue;
      }
      if (/^by\s+/i.test(line0)) { author = line0.replace(/^by\s+/i, ''); continue; }
      const kv = line0.match(/^(formation|progression|author)\s*:\s*(.*)$/i);
      if (kv) { if (/formation/i.test(kv[1])) formation = kv[2]; else if (/author/i.test(kv[1])) author = kv[2]; continue; }
      // ("Zombie Walk by Donna Calhoun (becket)": the formation can be in brackets, and "by" starts the author.)
      const head = line0.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim(), fm = head.match(FORM);
      if (!title) {
        title = fm ? head.slice(0, fm.index).trim() : head;
        const rest = fm ? head.slice(fm.index + fm[0].length).trim() : '', by = title.match(/^(.+?)\s+by\s+(.+)$/i);
        if (by) { title = by[1]; author = author || by[2]; }
        author = author || rest.replace(/^by\s+/i, '');
        if (fm) formation = fm[0];
      } else {
        if (fm) formation = fm[0];
        // ("A duple improper contra by Bill Olson": the author can come at the end of a sentence about the dance.)
        const by = head.match(/\bby\s+([A-Z][^,;]*?)\s*\.?$/);
        if (by && !author) author = by[1];
      }
    }
    if (title && title === title.toUpperCase() && /[A-Z]{2}/.test(title)) title = title.toLowerCase().replace(/(^|[\s-])([a-z]+)/g, (m, a, w, at) =>
      a + (at > 0 && /^(?:a|an|and|the|of|in|on|to|for|by|or|at)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)));
    const formName = /4\s*x\s*4|4\s*fac|four facing/i.test(formation) ? 'Four facing four' : /^imp$/i.test(formation) ? 'Improper' : formation;
    const out = [title || 'Untitled dance'];
    if (author) out.push('by ' + author);
    out.push('');
    if (formName) out.push('Formation: ' + formName.charAt(0).toUpperCase() + formName.slice(1));
    out.push('');
    // How long a move usually takes on a card (a piece with "&" in it is its moves together).
    const usual = f => /balance and swing/i.test(f) ? 16 : f.split(/\s*&\s*/).reduce((sum, q) => {
      const k = { ...parseFigure(q), text: q }, b = k.fig && (beatsOnCard(k) || (/^balance/.test(k.fig) ? 4 : 0));
      return sum + (k.fig === 'swing' ? 8 : b || (sum ? 0 : 8));
    }, 0) || 8;
    // Beats shared among moves with no count: a balance keeps its 4 if it can; the rest share what's left by how long
    // each usually takes, in whole bars of 2.
    const share = (figs, total) => {
      const bal = figs.map(f => /^balance\b(?!.*(?:\band\b|&))/i.test(f)), nb = bal.filter(Boolean).length;
      const keep = nb && total - 4 * nb >= 2 * (figs.length - nb), want = figs.map((f, i) => {
        const k = i ? { ...parseFigure(figs[i - 1]), text: figs[i - 1] } : {};   // ("long lines forward, give and take": the lines come back during it; after balancing the ring, the two are 8)
        return usual(f) === 8 && parseFigure(f).fig === 'giveAndTake' && (k.fig === 'balanceRing' || (k.fig === 'longLines' && oneWay(k))) ? 4 : usual(f);
      });
      const left = keep ? total - 4 * nb : total, sum = want.reduce((a, w, i) => a + (keep && bal[i] ? 0 : w), 0) || 1;
      const beats = want.map((w, i) => keep && bal[i] ? 4 : Math.max(2, Math.round((w * left) / sum / 2) * 2));
      const last = keep ? bal.lastIndexOf(false) : figs.length - 1;
      if (last >= 0) beats[last] += total - beats.reduce((a, b) => a + b, 0);
      return beats;
    };
    // Commas between moves ("Bal Ring, Petronella"; "Larks allemande L 1½, PS"): split where every piece is a move.
    const pieces = f => { const ps = f.split(/\s*,\s*(?![^()]*\))/).filter(Boolean); return ps.length > 1 && ps.every(q => parseFigure(q.split(/\s*&\s*/)[0]).fig) ? ps : [f]; };
    for (const p of parts) {
      // A count written after a move, "(4)", is its beats. Without counts, a part written on two lines is a line for each
      // half (8 beats), unless one line is a balance and swing; otherwise the part's 16 are shared among its moves.
      const count = f => { const m = f.match(/\(\s*(\d{1,2})\s*\)\s*$/); return m ? +m[1] : null; };
      const strip = f => expandShorthand(f.replace(/\s*\(\s*\d{1,2}\s*\)\s*$/, ''));
      const lines = p.lines.map(l => l.map(f => ({ given: count(f), figs: pieces(strip(f)) })));
      const all = lines.flat(), anyGiven = all.some(x => x.given != null);
      const halves = !anyGiven && lines.length === 2 && lines.every(l => l.every(x => x.figs.every(f => usual(f) < 16)));
      const rows = [];
      if (halves) for (const l of lines) { const figs = l.flatMap(x => x.figs), b = share(figs, 8); figs.forEach((f, i) => rows.push([b[i], f])); }
      else {
        // Moves with a count keep it; the others share what's left.
        const left = 16 - all.reduce((a, x) => a + (x.given || 0), 0), free = all.filter(x => x.given == null).flatMap(x => x.figs);
        const b = share(free, Math.max(2 * free.length, left));
        let i = 0;
        for (const x of all) {
          if (x.given != null) { const g = x.figs.length > 1 ? share(x.figs, x.given) : [x.given]; x.figs.forEach((f, j) => rows.push([g[j], f])); }
          else x.figs.forEach(f => rows.push([b[i++], f]));
        }
      }
      out.push(p.name);
      rows.forEach(([b, f]) => out.push(`(${b}) ${f}`));
      out.push('');
    }
    return out.join('\n').trim() + '\n';
  }

  // Named moves, and the moves they are danced as (a line, "A || B" danced at once, or parts with their beats).
  const NAMED = [
    // Rang tang (Rang Tang Contra; ContraDB's note): "allemande right once along the set, larks cross over".
    [/^(.*?)\s*\brang[- ]?tang\s+(right|left)$/i, (m, b) => [[b - 2, `${m[1] || 'neighbors'} allemande ${m[2].toLowerCase()} once`], [2, 'larks cross the set by left shoulders']]],
    // Eggbeater (Bill Olson; ContraDB's note): "larks allemande right 1¾ while robins allemande left 1½".
    [/^(?:the\s+)?egg\s*beater$/i, () => 'larks allemande right 1 3/4 || robins allemande left 1 1/2'],
    // Revolving door (ContraDB: "robins take right hands and drop off neighbors on the other side"): as Gaye's Groove
    // writes it out, a star promenade halfway with the neighbor on the arm, then robins allemande right halfway.
    // (The robins' right hands are in the middle: a star promenade that doesn't say has the larks' left.)
    // (Only as plainly written: Doorbits' "... as robins return - slide past partner" is a door of its own.)
    [/^revolving door(?:\s*[-:–]\s*robins take right hands (?:and|&) drop off ((?:\S+\s+)?neighbou?rs?) on (?:the )?other side)?$/i,
      (m, b) => [[Math.round(b * 2 / 3), `${m[1] || 'neighbors'} star promenade 1/2, robins’ right hands in the middle`], [b - Math.round(b * 2 / 3), 'robins allemande right 1/2']]],
    // "Waltz 1 1/4 around Neighbors" (in waltz time): a two-hand turn, as far as it says.
    [/^waltz\s+(.*?)\s*around\s+(?:your\s+)?(partners?|neighbou?rs?|shadows?)$/i, m => `${m[2]} two hand turn ${m[1] || 'once'}`],
    // "Neighbors allemande right ½ and a little bit more" (Rick Mohr: just past halfway, into a diagonal wave).
    [/^(.*\ballemande\b.*?)\s*(?:½|1\/2|half(?:way)?)\s*(?:and|&|\+)\s*a (?:little|tiny)(?: bit)? (?:more|extra)$/i, m => `${m[1]} 5/8`],
    // "Balance the wave left and right", "balance the wave, left then right".
    [/^(balance the (?:wave|ring|line))\b,?\s*(?:to the )?(?:left|right),?\s*(?:and|&|then)\s*(?:to the )?(?:left|right)$/i, m => m[1]],
    // Ones go down (or cast down) the outside one place: a cast down one place.
    [/^(ones|twos|1s|2s)\s+(?:go\s+)?down the outsides?\b(?:\s+one place|\s+cast to (?:the )?(?:twos|ones|2s|1s)'? places?)$/i, m => `${m[1]} cast down one place`],
    // "Star left 4 places, then robins drop out": the star; the robins let go as it ends.
    [/^(.*?),?\s*(?:then\s+)?(?:the\s+)?(?:robins|larks)\s+drop\s+out$/i, m => m[1]],
    // "Stand still, let go hands and turn" (after a circle): turn alone.
    [/^stand still,?\s*let go (?:of )?hands,?\s*(?:and|&)\s*turn$/i, () => 'turn alone'],
    // "Mad robin, larks in front and left of this neighbor": the one in front is what picks the way round.
    [/^(mad robin,?\s*(?:larks|robins) in front)\b\s*(?:and|&)\s+(?:left|right) of .*$/i, m => m[1]],
    // Gaye's Groove as ContraDB has it: "walk diagonally right to join neighbor #2 in new wave".
    [/^walk diagonally (right|left) to join neighbou?r #?(\d) in (?:a )?new wave$/i, m => `walk forward on ${m[1].toLowerCase()} diagonal; form wave of four with N${m[2]}`],
  ];
  // Lines split into their parts even when the first part reads as a move on its own (each [beats, text]).
  const SPLIT_FIRST = [
    // Squares: "heads lead to the right, circle four" (4 beats to get there, and the rest).
    [/^((?:heads|sides|(?:first|second|third|fourth) couple|couples? \S+(?: (?:and|&) \S+)?) (?:lead|go)(?: out)? to (?:the |your )?(?:right|left))\s*,\s*(?:and\s+|then\s+)*(.+)$/i, (m, b) => [[Math.min(4, b / 2), m[1]], [b - Math.min(4, b / 2), m[2]]]],
    // English: "set advancing, fall back turning single" (set moving forward, then turn single back to place).
    [/^(?:(partners|neighbou?rs|ones|twos|(?:first |second )?corners)\s+)?set\s+(?:advancing|forward|moving forward)\s*,?\s*(?:and\s+|&\s*|then\s+)?(?:fall back turning single|turn single back(?: to place)?)$/i,
      (m, b) => [[b / 2, `${m[1] || 'Partners'} set advancing`], [b / 2, 'Turn single back']]],
    // Do paso: partner by the left, corner by the right, partner by the left again, ready to go on.
    [/^(?:all\s+)?do[\s-]?pas[os]o?$/i, (m, b) => { const n = Math.round(b / 3); return [[n, 'Partners allemande left 1'], [n, 'Corners allemande right 1'], [b - 2 * n, 'Partners allemande left 1']]; }],
    // Chorus Jig as ContraDB writes it: "ones down the outsides and turn alone", "ones down the center and turn alone"
    // (walk, then a 2-beat turn), "ones up the center, cast around same-role neighbor" (lead up, then cast off, as The
    // Caller's Box writes it: 4 and 4).
    [/^(ones|twos|1s|2s)\s+(?:go\s+)?(down|up) the (outsides?|center|centre|middle)\s*,?\s*(?:and|&|then)\s+turn alone$/i,
      (m, b) => [[b - 2, `${m[1]} go ${m[2]} the ${m[3]}`], [2, `${m[1]} turn alone`]]],
    [/^(ones|twos|1s|2s)\s+(?:go\s+)?up the (?:center|centre|middle)\s*,?\s*(?:and\s+|then\s+)?cast (?:off|down|around (?:the\s+)?(?:same[- ]role\s+)?(?:neighbou?rs?|twos|ones|2s|1s))(?:\s+one place)?$/i,
      (m, b) => [[Math.round(b / 2), `${m[1]} lead up`], [b - Math.round(b / 2), `${m[1]} cast off`]]],
  ];
