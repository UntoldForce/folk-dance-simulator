// Contra engine: turns a dance into a path for every dancer. Positions in meters, time in beats.
// World frame: +y is up the hall toward the band, +x runs across the hall.
// Facing is an angle in radians: 0 faces +x, PI/2 faces up the hall.
const Contra = (() => {
  const TAU = Math.PI * 2;
  const DEFAULTS = {
    partnerGap: 1.2,        // m across the set
    neighborGap: 1.0,       // m along the line between couples (neighbors holding hands in long lines)
    lineSpacing: 3.0,       // m between line centers
    handHold: 0.7,          // m between dancers holding hands at arm's length
    ringGap: 0.9,           // m between neighbors holding hands in a circle
    allemandeGap: 0.6,      // m between dancers turning in an allemande (a swing is 0.44)
    allemandeLook: 1.05,    // rad (60 degrees): how far from facing each other dancers turn while allemanding
    swingRadius: 0.22,      // m from the swing's center to each dancer
    swingBeatsPerTurn: 4,
    experience: 1,          // dancers' experience reading the progression, 0 (clueless) to 1 (knows every rule); see formGroups and startPass
    flow: 1,                // how much dancers flow from one move into the next, 0 (each move on its own) to 1; see flowOf
    flowCarry: 0.8,         // the pace carried through a join, as a share of the move's average pace; see flowOf
    shoulderGap: 0.8,       // m apart in a shoulder round
    dosidoGap: 0.5,         // m apart when back to back in a do-si-do
    starRadius: 0.55,       // m from a star's center to each dancer
    twirlLarkRadius: 0.5,   // m: the lark walks around in a California twirl
    twirlRobinRadius: 0.12, // m: the robin's tight turn under the arch
    hallWalk: 2.4,          // m walked down (or up) the hall
    gnatClose: 0.5,         // m apart when box the gnat pulls in
    gnatReach: 0.9,         // m apart after the push back, and at the end (arm's length)
    gnatArchTuck: 0.1,      // m each draws in while turning under the arch
    linesStep: 0.4,         // m forward in long lines
    balanceStep: 0.15,      // m
    passOffset: 0.2,        // m sideways when passing by
    bodyGap: 0.4,           // m: dancers' middles never come closer than this (shoulder to shoulder)
    coupleTuck: 0.25,       // m from the middle to each of a couple turning together (a courtesy turn)
    squareRadius: 1.6,      // m from a square's center to the middle of each couple
    squareGap: 1.0,         // m between back-to-back couples of neighboring squares in a grid
  };

  const clamp01 = u => (u < 0 ? 0 : u > 1 ? 1 : u);
  const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const lerp = (a, b, s) => a + (b - a) * s;
  const lerpAngle = (a, b, s) => a + wrap(b - a) * s;
  // Turning from a facing that is still changing (a, which ends up at aEnd) into a fixed one, as s goes 0 to 1. The
  // turn still to make is reckoned from where that facing ends up, so it can't flip side halfway, as the short way
  // round to a moving facing does (a sudden half turn) when the facing passes the far side of the target.
  const blendInto = (a, aEnd, target, s) => a + wrap(target - aEnd) * s;
  const dist = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
  const angleTo = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  // The handy hand for a turn with someone: the hand on the side they stand, as each dancer faces (their two views
  // added, so a dancer facing them straight on goes by the other's view); right when it's even.
  const handyHand = (p, q) => {
    const side = (d, o) => (d.a == null ? 0 : Math.cos(d.a) * (o.y - d.y) - Math.sin(d.a) * (o.x - d.x));
    return side(p, q) + side(q, p) > 0.05 ? 'L' : 'R';
  };
  const handOf = (call, p, q) => (call.hand === 'handy' ? handyHand(p, q) : call.hand || call.side);   // (some moves keep their hand as `hand`, some as `side`)
  // Smooth start-to-stop progress (zero speed and acceleration at both ends).
  const mj = u => { u = clamp01(u); return u * u * u * (10 + u * (-15 + 6 * u)); };
  // Progress that ramps up over the first `r` of the figure, cruises, then ramps down.
  function trap(u, r) {
    u = clamp01(u);
    const ramp = x => r * (x * x * x - x * x * x * x / 2);
    const total = 1 - r;
    if (u < r) return ramp(u / r) / total;
    if (u > 1 - r) return (total - ramp((1 - u) / r)) / total;
    return (r / 2 + (u - r)) / total;
  }
  // Turn smoothly from the facing a dancer arrived with into the figure's own facing.
  // With no arrival facing (a0 undefined) it returns the figure's own facing; the engine uses that
  // to learn which way each figure wants dancers to face as it starts.
  const settle = (a0, a, u, k = 0.2) => (a0 == null || u >= k ? a : lerpAngle(a0, a, mj(u / k)));
  const bump = u => (u < 0.5 ? mj(u * 2) : mj((1 - u) * 2));
  // Marching forward and back (Nicole: long lines have a crisp start and end, a bit jerkier than other moves). Four beats each
  // way: three steps, each with a push of its own, and together on the fourth, standing. They're at full pace half a beat in,
  // and they stop as sharply. (Each half beat is part of a wave: `q` is how nearly they stop between steps, 1 being altogether.)
  const MARCH = { steps: 3, q: 0.65 };
  function march(u) {
    const beat = 4 * clamp01(u < 0.5 ? 2 * u : 2 - 2 * u), n = MARCH.steps, b = u < 0.5 ? Math.min(n, beat) : Math.max(0, beat - 4 + n), end = 0.5, inner = 1 - MARCH.q / 2, all = 2 * end + (2 * n - 2) * inner;
    // (`x`: how far into this step, from its middle; the first half step and the last begin and end at rest.)
    const part = (x, q) => 2 * x - q * (x + Math.sin(2 * Math.PI * x) / (2 * Math.PI)), k = Math.min(n - 1, Math.floor(b)), x = b - k, before = k ? end + (2 * k - 1) * inner : 0;
    const got = x < 0.5 ? part(x, k ? MARCH.q : 1) : (k ? inner : end) + part(x, k < n - 1 ? MARCH.q : 1) - part(0.5, k < n - 1 ? MARCH.q : 1);
    return (before + got) / all;
  }

