// ----- Drawing it -----
const SHADERS = {
  body: [`attribute vec3 p; attribute vec3 n; attribute vec4 m; attribute vec3 q; attribute float s;
uniform vec4 B[45]; uniform mat4 VP; uniform vec3 C[16]; uniform vec2 mode; uniform vec2 fall; uniform vec2 pat; varying vec4 pt; varying float pk; varying float on; varying vec3 col; varying vec3 nn; varying vec3 wp;
vec3 by(float b, vec4 v) { int i = int(b * 3.0 + 0.5); return vec3(dot(B[i], v), dot(B[i + 1], v), dot(B[i + 2], v)); }
void main() { wp = by(m.x, vec4(p, 1.0)); nn = by(m.x, vec4(n, 0.0)); if (m.z > 0.001) { wp = mix(wp, by(m.y, vec4(q, 1.0)), m.z); nn = mix(nn, by(m.y, vec4(n, 0.0)), m.z); } col = C[int(m.w + 0.5)] * s;
  on = m.w < 1.5 ? 1.0 : 0.0; pk = m.w > 0.5 && m.w < 1.5 ? pat.x : m.w > 1.5 && m.w < 2.5 ? pat.y : 0.0; pt = vec4(p, m.x < 1.5 ? 8.0 : m.x < 4.5 || m.x > 7.5 && m.x < 9.5 ? 3.0 : 4.0);
  if (mode.x > 0.5) wp = vec3(wp.xy - fall * wp.z, mode.x > 1.5 ? wp.z : 0.004); wp.z *= mode.y; nn.z *= mode.y; gl_Position = VP * vec4(wp, 1.0); }`,
  // The light: a warm lamp up to one side, cool light from everywhere else, a little from where you're looking, and a bright edge.
  // Patterns are woven in here: `pt` is where on the cloth (across, down, how far down the skirt) with 0, or, with a number of repeats, a place to go
  // round from. A line is never drawn thinner than the screen can show, and far away the pattern melts into one colour.
  `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 col; varying vec3 nn; varying vec3 wp; varying vec4 pt; varying float pk; varying float on; uniform vec4 fade; uniform vec3 eye; uniform vec2 mode2; uniform vec3 T[2]; uniform float px; uniform vec3 from; uniform vec3 glow; uniform vec3 shade;
#ifdef LIGHTS
uniform vec4 L[LIGHTS]; uniform vec4 around; uniform vec3 warm; uniform vec3 cool;
#endif
float line(float x, float at, float w, float s) { float d = abs(fract(x - at + 0.5) - 0.5); return clamp((w - d) / s + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / s + 0.15); }
vec3 thread;
vec3 sett(vec3 c, float x, float s) { c = mix(c, col * 0.4, line(x, 0.25, 0.16, s)); c = mix(c, vec3(0.93, 0.91, 0.85), 0.75 * line(x, 0.25, 0.016, s)); c = mix(c, col * 0.55, line(x, 0.68, 0.035, s)); c = mix(c, col * 0.55, line(x, 0.82, 0.035, s)); return mix(c, thread, 0.85 * line(x, 0.75, 0.018, s)); }
vec3 woven() { if (pk < 0.5) return col; thread = on > 0.5 ? T[0] : T[1]; vec2 q = pt.w > 0.5 ? vec2(atan(pt.y, pt.x) / 6.28318 * pt.w, pt.z * 10.0) : pt.xy; float s = max(0.004, length(eye - wp) * px * 14.0), far = smoothstep(0.35, 0.9, s); vec3 pale = mix(col, vec3(0.97, 0.95, 0.9), 0.82), c = col;
  if (pk < 1.5) { c = mix(sett(col, q.x, s), sett(col, q.y, s), 0.5); return mix(c, col * 0.78, far); }
  if (pk < 2.5) { c = mix(col, pale, line((pt.w > 0.5 && pt.w < 3.5 || pt.w > 7.5 ? q.y : q.x) * 2.0, 0.5, 0.17, s * 2.0)); return mix(c, mix(col, pale, 0.3), far); }
  if (pk < 4.5) { float k = pk < 3.5 ? 2.0 : 1.0; q *= k; float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 d = fract(q) - 0.5; float r = length(d), e = s * k, odd = mod(floor(q.x) + row, 2.0);
    if (pk < 3.5) return mix(mix(col, pale, clamp((0.2 - r) / e + 0.5, 0.0, 1.0)), mix(col, pale, 0.12), far);
    float a = atan(d.y, d.x) + row; c = mix(c, odd > 0.5 ? pale : mix(thread, vec3(1.0), 0.15), clamp((0.24 + 0.085 * cos(5.0 * a) - r) / e + 0.5, 0.0, 1.0)); c = mix(c, vec3(0.95, 0.75, 0.3), clamp((0.09 - r) / e + 0.5, 0.0, 1.0)); return mix(c, mix(col, mix(thread, pale, 0.5), 0.2), far); }
  if (pt.w < 0.5 && (abs(pt.z - 0.74) < 0.022 || abs(pt.z - 0.86) < 0.04)) return thread; return c; }
void main() { if (mode2.x > 0.5) { gl_FragColor = mode2.x > 1.5 ? vec4(mode2.y * mix(1.0, 0.3, clamp(wp.z / 1.9, 0.0, 1.0))) : vec4(0.0, 0.0, 0.0, mode2.y); return; }
  vec3 n = normalize(nn), v = normalize(eye - wp); if (dot(n, v) < 0.0) n = -n;
  float lamp = max(0.5 + 0.5 * dot(n, normalize(vec3(0.62, -0.38, 0.72))), 0.0), sky = 0.5 + 0.5 * n.z, face = max(dot(n, v), 0.0), rim = pow(1.0 - face, 3.0) * (0.35 + 0.65 * sky);
  vec3 cloth = woven(); vec3 c = cloth * (vec3(0.27, 0.29, 0.38) + vec3(0.12, 0.13, 0.17) * sky + vec3(0.78, 0.7, 0.58) * lamp * lamp + 0.16 * face) + vec3(0.13, 0.13, 0.15) * rim; c *= 0.94; c *= shade; c += glow * pow(1.0 - face, 1.5) * max(0.25 + dot(n, from), 0.0) * (0.35 + c);
  // (High and Best: the lights round this dancer, L, each with its place and how bright it is here; around is the light from all the others, and how much of all this there is.)
#ifdef LIGHTS
  { vec3 w = vec3(wp.xy, abs(wp.z)), m = vec3(n.xy, wp.z < 0.0 ? -n.z : n.z), e = vec3(v.xy, wp.z < 0.0 ? -v.z : v.z), sum = cool * (0.72 + 0.28 * m.z + 0.35 * face) + warm * around.x * (0.6 + 0.4 * m.z), hot = vec3(0.0);
    for (int i = 0; i < LIGHTS; i++) { vec3 d = L[i].xyz - w; float q = length(d); d /= q; float k = L[i].w * around.y / (1.0 + 0.16 * q * q), a = dot(m, d); sum += warm * k * max(0.18 + 0.82 * a, 0.0); hot += warm * k * (0.10 * pow(max(dot(m, normalize(d + e)), 0.0), 22.0) + 0.3 * pow(1.0 - face, 3.0) * max(a, 0.0)); }
    vec3 lit = cloth * sum + hot; lit = lit / (1.0 + 0.22 * max(lit.r, max(lit.g, lit.b))) * 1.12; c = mix(c, lit, around.w); }
#endif
  gl_FragColor = vec4(mix(c, fade.rgb, fade.a), wp.z < 0.0 ? clamp(-wp.z * 0.25, 0.0, 1.0) : 1.0); }`],
  // A skirt: cloth from the waist (g.y = 0) to the hem (1), all the way round (g.x). It hangs from the hips at a slant, leans out as it
  // flies, is drawn after the hem, and always goes round the legs inside it. Its shading is worked out from its shape as it is now.
  cloth: [`attribute vec4 g; uniform vec4 B[3]; uniform mat4 VP; uniform vec3 C; uniform vec2 mode; uniform vec2 fall; uniform vec3 cut; uniform vec4 hem; uniform vec3 leg[4]; uniform float t; uniform vec2 weave; uniform float pat; varying vec4 pt; varying float pk; varying float on; varying vec3 col; varying vec3 nn; varying vec3 wp;
vec3 round1(vec3 p, vec2 d, vec3 J, vec3 K, vec3 A, float u) {
  float a = clamp((J.z - p.z) / max(0.06, J.z - K.z), 0.0, 1.0), b = clamp((K.z - p.z) / max(0.06, K.z - A.z), 0.0, 1.0);
  float need = max(dot(mix(mix(J.xy, K.xy, a), A.xy, b), d) + 0.112 - 0.045 * b, p.z < K.z ? dot(K.xy, d) + 0.085 - 0.3 * (K.z - p.z) : -1.0), w = need - dot(p.xy, d);
  p.xy += d * 0.5 * (w + sqrt(w * w + 0.0008)) * smoothstep(0.0, 0.06, u); return p; }
vec3 at(float a, float v) {
  vec2 d = vec2(cos(a), sin(a)); if (v < 0.16) { float k = v / 0.16; return vec3(mix(vec2(0.107, 0.145), vec2(0.13, 0.17), sin(k * 1.571)) * d, mix(0.115, -0.045, k)); }
  float u = (v - 0.16) / 0.84, s = u * cut.x, a1 = a + hem.z * u, f = cut.z > 0.5 ? cos(a * 18.0) * smoothstep(-0.55, 0.0, -cos(a)) * 0.9 : cos(a * 9.0), th = cut.y + hem.w * (0.35 + 0.5 * u); d = vec2(cos(a1), sin(a1));
  vec3 p = vec3((vec2(0.13, 0.17) + s * sin(th) * (1.0 + 0.13 * u * f)) * d, -0.045 - s * cos(th));
  p.z += hem.w * u * u * (0.045 * sin(a * 3.0 + t) + 0.02 * f); p.xy += hem.xy * pow(u, 1.3); d = normalize(p.xy);
  p = round1(p, d, vec3(0.0, 0.085, 0.0), leg[0], leg[1], u); return round1(p, d, vec3(0.0, -0.085, 0.0), leg[2], leg[3], u); }
void main() { vec3 p = at(g.x, g.y), n = cross(at(g.z, g.w + 0.03) - at(g.z, g.w - 0.03), at(g.z + 0.08, g.w) - at(g.z - 0.08, g.w)); vec4 h = vec4(p, 1.0);
  wp = vec3(dot(B[0], h), dot(B[1], h), max(dot(B[2], h), 0.02)); nn = normalize(vec3(dot(B[0].xyz, n), dot(B[1].xyz, n), dot(B[2].xyz, n))); col = C * (g.w > 0.93 ? 0.8 : g.w < 0.07 ? 0.86 : 1.0 + (cut.z > 0.5 ? 0.09 : 0.06) * g.w * (cut.z > 0.5 ? cos(g.z * 18.0 + 1.6) * step(cos(g.z), 0.2) * 2.0 : cos(g.z * 9.0)));
  on = 0.0; pk = pat > 1.5 && pat < 4.5 && g.w < 0.16 ? 0.0 : pat; pt = vec4(g.x / 6.28318 * weave.x, g.y * weave.y, g.y, 0.0);
  if (mode.x > 0.5) wp = vec3(wp.xy - fall * wp.z, mode.x > 1.5 ? wp.z : 0.004); wp.z *= mode.y; nn.z *= mode.y; gl_Position = VP * vec4(wp, 1.0); }`, null],
  // The hall's floor: boards, a little different from one another, fading into the page's floor colour at the edges.
  floor: [`attribute vec2 p; uniform mat4 VP; uniform vec4 box; varying vec2 q; varying float away; void main() { q = mix(box.xy, box.zw, p); gl_Position = VP * vec4(q, 0.0, 1.0); away = gl_Position.w; }`,
  `precision mediump float; varying vec2 q; varying float away; uniform vec3 wood; uniform vec3 back; uniform vec4 set; uniform float gloss; uniform vec2 plank; uniform float across;
float r(vec2 v) { return fract(sin(dot(v, vec2(12.99, 78.23))) * 437.58); }
void main() { vec2 e = min(q - set.xy, set.zw - q), l = set.zw - set.xy; bool up = across > 1.5 ? min(e.x, e.y) + 5.0 > across ? l.y > l.x : e.x < e.y : across < 0.5;   // (the walls are 3 m outside the set)
  vec2 b = up ? q : q.yx;
  // (across < 0: the boards go round in eight-sided rings. b: how far out a board is, and how far along it; each side has boards of its own.)
  if (across < -0.5) { vec2 c = q - 0.5 * (set.xy + set.zw), a = abs(c); float s = (a.x + a.y) * 0.70711, n = step(0.0, c.x) + 2.0 * step(0.0, c.y); b = s > max(a.x, a.y) ? vec2(s, (a.x - a.y) * 0.70711 + 3.7 * n + 1.1) : a.x > a.y ? vec2(a.x, c.y + 5.3 * step(0.0, c.x)) : vec2(a.y, c.x + 5.3 * step(0.0, c.y) + 2.9); }
  float w = plank.x, i = floor(b.x / w), y = b.y / 2.2 + r(vec2(i, 3.0)) * 7.0, j = floor(y); float tone = 0.9 + 0.2 * r(vec2(i, j)) + 0.03 * sin(b.y * 9.0 + 40.0 * r(vec2(i, j)) + sin(b.x * 60.0) * 1.5);
  float gx = smoothstep(0.0, min(0.05, 0.012 / w), abs(fract(b.x / w) - 0.5) * -1.0 + 0.5), gy = smoothstep(0.0, 0.004, min(fract(y), 1.0 - fract(y)));
  float near = 1.0 - 0.85 * smoothstep(7.0, 20.0, away); vec3 c = wood * mix(0.96, tone * (0.8 + 0.2 * gx * gy), near);   // (far-off boards are evened out, or they'd shimmer)
  vec2 d = max(max(set.xy - q, q - set.zw), 0.0); float f = 1.0 - smoothstep(0.2, 3.2, length(d)); gl_FragColor = vec4(mix(mix(back, back * c, plank.y), c, f), mix(1.0, gloss, max(f, plank.y))); }`],
  // A hall's walls and ceiling, already lit; `at` moves and turns a piece of it (a fan), `up` is -1 for its reflection in the floor.
  room: [`attribute vec3 p; attribute vec3 c; uniform mat4 VP; uniform vec4 at; uniform float up; varying vec3 k; void main() { k = c; float s = sin(at.w), d = cos(at.w); gl_Position = VP * vec4(p.x * d - p.y * s + at.x, p.x * s + p.y * d + at.y, (p.z + at.z) * up, 1.0); }`, `precision mediump float; varying vec3 k; void main() { gl_FragColor = vec4(k, 1.0); }`],
  // Small lights with a glow round them, added to what's behind: e is how wide in metres, what it is (0 a bulb, 1 a star, 2 a firefly), and a number of its own.
  spark: [`attribute vec3 p; attribute vec3 c; attribute vec3 e; uniform mat4 VP; uniform vec4 at; uniform float up; uniform float now; uniform float px; uniform float dim; varying vec3 k; varying float star;
void main() { vec3 q = p; float b = 1.0 + 0.07 * sin(now * (2.0 + 3.0 * e.z) + e.z * 50.0), s = sin(at.w), d = cos(at.w); star = e.y > 0.5 && e.y < 1.5 ? 1.0 : 0.0;
  if (e.y > 1.5) { q += vec3(0.45 * sin(now * 0.31 + e.z * 60.0), 0.45 * cos(now * 0.23 + e.z * 90.0), 0.18 * sin(now * 0.4 + e.z * 30.0)); b = 0.08 + pow(0.5 + 0.5 * sin(now * (0.8 + 0.6 * e.z) + e.z * 40.0), 4.0); }
  gl_Position = VP * vec4(q.x * d - q.y * s + at.x, q.x * s + q.y * d + at.y, (q.z + at.z) * up, 1.0); float w = star > 0.5 ? e.x : 2.0 * e.x / (max(0.1, gl_Position.w) * px); if (dim < 0.9) b *= smoothstep(2.0, 8.0, gl_Position.w); gl_PointSize = clamp(w, 1.5, 140.0); k = c * b * dim * min(1.0, w / 1.5); }`,
  `precision mediump float; varying vec3 k; varying float star; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = 1.0 - d, core = star > 0.5 ? a : smoothstep(0.24, 0.12, d); gl_FragColor = vec4(mix(k * a * a * a * 0.8, k + vec3(0.12, 0.16, 0.2) * core, core), 1.0); }`],
  flat: [`attribute vec3 p; attribute vec4 c; uniform mat4 VP; varying vec4 k; void main() { k = c; gl_Position = VP * vec4(p, 1.0); }`, `precision mediump float; varying vec4 k; void main() { gl_FragColor = k; }`],
};
SHADERS.cloth[1] = SHADERS.body[1];
// The cloth's own points: how far round and how far down; and the same for the middle of the face it's in, which is where the face's light is worked out.
function clothMesh(round = 36, down = [0, 0.045, 0.16, 0.3, 0.46, 0.62, 0.78, 0.93, 1]) {
  const v = [], i = []; for (let r = 0; r + 1 < down.length; r++) for (let k = 0; k < round; k++) { const a = [k, k + 1].map(x => x / round * 2 * Math.PI), m = [(a[0] + a[1]) / 2, (down[r] + down[r + 1]) / 2], at = v.length / 4; for (const [x, y] of [[a[0], down[r]], [a[1], down[r]], [a[1], down[r + 1]], [a[0], down[r + 1]]]) v.push(x, y, ...m); i.push(at, at + 1, at + 2, at, at + 2, at + 3); }
  return { v: new Float32Array(v), i: new Uint16Array(i) }; }
