// Every place on the map: the famous ones, then the rest. What the map's card and the pet say about each is in NOTES, by the place's id.
const PLACES = [], NOTES = {};
for (const { dances, facts, pet, ...place } of [...FAMOUS_PLACES, ...MORE_PLACES]) { PLACES.push(place); NOTES[place.id] = { ...(dances && { dances }), ...(facts && { facts }), pet }; }
const NOTES_READ = 'December 2026';   // when they were gathered, which the card shows
// How big a dance is, for whose name the map writes first (Ryan: Philadelphia, a large weekly dance, before Arden, a small monthly one): how often it
// meets, a little more for a hall you can dance in here, and more again for a dance that goes by the name of a great city. `CITIES` are those.
const CITIES = new Set('newYork beantown commodoreBarry chicago toronto atlanta pittsburgh stLouis phoenix austin portland maine montrealContra wheatRidge houston carrollton'.split(' '));
const sizeOf = p => ({ weekly: 4, twice: 3, monthly: 2 }[p.often] || (p.kind === 'hall' ? 1 : 1.5)) + (p.hall ? 1 : p.wish ? 0.5 : 0) + (CITIES.has(p.id) ? 2 : 0);
// The state or province is the end of `town`, but for these.
const STATE_OF = { newYork: 'New York', brooklyn: 'New York', toronto: 'Ontario', chicago: 'Illinois' }, stateOf = p => STATE_OF[p.id] || p.town.split(', ').pop();
