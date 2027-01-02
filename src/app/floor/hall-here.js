// ---------- The hall, once it's here ----------
// Each hall is fetched when somebody first dances in it (app/shared/parts.js). `hallHere(id)` is the hall to draw now: that one, or until it has come, the one that was there before.
// The page opens with the last hall already on its way, so the first picture waits a moment for it (undefined: not yet) instead of starting on a plain floor. If it doesn't come, a plain floor it is.
const hallHere = (() => {
  const began = performance.now(), built = id => !HALLS[id] || !!HALLS[id].build, WAIT = 1500; let last = null;
  const get = id => { if (built(id)) return (last = id); const part = `hall-${id}`; parts.fetch(part).catch(() => hallShow()); return last || (parts.failed(part) || performance.now() - began > WAIT ? 'plain' : undefined); };
  get.missing = id => !built(id) && parts.failed(`hall-${id}`);
  return get;
})();
parts.hear(n => { if (!n.startsWith('hall-')) return; store('contra.halls.been', JSON.stringify([...new Set([...hallsBeen(), n])].slice(-40))); hallShow(); draw(); });
function hallsBeen() { try { const l = JSON.parse(recall('contra.halls.been')); return Array.isArray(l) ? l.filter(n => typeof n === 'string') : []; } catch (e) { return []; } }
