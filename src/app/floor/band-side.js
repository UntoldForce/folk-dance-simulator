// In a hall where the lines run across, past the band (HALLS' `sideways`): the flat floor shows the band at the side, and the words for
// "up the hall" name its head and not the band. (Said once the halls are there: src/app/floor/floor-settings.js.)
let bandAtSide = () => false;
const hallWords = v => !bandAtSide(floorDance.danced) ? v : typeof v === 'string' ? v.replace(/toward the band/g, 'toward its head').replace(/away from the band/g, 'away from its head') : Array.isArray(v) ? v.map(hallWords) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, hallWords(q)])) : v;
