// ---------- A dance in 3D, on the page ----------
// Puts the pieces together for the 3D view: an element to look at, with the buttons for where to watch from; the camera, and turning it by hand; what's been chosen in the settings; and the renderer.
// `new View3D(host).draw(c, t, q)` draws the dance `c` at beat `t`, once it's been shown (`show(true)`, which says whether this device can); what `q` can say is in scene/scene.js. FlatView is used the same way.
// The floor, Learn, the move editor and Waltz Break! each have one.
//   stage: false for only the dancers, with no hall or band; roles: everyone in their role's colour; before: what to put it in front of; keep: what to remember the chosen view under;
//   night: what the Night button does (none said: no button); onPick(id): a dancer was tapped, or (null) nobody; onView(id): it's being watched from somewhere else; onLevel(): how fine it's drawn has changed.
class View3D {
  constructor(host, o = {}) {
    this.o = o; this.on = false; this.camera = new Camera(); this.last = 0; this.pictures = 0;
    const make = (tag, name) => Object.assign(document.createElement(tag), { className: name }), el = this.el = make('div', 'v3'), cv = make('canvas', 'v3gl'), letters = this.letters = make('canvas', 'v3ink'), bar = this.bar = make('div', 'fbar v3views'); el.hidden = true;
    letters.setAttribute('aria-hidden', 'true'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The dance in 3D. Drag, or use the arrow keys, to look round it.'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Where to watch from');
    const button = (icon, name, title, press) => { const b = make('button', ''); b.type = 'button'; b.innerHTML = uiIcon(icon); b.append(name); b.title = title; b.onclick = press; bar.append(b); return b; };
    for (const [id, name, title, icon] of this.views) button(icon, name, title, () => this.look(id)).dataset.view = id;
    if (o.night) { this.nightBtn = button('night', 'Night', 'This hall by day, or at night', o.night); this.nightBtn.className = 'v3night'; this.nightBtn.hidden = true; }
    el.append(cv, letters, bar); if (o.before) host.insertBefore(el, o.before); else host.append(el);
    this.redraw = () => { if (this.on && this.args) this.draw(...this.args); };
    // (Saved dancers get ready one at a time: draw them soon, but not once for each.)
    let soon = 0; this.make = canvas => new Renderer3D(canvas, letters, { small: o.stage === false, settledAt: GFX.levels.findIndex(l => l.id === recall('contra.gfxAuto')), onSettled: level => store('contra.gfxAuto', GFX.levels[level].id), onLost: () => this.show(false), onPictures: () => { this.pictures++; clearTimeout(soon); soon = setTimeout(this.redraw, 30); } });
    this.cv = cv; this.renderer = this.make(cv); this.hear(); const kept = o.keep && recall(o.keep); this.look(this.views.some(v => v[0] === kept) ? kept : 'hall');
  }
  // Where it can be watched from. (Without a hall there's no caller, door or sea.)
  get views() { return V3_VIEWS.filter(v => this.o.stage !== false || !/caller|band|door|sea/.test(v[0])); }
  // What the last picture came to: where each dancer is on it, and the way from the hall to the picture.
  get spots() { return this.renderer.spots; }
  get VP() { return this.renderer.VP; }
  // How fine it's drawn now, a place in GFX.levels.
  level() { this.tune(); return this.renderer.level(); }
  tune() { this.renderer.choose({ gfx: settings.gfx, shine: settings.shine, still: calm.matches }); }

  show(on) {
    if (on && !this.renderer.started) { this.tune(); try { if (!this.renderer.start()) return false; } catch (e) { console.error('The 3D view could not start:', e); return false; } }
    this.on = !!on; this.el.hidden = !on; this.camera.cut(); this.key = ''; return true;
  }
  // A new canvas and renderer in place of these, for going to or from VERY low (see `misfit`). If that can't be had, this one carries on.
  swap() {
    const was = this.renderer, old = this.cv, cv = old.cloneNode(), next = this.make(cv); next.auto = was.auto; this.stuck = true; this.renderer = next; this.tune();
    try { if (!next.start()) throw Error('no second canvas'); } catch (e) { console.error('The 3D view could not change over:', e); this.renderer = was; return; }
    const here = document.activeElement === old; old.replaceWith(cv); this.cv = cv; this.listen(cv); if (here) cv.focus({ preventScroll: true }); was.end(); this.stuck = false; this.key = '';
  }
  look(id) { this.camera.look(id); if (this.o.keep) store(this.o.keep, id); for (const b of this.bar.children) if (b.dataset.view) b.setAttribute('aria-pressed', String(b.dataset.view === id)); if (this.o.onView) this.o.onView(id); this.redraw(); }
  nearer(k) { this.camera.nearer(k); this.redraw(); }

  draw(c, t, q = {}) {
    this.args = [c, t, q]; const { camera, o } = this; if (!this.on || !this.renderer.ready) return;
    const now = performance.now(), gap = now - this.last; this.last = now; this.tune(); this.renderer.pace(gap); if (this.renderer.misfit && !this.stuck) this.swap(); const { renderer } = this;
    const level = renderer.level(); if (this.drawnAt !== level) { this.drawnAt = level; if (o.onLevel) setTimeout(o.onLevel, 0); }
    // (Nothing has changed since the last picture: leave it. Somebody else's dancers may have moved without our knowing.)
    const box = this.el.getBoundingClientRect(), size = { w: Math.max(2, box.width), h: Math.max(2, box.height), dpr: window.devicePixelRatio || 1 }, mine = folks.mine();
    const key = [t, size.w, size.h, size.dpr, level, settings.shine, WARDROBE.v, this.pictures, camera.view, camera.yaw, camera.tip, camera.zoom, q.people ? now : JSON.stringify(q), JSON.stringify(tokens)].join('|'); if (key === this.key && this.c === c && camera.settled) return; this.key = key; this.c = c;
    renderer.draw(sceneAt(c, t, { mine, ...q }, camera, { size, gap, colors: tokens, roles: o.roles || WARDROBE.roles, stage: o.stage !== false, crowds: renderer.crowds }));
    // (While it plays, the next moments are worked out between pictures, or every fourth picture would take longer than the others.)
    if (q.playing && !this.ahead && window.requestIdleCallback) { this.ahead = true; requestIdleCallback(left => { this.ahead = false; while (left.timeRemaining() > 6 && peopleAhead(c, t)); }); }
  }

  // By hand: drag to go round it; the wheel, or two fingers, to come closer; tap a dancer to follow them. And from the keyboard, with the picture selected: the arrows go round it, ＋ and − come closer.
  hear() {
    const down = new Map(); let moved = 0, pinch = 0;
    addEventListener('pointermove', e => {
      const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; down.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (down.size > 1) { const [a, b] = [...down.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.nearer(d / pinch); pinch = d; return; }
      if (moved < 6) return; this.camera.drag(dx, dy); this.redraw();
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => down.delete(e.pointerId));
    this.listen = cv => {
      cv.addEventListener('pointerdown', e => { if (!down.size) moved = 0; down.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
      cv.tabIndex = 0; cv.addEventListener('keydown', e => {
        const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
        if (k) { this.camera.turn(...k); this.redraw(); } else if (/^[+=\-]$/.test(e.key)) this.nearer(e.key === '-' ? 1 / 1.35 : 1.35); else return; e.preventDefault(); e.stopPropagation();
      });
      cv.addEventListener('wheel', e => { e.preventDefault(); this.nearer(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
      cv.addEventListener('click', e => {
        if (moved >= 6 || !this.o.onPick) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        const hit = this.spots.map(s => ({ s, d: Math.hypot((s.x - x) * 1.6, s.y - y) - Math.min(60, 160 / s.far) })).filter(z => z.d < 22).sort((p, q) => p.d - q.d || p.s.far - q.s.far)[0]; this.o.onPick(hit ? hit.s.id : null);
      });
    };
    this.listen(this.cv);
  }
}
