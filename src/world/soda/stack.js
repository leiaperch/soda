import { LANE_X, ROAD_HALF, FLOOR_Y } from '../layout.js';
import { PROFILES, vessel, ribbon, disc, ball, bottle } from './vessels.js';
import { stackFrame } from './mechanics.js';

/** THE STACK. Lime acid, inside the fridge: three shelves, and racks of tubes from floor to ceiling. */

const FLOOR = FLOOR_Y[0] - 3, H_ALL = FLOOR_Y[2] - FLOOR_Y[0];

/** A rack: two rails, tubes hanging through them. */
function rack(b, x, y, z, n, h, pal, k, { gap = 1.5, seg = 8, far = false } = {}) {
  const F = pal.facades, len = n * gap;
  for (const dy of [0.32, 0.82]) {
    b.hose('chrome', [[x, y + h * dy, z + 0.5], [x, y + h * dy, z - len / 2], [x, y + h * dy, z - len - 0.1]], h * 0.035, 7, F[4]);
  }
  for (let i = 0; i < n; i++) {
    vessel(b, x, y, z - gap * (i + 0.35), h, PROFILES.tube, F[(k + i) % 4], { fill: 0.5 + 0.28 * ((i * 7 + k) % 5) / 5, seg, far });
  }
}

export const stack = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    for (const [n, fy] of FLOOR_Y.entries()) {
      for (const [i, x] of LANE_X.entries()) {
        ribbon(b, x, 0, L, { cell: 4, dip: 0.12, half: 1.2, y: fy, under: true, fine: false, seam: pal.lane,
          paint: (k) => ((k + i + n) % 2 ? pal.kerb : pal.deck) });
      }
    }
    stackFrame(b, pal);
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      // One rack per shelf, staggered so no two floors show the same wall.
      for (const [n, fy] of FLOOR_Y.entries()) {
        const z = 2 + ((n * 16 + (s > 0 ? 8 : 0)) % 48);
        rack(b, at(4.6), fy - 1.2, -z, 6, 5.4, pal, k + n, { gap: 1.7 });
        ball(b, at(3.4), fy + 0.4, -((z + 18) % 46), 0.8, [F[(k + n) % 4], F[4]]);
        b.at(at(6), fy + 1.4, -((z + 26) % 46));
        disc(b, 0, 0, 0, 2.2, F[n % 2 ? 2 : 0], { seg: 32 });
        b.pop();
      }
      bottle(b, at(12), FLOOR, -rng.range(6, 18), H_ALL + 10, F[(k + 1) % 4], { fill: 0.72, cap: F[5], label: F[4], seg: 18 });
      bottle(b, at(13), FLOOR, -rng.range(30, 42), H_ALL + 6, F[(k + 2) % 4], { fill: 0.62, cap: F[4], label: F[4], seg: 18 });
      rack(b, s * rng.range(30, 34), FLOOR - 4, -4, 5, 36, pal, k + 1, { gap: 9, seg: 12, far: true });
      vessel(b, s * rng.range(56, 64), FLOOR - 6, -rng.range(10, 40), 58, PROFILES.flask, F[(k + 3) % 4], { fill: 0.5, seg: 14, far: true });
    }
  },
};
