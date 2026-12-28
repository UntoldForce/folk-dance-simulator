for (const { dances, facts, pet, ...place } of MORE_PLACES) { PLACES.push(place); NOTES[place.id] = { ...(dances && { dances }), ...(facts && { facts }), pet }; }
// The same, `often` or `month`, for the places in PLACES above; those that don't say how often they dance have neither. (For the list's filters, and its headings.)
const PLACES_WHEN = { glenEcho: 'weekly', guidingStar: 'weekly', commodoreBarry: 'weekly', princeton: 'weekly', nelson: 'weekly', scoutHouse: 'weekly', oldFarmers: 'weekly', newYork: 'weekly', chicago: 'weekly', tapestry: 'weekly', stLouis: 'weekly', atlanta: 'weekly', austin: 'weekly',
  pittsburgh: 'twice', beantown: 'twice', capitalGrange: 'twice', brooklyn: 'twice', toronto: 'twice', nashville: 'twice', orlando: 'twice', santaFe: 'twice', boulder: 'twice', berkeley: 'twice',
  amherst: 'monthly', arden: 'monthly', avonworth: 'monthly', peterborough: 'monthly', annArbor: 'monthly', albuquerque: 'monthly', phoenix: 'monthly', portland: 'monthly', vancouver: 'monthly',
  flurry: 2, lava: 2, pasadena: 2, neffa: 4, montreal: 4, juneau: 4, dawnDance: 5, folklife: 5, pinewoods: 7, ashokan: 7, sugarHill: 8, berea: 12 };
for (const p of PLACES) { const w = PLACES_WHEN[p.id]; if (w) p[w > 0 ? 'month' : 'often'] = w; }
// The state or province is the end of `town`, but for these.
// How big a dance is, for whose name the map writes first (Ryan: Philadelphia, a large weekly dance, before Arden, a small monthly one): how often it
// meets, a little more for a hall you can dance in here, and more again for a dance that goes by the name of a great city. `CITIES` are those.
const CITIES = new Set('newYork beantown commodoreBarry chicago toronto atlanta pittsburgh stLouis phoenix austin portland maine montrealContra wheatRidge houston carrollton'.split(' '));
const sizeOf = p => ({ weekly: 4, twice: 3, monthly: 2 }[p.often] || (p.kind === 'hall' ? 1 : 1.5)) + (p.hall ? 1 : p.wish ? 0.5 : 0) + (CITIES.has(p.id) ? 2 : 0);
const STATE_OF = { newYork: 'New York', brooklyn: 'New York', toronto: 'Ontario', chicago: 'Illinois' }, stateOf = p => STATE_OF[p.id] || p.town.split(', ').pop();
