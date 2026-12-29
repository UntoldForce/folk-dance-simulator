// ----- Windows (December 2026, Ryan) -----
// Every panel and window can be moved by its title, resized by any edge or corner, and closed with its ✕; double-click the
// title, or press ⤺, to put it back. One kit does it all: `makeWindow(element, …)` adds the grip and the buttons, and keeps
// where the window was put on this device (`contra.win.<name>`). A panel that belongs in the page (the editor, the
// caller's card, the moves, Stats for nerds) floats once it's moved and docks again when it's put back; docked, the bars
// between them (#splitFloor, #splitSide) share out the room. On a phone a window comes up from the bottom of the screen,
// and pulling its title makes it taller or shorter, or closes it.
const WINS = {}, EDGE = 8;   // how near an edge counts as on it
var layoutReady = true;   // (setMode runs once before this)
const winKeep = name => { try { return JSON.parse(recall('contra.win.' + name)) || {}; } catch (e) { return {}; } };
const winSave = (name, v) => store('contra.win.' + name, JSON.stringify(v));
const afterLayout = () => { fitFloor(); fitted = ''; fitRows(); if (floorDance.danced) draw(); };
let layoutAsked = 0;
const layoutSoon = () => { if (!layoutAsked) layoutAsked = requestAnimationFrame(() => { layoutAsked = 0; afterLayout(); }); };

function makeWindow(el, o) {
  const w = WINS[o.name] = { el, ...o, min: o.min || [280, 180] }, head = o.head;
  el.dataset.win = o.name;
  const bar = o.bar || head;
  const button = (cls, label, text, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.title = label; b.setAttribute('aria-label', label); b.textContent = text; if (act) b.onclick = act; return b; };
  const grip = button('wingrip', `Move ${o.title}: drag, or use the arrow keys (with Shift, they resize it)`, '⠿');
  const back = button('winback', `Put ${o.title} back`, '⤺', () => w.dock());
  if (o.bar) bar.append(grip, back); else { head.classList.add('winhead'); head.prepend(grip); const x = o.close || head.querySelector('[aria-label="Close"]'); if (x) head.insertBefore(back, x); else head.append(back); }
  if (o.onClose) bar.append(button('winx', o.closeLabel || `Close ${o.title}`, '✕', o.onClose));
  const saved = () => winKeep(o.name);
  // Kept on the screen, whatever its size now: the title always within reach.
  const put = (x, y, W, H) => {
    W = Math.max(Math.min(o.min ? o.min[0] : 280, innerWidth - 16), Math.min(W, innerWidth - 8)); H = Math.max(w.min[1], Math.min(H, innerHeight - 8));
    x = Math.max(60 - W, Math.min(x, innerWidth - 60)); y = Math.max(4, Math.min(y, innerHeight - 40));
    w.box = { x, y, w: W, h: H };
    for (const [k, v] of [['--wx', x], ['--wy', y], ['--ww', W], ['--wh', H]]) el.style.setProperty(k, Math.round(v) + 'px');
  };
  w.float = b => { const q = b || el.getBoundingClientRect(); put(q.x, q.y, q.w || q.width, q.h || q.height); el.classList.add('win-free'); if (o.onFree) o.onFree(true); layoutSoon(); };
  w.dock = () => { el.classList.remove('win-free', 'win-sheet'); for (const k of ['--wx', '--wy', '--ww', '--wh']) el.style.removeProperty(k); w.box = null; winSave(o.name, {}); if (o.onFree) o.onFree(false); layoutSoon(); };
  w.front = () => { if (!el.classList.contains('win-free') && el.tagName !== 'DIALOG') return; for (const q of Object.values(WINS)) if (+q.el.style.zIndex > 31) q.el.style.zIndex = +q.el.style.zIndex - 1; el.style.zIndex = 31 + Object.keys(WINS).length; };
  // Coming back: where it was left.
  w.restore = () => {
    const v = saved();
    if (PHONE.matches) { el.classList.remove('win-free'); if (o.onFree) o.onFree(false); if (el.tagName === 'DIALOG' && v.sheet) { el.style.setProperty('--wh', v.sheet * 100 + 'dvh'); el.classList.add('win-sheet'); } return; }
    el.classList.remove('win-sheet');
    if (v.w) w.float({ x: v.x * innerWidth, y: v.y * innerHeight, w: v.w, h: v.h });
  };
  const keep = () => { const b = w.box; if (b) winSave(o.name, { ...saved(), x: b.x / innerWidth, y: b.y / innerHeight, w: Math.round(b.w), h: Math.round(b.h) }); };
  // Which edges the pointer is on: any of n, s, e, w together, or '' for none. A docked panel has only the edges `o.docked` names.
  const edges = e => {
    if (PHONE.matches) return '';
    const b = el.getBoundingClientRect(), near = e.pointerType === 'touch' ? 14 : EDGE, corner = e.clientX > b.right - 20 && e.clientY > b.bottom - 20;
    const free = el.classList.contains('win-free') || (el.tagName === 'DIALOG' && !el.classList.contains('drawer'));
    const all = corner ? 'se' : (e.clientY < b.top + near ? 'n' : e.clientY > b.bottom - near ? 's' : '') + (e.clientX < b.left + near ? 'w' : e.clientX > b.right - near ? 'e' : '');
    return free ? all : [...all].filter(k => (o.docked || '').includes(k)).join('');
  };
  let drag = null;
  const begin = (e, how) => {
    const b = el.getBoundingClientRect();
    drag = { how, x: e.clientX, y: e.clientY, b: { x: b.x, y: b.y, w: b.width, h: b.height }, moved: false, id: e.pointerId };
    document.body.classList.add('win-moving'); w.front();
    addEventListener('pointermove', move, true); addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  };
  const move = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, b = drag.b;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true; e.preventDefault();
    if (PHONE.matches) { const h = innerHeight - Math.max(0, b.y + dy); drag.sheet = h / innerHeight; el.style.setProperty('--wh', Math.max(60, h) + 'px'); el.classList.add('win-sheet'); return; }
    // (A window as tall as the screen gets a little shorter as it comes loose, so all its edges can be reached.)
    if (drag.how === 'move') { if (!w.box) { b.h = Math.min(b.h, Math.round(innerHeight * 0.8)); w.float(b); } put(b.x + dx, b.y + dy, b.w, b.h); }
    else if (!el.classList.contains('win-free') && o.docked) o.onDocked(drag.how, dx, dy, b);
    else {
      if (!w.box) w.float(b);
      const [mw, mh] = w.min, W = drag.how.includes('e') ? b.w + dx : drag.how.includes('w') ? b.w - dx : b.w, H = drag.how.includes('s') ? b.h + dy : drag.how.includes('n') ? b.h - dy : b.h;
      const ww = Math.max(mw, W), hh = Math.max(mh, H);
      put(drag.how.includes('w') ? b.x + b.w - ww : b.x, drag.how.includes('n') ? b.y + b.h - hh : b.y, ww, hh);
    }
    layoutSoon();
  };
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    removeEventListener('pointermove', move, true); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true);
    document.body.classList.remove('win-moving');
    const d = drag; drag = null;
    if (!d.moved) return;
    // (The click that follows a drag isn't a click on what's under it.)
    const quiet = q => { q.stopPropagation(); q.preventDefault(); }; addEventListener('click', quiet, true); setTimeout(() => removeEventListener('click', quiet, true), 30);
    if (d.sheet != null) {
      if (d.sheet < 0.25) { el.classList.remove('win-sheet'); el.style.removeProperty('--wh'); w.shut(); }
      else if (d.sheet > 0.95) w.dock();
      else winSave(o.name, { ...saved(), sheet: +d.sheet.toFixed(3) });
    } else keep();
    layoutSoon();
  };
  w.shut = () => (o.onClose ? o.onClose() : el.close());
  const onHead = e => !e.target.closest('button:not(.wingrip), a, input, select, textarea, summary, [role=tab]');
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    const on = edges(e);
    if (on) { e.preventDefault(); begin(e, on); return; }
    w.front();
    if ((e.target.closest('.wingrip') === grip || (!o.bar && head.contains(e.target) && onHead(e))) && !(PHONE.matches && el.tagName !== 'DIALOG')) begin(e, 'move');
  });
  el.addEventListener('pointermove', e => { if (!drag) { const k = edges(e); el.style.cursor = !k ? '' : /^(n|s)$/.test(k) ? 'ns-resize' : /^(e|w)$/.test(k) ? 'ew-resize' : /^(nw|se)$/.test(k) ? 'nwse-resize' : 'nesw-resize'; } });
  (o.bar ? grip : head).addEventListener('dblclick', e => { if (o.bar || onHead(e)) w.dock(); });
  grip.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); w.dock(); return; }
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    if (PHONE.matches) return;
    if (!w.box) w.float();
    const b = w.box; if (e.shiftKey) put(b.x, b.y, b.w + d[0], b.h + d[1]); else put(b.x + d[0], b.y + d[1], b.w, b.h);
    keep(); layoutSoon();
  });
  if (el.tagName === 'DIALOG') new MutationObserver(() => { if (el.open) { w.restore(); w.front(); } }).observe(el, { attributes: true, attributeFilter: ['open'] });
  return w;
}
// Help and the references open beside the dance, not over it, where there's room.
function openBeside(id) { const d = $(id); if (d.open) d.close(); if (PHONE.matches) d.showModal(); else d.show(); }

for (const [id, title] of [['menu', 'the menu'], ['dances', 'Check many dances'], ['checksDialog', 'Checks'], ['shareDialog', 'the link'], ['saveDialog', 'Share or save'], ['sheetDialog', 'Sheet music'],
  ['clothesDialog', 'Clothes'], ['folkDialog', 'My dancers'], ['mapDialog', 'Dance map'], ['moveNewDialog', 'Make a new move'], ['backupDialog', 'Back up and restore'], ['feedbackDialog', 'Send feedback'], ['helpDialog', 'Help'], ['refsDialog', 'References and thanks'], ['leaveDialog', 'this question']]) makeWindow($(id), { name: id, title, head: $(id).querySelector('.refshead') });
makeWindow($('cardBox'), { name: 'cardBox', title: 'Dances', head: $('cardBox').querySelector('.boxhead'), min: [340, 260] });
makeWindow($('explorer'), { name: 'explorer', title: 'the move', head: $('exHead'), min: [340, 260] });
const sideFree = on => { if (on && document.body.classList.contains('mode-call')) callerView.alone(false); const k = document.body.classList.contains('mode-call') ? 'callerView' : 'side'; document.body.classList.toggle('side-free', !!(WINS[k] && WINS[k].el.classList.contains('win-free'))); };
makeWindow(document.querySelector('.side'), { name: 'side', title: 'the editor', head: document.querySelector('.dancecard .tabs'), min: [320, 260], onFree: sideFree, onClose: () => setMode('watch'), closeLabel: 'Close the editor (Edit opens it again)' });
makeWindow($('callerView'), { name: 'callerView', title: 'the caller’s card', head: $('callerView').querySelector('.cvhead'), min: [300, 240], onFree: sideFree, onClose: () => setMode('watch'), closeLabel: 'Close the caller’s card (Call opens it again)' });
makeWindow($('nerds'), { name: 'nerds', title: 'Stats for nerds', head: $('nerds').querySelector('.nhead'), min: [320, 200], docked: 'e', close: $('nerdCopy'),
  onFree: on => $('nerds').parentElement.classList.toggle('nerd-free', on), onDocked: (how, dx, dy, b) => nerdWidth(b.w + dx) });
makeWindow($('detailPanel'), { name: 'detailPanel', title: 'Step by step', head: $('detailPanel').querySelector('.dphead'), min: [300, 160], onClose: () => settings.set('detail', false), closeLabel: 'Close Step by step (☰ Menu › Study opens it again)' });
makeWindow($('timeline'), { name: 'timeline', title: 'the moves', head: $('rowsBar'), bar: $('rowsBar'), min: [420, 200], onClose: () => rowsShut(true), closeLabel: 'Close the moves' });
function nerdWidth(v) { v = Math.max(320, Math.min(v, $('nerds').parentElement.clientWidth - 260)); document.documentElement.style.setProperty('--nerdW', Math.round(v) + 'px'); store('contra.win.nerdW', String(Math.round(v))); }

// The bars between the panels. The floor's: on a computer the rows of moves grow or shrink as the floor does the opposite;
// where the page scrolls, it sets how tall the floor is. Each of Watch, Edit and Call keeps its own row height.
const modeNow = () => Object.keys(MODES).find(k => document.body.classList.contains('mode-' + k)) || 'watch';
function rowsShut(on) { $('timeline').classList.toggle('rows-shut', on); store('contra.win.rowsShut', on ? '1' : ''); if (on && WINS.timeline.box) WINS.timeline.dock(); layoutSoon(); }
$('rowsOpen').onclick = () => rowsShut(false);
const rowSpace = () => { const r = $('rows'), n = Math.max(1, r.querySelectorAll('.prow').length); return { r, n, h: r.querySelector('.ptrack') ? r.querySelector('.ptrack').offsetHeight : 58 }; };
function setRowHeight(h) { if (h) $('rows').style.setProperty('--rowH', Math.round(h) + 'px'); else $('rows').style.removeProperty('--rowH'); layoutSoon(); }
function setSide(v) { if (v) document.body.style.setProperty('--sideW', Math.round(Math.max(320, Math.min(v, innerWidth * 0.62))) + 'px'); else document.body.style.removeProperty('--sideW'); layoutSoon(); }
function setFloor(v) { if (v) document.documentElement.style.setProperty('--floorH', Math.round(Math.max(180, Math.min(v, innerHeight * 0.92))) + 'px'); else document.documentElement.style.removeProperty('--floorH'); layoutSoon(); }
// What each mode was left with. (Called by setMode.)
function layoutFor(m) {
  if (!WINS.side) return;
  sideFree(); setSide(+recall('contra.win.sideW.' + m) || 0); setRowHeight(STACKED.matches ? 0 : +recall('contra.win.rowH.' + m) || 0); setFloor(STACKED.matches ? (+recall('contra.win.floorH') || 0) * innerHeight : 0);
}
const splitter = (bar, start, move, done, keys) => {
  let d = null;
  bar.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); bar.setPointerCapture(e.pointerId); bar.classList.add('on'); d = { x: e.clientX, y: e.clientY + (STACKED.matches ? scrollY : 0), from: start() }; });
  bar.addEventListener('pointermove', e => { if (d) move(d.from, e.clientX - d.x, e.clientY + (STACKED.matches ? scrollY : 0) - d.y); });
  const end = () => { if (d) { d = null; bar.classList.remove('on'); done(); } };
  bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  bar.addEventListener('keydown', e => { const s = keys[e.key]; if (s == null) return; e.preventDefault(); e.stopPropagation(); if (s === 0) { bar.dispatchEvent(new Event('dblclick')); return; } move(start(), s, s); requestAnimationFrame(done); });
};
const rowLimits = [44, 130];
splitter($('splitFloor'), () => (STACKED.matches ? { floor: $('floor').parentElement.offsetHeight } : { ...rowSpace(), shut: $('timeline').classList.contains('rows-shut') }), (f, dx, dy) => {
  if (STACKED.matches) { setFloor(f.floor + dy); return; }
  if (f.shut) { if (dy < -30) { rowsShut(false); f.shut = false; } else return; }
  const h = f.h - dy / f.n;
  if (h < 26 && !f.shut) { rowsShut(true); f.shut = true; f.h = rowLimits[0]; return; }   // pulled right down: closed
  // (No taller than leaves the floor its least height.)
  const now = rowSpace(), room = $('floor').parentElement.offsetHeight - 160;
  setRowHeight(Math.max(rowLimits[0], Math.min(rowLimits[1], h, now.h + room / f.n)));
}, () => { if (STACKED.matches) store('contra.win.floorH', String($('floor').parentElement.offsetHeight / innerHeight)); else store('contra.win.rowH.' + modeNow(), String(rowSpace().h)); }, { ArrowUp: -24, ArrowDown: 24, Home: 0 });
$('splitFloor').addEventListener('dblclick', () => { if (STACKED.matches) { store('contra.win.floorH', ''); setFloor(0); } else { store('contra.win.rowH.' + modeNow(), ''); rowsShut(false); setRowHeight(0); } });
const sideNow = () => (modeNow() === 'call' ? $('callerView') : document.querySelector('.side'));
splitter($('splitSide'), () => sideNow().offsetWidth, (from, dx) => setSide(from - dx), () => store('contra.win.sideW.' + modeNow(), String(sideNow().offsetWidth)), { ArrowLeft: -24, ArrowRight: 24, Home: 0 });
$('splitSide').addEventListener('dblclick', () => { store('contra.win.sideW.' + modeNow(), ''); setSide(0); });
// The Learn page's two: the list of moves, and the lesson. (The floor gets what's left, never less than 300.)
const learnCols = { '--learnL': [() => document.querySelector('.llist'), 170, 420, 1], '--learnR': [() => $('learnLesson'), 260, 800, -1] };
function setLearnCol(k, w) {
  const st = document.documentElement.style, [el, lo, hi] = learnCols[k];
  if (w) { const room = document.querySelector('.lmain').offsetWidth + el().offsetWidth - 300; st.setProperty(k, Math.round(Math.max(lo, Math.min(hi, document.body.classList.contains('mode-learn') ? room : hi, w))) + 'px'); } else st.removeProperty(k);
  requestAnimationFrame(placeLearnBar);
}
const placeLearnBar = () => { const w = $('learnLesson').offsetWidth; if (w) document.documentElement.style.setProperty('--lessonW', w + 'px'); };
new ResizeObserver(placeLearnBar).observe($('learnLesson'));
for (const [id, k] of [['splitMoves', '--learnL'], ['splitLesson', '--learnR']]) {
  const [el, , , way] = learnCols[k];
  splitter($(id), () => el().offsetWidth, (from, dx) => setLearnCol(k, from + way * dx), () => store('contra.win.' + k.slice(2), String(el().offsetWidth)), { ArrowLeft: -24, ArrowRight: 24, Home: 0 });
  $(id).addEventListener('dblclick', () => { store('contra.win.' + k.slice(2), ''); setLearnCol(k, 0); });
  if (+recall('contra.win.' + k.slice(2))) setLearnCol(k, +recall('contra.win.' + k.slice(2)));
}
$('winReset').onclick = () => {
  for (const k of Object.keys(learnCols)) { store('contra.win.' + k.slice(2), ''); setLearnCol(k, 0); }
  for (const w of Object.values(WINS)) w.dock();
  for (const m of Object.keys(MODES)) { store('contra.win.sideW.' + m, ''); store('contra.win.rowH.' + m, ''); }
  store('contra.win.floorH', ''); store('contra.win.nerdW', ''); document.documentElement.style.removeProperty('--nerdW'); rowsShut(false); layoutFor(modeNow());
};
{ const v = +recall('contra.win.nerdW'); if (v) document.documentElement.style.setProperty('--nerdW', v + 'px'); }
if (recall('contra.win.rowsShut')) rowsShut(true);
for (const k of ['side', 'callerView', 'timeline', 'nerds', 'detailPanel']) WINS[k].restore();
layoutFor(modeNow());
// (A window that shrinks keeps every panel within reach.)
let winSized = 0;
addEventListener('resize', () => { clearTimeout(winSized); winSized = setTimeout(() => { for (const w of Object.values(WINS)) if (w.box) w.restore(); layoutFor(modeNow()); }, 120); });


function setZoom(z) {
  const camera = floor2.camera; camera.zoom = Math.max(1, Math.min(4, z)); store('contra.zoom', String(camera.zoom));
  if (camera.zoom === 1) camera.pan = null;
  const flat = !(floor3 && floor3.on); $('zoomOut').disabled = flat && camera.zoom === 1; $('zoomIn').disabled = flat && camera.zoom >= 4;   // (drawing greys ＋ out sooner if the screen has less room)
  canvas.style.touchAction = camera.zoom > 1 ? 'none' : '';
  canvas.parentElement.classList.toggle('zoomed', camera.zoom > 1);
  if (floorDance.danced) draw();
}
$('zoomIn').onclick = () => floor3.on ? floor3.nearer(1.35) : setZoom(floor2.camera.zoom === 1 ? 2 : floor2.camera.zoom + 1);
$('zoomOut').onclick = () => floor3.on ? floor3.nearer(1 / 1.35) : setZoom(floor2.camera.zoom <= 2 ? 1 : floor2.camera.zoom - 1);
setZoom(floor2.camera.zoom);
