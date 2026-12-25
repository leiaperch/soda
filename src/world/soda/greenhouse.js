import { LANE_X, ROAD_HALF } from '../layout.js';
import {
  shade, WHITE, LAKE_Y, PROFILES, vessel, lake, ribbon, pipeline, tube, disc, bottle, foamRaft, leaf,
} from './vessels.js';

/** THE GREENHOUSE. Lime and mint, grown in chrome; its containers are the infusion jug and the bell jar. */

/** A sprig: pairs of leaves up a stem, smaller towards the tip. */
function sprig(b, x, y, z, h, color, stem, turn = 0) {
  b.hose('chrome', [[x, y, z], [x + h * 0.03, y + h * 0.4, z], [x - h * 0.02, y + h * 0.75, z], [x, y + h, z]], h * 0.022, 6, stem);
  for (let i = 0; i < 4; i++) {
    const t = 0.24 + i * 0.23, len = h * (0.52 - i * 0.09);
    for (const s of [0, Math.PI]) leaf(b, x, y + h * t, z, len, turn + s + i * 1.35, 0.6 + i * 0.12, shade(color, 0.9 + i * 0.07));
  }
}

/** A jug with a disc floating in it. */
function jug(b, x, y, z, H, pal, k, { seg = 20, far = false } = {}) {
  const F = pal.facades;
  vessel(b, x, y, z, H, PROFILES.pitcher, F[k % 4], { fill: 0.74, seg, far });
  if (!far) {
    disc(b, x, y + H * 0.36, z + H * 0.3, H * 0.15, F[(k + 1) % 4], { seg: 24 });
    sprig(b, x + H * 0.06, y + H * 0.7, z, H * 0.5, F[1], F[3], k);
  }
  const grip = Array.from({ length: 13 }, (_, i) => {
    const a = -Math.PI * 0.45 + (i / 12) * Math.PI * 0.95;
    return [x + H * (0.24 + Math.cos(a) * 0.2), y + H * (0.55 + Math.sin(a) * 0.24), z];
  });
  b.hose('chrome', grip, H * 0.028, 8, F[4]);
}

/** A bell jar over a growing bottle. */
function cloche(b, x, y, z, r, h, pal, k) {
  const F = pal.facades;
  b.lathe('chrome', x, y, z, [[0, 0.3], [r * 1.1, 0.3], [r * 1.14, 0.18], [r * 1.1, 0]], 22, F[4]);
  b.lathe('bubble', x, y + 0.3, z, [[r, 0], [r, h * 0.55], [r * 0.9, h * 0.76], [r * 0.62, h * 0.92], [r * 0.25, h * 0.99], [0, h]], 22, WHITE);
  b.puff('gloss', x, y + 0.3 + h * 1.04, z, r * 0.3, r * 0.3, r * 0.3, F[5], { square: 1, nu: 10, nv: 6 });
  bottle(b, x, y + 0.3, z, h * 0.8, F[k % 4], { fill: 0.66, label: F[4], seg: 14 });
  for (let i = 0; i < 5; i++) leaf(b, x, y + 0.35, z, r * 0.85, i * 1.26 + k, 0.5, i % 2 ? F[1] : F[3]);
}

export const greenhouse = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 4, dip: 0.16, half: 1.2, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
    }
    for (const s of [-1, 1]) {
      pipeline(b, s * (ROAD_HALF - 0.75), -0.05, 0, L, 0.42, pal.edge);
      // Banks: mercury and clear jelly by turns.
      for (let z = 3; z < L; z += 6) {
        const x = s * (ROAD_HALF + rng.range(3.4, 4.6));
        b.puff(z % 12 === 3 ? 'pearl' : 'chrome', x, LAKE_Y, -z, 6.2, 2.0, 6.6, z % 12 === 3 ? F[1] : shade(F[0], 1).lerp(WHITE, 0.5), { square: 0.9, nu: 20, nv: 6 });
        sprig(b, x - s * 1.7, LAKE_Y + 0.7, -z + 1.4, rng.range(1.8, 2.6), F[z % 12 === 3 ? 0 : 1], F[3], z);
      }
    }
    // The vault: clear ribs, one of them carrying a vine.
    for (const [i, z] of [8, 24, 40].entries()) {
      const rib = Array.from({ length: 31 }, (_, j) => {
        const a = (j / 30) * Math.PI;
        return [Math.cos(a) * 11.5, LAKE_Y + Math.sin(a) ** 0.8 * 13, -z];
      });
      b.hose('gel', rib, 0.36, 9, pal.archTints[i % pal.archTints.length]);
      b.hose('chrome', rib, 0.14, 6, WHITE);
      for (let j = 4; j < 27; j += 3) leaf(b, ...rib[j], 1.6, j * 1.7, -0.5, j % 2 ? F[0] : F[1]);
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const zs = s < 0 ? [2, 18, 33] : [12, 27, 44];
      jug(b, s * (ROAD_HALF + 8.6), -0.6, -zs[0], rng.range(7.5, 9), pal, k);
      cloche(b, s * (ROAD_HALF + 7.6), -0.2, -zs[1], 2.3, 6.4, pal, k + 1);
      sprig(b, s * (ROAD_HALF + 7.2), -0.6, -zs[2], rng.range(6, 7.5), F[1], F[3], k);
      sprig(b, s * (ROAD_HALF + 9.4), -0.6, -zs[2] - 3, 8.5, F[0], F[3], k + 2);
      foamRaft(b, rng, s * (ROAD_HALF + 0.9), -rng.range(5, 44), 0.55);

      jug(b, s * rng.range(28, 33), LAKE_Y - 1, -rng.range(4, 14), rng.range(19, 24), pal, k + 1, { seg: 14, far: true });
      sprig(b, s * rng.range(24, 27), LAKE_Y - 1, -rng.range(26, 34), 17, F[1], F[3], k);
      jug(b, s * rng.range(50, 58), LAKE_Y - 2, -rng.range(30, 42), rng.range(28, 34), pal, k + 2, { seg: 12, far: true });
    }
  },

  barriers: {
    /** A growing tube laid across the lane: sprouts inside, chrome ends. Jump it. */
    cucumber(b, pal, x, z, s) {
      const F = pal.facades, r = s.h * 0.43, w = s.w * 0.98, y = r + 0.05;
      b.lathe('gel', x - w / 2, y, z, [[r, 0.1], [r, w - 0.1]], 24, F[0], { axis: 'x' });
      b.lathe('soda', x - w / 2, y, z, [[r * 0.7, 0.1], [r * 0.7, w - 0.1]], 18, F[3], { axis: 'x', level: w + 1 });
      for (const at of [0, w / 2 - 0.09, w - 0.18]) {
        b.lathe('chrome', x - w / 2 + at, y, z, [[0, 0], [r * 0.8, 0], [r * 1.05, 0.04], [r * 1.05, 0.14], [r * 0.8, 0.18], [0, 0.18]], 24, WHITE, { axis: 'x' });
      }
      for (const dx of [-0.5, 0.5]) leaf(b, x + dx, y + r * 0.9, z, 0.5, dx > 0 ? 0.4 : 2.7, 0.35, F[1]);
    },
  },
  gates: {
    /** A vine across the lane, leaves up. */
    garland(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 0.34;
      const pts = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12 - 0.5;
        return [x + t * s.w * 1.1, y + t * t * 3 + Math.sin(i * 1.6) * 0.06, z];
      });
      tube(b, pts, 0.2, 10, F[3], { joints: 5, core: 'emissive' });
      for (let i = 1; i < 12; i++) leaf(b, pts[i][0], pts[i][1] + 0.08, z, 0.95, Math.PI * (0.5 + (i % 2 ? 0.28 : -0.28)), 0.9, i % 2 ? F[0] : F[1]);
      for (const i of [3, 6, 9]) {
        b.puff('chrome', pts[i][0], pts[i][1] + 0.34, z + 0.2, 0.5, 0.5, 0.5, F[2], { square: 1, nu: 12, nv: 7 });
      }
    },
  },
  blocks: {
    /** An infusion jug left on the path. */
    jug(b, pal, x, z, s) {
      const H = s.w / 0.62;
      b.puff('gloss', x, 0.1, z, s.w, 0.24, s.w, pal.facades[4], { square: 0.9 });
      jug(b, x - 0.12, 0.1, z, H, pal, 2);
    },
  },
  // Three abreast make one wall, so each fills its lane from side to side.
  hedges: {
    /** A planted tank: chrome edges, clear walls, sprigs in the drink. */
    terrarium(b, pal, x, z, s) {
      const F = pal.facades, w = s.w - 0.04, d = s.d * 0.8, h = s.h - 0.5;
      b.puff('gloss', x, 0.22, z, w, 0.44, d, shade(F[3], 0.5), { square: 0.12, nu: 14, nv: 5 });
      b.puff('gel', x, h / 2 + 0.36, z, w * 0.98, h, d * 0.96, F[1], { square: 0.08, nu: 16, nv: 8 });
      b.puff('pearl', x, 0.62, z, w * 0.9, 0.7, d * 0.84, F[0], { square: 0.5, nu: 14, nv: 6 });
      for (const [i, dx] of [-0.75, 0.05, 0.8].entries()) sprig(b, x + dx, 0.7, z + 0.1 - (i % 2) * 0.35, 1.5 + (i % 2) * 0.35, i % 2 ? F[1] : F[0], F[3], i * 1.9);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.hose('chrome', [[x + sx * w * 0.485, 0.3, z + sz * d * 0.47], [x + sx * w * 0.485, s.h - 0.2, z + sz * d * 0.47]], 0.07, 6, WHITE);
      }
      b.puff('chrome', x, s.h - 0.2, z, w, 0.3, d, WHITE, { square: 0.14, nu: 14, nv: 5 });
    },
    /** A crate of tall bottles, shoulder to shoulder. */
    bottlewall(b, pal, x, z, s) {
      const F = pal.facades;
      b.puff('gloss', x, 0.45, z, s.w - 0.04, 0.9, s.d * 0.84, F[3], { square: 0.14, nu: 16, nv: 6 });
      for (const y of [0.3, 0.62]) b.box('gloss', x, y, z + s.d * 0.425, s.w * 0.84, 0.12, 0.05, shade(F[3], 0.3));
      for (const [i, dx] of [-0.87, 0, 0.87].entries()) bottle(b, x + dx, 0.3, z + 0.3, s.h * 0.94, F[i], { fill: 0.68, label: F[4], seg: 12 });
    },
  },
};
