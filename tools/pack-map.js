// The map's land, borders and lakes, packed small enough to live in the page (EARTH in src/places/land.js). Run it only to change them:
//   node tools/pack-map.js <folder>
// The folder holds these files from Natural Earth (naturalearthdata.com), which is in the public domain. They're at
// github.com/nvkelso/natural-earth-vector, in geojson/: ne_50m_land, ne_50m_lakes, ne_50m_admin_0_boundary_lines_land,
// ne_50m_admin_1_states_provinces_lines, ne_50m_admin_1_states_provinces and ne_50m_admin_0_countries (.geojson or .json).
// North America is kept finely, then western Europe, Australia and New Zealand, where there are places to dance as well (src/places/world-places.js).
// The rest of the world is rough: it's only there for the look of the globe.
const fs = require('fs'), path = require('path'), dir = process.argv[2];
if (!dir) { console.error('Which folder are the Natural Earth files in?'); process.exit(1); }
const open = n => JSON.parse(fs.readFileSync(['.geojson', '.json'].map(e => path.join(dir, n + e)).find(fs.existsSync), 'utf8')).features;

const STEP = 100;   // places are kept to 1/100 of a degree: about 1 km
const britain = ([x, y]) => y > 49.8 && y < 56.5 && x > -6.5 && x < 1.9, europe = ([x, y]) => y > 35 && y < 60 && x > -11 && x < 20, south = ([x, y]) => y > -48 && y < -10 && x > 112 && x < 179.9;
const near = ([x, y]) => (britain([x, y]) ? 0.018 : europe([x, y]) ? 0.035 : south([x, y]) ? 0.045 : y > 24 && y < 50 && x > -128 && x < -60 ? 0.014 : y > 13 && y < 62 && x > -170 && x < -50 ? 0.05 : y > 50 && x > -170 && x < -20 ? 0.22 : 0.6);
// Only the points that matter for the shape (Douglas and Peucker), looser where the map is rough.
function thin(p) {
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), A = p[a], B = p[b], k = Math.cos(A[1] * Math.PI / 180) || 0.01, dx = (B[0] - A[0]) * k, dy = B[1] - A[1], l = dx * dx + dy * dy; let far = 1, at = 0;
    for (let i = a + 1; i < b; i++) { const x = (p[i][0] - A[0]) * k, y = p[i][1] - A[1], t = l ? Math.max(0, Math.min(1, (x * dx + y * dy) / l)) : 0, d = Math.hypot(x - t * dx, y - t * dy) / near(p[i]); if (d > far) { far = d; at = i; } }
    if (at) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const ring = p => { let far = 0, at = 0; p.forEach((q, i) => { const d = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (d > far) { far = d; at = i; } }); return [...thin(p.slice(0, at + 1)), ...thin(p.slice(at)).slice(1)]; };
const area = p => { let s = 0; for (let i = 0; i < p.length - 1; i++) s += p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1]; return Math.abs(s / 2) * Math.cos(p[0][1] * Math.PI / 180); };
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const number = n => { let v = n < 0 ? -2 * n - 1 : 2 * n, s = ''; while (v > 31) { s += letters[32 | (v & 31)]; v >>= 5; } return s + letters[v]; };
let points = 0;
const pack = lists => lists.map(p => { let x = 0, y = 0, s = ''; for (const q of p) { const a = Math.round(q[0] * STEP), b = Math.round(q[1] * STEP); if (s && a === x && b === y) continue; s += number(a - x) + number(b - y); x = a; y = b; points++; } return s; }).join('.');
const polys = g => (g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(c => c[0]) : []), ways = g => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []);
const inside = ([x, y]) => y > 13 && y < 84 && x > -170 && x < -50;

const land = open('ne_50m_land').flatMap(f => polys(f.geometry)).filter(p => area(p) > (near(p[0]) < 0.05 ? 0.012 : near(p[0]) < 0.1 ? 0.05 : near(p[0]) < 0.3 ? 0.6 : 2.5)).map(ring).filter(p => p.length > 3);
const lakes = open('ne_50m_lakes').filter(f => f.properties.featurecla === 'Lake' || /Reservoir/.test(f.properties.featurecla)).flatMap(f => polys(f.geometry)).filter(p => (inside(p[0]) || europe(p[0])) && area(p) > (p[0][1] < 50 ? 0.09 : 0.35)).map(ring).filter(p => p.length > 3);
const countries = open('ne_50m_admin_0_boundary_lines_land').flatMap(f => ways(f.geometry)).filter(p => inside(p[0]) || p.filter(europe).length > p.length / 2).map(thin);
const states = open('ne_50m_admin_1_states_provinces_lines').filter(f => /^(USA|CAN)$/.test(f.properties.ADM0_A3)).flatMap(f => ways(f.geometry)).map(thin);
const names = open('ne_50m_admin_1_states_provinces').filter(f => /^(US|CA)-/.test(f.properties.iso_3166_2)).map(f => `${f.properties.postal} ${(+f.properties.longitude).toFixed(1)} ${(+f.properties.latitude).toFixed(1)} ${f.properties.name}`).sort();
// Abroad, the countries' own names, which are always written whole: `*` stands where a state has its letters.
const ABROAD = ['AUS', 'AUT', 'BEL', 'CHE', 'CZE', 'DEU', 'DNK', 'ESP', 'FRA', 'GBR', 'IRL', 'ITA', 'NLD', 'NOR', 'NZL', 'POL', 'PRT', 'SWE'];
const lands = open('ne_50m_admin_0_countries').map(f => f.properties).filter(p => ABROAD.includes(p.ADM0_A3)).map(p => `* ${p.LABEL_X.toFixed(1)} ${p.LABEL_Y.toFixed(1)} ${p.NAME_EN}`).sort();
const out = { land: pack(land), lakes: pack(lakes), countries: pack(countries), states: pack(states), names: [...names, ...lands].join('|') };
console.error(`${points} points, ${Math.round(JSON.stringify(out).length / 1024)} KB:`, Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v.length / 102.4) / 10])));
console.log('const EARTH = { step: ' + STEP + ',\n' + Object.entries(out).map(([k, v]) => `  ${k}: '${v}'`).join(',\n') + ' };');
