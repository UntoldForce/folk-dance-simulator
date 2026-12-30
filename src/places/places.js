// Every place on the map: the famous ones, the rest of North America, then the rest of the world. What the map's card and the pet say about each is in NOTES, by the place's id.
// A weekend with a `host` isn't a place: it's one of its host's `weekends`, through the year, with its own story and what the pet says about it.
const PLACES = [], NOTES = {};
for (const { dances, facts, pet, ...place } of [...FAMOUS_PLACES, ...MORE_PLACES, ...WORLD_PLACES].filter(p => !p.host)) { PLACES.push(place); NOTES[place.id] = { ...(dances && { dances }), ...(facts && { facts }), pet }; }
for (const w of [...MORE_PLACES, ...WORLD_PLACES].filter(p => p.host).sort((a, b) => a.month - b.month)) { const p = PLACES.find(p => p.id === w.host); (p.weekends = p.weekends || []).push(w); }
const NOTES_READ = 'December 2026';   // when they were gathered, which the card shows
// How big a dance is, for whose name the map writes first (Ryan: Philadelphia, a large weekly dance, before Arden, a small monthly one): how often it
// meets, a little more for a hall you can dance in here, and more again for a dance that goes by the name of a great city. `CITIES` are those.
const CITIES = new Set('newYork beantown commodoreBarry chicago toronto atlanta pittsburgh stLouis phoenix austin portland maine montrealContra wheatRidge houston carrollton london paris melbourne'.split(' '));
const sizeOf = p => ({ weekly: 4, twice: 3, monthly: 2 }[p.often] || (p.kind === 'hall' ? 1 : 1.5)) + (p.hall ? 1 : p.wish ? 0.5 : 0) + (CITIES.has(p.id) ? 2 : 0);
// The state or province, or the country abroad, is the end of `town`, but for these.
const STATE_OF = { newYork: 'New York', brooklyn: 'New York', toronto: 'Ontario', chicago: 'Illinois' }, stateOf = p => STATE_OF[p.id] || p.town.split(', ').pop();
// Across an ocean from North America. The map's list has those under a heading of their own.
const abroad = p => p.at[1] > -50;
// The land it's on, which is how far you can get by road: nobody drives from Boston to Paris.
const landOf = ({ at: [lat, lon] }) => (lon < -50 ? 'america' : lon < 60 ? (lat > 49.9 && lon < 1.8 ? 'britain' : 'europe') : lon > 160 ? (lat > -40.4 || lon > 174.5 ? 'north island' : 'south island') : lat < -39.5 ? 'tasmania' : 'australia');
