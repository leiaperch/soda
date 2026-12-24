import { LANE_X, ROAD_HALF } from '../layout.js';
import {
  shade, WHITE, FOAM, LAKE_Y, PROFILES, vessel, lake, ribbon, pipeline, hoop, foamRaft, iceCube, shaker,
} from './vessels.js';

/** THE STORM. Blackcurrant, shaken; its container is the cocktail shaker, its weather is what comes out of it. */

/** A twister of quicksilver: a widening coil, beads at the foot. */
function twister(b, x, y, z, h, r, color, light, { seg = 9 } = {}) {
  const turns = 6, n = 66;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = t * turns * Math.PI * 2, k = r * (0.14 + 0.86 * t ** 1.5);
    return [x + Math.cos(a) * k + Math.sin(t * 5) * r * 0.25, y + h * t, z + Math.sin(a) * k];
  });
  b.hose('chrome', pts, (t) => (h / turns) * (0.2 + 0.36 * t) * Math.min(1, 0.1 + (1 - t) * 14), seg, light ? shade(color, 1).lerp(light, 0.25) : color);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    b.puff('chrome', x + Math.cos(a) * r * 0.42, y, z + Math.sin(a) * r * 0.42, r * 0.6, r * 0.42, r * 0.6, FOAM, { square: 1, nu: 9, nv: 5 });
  }
}

/** A bolt of bent tube. */
function bolt(b, x, y, z, h, color) {
  b.hose('emissive', [[x, y + h, z], [x - h * 0.13, y + h * 0.62, z], [x + h * 0.05, y + h * 0.58, z], [x - h * 0.1, y + h * 0.26, z],
    [x + h * 0.06, y + h * 0.24, z], [x - h * 0.04, y, z]], (t) => h * 0.035 * (1.1 - t), 6, color);
}

export const storm = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 1.6, half: 1.2, seam: pal.lane, paint: (k) => (Math.floor(k / 2 + i) % 2 ? pal.kerb : pal.deck) });
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      pipeline(b, s * (ROAD_HALF - 0.75), -0.05, 0, L, 0.45, pal.edge);
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [5, 21, 38] : [13, 30, 45];
      shaker(b, at(rng.range(7.4, 8.4)), LAKE_Y - 0.6, -zs[0], 11, F[k], F[4]);
      twister(b, at(rng.range(9, 10)), LAKE_Y, -zs[1], 13, 3.6, F[(k + 1) % 4], F[4]);
      vessel(b, at(7.6), LAKE_Y - 0.5, -zs[2], 8, PROFILES.tumbler, F[(k + 2) % 4], { fill: 0.72 });
      for (const [i, z] of [3, 11, 18, 26, 35, 43].entries()) {
        iceCube(b, rng, at(rng.range(2.4, 4.6)), -z, i % 2 ? 1.3 : 0.9);
        // Ice still in the air.
        b.at(at(rng.range(3, 6)), rng.range(4, 9), -z - 3, i);
        b.puff('gel', 0, 0, 0, 0.9, 0.9, 0.9, shade(F[3], 1).lerp(WHITE, 0.6), { square: 0.26, nu: 12, nv: 6 });
        b.pop();
      }
      foamRaft(b, rng, at(3.4), -rng.range(6, 20), 1.5);
      foamRaft(b, rng, at(5), -rng.range(26, 40), 1.8);
      bolt(b, at(rng.range(13, 15)), 5, -rng.range(12, 34), 12, F[5]);

      twister(b, s * rng.range(34, 40), LAKE_Y, -rng.range(6, 16), 34, 10, F[(k + 3) % 4], F[4], { seg: 6 });
      shaker(b, s * rng.range(27, 31), LAKE_Y - 2, -rng.range(28, 38), 27, F[(k + 2) % 4], F[4]);
      shaker(b, s * rng.range(54, 62), LAKE_Y - 3, -rng.range(24, 44), 44, F[(k + 1) % 4], F[4], { seg: 14 });
      bolt(b, s * rng.range(44, 50), 16, -rng.range(4, 20), 26, F[5]);
    }
  },
  barriers: {
    /** Ice thrown across the lane. Jump it. */
    ice(b, pal, x, z, s) {
      const F = pal.facades;
      for (const [dx, dz, c, ry, f] of [[-0.74, 0.02, 0.94, 0.3, 1], [0.06, -0.08, 0.76, -0.4, 2], [0.76, 0.06, 0.96, 0.15, 3]]) {
        b.at(x + dx, c * 0.52, z + dz, ry);
        b.puff('gel', 0, 0, 0, c * 0.84, c, c * 0.84, shade(F[f], 1).lerp(WHITE, 0.3), { square: 0.22, nu: 18, nv: 9 });
        b.puff('gloss', 0, 0, 0, c * 0.52, c * 0.62, c * 0.52, F[f], { square: 0.3, nu: 14, nv: 7 });
        b.pop();
      }
      b.puff('chrome', x, 0.05, z, s.w, 0.18, 0.9, FOAM, { square: 0.8, nu: 16, nv: 5 });
    },
  },
  gates: {
    /** The twisted bar spoon, blown across the lane. */
    spoon(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 0.36;
      for (const o of [0, Math.PI]) {
        const pts = Array.from({ length: 41 }, (_, i) => {
          const t = i / 40, a = t * Math.PI * 9 + o;
          return [x - s.w * 0.52 + s.w * 0.86 * t, y + Math.sin(a) * 0.14, z + Math.cos(a) * 0.14];
        });
        b.hose('chrome', pts, 0.17, 8, o ? F[4] : pal.accentGlow);
      }
      b.puff('chrome', x + s.w * 0.44, y + 0.05, z, 0.86, 0.66, 0.6, F[5], { square: 0.9, nu: 16, nv: 9 });
      hoop(b, x - s.w * 0.5, y + 0.2, z, 0.32, 0.13, F[5], { up: true, seg: 8, n: 20 });
      bolt(b, x - 0.1, y + 0.4, z, 1.6, F[5]);
    },
  },
  blocks: {
    /** The shaker itself. */
    shaker(b, pal, x, z, s) {
      const F = pal.facades;
      shaker(b, x, 0, z, s.w / 0.45, F[1], F[4], { seg: 28 });
      hoop(b, x, 0.14, z, 0.96, 0.2, F[2], { seg: 8, n: 24 });
    },
  },
};
