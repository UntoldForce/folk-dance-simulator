// ----- Choosing clothes (the Clothes window) -----
// The last choice wins: something chosen for everyone, or for a role, replaces what was chosen before for the dancers in it.
const clothes = (() => {
  const KEY = 'contra.clothes', PLACES = Object.keys(EXTRAS), PARTS = ['kind', 'sleeves', 'top', 'topPat', 'bottom', 'bottomPat', ...PLACES, 'trim'], TINTS = WEAR_COLORS.slice(1), OK = { ...Object.fromEntries(PLACES.map(k => [k, EXTRAS[k].map(e => e[0])])), topPat: PATTERNS.slice(0, 5).map(k => k[0]), bottomPat: PATTERNS.map(k => k[0]), trim: TINTS.map(k => k[0]), kind: KINDS.map(k => k[0]), sleeves: SLEEVES.map(k => k[0]), top: WEAR_COLORS.map(k => k[0]), bottom: WEAR_COLORS.map(k => k[0]) }, me = { who: 'all', open: false };
  const clean = o => Object.fromEntries(PARTS.filter(k => o && OK[k].includes(o[k])).map(k => [k, o[k]]));
  const putOn = w => { if (CLOTHES_SETS.some(s => s[0] === w.set)) WARDROBE.set = w.set; WARDROBE.lark = clean(w.lark); WARDROBE.robin = clean(w.robin); WARDROBE.roles = w.roles === true; for (const [id, o] of Object.entries(w.one || {}).slice(0, 200)) if (/^[\d.]+[LR]$/.test(id)) WARDROBE.one[id] = clean(o); };
  try { putOn(JSON.parse(recall(KEY) || '{}')); } catch (e) { /* nothing kept, or not ours */ }
  const on = m => document.body.classList.contains('mode-' + m), floor = () => (on('learn') ? learn.me.pv && learn.me.pv.c : on('moves') ? parts.ifHere('moves', () => moveLab.ed.c) : floorDance.danced) || floorDance.danced, find = id => floor().dancers.find(d => d.id === id);
  const people = () => (me.who === 'all' ? floor().dancers : me.who === 'lark' || me.who === 'robin' ? floor().dancers.filter(d => d.role === me.who) : [find(me.who)].filter(Boolean));
  const homes = () => (me.who === 'all' ? [WARDROBE.lark, WARDROBE.robin] : WARDROBE[me.who] && me.who !== 'set' ? [WARDROBE[me.who]] : [WARDROBE.one[me.who] || (WARDROBE.one[me.who] = {})]);
  const inside = id => me.who === 'all' || id === me.who || (me.who === 'lark' && /L$/.test(id)) || (me.who === 'robin' && /R$/.test(id));
  const done = () => { WARDROBE.v++; for (const id in WARDROBE.one) if (!Object.keys(WARDROBE.one[id]).length) delete WARDROBE.one[id]; store(KEY, JSON.stringify(me.kept())); render(); floor3.redraw(); learn.redress(); parts.ifHere('moves', () => moveLab.redress()); };
  const choose = (part, v) => { for (const id in WARDROBE.one) if (inside(id)) delete WARDROBE.one[id][part]; for (const o of homes()) o[part] = v; done(); };
  // Small pictures of what there is to wear.
  const PIC = { trousers: 'M11 4h12l1.500 34h-6L17 15l-1.500 23h-6z', shorts: 'M11 6h12l3 17h-7.500L17 15l-1.500 8H8z', skirt: 'M12 5h10l7 20q-3 2.500-6 0t-6 0-6 0-6 0z', long: 'M12 3h10l7 34q-3 2-6 0t-6 0-6 0-6 0z', dress: 'M12.500 3l2 3h5l2-3 1.500 1-1 11 6 13q-2.800 2.500-5.500 0t-5.500 0-5.500 0-5.500 0l6-13-1-11z', gown: 'M12.500 2l2 3h5l2-3 1.500 1-1 10 7 25q-3 2-6 0t-6 0-6 0-6 0l7-25-1-10z', kilt: 'M11 7h12l4 18H7zM15 14h4v5h-4zM11 29h3.500l-.5 8h-2.500zM19.500 29H23l-.5 8H20z' };
  const fill = (id, list, make, pick) => { const box = $(id); if (!box.children.length) for (const it of list) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = it[0]; make(b, it); b.onclick = () => pick(it[0]); box.append(b); } return box; };
  const press = (box, v) => { for (const b of box.children) if (b.dataset.v) b.setAttribute('aria-pressed', String(b.dataset.v === v)); };
  function render() {
    if (!$('clothesDialog').open) return;
    const set = $('clSet'); if (!set.options.length) { for (const [v, name] of CLOTHES_SETS) set.add(new Option(name, v)); set.onchange = () => { Object.assign(WARDROBE, { set: set.value, lark: {}, robin: {}, one: {} }); done(); }; } set.value = WARDROBE.set;
    // (In their role's colours, a colour chosen here wouldn't show: the colours wait, faded, until it's unticked.)
    const always = on('learn') || on('moves'), plain = always || WARDROBE.roles; $('clRoles').checked = plain; $('clRoles').disabled = always; $('clRoles').onchange = e => { WARDROBE.roles = e.target.checked; done(); };
    $('clRolesSay').textContent = always ? `Always, in ${on('learn') ? 'Learn' : 'Moves'}, so it’s easy to tell who’s who.` : ''; $('clRolesSay').hidden = !always; for (const id of ['clTop', 'clBottom', 'clTrim', 'clTrimL']) $(id).classList.toggle('faded', plain); for (const id of ['clTop', 'clBottom', 'clTrim']) $(id).inert = plain;
    const who = fill('clWho', [['all', 'Everyone'], ['lark', 'Larks'], ['robin', 'Robins']], (b, it) => { b.textContent = it[1]; }, v => { me.who = v; render(); });
    who.children[1].textContent = roleWords('Larks'); who.children[2].textContent = roleWords('Robins');
    let one = who.querySelector('select'); if (!one) { one = document.createElement('select'); one.id = 'clOne'; one.setAttribute('aria-label', 'One dancer'); one.onchange = () => { me.who = one.value || 'all'; render(); }; who.append(one); }
    const c = floor(), lines = new Set(c.dancers.map(d => d.line || 0)).size > 1, key = c.dancers.map(d => d.id).join() + roleWords('Lark'); if (one.dataset.key !== key) { one.dataset.key = key; one.innerHTML = ''; one.add(new Option('One dancer…', '')); for (const d of [...c.dancers].sort((a, b) => (a.line || 0) - (b.line || 0) || a.num - b.num || (a.role > b.role ? 1 : -1))) one.add(new Option(`${roleWords(d.role === 'lark' ? 'Lark' : 'Robin')} ${d.num}${lines ? `, line ${(d.line || 0) + 1}` : ''}`, d.id)); }
    if (!['all', 'lark', 'robin'].includes(me.who) && !find(me.who)) me.who = 'all';
    press(who, me.who); one.value = find(me.who) ? me.who : ''; one.classList.toggle('on', !!find(me.who));
    $('clSay').textContent = find(me.who) ? 'Tap another dancer to dress them.' : 'Or tap a dancer to dress just that one.';
    parts.ifHere('people', () => studio.note(find(me.who)));   // (somebody they've made is changed in My dancers)
    // What they have on now; nothing is marked where they differ.
    const worn = people().map(wearing), same = part => (worn.length && worn.every(o => o[part] === worn[0][part]) ? worn[0][part] : ''), dress = worn.length && worn.every(o => o.kind === 'dress' || o.kind === 'gown');
    press(fill('clKind', KINDS, (b, it) => { b.innerHTML = `<svg viewBox="0 0 34 40" aria-hidden="true"><path d="${PIC[it[0]]}" fill="currentColor" fill-rule="evenodd"/></svg>`; b.append(it[1]); }, v => choose('kind', v)), same('kind'));
    press(fill('clSleeves', SLEEVES, (b, it) => { b.textContent = it[1]; }, v => choose('sleeves', v)), same('sleeves'));
    for (const [id, part] of [['clTop', 'top'], ['clBottom', 'bottom']]) { const box = fill(id, WEAR_COLORS, (b, it) => { b.title = it[1]; b.setAttribute('aria-label', it[1]); if (it[0] !== 'role') b.style.setProperty('--sw', it[0]); else b.className = 'role'; }, v => choose(part, v)); press(box, same(part));
      const L = me.who === 'robin' || (find(me.who) || {}).role === 'robin' ? tokens.robin : tokens.lark; box.children[0].style.setProperty('--sw', L); box.children[0].style.setProperty('--sw2', me.who === 'all' ? tokens.robin : L); }
    const chips = (id, list, part) => press(fill(id, list, (b, it) => { b.textContent = it[1]; }, v => choose(part, v)), same(part));
    $('clHats').classList.toggle('off', settings.hats === 'none');
    chips('clTopPat', PATTERNS.slice(0, 5), 'topPat'); chips('clBottomPat', PATTERNS, 'bottomPat'); $('clBottomPat').lastChild.classList.toggle('off', !worn.some(o => DRAPE[o.kind])); for (const k of PLACES) chips('cl' + k[0].toUpperCase() + k.slice(1), EXTRAS[k], k);
    press(fill('clTrim', TINTS, (b, it) => { b.title = it[1]; b.setAttribute('aria-label', it[1]); b.style.setProperty('--sw', it[0]); }, v => choose('trim', v)), same('trim'));
    $('clTopL').textContent = dress ? 'Dress' : 'Top'; for (const id of ['clBottomL', 'clBottom', 'clBottomPat']) $(id).classList.toggle('off', !!dress);
    $('clUndo').disabled = !(homes().some(o => Object.keys(o).length) || Object.entries(WARDROBE.one).some(([id, o]) => inside(id) && Object.keys(o).length));
  }
  $('clUndo').onclick = () => { for (const o of homes()) for (const k of PARTS) delete o[k]; for (const id in WARDROBE.one) if (inside(id)) delete WARDROBE.one[id]; done(); };
  $('clPlain').onclick = () => { for (const k of ['topPat', 'bottomPat', ...PLACES]) { const v = k.endsWith('Pat') ? 'plain' : 'none'; for (const id in WARDROBE.one) if (inside(id)) delete WARDROBE.one[id][k]; for (const o of homes()) o[k] = v; } done(); };
  // Surprise me: something new for each of them, picked as the hall's own mixture is.
  $('clDice').onclick = () => { for (const d of people()) { const x = {}, w = CLOTHES_SETS[0][2](n => x[n] ?? (x[n] = Math.random())); WARDROBE.one[d.id] = { ...w, trim: TINTS[Math.floor(Math.random() * TINTS.length)][0], ...(w.kind === 'kilt' && { bottomPat: 'tartan', legs: 'knee' }), ...(me.who === d.id && Math.random() < 0.7 && { head: EXTRAS.head[1 + Math.floor(Math.random() * 7)][0] }) }; } done(); };
  me.show = () => { if (!settings.view3d && !$('view3d').disabled) settings.set('view3d', true); if ($('menu').open) $('menu').close(); if (!$('clothesDialog').open) $('clothesDialog').show(); render(); };
  me.pick = id => { if (!$('clothesDialog').open) return false; if (id) { me.who = id; render(); } return true; };
  // (For backups: what everyone has on, and putting it back on. Only clothes we know are worn: `clean`.)
  me.kept = () => { const { set, lark, robin, one, roles } = WARDROBE; return { set, lark, robin, one, roles }; }; me.wear = w => { WARDROBE.one = {}; putOn(w); done(); };
  me.render = render; $('clothesClose').onclick = () => $('clothesDialog').close(); for (const id of ['clothesBtn', 'learnClothes', 'menuClothes']) $(id).onclick = me.show;
  return me;
})();
