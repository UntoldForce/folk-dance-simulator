// ---------- The pet in 3D ----------
// Ryan: the pet goes 3D with the floor, like its flat self, and twirls when it's happy. The model is made from the drawing in petSvg, so
// the two always match: a piece with data-3 says how it's filled out, and its shape and colours come from the drawing itself.
//   spin: turned round the middle, as on a lathe. ball R Z: a ball, R deep. puff T Z: blown up like a cushion, T thick. skin: painted on the
//   body, and `both` on its back too. seam W: a line on the skin; wire W Z: one in the air. eye, pupil. ring, zig: round the head, for hats.
// Z is how far in front of the middle (behind, less than 0). A last word is the part it moves with (PET_JOINTS). Backs and tails are PET_TAILS.
// Sizes are the drawing's: 100 across, the feet at 92. `d` is how solid it is: 0 flat on the page, 1 all there.
const PET_JOINTS = { all: [0, 40], earL: [-17, 64], earR: [17, 64], wingL: [-31, 28], wingR: [31, 28], footL: [-14, 4], footR: [14, 4], pupilL: [-13, 43], pupilR: [13, 43], tail: [0, 14], lid: [0, 40], cup: [0, 0] };
const PET_TAILS = { bunny: [['pale', [[0, 16, -33, 9.5]]]], bear: [['coat', [[0, 17, -34, 6.5]]]],
  cat: [['coat', [[0, 13, -29, 4.6], [6, 11, -41, 4.6], [15, 16, -49, 4.4], [19, 28, -50, 4.2], [14, 38, -48, 4]]], ['pop', [[14, 38, -48, 4.1], [11, 43, -46, 3.8], [6, 46, -44, 2.6]]]],
  dragon: [['coat', [[0, 13, -26, 9], [2, 8, -38, 6.5], [8, 6, -49, 4.5], [17, 8, -57, 3], [23, 13, -60, 2]]], ['pop', [[22, 12, -60, 1.5], [25, 16, -61, 5.5], [28, 22, -62, 0.6]]], ['pop', [[0, 63, -17, 5], [0, 70, -25, 0.8]]], ['pop', [[0, 48, -29, 5.5], [0, 54, -39, 0.8]]], ['pop', [[0, 32, -33, 5], [0, 37, -43, 0.8]]]],
  chick: [['pop', [[0, 17, -30, 6], [0, 27, -43, 5], [0, 33, -47, 1]]], ['coat', [[-5, 16, -29, 5.5], [-12, 24, -40, 4.5], [-15, 29, -43, 1]]], ['coat', [[5, 16, -29, 5.5], [12, 24, -40, 4.5], [15, 29, -43, 1]]]],
  sprout: [['pop', [[0, 15, -31, 2.5], [0, 21, -40, 7], [0, 31, -46, 0.8]]]] };
// ---------- The pet's journeys ----------
// Ryan: choose a place on the map and the pet, if it's hatched, jumps into something and goes there: a convertible, the back of a minibus,
// an old propeller plane that climbs up and away over the viewer's shoulder, and a few surprises. Always under 5 seconds, and a tap skips it.
// The same journey is drawn two ways: solid when the pet is solid (WebGL, over the map), and with drawings when it's flat. `moment` says where
// everything is at a moment; `solid` and `flat` only draw that. Vehicles are modelled facing right (x), up is y, and z is toward us; the pet
// is 92 high. To add one: a line in RIDES, a model in MODELS, a drawing in FLAT.
const sheetKit = () => {
  // Everything is a sheet: a point for each (u, v), turned so that its front faces outward. (The pet is made with this too.)
  const V = [], parts = {}, T = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const sheet = (part, f, nu, nv, col, edge, out) => {
    const at = V.length / 13, N = (u, v) => { const e = 0.004, w = clamp(v, 0.012, 0.988); return unit(cross(sub(f(u + e, w), f(u - e, w)), sub(f(u, w + e), f(u, w - e)))); }, pts = []; let s = 0, m = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pts.push([p, N(i / nu, j / nv)]); p.forEach((q, k) => { m[k] += q / ((nu + 1) * (nv + 1)); }); }
    for (const [p, n] of pts) { const q = out ? out(p) : sub(p, m); s += n[0] * q[0] + n[1] * q[1] + n[2] * q[2]; } s = s < 0 ? -1 : 1;
    for (const [p, n] of pts) V.push(...p, ...n.map(q => q * s), ...col, ...(edge || [0, 0, 0]), edge ? 1 : 0);
    const I = parts[part] = parts[part] || []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(...(s > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
  };
  const tube = (part, pts, w, col, edge) => { const n = pts.length - 1, P = u => { const k = clamp(u) * n, i = Math.min(n - 1, Math.floor(k)), t = k - i, g = j => pts[clamp(j, 0, n)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b.map((q, j) => 0.5 * (2 * q + (c[j] - a[j]) * t + (2 * a[j] - 5 * q + 4 * c[j] - d[j]) * t * t + (3 * q - a[j] - 3 * c[j] + d[j]) * t * t * t)); };
    sheet(part, (u, v) => { const k = clamp(v), p = P(k), e = unit(sub(P(k + 0.02), P(k - 0.02)).slice(0, 3)), s = unit(cross(e, Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(e, s), r = (p[3] ?? w) * Math.sqrt(clamp(Math.min(k, 1 - k) * n * 2.2)); return [0, 1, 2].map(j => p[j] + r * (s[j] * Math.cos(u * T) + t[j] * Math.sin(u * T))); }, 10, Math.max(4, n * 5), col, edge); };
  const done = () => { const I = [], runs = {}; for (const k in parts) { runs[k] = [I.length, parts[k].length]; for (const i of parts[k]) I.push(i); } return { V: new Float32Array(V), I: new Uint16Array(I), runs, n: V.length / 13 }; };
  return { V, parts, sheet, tube, sub, cross, unit, clamp, T, done };
};
const pet3 = (() => {
  const me = { cv: null, on: false, d: 0, to: 0, tricks: [], last: 0, drawn: '', spins: 0, broken: false };
  let cv = null, gl = null, G = null, mesh = null, tries = 0, again = 0, looked = 0, blank = 0; const T = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p);
  const rgb = s => { let m = /^hsl\(([\d.-]+) ([\d.]+)% ([\d.]+)%/.exec(s || ''); if (m) { const [h, S, L] = [+m[1], m[2] / 100, m[3] / 100], a = S * Math.min(L, 1 - L), f = n => { const k = (n + h / 30) % 12; return L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }
    if (!(m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(s || ''))) return [0, 0, 0]; const x = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1]; return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16) / 255); };
  // The lines of an SVG path as points (M L H V C Q Z, big or small letters: all the drawing uses), y up from the feet.
  function lines(d) {
    const tok = d.match(/[a-z]|-?\d*\.?\d+/gi), out = []; let i = 0, c = '', x = 0, y = 0, run = null; const n = () => +tok[i++];
    while (i < tok.length) {
      if (/[a-z]/i.test(tok[i])) c = tok[i++]; const r = c === c.toLowerCase(), C = c.toUpperCase(), P = () => { const a = n(), b = n(); return r ? [x + a, y + b] : [a, b]; }, go = p => { [x, y] = p; run.push(p); };
      if (C === 'Z') { run.shut = true; [x, y] = run[0]; } else if (C === 'M') { run = []; out.push(run); go(P()); c = r ? 'l' : 'L'; } else if (C === 'L') go(P()); else if (C === 'H') go([n() + (r ? x : 0), y]); else if (C === 'V') go([x, n() + (r ? y : 0)]);
      else if (C === 'C' || C === 'Q') { const a = [x, y], q = C === 'C' ? [P(), P(), P()] : [P(), P()]; for (let k = 1; k <= 10; k++) { const t = k / 10, u = 1 - t, w = q.length > 2 ? [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] : [u * u, 2 * u * t, t * t]; const p = [0, 1].map(j => [a, ...q].reduce((s, v, m) => s + v[j] * w[m], 0)); if (k < 10) run.push(p); else go(p); } }
      else throw new Error('a path the pet can’t read: ' + c);
    }
    return out.map(l => Object.assign(l.map(([a, b]) => [a - 50, 92 - b]), { shut: l.shut }));
  }
  function shapeOf(e) {   // any piece of the drawing as outlines
    const a = k => +e.getAttribute(k) || 0;
    if (e.tagName === 'path') return lines(e.getAttribute('d'));
    if (e.tagName === 'rect') return [[[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [a('x') + u * a('width') - 50, 92 - a('y') - v * a('height')])].map(l => Object.assign(l, { shut: true }));
    const rx = a('rx') || a('r'), ry = a('ry') || a('r'); return [Object.assign(Array.from({ length: 20 }, (_, i) => [a('cx') - 50 + rx * Math.cos(i / 20 * T), 92 - a('cy') + ry * Math.sin(i / 20 * T)]), { shut: true })];
  }
  function build(svg) {
    const { V, parts, sheet, tube, sub, cross, unit, done } = sheetKit();
    const along = (l, u) => { const n = l.shut ? l.length : l.length - 1, k = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(k)), a = l[i], b = l[(i + 1) % l.length]; return a.map((q, j) => q + (b[j] - q) * (k - i)); }, wrap = (l, u) => along(l, ((u % 1) + 1) % 1);
    // How wide the body (or the egg) is at each height, from the right-hand side of its own outline.
    const wide = l => { const h = l.filter(p => p[0] >= -0.01).sort((a, b) => b[1] - a[1]); return y => { if (y >= h[0][1] || y <= h[h.length - 1][1]) return 0; const i = h.findIndex(p => p[1] <= y), a = h[i - 1], b = h[i]; return a[0] + (b[0] - a[0]) * (a[1] - y) / ((a[1] - b[1]) || 1); }; };
    const bodyOf = {}, DEEP = 0.94; let R = null, turned = null;
    const skin = (x, y, lift, back) => { const r = R(y), z = Math.sqrt(Math.max(0, r * r - x * x)), l = Math.hypot(x, z) || 1; return [x * (1 + lift / l), y, (z * (1 + lift / l) + (r < 3 ? lift : 0)) * DEEP * (back ? -1 : 1)]; };
    const cap = (part, c, r, x, y, size, col) => { const o = unit([x, y, Math.sqrt(Math.max(1, r * r - x * x - y * y))]), s = unit(cross([0, 1, 0], o)), t = cross(o, s); sheet(part, (u, v) => { const a = v * size; return [0, 1, 2].map(j => c[j] + r * (o[j] * Math.cos(a) + Math.sin(a) * (s[j] * Math.cos(u * T) + t[j] * Math.sin(u * T)))); }, 20, 4, col, null, p => sub(p, c)); };
    const make = (e, root) => {
      const [how, ...rest] = e.dataset[3].split(' '), num = rest.filter(q => !isNaN(q)).map(Number), word = rest.filter(q => isNaN(q)), both = word.includes('both'), part = word.find(q => PET_JOINTS[q]) || (e.closest('.phat') ? 'hat ' + e.closest('.phat').classList[1] : root), own = e.getAttribute('stroke') || '', faint = +(e.getAttribute('opacity') || (e.parentNode.getAttribute('opacity') || 1)), under = rgb(root === 'all' ? tones.coat : tones.egg), col = rgb(e.getAttribute('fill') && e.getAttribute('fill') !== 'none' ? e.getAttribute('fill') : e.closest('[stroke]').getAttribute('stroke')).map((q, i) => how === 'pupil' ? q : q * faint + under[i] * (1 - faint)), edge = own && own !== 'none' ? rgb(own) : null, L = shapeOf(e), mid = l => [0, 1].map(j => (Math.max(...l.map(p => p[j])) + Math.min(...l.map(p => p[j]))) / 2), size = l => [0, 1].map(j => (Math.max(...l.map(p => p[j])) - Math.min(...l.map(p => p[j]))) / 2);
      if (how === 'spin') { const r = wide(L[0]), top = Math.max(...L[0].map(p => p[1])), low = Math.min(...L[0].map(p => p[1])); turned = r; if (part === 'all') R = r; sheet(part, (u, v) => { const y = (top + low) / 2 + (top - low) / 2 * Math.cos(clamp(v, 0.001, 0.999) * Math.PI), q = r(y); return [q * Math.cos(u * T), y, q * Math.sin(u * T) * DEEP]; }, 36, 26, col, edge); }
      else if (how === 'ball') { const [x, y] = mid(L[0]), [a, b] = size(L[0]); sheet(part, (u, v) => [x + a * Math.sin(v * Math.PI) * Math.cos(u * T), y + b * Math.cos(v * Math.PI), (num[1] || 0) + num[0] * Math.sin(v * Math.PI) * Math.sin(u * T)], 18, 10, col, edge); }
      else if (how === 'puff') for (const l of L) { const c = mid(l); sheet(part, (u, v) => { const a = (clamp(v, 0.001, 0.999) - 0.5) * Math.PI, s = Math.cos(a) ** 0.7, p = wrap(l, u); return [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s, (num[1] || 0) + num[0] * Math.sin(a)]; }, Math.min(40, Math.max(18, l.length)), 10, col, edge); }
      else if (how === 'skin') for (const l of L) for (const back of both ? [false, true] : [false]) { const c = mid(l), a = root === 'cup' || root === 'lid' ? 0.5 : num[0] || 0.5; sheet(part, (u, v) => { const p = wrap(l, u); return skin(c[0] + (p[0] - c[0]) * v, c[1] + (p[1] - c[1]) * v, a, back); }, 32, 9, col, null, p => [p[0], 0, p[2]]); }
      else if (how === 'seam') for (const l of L) for (const back of both ? [false, true] : [false]) { const p = Array.from({ length: 5 }, (_, i) => along(l, i / 4)).map(q => skin(q[0], q[1], 0.3, back)); tube(part, p, num[0], col); }
      else if (how === 'band') for (const l of L) { const y = mid(l)[1], a = turned(y), h = (l[1][1] - l[0][1]) / 3; sheet(part, (u, v) => { const r = a + 1.6 * Math.cos(v * T); return [r * Math.cos(u * T), y + 1.6 * Math.sin(v * T) + h * Math.cos(u * T), r * Math.sin(u * T)]; }, 28, 8, col, null, p => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] - p[0] * a / l, p[1] - y - h * p[0] / l, p[2] - p[2] * a / l]; }); }
      else if (how === 'wire') for (const l of L) tube(part, Array.from({ length: 5 }, (_, i) => [...along(l, i / 4), num[1]]), num[0], col);
      else if (how === 'eye') { const [x, y] = mid(L[0]), r = size(L[0])[0], z = skin(x, y, 0)[2] - 1.2; bodyOf[x < 0 ? 'pupilL' : 'pupilR'] = [x, y, z, r, Math.asin(x / R(y))]; sheet(x < 0 ? 'eyeL' : 'eyeR', (u, v) => [x + r * Math.sin(v * Math.PI) * Math.cos(u * T), y + r * Math.cos(v * Math.PI), z + r * Math.sin(v * Math.PI) * Math.sin(u * T)], 22, 14, col, edge); }
      else if (how === 'pupil') { const [x, y] = mid(L[0]), k = x < 0 ? 'pupilL' : 'pupilR', [ex, ey, z, r] = bodyOf[k]; cap(k, [ex, ey, z], r + num[0], x - ex, y - ey, Math.asin(size(L[0])[0] / r), col); }
      else if (how === 'ring') { const [x, y] = mid(L[0]), [a, b] = size(L[0]); sheet(part, (u, v) => { const r = a - b + b * Math.cos(v * T); return [x + r * Math.cos(u * T), y + b * Math.sin(v * T) + (num[0] || 0) * Math.cos(u * T), r * Math.sin(u * T)]; }, 32, 10, col, edge, p => { const l = Math.hypot(p[0] - x, p[2]) || 1, k = (a - b) / l; return [p[0] - x - (p[0] - x) * k, p[1] - y - (num[0] || 0) * (p[0] - x) / l, p[2] - p[2] * k]; }); }
      else if (how === 'zig') { const [x, y] = mid(L[0]), [a, b] = size(L[0]); sheet(part, (u, v) => { const k = Math.abs(((u * 11) % 1 + 1) % 1 - 0.5) * 2, r = a * (0.94 + 0.1 * v); return [x + r * Math.cos(u * T), y + b - v * b * (0.7 + 1.3 * k), r * Math.sin(u * T)]; }, 66, 3, col, edge, p => [p[0] - x, 0, p[2]]); }
      else if (how === 'shell') { const l = L[0], k = root === 'lid' ? 1 : -1, rim = l[0][1], far = k > 0 ? Math.max(...l.map(p => p[1])) : Math.min(...l.map(p => p[1])), h = l.slice(0, 21).map(p => [Math.abs(p[0]), p[1]]).sort((p, q) => (q[1] - p[1])), r0 = Math.abs(l[0][0]), rad = y => { if (k > 0 ? y >= far : y <= far) return 0; if (k > 0 ? y < rim : y > rim) return r0; const i = Math.max(1, h.findIndex(p => p[1] <= y)), a = h[i - 1], b = h[i]; return a[0] + (b[0] - a[0]) * (a[1] - y) / ((a[1] - b[1]) || 1); }; R = rad;
        const f = (u, v, s) => { const e = rim - 4 + 4.5 * (Math.abs(((u * 9) % 1 + 1) % 1 - 0.5) * 4 - 1), y = far + (e - far) * (1 - Math.cos(clamp(v) * Math.PI / 2)), q = rad(y) * s; return [q * Math.cos(u * T), y, q * Math.sin(u * T) * DEEP]; }; sheet(part, (u, v) => f(u, v, 1), 72, 14, col, rgb(tones.eggLine)); }
    };
    const tones = JSON.parse(svg.dataset.tones);
    for (const e of svg.querySelectorAll('.ppet [data-3]')) make(e, 'all'); for (const [k, sel] of [['cup', '.bot'], ['lid', '.top']]) for (const e of svg.querySelectorAll(`.pshell${sel} [data-3]`)) make(e, k);
    for (const [c, p] of PET_TAILS[svg.dataset.kind]) { const pts = p.length > 1 ? p : null, col = rgb(tones[c]), edge = rgb(c === 'pop' ? tones.popDark : tones.dark); if (pts) tube(p[0][1] > 30 ? 'all' : 'tail', pts, 4, col, edge); else { const [x, y, z, r] = p[0]; sheet('tail', (u, v) => [x + r * Math.sin(v * Math.PI) * Math.cos(u * T), y + r * Math.cos(v * Math.PI), z + r * Math.sin(v * Math.PI) * Math.sin(u * T)], 16, 10, col, edge); } }
    me.eyes = bodyOf; return done();
  }
  const VS = `attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute vec4 e; uniform mat4 M; uniform vec3 view; uniform mediump float ink; varying vec3 col; varying vec3 nn; varying float z;
void main() { vec4 q = M * vec4(p, 1.0); nn = mat3(M[0].xyz, M[1].xyz, M[2].xyz) * n; float s = sin(view.x), k = cos(view.x); vec2 r = vec2(q.y * k - q.z * s, q.y * s + q.z * k); vec3 m = vec3(nn.x, nn.y * k - nn.z * s, nn.y * s + nn.z * k);
  if (ink > 0.0) { q.x += normalize(m.xy + 1e-5).x * ink * e.w; r.x += normalize(m.xy + 1e-5).y * ink * e.w; r.y -= 1.2 + (1.0 - e.w) * 900.0; } col = ink > 0.0 ? e.rgb : c; nn = m; float w = 1.0 - view.y * r.y / 420.0; z = r.y; gl_Position = vec4(q.x / 90.0, (r.x - 40.0 - 28.0 * w) / 90.0, -r.y / 400.0 * w, w); }`,
  FS = `precision mediump float; varying vec3 col; varying vec3 nn; varying float z; uniform mediump float ink; uniform float solid; void main() { if (ink > 0.0) { gl_FragColor = vec4(col, 1.0); return; } vec3 n = normalize(nn); if (n.z < 0.0) n = -n;
  float l = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.6))), t = smoothstep(0.18, 0.6, l); vec3 lit = col * mix(vec3(0.7, 0.68, 0.8), vec3(1.0), t) + 0.12 * smoothstep(0.93, 0.99, l) + 0.1 * pow(1.0 - n.z, 3.0); gl_FragColor = vec4(mix(col, lit, solid), 1.0); }`;
  function start() {
    gl = gl || cv.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl || gl.isContextLost()) throw new Error('no 3D');
    const P = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    G = { P, v: gl.createBuffer(), i: gl.createBuffer(), u: Object.fromEntries(['M', 'view', 'ink', 'solid'].map(k => [k, gl.getUniformLocation(P, k)])) }; me.fresh();
  }
  me.fresh = () => { mesh = null; me.drawn = ''; };   // (a new egg: a new model)
  // A browser can take a page's 3D away at any time (the computer slept, too much else is open), and may not give it back. The pet is then
  // the drawing again until a new picture works: it's tried a few times, a little longer apart. It must never just be gone.
  function sheetOf() {
    if (cv) { cv.remove(); const x = gl && !gl.isContextLost() && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    const c = cv = me.cv = document.createElement('canvas'); gl = G = null; c.className = 'pet3'; c.hidden = true; c.setAttribute('aria-hidden', 'true'); $('petBox').prepend(c);
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (c === cv) gone(); });
  }
  const gone = () => { G = null; swap(false); again = performance.now() + 400 * 2 ** tries; };
  function retry() { if (++tries > 6) { me.broken = true; return; } again = performance.now() + 400 * 2 ** tries; try { sheetOf(); start(); swap(true); me.d = 1; me.drawn = ''; blank = 0; } catch (e) { swap(false); } }
  function load() { mesh = build($('petBtn').querySelector('svg')); gl.bindBuffer(gl.ARRAY_BUFFER, G.v); gl.bufferData(gl.ARRAY_BUFFER, mesh.V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.I, gl.STATIC_DRAW);
    for (const [k, n, o] of [['p', 3, 0], ['n', 3, 3], ['c', 3, 6], ['e', 4, 9]]) { const a = gl.getAttribLocation(G.P, k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 52, o * 4); } }
  const swap = on => { me.on = on; cv.hidden = !on; $('petBox').classList.toggle('d3', on); if (!on) { const s = $('petBtn').querySelector('.pshadow'); if (s) s.removeAttribute('transform'); } };
  // Flat or solid. `show` is told what the 3D button says; quickly (as the page opens) or by growing out of the page.
  me.show = (on, quick) => {
    me.to = on ? 1 : 0; if (!on) me.tricks = []; if (me.on && gl.isContextLost()) gone(); if (on && !me.on) { try { if (me.broken) throw 0; if (!G) start(); swap(true); me.d = 0; } catch (e) { if (gl && gl.isContextLost()) { tries = 0; gone(); return true; } me.broken = true; swap(false); return false; } }
    if (quick || calm.matches || !on && !me.d) { me.d = me.to; if (!on) swap(false); } me.drawn = ''; return true;
  };
  // What it does when it's happy. Each is a moment of p (0 to 1): `yaw` round and round, `flip` head over heels, `roll` a cartwheel, `hop` how
  // high, `lean`, and `squash` (less than 1 is squashed).
  const TRICKS = {
    twirl: [1150, p => ({ yaw: 2 * T * ease(p), hop: 7 * Math.abs(Math.sin(p * T)), arms: Math.sin(p * Math.PI) })],
    jump: [1000, p => { const a = clamp((p - 0.18) / 0.62), up = 4 * a * (1 - a); return { yaw: 2 * T * ease(a), hop: 34 * up, arms: up, squash: p < 0.18 ? 1 - 0.2 * Math.sin(p / 0.18 * Math.PI) : p > 0.8 ? 1 - 0.16 * Math.sin((p - 0.8) / 0.2 * Math.PI) : 1 + 0.08 * up }; }],
    flip: [1050, p => { const a = clamp((p - 0.18) / 0.64), up = 4 * a * (1 - a); return { flip: T * ease(a), hop: 40 * up, arms: up, squash: p < 0.18 ? 1 - 0.22 * Math.sin(p / 0.18 * Math.PI) : p > 0.82 ? 1 - 0.18 * Math.sin((p - 0.82) / 0.18 * Math.PI) : 1 }; }],
    pirouette: [1900, p => ({ yaw: 4 * T * (1 - (1 - p) ** 2.2), hop: 4 * Math.sin(p * Math.PI), lean: 0.13 * Math.sin(p * Math.PI), arms: 1 - p, squash: 1 + 0.07 * Math.sin(p * Math.PI) })],
    cartwheel: [1100, p => ({ roll: -T * ease(p), hop: 22 * Math.sin(p * Math.PI), arms: Math.sin(p * Math.PI) })],
  };
  me.names = Object.keys(TRICKS); me.rgb = rgb; me.model = () => { const m = mesh || build($('petBtn').querySelector('svg')); return { ...m, eyes: me.eyes }; }; sheetOf();   // (the map's journeys use the same model)
  me.happy = (name, times = 1) => { if (!me.on || !me.to || calm.matches || !pet.me.out) return; if (me.tricks.length > 3) return; for (let i = 0; i < times; i++) me.tricks.push({ name: TRICKS[name] ? name : pick(me.names.filter(n => n !== me.was)), t: 0 }); me.was = me.tricks[me.tricks.length - 1].name; me.spins += times; };
  // One picture: the whole pet's place and turn, and each part's own.
  function draw(q) {
    const w = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!w) return; if (cv.width !== w) cv.width = cv.height = w; if (!mesh) load();
    gl.viewport(0, 0, w, w); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.cullFace(gl.FRONT); gl.useProgram(G.P);
    const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; }, I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], size = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
    const rot = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : ax === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }, all = (...m) => m.reduce(mul, I);
    // (Flat, it's as thin as paper and seen straight on: just the drawing. It fills out from there.)
    const whole = all(size(1, 1, Math.max(0.03, q.d)), move(q.x, q.hop, 0), rot('z', q.bop), move(0, 36, 0), rot('z', q.roll), rot('x', q.flip), rot('z', q.lean), move(0, -36, 0), rot('y', q.yaw)), base = all(whole, size(q.scale / Math.sqrt(q.squash), q.scale * q.squash, q.scale / Math.sqrt(q.squash)));
    const about = (k, m, z = 0) => { const [x, y] = PET_JOINTS[k]; return all(base, move(x, y, z), m, move(-x, -y, -z)); }, eye = (k, still) => { const [x, y, z, , a] = me.eyes[k]; return all(base, move(x, y, z), rot('y', a), size(1, q.blink, 0.55), rot('y', (still ? 0 : q.eye[0]) - a), rot('x', still ? 0 : q.eye[1]), move(-x, -y, -z)); };   // (set into the head, not stuck on it)
    const at = { earL: () => about('earL', rot('z', q.arms * 0.5 + q.ear)), earR: () => about('earR', rot('z', -q.arms * 0.5 - q.ear)), wingL: () => about('wingL', rot('z', -q.arms * 0.9 - q.flap)), wingR: () => about('wingR', rot('z', q.arms * 0.9 + q.flap)), footL: () => about('footL', move(0, q.feet[0], 0)), footR: () => about('footR', move(0, q.feet[1], 0)), tail: () => about('tail', rot('y', q.wag), -28), pupilL: () => eye('pupilL'), pupilR: () => eye('pupilR'), eyeL: () => eye('pupilL', true), eyeR: () => eye('pupilR', true), lid: () => all(whole, q.lid), cup: () => all(whole, q.cup) };
    const hat = 'hat ' + $('petBox').dataset.hat, show = Object.keys(mesh.runs).filter(k => (k === 'lid' ? q.lid : k === 'cup' ? q.cup : q.pet && (!k.startsWith('hat') || k === hat)));
    q.lid = q.lid && q.lid(all, move, rot, size); q.cup = q.cup && q.cup(all, move, rot, size);
    gl.uniform3f(G.u.view, 0.2 * q.d, q.d, 0); gl.uniform1f(G.u.solid, clamp(q.d)); const M = Object.fromEntries(show.map(k => [k, at[k] ? at[k]() : base]));
    for (const ink of [1.8, 0]) { gl.uniform1f(G.u.ink, ink); if (ink) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); for (const k of show) { gl.uniformMatrix4fv(G.u.M, false, M[k]); gl.drawElements(gl.TRIANGLES, mesh.runs[k][1], gl.UNSIGNED_SHORT, mesh.runs[k][0] * 2); } }
    const s = $('petBtn').querySelector('.pshadow'), k = 1 - 0.011 * q.hop; if (s) s.setAttribute('transform', `translate(${(50 * (1 - k)).toFixed(2)} ${(95 * (1 - k)).toFixed(2)}) scale(${k.toFixed(3)})`);
  }
  document.addEventListener('visibilitychange', () => { me.drawn = ''; me.last = 0; looked = 0; });   // (back from behind another window: a fresh picture, and a look at it)
  me.tick = now => {
    if (me.to && !me.on && !me.broken && now > again) retry();
    if (!me.on || !G) return; if (gl.isContextLost()) { gone(); return; } const dt = me.last ? Math.min(100, now - me.last) : 100; if (!me.tricks.length && me.d === me.to && !pet.hatching && dt < 30) return; me.last = now;   // (30 pictures a second are plenty, unless it's up to something; the first is always drawn, or a page that opens in 3D would have no pet)
    const still = calm.matches; if (me.d !== me.to) { me.d = clamp(me.d + (me.to - me.d > 0 ? dt / 650 : -dt / 420)); if (!me.d && !me.to) { swap(false); return; } }
    const u = me.d, d = me.to ? (u < 1 ? 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 : 1) : ease(u);   // (it springs out a little past solid)
    const k = me.tricks[0]; let tr = {}; if (k) { const [ms, f] = TRICKS[k.name]; k.t += dt; if (k.t >= ms) me.tricks.shift(); else tr = f(k.t / ms); }
    const s = now / 1000, dance = dancePlayer.playing && !still && pet.me.out, b = Math.PI * dancePlayer.beat, hatch = pet.hatching && !still ? (now - pet.hatchAt) / 1000 : -1, out = pet.me.out, e = ease(clamp((hatch - 1) / 0.6));
    const shake = out || still ? 0 : hatch >= 0 ? (hatch < 0.9 ? 0.17 * Math.sin(hatch * 21) : 0) : ((s % 4.5) > 3.5 ? 0.15 * Math.sin((s % 4.5 - 3.5) * 12.6) * (4.5 - s % 4.5) : 0), blink = still ? 1 : 1 - 0.92 * Math.max(0, 1 - Math.abs((s % 5.2) - 5.04) / 0.11);
    const q = { d, x: 0, hop: (tr.hop || 0) + (dance && !k ? 5 * Math.abs(Math.sin(b)) : 0), bop: (dance && !k ? -0.087 * Math.sin(b) : 0) + shake * u, roll: tr.roll || 0, flip: tr.flip || 0, lean: tr.lean || 0, yaw: (tr.yaw || 0) + d * ((out ? pet.look[0] * 0.13 : 0.5 * Math.sin(s * 0.5) * (still ? 0 : 1)) + (dance && !k ? 0.3 * Math.sin(b / 2) : 0)), squash: (tr.squash || 1) * (out && !still ? 1 - 0.015 * (1 - Math.cos(s * 1.85)) : 1), scale: out || hatch < 0 ? 1 : 0.35 + 0.65 * (e + 0.25 * Math.sin(e * Math.PI)),
      arms: tr.arms || 0, ear: still ? 0 : 0.05 * Math.sin(s * 1.3) + (dance ? 0.1 * Math.sin(b * 2) : 0), flap: dance ? 0.25 * Math.sin(b * 2) : 0, feet: dance && !k ? [2.5 * Math.max(0, Math.sin(b)), 2.5 * Math.max(0, -Math.sin(b))] : [0, 0], wag: still ? 0 : (dance || k ? 0.5 : 0.18) * Math.sin(s * (dance || k ? 9 : 2.2)), eye: [pet.look[0] / 9.5, pet.look[1] / 9.5], blink, pet: out || hatch > 1,
      lid: out || hatch > 1.75 ? null : (all, move, rot, size) => { const p = clamp((hatch - 1) / 0.7); return p ? all(move(34 * p, 40 + 46 * p, 20 * p), rot('z', -1.9 * p), rot('x', 4 * p), size(1 - p * p, 1 - p * p, 1 - p * p), move(0, -40, 0)) : all(); }, cup: out || hatch > 1.9 ? null : (all, move, rot, size) => { const p = clamp((hatch - 1.4) / 0.5); return all(size(1 + 0.2 * p - p ** 4, 1 - p * 0.98, 1 + 0.2 * p - p ** 4)); } };
    me.now = { yaw: q.yaw, hop: q.hop, d, flip: q.flip, roll: q.roll }; const key = still && [q.yaw, ...q.eye, d, out, cv.clientWidth, $('petBox').dataset.hat].join(); if (!key || key !== me.drawn) { me.drawn = key; draw(q); }
    if (!k && me.d === 1 && !pet.hatching && now - looked > 2500) { looked = now; const c = new Uint8Array(4); gl.readPixels(cv.width >> 1, Math.round(cv.height * 0.285), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); if (c[3] > 100) blank = tries = 0; else if (cv.width && ++blank > 1) gone(); }   // (is there a tummy in the picture?)
  };
  return me;
})();

