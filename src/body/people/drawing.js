// ----- Drawing them -----
// One of these for each picture (each has its own graphics memory): `get` finds a dancer's shape and picture, making them if there's time, and `draw`
// draws everyone in one of the three passes (their shadows, their reflections, themselves). `again` asks for another frame, once there's more to show.
// A point is 40 bytes: place (3 floats), which way it faces (4 small), bones and colour (4 small), its place from the second bone (3 floats), shade, and where it is on the picture.
const FOLK_SIZE = 40, FOLK_SHADE = new Set(['head', 'hair', 'hat', 'skin', 'arms', 'top', 'sleeves', 'over', 'overSleeves', 'bottom', 'feet', 'extras']);
function folkPack({ v, i, points }) {
  const F = POINT + 2, b = new ArrayBuffer(points * FOLK_SIZE), f = new Float32Array(b), n = new Int8Array(b), m = new Uint8Array(b), uv = new Int16Array(b);
  for (let k = 0; k < points; k++) { const a = k * F, o = k * FOLK_SIZE, w = o >> 2; f[w] = v[a]; f[w + 1] = v[a + 1]; f[w + 2] = v[a + 2]; for (let x = 0; x < 3; x++) n[o + 12 + x] = Math.round(v[a + 3 + x] * 127); m[o + 16] = v[a + 6]; m[o + 17] = v[a + 7]; m[o + 18] = Math.round(v[a + 8] * 255); m[o + 19] = v[a + 9]; f[w + 5] = v[a + 10]; f[w + 6] = v[a + 11]; f[w + 7] = v[a + 12]; m[o + 32] = Math.min(255, Math.round(v[a + 13] * 200)); uv[(o + 36) >> 1] = Math.round(v[a + 14] * 32767); uv[(o + 38) >> 1] = Math.round(v[a + 15] * 32767); }
  return b;
}
// The same shape with fewer faces, for further away and for shadows: corners within a few millimetres of each other (on the same bone, the same colour, facing much the same way) are
// taken as one, and faces with nothing left of them go. It uses the same points, so it's only another list of corners.
// (`flat`: for a shadow, where only the outline counts.)
const FOLK_FINE = { head: 0.0145, hair: 0.007, beard: 0.006, feet: 0.0145, arms: 0.0125, face: 0.004, wrists: 0.006, extras: 0.006, hat: 0.01 };
function folkLight({ v, i, parts }, flat) {
  const F = POINT + 2, at = new Map(), first = new Int32Array(v.length / F).fill(-1), out = [], got = {}; let size = 0;
  const of = k => { if (first[k] >= 0) return first[k]; const a = k * F, r = x => Math.round(v[a + x] / size) + 64, nx = v[a + 3], ny = v[a + 4], nz = v[a + 5], x = Math.abs(nx), y = Math.abs(ny), z = Math.abs(nz), face = flat ? 0 : x > y && x > z ? (nx > 0 ? 0 : 1) : y > z ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5, u = flat || v[a + 14] < 0 ? 15 : Math.floor(v[a + 14] * 14.99), key = (((r(0) * 128 + r(1)) * 256 + r(2) + 64) * 14 + v[a + 6]) * 32 * 6 * 16 + ((flat ? 0 : v[a + 9]) * 6 + face) * 16 + u; let b = at.get(key); if (b == null) at.set(key, b = k); return (first[k] = b); };
  for (const n in parts) { const [from, c] = parts[n], start = out.length; at.clear(); size = flat ? 0.026 : FOLK_FINE[n] || 0.012; if (n !== 'shut' && n !== 'pierce') for (let k = from; k < from + c; k += 3) { const a = of(i[k]), b = of(i[k + 1]), d = of(i[k + 2]); if (a !== b && b !== d && a !== d) out.push(a, b, d); } got[n] = [start, out.length - start]; }
  return { i: i.BYTES_PER_ELEMENT > 2 ? new Uint32Array(out) : new Uint16Array(out), parts: got };
}
function folkGL(gl, again = () => {}, more = '') {
  const me = {}, make = ([vs, fs]) => { const p = gl.createProgram(); for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, more + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); } return { p, u, a }; };
  const src = folkShaders(), P = make(src.body), Q = make(src.cloth), cloth = clothMesh(), buf = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; }, cv = buf(gl.ARRAY_BUFFER, cloth.v), ci = buf(gl.ELEMENT_ARRAY_BUFFER, cloth.i), wide = gl.getExtension('OES_element_index_uint');
  const held = new Map(); let frame = 0, spent = 0;
  me.begin = () => { frame++; spent = 0; if (held.size > 24) for (const [q, h] of held) if (h.seen < frame - 240) me.drop(q); };
  me.drop = q => { const h = held.get(q); if (!h) return; gl.deleteBuffer(h.v); gl.deleteBuffer(h.i); gl.deleteBuffer(h.li); gl.deleteBuffer(h.si); if (h.tex) gl.deleteTexture(h.tex); held.delete(q); };
  me.empty = () => { for (const q of [...held.keys()]) me.drop(q); gl.deleteProgram(P.p); gl.deleteProgram(Q.p); };
  const picture = (h, q, name, says, size) => { const cv = folkScratch(size), g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size); folkPaint(g, size, q, name, says); if (!h.tex) h.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, h.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); h.size = size; h.said = name + '\n' + says; };
  // `q` a look, `size` how wide a picture is wanted, `now`: whatever it takes. Null if they aren't ready yet.
  me.get = (q, name, says, size, now) => {
    let h = held.get(q); const said = name + '\n' + says;
    if (!h) { const made = folkBody(q, now ? null : again); if (!made) return null; if (!now && spent >= 1) { again(); return null; } if (made.i.BYTES_PER_ELEMENT > 2 && !wide) return null; spent++; h = { made, v: buf(gl.ARRAY_BUFFER, folkPack(made)), i: buf(gl.ELEMENT_ARRAY_BUFFER, made.i), light: made.light || (made.light = folkLight(made)), shade: made.shade || (made.shade = folkLight(made, true)), type: made.i.BYTES_PER_ELEMENT > 2 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bytes: made.i.BYTES_PER_ELEMENT }; h.li = buf(gl.ELEMENT_ARRAY_BUFFER, h.light.i); h.si = buf(gl.ELEMENT_ARRAY_BUFFER, h.shade.i); held.set(q, h); picture(h, q, name, says, size); }
    else if (h.size < size || h.said !== said) { if (now || spent < 1) { spent++; picture(h, q, name, says, Math.max(size, h.size)); } else again(); }
    h.seen = frame; return h;
  };
  me.draw = (cast, o) => {
    const set = (p, v, ix, size, list) => { gl.useProgram(p.p); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix); for (const [n, k, type, norm, at] of list) if (p.a[n] != null) gl.vertexAttribPointer(p.a[n], k, type, norm, size, at); }, open = p => { gl.useProgram(p.p); for (const n in p.a) gl.enableVertexAttribArray(p.a[n]); gl.uniformMatrix4fv(p.u.VP, false, o.VP); gl.uniform3fv(p.u.eye, o.eye); gl.uniform1f(p.u.px, o.px); gl.uniform2f(p.u.mode, o.soft ? 2 : o.shadow ? 1 : 0, o.mirror ? -1 : 1); gl.uniform2f(p.u.mode2, o.soft ? 2 : o.shadow ? 1 : 0, o.dark || 0); if (o.lamps) o.lamps(p); const h = o.hall || {}; gl.uniform2fv(p.u.fall, h.fall || [0.42, 0.3]); gl.uniform3fv(p.u.glow, h.glow || [0, 0, 0]); gl.uniform3fv(p.u.from, h.from || [0, 0, 1]); gl.uniform3fv(p.u.shade, h.shade || [1, 1, 1]); if (p.u.ink) gl.uniform1f(p.u.ink, 1); if (p.u.skin) gl.uniform1i(p.u.skin, 0); }, close = p => { for (const n in p.a) gl.disableVertexAttribArray(p.a[n]); };
    gl.activeTexture(gl.TEXTURE0); open(P); const list = cast.filter(k => k.folk && !(o.shadow && k.folk.still)), arms = k => k.hide && !o.shadow && !o.mirror;
    for (const k of list) { const { h, M, colors, shut } = k.folk, [parts, corners] = o.shadow ? [h.shade.parts, h.si] : o.mirror || k.folk.far ? [h.light.parts, h.li] : [h.made.parts, h.i]; set(P, h.v, corners, FOLK_SIZE, [['p', 3, gl.FLOAT, false, 0], ['n', 3, gl.BYTE, true, 12], ['m0', 4, gl.UNSIGNED_BYTE, false, 16], ['q', 3, gl.FLOAT, false, 20], ['s', 1, gl.UNSIGNED_BYTE, true, 32], ['uv', 2, gl.SHORT, true, 36]]); gl.bindTexture(gl.TEXTURE_2D, h.tex);
      gl.uniform4fv(P.u.B, M); gl.uniform3fv(P.u.C, colors.C); if (P.u.K) gl.uniform4fv(P.u.K, colors.K); if (P.u.fade) gl.uniform4f(P.u.fade, ...o.ground, k.dim || 0); if (o.each) o.each(P, k);
      const only = arms(k); let from = -1, n = 0; const flush = () => { if (n) gl.drawElements(gl.TRIANGLES, n, h.type, from * h.bytes); from = -1; n = 0; };   // (sections next to each other go in one go)
      for (const s in parts) { const [a, c] = parts[s]; if (!c || s === 'shut' && !shut || only && !ARMS_ONLY.includes(s) || (o.shadow || o.mirror) && !FOLK_SHADE.has(s)) { flush(); continue; } if (from < 0) from = a; n += c; } flush(); }
    close(P); open(Q); gl.uniform1f(Q.u.t, (o.t || 0) % 100); set(Q, cv, ci, 16, [['g', 4, gl.FLOAT, false, 0]]);
    for (const k of list) { if (arms(k)) continue; if (o.each) o.each(Q, k); for (const s of k.folk.skirts) { gl.uniform4fv(Q.u.B, s.B); gl.uniform3fv(Q.u.C, s.color); if (Q.u.T1) gl.uniform3fv(Q.u.T1, s.thread); gl.uniform1f(Q.u.pat, s.pat); gl.uniform2fv(Q.u.weave, s.weave); gl.uniform3fv(Q.u.cut, s.cut); gl.uniform4fv(Q.u.hem, s.hem); gl.uniform3fv(Q.u.leg, s.legs); gl.uniform4f(Q.u.fade, ...o.ground, k.dim || 0); gl.drawElements(gl.TRIANGLES, cloth.i.length, gl.UNSIGNED_SHORT, 0); } }
    close(Q); gl.bindTexture(gl.TEXTURE_2D, null);
  };
  return me;
}
// Somebody's shape, made once for each look, a few at a time so that the dance never stops for it. `then` is called when there's a new one; without it, it's made at once.
const folkBodies = new WeakMap(), folkQueue = new Map(); let folkTimer = 0, folkLast = null;
function folkBody(q, then) {
  const have = folkBodies.get(q); if (have) return have;
  if (!then) { const made = folkLast = folkMade(q, folkLast); folkBodies.set(q, made); folkQueue.delete(q); return made; }
  folkQueue.set(q, then);
  if (!folkTimer) { const next = () => { folkTimer = 0; const [q, tell] = folkQueue.entries().next().value || []; if (!q) return; folkQueue.delete(q); if (!folkBodies.has(q)) folkBodies.set(q, folkMade(q)); tell(); if (folkQueue.size) folkTimer = setTimeout(next, 24); }; folkTimer = setTimeout(next, 0); }
  return null;
}
const folkScratches = {}, folkScratch = size => folkScratches[size] || (folkScratches[size] = Object.assign(document.createElement('canvas'), { width: size, height: size }));

// What `garments` is to everybody else: a saved dancer, dressed and ready to draw. Until they're ready, null, and an ordinary dancer in their colours stands in.
// (`o`: { gpu, role, plain, hat: a holiday hat's been asked for, px: how tall they are on the screen, t })
function folkDressed(f, M, o) {
  const k = f.look.folk, hatted = o.hat && k.look.head === 'none', q = hatted ? folkBare(k.look) : k.look, h = o.gpu.get(q, k.name, k.says, o.px > 700 ? 1024 : o.px > 170 ? 512 : 256, o.now); if (!h) return null;
  const colors = folkColors(q, o.role, o.plain), n = folkNumber(k.id), blink = ((o.t || 0) * 0.55 + n * 7) % (6 + 3 * n);
  return { h, M, colors, skirts: folkSkirts(q, colors, M, f, h.made.S), shut: blink > 0.02 && blink < 0.16, hatted, far: o.px < 270 };
}
const folkNumber = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; }, folkBares = new WeakMap(), folkBare = q => { let b = folkBares.get(q); if (!b) folkBares.set(q, b = { ...q, head: 'holiday' }); return b; };

