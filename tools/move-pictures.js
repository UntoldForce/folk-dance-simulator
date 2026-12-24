// Draws the pictures of moves on one sheet, big, and says what's wrong with any of them. (How they're built: docs/ICONS.md.)
//   node tools/move-pictures.js             every move, to docs/pictures/moves.jpg
//   node tools/move-pictures.js "Zig zag"   the moves with that in their name, each way they can be set up, with the board's
//                                           grid, the band of a wide picture, and the real sizes; to library/move-pictures.png
// Needs Playwright (npm install --no-save playwright), like the browser tests.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..'), only = process.argv[2] || '', out = path.join(root, only ? 'library/move-pictures.png' : 'docs/pictures/moves.jpg');
(async () => {
  const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(path.join(root, 'index.html'))); }).listen(0);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: only ? 1100 : 1400, height: 900 }, deviceScaleFactor: only ? 2 : 1 });
  await p.goto(`http://localhost:${server.address().port}/?notour`); await p.waitForTimeout(500);
  const r = await p.evaluate(only => {
    const bad = [], cells = [], moves = POOL.filter(d => d.fig && d.label.toLowerCase().includes(only.toLowerCase()));
    for (const d of moves) {
      const sides = d.side ? ['L', 'R'] : [null];
      for (const side of sides) {
        const m = { ...d.d, ...(side ? { side } : {}) }, g = signOf(d, m), name = d.label + (side ? (side === 'L' ? ', left' : ', right') : ''), say = t => bad.push(`${name}: ${t}`);
        if (!SIGNS[d.label]) say('has no picture yet (add a line to SIGNS)');
        if (g.gap < 2.5) say(`an arrow or a hand comes within ${g.gap.toFixed(1)} of a dancer (2.6 is the least)`);
        if (g.box[0] < -4 || g.box[1] < -4 || g.box[2] > 104 || g.box[3] > 104) say(`goes off the board (it reaches ${g.box.map(v => Math.round(v)).join(', ')}; keep it between -4 and 104)`);
        if (only) cells.push(`<figure class="cat${d.cat}"><div class="big">${g.svg.replace('</svg>', `<g fill="none" stroke="var(--muted)" stroke-width=".3">${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(v => `<path opacity="${v % 50 ? 0.35 : 0.9}" d="M${v} 0V100M0 ${v}H100"/>`).join('')}<path stroke="var(--accent)" stroke-width=".7" stroke-dasharray="3 2" d="M-4 17H104M-4 83H104"/></g></svg>`).replace(/viewBox="[^"]*"/, 'viewBox="-4 -4 108 108"')}</div>
          <figcaption><b>${name}</b> ${g.words}<br>${g.wide ? 'Wide: fills a 2-beat block' : 'Square: shrinks in a 2-beat block'}<span class="real"><i style="width:57px">${g.svg}</i><i style="width:38px">${g.svg}</i><i style="width:${g.wide ? 38 : 23}px">${g.svg}</i> on a computer, on a phone, in 2 beats on a phone</span></figcaption></figure>`);
        else if (!side || side === (d.d.side || 'R')) cells.push(`<figure class="cat${d.cat}"><div class="pict">${g.svg}</div><figcaption>${d.label}</figcaption></figure>`);
      }
    }
    document.body.innerHTML = `<style>html, body { all: unset; display: block; background: var(--bg); color: var(--ink); font: 600 13px/1.25 var(--font-body); }
      main { display: grid; grid-template-columns: repeat(${only ? 2 : 10}, 1fr); gap: 16px 12px; padding: 16px; } figure { margin: 0; text-align: center; min-width: 0; } .pict { border-radius: 12px; aspect-ratio: 1; padding: 8px; display: grid; place-items: center; margin-bottom: 5px; }
      .big { background: var(--panel); border-radius: 12px; padding: 10px; } .big svg { width: 100%; } figcaption { overflow-wrap: anywhere; } .real { display: flex; gap: 14px; align-items: center; justify-content: center; margin-top: 8px; font-weight: 400; color: var(--muted); }</style><main>${cells.join('')}</main>`;
    return { bad, n: moves.length };
  }, only);
  const tall = await p.evaluate(() => Math.ceil(document.querySelector('main').getBoundingClientRect().height));
  await p.setViewportSize({ width: only ? 1100 : 1400, height: tall }); fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.screenshot(only ? { path: out } : { path: out, type: 'jpeg', quality: 80 });
  console.log(`${r.n} move${r.n === 1 ? '' : 's'} drawn: ${path.relative(root, out)}`); console.log(r.bad.length ? r.bad.join('\n') : 'Nothing touches, and everything is on the board.');
  await b.close(); server.close(); if (!r.n) process.exitCode = 1;
})();
