// ----- One body, put together -----
// Each section is a function of the look. What it reads is noted as it reads it, so a section is made again only when one of those things has changed: a slider for the nose
// doesn't remake the shoes.
const folkSections = { shape: (K, q, S) => {}, head: folkHead, hair: (K, q, S) => folkHair(K, q, S, folkHatOf(q, S)), beard: folkBeard, hat: folkHat, face: folkOnFace, pierce: folkPierced, skin: folkSkin, arms: folkHands, top: folkTop, sleeves: folkSleeves, over: folkOver, overSleeves: folkOverSleeves, bottom: folkBottom, feet: folkFeet, extras: folkExtras, wrists: folkWrists, shut: folkShut };
const ARMS_ONLY = ['arms', 'sleeves', 'overSleeves', 'wrists'];   // (what you see of yourself, through your own eyes)
function folkMade(look, old) {
  const watch = (o, used, path = '') => new Proxy(o, { get: (t, k) => { const v = t[k]; if (typeof k === 'string' && k in t) used[k] = v && typeof v === 'object' ? JSON.stringify(v) : v; return v; } });
  const same = used => { for (const k in used) { const v = look[k]; if ((v && typeof v === 'object' ? JSON.stringify(v) : v) !== used[k]) return false; } return true; };
  // (The hair and hats fit the head, so the head's shape comes first, and what hangs on it notes the head's own needs too.)
  const shapeUsed = {}; const S0 = old && same(old.shapeUsed) ? old.S : null, S = S0 || folkShape(watch(look, shapeUsed)), parts = {}, sections = {}; const used0 = S0 ? old.shapeUsed : shapeUsed;
  for (const name in folkSections) { if (name === 'shape') continue; const was = S0 && old.sections[name]; if (was && same(was.used)) { sections[name] = was; continue; } const used = {}, K = folkKit(); folkSections[name](K, watch(look, used), S); sections[name] = { used, ...K.done() }; }
  let points = 0, corners = 0; for (const n in sections) { points += sections[n].v.length / POINT; corners += sections[n].i.length; }
  const F = POINT + 2, v = new Float32Array(points * F), i = points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners); let p = 0, c = 0;
  for (const n in sections) { const s = sections[n], N = s.v.length / POINT; for (let k = 0; k < N; k++) { for (let x = 0; x < POINT; x++) v[(p + k) * F + x] = s.v[k * POINT + x]; v[(p + k) * F + POINT] = s.u[k * 2]; v[(p + k) * F + POINT + 1] = s.u[k * 2 + 1]; } for (let k = 0; k < s.i.length; k++) i[c + k] = s.i[k] + p; parts[n] = [c, s.i.length]; p += N; c += s.i.length; }
  return { v, i, parts, points, S, sections, shapeUsed: used0 };
}

