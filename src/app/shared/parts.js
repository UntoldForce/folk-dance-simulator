// ---------- Parts of the page that come later ----------
// (January 2027, Ryan: "the core code is loaded quickly, while other things that are not necessary such as contra halls that are not in use are loaded later, or perhaps not loaded at all")
// What everybody needs is in index.html. The dance map, the move editor, the Music page, Waltz Break!, My dancers, Stats for nerds and every dance hall are each a file in
// parts/, fetched when somebody uses it. src/index.html says what goes in which, and tools/build.js makes them.
//   parts.use('map', () => danceMap.open())      do this with the map: now if it's here, otherwise as soon as it has come
//   parts.when('map', () => …)                   do it once it's here, whenever that is. Nothing is fetched.
//   parts.ifHere('map', () => danceMap.covers()) only if it's here already (undefined if not). Nothing is fetched.
// Nothing else may touch what's in a part (tests/front-doors.js checks). In a page that's all one file, every part is here from the start and nothing is fetched.
const parts = (() => {
  const LIST = window.PARTS || {}, here = new Set(), waiting = new Map(), coming = new Map(), failed = new Map(), hears = new Set();
  const NAMES = { map: 'the dance map', moves: 'the move editor', music: 'the music editor', waltz: 'Waltz Break!', people: 'your dancers', nerds: 'the stats' }, nameOf = n => NAMES[n] || 'the hall';
  // The buttons that open something in a part. Pressed before it's here, they fetch it and are pressed again.
  const BUTTONS = { mapBtn: 'map', waltzOpen: 'waltz', muWaltzOpen: 'waltz', folkBtn: 'people', menuFolk: 'people', nerdsBtn: 'nerds' };
  const me = { old: false }, url = n => `parts/${n}.js?v=${LIST[n]}`;
  me.has = n => here.has(n);
  me.known = n => here.has(n) || Object.hasOwn(LIST, n);
  // Called by each part as it begins. The website may have a newer version than this page has: then the two might not fit, so it stops there. (A hall is only walls and a floor: an older or a newer one will do.)
  me.check = (n, v) => { if (v === LIST[n] || n.startsWith('hall-')) return; me.old = true; throw new Error(`${n} is from another version of the page`); };
  // And at its end.
  me.came = n => { here.add(n); const todo = waiting.get(n) || []; waiting.delete(n); for (const f of todo) f(); };
  me.when = (n, fn) => { if (here.has(n)) fn(); else waiting.set(n, [...(waiting.get(n) || []), fn]); };
  me.use = (n, fn) => {
    if (here.has(n)) return fn(); let now, no; const run = new Promise((a, b) => { now = () => { try { a(fn()); } catch (e) { b(e); } }; no = b; }); me.when(n, now);
    me.fetch(n).catch(e => { waiting.set(n, (waiting.get(n) || []).filter(f => f !== now)); no(e); }); run.catch(e => { if (here.has(n)) console.error(e); }); say(n, run); return run;
  };
  me.ifHere = (n, fn) => (here.has(n) ? fn() : undefined);
  // Fetches one: a promise. (One that didn't come is asked for again the next time, but not for some seconds: the floor asks for its hall with every picture.)
  me.fetch = n => {
    if (here.has(n)) return Promise.resolve(); if (coming.has(n)) return coming.get(n); if (failed.get(n) > performance.now() - 5000 && n.startsWith('hall-')) return Promise.reject(new Error(`${n} didn’t come`));
    if (!Object.hasOwn(LIST, n)) return window.PARTS ? Promise.reject(new Error(`there is no part called ${n}`)) : new Promise(ok => me.when(n, ok));   // (all in one file: it's further down the page)
    const p = new Promise((ok, no) => { const s = document.createElement('script'), bad = () => { s.remove(); coming.delete(n); failed.set(n, performance.now()); no(new Error(`${n} didn’t come`)); }; s.src = url(n); s.onload = () => { s.remove(); if (!here.has(n)) { bad(); return; } coming.delete(n); failed.delete(n); ok(); for (const f of hears) f(n); }; s.onerror = bad; document.head.append(s); });
    coming.set(n, p); return p;
  };
  me.failed = n => failed.has(n); me.hear = f => hears.add(f);
  // What's said while somebody waits, if it's long enough to notice; and if it doesn't come.
  const note = () => $('fetching'); let timer = 0;
  function say(n, run) {
    if (n.startsWith('hall-')) return; clearTimeout(timer); timer = setTimeout(() => tell(`Getting ${nameOf(n)}…`), 250);
    run.then(() => { clearTimeout(timer); note().hidden = true; }, () => { clearTimeout(timer); if (me.old) tell('There’s a newer version of the simulator.', true); else { tell(`${nameOf(n).replace(/^./, c => c.toUpperCase())} couldn’t be fetched. Check the connection, and try again.`); timer = setTimeout(() => { note().hidden = true; }, 7000); } });
  }
  function tell(text, reload) { const e = note(); e.textContent = text; if (reload) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Reload'; b.onclick = () => location.reload(); e.append(' ', b); } e.hidden = false; }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'), n = b && Object.hasOwn(BUTTONS, b.id) && BUTTONS[b.id]; if (!n || here.has(n)) return;
    e.preventDefault(); e.stopPropagation(); b.setAttribute('aria-busy', 'true'); me.use(n, () => b.click()).catch(() => {}).then(() => b.removeAttribute('aria-busy'));
  }, true);
  // Once the page is open and nobody's waiting, the rest is fetched quietly, one at a time, so that it's there when it's wanted and with no signal. It's only kept, not run, so it costs the
  // page nothing. Halls aren't, all but those somebody has danced in: there are a lot of them (`halls`: every one; ☰ Menu › Dance floor). Nor is anything on a slow or a metered connection.
  me.keep = async (halls, each = () => {}) => {
    const list = Object.keys(LIST).filter(n => !n.startsWith('hall-') || halls === true || (halls || []).includes(n)); let got = 0;
    for (const n of list) { try { const r = await fetch(url(n), { priority: 'low' }); if (r.ok) { await r.arrayBuffer(); got++; } } catch (e) { /* not this time */ } each(got, list.length); } return { got, of: list.length };
  };
  // (`took`: how long the page itself was on its way, which every browser can tell.)
  me.slow = () => { const c = navigator.connection, [n] = performance.getEntriesByType('navigation'), took = n ? n.responseEnd - n.requestStart : 0; return !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')) || took > 4000; };
  me.split = !!window.PARTS; return me;
})();
