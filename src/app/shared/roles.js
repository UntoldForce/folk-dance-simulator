// ---------- What the two roles are called ----------
// Role names: the dance is shown (and new figures written) with the chosen pair of names.
const ROLE_SETS = { larks: ['Larks', 'Robins', 'Lark', 'Robin'], gents: ['Gents', 'Ladies', 'Gent', 'Lady'], men: ['Men', 'Women', 'Man', 'Woman'] };
const roleSet = () => ROLE_SETS[settings.roleNames] || ROLE_SETS.larks;
function roleWords(text) {
  const [L, R, l1, r1] = roleSet(), match = (w, to) => (w[0] === w[0].toUpperCase() ? to : to.toLowerCase());
  // "Gypsy" is now called a shoulder round; show older dances with the new name.
  text = text.replace(/\bgyps(?:y|ie)\s+(right|left)(\s+shoulders?)?/gi, (w, side) => `${side} shoulder round`).replace(/\bgyps(?:y|ie)\b/gi, w => match(w, 'Shoulder round'));
  return text
    .replace(/\b(larks|gents|men|gentlespoons)\b/gi, w => match(w, L)).replace(/\b(robins|ladies|women|ladles)\b/gi, w => match(w, R))
    .replace(/\b(lark|gent|man|gentlespoon)\b/gi, w => match(w, l1)).replace(/\b(robin|lady|woman|ladle)\b/gi, w => match(w, r1));
}
