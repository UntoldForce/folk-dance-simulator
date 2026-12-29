// ---------- The page's colours ----------
// Read from the theme's (page/styles/themes.css), so whatever draws can be handed them: `tokens.lark`, `tokens.ink`…
let tokens = {};
function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  for (const k of ['floor', 'ink', 'muted', 'rule', 'accent', 'lark', 'robin', 'panel', 'warn', 'bad']) tokens[k] = cs.getPropertyValue('--' + k).trim();
  for (const k of ['lark', 'robin']) { const a = rgb(tokens[k]), b = rgb(tokens.ink); tokens[k + 'Shoe'] = `rgb(${a.map((v, i) => Math.round(v * 0.5 + b[i] * 0.5)).join(',')})`; }   // (their shoes: the role's colour, nearer the ink's)
}
