// ----- Posed and dressed -----
// Everybody, ready to be drawn: `people` as `peopleAt` gives them, each with their bones (`M`), where their head is (`hd`) and what to draw for their clothes (`garments`).
// `how`: colors ({ lark, robin }), hats (a holiday hat for all, or 'mixed'), roles (everybody in their role's colour), and, of the couple being followed, focus: everybody else is fainter.
// It's all plain data: nothing here knows how it will be drawn. A saved dancer has `own` as well (their clothes as they chose them), for whoever draws them; the rest stands in until they can be.
const HOLIDAY_HATS = { santa: () => ['#d8232f', '#ffffff'], elf: () => ['#1f9a4c', '#d8232f'], party: d => [['#8a5cf0', '#f0569b', '#2fb0d8', '#f2a52b'][d.num % 4], '#ffd24a'] };
const holidayHat = (person, hats) => (!hats || hats === 'none' || person.look.chosen ? null : hats !== 'mixed' ? hats : ((person.d.num >> 1) + (person.lark ? 0 : 1)) % 2 ? 'santa' : 'elf');
const posed = people => people.crowd ? people : people.map(f => { const M = f.M || new Float32Array(BONES * 12), hd = poseBones(M, f); return { ...f, M, hd }; });
// What one of them wears, ready to draw. (`M`: their bones; or null for what they wear however they stand, which is all a crowd needs.)
function garmentsOf(f, { colors, hats, roles, focus }, M) {
  const L = f.look, kind = holidayHat(f, hats), hat = kind ? [...HOLIDAY_HATS[kind](f.d), true] : undefined, role = f.lark ? colors.lark : colors.robin;
  return { ...garments(roles ? inRole(L, role) : L, role, M, f, hat), ...(roles && L.folk ? { own: garments(L, role, M, f, hat) } : null), person: f, role, hat: !!kind, more: kind ? ['hat'] : [], dim: focus && f.d.couple !== focus ? 0.45 : 0 };
}
const dressed = (people, how) => people.map(f => garmentsOf(f, how, f.M));
// The sporrans, each hung in front of its kilt, as things to draw of their own.
const sporransOf = cast => cast.filter(k => k.sporran).map(k => ({ ...k, folk: null, M: k.sporran, parts: ['sporran'], arms: [], more: [], hair: null, skirt: null }));
