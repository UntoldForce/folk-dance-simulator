// Checks the three classes the app keeps itself in, without a browser: Settings (src/app/settings/settings.js), Player (src/app/floor/player.js) and
// FloorDance (src/app/floor/floor-dance.js).
// Run: node tests/classes.js
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const { Settings, Player, FloorDance } = new Function(html.match(/<script id="classes">([\s\S]*?)<\/script>/)[1] + '\nreturn { Settings, Player, FloorDance };')();
let failures = 0; const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, throws = fn => { try { fn(); return false; } catch (e) { return true; } };

// ----- Settings -----
{
  const songs = ['reel'], facts = { hats: { start: false }, hall: { start: 'plain', among: ['plain', 'nelson'] }, lines: { start: () => 2, among: [1, 2, 3] }, tempo: { start: 108, min: 40, max: 200, step: 1 }, trail: { start: 3, min: 0, max: 8, step: 0.5 }, tune: { start: 'reel', among: () => songs }, hands: { start: true, key: 'old.hands' } };
  const open = (kept = {}) => { const s = new Settings(facts, { read: k => (k in kept ? kept[k] : null), write: (k, v) => { kept[k] = v; } }); s.kept = kept; return s; };
  let s = open();
  check(same(s.all(), { hats: false, hall: 'plain', lines: '2', tempo: '108', trail: '3', tune: 'reel', hands: true }) && s.lines === 2 && s.tempo === 108, 'a first visit: every setting where it starts, and numbers are numbers');
  check(same(s.kept, {}), 'nothing is remembered until somebody chooses');
  s.set('hall', 'nelson'); s.set('lines', '3'); s.set('hats', true); s.set('hands', false); s.set('tempo', '96');
  check(s.hall === 'nelson' && s.lines === 3 && s.tempo === 96 && same(s.kept, { 'contra.set.hall': 'nelson', 'contra.set.lines': '3', 'contra.set.hats': 'on', 'old.hands': 'off', 'contra.set.tempo': '96' }), 'a choice is remembered, under the name it always had');
  check(same(open(s.kept).all(), s.all()), 'the next visit is as this one was left');
  check(same(open({ 'contra.set.hall': 'atlantis', 'contra.set.lines': '9', 'contra.set.tempo': 'fast', 'contra.set.hats': 'maybe', 'contra.set.trail': '' }).all(), open().all()), 'nonsense that was remembered is passed over');
  check(!s.set('hall', 'atlantis') && !s.set('lines', 9) && !s.set('hats', 'yes') && !s.set('moon', 1) && s.hall === 'nelson' && s.lines === 3 && s.hats === true, 'a setting can’t be what it can’t be');
  check(throws(() => { s.hall = 'plain'; }) && s.hall === 'nelson', 'there’s one way to change a setting');
  s.set('tempo', ''); check(s.tempo === 108, 'a number box left empty is back where it starts');

  s = open(); const heard = []; s.on('hall', () => heard.push('hall ' + s.hall)); s.on(['lines', 'tempo'], () => heard.push(`floor ${s.lines} ${s.tempo}`)); s.follow('trail', () => heard.push('trail ' + s.trail)); s.on('trail', () => heard.push('trail kept'));
  s.set('hall', 'nelson'); s.set('hall', 'atlantis'); check(same(heard.splice(0), ['hall nelson']), 'whoever asked is told once it’s set, and only if it is');
  s.forNow('trail', '4.5'); s.forNow('trail', 5); check(s.trail === 5 && same(heard.splice(0), ['trail 4.5', 'trail 5']) && !('contra.set.trail' in s.kept), 'while a slider moves, only its followers hear, and nothing is remembered');
  s.set('trail', 5); check(same(heard.splice(0), ['trail 5', 'trail kept']) && s.kept['contra.set.trail'] === '5', 'when it’s let go, everyone does, and it is');
  check(s.setAll({ tempo: 120, lines: '1', hall: 'plain', trail: 'long', moon: 1 }) === 3 && same(heard.splice(0), ['hall plain', 'floor 1 120']) && s.trail === 5, 'several at once: each listener is told once, when they’re all in place');
  s.forNow('hats', true); s.restore('hats'); s.set('hats', false); s.forNow('hats', true); s.restore('hats'); check(s.hats === false, 'back to what’s remembered');

  s = open({ 'contra.set.tune': 'mine' }); check(s.tune === 'reel', 'one of your own tunes can’t play until it’s been fetched'); songs.push('mine'); check(s.restore('tune') && s.tune === 'mine' && s.kept['contra.set.tune'] === 'mine', 'and it does once it’s here');
  check(s.fits('tempo', 96) && s.fits('tempo', '96') && s.fits('trail', '2.5') && s.fits('hats', true) && s.fits('hall', 'nelson'), 'good values from a file fit');
  const bad = [['tempo', 500], ['tempo', 39], ['tempo', 96.5], ['tempo', ''], ['tempo', 'fast'], ['tempo', null], ['tempo', [96]], ['trail', 2.3], ['hats', 'on'], ['hats', 1], ['hall', 'atlantis'], ['hall', true], ['lines', '02'], ['constructor', 1], ['moon', 1]].filter(([k, v]) => s.fits(k, v));
  check(!bad.length, `bad ones don’t${bad.length ? ': ' + JSON.stringify(bad) : ''}`);
}

// ----- The player -----
{
  const at = (o = {}) => { const w = { speed: 2, count: 0, span: null, sound: null, heard: [], ...o }, p = new Player({ beatsPerSecond: () => w.speed, countIn: () => w.count, span: () => w.span || [0, p.total], soundClock: () => w.sound }); for (const k of ['play', 'pause', 'seek', 'again']) p.on(k, x => w.heard.push(x === undefined ? k : `${k} ${x}`)); p.load(64); return { p, w }; };
  // Frames from one time to another, 20 milliseconds apart. The sound's clock goes with them, once it's on.
  const run = ({ p, w }, from, to) => { for (let t = from + 20; t <= to; t += 20) { if (w.sound != null) w.sound += 0.02; p.tick(t); } };
  let q = at(); q.p.tick(1000); check(q.p.beat === 0 && !q.p.playing, 'it waits to be played');
  q.p.play(1000); run(q, 1000, 2000); check(near(q.p.beat, 2) && q.p.playing, 'a second at two beats a second is two beats');
  q.w.speed = 1; run(q, 2000, 3000); check(near(q.p.beat, 3), 'a new speed is used from the next frame');
  q.p.pause(); run(q, 3000, 4000); check(near(q.p.beat, 3) && !q.p.playing, 'paused, it stays where it is');
  q.p.play(9000); q.p.tick(9020); check(near(q.p.beat, 3.02), 'and goes on from there, however long it waited'); q.p.tick(15000); check(near(q.p.beat, 3.12), 'a page that was asleep doesn’t leap ahead');
  check(same(q.w.heard, ['play 0', 'pause', 'play 0']), 'it tells of each'); check(throws(() => { 'use strict'; q.p.beat = 5; }), 'nobody else can move the beat');

  q = at(); q.p.seek(70); check(q.p.beat === 64, 'never past the end'); q.p.seek(-3); check(q.p.beat === 0, 'nor before the beginning');
  q.p.seek(10.4); q.p.play(0); q.p.forward(); check(q.p.beat === 11 && !q.p.playing, 'forward: on to the next beat, and stops'); q.p.forward(); q.p.back(); q.p.back(); check(q.p.beat === 10, 'and back');
  q.p.seek(10.4); q.p.back(); check(q.p.beat === 10, 'back from the middle of a beat goes to its start');
  q.p.seek(60); q.p.load(32); check(q.p.beat === 32, 'a shorter dance: no further than its end'); q.w.heard.length = 0; q.p.rewind(); check(q.p.beat === 0 && q.w.heard.join() === 'seek', 'a new dance is from the top, and the band hears of it');

  q = at({ span: [16, 24] }); q.p.seek(23.9); q.p.play(0); q.w.heard.length = 0; run(q, 0, 100); check(near(q.p.beat, 16.1) && same(q.w.heard, ['again 8']), 'round and round a stretch, saying so');
  q = at(); q.p.load(0); q.p.play(0); run(q, 0, 500); check(q.p.beat === 0, 'an empty dance has nothing to play');

  q = at({ count: 4, sound: 7 }); q.p.play(0); check(same(q.w.heard, ['play 4']) && near(q.p.lead, 4.2), 'four potatoes first, and a moment for the sound');
  run(q, 0, 1000); check(q.p.beat === 0 && near(q.p.lead, 2.24, 0.05), 'the dancers wait while the band counts'); run(q, 1000, 3000); check(q.p.lead === 0 && near(q.p.beat, 1.76, 0.05), 'and start as the count ends, by the sound’s own clock');
  q = at({ count: 4 }); q.p.play(0); run(q, 0, 1400); check(near(q.p.lead, 4.2) && q.p.beat === 0, 'no sound yet: it waits for it'); run(q, 1400, 5000); check(q.p.lead === 0 && q.p.beat > 0, 'though not for ever');
  q = at({ count: 4 }); q.p.play(0); q.p.seek(20); check(q.p.lead === 0 && q.p.beat === 20, 'moving on skips the count'); q.p.pause(); q.p.play(100); check(q.p.lead === 0, 'and there’s none from the middle');
  q = at({ count: 4 }); q.p.play(0); q.p.pause(); check(q.p.lead === 0 && !q.p.playing, 'pausing during the count ends it');
}
// ----- The dance on the floor -----
{
  // (A made-up engine: the words are the couples who dance, and the first of them.)
  const f = new FloorDance({ read: text => ({ text: text.trim(), dance: { title: text.trim(), formation: 'improper', progression: 1 } }),
    dance: d => { if (d.title === 'bad') throw new Error('no'); d.formation = 'becketCCW'; return { dancers: [...d.title].map(c => ({ id: 'L' + c, couple: c })), total: 64 }; } });
  const heard = []; for (const w of ['dance', 'follow', 'rated']) f.on(w, () => heard.push(`${w} ${f.run} ${f.couple} ${f.dancer} ${f.ratings === undefined ? 'soon' : f.ratings && f.ratings.flow}`));
  f.read(' abc ');
  check(f.text === 'abc' && f.written.title === 'abc' && f.danced.dancers.length === 3 && same(heard.splice(0), ['dance 1 null null soon']), 'a dance is read, tidied and worked out, and whoever asked is told once it’s all in place');
  check(f.said.formation === 'improper' && f.written.formation === 'becketCCW', 'what the card said is kept, beside what the dancing showed');
  f.follow('b', 'Lb'); f.follow('c'); check(same(heard.splice(0), ['follow 1 b Lb soon', 'follow 1 c null soon']), 'one place says who’s followed: a couple, and which of them if one was chosen');
  f.rate(1, { level: 2, ratings: { flow: 4 } }); check(f.level === 2 && same(heard.splice(0), ['rated 1 c null 4']), 'the ratings come later');
  f.follow('c', 'Lc'); f.read('bc'); check(f.couple === 'c' && f.dancer === 'Lc' && f.ratings === undefined, 'changing the dance keeps who’s followed, and its ratings are worked out again');
  heard.length = 0; f.rate(1, { level: 5, ratings: { flow: 1 } }); check(f.ratings === undefined && !heard.length, 'ratings for the dance as it was are thrown away');
  f.rate(2, { level: null }); check(f.level === null && f.ratings === null, 'a dance that can’t be rated says so');
  f.read('ab'); check(f.couple === null && f.dancer === null, 'a couple who aren’t in the new dance aren’t followed any more');
  check(throws(() => f.read('bad')) && throws(() => { f.couple = 'a'; }) && throws(() => { f.dancer = 'La'; }), 'a dance that can’t be worked out says so, and there’s one way to follow somebody');
}

console.log(failures ? `\n${failures} failed` : '\nAll passed'); process.exit(failures ? 1 : 0);
