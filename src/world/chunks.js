import * as THREE from 'three';
import { Builder } from '../core/builder.js';
import { conveyor, resolvePalette } from './props.js';
import { LANE_X, ALT_Y, FLIGHT_CENTRE, FLOOR_Y, ROAD_HALF, CHUNK_LEN, RAIL_H, DECK_Y, DIVE_Y, OBSTACLE } from './layout.js';
import { buildObstacle, castForms, isDressed } from './obstacles.js';
import { capperFrame } from './plant.js';
import { DECOR } from './soda/index.js';
import { currentRibbon, flume, laserPosts, shaft, floorSign, forkGates, windsock, launchRamp, rail, ringGate, springPad, upperDeck } from './soda/mechanics.js';

export { LANE_X, ALT_Y, ROAD_HALF, CHUNK_LEN, RAIL_H, DECK_Y, DIVE_Y, OBSTACLE };

/**
 * Authored obstacle patterns. Placement is never random: random obstacle
 * placement reads as noise and produces unfair or trivial stretches. Each
 * pattern is a hand-made phrase, and the track picks phrases by tier as the
 * player's speed climbs.
 */
const PATTERNS = [
  // --- tier 0: teach the verbs -------------------------------------------
  { tier: 0, obstacles: [{ t: 'barrier', lane: 1, z: 24 }], cells: [{ lane: 1, z: 14, n: 4 }] },
  { tier: 0, obstacles: [{ t: 'gate', lane: 1, z: 26 }], cells: [{ lane: 1, z: 30, n: 4 }] },
  { tier: 0, obstacles: [{ t: 'block', lane: 1, z: 22 }], cells: [{ lane: 0, z: 28, n: 3 }] },
  { tier: 0, obstacles: [{ t: 'barrier', lane: 0, z: 18 }, { t: 'barrier', lane: 2, z: 18 }], cells: [{ lane: 1, z: 22, n: 4 }] },

  // --- tier 1: combine two verbs -----------------------------------------
  { tier: 1, obstacles: [{ t: 'block', lane: 0, z: 14 }, { t: 'gate', lane: 1, z: 30 }], cells: [{ lane: 2, z: 18, n: 3 }] },
  { tier: 1, obstacles: [{ t: 'barrier', lane: 1, z: 12 }, { t: 'barrier', lane: 1, z: 22 }, { t: 'barrier', lane: 1, z: 32 }], cells: [{ lane: 1, z: 17, n: 2 }] },
  { tier: 1, obstacles: [{ t: 'gate', lane: 0, z: 16 }, { t: 'gate', lane: 1, z: 16 }, { t: 'block', lane: 2, z: 34 }], cells: [{ lane: 0, z: 24, n: 4 }] },
  { tier: 1, obstacles: [{ t: 'block', lane: 1, z: 18 }, { t: 'block', lane: 0, z: 32 }], cells: [{ lane: 2, z: 26, n: 4 }] },

  // --- tier 2: forced routes ---------------------------------------------
  { tier: 2, obstacles: [{ t: 'block', lane: 0, z: 12 }, { t: 'block', lane: 1, z: 12 }, { t: 'gate', lane: 2, z: 26 }, { t: 'barrier', lane: 2, z: 38 }], cells: [{ lane: 2, z: 30, n: 3 }] },
  { tier: 2, obstacles: [{ t: 'gate', lane: 0, z: 14 }, { t: 'barrier', lane: 1, z: 14 }, { t: 'block', lane: 2, z: 14 }, { t: 'block', lane: 0, z: 34 }], cells: [{ lane: 1, z: 24, n: 5 }] },
  { tier: 2, obstacles: [{ t: 'barrier', lane: 0, z: 10 }, { t: 'gate', lane: 1, z: 20 }, { t: 'barrier', lane: 2, z: 30 }, { t: 'gate', lane: 1, z: 40 }], cells: [{ lane: 1, z: 35, n: 3 }] },
  { tier: 2, obstacles: [{ t: 'block', lane: 1, z: 10 }, { t: 'block', lane: 1, z: 20 }, { t: 'block', lane: 0, z: 30 }, { t: 'block', lane: 2, z: 40 }], cells: [{ lane: 0, z: 15, n: 3 }, { lane: 2, z: 35, n: 3 }] },
];

/**
 * Per-zone feature layouts. Authored like the obstacle phrases and for the
 * same reason: a swell you cannot see coming, or a rail that starts under a
 * gate, is not difficulty, it is a bug the player blames themselves for.
 */
// Metres from a pad to its hedge: inside the launch's arc at every speed the
// zone reaches. A heavier gravity or a faster zone sets its own `padReach`.
const PAD_REACH = 10.5;

const FEATURES = {
  swell: [
    [{ z: 16 }, { z: 34 }],
    [{ z: 11 }, { z: 26 }, { z: 41 }],
    [{ z: 22 }],
    [{ z: 14 }, { z: 38 }],
  ],
  rail: [
    [{ lane: 0, from: 10, to: 30 }],
    [{ lane: 2, from: 14, to: 36 }],
    [{ lane: 1, from: 9, to: 25 }, { lane: 2, from: 31, to: 44 }],
    [{ lane: 0, from: 8, to: 22 }, { lane: 1, from: 28, to: 43 }],
  ],
  // The Docks: the catwalk simply stops. Widths are tuned to the low-gravity
  // jump arc, which is roughly twice as long as everywhere else.
  // Exactly one gap per chunk, and never near a chunk edge.
  //
  // The low-gravity jump covers about 30 m at that zone's top speed, so two
  // gaps inside one 48 m chunk made the second one unavoidable: you were still
  // in the air from the first with no way to choose where you came down. One
  // per chunk puts 48 m between holes, which leaves real margin.
  //
  // The wide ones cannot be cleared in one jump until the zone is at speed.
  // Crates drift in two of the three lanes, and `rafts` says which.
  gap: [
    //
    // `row` stands past the landing, and is only ever a lane to be out of: at
    // this gravity she may still be in the air, or would land in the next gap.
    [{ from: 20, to: 26, row: [{ t: 'block', lane: 0, z: 46 }] }],
    [{ from: 12, to: 36, rafts: [0, 1], row: [{ t: 'block', lane: 0, z: 46 }] }],
    [{ from: 24, to: 32, row: [{ t: 'block', lane: 1, z: 46 }] }],
    [{ from: 12, to: 36, rafts: [1, 2], row: [{ t: 'block', lane: 1, z: 46 }] }],
    [{ from: 22, to: 30, row: [{ t: 'block', lane: 2, z: 46 }] }],
    [{ from: 12, to: 36, rafts: [0, 2] }],
  ],
  // The Bottling Plant: capping heads on a cycle. `phase` offsets each head in
  // that cycle, so a row of them beats across the road instead of together.
  //
  // Spacing is the whole design. Two heads closer than fifteen metres and you
  // are reacting to the second before you have cleared the first, which is not
  // rhythm, it is a coin flip. Alternating phases across lanes means there is
  // always a way through: the zone asks for timing, never for luck.
  press: [
    [{ lane: 1, z: 14, phase: 0 }, { lane: 0, z: 32, phase: 0.5 }],
    [{ lane: 0, z: 12, phase: 0.25 }, { lane: 2, z: 30, phase: 0.75 }],
    [{ lane: 2, z: 16, phase: 0 }, { lane: 1, z: 34, phase: 0.5 }],
    [{ lane: 1, z: 11, phase: 0.5 }, { lane: 2, z: 30, phase: 0 }],
    [{ lane: 0, z: 15, phase: 0 }, { lane: 2, z: 34, phase: 0.5 }],
  ],
  // The Heights: whole lane panels are missing. Long enough that jumping them
  // is not on the table, so the answer is always "be in another lane".
  // The Greenhouse: bloom pads that fire you up. Chained close enough that a
  // clean run reads as bouncing rather than as jumping.
  // One pad and one hedge per chunk.
  //
  // The boosted arc covers 26 to 40 m. With pads every 12 m you flew straight
  // over the next pad without triggering it, then landed in front of its hedge
  // with nothing to clear it. Same failure as the first Docks layout: the
  // move outranges the spacing.
  // The other lane holds a wilted pad. The track never deals two chunks in a
  // row with the lit pad in the same lane, so every hedge asks for a move.
  spring: [
    [{ lane: 1, z: 16 }, { kind: 'wilt', lane: 0, z: 16 }],
    [{ lane: 0, z: 18 }, { kind: 'wilt', lane: 1, z: 18 }],
    [{ lane: 2, z: 15 }, { kind: 'wilt', lane: 1, z: 15 }],
    [{ lane: 1, z: 20 }, { kind: 'wilt', lane: 2, z: 20 }],
    [{ lane: 0, z: 16 }, { kind: 'wilt', lane: 2, z: 16 }],
    [{ lane: 2, z: 19 }, { kind: 'wilt', lane: 0, z: 19 }],
  ],
  // The Vault: a slalom of hoops. High wants a jump, low wants a slide, and
  // they alternate so the zone is a rhythm of two verbs rather than dodging.
  ring: [
    [{ lane: 1, z: 12, mode: 'high' }, { lane: 1, z: 24, mode: 'low' }, { lane: 1, z: 36, mode: 'high' }],
    [{ lane: 0, z: 14, mode: 'low' }, { lane: 1, z: 26, mode: 'high' }, { lane: 2, z: 38, mode: 'low' }],
    [{ lane: 2, z: 11, mode: 'high' }, { lane: 2, z: 22, mode: 'high' }, { lane: 1, z: 34, mode: 'low' }],
    [{ lane: 1, z: 15, mode: 'low' }, { lane: 0, z: 28, mode: 'low' }, { lane: 0, z: 40, mode: 'high' }],
  ],
  // The Foundry: conveyor lanes. Every phrase offers at least one belt running
  // with you, so the zone is a choice and never a tax.
  // The middle lane is always the bad belt.
  //
  // With green sometimes landing under the default line, doing nothing was a
  // winning strategy and the lane choice was decorative. Putting the drag
  // where a player starts means the good lane always has to be gone and got.
  belt: [
    [{ lane: 1, from: 8, to: 34, dir: -1 }, { lane: 0, from: 8, to: 34, dir: 1 }],
    [{ lane: 1, from: 6, to: 32, dir: -1 }, { lane: 2, from: 6, to: 32, dir: 1 }],
    [{ lane: 1, from: 10, to: 40, dir: -1 }, { lane: 2, from: 10, to: 24, dir: 1 }, { lane: 0, from: 26, to: 40, dir: 1 }],
    [{ lane: 1, from: 5, to: 44, dir: -1 }, { lane: 0, from: 5, to: 22, dir: 1 }, { lane: 2, from: 24, to: 44, dir: 1 }],
  ],
  // The Storm: an upper deck running over the road, entered off a launch pad.
  // `pad` is where the pad sits, `from`/`to` the span of the deck itself.
  //
  // The gap between them is not decoration. At that zone's gravity a launch
  // takes ~1.1 s to reach deck height and she covers ~24 m in that time, so a
  // deck that started at the pad would be a ceiling she smacks into. Every
  // entry gives her 22 m of run-up and the deck outlasts the arc, so there is
  // always something under her when she comes down.
  // Every deck runs to the chunk boundary and every chunk opens with a stub of
  // deck, so two storm chunks back to back read as one continuous upper road
  // rather than as a row of separate platforms. It also means the deck she is
  // standing on ends at a seam she can see coming, not under her feet.
  deck: [
    [{ pad: 5, from: 26, to: 48 }, { from: 0, to: 16 }],
    [{ pad: 4, from: 24, to: 48 }, { from: 0, to: 12 }],
    [{ pad: 7, from: 28, to: 48 }, { from: 0, to: 18 }],
    [{ pad: 3, from: 23, to: 48 }, { from: 0, to: 14 }],
  ],
  // The Flume, and The Core with it: the floor drops away. She runs off the
  // lip, is pulled down to the slide, and `out` is the ramp that fires her up.
  //
  // `row` stands at the bottom and only ever blocks lanes: she picks hers while
  // she falls, and there is no time to ask for a jump or a slide as well. The
  // ramp lands her short of the next lip. Two chunks in five stay flat, so the
  // zone is a road that falls and not a row of holes.
  dive: [
    [{ from: 20, to: 47, out: 42.5, row: [{ t: 'block', lane: 1, z: 36 }] }],
    [{ from: 20, to: 47, out: 42.5, row: [{ t: 'block', lane: 0, z: 36 }, { t: 'block', lane: 1, z: 36 }] }],
    [],
    [{ from: 20, to: 47, out: 42.5, row: [{ t: 'block', lane: 1, z: 36 }, { t: 'block', lane: 2, z: 36 }] }],
    [],
  ],
  // The Club: a fence of light across the whole road, low or high. It keeps
  // switching until she is a second away, then holds.
  laser: [
    [{ z: 12, phase: 0 }, { z: 36, phase: 1 }],
    [{ z: 24, phase: 1 }],
    [{ z: 15, phase: 1 }, { z: 38, phase: 1 }],
    [{ z: 10, phase: 0 }, { z: 33, phase: 0 }],
  ],
  // The Desktop: a window that hops between lanes `a` and `b`. The third lane
  // is always open, and so is the one it is not standing in.
  popup: [
    [{ z: 14, a: 0, b: 1, phase: 0 }, { z: 36, a: 1, b: 2, phase: 1 }],
    [{ z: 20, a: 1, b: 2, phase: 1 }],
    [{ z: 12, a: 1, b: 2, phase: 0 }, { z: 34, a: 0, b: 1, phase: 0 }],
    [{ z: 24, a: 0, b: 1, phase: 1 }],
    [{ z: 10, a: 1, b: 0, phase: 1 }, { z: 38, a: 1, b: 0, phase: 0 }],
  ],
  // The Gumball: holes one jump cannot cross and two can, then short ones to
  // breathe on.
  chasm: [
    [{ kind: 'gap', from: 10, to: 37 }],
    [{ kind: 'gap', from: 22, to: 30, row: [{ t: 'block', lane: 1, z: 46 }] }],
    [{ kind: 'gap', from: 12, to: 39 }],
    [{ kind: 'gap', from: 10, to: 37 }],
    [{ kind: 'gap', from: 20, to: 29, row: [{ t: 'block', lane: 0, z: 45 }] }],
  ],
  // One missing panel per chunk, and shorter. Two of them meant the second
  // opened while you were still committed to the lane the first pushed you
  // into, so the zone asked for a decision you had already been denied. The
  // two-hole phrases are kept but pushed to the very end of the chunk, which
  // leaves a full stretch of intact deck to make the second choice on.
  // Three of these phrases add a gust: it moves her one lane, `dir` away, and
  // the panel missing after it is where standing still would put her.
  hole: [
    [{ lane: 0, from: 14, to: 28 }],
    [{ kind: 'gust', z: 9, dir: 1 }, { lane: 2, from: 25, to: 37 }],
    [{ kind: 'gust', z: 8, dir: -1 }, { lane: 0, from: 24, to: 36 }],
    [{ lane: 2, from: 11, to: 25 }],
    [{ kind: 'gust', z: 10, dir: 1 }, { lane: 1, from: 26, to: 38 }],
    [{ lane: 1, from: 8, to: 20 }, { lane: 0, from: 36, to: 46 }],
  ],
  // The fork. Most chunks have none: the branch she chose needs road to be a
  // branch on. The track decides which chunks carry one (`FORK_EVERY`).
  //
  // The island starts far enough in that you see it from the chunk boundary,
  // and the gates go up nine metres in front of the nose, which at this zone's
  // speed is about a second and a half of reading time.
  fork: [
    [{ from: 20, to: 38, row: [{ t: 'barrier', lane: 0, z: 32 }, { t: 'gate', lane: 2, z: 32 }] }],
    [{ from: 16, to: 34, row: [{ t: 'gate', lane: 0, z: 29 }, { t: 'barrier', lane: 2, z: 29 }] }],
  ],
};

/** Whether `z` is over a stretch where the road runs in a trench. */
export const inTrench = (features, z) => features.some((f) => f.kind === 'dive' && z > f.from && z < f.to);

/** True when an obstacle sits close enough to a feature to make it unfair. */
function conflicts(o, features) {
  return features.some((f) => {
    if (f.kind === 'swell') return Math.abs(o.z - f.z) < 5.5;
    // A pad owns the stretch after it in every lane, because the hedge it
    // exists to clear spans all of them.
    if (f.kind === 'spring') return o.z > f.z - 6 && o.z < f.z + f.reach + 6;
    if (f.kind === 'ring') return o.lane === f.lane && Math.abs(o.z - f.z) < 8;
    // A capper owns its lane for a long way back: you need clear sight of the
    // head to time it, and an obstacle in front of it steals exactly that.
    if (f.kind === 'press') return o.lane === f.lane && o.z > f.z - 16 && o.z < f.z + 5;
    // Only the pad itself. She has to be able to reach it, so nothing may sit
    // on it — but everything after it she flies over five metres up, so the
    // ground there is not a hazard and clearing it is pure loss.
    //
    // Two versions of this rule have now emptied the zone. Clearing to `f.to`
    // took the whole chunk once decks ran to the boundary; clearing to
    // `f.from` still took the first thirty metres of every chunk, which left
    // variants holding one obstacle each. Deck obstacles are exempt outright:
    // they are up there, not on the pad.
    if (f.kind === 'deck') return !o.deck && Math.abs(o.z - f.pad) < 7;
    // The lip and the slide are its own: what stands there is its `row`.
    if (f.kind === 'dive') return o.z > f.from - 6;
    // A gap spans every lane, so nothing may sit near either lip.
    if (f.kind === 'gap') return o.z > f.from - 9 && o.z < f.to + 6;
    if (f.kind === 'laser') return Math.abs(o.z - f.z) < 10;
    if (f.kind === 'popup') return Math.abs(o.z - f.z) < 9;
    if (f.kind === 'gust') return o.z > f.z - 9 && o.z < f.z + 11;
    if (f.kind === 'wilt') return o.lane === f.lane && Math.abs(o.z - f.z) < 6;
    if (f.kind === 'hole') return o.lane === f.lane && o.z > f.from - 7 && o.z < f.to + 3;
    if (f.kind === 'belt') return o.lane === f.lane && o.z > f.from - 3 && o.z < f.to + 3;
    // A fork owns every lane for its whole length and a long way in front. The
    // approach is where the choice is made, and an obstacle there turns a
    // decision into a dodge that happens to also pick a branch.
    if (f.kind === 'fork') return o.z > f.from - 22 && o.z < f.to + 8;
    return o.lane === f.lane && o.z > f.from - 5 && o.z < f.to + 5;
  });
}

/**
 * Flight patterns for The Vault. A cell is (lane, altitude), so these read as
 * a 3x3 grid with some cells closed. Every phrase always leaves at least one
 * cell open at each z, and never closes a cell more than one move away from
 * an open one.
 */
/** Where the three hoops of a line stand, from the chunk's start. */
const LINE_Z = [10, 24, 38];

/**
 * A flight chunk is one line of three hoops, `[lane, floor]` each, one step
 * apart. Whoever does not take the step meets a panel instead: it stands
 * beside each hoop, where the previous one was. Every line starts and ends one
 * step from the centre at most, so any two can follow each other.
 */
function flightLine(tier, stops, extra = []) {
  return {
    tier,
    rings: stops.map(([lane, alt], i) => ({ lane, alt, z: LINE_Z[i] })),
    obstacles: [
      ...stops.slice(0, -1).map(([lane, alt], i) => ({ t: 'panel', lane, alt, z: LINE_Z[i + 1] })),
      ...extra.map(([lane, alt, i]) => ({ t: 'panel', lane, alt, z: LINE_Z[i] })),
    ],
    cells: stops.map(([lane, alt], i) => ({ lane, alt, z: LINE_Z[i] + 2.5, n: 2 })),
  };
}

const FLIGHT_PATTERNS = [
  flightLine(0, [[1, 1], [1, 2], [1, 1]]),
  flightLine(0, [[1, 1], [0, 1], [1, 1]]),
  flightLine(0, [[2, 1], [2, 0], [1, 0]]),
  flightLine(0, [[1, 0], [1, 1], [0, 1]]),
  flightLine(1, [[0, 1], [0, 2], [1, 2]], [[1, 1, 0]]),
  flightLine(1, [[2, 1], [1, 1], [1, 0]], [[1, 1, 0]]),
  flightLine(1, [[1, 0], [0, 0], [0, 1]], [[1, 1, 0], [1, 1, 2]]),
  flightLine(1, [[1, 2], [2, 2], [2, 1]], [[1, 1, 0], [1, 1, 2]]),
  flightLine(2, [[1, 2], [2, 1], [1, 1]], [[1, 1, 0], [2, 2, 1]]),
  flightLine(2, [[0, 1], [0, 0], [1, 0]], [[1, 1, 0], [1, 1, 1]]),
  flightLine(2, [[0, 1], [1, 2], [1, 1]], [[1, 1, 0], [1, 1, 1]]),
  flightLine(2, [[2, 1], [2, 2], [1, 1]], [[1, 1, 0], [1, 2, 1]]),
];

/** A panel fills one grid cell, so its vertical extent depends on its slot. */
export function panelSpec(alt) {
  return { w: 2.4, h: 1.5, d: 0.8, base: ALT_Y[alt] - 0.1 };
}

/**
 * The Storm. Every phrase is the same sentence: something on the floor puts
 * you in the air, and something in the air is waiting for you when you get
 * there. The barrier is the launcher, the drift is the question.
 *
 * Spacing is set by the arc, not by taste. At that zone's gravity a jump lasts
 * ~1.9 s and its top speed is 22, so she covers ~42 m airborne. A drift 12 m
 * past the barrier arrives 0.55 s into the flight and one at 24 m arrives at
 * 1.1 s — both while she is still up, which is the only time a drift means
 * anything. Past ~40 m she has landed and it is scenery.
 */
const STORM_PATTERNS = [
  // Lower road: barriers put you in the air, drifts are waiting when you get
  // there. Upper deck (`deck: true`): its own obstacles.
  //
  // TWO per deck span, never more, and never closer than eleven metres.
  //
  // The count went to five per chunk when deck obstacles could not be seen at
  // all — but they were invisible because they were unlit, not because they
  // were rare, and once lit that density made the deck unreadable: a phrase
  // needs air around it or it is just a wall of things. A deck stint lasts
  // about two seconds, so two obstacles is one decision and a breath, which is
  // all the time up there can honestly carry.
  { tier: 0, obstacles: [
    { t: 'barrier', lane: 1, z: 12 }, { t: 'drift', lane: 1, z: 24 },
    { t: 'barrier', lane: 1, z: 31, deck: true }, { t: 'block', lane: 0, z: 44, deck: true },
  ], cells: [{ lane: 0, z: 26, n: 4 }] },

  { tier: 0, obstacles: [
    { t: 'barrier', lane: 0, z: 14 }, { t: 'drift', lane: 0, z: 27 },
    { t: 'block', lane: 2, z: 30, deck: true }, { t: 'barrier', lane: 1, z: 43, deck: true },
  ], cells: [{ lane: 1, z: 30, n: 4 }] },

  { tier: 1, obstacles: [
    { t: 'barrier', lane: 2, z: 10 }, { t: 'drift', lane: 2, z: 22 }, { t: 'block', lane: 1, z: 34 },
    { t: 'gate', lane: 1, z: 30, deck: true }, { t: 'barrier', lane: 0, z: 43, deck: true },
  ], cells: [{ lane: 0, z: 36, n: 3 }] },

  { tier: 1, obstacles: [
    { t: 'gate', lane: 1, z: 12 }, { t: 'drift', lane: 0, z: 24 }, { t: 'drift', lane: 2, z: 24 },
    { t: 'block', lane: 1, z: 8, deck: true }, { t: 'barrier', lane: 2, z: 34, deck: true },
  ], cells: [{ lane: 1, z: 27, n: 5 }] },

  { tier: 2, obstacles: [
    { t: 'block', lane: 0, z: 10 }, { t: 'gate', lane: 1, z: 10 },
    { t: 'drift', lane: 2, z: 23 }, { t: 'barrier', lane: 1, z: 35 },
    { t: 'block', lane: 0, z: 29, deck: true }, { t: 'gate', lane: 2, z: 44, deck: true },
  ], cells: [{ lane: 0, z: 37, n: 3 }] },

  { tier: 2, obstacles: [
    { t: 'barrier', lane: 1, z: 9 }, { t: 'drift', lane: 1, z: 20 },
    { t: 'block', lane: 0, z: 31 }, { t: 'gate', lane: 2, z: 42 },
    { t: 'barrier', lane: 1, z: 6, deck: true }, { t: 'block', lane: 2, z: 33, deck: true },
  ], cells: [{ lane: 1, z: 34, n: 4 }] },
];

export function pickPattern(rng, tier, flight, storm) {
  const source = storm ? STORM_PATTERNS : flight ? FLIGHT_PATTERNS : PATTERNS;
  const pool = source.filter((p) => p.tier <= tier);
  return pool[rng.int(0, pool.length - 1)];
}

const _c = new THREE.Color();
const shade = (color, m) => _c.copy(color).multiplyScalar(m).clone();

// Obstacle shapes live in obstacles.js, one family per zone.

/** Sets of obstacles built per chunk. A run meets the same chunk about three times. */
const DRESSINGS = 3;

/**
 * Build one recyclable chunk for a zone: the road and scenery in one merged
 * mesh, the obstacles in `dressings`, one merged set per passage. CELLS and
 * RELAYS are pooled separately since they disappear.
 */
export function buildChunk(rng, pattern, materials, zone, { forks = false, rank = 0, bare = false } = {}) {
  const pal = resolvePalette(zone);
  const b = new Builder({ outward: true });
  const flight = !!zone.props.flight;

  // In a flight zone the pattern carries its own grid cells and rings; there
  // is no separate feature table because the whole zone is the feature.
  const wanted = flight ? 'ring' : zone.props.feature;
  const kind = wanted === 'fork' && !forks ? null : wanted;
  const features = flight
    ? (pattern.rings || []).map((r) => ({ kind: 'ring', ...r }))
    : (kind && FEATURES[kind] ? FEATURES[kind][(rank + rng.int(0, 1)) % FEATURES[kind].length] : []).map((f) => ({
      kind, ...f, ...(kind === 'spring' ? { reach: zone.props.padReach ?? PAD_REACH } : null),
    }));
  // The Arcade turns every block into a bumper, so the authored phrases carry
  // straight over and the zone reads as the same track played by other rules.
  // `lift` has to be resolved HERE as well as on the collision record below.
  // Setting it only on the record drew every deck obstacle down on the road
  // while it went on colliding at deck height: invisible, and lethal from a
  // place with nothing in it.
  // On THE STACK an obstacle belongs to a floor, and the floors are spread by
  // z BAND rather than per obstacle: a whole row sharing a floor is what makes
  // that floor blocked, and a floor that is blocked is the only reason to
  // leave it. One obstacle per floor at random would just be sparse.
  // THE WALL IS THE WHOLE ZONE.
  //
  // Two versions of this were not a mechanic. Spread by lane, every floor held
  // one obstacle and none was ever blocked. Banded by z, a band still left
  // lanes open on its own floor, so a lane change answered it and the vertical
  // stayed optional — three roads playing exactly like one.
  //
  // A floors chunk therefore drops the pattern's placement entirely and emits
  // ONE ROW ACROSS ALL THREE LANES on one floor. There is no lane answer. The
  // only answer is the other floor, which is the sentence the zone exists to
  // say. One per chunk, so at this speed it asks about every 1.6 s.
  // Two chunks in three open with a road under soda. The wall that follows
  // stands on a road she can already be leaving, so the two never ask for two
  // changes in a row.
  const flooded = zone.props.floors && rank % 3 !== 0 ? rng.int(0, 2) : null;
  if (flooded !== null) features.push({ kind: 'flood', floor: flooded, from: 3 });
  const dry = flooded === 1 ? 1 : flooded === null ? rng.int(0, 2) : [0, 1, 2].filter((f) => f !== flooded)[rng.int(0, 1)];
  const floorRow = zone.props.floors
    ? { z: flooded === null ? 26 : 38, floor: dry, kinds: ['barrier', 'block', 'gate'] }
    : null;
  const floorOf = (o) => (zone.props.floors ? floorRow.floor : null);
  const kept = zone.props.floors
    ? [0, 1, 2].map((lane) => ({
      // Rotated per lane so the wall is three different objects rather than
      // the same one three times, which at speed reads as a texture.
      t: floorRow.kinds[(lane + floorRow.floor) % 3], lane, z: floorRow.z,
    }))
    : flight
      ? pattern.obstacles.map((o) => ({ ...o, spec: panelSpec(o.alt) }))
      : pattern.obstacles
      .filter((o) => !conflicts(o, features))
      .map((o) => (zone.props.bumpers && o.t === 'block' ? { ...o, t: 'bumper' } : o));

  if (!zone.props.floors && !flight) for (const f of features) kept.push(...(f.row ?? []));

  // The bumper chain is what pays for this drain, so a chunk without one is a
  // chunk the bar cannot survive.
  if (zone.props.bumpers && !kept.some((o) => o.t === 'bumper')) {
    if (kept.length) kept[0] = { ...kept[0], t: 'bumper' };
    else kept.push({ t: 'bumper', lane: 1, z: 24 });
  }

  if (bare) {
    kept.length = 0;
    // The current in The Vault is drawn through its hoops, and a hoop hurts nobody.
    if (!flight) features.length = 0;
  }

  // Road first, but it has to know the features: on The Docks the gaps are
  // holes in the deck, not markings on it.
  const cells = [];
  for (const row of (pattern.cells || [])) {
    const n = Math.round(row.n * (zone.props.cellRate ?? 1));
    for (let i = 0; i < n; i++) {
      const over = features.find((f) => f.rafts && row.z + i * 2.6 > f.from && row.z + i * 2.6 < f.to);
      cells.push({
        lane: over && !over.rafts.includes(row.lane) ? over.rafts[0] : row.lane,
        z: -(row.z + i * 2.6),
        y: row.alt !== undefined ? ALT_Y[row.alt] + FLIGHT_CENTRE : inTrench(features, row.z + i * 2.6) ? DIVE_Y + 1.15 : undefined,
      });
    }
  }

  // A bloom pad without a reason to use it is a decoration. Each one is paired
  // with a hedge across every lane, close enough to be inside the boosted arc
  // and too tall for a normal jump, plus a string of CELLS along that arc. So
  // the pad is both the only way through and the only way to the fuel.
  const extra = [];
  for (const f of features) {
    if (f.kind === 'fork') {
      // The island is emitted as ONE obstacle carrying its own length rather
      // than as a row of blocks. A row would let her thread between two of
      // them at speed, and a fork you can slip through the middle of is not a
      // fork. `d` is the whole island, and the collision test reads d/2 either
      // side of its centre, so a single record covers all twenty metres.
      extra.push({
        t: 'divider', lane: 1, z: (f.from + f.to) / 2,
        spec: { w: OBSTACLE.block.w, h: OBSTACLE.block.h, d: f.to - f.from, base: 0 },
      });
      continue;
    }
    if (f.kind !== 'spring') continue;
    for (let lane = 0; lane < 3; lane++) extra.push({ t: 'hedge', lane, z: f.z + f.reach });
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      cells.push({ lane: f.lane, z: -(f.z + 3 + t * f.reach * 1.33), y: 1.8 + Math.sin(t * Math.PI) * 3.4 });
    }
  }

  b.dry = !!zone.props.shaft;
  DECOR[zone.props.decor].build(b, pal, rng, { L: CHUNK_LEN, features, props: zone.props });
  if (zone.props.shaft) shaft(b, pal, rank);
  const liftOf = (o) => {
    const f = floorOf(o);
    if (f !== null) return FLOOR_Y[f];
    return o.deck ? DECK_Y : inTrench(features, o.z) ? DIVE_Y : 0;
  };
  const placed = [...kept, ...extra].map((o) => ({ ...o, lift: liftOf(o) }));
  for (const o of placed.filter((p) => !isDressed(p))) buildObstacle(b, pal, o, LANE_X[o.lane]);
  const dressed = placed.filter(isDressed);
  if (zone.props.floors) {
    // One sign per band, at the FIRST obstacle in it: signing the middle of a
    // band would put the arrow next to the thing it is warning about.
    // Twenty-four metres of warning, not fifteen. The answer is now a floor
    // change and nothing else, and a floor change is a 7.5 m move that settles
    // over about 0.6 s; at 33 the old distance left her arriving as she
    // committed. This is a second and a half, doubled by the fact that the
    // sign is the only lit thing on that stretch.
    const floor = floorRow.floor;
    // Always towards the middle road from an outer one, because the middle is
    // the only floor with a way out in both directions.
    const dir = floor === 2 ? -1 : floor === 0 ? 1 : (floorRow.z % 2 ? 1 : -1);
    floorSign(b, pal, FLOOR_Y[floor], floorRow.z - 24, dir);
  }
  for (const f of features) {
    if (f.kind === 'spring') springPad(b, pal, LANE_X[f.lane], -f.z);
    else if (f.kind === 'wilt') springPad(b, pal, LANE_X[f.lane], -f.z, true);
    else if (f.kind === 'gust') windsock(b, pal, -f.z, f.dir, zone.props.deckHalf ?? ROAD_HALF);
    else if (f.kind === 'ring') ringGate(b, pal, LANE_X[f.lane], -f.z, f.mode, f.alt !== undefined ? ALT_Y[f.alt] : null);
    else if (f.kind === 'belt') conveyor(b, pal, LANE_X[f.lane], f.from, f.to, f.dir);
    else if (f.kind === 'rail') rail(b, pal, LANE_X[f.lane], f.from, f.to);
    else if (f.kind === 'press') capperFrame(b, pal, LANE_X[f.lane], -f.z);
    else if (f.kind === 'fork') forkGates(b, pal, f);
    else if (f.kind === 'dive') flume(b, pal, f);
    else if (f.kind === 'laser') laserPosts(b, pal, f);
    else if (f.kind === 'deck') {
      upperDeck(b, pal, f);
      // The pad spans the road: the launch is not a lane decision, it is a
      // yes-or-no. Three of them so it reads as a ramp you cannot miss. A
      // continuation span has no pad, and building one at `-undefined` would
      // put NaN in the vertex buffer and take the whole chunk with it.
      if (f.pad !== undefined) {
        for (const lane of [0, 1, 2]) launchRamp(b, pal, LANE_X[lane], -f.pad);
      }
    }
  }

  if (flight) {
    currentRibbon(b, pal, features.map((f) => [LANE_X[f.lane], ALT_Y[f.alt] + FLIGHT_CENTRE, -f.z]));
  }

  const group = b.toGroup(materials);
  // The same places, other objects: the track shows one set per passage.
  const dressings = Array.from({ length: DRESSINGS }, (_, turn) => {
    const d = new Builder({ outward: true });
    const names = castForms(dressed, zone.props.obstacleKit, turn);
    const pieces = dressed.map((o, i) => {
      const before = d.tally();
      buildObstacle(d, pal, o, LANE_X[o.lane], names[i]);
      return [before, d.tally()];
    });
    const set = d.toGroup(materials);
    set.userData.pieces = pieces.map(([before, after]) => set.children.map((mesh) => {
      const from = before.get(mesh.name) ?? 0;
      return { mesh, from, count: after.get(mesh.name) - from };
    }).filter((part) => part.count > 0));
    set.visible = turn === 0;
    group.add(set);
    return set;
  });
  const obstacles = placed.map((o) => ({
    lane: o.lane,
    z: -o.z,
    type: o.t,
    spec: o.spec || OBSTACLE[o.t],
    // `deck: true` in a pattern puts the obstacle on the upper road. Kept as a
    // lift on top of the spec rather than baked into `base`, because the forms
    // read `base` for their own shape (a gate's clearance) and adding the deck
    // height to it would move the gap, not the gate.
    lift: o.lift,
    // Its place in `userData.pieces` of each set, or -1 for a fixed one.
    piece: dressed.indexOf(o),
  }));
  return { group, dressings, obstacles, cells, features };
}
