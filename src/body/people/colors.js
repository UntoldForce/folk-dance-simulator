// ----- Colours, and the light on them -----
const METALS = { gold: '#d9a83c', silver: '#c9ced6', rose: '#d99a80', black: '#26262c' };
// The colours of a look: what's what in FMAT. `role` is the colour of the role they're dancing; `plain` puts them in it from top to toe.
const PATTERN_AT = Object.fromEntries(Folk.L.pattern.map((p, i) => [p[0], i]));
function folkColors(q, role, plain) {
  const hex = c => rgb(c).map(v => v / 255), C = new Float32Array(96), K = new Float32Array(128), put = (n, c, pat = 'plain', thread = '#ffffff') => { const i = FMAT[n]; C.set(hex(c), i * 3); K.set(hex(thread), i * 4); K[i * 4 + 3] = PATTERN_AT[pat] || 0; }, light = plain && shadeOf(role, 1.45), low = plain && shadeOf(role, 0.8), or = (c, k = light) => (plain ? k : c), dress = q.onepiece;
  const hair = q.hairC, top = plain ? role : q.topC || role, bottom = dress ? top : or(q.bottomC, low), topT = plain ? light : q.topPC, botT = dress ? topT : plain ? light : q.bottomPC;
  put('skin', q.skin); put('top', top, q.topP === 'ribbons' ? 'plain' : q.topP, topT); put('bottom', bottom, dress ? (q.topP === 'plain' ? q.bottomP : q.topP) : q.bottomP, dress && q.topP === 'plain' ? (plain ? light : q.bottomPC) : botT); put('over', or(q.overC), q.overP === 'ribbons' ? 'plain' : q.overP, plain ? role : q.overPC); put('shoe', q.shoeC); put('sole', q.soleC); put('hair', hair); put('hair2', q.hairC2); put('beard', q.beardC || Folk.mixed(hair, '#1c120d', 0.12)); put('ink', '#1c1719'); put('white', '#f4f1ea'); for (const m in METALS) put(m, METALS[m]); put('gem', q.gem);
  put('hat', or(q.headC)); put('hat2', or(q.headC2, role)); put('glass', q.glassC); put('lens', q.lens === 'tint' ? Folk.mixed(q.lensC, '#ffffff', 0.25) : Folk.mixed(q.lensC, '#0c0c12', 0.72)); put('round', or(q.roundC)); put('round2', '#f4f1ea'); put('sock', or(q.sockC)); put('sock2', or(q.sockC2, role)); put('belt', or(q.beltC)); put('wrist', or(q.wristC)); put('back', or(q.backC)); put('back2', q.backC2); put('aid', '#8d96a3'); put('glove', q.gloveC); put('mask', q.maskC); put('under', plain ? light : q.topPC);
  return { C, K, pat: K[FMAT.bottom * 4 + 3], thread: K.slice(FMAT.bottom * 4, FMAT.bottom * 4 + 3), topPat: K[FMAT.top * 4 + 3], topThread: K.slice(FMAT.top * 4, FMAT.top * 4 + 3) };
}

