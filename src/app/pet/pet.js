// ---------- The dance-floor pet ----------
// Ryan: an egg in the corner of the floor; click it and out comes a pet in a random colour, who watches the cursor and
// has something to say about the dance when it's clicked. Which pet is in the egg is settled when the egg is laid, and it's
// remembered on this device ("contra.pet") until a new egg is asked for in ☰ Menu › Fun.
const PET_KINDS = ['bunny', 'cat', 'bear', 'dragon', 'chick', 'sprout'], PET_COATS = ['plain', 'spots', 'stripes', 'socks'];
const PET_NAMES = ['Dosey', 'Petronella', 'Allie Mande', 'Sashay', 'Twirl', 'Jig', 'Reel', 'Fiddle', 'Waltz', 'Biscuit', 'Promenade', 'Swingles', 'Hey-Hey', 'Contra Bella', 'Button', 'Chorus', 'Pickle', 'Mad Robin', 'Becket', 'Figgy', 'Hornpipe', 'Noodle', 'Gnat', 'Rosin'];
const pick = list => list[Math.floor(Math.random() * list.length)];
const pet = { me: null, hatching: 0, lastSaid: '', sayTimer: 0, mouse: null, mouseAt: -1e9, look: [0, 0], star: null, starAt: 0, seen: 0, hatchAt: 0, call: null, flips: [], told: [], heard: [] };
const newEgg = () => ({ hue: Math.floor(Math.random() * 360), hue2: 40 + Math.floor(Math.random() * 280), kind: pick(PET_KINDS), coat: pick(PET_COATS), name: pick(PET_NAMES), out: false });
function petRecall() {   // (only what a pet can be: anything else saved there is a new egg)
  try { const m = JSON.parse(recall('contra.pet')); if (m && Number.isFinite(m.hue) && Number.isFinite(m.hue2) && PET_KINDS.includes(m.kind) && PET_COATS.includes(m.coat) && PET_NAMES.includes(m.name)) return { ...m, out: m.out === true }; } catch (e) { /* a new egg */ }
  return null;
}
const petSave = () => store('contra.pet', JSON.stringify(pet.me));

// The pet and its egg are one drawing; the classes egg, hatching and out (see the CSS) say how much of it shows.
function petSvg(m) {
  const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`, coat = hsl(m.hue, 72, 68), dark = hsl(m.hue, 48, 42), pale = hsl(m.hue, 80, 89), pop = hsl(m.hue + m.hue2, 75, 66), popDark = hsl(m.hue + m.hue2, 50, 42);
  const line = `stroke="${dark}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`, pair = f => f(1) + f(-1), mx = (s, x) => 50 + s * x;
  const top = {
    bunny: pair(s => `<path d="M${mx(s, 9)} 32 C${mx(s, 4)} 8 ${mx(s, 14)} -10 ${mx(s, 20)} -8 C${mx(s, 30)} -5 ${mx(s, 27)} 20 ${mx(s, 23)} 36Z" fill="${coat}" ${line} data-3="puff 6 0 ear${s > 0 ? 'R' : 'L'}"/><path d="M${mx(s, 14)} 26 C${mx(s, 11)} 10 ${mx(s, 16)} 0 ${mx(s, 19)} 0 C${mx(s, 23)} 2 ${mx(s, 21)} 18 ${mx(s, 19)} 28Z" fill="${pop}" data-3="puff 3 4 ear${s > 0 ? 'R' : 'L'}"/>`),
    cat: pair(s => `<path d="M${mx(s, 10)} 26 L${mx(s, 27)} 4 L${mx(s, 33)} 38Z" fill="${coat}" ${line} data-3="puff 6 2 ear${s > 0 ? 'R' : 'L'}"/><path d="M${mx(s, 17)} 25 L${mx(s, 25)} 13 L${mx(s, 28)} 32Z" fill="${pop}" data-3="puff 3 6 ear${s > 0 ? 'R' : 'L'}"/>`),
    bear: pair(s => `<circle cx="${mx(s, 25)}" cy="24" r="11" fill="${coat}" ${line} data-3="ball 6 0 ear${s > 0 ? 'R' : 'L'}"/><circle cx="${mx(s, 25)}" cy="24" r="5.5" fill="${pop}" data-3="ball 3 4.5 ear${s > 0 ? 'R' : 'L'}"/>`),
    dragon: pair(s => `<path d="M${mx(s, 11)} 26 Q${mx(s, 13)} 10 ${mx(s, 24)} 6 Q${mx(s, 24)} 20 ${mx(s, 22)} 31Z" fill="${pop}" stroke="${popDark}" stroke-width="2.5" stroke-linejoin="round" data-3="puff 5 0"/><path d="M${mx(s, 33)} 60 Q${mx(s, 52)} 38 ${mx(s, 49)} 60 Q${mx(s, 47)} 70 ${mx(s, 34)} 72Z" fill="${pop}" stroke="${popDark}" stroke-width="2.5" stroke-linejoin="round" data-3="puff 2.5 -12 wing${s > 0 ? 'R' : 'L'}"/>`),
    chick: `<path d="M50 24 Q40 14 44 4 Q51 10 50 22 Q50 8 60 6 Q60 18 50 24Z" fill="${pop}" stroke="${popDark}" stroke-width="2.5" stroke-linejoin="round" data-3="puff 4 0"/>` + pair(s => `<path d="M${mx(s, 33)} 56 Q${mx(s, 47)} 62 ${mx(s, 40)} 76 Q${mx(s, 34)} 76 ${mx(s, 31)} 70Z" fill="${coat}" ${line} data-3="puff 9 0 wing${s > 0 ? 'R' : 'L'}"/>`),
    sprout: `<path d="M50 26 Q49 14 50 10" fill="none" stroke="${popDark}" stroke-width="3" stroke-linecap="round" data-3="wire 1.6 0"/><path d="M50 12 Q36 12 32 0 Q47 -3 50 12Z M50 12 Q64 12 68 0 Q53 -3 50 12Z" fill="${pop}" stroke="${popDark}" stroke-width="2.5" stroke-linejoin="round" data-3="puff 2.5 0"/>`,
  }[m.kind];
  const marks = { plain: '', spots: [[26, 44, 5], [76, 52, 6], [70, 34, 3.5], [23, 64, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${pop}" opacity=".75" data-3="skin 0.5 both"/>`).join(''),
    stripes: `<g fill="none" stroke="${pop}" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M50 22v9M41 24l2 7M59 24l-2 7M17 58l8 2M83 58l-8 2M18 69l8 0M82 69l-8 0" data-3="seam 1.6 both"/></g>`,
    socks: '' }[m.coat], feet = m.coat === 'socks' ? pop : coat;
  const face = m.kind === 'chick' ? '<path d="M44 59 L56 59 L50 67Z" fill="#ffb02e" stroke="#a8640a" stroke-width="2" stroke-linejoin="round" data-3="puff 7 33"/>'
    : `<path d="M47 58.5h6l-3 3.5z" fill="${dark}" data-3="puff 2 33"/><path d="M50 62 Q50 67 44.5 66.5 M50 62 Q50 67 55.5 66.5" fill="none" stroke="${dark}" stroke-width="2.2" stroke-linecap="round" data-3="seam 1"/>` + (m.kind === 'cat' ? `<path d="M28 60l-13-2M28 64l-12 3M72 60l13-2M72 64l12 3" stroke="${dark}" stroke-width="1.6" stroke-linecap="round" data-3="wire 0.7 27"/>` : m.kind === 'bunny' ? '<rect x="47.4" y="66" width="5.2" height="4.6" rx="1" fill="#fff" data-3="puff 1.5 32"/>' : '');
  const hat = { santa: '<path d="M27 25 Q34 -8 62 0 Q78 4 80 19 Q68 9 71 26Z" fill="#d8232f" stroke="#8d1019" stroke-width="2" data-3="puff 21 0"/><rect x="22" y="20" width="55" height="10" rx="5" fill="#fff" stroke="#c4ccd4" data-3="ring"/><circle cx="80" cy="21" r="6" fill="#fff" stroke="#c4ccd4" data-3="ball 6 6"/>',
    elf: '<path d="M28 25 Q40 -4 66 -8 Q62 8 72 25Z" fill="#1f9a4c" stroke="#0f5c2b" stroke-width="2" data-3="puff 20 0"/><path d="M24 22l7 8 6-7 6 7 7-7 7 7 6-7 6 7 7-8v-4H24z" fill="#d8232f" stroke="#8d1019" stroke-width="1.5" stroke-linejoin="round" data-3="zig"/><circle cx="67" cy="-8" r="4.5" fill="#ffd24a" stroke="#8a6410" data-3="ball 4.5 0"/>',
    party: `<path d="M34 26 L50 -10 L66 26Z" fill="${popDark}" stroke="#fff" stroke-width="1.5" data-3="spin"/><path d="M40 13l14 7M45 1l12 7" stroke="#ffd24a" stroke-width="3" data-3="band"/><circle cx="50" cy="-10" r="5" fill="#ffd24a" data-3="ball 5 0"/>` };
  const zig = 'L78 52 L69 60 L60 51 L50 60 L40 51 L31 60 L22 52', egg = hsl(m.hue, 60, 88), eggLine = hsl(m.hue, 35, 52);
  const dots = [[36, 34, 5], [60, 28, 4], [66, 44, 5.5], [44, 47, 3.5], [30, 70, 5], [52, 76, 6], [70, 68, 4.5]], dot = f => dots.filter(f).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${pop}" opacity=".8" data-3="skin 0.5 both"/>`).join('');
  return `<svg viewBox="0 -14 100 114" aria-hidden="true" data-kind="${m.kind}" data-tones='${JSON.stringify({ coat, dark, pale, pop, popDark, egg, eggLine })}'>
    <ellipse class="pshadow" cx="50" cy="95" rx="30" ry="4" fill="#000" opacity=".18"/>
    <g class="ppet"><g class="pbop">${top}
      <ellipse class="pfoot a" cx="36" cy="91" rx="9" ry="5.5" fill="${feet}" ${line} data-3="ball 13 12 footL"/><ellipse class="pfoot b" cx="64" cy="91" rx="9" ry="5.5" fill="${feet}" ${line} data-3="ball 13 12 footR"/>
      <path d="M50 22 C74 22 85 42 85 62 C85 82 70 91 50 91 C30 91 15 82 15 62 C15 42 26 22 50 22Z" fill="${coat}" ${line} data-3="spin"/>${marks}
      <ellipse cx="50" cy="75" rx="19" ry="13" fill="${pale}" data-3="skin 0.7"/><ellipse cx="27" cy="61" rx="5" ry="3.2" fill="#ff7d96" opacity=".6" data-3="skin 0.8"/><ellipse cx="73" cy="61" rx="5" ry="3.2" fill="#ff7d96" opacity=".6" data-3="skin 0.8"/>
      <g class="peyes"><circle cx="37" cy="49" r="9.5" fill="#fff" stroke="${dark}" stroke-width="1.5" data-3="eye"/><circle cx="63" cy="49" r="9.5" fill="#fff" stroke="${dark}" stroke-width="1.5" data-3="eye"/>
        ${[37, 63].map(x => `<g class="pupil"><circle cx="${x}" cy="49" r="5.6" fill="#1d1a26" data-3="pupil 0.3"/><circle cx="${x + 1.9}" cy="47" r="2" fill="#fff" data-3="pupil 0.6"/><circle cx="${x - 2}" cy="51" r="1" fill="#fff" opacity=".8" data-3="pupil 0.6"/></g>`).join('')}</g>
      ${face}${Object.keys(hat).map(k => `<g class="phat ${k}">${hat[k]}</g>`).join('')}</g></g>
    <g class="pshell bot"><path d="M22 52 C20 80 32 94 50 94 C68 94 80 80 78 52 ${zig}Z" fill="${egg}" stroke="${egg}" stroke-width="1" data-3="shell"/>${dot(d => d[1] > 60)}<path d="M22 52 C20 80 32 94 50 94 C68 94 80 80 78 52" fill="none" stroke="${eggLine}" stroke-width="2.5"/></g>
    <g class="pshell top"><path d="M22 52 C24 28 36 12 50 12 C64 12 76 28 78 52 ${zig}Z" fill="${egg}" stroke="${egg}" stroke-width="1" data-3="shell"/>${dot(d => d[1] < 50)}<path d="M22 52 C24 28 36 12 50 12 C64 12 76 28 78 52" fill="none" stroke="${eggLine}" stroke-width="2.5"/><path class="pcrack" d="M22 52 ${zig.split(' L').reverse().map(q => 'L' + q.replace('L', '')).join(' ')}" fill="none" stroke="${eggLine}" stroke-width="2.5" stroke-linejoin="round"/></g></svg>`;
}

