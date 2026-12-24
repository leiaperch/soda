import * as THREE from 'three';
import { LANE_X, ROAD_HALF, CHUNK_LEN } from './layout.js';
import {
  shade, WHITE, FOAM, LAKE_Y, crownCap, bottle, can, straw, foamRaft, iceCube, ball, ribbon, pipeline, neonArch,
} from './soda/vessels.js';

/**
 * THE BOTTLING PLANT, in chrome and clear plastic: three decks floating on a lake
 * of soda, bottles the size of buildings, and a bottle cap for a hammer.
 *
 * Every solid here is a profile turned, swept or inflated by the Builder. The
 * chunk's Builder must be created with `outward: true`.
 */

// ---------- the road --------------------------------------------------------

/** Everything that is not an obstacle or a hammer. */
export function buildPlant(b, pal, rng) {
  const L = CHUNK_LEN;
  const [cherryRed, grape, blue, mint, cream, lemon] = pal.facades;
  const flavours = [cherryRed, blue, grape, mint];

  b.slab('lake', 0, LAKE_Y, -L / 2, 260, L, pal.road);
  for (const [i, x] of LANE_X.entries()) ribbon(b, x, 0, L, { seam: pal.lane, paint: () => (i === 1 ? pal.kerb : pal.deck) });
  for (const s of [-1, 1]) pipeline(b, s * (ROAD_HALF - 0.75), -0.05, 0, L, 0.48, pal.edge);
  neonArch(b, -12, 9.4, cherryRed);

  // Fixed stations. Only the flavour, the fill and the lean are drawn.
  const first = rng.int(0, flavours.length - 1);
  let k = first;
  for (const side of [-1, 1]) {
    for (const [z, kind] of side < 0
      ? [[7, 'bottle'], [21, 'can'], [35, 'bottle']]
      : [[2, 'can'], [16, 'bottle'], [30, 'bottle'], [42, 'can']]) {
      const x = side * (ROAD_HALF + rng.range(6.4, 7.6));
      const flavour = flavours[k++ % flavours.length];
      if (kind === 'bottle') {
        const H = rng.range(11.5, 14);
        bottle(b, x, LAKE_Y - 0.7, -z, H, flavour, {
          fill: rng.range(0.56, 0.8), cap: rng.chance(0.55) ? lemon : null, label: cream,
        });
        if (rng.chance(0.4)) straw(b, x, LAKE_Y + H * 0.62, -z, H * 0.75, 0.2, -side, cream, cherryRed);
      } else {
        can(b, x, LAKE_Y - 0.5, -z, rng.range(5.2, 6.4), flavour, { stripe: cream });
      }
      foamRaft(b, rng, x - side * 2.1, -z + 1.2, 0.8);
    }

    // Small things afloat close to the road, below the line of sight.
    iceCube(b, rng, side * (ROAD_HALF + 1.9), -rng.range(8, 14), 1.1);
    iceCube(b, rng, side * (ROAD_HALF + 2.9), -rng.range(26, 30), 0.85);
    ball(b, side * (ROAD_HALF + 2.3), LAKE_Y + 0.9, -rng.range(38, 45), 0.75, [cream, cherryRed], { key: 'chrome' });

    // The skyline: the same bottles, five times the size, half lost in the haze.
    const far = flavours[(first + (side > 0 ? 2 : 1)) % flavours.length];
    bottle(b, side * rng.range(33, 38), LAKE_Y - 3, -rng.range(6, 16), rng.range(30, 38), far,
      { fill: 0.7, cap: cream, label: cream, seg: 12, shell: false });
    can(b, side * rng.range(26, 30), LAKE_Y - 2, -rng.range(28, 34), rng.range(12, 16),
      flavours[(first + 3) % flavours.length], { stripe: cream, seg: 12 });
    bottle(b, side * rng.range(50, 58), LAKE_Y - 3, -rng.range(34, 44), rng.range(34, 46),
      flavours[(first + 2) % flavours.length], { fill: 0.74, cap: lemon, label: cream, seg: 12, shell: false });
  }
}

// ---------- the hammer ------------------------------------------------------

const INK = new THREE.Color('#14143a');
const POST_X = 1.5;
const POST_TOP = 7.0;

/** The capper's gantry, and the target on the lane it owns. */
export function capperFrame(b, pal, x, z) {
  const [cherryRed, , , , cream, lemon] = pal.facades;
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push([x - POST_X, LAKE_Y + (POST_TOP - LAKE_Y) * (i / 10), z]);
  for (let i = 1; i < 10; i++) {
    const t = Math.PI - (i / 10) * Math.PI;
    pts.push([x + Math.cos(t) * POST_X, POST_TOP + Math.sin(t) * 0.8, z]);
  }
  for (let i = 0; i <= 10; i++) pts.push([x + POST_X, POST_TOP - (POST_TOP - LAKE_Y) * (i / 10), z]);
  // Hazard stripes: this is the only thing in the zone that wears them.
  b.hose('gloss', pts, 0.24, 10, (t) => (Math.floor(t * 30) % 2 ? INK : lemon));
  b.lathe('chrome', x, 6.55, z, [[0.36, 0], [0.62, 0.1], [0.62, 1.1], [0.4, 1.35], [0, 1.4]], 16, cream);

  b.lathe('emissive', x, 0.03, z, [[1.12, 0.012], [0.92, 0.012]], 28, shade(pal.accentGlow, 0.95));
  b.lathe('emissive', x, 0.03, z, [[0.46, 0.012], [0, 0.012]], 20, shade(pal.accentGlow, 0.95));
}

/**
 * The hammer itself: a crown cap on two chrome rods, built at the origin with
 * its teeth at y = 0, because `headY()` is the height of the underside.
 */
export function capperHead(b, pal) {
  const [cherryRed, , , , cream, lemon] = pal.facades;
  crownCap(b, 0, 0, 0, 1.16, lemon);
  b.lathe('gloss', 0, 0.5, 0, [[0.78, 0], [0.7, 0.12], [0.46, 0.22], [0.42, 0.42], [0, 0.44]], 18, cherryRed);
  // Two rods, not one: the camera follows her under the gantry, between them.
  for (const side of [-1, 1]) {
    b.lathe('chrome', side * 0.62, 0.45, 0, [[0.15, 0], [0.15, 5.6]], 12, cream);
  }
}

// ---------- obstacles -------------------------------------------------------

export const PLANT_BARRIERS = {
  /** Three fat cans lying across the lane in a chrome tray. Jump it. */
  sixpack(b, pal, x, z, s) {
    const [cherryRed, , blue, , cream] = pal.facades;
    const w = s.w * 0.98;
    b.puff('chrome', x, 0.17, z, w + 0.1, 0.34, s.d + 0.34, cream, { square: 0.45 });
    const len = w / 3;
    for (let i = 0; i < 3; i++) {
      can(b, x - w / 2 + i * len + 0.02, s.h * 0.56, z, len - 0.04, i === 1 ? cherryRed : blue,
        { axis: 'x', r: s.h * 0.43, stripe: cream, seg: 20 });
    }
  },
};

export const PLANT_GATES = {
  /** A U of clear pipe across one lane, foam at both mouths. Slide it. Its arms
   *  stop below the camera, which follows her straight through. */
  fillpipe(b, pal, x, z, s) {
    const [, , , mint, cream, lemon] = pal.facades;
    const R = 0.58;
    const y = s.base + R + 0.12;
    const half = s.w / 2 - 0.12;
    const run = [];
    for (let i = 0; i <= 2; i++) run.push([x - half, y + 1.35 - (i / 2) * 0.75, z]);
    for (let i = 1; i < 6; i++) {
      const t = (i / 6) * Math.PI * 0.5;
      run.push([x - half + 0.6 * (1 - Math.cos(t)), y + 0.6 * (1 - Math.sin(t)), z]);
    }
    for (let i = 0; i <= 4; i++) run.push([x - half + 0.6 + (i / 4) * (2 * half - 1.2), y, z]);
    const back = run.slice(0, -5).reverse().map(([px, py, pz]) => [2 * x - px, py, pz]);
    const path = [...run, ...back.slice(1)];
    b.hose('gel', path, R, 16, shade(mint, 1).lerp(WHITE, 0.25));
    b.hose('soda', path, R * 0.74, 12, mint);
    for (const side of [-1, 1]) {
      b.puff('chrome', x + side * half, y + 1.4, z, R * 2.1, 0.62, R * 2.1, FOAM, { square: 1, nu: 14, nv: 7 });
    }
    for (const side of [-1, 0, 1]) {
      b.lathe('chrome', x + side * 0.52 - 0.11, y, z, [[R, 0], [R * 1.16, 0.03], [R * 1.16, 0.19], [R, 0.22]],
        18, side ? cream : lemon, { axis: 'x' });
    }
    b.puff('emissive', x, s.base + 0.07, z, s.w * 0.74, 0.12, 0.2, shade(pal.edge, 1.0), { nu: 10, nv: 4 });
  },
};

export const PLANT_BLOCKS = {
  /** A bottle standing square in the lane. Go round it. */
  bottle(b, pal, x, z, s) {
    const [, grape, , , cream, lemon] = pal.facades;
    const H = s.w / 0.284;
    bottle(b, x, 0, z, H, grape, { fill: 0.66, cap: lemon, label: cream, seg: 22 });
    b.puff('chrome', x, 0.12, z, s.w * 1.02, 0.3, s.w * 1.02, cream, { square: 0.9 });
  },
};
