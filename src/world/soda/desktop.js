import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, monitor, disc, ball, can, PROFILES, vessel } from './vessels.js';
import { cut } from './objects.js';

/** THE DESKTOP. Cream soda on a screen saver; its container is the one-piece monitor. */

const INK = WHITE.clone().set('#101440');
const HILL = WHITE.clone().set('#3fd03f');
const ARROW = [[0, 0], [0, 1.5], [0.36, 1.18], [0.58, 1.7], [0.84, 1.58], [0.62, 1.08], [1.08, 1.04]].map(([x, y]) => [x, 1.7 - y]);

/** A window facing +z, its corner buttons and some lines of text. */
function pane(b, w, h, bar, F, n = 4) {
  b.box('gloss', 0, 0, 0, w, h, 0.24, F[4]);
  b.box('gloss', 0, h * 0.06, 0.1, w * 0.92, h * 0.72, 0.1, WHITE);
  b.box('emissive', 0, h * 0.83, 0.1, w * 0.95, h * 0.13, 0.1, bar);
  for (let i = 0; i < 3; i++) b.box('gloss', w * (0.41 - i * 0.09), h * 0.855, 0.2, w * 0.065, h * 0.08, 0.06, [F[5], F[3], F[2]][i]);
  for (let i = 0; i < n; i++) {
    const len = w * (0.34 + 0.4 * Math.abs(Math.sin(i * 2.3 + w)));
    b.box('gloss', -w * 0.42 + len / 2, h * (0.66 - i * (0.5 / n)), 0.16, len, h * 0.045, 0.04, i % 2 ? bar : INK);
  }
}

/** The arrow of a mouse, standing. */
function pointer(b, x, y, z, s) {
  const at = (k, d) => ARROW.map(([px, py]) => [(px - 0.5) * s * k, (py + d) * s * k]);
  cut(b, 'gloss', x, y, z, at(1, 0), 0.24 * s, INK, { bevel: 0.03 });
  cut(b, 'gloss', x - s * 0.02, y + s * 0.11, z + s * 0.06, at(0.84, 0.02), 0.2 * s, WHITE, { bevel: 0.02 });
}

/** A folder. */
function folder(b, x, y, z, w, color) {
  b.box('gloss', x - w * 0.26, y + w * 0.68, z - 0.1, w * 0.42, w * 0.14, 0.3, shade(color, 0.8));
  b.box('gloss', x, y, z - 0.1, w, w * 0.72, 0.3, shade(color, 0.8));
  b.box('gloss', x, y, z + 0.12, w * 1.02, w * 0.62, 0.16, color);
}

export const desktop = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 1.2, dip: 0.02, half: 1.28, seam: pal.lane, fine: false, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      pipeline(b, at(-0.65), 0, 0, L, 0.42, pal.edge);
      // The task bar: one long grey slab, its buttons on.
      b.box('gloss', at(1.1), LAKE_Y, -L / 2, 1.5, 1.3, L, F[4]);
      for (let z = 2; z < L; z += 5) b.box('gloss', at(1.1), LAKE_Y + 1.28, -(z + 1.6), 1.1, 0.16, 3.6, (z + k) % 3 ? pal.kerb : F[(z + k) % 4]);
      const zs = s < 0 ? [5, 22, 39] : [13, 30, 46];
      b.at(at(6.6), LAKE_Y, -zs[0], -s * 0.8);
      monitor(b, 6.6, 6.8, 5.2, F[k], F[(k + 2) % 4], k);
      b.pop();
      b.at(at(5.6), 1, -zs[1], -s * 0.55);
      pane(b, 5.2, 4, F[0], F);
      b.pop();
      b.at(at(7.2), 3.4, -zs[1] - 1.4, -s * 0.55);
      pane(b, 4.4, 3.2, F[1], F, 3);
      b.pop();
      folder(b, at(5), LAKE_Y + 0.6, -zs[2], 3.4, F[3]);
      disc(b, at(8.4), 2.4, -zs[2] - 1, 2.8, F[(k + 1) % 4], { seg: 30 });
      pointer(b, at(3.6), rng.range(3.4, 5), -zs[2] + 5, 1.5);
      ball(b, at(3.4), 0.6, -rng.range(16, 20), 0.6, [F[5]]);
      // Rolling green behind it all.
      for (const [d, z, r] of [[26, 10, 11], [40, 34, 17]]) b.puff('gloss', s * (ROAD_HALF + d), LAKE_Y - 2, -z, r * 2.6, r * 1.1, r * 2.4, d > 30 ? shade(HILL, 0.85) : HILL, { square: 1, nu: 18, nv: 9 });
      b.at(s * rng.range(26, 30), 7, -rng.range(20, 28), -s * 0.4);
      pane(b, 15, 11, F[(k + 1) % 4], F, 5);
      b.pop();
      b.at(s * rng.range(48, 56), LAKE_Y, -rng.range(6, 16), -s * 0.5);
      monitor(b, 24, 26, 18, F[(k + 3) % 4], F[2], k + 1);
      b.pop();
      vessel(b, s * rng.range(58, 64), LAKE_Y - 2, -rng.range(32, 42), 38, PROFILES.tumbler, F[(k + 2) % 4], { fill: 0.82, seg: 14, far: true });
      can(b, s * rng.range(21, 23), LAKE_Y, -rng.range(36, 44), 8, F[k], { stripe: F[4] });
    }
    // Windows left open over the road.
    for (const [i, z] of [18, 42].entries()) {
      b.at((i ? 1 : -1) * 3.2, 7.4, -z, 0);
      pane(b, 4.6, 2.8, F[(i + k) % 4], F, 3);
      b.pop();
      b.at((i ? -1 : 1) * 2.6, 8.8, -z - 2, 0);
      pane(b, 3.6, 2.2, F[(i + k + 2) % 4], F, 2);
      b.pop();
    }
  },
  barriers: {
    /** A mouse with its wheel, tail behind. */
    mouse(b, pal, x, z) {
      const F = pal.facades;
      b.puff('gloss', x, 0.4, z, 1.9, 0.94, 0.86, F[4], { square: 0.75, nu: 22, nv: 10 });
      b.puff('gloss', x, 0.14, z, 2.04, 0.28, 0.94, F[1], { square: 0.5, nu: 20, nv: 5 });
      b.box('gloss', x, 0.3, z + 0.42, 0.05, 0.42, 0.06, INK);
      b.puff('emissive', x, 0.62, z + 0.34, 0.2, 0.36, 0.26, F[5], { square: 0.9, nu: 10, nv: 6 });
      b.hose('gloss', [[x, 0.7, z - 0.3], [x + 0.5, 0.86, z - 0.6], [x + 1.0, 0.4, z - 0.8]], 0.05, 6, INK);
    },
  },
  blocks: {
    /** An hourglass. */
    hourglass(b, pal, x, z) {
      const F = pal.facades;
      for (const y of [0, 3.1]) b.lathe('gloss', x, y, z, [[0, 0], [1.05, 0], [1.1, 0.08], [1.1, 0.26], [1.02, 0.34], [0, 0.34]], 24, F[0]);
      b.lathe('gel', x, 0.34, z, [[0.9, 0], [0.9, 0.4], [0.6, 0.95], [0.12, 1.38], [0.6, 1.8], [0.9, 2.36], [0.9, 2.76]], 22, WHITE);
      b.lathe('gloss', x, 0.34, z, [[0.84, 0], [0.8, 0.3], [0.3, 0.72], [0, 0.84]], 20, F[3]);
      b.lathe('gloss', x, 1.76, z, [[0, 0], [0.5, 0.42], [0.66, 0.66], [0, 0.7]], 20, F[3]);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        b.hose('chrome', [[x + Math.cos(a) * 1.0, 0.3, z + Math.sin(a) * 1.0], [x + Math.cos(a) * 1.0, 3.16, z + Math.sin(a) * 1.0]], 0.08, 7, WHITE);
      }
    },
  },
};
