// ---------- The VERY low picture ----------
// For the slowest computers, where even Simple isn't smooth (January 2027, Ryan: "turn off shadows, turn off reflections, and make the shaders as simple as possible"). docs/DESIGN.md, "How fine the picture is".
// A graphics card works once for each corner of each shape, then once for every dot on the screen those shapes cover, and there are far more dots than corners. So here the light is worked out at the corners, and a dot
// is only given its colour. The dancers are made of flat faces, each lit one way, so that looks nearly the same. What goes: shadows, reflections, patterns (cloth is the colour its pattern makes from far away),
// the grain of the floor, bright edges, and the glow round a light. Nobody's shape, place or colours change.
// Each shader is made from the one everybody else uses (SHADERS, a crowd's, or a saved dancer's): the same bodies, put together by the same lines.
const LOWEST = {
  // The light, and what colour a pattern comes to. (`thread`, `dim`: where this shader keeps the second colour, and how faint the dancer is.)
  light: (thread, dim) => `uniform vec3 eye; uniform vec4 fade; uniform vec3 shade; varying vec3 k;
vec3 plainly() { vec3 c = col, pale = mix(col, vec3(0.97, 0.95, 0.9), 0.82), two = ${thread}; if (pk < 0.5) return c; if (pk < 1.5) return c * 0.78; if (pk < 2.5) return mix(c, pale, 0.3); if (pk < 3.5) return mix(c, pale, 0.12); if (pk < 4.5) return mix(c, mix(two, pale, 0.5), 0.2); if (pk < 5.5) return c;
  if (pk > 6.5 && pk < 7.5) return mix(c, two, 0.08); if (pk > 10.5 && pk < 15.5 || pk > 18.5 && pk < 19.5) return mix(c, two, 0.25);
  float down = pt.w < 0.5 ? pt.z : pt.w > 7.5 ? (on > 0.5 ? 0.0 : clamp((0.41 - pt.z) / 0.52, 0.0, 1.0)) : clamp(-pt.z / (pt.w > 3.5 ? 0.82 : 0.5), 0.0, 1.0); if (pk > 16.5 && pk < 17.5) return mix(c, two, smoothstep(0.08, 0.92, down));
  if (pk > 17.5 && pk < 18.5) { float b = floor(down * 6.999); return b < 1.0 ? vec3(0.8, 0.2, 0.22) : b < 2.0 ? vec3(0.9, 0.5, 0.17) : b < 3.0 ? vec3(0.92, 0.77, 0.25) : b < 4.0 ? vec3(0.3, 0.6, 0.3) : b < 5.0 ? vec3(0.2, 0.55, 0.65) : b < 6.0 ? vec3(0.24, 0.35, 0.7) : vec3(0.52, 0.28, 0.6); } return mix(c, two, 0.5); }
void main() { stand(); vec3 n = normalize(nn); if (dot(n, eye - wp) < 0.0) n = -n; float lamp = 0.5 + 0.5 * dot(n, vec3(0.606, -0.371, 0.704)); vec3 light = (vec3(0.33, 0.35, 0.44) + vec3(0.12, 0.13, 0.17) * (0.5 + 0.5 * n.z) + vec3(0.78, 0.7, 0.58) * lamp * lamp) * 0.94 * shade; `,
  dot: 'precision mediump float; varying vec3 k; void main() { gl_FragColor = vec4(k, 1.0); }',
  // One of those shaders, [the corners, the dots], made plain. `skin`: a saved dancer's, who has a picture on them (their face, what's written on their shirt).
  of([corners], skin) {
    const from = 'void main() {'; if (corners.split(from).length !== 2) throw Error('The VERY low picture can’t be made: a shader in SHADERS has changed shape');
    const v = corners.replace(/varying (\w+) (\w+);/g, (all, kind, name) => (skin && name === 'pic' ? all : `${kind} ${name};`)).replace(from, 'void stand() {'), own = /vec3 thr;/.test(v), dim = /float faint;/.test(v) ? 'faint' : 'fade.a';
    return [`${v}\n${own ? '' : 'uniform vec3 T[2];'} ${skin ? 'varying vec3 lit;' : ''} ${this.light(own ? 'thr' : 'on > 0.5 ? T[0] : T[1]', dim)} k = mix(plainly() * light, fade.rgb, ${dim});${skin ? ' lit = light * (1.0 - fade.a);' : ''} }`,
      skin ? 'precision mediump float; varying vec3 k; varying vec3 lit; varying vec2 pic; uniform sampler2D skin; void main() { vec4 t = texture2D(skin, pic) * step(0.0, pic.x); gl_FragColor = vec4(k * (1.0 - t.a) + t.rgb * lit, 1.0); }' : this.dot];
  },
  // The floor: one colour, going over to the page's own at its edges (or a little darker beside the set, in a hall). Its corners are 4 × 4 places: the edges of the floor, and of the set.
  floor: [`attribute vec2 p; uniform mat4 VP; uniform vec4 box; uniform vec4 set; uniform vec2 plank; uniform vec3 wood; uniform vec3 back; varying vec3 k;
void main() { vec2 q = vec2(p.x < 0.5 ? box.x : p.x < 1.5 ? set.x : p.x < 2.5 ? set.z : box.z, p.y < 0.5 ? box.y : p.y < 1.5 ? set.y : p.y < 2.5 ? set.w : box.w); bool in1 = p.x > 0.5 && p.x < 2.5 && p.y > 0.5 && p.y < 2.5; vec3 c = wood * 0.95; k = in1 ? c : mix(back, back * c, plank.y); gl_Position = VP * vec4(q, 0.0, 1.0); }`, null],
  places: () => { const v = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) v.push(i, j, i + 1, j, i + 1, j + 1, i, j, i + 1, j + 1, i, j + 1); return new Float32Array(v); },
  // A small light: just the bulb, with nothing round it.
  spark: () => { const from = 'gl_PointSize = clamp(w, 1.5, 140.0);'; if (!SHADERS.spark[0].includes(from)) throw Error('The VERY low lights can’t be made: SHADERS.spark has changed'); return [SHADERS.spark[0].replace(from, 'gl_PointSize = clamp(star > 0.5 ? w * 0.6 : w * 0.14, 1.0, 16.0);').replace('varying float star;', 'float star;'), LOWEST.dot]; },
};
LOWEST.floor[1] = LOWEST.dot;
