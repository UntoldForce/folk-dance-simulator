  // ---------- Reading a dance (The Caller's Box layout) ----------
  const COUPLE_NUM = { '1s': 1, ones: 1, first: 1, '1st': 1, '2s': 2, twos: 2, second: 2, '2nd': 2, '3s': 3, threes: 3, third: 3, '3rd': 3,
    '4s': 4, fours: 4, fourth: 4, '4th': 4, '5s': 5, fives: 5, fifth: 5, '5th': 5, '6s': 6, sixes: 6, sixth: 6, '6th': 6 };
  // Figures that everyone in a fixed set dances at once.
  const WHOLE_SET = new Set(['longLines', 'forwardBack', 'upDouble', 'fallBack', 'clap', 'turnSingle', 'balanceWave']);
  const WHO = [
    [/\b(partners?)\b/, 'partners'], [/\b(neighbou?rs?)\b/, 'neighbors'], [/\b(shadows?)\b/, 'shadows'],
    [/\b(women|ladies|robins?)\b/, 'robins'], [/\b(men|gents|larks?)\b/, 'larks'],
    [/\b(first|1st) corners?\b/, 'firstCorners'], [/\b(second|2nd) corners?\b/, 'secondCorners'],
    [/\b(ones|1s)\b/, 'ones'], [/\b(twos|2s)\b/, 'twos'], [/\b(threes|3s)\b/, 'threes'], [/\b(fours|4s)\b/, 'fours'],
    [/\bcorners?\b/, 'corners'], [/\bopposites?\b|\bcontrar(?:y|ies)\b/, 'opposites'], [/\bheads\b|\bhead couples?\b/, 'heads'], [/\bsides\b|\bside couples?\b/, 'sides'],
  ];
  const WHO_LABEL = { sameRole: 'same-role neighbors', partners: 'partners', neighbors: 'neighbors', shadows: 'shadows', robins: 'robins', larks: 'larks', ones: 'ones', twos: 'twos', corners: 'corners', firstCorners: 'first corners', secondCorners: 'second corners', fours: 'fours', opposites: 'opposites', heads: 'heads', sides: 'sides', all: 'everyone' };

  function parseTurns(s, fallback) {
    // "Once or once and a half": the first is what's danced. "3 places" (round a circle or star of four) is three
    // quarters of the way.
    s = s.replace(/\s+or\s+.*$/, '');
    // ("Star left 4 places with shadow #2", "... to face 2nd neighbors": which person, not how far.)
    s = s.replace(/#\s*\d+\b/g, ' ').replace(/\b\d+(?:st|nd|rd|th)\s+(?=(?:\d+(?:st|nd|rd|th)\s+)*(?:neighbou?rs?|shadows?|partners?|corners?|couples?)\b)/gi, ' ');
    // ("3 places 7/8ths", as ContraDB can show a star's places with the fraction of the way round after: the fraction.)
    s = s.replace(/\b\d+\s*places?\s+(\d+\s*\/\s*\d+)(?:ths?|s)?\b/g, ' $1 ');
    s = s.replace(/\b(\d+)\s*places?\b/g, (m, n) => ` ${n}/4`);
    s = s.replace(/½/g, ' 1/2').replace(/¼/g, ' 1/4').replace(/¾/g, ' 3/4')
      .replace(/\bonce\b/g, '1').replace(/\btwice\b/g, '2').replace(/\bhalf\b/g, '1/2')
      .replace(/\ball the way( around)?\b/g, '1').replace(/&|\band\b|\+/g, ' ');
    // The first amount said is how far: a number, with any fraction right after it ("1 1/2", "once around and a half").
    // Later numbers are something else ("once, end in a line of 4", "½ to trade places, right-2-3-4"), and so is a
    // count in square brackets ("[3]").
    s = s.replace(/\[[^\]]*\]/g, ' ').replace(/\b\d+s\b/g, ' ');
    const said = s.match(/(?:\d+\s*\/\s*\d+|\d+(?:\.\d+)?)(?:(?:[\s-]|\b(?:an?|around|round|times?)\b)+\d+\s*\/\s*\d+)*/);
    if (!said) return fallback;
    return said[0].match(/\d+\s*\/\s*\d+|\d+(\.\d+)?/g).reduce((sum, tok) => { const [n, d] = tok.split('/').map(Number); return sum + (d ? n / d : n); }, 0);
  }

  // A figure can end in a wave: "...; form wave of four (NR,WL)", "...; form long waves (NR, women face in)",
  // "circle to a wave". The parentheses give the ends' relationship and hand, and who is in the center (short wave)
  // or who faces in (long waves).
  const FORM_RE = /[;,]?\s*(?:\band\s+)?(?:form|make|step (?:in)?to|to)\s+(?:an?\s+)?(long waves?|long wavy lines?|short waves?|short wavy lines?|wavy lines?|waves? of (?:four|4)|ocean wave|wave)\b(.*)$/i;
  function parseForm(t) {
    const m = t.match(FORM_RE);
    if (!m) return null;
    // ("... to long wavy line of larks", "a long wave in the center": one role's wave down the middle, not long waves on the sides.)
    if (/long/i.test(m[1]) && /^\s*(?:of\s+(?:the\s+)?(?:larks?|robins?|gents|ladies|men|women|gentlespoons?|ladles?)\b|in\s+the\s+(?:center|centre|middle)\b)/i.test(m[2])) return null;
    let paren = (m[2].match(/\(([^)]*)\)/) || [])[1] || '';
    // In words (ContraDB): "robins by left hands and partners by right hands" is (PR, WL).
    if (!paren) {
      const by = '\\s+(?:by|with|take|give|hold)?\\s*(?:the\\s+|their\\s+)?(right|left)';
      const ends = m[2].match(new RegExp('\\b(partners?|neighbou?rs?)' + by, 'i')), mids = m[2].match(new RegExp('\\b(robins?|ladies|women|larks?|gents|men)' + by, 'i'));
      const H = h => h[0].toUpperCase(), other = h => (h === 'R' ? 'L' : 'R');
      if (ends || mids) paren = `${ends ? (/^p/i.test(ends[1]) ? 'P' : 'N') + H(ends[2]) : 'X' + other(H(mids[2]))},${mids ? (/^(l|g|m)/i.test(mids[1]) ? 'M' : 'W') + H(mids[2]) : ''}`;
    }
    const [a = '', b = ''] = paren.split(/[,;]/).map(x => x.trim().toUpperCase());
    // Plain "short wavy lines": everyone keeps their place in the line and every other dancer faces the other way.
    if (!paren && /^(short )?wavy lines?$/i.test(m[1])) return { kind: 'short', hand: 'R', rel: null, centers: 'any', centerRel: null, faceIn: 'R' };
    return { kind: /long/i.test(m[1]) ? 'long' : 'short', hand: /L$/.test(a) ? 'L' : 'R', rel: /^N/.test(a) ? 'N' : /^P/.test(a) ? 'P' : null,
      // The center pair: a role (WL: robins, ML: larks) or a relationship (PL, NL: alternating lark, robin, lark, robin).
      centers: /^(P|N)/.test(b) ? 'mix' : /^(M|G|L)/.test(b) ? 'L' : 'R', centerRel: /^P/.test(b) ? 'P' : /^N/.test(b) ? 'N' : null, faceIn: /\b(men|gents|larks)\s+face in/i.test(m[2]) ? 'L' : 'R' };
  }
  // Details a line can carry that change how a move is danced (Ryan: lines read as a simpler move than the one meant
  // made dances go wrong without saying so). Each has the words that say it and a test of whether the reading used
  // it. A line read as a move but with a detail not used is "partly read": shown in Checks and counted in reviews,
  // so what's still missing is a to-do list rather than a silent mistake.
  const DETAILS = [
    { name: 'separate', re: /\bseparate\b|\bgo (?:a)?round one\b/, used: k => k.fig === 'splitRing' },
    { name: 'diagonal', re: /\bdiagonal\b/, used: k => k.diag || k.fig === 'walkDiagonal' || k.fig === 'slice' },
    { name: 'in front', re: /\b(larks?|robins?|gents|ladies|men|women)\s+in\s+front\b/, used: k => !!k.front },
    { name: 'on one side', re: /\bon (the )?(larks?|robins?|gents?|ladies|lady|men|man|women|woman)'?s?'? side\b/, used: k => !!k.onSide },
    { name: 'end facing', re: /\b(end|ends|ending|finish|finishes|finishing)( up)?,? (facing|to face) (up|down)\b/, used: k => k.end != null },
    { name: 'while others', re: /\bwhile\b|\bmeanwhile\b/, used: k => !!(k.with && k.with.length) || !!k.others || k.fig === 'centerWave' || k.fig === 'boxCirculate' },
    { name: 'orbit', re: /\borbit/, used: k => !!k.others || k.fig === 'orbit' },
    { name: 'until', re: /\buntil\b|\btill?\b/, used: k => k.until != null || !!k.endMiddle || (['star', 'circle', 'poussette', 'allemande', 'promenadeAround'].includes(k.fig) && /\b\d+\s+places?\b|[½¼¾⅞]|\d\s*\/\s*\d/.test(k.text || '')) },
    { name: 'pull back', re: /\bpulls? \S+ back\b/, used: k => !!k.pull },
    { name: 'loop', re: /\bloops?\b|\blooping\b/, used: k => k.fig === 'boxCirculate' || !!k.loop || (k.fig === 'turnAlone' && !!k.side) },
    { name: 'drop out', re: /\bdrops? out\b/, used: k => !!k.dropOut || (k.fig === 'star' && /\b\d+\s+places?\b/.test(k.text || '') && !/continue/.test(k.text || '')) },
    { name: 'shadow', re: /^(?:\S+\s+)?shadows?\b(?!\s*(?:#|\)))|\b(?:then|and|while)\s+shadows?\b/, used: k => k.who === 'shadows' || k.roller && k.who === 'shadows' || !!k.toShadow || k.fig === 'zigzag' },
    { name: 'forward then back', re: /\bforward then backward\b|\bbackward\b/, used: k => !!k.backward },
    { name: 'cloverleaf', re: /\bcloverleaf\b/, used: k => k.turn === 'cloverleaf' || !!k.cloverleaf },
    { name: 'single file', re: /\bsingle[- ]file\b/, used: k => k.fig === 'singleFile' },
    { name: 'along the set', re: /\balong the (set|line)\b/, used: k => ['shift', 'slice', 'passThrough', 'promenadeAround', 'promenade', 'chain', 'rightLeftThrough', 'pullBy', 'crossTrails', 'walkDiagonal'].includes(k.fig) && (k.along || k.fig === 'shift' || k.fig === 'slice' || k.fig === 'crossTrails' || k.fig === 'promenadeAround') },
  ];
  function ignoredDetails(text, readings) {
    const t = String(text).toLowerCase().replace(/\bgentlespoons?\b/g, 'larks').replace(/\bladles?\b/g, 'robins');
    return DETAILS.filter(d => d.re.test(t) && !readings.some(k => k && k.fig && d.used(k))).map(d => d.name);
  }
  const DIAG_FIGS = figuresThat(f => f.onDiagonal);
  function parseFigure(text) {
    const own = madeIn(text); if (own) return own.read;
    // A long wave in the center (or middle) of the set: any line that says both (Ryan), or that has dancers walk in to
    // a long wave ("larks back out and robins walk in to a long wavy line of robins"), is the named dancers stepping
    // into a long wave down the middle ("Robins dance in to a long wave in the center", "ladles dance out while
    // gentlespoons dance in to a long wave in the center": the gentlespoons; the ladles backing out is part of it).
    // The dancers are the role named last before "long wave" (or anywhere, if none is); robins if none is named.
    // (Not when the line is doing something else in that wave: "balance the long wave in the middle".)
    const lw = text.toLowerCase().replace(/\bgentlespoons?\b/g, 'larks').replace(/\bladles?\b/g, 'robins');
    const lwAt = lw.search(/\blong[\s-]wav(?:e|es|y[\s-]lines?)\b/);
    if (lwAt >= 0 && (/\b(center|centre|middle)\b/.test(lw) || /\b(?:walks?|dances?|steps?|comes?|goes?|moves?)\s+in(?:to)?\b/.test(lw.slice(0, lwAt)))
      && !/\b(balance|allemande|swing|slide|shift|circulate|trade|pass|pull|scoot|dodge|star|circle|hey|chain)\b/.test(lw.slice(0, lwAt).replace(/\bwhile\b.*$/, ''))) {
      const ROLE = /\b(larks?|robins?|gents|ladies|men|women|everyone|all|both|ones|twos|1s|2s)\b/g;
      const named = [...lw.slice(0, lwAt).matchAll(ROLE)].pop() || [...lw.matchAll(ROLE)][0], w = named ? named[1] : 'robins';
      // (The ones or the twos in a long wave down the middle isn't danced yet.)
      if (!/^(ones|twos|1s|2s)$/.test(w)) return { fig: 'centerWave', who: /everyone|all|both/.test(w) ? 'all' : /robin|lad|wom/.test(w) ? 'robins' : 'larks' };
    }
    // "(In) short wavy lines" on its own is forming a wave of four across the set ("…, balance" balances it).
    if (/^\s*(in(to)?\s+)?(short\s+)?wavy lines?\b/i.test(text) && !/balance/i.test(text)) text = 'form ' + text.replace(/^\s*in(to)?\s+/i, '');
    const form = parseForm(text), main = form ? text.replace(FORM_RE, '').trim() : text;
    if (form && !/[a-z]/i.test(main)) return { fig: 'formWave', who: form.kind === 'long' ? (form.faceIn === 'L' ? 'larks' : 'robins') : form.centers === 'any' ? 'all' : form.centers === 'mix' ? 'partners' : form.centers === 'L' ? 'larks' : 'robins', side: form.hand, form };
    const r = parseMain(main);
    // "…swing, end facing down (up)": the couple finishes in the middle of the set facing down (up) the hall.
    const ef = main.toLowerCase().match(/\b(ends?|ending|finish(es|ing)?)( up)?,? (facing|to face) (up|down)\b/);
    if (ef && r.fig === 'swing') r.end = ef[5] === 'up' ? Math.PI / 2 : -Math.PI / 2;
    // "Left diagonal robins chain", "pull by right diagonal": danced with the couple (or the dancer) across the set and
    // one place along, on that side as you face across.
    const dg = main.toLowerCase().match(/\b(?:half[- ])?(left|right)[- ]diagonal\b|\bdiagonal(?:ly)?[- ](left|right)\b/);
    if (dg && DIAG_FIGS.has(r.fig)) r.diag = (dg[1] || dg[2])[0].toUpperCase();
    // ("On right diagonal, same-role neighbor pull by right", in a zipper: whoever is on that diagonal, a dancer of your
    // own role there.)
    if (r.diag && /\bsame[- ]role\b/i.test(main)) { r.who = 'diagonal'; r.sameRole = true; }
    // "Same-role neighbors allemande right", "Same-role N3 …" (Nicole: SRN3): larks with larks and robins with robins,
    // the neighbors of their own role.
    else if (/\bsame[- ]role\b|\bsrn[1-9]?\b/i.test(main) && r.fig && (!r.who || r.who === 'neighbors')) r.who = 'sameRole';
    // "Do-si-do once and a little more, until robins stand left shoulder to left shoulder in the middle" (Zombie Walk):
    // as it ends, the robins step into the middle of their hands-four, beside each other, those shoulders together.
    const mm = main.toLowerCase().match(/\b(?:until|till?)\s+(?:the\s+)?(larks|robins)\s+(?:are\s+)?(?:stand(?:ing)?|end(?:\s+up)?|meet)?\s*(left|right)\s+shoulder\s+to\s+(?:left|right)\s+shoulder\s+(?:in\s+)?(?:the\s+)?(?:middle|center|centre)\b/);
    if (mm && r.fig) r.endMiddle = { who: mm[1], side: mm[2][0].toUpperCase() };
    return form ? { ...r, form } : r;
  }
  // Square couples named by number: "couple one", "couples 1 and 3", "first couple", "couple #2".
  const COUPLE_WORD = { one: 1, two: 2, three: 3, four: 4, first: 1, second: 2, third: 3, fourth: 4 };
  function couplesOf(text) {
    const t = String(text).toLowerCase(), m = t.match(/\b(?:couples?|cpls?)\s+(?:number\s+|#\s?)?(one|two|three|four|[1-4])(?:\s*(?:and|&|\+)\s*(?:couple\s+)?(one|two|three|four|[1-4]))?\b/) || t.match(/\b(first|second|third|fourth|1st|2nd|3rd|4th|lead)\s+(?:couple|cpl)\b/);
    if (!m) return null;
    const n = w => COUPLE_WORD[w] || parseInt(w, 10) || 1;
    return [n(m[1]), ...(m[2] ? [n(m[2])] : [])];
  }
  // English country and square dance figures (the December 2026 review: docs/REVIEW.md), looked for before the contra
  // reading below. `t` is the line tidied by parseMain, `who` who it names.
  // How the ones hold the ones they cast around, if the dance says (see cast-off.js).
  const castHold = t => { const hold = /\bco[sz]y\b|\barms? (?:a)?round\b/.test(t) ? 'cozy' : /\bon (?:their|your) own\b|\bunassisted\b|\b(?:no|without) hands\b/.test(t) ? 'alone' : /\bhand ?hold\b|\bhand cast\b|\bassisted\b|\b(?:holding|near|inside) hands\b/.test(t) ? 'hand' : null; return hold ? { hold } : {}; };
  const COUNT = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  function parseMore(t, who, amount) {
    const named = couplesOf(t), some = named ? { couples: named } : {}, crew = who === 'heads' || who === 'sides' ? who : 'all', side = /\bleft\b/.test(t) ? 'L' : 'R', half = /\bhalf\b|1\/2|½/.test(t);
    let m;
    // Squares.
    if (/\brip\b\W*(?:and|n)?\W*snort/.test(t)) return { fig: 'ripSnort', who: 'all', couple: named ? named[0] : 1 };
    if (/\b(?:cowboy|buffalo|mountaineer) loop\b/.test(t)) return { fig: 'roundCouple', who: crew, ...some, through: true, loop: true };
    if (/\bgrand squares?\b/.test(t)) return { fig: 'grandSquare', who: 'all', turns: half ? 0.5 : 1, ...(/\bsides (?:go |walk |move )?(?:forward|first|in)\b/.test(t) ? { first: 'sides' } : {}) };
    if (/\bright and left grand\b|\bweave the ring\b/.test(t)) return { fig: 'grandRL', who: 'all', turns: /all the way|full|home/.test(t) ? 1 : amount(0.5) };
    if (/\bgrand chain\b/.test(t) && (who === 'robins' || who === 'larks') || (m = t.match(/\b(?:four|4|all) (?:the )?(ladies|women|robins|larks|gents|men)'?\b.*\bchain\b/)))
      return { fig: 'grandChain', who: who === 'larks' ? 'larks' : 'robins', turns: amount(0.5) };
    if (/\boyster\b/.test(t)) return { fig: 'oyster', who: crew, ...some };
    if (/\bbird(?:ie|y)?\b.*\bcage\b/.test(t)) return { fig: 'birdie', who: crew, ...some };
    if (/\btake a (?:little )?peek\b|\bpeek (?:a)?round\b/.test(t)) return { fig: 'peek', who: crew, ...some };
    if ((m = t.match(/\b(a?round|through) (?:that|the) couple\b/))) return { fig: 'roundCouple', who: crew, ...some, ...(m[1] === 'through' ? { through: true } : {}) };
    if (/\bchase (?:the|that|your) (?:rabbit|squirrel)\b/.test(t)) return { fig: 'roundTwo', who: crew, ...some, chase: true };
    if (/\b(lady|robin|woman|ladle) (?:goes? )?a?round (?:the )?\1\b|\b(?:lady|robin|woman|ladle) (?:goes? )?a?round two\b/.test(t)) return { fig: 'roundTwo', who: crew, ...some };
    if (/\bbasket\b|\bswing like thunder\b/.test(t)) return { fig: 'basket', who: 'all', ...some };
    if (/\bsplit (?:the |that )?(?:ring|couple|opposite)|\bdown the (?:center|centre|middle)\b.*\bsplit\b/.test(t) && (named || crew !== 'all')) return { fig: 'splitRing', who: crew, ...some };
    if (/\bpass (?:through|thru)\b.*\b(?:separate|split)\b.*\b(?:home|outside|round (?:two|2|the outside))\b/.test(t) && (named || crew !== 'all')) return { fig: 'splitRing', who: crew, ...some };
    if ((named || crew !== 'all') && (m = t.match(/\b(?:lead|go|move|head)s?(?: out)? (?:to (?:the |your )?)?(right|left)\b/)) && !/\ba?round\b|\bthrough\b|\bwith\b/.test(t)) return { fig: 'leadOut', who: crew, ...some, side: m[1][0].toUpperCase() };
    if (/^(?:\S+ ){0,4}(?:go |lead |move )?on to the next(?: couple)?$/.test(t) && (named || crew !== 'all' || /couple$/.test(t))) return { fig: 'leadOut', who: crew, ...some, side: 'R' };
    if ((named || crew !== 'all') && /\b(?:go|lead|dance|balance|back) (?:back )?home\b|\bhome to place\b/.test(t) && !/promenade|swing/.test(t)) return { fig: 'leadOut', who: crew, ...some, home: true };
    if (/\bpromenade\b/.test(t) && (named || crew !== 'all') && !/star promenade/.test(t)) {
      if (/\b(?:outside|around|round|halfway|half way|3\/4|three quarters?)\b/.test(t)) return { fig: 'promenade', who: crew, ...some, outside: true, turns: /3\/4|three quarters?/.test(t) ? 0.75 : /half/.test(t) ? 0.5 : /\bhome|all the way|full/.test(t) ? 1 : amount(0.5) };
      if (half || /\bacross\b/.test(t)) return { fig: 'promenadeAcross', who: crew, ...some };
    }
    if ((m = t.match(/^(?:heads?|sides?|all|everyone)? ?face (?:your |the |to |their )?(partners?|corners?|opposites?|neighbou?rs?)$/)) || (m = t.match(/^turn to face (?:your |the )?(partners?|corners?|opposites?|neighbou?rs?)$/))) return { fig: 'face', who: /^corner/.test(m[1]) ? 'corners' : /^opp/.test(m[1]) ? 'opposites' : /^nei/.test(m[1]) ? 'neighbors' : 'partners' };
    // English.
    const couple = who === 'ones' || who === 'twos' || who === 'threes';
    if (/\bfall back turning single\b|\bturn(?:ing)? single (?:right |left )?(?:back|to (?:your |their )?places?|home)\b/.test(t)) return { fig: 'turnSingle', who: 'all', side, back: true };
    if (/^(?:the )?(?:\S+ ){0,2}set(?: (?:right and left|left and right|right|left|twice|forward|advancing|moving forward|in place))*$/.test(t) && (who || /^set\b/.test(t))) return { fig: 'set', who: who || 'partners', ...(/forward|advanc/.test(t) ? { advance: true } : {}) };
    if (/\bforward a double(?: and (?:fall )?back)?\b|\blines of three\b.*\bforward and back\b/.test(t) && !/\bup a double\b/.test(t)) return { fig: 'longLines', who: 'all' };
    if (/\bfall back\b.*\b(?:come forward|forward|come together|return)\b/.test(t)) return { fig: 'fallBack', who: 'all', back: true };
    if ((m = t.match(/\b(\d|two|three|four|five|six|seven|eight) (?:changes?|hands) of (?:a |the )?(?:rights and lefts|right and left|circular hey|grand chain)/)) || (m = t.match(/\b(?:rights and lefts|circular hey|grand chain)\b.*?\b(\d|two|three|four|five|six|seven|eight) (?:changes?|hands)\b/)))
      return { fig: 'squareThrough', who: 'all', turns: COUNT[m[1]] || +m[1], round: true };
    if (/\bcircular hey\b|\brights and lefts\b/.test(t) && /\b(?:for (?:six|three couples|eight)|all (?:the way )?round)\b/.test(t)) return { fig: 'squareThrough', who: 'all', turns: 6, round: true };
    if (couple && (/\b(?:cast|go|lead|dance)\b.*\bto (?:the )?(?:bottom|third place|3rd place|last place|foot)\b/.test(t))) return { fig: 'toBottom', who, couple: { ones: 1, twos: 2, threes: 3 }[who], ...(/\blead\b|\bmiddle\b|\bcent/.test(t) ? { inside: true } : {}) };
    if (couple && /\blead (?:up |down )?(?:through|between)\b.*\bcast\b/.test(t)) return { fig: 'leadThrough', who };
    // (These say who casts, or "mirror hey", along the way: so before the rules for those.)
    if (/\bhalf (?:a )?double figure.?(?:8|eight)|\bdouble half figure.?(?:8|eight)/.test(t)) return { fig: 'doubleFigureEight', who: 'all', castFirst: /\b(1s|ones|first couples?) cross/.test(t) ? '2' : '1', turns: 0.5 };
    if (/double (full )?figure.?(8|eight)/.test(t)) return { fig: 'doubleFigureEight', who: 'all', castFirst: /\b(1s|ones|first couples?) cross/.test(t) ? '2' : '1' };
    if (/\bcrossover (?:mirror )?hey\b/.test(t)) return { fig: 'crossoverMirrorHey', who: who === 'twos' || who === 'threes' ? who : 'ones', side: side || 'R', turns: 1 };
    if ((m = t.match(/\b(ones|twos|threes|1s|2s|3s) (?:long )?cast (up|down)\b/))) return { fig: 'castOff', who: /2|two/.test(m[1]) ? 'twos' : /3|three/.test(m[1]) ? 'threes' : 'ones', up: m[2] === 'up', long: /long cast/.test(t) };
    if (couple && /\bgo below\b/.test(t)) return { fig: 'castOff', who, long: false };
    if (couple && (m = t.match(/^(?:the )?\S+ (?:go |lead |dance )?(down|up) (?:the )?(?:(?:middle|center|centre) )?(?:and (?:lead |come )?back|and return)\b(?! up| to)/)) && !/outside/.test(t)) return { fig: 'leadDown', who: who === 'twos' ? 'twos' : 'ones', dir: m[1], back: true };
    if (/\blead (?:out|away|back in)\b/.test(t)) return { fig: 'leadAway', who: 'all', ...(/\band (?:lead |come )?back\b/.test(t) ? {} : { oneWay: true }), ...(/back in\b/.test(t) && !/\bout\b|\baway\b/.test(t) ? { inward: true } : {}) };
    if (/\bcorners?,? (?:and |then )?partners?,? (?:and |then )?(?:second |other |2nd )?corners?\b/.test(t) && /\bturn\b/.test(t)) return { fig: 'contraCorners', who: who === 'twos' ? 'twos' : 'ones' };
    if (/\b(?:waltz|polka|dance) (?:a)?round(?: the (?:other couple|set))?(?: (?:once|half ?way|half|1\/2))?$|\bdance-?round\b/.test(t)) return { fig: 'coupleRound', who: 'partners', spin: true, turns: /half|1\/2/.test(t) ? 0.5 : 1 };
    if (/\bheys for (?:three|3)\b|\bmorris hey\b|\b(?:mirror|parallel) heys?\b/.test(t) && !/\bacross\b/.test(t)) return { fig: 'heyThree', who: 'all', side, turns: half ? 0.5 : 1, ...(/\bparallel\b/.test(t) ? { parallel: true } : {}) };
    if (/\bhey for (?:three|3) across\b|\bsheepskin hey\b/.test(t)) return { fig: null, who };
    if (/\bhands (?:six|eight|6|8)\b|\bcircle (?:six|eight)\b/.test(t)) return { fig: 'circle', who: 'all', dir: /\bright\b/.test(t) ? 'R' : 'L', turns: amount(1) };
    return null;
  }
  function parseMain(text) {
    const t = text.toLowerCase().replace(/\bmad robin\b/g, 'mad-rbn')   // so "robin" there isn't read as who
      // ContraDB's role names.
      .replace(/\bgentlespoons\b/g, 'larks').replace(/\bgentlespoon\b/g, 'lark').replace(/\bladles\b/g, 'robins').replace(/\bladle\b/g, 'robin')
      // Other spellings and names, as ContraDB and other sources write them.
      .replace(/&/g, 'and').replace(/\bdo[\s-]?s[aie][\s-]?do\b/g, 'do-si-do').replace(/\bsee[\s-]saw\b/g, 'seesaw').replace(/\bgyre\b/g, 'shoulder round')
      .replace(/\bright left through\b/g, 'right and left through').replace(/\bgrand right left\b|\bright left grand\b/g, 'grand right and left')
      .replace(/\bstar[\s-]+thr(?:u|ough)\b/g, 'star through').replace(/\b(right|left) shoulders? a?round\b/g, '$1 shoulder round')
      // Two hands, however it's written: "two hand turn", "2-handed turn", "turn your partner with both hands", "2HT". (One hand's a different move.)
      .replace(/\b2\s?h\.?\s?t\b\.?/g, 'two-hand turn').replace(/\b(?:two|2|both)[\s-]*hand(?:s|ed)?[\s-]+turn(s?)\b/g, 'two-hand turn$1')
      .replace(/\bturn(s?)\b((?:\s+(?:your|the|their|with|by|partners?|neighbou?rs?|shadows?|corners?|opposites?|p|n))*)\s+(?:with |by |using )?(?:the\s+)?(?:two|2|both)[\s-]*hands?\b/g, 'two-hand turn$1$2')
      // ("Turn your partner by the right hand" is "partner turn by the right hand".)
      .replace(/\bturn((?:\s+(?:your|the|their|partners?|neighbou?rs?|shadows?|corners?|opposites?))+)\s+by\s+(?:the\s+)?(right|left)(?:\s+hands?)?\b/g, '$1 turn by the $2 hand')
      .replace(/\bpass by\b/g, 'pass through by')
      // "N2 neighbor swing", "mad robin around neighbor N2": which neighbor (the second met in the dance) isn't part
      // of the figure; where neighbors change is read from it when the dance is put together.
      // Caller's shorthand standing alone: N, N1, N2 (neighbors), P (partner): "N1 swing", "Swing P".
      // ("N2 women allemande": the women's, at their 2nd neighbor.)
      .replace(/\bsrn[1-9]?\b/g, 'same-role neighbor').replace(/\bneighbou?rs? n[1-9]\b|\bn[1-9] neighbou?rs?\b/g, 'neighbor').replace(/\bneighbou?rs? #\s?[1-9]\b/g, 'neighbor')
      .replace(/(^|\s)n[1-9]?(?=\s|$)(?!\s+(?:larks?|robins?|men|women|gents|ladies|man|woman|lady|gent)\b)/g, '$1neighbor').replace(/(^|\s)p(?=\s|$)/g, '$1partner')
      .replace(/\bn[1-9]\b/g, ' ').replace(/\s+/g, ' ').trim().replace(/\brory o'?more (right|left)\b/g, 'slide $1 in the wave')
      // "March 3 places counterclockwise, robins follow partner" (March of the Coffee Zombies, from Christine's card):
      // a circle walked single file, hands free.
      .replace(/\bmarch(?:es)?\b(?=.*\b(?:\d+|one|two|three|four|five|six|seven)\s+places?\b)(?!.*single[- ]file)/, 'single file promenade');
    const handTag = (t.match(/\((rh|lh)\)/) || [])[1];
    // Who: the first dancers the line names ("robins do-si-do 1½ to meet partner" is the robins'); a more specific name
    // starting at the same place wins (the WHO list is in order of preference). Couple numbers ("1s and 3s first
    // corners") say which couples, so they count only when nothing else is named.
    let who = null, at = Infinity, num = null, numAt = Infinity;
    // ("Star left 7/8 until larks meet in a long wavy line": who it ends with isn't who dances it.)
    // ("California twirl to face new neighbors": nor who they face after it.)
    const plain = t.replace(/\s+or\s+.*$/, '').replace(/(\S)\s+(?:until|till|til)\s+.*$/, '$1').replace(/(\S)\s+(?:to\s+)?face\s+(?:the\s+|your\s+)?(?:new|next)\b.*$/, '$1');
    for (const [re, name] of WHO) {
      const m = re.exec(plain);
      if (!m) continue;
      if (/^(ones|twos|threes|fours)$/.test(name)) { if (m.index < numAt) { num = name; numAt = m.index; } } else if (m.index < at) { who = name; at = m.index; }
    }
    if (!who) who = num;
    const lr = (fallback = 'R') => (/\bleft\b/.test(t) ? 'L' : /\bright\b/.test(t) ? 'R' : fallback);
    const rot = (fallback = 'R') => (/counter-?clockwise|\bccw\b/.test(t) ? 'L' : /clockwise|\bcw\b/.test(t) ? 'R' : fallback);
    // (Couple numbers like "2s" or "1st" aren't amounts.)
    const amount = fallback => parseTurns(t.replace(/\s+or\s+.*$/, '').replace(/two-hand/g, '').replace(/\(.*?\)/g, '').replace(/\b\d(s|st|nd|rd|th)\b/g, ''), fallback);
    const more = parseMore(t, who, amount);
    if (more) return more;
    let m;
    // "... up the outsides and into the center for a line facing down" (Jefferson's Reel), "... and end in long lines,
    // ones in the center, facing down the hall" (Jefferson and Liberty): back up and in between the others, a line of four.
    if ((m = t.match(/^(?:the\s+)?(?:ones|twos|1s|2s|actives?)\s+(?:go\s+|walk\s+)?up (?:the )?outsides?,?\s+(?:and\s+)?(?:(?:come\s+)?into the (?:center|centre|middle) for an?|end in(?: an?)?)\s+(?:line(?: of four)?|long lines)(?:,?\s+(?:ones|twos|1s|2s) in the (?:center|centre|middle))?,?\s+facing (down|up)(?: the hall)?$/))) return { fig: 'outside', who: who === 'twos' ? 'twos' : 'ones', dir: 'up', intoLine: m[1] };
    if (/long lines/.test(t) && !/\broll ?away\b.*\bas (?:the |your )?(?:long )?lines\b/.test(t)) return { fig: 'longLines', who: 'all' };   // ("... roll away ... as long lines go back" is the roll away)
    if (/short lines|lines? of four/.test(t) && !/wavy|down the|up the/.test(t))
      return { fig: 'shortLines', who: 'all', ...(/forward (and|&) back/.test(t) ? { fb: true } : {}), ...(/facing (up|down)/.test(t) ? { face: t.match(/facing (up|down)/)[1] } : {}) };
    // Wave figures (checked before trade, pass through and the like).
    // "Swing through" (a wave figure: trade by the right, then the centers by the left) isn't built yet, and isn't a swing.
    if (/swing th(r)?(ough|u)\b/.test(t)) return { fig: 'swingThrough', who: 'all' };
    // Box circulate isn't the wave figure "circulate": "robins cross while larks loop right".
    if (/box circulate/.test(t)) return { fig: 'boxCirculate', who: /\b(larks?|gents|men)\s+cross/.test(t) ? 'larks' : 'robins' };
    if ((m = t.match(/\b(ones|twos|1s|2s)\s+(make an |form an |raise an? )?arch|\barch\b.*\bdive\b|\bdive\b.*\barch\b/))) {
      const am = t.match(/\b(ones|twos|1s|2s)\s+(make an |form an |raise an? )?arch/);
      return { fig: 'archDive', who: 'all', archers: am && /ones|1s/.test(am[1]) ? '1' : '2' };
    }
    if (/cross trails?/.test(t)) return { fig: 'crossTrails', who: 'all' };
    if (/\b(right|left) elbow\b|\belbow (swing|turn)/.test(t)) return { fig: 'armTurn', who, side: lr(), turns: amount(1) };
    if ((m = t.match(/(robins|ladies|women|larks|gents|men) (right|left)[- ]hand(ed)? chain/))) return { fig: 'chain', who: /robins|ladies|women/.test(m[1]) ? 'robins' : 'larks' };
    if (/pass (through|thru) (in)?to an? (ocean )?wave|pass (through|thru) to (an )?ocean/.test(t)) return { fig: 'passOcean', who: 'all', side: /\bleft\b.*\bcent(er|re)|by (the )?left/.test(t) && !/robins? by (the )?left|larks? by (the )?left/.test(t) ? 'L' : 'R' };
    if (/pass the (ocean|sea)/.test(t)) return { fig: 'passOcean', who: 'all', side: /sea/.test(t) ? 'L' : 'R' };
    if (/trade the wave/.test(t)) return { fig: 'tradeWave', who: 'all' };
    // "Slide left along the set" (to new neighbors) is a shift along the line, not the wave figure.
    if (!/in the wave/.test(t) && (m = t.match(/^slide (right|left)\b.*\b(along|down|up|to (new|next))\b/))) return { fig: 'shift', who: 'all', side: m[1][0].toUpperCase() };
    // "Larks slide right", "Men slide one place to the left": only they move, a place along their side (a shift). In a
    // wave everyone slides together (Rory O'More).
    if (['larks', 'robins', 'ones', 'twos'].includes(who) && !/wave/.test(t) && (m = t.match(/^(?:\S+\s+)?slides?\b.*?\b(right|left)\b/))) return { fig: 'shift', who, side: m[1][0].toUpperCase() };
    if ((m = t.match(/^(?:(?:larks|robins|ones|twos|all)\s+)?slide (right|left)/))) return { fig: 'slideWave', who: 'all', side: m[1][0].toUpperCase() };
    if (/walk and dodge/.test(t)) return { fig: 'walkDodge', who: 'all' };
    if (/scoot back/.test(t)) return { fig: 'scootBack', who: 'all' };
    if (/\bcirculate\b/.test(t)) return { fig: 'circulate', who: 'all' };
    if (/spin the top/.test(t)) return { fig: 'spinTop', who: 'all' };
    // ("Balance forward and back" is a balance: in a wave, the wave's balance.)
    if (/^(?:\S+ )?balance forward (and|&) back\b/.test(t)) return { fig: 'balance', who: who || 'all' };
    // Partners face, with both hands joined, and slip sideways into the middle of the circle and out again.
    if (/^(?:partners? )?(?:sashay|chass[eé]|slip|slide) in (?:and|&) (?:back )?out\b/.test(t)) return { fig: 'forwardBack', who: 'all', sideways: true };
    if (/forward (and|&) back/.test(t)) return { fig: 'forwardBack', who: ['heads', 'sides', 'larks', 'robins'].includes(who) ? who : 'all' };
    // "Robins to the middle and back (out)": one role forward and back.
    if (/\b(in)?to (the )?(middle|center|centre) (and|&) back\b|\b(in)?to (the )?(middle|center|centre) (and|&) (back )?out\b/.test(t)) return { fig: 'forwardBack', who: who === 'larks' || who === 'robins' ? who : 'all' };
    if (/grand right (and|&) left|grand chain/.test(t)) return { fig: 'grandRL', who: 'all', turns: /all the way|full|home/.test(t) ? 1 : amount(0.5) };
    if (/next square|pass (through|thru) to the next/.test(t)) return { fig: 'nextSquare', who: who === 'sides' ? 'sides' : 'heads' };
    if (/promenade across|promenade the set/.test(t)) return { fig: 'promenadeAcross', who: who || 'partners' };
    if (/turn alone/.test(t)) return { fig: 'turnAlone', who: ['ones', 'twos', 'larks', 'robins'].includes(who) ? who : 'all' };
    // The outside of an allemande orbit, and dancers looping round on their own while others turn.
    if (/\borbit/.test(t) && !/allemande|do-si-do|swing|\bstar\b|circle/.test(t)) return { fig: 'orbit', who, side: rot(), turns: amount(0.5) };
    if ((m = t.match(/\b(?:loop|turn|spin|roll)s?(?: back)?(?: around)? over (?:their|your|his|her)? ?(?:own )?(right|left) shoulders?\b/)) && !/allemande|do-si-do|swing|\bstar\b|circle|chain|hey/.test(t))
      return { fig: 'turnAlone', who: who || 'all', side: m[1][0].toUpperCase() };
    if (/dixie twirl/.test(t)) return { fig: 'dixieTwirl', who: 'all' };
    // "Return" (Zombie Walk: "single file promenade the oval (8); return (8)"): everyone turns around and goes back the
    // way they came, to where the move before began.
    if (/^(?:and\s+|then\s+)*(?:return|retrace(?: (?:your|their) steps)?|go back the (?:same )?way (?:you|they) came)(?:\s+(?:back|to (?:places?|home|where (?:you|they) (?:started|were|began))))?$/.test(t.replace(/\(.*?\)/g, '').trim())) return { fig: 'retrace', who: 'all' };
    if (/contra corners/.test(t)) return { fig: 'contraCorners', who: ['twos', 'larks', 'robins'].includes(who) ? who : 'ones' };
    // Round the set by places ("promenade counterclockwise around the set one place to meet new neighbors").
    // Single file promenade (or "circle ... single file"): around the hands-four, or the whole set when it says so.
    if (/single[- ]file/.test(t) && /promenade|circle|walk|around/.test(t) && !/\bstar\b|pass through|along the (set|line)/.test(t)) {
      const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
      const tt = t.replace(/\b(one|two|three|four|five|six|seven|eight)\s+places?\b/g, (m0, w) => words[w] + ' places');
      const set = /\b(whole|entire|full) (set|line)|around the (whole |entire )?set\b|\bthe set\b|\bthe (?:big |whole |giant )?oval\b/.test(tt), pm = tt.match(/(\d+)\s*places?/);
      const dir = /\bright\b|counter-?clockwise|\bccw\b/.test(tt) ? 'R' : 'L';
      // ("Larks clockwise, robins counter(clockwise)", "with robins in the center": each role its own way round, one
      // inside the other.)
      const dirs = {};
      for (const m of tt.matchAll(/\b(larks?|robins?)\s+(?:go\s+|walk\s+)?(counter-?clockwise|counter|anti-?clockwise|clockwise|ccw|cw)\b/g)) dirs[/lark/.test(m[1]) ? 'larks' : 'robins'] = /counter|anti|ccw/.test(m[2]) ? 'R' : 'L';
      const im = tt.match(/\b(larks|robins)\s+(?:(?:are|stay|in|on)\s+)*(?:the\s+)?(?:center|centre|middle|inside)\b/);
      const roles = Object.keys(dirs).length || im ? { ...(Object.keys(dirs).length ? { dirs } : {}), ...(im ? { inner: im[1] } : {}) } : {};
      if (set) return { fig: 'singleFile', who: 'all', scope: 'set', dir, places: pm ? +pm[1] : 4, turns: (pm ? +pm[1] : 4) / 4, ...roles };
      return { fig: 'singleFile', who: 'all', scope: 'four', dir, turns: pm ? +pm[1] / 4 : parseTurns(tt.replace(/single[- ]file|promenade/g, ''), 1) };
    }
    if (/promenade/.test(t) && !/star promenade|single file|along the (set|line)/.test(t) && who !== 'heads' && who !== 'sides' && /\baround (the )?(set|ring|hands? ?four)|\bplaces?\b|clockwise|\bc?cw\b/.test(t)) {
      const n = (t.match(/\b(\d|one|two|three|four)\s+places?\b/) || [])[1], places = n ? (+n || ['one', 'two', 'three', 'four'].indexOf(n) + 1) : null;
      return { fig: 'promenadeAround', who: who || 'partners', dir: /counter|anti|\bccw\b/.test(t) || !/clockwise|\bcw\b/.test(t) ? 1 : -1,
        turns: places ? places / 4 : 0.25, meet: /\b(new|next) neighbou?rs?\b|\bmeet\b/.test(t) };
    }
    if (/promenade/.test(t) && !/star promenade/.test(t)) return { fig: 'promenade', who: who === 'heads' || who === 'sides' || who === 'neighbors' ? who : 'partners', turns: /home/.test(t) ? null : amount(null) };
    if (/bentley/.test(t)) return { fig: 'bentleyAllemande', who: who || 'partners', side: lr() };
    if ((m = t.match(/allemande\s+(left|right)(.*)/))) return { fig: 'allemande', who, hand: m[1][0].toUpperCase(), turns: parseTurns(m[2], 1) };
    // ("Larks left allemande 1½", "left allemande your corner": the hand can come first.)
    if ((m = t.match(/\b(left|right)\s+allemande\b(.*)/))) return { fig: 'allemande', who, hand: m[1][0].toUpperCase(), turns: parseTurns(m[2], 1) };
    // An allemande that doesn't say which hand ("handy hand allemande neighbor 1½"; ContraDB writes a blank,
    // "larks allemande ____ 1½"): by the handy hand, the one nearer the other dancer (see handyHand).
    if (/\ballemande\b/.test(t) && !/\b(left|right)[- ]hand/.test(t)) return { fig: 'allemande', who, hand: 'handy', turns: parseTurns(t.replace(/^.*?\ballemande\b/, '').replace(/\bhandy[- ]hand(ed)?\b|_+/g, ' '), 1) };
    if (/shoulder a?round|gyps(y|ie)/.test(t)) return { fig: 'shoulderRound', who, side: lr(), turns: amount(1) };
    if (/sharp siding|swirly siding/.test(t)) return { fig: 'sharpSiding', who: who || 'partners' };
    if (/\bsiding\b|^((partners?|neighbou?rs?|corners?) )?side (right|left)\b(?! and)/.test(t)) return { fig: 'siding', who: who || 'partners', side: lr() };
    // "Women walk forward", "Robins step back", "Larks step in a little", "Everyone step to the right": a few steps
    // (the Adjust move). Forward or in is toward the way they face; to the center, about as far as the middle. Only when
    // it names who: a plain "step forward" in a wave is passing on (not read yet).
    if ((m = t.match(/^(?:\S+\s+)?(?:walk|step|move)s?\s+(?:(a little|a bit|a step|one step|two steps|2 steps)\s+)?(forward|in|back(?:ward)?|out|left|right|to the (?:left|right|center|centre|middle))\b(.*)$/))
      && who && !/\band back\b|wave|swing|balance|allemande|chain|circle|star|hey|promenade|do-si-do|across|through|past|around/.test(t)) {
      const r = m[2] + ' ' + (m[1] || '') + m[3], go = /left/.test(m[2]) ? 'L' : /right/.test(m[2]) ? 'R' : /back|out/.test(m[2]) ? 'B' : 'F';
      const steps = /two|2 steps/.test(r) ? 2 : /little|bit/.test(r) ? 0.5 : /center|centre|middle/.test(r) ? 1.5 : 1;
      return { fig: 'adjust', who: ['larks', 'robins', 'ones', 'twos'].includes(who) ? who : 'all', go, steps };
    }
    // "Larks to the center" on its own (no "and back", no wave): they walk in, about as far as the middle (the Adjust
    // move); "larks go back" (or "back out", "return to place") then takes them straight back to their side.
    if (['larks', 'robins', 'ones', 'twos'].includes(who) && (m = t.match(/^\S+\s+(?:(?:go|come|walk|dance|step|move)s?\s+)?(?:in\s+)?to (?:the )?(?:center|centre|middle)$/))) return { fig: 'adjust', who, go: 'F', steps: 1.5 };
    if (['larks', 'robins', 'ones', 'twos'].includes(who) && /^\S+\s+(?:(?:go|come|walk|dance|step|move)s?\s+back(?: out| home| to (?:place|your side|their side|the side))?|back out|return (?:home|to (?:place|your side|their side|the side)))$/.test(t)) return { fig: 'adjust', who, go: 'H' };
    // "Walk forward on right diagonal" (Gaye's Groove): from a wave, on to a new wave with the next neighbors.
    if ((m = t.match(/^(?:\S+\s+)?(?:walk|step|move)s?\s+forward\s+(?:on|along|to)\s+(?:the\s+|a\s+|your\s+)?(right|left)\s+diagonal\b/))) return { fig: 'walkDiagonal', who: 'all', side: m[1][0].toUpperCase() };
    // "Robins adjust a little forward", "Everyone adjust a step to the left", "Larks adjust two steps back".
    if ((m = t.match(/\badjust\b(.*)$/))) {
      const r = m[1], go = /\bleft\b/.test(r) ? 'L' : /\bright\b/.test(r) ? 'R' : /\bback/.test(r) ? 'B' : 'F';
      const steps = /\b(two|2) steps\b/.test(r) ? 2 : /\blittle\b/.test(r) ? 0.5 : /\b(a|one|1) step\b/.test(r) ? 1 : 0.5;
      return { fig: 'adjust', who: ['larks', 'robins', 'ones', 'twos'].includes(who) ? who : 'all', go, steps };
    }
    if ((m = t.match(/(up|down) a double/))) return { fig: 'upDouble', who: 'all', dir: m[1] };
    if (/fall back/.test(t)) return { fig: 'fallBack', who: 'all' };
    if (/\bhono(u)?r|\bbow\b|\bcurts(e)?y|\bkiss\b|\bsalute\b/.test(t)) return { fig: 'honour', who: who || 'partners' };
    if (/\bclap/.test(t)) return { fig: 'clap', who: 'all' };
    if (/hole in the wall/.test(t)) return { fig: 'holeInWall', who, side: lr() };
    if (/back to back/.test(t)) return { fig: 'dosido', who, turns: amount(1) };
    if (/rights and lefts|circular hey/.test(t)) return { fig: 'squareThrough', who: 'all', turns: amount(4) };
    if (/\barming\b/.test(t)) return { fig: 'armTurn', who, side: lr(), turns: amount(1) };
    if (/foot it/.test(t)) return { fig: 'set', who: who || 'partners' };
    if (/change (places|sides)/.test(t)) return { fig: 'cross', who, side: lr() };
    if (/\barm (right|left)|arm turn/.test(t)) return { fig: 'armTurn', who, side: lr(), turns: amount(1) };
    if (/two-hand turns?/.test(t)) return { fig: 'twoHandTurn', who, side: rot(), turns: amount(1) };
    if (/box the gnat/.test(t)) return { fig: 'boxTheGnat', who };
    if (/swat the flea/.test(t)) return { fig: 'swatTheFlea', who };
    if (/california twirl/.test(t)) return { fig: 'californiaTwirl', who };
    if (/star (through|thru)/.test(t)) return { fig: 'starThrough', who };
    // "Larks roll away partners (with a half sashay)": the larks roll their partners, who cross in front of them;
    // the pair is the larks with their partners (neighbors, shadows), not the larks with each other.
    if (/roll ?away/.test(t)) {
      const m = t.match(/\b(larks?|robins?|gents|ladies|men|women)\s+roll ?away\s+(?:their\s+|your\s+)?(partners?|neighbou?rs?|shadows?|corners?)?/);
      const onward = /\bto (the |a |your )?(next|new) (lark|robin|gent|lady|ladle|gentlespoon|partner|neighbou?r)/.test(t) ? { onward: true } : {};
      if (m) return { fig: 'rollAway', who: m[2] ? (/^p/.test(m[2]) ? 'partners' : /^n/.test(m[2]) ? 'neighbors' : /^s/.test(m[2]) ? 'shadows' : 'corners') : 'beside you', roller: /lark|gent|men/.test(m[1]) ? 'larks' : 'robins', ...onward };
      return { fig: 'rollAway', who };
    }
    if (/half sashay/.test(t)) return { fig: 'halfSashay', who };
    // A pass through that doesn't say with whom: along the set or across it if it says so, otherwise worked out
    // from the figure before (see compile).
    // "Walk forward to ⁋" out of a wave (ContraDB): drop hands and everyone walks on about a place, to meet the next
    // wave's dancers halfway.
    if (/^(?:all |everyone |everybody )?(?:walk|move|step)s? forward(?: to)?(?: (?:a |the )?(?:next|new) (?:ocean )?(?:wave|wavy line|neighbou?rs?))?(?: \(progression\))?[\s⁋+*]*$/.test(t)) return { fig: 'adjust', who: 'all', go: 'F', ...(/\bsteps? forward/.test(t) && !/⁋|\bto\b|\b(next|new)\b|progress/.test(t) ? { steps: 1 } : { onward: true }) };
    if (/pass (through|thru)/.test(t)) return { fig: 'passThrough', who: who || (/\bacross\b/.test(t) ? 'across' : /\b(along|up (and|or) down|to (the |your )?(next|new))\b/.test(t) ? 'along' : 'facing'), side: lr() };
    if (/\btrade\b/.test(t)) return { fig: 'trade', who, side: lr() };
    if (/\bcross\b/.test(t) && !/cross trail/.test(t)) return { fig: 'cross', who, side: lr() };
    if ((m = t.match(/pull\s*-?\s*by\s*(right|left)?/))) return { fig: 'pullBy', who, hand: m[1] ? m[1][0].toUpperCase() : 'R' };
    if (/\bas (?:a )?couples? (?:do-?s[ia]-?do|dosido|dosado|back to back)|couples? (?:do-?s[ia]-?do|dosido|dosado)/.test(t))
      return { fig: 'coupleDosido', who: who === 'neighbors' ? 'neighbors' : 'partners', turns: amount(1) };
    if (/do-?s[ia]-?do|dosido|dosado/.test(t)) return { fig: 'dosido', who, turns: amount(1) + (/\band (?:a )?(?:little|tiny|wee)(?: bit)? (?:more|extra|further)\b/.test(t) ? 0.125 : 0) };
    if (/see-?saw/.test(t)) return { fig: 'seesaw', who, turns: amount(1) };
    // Mad robin: danced with the one of the other role beside you on your side of the set (usually your neighbor),
    // unless the card puts a name first ("partners mad robin"). "Larks in front" says which of the two passes
    // through the middle of the set first; clockwise or counter-clockwise says it outright.
    if (/mad-rbn/.test(t)) {
      // (A mirror mad robin goes opposite ways on the two sides, so one couple passes through the middle together, nose to nose, and then the other: "twos beak to beak then ones". The ones first, if it doesn't say.)
      const mirror = /\bmirror\b/.test(t), front = mirror ? (t.match(/\b(ones|twos|1s|2s)\b/) || ['', 'ones'])[1] : (t.match(/\b(larks?|robins?|gents?|ladies|lady|men|man|women|woman|ones|twos|1s|2s)\s+(go |pass )?in front\b/) || [])[1];
      return { fig: 'madRobin', who: /^(partners?) /.test(t) ? 'partners' : /^(neighbou?rs?) /.test(t) ? 'neighbors' : 'along',
        side: /counter-?clockwise|\bccw\b|clockwise|\bcw\b/.test(t) ? rot() : undefined, turns: amount(1),
        front: front ? (/^(lark|gent|men|man)/.test(front) ? 'L' : /^(1|one)/.test(front) ? '1' : /^(2|two)/.test(front) ? '2' : 'R') : undefined };
    }
    if (/^set\b|\bset to\b/.test(t)) return { fig: 'set', who };
    if (/turn single/.test(t)) return { fig: 'turnSingle', who: 'all', side: lr(), cloverleaf: /clover/.test(t), toward: (t.match(/turn single (up|down)/) || [])[1] };
    if (/\b(right|left)[- ]hands? turn|\bturn (by the )?(right|left)( hand)?\b|\bhand turn\b/.test(t)) return { fig: 'handTurn', who, side: lr(), turns: amount(1) };
    if (/balance (the )?(long |short )?wave|balance.*wavy line|wavy lines?,? balance/.test(t)) return { fig: 'balanceWave', who: 'all' };
    if (/balance (the )?ring/.test(t)) return { fig: 'balanceRing', who: 'all' };
    if (/balance/.test(t)) return { fig: 'balance', who, hand: handTag ? handTag[0].toUpperCase() : null };
    if (/swing/.test(t)) { const os = t.match(/\bon (?:the )?(larks?|robins?|gents?|ladies|lady|men|man|women|woman)'?s?'? side\b/);
      return { fig: 'swing', who, ...(os ? { onSide: /^(lark|gent|men|man)/.test(os[1]) ? 'L' : 'R' } : {}) }; }
    if (/star promenade|weathervane/.test(t)) {
      // (The Caller's Box writes the hands in the middle as "(WR)": women's right.)
      const ab = t.match(/\((w|m|g)(r|l)\)/), abRole = ab && (ab[1] === 'w' ? 'R' : 'L'), abHand = ab && ab[2].toUpperCase();
      const named = /\b(robins|ladies|women|ladles)\b/.test(t) ? 'R' : /\b(larks|gents|men|gentlespoons)\b/.test(t) ? 'L' : abRole, h = /\bright\b/.test(t) ? 'R' : /\bleft\b/.test(t) ? 'L' : abHand;
      return { fig: 'starPromenade', who: 'all', turns: amount(/weathervane/.test(t) ? 1 : 0.5), ...(named ? { center: named } : {}), ...(h ? { hand: h } : {}) };
    }   // a weathervane goes once around
    // Facing star (Ryan): who walks forward ("larks walk forward", or "robins … backing up"), which way it turns
    // ("clockwise", "CCW"; or from a hand in the middle: "robins putting their left hands in and backing up" turns
    // clockwise), and who face each other ("neighbors facing star").
    if (/facing star/.test(t)) {
      const fw = (t.match(/\b(larks|robins)\b[^,;]*?\b(?:walk|walking|walks|go|going|goes|move|moving|moves|travel|traveling|travels)?\s*forward/) || [])[1];
      const bk = (t.match(/\b(larks|robins)\b[^,;]*?\b(?:back(?:ing|s)? up|backward|backing)/) || [])[1];
      const fwdRole = fw || (bk ? (bk === 'larks' ? 'robins' : 'larks') : 'larks');
      const hm = t.match(/\b(larks|robins)\b[^,;]*?\b(left|right) hands?\b/);
      let side = /counter-?clockwise|\bccw\b|anti-?clockwise/.test(t) ? 'L' : /clockwise|\bcw\b/.test(t) ? 'R' : null;
      // (The forward role's hand in the middle is the hand a star that way uses: right clockwise.)
      if (!side && hm) side = (hm[1] === fwdRole) === (hm[2] === 'right') ? 'R' : 'L';
      if (!side && (m = t.match(/facing star (right|left)\b/))) side = m[1] === 'right' ? 'R' : 'L';
      const t2 = t.replace(/\b(left|right) hands?\b/g, '');
      return { fig: 'facingStar', who: fwdRole, side, turns: parseTurns(t2.replace(/^.*?facing star/, ''), 1), face: /\bpartners?\b/.test(t) ? 'partners' : /\bneighbou?rs?\b/.test(t) ? 'neighbors' : null };
    }
    if (/(^|\s)star (right|left)|hands across/.test(t)) return { fig: 'star', who: who === 'larks' || who === 'robins' ? who : 'all', side: lr(), turns: amount(1) };
    // ("Petronella spin LEFT" (The Wrong Way): each dancer turns to the left and moves one place to the left, clockwise
    // round the ring, so the dance progresses the other way.)
    if (/petronella/.test(t)) return { fig: 'petronella', who: 'all', ...(/petronella(?: (?:spin|turn|twirl))?,? (?:to (?:the |your )?)?left\b(?! hand)/.test(t) ? { left: true } : {}), ...(/\b(?:and|&|plus) (?:a )?(?:half ?way|half|1\/2|½)(?: a? ?(?:place|way))? more\b/.test(t) ? { more: 0.5 } : {}) };
    // "Half poussette - robins pull partners back then left": the robins walk backward, drawing their partners after
    // them, then the couples go to the robins' left round each other. (A Thing of Trust's "larks pull partners back
    // then left clockwise" and Songbird's two poussettes agree with this.)
    if (/poussette/.test(t)) {
      const pm = t.match(/\b(larks?|robins?|gents?|ladies|men|women)\s+(?:pull|draw|push)s?\s+(?:their\s+)?(partners?|neighbou?rs?|shadows?)?\s*back(?:\s*,?\s*(?:and\s+)?then\s+(left|right))?/);
      const pw = pm && pm[2] ? (/^n/.test(pm[2]) ? 'neighbors' : /^s/.test(pm[2]) ? 'shadows' : 'partners') : who === 'neighbors' ? 'neighbors' : 'partners';
      return { fig: 'poussette', who: pw === 'shadows' ? 'partners' : pw, side: rot(), ...(/clockwise|\bc?cw\b/.test(t) ? { sideSaid: true } : {}), turns: /\b(?:whole|full|complete)\b/.test(t) ? 1 : amount(0.5), draw: /draw/.test(t),
        ...(pm ? { pull: /^(lark|gent|men)/.test(pm[1]) ? 'L' : 'R', ...(pm[3] ? { pullTo: pm[3][0].toUpperCase() } : {}) } : {}) };
    }
    if ((m = t.match(/circle\s*(left|right)?(.*)/))) return { fig: 'circle', who: 'all', dir: m[1] === 'right' ? 'R' : 'L', turns: parseTurns(m[2], 1) };
    if (/courtesy turn/.test(t) && !/right and left (through|thru)/.test(t) && !/\bchain\b/.test(t)) return { fig: 'courtesyTurn', who };
    if (/turn as (a )?couples?|wheel around/.test(t) && !/(down|up) the (hall|center)/.test(t)) return { fig: 'turnAsCouple', who };
    if (/butterfly whirl/.test(t)) return { fig: 'butterflyWhirl', who };
    // "Twos gate ones (to face down)", "larks gate neighbors to face into the set": the first named do the gating
    // with whoever the second names (neighbors unless said); the call says which way the pair ends up facing.
    if (/\bgate\b/.test(t)) {
      const g = t.match(/\b(larks?|robins?|gents|ladies|men|women|ones|twos|1s|2s)\s+gate\s+(?:the\s+|their\s+|your\s+)?(next\s+)?(partners?|neighbou?rs?|shadows?|ones|twos|1s|2s)?/);
      const by = g ? g[1] : '', rel = g && g[3] ? g[3] : '';
      const face = /face (up|down)/.test(t) ? t.match(/face (up|down)/)[1] : /face (in|into|across)|into the (set|center|centre)/.test(t) ? 'in' : null;
      return { fig: 'gate', who: /^p/.test(rel) ? 'partners' : /^s/.test(rel) ? 'shadows' : who === 'larks' || who === 'robins' || who === 'partners' ? (/^n/.test(rel) || !rel ? 'neighbors' : who) : who === 'ones' || who === 'twos' || !who ? 'neighbors' : who,
        side: /clockwise|\bcw\b|\bccw\b/.test(t) ? rot('L') : null, turns: amount(null), face,
        gaters: /^(1s|ones)$/.test(by) ? '1' : /^(lark|gent|men)/.test(by) ? 'L' : /^(robin|lad|wom)/.test(by) ? 'R' : '2' };
    }
    if (/dolphin hey/.test(t)) return { fig: 'dolphinHey', who: who === 'twos' ? 'twos' : 'ones', side: /\bleft\b/.test(t) ? 'L' : 'R', turns: /half|1\/2/.test(t) ? 0.5 : 1, ...(/pass\w*\s+(?:the\s+|their\s+)?(?:\w+\s+)?(?:lark|man|gent)\b/.test(t) ? { toward: 'larks' } : {}) };
    if (/chevron/.test(t)) return { fig: 'chevron', who: who === 'secondCorners' ? 'secondCorners' : 'firstCorners', side: lr() };
    if ((m = t.match(/open (robins|ladies|women|larks|gents|men)'? chain/))) return { fig: 'openChain', who: /robins|ladies|women/.test(m[1]) ? 'robins' : 'larks' };
    // ("Robins half chain", "W 1/2 chain across": a half chain is the usual chain, across the set once; a full chain goes over and back.)
    if ((m = t.match(/(robins|ladies|women|larks|gents|men)'? (?:(?:1\/2|½|half) )?chain/))) return { fig: 'chain', who: /robins|ladies|women/.test(m[1]) ? 'robins' : 'larks' };
    if (/right and left (through|thru)/.test(t)) return { fig: 'rightLeftThrough', who: 'all' };
    if (/flutterwheel/.test(t)) return { fig: 'flutterwheel', who: 'all', reverse: /reverse/.test(t) };
    if (/square (through|thru)/.test(t)) return { fig: 'squareThrough', who: 'all', turns: amount(2) };
    if (/give.and.take/.test(t)) return { fig: 'giveAndTake', who: who === 'larks' ? 'larks' : 'robins' };
    if ((who === 'larks' || who === 'robins') && (m = t.match(/\btakes? (?:the |your |their )?(?:next |new |current )?(partners?|neighbou?rs?)\b/)))
      return { fig: 'giveAndTake', who, whom: /^p/.test(m[1]) ? 'partners' : 'neighbors' };
    // Hey for three on the side, with one named dancer crossing over ("1st lark ...", "first man crosses ...").
    if ((m = t.match(/\b(1st|first|2nd|second) (larks?|gents?|men|man|robins?|ladies|lady|women|woman)\b/)) && /hey for (three|3)|reel of three/.test(t))
      return { fig: 'heyThreeSide', who: 'all', active: (/lark|gent|man|men/.test(m[2]) ? 'L' : 'R') + (/1st|first/.test(m[1]) ? '1' : '2'), side: /\bleft\b/.test(t) ? 'L' : 'R', turns: 1 };
    if (/hey for (three|3)|reel of three/.test(t)) return { fig: 'heyThree', who: 'all', side: /\bleft\b/.test(t) ? 'L' : 'R', turns: /half|1\/2/.test(t) ? 0.5 : 1 };
    if (/\bhey\b/.test(t)) {
      // Who starts: "robins pass right", or (as ContraDB writes it) "larks start a half hey - lefts in center, rights on ends".
      const st = t.match(/(robins|ladies|women|larks|gents|men|partners?|neighbou?rs?)\s+pass\s+(right|left)/), go = t.match(/(robins|ladies|women|larks|gents|men|partners?|neighbou?rs?|ones|twos)\s+(?:start|begin|lead)s?\b/);
      const name = st ? st[1] : go ? go[1] : '';
      const starter = /robins|ladies|women/.test(name) ? 'robins' : /larks|gents|men/.test(name) ? 'larks' : /partner/.test(name) ? 'partners' : /neighbo/.test(name) ? 'neighbors' : /ones|twos/.test(name) ? name : 'robins';
      const cen = t.match(/\b(lefts?|rights?) in (?:the )?cent(?:er|re)|\b(lefts?|rights?) on (?:the )?ends?/);
      const side = st ? st[2][0].toUpperCase() : cen ? (cen[1] ? cen[1][0].toUpperCase() : cen[2][0] === 'l' ? 'R' : 'L') : starter === 'larks' ? 'L' : 'R';
      // A ricochet (Ryan): instead of passing in the middle, the two dancers reach out, bounce off each other's hands
      // and go back the way they came. "Robins ricochet" is once, the last time they meet in the middle; "... first time"
      // and "... second time" say which, and "... both times" is every time.
      const ricochet = [...t.matchAll(/\b(robins|ladies|women|larks|gents|men|ones|twos)\s+ricochet(?:\s+(?:the\s+)?(first|second|1st|2nd|both|every|each)\s+times?)?/g)]
        .map(r => ({ who: /robins|ladies|women/.test(r[1]) ? 'robins' : /larks|gents|men/.test(r[1]) ? 'larks' : r[1], time: r[2] ? (/first|1st/.test(r[2]) ? 1 : /second|2nd/.test(r[2]) ? 2 : 'all') : 0 }));
      // "... until partners meet the second time" (ContraDB): where the hey stops.
      const um = t.match(/\b(?:until|till?)\s+(?:the\s+)?(larks?|robins?|gents|ladies|men|women|partners?|neighbou?rs?)\s+(?:meet|pass|face)(?:\s+(?:each other|neighbou?rs?|partners?))?(?:\s+(?:for\s+)?(?:the\s+|a\s+)?(first|second|third|1st|2nd|3rd)\s+time)?/);
      const until = um ? { who: /robins|ladies|women/.test(um[1]) ? 'robins' : /larks|gents|men/.test(um[1]) ? 'larks' : /partner/.test(um[1]) ? 'partners' : 'neighbors', n: um[2] ? (/first|1st/.test(um[2]) ? 1 : /second|2nd/.test(um[2]) ? 2 : 3) : 1 } : null;
      return { fig: 'hey', who: 'all', starter, side, ...(st || cen ? {} : { anySide: true }), turns: /half|1\/2/.test(t) ? 0.5 : amount(1), ...(ricochet.length ? { ricochet } : {}), ...(until ? { until } : {}) };
    }
    if (/figure (8|eight)/.test(t)) return { fig: 'figureEight', who: who === 'twos' ? 'twos' : 'ones', turns: /half|1\/2/.test(t) ? 0.5 : 1 };
    if (/\bslice\b/.test(t)) return { fig: 'slice', who: 'all', side: lr('L') };
    if (/^((larks|robins|men|women|gents|ladies|ones|twos|1s|2s|everyone|all) )?shift\b/.test(t)) return { fig: 'shift', who: ['larks', 'robins', 'ones', 'twos'].includes(who) ? who : 'all', side: lr('L') };
    // Zig zag: "zig left zag right", "weave the line", "veer left, then right" (a progression).
    // (Leave the Wine's "weave the line: zig past 1st neighbors, zag past 2nd neighbors, zig to third neighbor" goes on
    // two places, so isn't this one-place progression.)
    if (!/\b(2nd|second|3rd|third)\s+neighbou?r/.test(t) && (m = t.match(/\bzig[- ]?(left|right)?\b.*\bzag\b|\bzig-?zag\b(?:\s+(left|right))?|\bweave the line\b|\bveer (left|right),? (?:and |then )*(?:veer )?(?:left|right)\b/)))
      return { fig: 'zigzag', who: 'all', side: (m[1] || m[2] || m[3] || 'left')[0].toUpperCase() };
    if (/^veer\b/.test(t)) return { fig: 'veer', who: 'all', side: lr('L') };
    if ((m = t.match(/lead (down|up)/))) return { fig: 'leadDown', who: who === 'twos' ? 'twos' : 'ones', dir: m[1] };
    // "Ones down the center" (Chorus Jig): the ones lead down; "ones go down the outside(s)": down behind their lines.
    if ((m = t.match(/^(?:the\s+)?(?:ones|twos|1s|2s|actives?)\s+(?:go\s+|walk\s+)?(down|up) the (?:center|centre|middle)\b/))) return { fig: 'leadDown', who: who === 'twos' ? 'twos' : 'ones', dir: m[1] };
    if ((m = t.match(/^(?:the\s+)?(?:ones|twos|1s|2s|actives?)\s+(?:go\s+|walk\s+)?(down|up) (?:the )?outsides?(?:\s+(?:of the set|(?:back\s+)?to (?:your |their )?places?|and back))?$/))) return { fig: 'outside', who: who === 'twos' ? 'twos' : 'ones', dir: m[1] };
    // "Down the hall forward then backward" (the Gay Gordons step): four steps forward, turn about, four steps
    // backward still travelling the same way.
    const gay = /forward,? (?:and )?then backwards?\b|\bgay gordons?\b/.test(t) ? { backward: true } : {};
    if (/down the (hall|center)/.test(t)) return { fig: 'downHall', who: 'all', ...(/thread the needle/.test(t) ? { thread: true } : /turn as (a )?couples?/.test(t) ? { turn: 'couple' } : /turn alone/.test(t) ? { turn: 'alone' } : gay) };
    if (/up the (hall|center)|come back/.test(t)) return { fig: 'upHall', who: 'all', ...gay };
    if (/cast across|lead (between|through) .*cast/.test(t)) return { fig: 'castAcross', who: who === 'larks' ? 'larks' : 'robins' };
    if (/cast (off|down|up)/.test(t)) return { fig: 'castOff', who: who === 'twos' ? 'twos' : 'ones', long: /long cast/.test(t), ...castHold(t) };
    return { fig: null, who };
  }

  // A line can hold more than one figure ("Neighbors balance & swing", "Circle left 3/4 and pass through"). Split it
  // where "&", "and", "then" or ";" joins two parts that each read as a figure, give the later ones the same
  // dancers if they don't name their own ("…balance & swing" is the neighbors' swing), and share out the beats: each
  // but the last gets its usual length, the last gets the rest. Names with "and" in them stay whole, and so does
  // "larks back out and robins walk in…" (one move: the one coming in, the others making room).
  const KEEP = /\bmirror mad robin\b[^;&]*|\bpetronella\b(?: (?:spin|turn|twirl|left|right)){0,2},? (?:and|&|plus) (?:a )?(?:half ?way|half|1\/2|½)(?: a? ?(?:place|way))? more\b|\bdown the (?:center|centre|middle),?(?: (?:and|&))? split (?:the |that )?(?:ring|couple)\b[^;]*|\bsplit (?:the |that )?(?:ring|couple),? (?:(?:and|&) )?separate\b[^;]*|\bset (?:right|left) (?:and|&) (?:right|left)\b|\brip\W+(?:and|&|'?n'?)\W+snort\b|\b(?:forward|fall back)(?: a double)? (?:and|&) (?:(?:fall|come|go|move) )?(?:back|forward|together)\b|\blead (?:up|down|through|between|out|away)\b[^,;&]*? (?:and|&) (?:cast|lead|come) (?:back|round|around|off)\b|\b(?:through|round|around) that couple (?:and|&) (?:through|round|around) that couple\b|\bcouples? \S+ (?:and|&) (?:couple )?(?:one|two|three|four|[1-4])\b|\blady (?:and|&) the gent\b|\b(forward|up|down|in|out|back|across|turn) (and|&) (back|out|forth|in|turn|down)\b|\bwith (?:(?:the|your|next|new|old|original|first|second|1st|2nd)\s+)*(?:neighbou?rs?|partners?|shadows?|corners?) (?:and|&) (?:(?:the|your|next|new|old|original)\s+)*(?:neighbou?rs?|partners?|shadows?|corners?)\b|\brights? (and|&) lefts?\b|\bright (and|&) left\b|\bgive (and|&) take\b|\bwalk (and|&) dodge\b|\bdip (and|&) dive\b|\barch (and|&) dive\b|\b(and|&) thread the needle\b|\bchase (and|&) |\bsplit (and|&) |\b(?:and|&) (?:back|return)\b|\b(?:\d+|once|twice)\s*(?:and|&)\s*(?:an?\s+)?(?:\d+\s*\/\s*\d+|half|quarter|three[- ]quarters?)\b|\b(?:backs?|dances?|steps?|walks?|goes?) out (?:and|&) (?=(?:the )?\S+ (?:walk|dance|step|come|go|move)s? in\b)|\bback,? (?:and )?then (?:left|right)\b|\bveer (?:left|right),? (?:and |then )*(?:veer )?(?:left|right)\b|\b\w+ (?:by|with) (?:the )?(?:right|left) hands? (?:and|&) \w+ (?:by|with) (?:the )?(?:right|left) hands?\b|\([^()]*\)/gi;
  function splitLine(text, beats) {
    // ("… - balance the wave": a balance after a dash is a figure of its own; other dashes start notes.)
    // ("Form an ocean wave & balance - larks by right hands and partners by left hands" (ContraDB): the hands say how the
    // wave is formed, so they go with forming it, and the balance follows.)
    const fb = /^\s*(?:form|make)\b/i.test(text) && text.match(/^(.*\b(?:wave|wavy lines?))\s*(?:&|and)\s*balance(?: the wave)?\s+-\s*(.+?)\s*$/i);
    // (A move after the hands, "... neighbors by right hands and walk forward to ⁋" (The Winter Storm), comes after the balance.)
    const fbTail = fb && fb[2].match(/^(.*\bhands?)\s*(?:,\s*)?(?:&|\band\b|\bthen\b)\s+(?!.*\bby (?:the )?(?:left|right)\b)(.+)$/i);
    if (fb && !/\bbalance\b/i.test(fb[2])) text = fbTail ? `${fb[1]} - ${fbTail[1]} & balance & ${fbTail[2]}` : `${fb[1]} - ${fb[2]} & balance`;
    // ("Balance & Rory O'More right": a Rory O'More is danced in a wave, so the balance before it is balancing the wave,
    // everyone keeping their facing, not a balance with partners.)
    text = text.replace(/^(\s*)balance\s*(?:&|and)\s*(?=(?:\S+\s+)?rory\b)/i, '$1balance the wave & ');
    const kept = [], masked = text.replace(/\s+-\s+(?=balance\b)/i, ' & ').replace(KEEP, m => `\u0001${kept.push(m) - 1}\u0002`);
    const raw = masked.split(/\s*(?:&|\band\b|,?\s*\bthen\b|;)\s*/i).map(p => p.replace(/\u0001(\d+)\u0002/g, (m, i) => kept[+i]).trim()).filter(Boolean);
    if (raw.length < 2) return [[beats, text]];
    const whoWord = /^\s*(form|make)\b/i.test(raw[0]) ? null : (raw[0].match(/^(.*?\b(?:partners?|neighbou?rs?|shadows?|larks?|robins?|gents|ladies|men|women|ones|twos|1s|2s|corners?|first corners|second corners|heads|sides|N[1-9]?|P)\b)/i) || [])[1];
    const reads = p => { const f = parseFigure(p); return f.fig ? f : null; };
    // Join back any piece that isn't a figure on its own (or ends a figure in a wave) to the one before it.
    const pieces = [];
    let unknown = null;
    for (const p of raw) {
      // ("…, go forward and back" says how the figure before is danced: long lines, up a double.)
      // (Words that say how a figure ends or what to look for next aren't figures: "bend into a ring", "face the
      // next", "look for your partner", "meet new neighbors".)
      const modifier = (pieces.length > 0 || !/^(form|make)\b/i.test(p) || !reads(p)) && /^(form|make|step (?:in)?to|to|end|ending|facing|face|bend|look|find|id|identify|meet|keep|stay|remain|continue|come back|straight back|return to|back out|go back)\b|^(go )?forward (and|&) back|\bto (start|begin)$|^with\b/i.test(p);
      const own = modifier ? null : reads(p) || (whoWord && !WHO.some(([re]) => re.test(p.toLowerCase())) && reads(`${whoWord} ${p}`));
      // A part that names something the simulator doesn't know ("balance & box circulate") makes the line unknown,
      // rather than quietly dancing just the part it does know.
      if (pieces.length && !own && !modifier && /^[a-z]+(\s+[a-z]+){0,3}$/i.test(p.replace(/\s*[-(].*$/, '')) && !/^(again|back|repeat|twice|once)/i.test(p)) unknown = unknown || p;
      if (pieces.length && !own) pieces[pieces.length - 1].text += (/^(form|make|step|to)\b/i.test(p) ? '; ' : ' & ') + p;
      else pieces.push({ text: p, fig: own });
    }
    if (unknown && pieces.length === 1 && pieces[0].fig) return [[beats, text, unknown]];
    if (pieces.length < 2 || !pieces[0].fig) return [[beats, text]];
    for (const p of pieces.slice(1)) if (whoWord && !WHO.some(([re]) => re.test(p.text.toLowerCase()))) p.text = `${whoWord} ${p.text}`;
    const usual = p => beatsOnCard({ ...parseFigure(p.text), text: p.text }) || 4;
    let lens = pieces.slice(0, -1).map(usual), rest = beats - lens.reduce((a, b) => a + b, 0);
    if (rest < 2) { const k = beats / pieces.length; lens = pieces.slice(0, -1).map(() => Math.max(1, Math.round(k))); rest = beats - lens.reduce((a, b) => a + b, 0); }
    if (rest < 1) return [[beats, text]];
    return pieces.map((p, i) => [i < lens.length ? lens[i] : rest, p.text.charAt(0).toUpperCase() + p.text.slice(1)]);
  }
