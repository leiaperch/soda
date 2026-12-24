import { LANE_X, ROAD_HALF } from '../layout.js';
import { shade, WHITE, LAKE_Y, lake, ribbon, pipeline, hoop, cup, plasma, monitor, ball, neonArch } from './vessels.js';

/** THE ARCADE. Grape slush; its containers are the slush machine and the plasma globe. */

/** A slush machine facing +z: `n` clear tanks, each with its auger turning the ice. */
function slush(b, w, h, d, body, pal, k, n = 2) {
  const F = pal.facades, tw = (w * 0.94) / n;
  b.puff('gloss', 0, h * 0.24, 0, w, h * 0.5, d, body, { square: 0.2, nu: 12, nv: 7 });
  b.puff('emissive', 0, h * 0.4, d * 0.48, w * 0.84, h * 0.07, 0.16, pal.accentGlow, { nu: 12, nv: 5 });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * tw, c = F[(k + i) % 4], y = h * 0.68;
    b.puff('soda', x, y - h * 0.02, 0, tw * 0.76, h * 0.34, d * 0.78, c, { square: 0.4, nu: 10, nv: 6, level: y + h * 0.13 });
    b.puff('gel', x, y, 0, tw * 0.9, h * 0.44, d * 0.94, WHITE, { square: 0.34, nu: 12, nv: 6 });
    const auger = Array.from({ length: 17 }, (_, j) => {
      const a = (j / 16) * Math.PI * 4;
      return [x + Math.cos(a) * tw * 0.27, y - h * 0.12 + (j / 16) * h * 0.27, d * 0.41 + Math.sin(a) * 0.05];
    });
    b.hose('chrome', auger, h * 0.018, 4, F[4]);
    b.puff('gloss', x, h * 0.92, 0, tw * 0.86, h * 0.08, d * 0.9, body, { square: 0.4, nu: 12, nv: 5 });
    b.lathe('gloss', x, h * 0.27, d * 0.5 + 0.12, [[0.03 * h, 0], [0.03 * h, h * 0.1], [0.05 * h, h * 0.12], [0, h * 0.15]], 10, F[5]);
  }
  cup(b, 0, h * 0.06, d * 0.5 + h * 0.07, h * 0.17, F[(k + 1) % 4], { lid: false, seg: 10 });
}

export const arcade = {
  build(b, pal, rng, { L }) {
    const F = pal.facades;
    lake(b, pal.road, L);
    for (const [i, x] of LANE_X.entries()) {
      ribbon(b, x, 0, L, { cell: 2.4, dip: 0.1, half: 1.25, seam: pal.lane, paint: (k) => ((k + i) % 2 ? pal.kerb : pal.deck) });
    }
    const k = rng.int(0, 3);
    for (const s of [-1, 1]) {
      pipeline(b, s * (ROAD_HALF - 0.7), -0.02, 0, L, 0.44, pal.edge);
      // The wall: a rounded plinth, then the machines standing on it.
      for (let z = 0; z < L; z += 6) {
        const c = F[(z / 6 + k) % 4];
        b.puff(z % 12 ? 'pearl' : 'gloss', s * (ROAD_HALF + 1.7), 0.1, -(z + 3), 2.6, 2.7, 5.95, shade(c, 0.75), { square: 0.4, nu: 12, nv: 6 });
        b.puff('emissive', s * (ROAD_HALF + 0.42), 0.75, -(z + 3), 0.12, 0.2, 4.6, pal.accentGlow, { nu: 8, nv: 4 });
      }
      const zs = s < 0 ? [4, 16, 28, 40] : [10, 22, 34, 46];
      for (const [i, z] of zs.entries()) {
        const x = s * (ROAD_HALF + 4.2);
        if ((i + k) % 3 === 1) {
          b.at(x, 1.2, -z, -s * 0.95);
          monitor(b, 5.2, 5.4, 4.2, F[(k + i) % 4], i % 2 ? pal.edge : F[5], k + i);
          b.pop();
        } else if ((i + k) % 3 === 2) {
          plasma(b, x, 1.2, -z, 7.4, F[(k + i) % 4], pal.accentGlow, i);
        } else {
          b.at(x, 1.2, -z, -s * 0.95);
          slush(b, 5.4, 6, 2.8, F[(k + i + 2) % 4], pal, k + i, 2);
          b.pop();
        }
      }
      b.at(s * rng.range(24, 27), LAKE_Y, -rng.range(4, 12), -s * 0.6);
      slush(b, 15, 18, 8, F[(k + 1) % 4], pal, k, 3);
      b.pop();
      plasma(b, s * rng.range(24, 28), LAKE_Y, -rng.range(28, 36), 22, F[(k + 2) % 4], pal.accentGlow, k);
      plasma(b, s * rng.range(46, 54), LAKE_Y, -rng.range(16, 40), 38, F[(k + 3) % 4], pal.edge, k + 2);
    }
    for (const [i, z] of [12, 36].entries()) {
      neonArch(b, -z, 8.4, pal.archTints[(i + k) % pal.archTints.length], { pow: 0.62, r: 0.55 });
    }
  },
  barriers: {
    /** Three tokens on edge. Jump them. */
    tokens(b, pal, x, z, s) {
      const F = pal.facades, r = s.h * 0.48;
      for (const [i, dx] of [-0.74, 0, 0.74].entries()) {
        const c = [F[5], pal.edge, F[2]][i];
        b.at(x + dx, r + 0.02, z, Math.PI / 2 + (i - 1) * 0.25);
        b.lathe('chrome', -0.15, 0, 0, [[0, 0], [r * 0.7, 0], [r * 0.74, -0.03], [r * 0.95, -0.03], [r, 0.02], [r, 0.28], [r * 0.95, 0.33],
          [r * 0.74, 0.33], [r * 0.7, 0.3], [0, 0.3]], 26, c, { axis: 'x' });
        for (const side of [-0.17, 0.17]) b.puff('chrome', side, 0, 0, 0.1, r * 0.7, r * 0.7, WHITE, { square: 1, nu: 10, nv: 6 });
        b.pop();
      }
      b.puff('gloss', x, 0.08, z, s.w, 0.2, 0.9, pal.accentGlow, { square: 0.5 });
    },
  },
  gates: {
    /** The front of a cabinet hung over the lane: stick, buttons, light bar. */
    controls(b, pal, x, z, s) {
      const F = pal.facades, y = s.base + 0.52;
      b.puff('gloss', x, y, z, s.w * 1.04, 0.98, 0.8, F[0], { square: 0.26, nu: 20, nv: 10 });
      b.puff('emissive', x, s.base + 0.1, z + 0.36, s.w * 0.86, 0.12, 0.14, pal.edge, { nu: 12, nv: 5 });
      b.lathe('chrome', x - 0.66, y + 0.42, z, [[0.26, 0], [0.24, 0.1], [0.08, 0.14], [0.07, 0.7]], 12, F[4]);
      ball(b, x - 0.66, y + 1.28, z, 0.28, [F[2]]);
      for (let i = 0; i < 4; i++) {
        b.puff('gloss', x - 0.02 + (i % 2) * 0.3 + (i > 1 ? 0.44 : 0), y + 0.12 + (i % 2) * 0.16, z + 0.4, 0.28, 0.28, 0.24,
          [F[1], F[5], F[3], F[2]][i], { square: 1, nu: 10, nv: 6 });
      }
    },
  },
  blocks: {
    /** A slush machine off its counter. */
    slush(b, pal, x, z, s) {
      b.at(x, 0, z);
      slush(b, s.w * 0.98, s.h, s.d * 1.15, pal.facades[2], pal, 0, 2);
      b.pop();
      hoop(b, x, 0.08, z, 1.0, 0.14, pal.edge, { seg: 7, n: 24 });
    },
  },
};
