// ---------- Themes ----------
// ☰ Menu › Look. The colours are in the CSS ([data-look="…"]); `sky` names what moves behind the page (SKIES).
const LOOKS = [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Match my device'], ['snow', 'Snowy holiday', 'snow'], ['aurora', 'Northern lights', 'aurora'], ['eighties', '80s neon', 'neon'],
  ['stardust', 'Stardust', 'space'], ['goldenrod', 'Goldenrod', 'fireflies'], ['barn', 'Barn dance'], ['autumn', 'Autumn leaves', 'leaves'], ['sea', 'Under the sea', 'bubbles'], ['sunset', 'Sunset'], ['cotton', 'Cotton candy'], ['contrast', 'High contrast']];
const lightDevice = window.matchMedia('(prefers-color-scheme: light)'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
let look = recall('contra.look'); if (!LOOKS.some(l => l[0] === look)) look = 'dark';
function setLook(id, keep) {
  look = id; if (keep) store('contra.look', id);
  const on = LOOKS.find(l => l[0] === id), root = document.documentElement;
  root.setAttribute('data-look', id !== 'auto' ? id : lightDevice.matches ? 'light' : 'dark');
  if (on[2]) root.setAttribute('data-sky', on[2]); else root.removeAttribute('data-sky');
  $('sky').hidden = !on[2]; sky.kind = on[2] || null; sky.bits = null; readTokens();
  for (const b of $('looks').children) { b.setAttribute('aria-checked', String(b.dataset.id === id)); b.tabIndex = b.dataset.id === id ? 0 : -1; }
}
$('looks').innerHTML = LOOKS.map(([id, name]) => `<button type="button" role="radio" data-id="${id}"><span class="swatch" aria-hidden="true">${(id === 'auto' ? ['light', 'dark'] : [id]).map(l => `<span data-look="${l}"><i></i>${id === 'auto' ? '' : '<i></i>'}</span>`).join('')}</span>${name}</button>`).join('');
$('looks').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLook(b.dataset.id, true); });
$('looks').addEventListener('keydown', e => {   // (arrow keys move through the choices, as in any group of radio buttons)
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return;
  e.preventDefault(); e.stopPropagation(); const i = (LOOKS.findIndex(l => l[0] === look) + step + LOOKS.length) % LOOKS.length;
  setLook(LOOKS[i][0], true); $('looks').children[i].focus();
});
if (lightDevice.addEventListener) lightDevice.addEventListener('change', () => { if (look === 'auto') setLook('auto'); });

// What moves behind the page: drawn on one canvas behind everything, about 30 times a second, and only for the themes
// that have it. It keeps still for anyone whose device asks for less motion, or who turns it off in Settings.
const sky = { kind: null, bits: null, last: 0, w: 0, h: 0 }, rnd = (a, b) => a + Math.random() * (b - a), unit = v => Math.max(0, Math.min(1, v));
const SKIES = {
  // Soft snow, and a string of little lights along the top of the page.
  snow: { n: (w, h) => Math.min(120, w * h / 11000), make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(0.8, 3), v: rnd(12, 34), p: rnd(0, 6.3), a: rnd(0.35, 0.9) }),
    draw(g, w, h, dt, T, bits) {
      for (const b of bits) { b.y += b.v * dt; if (b.y > h + 4) { b.y = -4; b.x = rnd(0, w); } g.fillStyle = `rgba(255,255,255,${b.a})`; g.beginPath(); g.arc(b.x + Math.sin(T * 0.6 + b.p) * 10, b.y, b.r, 0, 6.3); g.fill(); }
      const gap = 74, col = ['#ff6b6b', '#ffd45e', '#5fd68b', '#6db7ff', '#f59bea'];
      g.strokeStyle = '#3f6a55'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 1); for (let x = 0; x < w; x += gap) g.quadraticCurveTo(x + gap / 2, 11, x + gap, 1); g.stroke();
      for (let i = 0; i * gap / 2 < w; i++) { const x = i * gap / 2 + gap / 4, on = 0.55 + 0.45 * Math.sin(T * 1.4 + i * 1.9); g.globalAlpha = on; g.fillStyle = col[i % 5]; g.beginPath(); g.ellipse(x, 8.5, 2.6, 3.8, 0, 0, 6.3); g.fill(); g.globalAlpha = on * 0.25; g.beginPath(); g.arc(x, 8.5, 7, 0, 6.3); g.fill(); g.globalAlpha = 1; }
    } },
  // Northern lights: a few curtains of light, each a row of tall soft strips whose tops wave. Drawn small and stretched,
  // which blurs them and keeps it cheap.
  aurora: { small: 6, n: () => 70, make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h * 0.8), p: rnd(0, 6.3) }),
    draw(g, w, h, dt, T, bits) {
      if (!sky.strips) sky.strips = [[110, 231, 183], [80, 200, 230], [176, 120, 240]].map(c => { const q = document.createElement('canvas'); q.width = 1; q.height = 64; const k = q.getContext('2d'), l = k.createLinearGradient(0, 0, 0, 64);
        for (const [at, a] of [[0, 0], [0.25, 0.25], [0.7, 0.55], [0.85, 0.35], [1, 0]]) l.addColorStop(at, `rgba(${c.join()},${a})`); k.fillStyle = l; k.fillRect(0, 0, 1, 64); return q; });
      for (const b of bits) { g.fillStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(T + b.p)})`; g.fillRect(b.x, b.y, 0.5, 0.5); }
      g.globalCompositeOperation = 'lighter';
      sky.strips.forEach((q, i) => { for (let x = 0; x < w; x++) { const u = x / w * 6.3, wave = Math.sin(u * 1.3 + T * 0.11 * (i + 1) + i * 2) + 0.5 * Math.sin(u * 3.1 - T * 0.17 + i);
        g.globalAlpha = 0.5 * (0.55 + 0.45 * Math.sin(u * 2.2 + T * 0.23 + i * 1.7)) * (0.8 + 0.2 * Math.sin(u * 23 + T * 0.5)); g.drawImage(q, x, h * (0.05 + 0.13 * i + 0.09 * wave), 1, h * 0.62); } });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    } },
  // The 1980s: a striped sun going down over a neon grid that rolls slowly toward you.
  neon: { n: () => 0, make: () => ({}),
    draw(g, w, h, dt, T) {
      const y0 = h * 0.6, R = Math.min(w, h) * 0.3, sun = g.createLinearGradient(0, y0 - R, 0, y0); sun.addColorStop(0, '#ffe25c'); sun.addColorStop(1, '#ff3fa4');
      g.globalAlpha = 0.55; g.fillStyle = sun; g.beginPath(); g.arc(w / 2, y0, R, Math.PI, 0); g.fill(); g.globalAlpha = 1;
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) g.fillRect(0, y0 - R * (0.62 - i * 0.115), w, 2 + i * 1.6); g.globalCompositeOperation = 'source-over';
      g.strokeStyle = 'rgba(255,92,200,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y0);
      for (let i = -24; i <= 24; i++) { g.moveTo(w / 2 + i * w * 0.03, y0); g.lineTo(w / 2 + i * w * 0.24, h); }
      for (let i = 0; i < 12; i++) { const z = ((i + T * 0.25 % 1) / 12) ** 2.2; g.moveTo(0, y0 + (h - y0) * z); g.lineTo(w, y0 + (h - y0) * z); } g.stroke();
    } },
  // Deep space (for Nicole): slow clouds of violet, stars that twinkle, constellations that draw themselves and fade, and
  // a ringed planet whose moons keep to their orbits (the near ones quicker, as real moons are). The clouds and the
  // planet are drawn once and kept (sky.space); only what moves is drawn each time.
  space: { n: (w, h) => Math.min(170, w * h / 7500), make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: Math.random() < 0.1 ? rnd(1.3, 2) : rnd(0.4, 1.1), p: rnd(0, 6.3), v: rnd(0.4, 1.6), c: pick(['#ffffff', '#d9c8ff', '#bfe0ff', '#ffd9ec']) }),
    draw(g, w, h, dt, T, bits) {
      const R = Math.max(30, Math.min(w, h) * 0.085), px = w * 0.84, py = Math.max(R * 1.5, h * 0.2), tilt = -0.38;
      if (!sky.space || sky.space.w !== w || sky.space.h !== h) {
        const sheet = (a, b) => { const q = document.createElement('canvas'); q.width = a; q.height = b; return [q, q.getContext('2d')]; }, [cloud, k] = sheet(256, 256), [planet, j] = sheet(Math.ceil(R * 2), Math.ceil(R * 2));
        for (const [x, y, r, c] of [[90, 90, 90, '150,80,255'], [165, 120, 84, '90,70,230'], [125, 170, 80, '225,90,200'], [70, 160, 60, '70,130,240'], [190, 70, 54, '255,140,190']]) { const l = k.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${c},.30)`); l.addColorStop(0.5, `rgba(${c},.11)`); l.addColorStop(1, `rgba(${c},0)`); k.fillStyle = l; k.fillRect(0, 0, 256, 256); }
        const l = j.createRadialGradient(R * 0.6, R * 0.55, R * 0.1, R, R, R * 1.15); l.addColorStop(0, '#e9c9ff'); l.addColorStop(0.45, '#9a63dd'); l.addColorStop(1, '#2a1160');
        j.beginPath(); j.arc(R, R, R - 0.5, 0, 6.3); j.clip(); j.fillStyle = l; j.fillRect(0, 0, 2 * R, 2 * R); j.translate(R, R); j.rotate(tilt);
        for (const [y, t, c] of [[-0.5, 0.13, '#ffd7f0'], [-0.12, 0.2, '#6d3fc0'], [0.3, 0.1, '#ffc7e6'], [0.55, 0.16, '#55309e']]) { j.globalAlpha = 0.3; j.fillStyle = c; j.fillRect(-R, y * R, 2 * R, t * R); }
        const haze = document.createElement('canvas'); haze.width = Math.ceil(w / 12); haze.height = Math.ceil(h / 12);
        sky.space = { w, h, cloud, planet, haze, hazeAt: NaN, at: -1, stars: [], shot: null };
      }
      const S = sky.space;
      // (They drift so slowly that a small copy of them, twice a second, is plenty, stretched over the page.)
      if (!(T - S.hazeAt < 0.5)) { S.hazeAt = T; const z = 1 / 12, m = S.haze.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, S.haze.width, S.haze.height); m.scale(z, z); m.globalCompositeOperation = 'lighter';
        const g = m; for (const [x, y, size, spin] of [[0.2, 0.3, 1.25, 0.006], [0.75, 0.75, 1.4, -0.005], [0.6, 0.1, 0.9, 0.009]]) { const q = Math.max(w, h) * size; g.save(); g.translate(w * x + Math.sin(T * 0.03 + x * 9) * 30, h * y); g.rotate(T * spin); g.globalAlpha = 0.7 + 0.2 * Math.sin(T * 0.12 + x * 7); g.drawImage(S.cloud, -q / 2, -q / 2, q, q); g.restore(); } }
      g.drawImage(S.haze, 0, 0, w, h);
      for (const b of bits) { g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(T * b.v * 0.6 + b.p)); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill();
        if (b.r > 1.3) { g.strokeStyle = b.c; g.lineWidth = 0.6; g.globalAlpha *= 0.5; g.beginPath(); g.moveTo(b.x - 5, b.y); g.lineTo(b.x + 5, b.y); g.moveTo(b.x, b.y - 5); g.lineTo(b.x, b.y + 5); g.stroke(); } }
      // A constellation: a star and its nearest neighbors, joined one line at a time, measured with a faint circle; every 14 seconds another.
      const turn = Math.floor(T / 14), u = T / 14 - turn;
      if (S.at !== turn && bits.length > 8) { S.at = turn; let q = pick(bits); const left = new Set(bits); S.stars = [q]; left.delete(q); while (S.stars.length < 6) { q = [...left].filter(b => Math.hypot(b.x - q.x, b.y - q.y) > 26).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; if (!q) break; S.stars.push(q); left.delete(q); } }
      const drawn = unit(u / 0.4) * (S.stars.length - 1), fade = 0.6 * Math.min(1, (1 - u) / 0.25);
      if (S.stars.length > 1) { g.globalAlpha = fade; g.strokeStyle = '#cdb4ff'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(S.stars[0].x, S.stars[0].y);
        for (let i = 1; i < S.stars.length; i++) { const f = unit(drawn - i + 1), a = S.stars[i - 1], b = S.stars[i]; if (f > 0) g.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); } g.stroke();
        g.lineWidth = 0.7; S.stars.forEach((b, i) => { if (i <= drawn) { g.beginPath(); g.arc(b.x, b.y, 5, 0, 6.3); g.stroke(); } }); }
      // The planet, its orbits drawn like a chart's, and its moons: behind it for the far half of each orbit.
      const orbits = [[1.75, 0, 0], [2.6, 0.32, 0.09, '#ffd9a8'], [3.5, 0.2, 0.13, '#bfe0ff'], [4.6, 0.13, 0.07, '#ffc2dd']], moonAt = ([r, v], i) => { const a = T * v + i * 2.1; return [Math.cos(a) * r * R, Math.sin(a) * r * R * 0.3, Math.sin(a) > 0]; };
      const half = front => { g.save(); g.translate(px, py); g.rotate(tilt);
        orbits.forEach((o, i) => { g.globalAlpha = i ? 0.28 : 0.75; g.strokeStyle = i ? '#cdb4ff' : '#f0d2ff'; g.lineWidth = i ? 0.8 : R * 0.16; g.setLineDash(i > 1 ? [3, 5] : []); g.beginPath(); g.ellipse(0, 0, o[0] * R, o[0] * R * 0.3, 0, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); g.stroke();
          if (i) { const [x, y, near] = moonAt(o, i); if (near === front) { g.globalAlpha = 0.95; g.fillStyle = o[3]; g.beginPath(); g.arc(x, y, o[2] * R, 0, 6.3); g.fill(); } } }); g.setLineDash([]); g.restore(); };
      half(false); g.globalAlpha = 0.92; g.drawImage(S.planet, px - R, py - R); half(true);
      // Now and then, a shooting star.
      if (!S.shot && dt && Math.random() < dt / 11) S.shot = { x: rnd(0.1, 0.7) * w, y: rnd(0, 0.4) * h, t: 0 };
      if (S.shot) { const q = S.shot; q.t += dt; const x = q.x + q.t * 520, y = q.y + q.t * 210, l = g.createLinearGradient(x, y, x - 110, y - 44); l.addColorStop(0, '#fff'); l.addColorStop(1, 'rgba(200,170,255,0)'); g.globalAlpha = Math.max(0, 1 - q.t / 0.9); g.strokeStyle = l; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 110, y - 44); g.stroke(); if (q.t > 0.9) S.shot = null; }
      g.globalAlpha = 1;
    } },
  // Fireflies over a meadow at dusk: each wanders, and glows and dims in its own time.
  fireflies: { n: (w, h) => Math.min(46, w * h / 24000), make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), p: rnd(0, 6.3), v: rnd(0.5, 1.3), r: rnd(1.1, 2.1) }),
    draw(g, w, h, dt, T, bits) {
      if (!sky.glow) { const q = document.createElement('canvas'); q.width = q.height = 32; const k = q.getContext('2d'), l = k.createRadialGradient(16, 16, 0, 16, 16, 16); l.addColorStop(0, 'rgba(255,214,90,.9)'); l.addColorStop(0.3, 'rgba(255,182,18,.35)'); l.addColorStop(1, 'rgba(255,182,18,0)'); k.fillStyle = l; k.fillRect(0, 0, 32, 32); sky.glow = q; }
      for (const b of bits) { b.x += Math.cos(T * 0.5 * b.v + b.p) * 14 * dt; b.y += Math.sin(T * 0.7 * b.v + b.p * 2) * 10 * dt - 3 * dt; if (b.y < -14) { b.y = h + 12; b.x = rnd(0, w); }
        const on = Math.max(0, Math.sin(T * b.v + b.p)) ** 2; if (on < 0.02) continue; const s = b.r * 9; g.globalAlpha = on; g.drawImage(sky.glow, b.x - s, b.y - s, 2 * s, 2 * s); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.7, 0, 6.3); g.fill(); }
      g.globalAlpha = 1;
    } },
  leaves: { n: (w, h) => Math.min(34, w * h / 34000), make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(6, 12), v: rnd(14, 30), p: rnd(0, 6.3), c: ['#c8541d', '#d98a1f', '#b3362b', '#a8792a', '#7f8a2c'][Math.random() * 5 | 0] }),
    draw(g, w, h, dt, T, bits) {
      g.globalAlpha = 0.6;
      for (const b of bits) { b.y += b.v * dt; if (b.y > h + 14) { b.y = -14; b.x = rnd(0, w); } const sw = Math.sin(T * 0.8 + b.p);
        g.save(); g.translate(b.x + sw * 26, b.y); g.rotate(sw * 0.9 + b.p); g.fillStyle = b.c; g.beginPath(); g.moveTo(-b.r, 0); g.quadraticCurveTo(0, -b.r * 0.85, b.r, 0); g.quadraticCurveTo(0, b.r * 0.85, -b.r, 0); g.fill();
        g.strokeStyle = '#5a2d12'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-b.r * 1.35, 0); g.lineTo(b.r * 0.7, 0); g.stroke(); g.restore(); }
      g.globalAlpha = 1;
    } },
  // Bubbles, and now and then a small fish.
  bubbles: { n: (w, h) => Math.min(48, w * h / 24000), make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(2, 9), v: rnd(10, 30), p: rnd(0, 6.3) }),
    draw(g, w, h, dt, T, bits) {
      g.lineWidth = 1.2;
      for (const b of bits) { b.y -= b.v * dt; if (b.y < -12) { b.y = h + 12; b.x = rnd(0, w); } const x = b.x + Math.sin(T * 0.9 + b.p) * 7; g.strokeStyle = 'rgba(150,230,240,.4)'; g.beginPath(); g.arc(x, b.y, b.r, 0, 6.3); g.stroke(); g.fillStyle = 'rgba(220,250,255,.5)'; g.beginPath(); g.arc(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.18, 0, 6.3); g.fill(); }
      [[0.86, 26, '#ffb35c', 9], [0.3, 19, '#f58fb0', 7]].forEach(([at, v, c, r], i) => { const x = (T * v + i * 700) % (w + 400) - 200, y = h * at + Math.sin(T * 0.7 + i) * 14; g.globalAlpha = 0.65; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(x - r * 1.2, y); g.lineTo(x - r * 2.5, y - r * 0.9); g.lineTo(x - r * 2.5, y + r * 0.9); g.fill(); g.fillStyle = '#04222d'; g.beginPath(); g.arc(x + r * 0.8, y - r * 0.2, r * 0.16, 0, 6.3); g.fill(); g.globalAlpha = 1; });
    } },
};
function skyTick(now) {
  const S = SKIES[sky.kind]; if (!S) return;
  const cv = $('sky'), k = S.small || 1, w = Math.max(1, Math.round(innerWidth / k)), h = Math.max(1, Math.round(innerHeight / k)), still = calm.matches || !$('skyMove').checked, fresh = !sky.bits || sky.w !== w || sky.h !== h;
  if (!fresh && (still || now - sky.last < 32)) return;
  if (fresh) { cv.width = sky.w = w; cv.height = sky.h = h; sky.bits = Array.from({ length: S.n(w, h) | 0 }, () => S.make(w, h)); }
  const dt = fresh ? 0 : Math.min(0.1, (now - sky.last) / 1000), g = cv.getContext('2d'); sky.last = now;
  g.clearRect(0, 0, w, h); S.draw(g, w, h, dt, now / 1000 + 40, sky.bits);
}
setLook(look);

