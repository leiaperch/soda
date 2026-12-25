import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, PROFILES, vessel, lake, ribbon, pipeline, hoop, waxLamp, foamRaft, iceCube, crownCap } from './vessels.js';

/** THE SPLIT. Two flavours that never mix: hot cinnamon on the left, ice mint on the right. Its containers are the flask and the wax lamp. */

/** A boiling flask on its ring, steam above it. */
function boiler(b, x, y, z, H, flavour, pal, { far = false, seg = 20 } = {}) {
  const F = pal.facades;
  b.hose('gloss', [[x - H * 0.3, y, z], [x - H * 0.24, y + H * 0.2, z]], H * 0.03, 7, F[5]);
  b.hose('gloss', [[x + H * 0.3, y, z], [x + H * 0.24, y + H * 0.2, z]], H * 0.03, 7, F[5]);
  vessel(b, x, y + H * 0.12, z, H, PROFILES.flask, flavour, { fill: 0.46, seg, far });
  for (const [dx, dy, r] of [[0, 1.16, 0.16], [0.1, 1.32, 0.12], [-0.05, 1.45, 0.08]]) {
    b.puff(far ? 'gloss' : 'bubble', x + dx * H, y + dy * H, z, r * H, r * H, r * H, WHITE, { square: 1, nu: 12, nv: 7 });
  }
}

export const split = {
  build(b, pal, rng, { L }) {
    const F = pal.facades, [hot, cold] = pal.archTints;
    lake(b, hot, L, { from: -130, half: 0 });
    lake(b, cold, L, { from: 0, half: 130 });
    const tints = [shade(hot, 1).lerp(WHITE, 0.5), pal.kerb, shade(cold, 1).lerp(WHITE, 0.5)];
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 1.6, half: 1.2, seam: [hot, pal.lane, cold][i], paint: (k) => (k % 4 < 2 ? tints[i] : pal.kerb) });
    }
    pipeline(b, -(ROAD_HALF - 0.75), -0.05, 0, L, 0.45, hot);
    pipeline(b, ROAD_HALF - 0.75, -0.05, 0, L, 0.45, cold);

    const k = rng.int(0, 1);
    // Left bank: everything boils.
    const l = (d) => -(ROAD_HALF + d);
    boiler(b, l(7.6), LAKE_Y - 0.3, -4, 7, F[k], pal);
    boiler(b, l(8.6), LAKE_Y - 0.3, -28, 8.4, F[1 - k], pal);
    for (const z of [12, 17, 21, 36, 41, 45]) {
      const h = rng.range(2.4, 5);
      waxLamp(b, l(rng.range(4.8, 8.4)), LAKE_Y - 0.3, -z, h, F[z % 2 ? 0 : 1], F[5], { seg: 14 });
    }
    for (const z of [8, 24, 33]) {
      b.puff('gloss', l(3), LAKE_Y + 0.1, -z, 1.6, 0.8, 1.6, F[5], { square: 1, nu: 14, nv: 7 });
      crownCap(b, l(2.4), LAKE_Y + 0.2, -z - 3, 0.6, F[0], 42);
    }
    boiler(b, -rng.range(32, 38), LAKE_Y - 1, -rng.range(6, 16), 24, F[0], pal, { far: true, seg: 14 });
    boiler(b, -rng.range(50, 58), LAKE_Y - 2, -rng.range(28, 42), 36, F[1], pal, { far: true, seg: 14 });

    // Right bank: the same lamps, frozen blue, between cubes.
    const r = (d) => ROAD_HALF + d;
    waxLamp(b, r(7.4), LAKE_Y - 0.6, -10, 8, F[2], F[4]);
    waxLamp(b, r(8.4), LAKE_Y - 0.6, -34, 9.4, F[3], F[4]);
    waxLamp(b, r(5.4), LAKE_Y - 0.6, -23, 5, F[2], F[4]);
    for (const [i, z] of [3, 15, 19, 28, 41, 46].entries()) iceCube(b, rng, r(rng.range(2.6, 5)), -z, i % 2 ? 1.9 : 1.2);
    foamRaft(b, rng, r(3), -rng.range(22, 38), 1.3);
    waxLamp(b, rng.range(30, 35), LAKE_Y - 1, -rng.range(4, 14), 26, F[2], F[4]);
    waxLamp(b, rng.range(50, 56), LAKE_Y - 2, -rng.range(26, 42), 38, F[3], F[4]);
  },
  blocks: {
    /** A wax lamp standing in the lane. */
    icepop(b, pal, x, z, s) {
      const F = pal.facades;
      waxLamp(b, x, 0, z, s.w * 2.75, F[0], F[2], { seg: 24 });
      hoop(b, x, 0.16, z, s.w * 0.44, 0.13, F[2], { n: 24 });
    },
  },
};
