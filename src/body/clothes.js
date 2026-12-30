// ----- Clothes -----
// Who somebody is (skin, hair, height, build) is always the same for the same dancer. What they wear is up to whoever's watching:
// a set for the whole hall, then anything different for a role, or for one dancer (`WARDROBE`, kept on this device). Any
// role can wear anything. Tops and dresses are the role's colour unless another is chosen; numbers and tags show the role as well.
const SKINS = ['#f2cdb0', '#e2ab85', '#c98a5f', '#a5693f', '#7c4a2b', '#573320'], HAIRS = ['#2b1e18', '#4d3222', '#7d4c2a', '#b5823f', '#dcb869', '#8f9096', '#d9d6cf', '#1c1a20', '#a9482b', '#5b2a22'], PANTS = ['#33415c', '#4b3b52', '#2f4a45', '#5c4630', '#2b2f38', '#6a5a7a', '#7a3f3f', '#3f6277'], SKIRTS = ['#7a2f4b', '#2f6f73', '#a8552e', '#4c5fa3', '#6f7f35', '#7c4a94', '#b5822b', '#33415c'];
// What there is to wear. Skirts and the skirts of dresses: how long the cloth is from the hips (metres), how much it slants out, and
// how easily it flies.
const KINDS = [['trousers', 'Trousers'], ['shorts', 'Shorts'], ['skirt', 'Knee skirt'], ['long', 'Long skirt'], ['dress', 'Knee dress'], ['gown', 'Long dress'], ['kilt', 'Kilt']], SLEEVES = [['none', 'Sleeveless'], ['short', 'Short'], ['full', 'Long']];
const DRAPE = { skirt: [0.43, 0.36, 1], long: [0.7, 0.23, 0.68], dress: [0.45, 0.36, 1], gown: [0.72, 0.24, 0.66], kilt: [0.4, 0.2, 0.8] };
// Patterns (drawn by `SHADERS.body`, in this order), and what can be added: one thing for each place. The first of each is nothing special.
const PATTERNS = [['plain', 'Plain'], ['tartan', 'Tartan'], ['stripes', 'Stripes'], ['dots', 'Dots'], ['flowers', 'Flowers'], ['ribbons', 'Ribbon hem']];
const EXTRAS = { head: [['none', 'Nothing'], ['cap', 'Flat cap'], ['cowboy', 'Cowboy hat'], ['straw', 'Straw hat'], ['bandana', 'Bandana'], ['crown', 'Flower crown'], ['bloom', 'A flower'], ['ribbon', 'Bow']], face: [['none', 'Nothing'], ['glasses', 'Glasses'], ['shades', 'Sunglasses']], neck: [['none', 'Nothing'], ['kerchief', 'Neckerchief'], ['bowtie', 'Bow tie'], ['tie', 'Tie'], ['beads', 'Beads']],
  over: [['none', 'Nothing'], ['waistcoat', 'Waistcoat'], ['braces', 'Braces'], ['sash', 'Sash'], ['crossed', 'Crossed sashes']], legs: [['none', 'Ankle socks'], ['knee', 'Knee socks'], ['striped', 'Striped socks'], ['boots', 'Boots'], ['bells', 'Morris bells']] };
const TRIMS = ['#c23b3b', '#e0b63a', '#2f8f86', '#f3efe6', '#7c4a94', '#d9772f', '#33415c', '#4f8a3c', '#d76a9b'], TARTANS = ['#8f2f35', '#2f5a44', '#2f4a7a', '#6a3f7a', '#3f6f78', '#a8642e', '#4a5a34', '#54606e'];
const WEAR_COLORS = [['role', 'Role colour'], ['#f3efe6', 'White'], ['#24262d', 'Black'], ['#8b8f98', 'Grey'], ['#33415c', 'Navy'], ['#2f7fc1', 'Blue'], ['#2f8f86', 'Teal'], ['#4f8a3c', 'Green'], ['#e0b63a', 'Yellow'], ['#d9772f', 'Orange'], ['#c23b3b', 'Red'], ['#d76a9b', 'Pink'], ['#7c4a94', 'Purple'], ['#6b4a2f', 'Brown']];
// `one(x, 'a', 3, 'b', 1)`: a or b, a three times as often. x is from 0 to 1.
const one = (x, ...list) => { let sum = 0; for (let i = 1; i < list.length; i += 2) sum += list[i]; x *= sum; for (let i = 0; i < list.length; i += 2) if ((x -= list[i + 1]) < 0) return list[i]; return list[0]; };
const anySleeve = r => one(r(8), 'none', 1, 'short', 2, 'full', 1);
const CLOTHES_SETS = [
  ['mix', 'A bit of everything', r => ({ kind: one(r(5), 'trousers', 8, 'shorts', 2, 'skirt', 4, 'long', 2, 'dress', 2, 'gown', 2, 'kilt', 3), sleeves: anySleeve(r), topPat: one(r(12), 'plain', 13, 'tartan', 2, 'stripes', 2, 'dots', 1, 'flowers', 2), bottomPat: one(r(13), 'plain', 6, 'ribbons', 1, 'dots', 1, 'flowers', 1), head: one(r(14), 'none', 15, 'cap', 1, 'straw', 1, 'bandana', 2, 'crown', 1, 'bloom', 2, 'ribbon', 1), face: one(r(15), 'none', 5, 'glasses', 1), neck: one(r(16), 'none', 13, 'kerchief', 1, 'bowtie', 1, 'beads', 2, 'tie', 1), over: one(r(17), 'none', 10, 'waistcoat', 2, 'braces', 2, 'sash', 1), legs: one(r(18), 'none', 4, 'knee', 1, 'striped', 1, 'boots', 1) })],
  ['ceilidh', 'Cèilidh: kilts and tartan', r => ({ kind: one(r(5), 'kilt', 6, 'skirt', 2, 'long', 2), sleeves: one(r(8), 'full', 2, 'short', 1), bottomPat: 'tartan', bottom: TARTANS[Math.floor(r(3) * 8)], neck: one(r(16), 'none', 4, 'bowtie', 2, 'tie', 1), over: one(r(17), 'none', 4, 'waistcoat', 3, 'sash', 2), head: one(r(14), 'none', 6, 'cap', 1, 'bloom', 1), face: one(r(15), 'none', 6, 'glasses', 1), legs: 'knee' })],
  ['barn', 'Barn dance', r => ({ kind: one(r(5), 'trousers', 5, 'shorts', 1, 'skirt', 3, 'dress', 2), sleeves: one(r(8), 'full', 2, 'short', 2), topPat: one(r(12), 'tartan', 5, 'plain', 2, 'dots', 1), bottomPat: one(r(13), 'plain', 2, 'ribbons', 1), head: one(r(14), 'none', 5, 'cowboy', 4, 'straw', 2, 'bandana', 2), neck: one(r(16), 'none', 2, 'kerchief', 2), over: one(r(17), 'none', 4, 'braces', 3, 'waistcoat', 1), legs: one(r(18), 'boots', 3, 'none', 1) })],
  ['garden', 'Garden party', r => ({ kind: one(r(5), 'dress', 3, 'gown', 2, 'skirt', 2, 'trousers', 2, 'shorts', 1), sleeves: anySleeve(r), topPat: one(r(12), 'flowers', 3, 'plain', 3, 'dots', 1, 'stripes', 1), bottomPat: one(r(13), 'plain', 2, 'flowers', 2, 'ribbons', 1), head: one(r(14), 'crown', 3, 'none', 3, 'straw', 3, 'bloom', 2, 'ribbon', 1), face: one(r(15), 'none', 4, 'shades', 1), neck: one(r(16), 'none', 2, 'beads', 2, 'bowtie', 1) })],
  ['morris', 'Morris dancers', r => ({ kind: one(r(5), 'trousers', 3, 'shorts', 2, 'skirt', 3), sleeves: one(r(8), 'full', 2, 'short', 1), bottom: '#f3efe6', bottomPat: one(r(13), 'plain', 1, 'ribbons', 1), over: 'crossed', legs: 'bells', head: one(r(14), 'straw', 3, 'crown', 3, 'none', 2) })],
  ['twirl', 'Skirts, dresses and kilts for all', r => ({ kind: one(r(5), 'skirt', 3, 'long', 2, 'dress', 3, 'gown', 2, 'kilt', 2), sleeves: anySleeve(r), bottomPat: one(r(13), 'plain', 3, 'ribbons', 2, 'dots', 1, 'flowers', 2), head: one(r(14), 'none', 6, 'bloom', 1, 'ribbon', 1) })],
  ['trousers', 'Trousers and shirts, no extras', r => ({ kind: 'trousers', sleeves: r(8) < 0.6 ? 'short' : 'full' })],
  ['ball', 'Long dresses for all', r => ({ kind: 'gown', sleeves: r(8) < 0.5 ? 'none' : 'full', neck: one(r(16), 'none', 1, 'beads', 1), head: one(r(14), 'none', 3, 'bloom', 1, 'ribbon', 1) })]];
const dice = (i, lark) => n => ((i * 7919 + (lark ? 0 : 4099) + n * 104729) * 2654435761 >>> 0) / 4294967296;
// WARDROBE: the set, and what's been chosen on top of it: `lark`, `robin`, and `one` by the dancer's id. Each is some of { kind, sleeves, top, topPat, bottom, bottomPat, head, face, neck, over, legs, trim }.
const WARDROBE = { set: 'mix', lark: {}, robin: {}, one: {}, roles: false, v: 0 };   // (`roles`: everyone in their role's colour, whatever colours are chosen)
// Shoes, and their soles (and the socks above them).
const SHOES = [['#2c2a30', '#8d7b66'], ['#6d4327', '#c9ab84'], ['#e9e4da', '#b9b2a6'], ['#8a3b32', '#e6dccb'], ['#39465c', '#dfe3e8']];
function outfit(i, lark, more) {
  const r = dice(i, lark), base = { skin: SKINS[Math.floor(r(1) * 6)], hair: HAIRS[Math.floor(r(2) * HAIRS.length)], cut: Math.floor(r(4) * HAIRCUTS.length), beard: r(9) < 0.72 ? 0 : r(9) < 0.89 ? 1 : 2, build: r(10) < 0.5 ? 0 : 1, shoe: Math.floor(r(11) * SHOES.length), s: 0.94 + 0.1 * r(6), girth: 0.93 + 0.18 * r(7) }, set = (CLOTHES_SETS.find(z => z[0] === WARDROBE.set) || CLOTHES_SETS[0])[2](r), w = { ...set, ...more };
  // (A kilt is tartan, with knee socks, unless something else is chosen.)
  const kilt = w.kind === 'kilt' && { bottomPat: 'tartan', legs: 'knee' };
  if (/dress|gown/.test(w.kind) && !(more && more.over) && w.over === 'braces') w.over = 'none';
  return { ...base, topPat: 'plain', bottomPat: 'plain', head: 'none', face: 'none', neck: 'none', over: 'none', legs: 'none', trim: TRIMS[Math.floor(r(19) * TRIMS.length)], ...w, ...kilt, ...more, chosen: !!(more && more.head && more.head !== 'none'), top: w.top || 'role', bottom: w.bottom || (kilt ? TARTANS : DRAPE[w.kind] ? SKIRTS : PANTS)[Math.floor(r(3) * 8)] };
}
const wearing = d => { const mine = folkLook(d); if (mine) return mine; const lark = d.role === 'lark'; return outfit(d.num + 40 * (d.line || 0), lark, { ...WARDROBE[lark ? 'lark' : 'robin'], ...WARDROBE.one[d.id] }); };
// The same clothes in the role's colour from top to toe (Ryan: so it's easy to tell who's who): the skirt or trousers a shade darker, anything
// extra a shade lighter. Always in Learn and the move editor; on the floor when it's ticked in Clothes (`WARDROBE.roles`).
const shadeOf = (c, k) => '#' + rgb(c).map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, '0')).join('');
const inRole = (L, role) => ({ ...L, top: 'role', bottom: shadeOf(role, 0.8), trim: shadeOf(role, 1.45) });
// What to draw for an outfit: the parts of the body, their colours, and the skirt if there is one. `M` is the dancer's bones, `f` the person (`peopleAt`).
function garments(L, role, M, f, hat = ['#000000', '#000000', false]) {
  const hex = s => rgb(s === 'role' ? role : s).map(v => v / 255), dim = (c, k, add = 0) => c.map(v => v * k + add), skin = hex(L.skin), top = hex(L.top), dress = L.kind === 'dress' || L.kind === 'gown', bottom = dress ? top : hex(L.bottom), drape = DRAPE[L.kind], bare = drape || L.kind === 'shorts', shoe = SHOES[L.shoe || 0].map(hex);
  // (A holiday hat goes on instead of whatever the hall's set put on their head, but not of a hat somebody chose for them.)
  const holiday = hat[2], on = holiday ? 'none' : L.head || 'none', trim = hex(L.trim || '#c23b3b'), lid = { cowboy: ['#8a5f3a', '#4a2f1d'], straw: ['#e2c27c', '#e2c27c'], crown: ['#5f8f45', '#f0a9c0'], bloom: ['#5f8f45', '#f0a9c0'] }[on] || hat, own = /^(cap|cowboy|straw)$/.test(on), b = L.build || 0, pat = k => Math.max(0, PATTERNS.findIndex(p => p[0] === k));
  const C = new Float32Array([skin, top, bottom, trim, shoe[0], hex(L.hair), [0.11, 0.09, 0.1], [skin[0] * 0.62, skin[1] * 0.36, skin[2] * 0.34], hex(lid[0]), hex(lid[1]), [0.55, 0.31, 0.16], [0.62, 0.64, 0.68], shoe[1], [0.95, 0.94, 0.92], [0.86, 0.66, 0.26], [0.9, 0.88, 0.83]].flat());
  const legs = L.legs && L.legs !== 'none' && (bare || /boots|bells/.test(L.legs)) ? [L.legs] : [], extra = [...(own ? [on] : on === 'none' ? [] : [on + L.cut]), ...(L.face && L.face !== 'none' ? [L.face] : []), ...['neck', 'over'].filter(k => L[k] && L[k] !== 'none').map(k => L[k] + b), ...legs];
  const arms = ['arms', L.sleeves], near = c => Math.hypot(...c.map((v, i) => v - trim[i])) < 0.42, thread = c => (near(c) ? (c[0] + c[1] + c[2] > 1.9 ? [0.5, 0.2, 0.3] : [0.95, 0.76, 0.32]) : trim),   // (threads that show up on the cloth)
    out = { M, C, arms, threads: [...thread(top), ...thread(bottom)], pat: [pat(L.topPat), dress ? pat(L.topPat) : pat(L.bottomPat)], hair: 'hair' + L.cut + (own || holiday ? 'hat' : ''), parts: ['body', bare ? 'legs' : 'trousers', (drape ? 'in' : 'out') + b, ...(L.kind === 'shorts' ? ['shorts'] : []), ...(L.beard ? ['beard' + L.beard] : []), ...extra, ...arms] }, weave = drape && [Math.round(2 * Math.PI * (0.15 + 0.6 * drape[0] * Math.sin(drape[1])) / 0.1), drape[0] / 0.1], cut = drape && [drape[0], drape[1], L.kind === 'kilt' ? 1 : 0];
  if (M === null && drape) out.skirt = { color: bottom, cut, weave, fly: drape[2] };   // (a crowd's: only what it is, not how it hangs just now)
  if (!drape || !M) return out;
  // The skirt works in the hips' own directions: where the knees and ankles are, and where the hem is being drawn to.
  const h = hanging(M, f); out.skirt = { color: bottom, cut, weave, hem: [h.hem[0], h.hem[1], h.hem[2], h.hem[3] * drape[2]], legs: h.legs };
  if (L.kind === 'kilt') out.sporran = hung(M, out.skirt);
  return out;
}
// How a skirt hangs from somebody's hips just now, whatever kind it is: `hem`, where it's drawn to, how far it's twisted and how much it flies; `legs`, where the knees and ankles are inside it.
function hanging(M, f) {
  const k = f.s * f.girth, into = b => { const v = [0, 1, 2].map(r => M[b * 12 + r * 4 + 3] - M[r * 4 + 3]); return [0, 1, 2].map(n => (v[0] * M[n] + v[1] * M[4 + n] + v[2] * M[8 + n]) / (n < 2 ? k * k : f.s * f.s)); }, h = f.hem || { x: 0, y: 0, twist: 0, fly: 0 }, w = f.a + f.hipTurn, c = Math.cos(w), s = Math.sin(w);
  return { hem: [(h.x * c + h.y * s) / k, (-h.x * s + h.y * c) / k, h.twist, h.fly], legs: [BONE.L.shin, BONE.L.foot, BONE.R.shin, BONE.R.foot].flatMap(into) };
}
// Where a sporran hangs: on the front of the kilt, wherever the cloth is (the same sums as `SHADERS.cloth`, down the middle of the front).
function hung(M, { cut, hem, legs }) {
  const spot = u => { const s = u * cut[0], th = cut[1] + hem[3] * (0.35 + 0.5 * u), g = u ** 1.3, z = -0.045 - s * Math.cos(th); let x = (0.13 + s * Math.sin(th)) * Math.cos(hem[2] * u) + hem[0] * g, y = (0.17 + s * Math.sin(th)) * Math.sin(hem[2] * u) + hem[1] * g;
    const l = Math.hypot(x, y), d = [x / l, y / l], k = Math.max(0, Math.min(1, u / 0.06)), on = k * k * (3 - 2 * k); for (const [side, i] of [[0.085, 0], [-0.085, 6]]) { const K = legs.slice(i, i + 3), A = legs.slice(i + 3, i + 6), a = Math.max(0, Math.min(1, -z / Math.max(0.06, -K[2]))), b = Math.max(0, Math.min(1, (K[2] - z) / Math.max(0.06, K[2] - A[2]))), at = [0, 1].map(n => lerp3(lerp3(n ? side : 0, K[n], a), A[n], b)), w = Math.max(at[0] * d[0] + at[1] * d[1] + 0.112 - 0.045 * b, z < K[2] ? K[0] * d[0] + K[1] * d[1] + 0.085 - 0.3 * (K[2] - z) : -1) - x * d[0] - y * d[1], push = 0.5 * (w + Math.sqrt(w * w + 0.0008)) * on; x += d[0] * push; y += d[1] * push; }
    return [x, y, z]; };
  const p = spot(0.22), q = spot(0.6), up = p.map((v, i) => v - q[i]), l = Math.hypot(...up), Z = up.map(v => v / l), k = Math.hypot(Z[2], Z[0]), X = [Z[2] / k, 0, -Z[0] / k], Y = cross3(Z, X), O = p.map((v, i) => lerp3(v, q[i], 0.55) + X[i] * 0.006), out = new Float32Array(BONES * 12);
  for (let r = 0; r < 3; r++) { [X, Y, Z].forEach((a, n) => { out[r * 4 + n] = M[r * 4] * a[0] + M[r * 4 + 1] * a[1] + M[r * 4 + 2] * a[2]; }); out[r * 4 + 3] = M[r * 4] * O[0] + M[r * 4 + 1] * O[1] + M[r * 4 + 2] * O[2] + M[r * 4 + 3]; }
  return out;
}


