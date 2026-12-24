import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, tube, ball, foamRaft, crownCap, heart } from './vessels.js';

/** HEARTLINE. Rose lemonade; its container is a heart-shaped flask. */

/** A clear heart two thirds full, stoppered. */
function flask(b, x, y, z, s, flavour, cap, { far = false } = {}) {
  heart(b, 'soda', x, y + s * 0.03, z, s * 0.93, s * 0.42, flavour, { level: 0.64, nu: far ? 22 : 28, nv: far ? 6 : 8 });
  if (!far) heart(b, 'gel', x, y, z, s, s * 0.5, shade(flavour, 1).lerp(WHITE, 0.5), { nu: 28, nv: 8 });
  b.lathe('chrome', x, y, z, [[s * 0.1, s * 0.78], [s * 0.1, s * 1.06], [s * 0.13, s * 1.08], [s * 0.13, s * 1.13]], 16, WHITE);
  crownCap(b, x, y + s * 1.08, z, s * 0.15, cap, far ? 21 : 42);
}

export const heartline = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 1.6, half: 1.2, seam: pal.lane, paint: (k) => (Math.floor(k / 3 + i) % 2 ? pal.kerb : pal.deck) });
    }
    for (const s of [-1, 1]) pipeline(b, s * (ROAD_HALF - 0.75), -0.05, 0, L, 0.45, F[0]);
    // An arch every sixteen metres. Its point is under the lake, so both sides cross
    // the surface outside the rails.
    for (const [i, z] of [8, 24, 40].entries()) {
      const pts = Array.from({ length: 45 }, (_, j) => {
        const u = Math.PI * 0.86 - (j / 44) * Math.PI * 1.72;
        const hx = 16 * Math.sin(u) ** 3, hy = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
        return [hx * 0.68, LAKE_Y + (hy + 13) * 0.55 - 1.9, -z];
      });
      const tint = pal.archTints[i % pal.archTints.length];
      tube(b, pts, 0.6, 11, tint);
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [2, 17, 33] : [10, 27, 44];
      flask(b, at(8.4), LAKE_Y - 0.5, -zs[0], 7.5, F[k], F[5]);
      b.hose('chrome', [[at(6), 3.2, -zs[1]], [at(6.2), 1, -zs[1]], [at(6), LAKE_Y, -zs[1]]], 0.04, 5, WHITE);
      heart(b, 'chrome', at(6), 3, -zs[1], 3, 1.5, F[(k + 1) % 4], { nu: 30, nv: 9 });
      heart(b, 'pearl', at(8.6), 5.4, -zs[1] - 1.5, 2.3, 1.2, F[(k + 3) % 4], { nu: 26, nv: 8 });
      b.hose('chrome', [[at(8.6), 5.4, -zs[1] - 1.5], [at(8.4), 2, -zs[1] - 1.5], [at(8.6), LAKE_Y, -zs[1] - 1.5]], 0.04, 5, WHITE);
      flask(b, at(7.4), LAKE_Y - 0.5, -zs[2], 6, F[(k + 2) % 4], F[4]);
      for (const z of [6, 14, 21, 31, 38, 46]) {
        const c = F[(z + k) % 4];
        if (z % 2) ball(b, at(rng.range(2.2, 3.4)), LAKE_Y + 0.35, -z, 0.6, [c, F[4]]);
        else heart(b, 'chrome', at(rng.range(2.2, 3.4)), LAKE_Y - 0.1, -z, 1.4, 0.8, c, { nu: 18, nv: 5 });
      }
      foamRaft(b, rng, at(4.6), -rng.range(8, 40), 1.1);
      heart(b, 'chrome', s * rng.range(32, 38), 3, -rng.range(6, 16), 19, 9, F[(k + 1) % 4], { nu: 28, nv: 7 });
      flask(b, s * rng.range(26, 30), LAKE_Y - 1, -rng.range(30, 38), 15, F[(k + 2) % 4], F[5], { far: true });
      flask(b, s * rng.range(54, 62), LAKE_Y - 3, -rng.range(24, 42), 34, F[(k + 3) % 4], F[4], { far: true });
    }
  },
  barriers: {
    /** Foil hearts in a row. Jump them. */
    sweethearts(b, pal, x, z, s) {
      const F = pal.facades;
      for (const [i, dx] of [-0.76, 0, 0.76].entries()) heart(b, 'chrome', x + dx, 0.02, z, s.h * 0.94, 0.62, [F[0], F[4], F[2]][i], { nu: 30, nv: 9 });
      b.puff('gloss', x, 0.1, z, s.w, 0.22, 0.8, F[0], { square: 0.5 });
    },
  },
  gates: {
    /** An arrow shot across the lane. */
    arrow(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 0.62, w = s.w * 0.52;
      tube(b, Array.from({ length: 13 }, (_, i) => [x - w + (2 * w * i) / 12, y, z]), 0.17, 10, F[1], { joints: 4, core: 'emissive' });
      for (const side of [-0.42, 0.42]) heart(b, 'chrome', x + side, s.base + 0.05, z, 1.3, 0.8, side < 0 ? F[0] : F[2], { nu: 30, nv: 9 });
      b.lathe('gloss', x + w - 0.1, y, z, [[0.44, 0], [0.4, 0.06], [0, 0.62]], 16, F[5], { axis: 'x' });
      for (const i of [0, 1, 2]) for (const k of [-1, 1]) {
        b.puff('gloss', x - w + 0.1 + i * 0.2, y + k * 0.28, z, 0.18, 0.5, 0.14, F[i % 2 ? 4 : 0], { square: 0.8, nu: 10, nv: 6 });
      }
    },
  },
  blocks: {
    /** The flask, in her lane. */
    flask(b, pal, x, z, s) {
      flask(b, x, 0.05, z, s.w * 1.04, pal.facades[2], pal.facades[5]);
      b.puff('gloss', x, 0.16, z, s.w * 0.9, 0.36, 1.2, pal.facades[4], { square: 0.6 });
    },
  },
};
