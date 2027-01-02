// ---------- Dance halls (December 2026, Ryan): "a series of famous dance halls" ----------
// A hall is a real room round the dancers in the 3D view, in metres: at least its true size, longer or wider only when the dance needs
// it. Each is built from photos and drawings of the place (docs/HALLS.md says which, and how to add one), in the dancers' own style:
// clean, flat faces. x runs across the room from its middle, y down it from the stage wall (0) to the far end (-L), z up.
// It's made in groups: the walls N (the stage end), S, E and W, the ceiling C, the stage itself (deck) and a fan. Whichever is between you and the dancers isn't drawn,
// like the open side of a doll's house. The light of the lamps is worked out once, when the room is made, so it costs nothing to dance in.
//   name, about: for the menu. W, L, H: the room. top: how high the walls go before the ceiling curves in. floor: the boards.
//   sideways: the lines run across it (see hallPlace). band, gap: where the band stands, and how far the set is from the stage. under: the ceiling's height, if it curves.
//   beside: the lines run up one side of the room, this much of its width from the middle (there are posts down the middle); bandAt: how far the band is from the middle of the lines. sky: it's outdoors, and this is behind it all. gloss: how little the floor shines.
//   scene: it draws itself, and what's round it (the ship at sea): see kalmarScene. far: how far you can see. look: where to watch from, if not the usual places. fall, glow, from: which way shadows fall, and a low sun's light round the dancers' edges. salute: called for every beat the music plays.
//   seats: when the dancers take up no more than this across, k.near is true: the chairs stand in from the walls (see irishBallroom).
//   laid: the floor they dance on is laid in part of a bigger room: how far its middle is from the room's (x), and its size (W, L). The dancers keep to it. planks: how wide the floor's boards are, if they aren't boards but sheets.
//   rings: the floor's boards run round the room, along the nearest wall, and meet at the corners: all the way in if it's true, or as far in as this (metres), with boards the length of the room beyond. 'octagon': in eight-sided rings round the middle of the floor.
//   aisle: if there's a low aisle down each side: its height, its depth, and how far in from the outer wall things reach above it (flags on poles).
//   Higher up than the aisle, a wall is in your way from there on.
//   apron: how far the stage comes out from its wall; deck: how high it is; open: how far across from its middle you can see it, if there are curtains (the band keeps to that). foot: metres at the other end that nobody dances through, if there's a bar there. lamps: [x, y, z, how far it reaches, how bright]. build: the room.
// Each hall is a file of its own: its facts first (`HALLS.nelson = {…}`), then the function that builds it. The menu goes
// by the order of their places on the map (src/places/famous-places.js), so src/index.html lists them in the same order. To add one: docs/HALLS.md.
const HALLS = {};
const danceAcross = (h, c) => !!(h && h.sideways) && !/square|sicilian/.test(c.kind);
