// ---------- How fine the 3D picture is (December 2026, Ryan): "higher-end computers showing more sophisticated shaders and light sources" ----------
// Four levels (☰ Menu › Dance floor › Graphics). Simple and Standard draw as the page always has. High and Best also draw, in a hall or on the plain floor:
//   what the floor reflects, on its own first, so that it can be softened: sharp where a foot touches the floor, softer the higher a thing is, and stronger the lower you look;
//   light from where the lamps and bulbs really are: on the floor, on the beams (after dark) and on each dancer, who turns through it;
//   soft shadows: one underneath, and one away from each of the nearest lights; and a glow round whatever is very bright.
// `lights`: how many lights each dancer is lit by; `shadows`: how many cast a shadow; `mirror`: how fine the reflection is, against the picture; `map`: how fine the shadows are.
// Automatic (GFX.auto) begins from what the device is, times a few whole pictures, and goes up or down. docs/DESIGN.md, "How fine the picture is".
const GFX = {
  levels: [{ id: 'simple', name: 'Simple', dpr: 1 }, { id: 'standard', name: 'Standard', dpr: 2 }, { id: 'high', name: 'High', dpr: 2, fine: true, lights: 4, shadows: 2, mirror: 0.5, map: 1024, glow: 1 }, { id: 'best', name: 'Best', dpr: 2, least: 1.5, fine: true, lights: 8, shadows: 3, mirror: 0.75, map: 2048, glow: 2 }],
  chosen: () => GFX.levels.findIndex(l => l.id === $('gfx').value),   // (-1: automatic)
  shine: () => ({ matte: 0, polished: 2 }[$('shine').value] ?? 1),
  KEY: 'contra.gfxAuto', FAST: 5, SLOW: 12,   // (thousandths of a second for one picture: quicker than FAST, try the next level; slower than SLOW, go back)
  // What to begin with here: { at: the level, top: the highest to try, still: nothing to gain by trying }. Drawing without a graphics card stays at Standard, and may drop to Simple.
  begin(gl) {
    const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name), touch = matchMedia('(pointer: coarse)').matches, was = +recall(GFX.KEY);
    return soft ? { at: 1, top: 1, still: true, name } : { at: was >= 1 && was <= 3 ? Math.min(was, touch ? 2 : 3) : (navigator.hardwareConcurrency || 4) <= 2 ? 1 : 2, top: touch ? 2 : 3, name }; },
};
// The bulbs and lamps of a hall as a few dozen lights, in the room's own measure: small bulbs close together count as one. Each is [x, y, z, how far it reaches, how bright].
function lightsOf(room, cell) {
  if (!room.h.air || !room.sparks) return room.lamps; const at = new Map(), v = room.sparks.v;
  for (let i = 0; i < v.length; i += 9) { if (v[i + 7] > 0.5) continue; const key = [0, 1, 2].map(j => Math.floor(v[i + j] / cell)).join(), e = at.get(key) || at.set(key, [0, 0, 0, 0]).get(key); e[0] += v[i]; e[1] += v[i + 1]; e[2] += v[i + 2]; e[3]++; }
  return [...at.values()].map(([x, y, z, n]) => [x / n, y / n, z / n, 1.5, n * 0.1]); }
const lightAt = ([X, Y, Z, r, b], x, y, z) => { const q = (X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2, far = 30 * r * r; return q > far ? 0 : b / (1 + q / (r * r)) * (1 - q / far) ** 2; };
// Two pictures of that light, made once for each room: on the floor (1 part in 4 is its usual brightness), and all through the room in layers, side by side.
const ROOM_LIGHT = { nx: 40, ny: 56, nz: 8, out: 3 };
function roomLight(room) {
  if (room.light2) return room.light2; const { W, L } = room, few = lightsOf(room, 2.6), all = lightsOf(room, 0.9), fx = 48, fy = 72, F = new Float32Array(fx * fy); let sum = 0;
  for (let j = 0; j < fy; j++) for (let i = 0; i < fx; i++) { const x = -W / 2 + W * (i + 0.5) / fx, y = -L + L * (j + 0.5) / fy; let e = 0; for (const l of all) { const d = Math.hypot(l[0] - x, l[1] - y, l[2]); e += lightAt(l, x, y, 0) * (0.25 + 0.75 * Math.max(0, l[2]) / d); } F[j * fx + i] = e; sum += e; }
  const mean = sum / (fx * fy) || 1, floor = new Uint8Array(fx * fy * 4); F.forEach((e, i) => { floor.fill(Math.min(255, Math.round(e / mean * 64)), i * 4, i * 4 + 4); });
  let air = null; if (room.h.air) { const { nx, ny, nz, out } = ROOM_LIGHT; air = new Uint8Array(nx * nz * ny * 4); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -W / 2 - out + (W + 2 * out) * i / (nx - 1), y = -L - out + (L + 2 * out) * j / (ny - 1), z = room.H * k / (nz - 1); let e = 0; for (const l of all) e += lightAt(l, x, y, z); const o = (j * nx * nz + k * nx + i) * 4; air.fill(Math.min(255, Math.round(e / mean * 48)), o, o + 4); } }
  return (room.light2 = { few, mean, floor, fx, fy, air }); }
// The shaders that go with it. The floor's own are made from SHADERS.floor, so that the boards are the same boards.
const FINE = {
  floor: () => { const from = 'gl_FragColor = vec4(mix(mix(back, back * c, plank.y), c, f), mix(1.0, gloss, max(f, plank.y)));', src = SHADERS.floor[1]; if (!src.includes(from)) throw Error('The glossy floor can’t be made: the end of SHADERS.floor has changed');
    return [SHADERS.floor[0], `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D mir; uniform sampler2D soft; uniform sampler2D shade; uniform sampler2D pool; uniform vec3 eye; uniform vec2 res; uniform vec4 room; uniform vec4 area; uniform vec4 dark; uniform vec3 how; uniform vec3 warm; uniform vec3 cool; uniform float turn; uniform float spark;
` + src.replace('precision mediump float;', '').replace(from, `vec3 wood1 = mix(mix(back, back * c, plank.y), c, f), v = normalize(eye - vec3(q, 0.0)); float on = max(f, plank.y);
  vec4 s = texture2D(shade, (q - area.xy) / (area.zw - area.xy)); float key = (1.0 - dark.y * s.g) * (1.0 - dark.z * s.b) * (1.0 - dark.w * s.a), under = 1.0 - dark.x * s.r;
  vec2 u = (q - room.xy) / (room.zw - room.xy); if (turn > 0.5) u = vec2(1.0 - u.y, u.x); float lit = texture2D(pool, u).r * 4.0; wood1 *= mix(vec3(1.0), cool + warm * lit, how.z) * key * under;
  // Every board lies a little differently, and none is quite flat: the reflection breaks from one to the next.
  vec2 lie = (vec2(r(vec2(i, j + 0.5)), r(vec2(i + 0.5, j))) - 0.5) * vec2(0.0024, 0.007) + 0.0005 * vec2(sin(b.y * 5.0 + i * 3.0), sin(b.y * 7.0 + i)); lie *= near * (0.4 + 0.6 * how.y);
  vec2 at = gl_FragCoord.xy / res + lie; vec4 m = texture2D(mir, at), mild = texture2D(soft, at); vec3 seen = mix(m.rgb, mild.rgb, clamp(how.y * (0.12 + 0.68 * smoothstep(0.0, 0.35, mild.a)), 0.0, 1.0)); seen *= 1.0 + spark * smoothstep(0.6, 1.0, max(seen.r, max(seen.g, seen.b)));
  float flat1 = 1.0 - clamp(v.z, 0.0, 1.0), F = clamp(how.x * (0.17 + 0.83 * flat1 * flat1 * flat1), 0.0, 0.82) * on * (0.82 + 0.18 * gx * gy) * (0.9 + 0.2 * r(vec2(j, i)));
  gl_FragColor = vec4(wood1 * (1.0 - 0.75 * F) + seen * F * (0.55 + 0.45 * under), 1.0);`)]; },
  // The room, with the light in it: `air` is that picture in layers. Its height goes in the last channel, for the floor to soften by.
  room: [`attribute vec3 p; attribute vec3 c; uniform mat4 VP; uniform vec4 at; uniform float up; varying vec3 k; varying vec3 h; void main() { k = c; h = p + vec3(0.0, 0.0, at.z); float s = sin(at.w), d = cos(at.w); gl_Position = VP * vec4(p.x * d - p.y * s + at.x, p.x * s + p.y * d + at.y, (p.z + at.z) * up, 1.0); }`,
    `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 k; varying vec3 h; uniform sampler2D air; uniform vec4 size; uniform vec2 much; uniform vec3 warm;
float layer(vec2 u, float z) { return texture2D(air, vec2((z + (0.5 + u.x * ${ROOM_LIGHT.nx - 1}.0) / ${ROOM_LIGHT.nx}.0) / ${ROOM_LIGHT.nz}.0, (0.5 + u.y * ${ROOM_LIGHT.ny - 1}.0) / ${ROOM_LIGHT.ny}.0)).r; }
void main() { vec3 c = k; if (much.y > 0.0) { vec2 u = (h.xy - size.xy) * size.zw, e = max(-u, u - 1.0); float z = clamp(h.z / much.x, 0.0, 1.0) * ${ROOM_LIGHT.nz - 1}.0, a = floor(min(z, ${ROOM_LIGHT.nz - 2}.0)), near = mix(layer(clamp(u, 0.0, 1.0), a), layer(clamp(u, 0.0, 1.0), a + 1.0), z - a) * 5.3 * (1.0 - smoothstep(0.0, 0.35, max(e.x, e.y)));
    near = near / (1.0 + 0.3 * near); c = k * (1.0 - 0.36 * much.y) + k * warm * near * 0.52 * much.y; c = c / (1.0 + 0.2 * max(max(c.r, c.g), c.b)) * 1.05; } gl_FragColor = vec4(c, clamp(h.z * 0.25, 0.0, 1.0)); }`],
  // Over the whole picture: soften (`by`: how far apart to look, for the reflection), the shadows' softening (the first channel, what's underneath, much more), and the glow.
  blur: [`attribute vec2 p; varying vec2 q; void main() { q = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`, `precision mediump float; varying vec2 q; uniform sampler2D from; uniform vec2 by; uniform float kind;
void main() { vec4 c = vec4(0.0); float sum = 0.0; for (int i = -6; i <= 6; i++) { float x = float(i), w = exp(-x * x / 14.0); vec4 s = texture2D(from, q + by * x); if (kind > 0.5) s.r = texture2D(from, q + by * x * 3.2).r; c += s * w; sum += w; } gl_FragColor = c / sum; }`],
  bright: [null, `precision mediump float; varying vec2 q; uniform sampler2D from; uniform vec2 by; uniform float over;
void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0); vec3 s = texture2D(from, q + o * by).rgb; float m = max(s.r, max(s.g, s.b)); c += s * smoothstep(over, 1.0, m); } gl_FragColor = vec4(c * 0.25, 1.0); }`],
  add: [null, `precision mediump float; varying vec2 q; uniform sampler2D from; uniform float much; void main() { gl_FragColor = vec4(texture2D(from, q).rgb * much, 1.0); }`],
};
FINE.bright[0] = FINE.add[0] = FINE.blur[0];
// What High and Best draw with, in one 3D view's graphics memory: pictures to draw into, and the steps between them.
function fineKit(gl, compile, quad) {
  const me = {}, made = {}, prog = {}, P = n => prog[n] || (prog[n] = compile(n === 'floor' ? FINE.floor() : FINE[n])), wrap = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const most = gl.getExtension('EXT_blend_minmax'); me.P = P;
  me.to = (n, w, h, deep) => { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); let t = made[n]; if (!t || t.w !== w || t.h !== h) { t = t || (made[n] = { tex: gl.createTexture(), fb: gl.createFramebuffer() }); t.w = w; t.h = h; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); wrap(); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
      if (deep) { t.deep = t.deep || gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, t.deep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.deep); } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw Error('no picture to draw into'); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, w, h); gl.colorMask(true, true, true, true); return t; };
  me.home = (W, H) => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.colorMask(true, true, true, false); };
  me.put = (i, tex) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.activeTexture(gl.TEXTURE0); return i; };
  me.over = (n, from, set) => { const Q = P(n); gl.useProgram(Q.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(Q.a.p); gl.vertexAttribPointer(Q.a.p, 2, gl.FLOAT, false, 0, 0); gl.uniform1i(Q.u.from, me.put(0, from)); set(Q.u); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); };
  me.blur = (from, a, b, w, h, x, y, kind = 0) => { gl.disable(gl.BLEND); const p = me.to(a, w, h); me.over('blur', from.tex, u => { gl.uniform2f(u.by, x / w, 0); gl.uniform1f(u.kind, kind); }); const q = me.to(b, w, h); me.over('blur', p.tex, u => { gl.uniform2f(u.by, 0, y / h); gl.uniform1f(u.kind, kind); }); return q; };
  me.most = () => { if (most) { gl.enable(gl.BLEND); gl.blendEquation(most.MAX_EXT); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); }; me.usual = () => { gl.blendEquation(gl.FUNC_ADD); };
  me.data = (n, key, w, h, bytes) => { let t = made[n]; if (!t || t.key !== key) { t = t || (made[n] = { tex: gl.createTexture() }); t.key = key; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes); wrap(); } return t.tex; };
  // The glow: what's very bright in the picture as it stands, softened, and added back.
  me.glow = (W, H, over, much, wide) => { let t = made.shot; if (!t || t.w !== W || t.h !== H) { t = t || (made.shot = { tex: gl.createTexture() }); t.w = W; t.h = H; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); wrap(); } else { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); }
    gl.disable(gl.BLEND); const w = W / 4, h = H / 4, k = H / 900, a = me.to('g0', w, h); me.over('bright', t.tex, u => { gl.uniform2f(u.by, 1 / W, 1 / H); gl.uniform1f(u.over, over); }); const near = me.blur(a, 'g1', 'g2', w, h, 1.1 * k, 1.1 * k), far = wide && me.blur(near, 'g3', 'g4', w / 2, h / 2, 2.6 * k, 2.6 * k);
    me.home(W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); me.over('add', near.tex, u => gl.uniform1f(u.much, much)); if (far) me.over('add', far.tex, u => gl.uniform1f(u.much, much * 0.9)); gl.disable(gl.BLEND); };
  return me; }

