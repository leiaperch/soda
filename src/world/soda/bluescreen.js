import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, monitor, disc, bottle, tube } from './vessels.js';
import { letters, straps } from './objects.js';

/** THE BLUE SCREEN. Blue cola gone flat; its containers are the crashed machines. */

const INK = WHITE.clone().set('#06061e');

/** A tower computer facing +z, its drive bays lit, one panel off. */
function tower(b, w, h, d, body, F, k = 0) {
  b.puff('gloss', 0, h / 2, 0, w, h, d, body, { square: 0.12, nu: 16, nv: 8 });
  for (let i = 0; i < 3; i++) {
    b.box('gloss', 0, h * (0.8 - i * 0.12), d * 0.46, w * 0.78, h * 0.085, d * 0.08, INK);
    b.box('emissive', w * 0.26, h * (0.825 - i * 0.12), d * 0.51, w * 0.12, h * 0.02, 0.03, F[(i + k) % 4]);
  }
  b.puff('emissive', 0, h * 0.36, d * 0.47, w * 0.26, w * 0.26, d * 0.12, F[5], { square: 1, nu: 12, nv: 6 });
  for (let i = 0; i < 4; i++) b.box('gloss', 0, h * (0.08 + i * 0.045), d * 0.47, w * 0.6, h * 0.018, d * 0.06, INK);
}

/** An error box facing +z: bar, warning sign, one button. */
function alert(b, w, h, F, text) {
  b.box('gloss', 0, 0, 0, w, h, 0.3, F[4]);
  b.box('emissive', 0, h * 0.82, 0.12, w * 0.95, h * 0.15, 0.12, F[1]);
  b.box('gloss', w * 0.41, h * 0.84, 0.2, w * 0.08, h * 0.1, 0.1, F[0]);
  const r = h * 0.23, y = h * 0.47, x = -w * 0.28;
  b.tri('emissive', [x - r, y - r * 0.8, 0.2], [x + r, y - r * 0.8, 0.2], [x, y + r, 0.2], F[5]);
  b.box('gloss', x, y - r * 0.2, 0.2, r * 0.2, r * 0.66, 0.06, INK);
  b.box('gloss', x, y - r * 0.56, 0.2, r * 0.2, r * 0.2, 0.06, INK);
  letters(b, text, w * 0.17, h * 0.52, 0.2, w * 0.46, h * 0.24, F[1]);
  b.box('gloss', w * 0.12, h * 0.08, 0.14, w * 0.34, h * 0.16, 0.1, shade(F[4], 0.7));
}

export const bluescreen = {
  build(b, pal, rng, { L }) {
    const F = pal.facades, k = rng.int(0, 3);
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      // Corrupted plates: most are blue, a few lost their colour.
      ribbon(b, x, 0, L, { cell: 1.6, dip: 0.04, half: 1.26, seam: INK, paint: (c) => {
        const n = (c * 13 + i * 7 + k * 5) % 11;
        return n === 0 ? F[0] : n === 4 ? F[2] : n % 2 ? pal.kerb : pal.deck;
      } });
    }
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      pipeline(b, at(-0.65), 0, 0, L, 0.42, pal.edge);
      const zs = s < 0 ? [5, 22, 39] : [13, 30, 46];
      b.at(at(8.4), LAKE_Y, -zs[0], -s * 0.7);
      tower(b, 4.2, 9.5, 5.4, F[4], F, k);
      b.pop();
      b.at(at(8), LAKE_Y, -zs[1], -s * 0.8);
      monitor(b, 6, 6.2, 4.8, F[1], WHITE, k);
      b.pop();
      b.at(at(7.6), 2.4, -zs[2], -s * 0.5);
      alert(b, 6, 3.6, F, k % 2 ? 'NOPE' : 'DEAD');
      b.pop();
      // The same box again and again, the way a hung window smears.
      for (let i = 1; i < 6; i++) {
        b.at(at(7.6) + s * i * 0.55, 2.4 + i * 0.6, -zs[2] - i * 0.5, -s * 0.5);
        b.box('gloss', 0, 0, 0, 6, 3.6, 0.2, i % 2 ? F[4] : F[1]);
        b.pop();
      }
      disc(b, s * rng.range(21, 24), 8, -rng.range(4, 12), 4.5, F[2], { seg: 28 });
      b.at(s * rng.range(30, 35), 5, -rng.range(18, 26), -s * 0.4);
      alert(b, 20, 12, F, k % 2 ? 'DEAD' : 'NOPE');
      b.pop();
      b.at(s * rng.range(27, 31), LAKE_Y - 1, -rng.range(36, 44), -s * 0.4);
      tower(b, 9, 22, 11, F[(k + 1) % 3], F, k + 1);
      b.pop();
      bottle(b, s * rng.range(54, 62), LAKE_Y - 2, -rng.range(10, 36), 48, F[1], { fill: 0.5, cap: F[0], label: F[4], seg: 12, shell: false });
    }
    // Frames that failed to close: each piece a little off.
    for (const [i, z] of [14, 38].entries()) {
      const tint = pal.archTints[(i + k) % pal.archTints.length];
      for (const [x0, y0, x1, y1] of [[-7.8, LAKE_Y, -7.8, 4.2], [-7.1, 4.8, -7.1, 9.4], [-6.6, 9.9, 1.2, 9.9], [1.8, 10.7, 7.4, 10.7], [7.8, 9.8, 7.8, 3], [7.1, 2.4, 7.1, LAKE_Y]]) {
        tube(b, [[x0, y0, -z], [(x0 + x1) / 2, (y0 + y1) / 2, -z], [x1, y1, -z]], 0.4, 8, tint, { joints: 2, core: 'emissive' });
      }
    }
  },
  gates: {
    /** An error box hung over the lane. */
    errorbox(b, pal, x, z, s) {
      b.at(x, s.base + 0.03, z, 0);
      alert(b, 2.4, 1.5, pal.facades, 'NOPE');
      b.pop();
      straps(b, x, s.base + 1.5, z, 0.9, s.base + s.h);
    },
  },
  blocks: {
    /** A dead tower computer. */
    deadtower(b, pal, x, z) {
      b.at(x, 0, z, 0);
      tower(b, 2.1, 3.4, 1.4, pal.facades[4], pal.facades, 1);
      b.pop();
    },
  },
};
