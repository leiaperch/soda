import { LANE_X, ROAD_HALF, FLOOR_Y } from '../layout.js';
import { WHITE, PROFILES, vessel, ribbon, disc, ball, bottle } from './vessels.js';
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
  barriers: {
    /** Stoppered tubes lying in their tray. Jump it. */
    tubes(b, pal, x, z, s) {
      const F = pal.facades, w = s.w * 0.92;
      b.puff('chrome', x, 0.16, z, s.w, 0.34, s.d * 1.2, F[4], { square: 0.4 });
      for (const [y, dz, c] of [[0.42, 0.2, 0], [0.42, -0.2, 1], [0.78, 0, 5]]) {
        const r = 0.235;
        b.lathe('gel', x - w / 2, y, z + dz, [[0, 0], [r * 0.6, 0.03], [r, 0.2], [r, w * 0.86]], 14, WHITE, { axis: 'x' });
        b.lathe('gloss', x - w / 2, y, z + dz, [[0, 0.05], [r * 0.5, 0.07], [r * 0.8, 0.22], [r * 0.8, w * 0.8], [0, w * 0.8]], 12, F[c], { axis: 'x' });
        b.lathe('gloss', x - w / 2, y, z + dz, [[r * 1.08, w * 0.84], [r * 1.08, w * 0.9], [r * 0.94, w], [0, w]], 14, F[3], { axis: 'x' });
      }
    },
  },
  gates: {
    /** The shelf above, with its row of ring pulls. */
    shelf(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 0.22;
      b.puff('gloss', x, y, z, s.w * 1.06, 0.4, s.d * 1.3, F[5], { square: 0.3, nu: 18, nv: 7 });
      for (let i = -1; i <= 1; i++) {
        const c = F[[0, 2, 1][i + 1]];
        b.lathe('gloss', x + i * 0.72, y + 0.2, z, [[0, 0], [0.26, 0], [0.31, 0.08], [0.31, 0.92], [0.25, 1.04], [0, 1.04]], 16, c,
          { paint: (h) => (h > 0.3 && h < 0.66 ? F[4] : c) });
      }
    },
  },
  blocks: {
    /** A crate of tubes, standing. */
    crate(b, pal, x, z, s) {
      const F = pal.facades;
      b.puff('gloss', x, 0.62, z, s.w * 0.98, 1.24, s.d * 1.05, F[3], { square: 0.22, nu: 20, nv: 9 });
      b.puff('chrome', x, 0.72, z + s.d * 0.5, s.w * 0.5, 0.4, 0.12, F[4], { square: 0.5, nu: 12, nv: 6 });
      for (const [i, dx] of [-0.72, 0, 0.72].entries()) vessel(b, x + dx, 0.5, z, s.h * 0.86, PROFILES.tube, F[[0, 2, 5][i]], { fill: 0.76, seg: 16 });
    },
  },
};
