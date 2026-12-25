/**
 * Track dimensions, in their own module so props, chunks and pickups can all
 * read them without importing each other in a cycle.
 */

export const LANE_X = [-2.6, 0, 2.6];

/**
 * Altitudes for flight zones. The same three-slot grammar as the lanes, one
 * axis up: swipe left and right for lane, up and down for altitude, so a
 * sealed tube becomes a 3x3 grid without teaching a single new control.
 */
// The lowest altitude IS the road. At 0.4 she hovered a hand's width above it
// for the whole zone and could never touch down, so the bottom of the grid was
// just a lower patch of sky: you could not drop, roll, and take off again,
// which is the one thing a flight zone should let you do.
export const ALT_Y = [0, 2.2, 4.0];
/** Middle of a flight slot above its altitude: hoops, cells and her body share it. */
export const FLIGHT_CENTRE = 0.6;
/**
 * THE STACK: three real roads, one over the other.
 *
 * Not the flight grid. `ALT_Y` is three heights of open air with nothing under
 * them, reached by tilting; these are three SURFACES, each with a deck, kerbs,
 * markings and its own obstacles, and she is standing on whichever one she
 * chose. The spacing is the deck and the trench the engine already had, so a
 * floor change is a real six-metre move and all three are on screen at once.
 */
/*
 * Wider apart than the deck and the trench they started as. At 5.2 m the
 * bottom road had 4 m of headroom and the chase camera sits 4 m above her, so
 * it was threaded exactly through the ribs under the middle road: the shot
 * from the lowest floor was the inside of a ceiling. Seven and a half metres
 * leaves the camera three and a half metres of clear air, and the extra
 * separation is what lets you see through an opening to the floor beyond.
 */
/**
 * How hard the road bends at `z`, -1 to 1. Positive swings it towards +x, so
 * the inside of that bend is the right-hand lane.
 */
export function bendShape(z, rate = 1) {
  return Math.sin(z * 0.0062 * rate) * 0.68 + Math.sin(z * 0.0143 * rate + 1.7) * 0.32;
}

export const FLOOR_Y = [-7.5, 0, 7.5];

export const ROAD_HALF = 5.6;
export const CHUNK_LEN = 48;

/** Height of a grind rail's top surface. Above a barrier's 1.05 on purpose, so
 *  a grinding player clears barriers for free. That is the point of grinding. */
export const RAIL_H = 1.25;

/**
 * The Storm's upper deck. High enough that reaching it is a real launch and
 * not a tall jump, low enough that the chase camera can follow the change
 * without cutting to a different shot.
 */
export const DECK_Y = 6.4;

/**
 * The Core's trench floor. Negative because it is the same mechanism as the
 * upper deck read the other way: the deck raises `player.floor`, this lowers
 * it, and everything between — landing, falling, camera, gravity — is code
 * that already exists and was already proven on the deck.
 */
export const DIVE_Y = -5.2;

export const OBSTACLE = {
  barrier: { w: 2.3, h: 1.05, d: 0.7, base: 0 },      // jump it
  gate:    { w: 2.4, h: 2.2, d: 0.7, base: 1.35 },    // slide under it
  block:   { w: 2.3, h: 3.6, d: 1.0, base: 0 },       // change lane
  // Spans every lane and is taller than a normal jump apex. There is no way
  // around or over it except off a bloom pad, which is the entire point.
  hedge:   { w: 2.62, h: 3.2, d: 2.2, base: 0 },
  // Hitting one is not a crash: it throws you sideways and pays out. Tall
  // enough that jumping it is not the answer.
  bumper:  { w: 2.2, h: 2.6, d: 1.6, base: 0 },
  // The Storm. Floats above head height, so it is harmless on the ground and
  // only ever a problem while you are up. That inversion is the whole zone:
  // everywhere else the danger is on the floor.
  drift:   { w: 2.5, h: 3.4, d: 1.5, base: 2.6 },
};
