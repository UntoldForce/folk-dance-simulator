// ---------- Drawing a crowd ----------
// For up to a thousand dancers. One at a time, each takes some thirty instructions to the graphics card, and thirty thousand for every picture is too many for any computer. So a crowd (body/crowd.js)
// goes to the card as tables: what everybody wears, the bodies they have, and the lights on them. Then "this sleeve, for these four hundred" is one instruction.
// Also: nobody's drawn who isn't in the picture, and people further off are drawn from a simpler shape, as are shadows and reflections.
// The shaders are everybody's (SHADERS) with a few lines swapped, so that a crowd looks as its dancers would by themselves. (tests/crowd-browser.js draws the same dancers both ways and compares them.)
const CROWD = { tall: [190, 100, 52], coarse: [0, 0.026, 0.05, 0.085], cloth: [[36], [18], [18, [0, 0.16, 0.38, 0.65, 0.93, 1]], [12, [0, 0.16, 0.55, 1]]] };   // (`tall`: a dancer taller than the first of these, in points on the screen, has their whole shape; than the second, the next one… `coarse`: how close, in metres, two corners of each shape are to be taken as one; `cloth`: how many ways round a skirt, and where across.)
const crowdShaders = () => {
  const swap = (s, list) => { for (const [a, b] of list) { if (!s.includes(a)) throw Error('A crowd can’t be drawn: ‘' + a.slice(0, 40) + '’ isn’t in SHADERS any more'); s = s.split(a).join(b); } return s; };
  // (Every number the shaders were handed for one dancer, they look up instead: `who` is their row in the table of clothes, and in the table of bodies.)
  const tables = `uniform highp sampler2D wearing; uniform highp sampler2D bodies; uniform vec4 size; uniform vec2 fall0; attribute vec2 who; varying vec3 thr; varying float faint; varying float mine; varying float deep; vec2 fall; float dx;
vec4 worn(float n) { return texture2D(wearing, (vec2(n, who.x) + 0.5) / size.xy); } vec4 bone(float n) { return texture2D(bodies, (vec2(n, who.y) + 0.5) / size.zw); }
#ifdef LIGHTS
uniform highp sampler2D lit; uniform vec3 litSize; vec4 shone(float n) { return texture2D(lit, (vec2(float(LIGHTS) + n, who.x) + 0.5) / litSize.xy); }
#endif
void lookUp() { vec4 w = worn(${WEAR.body}.0); dx = w.y; faint = w.z; mine = who.x; fall = fall0; deep = 0.0;
#ifdef LIGHTS
  if (mode.x > 1.5) { float n = litSize.z; vec4 f = shone(n < 1.5 ? 1.0 : 2.0), d = shone(3.0); fall = n < 0.5 || n > 1.5 && n < 2.5 ? f.xy : f.zw; deep = n < 0.5 ? d.x : n < 1.5 ? d.y : n < 2.5 ? d.z : d.w; }
#endif
}
`;
  const body = swap(SHADERS.body[0], [['uniform vec4 B[45];', ''], ['uniform vec3 C[16];', ''], ['uniform vec2 fall;', ''], ['uniform vec2 pat;', 'vec2 pat;'], ['vec3 by(', tables + 'vec3 by('],
    ['int i = int(b * 3.0 + 0.5); return vec3(dot(B[i], v), dot(B[i + 1], v), dot(B[i + 2], v));', 'float i = floor(b * 3.0 + 0.5); return vec3(dot(bone(i), v) + dx * v.w, dot(bone(i + 1.0), v), dot(bone(i + 2.0), v));'],
    ['void main() { wp =', `void main() { lookUp(); pat = worn(${WEAR.pat}.0).xy; wp =`], ['C[int(m.w + 0.5)]', `worn(${WEAR.color}.0 + floor(m.w + 0.5)).rgb`], ['on = m.w < 1.5 ? 1.0 : 0.0;', `on = m.w < 1.5 ? 1.0 : 0.0; thr = worn(${WEAR.thread}.0 + 1.0 - on).rgb;`]]);
  const cloth = swap(SHADERS.cloth[0], [['uniform vec4 B[3];', 'vec4 B[3];'], ['uniform vec3 C;', 'vec3 C;'], ['uniform vec2 fall;', ''], ['uniform vec3 cut;', 'vec3 cut;'], ['uniform vec4 hem;', 'vec4 hem;'], ['uniform vec3 leg[4];', 'vec3 leg[4];'], ['uniform vec2 weave;', 'vec2 weave;'], ['uniform float pat;', 'float pat;'], ['vec3 round1(', tables + 'vec3 round1('],
    ['void main() { vec3 p =', `void main() { lookUp(); B[0] = bone(0.0); B[0].w += dx; B[1] = bone(1.0); B[2] = bone(2.0); C = worn(${WEAR.skirt}.0).rgb; vec4 k = worn(${WEAR.cut}.0); cut = k.xyz; hem = bone(${BODY_ROW.hem}.0); hem.w *= k.w; weave = worn(${WEAR.weave}.0).xy; pat = worn(${WEAR.pat}.0).y; thr = worn(${WEAR.thread + 1}.0).rgb; ${[0, 1, 2, 3].map(n => `leg[${n}] = bone(${BODY_ROW.legs + n}.0).xyz;`).join(' ')} vec3 p =`]]);
  const light = swap(SHADERS.body[1], [['uniform vec3 T[2];', 'varying vec3 thr; varying float faint; varying float mine; varying float deep;'], ['on > 0.5 ? T[0] : T[1]', 'thr'], ['fade.a)', 'faint)'], ['vec4(mode2.y * mix(', 'vec4(deep * mix('],
    ['uniform vec4 L[LIGHTS]; uniform vec4 around;', 'uniform highp sampler2D lit; uniform vec3 litSize; vec4 shone(float n) { return texture2D(lit, (vec2(n, floor(mine + 0.5)) + 0.5) / litSize.xy); }'], ['{ vec3 w = vec3(wp.xy, abs(wp.z)),', '{ vec4 around = shone(float(LIGHTS)); vec3 w = vec3(wp.xy, abs(wp.z)),'], ['vec3 d = L[i].xyz - w;', 'vec4 lamp1 = shone(float(i)); vec3 d = lamp1.xyz - w;'], ['L[i].w', 'lamp1.w']]);
  return { body: [body, light], cloth: [cloth, light] };
};
// The body's parts again with fewer faces: corners within `size` of each other, on the same bone, in the same colour and facing much the same way, are taken as one, and faces with nothing left of them go.
// It uses the same points, so it's only another list of corners. (Heads are kept finer, or they'd show through their hair, and so are small things, which would vanish.)
function plainerBody({ v, i, parts }, size) {
  if (!size) return { i, parts }; const out = [], got = {}, F = POINT;
  for (const n in parts) {
    const [from, count] = parts[n], start = out.length, at = new Map(), first = new Map(), small = /glasses|shades|beads|bowtie/.test(n);
    const of = k => { let b = first.get(k); if (b != null) return b; const a = k * F, near = size * (small ? 0.35 : v[a + 6] === BONE.head ? 0.5 : 1), r = x => Math.round(v[a + x] / near), nx = v[a + 3], ny = v[a + 4], nz = v[a + 5], x = Math.abs(nx), y = Math.abs(ny), z = Math.abs(nz), face = x > y && x > z ? (nx > 0 ? 0 : 1) : y > z ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5, key = [r(0), r(1), r(2), v[a + 6], v[a + 9], face].join(); b = at.get(key); if (b == null) at.set(key, b = k); first.set(k, b); return b; };
    for (let k = from; k < from + count; k += 3) { const a = of(i[k]), b = of(i[k + 1]), d = of(i[k + 2]); if (a !== b && b !== d && a !== d) out.push(a, b, d); } got[n] = [start, out.length - start];
  }
  return { i: new Uint16Array(out), parts: got };
}

// One for each picture. `able(gl)`: whether this device can (nearly all can; if not, everybody's drawn one at a time).
class CrowdKit {
  static able(gl) { if (gl.isContextLost()) return false; return gl.takesCrowds ??= !!(gl.getExtension('ANGLE_instanced_arrays') && gl.getExtension('OES_texture_float') && gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) >= 3 && gl.getParameter(gl.MAX_VARYING_VECTORS) >= 8 && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0); }   // (asked once: some of these wait for the card to answer)
  constructor(gl, compile, points) {
    Object.assign(this, { gl, compile, points, many: gl.getExtension('ANGLE_instanced_arrays'), programs: {}, tables: {}, list: gl.createBuffer() }); const mesh = bodyMesh(), buf = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
    this.shapes = CROWD.coarse.map(size => { const q = plainerBody(mesh, size); return { i: buf(gl.ELEMENT_ARRAY_BUFFER, q.i), parts: q.parts }; }); this.cloths = CROWD.cloth.map(n => { const q = clothMesh(...n); return { v: buf(gl.ARRAY_BUFFER, q.v), i: buf(gl.ELEMENT_ARRAY_BUFFER, q.i), n: q.i.length }; });
  }
  // (`lights`: how many each dancer is lit by; 0 for Standard, and -1 for VERY low.)
  shaders(lights) { this.kind = lights; return this.programs[lights] || (this.programs[lights] = (s => { const more = lights > 0 ? `#define LIGHTS ${lights}\n` : '', as = q => (lights < 0 ? LOWEST.of(q) : q); return { body: this.compile(as(s.body), more), cloth: this.compile(as(s.cloth), more) }; })(crowdShaders())); }
  // A table for the card: four numbers to a place.
  table(name, unit, w, h, data) {
    const { gl } = this, T = this.tables[name] || (this.tables[name] = { tex: gl.createTexture() }); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, T.tex); if (data === T.data && !data.fresh) { gl.activeTexture(gl.TEXTURE0); return unit; }
    if (T.w !== w || T.h !== h) { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.FLOAT, data); T.w = w; T.h = h; }
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data); T.data = data; data.fresh = false; gl.activeTexture(gl.TEXTURE0); return unit;
  }
  // A picture's worth: who's in it, how far off, and the lights on them. (`crowd`: as dressedCrowd gives it; VP, A: the camera; tall: how many points tall the picture is; `light`: for High and Best, { n, up(cast) }.)
  begin(crowd, { VP, A, tall, light }) {
    const { people } = crowd, N = people.length, tier = new Int8Array(N), R = 2.6, a = 1 / (A.tan * A.asp), b = 1 / A.tan, side = R * Math.hypot(1, a), up = R * Math.hypot(1, b); this.crowd = crowd; this.tier = tier; this.seen = 0;
    const X = this.X = this.X && this.X.length === N ? this.X : new Float32Array(N), Y = this.Y = this.Y && this.Y.length === N ? this.Y : new Float32Array(N), bodies = people.crowd.now;
    for (let i = 0; i < N; i++) { const f = people[i], q = bodies[f.b], x = X[i] = q.x + f.dx, y = Y[i] = q.y, w = VP[3] * x + VP[7] * y + VP[15], h = VP[0] * x + VP[4] * y + VP[12], v = VP[1] * x + VP[5] * y + VP[13]; if (w < -R || Math.abs(h) > w + side || Math.abs(v) > w + up) { tier[i] = -1; continue; }
      const size = tall * 0.85 / (A.tan * Math.max(0.5, w)); const k = CROWD.tall.findIndex(v => size > v); tier[i] = k < 0 ? CROWD.tall.length : k; this.seen++; }
    // Everybody who wears each part, the nearest first: [part, [where they start in the list, how many], for each distance].
    let total = crowd.skirts.length; for (const n in crowd.parts) total += crowd.parts[n].length; const list = this.sheet = this.sheet && this.sheet.length >= total * 2 ? this.sheet : new Float32Array(total * 2); let at = 0;
    const sorted = (ids, row) => CROWD.coarse.map((_, k) => k).map(k => { const from = at; for (const i of ids) if (tier[i] === k) { list[at * 2] = i; list[at * 2 + 1] = row ? crowd.hung.get(people[i].b) : people[i].b; at++; } return [from, at - from]; });
    this.parts = Object.entries(crowd.parts).map(([n, ids]) => [n, sorted(ids, n === 'sporran')]); this.skirts = sorted(crowd.skirts);
    const { gl } = this; gl.bindBuffer(gl.ARRAY_BUFFER, this.list); gl.bufferData(gl.ARRAY_BUFFER, list.subarray(0, at * 2), gl.DYNAMIC_DRAW); crowd.bodies.fresh = true; this.lights = light ? light.n : 0; if (light) this.lightsOn(light, N);
  }
  // The lights on each of them. (Worked out again only for whoever has moved a hand's width since: the light in a room changes slowly from place to place.)
  lightsOn({ n, up, key }, N) {
    const w = n + 4, { X, Y, tier } = this; let L = this.lit; if (!L || L.key !== key || L.n !== n || L.N !== N) L = this.lit = { key, n, N, x: new Float32Array(N).fill(1e9), y: new Float32Array(N), data: new Float32Array(w * N * 4) };
    const todo = []; for (let i = 0; i < N; i++) if (tier[i] >= 0 && Math.abs(X[i] - L.x[i]) + Math.abs(Y[i] - L.y[i]) > 0.1) { L.x[i] = X[i]; L.y[i] = Y[i]; todo.push({ i, M: { 3: X[i], 7: Y[i] } }); } if (!todo.length) return; up(todo); L.data.fresh = true;
    for (const { i, lit } of todo) { const at = i * w * 4; L.data.set(lit.L, at); L.data.set(lit.around, at + n * 4); L.data.set(lit.falls.flat(), at + n * 4 + 4); L.data.set(lit.dark, at + n * 4 + 12); }
  }
  // Everybody, in one of the passes: their shadows, their reflections, or themselves. `use` readies a shader and its points, `set` gives it what's the same for everybody (both are the renderer's).
  draw({ use, set, fall, plainer, ground, t, n = 0 }) {
    const { gl, many, crowd, lights } = this, P = this.shaders(this.kind), N = crowd.people.length, tables = p => { gl.uniform1i(p.u.wearing, this.table('wear', 6, WEAR.n, N, crowd.wear)); gl.uniform1i(p.u.bodies, this.table('bodies', 7, BODY_ROW.n, crowd.rows, crowd.bodies)); gl.uniform4f(p.u.size, WEAR.n, N, BODY_ROW.n, crowd.rows); gl.uniform2fv(p.u.fall0, fall); gl.uniform4f(p.u.fade, ...ground, 0); if (lights) { gl.uniform1i(p.u.lit, this.table('lit', 5, lights + 4, N, this.lit.data)); gl.uniform3f(p.u.litSize, lights + 4, N, n); } many.vertexAttribDivisorANGLE(p.a.who, 1); };
    const some = (p, [from, count], corners) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.list); gl.vertexAttribPointer(p.a.who, 2, gl.FLOAT, false, 8, from * 8); many.drawElementsInstancedANGLE(gl.TRIANGLES, corners[1], gl.UNSIGNED_SHORT, corners[0] * 2, count); }, done = p => { many.vertexAttribDivisorANGLE(p.a.who, 0); for (const k in p.a) gl.disableVertexAttribArray(p.a[k]); };
    use(P.body, this.points, this.shapes[0].i, POINT * 4, [['p', 3, 0], ['n', 3, 12], ['m', 4, 24], ['q', 3, 40], ['s', 1, 52]]); set(P.body); tables(P.body);
    const last = CROWD.coarse.length - 1; for (let k = 0; k <= last; k++) { const shape = this.shapes[Math.min(last, k + plainer)]; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.i); for (const [name, by] of this.parts) if (by[k][1] && shape.parts[name][1]) some(P.body, by[k], shape.parts[name]); } done(P.body);
    for (let k = 0; k <= last; k++) { if (!this.skirts[k][1]) continue; const q = this.cloths[Math.min(last, k + plainer)]; use(P.cloth, q.v, q.i, 16, [['g', 4, 0]]); set(P.cloth); tables(P.cloth); gl.uniform1f(P.cloth.u.t, t % 100); some(P.cloth, this.skirts[k], [0, q.n]); done(P.cloth); }
  }
}
