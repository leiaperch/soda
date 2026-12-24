import * as THREE from 'three';
import { LANE_X, ROAD_HALF, CHUNK_LEN } from './layout.js';

/**
 * THE BOTTLING PLANT, blown in plastic: three air mattresses floating on a lake
 * of soda, bottles the size of buildings, and a bottle cap for a hammer.
 *
 * Every solid here is a profile turned, swept or inflated by the Builder. The
 * chunk's Builder must be created with `outward: true`.
 */

const _c = new THREE.Color();
const shade = (color, m) => _c.copy(color).multiplyScalar(m).clone();
const WHITE = new THREE.Color('#fff3fa');
const FOAM = new THREE.Color('#ffe9f5');

export const LAKE_Y = -1.15;

// ---------- bottles, cans, straws -------------------------------------------

/**
 * Straight long-neck with two inflated rings at the foot, `[radius, height]` as
 * fractions of its height. Kept away from any waisted "contour" profile: that
 * shape is a registered trademark.
 */
const BOTTLE = [
  [0, 0.012], [0.09, 0], [0.128, 0.008], [0.142, 0.04], [0.141, 0.075], [0.126, 0.1],
  [0.141, 0.125], [0.142, 0.16], [0.141, 0.195], [0.126, 0.22], [0.139, 0.245], [0.14, 0.3],
  [0.14, 0.52], [0.138, 0.58], [0.122, 0.645], [0.088, 0.7], [0.058, 0.755], [0.047, 0.82],
  [0.046, 0.945],
];

/** Radius of the bottle at a height, both as fractions. */
function bottleRadius(h) {
  for (let i = 2; i < BOTTLE.length; i++) {
    if (h <= BOTTLE[i][1]) {
      const [r0, h0] = BOTTLE[i - 1], [r1, h1] = BOTTLE[i];
      return r0 + (r1 - r0) * ((h - h0) / ((h1 - h0) || 1));
    }
  }
  return BOTTLE[BOTTLE.length - 1][0];
}

const CAP_TEETH = 21;
const crimp = (from, to, depth) => (h, a) => {
  const k = THREE.MathUtils.clamp((h - to) / (from - to), 0, 1);
  return 1 + Math.cos(a * CAP_TEETH) * depth * k;
};

/** A crown cap, teeth down, its lowest point at `y`. */
export function crownCap(b, x, y, z, r, color, seg = CAP_TEETH * 4) {
  const h = r * 0.42;
  b.lathe('gloss', x, y, z, [
    [r * 1.04, 0], [r * 1.0, h * 0.25], [r * 0.93, h * 0.62], [r * 0.86, h * 0.86],
    [r * 0.74, h * 0.98], [r * 0.4, h * 1.04], [0, h * 1.05],
  ], seg, color, { flute: crimp(0, h * 0.8, 0.055) });
  b.lathe('gloss', x, y, z, [[0, h * 0.5], [r * 0.9, h * 0.45], [r * 1.0, 0.01]], CAP_TEETH, shade(color, 0.6));
}

/**
 * A bottle of `flavour`, filled to `fill` of its height.
 * @param {number} seg - sides; far ones need fewer.
 */
export function bottle(b, x, y, z, H, flavour, { fill = 0.72, cap, label = WHITE, seg = 18, shell = true } = {}) {
  const wall = 0.93;
  const wet = [[0, 0.02]];
  for (const [r, h] of BOTTLE.slice(1)) if (h < fill) wet.push([r * wall, Math.max(h, 0.02)]);
  const top = bottleRadius(fill) * wall;
  wet.push([top, fill], [top, fill], [0, fill]);
  const metres = ([r, h]) => [r * H, h * H];
  b.lathe('soda', x, y, z, wet.map(metres), seg, flavour, { level: fill * H });
  const glass = shade(flavour, 1.0).lerp(WHITE, 0.45);
  if (shell) b.lathe('gel', x, y, z, BOTTLE.map(metres), seg, glass);
  // Too far for transparency to read: the empty neck is simply pale.
  else b.lathe('gloss', x, y, z, [[top, fill], ...BOTTLE.filter(([, h]) => h > fill)].map(metres), seg, glass);

  // The label sits on the waist, a hair proud of the glass.
  const band = [0.33, 0.35, 0.39, 0.43, 0.47, 0.49].map((h) => [bottleRadius(h) * 1.012 * H, h * H]);
  b.lathe('gloss', x, y, z, band, seg, label, {
    paint: (h) => (h < 0.35 * H || h > 0.47 * H ? shade(flavour, 1.1) : label),
  });
  if (cap) crownCap(b, x, y + H * 0.93, z, H * 0.064, cap, seg);
}

/** Sides of a can's painted wall: eight per drip, or the scallops turn to teeth. */
const DRIP_SEG = 32;

/** A drinks can, standing. `h` is its height; the radius follows from it. */
export function can(b, x, y, z, h, color, { stripe = WHITE, seg = 16, axis = 'y', r = h * 0.27 } = {}) {
  // Foam run over the lip: scalloped, so no can wears a brand's wave.
  const drip = (a) => h * (0.66 - 0.2 * Math.abs(Math.sin(a * 2)) ** 0.55);
  const bottom = () => h * 0.09, top = () => h * 0.89;
  for (const [from, to, c] of [[bottom, drip, color], [drip, top, stripe]]) {
    b.sheet('gloss', [from, to].map((edge) => Array.from({ length: DRIP_SEG + 1 }, (_, i) => {
      const a = (i / DRIP_SEG) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), v = edge(a);
      return axis === 'x'
        ? [[x + v, y - ca * r, z + sa * r], [0, -ca, sa], c]
        : [[x + ca * r, y + v, z + sa * r], [ca, 0, sa], c];
    })));
  }
  b.lathe('gloss', x, y, z, [[0, h * 0.03], [r * 0.7, 0], [r * 0.78, 0], [r, h * 0.09]], seg, WHITE, { axis });
  b.lathe('chrome', x, y, z, [
    [r, h * 0.89], [r * 0.84, h * 0.97], [r * 0.84, h], [r * 0.76, h], [r * 0.74, h * 0.965], [0, h * 0.965],
  ], seg, WHITE, { axis });
}

/** A bendy straw, striped along its length. */
function straw(b, x, y, z, reach, r, lean, a, c) {
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push([x + lean * 0.12 * reach * (i / 10), y + reach * 0.7 * (i / 10), z]);
  const [ex, ey] = pts[10];
  for (let i = 1; i <= 7; i++) {
    const t = (i / 7) * 1.15;
    pts.push([ex + lean * (1 - Math.cos(t)) * reach * 0.16, ey + Math.sin(t) * reach * 0.16, z]);
  }
  const [fx, fy] = pts[17];
  for (let i = 1; i <= 4; i++) pts.push([fx + lean * reach * 0.055 * i, fy + reach * 0.025 * i, z]);
  b.hose('gloss', pts, r, 9, (t) => (Math.floor(t * 21) % 2 ? a : c));
}

// ---------- afloat ----------------------------------------------------------

/** A raft of lather, as one lump and its smaller neighbours. */
function foamRaft(b, rng, x, z, size) {
  const n = 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(0, 1);
    const d = i === 0 ? 0 : size * 0.72;
    const s = size * (i === 0 ? 1.25 : rng.range(0.6, 0.95));
    b.puff('gloss', x + Math.cos(a) * d, LAKE_Y, z + Math.sin(a) * d, s * 1.5, s * 0.9, s * 1.5, FOAM,
      { square: 1, nu: 9, nv: 5 });
  }
}

function iceCube(b, rng, x, z, s) {
  b.at(x, LAKE_Y + s * 0.12, z, rng.range(0, 1.5));
  b.puff('gel', 0, 0, 0, s, s, s, new THREE.Color('#bfe9ff'), { square: 0.28, nu: 12, nv: 6 });
  b.puff('gloss', s * 0.08, s * 0.04, 0, s * 0.3, s * 0.36, s * 0.3, WHITE, { square: 0.7, nu: 6, nv: 4 });
  b.pop();
}

function cherry(b, x, z, s, red, stem) {
  b.puff('gloss', x, LAKE_Y + s * 0.18, z, s, s * 0.94, s, red, { square: 1, nu: 12, nv: 7 });
  b.hose('gloss', [[x, LAKE_Y + s * 0.6, z], [x + s * 0.12, LAKE_Y + s * 1.05, z],
    [x + s * 0.42, LAKE_Y + s * 1.45, z]], s * 0.045, 6, stem);
}

// ---------- the road --------------------------------------------------------

const RIB = 1.6;           // length of one inflated cell
const RIB_DIP = 0.13;      // how far the weld sinks between two cells
const MAT_HALF = 1.17;

/** One lane: a ribbed air mattress whose crests lie at road height. */
function mattress(b, x, len, color, seam) {
  const across = [
    [-MAT_HALF, -0.4, -1, 0.05], [-MAT_HALF + 0.1, -0.09, -0.75, 0.66],
    [-MAT_HALF + 0.3, -0.01, -0.22, 0.97], [0, 0.015, 0, 1],
    [MAT_HALF - 0.3, -0.01, 0.22, 0.97], [MAT_HALF - 0.1, -0.09, 0.75, 0.66],
    [MAT_HALF, -0.4, 1, 0.05],
  ];
  // Denser towards the weld, where all the curvature is.
  const steps = [0, 0.06, 0.2, 0.8, 0.94];
  const rows = [];
  const count = Math.round(len / RIB);
  for (let k = 0; k <= count; k++) {
    for (const t of (k === count ? [0] : steps)) {
      const swell = Math.sin(Math.PI * t) ** 0.45;
      const slope = t === 0 ? 0 : Math.cos(Math.PI * t) * (1 - swell * 0.6);
      const z = -(k + t) * RIB;
      const c = t === 0 ? seam : color;
      rows.push(across.map(([px, py, nx, ny]) => [
        [x + px * (0.965 + 0.035 * swell), py - RIB_DIP * (1 - swell), z], [nx, ny, slope * 0.8], c,
      ]));
    }
  }
  b.sheet('gloss', rows);
}

/** Clear side rails with drink running through them. */
function sideRails(b, pal, len) {
  for (const s of [-1, 1]) {
    const x = s * (ROAD_HALF - 0.75);
    const run = [];
    for (let z = 0; z <= len; z += 4) run.push([x, -0.05, -z]);
    b.hose('gel', run, 0.5, 12, shade(pal.edge, 1).lerp(WHITE, 0.4));
    b.hose('soda', run, 0.36, 8, pal.edge);
    for (let z = 4; z < len; z += 8) {
      b.lathe('gloss', x - 0.22, -0.05, -z, [[0.46, 0], [0.6, 0.06], [0.6, 0.38], [0.46, 0.44]], 12, WHITE,
        { axis: 'x' });
      b.puff('gloss', x, -0.62, -z, 1.0, 1.1, 0.9, pal.accent, { square: 0.6, nu: 8, nv: 4 });
    }
  }
}

/** A bouncy-castle arch, in two alternating colours. */
function bouncyArch(b, z, half, a, c) {
  const pts = [];
  const N = 44;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI;
    pts.push([Math.cos(t) * half, LAKE_Y + Math.sin(t) * (half * 1.12), z]);
  }
  const cells = 11;
  const pinch = (t) => 0.74 * (0.80 + 0.20 * Math.abs(Math.sin(t * cells * Math.PI)) ** 0.5);
  b.hose('gloss', pts, pinch, 10, (t) => (Math.min(cells - 1, Math.floor(t * cells)) % 2 ? a : c));
}

/** Everything that is not an obstacle or a hammer. */
export function buildPlant(b, pal, rng) {
  const L = CHUNK_LEN;
  const [cherryRed, grape, blue, mint, cream, lemon] = pal.facades;
  const flavours = [cherryRed, blue, grape, mint];

  b.slab('lake', 0, LAKE_Y, -L / 2, 260, L, pal.road);
  for (const [i, x] of LANE_X.entries()) mattress(b, x, L, i === 1 ? pal.kerb : pal.deck, pal.lane);
  sideRails(b, pal, L);
  bouncyArch(b, -12, 9.4, cream, cherryRed);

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
    cherry(b, side * (ROAD_HALF + 2.3), -rng.range(38, 45), 1.25, cherryRed, mint);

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

const POST_X = 1.5;
const POST_TOP = 7.0;

/** The capper's inflated gantry, and the target on the lane it owns. */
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
  b.hose('gloss', pts, 0.24, 10, (t) => (Math.floor(t * 30) % 2 ? cream : cherryRed));
  b.lathe('gloss', x, 6.55, z, [[0.36, 0], [0.62, 0.1], [0.62, 1.1], [0.4, 1.35], [0, 1.4]], 16, lemon);

  b.lathe('emissive', x, 0.03, z, [[1.12, 0.012], [0.92, 0.012]], 28, shade(pal.accentGlow, 0.95));
  b.lathe('emissive', x, 0.03, z, [[0.46, 0.012], [0, 0.012]], 20, shade(pal.accentGlow, 0.95));
}

/**
 * The hammer itself: a crown cap on two clear rods, built at the origin with
 * its teeth at y = 0, because `headY()` is the height of the underside.
 */
export function capperHead(b, pal) {
  const [cherryRed, , , , cream, lemon] = pal.facades;
  crownCap(b, 0, 0, 0, 1.16, lemon);
  b.lathe('gloss', 0, 0.5, 0, [[0.78, 0], [0.7, 0.12], [0.46, 0.22], [0.42, 0.42], [0, 0.44]], 18, cherryRed);
  // Two rods, not one: the camera follows her under the gantry, between them.
  for (const side of [-1, 1]) {
    b.lathe('gel', side * 0.62, 0.45, 0, [[0.17, 0], [0.17, 5.6]], 10, cream);
    b.lathe('soda', side * 0.62, 0.45, 0, [[0.11, 0], [0.11, 5.5]], 8, cherryRed, { level: 6 });
  }
}

// ---------- obstacles -------------------------------------------------------

export const PLANT_BARRIERS = {
  /** Three fat cans lying across the lane in an inflated tray. Jump it. */
  sixpack(b, pal, x, z, s) {
    const [cherryRed, , blue, , cream] = pal.facades;
    const w = s.w * 0.98;
    b.puff('gloss', x, 0.17, z, w + 0.1, 0.34, s.d + 0.34, cream, { square: 0.45 });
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
      b.puff('gloss', x + side * half, y + 1.4, z, R * 2.1, 0.62, R * 2.1, FOAM, { square: 1, nu: 14, nv: 7 });
    }
    for (const side of [-1, 0, 1]) {
      b.lathe('gloss', x + side * 0.52 - 0.11, y, z, [[R, 0], [R * 1.16, 0.03], [R * 1.16, 0.19], [R, 0.22]],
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
    b.puff('gloss', x, 0.12, z, s.w * 1.02, 0.3, s.w * 1.02, cream, { square: 0.9 });
  },
};
