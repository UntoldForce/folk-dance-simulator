// ---------- Settings: the one place each setting is kept ----------
// Nothing in this file knows about the page. What settings there are is in list.js; the menu's checkboxes and lists, which only show
// them and change them, are in controls.js.
//
//   settings.hall                      what it's set to now
//   settings.set('hall', 'nelson')     change it: it's remembered, and everyone who asked is told
//   settings.on('hall', redraw)        be told when it's set (one name, or a list of them)
//
// A setting is one of three kinds, by its facts: on or off (`start` is true or false), one of a list (`among`), or a number (`min`, `max`
// and `step`). Everyone gets it as what it is: true, 'nelson' or 108, never '108'.
class Settings {
  #facts; #keeper; #now = {}; #told = [];
  // keeper: where they're remembered between visits: { read(key), write(key, text) }.
  constructor(facts, keeper) {
    this.#facts = facts; this.#keeper = keeper;
    for (const name in facts) {
      this.#now[name] = this.#start(name);
      Object.defineProperty(this, name, { enumerable: true, get: () => this.#now[name], set() { throw new Error(`Change a setting with settings.set('${name}', …)`); } });
      this.restore(name);
    }
  }
  get names() { return Object.keys(this.#facts); }
  // Changes a setting, for good. The value can be the words of it ('108', from a control or a file). Says whether it was one it can have.
  set(name, value) { return this.#put(name, value) && (this.#write(name), this.#tell([name]), true); }
  // Several at once: everyone who asked is told once, when they're all in place. Says how many it could use; it skips the rest.
  setAll(values) {
    const done = this.names.filter(n => Object.hasOwn(values, n) && this.#put(n, values[n])); for (const n of done) this.#write(n);
    this.#tell(done); return done.length;
  }
  // For now only: used at once but not remembered, as while a slider is dragged. Only those who `follow` it are told.
  forNow(name, value) { return this.#put(name, value) && (this.#tell([name], true), true); }
  // Back to what's remembered, telling nobody. (One of your own tunes takes a moment to fetch, so it can't be chosen until it's here.)
  restore(name) { const was = this.#keeper.read(this.#key(name)); return was != null && this.#put(name, was); }
  on(names, fn) { this.#told.push({ names: [names].flat(), fn }); }
  follow(names, fn) { this.#told.push({ names: [names].flat(), fn, close: true }); }
  // Whether a value is one the setting can have, going by its list, or its smallest, largest and step. For values from a stranger's file.
  // (A tempo typed here may be past the limits; one in a file may not.)
  fits(name, value) {
    const f = this.#facts[name]; if (!f) return false; if (typeof this.#start(name) === 'boolean') return typeof value === 'boolean'; if (typeof value !== 'string' && typeof value !== 'number') return false;
    const v = this.#tidy(name, value); if (v === undefined || String(v) !== String(value)) return false;
    return !!f.among || v >= f.min && v <= f.max && Number.isInteger((v - f.min) / f.step);
  }
  // All of them, as they go in a backup: on and off as true and false, the rest in words.
  all() { return Object.fromEntries(this.names.map(n => [n, typeof this.#now[n] === 'boolean' ? this.#now[n] : String(this.#now[n])])); }

  #start(name) { const { start } = this.#facts[name]; return typeof start === 'function' ? start() : start; }
  #key(name) { return this.#facts[name].key || 'contra.set.' + name; }
  #write(name) { const v = this.#now[name]; this.#keeper.write(this.#key(name), v === true ? 'on' : v === false ? 'off' : String(v)); }
  #put(name, value) { const v = this.#facts[name] && this.#tidy(name, value); if (v === undefined) return false; this.#now[name] = v; return true; }
  // The value as its kind, or undefined if it isn't one. (A number box left empty is back where it starts.)
  #tidy(name, value) {
    const { among } = this.#facts[name], start = this.#start(name);
    if (typeof start === 'boolean') return typeof value === 'boolean' ? value : { on: true, off: false }[value];
    if (among) return (typeof among === 'function' ? among() : among).find(a => String(a) === String(value));
    return String(value).trim() === '' ? start : Number.isFinite(+value) ? +value : undefined;
  }
  // (In the order they asked, and once each, however many of their settings changed. A mistake in one is reported, and the rest still hear.)
  #tell(names, forNow) { for (const t of [...this.#told]) if ((t.close || !forNow) && t.names.some(n => names.includes(n))) try { t.fn(); } catch (e) { setTimeout(() => { throw e; }); } }
}
