// ----- The ship, the sea and the sky, as plain as can be: for VERY low graphics (render/3d/lowest.js says why) -----
// As there, the light is worked out at the corners of things, and each dot on the screen is only given its colour. The sea has its swells, but no foam, ripples, wake, or anything reflected in it; the sky has no clouds;
// the ship has no planks or seams. Her painted stern and her flags are still there. The same numbers go in as for SEA_SHADERS.
const LOWEST_SEA = () => {
  const dot = 'precision mediump float; varying vec3 k; void main() { gl_FragColor = vec4(k, 1.0); }', one = (s, a, b) => { if (s.split(a).length !== 2) throw Error('The VERY low sea can’t be made: ‘' + a.slice(0, 40) + '’ has changed'); return s.replace(a, b); }, loose = s => s.replace(/varying (vec2|vec3|vec4|float) /g, '$1 '), HAZE = 'vec3(0.93, 0.68, 0.5)', sun = `const vec3 SUN = ${GL3(SEA_SUN)};`, high = SEA_GL.head.slice(0, SEA_GL.head.indexOf('const vec3 SUN'));
  const { sky, sea, ship, rope, life, drop } = SEA_SHADERS;
  return {
    sky: [sky[0], `${high} varying vec3 d; void main() { float h = d.z * inversesqrt(dot(d, d)); gl_FragColor = vec4(mix(${HAZE}, vec3(0.3, 0.45, 0.68), clamp(h * 1.7, 0.0, 1.0)), 1.0); }`],
    sea: [`varying vec3 k; uniform vec3 eye; ${one(loose(sea[0]), 'void main() {', `${sun}\nvoid main() {`).replace(/\}\s*$/, '')} float l = length(eye - w), up = clamp((eye.z - w.z) / l, 0.0, 1.0); vec3 n = normalize(vec3(-g * keep, 1.0));
  k = mix(vec3(0.06, 0.2, 0.28) + vec3(0.05, 0.16, 0.16) * o.z * keep + vec3(0.5, 0.32, 0.18) * max(dot(n, SUN), 0.0), ${HAZE}, max(pow(1.0 - up, 6.0) * 0.55, 1.0 - exp(-l * 0.0022))); }`, dot],
    // (st: where on the painting, and how much of it: 0 none, 1 or 2 all. A window is still cut through whatever's between you and the dancers.)
    ship: [`varying vec3 k; varying vec3 pic; varying vec3 wp; uniform vec3 eye; ${sun} ${one(loose(ship[0]).replace('vec3 wp;', ''), 'void main() {', 'void stand() {')}
void main() { stand(); float m = st.z; vec3 n = normalize(nn); if (dot(n, eye - wp) < 0.0) n = -n; bool cloth = m > 3.5 && m < 4.5 || m > 5.5 && m < 6.5, glow = m > 6.5 && m < 8.5; float s = dot(n, SUN), up = 0.5 + 0.5 * n.z;
  vec3 l = glow ? vec3(1.0) : cloth ? vec3(0.58, 0.6, 0.67) * (0.75 + 0.25 * up) + vec3(0.8, 0.52, 0.28) * (0.42 + 0.58 * abs(s)) : mix(vec3(0.5, 0.52, 0.54), vec3(0.76, 0.78, 0.88), up) + vec3(0.9, 0.58, 0.3) * max(s, 0.0); if (m > 10.5) l *= 0.5; bool art1 = m > 4.5 && m < 6.5;
  k = art1 ? min(l, 1.0) : min(col * l, 1.0); pic = vec3(st.xy, art1 ? (m < 5.5 ? 2.0 : 1.0) : 0.0); }`,
      `${high} varying vec3 k; varying vec3 pic; varying vec3 wp; uniform vec3 eye; uniform sampler2D art; ${SEA_GL.away} void main() { if (away(wp)) discard; vec4 t = texture2D(art, pic.xy); if (pic.z > 1.5 && t.a < 0.5) discard; gl_FragColor = vec4(pic.z > 0.5 ? t.rgb * k : k, 1.0); }`],
    rope,
    life: [`varying vec3 k; uniform vec3 eye; uniform float haze; ${sun} ${one(loose(life[0]), 'void main() {', 'void stand() {')}
void main() { stand(); vec3 n = normalize(nn); if (dot(n, eye - wp) < 0.0) n = -n; k = mix(min(col * (mix(vec3(0.36, 0.42, 0.48), vec3(0.66, 0.69, 0.8), 0.5 + 0.5 * n.z) + vec3(1.0, 0.66, 0.36) * max(dot(n, SUN), 0.0)), 1.0), ${HAZE}, haze * (1.0 - exp(-length(eye - wp) * 0.0009))); }`, dot],
    drop: [drop[0], 'precision mediump float; varying vec4 k; varying float soft; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float a = max(1.0 - dot(q, q), 0.0); gl_FragColor = vec4(k.rgb, k.a * a); }'],
  };
};
