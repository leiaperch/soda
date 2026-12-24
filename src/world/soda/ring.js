import { LANE_X, ROAD_HALF } from '../layout.js';
import { WHITE, LAKE_Y, PROFILES, vessel, lake, ribbon, pipeline, hoop, cellTower, ball, straw, foamRaft } from './vessels.js';

/** THE RING. Strawberry; its container is the pressure cell, stacked into orbital towers. */

export const ring = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 2.4, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
    }
    for (const s of [-1, 1]) pipeline(b, s * (ROAD_HALF - 0.75), -0.05, 0, L, 0.45, pal.edge);

    // She runs through the hoops: their lower third is under the lake.
    for (const [i, z] of [12, 36].entries()) {
      hoop(b, 0, 2.2, -z, 9.2, 0.62, pal.archTints[(i + rng.int(0, 2)) % pal.archTints.length], { up: true, joints: 9, seg: 9, n: 40, core: 'emissive' });
    }

    const first = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [4, 24, 42] : [1, 20, 30];
      cellTower(b, at(rng.range(7, 8)), LAKE_Y - 0.4, -zs[0], 2.6, 6, F, first);
      vessel(b, at(7.4), LAKE_Y - 0.6, -zs[1], rng.range(8.5, 10), PROFILES.coupe, F[(first + 1) % 4], { fill: 0.9, seg: 20 });
      hoop(b, at(7.4), LAKE_Y + 6.4, -zs[1], 4.1, 0.16, F[(first + 2) % 4], { n: 30 });
      cellTower(b, at(rng.range(8, 9)), LAKE_Y - 0.4, -zs[2], 2.1, 5, F, first + 2);
      for (const z of [8, 17, 29, 40]) {
        const near = at(rng.range(2.2, 3.2));
        if (z % 2) ball(b, near, LAKE_Y + 0.35, -z, 0.75, [F[(z + first) % 4], WHITE]);
        else hoop(b, near, LAKE_Y + 0.12, -z, 0.95, 0.34, F[(z / 2 + first) % 4], { seg: 8, n: 20 });
      }
      ball(b, at(4.6), LAKE_Y + 1.1, -rng.range(32, 36), 0.9, [WHITE, F[0]], { key: 'chrome' });
      foamRaft(b, rng, at(4.4), -rng.range(10, 14), 1.1);

      hoop(b, s * rng.range(36, 42), 5, -rng.range(4, 14), 13, 2.6, F[(first + 1) % 4], { up: true, joints: 12, seg: 8, n: 30 });
      cellTower(b, s * rng.range(24, 27), LAKE_Y - 1, -rng.range(26, 36), 4.6, 7, F, first + 1, { seg: 12 });
      const H = rng.range(24, 30), X = s * rng.range(52, 58), Z = -rng.range(32, 42);
      vessel(b, X, LAKE_Y - 2, Z, H, PROFILES.tumbler, F[(first + 3) % 4], { fill: 0.8, seg: 14, far: true });
      straw(b, X, LAKE_Y + H * 0.5, Z, H * 0.8, 0.6, -s, F[4], F[0]);
    }
  },

  barriers: {
    /** Clear rings standing on edge. Jump them. */
    floats(b, pal, x, z, s) {
      const r = s.h * 0.24, R = s.h / 2 - r * 1.15;
      for (const [i, dx] of [-0.72, 0, 0.72].entries()) {
        hoop(b, x + dx, s.h / 2, z + (i % 2) * 0.12 - 0.06, R, r, pal.facades[i % 2 ? 2 : 0], { up: true, joints: 8, seg: 9, n: 24 });
      }
    },
  },
  gates: {
    /** Four conduits clamped together between two orbs. */
    noodles(b, pal, x, z, s) {
      const y = s.base + 0.39;
      for (const [i, [dy, dz]] of [[0, 0], [0.5, 0.18], [0.5, -0.3], [0.98, 0]].entries()) {
        const pts = Array.from({ length: 9 }, (_, k) => [x - s.w * 0.52 + (s.w * 1.04 * k) / 8, y + dy, z + dz]);
        b.hose(i % 2 ? 'chrome' : 'pearl', pts, 0.29, 12, pal.facades[[0, 1, 3, 2][i]]);
      }
      for (const side of [-1, 1]) {
        b.lathe('chrome', x + side * 0.72 - 0.1, y + 0.48, z - 0.04, [[0.8, 0], [0.86, 0.04], [0.86, 0.16], [0.8, 0.2]], 18, WHITE, { axis: 'x' });
        ball(b, x + side * s.w * 0.52, y + 0.5, z, 0.62, [pal.accentGlow, WHITE]);
      }
    },
  },
  blocks: {
    /** A short tower of cells, planted in the lane. */
    stack(b, pal, x, z, s) {
      cellTower(b, x, 0, z, s.w * 0.46, 4, pal.facades, 0, { seg: 22, taper: 0.3 });
    },
  },
};
