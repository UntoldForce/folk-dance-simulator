const few = (list, n) => { const from = [...list], out = []; while (out.length < n && from.length) out.push(...from.splice(Math.floor(Math.random() * from.length), 1)); return out; };
const hallPlaceOf = () => HALL_PLACES.find(p => p.hall === settings.hall);
// One of these that it hasn't said lately, if there is one.
const fresh = list => { const s = pick(list.filter(t => !pet.heard.includes(t))) || pick(list.filter(t => t !== pet.lastSaid)) || pick(list); pet.heard = [...pet.heard, s].slice(-14); return s; };
// The time of day, and a few days of the year.
function petDay(d) {
  const h = d.getHours(), day = `${d.getMonth() + 1}/${d.getDate()}`, out = [];
  if (h >= 23 || h < 4) out.push('It’s so late! One more dance? …One more dance.'); else if (h >= 5 && h < 9) out.push('Contra before breakfast! You’re my kind of people.');
  if (d.getDay() === 5 && h >= 17) out.push('It’s Friday night! Somewhere, a band is tuning up.');
  const on = { '12/31': 'New Year’s Eve! I’ve picked my first partner of the year. It’s you.', '1/1': 'Happy New Year! Let’s start with a balance.', '2/14': 'Will you be my valentine? You can also be my neighbor.', '3/14': 'It’s Pi Day! A full swing is two of them.', '10/31': 'Boo! It’s me. In a costume. I’m dressed as me.', '4/1': 'Your shoe’s untied! …April Fool. I can’t see your shoes.' }[day]; if (on) out.push(on, on);
  return out;
}
function petSay(text) {
  pet.lastSaid = text; $('petSay').textContent = text; $('petSay').hidden = false;
  clearTimeout(pet.sayTimer); pet.sayTimer = setTimeout(() => { $('petSay').hidden = true; }, 3000 + text.length * 55);
}
function petClass(...on) { $('petBox').classList.remove('egg', 'hatching', 'out', 'hop'); $('petBox').classList.add(...on); }
const petDraw = () => { $('petBtn').innerHTML = petSvg(pet.me); pet3.fresh(); };
function petShow() {   // draw it as it is now: hidden, an egg, or hatched
  const on = settings.pet; $('petBox').hidden = !on; $('petNew').disabled = !on;
  if (on && !pet.me) { pet.me = petRecall() || newEgg(); petSave(); petDraw(); }
  if (!on) { $('petSay').hidden = true; $('petAbout').textContent = 'Turn it on, and there’s an egg on the floor. Click it to see who’s inside.'; return; }
  if (!pet.hatching) petClass(pet.me.out ? 'out' : 'egg');
  if (!!pet3.to !== petSolid()) pet3.show(petSolid(), true);
  $('petBox').dataset.hat = { mixed: pet.me.hue % 2 ? 'santa' : 'elf' }[settings.hats] || settings.hats;
  $('petBtn').setAttribute('aria-label', pet.me.out ? `${pet.me.name}, the dance-floor pet: click to hear what they think` : 'An egg: click to hatch it');
  $('petBtn').title = pet.me.out ? pet.me.name : 'An egg! Click it…';
  $('petAbout').textContent = pet.me.out ? `${pet.me.name} lives here. Click or tap them to hear what they think of the dance.` : 'There’s an egg in the bottom left corner of the floor. Click or tap it to see who’s inside.';
}
$('petBtn').onclick = () => {
  if (pet.hatching) return;
  if (pet.me.out) { const text = fresh(petLines()); petSay(roleWords(text)); petClass('out'); void $('petBox').offsetWidth; petClass('out', 'hop'); pet3.happy(/twirl/.test(text) ? 'twirl' : ''); return; }
  petClass('hatching'); pet.hatchAt = performance.now(); pet.hatching = setTimeout(() => { pet.hatching = 0; pet.me.out = true; petSave(); petShow(); petSay(`Oh! Hello! I’m ${pet.me.name}! Is that… dancing? I love it already.`); pet3.happy('jump'); }, calm.matches ? 50 : 1900);
};
$('petSay').onclick = () => { $('petSay').hidden = true; };
$('petNew').onclick = () => { clearTimeout(pet.hatching); pet.hatching = 0; pet.me = newEgg(); petSave(); $('petSay').hidden = true; petDraw(); petShow(); };
// A new hall: it looks round and says so. (Only when somebody chooses one, not when the page opens.)
settings.on('hall', () => { if (!settings.pet || !pet.me || !pet.me.out || pet.hatching || !petSolid()) return; const id = settings.hall, say = list => { if (settings.hall !== id) return; petSay(fresh(list)); pet3.happy('jump'); }; if (HALLS[id]) parts.when(`hall-${id}`, () => say(HALLS[id].pet)); else say(PET_PLAIN); });
$('hallAbout').onclick = () => { const at = hallPlaceOf(); if (at) { $('menu').close(); parts.use('map', () => danceMap.about(at.id)); } };
// It goes 3D with the floor, and back. It only says so when somebody presses the button, not each time the page opens.
const petSolid = () => settings.view3d && !$('view3d').disabled;
settings.on('view3d', () => {
  const up = petSolid(); if (!pet.me || !settings.pet || up === !!pet3.to) return; if (!pet3.show(up)) return; if (!$('petBtn').offsetWidth || pet.hatching) return;   // (it can't be seen from Learn)
  const now = performance.now(); pet.flips = [...pet.flips.filter(t => now - t < 12000), now]; const list = !pet.me.out ? PET_EGGY[up ? 'up' : 'down'] : pet.flips.length > 4 ? PET_FRACTAL : up ? PET_UP : PET_DOWN;
  if (pet.flips.length > 4) pet.flips = []; petSay(pick(list.filter(t => t !== pet.lastSaid && !pet.told.includes(t))) || pick(list)); pet.told = [...pet.told, pet.lastSaid].slice(-6); if (up) pet3.happy('twirl');
});
// It can't keep still for its favorite moves, and now and then for no reason at all.
const PET_LOVES = { swing: 'twirl', petronella: 'jump', californiaTwirl: 'twirl', starThrough: 'twirl', ripSnort: 'cartwheel', dosido: 'pirouette', boxTheGnat: 'jump', balanceRing: 'flip', rollAway: 'cartwheel' };
function petCheer() {
  if (!pet3.on || !dancePlayer.playing || !pet.me.out) { pet.call = null; return; } const i = Contra.callIndexAt(floorDance.danced, Math.min(dancePlayer.beat, floorDance.danced.total - 1e-6)); if (i === pet.call) return;
  const first = pet.call == null; pet.call = i; const k = floorDance.danced.calls[i]; if (first || !k || pet3.tricks.length) return; const love = PET_LOVES[k.fig]; if (love && Math.random() < 0.75) pet3.happy(love, k.fig === 'swing' && k.t1 - k.t0 > 7 ? 2 : 1); else if (Math.random() < 0.12) pet3.happy();
}
if (window.ResizeObserver) new ResizeObserver(() => $('petBox').parentElement.classList.toggle('squat', $('petBox').parentElement.clientHeight < 300)).observe($('petBox').parentElement);   // (a low floor: the buttons at the side stand in two columns)
settings.on(['pet', 'hats'], petShow);
for (const ev of ['pointermove', 'pointerdown']) addEventListener(ev, e => { pet.mouse = [e.clientX, e.clientY]; pet.mouseAt = performance.now(); }, { passive: true });
// Its eyes follow the cursor (or the last tap); when that's been still a while, it picks a dancer to watch. It bobs to the beat.
function petTick(now) {
  if (!$('petBox').hidden && pet.me) { petCheer(); pet3.tick(now); }
  if ($('petBox').hidden || !pet.me || !pet.me.out) return;
  if (now - pet.seen > 60) {
    pet.seen = now; let at = now - pet.mouseAt < 6000 ? pet.mouse : null;
    const b = $('petBtn').getBoundingClientRect(); if (!b.width) return;
    if (!at && floorDance.danced.dancers.length) {
      if (now - pet.starAt > 7000 || !floorDance.danced.dancers.some(d => d.id === pet.star)) { pet.star = pick(floorDance.danced.dancers).id; pet.starAt = now; }
      const id = floorDance.dancer || pet.star, s = floor3.on && (floor3.spots || []).find(q => q.id === id), f = (s ? floor3.cv : canvas).getBoundingClientRect(); if (s) at = [f.left + s.x, f.top + s.y]; else { const p = Contra.poseAt(floorDance.danced, id, dancePlayer.beat), v = floorPlace(); at = [f.left + v.X(p.x), f.top + v.Y(p.y)]; }
    }
    const dx = at ? at[0] - (b.left + b.width / 2) : 0, dy = at ? at[1] - (b.top + b.height * 0.55) : 0, d = Math.hypot(dx, dy) || 1, r = Math.min(1, d / 60) * 3.9; pet.to = [dx / d * r, dy / d * r];
  }
  if (!pet.to) return;
  const go = pet.look.map((q, i) => q + (pet.to[i] - q) * 0.22);
  if (!go.every(Number.isFinite)) { pet.look = [0, 0]; return; }
  if (Math.hypot(go[0] - pet.look[0], go[1] - pet.look[1]) > 0.02) { pet.look = go; for (const e of $('petBtn').querySelectorAll('.pupil')) e.setAttribute('transform', `translate(${go[0].toFixed(2)} ${go[1].toFixed(2)})`); }
  const bop = $('petBtn').querySelector('.pbop'), dance = dancePlayer.playing && !calm.matches;
  if (dance) bop.setAttribute('transform', `translate(0 ${(-5 * Math.abs(Math.sin(Math.PI * dancePlayer.beat))).toFixed(2)}) rotate(${(5 * Math.sin(Math.PI * dancePlayer.beat)).toFixed(2)} 50 90)`); else if (pet.danced) bop.removeAttribute('transform');
  pet.danced = dance;
}
petShow();

$('funNote').textContent = holidays(new Date()) ? 'Hats and the pet are out for the holidays, through January 3. Turn them off, or on for good, whenever you like: your choice is remembered on this device.' : 'What you choose here is remembered on this device.';
