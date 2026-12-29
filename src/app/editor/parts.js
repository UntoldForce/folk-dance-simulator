// ---------- Dance editor: four part rows, a pool of moves, and figure settings ----------
// What's being worked on: `sel`, the move of the dance that's open ({ part, index }); `adding`, a new move being set up ({ def, m, beats }); `held`, the
// new move that's put aside while one of the dance's own is open; `addTo`, the part new moves go in; `preview`, the little dance on the move's card;
// `added`, what it says when a move has just gone in; `shownAt`, when the card last opened.
const editor = { sel: null, adding: null, held: null, addTo: null, preview: null, added: null, shownAt: 0 };
const PART_NAMES = ['A1', 'A2', 'B1', 'B2'], PART_NAMES_2 = [...PART_NAMES, 'C1', 'C2', 'D1', 'D2', ...PART_NAMES.map(n => '2' + n)];   // (written out for two times through the tune: 2A1 to 2B2)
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
// The move categories, by what a move does to the dancers' positions. Each has a color and an icon.
const CATEGORIES = [
  { id: 1, name: 'Turn with one person', icon: '<path d="M12.6 5.2A5.2 5.2 0 1 0 13.2 9.4"/><path d="M13.4 2.6l-.5 3-3-.4"/>' },
  { id: 2, name: 'Trade places', icon: '<path d="M2.5 5.5h10M10 3l2.5 2.5L10 8"/><path d="M13.5 10.5h-10M6 8l-2.5 2.5L6 13"/>' },
  { id: 3, name: 'Go out and come back', icon: '<path d="M3 5.5h7.5a2.75 2.75 0 0 1 0 5.5H5"/><path d="M7.2 8.6L4.8 11l2.4 2.4"/>' },
  { id: 4, name: 'Hands-four rotations', icon: '<circle cx="8" cy="8" r="5" stroke-dasharray="2.6 2.6"/><circle cx="8" cy="3" r="1.4" fill="currentColor"/><circle cx="13" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="13" r="1.4" fill="currentColor"/><circle cx="3" cy="8" r="1.4" fill="currentColor"/>' },
  { id: 5, name: 'Couple turns', icon: '<circle cx="5.5" cy="11.5" r="1.6" fill="currentColor"/><circle cx="10.5" cy="11.5" r="1.6" fill="currentColor"/><path d="M3.2 8a4.8 4.8 0 0 1 9.6 0"/><path d="M12.8 8l1.5-2.1M12.8 8l-2.2-.8"/>' },
  { id: 6, name: 'Two-couple exchanges', icon: '<path d="M4 4l8 8M12 4l-8 8"/><circle cx="3" cy="3" r="1.4" fill="currentColor"/><circle cx="13" cy="3" r="1.4" fill="currentColor"/><circle cx="3" cy="13" r="1.4" fill="currentColor"/><circle cx="13" cy="13" r="1.4" fill="currentColor"/>' },
  { id: 7, name: 'Weaves', icon: '<path d="M8 8C6 5 2.5 5 2.5 8S6 11 8 8s5.5-3 5.5 0S10 11 8 8z"/>' },
  { id: 8, name: 'Travel and progress', icon: '<path d="M3 4l4 4-4 4M8.5 4l4 4-4 4"/>' },
  { id: 9, name: 'Waves', icon: '<path d="M1.5 8c1.6-3.2 3.2-3.2 4.3 0s2.7 3.2 4.3 0 2.7-3.2 4.4 0"/>' },
  { id: 10, name: 'My moves', icon: '<path d="M2.5 12.5C5 3 9 14 13 4.5"/><circle cx="2.5" cy="12.5" r="1.6" fill="currentColor"/><circle cx="7.600" cy="8.600" r="1.6" fill="currentColor"/><circle cx="13" cy="4.500" r="1.6" fill="currentColor"/>' },
];
// (Each family's sign is that of its best-known move.)
const CAT_MOVE = { 1: 'Allemande', 2: 'Pass through', 3: 'Long lines', 4: 'Circle', 5: 'Courtesy turn', 6: 'Robins chain', 7: 'Hey for four', 8: 'Down the hall', 9: 'Form a wave of four' };
const icon = cat => `<svg class="cicon" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${(CATEGORIES.find(c => c.id === cat) || { icon: '<circle cx="8" cy="8" r="2"/>' }).icon}</svg>`;

