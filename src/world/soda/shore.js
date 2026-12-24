import { ROAD_HALF } from '../layout.js';
import {
  WHITE, LAKE_Y, PROFILES, vessel, lake, tube, hoop, disc, lamp, ball, straw, foamRaft, iceCube,
} from './vessels.js';

/** THE SHORE. Blue lagoon; its container is the highball, its suns are half-sunk discs. */

/** A buoy: clear bowl of drink in a chrome collar, lamp up. */
function buoy(b, x, y, z, r, pal, flip) {
  const F = pal.facades;
  b.lathe('gel', x, y, z, [[0, -r * 0.55], [r * 0.6, -r * 0.45], [r * 0.95, 0], [r, r * 0.35]], 20, F[1]);
  b.lathe('soda', x, y, z, [[r * 0.5, -r * 0.4], [r * 0.86, 0], [r * 0.9, r * 0.24], [r * 0.9, r * 0.24], [0, r * 0.24]], 18, F[1], { level: r * 0.24 });
  hoop(b, x, y + r * 0.36, z, r * 1.02, r * 0.1, F[0], { n: 26 });
  lamp(b, x + flip * r * 0.3, y, z, r * 2.3, r * 0.8, F[3]);
}

export const shore = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L, { y: 0 });
    // Lane ropes: beads on a line, the way a pool marks its lanes.
    for (const x of [-1.3, 1.3]) {
      for (let z = 1; z < L; z += 2) {
        b.puff('gloss', x, 0.05, -z, 0.3, 0.3, 0.62, z % 4 === 1 ? pal.accent : pal.lane, { square: 0.8, nu: 8, nv: 5 });
      }
    }
    for (const s of [-1, 1]) {
      const x = s * (ROAD_HALF - 0.6);
      for (let z = 2; z < L; z += 4) ball(b, x, 0.12, -z, 0.42, [z % 8 === 2 ? pal.edge : pal.accent], { n: 6, seg: 12, key: 'chrome' });
    }

    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      const at = (d) => s * (ROAD_HALF + d);
      const zs = s < 0 ? [3, 19, 36] : [11, 28, 45];
      const H = rng.range(10.5, 13);
      vessel(b, at(7), -1.2, -zs[0], H, PROFILES.tumbler, F[(k + 1) % 4], { fill: 0.84, seg: 20 });
      straw(b, at(7), H * 0.45, -zs[0], H * 0.72, 0.2, -s, F[4], F[3]);
      b.at(at(7) - s * H * 0.26, H * 0.82, -zs[0] + 0.4, 0);
      disc(b, 0, 0, 0, H * 0.17, F[k % 2 ? 5 : 0], { seg: 28 });
      b.pop();
      buoy(b, at(rng.range(6.4, 7.4)), 0.2, -zs[1], 2.2, pal, s);
      disc(b, at(rng.range(7, 8.4)), -0.6, -zs[2], rng.range(3.6, 4.4), F[(k + (s > 0 ? 0 : 5)) % 2 ? 5 : 0], { half: true, seg: 48 });
      hoop(b, at(3), 0.12, -rng.range(20, 24), 1.0, 0.34, F[3], { seg: 8, n: 20 });
      b.at(0, -LAKE_Y, 0);
      iceCube(b, rng, at(2.4), -rng.range(6, 9), 1.1);
      iceCube(b, rng, at(3.1), -rng.range(39, 43), 0.9);
      foamRaft(b, rng, at(4), -rng.range(30, 33), 1);
      b.pop();

      // The horizon: a mirrored sun going down on each side.
      disc(b, s * rng.range(36, 46), -2, -rng.range(20, 30), rng.range(14, 18), F[s > 0 ? 0 : 5], { half: true, seg: 56 });
      const FH = rng.range(24, 32), X = s * rng.range(60, 68), Z = -rng.range(2, 10);
      vessel(b, X, -3, Z, FH, PROFILES.tumbler, F[(k + 2) % 4], { fill: 0.82, seg: 14, far: true });
      lamp(b, X + 3, FH * 0.4, Z, FH * 0.75, FH * 0.3, F[3]);
    }
  },

  barriers: {
    /** Half a disc stuck in the swell. Jump it. */
    wheel(b, pal, x, z, s) {
      disc(b, x, 0, z, s.h * 0.985, pal.facades[0], { half: true, d: 0.3, seg: 44 });
      foamAt(b, x, z + 0.4, 1.0);
      foamAt(b, x - 0.9, z, 0.6);
      foamAt(b, x + 0.9, z, 0.6);
    },
  },
  gates: {
    /** A boom of clear floats between two lamps. */
    bunting(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 1.05;
      const pts = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12 - 0.5;
        return [x + t * s.w * 1.08, y + t * t * 1.4, z];
      });
      tube(b, pts, 0.13, 8, F[3]);
      for (let i = 0; i < 5; i++) {
        const px = x + (i - 2) * s.w * 0.2, top = y + ((i - 2) * 0.2) ** 2 * 1.4;
        b.puff('gel', px, (top + s.base) / 2 + 0.03, z, s.w * 0.19, top - s.base - 0.02, 0.22, F[[0, 5, 3, 1, 2][i]], { square: 0.7, nu: 12, nv: 7 });
      }
      for (const side of [-1, 1]) lamp(b, x + side * s.w * 0.54, y - 0.5, z, 2.1, 0.7, F[side > 0 ? 3 : 0]);
    },
  },
  blocks: {
    /** A highball run aground. */
    highball(b, pal, x, z, s) {
      const F = pal.facades, H = s.h * 1.05;
      vessel(b, x, -0.1, z, H, PROFILES.tumbler, F[3], { fill: 0.86, seg: 22 });
      disc(b, x + 0.55, H * 0.94, z + 0.7, 0.62, F[5], { seg: 28 });
      straw(b, x - 0.3, H * 0.5, z, 2.6, 0.09, -1, F[0], WHITE);
      hoop(b, x, 0.1, z, 0.98, 0.24, F[4], { seg: 8, n: 24 });
    },
  },
};

function foamAt(b, x, z, w) {
  b.puff('chrome', x, 0.03, z, w, 0.24, 0.6, WHITE, { square: 1, nu: 10, nv: 5 });
}
