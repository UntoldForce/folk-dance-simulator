// ---------- The play bar, always one row ----------
// (January 2027, Ryan, from a laptop: "The dance floor is far too small… can we simplify the play bar options on lower resolution screens? It tends to spill into a new row.")
// What there isn't room for goes under More, the things people reach for least first; with room again, it all comes back. On a short screen the times through share the row as well.
// (On a phone, More opens the rest underneath instead: see small-screens.css.)
const SHORT = matchMedia('(max-height: 820px) and (min-width: 1001px)');
const playBar = (() => {
  const bar = document.querySelector('.tbar'), more = $('tbMore'), box = $('tbPop'), times = document.querySelector('.passrow'), goes = [$('nerdsBtn'), $('nextEnd'), $('hands').parentElement, $('loop').parentElement, document.querySelector('.viewseg')];
  // (Where each one belongs: just before this.)
  const home = new Map(goes.map(e => { const mark = document.createComment(''); e.before(mark); return [e, mark]; })), under = document.createComment(''); times.before(under);
  const TIMES = 300, FEW = 150;   // (how much of the times through to make room for: eight of them. With less than a few, they go back to a row of their own.)
  const shut = () => { box.hidden = true; more.setAttribute('aria-expanded', 'false'); };
  const open = () => { box.hidden = false; more.setAttribute('aria-expanded', 'true'); const r = more.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; box.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`; box.style.top = `${r.bottom + 6 + h < innerHeight ? r.bottom + 6 : Math.max(8, r.top - 6 - h)}px`; };
  more.onclick = () => {
    if (PHONE.matches) { const on = $('timeline').classList.toggle('more'); more.setAttribute('aria-expanded', String(on)); more.textContent = on ? 'Less ▴' : 'More ▾'; return; }
    if (box.hidden) { open(); const a = box.querySelector('button, select, input'); if (a) a.focus({ preventScroll: true }); } else shut();
  };
  addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !more.contains(e.target)) shut(); });
  for (const e of [box, more]) e.addEventListener('keydown', k => { if (k.key === 'Escape' && !box.hidden) { k.stopPropagation(); k.preventDefault(); shut(); more.focus(); } });
  box.addEventListener('click', e => { if (e.target.closest('button')) shut(); });
  let was = '';
  function fit() {
    const phone = PHONE.matches, together = SHORT.matches, room = bar.clientWidth, key = [phone, together, room, $('speed').offsetWidth, $('passStrip').childElementCount, $('rowsBar').offsetWidth, $('timeline').classList.contains('rows-shut')].join(); if (!room || key === was) return; was = key;
    const held = box.contains(document.activeElement), open1 = !box.hidden; shut();
    for (const [e, mark] of home) if (e.previousSibling !== mark) mark.after(e);
    if (together) bar.append(times); else if (times.parentElement === bar) under.after(times);
    bar.classList.toggle('one', !phone); more.classList.toggle('on', false); if (phone) return;
    const strip = $('passStrip'), gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
    const wide = (most = TIMES) => { const all = [...bar.children].filter(e => e.getClientRects().length); return all.reduce((n, e) => n + (e === times ? Math.min(most, strip.scrollWidth) + $('rowsBar').offsetWidth + 8 : e.offsetWidth), 0) + gap * (all.length - 1); };
    for (const e of goes) { if (wide() <= room) break; more.classList.add('on'); box.prepend(e); }
    if (together && wide(FEW) > room) under.after(times);
    if (open1 && more.classList.contains('on')) { open(); if (held) more.focus({ preventScroll: true }); }
  }
  const ro = new ResizeObserver(fit); ro.observe(bar); ro.observe($('rowsBar')); new MutationObserver(fit).observe($('timeline'), { attributes: true, attributeFilter: ['class'] }); floorDance.on('dance', () => requestAnimationFrame(fit)); SHORT.addEventListener('change', fit); PHONE.addEventListener('change', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { was = ''; fit(); });
  return { fit };
})();
